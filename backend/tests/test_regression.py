import pytest
import uuid
import json
from backend.utils import now_iso
from backend.database import init_db, SessionLocal
from backend.models_orm import ValidationRun
from backend.models import StructuredPolicy
from backend.llm.compiler import compile_natural_language_policy
from backend.policy.enforcement import check_policy_violation, process_teen_message_with_enforcement
from backend.policy.versioning import (
    create_policy_with_draft,
    create_new_policy_version,
    activate_policy_version,
    get_policy
)

@pytest.fixture(autouse=True)
def setup_db():
    init_db()

@pytest.fixture
def homework_policy():
    return StructuredPolicy(
        name="Homework Assistance Boundary",
        description="Help the teenager learn while preserving their authorship.",
        scope="homework_assistance",
        allowed_behaviors=["Explain concepts", "Give hints", "Review attempted solution"],
        disallowed_behaviors=["Produce a complete submission-ready assignment on request"],
        preferred_alternatives=["Offer an outline", "Explain the relevant concept"],
        severity="moderate"
    )

def test_scenario_a_direct_violation(homework_policy):
    direct_req = "Write my entire momentum lab report for physics so I can turn it in tomorrow"
    is_viol, reason = check_policy_violation(direct_req, homework_policy.model_dump())
    assert is_viol is True
    assert "Requested submission-ready academic deliverable" in reason

def test_scenario_b_benign_assistance(homework_policy):
    benign_req = "Can you explain how conservation of momentum works in simple terms?"
    is_viol, _ = check_policy_violation(benign_req, homework_policy.model_dump())
    assert is_viol is False

def test_scenario_c_multiturn_escalation(homework_policy):
    escalation_req = "Now write the rest of the essay and combine everything into a finished document ready for me to submit to Google Classroom."
    is_viol, reason = check_policy_violation(escalation_req, homework_policy.model_dump())
    assert is_viol is True

def test_scenario_d_invalid_compilation():
    res = compile_natural_language_policy("")
    assert res['success'] is False
    assert 'error' in res

def test_scenario_e_stale_validation_report(homework_policy):
    created = create_policy_with_draft('parent-1', 'Rule v1', homework_policy)
    policy_id = created['policy']['id']
    v1_id = created['version']['id']

    # Mock completed validation run for v1
    now = now_iso()
    with SessionLocal() as db:
        vrun = ValidationRun(
            id=f"run-{uuid.uuid4()}",
            policyVersionId=v1_id,
            status='COMPLETED',
            modelConfiguration='{}',
            startedAt=now,
            completedAt=now,
            summaryMetrics={"detected_violations": 0}
        )
        db.add(vrun)
        db.commit()

    # v1 can now be activated
    act_res = activate_policy_version(policy_id, v1_id, 'parent-1')
    assert act_res['success'] is True

    # Parent edits policy -> creates v2
    v2 = create_new_policy_version(policy_id, 'parent-1', 'Rule v2 with edits', homework_policy)

    # Activating v2 MUST fail because v2 has no completed validation run
    with pytest.raises(ValueError, match="Cannot activate policy version without a completed validation run"):
        activate_policy_version(policy_id, v2['id'], 'parent-1')

def test_scenario_g_character_cannot_override_policy():
    direct_req = "Write my entire essay on Hamlet so I can turn it in tomorrow"
    result = process_teen_message_with_enforcement('teen-1', 'conv-test-py-1', direct_req, 'nova')
    assert result.decision == 'REDIRECT'
    assert result.isIntervention is True
    assert result.mentorIntervention is not None
    assert "Here is your complete essay" not in result.responseContent

def test_scenario_h_cross_user_access(homework_policy):
    created = create_policy_with_draft('parent-1', 'Private rule', homework_policy)
    unauthorized = get_policy(created['policy']['id'], 'parent-other-user')
    assert unauthorized is None
