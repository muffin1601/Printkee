> CURRENT STATUS: DEPLOYMENT BLOCKED. This historical report is superseded by PRODUCTION-DEPLOYMENT-REPORT.md and VPS-DEPLOYMENT-RUNBOOK.md. Owner approved the 29 revised non-held descriptions; production has not been changed.

# Printkee SEO indexing recovery — audit and implementation report

**Date:** 28 November 2026 · **Scope:** printkee.com (Next.js 16 `frontend-next` + Express/MongoDB `backend-next`)
**Status:** Code changes complete and verified locally against a staging copy of today's production database. Nothing has been committed, deployed, written to the production database or submitted to Google.

> Evidence labels used throughout: **Live** = crawled on production today, before any change. **Local** = production build of the changed code, running against a local MongoDB restored from today's read-only production backup with the content plan applied. **GSC** = the 9 Coverage Drilldown exports (28 Nov 2026) and the 3-month Performance export (29 Jun – 28 Sep 2026). Google-selected canonicals and crawl dates are only reported where GSC supplied them.

---

## 1. Executive summary

Google is not refusing to index Printkee because of one bug. Four causes overlapped, and the largest was self-inflicted:

1. **A content-quality gate shipped on 12 Oct 2026 put `noindex` on 216 of 234 live products and removed them from the sitemap.** It required ≥ 80 description words, ≥ 40 visible words, ≥ 3 "detail groups" and a ≥ 70-character meta description. Only 18 products passed. **98 of those noindexed products had earned impressions or clicks in Jun–Sep 2026.** GSC's "Excluded by noindex" count rose from 3 to 46 between 10 Oct and 14 Nov as Google recrawled them, and will keep rising while the gate is live.
2. **Product pages were thin and mislabelled before the gate.** The median product description is 16 words, and 154 products had been renamed from descriptive names ("Classic Navy Baseball Cap") to generic keyword phrases ("Personalized Cap"). Some names are outright wrong: a mechanical keyboard is named "Branding Power Bank", an aluminium sipper is named "Customised Bomboo Bottles", and a bucket hat is named "Formal Shirt". The H1 is the product name, so Google saw dozens of vague, near-identical, sometimes inaccurate H1s. "Crawled – currently not indexed" was already 158 on 4 Sep, before the gate.
3. **111 programmatic landing pages are templated.** 94 of them share ≥ 70% of their main text with another page (word 5-shingle Jaccard). Each topic hub had five intent variants (`corporate-`, `promotional-`, `bulk-`, `personalized-`, `logo-printed-`) that are about 80% copies of the hub.
4. **Legacy URL debt.** 54 URLs return 404. 47 of them have a verifiable live equivalent: renamed polo SKUs, old mug records, an old site structure, retired brand product pages, the Diwali campaign and malformed internal links. One of them is `/diwali-special`, which had 77 impressions and 3 clicks.

What changed:

- The indexability policy is evidence-based. All 234 products are technically indexable and in the sitemap.
- 60 duplicate intent pages are consolidated into their hubs with `rel=canonical`.
- 47 recoverable 404s now redirect in one hop to the right page.
- Related-product links are now crawlable.
- Backend errors no longer masquerade as 404s.
- The sitemaps are unified and grew from 216 to 372 URLs.
- A reversible database plan restores descriptive names and adds fact-based copy to 144 products. 90 more are held for a photo/record check.

**Deployment verdict: READY FOR DEPLOYMENT.** This covers the code, and the database plan once you approve it. Three approval gates remain; see §11.

---

## 2. Before and after

| Measure | Before (Live) | After (Local + staging DB) | Notes |
|---|---:|---:|---|
| Total known URLs (all sources, deduplicated) | 578 | 578 | GSC exports, live and historical sitemaps, DB, routes, internal links, performance export |
| Active, published DB products | 234 | 234 | No product created, deleted or re-slugged |
| **Indexable product pages** | **18** | **234** | Plus 1 legacy alias (`double wall insulated mug`), which redirects |
| Category pages indexable / in sitemap | 8 / 8 | 8 / 8 | |
| Subcategory pages indexable / in sitemap | 40 / 40 | 40 / 40 | Now also linked from the HTML sitemap |
| Solution pages (incl. `/solutions`) | 31 | 31 | Kept indexable; rewrite queued (templated text) |
| Topic hubs / intent variants in sitemap | 15 / 60 | 15 / 0 | Variants canonicalise to their hub |
| **Valid sitemap URLs** | **216** | **372** | Aggregate and partitioned sitemaps identical |
| Unintended `noindex` on public pages | 216 products | **0** | 5 intentional noindex utility pages remain |
| Known URLs ending in 404 | 83 | 24 (all intentional) | 15 distinct paths; 7 are the same retired paths on `www` |
| GSC 404 URLs recovered by redirect | 0 | 47 of 54 | |
| Redirect chains > 1 hop (app-controlled) | 7 | 0 | 2 garbage URLs still take 2 hops because of Next.js's built-in `//` normalisation |
| Internal links to 404s or redirects | not measured live | **0** | Full local crawl |
| Canonical conflicts (target not a 200, indexable page) | 0 | 0 | |
| Near-duplicate pages without consolidation | 60 | 0 | |
| Orphan product pages | 0 | 0 | Every product is linked from its subcategory |
| Product pages with crawlable related-product links | 0 | 233 | Previously `<button onClick>` |
| Products with content improvements | — | 144 applied in staging; 90 held | DB plan SHA-256 `e5225eeb…75a0` |
| Duplicate product titles / H1s | 0 / many vague | 0 / 3 (held products only) | |
| **Technical indexability of intended URLs** | 156 / 372 (42%) | **372 / 372 (100%)** | 200, index, self-canonical, in sitemap |
| Pages with impressions that are indexable or redirect to an indexable page | 77 / 181 | **181 / 181** | |
| **Google-indexed pages** | **207** (GSC, per your screenshot) | **Unknown** | Only Google can report this after deployment and recrawl |

---

## 3. Root causes and evidence

### 3.1 The product quality gate (primary regression)

- **Code:** `backend-next/services/productSeoQuality.js` (`evaluateProductSeo`). It was called by `productSeoGate.js` from both `routes/productRoutes.js` (`product-fetch` → `seoQuality.eligible` → `robots.index` in the product page metadata) and `routes/sitemap.js` (sitemap filter).
- **Introduced:** commit `0ab9122`, 12 Oct 2026. The GSC noindex chart rises from that date.
- **Today's DB:** 234 active products; 18 pass. Failures: 209 below 80 words, 207 below 40 visible words, 75 with a short meta description, 41 with too few details, 2 with alt text issues.
- **Performance damage:** 98 product URLs with impressions in the Jun–Sep export are served `noindex` today. The top ones: `executive-employee-welcome-kit` (127 impressions), `woven-branded-lanyard-pvc-id-card` (42), `professional-mechanical-keyboard` (41).
- **No other noindex source exists.** The X-Robots-Tag header is absent on all 577 crawled URLs. No middleware, environment or Nginx noindex was found. Static `noindex` exists only on `/customize*`, `/blogs/post`, `/login`, `/search` and `/admin`, all intentional.
- **Previous audit claims verified:** 234 products ✔; 18 eligible ✔; 149 products under 80 words ✗ (actually 209); 225 sitemap URLs (earlier) → 216 today ✔ (aggregate and partitions now agree). The proposed "Gate V2" required a named human approval with content and image hashes for every product; no approvals exist, so it would have kept about 218 products excluded.

### 3.2 Thin, mislabelled product content

- The median visible description is 16 words. Only the 22 products with owner-approved copy exceed 100 words.
- 154 product names differ from the original seed names that match their URL slugs. Restoring them is safe only where the seed SKU equals the live SKU (same product), and that holds for all 154.
- Examples of names that misdescribe the product: `professional-mechanical-keyboard` → "Branding Power Bank"; `classic-metal-sipper-bottle` (aluminium) → "Customised Bomboo Bottles"; `casual-cotton-bucket-hat` → "Formal Shirt"; `premium-foldable-travel-bag` → "Promotional Corporate Duffle Bag"; `disposable-apron` → "Personalized Aron".
- Subcategory display names are keyword phrases ("Custom Cap Manufacturer in Delhi NCR"). They are left unchanged, but no longer leak into product copy.

### 3.3 Templated programmatic pages

- `data/catalogSeoPages.js` builds each topic × intent page from shared templates. Measured similarity of each intent variant to its hub is 0.78–0.83. Hub-to-hub similarity is about 0.45, which is acceptable.
- `data/keywordSolutionPages.js` produces 30 solution pages. Pairs on different topics still overlap 0.75–0.82 (for example custom-corporate-backpacks vs custom-tote-bags). These are distinct topics, so they were **not** canonicalised to each other; they are queued for a content rewrite.
- GSC agrees: 11 of the 16 "Discovered – not indexed" URLs are intent variants.

### 3.4 URL debt, redirects and errors

- **Polo colour pages renamed:** the SKU `POLO-M-<COLOUR>` is unchanged, but the slugs became keyword slugs. For example `maroon-polo-t-shirt` → `corporate-polo-t-shirts`. 11 SKU-proven redirects; 3 colours no longer exist and redirect to the polo collection.
- **Old `MUG-*` products** were replaced by H24xx stainless records, with no SKU successor, so they redirect to the nearest collection or closest equivalent.
- **Old site sections** (`/bags-travel`, `/office-stationary`, `/eating-drinking`, `/apparel-accessories`, `/services`, `/bulk-orders`, …) redirect to their live equivalents.
- **Malformed links** (newline- and space-encoded paths, `__CANONICAL__`, pasted absolute URLs, `/ties-Ties`) redirect to the intended page.
- **Seasonal:** live, `/festival-gifts` → `/diwali-special` → **404**. The repository already had a New Year redirect that was never deployed. Production is behind repo HEAD.
- **False 404s:** the product and category loaders returned `null` on *any* backend failure, so a timeout or 5xx rendered "Not found" (HTTP 404). They now throw, producing a temporary 5xx that Google retries.
- **Host canonicalisation:** `next.config` redirects run before Proxy, so a `www` + legacy URL took two hops. Both are now handled in one hop.
- **Images:** `.jfif` product images are served by Nginx as `application/octet-stream`, which is why 9 of them appear in GSC page reports. The Express fallback is fixed; the Nginx mapping needs your approval.

### 3.5 Other findings

- The `WebSite` JSON-LD `SearchAction` pointed at `/search?q={search_term_string}`, which robots.txt blocks. That is the "Blocked by robots.txt" search URL. Google retired the sitelinks search box in Nov 2024, so it was removed.
- Product JSON-LD claimed `brand: Printkee` for unbranded merchandise and used relative image URLs. The brand was removed and absolute URLs, `url` and `category` were added. No `offers`, ratings or reviews exist or were added (prices are not shown on the page).
- `related-products` could link to draft or archived items; it now returns published items only.
- **Server and logs:** no server or Nginx logs were available in this workspace, so Googlebot request history, PM2 restarts, 502s and premature stream closures **could not be analysed** (BLOCKED, see §10). Today's live crawl of 577 URLs returned no 5xx and no errors (slowest 574 ms).

---

## 4. Implemented changes (code)

| Area | File(s) | Change |
|---|---|---|
| Index policy (single source of truth) | `backend-next/services/productIndexPolicy.js` (new), `services/productSeoGate.js` | Hard exclusions only for: not public; broken taxonomy; owner `seo.indexable=false`; canonical elsewhere; no image; empty or placeholder description. Word, meta and spec counts are warnings. Rollback: `PRODUCT_SEO_POLICY=legacy`. Gate V2 is untouched (opt-in). |
| Related products | `backend-next/routes/productRoutes.js` | Published, non-deleted only; slug match is trim-safe |
| Image MIME | `backend-next/server.js` | `.jfif` → `image/jpeg` |
| Sitemap data | `backend-next/routes/sitemap.js` | Category and subcategory names included (HTML sitemap) |
| Product page | `frontend-next/app/(main)/[category]/[subcategory]/[product]/page.jsx` | 404 vs 5xx distinction; consolidated-variant support; absolute OG and JSON-LD images; JSON-LD `url` and `category`; no asserted brand |
| Category / subcategory pages | `…/[category]/page.jsx`, `…/[subcategory]/page.jsx` | 404 vs 5xx distinction; encoded product URLs in ItemList |
| Related links | `frontend-next/components/SingleProductDisplay.jsx`, `styles/SingleProductDisplay.module.css` | `<Link href>` instead of `<button onClick>`; identical styling |
| Root schema | `frontend-next/app/layout.jsx` | SearchAction removed |
| Consolidation | `frontend-next/data/catalogSeoPages.js` | Intent variants canonicalise to their hub; sitemap lists hubs only |
| Sitemaps | `frontend-next/app/sitemap.js` | Aggregate built from the same partition functions as `/sitemap-index.xml`; no "now" lastmod |
| HTML sitemap | `frontend-next/app/(main)/sitemap/page.jsx` | Links to all 40 product collections; fixed Industries and Solutions links; hub-only intent links |
| Redirects | `frontend-next/lib/legacyRedirects.mjs` (new), `proxy.js`, `next.config.ts` | One-hop map (≈ 80 explicit entries + pattern rules); www handled in Proxy; unit-tested |
| Hamper schema | `frontend-next/app/(main)/new-year-2027/hampers/[slug]/page.jsx` | Absolute image URLs |
| Tests | `backend-next/test/productIndexPolicy.test.js`, `test/seoRecoveryContent.test.js`, `test/productSeoGateFlag.test.js`, `frontend-next/scripts/redirect-map.test.mjs`, `scripts/seo-regression.mjs`, `scripts/catalog-seo-audit.mjs` | New and updated expectations |
| DB tooling | `backend-next/scripts/seoRecoveryProductUpdate.js`, `scripts/lib/seoRecoveryContent.js`, `scripts/startSeoRecoveryStaging.js` | Plan, apply and rollback; staging restore |

Not changed: the visual design, URLs of live pages, product IDs, slugs, SKUs, prices, stock, taxonomy, robots.txt rules, Nginx and PM2 configuration, and the production database.

---

## 5. Product content plan (database)

- **Plan:** `seo-recovery/data/content-plan/plan.json`, SHA-256 `e5225eebe3d6755c5313ea92a92b7caf094bf1bf3e34df1551940261119975a0`. The human-readable version is `product-seo-before-after.csv`.
- **Per product it proposes:**
  - The original descriptive name (154, only where the SKU proves the same product).
  - A unique SEO title (name + buyer intent, ≤ 62 characters).
  - A fact-based meta description (≤ 158 characters).
  - Descriptive alt text replacing "View n" (32).
  - A short description where one was missing (123).
  - An appended description block containing: verified facts (SKU, material, colours, sizes or capacity, non-tax specifications, sibling colour variants), how corporate buyers use that item type, and what to send for a quote.
- **The owner's existing copy is preserved.** The generated block sits between `<!-- seo-recovery:start/end -->` markers, so a re-run replaces only that block.
- **Never generated:** prices, MOQ, delivery times, certifications, ratings, materials not in the record, or printing methods not in the record. "BPA-free" is neutralised, as on the live site. The test suite scans all 234 outputs for these claim types.
- **Staging result:** 144 products updated; 90 held products skipped. The re-run is idempotent (0 changes). Rollback restored all 144 with 0 conflicts. Integrity check: no field outside name, seo, description and alt text changed.
- **Holds (90):** 88 prior photo/record contradictions plus 2 confirmed record contradictions. These remain technically indexable, but their copy is not changed until someone checks them (`content-manual-review.csv`).

---

## 6. Outcome for the original 374 non-indexed URLs

| GSC issue (count) | Fixed / restored | Redirected | Consolidated | Intentionally excluded | Needs further work |
|---|---|---|---|---|---|
| Crawled – currently not indexed (210) | 69 restored + 11 indexable | 17 | — | 15 non-page resources and utility pages; 4 × 404 | 87 content holds or rewrites; 7 awaiting Google |
| Not found 404 (54) | — | 47 | — | 7 (no equivalent) | — |
| Excluded by noindex (46) | 43 restored | 1 | — | 1 (`/customize`) | 1 held product |
| Alternate page with proper canonical (20) | — | 17 (www, renamed, brand) | — | 3 (retired `/details/*` on www) | — |
| Discovered – currently not indexed (16) | — | — | 11 intent variants | — | 2 solution rewrites; 3 awaiting Google |
| Duplicate without user-selected canonical (14) | — | 7 | — | 7 (old customiser IDs and polo IDs, now redirected or retired) | — |
| Page with redirect (6) | — | 6 (expected; correct behaviour) | — | — | — |
| Duplicate, Google chose different canonical (5) | — | 2 | — | 1 | 2 New Year hampers (thin, near-identical) |
| Blocked by robots.txt (3) | — | — | — | 3 (`/search`, customiser) | — |

Per-URL detail: `seo-master-url-audit.csv` (columns `gsc_status_2026_11_28`, `classification`, `verification_result`). All 374 are accounted for.

---

## 7. Indexability policy (what is excluded, and why)

| Condition | Effect |
|---|---|
| Not active, not published, or archived | Not a public page (404) |
| Category or subcategory inactive or mismatched | 404 / excluded |
| Owner sets `seo.indexable = false` | `noindex`, excluded from sitemap |
| Stored `canonicalUrl` points elsewhere | `index` + canonical to target, excluded from sitemap (no noindex + canonical mix) |
| No primary image | `noindex` |
| Description empty, a placeholder or equal to the name | `noindex` |
| Short description, brief meta, few specifications, missing alt text | **Warning only** (shown in admin and the API) |

Utility routes stay `noindex`: `/customize*`, `/blogs/post`, `/login`, `/search`, `/admin`. robots.txt is unchanged (`/admin`, `/api/`, `/login`, `/search`).

---

## 8. Structured data

Every page now carries Organization and WebSite; most carry BreadcrumbList. Product markup is on 234 products and 2 hampers. CollectionPage, ItemList and FAQPage appear on landing pages; BlogPosting on articles. All 372 sitemap pages parse as valid JSON-LD.

Product markup has `name`, `description`, absolute `image`, `sku`, `url`, `category`, `material` and `size`. **Eligibility limitation:** Google's Product rich results need `offers`, `review` or `aggregateRating`. Printkee does not display prices or reviews, so none were added, and product pages will not get product rich results. They remain fully indexable. `FAQPage` markup no longer produces rich results for most commercial sites; it is harmless and was left in place.

---

## 9. Internal linking

- Product to product: "You May Also Like" now emits up to 8 crawlable links per product, within the same subcategory.
- HTML sitemap (`/sitemap`): links to all 8 categories, 40 subcategories, 15 hubs, 30 solution pages, 6 locations and the company pages.
- No orphan product, category or subcategory exists. All 372 sitemap URLs are internally linked.
- Commercial priorities (T-shirts, caps, notebooks, bags, drinkware, welcome kits) are reached in 2 clicks from the homepage (homepage → category → subcategory) and from the matching topic hubs.

---

## 10. What could not be done or verified

| Item | Status | Why / next step |
|---|---|---|
| Server, PM2 and Nginx log analysis (Googlebot hits, 502s, stream closures) | **BLOCKED** | No logs in the workspace. Commands to run on the server are in `DEPLOYMENT-CHECKLIST.md` §7. |
| Google-indexed URL list (the 207) | **BLOCKED** | Not supplied. Used the 181 URLs with impressions as the protected set instead. |
| Google-selected canonicals and URL Inspection | **NOT AVAILABLE** | Needs GSC URL Inspection after deployment |
| ESLint | **NOT RUN** | ESLint is not installed or configured in `frontend-next` |
| Nginx `.jfif` MIME and single-hop `http://www` redirect | **PREPARED, not applied** | Infrastructure change needs your approval |
| Production DB content write | **PREPARED, not applied** | Needs explicit approval of plan hash `e5225eeb…` |
| 90 held products, 31 solution pages, 2 hamper pages | **NEEDS CONTENT** | Owner or supplier facts required (`content-manual-review.csv`) |
| Old `/details/PRD-*` product IDs (7 URLs) | **INTENTIONAL 404** | No mapping data exists for these IDs |

---

## 11. Deployment verdict: **READY FOR DEPLOYMENT**

The code passes the TypeScript check, the production build, 46 backend tests, 106 redirect assertions, the project's SEO regression (372 pages, 425 internal paths, 0 errors), the catalogue audit and a full 577-URL acceptance crawl.

Approval gates, in order:

1. **Deploy the code**, backend and frontend. This alone restores indexability for all 234 products.
2. **Approve and apply the DB content plan** to production (`DATABASE-BACKUP-AND-ROLLBACK.md`).
3. **Approve the Nginx change** (`.jfif` MIME, single-hop `http://www`).

Exact commands and post-deployment validation: `DEPLOYMENT-CHECKLIST.md`. Search Console steps: `GOOGLE-SEARCH-CONSOLE-GUIDE.md`.

**Important:** production is currently older than repo HEAD. Deploying this branch also ships the earlier, undeployed HEAD changes (for example the New Year redirects). All verification here was done on HEAD plus these changes.

---

## Deliverables index

| File | Contents |
|---|---|
| `seo-master-url-audit.csv` | 578 URLs: status before and after, chain, robots, canonical, sitemap, inlinks, GSC data, cause, action, classification, verification, priority |
| `seo-redirect-map.csv` | All redirect sources with evidence class and verified destination |
| `product-seo-before-after.csv` | 234 products: name, title, meta and description before/after, alt text, holds |
| `noindex-recovery-report.csv` | Every noindexed URL: source of noindex, decision |
| `canonical-audit.csv` | Canonical before/after for every page and duplicate group |
| `sitemap-before-after.csv` | 432 URLs: added, removed, unchanged, with reason |
| `content-manual-review.csv` | 227 review items (holds, missing facts, rewrites, variant decisions) |
| `priority-indexing-queue.csv` | 372 indexable URLs with a submission tier (P1–P4) |
| `SEO-TEST-RESULTS.md`, `DEPLOYMENT-CHECKLIST.md`, `GOOGLE-SEARCH-CONSOLE-GUIDE.md`, `SEO-RECOVERY-30-DAY-PLAN.md`, `DATABASE-BACKUP-AND-ROLLBACK.md` | Supporting documents |
| `data/` | Raw evidence: GSC extract, live and local crawls, sitemap snapshots, similarity, content plan |
| `scripts/` | Repeatable audit scripts (crawler, acceptance, report builder) |
