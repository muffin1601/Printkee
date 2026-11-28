import { SITE_URL, brandedTitle, toBackendSubcategorySlug, toPublicProductSlug, toPublicSubcategorySlug } from "./siteConfig";
import { getTshirtSeoPage } from "../data/tshirtSeoPages";
import { getCatalogSeoPage } from "../data/catalogSeoPages";
import { getKeywordSolutionPage } from "../data/keywordSolutionPages";

const BACKEND = process.env.BACKEND_URL || "http://localhost:5031";

export const pathFromSegments = (...segments) =>
  `/${segments.flat().filter(Boolean).map((segment) => String(segment).replace(/^\/+|\/+$/g, "")).join("/")}`;

// Category of every live subcategory (from the production catalogue). Used to
// resolve a bare subcategory slug in a page's `productSource`. Entries may also
// be written as "category/subcategory" or { category, subcategory }.
const SUBCATEGORY_CATEGORY = {
  "polo-t-shirts": "apparel-and-accessories",
  "round-neck-t-shirts": "apparel-and-accessories",
  caps: "apparel-and-accessories",
  hats: "apparel-and-accessories",
  "corporate-shirts": "apparel-and-accessories",
  ties: "apparel-and-accessories",
  aprons: "apparel-and-accessories",
  "winter-wear": "apparel-and-accessories",
  "file-and-folder": "office-and-writing",
  "pen-and-writing-set": "office-and-writing",
  "lanyard-and-id-card": "office-and-writing",
  "notebooks-and-diary-sets": "office-and-writing",
  "welcome-kits": "collection",
  "promotional-clocks": "collection",
  keychains: "collection",
  backpacks: "bags-and-travel",
  "foldable-bags": "bags-and-travel",
  "duffle-bags": "bags-and-travel",
  "tote-bags": "bags-and-travel",
  "wireless-charging": "technology-accessories",
  "computer-accessories": "technology-accessories",
  "power-banks": "technology-accessories",
  "desktop-and-mousepad": "technology-accessories",
  "cork-sheet": "eco-products",
  "cork-corporate-gifting-combo": "eco-products",
  "cork-coaster": "eco-products",
  "cork-plant-decorate": "eco-products",
  "cork-serving-decorate": "eco-products",
  "cork-horeca-range": "eco-products",
  "cork-premium-lighting": "eco-products",
  "cork-premium-gift-boxes": "eco-products",
  "cork-desk-top-accessories": "eco-products",
  "cork-laptop-bag-and-wallet": "eco-products",
  "cork-yoga-accessories": "eco-products",
  sipper: "drink-ware",
  "bamboo-bottle": "drink-ware",
  "coffee-mug": "drink-ware",
  "ceramic-mug": "drink-ware",
  "steel-mug": "drink-ware",
  "trophy-and-momento": "trophy-and-momento",
};

const PRODUCT_SOURCE_REVALIDATE = 3600;
const PRODUCT_SOURCE_TIMEOUT_MS = 5000;

const resolveSourceEntry = (entry) => {
  if (!entry) return null;
  if (typeof entry === "object") {
    const subcategory = toPublicSubcategorySlug(entry.subcategory || "");
    const category = entry.category || SUBCATEGORY_CATEGORY[subcategory];
    return category && subcategory ? { category, subcategory } : null;
  }
  const value = String(entry).trim();
  if (value.includes("/")) {
    const [category, subcategory] = value.split("/").map((part) => part.trim());
    return category && subcategory ? { category, subcategory: toPublicSubcategorySlug(subcategory) } : null;
  }
  const subcategory = toPublicSubcategorySlug(value);
  const category = SUBCATEGORY_CATEGORY[subcategory];
  return category ? { category, subcategory } : null;
};

async function fetchSubcategoryProducts({ category, subcategory }) {
  const backendSubcategory = toBackendSubcategorySlug(subcategory);
  const response = await fetch(
    `${BACKEND}/api/subcategory/subcategory-fetch/${encodeURIComponent(category)}/${encodeURIComponent(backendSubcategory)}`,
    {
      next: { revalidate: PRODUCT_SOURCE_REVALIDATE, tags: [`subcategory:${category}:${subcategory}`] },
      signal: AbortSignal.timeout(PRODUCT_SOURCE_TIMEOUT_MS),
    }
  );
  if (!response.ok) throw new Error(`Subcategory API returned ${response.status} for ${category}/${subcategory}`);
  const data = await response.json();
  return (Array.isArray(data?.products) ? data.products : [])
    .filter((product) => product?.slug && product?.name)
    .map((product) => {
      const image = (product.images || []).find((item) => item?.url);
      return {
        _id: String(product._id || `${category}/${subcategory}/${product.slug}`),
        name: String(product.name).replace(/\s+/g, " ").trim(),
        href: `/${category}/${subcategory}/${encodeURIComponent(toPublicProductSlug(product.slug))}`,
        images: [{ url: image?.url || "/assets/placeholder.webp", altText: image?.altText || String(product.name).trim() }],
      };
    });
}

// Replace a curated page's static featured links with live published products.
// Products are interleaved across the listed subcategories so a multi-source
// page shows a mix. Any failure, or an empty result, keeps the static links.
export async function withSourcedProducts(page) {
  const source = page?.productSource;
  if (!source || !Array.isArray(source.subcategories) || !source.subcategories.length) return page;
  try {
    const entries = source.subcategories.map(resolveSourceEntry).filter(Boolean);
    if (!entries.length) return page;
    const limit = Math.min(24, Math.max(1, Number(source.limit) || 8));
    const results = await Promise.allSettled(entries.map(fetchSubcategoryProducts));
    const lists = results.map((result) => (result.status === "fulfilled" ? result.value : []));
    const seen = new Set();
    const products = [];
    for (let index = 0; products.length < limit && lists.some((list) => index < list.length); index += 1) {
      for (const list of lists) {
        const product = list[index];
        if (!product || seen.has(product.href)) continue;
        seen.add(product.href);
        products.push(product);
        if (products.length >= limit) break;
      }
    }
    if (!products.length) return page;
    return {
      ...page,
      featuredHeading: source.heading || page.featuredHeading,
      featuredProducts: products,
    };
  } catch {
    return page;
  }
}

export async function getSeoLandingPage(path) {
  const curatedPage = getTshirtSeoPage(path) || getCatalogSeoPage(path) || getKeywordSolutionPage(path);
  if (curatedPage) return withSourcedProducts(curatedPage);
  const response = await fetch(
      `${BACKEND}/api/seo-pages/resolve?path=${encodeURIComponent(path)}`,
      { next: { revalidate: 3600, tags: ["seo-pages", `seo-page:${path}`] }, signal: AbortSignal.timeout(10000) }
    );
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`SEO page API returned ${response.status} for ${path}`);
  return response.json();
}

export function seoLandingMetadata(page) {
  const canonical = page.canonicalUrl || `${SITE_URL}${page.path}`;
  const title = brandedTitle(page.seoTitle || page.h1 || page.name);
  const description = page.metaDescription || page.intro;
  const image = page.ogImage || `${SITE_URL}/assets/printkeeLogo.webp`;

  return {
    title: { absolute: title },
    description,
    keywords: [page.primaryKeyword, ...(page.secondaryKeywords || [])].filter(Boolean),
    robots: { index: page.robots?.index === true, follow: page.robots?.follow !== false },
    alternates: { canonical },
    openGraph: {
      title: page.ogTitle || title,
      description: page.ogDescription || description,
      url: canonical,
      type: "website",
      images: [{ url: image, alt: page.h1 || page.name }],
    },
    twitter: {
      card: "summary_large_image",
      title: page.ogTitle || title,
      description: page.ogDescription || description,
      images: [image],
    },
  };
}
