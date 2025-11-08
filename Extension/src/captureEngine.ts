import { StandardizedCapture, SiteType } from "./types";

/**
 * Universal capture engine - extracts all data regardless of capture method
 */
export async function extractFullCapture(
  focusType: "text" | "image" | "page",
  focusData?: { text?: string; imageUrl?: string }
): Promise<StandardizedCapture> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab.id || !tab.url) {
    throw new Error("No active tab found");
  }

  // Execute comprehensive extraction script
  const results = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: extractPageData,
    args: [focusType, focusData],
  });

  const extractedData = results[0]?.result;

  if (!extractedData) {
    throw new Error("Failed to extract page data");
  }

  // Build standardized capture
  const capture: StandardizedCapture = {
    mainContent: {
      type: focusType,
      title: extractedData.mainTitle,
      text: focusData?.text,
      imageUrl: focusData?.imageUrl,
    },
    pageContext: {
      url: tab.url,
      title: extractedData.pageTitle,
      description: extractedData.description,
      favicon: tab.favIconUrl || getFaviconUrl(tab.url),
      domain: new URL(tab.url).hostname,
      siteType: extractedData.siteType,
    },
    crawledData: {
      headings: extractedData.headings,
      mainContent: extractedData.mainContent,
      keywords: extractedData.keywords,
      author: extractedData.author,
      publishDate: extractedData.publishDate,
    },
    enrichment: extractedData.enrichment,
    userContext: "",
    timestamp: Date.now(),
  };

  return capture;
}

/**
 * This function runs IN THE PAGE CONTEXT
 */
function extractPageData(
  focusType: "text" | "image" | "page",
  focusData?: { text?: string; imageUrl?: string }
): any {
  // Detect site type
  const url = window.location.href;
  const domain = window.location.hostname.toLowerCase();

  let siteType: SiteType = "other";

  // Streaming detection
  if (
    domain.includes("youtube") ||
    domain.includes("vimeo") ||
    domain.includes("twitch") ||
    domain.includes("netflix") ||
    domain.includes("hulu") ||
    domain.includes("disney")
  ) {
    siteType = "streaming";
  }
  // E-commerce detection
  else if (
    domain.includes("amazon") ||
    domain.includes("ebay") ||
    domain.includes("etsy") ||
    domain.includes("shopify") ||
    url.includes("/product") ||
    url.includes("/cart") ||
    url.includes("/shop")
  ) {
    siteType = "ecommerce";
  }
  // Article detection
  else if (
    domain.includes("medium") ||
    domain.includes("substack") ||
    domain.includes("blog") ||
    url.includes("/article") ||
    url.includes("/post") ||
    url.includes("/blog")
  ) {
    siteType = "article";
  }

  // Helper: Get meta tag content
  const getMetaContent = (name: string): string => {
    const meta = document.querySelector(
      `meta[name="${name}"], meta[property="${name}"], meta[property="og:${name}"], meta[name="twitter:${name}"], meta[itemprop="${name}"]`
    );
    return meta?.getAttribute("content") || "";
  };

  // Helper: Get Schema.org data
  const getSchemaData = (type: string): any => {
    const script = document.querySelector(`script[type="application/ld+json"]`);
    if (script) {
      try {
        const data = JSON.parse(script.textContent || "");
        if (
          data["@type"] === type ||
          (Array.isArray(data) && data.some((d) => d["@type"] === type))
        ) {
          return data;
        }
      } catch (e) {
        // Ignore parse errors
      }
    }
    return null;
  };

  // Extract base metadata
  const pageTitle = document.title;
  const description = getMetaContent("description");
  const keywords = getMetaContent("keywords")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
  const author = getMetaContent("author");
  const publishDate =
    getMetaContent("article:published_time") || getMetaContent("datePublished");

  // Extract headings
  const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4"))
    .map((h) => h.textContent?.trim())
    .filter(Boolean)
    .slice(0, 20);

  // Extract main content
  const mainContentEl =
    document.querySelector(
      "main, article, .content, #content, .post-content"
    ) || document.body;
  const mainContent =
    mainContentEl.textContent?.trim().split(/\s+/).slice(0, 1000).join(" ") ||
    "";

  // Determine main title based on focus
  let mainTitle = pageTitle;
  if (focusType === "text" && focusData?.text) {
    // Use first 100 chars of selected text as title
    mainTitle =
      focusData.text.substring(0, 100) +
      (focusData.text.length > 100 ? "..." : "");
  } else if (focusType === "image") {
    // Try to find image alt text or caption
    if (focusData?.imageUrl) {
      const img = document.querySelector(`img[src="${focusData.imageUrl}"]`);
      mainTitle =
        img?.getAttribute("alt") || img?.getAttribute("title") || pageTitle;
    }
  }

  // Site-specific enrichment
  const enrichment: any = {};

  if (siteType === "ecommerce") {
    const productSchema = getSchemaData("Product");
    enrichment.productName =
      productSchema?.name ||
      document
        .querySelector('h1[itemprop="name"], .product-title, h1.title')
        ?.textContent?.trim();
    enrichment.price =
      productSchema?.offers?.price ||
      document
        .querySelector('[itemprop="price"], .price, .product-price')
        ?.textContent?.trim();
    enrichment.currency = productSchema?.offers?.priceCurrency || "USD";
    enrichment.brand = productSchema?.brand?.name || getMetaContent("brand");
    enrichment.availability = productSchema?.offers?.availability;
    enrichment.productImage =
      productSchema?.image ||
      document
        .querySelector('[itemprop="image"], .product-image img')
        ?.getAttribute("src") ||
      getMetaContent("image");
  } else if (siteType === "streaming") {
    const videoSchema = getSchemaData("VideoObject");
    enrichment.videoTitle =
      videoSchema?.name ||
      document.querySelector("h1.title, h1")?.textContent?.trim();
    enrichment.channelName = document
      .querySelector('[itemprop="author"], .channel-name, ytd-channel-name')
      ?.textContent?.trim();
    enrichment.duration = videoSchema?.duration;
    enrichment.uploadDate = videoSchema?.uploadDate;
    enrichment.viewCount = videoSchema?.interactionCount;
    enrichment.videoThumbnail =
      videoSchema?.thumbnailUrl || getMetaContent("image");
  } else if (siteType === "article") {
    const articleSchema =
      getSchemaData("Article") || getSchemaData("BlogPosting");
    enrichment.articleAuthor = articleSchema?.author?.name || author;
    enrichment.articlePublishDate = articleSchema?.datePublished || publishDate;
    enrichment.publisher =
      articleSchema?.publisher?.name || getMetaContent("publisher");
    enrichment.wordCount = articleSchema?.wordCount;
  }

  return {
    siteType,
    pageTitle,
    description,
    keywords,
    author,
    publishDate,
    headings,
    mainContent,
    mainTitle,
    enrichment,
  };
}

/**
 * Get favicon URL
 */
function getFaviconUrl(pageUrl: string): string {
  try {
    const url = new URL(pageUrl);
    return `${url.origin}/favicon.ico`;
  } catch {
    return "";
  }
}

/**
 * Convert standardized capture to backend format
 */
export function convertToBackendFormat(capture: StandardizedCapture): any {
  // Determine Synapse type based on site type and focus
  let synapseType = "bookmark";

  if (capture.pageContext.siteType === "streaming") {
    synapseType = "video";
  } else if (capture.pageContext.siteType === "ecommerce") {
    synapseType = "product";
  } else if (capture.pageContext.siteType === "article") {
    synapseType = "article";
  } else if (capture.mainContent.type === "text") {
    synapseType = "note";
  } else if (capture.mainContent.type === "image") {
    synapseType = "image";
  }

  return {
    type: synapseType,
    text: capture.mainContent.text || capture.mainContent.title,
    url: capture.pageContext.url,
    sourceApp: "chrome-extension",
    context: {
      // Main content
      mainTitle: capture.mainContent.title,
      mainImage: capture.mainContent.imageUrl,
      selectedText: capture.mainContent.text,

      // Page context
      pageTitle: capture.pageContext.title,
      description: capture.pageContext.description,
      favicon: capture.pageContext.favicon,
      domain: capture.pageContext.domain,
      siteType: capture.pageContext.siteType,

      // Crawled data
      headings: capture.crawledData.headings,
      mainContent: capture.crawledData.mainContent,
      keywords: capture.crawledData.keywords,
      author: capture.crawledData.author,
      publishDate: capture.crawledData.publishDate,

      // Enrichment (site-specific)
      ...capture.enrichment,

      // User provided
      userContext: capture.userContext,
      capturedAt: new Date(capture.timestamp).toISOString(),
    },
  };
}
