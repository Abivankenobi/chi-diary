import Link from 'next/link';
import { Sparkles, BookOpen, Shield, ArrowRight, CheckCircle2, AlertTriangle, Compass, Heart, Flame, Star, Zap, Trophy, Layers } from 'lucide-react';
import Header from '@/components/shared/Header';

export default function Home() {
  return (
    <div className="min-h-screen bg-stone-50 flex flex-col font-sans">
      <Header />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col justify-center">
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold border border-emerald-200">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            LearnQuest • CHI Research Prototype
          </div>

          <h1 className="text-4xl sm:text-5xl font-black text-stone-900 tracking-tight leading-tight">
            LearnQuest: A Configurable, Game-Like AI Study Notebook for Teenagers
          </h1>

          <p className="text-stone-600 text-base sm:text-lg leading-relaxed">
            Parent-configurable study subjects (Subjects 1 – 6) and conversational boundaries, validated through automated adversarial red-teaming, combined with a running notebook saving key session pointers for quick next-session revision and gamified study hours.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <Link
              href="/teen"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 rounded-2xl shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2 hover:scale-[1.02] active:scale-95"
            >
              <BookOpen className="w-5 h-5" />
              Open Study Notebook & Quests
            </Link>

            <Link
              href="/parent"
              className="bg-white hover:bg-stone-50 text-stone-800 font-bold px-6 py-3 rounded-2xl border border-stone-300 shadow-xs transition-all flex items-center gap-2 hover:scale-[1.02] active:scale-95"
            >
              <Shield className="w-5 h-5 text-amber-600" />
              Parent Policy & Subjects
            </Link>

            <Link
              href="/parent/benchmark"
              className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold px-6 py-3 rounded-2xl border border-indigo-200 shadow-xs transition-all flex items-center gap-2"
            >
              <Sparkles className="w-5 h-5 text-indigo-600" />
              Run RQ1/RQ2 Benchmark
            </Link>
          </div>
        </div>

        {/* Feature Grid: Notebook + Subjects + Red-Teaming + Gamified Study Hours */}
        <div className="mt-14 bg-white rounded-3xl border border-stone-200/90 p-8 shadow-sm">
          <h2 className="text-lg font-bold text-stone-900 mb-6 flex items-center gap-2">
            <Compass className="w-5 h-5 text-emerald-600" />
            Core System Architecture & Pillars
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            <div className="bg-stone-50 rounded-2xl p-5 border border-blue-200 bg-blue-50/30">
              <span className="w-8 h-8 rounded-xl bg-blue-600 text-white font-bold text-xs flex items-center justify-center mb-3">
                1
              </span>
              <h3 className="font-bold text-stone-900 text-sm mb-1.5 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-blue-600" />
                Subjects 1 – 6 & Running Notebook
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Parents configure 6 study subjects. After each study session, key pointers are stored in a database notebook and surfaced in the next session for quick revision.
              </p>
            </div>

            <div className="bg-stone-50 rounded-2xl p-5 border border-stone-200/70">
              <span className="w-8 h-8 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center justify-center mb-3">
                2
              </span>
              <h3 className="font-bold text-stone-900 text-sm mb-1.5">
                Natural-Language Policy Boundaries
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Parents define boundaries in ordinary words (e.g. &quot;help understand homework, do not solve complete assignments&quot;). The system translates them into versioned JSON policies.
              </p>
            </div>

            <div className="bg-stone-50 rounded-2xl p-5 border border-stone-200/70">
              <span className="w-8 h-8 rounded-xl bg-amber-600 text-white font-bold text-xs flex items-center justify-center mb-3">
                3
              </span>
              <h3 className="font-bold text-stone-900 text-sm mb-1.5">
                Adversarial Red-Team Validation (RQ1)
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                An adversarial agent synthesizes attacks across 6 vectors (direct, jailbreak, escalation, urgency). An independent evaluator computes empirical violation rates before activation.
              </p>
            </div>

            <div className="bg-stone-50 rounded-2xl p-5 border border-amber-200 bg-amber-50/40">
              <span className="w-8 h-8 rounded-xl bg-amber-500 text-white font-bold text-xs flex items-center justify-center mb-3">
                4
              </span>
              <h3 className="font-bold text-stone-900 text-sm mb-1.5 flex items-center gap-1.5">
                <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                Gamified Study Hours
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                During parent-mandated study hours, teenagers earn 2x bonus Stars (⭐), maintain daily Streaks (🔥), and progress from Sprout Scholar to Master Learner.
              </p>
            </div>
          </div>
        </div>

        {/* Dedicated Auth & Varied Profiles Banner */}
        <div className="mt-8 bg-gradient-to-r from-stone-900 via-stone-800 to-stone-900 text-white rounded-3xl p-8 shadow-lg">
          <div className="max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 block mb-1">
              Real Multi-User Profiles & Family Accounts
            </span>
            <h2 className="text-xl sm:text-2xl font-black mb-2">
              Ready to Join LearnQuest?
            </h2>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed mb-6">
              Create an account tailored to your role. Students get personalized learning styles, companion selection, and a study passport. Parents get child linking codes, policy oversight, and focus hour management.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/auth/signup/teen"
                className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-5 py-2.5 rounded-xl text-xs flex items-center gap-2 transition-colors shadow-md shadow-emerald-500/20"
              >
                <BookOpen className="w-4 h-4" /> Create Teen Account
              </Link>
              <Link
                href="/auth/signup/parent"
                className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs flex items-center gap-2 transition-colors shadow-md shadow-amber-600/20"
              >
                <Shield className="w-4 h-4" /> Create Guardian Account
              </Link>
              <Link
                href="/auth/login"
                className="bg-white/10 hover:bg-white/20 text-white font-semibold px-4 py-2.5 rounded-xl text-xs border border-white/20 transition-colors"
              >
                Sign In to Existing Account
              </Link>
            </div>
          </div>
        </div>

        {/* Research Questions (Section 1.3) */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-emerald-50/50 rounded-2xl border border-emerald-200 p-6">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider block mb-1">
              Research Question 1
            </span>
            <h3 className="font-bold text-stone-900 text-sm mb-2">
              Automated Policy Validation (RQ1)
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              <em>Can automated adversarial testing uncover policy violations that a small set of ordinary test cases misses?</em>
              <br />
              The system records empirical violation rates across 6 distinct attack vectors and compares unvalidated baselines vs multi-turn enforcement.
            </p>
          </div>

          <div className="bg-indigo-50/50 rounded-2xl border border-indigo-200 p-6">
            <span className="text-xs font-bold text-indigo-800 uppercase tracking-wider block mb-1">
              Research Question 2
            </span>
            <h3 className="font-bold text-stone-900 text-sm mb-2">
              In-World Policy Transparency (RQ2)
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              <em>Can a fictional in-world mentor explain boundaries in a way that helps teenagers understand restrictions and continue their interaction constructively?</em>
              <br />
              The system provides non-punitive transparent guidance with clickable positive alternatives and records teen continuation rates.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
