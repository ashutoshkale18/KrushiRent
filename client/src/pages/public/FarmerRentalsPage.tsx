import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Phone,
  MessageCircle,
  Search,
  Tractor,
  ArrowLeft,
  Ban,
} from 'lucide-react';
import { dealService } from '@/services/deal.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { DealStatusBadge } from '@/components/ui/DealStatusBadge';
import { Skeleton } from '@/components/ui/Skeleton';
import { t as tl, buildPhoneUrl } from '@/lib/utils';
import type { RentalDeal } from '@/types';
import toast from 'react-hot-toast';

export function FarmerRentalsPage() {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();
  const queryClient = useQueryClient();

  const savedPhone = localStorage.getItem('kr_farmer_phone') || '';
  const [phone, setPhone] = useState(savedPhone);
  const [submittedPhone, setSubmittedPhone] = useState(savedPhone);

  const { data, isLoading } = useQuery({
    queryKey: ['farmer', 'deals', submittedPhone],
    queryFn: () => dealService.getMyDeals(submittedPhone),
    enabled: Boolean(submittedPhone && /^[6-9]\d{9}$/.test(submittedPhone)),
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, phone }: { id: string; phone: string }) =>
      dealService.cancel(id, phone),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['farmer', 'deals'] });
      toast.success(t('deals.cancelled_msg', { defaultValue: 'Rental deal cancelled' }));
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Failed to cancel deal');
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      toast.error('Please enter a valid 10-digit mobile number');
      return;
    }
    localStorage.setItem('kr_farmer_phone', phone.trim());
    setSubmittedPhone(phone.trim());
  };

  const deals = data?.deals || [];

  return (
    <div className="page-container py-8 sm:py-12 max-w-3xl space-y-6">
      {/* Page Header */}
      <div className="space-y-1 text-center sm:text-left">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-gray-900 mb-2"
        >
          <ArrowLeft size={14} />
          {t('common.back_to_home', { defaultValue: 'Back to Home' })}
        </Link>
        <h1 className="text-2xl sm:text-3xl font-black text-gray-900 font-display">
          {t('farmer_rentals.title', { defaultValue: 'My Rental Bookings (माझे भाडे करार)' })}
        </h1>
        <p className="text-xs sm:text-sm text-gray-500">
          {t('farmer_rentals.subtitle', {
            defaultValue: 'Track the status of your equipment requests and communicate with machine owners.',
          })}
        </p>
      </div>

      {/* Lookup Card */}
      <div className="card p-5 bg-white border border-gray-200/90 rounded-3xl shadow-xs">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="tel"
              required
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Enter your 10-digit mobile number"
              className="input pl-10 text-sm font-bold py-2.5"
            />
          </div>
          <button
            type="submit"
            className="btn-primary py-2.5 px-5 rounded-2xl flex items-center justify-center gap-2 font-bold text-sm shrink-0"
          >
            <Search size={16} />
            {t('farmer_rentals.check_bookings', { defaultValue: 'Search Bookings' })}
          </button>
        </form>
      </div>

      {/* Results List */}
      {!submittedPhone ? (
        <div className="card p-12 text-center text-gray-400 text-xs bg-white">
          Please enter your phone number above to see your bookings.
        </div>
      ) : isLoading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-36 rounded-3xl" />
          ))}
        </div>
      ) : deals.length === 0 ? (
        <div className="card p-12 text-center space-y-3 bg-white border-dashed">
          <Tractor size={40} className="mx-auto text-gray-300" />
          <h3 className="text-base font-bold text-gray-800">
            {t('farmer_rentals.no_bookings', { defaultValue: 'No bookings found for this mobile number' })}
          </h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            {t('farmer_rentals.no_bookings_desc', {
              defaultValue: 'When you request equipment deals from the machinery detail page, your bookings will show up here.',
            })}
          </p>
          <Link to="/search" className="btn-primary inline-flex items-center gap-2 mt-2 text-xs">
            {t('hero.find_nearby', { defaultValue: 'Explore Equipment' })}
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {deals.map((deal: RentalDeal) => {
            const supplierPhone = deal.supplierId?.phone;
            const waUrl = supplierPhone
              ? `https://wa.me/91${supplierPhone}?text=${encodeURIComponent(
                  `नमस्कार, मी कृषीभाडे वरील ${tl(deal.equipmentId?.name, 'mr')} च्या कराराबाबत विचारत आहे.`
                )}`
              : '#';

            return (
              <div
                key={deal._id}
                className="card p-5 sm:p-6 bg-white border border-gray-200/90 rounded-3xl space-y-4 hover:shadow-xs transition-all"
              >
                {/* Status & Title */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
                  <div>
                    <h3 className="text-base font-extrabold text-gray-900">
                      {tl(deal.equipmentId?.name, lang)}
                    </h3>
                    <p className="text-xs text-gray-500">
                      Owner: {deal.supplierId?.supplierName || 'Satara Partner'}
                    </p>
                  </div>
                  <DealStatusBadge status={deal.status} />
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100">
                    <span className="text-gray-400 font-bold uppercase text-[10px] block">
                      Dates
                    </span>
                    <p className="font-bold text-gray-800">
                      {new Date(deal.startDate).toLocaleDateString()} →{' '}
                      {new Date(deal.endDate).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100">
                    <span className="text-gray-400 font-bold uppercase text-[10px] block">
                      Agreed Rate
                    </span>
                    <p className="font-bold text-gray-800">
                      ₹{deal.agreedRate} / {deal.rateType?.replace('_', ' ')}
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-emerald-50/60 border border-emerald-100">
                    <span className="text-emerald-800 font-bold uppercase text-[10px] block">
                      Bill Amount
                    </span>
                    <p className="font-black text-emerald-950 text-sm">
                      ₹{deal.finalTotal || deal.estimatedTotal || deal.agreedRate}
                    </p>
                  </div>
                </div>

                {/* Supplier Contact Buttons & Cancel Action */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100">
                  {supplierPhone ? (
                    <div className="flex items-center gap-2">
                      <a
                        href={buildPhoneUrl(supplierPhone)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-100"
                      >
                        <Phone size={12} />
                        <span>Call Owner</span>
                      </a>
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-700"
                      >
                        <MessageCircle size={12} />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  ) : (
                    <div />
                  )}

                  {deal.status === 'requested' && (
                    <button
                      onClick={() => {
                        if (confirm('Cancel this rental request?')) {
                          cancelMutation.mutate({ id: deal._id, phone: submittedPhone });
                        }
                      }}
                      disabled={cancelMutation.isPending}
                      className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center gap-1 p-1"
                    >
                      <Ban size={13} />
                      <span>{t('deals.cancel_request', { defaultValue: 'Cancel Request' })}</span>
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
