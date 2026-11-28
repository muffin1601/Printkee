// Product indexability policy (SEO recovery, 2026-11-28).
//
// Single source of truth for whether a public product URL is indexable. It is used by
// both product-fetch (robots meta + canonical) and sitemap-data (sitemap membership),
// so the two can never disagree.
//
// Hard exclusions are limited to conditions that make a page genuinely unsuitable for
// indexing: it is not public, its taxonomy is broken, the catalog owner explicitly
// opted it out, it canonicalizes elsewhere, or it has no real product content (no image
// or no visible description). Word counts, meta-description length and the number of
// specifications are reported as advisory warnings only: Google has no minimum word
// count, and the previous thresholds noindexed 216 of 234 live products, including 98
// pages that had earned search impressions (see seo-recovery/SEO-RECOVERY-AUDIT.md).
const { textOnly } = require("./productSeoQuality");
const { expectedCanonical } = require("./productSeoQualityCandidate");

const normalize = (value) => textOnly(value).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const PLACEHOLDER = /^(coming soon|tbd|to be updated|description pending|product description|lorem ipsum.*|na|n a|null|undefined)$/;
const TAX_KEY = /^(hsn code|gst rate|gst|tax)$/i;

function usefulFactCount(product) {
  const a = product.attributes || {};
  let count = 0;
  for (const key of ["material", "dimensions", "weight", "gsm", "capacity", "packaging", "customization", "careInstructions"]) {
    if (normalize(a[key])) count++;
  }
  for (const key of ["size", "color", "printingMethods", "brandingAreas"]) {
    if ((a[key] || []).some((value) => normalize(value))) count++;
  }
  count += (product.specifications || []).filter((s) => !TAX_KEY.test(String(s?.key || "").trim()) && normalize(s?.value)).length;
  return count;
}

function evaluateProductIndexability(productInput = {}) {
  const p = typeof productInput.toObject === "function" ? productInput.toObject() : productInput;
  const issues = [];
  const warnings = [];
  const canonical = expectedCanonical(p);
  const longText = textOnly(p.description?.long);
  const combined = textOnly(`${p.description?.short || ""} ${p.description?.long || ""}`);
  const longWords = longText.split(/\s+/).filter(Boolean).length;
  const combinedWords = combined.split(/\s+/).filter(Boolean).length;
  const primary = p.images?.[0];

  // Public availability
  if (p.isActive !== true) issues.push("Product is not active");
  if (p.status !== "published") issues.push("Product is not published");
  if (p.deletedAt) issues.push("Product is deleted or archived");
  if (!normalize(p.name) || !normalize(p.slug)) issues.push("Product name and slug are required");

  // Taxonomy must resolve to the public URL
  if (!p.category?.slug || p.category.isActive === false) issues.push("Active category is required");
  if (!p.subcategory?.slug || p.subcategory.isActive === false) issues.push("Active subcategory is required");
  if (p.category?._id && p.subcategory?.category && String(p.category._id) !== String(p.subcategory.category)) {
    issues.push("Subcategory does not belong to product category");
  }

  // Explicit owner decisions
  if (p.seo?.indexable === false) issues.push("Product is explicitly marked noindex by the catalog owner");
  const storedCanonical = String(p.canonicalUrl || "").trim();
  if (storedCanonical && canonical && storedCanonical !== canonical) {
    issues.push("Stored canonical points to a different URL (page is consolidated, not self-canonical)");
  }

  // Minimum real content: a product image and a visible, non-placeholder description
  if (!primary?.url) issues.push("Primary product image is missing");
  if (!longText || PLACEHOLDER.test(normalize(longText)) || normalize(longText) === normalize(p.name)) {
    issues.push("Visible product description is missing or a placeholder");
  }

  // Advisory only — never block indexing
  if (combinedWords < 80) warnings.push(`Description is short (${combinedWords} words); add verified product details`);
  if (!normalize(p.seo?.metaTitle)) warnings.push("SEO title is missing (product name is used)");
  if (String(textOnly(p.seo?.metaDescription)).length < 70) warnings.push("Meta description is brief");
  if (!normalize(primary?.altText)) warnings.push("Primary image alt text is missing (product name is used)");
  if (usefulFactCount(p) < 2) warnings.push("Few verified buyer-facing specifications are recorded");

  // A consolidated variant keeps "index, follow" plus a canonical to its preferred URL
  // (Google advises against combining noindex with rel=canonical). It stays out of the
  // sitemap because it is not self-canonical.
  const consolidatedTo = issues.length === 1 && issues[0].startsWith("Stored canonical") ? storedCanonical : "";

  return {
    eligible: issues.length === 0,
    policy: "index-policy-2026-11-28",
    issues,
    warnings,
    consolidatedTo,
    expectedCanonical: consolidatedTo || canonical,
    wordCount: combinedWords,
    visibleDescriptionWords: longWords,
    usefulFactCount: usefulFactCount(p),
  };
}

module.exports = { evaluateProductIndexability, usefulFactCount };
