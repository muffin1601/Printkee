"""Refresh handoff documents from this session's evidence; no network or DB writes."""
import csv,json,pathlib,re,subprocess
root=pathlib.Path(__file__).resolve().parents[2]; out=root/'seo-recovery'; data=out/'data'
def save(name,body): (out/name).write_text(body.strip()+'\n',encoding='utf-8')
save('DEPLOYMENT-CHECKLIST.md','''# Current deployment checklist

Use [VPS-DEPLOYMENT-RUNBOOK.md](VPS-DEPLOYMENT-RUNBOOK.md). It supersedes the earlier in-place build checklist.

Verdict: DEPLOYMENT BLOCKED. The owner approved deployment and the two Nginx corrections subject to the stated gates, and approved the 29 non-held description revisions in this session. No additional blanket approval is required for those same reviewed changes. Healthy deployment, fresh readable backup, unchanged plan semantics and all existing holds remain mandatory.

Production has not been changed. The current plan is approved in substance for the 144 non-held products; 90 held products remain skipped. Do not use the original plan's misleading same-style polo sentence. Re-plan immediately before applying and compare complete plan items with the reviewed plan, ignoring only createdAt.

The release must include the tracked public assets: 100 production primary images currently return 404 although their files exist locally. Recheck Nginx static roots. Do not delete or rebuild the active production `.next`. Preserve uploads, environment files, the old release and private PM2/Nginx snapshots.

Required gates: identify deployed commit and full pending diff; preserve working build/config; fresh verified DB backup; candidate build/tests; candidate browser and API smoke tests; PM2 release/rollback preparation; public-host activation checks; content update after health; tested Nginx reload; full live crawl and content/image clearance; owner-run Google submissions only afterward.
''')
save('GOOGLE-SEARCH-CONSOLE-GUIDE.md','''# Owner-run Search Console recovery

No submissions have been made. The current 282-row queue is blocked pending production deployment and final live/content clearance. The first ten candidates are in `TOP-10-URGENT-INDEXING-URLS.csv`; the remaining 272 are in `SECOND-INDEXING-SUBMISSION-QUEUE.csv`. Their order uses historical clicks, impressions, legacy product exclusions, commercial collections, solutions and New Year relevance. Never submit an inaccurate held product, duplicate canonical variant, redirect or genuine 404.

## Sitemap

After all intended sitemap URLs pass live checks, open the correct Printkee property, choose **Indexing → Sitemaps**, enter `https://printkee.com/sitemap.xml` and choose **Submit**. An already submitted corrected sitemap can be resubmitted. `sitemap-index.xml` is an equivalent partition index; use a consistent submission and monitor its seven children. Check status, last read and discovered count. Use the actual deployed URL count, not a forced 372. A successful sitemap read does not prove indexing. [Google: Sitemaps report](https://support.google.com/webmasters/answer/7451001)

## Inspect and request

For each cleared priority URL, paste its full URL into the top **Inspect any URL** field. Save the indexed result: indexing verdict, last crawl and Google-selected canonical. Then choose **Test live URL**. Check crawl/indexing permission, fetch result, rendered HTML/screenshot and resources; verify the intended content, images and declared canonical. If the correct page passes and needs indexing, choose **Request indexing**. Record the request date and response; respect the quota and stop when it is reached. A passing live test cannot establish Google's selected canonical or actual indexing. [Google: URL Inspection](https://support.google.com/webmasters/answer/9012289)

## Noindex and repaired 404s

Open **Indexing → Pages → Excluded by noindex**. Validate the fix only after all unintended examples have actually lost noindex in both HTML and headers and remain crawlable. Leave intentional admin/search/customizer exclusions alone. For **Not found (404)**, recheck all 47 repaired redirects and their relevant 200 destinations; request indexing for the canonical destination, not the redirect. Use **Validate fix** for the corrected issue after confirming its affected set. Keep the seven legitimate original-issue 404s absent from internal links/sitemaps. If an issue groups intentional and unintended examples, document that split; do not create irrelevant redirects just to remove the issue count. [Google: issue validation](https://support.google.com/webmasters/answer/9216203)

## Duplicates, redirects and crawled-but-not-indexed

Intentional redirects and equivalent canonical duplicates can correctly remain excluded. Inspect the preferred destination and verify Google's selected canonical after recrawl; avoid mixing noindex with consolidation. A canonical is a signal, not a guarantee. For crawled-but-not-indexed pages, confirm unique useful content, accurate records, functioning images, internal links and the expected canonical before a request. Do not keep requesting unchanged pages or add repetitive keyword content. Review discovered-but-not-indexed URLs for crawl availability and appropriate sitemap membership. [Google: Page indexing report](https://support.google.com/webmasters/answer/7440203)

## Evidence and monitoring

Record actual URL Inspection evidence when a URL becomes indexed. Do not report indexing recovery from HTTP 200, the live test, a request receipt or a site search. Review daily crawl errors and indexing trends, then weekly clicks/impressions/enquiries over comparable periods. Submission can request crawling; inclusion and timing are not guaranteed. Use the sitemap for the wider eligible set. Do not use Google's Indexing API for ordinary product pages. [Google: request a recrawl](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl)

When the actual 207 indexed-URL export arrives, reconcile it with the protection report before changing any additional valuable URLs. Current Search Console access and that export are unavailable here.
''')
save('SEO-TEST-RESULTS.md','''# Final verification — 28 November 2026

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
''')
# Persist browser observations without inventing unobserved production results.
(data/'browser-smoke-final.json').write_text(json.dumps({'viewport':{'width':390,'height':844},'sampled_paths':['/','/new-year-2027','/collection/welcome-kits/executive-employee-welcome-kit','/solutions/custom-corporate-backpacks','/contact','/search','/login','/customize/cap'],'horizontal_overflow_observed':False,'backpack_solution_product_links':6,'customizer_canvases':2,'enquiry':{'mocked_post_paths':['/api/crm-lead','/api/send-email'],'modal_closed':True,'real_messages_sent':False},'production_browser_validation':False},indent=2),encoding='utf-8')
(data/'CONTENT-APPROVAL.json').write_text(json.dumps({'approved_by':'owner in this conversation','approved_change':'29 non-held description.long revisions; five unsupported polo sibling-style sentences removed, 24 SKU-series sentences qualified','reviewed_plan_sha256':'c12680a594b4efd79d840ff67c5869b9a4644d3803394f5792f502c6f5d67235','original_plan_sha256':'e5225eebe3d6755c5313ea92a92b7caf094bf1bf3e34df1551940261119975a0','all_90_holds_remain_skipped':True,'healthy_deployment_and_backup_required':True,'production_applied':False},indent=2),encoding='utf-8')
seeds=(root/'frontend-next/data/keywordSolutionSeeds.js').read_text(encoding='utf-8')
seeds=json.loads(seeds[seeds.index('['):].strip().rstrip(';'))
overrides=set(re.findall(r'^  "([^"]+)": \{',(root/'frontend-next/data/solutionPageContent.js').read_text(encoding='utf-8'),re.M))
with (out/'SOLUTION-CONTENT-COVERAGE.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.DictWriter(f,fieldnames=['url','has_distinct_override','seed_indexable','product_availability','verification']);w.writeheader()
    for s in seeds:w.writerow({'url':'https://printkee.com/solutions/'+s['slug'],'has_distinct_override':s['slug'] in overrides,'seed_indexable':s['indexable'],'product_availability':s['productAvailability'],'verification':'local content and catalogue checks; production not deployed'})
    w.writerow({'url':'https://printkee.com/solutions','has_distinct_override':True,'seed_indexable':True,'product_availability':'directory','verification':'revised hub; production not deployed'})
changed=subprocess.check_output(['git','diff','--name-only'],cwd=root).decode().splitlines()
new=subprocess.check_output(['git','ls-files','--others','--exclude-standard','--','backend-next','frontend-next'],cwd=root).decode().splitlines()
def scope(p):
    if 'test' in p or '/scripts/' in p:return 'tests or recovery tooling'
    if '/data/' in p:return 'catalogue/solution content; no layout redesign'
    if 'proxy' in p or 'Redirect' in p:return 'legacy redirects and canonical host'
    if 'product' in p.lower() or 'SingleProduct' in p:return 'product availability, metadata, index policy or content'
    return 'routing, sitemap, server rendering or shared layout'
with (out/'REPOSITORY-CHANGE-REVIEW.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.DictWriter(f,fieldnames=['file','scope','validation','production_baseline']);w.writeheader()
    for p in sorted(set(changed+new)):
        w.writerow({'file':p,'scope':scope(p),'validation':'current working-tree diff/source review and applicable build/unit/integration/crawl checks; see test report','production_baseline':'UNKNOWN - deployed commit and uncommitted server changes unavailable'})
for name in ['SEO-RECOVERY-AUDIT.md','DATABASE-BACKUP-AND-ROLLBACK.md','SEO-RECOVERY-30-DAY-PLAN.md']:
    p=out/name; text=p.read_text(encoding='utf-8')
    marker='> CURRENT STATUS: DEPLOYMENT BLOCKED. This historical report is superseded by PRODUCTION-DEPLOYMENT-REPORT.md and VPS-DEPLOYMENT-RUNBOOK.md. Owner approved the 29 revised non-held descriptions; production has not been changed.\n\n'
    if not text.startswith('> CURRENT STATUS:'):p.write_text(marker+text,encoding='utf-8')
print(json.dumps({'documents_updated':True,'solution_detail_records':len(seeds),'overrides':len(overrides),'indexable_details':sum(s['indexable'] for s in seeds),'files_in_change_review':len(set(changed+new))}))
