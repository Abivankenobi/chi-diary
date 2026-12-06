'use client';

import React, { useState, useEffect } from 'react';
import { Target, ArrowRight } from 'lucide-react';

export interface SubjectProgressItem {
  subject: string;
  color: string;
  totalChapters: number;
  masteredChapters: number;
  progressPercent: number;
  activeChapterName: string;
  activeChapterOrder: number;
  averageAccuracy: number;
  subjectXp?: number;
  subjectLevel?: number;
  subjectLevelTitle?: string;
  subjectBaseXp?: number;
  subjectTargetXp?: number;
  subjectProgressPercent?: number;
}

interface SubjectProgressMatrixProps {
  subjectBreakdown?: SubjectProgressItem[];
  onNavigateToSubjectPractice?: (subjectName: string) => void;
}

const COLOR_MAP: Record<string, {
  border: string;
  badgeBg: string;
  badgeText: string;
  barBg: string;
  btnBg: string;
  btnHover: string;
  btnBorder: string;
  iconBg: string;
}> = {
  emerald: {
    border: 'border-[#86EFAC]',
    badgeBg: 'bg-[#DCFCE7]',
    badgeText: 'text-[#166534]',
    barBg: 'bg-[#22C55E]',
    btnBg: 'bg-[#15803D]',
    btnHover: 'hover:bg-[#166534]',
    btnBorder: 'border-[#14532D]',
    iconBg: 'bg-[#DCFCE7] text-[#166534]',
  },
  blue: {
    border: 'border-[#93C5FD]',
    badgeBg: 'bg-[#DBEAFE]',
    badgeText: 'text-[#1E40AF]',
    barBg: 'bg-[#3B82F6]',
    btnBg: 'bg-[#2563EB]',
    btnHover: 'hover:bg-[#1D4ED8]',
    btnBorder: 'border-[#1E40AF]',
    iconBg: 'bg-[#DBEAFE] text-[#1E40AF]',
  },
  amber: {
    border: 'border-[#FDE68A]',
    badgeBg: 'bg-[#FEF3C7]',
    badgeText: 'text-[#92400E]',
    barBg: 'bg-[#F59E0B]',
    btnBg: 'bg-[#D97706]',
    btnHover: 'hover:bg-[#B45309]',
    btnBorder: 'border-[#92400E]',
    iconBg: 'bg-[#FEF3C7] text-[#92400E]',
  },
  purple: {
    border: 'border-[#DDD6FE]',
    badgeBg: 'bg-[#F3E8FF]',
    badgeText: 'text-[#6B21A8]',
    barBg: 'bg-[#A855F7]',
    btnBg: 'bg-[#7C3AED]',
    btnHover: 'hover:bg-[#6D28D9]',
    btnBorder: 'border-[#5B21B6]',
    iconBg: 'bg-[#F3E8FF] text-[#6B21A8]',
  },
  teal: {
    border: 'border-[#99F6E4]',
    badgeBg: 'bg-[#CCFBF1]',
    badgeText: 'text-[#115E59]',
    barBg: 'bg-[#14B8A6]',
    btnBg: 'bg-[#0D9488]',
    btnHover: 'hover:bg-[#0F766E]',
    btnBorder: 'border-[#115E59]',
    iconBg: 'bg-[#CCFBF1] text-[#115E59]',
  },
  indigo: {
    border: 'border-[#C7D2FE]',
    badgeBg: 'bg-[#E0E7FF]',
    badgeText: 'text-[#3730A3]',
    barBg: 'bg-[#6366F1]',
    btnBg: 'bg-[#4F46E5]',
    btnHover: 'hover:bg-[#4338CA]',
    btnBorder: 'border-[#3730A3]',
    iconBg: 'bg-[#E0E7FF] text-[#3730A3]',
  },
  rose: {
    border: 'border-[#FECDD3]',
    badgeBg: 'bg-[#FFE4E6]',
    badgeText: 'text-[#9F1239]',
    barBg: 'bg-[#F43F5E]',
    btnBg: 'bg-[#E11D48]',
    btnHover: 'hover:bg-[#BE123C]',
    btnBorder: 'border-[#9F1239]',
    iconBg: 'bg-[#FFE4E6] text-[#9F1239]',
  },
  cyan: {
    border: 'border-[#A5F3FC]',
    badgeBg: 'bg-[#CFFAFE]',
    badgeText: 'text-[#155E75]',
    barBg: 'bg-[#06B6D4]',
    btnBg: 'bg-[#0891B2]',
    btnHover: 'hover:bg-[#0E7490]',
    btnBorder: 'border-[#155E75]',
    iconBg: 'bg-[#CFFAFE] text-[#155E75]',
  },
};

const SUBJECT_ICONS: Record<string, string> = {
  'Mathematics': '📐',
  'Science & Physics': '⚡',
  'History & Social Studies': '🏛️',
  'English Literature': '📖',
  'Biology & Life Sciences': '🧬',
  'Computer Science': '💻',
};

export default function SubjectProgressMatrix({
  subjectBreakdown: initialBreakdown,
  onNavigateToSubjectPractice,
}: SubjectProgressMatrixProps) {
  const [breakdown, setBreakdown] = useState<SubjectProgressItem[]>(initialBreakdown || []);
  const [loading, setLoading] = useState<boolean>(!initialBreakdown || initialBreakdown.length === 0);

  useEffect(() => {
    if (initialBreakdown && initialBreakdown.length > 0) {
      setBreakdown(initialBreakdown);
      setLoading(false);
      return;
    }

    fetch('/api/gamification/profile')
      .then((res) => res.json())
      .then((data) => {
        if (data.profile?.subjectBreakdown) {
          setBreakdown(data.profile.subjectBreakdown);
        }
      })
      .catch((err) => console.error('Failed to load subject progress matrix:', err))
      .finally(() => setLoading(false));
  }, [initialBreakdown]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="bg-white rounded-3xl border-2 border-stone-200 p-6 h-48" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-lg sm:text-xl font-heading font-black text-[#1F2937] flex items-center gap-2">
            <Target className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
            Subject Mastery Matrix
          </h3>
          <p className="text-xs text-[#4B5563]">
            Curriculum progression and demonstrated accuracy calculated per individual course.
          </p>
        </div>
        <span className="text-xs font-heading font-extrabold px-3 py-1 bg-stone-100 text-[#4B5563] rounded-full self-start sm:self-auto border border-stone-200">
          {breakdown.length} {breakdown.length === 1 ? 'Course' : 'Courses'}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {breakdown.map((item) => {
          const colors = COLOR_MAP[item.color] || COLOR_MAP.emerald;
          const icon = SUBJECT_ICONS[item.subject] || '📚';

          return (
            <div
              key={item.subject}
              className={`bg-white rounded-3xl border-2 ${colors.border} p-5 flex flex-col justify-between shadow-xs hover:shadow-md transition-all group`}
            >
              <div>
                {/* Subject Header */}
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-2xl shrink-0">{icon}</span>
                    <h4 className="font-heading font-black text-sm text-[#1F2937] truncate">
                      {item.subject}
                    </h4>
                  </div>
                  <span
                    className={`text-xs font-heading font-black px-2.5 py-0.5 rounded-full shrink-0 ${colors.badgeBg} ${colors.badgeText} tabular-nums`}
                  >
                    {item.progressPercent}%
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-stone-100 rounded-full h-2.5 overflow-hidden mb-3 border border-stone-200/60">
                  <div
                    className={`${colors.barBg} h-full rounded-full transition-all duration-500`}
                    style={{ width: `${item.progressPercent}%` }}
                  />
                </div>

                {/* Stats Row */}
                <div className="space-y-1.5 text-xs text-[#4B5563] mb-4">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#4B5563]">Subject XP:</span>
                    <span className="font-heading font-extrabold text-[#15803D] tabular-nums">
                      {item.subjectXp ?? 0} XP &middot; Lv.{item.subjectLevel ?? 1}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#4B5563]">Mastered Chapters:</span>
                    <span className="font-heading font-extrabold text-[#1F2937] tabular-nums">
                      {item.masteredChapters} of {item.totalChapters}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#4B5563]">Avg. Accuracy:</span>
                    <span className="font-heading font-extrabold text-[#15803D] tabular-nums">
                      {item.averageAccuracy}%
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2 pt-1 border-t border-stone-100">
                    <span className="font-medium text-[#4B5563] shrink-0">Current:</span>
                    <span className="font-heading font-bold text-[#1F2937] truncate text-right">
                      Ch {item.activeChapterOrder}: {item.activeChapterName}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              {onNavigateToSubjectPractice && (
                <button
                  type="button"
                  onClick={() => onNavigateToSubjectPractice(item.subject)}
                  className={`w-full py-2.5 px-4 rounded-xl text-xs font-heading font-black text-white ${colors.btnBg} ${colors.btnHover} border-b-2 ${colors.btnBorder} shadow-xs transition-all flex items-center justify-center gap-1.5 active:translate-y-0.5 cursor-pointer`}
                >
                  <span>Practice {item.subject.split(' ')[0]}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
