import { useTranslation } from 'react-i18next';
import { Clock, CheckCircle2, XCircle, PlayCircle, Ban } from 'lucide-react';
import type { DealStatus } from '@/types';

export interface DealStatusBadgeProps {
  status: DealStatus | string;
  size?: 'sm' | 'md';
}

export function DealStatusBadge({ status, size = 'md' }: DealStatusBadgeProps) {
  const { t } = useTranslation();

  const normalized = (status || 'requested').toLowerCase();

  const configs: Record<
    string,
    { labelKey: string; defaultLabel: string; bg: string; text: string; border: string; icon: any }
  > = {
    requested: {
      labelKey: 'deals.status_requested',
      defaultLabel: 'Pending Request',
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-200',
      icon: Clock,
    },
    negotiating: {
      labelKey: 'deals.status_negotiating',
      defaultLabel: 'Negotiating',
      bg: 'bg-indigo-50',
      text: 'text-indigo-800',
      border: 'border-indigo-200',
      icon: Clock,
    },
    agreed: {
      labelKey: 'deals.status_agreed',
      defaultLabel: 'Agreed',
      bg: 'bg-teal-50',
      text: 'text-teal-800',
      border: 'border-teal-200',
      icon: CheckCircle2,
    },
    pending_confirmation: {
      labelKey: 'deals.status_pending_confirmation',
      defaultLabel: 'Pending Confirmation',
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-200',
      icon: Clock,
    },
    confirmed: {
      labelKey: 'deals.status_confirmed',
      defaultLabel: 'Confirmed',
      bg: 'bg-blue-50',
      text: 'text-blue-800',
      border: 'border-blue-200',
      icon: CheckCircle2,
    },
    in_progress: {
      labelKey: 'deals.status_in_progress',
      defaultLabel: 'In Progress',
      bg: 'bg-purple-50',
      text: 'text-purple-800',
      border: 'border-purple-200',
      icon: PlayCircle,
    },
    completed: {
      labelKey: 'deals.status_completed',
      defaultLabel: 'Completed',
      bg: 'bg-emerald-50',
      text: 'text-emerald-800',
      border: 'border-emerald-200',
      icon: CheckCircle2,
    },
    rejected: {
      labelKey: 'deals.status_rejected',
      defaultLabel: 'Declined',
      bg: 'bg-red-50',
      text: 'text-red-800',
      border: 'border-red-200',
      icon: XCircle,
    },
    cancelled: {
      labelKey: 'deals.status_cancelled',
      defaultLabel: 'Cancelled',
      bg: 'bg-gray-50',
      text: 'text-gray-700',
      border: 'border-gray-200',
      icon: Ban,
    },
    disputed: {
      labelKey: 'deals.status_disputed',
      defaultLabel: 'Disputed',
      bg: 'bg-rose-50',
      text: 'text-rose-800',
      border: 'border-rose-200',
      icon: XCircle,
    },
  };

  const c = configs[normalized] || configs.requested;
  const Icon = c.icon;
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[11px] gap-1' : 'px-2.5 py-1 text-xs gap-1.5';

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap shrink-0 font-bold rounded-xl border ${c.bg} ${c.text} ${c.border} ${sizeClasses}`}
    >
      <Icon size={size === 'sm' ? 12 : 14} className="shrink-0" />
      {t(c.labelKey, { defaultValue: c.defaultLabel })}
    </span>
  );
}
