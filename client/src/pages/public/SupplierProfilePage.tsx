import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  MapPin,
  Phone,
  MessageCircle,
  Navigation,
  Globe2,
  Tractor,
  CheckCircle2,
  Tag,
} from "lucide-react";
import { supplierService } from '@/services/supplier.service';
import { contactService } from '@/services/misc.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import {
  t as tl,
  formatPrice,
  buildPhoneUrl,
  buildWhatsAppUrl,
  buildSupplierWhatsAppMessage,
} from '@/lib/utils';
import { AvailabilityBadge, VerifiedBadge } from '@/components/ui/Badges';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from "@/components/ui/States";
import type { Equipment } from '@/types';

export function SupplierProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();

  const { data: supplier, isLoading, isError, refetch } = useQuery({
    queryKey: ['supplier', id],
    queryFn: () => supplierService.getById(id!),
    enabled: Boolean(id),
    staleTime: 60 * 1000,
  });

  if (isLoading) {
    return (
      <div className="page-container py-8 max-w-4xl mx-auto px-4 space-y-6">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-48 w-full rounded-3xl" />
        <div className="grid sm:grid-cols-2 gap-4">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (isError || !supplier) {
    return (
      <div className="page-container py-16 px-4">
        <ErrorState
          title={t('errors.not_found')}
          description="पुरवठादाराची माहिती उपलब्ध नाही किंवा काढून टाकण्यात आली आहे."
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const villageName = supplier.village
    ? tl((supplier.village as any).villageName, lang) || (supplier.village as any).village
    : '';
  const talukaName = supplier.taluka
    ? tl((supplier.taluka as any).talukaName, lang) || (supplier.taluka as any).taluka
    : '';
  const locationDisplay = [villageName, talukaName, 'सातारा'].filter(Boolean).join(', ');

  // Direct Directions URL
  const coords = supplier.location?.coordinates;
  const directionsUrl =
    coords && coords.length === 2
      ? `https://www.google.com/maps/dir/?api=1&destination=${coords[1]},${coords[0]}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${supplier.supplierName}, ${locationDisplay}`
        )}`;

  // Pre-filled WhatsApp message
  const waMessage = buildSupplierWhatsAppMessage(lang);
  const waUrl = buildWhatsAppUrl(supplier.whatsappNumber || supplier.phone, waMessage);
  const phoneUrl = buildPhoneUrl(supplier.phone);

  const handleCallClick = () => {
    contactService.logContact({
      supplierId: supplier._id,
      contactType: 'call',
      language: lang,
      source: 'supplier_profile',
    });
  };

  const handleWhatsAppClick = () => {
    contactService.logContact({
      supplierId: supplier._id,
      contactType: 'whatsapp',
      language: lang,
      source: 'supplier_profile',
    });
  };

  const equipmentList: Equipment[] = (supplier as any).equipment || [];

  return (
    <div className="page-container py-6 sm:py-8 max-w-4xl mx-auto px-4 sm:px-6 space-y-6 pb-24 sm:pb-12">
      {/* Back to previous */}
      <div>
        <Link
          to="/search"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-brand-700 hover:text-brand-800 bg-brand-50 hover:bg-brand-100/80 px-3 py-1.5 rounded-xl transition-all"
        >
          <ArrowLeft size={16} />
          <span>{t('common.back')}</span>
        </Link>
      </div>

      {/* =====================================================================
          SUPPLIER PROFILE HEADER CARD
          ===================================================================== */}
      <div className="bg-white rounded-3xl border-2 border-soil-200/90 p-5 sm:p-7 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
          <div className="flex items-start sm:items-center gap-3.5">
            {supplier.profileImage ? (
              <img
                src={supplier.profileImage}
                alt={supplier.supplierName}
                className="h-14 w-14 rounded-2xl object-cover border border-gray-200 shadow-xs shrink-0"
                onError={(e) => ((e.target as any).style.display = 'none')}
              />
            ) : (
              <div className="h-14 w-14 rounded-2xl bg-brand-50 border border-brand-200/80 flex items-center justify-center text-brand-700 font-black text-xl shrink-0">
                {supplier.supplierName.charAt(0)}
              </div>
            )}
            <div className="space-y-1">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-black text-gray-900 leading-tight">
                  {supplier.supplierName}
                </h1>
                {supplier.verified && <VerifiedBadge className="text-xs font-bold" />}
              </div>
              <p className="text-sm text-gray-600 font-medium">
                {t('supplier.owner')}: <strong className="text-gray-900">{supplier.ownerName}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto bg-brand-50 px-3.5 py-1.5 rounded-2xl border border-brand-200/80 text-brand-900 text-xs font-bold">
            <Tractor size={16} className="text-brand-600" />
            <span>{equipmentList.length} {t('admin.equipment')}</span>
          </div>
        </div>

        {supplier.description && (
          <div className="p-3.5 rounded-2xl bg-soil-50/60 border border-soil-100 text-xs text-gray-700 leading-relaxed font-medium">
            {supplier.description}
          </div>
        )}

        {/* Location & Languages */}
        <div className="grid sm:grid-cols-2 gap-3.5 text-xs">
          <div className="flex items-start gap-2.5 bg-gray-50 p-3.5 rounded-2xl border border-gray-100">
            <MapPin size={18} className="text-brand-600 shrink-0 mt-0.5" />
            <div>
              <span className="block text-gray-500 font-semibold mb-0.5">
                {t('supplier.location_details')}
              </span>
              <span className="font-bold text-gray-900 text-sm">{locationDisplay}</span>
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
                      className="bg-white text-gray-800 border border-gray-200 px-2.5 py-0.5 rounded-md font-bold text-xs shadow-2xs"
                    >
                      {t(`language.${lngCode}`, { defaultValue: lngCode.toUpperCase() })}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Anti-eCommerce Notice */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-emerald-950">
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
          <p className="leading-relaxed font-medium">
            {t('equipment.pricing_notice')}
          </p>
        </div>

        {/* Primary Contact CTAs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <a
            href={phoneUrl}
            onClick={handleCallClick}
            className="flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-brand-600 hover:bg-brand-700 active:scale-95 text-white font-black text-sm shadow-md transition-all text-center"
          >
            <Phone size={18} />
            <span>{t('supplier.call_now')}</span>
          </a>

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

      {/* =====================================================================
          SUPPLIER'S EQUIPMENT CATALOG SECTION
          ===================================================================== */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-gray-900">
              {supplier.supplierName} — {t('admin.equipment')}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              भाड्याने उपलब्ध असलेली शेती यंत्रे
            </p>
          </div>
        </div>

        {equipmentList.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-200 p-8 text-center space-y-2">
            <Tractor size={36} className="text-gray-300 mx-auto" />
            <p className="text-sm font-bold text-gray-700">सध्या कोणतीही यंत्रे उपलब्ध नाहीत</p>
            <p className="text-xs text-gray-500">कृपया थेट फोन किंवा WhatsApp वर संपर्क साधा.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {equipmentList.map((eq: any) => {
              const eqName = tl(eq.name, lang);
              const catName = eq.categoryId ? tl(eq.categoryId.name, lang) : '';
              const imgUrl = eq.images?.[0];

              return (
                <div
                  key={eq._id}
                  className="bg-white rounded-2xl border-2 border-gray-100/90 p-4 shadow-2xs hover:shadow-md hover:border-brand-300 transition-all flex flex-col justify-between gap-3"
                >
                  <div className="flex gap-3.5">
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={eqName}
                        className="h-20 w-20 rounded-xl object-cover shrink-0 border border-gray-100"
                      />
                    ) : (
                      <div className="h-20 w-20 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600 shrink-0 border border-brand-100">
                        <Tractor size={28} />
                      </div>
                    )}
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <AvailabilityBadge availability={eq.availability} className="text-[10px]" />
                        {catName && (
                          <span className="text-[11px] font-semibold text-gray-500 flex items-center gap-0.5">
                            <Tag size={11} className="text-brand-600" />
                            {catName}
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-gray-900 text-sm leading-snug line-clamp-1">
                        {eqName}
                      </h3>
                      {eq.brand && (
                        <p className="text-[11px] font-semibold text-gray-600">
                          {eq.brand} {eq.model || ''}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
                    <span className="font-black text-soil-900 bg-soil-50 px-2.5 py-1 rounded-lg border border-soil-200">
                      {formatPrice(eq)}
                    </span>
                    <Link
                      to={`/equipment/${eq._id}`}
                      className="text-xs font-bold text-brand-700 hover:text-brand-800 bg-brand-50 hover:bg-brand-100 px-3 py-1.5 rounded-xl transition-all"
                    >
                      {t('common.see_all')} →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* =====================================================================
          STICKY BOTTOM CONTACT BAR ON MOBILE
          ===================================================================== */}
      <div className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-gray-200 p-3 sm:hidden z-30 shadow-2xl flex items-center gap-2 px-4">
        <a
          href={phoneUrl}
          onClick={handleCallClick}
          className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl bg-brand-600 active:scale-95 text-white font-black text-sm shadow-sm"
        >
          <Phone size={16} />
          <span>{t('supplier.call_now')}</span>
        </a>
        <a
          href={waUrl}
          onClick={handleWhatsAppClick}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-xl bg-[#25d366] active:scale-95 text-white font-black text-sm shadow-sm"
        >
          <MessageCircle size={16} />
          <span>{t('supplier.whatsapp')}</span>
        </a>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="p-3 rounded-xl bg-gray-100 text-gray-700 border border-gray-200"
          title={t('supplier.get_directions')}
        >
          <Navigation size={18} />
        </a>
      </div>
    </div>
  );
}
