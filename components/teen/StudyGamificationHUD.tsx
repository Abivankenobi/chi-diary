'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Star, Flame, Trophy, Zap, Clock, Sparkles } from 'lucide-react';
import Button from '@/components/ui/Button';
import SubjectProgressMatrix, { SubjectProgressItem } from '@/components/teen/SubjectProgressMatrix';

interface GamificationProfile {
  userId: string;
  score: number;
  stars: number;
  currentStreak: number;
  longestStreak: number;
  level: number;
  levelTitle: string;
  levelBaseXp: number;
  levelTargetXp: number;
  levelProgressPercent: number;
  studyHoursActive: boolean;
  studyHoursStatus: string;
  subjectBreakdown?: SubjectProgressItem[];
  studySchedule: {
    enabled: boolean;
    startHour: number;
    startMinute: number;
    endHour: number;
    endMinute: number;
    studyGoalMinutes: number;
    bonusStarMultiplier: number;
    activeNowOverride: boolean;
    parentNote: string;
  };
}

interface RewardToast {
  message: string;
  stars: number;
  score: number;
  streak: number;
  leveledUp?: boolean;
}

interface Props {
  activeView?: 'learn' | 'practice' | 'notebook' | 'companion' | 'progress';
  onNavigateToSubjectPractice?: (subj: string) => void;
}

export default function StudyGamificationHUD({ activeView, onNavigateToSubjectPractice }: Props) {
  const [profile, setProfile] = useState<GamificationProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingBlock, setIsLoggingBlock] = useState(false);
  const [rewardToast, setRewardToast] = useState<RewardToast | null>(null);

  const fetchProfile = useCallback(async () => {
    try {
      const res = await fetch('/api/gamification/profile');
      const data = await res.json();
      if (data.profile) {
        setProfile(data.profile);
      }
    } catch (err) {
      console.error('Failed to load gamification profile:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();

    const handleExternalReward = (e: any) => {
      if (e.detail) {
        setRewardToast({
          message: e.detail.message,
          stars: e.detail.starsEarned,
          score: e.detail.scoreEarned,
          streak: e.detail.currentStreak,
          leveledUp: e.detail.leveledUp,
        });
        fetchProfile();
      }
    };

    window.addEventListener('study-reward-earned', handleExternalReward);
    return () => window.removeEventListener('study-reward-earned', handleExternalReward);
  }, [fetchProfile]);

  const handleLogStudyBlock = async () => {
    setIsLoggingBlock(true);
    try {
      const res = await fetch('/api/gamification/log-study', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType: 'study_focus_block',
          details: 'Completed 25-minute Deep Focus Study Block',
          minutesSpent: 25,
        }),
      });
      const data = await res.json();
      if (data.success && data.reward) {
        setRewardToast({
          message: data.reward.message,
          stars: data.reward.starsEarned,
          score: data.reward.scoreEarned,
          streak: data.reward.currentStreak,
          leveledUp: data.reward.leveledUp,
        });
        window.dispatchEvent(new CustomEvent('study-reward-earned', { detail: data.reward }));
        fetchProfile();
      }
    } catch (err) {
      console.error('Failed to log study session:', err);
    } finally {
      setIsLoggingBlock(false);
    }
  };

  if (isLoading || !profile) {
    return (
      <div className="bg-white rounded-2xl border-2 border-stone-200 p-5 shadow-xs mb-6 animate-pulse">
        <div className="h-6 bg-stone-200 rounded-xl w-1/3 mb-3"></div>
        <div className="h-4 bg-stone-100 rounded-lg w-2/3"></div>
      </div>
    );
  }

  const sched = profile.studySchedule;
  const startStr = `${sched.startHour % 12 || 12}:${sched.startMinute.toString().padStart(2, '0')} ${sched.startHour >= 12 ? 'PM' : 'AM'}`;
  const endStr = `${sched.endHour % 12 || 12}:${sched.endMinute.toString().padStart(2, '0')} ${sched.endHour >= 12 ? 'PM' : 'AM'}`;

  const showBanner = !activeView || activeView === 'learn';
  const showStats = !activeView || activeView === 'progress';

  return (
    <div className="space-y-6 mb-6">
      {/* Celebratory Reward Alert */}
      {rewardToast && (
        <div className="bg-[#FEF3C7] border-2 border-[#FDE68A] p-4 rounded-2xl shadow-md flex items-center justify-between gap-4 animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#FBBF24] border-b-2 border-[#D97706] flex items-center justify-center text-xl shrink-0 shadow-xs">
              ⭐
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-heading font-black text-sm text-[#92400E]">Study Quest Completed!</span>
                {rewardToast.leveledUp && (
                  <span className="bg-[#DCFCE7] text-[#166534] text-xs font-heading font-black px-2.5 py-0.5 rounded-full border border-[#86EFAC]">
                    LEVEL UP! 🏆
                  </span>
                )}
              </div>
              <p className="text-xs text-[#92400E] font-medium mt-0.5">{rewardToast.message}</p>
            </div>
          </div>
          <button
            onClick={() => setRewardToast(null)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#92400E] hover:bg-[#FDE68A] font-bold text-xs transition-colors"
            aria-label="Dismiss notification"
          >
            ✕
          </button>
        </div>
      )}

      {/* Mandated Study Hours Banner (Learn View Hero Banner) */}
      {showBanner && (
        <div
          className={`rounded-2xl border-2 p-5 sm:p-6 transition-all ${
            profile.studyHoursActive
              ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#166534]'
              : 'bg-white border-stone-200 text-[#1F2937]'
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2">
                {profile.studyHoursActive ? (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-[#15803D] animate-ping"></span>
                    <span className="text-xs font-heading font-black uppercase tracking-wider text-[#15803D] flex items-center gap-1.5">
                      <Zap className="w-4 h-4 fill-[#22C55E] text-[#15803D]" aria-hidden="true" />
                      Mandated Study Hours Active ({sched.bonusStarMultiplier}x Stars Active)
                    </span>
                  </>
                ) : (
                  <span className="text-xs font-heading font-bold uppercase tracking-wider text-[#4B5563] flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-[#4B5563]" aria-hidden="true" />
                    Off-Hours Mode
                  </span>
                )}
              </div>

              <h3 className="font-heading font-black text-lg sm:text-xl text-[#1F2937]">
                {profile.studyHoursActive
                  ? 'Mandated Study Focus Window in Progress'
                  : `Next Mandated Study Window: ${startStr} – ${endStr}`}
              </h3>

              <p
                className={`text-xs sm:text-sm leading-relaxed ${
                  profile.studyHoursActive ? 'text-[#166534] font-medium' : 'text-[#4B5563]'
                }`}
              >
                &ldquo;{sched.parentNote}&rdquo;
              </p>
            </div>

            {/* Focus Action Button */}
            <div className="shrink-0">
              <Button
                variant={profile.studyHoursActive ? 'reward' : 'primary'}
                size="md"
                onClick={handleLogStudyBlock}
                disabled={isLoggingBlock}
                className="w-full sm:w-auto shadow-sm"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                {isLoggingBlock
                  ? 'Logging Study Session...'
                  : profile.studyHoursActive
                  ? `Claim Focus Study Block (+${sched.bonusStarMultiplier * 2} ⭐ & +60 XP)`
                  : 'Log Study Focus Block (+2 ⭐ & +30 XP)'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Three Stat Cards (Progress View) */}
      {showStats && (
        <>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Daily Study Streak */}
          <div className="bg-[#FFEDD5] border-2 border-[#FDBA74] p-5 rounded-2xl flex items-center gap-4 shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-[#EA580C] text-white border-b-4 border-[#C2410C] flex items-center justify-center shrink-0 shadow-xs">
              <Flame className="w-7 h-7 fill-white" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs font-heading font-extrabold uppercase tracking-wider text-[#9A3412]">
                Study Streak
              </div>
              <div className="text-2xl sm:text-3xl font-heading font-black text-[#1F2937] flex items-baseline gap-1.5 tabular-nums">
                {profile.currentStreak} <span className="text-sm font-sans font-semibold text-[#4B5563]">days</span>
              </div>
              <div className="text-xs font-semibold text-[#9A3412]">
                Best: {profile.longestStreak} days 🔥
              </div>
            </div>
          </div>

          {/* Stars Collected */}
          <div className="bg-[#FEF3C7] border-2 border-[#FDE68A] p-5 rounded-2xl flex items-center gap-4 shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-[#FBBF24] text-[#111827] border-b-4 border-[#D97706] flex items-center justify-center shrink-0 shadow-xs">
              <Star className="w-7 h-7 fill-[#111827] text-[#111827]" aria-hidden="true" />
            </div>
            <div>
              <div className="text-xs font-heading font-extrabold uppercase tracking-wider text-[#92400E]">
                Stars Collected
              </div>
              <div className="text-2xl sm:text-3xl font-heading font-black text-[#1F2937] flex items-baseline gap-1.5 tabular-nums">
                {profile.stars} <span className="text-sm">⭐</span>
              </div>
              <div className="text-xs font-semibold text-[#92400E]">
                Earn 2x during study hours
              </div>
            </div>
          </div>

          {/* Level & XP */}
          <div className="bg-[#DCFCE7] border-2 border-[#86EFAC] p-5 rounded-2xl flex flex-col justify-between shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-heading font-extrabold uppercase tracking-wider text-[#166534] flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
                Total Student XP (All Subjects)
              </span>
              <span className="text-xs font-heading font-black text-[#15803D]">
                Level {profile.level} • {profile.levelTitle}
              </span>
            </div>

            <div className="my-2.5 space-y-1.5">
              <div className="w-full bg-white border border-[#86EFAC] rounded-full h-3 overflow-hidden">
                <div
                  className="bg-[#22C55E] h-full rounded-full transition-all duration-500"
                  style={{ width: `${profile.levelProgressPercent}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs font-bold text-[#166534] tabular-nums">
              <span>{profile.score} XP Overall</span>
              <span>Next Level: {profile.levelTargetXp} XP</span>
            </div>
          </div>
        </div>

        {/* Course-Specific Mastery Matrix */}
        <SubjectProgressMatrix
          subjectBreakdown={profile.subjectBreakdown}
          onNavigateToSubjectPractice={onNavigateToSubjectPractice}
        />
        </>
      )}
    </div>
  );
}
