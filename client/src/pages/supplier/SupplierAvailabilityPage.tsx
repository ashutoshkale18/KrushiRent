import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2,
  Clock,
  Wrench,
  Plus,
  Trash2,
  Calendar,
} from "lucide-react";
import { supplierPanelService } from '@/services/supplier-panel.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { AvailabilityBadge } from '@/components/ui/Badges';
import { Skeleton } from '@/components/ui/Skeleton';
import { t as tl } from '@/lib/utils';
import type { Equipment, Availability } from '@/types';
import toast from 'react-hot-toast';

export function SupplierAvailabilityPage() {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();
  const queryClient = useQueryClient();

  const [selectedEquip, setSelectedEquip] = useState<Equipment | null>(null);
  const [blockStart, setBlockStart] = useState('');
  const [blockEnd, setBlockEnd] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['supplier', 'equipment', 'all'],
    queryFn: () => supplierPanelService.getEquipment(),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: Availability }) =>
      supplierPanelService.toggleAvailability(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supplier', 'equipment'] });
      toast.success(t('availability.updated', { defaultValue: 'Machinery availability updated' }));
    },
  });

  const blockoutMutation = useMutation({
    mutationFn: async ({ id, bookedDates }: { id: string; bookedDates: any[] }) =>
      supplierPanelService.updateBlockouts(id, bookedDates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supplier', 'equipment'] });
      setBlockStart('');
      setBlockEnd('');
      setSelectedEquip(null);
      toast.success(t('availability.dates_saved', { defaultValue: 'Booked dates saved' }));
    },
  });

  const equipmentList = data?.equipment || [];

  const handleAddBlockout = (item: Equipment) => {
    if (!blockStart || !blockEnd) {
      toast.error('Please select both start and end dates');
      return;
    }
    const current = (item as any).bookedDates || [];
    const updated = [
      ...current,
      { startDate: new Date(blockStart), endDate: new Date(blockEnd) },
    ];
    blockoutMutation.mutate({ id: item._id, bookedDates: updated });
  };

  const handleRemoveBlockout = (item: Equipment, index: number) => {
    const current = (item as any).bookedDates || [];
    const updated = current.filter((_: any, i: number) => i !== index);
    blockoutMutation.mutate({ id: item._id, bookedDates: updated });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-gray-900 font-display">
          {t('supplier_nav.availability', { defaultValue: 'Availability & Calendar Management' })}
        </h1>
        <p className="text-xs sm:text-sm text-gray-500">
          {t('supplier_avail.subtitle', {
            defaultValue: 'Keep your machinery status up to date so farmers know exactly when equipment is free.',
          })}
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 rounded-3xl" />
          ))}
        </div>
      ) : equipmentList.length === 0 ? (
        <div className="card p-12 text-center text-gray-400">
          No machinery listed yet.
        </div>
      ) : (
        <div className="space-y-4">
          {equipmentList.map((item: Equipment) => {
            const booked = (item as any).bookedDates || [];

            return (
              <div
                key={item._id}
                className="card p-5 sm:p-6 bg-white border border-gray-200/90 rounded-3xl space-y-4 hover:shadow-xs transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <h3 className="font-extrabold text-base text-gray-900">
                        {tl(item.name, lang)}
                      </h3>
                      <AvailabilityBadge availability={item.availability} />
                    </div>
                    <p className="text-xs text-gray-500">{item.brand || 'Satara'}</p>
                  </div>

                  {/* 1-Tap Status Switcher */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[
                      { key: 'available', label: 'Available (उपलब्ध)', icon: CheckCircle2, color: 'bg-emerald-600 text-white' },
                      { key: 'busy', label: 'Busy (व्यस्त)', icon: Clock, color: 'bg-amber-600 text-white' },
                      { key: 'maintenance', label: 'Maintenance (दुरुस्ती)', icon: Wrench, color: 'bg-red-600 text-white' },
                    ].map(({ key, label, icon: Icon, color }) => (
                      <button
                        key={key}
                        onClick={() => toggleMutation.mutate({ id: item._id, status: key as Availability })}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 active:scale-95 ${
                          item.availability === key
                            ? `${color} shadow-xs`
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        <Icon size={13} />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Calendar Reservation / Blockout Dates */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-gray-700 block">
                    {t('availability.reserved_slots', { defaultValue: 'Upcoming Booked / Blocked Date Slots:' })}
                  </span>

                  {booked.length === 0 ? (
                    <p className="text-xs text-gray-400 italic">
                      {t('availability.no_blockouts', { defaultValue: 'No dates blocked out. Machine is available for all dates.' })}
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {booked.map((slot: any, idx: number) => (
                        <div
                          key={idx}
                          className="px-3 py-1.5 rounded-xl bg-gray-100 border border-gray-200 text-xs font-semibold text-gray-800 flex items-center gap-2"
                        >
                          <Calendar size={12} className="text-emerald-700" />
                          <span>
                            {new Date(slot.startDate).toLocaleDateString()} →{' '}
                            {new Date(slot.endDate).toLocaleDateString()}
                          </span>
                          <button
                            onClick={() => handleRemoveBlockout(item, idx)}
                            className="text-gray-400 hover:text-red-600 p-0.5"
                            title="Remove Slot"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add Blockout Range Form */}
                  {selectedEquip?._id === item._id ? (
                    <div className="p-3 rounded-2xl bg-gray-50 border border-gray-200 space-y-2.5 mt-2 animate-in fade-in duration-100">
                      <span className="text-xs font-bold text-gray-900 block">
                        Add Calendar Reservation Blockout:
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="date"
                          value={blockStart}
                          min={new Date().toISOString().split('T')[0]}
                          onChange={(e) => setBlockStart(e.target.value)}
                          className="input text-xs py-1.5"
                        />
                        <input
                          type="date"
                          value={blockEnd}
                          min={blockStart || new Date().toISOString().split('T')[0]}
                          onChange={(e) => setBlockEnd(e.target.value)}
                          className="input text-xs py-1.5"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleAddBlockout(item)}
                          disabled={blockoutMutation.isPending}
                          className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold shadow-xs active:scale-95"
                        >
                          {blockoutMutation.isPending ? 'Saving...' : 'Save Blockout'}
                        </button>
                        <button
                          onClick={() => setSelectedEquip(null)}
                          className="px-3 py-1.5 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-gray-600"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setSelectedEquip(item);
                        setBlockStart('');
                        setBlockEnd('');
                      }}
                      className="text-xs font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 mt-1 pt-1"
                    >
                      <Plus size={14} />
                      {t('availability.add_blockout', { defaultValue: 'Block out dates (तारीख राखून ठेवा)' })}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
