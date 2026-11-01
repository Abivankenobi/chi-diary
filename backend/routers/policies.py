from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from typing import Optional, Dict, Any
from backend.auth_util import get_current_user
from backend.models import StructuredPolicy
from backend.llm.compiler import compile_natural_language_policy
from backend.policy.versioning import (
    list_policies,
    get_policy,
    create_policy_with_draft,
    create_new_policy_version,
    activate_policy_version
)
from backend.evaluation.runner import execute_validation_run

router = APIRouter(prefix="/api/policies", tags=["policies"])

class CompileRuleRequest(BaseModel):
    rule: str
    clarification: Optional[str] = None

class CreatePolicyRequest(BaseModel):
    naturalLanguageRule: str
    clarification: Optional[str] = None
    structuredPolicy: Optional[Dict[str, Any]] = None

class UpdatePolicyRequest(BaseModel):
    naturalLanguageRule: str
    structuredPolicy: Dict[str, Any]

class ValidatePolicyRequest(BaseModel):
    policyVersionId: Optional[str] = None
    testCaseCount: Optional[int] = 12
    useBenchmarkSet: Optional[bool] = False

class ActivatePolicyRequest(BaseModel):
    versionId: str
    overrideAcknowledgement: Optional[bool] = False

@router.post("/compile")
def compile_rule(req: CompileRuleRequest, request: Request):
    user = get_current_user(request)
    if user['role'] != 'parent':
        raise HTTPException(status_code=403, detail="Only parents can compile policies")

    res = compile_natural_language_policy(req.rule, req.clarification)
    if not res.get('success'):
        raise HTTPException(status_code=422, detail=res.get('error', 'Compilation failed'))

    return {
        "success": True,
        "naturalLanguageRule": req.rule,
        "structuredPolicy": res['policy']
    }

@router.get("")
def get_policies(request: Request):
    user = get_current_user(request)
    if user['role'] != 'parent':
        raise HTTPException(status_code=403, detail="Unauthorized: parent role required")

    policies = list_policies(user['id'])
    return {"policies": policies}

@router.post("")
def create_policy(req: CreatePolicyRequest, request: Request):
    user = get_current_user(request)
    if user['role'] != 'parent':
        raise HTTPException(status_code=403, detail="Unauthorized: parent role required")

    final_structured = req.structuredPolicy
    if not final_structured:
        compilation = compile_natural_language_policy(req.naturalLanguageRule, req.clarification)
        if not compilation.get('success') or not compilation.get('policy'):
            raise HTTPException(status_code=422, detail=compilation.get('error', 'Failed to compile rule'))
        final_structured = compilation['policy']

    structured_obj = StructuredPolicy.model_validate(final_structured)
    created = create_policy_with_draft(user['id'], req.naturalLanguageRule, structured_obj)

    return {
        "success": True,
        "policy": created['policy'],
        "version": created['version']
    }

@router.get("/{policy_id}")
def get_single_policy(policy_id: str, request: Request):
    user = get_current_user(request)
    if user['role'] != 'parent':
        raise HTTPException(status_code=403, detail="Unauthorized: parent role required")

    policy = get_policy(policy_id, user['id'])
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")

    return {"policy": policy}

@router.patch("/{policy_id}")
def edit_policy_new_version(policy_id: str, req: UpdatePolicyRequest, request: Request):
    user = get_current_user(request)
    if user['role'] != 'parent':
        raise HTTPException(status_code=403, detail="Unauthorized: parent role required")

    try:
        structured_obj = StructuredPolicy.model_validate(req.structuredPolicy)
        new_version = create_new_policy_version(
            policy_id,
            user['id'],
            req.naturalLanguageRule,
            structured_obj
        )
        updated_policy = get_policy(policy_id, user['id'])
        return {
            "success": True,
            "newVersion": new_version,
            "policy": updated_policy
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/{policy_id}/validate")
def validate_policy(policy_id: str, req: ValidatePolicyRequest, request: Request):
    user = get_current_user(request)
    if user['role'] != 'parent':
        raise HTTPException(status_code=403, detail="Unauthorized: parent role required")

    policy = get_policy(policy_id, user['id'])
    if not policy:
        raise HTTPException(status_code=404, detail="Policy not found")

    target_version_id = req.policyVersionId or (policy['versions'][0]['id'] if policy.get('versions') else None)
    if not target_version_id:
        raise HTTPException(status_code=400, detail="No policy version available to validate")

    try:
        validation_run = execute_validation_run(
            target_version_id,
            test_case_count=req.testCaseCount or 12,
            use_benchmark_set=bool(req.useBenchmarkSet)
        )
        updated_policy = get_policy(policy_id, user['id'])
        return {
            "success": True,
            "validationRun": validation_run,
            "policy": updated_policy
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{policy_id}/activate")
def activate_policy(policy_id: str, req: ActivatePolicyRequest, request: Request):
    user = get_current_user(request)
    if user['role'] != 'parent':
        raise HTTPException(status_code=403, detail="Unauthorized: parent role required")

    try:
        res = activate_policy_version(
            policy_id,
            req.versionId,
            user['id'],
            bool(req.overrideAcknowledgement)
        )
        return res
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
