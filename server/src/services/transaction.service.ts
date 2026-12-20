import { Transaction } from '../models/Transaction.js';
import { getNextSequence } from '../models/Counter.js';
import { Equipment } from '../models/Equipment.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import * as notificationService from './notification.service.js';
import type {
  ITransaction,
  TransactionStatus,
  IEquipmentSnapshot,
  ISupplierSnapshot,
  IFarmerSnapshot,
  PricingType,
} from '../types/index.js';
import mongoose from 'mongoose';
import xlsx from 'xlsx';
import PDFDocument from 'pdfkit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { PassThrough } from 'stream';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const NOTO_SANS_REGULAR_PATH = path.join(__dirname, '../fonts/NotoSans-Regular.ttf');
const NOTO_DEVANAGARI_PATH = path.join(__dirname, '../fonts/NotoSansDevanagari-Regular.ttf');
const HAS_NOTO_SANS = fs.existsSync(NOTO_SANS_REGULAR_PATH);
const HAS_NOTO_DEVANAGARI = fs.existsSync(NOTO_DEVANAGARI_PATH);

const DEVANAGARI_SEGMENT_RE = /([\u0900-\u097F\u200C\u200D]+)/g;

/**
 * Renders mixed Latin/numeric/INR and Devanagari text by switching fonts per run,
 * preventing tofu boxes in pdfkit when a single TTF lacks one of the scripts.
 */
function drawMixedText(
  doc: PDFKit.PDFDocument,
  rawText: string,
  x: number,
  y: number,
  options: { width?: number; align?: 'left' | 'center' | 'right' } = {}
): void {
  const text = String(rawText ?? '').replace(/\s+/g, ' ').trim();
  const latinFont = HAS_NOTO_SANS ? 'NotoSans' : 'Helvetica';
  const devanagariFont = HAS_NOTO_DEVANAGARI ? 'NotoDevanagari' : latinFont;

  if (!text) {
    doc.font(latinFont).text('', x, y, { ...options, lineBreak: false });
    return;
  }

  // Approximate character budget when width is constrained to avoid overflow
  const maxChars = options.width ? Math.max(4, Math.floor(options.width / 3.8)) : text.length;
  const clipped = text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text;

  const segments = clipped.split(DEVANAGARI_SEGMENT_RE).filter(Boolean);
  if (segments.length <= 1) {
    const isDev = DEVANAGARI_SEGMENT_RE.test(clipped);
    DEVANAGARI_SEGMENT_RE.lastIndex = 0;
    doc.font(isDev ? devanagariFont : latinFont).text(clipped, x, y, {
      ...options,
      lineBreak: false,
    });
    return;
  }

  segments.forEach((seg, i) => {
    const isDev = /[\u0900-\u097F]/.test(seg);
    const isLast = i === segments.length - 1;
    doc.font(isDev ? devanagariFont : latinFont);
    if (i === 0) {
      doc.text(seg, x, y, {
        width: options.width,
        lineBreak: false,
        continued: !isLast,
      });
    } else {
      doc.text(seg, {
        lineBreak: false,
        continued: !isLast,
      });
    }
  });
}

export interface CreateTransactionInput {
  equipmentId: string;
  farmerId?: string;
  farmerName?: string;
  farmerPhone?: string;
  farmerVillage?: string | null;
  farmerTaluka?: string | null;
  startDate: string | Date;
  endDate: string | Date;
  durationHours?: number;
  durationAcres?: number;
  quantity?: number;
  rateType?: PricingType | string;
  agreedRate: number;
  estimatedTotal?: number;
  farmerNotes?: string;
  location?: {
    villageName?: string;
    talukaName?: string;
    district?: string;
    state?: string;
    coordinates?: { type: 'Point'; coordinates: [number, number] };
  };
}

/**
 * Creates a new transaction with immutable snapshots and atomic sequence numbering.
 * Strictly prevents duplicate pending requests.
 */
export const createTransaction = async (
  input: CreateTransactionInput,
  authenticatedUser?: { id: string; role: string; phone?: string; name?: string }
): Promise<ITransaction> => {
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

  // Determine Farmer / User record
  let farmerUser: any = null;
  if (authenticatedUser?.id && (authenticatedUser.role === 'customer' || authenticatedUser.role === 'farmer')) {
    farmerUser = await User.findById(authenticatedUser.id);
  }

  const phone = (farmerUser?.phone || input.farmerPhone || authenticatedUser?.phone || '').trim();
  if (!phone) {
    throw new ApiError(400, 'Farmer phone number is required');
  }

  if (!farmerUser) {
    farmerUser = await User.findOne({ phone });
    if (!farmerUser) {
      farmerUser = await User.create({
        phone,
        name: input.farmerName?.trim() || 'Farmer',
        role: 'customer',
        village: input.farmerVillage || undefined,
        taluka: input.farmerTaluka || undefined,
      });
    }
  }

  // Calculate estimated total if not provided
  let estimatedTotal = input.estimatedTotal;
  const quantity = Math.max(1, input.quantity || 1);
  if (!estimatedTotal || estimatedTotal <= 0) {
    if (input.durationHours && input.durationHours > 0) {
      estimatedTotal = input.durationHours * input.agreedRate * quantity;
    } else if (input.durationAcres && input.durationAcres > 0) {
      estimatedTotal = input.durationAcres * input.agreedRate * quantity;
    } else {
      const diffDays = Math.max(
        1,
        Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
      );
      estimatedTotal = diffDays * input.agreedRate * quantity;
    }
  }

  // Duplicate check: Prevent active duplicate rental request for the same equipment and farmer
  const activeStatuses: TransactionStatus[] = [
    'REQUESTED',
    'NEGOTIATING',
    'AGREED',
    'PENDING_CONFIRMATION',
    'CONFIRMED',
  ];

  const existingActive = await Transaction.findOne({
    equipmentId: equipment._id,
    farmerId: farmerUser._id,
    status: { $in: activeStatuses },
    'rentalDetails.startDate': { $lte: endDate },
    'rentalDetails.endDate': { $gte: startDate },
  });

  if (existingActive) {
    throw new ApiError(
      409,
      `An active rental transaction (${existingActive.transactionNumber || existingActive._id}) already exists for this equipment during the requested schedule.`
    );
  }

  // Generate atomic sequential transactionNumber: KR-YYYY-000001
  const year = new Date().getFullYear();
  const counterKey = `transaction-${year}`;
  const seq = await getNextSequence(counterKey);
  const transactionNumber = `KR-${year}-${String(seq).padStart(6, '0')}`;

  // Assemble immutable snapshots
  const equipmentSnapshot: IEquipmentSnapshot = {
    equipmentId: equipment._id,
    name: equipment.name,
    brand: equipment.brand,
    equipmentModel: equipment.equipmentModel,
    categoryName: (equipment as any).categoryName || undefined,
    pricingType: equipment.pricingType,
    images: equipment.images || [],
    specifications: equipment.specifications || {},
  };

  const supplierSnapshot: ISupplierSnapshot = {
    supplierId: supplier._id,
    supplierName: supplier.supplierName,
    ownerName: supplier.ownerName,
    phone: supplier.phone,
    whatsappNumber: supplier.whatsappNumber,
    village: supplier.address?.line2 || (typeof supplier.village === 'string' ? supplier.village : undefined),
    taluka: typeof supplier.taluka === 'string' ? supplier.taluka : undefined,
    district: supplier.address?.district || 'Satara',
    verified: Boolean(supplier.verified || supplier.verificationStatus === 'Verified'),
    profileImage: supplier.profileImage,
  };

  const farmerSnapshot: IFarmerSnapshot = {
    farmerId: farmerUser._id,
    name: (farmerUser.name || input.farmerName || 'Farmer').trim(),
    phone: farmerUser.phone,
    village: input.farmerVillage || farmerUser.village || undefined,
    taluka: input.farmerTaluka || farmerUser.taluka || undefined,
  };

  // Create Transaction record
  const transaction = await Transaction.create({
    transactionNumber,
    farmerId: farmerUser._id,
    supplierId: supplier._id,
    equipmentId: equipment._id,
    equipmentSnapshot,
    supplierSnapshot,
    farmerSnapshot,
    rentalDetails: {
      startDate,
      endDate,
      durationHours: input.durationHours,
      durationAcres: input.durationAcres,
      quantity,
      rateType: input.rateType || equipment.pricingType || 'per_day',
      agreedRate: input.agreedRate,
      estimatedTotal,
      farmerNotes: input.farmerNotes,
    },
    location: input.location || {
      villageName: farmerSnapshot.village,
      talukaName: farmerSnapshot.taluka,
      district: 'Satara',
      state: 'Maharashtra',
    },
    status: 'REQUESTED',
    confirmationStatus: {
      farmerConfirmed: false,
      supplierConfirmed: false,
    },
    timeline: [
      {
        status: 'REQUESTED',
        timestamp: new Date(),
        updatedBy: farmerSnapshot.name,
        role: 'farmer',
        note: input.farmerNotes || 'Rental request submitted by farmer',
      },
    ],
  });

  // Multilingual notification triggers
  const equipNameEn = equipment.name?.en || 'Equipment';
  const equipNameMr = equipment.name?.mr || equipNameEn;
  const equipNameHi = equipment.name?.hi || equipNameEn;

  // 1. Notify Supplier
  await notificationService.createNotification({
    recipientRole: 'supplier',
    recipientSupplierId: supplier._id,
    title: {
      en: `New Request: ${transactionNumber}`,
      mr: `नवीन विनंती: ${transactionNumber}`,
      hi: `नया अनुरोध: ${transactionNumber}`,
    },
    message: {
      en: `Farmer ${farmerSnapshot.name} requested ${equipNameEn} from ${startDate.toLocaleDateString()}`,
      mr: `शेतकरी ${farmerSnapshot.name} यांनी ${equipNameMr} साठी ${startDate.toLocaleDateString()} पासून विनंती केली आहे`,
      hi: `किसान ${farmerSnapshot.name} ने ${equipNameHi} के लिए ${startDate.toLocaleDateString()} से अनुरोध किया है`,
    },
    type: 'deal_requested',
    referenceId: transaction._id,
  });

  // 2. Notify Admin
  await notificationService.createNotification({
    recipientRole: 'admin',
    title: {
      en: `Transaction Created: ${transactionNumber}`,
      mr: `व्यवहार तयार झाला: ${transactionNumber}`,
      hi: `लेनदेन बनाया गया: ${transactionNumber}`,
    },
    message: {
      en: `${farmerSnapshot.name} booked ${equipNameEn} with ${supplier.supplierName} (${transactionNumber})`,
      mr: `${farmerSnapshot.name} यांनी ${supplier.supplierName} यांच्याकडून ${equipNameMr} ची विनंती केली (${transactionNumber})`,
      hi: `${farmerSnapshot.name} ने ${supplier.supplierName} से ${equipNameHi} का अनुरोध किया (${transactionNumber})`,
    },
    type: 'deal_requested',
    referenceId: transaction._id,
  });

  return transaction;
};

/**
 * Farmer views their transactions (by customer ID or phone)
 */
export const getMyTransactions = async (
  query: { farmerId?: string; phone?: string; status?: string; page?: number; limit?: number }
) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter: Record<string, any> = {};

  if (query.farmerId) {
    filter.farmerId = query.farmerId;
  } else if (query.phone) {
    filter['farmerSnapshot.phone'] = query.phone.trim();
  } else {
    throw new ApiError(400, 'Farmer identification (ID or phone) is required');
  }

  if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }

  const [transactions, total] = await Promise.all([
    Transaction.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Transaction.countDocuments(filter),
  ]);

  return {
    transactions,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

/**
 * Supplier views incoming rental requests
 */
export const getSupplierRequests = async (
  supplierId: string,
  query: { status?: string; page?: number; limit?: number }
) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter: Record<string, any> = {
    supplierId: new mongoose.Types.ObjectId(supplierId),
  };

  if (query.status && query.status !== 'all') {
    filter.status = query.status;
  }

  const [requests, total, statusCounts] = await Promise.all([
    Transaction.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Transaction.countDocuments(filter),
    Transaction.aggregate([
      { $match: { supplierId: new mongoose.Types.ObjectId(supplierId) } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const counts: Record<string, number> = {
    all: 0,
    REQUESTED: 0,
    NEGOTIATING: 0,
    AGREED: 0,
    PENDING_CONFIRMATION: 0,
    CONFIRMED: 0,
    COMPLETED: 0,
    CANCELLED: 0,
    REJECTED: 0,
    DISPUTED: 0,
  };

  statusCounts.forEach((sc) => {
    if (counts[sc._id] !== undefined) {
      counts[sc._id] = sc.count;
    }
    counts.all += sc.count;
  });

  return {
    requests,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    counts,
  };
};

/**
 * Supplier views confirmed & completed transactions
 */
export const getSupplierTransactions = async (
  supplierId: string,
  query: { status?: string; page?: number; limit?: number }
) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter: Record<string, any> = {
    supplierId: new mongoose.Types.ObjectId(supplierId),
  };

  if (query.status && query.status !== 'all') {
    filter.status = query.status;
  } else {
    // Default to confirmed/completed/disputed
    filter.status = { $in: ['CONFIRMED', 'COMPLETED', 'DISPUTED'] };
  }

  const [transactions, total] = await Promise.all([
    Transaction.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Transaction.countDocuments(filter),
  ]);

  return {
    transactions,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

/**
 * Fetch transaction by ID with strict ownership authorization
 */
export const getTransactionById = async (
  id: string,
  caller?: { role?: string; id?: string; phone?: string }
): Promise<ITransaction> => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid Transaction ID');
  }

  const transaction = await Transaction.findById(id);
  if (!transaction) {
    throw new ApiError(404, 'Transaction not found');
  }

  // Authorization check: must have caller credentials
  if (!caller) {
    throw new ApiError(401, 'Authentication or caller identification required to view this transaction.');
  }

  const isSuperOrAdmin = caller.role === 'admin' || caller.role === 'super_admin';
  const isOwnerSupplier = caller.role === 'supplier' && Boolean(caller.id && caller.id === transaction.supplierId.toString());
  const isOwnerFarmer =
    (caller.role === 'customer' || caller.role === 'farmer') &&
    (Boolean(caller.id && caller.id === transaction.farmerId?.toString()) ||
      Boolean(caller.phone && caller.phone === transaction.farmerSnapshot?.phone));

  if (!isSuperOrAdmin && !isOwnerSupplier && !isOwnerFarmer) {
    throw new ApiError(403, 'Forbidden. You do not have permission to view this transaction.');
  }

  return transaction;
};

/**
 * Farmer cancels transaction (allowed in REQUESTED, NEGOTIATING, AGREED, PENDING_CONFIRMATION)
 */
export const cancelTransaction = async (
  id: string,
  actor: { role: string; id?: string; phone?: string; name?: string },
  reason?: string
): Promise<ITransaction> => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid Transaction ID');
  }

  const transaction = await Transaction.findById(id);
  if (!transaction) {
    throw new ApiError(404, 'Transaction not found');
  }

  // Strict ownership check for farmer
  if (actor.role === 'customer' || actor.role === 'farmer') {
    const isOwner =
      (actor.id && actor.id === transaction.farmerId.toString()) ||
      (actor.phone && actor.phone === transaction.farmerSnapshot.phone);
    if (!isOwner) {
      throw new ApiError(403, 'Forbidden. You can only cancel your own transaction.');
    }
  }

  const cancellableStatuses: TransactionStatus[] = [
    'REQUESTED',
    'NEGOTIATING',
    'AGREED',
    'PENDING_CONFIRMATION',
  ];

  if (!cancellableStatuses.includes(transaction.status)) {
    throw new ApiError(400, `Cannot cancel transaction in '${transaction.status}' status`);
  }

  transaction.status = 'CANCELLED';
  transaction.cancelledBy = (actor.role === 'admin' || actor.role === 'super_admin') ? 'admin' : 'farmer';
  transaction.cancelledAt = new Date();
  transaction.cancellationReason = reason || 'Cancelled by user';

  transaction.timeline.push({
    status: 'CANCELLED',
    timestamp: new Date(),
    updatedBy: actor.name || 'Farmer',
    role: actor.role as any,
    note: transaction.cancellationReason,
  });

  await transaction.save();

  // Release any booked dates on equipment
  await Equipment.findByIdAndUpdate(transaction.equipmentId, {
    $pull: { bookedDates: { dealId: transaction._id } },
  });

  // Multilingual notification to Supplier
  await notificationService.createNotification({
    recipientRole: 'supplier',
    recipientSupplierId: transaction.supplierId,
    title: {
      en: `Transaction Cancelled: ${transaction.transactionNumber || ''}`,
      mr: `व्यवहार रद्द करण्यात आला: ${transaction.transactionNumber || ''}`,
      hi: `लेनदेन रद्द किया गया: ${transaction.transactionNumber || ''}`,
    },
    message: {
      en: `Transaction ${transaction.transactionNumber || ''} was cancelled. Reason: ${transaction.cancellationReason}`,
      mr: `व्यवहार ${transaction.transactionNumber || ''} रद्द करण्यात आला. कारण: ${transaction.cancellationReason}`,
      hi: `लेनदेन ${transaction.transactionNumber || ''} रद्द कर दिया गया। कारण: ${transaction.cancellationReason}`,
    },
    type: 'deal_cancelled',
    referenceId: transaction._id,
  });

  return transaction;
};

/**
 * Supplier confirms transaction (REQUESTED/NEGOTIATING/AGREED/PENDING_CONFIRMATION → CONFIRMED)
 */
export const confirmTransaction = async (
  id: string,
  supplierId: string,
  note?: string
): Promise<ITransaction> => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid Transaction ID');
  }

  const transaction = await Transaction.findOne({ _id: id, supplierId });
  if (!transaction) {
    throw new ApiError(404, 'Transaction not found for this supplier');
  }

  const confirmableStatuses: TransactionStatus[] = [
    'REQUESTED',
    'NEGOTIATING',
    'AGREED',
    'PENDING_CONFIRMATION',
  ];

  if (!confirmableStatuses.includes(transaction.status)) {
    throw new ApiError(400, `Cannot confirm transaction in '${transaction.status}' status`);
  }

  transaction.status = 'CONFIRMED';
  transaction.confirmationStatus.supplierConfirmed = true;
  transaction.confirmationStatus.supplierConfirmedAt = new Date();
  if (note) {
    transaction.rentalDetails.supplierNotes = note;
  }

  transaction.timeline.push({
    status: 'CONFIRMED',
    timestamp: new Date(),
    updatedBy: transaction.supplierSnapshot.supplierName,
    role: 'supplier',
    note: note || 'Transaction confirmed by supplier',
  });

  await transaction.save();

  // Reserve dates on Equipment
  await Equipment.findByIdAndUpdate(transaction.equipmentId, {
    $push: {
      bookedDates: {
        startDate: transaction.rentalDetails.startDate,
        endDate: transaction.rentalDetails.endDate,
        dealId: transaction._id,
      },
    },
  });

  // Multilingual notification to Farmer
  await notificationService.createNotification({
    recipientRole: 'farmer',
    recipientPhone: transaction.farmerSnapshot.phone,
    title: {
      en: 'Rental Request Confirmed! 🎉',
      mr: 'भाडे विनंती मंजूर झाली! 🎉',
      hi: 'किराया अनुरोध स्वीकृत! 🎉',
    },
    message: {
      en: `Your booking (${transaction.transactionNumber}) for ${transaction.equipmentSnapshot.name?.en || 'equipment'} is confirmed.`,
      mr: `आपला करार (${transaction.transactionNumber}) ${transaction.equipmentSnapshot.name?.mr || 'उपकरण'} साठी मंजूर झाला आहे.`,
      hi: `आपकी बुकिंग (${transaction.transactionNumber}) ${transaction.equipmentSnapshot.name?.hi || 'उपकरण'} के लिए स्वीकृत हो गई है।`,
    },
    type: 'deal_confirmed',
    referenceId: transaction._id,
  });

  return transaction;
};

/**
 * Supplier rejects transaction (REQUESTED/NEGOTIATING → REJECTED)
 */
export const rejectTransaction = async (
  id: string,
  supplierId: string,
  reason?: string
): Promise<ITransaction> => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid Transaction ID');
  }

  const transaction = await Transaction.findOne({ _id: id, supplierId });
  if (!transaction) {
    throw new ApiError(404, 'Transaction not found for this supplier');
  }

  const rejectableStatuses: TransactionStatus[] = ['REQUESTED', 'NEGOTIATING'];
  if (!rejectableStatuses.includes(transaction.status)) {
    throw new ApiError(400, `Cannot reject transaction in '${transaction.status}' status`);
  }

  transaction.status = 'REJECTED';
  transaction.rejectionReason = reason || 'Equipment unavailable for requested schedule';

  transaction.timeline.push({
    status: 'REJECTED',
    timestamp: new Date(),
    updatedBy: transaction.supplierSnapshot.supplierName,
    role: 'supplier',
    note: transaction.rejectionReason,
  });

  await transaction.save();

  // Multilingual notification to Farmer
  await notificationService.createNotification({
    recipientRole: 'farmer',
    recipientPhone: transaction.farmerSnapshot.phone,
    title: {
      en: 'Rental Request Declined',
      mr: 'भाडे विनंती नाकारली गेली',
      hi: 'किराया अनुरोध अस्वीकृत',
    },
    message: {
      en: `Supplier was unable to accept request ${transaction.transactionNumber}. Reason: ${transaction.rejectionReason}`,
      mr: `पुरवठादारास विनंती ${transaction.transactionNumber} स्वीकारणे शक्य झाले नाही. कारण: ${transaction.rejectionReason}`,
      hi: `आपूर्तिकर्ता अनुरोध ${transaction.transactionNumber} स्वीकार नहीं कर सका। कारण: ${transaction.rejectionReason}`,
    },
    type: 'deal_rejected',
    referenceId: transaction._id,
  });

  return transaction;
};

/**
 * Supplier marks transaction complete (CONFIRMED → COMPLETED)
 */
export const completeTransaction = async (
  id: string,
  supplierId: string,
  finalTotal?: number,
  note?: string
): Promise<ITransaction> => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid Transaction ID');
  }

  const transaction = await Transaction.findOne({ _id: id, supplierId });
  if (!transaction) {
    throw new ApiError(404, 'Transaction not found for this supplier');
  }

  if (transaction.status !== 'CONFIRMED' && transaction.status !== 'PENDING_CONFIRMATION') {
    throw new ApiError(400, `Cannot complete transaction in '${transaction.status}' status`);
  }

  transaction.status = 'COMPLETED';
  transaction.confirmationStatus.supplierConfirmed = true;
  transaction.confirmationStatus.supplierConfirmedAt = new Date();

  if (finalTotal !== undefined && finalTotal >= 0) {
    transaction.rentalDetails.finalTotal = finalTotal;
  } else if (!transaction.rentalDetails.finalTotal) {
    transaction.rentalDetails.finalTotal =
      transaction.rentalDetails.estimatedTotal || transaction.rentalDetails.agreedRate;
  }

  transaction.timeline.push({
    status: 'COMPLETED',
    timestamp: new Date(),
    updatedBy: transaction.supplierSnapshot.supplierName,
    role: 'supplier',
    note: note || `Rental successfully completed. Final bill: ₹${transaction.rentalDetails.finalTotal}`,
  });

  await transaction.save();

  // Release booked dates and mark equipment available
  await Equipment.findByIdAndUpdate(transaction.equipmentId, {
    $pull: { bookedDates: { dealId: transaction._id } },
    availability: 'available',
  });

  // Multilingual notification to Farmer
  await notificationService.createNotification({
    recipientRole: 'farmer',
    recipientPhone: transaction.farmerSnapshot.phone,
    title: {
      en: 'Rental Completed Successfully ✅',
      mr: 'भाडे करार यशस्वीरीत्या पूर्ण झाला ✅',
      hi: 'किराया सौदा सफलतापूर्वक पूरा हुआ ✅',
    },
    message: {
      en: `Your rental (${transaction.transactionNumber}) was marked complete. Total: ₹${transaction.rentalDetails.finalTotal}.`,
      mr: `आपला करार (${transaction.transactionNumber}) पूर्ण झाला आहे. एकूण: ₹${transaction.rentalDetails.finalTotal}.`,
      hi: `आपकी बुकिंग (${transaction.transactionNumber}) पूरी हो गई है। कुल: ₹${transaction.rentalDetails.finalTotal}.`,
    },
    type: 'deal_completed',
    referenceId: transaction._id,
  });

  return transaction;
};

/**
 * Farmer confirms completion (CONFIRMED → COMPLETED)
 */
export const confirmCompletion = async (
  id: string,
  farmerActor: { id?: string; phone?: string; name?: string },
  note?: string
): Promise<ITransaction> => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid Transaction ID');
  }

  const transaction = await Transaction.findById(id);
  if (!transaction) {
    throw new ApiError(404, 'Transaction not found');
  }

  const isOwner =
    (farmerActor.id && farmerActor.id === transaction.farmerId.toString()) ||
    (farmerActor.phone && farmerActor.phone === transaction.farmerSnapshot.phone);

  if (!isOwner) {
    throw new ApiError(403, 'Forbidden. Only the booking farmer can confirm completion.');
  }

  if (transaction.status !== 'CONFIRMED' && transaction.status !== 'COMPLETED') {
    throw new ApiError(400, `Cannot confirm completion in '${transaction.status}' status`);
  }

  transaction.confirmationStatus.farmerConfirmed = true;
  transaction.confirmationStatus.farmerConfirmedAt = new Date();

  if (transaction.status !== 'COMPLETED') {
    transaction.status = 'COMPLETED';
    if (!transaction.rentalDetails.finalTotal) {
      transaction.rentalDetails.finalTotal =
        transaction.rentalDetails.estimatedTotal || transaction.rentalDetails.agreedRate;
    }
  }

  transaction.timeline.push({
    status: 'COMPLETED',
    timestamp: new Date(),
    updatedBy: farmerActor.name || transaction.farmerSnapshot.name,
    role: 'farmer',
    note: note || 'Farmer confirmed satisfactory completion',
  });

  await transaction.save();

  // Release booked dates on Equipment
  await Equipment.findByIdAndUpdate(transaction.equipmentId, {
    $pull: { bookedDates: { dealId: transaction._id } },
    availability: 'available',
  });

  // Multilingual notification to Supplier
  await notificationService.createNotification({
    recipientRole: 'supplier',
    recipientSupplierId: transaction.supplierId,
    title: {
      en: 'Farmer Confirmed Completion! 👍',
      mr: 'शेतकऱ्याने काम पूर्ण झाल्याची पुष्टी केली! 👍',
      hi: 'किसान ने काम पूरा होने की पुष्टि की! 👍',
    },
    message: {
      en: `Farmer ${transaction.farmerSnapshot.name} confirmed completion of transaction ${transaction.transactionNumber}.`,
      mr: `शेतकरी ${transaction.farmerSnapshot.name} यांनी व्यवहार ${transaction.transactionNumber} पूर्ण झाल्याची पुष्टी केली.`,
      hi: `किसान ${transaction.farmerSnapshot.name} ने लेनदेन ${transaction.transactionNumber} पूरा होने की पुष्टि की।`,
    },
    type: 'deal_completed',
    referenceId: transaction._id,
  });

  return transaction;
};

// ============================================================
// Admin-only Functions
// ============================================================

export interface AdminTransactionQuery {
  status?: string;
  startDate?: string;
  endDate?: string;
  search?: string;       // farmer name/phone, supplier name, equipment name, transaction number
  village?: string;
  taluka?: string;
  supplierId?: string;
  page?: number;
  limit?: number;
}

/**
 * Admin: List all transactions with full filtering, pagination, and summary counts.
 */
export const getAdminTransactions = async (query: AdminTransactionQuery) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 15));
  const skip = (page - 1) * limit;

  const filter: Record<string, any> = {};

  // Status filter (single status or all)
  if (query.status && query.status !== 'all') {
    // Support comma-separated multi-status e.g. "REQUESTED,NEGOTIATING"
    const statuses = (query.status as string).split(',').map((s) => s.trim().toUpperCase());
    filter.status = statuses.length === 1 ? statuses[0] : { $in: statuses };
  }

  // Date range on createdAt
  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) filter.createdAt.$gte = new Date(query.startDate);
    if (query.endDate) {
      const end = new Date(query.endDate);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  // Location filters from snapshot
  if (query.village) {
    filter.$or = [
      { 'location.villageName': { $regex: query.village, $options: 'i' } },
      { 'farmerSnapshot.village': { $regex: query.village, $options: 'i' } },
      { 'supplierSnapshot.village': { $regex: query.village, $options: 'i' } },
    ];
  }
  if (query.taluka) {
    const talukaFilter = { $regex: query.taluka, $options: 'i' };
    const talukaConditions = [
      { 'location.talukaName': talukaFilter },
      { 'farmerSnapshot.taluka': talukaFilter },
      { 'supplierSnapshot.taluka': talukaFilter },
    ];
    // Merge with existing $or if village filter also set
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: talukaConditions }];
      delete filter.$or;
    } else {
      filter.$or = talukaConditions;
    }
  }

  // Supplier filter
  if (query.supplierId && mongoose.isValidObjectId(query.supplierId)) {
    filter.supplierId = new mongoose.Types.ObjectId(query.supplierId);
  }

  // Full-text search across farmer name/phone, supplier name, equipment name, transaction number
  if (query.search) {
    const s = query.search.trim();
    const searchOr = [
      { 'farmerSnapshot.name': { $regex: s, $options: 'i' } },
      { 'farmerSnapshot.phone': { $regex: s, $options: 'i' } },
      { 'supplierSnapshot.supplierName': { $regex: s, $options: 'i' } },
      { 'equipmentSnapshot.name.en': { $regex: s, $options: 'i' } },
      { 'equipmentSnapshot.name.mr': { $regex: s, $options: 'i' } },
      { 'equipmentSnapshot.brand': { $regex: s, $options: 'i' } },
      { transactionNumber: { $regex: s, $options: 'i' } },
    ];
    if (filter.$and) {
      filter.$and.push({ $or: searchOr });
    } else if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchOr }];
      delete filter.$or;
    } else {
      filter.$or = searchOr;
    }
  }

  const [transactions, total, statusCountsAgg, summaryAgg] = await Promise.all([
    Transaction.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Transaction.countDocuments(filter),
    // Per-status counts for the entire unfiltered (or date/location-filtered) set
    Transaction.aggregate([
      { $match: filter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    // Financial summary
    Transaction.aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalRevenue: {
            $sum: {
              $ifNull: ['$rentalDetails.finalTotal', '$rentalDetails.estimatedTotal', 0],
            },
          },
          completedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] },
          },
          confirmedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'CONFIRMED'] }, 1, 0] },
          },
          pendingCount: {
            $sum: {
              $cond: [
                {
                  $in: ['$status', ['REQUESTED', 'NEGOTIATING', 'AGREED', 'PENDING_CONFIRMATION']],
                },
                1,
                0,
              ],
            },
          },
          cancelledCount: {
            $sum: { $cond: [{ $eq: ['$status', 'CANCELLED'] }, 1, 0] },
          },
          rejectedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'REJECTED'] }, 1, 0] },
          },
        },
      },
    ]),
  ]);

  // Build status count map
  const statusCounts: Record<string, number> = {};
  statusCountsAgg.forEach((sc: any) => {
    statusCounts[sc._id] = sc.count;
  });

  const summary = summaryAgg[0] || {
    totalRevenue: 0,
    completedCount: 0,
    confirmedCount: 0,
    pendingCount: 0,
    cancelledCount: 0,
    rejectedCount: 0,
  };

  return {
    transactions,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    statusCounts,
    summary,
  };
};

/**
 * Admin: List only COMPLETED transactions (for the Completed tab / export).
 */
export const getAdminCompletedTransactions = async (query: AdminTransactionQuery) => {
  return getAdminTransactions({ ...query, status: 'COMPLETED' });
};

// ---- Export helpers ---------------------------------------------------------

/**
 * Builds the flat row array used by all export formats.
 * Reads exclusively from snapshot fields — never exposes passwords, tokens, or auth data.
 */
const buildExportRows = (transactions: any[]) => {
  return transactions.map((tx, i) => {
    const eq = tx.equipmentSnapshot || {};
    const sup = tx.supplierSnapshot || {};
    const farmer = tx.farmerSnapshot || {};
    const rental = tx.rentalDetails || {};
    const loc = tx.location || {};

    // Completed date from timeline
    const completedEntry = (tx.timeline || []).find((t: any) => t.status === 'COMPLETED');
    const completedDate = completedEntry
      ? new Date(completedEntry.timestamp).toLocaleDateString('en-IN')
      : '';

    const equipNameMr = eq.name?.mr || eq.name?.en || '-';
    const village = loc.villageName || farmer.village || sup.village || '-';
    const taluka = loc.talukaName || farmer.taluka || sup.taluka || '-';
    const amount = rental.finalTotal || rental.estimatedTotal || rental.agreedRate || 0;

    return {
      srNo: i + 1,
      transactionNumber: tx.transactionNumber || tx._id?.toString().slice(-6).toUpperCase(),
      date: new Date(tx.createdAt).toLocaleDateString('en-IN'),
      farmerName: farmer.name || '-',
      farmerPhone: farmer.phone || '-',
      supplierName: sup.supplierName || '-',
      supplierPhone: sup.phone || '-',
      equipment: equipNameMr,
      brand: eq.brand || '-',
      village,
      taluka,
      rateType: rental.rateType || '-',
      quantity: rental.quantity ?? 1,
      agreedPrice: rental.agreedRate ?? 0,
      estimatedTotal: rental.estimatedTotal ?? 0,
      finalTotal: amount,
      status: tx.status || '-',
      completedDate,
    };
  });
};

/**
 * Admin: Export transactions to xlsx, csv, or pdf buffer.
 * Applies same filters as getAdminTransactions. Fetches up to 5000 rows.
 */
export const exportTransactionsToBuffer = async (
  query: AdminTransactionQuery,
  format: 'xlsx' | 'csv' | 'pdf'
): Promise<{ buffer: Buffer; mimeType: string; filename: string }> => {
  // Fetch matching transactions (up to 5000, no pagination)
  const filter: Record<string, any> = {};
  if (query.status && query.status !== 'all') {
    const statuses = (query.status as string).split(',').map((s) => s.trim().toUpperCase());
    filter.status = statuses.length === 1 ? statuses[0] : { $in: statuses };
  }
  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) filter.createdAt.$gte = new Date(query.startDate);
    if (query.endDate) {
      const end = new Date(query.endDate);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }
  if (query.village) {
    filter.$or = [
      { 'location.villageName': { $regex: query.village, $options: 'i' } },
      { 'farmerSnapshot.village': { $regex: query.village, $options: 'i' } },
    ];
  }
  if (query.taluka) {
    filter.$or = [
      ...(filter.$or || []),
      { 'location.talukaName': { $regex: query.taluka, $options: 'i' } },
      { 'farmerSnapshot.taluka': { $regex: query.taluka, $options: 'i' } },
    ];
  }
  if (query.supplierId && mongoose.isValidObjectId(query.supplierId)) {
    filter.supplierId = new mongoose.Types.ObjectId(query.supplierId);
  }
  if (query.search) {
    const s = query.search.trim();
    filter.$or = [
      ...(filter.$or || []),
      { 'farmerSnapshot.name': { $regex: s, $options: 'i' } },
      { 'farmerSnapshot.phone': { $regex: s, $options: 'i' } },
      { 'supplierSnapshot.supplierName': { $regex: s, $options: 'i' } },
      { 'equipmentSnapshot.name.en': { $regex: s, $options: 'i' } },
      { transactionNumber: { $regex: s, $options: 'i' } },
    ];
  }

  const transactions = await Transaction.find(filter)
    .sort({ createdAt: -1 })
    .limit(5000)
    .lean();

  const rows = buildExportRows(transactions);
  const dateStr = new Date().toISOString().split('T')[0];

  // ---- XLSX ----
  if (format === 'xlsx') {
    const sheetData = rows.map((r) => ({
      'Sr No': r.srNo,
      'Transaction #': r.transactionNumber,
      'Date': r.date,
      'Farmer Name / शेतकरी नाव': r.farmerName,
      'Farmer Phone': r.farmerPhone,
      'Supplier Name / पुरवठादार': r.supplierName,
      'Supplier Phone': r.supplierPhone,
      'Equipment / उपकरण': r.equipment,
      'Brand': r.brand,
      'Village / गाव': r.village,
      'Taluka / तालुका': r.taluka,
      'Rental Type': r.rateType,
      'Quantity': r.quantity,
      'Agreed Price (₹)': r.agreedPrice,
      'Estimated Total (₹)': r.estimatedTotal,
      'Final Amount (₹)': r.finalTotal,
      'Status': r.status,
      'Completed Date': r.completedDate,
    }));

    const ws = xlsx.utils.json_to_sheet(sheetData);
    // Set column widths
    ws['!cols'] = [
      { wch: 5 }, { wch: 16 }, { wch: 12 }, { wch: 22 }, { wch: 14 },
      { wch: 22 }, { wch: 14 }, { wch: 24 }, { wch: 12 }, { wch: 14 },
      { wch: 14 }, { wch: 12 }, { wch: 8 }, { wch: 16 }, { wch: 18 },
      { wch: 16 }, { wch: 18 }, { wch: 14 },
    ];
    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, ws, 'Transactions');
    const buffer = Buffer.from(xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' }));
    return {
      buffer,
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      filename: `krushirent_transactions_${dateStr}.xlsx`,
    };
  }

  // ---- CSV ----
  if (format === 'csv') {
    const headers = [
      'Sr No', 'Transaction #', 'Date', 'Farmer Name', 'Farmer Phone',
      'Supplier Name', 'Supplier Phone', 'Equipment', 'Brand', 'Village',
      'Taluka', 'Rental Type', 'Quantity', 'Agreed Price', 'Estimated Total',
      'Final Amount', 'Status', 'Completed Date',
    ];
    const escape = (v: any) => {
      const s = String(v ?? '');
      return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}"`
        : s;
    };
    const lines = [
      headers.join(','),
      ...rows.map((r) =>
        [
          r.srNo, r.transactionNumber, r.date, r.farmerName, r.farmerPhone,
          r.supplierName, r.supplierPhone, r.equipment, r.brand, r.village,
          r.taluka, r.rateType, r.quantity, r.agreedPrice, r.estimatedTotal,
          r.finalTotal, r.status, r.completedDate,
        ]
          .map(escape)
          .join(',')
      ),
    ];
    const buffer = Buffer.from('\uFEFF' + lines.join('\r\n'), 'utf-8'); // BOM for Excel UTF-8
    return {
      buffer,
      mimeType: 'text/csv; charset=utf-8',
      filename: `krushirent_transactions_${dateStr}.csv`,
    };
  }

  // ---- PDF ----
  const buffer = await new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ margin: 30, size: 'A3', layout: 'landscape' });
    if (HAS_NOTO_SANS) doc.registerFont('NotoSans', NOTO_SANS_REGULAR_PATH);
    if (HAS_NOTO_DEVANAGARI) doc.registerFont('NotoDevanagari', NOTO_DEVANAGARI_PATH);
    const baseFont = HAS_NOTO_SANS ? 'NotoSans' : 'Helvetica';

    const chunks: Buffer[] = [];
    const passThrough = new PassThrough();
    passThrough.on('data', (c) => chunks.push(Buffer.from(c)));
    passThrough.on('end', () => resolve(Buffer.concat(chunks)));
    passThrough.on('error', reject);
    doc.pipe(passThrough);

    // Title
    doc.font(baseFont).fontSize(14).fillColor('#111').text('KrushiRent — Rental Transactions Report', { align: 'center' });
    doc.font(baseFont).fontSize(9).fillColor('#666').text(`Generated: ${new Date().toLocaleString('en-IN')}   Total records: ${rows.length}`, { align: 'center' });
    doc.moveDown(0.5);

    // Table headers
    const cols = [
      { label: '#', w: 28 },
      { label: 'Txn #', w: 82 },
      { label: 'Date', w: 58 },
      { label: 'Farmer / शेतकरी', w: 105 },
      { label: 'Supplier / पुरवठादार', w: 110 },
      { label: 'Equipment / उपकरण', w: 115 },
      { label: 'Village / गाव', w: 75 },
      { label: 'Taluka / तालुका', w: 70 },
      { label: 'Type', w: 52 },
      { label: 'Qty', w: 32 },
      { label: 'Rate (₹)', w: 50 },
      { label: 'Total (₹)', w: 55 },
      { label: 'Status', w: 68 },
      { label: 'Done Date', w: 62 },
    ];

    const tableLeft = doc.page.margins.left;
    const totalTableWidth = cols.reduce((a, c) => a + c.w, 0);
    const rowH = 19;
    const pageBottom = doc.page.height - doc.page.margins.bottom;

    const drawHeaderRow = (y: number) => {
      doc.fillColor('#1a3c5e').rect(tableLeft, y, totalTableWidth, rowH).fill();
      let cx = tableLeft;
      doc.fillColor('white').fontSize(7.5);
      cols.forEach((col) => {
        drawMixedText(doc, col.label, cx + 3, y + 5, { width: col.w - 6 });
        cx += col.w;
      });
    };

    let currentY = doc.y;
    drawHeaderRow(currentY);
    currentY += rowH;

    // Draw data rows with proper page-break handling
    rows.forEach((r, idx) => {
      if (currentY + rowH > pageBottom) {
        doc.addPage();
        currentY = doc.page.margins.top;
        drawHeaderRow(currentY);
        currentY += rowH;
      }

      if (idx % 2 === 0) {
        doc.fillColor('#f7f9fb').rect(tableLeft, currentY, totalTableWidth, rowH).fill();
      }

      const cells = [
        String(r.srNo), r.transactionNumber, r.date,
        r.farmerName, r.supplierName, r.equipment,
        r.village, r.taluka, r.rateType, String(r.quantity),
        String(r.agreedPrice), String(r.finalTotal), r.status, r.completedDate,
      ];

      let cx2 = tableLeft;
      doc.fillColor('#111').fontSize(7);
      cells.forEach((cell, ci) => {
        const col = cols[ci];
        if (!col) return;
        drawMixedText(doc, String(cell ?? '—'), cx2 + 3, currentY + 5, { width: col.w - 6 });
        cx2 += col.w;
      });

      currentY += rowH;
    });

    doc.end();
  });

  return {
    buffer,
    mimeType: 'application/pdf',
    filename: `krushirent_transactions_${dateStr}.pdf`,
  };
};
