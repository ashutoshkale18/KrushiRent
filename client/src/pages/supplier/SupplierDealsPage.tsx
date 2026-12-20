import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  Handshake,
  Phone,
  MessageCircle,
  CheckCircle2,
  FileText,
  Check,
  X,
} from 'lucide-react';
import { supplierPanelService } from '@/services/supplier-panel.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { DealStatusBadge } from '@/components/ui/DealStatusBadge';
import { Skeleton } from '@/components/ui/Skeleton';
import { t as tl, buildPhoneUrl } from "@/lib/utils";
import type { RentalDeal } from "@/types";
import toast from 'react-hot-toast';

export function SupplierDealsPage() {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<string>('all');
  const [completeModalDeal, setCompleteModalDeal] = useState<RentalDeal | null>(null);
  const [finalBillAmount, setFinalBillAmount] = useState<number>(0);
  const [completionNote, setCompletionNote] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['supplier', 'deals', activeTab],
    queryFn: () => supplierPanelService.getDeals({ status: activeTab }),
  });

  const confirmMutation = useMutation({
    mutationFn: (id: string) => supplierPanelService.confirmDeal(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supplier', 'deals'] });
      toast.success(t('deals.confirmed_msg', { defaultValue: 'Deal confirmed and booked!' }));
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      supplierPanelService.rejectDeal(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supplier', 'deals'] });
      toast.success(t('deals.rejected_msg', { defaultValue: 'Deal request declined' }));
    },
  });

  const completeMutation = useMutation({
    mutationFn: async () => {
      if (!completeModalDeal) return;
      return supplierPanelService.completeDeal(
        completeModalDeal._id,
        finalBillAmount,
        completionNote
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supplier', 'deals'] });
      setCompleteModalDeal(null);
      toast.success(t('deals.completed_msg', { defaultValue: 'Rental deal completed!' }));
    },
  });

  const deals = data?.deals || [];
  const counts = data?.counts || {};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-gray-900 font-display">
          {t('supplier_nav.deal_requests', { defaultValue: 'Farmer Rental Inquiries & Deals' })}
        </h1>
        <p className="text-xs sm:text-sm text-gray-500">
          {t('supplier_deals.subtitle', {
            defaultValue: 'Confirm requests, contact farmers via WhatsApp/Call, and close completed farm jobs.',
          })}
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { key: 'all', label: 'All Inquiries' },
          { key: 'requested', label: 'Pending Request' },
          { key: 'confirmed', label: 'Confirmed' },
          { key: 'completed', label: 'Completed' },
          { key: 'rejected', label: 'Declined' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
              activeTab === tab.key
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            <span>{tab.label}</span>
            {counts[tab.key] !== undefined && counts[tab.key] > 0 && (
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                  activeTab === tab.key ? 'bg-emerald-900 text-emerald-100' : 'bg-gray-100 text-gray-700'
                }`}
              >
                {counts[tab.key]}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Deals List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-40 rounded-3xl" />
          ))}
        </div>
      ) : deals.length === 0 ? (
        <div className="card p-12 text-center space-y-3 bg-white border-dashed">
          <Handshake size={40} className="mx-auto text-gray-300" />
          <h3 className="text-base font-bold text-gray-700">
            {t('supplier_deals.no_deals', { defaultValue: 'No rental deals found in this status' })}
          </h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            {t('supplier_deals.no_deals_hint', {
              defaultValue: 'When farmers in Satara request your machinery, deals will appear here for instant confirmation.',
            })}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {deals.map((deal: RentalDeal) => {
            const waText = encodeURIComponent(
              `नमस्कार ${deal.farmerName}, मी कृषीभाडे वरून आपल्या ${tl(deal.equipmentId?.name, 'mr')} च्या भाडे कराराबाबत संपर्क करत आहे.`
            );
            const waUrl = `https://wa.me/91${deal.farmerPhone}?text=${waText}`;

            return (
              <div
                key={deal._id}
                className="card p-5 sm:p-6 bg-white border border-gray-200/90 rounded-3xl space-y-4 hover:shadow-md transition-all"
              >
                {/* Header: Farmer info & Status badge */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3.5">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-base text-gray-900">
                        {deal.farmerName}
                      </span>
                      <DealStatusBadge status={deal.status} />
                    </div>
                    <p className="text-xs text-gray-500">
                      Booked on {new Date(deal.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  {/* Direct 1-Tap Farmer Phone & WhatsApp Contact */}
                  <div className="flex items-center gap-2">
                    <a
                      href={buildPhoneUrl(deal.farmerPhone)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100 text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <Phone size={13} />
                      <span>{deal.farmerPhone}</span>
                    </a>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
                      title="Chat on WhatsApp"
                    >
                      <MessageCircle size={16} />
                    </a>
                  </div>
                </div>

                {/* Body: Equipment & Rental Schedule Details */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100 space-y-1">
                    <span className="text-gray-400 font-bold uppercase text-[10px] block">
                      Machinery
                    </span>
                    <p className="font-bold text-gray-900 text-sm">
                      {tl(deal.equipmentId?.name, lang)}
                    </p>
                    <p className="text-gray-500">{deal.equipmentId?.brand || 'Satara'}</p>
                  </div>

                  <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100 space-y-1">
                    <span className="text-gray-400 font-bold uppercase text-[10px] block">
                      Rental Dates
                    </span>
                    <p className="font-bold text-gray-900">
                      {new Date(deal.startDate).toLocaleDateString()} →{' '}
                      {new Date(deal.endDate).toLocaleDateString()}
                    </p>
                    <p className="text-gray-500">
                      Basis: {deal.rateType?.replace('_', ' ')}
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-emerald-50/60 border border-emerald-100 space-y-1">
                    <span className="text-emerald-800 font-bold uppercase text-[10px] block">
                      Estimated Bill
                    </span>
                    <p className="font-black text-emerald-950 text-base">
                      ₹{deal.finalTotal || deal.estimatedTotal || deal.agreedRate}
                    </p>
                    <p className="text-emerald-700 text-[11px]">
                      Agreed Rate: ₹{deal.agreedRate}
                    </p>
                  </div>
                </div>

                {/* Farmer Notes if any */}
                {deal.farmerNotes && (
                  <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-950 flex items-start gap-2">
                    <FileText size={14} className="shrink-0 text-amber-700 mt-0.5" />
                    <div>
                      <span className="font-bold">Farmer's Field Notes:</span> {deal.farmerNotes}
                    </div>
                  </div>
                )}

                {/* Supplier Actions depending on Status */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100">
                  <div className="text-[11px] text-gray-400">
                    ID: #{deal._id.slice(-6).toUpperCase()}
                  </div>

                  <div className="flex items-center gap-2">
                    {deal.status === 'requested' && (
                      <>
                        <button
                          onClick={() => confirmMutation.mutate(deal._id)}
                          disabled={confirmMutation.isPending}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs active:scale-95 transition-all flex items-center gap-1.5"
                        >
                          <CheckCircle2 size={14} />
                          {t('deals.confirm_btn', { defaultValue: 'Confirm Booking (स्वीकारा)' })}
                        </button>
                        <button
                          onClick={() => {
                            const reason = prompt('Reason for declining (optional):') || undefined;
                            rejectMutation.mutate({ id: deal._id, reason });
                          }}
                          disabled={rejectMutation.isPending}
                          className="px-3 py-2 rounded-xl bg-white border border-gray-200 text-gray-600 hover:bg-red-50 hover:text-red-600 text-xs font-bold active:scale-95 transition-all"
                        >
                          {t('deals.decline_btn', { defaultValue: 'Decline' })}
                        </button>
                      </>
                    )}

                    {deal.status === 'confirmed' && (
                      <button
                        onClick={() => {
                          setCompleteModalDeal(deal);
                          setFinalBillAmount(deal.estimatedTotal || deal.agreedRate || 0);
                        }}
                        className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs active:scale-95 transition-all flex items-center gap-1.5"
                      >
                        <Check size={14} />
                        {t('deals.mark_completed', { defaultValue: 'Mark Rental Completed (काम पूर्ण झाले)' })}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Mark Completed Modal */}
      {completeModalDeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
            <div className="bg-emerald-950 text-white p-5 flex items-center justify-between">
              <h3 className="font-extrabold text-base font-display">
                Complete Rental Deal (करार पूर्ण करा)
              </h3>
              <button
                onClick={() => setCompleteModalDeal(null)}
                className="p-1 rounded-full hover:bg-emerald-900 text-emerald-300"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                completeMutation.mutate();
              }}
              className="p-5 space-y-4"
            >
              <div className="space-y-1">
                <p className="text-xs text-gray-500">
                  Farmer: <span className="font-bold text-gray-800">{completeModalDeal.farmerName}</span>
                </p>
                <p className="text-xs text-gray-500">
                  Machinery: <span className="font-bold text-gray-800">{tl(completeModalDeal.equipmentId?.name, lang)}</span>
                </p>
              </div>

              <div>
                <label className="label text-xs font-bold text-gray-700 mb-1">
                  Final Bill Amount Received / Agreed (₹) *
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={finalBillAmount}
                  onChange={(e) => setFinalBillAmount(Number(e.target.value) || 0)}
                  className="input text-base font-black py-2.5"
                />
              </div>

              <div>
                <label className="label text-xs font-bold text-gray-700 mb-1">
                  Completion Note / Fuel / Hours Log (Optional)
                </label>
                <textarea
                  rows={2}
                  value={completionNote}
                  onChange={(e) => setCompletionNote(e.target.value)}
                  placeholder="e.g. 12 hours plowing completed, received full payment via cash/UPI"
                  className="input text-xs py-2 resize-none"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={completeMutation.isPending}
                  className="w-full btn-primary bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-3 rounded-2xl flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all text-sm"
                >
                  <CheckCircle2 size={16} />
                  <span>{completeMutation.isPending ? 'Finalizing...' : 'Confirm Job Completion'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
