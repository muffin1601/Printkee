// node scripts/redirect-map.test.mjs — unit tests for lib/legacyRedirects.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { resolveLegacyRedirect, LEGACY_EXACT_PATHS, LEGACY_WHITESPACE_PATHS, NEW_YEAR_HAMPER_SLUGS } from "../lib/legacyRedirects.mjs";

let n = 0;
const check = (source, expected) => { assert.equal(resolveLegacyRedirect(source), expected, source); n++; };

// No chains or loops: every destination must itself be final.
for (const dest of [...LEGACY_EXACT_PATHS.values(), ...LEGACY_WHITESPACE_PATHS.values()]) {
  assert.equal(resolveLegacyRedirect(dest), null, `destination redirects again: ${dest}`); n++;
}
for (const [src, dest] of LEGACY_EXACT_PATHS) assert.notEqual(src, dest);

check("/apparel-and-accessories/polo-t-shirts/maroon-polo-t-shirt", "/apparel-and-accessories/polo-t-shirts/corporate-polo-t-shirts");
check("/drink-ware/steel%20%0Amug/stainless-steel-double-wall-coffee-mug", "/drink-ware/steel-mug/stainless-steel-double-wall-coffee-mug");
check("/drink-ware/steel%20mug", "/drink-ware/steel-mug");
check("/drink-ware/steel%20mug/premium-corporate-gift-mug", "/drink-ware/steel-mug");
check("/drink-ware/coffee-mug/magic%20suction%20mug%20with%20stainless%20%0Asteel%20inside", "/drink-ware/coffee-mug/magic-suction-mug-with-stainless-steel-inside");
check("/drink-ware/coffee-mug/stainless%20steel%20coffee%20mug", "/drink-ware/coffee-mug/stainless-steel-coffee-mug");
check("/drink-ware/coffee-mug/double%20wall%20insulated%20mug", "/drink-ware/coffee-mug/double-wall-insulated-mug");
check("/apparel-and-accessories/polo-t-shirts/promotional-collar%20%0A-t-shirts", "/apparel-and-accessories/polo-t-shirts/promotional-collar-t-shirts");
check("/Technology%20Accessories", "/technology-accessories");
check("/Office%20and%20Writing", "/office-and-writing");
check("/categories/Drink%20Ware", "/drink-ware");
check("/diwali-special/hampers/wallet-mug-ferrero-diya-kit", "/new-year-2027");
check("/diwali-special/hampers/executive-notebook-pen-bottle-kit", "/new-year-2027/hampers/executive-notebook-pen-bottle-kit");
check("/diwali-special", "/new-year-2027");
check("/festival-gifts", "/new-year-2027");
check("/adidas/adidas-dri-fit-training-tee", "/brands/adidas");
check("/american-tourister/at-nomad-travel-duffle", "/brands/american-tourister");
check("/customize/cap/PRD-828156", "/apparel-and-accessories/caps");
check("/customize/T-Shirt/PRD-115770", "/t-shirts");
check("/bags-and-travel/backpacks/economy-corporate-backpackhttps://printkee.com/bags-and-travel/backpacks/__CANONICAL__", "/bags-and-travel/backpacks/economy-corporate-backpack");
check("/eco-products/cork-laptop-bag-and-wallet/cork-wallet-for-men%3C/loc%3E%20%0A%3Cchan", "/eco-products/cork-laptop-bag-and-wallet/cork-wallet-for-men");
// Intentional 404s: no relevant replacement
for (const p of ["/&", "/$", "/careers", "/give-away-items-in-dubai", "/details/PRD-928301", "/details", "/1754767833512-YYCgKy0MmcY[1]"]) check(p, null);
// Live pages must never redirect
for (const p of ["/", "/brands/adidas", "/drink-ware/steel-mug", "/apparel-and-accessories/polo-t-shirts/corporate-polo-t-shirts",
  "/new-year-2027/hampers/notebook-pen-bottle-gift-kit", "/bags/corporate-bags", "/delhi/corporate-gifts", "/blog/6af8348f6e33a31976d1ae25"]) check(p, null);

// Hamper list must match the data file
const data = fs.readFileSync(new URL("../data/diwali-2026-products.js", import.meta.url), "utf8");
const sitemapLib = fs.readFileSync(new URL("../lib/sitemapPartitions.js", import.meta.url), "utf8");
for (const slug of NEW_YEAR_HAMPER_SLUGS) {
  assert.ok(data.includes(`slug: "${slug}"`), `hamper slug missing from data: ${slug}`);
  assert.ok(sitemapLib.includes(`/new-year-2027/hampers/${slug}`), `hamper not in sitemap: ${slug}`);
}
console.log(`redirect-map: ${n} assertions passed`);
