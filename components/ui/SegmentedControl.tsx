'use client';

import React from 'react';

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
}

export interface SegmentedControlProps<T extends string = string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  className?: string;
}

export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  size = 'md',
  fullWidth = false,
  className = '',
}: SegmentedControlProps<T>) {
  const sizeStyles = {
    sm: 'px-3 py-1 text-xs min-h-[32px]',
    md: 'px-4 py-1.5 text-xs sm:text-sm min-h-[38px]',
  }[size];

  return (
    <div
      role="tablist"
      className={`inline-flex items-center gap-1 bg-stone-100 p-1.5 rounded-2xl border-2 border-stone-200 select-none ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      {options.map((opt) => {
        const isSelected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange(opt.value)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl font-heading font-bold transition-all duration-150 ${sizeStyles} ${
              fullWidth ? 'flex-1' : ''
            } ${
              isSelected
                ? 'bg-white text-[#1F2937] shadow-sm border border-stone-300'
                : 'text-[#4B5563] hover:text-[#1F2937] hover:bg-stone-200/60'
            }`}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default SegmentedControl;
