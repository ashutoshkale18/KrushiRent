import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Tractor,
  Handshake,
  CheckCircle2,
  Clock,
  IndianRupee,
  Plus,
  Sparkles,
  Phone,
  MessageCircle,
  Check,
  User,
  MapPin,
  Calendar,
} from "lucide-react";
import { supplierPanelService } from '@/services/supplier-panel.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { DealStatusBadge } from '@/components/ui/DealStatusBadge';
import { Skeleton } from '@/components/ui/Skeleton';
import { t as tl, buildPhoneUrl, buildWhatsAppUrl, formatDate } from '@/lib/utils';
import toast from 'react-hot-toast';
import type { RentalDeal } from '@/types';

export function SupplierDashboardPage() {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();
  const queryClient = useQueryClient();

  const { data: analytics, isLoading: isAnalyticsLoading } = useQuery({
    queryKey: ['supplier', 'analytics'],
    queryFn: supplierPanelService.getAnalytics,
  });

  const { data: dealsData, isLoading: isDealsLoading } = useQuery({
    queryKey: ['supplier', 'deals', 'recent'],
    queryFn: () => supplierPanelService.getDeals({ limit: 6 }),
  });

  const confirmMutation = useMutation({
    mutationFn: (id: string) => supplierPanelService.confirmDeal(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supplier'] });
      toast.success(t('deals.confirmed_msg', { defaultValue: 'Rental request confirmed!' }));
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to confirm deal');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (id: string) => supplierPanelService.rejectDeal(id, 'Declined by supplier from dashboard'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supplier'] });
      toast.success(t('deals.rejected_msg', { defaultValue: 'Request declined' }));
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to decline deal');
    },
  });

  const overview = analytics?.overview;
  const dealStats = analytics?.deals || {};
  const recentDeals: RentalDeal[] = dealsData?.deals || analytics?.recentDeals || [];

  // Metrics requested: equipment count, available count, new requests, confirmed, completed, recent requests
  const equipmentCount = overview?.totalEquipment || 0;
  const availableCount = overview?.availableEquipment || 0;
  const newRequestsCount = dealStats.requested ?? (overview?.pendingRequests || 0);
  const confirmedCount = dealStats.confirmed || 0;
  const completedCount = dealStats.completed ?? (overview?.completedRentals || 0);
  const grossTurnover = overview?.totalRevenue || 0;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-800 rounded-3xl p-6 sm:p-7 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10 max-w-xl space-y-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-700/60 text-emerald-200 text-xs font-bold border border-emerald-600/50">
            <Sparkles size={13} />
            {t('supplier_dash.partner_badge', { defaultValue: 'Satara District Machinery Hub' })}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black font-display tracking-tight leading-snug">
            {t('supplier_dash.welcome_title', { defaultValue: 'Supplier Control Panel' })}
          </h1>
          <p className="text-emerald-200 text-xs sm:text-sm leading-relaxed">
            Manage your equipment inventory, accept farmer rental requests, and track your agricultural earnings in Satara.
          </p>
        </div>
        <Tractor className="absolute right-3 bottom-[-20px] text-emerald-700/20 w-44 h-44 pointer-events-none" />
      </div>

      {/* Primary KPI Metrics: equipment count, available count, new requests, confirmed, completed */}
      <div>
        <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
          Overview & Metrics (आढावा आणि आकडेवारी)
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {/* 1. Equipment Count */}
          <Link
            to="/supplier/equipment"
            className="card p-4 bg-white border border-gray-200/90 rounded-2xl hover:border-emerald-500 hover:shadow-xs transition-all flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-600">Equipment Count</span>
              <div className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <Tractor size={15} />
              </div>
            </div>
            <div className="mt-2.5">
              <span className="text-2xl font-black text-gray-900 font-display">
                {isAnalyticsLoading ? <Skeleton className="h-7 w-10" /> : equipmentCount}
              </span>
              <p className="text-[11px] text-gray-500 font-medium mt-0.5">Total registered</p>
            </div>
          </Link>

          {/* 2. Available Count */}
          <Link
            to="/supplier/equipment"
            className="card p-4 bg-white border border-emerald-200/90 bg-emerald-50/20 rounded-2xl hover:border-emerald-500 hover:shadow-xs transition-all flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-800">Available Count</span>
              <div className="h-7 w-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <CheckCircle2 size={15} />
              </div>
            </div>
            <div className="mt-2.5">
              <span className="text-2xl font-black text-emerald-950 font-display">
                {isAnalyticsLoading ? <Skeleton className="h-7 w-10" /> : availableCount}
              </span>
              <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">Ready to rent</p>
            </div>
          </Link>

          {/* 3. New Requests */}
          <Link
            to="/supplier/requests"
            className="card p-4 bg-white border border-amber-200 bg-amber-50/40 rounded-2xl hover:border-amber-500 hover:shadow-xs transition-all flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-900">New Requests</span>
              <div className="h-7 w-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center">
                <Clock size={15} />
              </div>
            </div>
            <div className="mt-2.5">
              <span className="text-2xl font-black text-amber-950 font-display">
                {isAnalyticsLoading ? <Skeleton className="h-7 w-10" /> : newRequestsCount}
              </span>
              <p className="text-[11px] text-amber-800 font-semibold mt-0.5">Action pending</p>
            </div>
          </Link>

          {/* 4. Confirmed */}
          <Link
            to="/supplier/requests"
            className="card p-4 bg-white border border-blue-200 bg-blue-50/20 rounded-2xl hover:border-blue-500 hover:shadow-xs transition-all flex flex-col justify-between group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-blue-900">Confirmed</span>
              <div className="h-7 w-7 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center">
                <Handshake size={15} />
              </div>
            </div>
            <div className="mt-2.5">
              <span className="text-2xl font-black text-blue-950 font-display">
                {isAnalyticsLoading ? <Skeleton className="h-7 w-10" /> : confirmedCount}
              </span>
              <p className="text-[11px] text-blue-700 font-semibold mt-0.5">Booked jobs</p>
            </div>
          </Link>

          {/* 5. Completed */}
          <Link
            to="/supplier/transactions"
            className="card p-4 bg-white border border-gray-200/90 rounded-2xl hover:border-emerald-500 hover:shadow-xs transition-all flex flex-col justify-between group col-span-2 sm:col-span-1"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-600">Completed</span>
              <div className="h-7 w-7 rounded-lg bg-gray-100 text-gray-700 flex items-center justify-center">
                <CheckCircle2 size={15} />
              </div>
            </div>
            <div className="mt-2.5">
              <span className="text-2xl font-black text-gray-900 font-display">
                {isAnalyticsLoading ? <Skeleton className="h-7 w-10" /> : completedCount}
              </span>
              <p className="text-[11px] text-gray-500 font-medium mt-0.5">Successfully closed</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Quick Action Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Link
          to="/supplier/equipment/new"
          className="card p-4 bg-white hover:border-emerald-500 hover:shadow-sm transition-all flex items-center gap-3.5 group rounded-2xl border border-gray-200"
        >
          <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors shrink-0">
            <Plus size={20} />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-black text-gray-900">
              Add Machine (अवजार जोडा)
            </h4>
            <p className="text-xs text-gray-500 truncate">
              6-step wizard: tractor or implement
            </p>
          </div>
        </Link>

        <Link
          to="/supplier/requests"
          className="card p-4 bg-white hover:border-amber-500 hover:shadow-sm transition-all flex items-center gap-3.5 group rounded-2xl border border-gray-200"
        >
          <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors shrink-0">
            <Clock size={20} />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-black text-gray-900">
              Rental Requests (मागण्या)
            </h4>
            <p className="text-xs text-gray-500 truncate">
              {newRequestsCount} new inquiries pending
            </p>
          </div>
        </Link>

        <Link
          to="/supplier/transactions"
          className="card p-4 bg-white hover:border-emerald-500 hover:shadow-sm transition-all flex items-center gap-3.5 group rounded-2xl border border-gray-200"
        >
          <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center group-hover:bg-emerald-700 group-hover:text-white transition-colors shrink-0">
            <IndianRupee size={20} />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-black text-gray-900">
              Gross Earnings (उत्पन्न)
            </h4>
            <p className="text-xs text-gray-500 truncate">
              ₹{grossTurnover.toLocaleString('en-IN')} total revenue
            </p>
          </div>
        </Link>
      </div>

      {/* Recent Requests Section */}
      <div className="card p-5 sm:p-6 bg-white border border-gray-200/90 rounded-3xl space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-3">
          <div>
            <h3 className="font-black text-base sm:text-lg text-gray-900 font-display">
              Recent Requests (नुकत्याच आलेल्या मागण्या)
            </h3>
            <p className="text-xs text-gray-500">
              Latest farmer inquiries from Satara district.
            </p>
          </div>
          <Link
            to="/supplier/requests"
            className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
          >
            View All ({recentDeals.length}) →
          </Link>
        </div>

        {isDealsLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
        ) : recentDeals.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <Handshake size={36} className="mx-auto text-gray-300" />
            <p className="text-xs font-bold text-gray-600">No rental requests received yet</p>
            <p className="text-[11px] text-gray-400 max-w-xs mx-auto">
              Once farmers discover your equipment, requests will appear here with instant accept/reject buttons.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentDeals.map((deal: RentalDeal) => {
              const equipment = deal.equipmentId as any;
              const equipName = equipment
                ? tl(equipment.name, lang) || equipment.name?.en || equipment.name?.mr
                : 'Machinery';
              const phoneUrl = buildPhoneUrl(deal.farmerPhone);
              const whatsappUrl = buildWhatsAppUrl(
                deal.farmerPhone,
                `Namaskar ${deal.farmerName}, regarding your KrushiRent booking for ${equipName}...`
              );

              return (
                <div
                  key={deal._id}
                  className="p-4 rounded-2xl bg-gray-50/70 border border-gray-100 hover:border-gray-200 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                >
                  {/* Info */}
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <DealStatusBadge status={deal.status} />
                      <span className="text-[11px] font-mono text-gray-400">
                        #{(deal as any).dealNumber || deal._id.slice(-6).toUpperCase()}
                      </span>
                    </div>

                    <h4 className="font-extrabold text-sm text-gray-900 truncate">
                      {equipName}
                    </h4>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500">
                      <span className="font-medium text-gray-800 flex items-center gap-1">
                        <User size={12} className="text-emerald-700" />
                        {deal.farmerName}
                      </span>
                      {(deal.farmerVillage || deal.farmerTaluka) && (
                        <span className="flex items-center gap-1">
                          <MapPin size={12} className="text-gray-400" />
                          {[deal.farmerVillage, deal.farmerTaluka].filter(Boolean).join(', ')}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Calendar size={12} className="text-gray-400" />
                        {formatDate(deal.startDate)}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                    {deal.status === 'requested' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => rejectMutation.mutate(deal._id)}
                          className="px-3 py-1.5 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-bold transition-colors min-h-[40px] cursor-pointer"
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          disabled={confirmMutation.isPending}
                          onClick={() => confirmMutation.mutate(deal._id)}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs transition-all min-h-[40px] cursor-pointer active:scale-95"
                        >
                          <Check size={14} /> Accept
                        </button>
                      </>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <a
                          href={phoneUrl}
                          className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold flex items-center justify-center min-h-[38px] min-w-[38px]"
                          title="Call Farmer"
                        >
                          <Phone size={14} />
                        </a>
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center justify-center min-h-[38px] min-w-[38px]"
                          title="WhatsApp Farmer"
                        >
                          <MessageCircle size={14} />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
