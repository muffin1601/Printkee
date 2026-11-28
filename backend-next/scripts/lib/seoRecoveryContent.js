// SEO recovery content generator (2026-11-28).
//
// Pure functions: given a product (with populated category/subcategory), its sibling
// products, and the historical seed name, propose improved SEO fields.
//
// FACT RULES — nothing here may be invented:
//  * Product facts come ONLY from the product record: name, SKU, material, colours,
//    sizes/capacity, non-tax specifications, and the sibling variants in MongoDB.
//  * Subcategory guidance describes how corporate buyers typically USE the item type;
//    it never states materials, MOQ, prices, delivery times, certifications or methods.
//  * Branding: the only method named is one recorded on the product ("Branding" spec).
//    Otherwise copy says branding options are confirmed at quotation.
//  * Existing owner-written description HTML is preserved; generated copy is appended
//    inside <!-- seo-recovery:start/end --> markers so re-runs replace only that block.

const MARK_START = "<!-- seo-recovery:start -->";
const MARK_END = "<!-- seo-recovery:end -->";
const TAX_KEY = /^(hsn code|gst rate|gst|tax)$/i;

const clean = (v = "") => String(v).replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&[a-z0-9#]+;/gi, " ").replace(/\s+/g, " ").trim();
const esc = (v = "") => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const words = (v) => clean(v).split(/\s+/).filter(Boolean).length;
const norm = (v = "") => clean(v).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const list = (items) => items.length <= 1 ? (items[0] || "") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
const uniq = (items) => [...new Set(items.map((x) => clean(x)).filter(Boolean))];
const MEANINGLESS = /^(standard|one size|free size|n a|na|other|multi color|multi-color|assorted)$/i;

// Typos and noise found in current product names.
function tidyName(name = "") {
  return clean(name)
    .replace(/\bBomboo\b/gi, "Bamboo")
    .replace(/\bAron\b/g, "Apron")
    .replace(/\s+-\s+/g, " - ")
    .replace(/\s{2,}/g, " ");
}

// Buyer-facing guidance per subcategory (usage only; no product claims).
const GUIDE = {
  "polo-t-shirts": { noun: "polo T-shirt", intent: "Custom Logo Polo T-Shirts", use: "Polo T-shirts are a common choice for staff uniforms, client-facing teams, corporate events and exhibition stands, where a collared look is preferred over a round-neck tee. Companies typically order a size-wise mix for a team and add a chest logo." },
  "round-neck-t-shirts": { noun: "round neck T-shirt", intent: "Custom Printed T-Shirts", use: "Round neck T-shirts are widely used for event giveaways, marathons, product launches, college and community programmes and casual team wear. They suit larger print areas on the front or back as well as small chest logos." },
  "caps": { noun: "cap", intent: "Custom Logo Caps", use: "Caps are used as promotional giveaways, outdoor event merchandise, sports-day kits and field-staff uniforms. Because a cap offers a compact front panel, logos are usually kept simple for clear reproduction." },
  "hats": { noun: "hat", intent: "Custom Branded Hats", use: "Hats suit outdoor programmes, travel and offsite events, seasonal giveaways and themed merchandise where a cap style is not the right fit. Choose the style around the setting and season in which recipients will wear it." },
  "corporate-shirts": { noun: "corporate shirt", intent: "Custom Corporate Shirts", use: "Corporate shirts are ordered as office uniforms, front-desk and showroom wear, and for teams representing the company at meetings and events. Buyers usually confirm a size schedule per employee before placing a bulk order." },
  "ties": { noun: "tie", intent: "Corporate Ties", use: "Ties are used for formal staff uniforms, hospitality and banking teams, award ceremonies and executive gift sets. Colour is often matched to the company palette for a consistent look across a team." },
  "aprons": { noun: "apron", intent: "Custom Printed Aprons", use: "Aprons are used by restaurants, cafés, bakeries, hotel kitchens, retail counters and workshop teams, and as branded merchandise for culinary events. The bib or front panel is typically used for the business name or logo." },
  "winter-wear": { noun: "winter wear piece", intent: "Custom Corporate Winter Wear", use: "Jackets and hoodies are ordered as winter uniforms, field and site-team wear, offsite and travel merchandise, and as year-end employee gifts. Buyers usually collect sizes per employee and confirm logo placement on the chest or back." },
  "file-and-folder": { noun: "file folder", intent: "Custom Printed Files & Folders", use: "Files and folders are used for conference and seminar kits, HR onboarding documents, client proposals, training programmes and everyday document handling. A printed cover keeps the company identity visible each time the folder is used." },
  "pen-and-writing-set": { noun: "pen", intent: "Custom Logo Pens", use: "Pens are among the most practical corporate giveaways: conference and seminar kits, welcome kits, reception desks, dealer meets and everyday client handouts. Writing sets are typically chosen for executive or year-end gifting." },
  "lanyard-and-id-card": { noun: "lanyard and ID card set", intent: "Custom Lanyards & ID Cards", use: "Lanyards with ID cards are used for employee identification, visitor and contractor passes, conferences, exhibitions and campus events. Buyers usually supply the card layout, employee data and the logo or text for the strap." },
  "notebooks-and-diary-sets": { noun: "notebook", intent: "Custom Logo Notebooks & Diaries", use: "Notebooks and diaries are used in employee welcome kits, conference kits, training programmes and year-end corporate gifting, and are kept on the desk long after an event. Covers are typically branded with a logo." },
  "welcome-kits": { noun: "welcome kit", intent: "Employee Welcome Kits", use: "Welcome kits are used to onboard new employees, greet interns and trainees, and welcome clients or partners. Contents, packaging and the welcome message are usually agreed with the HR or admin team before production." },
  "promotional-clocks": { noun: "clock", intent: "Promotional Clocks", use: "Wall and desk clocks are used as dealer and distributor gifts, office and showroom décor, and anniversary or milestone gifts. Because they stay on display, the dial or base is typically used for the company logo." },
  "keychains": { noun: "keychain", intent: "Custom Logo Keychains", use: "Keychains are low-cost, high-reach giveaways for events, dealer meets, automobile and real-estate handovers, and as additions to welcome kits. Small branding areas suit simple logos or short text." },
  "backpacks": { noun: "backpack", intent: "Custom Logo Backpacks", use: "Backpacks are ordered for employee onboarding, sales and field teams, training programmes and conference delegates. Buyers usually compare laptop size, compartments and how the bag will be carried day to day." },
  "foldable-bags": { noun: "foldable bag", intent: "Custom Foldable Bags", use: "Foldable bags are used as event and exhibition giveaways, retail carry bags, travel merchandise and reusable-bag initiatives. Their compact folded size makes them easy to distribute in large quantities." },
  "duffle-bags": { noun: "duffle bag", intent: "Custom Logo Duffle Bags", use: "Duffle bags are chosen for sports teams, gym and wellness programmes, travel incentives and offsite events. Buyers usually compare size and material against the trip or activity the bag is meant for." },
  "tote-bags": { noun: "tote bag", intent: "Custom Printed Tote Bags", use: "Tote bags are used for conference kits, exhibitions, retail and store promotions, and reusable-bag campaigns. The flat front panel offers a comparatively large area for printing a logo or message." },
  "wireless-charging": { noun: "wireless charger", intent: "Custom Branded Wireless Chargers", use: "Wireless chargers are popular technology gifts for employees, clients and event delegates, and as desk accessories in executive gift sets. Buyers should confirm device compatibility for the intended recipients." },
  "computer-accessories": { noun: "computer accessory", intent: "Branded Computer Accessories", use: "Mice and keyboards are ordered for office set-ups, new-joiner workstations, IT refresh programmes and technology gift sets. Connectivity type should be chosen to suit the recipients' devices." },
  "power-banks": { noun: "power bank", intent: "Custom Logo Power Banks", use: "Power banks are widely used technology gifts for employees, sales teams, travelling staff, dealers and event delegates. Buyers typically compare capacity and ports against how recipients will use them." },
  "desktop-and-mousepad": { noun: "mouse pad", intent: "Custom Printed Mouse Pads", use: "Mouse pads and desk mats are used as office and work-from-home desk accessories, new-joiner kit items and gaming or tech-event merchandise. The full surface can carry a logo or a custom design." },
  "cork-sheet": { noun: "cork sheet", intent: "Natural Cork Sheets", brandable: false, use: "Cork sheets are used for craft and DIY work, notice and pin boards, packaging inserts, display backing and interior or event décor projects. Thickness is the main selection factor for the intended application." },
  "cork-corporate-gifting-combo": { noun: "cork gift combo", intent: "Eco-Friendly Corporate Gift Combos", use: "Cork gift combos are chosen for sustainability-themed corporate gifting, Diwali and year-end gifting and client appreciation. Buyers should confirm the exact items included in the combo when requesting a quotation." },
  "cork-coaster": { noun: "cork coaster set", intent: "Cork Coasters", use: "Cork coasters are used as desk and home gifts, café and hospitality tableware, and as eco-themed additions to corporate gift boxes." },
  "cork-plant-decorate": { noun: "cork planter", intent: "Cork Planters", use: "Cork planters suit desk and office greenery, sustainability-themed gifting, and décor for receptions and events." },
  "cork-serving-decorate": { noun: "cork serving piece", intent: "Cork Serving & Table Décor", use: "Cork table mats and serving pieces are used by hotels, restaurants and cafés, and as home-décor gifts for clients and employees." },
  "cork-horeca-range": { noun: "cork HoReCa item", intent: "Cork HoReCa Range", use: "The HoReCa range covers cork items for hotels, restaurants and cafés — service and display pieces that can also be used for branded hospitality presentation." },
  "cork-premium-lighting": { noun: "cork lamp", intent: "Cork Lamps", use: "Cork lamps are used for premium décor gifting, hospitality interiors and sustainability-themed corporate gifts." },
  "cork-premium-gift-boxes": { noun: "cork gift box", intent: "Cork Gift Boxes", use: "Cork gift boxes are used as premium packaging for corporate hampers, wine and gourmet gifts, and festive gifting where presentation matters." },
  "cork-desk-top-accessories": { noun: "cork desk accessory", intent: "Cork Desk Accessories", use: "Cork desk accessories are used in eco-themed welcome kits, desk gifts for employees and clients, and year-end corporate gifting." },
  "cork-laptop-bag-and-wallet": { noun: "cork accessory", intent: "Cork Bags & Wallets", use: "Cork bags, wallets and card holders are chosen as sustainability-themed personal accessories for employees, clients and travelling teams." },
  "cork-yoga-accessories": { noun: "yoga mat", intent: "Cork Yoga Mats", use: "Yoga mats are used for employee wellness programmes, International Yoga Day events, gyms and studios, and as health-themed corporate gifts." },
  "sipper": { noun: "sipper bottle", intent: "Custom Logo Sipper Bottles", use: "Sipper bottles are among the most-used corporate gifts: employee welcome kits, sports and wellness events, dealer meets and travel merchandise. Buyers typically compare capacity and material against daily use." },
  "bamboo-bottle": { noun: "bamboo bottle", intent: "Custom Bamboo Bottles", use: "Bamboo-finish bottles are chosen for eco-themed corporate gifting, employee welcome kits and premium client gifts. Buyers typically compare capacity and the type of lid or infuser." },
  "coffee-mug": { noun: "coffee mug", intent: "Custom Printed Coffee Mugs", use: "Coffee mugs are ordered for office pantries, employee welcome kits, client gifts and event giveaways, and stay in daily use on desks." },
  "steel mug": { noun: "steel mug", intent: "Custom Steel Coffee Mugs", use: "Stainless steel mugs are used as desk and travel mugs, employee welcome-kit items and client gifts." },
  "ceramic-mug": { noun: "ceramic mug", intent: "Custom Printed Ceramic Mugs", use: "Ceramic mugs are a classic medium for logo and photo printing, used for office pantries, employee and client gifts, and event giveaways." },
  "trophy-and-momento": { noun: "award trophy", intent: "Corporate Trophies & Mementos", use: "Trophies and mementos are used for employee recognition, sales and dealer awards, sports days, annual functions and partner appreciation. Buyers usually supply the recipient names and award titles for engraving or printing." },
};
const DEFAULT_GUIDE = { noun: "product", intent: "Corporate Gifts", use: "This item is used for corporate gifting, employee programmes and promotional events." };
// Subcategory display names in the DB are keyword phrases ("Custom Cap Manufacturer in
// Delhi NCR"), so the collection label is derived from the stable slug instead.
const LABEL_FIX = [[/\bt shirts\b/, "T-shirts"], [/\bid card\b/, "ID card"], [/\bhoreca\b/, "HoReCa"], [/\bdesk top\b/, "desktop"]];
function collectionLabel(product) {
  if (product.subcategory?.slug === "trophy-and-momento") return "trophies and mementos";
  if (product.subcategory?.slug === "cork-horeca-range") return "cork HoReCa";
  let label = clean(product.subcategory?.slug || "products").toLowerCase().replace(/-/g, " ");
  for (const [re, v] of LABEL_FIX) label = label.replace(re, v);
  return label;
}
const guideFor = (product) => GUIDE[product.subcategory?.slug] || GUIDE[clean(product.subcategory?.slug)] || DEFAULT_GUIDE;

function facts(product) {
  const a = product.attributes || {};
  const colours = uniq(a.color || []).filter((c) => !MEANINGLESS.test(c));
  const sizes = uniq(a.size || []).filter((s) => !MEANINGLESS.test(s));
  const specs = (product.specifications || [])
    .filter((s) => s && !TAX_KEY.test(clean(s.key)) && clean(s.value))
    .map((s) => ({ key: clean(s.key), value: clean(s.value) }));
  // Same rule as frontend-next/lib/contentCompliance.js: "BPA-free" is an unverified claim.
  const material = clean(a.material).replace(/\bBPA[- ]free\s*/gi, "").trim();
  return {
    material: /^(premium materials|mixed materials|eco-friendly materials)$/i.test(material) ? "" : material,
    colours, sizes, specs,
    capacity: sizes.find((s) => /\b\d+\s?ml\b/i.test(s)) || "",
    branding: specs.find((s) => /^branding$/i.test(s.key))?.value || "",
  };
}

// Colour-variant SKU families verified in the catalogue (same garment/cap, SKU suffix =
// colour). Other shared prefixes (e.g. KEYCHAIN-*) are different products, not variants.
const COLOUR_FAMILIES = [/^CAP-/, /^POLO-M-/, /^RND-M-/, /^SHIRT-M-/];

// Same item in other colours: siblings in the same subcategory and colour-variant family.
// Families whose colour siblings may be listed together. POLO-M-* is excluded: the
// 2026-11-28 photo review showed its colours are different garments (men's 2-button,
// women's 4-button, women's tipped collar), so "other colours" would mislead.
const SIBLING_COLOUR_FAMILIES = [/^CAP-/, /^RND-M-/, /^SHIRT-M-/];
function variantColours(product, siblings) {
  const fam = SIBLING_COLOUR_FAMILIES.find((re) => re.test(String(product.sku || "")));
  if (!fam) return [];
  const own = new Set(norm((product.attributes?.color || []).join(" ")).split(" "));
  return uniq(siblings
    .filter((s) => String(s._id) !== String(product._id) && fam.test(String(s.sku || "")))
    .flatMap((s) => s.attributes?.color || []))
    .filter((c) => !own.has(norm(c)))
    .sort();
}

function proposeName(product, seedName) {
  const current = tidyName(product.name);
  if (seedName && norm(seedName) !== norm(current)) return { name: tidyName(seedName), reason: "Restored original descriptive name (seed record with the same SKU)" };
  if (current !== clean(product.name)) return { name: current, reason: "Corrected spelling/spacing" };
  return { name: clean(product.name), reason: "" };
}

const colourInName = (name, colour) => norm(colour).split(" ").some((t) => t.length > 2 && ` ${norm(name)} `.includes(` ${t} `));

function composeTitle(name, colours, guide, isColourVariant) {
  const colourPrefix = isColourVariant && colours.length === 1 && !colourInName(name, colours[0]) ? `${colours[0]} ` : "";
  const base = `${colourPrefix}${name}`.replace(/\s+/g, " ");
  const full = `${base} – ${guide.intent}`;
  return full.length <= 62 ? full : base.length <= 62 ? base : base.slice(0, 60).replace(/\s+\S*$/, "");
}

function composeMeta(name, f, guide) {
  const parts = [`${name}`];
  if (f.material) parts[0] += ` in ${f.material}`;
  const detail = [];
  if (f.colours.length === 1) detail.push(f.colours[0]);
  else if (f.colours.length > 1) detail.push(`${f.colours.length} colours`);
  if (f.capacity) detail.push(f.capacity);
  else if (f.sizes.length > 1) detail.push(`sizes ${f.sizes[0]}–${f.sizes.at(-1)}`);
  else if (f.sizes.length === 1) detail.push(f.sizes[0]);
  const cta = guide.brandable === false ? "Request a bulk quote from Printkee" : "Ask Printkee for logo branding and a bulk corporate quote";
  let text = `${parts[0]}${detail.length ? ` (${detail.join(", ")})` : ""}. ${cta} for this ${guide.noun}.`;
  if (text.length > 158) text = `${parts[0]}. ${cta}.`;
  if (text.length > 158) text = `${name}. ${cta}.`;
  return text;
}

function generatedBlock(product, name, f, guide, otherColours, existingWords) {
  const paras = [];
  const sku = clean(product.sku);
  let p1 = `The ${esc(name)}${sku ? ` (SKU ${esc(sku)})` : ""} is listed in Printkee's ${esc(collectionLabel(product))} collection`;
  if (f.material) p1 += ` and is made of ${esc(f.material)}`;
  p1 += ".";
  if (f.colours.length) p1 += ` Listed colour${f.colours.length > 1 ? "s" : ""}: ${esc(list(f.colours))}.`;
  if (f.capacity) p1 += ` Capacity: ${esc(f.capacity)}.`;
  else if (f.sizes.length > 1) p1 += ` Available sizes: ${esc(list(f.sizes))}.`;
  else if (f.sizes.length === 1) p1 += ` Size: ${esc(f.sizes[0])}.`;
  const specText = f.specs.filter((s) => !/^branding$/i.test(s.key)).map((s) => `${esc(s.key)}: ${esc(s.value)}`);
  if (specText.length) p1 += ` ${specText.join("; ")}.`;
  if (otherColours.length) p1 += ` Other colours listed in this collection under the same SKU series: ${esc(list(otherColours))}.`;
  paras.push(p1);
  if (existingWords < 120) paras.push(esc(guide.use));
  if (guide.brandable === false) {
    paras.push("For a quote, share the quantity, intended use and delivery location; pricing and timelines are confirmed after the requirement is reviewed.");
  } else {
    const brandingSentence = f.branding
      ? `Listed branding option: ${esc(f.branding)}.`
      : "Branding options for this item are confirmed during quotation, based on your artwork and the available branding area.";
    paras.push(`${brandingSentence} For a quote, share the quantity${f.sizes.length > 1 && !f.capacity ? " by size" : ""}${f.colours.length > 1 ? " and colour" : ""}, your logo file, preferred logo position and delivery location; pricing and timelines are confirmed after the brief is reviewed.`);
  }
  return `${MARK_START}\n${paras.map((p) => `<p>${p}</p>`).join("\n")}\n${MARK_END}`;
}

function stripGenerated(html = "") {
  const i = html.indexOf(MARK_START);
  if (i === -1) return html;
  const j = html.indexOf(MARK_END, i);
  return (html.slice(0, i) + (j === -1 ? "" : html.slice(j + MARK_END.length))).trim();
}

const GENERIC_ALT = /^(view\s*\d*|image\s*\d*|img\s*\d*|photo\s*\d*|product\s*image|)$/i;

/** Returns { after: {field: value}, reasons: {field: why}, warnings: [] } */
// Hold resolutions (2026-11-28 evidence review): facts contradicted by the product photo or
// history are suppressed so generated copy never repeats them. `nameOverride` is only used
// when independent evidence (seed record + SKU + photo) proves the correct name.
const SUPPRESSIBLE = ["colours", "material", "sizes", "specs", "siblingColours"];
function applySuppression(f, suppress) {
  const s = new Set(suppress);
  return {
    ...f,
    colours: s.has("colours") ? [] : f.colours,
    material: s.has("material") ? "" : f.material,
    sizes: s.has("sizes") ? [] : f.sizes,
    capacity: s.has("sizes") || s.has("specs") ? "" : f.capacity,
    specs: s.has("specs") ? [] : f.specs,
    branding: s.has("specs") ? "" : f.branding,
  };
}

function proposeProductSeo(product, { siblings = [], seedName = "", suppress = [], nameOverride = "" } = {}) {
  const unknown = suppress.filter((k) => !SUPPRESSIBLE.includes(k));
  if (unknown.length) throw new Error(`Unknown suppress key(s): ${unknown.join(", ")}`);
  const guide = guideFor(product);
  const f = applySuppression(facts(product), suppress);
  const { name, reason: nameReason } = nameOverride
    ? { name: tidyName(nameOverride), reason: "Corrected name (verified in the 2026-11-28 hold evidence review)" }
    : proposeName(product, seedName);
  const otherColours = suppress.includes("siblingColours") || suppress.includes("colours") ? [] : variantColours(product, siblings);
  const ownLong = stripGenerated(product.description?.long || "");
  const existingWords = words(ownLong);

  const after = {};
  const reasons = {};
  const warnings = [];

  if (name !== product.name) { after.name = name; reasons.name = nameReason || "Whitespace normalised"; }

  const isColourVariant = COLOUR_FAMILIES.some((re) => re.test(String(product.sku || "")));
  const title = composeTitle(name, f.colours, guide, isColourVariant);
  if (clean(product.seo?.metaTitle) !== title) { after["seo.metaTitle"] = title; reasons["seo.metaTitle"] = "Unique, descriptive title: product name + buyer intent"; }

  const meta = composeMeta(name, f, guide);
  if (clean(product.seo?.metaDescription) !== meta) { after["seo.metaDescription"] = meta; reasons["seo.metaDescription"] = "Fact-based snippet from material, colour and size fields"; }

  const block = generatedBlock(product, name, f, guide, otherColours, existingWords);
  const newLong = ownLong ? `${ownLong}\n${block}` : block;
  if (newLong !== (product.description?.long || "")) { after["description.long"] = newLong; reasons["description.long"] = "Owner copy preserved; appended verified facts, buyer use and quotation guidance"; }

  const shortNow = clean(product.description?.short);
  if (!shortNow || words(shortNow) < 6) {
    const s = `${name}${f.material ? ` in ${f.material}` : ""} for corporate gifting and branding.`;
    after["description.short"] = s; reasons["description.short"] = "Short description was missing or too brief";
  }

  const altBase = `${name}${f.colours.length === 1 && !colourInName(name, f.colours[0]) ? ` in ${f.colours[0]}` : ""}`;
  const fixAlt = (img, label) => {
    const alt = clean(img?.altText);
    if (GENERIC_ALT.test(alt) || (after.name && norm(alt) === norm(product.name))) return label;
    return null;
  };
  const images = (product.images || []).map((img, i) => ({ ...img, altText: fixAlt(img, i === 0 ? altBase : `${altBase} – image ${i + 1}`) ?? img.altText }));
  if (images.some((img, i) => img.altText !== product.images[i].altText)) { after.images = images; reasons.images = "Descriptive alt text for primary/gallery images"; }
  const subImages = (product.subImages || []).map((img, i) => ({ ...img, altText: fixAlt(img, `${altBase} – view ${i + 1}`) ?? img.altText }));
  if (subImages.some((img, i) => img.altText !== product.subImages[i].altText)) { after.subImages = subImages; reasons.subImages = "Replaced generic 'View n' alt text"; }

  if (!f.material) warnings.push("Material not recorded");
  if (!f.specs.length && !f.capacity) warnings.push("No measurable specification (dimensions/capacity/weight) recorded");
  if (/^(welcome-kits|cork-corporate-gifting-combo)$/.test(product.subcategory?.slug || "") || /(?:kit|combo|gift-set)(?:-|$)/i.test(String(product.slug).trim())) warnings.push("Kit/combo contents are not itemised in the record");
  return { after, reasons, warnings, facts: f, otherColours };
}

module.exports = { proposeProductSeo, stripGenerated, tidyName, GUIDE, MARK_START, MARK_END, clean, words, SUPPRESSIBLE };
