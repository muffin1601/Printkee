# Rollback verification

Status: database rollback verified on local staging; production process, build and Nginx rollback not executable without VPS access.

The final staging apply changed 144 non-held products and skipped 90 held products. Earlier staging apply logs were rolled back in reverse order. All 234 documents were compared with the production backup: content, IDs, SKUs, URLs, prices, category relationships, customizer data, image URLs and existing business fields matched. Only `updatedAt` deliberately differs. `data/rollback-integration-final.json` contains the result. Concurrent-edit testing confirms the stale snapshot matches zero records and preserves the admin's value.

The updater writes a durable journal before each product write and saves an EJSON summary after it. If `apply-log.json` is incomplete after an interruption, recover the last complete journal line without editing it:

```bash
node - "$DB_BACKUP/apply-log.json.journal.ndjson" "$EVIDENCE/recovered-apply-log.json" <<'NODE'
const fs=require('fs'); const [src,out]=process.argv.slice(2);
const lines=fs.readFileSync(src,'utf8').split('\n').filter(Boolean);
let last;
for(const line of lines){try{JSON.parse(line);last=line}catch{break}}
if(!last)throw Error('No complete journal snapshot');
fs.writeFileSync(out,last,{flag:'wx',mode:0o600});
NODE
```

Only after a healthy deployed application and approved plan have been applied, database rollback is:

```bash
cd "$RELEASE/backend-next"
SEO_RECOVERY_PRODUCTION_APPROVED=yes node scripts/seoRecoveryProductUpdate.js rollback \
  --target production --log "$DB_BACKUP/apply-log.json"
# Or use the recovered log path. Review every reported conflict; do not overwrite it.
```

This restores only fields still containing the applied values. Later production edits are preserved. Pending journal entries may represent completed writes after a crash; rollback still compares each current field. The log records the complete observation for all intended content changes before the write. A full database restore is a last resort because it would overwrite newer business activity; do not run one merely to undo SEO content.

Application rollback uses the private PM2 snapshot-derived configuration prepared before activation:

```bash
pm2 startOrReload "$EVIDENCE/rollback.config.json" --update-env
curl --fail --silent --show-error "http://127.0.0.1:$FRONT_PORT/" >/dev/null
curl --fail --silent --show-error "http://127.0.0.1:$BACK_PORT/api/sitemap-data" >/dev/null
pm2 logs "$FRONT_NAME" --lines 100 --nostream
pm2 logs "$BACK_NAME" --lines 100 --nostream
```

The old working directories and `.next` builds remain untouched throughout candidate preparation. Do not rebuild the rollback directory, run `git checkout` inside it, remove its `.next`, or repoint its uploads. Do not run `pm2 save` until the selected release has passed observation. The backup PM2 JSON contains secrets and must stay mode 600.

For Nginx rollback, copy back only files changed in the MIME/redirect correction from the private archive. Run `sudo nginx -t` and reload only on success. Restore paths using their original absolute mapping documented in `$EVIDENCE/nginx-files-changed.txt`; do not blindly extract over unrelated current configuration. Verify the restored application, images, paths, query strings and TLS immediately.

Exact production paths, names and ports are intentionally discovered from `pm2 jlist`, not guessed. Cluster-mode PM2 setups require a server-specific release configuration; the helper refuses ambiguous multiple instances. No claim of tested production rollback is made.
