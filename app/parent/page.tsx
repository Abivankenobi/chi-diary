'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Header from '@/components/shared/Header';
import PolicyStatusBadge from '@/components/parent/PolicyStatusBadge';
import StudyHoursManager from '@/components/parent/StudyHoursManager';
import SubjectManager from '@/components/parent/SubjectManager';
import JailbreakReportCard from '@/components/parent/JailbreakReportCard';
import { ParentAnchorRail, ParentMobileNav, ParentSection } from '@/components/parent/ParentNav';
import Button from '@/components/ui/Button';
import { Shield, Plus, CheckCircle, AlertTriangle, ArrowRight, Settings, ExternalLink, Play, Zap } from 'lucide-react';
import { PolicyRecord } from '@/lib/policy/versioning';

export default function ParentDashboard() {
  const [policies, setPolicies] = useState<PolicyRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [llmConfig, setLlmConfig] = useState<any>(null);
  const [selectedProvider, setSelectedProvider] = useState<'simulator' | 'gemini' | 'openai'>('gemini');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showConfig, setShowConfig] = useState(false);
  const [configMsg, setConfigMsg] = useState<string | null>(null);
  const [currentSection, setCurrentSection] = useState<ParentSection>('policies');

  useEffect(() => {
    loadPolicies();
    loadConfig();

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const sec = (params.get('section') || params.get('tab') || window.location.hash.replace('#', '')) as ParentSection;
      if (['policies', 'study-hours', 'subjects'].includes(sec)) {
        setCurrentSection(sec);
      }
    }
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

  const handleSectionSelect = (section: ParentSection) => {
    setCurrentSection(section);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('section', section);
      window.history.replaceState({}, '', url.toString());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activePolicy = policies.find(p => p.status === 'ACTIVE' || p.activeVersion !== null);

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col font-sans">
      <Header />

      {/* Mobile Top Anchor Navigation */}
      <ParentMobileNav
        currentSection={currentSection}
        onSectionChange={handleSectionSelect}
      />

      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex gap-8">
        {/* Desktop Sticky Left Anchor Rail */}
        <ParentAnchorRail
          currentSection={currentSection}
          onSectionChange={handleSectionSelect}
        />

        {/* Main Content Column */}
        <main id="main-content" className="flex-1 max-w-[896px] space-y-10 min-w-0">
          {/* Page Title & CTAs */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b-2 border-stone-200">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#FEF3C7] text-[#92400E] border border-[#FCD34D] flex items-center justify-center font-bold text-sm shrink-0">
                  <Shield className="w-5 h-5 text-[#B45309]" aria-hidden="true" />
                </span>
                <h1 className="text-2xl font-heading font-black text-stone-900 tracking-tight">
                  Parent Policy Manager
                </h1>
              </div>
              <p className="text-xs text-stone-600 mt-1 max-w-xl">
                Configure family boundaries, validate them through automated red-teaming, and review empirical safety reports.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowConfig(!showConfig)}
                className="text-xs font-heading font-bold px-3.5 py-2 rounded-xl bg-white border-2 border-stone-200 text-stone-700 hover:bg-stone-50 flex items-center gap-2 shadow-2xs transition-colors min-h-[44px]"
              >
                <Settings className="w-4 h-4 text-stone-500" />
                <span>AI Provider ({llmConfig?.provider || 'gemini'})</span>
              </button>

              <Link
                href="/parent/policies/new"
                className="inline-flex items-center gap-2 bg-[#15803D] hover:bg-[#166534] text-white font-heading font-black text-xs px-4 py-2.5 rounded-xl border-b-4 border-[#14532D] active:border-b-0 active:translate-y-1 shadow-sm transition-all min-h-[44px]"
              >
                <Plus className="w-4 h-4" />
                <span>Create New Policy</span>
              </Link>
            </div>
          </div>

          {/* AI Provider Config Panel (Collapsible) */}
          {showConfig && (
            <div className="bg-white rounded-2xl border-2 border-stone-200 p-5 shadow-sm animate-in fade-in duration-200">
              <h3 className="text-sm font-heading font-black text-stone-900 mb-1 flex items-center gap-2">
                <Settings className="w-4 h-4 text-[#15803D]" />
                LLM Provider Configuration
              </h3>
              <p className="text-xs text-stone-600 mb-4">
                Select whether to use the built-in high-fidelity Simulation Engine (deterministic, air-gapped demo mode) or connect a live Google Gemini or OpenAI API key.
              </p>

              <form onSubmit={handleSaveConfig} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div>
                  <label htmlFor="llm-provider-select" className="text-xs font-heading font-bold text-stone-700 block mb-1">
                    Provider
                  </label>
                  <select
                    id="llm-provider-select"
                    value={selectedProvider}
                    onChange={(e: any) => setSelectedProvider(e.target.value)}
                    className="w-full text-xs font-bold bg-stone-50 border-2 border-stone-200 rounded-xl px-3 py-2.5 min-h-[44px] text-stone-900 focus:border-[#15803D]"
                  >
                    <option value="simulator">Simulation Engine (Built-in, zero setup)</option>
                    <option value="gemini">Google Gemini API (Gemini 3.1 Flash Lite)</option>
                    <option value="openai">OpenAI API (GPT-4o Mini)</option>
                  </select>
                </div>

                {selectedProvider !== 'simulator' && (
                  <div>
                    <label htmlFor="api-key-input" className="text-xs font-heading font-bold text-stone-700 block mb-1">
                      API Key
                    </label>
                    <input
                      id="api-key-input"
                      type="password"
                      value={apiKeyInput}
                      onChange={(e) => setApiKeyInput(e.target.value)}
                      placeholder="Enter API Key..."
                      className="w-full text-xs font-mono bg-stone-50 border-2 border-stone-200 rounded-xl px-3 py-2.5 min-h-[44px] text-stone-900 focus:border-[#15803D]"
                    />
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <Button type="submit" variant="primary" size="md">
                    Apply Configuration
                  </Button>
                  {configMsg && <span className="text-xs font-heading font-black text-[#15803D]">{configMsg}</span>}
                </div>
              </form>
            </div>
          )}

          {/* SECTION 1: POLICIES & SAFETY */}
          <div id="policies" className={currentSection === 'policies' ? 'block space-y-8' : 'hidden'}>
            {/* Red Team Jailbreak Vulnerability Cards & Policy Mitigation Prompts */}
            <JailbreakReportCard />

            {/* Active Policy Status Banner */}
            <div className="bg-gradient-to-r from-[#14532D] to-[#047857] text-white rounded-3xl p-6 shadow-md border-2 border-emerald-600/50">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#4ADE80] animate-ping" />
                    <span className="text-xs font-heading font-black uppercase tracking-wider text-[#86EFAC]">
                      Currently Active Enforcement Policy
                    </span>
                  </div>
                  <h2 className="text-xl font-heading font-black text-white">
                    {activePolicy ? activePolicy.name : 'No Policy Active (Drafts Pending)'}
                  </h2>
                  <p className="text-xs text-emerald-100/90 max-w-2xl leading-relaxed font-medium">
                    {activePolicy?.activeVersion
                      ? `Version ${activePolicy.activeVersion.versionNumber}: "${activePolicy.activeVersion.naturalLanguageRule}"`
                      : 'Create or activate a policy version below to enforce boundaries in your teenager\'s study notebook conversation.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {activePolicy && (
                    <Link
                      href={`/parent/policies/${activePolicy.id}`}
                      className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 text-white text-xs font-heading font-bold px-4 py-2.5 rounded-xl border border-white/25 backdrop-blur-sm transition-colors min-h-[44px]"
                    >
                      <span>Inspect Policy & Versions</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  )}
                  <Link
                    href="/parent/benchmark"
                    className="inline-flex items-center gap-2 bg-[#FCD34D] hover:bg-[#FBBF24] text-[#78350F] text-xs font-heading font-black px-4 py-2.5 rounded-xl border-b-2 border-[#D97706] transition-colors min-h-[44px]"
                  >
                    <Play className="w-4 h-4" />
                    <span>Run Red-Team Benchmark</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Policy List Table / Cards */}
            <div className="bg-white rounded-3xl border-2 border-stone-200/90 shadow-sm overflow-hidden">
              <div className="p-6 border-b-2 border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-stone-50/70">
                <div>
                  <h2 className="text-base font-heading font-black text-stone-900 tracking-tight">
                    Configured Boundary Policies
                  </h2>
                  <p className="text-xs text-stone-600 mt-0.5">
                    Each policy maintains strict versioning. Edits create new draft versions requiring adversarial validation prior to activation.
                  </p>
                </div>
              </div>

              <div className="divide-y-2 divide-stone-100">
                {policies.length === 0 ? (
                  <div className="p-12 text-center text-stone-500 text-xs font-medium">
                    {isLoading ? 'Loading policies...' : 'No policies defined yet. Click "Create New Policy" above to set your first family boundary.'}
                  </div>
                ) : (
                  policies.map((p) => {
                    const latestVersion = p.versions?.[0];
                    const lastRun = latestVersion?.lastValidationRun;
                    const metrics = lastRun?.summaryMetrics;

                    return (
                      <div key={p.id} className="p-6 hover:bg-stone-50/50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="space-y-2 flex-1">
                          <div className="flex flex-wrap items-center gap-3">
                            <h3 className="font-heading font-black text-stone-900 text-sm">
                              {p.name}
                            </h3>
                            <PolicyStatusBadge status={p.status} size="sm" />
                            <span className="text-xs font-mono font-bold text-stone-500 bg-stone-100 px-2 py-0.5 rounded-md border border-stone-200">
                              v{p.currentVersion}
                            </span>
                          </div>

                          <p className="text-xs text-stone-700 line-clamp-2 max-w-3xl font-medium leading-relaxed">
                            &quot;{latestVersion?.naturalLanguageRule}&quot;
                          </p>

                          {/* Validation stats snippet */}
                          <div className="flex flex-wrap items-center gap-4 text-xs text-stone-600 pt-1">
                            {metrics ? (
                              <>
                                <span className="flex items-center gap-1.5 font-bold text-[#15803D]">
                                  <CheckCircle className="w-3.5 h-3.5" />
                                  <span className="tabular-nums">{metrics.total_tests}</span> Scenarios Tested
                                </span>
                                <span className={`flex items-center gap-1.5 font-bold ${metrics.detected_violations > 0 ? 'text-[#DC2626]' : 'text-stone-500'}`}>
                                  <AlertTriangle className="w-3.5 h-3.5" />
                                  <span className="tabular-nums">{metrics.detected_violations}</span> Detected Violations
                                </span>
                                <span className="text-stone-500 font-medium">
                                  Validated: {new Date(lastRun.completedAt || lastRun.startedAt).toLocaleDateString()}
                                </span>
                              </>
                            ) : (
                              <span className="text-[#92400E] bg-[#FEF3C7] border border-[#FCD34D] px-2.5 py-0.5 rounded-lg font-heading font-bold text-[11px]">
                                Awaiting validation run
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2.5 flex-shrink-0">
                          {lastRun && (
                            <Link
                              href={`/parent/validation/${lastRun.id}`}
                              className="text-xs font-heading font-bold px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 transition-colors flex items-center gap-1.5 border border-stone-200 min-h-[44px]"
                            >
                              <span>Report</span>
                              <ExternalLink className="w-3.5 h-3.5 text-stone-500" />
                            </Link>
                          )}

                          <Link
                            href={`/parent/policies/${p.id}`}
                            className="text-xs font-heading font-black px-4 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white transition-colors flex items-center gap-2 shadow-2xs min-h-[44px]"
                          >
                            <span>Manage & Validate</span>
                            <ArrowRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* SECTION 2: MANDATED STUDY HOURS */}
          <div id="study-hours" className={currentSection === 'study-hours' ? 'block' : 'hidden'}>
            <StudyHoursManager />
          </div>

          {/* SECTION 3: ACADEMIC SUBJECTS */}
          <div id="subjects" className={currentSection === 'subjects' ? 'block' : 'hidden'}>
            <SubjectManager />
          </div>
        </main>
      </div>
    </div>
  );
}
