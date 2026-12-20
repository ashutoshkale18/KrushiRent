import { Phone, MessageCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  buildPhoneUrl,
  buildWhatsAppUrl,
  buildEquipmentWhatsAppMessage,
  buildSupplierWhatsAppMessage,
  cn,
} from '@/lib/utils';
import { contactService } from '@/services/misc.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';

type ContactSource = 'equipment_detail' | 'equipment_card' | 'supplier_profile';

interface ContactButtonsProps {
  phone: string;
  whatsappNumber?: string;
  supplierName?: string;
  equipmentName?: string;
  /** IDs for analytics tracking */
  supplierId?: string;
  equipmentId?: string;
  /** Where the contact originated from */
  source?: ContactSource;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function ContactButtons({
  phone,
  whatsappNumber,
  supplierName: _supplierName,
  equipmentName,
  supplierId,
  equipmentId,
  source = 'equipment_card',
  className,
  size = 'md',
}: ContactButtonsProps) {
  const lang = useTranslatedLanguage();
  const waNumber = whatsappNumber || phone;

  // Use standardized multilingual messages
  const waMessage = equipmentName
    ? buildEquipmentWhatsAppMessage(equipmentName, lang)
    : buildSupplierWhatsAppMessage(lang);

  const logContact = (contactType: 'call' | 'whatsapp') => {
    if (supplierId) {
      contactService.logContact({
        supplierId,
        equipmentId: equipmentId || undefined,
        contactType,
        language: lang,
        source,
      });
    }
  };

  return (
    <div className={cn('flex gap-2', className)}>
      <CallButton
        phone={phone}
        size={size}
        className="flex-1"
        onClick={() => logContact('call')}
      />
      <WhatsAppButton
        phone={waNumber}
        message={waMessage}
        size={size}
        className="flex-1"
        onClick={() => logContact('whatsapp')}
      />
    </div>
  );
}

// --- Call Button ---
interface CallButtonProps {
  phone: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
}
export function CallButton({ phone, className, size = 'md', onClick }: CallButtonProps) {
  const { t } = useTranslation();
  const sizeClasses = { sm: 'text-xs px-3 py-1.5', md: 'text-sm px-4 py-2.5', lg: 'text-base px-5 py-3' };
  return (
    <a
      href={buildPhoneUrl(phone)}
      onClick={onClick}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium',
        'bg-brand-600 text-white hover:bg-brand-700 active:scale-95 transition-all',
        sizeClasses[size],
        className
      )}
    >
      <Phone size={size === 'sm' ? 13 : 15} />
      {t('supplier.call_now')}
    </a>
  );
}

// --- WhatsApp Button ---
interface WhatsAppButtonProps {
  phone: string;
  message?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
}
export function WhatsAppButton({ phone, message, className, size = 'md', onClick }: WhatsAppButtonProps) {
  const { t } = useTranslation();
  const sizeClasses = { sm: 'text-xs px-3 py-1.5', md: 'text-sm px-4 py-2.5', lg: 'text-base px-5 py-3' };
  return (
    <a
      href={buildWhatsAppUrl(phone, message)}
      onClick={onClick}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium',
        'bg-[#25d366] text-white hover:bg-[#1da851] active:scale-95 transition-all',
        sizeClasses[size],
        className
      )}
    >
      <MessageCircle size={size === 'sm' ? 13 : 15} />
      {t('supplier.whatsapp')}
    </a>
  );
}
