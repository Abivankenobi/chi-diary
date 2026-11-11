from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import uuid
from backend.auth_util import get_current_user
from backend.database import get_db_connection
from backend.utils import now_iso

router = APIRouter(prefix="/api/subjects", tags=["subjects"])

class SubjectModel(BaseModel):
    id: Optional[str] = None
    subjectNumber: int
    name: str
    targetGoal: str
    color: Optional[str] = "emerald"

class UpdateSubjectsRequest(BaseModel):
    subjects: List[SubjectModel]

@router.get("")
def list_subjects(request: Request, userId: Optional[str] = None):
    user = get_current_user(request)
    conn = get_db_connection()
    cur = conn.cursor()

    target_user_id = userId
    if not target_user_id:
        if user['role'] == 'parent':
            cur.execute("SELECT id FROM users WHERE parentId = ? OR familyCode = ?", (user['id'], user.get('familyCode', '')))
            linked = cur.fetchone()
            target_user_id = linked['id'] if linked else 'teen-1'
        else:
            target_user_id = user['id']

    cur.execute(
        "SELECT * FROM study_subjects WHERE userId = ? ORDER BY subjectNumber ASC",
        (target_user_id,)
    )
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()

    return {"subjects": rows}

@router.post("")
def update_subjects(req: UpdateSubjectsRequest, request: Request, userId: Optional[str] = None):
    user = get_current_user(request)
    if user['role'] != 'parent':
        raise HTTPException(status_code=403, detail="Only parents can configure study subjects")

    conn = get_db_connection()
    target_user_id = userId
    if not target_user_id:
        cur = conn.cursor()
        cur.execute("SELECT id FROM users WHERE parentId = ? OR familyCode = ?", (user['id'], user.get('familyCode', '')))
        linked = cur.fetchone()
        target_user_id = linked['id'] if linked else 'teen-1'

    now = now_iso()

    with conn:
        for subj in req.subjects:
            s_id = subj.id or f"subj-{subj.subjectNumber}"
            conn.execute(
                """INSERT OR REPLACE INTO study_subjects (
                    id, userId, subjectNumber, name, targetGoal, color, createdAt, updatedAt
                ) VALUES (?, ?, ?, ?, ?, ?, COALESCE((SELECT createdAt FROM study_subjects WHERE id = ?), ?), ?)""",
                (s_id, target_user_id, subj.subjectNumber, subj.name.strip(), subj.targetGoal.strip(), subj.color or 'emerald', s_id, now, now)
            )

    cur = conn.cursor()
    cur.execute(
        "SELECT * FROM study_subjects WHERE userId = ? ORDER BY subjectNumber ASC",
        (target_user_id,)
    )
    rows = [dict(r) for r in cur.fetchall()]
    conn.close()

    return {"success": True, "subjects": rows}
