> CURRENT STATUS: DEPLOYMENT BLOCKED. This historical report is superseded by PRODUCTION-DEPLOYMENT-REPORT.md and VPS-DEPLOYMENT-RUNBOOK.md. Owner approved the 29 revised non-held descriptions; production has not been changed.

# 30-day SEO recovery plan (from deployment day = D0)

Targets are expectations, not guarantees. Google recrawls a site of this size over weeks, and indexing follows recrawl.

| When | Action | Owner | Done when |
|---|---|---|---|
| **D0** | Gate 1: deploy code. Run post-deploy checks (`DEPLOYMENT-CHECKLIST.md` §4). Resubmit both sitemaps. Live-test 6 representative URLs. Request indexing for about 10 P1 URLs | Dev + SEO | 234 products in `/sitemaps/products.xml`; live tests pass |
| D0–D1 | Gate 3: Nginx `.jfif` MIME and single-hop `http://www` | Server admin | `curl -I` shows `image/jpeg`; one hop |
| **D1** | Gate 2: apply the approved DB content plan (re-plan, compare hash, apply, verify) | Dev, owner approves | about 144 products updated; apply log saved |
| D1–D7 | About 10 indexing requests per day, P1 then P2 (`priority-indexing-queue.csv`); log dates in the CSV | SEO | ~70 high-priority URLs requested |
| D2–D5 | Resolve the top 20 **held** products by impressions (`content-manual-review.csv`): confirm photo vs SKU, colour, material. Re-plan and apply those only | Catalog owner + Dev | Holds cleared and content applied |
| D3 | Server log review (`DEPLOYMENT-CHECKLIST.md` §7): Googlebot status mix, 5xx, verified-Googlebot sample | Server admin | No 5xx pattern on page routes |
| **D7** | GSC check: "Excluded by noindex" falling; sitemap discovered ≈ 372; Crawl stats healthy. Validate Fix for **noindex** and **404** reports | SEO | Validation started |
| D7–D14 | Rewrite the 2 New Year hamper pages with distinct contents and photos (Google currently merges them) | Content | Unique text per kit |
| D10 | Supplier data drive: dimensions, capacity, weight, printing methods and branding areas for the top 40 products (`content-manual-review.csv`, "Missing verified details") | Catalog owner | Specifications entered in the admin |
| **D14** | GSC: sample 10 restored products in URL Inspection (last crawl after D0? Google canonical = self?). Compare Indexed count with the 207 baseline | SEO | Report written |
| D14–D21 | Rewrite the top 10 solution pages by business value with distinct copy (custom T-shirts, caps, backpacks, drinkware, welcome kits, notebooks …) | Content | Overlap with sibling pages < 50% (re-run `seo-recovery/scripts/similarity.py`) |
| D21 | Decide the variant strategy for caps, polos and round-necks if GSC keeps reporting them as duplicates | Owner + SEO | Decision recorded |
| **D28** | GSC review: Indexed vs baseline; impressions for the 98 previously-performing products; validate "Crawled – not indexed" once if most restored pages have been recrawled | SEO | 30-day report |
| D30 | Re-run the full audit: `live_crawl.py` → `acceptance.py` → `build_reports.py`. Update `seo-master-url-audit.csv` | Dev | No regressions |

## Success signals (realistic)

- **D7:** noindex exclusions start falling; 404 count falls; no 5xx increase.
- **D14:** first restored products move to Indexed, typically the ones that had impressions before.
- **D30:** Indexed count clearly above 207, and impressions returning on restored product URLs. The pace depends on Google's recrawl.

## Guardrails

- No new programmatic page families without distinct, verified content.
- Any future product quality rule must go through `backend-next/services/productIndexPolicy.js`, which both robots and the sitemap use, and must never reintroduce word-count thresholds as an indexing rule.
- Keep product names descriptive (the H1). Put keywords in the SEO title, not in the name.
- Before renaming a slug, add a redirect in `frontend-next/lib/legacyRedirects.mjs` and a test in `scripts/redirect-map.test.mjs`.
