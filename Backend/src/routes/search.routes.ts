import { Router } from 'express';
import { searchController } from '../controllers/search.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

/**
 * @route   POST /api/search
 * @desc    Semantic search across synapses
 * @access  Private
 */
router.post('/', authMiddleware, searchController.search);

/**
 * @route   GET /api/synapses
 * @desc    Get all synapses with pagination
 * @access  Private
 */
router.get('/', authMiddleware, searchController.getAllSynapses);

/**
 * @route   GET /api/synapses/:id
 * @desc    Get synapse by ID
 * @access  Private
 */
router.get('/:id', authMiddleware, searchController.getSynapseById);

/**
 * @route   GET /api/synapses/:id/related
 * @desc    Get related synapses
 * @access  Private
 */
router.get('/:id/related', authMiddleware, searchController.getRelatedSynapses);

/**
 * @route   DELETE /api/synapses/:id
 * @desc    Delete synapse
 * @access  Private
 */
router.delete('/:id', authMiddleware, searchController.deleteSynapse);

export default router;
