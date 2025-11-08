import axios from "axios";
import config from "../config";

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1";
const GEMINI_MODEL = "models/gemini-2.5-flash"; // Latest Gemini 2.5 Flash model

export class GeminiService {
  private apiKey: string;

  constructor() {
    this.apiKey = config.gemini.apiKey;
  }

  /**
   * Generate embedding for text using Gemini text-embedding-004
   * Returns 768-dimensional vector
   */
  async generateEmbedding(text: string): Promise<number[]> {
    try {
      if (!this.apiKey) {
        throw new Error(
          "GEMINI_API_KEY is not configured. Please set it in .env file."
        );
      }

      const response = await axios.post(
        `${GEMINI_API_BASE}/models/text-embedding-004:embedContent?key=${this.apiKey}`,
        {
          model: "models/text-embedding-004",
          content: {
            parts: [{ text }],
          },
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      return response.data.embedding.values;
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.error?.message || error.message;
      console.error("Gemini embedding error:", errorMessage);
      console.error("Full error:", error.response?.data || error);
      throw new Error(`Failed to generate embedding: ${errorMessage}`);
    }
  }

  /**
   * Extract text from image using Gemini Vision
   */
  async extractTextFromImage(
    imageBase64: string,
    mimeType: string = "image/jpeg"
  ): Promise<string> {
    try {
      const response = await axios.post(
        `${GEMINI_API_BASE}/${GEMINI_MODEL}:generateContent?key=${this.apiKey}`,
        {
          contents: [
            {
              parts: [
                {
                  text: "Extract all text from this image. Return only the text content, no explanations.",
                },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: imageBase64,
                  },
                },
              ],
            },
          ],
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const extractedText =
        response.data.candidates[0]?.content?.parts[0]?.text || "";
      return extractedText.trim();
    } catch (error: any) {
      console.error(
        "Gemini Vision error:",
        error.response?.data || error.message
      );
      throw new Error("Failed to extract text from image");
    }
  }

  /**
   * Generate summary for content
   */
  async generateSummary(content: string): Promise<string> {
    try {
      const response = await axios.post(
        `${GEMINI_API_BASE}/${GEMINI_MODEL}:generateContent?key=${this.apiKey}`,
        {
          contents: [
            {
              parts: [
                {
                  text: `Summarize the following content in 2-3 sentences:\n\n${content}`,
                },
              ],
            },
          ],
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const summary =
        response.data.candidates[0]?.content?.parts[0]?.text || "";
      return summary.trim();
    } catch (error: any) {
      console.error(
        "Gemini summary error:",
        error.response?.data || error.message
      );
      return ""; // Return empty string if summary fails, don't block the main flow
    }
  }

  /**
   * RAG: Answer question based on context
   */
  async answerQuestion(query: string, context: string[]): Promise<string> {
    try {
      const contextText = context.join("\n\n---\n\n");

      const response = await axios.post(
        `${GEMINI_API_BASE}/${GEMINI_MODEL}:generateContent?key=${this.apiKey}`,
        {
          contents: [
            {
              parts: [
                {
                  text: `You are Synapse, a user's second brain assistant. Use only the provided context to answer the user's question.
                  
Context from saved synapses:
${contextText}

User's Question: ${query}

Provide a clear, concise answer based only on the context above. If the context doesn't contain relevant information, say so.`,
                },
              ],
            },
          ],
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const answer = response.data.candidates[0]?.content?.parts[0]?.text || "";
      return answer.trim();
    } catch (error: any) {
      console.error("Gemini RAG error - Full details:");
      console.error("Status:", error.response?.status);
      console.error("URL:", error.config?.url);
      console.error(
        "Error data:",
        JSON.stringify(error.response?.data, null, 2)
      );
      console.error("Error message:", error.message);
      throw new Error("Failed to generate answer");
    }
  }

  /**
   * Classify content type
   */
  async classifyContentType(text: string, url?: string): Promise<string> {
    try {
      const response = await axios.post(
        `${GEMINI_API_BASE}/${GEMINI_MODEL}:generateContent?key=${this.apiKey}`,
        {
          contents: [
            {
              parts: [
                {
                  text: `Classify the following content into ONE of these categories: article, product, note, todo, video, image.
                  
URL: ${url || "N/A"}
Content: ${text.substring(0, 500)}

Return only the category name, nothing else.`,
                },
              ],
            },
          ],
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const classification =
        response.data.candidates[0]?.content?.parts[0]?.text
          ?.trim()
          .toLowerCase() || "note";

      // Validate classification
      const validTypes = [
        "article",
        "product",
        "note",
        "todo",
        "video",
        "image",
      ];
      return validTypes.includes(classification) ? classification : "note";
    } catch (error: any) {
      console.error(
        "Gemini classification error:",
        error.response?.data || error.message
      );
      return "note"; // Default to note if classification fails
    }
  }

  /**
   * Generate keywords from content using Gemini
   */
  async generateKeywords(
    content: string,
    maxKeywords: number = 10
  ): Promise<string[]> {
    try {
      const response = await axios.post(
        `${GEMINI_API_BASE}/${GEMINI_MODEL}:generateContent?key=${this.apiKey}`,
        {
          contents: [
            {
              parts: [
                {
                  text: `Extract the ${maxKeywords} most important keywords or key phrases from the following content. Return ONLY a comma-separated list of keywords, nothing else.

Content:
${content.substring(0, 2000)}`,
                },
              ],
            },
          ],
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const keywordsText =
        response.data.candidates[0]?.content?.parts[0]?.text || "";

      // Parse keywords from response
      const keywords = keywordsText
        .split(",")
        .map((k: string) => k.trim())
        .filter((k: string) => k.length > 0 && k.length < 50)
        .slice(0, maxKeywords);

      return keywords;
    } catch (error: any) {
      console.error(
        "Gemini keyword generation error:",
        error.response?.data || error.message
      );
      return []; // Return empty array if keyword generation fails
    }
  }
}

export const geminiService = new GeminiService();
