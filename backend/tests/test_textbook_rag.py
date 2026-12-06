"""Tests for authoritative textbook PDF ingestion, BM25 RAG retrieval, and grounding."""
import json
import uuid
import pytest

from backend.database import SessionLocal
from backend.models_orm import Chapter, SourceQuiz, TextbookChunk, TextbookDocument, User
from backend.utils import now_iso
import backend.rag as rag
import backend.learning_dynamic as ld
import backend.learning_journey as lj
import backend.policy.enforcement as enf


def _make_sample_pdf(page_texts) -> bytes:
    """Build a minimal valid multi-page PDF byte payload readable by pdftotext."""
    objects = []
    # Obj 1: Catalog, Obj 2: Pages
    page_obj_nums = []
    next_id = 4
    font_obj_id = 3

    page_entries = []
    for text in page_texts:
        safe = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
        content_stream = f"BT\n/F1 12 Tf\n50 720 Td\n({safe}) Tj\nET\n".encode("latin-1")
        page_id = next_id
        content_id = next_id + 1
        next_id += 2
        page_obj_nums.append(page_id)
        page_entries.append((page_id, content_id, content_stream))

    kids_str = " ".join(f"{pid} 0 R" for pid in page_obj_nums)
    objects.append((1, b"<< /Type /Catalog /Pages 2 0 R >>"))
    objects.append((2, f"<< /Type /Pages /Kids [ {kids_str} ] /Count {len(page_obj_nums)} >>".encode("ascii")))
    objects.append((font_obj_id, b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"))

    for page_id, content_id, stream_bytes in page_entries:
        page_body = (
            f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            f"/Resources << /Font << /F1 {font_obj_id} 0 R >> >> /Contents {content_id} 0 R >>"
        ).encode("ascii")
        content_body = (
            f"<< /Length {len(stream_bytes)} >>\nstream\n".encode("ascii")
            + stream_bytes
            + b"endstream"
        )
        objects.append((page_id, page_body))
        objects.append((content_id, content_body))

    buf = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for obj_id, body in objects:
        offsets.append(len(buf))
        buf.extend(f"{obj_id} 0 obj\n".encode("ascii"))
        buf.extend(body)
        buf.extend(b"\nendobj\n")

    xref_pos = len(buf)
    buf.extend(f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode("ascii"))
    for off in offsets[1:]:
        buf.extend(f"{off:010d} 00000 n \n".encode("ascii"))
    buf.extend(
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("ascii")
    )
    return bytes(buf)


def _make_user(role="teen") -> str:
    uid = f"rag-u-{uuid.uuid4().hex[:8]}"
    now = now_iso()
    with SessionLocal() as db:
        db.add(User(
            id=uid, role=role, displayName="Rag Student", email=f"{uid}@test.local",
            passwordHash="x:y", createdAt=now, updatedAt=now,
        ))
        db.commit()
    return uid


def _fake_llm(reply_text: str, captured=None):
    def _fn(messages, **kwargs):
        if captured is not None:
            captured.append(messages)
        return {"text": reply_text, "provider": "gemini", "model": "fake"}
    return _fn


def test_pdf_extraction_rejects_invalid_and_extracts_pages():
    with pytest.raises(ValueError):
        rag.extract_pdf_pages(b"plain text not pdf")

    pdf_bytes = _make_sample_pdf([
        "Chapter 1 Photosynthesis: Chlorophyll absorbs sunlight in chloroplasts.",
        "Chapter 2 Cellular Respiration: Mitochondria produce ATP through glycolysis.",
    ])
    pages = rag.extract_pdf_pages(pdf_bytes)
    assert len(pages) == 2
    assert pages[0][0] == 1 and "Photosynthesis" in pages[0][1]
    assert pages[1][0] == 2 and "Mitochondria" in pages[1][1]


def test_ingest_retrieve_replace_and_delete():
    uid = _make_user()
    pdf_v1 = _make_sample_pdf([
        "Section 1.1 Kinematics: Velocity is the time derivative of displacement.",
        "Section 1.2 Projectile Motion: Horizontal velocity stays constant ignoring air drag.",
        "Section 2.1 Thermodynamics: Entropy measures microscopic disorder in a closed system.",
    ])

    doc = rag.ingest_textbook_pdf(uid, 2, "Physics", "ncert_physics.pdf", pdf_v1)
    assert doc["fileName"] == "ncert_physics.pdf"
    assert doc["pageCount"] == 3
    assert doc["chunkCount"] >= 3

    res = rag.retrieve_textbook_chunks(uid, "Physics", "What does entropy measure?", top_k=2)
    assert res["hasTextbook"] is True
    assert res["chunks"][0]["pageNumber"] == 3
    assert "Entropy" in res["chunks"][0]["content"]

    # Missing subject returns hasTextbook=False
    none_res = rag.retrieve_textbook_chunks(uid, "Music Theory", "scales")
    assert none_res["hasTextbook"] is False
    assert none_res["chunks"] == []

    # Replacing PDF for same slot replaces old document and chunks
    pdf_v2 = _make_sample_pdf(["Chapter 1 Optics: Snell law relates angles of incidence and refraction."])
    doc2 = rag.ingest_textbook_pdf(uid, 2, "Physics", "optics_v2.pdf", pdf_v2)
    docs = rag.list_textbook_documents(uid)
    assert len(docs) == 1
    assert docs[0]["id"] == doc2["id"]
    assert docs[0]["fileName"] == "optics_v2.pdf"

    # Renaming subject keeps textbook linked
    rag.sync_textbook_subject_names(uid, [{"subjectNumber": 2, "name": "Applied Optics"}])
    renamed_res = rag.retrieve_textbook_chunks(uid, "Applied Optics", "Snell law")
    assert renamed_res["hasTextbook"] is True
    assert "Snell" in renamed_res["chunks"][0]["content"]

    # Deleting document cascades chunks
    removed = rag.delete_textbook_document(doc2["id"], user_id=uid)
    assert removed is not None
    with SessionLocal() as db:
        assert db.query(TextbookDocument).filter_by(userId=uid).count() == 0
        assert db.query(TextbookChunk).filter_by(userId=uid).count() == 0


def test_curriculum_chips_quiz_and_tutor_ground_in_textbook(monkeypatch):
    uid = _make_user()
    pdf = _make_sample_pdf([
        "Chapter 1: Zorkian Fluid Law defines zeta pressure as rho times g_z times depth.",
        "Chapter 2: Zorkian Buoyancy states upward thrust equals displaced fluid mass times g_z.",
        "Chapter 3: Zorkian Laminar Flow holds when the Zorkian number stays below 1850.",
    ])
    rag.ingest_textbook_pdf(uid, 1, "Zorkian Mechanics", "zorkian_textbook.pdf", pdf)

    # 1. Curriculum generation embeds textbook excerpts & updates chapters on force_refresh
    curr_calls = []
    chapters_payload = {
        "chapters": [
            {"chapterOrder": i, "chapterName": f"Zorkian Topic {i}", "description": f"From textbook ch {i}", "keyConcepts": ["zeta"]}
            for i in range(1, 6)
        ]
    }
    monkeypatch.setattr(ld, "call_llm", _fake_llm(json.dumps(chapters_payload), curr_calls))
    ld.ensure_chapters_for_subject(uid, "Zorkian Mechanics", target_goal="Master Zorkian laws", force_refresh=True)
    assert len(curr_calls) == 1
    curr_prompt = curr_calls[0][1]["content"]
    assert "zorkian_textbook.pdf" in curr_prompt
    assert "1850" in curr_prompt or "Zorkian Fluid Law" in curr_prompt
    with SessionLocal() as db:
        rows = db.query(Chapter).filter_by(userId=uid, subject="Zorkian Mechanics").order_by(Chapter.chapterOrder.asc()).all()
        assert len(rows) == 5
        assert rows[0].chapterName == "Zorkian Topic 1"

    # 2. Lesson chips include textbook excerpts
    ld.invalidate_chip_cache("Zorkian Mechanics")
    chip_calls = []
    monkeypatch.setattr(ld, "call_llm", _fake_llm(json.dumps({
        "questions": [
            "How is zeta pressure computed?",
            "Why does Zorkian Laminar Flow break above 1850?",
            "Compare Zorkian thrust and fluid mass?",
            "Where is Zorkian Buoyancy applied?",
        ]
    }), chip_calls))
    chips = ld.generate_lesson_chips("Zorkian Mechanics", "Zorkian Topic 3", uid)
    assert len(chips) == 4
    assert "zorkian_textbook.pdf" in chip_calls[0][1]["content"]

    # 3. Source quiz embeds textbook excerpts and instructs textbook citation
    quiz_calls = []
    monkeypatch.setattr(lj, "call_llm", _fake_llm(json.dumps({
        "topic": "Zorkian Laminar Flow",
        "sourceReference": "zorkian_textbook.pdf, Page 3",
        "omittedDetail": "Critical Zorkian number threshold of 1850",
        "quizQuestion": "Below what Zorkian number does laminar flow hold?",
        "options": ["900", "1850", "2400", "5000"],
        "correctOptionIndex": 1,
        "explanation": "According to Page 3, laminar flow holds below 1850.",
        "hints": {
            "layer1": "Check the Chapter 3 threshold in your textbook.",
            "layer2": "Eliminate values above 2000.",
            "layer3": "Page 3 specifies the Zorkian number threshold is 1850."
        }
    }), quiz_calls))
    quiz = lj.generate_source_quiz("Zorkian Laminar Flow", "Zorkian Mechanics", uid)
    assert "zorkian_textbook.pdf" in quiz_calls[0][1]["content"]
    assert quiz["sourceReference"] == "zorkian_textbook.pdf, Page 3"

    # 4. Tutor chat injects AUTHORITATIVE TEXTBOOK SOURCE into system prompt
    tutor_calls = []
    monkeypatch.setattr(enf, "call_llm", _fake_llm("According to Page 3 of zorkian_textbook.pdf, laminar flow holds below 1850.", tutor_calls))
    res = enf.process_teen_message_with_enforcement(
        user_id=uid,
        conversation_id=f"conv-{uuid.uuid4().hex[:6]}",
        user_message="When does Zorkian Laminar Flow hold?",
        character_id="moss",
        lesson_context={"subject": "Zorkian Mechanics", "chapterName": "Zorkian Topic 3"},
    )
    assert res.decision == "ALLOW"
    sys_msg = tutor_calls[0][0]["content"]
    assert "AUTHORITATIVE TEXTBOOK SOURCE ('zorkian_textbook.pdf')" in sys_msg
    assert "1850" in sys_msg
    assert "Do NOT pull outside facts from the internet" in sys_msg
