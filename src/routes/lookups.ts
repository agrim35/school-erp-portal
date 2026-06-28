import { Router } from 'express';
import { getClasses, getTransportZones, getAcademicYears, getFeeHeads } from '../controllers/lookupController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/classes', getClasses);
router.get('/transport-zones', getTransportZones);
router.get('/academic-years', getAcademicYears);
router.get('/fee-heads', getFeeHeads);

export default router;
