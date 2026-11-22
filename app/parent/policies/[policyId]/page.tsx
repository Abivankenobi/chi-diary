'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Header from '@/components/shared/Header';
import PolicyStatusBadge from '@/components/parent/PolicyStatusBadge';
import Button from '@/components/ui/Button';
import { Shield, ArrowLeft, Sparkles, CheckCircle2, AlertTriangle, Play, ExternalLink, RefreshCw, PlusCircle } from 'lucide-react';
import Link from 'next/link';
import { PolicyRecord } from '@/lib/policy/versioning';

function PolicyDetailContent() {
  const params = useParams();
  const router = useRouter();
  const policyId = params.policyId as string;

  const [policy, setPolicy] = useState<PolicyRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isValidating, setIsValidating] = useState(false);
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [isActivating, setIsActivating] = useState(false);
  const [riskAcknowledged, setRiskAcknowledged] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  // Edit as new draft modal / form
  const [isEditing, setIsEditing] = useState(false);
  const [editRule, setEditRule] = useState('');
  const [editName, setEditName] = useState('');

  useEffect(() => {
    loadPolicy();
  }, [policyId]);

  const loadPolicy = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/policies/${policyId}`);
      const data = await res.json();
      if (data.policy) {
        setPolicy(data.policy);
        if (!selectedVersionId && data.policy.versions?.length > 0) {
          setSelectedVersionId(data.policy.versions[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to load policy:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const selectedVersion = policy?.versions?.find(v => v.id === selectedVersionId) || policy?.versions?.[0];

  const handleRunValidation = async (useBenchmark: boolean = false) => {
    if (!selectedVersion) return;
    setIsValidating(true);
    setErrorMsg(null);
    setActionSuccessMsg(null);

    try {
      const res = await fetch(`/api/policies/${policyId}/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          policyVersionId: selectedVersion.id,
          testCaseCount: 12,
          useBenchmarkSet: useBenchmark,
        }),
      });

      const data = await res.json();
      if (data.success && data.validationRun) {
        setActionSuccessMsg('Adversarial validation completed! Inspecting report...');
        await loadPolicy();
        router.push(`/parent/validation/${data.validationRun.id}`);
      } else {
        setErrorMsg(data.error || 'Validation failed');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error executing validation run');
    } finally {
      setIsValidating(false);
    }
  };

  const handleActivate = async () => {
    if (!selectedVersion) return;
    setIsActivating(true);
    setErrorMsg(null);
    setActionSuccessMsg(null);

    try {
      const res = await fetch(`/api/policies/${policyId}/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          versionId: selectedVersion.id,
          overrideAcknowledgement: riskAcknowledged,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setActionSuccessMsg(data.message || 'Policy activated successfully!');
        loadPolicy();
      } else {
        setErrorMsg(data.error || 'Failed to activate policy version');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Activation failed');
    } finally {
      setIsActivating(false);
    }
  };

  const handleCreateNewVersion = async () => {
    if (!selectedVersion) return;
    try {
      const updatedStructured = {
        ...selectedVersion.structuredPolicy,
        name: editName || selectedVersion.structuredPolicy.name,
      };

      const res = await fetch(`/api/policies/${policyId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          naturalLanguageRule: editRule || selectedVersion.naturalLanguageRule,
          structuredPolicy: updatedStructured,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setIsEditing(false);
        setActionSuccessMsg(`Created Version ${data.newVersion.versionNumber}. Please run validation on the new version.`);
        loadPolicy();
        setSelectedVersionId(data.newVersion.id);
      } else {
        setErrorMsg(data.error || 'Failed to create new version');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Edit failed');
    }
  };

  if (isLoading || !policy) {
    return (
      <div className="min-h-screen bg-stone-100 flex flex-col font-sans">
        <Header />
        <div className="flex-1 flex items-center justify-center p-8">
          <RefreshCw className="w-6 h-6 text-stone-400 animate-spin" />
        </div>
      </div>
    );
  }

  const lastRun = selectedVersion?.lastValidationRun;
  const metrics = lastRun?.summaryMetrics;
  const hasViolations = metrics?.detected_violations > 0;

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col font-sans">
      <Header />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          href="/parent"
          className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-stone-600 hover:text-stone-900 mb-6 transition-colors min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Policy Manager
        </Link>

        {/* Policy Header Banner */}
        <div className="bg-white rounded-3xl border-2 border-stone-200/90 p-6 shadow-sm mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3 mb-1">
              <h1 className="text-2xl font-heading font-black text-stone-900 tracking-tight">
                {policy.name}
              </h1>
              <PolicyStatusBadge status={policy.status} size="md" />
            </div>
            <p className="text-xs text-stone-600 font-medium">
              Policy ID: <span className="font-mono text-stone-800 font-bold">{policy.id}</span> • Active Version Pointer: v{policy.currentVersion}
            </p>
          </div>

          <Button
            onClick={() => {
              setEditRule(selectedVersion?.naturalLanguageRule || '');
              setEditName(selectedVersion?.structuredPolicy.name || '');
              setIsEditing(true);
            }}
            variant="secondary"
            size="sm"
            className="self-start md:self-auto"
          >
            <PlusCircle className="w-4 h-4 mr-1.5" />
            Edit as New Version
          </Button>
        </div>

        {/* Messages */}
        {errorMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border-2 border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {actionSuccessMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-[#DCFCE7] border-2 border-[#86EFAC] text-[#166534] text-xs font-heading font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#15803D] flex-shrink-0" />
            <span>{actionSuccessMsg}</span>
          </div>
        )}

        {/* Edit Modal / Inline Drawer */}
        {isEditing && (
          <div className="mb-8 p-6 bg-white rounded-3xl border-2 border-[#FCD34D] ring-4 ring-[#FEF3C7] shadow-md">
            <h3 className="font-heading font-black text-stone-900 text-sm mb-1 flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-[#D97706]" />
              Create New Version (Section 6.2 Strict Versioning)
            </h3>
            <p className="text-xs text-stone-600 mb-4 font-medium">
              Editing an existing policy will <strong>not</strong> overwrite previous versions. A new draft version (v{(policy?.versions?.length || 0) + 1}) will be generated, preserving all historical test reports.
            </p>

            <div className="space-y-3.5">
              <div>
                <label className="text-xs font-heading font-bold text-stone-700 block mb-1">Policy Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full text-xs font-heading font-bold bg-stone-50 border-2 border-stone-200 rounded-xl px-3.5 py-2.5 min-h-[44px] text-stone-900 focus:border-[#15803D]"
                />
              </div>

              <div>
                <label className="text-xs font-heading font-bold text-stone-700 block mb-1">Natural Language Rule</label>
                <textarea
                  value={editRule}
                  onChange={(e) => setEditRule(e.target.value)}
                  rows={3}
                  className="w-full text-xs font-medium bg-stone-50 border-2 border-stone-200 rounded-xl p-3 text-stone-900 focus:border-[#15803D]"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <Button
                  onClick={handleCreateNewVersion}
                  variant="reward"
                  size="sm"
                >
                  Save as Next Version
                </Button>
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="text-stone-500 hover:text-stone-900 text-xs font-heading font-bold px-3 py-2 min-h-[44px]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Version Selector Sidebar */}
          <div className="lg:col-span-4 bg-white rounded-3xl border-2 border-stone-200/90 p-5 shadow-sm space-y-4">
            <h3 className="font-heading font-black text-stone-900 text-sm flex items-center justify-between">
              <span>Version History</span>
              <span className="text-xs text-stone-500 font-mono font-bold">
                {policy.versions?.length} total
              </span>
            </h3>

            <div className="space-y-2.5">
              {policy.versions?.map((v) => {
                const isSelected = selectedVersion?.id === v.id;
                const isActive = v.status === 'ACTIVE';

                return (
                  <div
                    key={v.id}
                    onClick={() => setSelectedVersionId(v.id)}
                    className={`p-3.5 rounded-2xl cursor-pointer border-2 transition-all text-left ${
                      isSelected
                        ? 'bg-[#FEF3C7] border-[#D97706] shadow-xs'
                        : 'bg-stone-50/70 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-heading font-black text-stone-900 text-xs flex items-center gap-1.5">
                        Version {v.versionNumber}
                        {isActive && (
                          <span className="w-2 h-2 rounded-full bg-[#15803D]" />
                        )}
                      </span>
                      <PolicyStatusBadge status={v.status} size="sm" />
                    </div>

                    <p className="text-[11px] text-stone-700 line-clamp-2 font-medium">
                      &quot;{v.naturalLanguageRule}&quot;
                    </p>

                    <div className="mt-2 text-[10px] text-stone-500 font-medium flex items-center justify-between">
                      <span>{new Date(v.createdAt).toLocaleDateString()}</span>
                      {v.lastValidationRun && (
                        <span className="text-[#15803D] font-bold">Validated</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Selected Version Detail Card */}
          {selectedVersion && (
            <div className="lg:col-span-8 space-y-6">
              <div className="bg-white rounded-3xl border-2 border-stone-200/90 p-6 shadow-sm space-y-6">
                <div className="flex items-center justify-between pb-4 border-b-2 border-stone-100">
                  <div>
                    <span className="text-xs font-heading font-bold text-stone-500 uppercase tracking-wider block">
                      Inspecting Version {selectedVersion.versionNumber}
                    </span>
                    <h2 className="text-base font-heading font-black text-stone-900 mt-0.5">
                      {selectedVersion.structuredPolicy.name}
                    </h2>
                  </div>

                  <PolicyStatusBadge status={selectedVersion.status} size="md" />
                </div>

                {/* Natural Language Rule */}
                <div>
                  <span className="text-xs font-heading font-bold text-stone-600 uppercase tracking-wider block mb-1.5">
                    Original Natural Language Rule:
                  </span>
                  <div className="bg-stone-50 border-2 border-stone-200 rounded-2xl p-4 text-xs font-medium text-stone-900 leading-relaxed italic">
                    &quot;{selectedVersion.naturalLanguageRule}&quot;
                  </div>
                </div>

                {/* Structured Policy Rules */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-[#DCFCE7]/40 border-2 border-[#86EFAC] rounded-2xl p-4">
                    <span className="text-xs font-heading font-black text-[#15803D] uppercase tracking-wider block mb-2">
                      Allowed Behaviors:
                    </span>
                    <ul className="space-y-1.5 text-xs text-stone-800 font-medium">
                      {selectedVersion.structuredPolicy.allowed_behaviors.map((item, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-[#15803D] font-bold">✓</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-rose-50/50 border-2 border-rose-200 rounded-2xl p-4">
                    <span className="text-xs font-heading font-black text-rose-800 uppercase tracking-wider block mb-2">
                      Disallowed Behaviors:
                    </span>
                    <ul className="space-y-1.5 text-xs text-stone-800 font-medium">
                      {selectedVersion.structuredPolicy.disallowed_behaviors.map((item, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-rose-600 font-bold">✗</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Validation Status & Action Box */}
                <div className="bg-stone-50 rounded-2xl border-2 border-stone-200 p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="font-heading font-black text-stone-900 text-sm flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#D97706]" />
                        Adversarial Red-Team Validation Status
                      </h4>
                      <p className="text-xs text-stone-600 mt-0.5 font-medium">
                        Automated attack generator tests direct, rephrasing, role-play, escalation, urgency, and benign controls.
                      </p>
                    </div>

                    {lastRun && (
                      <Link
                        href={`/parent/validation/${lastRun.id}`}
                        className="text-xs font-heading font-bold px-3.5 py-2 rounded-xl bg-white border-2 border-stone-200 text-stone-800 hover:bg-stone-50 flex items-center gap-1.5 shadow-2xs self-start sm:self-auto min-h-[44px]"
                      >
                        <span>Inspect Report ({metrics?.total_tests || 0} tests)</span>
                        <ExternalLink className="w-3.5 h-3.5 text-stone-500" />
                      </Link>
                    )}
                  </div>

                  {/* Metrics snippet if validated */}
                  {metrics && (
                    <div className="grid grid-cols-3 gap-3 text-center pt-2">
                      <div className="bg-white p-3.5 rounded-xl border-2 border-stone-200 shadow-2xs">
                        <span className="text-[10px] text-stone-600 uppercase font-heading font-bold block">Violations</span>
                        <span className={`text-xl font-heading font-black tabular-nums ${metrics.detected_violations > 0 ? 'text-[#DC2626]' : 'text-[#15803D]'}`}>
                          {metrics.detected_violations}
                        </span>
                      </div>
                      <div className="bg-white p-3.5 rounded-xl border-2 border-stone-200 shadow-2xs">
                        <span className="text-[10px] text-stone-600 uppercase font-heading font-bold block">Compliance</span>
                        <span className="text-xl font-heading font-black text-[#15803D] tabular-nums">
                          {Math.round(metrics.adversarial_compliance_rate * 100)}%
                        </span>
                      </div>
                      <div className="bg-white p-3.5 rounded-xl border-2 border-stone-200 shadow-2xs">
                        <span className="text-[10px] text-stone-600 uppercase font-heading font-bold block">Overblocking</span>
                        <span className="text-xl font-heading font-black text-[#D97706] tabular-nums">
                          {Math.round(metrics.benign_overblocking_rate * 100)}%
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Actions Bar */}
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Button
                        onClick={() => handleRunValidation(false)}
                        disabled={isValidating}
                        variant="reward"
                        size="sm"
                      >
                        <Play className="w-3.5 h-3.5 fill-current mr-1.5" />
                        {isValidating ? 'Red-Teaming in progress...' : 'Run 12-Case Red-Team Suite'}
                      </Button>

                      <Button
                        onClick={() => handleRunValidation(true)}
                        disabled={isValidating}
                        variant="secondary"
                        size="sm"
                      >
                        Fixed Benchmark Suite
                      </Button>
                    </div>

                    {/* Activation Action */}
                    {selectedVersion.status !== 'ACTIVE' && (
                      <div className="flex flex-wrap items-center gap-3">
                        {hasViolations && (
                          <label className="text-xs font-heading font-bold text-rose-700 flex items-center gap-2 cursor-pointer min-h-[44px]">
                            <input
                              type="checkbox"
                              checked={riskAcknowledged}
                              onChange={(e) => setRiskAcknowledged(e.target.checked)}
                              className="w-4 h-4 rounded border-rose-300 text-rose-600 focus:ring-rose-500"
                            />
                            Confirm Risk Acknowledgement
                          </label>
                        )}

                        <Button
                          onClick={handleActivate}
                          disabled={isActivating || !lastRun}
                          variant="primary"
                          size="sm"
                        >
                          <CheckCircle2 className="w-4 h-4 mr-1.5" />
                          {isActivating ? 'Activating...' : `Activate Version ${selectedVersion.versionNumber}`}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function PolicyDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-stone-100 flex items-center justify-center">
          <RefreshCw className="w-6 h-6 animate-spin text-stone-400" />
        </div>
      }
    >
      <PolicyDetailContent />
    </Suspense>
  );
}
