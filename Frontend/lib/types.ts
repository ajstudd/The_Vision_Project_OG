// TypeScript types matching backend schema

export type SynapseType =
  | "note"
  | "article"
  | "product"
  | "video"
  | "image"
  | "todo";

export interface Synapse {
  _id: string;
  userId: string;
  type: SynapseType;
  title: string;
  content: string;
  snippet: string;
  url: string;
  embedding?: number[];
  metadata: {
    author?: string;
    publishedDate?: string;
    tags?: string[];
    imageUrl?: string;
    videoId?: string;
    platform?: "youtube" | "vimeo";
    price?: string;
    sourceApp?: string;
    [key: string]: any;
  };
  createdAt: string;
  updatedAt: string;
}

export interface SearchRequest {
  query: string;
  type?: SynapseType;
  limit?: number;
}

export interface SearchResult {
  synapse: Synapse;
  score: number;
}

export interface SearchResponse {
  results: SearchResult[];
  query: string;
}

export interface AskRequest {
  question: string;
}

export interface AskResponse {
  answer: string;
  sources: Synapse[];
  question: string;
}

export interface Stats {
  totalSynapses: number;
  byType: Record<SynapseType, number>;
  recentCount: number;
}

export interface User {
  _id: string;
  email: string;
  name?: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface IngestRequest {
  type: SynapseType;
  text?: string;
  url?: string;
  sourceApp?: string;
  metadata?: Record<string, any>;
}
