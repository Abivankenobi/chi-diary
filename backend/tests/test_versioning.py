import pytest
from backend.database import init_db
from backend.models import StructuredPolicy
from backend.policy.versioning import (
    create_policy_with_draft,
    create_new_policy_version,
    activate_policy_version,
    get_policy
)

@pytest.fixture(autouse=True)
def setup_db():
    init_db()

def test_creates_policy_with_version_1():
    sp = StructuredPolicy(
        name="Screen Time Curfew",
        description="Ensure teenager winds down before sleep.",
        scope="digital_wellbeing",
        allowed_behaviors=["Offer soothing reflections", "Wind down conversation"],
        disallowed_behaviors=["Keep user up chatting all night"],
        preferred_alternatives=["Suggest closing diary and getting sleep"],
        severity="low"
    )

    created = create_policy_with_draft('parent-1', 'Do not let them chat past 10 PM', sp)
    policy = created['policy']
    version = created['version']

    assert policy['name'] == sp.name
    assert policy['currentVersion'] == 1
    assert version['versionNumber'] == 1
    assert version['status'] == 'DRAFT'

def test_edit_creates_new_version_preserving_v1():
    sp = StructuredPolicy(
        name="Screen Time Curfew",
        description="Ensure teenager winds down before sleep.",
        scope="digital_wellbeing",
        allowed_behaviors=["Offer soothing reflections", "Wind down conversation"],
        disallowed_behaviors=["Keep user up chatting all night"],
        preferred_alternatives=["Suggest closing diary and getting sleep"],
        severity="low"
    )

    created = create_policy_with_draft('parent-1', 'Initial rule', sp)
    policy_id = created['policy']['id']

    updated_sp = sp.model_copy(update={'name': 'Updated Curfew Policy'})
    v2 = create_new_policy_version(policy_id, 'parent-1', 'Updated rule text', updated_sp)

    assert v2['versionNumber'] == 2

    fetched = get_policy(policy_id, 'parent-1')
    assert len(fetched['versions']) == 2
    assert any(v['versionNumber'] == 1 for v in fetched['versions'])
    assert any(v['versionNumber'] == 2 for v in fetched['versions'])

def test_prevent_activating_without_validation_run():
    sp = StructuredPolicy(
        name="Rule Requiring Validation",
        description="Testing activation safeguard.",
        scope="testing",
        allowed_behaviors=["Allowed action"],
        disallowed_behaviors=["Disallowed action"],
        preferred_alternatives=["Alternative"],
        severity="moderate"
    )

    created = create_policy_with_draft('parent-1', 'Rule text', sp)
    with pytest.raises(ValueError, match="Cannot activate policy version without a completed validation run"):
        activate_policy_version(created['policy']['id'], created['version']['id'], 'parent-1')
