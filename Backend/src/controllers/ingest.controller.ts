import { Response } from "express";
import { ObjectId } from "mongodb";
import { Readable } from "stream";
import sharp from "sharp";
import database from "../config/database";
import { geminiService } from "../services/gemini.service";
import { metadataService } from "../services/metadata.service";
import { AuthRequest } from "../middleware/auth.middleware";
import { Synapse, IngestRequest } from "../types";

export class IngestController {
  /**
   * Ingest new synapse from Chrome Extension
   */
  async ingest(req: AuthRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const data: IngestRequest = req.body;
      const file = req.file;

      // Validate required fields
      if (!data.text || !data.url || !data.type || !data.context) {
        res.status(400).json({
          error:
            "Missing required fields: text, url, type, and context are required",
        });
        return;
      }

      let content = "";
      let title = "";
      let url = data.url;
      let type = data.type;
      let imageFileId: ObjectId | undefined;

      // Build metadata from extension context
      const metadata: any = {
        sourceApp: data.sourceApp,

        // Basic page info
        pageTitle: data.context.pageTitle,
        description: data.context.description,
        domain: data.context.domain,
        siteType: data.context.siteType,
        favicon: data.context.favicon,

        // Crawled content
        headings: data.context.headings,
        mainContent: data.context.mainContent,
        keywords: data.context.keywords,
        mainImage: data.context.mainImage,

        // User input
        userContext: data.context.userContext,

        // Focus-specific data
        selectedText: data.context.selectedText,
        focusedImageUrl: data.context.focusedImageUrl,

        // E-commerce enrichment
        productName: data.context.productName,
        price: data.context.price,
        brand: data.context.brand,
        productImage: data.context.productImage,

        // Streaming enrichment
        videoTitle: data.context.videoTitle,
        channelName: data.context.channelName,
        videoThumbnail: data.context.videoThumbnail,
        duration: data.context.duration,

        // Article enrichment
        articleAuthor: data.context.articleAuthor,
        articlePublishDate: data.context.articlePublishDate,
        publisher: data.context.publisher,
      };

      // Add video metadata if available
      if (type === "video") {
        const videoInfo = metadataService.extractVideoId(url);
        if (videoInfo.videoId) {
          metadata.videoId = videoInfo.videoId;
          metadata.platform = videoInfo.platform;
        }
      }

      // Handle image upload (if file attached)
      if (file) {
        try {
          // Compress image
          const compressedImage = await sharp(file.buffer)
            .resize(1920, 1920, { fit: "inside", withoutEnlargement: true })
            .jpeg({ quality: 85 })
            .toBuffer();

          // Store in GridFS
          const bucket = database.getGridFSBucket();
          const uploadStream = bucket.openUploadStream(file.originalname, {
            contentType: file.mimetype,
          });

          const readable = Readable.from(compressedImage);
          await new Promise((resolve, reject) => {
            readable
              .pipe(uploadStream)
              .on("finish", resolve)
              .on("error", reject);
          });

          imageFileId = uploadStream.id as ObjectId;

          // Extract text from image using Gemini Vision
          const imageBase64 = compressedImage.toString("base64");
          const extractedText = await geminiService.extractTextFromImage(
            imageBase64,
            file.mimetype
          );

          content = extractedText || data.text || "";
        } catch (error) {
          console.error("Image processing error:", error);
          content = data.text; // Fallback to user-provided text
        }
      } else {
        // Build content from context
        // Priority: selectedText > mainContent > text
        content =
          data.context.selectedText || data.context.mainContent || data.text;
      }

      // Build title
      // Priority: videoTitle/productName/articleTitle > pageTitle > text
      if (type === "video" && data.context.videoTitle) {
        title = data.context.videoTitle;
      } else if (type === "product" && data.context.productName) {
        title = data.context.productName;
      } else if (type === "article" && data.context.pageTitle) {
        title = data.context.pageTitle;
      } else {
        title = data.text;
      }

      // Create snippet from description or content
      const snippet =
        metadata.description ||
        metadata.userContext ||
        content.substring(0, 200);

      // Generate embedding
      // Include title, content, user context, and keywords for better semantic search
      const embeddingText = [
        title,
        content,
        metadata.userContext,
        metadata.keywords?.join(" "),
        metadata.headings?.join(" "),
      ]
        .filter(Boolean)
        .join("\n")
        .substring(0, 5000); // Limit to 5000 chars

      let embedding: number[];
      try {
        embedding = await geminiService.generateEmbedding(embeddingText);
      } catch (embeddingError: any) {
        console.error("Embedding generation failed:", embeddingError.message);
        console.warn(
          "Creating synapse without embedding. Search functionality will be limited."
        );
        // Create a zero vector as fallback (768 dimensions for text-embedding-004)
        embedding = new Array(768).fill(0);
      }

      // Generate keywords if not provided by extension
      if (!metadata.keywords || metadata.keywords.length === 0) {
        try {
          console.log("Generating keywords using Gemini...");
          const generatedKeywords = await geminiService.generateKeywords(
            content,
            10
          );
          if (generatedKeywords.length > 0) {
            metadata.keywords = generatedKeywords;
            console.log(
              `Generated ${generatedKeywords.length} keywords:`,
              generatedKeywords
            );
          }
        } catch (keywordError: any) {
          console.error("Keyword generation failed:", keywordError.message);
          // Continue without keywords
        }
      }

      // Create synapse document
      const synapse: Synapse = {
        userId,
        type,
        title,
        content,
        snippet,
        url,
        imageFileId,
        metadata,
        embedding,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Insert into database
      const db = database.getDb();
      const result = await db
        .collection<Synapse>("synapses")
        .insertOne(synapse);

      // Generate summary in background for longer content (don't wait)
      if (content.length > 200) {
        // Use setImmediate to ensure this runs in background without blocking response
        setImmediate(() => {
          this.generateSummaryInBackground(
            result.insertedId.toString(),
            content
          ).catch((err) =>
            console.error("Background summary generation failed:", err)
          );
        });
      }

      res.status(201).json({
        message: "Synapse captured successfully",
        synapseId: result.insertedId,
        synapse: {
          id: result.insertedId,
          type,
          title,
          snippet,
          url,
          createdAt: synapse.createdAt,
        },
      });
    } catch (error: any) {
      console.error("Ingest error:", error);
      console.error("Error stack:", error.stack);
      res.status(500).json({
        error: "Failed to process synapse",
        details: error.message || "Unknown error",
        hint: "Check server logs for more information",
      });
    }
  }

  /**
   * Generate summary in background
   */
  private async generateSummaryInBackground(
    synapseId: string,
    content: string
  ): Promise<void> {
    try {
      if (content.length < 100) return; // Skip short content

      const summary = await geminiService.generateSummary(content);

      if (summary) {
        const db = database.getDb();
        await db
          .collection("synapses")
          .updateOne(
            { _id: new ObjectId(synapseId) },
            { $set: { "metadata.summary": summary } }
          );
      }
    } catch (error) {
      console.error("Background summary generation error:", error);
      // Silent fail - don't block main flow
    }
  }
}

export const ingestController = new IngestController();
