import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  Search,
  FileSpreadsheet,
  FileText,
  File,
  Calendar,
  MapPin,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  Filter,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { transactionService } from '@/services/transaction.service';
import { locationService } from '@/services/location.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { DealStatusBadge } from '@/components/ui/DealStatusBadge';
import { Skeleton } from '@/components/ui/Skeleton';
import { t as tl } from '@/lib/utils';
import type { Transaction } from '@/types';
import toast from 'react-hot-toast';

// ---- Tab configuration -------------------------------------------------------

const STATUS_TABS = [
  { key: 'all',       labelKey: 'admin_trans.tab_all',       defaultLabel: 'All',       icon: Filter },
  { key: 'REQUESTED', labelKey: 'admin_trans.tab_pending',    defaultLabel: 'Pending',   icon: Clock },
  { key: 'CONFIRMED', labelKey: 'admin_trans.tab_confirmed',  defaultLabel: 'Confirmed', icon: CheckCircle2 },
  { key: 'COMPLETED', labelKey: 'admin_trans.tab_completed',  defaultLabel: 'Completed', icon: TrendingUp },
  { key: 'CANCELLED', labelKey: 'admin_trans.tab_cancelled',  defaultLabel: 'Cancelled', icon: XCircle },
  { key: 'REJECTED',  labelKey: 'admin_trans.tab_rejected',   defaultLabel: 'Rejected',  icon: AlertCircle },
] as const;

// ---- Component ---------------------------------------------------------------

export function AdminTransactionsPage() {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();

  // --- Filters ---
  const [activeTab, setActiveTab]         = useState('all');
  const [search, setSearch]               = useState('');
  const [committedSearch, setCommittedSearch] = useState('');
  const [startDate, setStartDate]         = useState('');
  const [endDate, setEndDate]             = useState('');
  const [villageFilter, setVillageFilter] = useState('');
  const [talukaFilter, setTalukaFilter]   = useState('');
  const [page, setPage]                   = useState(1);
  const [exportingFormat, setExportingFormat] = useState<'xlsx' | 'csv' | 'pdf' | null>(null);

  // Location dropdown
  const { data: talukas = [] } = useQuery({
    queryKey: ['locations', 'talukas'],
    queryFn: locationService.listTalukas,
    staleTime: 5 * 60 * 1000,
  });

  // Build query params
  const params = {
    status: activeTab,
    search: committedSearch || undefined,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    village: villageFilter || undefined,
    taluka: talukaFilter || undefined,
    page,
    limit: 15,
  };

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['admin', 'transactions', params],
    queryFn: () => transactionService.getAdminTransactions(params),
    staleTime: 30_000,
  });

  const transactions = data?.transactions || [];
  const pagination   = data?.pagination;
  const summary      = data?.summary;
  const statusCounts = data?.statusCounts || {};

  // Apply search on enter or blur
  const commitSearch = useCallback(() => {
    setCommittedSearch(search);
    setPage(1);
  }, [search]);

  // Tab switch
  const switchTab = (key: string) => {
    setActiveTab(key);
    setPage(1);
  };

  // Export handler
  const handleExport = async (format: 'xlsx' | 'csv' | 'pdf') => {
    try {
      setExportingFormat(format);
      await transactionService.exportAdminTransactions({
        status: activeTab !== 'all' ? activeTab : undefined,
        search: committedSearch || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        village: villageFilter || undefined,
        taluka: talukaFilter || undefined,
        format,
      });
      toast.success(t('admin_trans.export_success', { defaultValue: 'Export downloaded!' }));
    } catch {
      toast.error(t('admin_trans.export_error', { defaultValue: 'Export failed. Please try again.' }));
    } finally {
      setExportingFormat(null);
    }
  };

  // Resolved amount from snapshot
  const resolveAmount = (tx: Transaction) => {
    const r = tx.rentalDetails;
    return r?.finalTotal ?? r?.estimatedTotal ?? r?.agreedRate ?? 0;
  };

  return (
    <div className="space-y-5">

      {/* ── Page Header ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-gray-900 font-display">
            {t('admin_trans.title', { defaultValue: 'Rental Transactions' })}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {t('admin_trans.subtitle', {
              defaultValue: 'Monitor, search and export all rental bookings across Satara.',
            })}
          </p>
        </div>

        {/* Export Panel */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider hidden sm:block">
            {t('admin_trans.export_label', { defaultValue: 'Export:' })}
          </span>
          {(
            [
              { format: 'xlsx' as const, label: 'Excel', icon: FileSpreadsheet, color: 'bg-emerald-700 hover:bg-emerald-800' },
              { format: 'csv'  as const, label: 'CSV',   icon: FileText,       color: 'bg-blue-700 hover:bg-blue-800' },
              { format: 'pdf'  as const, label: 'PDF',   icon: File,           color: 'bg-rose-700 hover:bg-rose-800' },
            ] as const
          ).map(({ format, label, icon: Icon, color }) => (
            <button
              key={format}
              id={`export-${format}-btn`}
              onClick={() => handleExport(format)}
              disabled={!!exportingFormat}
              className={`inline-flex items-center gap-1.5 text-white text-xs font-bold py-2 px-3 rounded-xl transition-all active:scale-95 shadow-xs disabled:opacity-60 ${color}`}
            >
              <Icon size={14} />
              {exportingFormat === format
                ? t('admin_trans.exporting', { defaultValue: '...' })
                : label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Summary Cards ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          {
            label: t('admin_trans.card_revenue',   { defaultValue: 'Total Revenue' }),
            value: `₹${(summary?.totalRevenue || 0).toLocaleString('en-IN')}`,
            sub: t('admin_trans.card_revenue_sub', { defaultValue: 'Completed deals' }),
            color: 'text-emerald-700', bg: 'bg-emerald-50',
          },
          {
            label: t('admin_trans.card_completed',  { defaultValue: 'Completed' }),
            value: summary?.completedCount ?? 0,
            sub: t('admin_trans.card_completed_sub', { defaultValue: 'Successful deals' }),
            color: 'text-emerald-800', bg: 'bg-emerald-50',
          },
          {
            label: t('admin_trans.card_confirmed',  { defaultValue: 'Confirmed' }),
            value: summary?.confirmedCount ?? 0,
            sub: t('admin_trans.card_confirmed_sub', { defaultValue: 'Active bookings' }),
            color: 'text-blue-700', bg: 'bg-blue-50',
          },
          {
            label: t('admin_trans.card_pending',  { defaultValue: 'Pending' }),
            value: summary?.pendingCount ?? 0,
            sub: t('admin_trans.card_pending_sub', { defaultValue: 'Awaiting supplier' }),
            color: 'text-amber-700', bg: 'bg-amber-50',
          },
          {
            label: t('admin_trans.card_cancelled', { defaultValue: 'Cancelled' }),
            value: summary?.cancelledCount ?? 0,
            sub: t('admin_trans.card_cancelled_sub', { defaultValue: 'Withdrawn' }),
            color: 'text-gray-600', bg: 'bg-gray-50',
          },
          {
            label: t('admin_trans.card_rejected', { defaultValue: 'Rejected' }),
            value: summary?.rejectedCount ?? 0,
            sub: t('admin_trans.card_rejected_sub', { defaultValue: 'Declined by supplier' }),
            color: 'text-rose-700', bg: 'bg-rose-50',
          },
        ].map((card) => (
          <div key={card.label} className={`card p-4 bg-white rounded-2xl border border-gray-100 shadow-xs`}>
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block truncate">
              {card.label}
            </span>
            <p className={`text-xl font-black mt-0.5 ${card.color}`}>{card.value}</p>
            <span className="text-[10px] text-gray-400">{card.sub}</span>
          </div>
        ))}
      </div>

      {/* ── Tabs ───────────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
        {/* Tab bar */}
        <div className="flex items-center gap-1 px-4 pt-3 overflow-x-auto pb-0 scrollbar-hide border-b border-gray-100">
          {STATUS_TABS.map(({ key, labelKey, defaultLabel, icon: Icon }) => {
            const isActive = activeTab === key;
            const count = key === 'all'
              ? Object.values(statusCounts).reduce((a, b) => a + b, 0)
              : (statusCounts[key] ?? 0);
            return (
              <button
                key={key}
                id={`tab-${key.toLowerCase()}`}
                onClick={() => switchTab(key)}
                className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-t-xl text-xs font-bold border-b-2 transition-all shrink-0 whitespace-nowrap ${
                  isActive
                    ? 'bg-brand-50 text-brand-700 border-brand-600'
                    : 'text-gray-500 border-transparent hover:text-gray-800 hover:bg-gray-50'
                }`}
              >
                <Icon size={13} className="shrink-0" />
                <span>{t(labelKey, { defaultValue: defaultLabel })}</span>
                {count > 0 && (
                  <span className={`inline-flex items-center justify-center text-[10px] font-black px-1.5 py-0.5 rounded-full leading-none ${isActive ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-600'}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ── Filter row ──────────────────────────────────────────────────── */}
        <div className="px-4 py-3 border-b border-gray-100 flex flex-wrap gap-2.5 items-center bg-gray-50/40">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <input
              id="admin-tx-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && commitSearch()}
              onBlur={commitSearch}
              placeholder={t('admin_trans.search_placeholder', {
                defaultValue: 'Search farmer, supplier, equipment, TXN #…',
              })}
              className="input h-9 pl-8 pr-3 text-xs py-0 w-full"
            />
          </div>

          {/* Date range */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Calendar size={14} className="text-gray-400 shrink-0" />
            <input
              id="admin-tx-start-date"
              type="date"
              value={startDate}
              onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
              className="input h-9 px-2.5 text-xs py-0 w-[134px]"
            />
            <span className="text-gray-400 text-xs font-medium">–</span>
            <input
              id="admin-tx-end-date"
              type="date"
              value={endDate}
              onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
              className="input h-9 px-2.5 text-xs py-0 w-[134px]"
            />
          </div>

          {/* Village */}
          <div className="relative shrink-0">
            <MapPin size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <input
              id="admin-tx-village"
              type="text"
              value={villageFilter}
              onChange={(e) => { setVillageFilter(e.target.value); setPage(1); }}
              placeholder={t('admin_trans.village_placeholder', { defaultValue: 'Village…' })}
              className="input h-9 pl-8 pr-3 text-xs py-0 w-[130px]"
            />
          </div>

          {/* Taluka dropdown */}
          <select
            id="admin-tx-taluka"
            value={talukaFilter}
            onChange={(e) => { setTalukaFilter(e.target.value); setPage(1); }}
            className="input h-9 px-3 text-xs py-0 w-auto min-w-[140px] max-w-[170px] shrink-0"
          >
            <option value="">{t('admin_trans.all_talukas', { defaultValue: 'All Talukas' })}</option>
            {talukas.map((tk: any) => (
              <option key={tk._id} value={tk._id}>
                {tl(tk.talukaName, lang)}
              </option>
            ))}
          </select>

          {/* Clear */}
          {(committedSearch || startDate || endDate || villageFilter || talukaFilter) && (
            <button
              onClick={() => {
                setSearch(''); setCommittedSearch('');
                setStartDate(''); setEndDate('');
                setVillageFilter(''); setTalukaFilter('');
                setPage(1);
              }}
              className="text-xs font-bold text-gray-500 hover:text-red-600 transition-colors px-2 py-2"
            >
              {t('admin_trans.clear_filters', { defaultValue: 'Clear' })}
            </button>
          )}
        </div>

        {/* ── Table ───────────────────────────────────────────────────────── */}
        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-12 w-full rounded-xl" />)}
          </div>
        ) : transactions.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-3xl mb-2">📋</p>
            <p className="text-sm font-bold text-gray-500">
              {t('admin_trans.no_results', { defaultValue: 'No transactions found' })}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {t('admin_trans.no_results_sub', { defaultValue: 'Try adjusting your filters or search query.' })}
            </p>
          </div>
        ) : (
          <div className={`overflow-x-auto transition-opacity duration-150 ${isFetching ? 'opacity-60' : 'opacity-100'}`}>
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50/80 border-b border-gray-100 text-gray-500 font-bold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">{t('admin_trans.col_txn',       { defaultValue: 'Txn #' })}</th>
                  <th className="py-3 px-4">{t('admin_trans.col_date',      { defaultValue: 'Date' })}</th>
                  <th className="py-3 px-4">{t('admin_trans.col_farmer',    { defaultValue: 'Farmer' })}</th>
                  <th className="py-3 px-4">{t('admin_trans.col_supplier',  { defaultValue: 'Supplier' })}</th>
                  <th className="py-3 px-4">{t('admin_trans.col_equipment', { defaultValue: 'Equipment' })}</th>
                  <th className="py-3 px-4">{t('admin_trans.col_village',   { defaultValue: 'Village' })}</th>
                  <th className="py-3 px-4">{t('admin_trans.col_taluka',    { defaultValue: 'Taluka' })}</th>
                  <th className="py-3 px-4">{t('admin_trans.col_amount',    { defaultValue: 'Amount' })}</th>
                  <th className="py-3 px-4">{t('admin_trans.col_status',    { defaultValue: 'Status' })}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                {transactions.map((tx: Transaction) => {
                  const eq  = tx.equipmentSnapshot;
                  const sup = tx.supplierSnapshot;
                  const far = tx.farmerSnapshot;
                  const loc = tx.location;
                  const village = loc?.villageName || far?.village || sup?.village || '—';
                  const taluka  = loc?.talukaName  || far?.taluka  || sup?.taluka  || '—';
                  const eqName  = eq?.name?.[lang] || eq?.name?.en || '—';
                  const amount  = resolveAmount(tx);

                  return (
                    <tr
                      key={tx._id}
                      className="hover:bg-brand-50/30 transition-colors cursor-default"
                    >
                      {/* Transaction # */}
                      <td className="py-3 px-4 align-middle whitespace-nowrap">
                        <span className="font-mono font-black text-gray-900 text-[11px]">
                          {tx.transactionNumber || `#${tx._id.slice(-6).toUpperCase()}`}
                        </span>
                      </td>

                      {/* Date */}
                      <td className="py-3 px-4 text-gray-500 whitespace-nowrap">
                        {new Date(tx.createdAt).toLocaleDateString('en-IN')}
                      </td>

                      {/* Farmer */}
                      <td className="py-3 px-4">
                        <p className="font-bold text-gray-900">{far?.name || '—'}</p>
                        <p className="text-[10px] text-gray-400 font-mono">{far?.phone || '—'}</p>
                      </td>

                      {/* Supplier */}
                      <td className="py-3 px-4">
                        <p className="font-semibold text-gray-800">{sup?.supplierName || '—'}</p>
                        <p className="text-[10px] text-gray-400 font-mono">{sup?.phone || '—'}</p>
                      </td>

                      {/* Equipment */}
                      <td className="py-3 px-4">
                        <p className="font-semibold text-gray-800 max-w-[140px] truncate">{eqName}</p>
                        {eq?.brand && (
                          <p className="text-[10px] text-gray-400">{eq.brand}</p>
                        )}
                      </td>

                      {/* Village */}
                      <td className="py-3 px-4 text-gray-600 max-w-[100px] truncate">
                        {village}
                      </td>

                      {/* Taluka */}
                      <td className="py-3 px-4 text-gray-600 max-w-[100px] truncate">
                        {taluka}
                      </td>

                      {/* Amount */}
                      <td className="py-3 px-4">
                        <span className="font-black text-emerald-800 whitespace-nowrap">
                          ₹{amount.toLocaleString('en-IN')}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        <DealStatusBadge status={tx.status} size="sm" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Pagination ──────────────────────────────────────────────────── */}
        {pagination && pagination.totalPages > 1 && (
          <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between text-xs">
            <span className="text-gray-500">
              {t('admin_trans.page_info', {
                defaultValue: 'Page {{page}} of {{totalPages}} ({{total}} records)',
                replace: { page: pagination.page, totalPages: pagination.totalPages, total: pagination.total },
              })}
            </span>
            <div className="flex items-center gap-1">
              <button
                disabled={pagination.page <= 1}
                onClick={() => setPage(pagination.page - 1)}
                className="p-1.5 rounded-lg border bg-white text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                aria-label="Previous page"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="px-2 py-1 font-bold text-gray-700">{pagination.page}</span>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage(pagination.page + 1)}
                className="p-1.5 rounded-lg border bg-white text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                aria-label="Next page"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
