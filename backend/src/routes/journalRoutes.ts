import { Router } from 'express';
import { getJournalView, updateMark } from '../controllers/journalController.js';
import { protect, authorize } from '../middlewares/authMiddleware.js';

const router = Router();

router.get('/view', protect, getJournalView);

router.post('/mark', protect, authorize('Teacher'), updateMark);

export default router;