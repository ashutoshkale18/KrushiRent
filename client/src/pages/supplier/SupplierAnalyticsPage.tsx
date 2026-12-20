import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  Eye,
  UserCheck,
  PhoneCall,
  Clock,
  CheckCircle2,
  Trophy,
  TrendingUp,
  Percent,
  Tractor,
  AlertCircle,
} from 'lucide-react';
import { supplierPanelService } from '@/services/supplier-panel.service';
import { Skeleton } from '@/components/ui/Skeleton';

export function SupplierAnalyticsPage() {
  const { t } = useTranslation();

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['supplier', 'analytics'],
    queryFn: supplierPanelService.getAnalytics,
  });

  const overview = analytics?.overview;
  const deals = analytics?.deals || {};

  const hasAnyActivity =
    (overview?.totalEquipment || 0) > 0 ||
    (overview?.equipmentViews || 0) > 0 ||
    (overview?.profileViews || 0) > 0 ||
    (overview?.contactClicks || 0) > 0 ||
    (deals.total || 0) > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-gray-900 font-display">
          {t('supplier_analytics.title', { defaultValue: 'Machinery Performance & Rental Analytics' })}
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
          {t('supplier_analytics.subtitle', {
            defaultValue: 'Track machinery views, farmer contacts, booking requests, and rental completions in real-time.',
          })}
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
      ) : !hasAnyActivity ? (
        <div className="card p-12 bg-white border border-gray-100 rounded-3xl text-center space-y-3">
          <div className="inline-flex p-4 rounded-full bg-amber-50 text-amber-600">
            <AlertCircle size={32} />
          </div>
          <h3 className="text-lg font-bold text-gray-800">
            {t('common.no_data_yet', { defaultValue: 'No data available yet' })}
          </h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            {t('supplier_analytics.no_activity_desc', {
              defaultValue: 'Your performance analytics will appear here once farmers view your machinery and submit rental inquiries.',
            })}
          </p>
        </div>
      ) : (
        <>
          {/* 6 Key Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {/* 1. Equipment Views */}
            <div className="card p-4 bg-white border border-gray-100 rounded-2xl shadow-xs space-y-1.5">
              <div className="flex items-center justify-between text-indigo-600">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  {t('supplier_analytics.equipment_views', { defaultValue: 'Equipment Views' })}
                </span>
                <Eye size={15} />
              </div>
              <p className="text-2xl font-black text-gray-900">
                {(overview?.equipmentViews || 0).toLocaleString('en-IN')}
              </p>
              <span className="text-[10px] text-gray-400 block">
                {t('supplier_analytics.equipment_views_sub', { defaultValue: 'Total machinery views' })}
              </span>
            </div>

            {/* 2. Profile Views */}
            <div className="card p-4 bg-white border border-gray-100 rounded-2xl shadow-xs space-y-1.5">
              <div className="flex items-center justify-between text-purple-600">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  {t('supplier_analytics.profile_views', { defaultValue: 'Profile Views' })}
                </span>
                <UserCheck size={15} />
              </div>
              <p className="text-2xl font-black text-gray-900">
                {(overview?.profileViews || 0).toLocaleString('en-IN')}
              </p>
              <span className="text-[10px] text-gray-400 block">
                {t('supplier_analytics.profile_views_sub', { defaultValue: 'Public business views' })}
              </span>
            </div>

            {/* 3. Contact Clicks */}
            <div className="card p-4 bg-white border border-gray-100 rounded-2xl shadow-xs space-y-1.5">
              <div className="flex items-center justify-between text-blue-600">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  {t('supplier_analytics.contact_clicks', { defaultValue: 'Contact Clicks' })}
                </span>
                <PhoneCall size={15} />
              </div>
              <p className="text-2xl font-black text-blue-700">
                {(overview?.contactClicks || 0).toLocaleString('en-IN')}
              </p>
              <span className="text-[10px] text-gray-400 block">
                {t('supplier_analytics.contact_clicks_sub', { defaultValue: 'Calls & WhatsApp clicks' })}
              </span>
            </div>

            {/* 4. Requests */}
            <div className="card p-4 bg-white border border-gray-100 rounded-2xl shadow-xs space-y-1.5">
              <div className="flex items-center justify-between text-amber-600">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  {t('supplier_analytics.requests', { defaultValue: 'Rental Requests' })}
                </span>
                <Clock size={15} />
              </div>
              <p className="text-2xl font-black text-amber-700">
                {(overview?.requests || 0).toLocaleString('en-IN')}
              </p>
              <span className="text-[10px] text-gray-400 block">
                {t('supplier_analytics.requests_sub', { defaultValue: 'Pending deal requests' })}
              </span>
            </div>

            {/* 5. Confirmed Rentals */}
            <div className="card p-4 bg-white border border-gray-100 rounded-2xl shadow-xs space-y-1.5">
              <div className="flex items-center justify-between text-sky-600">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  {t('supplier_analytics.confirmed_rentals', { defaultValue: 'Confirmed Rentals' })}
                </span>
                <CheckCircle2 size={15} />
              </div>
              <p className="text-2xl font-black text-sky-700">
                {(overview?.confirmedRentals || 0).toLocaleString('en-IN')}
              </p>
              <span className="text-[10px] text-gray-400 block">
                {t('supplier_analytics.confirmed_sub', { defaultValue: 'Active confirmed bookings' })}
              </span>
            </div>

            {/* 6. Completed Rentals */}
            <div className="card p-4 bg-white border border-gray-100 rounded-2xl shadow-xs space-y-1.5">
              <div className="flex items-center justify-between text-emerald-600">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
                  {t('supplier_analytics.completed_rentals', { defaultValue: 'Completed Rentals' })}
                </span>
                <Trophy size={15} />
              </div>
              <p className="text-2xl font-black text-emerald-700">
                {(overview?.completedRentals || 0).toLocaleString('en-IN')}
              </p>
              <span className="text-[10px] text-gray-400 block">
                {t('supplier_analytics.completed_sub', { defaultValue: 'Successfully executed' })}
              </span>
            </div>
          </div>

          {/* Revenue & Conversion Banner */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="card p-5 bg-gradient-to-br from-emerald-500 to-teal-700 text-white rounded-2xl shadow-xs space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-100 block">
                {t('supplier_analytics.total_revenue', { defaultValue: 'Total Revenue Earned' })}
              </span>
              <p className="text-3xl font-black">
                ₹{(overview?.totalRevenue || 0).toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-emerald-100 flex items-center gap-1">
                <TrendingUp size={13} />
                {t('supplier_analytics.from_completed', { defaultValue: 'From completed rental bookings' })}
              </p>
            </div>

            <div className="card p-5 bg-white border border-gray-100 rounded-2xl shadow-xs space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block">
                {t('supplier_analytics.acceptance_rate', { defaultValue: 'Booking Acceptance Rate' })}
              </span>
              <p className="text-3xl font-black text-blue-700">
                {overview?.confirmationRate || 0}%
              </p>
              <p className="text-xs text-gray-400 flex items-center gap-1">
                <Percent size={13} className="text-blue-500" />
                {t('supplier_analytics.rate_sub', { defaultValue: 'Percentage of requests confirmed' })}
              </p>
            </div>

            <div className="card p-5 bg-white border border-gray-100 rounded-2xl shadow-xs space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 block">
                {t('supplier_analytics.machinery_fleet', { defaultValue: 'Active Machinery Fleet' })}
              </span>
              <p className="text-3xl font-black text-gray-900">
                {overview?.totalEquipment || 0}
              </p>
              <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                <Tractor size={13} />
                {overview?.availableEquipment || 0} {t('supplier_analytics.available_now', { defaultValue: 'currently available' })}
              </p>
            </div>
          </div>

          {/* Deal Status Breakdown Visual Table */}
          <div className="card p-6 bg-white border border-gray-100 rounded-2xl shadow-xs space-y-4">
            <h3 className="text-sm font-extrabold text-gray-900">
              {t('supplier_analytics.breakdown_title', { defaultValue: 'Deal Status Breakdown' })}
            </h3>

            <div className="space-y-3">
              {[
                {
                  label: t('supplier_analytics.status_completed', { defaultValue: 'Completed Deals' }),
                  count: deals.completed || 0,
                  color: 'bg-emerald-600',
                },
                {
                  label: t('supplier_analytics.status_confirmed', { defaultValue: 'Confirmed (Active)' }),
                  count: deals.confirmed || 0,
                  color: 'bg-sky-600',
                },
                {
                  label: t('supplier_analytics.status_pending', { defaultValue: 'Pending Requests' }),
                  count: deals.requested || 0,
                  color: 'bg-amber-500',
                },
                {
                  label: t('supplier_analytics.status_declined', { defaultValue: 'Declined Inquiries' }),
                  count: deals.rejected || 0,
                  color: 'bg-rose-500',
                },
                {
                  label: t('supplier_analytics.status_cancelled', { defaultValue: 'Cancelled Deals' }),
                  count: deals.cancelled || 0,
                  color: 'bg-gray-400',
                },
              ].map((item) => {
                const total = deals.total || 1;
                const pct = Math.round((item.count / total) * 100);

                return (
                  <div key={item.label} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between text-gray-700 font-semibold">
                      <span>{item.label}</span>
                      <span>
                        {item.count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${item.color}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
