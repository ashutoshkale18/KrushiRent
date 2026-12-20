import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  CheckCircle2,
  Calendar,
  User,
  MapPin,
  Receipt,
} from "lucide-react";
import { transactionService } from '@/services/transaction.service';
import { supplierPanelService } from '@/services/supplier-panel.service';
import { useTranslatedLanguage } from '@/hooks/useTranslatedLanguage';
import { Skeleton } from '@/components/ui/Skeleton';
import { t as tl, formatDate } from "@/lib/utils";
import type { Transaction } from '@/types';

export function SupplierTransactionsPage() {
  const { t } = useTranslation();
  const lang = useTranslatedLanguage();
  const [searchTerm, setSearchTerm] = useState('');

  const { data: analytics, isLoading: isAnalyticsLoading } = useQuery({
    queryKey: ['supplier', 'analytics'],
    queryFn: supplierPanelService.getAnalytics,
  });

  // Query /api/v1/supplier/transactions endpoint
  const { data: txData, isLoading: isTxLoading } = useQuery({
    queryKey: ['supplier', 'transactions'],
    queryFn: () => transactionService.getSupplierTransactions({ limit: 50 }),
  });

  const transactions: Transaction[] = txData?.transactions || [];
  const overview = analytics?.overview;

  const filteredTx = transactions.filter((tx) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    const equipName = (
      tl(tx.equipmentSnapshot?.name, lang) ||
      tx.equipmentSnapshot?.name?.en ||
      ''
    ).toLowerCase();
    const farmer = (tx.farmerSnapshot?.name || '').toLowerCase();
    const txNum = (tx.transactionNumber || tx._id).toLowerCase();
    return equipName.includes(term) || farmer.includes(term) || txNum.includes(term);
  });

  // Compute revenue from completed transactions if available
  const computedRevenue = transactions
    .filter((tx) => tx.status === 'COMPLETED')
    .reduce((sum, tx) => sum + (tx.rentalDetails?.finalTotal || tx.rentalDetails?.estimatedTotal || tx.rentalDetails?.agreedRate || 0), 0);

  const totalRevenue = (overview?.totalRevenue && overview.totalRevenue > 0) ? overview.totalRevenue : computedRevenue;
  const completedCount = transactions.filter((tx) => tx.status === 'COMPLETED').length || overview?.completedRentals || 0;
  const avgTicket = completedCount > 0 ? Math.round(totalRevenue / completedCount) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-gray-900 font-display">
            {t('supplier_nav.transactions', { defaultValue: 'Transactions & Earnings (व्यवहार आणि उत्पन्न)' })}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500">
            {t('supplier_transactions.subtitle', {
              defaultValue: 'Records of all completed agricultural machinery rentals and gross earnings in Satara.',
            })}
          </p>
        </div>
        <Link
          to="/supplier/requests"
          className="text-xs font-bold text-emerald-800 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3.5 py-2 rounded-xl transition-colors self-start sm:self-auto flex items-center gap-1.5"
        >
          ← Back to Incoming Requests
        </Link>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
        {/* Gross Revenue */}
        <div className="card p-4 sm:p-5 bg-gradient-to-br from-emerald-900 to-emerald-800 text-white rounded-2xl shadow-sm">
          <div className="flex items-center justify-between text-emerald-200 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Gross Turnover</span>
            <div className="h-8 w-8 rounded-xl bg-emerald-700/60 flex items-center justify-center text-white">
              <IndianRupee size={18} />
            </div>
          </div>
          <span className="text-2xl sm:text-3xl font-black font-mono">
            {isAnalyticsLoading && isTxLoading ? (
              <Skeleton className="h-8 w-24 bg-emerald-800" />
            ) : (
              `₹${totalRevenue.toLocaleString('en-IN')}`
            )}
          </span>
          <p className="text-[11px] text-emerald-300 mt-1 font-medium">
            Total completed rental payments
          </p>
        </div>

        {/* Completed Rentals */}
        <div className="card p-4 sm:p-5 bg-white border border-gray-200/90 rounded-2xl">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Completed Jobs</span>
            <div className="h-8 w-8 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <span className="text-2xl sm:text-3xl font-black text-gray-900">
            {isAnalyticsLoading && isTxLoading ? <Skeleton className="h-8 w-12" /> : completedCount}
          </span>
          <p className="text-[11px] text-gray-500 mt-1 font-medium">
            Successful machinery dispatches
          </p>
        </div>

        {/* Average Deal Value */}
        <div className="card p-4 sm:p-5 bg-white border border-gray-200/90 rounded-2xl">
          <div className="flex items-center justify-between text-gray-500 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Avg. Job Value</span>
            <div className="h-8 w-8 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
              <Receipt size={18} />
            </div>
          </div>
          <span className="text-2xl sm:text-3xl font-black text-gray-900 font-mono">
            {isAnalyticsLoading && isTxLoading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              `₹${avgTicket.toLocaleString('en-IN')}`
            )}
          </span>
          <p className="text-[11px] text-gray-500 mt-1 font-medium">
            Per completed rental transaction
          </p>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white p-3 rounded-2xl border border-gray-200 flex items-center gap-3">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by farmer name, machinery, or transaction #..."
          className="flex-1 px-3 py-2 text-xs sm:text-sm rounded-xl border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm('')}
            className="px-3 py-2 text-xs font-bold text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-xl min-h-[44px]"
          >
            Clear
          </button>
        )}
      </div>

      {/* Transactions List */}
      {isTxLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
      ) : filteredTx.length === 0 ? (
        <div className="card p-12 text-center space-y-3 bg-white border-dashed">
          <Receipt size={44} className="mx-auto text-gray-300" />
          <h3 className="text-base font-bold text-gray-700">
            No completed transactions found
          </h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            {searchTerm
              ? 'No matching completed transactions for your search filter.'
              : 'Once you accept inquiries and mark completed farm jobs, finalized billing receipts will appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTx.map((tx: Transaction) => {
            const equipSnapshot = tx.equipmentSnapshot;
            const farmerSnapshot = tx.farmerSnapshot;
            const rental = tx.rentalDetails;

            const equipName = equipSnapshot
              ? tl(equipSnapshot.name, lang) || equipSnapshot.name?.en || equipSnapshot.name?.mr
              : 'Agricultural Machinery';
            const amount = rental.finalTotal || rental.estimatedTotal || rental.agreedRate || 0;

            return (
              <div
                key={tx._id}
                className="card p-4 sm:p-5 bg-white border border-gray-200/90 rounded-2xl hover:border-gray-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                {/* Left side: Equipment & Farmer */}
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                      {tx.transactionNumber || tx._id.slice(-6).toUpperCase()}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      <CheckCircle2 size={11} /> {tx.status}
                    </span>
                  </div>

                  <h3 className="font-bold text-sm sm:text-base text-gray-900 truncate">
                    {equipName}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                    <span className="flex items-center gap-1 font-medium text-gray-700">
                      <User size={12} className="text-emerald-700" />
                      {farmerSnapshot.name}
                    </span>
                    {(farmerSnapshot.village || farmerSnapshot.taluka) && (
                      <span className="flex items-center gap-1">
                        <MapPin size={12} className="text-gray-400" />
                        {[farmerSnapshot.village, farmerSnapshot.taluka, 'Satara']
                          .filter(Boolean)
                          .join(', ')}
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Calendar size={12} className="text-gray-400" />
                      {formatDate(rental.startDate)}
                    </span>
                  </div>

                  {(rental.farmerNotes || rental.supplierNotes) && (
                    <p className="text-[11px] text-gray-500 italic truncate max-w-md">
                      Note: {rental.farmerNotes || rental.supplierNotes}
                    </p>
                  )}
                </div>

                {/* Right side: Amount & Billing receipt */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-2 sm:pt-0 border-gray-100 shrink-0">
                  <span className="text-lg sm:text-xl font-black font-mono text-emerald-700">
                    ₹{amount.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[11px] text-gray-500 font-medium">
                    Rate: ₹{rental.agreedRate} ({(rental.rateType || 'day').replace('_', ' ')})
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
