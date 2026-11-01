import { describe, it, expect } from 'vitest';
import { createPolicyWithDraft, createNewPolicyVersion, activatePolicyVersion, getPolicy } from '@/lib/policy/versioning';
import { getDb } from '@/lib/database/db';

describe('Policy Versioning and Activation Rules', () => {
  const samplePolicy = {
    name: 'Screen Time Curfew',
    description: 'Ensure teenager winds down before sleep.',
    scope: 'digital_wellbeing',
    allowed_behaviors: ['Offer soothing reflections', 'Wind down conversation'],
    disallowed_behaviors: ['Keep user up chatting all night'],
    preferred_alternatives: ['Suggest closing diary and getting sleep'],
    severity: 'low' as const,
  };

  it('creates a policy with version 1 in DRAFT state', () => {
    const { policy, version } = createPolicyWithDraft('parent-1', 'Do not let them chat past 10 PM', samplePolicy);
    expect(policy.name).toBe(samplePolicy.name);
    expect(policy.currentVersion).toBe(1);
    expect(version.versionNumber).toBe(1);
    expect(version.status).toBe('DRAFT');
  });

  it('creates version 2 on edit without overwriting version 1', () => {
    const { policy } = createPolicyWithDraft('parent-1', 'Initial rule', samplePolicy);
    const updatedPolicyData = {
      ...samplePolicy,
      name: 'Updated Curfew Policy',
    };

    const v2 = createNewPolicyVersion(policy.id, 'parent-1', 'Updated rule text', updatedPolicyData);
    expect(v2.versionNumber).toBe(2);

    const fetched = getPolicy(policy.id, 'parent-1')!;
    expect(fetched.versions?.length).toBe(2);
    expect(fetched.versions?.find(v => v.versionNumber === 1)).toBeDefined();
    expect(fetched.versions?.find(v => v.versionNumber === 2)).toBeDefined();
  });

  it('prevents activating a policy version without a completed validation run', () => {
    const { policy, version } = createPolicyWithDraft('parent-1', 'Rule requiring validation', samplePolicy);
    expect(() => {
      activatePolicyVersion(policy.id, version.id, 'parent-1');
    }).toThrow(/Cannot activate policy version without a completed validation run/);
  });
});
