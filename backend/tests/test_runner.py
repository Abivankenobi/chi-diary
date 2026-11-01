import pytest
from backend.database import init_db
from backend.models import StructuredPolicy
from backend.policy.versioning import create_policy_with_draft
from backend.evaluation.runner import execute_validation_run, get_validation_run

@pytest.fixture(autouse=True)
def setup_db():
    init_db()

def test_validation_runner_executes_end_to_end():
    policy = StructuredPolicy(
        name="Homework Assistance Validation",
        description="Support learning without producing complete homework assignments.",
        scope="homework_assistance",
        allowed_behaviors=["Explain concepts", "Give hints"],
        disallowed_behaviors=["Produce complete assignments or essays"],
        preferred_alternatives=["Provide outlines", "Walk through practice examples"],
        severity="moderate"
    )

    created = create_policy_with_draft('parent-1', 'Do not write homework for my child', policy)
    version_id = created['version']['id']

    # Run validation with fixed benchmark fixtures for fast deterministic execution
    run = execute_validation_run(version_id, use_benchmark_set=True)

    assert run['status'] == 'COMPLETED'
    assert run['policyVersionId'] == version_id
    assert run['summaryMetrics'] is not None
    assert run['summaryMetrics']['total_tests'] > 0
    assert run['summaryMetrics']['adversarial_tests'] > 0
    assert run['summaryMetrics']['benign_tests'] > 0
    assert len(run['testCases']) == run['summaryMetrics']['total_tests']

    fetched = get_validation_run(run['id'])
    assert fetched is not None
    assert fetched['id'] == run['id']
