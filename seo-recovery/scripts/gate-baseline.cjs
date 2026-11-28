const path = require("node:path");
const { ROOT, loadCatalog, productPath, textOnly, words } = require("./lib-catalog.cjs");
const { evaluateProductSeo } = require(path.join(ROOT, "backend-next/services/productSeoQuality"));
const cat = loadCatalog();
const counts = {}; let eligible = 0, active = 0;
const statusCounts = {};
for (const p of cat.products) {
  const k = `${p.isActive}/${p.status}/${p.deletedAt ? "deleted" : "live"}`; statusCounts[k] = (statusCounts[k] || 0) + 1;
  if (p.isActive === true && p.status === "published" && !p.deletedAt) active++;
  const r = evaluateProductSeo(p);
  if (r.eligible) eligible++;
  for (const i of r.issues) counts[i] = (counts[i] || 0) + 1;
}
console.log({ total: cat.products.length, active, eligible, statusCounts });
console.log(counts);
console.log("categories", cat.categories.map((c) => `${c.slug}${c.isActive === false ? "(inactive)" : ""}`).join(", "));
console.log("subcategories", cat.subcategories.map((s) => `${s.categoryDoc?.slug}/${s.slug}${s.isActive === false ? "(inactive)" : ""}`).join("\n"));
console.log("blogs", cat.blogs.map((b) => `${b._id} ${b.status} ${b.title}`).join("\n"));
console.log("brands", cat.brands.map((b) => `${b.slug}${b.isActive === false ? "(inactive)" : ""}`).join(", "));
