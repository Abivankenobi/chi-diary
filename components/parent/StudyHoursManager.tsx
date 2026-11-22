'use client';

import React, { useState, useEffect } from 'react';
import { Clock, Star, Flame, Trophy, Zap, Save, CheckCircle2, History } from 'lucide-react';
import Button from '@/components/ui/Button';

interface StudySchedule {
  enabled: boolean;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  activeDays: string[];
  studyGoalMinutes: number;
  bonusStarMultiplier: number;
  activeNowOverride: boolean;
  parentNote: string;
}

interface GamificationProfile {
  score: number;
  stars: number;
  currentStreak: number;
  longestStreak: number;
  level: number;
  levelTitle: string;
  studyHoursActive: boolean;
  studyHoursStatus: string;
  studySchedule: StudySchedule;
  recentEvents: Array<{
    id: string;
    eventType: string;
    duringStudyHours: number;
    starsEarned: number;
    scoreEarned: number;
    streakIncremented: number;
    details: string;
    createdAt: string;
  }>;
}

export default function StudyHoursManager() {
  const [profile, setProfile] = useState<GamificationProfile | null>(null);
  const [schedule, setSchedule] = useState<StudySchedule | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const res = await fetch('/api/gamification/profile?userId=teen-1');
      const data = await res.json();
      if (data.profile) {
        setProfile(data.profile);
        setSchedule(data.profile.studySchedule);
      }
    } catch (err) {
      console.error('Failed to load study hours & gamification data:', err);
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!schedule) return;

    setIsSaving(true);
    setSaveMsg(null);
    try {
      const res = await fetch('/api/gamification/study-schedule?userId=teen-1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(schedule),
      });
      const data = await res.json();
      if (data.success) {
        setSchedule(data.schedule);
        setSaveMsg('Study hours & reward policy updated successfully!');
        loadData();
        setTimeout(() => setSaveMsg(null), 3500);
      }
    } catch (err) {
      setSaveMsg('Failed to save configuration');
    } finally {
      setIsSaving(false);
    }
  };

  const toggleOverride = async () => {
    if (!schedule) return;
    const newOverride = !schedule.activeNowOverride;
    const updated = { ...schedule, activeNowOverride: newOverride };
    setSchedule(updated);

    try {
      const res = await fetch('/api/gamification/study-schedule?userId=teen-1', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ activeNowOverride: newOverride }),
      });
      const data = await res.json();
      if (data.success) {
        loadData();
      }
    } catch (err) {}
  };

  if (!profile || !schedule) {
    return (
      <div className="bg-white rounded-3xl border-2 border-stone-200/90 p-6 shadow-sm mb-8 animate-pulse">
        <div className="h-6 bg-stone-200 rounded w-1/4 mb-4"></div>
        <div className="h-20 bg-stone-100 rounded"></div>
      </div>
    );
  }

  const daysOfWeek = [
    { key: 'mon', label: 'Mon' },
    { key: 'tue', label: 'Tue' },
    { key: 'wed', label: 'Wed' },
    { key: 'thu', label: 'Thu' },
    { key: 'fri', label: 'Fri' },
    { key: 'sat', label: 'Sat' },
    { key: 'sun', label: 'Sun' },
  ];

  return (
    <section aria-labelledby="study-hours-heading" className="bg-white rounded-3xl border-2 border-stone-200/90 shadow-sm overflow-hidden mb-8">
      {/* Header */}
      <div className="p-6 border-b-2 border-stone-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-stone-50/70">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#FEF3C7] text-[#92400E] border border-[#FCD34D] flex items-center justify-center font-bold text-sm shrink-0">
              <Clock className="w-5 h-5 text-[#B45309]" aria-hidden="true" />
            </span>
            <h2 id="study-hours-heading" className="text-lg font-heading font-black text-stone-900 tracking-tight">
              Mandated Study Hours & Reward Policy
            </h2>
          </div>
          <p className="text-xs text-stone-600 mt-1 max-w-xl">
            Specify designated focus hours where Alex receives bonus stars (⭐) and maintains daily study streaks (🔥).
          </p>
        </div>

        {/* Live Override Switch */}
        <div className="flex items-center gap-3 bg-white border-2 border-stone-200 p-2.5 rounded-2xl shadow-2xs self-start md:self-auto">
          <div className="text-right">
            <div className="text-xs font-heading font-black text-stone-900 flex items-center gap-1.5 justify-end">
              <Zap className={`w-3.5 h-3.5 ${schedule.activeNowOverride ? 'text-amber-500 fill-amber-400' : 'text-stone-400'}`} />
              Live Demo Override
            </div>
            <div className="text-[10px] text-stone-500 font-medium">
              {schedule.activeNowOverride ? 'Forced Active (2x Rewards)' : 'Following Schedule'}
            </div>
          </div>
          <button
            onClick={toggleOverride}
            type="button"
            role="switch"
            aria-checked={schedule.activeNowOverride}
            aria-label="Toggle Live Demo Override"
            className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] ${
              schedule.activeNowOverride ? 'bg-[#15803D]' : 'bg-stone-300'
            }`}
          >
            <span
              className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                schedule.activeNowOverride ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Teen Current Achievement Snapshot */}
        <div className="lg:col-span-4 space-y-4">
          <h3 className="text-xs font-heading font-black uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-500" aria-hidden="true" />
            Alex&apos;s Live Progress
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#FFF7ED] border-2 border-[#FDBA74] p-3.5 rounded-2xl">
              <div className="text-[10px] font-heading font-bold text-[#9A3412] uppercase tracking-wider">Current Streak</div>
              <div className="text-2xl font-heading font-black text-stone-900 flex items-center gap-1.5 mt-1 tabular-nums">
                <Flame className="w-6 h-6 text-orange-500 fill-orange-400 shrink-0" aria-hidden="true" />
                {profile.currentStreak} <span className="text-xs font-semibold text-stone-500 font-sans">days</span>
              </div>
              <div className="text-[10px] font-medium text-stone-600 mt-1.5">Best: {profile.longestStreak} days</div>
            </div>

            <div className="bg-[#FEF3C7] border-2 border-[#FCD34D] p-3.5 rounded-2xl">
              <div className="text-[10px] font-heading font-bold text-[#92400E] uppercase tracking-wider">Stars Collected</div>
              <div className="text-2xl font-heading font-black text-stone-900 flex items-center gap-1.5 mt-1 tabular-nums">
                <Star className="w-6 h-6 text-amber-500 fill-amber-400 shrink-0" aria-hidden="true" />
                {profile.stars} <span className="text-xs font-semibold text-stone-500 font-sans">⭐</span>
              </div>
              <div className="text-[10px] font-medium text-stone-600 mt-1.5">Level {profile.level}: {profile.levelTitle}</div>
            </div>
          </div>

          {/* Recent Study Events */}
          <div className="bg-stone-50 rounded-2xl p-4 border-2 border-stone-200/80">
            <div className="text-xs font-heading font-bold text-stone-800 mb-3 flex items-center gap-1.5">
              <History className="w-4 h-4 text-stone-500" aria-hidden="true" />
              Recent Study & Activity Events
            </div>
            {profile.recentEvents.length === 0 ? (
              <div className="text-xs text-stone-400 py-4 text-center">No study events recorded yet.</div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {profile.recentEvents.map(evt => (
                  <div key={evt.id} className="text-xs bg-white p-2.5 rounded-xl border border-stone-200 flex items-start justify-between gap-2 shadow-2xs">
                    <div>
                      <div className="font-bold text-stone-900">{evt.details}</div>
                      <div className="text-[10px] text-stone-500 font-medium mt-0.5">
                        {new Date(evt.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {evt.duringStudyHours ? '⚡ In Study Hours' : 'Regular'}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className="font-heading font-black text-[#92400E] bg-[#FEF3C7] border border-[#FCD34D] px-2 py-0.5 rounded-lg text-[11px] tabular-nums">
                        +{evt.starsEarned} ⭐
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Configuration Form */}
        <form onSubmit={handleSave} className="lg:col-span-8 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Start Time */}
            <div>
              <label htmlFor="start-hour-select" className="text-xs font-heading font-bold text-stone-700 block mb-1.5">
                Study Window Start Hour
              </label>
              <select
                id="start-hour-select"
                value={schedule.startHour}
                onChange={e => setSchedule({ ...schedule, startHour: parseInt(e.target.value) })}
                className="w-full text-xs font-bold text-stone-900 bg-stone-50 border-2 border-stone-200 rounded-xl px-3 py-2.5 focus:border-[#15803D] focus:ring-1 focus:ring-[#15803D] min-h-[44px]"
              >
                {Array.from({ length: 24 }).map((_, i) => (
                  <option key={i} value={i}>
                    {i % 12 || 12}:00 {i >= 12 ? 'PM' : 'AM'} ({i}:00)
                  </option>
                ))}
              </select>
            </div>

            {/* End Time */}
            <div>
              <label htmlFor="end-hour-select" className="text-xs font-heading font-bold text-stone-700 block mb-1.5">
                Study Window End Hour
              </label>
              <select
                id="end-hour-select"
                value={schedule.endHour}
                onChange={e => setSchedule({ ...schedule, endHour: parseInt(e.target.value) })}
                className="w-full text-xs font-bold text-stone-900 bg-stone-50 border-2 border-stone-200 rounded-xl px-3 py-2.5 focus:border-[#15803D] focus:ring-1 focus:ring-[#15803D] min-h-[44px]"
              >
                {Array.from({ length: 24 }).map((_, i) => (
                  <option key={i} value={i}>
                    {i % 12 || 12}:00 {i >= 12 ? 'PM' : 'AM'} ({i}:00)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Active Days */}
          <div>
            <label className="text-xs font-heading font-bold text-stone-700 block mb-2">
              Active Mandated Days
            </label>
            <div className="flex flex-wrap gap-2">
              {daysOfWeek.map(d => {
                const isSelected = schedule.activeDays.includes(d.key);
                return (
                  <button
                    type="button"
                    key={d.key}
                    onClick={() => {
                      const next = isSelected
                        ? schedule.activeDays.filter(k => k !== d.key)
                        : [...schedule.activeDays, d.key];
                      setSchedule({ ...schedule, activeDays: next });
                    }}
                    className={`min-h-[44px] min-w-[48px] px-3.5 py-2 rounded-xl text-xs font-heading font-black transition-all ${
                      isSelected
                        ? 'bg-[#FEF3C7] text-[#92400E] border-2 border-[#D97706] shadow-2xs'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200 border-2 border-stone-200'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Multiplier */}
            <div>
              <label htmlFor="multiplier-select" className="text-xs font-heading font-bold text-stone-700 block mb-1.5">
                Star Multiplier During Study Hours
              </label>
              <select
                id="multiplier-select"
                value={schedule.bonusStarMultiplier}
                onChange={e => setSchedule({ ...schedule, bonusStarMultiplier: parseInt(e.target.value) })}
                className="w-full text-xs font-bold text-stone-900 bg-stone-50 border-2 border-stone-200 rounded-xl px-3 py-2.5 focus:border-[#15803D] focus:ring-1 focus:ring-[#15803D] min-h-[44px]"
              >
                <option value={2}>2x Stars (Standard Reward)</option>
                <option value={3}>3x Stars (High Focus Incentive)</option>
                <option value={4}>4x Stars (Super Focus Incentive)</option>
              </select>
            </div>

            {/* Target Minutes */}
            <div>
              <label htmlFor="goal-minutes-input" className="text-xs font-heading font-bold text-stone-700 block mb-1.5">
                Daily Study Goal (Minutes)
              </label>
              <input
                id="goal-minutes-input"
                type="number"
                min={15}
                max={240}
                step={15}
                value={schedule.studyGoalMinutes}
                onChange={e => setSchedule({ ...schedule, studyGoalMinutes: parseInt(e.target.value) || 45 })}
                className="w-full text-xs font-bold text-stone-900 bg-stone-50 border-2 border-stone-200 rounded-xl px-3 py-2.5 focus:border-[#15803D] focus:ring-1 focus:ring-[#15803D] min-h-[44px]"
              >
              </input>
            </div>
          </div>

          {/* Parent Encouragement Note */}
          <div>
            <label htmlFor="encouragement-note-input" className="text-xs font-heading font-bold text-stone-700 block mb-1.5">
              Parent Encouragement Message (Visible to Teen)
            </label>
            <input
              id="encouragement-note-input"
              type="text"
              value={schedule.parentNote}
              onChange={e => setSchedule({ ...schedule, parentNote: e.target.value })}
              placeholder="e.g. Focus on your homework problem sets and notebook revision for 2x Stars!"
              className="w-full text-xs font-medium text-stone-900 bg-stone-50 border-2 border-stone-200 rounded-xl px-3.5 py-2.5 focus:border-[#15803D] focus:ring-1 focus:ring-[#15803D] min-h-[44px]"
            />
          </div>

          {/* Submit */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t-2 border-stone-100">
            <div>
              {saveMsg && (
                <span className="text-xs font-heading font-black text-[#15803D] flex items-center gap-1.5 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4" />
                  {saveMsg}
                </span>
              )}
            </div>

            <Button
              type="submit"
              disabled={isSaving}
              variant="primary"
              size="md"
              className="shadow-sm"
            >
              <Save className="w-4 h-4 mr-1.5" />
              {isSaving ? 'Saving...' : 'Save Study Policy'}
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}
