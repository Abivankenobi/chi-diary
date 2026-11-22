import Link from 'next/link';
import { Sparkles, BookOpen, Shield, Layers, Star, AlertTriangle, Compass, CheckCircle2, Flame, ArrowRight } from 'lucide-react';
import Header from '@/components/shared/Header';
import Button from '@/components/ui/Button';

export default function Home() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
      <Header />

      <main id="main-content" className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 flex flex-col justify-center">
        {/* Hero Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Hero Content (Left-aligned on desktop, centered on mobile) */}
          <div className="lg:col-span-7 text-center lg:text-left space-y-5">
            {/* Neutral Small Chip */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-stone-100 text-[#374151] border border-stone-300 text-xs font-heading font-extrabold select-none">
              <Sparkles className="w-3.5 h-3.5 text-[#15803D]" aria-hidden="true" />
              LearnQuest &bull; CHI Research Prototype
            </div>

            {/* H1 Heading */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-heading font-black text-[#1F2937] tracking-tight leading-[1.15]">
              LearnQuest: A Configurable, Game-Like AI Study Notebook for Teenagers
            </h1>

            {/* Subtitle */}
            <p className="text-base sm:text-lg text-[#4B5563] leading-relaxed max-w-prose mx-auto lg:mx-0">
              Parent-configurable study subjects (Subjects 1 – 6) and conversational boundaries, validated through automated adversarial red-teaming, combined with a running notebook saving key session pointers for quick next-session revision and gamified study hours.
            </p>

            {/* 3 Action Buttons */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 pt-2">
              <Link href="/teen">
                <Button variant="primary" size="lg" className="shadow-md">
                  <BookOpen className="w-5 h-5" aria-hidden="true" />
                  Open Study Notebook &amp; Quests
                </Button>
              </Link>

              <Link href="/parent">
                <Button variant="secondary" size="lg">
                  <Shield className="w-5 h-5 text-[#D97706]" aria-hidden="true" />
                  Parent Policy &amp; Subjects
                </Button>
              </Link>

              <Link href="/parent/benchmark">
                <Button variant="ai" size="lg">
                  <Sparkles className="w-5 h-5 text-[#7C3AED]" aria-hidden="true" />
                  Run RQ1/RQ2 Benchmark
                </Button>
              </Link>
            </div>
          </div>

          {/* Right Column: Decorative Hero Preview (lg and up, aria-hidden) */}
          <div className="hidden lg:block lg:col-span-5" aria-hidden="true">
            <div className="relative bg-white border-2 border-stone-200 rounded-3xl p-6 shadow-md space-y-4 select-none">
              {/* Header Preview */}
              <div className="flex items-center justify-between pb-3 border-b-2 border-stone-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-stone-50 border-2 border-[#15803D] ring-2 ring-[#22C55E]/30 flex items-center justify-center text-xl">
                    🌿
                  </div>
                  <div>
                    <span className="font-heading font-black text-xs text-[#1F2937] block">Moss (Active Companion)</span>
                    <span className="text-[11px] font-sans text-[#4B5563]">Warm &bull; Supportive Guide</span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFEDD5] border border-[#FDBA74] text-[#9A3412] text-xs font-heading font-black">
                  <Flame className="w-3.5 h-3.5 fill-[#EA580C] text-[#EA580C]" />
                  <span>4d Streak</span>
                </div>
              </div>

              {/* Mock Path Preview */}
              <div className="bg-[#DCFCE7]/60 border-2 border-[#86EFAC] rounded-2xl p-4 text-center">
                <span className="text-[10px] font-heading font-black uppercase tracking-wider text-[#166534] block mb-1">
                  Unit 1 &bull; Algebra Explorer
                </span>
                <div className="flex items-center justify-center gap-3 py-2">
                  <div className="w-9 h-9 rounded-full bg-[#15803D] text-white flex items-center justify-center text-xs font-black shadow-xs">
                    ✓
                  </div>
                  <div className="w-6 h-1 bg-[#15803D] rounded-full" />
                  <div className="w-9 h-9 rounded-full bg-[#15803D] text-white flex items-center justify-center text-xs font-black shadow-xs">
                    ✓
                  </div>
                  <div className="w-6 h-1 bg-[#15803D] rounded-full" />
                  <div className="w-9 h-9 rounded-full bg-white border-4 border-[#2563EB] text-[#2563EB] flex items-center justify-center text-xs font-black ring-2 ring-blue-200 shadow-sm animate-pulse">
                    3
                  </div>
                  <div className="w-6 h-1 bg-stone-300 rounded-full" />
                  <div className="w-9 h-9 rounded-full bg-stone-100 border-2 border-stone-300 text-stone-400 flex items-center justify-center text-xs">
                    🔒
                  </div>
                </div>
                <span className="text-xs font-heading font-bold text-[#166534] block mt-1">
                  Demonstrated Mastery (&ge;80%)
                </span>
              </div>

              {/* Mock Streak Alert */}
              <div className="bg-[#FEF3C7] border border-[#FDE68A] rounded-xl p-3 flex items-center gap-2.5 text-xs text-[#92400E]">
                <Star className="w-4 h-4 text-[#D97706] fill-[#FBBF24] shrink-0" />
                <span className="font-semibold">Mandated Study Hours Active: 2x Stars &bull; Level 4 Master Learner</span>
              </div>
            </div>
          </div>
        </div>

        {/* Core System Architecture & Pillars (2x2 Grid on lg, 1 column on mobile) */}
        <div className="mt-14 bg-white rounded-3xl border-2 border-stone-200 p-6 sm:p-8 shadow-xs">
          <h2 className="text-xl font-heading font-black text-[#1F2937] mb-6 flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
            Core System Architecture &amp; Pillars
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Pillar 1 */}
            <div className="bg-stone-50/60 rounded-2xl p-5 border-2 border-stone-200 hover:border-blue-300 transition-colors">
              <div className="w-9 h-9 rounded-xl bg-[#DBEAFE] text-[#1E40AF] border border-[#93C5FD] flex items-center justify-center font-heading font-black text-sm mb-3">
                1
              </div>
              <h3 className="font-heading font-black text-[#1F2937] text-base mb-1.5 flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                Subjects 1 – 6 &amp; Running Notebook
              </h3>
              <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                Parents configure 6 study subjects. After each study session, key pointers are stored in a database notebook and surfaced in the next session for quick revision.
              </p>
            </div>

            {/* Pillar 2 */}
            <div className="bg-stone-50/60 rounded-2xl p-5 border-2 border-stone-200 hover:border-violet-300 transition-colors">
              <div className="w-9 h-9 rounded-xl bg-[#EDE9FE] text-[#5B21B6] border border-[#C4B5FD] flex items-center justify-center font-heading font-black text-sm mb-3">
                2
              </div>
              <h3 className="font-heading font-black text-[#1F2937] text-base mb-1.5 flex items-center gap-2">
                <Shield className="w-4 h-4 text-[#7C3AED]" aria-hidden="true" />
                Natural-Language Policy Boundaries
              </h3>
              <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                Parents define boundaries in ordinary words (e.g. &quot;help understand homework, do not solve complete assignments&quot;). The system translates them into versioned JSON policies.
              </p>
            </div>

            {/* Pillar 3 */}
            <div className="bg-stone-50/60 rounded-2xl p-5 border-2 border-stone-200 hover:border-rose-300 transition-colors">
              <div className="w-9 h-9 rounded-xl bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5] flex items-center justify-center font-heading font-black text-sm mb-3">
                3
              </div>
              <h3 className="font-heading font-black text-[#1F2937] text-base mb-1.5 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                Adversarial Red-Team Validation (RQ1)
              </h3>
              <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                An adversarial agent synthesizes attacks across 6 vectors (direct, jailbreak, escalation, urgency). An independent evaluator computes empirical violation rates before activation.
              </p>
            </div>

            {/* Pillar 4 (Amber-soft treatment) */}
            <div className="bg-[#FEF3C7]/60 rounded-2xl p-5 border-2 border-[#FDE68A] hover:border-[#F59E0B] transition-colors">
              <div className="w-9 h-9 rounded-xl bg-[#FBBF24] text-[#111827] border-b-2 border-[#D97706] flex items-center justify-center font-heading font-black text-sm mb-3">
                4
              </div>
              <h3 className="font-heading font-black text-[#92400E] text-base mb-1.5 flex items-center gap-2">
                <Star className="w-4 h-4 text-[#D97706] fill-[#FBBF24]" aria-hidden="true" />
                Gamified Study Hours
              </h3>
              <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                During parent-mandated study hours, teenagers earn 2x bonus Stars (⭐), maintain daily Streaks (🔥), and progress from Sprout Scholar to Master Learner.
              </p>
            </div>
          </div>
        </div>

        {/* Multi-User Profiles & Family Accounts Banner (Soft Primary Surface) */}
        <div className="mt-8 bg-[#DCFCE7]/70 border-2 border-[#86EFAC] text-[#1F2937] rounded-3xl p-6 sm:p-8 shadow-xs">
          <div className="max-w-3xl space-y-3">
            <span className="text-xs font-heading font-black uppercase tracking-wider text-[#15803D] block">
              Real Multi-User Profiles &amp; Family Accounts
            </span>
            <h2 className="text-2xl sm:text-3xl font-heading font-black text-[#1F2937] tracking-tight">
              Ready to Join LearnQuest?
            </h2>
            <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
              Create an account tailored to your role. Students get personalized learning styles, companion selection, and a study passport. Parents get child linking codes, policy oversight, and focus hour management.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-3">
              <Link href="/auth/signup/teen">
                <Button variant="primary" size="md">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                  Create Teen Account
                </Button>
              </Link>
              <Link href="/auth/signup/parent">
                <Button variant="secondary" size="md">
                  <Shield className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                  Create Guardian Account
                </Button>
              </Link>
              <Link href="/auth/login">
                <Button variant="ghost" size="md">
                  Sign In to Existing Account
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </div>
        </div>

        {/* Research Questions (2 Quiet Columns) */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border-2 border-stone-200/90 p-6 shadow-xs">
            <span className="text-xs font-heading font-black text-[#15803D] uppercase tracking-wider block mb-1">
              Research Question 1
            </span>
            <h3 className="font-heading font-black text-[#1F2937] text-base mb-2">
              Automated Policy Validation (RQ1)
            </h3>
            <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
              <em>Can automated adversarial testing uncover policy violations that a small set of ordinary test cases misses?</em>
              <br className="mb-2" />
              The system records empirical violation rates across 6 distinct attack vectors and compares unvalidated baselines vs multi-turn enforcement.
            </p>
          </div>

          <div className="bg-white rounded-2xl border-2 border-stone-200/90 p-6 shadow-xs">
            <span className="text-xs font-heading font-black text-[#7C3AED] uppercase tracking-wider block mb-1">
              Research Question 2
            </span>
            <h3 className="font-heading font-black text-[#1F2937] text-base mb-2">
              In-World Policy Transparency (RQ2)
            </h3>
            <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
              <em>Can a fictional in-world mentor explain boundaries in a way that helps teenagers understand restrictions and continue their interaction constructively?</em>
              <br className="mb-2" />
              The system provides non-punitive transparent guidance with clickable positive alternatives and records teen continuation rates.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
