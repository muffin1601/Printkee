# Server health — 28 November 2026

Production status: insufficient server evidence for deployment approval. No production restart, Nginx reload or database write occurred.

The complete observed 580-URL source inventory resolved to 497 HTTP 200s and 83 HTTP 404s, with no final observed 5xx. Three first-pass page timeouts succeeded on retry. The primary-image audit found 100 live 404s; two image timeouts succeeded on retry. The missing images decode correctly from local public assets. This is a critical deployment validation item, independent of HTML response health.

The production build completed locally. `BUILD_ID`, `prerender-manifest.json`, `build-manifest.json`, `routes-manifest.json` and server/static output are checked before deployment. Next starts from `frontend-next`, backend from `backend-next`; the PM2 preparation helper sets absolute executable paths and working directories. Build in a new release directory so an active `.next` is never deleted or rewritten.

Backend outage tests return temporary 500/503 errors rather than false 404s or partial DB-dependent sitemaps. A local Next process emitted `The destination stream closed early` during crawler/browser checks. An aborted request may cause this, but no root cause was established. No workaround is silently applied. Reproduce with `curl` and inspect errors/abort timing on the VPS before calling production stable.

Unavailable: PM2 restart counts, OOM events, CPU/memory/disk, process working directories, production environment, deployed commit, Nginx upstream errors, TLS expiry/SANs, backend timeouts, and verified Googlebot activity. Prior 502, missing prerender manifest, invalid WebP and premature-close incidents cannot be declared resolved from a local build alone.

Run on the VPS after the backup commands in `DEPLOYMENT-CHECKLIST.md`:

```bash
df -h
free -m
uptime
pm2 describe "$FRONT_NAME"
pm2 describe "$BACK_NAME"
pm2 logs "$FRONT_NAME" --lines 200 --nostream
pm2 logs "$BACK_NAME" --lines 200 --nostream
sudo journalctl -u nginx --since '30 minutes ago' --no-pager
sudo tail -200 /var/log/nginx/error.log
sudo zgrep -hE 'upstream prematurely closed|connect\(\) failed|timed out|invalid.*[Ww]eb[Pp]' /var/log/nginx/error.log* | tail -100
sudo zgrep -h 'Googlebot' /var/log/nginx/access.log* | awk '{print $9}' | sort | uniq -c
sudo zgrep -h 'Googlebot' /var/log/nginx/access.log* | awk '$9 ~ /^5/ {print $7}' | sort | uniq -c
```

Log formats may differ; confirm the status/URI columns before interpreting counts. User-agent text alone does not verify Googlebot. Confirm reverse and forward DNS against Google's documented crawler domains/IP ranges. Sources: [Google crawler verification](https://developers.google.com/search/docs/crawling-indexing/verifying-googlebot).

Observe both processes and upstream logs for at least 30 minutes after activation. Compare restart counts with the captured baseline. Any new missing-build error, repeated stream closure, 502, crash loop, failed enquiry/customizer route or image regression stops that production step and triggers rollback. A clean read-only crawl is not a substitute for these server checks.
