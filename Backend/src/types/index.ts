import { ObjectId } from "mongodb";

export interface User {
  _id?: ObjectId;
  email: string;
  passwordHash: string;
  createdAt: Date;
}

export interface SynapseMetadata {
  // Basic page info
  pageTitle?: string;
  description?: string;
  domain?: string;
  siteType?: "streaming" | "ecommerce" | "article" | "other";
  favicon?: string;

  // Crawled content
  headings?: string[];
  mainContent?: string;
  keywords?: string[];
  mainImage?: string;

  // User input
  userContext?: string;

  // Focus-specific data
  selectedText?: string;
  focusedImageUrl?: string;

  // E-commerce enrichment
  productName?: string;
  price?: string;
  brand?: string;
  productImage?: string;

  // Streaming enrichment
  videoTitle?: string;
  channelName?: string;
  videoThumbnail?: string;
  duration?: string;
  videoId?: string;
  platform?: string;

  // Article enrichment
  articleAuthor?: string;
  articlePublishDate?: string;
  publisher?: string;

  // Legacy/computed fields
  author?: string;
  sourceApp?: string;
  windowTitle?: string;
  summary?: string;
  imageUrl?: string;
  tags?: string[];
}

export type SynapseType =
  | "article"
  | "product"
  | "image"
  | "note"
  | "video"
  | "bookmark";

export interface Synapse {
  _id?: ObjectId;
  userId: ObjectId;
  type: SynapseType;
  title: string;
  content: string;
  snippet: string;
  url?: string;
  imageFileId?: ObjectId;
  metadata: SynapseMetadata;
  embedding: number[]; // 768-dimensional vector from Gemini
  createdAt: Date;
  updatedAt: Date;
}

export interface ExtensionContext {
  // Basic page info
  pageTitle: string;
  description: string;
  domain: string;
  siteType: "streaming" | "ecommerce" | "article" | "other";
  favicon?: string;

  // Crawled content
  headings?: string[];
  mainContent?: string;
  keywords?: string[];
  mainImage?: string;

  // User input
  userContext?: string;

  // Focus-specific data (optional)
  selectedText?: string;
  focusedImageUrl?: string;

  // E-commerce enrichment (optional)
  productName?: string;
  price?: string;
  brand?: string;
  productImage?: string;

  // Streaming enrichment (optional)
  videoTitle?: string;
  channelName?: string;
  videoThumbnail?: string;
  duration?: string;

  // Article enrichment (optional)
  articleAuthor?: string;
  articlePublishDate?: string;
  publisher?: string;
}

export interface IngestRequest {
  type: SynapseType;
  text: string;
  url: string;
  sourceApp: string;
  context: ExtensionContext;
}

export interface SearchRequest {
  query: string;
  userId: string;
  limit?: number;
  type?: SynapseType;
  dateFrom?: Date;
  dateTo?: Date;
}

export interface SearchResult extends Synapse {
  score: number;
}

export interface AskRequest {
  query: string;
  userId: string;
}

export interface AskResponse {
  answer: string;
  sources: Array<{
    synapseId: string;
    title: string;
    snippet: string;
  }>;
}
