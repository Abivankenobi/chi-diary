'use client';

import React, { useState } from 'react';
import { Lightbulb, Sparkles, CheckCircle2, ArrowRight, RefreshCw, BookOpen } from 'lucide-react';

interface PracticeStepProps {
  subject: string;
  chapterName: string;
  problem: string;
  onChangeProblem: (newProb: string) => void;
  onOpenHelpLadder: () => void;
  onSolved: () => void;
}

export default function PracticeStep({
  subject,
  chapterName,
  problem,
  onChangeProblem,
  onOpenHelpLadder,
  onSolved,
}: PracticeStepProps) {
  const [customInput, setCustomInput] = useState('');
  const [isSubmittingSolve, setIsSubmittingSolve] = useState(false);
  const [solvedFeedback, setSolvedFeedback] = useState<string | null>(null);

  const handleApplyCustomProblem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customInput.trim()) return;
    onChangeProblem(customInput.trim());
    setCustomInput('');
  };

  const handleSolvedClick = async () => {
    setIsSubmittingSolve(true);
    try {
      const res = await fetch('/api/scaffold/track-step', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problem,
          revealedLayer: 1,
          solvedSuccessfully: true,
        }),
      });
      const data = await res.json();
      if (data.achievementUnlocked) {
        setSolvedFeedback("🏆 Achievement Unlocked: 'Independent Thinker'! +25 XP awarded.");
      } else {
        setSolvedFeedback("Problem solved! +25 XP awarded. Ready for the Source Knowledge Check.");
      }
      setTimeout(() => {
        onSolved();
      }, 900);
    } catch {
      onSolved();
    } finally {
      setIsSubmittingSolve(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border-2 border-stone-200 shadow-xs p-6 sm:p-8 space-y-6">
      {/* Step Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b-2 border-stone-100">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DBEAFE] border border-[#93C5FD] text-[#1E40AF] text-xs font-heading font-black uppercase tracking-wider mb-2">
            <Lightbulb className="w-3.5 h-3.5 text-[#2563EB]" /> Step 2: Active Practice
          </span>
          <h2 className="text-xl sm:text-2xl font-heading font-black text-[#1F2937]">
            Work Through: {chapterName}
          </h2>
          <p className="text-xs sm:text-sm text-[#4B5563] mt-0.5">
            Solve the problem independently. If you get stuck, open the Help Ladder in your companion dock for tiered nudges.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenHelpLadder}
          className="text-xs font-heading font-black text-[#2563EB] bg-[#EFF6FF] hover:bg-[#DBEAFE] border-2 border-[#93C5FD] px-3.5 py-2 rounded-xl flex items-center gap-1.5 self-start sm:self-center transition-all cursor-pointer shadow-2xs"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" />
          <span>Open Help Ladder</span>
        </button>
      </div>

      {/* Main Problem Statement Card */}
      <div className="bg-stone-50 border-2 border-stone-200/90 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-heading font-black uppercase tracking-wider text-[#4B5563]">
            Target Practice Problem
          </span>
          <span className="text-[11px] font-heading font-extrabold px-2.5 py-0.5 rounded-full bg-white border border-stone-200 text-[#1F2937]">
            {subject}
          </span>
        </div>

        <div className="bg-white rounded-xl border-2 border-stone-200 p-5 shadow-2xs">
          <p className="text-base sm:text-lg font-heading font-bold text-[#1F2937] leading-relaxed">
            {problem}
          </p>
        </div>

        {/* Custom Problem Input Box */}
        <form onSubmit={handleApplyCustomProblem} className="flex gap-2 pt-2">
          <input
            type="text"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder="Try a different problem from your homework..."
            className="flex-1 bg-white border-2 border-stone-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-[#1F2937] placeholder:text-stone-400 focus:outline-none focus:border-[#2563EB]"
          />
          <button
            type="submit"
            disabled={!customInput.trim()}
            className="px-4 py-2 rounded-xl text-xs font-heading font-black text-[#1F2937] bg-stone-100 hover:bg-stone-200 border-2 border-stone-200 transition-colors disabled:opacity-40 cursor-pointer"
          >
            Load
          </button>
        </form>
      </div>

      {/* Scaffold Reminder Callout */}
      <div className="bg-[#EFF6FF] border-2 border-[#BFDBFE] rounded-2xl p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-[#2563EB] text-white flex items-center justify-center text-base shrink-0 shadow-2xs">
            💡
          </span>
          <div className="text-xs text-[#1E40AF]">
            <strong className="font-heading font-black block">Need a gentle nudge?</strong>
            Use the Help Ladder in the dock on your right. It provides Tier 1 (Nudge), Tier 2 (Next Step), and Tier 3 (Walkthrough).
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenHelpLadder}
          className="text-xs font-heading font-black text-[#1E40AF] hover:underline shrink-0"
        >
          View Hints &rarr;
        </button>
      </div>

      {/* Solved Feedback Alert */}
      {solvedFeedback && (
        <div className="bg-[#DCFCE7] border-2 border-[#86EFAC] text-[#166534] p-4 rounded-2xl text-xs sm:text-sm font-heading font-black flex items-center gap-2 animate-in fade-in duration-200">
          <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0" />
          <span>{solvedFeedback}</span>
        </div>
      )}

      {/* Bottom Action: I Solved It */}
      <div className="flex items-center justify-end gap-3 pt-3">
        <button
          type="button"
          onClick={handleSolvedClick}
          disabled={isSubmittingSolve}
          className="w-full sm:w-auto px-7 py-3.5 rounded-2xl text-xs sm:text-sm font-heading font-black text-white bg-[#15803D] hover:bg-[#166534] border-b-4 border-[#14532D] shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:translate-y-0.5 disabled:opacity-50"
        >
          <CheckCircle2 className="w-4 h-4 stroke-[3]" />
          <span>{isSubmittingSolve ? 'Verifying...' : 'I Solved It! (+25 XP) — Proceed to Check'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
