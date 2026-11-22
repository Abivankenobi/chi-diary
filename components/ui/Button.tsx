'use client';

import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ai' | 'reward' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', fullWidth = false, className = '', disabled, children, ...props }, ref) => {
    const baseStyles = 'inline-flex items-center justify-center gap-2 rounded-xl font-heading font-bold transition-all duration-100 select-none focus-visible:ring-4 focus-visible:ring-blue-300 focus-visible:outline-none';

    const sizeStyles = {
      sm: 'px-3 py-1.5 text-xs min-h-[36px]',
      md: 'px-5 py-2.5 text-sm min-h-[44px]',
      lg: 'px-6 py-3.5 text-base min-h-[48px]',
    }[size];

    let variantStyles = '';
    if (disabled) {
      variantStyles = 'bg-[#F3F4F6] border-2 border-stone-200 text-[#374151] cursor-not-allowed shadow-none';
    } else {
      switch (variant) {
        case 'primary':
          variantStyles = 'bg-[#15803D] hover:bg-[#166534] text-white border-b-4 border-[#14532D] shadow-sm active:border-b-0 active:translate-y-1';
          break;
        case 'secondary':
          variantStyles = 'bg-white hover:bg-stone-50 text-[#1F2937] border-2 border-b-4 border-stone-300 hover:border-stone-400 active:border-b-2 active:translate-y-0.5';
          break;
        case 'ai':
          variantStyles = 'bg-[#EDE9FE] hover:bg-[#DDD6FE] text-[#5B21B6] border-2 border-b-4 border-[#C4B5FD] active:border-b-2 active:translate-y-0.5';
          break;
        case 'reward':
          variantStyles = 'bg-[#FBBF24] hover:bg-[#F59E0B] text-[#111827] border-b-4 border-[#D97706] shadow-sm active:border-b-0 active:translate-y-1';
          break;
        case 'danger':
          variantStyles = 'bg-[#DC2626] hover:bg-[#B91C1C] text-white border-b-4 border-[#991B1B] shadow-sm active:border-b-0 active:translate-y-1';
          break;
        case 'ghost':
          variantStyles = 'bg-transparent hover:bg-stone-100 text-[#4B5563] hover:text-[#1F2937] border-0 active:bg-stone-200';
          break;
      }
    }

    const widthStyle = fullWidth ? 'w-full' : '';

    return (
      <button
        ref={ref}
        disabled={disabled}
        className={`${baseStyles} ${sizeStyles} ${variantStyles} ${widthStyle} ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
export default Button;
