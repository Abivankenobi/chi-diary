from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import uuid
import json
from backend.auth_util import get_current_user
from backend.database import get_db_connection
from backend.utils import now_iso
from backend.gamification import record_study_activity, is_currently_study_hours
from backend.llm.provider import call_llm

router = APIRouter(prefix="/api/notebook", tags=["notebook"])

class CreateNotebookEntryRequest(BaseModel):
    subjectId: Optional[str] = None
    subjectNumber: int = 1
    subjectName: str
    sessionTitle: str
    keyPointers: List[str]
    sessionNotes: str
    durationMinutes: Optional[int] = 25

class UpdateNotebookEntryRequest(BaseModel):
    sessionTitle: Optional[str] = None
    keyPointers: Optional[List[str]] = None
    sessionNotes: Optional[str] = None

class ExtractPointersRequest(BaseModel):
    notes: str
    subjectName: Optional[str] = None

@router.get("")
def list_notebook_entries(request: Request, subjectId: Optional[str] = None, limit: Optional[int] = 50):
    user = get_current_user(request)
    conn = get_db_connection()
    cur = conn.cursor()

    if subjectId:
        cur.execute(
            """SELECT * FROM notebook_entries
            WHERE userId = ? AND (subjectId = ? OR subjectNumber = ?)
            ORDER BY createdAt DESC LIMIT ?""",
            (user['id'], subjectId, int(subjectId) if subjectId.isdigit() else -1, limit)
        )
    else:
        cur.execute(
            "SELECT * FROM notebook_entries WHERE userId = ? ORDER BY createdAt DESC LIMIT ?",
            (user['id'], limit)
        )

    rows = []
    for r in cur.fetchall():
        d = dict(r)
        try:
            d['keyPointers'] = json.loads(d['keyPointers']) if isinstance(d['keyPointers'], str) else d['keyPointers']
        except Exception:
            d['keyPointers'] = [d['keyPointers']]
        rows.append(d)

    conn.close()
    return {"entries": rows}

@router.get("/revision")
def get_revision_pointers(request: Request, subjectId: Optional[str] = None, subjectNumber: Optional[int] = None):
    """Retrieves the main pointers from the most recent study session on this subject for quick revision."""
    user = get_current_user(request)
    conn = get_db_connection()
    cur = conn.cursor()

    if subjectId or subjectNumber:
        cur.execute(
            """SELECT * FROM notebook_entries
            WHERE userId = ? AND (subjectId = ? OR subjectNumber = ?)
            ORDER BY createdAt DESC LIMIT 1""",
            (user['id'], subjectId or '', subjectNumber or -1)
        )
    else:
        cur.execute(
            "SELECT * FROM notebook_entries WHERE userId = ? ORDER BY createdAt DESC LIMIT 1",
            (user['id'],)
        )

    row = cur.fetchone()
    conn.close()

    if not row:
        return {"success": True, "revision": None}

    d = dict(row)
    try:
        d['keyPointers'] = json.loads(d['keyPointers']) if isinstance(d['keyPointers'], str) else d['keyPointers']
    except Exception:
        d['keyPointers'] = [d['keyPointers']]

    return {
        "success": True,
        "revision": {
            "id": d['id'],
            "subjectId": d['subjectId'],
            "subjectNumber": d['subjectNumber'],
            "subjectName": d['subjectName'],
            "sessionTitle": d['sessionTitle'],
            "keyPointers": d['keyPointers'],
            "sessionNotes": d['sessionNotes'],
            "createdAt": d['createdAt']
        }
    }

@router.post("")
def add_notebook_entry(req: CreateNotebookEntryRequest, request: Request):
    user = get_current_user(request)
    if user['role'] != 'teen':
        raise HTTPException(status_code=403, detail="Notebook is accessible to student accounts")

    if not req.sessionTitle.strip():
        raise HTTPException(status_code=400, detail="Session title is required")

    # Clean pointers
    clean_pointers = [p.strip() for p in req.keyPointers if p and p.strip()]
    if not clean_pointers:
        # Default placeholder pointer if none provided
        clean_pointers = ["Completed focused study and practice session."]

    conn = get_db_connection()
    entry_id = f"note-{uuid.uuid4()}"
    now = now_iso()

    # Check study hours status
    is_active, _, sched = is_currently_study_hours(user['id'])
    multiplier = sched.get('bonusStarMultiplier', 2) if is_active else 1
    stars_awarded = 2 * multiplier

    with conn:
        conn.execute(
            """INSERT INTO notebook_entries (
                id, userId, subjectId, subjectNumber, subjectName, sessionTitle,
                keyPointers, sessionNotes, durationMinutes, duringStudyHours, starsEarned, createdAt, updatedAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                entry_id,
                user['id'],
                req.subjectId or f"subj-{req.subjectNumber}",
                req.subjectNumber,
                req.subjectName.strip(),
                req.sessionTitle.strip(),
                json.dumps(clean_pointers),
                req.sessionNotes.strip(),
                req.durationMinutes or 25,
                1 if is_active else 0,
                stars_awarded,
                now,
                now
            )
        )

    cur = conn.cursor()
    cur.execute("SELECT * FROM notebook_entries WHERE id = ?", (entry_id,))
    entry = dict(cur.fetchone())
    entry['keyPointers'] = clean_pointers
    conn.close()

    # Record gamification activity for study hours and daily streaks
    reward = record_study_activity(
        user_id=user['id'],
        event_type="study_notebook_session",
        details=f"Studied {req.subjectName}: '{req.sessionTitle}' (+{len(clean_pointers)} revision pointers)",
        minutes_spent=req.durationMinutes or 25
    )

    return {"success": True, "entry": entry, "reward": reward}

@router.post("/extract-pointers")
def extract_key_pointers(req: ExtractPointersRequest, request: Request):
    """Uses LLM to summarize raw session notes into 3-4 concise revision pointers."""
    if not req.notes.strip():
        return {"pointers": []}

    system_prompt = (
        "You are an expert academic tutor. The student just finished a study session and wrote notes. "
        "Extract 3 to 5 concise, high-value bullet pointers (formulas, definitions, key rules, core facts) "
        "that the student can review in their next study session for quick revision. "
        "Return ONLY a valid JSON list of strings, e.g. [\"Pointer 1\", \"Pointer 2\"]."
    )
    user_prompt = f"Subject: {req.subjectName or 'General Study'}\nStudent Notes:\n{req.notes}"

    try:
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ]
        resp = call_llm(messages, temperature=0.2, json_mode=True)
        raw = resp.get("content", "")
        start = raw.find('[')
        end = raw.rfind(']')
        if start != -1 and end != -1:
            parsed = json.loads(raw[start:end+1])
            if isinstance(parsed, list):
                return {"pointers": [str(p) for p in parsed]}
    except Exception:
        pass

    # Heuristic fallback if LLM offline
    lines = [line.strip().lstrip('-*•0123456789. ') for line in req.notes.split('\n') if len(line.strip()) > 8]
    pointers = lines[:4] if lines else [req.notes[:100]]
    return {"pointers": pointers}

@router.patch("/{entry_id}")
def update_notebook_entry(entry_id: str, req: UpdateNotebookEntryRequest, request: Request):
    user = get_current_user(request)
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM notebook_entries WHERE id = ? AND userId = ?", (entry_id, user['id']))
    existing = cur.fetchone()
    if not existing:
        conn.close()
        raise HTTPException(status_code=404, detail="Notebook entry not found")

    now = now_iso()
    new_title = req.sessionTitle if req.sessionTitle is not None else existing['sessionTitle']
    new_notes = req.sessionNotes if req.sessionNotes is not None else existing['sessionNotes']
    new_pointers = json.dumps(req.keyPointers) if req.keyPointers is not None else existing['keyPointers']

    with conn:
        conn.execute(
            "UPDATE notebook_entries SET sessionTitle = ?, sessionNotes = ?, keyPointers = ?, updatedAt = ? WHERE id = ?",
            (new_title, new_notes, new_pointers, now, entry_id)
        )

    cur.execute("SELECT * FROM notebook_entries WHERE id = ?", (entry_id,))
    updated = dict(cur.fetchone())
    try:
        updated['keyPointers'] = json.loads(updated['keyPointers'])
    except Exception:
        pass
    conn.close()
    return {"success": True, "entry": updated}

@router.delete("/{entry_id}")
def delete_notebook_entry(entry_id: str, request: Request):
    user = get_current_user(request)
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM notebook_entries WHERE id = ? AND userId = ?", (entry_id, user['id']))
    existing = cur.fetchone()
    if not existing:
        conn.close()
        raise HTTPException(status_code=404, detail="Notebook entry not found")

    with conn:
        conn.execute("DELETE FROM notebook_entries WHERE id = ?", (entry_id,))
    conn.close()
    return {"success": True, "message": "Notebook entry deleted"}
