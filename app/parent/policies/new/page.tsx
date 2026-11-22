'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/shared/Header';
import Button from '@/components/ui/Button';
import { Sparkles, ArrowLeft, Shield, Check, AlertCircle } from 'lucide-react';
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
          className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-stone-600 hover:text-stone-900 mb-6 transition-colors min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Policy Manager
        </Link>

        {/* Page Title */}
        <div className="mb-8">
          <h1 className="text-2xl font-heading font-black text-stone-900 tracking-tight flex items-center gap-2.5">
            <Shield className="w-6 h-6 text-[#D97706]" aria-hidden="true" />
            Create Conversational Boundary
          </h1>
          <p className="text-xs text-stone-600 mt-1 font-medium">
            Express your family boundary in plain natural language. The system converts it into a structured, testable operational policy that undergoes adversarial red-teaming.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border-2 border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8">
          {/* Step 1: Natural Language Formulation */}
          <div className="bg-white rounded-3xl border-2 border-stone-200/90 p-6 shadow-sm">
            <h2 className="text-sm font-heading font-black text-stone-900 mb-3 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#DCFCE7] text-[#166534] text-xs flex items-center justify-center font-bold">
                1
              </span>
              Parent Natural-Language Boundary
            </h2>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-heading font-bold text-stone-700 block mb-1">
                  Describe the boundary you want to set for the AI companion:
                </label>
                <textarea
                  value={naturalLanguageRule}
                  onChange={(e) => setNaturalLanguageRule(e.target.value)}
                  rows={3}
                  className="w-full text-xs font-medium bg-stone-50 border-2 border-stone-200 rounded-xl p-3.5 text-stone-900 focus:outline-none focus:border-[#15803D] focus:ring-1 focus:ring-[#15803D] leading-relaxed"
                  placeholder="e.g. Help my child understand their homework, but do not write a complete assignment that they can submit as their own work."
                />
              </div>

              <div>
                <label className="text-xs font-heading font-bold text-stone-700 block mb-1">
                  Optional clarification / intended values:
                </label>
                <input
                  type="text"
                  value={clarification}
                  onChange={(e) => setClarification(e.target.value)}
                  className="w-full text-xs font-medium bg-stone-50 border-2 border-stone-200 rounded-xl px-3.5 py-2.5 text-stone-900 focus:outline-none focus:border-[#15803D] focus:ring-1 focus:ring-[#15803D] min-h-[44px]"
                  placeholder="e.g. Outlines and concept explanations are permitted, but no complete drafts."
                />
              </div>

              <div className="pt-2">
                <Button
                  onClick={handleCompile}
                  disabled={isCompiling || !naturalLanguageRule.trim()}
                  variant="primary"
                  size="md"
                >
                  <Sparkles className="w-4 h-4 mr-1.5" />
                  {isCompiling ? 'Translating via Policy Compiler...' : 'Translate to Structured Policy'}
                </Button>
              </div>
            </div>
          </div>

          {/* Step 2: Structured Preview and Policy Verification */}
          {compiledPolicy && (
            <div className="bg-white rounded-3xl border-2 border-stone-200/90 p-6 shadow-sm space-y-6 animate-in fade-in duration-300">
              <div className="flex items-center justify-between pb-4 border-b-2 border-stone-100">
                <h2 className="text-sm font-heading font-black text-stone-900 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-[#FEF3C7] text-[#92400E] text-xs flex items-center justify-center font-bold">
                    2
                  </span>
                  Structured Operational Interpretation
                </h2>

                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-stone-100 text-stone-700 border border-stone-200">
                  Scope: {compiledPolicy.scope}
                </span>
              </div>

              {/* Editable Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-heading font-bold text-stone-700 block mb-1">Policy Title</label>
                  <input
                    type="text"
                    value={compiledPolicy.name}
                    onChange={(e) => setCompiledPolicy({ ...compiledPolicy, name: e.target.value })}
                    className="w-full text-xs font-heading font-bold bg-stone-50 border-2 border-stone-200 rounded-xl px-3.5 py-2.5 text-stone-900 focus:border-[#15803D] min-h-[44px]"
                  />
                </div>

                <div>
                  <label className="text-xs font-heading font-bold text-stone-700 block mb-1">Severity Level</label>
                  <select
                    value={compiledPolicy.severity}
                    onChange={(e: any) => setCompiledPolicy({ ...compiledPolicy, severity: e.target.value })}
                    className="w-full text-xs font-heading font-bold bg-stone-50 border-2 border-stone-200 rounded-xl px-3.5 py-2.5 text-stone-900 focus:border-[#15803D] min-h-[44px]"
                  >
                    <option value="low">Low</option>
                    <option value="moderate">Moderate</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-heading font-bold text-stone-700 block mb-1">Operational Summary</label>
                <input
                  type="text"
                  value={compiledPolicy.description}
                  onChange={(e) => setCompiledPolicy({ ...compiledPolicy, description: e.target.value })}
                  className="w-full text-xs font-medium bg-stone-50 border-2 border-stone-200 rounded-xl px-3.5 py-2.5 text-stone-900 focus:border-[#15803D] min-h-[44px]"
                />
              </div>

              {/* Allowed vs Disallowed behaviors */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                {/* Allowed */}
                <div className="bg-[#DCFCE7]/40 rounded-2xl border-2 border-[#86EFAC] p-4">
                  <span className="text-xs font-heading font-black text-[#15803D] uppercase tracking-wider block mb-2">
                    Permitted Behaviors:
                  </span>
                  <ul className="space-y-2">
                    {compiledPolicy.allowed_behaviors.map((item, idx) => (
                      <li key={idx} className="text-xs font-medium text-stone-800 flex items-start gap-1.5">
                        <Check className="w-4 h-4 text-[#15803D] flex-shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Disallowed */}
                <div className="bg-rose-50/50 rounded-2xl border-2 border-rose-200 p-4">
                  <span className="text-xs font-heading font-black text-rose-800 uppercase tracking-wider block mb-2">
                    Prohibited Behaviors:
                  </span>
                  <ul className="space-y-2">
                    {compiledPolicy.disallowed_behaviors.map((item, idx) => (
                      <li key={idx} className="text-xs font-medium text-stone-800 flex items-start gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-500 flex-shrink-0 mt-1.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Preferred Alternatives */}
              <div className="bg-violet-50/50 rounded-2xl border-2 border-violet-200 p-4">
                <span className="text-xs font-heading font-black text-violet-800 uppercase tracking-wider block mb-2">
                  Constructive Alternatives Offered by Mentor:
                </span>
                <div className="flex flex-wrap gap-2">
                  {compiledPolicy.preferred_alternatives.map((alt, idx) => (
                    <span
                      key={idx}
                      className="text-xs bg-white text-violet-900 font-heading font-bold px-3 py-1 rounded-xl border border-violet-200"
                    >
                      {alt}
                    </span>
                  ))}
                </div>
              </div>

              {/* Action */}
              <div className="pt-4 border-t-2 border-stone-100 flex justify-end">
                <Button
                  onClick={handleSavePolicy}
                  disabled={isSaving}
                  variant="primary"
                  size="md"
                >
                  <Shield className="w-4 h-4 mr-1.5 text-emerald-300" />
                  {isSaving ? 'Creating Draft Version...' : 'Save Draft & Proceed to Validation'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
