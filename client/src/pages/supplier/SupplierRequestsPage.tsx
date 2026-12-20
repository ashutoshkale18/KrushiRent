import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Handshake,
  Phone,
  MessageCircle,
  Calendar,
  IndianRupee,
  CheckCircle2,
  XCircle,
  User,
  MapPin,
  Check,
  X,
  AlertCircle,
  Package,
} from "lucide-react";
import { transactionService } from '@/services/transaction.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { DealStatusBadge } from '@/components/ui/DealStatusBadge';
import { Skeleton } from '@/components/ui/Skeleton';
import { t as tl, buildPhoneUrl, buildWhatsAppUrl, formatDate } from '@/lib/utils';
import type { Transaction } from '@/types';
import toast from 'react-hot-toast';

export function SupplierRequestsPage() {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<string>('all');
  const [rejectModalTx, setRejectModalTx] = useState<Transaction | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [completeModalTx, setCompleteModalTx] = useState<Transaction | null>(null);
  const [finalBillAmount, setFinalBillAmount] = useState<number>(0);
  const [completionNote, setCompletionNote] = useState('');

  // Query /api/v1/supplier/requests endpoint
  const { data, isLoading } = useQuery({
    queryKey: ['supplier', 'requests', activeTab],
    queryFn: () =>
      transactionService.getSupplierRequests({
        status: activeTab === 'all' ? undefined : activeTab,
      }),
  });

  const confirmMutation = useMutation({
    mutationFn: (id: string) => transactionService.confirm(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supplier', 'requests'] });
      queryClient.invalidateQueries({ queryKey: ['supplier', 'deals'] });
      queryClient.invalidateQueries({ queryKey: ['supplier', 'analytics'] });
      toast.success(t('deals.confirmed_msg', { defaultValue: 'Rental request confirmed successfully!' }));
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to confirm request');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      transactionService.reject(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supplier', 'requests'] });
      queryClient.invalidateQueries({ queryKey: ['supplier', 'deals'] });
      queryClient.invalidateQueries({ queryKey: ['supplier', 'analytics'] });
      setRejectModalTx(null);
      setRejectionReason('');
      toast.success(t('deals.rejected_msg', { defaultValue: 'Request declined' }));
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to decline request');
    },
  });

  const completeMutation = useMutation({
    mutationFn: async () => {
      if (!completeModalTx) return;
      return transactionService.complete(
        completeModalTx._id,
        finalBillAmount,
        completionNote
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supplier', 'requests'] });
      queryClient.invalidateQueries({ queryKey: ['supplier', 'deals'] });
      queryClient.invalidateQueries({ queryKey: ['supplier', 'analytics'] });
      setCompleteModalTx(null);
      toast.success(t('deals.completed_msg', { defaultValue: 'Rental marked as completed!' }));
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to complete transaction');
    },
  });

  const requests: Transaction[] = data?.requests || [];
  const counts = data?.counts || {};

  const handleOpenComplete = (tx: Transaction) => {
    setCompleteModalTx(tx);
    setFinalBillAmount(tx.rentalDetails.finalTotal || tx.rentalDetails.estimatedTotal || tx.rentalDetails.agreedRate || 0);
    setCompletionNote('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 font-display">
            {t('supplier_nav.requests', { defaultValue: 'Rental Requests (भाडे मागण्या)' })}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500">
            {t('supplier_requests.subtitle', {
              defaultValue: 'Review incoming farmer booking requests, accept orders, and contact farmers in Satara.',
            })}
          </p>
        </div>
        <Link
          to="/supplier/transactions"
          className="text-xs font-bold text-emerald-800 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3.5 py-2 rounded-xl transition-colors self-start sm:self-auto flex items-center gap-1.5"
        >
          <IndianRupee size={15} />
          View Completed Transactions →
        </Link>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {[
          { key: 'all', label: 'All Requests' },
          { key: 'REQUESTED', label: 'New / Pending' },
          { key: 'CONFIRMED', label: 'Confirmed' },
          { key: 'COMPLETED', label: 'Completed' },
          { key: 'REJECTED', label: 'Declined' },
        ].map((tab) => {
          const count = tab.key === 'all'
            ? counts.all ?? 0
            : counts[tab.key] ?? 0;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 min-h-[44px] cursor-pointer ${
                activeTab === tab.key
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              <span>{tab.label}</span>
              {count !== undefined && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                    activeTab === tab.key
                      ? 'bg-emerald-900 text-emerald-100'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Requests List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <div className="card p-12 text-center space-y-3 bg-white border-dashed">
          <Handshake size={44} className="mx-auto text-gray-300" />
          <h3 className="text-base font-bold text-gray-700">
            {t('supplier_deals.no_deals', { defaultValue: 'No rental requests found' })}
          </h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            {activeTab === 'all'
              ? 'When farmers in Satara request your machinery, their inquiries will appear here.'
              : `No requests with status "${activeTab}" found.`}
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {requests.map((tx: Transaction) => {
            const equipSnapshot = tx.equipmentSnapshot;
            const farmerSnapshot = tx.farmerSnapshot;
            const rental = tx.rentalDetails;

            const equipName = equipSnapshot
              ? tl(equipSnapshot.name, lang) || equipSnapshot.name?.en || equipSnapshot.name?.mr
              : 'Machinery';
            const phoneUrl = buildPhoneUrl(farmerSnapshot.phone);
            const whatsappUrl = buildWhatsAppUrl(
              farmerSnapshot.phone,
              `Namaskar ${farmerSnapshot.name}, regarding your KrushiRent booking for ${equipName} (${tx.transactionNumber || ''})...`
            );

            return (
              <div
                key={tx._id}
                className="card p-4 sm:p-5 bg-white border border-gray-200/90 rounded-2xl hover:border-gray-300 transition-all space-y-4"
              >
                {/* Top Row: Transaction Number, Status, Date */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-100">
                      {tx.transactionNumber || tx._id.slice(-6).toUpperCase()}
                    </span>
                    <DealStatusBadge status={tx.status} />
                  </div>
                  <span className="text-[11px] text-gray-400 font-medium">
                    Requested on {formatDate(tx.createdAt)}
                  </span>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
                  {/* Farmer Info */}
                  <div className="space-y-1 bg-gray-50/70 p-3 rounded-xl border border-gray-100">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">
                      Farmer (शेतकरी)
                    </span>
                    <p className="font-extrabold text-gray-900 text-sm flex items-center gap-1.5">
                      <User size={14} className="text-emerald-700" />
                      {farmerSnapshot.name}
                    </p>
                    <p className="text-gray-600 font-medium flex items-center gap-1">
                      <Phone size={12} className="text-gray-400" />
                      {farmerSnapshot.phone}
                    </p>
                    {(farmerSnapshot.village || farmerSnapshot.taluka || tx.location?.villageName) && (
                      <p className="text-gray-500 flex items-center gap-1">
                        <MapPin size={12} className="text-gray-400" />
                        {[
                          farmerSnapshot.village || tx.location?.villageName,
                          farmerSnapshot.taluka || tx.location?.talukaName,
                          tx.location?.district || 'Satara',
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    )}
                  </div>

                  {/* Machinery Info */}
                  <div className="space-y-1 bg-gray-50/70 p-3 rounded-xl border border-gray-100">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">
                      Machinery (अवजार)
                    </span>
                    <p className="font-extrabold text-gray-900 text-sm leading-snug">
                      {equipName}
                    </p>
                    {equipSnapshot?.brand && (
                      <p className="text-gray-600 font-medium">{equipSnapshot.brand} {equipSnapshot.equipmentModel || ''}</p>
                    )}
                    <p className="text-emerald-800 font-bold">
                      ₹{rental.finalTotal || rental.estimatedTotal || rental.agreedRate || '—'}{' '}
                      <span className="text-gray-500 font-normal text-[11px]">
                        ({(rental.rateType || 'standard').replace('_', ' ')})
                      </span>
                    </p>
                    {rental.quantity > 1 && (
                      <p className="text-gray-500 text-[11px] flex items-center gap-1">
                        <Package size={12} className="text-gray-400" />
                        Qty: {rental.quantity}
                      </p>
                    )}
                  </div>

                  {/* Schedule Info */}
                  <div className="space-y-1 bg-gray-50/70 p-3 rounded-xl border border-gray-100">
                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">
                      Rental Dates (कालावधी)
                    </span>
                    <p className="font-bold text-gray-900 flex items-center gap-1.5">
                      <Calendar size={13} className="text-emerald-700" />
                      {formatDate(rental.startDate)}
                      {rental.endDate && ` - ${formatDate(rental.endDate)}`}
                    </p>
                    {rental.durationHours ? (
                      <p className="text-gray-600 font-medium">Duration: {rental.durationHours} hrs</p>
                    ) : rental.durationAcres ? (
                      <p className="text-gray-600 font-medium">Area: {rental.durationAcres} acres</p>
                    ) : null}
                    {rental.farmerNotes && (
                      <p className="text-gray-500 italic mt-1 line-clamp-2">
                        "{rental.farmerNotes}"
                      </p>
                    )}
                  </div>
                </div>

                {/* Actions Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
                  {/* Contact Buttons */}
                  <div className="flex items-center gap-2">
                    <a
                      href={phoneUrl}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold transition-colors min-h-[40px]"
                    >
                      <Phone size={14} className="text-emerald-700" />
                      <span>Call Farmer</span>
                    </a>
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-200 transition-colors min-h-[40px]"
                    >
                      <MessageCircle size={14} className="text-emerald-600" />
                      <span>WhatsApp</span>
                    </a>
                  </div>

                  {/* Status Modification Actions */}
                  <div className="flex items-center gap-2">
                    {(tx.status === 'REQUESTED' || tx.status === 'NEGOTIATING' || tx.status === 'AGREED' || tx.status === 'PENDING_CONFIRMATION') && (
                      <>
                        <button
                          onClick={() => setRejectModalTx(tx)}
                          className="px-3.5 py-1.5 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold transition-colors min-h-[40px] cursor-pointer"
                        >
                          Decline
                        </button>
                        <button
                          onClick={() => confirmMutation.mutate(tx._id)}
                          disabled={confirmMutation.isPending}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs transition-all min-h-[40px] cursor-pointer active:scale-95"
                        >
                          <Check size={14} />
                          <span>Accept & Confirm</span>
                        </button>
                      </>
                    )}

                    {tx.status === 'CONFIRMED' && (
                      <button
                        onClick={() => handleOpenComplete(tx)}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black shadow-xs transition-all min-h-[40px] cursor-pointer active:scale-95"
                      >
                        <CheckCircle2 size={14} />
                        <span>Mark as Completed</span>
                      </button>
                    )}

                    {tx.status === 'COMPLETED' && (
                      <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 flex items-center gap-1">
                        <CheckCircle2 size={14} />
                        Rental Fulfilled
                      </span>
                    )}

                    {tx.status === 'REJECTED' && (
                      <span className="text-xs font-bold text-red-600 bg-red-50 px-3 py-1.5 rounded-xl border border-red-200 flex items-center gap-1">
                        <XCircle size={14} />
                        Declined
                      </span>
                    )}

                    {tx.status === 'CANCELLED' && (
                      <span className="text-xs font-medium text-gray-500 bg-gray-100 px-3 py-1.5 rounded-xl border border-gray-200">
                        Cancelled by {tx.cancelledBy || 'Farmer'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reject Modal */}
      {rejectModalTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-extrabold text-base text-gray-900 flex items-center gap-2">
                <AlertCircle size={18} className="text-red-600" />
                Decline Rental Request
              </h3>
              <button
                onClick={() => setRejectModalTx(null)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg min-h-[36px] min-w-[36px] flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-gray-600">
              Please specify why you are declining the booking for{' '}
              <span className="font-bold text-gray-800">
                {rejectModalTx.farmerSnapshot.name}
              </span>
              . The farmer will be notified via SMS/WhatsApp.
            </p>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Reason for Decline</label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g., Tractor currently scheduled for urgent field maintenance in Karad."
                rows={3}
                className="w-full text-xs p-3 rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-red-500 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setRejectModalTx(null)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 min-h-[40px]"
              >
                Cancel
              </button>
              <button
                onClick={() =>
                  rejectMutation.mutate({
                    id: rejectModalTx._id,
                    reason: rejectionReason,
                  })
                }
                disabled={rejectMutation.isPending}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black min-h-[40px]"
              >
                {rejectMutation.isPending ? 'Declining...' : 'Confirm Decline'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Complete Modal */}
      {completeModalTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-extrabold text-base text-gray-900 flex items-center gap-2">
                <CheckCircle2 size={18} className="text-emerald-600" />
                Complete Rental & Finalize Billing
              </h3>
              <button
                onClick={() => setCompleteModalTx(null)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg min-h-[36px] min-w-[36px] flex items-center justify-center"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-gray-600">
              Confirming completion will return the equipment to{' '}
              <span className="font-bold text-emerald-700">Available</span> status and record gross revenue in your Satara supplier dashboard.
            </p>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-gray-700">Final Settled Bill Amount (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={finalBillAmount}
                  onChange={(e) => setFinalBillAmount(Number(e.target.value))}
                  className="w-full p-2.5 rounded-xl border border-gray-200 font-mono font-bold text-sm focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-gray-700">Completion Notes (Optional)</label>
                <textarea
                  value={completionNote}
                  onChange={(e) => setCompletionNote(e.target.value)}
                  placeholder="e.g., 6 hours ploughing completed successfully, payment received in cash."
                  rows={2}
                  className="w-full p-2.5 rounded-xl border border-gray-200 resize-none focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setCompleteModalTx(null)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 min-h-[40px]"
              >
                Cancel
              </button>
              <button
                onClick={() => completeMutation.mutate()}
                disabled={completeMutation.isPending}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black min-h-[40px]"
              >
                {completeMutation.isPending ? 'Completing...' : 'Finalize & Complete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
