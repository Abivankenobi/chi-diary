'use client';

import React, { useState, useEffect } from 'react';
import { Lightbulb, Footprints, BookOpen, CheckCircle2, Award, Sparkles } from 'lucide-react';
import Button from '@/components/ui/Button';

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

interface ScaffoldHintSystemProps {
  selectedSubject?: string;
  onSelectSubject?: (subj: string) => void;
}

const CORE_COURSES = [
  'Mathematics',
  'Science & Physics',
  'History & Social Studies',
  'English Literature',
  'Biology & Life Sciences',
  'Computer Science',
];

export default function ScaffoldHintSystem({
  selectedSubject = 'Mathematics',
  onSelectSubject,
}: ScaffoldHintSystemProps) {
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

  // Fetch subject-specific scaffold whenever selectedSubject changes
  useEffect(() => {
    if (!selectedSubject) return;
    setLoading(true);
    setSolvedMessage(null);
    fetch('/api/scaffold/hints', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ problem: '', subject: selectedSubject }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.scaffold) {
          setScaffold(data.scaffold);
          setActiveLayer(1);
        }
      })
      .catch((err) => console.error('Failed to update scaffold hints for subject:', err))
      .finally(() => setLoading(false));
  }, [selectedSubject]);

  const handleGenerateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customProblem.trim()) return;
    setLoading(true);
    setSolvedMessage(null);
    try {
      const res = await fetch('/api/scaffold/hints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ problem: customProblem.trim(), subject: selectedSubject || 'Mathematics' }),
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
    <div className="bg-white rounded-3xl border-2 border-stone-200 shadow-xs p-6 sm:p-8 mb-8">
      {/* Title Header */}
      <div className="text-center max-w-2xl mx-auto mb-6">
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#DCFCE7] border border-[#86EFAC] text-[#166534] text-xs font-heading font-extrabold uppercase tracking-wider mb-2">
          <Sparkles className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
          Help That Builds Confidence
        </span>
        <h2 className="text-2xl sm:text-3xl font-heading font-black text-[#1F2937] tracking-tight">
          3-Layer Hint System
        </h2>
        <p className="text-xs sm:text-sm text-[#4B5563] mt-1 font-medium">
          Get the right level of help, when you need it. From a gentle nudge to a full walkthrough—you&apos;re in control.
        </p>

        {/* Course Pills Row */}
        <div className="flex items-center justify-center gap-1.5 flex-wrap mt-4">
          {CORE_COURSES.map((subj) => {
            const isSelected = subj === (selectedSubject || scaffold.subject);
            return (
              <button
                key={subj}
                type="button"
                onClick={() => onSelectSubject?.(subj)}
                className={`px-3 py-1.5 rounded-xl text-xs font-heading font-bold transition-all border cursor-pointer ${
                  isSelected
                    ? 'bg-[#15803D] text-white border-[#14532D] shadow-xs'
                    : 'bg-stone-50 hover:bg-stone-100 text-[#4B5563] border-stone-200'
                }`}
              >
                {subj}
              </button>
            );
          })}
        </div>
      </div>

      {/* Problem Input & Generator */}
      <div className="max-w-xl mx-auto mb-8 flex gap-2.5">
        <input
          type="text"
          value={customProblem}
          onChange={(e) => setCustomProblem(e.target.value)}
          placeholder={`Try another ${selectedSubject} problem or concept...`}
          className="flex-1 min-h-[44px] bg-stone-50 border-2 border-stone-300 rounded-xl px-4 py-2 text-sm text-[#1F2937] font-medium placeholder:text-stone-400 focus:outline-none focus:border-[#2563EB] focus:ring-4 focus:ring-blue-100"
        />
        <Button
          variant="primary"
          onClick={handleGenerateCustom}
          disabled={loading || !customProblem.trim()}
          size="md"
        >
          {loading ? 'Scaffolding...' : 'Generate Hints'}
        </Button>
      </div>

      {/* 3 Hint Cards Vertical Stack */}
      <div className="space-y-4 mb-6">
        {/* Layer 1: Nudge */}
        <div
          onClick={() => setActiveLayer(1)}
          className={`cursor-pointer rounded-2xl border-2 transition-all p-5 relative overflow-hidden border-l-[6px] ${
            activeLayer === 1
              ? 'border-l-[#2563EB] border-[#93C5FD] bg-[#EFF6FF] ring-2 ring-blue-200'
              : 'border-l-[#93C5FD] border-stone-200 bg-white hover:bg-stone-50'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-[#DBEAFE] text-[#1E40AF] flex items-center justify-center font-heading font-black text-xs">
                1
              </span>
              <span className="text-sm font-heading font-black text-[#1E40AF] flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-[#2563EB]" aria-hidden="true" /> Nudge
              </span>
            </div>
            <span className="text-xs text-[#4B5563] font-medium">{scaffold.layer1_nudge.title}</span>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl p-3 mb-2.5">
            <span className="text-[10px] uppercase font-heading font-bold text-[#6B7280] block mb-0.5">Example</span>
            <p className="text-xs font-semibold text-[#1F2937]">{scaffold.problem}</p>
          </div>

          <div className="bg-[#DBEAFE]/70 border border-[#93C5FD] rounded-xl p-3 mb-2.5">
            <span className="text-[10px] uppercase font-heading font-black text-[#1E40AF] block mb-0.5">💡 Your Nudge</span>
            <p className="text-xs text-[#1E40AF] font-medium leading-relaxed">
              {scaffold.layer1_nudge.hint}
            </p>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#166534]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
            <span>{scaffold.layer1_nudge.tag}</span>
          </div>
        </div>

        {/* Layer 2: Guided Hint */}
        <div
          onClick={() => setActiveLayer(2)}
          className={`cursor-pointer rounded-2xl border-2 transition-all p-5 relative overflow-hidden border-l-[6px] ${
            activeLayer === 2
              ? 'border-l-[#1D4ED8] border-[#93C5FD] bg-[#EFF6FF] ring-2 ring-blue-200'
              : 'border-l-[#60A5FA] border-stone-200 bg-white hover:bg-stone-50'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-[#DBEAFE] text-[#1E40AF] flex items-center justify-center font-heading font-black text-xs">
                2
              </span>
              <span className="text-sm font-heading font-black text-[#1E40AF] flex items-center gap-1.5">
                <Footprints className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" /> Guided Hint
              </span>
            </div>
            <span className="text-xs text-[#4B5563] font-medium">{scaffold.layer2_guided.title}</span>
          </div>

          <div className="bg-white border border-stone-200 rounded-xl p-3 mb-2.5">
            <span className="text-[10px] uppercase font-heading font-bold text-[#6B7280] block mb-0.5">Example</span>
            <p className="text-xs font-semibold text-[#1F2937]">{scaffold.problem}</p>
          </div>

          <div className="bg-[#DBEAFE]/70 border border-[#93C5FD] rounded-xl p-3 mb-2.5">
            <span className="text-[10px] uppercase font-heading font-black text-[#1E40AF] block mb-0.5">🪜 Guided Step</span>
            <p className="text-xs text-[#1E40AF] font-mono font-medium leading-relaxed">
              {scaffold.layer2_guided.hint}
            </p>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#166534]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
            <span>{scaffold.layer2_guided.tag}</span>
          </div>
        </div>

        {/* Layer 3: Full Solution (Outlined Card) */}
        <div
          onClick={() => setActiveLayer(3)}
          className={`cursor-pointer rounded-2xl border-2 transition-all p-5 relative overflow-hidden border-l-[6px] ${
            activeLayer === 3
              ? 'border-l-[#1E40AF] border-[#2563EB] bg-white ring-2 ring-blue-200'
              : 'border-l-[#3B82F6] border-stone-200 bg-white hover:bg-stone-50'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-[#EDE9FE] text-[#5B21B6] flex items-center justify-center font-heading font-black text-xs">
                3
              </span>
              <span className="text-sm font-heading font-black text-[#5B21B6] flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#7C3AED]" aria-hidden="true" /> Full Solution
              </span>
            </div>
            <span className="text-xs text-[#4B5563] font-medium">{scaffold.layer3_solution.title}</span>
          </div>

          <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 mb-2.5">
            <span className="text-[10px] uppercase font-heading font-bold text-[#6B7280] block mb-0.5">Example</span>
            <p className="text-xs font-semibold text-[#1F2937]">{scaffold.problem}</p>
          </div>

          <div className="bg-stone-50 border border-stone-300 rounded-xl p-3.5 mb-2.5">
            <span className="text-[10px] uppercase font-heading font-black text-[#1F2937] block mb-0.5">📖 Full Solution</span>
            <pre className="text-xs font-mono font-medium text-[#1F2937] whitespace-pre-wrap leading-relaxed">
              {scaffold.layer3_solution.hint}
            </pre>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#166534]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
            <span>{scaffold.layer3_solution.tag}</span>
          </div>
        </div>
      </div>

      {/* Sticky Action Bar (You're in control) */}
      <div className="sticky bottom-4 z-20 bg-white/95 backdrop-blur-md border-2 border-stone-200 rounded-2xl p-4 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
          <span className="text-xs font-heading font-bold text-[#1F2937]">
            You&apos;re in control: Choose the hint level that&apos;s right for you.
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          <Button
            variant={activeLayer === 1 ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setActiveLayer(1)}
          >
            <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
            Try it yourself (Nudge)
          </Button>

          <Button
            variant={activeLayer === 2 ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setActiveLayer(2)}
          >
            <Footprints className="w-3.5 h-3.5" aria-hidden="true" />
            Learn step-by-step
          </Button>

          <Button
            variant={activeLayer === 3 ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setActiveLayer(3)}
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            Full solution
          </Button>

          <Button
            variant="reward"
            size="sm"
            onClick={handleSolved}
            className="sm:ml-2"
          >
            I Solved It! ✓
          </Button>
        </div>
      </div>

      {solvedMessage && (
        <div className="mt-4 p-4 rounded-xl bg-[#FEF3C7] border-2 border-[#FDE68A] text-[#92400E] text-xs font-heading font-black flex items-center gap-2">
          <Award className="w-5 h-5 text-[#D97706] shrink-0" aria-hidden="true" />
          <span>{solvedMessage}</span>
        </div>
      )}
    </div>
  );
}
