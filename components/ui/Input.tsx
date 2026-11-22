'use client';

import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, id, className = '', ...props }, ref) => {
    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={id} className="block text-xs font-bold text-[#4B5563]">
            {label}
          </label>
        )}
        <input
          id={id}
          ref={ref}
          className={`w-full min-h-[44px] rounded-xl border-2 bg-white px-3.5 py-2.5 text-sm text-[#1F2937] placeholder:text-stone-400 transition-colors focus:border-[#2563EB] focus:ring-4 focus:ring-blue-100 focus:outline-none disabled:bg-stone-100 disabled:cursor-not-allowed ${
            error ? 'border-[#DC2626]' : 'border-stone-300 hover:border-stone-400'
          } ${className}`}
          {...props}
        />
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

Input.displayName = 'Input';
export default Input;
