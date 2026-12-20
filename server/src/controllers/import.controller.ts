import type { Request, Response } from 'express';
import { catchAsync } from '../utils/catchAsync.js';
import { sendResponse, sendError } from '../utils/ApiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import { ImportLog } from '../models/ImportLog.js';
import {
  parseFile,
  validateRows,
  confirmImport as confirmImportService,
  type ValidatedRow,
} from '../services/import.service.js';
import {
  extractTextFromPdf,
  parsePdfText,
  type ParsedPdfRow,
} from '../services/pdf-import.service.js';

// ============================================================================
// 1. UPLOAD & PARSE EXCEL / CSV — Parse file and return preview
// ============================================================================

export const uploadAndParse = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload an Excel (.xlsx/.xls), CSV, or PDF file');
  }

  const filename = req.file.originalname;
  const ext = filename.split('.').pop()?.toLowerCase();

  // If file is PDF, route to PDF handler
  if (ext === 'pdf') {
    return handlePdfUpload(req, res);
  }

  if (!ext || !['xlsx', 'xls', 'csv'].includes(ext)) {
    throw new ApiError(400, 'Unsupported file format. Use .xlsx, .xls, .csv, or .pdf');
  }

  try {
    // 1. Parse the file
    const parsedRows = parseFile(req.file.buffer, filename);

    // 2. Validate all rows
    const validatedRows = await validateRows(parsedRows);

    const validCount = validatedRows.filter((r) => r.valid && !r.isDuplicate).length;
    const invalidCount = validatedRows.filter((r) => !r.valid).length;
    const duplicateCount = validatedRows.filter((r) => r.isDuplicate).length;

    // 3. Create an import log entry
    const adminId = (req as any).admin?._id || (req as any).admin?.id;
    const importLog = await ImportLog.create({
      adminId,
      filename,
      fileType: ext as 'xlsx' | 'xls' | 'csv',
      totalRows: validatedRows.length,
      validRows: validCount,
      invalidRows: invalidCount,
      duplicateRows: duplicateCount,
      status: 'validated',
      rowErrors: validatedRows
        .filter((r) => !r.valid)
        .flatMap((r) =>
          r.errors.map((e) => ({
            row: r.rowIndex,
            field: e.field,
            value: (r as any)[e.field] || '',
            reason: e.reason,
          }))
        ),
    });

    sendResponse(
      res,
      200,
      {
        importLogId: importLog._id.toString(),
        fileType: ext,
        totalRows: validatedRows.length,
        validRows: validCount,
        invalidRows: invalidCount,
        duplicateRows: duplicateCount,
        rows: validatedRows,
      },
      'File parsed and validated successfully'
    );
  } catch (error: any) {
    sendError(res, 400, error.message || 'Failed to parse file', 'PARSE_ERROR');
  }
});

// ============================================================================
// 2. UPLOAD & PARSE PDF — Extract text, detect structure, score confidence
// ============================================================================

export const uploadPdf = catchAsync(async (req: Request, res: Response) => {
  return handlePdfUpload(req, res);
});

async function handlePdfUpload(req: Request, res: Response) {
  if (!req.file) {
    throw new ApiError(400, 'Please upload a PDF document');
  }

  const filename = req.file.originalname;

  try {
    // 1. Extract text from PDF
    const { text, numPages } = await extractTextFromPdf(req.file.buffer);

    if (!text || text.trim().length < 15) {
      // Scanned image or empty PDF with no selectable text
      return sendResponse(
        res,
        200,
        {
          importLogId: null,
          fileType: 'pdf',
          numPages,
          unparseable: true,
          message:
            'No selectable text could be extracted from this PDF. It may be a scanned image. You can add entries manually below.',
          totalRows: 0,
          validRows: 0,
          invalidRows: 0,
          duplicateRows: 0,
          rows: [],
        },
        'PDF has no readable text'
      );
    }

    // 2. Parse structured supplier & equipment records from PDF text
    const parsedPdfRows: ParsedPdfRow[] = parsePdfText(text);

    if (parsedPdfRows.length === 0) {
      return sendResponse(
        res,
        200,
        {
          importLogId: null,
          fileType: 'pdf',
          numPages,
          unparseable: true,
          message:
            'Could not reliably detect supplier or equipment records from this PDF layout. You can add entries manually below.',
          totalRows: 0,
          validRows: 0,
          invalidRows: 0,
          duplicateRows: 0,
          rows: [],
          rawTextSample: text.slice(0, 600),
        },
        'No structured rows detected'
      );
    }

    // 3. Validate against DB constraints
    const validatedRows = await validateRows(parsedPdfRows);

    // Merge confidence scores and snippets back onto validated rows
    const rowsWithConfidence = validatedRows.map((vRow, idx) => {
      const pRow = parsedPdfRows[idx];
      return {
        ...vRow,
        confidenceScore: pRow?.confidenceScore ?? 70,
        confidenceLevel: pRow?.confidenceLevel ?? 'medium',
        rawSnippet: pRow?.rawSnippet ?? '',
      };
    });

    const validCount = rowsWithConfidence.filter((r) => r.valid && !r.isDuplicate).length;
    const invalidCount = rowsWithConfidence.filter((r) => !r.valid).length;
    const duplicateCount = rowsWithConfidence.filter((r) => r.isDuplicate).length;

    // Calculate average confidence score
    const avgConfidence = Math.round(
      rowsWithConfidence.reduce((acc, r) => acc + (r.confidenceScore || 0), 0) /
        rowsWithConfidence.length
    );

    // 4. Create an import log entry
    const adminId = (req as any).admin?._id || (req as any).admin?.id;
    const importLog = await ImportLog.create({
      adminId,
      filename,
      fileType: 'pdf',
      totalRows: rowsWithConfidence.length,
      validRows: validCount,
      invalidRows: invalidCount,
      duplicateRows: duplicateCount,
      status: 'validated',
      rowErrors: rowsWithConfidence
        .filter((r) => !r.valid)
        .flatMap((r) =>
          r.errors.map((e) => ({
            row: r.rowIndex,
            field: e.field,
            value: (r as any)[e.field] || '',
            reason: e.reason,
          }))
        ),
    });

    sendResponse(
      res,
      200,
      {
        importLogId: importLog._id.toString(),
        fileType: 'pdf',
        numPages,
        unparseable: false,
        averageConfidence: avgConfidence,
        totalRows: rowsWithConfidence.length,
        validRows: validCount,
        invalidRows: invalidCount,
        duplicateRows: duplicateCount,
        rows: rowsWithConfidence,
        rawTextSample: text.slice(0, 400),
      },
      `PDF parsed: ${rowsWithConfidence.length} records extracted (${avgConfidence}% confidence)`
    );
  } catch (error: any) {
    sendError(res, 400, error.message || 'Failed to extract text from PDF', 'PDF_PARSE_ERROR');
  }
}

// ============================================================================
// 3. RE-VALIDATE — Validate corrected rows (after admin edits)
// ============================================================================

export const revalidate = catchAsync(async (req: Request, res: Response) => {
  const { rows, importLogId } = req.body;

  if (!rows || !Array.isArray(rows) || rows.length === 0) {
    throw new ApiError(400, 'No rows provided for re-validation');
  }

  const validatedRows = await validateRows(rows);

  // Preserve confidence fields if present
  const rowsWithConfidence = validatedRows.map((vRow, idx) => {
    const origRow = rows[idx];
    return {
      ...vRow,
      confidenceScore: origRow?.confidenceScore ?? (vRow.valid ? 90 : 40),
      confidenceLevel: origRow?.confidenceLevel ?? (vRow.valid ? 'high' : 'low'),
      rawSnippet: origRow?.rawSnippet ?? '',
    };
  });

  const validCount = rowsWithConfidence.filter((r) => r.valid && !r.isDuplicate).length;
  const invalidCount = rowsWithConfidence.filter((r) => !r.valid).length;
  const duplicateCount = rowsWithConfidence.filter((r) => r.isDuplicate).length;

  // Update the import log
  if (importLogId) {
    await ImportLog.findByIdAndUpdate(importLogId, {
      validRows: validCount,
      invalidRows: invalidCount,
      duplicateRows: duplicateCount,
      rowErrors: rowsWithConfidence
        .filter((r) => !r.valid)
        .flatMap((r) =>
          r.errors.map((e) => ({
            row: r.rowIndex,
            field: e.field,
            value: (r as any)[e.field] || '',
            reason: e.reason,
          }))
        ),
    });
  }

  sendResponse(
    res,
    200,
    {
      importLogId,
      totalRows: rowsWithConfidence.length,
      validRows: validCount,
      invalidRows: invalidCount,
      duplicateRows: duplicateCount,
      rows: rowsWithConfidence,
    },
    'Rows re-validated successfully'
  );
});

// ============================================================================
// 4. CONFIRM IMPORT — Insert validated rows into MongoDB
// ============================================================================

export const confirmImport = catchAsync(async (req: Request, res: Response) => {
  const { rows, importLogId } = req.body;

  if (!rows || !Array.isArray(rows) || rows.length === 0) {
    throw new ApiError(400, 'No rows provided for import');
  }

  if (!importLogId) {
    throw new ApiError(400, 'Import log ID is required');
  }

  // Only import valid, non-duplicate rows
  const validRows: ValidatedRow[] = rows.filter(
    (r: ValidatedRow) => r.valid && !r.isDuplicate
  );

  if (validRows.length === 0) {
    throw new ApiError(400, 'No valid rows to import. Fix errors and re-validate.');
  }

  const adminId = (req as any).admin?._id || (req as any).admin?.id;
  const result = await confirmImportService(validRows, importLogId, adminId);

  sendResponse(res, 201, result, 'Import completed successfully');
});

// ============================================================================
// 5. IMPORT HISTORY — List past imports
// ============================================================================

export const getImportHistory = catchAsync(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const skip = (page - 1) * limit;

  const [imports, total] = await Promise.all([
    ImportLog.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('adminId', 'name email')
      .lean(),
    ImportLog.countDocuments(),
  ]);

  sendResponse(
    res,
    200,
    {
      imports,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
    'Import history retrieved'
  );
});

// ============================================================================
// 6. SINGLE IMPORT DETAIL — Get details of a specific import
// ============================================================================

export const getImportDetail = catchAsync(async (req: Request, res: Response) => {
  const importLog = await ImportLog.findById(req.params.id)
    .populate('adminId', 'name email')
    .lean();

  if (!importLog) {
    throw new ApiError(404, 'Import log not found');
  }

  sendResponse(res, 200, importLog, 'Import detail retrieved');
});
