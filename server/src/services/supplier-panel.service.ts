import { Supplier } from '../models/Supplier.js';
import { Equipment } from '../models/Equipment.js';
import { RentalDeal } from '../models/RentalDeal.js';
import { ContactLog } from '../models/ContactLog.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/ApiError.js';
import { generateTokens } from '../utils/jwt.js';
import { assertValidOtpToken } from './otp.service.js';
import { verifyCaptchaToken } from '../utils/captcha.js';
import mongoose from 'mongoose';

export const loginSupplier = async (phone: string, candidatePass: string) => {
  const supplier = await Supplier.findOne({ phone }).select('+passwordHash');
  if (!supplier || !supplier.active) {
    throw new ApiError(401, 'Invalid phone number or inactive account');
  }

  const isMatch = await supplier.comparePassword(candidatePass);
  if (!isMatch) {
    throw new ApiError(401, 'Incorrect password');
  }

  supplier.lastLogin = new Date();
  await supplier.save({ validateBeforeSave: false });

  const tokens = generateTokens(supplier._id.toString(), 'supplier');

  return {
    supplier: {
      id: supplier._id,
      supplierName: supplier.supplierName,
      ownerName: supplier.ownerName,
      phone: supplier.phone,
      whatsappNumber: supplier.whatsappNumber,
      profileImage: supplier.profileImage,
      description: supplier.description,
      village: supplier.village,
      taluka: supplier.taluka,
      verificationStatus: supplier.verificationStatus || (supplier.verified ? 'Verified' : 'Pending'),
      verified: supplier.verified,
      active: supplier.active,
    },
    ...tokens,
  };
};

export const registerSupplier = async (input: {
  supplierName: string;
  ownerName: string;
  phone: string;
  password: string;
  whatsappNumber?: string;
  village: string;
  taluka: string;
  address: { line1: string; line2?: string; landmark?: string };
  location?: { type: 'Point'; coordinates: [number, number] };
  otpToken?: string;
  captchaToken?: string;
}) => {
  await verifyCaptchaToken(input.captchaToken);
  assertValidOtpToken(input.otpToken, input.phone, 'supplier_register');
  const existing = await Supplier.findOne({ phone: input.phone });
  if (existing) {
    if (existing.passwordHash) {
      throw new ApiError(400, 'Supplier with this mobile number already exists');
    }
    // Claim existing profile
    existing.passwordHash = input.password;
    existing.supplierName = input.supplierName.trim();
    existing.ownerName = input.ownerName.trim();
    if (input.whatsappNumber) existing.whatsappNumber = input.whatsappNumber.trim();
    existing.address = input.address;
    if (input.location) existing.location = input.location;
    await existing.save();

    const tokens = generateTokens(existing._id.toString(), 'supplier');
    return {
      supplier: {
        id: existing.id,
        supplierName: existing.supplierName,
        ownerName: existing.ownerName,
        phone: existing.phone,
        whatsappNumber: existing.whatsappNumber,
        profileImage: existing.profileImage,
        description: existing.description,
        village: existing.village,
        taluka: existing.taluka,
        verificationStatus: existing.verificationStatus || (existing.verified ? 'Verified' : 'Pending'),
        verified: existing.verified,
        active: existing.active,
      },
      ...tokens,
    };
  }

  const supplier = await Supplier.create({
    supplierName: input.supplierName.trim(),
    ownerName: input.ownerName.trim(),
    phone: input.phone.trim(),
    passwordHash: input.password,
    whatsappNumber: input.whatsappNumber?.trim() || input.phone.trim(),
    village: input.village,
    taluka: input.taluka,
    address: input.address,
    location: input.location || {
      type: 'Point',
      coordinates: [74.0183, 17.6805], // Satara default coordinates
    },
    languages: ['mr'],
    verificationStatus: 'Pending',
    verified: false,
    active: true,
  });

  const tokens = generateTokens(supplier._id.toString(), 'supplier');

  return {
    supplier: {
      id: supplier._id,
      supplierName: supplier.supplierName,
      ownerName: supplier.ownerName,
      phone: supplier.phone,
      whatsappNumber: supplier.whatsappNumber,
      profileImage: supplier.profileImage,
      description: supplier.description,
      village: supplier.village,
      taluka: supplier.taluka,
      verificationStatus: supplier.verificationStatus,
      verified: supplier.verified,
      active: supplier.active,
    },
    ...tokens,
  };
};

export const getSupplierProfile = async (supplierId: string) => {
  const supplier = await Supplier.findById(supplierId)
    .populate('village', 'villageName')
    .populate('taluka', 'talukaName')
    .lean();
  if (!supplier) {
    throw new ApiError(404, 'Supplier not found');
  }
  return supplier;
};

export const updateSupplierProfile = async (
  supplierId: string,
  input: {
    supplierName?: string;
    businessName?: string;
    ownerName?: string;
    phone?: string;
    whatsappNumber?: string | null;
    profileImage?: string | null;
    description?: string | null;
    address?: { line1: string; line2?: string; landmark?: string };
    village?: string;
    taluka?: string;
    district?: string;
    state?: string;
    location?: { type: 'Point'; coordinates: [number, number] };
    coordinates?: [number, number];
    languages?: ('mr' | 'hi' | 'en')[];
  }
) => {
  const supplier = await Supplier.findById(supplierId);
  if (!supplier) {
    throw new ApiError(404, 'Supplier not found');
  }

  // Check phone duplicate if phone is being changed
  if (input.phone && input.phone !== supplier.phone) {
    const existing = await Supplier.findOne({ phone: input.phone, _id: { $ne: supplierId } });
    if (existing) {
      throw new ApiError(400, 'A supplier with this phone number already exists');
    }
    supplier.phone = input.phone.trim();
  }

  const businessName = input.businessName || input.supplierName;
  if (businessName) supplier.supplierName = businessName.trim();
  if (input.ownerName) supplier.ownerName = input.ownerName.trim();
  if (input.whatsappNumber !== undefined) {
    supplier.whatsappNumber = input.whatsappNumber ? input.whatsappNumber.trim() : undefined;
  }
  if (input.profileImage !== undefined) {
    supplier.profileImage = input.profileImage ? input.profileImage.trim() : undefined;
  }
  if (input.description !== undefined) {
    supplier.description = input.description ? input.description.trim() : undefined;
  }
  if (input.address) supplier.address = input.address;
  if (input.village) supplier.village = input.village as any;
  if (input.taluka) supplier.taluka = input.taluka as any;
  if (input.district) supplier.district = input.district.trim();
  if (input.state) supplier.state = input.state.trim();
  if (input.location) {
    supplier.location = input.location;
  } else if (input.coordinates) {
    supplier.location = {
      type: 'Point',
      coordinates: input.coordinates,
    };
  }
  if (input.languages) supplier.languages = input.languages;

  // IMPORTANT: supplier CANNOT modify verificationStatus, verified, or active
  await supplier.save();

  return Supplier.findById(supplierId)
    .populate('village', 'villageName')
    .populate('taluka', 'talukaName')
    .lean();
};

export const getSupplierEquipment = async (
  supplierId: string,
  query: { page?: number; limit?: number; availability?: string; includeInactive?: boolean | string }
) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter: Record<string, any> = {
    supplierId,
  };

  if (!query.includeInactive || query.includeInactive === 'false') {
    filter.active = true;
  }

  if (query.availability && query.availability !== 'all') {
    filter.availability = query.availability;
  }

  const [equipment, total] = await Promise.all([
    Equipment.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('categoryId', 'name slug icon')
      .lean(),
    Equipment.countDocuments(filter),
  ]);

  return {
    equipment,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getSingleSupplierEquipment = async (supplierId: string, equipmentId: string) => {
  if (!mongoose.Types.ObjectId.isValid(equipmentId)) {
    throw new ApiError(400, 'Invalid Equipment ID');
  }

  const equipment = await Equipment.findOne({ _id: equipmentId, supplierId })
    .populate('categoryId', 'name slug icon')
    .lean();

  if (!equipment) {
    throw new ApiError(404, 'Equipment not found or does not belong to this supplier');
  }

  return equipment;
};

export const createSupplierEquipment = async (supplierId: string, data: any) => {
  return Equipment.create({
    ...data,
    supplierId,
    active: data.active !== undefined ? data.active : true,
  });
};

export const updateSupplierEquipment = async (supplierId: string, equipmentId: string, data: any) => {
  if (!mongoose.Types.ObjectId.isValid(equipmentId)) {
    throw new ApiError(400, 'Invalid Equipment ID');
  }

  const equipment = await Equipment.findOneAndUpdate(
    { _id: equipmentId, supplierId },
    { $set: data },
    { new: true, runValidators: true }
  );

  if (!equipment) {
    throw new ApiError(404, 'Equipment not found or does not belong to this supplier');
  }

  return equipment;
};

export const deleteSupplierEquipment = async (supplierId: string, equipmentId: string) => {
  if (!mongoose.Types.ObjectId.isValid(equipmentId)) {
    throw new ApiError(400, 'Invalid Equipment ID');
  }

  const equipment = await Equipment.findOneAndUpdate(
    { _id: equipmentId, supplierId },
    { $set: { active: false } },
    { new: true }
  );

  if (!equipment) {
    throw new ApiError(404, 'Equipment not found or does not belong to this supplier');
  }

  return equipment;
};

export const toggleEquipmentAvailability = async (
  supplierId: string,
  equipmentId: string,
  availability: 'available' | 'busy' | 'maintenance' | 'seasonal'
) => {
  if (!mongoose.Types.ObjectId.isValid(equipmentId)) {
    throw new ApiError(400, 'Invalid Equipment ID');
  }

  const equipment = await Equipment.findOneAndUpdate(
    { _id: equipmentId, supplierId },
    { $set: { availability } },
    { new: true }
  );

  if (!equipment) {
    throw new ApiError(404, 'Equipment not found');
  }

  return equipment;
};

export const updateEquipmentBlockouts = async (
  supplierId: string,
  equipmentId: string,
  bookedDates: { startDate: Date; endDate: Date }[]
) => {
  if (!mongoose.Types.ObjectId.isValid(equipmentId)) {
    throw new ApiError(400, 'Invalid Equipment ID');
  }

  const equipment = await Equipment.findOneAndUpdate(
    { _id: equipmentId, supplierId },
    { $set: { bookedDates } },
    { new: true }
  );

  if (!equipment) {
    throw new ApiError(404, 'Equipment not found');
  }

  return equipment;
};

export const getSupplierAnalytics = async (supplierId: string) => {
  const supplierObjectId = new mongoose.Types.ObjectId(supplierId);

  const [
    supplierDoc,
    totalEquipment,
    availableEquipment,
    equipmentViewsAgg,
    contactClicks,
    txStatsAgg,
    dealStatsAgg,
    txEarningsAgg,
    dealEarningsAgg,
    recentTransactions,
  ] = await Promise.all([
    Supplier.findById(supplierId).select('profileViews').lean(),
    Equipment.countDocuments({ supplierId, active: true }),
    Equipment.countDocuments({ supplierId, active: true, availability: 'available' }),
    Equipment.aggregate([
      { $match: { supplierId: supplierObjectId } },
      { $group: { _id: null, totalViews: { $sum: { $ifNull: ['$views', 0] } } } },
    ]),
    ContactLog.countDocuments({ supplierId: supplierObjectId }),
    Transaction.aggregate([
      { $match: { supplierId: supplierObjectId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    RentalDeal.aggregate([
      { $match: { supplierId: supplierObjectId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Transaction.aggregate([
      { $match: { supplierId: supplierObjectId, status: 'COMPLETED' } },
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
    RentalDeal.aggregate([
      { $match: { supplierId: supplierObjectId, status: 'completed' } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: { $ifNull: ['$finalTotal', '$estimatedTotal', 0] } },
          count: { $sum: 1 },
        },
      },
    ]),
    Transaction.find({ supplierId: supplierObjectId })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);

  const profileViews = supplierDoc?.profileViews || 0;
  const equipmentViews = equipmentViewsAgg[0]?.totalViews || 0;

  // Map transaction statuses
  const txCounts: Record<string, number> = {};
  txStatsAgg.forEach((s: any) => {
    txCounts[s._id] = s.count;
  });

  // Map deal statuses
  const dealCounts: Record<string, number> = {};
  dealStatsAgg.forEach((s: any) => {
    dealCounts[s._id] = s.count;
  });

  const requestedCount =
    (txCounts['REQUESTED'] || 0) +
    (txCounts['NEGOTIATING'] || 0) +
    (txCounts['AGREED'] || 0) +
    (txCounts['PENDING_CONFIRMATION'] || 0) +
    (dealCounts['requested'] || 0);

  const confirmedCount = (txCounts['CONFIRMED'] || 0) + (dealCounts['confirmed'] || 0);
  const completedCount =
    (txEarningsAgg[0]?.count || 0) + (dealEarningsAgg[0]?.count || 0);
  const cancelledCount = (txCounts['CANCELLED'] || 0) + (dealCounts['cancelled'] || 0);
  const rejectedCount = (txCounts['REJECTED'] || 0) + (dealCounts['rejected'] || 0);

  const totalDeals = requestedCount + confirmedCount + completedCount + cancelledCount + rejectedCount;
  const totalRevenue =
    (txEarningsAgg[0]?.totalRevenue || 0) + (dealEarningsAgg[0]?.totalRevenue || 0);

  const confirmationRate = totalDeals > 0
    ? Math.round(((confirmedCount + completedCount) / totalDeals) * 100)
    : 0;

  const dealStats = {
    total: totalDeals,
    requested: requestedCount,
    confirmed: confirmedCount,
    completed: completedCount,
    cancelled: cancelledCount,
    rejected: rejectedCount,
  };

  return {
    overview: {
      totalEquipment,
      availableEquipment,
      busyEquipment: totalEquipment - availableEquipment,
      equipmentViews,
      profileViews,
      contactClicks,
      requests: requestedCount,
      confirmedRentals: confirmedCount,
      completedRentals: completedCount,
      cancelledRentals: cancelledCount,
      rejectedRentals: rejectedCount,
      totalRevenue,
      confirmationRate,
      // legacy / alias keys
      pendingRequests: requestedCount,
    },
    deals: dealStats,
    recentDeals: recentTransactions,
  };
};
