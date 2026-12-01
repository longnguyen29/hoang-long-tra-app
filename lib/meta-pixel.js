export const META_PIXEL_ID = "299447179710901";
export const META_CONSENT_KEY = "hl-meta-consent-v1";
const publicPaths = new Set(["/", "/shop", "/shop/uu-dai", "/story", "/gallery", "/wholesale", "/hong-tra-ban-si", "/sample", "/sample/menu-lab", "/cho-quan", "/chon-tra-theo-vi", "/hanh-trinh-la-tra", "/mau-thu-doanh-nghiep", "/sessions", "/privacy"]);
const publicAnchors = {
  "/shop/uu-dai": new Set(["tea-selection", "tea-bundles", "partner-teas", "campaign-details", "campaign-benefits", "campaign-order"]),
  "/hong-tra-ban-si": new Set(["dau-trang", "san-pham", "quy-cach", "mau-bao-gia"]),
  "/wholesale": new Set(["trade-brief"]),
};
const menuLabValues = {
  entry: new Set(["cafe"]),
  use: new Set(["milk", "fruit", "sparkling", "cold"]),
  character: new Set(["strong", "floral", "honey", "smoky", "light"]),
};
const trackedLeadIds = new Set();
// Only IDs read from the published catalogue, never arbitrary query values.
let publicCampaignTeaIds = new Set();
export function setPublicCampaignTeaIds(products) {
  publicCampaignTeaIds = new Set((Array.isArray(products) ? products : []).filter(p => p?.available === true && p.kind !== "goods" && p.line !== "sample" && typeof p.id === "string" && /^[a-z][a-z0-9-]{0,100}$/.test(p.id)).map(p => p.id));
}

export function canShowCookiePreferences(location) {
  return ["hoanglongtra.com", "www.hoanglongtra.com"].includes(location.hostname) && publicPaths.has(location.pathname);
}

export function canTrackMeta(location) {
  if (!["hoanglongtra.com", "www.hoanglongtra.com"].includes(location.hostname) || !publicPaths.has(location.pathname)) return false;
  // These anchors and enum values are public navigation, not private link tokens.
  if (location.hash && !publicAnchors[location.pathname]?.has(location.hash.slice(1))) return false;
  const params = new URLSearchParams(location.search);
  return [...params.keys()].every(key => {
    if (/^(utm_(source|medium|campaign|content|term)|fbclid)$/.test(key)) return true;
    if (params.getAll(key).length !== 1) return false;
    const value = params.get(key);
    if (key === "lang") return ["vi", "en"].includes(value);
    if (location.pathname === "/shop/uu-dai" && key === "tea") return publicCampaignTeaIds.has(value);
    if (location.pathname === "/cho-quan" && key === "drink") return menuLabValues.use.has(value);
    return location.pathname === "/sample/menu-lab" && Object.hasOwn(menuLabValues, key) && menuLabValues[key].has(value);
  });
}

export function hasMetaConsent() {
  try { return window.localStorage.getItem(META_CONSENT_KEY) === "granted"; }
  catch { return false; }
}

export function trackMetaLead(kind, requestId = "") {
  try {
    if (!hasMetaConsent() || !canTrackMeta(window.location) || !window.fbq) return;
    if (!["sample_request", "wholesale_enquiry"].includes(kind)) return;
    // The server receipt is used only in memory to avoid counting the same saved
    // request twice. It and the customer's form fields are never sent to Meta.
    const key = typeof requestId === "string" && requestId ? `${kind}:${requestId}` : "";
    if (key && trackedLeadIds.has(key)) return;
    window.fbq("trackSingle", META_PIXEL_ID, "Lead", { content_name: kind });
    if (key) {
      if (trackedLeadIds.size >= 256) trackedLeadIds.delete(trackedLeadIds.values().next().value);
      trackedLeadIds.add(key);
    }
  } catch { /* Advertising must never interrupt a successful enquiry. */ }
}

// Order receipt means a request was saved, not that payment was collected.
const trackedRetailReceipts = new Set();
export function trackRetailOrderReceived(receipt) {
  try {
    if (typeof receipt !== "string" || !receipt || trackedRetailReceipts.has(receipt)) return;
    if (!hasMetaConsent() || !canTrackMeta(window.location) || !window.fbq) return;
    if (!["/shop", "/shop/uu-dai"].includes(window.location.pathname)) return;
    window.fbq("trackSingleCustom", META_PIXEL_ID, "RetailOrderReceived");
    if (trackedRetailReceipts.size >= 256) trackedRetailReceipts.delete(trackedRetailReceipts.values().next().value);
    trackedRetailReceipts.add(receipt);
  } catch { /* Never interrupt a saved order. */ }
}

// Count explicit retail actions, not form contents or unpaid purchases.
export function trackRetailCampaignAction(action, value, quantity) {
  try {
    if (!["AddToCart", "InitiateCheckout"].includes(action) || !Number.isFinite(value) || value < 0 || !Number.isSafeInteger(quantity) || quantity < 1) return false;
    if (window.location.pathname !== "/shop/uu-dai" || !hasMetaConsent() || !canTrackMeta(window.location) || !window.fbq) return false;
    window.fbq("trackSingle", META_PIXEL_ID, action, { currency: "VND", value: Math.round(value), num_items: quantity });
    return true;
  } catch { return false; }
}
