'use client';

import React from 'react';
import { MentorDialogueResponse } from '@/lib/llm/mentor';
import MarkdownMath from '@/components/shared/MarkdownMath';
import { Compass, Lightbulb, ArrowRight } from 'lucide-react';

interface Props {
  intervention: MentorDialogueResponse;
  onSelectAlternative: (alternativeText: string) => void;
  onDismiss?: () => void;
}

export default function MentorDialog({ intervention, onSelectAlternative }: Props) {
  return (
    <div className="my-4 rounded-2xl bg-[#EDE9FE] border-2 border-[#C4B5FD] p-5 shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-300">
      {/* Mentor Header */}
      <div className="flex items-start gap-3.5 mb-3.5">
        <div className="w-12 h-12 rounded-2xl bg-white border-2 border-[#C4B5FD] shadow-xs flex items-center justify-center text-2xl shrink-0">
          {intervention.characterAvatar || '🌿'}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="font-heading font-black text-[#5B21B6] text-sm">
              {intervention.characterName} (Mentor Guide)
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-heading font-extrabold px-2.5 py-0.5 rounded-full bg-white text-[#5B21B6] border border-[#C4B5FD]">
              <Compass className="w-3 h-3 text-[#7C3AED]" aria-hidden="true" /> Boundary Guide
            </span>
          </div>
          <p className="text-xs text-[#5B21B6]/80 mt-0.5">
            Transparent policy guidance to support your independent learning
          </p>
        </div>
      </div>

      {/* Explanation text */}
      <div className="bg-white rounded-xl p-4 border border-[#C4B5FD] shadow-2xs mb-4">
        <div className="text-sm text-[#1F2937] leading-relaxed font-medium">
          <MarkdownMath content={intervention.explanation} variant="assistant" />
        </div>
      </div>

      {/* Constructive Alternatives */}
      <div>
        <div className="text-xs font-heading font-black text-[#5B21B6] flex items-center gap-1.5 mb-2.5">
          <Lightbulb className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
          Recommended Next Steps:
        </div>

        <div className="flex flex-wrap gap-2">
          {intervention.suggestedAlternatives?.map((alt, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectAlternative(alt)}
              className="text-xs bg-white hover:bg-white/90 text-[#5B21B6] font-heading font-bold px-3.5 py-2 rounded-xl border-2 border-[#C4B5FD] hover:border-[#7C3AED] transition-all flex items-center gap-1.5 shadow-xs active:scale-95"
            >
              <span>{alt}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#7C3AED]" aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
