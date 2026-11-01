'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { BookOpen, Shield, Sparkles, User, Settings, ArrowLeftRight } from 'lucide-react';

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<{ id: string; role: 'teen' | 'parent'; displayName: string } | null>(null);
  const [isSwitching, setIsSwitching] = useState(false);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.json())
      .then(d => {
        if (d.user) setCurrentUser(d.user);
      })
      .catch(() => {});
  }, [pathname]);

  const switchRole = async (targetRole: 'teen' | 'parent') => {
    setIsSwitching(true);
    try {
      const res = await fetch('/api/auth/switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: targetRole }),
      });
      const data = await res.json();
      if (data.success) {
        setCurrentUser(data.user);
        if (targetRole === 'parent') {
          router.push('/parent');
        } else {
          router.push('/teen');
        }
      }
    } finally {
      setIsSwitching(false);
    }
  };

  const isTeen = currentUser?.role === 'teen';

  return (
    <header className="border-b border-stone-200 bg-white/90 backdrop-blur-md sticky top-0 z-50 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand & Mode */}
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <span className="font-bold text-lg text-stone-900 tracking-tight">ChiDiary</span>
              <span className="ml-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                CHI Prototype
              </span>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 ml-6 pl-6 border-l border-stone-200">
            <Link
              href="/teen"
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                pathname.startsWith('/teen')
                  ? 'bg-emerald-50 text-emerald-700 font-semibold'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
              }`}
            >
              <BookOpen className="w-4 h-4 text-emerald-600" />
              Teen Diary & Chat
            </Link>

            <Link
              href="/parent"
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                pathname.startsWith('/parent')
                  ? 'bg-amber-50 text-amber-800 font-semibold'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
              }`}
            >
              <Shield className="w-4 h-4 text-amber-600" />
              Parent Policy Manager
            </Link>

            <Link
              href="/parent/benchmark"
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                pathname.startsWith('/parent/benchmark')
                  ? 'bg-indigo-50 text-indigo-700 font-semibold'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
              }`}
            >
              <Sparkles className="w-4 h-4 text-indigo-600" />
              RQ1/RQ2 Benchmark
            </Link>
          </nav>
        </div>

        {/* User Identity & Role Switcher */}
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-stone-100 p-1 rounded-xl border border-stone-200">
            <button
              onClick={() => switchRole('teen')}
              disabled={isSwitching}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                isTeen
                  ? 'bg-white text-emerald-700 shadow-sm border border-stone-200/60'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Teen (Alex)
            </button>

            <button
              onClick={() => switchRole('parent')}
              disabled={isSwitching}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                !isTeen
                  ? 'bg-white text-amber-800 shadow-sm border border-stone-200/60'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              Parent (Jordan)
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
