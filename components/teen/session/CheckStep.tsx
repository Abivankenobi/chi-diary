'use client';

import React, { useState, useEffect } from 'react';
import { BookOpen, CheckCircle2, XCircle, ArrowRight, RefreshCw, BookmarkCheck, AlertCircle } from 'lucide-react';

interface SourceQuizData {
  id: string;
  topic: string;
  sourceReference: string;
  omittedDetail: string;
  quizQuestion: string;
  options: string[];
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

  const [quiz, setQuiz] = useState<SourceQuizData | null>(null);

  const loadQuiz = async () => {
    setLoading(true);
    setResult(null);
    setSelectedIdx(null);
    setLoadError(null);
    try {
      let res: Response;
      if (chapterName && conversationHistory && conversationHistory.length > 0) {
        // Fresh question grounded in what the student and companion just discussed
        res = await fetch('/api/learning-journey/source-quiz/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: chapterName,
            subject,
            conversationId: conversationId || null,
            conversationHistory,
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
    if (selectedIdx === null || !quiz) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/learning-journey/source-quiz/${quiz.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ selectedOptionIndex: selectedIdx }),
      });
      const data = await res.json();
      if (data.result) {
        setResult(data.result);
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('learning-progress-updated', { detail: data.result }));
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
            onClick={loadQuiz}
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
          <strong className="font-heading font-bold">Omitted detail:</strong> {quiz.omittedDetail}
        </div>
      </div>

      {/* Quiz Question Statement */}
      <div className="space-y-4">
        <h4 className="text-base sm:text-lg font-heading font-bold text-[#1F2937] leading-snug">
          {quiz.quizQuestion}
        </h4>

        {/* 4 Choices */}
        <div className="grid grid-cols-1 gap-3">
          {quiz.options.map((opt, idx) => {
            const isSelected = selectedIdx === idx;
            const isCorrect = isSubmitted && result.correctOptionIndex === idx;
            const isWrong = isSubmitted && isSelected && !result.isCorrect;

            let cardStyle = 'border-stone-200 hover:border-stone-300 bg-stone-50/50';
            if (isSubmitted) {
              if (isCorrect) {
                cardStyle = 'border-[#86EFAC] bg-[#DCFCE7] text-[#166534] ring-2 ring-[#86EFAC]/40';
              } else if (isWrong) {
                cardStyle = 'border-rose-300 bg-rose-50 text-rose-900';
              } else {
                cardStyle = 'border-stone-200 opacity-50 bg-stone-50';
              }
            } else if (isSelected) {
              cardStyle = 'border-[#2563EB] bg-[#EFF6FF] text-[#1E40AF] ring-2 ring-[#93C5FD]/40';
            }

            return (
              <div
                key={idx}
                onClick={() => !isSubmitted && setSelectedIdx(idx)}
                className={`p-4 rounded-2xl border-2 transition-all flex items-center justify-between gap-3 ${
                  !isSubmitted ? 'cursor-pointer hover:bg-stone-50' : 'cursor-default'
                } ${cardStyle}`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-7 h-7 rounded-xl flex items-center justify-center font-heading font-black text-xs shrink-0 ${
                      isSelected ? 'bg-[#2563EB] text-white' : 'bg-white border border-stone-200 text-stone-600'
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="text-xs sm:text-sm font-medium leading-relaxed">{opt}</span>
                </div>

                {isSubmitted && isCorrect && (
                  <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0" />
                )}
                {isSubmitted && isWrong && (
                  <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Submitted Result / Feedback Sheet */}
      {isSubmitted && (
        <div
          className={`p-5 rounded-2xl border-2 space-y-3 animate-in fade-in duration-200 ${
            result.isCorrect
              ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#166534]'
              : 'bg-[#FEF3C7] border-[#FDE68A] text-[#92400E]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-heading font-black uppercase tracking-wider flex items-center gap-1.5">
              {result.isCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                  Verified Correctly (+{result.earnedXp || 40} XP)
                </>
              ) : (
                <>
                  <AlertCircle className="w-4 h-4 text-[#D97706]" />
                  Review Your Source Reference
                </>
              )}
            </span>
            {result.chapterMastered && (
              <span className="bg-[#15803D] text-white text-[11px] font-heading font-black px-2.5 py-0.5 rounded-full">
                CHAPTER MASTERED! 🏆
              </span>
            )}
          </div>

          <p className="text-xs leading-relaxed font-medium">
            {quiz.explanation || result.explanation || 'Consult the cited chapter reference to review the foundational concept.'}
          </p>

          {!result.isCorrect && (
            <div className="pt-2 flex items-center justify-end">
              <button
                type="button"
                onClick={loadQuiz}
                className="px-3.5 py-1.5 rounded-xl text-xs font-heading font-black bg-white border border-[#FDE68A] text-[#92400E] hover:bg-[#FEF3C7] shadow-2xs flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Try Another Source Question</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Bottom Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-stone-100">
        <div className="text-xs text-stone-500">
          {!isSubmitted ? (
            <span className="flex items-center gap-1.5 font-medium text-amber-700">
              <AlertCircle className="w-4 h-4 text-amber-500" />
              Wrap-up is locked until an answer is submitted.
            </span>
          ) : (
            <span className="flex items-center gap-1.5 font-heading font-bold text-[#15803D]">
              <CheckCircle2 className="w-4 h-4" />
              Check submitted! You may now proceed to Wrap-up.
            </span>
          )}
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto">
          {!isSubmitted ? (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={selectedIdx === null || submitting}
              className="px-6 py-3 rounded-2xl text-xs sm:text-sm font-heading font-black text-white bg-[#2563EB] hover:bg-[#1D4ED8] border-b-4 border-[#1E40AF] shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-40 active:translate-y-0.5"
            >
              <span>{submitting ? 'Verifying...' : 'Submit Answer & Check'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleProceed}
              className="px-7 py-3 rounded-2xl text-xs sm:text-sm font-heading font-black text-white bg-[#15803D] hover:bg-[#166534] border-b-4 border-[#14532D] shadow-md transition-all flex items-center gap-2 cursor-pointer active:translate-y-0.5"
            >
              <span>Proceed to Session Wrap-up</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
