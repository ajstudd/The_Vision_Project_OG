import { Router, Response } from "express";
import database from "../config/database";
import { geminiService } from "../services/gemini.service";
import { authMiddleware } from "../middleware/auth.middleware";
import { AuthRequest } from "../middleware/auth.middleware";

const router = Router();

/**
 * @route   GET /api/debug/synapses
 * @desc    Get all synapses for debugging (raw data)
 * @access  Private
 */
router.get(
  "/synapses",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const db = database.getDb();

      const synapses = await db
        .collection("synapses")
        .find({ userId })
        .project({ embedding: 0 }) // Exclude large embedding array
        .toArray();

      res.json({
        count: synapses.length,
        synapses,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

/**
 * @route   POST /api/debug/test-search
 * @desc    Test vector search without RAG
 * @access  Private
 */
router.post(
  "/test-search",
  authMiddleware,
  async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.userId!;
      const { query } = req.body;

      if (!query) {
        res.status(400).json({ error: "Query is required" });
        return;
      }

      // Generate query embedding
      const queryEmbedding = await geminiService.generateEmbedding(query);

      const db = database.getDb();

      // Try vector search
      try {
        const results = await db
          .collection("synapses")
          .aggregate([
            {
              $vectorSearch: {
                index: "vector_index",
                path: "embedding",
                queryVector: queryEmbedding,
                numCandidates: 50,
                limit: 5,
              },
            },
            {
              $match: { userId },
            },
            {
              $project: {
                title: 1,
                snippet: 1,
                type: 1,
                score: { $meta: "vectorSearchScore" },
              },
            },
          ])
          .toArray();

        res.json({
          method: "vectorSearch",
          query,
          resultsCount: results.length,
          results,
        });
      } catch (vectorError: any) {
        // If vector search fails, try regular search
        console.error("Vector search failed:", vectorError.message);

        const fallbackResults = await db
          .collection("synapses")
          .find({
            userId,
            $text: { $search: query },
          })
          .limit(5)
          .toArray();

        res.json({
          method: "textSearch (fallback)",
          query,
          vectorSearchError: vectorError.message,
          resultsCount: fallbackResults.length,
          results: fallbackResults,
          note: "Vector search index may not be configured. Using text search fallback.",
        });
      }
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

/**
 * @route   GET /api/debug/indexes
 * @desc    List all indexes on synapses collection
 * @access  Private
 */
router.get(
  "/indexes",
  authMiddleware,
  async (_req: AuthRequest, res: Response) => {
    try {
      const db = database.getDb();
      const indexes = await db.collection("synapses").indexes();

      res.json({
        indexes,
        note: "Check if vector_index exists. If not, you need to create it in MongoDB Atlas.",
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
);

export default router;
