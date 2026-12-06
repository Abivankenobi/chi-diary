from typing import Optional
from fastapi import APIRouter, File, Form, HTTPException, Request, UploadFile
from pydantic import BaseModel

from backend.auth_util import get_current_user
from backend.learning_dynamic import (
    ensure_chapters_for_subject,
    invalidate_chip_cache,
    resolve_student_id,
)
from backend.models_orm import Chapter
from backend.database import SessionLocal
from backend.rag import (
    MAX_PDF_BYTES,
    delete_textbook_document,
    format_textbook_context,
    ingest_textbook_pdf,
    list_textbook_documents,
    retrieve_textbook_chunks,
)

router = APIRouter(prefix="/api/textbooks", tags=["textbooks"])


class RetrieveRequest(BaseModel):
    query: str
    subject: Optional[str] = None
    chapterName: Optional[str] = None
    subjectNumber: Optional[int] = None
    userId: Optional[str] = None
    topK: int = 5


@router.get("")
def get_textbooks(request: Request, userId: Optional[str] = None):
    user = get_current_user(request)
    target_id = resolve_student_id(user, userId if user["role"] == "parent" else None)
    return {"success": True, "documents": list_textbook_documents(target_id)}


@router.post("/upload")
async def upload_textbook(
    request: Request,
    file: UploadFile = File(...),
    subjectNumber: int = Form(...),
    subjectName: str = Form(...),
    targetGoal: str = Form(""),
    userId: Optional[str] = Form(None),
):
    user = get_current_user(request)
    if user["role"] != "parent":
        raise HTTPException(status_code=403, detail="Only parents can upload textbook PDFs.")

    if not file.filename or not file.filename.lower().endswith(".pdf"):
        if (file.content_type or "").lower() != "application/pdf":
            raise HTTPException(status_code=400, detail="Please upload a valid .pdf textbook file.")

    pdf_bytes = await file.read()
    if len(pdf_bytes) > MAX_PDF_BYTES:
        raise HTTPException(status_code=400, detail="PDF file exceeds the 25 MB limit.")

    target_id = resolve_student_id(user, userId)
    try:
        doc = ingest_textbook_pdf(
            user_id=target_id,
            subject_number=subjectNumber,
            subject_name=subjectName,
            file_name=file.filename or "textbook.pdf",
            pdf_bytes=pdf_bytes,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    invalidate_chip_cache(doc["subjectName"])

    # Rebuild the learning tree so chapters reflect the uploaded textbook immediately
    canonical_subject = ensure_chapters_for_subject(
        target_id,
        doc["subjectName"],
        target_goal=targetGoal or None,
        force_refresh=True,
    )

    with SessionLocal() as db:
        chapters = [
            c.to_dict()
            for c in db.query(Chapter)
            .filter_by(userId=target_id, subject=canonical_subject)
            .order_by(Chapter.chapterOrder.asc())
            .all()
        ]

    return {
        "success": True,
        "document": doc,
        "chapters": chapters,
    }


@router.delete("/{document_id}")
def remove_textbook(document_id: str, request: Request, userId: Optional[str] = None):
    user = get_current_user(request)
    if user["role"] != "parent":
        raise HTTPException(status_code=403, detail="Only parents can remove textbook PDFs.")

    target_id = resolve_student_id(user, userId)
    removed = delete_textbook_document(document_id, user_id=target_id)
    if not removed:
        raise HTTPException(status_code=404, detail="Textbook document not found.")

    invalidate_chip_cache(removed.get("subjectName"))
    return {"success": True, "removed": removed}


@router.post("/retrieve")
def retrieve_context(req: RetrieveRequest, request: Request):
    user = get_current_user(request)
    target_id = req.userId or (user["id"] if user["role"] == "teen" else resolve_student_id(user))
    search_query = " ".join(part for part in [req.chapterName or "", req.query] if part).strip()
    result = retrieve_textbook_chunks(
        user_id=target_id,
        subject_name=req.subject,
        query=search_query,
        top_k=max(1, min(req.topK, 10)),
        subject_number=req.subjectNumber,
    )
    doc = result.get("document")
    formatted = (
        format_textbook_context(result.get("chunks", []), doc["fileName"])
        if doc and result.get("chunks")
        else ""
    )
    return {
        "hasTextbook": result["hasTextbook"],
        "document": doc,
        "chunks": result["chunks"],
        "formattedContext": formatted,
    }
