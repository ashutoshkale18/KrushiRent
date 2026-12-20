import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Tractor,
  MapPin,
  Phone,
  MessageCircle,
  Navigation,
  CheckCircle2,
  Tag,
  Heart,
  Share2,
  Info,
  Wrench,
  Globe2,
  CalendarPlus,
} from "lucide-react";
import { equipmentService } from '@/services/equipment.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { useUserLocation } from '@/hooks/useUserLocation';
import { useFavorites } from '@/hooks/useFavorites';
import { t as tl, formatPrice, buildPhoneUrl, buildWhatsAppUrl, buildEquipmentWhatsAppMessage } from "@/lib/utils";
import { contactService } from '@/services/misc.service';
import { AvailabilityBadge, DistanceBadge, VerifiedBadge } from '@/components/ui/Badges';
import { EquipmentCard } from '@/components/ui/EquipmentCard';
import { RentalDealModal } from '@/components/ui/RentalDealModal';
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/States";
import toast from 'react-hot-toast';

export function EquipmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();
  const { userLocation } = useUserLocation();
  const { isFavorite, toggle: toggleFavorite } = useFavorites();
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [isDealModalOpen, setIsDealModalOpen] = useState(false);

  // Fetch Equipment Detail
  const { data: equipment, isLoading, isError, refetch } = useQuery({
    queryKey: ['equipment', id],
    queryFn: () => equipmentService.getById(id!),
    enabled: !!id,
  });

  // Fetch Similar Equipment (same category or nearby)
  const categoryId = equipment?.categoryId?._id || (equipment?.categoryId as any);
  const { data: similarResult } = useQuery({
    queryKey: ['equipment', 'similar', categoryId, id, userLocation?.lat, userLocation?.lng],
    queryFn: () =>
      equipmentService.search({
        category: categoryId,
        lat: userLocation?.lat,
        lng: userLocation?.lng,
        limit: 4,
        sort: userLocation?.lat ? 'distance' : 'recent',
      }),
    enabled: !!equipment && !!categoryId,
  });

  // Scroll to top on equipment ID change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setActiveImageIdx(0);
  }, [id]);

  if (isLoading) {
    return (
      <div className="py-8 px-4">
        <div className="page-container max-w-4xl space-y-6">
          <Skeleton className="h-6 w-24 rounded-lg" />
          <div className="grid md:grid-cols-2 gap-8">
            <Skeleton className="h-80 w-full rounded-3xl" />
            <div className="space-y-4">
              <Skeleton className="h-10 w-3/4 rounded-xl" />
              <Skeleton className="h-6 w-1/3 rounded-lg" />
              <Skeleton className="h-20 w-full rounded-2xl" />
              <Skeleton className="h-32 w-full rounded-2xl" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !equipment) {
    return (
      <div className="py-16 px-4">
        <ErrorState
          title={t('errors.not_found')}
          description="उपकरणाची माहिती उपलब्ध नाही किंवा ते काढून टाकण्यात आले आहे."
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const name = tl(equipment.name, lang);
  const desc = tl(equipment.description, lang);
  const supplier: any = equipment.supplierId;
  const isFav = isFavorite(equipment._id);

  const villageName = supplier?.village
    ? tl(supplier.village.villageName, lang) || supplier.village.village
    : '';
  const talukaName = supplier?.taluka
    ? tl(supplier.taluka.talukaName, lang) || supplier.taluka.taluka
    : '';
  const locationDisplay = [villageName, talukaName, 'सातारा'].filter(Boolean).join(', ');

  // Compute directions URL (Google Maps)
  const coords = supplier?.location?.coordinates;
  const directionsUrl =
    coords && coords.length === 2
      ? `https://www.google.com/maps/dir/?api=1&destination=${coords[1]},${coords[0]}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${supplier?.supplierName || ''}, ${locationDisplay}`
        )}`;

  // WhatsApp Message with standard multilingual prompt
  const waMessage = buildEquipmentWhatsAppMessage(name, lang);
  const waUrl = supplier ? buildWhatsAppUrl(supplier.whatsappNumber || supplier.phone, waMessage) : '#';
  const phoneUrl = supplier ? buildPhoneUrl(supplier.phone) : '#';

  const handleCallClick = () => {
    if (supplier?._id) {
      contactService.logContact({
        supplierId: supplier._id,
        equipmentId: equipment._id,
        contactType: 'call',
        language: lang,
        source: 'equipment_detail',
      });
    }
  };

  const handleWhatsAppClick = () => {
    if (supplier?._id) {
      contactService.logContact({
        supplierId: supplier._id,
        equipmentId: equipment._id,
        contactType: 'whatsapp',
        language: lang,
        source: 'equipment_detail',
      });
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${name} — KrushiRent`,
          text: `${name} भाड्याने मिळवा सातारा जिल्ह्यात KrushiRent वर`,
          url: window.location.href,
        });
      } catch {
        // Ignored if cancelled
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('लिंक कॉपी केली!', { icon: '📋' });
    }
  };

  const similarItems = (similarResult?.data || []).filter((item) => item._id !== equipment._id);

  return (
    <div className="py-6 px-4 pb-24 sm:pb-16 space-y-10">
      <div className="page-container max-w-4xl space-y-6">
        {/* Top Bar: Back & Actions */}
        <div className="flex items-center justify-between">
          <Link
            to="/search"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-gray-600 hover:text-brand-700 bg-white border border-gray-200 px-3 py-1.5 rounded-xl shadow-2xs transition-colors"
          >
            <ArrowLeft size={16} />
            <span>{t('common.back')}</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                toggleFavorite(equipment._id);
                toast(isFav ? 'आवडत्या यादीतून काढले' : 'आवडत्या यादीत जोडले', {
                  icon: isFav ? '💔' : '❤️',
                });
              }}
              className={`p-2.5 rounded-xl border transition-all ${
                isFav
                  ? 'bg-red-50 text-red-500 border-red-200'
                  : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
              }`}
              title="Save to Favorites"
            >
              <Heart size={18} className={isFav ? 'fill-current' : ''} />
            </button>

            <button
              onClick={handleShare}
              className="p-2.5 rounded-xl bg-white text-gray-600 border border-gray-200 hover:bg-gray-50 transition-all"
              title="Share"
            >
              <Share2 size={18} />
            </button>
          </div>
        </div>

        {/* Main Content Grid: Images + Info */}
        <div className="grid md:grid-cols-2 gap-6 sm:gap-8 items-start">
          {/* ===================================================================
              IMAGE GALLERY
              =================================================================== */}
          <div className="space-y-3">
            <div className="relative bg-white rounded-3xl border-2 border-soil-200/80 shadow-xs overflow-hidden">
              {equipment.images && equipment.images.length > 0 ? (
                <img
                  src={equipment.images[activeImageIdx]}
                  alt={name}
                  className="w-full h-72 sm:h-96 object-cover"
                  decoding="async"
                  fetchPriority="high"
                />
              ) : (
                <div className="w-full h-72 sm:h-96 bg-gradient-to-br from-brand-50 via-emerald-100/40 to-soil-50 flex flex-col items-center justify-center gap-3">
                  <div className="h-20 w-20 rounded-3xl bg-white/90 shadow-sm flex items-center justify-center text-brand-700">
                    <Tractor size={44} />
                  </div>
                  <span className="text-sm font-bold text-brand-900/80">
                    {equipment.brand || t('app_name')}
                  </span>
                </div>
              )}

              {/* Status Badge floating */}
              <div className="absolute top-3 left-3">
                <AvailabilityBadge
                  availability={equipment.availability}
                  className="shadow-sm bg-white/95 backdrop-blur-xs text-xs font-bold px-3 py-1"
                />
              </div>
            </div>

            {/* Thumbnails if multiple images exist */}
            {equipment.images && equipment.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {equipment.images.map((img: string, i: number) => (
                  <button
                    key={i}
                    onClick={() => setActiveImageIdx(i)}
                    className={`h-16 w-16 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                      i === activeImageIdx
                        ? 'border-brand-600 ring-2 ring-brand-100 scale-105'
                        : 'border-gray-200 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" loading="lazy" decoding="async" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ===================================================================
              EQUIPMENT DETAILS & PRICING
              =================================================================== */}
          <div className="space-y-5">
            <div>
              {/* Category & Brand tags */}
              <div className="flex flex-wrap items-center gap-2 mb-2">
                {equipment.brand && (
                  <span className="bg-soil-100 text-soil-900 text-xs font-extrabold px-2.5 py-1 rounded-lg border border-soil-200">
                    {equipment.brand}
                  </span>
                )}
                {equipment.categoryId && (
                  <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-700 text-xs font-semibold px-2.5 py-1 rounded-lg">
                    <Tag size={12} className="text-brand-600" />
                    {tl(equipment.categoryId.name, lang)}
                  </span>
                )}
              </div>

              {/* Title */}
              <h1 className="text-2xl sm:text-3xl font-black text-gray-900 leading-tight">
                {name}
              </h1>
            </div>

            {/* Price Box */}
            <div className="bg-gradient-to-br from-soil-50 via-soil-100/60 to-amber-50 rounded-2xl p-4 sm:p-5 border-2 border-soil-200/90 shadow-2xs space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-xs sm:text-sm font-semibold text-soil-900">
                  {t('equipment.estimated_rent')}
                </span>
                <span className="text-xl sm:text-2xl font-black text-soil-950 tracking-tight">
                  {formatPrice(equipment)}
                </span>
              </div>

              <div className="flex items-center gap-2 pt-1 border-t border-soil-200/60 text-xs text-soil-900 font-medium">
                <span className="bg-white/80 px-2 py-0.5 rounded-md border border-soil-300 font-bold">
                  {equipment.negotiable ? t('equipment.negotiable_badge') : t('equipment.fixed_badge')}
                </span>
                <span>·</span>
                <span>{t(`equipment.${equipment.pricingType}`, { defaultValue: equipment.pricingType })}</span>
              </div>
            </div>

            {/* Anti-eCommerce Notice: Deal Directly */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-emerald-950">
              <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed font-medium">
                {t('equipment.pricing_notice')}
              </p>
            </div>

            {/* Description */}
            {desc && (
              <div className="space-y-1.5 pt-1">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                  <Info size={15} className="text-brand-600" />
                  {t('equipment.description')}
                </h3>
                <p className="text-sm text-gray-700 leading-relaxed bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs">
                  {desc}
                </p>
              </div>
            )}

            {/* Specifications */}
            {equipment.specifications && equipment.specifications.length > 0 && (
              <div className="space-y-2 pt-1">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-1.5">
                  <Wrench size={15} className="text-brand-600" />
                  {t('equipment.specifications')}
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {equipment.specifications.map((spec: any, idx: number) => (
                    <div
                      key={idx}
                      className="bg-white border border-gray-200/80 rounded-xl p-2.5 shadow-2xs"
                    >
                      <span className="block text-[11px] text-gray-500 font-medium">
                        {spec.key}
                      </span>
                      <span className="block text-sm font-bold text-gray-900">
                        {spec.value} {spec.unit || ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* =====================================================================
            SUPPLIER DETAILS CARD & DIRECT ACTIONS
            ===================================================================== */}
        {supplier && (
          <div className="bg-white rounded-3xl border-2 border-soil-200/90 p-5 sm:p-7 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Link
                    to={`/supplier/${supplier._id}`}
                    className="text-lg sm:text-xl font-bold text-gray-900 hover:text-brand-700 transition-colors"
                  >
                    {supplier.supplierName}
                  </Link>
                  {supplier.verified && (
                    <VerifiedBadge className="text-[11px] font-bold" />
                  )}
                </div>
                <p className="text-xs text-gray-500 font-medium">
                  {t('supplier.owner')} <strong className="text-gray-700">{supplier.ownerName}</strong>
                </p>
              </div>

              {/* Distance badge if computed */}
              {supplier.distance != null && (
                <div className="self-start sm:self-auto">
                  <DistanceBadge
                    metres={supplier.distance}
                    className="text-xs font-bold px-3 py-1.5 bg-blue-50 text-blue-800 border-blue-200 shadow-2xs"
                  />
                </div>
              )}
            </div>

            {/* Location & Languages */}
            <div className="grid sm:grid-cols-2 gap-4 text-xs">
              <div className="flex items-start gap-2.5 bg-gray-50 p-3.5 rounded-2xl border border-gray-100">
                <MapPin size={18} className="text-brand-600 shrink-0 mt-0.5" />
                <div>
                  <span className="block text-gray-500 font-semibold mb-0.5">
                    {t('supplier.location_details')}
                  </span>
                  <span className="font-bold text-gray-900 text-sm">
                    {locationDisplay}
                  </span>
                  {supplier.address?.line1 && (
                    <span className="block text-gray-500 text-[11px] mt-0.5">
                      {supplier.address.line1}
                    </span>
                  )}
                </div>
              </div>

              {supplier.languages && supplier.languages.length > 0 && (
                <div className="flex items-start gap-2.5 bg-gray-50 p-3.5 rounded-2xl border border-gray-100">
                  <Globe2 size={18} className="text-brand-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="block text-gray-500 font-semibold mb-1">
                      {t('supplier.languages_spoken')}
                    </span>
                    <div className="flex gap-1.5 flex-wrap">
                      {supplier.languages.map((lngCode: string) => (
                        <span
                          key={lngCode}
                          className="bg-white text-gray-800 border border-gray-200 px-2 py-0.5 rounded-md font-bold text-xs shadow-2xs"
                        >
                          {t(`language.${lngCode}`, { defaultValue: lngCode.toUpperCase() })}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* =================================================================
                PRIMARY ACTION BUTTONS: [ REQUEST DEAL ] + [ CALL / WHATSAPP / DIRECTIONS ]
                ================================================================= */}
            <div className="space-y-3 pt-2">
              <button
                onClick={() => setIsDealModalOpen(true)}
                className="w-full flex items-center justify-center gap-2 py-4 px-6 rounded-2xl bg-gradient-to-r from-soil-900 via-brand-900 to-soil-950 text-white hover:opacity-95 active:scale-98 font-black text-base shadow-lg transition-all border border-amber-400/30 group"
              >
                <CalendarPlus size={20} className="text-amber-400 group-hover:scale-110 transition-transform" />
                <span className="text-amber-300 font-extrabold">{t('deals.request_deal_btn', 'भाडे करार विनंती पाठवा (Book / Request Deal)')}</span>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Call Button */}
                <a
                  href={phoneUrl}
                  onClick={handleCallClick}
                  className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-brand-600 hover:bg-brand-700 active:scale-95 text-white font-black text-sm shadow-md transition-all text-center"
                >
                  <Phone size={18} />
                  <span>{t('supplier.call_now')}</span>
                </a>

                {/* WhatsApp Button */}
                <a
                  href={waUrl}
                  onClick={handleWhatsAppClick}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-[#25d366] hover:bg-[#1da851] active:scale-95 text-white font-black text-sm shadow-md transition-all text-center"
                >
                  <MessageCircle size={18} />
                  <span>{t('supplier.whatsapp')}</span>
                </a>

                {/* Get Directions Button */}
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-soil-100 hover:bg-soil-200 active:scale-95 text-soil-900 border border-soil-300 font-bold text-sm shadow-xs transition-all text-center"
                >
                  <Navigation size={18} className="text-soil-800" />
                  <span>{t('supplier.get_directions')}</span>
                </a>
              </div>
            </div>
          </div>
        )}

        {/* =====================================================================
            SIMILAR EQUIPMENT SECTION
            ===================================================================== */}
        {similarItems.length > 0 && (
          <div className="space-y-4 pt-6 border-t border-gray-200/80">
            <div className="flex items-baseline justify-between">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-gray-900">
                  {t('equipment.similar_title')}
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 font-medium mt-0.5">
                  {t('equipment.similar_subtitle')}
                </p>
              </div>
              <Link
                to={`/search?category=${categoryId}`}
                className="text-xs sm:text-sm font-bold text-brand-700 hover:text-brand-800"
              >
                {t('buttons.see_all')} →
              </Link>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {similarItems.map((item) => (
                <EquipmentCard key={item._id} equipment={item} language={lang} />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* =====================================================================
          STICKY BOTTOM BAR FOR MOBILE PHONES
          ===================================================================== */}
      {supplier && (
        <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-gray-200 p-2.5 sm:hidden z-30 shadow-2xl flex items-center gap-2 px-3">
          <button
            onClick={() => setIsDealModalOpen(true)}
            className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl bg-soil-900 text-amber-300 font-black text-xs shadow-md border border-amber-400/40"
          >
            <CalendarPlus size={16} />
            <span>{t('deals.request_deal_short', 'करार विनंती')}</span>
          </button>
          <a
            href={phoneUrl}
            onClick={handleCallClick}
            className="flex items-center justify-center gap-1 py-3 px-3 rounded-xl bg-brand-600 active:scale-95 text-white font-bold text-xs shadow-sm"
          >
            <Phone size={15} />
            <span>{t('supplier.call_now')}</span>
          </a>
          <a
            href={waUrl}
            onClick={handleWhatsAppClick}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1 py-3 px-3 rounded-xl bg-[#25d366] active:scale-95 text-white font-bold text-xs shadow-sm"
          >
            <MessageCircle size={15} />
            <span>WA</span>
          </a>
        </div>
      )}

      {/* Modal for Booking / Rental Deal */}
      {equipment && (
        <RentalDealModal
          isOpen={isDealModalOpen}
          onClose={() => setIsDealModalOpen(false)}
          equipment={equipment}
        />
      )}
    </div>
  );
}
