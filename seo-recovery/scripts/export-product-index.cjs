// Product index for reports: public URL -> id, SKU, legacy gate verdict, new policy verdict.
const fs = require("node:fs"); const path = require("node:path");
const { ROOT, loadCatalog, productPath, words } = require("./lib-catalog.cjs");
const { evaluateProductSeo } = require(path.join(ROOT, "backend-next/services/productSeoQuality"));
const { evaluateProductIndexability } = require(path.join(ROOT, "backend-next/services/productIndexPolicy"));
const cat = loadCatalog();
const out = cat.products.map((p) => {
  const legacy = evaluateProductSeo(p); const now = evaluateProductIndexability(p);
  return { url: "https://printkee.com" + productPath(p), id: String(p._id), sku: p.sku, name: p.name, slug: p.slug.trim(),
    category: p.category?.slug, subcategory: p.subcategory?.slug, updatedAt: p.updatedAt,
    legacyEligible: legacy.eligible, legacyIssues: legacy.issues, policyEligible: now.eligible, policyIssues: now.issues,
    policyWarnings: now.warnings, longWords: words(p.description?.long) };
});
fs.writeFileSync(path.join(ROOT, "seo-recovery/data/product-index.json"), JSON.stringify(out, null, 1));
console.log(out.length, "legacy eligible", out.filter((x) => x.legacyEligible).length, "policy eligible", out.filter((x) => x.policyEligible).length);
