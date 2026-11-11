'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Sparkles, Shield, BookOpen, KeyRound, Mail, ArrowRight, UserCheck } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState<'teen' | 'parent'>('teen');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to log in');
      }

      // Route according to user role
      if (data.user?.role === 'parent') {
        router.push('/parent');
      } else {
        router.push('/teen');
      }
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (targetRole: 'teen' | 'parent') => {
    setLoading(true);
    setError(null);
    try {
      const targetEmail = targetRole === 'teen' ? 'alex@growwithme.local' : 'jordan@growwithme.local';
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, password: 'demo1234' }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Demo login failed');
      }

      if (targetRole === 'parent') {
        router.push('/parent');
      } else {
        router.push('/teen');
      }
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-stone-50 via-emerald-50/20 to-stone-100 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center gap-2.5 group mb-4">
          <span className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform">
            <Sparkles className="w-6 h-6" />
          </span>
          <span className="font-black text-2xl text-stone-900 tracking-tight">GrowWithMe</span>
        </Link>
        <h2 className="text-2xl font-extrabold text-stone-900">Welcome Back</h2>
        <p className="mt-1.5 text-sm text-stone-600">
          Sign in to access your study notebook, companion, and focus streak.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white py-8 px-6 shadow-xl shadow-stone-200/50 rounded-3xl border border-stone-200/80 sm:px-10">
          {/* Role Tab Selector */}
          <div className="flex bg-stone-100 p-1.5 rounded-2xl mb-6">
            <button
              type="button"
              onClick={() => { setRole('teen'); setError(null); }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all ${
                role === 'teen'
                  ? 'bg-white text-emerald-700 shadow-sm border border-stone-200/60'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <BookOpen className="w-4 h-4 text-emerald-600" />
              Teen Student
            </button>
            <button
              type="button"
              onClick={() => { setRole('parent'); setError(null); }}
              className={`flex-1 py-2 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-all ${
                role === 'parent'
                  ? 'bg-white text-amber-800 shadow-sm border border-stone-200/60'
                  : 'text-stone-500 hover:text-stone-900'
              }`}
            >
              <Shield className="w-4 h-4 text-amber-600" />
              Parent Guardian
            </button>
          </div>

          {error && (
            <div className="mb-5 bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-xs font-medium">
              {error}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1.5">
                {role === 'teen' ? 'Username or Email' : 'Guardian Email'}
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={role === 'teen' ? 'alex or alex@growwithme.local' : 'parent@example.com'}
                  className="block w-full pl-10 pr-3.5 py-2.5 border border-stone-300 rounded-xl text-stone-900 text-sm placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1.5">Password</label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                  <KeyRound className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full pl-10 pr-3.5 py-2.5 border border-stone-300 rounded-xl text-stone-900 text-sm placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full flex justify-center items-center gap-2 py-3 px-4 rounded-xl text-sm font-bold text-white shadow-md transition-all ${
                role === 'teen'
                  ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                  : 'bg-amber-600 hover:bg-amber-700 shadow-amber-600/20'
              } disabled:opacity-50`}
            >
              {loading ? 'Authenticating...' : `Sign in as ${role === 'teen' ? 'Student' : 'Parent'}`}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Access */}
          <div className="mt-6 pt-6 border-t border-stone-200">
            <p className="text-center text-xs font-semibold text-stone-500 mb-3">
              Testing or Evaluation? Use 1-Click Demo Profiles:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleDemoLogin('teen')}
                disabled={loading}
                className="py-2 px-3 border border-emerald-300 bg-emerald-50/80 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <UserCheck className="w-3.5 h-3.5" />
                Alex (Teen)
              </button>
              <button
                type="button"
                onClick={() => handleDemoLogin('parent')}
                disabled={loading}
                className="py-2 px-3 border border-amber-300 bg-amber-50/80 hover:bg-amber-100 text-amber-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Shield className="w-3.5 h-3.5" />
                Jordan (Parent)
              </button>
            </div>
          </div>

          {/* Signup links */}
          <div className="mt-6 text-center space-y-2">
            <div className="text-xs text-stone-600">
              New student?{' '}
              <Link href="/auth/signup/teen" className="font-bold text-emerald-600 hover:text-emerald-700 underline">
                Create a Teen Account
              </Link>
            </div>
            <div className="text-xs text-stone-600">
              Parent or guardian?{' '}
              <Link href="/auth/signup/parent" className="font-bold text-amber-700 hover:text-amber-800 underline">
                Create a Guardian Account
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
