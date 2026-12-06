from fastapi import APIRouter, BackgroundTasks, Request, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import uuid
from backend.auth_util import get_current_user
from backend.database import SessionLocal
from backend.models_orm import User, StudySubject
from backend.utils import now_iso
from backend.learning_dynamic import ensure_chapters_for_subject
from backend.rag import sync_textbook_subject_names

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

    with SessionLocal() as db:
        target_user_id = userId
        if not target_user_id:
            if user['role'] == 'parent':
                linked = db.query(User).filter(
                    (User.parentId == user['id']) | (User.familyCode == user.get('familyCode', ''))
                ).filter(User.id != user['id']).first()
                target_user_id = linked.id if linked else 'teen-1'
            else:
                target_user_id = user['id']

        subjects = db.query(StudySubject).filter_by(userId=target_user_id).order_by(StudySubject.subjectNumber.asc()).all()
        rows = [s.to_dict() for s in subjects]

    return {"subjects": rows}

@router.post("")
def update_subjects(req: UpdateSubjectsRequest, request: Request, background_tasks: BackgroundTasks, userId: Optional[str] = None):
    user = get_current_user(request)
    if user['role'] != 'parent':
        raise HTTPException(status_code=403, detail="Only parents can configure study subjects")

    now = now_iso()
    with SessionLocal() as db:
        target_user_id = userId
        if not target_user_id:
            linked = db.query(User).filter(
                (User.parentId == user['id']) | (User.familyCode == user.get('familyCode', ''))
            ).filter(User.id != user['id']).first()
            target_user_id = linked.id if linked else 'teen-1'

        for subj in req.subjects:
            s_id = subj.id or f"subj-{target_user_id}-{subj.subjectNumber}"
            existing = db.get(StudySubject, s_id)
            if not existing:
                existing = db.query(StudySubject).filter_by(userId=target_user_id, subjectNumber=subj.subjectNumber).first()

            if existing:
                existing.name = subj.name.strip()
                existing.targetGoal = subj.targetGoal.strip()
                existing.color = subj.color or 'emerald'
                existing.updatedAt = now
            else:
                new_sub = StudySubject(
                    id=s_id,
                    userId=target_user_id,
                    subjectNumber=subj.subjectNumber,
                    name=subj.name.strip(),
                    targetGoal=subj.targetGoal.strip(),
                    color=subj.color or 'emerald',
                    createdAt=now,
                    updatedAt=now
                )
                db.add(new_sub)

        db.commit()

        sync_textbook_subject_names(target_user_id, [s.model_dump() for s in req.subjects])

        # Build a chapter pathway for each subject that does not have one yet (no-op for existing ones)
        for subj in req.subjects:
            if subj.name.strip():
                background_tasks.add_task(ensure_chapters_for_subject, target_user_id, subj.name.strip(), subj.targetGoal.strip())

        subjects = db.query(StudySubject).filter_by(userId=target_user_id).order_by(StudySubject.subjectNumber.asc()).all()
        rows = [s.to_dict() for s in subjects]

    return {"success": True, "subjects": rows}
