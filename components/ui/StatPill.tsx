'use client';

import React from 'react';
import { Flame, Star, Zap } from 'lucide-react';

export interface StatPillProps extends React.HTMLAttributes<HTMLDivElement> {
  type: 'streak' | 'stars' | 'study-hours' | 'level';
  value: string | number;
  label?: string;
  active?: boolean;
}

export function StatPill({
  type,
  value,
  label,
  active = true,
  className = '',
  ...props
}: StatPillProps) {
  const configs = {
    streak: {
      bg: 'bg-[#FFEDD5] border-[#FDBA74] text-[#9A3412]',
      icon: <Flame className="w-4 h-4 text-[#EA580C] fill-[#EA580C]" aria-hidden="true" />,
      defaultLabel: 'Streak',
    },
    stars: {
      bg: 'bg-[#FEF3C7] border-[#FDE68A] text-[#92400E]',
      icon: <Star className="w-4 h-4 text-[#D97706] fill-[#FBBF24]" aria-hidden="true" />,
      defaultLabel: 'Stars',
    },
    'study-hours': {
      bg: active
        ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#166534]'
        : 'bg-stone-100 border-stone-300 text-stone-600',
      icon: <Zap className={`w-3.5 h-3.5 ${active ? 'text-[#15803D] fill-[#22C55E]' : 'text-stone-400'}`} aria-hidden="true" />,
      defaultLabel: active ? 'Study Hours 2x' : 'Off-Hours',
    },
    level: {
      bg: 'bg-[#EDE9FE] border-[#C4B5FD] text-[#5B21B6]',
      icon: <span className="text-xs" aria-hidden="true">🏆</span>,
      defaultLabel: 'Level',
    },
  }[type];

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-heading font-extrabold select-none ${configs.bg} ${className}`}
      {...props}
    >
      {configs.icon}
      <span className="tabular-nums font-black">{value}</span>
      {label && <span className="text-[11px] font-sans font-semibold opacity-90">{label}</span>}
    </div>
  );
}

export default StatPill;
