import React from 'react';
import { PolicyStatus } from '@/lib/policy/schema';
import { CheckCircle2, AlertCircle, Clock, Archive, Sparkles, XCircle } from 'lucide-react';

interface Props {
  status: PolicyStatus;
  size?: 'sm' | 'md' | 'lg';
}

export default function PolicyStatusBadge({ status, size = 'md' }: Props) {
  const getBadgeConfig = () => {
    switch (status) {
      case 'ACTIVE':
        return {
          bg: 'bg-emerald-50',
          text: 'text-emerald-700',
          border: 'border-emerald-200',
          label: 'Active Policy',
          icon: CheckCircle2,
        };
      case 'REVIEW_REQUIRED':
        return {
          bg: 'bg-amber-50',
          text: 'text-amber-800',
          border: 'border-amber-200',
          label: 'Review Required',
          icon: AlertCircle,
        };
      case 'VALIDATING':
        return {
          bg: 'bg-blue-50',
          text: 'text-blue-700',
          border: 'border-blue-200',
          label: 'Validating Adversarially...',
          icon: Sparkles,
        };
      case 'VALIDATION_FAILED':
        return {
          bg: 'bg-rose-50',
          text: 'text-rose-700',
          border: 'border-rose-200',
          label: 'Validation Failed',
          icon: XCircle,
        };
      case 'ARCHIVED':
        return {
          bg: 'bg-stone-100',
          text: 'text-stone-600',
          border: 'border-stone-200',
          label: 'Archived',
          icon: Archive,
        };
      case 'DRAFT':
      default:
        return {
          bg: 'bg-stone-100',
          text: 'text-stone-700',
          border: 'border-stone-300',
          label: 'Draft (Unvalidated)',
          icon: Clock,
        };
    }
  };

  const { bg, text, border, label, icon: Icon } = getBadgeConfig();

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3.5 py-1.5 gap-2 font-medium',
  }[size];

  return (
    <span className={`inline-flex items-center font-semibold rounded-full border ${bg} ${text} ${border} ${sizeClasses}`}>
      <Icon className={size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      {label}
    </span>
  );
}
