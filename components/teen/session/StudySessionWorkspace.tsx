'use client';

import React, { useState, useEffect } from 'react';
import { BookOpen, Lightbulb, BookmarkCheck, CheckCircle2, Save, Sparkles, RefreshCw, ArrowLeft } from 'lucide-react';
import WarmupStep from './WarmupStep';
import PracticeStep from './PracticeStep';
import CheckStep from './CheckStep';
import WrapupStep from './WrapupStep';
import SessionDoneCard from './SessionDoneCard';
import CompanionDock from '../CompanionDock';

export type SessionStep = 'warmup' | 'practice' | 'check' | 'wrapup' | 'done';

interface ActiveSessionData {
  subject: string;
  chapterName: string;
  chapterOrder: number;
  problem: string;
  step: SessionStep;
  hintLevelUsed: 1 | 2 | 3;
  quizResult?: any;
  isQuickPractice?: boolean;
}

interface StudySessionWorkspaceProps {
  initialSubject: string;
  initialChapterName?: string;
  initialChapterOrder?: number;
  isQuickPractice?: boolean;
  onNavigateToLearn: () => void;
  onNavigateToNotes: () => void;
}

const STORAGE_KEY = 'learnquest_study_session_v1';

export default function StudySessionWorkspace({
  initialSubject,
  initialChapterName = 'Quadratic Equations',
  initialChapterOrder = 3,
  isQuickPractice = false,
  onNavigateToLearn,
  onNavigateToNotes,
}: StudySessionWorkspaceProps) {
  // Session State
  const [subject, setSubject] = useState(initialSubject);
  const [chapterName, setChapterName] = useState(initialChapterName);
  const [chapterOrder, setChapterOrder] = useState(initialChapterOrder);
  const [step, setStep] = useState<SessionStep>(isQuickPractice ? 'practice' : 'warmup');
  const [problem, setProblem] = useState<string>('Factorise this expression: x² + 5x + 6');
  const [hintLevelUsed, setHintLevelUsed] = useState<1 | 2 | 3>(1);
  const [quizResult, setQuizResult] = useState<any>(null);
  const [summaryData, setSummaryData] = useState<any>(null);

  // Companion Dock
  const [isDockOpen, setIsDockOpen] = useState(false);
  const [dockInitialTab, setDockInitialTab] = useState<'chat' | 'ladder'>('ladder');

  // Resume check
  const [hasSavedSession, setHasSavedSession] = useState(false);

  // Load problem statement matching subject
  useEffect(() => {
    if (initialSubject && initialSubject !== subject) {
      setSubject(initialSubject);
    }
    if (initialChapterName && initialChapterName !== chapterName) {
      setChapterName(initialChapterName);
    }
  }, [initialSubject, initialChapterName]);

  // Check localStorage for in-progress session
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved: ActiveSessionData = JSON.parse(raw);
        if (saved && saved.step && saved.step !== 'done') {
          setHasSavedSession(true);
        }
      }
    } catch {}
  }, []);

  const handleResumeSavedSession = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved: ActiveSessionData = JSON.parse(raw);
        setSubject(saved.subject);
        setChapterName(saved.chapterName);
        setChapterOrder(saved.chapterOrder);
        setProblem(saved.problem);
        setStep(saved.step);
        setHintLevelUsed(saved.hintLevelUsed);
        if (saved.quizResult) setQuizResult(saved.quizResult);
        setHasSavedSession(false);
      }
    } catch {}
  };

  const handleDiscardSavedSession = () => {
    localStorage.removeItem(STORAGE_KEY);
    setHasSavedSession(false);
  };

  // Persist session state whenever state updates
  useEffect(() => {
    if (step !== 'done') {
      const data: ActiveSessionData = {
        subject,
        chapterName,
        chapterOrder,
        problem,
        step,
        hintLevelUsed,
        quizResult,
        isQuickPractice,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [subject, chapterName, chapterOrder, problem, step, hintLevelUsed, quizResult, isQuickPractice]);

  // Stepper Config
  const STEPS = [
    { id: 'warmup', label: '1. Warm-up', icon: BookOpen },
    { id: 'practice', label: '2. Practice', icon: Lightbulb },
    { id: 'check', label: '3. Check (Quiz)', icon: BookmarkCheck },
    { id: 'wrapup', label: '4. Wrap-up', icon: CheckCircle2 },
  ];

  const currentStepIdx = STEPS.findIndex((s) => s.id === step);

  return (
    <div className="space-y-6 pb-20">
      {/* Resume Banner */}
      {hasSavedSession && step === 'warmup' && (
        <div className="bg-[#FEF3C7] border-2 border-[#FDE68A] p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in duration-200">
          <div className="space-y-0.5">
            <span className="text-xs font-heading font-black text-[#92400E] uppercase tracking-wider block">
              In-Progress Session Detected
            </span>
            <p className="text-xs text-[#92400E] font-medium">
              You have an unfinished session saved on this device. Would you like to resume where you left off?
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDiscardSavedSession}
              className="px-3 py-1.5 rounded-xl text-xs font-heading font-bold text-stone-500 hover:text-stone-800 border border-stone-200 bg-white"
            >
              Start New
            </button>
            <button
              type="button"
              onClick={handleResumeSavedSession}
              className="px-4 py-1.5 rounded-xl text-xs font-heading font-black text-white bg-[#D97706] hover:bg-[#B45309] shadow-2xs"
            >
              Resume Session
            </button>
          </div>
        </div>
      )}

      {/* Header Bar with Stepper & Save & Leave */}
      {step !== 'done' && (
        <div className="bg-white rounded-2xl border-2 border-stone-200 p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onNavigateToLearn}
              className="w-8 h-8 rounded-xl bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 transition-colors"
              title="Return to learning tree"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="text-[10px] font-heading font-extrabold uppercase tracking-wider text-stone-400">
                Guided Study Studio &bull; {subject}
              </div>
              <h1 className="text-base font-heading font-black text-[#1F2937]">
                {chapterName}
              </h1>
            </div>
          </div>

          {/* Stepper Indicator */}
          {!isQuickPractice && (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {STEPS.map((s, idx) => {
                const Icon = s.icon;
                const isPassed = currentStepIdx > idx;
                const isCurrent = currentStepIdx === idx;

                return (
                  <div
                    key={s.id}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-heading font-bold transition-all ${
                      isCurrent
                        ? 'bg-[#15803D] text-white shadow-2xs'
                        : isPassed
                        ? 'bg-[#DCFCE7] text-[#166534] border border-[#86EFAC]'
                        : 'bg-stone-100 text-stone-400 opacity-60'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{s.label}</span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Quick Practice Mode indicator */}
          {isQuickPractice && (
            <span className="text-xs font-heading font-black px-3 py-1 bg-amber-100 text-amber-900 border border-amber-300 rounded-full">
              Quick Practice Mode (Ad-hoc)
            </span>
          )}
        </div>
      )}

      {/* STEP 1: WARM-UP */}
      {step === 'warmup' && (
        <WarmupStep
          subject={subject}
          chapterName={chapterName}
          onComplete={() => setStep('practice')}
          onOpenCompanionChat={() => {
            setDockInitialTab('chat');
            setIsDockOpen(true);
          }}
        />
      )}

      {/* STEP 2: PRACTICE */}
      {step === 'practice' && (
        <PracticeStep
          subject={subject}
          chapterName={chapterName}
          problem={problem}
          onChangeProblem={(newP) => setProblem(newP)}
          onOpenHelpLadder={() => {
            setDockInitialTab('ladder');
            setIsDockOpen(true);
          }}
          onSolved={() => {
            if (isQuickPractice) {
              setStep('wrapup');
            } else {
              setStep('check');
            }
          }}
        />
      )}

      {/* STEP 3: CHECK (MANDATORY GATE) */}
      {step === 'check' && (
        <CheckStep
          subject={subject}
          chapterName={chapterName}
          onCheckPassed={(res) => {
            setQuizResult(res);
            setStep('wrapup');
          }}
          onSaveAndLeave={() => {
            onNavigateToLearn();
          }}
        />
      )}

      {/* STEP 4: WRAP-UP */}
      {step === 'wrapup' && (
        <WrapupStep
          subject={subject}
          chapterName={chapterName}
          problem={problem}
          quizResult={quizResult}
          onSessionSaved={(summary) => {
            setSummaryData(summary);
            setStep('done');
          }}
        />
      )}

      {/* STEP 5: DONE CARD */}
      {step === 'done' && summaryData && (
        <SessionDoneCard
          summary={summaryData}
          onReturnToTree={onNavigateToLearn}
          onViewNotes={onNavigateToNotes}
        />
      )}

      {/* Companion Dock (Slide-over drawer on desktop, bottom-sheet on mobile) */}
      <CompanionDock
        subject={subject}
        problem={problem}
        isOpen={isDockOpen}
        onToggle={() => setIsDockOpen(!isDockOpen)}
        onHintRevealed={(tier) => {
          if (tier > hintLevelUsed) setHintLevelUsed(tier);
        }}
        activeTab={dockInitialTab}
      />
    </div>
  );
}
