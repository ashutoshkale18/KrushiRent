import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Handshake,
  Phone,
  MessageCircle,
  Calendar,
  Search,
  CheckCircle2,
  Tractor,
  ArrowLeft,
  Ban,
  Clock,
  MapPin,
  Lock,
  AlertCircle,
  X,
  Layers,
} from 'lucide-react';
import { transactionService } from '@/services/transaction.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { Skeleton } from '@/components/ui/Skeleton';
import { t as tl, buildPhoneUrl, buildWhatsAppUrl, formatDate } from '@/lib/utils';
import type { Transaction } from '@/types';
import toast from 'react-hot-toast';

export function FarmerTransactionsPage() {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();
  const queryClient = useQueryClient();

  const savedPhone = localStorage.getItem('kr_farmer_phone') || '';
  const [phone, setPhone] = useState(savedPhone);
  const [submittedPhone, setSubmittedPhone] = useState(savedPhone);
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'confirmed' | 'upcoming' | 'completed' | 'cancelled'>('all');

  // Cancel Modal state
  const [cancelModalTx, setCancelModalTx] = useState<Transaction | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  // Confirm Completion Modal state
  const [confirmCompModalTx, setConfirmCompModalTx] = useState<Transaction | null>(null);

  // Query transactions for the farmer
  const { data, isLoading } = useQuery({
    queryKey: ['farmer', 'transactions', submittedPhone],
    queryFn: () => transactionService.getMyTransactions({ phone: submittedPhone, limit: 50 }),
    enabled: Boolean(submittedPhone && /^[6-9]\d{9}$/.test(submittedPhone)),
  });

  // Cancel Mutation (allowed only for valid pending statuses)
  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      transactionService.cancel(id, reason, submittedPhone),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['farmer', 'transactions'] });
      setCancelModalTx(null);
      setCancelReason('');
      toast.success(t('deals.cancel_confirm_title', { defaultValue: 'Rental request cancelled' }));
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to cancel request');
    },
  });

  // Confirm Completion Mutation
  const confirmCompMutation = useMutation({
    mutationFn: ({ id }: { id: string }) =>
      transactionService.confirmCompletion(id, 'Farmer confirmed satisfactory job completion'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['farmer', 'transactions'] });
      setConfirmCompModalTx(null);
      toast.success(t('deals.confirm_completion_success', { defaultValue: 'Completion confirmed! Thank you.' }));
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to confirm completion');
    },
  });

  const handlePhoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      toast.error(t('forms.invalid_phone', { defaultValue: 'Please enter a valid 10-digit mobile number' }));
      return;
    }
    localStorage.setItem('kr_farmer_phone', phone.trim());
    setSubmittedPhone(phone.trim());
  };

  const rawTransactions: Transaction[] = data?.transactions || [];

  // Filter transactions by selected tab
  const now = new Date();
  const filteredTransactions = rawTransactions.filter((tx) => {
    const isPending =
      tx.status === 'REQUESTED' ||
      tx.status === 'NEGOTIATING' ||
      tx.status === 'AGREED' ||
      tx.status === 'PENDING_CONFIRMATION';

    const isConfirmed = tx.status === 'CONFIRMED';
    const isUpcoming = isConfirmed && new Date(tx.rentalDetails.startDate) > now;
    const isCompleted = tx.status === 'COMPLETED';
    const isCancelled = tx.status === 'CANCELLED' || tx.status === 'REJECTED';

    if (activeTab === 'pending') return isPending;
    if (activeTab === 'confirmed') return isConfirmed;
    if (activeTab === 'upcoming') return isUpcoming;
    if (activeTab === 'completed') return isCompleted;
    if (activeTab === 'cancelled') return isCancelled;
    return true;
  });

  // Helper to render simple farmer-friendly status badge
  const renderFarmerStatusBadge = (tx: Transaction) => {
    const isPending =
      tx.status === 'REQUESTED' ||
      tx.status === 'NEGOTIATING' ||
      tx.status === 'AGREED' ||
      tx.status === 'PENDING_CONFIRMATION';

    const isUpcoming =
      tx.status === 'CONFIRMED' && new Date(tx.rentalDetails.startDate) > now;

    if (isPending) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-50 text-amber-900 border border-amber-300">
          <Clock size={13} className="text-amber-600 animate-pulse" />
          <span>{t('deals.status_display.waiting_supplier', { defaultValue: 'Waiting for Supplier' })}</span>
        </span>
      );
    }

    if (isUpcoming) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-purple-50 text-purple-900 border border-purple-200">
          <Calendar size={13} className="text-purple-600" />
          <span>{t('deals.status_display.upcoming', { defaultValue: 'Upcoming Booking' })}</span>
        </span>
      );
    }

    if (tx.status === 'CONFIRMED') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-blue-50 text-blue-900 border border-blue-200">
          <CheckCircle2 size={13} className="text-blue-600" />
          <span>{t('deals.status_display.confirmed', { defaultValue: 'Confirmed by Supplier' })}</span>
        </span>
      );
    }

    if (tx.status === 'COMPLETED') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-50 text-emerald-900 border border-emerald-200">
          <CheckCircle2 size={13} className="text-emerald-600" />
          <span>{t('deals.status_display.completed', { defaultValue: 'Completed' })}</span>
        </span>
      );
    }

    if (tx.status === 'REJECTED') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-red-50 text-red-900 border border-red-200">
          <Ban size={13} className="text-red-600" />
          <span>{t('deals.status_display.rejected', { defaultValue: 'Declined by Supplier' })}</span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-gray-100 text-gray-700 border border-gray-200">
        <Ban size={13} className="text-gray-500" />
        <span>{t('deals.status_display.cancelled', { defaultValue: 'Cancelled' })}</span>
      </span>
    );
  };

  // Determine if cancellation is allowed for a transaction
  const canCancel = (tx: Transaction) => {
    return (
      tx.status === 'REQUESTED' ||
      tx.status === 'NEGOTIATING' ||
      tx.status === 'AGREED' ||
      tx.status === 'PENDING_CONFIRMATION'
    );
  };

  return (
    <div className="py-6 sm:py-8 px-4 bg-gray-50/60 min-h-screen">
      <div className="page-container max-w-4xl space-y-6">
        {/* Back Link */}
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft size={16} />
          <span>{t('common.back', { defaultValue: 'Back to Home' })}</span>
        </Link>

        {/* Page Header */}
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 font-display">
            {t('deals.my_transactions_title', { defaultValue: 'My Farm Machinery Rentals' })}
          </h1>
          <p className="text-xs sm:text-sm text-gray-600">
            {t('deals.my_transactions_subtitle', {
              defaultValue: 'Track your pending requests, confirmed machinery schedules, and past rentals in Satara',
            })}
          </p>
        </div>

        {/* Phone Lookup Bar */}
        <div className="card p-4 sm:p-5 bg-white rounded-2xl border border-gray-200/90 shadow-xs space-y-3">
          <form onSubmit={handlePhoneSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Phone
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="tel"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder={t('deals.search_phone_placeholder', { defaultValue: 'Enter 10-digit mobile number to view rentals...' })}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-brand-500 text-xs sm:text-sm font-bold font-mono min-h-[44px]"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 active:scale-95 text-white text-xs sm:text-sm font-black transition-all cursor-pointer flex items-center justify-center gap-2 min-h-[44px]"
            >
              <Search size={16} />
              <span>{t('common.search', { defaultValue: 'Look Up' })}</span>
            </button>
          </form>
          {submittedPhone && (
            <p className="text-[11px] text-gray-500">
              {t('deals.showing_results_for', { defaultValue: 'Showing rental bookings for mobile:' })}{' '}
              <strong className="font-mono text-gray-800">{submittedPhone}</strong>
            </p>
          )}
        </div>

        {/* Filter Tabs */}
        {submittedPhone && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {[
              { key: 'all', label: t('deals.tabs.all', { defaultValue: 'All' }) },
              { key: 'pending', label: t('deals.tabs.pending', { defaultValue: 'Waiting for Supplier' }) },
              { key: 'confirmed', label: t('deals.tabs.confirmed', { defaultValue: 'Confirmed' }) },
              { key: 'upcoming', label: t('deals.tabs.upcoming', { defaultValue: 'Upcoming' }) },
              { key: 'completed', label: t('deals.tabs.completed', { defaultValue: 'Completed' }) },
              { key: 'cancelled', label: t('deals.tabs.cancelled', { defaultValue: 'Cancelled' }) },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 min-h-[42px] cursor-pointer ${
                  activeTab === tab.key
                    ? 'bg-brand-600 text-white shadow-xs'
                    : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* Transactions Content */}
        {!submittedPhone ? (
          <div className="card p-12 text-center bg-white rounded-3xl border border-dashed border-gray-200 space-y-3">
            <Tractor size={48} className="mx-auto text-gray-300" />
            <h3 className="text-base font-bold text-gray-700 font-display">
              {t('deals.enter_phone_prompt', { defaultValue: 'Please enter your 10-digit phone number above to look up your rentals.' })}
            </h3>
          </div>
        ) : isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-44 w-full rounded-2xl" />
            ))}
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="card p-12 text-center bg-white rounded-3xl border border-dashed border-gray-200 space-y-3">
            <Handshake size={48} className="mx-auto text-gray-300" />
            <h3 className="text-base font-bold text-gray-800 font-display">
              {t('deals.no_transactions', { defaultValue: 'No rental transactions found' })}
            </h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              {t('deals.no_transactions_sub', {
                defaultValue: 'When you request farm machinery from Satara suppliers, your bookings will appear here.',
              })}
            </p>
            <Link
              to="/search"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 text-white text-xs font-black hover:bg-brand-700 transition-colors mt-2"
            >
              <span>{t('deals.explore_equipment', { defaultValue: 'Explore Farm Machinery' })}</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredTransactions.map((tx: Transaction) => {
              const equip = tx.equipmentSnapshot;
              const supplier = tx.supplierSnapshot;
              const rental = tx.rentalDetails;
              const equipName = equip
                ? tl(equip.name, lang) || equip.name?.en || equip.name?.mr
                : 'Agricultural Machinery';
              const amount = rental.finalTotal || rental.estimatedTotal || rental.agreedRate || 0;
              const phoneUrl = buildPhoneUrl(supplier.phone);
              const waUrl = buildWhatsAppUrl(
                supplier.whatsappNumber || supplier.phone,
                `Namaskar ${supplier.supplierName}, regarding my KrushiRent booking (${tx.transactionNumber || ''})...`
              );

              const isCompleted = tx.status === 'COMPLETED';

              return (
                <div
                  key={tx._id}
                  className="card p-4 sm:p-5 bg-white border border-gray-200 rounded-2xl shadow-xs space-y-4 transition-all hover:border-gray-300"
                >
                  {/* Top Bar: Transaction Number, Farmer-Friendly Status, Created Date */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-100">
                        {tx.transactionNumber || `#${tx._id.slice(-6).toUpperCase()}`}
                      </span>
                      {renderFarmerStatusBadge(tx)}
                    </div>
                    <span className="text-[11px] text-gray-400 font-medium">
                      {formatDate(tx.createdAt)}
                    </span>
                  </div>

                  {/* Details Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    {/* Equipment Card */}
                    <div className="space-y-1 bg-gray-50/70 p-3 rounded-xl border border-gray-100">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                        {t('deals.equipment_label', { defaultValue: 'Equipment' })}
                      </span>
                      <p className="font-extrabold text-gray-900 text-sm leading-snug">
                        {equipName}
                      </p>
                      {equip?.brand && (
                        <p className="text-gray-600 font-medium">
                          {equip.brand} {equip.equipmentModel || ''}
                        </p>
                      )}
                      {equip?.images && equip.images.length > 0 && (
                        <div className="mt-2 h-14 w-20 rounded-lg overflow-hidden border border-gray-200">
                          <img
                            src={equip.images[0]}
                            alt={equipName}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        </div>
                      )}
                    </div>

                    {/* Supplier Info with Direct Contact */}
                    <div className="space-y-1.5 bg-gray-50/70 p-3 rounded-xl border border-gray-100">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                        {t('deals.supplier_label', { defaultValue: 'Supplier / Owner' })}
                      </span>
                      <p className="font-extrabold text-gray-900 text-sm truncate">
                        {supplier.supplierName}
                      </p>
                      {supplier.ownerName && (
                        <p className="text-gray-600 text-[11px]">
                          {supplier.ownerName}
                        </p>
                      )}
                      <p className="text-gray-500 text-[11px] flex items-center gap-1">
                        <MapPin size={11} className="text-gray-400" />
                        {[supplier.village, supplier.taluka, supplier.district || 'Satara']
                          .filter(Boolean)
                          .join(', ')}
                      </p>

                      {/* Contact CTAs */}
                      <div className="flex items-center gap-1.5 pt-1">
                        <a
                          href={phoneUrl}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 text-[11px] font-bold transition-colors min-h-[32px]"
                        >
                          <Phone size={12} className="text-brand-600" />
                          <span>Call</span>
                        </a>
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold border border-emerald-200 transition-colors min-h-[32px]"
                        >
                          <MessageCircle size={12} className="text-emerald-600" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </div>

                    {/* Dates & Financials */}
                    <div className="space-y-1.5 bg-gray-50/70 p-3 rounded-xl border border-gray-100">
                      <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                        {t('deals.rental_dates', { defaultValue: 'Rental Dates & Pricing' })}
                      </span>
                      <p className="font-bold text-gray-900 flex items-center gap-1.5">
                        <Calendar size={13} className="text-brand-600" />
                        {formatDate(rental.startDate)}
                        {rental.endDate && ` → ${formatDate(rental.endDate)}`}
                      </p>
                      <p className="font-bold text-emerald-800 text-sm">
                        ₹{amount.toLocaleString('en-IN')}{' '}
                        <span className="text-[10px] text-gray-500 font-normal">
                          (Rate: ₹{rental.agreedRate} / {(rental.rateType || 'day').replace('per_', '')})
                        </span>
                      </p>
                      {rental.quantity > 1 && (
                        <p className="text-gray-500 text-[11px] flex items-center gap-1">
                          <Layers size={11} className="text-gray-400" />
                          {t('deals.qty_label', { defaultValue: 'Qty:' })} {rental.quantity}
                        </p>
                      )}
                      {(tx.location?.villageName || tx.farmerSnapshot.village) && (
                        <p className="text-gray-500 text-[11px] flex items-center gap-1">
                          <MapPin size={11} className="text-gray-400" />
                          {t('deals.work_at_label', { defaultValue: 'Work at:' })} {tx.location?.villageName || tx.farmerSnapshot.village}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Notes if provided */}
                  {rental.farmerNotes && (
                    <div className="text-[11px] text-gray-500 italic bg-gray-50/50 p-2.5 rounded-xl border border-gray-100">
                      {t('deals.note_label', { defaultValue: 'Note:' })} &ldquo;{rental.farmerNotes}&rdquo;
                    </div>
                  )}

                  {/* Action Bar & Rules */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
                    <div>
                      {/* Completed transactions cannot be edited notice */}
                      {isCompleted && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-gray-500 bg-gray-50 px-2.5 py-1 rounded-lg border border-gray-200">
                          <Lock size={12} className="text-gray-400" />
                          {t('deals.completed_immutable_notice', {
                            defaultValue: 'Completed transactions cannot be edited',
                          })}
                        </span>
                      )}

                      {/* Waiting for Supplier explanation for pending items */}
                      {canCancel(tx) && (
                        <span className="text-[11px] font-medium text-amber-800 flex items-center gap-1">
                          <Clock size={12} className="text-amber-600" />
                          {t('deals.waiting_for_supplier', { defaultValue: 'Waiting for Supplier Confirmation' })}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Farmer can cancel ONLY when valid */}
                      {canCancel(tx) && (
                        <button
                          onClick={() => setCancelModalTx(tx)}
                          className="px-3.5 py-1.5 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold transition-colors cursor-pointer min-h-[38px]"
                        >
                          {t('deals.cancel_booking', { defaultValue: 'Cancel Booking' })}
                        </button>
                      )}

                      {/* Farmer can confirm completion when confirmed */}
                      {tx.status === 'CONFIRMED' && !tx.confirmationStatus.farmerConfirmed && (
                        <button
                          onClick={() => setConfirmCompModalTx(tx)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs transition-all cursor-pointer min-h-[38px] active:scale-95"
                        >
                          <CheckCircle2 size={14} />
                          <span>{t('deals.confirm_completion_btn', { defaultValue: 'Confirm Work Completed' })}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Cancellation Modal */}
        {cancelModalTx && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="font-extrabold text-base text-gray-900 flex items-center gap-2">
                  <AlertCircle size={18} className="text-red-600" />
                  {t('deals.cancel_confirm_title', { defaultValue: 'Cancel Rental Request?' })}
                </h3>
                <button
                  onClick={() => setCancelModalTx(null)}
                  className="text-gray-400 hover:text-gray-600 p-1"
                >
                  <X size={18} />
                </button>
              </div>

              <p className="text-xs text-gray-600 leading-relaxed">
                {t('deals.cancel_confirm_msg', {
                  defaultValue: 'Are you sure you want to cancel this booking request? The supplier will be notified.',
                })}
              </p>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Reason for Cancellation</label>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  rows={3}
                  placeholder={t('deals.cancel_reason_placeholder', { defaultValue: 'e.g. Weather delay, work postponed...' })}
                  className="w-full text-xs p-3 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-red-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  onClick={() => setCancelModalTx(null)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 min-h-[40px] cursor-pointer"
                >
                  {t('common.cancel', { defaultValue: 'Keep Booking' })}
                </button>
                <button
                  onClick={() =>
                    cancelMutation.mutate({
                      id: cancelModalTx._id,
                      reason: cancelReason,
                    })
                  }
                  disabled={cancelMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black min-h-[40px] cursor-pointer"
                >
                  {cancelMutation.isPending ? 'Cancelling...' : t('deals.confirm_cancel', { defaultValue: 'Yes, Cancel Request' })}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Confirm Completion Modal */}
        {confirmCompModalTx && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <h3 className="font-extrabold text-base text-gray-900 flex items-center gap-2">
                  <CheckCircle2 size={18} className="text-emerald-600" />
                  {t('deals.confirm_completion_btn', { defaultValue: 'Confirm Work Completed' })}
                </h3>
                <button
                  onClick={() => setConfirmCompModalTx(null)}
                  className="text-gray-400 hover:text-gray-600 p-1"
                >
                  <X size={18} />
                </button>
              </div>

              <p className="text-xs text-gray-600 leading-relaxed">
                {t('deals.confirm_completion_prompt', {
                  defaultValue: 'Has the machinery completed work on your farm satisfactorily?',
                })}
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  onClick={() => setConfirmCompModalTx(null)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 min-h-[40px] cursor-pointer"
                >
                  {t('common.cancel', { defaultValue: 'Cancel' })}
                </button>
                <button
                  onClick={() =>
                    confirmCompMutation.mutate({
                      id: confirmCompModalTx._id,
                    })
                  }
                  disabled={confirmCompMutation.isPending}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black min-h-[40px] cursor-pointer"
                >
                  {confirmCompMutation.isPending ? 'Confirming...' : t('deals.confirm_completion_btn', { defaultValue: 'Confirm Completed' })}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
