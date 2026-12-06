'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import { BookOpen, Shield, Sparkles, Flame, Star, Zap, User } from 'lucide-react';
import StatPill from '@/components/ui/StatPill';

interface GamificationProfile {
  score: number;
  stars: number;
  currentStreak: number;
  longestStreak: number;
  level: number;
  levelTitle: string;
  studyHoursActive: boolean;
  studyHoursStatus: string;
  studySchedule?: {
    bonusStarMultiplier?: number;
  };
}

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<{ id: string; role: 'teen' | 'parent'; displayName: string; avatar?: string } | null>(null);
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

    const handleReward = () => fetchProfile();
    window.addEventListener('study-reward-earned', handleReward);
    window.addEventListener('learning-progress-updated', handleReward);
    window.addEventListener('notebook-entry-created', handleReward);
    return () => {
      window.removeEventListener('study-reward-earned', handleReward);
      window.removeEventListener('learning-progress-updated', handleReward);
      window.removeEventListener('notebook-entry-created', handleReward);
    };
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
    <header className="sticky top-0 z-50 h-14 bg-white/95 backdrop-blur-md border-b-2 border-stone-200 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-4">
        {/* Brand & Left Navigation */}
        <div className="flex items-center gap-3 shrink-0">
          <Link href="/" className="flex items-center gap-2.5 group select-none">
            <span className="w-9 h-9 rounded-xl bg-[#15803D] flex items-center justify-center text-white shadow-sm border-b-2 border-[#14532D] group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5 text-white" aria-hidden="true" />
            </span>
            <div className="flex flex-col">
              <span className="font-heading font-black text-lg text-[#1F2937] tracking-tight leading-none">
                LearnQuest
              </span>
              <span className="sr-only lg:not-sr-only lg:inline-block text-[11px] font-sans font-semibold text-[#4B5563] mt-0.5">
                AI Study Notebook & Focus Game
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 ml-4 pl-4 border-l-2 border-stone-200" aria-label="Main Navigation">
            <Link
              href="/teen"
              className={`px-3 py-1.5 rounded-xl text-xs font-heading font-bold transition-colors flex items-center gap-1.5 ${
                pathname.startsWith('/teen')
                  ? 'bg-[#DCFCE7] text-[#166534] border border-[#86EFAC]'
                  : 'text-[#4B5563] hover:text-[#1F2937] hover:bg-stone-100'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
              Teen Notebook & Quests
            </Link>

            <Link
              href="/parent"
              className={`px-3 py-1.5 rounded-xl text-xs font-heading font-bold transition-colors flex items-center gap-1.5 ${
                pathname.startsWith('/parent') && !pathname.startsWith('/parent/benchmark')
                  ? 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]'
                  : 'text-[#4B5563] hover:text-[#1F2937] hover:bg-stone-100'
              }`}
            >
              <Shield className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
              Parent Manager
            </Link>

            <Link
              href="/parent/benchmark"
              className={`px-3 py-1.5 rounded-xl text-xs font-heading font-bold transition-colors flex items-center gap-1.5 ${
                pathname.startsWith('/parent/benchmark')
                  ? 'bg-[#EDE9FE] text-[#5B21B6] border border-[#C4B5FD]'
                  : 'text-[#4B5563] hover:text-[#1F2937] hover:bg-stone-100'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-[#7C3AED]" aria-hidden="true" />
              RQ1/RQ2 Benchmark
            </Link>
          </nav>
        </div>

        {/* Right Area: Stat Pills & Role Toggle */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Stat Pills (Streak, Stars, Study Hours) */}
          {gameProfile && (
            <div className="hidden sm:flex items-center gap-2">
              <StatPill
                type="study-hours"
                value={gameProfile.studyHoursActive ? `${gameProfile.studySchedule?.bonusStarMultiplier || 2}x Active` : 'Off-Hours'}
                active={gameProfile.studyHoursActive}
                title={gameProfile.studyHoursActive ? `Mandated study hours active! ${gameProfile.studySchedule?.bonusStarMultiplier || 2}x stars enabled.` : 'Off-hours mode.'}
              />
              <StatPill
                type="stars"
                value={gameProfile.stars}
                title="Earn stars by completing study sessions and quizzes"
              />
              <StatPill
                type="streak"
                value={`${gameProfile.currentStreak}d`}
                title="Daily study streak"
              />
            </div>
          )}

          {/* Profile Badge Link */}
          <Link
            href={isTeen ? '/teen/profile' : '/parent/profile'}
            title="View & Edit Profile"
            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-heading font-bold rounded-xl border-2 border-stone-200 bg-white hover:bg-stone-50 text-[#1F2937] transition-all shrink-0"
          >
            <span className="text-sm">
              {currentUser?.avatar || (isTeen ? '🌱' : '🛡️')}
            </span>
            <span className="hidden md:inline font-bold">
              {currentUser?.displayName || (isTeen ? 'Alex' : 'Jordan')}
            </span>
          </Link>

          {/* Role Switcher (Compact Segmented Control) */}
          <div className="flex items-center bg-stone-100 p-1 rounded-xl border border-stone-200 shrink-0">
            <button
              type="button"
              onClick={() => switchRole('teen')}
              disabled={isSwitching}
              aria-label="Switch to Teen mode"
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-heading font-bold rounded-lg transition-all ${
                isTeen
                  ? 'bg-white text-[#166534] shadow-xs border border-stone-200'
                  : 'text-[#4B5563] hover:text-[#1F2937]'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-[#22C55E]"></span>
              <span className="hidden xs:inline">Teen</span>
            </button>

            <button
              type="button"
              onClick={() => switchRole('parent')}
              disabled={isSwitching}
              aria-label="Switch to Parent mode"
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-heading font-bold rounded-lg transition-all ${
                !isTeen
                  ? 'bg-white text-[#92400E] shadow-xs border border-stone-200'
                  : 'text-[#4B5563] hover:text-[#1F2937]'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-[#F59E0B]"></span>
              <span className="hidden xs:inline">Parent</span>
            </button>
          </div>

          {/* Account Login Link */}
          <Link
            href="/auth/login"
            title="Sign in with different profile or sign up"
            className="text-xs font-heading font-bold text-[#4B5563] hover:text-[#1F2937] bg-stone-100 hover:bg-stone-200/70 border border-stone-200 px-2.5 py-1 rounded-xl transition-colors hidden md:inline-flex"
          >
            Accounts
          </Link>
        </div>
      </div>
    </header>
  );
}
