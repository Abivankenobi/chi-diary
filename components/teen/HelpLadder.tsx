'use client';

import React, { useState, useEffect } from 'react';
import { Lightbulb, Footprints, BookOpen, CheckCircle2, ChevronDown, ChevronUp, AlertCircle, Sparkles } from 'lucide-react';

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

interface HelpLadderProps {
  subject: string;
  problem: string;
  onHintRevealed?: (tier: 1 | 2 | 3) => void;
  className?: string;
}

export default function HelpLadder({
  subject,
  problem,
  onHintRevealed,
  className = '',
}: HelpLadderProps) {
  const [activeTier, setActiveTier] = useState<1 | 2 | 3>(1);
  const [maxRevealedTier, setMaxRevealedTier] = useState<1 | 2 | 3>(1);
  const [confirmWalkthrough, setConfirmWalkthrough] = useState(false);
  const [loading, setLoading] = useState(false);

  const [scaffold, setScaffold] = useState<ScaffoldData | null>(null);

  useEffect(() => {
    setLoading(true);
    setConfirmWalkthrough(false);
    fetch('/api/scaffold/hints', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ problem: problem || '', subject: subject || 'Mathematics' }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.scaffold) {
          setScaffold(data.scaffold);
          setActiveTier(1);
          setMaxRevealedTier(1);
          onHintRevealed?.(1);
        }
      })
      .catch((err) => console.error('Failed to load scaffold:', err))
      .finally(() => setLoading(false));
  }, [subject, problem]);

  const handleSelectTier = (tier: 1 | 2 | 3) => {
    if (tier === 3 && maxRevealedTier < 3 && !confirmWalkthrough) {
      setConfirmWalkthrough(true);
      return;
    }

    setActiveTier(tier);
    if (tier > maxRevealedTier) {
      setMaxRevealedTier(tier);
      onHintRevealed?.(tier);
      // Track telemetry
      fetch('/api/scaffold/track-step', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problem: scaffold?.problem || problem,
          revealedLayer: tier,
          solvedSuccessfully: false,
        }),
      }).catch(() => {});
    }
  };

  const handleConfirmWalkthrough = () => {
    setConfirmWalkthrough(false);
    setActiveTier(3);
    setMaxRevealedTier(3);
    onHintRevealed?.(3);
    fetch('/api/scaffold/track-step', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        problem: scaffold?.problem || problem,
        revealedLayer: 3,
        solvedSuccessfully: false,
      }),
    }).catch(() => {});
  };

  if (loading || !scaffold) {
    return (
      <div className={`p-4 space-y-3 animate-pulse ${className}`}>
        <div className="h-4 bg-stone-200 rounded w-1/2" />
        <div className="h-24 bg-stone-100 rounded-2xl" />
        <div className="h-20 bg-stone-100 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex items-center justify-between pb-1 border-b border-stone-100">
        <span className="text-xs font-heading font-black uppercase tracking-wider text-[#1F2937] flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" />
          Help Ladder
        </span>
        <span className="text-[10px] font-heading font-extrabold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
          Tier {activeTier} of 3
        </span>
      </div>

      {/* Tier 1: Nudge */}
      <div
        onClick={() => handleSelectTier(1)}
        className={`rounded-2xl border-2 transition-all p-3.5 cursor-pointer border-l-4 ${
          activeTier === 1
            ? 'border-l-[#2563EB] border-[#93C5FD] bg-[#EFF6FF]'
            : 'border-l-stone-300 border-stone-200 bg-white hover:bg-stone-50'
        }`}
      >
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5">
            <span className="w-6 h-6 rounded-lg bg-[#DBEAFE] text-[#1E40AF] flex items-center justify-center font-heading font-black text-xs">
              1
            </span>
            <span className="text-xs font-heading font-black text-[#1E40AF] flex items-center gap-1">
              <Lightbulb className="w-3.5 h-3.5 text-[#2563EB]" /> Nudge
            </span>
          </div>
          <span className="text-[10px] text-[#4B5563] font-medium">Gentle push</span>
        </div>

        {activeTier === 1 && (
          <div className="space-y-2 pt-1 animate-in fade-in duration-200">
            <div className="bg-white border border-[#93C5FD] rounded-xl p-2.5 text-xs text-[#1E40AF] font-medium leading-relaxed">
              💡 {scaffold.layer1_nudge.hint}
            </div>
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[#166534]">
              <CheckCircle2 className="w-3 h-3 text-[#15803D]" />
              <span>{scaffold.layer1_nudge.tag}</span>
            </div>
          </div>
        )}
      </div>

      {/* Tier 2: Guided Step */}
      <div
        onClick={() => handleSelectTier(2)}
        className={`rounded-2xl border-2 transition-all p-3.5 cursor-pointer border-l-4 ${
          activeTier === 2
            ? 'border-l-[#1D4ED8] border-[#93C5FD] bg-[#EFF6FF]'
            : 'border-l-stone-300 border-stone-200 bg-white hover:bg-stone-50'
        }`}
      >
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5">
            <span className="w-6 h-6 rounded-lg bg-[#DBEAFE] text-[#1E40AF] flex items-center justify-center font-heading font-black text-xs">
              2
            </span>
            <span className="text-xs font-heading font-black text-[#1E40AF] flex items-center gap-1">
              <Footprints className="w-3.5 h-3.5 text-[#1D4ED8]" /> Guided Step
            </span>
          </div>
          <span className="text-[10px] text-[#4B5563] font-medium">Next move</span>
        </div>

        {activeTier === 2 && (
          <div className="space-y-2 pt-1 animate-in fade-in duration-200">
            <div className="bg-white border border-[#93C5FD] rounded-xl p-2.5 text-xs text-[#1E40AF] font-medium leading-relaxed">
              👣 {scaffold.layer2_guided.hint}
            </div>
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[#166534]">
              <CheckCircle2 className="w-3 h-3 text-[#15803D]" />
              <span>{scaffold.layer2_guided.tag}</span>
            </div>
          </div>
        )}
      </div>

      {/* Tier 3: Complete Walkthrough */}
      <div
        onClick={() => handleSelectTier(3)}
        className={`rounded-2xl border-2 transition-all p-3.5 cursor-pointer border-l-4 ${
          activeTier === 3
            ? 'border-l-[#15803D] border-[#86EFAC] bg-[#DCFCE7]'
            : 'border-l-stone-300 border-stone-200 bg-white hover:bg-stone-50'
        }`}
      >
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5">
            <span className="w-6 h-6 rounded-lg bg-[#DCFCE7] text-[#166534] flex items-center justify-center font-heading font-black text-xs">
              3
            </span>
            <span className="text-xs font-heading font-black text-[#166534] flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5 text-[#15803D]" /> Full Walkthrough
            </span>
          </div>
          <span className="text-[10px] text-[#4B5563] font-medium">Full solution</span>
        </div>

        {/* Confirmation Modal/Card before revealing full walkthrough */}
        {confirmWalkthrough && (
          <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 my-2 text-xs space-y-2 animate-in zoom-in-95 duration-150">
            <div className="flex items-start gap-1.5 text-amber-900 font-medium">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>Reveal complete solution? Trying Tier 1 or 2 first builds more independent recall.</span>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfirmWalkthrough(false);
                }}
                className="px-2.5 py-1 rounded-lg text-[11px] font-heading font-bold bg-white border border-stone-200 text-[#4B5563]"
              >
                Keep trying
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleConfirmWalkthrough();
                }}
                className="px-2.5 py-1 rounded-lg text-[11px] font-heading font-black bg-amber-600 text-white shadow-2xs hover:bg-amber-700"
              >
                Yes, reveal
              </button>
            </div>
          </div>
        )}

        {activeTier === 3 && !confirmWalkthrough && (
          <div className="space-y-2 pt-1 animate-in fade-in duration-200">
            <div className="bg-white border border-[#86EFAC] rounded-xl p-2.5 text-xs text-[#166534] font-medium leading-relaxed whitespace-pre-line font-mono">
              {scaffold.layer3_solution.hint}
            </div>
            <div className="flex items-center gap-1 text-[11px] font-semibold text-[#166534]">
              <CheckCircle2 className="w-3 h-3 text-[#15803D]" />
              <span>{scaffold.layer3_solution.tag}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
