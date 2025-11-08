// Types matching backend API
export type SynapseType =
  | "article"
  | "product"
  | "image"
  | "note"
  | "todo"
  | "video"
  | "screenshot"
  | "bookmark"
  | "crawl";

export type SiteType = "streaming" | "ecommerce" | "article" | "other";

export interface StandardizedCapture {
  // Main content (what user focused on)
  mainContent: {
    type: "text" | "image" | "page";
    text?: string; // Selected text or page title
    imageUrl?: string; // Focused image URL
    title: string; // Main title to save
  };

  // Full page context (always captured)
  pageContext: {
    url: string;
    title: string;
    description: string;
    favicon: string;
    domain: string;
    siteType: SiteType;
  };

  // Crawled data (always captured)
  crawledData: {
    headings: string[];
    mainContent: string;
    keywords: string[];
    author?: string;
    publishDate?: string;
  };

  // Site-specific enrichment
  enrichment: {
    // E-commerce
    productName?: string;
    price?: string;
    currency?: string;
    brand?: string;
    availability?: string;
    productImage?: string;

    // Streaming
    videoTitle?: string;
    channelName?: string;
    duration?: string;
    uploadDate?: string;
    viewCount?: string;
    videoThumbnail?: string;

    // Article
    articleAuthor?: string;
    articlePublishDate?: string;
    publisher?: string;
    wordCount?: number;
  };

  // User provided
  userContext: string;
  timestamp: number;
}

export interface CaptureRequest {
  text?: string;
  url?: string;
  type?: SynapseType;
  sourceApp?: string;
  context?: {
    pageTitle?: string;
    selection?: string;
    favicon?: string;
    userContext?: string;
    description?: string;
    author?: string;
    thumbnail?: string;
    screenshot?: string;
    domain?: string;
    [key: string]: any;
  };
}

export interface CaptureResponse {
  message: string;
  synapseId: string;
  synapse: {
    id: string;
    type: SynapseType;
    title: string;
    snippet: string;
    url?: string;
    createdAt: string;
  };
}

export interface StorageData {
  token?: string;
  backendUrl?: string;
  autoCapture?: boolean;
  userId?: string;
}

export interface QueuedCapture extends CaptureRequest {
  id: string;
  timestamp: number;
  retryCount: number;
}
