'use client';

import React, { useState } from 'react';
import { CHARACTERS, CharacterConfig } from '@/lib/characters';
import { Sparkles, Check, MessageSquare, Heart } from 'lucide-react';

interface Props {
  selectedCharacterId: string;
  onSelectCharacter: (charId: string) => void;
}

export default function CharacterSelector({ selectedCharacterId, onSelectCharacter }: Props) {
  const characters = Object.values(CHARACTERS);

  return (
    <div className="bg-stone-50/70 border border-stone-200/80 rounded-2xl p-5 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            Choose Your AI Companion
          </h2>
          <p className="text-xs text-stone-500">
            Select a friendly guide for your journal reflections. Boundaries are set by your family to support your growth.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {characters.map((char) => {
          const isSelected = char.id === selectedCharacterId;

          return (
            <div
              key={char.id}
              onClick={() => onSelectCharacter(char.id)}
              className={`relative cursor-pointer rounded-xl p-4 transition-all border text-left flex flex-col justify-between ${
                isSelected
                  ? 'bg-white border-emerald-500 ring-2 ring-emerald-500/20 shadow-md shadow-emerald-500/10'
                  : 'bg-white/80 border-stone-200 hover:border-stone-300 hover:bg-white'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center text-2xl shadow-inner border border-stone-200">
                    {char.avatar}
                  </div>
                  {isSelected ? (
                    <span className="flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                      <Check className="w-3 h-3" /> Active
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="text-xs font-medium text-stone-500 hover:text-stone-800"
                    >
                      Select
                    </button>
                  )}
                </div>

                <h3 className="font-bold text-stone-900 text-sm flex items-center gap-1.5">
                  {char.name}
                </h3>
                <p className="text-xs text-stone-500 mt-1 line-clamp-2">
                  {char.description}
                </p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between text-xs">
                <span className="font-medium text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md">
                  {char.style.split(',')[0]}
                </span>
                <span className="text-stone-400 text-[11px] flex items-center gap-1">
                  <Heart className="w-3 h-3 text-rose-400" /> Supportive
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
