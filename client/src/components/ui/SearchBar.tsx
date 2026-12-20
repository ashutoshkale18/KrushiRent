import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Mic, X, Sparkles } from "lucide-react";
import { useTranslation } from 'react-i18next';
import { useVoiceSearch } from '@/hooks/useVoiceSearch';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

interface SearchBarProps {
  initialQuery?: string;
  size?: 'sm' | 'lg';
  className?: string;
  showTags?: boolean;
  onSearch?: (query: string) => void;
}

const POPULAR_TAGS = [
  { label: 'ट्रॅक्टर', query: 'ट्रॅक्टर' },
  { label: 'रोटावेटर', query: 'रोटावेटर' },
  { label: 'हार्वेस्टर', query: 'हार्वेस्टर' },
  { label: 'पेरणी यंत्र', query: 'पेरणी यंत्र' },
  { label: 'स्प्रेयर', query: 'फवारणी यंत्र' },
  { label: 'पॉवर टिलर', query: 'टिलर' },
];

export function SearchBar({
  initialQuery = '',
  size = 'lg',
  className,
  showTags = false,
  onSearch,
}: SearchBarProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState(initialQuery);

  // Sync initialQuery when parent props change
  React.useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  // Voice Search Integration with Web Speech API
  const { isListening, startListening } = useVoiceSearch({
    onResult: (transcript) => {
      setQuery(transcript);
      toast.success(`"${transcript}"`, { icon: '🎙️' });
      if (onSearch) {
        onSearch(transcript);
      } else {
        navigate(`/search?q=${encodeURIComponent(transcript)}`);
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (onSearch) {
      onSearch(trimmed);
    } else {
      navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
    }
  };

  const handleTagClick = (tagQuery: string) => {
    setQuery(tagQuery);
    if (onSearch) {
      onSearch(tagQuery);
    } else {
      navigate(`/search?q=${encodeURIComponent(tagQuery)}`);
    }
  };

  const isLg = size === 'lg';

  return (
    <div className={cn('w-full', className)}>
      <form onSubmit={handleSubmit} className="relative">
        <div
          className={cn(
            'flex items-center bg-white border-2 rounded-2xl transition-all shadow-md',
            isListening
              ? 'border-red-500 ring-4 ring-red-100'
              : 'border-brand-600 focus-within:ring-4 focus-within:ring-brand-100 focus-within:border-brand-700',
            isLg ? 'h-14 sm:h-16 pl-4 pr-2' : 'h-12 pl-3 pr-1.5'
          )}
        >
          {/* Left search icon */}
          <Search
            size={isLg ? 22 : 18}
            className="text-brand-700 shrink-0 mr-2.5 opacity-80"
          />

          {/* Search text input */}
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isListening
                ? t('hero.listening')
                : t('hero.search_placeholder')
            }
            className={cn(
              'flex-1 border-none outline-none bg-transparent text-gray-900 placeholder:text-gray-400 font-medium',
              isLg ? 'text-base sm:text-lg' : 'text-sm'
            )}
          />

          {/* Clear text button */}
          {query && !isListening && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors mr-1"
            >
              <X size={18} />
            </button>
          )}

          {/* Large Voice Search Mic Button */}
          <button
            type="button"
            onClick={startListening}
            title={t('hero.voice_search')}
            className={cn(
              'p-2.5 rounded-xl transition-all flex items-center justify-center shrink-0 mr-1.5',
              isListening
                ? 'bg-red-500 text-white animate-pulse shadow-md'
                : 'bg-soil-100 text-soil-800 hover:bg-soil-200 active:scale-95'
            )}
          >
            <Mic size={isLg ? 22 : 18} className={isListening ? 'animate-bounce' : ''} />
          </button>

          {/* Search Submit Button */}
          <button
            type="submit"
            className={cn(
              'bg-brand-600 hover:bg-brand-700 active:scale-95 text-white font-bold rounded-xl transition-all flex items-center justify-center gap-1.5 shrink-0 shadow-sm',
              isLg ? 'px-5 py-3 text-base h-11 sm:h-12' : 'px-3.5 py-2 text-sm h-9'
            )}
          >
            <span>{t('hero.find_nearby')}</span>
          </button>
        </div>
      </form>

      {/* Popular Quick Tags */}
      {showTags && (
        <div className="mt-3 flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-brand-900/70 font-semibold flex items-center gap-1 shrink-0">
            <Sparkles size={13} className="text-soil-600" />
            {t('hero.popular_tags_label')}
          </span>
          {POPULAR_TAGS.map((tag) => (
            <button
              key={tag.label}
              type="button"
              onClick={() => handleTagClick(tag.query)}
              className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-white/80 hover:bg-white text-gray-800 border border-brand-200 shadow-2xs hover:border-brand-400 active:scale-95 transition-all"
            >
              {tag.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
