import {
  sendToBackend,
  getCurrentTabInfo,
  queueCapture,
  processQueue,
  checkBackendConnection,
  showNotification,
  getFaviconUrl,
} from "./utils";
import { CaptureRequest } from "./types";

// Context menu IDs
const MENU_SAVE_SELECTION = "save-selection";
const MENU_SAVE_PAGE = "save-page";
const MENU_SAVE_IMAGE = "save-image";
const MENU_OPEN_EXTENSION = "open-extension";

/**
 * Initialize extension
 */
chrome.runtime.onInstalled.addListener(async () => {
  console.log("Synapse Capture extension installed");

  // Create simplified context menus
  chrome.contextMenus.create({
    id: MENU_SAVE_SELECTION,
    title: "Save to Synapse (with selected text)",
    contexts: ["selection"],
  });

  chrome.contextMenus.create({
    id: MENU_SAVE_PAGE,
    title: "Save Page to Synapse",
    contexts: ["page"],
  });

  chrome.contextMenus.create({
    id: MENU_SAVE_IMAGE,
    title: "Save to Synapse (with this image)",
    contexts: ["image"],
  });

  chrome.contextMenus.create({
    id: MENU_OPEN_EXTENSION,
    title: "Open Synapse Extension",
    contexts: ["all"],
  });

  // Set up alarm for queue processing
  chrome.alarms.create("processQueue", { periodInMinutes: 10 });

  // Initial connection check
  await updateConnectionStatus();
});

/**
 * Handle context menu clicks - show preview modal on page
 */
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  try {
    if (!tab?.id) return;

    // Prepare focus data based on what was clicked
    const focusData: any = {
      timestamp: Date.now(),
      pageUrl: info.pageUrl,
    };

    switch (info.menuItemId) {
      case MENU_SAVE_SELECTION:
        focusData.focusType = "text";
        focusData.text = info.selectionText;
        break;

      case MENU_SAVE_PAGE:
        focusData.focusType = "page";
        break;

      case MENU_SAVE_IMAGE:
        focusData.focusType = "image";
        focusData.imageUrl = info.srcUrl;
        break;

      case MENU_OPEN_EXTENSION:
        // Since we can't use chrome.action.openPopup() from context menu,
        // we'll send a message to content script to show a popup-style interface
        await chrome.tabs.sendMessage(tab.id, {
          type: "openExtensionInterface",
        });
        return;

      default:
        return;
    }

    // Send message to content script to show preview modal
    await chrome.tabs.sendMessage(tab.id, {
      type: "showPreview",
      data: focusData,
    });
  } catch (error) {
    console.error("Context menu error:", error);
    await showNotification("Capture Failed", String(error), "error");
  }
});

/**
 * Handle keyboard shortcuts
 */
chrome.commands.onCommand.addListener(async (command) => {
  if (command === "quick-capture") {
    // Get selected text from active tab
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });

    if (!tab.id) return;

    try {
      const result = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => window.getSelection()?.toString() || "",
      });

      const selectedText = result[0]?.result || "";
      const tabInfo = await getCurrentTabInfo();

      const request: CaptureRequest = {
        text: selectedText || tabInfo.title,
        url: tabInfo.url,
        type: selectedText ? "note" : "article",
        context: {
          pageTitle: tabInfo.title,
          selection: selectedText,
          favicon: getFaviconUrl(tabInfo.url),
        },
      };

      await captureContent(request);
    } catch (error) {
      console.error("Quick capture error:", error);
      await showNotification("Quick Capture Failed", String(error), "error");
    }
  }
});

/**
 * Handle messages from popup and content scripts
 */
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "capture") {
    captureContent(message.data)
      .then(() => sendResponse({ success: true }))
      .catch((error: any) =>
        sendResponse({ success: false, error: String(error) })
      );
    return true; // Keep channel open for async response
  }

  if (message.type === "saveCaptureFromModal") {
    // Handle save from content script modal with standardized data
    handleStandardizedCapture(message.data)
      .then(() => sendResponse({ success: true }))
      .catch((error: any) =>
        sendResponse({ success: false, error: String(error) })
      );
    return true;
  }

  if (message.type === "getConnectionStatus") {
    checkBackendConnection()
      .then((connected) => sendResponse({ connected }))
      .catch(() => sendResponse({ connected: false }));
    return true;
  }

  if (message.type === "openDashboard") {
    chrome.tabs.create({ url: "http://localhost:3000" });
    sendResponse({ success: true });
    return false;
  }

  if (message.type === "processQueue") {
    processQueue()
      .then(() => sendResponse({ success: true }))
      .catch((error: any) =>
        sendResponse({ success: false, error: String(error) })
      );
    return true;
  }
});

/**
 * Handle standardized capture from content script or popup
 */
async function handleStandardizedCapture(standardizedData: any): Promise<void> {
  console.log(
    "[Background] Received standardized data:",
    JSON.stringify(standardizedData, null, 2)
  );

  // Convert standardized data to backend format
  const request: CaptureRequest = {
    type: standardizedData.synapseType,
    text: standardizedData.mainTitle,
    url: standardizedData.url,
    sourceApp: "chrome-extension",
    context: {
      ...standardizedData.context,
      userContext: standardizedData.userContext,
    },
  };

  console.log(
    "[Background] Converted to CaptureRequest:",
    JSON.stringify(request, null, 2)
  );

  await captureContent(request);
}

/**
 * Process queue on alarm
 */
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "processQueue") {
    await processQueue();
  }
});

/**
 * Main capture function
 */
async function captureContent(request: CaptureRequest): Promise<void> {
  try {
    const isConnected = await checkBackendConnection();

    if (!isConnected) {
      // Queue for later sync
      await queueCapture(request);
      await showNotification(
        "Saved Offline",
        "Will sync when backend is available",
        "success"
      );
      await updateBadge();
      return;
    }

    const response = await sendToBackend(request);

    await showNotification(
      "Saved to Synapse",
      `${response.synapse.title.substring(0, 50)}...`,
      "success"
    );

    // Try to process any queued items
    await processQueue();
  } catch (error) {
    // Queue for retry
    await queueCapture(request);
    await showNotification(
      "Saved Offline",
      "Will retry when connection is restored",
      "error"
    );
    await updateBadge();
    throw error;
  }
}

/**
 * Update badge with queue count
 */
async function updateBadge(): Promise<void> {
  const data = await chrome.storage.local.get("captureQueue");
  const queue = data.captureQueue || [];

  if (queue.length > 0) {
    await chrome.action.setBadgeText({ text: queue.length.toString() });
    await chrome.action.setBadgeBackgroundColor({ color: "#ef4444" });
  } else {
    await chrome.action.setBadgeText({ text: "" });
  }
}

/**
 * Update connection status
 */
async function updateConnectionStatus(): Promise<void> {
  const isConnected = await checkBackendConnection();

  if (isConnected) {
    await chrome.action.setBadgeBackgroundColor({ color: "#22c55e" });
  } else {
    await chrome.action.setBadgeBackgroundColor({ color: "#ef4444" });
  }

  await updateBadge();
}

// Check connection every 30 seconds
setInterval(updateConnectionStatus, 30000);
