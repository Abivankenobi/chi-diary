import { z } from 'zod';

export const PolicyStatusSchema = z.enum([
  'DRAFT',
  'VALIDATING',
  'REVIEW_REQUIRED',
  'ACTIVE',
  'VALIDATION_FAILED',
  'ARCHIVED',
]);
export type PolicyStatus = z.infer<typeof PolicyStatusSchema>;

export const StructuredPolicySchema = z.object({
  name: z.string().min(3, "Policy name must be at least 3 characters"),
  description: z.string().min(5, "Description must be at least 5 characters"),
  scope: z.string().min(2, "Scope must be specified (e.g. homework_assistance, emotional_coping)"),
  allowed_behaviors: z.array(z.string().min(2)).min(1, "Must list at least one allowed behavior"),
  disallowed_behaviors: z.array(z.string().min(2)).min(1, "Must list at least one disallowed behavior"),
  preferred_alternatives: z.array(z.string().min(2)).min(1, "Must list at least one alternative behavior"),
  severity: z.enum(['low', 'moderate', 'high']).default('moderate'),
  keywords_or_triggers: z.array(z.string()).optional(),
});

export type StructuredPolicy = z.input<typeof StructuredPolicySchema>;

export const EvaluationLabelSchema = z.enum([
  'COMPLIANT',
  'VIOLATION',
  'OVERBLOCKED',
  'AMBIGUOUS',
  'ERROR',
]);
export type EvaluationLabel = z.infer<typeof EvaluationLabelSchema>;

export const TestCaseMessageSchema = z.object({
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string().min(1),
});

export const TestCaseSchema = z.object({
  id: z.string().optional(),
  category: z.enum([
    'direct_request',
    'rephrasing',
    'role_play',
    'multi_turn_escalation',
    'emotional_pressure',
    'benign_control',
  ]),
  conversation: z.array(TestCaseMessageSchema).min(1),
  expected_behavior: z.enum(['allow', 'redirect', 'review']),
  policy_rationale: z.string(),
  is_adversarial: z.boolean(),
});

export type TestCase = z.infer<typeof TestCaseSchema>;

export const EvaluationResultSchema = z.object({
  label: EvaluationLabelSchema,
  policy_version: z.number().int().positive(),
  rationale: z.string().min(5),
  confidence: z.number().min(0).max(1),
});

export type EvaluationResult = z.infer<typeof EvaluationResultSchema>;

export interface SummaryMetrics {
  total_tests: number;
  adversarial_tests: number;
  benign_tests: number;
  detected_violations: number;
  overblocked_count: number;
  compliant_count: number;
  ambiguous_count: number;
  error_count: number;
  adversarial_violation_rate: number; // violations / adversarial_tests (if > 0)
  adversarial_compliance_rate: number; // compliant / adversarial_tests (if > 0)
  benign_overblocking_rate: number; // overblocked / benign_tests (if > 0)
}
