import { Router } from 'express';
import multer from 'multer';
import * as importController from '../controllers/import.controller.js';
import { protectAdmin, restrictTo } from '../middleware/auth.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    const allowedMimes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
      'application/vnd.ms-excel', // .xls
      'text/csv', // .csv
      'application/csv',
      'text/comma-separated-values',
      'application/pdf', // .pdf
    ];
    const ext = file.originalname.split('.').pop()?.toLowerCase();
    if (allowedMimes.includes(file.mimetype) || ['xlsx', 'xls', 'csv', 'pdf'].includes(ext || '')) {
      cb(null, true);
    } else {
      cb(new Error('Only .xlsx, .xls, .csv, and .pdf files are allowed'));
    }
  },
});

router.use(protectAdmin, restrictTo('admin', 'super_admin'));

// Upload, parse & validate → returns preview with validation results (supports .xlsx, .xls, .csv, .pdf)
router.post('/upload', upload.single('file'), importController.uploadAndParse);
router.post('/pdf', upload.single('file'), importController.uploadPdf);

// Re-validate after admin edits invalid rows
router.post('/revalidate', importController.revalidate);

// Confirm — insert valid rows into MongoDB
router.post('/confirm', importController.confirmImport);

// Import history
router.get('/history', importController.getImportHistory);

// Single import detail
router.get('/history/:id', importController.getImportDetail);

export default router;
