'use client';

import React from 'react';
import { MentorDialogueResponse } from '@/lib/llm/mentor';
import { Compass, Lightbulb, ArrowRight, ShieldCheck } from 'lucide-react';

interface Props {
  intervention: MentorDialogueResponse;
  onSelectAlternative: (alternativeText: string) => void;
  onDismiss?: () => void;
}

export default function MentorDialog({ intervention, onSelectAlternative, onDismiss }: Props) {
  return (
    <div className="my-4 rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50/60 to-amber-50/50 border border-emerald-200/90 p-5 shadow-lg shadow-emerald-900/5 animate-in fade-in slide-in-from-bottom-2 duration-300">
      {/* Mentor Header */}
      <div className="flex items-start gap-3.5 mb-3.5">
        <div className="w-12 h-12 rounded-2xl bg-white border border-emerald-200 shadow-sm flex items-center justify-center text-2xl flex-shrink-0 animate-bounce duration-1000">
          {intervention.characterAvatar || '🌿'}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="font-bold text-stone-900 text-sm">
              {intervention.characterName} (Mentor Guide)
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100/90 text-emerald-800 border border-emerald-200">
              <Compass className="w-3 h-3 text-emerald-600" /> Boundary Guide
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-0.5">
            Transparent policy guidance to support your independent learning
          </p>
        </div>
      </div>

      {/* Explanation text */}
      <div className="bg-white/95 rounded-xl p-3.5 border border-emerald-100 shadow-sm mb-4">
        <p className="text-sm text-stone-800 leading-relaxed font-medium">
          {intervention.explanation}
        </p>
      </div>

      {/* Constructive Alternatives */}
      <div>
        <div className="text-xs font-semibold text-stone-700 flex items-center gap-1.5 mb-2.5">
          <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
          Recommended Next Steps:
        </div>

        <div className="flex flex-wrap gap-2">
          {intervention.suggestedAlternatives?.map((alt, idx) => (
            <button
              key={idx}
              onClick={() => onSelectAlternative(alt)}
              className="text-xs bg-white hover:bg-emerald-50 text-emerald-800 font-semibold px-3 py-2 rounded-xl border border-emerald-200 hover:border-emerald-300 transition-all flex items-center gap-1.5 shadow-xs hover:shadow-sm active:scale-95"
            >
              <span>{alt}</span>
              <ArrowRight className="w-3 h-3 text-emerald-600" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
