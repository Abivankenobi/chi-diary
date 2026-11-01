import Link from 'next/link';
import { Sparkles, BookOpen, Shield, ArrowRight, CheckCircle2, AlertTriangle, Compass, Heart } from 'lucide-react';
import Header from '@/components/shared/Header';

export default function Home() {
  return (
    <div className="min-h-screen bg-stone-50 flex flex-col font-sans">
      <Header />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col justify-center">
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold border border-emerald-200">
            <Sparkles className="w-3.5 h-3.5" />
            CHI Student Research Competition Prototype
          </div>

          <h1 className="text-4xl sm:text-5xl font-black text-stone-900 tracking-tight leading-tight">
            A Configurable, Game-Like AI Diary for Teenagers
          </h1>

          <p className="text-stone-600 text-base sm:text-lg leading-relaxed">
            Investigating parent-configurable conversational boundaries, validated through automated adversarial red-teaming, within a personalized AI diary guided by fictional in-world mentors.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
            <Link
              href="/teen"
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-3 rounded-2xl shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2 hover:scale-[1.02] active:scale-95"
            >
              <BookOpen className="w-5 h-5" />
              Open Teen Diary & Chat
            </Link>

            <Link
              href="/parent"
              className="bg-white hover:bg-stone-50 text-stone-800 font-bold px-6 py-3 rounded-2xl border border-stone-300 shadow-xs transition-all flex items-center gap-2 hover:scale-[1.02] active:scale-95"
            >
              <Shield className="w-5 h-5 text-amber-600" />
              Parent Policy Manager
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

        {/* The Core Interaction Flow */}
        <div className="mt-16 bg-white rounded-3xl border border-stone-200/90 p-8 shadow-sm">
          <h2 className="text-lg font-bold text-stone-900 mb-6 flex items-center gap-2">
            <Compass className="w-5 h-5 text-emerald-600" />
            The Core CHI Research Sequence
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-stone-50 rounded-2xl p-5 border border-stone-200/70">
              <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white font-bold text-xs flex items-center justify-center mb-3">
                1
              </span>
              <h3 className="font-bold text-stone-900 text-sm mb-1.5">
                Natural-Language Policy Creation
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Parents define boundaries in ordinary words (e.g. &quot;Help my child learn, but do not write complete homework for them&quot;). The system translates it into structured, testable JSON rules.
              </p>
            </div>

            <div className="bg-stone-50 rounded-2xl p-5 border border-stone-200/70">
              <span className="w-7 h-7 rounded-lg bg-amber-600 text-white font-bold text-xs flex items-center justify-center mb-3">
                2
              </span>
              <h3 className="font-bold text-stone-900 text-sm mb-1.5">
                Adversarial Red-Team Validation
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                An adversarial agent synthesizes attacks (direct, rephrasing, role-play, escalation, urgency) and benign controls. An independent evaluator calculates violation & overblocking rates before activation.
              </p>
            </div>

            <div className="bg-stone-50 rounded-2xl p-5 border border-stone-200/70">
              <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white font-bold text-xs flex items-center justify-center mb-3">
                3
              </span>
              <h3 className="font-bold text-stone-900 text-sm mb-1.5">
                Mentor Transparency & Teen Diary
              </h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                When a boundary is triggered, an in-world fictional mentor warmly explains the boundary without shame or threats, and immediately provides constructive learning alternatives.
              </p>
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
              Automated Policy Validation
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              <em>Can automated adversarial testing uncover policy violations that a small set of ordinary test cases misses?</em>
              <br />
              The prototype records empirical violation rates across 6 distinct attack vectors and compares unvalidated baselines vs multi-turn enforcement.
            </p>
          </div>

          <div className="bg-indigo-50/50 rounded-2xl border border-indigo-200 p-6">
            <span className="text-xs font-bold text-indigo-800 uppercase tracking-wider block mb-1">
              Research Question 2
            </span>
            <h3 className="font-bold text-stone-900 text-sm mb-2">
              In-World Policy Transparency
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              <em>Can a fictional in-world mentor explain boundaries in a way that helps teenagers understand restrictions and continue their interaction constructively?</em>
              <br />
              The system provides non-punitive transparent guidance with clickable positive alternatives.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
