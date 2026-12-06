"""Authoritative Textbook PDF Ingestion & BM25 Retrieval (RAG) for LearnQuest.

Supports page-preserving PDF text extraction, overlapping chunking, and fast
zero-API-cost BM25 retrieval so curriculum generation, lesson chips, live tutor
chat, and source quizzes teach strictly from the parent's uploaded textbook.
"""
from __future__ import annotations

import io
import math
import os
import re
import shutil
import subprocess
import tempfile
import uuid
import zlib
from collections import Counter
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy import func

from backend.database import SessionLocal
from backend.models_orm import SourceQuiz, StudySubject, TextbookChunk, TextbookDocument
from backend.utils import now_iso

MAX_PDF_BYTES = 25 * 1024 * 1024  # 25 MB safety cap

_STOPWORDS = frozenset({
    "a", "an", "and", "are", "as", "at", "be", "but", "by", "can", "could",
    "do", "does", "for", "from", "had", "has", "have", "how", "i", "if", "in",
    "into", "is", "it", "its", "me", "my", "no", "not", "of", "on", "or",
    "our", "should", "so", "some", "such", "than", "that", "the", "their",
    "them", "then", "there", "these", "they", "this", "to", "us", "was", "we",
    "were", "what", "when", "where", "which", "who", "why", "will", "with",
    "would", "you", "your",
})


def _tokenize(text: str) -> List[str]:
    tokens = re.findall(r"[a-z0-9]+", (text or "").lower())
    return [t for t in tokens if len(t) > 1 and t not in _STOPWORDS]


def _normalize_whitespace(text: str) -> str:
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    text = re.sub(r"[ \t]{2,}", " ", text)
    return text.strip()


def _extract_with_pypdf(pdf_bytes: bytes) -> List[Tuple[int, str]]:
    import pypdf  # type: ignore

    reader = pypdf.PdfReader(io.BytesIO(pdf_bytes))
    pages: List[Tuple[int, str]] = []
    for idx, page in enumerate(reader.pages, start=1):
        txt = _normalize_whitespace(page.extract_text() or "")
        if txt:
            pages.append((idx, txt))
    return pages


def _extract_with_pdftotext(pdf_bytes: bytes) -> List[Tuple[int, str]]:
    pdftotext_bin = shutil.which("pdftotext")
    if not pdftotext_bin:
        raise RuntimeError("pdftotext binary not available")

    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
            tmp.write(pdf_bytes)
            tmp_path = tmp.name

        proc = subprocess.run(
            [pdftotext_bin, "-layout", "-enc", "UTF-8", tmp_path, "-"],
            capture_output=True,
            timeout=30,
        )
        if proc.returncode != 0:
            err = proc.stderr.decode("utf-8", errors="ignore").strip()
            raise RuntimeError(err or f"pdftotext exited with {proc.returncode}")

        raw_text = proc.stdout.decode("utf-8", errors="ignore")
        raw_pages = raw_text.split("\f")
        # pdftotext commonly emits a trailing form-feed after the last page
        if raw_pages and not raw_pages[-1].strip():
            raw_pages.pop()

        pages: List[Tuple[int, str]] = []
        for idx, page_txt in enumerate(raw_pages, start=1):
            cleaned = _normalize_whitespace(page_txt)
            if cleaned:
                pages.append((idx, cleaned))
        return pages
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass


def _extract_fallback_streams(pdf_bytes: bytes) -> List[Tuple[int, str]]:
    """Minimal pure-Python PDF text extractor used only when pypdf & pdftotext are absent."""
    texts: List[str] = []
    for match in re.finditer(rb"stream\r?\n(.*?)\r?\nendstream", pdf_bytes, flags=re.DOTALL):
        stream_data = match.group(1)
        try:
            decoded = zlib.decompress(stream_data).decode("latin-1", errors="ignore")
        except Exception:
            decoded = stream_data.decode("latin-1", errors="ignore")
        for lit in re.findall(r"\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*(?:Tj|'|\"|TJ)", decoded):
            cleaned = lit.replace(r"\(", "(").replace(r"\)", ")").replace(r"\\", "\\")
            if cleaned.strip():
                texts.append(cleaned)
    combined = _normalize_whitespace(" ".join(texts))
    return [(1, combined)] if combined else []


def extract_pdf_pages(pdf_bytes: bytes) -> List[Tuple[int, str]]:
    """Extract (page_number, text) pairs from PDF bytes. Raises ValueError if unreadable/empty."""
    if not pdf_bytes or b"%PDF" not in pdf_bytes[:1024]:
        raise ValueError("Uploaded file is not a valid PDF document.")
    if len(pdf_bytes) > MAX_PDF_BYTES:
        raise ValueError("PDF exceeds the 25 MB upload limit.")

    pages: List[Tuple[int, str]] = []
    last_err: Optional[Exception] = None

    try:
        pages = _extract_with_pypdf(pdf_bytes)
    except ImportError:
        pass
    except Exception as exc:
        last_err = exc

    if not pages:
        try:
            pages = _extract_with_pdftotext(pdf_bytes)
        except Exception as exc:
            last_err = exc

    if not pages:
        try:
            pages = _extract_fallback_streams(pdf_bytes)
        except Exception as exc:
            last_err = exc

    if not pages:
        detail = f" ({last_err})" if last_err else ""
        raise ValueError(
            "Could not extract selectable text from this PDF. "
            "It may be encrypted or contain only scanned images without OCR." + detail
        )

    return pages


def chunk_pdf_pages(
    pages: List[Tuple[int, str]],
    chunk_size: int = 900,
    overlap: int = 150,
) -> List[Dict[str, Any]]:
    """Split extracted pages into overlapping chunks while preserving page numbers."""
    chunks: List[Dict[str, Any]] = []
    chunk_idx = 0
    step = max(200, chunk_size - overlap)

    for page_num, page_text in pages:
        text = page_text.strip()
        if not text:
            continue
        if len(text) <= chunk_size:
            chunks.append({
                "pageNumber": page_num,
                "chunkIndex": chunk_idx,
                "content": text,
            })
            chunk_idx += 1
            continue

        start = 0
        while start < len(text):
            end = min(len(text), start + chunk_size)
            if end < len(text):
                # Prefer breaking at a paragraph or sentence boundary near the tail
                para_break = text.rfind("\n\n", start + chunk_size // 2, end)
                sent_break = text.rfind(". ", start + chunk_size // 2, end)
                space_break = text.rfind(" ", start + chunk_size // 2, end)
                if para_break != -1:
                    end = para_break
                elif sent_break != -1:
                    end = sent_break + 1
                elif space_break != -1:
                    end = space_break

            piece = text[start:end].strip()
            if piece:
                chunks.append({
                    "pageNumber": page_num,
                    "chunkIndex": chunk_idx,
                    "content": piece,
                })
                chunk_idx += 1

            if end >= len(text):
                break
            next_start = max(start + 1, end - overlap)
            if next_start <= start:
                next_start = start + step
            start = next_start

    return chunks


def _find_document_for_subject(
    db,
    user_id: str,
    subject_name: Optional[str] = None,
    subject_number: Optional[int] = None,
) -> Optional[TextbookDocument]:
    if subject_name and subject_name.strip():
        norm_name = " ".join(subject_name.split()).lower()
        doc = db.query(TextbookDocument).filter(
            TextbookDocument.userId == user_id,
            func.lower(TextbookDocument.subjectName) == norm_name,
        ).first()
        if doc:
            return doc

        # Fallback: resolve via StudySubject slot number in case subject was renamed
        subj = db.query(StudySubject).filter(
            StudySubject.userId == user_id,
            func.lower(StudySubject.name) == norm_name,
        ).first()
        if subj:
            doc = db.query(TextbookDocument).filter(
                TextbookDocument.userId == user_id,
                TextbookDocument.subjectNumber == subj.subjectNumber,
            ).first()
            if doc:
                return doc

    if subject_number is not None:
        return db.query(TextbookDocument).filter(
            TextbookDocument.userId == user_id,
            TextbookDocument.subjectNumber == subject_number,
        ).first()

    return None


def ingest_textbook_pdf(
    user_id: str,
    subject_number: int,
    subject_name: str,
    file_name: str,
    pdf_bytes: bytes,
) -> Dict[str, Any]:
    """Extract, chunk, and store a textbook PDF as the authoritative RAG source for a subject."""
    clean_subject = " ".join((subject_name or "").split()) or f"Subject {subject_number}"
    clean_file = os.path.basename((file_name or "textbook.pdf").strip()) or "textbook.pdf"

    pages = extract_pdf_pages(pdf_bytes)
    chunks = chunk_pdf_pages(pages)
    if not chunks:
        raise ValueError("PDF produced zero text chunks after processing.")

    now = now_iso()
    doc_id = f"tb-{uuid.uuid4()}"
    total_chars = sum(len(c["content"]) for c in chunks)
    page_count = max(p[0] for p in pages)

    with SessionLocal() as db:
        # Remove any prior textbook for this subject slot or subject name
        old_docs = db.query(TextbookDocument).filter(
            TextbookDocument.userId == user_id,
            (TextbookDocument.subjectNumber == subject_number)
            | (func.lower(TextbookDocument.subjectName) == clean_subject.lower()),
        ).all()
        for old in old_docs:
            db.delete(old)
        db.flush()

        doc = TextbookDocument(
            id=doc_id,
            userId=user_id,
            subjectNumber=subject_number,
            subjectName=clean_subject,
            fileName=clean_file,
            pageCount=page_count,
            chunkCount=len(chunks),
            totalChars=total_chars,
            createdAt=now,
            updatedAt=now,
        )
        db.add(doc)
        db.flush()

        for ch in chunks:
            db.add(TextbookChunk(
                id=f"tbc-{uuid.uuid4()}",
                documentId=doc_id,
                userId=user_id,
                subjectName=clean_subject,
                pageNumber=ch["pageNumber"],
                chunkIndex=ch["chunkIndex"],
                content=ch["content"],
            ))

        # Clear unstarted PENDING quizzes for this subject so the next quiz is grounded in the new PDF
        db.query(SourceQuiz).filter(
            SourceQuiz.userId == user_id,
            func.lower(SourceQuiz.subject) == clean_subject.lower(),
            SourceQuiz.status == "PENDING",
        ).delete(synchronize_session=False)

        db.commit()
        return doc.to_dict()


def sync_textbook_subject_names(user_id: str, subjects_payload: List[Dict[str, Any]]) -> None:
    """Keep TextbookDocument.subjectName synced when a parent renames a subject slot."""
    if not subjects_payload:
        return
    now = now_iso()
    with SessionLocal() as db:
        changed = False
        for item in subjects_payload:
            s_num = item.get("subjectNumber")
            s_name = " ".join(str(item.get("name") or "").split())
            if s_num is None or not s_name:
                continue
            doc = db.query(TextbookDocument).filter_by(userId=user_id, subjectNumber=int(s_num)).first()
            if doc and doc.subjectName != s_name:
                doc.subjectName = s_name
                doc.updatedAt = now
                db.query(TextbookChunk).filter_by(documentId=doc.id).update(
                    {"subjectName": s_name},
                    synchronize_session=False,
                )
                changed = True
        if changed:
            db.commit()


def list_textbook_documents(user_id: str) -> List[Dict[str, Any]]:
    with SessionLocal() as db:
        docs = (
            db.query(TextbookDocument)
            .filter_by(userId=user_id)
            .order_by(TextbookDocument.subjectNumber.asc())
            .all()
        )
        return [d.to_dict() for d in docs]


def delete_textbook_document(document_id: str, user_id: Optional[str] = None) -> Optional[Dict[str, Any]]:
    with SessionLocal() as db:
        doc = db.get(TextbookDocument, document_id)
        if not doc:
            return None
        if user_id and doc.userId != user_id:
            return None
        removed = doc.to_dict()
        db.delete(doc)
        db.commit()
        return removed


def retrieve_textbook_chunks(
    user_id: str,
    subject_name: Optional[str],
    query: str,
    top_k: int = 5,
    subject_number: Optional[int] = None,
) -> Dict[str, Any]:
    """Retrieve the most relevant chunks from the subject's uploaded PDF via BM25 + phrase boost."""
    with SessionLocal() as db:
        doc = _find_document_for_subject(db, user_id, subject_name=subject_name, subject_number=subject_number)
        if not doc:
            return {"hasTextbook": False, "document": None, "chunks": []}

        rows = (
            db.query(TextbookChunk)
            .filter_by(documentId=doc.id)
            .order_by(TextbookChunk.chunkIndex.asc())
            .all()
        )
        doc_dict = doc.to_dict()
        chunk_dicts = [r.to_dict() for r in rows]

    if not chunk_dicts:
        return {"hasTextbook": True, "document": doc_dict, "chunks": []}

    q_tokens = _tokenize(query)
    if not q_tokens:
        return {
            "hasTextbook": True,
            "document": doc_dict,
            "chunks": [dict(c, score=0.0) for c in chunk_dicts[:top_k]],
        }

    # Build BM25 corpus statistics over this textbook's chunks
    doc_tokens_list = [_tokenize(c["content"]) for c in chunk_dicts]
    n_docs = len(doc_tokens_list)
    avg_len = sum(len(t) for t in doc_tokens_list) / max(1, n_docs)

    df: Counter = Counter()
    for tokens in doc_tokens_list:
        for term in set(tokens):
            df[term] += 1

    k1 = 1.5
    b = 0.75
    norm_query = " ".join((query or "").lower().split())
    bigrams = [f"{q_tokens[i]} {q_tokens[i + 1]}" for i in range(len(q_tokens) - 1)]

    scored: List[Tuple[float, int, Dict[str, Any]]] = []
    for idx, (chunk, c_tokens) in enumerate(zip(chunk_dicts, doc_tokens_list)):
        tf = Counter(c_tokens)
        dl = len(c_tokens) or 1
        score = 0.0
        for q in set(q_tokens):
            freq = tf.get(q, 0)
            if freq == 0:
                continue
            idf = math.log(1.0 + (n_docs - df.get(q, 0) + 0.5) / (df.get(q, 0) + 0.5))
            denom = freq + k1 * (1.0 - b + b * (dl / max(1.0, avg_len)))
            score += idf * ((freq * (k1 + 1.0)) / denom)

        lower_content = " ".join(chunk["content"].lower().split())
        if len(norm_query) >= 6 and norm_query in lower_content:
            score += 3.0
        else:
            for bg in bigrams:
                if bg in lower_content:
                    score += 1.25

        if score > 0:
            scored.append((score, -idx, dict(chunk, score=round(score, 4))))

    scored.sort(key=lambda item: (item[0], item[1]), reverse=True)
    if not scored:
        # Always anchor inside the textbook even on vague queries ("help me start")
        top_chunks = [dict(c, score=0.0) for c in chunk_dicts[:top_k]]
    else:
        top_chunks = [item[2] for item in scored[:top_k]]

    return {
        "hasTextbook": True,
        "document": doc_dict,
        "chunks": top_chunks,
    }


def get_curriculum_overview_chunks(
    user_id: str,
    subject_name: str,
    max_chunks: int = 14,
    max_chars: int = 9000,
) -> Dict[str, Any]:
    """Sample opening pages (TOC/intro) + evenly spaced chunks across the full textbook."""
    with SessionLocal() as db:
        doc = _find_document_for_subject(db, user_id, subject_name=subject_name)
        if not doc:
            return {"hasTextbook": False, "document": None, "chunks": []}

        rows = (
            db.query(TextbookChunk)
            .filter_by(documentId=doc.id)
            .order_by(TextbookChunk.chunkIndex.asc())
            .all()
        )
        doc_dict = doc.to_dict()
        all_chunks = [r.to_dict() for r in rows]

    if not all_chunks:
        return {"hasTextbook": True, "document": doc_dict, "chunks": []}

    selected_indices: List[int] = []
    head_count = min(4, len(all_chunks))
    selected_indices.extend(range(head_count))

    remaining = max_chunks - head_count
    tail_len = len(all_chunks) - head_count
    if remaining > 0 and tail_len > 0:
        if tail_len <= remaining:
            selected_indices.extend(range(head_count, len(all_chunks)))
        else:
            for i in range(remaining):
                pos = head_count + int(i * (tail_len / remaining))
                if pos not in selected_indices:
                    selected_indices.append(pos)

    picked: List[Dict[str, Any]] = []
    used_chars = 0
    for idx in selected_indices:
        ch = all_chunks[idx]
        if used_chars + len(ch["content"]) > max_chars and picked:
            break
        picked.append(ch)
        used_chars += len(ch["content"])

    return {
        "hasTextbook": True,
        "document": doc_dict,
        "chunks": picked,
    }


def format_textbook_context(
    chunks: List[Dict[str, Any]],
    file_name: str,
    max_chars: int = 4500,
) -> str:
    """Format retrieved chunks with filename and page citations for system/user prompts."""
    if not chunks:
        return ""
    blocks: List[str] = []
    used = 0
    for ch in chunks:
        header = f"[Textbook: {file_name} | Page {ch.get('pageNumber', 1)}]"
        block = f"{header}\n{ch.get('content', '').strip()}"
        if used + len(block) > max_chars and blocks:
            break
        blocks.append(block)
        used += len(block) + 2
    return "\n\n".join(blocks)
