'use client';

import React, { useState } from 'react';
import { Lightbulb, Compass, Search, ChevronDown, ChevronUp, AlertCircle, Sparkles } from 'lucide-react';
import MarkdownMath from '@/components/shared/MarkdownMath';

export interface QuizHints {
  layer1: string;
  layer2: string;
  layer3: string;
}

interface QuizHintLadderProps {
  hints?: QuizHints | null;
  attemptsCount: number;
  isCorrect?: boolean;
}

export default function QuizHintLadder({
  hints,
  attemptsCount,
  isCorrect = false,
}: QuizHintLadderProps) {
  // Track which levels have been revealed/expanded
  const [revealedLevels, setRevealedLevels] = useState<{ [key in 1 | 2 | 3]?: boolean }>({});
  // Track attempt count at the moment a level was revealed, to ensure at least 1 attempt happens before the next unlocks
  const [attemptAtReveal, setAttemptAtReveal] = useState<{ [key in 1 | 2 | 3]?: number }>({});

  if (!hints || (!hints.layer1 && !hints.layer2 && !hints.layer3)) {
    return null;
  }

  const handleToggleLevel = (level: 1 | 2 | 3) => {
    setRevealedLevels((prev) => {
      const isOpening = !prev[level];
      if (isOpening && attemptAtReveal[level] === undefined) {
        setAttemptAtReveal((prevAttempts) => ({
          ...prevAttempts,
          [level]: attemptsCount,
        }));
      }
      return { ...prev, [level]: isOpening };
    });
  };

  const isLevel1Revealed = Boolean(revealedLevels[1]);
  const isLevel2Revealed = Boolean(revealedLevels[2]);
  const isLevel3Revealed = Boolean(revealedLevels[3]);

  // Level 2 button is visible ONLY IF:
  // 1. Level 1 has been revealed
  // 2. The student has made at least one attempt since viewing Level 1
  // 3. The question has not already been answered correctly
  const hasAttemptedSinceL1 =
    isLevel1Revealed &&
    attemptAtReveal[1] !== undefined &&
    attemptsCount > attemptAtReveal[1];
  const canShowLevel2Button = !isCorrect && hasAttemptedSinceL1;

  // Level 3 button is visible ONLY IF:
  // 1. Level 2 has been revealed
  // 2. The student has made at least one attempt since viewing Level 2
  // 3. The question has not already been answered correctly
  const hasAttemptedSinceL2 =
    isLevel2Revealed &&
    attemptAtReveal[2] !== undefined &&
    attemptsCount > attemptAtReveal[2];
  const canShowLevel3Button = !isCorrect && hasAttemptedSinceL2;

  return (
    <div className="w-full space-y-3 pt-1 pb-2">
      {/* ---------------- LEVEL 1 HINT ---------------- */}
      <div className="rounded-2xl border-2 border-amber-200 bg-amber-50/60 overflow-hidden transition-all shadow-2xs">
        <button
          type="button"
          onClick={() => handleToggleLevel(1)}
          className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-amber-100/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs shrink-0">
              <Lightbulb className="w-4 h-4" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-heading font-black text-amber-900 uppercase tracking-wide">
                  Hint Level 1: Conceptual Nudge
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-200/70 text-amber-900 font-bold">
                  Available
                </span>
              </div>
              <p className="text-[11px] text-amber-800/80 font-medium leading-tight">
                A subtle push to jumpstart your intuition
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1 text-amber-900">
            <span className="text-xs font-heading font-bold">
              {isLevel1Revealed ? 'Hide' : 'Reveal'}
            </span>
            {isLevel1Revealed ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </div>
        </button>

        {isLevel1Revealed && (
          <div className="px-4 py-3 bg-white/80 border-t border-amber-200/80 space-y-2">
            <div className="text-xs sm:text-sm text-[#1F2937] leading-relaxed font-medium">
              <MarkdownMath content={hints.layer1} variant="assistant" />
            </div>
            {!isCorrect && attemptsCount === (attemptAtReveal[1] || 0) && (
              <div className="flex items-center gap-1.5 text-[11px] font-heading font-bold text-amber-800 bg-amber-100/70 px-3 py-1.5 rounded-xl border border-amber-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>
                  Now attempt one of the 4 options below! If incorrect, Hint Level 2 will unlock.
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ---------------- LEVEL 2 HINT ---------------- */}
      {canShowLevel2Button && (
        <div className="rounded-2xl border-2 border-blue-200 bg-blue-50/60 overflow-hidden transition-all shadow-2xs animate-in fade-in slide-in-from-top-1 duration-200">
          <button
            type="button"
            onClick={() => handleToggleLevel(2)}
            className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-blue-100/50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-xl bg-[#2563EB] text-white flex items-center justify-center shadow-xs shrink-0">
                <Compass className="w-4 h-4" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-heading font-black text-blue-900 uppercase tracking-wide">
                    Hint Level 2: Guided Strategy
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-200/70 text-blue-900 font-bold">
                    Unlocked
                  </span>
                </div>
                <p className="text-[11px] text-blue-800/80 font-medium leading-tight">
                  A concrete step or elimination tip to narrow down the choices
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 text-blue-900">
              <span className="text-xs font-heading font-bold">
                {isLevel2Revealed ? 'Hide' : 'Reveal'}
              </span>
              {isLevel2Revealed ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </div>
          </button>

          {isLevel2Revealed && (
            <div className="px-4 py-3 bg-white/80 border-t border-blue-200/80 space-y-2">
              <div className="text-xs sm:text-sm text-[#1F2937] leading-relaxed font-medium">
                <MarkdownMath content={hints.layer2} variant="assistant" />
              </div>
              {!isCorrect && attemptsCount === (attemptAtReveal[2] || 0) && (
                <div className="flex items-center gap-1.5 text-[11px] font-heading font-bold text-blue-800 bg-blue-100/70 px-3 py-1.5 rounded-xl border border-blue-200">
                  <AlertCircle className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>
                    Try another option below! If incorrect again, the final Hint Level 3 will unlock.
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ---------------- LEVEL 3 HINT ---------------- */}
      {canShowLevel3Button && (
        <div className="rounded-2xl border-2 border-purple-200 bg-purple-50/60 overflow-hidden transition-all shadow-2xs animate-in fade-in slide-in-from-top-1 duration-200">
          <button
            type="button"
            onClick={() => handleToggleLevel(3)}
            className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-purple-100/50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-xl bg-[#7C3AED] text-white flex items-center justify-center shadow-xs shrink-0">
                <Search className="w-4 h-4" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-heading font-black text-purple-900 uppercase tracking-wide">
                    Hint Level 3: Deep Walkthrough
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-200/70 text-purple-900 font-bold">
                    Unlocked
                  </span>
                </div>
                <p className="text-[11px] text-purple-800/80 font-medium leading-tight">
                  Detailed conceptual reasoning connecting the source directly to the answer
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 text-purple-900">
              <span className="text-xs font-heading font-bold">
                {isLevel3Revealed ? 'Hide' : 'Reveal'}
              </span>
              {isLevel3Revealed ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </div>
          </button>

          {isLevel3Revealed && (
            <div className="px-4 py-3 bg-white/80 border-t border-purple-200/80 space-y-2">
              <div className="text-xs sm:text-sm text-[#1F2937] leading-relaxed font-medium">
                <MarkdownMath content={hints.layer3} variant="assistant" />
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-heading font-bold text-purple-800 bg-purple-100/70 px-3 py-1.5 rounded-xl border border-purple-200">
                <Sparkles className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                <span>
                  Synthesize this walkthrough with your source reference to select the correct choice!
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
