import { Router } from 'express';
import { getTodaySchedule, getTeacherSubjects, getTeacherGroups } from '../controllers/lessonController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js'; // Наш правильный импорт

const router = Router();

router.get('/today', protect, getTodaySchedule);

router.get('/teacher/subjects', protect, authorize('Teacher'), getTeacherSubjects);
router.get('/teacher/groups', protect, authorize('Teacher'), getTeacherGroups);

export default router;