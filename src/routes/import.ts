import { Router } from 'express';
import multer from 'multer';
import { importStudents } from '../controllers/importController';
import { authenticate, authorize } from '../middleware/auth';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    const allowed = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only .xlsx and .xls files are allowed'));
    }
  },
});

const router = Router();

router.use(authenticate);
router.post(
  '/',
  authorize('PRINCIPAL', 'ACCOUNTS_STAFF'),
  upload.single('file'),
  importStudents
);

export default router;
