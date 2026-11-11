from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional
import uuid
from datetime import datetime
from backend.auth_util import get_current_user
from backend.database import get_db_connection
from backend.gamification import record_study_activity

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

    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM diary_entries WHERE userId = ? ORDER BY createdAt DESC", (user['id'],))
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()
    return {"entries": rows}

@router.post("")
def create_diary_entry(req: CreateDiaryRequest, request: Request):
    user = get_current_user(request)
    if user['role'] != 'teen':
        raise HTTPException(status_code=403, detail="Diary is only accessible to teen account")

    if not req.content or not req.content.strip():
        raise HTTPException(status_code=400, detail="Content cannot be empty")

    conn = get_db_connection()
    entry_id = f"entry-{uuid.uuid4()}"
    now = datetime.utcnow().isoformat() + "Z"
    title = req.title.strip() if req.title and req.title.strip() else f"Journal Entry - {datetime.utcnow().strftime('%Y-%m-%d')}"

    with conn:
        conn.execute(
            "INSERT INTO diary_entries (id, userId, title, content, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)",
            (entry_id, user['id'], title, req.content.strip(), now, now)
        )

    cur = conn.cursor()
    cur.execute("SELECT * FROM diary_entries WHERE id = ?", (entry_id,))
    entry = dict(cur.fetchone())
    conn.close()

    reward = record_study_activity(
        user_id=user['id'],
        event_type="diary_reflection",
        details=f"Wrote journal entry: '{title}'",
        minutes_spent=15
    )

    return {"success": True, "entry": entry, "reward": reward}

@router.patch("/{entry_id}")
def update_diary_entry(entry_id: str, req: UpdateDiaryRequest, request: Request):
    user = get_current_user(request)
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM diary_entries WHERE id = ? AND userId = ?", (entry_id, user['id']))
    existing = cur.fetchone()
    if not existing:
        conn.close()
        raise HTTPException(status_code=404, detail="Entry not found or access denied")

    now = datetime.utcnow().isoformat() + "Z"
    new_title = req.title if req.title is not None else existing['title']
    new_content = req.content if req.content is not None else existing['content']

    with conn:
        conn.execute(
            "UPDATE diary_entries SET title = ?, content = ?, updatedAt = ? WHERE id = ?",
            (new_title, new_content, now, entry_id)
        )

    cur.execute("SELECT * FROM diary_entries WHERE id = ?", (entry_id,))
    updated = dict(cur.fetchone())
    conn.close()
    return {"success": True, "entry": updated}

@router.delete("/{entry_id}")
def delete_diary_entry(entry_id: str, request: Request):
    user = get_current_user(request)
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM diary_entries WHERE id = ? AND userId = ?", (entry_id, user['id']))
    existing = cur.fetchone()
    if not existing:
        conn.close()
        raise HTTPException(status_code=404, detail="Entry not found or access denied")

    with conn:
        conn.execute("DELETE FROM diary_entries WHERE id = ?", (entry_id,))
    conn.close()
    return {"success": True, "message": "Diary entry deleted"}
