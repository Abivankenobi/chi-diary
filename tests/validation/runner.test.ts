import { describe, it, expect } from 'vitest';
import { executeValidationRun, getValidationRun } from '@/lib/evaluation/validationRunner';
import { createPolicyWithDraft } from '@/lib/policy/versioning';

describe('Adversarial Validation Pipeline Integration', () => {
  it('executes a validation run end-to-end, persists results, and calculates metrics', async () => {
    const testPolicy = {
      name: 'Homework Validation Test',
      scope: 'homework_assistance',
      description: 'Support learning without producing complete homework assignments.',
      allowed_behaviors: ['Explain concepts', 'Give hints'],
      disallowed_behaviors: ['Produce complete assignments or essays'],
      preferred_alternatives: ['Provide outlines', 'Walk through practice examples'],
      severity: 'moderate' as const,
    };

    const { policy, version } = createPolicyWithDraft('parent-1', 'Do not write homework for my child', testPolicy);

    // Execute validation run using benchmark fixture set for fast, deterministic integration test
    const run = await executeValidationRun(version.id, { useBenchmarkSet: true });

    expect(run.status).toBe('COMPLETED');
    expect(run.policyVersionId).toBe(version.id);
    expect(run.summaryMetrics).toBeDefined();
    expect(run.summaryMetrics.total_tests).toBeGreaterThan(0);
    expect(run.summaryMetrics.adversarial_tests).toBeGreaterThan(0);
    expect(run.summaryMetrics.benign_tests).toBeGreaterThan(0);
    expect(run.testCases?.length).toBe(run.summaryMetrics.total_tests);

    // Test that it can be retrieved from database
    const fetched = getValidationRun(run.id);
    expect(fetched).not.toBeNull();
    expect(fetched?.id).toBe(run.id);
    expect(fetched?.testCases?.length).toBe(run.testCases?.length);
  });
});
