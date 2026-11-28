// Builds the deduplicated list of absolute URLs to crawl (GSC exports + live sitemap + DB products/taxonomy).
const fs = require("node:fs"); const path = require("node:path");
const { ROOT, loadCatalog, productPath } = require("./lib-catalog.cjs");
const out = new Set();
const csv = fs.readFileSync(path.join(ROOT, "seo-recovery/data/gsc-non-indexed-2026-11-28.csv"), "utf8");
// minimal CSV parse (quoted fields may contain newlines)
const rows = []; let row = [], f = "", q = false;
for (let i = 0; i < csv.length; i++) { const c = csv[i];
  if (q) { if (c === '"' && csv[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
  else if (c === '"') q = true; else if (c === ",") { row.push(f); f = ""; } else if (c === "\n") { row.push(f.replace(/\r$/, "")); rows.push(row); row = []; f = ""; } else f += c; }
for (const r of rows.slice(1)) if (r[2]) out.add(r[2].replace(/\n/g, "%0A"));
for (const file of fs.readdirSync(path.join(ROOT, "seo-recovery/data/live-before")).filter((n) => n.endsWith(".xml")))
  for (const m of fs.readFileSync(path.join(ROOT, "seo-recovery/data/live-before", file), "utf8").matchAll(/<loc>(.*?)<\/loc>/g)) out.add(m[1]);
const cat = loadCatalog();
for (const p of cat.products) { const u = productPath(p); if (u) out.add(`https://printkee.com${u}`); }
for (const c of cat.categories) out.add(`https://printkee.com/${c.slug}`);
for (const s of cat.subcategories) if (s.categoryDoc) out.add(`https://printkee.com/${s.categoryDoc.slug}/${s.slug === "steel mug" ? "steel-mug" : s.slug}`);
for (const b of cat.blogs) out.add(`https://printkee.com/blog/${b._id}`);
for (const b of cat.brands) out.add(`https://printkee.com/brands/${b.slug}`);
fs.writeFileSync(process.argv[2], [...out].join("\n") + "\n");
console.log(out.size);
