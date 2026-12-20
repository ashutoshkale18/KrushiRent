import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  MapPin,
  RotateCcw,
  PlusCircle,
  AlertCircle,
  Tractor,
} from "lucide-react";
import { SearchBar } from '@/components/ui/SearchBar';
import { EquipmentCard } from '@/components/ui/EquipmentCard';
import { EquipmentCardSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from "@/components/ui/States";
import { LocationModal } from '@/components/ui/LocationModal';
import { equipmentService } from '@/services/equipment.service';
import { categoryService } from '@/services/category.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { useUserLocation } from '@/hooks/useUserLocation';
import { t as tl } from '@/lib/utils';
import type { SearchParams, Availability } from '@/types';

const RADIUS_OPTIONS = [
  { value: 10000, labelKey: 'search.radius_10km' },
  { value: 25000, labelKey: 'search.radius_25km' },
  { value: 50000, labelKey: 'search.radius_50km' },
  { value: 100000, labelKey: 'search.radius_all' },
];

export function SearchPage() {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const { userLocation, openLocationPicker } = useUserLocation();

  const queryQ = searchParams.get('q') || '';
  const queryCategory = searchParams.get('category') || '';
  const queryAvailability = (searchParams.get('availability') as Availability) || undefined;
  const querySort = (searchParams.get('sort') as any) || (userLocation?.lat ? 'distance' : 'recent');
  const queryRadius = parseInt(searchParams.get('radius') || '25000', 10);

  const [page, setPage] = useState(1);

  // Fetch Categories for the filter bar
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: categoryService.list,
    staleTime: 15 * 60 * 1000,
  });

  // Construct Search Query Parameters
  const queryParams: SearchParams = {
    q: queryQ || undefined,
    category: queryCategory || undefined,
    availability: queryAvailability,
    lat: userLocation?.lat,
    lng: userLocation?.lng,
    village: userLocation?.villageId,
    taluka: userLocation?.talukaId,
    radius: queryRadius,
    sort: querySort,
    page,
    limit: 12,
  };

  const { data: result, isLoading, isError, refetch } = useQuery({
    queryKey: ['equipment', 'search', queryParams],
    queryFn: () => equipmentService.search(queryParams),
  });

  // Scroll to top when page changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page]);

  const updateParam = (key: string, value: string | undefined) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next);
    setPage(1);
  };

  const handleSearch = (newQ: string) => {
    updateParam('q', newQ || undefined);
  };

  const handleCategorySelect = (catId: string) => {
    updateParam('category', queryCategory === catId ? undefined : catId);
  };

  const handleRadiusSelect = (r: number) => {
    updateParam('radius', r.toString());
  };

  const clearAllFilters = () => {
    setSearchParams(queryQ ? { q: queryQ } : {});
    setPage(1);
  };

  const hasActiveFilters = Boolean(queryCategory || queryAvailability || queryRadius !== 25000);
  const isExtendedRadius = result?.pagination?.isExtendedRadius;

  return (
    <div className="py-6 px-4 pb-16">
      <LocationModal />
      <div className="page-container space-y-6">
        {/* Header Section */}
        <div className="bg-white p-4 sm:p-6 rounded-2xl border border-soil-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-gray-900 leading-tight">
                {t('search.title')}
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 font-medium">
                {userLocation
                  ? `${t('location.current_location')}: ${userLocation.label}`
                  : `${t('location.satara_district')} (${t('location.all_talukas')})`}
              </p>
            </div>

            {/* Location Pill / Trigger */}
            <button
              onClick={openLocationPicker}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-brand-50 hover:bg-brand-100/80 text-brand-900 border border-brand-200 text-xs font-bold transition-all self-start sm:self-auto active:scale-95"
            >
              <MapPin size={14} className="text-brand-600 shrink-0" />
              <span>{userLocation ? userLocation.label : t('location.select_location')}</span>
              <span className="text-brand-600 underline ml-0.5">{t('buttons.change')}</span>
            </button>
          </div>

          {/* Search Bar with Voice Search */}
          <SearchBar
            initialQuery={queryQ}
            size="sm"
            onSearch={handleSearch}
            showTags={false}
          />

          {/* Quick Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none pt-1">
            <button
              type="button"
              onClick={() => updateParam('category', undefined)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all ${
                !queryCategory
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {t('search.all_categories')}
            </button>
            {categories.map((cat) => {
              const isSelected = queryCategory === cat._id;
              return (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => handleCategorySelect(cat._id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 border transition-all ${
                    isSelected
                      ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                      : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  {tl(cat.name, lang)}
                </button>
              );
            })}
          </div>

          {/* Filter Toggles & Sort Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100 text-xs">
            {/* Radius Options (if coordinates/location available) */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-gray-500 font-semibold">{t('search.radius_label')}</span>
              {RADIUS_OPTIONS.map(({ value, labelKey }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => handleRadiusSelect(value)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                    queryRadius === value
                      ? 'bg-soil-500 text-soil-950 border-soil-600 shadow-2xs font-bold'
                      : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  {t(labelKey)}
                </button>
              ))}
            </div>

            {/* Sort Dropdown & Clear */}
            <div className="flex items-center gap-2 ml-auto">
              <select
                value={querySort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-700 cursor-pointer"
              >
                <option value="distance">{t('search.sort_distance')}</option>
                <option value="relevance">{t('search.sort_relevance')}</option>
                <option value="recent">{t('search.sort_recent')}</option>
              </select>

              {hasActiveFilters && (
                <button
                  onClick={clearAllFilters}
                  className="flex items-center gap-1 text-xs text-red-600 hover:text-red-800 font-bold px-2 py-1"
                >
                  <RotateCcw size={12} />
                  {t('search.clear_filters')}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* =====================================================================
            NO RESULTS IN INITIAL RADIUS FALLBACK NOTICE
            ===================================================================== */}
        {isExtendedRadius && (
          <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-start gap-3">
              <AlertCircle size={20} className="text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-black text-amber-900 text-sm sm:text-base">
                  {t('search.no_near_results')}
                </p>
                <p className="text-xs sm:text-sm text-amber-800">
                  {t('search.expanding_radius_hint')}
                </p>
              </div>
            </div>

            {/* Radius Expansion Buttons + Request CTA */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {RADIUS_OPTIONS.map(({ value, labelKey }) => (
                <button
                  key={value}
                  onClick={() => handleRadiusSelect(value)}
                  className={`text-xs px-3 py-1.5 rounded-xl font-bold border transition-all ${
                    queryRadius === value
                      ? 'bg-amber-700 text-white border-amber-700 shadow-xs'
                      : 'bg-white text-amber-900 border-amber-300 hover:bg-amber-100/70'
                  }`}
                >
                  [{t(labelKey)}]
                </button>
              ))}

              <Link
                to={`/request-equipment?q=${encodeURIComponent(queryQ)}`}
                className="inline-flex items-center gap-1 text-xs font-bold text-brand-800 bg-brand-100 hover:bg-brand-200 border border-brand-300 px-3 py-1.5 rounded-xl ml-auto"
              >
                <PlusCircle size={13} />
                {t('search.request_this_equipment')}
              </Link>
            </div>
          </div>
        )}

        {/* Results Header / Count */}
        {!isLoading && result && (
          <div className="flex items-baseline justify-between text-sm text-gray-600 font-medium px-1">
            <p>{t('search.results', { count: result.pagination.total })}</p>
            {queryQ && (
              <span className="text-xs text-brand-800 bg-brand-50 px-2.5 py-1 rounded-md border border-brand-200">
                "{queryQ}"
              </span>
            )}
          </div>
        )}

        {/* Error State */}
        {isError && <ErrorState onRetry={() => refetch()} />}

        {/* Loading State */}
        {isLoading && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <EquipmentCardSkeleton key={i} />
            ))}
          </div>
        )}

        {/* Empty State — specific feedback per condition */}
        {!isLoading && !isError && (!result?.data || result.data.length === 0) && (() => {
          const selectedCat = categories.find((c) => c._id === queryCategory);
          const selectedCatName = selectedCat ? tl(selectedCat.name, lang) : '';
          const regionLabel = userLocation?.label || '';

          let emptyTitle = t('sections.help_banner_title', {
            defaultValue: 'तुम्हाला हवे असलेले यंत्र सापडले नाही?',
          });
          let emptyDesc = t('empty.no_equipment_desc');

          if (queryQ) {
            emptyTitle = t('search.empty_query_title', {
              query: queryQ,
              defaultValue: `No equipment found for "${queryQ}"`,
            });
            emptyDesc = regionLabel
              ? t('search.empty_query_region_desc', {
                  query: queryQ,
                  region: regionLabel,
                  defaultValue: `No verified supplier or equipment matching "${queryQ}" was found in ${regionLabel}. Try another keyword or submit a request.`,
                })
              : t('search.empty_query_desc', {
                  query: queryQ,
                  defaultValue: `No verified supplier or equipment matching "${queryQ}" was found. Try another keyword or submit a request.`,
                });
          } else if (selectedCatName) {
            emptyTitle = t('search.empty_category_title', {
              category: selectedCatName,
              defaultValue: `No ${selectedCatName} available right now`,
            });
            emptyDesc = regionLabel
              ? t('search.empty_category_region_desc', {
                  category: selectedCatName,
                  region: regionLabel,
                  defaultValue: `There is no verified dealer or supplier offering ${selectedCatName} in ${regionLabel}. Try clearing the category or changing your location.`,
                })
              : t('search.empty_category_desc', {
                  category: selectedCatName,
                  defaultValue: `There is no verified dealer or supplier offering ${selectedCatName} right now. Try another category or submit a request.`,
                });
          } else if (regionLabel) {
            emptyTitle = t('search.empty_region_title', {
              region: regionLabel,
              defaultValue: `No verified dealer or supplier in ${regionLabel}`,
            });
            emptyDesc = t('search.empty_region_desc', {
              region: regionLabel,
              defaultValue: `There is currently no verified supplier or dealer registered in ${regionLabel}. Try changing your location or submit an equipment request below.`,
            });
          }

          return (
            <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border-2 border-soil-200/90 shadow-sm space-y-5 max-w-lg mx-auto">
              <div className="h-16 w-16 bg-brand-50 text-brand-700 rounded-2xl flex items-center justify-center mx-auto shadow-2xs border border-brand-100">
                <Tractor size={32} />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-black text-gray-900 leading-tight">
                  {emptyTitle}
                </h2>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                  {emptyDesc}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  to={`/request-equipment?q=${encodeURIComponent(queryQ)}&taluka=${userLocation?.talukaId || ''}&village=${userLocation?.villageId || ''}`}
                  className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-brand-600 hover:bg-brand-700 active:scale-95 text-white font-black text-sm shadow-md transition-all inline-flex items-center justify-center gap-2"
                >
                  <PlusCircle size={16} />
                  <span>{t('sections.help_banner_btn', { defaultValue: 'यंत्राची विनंती करा' })}</span>
                </Link>
                {hasActiveFilters && (
                  <button
                    onClick={clearAllFilters}
                    className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs transition-all inline-flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw size={13} />
                    {t('search.clear_filters')}
                  </button>
                )}
                <button
                  onClick={openLocationPicker}
                  className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-soil-100 hover:bg-soil-200 text-soil-900 font-bold text-xs transition-all"
                >
                  📍 {t('location.change_location')}
                </button>
              </div>
            </div>
          );
        })()}

        {/* Results Grid */}
        {!isLoading && result?.data && result.data.length > 0 && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {result.data.map((eq) => (
              <EquipmentCard key={eq._id} equipment={eq} language={lang} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {result && result.pagination.totalPages > 1 && (
          <div className="mt-10 flex justify-center items-center gap-2">
            {Array.from({ length: result.pagination.totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`h-10 w-10 rounded-xl text-sm font-bold transition-all ${
                  p === page
                    ? 'bg-brand-600 text-white shadow-xs scale-105'
                    : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
