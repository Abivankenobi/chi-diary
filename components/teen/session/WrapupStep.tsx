'use client';

import React, { useState } from 'react';
import { BookOpen, Sparkles, CheckCircle2, Save, Plus, X, Clock, Star } from 'lucide-react';

interface WrapupStepProps {
  subject: string;
  chapterName: string;
  problem: string;
  quizResult: any;
  onSessionSaved: (summary: any) => void;
}

export default function WrapupStep({
  subject,
  chapterName,
  problem,
  quizResult,
  onSessionSaved,
}: WrapupStepProps) {
  const [sessionTitle, setSessionTitle] = useState(`${chapterName} Mastery Session`);
  const [sessionNotes, setSessionNotes] = useState(
    `Studied ${subject}: ${chapterName}.\n\nWorked through practice problem:\n"${problem}"\n\nKnowledge check verification complete: ${quizResult?.isCorrect ? 'Verified correct on primary source check.' : 'Reviewed foundational reference.'}`
  );
  const [keyPointers, setKeyPointers] = useState<string[]>([
    `Applied core concept for ${chapterName}`,
    `Verified working steps and cross-referenced with source reference`,
  ]);
  const [pointerInput, setPointerInput] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(25);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleAddPointer = () => {
    if (!pointerInput.trim()) return;
    setKeyPointers([...keyPointers, pointerInput.trim()]);
    setPointerInput('');
  };

  const handleRemovePointer = (idx: number) => {
    setKeyPointers(keyPointers.filter((_, i) => i !== idx));
  };

  const handleAutoExtract = async () => {
    setIsExtracting(true);
    try {
      const res = await fetch('/api/notebook/extract-pointers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: sessionNotes, subjectName: subject }),
      });
      const data = await res.json();
      if (data.pointers && data.pointers.length > 0) {
        setKeyPointers(data.pointers);
      }
    } catch (err) {
      console.error('Failed to extract pointers:', err);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleSaveSession = async () => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/notebook/entry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectId: subject,
          subjectNumber: 1,
          subjectName: subject,
          sessionTitle,
          keyPointers,
          sessionNotes,
          durationMinutes,
        }),
      });
      const data = await res.json();

      const summary = {
        subject,
        chapterName,
        totalXp: (quizResult?.earnedXp || 40) + 25 + (quizResult?.chapterMastered ? 50 : 0),
        stars: data.reward?.starsEarned || 2,
        currentStreak: data.reward?.currentStreak || 3,
        chapterMastered: quizResult?.chapterMastered || false,
        unlockedNextChapter: quizResult?.unlockedNextChapter || null,
        durationMinutes,
      };

      if (data.reward) {
        window.dispatchEvent(new CustomEvent('study-reward-earned', { detail: data.reward }));
      }

      onSessionSaved(summary);
    } catch (err) {
      console.error('Failed to save session:', err);
      // Fallback summary
      onSessionSaved({
        subject,
        chapterName,
        totalXp: 65,
        stars: 2,
        currentStreak: 3,
        chapterMastered: quizResult?.chapterMastered || false,
        unlockedNextChapter: quizResult?.unlockedNextChapter || null,
        durationMinutes,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border-2 border-stone-200 shadow-xs p-6 sm:p-8 space-y-6">
      {/* Step Header */}
      <div className="pb-4 border-b-2 border-stone-100">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCFCE7] border border-[#86EFAC] text-[#166534] text-xs font-heading font-black uppercase tracking-wider mb-2">
          <BookOpen className="w-3.5 h-3.5 text-[#15803D]" /> Step 4: Session Wrap-up &amp; Notes
        </span>
        <h2 className="text-xl sm:text-2xl font-heading font-black text-[#1F2937]">
          Save Your Takeaways: {chapterName}
        </h2>
        <p className="text-xs sm:text-sm text-[#4B5563] mt-0.5">
          Notes and synthesized takeaways are stored permanently in your notebook so they can be recalled in future warm-ups.
        </p>
      </div>

      {/* Form Fields */}
      <div className="space-y-4">
        {/* Title */}
        <div>
          <label className="block text-xs font-heading font-bold text-[#4B5563] uppercase tracking-wider mb-1.5">
            Session Title
          </label>
          <input
            type="text"
            value={sessionTitle}
            onChange={(e) => setSessionTitle(e.target.value)}
            className="w-full bg-stone-50 border-2 border-stone-300 rounded-xl px-4 py-2.5 text-sm font-heading font-bold text-[#1F2937] focus:outline-none focus:border-[#15803D]"
          />
        </div>

        {/* Detailed Notes */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-heading font-bold text-[#4B5563] uppercase tracking-wider">
              Session Notes (Prefilled from Practice &amp; Check)
            </label>
            <button
              type="button"
              onClick={handleAutoExtract}
              disabled={isExtracting}
              className="text-xs font-heading font-black text-[#15803D] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isExtracting ? 'Extracting with AI...' : 'AI Auto-Extract Pointers'}</span>
            </button>
          </div>
          <textarea
            rows={5}
            value={sessionNotes}
            onChange={(e) => setSessionNotes(e.target.value)}
            className="w-full bg-stone-50 border-2 border-stone-300 rounded-xl p-3.5 text-xs sm:text-sm text-[#1F2937] leading-relaxed focus:outline-none focus:border-[#15803D]"
          />
        </div>

        {/* Key Pointers Editor */}
        <div>
          <label className="block text-xs font-heading font-bold text-[#4B5563] uppercase tracking-wider mb-2">
            Key Revision Pointers (Shown in Future Warm-Ups)
          </label>
          <div className="space-y-2 mb-3">
            {keyPointers.map((p, idx) => (
              <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-stone-100 border border-stone-200 text-xs text-[#1F2937]">
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 rounded-full bg-[#15803D] text-white flex items-center justify-center font-heading font-black text-[10px]">
                    &bull;
                  </span>
                  <span>{p}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemovePointer(idx)}
                  className="text-stone-400 hover:text-stone-700"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={pointerInput}
              onChange={(e) => setPointerInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddPointer())}
              placeholder="Add another key takeaway..."
              className="flex-1 bg-stone-50 border-2 border-stone-300 rounded-xl px-3.5 py-2 text-xs text-[#1F2937] focus:outline-none focus:border-[#15803D]"
            />
            <button
              type="button"
              onClick={handleAddPointer}
              className="px-3.5 py-2 rounded-xl text-xs font-heading font-bold bg-stone-100 hover:bg-stone-200 border-2 border-stone-200"
            >
              Add
            </button>
          </div>
        </div>

        {/* Duration Chips */}
        <div>
          <label className="block text-xs font-heading font-bold text-[#4B5563] uppercase tracking-wider mb-2">
            Session Duration
          </label>
          <div className="flex items-center gap-2">
            {[15, 25, 45, 60].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setDurationMinutes(mins)}
                className={`px-3 py-1.5 rounded-xl text-xs font-heading font-bold transition-all border ${
                  durationMinutes === mins
                    ? 'bg-[#15803D] text-white border-[#14532D] shadow-2xs'
                    : 'bg-stone-50 hover:bg-stone-100 text-[#4B5563] border-stone-200'
                }`}
              >
                {mins} mins
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex items-center justify-end pt-4 border-t border-stone-100">
        <button
          type="button"
          onClick={handleSaveSession}
          disabled={isSaving}
          className="w-full sm:w-auto px-8 py-3.5 rounded-2xl text-xs sm:text-sm font-heading font-black text-white bg-[#15803D] hover:bg-[#166534] border-b-4 border-[#14532D] shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:translate-y-0.5 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? 'Saving Session...' : 'Save & Finish Session (+2 ⭐)'}</span>
        </button>
      </div>
    </div>
  );
}
