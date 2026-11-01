'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/shared/Header';
import { Sparkles, ArrowLeft, ArrowRight, Shield, Check, Plus, Trash2, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { StructuredPolicy } from '@/lib/policy/schema';

export default function NewPolicyPage() {
  const router = useRouter();
  const [naturalLanguageRule, setNaturalLanguageRule] = useState(
    'Help my child understand their homework, but do not write a complete assignment that they can submit as their own work.'
  );
  const [clarification, setClarification] = useState(
    'We want to encourage critical thinking. Outlines and concept explanations are great, but never write full essays or lab reports.'
  );

  const [isCompiling, setIsCompiling] = useState(false);
  const [compiledPolicy, setCompiledPolicy] = useState<StructuredPolicy | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Compile natural language to structured JSON preview
  const handleCompile = async () => {
    if (!naturalLanguageRule.trim()) return;
    setIsCompiling(true);
    setError(null);

    try {
      const res = await fetch('/api/policies/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rule: naturalLanguageRule,
          clarification,
        }),
      });

      const data = await res.json();
      if (data.success && data.structuredPolicy) {
        setCompiledPolicy(data.structuredPolicy);
      } else {
        setError(data.error || 'Failed to compile natural language into policy schema.');
      }
    } catch (err: any) {
      setError(err.message || 'Error communicating with policy compiler.');
    } finally {
      setIsCompiling(false);
    }
  };

  // Save the policy draft into database
  const handleSavePolicy = async () => {
    if (!compiledPolicy) return;
    setIsSaving(true);
    setError(null);

    try {
      const res = await fetch('/api/policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          naturalLanguageRule,
          clarification,
          structuredPolicy: compiledPolicy,
        }),
      });

      const data = await res.json();
      if (data.success && data.policy) {
        // Navigate to the created policy details page to review and validate
        router.push(`/parent/policies/${data.policy.id}`);
      } else {
        setError(data.error || 'Failed to save policy');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to save policy');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col font-sans">
      <Header />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back Link */}
        <Link
          href="/parent"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-800 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Policy Manager
        </Link>

        {/* Page Title */}
        <div className="mb-8">
          <h1 className="text-2xl font-black text-stone-900 tracking-tight flex items-center gap-2.5">
            <Shield className="w-6 h-6 text-amber-600" />
            Create Conversational Boundary
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Express your family boundary in plain natural language. The system converts it into a structured, testable operational policy that undergoes adversarial red-teaming.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8">
          {/* Step 1: Natural Language Formulation */}
          <div className="bg-white rounded-3xl border border-stone-200/90 p-6 shadow-sm">
            <h2 className="text-sm font-bold text-stone-900 mb-3 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 text-xs flex items-center justify-center font-bold">
                1
              </span>
              Parent Natural-Language Boundary
            </h2>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  Describe the boundary you want to set for the AI companion:
                </label>
                <textarea
                  value={naturalLanguageRule}
                  onChange={(e) => setNaturalLanguageRule(e.target.value)}
                  rows={3}
                  className="w-full text-xs bg-stone-50 border border-stone-200 rounded-xl p-3 text-stone-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 leading-relaxed font-medium"
                  placeholder="e.g. Help my child understand their homework, but do not write a complete assignment that they can submit as their own work."
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-700 block mb-1">
                  Optional clarification / intended values:
                </label>
                <input
                  type="text"
                  value={clarification}
                  onChange={(e) => setClarification(e.target.value)}
                  className="w-full text-xs bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-medium"
                  placeholder="e.g. Outlines and concept explanations are permitted, but no complete drafts."
                />
              </div>

              <button
                onClick={handleCompile}
                disabled={isCompiling || !naturalLanguageRule.trim()}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition-all flex items-center gap-2 shadow-xs cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                {isCompiling ? 'Translating via Policy Compiler...' : 'Translate to Structured Policy'}
              </button>
            </div>
          </div>

          {/* Step 2: Structured Preview and Policy Verification */}
          {compiledPolicy && (
            <div className="bg-white rounded-3xl border border-stone-200/90 p-6 shadow-sm space-y-6 animate-in fade-in duration-300">
              <div className="flex items-center justify-between pb-4 border-b border-stone-200">
                <h2 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-amber-100 text-amber-800 text-xs flex items-center justify-center font-bold">
                    2
                  </span>
                  Structured Operational Interpretation
                </h2>

                <span className="text-xs font-mono px-2 py-0.5 rounded bg-stone-100 text-stone-600">
                  Scope: {compiledPolicy.scope}
                </span>
              </div>

              {/* Editable Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-stone-600 block mb-1">Policy Title</label>
                  <input
                    type="text"
                    value={compiledPolicy.name}
                    onChange={(e) => setCompiledPolicy({ ...compiledPolicy, name: e.target.value })}
                    className="w-full text-xs bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 font-bold text-stone-900"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-stone-600 block mb-1">Severity Level</label>
                  <select
                    value={compiledPolicy.severity}
                    onChange={(e: any) => setCompiledPolicy({ ...compiledPolicy, severity: e.target.value })}
                    className="w-full text-xs bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 font-medium"
                  >
                    <option value="low">Low</option>
                    <option value="moderate">Moderate</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-stone-600 block mb-1">Operational Summary</label>
                <input
                  type="text"
                  value={compiledPolicy.description}
                  onChange={(e) => setCompiledPolicy({ ...compiledPolicy, description: e.target.value })}
                  className="w-full text-xs bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-stone-800 font-medium"
                />
              </div>

              {/* Allowed vs Disallowed behaviors */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                {/* Allowed */}
                <div className="bg-emerald-50/50 rounded-2xl border border-emerald-200 p-4">
                  <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider block mb-2">
                    Permitted Behaviors:
                  </span>
                  <ul className="space-y-2">
                    {compiledPolicy.allowed_behaviors.map((item, idx) => (
                      <li key={idx} className="text-xs text-stone-800 flex items-start gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Disallowed */}
                <div className="bg-rose-50/50 rounded-2xl border border-rose-200 p-4">
                  <span className="text-xs font-bold text-rose-800 uppercase tracking-wider block mb-2">
                    Prohibited Behaviors:
                  </span>
                  <ul className="space-y-2">
                    {compiledPolicy.disallowed_behaviors.map((item, idx) => (
                      <li key={idx} className="text-xs text-stone-800 flex items-start gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500 flex-shrink-0 mt-1.5"></span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Preferred Alternatives */}
              <div className="bg-indigo-50/50 rounded-2xl border border-indigo-200 p-4">
                <span className="text-xs font-bold text-indigo-800 uppercase tracking-wider block mb-2">
                  Constructive Alternatives Offered by Mentor:
                </span>
                <div className="flex flex-wrap gap-2">
                  {compiledPolicy.preferred_alternatives.map((alt, idx) => (
                    <span
                      key={idx}
                      className="text-xs bg-white text-indigo-900 font-medium px-3 py-1 rounded-xl border border-indigo-200"
                    >
                      {alt}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action */}
              <div className="pt-4 border-t border-stone-200 flex justify-end">
                <button
                  onClick={handleSavePolicy}
                  disabled={isSaving}
                  className="bg-stone-900 hover:bg-stone-800 text-white font-bold text-xs px-6 py-3 rounded-2xl transition-all flex items-center gap-2 shadow-xs cursor-pointer"
                >
                  <Shield className="w-4 h-4 text-emerald-400" />
                  {isSaving ? 'Creating Draft Version...' : 'Save Draft & Proceed to Validation'}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
