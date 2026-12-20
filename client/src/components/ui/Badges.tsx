import { cn } from '@/lib/utils';
import type { Availability } from '@/types';
import { useTranslation } from 'react-i18next';
import { MapPin } from 'lucide-react';
import { formatDistance } from '@/lib/utils';

// ---------------------------------------------------------------------------
// AvailabilityBadge
// ---------------------------------------------------------------------------
const availabilityConfig: Record<Availability, { bg: string; dot: string }> = {
  available:   { bg: 'bg-green-50 text-green-700 border-green-200', dot: 'bg-green-500' },
  busy:        { bg: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-500' },
  maintenance: { bg: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  seasonal:    { bg: 'bg-purple-50 text-purple-700 border-purple-200', dot: 'bg-purple-500' },
};

interface AvailabilityBadgeProps {
  availability: Availability;
  className?: string;
}

export function AvailabilityBadge({ availability, className }: AvailabilityBadgeProps) {
  const { t } = useTranslation();
  const cfg = availabilityConfig[availability];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border',
        cfg.bg,
        className
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', cfg.dot)} />
      {t(`equipment.${availability}`)}
    </span>
  );
}

// ---------------------------------------------------------------------------
// DistanceBadge
// ---------------------------------------------------------------------------
interface DistanceBadgeProps {
  metres: number;
  className?: string;
}

export function DistanceBadge({ metres, className }: DistanceBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full',
        className
      )}
    >
      <MapPin size={11} />
      {formatDistance(metres)}
    </span>
  );
}

// ---------------------------------------------------------------------------
// VerifiedBadge
// ---------------------------------------------------------------------------
export function VerifiedBadge({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-gradient-to-r from-emerald-50 to-green-50 border border-emerald-300/80 px-2.5 py-1 rounded-full shadow-2xs',
        className
      )}
    >
      <span className="h-4 w-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-black leading-none">
        ✓
      </span>
      <span>{t('supplier.verified', { defaultValue: 'Verified Supplier' })}</span>
    </span>
  );
}
