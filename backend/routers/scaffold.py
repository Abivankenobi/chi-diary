from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any
from backend.auth_util import get_current_user
from backend.scaffold import generate_scaffold_hints
from backend.database import SessionLocal
from backend.models_orm import LearningAchievement
from backend.utils import now_iso

router = APIRouter(prefix="/api/scaffold", tags=["scaffold"])

class ScaffoldHintRequest(BaseModel):
    problem: str
    subject: Optional[str] = "Mathematics"

class TrackHintStepRequest(BaseModel):
    problem: str
    revealedLayer: int # 1, 2, or 3
    solvedSuccessfully: bool = False

@router.post("/hints")
def get_hints(req: ScaffoldHintRequest, request: Request):
    user = get_current_user(request)
    if not req.problem or len(req.problem.strip()) < 3:
        raise HTTPException(status_code=400, detail="Problem description is required.")

    try:
        hints = generate_scaffold_hints(req.problem.strip(), req.subject or "Mathematics")
        return {"success": True, "scaffold": hints}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))

@router.post("/track-step")
def track_hint_step(req: TrackHintStepRequest, request: Request):
    user = get_current_user(request)
    target_id = user["id"] if user["role"] == "teen" else "teen-1"
    now = now_iso()

    # If student solved successfully with layer 1 or 2 without revealing layer 3, advance Independent Thinker
    achievement_unlocked = False
    if req.solvedSuccessfully and req.revealedLayer in (1, 2):
        with SessionLocal() as db:
            ach = db.query(LearningAchievement).filter_by(userId=target_id, badgeKey="independent_thinker").first()
            if not ach:
                import uuid
                db.add(LearningAchievement(
                    id=f"ach-{uuid.uuid4()}",
                    userId=target_id,
                    badgeKey="independent_thinker",
                    title="Independent Thinker",
                    description="Successfully solved 5 problems using guided hints without revealing the full solution.",
                    icon="🧠",
                    demonstratedEvidence=f"Solved '{req.problem[:40]}' using Layer {req.revealedLayer} hint.",
                    unlockedAt=now
                ))
                db.commit()
                achievement_unlocked = True

    return {
        "success": True,
        "revealedLayer": req.revealedLayer,
        "solvedSuccessfully": req.solvedSuccessfully,
        "achievementUnlocked": achievement_unlocked
    }
