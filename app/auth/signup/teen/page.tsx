'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Sparkles, ArrowRight, ArrowLeft, Check, BookOpen, Star, User, ShieldCheck } from 'lucide-react';
import { CHARACTERS } from '@/lib/characters';

const LEARNING_STYLES = [
  {
    id: 'Visual & Reflective',
    title: '🌿 Visual & Reflective',
    desc: 'Learns best through diagrams, conceptual mind maps, and calm, mindful reflections.',
    color: 'border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50',
    activeColor: 'border-emerald-500 bg-emerald-100/70 ring-2 ring-emerald-500',
  },
  {
    id: 'Analytical & Structured',
    title: '🔬 Analytical & Structured',
    desc: 'Step-by-step logic, formula derivations, proof breakdowns, and rigorous problem sets.',
    color: 'border-blue-300 bg-blue-50/50 hover:bg-blue-50',
    activeColor: 'border-blue-500 bg-blue-100/70 ring-2 ring-blue-500',
  },
  {
    id: 'Fast-Paced & Energetic',
    title: '⚡ Fast-Paced & Energetic',
    desc: 'Quick concept sprints, rapid diagnostic quizzes, and gamified streak boosts.',
    color: 'border-amber-300 bg-amber-50/50 hover:bg-amber-50',
    activeColor: 'border-amber-500 bg-amber-100/70 ring-2 ring-amber-500',
  },
  {
    id: 'Creative & Storyteller',
    title: '🌌 Creative & Storyteller',
    desc: 'Rich analogies, real-world historical contexts, metaphors, and narrative explanations.',
    color: 'border-purple-300 bg-purple-50/50 hover:bg-purple-50',
    activeColor: 'border-purple-500 bg-purple-100/70 ring-2 ring-purple-500',
  },
];

const GRADE_LEVELS = [
  'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9 (Freshman)', 'Grade 10 (Sophomore)', 'Grade 11 (Junior)', 'Grade 12 (Senior)'
];

const AVATARS = ['🌱', '🚀', '🔬', '🎨', '⚡', '📚', '🏆', '🌟', '🦊', '🦉'];

export default function TeenSignupPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form State
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [gradeLevel, setGradeLevel] = useState('Grade 9 (Freshman)');
  const [avatar, setAvatar] = useState('🌱');
  const [learningStyle, setLearningStyle] = useState('Visual & Reflective');
  const [studyGoal, setStudyGoal] = useState('Master high school math & physics foundations');
  const [characterId, setCharacterId] = useState('moss');
  const [familyCode, setFamilyCode] = useState('');

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      if (!displayName.trim() || !email.trim() || !password.trim()) {
        setError('Please fill out all required fields.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
    }
    setError(null);
    setStep(s => Math.min(s + 1, 3));
  };

  const handleCompleteSignup = async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/signup/teen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName,
          email,
          password,
          gradeLevel,
          avatar,
          learningStyle,
          studyGoal,
          characterId,
          familyCode: familyCode.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create teen account');
      }

      router.push('/teen');
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 via-emerald-50/20 to-stone-100 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-xl text-center mb-6">
        <Link href="/" className="inline-flex items-center gap-2 group mb-3">
          <span className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
            <Sparkles className="w-5 h-5" />
          </span>
          <span className="font-black text-xl text-stone-900 tracking-tight">LearnQuest</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-black text-stone-900">Student Sign Up & Onboarding</h1>
        <p className="mt-1 text-sm text-stone-600">
          Personalize your learning style, choose your AI companion, and start your study streak.
        </p>

        {/* Step Indicator */}
        <div className="mt-6 flex items-center justify-center gap-3">
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${step >= 1 ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-stone-600'}`}>
            <span>1</span> <span>Account</span>
          </div>
          <div className="w-6 h-0.5 bg-stone-300" />
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${step >= 2 ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-stone-600'}`}>
            <span>2</span> <span>Learning Style</span>
          </div>
          <div className="w-6 h-0.5 bg-stone-300" />
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${step >= 3 ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-stone-600'}`}>
            <span>3</span> <span>AI Companion</span>
          </div>
        </div>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-xl">
        <div className="bg-white py-8 px-6 sm:px-10 shadow-xl shadow-stone-200/50 rounded-3xl border border-stone-200/80">
          {error && (
            <div className="mb-6 bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-xs font-semibold">
              {error}
            </div>
          )}

          {/* STEP 1: Account & Profile */}
          {step === 1 && (
            <form onSubmit={handleNextStep} className="space-y-4">
              <div className="text-sm font-bold text-stone-900 pb-2 border-b border-stone-200">
                Step 1: Your Student Identity
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Pick an Avatar</label>
                <div className="flex flex-wrap gap-2">
                  {AVATARS.map((av) => (
                    <button
                      key={av}
                      type="button"
                      onClick={() => setAvatar(av)}
                      className={`w-10 h-10 rounded-xl text-xl flex items-center justify-center border transition-all ${
                        avatar === av ? 'border-emerald-500 bg-emerald-50 scale-110 shadow-sm' : 'border-stone-200 hover:border-stone-400'
                      }`}
                    >
                      {av}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Your Name / Nickname</label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Alex Rivera"
                    className="block w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">Grade Level</label>
                  <select
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(e.target.value)}
                    className="block w-full px-3 py-2.5 border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
                  >
                    {GRADE_LEVELS.map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Email or Username</label>
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex or alex@example.com"
                  className="block w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="block w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm flex items-center gap-2 shadow-md shadow-emerald-600/20"
                >
                  Continue to Learning Profile
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: Learning Style & Goals */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="text-sm font-bold text-stone-900 pb-2 border-b border-stone-200">
                Step 2: How Do You Learn Best?
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {LEARNING_STYLES.map((style) => (
                  <div
                    key={style.id}
                    onClick={() => setLearningStyle(style.id)}
                    className={`p-3.5 rounded-2xl border cursor-pointer transition-all ${
                      learningStyle === style.id ? style.activeColor : style.color
                    }`}
                  >
                    <div className="font-bold text-sm text-stone-900 mb-1">{style.title}</div>
                    <div className="text-xs text-stone-600 leading-relaxed">{style.desc}</div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Your Main Study Goal</label>
                <input
                  type="text"
                  value={studyGoal}
                  onChange={(e) => setStudyGoal(e.target.value)}
                  placeholder="e.g. Master physics problem solving & build consistent study habit"
                  className="block w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Parent Family Code <span className="text-stone-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={familyCode}
                  onChange={(e) => setFamilyCode(e.target.value)}
                  placeholder="e.g. QUEST-742 (leave blank if setting up independently)"
                  className="block w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 uppercase tracking-wider"
                />
                <p className="mt-1 text-[11px] text-stone-500">
                  If your parent gave you a family code, enter it to link your study schedule & star multipliers.
                </p>
              </div>

              <div className="pt-4 flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 border border-stone-300 hover:bg-stone-50 text-stone-700 font-semibold rounded-xl text-sm flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-sm flex items-center gap-2 shadow-md shadow-emerald-600/20"
                >
                  Choose Companion <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Companion Selection */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="text-sm font-bold text-stone-900 pb-2 border-b border-stone-200">
                Step 3: Select Your AI Study Companion
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Object.values(CHARACTERS).map((char) => {
                  const isSelected = characterId === char.id;
                  return (
                    <div
                      key={char.id}
                      onClick={() => setCharacterId(char.id)}
                      className={`p-4 rounded-2xl border cursor-pointer transition-all text-left ${
                        isSelected
                          ? 'border-emerald-500 bg-emerald-50/80 ring-2 ring-emerald-500 shadow-sm'
                          : 'border-stone-200 hover:border-emerald-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{char.avatar}</span>
                          <div>
                            <span className="font-extrabold text-sm text-stone-900">{char.name}</span>
                            <span className="block text-[11px] text-stone-500 capitalize">{char.style} tone</span>
                          </div>
                        </div>
                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-stone-600 italic">"{char.description}"</p>
                    </div>
                  );
                })}
              </div>

              {/* Summary box */}
              <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 text-xs space-y-1.5 text-stone-700">
                <div className="font-bold text-stone-900">Ready to Start Learning:</div>
                <div>• Name: <span className="font-semibold text-stone-900">{displayName}</span> ({gradeLevel})</div>
                <div>• Style: <span className="font-semibold text-stone-900">{learningStyle}</span></div>
                <div>• AI Companion: <span className="font-semibold text-stone-900">{CHARACTERS[characterId as keyof typeof CHARACTERS]?.name}</span></div>
                <div>• Auto-configured: 6 initial subjects + running notebook + star streaks</div>
              </div>

              <div className="pt-4 flex justify-between">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2 border border-stone-300 hover:bg-stone-50 text-stone-700 font-semibold rounded-xl text-sm flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  type="button"
                  onClick={handleCompleteSignup}
                  disabled={loading}
                  className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold rounded-xl text-sm flex items-center gap-2 shadow-lg shadow-emerald-600/30 disabled:opacity-50"
                >
                  {loading ? 'Creating Your Space...' : 'Launch My Notebook 🚀'}
                </button>
              </div>
            </div>
          )}

          {/* Footer note */}
          <div className="mt-8 text-center border-t border-stone-200 pt-4">
            <span className="text-xs text-stone-600">
              Already have an account?{' '}
              <Link href="/auth/login" className="font-bold text-emerald-600 hover:text-emerald-700 underline">
                Log in
              </Link>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
