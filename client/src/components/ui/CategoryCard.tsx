import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { EquipmentCategory } from '@/types';
import type { Language } from '@/types';
import { t as tl } from '@/lib/utils';
import {
  Tractor, Cog, Wheat, Droplets, Sprout, Shovel, Wrench, Package, Flame, ArrowRight
} from 'lucide-react';
import { cn } from '@/lib/utils';

const iconMap: Record<string, React.ReactNode> = {
  Tractor: <Tractor size={38} strokeWidth={1.8} />,
  Cog: <Cog size={38} strokeWidth={1.8} />,
  Wheat: <Wheat size={38} strokeWidth={1.8} />,
  Droplets: <Droplets size={38} strokeWidth={1.8} />,
  Sprout: <Sprout size={38} strokeWidth={1.8} />,
  Shovel: <Shovel size={38} strokeWidth={1.8} />,
  Flame: <Flame size={38} strokeWidth={1.8} />,
  Wrench: <Wrench size={38} strokeWidth={1.8} />,
  Package: <Package size={38} strokeWidth={1.8} />,
};

// Trustworthy, warm, high-contrast palette
const categoryThemes: Record<string, { bg: string; iconColor: string; border: string }> = {
  tractors: {
    bg: 'bg-emerald-50/90 hover:bg-emerald-100/90',
    iconColor: 'text-emerald-700',
    border: 'border-emerald-200',
  },
  rotavators: {
    bg: 'bg-amber-50/90 hover:bg-amber-100/90',
    iconColor: 'text-amber-800',
    border: 'border-amber-200',
  },
  harvesters: {
    bg: 'bg-yellow-50/90 hover:bg-yellow-100/90',
    iconColor: 'text-yellow-800',
    border: 'border-yellow-200',
  },
  'power-tillers': {
    bg: 'bg-orange-50/90 hover:bg-orange-100/90',
    iconColor: 'text-orange-800',
    border: 'border-orange-200',
  },
  'seed-drills': {
    bg: 'bg-lime-50/90 hover:bg-lime-100/90',
    iconColor: 'text-lime-800',
    border: 'border-lime-200',
  },
  sprayers: {
    bg: 'bg-sky-50/90 hover:bg-sky-100/90',
    iconColor: 'text-sky-800',
    border: 'border-sky-200',
  },
  cultivators: {
    bg: 'bg-stone-50/90 hover:bg-stone-100/90',
    iconColor: 'text-stone-800',
    border: 'border-stone-200',
  },
};

const defaultTheme = {
  bg: 'bg-green-50/90 hover:bg-green-100/90',
  iconColor: 'text-brand-700',
  border: 'border-brand-200',
};

interface CategoryCardProps {
  category: EquipmentCategory;
  language?: Language;
}

export function CategoryCard({ category, language = 'mr' }: CategoryCardProps) {
  const { t } = useTranslation();
  const theme = categoryThemes[category.slug] || defaultTheme;
  const icon = iconMap[category.icon ?? ''] ?? iconMap.Tractor;
  const name = tl(category.name, language);

  return (
    <Link
      to={`/search?category=${category._id}`}
      className={cn(
        'group flex flex-col items-center justify-between p-4 sm:p-5 rounded-2xl border-2 transition-all duration-200 shadow-2xs hover:shadow-md hover:-translate-y-1 text-center min-h-[140px] sm:min-h-[160px]',
        theme.bg,
        theme.border
      )}
    >
      {/* Icon */}
      <div
        className={cn(
          'h-16 w-16 sm:h-18 sm:w-18 rounded-2xl bg-white/90 shadow-2xs flex items-center justify-center transition-transform group-hover:scale-110 shrink-0',
          theme.iconColor
        )}
      >
        {icon}
      </div>

      {/* Title */}
      <div className="w-full mt-2.5">
        <h3 className="font-bold text-gray-900 text-sm sm:text-base leading-tight group-hover:text-brand-800 transition-colors line-clamp-1">
          {name}
        </h3>
        <p className="text-[11px] text-gray-600 font-medium mt-0.5 flex items-center justify-center gap-0.5 opacity-90 group-hover:opacity-100">
          <span>{t('categories.view_equipment')}</span>
          <ArrowRight size={11} className="group-hover:translate-x-0.5 transition-transform" />
        </p>
      </div>
    </Link>
  );
}
