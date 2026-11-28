# VPS release runbook

**Not executed on production.** The owner's conditional deployment/Nginx approval and subsequent approval of 29 description revisions are recorded. Production remains blocked on server discovery and the checks below. Run as the existing deployment user. Do not publish the evidence directory: it contains production environments and logs.

## 1. Discover the actual deployment

Run `pm2 list`, `pm2 describe <frontend-name>`, `pm2 describe <backend-name>`, `sudo nginx -T` and inspect the existing service files privately. Record actual names, absolute working directories, listening ports, static roots, upload paths, environment-file names and Git commit. Do not paste secret-bearing output into chat.

Set these variables to the discovered values; angle-bracket values are mandatory substitutions because no VPS inventory was supplied:

```bash
set -euo pipefail
export FRONT_NAME='<existing frontend PM2 name>'
export BACK_NAME='<existing backend PM2 name>'
export OLD_FRONT='<absolute current frontend-next directory>'
export OLD_BACK='<absolute current backend-next directory>'
export FRONT_PORT='<current frontend port>'
export BACK_PORT='<current backend port>'
export RELEASES='<absolute directory beside the current release>'
export SOURCE_ARCHIVE='<absolute uploaded printkee-reviewed-source-2026-11-28.tar.gz>'
export FRONT_ENV='<absolute current frontend production environment file>'
export BACK_ENV='<absolute current backend .env file>'
export CANDIDATE_FRONT_PORT=13099
export CANDIDATE_BACK_PORT=15031
export STAMP=$(date -u +%Y%m%dT%H%M%SZ)
export RELEASE="$RELEASES/seo-$STAMP"
export EVIDENCE="$RELEASES/evidence-$STAMP"
export DB_BACKUP="$EVIDENCE/mongo-before-deploy"
umask 077
mkdir -p "$RELEASES"
mkdir "$RELEASE" "$EVIDENCE"
test "$(realpath "$RELEASE")" != "$(realpath "$OLD_FRONT")"
test "$(realpath "$RELEASE")" != "$(realpath "$OLD_BACK")"
pm2 jlist > "$EVIDENCE/pm2-before.json"
pm2 logs "$FRONT_NAME" --lines 200 --nostream > "$EVIDENCE/frontend-before.log" 2>&1
pm2 logs "$BACK_NAME" --lines 200 --nostream > "$EVIDENCE/backend-before.log" 2>&1
git -C "$OLD_FRONT" rev-parse HEAD > "$EVIDENCE/deployed-commit.txt"
git -C "$OLD_FRONT" status --porcelain > "$EVIDENCE/deployed-working-tree.txt"
sudo nginx -T > "$EVIDENCE/nginx-before.txt" 2>&1
sudo tar -czf "$EVIDENCE/nginx-before.tar.gz" /etc/nginx
tar -czf "$EVIDENCE/active-next-build.tar.gz" -C "$OLD_FRONT" .next
cp -p "$FRONT_ENV" "$EVIDENCE/frontend.env.private"
cp -p "$BACK_ENV" "$EVIDENCE/backend.env.private"
chmod 600 "$EVIDENCE"/*
df -h > "$EVIDENCE/disk-before.txt"
```

Stop if the active build is already incomplete, disk space is insufficient, the deployed tree has unaccounted changes, or the deployed commit cannot be identified. Compare that commit with the source manifest's `baseCommit` and review **all** intervening commits; local HEAD is not proof of the currently deployed code. If deployed source is uncommitted, preserve and review it too. Check that all externally included Nginx configuration/certificate paths are preserved; `/etc/nginx` alone may not contain those files. Keep the existing release directories intact.

## 2. Prepare the isolated candidate and fresh backup

Upload the prepared archive with `scp` from the workstation. Compare its SHA-256 with the generated `data/release-package-result.json` before extracting. The archive includes uncommitted application fixes, tracked public assets and the held-product CSV; it contains no environment files or uploads.

```bash
sha256sum "$SOURCE_ARCHIVE"
tar -xzf "$SOURCE_ARCHIVE" -C "$RELEASE"
cp -p "$BACK_ENV" "$RELEASE/backend-next/.env"
cp -p "$FRONT_ENV" "$RELEASE/frontend-next/.env.local"
chmod 600 "$RELEASE/backend-next/.env" "$RELEASE/frontend-next/.env.local"
test -d "$OLD_BACK/uploads"
test ! -e "$RELEASE/backend-next/uploads"
ln -s "$(realpath "$OLD_BACK/uploads")" "$RELEASE/backend-next/uploads"
cd "$RELEASE/backend-next"
npm ci
node scripts/backupMongoDatabase.js "$DB_BACKUP"
node ../seo-recovery/scripts/verify-backup.cjs "$DB_BACKUP" > "$EVIDENCE/backup-verification.json"
npm test
npm run test:seo-quality
npm run test:pseo
cd "$RELEASE/frontend-next"
npm ci
npx tsc --noEmit
node scripts/redirect-map.test.mjs
BACKEND_URL="http://127.0.0.1:$BACK_PORT" npm run build
test -s .next/BUILD_ID
test -s .next/prerender-manifest.json
test -s .next/build-manifest.json
test -s .next/routes-manifest.json
test -d .next/server
test -d .next/static
```

The backup is a complete collection-by-collection EJSON export with indexes and options, verified for checksums, counts and readability. It is not a MongoDB point-in-time snapshot across concurrent writes; use your platform's snapshot backup too if a transactionally consistent disaster-recovery image is needed. Check the product count against current production rather than silently assuming 234 forever. Preserve production environment values; ensure `PRODUCT_SEO_POLICY` is unset and `PRODUCT_SEO_GATE_V2_ENABLED` does not override the approved recovery policy. Record key names and configuration digests publicly, values only in private files. Do not copy workstation `.env.local` to the VPS.

Review Nginx static roots now. If it serves `/assets` or other public files from a fixed old directory, prepare its candidate root or equivalent controlled mapping so all 100 missing product images are supplied by the selected release. Do not overwrite production uploads or point shared uploads at the workstation.

## 3. Candidate health before activation

Confirm candidate ports are unused with `ss -ltnp`. Start the candidate backend and frontend with distinct names. These processes read current production data; send no test enquiries or admin writes to production.

```bash
export API_CANDIDATE="seo-api-$STAMP"
export WEB_CANDIDATE="seo-web-$STAMP"
PORT="$CANDIDATE_BACK_PORT" pm2 start "$RELEASE/backend-next/server.js" \
  --name "$API_CANDIDATE" --cwd "$RELEASE/backend-next"
BACKEND_URL="http://127.0.0.1:$CANDIDATE_BACK_PORT" pm2 start \
  "$RELEASE/frontend-next/node_modules/next/dist/bin/next" \
  --name "$WEB_CANDIDATE" --cwd "$RELEASE/frontend-next" \
  -- start --port "$CANDIDATE_FRONT_PORT"
curl --fail --silent --show-error "http://127.0.0.1:$CANDIDATE_BACK_PORT/api/sitemap-data" > "$EVIDENCE/candidate-sitemap-data.json"
cd "$RELEASE/frontend-next"
SEO_BASE_URL="http://127.0.0.1:$CANDIDATE_FRONT_PORT" npm run test:seo
SEO_BASE_URL="http://127.0.0.1:$CANDIDATE_FRONT_PORT" npm run test:catalog-seo
pm2 logs "$API_CANDIDATE" --lines 100 --nostream
pm2 logs "$WEB_CANDIDATE" --lines 100 --nostream
node "$RELEASE/seo-recovery/scripts/prepare-pm2-release.cjs" \
  "$EVIDENCE/pm2-before.json" "$RELEASE" "$EVIDENCE" \
  "$FRONT_NAME" "$BACK_NAME" "$FRONT_PORT" "$BACK_PORT"
```

Review private release/rollback configurations before activation, especially environment inheritance, absolute scripts, CWDs and ports. The helper supports one fork process per service. It must be adapted and reviewed for cluster deployments or nonstandard startup wrappers. Inspect home, product listing/detail, category/subcategory, search, contact, customizer and login using a browser against the candidate. Real CRM delivery and authenticated admin edits need your controlled validation, not an unsolicited lead. All candidate tests must pass before the next step.

## 4. Activate and roll back immediately on failure

```bash
if ! pm2 startOrReload "$EVIDENCE/release.config.json" --update-env; then
  pm2 startOrReload "$EVIDENCE/rollback.config.json" --update-env
  exit 1
fi
if ! curl --fail --silent --show-error "http://127.0.0.1:$FRONT_PORT/" >/dev/null || \
   ! curl --fail --silent --show-error "http://127.0.0.1:$BACK_PORT/api/sitemap-data" >/dev/null; then
  pm2 startOrReload "$EVIDENCE/rollback.config.json" --update-env
  exit 1
fi
curl --fail --silent --show-error https://printkee.com/ >/dev/null
pm2 logs "$FRONT_NAME" --lines 100 --nostream
pm2 logs "$BACK_NAME" --lines 100 --nostream
```

Repeat candidate route/browser checks on the public host immediately. A public-host failure also requires the same rollback command. Observe PM2/Nginx logs for 30 minutes and compare restart counts with baseline. Do not delete the old release or active builds. Remove only the two explicitly named temporary candidate processes after validation; keep persistent production process names. Save the selected PM2 configuration only after health is established.

## 5. Content update after healthy deployment

Re-run the dry run against production. Compare complete items and writable fields, not just timestamps, with the reviewed plan packaged in this release. The owner approved the 29 non-held description revisions; the seven changed held descriptions remain skipped. Any other item change requires a fresh review; materially different changes require approval.

```bash
export LIVE_PLAN="$EVIDENCE/content-plan-live"
cd "$RELEASE/backend-next"
node scripts/seoRecoveryProductUpdate.js plan --out "$LIVE_PLAN"
node - "$RELEASE/seo-recovery/data/content-plan-current-production/plan.json" "$LIVE_PLAN/plan.json" <<'NODE'
const fs=require('fs'),assert=require('node:assert/strict');
const [a,b]=process.argv.slice(2).map(p=>JSON.parse(fs.readFileSync(p,'utf8')));
delete a.createdAt;delete b.createdAt;assert.deepEqual(b,a);
console.log('Plan unchanged apart from createdAt');
NODE
export PLAN_HASH=$(sha256sum "$LIVE_PLAN/plan.json" | awk '{print $1}')
export CONTENT_BACKUP="$EVIDENCE/mongo-before-content"
# Run only if comparison succeeded and production health is confirmed:
SEO_RECOVERY_PRODUCTION_APPROVED=yes node scripts/seoRecoveryProductUpdate.js apply \
  --target production --plan "$LIVE_PLAN/plan.json" --approve "$PLAN_HASH" \
  --backup "$CONTENT_BACKUP"
```

Never add `--include-holds`. Inspect every skip/conflict and re-read affected records. Verify the 144 intended products or explain current count differences. Preserve all non-content fields. For rollback, set `DB_BACKUP="$CONTENT_BACKUP"` and follow `ROLLBACK-VERIFICATION.md`. Do not run the apply command after a failed comparison, failed backup or unhealthy deployment. Run steps in a shell with `set -euo pipefail`, so failed gates cannot be ignored accidentally.

## 6. Nginx corrections

Edit only the existing authoritative MIME/host blocks after backing up their actual files. Add `jfif` to the existing JPEG mapping in `/etc/nginx/mime.types`, preserving every other mapping. Do not introduce a short `types { ... }` block that accidentally replaces the inherited MIME table.

The existing port-80 blocks for both names should return directly:

```nginx
return 301 https://printkee.com$request_uri;
```

The existing HTTPS `www.printkee.com` block must use its working certificate covering www and return the same directive. Keep the apex HTTPS app server, ACME challenge handling and all existing required locations. Do not add duplicate conflicting server blocks. Preserve `$request_uri`, which carries the path and query. Inspect certificate SANs and expiry for both names; a redirect still needs a valid www certificate.

```bash
sudo nginx -t
# Only after successful syntax validation:
sudo systemctl reload nginx
for u in http://printkee.com http://www.printkee.com https://www.printkee.com https://printkee.com; do
  curl --silent --show-error --output /dev/null --dump-header - "$u/contact?seo_probe=1"
done
curl --fail --silent --show-error -I https://printkee.com/uploads/products/1784200966758-253827219.jfif
curl --fail --silent --show-error -I https://printkee.com/uploads/products/1784205779508-141624592.jfif
```

The first three origins must redirect once to `https://printkee.com/contact?seo_probe=1`; apex HTTPS must serve the page. Verify redirects with GET as well as HEAD, validate TLS without `-k`, and retest paths containing spaces/encoding. Both JPEGs must return `image/jpeg` and valid JPEG bytes. Never reload a failed configuration. This Nginx change does not itself recover missing `/assets` files; validate the static-root issue separately.

## 7. Full post-deployment validation

From the workstation run the supplied crawler, image audit and existing SEO checks against production; use an updated inventory including current sitemap URLs and all 580 known source strings. `scripts/validate-runtime.py` downloads sitemap snapshots. Verify all 47 repaired redirects and seven original genuine 404s individually, not with a few samples. Check every active product's HTTP, robots, canonical, content, primary/gallery images and structured data; inspect mobile examples. Save raw responses and server logs. Rebuild the submission queue only from live, accurate, canonical, indexable pages. Do not submit it automatically.

Only after these checks pass may the verdict change to one of the requested live-production outcomes. Google indexing remains unconfirmed until Search Console provides actual evidence.
