import { CaptureRequest, CaptureResponse, QueuedCapture } from "./types";

export const BACKEND_URL = "http://localhost:5000";
export const DASHBOARD_URL = "http://localhost:3000";

/**
 * Get auth token from storage
 */
export async function getAuthToken(): Promise<string | null> {
  const data = await chrome.storage.local.get("token");
  return data.token || null;
}

/**
 * Set auth token
 */
export async function setAuthToken(token: string): Promise<void> {
  await chrome.storage.local.set({ token });
}

/**
 * Get backend URL from storage
 */
export async function getBackendUrl(): Promise<string> {
  const data = await chrome.storage.local.get("backendUrl");
  return data.backendUrl || BACKEND_URL;
}

/**
 * Send capture to backend
 */
export async function sendToBackend(
  request: CaptureRequest
): Promise<CaptureResponse> {
  const token = await getAuthToken();
  const backendUrl = await getBackendUrl();

  if (!token) {
    throw new Error("Not authenticated. Please login first.");
  }

  // Clean the context object - remove any image-related fields except thumbnailUrl
  const cleanContext = { ...request.context };

  // List of image field names to remove (case-insensitive check)
  const imageFieldsToRemove = [
    "mainImage",
    "productImage",
    "videoThumbnail",
    "videoImage",
    "focusedImageUrl",
    "imageUrl",
    "image",
    "images",
    "screenshots",
    "screenshot",
    "photo",
    "photos",
    "picture",
    "pictures",
    "thumbnail", // Remove old thumbnail field too
  ];

  // Remove any field that matches image field names (keep only thumbnailUrl)
  Object.keys(cleanContext).forEach((key) => {
    const lowerKey = key.toLowerCase();
    if (
      key !== "thumbnailUrl" &&
      imageFieldsToRemove.some((field) =>
        lowerKey.includes(field.toLowerCase())
      )
    ) {
      delete cleanContext[key];
      console.log(`[Utils] Removed image field: ${key}`);
    }
  });

  const payload = {
    type: request.type,
    text: request.text,
    url: request.url,
    sourceApp: request.sourceApp || "Chrome Extension",
    context: cleanContext,
  };

  console.log("[Utils] Sending to backend:", JSON.stringify(payload, null, 2));

  const response = await fetch(`${backendUrl}/api/ingest`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("Authentication failed. Please login again.");
    }
    const error = await response
      .json()
      .catch(() => ({ error: "Unknown error" }));
    throw new Error(error.error || "Failed to capture");
  }

  return response.json();
}

/**
 * Get current tab info
 */
export async function getCurrentTabInfo(): Promise<{
  url: string;
  title: string;
  favIconUrl?: string;
}> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return {
    url: tab.url || "",
    title: tab.title || "",
    favIconUrl: tab.favIconUrl,
  };
}

/**
 * Extract favicon URL from page URL
 */
export function getFaviconUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    return `${urlObj.origin}/favicon.ico`;
  } catch {
    return "";
  }
}

/**
 * Queue capture for offline sync
 */
export async function queueCapture(request: CaptureRequest): Promise<void> {
  const data = await chrome.storage.local.get("captureQueue");
  const queue: QueuedCapture[] = data.captureQueue || [];

  const queuedItem: QueuedCapture = {
    ...request,
    id: Date.now().toString(),
    timestamp: Date.now(),
    retryCount: 0,
  };

  queue.push(queuedItem);
  await chrome.storage.local.set({ captureQueue: queue });
}

/**
 * Process queued captures
 */
export async function processQueue(): Promise<void> {
  const data = await chrome.storage.local.get("captureQueue");
  const queue: QueuedCapture[] = data.captureQueue || [];

  if (queue.length === 0) return;

  const successful: string[] = [];

  for (const item of queue) {
    try {
      await sendToBackend(item);
      successful.push(item.id);
    } catch (error) {
      console.error("Failed to sync queued capture:", error);
      // Keep in queue for retry
      item.retryCount++;
    }
  }

  // Remove successful items
  const remainingQueue = queue.filter((item) => !successful.includes(item.id));
  await chrome.storage.local.set({ captureQueue: remainingQueue });

  // Update badge
  if (remainingQueue.length > 0) {
    await chrome.action.setBadgeText({
      text: remainingQueue.length.toString(),
    });
    await chrome.action.setBadgeBackgroundColor({ color: "#ef4444" });
  } else {
    await chrome.action.setBadgeText({ text: "" });
  }
}

/**
 * Check backend connectivity
 */
export async function checkBackendConnection(): Promise<boolean> {
  try {
    const backendUrl = await getBackendUrl();
    const response = await fetch(`${backendUrl}/health`, {
      method: "GET",
      signal: AbortSignal.timeout(5000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Show notification
 */
export async function showNotification(
  title: string,
  message: string,
  type: "success" | "error" = "success"
): Promise<void> {
  await chrome.notifications.create({
    type: "basic",
    iconUrl: `../assets/icon128.png`,
    title,
    message,
    priority: type === "error" ? 2 : 0,
  });
}
