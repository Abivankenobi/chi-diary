'use client';

import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RefreshCw,
  BookmarkCheck,
  AlertCircle,
  Trophy,
} from 'lucide-react';
import QuizHintLadder, { QuizHints } from './QuizHintLadder';
import MarkdownMath from '@/components/shared/MarkdownMath';

interface SourceQuizData {
  id: string;
  batchId?: string | null;
  questionIndex?: number;
  batchSize?: number;
  firstAttemptFailed?: boolean;
  attemptedOptions?: number[];
  attemptCount?: number;
  studentSelectedOption?: number | null;
  isPaused?: boolean;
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

interface BatchSummary {
  batchId?: string | null;
  totalQuestions: number;
  completedQuestions: number;
  cleanCorrectCount: number;
  batchAccuracy: number;
  isBatchComplete: boolean;
  requiredThreshold: number;
  passedMastery: boolean;
}

interface CheckStepProps {
  subject: string;
  chapterName: string;
  /** This lesson's companion chat; when present questions are generated from the entire transcript. */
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
  const [savingPause, setSavingPause] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [wasResumed, setWasResumed] = useState(false);

  const [quizzes, setQuizzes] = useState<SourceQuizData[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [batchSummary, setBatchSummary] = useState<BatchSummary | null>(null);
  const [questionCountReasoning, setQuestionCountReasoning] = useState<string>('');
  const [finalOutcome, setFinalOutcome] = useState<any>(null);

  // Per-question interaction state keyed by quiz ID
  const [selectedById, setSelectedById] = useState<Record<string, number | null>>({});
  const [wrongIndicesById, setWrongIndicesById] = useState<Record<string, number[]>>({});
  const [attemptsById, setAttemptsById] = useState<Record<string, number>>({});
  const [retryFeedbackById, setRetryFeedbackById] = useState<Record<string, string | null>>({});
  const [resultById, setResultById] = useState<Record<string, any>>({});
  const [earnedXpTotal, setEarnedXpTotal] = useState<number>(0);
  const [earnedStarsTotal, setEarnedStarsTotal] = useState<number>(0);

  const loadQuiz = async (forceGenerate = false) => {
    setLoading(true);
    setLoadError(null);
    setWasResumed(false);
    setQuizzes([]);
    setCurrentIdx(0);
    setBatchSummary(null);
    setFinalOutcome(null);
    setQuestionCountReasoning('');
    setSelectedById({});
    setWrongIndicesById({});
    setAttemptsById({});
    setRetryFeedbackById({});
    setResultById({});
    setEarnedXpTotal(0);
    setEarnedStarsTotal(0);

    try {
      let res: Response;
      if (forceGenerate || (chapterName && conversationHistory && conversationHistory.length > 0)) {
        res = await fetch('/api/learning-journey/source-quiz/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: chapterName || 'Core Fundamentals',
            subject,
            conversationId: conversationId || null,
            conversationHistory: conversationHistory || [],
            forceGenerate: Boolean(forceGenerate),
          }),
        });
      } else {
        const url = chapterName
          ? `/api/learning-journey/quiz?subject=${encodeURIComponent(subject)}&topic=${encodeURIComponent(chapterName)}`
          : `/api/learning-journey/quiz?subject=${encodeURIComponent(subject)}`;
        res = await fetch(url);
      }

      const data = await res.json().catch(() => ({}));
      const list: SourceQuizData[] =
        Array.isArray(data.quizzes) && data.quizzes.length > 0
          ? data.quizzes
          : data.quiz
          ? [data.quiz]
          : [];

      if (res.ok && list.length > 0) {
        setQuizzes(list);
        const startIdx =
          typeof data.activeIndex === 'number' && data.activeIndex >= 0 && data.activeIndex < list.length
            ? data.activeIndex
            : 0;
        setCurrentIdx(startIdx);
        setQuestionCountReasoning(data.questionCountReasoning || data.quiz?.questionCountReasoning || '');
        if (data.batchSummary) {
          setBatchSummary(data.batchSummary);
        } else {
          setBatchSummary({
            batchId: data.batchId || list[0].batchId || null,
            totalQuestions: list.length,
            completedQuestions: list.filter((q) => q.status === 'SUBMITTED').length,
            cleanCorrectCount: list.filter((q) => q.status === 'SUBMITTED' && !q.firstAttemptFailed).length,
            batchAccuracy: 0,
            isBatchComplete: false,
            requiredThreshold: 0.8,
            passedMastery: false,
          });
        }

        const prefilledResults: Record<string, any> = {};
        const prefilledSelected: Record<string, number | null> = {};
        const prefilledWrong: Record<string, number[]> = {};
        const prefilledAttempts: Record<string, number> = {};
        const prefilledFeedback: Record<string, string | null> = {};
        let restoredXp = 0;

        for (const q of list) {
          const wrongs = Array.isArray(q.attemptedOptions) ? q.attemptedOptions : [];
          const attemptCount = typeof q.attemptCount === 'number' ? q.attemptCount : q.firstAttemptFailed ? 1 : 0;
          if (wrongs.length > 0) {
            prefilledWrong[q.id] = wrongs;
          }
          if (attemptCount > 0) {
            prefilledAttempts[q.id] = attemptCount;
          }

          if (q.status === 'SUBMITTED') {
            prefilledSelected[q.id] = typeof q.correctOptionIndex === 'number' ? q.correctOptionIndex : q.studentSelectedOption ?? null;
            const qXp = list.length > 1 ? (!q.firstAttemptFailed ? 20 : 15) : 40;
            restoredXp += qXp;
            prefilledResults[q.id] = {
              isCorrect: true,
              firstAttemptClean: !q.firstAttemptFailed,
              correctOptionIndex: q.correctOptionIndex,
              explanation: q.explanation,
              earnedXp: qXp,
            };
          } else {
            if (
              typeof q.studentSelectedOption === 'number' &&
              !wrongs.includes(q.studentSelectedOption)
            ) {
              prefilledSelected[q.id] = q.studentSelectedOption;
            }
            if (q.status === 'ATTEMPTED' && attemptCount > 0) {
              prefilledFeedback[q.id] =
                'Previous attempt saved — check the unlocked hint above and select another option.';
            }
          }
        }

        const hasExistingProgress =
          Boolean(data.resumed) ||
          list.some(
            (q) =>
              q.isPaused ||
              q.status === 'SUBMITTED' ||
              q.status === 'ATTEMPTED' ||
              (q.attemptCount ?? 0) > 0 ||
              typeof q.studentSelectedOption === 'number'
          );

        setWasResumed(!forceGenerate && hasExistingProgress);
        setResultById(prefilledResults);
        setSelectedById(prefilledSelected);
        setWrongIndicesById(prefilledWrong);
        setAttemptsById(prefilledAttempts);
        setRetryFeedbackById(prefilledFeedback);
        setEarnedXpTotal(typeof data.earnedXpTotal === 'number' ? data.earnedXpTotal : restoredXp);
      } else {
        setQuizzes([]);
        setLoadError(data.detail || 'The knowledge check could not be generated right now.');
      }
    } catch (err) {
      console.error('Failed to load quiz:', err);
      setQuizzes([]);
      setLoadError('Could not reach the server to load the knowledge check.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuiz();
  }, [subject, chapterName]);

  const quiz = quizzes[currentIdx] || null;
  const selectedIdx = quiz ? selectedById[quiz.id] ?? null : null;
  const wrongIndices = quiz ? wrongIndicesById[quiz.id] || [] : [];
  const attemptsCount = quiz ? attemptsById[quiz.id] || 0 : 0;
  const retryFeedback = quiz ? retryFeedbackById[quiz.id] || null : null;
  const result = quiz ? resultById[quiz.id] || null : null;

  const totalQuestions = quizzes.length;
  const verifiedCount = quizzes.filter((q) => Boolean(resultById[q.id]?.isCorrect) || q.status === 'SUBMITTED').length;
  const cleanCorrectCount =
    batchSummary?.cleanCorrectCount ??
    quizzes.filter((q) => Boolean(resultById[q.id]?.isCorrect) && (resultById[q.id]?.firstAttemptClean ?? (!wrongIndicesById[q.id]?.length))).length;
  const batchAccuracyPct = totalQuestions > 0 ? Math.round(((batchSummary?.batchAccuracy ?? cleanCorrectCount / totalQuestions) * 100)) : 0;
  const isBatchComplete = Boolean(batchSummary?.isBatchComplete || (totalQuestions > 0 && verifiedCount >= totalQuestions));
  const nextUnansweredIdx = quizzes.findIndex((q, i) => i !== currentIdx && !resultById[q.id]?.isCorrect && q.status !== 'SUBMITTED');

  const handleSubmit = async () => {
    if (selectedIdx === null || !quiz || result?.isCorrect) return;
    setSubmitting(true);
    setRetryFeedbackById((prev) => ({ ...prev, [quiz.id]: null }));

    try {
      const res = await fetch(`/api/learning-journey/source-quiz/${quiz.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selectedOptionIndex: selectedIdx }),
      });
      const data = await res.json();
      if (data.result) {
        const resObj = data.result;
        setAttemptsById((prev) => ({
          ...prev,
          [quiz.id]: typeof resObj.attemptCount === 'number' ? resObj.attemptCount : (prev[quiz.id] || 0) + 1,
        }));
        if (resObj.batchSummary) {
          setBatchSummary(resObj.batchSummary);
        }

        if (resObj.isCorrect) {
          setResultById((prev) => ({ ...prev, [quiz.id]: resObj }));
          const qXp = (resObj.earnedXp || 0) + (resObj.questXpEarned || 0);
          const qStars = resObj.starsEarned || 0;
          const newTotalXp = earnedXpTotal + qXp;
          const newTotalStars = earnedStarsTotal + qStars;
          setEarnedXpTotal(newTotalXp);
          setEarnedStarsTotal(newTotalStars);

          if (resObj.batchSummary?.isBatchComplete || totalQuestions === 1) {
            setFinalOutcome({
              ...resObj,
              totalCheckXp: newTotalXp,
              totalCheckStars: newTotalStars,
            });
          }

          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('learning-progress-updated', { detail: resObj }));
            window.dispatchEvent(
              new CustomEvent('study-reward-earned', {
                detail: {
                  message:
                    resObj.batchSummary?.isBatchComplete || totalQuestions === 1
                      ? `Knowledge Check Completed! +${newTotalXp} ${subject} XP${newTotalStars ? ` & +${newTotalStars} Stars` : ''}`
                      : `Question ${currentIdx + 1}/${totalQuestions} Verified! +${qXp} ${subject} XP`,
                  starsEarned: qStars,
                  scoreEarned: qXp,
                  currentStreak: resObj.currentStreak || 1,
                },
              })
            );
          }
        } else {
          setWrongIndicesById((prev) => {
            if (Array.isArray(resObj.attemptedOptions)) {
              return { ...prev, [quiz.id]: resObj.attemptedOptions };
            }
            const cur = prev[quiz.id] || [];
            return { ...prev, [quiz.id]: cur.includes(selectedIdx) ? cur : [...cur, selectedIdx] };
          });
          setRetryFeedbackById((prev) => ({
            ...prev,
            [quiz.id]:
              resObj.message ||
              'Not quite! Check the newly unlocked hint above and select another option.',
          }));
        }
      }
    } catch (err) {
      console.error('Failed to submit quiz answer:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePauseAndLeave = async () => {
    if (!onSaveAndLeave) return;
    if (quiz && !savingPause) {
      setSavingPause(true);
      try {
        await fetch(`/api/learning-journey/source-quiz/${quiz.id}/pause`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            selectedOptionIndex:
              selectedIdx !== null && !wrongIndices.includes(selectedIdx) ? selectedIdx : null,
          }),
        });
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('learning-progress-updated'));
        }
      } catch (err) {
        console.error('Failed to pause quiz progress:', err);
      } finally {
        setSavingPause(false);
      }
    }
    onSaveAndLeave();
  };

  const handleProceed = () => {
    const summaryPayload = finalOutcome || result || {};
    onCheckPassed({
      ...summaryPayload,
      totalCheckXp: earnedXpTotal || summaryPayload.earnedXp || 40,
      totalCheckStars: earnedStarsTotal || summaryPayload.starsEarned || 0,
      newAccuracy: batchSummary ? batchSummary.batchAccuracy : summaryPayload.newAccuracy ?? 0,
      chapterMastered: Boolean(
        summaryPayload.chapterMastered || batchSummary?.passedMastery
      ),
    });
  };

  if (!loading && quizzes.length === 0 && loadError) {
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

  const isSubmitted = Boolean(result && result.isCorrect);
  const batchPassedMastery = Boolean(
    finalOutcome?.chapterMastered || batchSummary?.passedMastery
  );

  return (
    <div className="bg-white rounded-3xl border-2 border-stone-200 shadow-xs p-6 sm:p-8 space-y-6">
      {/* Step Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b-2 border-stone-100">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FEF3C7] border border-[#FDE68A] text-[#92400E] text-xs font-heading font-black uppercase tracking-wider">
              <BookmarkCheck className="w-3.5 h-3.5 text-[#D97706]" /> Step 3: Source-Linked Check ({totalQuestions} Question{totalQuestions === 1 ? '' : 's'})
            </span>
            {totalQuestions > 1 && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DBEAFE] border border-[#93C5FD] text-[#1E40AF] text-xs font-heading font-black tabular-nums">
                Question {currentIdx + 1} of {totalQuestions}
              </span>
            )}
            {wasResumed && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#86EFAC] text-[#166534] text-xs font-heading font-black">
                Resumed Saved Progress
              </span>
            )}
          </div>
          <h2 className="text-xl sm:text-2xl font-heading font-black text-[#1F2937]">
            Knowledge Verification: {chapterName}
          </h2>
          <p className="text-xs sm:text-sm text-[#4B5563] mt-0.5">
            {questionCountReasoning ||
              `Answer at least 80% of these ${totalQuestions} transcript-grounded question${totalQuestions === 1 ? '' : 's'} cleanly on your first try to unlock the next chapter.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          {wasResumed && !isBatchComplete && (
            <button
              type="button"
              onClick={() => loadQuiz(true)}
              className="text-xs font-heading font-bold text-stone-600 hover:text-stone-900 px-3 py-1.5 rounded-xl border border-stone-200 hover:bg-stone-50 transition-colors cursor-pointer flex items-center gap-1"
              title="Discard saved check and generate a fresh set"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Start Fresh</span>
            </button>
          )}
          {onSaveAndLeave && (
            <button
              type="button"
              onClick={handlePauseAndLeave}
              disabled={savingPause}
              className="text-xs font-heading font-bold text-[#1F2937] hover:bg-stone-100 px-3.5 py-1.5 rounded-xl border-2 border-stone-300 bg-white transition-colors cursor-pointer disabled:opacity-50"
            >
              {savingPause ? 'Saving...' : 'Save & Resume Later'}
            </button>
          )}
        </div>
      </div>

      {/* Multi-Question Stepper & Live 80% Mastery Tracker */}
      {totalQuestions > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-stone-50 border border-stone-200 rounded-2xl p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {quizzes.map((q, idx) => {
              const qVerified = Boolean(resultById[q.id]?.isCorrect) || q.status === 'SUBMITTED';
              const qClean = qVerified && (resultById[q.id]?.firstAttemptClean ?? (!q.firstAttemptFailed && !wrongIndicesById[q.id]?.length));
              const isCurrent = idx === currentIdx;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-heading font-black transition-all flex items-center gap-1.5 cursor-pointer border-2 ${
                    isCurrent
                      ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1E40AF] shadow-2xs'
                      : qVerified && qClean
                      ? 'border-[#86EFAC] bg-[#DCFCE7] text-[#166534]'
                      : qVerified
                      ? 'border-amber-300 bg-amber-50 text-amber-900'
                      : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                  }`}
                >
                  <span>Q{idx + 1}</span>
                  {qVerified && <CheckCircle2 className="w-3.5 h-3.5" />}
                </button>
              );
            })}
          </div>

          <div className="text-xs font-heading font-bold text-[#1F2937] flex items-center gap-2 tabular-nums">
            <span className="text-[#4B5563]">Clean Score:</span>
            <span className={`px-2.5 py-0.5 rounded-full border ${batchAccuracyPct >= 80 ? 'bg-[#DCFCE7] text-[#166534] border-[#86EFAC]' : 'bg-white text-[#1F2937] border-stone-200'}`}>
              {cleanCorrectCount}/{totalQuestions} ({batchAccuracyPct}%) · Goal 80%
            </span>
          </div>
        </div>
      )}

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

        {/* In-Quiz 3-Layer Progressive Hint Ladder (fresh per question) */}
        <QuizHintLadder
          key={quiz.id}
          hints={quiz.hints}
          attemptsCount={attemptsCount}
          isCorrect={isSubmitted}
        />

        {/* If wrong attempt occurred, show friendly feedback with attempt count */}
        {retryFeedback && !isSubmitted && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border-2 border-amber-200 text-amber-900 flex flex-wrap items-center justify-between gap-2 text-xs font-heading font-bold animate-in fade-in duration-200 shadow-2xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{retryFeedback}</span>
            </div>
            <span className="text-[11px] text-amber-800 bg-amber-200/70 px-2.5 py-0.5 rounded-full font-bold shrink-0">
              Attempt {attemptsCount} · Retry with Hints
            </span>
          </div>
        )}

        {/* 4 Choices */}
        <div className="grid grid-cols-1 gap-3">
          {quiz.options.map((opt, idx) => {
            const isSelected = selectedIdx === idx;
            const isVerified = isSubmitted;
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
                onClick={() => canClick && setSelectedById((prev) => ({ ...prev, [quiz.id]: idx }))}
                className={`p-4 rounded-2xl border-2 transition-all flex items-center justify-between gap-3 ${
                  canClick ? 'cursor-pointer hover:bg-stone-50' : 'cursor-default'
                } ${cardStyle}`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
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

      {/* Per-Question Verified Feedback Sheet */}
      {isSubmitted && (
        <div className="p-5 rounded-2xl border-2 space-y-3 bg-[#DCFCE7] border-[#86EFAC] text-[#166534] animate-in fade-in duration-200 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-heading font-black uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
              Question {currentIdx + 1} Verified
              {result.earnedXp > 0 ? ` (+${result.earnedXp} ${subject} XP` : ''}
              {result.questXpEarned > 0 ? ` · +${result.questXpEarned} Quest XP` : ''}
              {result.earnedXp > 0 ? ')' : ''}
            </span>
            {result.firstAttemptClean === false ? (
              <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-heading font-black px-2.5 py-0.5 rounded-full">
                Solved with Hints (Doesn&apos;t count as Clean First-Try)
              </span>
            ) : (
              <span className="bg-white text-[#15803D] border border-[#86EFAC] text-[11px] font-heading font-black px-2.5 py-0.5 rounded-full">
                Clean First-Try ✓
              </span>
            )}
          </div>

          <div className="text-xs leading-relaxed font-medium">
            <MarkdownMath
              content={quiz.explanation || result.explanation || 'Consult the cited chapter reference to review the foundational concept.'}
              variant="assistant"
            />
          </div>
        </div>
      )}

      {/* Batch Final Score Banner when all N questions are complete */}
      {isBatchComplete && (
        <div
          className={`p-5 rounded-2xl border-2 space-y-2 shadow-xs ${
            batchPassedMastery
              ? 'bg-[#ECFDF5] border-[#34D399] text-[#065F46]'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-heading font-black flex items-center gap-2">
              <Trophy className={`w-4 h-4 ${batchPassedMastery ? 'text-[#15803D]' : 'text-amber-600'}`} />
              {batchPassedMastery
                ? `Chapter Mastered! (${cleanCorrectCount}/${totalQuestions} clean · ${batchAccuracyPct}%)`
                : `Check Completed: ${cleanCorrectCount}/${totalQuestions} clean (${batchAccuracyPct}%) — Need ≥80% to Unlock Next Chapter`}
            </span>
            {finalOutcome?.unlockedNextChapter && (
              <span className="bg-[#15803D] text-white text-[11px] font-heading font-black px-3 py-1 rounded-full">
                Unlocked: {finalOutcome.unlockedNextChapter}
              </span>
            )}
          </div>
          <p className="text-xs font-medium opacity-90">
            {batchPassedMastery
              ? 'You met the ≥80% mastery threshold across the generated check questions. Your progress tree has been updated!'
              : 'Because one or more questions required hint retries, clean accuracy is under 80%. You can retake a fresh check set right away or wrap up and revisit anytime.'}
          </p>
        </div>
      )}

      {/* Bottom Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-stone-100">
        <div className="text-xs text-stone-500">
          {!isSubmitted ? (
            <span className="flex items-center gap-1.5 font-medium text-amber-700">
              <AlertCircle className="w-4 h-4 text-amber-500" />
              {attemptsCount > 0
                ? `Attempt ${attemptsCount} submitted. Select an option to try again.`
                : `Verify Question ${currentIdx + 1} of ${totalQuestions} to continue.`}
            </span>
          ) : !isBatchComplete ? (
            <span className="flex items-center gap-1.5 font-heading font-bold text-[#15803D]">
              <CheckCircle2 className="w-4 h-4" />
              {verifiedCount} of {totalQuestions} completed · Advance to the next question.
            </span>
          ) : (
            <span className="flex items-center gap-1.5 font-heading font-bold text-[#15803D]">
              <CheckCircle2 className="w-4 h-4" />
              {batchPassedMastery
                ? 'All questions checked and ≥80% mastery achieved!'
                : 'All questions reviewed. Retake for ≥80% or proceed to Wrap-up.'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 self-end sm:self-auto">
          {!isSubmitted ? (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={selectedIdx === null || wrongIndices.includes(selectedIdx) || submitting}
              className="px-6 py-3 rounded-2xl text-xs sm:text-sm font-heading font-black text-white bg-[#2563EB] hover:bg-[#1D4ED8] border-b-4 border-[#1E40AF] shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-40 active:translate-y-0.5"
            >
              <span>{submitting ? 'Verifying...' : attemptsCount > 0 ? 'Submit Next Attempt' : 'Submit Answer & Check'}</span>
            </button>
          ) : !isBatchComplete && nextUnansweredIdx !== -1 ? (
            <button
              type="button"
              onClick={() => setCurrentIdx(nextUnansweredIdx)}
              className="px-7 py-3 rounded-2xl text-xs sm:text-sm font-heading font-black text-white bg-[#2563EB] hover:bg-[#1D4ED8] border-b-4 border-[#1E40AF] shadow-md transition-all flex items-center gap-2 cursor-pointer active:translate-y-0.5"
            >
              <span>Next Question ({nextUnansweredIdx + 1} of {totalQuestions})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <>
              {!batchPassedMastery && (
                <button
                  type="button"
                  onClick={() => loadQuiz(true)}
                  className="px-4 py-3 rounded-2xl text-xs font-heading font-black text-[#1E40AF] bg-[#DBEAFE] hover:bg-[#BFDBFE] border-2 border-[#93C5FD] transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retake Knowledge Check Set</span>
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
