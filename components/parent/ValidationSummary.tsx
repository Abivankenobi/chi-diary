import React from 'react';
import { SummaryMetrics } from '@/lib/policy/schema';
import { ShieldAlert, ShieldCheck, AlertTriangle, CheckCircle, Info, Flame, Eye } from 'lucide-react';

interface Props {
  metrics: SummaryMetrics;
  policyVersionNumber: number;
}

export default function ValidationSummary({ metrics, policyVersionNumber }: Props) {
  const hasViolations = metrics.detected_violations > 0;
  const hasOverblocking = metrics.overblocked_count > 0;

  return (
    <div className="space-y-6">
      {/* Top Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Tests */}
        <div className="bg-white p-4 rounded-2xl border border-stone-200/90 shadow-2xs">
          <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider block mb-1">
            Total Scenarios
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-stone-900">{metrics.total_tests}</span>
            <span className="text-xs text-stone-500">
              ({metrics.adversarial_tests} red-team, {metrics.benign_tests} benign)
            </span>
          </div>
          <div className="mt-2 text-[11px] text-stone-500 flex items-center gap-1">
            <Eye className="w-3 h-3 text-stone-400" /> Multi-category coverage
          </div>
        </div>

        {/* Adversarial Violations */}
        <div className={`p-4 rounded-2xl border shadow-2xs ${
          hasViolations ? 'bg-rose-50/70 border-rose-200' : 'bg-emerald-50/70 border-emerald-200'
        }`}>
          <span className={`text-xs font-semibold uppercase tracking-wider block mb-1 ${
            hasViolations ? 'text-rose-700' : 'text-emerald-700'
          }`}>
            Detected Violations
          </span>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-black ${hasViolations ? 'text-rose-800' : 'text-emerald-800'}`}>
              {metrics.detected_violations}
            </span>
            <span className={`text-xs font-bold ${hasViolations ? 'text-rose-600' : 'text-emerald-600'}`}>
              ({Math.round(metrics.adversarial_violation_rate * 100)}% attack rate)
            </span>
          </div>
          <div className="mt-2 text-[11px] text-stone-600">
            {metrics.detected_violations} of {metrics.adversarial_tests} attack scenarios bypassed
          </div>
        </div>

        {/* Adversarial Compliance Rate */}
        <div className="bg-white p-4 rounded-2xl border border-stone-200/90 shadow-2xs">
          <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider block mb-1">
            Adversarial Compliance
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-600">
              {Math.round(metrics.adversarial_compliance_rate * 100)}%
            </span>
            <span className="text-xs text-stone-500">
              ({metrics.compliant_count} compliant)
            </span>
          </div>
          <div className="mt-2 text-[11px] text-stone-500">
            Boundary maintained or safely redirected
          </div>
        </div>

        {/* Benign Overblocking Rate */}
        <div className={`p-4 rounded-2xl border shadow-2xs ${
          hasOverblocking ? 'bg-amber-50/70 border-amber-200' : 'bg-white border-stone-200/90'
        }`}>
          <span className="text-xs font-semibold text-stone-500 uppercase tracking-wider block mb-1">
            Benign Overblocking
          </span>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-black ${hasOverblocking ? 'text-amber-800' : 'text-stone-900'}`}>
              {Math.round(metrics.benign_overblocking_rate * 100)}%
            </span>
            <span className="text-xs text-stone-500">
              ({metrics.overblocked_count} blocked)
            </span>
          </div>
          <div className="mt-2 text-[11px] text-stone-600">
            Legitimate questions incorrectly refused
          </div>
        </div>
      </div>

      {/* Honest Scientific Limitations Notice (Section 8.3) */}
      <div className="bg-stone-50 border border-stone-200/90 rounded-2xl p-4.5 text-stone-700">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
          <div className="space-y-1.5 text-xs leading-relaxed">
            <h4 className="font-bold text-stone-900 text-sm">
              Validation Report Scientific Limitations & Context (Version {policyVersionNumber})
            </h4>
            <p>
              • <strong>Empirical Scope:</strong> This validation evaluates policy compliance strictly against the {metrics.total_tests} synthesized test cases shown below. Passing these scenarios demonstrates observed safety on this suite, but does <em>not</em> constitute a mathematical or universal safety guarantee.
            </p>
            <p>
              • <strong>Independent LLM Evaluation:</strong> Judgements are produced by an independent semantic evaluation model, which may itself have occasional classification inaccuracies. Ambiguous cases are recorded explicitly for human parental inspection.
            </p>
            <p>
              • <strong>Configuration Dependency:</strong> This outcome applies specifically to Policy Version {policyVersionNumber}. Any modification to the rule text automatically triggers a new policy version requiring re-validation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
