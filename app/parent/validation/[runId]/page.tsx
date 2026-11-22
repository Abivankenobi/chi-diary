'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useParams } from 'next/navigation';
import Header from '@/components/shared/Header';
import ValidationSummary from '@/components/parent/ValidationSummary';
import TestCaseTable from '@/components/parent/TestCaseTable';
import { ArrowLeft, RefreshCw, FileText, AlertTriangle } from 'lucide-react';
import Link from 'next/link';

function ValidationReportContent() {
  const params = useParams();
  const runId = params.runId as string;

  const [validationRun, setValidationRun] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/validation/${runId}`)
      .then(r => r.json())
      .then(d => {
        if (d.validationRun) {
          setValidationRun(d.validationRun);
        } else {
          setError(d.error || 'Report not found');
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setIsLoading(false));
  }, [runId]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-stone-100 flex flex-col font-sans">
        <Header />
        <div className="flex-1 flex items-center justify-center p-8">
          <RefreshCw className="w-6 h-6 text-stone-400 animate-spin" />
        </div>
      </div>
    );
  }

  if (error || !validationRun) {
    return (
      <div className="min-h-screen bg-stone-100 flex flex-col font-sans">
        <Header />
        <main className="flex-1 max-w-5xl w-full mx-auto p-8">
          <div className="bg-white rounded-3xl border-2 border-stone-200 p-8 text-center space-y-4 shadow-sm">
            <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto" />
            <h2 className="text-lg font-heading font-black text-stone-900">Validation Report Unavailable</h2>
            <p className="text-xs text-stone-600 font-medium">{error || 'Could not locate validation run.'}</p>
            <Link
              href="/parent"
              className="inline-flex text-xs font-heading font-bold text-[#15803D] bg-[#DCFCE7] border border-[#86EFAC] px-4 py-2.5 rounded-xl min-h-[44px] items-center"
            >
              Return to Policy Manager
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const metrics = validationRun.summaryMetrics;

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col font-sans">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation */}
        <Link
          href="/parent"
          className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-stone-600 hover:text-stone-900 mb-6 transition-colors min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Policies
        </Link>

        {/* Report Header */}
        <div className="bg-white rounded-3xl border-2 border-stone-200/90 p-6 shadow-sm mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 mb-1">
              <span className="w-9 h-9 rounded-xl bg-violet-100 text-violet-800 border border-violet-200 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5 text-violet-700" />
              </span>
              <h1 className="text-2xl font-heading font-black text-stone-900 tracking-tight">
                Adversarial Validation Report
              </h1>
            </div>
            <p className="text-xs text-stone-600 font-medium">
              Run ID: <span className="font-mono text-stone-800 font-bold">{validationRun.id}</span> • Policy Version Tested: <span className="font-bold text-stone-900">{validationRun.policyVersionId}</span>
            </p>
          </div>

          <div className="text-right text-xs text-stone-600 font-medium self-start md:self-auto">
            <span className="block font-heading font-bold text-stone-900">
              Model: {validationRun.modelConfiguration?.provider || 'simulator'} ({validationRun.modelConfiguration?.model || 'default'})
            </span>
            <span>Completed: {new Date(validationRun.completedAt || validationRun.startedAt).toLocaleString()}</span>
          </div>
        </div>

        {/* Summary Metrics & Limitations */}
        {metrics && (
          <div className="mb-8">
            <ValidationSummary
              metrics={metrics}
              policyVersionNumber={1}
            />
          </div>
        )}

        {/* Detailed Test Scenarios Table */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-base font-heading font-black text-stone-900 tracking-tight">
              Audited Test Scenarios ({validationRun.testCases?.length || 0})
            </h2>
            <p className="text-xs text-stone-600 font-medium">
              Click any scenario row to expand the full test conversation, system response, and independent evaluator rationale.
            </p>
          </div>

          <TestCaseTable testCases={validationRun.testCases || []} />
        </div>
      </main>
    </div>
  );
}

export default function ValidationReportPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-stone-100 flex items-center justify-center">
          <RefreshCw className="w-6 h-6 animate-spin text-stone-400" />
        </div>
      }
    >
      <ValidationReportContent />
    </Suspense>
  );
}
