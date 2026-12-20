import { RentalDeal } from '../models/RentalDeal.js';
import { Equipment } from '../models/Equipment.js';
import { ApiError } from '../utils/ApiError.js';
import * as notificationService from './notification.service.js';
import xlsx from 'xlsx';
import type { PricingType } from '../types/index.js';

interface CreateDealInput {
  equipmentId: string;
  farmerName: string;
  farmerPhone: string;
  farmerVillage?: string | null;
  farmerTaluka?: string | null;
  startDate: string | Date;
  endDate: string | Date;
  durationHours?: number;
  durationAcres?: number;
  rateType?: PricingType;
  agreedRate: number;
  estimatedTotal?: number;
  farmerNotes?: string;
}

export const createDeal = async (input: CreateDealInput) => {
  const equipment = await Equipment.findById(input.equipmentId).populate('supplierId');
  if (!equipment || !equipment.active) {
    throw new ApiError(404, 'Equipment not found or inactive');
  }

  const supplier = equipment.supplierId as any;
  if (!supplier || !supplier.active) {
    throw new ApiError(400, 'Supplier is inactive or not found');
  }

  const startDate = new Date(input.startDate);
  const endDate = new Date(input.endDate);

  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    throw new ApiError(400, 'Invalid rental start or end date');
  }

  if (startDate > endDate) {
    throw new ApiError(400, 'Start date must be before or equal to end date');
  }

  // Calculate estimated total if not provided
  let estimatedTotal = input.estimatedTotal;
  if (!estimatedTotal || estimatedTotal <= 0) {
    if (input.durationHours && input.durationHours > 0) {
      estimatedTotal = input.durationHours * input.agreedRate;
    } else if (input.durationAcres && input.durationAcres > 0) {
      estimatedTotal = input.durationAcres * input.agreedRate;
    } else {
      const diffDays = Math.max(1, Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)));
      estimatedTotal = diffDays * input.agreedRate;
    }
  }

  const deal = await RentalDeal.create({
    equipmentId: equipment._id,
    supplierId: supplier._id,
    farmerName: input.farmerName.trim(),
    farmerPhone: input.farmerPhone.trim(),
    farmerVillage: input.farmerVillage || undefined,
    farmerTaluka: input.farmerTaluka || undefined,
    startDate,
    endDate,
    durationHours: input.durationHours,
    durationAcres: input.durationAcres,
    rateType: input.rateType || equipment.pricingType || 'per_day',
    agreedRate: input.agreedRate,
    estimatedTotal,
    status: 'requested',
    farmerNotes: input.farmerNotes,
    timeline: [
      {
        status: 'requested',
        timestamp: new Date(),
        updatedBy: `Farmer: ${input.farmerName}`,
        note: input.farmerNotes || 'Deal requested by farmer',
      },
    ],
  });

  const equipNameEn = equipment.name?.en || 'Equipment';
  const equipNameMr = equipment.name?.mr || equipNameEn;
  const equipNameHi = equipment.name?.hi || equipNameEn;

  // Notify Supplier
  await notificationService.createNotification({
    recipientRole: 'supplier',
    recipientSupplierId: supplier._id,
    title: {
      en: 'New Rental Request Received',
      mr: 'नवीन भाडे करार विनंती आली आहे',
      hi: 'नया किराया अनुरोध प्राप्त हुआ',
    },
    message: {
      en: `Farmer ${input.farmerName} requested ${equipNameEn} from ${startDate.toLocaleDateString()}`,
      mr: `शेतकरी ${input.farmerName} यांनी ${equipNameMr} साठी ${startDate.toLocaleDateString()} पासून विनंती केली आहे`,
      hi: `किसान ${input.farmerName} ने ${equipNameHi} के लिए ${startDate.toLocaleDateString()} से अनुरोध किया है`,
    },
    type: 'deal_requested',
    referenceId: deal._id,
  });

  // Notify Admin
  await notificationService.createNotification({
    recipientRole: 'admin',
    title: {
      en: `New Deal: ${equipNameEn}`,
      mr: `नवीन करार: ${equipNameMr}`,
      hi: `नया सौदा: ${equipNameHi}`,
    },
    message: {
      en: `${input.farmerName} booked ${equipNameEn} with ${supplier.supplierName}`,
      mr: `${input.farmerName} यांनी ${supplier.supplierName} यांच्याकडून ${equipNameMr} ची विनंती केली`,
      hi: `${input.farmerName} ने ${supplier.supplierName} से ${equipNameHi} का अनुरोध किया`,
    },
    type: 'deal_requested',
    referenceId: deal._id,
  });

  return deal;
};

export const getSupplierDeals = async (
  supplierId: string,
  query: { status?: string; page?: number; limit?: number }
) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter: Record<string, any> = { supplierId };
  if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }

  const [deals, total, statusCounts] = await Promise.all([
    RentalDeal.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('equipmentId', 'name brand equipmentModel images pricingType availability')
      .populate('farmerVillage', 'villageName')
      .populate('farmerTaluka', 'talukaName')
      .lean(),
    RentalDeal.countDocuments(filter),
    RentalDeal.aggregate([
      { $match: { supplierId: new (RentalDeal.base.Types.ObjectId as any)(supplierId) } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const counts: Record<string, number> = {
    all: 0,
    requested: 0,
    confirmed: 0,
    in_progress: 0,
    completed: 0,
    rejected: 0,
    cancelled: 0,
  };

  statusCounts.forEach((sc) => {
    counts[sc._id] = sc.count;
    counts.all += sc.count;
  });

  return {
    deals,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    counts,
  };
};

export const getFarmerDeals = async (farmerPhone: string, page = 1, limit = 10) => {
  const skip = (page - 1) * limit;
  const filter = { farmerPhone: farmerPhone.trim() };

  const [deals, total] = await Promise.all([
    RentalDeal.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('equipmentId', 'name brand equipmentModel images pricingType availability')
      .populate('supplierId', 'supplierName ownerName phone whatsappNumber location village taluka')
      .populate('farmerVillage', 'villageName')
      .populate('farmerTaluka', 'talukaName')
      .lean(),
    RentalDeal.countDocuments(filter),
  ]);

  return {
    deals,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getDealById = async (dealId: string) => {
  const deal = await RentalDeal.findById(dealId)
    .populate('equipmentId')
    .populate('supplierId')
    .populate('farmerVillage')
    .populate('farmerTaluka');
  if (!deal) {
    throw new ApiError(404, 'Rental deal not found');
  }
  return deal;
};

export const confirmDeal = async (dealId: string, supplierId: string, note?: string) => {
  const deal = await RentalDeal.findOne({ _id: dealId, supplierId });
  if (!deal) {
    throw new ApiError(404, 'Rental deal not found for this supplier');
  }

  if (deal.status !== 'requested') {
    throw new ApiError(400, `Cannot confirm deal in '${deal.status}' status`);
  }

  deal.status = 'confirmed';
  deal.supplierNotes = note || deal.supplierNotes;
  deal.timeline.push({
    status: 'confirmed',
    timestamp: new Date(),
    updatedBy: 'Supplier',
    note: note || 'Confirmed by supplier',
  });
  await deal.save();

  // Add bookedDates to Equipment
  await Equipment.findByIdAndUpdate(deal.equipmentId, {
    $push: {
      bookedDates: {
        startDate: deal.startDate,
        endDate: deal.endDate,
        dealId: deal._id,
      },
    },
  });

  // Notify Farmer
  await notificationService.createNotification({
    recipientRole: 'farmer',
    recipientPhone: deal.farmerPhone,
    title: {
      en: 'Rental Deal Confirmed! 🎉',
      mr: 'भाडे करार मंजूर झाला! 🎉',
      hi: 'किराया सौदा स्वीकृत! 🎉',
    },
    message: {
      en: `Your booking for equipment starting ${new Date(deal.startDate).toLocaleDateString()} is confirmed.`,
      mr: `आपला उपकरण भाडे करार ${new Date(deal.startDate).toLocaleDateString()} पासून मंजूर करण्यात आला आहे.`,
      hi: `उपकरण के लिए आपकी बुकिंग ${new Date(deal.startDate).toLocaleDateString()} से स्वीकृत हो गई है।`,
    },
    type: 'deal_confirmed',
    referenceId: deal._id,
  });

  return deal;
};

export const rejectDeal = async (dealId: string, supplierId: string, reason?: string) => {
  const deal = await RentalDeal.findOne({ _id: dealId, supplierId });
  if (!deal) {
    throw new ApiError(404, 'Rental deal not found for this supplier');
  }

  if (deal.status !== 'requested') {
    throw new ApiError(400, `Cannot reject deal in '${deal.status}' status`);
  }

  deal.status = 'rejected';
  deal.rejectionReason = reason || 'Equipment unavailable for requested schedule';
  deal.timeline.push({
    status: 'rejected',
    timestamp: new Date(),
    updatedBy: 'Supplier',
    note: deal.rejectionReason,
  });
  await deal.save();

  // Notify Farmer
  await notificationService.createNotification({
    recipientRole: 'farmer',
    recipientPhone: deal.farmerPhone,
    title: {
      en: 'Rental Request Declined',
      mr: 'भाडे विनंती नाकारली गेली',
      hi: 'किराया अनुरोध अस्वीकृत',
    },
    message: {
      en: `Supplier was unable to accept your booking. Reason: ${deal.rejectionReason}`,
      mr: `पुरवठादारास आपली विनंती स्वीकारणे शक्य झाले नाही. कारण: ${deal.rejectionReason}`,
      hi: `आपूर्तिकर्ता आपकी बुकिंग स्वीकार नहीं कर सका। कारण: ${deal.rejectionReason}`,
    },
    type: 'deal_rejected',
    referenceId: deal._id,
  });

  return deal;
};

export const completeDeal = async (dealId: string, supplierId: string, finalTotal?: number, note?: string) => {
  const deal = await RentalDeal.findOne({ _id: dealId, supplierId });
  if (!deal) {
    throw new ApiError(404, 'Rental deal not found for this supplier');
  }

  if (deal.status !== 'confirmed' && deal.status !== 'in_progress') {
    throw new ApiError(400, `Cannot complete deal in '${deal.status}' status`);
  }

  deal.status = 'completed';
  if (finalTotal !== undefined && finalTotal >= 0) {
    deal.finalTotal = finalTotal;
  } else if (!deal.finalTotal) {
    deal.finalTotal = deal.estimatedTotal || deal.agreedRate;
  }

  deal.timeline.push({
    status: 'completed',
    timestamp: new Date(),
    updatedBy: 'Supplier',
    note: note || `Rental successfully completed. Final bill: ₹${deal.finalTotal}`,
  });
  await deal.save();

  // Make sure equipment is marked available
  await Equipment.findByIdAndUpdate(deal.equipmentId, {
    $pull: { bookedDates: { dealId: deal._id } },
    availability: 'available',
  });

  // Notify Farmer
  await notificationService.createNotification({
    recipientRole: 'farmer',
    recipientPhone: deal.farmerPhone,
    title: {
      en: 'Rental Completed Successfully ✅',
      mr: 'भाडे करार यशस्वीरीत्या पूर्ण झाला ✅',
      hi: 'किराया सौदा सफलतापूर्वक पूरा हुआ ✅',
    },
    message: {
      en: `Your rental was marked complete. Total: ₹${deal.finalTotal}. Thank you for using KrushiRent!`,
      mr: `आपला भाडे करार पूर्ण झाला आहे. एकूण रक्कम: ₹${deal.finalTotal}. कृषीभाडे वापरल्याबद्दल धन्यवाद!`,
      hi: `आपका किराया पूरा हो गया है। कुल राशि: ₹${deal.finalTotal}. कृषीभाडे का उपयोग करने के लिए धन्यवाद!`,
    },
    type: 'deal_completed',
    referenceId: deal._id,
  });

  return deal;
};

export const cancelDeal = async (dealId: string, farmerPhone: string, reason?: string) => {
  const deal = await RentalDeal.findOne({ _id: dealId, farmerPhone: farmerPhone.trim() });
  if (!deal) {
    throw new ApiError(404, 'Rental deal not found');
  }

  if (deal.status !== 'requested') {
    throw new ApiError(400, 'Cannot cancel deal that has already been processed');
  }

  deal.status = 'cancelled';
  deal.timeline.push({
    status: 'cancelled',
    timestamp: new Date(),
    updatedBy: 'Farmer',
    note: reason || 'Cancelled by farmer',
  });
  await deal.save();

  return deal;
};

export const getAdminTransactions = async (query: {
  status?: string;
  taluka?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 15));
  const skip = (page - 1) * limit;

  const filter: Record<string, any> = {};

  if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }

  if (query.taluka) {
    filter.farmerTaluka = query.taluka;
  }

  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) filter.createdAt.$gte = new Date(query.startDate);
    if (query.endDate) filter.createdAt.$lte = new Date(query.endDate);
  }

  if (query.search) {
    const s = query.search.trim();
    filter.$or = [
      { farmerName: { $regex: s, $options: 'i' } },
      { farmerPhone: { $regex: s, $options: 'i' } },
    ];
  }

  const [transactions, total, summaryAgg] = await Promise.all([
    RentalDeal.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('equipmentId', 'name brand equipmentModel pricingType')
      .populate('supplierId', 'supplierName ownerName phone taluka village')
      .populate('farmerVillage', 'villageName')
      .populate('farmerTaluka', 'talukaName')
      .lean(),
    RentalDeal.countDocuments(filter),
    RentalDeal.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: { $ifNull: ['$finalTotal', '$estimatedTotal', 0] } },
          completedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
          confirmedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] },
          },
          requestedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'requested'] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  const summary = summaryAgg[0] || {
    totalRevenue: 0,
    completedCount: 0,
    confirmedCount: 0,
    requestedCount: 0,
  };

  return {
    transactions,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    summary,
  };
};

export const exportTransactionsToExcel = async (query: any) => {
  const filter: Record<string, any> = {};
  if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }
  if (query.taluka) {
    filter.farmerTaluka = query.taluka;
  }

  const deals = await RentalDeal.find(filter)
    .sort({ createdAt: -1 })
    .populate('equipmentId', 'name brand equipmentModel pricingType')
    .populate('supplierId', 'supplierName ownerName phone')
    .populate('farmerVillage', 'villageName')
    .populate('farmerTaluka', 'talukaName')
    .lean();

  const rows = deals.map((d: any, index: number) => ({
    'Sr No': index + 1,
    'Deal ID': d._id.toString().slice(-6).toUpperCase(),
    'Booking Date': new Date(d.createdAt).toLocaleDateString(),
    'Status': d.status.toUpperCase(),
    'Farmer Name': d.farmerName,
    'Farmer Phone': d.farmerPhone,
    'Taluka': d.farmerTaluka?.talukaName?.mr || d.farmerTaluka?.talukaName?.en || '-',
    'Village': d.farmerVillage?.villageName?.mr || d.farmerVillage?.villageName?.en || '-',
    'Equipment': d.equipmentId?.name?.mr || d.equipmentId?.name?.en || '-',
    'Brand & Model': `${d.equipmentId?.brand || ''} ${d.equipmentId?.equipmentModel || ''}`.trim() || '-',
    'Supplier Name': d.supplierId?.supplierName || '-',
    'Supplier Phone': d.supplierId?.phone || '-',
    'Start Date': new Date(d.startDate).toLocaleDateString(),
    'End Date': new Date(d.endDate).toLocaleDateString(),
    'Rate Type': d.rateType,
    'Agreed Rate (₹)': d.agreedRate,
    'Estimated Total (₹)': d.estimatedTotal || 0,
    'Final Bill (₹)': d.finalTotal || d.estimatedTotal || 0,
  }));

  const worksheet = xlsx.utils.json_to_sheet(rows);
  const workbook = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(workbook, worksheet, 'Rental Transactions');

  return xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
};
