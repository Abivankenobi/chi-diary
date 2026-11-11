from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import uuid
import json
from backend.auth_util import get_current_user
from backend.database import SessionLocal
from backend.models_orm import NotebookEntry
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

def parse_pointers(val: Any) -> List[str]:
    if isinstance(val, list):
        return [str(p) for p in val]
    if isinstance(val, str):
        try:
            parsed = json.loads(val)
            if isinstance(parsed, list):
                return [str(p) for p in parsed]
        except Exception:
            return [val]
    return []

@router.get("")
def list_notebook_entries(request: Request, subjectId: Optional[str] = None, limit: Optional[int] = 50):
    user = get_current_user(request)

    with SessionLocal() as db:
        query = db.query(NotebookEntry).filter_by(userId=user['id'])
        if subjectId:
            num = int(subjectId) if subjectId.isdigit() else -1
            query = query.filter((NotebookEntry.subjectId == subjectId) | (NotebookEntry.subjectNumber == num))
        entries = query.order_by(NotebookEntry.createdAt.desc()).limit(limit or 50).all()
        rows = []
        for e in entries:
            d = e.to_dict()
            d['keyPointers'] = parse_pointers(d['keyPointers'])
            rows.append(d)

    return {"entries": rows}

@router.get("/revision")
def get_revision_pointers(request: Request, subjectId: Optional[str] = None, subjectNumber: Optional[int] = None):
    """Retrieves the main pointers from the most recent study session on this subject for quick revision."""
    user = get_current_user(request)

    with SessionLocal() as db:
        query = db.query(NotebookEntry).filter_by(userId=user['id'])
        if subjectId or subjectNumber:
            num = subjectNumber or (int(subjectId) if subjectId and subjectId.isdigit() else -1)
            query = query.filter((NotebookEntry.subjectId == (subjectId or '')) | (NotebookEntry.subjectNumber == num))
        entry = query.order_by(NotebookEntry.createdAt.desc()).first()

        if not entry:
            return {"success": True, "revision": None}

        d = entry.to_dict()
        d['keyPointers'] = parse_pointers(d['keyPointers'])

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

    clean_pointers = [p.strip() for p in req.keyPointers if p and p.strip()]
    if not clean_pointers:
        clean_pointers = ["Completed focused study and practice session."]

    entry_id = f"note-{uuid.uuid4()}"
    now = now_iso()

    # Check study hours status
    is_active, _, sched = is_currently_study_hours(user['id'])
    multiplier = sched.get('bonusStarMultiplier', 2) if is_active else 1
    stars_awarded = 2 * multiplier

    with SessionLocal() as db:
        entry = NotebookEntry(
            id=entry_id,
            userId=user['id'],
            subjectId=req.subjectId or f"subj-{req.subjectNumber}",
            subjectNumber=req.subjectNumber,
            subjectName=req.subjectName.strip(),
            sessionTitle=req.sessionTitle.strip(),
            keyPointers=json.dumps(clean_pointers),
            sessionNotes=req.sessionNotes.strip(),
            durationMinutes=req.durationMinutes or 25,
            duringStudyHours=1 if is_active else 0,
            starsEarned=stars_awarded,
            createdAt=now,
            updatedAt=now
        )
        db.add(entry)
        db.commit()
        entry_dict = entry.to_dict()
        entry_dict['keyPointers'] = clean_pointers

    # Record gamification activity for study hours and daily streaks
    reward = record_study_activity(
        user_id=user['id'],
        event_type="study_notebook_session",
        details=f"Studied {req.subjectName}: '{req.sessionTitle}' (+{len(clean_pointers)} revision pointers)",
        minutes_spent=req.durationMinutes or 25
    )

    return {"success": True, "entry": entry_dict, "reward": reward}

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
        raw = resp.get("text", "") or resp.get("content", "")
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
    now = now_iso()

    with SessionLocal() as db:
        entry = db.query(NotebookEntry).filter_by(id=entry_id, userId=user['id']).first()
        if not entry:
            raise HTTPException(status_code=404, detail="Notebook entry not found")

        if req.sessionTitle is not None:
            entry.sessionTitle = req.sessionTitle.strip()
        if req.sessionNotes is not None:
            entry.sessionNotes = req.sessionNotes.strip()
        if req.keyPointers is not None:
            entry.keyPointers = json.dumps(req.keyPointers)
        entry.updatedAt = now
        db.commit()

        entry_dict = entry.to_dict()
        entry_dict['keyPointers'] = parse_pointers(entry_dict['keyPointers'])

    return {"success": True, "entry": entry_dict}

@router.delete("/{entry_id}")
def delete_notebook_entry(entry_id: str, request: Request):
    user = get_current_user(request)

    with SessionLocal() as db:
        entry = db.query(NotebookEntry).filter_by(id=entry_id, userId=user['id']).first()
        if not entry:
            raise HTTPException(status_code=404, detail="Notebook entry not found")

        db.delete(entry)
        db.commit()

    return {"success": True, "message": "Notebook entry deleted"}
