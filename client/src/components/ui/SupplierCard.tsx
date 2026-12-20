import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Supplier } from '@/types';
import { t as tl } from '@/lib/utils';
import { DistanceBadge, VerifiedBadge } from './Badges';
import { ContactButtons } from './ContactButtons';
import { User } from 'lucide-react';
import type { Language } from '@/types';

interface SupplierCardProps {
  supplier: Supplier;
  language?: Language;
  equipmentCount?: number;
}

export function SupplierCard({ supplier, language = 'mr', equipmentCount }: SupplierCardProps) {
  const { t } = useTranslation();

  const villageName = supplier.village
    ? tl(supplier.village.villageName, language) || supplier.village.village
    : null;

  return (
    <div className="card card-hover p-4 flex flex-col gap-3">
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className="h-14 w-14 rounded-full bg-gradient-to-br from-brand-100 to-brand-200 flex items-center justify-center shrink-0">
          <User size={28} className="text-brand-600" />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <Link
            to={`/supplier/${supplier._id}`}
            className="font-semibold text-gray-900 hover:text-brand-700 block truncate"
          >
            {supplier.supplierName}
          </Link>
          <p className="text-sm text-gray-500 truncate">{supplier.ownerName}</p>

          {/* Badges */}
          <div className="flex flex-wrap gap-1.5 mt-1.5">
            {supplier.verified && <VerifiedBadge />}
            {supplier.distance != null && <DistanceBadge metres={supplier.distance} />}
          </div>
        </div>
      </div>

      {/* Village + equipment count */}
      {(villageName || equipmentCount !== undefined) && (
        <div className="text-xs text-gray-500 flex items-center justify-between">
          {villageName && <span>📍 {villageName}</span>}
          {equipmentCount !== undefined && (
            <span className="font-medium text-brand-700">
              {t('supplier.equipment_count', { count: equipmentCount })}
            </span>
          )}
        </div>
      )}

      {/* Contact buttons */}
      <ContactButtons
        phone={supplier.phone}
        whatsappNumber={supplier.whatsappNumber}
        supplierName={supplier.supplierName}
        size="sm"
      />
    </div>
  );
}
