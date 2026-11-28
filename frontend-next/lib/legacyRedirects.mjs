// Legacy / broken URL recovery map (SEO recovery 2026-11-28).
//
// Pure function so it can be unit-tested outside Next.js (scripts/redirect-map.test.mjs)
// and audited against seo-recovery/seo-redirect-map.csv. Every target is a live,
// indexable 200 page; each source resolves in ONE hop (no chains).
//
// Evidence classes (see seo-recovery/seo-redirect-map.csv):
//   SKU     – product renamed; identity proven by unchanged SKU in MongoDB vs. seed data
//   EXACT   – same page, malformed/case/whitespace/legacy spelling of the live URL
//   PARENT  – product/page no longer exists; nearest relevant parent collection
//   TOPIC   – old site section with an equivalent live section

const EXACT_PATHS = new Map([
  // ---- pre-existing redirects (kept unchanged) ----
  ["/Apparel-and-Accessories/Aprons", "/apparel-and-accessories/aprons"],
  ["/Apparel-and-Accessories/aprons", "/apparel-and-accessories/aprons"],
  ["/Apparel-and-Accessories/Caps", "/apparel-and-accessories/caps"],
  ["/Apparel-and-Accessories/Sipper", "/drink-ware/sipper"],
  ["/Apparel-and-Accessories/promotional-clocks", "/collection/promotional-clocks"],
  ["/Apparel-and-Accessories/duffle-bags", "/bags-and-travel/duffle-bags"],
  ["/Apparel-and-Accessories/wireless-charging", "/technology-accessories/wireless-charging"],
  ["/Apparel-and-Accessories/file-and-folder", "/office-and-writing/file-and-folder"],
  ["/Apparel-and-Accessories/customized-gifting", "/corporate-gifting"],
  ["/Apparel-and-Accessories/Speaker", "/technology-accessories"],
  ["/office-and-writing/notebook-and-diary", "/office-and-writing/notebooks-and-diary-sets"],
  ["/employee-gifts", "/collection/welcome-kits"],
  ["/privacy", "/privacy-policy"],
  ["/blog", "/blogs"],
  ["/collection/__CANONICAL__", "/collection"],
  ["/apparel-and-accessories/polo-t-shirts/__CANONICAL__", "/apparel-and-accessories/polo-t-shirts"],
  ["/drink-ware/ceramic-mug/classic-ceramic-coffee-mug", "/drink-ware/ceramic-mug/classic-ceramic-coffee-mug-2"],
  ["/__CANONICAL__", "/"],
  ["/details/PRD-416118", "/corporate-gifting"],
  ["/gift-and-promotions-dubai", "/corporate-gifting"],
  ["/festival-gifts", "/new-year-2027"],
  ["/diwali-special", "/new-year-2027"],

  // ---- SKU: polo T-shirt colour pages renamed (SKU POLO-M-<COLOUR> unchanged) ----
  ["/apparel-and-accessories/polo-t-shirts/black-polo-t-shirt", "/apparel-and-accessories/polo-t-shirts/customized-t-shirts"],
  ["/apparel-and-accessories/polo-t-shirts/grey-polo-t-shirt", "/apparel-and-accessories/polo-t-shirts/promotional-collar-t-shirts"],
  ["/apparel-and-accessories/polo-t-shirts/royal-blue-polo-t-shirt", "/apparel-and-accessories/polo-t-shirts/custom-t-shirt"],
  ["/apparel-and-accessories/polo-t-shirts/green-polo-t-shirt", "/apparel-and-accessories/polo-t-shirts/event-t-shirts"],
  ["/apparel-and-accessories/polo-t-shirts/yellow-polo-t-shirt", "/apparel-and-accessories/polo-t-shirts/t-shirt-in-delhi"],
  ["/apparel-and-accessories/polo-t-shirts/maroon-polo-t-shirt", "/apparel-and-accessories/polo-t-shirts/corporate-polo-t-shirts"],
  ["/apparel-and-accessories/polo-t-shirts/sky-blue-polo-t-shirt", "/apparel-and-accessories/polo-t-shirts/t-shirt-printing"],
  ["/apparel-and-accessories/polo-t-shirts/orange-polo-t-shirt", "/apparel-and-accessories/polo-t-shirts/custom-t-shirt-printing"],
  ["/apparel-and-accessories/polo-t-shirts/purple-polo-t-shirt", "/apparel-and-accessories/polo-t-shirts/logo-t-shirts"],
  ["/apparel-and-accessories/polo-t-shirts/pink-polo-t-shirt", "/apparel-and-accessories/polo-t-shirts/promotional-cotton-t-shirts"],
  ["/apparel-and-accessories/polo-t-shirts/olive-polo-t-shirt", "/apparel-and-accessories/polo-t-shirts/promotional-sports-t-shirts"],
  // PARENT: colour SKU (POLO-M-NAVY / -RED / -WHITE) no longer in the catalogue
  ["/apparel-and-accessories/polo-t-shirts/navy-blue-polo-t-shirt", "/apparel-and-accessories/polo-t-shirts"],
  ["/apparel-and-accessories/polo-t-shirts/red-polo-t-shirt", "/apparel-and-accessories/polo-t-shirts"],
  ["/apparel-and-accessories/polo-t-shirts/classic-white-polo-t-shirt", "/apparel-and-accessories/polo-t-shirts"],

  // ---- Mugs: legacy MUG-* records were replaced; no SKU successor ----
  ["/drink-ware/coffee-mug/classic-ceramic-coffee-mug", "/drink-ware/ceramic-mug/classic-ceramic-coffee-mug-2"],
  ["/drink-ware/coffee-mug/dual-tone-color-inside-mug", "/drink-ware/ceramic-mug/color-inside-ceramic-mug"],
  ["/drink-ware/coffee-mug/premium-corporate-gift-mug", "/drink-ware/coffee-mug"],
  ["/drink-ware/coffee-mug/insulated-travel-coffee-mug", "/drink-ware/coffee-mug"],
  ["/drink-ware/steel-mug/premium-corporate-gift-mug", "/drink-ware/steel-mug"],
  ["/drink-ware/ceramic-mug/magic-color-changing-ceramic-mug", "/drink-ware/ceramic-mug"],

  // ---- EXACT: malformed internal links / case variants ----
  ["/apparel-and-accessories/ties-Ties", "/apparel-and-accessories/ties"],
  ["/Contact", "/contact"],
  ["/t/contact_us", "/contact"],
  ["/blog/__CANONICAL__", "/blogs"],
  ["/brands/__CANONICAL__", "/brands"],

  // ---- TOPIC: old site sections ----
  ["/custom-gifting", "/corporate-gifting"],
  ["/eco-products/customized-gifting", "/corporate-gifting"],
  ["/bulk-orders", "/corporate-gifting"],
  ["/office-stationary", "/office-and-writing"],
  ["/bags-travel", "/bags-and-travel"],
  ["/bags-and-travel/accessories", "/bags-and-travel"],
  ["/apparel-accessories", "/apparel-and-accessories"],
  ["/eating-drinking", "/drink-ware"],
  ["/services", "/solutions"],
  ["/ServicesSection", "/solutions"],
  ["/branding", "/solutions"],
  ["/branding-solutions", "/solutions"],
  ["/post", "/blogs"],
]);

// Keyed by the DECODED path with whitespace (spaces, %0A newlines) collapsed to one space.
const WHITESPACE_PATHS = new Map([
  ["/categories/Drink Ware", "/drink-ware"],
  ["/Technology Accessories", "/technology-accessories"],
  ["/Office and Writing", "/office-and-writing"],
  ["/drink-ware/steel mug", "/drink-ware/steel-mug"],
  ["/drink-ware/steel mug/stainless-steel-double-wall-coffee-mug", "/drink-ware/steel-mug/stainless-steel-double-wall-coffee-mug"],
  ["/drink-ware/steel mug/premium-corporate-gift-mug", "/drink-ware/steel-mug"],
  ["/drink-ware/coffee-mug/double wall insulated mug", "/drink-ware/coffee-mug/double-wall-insulated-mug"],
  ["/drink-ware/coffee-mug/stainless steel coffee mug", "/drink-ware/coffee-mug/stainless-steel-coffee-mug"],
  ["/drink-ware/coffee-mug/magic suction mug with stainless steel inside", "/drink-ware/coffee-mug/magic-suction-mug-with-stainless-steel-inside"],
  ["/apparel-and-accessories/polo-t-shirts/promotional-collar -t-shirts", "/apparel-and-accessories/polo-t-shirts/promotional-collar-t-shirts"],
]);

// Live New Year 2027 hamper detail pages (data/new-year-2027-products.js — entries with a
// slug and no href). Other former Diwali hamper slugs go to the campaign page in one hop.
// scripts/redirect-map.test.mjs fails if this list drifts from the data file.
export const NEW_YEAR_HAMPER_SLUGS = new Set([
  "executive-notebook-pen-bottle-kit",
  "notebook-pen-bottle-gift-kit",
]);

// Brand product detail pages were removed; each brand keeps a live collection page.
const BRANDS = new Set(["adidas", "american-tourister", "portronics", "noise", "puma", "boat",
  "jack-and-jones", "wildcraft", "swiss-military", "rare-rabbit", "fuzo", "scott-international"]);

// URLs with a pasted absolute URL or sitemap XML glued onto a real product path.
const RECOVERABLE_PRODUCT_PREFIXES = [
  "/bags-and-travel/backpacks/economy-corporate-backpack",
  "/eco-products/cork-laptop-bag-and-wallet/cork-wallet-for-men",
];

const safeDecode = (value) => { try { return decodeURIComponent(value); } catch { return value; } };

/** Returns the one-hop destination path for a legacy URL, or null. */
export function resolveLegacyRedirect(pathname) {
  if (!pathname || pathname === "/") return null;

  const exact = EXACT_PATHS.get(pathname);
  if (exact) return exact;

  const decoded = safeDecode(pathname);
  const collapsed = decoded.replace(/\s+/g, " ").trim();
  if (collapsed !== pathname) {
    const ws = WHITESPACE_PATHS.get(collapsed) || EXACT_PATHS.get(collapsed);
    if (ws) return ws;
    // Any other product under the space-named "steel mug" subcategory
    if (collapsed.startsWith("/drink-ware/steel mug/")) return `/drink-ware/steel-mug/${collapsed.slice("/drink-ware/steel mug/".length)}`;
  }

  // Seasonal: former Diwali URLs -> New Year 2027 campaign (single hop)
  if (pathname.startsWith("/diwali-special/")) {
    const match = pathname.match(/^\/diwali-special\/hampers\/([^/]+)\/?$/);
    if (match && NEW_YEAR_HAMPER_SLUGS.has(match[1])) return `/new-year-2027/hampers/${match[1]}`;
    return "/new-year-2027";
  }

  // Old customiser deep links with retired product IDs
  if (/^\/customize\/notebook-diary\/PRD-/i.test(pathname)) return "/office-and-writing/notebooks-and-diary-sets";
  if (/^\/customize\/cap\/PRD-/i.test(pathname)) return "/apparel-and-accessories/caps";
  if (/^\/customize\/T-Shirt\/PRD-/i.test(pathname)) return "/t-shirts";

  // Retired brand product pages -> brand collection
  const brand = pathname.match(/^\/([a-z0-9-]+)\/[^/]+\/?$/);
  if (brand && BRANDS.has(brand[1])) return `/brands/${brand[1]}`;

  // Corrupted product URLs
  const corrupted = RECOVERABLE_PRODUCT_PREFIXES.find((prefix) =>
    pathname.startsWith(prefix) && /^(?:https?:\/|%3c|<)/i.test(pathname.slice(prefix.length)));
  if (corrupted) return corrupted;

  return null;
}

export const LEGACY_EXACT_PATHS = EXACT_PATHS;
export const LEGACY_WHITESPACE_PATHS = WHITESPACE_PATHS;
