import type {
  Synapse,
  SearchRequest,
  SearchResponse,
  AskRequest,
  AskResponse,
  Stats,
  User,
  AuthResponse,
  SynapseType,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

// Auth token management
let authToken: string | null = null;

export function setAuthToken(token: string) {
  authToken = token;
  if (typeof window !== "undefined") {
    localStorage.setItem("token", token);
  }
}

export function getAuthToken(): string | null {
  if (authToken) return authToken;
  if (typeof window !== "undefined") {
    authToken = localStorage.getItem("token");
  }
  return authToken;
}

export function clearAuthToken() {
  authToken = null;
  if (typeof window !== "undefined") {
    localStorage.removeItem("token");
  }
}

// Base fetch wrapper
async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    if (response.status === 401) {
      clearAuthToken();
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    }
    const error = await response
      .json()
      .catch(() => ({ message: "Request failed" }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  return response.json();
}

// Auth API
export async function register(credentials: {
  email: string;
  password: string;
  name?: string;
}): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

export async function login(credentials: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

export async function getCurrentUser(): Promise<User> {
  return apiFetch<User>("/api/auth/me");
}

// Synapse API
export async function getSynapses(
  page: number = 1,
  limit: number = 12,
  type?: SynapseType
): Promise<{
  synapses: Synapse[];
  total: number;
  page: number;
  pages: number;
}> {
  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  });
  if (type) params.set("type", type);

  return apiFetch<{
    synapses: Synapse[];
    total: number;
    page: number;
    pages: number;
  }>(`/api/search/all?${params.toString()}`);
}

export async function getSynapseById(id: string): Promise<Synapse> {
  return apiFetch<Synapse>(`/api/search/synapse/${id}`);
}

export async function getRelatedSynapses(
  id: string,
  limit: number = 6
): Promise<Synapse[]> {
  const params = new URLSearchParams({ limit: limit.toString() });
  return apiFetch<Synapse[]>(`/api/search/related/${id}?${params.toString()}`);
}

export async function deleteSynapse(id: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/api/search/synapse/${id}`, {
    method: "DELETE",
  });
}

// Search API
export async function searchSynapses(
  request: SearchRequest
): Promise<SearchResponse> {
  return apiFetch<SearchResponse>("/api/search/semantic", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

// RAG API
export async function askQuestion(request: AskRequest): Promise<AskResponse> {
  return apiFetch<AskResponse>("/api/rag/ask", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function getStats(): Promise<Stats> {
  return apiFetch<Stats>("/api/rag/stats");
}

// Health check
export async function checkHealth(): Promise<{
  status: string;
  timestamp: string;
}> {
  return apiFetch<{ status: string; timestamp: string }>("/api/health");
}
