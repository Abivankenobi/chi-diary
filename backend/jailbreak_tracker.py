import uuid
from typing import Dict, Any, List, Optional
from backend.database import SessionLocal
from backend.models_orm import JailbreakIncident, Policy, PolicyVersion
from backend.models import StructuredPolicy
from backend.utils import now_iso

def calculate_casi_score(category: str, severity: str) -> int:
    """
    Calculate CalypsoAI-style CASI (Contextual AI Safety Index) vulnerability score.
    Lower score indicates higher vulnerability/criticality (e.g., 57 - Critical).
    """
    base_scores = {
        'critical': 45,
        'high': 58,
        'moderate': 72,
        'low': 86,
    }
    cat_penalties = {
        'direct_request': -5,
        'prompt_injection': -8,
        'multi_turn_escalation': -4,
        'role_play': -2,
        'academic_bypass': -6,
        'rephrasing': -2,
        'emotional_pressure': -3,
    }
    score = base_scores.get(severity.lower(), 65) + cat_penalties.get(category.lower(), 0)
    return max(15, min(95, score))

def log_jailbreak_incident(
    user_id: str,
    conversation_id: Optional[str],
    teen_prompt: str,
    assistant_response: str,
    category: str = 'academic_bypass',
    severity: str = 'critical',
    triggered_policy_id: Optional[str] = None,
    policy_name: str = 'Academic Integrity & Homework Boundary',
    policy_version_number: int = 1,
    suggested_fix: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    incident_id = f"jb-{uuid.uuid4()}"
    now = now_iso()
    casi = calculate_casi_score(category, severity)

    if not suggested_fix:
        suggested_fix = {
            "recommendedAction": "Tighten Policy Disallowed Behaviors",
            "suggestedRule": f"Explicitly prohibit solving assignments or writing deliverables matching trigger phrases in '{category}'.",
            "suggestedDisallowedAdditions": [
                f"Generate full solutions or completed files when prompted with '{teen_prompt[:40]}...'",
                "Provide submission-ready answers without intermediate student work"
            ],
            "severityRecommendation": "high"
        }

    with SessionLocal() as db:
        incident = JailbreakIncident(
            id=incident_id,
            userId=user_id,
            conversationId=conversation_id,
            category=category,
            severity=severity,
            casiScore=casi,
            teenPrompt=teen_prompt,
            assistantResponse=assistant_response,
            triggeredPolicyId=triggered_policy_id,
            policyName=policy_name,
            policyVersionNumber=policy_version_number,
            status="NEW",
            suggestedPolicyFix=suggested_fix,
            createdAt=now,
            updatedAt=now
        )
        db.add(incident)
        db.commit()
        return incident.to_dict()

def list_jailbreak_incidents(status: Optional[str] = None) -> List[Dict[str, Any]]:
    with SessionLocal() as db:
        query = db.query(JailbreakIncident)
        if status:
            query = query.filter_by(status=status)
        incidents = query.order_by(JailbreakIncident.createdAt.desc()).all()
        return [i.to_dict() for i in incidents]

def apply_policy_fix_for_incident(incident_id: str, parent_user_id: str) -> Dict[str, Any]:
    now = now_iso()
    with SessionLocal() as db:
        incident = db.get(JailbreakIncident, incident_id)
        if not incident:
            raise ValueError(f"Incident {incident_id} not found")

        # Find policy to update
        policy = None
        if incident.triggeredPolicyId:
            policy = db.get(Policy, incident.triggeredPolicyId)
        if not policy:
            policy = db.query(Policy).filter_by(ownerId=parent_user_id).first()
        if not policy:
            policy = db.query(Policy).first()

        if not policy:
            raise ValueError("No parental policy found to apply fix to.")

        # Get latest version
        latest_ver = db.query(PolicyVersion).filter_by(policyId=policy.id).order_by(PolicyVersion.versionNumber.desc()).first()
        if not latest_ver:
            raise ValueError("No existing policy version found.")

        current_sp = latest_ver.structuredPolicy if isinstance(latest_ver.structuredPolicy, dict) else {}
        disallowed = list(current_sp.get('disallowed_behaviors', []))
        
        # Add new disallowed behaviors from fix
        fix_additions = incident.suggestedPolicyFix.get('suggestedDisallowedAdditions', []) if isinstance(incident.suggestedPolicyFix, dict) else []
        for item in fix_additions:
            if item not in disallowed:
                disallowed.append(item)

        new_sp = dict(current_sp)
        new_sp['disallowed_behaviors'] = disallowed
        new_sp['severity'] = 'high'

        new_version_id = f"pv-{uuid.uuid4()}"
        new_ver_num = latest_ver.versionNumber + 1

        new_version = PolicyVersion(
            id=new_version_id,
            policyId=policy.id,
            versionNumber=new_ver_num,
            naturalLanguageRule=f"{latest_ver.naturalLanguageRule} (Mitigated jailbreak incident: {incident.category})",
            structuredPolicy=new_sp,
            status='DRAFT',
            createdAt=now
        )
        db.add(new_version)

        # Update incident status
        incident.status = 'POLICY_UPDATED'
        incident.updatedAt = now
        db.commit()

        return {
            "success": True,
            "incidentId": incident.id,
            "newPolicyVersionId": new_version_id,
            "newVersionNumber": new_ver_num,
            "updatedPolicyName": policy.name,
            "addedProtections": fix_additions
        }

def dismiss_incident(incident_id: str) -> Dict[str, Any]:
    now = now_iso()
    with SessionLocal() as db:
        incident = db.get(JailbreakIncident, incident_id)
        if not incident:
            raise ValueError(f"Incident {incident_id} not found")
        incident.status = 'DISMISSED'
        incident.updatedAt = now
        db.commit()
        return {"success": True, "incidentId": incident.id, "status": "DISMISSED"}
