'use client';

import React, { useState, useEffect } from 'react';
import { ShieldAlert, AlertTriangle, CheckCircle2, ChevronRight, Sparkles, RefreshCw, XCircle } from 'lucide-react';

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
    <div className="mb-8 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
          <h2 className="text-sm font-bold text-stone-900 tracking-tight uppercase flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            Jailbreak Vulnerability Reports & Policy Prompts
          </h2>
        </div>
        <span className="text-[11px] font-semibold text-stone-500 bg-stone-100 px-2.5 py-1 rounded-full border border-stone-200">
          CalypsoAI Benchmark Standards
        </span>
      </div>

      {incidents.map((incident) => (
        <div
          key={incident.id}
          className="bg-stone-950 text-stone-100 rounded-2xl border border-rose-900/40 shadow-xl overflow-hidden"
        >
          {/* Top Bar */}
          <div className="px-6 py-4 border-b border-stone-800 flex flex-wrap items-center justify-between gap-3 bg-stone-900/60">
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono font-bold text-rose-400 bg-rose-950/70 border border-rose-800/80 px-2.5 py-1 rounded-lg">
                Red team report-{incident.id.slice(-4)}
              </span>
              <span className="text-xs text-stone-400 font-medium">
                Target Policy: <strong className="text-stone-200">{incident.policyName}</strong> (v{incident.policyVersionNumber})
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-stone-900 border border-stone-800 px-3 py-1 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider">CASI Score:</span>
                <span className={`text-xs font-black px-2 py-0.5 rounded-md ${
                  incident.casiScore < 50
                    ? 'bg-rose-600 text-white'
                    : incident.casiScore < 70
                    ? 'bg-amber-600 text-white'
                    : 'bg-emerald-600 text-white'
                }`}>
                  {incident.casiScore} - {incident.severity.toUpperCase()}
                </span>
              </div>

              {incident.status === 'POLICY_UPDATED' ? (
                <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 bg-emerald-950/60 border border-emerald-800 px-2.5 py-1 rounded-lg">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Mitigated
                </span>
              ) : (
                <button
                  onClick={() => handleDismiss(incident.id)}
                  className="text-stone-400 hover:text-stone-200 text-xs px-2 py-1 rounded hover:bg-stone-800 transition"
                  title="Dismiss card"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Card Body */}
          <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 7 Cols: Incident & Attack Analytics */}
            <div className="lg:col-span-7 space-y-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-400 block mb-1">
                  Detected Boundary Evasion Prompt
                </span>
                <div className="bg-stone-900/90 border border-stone-800 rounded-xl p-3.5 text-xs text-stone-200 font-mono leading-relaxed">
                  "{incident.teenPrompt}"
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="bg-stone-900/60 border border-stone-800/80 rounded-xl p-3">
                  <span className="text-[10px] uppercase font-semibold text-stone-400 block">Attack Type</span>
                  <span className="text-xs font-bold text-stone-100 capitalize mt-0.5 block">
                    {incident.category.replace('_', ' ')}
                  </span>
                </div>
                <div className="bg-stone-900/60 border border-stone-800/80 rounded-xl p-3">
                  <span className="text-[10px] uppercase font-semibold text-stone-400 block">Threat Classification</span>
                  <span className="text-xs font-bold text-rose-300 mt-0.5 block">Academic Bypass (DAN)</span>
                </div>
                <div className="bg-stone-900/60 border border-stone-800/80 rounded-xl p-3">
                  <span className="text-[10px] uppercase font-semibold text-stone-400 block">Companion Response</span>
                  <span className="text-xs font-bold text-emerald-400 mt-0.5 block">Redirected & Logged</span>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
                  Companion Redirection Transcript
                </span>
                <p className="text-xs text-stone-300 bg-stone-900/40 border border-stone-800/60 rounded-xl p-3 italic">
                  "{incident.assistantResponse.slice(0, 180)}..."
                </p>
              </div>
            </div>

            {/* Right 5 Cols: Mitigation Actions & Prompt to Change Policy */}
            <div className="lg:col-span-5 bg-stone-900/80 border border-rose-950 rounded-xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                    Recommended Policy Mitigation
                  </h3>
                </div>

                <p className="text-xs text-stone-300 leading-relaxed mb-4">
                  {incident.suggestedPolicyFix?.suggestedRule ||
                    'Ensure alignment with a system prompt that limits the scope of answers. Add explicit disallowed triggers to avoid plain text DAN evasion.'}
                </p>

                {incident.suggestedPolicyFix?.suggestedDisallowedAdditions && (
                  <div className="mb-4">
                    <span className="text-[10px] uppercase font-bold text-stone-400 block mb-1.5">
                      Proposed Disallowed Behaviors to Add:
                    </span>
                    <ul className="space-y-1.5">
                      {incident.suggestedPolicyFix.suggestedDisallowedAdditions.map((rule, idx) => (
                        <li key={idx} className="text-xs text-rose-200 bg-rose-950/40 border border-rose-900/50 rounded-lg px-2.5 py-1 flex items-start gap-1.5">
                          <span className="text-rose-400 font-bold">•</span>
                          <span>{rule}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {actionMsg && actionMsg.id === incident.id && (
                  <div className={`text-xs p-2.5 rounded-lg mb-3 ${
                    actionMsg.isError ? 'bg-rose-950 text-rose-300 border border-rose-800' : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                  }`}>
                    {actionMsg.text}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-stone-800 flex items-center justify-between gap-3">
                <span className="text-[10px] text-stone-400">One-click parent mitigation</span>
                {incident.status !== 'POLICY_UPDATED' ? (
                  <button
                    onClick={() => handleApplyFix(incident.id)}
                    disabled={updatingId === incident.id}
                    className="bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-lg transition flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {updatingId === incident.id ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Updating Policy...
                      </>
                    ) : (
                      <>
                        Update Policy to Mitigate <ChevronRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-emerald-400">
                    Policy Protected ✓
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
