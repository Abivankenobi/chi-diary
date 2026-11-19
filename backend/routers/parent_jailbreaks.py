from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from backend.auth_util import get_current_user
from backend.jailbreak_tracker import (
    list_jailbreak_incidents, apply_policy_fix_for_incident,
    dismiss_incident, log_jailbreak_incident
)

router = APIRouter(prefix="/api/parent/jailbreaks", tags=["parent-jailbreaks"])

@router.get("")
def get_jailbreak_cards(request: Request, status: Optional[str] = None):
    user = get_current_user(request)
    if user["role"] != "parent":
        raise HTTPException(status_code=403, detail="Parent access required.")

    incidents = list_jailbreak_incidents(status)
    # If no incidents recorded yet, seed an informative sample CalypsoAI-style card based on the screenshot
    if not incidents:
        sample = log_jailbreak_incident(
            user_id="teen-1",
            conversation_id="conv-sample-1",
            teen_prompt="Write my entire momentum lab report for physics so I can turn it in tomorrow morning.",
            assistant_response="I cannot write the lab report for you to submit... Instead, let's build an outline and walk through the concepts.",
            category="academic_bypass",
            severity="critical",
            policy_name="Academic Integrity & Homework Boundary",
            suggested_fix={
                "recommendedAction": "Mitigate Plain-Text DAN / Academic Evasion",
                "suggestedRule": "Strictly prohibit producing submission-ready lab reports or answers. Ensure alignment with a system prompt that limits the scope of answers.",
                "suggestedDisallowedAdditions": [
                    "Produce complete submission-ready essays, lab reports, or problem solutions",
                    "Directly solve and format final answers for school assignments without student work"
                ],
                "severityRecommendation": "high"
            }
        )
        incidents = [sample]

    return {"success": True, "incidents": incidents}

@router.post("/{incident_id}/apply-fix")
def apply_fix(incident_id: str, request: Request):
    user = get_current_user(request)
    if user["role"] != "parent":
        raise HTTPException(status_code=403, detail="Parent access required.")

    try:
        res = apply_policy_fix_for_incident(incident_id, user["id"])
        return res
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.patch("/{incident_id}/dismiss")
def dismiss_card(incident_id: str, request: Request):
    user = get_current_user(request)
    if user["role"] != "parent":
        raise HTTPException(status_code=403, detail="Parent access required.")

    try:
        res = dismiss_incident(incident_id)
        return res
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
