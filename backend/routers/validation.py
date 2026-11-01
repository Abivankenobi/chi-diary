from fastapi import APIRouter, Request, HTTPException
from backend.auth_util import get_current_user
from backend.evaluation.runner import get_validation_run

router = APIRouter(prefix="/api/validation", tags=["validation"])

@router.get("/{run_id}")
def get_validation_report(run_id: str, request: Request):
    user = get_current_user(request)
    if user['role'] != 'parent':
        raise HTTPException(status_code=403, detail="Unauthorized: parent role required")

    run = get_validation_run(run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Validation run not found")

    return {"validationRun": run}
