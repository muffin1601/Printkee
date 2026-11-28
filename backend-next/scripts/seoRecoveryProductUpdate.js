#!/usr/bin/env node
// SEO recovery product content tool (2026-11-28) — non-destructive, idempotent, reversible.
//
//   PLAN (dry run, never writes):
//     node scripts/seoRecoveryProductUpdate.js plan --out <dir> [--from-backup <ndjson-dir> | --uri <mongo-uri>]
//       -> <dir>/plan.json, <dir>/product-seo-before-after.csv, prints the plan SHA-256
//
//   APPLY to STAGING (local MongoDB only: 127.0.0.1 / localhost):
//     node scripts/seoRecoveryProductUpdate.js apply --plan <dir>/plan.json --target staging \
//          --uri mongodb://127.0.0.1:27028/<db> --backup <new-dir>
//
//   APPLY to PRODUCTION (requires explicit owner approval of this exact plan):
//     SEO_RECOVERY_PRODUCTION_APPROVED=yes node scripts/seoRecoveryProductUpdate.js apply \
//          --plan <dir>/plan.json --target production --approve <plan-sha256> --backup <new-dir>
//
//   ROLLBACK (restores "before" values only where the field still holds the applied value):
//     node scripts/seoRecoveryProductUpdate.js rollback --log <backup-dir>/apply-log.json --target staging|production [--uri ...]
//
// Options for apply: --include-holds (default: held products are skipped)
//                    --exclude-fields name,images (comma list of fields to leave untouched)
// Only these fields can ever be written: name, seo.metaTitle, seo.metaDescription,
// description.long, description.short, images[].altText, subImages[].altText, updatedAt.
// IDs, slugs, SKUs, prices, stock, taxonomy and every other field are never modified.
require("dotenv").config({ path: require("node:path").join(__dirname, "../.env") });
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { EJSON } = require("bson");
const { MongoClient, ObjectId } = require("mongodb");
const { proposeProductSeo } = require("./lib/seoRecoveryContent");
const { evaluateProductIndexability } = require("../services/productIndexPolicy");

const ROOT = path.resolve(__dirname, "../..");
const WRITABLE = ["name", "seo.metaTitle", "seo.metaDescription", "description.long", "description.short", "images", "subImages"];

const args = process.argv.slice(2);
const mode = args[0];
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i === -1 ? fallback : args[i + 1]; };
const flag = (name) => args.includes(`--${name}`);
const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
const get = (obj, dotted) => dotted.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
const canon = (v) => JSON.stringify(v === undefined ? null : v, (k, x) => (x && x.$oid ? x.$oid : x));
const redact = (s) => String(s).replace(/mongodb(?:\+srv)?:\/\/[^@\s]+@/g, "mongodb://[redacted]@");

// ---------- holds (manual review before any content write) ----------
function loadHolds() {
  const holds = new Map();
  const csvFile = path.join(ROOT, "seo/05-technical-audits/GSC_PRODUCT_HELD_CONTENT_REVIEW_88_2026-11-14.csv");
  if (!fs.existsSync(csvFile)) throw new Error("Required held-product review CSV is missing; refusing to generate a reduced-hold plan");
  if (fs.existsSync(csvFile)) {
    const text = fs.readFileSync(csvFile, "utf8");
    const rows = parseCsv(text); const head = rows.shift();
    const idI = head.indexOf("product_id"), whyI = head.indexOf("existing_hold");
    for (const r of rows) if (r[idI]) holds.set(r[idI], `Prior review hold: ${r[whyI]}`);
  }
  // Confirmed record contradictions documented in services/productSeoContent.js and the 2026-11-13 gate review
  const bySlug = {
    "personalized-polo-t-shirts": "Visible copy says white; colour field says blue",
    "stainless-steel-double-wall-coffee-mug": "Copy says ~460 ml; size field says 660 ml",
    "kitchen-apron": "Copy says cotton; material field says polyester-cotton blend",
    "classic-steel-coffee-mug": "Name/material say stainless steel; older copy says ceramic",
    "matte-black-corporate-mug": "Name describes a suction mug; slug/older SEO copy describe a matte black mug",
  };
  return { holds, bySlug };
}
function parseCsv(text) {
  const rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
    else if (c === '"') q = true; else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n") { row.push(f.replace(/\r$/, "")); rows.push(row); row = []; f = ""; } else f += c; }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}

// ---------- hold resolutions (evidence review, 2026-11-28) ----------
// File: JSON array or {id: {...}} of { id, decision: release_as_planned|release_neutral|manual,
// suppress: [colours|material|sizes|specs|siblingColours], nameOverride }
function loadHoldResolutions(file) {
  const out = new Map();
  if (!file) return out;
  const raw = JSON.parse(fs.readFileSync(path.resolve(file), "utf8"));
  for (const r of Array.isArray(raw) ? raw : Object.entries(raw).map(([id, v]) => ({ id, ...v }))) {
    if (!r.id || !/^(release_as_planned|release_neutral|manual)$/.test(r.decision)) throw new Error(`Invalid hold resolution: ${JSON.stringify(r).slice(0, 200)}`);
    out.set(String(r.id), r);
  }
  return out;
}

// ---------- seed names (original descriptive names, matched by SKU) ----------
function loadSeedNames() {
  const out = new Map(); // SKU(upper) -> name
  const walk = (d) => { for (const f of fs.readdirSync(d)) { const full = path.join(d, f);
    if (fs.statSync(full).isDirectory()) walk(full);
    else if (f.endsWith(".js")) {
      const src = fs.readFileSync(full, "utf8");
      for (const m of src.matchAll(/name\s*:\s*["'`]([^"'`]+)["'`]\s*,\s*\n?\s*slug\s*:\s*["'`][^"'`]+["'`][\s\S]{0,4000}?sku\s*:\s*["'`]([^"'`]+)["'`]/g)) {
        const sku = m[2].trim().toUpperCase(); if (!out.has(sku)) out.set(sku, m[1].trim());
      }
    } } };
  walk(path.join(__dirname, "../data/products"));
  return out;
}

// ---------- data loading ----------
async function loadFromDb(uri) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 15000 });
  await client.connect();
  const db = client.db();
  const [products, categories, subcategories] = await Promise.all([
    db.collection("products").find({}).toArray(), db.collection("categories").find({}).toArray(), db.collection("subcategories").find({}).toArray()]);
  await client.close();
  return { products, categories, subcategories };
}
function loadFromBackup(dir) {
  const read = (n) => fs.readFileSync(path.join(dir, `${n}.ndjson`), "utf8").split("\n").filter(Boolean).map((l) => EJSON.parse(l, { relaxed: false }));
  return { products: read("products"), categories: read("categories"), subcategories: read("subcategories") };
}
function join({ products, categories, subcategories }) {
  const c = new Map(categories.map((x) => [String(x._id), x])); const s = new Map(subcategories.map((x) => [String(x._id), x]));
  return products.map((p) => ({ ...p, category: c.get(String(p.category)) || null, subcategory: s.get(String(p.subcategory)) || null,
    _categoryId: p.category, _subcategoryId: p.subcategory }));
}

// ---------- PLAN ----------
async function plan() {
  const out = opt("out"); if (!out) throw new Error("--out <dir> is required");
  const source = opt("from-backup") ? loadFromBackup(path.resolve(opt("from-backup"))) : await loadFromDb(opt("uri") || process.env.MONGO_URI);
  const products = join(source);
  const seedNames = loadSeedNames();
  const { holds, bySlug } = loadHolds();
  const resolutions = loadHoldResolutions(opt("hold-resolutions"));
  const releasedOnly = flag("released-holds-only");
  if (releasedOnly && !resolutions.size) throw new Error("--released-holds-only requires --hold-resolutions <file>");
  const live = products.filter((p) => p.isActive === true && p.status === "published" && !p.deletedAt);
  const items = [];
  for (const p of live) {
    const siblings = live.filter((x) => String(x._subcategoryId) === String(p._subcategoryId));
    const seedName = seedNames.get(String(p.sku || "").trim().toUpperCase()) || "";
    const id = String(p._id);
    let hold = holds.get(id) || bySlug[String(p.slug).trim()] || "";
    const resolution = hold ? resolutions.get(id) : undefined;
    const released = resolution && /^release_(as_planned|neutral)$/.test(resolution.decision);
    const proposal = proposeProductSeo(p, released
      ? { siblings, seedName, suppress: resolution.suppress || [], nameOverride: resolution.nameOverride || "" }
      : { siblings, seedName });
    const before = Object.fromEntries(Object.keys(proposal.after).map((k) => [k, get(p, k) ?? null]));
    const item = { id, slug: String(p.slug).trim(), sku: p.sku, category: p.category?.slug, subcategory: p.subcategory?.slug,
      hold: released ? "" : hold, sourceUpdatedAt: p.updatedAt, before, after: proposal.after, reasons: proposal.reasons, warnings: proposal.warnings };
    if (released) item.holdResolution = { previousHold: hold, decision: resolution.decision, suppress: resolution.suppress || [], nameOverride: resolution.nameOverride || null };
    items.push(item);
  }
  // Title / meta uniqueness across the whole catalogue (after the plan)
  const finalTitle = (it) => it.after["seo.metaTitle"] ?? live.find((p) => String(p._id) === it.id).seo?.metaTitle;
  const finalMeta = (it) => it.after["seo.metaDescription"] ?? live.find((p) => String(p._id) === it.id).seo?.metaDescription;
  for (const [fn, label] of [[finalTitle, "title"], [finalMeta, "meta description"]]) {
    const seen = new Map();
    for (const it of items) { const k = String(fn(it) || "").toLowerCase(); if (!k) continue; (seen.get(k) || seen.set(k, []).get(k)).push(it); }
    for (const group of seen.values()) if (group.length > 1) {
      group.forEach((it, i) => {
        if (label === "title" && i > 0) { it.after["seo.metaTitle"] = `${fn(it)} (${it.sku})`.slice(0, 70); it.before["seo.metaTitle"] ??= null; }
        it.warnings.push(`Duplicate ${label} shared with ${group.length - 1} other product(s)`);
      });
    }
  }
  let planItems = items;
  if (releasedOnly) {
    // Supplementary plan: only previously-held products released by the evidence review.
    // Their titles must stay unique against the titles every other product will carry.
    planItems = items.filter((it) => it.holdResolution);
    const released = new Set(planItems.map((it) => it.id));
    const others = new Set(items.filter((it) => !released.has(it.id)).map((it) => String(finalTitle(it) || "").toLowerCase()));
    for (const it of planItems) {
      if (others.has(String(finalTitle(it) || "").toLowerCase())) {
        if (!("seo.metaTitle" in it.before)) it.before["seo.metaTitle"] = live.find((p) => String(p._id) === it.id).seo?.metaTitle ?? null;
        it.after["seo.metaTitle"] = `${finalTitle(it)} (${it.sku})`.slice(0, 70);
      }
    }
  }
  fs.mkdirSync(out, { recursive: true });
  const planDoc = { version: 1, createdAt: new Date().toISOString(), policy: releasedOnly ? "seo-recovery-2026-11-28-released-holds" : "seo-recovery-2026-11-28", writableFields: WRITABLE, items: planItems };
  const body = JSON.stringify(planDoc, null, 1);
  fs.writeFileSync(path.join(out, "plan.json"), body);
  writeCsv(path.join(out, "product-seo-before-after.csv"), planItems, live);
  const changed = planItems.filter((i) => Object.keys(i.after).length);
  console.log(JSON.stringify({ planFile: path.join(out, "plan.json"), sha256: sha256(body), activeProducts: live.length,
    productsWithChanges: changed.length, heldProducts: planItems.filter((i) => i.hold).length,
    releasedHolds: planItems.filter((i) => i.holdResolution).length,
    fieldChanges: Object.fromEntries(WRITABLE.map((f) => [f, planItems.filter((i) => f in i.after).length])) }, null, 1));
}

function writeCsv(file, items, live) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const strip = (v) => String(v ?? "").replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const head = ["product_id", "sku", "url", "hold_status", "name_before", "name_after", "seo_title_before", "seo_title_after",
    "meta_description_before", "meta_description_after", "description_words_before", "description_words_after",
    "description_after_text", "alt_text_changes", "fields_changed", "warnings", "apply_by_default"];
  const rows = items.map((it) => {
    const p = live.find((x) => String(x._id) === it.id);
    const val = (k) => (k in it.after ? it.after[k] : get(p, k));
    const w = (v) => strip(v).split(/\s+/).filter(Boolean).length;
    const sub = it.subcategory === "steel mug" ? "steel-mug" : it.subcategory;
    return [it.id, it.sku, `https://printkee.com/${it.category}/${sub}/${it.slug === "double wall insulated mug" ? "double-wall-insulated-mug" : it.slug}`,
      it.hold ? `HOLD: ${it.hold}` : "CLEAR", p.name, val("name"), p.seo?.metaTitle, val("seo.metaTitle"),
      p.seo?.metaDescription, val("seo.metaDescription"), w(p.description?.long), w(val("description.long")),
      strip(val("description.long")),
      ["images", "subImages"].filter((k) => k in it.after).map((k) => it.after[k].map((x) => x.altText).join(" / ")).join(" | "),
      Object.keys(it.after).join(" "), it.warnings.join("; "), it.hold ? "NO (held)" : "YES"].map(q).join(",");
  });
  fs.writeFileSync(file, "﻿" + [head.join(","), ...rows].join("\n"));
}

// ---------- APPLY ----------
function resolveTarget() {
  const target = opt("target");
  if (target === "staging") {
    const uri = opt("uri"); if (!uri) throw new Error("--uri is required for staging");
    if (!/^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(uri)) throw new Error("Staging URI must point to a local MongoDB (127.0.0.1/localhost)");
    return { target, uri };
  }
  if (target === "production") {
    if (process.env.SEO_RECOVERY_PRODUCTION_APPROVED !== "yes") throw new Error("Production requires SEO_RECOVERY_PRODUCTION_APPROVED=yes (explicit owner approval)");
    if (!process.env.MONGO_URI) throw new Error("MONGO_URI is not set");
    return { target, uri: process.env.MONGO_URI };
  }
  throw new Error("--target must be staging or production");
}

async function apply() {
  const planFile = path.resolve(opt("plan") || ""); const backupDir = opt("backup");
  if (!fs.existsSync(planFile)) throw new Error("--plan <plan.json> is required");
  if (!backupDir) throw new Error("--backup <new-directory> is required (full backup is taken before any write)");
  const raw = fs.readFileSync(planFile); const digest = sha256(raw);
  const { target, uri } = resolveTarget();
  if (target === "production" && opt("approve") !== digest) throw new Error(`--approve must equal the plan SHA-256 (${digest})`);
  const planDoc = JSON.parse(raw);
  const exclude = new Set(String(opt("exclude-fields", "")).split(",").filter(Boolean));
  const includeHolds = flag("include-holds");

  // 1. Full backup (read-only) before the first write
  const mongoose = require("mongoose");
  const { backupDatabase, verifyBackup } = require("./backupMongoDatabase");
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  const manifest = await backupDatabase(mongoose.connection.db, path.resolve(backupDir));
  await mongoose.disconnect();
  verifyBackup(path.resolve(backupDir));
  console.log(JSON.stringify({ backup: path.resolve(backupDir), products: manifest.collections.find((c) => c.name === "products")?.count }));

  // 2. Guarded field updates
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 15000 }); await client.connect();
  const col = client.db().collection("products");
  const log = { planSha256: digest, target, appliedAt: new Date().toISOString(), entries: [], skipped: [] };
  const logPath = path.join(path.resolve(backupDir), "apply-log.json");
  const saveLog = () => {
    // Each complete journal line is a recoverable snapshot if the summary write
    // is interrupted. fsync the journal before allowing any database write.
    const snapshot = EJSON.stringify(log, { relaxed: false });
    const journal = fs.openSync(`${logPath}.journal.ndjson`, "a");
    try { fs.writeSync(journal, `${snapshot}\n`); fs.fsyncSync(journal); }
    finally { fs.closeSync(journal); }
    fs.writeFileSync(logPath, EJSON.stringify(log, null, 1, { relaxed: false }));
  };
  saveLog();
  for (const it of planDoc.items) {
    if (!Object.keys(it.after).length) continue;
    if (it.hold && !includeHolds) { log.skipped.push({ id: it.id, reason: "held for manual review" }); continue; }
    const doc = await col.findOne({ _id: new ObjectId(it.id) });
    if (!doc) { log.skipped.push({ id: it.id, reason: "product not found" }); continue; }
    const $set = {}; const before = {};
    for (const [field, value] of Object.entries(it.after)) {
      if (exclude.has(field) || !WRITABLE.includes(field)) continue;
      const current = get(doc, field) ?? null;
      if (canon(current) === canon(value)) continue; // already applied (idempotent)
      if (canon(current) !== canon(it.before[field])) { log.skipped.push({ id: it.id, field, reason: "changed since plan" }); continue; }
      if (field === "images" || field === "subImages") {
        // only altText may change; url/_id must match element-by-element
        const ok = Array.isArray(current) && current.length === value.length && current.every((x, i) => String(x.url) === String(value[i].url));
        if (!ok) { log.skipped.push({ id: it.id, field, reason: "image list differs from plan" }); continue; }
        current.forEach((x, i) => { $set[`${field}.${i}.altText`] = value[i].altText; before[`${field}.${i}.altText`] = x.altText ?? null; });
        continue;
      }
      $set[field] = value; before[field] = current;
    }
    if (!Object.keys($set).length) continue;
    $set.updatedAt = new Date(); before.updatedAt = doc.updatedAt ?? null;
    // Persist rollback data BEFORE the write. Match the complete observed document
    // atomically: a concurrent admin edit must never be silently overwritten.
    const entry = { id: it.id, slug: it.slug, state: "pending", before, after: $set };
    log.entries.push(entry);
    saveLog();
    const res = await col.updateOne({ _id: doc._id, $expr: { $eq: ["$$ROOT", { $literal: doc }] } }, { $set });
    Object.assign(entry, { state: res.matchedCount ? "applied" : "conflict", matched: res.matchedCount, modified: res.modifiedCount });
    if (!res.matchedCount) log.skipped.push({ id: it.id, reason: "concurrent edit; no fields written" });
    saveLog();
  }
  await client.close();
  saveLog();
  console.log(JSON.stringify({ target, updatedProducts: log.entries.length, skipped: log.skipped.length,
    log: path.join(path.resolve(backupDir), "apply-log.json") }, null, 1));
}

// ---------- ROLLBACK ----------
async function rollback() {
  const logFile = path.resolve(opt("log") || "");
  if (!fs.existsSync(logFile)) throw new Error("--log <apply-log.json> is required");
  const { target, uri } = resolveTarget();
  const log = EJSON.parse(fs.readFileSync(logFile, "utf8"), { relaxed: false });
  if (log.target !== target) throw new Error(`Log was applied to ${log.target}, not ${target}`);
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 15000 }); await client.connect();
  const col = client.db().collection("products");
  let restored = 0; const conflicts = [];
  for (const e of log.entries) {
    if (e.state === "conflict") continue;
    const doc = await col.findOne({ _id: new ObjectId(e.id) });
    if (!doc) { conflicts.push({ id: e.id, reason: "product no longer exists" }); continue; }
    const $set = {};
    for (const [field, applied] of Object.entries(e.after)) {
      if (field === "updatedAt") continue;
      if (canon(get(doc, field) ?? null) !== canon(applied)) { conflicts.push({ id: e.id, field, reason: "edited after apply — left unchanged" }); continue; }
      $set[field] = e.before[field];
    }
    if (Object.keys($set).length) {
      $set.updatedAt = new Date();
      const result = await col.updateOne({ _id: doc._id, $expr: { $eq: ["$$ROOT", { $literal: doc }] } }, { $set });
      if (result.matchedCount) restored++;
      else conflicts.push({ id: e.id, reason: "concurrent edit during rollback; left unchanged" });
    }
  }
  await client.close();
  console.log(JSON.stringify({ target, restoredProducts: restored, conflicts }, null, 1));
}

const run = { plan, apply, rollback }[mode];
if (!run) { console.error("Usage: plan | apply | rollback (see header of this file)"); process.exit(2); }
run().catch((e) => { console.error(`${e.name}: ${redact(e.message)}`); process.exitCode = 1; });
