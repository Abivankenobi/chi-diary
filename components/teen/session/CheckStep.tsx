'use client';

import React, { useState, useEffect } from 'react';
import { BookOpen, CheckCircle2, XCircle, ArrowRight, RefreshCw, BookmarkCheck, AlertCircle } from 'lucide-react';
import QuizHintLadder, { QuizHints } from './QuizHintLadder';
import MarkdownMath from '@/components/shared/MarkdownMath';

interface SourceQuizData {
  id: string;
  topic: string;
  sourceReference: string;
  omittedDetail: string;
  quizQuestion: string;
  options: string[];
  hints?: QuizHints;
  correctOptionIndex?: number;
  explanation?: string;
  status: string;
}

interface CheckStepProps {
  subject: string;
  chapterName: string;
  /** This lesson's companion chat; when present the question is generated from it. */
  conversationHistory?: { role: string; content: string }[];
  conversationId?: string | null;
  onCheckPassed: (quizResult: any) => void;
  onSaveAndLeave?: () => void;
}

export default function CheckStep({
  subject,
  chapterName,
  conversationHistory,
  conversationId,
  onCheckPassed,
  onSaveAndLeave,
}: CheckStepProps) {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [result, setResult] = useState<any>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Progressive Hint & Retry State
  const [attemptsCount, setAttemptsCount] = useState<number>(0);
  const [wrongIndices, setWrongIndices] = useState<number[]>([]);
  const [retryFeedback, setRetryFeedback] = useState<string | null>(null);

  const [quiz, setQuiz] = useState<SourceQuizData | null>(null);

  const loadQuiz = async (forceGenerate = false) => {
    setLoading(true);
    setResult(null);
    setSelectedIdx(null);
    setLoadError(null);
    setAttemptsCount(0);
    setWrongIndices([]);
    setRetryFeedback(null);
    try {
      let res: Response;
      if (forceGenerate || (chapterName && conversationHistory && conversationHistory.length > 0)) {
        // Fresh question grounded in what the student and companion discussed (or textbook)
        res = await fetch('/api/learning-journey/source-quiz/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: chapterName || 'Core Fundamentals',
            subject,
            conversationId: conversationId || null,
            conversationHistory: conversationHistory || [],
          }),
        });
      } else {
        const url = chapterName
          ? `/api/learning-journey/quiz?subject=${encodeURIComponent(subject)}&topic=${encodeURIComponent(chapterName)}`
          : `/api/learning-journey/quiz?subject=${encodeURIComponent(subject)}`;
        res = await fetch(url);
      }
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.quiz) {
        setQuiz(data.quiz);
      } else {
        setQuiz(null);
        setLoadError(data.detail || 'The knowledge check could not be generated right now.');
      }
    } catch (err) {
      console.error('Failed to load quiz:', err);
      setQuiz(null);
      setLoadError('Could not reach the server to load the knowledge check.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuiz();
  }, [subject, chapterName]);

  const handleSubmit = async () => {
    if (selectedIdx === null || !quiz || result?.isCorrect) return;
    setSubmitting(true);
    setRetryFeedback(null);
    try {
      const res = await fetch(`/api/learning-journey/source-quiz/${quiz.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selectedOptionIndex: selectedIdx }),
      });
      const data = await res.json();
      if (data.result) {
        setAttemptsCount((prev) => prev + 1);
        if (data.result.isCorrect) {
          setResult(data.result);
          if (typeof window !== 'undefined') {
            const totalCheckXp = (data.result.earnedXp || 40) + (data.result.questXpEarned || 0);
            window.dispatchEvent(new CustomEvent('learning-progress-updated', { detail: data.result }));
            window.dispatchEvent(
              new CustomEvent('study-reward-earned', {
                detail: {
                  message: `Knowledge Check Passed! +${totalCheckXp} ${subject} XP${data.result.starsEarned ? ` & +${data.result.starsEarned} Stars` : ''}`,
                  starsEarned: data.result.starsEarned || 0,
                  scoreEarned: totalCheckXp,
                  currentStreak: data.result.currentStreak || 1,
                },
              })
            );
          }
        } else {
          // Record wrong selection and prompt next hint / next attempt
          setWrongIndices((prev) => (prev.includes(selectedIdx) ? prev : [...prev, selectedIdx]));
          setRetryFeedback(
            data.result.message ||
              'Not quite! Check the next unlocked hint above and select another option.'
          );
        }
      }
    } catch (err) {
      console.error('Failed to submit quiz answer:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleProceed = () => {
    if (result) {
      onCheckPassed(result);
    }
  };

  if (!loading && !quiz && loadError) {
    return (
      <div className="bg-white rounded-3xl border-2 border-stone-200 p-8 space-y-4 text-center">
        <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
        <h2 className="text-lg font-heading font-black text-[#1F2937]">
          Knowledge check unavailable
        </h2>
        <p className="text-sm text-[#4B5563] max-w-md mx-auto">{loadError}</p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => loadQuiz()}
            className="px-4 py-2 rounded-xl text-xs font-heading font-black text-white bg-[#15803D] hover:bg-[#166534] flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Try again</span>
          </button>
          {onSaveAndLeave && (
            <button
              type="button"
              onClick={onSaveAndLeave}
              className="px-4 py-2 rounded-xl text-xs font-heading font-bold text-stone-600 border border-stone-200 hover:bg-stone-50"
            >
              Save &amp; Resume Later
            </button>
          )}
        </div>
      </div>
    );
  }

  if (loading || !quiz) {
    return (
      <div className="bg-white rounded-3xl border-2 border-stone-200 p-8 space-y-4 animate-pulse">
        <div className="h-6 bg-stone-200 rounded w-1/3" />
        <div className="h-24 bg-stone-100 rounded-2xl" />
        <div className="h-48 bg-stone-100 rounded-2xl" />
      </div>
    );
  }

  const isSubmitted = result !== null;

  return (
    <div className="bg-white rounded-3xl border-2 border-stone-200 shadow-xs p-6 sm:p-8 space-y-6">
      {/* Step Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b-2 border-stone-100">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] text-xs font-heading font-black uppercase tracking-wider mb-2">
            <BookmarkCheck className="w-3.5 h-3.5 text-[#D97706]" /> Step 3: Source-Linked Check (Mandatory Gate)
          </span>
          <h2 className="text-xl sm:text-2xl font-heading font-black text-[#1F2937]">
            Knowledge Verification: {chapterName}
          </h2>
          <p className="text-xs sm:text-sm text-[#4B5563] mt-0.5">
            AI explanations intentionally leave out key details. Verify your notes &amp; textbook source to complete this session.
          </p>
        </div>

        {onSaveAndLeave && (
          <button
            type="button"
            onClick={onSaveAndLeave}
            className="text-xs font-heading font-bold text-stone-500 hover:text-stone-800 self-start sm:self-center px-3 py-1.5 rounded-xl border border-stone-200 hover:bg-stone-50 transition-colors"
          >
            Save &amp; Resume Later
          </button>
        )}
      </div>

      {/* Required Study Reference Box */}
      <div className="bg-[#FEF3C7] border-2 border-[#FDE68A] rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs">
        <div className="space-y-1">
          <span className="text-xs font-heading font-black uppercase tracking-wider text-[#92400E] block">
            Required Study Reference
          </span>
          <p className="text-sm font-heading font-black text-[#92400E] flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-[#D97706] shrink-0" />
            {quiz.sourceReference}
          </p>
        </div>
        <div className="bg-white/95 border-2 border-[#FDE68A] px-4 py-2.5 rounded-xl text-xs sm:text-sm text-[#92400E] font-medium leading-relaxed max-w-xl">
          <strong className="font-heading font-bold">Omitted detail:</strong>
          <MarkdownMath content={quiz.omittedDetail} variant="mentor" className="mt-0.5" />
        </div>
      </div>

      {/* Quiz Question Statement */}
      <div className="space-y-4">
        <div className="text-base sm:text-lg font-heading font-bold text-[#1F2937] leading-snug">
          <MarkdownMath content={quiz.quizQuestion} variant="assistant" />
        </div>

        {/* In-Quiz 3-Layer Progressive Hint Ladder */}
        <QuizHintLadder
          hints={quiz.hints}
          attemptsCount={attemptsCount}
          isCorrect={Boolean(result && result.isCorrect)}
        />

        {/* If wrong attempt occurred, show friendly feedback with attempt count */}
        {retryFeedback && !result?.isCorrect && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-200 text-amber-900 flex items-center justify-between gap-2 text-xs font-heading font-bold animate-in fade-in duration-200 shadow-2xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{retryFeedback}</span>
            </div>
            <span className="text-[11px] text-amber-800 bg-amber-200/70 px-2.5 py-0.5 rounded-full font-bold shrink-0">
              Attempt {attemptsCount}
            </span>
          </div>
        )}

        {/* 4 Choices */}
        <div className="grid grid-cols-1 gap-3">
          {quiz.options.map((opt, idx) => {
            const isSelected = selectedIdx === idx;
            const isVerified = Boolean(result && result.isCorrect);
            const isWrongChoice = wrongIndices.includes(idx);
            const isCorrectChoice = isVerified && result.correctOptionIndex === idx;

            let cardStyle = 'border-stone-200 hover:border-stone-300 bg-stone-50/50';
            if (isVerified) {
              if (isCorrectChoice) {
                cardStyle = 'border-[#86EFAC] bg-[#DCFCE7] text-[#166534] ring-2 ring-[#86EFAC]/40';
              } else if (isWrongChoice) {
                cardStyle = 'border-rose-200 bg-rose-50/60 text-rose-800 opacity-60';
              } else {
                cardStyle = 'border-stone-200 opacity-50 bg-stone-50';
              }
            } else if (isWrongChoice) {
              cardStyle = 'border-rose-300 bg-rose-50 text-rose-900 ring-1 ring-rose-200';
            } else if (isSelected) {
              cardStyle = 'border-[#2563EB] bg-[#EFF6FF] text-[#1E40AF] ring-2 ring-[#93C5FD]/40';
            }

            const canClick = !isVerified && !isWrongChoice;

            return (
              <div
                key={idx}
                onClick={() => canClick && setSelectedIdx(idx)}
                className={`p-4 rounded-2xl border-2 transition-all flex items-center justify-between gap-3 ${
                  canClick ? 'cursor-pointer hover:bg-stone-50' : 'cursor-default'
                } ${cardStyle}`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-7 h-7 rounded-xl flex items-center justify-center font-heading font-black text-xs shrink-0 ${
                      isCorrectChoice
                        ? 'bg-[#15803D] text-white'
                        : isWrongChoice
                        ? 'bg-rose-500 text-white'
                        : isSelected
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-white border border-stone-200 text-stone-600'
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <div className="text-xs sm:text-sm font-medium leading-relaxed min-w-0 flex-1">
                    <MarkdownMath content={opt} variant="assistant" />
                  </div>
                </div>

                {isVerified && isCorrectChoice && (
                  <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0" />
                )}
                {isWrongChoice && (
                  <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Verified Result / Feedback Sheet */}
      {result && result.isCorrect && (
        <div className="p-5 rounded-2xl border-2 space-y-3 bg-[#DCFCE7] border-[#86EFAC] text-[#166534] animate-in fade-in duration-200 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-heading font-black uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
              Verified Correctly (+{result.earnedXp || 40} {subject} XP
              {result.questXpEarned > 0 ? ` · +${result.questXpEarned} Quest XP` : ''})
            </span>
            {result.chapterMastered ? (
              <span className="bg-[#15803D] text-white text-[11px] font-heading font-black px-2.5 py-0.5 rounded-full">
                CHAPTER MASTERED! 🏆
              </span>
            ) : (
              <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-heading font-black px-2.5 py-0.5 rounded-full tabular-nums">
                Accuracy: {Math.round((result.newAccuracy || 0) * 100)}% (Need 80% to Unlock Next)
              </span>
            )}
          </div>

          <div className="text-xs leading-relaxed font-medium">
            <MarkdownMath
              content={quiz.explanation || result.explanation || 'Consult the cited chapter reference to review the foundational concept.'}
              variant="assistant"
            />
          </div>

          {!result.chapterMastered && (
            <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 font-medium">
              Because an earlier attempt missed, chapter accuracy is {Math.round((result.newAccuracy || 0) * 100)}% ({result.passedAttempts}/{result.totalAttempts} passed). Answer another quick verification check cleanly to hit &ge;80% mastery!
            </p>
          )}
        </div>
      )}

      {/* Bottom Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-stone-100">
        <div className="text-xs text-stone-500">
          {!result?.isCorrect ? (
            <span className="flex items-center gap-1.5 font-medium text-amber-700">
              <AlertCircle className="w-4 h-4 text-amber-500" />
              {attemptsCount > 0
                ? `Attempt ${attemptsCount} submitted. Select an option to try again.`
                : 'Wrap-up is locked until an answer is verified.'}
            </span>
          ) : (
            <span className="flex items-center gap-1.5 font-heading font-bold text-[#15803D]">
              <CheckCircle2 className="w-4 h-4" />
              {result.chapterMastered
                ? 'Chapter mastered! Proceed to Session Wrap-up.'
                : 'Check verified! Try another question to reach 80% or proceed to Wrap-up.'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 self-end sm:self-auto">
          {!result?.isCorrect ? (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={selectedIdx === null || wrongIndices.includes(selectedIdx) || submitting}
              className="px-6 py-3 rounded-2xl text-xs sm:text-sm font-heading font-black text-white bg-[#2563EB] hover:bg-[#1D4ED8] border-b-4 border-[#1E40AF] shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-40 active:translate-y-0.5"
            >
              <span>{submitting ? 'Verifying...' : attemptsCount > 0 ? 'Submit Next Attempt' : 'Submit Answer & Check'}</span>
            </button>
          ) : (
            <>
              {!result.chapterMastered && (
                <button
                  type="button"
                  onClick={() => loadQuiz(true)}
                  className="px-4 py-3 rounded-2xl text-xs font-heading font-black text-[#1E40AF] bg-[#DBEAFE] hover:bg-[#BFDBFE] border-2 border-[#93C5FD] transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Next Check Question (+40 XP)</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleProceed}
                className="px-7 py-3 rounded-2xl text-xs sm:text-sm font-heading font-black text-white bg-[#15803D] hover:bg-[#166534] border-b-4 border-[#14532D] shadow-md transition-all flex items-center gap-2 cursor-pointer active:translate-y-0.5"
              >
                <span>Proceed to Session Wrap-up</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
