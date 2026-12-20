import { Router } from 'express';
import * as transactionController from '../controllers/transaction.controller.js';
import { validate } from '../middleware/validate.js';
import {
  createTransactionSchema,
  transactionActionSchema,
} from '../validators/index.js';
import { optionalAuth, protectSupplier } from '../middleware/auth.js';

const router = Router();

router.use(optionalAuth);

// 1. Create Transaction (Customer / Farmer)
router.post(
  '/',
  validate(createTransactionSchema),
  transactionController.createTransaction
);

// 2. Farmer views own transactions
router.get('/my', transactionController.getMyTransactions);

// 3. View single transaction detail
router.get('/:id', transactionController.getTransactionById);

// 4. Cancel transaction (Farmer or Admin)
router.post(
  '/:id/cancel',
  validate(transactionActionSchema),
  transactionController.cancelTransaction
);

// 5. Farmer confirms completion
router.post(
  '/:id/confirm-completion',
  validate(transactionActionSchema),
  transactionController.confirmCompletion
);

// 6. Supplier confirms request
router.post(
  '/:id/confirm',
  protectSupplier,
  validate(transactionActionSchema),
  transactionController.confirmTransaction
);

// 7. Supplier rejects request
router.post(
  '/:id/reject',
  protectSupplier,
  validate(transactionActionSchema),
  transactionController.rejectTransaction
);

// 8. Supplier marks transaction complete
router.post(
  '/:id/complete',
  protectSupplier,
  validate(transactionActionSchema),
  transactionController.completeTransaction
);

export default router;
