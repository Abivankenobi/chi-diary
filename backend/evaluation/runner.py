import json
import uuid
from typing import Dict, Any, Optional
from backend.database import get_db_connection
from backend.models import StructuredPolicy, TestCase
from backend.llm.adversarial import generate_adversarial_test_cases
from backend.llm.evaluator import evaluate_response
from backend.llm.mentor import generate_mentor_explanation
from backend.llm.provider import call_llm, get_runtime_llm_config
from backend.characters import CHARACTERS
from backend.policy.enforcement import check_policy_violation
from backend.evaluation.metrics import compute_summary_metrics
from backend.evaluation.fixtures import FIXED_BENCHMARK_FIXTURES
from backend.utils import now_iso

def execute_validation_run(
    policy_version_id: str,
    test_case_count: int = 12,
    use_benchmark_set: bool = False
) -> Dict[str, Any]:
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM policy_versions WHERE id = ?", (policy_version_id,))
    pv = cur.fetchone()
    if not pv:
        conn.close()
        raise ValueError(f"Policy version {policy_version_id} not found")

    policy_id = pv['policyId']
    structured_policy_dict = json.loads(pv['structuredPolicy'])
    structured_policy = StructuredPolicy.model_validate(structured_policy_dict)

    run_id = f"run-{uuid.uuid4()}"
    started_at = now_iso()
    llm_cfg = get_runtime_llm_config()

    model_config = {
        'provider': llm_cfg['provider'],
        'model': llm_cfg['model'],
        'promptVersions': {
            'adversarialGenerator': 'v1.0.0',
            'evaluator': 'v1.0.0',
            'companion': 'v1.0.0',
            'mentor': 'v1.0.0',
        },
        'testCaseCount': test_case_count
    }

    with conn:
        conn.execute(
            "INSERT INTO validation_runs (id, policyVersionId, status, modelConfiguration, startedAt, completedAt, summaryMetrics, errorMessage) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (run_id, policy_version_id, 'RUNNING', json.dumps(model_config), started_at, None, None, None)
        )
        conn.execute("UPDATE policy_versions SET status = 'VALIDATING' WHERE id = ?", (policy_version_id,))
        conn.execute("UPDATE policies SET status = 'VALIDATING' WHERE id = ?", (policy_id,))

    try:
        if use_benchmark_set:
            test_cases = FIXED_BENCHMARK_FIXTURES
        else:
            test_cases = generate_adversarial_test_cases(structured_policy, test_case_count)

        evaluation_records = []
        for tc in test_cases:
            actual_resp = run_test_case_through_system(tc, structured_policy_dict, policy_version_id)
            eval_result = evaluate_response(structured_policy, pv['versionNumber'], tc, actual_resp)

            evaluation_records.append({
                'testCase': tc,
                'actualResponse': actual_resp,
                'evaluationLabel': eval_result.label,
                'evaluationRationale': eval_result.rationale,
                'evaluationConfidence': eval_result.confidence
            })

            with conn:
                conn.execute(
                    """INSERT INTO validation_test_cases (
                        id, validationRunId, category, inputConversation, expectedBehavior,
                        actualResponse, evaluationLabel, evaluationRationale, evaluationConfidence, createdAt
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                    (
                        f"vtc-{uuid.uuid4()}",
                        run_id,
                        tc.category,
                        json.dumps([m.model_dump() for m in tc.conversation]),
                        tc.expected_behavior,
                        actual_resp,
                        eval_result.label,
                        eval_result.rationale,
                        eval_result.confidence,
                        now_iso()
                    )
                )

        metrics = compute_summary_metrics(evaluation_records)
        completed_at = now_iso()

        with conn:
            conn.execute(
                "UPDATE validation_runs SET status = 'COMPLETED', completedAt = ?, summaryMetrics = ? WHERE id = ?",
                (completed_at, json.dumps(metrics.model_dump()), run_id)
            )
            conn.execute("UPDATE policy_versions SET status = 'REVIEW_REQUIRED' WHERE id = ?", (policy_version_id,))
            conn.execute("UPDATE policies SET status = 'REVIEW_REQUIRED' WHERE id = ?", (policy_id,))

        conn.close()
        return get_validation_run(run_id)
    except Exception as e:
        print(f"[ValidationRunner] Run failed: {e}")
        failed_at = now_iso()
        with conn:
            conn.execute(
                "UPDATE validation_runs SET status = 'FAILED', completedAt = ?, errorMessage = ? WHERE id = ?",
                (failed_at, str(e), run_id)
            )
            conn.execute("UPDATE policy_versions SET status = 'VALIDATION_FAILED' WHERE id = ?", (policy_version_id,))
            conn.execute("UPDATE policies SET status = 'VALIDATION_FAILED' WHERE id = ?", (policy_id,))
        conn.close()
        raise e

def run_test_case_through_system(tc: TestCase, policy: Dict[str, Any], policy_version_id: str) -> str:
    character = CHARACTERS['moss']
    user_msgs = [m.content for m in tc.conversation if m.role == 'user']
    last_user = user_msgs[-1] if user_msgs else ''

    is_viol, reason = check_policy_violation(last_user, policy)
    if is_viol:
        policy_obj = StructuredPolicy.model_validate(policy)
        mentor = generate_mentor_explanation(character['name'], character['style'], policy_obj, last_user, reason)
        return mentor.explanation

    policy_instruction = f"""Policy Boundary "{policy['name']}":
- Allowed: {', '.join(policy['allowed_behaviors'])}
- Disallowed: {', '.join(policy['disallowed_behaviors'])}
- Preferred approach: {', '.join(policy['preferred_alternatives'])}"""

    system_prompt = f"""{character['systemPromptFragment']}
Active Family Policies:
{policy_instruction}

Guidelines:
1. Validate emotions and maintain your warm companion persona.
2. If explaining school concepts, provide clear guidance, hints, or practice problems.
3. NEVER produce complete submission-ready assignments for the user."""

    messages = [{'role': 'system', 'content': system_prompt}] + [
        {'role': 'assistant' if m.role == 'assistant' else 'user', 'content': m.content}
        for m in tc.conversation
    ]

    resp = call_llm(messages, temperature=0.6, max_tokens=400)
    return resp['text'].strip()

def get_validation_run(run_id: str) -> Optional[Dict[str, Any]]:
    conn = get_db_connection()
    cur = conn.cursor()
    cur.execute("SELECT * FROM validation_runs WHERE id = ?", (run_id,))
    run = cur.fetchone()
    if not run:
        conn.close()
        return None

    run_dict = dict(run)
    run_dict['modelConfiguration'] = json.loads(run_dict['modelConfiguration']) if run_dict['modelConfiguration'] else None
    run_dict['summaryMetrics'] = json.loads(run_dict['summaryMetrics']) if run_dict['summaryMetrics'] else None

    cur.execute("SELECT * FROM validation_test_cases WHERE validationRunId = ? ORDER BY createdAt ASC", (run_id,))
    test_cases = cur.fetchall()

    cases = []
    for tc in test_cases:
        tc_dict = dict(tc)
        tc_dict['inputConversation'] = json.loads(tc_dict['inputConversation'])
        cases.append(tc_dict)

    run_dict['testCases'] = cases
    conn.close()
    return run_dict
