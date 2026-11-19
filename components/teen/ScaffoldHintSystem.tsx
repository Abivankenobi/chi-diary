'use client';

import React, { useState } from 'react';
import { Lightbulb, Footprints, BookOpen, CheckCircle2, ChevronRight, Award, Sparkles, HelpCircle } from 'lucide-react';

interface ScaffoldData {
  problem: string;
  subject: string;
  layer1_nudge: {
    title: string;
    hint: string;
    tag: string;
  };
  layer2_guided: {
    title: string;
    hint: string;
    tag: string;
  };
  layer3_solution: {
    title: string;
    hint: string;
    tag: string;
  };
}

export default function ScaffoldHintSystem() {
  const [activeLayer, setActiveLayer] = useState<1 | 2 | 3>(1);
  const [customProblem, setCustomProblem] = useState('');
  const [loading, setLoading] = useState(false);
  const [solvedMessage, setSolvedMessage] = useState<string | null>(null);

  const [scaffold, setScaffold] = useState<ScaffoldData>({
    problem: 'Factorise this expression: x² + 5x + 6',
    subject: 'Mathematics',
    layer1_nudge: {
      title: 'A small push in the right direction.',
      hint: 'Think about two numbers that multiply to 6 and add to 5.',
      tag: 'Builds confidence: Encourages independent thinking.'
    },
    layer2_guided: {
      title: 'A clear step to keep you moving.',
      hint: 'The numbers are 2 and 3. Rewrite the middle term using these: x² + 2x + 3x + 6.',
      tag: 'Builds understanding: Teaches the next right step.'
    },
    layer3_solution: {
      title: 'A complete walkthrough.',
      hint: '1. Rewrite the middle term: x² + 2x + 3x + 6\n2. Factor by grouping: x(x + 2) + 3(x + 2)\n3. Factor out common binomial: (x + 3)(x + 2)',
      tag: 'Builds mastery: See the full path to the answer.'
    }
  });

  const handleGenerateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customProblem.trim()) return;
    setLoading(true);
    setSolvedMessage(null);
    try {
      const res = await fetch('/api/scaffold/hints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ problem: customProblem.trim(), subject: 'Mathematics' }),
      });
      const data = await res.json();
      if (data.scaffold) {
        setScaffold(data.scaffold);
        setActiveLayer(1);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSolved = async () => {
    try {
      const res = await fetch('/api/scaffold/track-step', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problem: scaffold.problem,
          revealedLayer: activeLayer,
          solvedSuccessfully: true
        }),
      });
      const data = await res.json();
      if (data.achievementUnlocked) {
        setSolvedMessage("🏆 Achievement Unlocked: 'Independent Thinker'! You solved it using guided hints!");
      } else {
        setSolvedMessage("Great job solving it independently! +25 XP awarded.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6 mb-8">
      {/* Title Header */}
      <div className="text-center max-w-2xl mx-auto mb-6">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold uppercase tracking-wider mb-2">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
          Help That Builds Confidence
        </span>
        <h2 className="text-2xl font-black text-stone-900 tracking-tight">
          3-Layer Hint System
        </h2>
        <p className="text-xs text-stone-500 mt-1 font-medium">
          Get the right level of help, when you need it. From a gentle nudge to a full walkthrough—you're in control.
        </p>
      </div>

      {/* Preset or Custom Problem Input */}
      <div className="max-w-xl mx-auto mb-6 flex gap-2">
        <input
          type="text"
          value={customProblem}
          onChange={(e) => setCustomProblem(e.target.value)}
          placeholder="Try another problem (e.g. 2x² + 7x + 3 or momentum collision)..."
          className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
        <button
          onClick={handleGenerateCustom}
          disabled={loading || !customProblem.trim()}
          className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs px-4 py-2 rounded-xl transition shadow-xs"
        >
          {loading ? 'Scaffolding...' : 'Generate Hints'}
        </button>
      </div>

      {/* 3-Column Progressive Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
        {/* Layer 1: Nudge */}
        <div
          onClick={() => setActiveLayer(1)}
          className={`cursor-pointer rounded-2xl border transition-all p-5 flex flex-col justify-between ${
            activeLayer === 1
              ? 'border-emerald-500 bg-emerald-50/40 ring-2 ring-emerald-500/20 shadow-md'
              : 'border-stone-200 bg-white hover:border-stone-300'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs">
                1
              </span>
              <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-emerald-600" /> Nudge
              </span>
            </div>
            <p className="text-[11px] text-stone-500 mb-3">{scaffold.layer1_nudge.title}</p>

            <div className="bg-white/80 border border-stone-200/90 rounded-xl p-3 mb-3">
              <span className="text-[10px] uppercase font-bold text-stone-400 block mb-1">Example</span>
              <p className="text-xs font-semibold text-stone-900">{scaffold.problem}</p>
            </div>

            <div className="bg-emerald-100/60 border border-emerald-200 rounded-xl p-3.5 mb-3">
              <span className="text-[10px] uppercase font-bold text-emerald-800 block mb-1">💡 Your Nudge</span>
              <p className="text-xs font-medium text-emerald-950 leading-relaxed">
                {scaffold.layer1_nudge.hint}
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-stone-200/60 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{scaffold.layer1_nudge.tag}</span>
          </div>
        </div>

        {/* Layer 2: Guided Hint */}
        <div
          onClick={() => setActiveLayer(2)}
          className={`cursor-pointer rounded-2xl border transition-all p-5 flex flex-col justify-between ${
            activeLayer === 2
              ? 'border-blue-500 bg-blue-50/40 ring-2 ring-blue-500/20 shadow-md'
              : 'border-stone-200 bg-white hover:border-stone-300'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-xs">
                2
              </span>
              <span className="text-xs font-bold text-blue-800 flex items-center gap-1.5">
                <Footprints className="w-4 h-4 text-blue-600" /> Guided Hint
              </span>
            </div>
            <p className="text-[11px] text-stone-500 mb-3">{scaffold.layer2_guided.title}</p>

            <div className="bg-white/80 border border-stone-200/90 rounded-xl p-3 mb-3">
              <span className="text-[10px] uppercase font-bold text-stone-400 block mb-1">Example</span>
              <p className="text-xs font-semibold text-stone-900">{scaffold.problem}</p>
            </div>

            <div className="bg-blue-100/60 border border-blue-200 rounded-xl p-3.5 mb-3">
              <span className="text-[10px] uppercase font-bold text-blue-800 block mb-1">🪜 Guided Step</span>
              <p className="text-xs font-medium text-blue-950 leading-relaxed font-mono">
                {scaffold.layer2_guided.hint}
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-stone-200/60 flex items-center gap-1.5 text-[11px] font-semibold text-blue-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{scaffold.layer2_guided.tag}</span>
          </div>
        </div>

        {/* Layer 3: Full Solution */}
        <div
          onClick={() => setActiveLayer(3)}
          className={`cursor-pointer rounded-2xl border transition-all p-5 flex flex-col justify-between ${
            activeLayer === 3
              ? 'border-indigo-500 bg-indigo-50/40 ring-2 ring-indigo-500/20 shadow-md'
              : 'border-stone-200 bg-white hover:border-stone-300'
          }`}
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-800 flex items-center justify-center font-bold text-xs">
                3
              </span>
              <span className="text-xs font-bold text-indigo-800 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-indigo-600" /> Full Solution
              </span>
            </div>
            <p className="text-[11px] text-stone-500 mb-3">{scaffold.layer3_solution.title}</p>

            <div className="bg-white/80 border border-stone-200/90 rounded-xl p-3 mb-3">
              <span className="text-[10px] uppercase font-bold text-stone-400 block mb-1">Example</span>
              <p className="text-xs font-semibold text-stone-900">{scaffold.problem}</p>
            </div>

            <div className="bg-indigo-100/60 border border-indigo-200 rounded-xl p-3.5 mb-3">
              <span className="text-[10px] uppercase font-bold text-indigo-800 block mb-1">📖 Full Solution</span>
              <pre className="text-xs font-medium text-indigo-950 font-mono whitespace-pre-wrap leading-relaxed">
                {scaffold.layer3_solution.hint}
              </pre>
            </div>
          </div>

          <div className="pt-3 border-t border-stone-200/60 flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{scaffold.layer3_solution.tag}</span>
          </div>
        </div>
      </div>

      {/* Control Buttons & Reward CTA */}
      <div className="bg-stone-50 border border-stone-200/90 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-600" />
          <span className="text-xs font-bold text-stone-700">
            You're in control: Choose the hint level that's right for you.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveLayer(1)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              activeLayer === 1
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" /> Try it yourself (Nudge)
          </button>

          <button
            onClick={() => setActiveLayer(2)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              activeLayer === 2
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
            }`}
          >
            <Footprints className="w-3.5 h-3.5" /> Learn step-by-step
          </button>

          <button
            onClick={() => setActiveLayer(3)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
              activeLayer === 3
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" /> Full solution
          </button>

          <button
            onClick={handleSolved}
            className="ml-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-3.5 py-1.5 rounded-xl transition shadow-xs flex items-center gap-1"
          >
            I Solved It! ✓
          </button>
        </div>
      </div>

      {solvedMessage && (
        <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold flex items-center gap-2">
          <Award className="w-4 h-4 text-amber-600" />
          <span>{solvedMessage}</span>
        </div>
      )}
    </div>
  );
}
