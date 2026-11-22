'use client';

import React from 'react';
import { BookOpen, Lightbulb, FileText, MessageSquare, Trophy } from 'lucide-react';

export type TeenView = 'learn' | 'practice' | 'notebook' | 'companion' | 'progress';

interface Props {
  currentView: TeenView;
  onViewChange: (view: TeenView) => void;
}

const NAV_ITEMS: { id: TeenView; label: string; icon: React.ElementType }[] = [
  { id: 'learn', label: 'Learn', icon: BookOpen },
  { id: 'practice', label: 'Practice', icon: Lightbulb },
  { id: 'notebook', label: 'Notebook', icon: FileText },
  { id: 'companion', label: 'Companion', icon: MessageSquare },
  { id: 'progress', label: 'Progress', icon: Trophy },
];

export function TeenSidebar({ currentView, onViewChange }: Props) {
  return (
    <aside
      className="hidden lg:flex flex-col shrink-0 w-20 xl:w-64 sticky top-16 h-[calc(100vh-4rem)] py-6 space-y-2 select-none"
      aria-label="Teen Workspace Navigation"
    >
      <div className="px-3 xl:px-4 mb-2">
        <span className="hidden xl:block text-xs font-heading font-black uppercase tracking-wider text-[#4B5563]">
          Study Quest Menu
        </span>
      </div>

      <nav className="space-y-1.5 flex-1 px-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onViewChange(item.id)}
              className={`w-full flex items-center gap-3.5 px-3.5 py-3 rounded-2xl font-heading font-bold text-sm transition-all duration-100 ${
                isActive
                  ? 'bg-[#DCFCE7] text-[#166534] border-2 border-[#15803D] shadow-xs'
                  : 'text-[#4B5563] hover:text-[#1F2937] hover:bg-stone-100 border-2 border-transparent'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  isActive ? 'bg-[#15803D] text-white' : 'bg-stone-100 text-[#4B5563]'
                }`}
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
              </span>
              <span className="hidden xl:inline text-left leading-none font-bold">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

export function TeenBottomNav({ currentView, onViewChange }: Props) {
  return (
    <nav
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t-2 border-stone-200 h-16 pb-[env(safe-area-inset-bottom)] px-2 flex items-center justify-around select-none shadow-lg"
      aria-label="Mobile Navigation"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = currentView === item.id;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onViewChange(item.id)}
            className={`flex flex-col items-center justify-center gap-1 py-1 px-2.5 rounded-xl transition-all min-w-[56px] ${
              isActive
                ? 'text-[#166534] font-black'
                : 'text-[#4B5563] hover:text-[#1F2937] font-semibold'
            }`}
          >
            <span
              className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${
                isActive ? 'bg-[#DCFCE7] text-[#166534]' : 'text-[#4B5563]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="text-[11px] leading-none font-heading">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export default TeenSidebar;
