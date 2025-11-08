// Universal Synapse Capture System
// Auto-detects site type, extracts full context, focus determines main content

let previewModal: HTMLDivElement | null = null;

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "showPreview") {
    showPreviewModal(message.data);
    sendResponse({ success: true });
  } else if (message.type === "openExtensionInterface") {
    // Show the save synapse interface directly on the page
    showPreviewModal({ focusType: "page" });
    sendResponse({ success: true });
  }
  return true;
});

async function showPreviewModal(focusData: any): Promise<void> {
  if (previewModal) previewModal.remove();

  const data = await extractAllData(focusData);
  const overlay = createOverlay();
  previewModal = createModal();

  previewModal.innerHTML = buildHTML(data, focusData);
  overlay.appendChild(previewModal);
  document.body.appendChild(overlay);

  addStyles();
  attachListeners(overlay, data, focusData);
}

async function extractAllData(focus: any): Promise<any> {
  const url = window.location.href;
  const domain = window.location.hostname.toLowerCase();

  let siteType = "other";
  if (
    domain.includes("youtube") ||
    domain.includes("vimeo") ||
    domain.includes("twitch")
  ) {
    siteType = "streaming";
  } else if (
    domain.includes("amazon") ||
    domain.includes("ebay") ||
    domain.includes("etsy") ||
    url.includes("/product")
  ) {
    siteType = "ecommerce";
  } else if (
    domain.includes("medium") ||
    domain.includes("substack") ||
    url.includes("/article") ||
    url.includes("/blog")
  ) {
    siteType = "article";
  }

  const getMeta = (n: string) =>
    document
      .querySelector(`meta[name="${n}"], meta[property="og:${n}"]`)
      ?.getAttribute("content") || "";

  const getSchema = (t: string) => {
    try {
      const s = document.querySelector(`script[type="application/ld+json"]`);
      if (s) {
        const d = JSON.parse(s.textContent || "");
        if (
          d["@type"] === t ||
          (Array.isArray(d) && d.some((x: any) => x["@type"] === t))
        )
          return d;
      }
    } catch (e) {
      /* ignore */
    }
    return null;
  };

  const pageTitle = document.title;
  const description = getMeta("description");
  const keywords = getMeta("keywords")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
  const image = getMeta("image");
  const headings = Array.from(document.querySelectorAll("h1, h2, h3"))
    .map((h) => h.textContent?.trim())
    .filter(Boolean)
    .slice(0, 15);
  const mainContent =
    (
      document.querySelector("main, article, .content") || document.body
    ).textContent
      ?.trim()
      .split(/\s+/)
      .slice(0, 500)
      .join(" ") || "";

  let mainTitle = pageTitle;
  let mainImage = image;

  if (focus.focusType === "text") {
    mainTitle = focus.text.substring(0, 100);
  } else if (focus.focusType === "image") {
    const img = document.querySelector(`img[src="${focus.imageUrl}"]`);
    mainTitle = img?.getAttribute("alt") || pageTitle;
    mainImage = focus.imageUrl;
  }

  const enrichment: any = {};

  if (siteType === "ecommerce") {
    const ps = getSchema("Product");
    enrichment.productName =
      ps?.name ||
      document
        .querySelector('h1[itemprop="name"], .product-title')
        ?.textContent?.trim();
    enrichment.price =
      ps?.offers?.price ||
      document.querySelector('[itemprop="price"], .price')?.textContent?.trim();
    enrichment.productImage =
      ps?.image ||
      document.querySelector(".product-image img")?.getAttribute("src");
  } else if (siteType === "streaming") {
    const vs = getSchema("VideoObject");
    enrichment.videoTitle =
      vs?.name || document.querySelector("h1")?.textContent?.trim();
    enrichment.channelName = document
      .querySelector('[itemprop="author"], .channel-name')
      ?.textContent?.trim();
    enrichment.videoThumbnail = vs?.thumbnailUrl || image;
  } else if (siteType === "article") {
    const as = getSchema("Article") || getSchema("BlogPosting");
    enrichment.articleAuthor = as?.author?.name || getMeta("author");
    enrichment.articlePublishDate =
      as?.datePublished || getMeta("article:published_time");
  }

  return {
    siteType,
    pageTitle,
    description,
    keywords,
    headings,
    mainContent,
    mainTitle,
    mainImage,
    enrichment,
    url,
    domain,
  };
}

function buildHTML(d: any, f: any): string {
  const badges: any = {
    streaming: "🎬 Streaming",
    ecommerce: "🛒 E-commerce",
    article: "📰 Article",
    other: "🌐 Website",
  };

  let focus = "";
  if (f.focusType === "text") {
    focus = `<div style="background:#eff6ff;border-left:4px solid #3b82f6;padding:16px;border-radius:8px;margin-bottom:16px">
      <div style="font-size:13px;font-weight:600;color:#1e40af;margin-bottom:8px">📝 Selected Text (Main Focus)</div>
      <p style="margin:0;color:#1e3a8a;font-size:14px;font-style:italic">"${f.text.substring(
        0,
        250
      )}..."</p>
    </div>`;
  } else if (f.focusType === "image") {
    focus = `<div style="background:#f9fafb;padding:16px;border-radius:8px;margin-bottom:16px;border:2px solid #3b82f6">
      <div style="font-size:13px;font-weight:600;margin-bottom:10px">🖼️ Selected Image (Main Focus)</div>
      <img src="${f.imageUrl}" style="max-width:100%;max-height:250px;border-radius:6px;display:block;margin:0 auto"/>
    </div>`;
  }

  // Build enrichment cards with enhanced styling
  let enrich = "";
  if (d.siteType === "ecommerce" && d.enrichment.productName) {
    enrich = `<div style="background:linear-gradient(135deg,#fef3c7,#fde68a);border-radius:8px;padding:16px;margin-top:14px;border:1px solid #f59e0b">
      <div style="font-size:13px;font-weight:700;color:#92400e;margin-bottom:12px;display:flex;align-items:center;gap:6px">
        <span style="font-size:18px">🛍️</span> Product Information
      </div>
      <div style="font-size:13px;color:#78350f;line-height:1.6">
        <div style="margin-bottom:8px"><strong>Name:</strong> ${
          d.enrichment.productName
        }</div>
        ${
          d.enrichment.price
            ? `<div style="margin-bottom:8px"><strong>Price:</strong> <span style="font-size:16px;font-weight:600;color:#ea580c">${d.enrichment.price}</span></div>`
            : ""
        }
        ${
          d.enrichment.brand
            ? `<div><strong>Brand:</strong> ${d.enrichment.brand}</div>`
            : ""
        }
      </div>
    </div>`;
  } else if (d.siteType === "streaming" && d.enrichment.videoTitle) {
    enrich = `<div style="background:linear-gradient(135deg,#ddd6fe,#c4b5fd);border-radius:8px;padding:16px;margin-top:14px;border:1px solid #a78bfa">
      <div style="font-size:13px;font-weight:700;color:#5b21b6;margin-bottom:12px;display:flex;align-items:center;gap:6px">
        <span style="font-size:18px">🎬</span> Video Information
      </div>
      <div style="font-size:13px;color:#4c1d95;line-height:1.6">
        <div style="margin-bottom:8px"><strong>Title:</strong> ${
          d.enrichment.videoTitle
        }</div>
        ${
          d.enrichment.channelName
            ? `<div style="margin-bottom:8px"><strong>Channel:</strong> ${d.enrichment.channelName}</div>`
            : ""
        }
        ${
          d.enrichment.duration
            ? `<div><strong>Duration:</strong> ${d.enrichment.duration}</div>`
            : ""
        }
      </div>
    </div>`;
  } else if (d.siteType === "article" && d.enrichment.articleAuthor) {
    enrich = `<div style="background:linear-gradient(135deg,#d1fae5,#a7f3d0);border-radius:8px;padding:16px;margin-top:14px;border:1px solid #34d399">
      <div style="font-size:13px;font-weight:700;color:#065f46;margin-bottom:12px;display:flex;align-items:center;gap:6px">
        <span style="font-size:18px">📰</span> Article Information
      </div>
      <div style="font-size:13px;color:#064e3b;line-height:1.6">
        <div style="margin-bottom:8px"><strong>Author:</strong> ${
          d.enrichment.articleAuthor
        }</div>
        ${
          d.enrichment.articlePublishDate
            ? `<div><strong>Published:</strong> ${new Date(
                d.enrichment.articlePublishDate
              ).toLocaleDateString()}</div>`
            : ""
        }
      </div>
    </div>`;
  }

  // Show thumbnail if available
  const thumbnail = d.mainImage
    ? `<div style="margin-bottom:16px;border-radius:8px;overflow:hidden;border:1px solid #e5e7eb">
        <img src="${d.mainImage}" alt="Page thumbnail" style="width:100%;max-height:200px;object-fit:cover;display:block"/>
      </div>`
    : "";

  return `<div style="padding:28px;max-height:85vh;overflow-y:auto">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;position:sticky;top:0;background:white;z-index:10;padding-bottom:10px">
      <h2 style="margin:0;font-size:22px;font-weight:700;color:#111">💾 Save to Synapse</h2>
      <button id="sc" style="background:#f3f4f6;border:none;font-size:28px;cursor:pointer;color:#666;width:36px;height:36px;border-radius:6px;transition:all 0.2s">×</button>
    </div>
    
    <span style="display:inline-block;padding:6px 16px;background:#3b82f6;color:white;border-radius:20px;font-size:13px;font-weight:600;margin-bottom:18px;box-shadow:0 2px 4px rgba(59,130,246,0.3)">${
      badges[d.siteType]
    }</span>
    
    ${focus}
    
    ${thumbnail}
    
    <div style="background:#f9fafb;border-radius:8px;padding:18px;margin-bottom:16px;border:1px solid #e5e7eb">
      <div style="font-size:14px;font-weight:600;color:#374151;margin-bottom:14px;display:flex;align-items:center;gap:6px">
        <span>🤖</span> Auto-Crawled Data
      </div>
      
      <div style="font-size:15px;color:#111;margin-bottom:8px;font-weight:600;line-height:1.4">${
        d.pageTitle
      }</div>
      
      ${
        d.description
          ? `<div style="font-size:13px;color:#6b7280;margin-bottom:12px;line-height:1.5">${d.description}</div>`
          : ""
      }
      
      <div style="display:flex;align-items:center;gap:6px;font-size:12px;color:#6b7280;margin-bottom:12px">
        <span>🌐</span>
        <span style="font-weight:500">${d.domain}</span>
      </div>
      
      ${enrich}
      
      <details style="margin-top:16px">
        <summary style="font-size:12px;color:#6b7280;cursor:pointer;padding:8px;background:white;border-radius:6px;font-weight:500;transition:all 0.2s">
          📋 View All Extracted Data
        </summary>
        <div style="margin-top:12px;padding:14px;background:white;border-radius:6px;font-size:12px;border:1px solid #e5e7eb">
          ${
            d.headings.length
              ? `<div style="margin-bottom:10px">
            <strong style="color:#374151;display:block;margin-bottom:6px">📑 Headings:</strong>
            <ul style="margin:0;padding-left:20px;color:#6b7280;line-height:1.8">
              ${d.headings
                .slice(0, 8)
                .map((h: string) => `<li>${h}</li>`)
                .join("")}
              ${
                d.headings.length > 8
                  ? `<li style="font-style:italic">... and ${
                      d.headings.length - 8
                    } more</li>`
                  : ""
              }
            </ul>
          </div>`
              : ""
          }
          
          ${
            d.keywords.length
              ? `<div style="margin-bottom:10px">
            <strong style="color:#374151;display:block;margin-bottom:6px">🏷️ Keywords:</strong>
            <div style="display:flex;flex-wrap:wrap;gap:6px">
              ${d.keywords
                .slice(0, 10)
                .map(
                  (k: string) =>
                    `<span style="background:#e5e7eb;padding:4px 8px;border-radius:4px;font-size:11px;color:#374151">${k}</span>`
                )
                .join("")}
            </div>
          </div>`
              : ""
          }
          
          <div>
            <strong style="color:#374151;display:block;margin-bottom:6px">📝 Content Preview:</strong>
            <div style="background:#f9fafb;padding:10px;border-radius:4px;font-size:11px;color:#6b7280;line-height:1.6;max-height:100px;overflow-y:auto">
              ${d.mainContent.substring(0, 300)}...
            </div>
          </div>
        </div>
      </details>
    </div>
    
    <div style="margin-bottom:20px">
      <label style="display:block;font-size:14px;font-weight:600;color:#374151;margin-bottom:10px">✍️ Your Notes (Optional)</label>
      <textarea id="sn" placeholder="Why are you saving this? Add context, tags, or thoughts..." style="width:100%;padding:12px;border:2px solid #d1d5db;border-radius:8px;font-size:14px;resize:vertical;min-height:90px;box-sizing:border-box;font-family:inherit;transition:border-color 0.2s" rows="3"></textarea>
    </div>
    
    <div style="display:flex;gap:12px">
      <button id="sx" style="flex:1;padding:14px;background:#f3f4f6;border:none;border-radius:8px;font-size:15px;font-weight:600;color:#374151;cursor:pointer;transition:all 0.2s">Cancel</button>
      <button id="ss" style="flex:2;padding:14px;background:#3b82f6;border:none;border-radius:8px;font-size:15px;font-weight:700;color:white;cursor:pointer;transition:all 0.2s;box-shadow:0 2px 8px rgba(59,130,246,0.3)">💾 Save to Synapse</button>
    </div>
    
    <div id="st" style="display:none;margin-top:16px;padding:14px;border-radius:8px;font-size:14px;text-align:center;font-weight:500"></div>
  </div>`;
}

function createOverlay(): HTMLDivElement {
  const o = document.createElement("div");
  o.style.cssText = `position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.6);z-index:2147483647;display:flex;align-items:center;justify-content:center;font-family:system-ui;backdrop-filter:blur(2px)`;
  return o;
}

function createModal(): HTMLDivElement {
  const m = document.createElement("div");
  m.style.cssText = `background:white;border-radius:16px;box-shadow:0 25px 80px rgba(0,0,0,0.4);max-width:650px;width:90%;max-height:90vh;overflow-y:auto`;
  return m;
}

function addStyles(): void {
  if (document.getElementById("ss-style")) return;
  const s = document.createElement("style");
  s.id = "ss-style";
  s.textContent = `
    #sc:hover { background:#e5e7eb!important; transform:scale(1.1); }
    #ss:hover { background:#2563eb!important; transform:translateY(-2px); box-shadow:0 4px 12px rgba(59,130,246,0.4)!important; }
    #sx:hover { background:#e5e7eb!important; }
    #sn:focus { border-color:#3b82f6!important; outline:none; box-shadow:0 0 0 3px rgba(59,130,246,0.1); }
    details summary:hover { color:#111!important; background:#f3f4f6; }
  `;
  document.head.appendChild(s);
}

function attachListeners(overlay: HTMLElement, data: any, focus: any): void {
  const close = () => {
    overlay.remove();
    previewModal = null;
  };
  overlay.addEventListener("click", (e) => e.target === overlay && close());
  document.getElementById("sc")?.addEventListener("click", close);
  document.getElementById("sx")?.addEventListener("click", close);

  document.getElementById("ss")?.addEventListener("click", async () => {
    const notes = (document.getElementById("sn") as HTMLTextAreaElement).value;
    const status = document.getElementById("st")!;
    const btn = document.getElementById("ss") as HTMLButtonElement;
    btn.disabled = true;
    btn.textContent = "⏳ Saving...";

    try {
      let type = "bookmark";
      if (data.siteType === "streaming") type = "video";
      else if (data.siteType === "ecommerce") type = "product";
      else if (data.siteType === "article") type = "article";
      else if (focus.focusType === "text") type = "note";
      else if (focus.focusType === "image") type = "image";

      // Determine the single main thumbnail to send
      let thumbnail = data.mainImage;
      if (focus.imageUrl) {
        thumbnail = focus.imageUrl; // User clicked on specific image
      } else if (data.enrichment.productImage) {
        thumbnail = data.enrichment.productImage; // E-commerce product image
      } else if (data.enrichment.videoThumbnail) {
        thumbnail = data.enrichment.videoThumbnail; // Video thumbnail
      }

      const capturePayload = {
        mainTitle: data.mainTitle,
        url: data.url,
        synapseType: type,
        userContext: notes,
        context: {
          pageTitle: data.pageTitle,
          description: data.description,
          domain: data.domain,
          siteType: data.siteType,
          headings: data.headings,
          mainContent: data.mainContent,
          keywords: data.keywords,
          thumbnailUrl: thumbnail, // Renamed to make it clear it's a URL string, not for download
          selectedText: focus.text,
          // Include enrichment data WITHOUT image fields
          productName: data.enrichment.productName,
          price: data.enrichment.price,
          brand: data.enrichment.brand,
          videoTitle: data.enrichment.videoTitle,
          channelName: data.enrichment.channelName,
          duration: data.enrichment.duration,
          articleAuthor: data.enrichment.articleAuthor,
          articlePublishDate: data.enrichment.articlePublishDate,
        },
      };

      console.log(
        "[Synapse Content] Sending capture data:",
        JSON.stringify(capturePayload, null, 2)
      );

      const r = await chrome.runtime.sendMessage({
        type: "saveCaptureFromModal",
        data: capturePayload,
      });

      if (r.success) {
        status.style.display = "block";
        status.style.background = "#d1fae5";
        status.style.color = "#065f46";
        status.textContent = "✅ Saved!";
        setTimeout(close, 1500);
      } else throw new Error(r.error || "Failed");
    } catch (e) {
      status.style.display = "block";
      status.style.background = "#fee2e2";
      status.style.color = "#991b1b";
      status.textContent = "❌ Error: " + e;
      btn.disabled = false;
      btn.textContent = "💾 Save";
    }
  });
}
