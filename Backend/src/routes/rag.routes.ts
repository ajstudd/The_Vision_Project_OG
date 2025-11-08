import { Router } from 'express';
import { ragController } from '../controllers/rag.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

/**
 * @route   POST /api/ask
 * @desc    Ask a question using RAG
 * @access  Private
 */
router.post('/', authMiddleware, ragController.ask);

/**
 * @route   GET /api/stats
 * @desc    Get user statistics
 * @access  Private
 */
router.get('/stats', authMiddleware, ragController.getStats);

export default router;
