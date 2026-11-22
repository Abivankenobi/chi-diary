'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Sparkles, Shield, BookOpen, KeyRound, Mail, ArrowRight, UserCheck } from 'lucide-react';
import Button from '@/components/ui/Button';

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
      const targetEmail = targetRole === 'teen' ? 'alex@learnquest.local' : 'jordan@learnquest.local';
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
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-flex items-center gap-2.5 group mb-4">
          <span className="w-12 h-12 rounded-2xl bg-[#15803D] flex items-center justify-center text-white shadow-sm border-b-4 border-[#14532D] group-hover:scale-105 transition-transform">
            <Sparkles className="w-6 h-6" />
          </span>
          <span className="font-heading font-black text-2xl text-stone-900 tracking-tight">LearnQuest</span>
        </Link>
        <h1 className="text-2xl font-heading font-black text-stone-900">Welcome Back</h1>
        <p className="mt-1 text-sm text-stone-600 font-medium">
          Sign in to access your study notebook, companion, and focus streak.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white py-8 px-6 shadow-sm rounded-3xl border-2 border-stone-200/90 sm:px-10">
          {/* Role Tab Selector */}
          <div className="flex bg-stone-100 p-1.5 rounded-2xl mb-6 border border-stone-200">
            <button
              type="button"
              onClick={() => { setRole('teen'); setError(null); }}
              className={`flex-1 py-2.5 text-xs font-heading font-bold rounded-xl flex items-center justify-center gap-2 transition-all min-h-[44px] ${
                role === 'teen'
                  ? 'bg-white text-[#15803D] shadow-xs border-2 border-stone-200'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <BookOpen className="w-4 h-4 text-[#15803D]" />
              Teen Student
            </button>
            <button
              type="button"
              onClick={() => { setRole('parent'); setError(null); }}
              className={`flex-1 py-2.5 text-xs font-heading font-bold rounded-xl flex items-center justify-center gap-2 transition-all min-h-[44px] ${
                role === 'parent'
                  ? 'bg-white text-[#92400E] shadow-xs border-2 border-stone-200'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Shield className="w-4 h-4 text-[#D97706]" />
              Parent Guardian
            </button>
          </div>

          {error && (
            <div className="mb-5 bg-rose-50 border-2 border-rose-200 text-rose-800 px-4 py-3 rounded-xl text-xs font-semibold">
              {error}
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-heading font-bold text-stone-700 mb-1.5">
                {role === 'teen' ? 'Username or Email' : 'Guardian Email'}
              </label>
              <div className="relative rounded-xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-500">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type={role === 'teen' ? 'text' : 'email'}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={role === 'teen' ? 'alex or alex@learnquest.local' : 'jordan@learnquest.local'}
                  className="block w-full pl-10 pr-3.5 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 text-xs font-medium placeholder-stone-400 focus:outline-none focus:border-[#15803D] focus:ring-1 focus:ring-[#15803D] min-h-[44px]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-heading font-bold text-stone-700 mb-1.5">Password</label>
              <div className="relative rounded-xl">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-500">
                  <KeyRound className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full pl-10 pr-3.5 py-2.5 bg-stone-50 border-2 border-stone-200 rounded-xl text-stone-900 text-xs font-medium placeholder-stone-400 focus:outline-none focus:border-[#15803D] focus:ring-1 focus:ring-[#15803D] min-h-[44px]"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              variant={role === 'teen' ? 'primary' : 'reward'}
              size="lg"
              className="w-full shadow-sm mt-2"
            >
              {loading ? 'Authenticating...' : `Sign In as ${role === 'teen' ? 'Student' : 'Parent'}`}
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </Button>
          </form>

          {/* Quick Demo Access */}
          <div className="mt-6 pt-6 border-t-2 border-stone-100">
            <p className="text-center text-xs font-heading font-bold text-stone-600 mb-3">
              Testing or Evaluation? Use 1-Click Demo Profiles:
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleDemoLogin('teen')}
                disabled={loading}
                className="py-2.5 px-3 border-2 border-[#86EFAC] bg-[#DCFCE7] hover:bg-emerald-200 text-[#166534] rounded-xl text-xs font-heading font-black flex items-center justify-center gap-1.5 transition-colors min-h-[44px]"
              >
                <UserCheck className="w-4 h-4" />
                Alex (Teen)
              </button>
              <button
                type="button"
                onClick={() => handleDemoLogin('parent')}
                disabled={loading}
                className="py-2.5 px-3 border-2 border-[#FCD34D] bg-[#FEF3C7] hover:bg-amber-200 text-[#92400E] rounded-xl text-xs font-heading font-black flex items-center justify-center gap-1.5 transition-colors min-h-[44px]"
              >
                <Shield className="w-4 h-4" />
                Jordan (Parent)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
