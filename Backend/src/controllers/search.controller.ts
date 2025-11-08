import { Response } from "express";
import { ObjectId } from "mongodb";
import database from "../config/database";
import { geminiService } from "../services/gemini.service";
import { AuthRequest } from "../middleware/auth.middleware";
import { Synapse, SearchRequest } from "../types";

export class SearchController {
  /**
   * Semantic vector search
   */
  async search(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const {
        query,
        limit = 10,
        type,
        dateFrom,
        dateTo,
      }: SearchRequest = req.body;

      if (!query) {
        res.status(400).json({ error: "Query is required" });
        return;
      }

      // Generate query embedding
      const queryEmbedding = await geminiService.generateEmbedding(query);

      const db = database.getDb();

      // Build match filter
      const matchFilter: any = { userId };
      if (type) matchFilter.type = type;
      if (dateFrom || dateTo) {
        matchFilter.createdAt = {};
        if (dateFrom) matchFilter.createdAt.$gte = dateFrom;
        if (dateTo) matchFilter.createdAt.$lte = dateTo;
      }

      // Vector search aggregation
      const results = await db
        .collection<Synapse>("synapses")
        .aggregate([
          {
            $vectorSearch: {
              index: "vector_index",
              path: "embedding",
              queryVector: queryEmbedding,
              numCandidates: 100,
              limit: limit,
            },
          },
          {
            $match: matchFilter,
          },
          {
            $project: {
              _id: 1,
              type: 1,
              title: 1,
              snippet: 1,
              url: 1,
              imageFileId: 1,
              metadata: 1,
              createdAt: 1,
              score: { $meta: "vectorSearchScore" },
            },
          },
        ])
        .toArray();

      res.json({
        results: results.map((r: any) => ({
          id: r._id,
          type: r.type,
          title: r.title,
          snippet: r.snippet,
          url: r.url,
          imageFileId: r.imageFileId,
          metadata: r.metadata,
          createdAt: r.createdAt,
          score: r.score,
        })),
        total: results.length,
      });
    } catch (error: any) {
      console.error("Search error:", error);
      res.status(500).json({ error: "Search failed" });
    }
  }

  /**
   * Get all synapses (paginated)
   */
  async getAllSynapses(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const type = req.query.type as string;
      const domain = req.query.domain as string;
      const siteType = req.query.siteType as string;

      const db = database.getDb();

      const filter: any = { userId };
      if (type) filter.type = type;
      if (domain) filter["metadata.domain"] = domain;
      if (siteType) filter["metadata.siteType"] = siteType;

      const skip = (page - 1) * limit;

      const [synapses, total] = await Promise.all([
        db
          .collection<Synapse>("synapses")
          .find(filter, { projection: { embedding: 0, content: 0 } })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .toArray(),
        db.collection<Synapse>("synapses").countDocuments(filter),
      ]);

      res.json({
        synapses: synapses.map((s) => ({
          id: s._id,
          type: s.type,
          title: s.title,
          snippet: s.snippet,
          url: s.url,
          imageFileId: s.imageFileId,
          metadata: s.metadata,
          createdAt: s.createdAt,
        })),
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      });
    } catch (error: any) {
      console.error("Get synapses error:", error);
      res.status(500).json({ error: "Failed to fetch synapses" });
    }
  }

  /**
   * Get single synapse by ID
   */
  async getSynapseById(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const synapseId = req.params.id;

      const db = database.getDb();

      const synapse = await db.collection<Synapse>("synapses").findOne({
        _id: new ObjectId(synapseId),
        userId,
      });

      if (!synapse) {
        res.status(404).json({ error: "Synapse not found" });
        return;
      }

      res.json({
        synapse: {
          id: synapse._id,
          type: synapse.type,
          title: synapse.title,
          content: synapse.content,
          snippet: synapse.snippet,
          url: synapse.url,
          imageFileId: synapse.imageFileId,
          metadata: synapse.metadata,
          createdAt: synapse.createdAt,
          updatedAt: synapse.updatedAt,
        },
      });
    } catch (error: any) {
      console.error("Get synapse error:", error);
      res.status(500).json({ error: "Failed to fetch synapse" });
    }
  }

  /**
   * Get related synapses
   */
  async getRelatedSynapses(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const synapseId = req.params.id;
      const limit = parseInt(req.query.limit as string) || 5;

      const db = database.getDb();

      // Get the synapse embedding
      const synapse = await db.collection<Synapse>("synapses").findOne({
        _id: new ObjectId(synapseId),
        userId,
      });

      if (!synapse) {
        res.status(404).json({ error: "Synapse not found" });
        return;
      }

      // Find similar synapses
      const related = await db
        .collection<Synapse>("synapses")
        .aggregate([
          {
            $vectorSearch: {
              index: "vector_index",
              path: "embedding",
              queryVector: synapse.embedding,
              numCandidates: 50,
              limit: limit + 1, // +1 to exclude self
            },
          },
          {
            $match: {
              userId,
              _id: { $ne: synapse._id },
            },
          },
          {
            $project: {
              _id: 1,
              type: 1,
              title: 1,
              snippet: 1,
              url: 1,
              metadata: 1,
              createdAt: 1,
              score: { $meta: "vectorSearchScore" },
            },
          },
          {
            $limit: limit,
          },
        ])
        .toArray();

      res.json({
        related: related.map((r: any) => ({
          id: r._id,
          type: r.type,
          title: r.title,
          snippet: r.snippet,
          url: r.url,
          metadata: r.metadata,
          createdAt: r.createdAt,
          score: r.score,
        })),
      });
    } catch (error: any) {
      console.error("Get related error:", error);
      res.status(500).json({ error: "Failed to fetch related synapses" });
    }
  }

  /**
   * Delete synapse
   */
  async deleteSynapse(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const synapseId = req.params.id;

      const db = database.getDb();

      const result = await db.collection<Synapse>("synapses").deleteOne({
        _id: new ObjectId(synapseId),
        userId,
      });

      if (result.deletedCount === 0) {
        res.status(404).json({ error: "Synapse not found" });
        return;
      }

      res.json({ message: "Synapse deleted successfully" });
    } catch (error: any) {
      console.error("Delete synapse error:", error);
      res.status(500).json({ error: "Failed to delete synapse" });
    }
  }
}

export const searchController = new SearchController();
