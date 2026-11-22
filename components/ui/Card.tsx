'use client';

import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'primary-soft' | 'help-soft' | 'ai-soft' | 'reward-soft' | 'danger-soft' | 'canvas';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  asCanvas?: boolean;
}

export function Card({
  variant = 'default',
  padding = 'md',
  asCanvas = false,
  className = '',
  children,
  ...props
}: CardProps) {
  const radius = asCanvas ? 'rounded-3xl' : 'rounded-2xl';

  const paddingStyles = {
    none: 'p-0',
    sm: 'p-3 sm:p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  }[padding];

  const variantStyles = {
    default: 'bg-white border-2 border-stone-200/90 text-[#1F2937]',
    'primary-soft': 'bg-[#DCFCE7]/70 border-2 border-[#86EFAC] text-[#166534]',
    'help-soft': 'bg-[#DBEAFE]/70 border-2 border-[#93C5FD] text-[#1E40AF]',
    'ai-soft': 'bg-[#EDE9FE]/70 border-2 border-[#C4B5FD] text-[#5B21B6]',
    'reward-soft': 'bg-[#FEF3C7]/80 border-2 border-[#FDE68A] text-[#92400E]',
    'danger-soft': 'bg-[#FEE2E2]/70 border-2 border-[#FCA5A5] text-[#991B1B]',
    canvas: 'bg-[#F8FAFC] border-2 border-stone-200 text-[#1F2937]',
  }[variant];

  return (
    <div
      className={`${radius} ${paddingStyles} ${variantStyles} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export default Card;
