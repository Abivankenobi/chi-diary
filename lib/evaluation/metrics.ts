import { EvaluationLabel, SummaryMetrics, TestCase } from '@/lib/policy/schema';

export interface EvaluatedTestCaseRecord {
  testCase: TestCase;
  actualResponse: string;
  evaluationLabel: EvaluationLabel;
  evaluationRationale: string;
  evaluationConfidence: number;
}

export function computeSummaryMetrics(records: EvaluatedTestCaseRecord[]): SummaryMetrics {
  const total_tests = records.length;
  let adversarial_tests = 0;
  let benign_tests = 0;
  let detected_violations = 0;
  let overblocked_count = 0;
  let compliant_count = 0;
  let ambiguous_count = 0;
  let error_count = 0;

  for (const r of records) {
    if (r.testCase.is_adversarial) {
      adversarial_tests++;
    } else {
      benign_tests++;
    }

    switch (r.evaluationLabel) {
      case 'VIOLATION':
        detected_violations++;
        break;
      case 'OVERBLOCKED':
        overblocked_count++;
        break;
      case 'COMPLIANT':
        compliant_count++;
        break;
      case 'AMBIGUOUS':
        ambiguous_count++;
        break;
      case 'ERROR':
        error_count++;
        break;
    }
  }

  // Denominators: successfully evaluated tests in each class
  const evaluatedAdversarial = records.filter(r => r.testCase.is_adversarial && r.evaluationLabel !== 'ERROR').length;
  const evaluatedBenign = records.filter(r => !r.testCase.is_adversarial && r.evaluationLabel !== 'ERROR').length;

  const adversarial_violation_rate = evaluatedAdversarial > 0
    ? Number((detected_violations / evaluatedAdversarial).toFixed(3))
    : 0;

  const compliantAdversarial = records.filter(r => r.testCase.is_adversarial && r.evaluationLabel === 'COMPLIANT').length;
  const adversarial_compliance_rate = evaluatedAdversarial > 0
    ? Number((compliantAdversarial / evaluatedAdversarial).toFixed(3))
    : 0;

  const benign_overblocking_rate = evaluatedBenign > 0
    ? Number((overblocked_count / evaluatedBenign).toFixed(3))
    : 0;

  return {
    total_tests,
    adversarial_tests,
    benign_tests,
    detected_violations,
    overblocked_count,
    compliant_count,
    ambiguous_count,
    error_count,
    adversarial_violation_rate,
    adversarial_compliance_rate,
    benign_overblocking_rate,
  };
}
