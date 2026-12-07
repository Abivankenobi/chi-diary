'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Sparkles, Star, Flame, Trophy, Save, Shield, Check, LogOut, Link2 } from 'lucide-react';
import Button from '@/components/ui/Button';
import { CHARACTERS } from '@/lib/characters';

const AVATARS = ['🌱', '🚀', '🔬', '🎨', '⚡', '📚', '🏆', '🌟', '🦊', '🦉'];
const GRADE_LEVELS = [
  'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9 (Freshman)', 'Grade 10 (Sophomore)', 'Grade 11 (Junior)', 'Grade 12 (Senior)'
];
const LEARNING_STYLES = [
  'Visual & Reflective',
  'Analytical & Structured',
  'Fast-Paced & Energetic',
  'Creative & Storyteller',
];

export default function TeenProfilePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [gamification, setGamification] = useState<any>(null);
  const [family, setFamily] = useState<any[]>([]);

  // Editable fields
  const [displayName, setDisplayName] = useState('');
  const [avatar, setAvatar] = useState('🌱');
  const [gradeLevel, setGradeLevel] = useState('Grade 9');
  const [learningStyle, setLearningStyle] = useState('Visual & Reflective');
  const [studyGoal, setStudyGoal] = useState('');
  const [familyCode, setFamilyCode] = useState('');
  const [linkSuccess, setLinkSuccess] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);

  // Companion
  const [selectedCharacterId, setSelectedCharacterId] = useState('moss');

  useEffect(() => {
    // Load auth user
    fetch('/api/auth/me')
      .then(r => r.json())
      .then(d => {
        if (d.user) {
          setUser(d.user);
          setDisplayName(d.user.displayName || '');
          setAvatar(d.user.avatar || '🌱');
          setGradeLevel(d.user.gradeLevel || 'Grade 9');
          setLearningStyle(d.user.learningStyle || 'Visual & Reflective');
          setStudyGoal(d.user.studyGoal || '');
          if (d.family) setFamily(d.family);
        }
      })
      .catch(() => {});

    // Load gamification
    fetch('/api/gamification/profile')
      .then(r => r.json())
      .then(d => {
        if (d.profile) setGamification(d.profile);
      })
      .catch(() => {});

    // Load character
    fetch('/api/character')
      .then(r => r.json())
      .then(d => {
        if (d.characterId) setSelectedCharacterId(d.characterId);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedSuccess(false);

    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName,
          avatar,
          gradeLevel,
          learningStyle,
          studyGoal,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setUser(data.user);
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 3000);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSwitchCompanion = async (charId: string) => {
    setSelectedCharacterId(charId);
    try {
      await fetch('/api/character', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId: charId }),
      });
      window.dispatchEvent(new CustomEvent('character-changed', { detail: { characterId: charId } }));
    } catch {}
  };

  const handleLinkFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinkError(null);
    setLinkSuccess(null);

    try {
      const res = await fetch('/api/auth/family/link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ familyCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to link family code');
      setLinkSuccess(data.message);
      setFamilyCode('');
      // Refresh
      fetch('/api/auth/me')
        .then(r => r.json())
        .then(d => {
          if (d.user) setUser(d.user);
          if (d.family) setFamily(d.family);
        });
    } catch (err: any) {
      setLinkError(err.message);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/auth/login');
    router.refresh();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-stone-500 text-xs font-heading font-bold">
        Loading profile...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-10 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Top bar navigation */}
        <div className="flex items-center justify-between">
          <Link
            href="/teen"
            className="inline-flex items-center gap-2 text-xs font-heading font-bold text-stone-700 hover:text-stone-900 bg-white border-2 border-stone-200 px-3.5 py-2 rounded-xl shadow-2xs transition-all min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Notebook
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 text-xs font-heading font-bold text-rose-700 hover:text-rose-900 bg-rose-50 border-2 border-rose-200 px-3.5 py-2 rounded-xl transition-all min-h-[44px]"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>

        {/* Header Profile Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-stone-200/90 shadow-sm flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className="w-20 h-20 rounded-2xl bg-[#DCFCE7] border-2 border-[#86EFAC] flex items-center justify-center text-4xl shadow-2xs shrink-0">
            {avatar}
          </div>
          <div className="flex-1 text-center sm:text-left space-y-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 justify-center sm:justify-start">
              <h1 className="text-2xl font-heading font-black text-stone-900">{displayName || 'Student'}</h1>
              <span className="inline-block px-3 py-1 rounded-full text-xs font-heading font-bold bg-[#DCFCE7] text-[#166534] border border-[#86EFAC]">
                {gradeLevel}
              </span>
            </div>
            <p className="text-xs text-stone-600 font-medium">
              Email: {user?.email || 'Student Account'} • Learning Style: <strong className="text-stone-900">{learningStyle}</strong>
            </p>
            {studyGoal && (
              <p className="text-xs text-stone-700 italic mt-2 bg-stone-50 px-3.5 py-2 rounded-xl border border-stone-200 inline-block font-medium">
                🎯 &quot;{studyGoal}&quot;
              </p>
            )}
          </div>
        </div>

        {/* Gamification Stats Trophy Case */}
        {gamification && (() => {
          const breakdown: any[] = Array.isArray(gamification.subjectBreakdown) ? gamification.subjectBreakdown : [];
          const topSubject = breakdown.reduce(
            (best, cur) => ((cur.subjectXp || 0) > (best?.subjectXp || -1) ? cur : best),
            breakdown[0] || null
          );
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border-2 border-stone-200/90 shadow-2xs flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[#FEF3C7] text-amber-500 border border-[#FCD34D] flex items-center justify-center shrink-0">
                    <Star className="w-6 h-6 fill-amber-400" />
                  </div>
                  <div>
                    <div className="text-[10px] text-stone-500 font-heading font-bold uppercase tracking-wider">Total Stars</div>
                    <div className="text-2xl font-heading font-black text-stone-900 tabular-nums">{gamification.stars}</div>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border-2 border-stone-200/90 shadow-2xs flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-orange-50 text-orange-500 border border-orange-200 flex items-center justify-center shrink-0">
                    <Flame className="w-6 h-6 fill-orange-400" />
                  </div>
                  <div>
                    <div className="text-[10px] text-stone-500 font-heading font-bold uppercase tracking-wider">Daily Streak</div>
                    <div className="text-2xl font-heading font-black text-stone-900 tabular-nums">{gamification.currentStreak} Days</div>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border-2 border-stone-200/90 shadow-2xs flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-violet-50 text-violet-600 border border-violet-200 flex items-center justify-center shrink-0">
                    <Trophy className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] text-stone-500 font-heading font-bold uppercase tracking-wider truncate">
                      {topSubject ? `${topSubject.subject} Lv.${topSubject.subjectLevel || 1}` : `Level ${gamification.level}`}
                    </div>
                    <div className="text-xs font-heading font-black text-stone-900 truncate">
                      {topSubject?.subjectLevelTitle || gamification.levelTitle}
                    </div>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border-2 border-stone-200/90 shadow-2xs flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[#DCFCE7] text-[#15803D] border border-[#86EFAC] flex items-center justify-center shrink-0">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] text-stone-500 font-heading font-bold uppercase tracking-wider truncate">
                      {topSubject ? `${topSubject.subject} XP` : 'Top Subject XP'}
                    </div>
                    <div className="text-2xl font-heading font-black text-stone-900 tabular-nums">
                      {topSubject?.subjectXp ?? 0} XP
                    </div>
                  </div>
                </div>
              </div>

              {breakdown.length > 0 && (
                <div className="bg-white p-4 rounded-2xl border-2 border-stone-200/90 shadow-2xs">
                  <div className="text-[11px] text-stone-500 font-heading font-extrabold uppercase tracking-wider mb-3">
                    XP &amp; Levels by Subject
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {breakdown.map((sb) => (
                      <div key={sb.subject} className="bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 flex items-center justify-between gap-2">
                        <span className="text-xs font-heading font-bold text-stone-800 truncate">{sb.subject}</span>
                        <span className="text-xs font-heading font-black text-[#15803D] tabular-nums shrink-0">
                          {sb.subjectXp ?? 0} XP &bull; Lv.{sb.subjectLevel ?? 1}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Profile Settings Form */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-stone-200/90 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b-2 border-stone-100 mb-6">
            <h2 className="text-lg font-heading font-black text-stone-900">Edit Student Passport</h2>
            {savedSuccess && (
              <span className="flex items-center gap-1.5 text-xs font-heading font-bold text-[#15803D] bg-[#DCFCE7] px-3 py-1 rounded-lg border border-[#86EFAC]">
                <Check className="w-3.5 h-3.5" /> Saved!
              </span>
            )}
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-5">
            <div>
              <label className="block text-xs font-heading font-bold text-stone-700 mb-2">Change Avatar</label>
              <div className="flex flex-wrap gap-2">
                {AVATARS.map((av) => (
                  <button
                    key={av}
                    type="button"
                    onClick={() => setAvatar(av)}
                    className={`w-11 h-11 rounded-xl text-xl flex items-center justify-center border-2 transition-all ${
                      avatar === av ? 'border-[#15803D] bg-[#DCFCE7] scale-105 shadow-2xs' : 'border-stone-200 hover:border-stone-400 bg-stone-50'
                    }`}
                  >
                    {av}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-heading font-bold text-stone-700 mb-1">Display Name</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="block w-full px-3.5 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 text-xs font-medium focus:outline-none focus:border-[#15803D] min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-heading font-bold text-stone-700 mb-1">Grade Level</label>
                <select
                  value={gradeLevel}
                  onChange={(e) => setGradeLevel(e.target.value)}
                  className="block w-full px-3 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 text-xs font-bold focus:outline-none focus:border-[#15803D] min-h-[44px]"
                >
                  {GRADE_LEVELS.map(g => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-heading font-bold text-stone-700 mb-1">Learning Style</label>
                <select
                  value={learningStyle}
                  onChange={(e) => setLearningStyle(e.target.value)}
                  className="block w-full px-3 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 text-xs font-bold focus:outline-none focus:border-[#15803D] min-h-[44px]"
                >
                  {LEARNING_STYLES.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-heading font-bold text-stone-700 mb-1">Study Goal</label>
                <input
                  type="text"
                  value={studyGoal}
                  onChange={(e) => setStudyGoal(e.target.value)}
                  placeholder="e.g. Master AP physics & score 5 stars daily"
                  className="block w-full px-3.5 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 text-xs font-medium focus:outline-none focus:border-[#15803D] min-h-[44px]"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                disabled={saving}
                variant="primary"
                size="md"
              >
                <Save className="w-4 h-4 mr-1.5" />
                {saving ? 'Saving...' : 'Save Profile Changes'}
              </Button>
            </div>
          </form>
        </div>

        {/* AI Companion Switcher */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-stone-200/90 shadow-sm">
          <h2 className="text-lg font-heading font-black text-stone-900 mb-1">Your AI Study Companion</h2>
          <p className="text-xs text-stone-600 mb-5 font-medium">
            Switch companions anytime. Each has their own personality and mentoring tone.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {Object.values(CHARACTERS).map((char) => {
              const isSelected = selectedCharacterId === char.id;
              return (
                <div
                  key={char.id}
                  onClick={() => handleSwitchCompanion(char.id)}
                  className={`p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                    isSelected
                      ? 'border-[#15803D] bg-[#DCFCE7] shadow-xs'
                      : 'border-stone-200 hover:border-emerald-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl">{char.avatar}</span>
                      <span className="font-heading font-black text-sm text-stone-900">{char.name}</span>
                    </div>
                    {isSelected && (
                      <span className="text-xs font-heading font-bold text-[#166534] bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-300">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-700 italic font-medium leading-relaxed">&quot;{char.description}&quot;</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Family Connection */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-stone-200/90 shadow-sm">
          <div className="flex items-center gap-2 text-lg font-heading font-black text-stone-900 mb-2">
            <Shield className="w-5 h-5 text-[#D97706]" />
            Family Circle & Guardian Supervision
          </div>

          {family.length > 0 ? (
            <div className="p-4 bg-[#DCFCE7]/50 border-2 border-[#86EFAC] rounded-2xl flex items-center justify-between">
              <div>
                <div className="text-xs font-heading font-bold text-[#166534]">Linked to Guardian Account:</div>
                <div className="text-sm font-heading font-black text-[#14532D]">{family[0].displayName} ({family[0].email})</div>
                <div className="text-[11px] text-[#166534] mt-0.5 font-medium">Family Code: <strong>{family[0].familyCode}</strong></div>
              </div>
              <span className="px-3 py-1 bg-emerald-100 text-[#166534] border border-[#86EFAC] font-heading font-bold text-xs rounded-full">
                Connected
              </span>
            </div>
          ) : (
            <form onSubmit={handleLinkFamily} className="space-y-3">
              <p className="text-xs text-stone-600 font-medium">
                Link to your parent&apos;s guardian dashboard using their unique Family Code:
              </p>
              {linkSuccess && (
                <div className="p-3 bg-[#DCFCE7] border border-[#86EFAC] text-[#166534] rounded-xl text-xs font-heading font-bold">
                  {linkSuccess}
                </div>
              )}
              {linkError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-heading font-bold">
                  {linkError}
                </div>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={familyCode}
                  onChange={(e) => setFamilyCode(e.target.value)}
                  placeholder="e.g. QUEST-742"
                  className="flex-1 px-3.5 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 text-xs font-bold uppercase tracking-wider focus:outline-none focus:border-[#15803D] min-h-[44px]"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                >
                  <Link2 className="w-4 h-4 mr-1.5" /> Link Family
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
