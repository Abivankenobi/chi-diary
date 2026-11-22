'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shield, ArrowRight, ArrowLeft, Clock } from 'lucide-react';
import Button from '@/components/ui/Button';

export default function ParentSignupPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Parent account form state
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [avatar, setAvatar] = useState('🛡️');

  // Child setup state
  const [childName, setChildName] = useState('');
  const [childGrade, setChildGrade] = useState('Grade 9 (Freshman)');
  const [supervisionMode, setSupervisionMode] = useState('Balanced Guidance');

  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) {
      if (!displayName.trim() || !email.trim() || !password.trim()) {
        setError('Please fill in your guardian name, email, and password.');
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
      const res = await fetch('/api/auth/signup/parent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName,
          email,
          password,
          avatar,
          childName: childName.trim() || undefined,
          childGrade,
          supervisionMode,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create parent account');
      }

      router.push('/parent');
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
          <span className="w-10 h-10 rounded-xl bg-[#FEF3C7] border-2 border-[#FCD34D] flex items-center justify-center text-[#92400E] shadow-2xs group-hover:scale-105 transition-transform">
            <Shield className="w-5 h-5 text-[#B45309]" />
          </span>
          <span className="font-heading font-black text-xl text-stone-900 tracking-tight">LearnQuest</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-heading font-black text-stone-900">Guardian Sign Up & Setup</h1>
        <p className="mt-1 text-xs text-stone-600 font-medium">
          Establish natural-language boundaries, set mandated study hours, and monitor learning progress.
        </p>

        {/* Step Indicator */}
        <div className="mt-6 flex items-center justify-center gap-2.5">
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-heading font-bold ${step >= 1 ? 'bg-[#92400E] text-white' : 'bg-stone-200 text-stone-600'}`}>
            <span>1</span> <span>Guardian Account</span>
          </div>
          <div className="w-6 h-0.5 bg-stone-300" />
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-heading font-bold ${step >= 2 ? 'bg-[#92400E] text-white' : 'bg-stone-200 text-stone-600'}`}>
            <span>2</span> <span>Teen Setup</span>
          </div>
          <div className="w-6 h-0.5 bg-stone-300" />
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-heading font-bold ${step >= 3 ? 'bg-[#92400E] text-white' : 'bg-stone-200 text-stone-600'}`}>
            <span>3</span> <span>Study Focus</span>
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

          {/* STEP 1: Guardian Account */}
          {step === 1 && (
            <form onSubmit={handleNextStep} className="space-y-4">
              <div className="text-xs font-heading font-bold uppercase tracking-wider text-stone-600 pb-2 border-b-2 border-stone-100">
                Step 1: Guardian Credentials
              </div>

              <div>
                <label className="block text-xs font-heading font-bold text-stone-700 mb-1">Your Full Name</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Jordan Rivera"
                  className="block w-full px-3.5 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 text-xs font-medium focus:outline-none focus:border-[#D97706] min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-heading font-bold text-stone-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="parent@example.com"
                  className="block w-full px-3.5 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 text-xs font-medium focus:outline-none focus:border-[#D97706] min-h-[44px]"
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
                  className="block w-full px-3.5 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 text-xs font-medium focus:outline-none focus:border-[#D97706] min-h-[44px]"
                />
              </div>

              <div className="pt-3 flex justify-end">
                <Button type="submit" variant="reward" size="md">
                  Continue to Teen Setup
                  <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </div>
            </form>
          )}

          {/* STEP 2: Child Profile */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="text-xs font-heading font-bold uppercase tracking-wider text-stone-600 pb-2 border-b-2 border-stone-100">
                Step 2: Add Your Teen&apos;s Profile
              </div>

              <div>
                <label className="block text-xs font-heading font-bold text-stone-700 mb-1">
                  Teen Child&apos;s Name <span className="text-stone-500 font-normal">(Optional - can link later via family code)</span>
                </label>
                <input
                  type="text"
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  placeholder="e.g. Alex"
                  className="block w-full px-3.5 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 text-xs font-medium focus:outline-none focus:border-[#D97706] min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-xs font-heading font-bold text-stone-700 mb-1">Grade Level</label>
                <select
                  value={childGrade}
                  onChange={(e) => setChildGrade(e.target.value)}
                  className="block w-full px-3 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 text-xs font-bold focus:outline-none focus:border-[#D97706] min-h-[44px]"
                >
                  <option value="Grade 6">Grade 6</option>
                  <option value="Grade 7">Grade 7</option>
                  <option value="Grade 8">Grade 8</option>
                  <option value="Grade 9 (Freshman)">Grade 9 (Freshman)</option>
                  <option value="Grade 10 (Sophomore)">Grade 10 (Sophomore)</option>
                  <option value="Grade 11 (Junior)">Grade 11 (Junior)</option>
                  <option value="Grade 12 (Senior)">Grade 12 (Senior)</option>
                </select>
              </div>

              <div className="p-4 bg-[#FEF3C7] border-2 border-[#FCD34D] rounded-2xl text-xs text-[#92400E] font-medium leading-relaxed">
                <span className="font-heading font-bold">✨ Automatic Family Code:</span> When you sign up, an exclusive 6-character Family Link Code will be created. Your teen can use this code anytime to join your family supervision circle.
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
                  variant="reward"
                  size="md"
                >
                  Focus & Boundaries <ArrowRight className="w-4 h-4 ml-1.5" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: Supervision & Confirmation */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="text-xs font-heading font-bold uppercase tracking-wider text-stone-600 pb-2 border-b-2 border-stone-100">
                Step 3: Initial Policy & Focus Hours
              </div>

              <div className="space-y-3">
                <div className="p-4 bg-stone-50 border-2 border-stone-200 rounded-2xl flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-heading font-bold text-xs text-stone-900">Default Mandated Study Hours</div>
                    <div className="text-xs text-stone-600 mt-0.5 font-medium leading-relaxed">
                      Mon–Fri from 4:00 PM to 7:00 PM. During these hours, study sessions grant a <strong className="text-[#92400E]">2x Star Bonus</strong> and increment daily study streaks.
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-stone-50 border-2 border-stone-200 rounded-2xl flex items-start gap-3">
                  <Shield className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-heading font-bold text-xs text-stone-900">Pre-Configured Academic Boundary</div>
                    <div className="text-xs text-stone-600 mt-0.5 font-medium leading-relaxed">
                      The AI companion will explain concepts and offer hints, but will <em>refuse to write full submission-ready essays or problem solutions</em>. Disallowed prompts redirect to a friendly mentor explanation.
                    </div>
                  </div>
                </div>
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
                  {loading ? 'Creating Dashboard...' : 'Launch Guardian Dashboard 🛡️'}
                </Button>
              </div>
            </div>
          )}

          {/* Footer note */}
          <div className="mt-8 text-center border-t-2 border-stone-100 pt-4">
            <span className="text-xs text-stone-600 font-medium">
              Already have an account?{' '}
              <Link href="/auth/login" className="font-heading font-bold text-[#92400E] hover:underline">
                Log in
              </Link>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
