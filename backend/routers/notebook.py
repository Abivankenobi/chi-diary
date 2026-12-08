from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import uuid
import json
from sqlalchemy import func
from backend.auth_util import get_current_user
from backend.database import SessionLocal
from backend.models_orm import NotebookEntry, StudySubject
from backend.utils import now_iso
from backend.gamification import record_study_activity, is_currently_study_hours, complete_matching_quests
from backend.llm.provider import call_llm, get_runtime_llm_config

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
    notes: Optional[str] = ""
    subjectName: Optional[str] = None
    chapterName: Optional[str] = None
    conversationHistory: Optional[List[Dict[str, Any]]] = None

class RevisionCompleteRequest(BaseModel):
    subjectName: str
    chapterName: Optional[str] = None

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
@router.get("/entries")
def list_notebook_entries(request: Request, subjectId: Optional[str] = None, subjectName: Optional[str] = None, limit: Optional[int] = 50):
    user = get_current_user(request)
    target_id = user["id"] if user["role"] == "teen" else "teen-1"

    with SessionLocal() as db:
        query = db.query(NotebookEntry).filter_by(userId=target_id)
        if subjectName and subjectName.strip():
            query = query.filter(func.lower(NotebookEntry.subjectName) == subjectName.strip().lower())
        elif subjectId:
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

@router.post("/revision/complete")
def complete_quick_revision(req: RevisionCompleteRequest, request: Request):
    """Completes today's quick_revision quest (+15 XP) when reviewing saved notes for a subject."""
    user = get_current_user(request)
    target_id = user["id"] if user["role"] == "teen" else "teen-1"
    clean_subj = " ".join((req.subjectName or "").split())
    if not clean_subj:
        raise HTTPException(status_code=400, detail="subjectName is required")

    from backend.learning_journey import ensure_subject_quests

    with SessionLocal() as db:
        notes_count = (
            db.query(NotebookEntry)
            .filter(
                NotebookEntry.userId == target_id,
                func.lower(NotebookEntry.subjectName) == clean_subj.lower(),
            )
            .count()
        )
        if notes_count == 0:
            raise HTTPException(
                status_code=400,
                detail=f"No saved study notes exist in {clean_subj} yet. Complete a study session first!",
            )

        ensure_subject_quests(db, target_id, clean_subj)
        quest_res = complete_matching_quests(
            db, target_id, ["quick_revision"], subject=clean_subj
        )
        db.commit()

    xp_earned = quest_res.get("questXpEarned", 0)
    already_completed = xp_earned == 0
    return {
        "success": True,
        "subjectName": clean_subj,
        "alreadyCompletedToday": already_completed,
        "questXpEarned": xp_earned,
        "completedQuests": quest_res.get("completedQuests", []),
        "message": (
            f"Today's {clean_subj} quick revision quest is already completed!"
            if already_completed
            else f"Quick revision completed! +{xp_earned} {clean_subj} XP"
        ),
    }

@router.post("")
@router.post("/entry")
def add_notebook_entry(req: CreateNotebookEntryRequest, request: Request):
    user = get_current_user(request)
    target_id = user["id"] if user["role"] == "teen" else "teen-1"

    if not req.sessionTitle.strip():
        raise HTTPException(status_code=400, detail="Session title is required")

    clean_pointers = [p.strip() for p in req.keyPointers if p and p.strip()]
    if not clean_pointers:
        clean_pointers = ["Completed focused study and practice session."]

    entry_id = f"note-{uuid.uuid4()}"
    now = now_iso()

    # Check study hours status
    is_active, _, sched = is_currently_study_hours(target_id)
    multiplier = sched.get('bonusStarMultiplier', 2) if is_active else 1
    stars_awarded = 2 * multiplier

    with SessionLocal() as db:
        resolved_subj_id = req.subjectId
        resolved_subj_num = req.subjectNumber
        if req.subjectName and req.subjectName.strip():
            matched_subj = db.query(StudySubject).filter(
                StudySubject.userId == target_id,
                func.lower(StudySubject.name) == req.subjectName.strip().lower(),
            ).first()
            if matched_subj:
                resolved_subj_id = resolved_subj_id or matched_subj.id
                resolved_subj_num = matched_subj.subjectNumber

        entry = NotebookEntry(
            id=entry_id,
            userId=target_id,
            subjectId=resolved_subj_id or f"subj-{resolved_subj_num}",
            subjectNumber=resolved_subj_num,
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

    # Record gamification activity for study hours, per-subject XP, and daily streaks
    reward = record_study_activity(
        user_id=target_id,
        event_type="study_notebook_session",
        details=f"Studied {req.subjectName}: '{req.sessionTitle}' (+{len(clean_pointers)} revision pointers)",
        minutes_spent=req.durationMinutes or 25,
        subject=req.subjectName.strip(),
    )

    # Complete daily quests for this subject and award their quest xpReward
    quest_types = ["explain_concept"]
    try:
        from backend.learning_journey import ensure_subject_quests
        with SessionLocal() as db:
            ensure_subject_quests(db, target_id, req.subjectName.strip())
            quest_res = complete_matching_quests(db, target_id, quest_types, subject=req.subjectName.strip())
            db.commit()
        if quest_res["questXpEarned"] > 0:
            reward["questXpEarned"] = quest_res["questXpEarned"]
            reward["completedQuests"] = quest_res["completedQuests"]
            reward["scoreEarned"] = reward.get("scoreEarned", 0) + quest_res["questXpEarned"]
            reward["subjectXp"] = reward.get("subjectXp", 0) + quest_res["questXpEarned"]
            reward["totalScore"] = reward.get("totalScore", 0) + quest_res["questXpEarned"]
            reward["message"] += f" (+{quest_res['questXpEarned']} Quest XP!)"
    except Exception:
        pass

    return {"success": True, "entry": entry_dict, "reward": reward}

@router.post("/extract-pointers")
def extract_key_pointers(req: ExtractPointersRequest, request: Request):
    """Uses LLM to summarize session notes or teacher-student lesson conversation into concise revision pointers."""
    formatted_chat = ""
    if req.conversationHistory:
        formatted_chat = "\n".join(
            f"{m.get('role', 'user').title()}: {m.get('content', '')}"
            for m in req.conversationHistory
            if m.get('content')
        )

    notes_text = req.notes.strip() if req.notes else ""

    if not formatted_chat and not notes_text:
        return {"pointers": []}

    system_prompt = (
        "You are an expert academic tutor. The student and companion just completed an interactive study lesson. "
        "Extract 3 to 5 concise, high-value bullet pointers (core formulas, key definitions, important rules, conceptual facts) "
        "synthesizing what was taught and discussed so the student can review them later for quick revision. "
        "Return ONLY a valid JSON list of strings, e.g. [\"Pointer 1\", \"Pointer 2\"]."
    )

    user_prompt = f"Subject: {req.subjectName or 'General Study'}\n"
    if req.chapterName:
        user_prompt += f"Chapter / Topic: {req.chapterName}\n"
    if formatted_chat:
        user_prompt += f"\nLesson Dialogue Transcript:\n{formatted_chat}\n"
    if notes_text:
        user_prompt += f"\nStudent Notes:\n{notes_text}\n"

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
                return {"pointers": [str(p).strip() for p in parsed if str(p).strip()]}
        raise ValueError(f"Could not parse valid JSON list of pointers from response: {raw}")
    except Exception as e:
        if get_runtime_llm_config().get("hasKey"):
            raise HTTPException(status_code=502, detail=f"AI pointer extraction failed: {e}")
        import re
        combined = f"{notes_text}\n{formatted_chat}"
        lines = [line.strip().lstrip('-*•0123456789. ') for line in combined.split('\n') if len(line.strip()) > 10 and not line.strip().startswith(('User:', 'Assistant:'))]
        if not lines:
            sentences = [s.strip() for s in re.split(r'[.!?]', combined) if len(s.strip()) > 15]
            lines = sentences[:4]
        fallback_ptrs = lines[:4] if lines else [f"Review key concepts and formulas from {req.chapterName or 'this study session'}."]
        return {"pointers": fallback_ptrs}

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
