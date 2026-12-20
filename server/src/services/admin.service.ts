import { Transaction } from '../models/Transaction.js';
import { RentalDeal } from '../models/RentalDeal.js';
import { SearchLog } from '../models/SearchLog.js';
import { ContactLog } from '../models/ContactLog.js';
import { Equipment } from '../models/Equipment.js';
import { Supplier } from '../models/Supplier.js';
import { EquipmentRequest } from '../models/EquipmentRequest.js';

export interface AdminAnalyticsData {
  statusCounts: {
    requested: number;
    confirmed: number;
    completed: number;
    cancelled: number;
    rejected: number;
    total: number;
  };
  funnel: {
    searches: number;
    views: number;
    contacts: number;
    dealRequests: number;
    confirmed: number;
    completed: number;
    steps: Array<{
      key: string;
      labelKey: string;
      defaultLabel: string;
      count: number;
      percentage: number;
    }>;
  };
  topRentedEquipment: Array<{
    equipmentId: string;
    name: Record<string, string>;
    brand?: string;
    model?: string;
    completedRentals: number;
    totalRevenue: number;
    image?: string;
  }>;
  topSuppliers: Array<{
    supplierId: string;
    supplierName: string;
    ownerName?: string;
    phone?: string;
    village?: string;
    taluka?: string;
    completedRentals: number;
    totalRevenue: number;
    verified?: boolean;
  }>;
  topTalukas: Array<{
    talukaName: string;
    totalBookings: number;
    completedBookings: number;
    totalRevenue: number;
  }>;
  topRequestedEquipment: Array<{
    equipmentName: string;
    requestCount: number;
    pendingCount: number;
  }>;
  summary: {
    totalRevenue: number;
    avgDealValue: number;
    conversionRate: number;
  };
}

export const getAdminAnalytics = async (): Promise<AdminAnalyticsData> => {
  const [
    // Status counts from Transaction
    txStatusAgg,
    dealStatusAgg,
    // Funnel components
    searchesCount,
    equipViewsAgg,
    suppViewsAgg,
    contactsCount,
    // Top rented equipment
    topRentedAgg,
    // Top suppliers
    topSuppliersAgg,
    // Top talukas
    topTalukasAgg,
    // Top requested equipment
    topRequestedAgg,
    // Revenue totals
    completedTxAgg,
  ] = await Promise.all([
    Transaction.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    RentalDeal.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    SearchLog.countDocuments(),
    Equipment.aggregate([
      { $group: { _id: null, totalViews: { $sum: { $ifNull: ['$views', 0] } } } },
    ]),
    Supplier.aggregate([
      { $group: { _id: null, totalViews: { $sum: { $ifNull: ['$profileViews', 0] } } } },
    ]),
    ContactLog.countDocuments(),
    // Top rented equipment (from completed transactions)
    Transaction.aggregate([
      { $match: { status: 'COMPLETED' } },
      {
        $group: {
          _id: '$equipmentId',
          completedRentals: { $sum: 1 },
          totalRevenue: {
            $sum: {
              $ifNull: [
                '$rentalDetails.finalTotal',
                '$rentalDetails.estimatedTotal',
                '$rentalDetails.agreedRate',
                0,
              ],
            },
          },
          snapshot: { $first: '$equipmentSnapshot' },
        },
      },
      { $sort: { completedRentals: -1, totalRevenue: -1 } },
      { $limit: 6 },
    ]),
    // Top suppliers (from completed transactions)
    Transaction.aggregate([
      { $match: { status: 'COMPLETED' } },
      {
        $group: {
          _id: '$supplierId',
          completedRentals: { $sum: 1 },
          totalRevenue: {
            $sum: {
              $ifNull: [
                '$rentalDetails.finalTotal',
                '$rentalDetails.estimatedTotal',
                '$rentalDetails.agreedRate',
                0,
              ],
            },
          },
          snapshot: { $first: '$supplierSnapshot' },
        },
      },
      { $sort: { completedRentals: -1, totalRevenue: -1 } },
      { $limit: 6 },
    ]),
    // Top talukas
    Transaction.aggregate([
      {
        $group: {
          _id: {
            $ifNull: [
              '$location.talukaName',
              { $ifNull: ['$farmerSnapshot.taluka', { $ifNull: ['$supplierSnapshot.taluka', 'Satara'] }] },
            ],
          },
          totalBookings: { $sum: 1 },
          completedBookings: {
            $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] },
          },
          totalRevenue: {
            $sum: {
              $cond: [
                { $eq: ['$status', 'COMPLETED'] },
                {
                  $ifNull: [
                    '$rentalDetails.finalTotal',
                    '$rentalDetails.estimatedTotal',
                    '$rentalDetails.agreedRate',
                    0,
                  ],
                },
                0,
              ],
            },
          },
        },
      },
      { $sort: { totalBookings: -1, totalRevenue: -1 } },
      { $limit: 8 },
    ]),
    // Top requested equipment from EquipmentRequest
    EquipmentRequest.aggregate([
      {
        $group: {
          _id: { $toLower: { $trim: { input: '$equipmentName' } } },
          equipmentName: { $first: '$equipmentName' },
          requestCount: { $sum: 1 },
          pendingCount: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
          },
        },
      },
      { $sort: { requestCount: -1 } },
      { $limit: 6 },
    ]),
    // Revenue aggregator
    Transaction.aggregate([
      { $match: { status: 'COMPLETED' } },
      {
        $group: {
          _id: null,
          totalRevenue: {
            $sum: {
              $ifNull: [
                '$rentalDetails.finalTotal',
                '$rentalDetails.estimatedTotal',
                '$rentalDetails.agreedRate',
                0,
              ],
            },
          },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  // Combine status counts
  const txCounts: Record<string, number> = {};
  txStatusAgg.forEach((s) => { txCounts[s._id] = s.count; });
  const dealCounts: Record<string, number> = {};
  dealStatusAgg.forEach((s) => { dealCounts[s._id] = s.count; });

  const requested =
    (txCounts['REQUESTED'] || 0) +
    (txCounts['NEGOTIATING'] || 0) +
    (txCounts['AGREED'] || 0) +
    (txCounts['PENDING_CONFIRMATION'] || 0) +
    (dealCounts['requested'] || 0);

  const confirmed = (txCounts['CONFIRMED'] || 0) + (dealCounts['confirmed'] || 0);
  const completed = (txCounts['COMPLETED'] || 0) + (dealCounts['completed'] || 0);
  const cancelled = (txCounts['CANCELLED'] || 0) + (dealCounts['cancelled'] || 0);
  const rejected  = (txCounts['REJECTED'] || 0) + (dealCounts['rejected'] || 0);
  const totalTransactions = requested + confirmed + completed + cancelled + rejected;

  // Funnel calculations
  const searches = searchesCount || 0;
  const views = (equipViewsAgg[0]?.totalViews || 0) + (suppViewsAgg[0]?.totalViews || 0);
  const contacts = contactsCount || 0;
  const dealRequests = totalTransactions || 0;
  const confirmedDeals = confirmed + completed;
  const completedDeals = completed;

  const funnelMax = Math.max(searches, views, contacts, dealRequests, 1);
  const steps = [
    {
      key: 'searches',
      labelKey: 'admin_analytics.funnel_searches',
      defaultLabel: 'Searches',
      count: searches,
      percentage: Math.min(100, Math.round((searches / funnelMax) * 100)),
    },
    {
      key: 'views',
      labelKey: 'admin_analytics.funnel_views',
      defaultLabel: 'Page Views',
      count: views,
      percentage: Math.min(100, Math.round((views / funnelMax) * 100)),
    },
    {
      key: 'contacts',
      labelKey: 'admin_analytics.funnel_contacts',
      defaultLabel: 'Contact Clicks',
      count: contacts,
      percentage: Math.min(100, Math.round((contacts / funnelMax) * 100)),
    },
    {
      key: 'dealRequests',
      labelKey: 'admin_analytics.funnel_requests',
      defaultLabel: 'Deal Requests',
      count: dealRequests,
      percentage: Math.min(100, Math.round((dealRequests / funnelMax) * 100)),
    },
    {
      key: 'confirmed',
      labelKey: 'admin_analytics.funnel_confirmed',
      defaultLabel: 'Confirmed Deals',
      count: confirmedDeals,
      percentage: Math.min(100, Math.round((confirmedDeals / funnelMax) * 100)),
    },
    {
      key: 'completed',
      labelKey: 'admin_analytics.funnel_completed',
      defaultLabel: 'Completed Deals',
      count: completedDeals,
      percentage: Math.min(100, Math.round((completedDeals / funnelMax) * 100)),
    },
  ];

  // Map Top Rented Equipment
  const topRentedEquipment = topRentedAgg.map((item) => ({
    equipmentId: item._id?.toString() || '',
    name: item.snapshot?.name || { en: 'Machinery', mr: 'अवजार', hi: 'उपकरण' },
    brand: item.snapshot?.brand,
    model: item.snapshot?.model,
    completedRentals: item.completedRentals || 0,
    totalRevenue: item.totalRevenue || 0,
    image: item.snapshot?.images?.[0],
  }));

  // Map Top Suppliers
  const topSuppliers = topSuppliersAgg.map((item) => ({
    supplierId: item._id?.toString() || '',
    supplierName: item.snapshot?.supplierName || 'Unknown Supplier',
    ownerName: item.snapshot?.ownerName,
    phone: item.snapshot?.phone,
    village: item.snapshot?.village,
    taluka: item.snapshot?.taluka,
    completedRentals: item.completedRentals || 0,
    totalRevenue: item.totalRevenue || 0,
    verified: item.snapshot?.verified,
  }));

  // Map Top Talukas
  const topTalukas = topTalukasAgg
    .filter((t) => t._id && t._id !== 'Unknown')
    .map((item) => ({
      talukaName: item._id,
      totalBookings: item.totalBookings || 0,
      completedBookings: item.completedBookings || 0,
      totalRevenue: item.totalRevenue || 0,
    }));

  // Map Top Requested Equipment
  const topRequestedEquipment = topRequestedAgg.map((item) => ({
    equipmentName: item.equipmentName || item._id,
    requestCount: item.requestCount || 0,
    pendingCount: item.pendingCount || 0,
  }));

  const totalRevenue = completedTxAgg[0]?.totalRevenue || 0;
  const completedCount = completedTxAgg[0]?.count || 0;
  const avgDealValue = completedCount > 0 ? Math.round(totalRevenue / completedCount) : 0;
  const conversionRate = dealRequests > 0 ? Math.round((completedDeals / dealRequests) * 100) : 0;

  return {
    statusCounts: {
      requested,
      confirmed,
      completed,
      cancelled,
      rejected,
      total: totalTransactions,
    },
    funnel: {
      searches,
      views,
      contacts,
      dealRequests,
      confirmed: confirmedDeals,
      completed: completedDeals,
      steps,
    },
    topRentedEquipment,
    topSuppliers,
    topTalukas,
    topRequestedEquipment,
    summary: {
      totalRevenue,
      avgDealValue,
      conversionRate,
    },
  };
};
