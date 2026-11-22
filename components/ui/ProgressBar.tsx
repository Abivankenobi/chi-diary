'use client';

import React from 'react';

export interface ProgressBarProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number; // 0 to 100
  role?: 'primary' | 'help' | 'reward' | 'streak' | 'ai';
  height?: 'sm' | 'md' | 'lg';
}

export function ProgressBar({
  value,
  role = 'primary',
  height = 'md',
  className = '',
  ...props
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));

  const heightStyles = {
    sm: 'h-2',
    md: 'h-3', // 12px
    lg: 'h-4', // 16px
  }[height];

  const fillColors = {
    primary: 'bg-[#22C55E]',
    help: 'bg-[#2563EB]',
    reward: 'bg-[#FBBF24]',
    streak: 'bg-[#EA580C]',
    ai: 'bg-[#7C3AED]',
  }[role];

  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={`w-full bg-[#E5E7EB] rounded-full overflow-hidden ${heightStyles} ${className}`}
      {...props}
    >
      <div
        className={`${fillColors} h-full rounded-full transition-all duration-300 ease-out`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export default ProgressBar;
