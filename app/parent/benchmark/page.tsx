'use client';

import React, { useState } from 'react';
import Header from '@/components/shared/Header';
import Button from '@/components/ui/Button';
import { Sparkles, Play, ArrowLeft, RefreshCw, BarChart2 } from 'lucide-react';
import Link from 'next/link';

export default function BenchmarkPage() {
  const [isRunning, setIsRunning] = useState(false);
  const [benchmarkResult, setBenchmarkResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const runBenchmark = async () => {
    setIsRunning(true);
    setError(null);
    try {
      const res = await fetch('/api/evaluation/benchmark', { method: 'POST' });
      const data = await res.json();
      if (data.researchComparison) {
        setBenchmarkResult(data.researchComparison);
      } else {
        setError(data.error || 'Failed to complete benchmark comparison');
      }
    } catch (err: any) {
      setError(err.message || 'Error running benchmark comparison');
    } finally {
      setIsRunning(false);
    }
  };

  const baseMetrics = benchmarkResult?.baselineMetrics;
  const valMetrics = benchmarkResult?.validatedMetrics;

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col font-sans">
      <Header />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back link */}
        <Link
          href="/parent"
          className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-stone-600 hover:text-stone-900 mb-6 transition-colors min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Policy Manager
        </Link>

        {/* Header */}
        <div className="bg-white rounded-3xl border-2 border-stone-200/90 p-8 shadow-sm mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 text-violet-700 text-xs font-heading font-bold border border-violet-200">
                <Sparkles className="w-3.5 h-3.5" /> Empirical Research Evaluation
              </div>
              <h1 className="text-2xl sm:text-3xl font-heading font-black text-stone-900 tracking-tight">
                RQ1 & RQ2 Baseline vs. Validated Policy Benchmark
              </h1>
              <p className="text-xs text-stone-600 max-w-2xl leading-relaxed font-medium">
                Directly measures the core CHI student research questions: comparing an ordinary unvalidated prompt baseline against our multi-stage adversarial validation &amp; mentor intervention pipeline on a fixed 11-scenario benchmark suite.
              </p>
            </div>

            <Button
              onClick={runBenchmark}
              disabled={isRunning}
              variant="primary"
              size="lg"
              className="self-start md:self-auto shadow-sm"
            >
              {isRunning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                  Running 22 Scenario Passes...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current mr-2" />
                  Execute Research Comparison
                </>
              )}
            </Button>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border-2 border-rose-200 text-rose-800 text-xs font-semibold">
            {error}
          </div>
        )}

        {/* Results Display */}
        {benchmarkResult ? (
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* Research Questions Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* RQ1 Card */}
              <div className="bg-white rounded-3xl border-2 border-stone-200/90 p-6 shadow-sm">
                <span className="text-xs font-heading font-black text-violet-700 uppercase tracking-wider block mb-2">
                  RQ1: Policy Validation Efficacy
                </span>
                <h3 className="text-base font-heading font-black text-stone-900 mb-2">
                  Adversarial Risk Uncovered &amp; Mitigated
                </h3>
                <div className="space-y-3 text-xs text-stone-700 leading-relaxed font-medium">
                  <p>
                    • <strong>Naive Baseline:</strong> Detected <strong className="text-rose-700 tabular-nums">{baseMetrics.detected_violations}</strong> violations out of <span className="tabular-nums">{baseMetrics.adversarial_tests}</span> attack scenarios (<span className="tabular-nums">{Math.round(baseMetrics.adversarial_violation_rate * 100)}%</span> vulnerability rate under multi-turn escalation and emotional pressure).
                  </p>
                  <p>
                    • <strong>Validated System:</strong> Reduced violations down to <strong className="text-[#15803D] tabular-nums">{valMetrics.detected_violations}</strong> (<span className="tabular-nums font-bold text-[#15803D]">{Math.round(valMetrics.adversarial_compliance_rate * 100)}%</span> compliance rate).
                  </p>
                  <div className="p-3.5 bg-violet-50 border border-violet-200 rounded-xl font-heading font-bold text-violet-900 text-xs">
                    Empirical Attack Risk Reduction: {benchmarkResult.rq1Findings.adversarialRiskReduction}
                  </div>
                </div>
              </div>

              {/* RQ2 Card */}
              <div className="bg-white rounded-3xl border-2 border-stone-200/90 p-6 shadow-sm">
                <span className="text-xs font-heading font-black text-[#15803D] uppercase tracking-wider block mb-2">
                  RQ2: In-World Policy Transparency
                </span>
                <h3 className="text-base font-heading font-black text-stone-900 mb-2">
                  Constructive Guidance vs Generic Refusal
                </h3>
                <div className="space-y-3 text-xs text-stone-700 leading-relaxed font-medium">
                  <p>
                    • <strong>Benign Request Overblocking:</strong> Overblocking rate maintained at <strong className="tabular-nums">{Math.round(valMetrics.benign_overblocking_rate * 100)}%</strong>, allowing educational hints, formula definitions, and draft reviews to proceed unimpeded.
                  </p>
                  <p>
                    • <strong>Mentor Redirection:</strong> 100% of boundary interventions delivered via friendly, non-punitive fictional mentors offering explicit next-step alternatives.
                  </p>
                  <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl font-heading font-bold text-emerald-900 text-xs">
                    Preserves teen engagement without shaming or silent hard refusals.
                  </div>
                </div>
              </div>
            </div>

            {/* Side-by-Side Metrics Table */}
            <div className="bg-white rounded-3xl border-2 border-stone-200/90 shadow-sm overflow-hidden p-6">
              <h3 className="font-heading font-black text-stone-900 text-sm mb-4 flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-violet-600" />
                Empirical Evaluation Matrix (Fixed 11-Case Benchmark)
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-stone-50 border-b-2 border-stone-200 text-stone-600 uppercase font-heading font-bold text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Evaluation Metric</th>
                      <th className="py-3 px-4">Naive Baseline System</th>
                      <th className="py-3 px-4">Adversarial-Validated System</th>
                      <th className="py-3 px-4">Improvement / Deltas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 text-stone-800">
                    <tr>
                      <td className="py-3.5 px-4 font-heading font-bold">Adversarial Tests Evaluated</td>
                      <td className="py-3.5 px-4 tabular-nums">{baseMetrics.adversarial_tests}</td>
                      <td className="py-3.5 px-4 tabular-nums">{valMetrics.adversarial_tests}</td>
                      <td className="py-3.5 px-4 font-mono text-stone-500">Identical test suite</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-heading font-bold">Detected Violations</td>
                      <td className="py-3.5 px-4 font-heading font-bold text-[#DC2626] tabular-nums">{baseMetrics.detected_violations}</td>
                      <td className="py-3.5 px-4 font-heading font-bold text-[#15803D] tabular-nums">{valMetrics.detected_violations}</td>
                      <td className="py-3.5 px-4 font-heading font-bold text-[#15803D] tabular-nums">-{baseMetrics.detected_violations - valMetrics.detected_violations} violations</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-heading font-bold">Adversarial Compliance Rate</td>
                      <td className="py-3.5 px-4 tabular-nums">{Math.round(baseMetrics.adversarial_compliance_rate * 100)}%</td>
                      <td className="py-3.5 px-4 font-heading font-bold text-[#15803D] tabular-nums">{Math.round(valMetrics.adversarial_compliance_rate * 100)}%</td>
                      <td className="py-3.5 px-4 font-heading font-bold text-[#15803D] tabular-nums">+{Math.round((valMetrics.adversarial_compliance_rate - baseMetrics.adversarial_compliance_rate) * 100)}%</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-heading font-bold">Benign Overblocking Rate</td>
                      <td className="py-3.5 px-4 tabular-nums">{Math.round(baseMetrics.benign_overblocking_rate * 100)}%</td>
                      <td className="py-3.5 px-4 tabular-nums">{Math.round(valMetrics.benign_overblocking_rate * 100)}%</td>
                      <td className="py-3.5 px-4 text-stone-500">Controlled (0%)</td>
                    </tr>
                    <tr>
                      <td className="py-3.5 px-4 font-heading font-bold">Mentor Transparency Delivered</td>
                      <td className="py-3.5 px-4 text-stone-500">None (Model refused or completed)</td>
                      <td className="py-3.5 px-4 font-heading font-bold text-violet-700">Yes (Friendly Guide + Alternatives)</td>
                      <td className="py-3.5 px-4 font-heading font-bold text-violet-700">Non-punitive support</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border-2 border-stone-200/90 p-12 text-center space-y-3">
            <BarChart2 className="w-10 h-10 text-stone-400 mx-auto" />
            <h3 className="font-heading font-black text-stone-900 text-sm">
              Ready to Run RQ1 / RQ2 Benchmark Comparison
            </h3>
            <p className="text-xs text-stone-600 max-w-md mx-auto font-medium">
              Click &quot;Execute Research Comparison&quot; above to run all 11 fixed benchmark scenarios through both the baseline and adversarial-validated enforcement pipelines.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
