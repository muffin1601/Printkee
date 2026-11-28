const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { proposeProductSeo, stripGenerated, MARK_START } = require("../scripts/lib/seoRecoveryContent");

const sub = { _id: "s1", slug: "caps", name: "Custom Cap Manufacturer in Delhi NCR", category: "c1" };
const product = (over = {}) => ({
  _id: "p1", name: "Custom cap", slug: "classic-white-baseball-cap", sku: "CAP-WHITE", isActive: true, status: "published",
  category: { _id: "c1", slug: "apparel-and-accessories" }, subcategory: sub,
  description: { short: "Cap.", long: "<p>Owner written copy about the cap.</p>" },
  attributes: { material: "100% Cotton", color: ["White"], size: ["Free Size"] },
  images: [{ url: "/assets/a.webp", altText: "Custom cap" }], subImages: [{ url: "/assets/b.webp", altText: "View 1" }],
  seo: { metaTitle: "Custom cap", metaDescription: "short" }, ...over,
});

test("owner copy is preserved and generated copy is appended inside markers", () => {
  const r = proposeProductSeo(product(), { seedName: "Classic White Baseball Cap" });
  const long = r.after["description.long"];
  assert.ok(long.startsWith("<p>Owner written copy about the cap.</p>"));
  assert.ok(long.includes(MARK_START));
  assert.equal(r.after.name, "Classic White Baseball Cap");
  assert.match(long, /100% Cotton/);
  assert.doesNotMatch(long, /Delhi NCR/, "keyword-stuffed subcategory name must not leak into copy");
});

test("re-running on an applied product changes nothing (idempotent)", () => {
  const first = proposeProductSeo(product(), { seedName: "Classic White Baseball Cap" });
  const applied = product({ name: first.after.name, description: { short: "Cap.", long: first.after["description.long"] },
    seo: { metaTitle: first.after["seo.metaTitle"], metaDescription: first.after["seo.metaDescription"] },
    images: first.after.images, subImages: first.after.subImages });
  const second = proposeProductSeo(applied, { seedName: "Classic White Baseball Cap" });
  assert.deepEqual(Object.keys(second.after).filter((k) => k !== "description.short"), []);
  assert.equal(stripGenerated(first.after["description.long"]), "<p>Owner written copy about the cap.</p>");
});

test("generic 'View n' alt text is replaced; descriptive alt text is kept", () => {
  const r = proposeProductSeo(product({ images: [{ url: "/a", altText: "White cotton cap front" }] }), {});
  assert.equal(r.after.images, undefined);
  assert.match(r.after.subImages[0].altText, /view 1/);
});

test("no fabricated commercial claims in any generated product copy (full plan scan)", () => {
  const planFile = path.join(__dirname, "../../seo-recovery/data/content-plan/plan.json");
  if (!fs.existsSync(planFile)) return; // plan not generated in this checkout
  const forbidden = /\b(moq|minimum order|\d+\s*(?:working\s*)?days?|delivery in|₹|rs\.?\s*\d|inr|price[ds]? from|certified|iso\s*\d|bpa|warranty|guarantee[ds]?|rated \d|reviews?|\d(?:\.\d)? stars?|star rating|best[- ]selling|cheapest|lowest price|free shipping)\b/i;
  const { items } = JSON.parse(fs.readFileSync(planFile, "utf8"));
  for (const it of items) {
    const long = it.after["description.long"] || "";
    const generated = long.slice(long.indexOf(MARK_START));
    for (const text of [generated, it.after["seo.metaTitle"], it.after["seo.metaDescription"]]) {
      assert.doesNotMatch(String(text || ""), forbidden, `${it.slug}: ${String(text).match(forbidden)?.[0]}`);
    }
  }
});

test("hold resolution: suppressed facts never appear in generated title, meta, alt text or copy", () => {
  const p = product({ attributes: { material: "Wool Blend", color: ["Navy Blue"], size: ["M", "L"] } });
  const r = proposeProductSeo(p, { seedName: "Classic Bucket Hat", suppress: ["colours", "material", "sizes"] });
  const generated = [r.after["seo.metaTitle"], r.after["seo.metaDescription"], r.after["description.long"].slice(r.after["description.long"].indexOf(MARK_START)),
    ...(r.after.subImages || []).map((x) => x.altText), ...(r.after.images || []).map((x) => x.altText)].join(" ");
  assert.doesNotMatch(generated, /Navy|Wool/i);
  assert.doesNotMatch(generated, /Available sizes/);
  assert.equal(r.after.name, "Classic Bucket Hat");
});

test("hold resolution: nameOverride wins over the seed name; unknown suppress keys are rejected", () => {
  const r = proposeProductSeo(product(), { seedName: "Wrong Seed Name", nameOverride: "Reversible Bucket Hat" });
  assert.equal(r.after.name, "Reversible Bucket Hat");
  assert.throws(() => proposeProductSeo(product(), { suppress: ["price"] }), /Unknown suppress/);
});

test("no hold resolution options = identical output to the approved plan generator", () => {
  assert.deepEqual(proposeProductSeo(product(), { seedName: "Classic White Baseball Cap" }),
    proposeProductSeo(product(), { seedName: "Classic White Baseball Cap", suppress: [], nameOverride: "" }));
});
