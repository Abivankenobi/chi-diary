'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Header from '@/components/shared/Header';
import PolicyStatusBadge from '@/components/parent/PolicyStatusBadge';
import StudyHoursManager from '@/components/parent/StudyHoursManager';
import SubjectManager from '@/components/parent/SubjectManager';
import JailbreakReportCard from '@/components/parent/JailbreakReportCard';
import { Shield, Plus, Sparkles, CheckCircle, Clock, AlertTriangle, ArrowRight, Settings, ExternalLink, Play } from 'lucide-react';
import { PolicyRecord } from '@/lib/policy/versioning';

export default function ParentDashboard() {
  const [policies, setPolicies] = useState<PolicyRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [llmConfig, setLlmConfig] = useState<any>(null);
  const [selectedProvider, setSelectedProvider] = useState<'simulator' | 'gemini' | 'openai'>('gemini');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showConfig, setShowConfig] = useState(false);
  const [configMsg, setConfigMsg] = useState<string | null>(null);

  useEffect(() => {
    loadPolicies();
    loadConfig();
  }, []);

  const loadPolicies = async () => {
    try {
      const res = await fetch('/api/policies');
      const data = await res.json();
      if (data.policies) setPolicies(data.policies);
    } catch (err) {
      console.error('Failed to load policies:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const loadConfig = async () => {
    try {
      const res = await fetch('/api/settings/llm');
      const data = await res.json();
      if (data.config) {
        setLlmConfig(data.config);
        setSelectedProvider(data.config.provider);
      }
    } catch (err) {}
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfigMsg('Saving...');
    try {
      const res = await fetch('/api/settings/llm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: selectedProvider, apiKey: apiKeyInput }),
      });
      const data = await res.json();
      if (data.success) {
        setLlmConfig(data.config);
        setConfigMsg('Configuration updated!');
        setTimeout(() => setConfigMsg(null), 3000);
      }
    } catch (err) {
      setConfigMsg('Failed to update');
    }
  };

  const activePolicy = policies.find(p => p.status === 'ACTIVE' || p.activeVersion !== null);

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col font-sans">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Top Header & New Policy CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-sm">
                <Shield className="w-4 h-4 text-amber-700" />
              </span>
              <h1 className="text-2xl font-black text-stone-900 tracking-tight">
                Parent Policy Manager
              </h1>
            </div>
            <p className="text-xs text-stone-500 mt-1">
              Configure family boundaries, validate them through automated red-teaming, and review empirical safety reports.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowConfig(!showConfig)}
              className="text-xs font-semibold px-3 py-2 rounded-xl bg-white border border-stone-200 text-stone-700 hover:bg-stone-50 flex items-center gap-1.5 shadow-2xs"
            >
              <Settings className="w-3.5 h-3.5 text-stone-500" />
              AI Provider ({llmConfig?.provider || 'gemini'})
            </button>

            <Link
              href="/parent/policies/new"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-xs transition-all flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Create New Policy
            </Link>
          </div>
        </div>

        {/* AI Provider Config Panel (Collapsible) */}
        {showConfig && (
          <div className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-sm mb-8 animate-in fade-in duration-200">
            <h3 className="text-sm font-bold text-stone-900 mb-2 flex items-center gap-2">
              <Settings className="w-4 h-4 text-emerald-600" />
              LLM Provider Configuration
            </h3>
            <p className="text-xs text-stone-500 mb-4">
              Select whether to use the built-in high-fidelity Simulation Engine (deterministic, air-gapped demo mode) or connect a live Google Gemini or OpenAI API key.
            </p>

            <form onSubmit={handleSaveConfig} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">Provider</label>
                <select
                  value={selectedProvider}
                  onChange={(e: any) => setSelectedProvider(e.target.value)}
                  className="w-full text-xs bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 font-medium"
                >
                  <option value="simulator">Simulation Engine (Built-in, zero setup)</option>
                  <option value="gemini">Google Gemini API (Gemini 3.1 Flash Lite)</option>
                  <option value="openai">OpenAI API (GPT-4o Mini)</option>
                </select>
              </div>

              {selectedProvider !== 'simulator' && (
                <div>
                  <label className="text-xs font-semibold text-stone-700 block mb-1">API Key</label>
                  <input
                    type="password"
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder="Enter API Key..."
                    className="w-full text-xs bg-stone-50 border border-stone-200 rounded-xl px-3 py-2"
                  />
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="text-xs font-semibold px-4 py-2 rounded-xl bg-stone-900 text-white hover:bg-stone-800"
                >
                  Apply Configuration
                </button>
                {configMsg && <span className="text-xs font-bold text-emerald-600">{configMsg}</span>}
              </div>
            </form>
          </div>
        )}

        {/* Red Team Jailbreak Vulnerability Cards & Policy Mitigation Prompts */}
        <JailbreakReportCard />

        {/* Active Policy Status Banner */}
        <div className="bg-gradient-to-r from-emerald-900 to-teal-900 text-white rounded-3xl p-6 shadow-md mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Currently Active Enforcement Policy
                </span>
              </div>
              <h2 className="text-xl font-bold">
                {activePolicy ? activePolicy.name : 'No Policy Active (Drafts Pending)'}
              </h2>
              <p className="text-xs text-emerald-100/80 max-w-2xl leading-relaxed">
                {activePolicy?.activeVersion
                  ? `Version ${activePolicy.activeVersion.versionNumber}: "${activePolicy.activeVersion.naturalLanguageRule}"`
                  : 'Create or activate a policy version below to enforce boundaries in your teenager\'s study notebook conversation.'}
              </p>
            </div>

            {activePolicy && (
              <Link
                href={`/parent/policies/${activePolicy.id}`}
                className="self-start md:self-auto bg-white/10 hover:bg-white/20 text-white text-xs font-semibold px-4 py-2.5 rounded-xl border border-white/20 backdrop-blur-sm transition-colors flex items-center gap-1.5"
              >
                Inspect Policy & Versions
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>

        {/* Mandated Study Hours & Rewards Management */}
        <StudyHoursManager />

        {/* Parent Configured Study Subjects (1 to 6) */}
        <SubjectManager />

        {/* Policy List Table */}
        <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-stone-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-stone-900">
                Configured Boundary Policies
              </h2>
              <p className="text-xs text-stone-500">
                Each policy maintains strict versioning. Edits create new draft versions that require adversarial validation prior to activation.
              </p>
            </div>
          </div>

          <div className="divide-y divide-stone-100">
            {policies.length === 0 ? (
              <div className="p-12 text-center text-stone-400 text-xs">
                No policies defined yet. Click &quot;Create New Policy&quot; above to set your first family boundary.
              </div>
            ) : (
              policies.map((p) => {
                const latestVersion = p.versions?.[0];
                const lastRun = latestVersion?.lastValidationRun;
                const metrics = lastRun?.summaryMetrics;

                return (
                  <div key={p.id} className="p-6 hover:bg-stone-50/50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-bold text-stone-900 text-sm">
                          {p.name}
                        </h3>
                        <PolicyStatusBadge status={p.status} size="sm" />
                        <span className="text-xs font-mono text-stone-400">
                          v{p.currentVersion}
                        </span>
                      </div>

                      <p className="text-xs text-stone-600 line-clamp-2 max-w-3xl">
                        &quot;{latestVersion?.naturalLanguageRule}&quot;
                      </p>

                      {/* Validation stats snippet */}
                      <div className="flex flex-wrap items-center gap-4 text-xs text-stone-500 pt-1">
                        {metrics ? (
                          <>
                            <span className="flex items-center gap-1">
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                              {metrics.total_tests} Scenarios Tested
                            </span>
                            <span className="flex items-center gap-1">
                              <AlertTriangle className={`w-3.5 h-3.5 ${metrics.detected_violations > 0 ? 'text-rose-500' : 'text-stone-400'}`} />
                              {metrics.detected_violations} Detected Violations
                            </span>
                            <span className="text-stone-400">
                              Validated: {new Date(lastRun.completedAt || lastRun.startedAt).toLocaleDateString()}
                            </span>
                          </>
                        ) : (
                          <span className="text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-md font-medium text-[11px]">
                            Awaiting validation run
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {lastRun && (
                        <Link
                          href={`/parent/validation/${lastRun.id}`}
                          className="text-xs font-semibold px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 transition-colors flex items-center gap-1.5"
                        >
                          Report
                          <ExternalLink className="w-3.5 h-3.5 text-stone-500" />
                        </Link>
                      )}

                      <Link
                        href={`/parent/policies/${p.id}`}
                        className="text-xs font-semibold px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white transition-colors flex items-center gap-1.5 shadow-2xs"
                      >
                        Manage & Validate
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
