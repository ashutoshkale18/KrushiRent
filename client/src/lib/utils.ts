import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Language, MultilingualText, OptionalMultilingualText } from '../types';
import i18n from '../i18n';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Get the correct language string from a multilingual object.
 * Falls back to Marathi, then English if the requested language is missing.
 */
export function t(
  text: MultilingualText | OptionalMultilingualText | undefined,
  lang: Language = 'mr'
): string {
  if (!text) return '';
  return (text as Record<string, string>)[lang] || text.mr || text.en || '';
}

/**
 * Format a distance (metres) into a readable string with i18n unit.
 */
export function formatDistance(metres: number): string {
  const kmUnit = i18n.t('common.km');
  const mUnit = i18n.t('common.m');

  if (metres < 1000) return `${Math.round(metres)} ${mUnit}`;
  return `${(metres / 1000).toFixed(1)} ${kmUnit}`;
}

/**
 * Format a price range from an equipment document with multilingual suffixes.
 */
export function formatPrice(equipment: {
  pricingType: string;
  estimatedPrice?: { min?: number; max?: number; currency: string };
}): string {
  const { pricingType, estimatedPrice } = equipment;

  if (pricingType === 'negotiable') return i18n.t('equipment.negotiable');
  if (pricingType === 'contact') return i18n.t('equipment.contact');

  const suffixMap: Record<string, string> = {
    per_hour: ` ${i18n.t('equipment.per_hour')}`,
    per_acre: ` ${i18n.t('equipment.per_acre')}`,
    per_day: ` ${i18n.t('equipment.per_day')}`,
    per_trip: ` ${i18n.t('equipment.per_trip')}`,
  };

  const suffix = suffixMap[pricingType] || '';

  if (!estimatedPrice) return i18n.t(`equipment.${pricingType}`, { defaultValue: pricingType });

  const { min, max, currency } = estimatedPrice;
  const sym = currency === 'INR' ? '₹' : `${currency} `;

  if (min && max && min !== max) return `${sym}${min}–${max}${suffix}`;
  if (min) return `${sym}${min}${suffix}`;
  if (max) return `${sym}${max}${suffix}`;

  return i18n.t(`equipment.${pricingType}`, { defaultValue: pricingType });
}

/**
 * Build pre-filled multilingual WhatsApp message for specific equipment inquiry.
 * Marathi: "नमस्कार, मला [Equipment Name] भाड्याने हवे आहे. कृपया उपलब्धता आणि किंमत कळवा."
 * English: "Hello, I need [Equipment Name] on rent. Please let me know the availability and rental price."
 * Hindi: "नमस्ते, मुझे [Equipment Name] किराए पर चाहिए। कृपया उपलब्धता और किराये की कीमत बताएं।"
 */
export function buildEquipmentWhatsAppMessage(equipmentName: string, lang: Language = 'mr'): string {
  const name = equipmentName || (lang === 'mr' ? 'शेती यंत्र' : lang === 'hi' ? 'कृषि उपकरण' : 'equipment');
  switch (lang) {
    case 'hi':
      return `नमस्ते, मुझे ${name} किराए पर चाहिए। कृपया उपलब्धता और किराये की कीमत बताएं।`;
    case 'en':
      return `Hello, I need ${name} on rent. Please let me know the availability and rental price.`;
    case 'mr':
    default:
      return `नमस्कार, मला ${name} भाड्याने हवे आहे. कृपया उपलब्धता आणि किंमत कळवा.`;
  }
}

/**
 * Build pre-filled multilingual WhatsApp message for general supplier inquiry.
 */
export function buildSupplierWhatsAppMessage(lang: Language = 'mr'): string {
  switch (lang) {
    case 'hi':
      return 'नमस्ते, मुझे कृषि उपकरण किराए पर चाहिए। कृपया उपलब्ध उपकरणों की जानकारी और किराया बताएं।';
    case 'en':
      return 'Hello, I need agricultural equipment on rent. Please share available machinery and rental rates.';
    case 'mr':
    default:
      return 'नमस्कार, मला शेती यंत्रे भाड्याने हवी आहेत. कृपया उपलब्ध यंत्रांची माहिती आणि दर कळवा.';
  }
}

/**
 * Build a WhatsApp deep link with a pre-filled message using the supplier's WhatsApp number.
 */
export function buildWhatsAppUrl(phone: string, message?: string): string {
  if (!phone) return '#';
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    digits = `91${digits}`;
  } else if (digits.startsWith('0') && digits.length === 11) {
    digits = `91${digits.slice(1)}`;
  }
  const encoded = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${digits}${encoded}`;
}

/**
 * Build a tel: link from a phone number for direct one-click calling.
 */
export function buildPhoneUrl(phone: string): string {
  if (!phone) return '#';
  let digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    digits = `+91${digits}`;
  } else if (!digits.startsWith('+')) {
    digits = `+${digits}`;
  }
  return `tel:${digits}`;
}

/**
 * Format a date into a localized readable date string (e.g. 15 Sep 2026).
 */
export function formatDate(dateString?: string | Date): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
