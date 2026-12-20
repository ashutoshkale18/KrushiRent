import { Router } from 'express';
import * as transactionController from '../controllers/transaction.controller.js';
import { protectSupplier } from '../middleware/auth.js';

const router = Router();

router.use(protectSupplier);

// Supplier views incoming requests
router.get('/requests', transactionController.getSupplierRequests);

// Supplier views confirmed & completed transactions
router.get('/transactions', transactionController.getSupplierTransactions);

export default router;
