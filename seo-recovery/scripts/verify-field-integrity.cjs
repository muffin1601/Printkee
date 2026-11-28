// Compares a backup with the live (staging) DB: only the permitted content fields may differ.
const path = require("node:path");
const { MongoClient } = require(path.join(__dirname, "../../backend-next/node_modules/mongodb"));
const { readCollection } = require("./lib-catalog.cjs");
const [backupDir, uri] = process.argv.slice(2);
const ALLOWED = new Set(["name", "seo", "description", "images", "subImages", "updatedAt"]);
(async () => {
  const before = new Map(readCollection(backupDir, "products").map((p) => [String(p._id), p]));
  const c = new MongoClient(uri); await c.connect();
  const now = await c.db().collection("products").find({}).toArray(); await c.close();
  const bad = []; let changed = 0;
  const norm = (v) => JSON.stringify(v, (k, x) => (k === "altText" ? undefined : x));
  for (const p of now) {
    const b = before.get(String(p._id)); if (!b) { bad.push(`new product ${p._id}`); continue; }
    const keys = new Set([...Object.keys(b), ...Object.keys(p)]);
    let diff = false;
    for (const k of keys) {
      if (JSON.stringify(b[k]) === JSON.stringify(p[k])) continue;
      if (!ALLOWED.has(k)) bad.push(`${p.slug}: ${k} changed`);
      diff = true;
    }
    if (norm(b.seo?.keywords) !== norm(p.seo?.keywords) || b.seo?.indexable !== p.seo?.indexable) bad.push(`${p.slug}: seo.keywords/indexable changed`);
    for (const k of ["images", "subImages"]) if (norm(b[k]) !== norm(p[k])) bad.push(`${p.slug}: ${k} url/_id changed`);
    if (diff) changed++;
  }
  console.log(JSON.stringify({ products: now.length, missing: before.size - now.length, changedProducts: changed, violations: bad }));
  process.exitCode = bad.length ? 1 : 0;
})();
