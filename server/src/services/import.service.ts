import xlsx from 'xlsx';
import { Location } from '../models/Location.js';
import { Supplier } from '../models/Supplier.js';
import { Equipment } from '../models/Equipment.js';
import { EquipmentCategory } from '../models/EquipmentCategory.js';
import { ImportLog, type IImportRowError } from '../models/ImportLog.js';
import { getDefaultEquipmentImage } from '../utils/defaultEquipmentImage.js';

// ============================================================================
// Types
// ============================================================================

export interface ParsedRow {
  rowIndex: number;
  supplierName: string;
  ownerName: string;
  phone: string;
  whatsapp: string;
  village: string;
  taluka: string;
  equipmentName: string;
  brand: string;
  model: string;
  category: string;
  pricingType: string;
  estimatedPrice: string;
  availability: string;
}

export interface ValidatedRow extends ParsedRow {
  valid: boolean;
  errors: { field: string; reason: string }[];
  isDuplicate: boolean;
  duplicateType?: 'supplier' | 'equipment' | 'both';
  resolvedVillageId?: string;
  resolvedTalukaId?: string;
  resolvedCategoryId?: string;
  resolvedSupplierId?: string;
}

export interface ImportPreview {
  importLogId: string;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  rows: ValidatedRow[];
}

export interface ImportResult {
  importLogId: string;
  insertedSuppliers: number;
  insertedEquipment: number;
  skippedSuppliers: number;
  skippedEquipment: number;
  errors: IImportRowError[];
}

// ============================================================================
// Column Name Normalization Map
// ============================================================================

const COLUMN_MAP: Record<string, keyof ParsedRow> = {
  // English columns
  'supplier name': 'supplierName',
  'supplier': 'supplierName',
  'suppliername': 'supplierName',
  'owner name': 'ownerName',
  'owner': 'ownerName',
  'ownername': 'ownerName',
  'phone': 'phone',
  'phone number': 'phone',
  'mobile': 'phone',
  'phonenumber': 'phone',
  'whatsapp': 'whatsapp',
  'whatsapp number': 'whatsapp',
  'whatsappnumber': 'whatsapp',
  'village': 'village',
  'taluka': 'taluka',
  'tehsil': 'taluka',
  'equipment name': 'equipmentName',
  'equipment': 'equipmentName',
  'equipmentname': 'equipmentName',
  'brand': 'brand',
  'model': 'model',
  'category': 'category',
  'pricing type': 'pricingType',
  'pricingtype': 'pricingType',
  'pricing': 'pricingType',
  'estimated price': 'estimatedPrice',
  'estimated price (inr)': 'estimatedPrice',
  'estimated price(inr)': 'estimatedPrice',
  'estimatedprice': 'estimatedPrice',
  'price': 'estimatedPrice',
  'availability': 'availability',
  'status': 'availability',

  // Marathi columns
  'पुरवठादार नाव': 'supplierName',
  'पुरवठादार': 'supplierName',
  'मालक नाव': 'ownerName',
  'मालक': 'ownerName',
  'फोन': 'phone',
  'मोबाइल': 'phone',
  'व्हॉट्सअ‍ॅप': 'whatsapp',
  'गाव': 'village',
  'तालुका': 'taluka',
  'यंत्र नाव': 'equipmentName',
  'यंत्र': 'equipmentName',
  'ब्रँड': 'brand',
  'मॉडेल': 'model',
  'वर्ग': 'category',
  'किंमत प्रकार': 'pricingType',
  'अंदाजे किंमत': 'estimatedPrice',
  'किंमत': 'estimatedPrice',
  'उपलब्धता': 'availability',

  // Hindi columns
  'आपूर्तिकर्ता नाम': 'supplierName',
  'मालिक नाम': 'ownerName',
  'फ़ोन': 'phone',
  'व्हाट्सएप': 'whatsapp',
  'गांव': 'village',
  'तहसील': 'taluka',
  'उपकरण नाम': 'equipmentName',
  'उपकरण': 'equipmentName',
  'ब्रांड': 'brand',
  'मॉडल': 'model',
  'श्रेणी': 'category',
  'मूल्य प्रकार': 'pricingType',
  'अनुमानित मूल्य': 'estimatedPrice',
  'कीमत': 'estimatedPrice',
};

const PRICING_ALIASES: Record<string, string> = {
  'per hour': 'per_hour',
  'per_hour': 'per_hour',
  'hourly': 'per_hour',
  'प्रति तास': 'per_hour',
  'प्रति घंटा': 'per_hour',
  'per acre': 'per_acre',
  'per_acre': 'per_acre',
  'acre': 'per_acre',
  'प्रति एकर': 'per_acre',
  'per day': 'per_day',
  'per_day': 'per_day',
  'daily': 'per_day',
  'प्रति दिवस': 'per_day',
  'प्रति दिन': 'per_day',
  'per trip': 'per_trip',
  'per_trip': 'per_trip',
  'trip': 'per_trip',
  'प्रति ट्रिप': 'per_trip',
  'प्रति यात्रा': 'per_trip',
  'negotiable': 'negotiable',
  'वाटाघाटी': 'negotiable',
  'बातचीत': 'negotiable',
  'contact': 'contact',
  'संपर्क': 'contact',
};

const AVAILABILITY_ALIASES: Record<string, string> = {
  'available': 'available',
  'उपलब्ध': 'available',
  'हो': 'available',
  'हाँ': 'available',
  'yes': 'available',
  'busy': 'busy',
  'unavailable': 'busy',
  'व्यस्त': 'busy',
  'maintenance': 'maintenance',
  'देखभाल': 'maintenance',
  'दुरुस्ती': 'maintenance',
  'seasonal': 'seasonal',
  'हंगामी': 'seasonal',
  'मौसमी': 'seasonal',
};

// ============================================================================
// 1. PARSE — Read Excel/CSV buffer into normalized rows
// ============================================================================

export function parseFile(buffer: Buffer, _filename: string): ParsedRow[] {
  const workbook = xlsx.read(buffer, { type: 'buffer', cellDates: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new Error('No sheets found in uploaded file');

  const sheet = workbook.Sheets[sheetName]!;
  const sheetRows: unknown[][] = xlsx.utils.sheet_to_json(sheet, {
    header: 1,
    defval: '',
  });

  if (sheetRows.length === 0) throw new Error('File is empty — no data rows found');

  // Auto-detect the header row (handles title/banner rows above the table headers)
  let headerRowIdx = 0;
  let bestMatches = 0;
  const scanLimit = Math.min(sheetRows.length, 15);
  for (let r = 0; r < scanLimit; r++) {
    const candidate = sheetRows[r] || [];
    let matches = 0;
    for (const cell of candidate) {
      const normalized = String(cell ?? '').toLowerCase().trim();
      if (normalized && COLUMN_MAP[normalized]) {
        matches++;
      }
    }
    if (matches > bestMatches && matches >= 2) {
      bestMatches = matches;
      headerRowIdx = r;
    }
  }

  const headerCells = (sheetRows[headerRowIdx] || []).map((cell) => String(cell ?? '').trim());
  const dataRows = sheetRows.slice(headerRowIdx + 1);

  const nonEmptyDataRows: { raw: unknown[]; excelRowNum: number }[] = [];
  dataRows.forEach((raw, offset) => {
    const hasContent = (raw || []).some((cell) => String(cell ?? '').trim() !== '');
    if (hasContent) {
      nonEmptyDataRows.push({
        raw: raw || [],
        excelRowNum: headerRowIdx + 2 + offset, // 1-based Excel row number
      });
    }
  });

  if (nonEmptyDataRows.length === 0) throw new Error('File is empty — no data rows found');

  const rows: ParsedRow[] = nonEmptyDataRows.map(({ raw, excelRowNum }) => {
    const row: Partial<ParsedRow> = { rowIndex: excelRowNum };

    headerCells.forEach((header, colIdx) => {
      if (!header) return;
      const normalized = header.toLowerCase().trim();
      const mappedKey = COLUMN_MAP[normalized];
      if (mappedKey && mappedKey !== 'rowIndex') {
        (row as any)[mappedKey] = String(raw[colIdx] ?? '').trim();
      }
    });

    return {
      rowIndex: row.rowIndex!,
      supplierName: row.supplierName || '',
      ownerName: row.ownerName || '',
      phone: row.phone || '',
      whatsapp: row.whatsapp || '',
      village: row.village || '',
      taluka: row.taluka || '',
      equipmentName: row.equipmentName || '',
      brand: row.brand || '',
      model: row.model || '',
      category: row.category || '',
      pricingType: row.pricingType || '',
      estimatedPrice: row.estimatedPrice || '',
      availability: row.availability || '',
    };
  });

  return rows;
}

// ============================================================================
// 2. VALIDATE — Check each row against DB constraints
// ============================================================================

export async function validateRows(rows: ParsedRow[]): Promise<ValidatedRow[]> {
  // Pre-load all locations and categories for fast lookups
  const [allVillages, allTalukas, allCategories, existingSupplierPhones] = await Promise.all([
    Location.find({ type: 'village', active: true }).lean(),
    Location.find({ type: 'taluka', active: true }).lean(),
    EquipmentCategory.find({ active: true }).lean(),
    Supplier.find({}, 'phone').lean(),
  ]);

  // Build lookup maps (case-insensitive + Devanagari matching)
  const villageMap = new Map<string, typeof allVillages[0]>();
  for (const v of allVillages) {
    const keys = [
      v.village?.toLowerCase(),
      v.villageName?.en?.toLowerCase(),
      v.villageName?.mr,
      v.villageName?.hi,
    ].filter(Boolean) as string[];
    for (const k of keys) {
      villageMap.set(k, v);
    }
  }

  const talukaMap = new Map<string, typeof allTalukas[0]>();
  for (const t of allTalukas) {
    const keys = [
      t.taluka?.toLowerCase(),
      t.talukaName?.en?.toLowerCase(),
      t.talukaName?.mr,
      t.talukaName?.hi,
    ].filter(Boolean) as string[];
    for (const k of keys) {
      talukaMap.set(k, t);
    }
  }

  const categoryMap = new Map<string, typeof allCategories[0]>();
  for (const c of allCategories) {
    const slug = c.slug?.toLowerCase() || '';
    const enName = c.name?.en?.toLowerCase() || '';
    const keys = [
      slug,
      slug.replace(/s$/, ''),
      slug.replace(/-/g, ' '),
      slug.replace(/-/g, ' ').replace(/s$/, ''),
      enName,
      enName.replace(/s$/, ''),
      c.name?.mr,
      c.name?.hi,
    ].filter(Boolean) as string[];
    for (const k of keys) {
      categoryMap.set(k, c);
    }
  }

  // Common category synonyms so sheets with general terms (e.g. Tillage, Sowing) resolve cleanly
  const CATEGORY_SLUG_ALIASES: Record<string, string> = {
    tillage: 'rotavators',
    cultivator: 'rotavators',
    plough: 'rotavators',
    sowing: 'seed-drills',
    planter: 'seed-drills',
    seeder: 'seed-drills',
    harvesting: 'harvesters',
    thresher: 'harvesters',
    spraying: 'sprayers',
    irrigation: 'power-tillers',
    tiller: 'power-tillers',
  };
  for (const [alias, targetSlug] of Object.entries(CATEGORY_SLUG_ALIASES)) {
    const targetCat = categoryMap.get(targetSlug);
    if (targetCat && !categoryMap.has(alias)) {
      categoryMap.set(alias, targetCat);
    }
  }

  const existingPhones = new Set(existingSupplierPhones.map((s) => normalizePhone(s.phone)));

  // Track duplicates within the file itself
  const seenPhones = new Map<string, number>(); // phone → first row
  const seenEquipmentKeys = new Map<string, number>(); // phone+equipment → first row

  const validated: ValidatedRow[] = rows.map((row) => {
    const errors: { field: string; reason: string }[] = [];
    let isDuplicate = false;
    let duplicateType: 'supplier' | 'equipment' | 'both' | undefined;

    // --- Required field checks ---
    if (!row.supplierName) errors.push({ field: 'supplierName', reason: 'Supplier Name is required' });
    if (!row.ownerName) errors.push({ field: 'ownerName', reason: 'Owner Name is required' });

    // Phone validation
    const cleanPhone = normalizePhone(row.phone);
    if (!cleanPhone) {
      errors.push({ field: 'phone', reason: 'Phone number is required' });
    } else if (!/^[6-9]\d{9}$/.test(cleanPhone) || /^(\d)\1{9}$/.test(cleanPhone)) {
      errors.push({ field: 'phone', reason: `Invalid phone: "${row.phone}". Must be a real 10-digit Indian mobile` });
    }

    // WhatsApp (optional but validate if present)
    const cleanWhatsapp = normalizePhone(row.whatsapp);
    if (row.whatsapp && cleanWhatsapp && !/^[6-9]\d{9}$/.test(cleanWhatsapp)) {
      errors.push({ field: 'whatsapp', reason: `Invalid WhatsApp: "${row.whatsapp}". Must be 10-digit Indian mobile` });
    }

    // Village validation
    let resolvedVillageId: string | undefined;
    let resolvedTalukaId: string | undefined;
    if (!row.village) {
      errors.push({ field: 'village', reason: 'Village is required' });
    } else {
      const villageKey = row.village.toLowerCase().trim();
      let matchedVillage = villageMap.get(villageKey);

      // Fallback 1: Substring match in all villages
      if (!matchedVillage) {
        matchedVillage = allVillages.find(
          (v) =>
            v.village?.toLowerCase().includes(villageKey) ||
            v.villageName?.en?.toLowerCase().includes(villageKey) ||
            (v.villageName?.mr && v.villageName.mr.includes(row.village))
        );
      }

      // Fallback 2: Village name matches a Taluka headquarters (e.g. Karad, Wai, Satara)
      if (!matchedVillage) {
        const matchedTalukaForVillage = talukaMap.get(villageKey);
        if (matchedTalukaForVillage) {
          matchedVillage = allVillages.find(
            (v) => v.taluka?.toLowerCase() === matchedTalukaForVillage.taluka?.toLowerCase()
          );
          if (matchedVillage) {
            resolvedTalukaId = matchedTalukaForVillage._id.toString();
          }
        }
      }

      if (!matchedVillage) {
        errors.push({ field: 'village', reason: `Invalid Village: "${row.village}". Not found in Satara district` });
      } else {
        resolvedVillageId = matchedVillage._id.toString();
        // Auto-resolve taluka from village if not already resolved
        if (!resolvedTalukaId) {
          const villageTaluka = talukaMap.get(matchedVillage.taluka?.toLowerCase() || '');
          if (villageTaluka) {
            resolvedTalukaId = villageTaluka._id.toString();
          }
        }
      }
    }

    // Taluka validation
    if (!row.taluka && !resolvedTalukaId) {
      errors.push({ field: 'taluka', reason: 'Taluka is required' });
    } else if (row.taluka && !resolvedTalukaId) {
      const talukaKey = row.taluka.toLowerCase().trim();
      const matchedTaluka = talukaMap.get(talukaKey);
      if (!matchedTaluka) {
        errors.push({ field: 'taluka', reason: `Invalid Taluka: "${row.taluka}". Not found in Satara district` });
      } else {
        resolvedTalukaId = matchedTaluka._id.toString();
      }
    }

    // Equipment name
    if (!row.equipmentName) {
      errors.push({ field: 'equipmentName', reason: 'Equipment Name is required' });
    }

    // Category validation
    let resolvedCategoryId: string | undefined;
    if (!row.category) {
      errors.push({ field: 'category', reason: 'Category is required' });
    } else {
      const catKey = row.category.toLowerCase().trim();
      const matchedCat = categoryMap.get(catKey);
      if (!matchedCat) {
        errors.push({ field: 'category', reason: `Invalid Category: "${row.category}". Not found in system` });
      } else {
        resolvedCategoryId = matchedCat._id.toString();
      }
    }

    // Pricing type normalization
    if (row.pricingType) {
      const normalizedPricing = PRICING_ALIASES[row.pricingType.toLowerCase().trim()];
      if (!normalizedPricing) {
        errors.push({
          field: 'pricingType',
          reason: `Invalid Pricing Type: "${row.pricingType}". Use: per_hour, per_acre, per_day, per_trip, negotiable, contact`,
        });
      }
    }

    // Availability normalization
    if (row.availability) {
      const normalizedAvail = AVAILABILITY_ALIASES[row.availability.toLowerCase().trim()];
      if (!normalizedAvail) {
        errors.push({
          field: 'availability',
          reason: `Invalid Availability: "${row.availability}". Use: available, busy, maintenance, seasonal`,
        });
      }
    }

    // Estimated price validation
    if (row.estimatedPrice) {
      const priceStr = row.estimatedPrice.replace(/[₹,\s]/g, '');
      if (priceStr && isNaN(Number(priceStr))) {
        errors.push({ field: 'estimatedPrice', reason: `Invalid Price: "${row.estimatedPrice}". Must be a number` });
      }
    }

    // --- Duplicate checks ---
    if (cleanPhone) {
      // Check against existing DB suppliers
      if (existingPhones.has(cleanPhone)) {
        isDuplicate = true;
        duplicateType = 'supplier';
      }

      // Check within file
      const prevRow = seenPhones.get(cleanPhone);
      if (prevRow !== undefined) {
        isDuplicate = true;
        duplicateType = duplicateType === 'supplier' ? 'both' : 'supplier';
      } else {
        seenPhones.set(cleanPhone, row.rowIndex);
      }

      // Equipment duplicate: same supplier phone + same equipment name
      if (row.equipmentName) {
        const equipKey = `${cleanPhone}_${row.equipmentName.toLowerCase()}`;
        const prevEquipRow = seenEquipmentKeys.get(equipKey);
        if (prevEquipRow !== undefined) {
          isDuplicate = true;
          duplicateType = duplicateType || 'equipment';
        } else {
          seenEquipmentKeys.set(equipKey, row.rowIndex);
        }
      }
    }

    return {
      ...row,
      phone: cleanPhone || row.phone,
      whatsapp: cleanWhatsapp || row.whatsapp,
      valid: errors.length === 0,
      errors,
      isDuplicate,
      duplicateType,
      resolvedVillageId,
      resolvedTalukaId,
      resolvedCategoryId,
    };
  });

  return validated;
}

// ============================================================================
// 3. CONFIRM INSERT — Safely upsert validated data into MongoDB
// ============================================================================

export async function confirmImport(
  rows: ValidatedRow[],
  importLogId: string,
  _adminId: string
): Promise<ImportResult> {
  const result: ImportResult = {
    importLogId,
    insertedSuppliers: 0,
    insertedEquipment: 0,
    skippedSuppliers: 0,
    skippedEquipment: 0,
    errors: [],
  };

  // Group rows by supplier phone to avoid duplicate inserts
  const supplierGroups = new Map<string, ValidatedRow[]>();
  for (const row of rows) {
    if (!row.valid) continue;
    const phone = normalizePhone(row.phone);
    if (!phone) continue;
    const existing = supplierGroups.get(phone) || [];
    existing.push(row);
    supplierGroups.set(phone, existing);
  }

  for (const [phone, groupRows] of supplierGroups) {
    const firstRow = groupRows[0]!;

    try {
      // --- 1. Find or Create Supplier ---
      let supplier = await Supplier.findOne({ phone });

      if (supplier) {
        // Supplier already exists in DB — skip creating, but use their ID for equipment
        result.skippedSuppliers++;
      } else {
        // Resolve location for default coordinates
        const villageDoc = firstRow.resolvedVillageId
          ? await Location.findById(firstRow.resolvedVillageId)
          : null;
        const talukaDoc = firstRow.resolvedTalukaId
          ? await Location.findById(firstRow.resolvedTalukaId)
          : null;

        const defaultCoords: [number, number] = villageDoc?.coordinates?.coordinates ||
          talukaDoc?.coordinates?.coordinates || [73.9905, 17.6864]; // Satara city center fallback

        supplier = new Supplier({
          supplierName: firstRow.supplierName,
          ownerName: firstRow.ownerName,
          phone,
          whatsappNumber: firstRow.whatsapp || phone,
          address: { line1: firstRow.village || 'N/A' },
          village: firstRow.resolvedVillageId,
          taluka: firstRow.resolvedTalukaId,
          district: 'Satara',
          state: 'Maharashtra',
          location: {
            type: 'Point',
            coordinates: defaultCoords,
          },
          languages: ['mr'],
          verified: false,
          active: true,
        });

        await supplier.save();
        result.insertedSuppliers++;
      }

      // --- 2. Insert Equipment for this supplier ---
      for (const row of groupRows) {
        try {
          // Check for existing equipment (prevent duplicates)
          const existingEquip = await Equipment.findOne({
            supplierId: supplier._id,
            'name.en': { $regex: new RegExp(`^${escapeRegex(row.equipmentName)}$`, 'i') },
          });

          if (existingEquip) {
            result.skippedEquipment++;
            continue;
          }

          const normalizedPricing =
            PRICING_ALIASES[row.pricingType?.toLowerCase().trim()] || 'contact';
          const normalizedAvail =
            AVAILABILITY_ALIASES[row.availability?.toLowerCase().trim()] || 'available';

          // Parse estimated price
          const priceStr = (row.estimatedPrice || '').replace(/[₹,\s]/g, '');
          const priceNum = priceStr ? Number(priceStr) : undefined;

          const equipment = new Equipment({
            supplierId: supplier._id,
            name: {
              en: row.equipmentName,
              mr: row.equipmentName, // Admin can update multilingual names later
              hi: row.equipmentName,
            },
            categoryId: row.resolvedCategoryId,
            brand: row.brand || undefined,
            equipmentModel: row.model || undefined,
            images: [getDefaultEquipmentImage(row.equipmentName, row.category)],
            pricingType: normalizedPricing,
            estimatedPrice: priceNum
              ? { min: priceNum, max: priceNum, currency: 'INR' }
              : undefined,
            availability: normalizedAvail,
            negotiable: true,
            keywords: [
              row.equipmentName.toLowerCase(),
              row.brand?.toLowerCase(),
              row.category?.toLowerCase(),
            ].filter(Boolean),
            active: true,
          });

          await equipment.save();
          result.insertedEquipment++;
        } catch (equipErr: any) {
          result.errors.push({
            row: row.rowIndex,
            field: 'equipment',
            value: row.equipmentName,
            reason: equipErr.message || 'Failed to insert equipment',
          });
        }
      }
    } catch (suppErr: any) {
      for (const row of groupRows) {
        result.errors.push({
          row: row.rowIndex,
          field: 'supplier',
          value: `${row.supplierName} (${phone})`,
          reason: suppErr.message || 'Failed to create supplier',
        });
      }
    }
  }

  // Update import log
  await ImportLog.findByIdAndUpdate(importLogId, {
    status: 'confirmed',
    insertedSuppliers: result.insertedSuppliers,
    insertedEquipment: result.insertedEquipment,
    skippedSuppliers: result.skippedSuppliers,
    skippedEquipment: result.skippedEquipment,
    rowErrors: result.errors,
    completedAt: new Date(),
  });

  return result;
}

// ============================================================================
// Helpers
// ============================================================================

function normalizePhone(phone: string): string {
  if (!phone) return '';
  // Remove all non-digit characters
  let digits = phone.replace(/\D/g, '');
  // Remove country code prefix (+91, 091, 91)
  if (digits.startsWith('91') && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith('091') && digits.length === 13) {
    digits = digits.slice(3);
  } else if (digits.startsWith('0') && digits.length === 11) {
    digits = digits.slice(1);
  }
  return digits;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
