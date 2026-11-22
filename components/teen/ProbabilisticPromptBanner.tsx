'use client';

import React, { useState, useEffect } from 'react';
import { Sparkles, X, ChevronRight } from 'lucide-react';

export default function ProbabilisticPromptBanner() {
  const [prompt, setPrompt] = useState<any>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    fetch('/api/learning-journey/prompts/evaluate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: 'revision_reminder' }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.prompt && data.prompt.wasDelivered) {
          setPrompt(data.prompt);
        }
      })
      .catch(() => {});
  }, []);

  const handleDismiss = async () => {
    if (prompt?.impressionId) {
      fetch(`/api/learning-journey/prompts/${prompt.impressionId}/interact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'DISMISSED' }),
      }).catch(() => {});
    }
    setDismissed(true);
  };

  const handleAccept = async () => {
    if (prompt?.impressionId) {
      fetch(`/api/learning-journey/prompts/${prompt.impressionId}/interact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'CLICKED' }),
      }).catch(() => {});
    }
    setDismissed(true);
  };

  if (dismissed || !prompt || !prompt.wasDelivered) return null;

  return (
    <div className="bg-[#FEF3C7] text-[#92400E] rounded-2xl border-2 border-[#FDE68A] p-4 mb-6 shadow-xs animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="w-9 h-9 rounded-xl bg-[#FBBF24] border-b-2 border-[#D97706] text-[#111827] flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h4 className="text-sm font-heading font-black text-[#1F2937]">
                {prompt.promptTitle}
              </h4>
              <span className="text-[11px] bg-white border border-[#FDE68A] text-[#92400E] font-heading font-bold px-2 py-0.5 rounded-full tabular-nums">
                Ramp-Down: Day {prompt.dayIndex} ({Math.round(prompt.deliveryProbability * 100)}% freq)
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#4B5563] font-medium leading-relaxed">
              {prompt.promptContent}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          <button
            type="button"
            onClick={handleAccept}
            className="bg-[#15803D] hover:bg-[#166534] border-b-2 border-[#14532D] text-white text-xs font-heading font-bold px-3.5 py-2 rounded-xl transition-all shadow-xs flex items-center gap-1 active:translate-y-0.5"
          >
            Review Now <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#92400E] hover:bg-[#FDE68A] transition-colors"
            title="Dismiss prompt (helps AI calibrate your pace)"
            aria-label="Dismiss prompt"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
