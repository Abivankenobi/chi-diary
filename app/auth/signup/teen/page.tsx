'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Sparkles, ArrowRight, ArrowLeft, Check } from 'lucide-react';
import Button from '@/components/ui/Button';
import { CHARACTERS } from '@/lib/characters';

const LEARNING_STYLES = [
  {
    id: 'Visual & Reflective',
    title: '🌿 Visual & Reflective',
    desc: 'Learns best through diagrams, conceptual mind maps, and calm, mindful reflections.',
    color: 'border-2 border-emerald-200 bg-emerald-50/40 hover:bg-emerald-50',
    activeColor: 'border-2 border-[#15803D] bg-[#DCFCE7] shadow-xs',
  },
  {
    id: 'Analytical & Structured',
    title: '🔬 Analytical & Structured',
    desc: 'Step-by-step logic, formula derivations, proof breakdowns, and rigorous problem sets.',
    color: 'border-2 border-blue-200 bg-blue-50/40 hover:bg-blue-50',
    activeColor: 'border-2 border-blue-600 bg-blue-100/70 shadow-xs',
  },
  {
    id: 'Fast-Paced & Energetic',
    title: '⚡ Fast-Paced & Energetic',
    desc: 'Quick concept sprints, rapid diagnostic quizzes, and gamified streak boosts.',
    color: 'border-2 border-amber-200 bg-amber-50/40 hover:bg-amber-50',
    activeColor: 'border-2 border-amber-600 bg-[#FEF3C7] shadow-xs',
  },
  {
    id: 'Creative & Storyteller',
    title: '🌌 Creative & Storyteller',
    desc: 'Rich analogies, real-world historical contexts, metaphors, and narrative explanations.',
    color: 'border-2 border-purple-200 bg-purple-50/40 hover:bg-purple-50',
    activeColor: 'border-2 border-purple-600 bg-purple-100/70 shadow-xs',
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
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-xl text-center mb-6">
        <Link href="/" className="inline-flex items-center gap-2.5 group mb-3">
          <span className="w-10 h-10 rounded-xl bg-[#15803D] border-b-4 border-[#14532D] flex items-center justify-center text-white shadow-2xs group-hover:scale-105 transition-transform">
            <Sparkles className="w-5 h-5" />
          </span>
          <span className="font-heading font-black text-xl text-stone-900 tracking-tight">LearnQuest</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-heading font-black text-stone-900">Student Sign Up & Onboarding</h1>
        <p className="mt-1 text-xs text-stone-600 font-medium">
          Personalize your learning style, choose your AI companion, and start your study streak.
        </p>

        {/* Step Indicator */}
        <div className="mt-6 flex items-center justify-center gap-2.5">
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-heading font-bold ${step >= 1 ? 'bg-[#15803D] text-white' : 'bg-stone-200 text-stone-600'}`}>
            <span>1</span> <span>Account</span>
          </div>
          <div className="w-6 h-0.5 bg-stone-300" />
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-heading font-bold ${step >= 2 ? 'bg-[#15803D] text-white' : 'bg-stone-200 text-stone-600'}`}>
            <span>2</span> <span>Learning Style</span>
          </div>
          <div className="w-6 h-0.5 bg-stone-300" />
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-heading font-bold ${step >= 3 ? 'bg-[#15803D] text-white' : 'bg-stone-200 text-stone-600'}`}>
            <span>3</span> <span>AI Companion</span>
          </div>
        </div>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-xl">
        <div className="bg-white py-8 px-6 sm:px-10 shadow-sm rounded-3xl border-2 border-stone-200/90">
          {error && (
            <div className="mb-6 bg-rose-50 border-2 border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-xs font-semibold">
              {error}
            </div>
          )}

          {/* STEP 1: Account & Profile */}
          {step === 1 && (
            <form onSubmit={handleNextStep} className="space-y-4">
              <div className="text-xs font-heading font-bold uppercase tracking-wider text-stone-600 pb-2 border-b-2 border-stone-100">
                Step 1: Your Student Identity
              </div>

              <div>
                <label className="block text-xs font-heading font-bold text-stone-700 mb-2">Pick an Avatar</label>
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
                  <label className="block text-xs font-heading font-bold text-stone-700 mb-1">Your Name / Nickname</label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Alex Rivera"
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

              <div>
                <label className="block text-xs font-heading font-bold text-stone-700 mb-1">Email or Username</label>
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex or alex@example.com"
                  className="block w-full px-3.5 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 text-xs font-medium focus:outline-none focus:border-[#15803D] min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-heading font-bold text-stone-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="block w-full px-3.5 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 text-xs font-medium focus:outline-none focus:border-[#15803D] min-h-[44px]"
                />
              </div>

              <div className="pt-3 flex justify-end">
                <Button type="submit" variant="primary" size="md">
                  Continue to Learning Profile
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </div>
            </form>
          )}

          {/* STEP 2: Learning Style & Goals */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="text-xs font-heading font-bold uppercase tracking-wider text-stone-600 pb-2 border-b-2 border-stone-100">
                Step 2: How Do You Learn Best?
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {LEARNING_STYLES.map((style) => (
                  <div
                    key={style.id}
                    onClick={() => setLearningStyle(style.id)}
                    className={`p-3.5 rounded-2xl cursor-pointer transition-all ${
                      learningStyle === style.id ? style.activeColor : style.color
                    }`}
                  >
                    <div className="font-heading font-black text-xs text-stone-900 mb-1">{style.title}</div>
                    <div className="text-xs text-stone-600 font-medium leading-relaxed">{style.desc}</div>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-heading font-bold text-stone-700 mb-1">Your Main Study Goal</label>
                <input
                  type="text"
                  value={studyGoal}
                  onChange={(e) => setStudyGoal(e.target.value)}
                  placeholder="e.g. Master physics problem solving & build consistent study habit"
                  className="block w-full px-3.5 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 text-xs font-medium focus:outline-none focus:border-[#15803D] min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-heading font-bold text-stone-700 mb-1">
                  Parent Family Code <span className="text-stone-500 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={familyCode}
                  onChange={(e) => setFamilyCode(e.target.value)}
                  placeholder="e.g. QUEST-742 (leave blank if setting up independently)"
                  className="block w-full px-3.5 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 text-xs font-bold focus:outline-none focus:border-[#15803D] uppercase tracking-wider min-h-[44px]"
                />
                <p className="mt-1 text-[11px] text-stone-500 font-medium">
                  If your parent gave you a family code, enter it to link your study schedule & star multipliers.
                </p>
              </div>

              <div className="pt-3 flex justify-between items-center">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 border-2 border-stone-200 hover:bg-stone-50 text-stone-700 font-heading font-bold rounded-xl text-xs flex items-center gap-1.5 min-h-[44px]"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <Button
                  type="button"
                  onClick={() => setStep(3)}
                  variant="primary"
                  size="md"
                >
                  Choose Companion <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: Companion Selection */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="text-xs font-heading font-bold uppercase tracking-wider text-stone-600 pb-2 border-b-2 border-stone-100">
                Step 3: Select Your AI Study Companion
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Object.values(CHARACTERS).map((char) => {
                  const isSelected = characterId === char.id;
                  return (
                    <div
                      key={char.id}
                      onClick={() => setCharacterId(char.id)}
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all text-left ${
                        isSelected
                          ? 'border-[#15803D] bg-[#DCFCE7] shadow-xs'
                          : 'border-stone-200 hover:border-emerald-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5">
                          <span className="text-2xl">{char.avatar}</span>
                          <div>
                            <span className="font-heading font-black text-sm text-stone-900">{char.name}</span>
                            <span className="block text-[11px] text-stone-600 font-medium capitalize">{char.style} tone</span>
                          </div>
                        </div>
                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-[#15803D] text-white flex items-center justify-center">
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-stone-700 italic font-medium leading-relaxed">&quot;{char.description}&quot;</p>
                    </div>
                  );
                })}
              </div>

              {/* Summary box */}
              <div className="bg-stone-50 border-2 border-stone-200 rounded-2xl p-4 text-xs space-y-1.5 text-stone-700 font-medium">
                <div className="font-heading font-black text-stone-900">Ready to Start Learning:</div>
                <div>• Name: <span className="font-bold text-stone-900">{displayName}</span> ({gradeLevel})</div>
                <div>• Style: <span className="font-bold text-stone-900">{learningStyle}</span></div>
                <div>• AI Companion: <span className="font-bold text-stone-900">{CHARACTERS[characterId as keyof typeof CHARACTERS]?.name}</span></div>
                <div>• Auto-configured: 6 initial subjects + running notebook + star streaks</div>
              </div>

              <div className="pt-3 flex justify-between items-center">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-4 py-2 border-2 border-stone-200 hover:bg-stone-50 text-stone-700 font-heading font-bold rounded-xl text-xs flex items-center gap-1.5 min-h-[44px]"
                >
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <Button
                  type="button"
                  onClick={handleCompleteSignup}
                  disabled={loading}
                  variant="primary"
                  size="md"
                >
                  {loading ? 'Creating Your Space...' : 'Launch My Notebook 🚀'}
                </Button>
              </div>
            </div>
          )}

          {/* Footer note */}
          <div className="mt-8 text-center border-t-2 border-stone-100 pt-4">
            <span className="text-xs text-stone-600 font-medium">
              Already have an account?{' '}
              <Link href="/auth/login" className="font-heading font-bold text-[#15803D] hover:underline">
                Log in
              </Link>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
