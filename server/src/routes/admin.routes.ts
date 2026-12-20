import { Router } from 'express';
import { catchAsync } from '../utils/catchAsync.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { protectAdmin, restrictTo } from '../middleware/auth.js';
import { Supplier } from '../models/Supplier.js';
import { Equipment } from '../models/Equipment.js';
import { User } from '../models/User.js';
import { Location } from '../models/Location.js';
import { SearchLog } from '../models/SearchLog.js';
import { EquipmentRequest } from '../models/EquipmentRequest.js';
import { RentalDeal } from '../models/RentalDeal.js';
import * as transactionController from '../controllers/transaction.controller.js';
import * as adminService from '../services/admin.service.js';

const router = Router();

router.use(protectAdmin, restrictTo('admin', 'super_admin'));

router.get(
  '/dashboard',
  catchAsync(async (req, res) => {
    const [
      totalSuppliers,
      activeSuppliers,
      totalEquipment,
      activeEquipment,
      totalUsers,
      totalVillages,
      totalSearches,
      pendingRequests,
      recentSuppliers,
      recentRequests,
      topSearchesAgg,
      zeroResultsAgg,
      talukaSearchesAgg,
      categoryDistributionAgg,
      frequentlyRequestedAgg,
      totalDealsCount,
      completedDealsCount,
      dealRevenueAgg,
    ] = await Promise.all([
      Supplier.countDocuments(),
      Supplier.countDocuments({ active: true }),
      Equipment.countDocuments(),
      Equipment.countDocuments({ active: true }),
      User.countDocuments(),
      Location.countDocuments({ type: 'village', active: true }),
      SearchLog.countDocuments(),
      EquipmentRequest.countDocuments({ status: 'pending' }),
      Supplier.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('village', 'villageName')
        .populate('taluka', 'talukaName')
        .select('supplierName ownerName phone verified verificationStatus active createdAt village taluka'),
      EquipmentRequest.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('taluka', 'talukaName')
        .populate('village', 'villageName'),
      // Most searched equipment keywords
      SearchLog.aggregate([
        { $group: { _id: '$normalizedQuery', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
      ]),
      // Equipment with zero results (high demand, missing supply)
      SearchLog.aggregate([
        { $match: { resultsFound: 0 } },
        { $group: { _id: '$normalizedQuery', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
      ]),
      // Searches by Taluka
      SearchLog.aggregate([
        { $match: { taluka: { $exists: true, $ne: null } } },
        { $group: { _id: '$taluka', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 6 },
        {
          $lookup: {
            from: 'locations',
            localField: '_id',
            foreignField: '_id',
            as: 'talukaInfo',
          },
        },
      ]),
      // Category distribution
      Equipment.aggregate([
        { $match: { active: true } },
        { $group: { _id: '$categoryId', count: { $sum: 1 } } },
        {
          $lookup: {
            from: 'equipmentcategories',
            localField: '_id',
            foreignField: '_id',
            as: 'categoryInfo',
          },
        },
      ]),
      // Frequently requested equipment by farmers (unmet demand)
      EquipmentRequest.aggregate([
        {
          $group: {
            _id: { $toLower: { $trim: { input: '$equipmentName' } } },
            count: { $sum: 1 },
            equipmentName: { $first: '$equipmentName' },
            pendingCount: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
            },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 6 },
      ]),
      RentalDeal.countDocuments(),
      RentalDeal.countDocuments({ status: 'completed' }),
      RentalDeal.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, total: { $sum: { $ifNull: ['$finalTotal', '$estimatedTotal', 0] } } } },
      ]),
    ]);

    const formattedTalukaSearches = talukaSearchesAgg.map((item: any) => ({
      talukaName: item.talukaInfo?.[0]?.talukaName?.mr || item.talukaInfo?.[0]?.talukaName?.en || 'Unknown',
      count: item.count,
    }));

    const formattedCategoryDist = categoryDistributionAgg.map((item: any) => ({
      categoryName: item.categoryInfo?.[0]?.name?.mr || item.categoryInfo?.[0]?.name?.en || 'Other',
      count: item.count,
    }));

    sendResponse(res, 200, {
      stats: {
        totalSuppliers,
        activeSuppliers,
        totalEquipment,
        activeEquipment,
        totalUsers,
        totalVillages,
        totalSearches,
        pendingRequests,
        totalDeals: totalDealsCount,
        completedDeals: completedDealsCount,
        totalTurnover: dealRevenueAgg[0]?.total || 0,
      },
      charts: {
        mostSearchedEquipment: topSearchesAgg.map((i) => ({ query: i._id, count: i.count })),
        zeroResultSearches: zeroResultsAgg.map((i) => ({ query: i._id, count: i.count })),
        searchesByTaluka: formattedTalukaSearches,
        categoryDistribution: formattedCategoryDist,
        frequentlyRequestedEquipment: frequentlyRequestedAgg.map((i: any) => ({
          equipmentName: i.equipmentName,
          count: i.count,
          pendingCount: i.pendingCount,
        })),
      },
      recentSuppliers,
      recentRequests,
    });
  })
);

// Admin Transaction endpoints (snapshot-based Transaction model)
router.get('/transactions', transactionController.getAdminTransactions);
router.get('/transactions/completed', transactionController.getAdminCompletedTransactions);
router.get('/transactions/export', transactionController.exportAdminTransactions);

// Admin Analytics endpoint (funnel, status counts, top metrics)
router.get(
  '/analytics',
  catchAsync(async (req, res) => {
    const data = await adminService.getAdminAnalytics();
    sendResponse(res, 200, data);
  })
);

export default router;
