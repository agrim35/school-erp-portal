import { Router } from 'express';
import { listAnnouncements, createAnnouncement, deleteAnnouncement } from '../controllers/announcementController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', listAnnouncements);
router.post('/', authorize('PRINCIPAL'), createAnnouncement);
router.delete('/:id', authorize('PRINCIPAL'), deleteAnnouncement);

export default router;
