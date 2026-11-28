# Current deployment checklist

Use [VPS-DEPLOYMENT-RUNBOOK.md](VPS-DEPLOYMENT-RUNBOOK.md). It supersedes the earlier in-place build checklist.

Verdict: DEPLOYMENT BLOCKED. The owner approved deployment and the two Nginx corrections subject to the stated gates, and approved the 29 non-held description revisions in this session. No additional blanket approval is required for those same reviewed changes. Healthy deployment, fresh readable backup, unchanged plan semantics and all existing holds remain mandatory.

Production has not been changed. The current plan is approved in substance for the 144 non-held products; 90 held products remain skipped. Do not use the original plan's misleading same-style polo sentence. Re-plan immediately before applying and compare complete plan items with the reviewed plan, ignoring only createdAt.

The release must include the tracked public assets: 100 production primary images currently return 404 although their files exist locally. Recheck Nginx static roots. Do not delete or rebuild the active production `.next`. Preserve uploads, environment files, the old release and private PM2/Nginx snapshots.

Required gates: identify deployed commit and full pending diff; preserve working build/config; fresh verified DB backup; candidate build/tests; candidate browser and API smoke tests; PM2 release/rollback preparation; public-host activation checks; content update after health; tested Nginx reload; full live crawl and content/image clearance; owner-run Google submissions only afterward.
