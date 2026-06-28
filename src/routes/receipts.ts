import { Router } from 'express';
import { downloadReceipt } from '../controllers/receiptController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/:paymentId', downloadReceipt);

export default router;
