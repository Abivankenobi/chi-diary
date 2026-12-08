'use client';

import React from 'react';
import { Trophy, Star, Flame, Sparkles, ArrowRight, BookOpen, CheckCircle2, RotateCcw } from 'lucide-react';

interface SessionSummary {
  subject: string;
  chapterName: string;
  totalXp: number;
  stars: number;
  currentStreak: number;
  chapterMastered: boolean;
  accuracyPercent?: number;
  unlockedNextChapter?: string | null;
  durationMinutes: number;
}

interface SessionDoneCardProps {
  summary: SessionSummary;
  onReturnToTree: () => void;
  onViewNotes: () => void;
  onRetryLesson?: () => void;
}

export default function SessionDoneCard({
  summary,
  onReturnToTree,
  onViewNotes,
  onRetryLesson,
}: SessionDoneCardProps) {
  return (
    <div className="bg-white rounded-3xl border-2 border-stone-200 shadow-lg p-6 sm:p-10 max-w-2xl mx-auto text-center space-y-6 animate-in zoom-in-95 duration-300">
      {/* Trophy Badge */}
      <div className="w-20 h-20 rounded-3xl bg-[#DCFCE7] border-4 border-[#86EFAC] text-[#15803D] flex items-center justify-center mx-auto shadow-md">
        <Trophy className="w-10 h-10" />
      </div>

      <div>
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] text-xs font-heading font-black uppercase tracking-wider mb-2">
          <Sparkles className="w-3.5 h-3.5 text-[#D97706]" /> Guided Study Session Complete!
        </span>
        <h2 className="text-2xl sm:text-3xl font-heading font-black text-[#1F2937]">
          Outstanding Focus, Explorer!
        </h2>
        <p className="text-xs sm:text-sm text-[#4B5563] mt-1 max-w-md mx-auto">
          You completed your 4-step guided study loop for <strong className="text-[#1F2937]">{summary.subject} — {summary.chapterName}</strong>.
        </p>
      </div>

      {/* Rewards Grid */}
      <div className="grid grid-cols-3 gap-3 bg-stone-50 border-2 border-stone-200 rounded-2xl p-4">
        {/* XP Earned */}
        <div className="text-center space-y-1">
          <span className="text-[10px] uppercase font-heading font-black tracking-wider text-[#4B5563] block">
            {summary.subject} XP
          </span>
          <div className="text-xl sm:text-2xl font-heading font-black text-[#15803D] tabular-nums">
            +{summary.totalXp}
          </div>
          <span className="text-[10px] text-stone-500 font-medium">Earned</span>
        </div>

        {/* Stars */}
        <div className="text-center space-y-1 border-x border-stone-200">
          <span className="text-[10px] uppercase font-heading font-black tracking-wider text-[#4B5563] block">
            Stars
          </span>
          <div className="text-xl sm:text-2xl font-heading font-black text-[#D97706] tabular-nums flex items-center justify-center gap-1">
            <span>+{summary.stars}</span>
            <Star className="w-4 h-4 fill-[#FBBF24] text-[#D97706]" />
          </div>
          <span className="text-[10px] text-stone-500 font-medium">Rewards</span>
        </div>

        {/* Streak */}
        <div className="text-center space-y-1">
          <span className="text-[10px] uppercase font-heading font-black tracking-wider text-[#4B5563] block">
            Streak
          </span>
          <div className="text-xl sm:text-2xl font-heading font-black text-[#EA580C] tabular-nums flex items-center justify-center gap-1">
            <span>{summary.currentStreak}d</span>
            <Flame className="w-4 h-4 fill-[#EA580C] text-[#EA580C]" />
          </div>
          <span className="text-[10px] text-stone-500 font-medium">Active</span>
        </div>
      </div>

      {/* Chapter Mastery Announcement */}
      {summary.chapterMastered ? (
        <div className="bg-[#DCFCE7] border-2 border-[#86EFAC] rounded-2xl p-4 text-left flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#15803D] text-white flex items-center justify-center shrink-0 mt-0.5">
            <CheckCircle2 className="w-6 h-6 stroke-[3]" />
          </div>
          <div className="space-y-1 min-w-0">
            <span className="text-xs font-heading font-black text-[#166534] uppercase tracking-wider block">
              Chapter Mastery Milestone Achieved!
            </span>
            <p className="text-xs text-[#166534] font-medium leading-relaxed">
              You achieved &ge; 80% demonstrated accuracy on <strong className="font-heading font-bold">{summary.chapterName}</strong>.
              {summary.unlockedNextChapter && (
                <span className="block mt-1 font-heading font-black text-[#15803D]">
                  🚀 Next Chapter Unlocked: {summary.unlockedNextChapter}!
                </span>
              )}
            </p>
          </div>
        </div>
      ) : summary.accuracyPercent !== undefined && (
        <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-4 text-left text-xs text-amber-900">
          <span className="font-heading font-black uppercase tracking-wider block mb-1">
            Chapter Progress: {summary.accuracyPercent}% Accuracy
          </span>
          <p className="font-medium leading-relaxed">
            Reach &ge; 80% quiz accuracy on <strong className="font-bold">{summary.chapterName}</strong> to master this chapter and unlock the next one.
          </p>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        {!summary.chapterMastered && onRetryLesson && (
          <button
            type="button"
            onClick={onRetryLesson}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl text-xs sm:text-sm font-heading font-black text-white bg-[#15803D] hover:bg-[#166534] border-b-4 border-[#14532D] shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:translate-y-0.5"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Continue Studying &amp; Retry</span>
          </button>
        )}

        <button
          type="button"
          onClick={onReturnToTree}
          className={`w-full sm:w-auto px-6 py-3 rounded-2xl text-xs sm:text-sm font-heading font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
            !summary.chapterMastered && onRetryLesson
              ? 'text-[#1F2937] bg-stone-100 hover:bg-stone-200 border-2 border-stone-200 shadow-2xs'
              : 'text-white bg-[#15803D] hover:bg-[#166534] border-b-4 border-[#14532D] shadow-md active:translate-y-0.5'
          }`}
        >
          <span>Return to Learning Tree</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onViewNotes}
          className="w-full sm:w-auto px-5 py-3 rounded-2xl text-xs sm:text-sm font-heading font-black text-[#1F2937] bg-stone-100 hover:bg-stone-200 border-2 border-stone-200 shadow-2xs transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <BookOpen className="w-4 h-4 text-stone-500" />
          <span>View in My Notes</span>
        </button>
      </div>
    </div>
  );
}
