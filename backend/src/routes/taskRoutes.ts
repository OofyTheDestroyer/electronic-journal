import { Router } from 'express';
import { getSubjectTasks, submitLab, reviewSubmission, upload } from '../controllers/taskController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';

const router = Router();

router.post('/submit/:taskId', protect, authorize('Student'), upload.single('labFile'), submitLab);

router.post('/submit', protect, authorize('Student'), upload.single('labFile'), submitLab);

router.post('/review', protect, authorize('Teacher'), reviewSubmission);

export default router;