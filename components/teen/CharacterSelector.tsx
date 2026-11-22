'use client';

import React from 'react';
import { CHARACTERS } from '@/lib/characters';
import { Sparkles, Check, Heart } from 'lucide-react';

interface Props {
  selectedCharacterId: string;
  onSelectCharacter: (charId: string) => void;
}

const AVATAR_RINGS: Record<string, string> = {
  moss: 'ring-4 ring-[#22C55E]/40 border-[#15803D]',
  nova: 'ring-4 ring-[#8B5CF6]/40 border-[#7C3AED]',
  pip: 'ring-4 ring-[#0EA5E9]/40 border-[#0284C7]',
};

export default function CharacterSelector({ selectedCharacterId, onSelectCharacter }: Props) {
  const characters = Object.values(CHARACTERS);

  return (
    <div className="bg-white rounded-2xl border-2 border-stone-200 p-5 mb-6 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base font-heading font-black text-[#1F2937] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#15803D]" aria-hidden="true" />
            Choose Your AI Companion
          </h2>
          <p className="text-xs text-[#4B5563] mt-0.5">
            Select a friendly guide for your journal reflections. Boundaries are set by your family to support your growth.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {characters.map((char) => {
          const isSelected = char.id === selectedCharacterId;
          const ringStyle = AVATAR_RINGS[char.id] || 'border-stone-300';

          return (
            <div
              key={char.id}
              onClick={() => onSelectCharacter(char.id)}
              className={`relative cursor-pointer rounded-2xl p-4 transition-all duration-150 border-2 text-left flex flex-col justify-between ${
                isSelected
                  ? 'bg-white border-[#15803D] ring-4 ring-green-100 shadow-md'
                  : 'bg-white border-stone-200 hover:border-stone-300 hover:bg-stone-50/80'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className={`w-12 h-12 rounded-2xl bg-stone-50 flex items-center justify-center text-2xl shadow-xs border-2 ${ringStyle}`}>
                    {char.avatar}
                  </div>
                  {isSelected ? (
                    <span className="flex items-center gap-1 text-xs font-heading font-black px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#166534] border border-[#86EFAC]">
                      <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" /> Active
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="text-xs font-heading font-bold text-[#4B5563] hover:text-[#1F2937] px-2.5 py-1 rounded-lg border border-stone-200 bg-stone-50"
                    >
                      Select
                    </button>
                  )}
                </div>

                <h3 className="font-heading font-black text-[#1F2937] text-base flex items-center gap-1.5">
                  {char.name}
                </h3>
                <p className="text-xs text-[#4B5563] mt-1 line-clamp-2 leading-relaxed">
                  {char.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-xs">
                <span className="font-heading font-bold text-[#166534] bg-[#DCFCE7] border border-[#86EFAC] px-2.5 py-0.5 rounded-md">
                  {char.style.split(',')[0]}
                </span>
                <span className="text-[#4B5563] text-xs font-semibold flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-100" aria-hidden="true" /> Supportive
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
