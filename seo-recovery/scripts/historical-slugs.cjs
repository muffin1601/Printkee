// Matches historical seed-file product slugs to current DB products by SKU (verifiable identity).
const fs = require("node:fs"); const path = require("node:path");
const { ROOT, loadCatalog, productPath } = require("./lib-catalog.cjs");
const cat = loadCatalog();
const bySku = new Map(cat.products.map((p) => [String(p.sku || "").trim().toUpperCase(), p]));
const bySlug = new Map(cat.products.map((p) => [p.slug.trim(), p]));
const out = [];
function walk(d) { for (const f of fs.readdirSync(d)) { const full = path.join(d, f); if (fs.statSync(full).isDirectory()) walk(full); else if (f.endsWith(".js")) scan(full); } }
function scan(file) {
  const src = fs.readFileSync(file, "utf8");
  // pair each slug: "..." with the nearest following sku: "..."
  const re = /slug\s*:\s*["'`]([^"'`]+)["'`]/g; let m;
  while ((m = re.exec(src))) {
    const window = src.slice(m.index, m.index + 4000);
    const sku = (window.match(/sku\s*:\s*["'`]([^"'`]+)["'`]/) || [])[1] || "";
    const name = (src.slice(Math.max(0, m.index - 300), m.index).match(/name\s*:\s*["'`]([^"'`]+)["'`][^]*$/) || [])[1] || "";
    const cur = bySlug.get(m[1].trim()) ? "SAME_SLUG" : (bySku.get(sku.trim().toUpperCase()) ? "SKU_MATCH" : "NO_MATCH");
    const target = bySlug.get(m[1].trim()) || bySku.get(sku.trim().toUpperCase());
    out.push({ file: path.relative(ROOT, file), oldSlug: m[1], sku, name, status: cur, currentPath: target ? productPath(target) : "" });
  }
}
walk(path.join(ROOT, "backend-next/data/products"));
fs.writeFileSync(path.join(ROOT, "seo-recovery/data/historical-slug-map.json"), JSON.stringify(out, null, 1));
const c = {}; for (const o of out) c[o.status] = (c[o.status] || 0) + 1; console.log(out.length, c);
for (const o of out.filter((o) => o.status !== "SAME_SLUG")) console.log(o.status, o.oldSlug, "|", o.sku, "|", o.name, "=>", o.currentPath);
