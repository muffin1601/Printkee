# Final verification — 28 November 2026

Results below are local/staging unless explicitly identified as production. No production deployment occurred.

- Backend `npm test`: **52 tests passed, zero failed**, including three new backup readability/tamper/count tests. `data/backend-tests-final.txt` retains the rerun output.
- Backend `test:seo-quality` and `test:pseo`: passed. The candidate-inventory utility's 235 seed products are a fixture count, not the 234 live database products.
- TypeScript `npx tsc --noEmit`: passed. PowerShell initially blocked `npm.ps1`/`npx.ps1`; running the installed `npm.cmd`/`npx.cmd` entry points completed the checks without changing execution policy.
- Frontend optimized production build: passed after final application changes. Required build manifests exist. No missing-prerender-manifest error occurred in the final build/start checks.
- Redirect unit checks: **106 assertions passed**.
- Final SEO regression: **372 sitemap URLs, 372 crawled pages, 373 linked paths checked, zero claim findings, zero errors and zero warnings**. Earlier FAQ failures came from missing `&#x27;` decoding in the test and were corrected without suppressing schema visibility checks. Earlier bottle safety-claim warnings were resolved by replacing unsupported claims with product-documentation guidance.
- Catalogue SEO audit: **45 pages**, unique titles/H1s/canonicals, zero errors. Visible word totals are reported by the existing audit; they do not control product indexability.
- Independent local inventory crawl: **580 source strings** after adding three omitted historical inputs; 556 final 200s, 24 final 404s. All 372 intended sitemap URLs pass status/canonical/robots/H1/title checks.
- Original 404 issue: **47/47 recoverable redirects pass individually locally**; **7/7 genuine 404 examples are absent from local internal links and sitemaps**. See the two dedicated validation CSVs.
- Acceptance exceptions remain: two malformed embedded-URL paths have two hops; seven www aliases redirect to intended apex 404s. No other acceptance failure category was found. These exceptions are carried forward, not hidden.
- Product indexability: **234/234 local product HTML pages** pass the candidate technical policy. Current production remains **18/234 HTML-indexable** with 216 old-gate exclusions. Content clearance and working images are separate.
- Product content update: final staging apply changed 144 products, skipped 90 holds; an idempotence rerun changed zero and skipped the same holds. All IDs, SKUs, URLs, prices, relationships, customizer fields and image URLs/IDs were preserved.
- Rollback integration: all 234 product content/business records restored to the source backup; only updatedAt intentionally changes. Concurrent edit survived a stale attempted update. Final staging content was then reapplied for validation.
- Fresh production backup: 17 collections, 3,370 documents, 234 products; all checksums/counts and Extended JSON documents verified. Restoring the earlier byte-identical product snapshot on local MongoDB provided additional readability evidence.
- Backend outage injection: category/subcategory/product/dynamic lookup routes return 500; DB-dependent sitemap partitions return 503; aggregate sitemap returns 500 instead of a partial 200. Healthy-backend unknown routes return a real 404.
- Mobile browser at 390×844: no horizontal overflow on home, New Year, product, solution, contact, search, login or cap customizer samples. The backpack solution rendered six catalogue product links. The cap Customize Now flow reached `/customize/cap` and attached two canvases with front/back/left/right controls. This is a rendering smoke test, not a complete design/export test.
- Enquiry modal: opened with five fields; mocked submission intercepted both CRM and send-email POSTs, returned successful responses and closed the modal. No real CRM record, email or test lead was sent. Real production delivery remains unverified.
- Live page crawl: 580 source strings, 497 final 200s and 83 final 404s, zero final observed 5xx. Three initial timeouts passed retry; raw initial evidence is retained.
- Live primary-image audit: 234 products, 134 decodable primary images, 100 HTTP 404s. All 100 missing files exist and decode locally. Two .jfif JPEGs have the wrong live MIME type. Gallery/transformed-image completeness is not certified.

Unavailable: production PM2/Nginx logs, deployed commit, TLS inventory, actual production environment, real CRM delivery, authenticated live admin operations, a full production customizer transaction, complete gallery/mobile testing, the 207 indexed-URL export and current Google indexing evidence. A local destination-stream-closed error was observed and remains unexplained. See SERVER-HEALTH-REPORT.md.
