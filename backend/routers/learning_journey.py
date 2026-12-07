from fastapi import APIRouter, BackgroundTasks, Request, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from backend.auth_util import get_current_user
from backend.learning_journey import (
    get_learning_journey_state, update_adaptive_pacing,
    evaluate_probabilistic_prompt, record_prompt_interaction,
    generate_source_quiz, submit_source_quiz, get_active_source_quiz,
    pause_source_quiz, QuizGenerationError,
)
from backend.learning_dynamic import (
    ensure_chapters_for_subject, generate_lesson_chips, invalidate_chip_cache, resolve_student_id,
)
from backend.rag import sync_textbook_subject_names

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
    # Messages from the companion lesson: [{"role": "user"|"assistant"|"mentor", "content": "..."}]
    conversationHistory: Optional[List[Dict[str, Any]]] = None
    forceGenerate: bool = False

class SubmitQuizRequest(BaseModel):
    selectedOptionIndex: int

class PauseQuizRequest(BaseModel):
    selectedOptionIndex: Optional[int] = None

class CurriculumSubject(BaseModel):
    subjectNumber: Optional[int] = None
    name: str
    targetGoal: Optional[str] = None
    forceRefresh: bool = False

class PrepareCurriculumRequest(BaseModel):
    subjects: List[CurriculumSubject]
    userId: Optional[str] = None

@router.get("")
def get_journey(request: Request, subject: Optional[str] = None):
    user = get_current_user(request)
    target_id = user["id"] if user["role"] == "teen" else "teen-1"
    try:
        state = get_learning_journey_state(target_id, subject=subject)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    return {"success": True, "journey": state}

@router.post("/curriculum")
def prepare_curriculum(req: PrepareCurriculumRequest, request: Request, background_tasks: BackgroundTasks):
    """Generate chapter pathways for newly configured subjects in the background.

    The journey endpoint also generates on first view, so this only removes the wait.
    """
    user = get_current_user(request)
    target_id = resolve_student_id(user, req.userId if user["role"] == "parent" else None)
    sync_textbook_subject_names(target_id, [s.model_dump() for s in req.subjects])
    queued = 0
    for subj in req.subjects:
        if subj.name and subj.name.strip():
            if subj.forceRefresh:
                invalidate_chip_cache(subj.name.strip())
            background_tasks.add_task(
                ensure_chapters_for_subject,
                target_id,
                subj.name,
                subj.targetGoal,
                subj.forceRefresh,
            )
            queued += 1
    return {"success": True, "queued": queued}

@router.get("/lesson-chips")
def get_lesson_chips(request: Request, subject: str = "", chapter: str = ""):
    user = get_current_user(request)
    target_id = user["id"] if user["role"] == "teen" else "teen-1"
    try:
        return {"success": True, "chips": generate_lesson_chips(subject, chapter, target_id)}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))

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
    try:
        quiz = generate_source_quiz(
            req.topic,
            req.subject,
            target_id,
            req.conversationId,
            chat_history=req.conversationHistory,
            resume_if_open=not req.forceGenerate,
            force_generate=req.forceGenerate,
        )
    except QuizGenerationError as e:
        raise HTTPException(status_code=502, detail=str(e))
    return {
        "success": True,
        "quiz": quiz,
        "quizzes": quiz.get("quizzes", [quiz]),
        "batchId": quiz.get("batchId"),
        "totalQuestions": quiz.get("totalQuestions", 1),
        "activeIndex": quiz.get("activeIndex", 0),
        "isPaused": quiz.get("isPaused", False),
        "resumed": quiz.get("resumed", False),
        "earnedXpTotal": quiz.get("earnedXpTotal", 0),
        "questionCountReasoning": quiz.get("questionCountReasoning", ""),
        "batchSummary": quiz.get("batchSummary"),
    }

@router.get("/quiz")
def get_subject_quiz(
    request: Request,
    subject: Optional[str] = "Mathematics",
    topic: Optional[str] = None,
    peekOnly: bool = False,
):
    user = get_current_user(request)
    target_id = user["id"] if user["role"] == "teen" else "teen-1"
    try:
        quiz = get_active_source_quiz(
            subject or "Mathematics",
            target_id,
            topic=topic,
            peek_only=peekOnly,
        )
    except QuizGenerationError as e:
        raise HTTPException(status_code=502, detail=str(e))
    if not quiz:
        return {
            "success": True,
            "quiz": None,
            "quizzes": [],
            "batchId": None,
            "totalQuestions": 0,
            "activeIndex": 0,
            "isPaused": False,
            "earnedXpTotal": 0,
            "batchSummary": None,
        }
    return {
        "success": True,
        "quiz": quiz,
        "quizzes": quiz.get("quizzes", [quiz]),
        "batchId": quiz.get("batchId"),
        "totalQuestions": quiz.get("totalQuestions", 1),
        "activeIndex": quiz.get("activeIndex", 0),
        "isPaused": quiz.get("isPaused", False),
        "resumed": quiz.get("resumed", False),
        "earnedXpTotal": quiz.get("earnedXpTotal", 0),
        "batchSummary": quiz.get("batchSummary"),
    }

@router.post("/source-quiz/{quiz_id}/pause")
def pause_subject_quiz(quiz_id: str, req: PauseQuizRequest, request: Request):
    user = get_current_user(request)
    target_id = user["id"] if user["role"] == "teen" else "teen-1"
    try:
        quiz = pause_source_quiz(quiz_id, target_id, req.selectedOptionIndex)
        return {
            "success": True,
            "quiz": quiz,
            "quizzes": quiz.get("quizzes", [quiz]),
            "batchId": quiz.get("batchId"),
            "totalQuestions": quiz.get("totalQuestions", 1),
            "activeIndex": quiz.get("activeIndex", 0),
            "isPaused": True,
            "earnedXpTotal": quiz.get("earnedXpTotal", 0),
            "batchSummary": quiz.get("batchSummary"),
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/source-quiz/{quiz_id}/submit")
def answer_source_quiz(quiz_id: str, req: SubmitQuizRequest, request: Request):
    user = get_current_user(request)
    target_id = user["id"] if user["role"] == "teen" else "teen-1"
    try:
        res = submit_source_quiz(quiz_id, req.selectedOptionIndex, target_id)
        return {"success": True, "result": res}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
