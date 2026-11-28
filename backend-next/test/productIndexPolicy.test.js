const test = require("node:test");
const assert = require("node:assert/strict");
const { evaluateProductIndexability } = require("../services/productIndexPolicy");

const cat = { _id: "c1", slug: "drink-ware", isActive: true };
const sub = { _id: "s1", slug: "coffee-mug", category: "c1", isActive: true };
const base = () => ({
  _id: "p1", name: "Steel Coffee Mug", slug: "steel-coffee-mug", isActive: true, status: "published", deletedAt: null,
  category: cat, subcategory: sub, images: [{ url: "/assets/a.webp", altText: "Steel mug" }],
  description: { short: "Steel mug.", long: "<p>Stainless steel mug with a handle for office desks.</p>" },
  attributes: { material: "Stainless Steel", color: ["Black"] }, seo: {},
});

test("a short but genuine product page is indexable; word count is advisory", () => {
  const r = evaluateProductIndexability(base());
  assert.equal(r.eligible, true, r.issues.join());
  assert.ok(r.warnings.some((w) => /short/.test(w)));
  assert.equal(r.expectedCanonical, "https://printkee.com/drink-ware/coffee-mug/steel-coffee-mug");
});

for (const [label, mutate, pattern] of [
  ["inactive", (p) => { p.isActive = false; }, /not active/],
  ["draft", (p) => { p.status = "draft"; }, /not published/],
  ["deleted", (p) => { p.deletedAt = new Date(); }, /deleted/],
  ["explicit noindex", (p) => { p.seo.indexable = false; }, /explicitly/],
  ["inactive category", (p) => { p.category = { ...cat, isActive: false }; }, /category/],
  ["wrong subcategory parent", (p) => { p.subcategory = { ...sub, category: "other" }; }, /does not belong/],
  ["no image", (p) => { p.images = []; }, /image/],
  ["empty description", (p) => { p.description = { short: "", long: "" }; }, /description/],
  ["placeholder description", (p) => { p.description.long = "Coming soon"; }, /placeholder/],
  ["description equals name", (p) => { p.description.long = "Steel Coffee Mug"; }, /placeholder/],
]) {
  test(`hard exclusion: ${label}`, () => {
    const p = base(); mutate(p);
    const r = evaluateProductIndexability(p);
    assert.equal(r.eligible, false);
    assert.ok(r.issues.some((i) => pattern.test(i)), r.issues.join());
  });
}

test("a stored canonical to another URL consolidates instead of noindexing", () => {
  const p = base(); p.canonicalUrl = "https://printkee.com/drink-ware/coffee-mug/other-mug";
  const r = evaluateProductIndexability(p);
  assert.equal(r.eligible, false);
  assert.equal(r.consolidatedTo, "https://printkee.com/drink-ware/coffee-mug/other-mug");
  assert.equal(r.expectedCanonical, r.consolidatedTo);
});

test("trailing spaces in a DB slug still produce the public canonical", () => {
  const p = base(); p.slug = "steel-coffee-mug ";
  assert.equal(evaluateProductIndexability(p).expectedCanonical, "https://printkee.com/drink-ware/coffee-mug/steel-coffee-mug");
});
