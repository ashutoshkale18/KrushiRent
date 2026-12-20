import { Router } from 'express';
import * as contactController from '../controllers/contact.controller.js';
import { protectAdmin, restrictTo } from '../middleware/auth.js';
import { publicFormLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// Public: Log farmer call or WhatsApp contact
router.post('/log', publicFormLimiter, contactController.logContact);

// Admin: Retrieve contact statistics & breakdown
router.get(
  '/analytics',
  protectAdmin,
  restrictTo('admin', 'super_admin'),
  contactController.getContactAnalytics
);

export default router;
