import { AlertCircle, SearchX, WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="text-gray-300 mb-4">
        {icon ?? <SearchX size={56} />}
      </div>
      <h3 className="text-lg font-semibold text-gray-700 mb-1">
        {title ?? t('search.no_results')}
      </h3>
      {description && (
        <p className="text-gray-500 text-sm max-w-sm">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  offline?: boolean;
}

export function ErrorState({ title, description, onRetry, offline }: ErrorStateProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="text-red-300 mb-4">
        {offline ? <WifiOff size={56} /> : <AlertCircle size={56} />}
      </div>
      <h3 className="text-lg font-semibold text-gray-700 mb-1">
        {title ?? t('common.error')}
      </h3>
      {description && (
        <p className="text-gray-500 text-sm max-w-sm">{description}</p>
      )}
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 btn-primary"
        >
          {t('common.retry')}
        </button>
      )}
    </div>
  );
}
