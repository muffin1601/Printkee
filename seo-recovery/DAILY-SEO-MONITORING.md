# Daily SEO recovery checks

Begin only after a live release passes validation. Record all times in Asia/Calcutta and retain dated exports. Do not infer indexing from a live test, an HTTP response or a `site:` search.

For the first seven days, check morning and evening: homepage/product/category responses; the aggregate sitemap and every child partition; a formerly noindexed product's canonical and robots; primary images including `.jfif`; enquiry form availability; PM2 restarts; Nginx 5xx/timeouts and repeated premature closures. Compare against the baseline rather than resetting counts each day. Save the actual sitemap URL count and investigate unexpected drops or duplicate additions.

Every day, capture Search Console Page indexing issue counts and sitemap read/discovered status. Inspect the first 10 priority candidates after production/content clearance; record last crawl, indexing verdict, Google-selected canonical and any request date. Record actual evidence separately from the live test. Do not resubmit the same URL repeatedly while waiting.

Review `Excluded by noindex` and genuine repaired-404 issue validation results. Intentional canonical duplicates, redirects, admin/search/customizer exclusions and genuine missing pages should remain excluded for their documented reasons. For crawled-but-not-indexed products, verify accuracy, useful product detail, working images, internal links and canonical equivalence before making another submission decision.

Track clicks, impressions, enquiries and conversions by page group over comparable periods. Search Console performance data is delayed; daily fluctuations do not prove a regression. Compare seven-day and 28-day windows, and note seasonal effects around New Year. Investigate new losses on historically valuable URLs first. Do not promise dates or ranking recovery.

After day seven, reduce server checks only if stability is established; continue weekly content and indexing checks for 30 days. Reconcile the 207 indexed-page identities when the export becomes available. Re-review the 60 consolidated variants when fresh query/ranking or backlink evidence becomes available. Keep the 90 held products outside manual submission until their actual fields, photos and descriptions agree.

Use `PRODUCTION-SEO-VALIDATION.csv` as the technical baseline, `PRODUCT-CONTENT-READINESS.csv` for content clearance, and separate Search Console inspection evidence for Google's actual indexing decisions. The current queues are blocked candidates, not an instruction to submit them today.
