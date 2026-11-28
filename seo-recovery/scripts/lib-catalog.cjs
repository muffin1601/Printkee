// Shared loader: reads a MongoDB EJSON NDJSON backup (read-only) and joins products to taxonomy.
const fs = require("node:fs");
const path = require("node:path");
const ROOT = path.resolve(__dirname, "../..");
const { EJSON } = require(path.join(ROOT, "backend-next/node_modules/bson"));

const DEFAULT_BACKUP = path.join(ROOT, ".local-backups/printkee-prod-2026-11-28-pre-recovery");

function readCollection(dir, name) {
  const file = path.join(dir, `${name}.ndjson`);
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").split("\n").filter(Boolean)
    .map((line) => EJSON.parse(line, { relaxed: true }));
}

function loadCatalog(dir = process.env.CATALOG_BACKUP || DEFAULT_BACKUP) {
  const categories = readCollection(dir, "categories");
  const subcategories = readCollection(dir, "subcategories");
  const products = readCollection(dir, "products");
  const blogs = readCollection(dir, "blogs");
  const brands = readCollection(dir, "brands");
  const seopages = readCollection(dir, "seopages");
  const catById = new Map(categories.map((c) => [String(c._id), c]));
  const subById = new Map(subcategories.map((s) => [String(s._id), s]));
  for (const p of products) {
    p.category = catById.get(String(p.category)) || null;
    p.subcategory = subById.get(String(p.subcategory)) || null;
  }
  for (const s of subcategories) s.categoryDoc = catById.get(String(s.category)) || null;
  return { dir, categories, subcategories, products, blogs, brands, seopages, catById, subById };
}

const PUBLIC_SUB = { "steel mug": "steel-mug" };
const PUBLIC_PROD = { "double wall insulated mug": "double-wall-insulated-mug" };
function productPath(p) {
  if (!p.category?.slug || !p.subcategory?.slug || !p.slug) return "";
  const sub = PUBLIC_SUB[p.subcategory.slug.trim()] || p.subcategory.slug.trim();
  const slug = PUBLIC_PROD[p.slug.trim()] || p.slug.trim();
  return `/${p.category.slug}/${sub}/${encodeURIComponent(slug)}`;
}
const textOnly = (v = "") => String(v).replace(/<[^>]+>/g, " ").replace(/&[a-z0-9#]+;/gi, " ").replace(/\s+/g, " ").trim();
const words = (v) => textOnly(v).split(/\s+/).filter(Boolean).length;

module.exports = { ROOT, loadCatalog, readCollection, productPath, textOnly, words, PUBLIC_SUB, PUBLIC_PROD };
