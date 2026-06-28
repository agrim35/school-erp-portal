import { Router } from 'express';
import { getFeeStructure, setFeeStructure } from '../controllers/feeStructureController';
import { recordPayment, listPayments, getPayment, getStudentFeeStatus } from '../controllers/paymentController';
import { getDefaulters } from '../controllers/defaultersController';
import { createOrder, verifyPayment } from '../controllers/razorpayController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/structure', getFeeStructure);
router.post('/structure', authorize('PRINCIPAL'), setFeeStructure);

router.get('/payments', listPayments);
router.post('/payments', authorize('PRINCIPAL', 'ACCOUNTS_STAFF'), recordPayment);
router.get('/payments/:id', getPayment);

router.get('/student-status/:studentId', getStudentFeeStatus);

router.get('/defaulters', getDefaulters);

router.post('/razorpay/order', authorize('PRINCIPAL', 'ACCOUNTS_STAFF'), createOrder);
router.post('/razorpay/verify', authorize('PRINCIPAL', 'ACCOUNTS_STAFF'), verifyPayment);

export default router;
