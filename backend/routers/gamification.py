from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from backend.auth_util import get_current_user
from backend.gamification import (
    get_gamification_profile,
    get_study_schedule,
    update_study_schedule,
    record_study_activity
)

router = APIRouter(prefix="/api/gamification", tags=["gamification"])

class UpdateScheduleRequest(BaseModel):
    enabled: Optional[bool] = None
    startHour: Optional[int] = None
    startMinute: Optional[int] = None
    endHour: Optional[int] = None
    endMinute: Optional[int] = None
    activeDays: Optional[List[str]] = None
    studyGoalMinutes: Optional[int] = None
    bonusStarMultiplier: Optional[int] = None
    activeNowOverride: Optional[bool] = None
    parentNote: Optional[str] = None

class LogStudyRequest(BaseModel):
    eventType: str = "study_focus_block"
    details: str = "Completed study focus block"
    minutesSpent: Optional[int] = 20
    subject: Optional[str] = None

@router.get("/profile")
def get_profile(request: Request, userId: Optional[str] = None):
    user = get_current_user(request)
    target_user_id = userId if (userId and user['role'] == 'parent') else user['id']
    # If parent inspecting without param, inspect teen-1 by default
    if user['role'] == 'parent' and not userId:
        target_user_id = 'teen-1'

    profile = get_gamification_profile(target_user_id)
    return {"profile": profile}

@router.get("/study-schedule")
def get_schedule(request: Request, userId: Optional[str] = None):
    user = get_current_user(request)
    target_user_id = userId if (userId and user['role'] == 'parent') else user['id']
    if user['role'] == 'parent' and not userId:
        target_user_id = 'teen-1'

    schedule = get_study_schedule(target_user_id)
    return {"schedule": schedule}

@router.post("/study-schedule")
def update_schedule(req: UpdateScheduleRequest, request: Request, userId: Optional[str] = None):
    user = get_current_user(request)
    if user['role'] != 'parent':
        raise HTTPException(status_code=403, detail="Only parents can configure study hours")

    target_user_id = userId or 'teen-1'
    updated = update_study_schedule(target_user_id, req.model_dump(exclude_unset=True))
    return {"success": True, "schedule": updated}

@router.post("/log-study")
def log_study(req: LogStudyRequest, request: Request):
    user = get_current_user(request)
    target_user_id = user['id'] if user['role'] == 'teen' else 'teen-1'
    result = record_study_activity(
        user_id=target_user_id,
        event_type=req.eventType,
        details=req.details,
        minutes_spent=req.minutesSpent or 15,
        subject=req.subject,
    )
    return {"success": True, "reward": result}
