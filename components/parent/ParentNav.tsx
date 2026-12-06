'use client';

import React from 'react';
import { Shield, Clock, Layers } from 'lucide-react';

export type ParentSection = 'policies' | 'study-hours' | 'subjects';

interface Props {
  currentSection: ParentSection;
  onSectionChange: (section: ParentSection) => void;
}

const SECTIONS: { id: ParentSection; label: string; icon: React.ElementType }[] = [
  { id: 'policies', label: 'Policies & Safety', icon: Shield },
  { id: 'study-hours', label: 'Study Hours & Rewards', icon: Clock },
  { id: 'subjects', label: 'Curriculum Subjects (1–6)', icon: Layers },
];

export function ParentAnchorRail({ currentSection, onSectionChange }: Props) {
  return (
    <aside
      className="hidden lg:flex flex-col shrink-0 w-60 sticky top-16 h-[calc(100vh-4rem)] py-6 space-y-2 select-none"
      aria-label="Parent Supervisor Navigation"
    >
      <div className="px-4 mb-2">
        <span className="text-xs font-heading font-black uppercase tracking-wider text-[#4B5563]">
          Management Sections
        </span>
      </div>

      <nav className="space-y-1.5 flex-1 px-2">
        {SECTIONS.map((sec) => {
          const Icon = sec.icon;
          const isActive = currentSection === sec.id;

          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => onSectionChange(sec.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl font-heading font-bold text-sm transition-all duration-100 cursor-pointer ${
                isActive
                  ? 'bg-[#FEF3C7] text-[#92400E] border-2 border-[#D97706] shadow-xs'
                  : 'text-[#4B5563] hover:text-[#1F2937] hover:bg-stone-100 border-2 border-transparent'
              }`}
            >
              <span
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isActive ? 'bg-[#D97706] text-white' : 'bg-stone-100 text-[#4B5563]'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
              <span className="text-left leading-snug">{sec.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

export function ParentMobileNav({ currentSection, onSectionChange }: Props) {
  return (
    <div
      className="lg:hidden sticky top-14 z-30 bg-white/95 backdrop-blur-md border-b-2 border-stone-200 px-4 py-2 overflow-x-auto select-none"
      aria-label="Mobile Parent Navigation"
    >
      <div className="flex items-center gap-2 min-w-max">
        {SECTIONS.map((sec) => {
          const Icon = sec.icon;
          const isActive = currentSection === sec.id;

          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => onSectionChange(sec.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-heading font-bold text-xs transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#FEF3C7] text-[#92400E] border-2 border-[#D97706]'
                  : 'bg-stone-100 text-[#4B5563] hover:text-[#1F2937] border-2 border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{sec.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ParentAnchorRail;
