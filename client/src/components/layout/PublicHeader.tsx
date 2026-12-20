import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MapPin, Tractor, ChevronDown, Heart, CalendarCheck, Store } from 'lucide-react';
import { useUserLocation } from '@/hooks/useUserLocation';
import { FarmerNotificationBell } from '@/components/ui/FarmerNotificationBell';

export function PublicHeader() {
  const { t, i18n } = useTranslation();
  const { userLocation, openLocationPicker } = useUserLocation();

  const currentLang = i18n.language?.substring(0, 2) || 'mr';

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-soil-200/60 shadow-xs">
      {/* Top Banner: Location & Language Quick Bar with Large Tap Targets */}
      <div className="bg-brand-950 text-white px-3 py-2 text-xs border-b border-brand-800">
        <div className="page-container flex items-center justify-between gap-3">
          {/* Location button */}
          <button
            onClick={openLocationPicker}
            className="flex items-center gap-1.5 text-brand-100 hover:text-white bg-brand-900/80 hover:bg-brand-900 border border-brand-800 px-2.5 py-1.5 rounded-xl transition-all truncate max-w-[200px] sm:max-w-md active:scale-95"
            title={t('location.change_location')}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0 animate-pulse" />
            <MapPin size={14} className="text-brand-300 shrink-0" />
            <span className="truncate font-bold text-xs">
              {userLocation ? userLocation.label : `${t('location.select_location')} (${t('location.satara_district')})`}
            </span>
            <ChevronDown size={12} className="shrink-0 text-brand-300" />
          </button>

          {/* Quick Language Toggle with Large Touch Targets */}
          <div className="flex items-center gap-1 shrink-0">
            {[
              { code: 'mr', label: 'मराठी' },
              { code: 'hi', label: 'हिंदी' },
              { code: 'en', label: 'EN' },
            ].map(({ code, label }) => (
              <button
                key={code}
                onClick={() => i18n.changeLanguage(code)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all active:scale-95 ${
                  currentLang === code
                    ? 'bg-brand-600 text-white shadow-xs ring-1 ring-white/30'
                    : 'text-brand-200 hover:text-white hover:bg-brand-900 bg-brand-900/40'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Nav Bar */}
      <div className="page-container">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-3">
          {/* Logo & District Badge */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="h-10 w-10 bg-brand-600 rounded-xl flex items-center justify-center text-white shadow-sm group-hover:bg-brand-700 transition-colors">
              <Tractor size={22} className="group-hover:scale-105 transition-transform" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-xl sm:text-2xl text-gray-900 tracking-tight leading-none font-display">
                  {t('app_name')}
                </span>
                <span className="text-[10px] font-bold uppercase bg-soil-100 text-soil-800 px-1.5 py-0.5 rounded-md border border-soil-200 leading-none">
                  {t('location.satara_district')}
                </span>
              </div>
              <p className="text-[10px] text-gray-500 font-medium leading-none mt-1">
                {t('tagline')}
              </p>
            </div>
          </Link>

          {/* Right Action Icons & Links */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Farmer in-app notification bell — only renders when phone is in localStorage */}
            <FarmerNotificationBell />

            <Link
              to="/my-transactions"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-gray-700 hover:text-brand-700 bg-gray-100/80 hover:bg-gray-100 transition-colors"
              title={t('nav.my_transactions', 'माझे भाडे / My Rentals')}
            >
              <CalendarCheck size={16} className="text-brand-600" />
              <span className="hidden md:inline">{t('nav.my_transactions', 'माझे भाडे')}</span>
            </Link>

            <Link
              to="/favorites"
              className="p-2 rounded-xl text-gray-600 hover:text-red-500 hover:bg-gray-100 transition-colors"
              title={t('nav.favorites')}
            >
              <Heart size={20} />
            </Link>

            <Link
              to="/request-equipment"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl bg-soil-100 text-soil-900 border border-soil-200 hover:bg-soil-200 transition-colors"
            >
              {t('nav.request_equipment')}
            </Link>

            <Link
              to="/supplier/login"
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white shadow-xs transition-colors"
            >
              <Store size={15} />
              <span className="hidden sm:inline">{t('nav.supplier_portal', 'उपकरण मालक')}</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
