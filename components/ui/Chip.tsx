'use client';

import React from 'react';
import { Check } from 'lucide-react';

export interface ChipProps extends React.HTMLAttributes<HTMLButtonElement | HTMLSpanElement> {
  variant?: 'primary' | 'help' | 'ai' | 'reward' | 'streak' | 'danger' | 'neutral';
  selected?: boolean;
  clickable?: boolean;
  size?: 'sm' | 'md';
}

export function Chip({
  variant = 'neutral',
  selected = false,
  clickable = false,
  size = 'md',
  className = '',
  children,
  ...props
}: ChipProps) {
  const sizeStyles = {
    sm: 'px-2.5 py-0.5 text-xs min-h-[26px]',
    md: 'px-3.5 py-1.5 text-xs sm:text-sm min-h-[32px]',
  }[size];

  const variantStyles = {
    primary: selected
      ? 'bg-[#15803D] text-white border-2 border-[#14532D] font-bold shadow-xs'
      : 'bg-[#DCFCE7] text-[#166534] border border-[#86EFAC] font-semibold',
    help: selected
      ? 'bg-[#2563EB] text-white border-2 border-[#1D4ED8] font-bold shadow-xs'
      : 'bg-[#DBEAFE] text-[#1E40AF] border border-[#93C5FD] font-semibold',
    ai: selected
      ? 'bg-[#7C3AED] text-white border-2 border-[#5B21B6] font-bold shadow-xs'
      : 'bg-[#EDE9FE] text-[#5B21B6] border border-[#C4B5FD] font-semibold',
    reward: selected
      ? 'bg-[#FBBF24] text-[#111827] border-2 border-[#D97706] font-bold shadow-xs'
      : 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A] font-semibold',
    streak: selected
      ? 'bg-[#EA580C] text-white border-2 border-[#C2410C] font-bold shadow-xs'
      : 'bg-[#FFEDD5] text-[#9A3412] border border-[#FDBA74] font-semibold',
    danger: selected
      ? 'bg-[#DC2626] text-white border-2 border-[#991B1B] font-bold shadow-xs'
      : 'bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5] font-semibold',
    neutral: selected
      ? 'bg-[#1F2937] text-white border-2 border-stone-800 font-bold shadow-xs'
      : 'bg-stone-100 text-[#374151] border border-stone-300 font-semibold',
  }[variant];

  const interactiveStyles = clickable
    ? 'cursor-pointer hover:opacity-90 active:scale-95 transition-all select-none'
    : 'select-text';

  const Component = clickable ? 'button' : 'span';

  return (
    <Component
      className={`inline-flex items-center gap-1.5 rounded-full ${sizeStyles} ${variantStyles} ${interactiveStyles} ${className}`}
      {...(clickable ? { type: 'button' as const } : {})}
      {...(props as any)}
    >
      {selected && <Check className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />}
      {children}
    </Component>
  );
}

export default Chip;
