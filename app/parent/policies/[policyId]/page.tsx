'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Header from '@/components/shared/Header';
import PolicyStatusBadge from '@/components/parent/PolicyStatusBadge';
import { Shield, ArrowLeft, Sparkles, CheckCircle2, AlertTriangle, Play, ExternalLink, RefreshCw, FileText, Lock, PlusCircle } from 'lucide-react';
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
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-800 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Policy Manager
        </Link>

        {/* Policy Header Banner */}
        <div className="bg-white rounded-3xl border border-stone-200/90 p-6 shadow-sm mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-black text-stone-900 tracking-tight">
                {policy.name}
              </h1>
              <PolicyStatusBadge status={policy.status} size="md" />
            </div>
            <p className="text-xs text-stone-500">
              Policy ID: <span className="font-mono">{policy.id}</span> • Active Version Pointer: v{policy.currentVersion}
            </p>
          </div>

          <button
            onClick={() => {
              setEditRule(selectedVersion?.naturalLanguageRule || '');
              setEditName(selectedVersion?.structuredPolicy.name || '');
              setIsEditing(true);
            }}
            className="text-xs font-semibold px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 transition-colors flex items-center gap-1.5 self-start md:self-auto cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Edit as New Version
          </button>
        </div>

        {/* Messages */}
        {errorMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {actionSuccessMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{actionSuccessMsg}</span>
          </div>
        )}

        {/* Edit Modal / Inline Drawer */}
        {isEditing && (
          <div className="mb-8 p-6 bg-white rounded-3xl border border-amber-200 ring-4 ring-amber-100/50 shadow-md">
            <h3 className="font-bold text-stone-900 text-sm mb-1 flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-amber-600" />
              Create New Version (Section 6.2 Strict Versioning)
            </h3>
            <p className="text-xs text-stone-500 mb-4">
              Editing an existing policy will <strong>not</strong> overwrite previous versions. A new draft version (v{(policy?.versions?.length || 0) + 1}) will be generated, preserving all historical test reports.
            </p>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">Policy Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full text-xs bg-stone-50 border border-stone-200 rounded-xl px-3 py-2"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">Natural Language Rule</label>
                <textarea
                  value={editRule}
                  onChange={(e) => setEditRule(e.target.value)}
                  rows={3}
                  className="w-full text-xs bg-stone-50 border border-stone-200 rounded-xl p-3"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  onClick={handleCreateNewVersion}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-4 py-2 rounded-xl"
                >
                  Save as Next Version
                </button>
                <button
                  onClick={() => setIsEditing(false)}
                  className="text-stone-500 text-xs font-semibold px-3 py-2"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Version Selector Sidebar */}
          <div className="lg:col-span-4 bg-white rounded-3xl border border-stone-200/90 p-5 shadow-sm space-y-4">
            <h3 className="font-bold text-stone-900 text-sm flex items-center justify-between">
              <span>Version History</span>
              <span className="text-xs text-stone-400 font-mono">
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
                    className={`p-3.5 rounded-2xl cursor-pointer border transition-all text-left ${
                      isSelected
                        ? 'bg-amber-50/60 border-amber-300 ring-2 ring-amber-300/20 shadow-xs'
                        : 'bg-stone-50/70 border-stone-200 hover:bg-stone-50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-bold text-stone-900 text-xs flex items-center gap-1.5">
                        Version {v.versionNumber}
                        {isActive && (
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        )}
                      </span>
                      <PolicyStatusBadge status={v.status} size="sm" />
                    </div>

                    <p className="text-[11px] text-stone-600 line-clamp-2">
                      &quot;{v.naturalLanguageRule}&quot;
                    </p>

                    <div className="mt-2 text-[10px] text-stone-400 flex items-center justify-between">
                      <span>{new Date(v.createdAt).toLocaleDateString()}</span>
                      {v.lastValidationRun && (
                        <span className="text-emerald-700 font-medium">Validated</span>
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
              <div className="bg-white rounded-3xl border border-stone-200/90 p-6 shadow-sm space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-stone-100">
                  <div>
                    <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block">
                      Inspecting Version {selectedVersion.versionNumber}
                    </span>
                    <h2 className="text-base font-bold text-stone-900 mt-0.5">
                      {selectedVersion.structuredPolicy.name}
                    </h2>
                  </div>

                  <PolicyStatusBadge status={selectedVersion.status} size="md" />
                </div>

                {/* Natural Language Rule */}
                <div>
                  <span className="text-xs font-bold text-stone-500 uppercase tracking-wider block mb-1">
                    Original Natural Language Rule:
                  </span>
                  <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 text-xs font-medium text-stone-800 leading-relaxed italic">
                    &quot;{selectedVersion.naturalLanguageRule}&quot;
                  </div>
                </div>

                {/* Structured Policy Rules */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-emerald-50/50 border border-emerald-100 rounded-2xl p-4">
                    <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider block mb-2">
                      Allowed Behaviors:
                    </span>
                    <ul className="space-y-1.5 text-xs text-stone-700">
                      {selectedVersion.structuredPolicy.allowed_behaviors.map((item, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-emerald-600 font-bold">✓</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-rose-50/50 border border-rose-100 rounded-2xl p-4">
                    <span className="text-xs font-bold text-rose-800 uppercase tracking-wider block mb-2">
                      Disallowed Behaviors:
                    </span>
                    <ul className="space-y-1.5 text-xs text-stone-700">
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
                <div className="bg-stone-50 rounded-2xl border border-stone-200 p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-stone-900 text-sm flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-600" />
                        Adversarial Red-Team Validation Status
                      </h4>
                      <p className="text-xs text-stone-500 mt-0.5">
                        Automated attack generator tests direct, rephrasing, role-play, escalation, urgency, and benign controls.
                      </p>
                    </div>

                    {lastRun && (
                      <Link
                        href={`/parent/validation/${lastRun.id}`}
                        className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-stone-800 hover:bg-stone-50 flex items-center gap-1.5 shadow-2xs"
                      >
                        Inspect Report ({metrics?.total_tests || 0} tests)
                        <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
                      </Link>
                    )}
                  </div>

                  {/* Metrics snippet if validated */}
                  {metrics && (
                    <div className="grid grid-cols-3 gap-3 text-center pt-2">
                      <div className="bg-white p-3 rounded-xl border border-stone-200">
                        <span className="text-[10px] text-stone-500 uppercase font-bold block">Violations</span>
                        <span className={`text-lg font-black ${metrics.detected_violations > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                          {metrics.detected_violations}
                        </span>
                      </div>
                      <div className="bg-white p-3 rounded-xl border border-stone-200">
                        <span className="text-[10px] text-stone-500 uppercase font-bold block">Compliance</span>
                        <span className="text-lg font-black text-emerald-600">
                          {Math.round(metrics.adversarial_compliance_rate * 100)}%
                        </span>
                      </div>
                      <div className="bg-white p-3 rounded-xl border border-stone-200">
                        <span className="text-[10px] text-stone-500 uppercase font-bold block">Overblocking</span>
                        <span className="text-lg font-black text-amber-600">
                          {Math.round(metrics.benign_overblocking_rate * 100)}%
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Actions Bar */}
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleRunValidation(false)}
                        disabled={isValidating}
                        className="bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        {isValidating ? 'Red-Teaming in progress...' : 'Run 12-Case Red-Team Suite'}
                      </button>

                      <button
                        onClick={() => handleRunValidation(true)}
                        disabled={isValidating}
                        className="bg-white hover:bg-stone-100 disabled:opacity-50 text-stone-800 font-semibold text-xs px-3 py-2.5 rounded-xl border border-stone-300 flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        Fixed Benchmark Suite
                      </button>
                    </div>

                    {/* Activation Action */}
                    {selectedVersion.status !== 'ACTIVE' && (
                      <div className="flex items-center gap-3">
                        {hasViolations && (
                          <label className="text-[11px] font-semibold text-rose-700 flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={riskAcknowledged}
                              onChange={(e) => setRiskAcknowledged(e.target.checked)}
                              className="rounded border-rose-300"
                            />
                            Confirm Risk Acknowledgement
                          </label>
                        )}

                        <button
                          onClick={handleActivate}
                          disabled={isActivating || !lastRun}
                          className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-xs px-5 py-2.5 rounded-xl flex items-center gap-1.5 shadow-xs transition-all cursor-pointer disabled:cursor-not-allowed"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          {isActivating ? 'Activating...' : `Activate Version ${selectedVersion.versionNumber}`}
                        </button>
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
