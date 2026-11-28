"""Reconcile evidence and produce honest, reviewable CSVs. Never writes to production."""
import collections, csv, hashlib, html, json, pathlib, re, subprocess
from urllib.parse import urlsplit, quote, unquote
ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT/'seo-recovery'; DATA = OUT/'data'
def rd(p): return json.loads(p.read_text(encoding='utf-8-sig'))
def csvrd(p): return list(csv.DictReader(p.open(encoding='utf-8-sig', newline='')))
def write(name, rows, fields=None):
    fields = fields or list(rows[0])
    with (OUT/name).open('w',encoding='utf-8-sig',newline='') as f:
        w=csv.DictWriter(f,fieldnames=fields); w.writeheader(); w.writerows(rows)
def locs(folder):
    return set(u for p in (DATA/folder).glob('sitemaps-*.xml') for u in re.findall(r'<loc>(.*?)</loc>',p.read_text(encoding='utf-8')))
live = {r['url']:r for r in rd(DATA/'live-crawl-final-session.json')}
live.update({r['url']:r for r in rd(DATA/'live-retry-and-missing.json')})
live.update({r['url']:r for r in rd(DATA/'live-additional-final.json')})
local = {r['url']:r for r in rd(DATA/'local-crawl-final-session.json')}
local.update({r['url']:r for r in rd(DATA/'local-additional-final.json')})
master = csvrd(OUT/'seo-master-url-audit.csv')
oldplan = rd(DATA/'content-plan/plan.json'); plan = rd(DATA/'content-plan-current-production/plan.json')
plans = {i['id']:i for i in plan['items']}
products = rd(DATA/'product-index.json')
backup_products={p['_id']['$oid']:p for p in (json.loads(line) for line in (ROOT/'.local-backups/printkee-prod-codex-final-preflight/products.ndjson').read_text(encoding='utf-8').splitlines() if line)}
image_checks={p['product_id']:p for p in csvrd(OUT/'PRODUCT-IMAGE-VALIDATION.csv')}
reviews = [r for f in (DATA/'hold-review').glob('*result.json') for r in rd(f)]
assert len(reviews)==len({r['id'] for r in reviews})==90
review = {r['id']:r for r in reviews}
sm_live, sm_local = locs('live-final-sitemaps'), locs('local-final-sitemaps')
perf = {r['Top pages']:r for r in csvrd(ROOT/'seo-data/gsc-last-3-months/Pages.csv')}
def technically_ok(r):
    return bool(r and r['status']==200 and len(r['chain'])==1 and 'noindex' not in (r.get('meta_robots','')+r.get('x_robots_tag','')).lower() and r.get('canonical','').rstrip('/')==r['url'].rstrip('/'))
def metrics(u):
    p=perf.get(u,{})
    return int(p.get('Clicks') or 0), int(p.get('Impressions') or 0)
rows=[]
for p in products:
    u=p['url']; rv=review.get(p['id']); it=plans[p['id']]; lr=live.get(u,{}); ar=local.get(u,{})
    record=backup_products[p['id']]; image=(record.get('images') or [{}])[0]; check=image_checks[p['id']]
    rows.append(dict(product_id=p['id'],sku=p['sku'],url=u,current_name=p['name'],planned_name=it['after'].get('name',p['name']),
        category=p['category'],subcategory=p['subcategory'],current_description=record.get('description',{}).get('long',''),
        planned_description=it['after'].get('description.long',record.get('description',{}).get('long','')),
        current_specifications=json.dumps({'attributes':record.get('attributes',{}),'specifications':record.get('specifications',[])},ensure_ascii=False),
        current_seo_title=record.get('seo',{}).get('metaTitle',''),planned_seo_title=it['after'].get('seo.metaTitle',''),
        current_meta_description=record.get('seo',{}).get('metaDescription',''),planned_meta_description=it['after'].get('seo.metaDescription',''),
        current_image_alt=image.get('altText',''),planned_image_alt=(it['after'].get('images') or [image])[0].get('altText',''),
        primary_image_live_status=check['http'],primary_image_decodes=check['valid_image'],primary_image_live_mime=check['mime'],
        live_http=lr.get('status','NOT CRAWLED'),live_robots=lr.get('meta_robots',''),live_canonical=lr.get('canonical',''),
        live_technically_indexable=technically_ok(lr),local_http=ar.get('status','NOT CRAWLED'),local_technically_indexable=technically_ok(ar),
        content_status='HELD - manual confirmation or unapproved review resolution' if rv else 'STAGED CONTENT CANDIDATE - approved revisions; healthy deployment and live verification pending',
        content_ready_for_submission=False,prior_reviewer_content_ready=rv.get('content_ready_after','not assessed independently') if rv else 'not assessed independently',
        review_decision=rv['decision'] if rv else 'main plan',detected_problem=rv['detected_problem'] if rv else 'Production content plan not applied',
        specifications_verified='NO - conflicting or unverified fields remain' if rv and not rv['content_ready_after'] else 'record-based; no independent supplier catalogue',
        proposed_correction=rv['proposed_correction'] if rv else 'Apply approved content plan after healthy deployment, then verify live',
        image_url=rv['image_url'] if rv else ('https://printkee.com'+image.get('url','') if image.get('url','').startswith('/') else image.get('url','')),canonical_decision='preserve current product path',intentionally_excluded=False,
        indexing_submission='DO NOT SUBMIT until deployed content and live checks pass',source='current production dry-run; saved product index; current live crawl; local staging; prior review files'))
write('PRODUCT-CONTENT-READINESS.csv',rows)
manual=[]
for r in reviews:
    manual.append({k:r.get(k,'') for k in ['id','sku','url','image_url','current_name','planned_name','decision','image_observation','detected_problem','proposed_correction','owner_copy_conflict','evidence','content_ready_after']})
write('UNRESOLVED-PRODUCT-IMAGE-MISMATCHES.csv',manual)
parts=['<!doctype html><html lang="en"><meta charset="utf-8"><title>Printkee held product review</title><style>body{font:16px system-ui;max-width:1100px;margin:32px auto;padding:16px}article{border-top:1px solid #ccc;padding:24px 0;display:grid;grid-template-columns:180px 1fr;gap:24px}img{width:180px;height:180px;object-fit:contain}p{line-height:1.5}h1{font-size:26px}@media(max-width:600px){article{grid-template-columns:1fr}}</style><h1>90 held products: review before release</h1><p>Prior reviewer observations are preserved as evidence, not newly certified facts. 79 records retain content conflicts; 11 were marked ready by prior reviewers but remain held pending verification. No product in this report is in an approved submission queue. Images load from workspace assets where available; image links open the current production URL, which may return 404.</p>']
for r in reviews:
    e=lambda k:html.escape(str(r.get(k,'')))
    image_path=unquote(urlsplit(r['image_url']).path)
    img_src=quote('../frontend-next/public'+image_path,safe='/') if (ROOT/'frontend-next/public'/image_path.lstrip('/')).is_file() else r['image_url']
    parts.append(f'<article><a href="{e("image_url")}"><img loading="lazy" src="{html.escape(img_src)}" alt="Current image for {e("sku")}"></a><div><h2>{e("current_name")}</h2><p>SKU: {e("sku")} · <a href="{e("url")}">Product page</a></p><p><strong>Problem:</strong> {e("detected_problem")}</p><p><strong>Proposed correction:</strong> {e("proposed_correction")}</p><details><summary>Evidence and remaining conflicts</summary><p>{e("evidence")}</p><p>{e("owner_copy_conflict")}</p></details></div></article>')
(OUT/'MANUAL-PRODUCT-REVIEW.html').write_text('\n'.join(parts)+'</html>',encoding='utf-8')
protection=[]
for u,p in perf.items():
    c,i=metrics(u)
    if not i: continue
    lr,ar=live.get(u,{}),local.get(u,{})
    protection.append(dict(url=u,clicks=c,impressions=i,evidence_period='2026-06-29 to 2026-09-28',
        current_indexed_status='UNKNOWN - indexed-pages export not supplied',live_http=lr.get('status','NOT CRAWLED'),
        local_http=ar.get('status','NOT CRAWLED'),local_canonical=ar.get('canonical',''),local_robots=ar.get('meta_robots',''),
        protection='Preserve URL, 200, self-canonical and indexability; investigate any change before deployment',
        validation='PASS locally' if technically_ok(ar) else 'LEGACY REDIRECT - review equivalence; final response 200' if ar.get('status')==200 and len(ar.get('chain',[]))>1 else 'REVIEW REQUIRED'))
write('INDEXED-PAGES-PROTECTION.csv',protection)
validation=[]
for u in sorted(set(live)|sm_live|set(x['original_url'] for x in master)):
    r=live.get(u,{}); a=local.get(u,{})
    validation.append(dict(url=u,evidence='LIVE BEFORE DEPLOYMENT - no release applied',http_status=r.get('status','NOT CRAWLED'),
        final_url=r.get('final_url',''),redirect_chain=json.dumps(r.get('chain',[])),canonical=r.get('canonical',''),robots=r.get('meta_robots',''),
        x_robots_tag=r.get('x_robots_tag',''),title=r.get('title',''),meta_description=r.get('meta_description',''),
        h1=r.get('h1',''),structured_data_types=';'.join(r.get('jsonld_types',[])),in_live_sitemap=u in sm_live,
        in_local_candidate_sitemap=u in sm_local,live_technically_indexable=technically_ok(r),local_http=a.get('status','NOT CRAWLED'),
        product_accuracy='See PRODUCT-CONTENT-READINESS.csv; technical 200 does not prove accuracy',
        mobile='sample checks only',internal_links='local regression checks; see acceptance and untested targets',
        google_indexing_status='UNKNOWN - no current URL Inspection evidence'))
write('PRODUCTION-SEO-VALIDATION.csv',validation)
by_url={p['url']:p for p in products}
queue=[]
for u in sorted(sm_local):
    p=by_url.get(u)
    if p and p['id'] in review: continue
    if not technically_ok(local.get(u)): continue
    clicks,imp=metrics(u)
    if clicks: priority,why=1,'historical organic clicks'
    elif imp: priority,why=2,'historical impressions'
    elif p and not p['legacyEligible']: priority,why=3,'product excluded by legacy gate'
    elif any(x['original_url']==u and x['page_type'] in ['category','subcategory'] for x in master): priority,why=4,'category or subcategory'
    elif '/solutions' in u: priority,why=5,'solution page'
    elif '/new-year-2027' in u: priority,why=6,'New Year 2027'
    else: priority,why=7,'other corrected canonical page'
    queue.append(dict(url=u,priority=priority,reason=why,historical_clicks=clicks,historical_impressions=imp,
        live_technical_pass=technically_ok(live.get(u)),local_technical_pass=True,
        submission_status='BLOCKED - production deployment and final content/live verification required',
        request_indexing='NOT AUTHORIZED; no requests sent',google_indexing_status='UNKNOWN'))
queue.sort(key=lambda r:(r['priority'],-r['historical_clicks'],-r['historical_impressions'],r['url']))
write('FINAL-INDEXING-SUBMISSION-QUEUE.csv',queue)
write('TOP-10-URGENT-INDEXING-URLS.csv',queue[:10])
write('SECOND-INDEXING-SUBMISSION-QUEUE.csv',queue[10:])
variants=[]
for r in master:
    if r['classification']!='CONSOLIDATE DUPLICATE': continue
    u=r['original_url']; variants.append(dict(url=u,proposed_canonical=r['declared_canonical_after'],
        historical_clicks=metrics(u)[0],historical_impressions=metrics(u)[1],commercial_intent='commercial modifier of same product family',
        content_equivalence='same hub body, FAQs and productSource; modifier introduction differs',
        independent_requirement='No independently useful body/product selection in present implementation',
        internal_incoming_links=r['internal_incoming_links_after'],backlinks='UNAVAILABLE',keyword_rankings='no per-keyword URL ranking export supplied',
        decision='canonical to equivalent family hub; preserve crawlable 200',evidence_limit='zero historical impressions alone does not prove no value; reassess on current ranking/backlink evidence'))
write('PROGRAMMATIC-PAGES-DECISION.csv',variants)
redirects=[]; genuine=[]
for m in master:
    if m['gsc_status_2026_11_28']!='Not found (404)': continue
    u=m['original_url']; a=local.get(u,{})
    if m['classification']=='REDIRECT TO RELEVANT PAGE':
        redirects.append(dict(url=u,local_final_status=a.get('status','NOT CRAWLED'),local_final_url=a.get('final_url',''),
            local_hops=max(0,len(a.get('chain',[]))-1),live_final_status=live.get(u,{}).get('status','NOT CRAWLED'),
            live_final_url=live.get(u,{}).get('final_url',''),result='PASS locally' if a.get('status')==200 and len(a.get('chain',[]))>1 else 'FAIL',
            production_release='NOT DEPLOYED'))
    elif m['classification']=='INTENTIONAL 404/410':
        incoming=[]
        for page in local.values():
            if page['status']!=200: continue
            if any((('https://printkee.com'+h) if h.startswith('/') else h).split('#')[0]==u for h in page.get('hrefs',[])):
                incoming.append(page['url'])
        genuine.append(dict(url=u,local_status=a.get('status','NOT CRAWLED'),in_local_sitemap=u in sm_local,
            internal_link_sources=';'.join(sorted(set(incoming))),result='PASS locally' if a.get('status')==404 and u not in sm_local and not incoming else 'FAIL',
            production_release='NOT DEPLOYED'))
write('REDIRECT-47-VALIDATION.csv',redirects)
write('GENUINE-404-VALIDATION.csv',genuine)
diff=[]
for old in oldplan['items']:
    new=plans[old['id']]
    fields=[f for f in set(old['after'])|set(new['after']) if old['after'].get(f)!=new['after'].get(f)]
    if fields: diff.append(dict(id=old['id'],sku=old['sku'],held=bool(old['hold']),changed_fields=';'.join(sorted(fields)),
        before=old['after'].get('description.long',''),after=new['after'].get('description.long',''),approval='HELD - not released' if old['hold'] else 'APPROVED by owner in this session - deploy/backup gates remain'))
write('CONTENT-PLAN-APPROVAL-DIFF.csv',diff)
recon=csvrd(OUT/'URL-RECONCILIATION.csv')
summary=dict(live_urls=len(live),live_status=dict(collections.Counter(str(x['status']) for x in live.values())),
    live_sitemap=len(sm_live),local_sitemap=len(sm_local),products=len(products),local_technically_indexable_products=sum(technically_ok(local.get(x['url'])) for x in products),
    live_technically_indexable_products=sum(technically_ok(live.get(x['url'])) for x in products),held_products=len(reviews),prior_review_ready=sum(x['content_ready_after'] for x in reviews),
    nonheld_staged_candidates=len(products)-len(reviews),protected_historical_urls=len(protection),queue_candidates=len(queue),
    approved_plan_sha256=hashlib.sha256((DATA/'content-plan/plan.json').read_bytes()).hexdigest(),
    current_plan_sha256=hashlib.sha256((DATA/'content-plan-current-production/plan.json').read_bytes()).hexdigest(),
    changed_nonheld=sum(not x['held'] for x in diff),changed_held=sum(x['held'] for x in diff),
    reconciliation_rows=len(recon),available_gsc_union=sum(x['in_any_gsc_source']=='YES' for x in recon),
    original_nonindexed_rows=len(csvrd(DATA/'gsc-non-indexed-2026-11-28.csv')),
    repaired_404s=len(redirects),repaired_404s_local_pass=sum(x['result']=='PASS locally' for x in redirects),
    original_genuine_404s=len(genuine),genuine_404s_local_pass=sum(x['result']=='PASS locally' for x in genuine),
    local_status=dict(collections.Counter(str(x['status']) for x in local.values())))
(DATA/'final-evidence-summary.json').write_text(json.dumps(summary,indent=2),encoding='utf-8')
print(json.dumps(summary,indent=2))
