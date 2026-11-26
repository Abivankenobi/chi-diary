from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from backend.auth_util import get_current_user
from backend.learning_journey import (
    get_learning_journey_state, update_adaptive_pacing,
    evaluate_probabilistic_prompt, record_prompt_interaction,
    generate_source_quiz, submit_source_quiz, get_active_source_quiz
)

router = APIRouter(prefix="/api/learning-journey", tags=["learning-journey"])

class PacingUpdateRequest(BaseModel):
    learningSpeed: str # 'slow', 'moderate', 'fast'
    pacingOverrides: Optional[Dict[str, Any]] = None

class EvaluatePromptRequest(BaseModel):
    category: str = "revision_reminder"
    promptTitle: Optional[str] = None
    promptContent: Optional[str] = None

class PromptInteractionRequest(BaseModel):
    status: str # 'CLICKED', 'DISMISSED', 'SHOWN'

class GenerateQuizRequest(BaseModel):
    topic: str
    subject: str = "Mathematics"
    conversationId: Optional[str] = None

class SubmitQuizRequest(BaseModel):
    selectedOptionIndex: int

@router.get("")
def get_journey(request: Request, subject: Optional[str] = None):
    user = get_current_user(request)
    target_id = user["id"] if user["role"] == "teen" else "teen-1"
    state = get_learning_journey_state(target_id, subject=subject)
    return {"success": True, "journey": state}

@router.patch("/pacing")
def patch_pacing(req: PacingUpdateRequest, request: Request):
    user = get_current_user(request)
    target_id = user["id"] if user["role"] == "teen" else "teen-1"
    res = update_adaptive_pacing(target_id, req.learningSpeed, req.pacingOverrides)
    return res

@router.post("/prompts/evaluate")
def evaluate_prompt(req: EvaluatePromptRequest, request: Request):
    user = get_current_user(request)
    target_id = user["id"] if user["role"] == "teen" else "teen-1"
    res = evaluate_probabilistic_prompt(target_id, req.category, req.promptTitle or "", req.promptContent or "")
    return {"success": True, "prompt": res}

@router.post("/prompts/{impression_id}/interact")
def interact_prompt(impression_id: str, req: PromptInteractionRequest, request: Request):
    user = get_current_user(request)
    res = record_prompt_interaction(impression_id, req.status)
    return res

@router.post("/source-quiz/generate")
def create_source_quiz(req: GenerateQuizRequest, request: Request):
    user = get_current_user(request)
    target_id = user["id"] if user["role"] == "teen" else "teen-1"
    quiz = generate_source_quiz(req.topic, req.subject, target_id, req.conversationId)
    return {"success": True, "quiz": quiz}

@router.get("/quiz")
def get_subject_quiz(request: Request, subject: Optional[str] = "Mathematics", topic: Optional[str] = None):
    user = get_current_user(request)
    target_id = user["id"] if user["role"] == "teen" else "teen-1"
    quiz = get_active_source_quiz(subject or "Mathematics", target_id, topic=topic)
    return {"success": True, "quiz": quiz}

@router.post("/source-quiz/{quiz_id}/submit")
def answer_source_quiz(quiz_id: str, req: SubmitQuizRequest, request: Request):
    user = get_current_user(request)
    target_id = user["id"] if user["role"] == "teen" else "teen-1"
    try:
        res = submit_source_quiz(quiz_id, req.selectedOptionIndex, target_id)
        return {"success": True, "result": res}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
