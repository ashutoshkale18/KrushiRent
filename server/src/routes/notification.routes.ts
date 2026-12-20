import { Router } from 'express';
import * as notificationController from '../controllers/notification.controller.js';
import { optionalAuth } from '../middleware/auth.js';

const router = Router();

// Middleware to extract supplier, admin, or customer token if present
router.use(optionalAuth);

router.get('/', notificationController.getNotifications);
router.patch('/:id/read', notificationController.markAsRead);
router.patch('/read-all', notificationController.markAllAsRead);

export default router;
