import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Equipment } from '@/types';
import { t as tl, formatPrice } from '@/lib/utils';
import { AvailabilityBadge, DistanceBadge } from './Badges';
import { ContactButtons } from './ContactButtons';
import { Tractor, Tag, MapPin } from 'lucide-react';
import type { Language } from '@/types';

interface EquipmentCardProps {
  equipment: Equipment;
  language?: Language;
}

export function EquipmentCard({ equipment, language = 'mr' }: EquipmentCardProps) {
  const { t } = useTranslation();

  const name = tl(equipment.name, language);
  const supplier = equipment.supplierId;
  const imageUrl = equipment.images?.[0];

  const villageName = supplier?.village
    ? tl(supplier.village.villageName, language) || supplier.village.village
    : '';

  const talukaName = supplier?.taluka
    ? tl(supplier.taluka.talukaName, language) || supplier.taluka.taluka
    : '';

  const locationDisplay = [villageName, talukaName].filter(Boolean).join(', ');

  return (
    <div className="bg-white rounded-2xl border-2 border-gray-100/90 shadow-2xs hover:shadow-md hover:border-brand-300 transition-all duration-200 flex flex-col overflow-hidden">
      {/* Top Banner / Image Area */}
      <div className="relative">
        <Link to={`/equipment/${equipment._id}`} className="block overflow-hidden group">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={name}
              className="h-44 w-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="h-44 w-full bg-gradient-to-br from-brand-50 via-emerald-100/50 to-soil-50 flex flex-col items-center justify-center gap-2 group-hover:bg-brand-100/60 transition-colors">
              <div className="h-14 w-14 rounded-2xl bg-white/80 shadow-xs flex items-center justify-center text-brand-700">
                <Tractor size={32} />
              </div>
              <span className="text-xs font-semibold text-brand-900/70">
                {equipment.brand || t('app_name')}
              </span>
            </div>
          )}
        </Link>

        {/* Floating Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5 pointer-events-none">
          <AvailabilityBadge availability={equipment.availability} className="shadow-xs bg-white/95 backdrop-blur-xs" />
          {supplier?.distance != null && (
            <DistanceBadge metres={supplier.distance} className="shadow-xs bg-white/95 backdrop-blur-xs" />
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex flex-col flex-1 gap-2.5">
        {/* Title */}
        <Link
          to={`/equipment/${equipment._id}`}
          className="font-bold text-gray-900 text-base sm:text-lg hover:text-brand-700 leading-snug line-clamp-2"
        >
          {name}
        </Link>

        {/* Brand & Category row */}
        <div className="flex items-center gap-2 text-xs text-gray-500 font-medium">
          {equipment.brand && (
            <span className="bg-gray-100 text-gray-800 px-2 py-0.5 rounded-md font-semibold">
              {equipment.brand}
            </span>
          )}
          {equipment.categoryId && (
            <span className="flex items-center gap-1 text-gray-600">
              <Tag size={12} className="text-brand-600" />
              {tl(equipment.categoryId.name, language)}
            </span>
          )}
        </div>

        {/* Price Tag in Warm Earth Tone */}
        <div className="bg-soil-50/80 border border-soil-200/80 rounded-xl px-3 py-2 my-1 flex items-baseline justify-between">
          <span className="text-xs text-soil-800 font-medium">{t('equipment.estimated_rent')}</span>
          <span className="text-base sm:text-lg font-black text-soil-900 tracking-tight">
            {formatPrice(equipment)}
          </span>
        </div>

        {/* Supplier & Village Details */}
        {supplier && (
          <div className="text-xs text-gray-600 flex items-start gap-1.5 pt-0.5">
            <MapPin size={14} className="text-brand-600 shrink-0 mt-0.5" />
            <div className="truncate">
              <span className="font-semibold text-gray-800">{supplier.supplierName}</span>
              {locationDisplay && (
                <span className="text-gray-500 block truncate text-[11px]">
                  {locationDisplay}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Direct Action Contact Buttons (Large Touch Friendly) */}
        {supplier && (
          <div className="mt-auto pt-3 border-t border-gray-100">
            <ContactButtons
              phone={supplier.phone}
              whatsappNumber={supplier.whatsappNumber}
              supplierName={supplier.supplierName}
              equipmentName={name}
              supplierId={supplier._id}
              equipmentId={equipment._id}
              source="equipment_card"
              size="md"
            />
          </div>
        )}
      </div>
    </div>
  );
}
