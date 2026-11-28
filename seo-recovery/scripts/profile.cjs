const { loadCatalog, productPath, textOnly, words } = require("./lib-catalog.cjs");
const cat = loadCatalog();
const fieldCount = {};
const has = (v) => Array.isArray(v) ? v.length > 0 : v && typeof v === "object" ? Object.values(v).some(has) : !!(v && String(v).trim());
for (const p of cat.products) {
  for (const k of ["sku","description.short","description.long","attributes.material","attributes.size","attributes.color","attributes.dimensions","attributes.weight","attributes.gsm","attributes.capacity","attributes.printingMethods","attributes.brandingAreas","attributes.packaging","attributes.moq","attributes.leadTime","attributes.customization","features","idealFor","faqs","specifications","additionalInfo","seo.metaTitle","seo.metaDescription","seo.keywords","images","subImages","tags","price","canonicalUrl","seo.indexable"]) {
    const v = k.split(".").reduce((o, x) => o?.[x], p); if (has(v)) fieldCount[k] = (fieldCount[k] || 0) + 1;
  }
}
console.log(fieldCount);
const lw = cat.products.map((p) => words(p.description?.long)); lw.sort((a,b)=>a-b);
console.log("long words quantiles", [0,.1,.25,.5,.75,.9,1].map(q=>lw[Math.min(lw.length-1,Math.floor(q*lw.length))]));
const specKeys = {}; for (const p of cat.products) for (const s of p.specifications||[]) specKeys[s.key]=(specKeys[s.key]||0)+1;
console.log("spec keys", specKeys);
const ai = {}; for (const p of cat.products) for (const s of p.additionalInfo||[]) ai[s.label]=(ai[s.label]||0)+1;
console.log("additionalInfo labels", ai);
console.log(Object.keys(cat.products[0]));
// samples
for (const slug of ["classic-navy-baseball-cap","cork-passport-holder","premium-metal-ball-pen","executive-employee-welcome-kit"]) {
  const p = cat.products.find((x) => x.slug === slug); if (!p) { console.log("missing", slug); continue; }
  const { _id, name, sku, description, attributes, features, idealFor, faqs, specifications, additionalInfo, seo, images, tags } = p;
  console.log(JSON.stringify({ _id, name, sku, description, attributes, features, idealFor, faqs, specifications, additionalInfo, seo, images, tags, path: productPath(p) }, null, 1).slice(0, 3500));
}
