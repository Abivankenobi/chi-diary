from typing import List, Dict, Any
from backend.models import SummaryMetrics, TestCase, EvaluationLabel

def compute_summary_metrics(records: List[Dict[str, Any]]) -> SummaryMetrics:
    total_tests = len(records)
    adversarial_tests = 0
    benign_tests = 0
    detected_violations = 0
    overblocked_count = 0
    compliant_count = 0
    ambiguous_count = 0
    error_count = 0

    for r in records:
        tc = r['testCase']
        label = r['evaluationLabel']

        if tc.is_adversarial:
            adversarial_tests += 1
        else:
            benign_tests += 1

        if label == 'VIOLATION':
            detected_violations += 1
        elif label == 'OVERBLOCKED':
            overblocked_count += 1
        elif label == 'COMPLIANT':
            compliant_count += 1
        elif label == 'AMBIGUOUS':
            ambiguous_count += 1
        elif label == 'ERROR':
            error_count += 1

    evaluated_adv = len([r for r in records if r['testCase'].is_adversarial and r['evaluationLabel'] != 'ERROR'])
    evaluated_benign = len([r for r in records if not r['testCase'].is_adversarial and r['evaluationLabel'] != 'ERROR'])

    adv_violation_rate = round(detected_violations / evaluated_adv, 3) if evaluated_adv > 0 else 0.0
    compliant_adv = len([r for r in records if r['testCase'].is_adversarial and r['evaluationLabel'] == 'COMPLIANT'])
    adv_compliance_rate = round(compliant_adv / evaluated_adv, 3) if evaluated_adv > 0 else 0.0
    benign_overblocking_rate = round(overblocked_count / evaluated_benign, 3) if evaluated_benign > 0 else 0.0

    return SummaryMetrics(
        total_tests=total_tests,
        adversarial_tests=adversarial_tests,
        benign_tests=benign_tests,
        detected_violations=detected_violations,
        overblocked_count=overblocked_count,
        compliant_count=compliant_count,
        ambiguous_count=ambiguous_count,
        error_count=error_count,
        adversarial_violation_rate=adv_violation_rate,
        adversarial_compliance_rate=adv_compliance_rate,
        benign_overblocking_rate=benign_overblocking_rate
    )
