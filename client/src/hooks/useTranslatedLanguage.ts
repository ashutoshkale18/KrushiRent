import { useTranslation } from 'react-i18next';
import type { Language } from '@/types';

/**
 * Returns the current i18n language as a Language type.
 * Falls back to 'mr' if the detected language isn't supported.
 */
export function useTranslatedLanguage(): Language {
  const { i18n } = useTranslation();
  const lang = i18n.language?.substring(0, 2) as Language;
  return ['mr', 'hi', 'en'].includes(lang) ? lang : 'mr';
}
