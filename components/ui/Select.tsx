'use client';

import React from 'react';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, helperText, id, className = '', children, ...props }, ref) => {
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={id} className="block text-xs font-bold text-[#4B5563]">
            {label}
          </label>
        )}
        <select
          id={id}
          ref={ref}
          className={`w-full min-h-[44px] rounded-xl border-2 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#1F2937] transition-colors focus:border-[#2563EB] focus:ring-4 focus:ring-blue-100 focus:outline-none disabled:bg-stone-100 disabled:cursor-not-allowed ${
            error ? 'border-[#DC2626]' : 'border-stone-300 hover:border-stone-400'
          } ${className}`}
          {...props}
        >
          {children}
        </select>
        {helperText && !error && (
          <p className="text-xs text-[#6B7280]">{helperText}</p>
        )}
        {error && (
          <p className="text-xs font-semibold text-[#DC2626]">{error}</p>
        )}
      </div>
    );
  }
);

Select.displayName = 'Select';
export default Select;
