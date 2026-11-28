> CURRENT STATUS: DEPLOYMENT BLOCKED. This historical report is superseded by PRODUCTION-DEPLOYMENT-REPORT.md and VPS-DEPLOYMENT-RUNBOOK.md. Owner approved the 29 revised non-held descriptions; production has not been changed.

# Database backup, content update and rollback

**Tool:** `backend-next/scripts/seoRecoveryProductUpdate.js` (plan → apply → rollback). The content generator is `backend-next/scripts/lib/seoRecoveryContent.js`.

**Safety properties (all tested in staging):**
- **Dry run by default.** `plan` never writes.
- **Only these fields can ever change:** `name`, `seo.metaTitle`, `seo.metaDescription`, `description.long`, `description.short`, `images[i].altText`, `subImages[i].altText`, and `updatedAt`, which is bumped so the sitemap `lastmod` reflects the real change.
- **Never touched:** IDs, slugs, SKUs, prices, stock, category or subcategory, specifications, tags, `seo.keywords` and `seo.indexable`.
- **Optimistic concurrency.** A field is written only if its current value still equals the plan's "before" value. Otherwise it is skipped as "changed since plan".
- **Idempotent.** Already-applied values are skipped, so a second run changes 0 products.
- **Full backup before the first write** (Extended JSON NDJSON plus a manifest with SHA-256 per collection).
- **Every write is logged** with before and after values in `<backup>/apply-log.json`. Rollback uses this log.
- **Production requires all three:** `--target production`, the environment variable `SEO_RECOVERY_PRODUCTION_APPROVED=yes`, and `--approve <exact plan SHA-256>`.
- **Held products are skipped** unless `--include-holds` is passed. Individual fields can be excluded with `--exclude-fields name,images`.

## Existing backups (local, gitignored)

| Directory | What | Created |
|---|---|---|
| `.local-backups/printkee-prod-2026-11-28-pre-recovery` | **Read-only full production backup taken before this work**: 17 collections, 3,370 documents, 234 products | 2026-11-28 05:23 UTC |
| `.local-backups/printkee-seo-recovery-staging-2026-11-28` | Local staging MongoDB data directory (restored from the backup above) | 2026-11-28 |
| `.local-backups/staging-pre-apply-2026-11-28` … `staging-pre-apply2-…` | Staging backups and apply logs from the test runs | 2026-11-28 |
| `.local-backups/printkee-2026-11-14-pre-seo` | Earlier backup from the previous SEO work | 2026-11-14 |

These contain customer-adjacent data (for example visitor records). Keep them off shared drives and out of git; `/.local-backups/` is already in `.gitignore`.

## Procedure

### 1. Take a fresh production backup (read-only)
```bash
cd backend-next
node scripts/backupMongoDatabase.js ../.local-backups/printkee-prod-<YYYY-MM-DD>-pre-content
```
Use your Atlas snapshot as well, if your plan includes snapshots.

### 2. Re-plan against current production (dry run)
```bash
node scripts/seoRecoveryProductUpdate.js plan --out ../seo-recovery/data/content-plan-prod
```
Review `content-plan-prod/product-seo-before-after.csv`. The 28 Nov reviewed plan hash is `e5225eebe3d6755c5313ea92a92b7caf094bf1bf3e34df1551940261119975a0`. A new hash means the DB changed since then; review the differences.

### 3. Rehearse on staging (optional, recommended)
```bash
node scripts/startSeoRecoveryStaging.js ../.local-backups/printkee-prod-<date>-pre-content ../.local-backups/staging-<date>   # keep running
node scripts/seoRecoveryProductUpdate.js apply --plan ../seo-recovery/data/content-plan-prod/plan.json \
  --target staging --uri mongodb://127.0.0.1:27029/printkee-seo-recovery-staging --backup ../.local-backups/staging-<date>-apply
node ../seo-recovery/scripts/verify-field-integrity.cjs ../.local-backups/staging-<date>-apply mongodb://127.0.0.1:27029/printkee-seo-recovery-staging
```

### 4. Apply to production (only after explicit approval)
```bash
SEO_RECOVERY_PRODUCTION_APPROVED=yes node scripts/seoRecoveryProductUpdate.js apply \
  --plan ../seo-recovery/data/content-plan-prod/plan.json --target production \
  --approve <sha256-from-step-2> --backup ../.local-backups/printkee-prod-<date>-content-apply
```
Expected output: about 144 products updated and about 90 skipped (held). Keep the printed `apply-log.json` path.

### 5. Verify
- Run `curl` checks on 5 updated products (see `DEPLOYMENT-CHECKLIST.md` §4): H1 is the restored name, the title is the new SEO title, and the description ends with the verified-facts paragraph.
- Spot-check the admin product editor. The owner's text is unchanged above the `<!-- seo-recovery:start -->` marker.

## Rollback

### Content only (preferred — surgical)
```bash
node scripts/seoRecoveryProductUpdate.js rollback \
  --log ../.local-backups/printkee-prod-<date>-content-apply/apply-log.json --target production
```
(For production this also requires `SEO_RECOVERY_PRODUCTION_APPROVED=yes`.) It restores each field's "before" value only where the field still holds the applied value. Fields edited by an admin after the apply are reported as conflicts and left alone.

### Partial
Remove the generated block from a single product in the admin editor: delete everything between `<!-- seo-recovery:start -->` and `<!-- seo-recovery:end -->`.

### Full database restore (last resort)
Restore the specific collection from the backup directory using the `restore` logic in `scripts/startSeoRecoveryStaging.js` against a **new** database first, then swap. Do not blindly overwrite the live database: that would discard orders, leads and edits made after the backup.

### Indexing policy rollback (no DB change)
Set `PRODUCT_SEO_POLICY=legacy` on the backend and restart. This restores the previous word-count gate: 18 indexable products and the old sitemap.
