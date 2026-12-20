import { createRequire } from 'module';
const require = createRequire(import.meta.url);

import type { ParsedRow } from './import.service.js';

export interface ParsedPdfRow extends ParsedRow {
  confidenceScore: number; // 0 - 100
  confidenceLevel: 'high' | 'medium' | 'low';
  rawSnippet?: string; // snippet from PDF for context
}

// Known Satara Taluka names for heuristic detection
const SATARA_TALUKA_NAMES = [
  'satara', 'सातारा', 'सतारा',
  'karad', 'कराड',
  'patan', 'पाटण', 'पाटन',
  'koregaon', 'कोरेगाव', 'कोरेगांव',
  'wai', 'वाई',
  'phaltan', 'फलटण', 'फलटन',
  'khandala', 'खंडाळा', 'खंडाला',
  'man', 'माण',
  'khatav', 'खटाव',
  'jaoli', 'जावळी', 'जावली',
  'mahabaleshwar', 'महाबळेश्वर', 'महाबलेश्वर',
];

// Known category names for heuristic detection
const CATEGORY_NAMES = [
  'tractor', 'tractors', 'ट्रॅक्टर', 'ट्रैक्टर',
  'rotavator', 'rotavators', 'रोटावेटर',
  'harvester', 'harvesters', 'हार्वेस्टर',
  'power tiller', 'power-tiller', 'power tillers', 'पॉवर टिलर', 'पावर टिलर',
  'seed drill', 'seed-drill', 'seed drills', 'पेरणी यंत्र', 'सीड ड्रिल',
  'sprayer', 'sprayers', 'फवारणी यंत्र', 'स्प्रेयर',
  'plough', 'नांगर',
  'trolley', 'ट्रॉली',
];

// Known brands
const BRAND_NAMES = [
  'mahindra', 'महिंद्रा',
  'john deere', 'जॉन डीअर',
  'swaraj', 'स्वराज',
  'tafe', 'टॅफे',
  'sonalika', 'सोनालिका',
  'kubota', 'कुबोटा',
  'new holland', 'न्यू हॉलंड',
  'shaktiman', 'शक्तिमान',
  'aspee', 'अस्पी',
  'vst', 'व्हीएसटी',
  'massey ferguson', 'मॅसी',
];

/**
 * 1. Extract raw text from PDF buffer
 */
export async function extractTextFromPdf(buffer: Buffer): Promise<{ text: string; numPages: number }> {
  let parser: any = null;
  try {
    const pdfParseModule = require('pdf-parse');
    const PDFParseClass = pdfParseModule.PDFParse || pdfParseModule;

    if (typeof PDFParseClass === 'function') {
      try {
        // pdf-parse 2.x class API
        parser = new PDFParseClass({ data: buffer });
        const data = await parser.getText();
        return {
          text: data?.text || '',
          numPages: data?.total || data?.pages?.length || 1,
        };
      } catch {
        // Fallback for function-style invocation
        const data = await (PDFParseClass as any)(buffer);
        return {
          text: data.text || '',
          numPages: data.numpages || 1,
        };
      }
    } else {
      throw new Error('Unsupported pdf-parse module format');
    }
  } catch (error: any) {
    throw new Error(`Failed to parse PDF document: ${error.message || 'Corrupt or unreadable PDF'}`);
  } finally {
    if (parser && typeof parser.destroy === 'function') {
      try {
        await parser.destroy();
      } catch {
        // ignore cleanup error
      }
    }
  }
}

/**
 * 2. Parse raw PDF text into structured candidate rows with confidence scoring
 */
export function parsePdfText(rawText: string): ParsedPdfRow[] {
  if (!rawText || rawText.trim().length === 0) {
    return [];
  }

  const cleanText = preprocessPdfText(rawText);
  const lines = cleanText.split('\n').map((l) => l.trim()).filter(Boolean);

  if (lines.length === 0) return [];

  // Try Strategy 1: Tabular data
  const tableRows = tryParseTable(lines);
  if (tableRows.length > 0) {
    return tableRows;
  }

  // Try Strategy 2: Key-Value / Block format
  const blockRows = tryParseBlocks(lines);
  if (blockRows.length > 0) {
    return blockRows;
  }

  // Try Strategy 3: Heuristic line scanning
  const heuristicRows = scanLinesHeuristic(lines);
  return heuristicRows;
}

/**
 * Preprocess PDF text: strip headers, footers, pagination
 */
function preprocessPdfText(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    // Remove pagination lines like "Page 1 of 5", "Page 2"
    .replace(/Page\s+\d+\s+(?:of\s+\d+)?/gi, '')
    .replace(/---\s*Page\s*\d+\s*---/gi, '')
    // Normalize multi-spaces but keep single newlines
    .replace(/[ \t]{3,}/g, '   ');
}

/**
 * Strategy 1: Detect and parse table formatted lines
 */
function tryParseTable(lines: string[]): ParsedPdfRow[] {
  const rows: ParsedPdfRow[] = [];

  // Look for header line containing key table headers
  let headerIndex = -1;
  const headerKeywords = ['supplier', 'owner', 'phone', 'mobile', 'village', 'taluka', 'equipment', 'tractor', 'price'];

  for (let i = 0; i < Math.min(lines.length, 15); i++) {
    const lineLower = lines[i]!.toLowerCase();
    const matchCount = headerKeywords.filter((k) => lineLower.includes(k)).length;
    if (matchCount >= 2) {
      headerIndex = i;
      break;
    }
  }

  if (headerIndex === -1) return [];

  // Header found — parse data lines that follow
  let rowIdx = 1;
  for (let i = headerIndex + 1; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.startsWith('---') || line.startsWith('===') || line.length < 5) continue;

    // Split on tabs, pipes, or 2+ consecutive spaces
    const parts = line.includes('\t')
      ? line.split('\t')
      : line.includes('|')
      ? line.split('|')
      : line.split(/\s{2,}/);

    const cleanParts = parts.map((p) => p.trim()).filter(Boolean);

    // If we have at least 3 parts and one part looks like a phone number
    const phoneIdx = cleanParts.findIndex((p) => /[6-9]\d{9}/.test(p.replace(/\D/g, '')));

    if (cleanParts.length >= 3 || phoneIdx !== -1) {
      const parsed = extractFromParts(cleanParts, rowIdx, line);
      if (parsed) {
        rows.push(parsed);
        rowIdx++;
      }
    }
  }

  return rows;
}

/**
 * Strategy 2: Parse Key-Value / Block format
 * (e.g. Supplier: ... \n Phone: ... \n Village: ...)
 */
function tryParseBlocks(lines: string[]): ParsedPdfRow[] {
  const rows: ParsedPdfRow[] = [];
  const blocks: string[][] = [];
  let currentBlock: string[] = [];

  for (const line of lines) {
    // Detect block boundary: numbered header (1., 2.), or "Supplier:", or empty gap
    const isNewBlock =
      /^(?:\d+[.)]\s+|supplier\s*[:=-]|पुरवठादार\s*[:=-]|आपूर्तिकर्ता\s*[:=-])/i.test(line);

    if (isNewBlock && currentBlock.length > 0) {
      blocks.push(currentBlock);
      currentBlock = [line];
    } else {
      currentBlock.push(line);
    }
  }
  if (currentBlock.length > 0) {
    blocks.push(currentBlock);
  }

  let rowIdx = 1;
  for (const block of blocks) {
    const blockText = block.join('\n');
    const parsed = extractFromBlock(blockText, rowIdx);
    if (parsed && (parsed.supplierName || parsed.phone || parsed.equipmentName)) {
      rows.push(parsed);
      rowIdx++;
    }
  }

  return rows;
}

/**
 * Strategy 3: Heuristic scan for phone numbers and surrounding context
 */
function scanLinesHeuristic(lines: string[]): ParsedPdfRow[] {
  const rows: ParsedPdfRow[] = [];
  let rowIdx = 1;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    // Search for 10-digit Indian phone number
    const phoneMatch = line.match(/(?:(?:\+?91[\s-]?)?|[0]?)([6-9]\d{9})/);

    if (phoneMatch) {
      const phone = phoneMatch[1]!;
      // Look at current line, previous line, and next line for context
      const contextLines = [
        i > 0 ? lines[i - 1] : '',
        line,
        i < lines.length - 1 ? lines[i + 1] : '',
      ].filter(Boolean) as string[];

      const contextText = contextLines.join(' ');
      const parsed = extractFromContext(contextText, phone, rowIdx, line);
      if (parsed) {
        rows.push(parsed);
        rowIdx++;
      }
    }
  }

  return rows;
}

/**
 * Helper to extract fields from a block of text with regex patterns
 */
function extractFromBlock(text: string, rowIndex: number): ParsedPdfRow {
  // 1. Phone & WhatsApp
  const phoneMatch = text.match(/(?:Phone|Mob|Mobile|Contact|मोबाईल|फोन|संपर्क)\s*[:=-]?\s*([+0-9\s-]{10,15})/i) ||
                     text.match(/(?:(?:\+?91[\s-]?)?|[0]?)([6-9]\d{9})/);
  const cleanPhone = phoneMatch ? phoneMatch[1]!.replace(/\D/g, '').slice(-10) : '';

  const whatsappMatch = text.match(/(?:WhatsApp|व्हाट्सअ‍ॅप|व्हाट्सएप)\s*[:=-]?\s*([+0-9\s-]{10,15})/i);
  const cleanWhatsapp = whatsappMatch ? whatsappMatch[1]!.replace(/\D/g, '').slice(-10) : cleanPhone;

  // 2. Supplier & Owner
  const supplierMatch = text.match(/(?:Supplier|Business|Shop|Center|Kendra|Agency|पुरवठादार|आपूर्तिकर्ता)\s*(?:Name)?\s*[:=-]\s*([^\n\r,]+)/i);
  let supplierName = supplierMatch ? supplierMatch[1]!.trim() : '';

  const ownerMatch = text.match(/(?:Owner|Person|Contact Person|मालक|मालिक)\s*(?:Name)?\s*[:=-]\s*([^\n\r,]+)/i);
  let ownerName = ownerMatch ? ownerMatch[1]!.trim() : '';

  if (!supplierName && ownerName) supplierName = ownerName;
  if (!ownerName && supplierName) ownerName = supplierName;

  // 3. Taluka & Village
  const talukaMatch = text.match(/(?:Taluka|Tehsil|तालुका|तहसील)\s*[:=-]\s*([^\n\r,]+)/i);
  let taluka = talukaMatch ? talukaMatch[1]!.trim() : '';

  const villageMatch = text.match(/(?:Village|Town|City|Location|गाव|गांव|पत्ता)\s*[:=-]\s*([^\n\r,]+)/i);
  let village = villageMatch ? villageMatch[1]!.trim() : '';

  // Check if Satara taluka keyword is in text
  if (!taluka) {
    const textLower = text.toLowerCase();
    for (const t of SATARA_TALUKA_NAMES) {
      if (textLower.includes(t)) {
        taluka = capitalize(t);
        break;
      }
    }
  }

  if (!village && taluka) village = taluka;

  // 4. Equipment, Brand, Model & Category
  const equipMatch = text.match(/(?:Equipment|Machinery|Machine|यंत्र|उपकरण)\s*(?:Name)?\s*[:=-]\s*([^\n\r,]+)/i);
  let equipmentName = equipMatch ? equipMatch[1]!.trim() : '';

  const brandMatch = text.match(/(?:Brand|Make|कंपनी|ब्रँड|ब्रांड)\s*[:=-]\s*([^\n\r,]+)/i);
  let brand = brandMatch ? brandMatch[1]!.trim() : '';

  const modelMatch = text.match(/(?:Model|मॉडेल|मॉडल)\s*[:=-]\s*([^\n\r,]+)/i);
  let model = modelMatch ? modelMatch[1]!.trim() : '';

  const catMatch = text.match(/(?:Category|Type|प्रकार|वर्ग|श्रेणी)\s*[:=-]\s*([^\n\r,]+)/i);
  let category = catMatch ? catMatch[1]!.trim() : '';

  // Auto-detect brand from text if missing
  if (!brand) {
    const textLower = text.toLowerCase();
    for (const b of BRAND_NAMES) {
      if (textLower.includes(b)) {
        brand = capitalize(b);
        break;
      }
    }
  }

  // Auto-detect category from text if missing
  if (!category) {
    const textLower = text.toLowerCase();
    for (const c of CATEGORY_NAMES) {
      if (textLower.includes(c)) {
        category = capitalize(c);
        break;
      }
    }
  }

  if (!equipmentName && (brand || category)) {
    equipmentName = `${brand} ${category}`.trim();
  }

  // 5. Price & Pricing Type
  const priceMatch = text.match(/(?:Price|Rent|Rate|भाडे|दर|किंमत|कीमत)\s*[:=-]\s*(?:₹|Rs\.?)?\s*([0-9,]+)/i);
  const estimatedPrice = priceMatch ? priceMatch[1]!.replace(/,/g, '') : '';

  let pricingType = 'per_hour';
  if (/per\s*acre|प्रति\s*एकर/i.test(text)) pricingType = 'per_acre';
  else if (/per\s*day|प्रति\s*दिवस|प्रति\s*दिन/i.test(text)) pricingType = 'per_day';
  else if (/per\s*trip|प्रति\s*ट्रिप/i.test(text)) pricingType = 'per_trip';
  else if (/negotiable|वाटाघाटी/i.test(text)) pricingType = 'negotiable';

  // 6. Availability
  let availability = 'available';
  if (/busy|व्यस्त/i.test(text)) availability = 'busy';
  else if (/maintenance|दुरुस्ती/i.test(text)) availability = 'maintenance';
  else if (/seasonal|हंगामी/i.test(text)) availability = 'seasonal';

  // Calculate confidence score
  const { score, level } = calculateConfidence({
    phone: cleanPhone,
    supplierName,
    equipmentName,
    village,
    taluka,
    category,
    estimatedPrice,
  });

  return {
    rowIndex,
    supplierName: supplierName || 'Unknown Supplier',
    ownerName: ownerName || supplierName || 'Unknown Owner',
    phone: cleanPhone,
    whatsapp: cleanWhatsapp,
    village: village || 'Satara',
    taluka: taluka || 'Satara',
    equipmentName: equipmentName || 'Tractor',
    brand,
    model,
    category: category || 'Tractor',
    pricingType,
    estimatedPrice,
    availability,
    confidenceScore: score,
    confidenceLevel: level,
    rawSnippet: text.slice(0, 150),
  };
}

/**
 * Helper to extract fields from table parts
 */
function extractFromParts(parts: string[], rowIndex: number, rawLine: string): ParsedPdfRow | null {
  let phone = '';
  let supplierName = '';
  let ownerName = '';
  let village = '';
  let taluka = '';
  let equipmentName = '';
  let brand = '';
  let model = '';
  let category = '';
  let estimatedPrice = '';
  let pricingType = 'per_hour';
  let availability = 'available';

  for (const part of parts) {
    const digits = part.replace(/\D/g, '');
    if (digits.length === 10 && /^[6-9]/.test(digits)) {
      phone = digits;
      continue;
    }

    const num = part.replace(/[₹,Rs\s]/g, '');
    if (/^\d{3,5}$/.test(num) && !phone) {
      estimatedPrice = num;
      continue;
    }

    const partLower = part.toLowerCase();

    // Check if part matches Taluka
    if (!taluka) {
      const matchTaluka = SATARA_TALUKA_NAMES.find((t) => partLower === t || partLower.includes(t));
      if (matchTaluka) {
        taluka = capitalize(matchTaluka);
        if (!village) village = taluka;
        continue;
      }
    }

    // Check if part matches Category
    if (!category) {
      const matchCat = CATEGORY_NAMES.find((c) => partLower === c || partLower.includes(c));
      if (matchCat) {
        category = capitalize(matchCat);
        continue;
      }
    }

    // Check if part matches Brand
    if (!brand) {
      const matchBrand = BRAND_NAMES.find((b) => partLower === b || partLower.includes(b));
      if (matchBrand) {
        brand = capitalize(matchBrand);
        continue;
      }
    }

    // Name assignment
    if (!supplierName) {
      supplierName = part;
    } else if (!ownerName) {
      ownerName = part;
    } else if (!equipmentName) {
      equipmentName = part;
    } else if (!village) {
      village = part;
    }
  }

  if (!supplierName && !phone && !equipmentName) return null;

  if (!supplierName) supplierName = 'Unknown Supplier';
  if (!ownerName) ownerName = supplierName;
  if (!equipmentName) equipmentName = `${brand || ''} ${category || 'Tractor'}`.trim();
  if (!category) category = 'Tractor';
  if (!village) village = taluka || 'Satara';
  if (!taluka) taluka = 'Satara';

  const { score, level } = calculateConfidence({
    phone,
    supplierName,
    equipmentName,
    village,
    taluka,
    category,
    estimatedPrice,
  });

  return {
    rowIndex,
    supplierName,
    ownerName,
    phone,
    whatsapp: phone,
    village,
    taluka,
    equipmentName,
    brand,
    model,
    category,
    pricingType,
    estimatedPrice,
    availability,
    confidenceScore: score,
    confidenceLevel: level,
    rawSnippet: rawLine.slice(0, 150),
  };
}

/**
 * Helper to extract from line context
 */
function extractFromContext(context: string, phone: string, rowIndex: number, rawLine: string): ParsedPdfRow {
  const contextLower = context.toLowerCase();

  let taluka = 'Satara';
  for (const t of SATARA_TALUKA_NAMES) {
    if (contextLower.includes(t)) {
      taluka = capitalize(t);
      break;
    }
  }

  let category = 'Tractor';
  for (const c of CATEGORY_NAMES) {
    if (contextLower.includes(c)) {
      category = capitalize(c);
      break;
    }
  }

  let brand = '';
  for (const b of BRAND_NAMES) {
    if (contextLower.includes(b)) {
      brand = capitalize(b);
      break;
    }
  }

  // Look for price
  const priceMatch = context.match(/(?:₹|Rs\.?)\s*([0-9,]+)/i) || context.match(/\b([0-9]{3,4})\s*(?:\/|per|प्रति)/i);
  const estimatedPrice = priceMatch ? priceMatch[1]!.replace(/,/g, '') : '';

  // Extract name: clean out phone and numbers
  let supplierName = rawLine
    .replace(/(?:\+?91[\s-]?)?[6-9]\d{9}/g, '')
    .replace(/[0-9,₹:-]/g, '')
    .trim();

  if (supplierName.length < 3) supplierName = 'Agro Supplier';

  const { score, level } = calculateConfidence({
    phone,
    supplierName,
    equipmentName: `${brand} ${category}`.trim(),
    village: taluka,
    taluka,
    category,
    estimatedPrice,
  });

  return {
    rowIndex,
    supplierName,
    ownerName: supplierName,
    phone,
    whatsapp: phone,
    village: taluka,
    taluka,
    equipmentName: `${brand} ${category}`.trim() || 'Tractor',
    brand,
    model: '',
    category,
    pricingType: 'per_hour',
    estimatedPrice,
    availability: 'available',
    confidenceScore: score,
    confidenceLevel: level,
    rawSnippet: rawLine.slice(0, 150),
  };
}

/**
 * Compute confidence score (0-100) and confidence level (high/medium/low)
 */
function calculateConfidence(fields: {
  phone: string;
  supplierName: string;
  equipmentName: string;
  village: string;
  taluka: string;
  category: string;
  estimatedPrice: string;
}): { score: number; level: 'high' | 'medium' | 'low' } {
  let score = 0;

  // Phone is highest weight (+30)
  if (fields.phone && /^[6-9]\d{9}$/.test(fields.phone)) score += 30;

  // Supplier Name (+20)
  if (fields.supplierName && fields.supplierName !== 'Unknown Supplier' && fields.supplierName.length >= 3) {
    score += 20;
  }

  // Equipment Name (+20)
  if (fields.equipmentName && fields.equipmentName.length >= 3) score += 20;

  // Geographic match (+15)
  if (fields.village && fields.taluka && fields.village !== 'Satara') score += 15;
  else if (fields.taluka) score += 10;

  // Category match (+10)
  if (fields.category) score += 10;

  // Price (+5)
  if (fields.estimatedPrice) score += 5;

  score = Math.min(100, Math.max(0, score));

  const level: 'high' | 'medium' | 'low' =
    score >= 80 ? 'high' : score >= 50 ? 'medium' : 'low';

  return { score, level };
}

function capitalize(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}
