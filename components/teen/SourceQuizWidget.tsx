'use client';

import React, { useState, useEffect } from 'react';
import { BookOpen, CheckCircle2, XCircle, RefreshCw } from 'lucide-react';
import Button from '@/components/ui/Button';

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

interface SourceQuizWidgetProps {
  selectedSubject?: string;
  onSelectSubject?: (subj: string) => void;
}

export default function SourceQuizWidget({
  selectedSubject = 'Mathematics',
  onSelectSubject,
}: SourceQuizWidgetProps) {
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [result, setResult] = useState<any>(null);

  const [quiz, setQuiz] = useState<SourceQuizData>({
    id: 'sq-demo-1',
    topic: 'Quadratic Formula and Discriminant',
    sourceReference: 'Chapter 5, Section 4 of Algebra II: Foundations and Applications',
    omittedDetail: 'The specific nature of the roots when the discriminant is a positive integer that is not a perfect square.',
    quizQuestion: 'Given a quadratic equation with rational coefficients, if the discriminant (b² - 4ac) is a positive integer that is NOT a perfect square, what can be concluded about the roots?',
    options: [
      'The roots are rational and equal.',
      'The roots are irrational and conjugate pairs.',
      'The roots are complex numbers with non-zero imaginary parts.',
      'The roots are rational and distinct.'
    ],
    status: 'PENDING'
  });

  // Fetch subject-specific quiz whenever selectedSubject changes
  useEffect(() => {
    if (!selectedSubject) return;
    setLoading(true);
    setResult(null);
    setSelectedIdx(null);
    fetch(`/api/learning-journey/quiz?subject=${encodeURIComponent(selectedSubject)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.quiz) {
          setQuiz(data.quiz);
        }
      })
      .catch((err) => console.error('Failed to load quiz for subject:', err))
      .finally(() => setLoading(false));
  }, [selectedSubject]);

  const handleGenerateNew = async (topicName?: string) => {
    setLoading(true);
    setResult(null);
    setSelectedIdx(null);
    try {
      const res = await fetch('/api/learning-journey/source-quiz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topicName || quiz.topic,
          subject: selectedSubject || 'Mathematics',
        }),
      });
      const data = await res.json();
      if (data.quiz) {
        setQuiz(data.quiz);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (selectedIdx === null) return;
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
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border-2 border-stone-200 shadow-xs p-6 sm:p-8 mb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-5 border-b-2 border-stone-100">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DBEAFE] border border-[#93C5FD] text-[#1E40AF] text-xs font-heading font-extrabold uppercase tracking-wider mb-2">
            <BookOpen className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
            Source-Linked Knowledge Check
          </span>
          <h3 className="text-xl sm:text-2xl font-heading font-black text-[#1F2937] tracking-tight">
            Consult Your Source: {quiz.topic}
          </h3>
          <p className="text-xs sm:text-sm text-[#4B5563] font-medium mt-1">
            AI explanations intentionally leave out key details. Verify your notes &amp; textbook to complete this mission.
          </p>
        </div>

        {/* Dynamic Course Pill & Regenerate Control */}
        <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
          <span className="text-xs font-heading font-extrabold px-3 py-1.5 rounded-xl bg-stone-100 text-[#1F2937] border-2 border-stone-200">
            {selectedSubject}
          </span>
          <button
            type="button"
            onClick={() => handleGenerateNew()}
            disabled={loading}
            className="text-xs font-heading font-bold px-3.5 py-1.5 rounded-xl transition-all bg-[#2563EB] text-white hover:bg-[#1D4ED8] flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>New Question</span>
          </button>
        </div>
      </div>

      {/* Required Study Reference Box (Wrapped in full without truncation) */}
      <div className="bg-[#FEF3C7] border-2 border-[#FDE68A] rounded-2xl p-5 mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="text-xs font-heading font-black uppercase tracking-wider text-[#92400E] block">
            Required Study Reference
          </span>
          <p className="text-sm font-heading font-extrabold text-[#92400E] flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-[#D97706] shrink-0" aria-hidden="true" />
            {quiz.sourceReference}
          </p>
        </div>
        <div className="bg-white/90 border-2 border-[#FDE68A] px-4 py-2.5 rounded-xl text-xs sm:text-sm text-[#92400E] font-medium leading-relaxed max-w-xl whitespace-normal break-words">
          <strong className="font-heading font-bold">Omitted detail:</strong> {quiz.omittedDetail}
        </div>
      </div>

      {/* Quiz Question */}
      <div className="mb-6">
        <h4 className="text-lg sm:text-xl font-heading font-bold text-[#1F2937] leading-snug mb-4">
          {quiz.quizQuestion}
        </h4>

        {/* 4 Choices (Selectable Cards) */}
        <div className="grid grid-cols-1 gap-3">
          {quiz.options.map((opt, idx) => {
            const isSelected = selectedIdx === idx;
            const isCorrect = result && result.correctOptionIndex === idx;
            const isWrong = result && isSelected && !result.isCorrect;

            let cardStyle = 'border-stone-200 bg-white hover:bg-stone-50 text-[#1F2937]';
            let badgeStyle = 'bg-stone-100 text-[#4B5563] border-stone-300';

            if (isSelected && !result) {
              cardStyle = 'border-[#2563EB] bg-[#EFF6FF] text-[#1E40AF] ring-2 ring-blue-300';
              badgeStyle = 'bg-[#2563EB] text-white border-[#1D4ED8]';
            } else if (isCorrect) {
              cardStyle = 'border-[#15803D] bg-[#DCFCE7] text-[#166534] ring-2 ring-green-300';
              badgeStyle = 'bg-[#15803D] text-white border-[#14532D]';
            } else if (isWrong) {
              cardStyle = 'border-[#DC2626] bg-[#FEE2E2] text-[#991B1B] ring-2 ring-red-300';
              badgeStyle = 'bg-[#DC2626] text-white border-[#B91C1C]';
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => !result && setSelectedIdx(idx)}
                disabled={!!result}
                className={`p-4 rounded-2xl border-2 text-left font-medium transition-all flex items-center justify-between gap-4 select-none ${cardStyle} ${
                  result ? 'cursor-default' : 'cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span className={`w-8 h-8 rounded-xl border-2 flex items-center justify-center font-heading font-black text-xs shrink-0 ${badgeStyle}`}>
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="text-sm font-semibold">{opt}</span>
                </div>

                {isCorrect && <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0" aria-hidden="true" />}
                {isWrong && <XCircle className="w-5 h-5 text-[#DC2626] shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sticky Bottom Action Bar & Result */}
      {!result ? (
        <div className="sticky bottom-4 z-20 bg-white/95 backdrop-blur-md border-2 border-stone-200 rounded-2xl p-4 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-xs sm:text-sm text-[#4B5563] font-medium">
            No self-rated confidence bypass: Your objective score verifies real study.
          </span>
          <Button
            variant="primary"
            size="md"
            onClick={handleSubmit}
            disabled={selectedIdx === null || submitting}
            className="w-full sm:w-auto"
          >
            {submitting ? 'Verifying...' : 'Submit Answer (Earn +40 XP)'}
          </Button>
        </div>
      ) : (
        <div className={`p-5 rounded-2xl border-2 animate-in fade-in duration-200 ${
          result.isCorrect ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#166534]' : 'bg-[#FEE2E2] border-[#FCA5A5] text-[#991B1B]'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-heading font-black uppercase tracking-wider flex items-center gap-2">
              {result.isCorrect ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-[#15803D]" aria-hidden="true" />
                  Source Verified! +{result.earnedXp} XP Awarded
                </>
              ) : (
                <>
                  <XCircle className="w-5 h-5 text-[#DC2626]" aria-hidden="true" />
                  Not quite right (+{result.earnedXp} XP for trying)
                </>
              )}
            </span>
            <span className="text-xs font-heading font-bold">
              Source: {result.sourceReference}
            </span>
          </div>
          <p className="text-xs sm:text-sm leading-relaxed font-medium">
            {result.explanation}
          </p>

          {/* Upward Chapter Mastery Celebration Banner */}
          {result.chapterMastered && (
            <div className="mt-4 p-4 bg-gradient-to-r from-[#15803D] to-[#166534] text-white rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md border-2 border-[#14532D] animate-in zoom-in-95 duration-300">
              <div className="flex items-center gap-3">
                <span className="text-2xl p-2 bg-white/20 rounded-xl">🏆</span>
                <div>
                  <span className="text-xs font-heading font-black uppercase tracking-wider block">
                    Chapter Mastered! (+50 XP Milestone Bonus)
                  </span>
                  <span className="text-xs text-white/95 font-medium leading-relaxed block mt-0.5">
                    {result.unlockedNextChapter
                      ? `Demonstrated ${Math.round(result.newAccuracy * 100)}% accuracy. Next chapter "${result.unlockedNextChapter}" is now unlocked in your learning pathway!`
                      : `Demonstrated ${Math.round(result.newAccuracy * 100)}% accuracy on ${result.chapterName}!`}
                  </span>
                </div>
              </div>
              <span className="text-xs font-heading font-black bg-white/25 border border-white/40 px-3 py-1.5 rounded-xl shrink-0 self-start sm:self-center">
                Tree Progressed ↑
              </span>
            </div>
          )}

          <div className="mt-4 pt-3 border-t border-stone-200/40 flex items-center justify-end">
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setSelectedIdx(null);
              }}
              className="text-xs font-heading font-bold px-3.5 py-1.5 rounded-xl transition-all text-[#4B5563] hover:text-[#1F2937] bg-white border border-stone-200 shadow-xs cursor-pointer"
            >
              Reset / Practice Another
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
