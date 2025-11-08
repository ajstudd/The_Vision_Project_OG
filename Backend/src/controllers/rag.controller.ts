import { Response } from "express";
import database from "../config/database";
import { geminiService } from "../services/gemini.service";
import { AuthRequest } from "../middleware/auth.middleware";
import { Synapse, AskRequest } from "../types";

export class RagController {
  /**
   * Answer question using RAG
   */
  async ask(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const { query }: AskRequest = req.body;

      if (!query) {
        res.status(400).json({ error: "Query is required" });
        return;
      }

      // Generate query embedding
      const queryEmbedding = await geminiService.generateEmbedding(query);

      const db = database.getDb();

      // Get relevant synapses
      const relevantSynapses = await db
        .collection<Synapse>("synapses")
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
              _id: 1,
              title: 1,
              content: 1,
              snippet: 1,
              url: 1,
              type: 1,
              metadata: 1,
            },
          },
        ])
        .toArray();

      if (relevantSynapses.length === 0) {
        res.json({
          answer:
            "I couldn't find any relevant information in your saved synapses for this question.",
          sources: [],
        });
        return;
      }

      // Prepare enriched context with metadata
      const context = relevantSynapses.map((s: any) => {
        let contextStr = `Title: ${s.title}\nContent: ${s.content.substring(0, 1000)}`;

        // Add relevant metadata based on type
        if (s.metadata) {
          if (s.metadata.userContext) {
            contextStr += `\nUser Notes: ${s.metadata.userContext}`;
          }

          if (s.type === "video" && s.metadata.channelName) {
            contextStr += `\nChannel: ${s.metadata.channelName}`;
          }

          if (s.type === "product" && s.metadata.brand) {
            contextStr += `\nBrand: ${s.metadata.brand}`;
            if (s.metadata.price) {
              contextStr += `\nPrice: ${s.metadata.price}`;
            }
          }

          if (s.type === "article" && s.metadata.articleAuthor) {
            contextStr += `\nAuthor: ${s.metadata.articleAuthor}`;
          }

          if (s.metadata.keywords && s.metadata.keywords.length > 0) {
            contextStr += `\nKeywords: ${s.metadata.keywords.join(", ")}`;
          }
        }

        return contextStr;
      });

      // Get answer from Gemini
      const answer = await geminiService.answerQuestion(query, context);

      // Prepare sources
      const sources = relevantSynapses.map((s: any) => ({
        synapseId: s._id.toString(),
        title: s.title,
        snippet: s.snippet,
        url: s.url,
      }));

      res.json({
        answer,
        sources,
      });
    } catch (error: any) {
      console.error("RAG ask error:", error);
      res.status(500).json({ error: "Failed to process question" });
    }
  }

  /**
   * Get statistics
   */
  async getStats(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;

      const db = database.getDb();

      const [
        totalCount,
        typeBreakdown,
        recentCount,
        siteTypeBreakdown,
        topDomains,
      ] = await Promise.all([
        // Total synapses
        db.collection("synapses").countDocuments({ userId }),

        // Count by type
        db
          .collection("synapses")
          .aggregate([
            { $match: { userId } },
            { $group: { _id: "$type", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
          ])
          .toArray(),

        // Recent (last 7 days)
        db.collection("synapses").countDocuments({
          userId,
          createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        }),

        // Count by site type
        db
          .collection("synapses")
          .aggregate([
            { $match: { userId, "metadata.siteType": { $exists: true } } },
            { $group: { _id: "$metadata.siteType", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
          ])
          .toArray(),

        // Top domains
        db
          .collection("synapses")
          .aggregate([
            { $match: { userId, "metadata.domain": { $exists: true } } },
            { $group: { _id: "$metadata.domain", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 },
          ])
          .toArray(),
      ]);

      res.json({
        total: totalCount,
        recentWeek: recentCount,
        byType: typeBreakdown.map((t: any) => ({
          type: t._id,
          count: t.count,
        })),
        bySiteType: siteTypeBreakdown.map((t: any) => ({
          siteType: t._id,
          count: t.count,
        })),
        topDomains: topDomains.map((d: any) => ({
          domain: d._id,
          count: d.count,
        })),
      });
    } catch (error: any) {
      console.error("Get stats error:", error);
      res.status(500).json({ error: "Failed to fetch statistics" });
    }
  }
}

export const ragController = new RagController();
