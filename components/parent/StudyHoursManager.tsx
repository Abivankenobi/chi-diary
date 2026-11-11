'use client';

import React, { useState, useEffect } from 'react';
import { Clock, Star, Flame, Trophy, Zap, Shield, Save, CheckCircle2, History, Sparkles } from 'lucide-react';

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
      <div className="bg-white rounded-3xl border border-stone-200/90 p-6 shadow-sm mb-8 animate-pulse">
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
    <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm overflow-hidden mb-8">
      {/* Header */}
      <div className="p-6 border-b border-stone-200 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-stone-50/50">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-sm">
              <Clock className="w-4 h-4 text-amber-700" />
            </span>
            <h2 className="text-base font-bold text-stone-900">
              Mandated Study Hours & Reward Policy
            </h2>
          </div>
          <p className="text-xs text-stone-500 mt-1">
            Specify designated focus hours where your child receives bonus stars (⭐) and maintains daily study streaks (🔥).
          </p>
        </div>

        {/* Live Override Switch for Testing / Immediate enforcement */}
        <div className="flex items-center gap-3 bg-white border border-stone-200 p-2 rounded-2xl shadow-2xs">
          <div className="text-right">
            <div className="text-[11px] font-bold text-stone-900 flex items-center gap-1 justify-end">
              <Zap className={`w-3.5 h-3.5 ${schedule.activeNowOverride ? 'text-amber-500 fill-amber-400' : 'text-stone-400'}`} />
              Live Demo Override
            </div>
            <div className="text-[10px] text-stone-500">
              {schedule.activeNowOverride ? 'Forced Active (2x Rewards)' : 'Following Schedule'}
            </div>
          </div>
          <button
            onClick={toggleOverride}
            type="button"
            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
              schedule.activeNowOverride ? 'bg-emerald-600' : 'bg-stone-300'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                schedule.activeNowOverride ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Teen Current Achievement Snapshot */}
        <div className="lg:col-span-4 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
            <Trophy className="w-4 h-4 text-amber-500" />
            Alex&apos;s Live Progress
          </h3>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-orange-50/70 border border-orange-200/70 p-3 rounded-2xl">
              <div className="text-[10px] font-bold text-orange-700 uppercase">Current Streak</div>
              <div className="text-xl font-black text-stone-900 flex items-center gap-1 mt-0.5">
                <Flame className="w-5 h-5 text-orange-500 fill-orange-400" />
                {profile.currentStreak} <span className="text-xs font-semibold text-stone-500">days</span>
              </div>
              <div className="text-[10px] text-stone-500 mt-1">Best: {profile.longestStreak} days</div>
            </div>

            <div className="bg-amber-50/70 border border-amber-200/70 p-3 rounded-2xl">
              <div className="text-[10px] font-bold text-amber-700 uppercase">Stars Collected</div>
              <div className="text-xl font-black text-stone-900 flex items-center gap-1 mt-0.5">
                <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
                {profile.stars} <span className="text-xs font-semibold text-stone-500">⭐</span>
              </div>
              <div className="text-[10px] text-stone-500 mt-1">Level {profile.level}: {profile.levelTitle}</div>
            </div>
          </div>

          {/* Recent Study Events */}
          <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200/70">
            <div className="text-xs font-bold text-stone-800 mb-2.5 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-stone-500" />
              Recent Study & Activity Events
            </div>
            {profile.recentEvents.length === 0 ? (
              <div className="text-xs text-stone-400 py-3 text-center">No study events recorded yet.</div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {profile.recentEvents.map(evt => (
                  <div key={evt.id} className="text-xs bg-white p-2 rounded-xl border border-stone-200 flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-stone-800">{evt.details}</div>
                      <div className="text-[10px] text-stone-400">
                        {new Date(evt.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {evt.duringStudyHours ? '⚡ In Study Hours' : 'Regular'}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className="font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded text-[11px]">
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
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Study Window Start Hour
              </label>
              <select
                value={schedule.startHour}
                onChange={e => setSchedule({ ...schedule, startHour: parseInt(e.target.value) })}
                className="w-full text-xs bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 font-medium"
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
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Study Window End Hour
              </label>
              <select
                value={schedule.endHour}
                onChange={e => setSchedule({ ...schedule, endHour: parseInt(e.target.value) })}
                className="w-full text-xs bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 font-medium"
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
            <label className="text-xs font-semibold text-stone-700 block mb-1.5">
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
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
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
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Star Multiplier During Study Hours
              </label>
              <select
                value={schedule.bonusStarMultiplier}
                onChange={e => setSchedule({ ...schedule, bonusStarMultiplier: parseInt(e.target.value) })}
                className="w-full text-xs bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 font-medium"
              >
                <option value={2}>2x Stars (Standard Reward)</option>
                <option value={3}>3x Stars (High Focus Incentive)</option>
                <option value={4}>4x Stars (Super Focus Incentive)</option>
              </select>
            </div>

            {/* Target Minutes */}
            <div>
              <label className="text-xs font-semibold text-stone-700 block mb-1">
                Daily Study Goal (Minutes)
              </label>
              <input
                type="number"
                min={15}
                max={240}
                step={15}
                value={schedule.studyGoalMinutes}
                onChange={e => setSchedule({ ...schedule, studyGoalMinutes: parseInt(e.target.value) || 45 })}
                className="w-full text-xs bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 font-medium"
              />
            </div>
          </div>

          {/* Parent Encouragement Note */}
          <div>
            <label className="text-xs font-semibold text-stone-700 block mb-1">
              Parent Encouragement Message (Visible to Teen)
            </label>
            <input
              type="text"
              value={schedule.parentNote}
              onChange={e => setSchedule({ ...schedule, parentNote: e.target.value })}
              placeholder="e.g. Focus on your homework problem sets and notebook revision for 2x Stars!"
              className="w-full text-xs bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 font-medium"
            />
          </div>

          {/* Submit */}
          <div className="flex items-center justify-between pt-2">
            <div>
              {saveMsg && (
                <span className="text-xs font-bold text-emerald-600 flex items-center gap-1.5 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4" />
                  {saveMsg}
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={isSaving}
              className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-xs transition-all flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {isSaving ? 'Saving...' : 'Save Study Policy'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
