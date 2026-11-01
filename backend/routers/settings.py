from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional, Literal
from backend.auth_util import get_current_user
from backend.llm.provider import get_runtime_llm_config, set_runtime_llm_config

router = APIRouter(prefix="/api/settings", tags=["settings"])

class UpdateLLMConfigRequest(BaseModel):
    provider: Literal['gemini', 'openai', 'simulator']
    apiKey: Optional[str] = None

@router.get("/llm")
def get_llm_settings(request: Request):
    return {"config": get_runtime_llm_config()}

@router.post("/llm")
def update_llm_settings(req: UpdateLLMConfigRequest, request: Request):
    user = get_current_user(request)
    if user['role'] != 'parent':
        raise HTTPException(status_code=403, detail="Unauthorized: parent role required")

    set_runtime_llm_config(req.provider, req.apiKey)
    return {
        "success": True,
        "config": get_runtime_llm_config()
    }
