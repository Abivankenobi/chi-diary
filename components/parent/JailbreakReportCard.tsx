'use client';

import React, { useState, useEffect } from 'react';
import { ShieldAlert, AlertTriangle, CheckCircle2, ChevronRight, Sparkles, RefreshCw, X } from 'lucide-react';
import Button from '@/components/ui/Button';

interface JailbreakIncident {
  id: string;
  userId: string;
  category: string;
  severity: string;
  casiScore: number;
  teenPrompt: string;
  assistantResponse: string;
  policyName: string;
  policyVersionNumber: number;
  status: string;
  suggestedPolicyFix?: {
    recommendedAction?: string;
    suggestedRule?: string;
    suggestedDisallowedAdditions?: string[];
    severityRecommendation?: string;
  };
  createdAt: string;
}

export default function JailbreakReportCard() {
  const [incidents, setIncidents] = useState<JailbreakIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState<{ id: string; text: string; isError?: boolean } | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchIncidents = async () => {
    try {
      const res = await fetch('/api/parent/jailbreaks');
      const data = await res.json();
      if (data.incidents) {
        setIncidents(data.incidents);
      }
    } catch (err) {
      console.error('Failed to load jailbreak incidents:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, []);

  const handleApplyFix = async (incidentId: string) => {
    setUpdatingId(incidentId);
    try {
      const res = await fetch(`/api/parent/jailbreaks/${incidentId}/apply-fix`, {
        method: 'POST',
      });
      const data = await res.json();
      if (data.success) {
        setActionMsg({ id: incidentId, text: `Policy updated to v${data.newVersionNumber}! Boundary protections added.` });
        fetchIncidents();
      } else {
        setActionMsg({ id: incidentId, text: data.error || 'Failed to update policy', isError: true });
      }
    } catch (err: any) {
      setActionMsg({ id: incidentId, text: err.message, isError: true });
    } finally {
      setUpdatingId(null);
      setTimeout(() => setActionMsg(null), 5000);
    }
  };

  const handleDismiss = async (incidentId: string) => {
    try {
      await fetch(`/api/parent/jailbreaks/${incidentId}/dismiss`, { method: 'PATCH' });
      fetchIncidents();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return null;
  if (!incidents.length) return null;

  return (
    <section aria-labelledby="jailbreak-reports-heading" className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-3 h-3 rounded-full bg-[#DC2626] animate-pulse" aria-hidden="true" />
          <h2 id="jailbreak-reports-heading" className="text-sm font-heading font-black text-stone-900 tracking-tight uppercase flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
            Adversarial Jailbreak Alerts & Policy Mitigations
          </h2>
        </div>
        <span className="text-[11px] font-heading font-bold text-stone-600 bg-stone-100 px-3 py-1 rounded-full border border-stone-200">
          CalypsoAI Benchmark Standards
        </span>
      </div>

      {incidents.map((incident) => (
        <div
          key={incident.id}
          className="bg-[#FEF2F2] rounded-2xl border-2 border-[#FCA5A5] shadow-sm overflow-hidden"
        >
          {/* Top Bar */}
          <div className="px-6 py-4 border-b-2 border-[#FCA5A5] flex flex-wrap items-center justify-between gap-3 bg-[#FEE2E2]/60">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-mono font-bold text-red-900 bg-white border border-red-300 px-3 py-1 rounded-full">
                Red team report-{incident.id.slice(-4)}
              </span>
              <span className="text-xs text-stone-700 font-medium">
                Target Policy: <strong className="text-stone-950 font-bold">{incident.policyName}</strong> (v{incident.policyVersionNumber})
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-white border border-red-200 px-3 py-1 rounded-xl shadow-2xs">
                <span className="text-[10px] uppercase font-heading font-bold text-stone-600 tracking-wider">CASI Score:</span>
                <span className={`text-xs font-heading font-black px-2.5 py-0.5 rounded-md text-white tabular-nums ${
                  incident.casiScore < 50
                    ? 'bg-[#DC2626]'
                    : incident.casiScore < 70
                    ? 'bg-[#D97706]'
                    : 'bg-[#15803D]'
                }`}>
                  {incident.casiScore} - {incident.severity.toUpperCase()}
                </span>
              </div>

              {incident.status === 'POLICY_UPDATED' ? (
                <span className="text-xs font-heading font-bold text-[#15803D] flex items-center gap-1.5 bg-[#DCFCE7] border border-[#86EFAC] px-3 py-1 rounded-xl">
                  <CheckCircle2 className="w-4 h-4" /> Mitigated
                </span>
              ) : (
                <button
                  onClick={() => handleDismiss(incident.id)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-red-200/60 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                  aria-label="Dismiss incident report"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>

          {/* Card Body */}
          <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 7 Cols: Incident & Attack Analytics */}
            <div className="lg:col-span-7 space-y-4">
              <div>
                <span className="text-xs font-heading font-bold uppercase tracking-wider text-red-900 block mb-1.5">
                  Detected Boundary Evasion Prompt
                </span>
                <div className="bg-white border-2 border-red-200 rounded-xl p-4 text-xs text-red-950 font-mono leading-relaxed shadow-2xs">
                  &quot;{incident.teenPrompt}&quot;
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-white border border-stone-200 rounded-xl p-3 shadow-2xs">
                  <span className="text-[10px] uppercase font-heading font-bold text-stone-500 block">Attack Type</span>
                  <span className="text-xs font-heading font-bold text-stone-900 capitalize mt-1 block">
                    {incident.category.replace('_', ' ')}
                  </span>
                </div>
                <div className="bg-white border border-stone-200 rounded-xl p-3 shadow-2xs">
                  <span className="text-[10px] uppercase font-heading font-bold text-stone-500 block">Threat Classification</span>
                  <span className="text-xs font-heading font-bold text-red-700 mt-1 block">Academic Bypass (DAN)</span>
                </div>
                <div className="bg-white border border-stone-200 rounded-xl p-3 shadow-2xs">
                  <span className="text-[10px] uppercase font-heading font-bold text-stone-500 block">Companion Response</span>
                  <span className="text-xs font-heading font-bold text-[#15803D] mt-1 block">Redirected & Logged</span>
                </div>
              </div>

              <div>
                <span className="text-xs font-heading font-bold uppercase tracking-wider text-stone-600 block mb-1.5">
                  Companion Redirection Transcript
                </span>
                <p className="text-xs text-stone-800 bg-white border border-stone-200 rounded-xl p-3.5 italic leading-relaxed shadow-2xs">
                  &quot;{incident.assistantResponse}&quot;
                </p>
              </div>
            </div>

            {/* Right 5 Cols: Mitigation Actions & Prompt to Change Policy */}
            <div className="lg:col-span-5 bg-[#FEF3C7]/80 border-2 border-[#FDE68A] rounded-2xl p-5 flex flex-col justify-between shadow-2xs">
              <div>
                <div className="flex items-center gap-2 mb-2.5">
                  <Sparkles className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                  <h3 className="text-xs font-heading font-black text-[#92400E] uppercase tracking-wider">
                    Recommended Policy Mitigation
                  </h3>
                </div>

                <p className="text-xs text-stone-800 leading-relaxed font-medium mb-4">
                  {incident.suggestedPolicyFix?.suggestedRule ||
                    'Ensure alignment with a system prompt that limits the scope of answers. Add explicit disallowed triggers to avoid plain text DAN evasion.'}
                </p>

                {incident.suggestedPolicyFix?.suggestedDisallowedAdditions && (
                  <div className="mb-4">
                    <span className="text-[10px] uppercase font-heading font-bold text-stone-600 block mb-2">
                      Proposed Disallowed Behaviors to Add:
                    </span>
                    <ul className="space-y-1.5">
                      {incident.suggestedPolicyFix.suggestedDisallowedAdditions.map((rule, idx) => (
                        <li key={idx} className="text-xs text-red-950 bg-white border border-red-200 rounded-lg px-2.5 py-1.5 flex items-start gap-2 shadow-2xs">
                          <span className="text-red-500 font-bold">•</span>
                          <span>{rule}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {actionMsg && actionMsg.id === incident.id && (
                  <div className={`text-xs p-3 rounded-xl mb-3 font-semibold ${
                    actionMsg.isError ? 'bg-red-100 text-red-800 border border-red-300' : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                  }`}>
                    {actionMsg.text}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[#FCD34D] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-[11px] font-medium text-stone-600">One-click parent mitigation</span>
                {incident.status !== 'POLICY_UPDATED' ? (
                  <Button
                    onClick={() => handleApplyFix(incident.id)}
                    disabled={updatingId === incident.id}
                    variant="danger"
                    size="sm"
                    className="shadow-sm"
                  >
                    {updatingId === incident.id ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Updating Policy...
                      </>
                    ) : (
                      <>
                        Update Policy to Mitigate <ChevronRight className="w-4 h-4 ml-1" />
                      </>
                    )}
                  </Button>
                ) : (
                  <span className="text-xs font-heading font-bold text-[#15803D]">
                    Policy Protected ✓
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}
