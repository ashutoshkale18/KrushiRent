import { Router, type Request, type Response } from 'express';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import streamifier from 'streamifier';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { catchAsync } from '../utils/catchAsync.js';
import { sendResponse, sendError } from '../utils/ApiResponse.js';
import { protectAdmin, protectSupplier, restrictTo } from '../middleware/auth.js';
import { publicFormLimiter } from '../middleware/rateLimiter.js';
import { config } from '../config/index.js';
import { ApiError } from '../utils/ApiError.js';
import { validateImageDimensions } from '../utils/imageDimensions.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOCAL_UPLOAD_DIR = path.resolve(__dirname, '../../../client/public/uploads/equipment');

// Configure Cloudinary
cloudinary.config({
  cloud_name: config.cloudinary.cloudName,
  api_key: config.cloudinary.apiKey,
  api_secret: config.cloudinary.apiSecret,
});

const isCloudinaryConfigured = () =>
  Boolean(
    config.cloudinary.cloudName &&
      config.cloudinary.cloudName !== 'your_cloud_name' &&
      config.cloudinary.apiKey &&
      config.cloudinary.apiKey !== 'your_api_key' &&
      config.cloudinary.apiSecret &&
      config.cloudinary.apiSecret !== 'your_api_secret'
  );

const router = Router();

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

// Multer memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_TYPES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ApiError(400, 'Only JPEG, PNG, and WebP images are allowed.'));
    }
  },
});

const handleImageUpload = catchAsync(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload an image file');
  }

  const dimCheck = validateImageDimensions(req.file.buffer, req.file.mimetype);
  if (!dimCheck.valid) {
    throw new ApiError(400, dimCheck.reason);
  }

  if (isCloudinaryConfigured()) {
    const uploadToCloudinary = (buffer: Buffer): Promise<any> =>
      new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          { folder: 'krushirent' },
          (error, result) => {
            if (result) resolve(result);
            else reject(error);
          }
        );
        streamifier.createReadStream(buffer).pipe(stream);
      });

    try {
      const result = await uploadToCloudinary(req.file.buffer);
      sendResponse(
        res,
        200,
        {
          url: result.secure_url,
          public_id: result.public_id,
          width: dimCheck.width,
          height: dimCheck.height,
        },
        'Image uploaded successfully'
      );
      return;
    } catch {
      sendError(res, 500, 'Error uploading to Cloudinary', 'UPLOAD_ERROR');
      return;
    }
  }

  // Local dev fallback when Cloudinary credentials are not configured
  if (config.isProduction()) {
    sendError(res, 500, 'Image storage is not configured on the server', 'UPLOAD_ERROR');
    return;
  }

  fs.mkdirSync(LOCAL_UPLOAD_DIR, { recursive: true });
  const ext = EXT_BY_MIME[req.file.mimetype] || 'jpg';
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(LOCAL_UPLOAD_DIR, filename), req.file.buffer);

  sendResponse(
    res,
    200,
    {
      url: `/uploads/equipment/${filename}`,
      width: dimCheck.width,
      height: dimCheck.height,
    },
    'Image uploaded successfully'
  );
});

// Admin image upload
router.post(
  '/image',
  protectAdmin,
  restrictTo('admin', 'super_admin'),
  upload.single('image'),
  handleImageUpload
);

// Supplier / farmer-owner equipment photo upload
router.post(
  '/supplier-image',
  protectSupplier,
  publicFormLimiter,
  upload.single('image'),
  handleImageUpload
);

export default router;
