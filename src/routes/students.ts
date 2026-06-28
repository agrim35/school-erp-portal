import { Router } from 'express';
import {
  listStudents,
  getStudent,
  createStudent,
  updateStudent,
  deleteStudent,
} from '../controllers/studentController';
import { authenticate, authorize } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/', listStudents);
router.get('/:id', getStudent);
router.post('/', authorize('PRINCIPAL', 'ACCOUNTS_STAFF'), createStudent);
router.put('/:id', authorize('PRINCIPAL', 'ACCOUNTS_STAFF'), updateStudent);
router.delete('/:id', authorize('PRINCIPAL'), deleteStudent);

export default router;
