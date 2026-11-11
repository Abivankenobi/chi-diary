'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Sparkles, Shield, ArrowRight, ArrowLeft, Clock, CheckCircle2, UserPlus, Lock } from 'lucide-react';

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
    <div className="min-h-screen bg-gradient-to-b from-stone-50 via-amber-50/20 to-stone-100 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-xl text-center mb-6">
        <Link href="/" className="inline-flex items-center gap-2 group mb-3">
          <span className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center text-white shadow-md shadow-amber-500/20 group-hover:scale-105 transition-transform">
            <Shield className="w-5 h-5" />
          </span>
          <span className="font-black text-xl text-stone-900 tracking-tight">GrowWithMe</span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-black text-stone-900">Guardian Sign Up & Setup</h1>
        <p className="mt-1 text-sm text-stone-600">
          Establish natural-language boundaries, set mandated study hours, and monitor learning progress.
        </p>

        {/* Step Indicator */}
        <div className="mt-6 flex items-center justify-center gap-3">
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${step >= 1 ? 'bg-amber-700 text-white' : 'bg-stone-200 text-stone-600'}`}>
            <span>1</span> <span>Guardian Account</span>
          </div>
          <div className="w-6 h-0.5 bg-stone-300" />
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${step >= 2 ? 'bg-amber-700 text-white' : 'bg-stone-200 text-stone-600'}`}>
            <span>2</span> <span>Teen Setup</span>
          </div>
          <div className="w-6 h-0.5 bg-stone-300" />
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${step >= 3 ? 'bg-amber-700 text-white' : 'bg-stone-200 text-stone-600'}`}>
            <span>3</span> <span>Study Focus</span>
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

          {/* STEP 1: Guardian Account */}
          {step === 1 && (
            <form onSubmit={handleNextStep} className="space-y-4">
              <div className="text-sm font-bold text-stone-900 pb-2 border-b border-stone-200">
                Step 1: Guardian Credentials
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Your Full Name</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Jordan Rivera"
                  className="block w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="parent@example.com"
                  className="block w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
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
                  className="block w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-sm flex items-center gap-2 shadow-md shadow-amber-600/20"
                >
                  Continue to Teen Setup
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: Child Profile */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="text-sm font-bold text-stone-900 pb-2 border-b border-stone-200">
                Step 2: Add Your Teen's Profile
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Teen Child's Name <span className="text-stone-400 font-normal">(Optional - can link later via family code)</span>
                </label>
                <input
                  type="text"
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  placeholder="e.g. Alex"
                  className="block w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Grade Level</label>
                <select
                  value={childGrade}
                  onChange={(e) => setChildGrade(e.target.value)}
                  className="block w-full px-3 py-2.5 border border-stone-300 rounded-xl text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white"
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

              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900">
                <span className="font-bold">✨ Automatic Family Code:</span> When you sign up, an exclusive 6-character Family Link Code will be created. Your teen can use this code anytime to join your family supervision circle.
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
                  className="px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-sm flex items-center gap-2 shadow-md shadow-amber-600/20"
                >
                  Focus & Boundaries <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Supervision & Confirmation */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="text-sm font-bold text-stone-900 pb-2 border-b border-stone-200">
                Step 3: Initial Policy & Focus Hours
              </div>

              <div className="space-y-3">
                <div className="p-4 bg-stone-50 border border-stone-200 rounded-2xl flex items-start gap-3">
                  <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-xs text-stone-900">Default Mandated Study Hours</div>
                    <div className="text-xs text-stone-600 mt-0.5">
                      Mon–Fri from 4:00 PM to 7:00 PM. During these hours, study sessions grant a <strong>2x Star Bonus</strong> and increment daily study streaks.
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-stone-50 border border-stone-200 rounded-2xl flex items-start gap-3">
                  <Shield className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-xs text-stone-900">Pre-Configured Academic Boundary</div>
                    <div className="text-xs text-stone-600 mt-0.5">
                      The AI companion will explain concepts and offer hints, but will <em>refuse to write full submission-ready essays or problem solutions</em>. Disallowed prompts redirect to a friendly mentor explanation.
                    </div>
                  </div>
                </div>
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
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-extrabold rounded-xl text-sm flex items-center gap-2 shadow-lg shadow-amber-600/30 disabled:opacity-50"
                >
                  {loading ? 'Creating Dashboard...' : 'Launch Guardian Dashboard 🛡️'}
                </button>
              </div>
            </div>
          )}

          {/* Footer note */}
          <div className="mt-8 text-center border-t border-stone-200 pt-4">
            <span className="text-xs text-stone-600">
              Already have an account?{' '}
              <Link href="/auth/login" className="font-bold text-amber-700 hover:text-amber-800 underline">
                Log in
              </Link>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
