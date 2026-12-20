import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  TrendingUp,
  Search,
  Eye,
  PhoneCall,
  ClipboardList,
  CheckCircle2,
  Trophy,
  XCircle,
  AlertCircle,
  Tractor,
  Store,
  MapPin,
  HelpCircle,
  IndianRupee,
} from "lucide-react";
import { adminService } from '@/services/misc.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { Skeleton } from '@/components/ui/Skeleton';

export function AdminAnalyticsPage() {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['admin', 'analytics'],
    queryFn: adminService.getAnalytics,
    staleTime: 30_000,
  });

  const status = analytics?.statusCounts || {};
  const funnel = analytics?.funnel || {};
  const summary = analytics?.summary || {};
  const topRented = analytics?.topRentedEquipment || [];
  const topSuppliers = analytics?.topSuppliers || [];
  const topTalukas = analytics?.topTalukas || [];
  const topRequested = analytics?.topRequestedEquipment || [];

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-gray-900 font-display">
          {t('admin_analytics.title', { defaultValue: 'Rental Platform Analytics & Market Funnel' })}
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
          {t('admin_analytics.subtitle', {
            defaultValue: 'Deep-dive into farmer search queries, contact conversion, machinery demand, and rental completion across Satara.',
          })}
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-64 rounded-3xl" />
          <div className="grid md:grid-cols-2 gap-4">
            <Skeleton className="h-80 rounded-3xl" />
            <Skeleton className="h-80 rounded-3xl" />
          </div>
        </div>
      ) : (
        <>
          {/* 1. Transaction Status Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              {
                label: t('admin_analytics.stat_requests', { defaultValue: 'Deal Requests' }),
                value: status.requested || 0,
                color: 'text-amber-700',
                bg: 'bg-amber-50',
                icon: ClipboardList,
              },
              {
                label: t('admin_analytics.stat_confirmed', { defaultValue: 'Confirmed Deals' }),
                value: status.confirmed || 0,
                color: 'text-sky-700',
                bg: 'bg-sky-50',
                icon: CheckCircle2,
              },
              {
                label: t('admin_analytics.stat_completed', { defaultValue: 'Completed Deals' }),
                value: status.completed || 0,
                color: 'text-emerald-700',
                bg: 'bg-emerald-50',
                icon: Trophy,
              },
              {
                label: t('admin_analytics.stat_cancelled', { defaultValue: 'Cancelled' }),
                value: status.cancelled || 0,
                color: 'text-gray-600',
                bg: 'bg-gray-50',
                icon: XCircle,
              },
              {
                label: t('admin_analytics.stat_rejected', { defaultValue: 'Rejected' }),
                value: status.rejected || 0,
                color: 'text-rose-700',
                bg: 'bg-rose-50',
                icon: AlertCircle,
              },
              {
                label: t('admin_analytics.stat_revenue', { defaultValue: 'Gross Turnover' }),
                value: `₹${(summary.totalRevenue || 0).toLocaleString('en-IN')}`,
                color: 'text-brand-800',
                bg: 'bg-brand-50',
                icon: IndianRupee,
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.label} className="card p-4 bg-white border border-gray-100 rounded-2xl shadow-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block truncate">
                      {card.label}
                    </span>
                    <Icon size={14} className={card.color} />
                  </div>
                  <p className={`text-xl font-black ${card.color}`}>{card.value}</p>
                </div>
              );
            })}
          </div>

          {/* 2. Platform Conversion Funnel */}
          <div className="card p-6 bg-white border border-gray-100 rounded-3xl shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-gray-900">
                  {t('admin_analytics.funnel_title', { defaultValue: 'Farmer Journey Conversion Funnel' })}
                </h2>
                <p className="text-xs text-gray-500">
                  {t('admin_analytics.funnel_subtitle', {
                    defaultValue: 'Track drop-offs from initial equipment search down to completed rental transaction.',
                  })}
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-bold shrink-0">
                <span className="px-3 py-1 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200/60">
                  {t('admin_analytics.conversion_rate', { defaultValue: 'Conversion:' })} {summary.conversionRate || 0}%
                </span>
                <span className="px-3 py-1 bg-blue-50 text-blue-800 rounded-xl border border-blue-200/60">
                  {t('admin_analytics.avg_deal', { defaultValue: 'Avg Deal:' })} ₹{(summary.avgDealValue || 0).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Stepper Visualization */}
            <div className="space-y-3 pt-2">
              {(funnel.steps || []).map((step: any, idx: number) => {
                const icons = [Search, Eye, PhoneCall, ClipboardList, CheckCircle2, Trophy];
                const Icon = icons[idx] || TrendingUp;
                const colors = [
                  'bg-blue-600',
                  'bg-indigo-600',
                  'bg-purple-600',
                  'bg-amber-600',
                  'bg-sky-600',
                  'bg-emerald-600',
                ];
                const color = colors[idx] || 'bg-brand-600';

                return (
                  <div key={step.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
                      <div className="flex items-center gap-2">
                        <span className="flex items-center justify-center h-5 w-5 rounded-full bg-gray-100 text-[10px] font-black text-gray-600">
                          {idx + 1}
                        </span>
                        <Icon size={14} className="text-gray-500" />
                        <span>{t(step.labelKey, { defaultValue: step.defaultLabel })}</span>
                      </div>
                      <span className="font-mono font-bold text-gray-900">
                        {step.count.toLocaleString('en-IN')} ({step.percentage}%)
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${color}`}
                        style={{ width: `${Math.max(step.percentage, step.count > 0 ? 3 : 0)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Top Metrics Two-Column Grids */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            {/* Top Rented Machinery */}
            <div className="card p-6 bg-white border border-gray-100 rounded-3xl shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
                  <Tractor size={16} className="text-brand-600" />
                  {t('admin_analytics.top_rented_title', { defaultValue: 'Top Rented Machinery' })}
                </h3>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  {t('admin_analytics.by_completed', { defaultValue: 'By Completed Deals' })}
                </span>
              </div>

              {topRented.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-xs">
                  <Tractor size={28} className="mx-auto mb-2 text-gray-300" />
                  <p className="font-bold">{t('common.no_data_yet', { defaultValue: 'No data available yet' })}</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {t('admin_analytics.top_rented_empty', { defaultValue: 'Completed rentals will rank here.' })}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {topRented.map((eq: any, i: number) => {
                    const eqName = eq.name?.[lang] || eq.name?.en || 'Machinery';
                    return (
                      <div key={eq.equipmentId || i} className="py-3 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex items-center justify-center h-6 w-6 rounded-lg bg-emerald-50 text-emerald-800 font-black text-xs shrink-0">
                            #{i + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="font-bold text-gray-900 truncate">{eqName}</p>
                            <p className="text-[10px] text-gray-400">{eq.brand || eq.model || 'Agricultural Machine'}</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="font-black text-emerald-800 block">
                            ₹{eq.totalRevenue.toLocaleString('en-IN')}
                          </span>
                          <span className="text-[10px] text-gray-500">
                            {eq.completedRentals} {t('admin_analytics.deals_label', { defaultValue: 'deals' })}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Top Suppliers */}
            <div className="card p-6 bg-white border border-gray-100 rounded-3xl shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
                  <Store size={16} className="text-blue-600" />
                  {t('admin_analytics.top_suppliers_title', { defaultValue: 'Top Performing Suppliers' })}
                </h3>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  {t('admin_analytics.by_volume', { defaultValue: 'By Rental Volume' })}
                </span>
              </div>

              {topSuppliers.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-xs">
                  <Store size={28} className="mx-auto mb-2 text-gray-300" />
                  <p className="font-bold">{t('common.no_data_yet', { defaultValue: 'No data available yet' })}</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {t('admin_analytics.top_suppliers_empty', { defaultValue: 'Active suppliers will rank here.' })}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {topSuppliers.map((sup: any, i: number) => (
                    <div key={sup.supplierId || i} className="py-3 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex items-center justify-center h-6 w-6 rounded-lg bg-blue-50 text-blue-800 font-black text-xs shrink-0">
                          #{i + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-gray-900 truncate">{sup.supplierName}</p>
                          <p className="text-[10px] text-gray-400 font-mono">{sup.phone || sup.taluka || '—'}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-black text-blue-800 block">
                          ₹{sup.totalRevenue.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[10px] text-gray-500">
                          {sup.completedRentals} {t('admin_analytics.completed_jobs', { defaultValue: 'jobs completed' })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Top Talukas */}
            <div className="card p-6 bg-white border border-gray-100 rounded-3xl shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
                  <MapPin size={16} className="text-rose-600" />
                  {t('admin_analytics.top_talukas_title', { defaultValue: 'Rental Activity by Taluka' })}
                </h3>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  {t('admin_analytics.regional_demand', { defaultValue: 'Regional Demand' })}
                </span>
              </div>

              {topTalukas.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-xs">
                  <MapPin size={28} className="mx-auto mb-2 text-gray-300" />
                  <p className="font-bold">{t('common.no_data_yet', { defaultValue: 'No data available yet' })}</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {t('admin_analytics.top_talukas_empty', { defaultValue: 'Taluka transactions will rank here.' })}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {topTalukas.map((tk: any, i: number) => (
                    <div key={tk.talukaName || i} className="py-3 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <span className="flex items-center justify-center h-6 w-6 rounded-lg bg-rose-50 text-rose-800 font-black text-xs shrink-0">
                          #{i + 1}
                        </span>
                        <div>
                          <p className="font-bold text-gray-900">{tk.talukaName}</p>
                          <p className="text-[10px] text-gray-400">
                            {tk.completedBookings} {t('admin_analytics.completed_bookings', { defaultValue: 'completed' })}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-gray-900 block">
                          {tk.totalBookings} {t('admin_analytics.bookings_count', { defaultValue: 'bookings' })}
                        </span>
                        <span className="text-[10px] text-emerald-700 font-semibold">
                          ₹{tk.totalRevenue.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Top Requested Equipment (Unmet Demand) */}
            <div className="card p-6 bg-white border border-gray-100 rounded-3xl shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-gray-900 flex items-center gap-2">
                  <HelpCircle size={16} className="text-amber-600" />
                  {t('admin_analytics.unmet_demand_title', { defaultValue: 'Most Requested Machinery (Unmet Demand)' })}
                </h3>
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  {t('admin_analytics.farmer_inquiries', { defaultValue: 'Inquiries' })}
                </span>
              </div>

              {topRequested.length === 0 ? (
                <div className="py-12 text-center text-gray-400 text-xs">
                  <HelpCircle size={28} className="mx-auto mb-2 text-gray-300" />
                  <p className="font-bold">{t('common.no_data_yet', { defaultValue: 'No data available yet' })}</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {t('admin_analytics.unmet_demand_empty', { defaultValue: 'Farmer machinery requests will rank here.' })}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {topRequested.map((req: any, i: number) => (
                    <div key={req.equipmentName || i} className="py-3 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <span className="flex items-center justify-center h-6 w-6 rounded-lg bg-amber-50 text-amber-800 font-black text-xs shrink-0">
                          #{i + 1}
                        </span>
                        <div>
                          <p className="font-bold text-gray-900 capitalize">{req.equipmentName}</p>
                          <span className="text-[10px] text-amber-700 font-medium">
                            {req.pendingCount} {t('admin_analytics.pending_status', { defaultValue: 'pending fulfillment' })}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-amber-800 block text-sm">
                          {req.requestCount}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {t('admin_analytics.requests_count', { defaultValue: 'requests' })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        </>
      )}
    </div>
  );
}
