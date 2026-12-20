import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Calendar,
  IndianRupee,
  Phone,
  User,
  Clock,
  Sparkles,
  MapPin,
  AlertTriangle,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { transactionService } from '@/services/transaction.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { t as tl } from '@/lib/utils';
import type { Equipment } from '@/types';
import toast from 'react-hot-toast';

interface RentalDealModalProps {
  equipment: Equipment;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function RentalDealModal({
  equipment,
  isOpen,
  onClose,
  onSuccess,
}: RentalDealModalProps) {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const savedPhone = localStorage.getItem('kr_farmer_phone') || '';
  const savedName = localStorage.getItem('kr_farmer_name') || '';

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const afterTomorrow = new Date();
  afterTomorrow.setDate(afterTomorrow.getDate() + 2);

  // Form State
  const [farmerName, setFarmerName] = useState(savedName);
  const [farmerPhone, setFarmerPhone] = useState(savedPhone);
  const [startDate, setStartDate] = useState(tomorrow.toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(afterTomorrow.toISOString().split('T')[0]);
  const [quantity, setQuantity] = useState<number>(1);
  const [unit, setUnit] = useState<'hour' | 'acre' | 'day' | 'trip'>('day');

  // Agreed Price
  const baseRate = equipment.estimatedPrice?.min || 1000;
  const [agreedPrice, setAgreedPrice] = useState<number>(baseRate);

  // Location & Notes
  const [workLocation, setWorkLocation] = useState('');
  const [farmerNotes, setFarmerNotes] = useState('');

  // Post-submission "Waiting for Supplier" view state
  const [isSubmittedWaiting, setIsSubmittedWaiting] = useState(false);
  const [createdTxNumber, setCreatedTxNumber] = useState<string>('');

  const supplier = equipment.supplierId;
  const equipName = tl(equipment.name, lang) || equipment.name?.en || equipment.name?.mr;

  // Compute estimated total based on quantity and agreed price
  const estimatedTotal = Math.max(1, quantity) * Math.max(0, agreedPrice);

  const createTransactionMutation = useMutation({
    mutationFn: async () => {
      if (!farmerName.trim()) {
        throw new Error(t('deals.your_name'));
      }
      if (!/^[6-9]\d{9}$/.test(farmerPhone.trim())) {
        throw new Error(t('forms.invalid_phone', { defaultValue: 'Please enter a valid 10-digit mobile number' }));
      }
      if (!startDate || !endDate) {
        throw new Error('Please select rental dates');
      }
      if (new Date(startDate) > new Date(endDate)) {
        throw new Error('Start date must be before or equal to end date');
      }

      const payload: any = {
        equipmentId: equipment._id,
        farmerName: farmerName.trim(),
        farmerPhone: farmerPhone.trim(),
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        quantity: Math.max(1, quantity),
        rateType: `per_${unit}`,
        agreedRate: Number(agreedPrice),
        estimatedTotal,
        farmerNotes: farmerNotes.trim() || undefined,
        location: workLocation.trim()
          ? {
              villageName: workLocation.trim(),
              district: 'Satara',
              state: 'Maharashtra',
            }
          : undefined,
      };

      if (unit === 'hour') {
        payload.durationHours = quantity;
      } else if (unit === 'acre') {
        payload.durationAcres = quantity;
      }

      return transactionService.create(payload);
    },
    onSuccess: (tx) => {
      localStorage.setItem('kr_farmer_phone', farmerPhone.trim());
      localStorage.setItem('kr_farmer_name', farmerName.trim());
      setCreatedTxNumber(tx.transactionNumber || '');
      setIsSubmittedWaiting(true);
      queryClient.invalidateQueries({ queryKey: ['farmer', 'transactions'] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      if (onSuccess) onSuccess();
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to submit rental request');
    },
  });

  const handleClose = () => {
    setIsSubmittedWaiting(false);
    onClose();
  };

  const handleGoToMyTransactions = () => {
    setIsSubmittedWaiting(false);
    onClose();
    navigate('/my-transactions');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-brand-950 text-white p-4 sm:p-5 flex items-start justify-between shrink-0">
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider bg-brand-800/80 text-brand-200 px-2.5 py-0.5 rounded-md">
              {t('deals.request_deal_short', { defaultValue: 'Rental Deal Request' })}
            </span>
            <h2 className="text-lg sm:text-xl font-bold font-display leading-tight line-clamp-1">
              {equipName}
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="p-1 text-gray-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto p-4 sm:p-6 space-y-5 flex-1 text-xs">
          {/* =================================================================
              VIEW 1: WAITING FOR SUPPLIER SCREEN (AFTER SUBMISSION)
              Never shows confirmed until supplier explicitly confirms
              ================================================================= */}
          {isSubmittedWaiting ? (
            <div className="space-y-5 text-center py-4">
              {/* Prominent "Waiting for Supplier" Badge */}
              <div className="mx-auto h-16 w-16 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center shadow-xs">
                <Clock size={32} className="animate-pulse" />
              </div>

              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 font-black text-xs">
                  <Clock size={13} />
                  <span>{t('deals.waiting_for_supplier', { defaultValue: 'Waiting for Supplier' })}</span>
                </div>
                {createdTxNumber && (
                  <p className="font-mono font-bold text-xs text-emerald-800">
                    #{createdTxNumber}
                  </p>
                )}
                <h3 className="text-lg font-black text-gray-900 font-display">
                  {t('deals.waiting_for_supplier_desc', {
                    defaultValue: 'Your rental deal request has been submitted to the supplier.',
                  })}
                </h3>
              </div>

              {/* Strict Non-Confirmed Warning */}
              <div className="bg-amber-50/90 border-2 border-amber-300/80 rounded-2xl p-4 text-left space-y-1.5 text-xs text-amber-950">
                <div className="flex items-center gap-1.5 font-black text-amber-900">
                  <AlertTriangle size={16} className="text-amber-600 shrink-0" />
                  <span>{t('deals.waiting_for_supplier', { defaultValue: 'Waiting for Supplier Confirmation' })}</span>
                </div>
                <p className="leading-relaxed font-medium text-amber-900">
                  {t('deals.never_confirmed_notice', {
                    defaultValue: 'Important: This booking is currently PENDING and is NOT confirmed until the supplier explicitly accepts it.',
                  })}
                </p>
              </div>

              {/* Machinery & Supplier Snapshot Summary */}
              <div className="bg-gray-50 border border-gray-200 rounded-2xl p-3.5 text-left text-xs space-y-2 text-gray-700">
                <div className="flex justify-between border-b border-gray-200/80 pb-2">
                  <span className="text-gray-500 font-medium">{t('deals.equipment_label')}:</span>
                  <span className="font-bold text-gray-900">{equipName}</span>
                </div>
                <div className="flex justify-between border-b border-gray-200/80 pb-2">
                  <span className="text-gray-500 font-medium">{t('deals.supplier_label')}:</span>
                  <span className="font-bold text-gray-900">{supplier?.supplierName || 'Supplier'}</span>
                </div>
                <div className="flex justify-between border-b border-gray-200/80 pb-2">
                  <span className="text-gray-500 font-medium">{t('deals.start_date')}:</span>
                  <span className="font-bold text-gray-900">{startDate} → {endDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">{t('deals.agreed_price')}:</span>
                  <span className="font-black text-emerald-800">₹{agreedPrice} / {t(`deals.units.${unit}`, { defaultValue: unit })}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2 pt-2">
                <button
                  onClick={handleGoToMyTransactions}
                  className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-black text-sm shadow-md transition-all cursor-pointer"
                >
                  <span>{t('deals.view_my_transactions', { defaultValue: 'Go to My Transactions' })}</span>
                  <ArrowRight size={16} />
                </button>
                <button
                  onClick={handleClose}
                  className="w-full py-2.5 px-4 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-bold transition-colors cursor-pointer"
                >
                  {t('common.close', { defaultValue: 'Close' })}
                </button>
              </div>
            </div>
          ) : (
            /* =================================================================
               VIEW 2: DEAL REQUEST FORM
               ================================================================= */
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createTransactionMutation.mutate();
              }}
              className="space-y-4"
            >
              {/* Flow Helper: CALL/WHATSAPP -> NEGOTIATE -> REQUEST */}
              <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-3 flex items-start gap-2.5">
                <Sparkles size={16} className="text-emerald-700 shrink-0 mt-0.5" />
                <div className="text-[11px] leading-relaxed text-emerald-950 font-medium space-y-0.5">
                  <p className="font-extrabold text-emerald-900">
                    {t('deals.negotiate_first_tip', {
                      defaultValue: 'Call / WhatsApp owner first to agree on rates and availability',
                    })}
                  </p>
                  <p className="text-emerald-800/90">
                    {t('deals.request_deal_subtitle', {
                      defaultValue: 'Once agreed, submit this booking request to lock in the schedule.',
                    })}
                  </p>
                </div>
              </div>

              {/* Equipment & Supplier Banner */}
              <div className="bg-gray-50 p-3 rounded-2xl border border-gray-200/80 flex items-center justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <span className="text-[10px] uppercase tracking-wider text-gray-400 font-bold block">
                    {t('deals.supplier_label', { defaultValue: 'Supplier / Owner' })}
                  </span>
                  <p className="font-extrabold text-gray-900 text-xs truncate">
                    {supplier?.supplierName}
                  </p>
                  <p className="text-[11px] text-gray-500">
                    {supplier?.ownerName} · {supplier?.phone}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] text-gray-400 font-medium block">
                    Base Rate
                  </span>
                  <span className="font-bold text-gray-800 text-xs">
                    ₹{baseRate}
                  </span>
                </div>
              </div>

              {/* Rental Dates: Start Date & End Date */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-gray-700 flex items-center gap-1">
                    <Calendar size={13} className="text-brand-600" />
                    {t('deals.start_date', { defaultValue: 'Start Date' })}
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-brand-500 font-medium text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-700 flex items-center gap-1">
                    <Calendar size={13} className="text-brand-600" />
                    {t('deals.end_date', { defaultValue: 'End Date' })}
                  </label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-brand-500 font-medium text-xs"
                  />
                </div>
              </div>

              {/* Quantity & Unit: hour, acre, day, trip */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-gray-700 flex items-center gap-1">
                    <Layers size={13} className="text-brand-600" />
                    {t('deals.quantity', { defaultValue: 'Quantity' })}
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                    className="w-full p-2.5 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-brand-500 font-bold text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-700">
                    {t('deals.unit', { defaultValue: 'Rental Unit' })}
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-gray-200 bg-white focus:outline-hidden focus:ring-2 focus:ring-brand-500 font-bold text-xs cursor-pointer"
                  >
                    <option value="hour">{t('deals.units.hour', { defaultValue: 'Per Hour' })}</option>
                    <option value="acre">{t('deals.units.acre', { defaultValue: 'Per Acre' })}</option>
                    <option value="day">{t('deals.units.day', { defaultValue: 'Per Day' })}</option>
                    <option value="trip">{t('deals.units.trip', { defaultValue: 'Per Trip' })}</option>
                  </select>
                </div>
              </div>

              {/* Agreed Price (per unit) & Estimated Total */}
              <div className="space-y-2">
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <label className="font-bold text-gray-700 flex items-center gap-1">
                      <IndianRupee size={13} className="text-emerald-600" />
                      {t('deals.agreed_price', { defaultValue: 'Agreed Price (₹)' })}
                    </label>
                    <span className="text-[10px] text-gray-500">
                      {t('deals.agreed_price_help', { defaultValue: 'Negotiated rate' })}
                    </span>
                  </div>
                  <input
                    type="number"
                    min="0"
                    required
                    value={agreedPrice}
                    onChange={(e) => setAgreedPrice(Math.max(0, Number(e.target.value)))}
                    className="w-full p-2.5 rounded-xl border border-gray-200 font-bold font-mono text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                {/* Estimated Total Display */}
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 flex items-center justify-between">
                  <span className="font-semibold text-emerald-900 text-xs">
                    {t('deals.estimated_total', { defaultValue: 'Estimated Total Amount' })}:
                  </span>
                  <span className="font-black text-emerald-950 text-sm font-mono">
                    ₹{estimatedTotal.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Location: Work / Delivery Place */}
              <div className="space-y-1">
                <label className="font-bold text-gray-700 flex items-center gap-1">
                  <MapPin size={13} className="text-brand-600" />
                  {t('deals.location_label', { defaultValue: 'Work / Delivery Location' })}
                </label>
                <input
                  type="text"
                  value={workLocation}
                  onChange={(e) => setWorkLocation(e.target.value)}
                  placeholder={t('deals.location_placeholder', { defaultValue: 'Village, Taluka, or field landmark in Satara...' })}
                  className="w-full p-2.5 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-brand-500 text-xs"
                />
              </div>

              {/* Optional Message */}
              <div className="space-y-1">
                <label className="font-bold text-gray-700">
                  {t('deals.optional_message', { defaultValue: 'Message / Instructions (Optional)' })}
                </label>
                <textarea
                  value={farmerNotes}
                  onChange={(e) => setFarmerNotes(e.target.value)}
                  rows={2}
                  placeholder={t('deals.optional_message_placeholder', { defaultValue: 'e.g. 5 acres sugarcane field ploughing, needed by 8:00 AM...' })}
                  className="w-full p-2.5 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-brand-500 resize-none text-xs"
                />
              </div>

              {/* Farmer Contact: Name & Phone */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100">
                <div className="space-y-1">
                  <label className="font-bold text-gray-700 flex items-center gap-1">
                    <User size={13} className="text-brand-600" />
                    {t('deals.your_name', { defaultValue: 'Farmer Name' })}
                  </label>
                  <input
                    type="text"
                    required
                    value={farmerName}
                    onChange={(e) => setFarmerName(e.target.value)}
                    placeholder="उदा. रमेश पाटील"
                    className="w-full p-2 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-brand-500 text-xs font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-700 flex items-center gap-1">
                    <Phone size={13} className="text-brand-600" />
                    {t('deals.your_phone', { defaultValue: 'Mobile Number' })}
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={farmerPhone}
                    onChange={(e) => setFarmerPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="98XXXXXXXX"
                    className="w-full p-2 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-brand-500 font-mono text-xs font-bold"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={createTransactionMutation.isPending}
                className="w-full py-3.5 px-5 rounded-2xl bg-brand-600 hover:bg-brand-700 active:scale-98 text-white font-black text-sm shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 mt-2"
              >
                {createTransactionMutation.isPending ? (
                  <span>{t('deals.submitting', { defaultValue: 'Submitting Request...' })}</span>
                ) : (
                  <>
                    <Calendar size={17} />
                    <span>{t('deals.submit_deal', { defaultValue: 'Submit Deal Request' })}</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
