import React, { useState, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Users,
  Tractor,
  MapPin,
  Search,
  Plus,
  Edit2,
  CheckCircle,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  Phone,
  MessageCircle,
  Tag,
  TrendingUp,
  Clock,
  Layers,
  Sparkles,
  Check,
  X,
  FileText,
  Upload,
  Trash2,
  Info,
  File,
} from 'lucide-react';
import { adminService, requestService, importService, contactService } from '@/services/misc.service';
import { supplierService } from '@/services/supplier.service';
import { equipmentService } from '@/services/equipment.service';
import { categoryService } from '@/services/category.service';
import { locationService } from '@/services/location.service';
import { DataTable, type Column } from '@/components/admin/DataTable';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { SupplierModal } from '@/components/admin/SupplierModal';
import { EquipmentModal } from '@/components/admin/EquipmentModal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { AvailabilityBadge } from '@/components/ui/Badges';
import { t as tl, formatPrice } from '@/lib/utils';
import type { Supplier, Equipment, EquipmentCategory, Location, EquipmentRequest } from '@/types';
import toast from 'react-hot-toast';

// ============================================================================
// 1. ADMIN DASHBOARD PAGE
// ============================================================================
export function AdminDashboardPage() {
  const { t } = useTranslation();

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: adminService.getDashboard,
    staleTime: 30 * 1000,
  });

  const { data: contactData, isLoading: contactLoading } = useQuery({
    queryKey: ['admin', 'contact-analytics'],
    queryFn: contactService.getAnalytics,
    staleTime: 30 * 1000,
  });

  const stats = [
    { label: t('admin.suppliers'), value: data?.stats?.totalSuppliers, sub: `${data?.stats?.activeSuppliers ?? 0} active`, icon: Users, color: 'text-blue-600 bg-blue-50' },
    { label: t('admin.equipment'), value: data?.stats?.totalEquipment, sub: `${data?.stats?.activeEquipment ?? 0} active`, icon: Tractor, color: 'text-brand-600 bg-brand-50' },
    { label: t('admin.villages_covered'), value: data?.stats?.totalVillages, sub: 'Satara District', icon: MapPin, color: 'text-purple-600 bg-purple-50' },
    { label: t('admin.total_searches'), value: data?.stats?.totalSearches, sub: 'All queries', icon: Search, color: 'text-amber-600 bg-amber-50' },
    { label: 'Pending Requests', value: data?.stats?.pendingRequests, sub: 'Farmer inquiries', icon: Clock, color: 'text-rose-600 bg-rose-50' },
    { label: 'Total Users', value: data?.stats?.totalUsers, sub: 'Farmers registered', icon: TrendingUp, color: 'text-emerald-600 bg-emerald-50' },
  ];

  return (
    <div className="space-y-6 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900 leading-tight">{t('admin.dashboard')}</h1>
          <p className="text-xs text-gray-500 mt-0.5">Satara District Agricultural Equipment Platform</p>
        </div>
      </div>

      {/* 6 Metric Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {stats.map(({ label, value, sub, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-2xl border border-gray-200/90 p-4 shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-gray-500 leading-tight line-clamp-1">{label}</span>
              <div className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
                <Icon size={16} />
              </div>
            </div>
            <div>
              {isLoading ? (
                <Skeleton className="h-7 w-12 mb-1" />
              ) : (
                <p className="text-2xl font-black text-gray-900 leading-none">{value ?? 0}</p>
              )}
              <p className="text-[10px] text-gray-400 font-medium mt-1">{sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Chart 1: Most Searched Equipment */}
        <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
              <Search size={16} className="text-brand-600" />
              Most Searched Machinery (सर्वाधिक शोध)
            </h2>
          </div>
          {isLoading ? (
            <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-6 w-full" />)}</div>
          ) : data?.charts?.mostSearchedEquipment && data.charts.mostSearchedEquipment.length > 0 ? (
            <div className="space-y-2.5">
              {(() => {
                const list = data.charts.mostSearchedEquipment;
                const maxCount = list[0]?.count || 1;
                return list.map((item: any, idx: number) => {
                  const pct = Math.round((item.count / maxCount) * 100);
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
                        <span className="capitalize">{item.query}</span>
                        <span className="text-brand-700 font-bold">{item.count} searches</span>
                      </div>
                      <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-brand-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          ) : (
            <p className="text-xs text-gray-400 py-6 text-center">Search log data will appear here</p>
          )}
        </div>

        {/* Chart 2: Searches by Satara Taluka */}
        <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
              <MapPin size={16} className="text-purple-600" />
              Demand by Taluka (तालुकानिहाय मागणी)
            </h2>
          </div>
          {isLoading ? (
            <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-6 w-full" />)}</div>
          ) : data?.charts?.searchesByTaluka && data.charts.searchesByTaluka.length > 0 ? (
            <div className="space-y-2.5">
              {(() => {
                const list = data.charts.searchesByTaluka;
                const maxCount = list[0]?.count || 1;
                return list.map((item: any, idx: number) => {
                  const pct = Math.round((item.count / maxCount) * 100);
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
                        <span>{item.talukaName}</span>
                        <span className="text-purple-700 font-bold">{item.count}</span>
                      </div>
                      <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-purple-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          ) : (
            <p className="text-xs text-gray-400 py-6 text-center">Taluka activity will appear here</p>
          )}
        </div>

        {/* Chart 3: Zero Result Searches (Missing Equipment Demand) */}
        <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-900 text-sm flex items-center gap-1.5 text-rose-900">
              <AlertTriangle size={16} className="text-rose-600" />
              Missing Supply (शून्य निकाल — मागणी असलेली यंत्रे)
            </h2>
          </div>
          {isLoading ? (
            <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-6 w-full" />)}</div>
          ) : data?.charts?.zeroResultSearches?.length ? (
            <div className="space-y-2">
              {data.charts.zeroResultSearches.map((item: any, idx: number) => (
                <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-rose-50 border border-rose-100 text-xs font-semibold text-rose-900">
                  <span className="capitalize">{item.query}</span>
                  <span className="bg-white px-2 py-0.5 rounded-md border border-rose-200 font-bold">{item.count} missed</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-400 py-6 text-center">No missing supply recorded</p>
          )}
        </div>

        {/* Chart 4: Category Distribution */}
        <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
              <Layers size={16} className="text-amber-600" />
              Category Inventory Distribution (यंत्र साठा)
            </h2>
          </div>
          {isLoading ? (
            <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-6 w-full" />)}</div>
          ) : data?.charts?.categoryDistribution && data.charts.categoryDistribution.length > 0 ? (
            <div className="space-y-2.5">
              {(() => {
                const list = data.charts.categoryDistribution;
                const maxCount = Math.max(...list.map((c: any) => c.count), 1);
                return list.map((item: any, idx: number) => {
                  const pct = Math.round((item.count / maxCount) * 100);
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
                        <span>{item.categoryName}</span>
                        <span className="text-soil-800 font-bold">{item.count} units</span>
                      </div>
                      <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-soil-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          ) : (
            <p className="text-xs text-gray-400 py-6 text-center">Category distribution will appear here</p>
          )}
        </div>

        {/* Chart 5: Unmet Demand / Frequently Requested Equipment */}
        <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs space-y-4 md:col-span-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                <Sparkles size={16} />
              </div>
              <div>
                <h2 className="font-bold text-gray-900 text-sm">
                  Unmet Equipment Demand (शेतकऱ्यांनी विनंती केलेली यंत्रे)
                </h2>
                <p className="text-[11px] text-gray-500">
                  Equipment requested by farmers that need local supplier onboarding
                </p>
              </div>
            </div>
            <Link
              to="/admin/requests"
              className="text-xs font-bold text-brand-700 hover:text-brand-800"
            >
              {t('buttons.see_all')} →
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-6 w-full" />)}</div>
          ) : (data?.charts as any)?.frequentlyRequestedEquipment?.length ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(data?.charts as any)?.frequentlyRequestedEquipment?.map((item: any, idx: number) => (
                <div
                  key={idx}
                  className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3.5 flex items-center justify-between"
                >
                  <div className="space-y-0.5 min-w-0 pr-2">
                    <span className="font-bold text-gray-900 text-sm block truncate capitalize">
                      {item.equipmentName}
                    </span>
                    <span className="text-[11px] text-amber-800 font-semibold flex items-center gap-1">
                      <Clock size={11} />
                      {item.pendingCount} pending requests
                    </span>
                  </div>
                  <span className="h-8 min-w-8 px-2 rounded-xl bg-amber-200/80 text-amber-900 font-black text-sm flex items-center justify-center shrink-0">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-400 py-4 text-center">
              No farmer equipment requests recorded yet
            </p>
          )}
        </div>
      </div>

      {/* Contact Analytics Section */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Contact Summary: Calls vs WhatsApp */}
        <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
              <Phone size={16} className="text-brand-600" />
              {t('admin.contact_analytics')}
            </h2>
          </div>
          {contactLoading ? (
            <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-6 w-full" />)}</div>
          ) : contactData ? (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gray-50 rounded-xl p-3 text-center border border-gray-100">
                  <p className="text-2xl font-black text-gray-900">{contactData.totalContacts ?? 0}</p>
                  <p className="text-[10px] font-semibold text-gray-500 mt-0.5">{t('admin.total_contacts')}</p>
                </div>
                <div className="bg-brand-50 rounded-xl p-3 text-center border border-brand-100">
                  <p className="text-2xl font-black text-brand-700">{contactData.callCount ?? 0}</p>
                  <p className="text-[10px] font-semibold text-brand-600 mt-0.5">{t('admin.calls')}</p>
                </div>
                <div className="bg-emerald-50 rounded-xl p-3 text-center border border-emerald-100">
                  <p className="text-2xl font-black text-emerald-700">{contactData.whatsappCount ?? 0}</p>
                  <p className="text-[10px] font-semibold text-emerald-600 mt-0.5">{t('admin.whatsapp_contacts')}</p>
                </div>
              </div>

              {/* Recent Contacts Timeline */}
              {contactData.recentContacts?.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-gray-600">{t('admin.recent_contacts')}</h3>
                  {contactData.recentContacts.slice(0, 5).map((c: any, idx: number) => (
                    <div key={idx} className="flex items-center gap-2.5 text-xs p-2 rounded-lg bg-gray-50 border border-gray-100">
                      <div className={`h-6 w-6 rounded-full flex items-center justify-center shrink-0 ${
                        c.contactType === 'whatsapp' ? 'bg-emerald-100 text-emerald-700' : 'bg-brand-100 text-brand-700'
                      }`}>
                        {c.contactType === 'whatsapp' ? <MessageCircle size={12} /> : <Phone size={12} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="font-bold text-gray-800 truncate block">
                          {c.supplierId?.supplierName || 'Supplier'}
                        </span>
                        <span className="text-[10px] text-gray-400">
                          {c.equipmentId?.name?.mr || c.equipmentId?.name?.en || ''}
                        </span>
                      </div>
                      <span className="text-[10px] text-gray-400 shrink-0">
                        {new Date(c.timestamp).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-gray-400 py-6 text-center">{t('admin.no_contact_data')}</p>
          )}
        </div>

        {/* Top Contacted Suppliers */}
        <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-900 text-sm flex items-center gap-1.5">
              <Users size={16} className="text-blue-600" />
              {t('admin.top_contacted_suppliers')}
            </h2>
          </div>
          {contactLoading ? (
            <div className="space-y-2">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-6 w-full" />)}</div>
          ) : contactData?.topContactedSuppliers?.length > 0 ? (
            <div className="space-y-2.5">
              {(() => {
                const list = contactData.topContactedSuppliers;
                const maxCount = list[0]?.count || 1;
                return list.map((item: any, idx: number) => {
                  const pct = Math.round((item.count / maxCount) * 100);
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-semibold text-gray-700">
                        <span className="truncate">{item.supplierName || `Supplier ${idx + 1}`}</span>
                        <span className="text-blue-700 font-bold shrink-0">{item.count} {t('admin.contacts_label')}</span>
                      </div>
                      <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          ) : (
            <p className="text-xs text-gray-400 py-6 text-center">{t('admin.no_contact_data')}</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 2. SUPPLIERS MANAGEMENT PAGE
// ============================================================================
export function AdminSuppliersPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [confirmData, setConfirmData] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  }>({ isOpen: false, title: '', message: '', onConfirm: async () => {} });

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'suppliers', page, search],
    queryFn: () => supplierService.listAdmin({ page, limit: 15, search }),
  });

  const suppliers = data?.data || [];
  const pagination = data?.pagination;

  const handleSaveSupplier = async (payload: any) => {
    if (selectedSupplier) {
      await supplierService.update(selectedSupplier._id, payload);
      toast.success('Supplier updated successfully');
    } else {
      await supplierService.create(payload);
      toast.success('Supplier created successfully');
    }
    queryClient.invalidateQueries({ queryKey: ['admin', 'suppliers'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
  };

  const handleToggleActive = (supplier: Supplier) => {
    const isCurrentlyActive = supplier.active !== false;
    setConfirmData({
      isOpen: true,
      title: isCurrentlyActive ? 'Deactivate Supplier' : 'Activate Supplier',
      message: isCurrentlyActive
        ? `Are you sure you want to deactivate "${supplier.supplierName}"? Their equipment will be hidden from public searches.`
        : `Are you sure you want to activate "${supplier.supplierName}"?`,
      onConfirm: async () => {
        await supplierService.update(supplier._id, { active: !isCurrentlyActive });
        toast.success(isCurrentlyActive ? 'Supplier deactivated' : 'Supplier activated');
        queryClient.invalidateQueries({ queryKey: ['admin', 'suppliers'] });
        setConfirmData((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  const handleVerifySupplier = (supplier: Supplier) => {
    setConfirmData({
      isOpen: true,
      title: 'Verify Supplier (विश्वासू पुरवठादार)',
      message: `Mark "${supplier.supplierName}" as a Verified Supplier? This will award the prominent Verified badge across KrushiRent.`,
      onConfirm: async () => {
        await supplierService.updateStatus(supplier._id, 'Verified', true);
        toast.success('Supplier verified successfully');
        queryClient.invalidateQueries({ queryKey: ['admin', 'suppliers'] });
        setConfirmData((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  const handleSuspendSupplier = (supplier: Supplier) => {
    setConfirmData({
      isOpen: true,
      title: 'Suspend Supplier (निलंबित करा)',
      message: `Are you sure you want to suspend "${supplier.supplierName}"? Their machinery will be hidden from searches and their verification will be revoked.`,
      onConfirm: async () => {
        await supplierService.updateStatus(supplier._id, 'Suspended', false);
        toast.success('Supplier suspended');
        queryClient.invalidateQueries({ queryKey: ['admin', 'suppliers'] });
        setConfirmData((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  const handleSetPendingSupplier = (supplier: Supplier) => {
    setConfirmData({
      isOpen: true,
      title: 'Set to Pending Verification',
      message: `Reset verification status of "${supplier.supplierName}" to Pending?`,
      onConfirm: async () => {
        await supplierService.updateStatus(supplier._id, 'Pending');
        toast.success('Supplier set to Pending');
        queryClient.invalidateQueries({ queryKey: ['admin', 'suppliers'] });
        setConfirmData((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  const columns: Column<Supplier>[] = [
    {
      header: 'Supplier / Business',
      accessor: (s) => (
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-gray-900">{s.supplierName}</span>
            {(s.verified || s.verificationStatus === 'Verified') && (
              <ShieldCheck size={14} className="text-emerald-600" />
            )}
          </div>
          <span className="text-[11px] text-gray-500 font-medium">{s.ownerName}</span>
        </div>
      ),
    },
    {
      header: 'Contact',
      accessor: (s) => (
        <div className="space-y-0.5">
          <div className="flex items-center gap-1 text-gray-800 font-mono">
            <Phone size={12} className="text-gray-400" />
            {s.phone}
          </div>
          {s.whatsappNumber && (
            <div className="flex items-center gap-1 text-[#1da851] text-[11px] font-mono">
              <MessageCircle size={12} />
              {s.whatsappNumber}
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Location (Satara)',
      accessor: (s) => {
        const village = s.village ? tl(s.village.villageName, 'mr') || s.village.village : '';
        const taluka = s.taluka ? tl(s.taluka.talukaName, 'mr') : '';
        return (
          <div className="text-xs">
            <span className="font-semibold text-gray-800">{village || '—'}</span>
            <span className="text-gray-400 block text-[10px]">{taluka}</span>
          </div>
        );
      },
    },
    {
      header: 'Status',
      accessor: (s) => {
        const vStatus = s.verificationStatus || (s.verified ? 'Verified' : 'Pending');
        return (
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              {vStatus === 'Verified' ? (
                <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider">
                  <ShieldCheck size={11} className="text-emerald-700" />
                  Verified
                </span>
              ) : vStatus === 'Suspended' ? (
                <span className="inline-flex items-center gap-1 bg-rose-100 text-rose-800 border border-rose-300 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider">
                  <AlertTriangle size={11} className="text-rose-700" />
                  Suspended
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 border border-amber-300 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider">
                  <Clock size={11} className="text-amber-700" />
                  Pending
                </span>
              )}
            </div>
            <span
              className={`text-[9px] font-bold uppercase tracking-wider ${
                s.active !== false ? 'text-green-700' : 'text-gray-400'
              }`}
            >
              {s.active !== false ? '● Active' : '○ Inactive'}
            </span>
          </div>
        );
      },
    },
    {
      header: 'Actions',
      className: 'text-right',
      accessor: (s) => {
        const vStatus = s.verificationStatus || (s.verified ? 'Verified' : 'Pending');
        return (
          <div className="flex items-center justify-end gap-1">
            <button
              onClick={() => {
                setSelectedSupplier(s);
                setIsModalOpen(true);
              }}
              className="p-1.5 rounded-lg text-gray-500 hover:text-brand-600 hover:bg-gray-100"
              title="Edit Supplier"
            >
              <Edit2 size={15} />
            </button>

            {vStatus !== 'Verified' ? (
              <button
                onClick={() => handleVerifySupplier(s)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                title="Verify Supplier (Prominent Badge)"
              >
                <ShieldCheck size={15} />
              </button>
            ) : (
              <button
                onClick={() => handleSetPendingSupplier(s)}
                className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors"
                title="Remove Verification (Set to Pending)"
              >
                <ShieldCheck size={15} />
              </button>
            )}

            {vStatus !== 'Suspended' ? (
              <button
                onClick={() => handleSuspendSupplier(s)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                title="Suspend Supplier"
              >
                <AlertTriangle size={15} />
              </button>
            ) : (
              <button
                onClick={() => handleVerifySupplier(s)}
                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors"
                title="Unsuspend / Verify"
              >
                <CheckCircle size={15} />
              </button>
            )}

            <button
              onClick={() => handleToggleActive(s)}
              className={`p-1.5 rounded-lg ${
                s.active !== false ? 'text-gray-400 hover:text-rose-500 hover:bg-gray-100' : 'text-green-600 hover:bg-green-50'
              }`}
              title={s.active !== false ? 'Deactivate' : 'Activate'}
            >
              {s.active !== false ? <XCircle size={15} /> : <CheckCircle size={15} />}
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900 leading-tight">{t('admin.suppliers')}</h1>
          <p className="text-xs text-gray-500 mt-0.5">Manage agricultural machinery owners & suppliers</p>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={suppliers}
        isLoading={isLoading}
        searchPlaceholder="Search supplier name, owner, or phone..."
        searchQuery={search}
        onSearchChange={(q) => {
          setSearch(q);
          setPage(1);
        }}
        headerAction={
          <button
            onClick={() => {
              setSelectedSupplier(null);
              setIsModalOpen(true);
            }}
            className="btn-primary text-xs font-bold py-2 px-3.5 inline-flex items-center gap-1.5 shadow-2xs"
          >
            <Plus size={15} /> Add Supplier
          </button>
        }
        pagination={
          pagination
            ? {
                page: pagination.page,
                totalPages: pagination.totalPages,
                total: pagination.total,
                onPageChange: setPage,
              }
            : undefined
        }
      />

      <SupplierModal
        isOpen={isModalOpen}
        supplier={selectedSupplier}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedSupplier(null);
        }}
        onSave={handleSaveSupplier}
      />

      <ConfirmDialog
        isOpen={confirmData.isOpen}
        title={confirmData.title}
        message={confirmData.message}
        onConfirm={confirmData.onConfirm}
        onCancel={() => setConfirmData((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}

// ============================================================================
// 3. EQUIPMENT MANAGEMENT PAGE
// ============================================================================
export function AdminEquipmentPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(null);
  const [confirmData, setConfirmData] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  }>({ isOpen: false, title: '', message: '', onConfirm: async () => {} });

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'equipment', page, search],
    queryFn: () => equipmentService.listAdmin({ page, limit: 15, search }),
  });

  const equipmentList = data?.data || [];
  const pagination = data?.pagination;

  const handleSaveEquipment = async (payload: any) => {
    if (selectedEquipment) {
      await equipmentService.update(selectedEquipment._id, payload);
      toast.success('Equipment updated successfully');
    } else {
      await equipmentService.create(payload);
      toast.success('Equipment created successfully');
    }
    queryClient.invalidateQueries({ queryKey: ['admin', 'equipment'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
  };

  const handleToggleActive = (eq: Equipment) => {
    const isCurrentlyActive = eq.active !== false;
    setConfirmData({
      isOpen: true,
      title: isCurrentlyActive ? 'Deactivate Listing' : 'Activate Listing',
      message: isCurrentlyActive
        ? `Are you sure you want to deactivate "${tl(eq.name, 'en')}"? It will no longer appear in search results.`
        : `Are you sure you want to activate "${tl(eq.name, 'en')}"?`,
      onConfirm: async () => {
        await equipmentService.update(eq._id, { active: !isCurrentlyActive });
        toast.success(isCurrentlyActive ? 'Listing deactivated' : 'Listing activated');
        queryClient.invalidateQueries({ queryKey: ['admin', 'equipment'] });
        setConfirmData((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  const columns: Column<Equipment>[] = [
    {
      header: 'Equipment',
      accessor: (eq) => (
        <div className="flex items-center gap-3">
          {eq.images?.[0] ? (
            <img src={eq.images[0]} alt="" className="h-10 w-10 object-cover rounded-lg border shrink-0" />
          ) : (
            <div className="h-10 w-10 bg-brand-50 rounded-lg flex items-center justify-center text-brand-600 shrink-0">
              <Tractor size={18} />
            </div>
          )}
          <div>
            <span className="font-bold text-gray-900 block">{tl(eq.name, 'mr')}</span>
            <span className="text-[11px] text-gray-500">{tl(eq.name, 'en')}</span>
          </div>
        </div>
      ),
    },
    {
      header: 'Category & Brand',
      accessor: (eq) => (
        <div>
          <span className="inline-flex items-center gap-1 font-semibold text-gray-800">
            <Tag size={12} className="text-brand-600" />
            {tl(eq.categoryId?.name, 'en')}
          </span>
          <span className="block text-[11px] text-gray-500 font-medium">{eq.brand || '—'}</span>
        </div>
      ),
    },
    {
      header: 'Supplier',
      accessor: (eq) => {
        const s: any = eq.supplierId;
        return (
          <div>
            <span className="font-semibold text-gray-900 block">{s?.supplierName || '—'}</span>
            <span className="text-[11px] text-gray-500">{s?.ownerName}</span>
          </div>
        );
      },
    },
    {
      header: 'Pricing & Status',
      accessor: (eq) => (
        <div className="space-y-1">
          <span className="font-bold text-soil-900 block text-xs">{formatPrice(eq)}</span>
          <AvailabilityBadge availability={eq.availability} />
        </div>
      ),
    },
    {
      header: 'Listing',
      accessor: (eq) => (
        <span
          className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
            eq.active !== false ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'
          }`}
        >
          {eq.active !== false ? 'Active' : 'Deactivated'}
        </span>
      ),
    },
    {
      header: 'Actions',
      className: 'text-right',
      accessor: (eq) => (
        <div className="flex items-center justify-end gap-1.5">
          <button
            onClick={() => {
              setSelectedEquipment(eq);
              setIsModalOpen(true);
            }}
            className="p-1.5 rounded-lg text-gray-500 hover:text-brand-600 hover:bg-gray-100"
            title="Edit Equipment"
          >
            <Edit2 size={15} />
          </button>
          <button
            onClick={() => handleToggleActive(eq)}
            className={`p-1.5 rounded-lg ${
              eq.active !== false ? 'text-red-500 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'
            }`}
            title={eq.active !== false ? 'Deactivate' : 'Activate'}
          >
            {eq.active !== false ? <XCircle size={15} /> : <CheckCircle size={15} />}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900 leading-tight">{t('admin.equipment')}</h1>
          <p className="text-xs text-gray-500 mt-0.5">Agricultural machinery catalog & supplier equipment</p>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={equipmentList}
        isLoading={isLoading}
        searchPlaceholder="Search equipment name, brand, or keywords..."
        searchQuery={search}
        onSearchChange={(q) => {
          setSearch(q);
          setPage(1);
        }}
        headerAction={
          <button
            onClick={() => {
              setSelectedEquipment(null);
              setIsModalOpen(true);
            }}
            className="btn-primary text-xs font-bold py-2 px-3.5 inline-flex items-center gap-1.5 shadow-2xs"
          >
            <Plus size={15} /> Add Equipment
          </button>
        }
        pagination={
          pagination
            ? {
                page: pagination.page,
                totalPages: pagination.totalPages,
                total: pagination.total,
                onPageChange: setPage,
              }
            : undefined
        }
      />

      <EquipmentModal
        isOpen={isModalOpen}
        equipment={selectedEquipment}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedEquipment(null);
        }}
        onSave={handleSaveEquipment}
      />

      <ConfirmDialog
        isOpen={confirmData.isOpen}
        title={confirmData.title}
        message={confirmData.message}
        onConfirm={confirmData.onConfirm}
        onCancel={() => setConfirmData((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}

// ============================================================================
// 4. CATEGORIES MANAGEMENT PAGE
// ============================================================================
export function AdminCategoriesPage() {
  const { t } = useTranslation();
  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: categoryService.list,
  });

  const columns: Column<EquipmentCategory>[] = [
    {
      header: 'Category',
      accessor: (c) => (
        <div className="font-bold text-gray-900">
          <span>{tl(c.name, 'mr')}</span>
          <span className="text-gray-400 font-normal text-[11px] block">{tl(c.name, 'en')}</span>
        </div>
      ),
    },
    {
      header: 'Slug',
      accessor: (c) => <code className="bg-gray-100 px-2 py-0.5 rounded text-xs">{c.slug}</code>,
    },
    {
      header: 'Icon',
      accessor: (c) => <span className="font-mono text-xs">{c.icon || '—'}</span>,
    },
    {
      header: 'Order',
      accessor: (c) => <span className="font-bold text-gray-700">{c.sortOrder}</span>,
    },
    {
      header: 'Status',
      accessor: (c) => (
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${c.active !== false ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'}`}>
          {c.active !== false ? 'Active' : 'Inactive'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5 pb-12">
      <h1 className="text-2xl font-black text-gray-900 leading-tight">{t('admin.categories')}</h1>
      <DataTable columns={columns} data={categories} isLoading={isLoading} />
    </div>
  );
}

// ============================================================================
// 5. LOCATIONS MANAGEMENT PAGE (Satara Talukas & Villages)
// ============================================================================
export function AdminLocationsPage() {
  const { t } = useTranslation();
  const { data: talukas = [], isLoading } = useQuery({
    queryKey: ['talukas'],
    queryFn: locationService.listTalukas,
  });

  const columns: Column<Location>[] = [
    {
      header: 'Taluka Name',
      accessor: (loc) => (
        <div>
          <span className="font-bold text-gray-900">{tl(loc.talukaName, 'mr')}</span>
          <span className="text-gray-500 text-[11px] block">{tl(loc.talukaName, 'en')}</span>
        </div>
      ),
    },
    {
      header: 'District',
      accessor: () => <span className="font-semibold text-gray-700">Satara (सातारा)</span>,
    },
    {
      header: 'Coordinates (GPS)',
      accessor: (loc) => (
        <code className="text-[11px] bg-gray-50 px-2 py-1 rounded border border-gray-200">
          [{loc.coordinates?.coordinates?.join(', ')}]
        </code>
      ),
    },
  ];

  return (
    <div className="space-y-5 pb-12">
      <h1 className="text-2xl font-black text-gray-900 leading-tight">{t('admin.locations')}</h1>
      <p className="text-xs text-gray-500 -mt-3">Satara District Talukas & Geographic Coordinates</p>
      <DataTable columns={columns} data={talukas} isLoading={isLoading} />
    </div>
  );
}

// ============================================================================
// 6. REQUESTS MANAGEMENT PAGE (Farmer Equipment Requests)
// ============================================================================
export function AdminRequestsPage() {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const { data: requestResult, isLoading } = useQuery({
    queryKey: ['admin', 'requests'],
    queryFn: () => requestService.list({ limit: 100 }),
  });

  const allRequests = requestResult?.data || [];

  const filteredRequests = allRequests.filter((r: any) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      const name = (r.equipmentName || '').toLowerCase();
      const farmer = (r.userName || '').toLowerCase();
      const phone = (r.userPhone || '').toLowerCase();
      const village = (tl(r.village?.villageName, lang) || r.village?.village || '').toLowerCase();
      const taluka = (tl(r.taluka?.talukaName, lang) || r.taluka?.taluka || '').toLowerCase();
      return name.includes(term) || farmer.includes(term) || phone.includes(term) || village.includes(term) || taluka.includes(term);
    }
    return true;
  });

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await requestService.updateStatus(id, status);
      toast.success(`Request status updated to ${status}`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'requests'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    } catch {
      toast.error('Failed to update request status');
    }
  };

  const pendingCount = allRequests.filter((r: any) => r.status === 'pending').length;
  const contactedCount = allRequests.filter((r: any) => r.status === 'contacted').length;
  const resolvedCount = allRequests.filter((r: any) => r.status === 'resolved' || r.status === 'fulfilled').length;
  const closedCount = allRequests.filter((r: any) => r.status === 'closed' || r.status === 'rejected').length;

  const columns: Column<EquipmentRequest>[] = [
    {
      header: 'Requested Equipment',
      accessor: (r) => (
        <div className="space-y-0.5">
          <span className="font-bold text-gray-900 block text-sm">{r.equipmentName}</span>
          {r.description && (
            <span className="text-[11px] text-gray-500 line-clamp-2 leading-tight">
              {r.description}
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Village & Taluka (Satara)',
      accessor: (r: any) => {
        const vName = r.village ? tl(r.village.villageName, lang) || r.village.village : '';
        const tName = r.taluka ? tl(r.taluka.talukaName, lang) || r.taluka.taluka : '';
        const loc = [vName, tName].filter(Boolean).join(', ');
        return (
          <div className="flex items-center gap-1.5 text-xs text-gray-700">
            <MapPin size={13} className="text-brand-600 shrink-0" />
            <span className="font-semibold">{loc || 'Satara District'}</span>
          </div>
        );
      },
    },
    {
      header: 'Farmer Contact',
      accessor: (r) => (
        <div className="space-y-0.5">
          <span className="font-semibold text-gray-900 block text-xs">
            {r.userName || 'Farmer (Anonymous)'}
          </span>
          {r.userPhone ? (
            <a
              href={`tel:+91${r.userPhone}`}
              className="text-xs font-mono font-bold text-brand-700 hover:text-brand-800 flex items-center gap-1"
            >
              <Phone size={11} />
              {r.userPhone}
            </a>
          ) : (
            <span className="text-[11px] text-gray-400">No phone provided</span>
          )}
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: (r) => (
        <select
          value={r.status}
          onChange={(e) => handleUpdateStatus(r._id, e.target.value)}
          className={`text-xs font-bold px-2.5 py-1.5 rounded-xl border cursor-pointer transition-all outline-none ${
            r.status === 'pending'
              ? 'bg-amber-50 text-amber-800 border-amber-300'
              : r.status === 'contacted'
              ? 'bg-blue-50 text-blue-800 border-blue-300'
              : r.status === 'resolved' || r.status === 'fulfilled'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
              : 'bg-gray-100 text-gray-700 border-gray-300'
          }`}
        >
          <option value="pending">⏳ Pending</option>
          <option value="contacted">📞 Contacted</option>
          <option value="resolved">✅ Resolved</option>
          <option value="closed">🔒 Closed</option>
        </select>
      ),
    },
    {
      header: 'Date',
      accessor: (r) => (
        <span className="text-xs text-gray-500 font-medium whitespace-nowrap">
          {new Date(r.createdAt).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-gray-900 leading-tight">
            {t('admin.requests')}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Unmet machinery demands requested by Satara farmers
          </p>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {[
          { key: 'all', label: 'All Requests', count: allRequests.length },
          { key: 'pending', label: 'Pending', count: pendingCount, color: 'text-amber-700 bg-amber-100' },
          { key: 'contacted', label: 'Contacted', count: contactedCount, color: 'text-blue-700 bg-blue-100' },
          { key: 'resolved', label: 'Resolved', count: resolvedCount, color: 'text-emerald-700 bg-emerald-100' },
          { key: 'closed', label: 'Closed', count: closedCount, color: 'text-gray-700 bg-gray-200' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 shrink-0 transition-all ${
              statusFilter === tab.key
                ? 'bg-gray-900 text-white shadow-xs'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`px-1.5 py-0.2 rounded-md text-[10px] font-black ${
                statusFilter === tab.key ? 'bg-white/20 text-white' : tab.color || 'bg-gray-100 text-gray-700'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Search Input */}
      <div className="max-w-md">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Filter by equipment name, farmer, phone, or location..."
          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100 bg-white"
        />
      </div>

      <DataTable
        columns={columns}
        data={filteredRequests}
        isLoading={isLoading}
        emptyTitle="No equipment requests matching this filter"
      />
    </div>
  );
}

// ============================================================================
// 7. ANALYTICS PAGE
// ============================================================================
export { AdminAnalyticsPage } from './AdminAnalyticsPage';

// ============================================================================
// 8. IMPORT DATA PAGE
// ============================================================================
export function AdminImportPage() {
  const { t } = useTranslation();

  // ---- State Machine: 'upload' → 'preview' → 'result' ----
  const [stage, setStage] = useState<'upload' | 'preview' | 'result'>('upload');
  const [fileType, setFileType] = useState<'xlsx' | 'xls' | 'csv' | 'pdf'>('xlsx');
  const [numPages, setNumPages] = useState(1);
  const [averageConfidence, setAverageConfidence] = useState<number | null>(null);
  const [unparseable, setUnparseable] = useState(false);
  const [unparseableMessage, setUnparseableMessage] = useState('');
  const [rawTextSample, setRawTextSample] = useState('');
  const [selectedSnippet, setSelectedSnippet] = useState<string | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isRevalidating, setIsRevalidating] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [importLogId, setImportLogId] = useState('');
  const [rows, setRows] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalRows: 0, validRows: 0, invalidRows: 0, duplicateRows: 0 });
  const [result, setResult] = useState<any>(null);
  const [filter, setFilter] = useState<'all' | 'valid' | 'invalid' | 'duplicate' | 'low_confidence'>('all');
  const [editingRow, setEditingRow] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ---- Import History ----
  const [showHistory, setShowHistory] = useState(false);
  const { data: historyData, isLoading: historyLoading, refetch: refetchHistory } = useQuery({
    queryKey: ['import-history'],
    queryFn: () => importService.getHistory(),
    enabled: showHistory,
  });

  // ---- Expected Columns Reference ----
  const EXPECTED_COLUMNS = [
    'Supplier Name', 'Owner Name', 'Phone', 'WhatsApp',
    'Village', 'Taluka', 'Equipment Name', 'Brand',
    'Model', 'Category', 'Pricing Type', 'Estimated Price', 'Availability',
  ];

  const EDITABLE_FIELDS = [
    { key: 'supplierName', label: 'Supplier Name' },
    { key: 'ownerName', label: 'Owner Name' },
    { key: 'phone', label: 'Phone' },
    { key: 'whatsapp', label: 'WhatsApp' },
    { key: 'village', label: 'Village' },
    { key: 'taluka', label: 'Taluka' },
    { key: 'equipmentName', label: 'Equipment' },
    { key: 'brand', label: 'Brand' },
    { key: 'model', label: 'Model' },
    { key: 'category', label: 'Category' },
    { key: 'pricingType', label: 'Pricing Type' },
    { key: 'estimatedPrice', label: 'Price' },
    { key: 'availability', label: 'Availability' },
  ];

  // ---- File Upload Handler (Excel, CSV, PDF) ----
  const handleFile = async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (!ext || !['xlsx', 'xls', 'csv', 'pdf'].includes(ext)) {
      toast.error('Unsupported format. Use .xlsx, .xls, .csv, or .pdf');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File too large. Maximum 10MB.');
      return;
    }

    setFileType(ext as any);
    setIsUploading(true);
    try {
      const data = await importService.upload(file);

      if (data.unparseable) {
        setUnparseable(true);
        setUnparseableMessage(data.message || t('admin.import_unparseable_desc'));
        setRawTextSample(data.rawTextSample || '');
        setStage('preview');
        setRows([]);
        return;
      }

      setUnparseable(false);
      setImportLogId(data.importLogId || '');
      setNumPages(data.numPages || 1);
      setAverageConfidence(data.averageConfidence ?? null);
      setRows(data.rows || []);
      setStats({
        totalRows: data.totalRows || 0,
        validRows: data.validRows || 0,
        invalidRows: data.invalidRows || 0,
        duplicateRows: data.duplicateRows || 0,
      });
      setStage('preview');
      toast.success(
        ext === 'pdf'
          ? `PDF Extracted: ${data.totalRows} records (${data.averageConfidence || 75}% confidence)`
          : `${data.totalRows} rows parsed — ${data.validRows} valid`
      );
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to parse file');
    } finally {
      setIsUploading(false);
    }
  };

  // ---- Drag & Drop Handlers ----
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };
  const handleDragLeave = () => setIsDragging(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };
  const handleBrowse = () => fileInputRef.current?.click();
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = '';
  };

  // ---- Edit Row ----
  const startEdit = (row: any) => {
    setEditingRow(row.rowIndex);
    setEditForm({ ...row });
  };
  const cancelEdit = () => {
    setEditingRow(null);
    setEditForm({});
  };
  const recomputeStats = (nextRows: any[]) => {
    setStats({
      totalRows: nextRows.length,
      validRows: nextRows.filter((r) => r.valid && !r.isDuplicate).length,
      invalidRows: nextRows.filter((r) => !r.valid).length,
      duplicateRows: nextRows.filter((r) => r.isDuplicate).length,
    });
  };

  const saveEdit = () => {
    const updatedRows = rows.map((r) =>
      r.rowIndex === editingRow
        ? {
            ...r,
            ...editForm,
            errors: [],
            valid: true,
            confidenceScore: Math.max(r.confidenceScore || 70, 85),
            confidenceLevel: 'high',
          }
        : r
    );
    setRows(updatedRows);
    recomputeStats(updatedRows);
    setEditingRow(null);
    setEditForm({});
    toast.success('Row updated — click Check again to validate against database');
  };

  // ---- Delete Row ----
  const handleDeleteRow = (rowIndex: number) => {
    const updatedRows = rows.filter((r) => r.rowIndex !== rowIndex);
    setRows(updatedRows);
    recomputeStats(updatedRows);
    toast.success('Row removed');
  };

  // ---- Add Manual Blank Row ----
  const handleAddManualRow = () => {
    const nextIndex = rows.length > 0 ? Math.max(...rows.map((r) => r.rowIndex)) + 1 : 1;
    const newRow = {
      rowIndex: nextIndex,
      supplierName: '',
      ownerName: '',
      phone: '',
      whatsapp: '',
      village: 'Satara',
      taluka: 'Satara',
      equipmentName: '',
      brand: '',
      model: '',
      category: 'Tractor',
      pricingType: 'per_hour',
      estimatedPrice: '',
      availability: 'available',
      valid: false,
      errors: [{ field: 'supplierName', reason: 'Please fill in details' }],
      confidenceScore: 100,
      confidenceLevel: 'high',
    };
    setRows((prev) => [newRow, ...prev]);
    setEditingRow(nextIndex);
    setEditForm(newRow);
    setUnparseable(false);
  };

  // ---- Re-validate ----
  const handleRevalidate = async () => {
    setIsRevalidating(true);
    try {
      const plainRows = rows.map(
        ({
          valid: _valid,
          errors: _errors,
          isDuplicate: _isDuplicate,
          duplicateType: _duplicateType,
          resolvedVillageId: _resolvedVillageId,
          resolvedTalukaId: _resolvedTalukaId,
          resolvedCategoryId: _resolvedCategoryId,
          resolvedSupplierId: _resolvedSupplierId,
          confidenceScore: _confidenceScore,
          confidenceLevel: _confidenceLevel,
          rawSnippet: _rawSnippet,
          ...rest
        }) => rest
      );
      const data = await importService.revalidate(plainRows, importLogId);
      setRows(data.rows);
      setStats({
        totalRows: data.totalRows,
        validRows: data.validRows,
        invalidRows: data.invalidRows,
        duplicateRows: data.duplicateRows,
      });
      toast.success(`Re-validated: ${data.validRows} valid, ${data.invalidRows} invalid`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Re-validation failed');
    } finally {
      setIsRevalidating(false);
    }
  };

  // ---- Confirm Import ----
  const handleConfirm = async () => {
    setIsConfirming(true);
    try {
      const data = await importService.confirm(rows, importLogId);
      setResult(data);
      setStage('result');
      refetchHistory();
      toast.success(t('admin.import_success'));
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Import failed');
    } finally {
      setIsConfirming(false);
    }
  };

  // ---- Download Template ----
  const handleDownloadTemplate = () => {
    const headers = EXPECTED_COLUMNS;
    const sampleRow = [
      'Ganesh Krushi Seva',
      'Ganesh Patil',
      '9876543210',
      '9876543210',
      'Karad',
      'Karad',
      'Mahindra 575 DI Tractor',
      'Mahindra',
      '575 DI',
      'Tractors',
      'per_hour',
      '800',
      'available',
    ];
    const csvContent = headers.join(',') + '\n' + sampleRow.join(',') + '\n';
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'KrushiRent_Import_Template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // ---- Reset ----
  const resetToUpload = () => {
    setStage('upload');
    setRows([]);
    setStats({ totalRows: 0, validRows: 0, invalidRows: 0, duplicateRows: 0 });
    setResult(null);
    setImportLogId('');
    setFilter('all');
    setEditingRow(null);
    setUnparseable(false);
    setAverageConfidence(null);
  };

  // ---- Filter rows ----
  const filteredRows = rows.filter((r) => {
    if (filter === 'valid') return r.valid && !r.isDuplicate;
    if (filter === 'invalid') return !r.valid;
    if (filter === 'duplicate') return r.isDuplicate;
    if (filter === 'low_confidence') return (r.confidenceScore || 100) < 70;
    return true;
  });

  // ---- Render: UPLOAD STAGE ----
  if (stage === 'upload') {
    return (
      <div className="space-y-6 max-w-3xl pb-12">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-black text-gray-900 leading-tight">{t('admin.import')}</h1>
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="text-sm font-semibold text-brand-700 hover:text-brand-800 flex items-center gap-1.5"
          >
            <Clock size={15} />
            {t('admin.import_history')}
          </button>
        </div>

        {/* Upload Card */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-brand-100 to-soil-100 text-brand-700 flex items-center justify-center">
                <Upload size={22} />
              </div>
              <div>
                <h2 className="font-bold text-gray-900 text-base">{t('admin.import_title')}</h2>
                <p className="text-xs text-gray-500">{t('admin.import_supported_all')}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold bg-green-100 text-green-800 px-2 py-0.5 rounded-md">.XLSX</span>
              <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">.CSV</span>
              <span className="text-[10px] font-bold bg-red-100 text-red-800 px-2 py-0.5 rounded-md">.PDF</span>
            </div>
          </div>

          {/* Drag & Drop Zone */}
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={handleBrowse}
            className={`relative border-2 border-dashed rounded-2xl p-10 text-center space-y-3 transition-all cursor-pointer ${
              isDragging
                ? 'border-brand-500 bg-brand-50 scale-[1.01]'
                : 'border-gray-200 hover:border-brand-400 hover:bg-gray-50'
            }`}
          >
            {isUploading ? (
              <div className="space-y-3">
                <div className="h-10 w-10 mx-auto border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-sm font-bold text-brand-700">{t('admin.import_uploading')}</p>
              </div>
            ) : (
              <>
                <Upload size={36} className={`mx-auto transition-colors ${isDragging ? 'text-brand-500' : 'text-gray-400'}`} />
                <p className="text-sm font-bold text-gray-700">{t('admin.import_drag_drop')}</p>
                <p className="text-[11px] text-gray-400">{t('admin.import_supported_all')}</p>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.pdf"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* PDF Notice Disclaimer */}
          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5">
            <Info size={16} className="text-amber-700 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-900 leading-relaxed">
              {t('admin.import_pdf_notice')}
            </p>
          </div>

          {/* Download Template Button */}
          <button
            onClick={(e) => { e.stopPropagation(); handleDownloadTemplate(); }}
            className="text-xs font-semibold text-brand-700 hover:text-brand-900 flex items-center gap-1.5"
          >
            <FileText size={14} />
            {t('admin.import_download_template')}
          </button>

          {/* Expected Columns Reference */}
          <div className="border border-gray-100 rounded-xl p-4 bg-gray-50/50">
            <p className="text-xs font-bold text-gray-600 mb-2.5">{t('admin.import_expected_columns')}:</p>
            <div className="flex flex-wrap gap-1.5">
              {EXPECTED_COLUMNS.map((col) => (
                <span
                  key={col}
                  className="text-[11px] font-medium bg-white text-gray-600 border border-gray-200 px-2.5 py-1 rounded-lg"
                >
                  {col}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Import History */}
        {showHistory && (
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
            <h2 className="font-bold text-gray-900 text-base flex items-center gap-2">
              <Clock size={18} className="text-brand-600" />
              {t('admin.import_history')}
            </h2>
            {historyLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 rounded-xl" />
                ))}
              </div>
            ) : !historyData?.imports?.length ? (
              <p className="text-sm text-gray-400 text-center py-6">{t('admin.import_no_history')}</p>
            ) : (
              <div className="space-y-2">
                {historyData.imports.map((imp: any) => (
                  <div key={imp._id} className="border border-gray-100 rounded-xl p-3.5 flex items-center justify-between hover:bg-gray-50/50 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`h-8 w-8 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0 ${
                        imp.status === 'confirmed' ? 'bg-green-500' :
                        imp.status === 'failed' ? 'bg-red-500' : 'bg-amber-500'
                      }`}>
                        {imp.status === 'confirmed' ? <Check size={15} /> :
                         imp.status === 'failed' ? <X size={15} /> : <Clock size={15} />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold text-gray-800 truncate">{imp.filename}</p>
                          <span className="text-[10px] font-bold uppercase bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                            {imp.fileType || 'file'}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-400">
                          {new Date(imp.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] shrink-0">
                      <span className="text-green-700 font-semibold">+{imp.insertedSuppliers}S +{imp.insertedEquipment}E</span>
                      {imp.invalidRows > 0 && <span className="text-red-600 font-semibold">{imp.invalidRows} err</span>}
                      <span className={`px-2 py-0.5 rounded-full font-bold ${
                        imp.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                        imp.status === 'failed' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {t(`admin.import_status_${imp.status}`)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ---- Render: PREVIEW STAGE ----
  if (stage === 'preview') {
    return (
      <div className="space-y-5 pb-12">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-gray-900 leading-tight">{t('admin.import_preview')}</h1>
            <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
              fileType === 'pdf' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
            }`}>
              {fileType === 'pdf' ? t('admin.import_pdf_badge') : t('admin.import_excel_badge')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleAddManualRow}
              className="text-xs font-bold bg-soil-100 text-soil-800 hover:bg-soil-200 px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-colors"
            >
              <Plus size={14} />
              {t('admin.import_add_manual_row')}
            </button>
            <button
              onClick={resetToUpload}
              className="text-xs font-semibold text-gray-500 hover:text-gray-700 px-3.5 py-2 rounded-xl flex items-center gap-1.5"
            >
              <Upload size={14} />
              {t('admin.import_back_to_upload')}
            </button>
          </div>
        </div>

        {/* PDF Important Notice & Confidence Banner */}
        {fileType === 'pdf' && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle size={18} className="text-amber-700 shrink-0" />
                <p className="text-xs font-bold text-amber-900">
                  {t('admin.import_pdf_notice')}
                </p>
              </div>
              {averageConfidence !== null && (
                <div className="flex items-center gap-2 text-xs font-bold bg-white border border-amber-200 px-3 py-1 rounded-full">
                  <span className="text-gray-500">{t('admin.import_confidence')}:</span>
                  <span className={averageConfidence >= 80 ? 'text-green-700' : averageConfidence >= 50 ? 'text-amber-700' : 'text-red-700'}>
                    {averageConfidence}%
                  </span>
                </div>
              )}
            </div>
            {numPages > 1 && (
              <p className="text-[11px] text-amber-800">
                {t('admin.import_pages_extracted')}: {numPages}
              </p>
            )}
          </div>
        )}

        {/* Unparseable PDF Fallback Warning */}
        {unparseable && (
          <div className="bg-white border-2 border-dashed border-red-200 rounded-2xl p-8 text-center space-y-4">
            <div className="h-12 w-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle size={24} />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">{t('admin.import_unparseable_title')}</h2>
              <p className="text-xs text-gray-500 max-w-md mx-auto mt-1">{unparseableMessage}</p>
            </div>
            {rawTextSample && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 max-w-lg mx-auto text-left">
                <p className="text-[10px] font-bold text-gray-500 uppercase mb-1">{t('admin.import_raw_snippet')}:</p>
                <pre className="text-[11px] text-gray-700 whitespace-pre-wrap font-mono max-h-32 overflow-y-auto">{rawTextSample}</pre>
              </div>
            )}
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={handleAddManualRow}
                className="text-xs font-bold bg-brand-600 text-white px-5 py-2.5 rounded-xl hover:bg-brand-700 transition-colors flex items-center gap-1.5"
              >
                <Plus size={15} />
                {t('admin.import_add_manual_row')}
              </button>
              <button
                onClick={resetToUpload}
                className="text-xs font-bold text-gray-600 bg-gray-100 px-5 py-2.5 rounded-xl hover:bg-gray-200 transition-colors"
              >
                {t('admin.import_upload_new')}
              </button>
            </div>
          </div>
        )}

        {!unparseable && (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-white border border-gray-200 rounded-2xl p-4 text-center">
                <p className="text-2xl font-black text-gray-900">{stats.totalRows}</p>
                <p className="text-[11px] font-semibold text-gray-500 mt-0.5">{t('admin.import_total_rows')}</p>
              </div>
              <div className="bg-green-50 border border-green-200 rounded-2xl p-4 text-center">
                <p className="text-2xl font-black text-green-700">{stats.validRows}</p>
                <p className="text-[11px] font-semibold text-green-600 mt-0.5">{t('admin.import_valid_rows')}</p>
              </div>
              <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-center">
                <p className="text-2xl font-black text-red-700">{stats.invalidRows}</p>
                <p className="text-[11px] font-semibold text-red-600 mt-0.5">{t('admin.import_invalid_rows')}</p>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-center">
                <p className="text-2xl font-black text-amber-700">{stats.duplicateRows}</p>
                <p className="text-[11px] font-semibold text-amber-600 mt-0.5">{t('admin.import_duplicate_rows')}</p>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="flex items-center gap-2 flex-wrap">
              {(['all', 'valid', 'invalid', 'duplicate', 'low_confidence'] as const).map((f) => {
                if (f === 'low_confidence' && fileType !== 'pdf') return null;
                return (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`text-xs font-bold px-3.5 py-1.5 rounded-full transition-all ${
                      filter === f
                        ? f === 'valid' ? 'bg-green-600 text-white' :
                          f === 'invalid' ? 'bg-red-600 text-white' :
                          f === 'duplicate' ? 'bg-amber-600 text-white' :
                          f === 'low_confidence' ? 'bg-purple-600 text-white' :
                          'bg-gray-800 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    {f === 'low_confidence'
                      ? t('admin.import_show_low_confidence')
                      : t(`admin.import_show_${f === 'all' ? 'all' : f === 'valid' ? 'valid' : f === 'invalid' ? 'invalid' : 'duplicates'}`)}
                    <span className="ml-1.5 opacity-80">
                      ({f === 'all' ? rows.length :
                        f === 'valid' ? rows.filter((r) => r.valid && !r.isDuplicate).length :
                        f === 'invalid' ? rows.filter((r) => !r.valid).length :
                        f === 'duplicate' ? rows.filter((r) => r.isDuplicate).length :
                        rows.filter((r) => (r.confidenceScore || 100) < 70).length})
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Candidate Records Table */}
            <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="px-3 py-2.5 text-left font-bold text-gray-500 w-12">#</th>
                      <th className="px-3 py-2.5 text-left font-bold text-gray-500 w-20">{t('admin.import_status')}</th>
                      {fileType === 'pdf' && (
                        <th className="px-3 py-2.5 text-left font-bold text-gray-500 w-24">{t('admin.import_confidence')}</th>
                      )}
                      <th className="px-3 py-2.5 text-left font-bold text-gray-500">Supplier</th>
                      <th className="px-3 py-2.5 text-left font-bold text-gray-500">Owner</th>
                      <th className="px-3 py-2.5 text-left font-bold text-gray-500">Phone</th>
                      <th className="px-3 py-2.5 text-left font-bold text-gray-500">Village</th>
                      <th className="px-3 py-2.5 text-left font-bold text-gray-500">Equipment</th>
                      <th className="px-3 py-2.5 text-left font-bold text-gray-500">Category</th>
                      <th className="px-3 py-2.5 text-left font-bold text-gray-500">Price</th>
                      <th className="px-3 py-2.5 text-left font-bold text-gray-500 w-28">{t('admin.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.map((row) => (
                      <React.Fragment key={row.rowIndex}>
                        <tr className={`border-b border-gray-100 hover:bg-gray-50/50 ${
                          !row.valid ? 'bg-red-50/40' : row.isDuplicate ? 'bg-amber-50/40' : ''
                        }`}>
                          <td className="px-3 py-2.5 font-mono text-gray-400">{row.rowIndex}</td>
                          <td className="px-3 py-2.5">
                            {!row.valid ? (
                              <span className="inline-flex items-center gap-1 text-red-700 font-bold">
                                <XCircle size={13} /> {t('admin.import_invalid')}
                              </span>
                            ) : row.isDuplicate ? (
                              <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
                                <AlertTriangle size={13} /> {t('admin.import_duplicate')}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-green-700 font-bold">
                                <CheckCircle size={13} /> {t('admin.import_valid')}
                              </span>
                            )}
                          </td>
                          {fileType === 'pdf' && (
                            <td className="px-3 py-2.5">
                              <span className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-full text-[10px] ${
                                (row.confidenceScore || 0) >= 80 ? 'bg-green-100 text-green-800' :
                                (row.confidenceScore || 0) >= 50 ? 'bg-amber-100 text-amber-800' :
                                'bg-red-100 text-red-800'
                              }`}>
                                {row.confidenceScore || 70}%
                              </span>
                            </td>
                          )}
                          <td className="px-3 py-2.5 font-medium text-gray-800 max-w-[120px] truncate">{row.supplierName || '—'}</td>
                          <td className="px-3 py-2.5 text-gray-600 max-w-[100px] truncate">{row.ownerName || '—'}</td>
                          <td className="px-3 py-2.5 font-mono text-gray-600">{row.phone || '—'}</td>
                          <td className="px-3 py-2.5 text-gray-600 max-w-[100px] truncate">{row.village || '—'}</td>
                          <td className="px-3 py-2.5 font-medium text-gray-800 max-w-[120px] truncate">{row.equipmentName || '—'}</td>
                          <td className="px-3 py-2.5 text-gray-600 max-w-[80px] truncate">{row.category || '—'}</td>
                          <td className="px-3 py-2.5 text-gray-600">{row.estimatedPrice ? `₹${row.estimatedPrice}` : '—'}</td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => startEdit(row)}
                                className="text-brand-700 hover:text-brand-900 font-bold flex items-center gap-1"
                                title="Edit"
                              >
                                <Edit2 size={12} />
                                {t('buttons.change')}
                              </button>
                              {row.rawSnippet && (
                                <button
                                  onClick={() => setSelectedSnippet(row.rawSnippet)}
                                  className="text-gray-400 hover:text-gray-700"
                                  title="View snippet"
                                >
                                  <FileText size={13} />
                                </button>
                              )}
                              <button
                                onClick={() => handleDeleteRow(row.rowIndex)}
                                className="text-red-400 hover:text-red-600"
                                title="Remove"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Error details row */}
                        {!row.valid && row.errors?.length > 0 && editingRow !== row.rowIndex && (
                          <tr className="bg-red-50/60">
                            <td className="px-3 py-1.5" />
                            <td colSpan={fileType === 'pdf' ? 10 : 9} className="px-3 py-1.5">
                              <div className="flex flex-wrap gap-1.5">
                                {row.errors.map((err: any, i: number) => (
                                  <span key={i} className="text-[10px] bg-red-100 text-red-800 px-2 py-0.5 rounded-full font-medium">
                                    {err.reason}
                                  </span>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}

                        {/* Inline edit form */}
                        {editingRow === row.rowIndex && (
                          <tr className="bg-blue-50/50 border-b-2 border-brand-300">
                            <td className="px-3 py-3" />
                            <td colSpan={fileType === 'pdf' ? 10 : 9} className="px-3 py-3">
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                                {EDITABLE_FIELDS.map((field) => (
                                  <div key={field.key}>
                                    <label className="text-[10px] font-bold text-gray-500 uppercase block mb-0.5">{field.label}</label>
                                    <input
                                      type="text"
                                      value={editForm[field.key] || ''}
                                      onChange={(e) => setEditForm({ ...editForm, [field.key]: e.target.value })}
                                      className={`w-full text-xs border rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-400 ${
                                        row.errors?.some((e: any) => e.field === field.key)
                                          ? 'border-red-300 bg-red-50'
                                          : 'border-gray-200'
                                      }`}
                                    />
                                  </div>
                                ))}
                              </div>
                              <div className="flex items-center gap-2 mt-3">
                                <button
                                  onClick={saveEdit}
                                  className="text-xs font-bold bg-brand-600 text-white px-4 py-1.5 rounded-lg hover:bg-brand-700 transition-colors"
                                >
                                  {t('buttons.save')}
                                </button>
                                <button
                                  onClick={cancelEdit}
                                  className="text-xs font-bold text-gray-500 px-4 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                                >
                                  {t('buttons.cancel')}
                                </button>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
              {filteredRows.length === 0 && (
                <p className="text-center text-sm text-gray-400 py-8">{t('empty.no_data')}</p>
              )}
            </div>

            {/* Action Bar */}
            <div className="flex items-center justify-between flex-wrap gap-3 bg-white border border-gray-200 rounded-2xl p-4">
              <div className="flex items-center gap-3">
                {stats.invalidRows > 0 && (
                  <button
                    onClick={handleRevalidate}
                    disabled={isRevalidating}
                    className="text-xs font-bold bg-amber-500 text-white px-5 py-2.5 rounded-xl hover:bg-amber-600 transition-colors disabled:opacity-50 flex items-center gap-2"
                  >
                    {isRevalidating && <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                    {isRevalidating ? t('admin.import_revalidating') : t('admin.import_revalidate')}
                  </button>
                )}
              </div>
              <div className="flex items-center gap-3">
                <p className="text-xs text-gray-500">{t('admin.import_confirm_warning')}</p>
                <button
                  onClick={handleConfirm}
                  disabled={isConfirming || stats.validRows === 0}
                  className="text-sm font-bold bg-green-600 text-white px-6 py-2.5 rounded-xl hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {isConfirming && <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                  {isConfirming ? t('admin.import_confirming') : `${t('admin.import_confirm')} (${stats.validRows})`}
                </button>
              </div>
            </div>
          </>
        )}

        {/* Snippet Modal */}
        {selectedSnippet && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl p-6 max-w-lg w-full space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                  <FileText size={16} className="text-brand-600" />
                  {t('admin.import_raw_snippet')}
                </h3>
                <button onClick={() => setSelectedSnippet(null)} className="text-gray-400 hover:text-gray-600">
                  <X size={18} />
                </button>
              </div>
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5">
                <pre className="text-xs text-gray-700 font-mono whitespace-pre-wrap leading-relaxed">{selectedSnippet}</pre>
              </div>
              <button
                onClick={() => setSelectedSnippet(null)}
                className="w-full text-xs font-bold bg-gray-100 text-gray-700 py-2 rounded-xl hover:bg-gray-200 transition-colors"
              >
                {t('buttons.close')}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---- Render: RESULT STAGE ----
  return (
    <div className="space-y-6 max-w-2xl pb-12">
      <div className="text-center py-6">
        <div className="h-16 w-16 mx-auto rounded-2xl bg-green-100 flex items-center justify-center mb-4">
          <CheckCircle size={32} className="text-green-600" />
        </div>
        <h1 className="text-2xl font-black text-gray-900">{t('admin.import_success')}</h1>
      </div>

      {/* Results Summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-green-50 border border-green-200 rounded-2xl p-5 text-center">
          <p className="text-3xl font-black text-green-700">{result?.insertedSuppliers || 0}</p>
          <p className="text-xs font-semibold text-green-600 mt-1">{t('admin.import_inserted_suppliers')}</p>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-2xl p-5 text-center">
          <p className="text-3xl font-black text-green-700">{result?.insertedEquipment || 0}</p>
          <p className="text-xs font-semibold text-green-600 mt-1">{t('admin.import_inserted_equipment')}</p>
        </div>
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 text-center">
          <p className="text-3xl font-black text-gray-500">{result?.skippedSuppliers || 0}</p>
          <p className="text-xs font-semibold text-gray-500 mt-1">{t('admin.import_skipped_suppliers')}</p>
        </div>
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 text-center">
          <p className="text-3xl font-black text-gray-500">{result?.skippedEquipment || 0}</p>
          <p className="text-xs font-semibold text-gray-500 mt-1">{t('admin.import_skipped_equipment')}</p>
        </div>
      </div>

      {/* Errors During Import */}
      {result?.errors?.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5 space-y-2">
          <h3 className="font-bold text-red-800 text-sm">{t('admin.import_errors_during')}</h3>
          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {result.errors.map((err: any, i: number) => (
              <div key={i} className="flex items-start gap-2 text-xs text-red-700">
                <span className="font-mono font-bold shrink-0">{t('admin.import_row')} {err.row}:</span>
                <span>{err.reason}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Done Button */}
      <button
        onClick={resetToUpload}
        className="w-full text-sm font-bold bg-brand-600 text-white py-3 rounded-xl hover:bg-brand-700 transition-colors"
      >
        {t('admin.import_done')} — {t('admin.import_upload_new')}
      </button>
    </div>
  );
}


