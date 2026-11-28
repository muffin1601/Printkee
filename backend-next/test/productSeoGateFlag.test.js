const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const catalog = require("../../seo/05-technical-audits/GSC_PRODUCT_GATE_CATALOG_SNAPSHOT_2026-11-13.json").rows;
const { createProductSeoGate, evaluatePublicProductSeo, loadReviewLedger } = require("../services/productSeoGate");
const { evaluateProductSeo } = require("../services/productSeoQuality");
const { evaluateProductIndexability } = require("../services/productIndexPolicy");

test("default policy is the 2026-11-28 index policy; PRODUCT_SEO_POLICY=legacy restores the old gate", () => {
  const old = process.env.PRODUCT_SEO_GATE_V2_ENABLED;
  const oldPolicy = process.env.PRODUCT_SEO_POLICY;
  try {
    delete process.env.PRODUCT_SEO_GATE_V2_ENABLED;
    delete process.env.PRODUCT_SEO_POLICY;
    for (const product of catalog) {
      assert.equal(evaluatePublicProductSeo(product).eligible, evaluateProductIndexability(product).eligible, product.slug);
    }
    assert.equal(createProductSeoGate()(catalog[0]).eligible, evaluateProductIndexability(catalog[0]).eligible);
    process.env.PRODUCT_SEO_POLICY = "legacy";
    for (const product of catalog) {
      assert.equal(evaluatePublicProductSeo(product).eligible, evaluateProductSeo(product).eligible, product.slug);
    }
  } finally {
    if (old === undefined) delete process.env.PRODUCT_SEO_GATE_V2_ENABLED;
    else process.env.PRODUCT_SEO_GATE_V2_ENABLED = old;
    if (oldPolicy === undefined) delete process.env.PRODUCT_SEO_POLICY;
    else process.env.PRODUCT_SEO_POLICY = oldPolicy;
  }
});

test("enabled flag requires a complete ledger and rejects simulation approvals", () => {
  const oldFlag = process.env.PRODUCT_SEO_GATE_V2_ENABLED;
  const oldPath = process.env.PRODUCT_SEO_GATE_V2_LEDGER_PATH;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "product-seo-ledger-"));
  try {
    process.env.PRODUCT_SEO_GATE_V2_ENABLED = "true";
    delete process.env.PRODUCT_SEO_GATE_V2_LEDGER_PATH;
    assert.throws(() => evaluatePublicProductSeo(catalog[0]), /LEDGER_PATH/);
    const filename = path.join(dir, "ledger.json");
    fs.writeFileSync(filename, JSON.stringify({ version: 1 }));
    process.env.PRODUCT_SEO_GATE_V2_LEDGER_PATH = filename;
    assert.throws(() => loadReviewLedger(), /incomplete/);
    fs.writeFileSync(filename, JSON.stringify({ version: 1, approvals: { x: { reviewer: "SIMULATION ONLY" } },
      confirmedHolds: {}, holds: {}, suspectedHolds: {}, variantGroups: {},
      canonicalDecisions: {}, duplicatePeers: {}, legacyIndexedIds: [] }));
    assert.throws(() => loadReviewLedger(), /simulated/);
  } finally {
    if (oldFlag === undefined) delete process.env.PRODUCT_SEO_GATE_V2_ENABLED;
    else process.env.PRODUCT_SEO_GATE_V2_ENABLED = oldFlag;
    if (oldPath === undefined) delete process.env.PRODUCT_SEO_GATE_V2_LEDGER_PATH;
    else process.env.PRODUCT_SEO_GATE_V2_LEDGER_PATH = oldPath;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
