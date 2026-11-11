'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Star, Flame, Trophy, Zap, Clock, CheckCircle, Sparkles, BookOpen, AlertCircle } from 'lucide-react';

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

export default function StudyGamificationHUD() {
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
      <div className="bg-white rounded-3xl border border-stone-200/90 p-5 shadow-sm mb-6 animate-pulse">
        <div className="h-6 bg-stone-200 rounded w-1/3 mb-3"></div>
        <div className="h-4 bg-stone-100 rounded w-2/3"></div>
      </div>
    );
  }

  const sched = profile.studySchedule;
  const startStr = `${sched.startHour % 12 || 12}:${sched.startMinute.toString().padStart(2, '0')} ${sched.startHour >= 12 ? 'PM' : 'AM'}`;
  const endStr = `${sched.endHour % 12 || 12}:${sched.endMinute.toString().padStart(2, '0')} ${sched.endHour >= 12 ? 'PM' : 'AM'}`;

  return (
    <div className="space-y-4 mb-6">
      {/* Celebratory Reward Alert */}
      {rewardToast && (
        <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-emerald-500 p-0.5 rounded-2xl shadow-lg animate-in slide-in-from-top duration-300">
          <div className="bg-white rounded-[14px] p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center text-xl shadow-xs">
                ⭐
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm text-stone-900">Study Quest Completed!</span>
                  {rewardToast.leveledUp && (
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-300">
                      LEVEL UP! 🏆
                    </span>
                  )}
                </div>
                <p className="text-xs text-stone-600 mt-0.5">{rewardToast.message}</p>
              </div>
            </div>
            <button
              onClick={() => setRewardToast(null)}
              className="text-stone-400 hover:text-stone-600 text-xs font-bold px-2 py-1 rounded-lg"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Main Gamification HUD Card */}
      <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm overflow-hidden">
        {/* Top Strip: Stats Overview */}
        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-4 border-b border-stone-100">
          {/* Daily Streak */}
          <div className="flex items-center gap-3 bg-gradient-to-br from-orange-50 to-amber-50/40 p-3.5 rounded-2xl border border-orange-200/60">
            <div className="w-12 h-12 rounded-xl bg-orange-500 text-white flex items-center justify-center shadow-md shadow-orange-500/20">
              <Flame className="w-6 h-6 fill-white" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-orange-700">
                Study Streak
              </div>
              <div className="text-2xl font-black text-stone-900 flex items-baseline gap-1.5">
                {profile.currentStreak} <span className="text-xs font-bold text-stone-500">days</span>
              </div>
              <div className="text-[10px] text-stone-500">
                Best: {profile.longestStreak} days 🔥
              </div>
            </div>
          </div>

          {/* Stars Collected */}
          <div className="flex items-center gap-3 bg-gradient-to-br from-amber-50 to-yellow-50/40 p-3.5 rounded-2xl border border-amber-200/60">
            <div className="w-12 h-12 rounded-xl bg-amber-400 text-amber-950 flex items-center justify-center shadow-md shadow-amber-400/20">
              <Star className="w-6 h-6 fill-amber-950 text-amber-950" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                Stars Collected
              </div>
              <div className="text-2xl font-black text-stone-900 flex items-baseline gap-1.5">
                {profile.stars} <span className="text-xs font-bold text-stone-500">⭐</span>
              </div>
              <div className="text-[10px] text-stone-500">
                Earn 2x during study hours
              </div>
            </div>
          </div>

          {/* Level & XP */}
          <div className="flex flex-col justify-between bg-stone-50/80 p-3.5 rounded-2xl border border-stone-200/70">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1">
                <Trophy className="w-3.5 h-3.5 text-emerald-600" />
                Level {profile.level}
              </span>
              <span className="text-xs font-extrabold text-emerald-700">
                {profile.levelTitle}
              </span>
            </div>
            <div className="space-y-1 my-1">
              <div className="w-full bg-stone-200 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-emerald-500 to-teal-400 h-2.5 rounded-full transition-all duration-500"
                  style={{ width: `${profile.levelProgressPercent}%` }}
                ></div>
              </div>
            </div>
            <div className="flex items-center justify-between text-[10px] text-stone-500 font-semibold">
              <span>{profile.score} XP</span>
              <span>Next Level: {profile.levelTargetXp} XP</span>
            </div>
          </div>
        </div>

        {/* Parent Study Hours Enforced Banner & Focus Action */}
        <div
          className={`p-5 sm:p-6 transition-colors ${
            profile.studyHoursActive
              ? 'bg-gradient-to-r from-emerald-950 via-teal-900 to-emerald-900 text-white'
              : 'bg-stone-50 text-stone-800'
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2">
                {profile.studyHoursActive ? (
                  <>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                    <span className="text-xs font-black uppercase tracking-wider text-emerald-300 flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5 fill-emerald-300" />
                      Mandated Study Hours Active ({sched.bonusStarMultiplier}x Stars Active)
                    </span>
                  </>
                ) : (
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Off-Hours Mode
                  </span>
                )}
              </div>

              <h3 className="font-bold text-base sm:text-lg">
                {profile.studyHoursActive
                  ? 'Mandated Study Focus Window in Progress'
                  : `Next Mandated Study Window: ${startStr} – ${endStr}`}
              </h3>

              <p
                className={`text-xs leading-relaxed ${
                  profile.studyHoursActive ? 'text-emerald-100/90' : 'text-stone-600'
                }`}
              >
                &ldquo;{sched.parentNote}&rdquo;
              </p>
            </div>

            {/* Focus Action Button */}
            <div className="flex-shrink-0">
              <button
                onClick={handleLogStudyBlock}
                disabled={isLoggingBlock}
                className={`w-full sm:w-auto px-5 py-3 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all ${
                  profile.studyHoursActive
                    ? 'bg-amber-400 hover:bg-amber-300 text-amber-950 hover:scale-102 shadow-amber-400/20'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                <Sparkles className="w-4 h-4" />
                {isLoggingBlock
                  ? 'Logging Study Session...'
                  : profile.studyHoursActive
                  ? `Claim Focus Study Block (+${sched.bonusStarMultiplier * 2} ⭐ & +60 XP)`
                  : 'Log Study Focus Block (+2 ⭐ & +30 XP)'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
