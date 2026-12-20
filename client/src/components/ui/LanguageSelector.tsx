import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { cn } from '@/lib/utils';

const LANGS = [
  { code: 'mr', label: 'मराठी' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'en', label: 'English' },
];

interface LanguageSelectorProps {
  className?: string;
  compact?: boolean;
}

export function LanguageSelector({ className, compact = false }: LanguageSelectorProps) {
  const { i18n } = useTranslation();
  const current = i18n.language.substring(0, 2);

  return (
    <div className={cn('flex items-center gap-1', className)}>
      {compact ? (
        <Globe size={16} className="text-gray-500" />
      ) : (
        <Globe size={15} className="text-gray-500 shrink-0" />
      )}
      <div className="flex items-center gap-0.5">
        {LANGS.map(({ code, label }, i) => (
          <span key={code} className="flex items-center">
            <button
              onClick={() => i18n.changeLanguage(code)}
              className={cn(
                'text-xs px-1.5 py-0.5 rounded font-medium transition-colors',
                current === code
                  ? 'bg-brand-600 text-white'
                  : 'text-gray-600 hover:text-brand-700 hover:bg-gray-100'
              )}
            >
              {compact ? code.toUpperCase() : label}
            </button>
            {i < LANGS.length - 1 && !compact && (
              <span className="text-gray-300 text-xs">·</span>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
