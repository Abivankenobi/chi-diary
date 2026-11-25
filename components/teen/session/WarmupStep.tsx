'use client';

import React, { useState, useEffect } from 'react';
import { BookOpen, Sparkles, MessageSquare, ArrowRight, SkipForward, CheckCircle2 } from 'lucide-react';
import { useCompanionChat } from '../CompanionChatContext';

interface WarmupStepProps {
  subject: string;
  chapterName: string;
  onComplete: () => void;
  onOpenCompanionChat?: () => void;
}

export default function WarmupStep({
  subject,
  chapterName,
  onComplete,
  onOpenCompanionChat,
}: WarmupStepProps) {
  const [loading, setLoading] = useState(true);
  const [lastPointers, setLastPointers] = useState<string[]>([]);
  const [lastSessionTitle, setLastSessionTitle] = useState<string>('');
  const [recallQuestionAsked, setRecallQuestionAsked] = useState(false);

  const { sendMessage } = useCompanionChat();

  useEffect(() => {
    fetch('/api/notebook/entries')
      .then((r) => r.json())
      .then((data) => {
        if (data.entries && data.entries.length > 0) {
          const match = data.entries.find((e: any) => e.subjectName === subject || e.subjectId === subject);
          if (match && match.keyPointers && match.keyPointers.length > 0) {
            setLastPointers(match.keyPointers);
            setLastSessionTitle(match.sessionTitle);
          } else {
            // Default curriculum recall pointers
            setLastPointers([
              `Review foundational terms and definitions for ${chapterName}`,
              `Verify prerequisite formulas before applying complex derivations`,
              `Check signs, coefficients, and boundary values carefully`,
            ]);
            setLastSessionTitle(`${chapterName} Foundations`);
          }
        } else {
          setLastPointers([
            `Review foundational concepts for ${chapterName}`,
            `Focus on identifying the core pattern before calculating`,
            `Check your working steps line by line`,
          ]);
          setLastSessionTitle(`${chapterName} Concept Overview`);
        }
      })
      .catch(() => {
        setLastPointers([
          `Review core concepts and problem patterns for ${chapterName}`,
          `Double-check your working steps line by line`,
        ]);
        setLastSessionTitle(`${chapterName} Warm-up`);
      })
      .finally(() => setLoading(false));
  }, [subject, chapterName]);

  const handleAskCompanionRecall = async () => {
    setRecallQuestionAsked(true);
    onOpenCompanionChat?.();
    const prompt = `We are starting our study session on ${subject} — "${chapterName}".
Here are our key pointers from before:
${lastPointers.map((p, i) => `${i + 1}. ${p}`).join('\n')}

Can you ask me 1 quick recall check-in question to test my understanding before I start practicing?`;
    await sendMessage(prompt, { source: 'warmup_recall', subject, chapterName });
  };

  return (
    <div className="bg-white rounded-3xl border-2 border-stone-200 shadow-xs p-6 sm:p-8 space-y-6">
      {/* Step Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b-2 border-stone-100">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EDE9FE] border border-[#DDD6FE] text-[#6B21A8] text-xs font-heading font-black uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#7C3AED]" /> Step 1: Memory Warm-up
          </span>
          <h2 className="text-xl sm:text-2xl font-heading font-black text-[#1F2937]">
            Active Recall: {chapterName}
          </h2>
          <p className="text-xs sm:text-sm text-[#4B5563] mt-0.5">
            Prime your brain with key takeaways from your notes before jumping into practice problems.
          </p>
        </div>

        <button
          type="button"
          onClick={onComplete}
          className="text-xs font-heading font-bold text-stone-500 hover:text-stone-800 flex items-center gap-1 self-start sm:self-center px-3 py-1.5 rounded-xl border border-stone-200 hover:bg-stone-50 transition-colors"
        >
          <span>Skip to Practice</span>
          <SkipForward className="w-3 h-3" />
        </button>
      </div>

      {/* Previous Key Pointers Card */}
      <div className="bg-[#FEF3C7]/70 border-2 border-[#FDE68A] rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-heading font-black uppercase tracking-wider text-[#92400E] flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-[#D97706]" />
            Previous Session Takeaways: {lastSessionTitle}
          </span>
          <span className="text-[11px] font-heading font-bold text-[#92400E] bg-white/80 px-2.5 py-0.5 rounded-full border border-[#FDE68A]">
            Memory Retention
          </span>
        </div>

        <div className="space-y-2">
          {lastPointers.map((pointer, idx) => (
            <div key={idx} className="flex items-start gap-2.5 bg-white/90 p-3 rounded-xl border border-[#FDE68A]/60 text-xs sm:text-sm text-[#1F2937]">
              <span className="w-5 h-5 rounded-full bg-[#FEF3C7] text-[#92400E] flex items-center justify-center font-heading font-black text-xs shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <span className="leading-relaxed font-medium">{pointer}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Companion Interactive Recall Callout */}
      <div className="bg-[#DCFCE7]/70 border-2 border-[#86EFAC] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h4 className="font-heading font-black text-sm text-[#166534] flex items-center gap-1.5">
            <MessageSquare className="w-4 h-4 text-[#15803D]" />
            Test Recall with Your AI Companion
          </h4>
          <p className="text-xs text-[#166534] leading-relaxed">
            Have your companion ask you 1 rapid question about these points to lock them into long-term memory.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAskCompanionRecall}
          disabled={recallQuestionAsked}
          className={`shrink-0 px-4 py-2.5 rounded-xl text-xs font-heading font-black transition-all flex items-center gap-2 shadow-xs ${
            recallQuestionAsked
              ? 'bg-[#86EFAC] text-[#166534] cursor-default'
              : 'bg-[#15803D] hover:bg-[#166534] text-white active:translate-y-0.5 cursor-pointer'
          }`}
        >
          {recallQuestionAsked ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Question Injected in Chat!</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Ask Me a Recall Question</span>
            </>
          )}
        </button>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex items-center justify-end gap-3 pt-3">
        <button
          type="button"
          onClick={onComplete}
          className="w-full sm:w-auto px-6 py-3 rounded-2xl text-xs sm:text-sm font-heading font-black text-white bg-[#2563EB] hover:bg-[#1D4ED8] border-b-4 border-[#1E40AF] shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:translate-y-0.5"
        >
          <span>Start Practice Problems</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
