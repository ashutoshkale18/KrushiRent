import { Equipment } from '../models/Equipment.js';
import { EquipmentCategory } from '../models/EquipmentCategory.js';
import { Supplier } from '../models/Supplier.js';
import { Location } from '../models/Location.js';
import { SearchLog } from '../models/SearchLog.js';
import { ApiError } from '../utils/ApiError.js';
import { getDefaultEquipmentImage } from '../utils/defaultEquipmentImage.js';
import type { z } from 'zod';
import type { createEquipmentSchema } from '../validators/index.js';
import mongoose from 'mongoose';

/**
 * Calculates Haversine distance in meters between two [latitude, longitude] points.
 */
function calculateDistanceInMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // Earth's radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
}

/**
 * Calculates relevance score of a query against an equipment document.
 */
function calculateRelevanceScore(eq: any, normalizedQ: string): number {
  if (!normalizedQ) return 0;
  let score = 0;
  const lowerQ = normalizedQ.toLowerCase();

  const nameMr = (eq.name?.mr || '').toLowerCase();
  const nameHi = (eq.name?.hi || '').toLowerCase();
  const nameEn = (eq.name?.en || '').toLowerCase();
  const brand = (eq.brand || '').toLowerCase();
  const keywords = (eq.keywords || []).map((k: string) => k.toLowerCase());

  // Exact name matches
  if (nameMr === lowerQ || nameHi === lowerQ || nameEn === lowerQ) {
    score += 50;
  } else if (nameMr.includes(lowerQ) || nameHi.includes(lowerQ) || nameEn.includes(lowerQ)) {
    score += 30;
  }

  // Brand match
  if (brand.includes(lowerQ)) {
    score += 20;
  }

  // Keywords match
  if (keywords.some((k: string) => k === lowerQ)) {
    score += 25;
  } else if (keywords.some((k: string) => k.includes(lowerQ))) {
    score += 15;
  }

  return score;
}

export const getEquipmentById = async (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid Equipment ID');
  }

  const equipment = await Equipment.findOneAndUpdate(
    { _id: id, active: true },
    { $inc: { views: 1 } },
    { new: true }
  )
    .populate('categoryId')
    .populate({
      path: 'supplierId',
      populate: [
        { path: 'village', select: 'villageName talukaName coordinates' },
        { path: 'taluka', select: 'talukaName coordinates' },
      ],
    });

  if (!equipment) {
    throw new ApiError(404, 'Equipment not found');
  }

  return equipment;
};

export const createEquipment = async (data: z.infer<typeof createEquipmentSchema>['body']) => {
  const supplier = await Supplier.findById(data.supplierId);
  if (!supplier) throw new ApiError(400, 'Invalid Supplier ID');

  const payload: any = { ...data };
  if (!payload.images || payload.images.length === 0) {
    const category = await EquipmentCategory.findById(data.categoryId).lean();
    payload.images = [getDefaultEquipmentImage(data.name?.en, category?.slug || category?.name?.en)];
  }

  return Equipment.create(payload);
};

export const updateEquipment = async (id: string, data: any) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid Equipment ID');
  }

  const equipment = await Equipment.findByIdAndUpdate(id, data, {
    new: true,
    runValidators: true,
  });

  if (!equipment) {
    throw new ApiError(404, 'Equipment not found');
  }

  return equipment;
};

export const deleteEquipment = async (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid Equipment ID');
  }

  const equipment = await Equipment.findById(id);
  if (!equipment) throw new ApiError(404, 'Equipment not found');

  equipment.active = false;
  await equipment.save();
  return null;
};

export const searchEquipment = async (query: any) => {
  const {
    q,
    category,
    supplierId,
    village,
    taluka,
    availability,
    pricingType,
    page = 1,
    limit = 20,
    sort: _sort = 'distance',
    radius = 25000, // 25km default
    lang = 'mr',
  } = query;

  let targetLat: number | null = query.lat ? parseFloat(query.lat) : null;
  let targetLng: number | null = query.lng ? parseFloat(query.lng) : null;

  // If user selected a village or taluka without GPS, lookup its coordinates
  if ((!targetLat || !targetLng) && (village || taluka)) {
    const locId = village || taluka;
    if (mongoose.Types.ObjectId.isValid(locId)) {
      const locDoc = await Location.findById(locId);
      if (locDoc?.coordinates?.coordinates?.length === 2) {
        targetLng = locDoc.coordinates.coordinates[0]!;
        targetLat = locDoc.coordinates.coordinates[1]!;
      }
    }
  }

  // Base match for equipment
  const matchStage: any = { active: true };

  // Supplier filter
  if (supplierId && mongoose.Types.ObjectId.isValid(supplierId)) {
    matchStage.supplierId = new mongoose.Types.ObjectId(supplierId);
  }

  // Category filter (supports ObjectId or slug)
  if (category) {
    if (mongoose.Types.ObjectId.isValid(category)) {
      matchStage.categoryId = new mongoose.Types.ObjectId(category);
    }
  }

  // Availability filter
  if (availability && availability !== 'all') {
    matchStage.availability = availability;
  }

  // Pricing type filter
  if (pricingType && pricingType !== 'all') {
    matchStage.pricingType = pricingType;
  }

const NATURAL_QUERY_STOP_WORDS = new Set([
  'मला', 'पाहिजे', 'हवे', 'आहे', 'हवा', 'भाड्याने', 'साठी', 'कृपया', 'यंत्र', 'उपकरण',
  'मुझे', 'चाहिए', 'किराए', 'पर', 'किराये', 'की', 'जरूरत', 'है', 'कृपया', 'उपकरण',
  'i', 'need', 'a', 'an', 'the', 'want', 'for', 'rent', 'rental', 'looking', 'please', 'equipment', 'machine',
]);

function extractSearchKeywords(rawQuery: string): string[] {
  if (!rawQuery) return [];
  const words = rawQuery
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[.,/#!$%^&*;:{}=\-_`~()?"']/g, '').trim())
    .filter((w) => w.length > 0);

  const filtered = words.filter((w) => !NATURAL_QUERY_STOP_WORDS.has(w.toLowerCase()));
  return filtered.length > 0 ? filtered : words;
}

// Multilingual text & keyword matching (Marathi, Hindi, English, Natural Voice Queries)
  if (q && q.trim()) {
    const trimmedQ = q.trim();
    const keywordsList = extractSearchKeywords(trimmedQ);
    const orConditions: any[] = [];

    // 1. Full phrase regex
    const escapedFull = trimmedQ.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const fullRegex = new RegExp(escapedFull, 'i');
    orConditions.push(
      { 'name.mr': fullRegex },
      { 'name.hi': fullRegex },
      { 'name.en': fullRegex },
      { 'description.mr': fullRegex },
      { 'description.hi': fullRegex },
      { 'description.en': fullRegex },
      { brand: fullRegex },
      { keywords: fullRegex }
    );

    // 2. Individual extracted keywords (supports "मला ट्रॅक्टर पाहिजे", "मुझे रोटावेटर चाहिए", "I need a tractor")
    for (const kw of keywordsList) {
      if (kw && kw !== trimmedQ) {
        const escapedKw = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const kwRegex = new RegExp(escapedKw, 'i');
        orConditions.push(
          { 'name.mr': kwRegex },
          { 'name.hi': kwRegex },
          { 'name.en': kwRegex },
          { 'description.mr': kwRegex },
          { 'description.hi': kwRegex },
          { 'description.en': kwRegex },
          { brand: kwRegex },
          { keywords: kwRegex }
        );
      }
    }

    matchStage.$or = orConditions;
  }

  // Fetch all matching equipment with populated supplier & category
  const allEquipment = await Equipment.find(matchStage)
    .populate('categoryId', 'name icon slug')
    .populate({
      path: 'supplierId',
      select: 'supplierName ownerName phone whatsappNumber location verified village taluka active languages',
      populate: [
        { path: 'village', select: 'villageName talukaName coordinates' },
        { path: 'taluka', select: 'talukaName coordinates' },
      ],
    })
    .lean();

  // Exclude equipment whose supplier is inactive or not yet verified
  let validEquipment = allEquipment.filter(
    (eq: any) => eq.supplierId && eq.supplierId.active !== false && eq.supplierId.verified === true
  );

  // Strict taluka filter: if taluka is provided, only return equipment belonging to that taluka
  if (taluka && mongoose.Types.ObjectId.isValid(taluka)) {
    validEquipment = validEquipment.filter((eq: any) => {
      const supTalukaId = eq.supplierId?.taluka?._id?.toString() || eq.supplierId?.taluka?.toString();
      return supTalukaId === taluka;
    });
  }

  // Strict village filter: if village is provided, only return equipment belonging to that village
  if (village && mongoose.Types.ObjectId.isValid(village)) {
    validEquipment = validEquipment.filter((eq: any) => {
      const supVillageId = eq.supplierId?.village?._id?.toString() || eq.supplierId?.village?.toString();
      return supVillageId === village;
    });
  }

  // Compute distance and relevance for each equipment
  const parsedRadius = parseInt(radius as string, 10) || 25000;
  let withinRadiusCount = 0;

  validEquipment = validEquipment.map((eq: any) => {
    let distanceInMeters: number | null = null;

    if (
      targetLat != null &&
      targetLng != null &&
      eq.supplierId?.location?.coordinates?.length === 2
    ) {
      const supLng = eq.supplierId.location.coordinates[0];
      const supLat = eq.supplierId.location.coordinates[1];
      distanceInMeters = calculateDistanceInMeters(targetLat, targetLng, supLat, supLng);

      // Attach distance directly onto supplierId for client convenience
      eq.supplierId.distance = distanceInMeters;

      if (distanceInMeters <= parsedRadius) {
        withinRadiusCount++;
      }
    }

    const relevanceScore = q ? calculateRelevanceScore(eq, q.trim()) : 0;
    return { ...eq, _relevance: relevanceScore, _distance: distanceInMeters };
  });

  // Multi-tier sorting
  const availabilityRank: Record<string, number> = {
    available: 4,
    seasonal: 3,
    busy: 2,
    maintenance: 1,
  };

  validEquipment.sort((a: any, b: any) => {
    // 1. Relevance Score (if search query present)
    if (q && b._relevance !== a._relevance) {
      return b._relevance - a._relevance;
    }

    // 2. Availability priority
    const rankA = availabilityRank[a.availability] || 0;
    const rankB = availabilityRank[b.availability] || 0;
    if (rankA !== rankB) {
      return rankB - rankA;
    }

    // 3. Distance (if coordinates available)
    if (targetLat != null && targetLng != null && a._distance != null && b._distance != null) {
      if (a._distance !== b._distance) {
        return a._distance - b._distance;
      }
    }

    // 4. Supplier verification
    const verA = a.supplierId?.verified ? 1 : 0;
    const verB = b.supplierId?.verified ? 1 : 0;
    if (verA !== verB) {
      return verB - verA;
    }

    // 5. Updated / Created date
    return new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
  });

  // Pagination
  const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 20));
  const total = validEquipment.length;
  const paginatedData = validEquipment.slice((pageNum - 1) * limitNum, pageNum * limitNum);

  // Asynchronous Search Logging (fire and forget)
  if (q && q.trim()) {
    SearchLog.create({
      query: q.trim(),
      normalizedQuery: q.trim().toLowerCase(),
      language: ['mr', 'hi', 'en'].includes(lang) ? lang : 'mr',
      categoryId: category && mongoose.Types.ObjectId.isValid(category) ? category : undefined,
      village: village && mongoose.Types.ObjectId.isValid(village) ? village : undefined,
      taluka: taluka && mongoose.Types.ObjectId.isValid(taluka) ? taluka : undefined,
      location: targetLat && targetLng ? { type: 'Point', coordinates: [targetLng, targetLat] } : undefined,
      resultsFound: total,
    }).catch((err) => console.warn('Failed to log search:', err.message));
  }

  return {
    data: paginatedData,
    total,
    page: pageNum,
    limit: limitNum,
    withinRadiusCount,
    radius: parsedRadius,
    hasLocation: targetLat != null && targetLng != null,
    isExtendedRadius: targetLat != null && targetLng != null && withinRadiusCount === 0 && total > 0,
  };
};

export const getAllEquipment = async (page: number = 1, limit: number = 20, search?: string) => {
  const skip = (page - 1) * limit;
  const matchStage: any = { active: true };

  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    matchStage.$or = [
      { 'name.mr': regex },
      { 'name.hi': regex },
      { 'name.en': regex },
      { brand: regex },
      { keywords: regex },
    ];
  }

  const [data, total] = await Promise.all([
    Equipment.find(matchStage)
      .populate('categoryId', 'name slug')
      .populate('supplierId', 'supplierName ownerName phone verified')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 }),
    Equipment.countDocuments(matchStage),
  ]);

  return { data, total };
};
