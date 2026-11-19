'use client';

import React, { useState, useEffect } from 'react';
import { Sparkles, X, ChevronRight, BellOff, Info } from 'lucide-react';

export default function ProbabilisticPromptBanner() {
  const [prompt, setPrompt] = useState<any>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Evaluate if a proactive prompt should trigger based on ramp-down schedule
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
    <div className="bg-gradient-to-r from-stone-900 to-stone-950 text-stone-100 rounded-2xl border border-stone-800 p-4 mb-6 shadow-md animate-in fade-in duration-300">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5 border border-amber-500/30">
            <Sparkles className="w-4 h-4" />
          </span>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <h4 className="text-xs font-bold text-stone-100">
                {prompt.promptTitle}
              </h4>
              <span className="text-[10px] bg-stone-800 text-stone-400 font-mono px-2 py-0.5 rounded-full border border-stone-700">
                Ramp-Down: Day {prompt.dayIndex} ({Math.round(prompt.deliveryProbability * 100)}% freq)
              </span>
            </div>
            <p className="text-xs text-stone-300 font-medium">
              {prompt.promptContent}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleAccept}
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition shadow-xs flex items-center gap-1"
          >
            Review Now <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleDismiss}
            className="text-stone-400 hover:text-stone-200 p-1.5 rounded-lg hover:bg-stone-800 transition"
            title="Dismiss prompt (helps AI calibrate your pace)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
