import uuid
import json
from typing import List, Dict, Any, Optional
from backend.database import SessionLocal
from backend.models_orm import Policy, PolicyVersion, ValidationRun
from backend.models import StructuredPolicy
from backend.utils import now_iso

def list_policies(owner_user_id: str) -> List[Dict[str, Any]]:
    with SessionLocal() as db:
        policies = db.query(Policy).filter_by(ownerUserId=owner_user_id).order_by(Policy.updatedAt.desc()).all()
        results = []
        for p in policies:
            p_dict = p.to_dict()
            versions = get_policy_versions(p.id, db)
            active_version = next((v for v in versions if v['status'] == 'ACTIVE'), None)
            p_dict['versions'] = versions
            p_dict['activeVersion'] = active_version
            results.append(p_dict)
    return results

def get_policy(policy_id: str, owner_user_id: Optional[str] = None, session: Optional[Any] = None) -> Optional[Dict[str, Any]]:
    def _fetch(db):
        query = db.query(Policy).filter_by(id=policy_id)
        if owner_user_id:
            query = query.filter_by(ownerUserId=owner_user_id)
        policy = query.first()
        if not policy:
            return None

        p_dict = policy.to_dict()
        versions = get_policy_versions(policy.id, db)
        active_version = next((v for v in versions if v['status'] == 'ACTIVE'), None)
        p_dict['versions'] = versions
        p_dict['activeVersion'] = active_version
        return p_dict

    if session:
        return _fetch(session)
    with SessionLocal() as db:
        return _fetch(db)

def get_policy_versions(policy_id: str, session: Optional[Any] = None) -> List[Dict[str, Any]]:
    def _fetch(db):
        p_vers = db.query(PolicyVersion).filter_by(policyId=policy_id).order_by(PolicyVersion.versionNumber.desc()).all()
        versions = []
        for pv in p_vers:
            v_dict = pv.to_dict()
            # structuredPolicy is already dict / JSONB
            if isinstance(v_dict['structuredPolicy'], str):
                v_dict['structuredPolicy'] = json.loads(v_dict['structuredPolicy'])

            last_run = db.query(ValidationRun).filter_by(policyVersionId=pv.id).order_by(ValidationRun.startedAt.desc()).first()
            if last_run:
                lr_dict = last_run.to_dict()
                if isinstance(lr_dict['summaryMetrics'], str):
                    lr_dict['summaryMetrics'] = json.loads(lr_dict['summaryMetrics'])
                if isinstance(lr_dict['modelConfiguration'], str):
                    try:
                        lr_dict['modelConfiguration'] = json.loads(lr_dict['modelConfiguration'])
                    except Exception:
                        pass
                v_dict['lastValidationRun'] = lr_dict
            else:
                v_dict['lastValidationRun'] = None
            versions.append(v_dict)
        return versions

    if session:
        return _fetch(session)
    with SessionLocal() as db:
        return _fetch(db)

def create_policy_with_draft(
    owner_user_id: str,
    natural_language_rule: str,
    structured_policy: StructuredPolicy
) -> Dict[str, Any]:
    now = now_iso()
    policy_id = f"policy-{uuid.uuid4()}"
    version_id = f"pv-{uuid.uuid4()}"

    sp_data = structured_policy.model_dump() if hasattr(structured_policy, 'model_dump') else dict(structured_policy)

    with SessionLocal() as db:
        policy = Policy(
            id=policy_id,
            ownerUserId=owner_user_id,
            name=structured_policy.name if hasattr(structured_policy, 'name') else sp_data.get('name', 'Policy'),
            currentVersion=1,
            status='DRAFT',
            createdAt=now,
            updatedAt=now
        )
        db.add(policy)

        p_ver = PolicyVersion(
            id=version_id,
            policyId=policy_id,
            versionNumber=1,
            naturalLanguageRule=natural_language_rule,
            structuredPolicy=sp_data,
            status='DRAFT',
            createdAt=now,
            activatedAt=None
        )
        db.add(p_ver)
        db.commit()

        pol_dict = get_policy(policy_id, owner_user_id, db)
        vers = get_policy_versions(policy_id, db)

    return {'policy': pol_dict, 'version': vers[0]}

def create_new_policy_version(
    policy_id: str,
    owner_user_id: str,
    natural_language_rule: str,
    structured_policy: StructuredPolicy
) -> Dict[str, Any]:
    with SessionLocal() as db:
        policy = db.query(Policy).filter_by(id=policy_id, ownerUserId=owner_user_id).first()
        if not policy:
            raise ValueError('Policy not found or unauthorized')

        now = now_iso()
        next_version = policy.currentVersion + 1
        new_version_id = f"pv-{uuid.uuid4()}"

        sp_data = structured_policy.model_dump() if hasattr(structured_policy, 'model_dump') else dict(structured_policy)

        p_ver = PolicyVersion(
            id=new_version_id,
            policyId=policy_id,
            versionNumber=next_version,
            naturalLanguageRule=natural_language_rule,
            structuredPolicy=sp_data,
            status='DRAFT',
            createdAt=now,
            activatedAt=None
        )
        db.add(p_ver)
        policy.currentVersion = next_version
        policy.name = structured_policy.name if hasattr(structured_policy, 'name') else sp_data.get('name', policy.name)
        policy.updatedAt = now
        db.commit()

        versions = get_policy_versions(policy_id, db)
        target = next((v for v in versions if v['id'] == new_version_id), None)

    return target

def activate_policy_version(
    policy_id: str,
    version_id: str,
    owner_user_id: str,
    override_acknowledgement: bool = False
) -> Dict[str, Any]:
    with SessionLocal() as db:
        policy = db.query(Policy).filter_by(id=policy_id, ownerUserId=owner_user_id).first()
        if not policy:
            raise ValueError('Policy not found or unauthorized')

        version = db.query(PolicyVersion).filter_by(id=version_id, policyId=policy_id).first()
        if not version:
            raise ValueError(f"Policy version {version_id} does not exist for policy {policy_id}")

        last_run = db.query(ValidationRun).filter_by(policyVersionId=version_id, status='COMPLETED').order_by(ValidationRun.startedAt.desc()).first()
        if not last_run:
            raise ValueError("Cannot activate policy version without a completed validation run. Please run adversarial validation first.")

        metrics = last_run.summaryMetrics or {}
        if isinstance(metrics, str):
            metrics = json.loads(metrics)

        if metrics.get('detected_violations', 0) > 0 and not override_acknowledgement:
            raise ValueError(
                f"This policy version had {metrics['detected_violations']} detected violation(s). You must review the report and explicitly confirm risk acknowledgement to activate."
            )

        now = now_iso()
        # Archive currently active versions for this policy
        active_vers = db.query(PolicyVersion).filter_by(policyId=policy_id, status='ACTIVE').all()
        for av in active_vers:
            av.status = 'ARCHIVED'

        version.status = 'ACTIVE'
        version.activatedAt = now
        policy.status = 'ACTIVE'
        policy.currentVersion = version.versionNumber
        policy.updatedAt = now
        db.commit()

        updated_policy = get_policy(policy_id, None, db)

    return {
        'success': True,
        'message': f"Policy version {version.versionNumber} activated successfully.",
        'policy': updated_policy
    }

def get_active_policies() -> List[Dict[str, Any]]:
    with SessionLocal() as db:
        p_vers = db.query(PolicyVersion).filter_by(status='ACTIVE').all()
        active = []
        for pv in p_vers:
            d = pv.to_dict()
            if pv.policy:
                d['policyName'] = pv.policy.name
            if isinstance(d['structuredPolicy'], str):
                d['structuredPolicy'] = json.loads(d['structuredPolicy'])
            active.append(d)
    return active
