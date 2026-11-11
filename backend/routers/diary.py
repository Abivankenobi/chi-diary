from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional
import uuid
from backend.auth_util import get_current_user
from backend.database import SessionLocal
from backend.models_orm import DiaryEntry
from backend.gamification import record_study_activity
from backend.utils import now_iso

router = APIRouter(prefix="/api/diary", tags=["diary"])

class CreateDiaryRequest(BaseModel):
    title: Optional[str] = None
    content: str

class UpdateDiaryRequest(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None

@router.get("")
def list_diary_entries(request: Request):
    user = get_current_user(request)
    if user['role'] != 'teen':
        raise HTTPException(status_code=403, detail="Diary is only accessible to teen account")

    with SessionLocal() as db:
        entries = db.query(DiaryEntry).filter_by(userId=user['id']).order_by(DiaryEntry.createdAt.desc()).all()
        rows = [e.to_dict() for e in entries]

    return {"entries": rows}

@router.post("")
def create_diary_entry(req: CreateDiaryRequest, request: Request):
    user = get_current_user(request)
    if user['role'] != 'teen':
        raise HTTPException(status_code=403, detail="Diary is only accessible to teen account")

    if not req.content or not req.content.strip():
        raise HTTPException(status_code=400, detail="Content cannot be empty")

    now = now_iso()
    entry_id = f"entry-{uuid.uuid4()}"
    title = req.title.strip() if req.title and req.title.strip() else f"Journal Entry - {now[:10]}"

    with SessionLocal() as db:
        entry = DiaryEntry(
            id=entry_id,
            userId=user['id'],
            title=title,
            content=req.content.strip(),
            createdAt=now,
            updatedAt=now
        )
        db.add(entry)
        db.commit()
        entry_dict = entry.to_dict()

    reward = record_study_activity(
        user_id=user['id'],
        event_type="diary_reflection",
        details=f"Wrote journal entry: '{title}'",
        minutes_spent=15
    )

    return {"success": True, "entry": entry_dict, "reward": reward}

@router.patch("/{entry_id}")
def update_diary_entry(entry_id: str, req: UpdateDiaryRequest, request: Request):
    user = get_current_user(request)
    now = now_iso()

    with SessionLocal() as db:
        entry = db.query(DiaryEntry).filter_by(id=entry_id, userId=user['id']).first()
        if not entry:
            raise HTTPException(status_code=404, detail="Entry not found or access denied")

        if req.title is not None:
            entry.title = req.title.strip()
        if req.content is not None:
            entry.content = req.content.strip()
        entry.updatedAt = now
        db.commit()
        entry_dict = entry.to_dict()

    return {"success": True, "entry": entry_dict}

@router.delete("/{entry_id}")
def delete_diary_entry(entry_id: str, request: Request):
    user = get_current_user(request)

    with SessionLocal() as db:
        entry = db.query(DiaryEntry).filter_by(id=entry_id, userId=user['id']).first()
        if not entry:
            raise HTTPException(status_code=404, detail="Entry not found or access denied")

        db.delete(entry)
        db.commit()

    return {"success": True, "message": "Entry deleted"}
