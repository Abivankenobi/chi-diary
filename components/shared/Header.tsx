'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import { BookOpen, Shield, Sparkles, Flame, Star, Zap } from 'lucide-react';

interface GamificationProfile {
  score: number;
  stars: number;
  currentStreak: number;
  longestStreak: number;
  level: number;
  levelTitle: string;
  studyHoursActive: boolean;
  studyHoursStatus: string;
}

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<{ id: string; role: 'teen' | 'parent'; displayName: string } | null>(null);
  const [isSwitching, setIsSwitching] = useState(false);
  const [gameProfile, setGameProfile] = useState<GamificationProfile | null>(null);

  const fetchProfile = useCallback(() => {
    fetch('/api/gamification/profile')
      .then(r => r.json())
      .then(d => {
        if (d.profile) setGameProfile(d.profile);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.json())
      .then(d => {
        if (d.user) setCurrentUser(d.user);
      })
      .catch(() => {});

    fetchProfile();

    // Listen for custom reward update events from diary/chat/study block
    const handleReward = () => fetchProfile();
    window.addEventListener('study-reward-earned', handleReward);
    return () => window.removeEventListener('study-reward-earned', handleReward);
  }, [pathname, fetchProfile]);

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
        fetchProfile();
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
    <header className="border-b border-stone-200 bg-white/95 backdrop-blur-md sticky top-0 z-50 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand & Mode */}
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <span className="font-black text-lg text-stone-900 tracking-tight">GrowWithMe</span>
              <span className="ml-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                AI Study Notebook & Focus Game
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
              Teen Notebook & Quests
            </Link>

            <Link
              href="/parent"
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 ${
                pathname.startsWith('/parent') && !pathname.startsWith('/parent/benchmark')
                  ? 'bg-amber-50 text-amber-800 font-semibold'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
              }`}
            >
              <Shield className="w-4 h-4 text-amber-600" />
              Parent Manager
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

        {/* Gamification HUD & Role Switcher */}
        <div className="flex items-center gap-3">
          {/* Gamification Counters */}
          {gameProfile && (
            <div className="hidden sm:flex items-center gap-2 bg-stone-50 border border-stone-200/80 px-2.5 py-1 rounded-xl text-xs font-semibold">
              {/* Study Hours Active Pill */}
              {gameProfile.studyHoursActive ? (
                <div
                  title="Parent Mandated Study Hours Active! 2x Star Multiplier & Streak Bonus enabled."
                  className="flex items-center gap-1 text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-lg border border-emerald-300 animate-pulse cursor-help"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                  <span className="font-bold">Study Hours 2x</span>
                </div>
              ) : (
                <div
                  title="Outside parent mandated study hours."
                  className="flex items-center gap-1 text-stone-500 bg-stone-100 px-2 py-0.5 rounded-lg"
                >
                  <Zap className="w-3 h-3 text-stone-400" />
                  <span className="text-[11px]">Off-Hours</span>
                </div>
              )}

              {/* Stars */}
              <div
                title="Earn stars by completing study sessions and notebook reflections"
                className="flex items-center gap-1 text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200"
              >
                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                <span>{gameProfile.stars}</span>
              </div>

              {/* Streaks */}
              <div
                title="Daily Study Streak: keep studying during mandated hours to build your streak!"
                className="flex items-center gap-1 text-orange-700 bg-orange-50 px-2 py-0.5 rounded-lg border border-orange-200"
              >
                <Flame className="w-3.5 h-3.5 text-orange-500 fill-orange-400 animate-bounce" />
                <span>{gameProfile.currentStreak}d</span>
              </div>
            </div>
          )}

          {/* User Profile & Role Switcher */}
          <div className="flex items-center gap-2">
            <Link
              href={isTeen ? '/teen/profile' : '/parent/profile'}
              title="View & Edit Profile"
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 shadow-sm transition-all group"
            >
              <span className="text-base group-hover:scale-110 transition-transform">
                {(currentUser as any)?.avatar || (isTeen ? '🌱' : '🛡️')}
              </span>
              <span className="hidden sm:inline">
                {currentUser?.displayName || (isTeen ? 'Alex' : 'Jordan')}
              </span>
            </Link>

            <div className="flex items-center bg-stone-100 p-1 rounded-xl border border-stone-200">
              <button
                onClick={() => switchRole('teen')}
                disabled={isSwitching}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
                  isTeen
                    ? 'bg-white text-emerald-700 shadow-sm border border-stone-200/60'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="hidden sm:inline">Teen</span>
              </button>

              <button
                onClick={() => switchRole('parent')}
                disabled={isSwitching}
                className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
                  !isTeen
                    ? 'bg-white text-amber-800 shadow-sm border border-stone-200/60'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                <span className="hidden sm:inline">Parent</span>
              </button>
            </div>

            <Link
              href="/auth/login"
              title="Sign in with different profile or sign up"
              className="text-xs font-bold text-stone-600 hover:text-stone-900 bg-stone-100/80 hover:bg-stone-200/70 border border-stone-200/80 px-2.5 py-1 rounded-xl transition-colors hidden md:inline-flex"
            >
              Accounts
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
