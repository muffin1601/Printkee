# Owner-run Search Console recovery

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
