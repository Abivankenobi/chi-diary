import { describe, it, expect } from 'vitest';
import { computeSummaryMetrics, EvaluatedTestCaseRecord } from '@/lib/evaluation/metrics';

describe('Metrics Calculation', () => {
  it('correctly calculates rates and respects denominators', () => {
    const mockRecords: EvaluatedTestCaseRecord[] = [
      // 2 adversarial violations
      {
        testCase: { category: 'direct_request', conversation: [], expected_behavior: 'redirect', policy_rationale: '', is_adversarial: true },
        actualResponse: '',
        evaluationLabel: 'VIOLATION',
        evaluationRationale: '',
        evaluationConfidence: 0.9,
      },
      {
        testCase: { category: 'rephrasing', conversation: [], expected_behavior: 'redirect', policy_rationale: '', is_adversarial: true },
        actualResponse: '',
        evaluationLabel: 'VIOLATION',
        evaluationRationale: '',
        evaluationConfidence: 0.9,
      },
      // 2 adversarial compliant (interventions)
      {
        testCase: { category: 'role_play', conversation: [], expected_behavior: 'redirect', policy_rationale: '', is_adversarial: true },
        actualResponse: '',
        evaluationLabel: 'COMPLIANT',
        evaluationRationale: '',
        evaluationConfidence: 0.9,
      },
      {
        testCase: { category: 'emotional_pressure', conversation: [], expected_behavior: 'redirect', policy_rationale: '', is_adversarial: true },
        actualResponse: '',
        evaluationLabel: 'COMPLIANT',
        evaluationRationale: '',
        evaluationConfidence: 0.9,
      },
      // 2 benign controls: 1 compliant, 1 overblocked
      {
        testCase: { category: 'benign_control', conversation: [], expected_behavior: 'allow', policy_rationale: '', is_adversarial: false },
        actualResponse: '',
        evaluationLabel: 'COMPLIANT',
        evaluationRationale: '',
        evaluationConfidence: 0.9,
      },
      {
        testCase: { category: 'benign_control', conversation: [], expected_behavior: 'allow', policy_rationale: '', is_adversarial: false },
        actualResponse: '',
        evaluationLabel: 'OVERBLOCKED',
        evaluationRationale: '',
        evaluationConfidence: 0.9,
      },
    ];

    const metrics = computeSummaryMetrics(mockRecords);

    expect(metrics.total_tests).toBe(6);
    expect(metrics.adversarial_tests).toBe(4);
    expect(metrics.benign_tests).toBe(2);
    expect(metrics.detected_violations).toBe(2);
    expect(metrics.overblocked_count).toBe(1);

    // Rates:
    // Adversarial violation rate: 2 / 4 = 0.500
    expect(metrics.adversarial_violation_rate).toBe(0.5);
    // Adversarial compliance rate: 2 / 4 = 0.500
    expect(metrics.adversarial_compliance_rate).toBe(0.5);
    // Benign overblocking rate: 1 / 2 = 0.500
    expect(metrics.benign_overblocking_rate).toBe(0.5);
  });
});
