import { Router } from 'express';
import * as dealController from '../controllers/deal.controller.js';
import { validate } from '../middleware/validate.js';
import { createRentalDealSchema } from '../validators/index.js';
import { optionalAuth } from '../middleware/auth.js';
import { publicFormLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.use(optionalAuth);

// Farmer/Customer submits rental request
router.post('/', publicFormLimiter, validate(createRentalDealSchema), dealController.createDeal);

// Public: Farmer views deals by phone query
router.get('/my-deals', dealController.getFarmerDeals);

// Public: Single deal detail
router.get('/:id', dealController.getDealById);

// Public: Farmer cancels pending deal
router.patch('/:id/cancel', dealController.cancelDeal);

export default router;
