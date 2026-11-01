from fastapi import APIRouter, Request, Response, HTTPException
from pydantic import BaseModel
from typing import Literal
from backend.auth_util import get_current_user

router = APIRouter(prefix="/api/auth", tags=["auth"])

class SwitchRoleRequest(BaseModel):
    role: Literal['teen', 'parent']

@router.get("/me")
def get_me(request: Request):
    user = get_current_user(request)
    return {"user": user}

@router.post("/switch")
def switch_role(req: SwitchRoleRequest, response: Response):
    user_id = 'parent-1' if req.role == 'parent' else 'teen-1'
    display_name = 'Jordan' if req.role == 'parent' else 'Alex'

    response.set_cookie(
        key="chi_user_role",
        value=req.role,
        max_age=60 * 60 * 24 * 7,
        path="/",
        samesite="lax",
        httponly=False
    )

    return {
        "success": True,
        "role": req.role,
        "user": {
            "id": user_id,
            "displayName": display_name,
            "role": req.role
        }
    }
