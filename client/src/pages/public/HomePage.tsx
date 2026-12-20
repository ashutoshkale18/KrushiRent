import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Sparkles,
  ArrowRight,
  Search,
  PhoneCall,
  Compass,
  CheckCircle2,
  Tractor,
} from 'lucide-react';
import { SearchBar } from '@/components/ui/SearchBar';
import { CategoryCard } from '@/components/ui/CategoryCard';
import { EquipmentCard } from '@/components/ui/EquipmentCard';
import { EquipmentCardSkeleton } from '@/components/ui/Skeleton';
import { categoryService } from '@/services/category.service';
import { equipmentService } from '@/services/equipment.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { useUserLocation } from '@/hooks/useUserLocation';

export function HomePage() {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();
  const { userLocation, openLocationPicker } = useUserLocation();

  const { data: categories = [], isLoading: isCategoriesLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: categoryService.list,
    staleTime: 15 * 60 * 1000,
  });

  const { data: nearbyResult, isLoading: isNearbyLoading } = useQuery({
    queryKey: ['equipment', 'nearby', userLocation?.lat, userLocation?.lng, userLocation?.villageId, userLocation?.talukaId],
    queryFn: () =>
      equipmentService.search({
        lat: userLocation?.lat,
        lng: userLocation?.lng,
        village: userLocation?.villageId,
        taluka: userLocation?.talukaId,
        limit: 6,
        sort: userLocation?.lat && userLocation?.lng ? 'distance' : 'recent',
      }),
  });

  const { data: popularResult, isLoading: isPopularLoading } = useQuery({
    queryKey: ['equipment', 'popular'],
    queryFn: () => equipmentService.search({ limit: 6, sort: 'recent' }),
    staleTime: 10 * 60 * 1000,
  });

  const howItWorksSteps = [
    { num: '१', titleKey: 'how_steps.step1_title', descKey: 'how_steps.step1_desc', icon: Search, color: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
    { num: '२', titleKey: 'how_steps.step2_title', descKey: 'how_steps.step2_desc', icon: Compass, color: 'bg-amber-100 text-amber-800 border-amber-300' },
    { num: '३', titleKey: 'how_steps.step3_title', descKey: 'how_steps.step3_desc', icon: PhoneCall, color: 'bg-green-100 text-green-800 border-green-300' },
    { num: '४', titleKey: 'how_steps.step4_title', descKey: 'how_steps.step4_desc', icon: CheckCircle2, color: 'bg-soil-100 text-soil-800 border-soil-300' },
  ];

  return (
    <div className="space-y-8 sm:space-y-12 pb-12">
      {/* First-time onboarding banner */}
      {!userLocation && (
        <section className="bg-soil-100/90 border-b border-soil-200 px-4 py-3">
          <div className="page-container flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-soil-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <MapPin size={18} />
              </div>
              <div>
                <p className="font-bold text-soil-950 text-sm">{t('hero.first_time_title')}</p>
                <p className="text-xs text-soil-800">{t('hero.first_time_desc')}</p>
              </div>
            </div>
            <button onClick={openLocationPicker}
              className="px-4 py-2 bg-brand-700 hover:bg-brand-800 text-white rounded-xl text-xs font-bold shadow-xs active:scale-95 transition-all shrink-0 w-full sm:w-auto">
              {t('hero.first_time_btn')}
            </button>
          </div>
        </section>
      )}

      {/* Hero */}
      <section className="relative bg-gradient-to-b from-brand-800 via-brand-700 to-brand-800 text-white px-4 pt-8 pb-12 sm:py-16 overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />
        <div className="page-container relative max-w-3xl mx-auto text-center space-y-5 sm:space-y-6">
          <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-xs border border-white/20 rounded-full px-4 py-1.5 text-xs sm:text-sm font-semibold text-brand-100 shadow-xs">
            <Tractor size={16} className="text-brand-300" />
            <span>{t('district_badge')}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black tracking-tight leading-tight sm:leading-tight text-white drop-shadow-xs">
            {t('hero.primary_question')}
          </h1>
          <p className="text-sm sm:text-base text-brand-100/90 max-w-xl mx-auto font-medium leading-relaxed">
            {t('hero.subtitle')}
          </p>

          <div className="pt-2">
            <SearchBar size="lg" showTags={true} />
          </div>

          <div className="pt-2 flex items-center justify-center">
            <button onClick={openLocationPicker}
              className="inline-flex items-center gap-2 bg-brand-900/70 hover:bg-brand-900 text-brand-100 hover:text-white px-3.5 py-1.5 rounded-full text-xs font-medium border border-brand-500/40 transition-colors shadow-xs">
              <MapPin size={13} className="text-brand-400" />
              <span>
                {userLocation
                  ? `${t('location.current_location')}: ${userLocation.label}`
                  : `${t('location.select_location')} (${t('location.satara_district')})`}
              </span>
              <span className="text-brand-300 font-bold underline ml-1">{t('location.change_location')}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="px-4">
        <div className="page-container">
          <div className="flex items-baseline justify-between mb-4 sm:mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-gray-900">{t('sections.categories')}</h2>
              <p className="text-xs sm:text-sm text-gray-500 font-medium">{t('sections.categories_sub')}</p>
            </div>
            <Link to="/search" className="text-xs sm:text-sm font-bold text-brand-700 hover:text-brand-800 flex items-center gap-1 shrink-0">
              {t('buttons.see_all')} <ArrowRight size={14} />
            </Link>
          </div>
          {isCategoriesLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-36 bg-gray-100 animate-pulse rounded-2xl" />)}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4">
              {categories.map((cat) => <CategoryCard key={cat._id} category={cat} language={lang} />)}
            </div>
          )}
        </div>
      </section>

      {/* Nearby */}
      <section className="px-4 bg-gray-50/80 py-8 border-y border-gray-200/60">
        <div className="page-container">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-6">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black text-gray-900">{t('sections.nearby')}</h2>
                {userLocation && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-brand-100 text-brand-800 px-2 py-0.5 rounded-md border border-brand-200">
                    <MapPin size={10} /> {userLocation.label}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-gray-500 font-medium mt-0.5">{t('sections.nearby_sub')}</p>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={openLocationPicker} className="text-xs font-bold text-brand-700 hover:text-brand-800 hover:underline flex items-center gap-1">
                <MapPin size={12} /> {t('location.change_location')}
              </button>
              <Link to="/search" className="text-xs sm:text-sm font-bold text-brand-700 hover:text-brand-800 flex items-center gap-1">
                {t('buttons.see_all')} <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          {isNearbyLoading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {Array.from({ length: 3 }).map((_, i) => <EquipmentCardSkeleton key={i} />)}
            </div>
          ) : nearbyResult?.data && nearbyResult.data.length > 0 ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {nearbyResult.data.map((eq) => <EquipmentCard key={eq._id} equipment={eq} language={lang} />)}
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-8 text-center border border-gray-200 shadow-2xs space-y-3">
              <p className="text-gray-600 font-medium text-sm">{t('equipment.nearby_empty')}</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button onClick={openLocationPicker} className="btn-primary text-xs py-2 px-4">
                  📍 {t('location.change_location')}
                </button>
                <Link to="/search" className="btn-secondary text-xs py-2 px-4">{t('equipment.view_all_equipment')}</Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Popular */}
      <section className="px-4">
        <div className="page-container">
          <div className="flex items-baseline justify-between mb-6">
            <div>
              <div className="flex items-center gap-1.5">
                <Sparkles size={18} className="text-soil-600" />
                <h2 className="text-xl sm:text-2xl font-black text-gray-900">{t('sections.popular')}</h2>
              </div>
              <p className="text-xs sm:text-sm text-gray-500 font-medium mt-0.5">{t('sections.popular_sub')}</p>
            </div>
            <Link to="/search" className="text-xs sm:text-sm font-bold text-brand-700 hover:text-brand-800 flex items-center gap-1 shrink-0">
              {t('buttons.see_all')} <ArrowRight size={14} />
            </Link>
          </div>
          {isPopularLoading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {Array.from({ length: 3 }).map((_, i) => <EquipmentCardSkeleton key={i} />)}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {popularResult?.data.slice(0, 6).map((eq) => <EquipmentCard key={eq._id} equipment={eq} language={lang} />)}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="px-4 py-8 bg-soil-50/70 border-y border-soil-200/70">
        <div className="page-container">
          <div className="text-center max-w-xl mx-auto mb-8 space-y-1">
            <h2 className="text-xl sm:text-3xl font-black text-gray-900">{t('sections.how_it_works')}</h2>
            <p className="text-xs sm:text-sm text-gray-600 font-medium">{t('sections.how_it_works_sub')}</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {howItWorksSteps.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.num} className="bg-white rounded-2xl p-5 border-2 border-soil-200/80 shadow-2xs flex flex-col justify-between hover:border-brand-400 transition-colors">
                  <div>
                    <div className="flex items-center justify-between mb-3.5">
                      <span className="h-8 w-8 rounded-xl bg-brand-600 text-white font-black text-sm flex items-center justify-center shadow-xs">{step.num}</span>
                      <div className={`p-2.5 rounded-xl border ${step.color}`}><Icon size={20} /></div>
                    </div>
                    <h3 className="font-bold text-gray-900 text-base mb-1.5">{t(step.titleKey)}</h3>
                    <p className="text-xs text-gray-600 leading-relaxed">{t(step.descKey)}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center text-[11px] font-semibold text-brand-700">
                    <CheckCircle2 size={13} className="mr-1 text-brand-600" />
                    <span>{t('how_steps.badge')}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Help CTA */}
      <section className="px-4">
        <div className="page-container">
          <div className="bg-gradient-to-r from-brand-800 to-emerald-900 rounded-3xl p-6 sm:p-10 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
            <div className="space-y-2 text-center md:text-left max-w-xl">
              <span className="bg-white/20 text-brand-100 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                {t('sections.help_banner_badge')}
              </span>
              <h2 className="text-xl sm:text-3xl font-black">{t('sections.help_banner_title')}</h2>
              <p className="text-xs sm:text-sm text-brand-100/90 leading-relaxed font-medium">{t('sections.help_banner_desc')}</p>
            </div>
            <Link to="/request-equipment"
              className="bg-soil-400 hover:bg-soil-300 text-soil-950 font-black px-6 py-3.5 rounded-2xl text-sm sm:text-base shadow-md active:scale-95 transition-all shrink-0 text-center">
              {t('sections.help_banner_btn')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
