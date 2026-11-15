'use client';

import React, { useState, useEffect } from 'react';
import { Target, Award, CheckCircle2, Circle, Flame, Sparkles, BookOpen, ChevronRight, Lock, Unlock, Brain } from 'lucide-react';

interface Quest {
  id: string;
  title: string;
  questType: string;
  xpReward: number;
  targetCount: number;
  currentProgress: number;
  isCompleted: boolean;
  subject: string;
}

interface Achievement {
  id: string;
  badgeKey: string;
  title: string;
  description: string;
  icon: string;
  demonstratedEvidence?: string;
}

interface ProgressionTopic {
  id: string;
  subject: string;
  chapterName: string;
  topicName: string;
  chapterOrder: number;
  totalChapters: number;
  demonstratedAccuracy: number;
  isUnlocked: boolean;
  isMastered: boolean;
}

export default function LearningJourneyCard() {
  const [journey, setJourney] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchJourney = async () => {
    try {
      const res = await fetch('/api/learning-journey');
      const data = await res.json();
      if (data.journey) {
        setJourney(data.journey);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJourney();
  }, []);

  if (loading || !journey) return null;

  const currentXp = journey.currentXp || 680;
  const nextLevelXp = journey.nextLevelXp || 800;
  const level = journey.level || 4;
  const progressPercent = Math.min(100, Math.round((currentXp / nextLevelXp) * 100));

  const weekDays = [
    { label: 'M', active: journey.weeklyConsistency?.mon ?? true },
    { label: 'T', active: journey.weeklyConsistency?.tue ?? true },
    { label: 'W', active: journey.weeklyConsistency?.wed ?? true },
    { label: 'T', active: journey.weeklyConsistency?.thu ?? true },
    { label: 'F', active: journey.weeklyConsistency?.fri ?? false },
    { label: 'S', active: journey.weeklyConsistency?.sat ?? false },
    { label: 'S', active: journey.weeklyConsistency?.sun ?? false },
  ];

  return (
    <div className="bg-stone-950 text-stone-100 rounded-3xl border border-stone-800 shadow-xl overflow-hidden mb-8">
      {/* Top Banner */}
      <div className="px-6 py-4 border-b border-stone-800 bg-stone-900/60 flex items-center justify-between">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400 block">
            Learning Journey Engine
          </span>
          <span className="text-[11px] text-stone-400">UNIFIED STUDENT PROGRESSION EXPERIENCE</span>
        </div>
        <span className="text-xs font-mono font-bold bg-emerald-950 text-emerald-400 border border-emerald-800/80 px-3 py-1 rounded-xl">
          Level {level}
        </span>
      </div>

      <div className="p-6 space-y-6">
        {/* XP and Chapter Progress Bar */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div>
              <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block">
                Your learning journey
              </span>
              <span className="text-2xl font-black text-stone-100 tracking-tight">
                {currentXp} XP
              </span>
            </div>
            <span className="text-xs font-bold text-stone-400">
              Next level: {nextLevelXp} XP
            </span>
          </div>

          <div className="w-full bg-stone-800 h-2.5 rounded-full overflow-hidden mb-2">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500 shadow-sm"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs text-stone-400 font-medium">
            <span>
              {journey.currentPath?.chapterName || 'Algebra Explorer'} — Chapter {journey.currentPath?.currentChapter || 3} of {journey.currentPath?.totalChapters || 5}
            </span>
            <span className="text-emerald-400 font-bold">
              {journey.currentPath?.topicName || 'Quadratic Equations'}
            </span>
          </div>
        </div>

        {/* Two-Column Grid: Today's Quests & Achievements/Consistency */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-4 border-t border-stone-800/80">
          {/* Today's Quests (Left 7 Cols) */}
          <div className="md:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-300 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-emerald-400" /> Today's Quests
              </h3>
              <span className="text-[11px] text-stone-400">Short, achievable missions</span>
            </div>

            <div className="space-y-2">
              {journey.todayQuests?.map((quest: Quest) => (
                <div
                  key={quest.id}
                  className={`p-3 rounded-2xl border transition flex items-center justify-between gap-3 ${
                    quest.isCompleted
                      ? 'bg-emerald-950/30 border-emerald-900/60 text-stone-200'
                      : 'bg-stone-900/80 border-stone-800 text-stone-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded-lg border border-emerald-800/60">
                      +{quest.xpReward} XP
                    </span>
                    <span className="text-xs font-medium">{quest.title}</span>
                  </div>

                  {quest.isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-stone-600 shrink-0" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Right 5 Cols: Recent Achievement & Weekly Consistency */}
          <div className="md:col-span-5 space-y-4">
            {/* Recent Achievement */}
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-stone-400 block mb-2">
                Recent Achievement
              </span>
              {journey.recentAchievements && journey.recentAchievements.length > 0 ? (
                <div className="bg-stone-900/90 border border-stone-800 rounded-2xl p-4 flex items-start gap-3">
                  <span className="text-2xl">{journey.recentAchievements[0].icon || '🧠'}</span>
                  <div>
                    <h4 className="text-xs font-bold text-stone-100">
                      {journey.recentAchievements[0].title}
                    </h4>
                    <p className="text-[11px] text-stone-400 mt-0.5 leading-relaxed">
                      {journey.recentAchievements[0].description}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="bg-stone-900/50 border border-stone-800 rounded-2xl p-3 text-xs text-stone-500">
                  Complete quests to earn demonstrated capability badges.
                </div>
              )}
            </div>

            {/* Weekly Consistency */}
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-stone-400 block mb-2">
                Weekly Consistency
              </span>
              <div className="bg-stone-900/90 border border-stone-800 rounded-2xl p-4">
                <div className="grid grid-cols-7 gap-1.5 mb-2">
                  {weekDays.map((day, idx) => (
                    <div
                      key={idx}
                      className={`h-7 rounded-lg flex items-center justify-center text-xs font-bold ${
                        day.active
                          ? 'bg-emerald-500 text-stone-950 font-black shadow-xs'
                          : 'bg-stone-800 text-stone-500'
                      }`}
                    >
                      {day.label}
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-stone-400 font-medium">
                  {journey.weeklyConsistency?.studyDaysThisWeek || 4} study days this week · Rest days are allowed.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Subject-Specific Progression Path */}
        <div className="pt-4 border-t border-stone-800/80">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-stone-300 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-blue-400" />
              Subject Progression Path: Mathematics → Algebra
            </span>
            <span className="text-[11px] text-stone-400">
              Unlocked by Demonstrated Mastery (≥80%), not XP alone
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            {journey.progressionTopics?.map((topic: ProgressionTopic) => (
              <div
                key={topic.id}
                className={`p-3 rounded-xl border text-center transition ${
                  topic.isMastered
                    ? 'bg-emerald-950/40 border-emerald-800/80 text-emerald-200'
                    : topic.isUnlocked
                    ? 'bg-blue-950/40 border-blue-800 text-blue-200 ring-1 ring-blue-500/30'
                    : 'bg-stone-900/40 border-stone-800/60 text-stone-600 opacity-60'
                }`}
              >
                <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase mb-1">
                  {topic.isMastered ? (
                    <span className="text-emerald-400 flex items-center gap-0.5">
                      <CheckCircle2 className="w-3 h-3" /> Mastered
                    </span>
                  ) : topic.isUnlocked ? (
                    <span className="text-blue-400 flex items-center gap-0.5">
                      <Unlock className="w-3 h-3" /> In Progress
                    </span>
                  ) : (
                    <span className="text-stone-500 flex items-center gap-0.5">
                      <Lock className="w-3 h-3" /> Locked
                    </span>
                  )}
                </div>
                <h5 className="text-xs font-bold leading-tight">{topic.topicName}</h5>
                <span className="text-[10px] text-stone-400 block mt-1 font-mono">
                  {Math.round(topic.demonstratedAccuracy * 100)}% accuracy
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
