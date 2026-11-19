'use client';

import React, { useState } from 'react';
import { BookOpen, HelpCircle, CheckCircle2, XCircle, Award, Sparkles, ChevronRight, RefreshCw } from 'lucide-react';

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

export default function SourceQuizWidget() {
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

  const handleGenerateNew = async (topicName: string) => {
    setLoading(true);
    setResult(null);
    setSelectedIdx(null);
    try {
      const res = await fetch('/api/learning-journey/source-quiz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topicName, subject: 'Mathematics' }),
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
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6 mb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-stone-200/80">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-[11px] font-bold uppercase tracking-wider mb-1.5">
            <BookOpen className="w-3.5 h-3.5 text-blue-600" />
            Source-Linked Knowledge Check
          </span>
          <h3 className="text-lg font-black text-stone-900 tracking-tight">
            Consult Your Source: {quiz.topic}
          </h3>
          <p className="text-xs text-stone-500 font-medium">
            AI explanations intentionally leave out key details. Verify your notes & textbook to complete this mission.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleGenerateNew('Cellular Respiration and ATP')}
            disabled={loading}
            className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 transition flex items-center gap-1"
          >
            {loading ? <RefreshCw className="w-3 h-3 animate-spin" /> : 'Biology Check'}
          </button>
          <button
            onClick={() => handleGenerateNew('Newton Laws and Momentum')}
            disabled={loading}
            className="text-xs font-semibold px-3 py-1.5 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 transition flex items-center gap-1"
          >
            {loading ? <RefreshCw className="w-3 h-3 animate-spin" /> : 'Physics Check'}
          </button>
        </div>
      </div>

      {/* Required Source Notice Box */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 mb-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <span className="text-[10px] uppercase font-bold text-amber-800 tracking-wider block mb-0.5">
            Required Study Reference
          </span>
          <p className="text-xs font-bold text-amber-950">
            📖 {quiz.sourceReference}
          </p>
        </div>
        <div className="bg-white/80 border border-amber-300/80 px-3 py-1.5 rounded-xl text-[11px] text-amber-900 font-medium shrink-0">
          <strong>Omitted detail:</strong> {quiz.omittedDetail.slice(0, 70)}...
        </div>
      </div>

      {/* Quiz Question */}
      <div className="mb-5">
        <h4 className="text-sm font-bold text-stone-900 leading-snug mb-3">
          {quiz.quizQuestion}
        </h4>

        {/* 4 Choices */}
        <div className="grid grid-cols-1 gap-2.5">
          {quiz.options.map((opt, idx) => {
            const isSelected = selectedIdx === idx;
            const isCorrect = result && result.correctOptionIndex === idx;
            const isWrong = result && isSelected && !result.isCorrect;

            let btnStyle = 'border-stone-200 bg-stone-50 hover:bg-stone-100/80 text-stone-800';
            if (isSelected && !result) {
              btnStyle = 'border-blue-500 bg-blue-50 text-blue-900 ring-2 ring-blue-500/20';
            } else if (isCorrect) {
              btnStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/30';
            } else if (isWrong) {
              btnStyle = 'border-rose-500 bg-rose-50 text-rose-950 ring-2 ring-rose-500/30';
            }

            return (
              <button
                key={idx}
                onClick={() => !result && setSelectedIdx(idx)}
                disabled={!!result}
                className={`p-3.5 rounded-xl border text-left text-xs font-medium transition flex items-center justify-between gap-3 ${btnStyle}`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-5 h-5 rounded-full bg-white border border-stone-300 text-stone-700 flex items-center justify-center font-bold text-[10px]">
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span>{opt}</span>
                </div>

                {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                {isWrong && <XCircle className="w-4 h-4 text-rose-600 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Submit Button & Feedback */}
      {!result ? (
        <div className="flex items-center justify-between pt-3 border-t border-stone-200/80">
          <span className="text-[11px] text-stone-500 font-medium">
            No self-rated confidence bypass: Your objective score verifies real study.
          </span>
          <button
            onClick={handleSubmit}
            disabled={selectedIdx === null || submitting}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs px-5 py-2.5 rounded-xl transition shadow-xs flex items-center gap-1.5"
          >
            {submitting ? 'Verifying...' : 'Submit Answer (Earn +40 XP)'}
          </button>
        </div>
      ) : (
        <div className={`p-4 rounded-2xl border ${
          result.isCorrect ? 'bg-emerald-50 border-emerald-200 text-emerald-950' : 'bg-rose-50 border-rose-200 text-rose-950'
        }`}>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
              {result.isCorrect ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Source Verified! +{result.earnedXp} XP Awarded
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-rose-600" /> Not quite right (+{result.earnedXp} XP for trying)
                </>
              )}
            </span>
            <span className="text-[11px] font-semibold">
              Source: {result.sourceReference}
            </span>
          </div>
          <p className="text-xs leading-relaxed font-medium">
            {result.explanation}
          </p>
        </div>
      )}
    </div>
  );
}
