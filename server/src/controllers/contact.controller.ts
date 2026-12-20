import type { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync.js';
import { sendResponse } from '../utils/ApiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import { ContactLog } from '../models/ContactLog.js';
import { Supplier } from '../models/Supplier.js';
import mongoose from 'mongoose';

/**
 * Log when a farmer clicks "Call" or "WhatsApp" to contact a supplier
 */
export const logContact = catchAsync(async (req: Request, res: Response) => {
  const { supplierId, equipmentId, contactType, language, source } = req.body;

  if (!supplierId) {
    throw new ApiError(400, 'Supplier ID is required');
  }

  if (!contactType || !['call', 'whatsapp'].includes(contactType)) {
    throw new ApiError(400, 'Valid contactType ("call" or "whatsapp") is required');
  }

  // Validate supplier existence
  if (!mongoose.Types.ObjectId.isValid(supplierId)) {
    throw new ApiError(400, 'Invalid Supplier ID format');
  }

  const supplier = await Supplier.findById(supplierId).select('_id supplierName');
  if (!supplier) {
    throw new ApiError(404, 'Supplier not found');
  }

  const logEntry = await ContactLog.create({
    supplierId,
    equipmentId: equipmentId && mongoose.Types.ObjectId.isValid(equipmentId) ? equipmentId : undefined,
    contactType,
    language: ['mr', 'hi', 'en'].includes(language) ? language : 'mr',
    source: ['equipment_detail', 'equipment_card', 'supplier_profile'].includes(source)
      ? source
      : 'equipment_detail',
    timestamp: new Date(),
  });

  sendResponse(
    res,
    201,
    {
      logged: true,
      logId: logEntry._id.toString(),
      contactType: logEntry.contactType,
      timestamp: logEntry.timestamp,
    },
    'Contact action logged'
  );
});

/**
 * Get contact analytics aggregations (Admin protected)
 */
export const getContactAnalytics = catchAsync(async (_req: Request, res: Response) => {
  const [
    totalContacts,
    callCount,
    whatsappCount,
    topContactedSuppliers,
    topContactedEquipment,
    recentContacts,
  ] = await Promise.all([
    ContactLog.countDocuments(),
    ContactLog.countDocuments({ contactType: 'call' }),
    ContactLog.countDocuments({ contactType: 'whatsapp' }),
    ContactLog.aggregate([
      { $group: { _id: '$supplierId', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'suppliers',
          localField: '_id',
          foreignField: '_id',
          as: 'supplier',
        },
      },
      {
        $project: {
          count: 1,
          supplierName: { $arrayElemAt: ['$supplier.supplierName', 0] },
          phone: { $arrayElemAt: ['$supplier.phone', 0] },
        },
      },
    ]),
    ContactLog.aggregate([
      { $match: { equipmentId: { $exists: true, $ne: null } } },
      { $group: { _id: '$equipmentId', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'equipment',
          localField: '_id',
          foreignField: '_id',
          as: 'equipment',
        },
      },
      {
        $project: {
          count: 1,
          equipmentName: { $arrayElemAt: ['$equipment.name', 0] },
          brand: { $arrayElemAt: ['$equipment.brand', 0] },
        },
      },
    ]),
    ContactLog.find()
      .sort({ timestamp: -1 })
      .limit(10)
      .populate('supplierId', 'supplierName phone')
      .populate('equipmentId', 'name brand')
      .lean(),
  ]);

  sendResponse(
    res,
    200,
    {
      totalContacts,
      callCount,
      whatsappCount,
      topContactedSuppliers,
      topContactedEquipment,
      recentContacts,
    },
    'Contact analytics retrieved'
  );
});
