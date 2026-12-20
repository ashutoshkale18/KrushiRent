import { Router } from 'express';
import * as searchController from '../controllers/search.controller.js';
import { validate } from '../middleware/validate.js';
import { searchLogSchema } from '../validators/index.js';
import { protectAdmin, restrictTo } from '../middleware/auth.js';

const router = Router();

router.post('/log', validate(searchLogSchema), searchController.logSearch);
router.get('/analytics', protectAdmin, restrictTo('admin', 'super_admin'), searchController.getAnalytics);

export default router;
