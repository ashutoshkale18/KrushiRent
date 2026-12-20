import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from "react-router-dom";
import {
  Tractor,
  Plus,
  Edit2,
  Power,
} from "lucide-react";
import { supplierPanelService } from '@/services/supplier-panel.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { Skeleton } from '@/components/ui/Skeleton';
import { t as tl } from "@/lib/utils";
import type { Equipment, Availability } from '@/types';
import toast from 'react-hot-toast';

export function SupplierEquipmentPage() {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();
  const queryClient = useQueryClient();

  const [availabilityFilter, setAvailabilityFilter] = useState('all');
  const [includeInactive, setIncludeInactive] = useState(false);

  const { data: equipmentData, isLoading } = useQuery({
    queryKey: ['supplier', 'equipment', availabilityFilter, includeInactive],
    queryFn: () =>
      supplierPanelService.getEquipment({
        availability: availabilityFilter,
        ...(includeInactive ? { includeInactive: true } : {}),
      }),
  });

  // 1-Tap Quick Availability Toggle
  const toggleAvailabilityMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: Availability }) =>
      supplierPanelService.toggleAvailability(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supplier', 'equipment'] });
      queryClient.invalidateQueries({ queryKey: ['supplier', 'analytics'] });
      toast.success('Availability status updated');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to update availability');
    },
  });

  // Deactivate (Soft-delete) / Reactivate Mutation
  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      if (!active) {
        // Deactivate equipment
        return supplierPanelService.deleteEquipment(id);
      } else {
        // Reactivate equipment
        return supplierPanelService.updateEquipment(id, { active: true });
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['supplier', 'equipment'] });
      queryClient.invalidateQueries({ queryKey: ['supplier', 'analytics'] });
      toast.success(variables.active ? 'Equipment reactivated!' : 'Equipment deactivated');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to change status');
    },
  });

  const equipmentList = equipmentData?.equipment || [];

  return (
    <div className="space-y-6">
      {/* Header with Add Machine Wizard Link */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 font-display">
            {t('supplier_nav.my_equipment', { defaultValue: 'My Equipment (माझी अवजारे)' })}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500">
            {t('supplier_equip.subtitle', {
              defaultValue: 'Add and manage your agricultural tractors, implements, rates, and quick availability.',
            })}
          </p>
        </div>

        <Link
          to="/supplier/equipment/new"
          className="btn-primary bg-emerald-700 hover:bg-emerald-800 text-white flex items-center justify-center gap-2 py-3 px-5 rounded-2xl shadow-sm text-sm font-extrabold active:scale-95 transition-all self-start sm:self-auto min-h-[48px]"
        >
          <Plus size={18} />
          {t('supplier_nav.add_machine', { defaultValue: '+ Add Machine (अवजार जोडा)' })}
        </Link>
      </div>

      {/* Filter Tabs & Inactive Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {[
            { key: 'all', label: 'All Active' },
            { key: 'available', label: 'Available Only' },
            { key: 'busy', label: 'Busy / Booked' },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => {
                setAvailabilityFilter(tab.key);
                setIncludeInactive(false);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 min-h-[40px] cursor-pointer ${
                availabilityFilter === tab.key && !includeInactive
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              {tab.label}
            </button>
          ))}

          <button
            onClick={() => setIncludeInactive(!includeInactive)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 min-h-[40px] cursor-pointer ${
              includeInactive
                ? 'bg-gray-800 text-white shadow-xs'
                : 'bg-white text-gray-500 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            Show Inactive / Deactivated
          </button>
        </div>
      </div>

      {/* Equipment Grid */}
      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-64 rounded-3xl" />
          ))}
        </div>
      ) : equipmentList.length === 0 ? (
        <div className="card p-12 text-center space-y-3 bg-white border-dashed">
          <Tractor size={44} className="mx-auto text-gray-300" />
          <h3 className="text-base font-bold text-gray-700">
            {t('supplier_equip.no_machinery', { defaultValue: 'No machinery found' })}
          </h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            {t('supplier_equip.add_first_hint', {
              defaultValue: 'Use our simple 6-step wizard to list your tractor or implement and start receiving rental bookings.',
            })}
          </p>
          <Link
            to="/supplier/equipment/new"
            className="btn-primary inline-flex items-center gap-2 mt-2 px-5 py-2.5 rounded-xl text-xs font-bold min-h-[44px]"
          >
            <Plus size={16} />
            {t('supplier_nav.add_machine', { defaultValue: 'Add Equipment Now' })}
          </Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {equipmentList.map((item: Equipment) => {
            const isAvail = item.availability === 'available';
            const isActive = item.active !== false;
            const equipName = tl(item.name, lang) || item.name?.en || item.name?.mr || 'Machinery';
            const category = item.categoryId as any;
            const categoryName = category ? tl(category.name, lang) || category.name?.en : '';
            const photo = item.images?.[0];

            return (
              <div
                key={item._id}
                className={`card p-4 sm:p-5 bg-white border rounded-3xl flex flex-col justify-between hover:shadow-md transition-all space-y-3.5 ${
                  isActive ? 'border-gray-200/90' : 'border-red-200 bg-red-50/20 opacity-80'
                }`}
              >
                {/* Photo & Badges */}
                <div className="relative aspect-video rounded-2xl overflow-hidden bg-gray-100">
                  {photo ? (
                    <img src={photo} alt={equipName} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-gray-300 bg-gray-50">
                      <Tractor size={32} />
                      <span className="text-[10px] text-gray-400 mt-1">No photo</span>
                    </div>
                  )}

                  <div className="absolute top-2.5 left-2.5">
                    {categoryName && (
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-white/95 text-gray-800 shadow-2xs">
                        {category?.icon} {categoryName}
                      </span>
                    )}
                  </div>

                  <div className="absolute top-2.5 right-2.5">
                    {!isActive ? (
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-black bg-red-600 text-white uppercase">
                        Deactivated
                      </span>
                    ) : (
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-black uppercase ${
                          isAvail ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'
                        }`}
                      >
                        {isAvail ? 'Available' : 'Busy'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Details */}
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                    <span>{item.brand || 'Brand'}</span>
                    {item.equipmentModel && <span>• {item.equipmentModel}</span>}
                  </div>

                  <h3 className="font-extrabold text-base text-gray-900 leading-snug line-clamp-1">
                    {equipName}
                  </h3>

                  {/* Pricing Display */}
                  <div className="pt-1 flex items-center justify-between">
                    <span className="text-xs text-gray-500 font-medium">Rental Rate:</span>
                    <span className="text-sm font-black text-emerald-800 font-mono">
                      {item.estimatedPrice?.min
                        ? `₹${item.estimatedPrice.min}${item.estimatedPrice.max ? ` - ₹${item.estimatedPrice.max}` : ''}`
                        : 'Negotiable'}{' '}
                      <span className="text-[11px] font-normal text-gray-500 font-sans">
                        / {item.pricingType?.replace('_', ' ') || 'hr'}
                      </span>
                    </span>
                  </div>
                </div>

                {/* 1-Tap Quick Availability Toggle & Actions */}
                <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                  {/* Quick Availability Toggle (Available vs Busy) */}
                  {isActive && (
                    <div className="flex items-center gap-1 bg-gray-50 p-1 rounded-xl border border-gray-200">
                      <button
                        type="button"
                        onClick={() =>
                          toggleAvailabilityMutation.mutate({ id: item._id, status: 'available' })
                        }
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                          isAvail
                            ? 'bg-emerald-600 text-white shadow-2xs'
                            : 'text-gray-500 hover:text-gray-900'
                        }`}
                      >
                        Available
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          toggleAvailabilityMutation.mutate({ id: item._id, status: 'busy' })
                        }
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                          !isAvail
                            ? 'bg-amber-600 text-white shadow-2xs'
                            : 'text-gray-500 hover:text-gray-900'
                        }`}
                      >
                        Busy
                      </button>
                    </div>
                  )}

                  {/* Edit & Deactivate/Activate buttons */}
                  <div className="flex items-center gap-1 ml-auto">
                    {/* Edit Wizard Link */}
                    <Link
                      to={`/supplier/equipment/${item._id}/edit`}
                      className="p-2 rounded-xl text-gray-600 hover:text-emerald-700 hover:bg-emerald-50 border border-gray-200 transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center"
                      title="Edit Equipment (Wizard)"
                    >
                      <Edit2 size={15} />
                    </Link>

                    {/* Deactivate / Reactivate */}
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            isActive
                              ? 'Are you sure you want to deactivate this equipment? It will no longer be visible to farmers.'
                              : 'Reactivate this equipment to make it visible to farmers?'
                          )
                        ) {
                          toggleActiveMutation.mutate({ id: item._id, active: !isActive });
                        }
                      }}
                      className={`p-2 rounded-xl border transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center cursor-pointer ${
                        isActive
                          ? 'border-gray-200 text-gray-400 hover:text-red-600 hover:bg-red-50'
                          : 'border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                      }`}
                      title={isActive ? 'Deactivate Equipment' : 'Reactivate Equipment'}
                    >
                      <Power size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
