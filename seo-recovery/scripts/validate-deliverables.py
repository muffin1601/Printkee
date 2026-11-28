"""Cross-check deliverable counts and queue exclusions before handoff."""
import csv,json,pathlib
root=pathlib.Path(__file__).resolve().parents[2]; out=root/'seo-recovery'
required=['PRODUCTION-DEPLOYMENT-REPORT.md','PRODUCTION-SEO-VALIDATION.csv','PRODUCT-CONTENT-READINESS.csv','INDEXED-PAGES-PROTECTION.csv','UNRESOLVED-PRODUCT-IMAGE-MISMATCHES.csv','TOP-10-URGENT-INDEXING-URLS.csv','FINAL-INDEXING-SUBMISSION-QUEUE.csv','SERVER-HEALTH-REPORT.md','ROLLBACK-VERIFICATION.md','DAILY-SEO-MONITORING.md']
assert all((out/n).is_file() and (out/n).stat().st_size for n in required)
def rows(n):return list(csv.DictReader((out/n).open(encoding='utf-8-sig',newline='')))
products=rows('PRODUCT-CONTENT-READINESS.csv');assert len(products)==len({r['product_id'] for r in products})==234
held=rows('UNRESOLVED-PRODUCT-IMAGE-MISMATCHES.csv');assert len(held)==len({r['id'] for r in held})==90
queue=rows('FINAL-INDEXING-SUBMISSION-QUEUE.csv');assert len(queue)==len({r['url'] for r in queue})==282
assert not {r['url'] for r in held}&{r['url'] for r in queue}
assert all(r['submission_status'].startswith('BLOCKED') for r in queue)
assert rows('TOP-10-URGENT-INDEXING-URLS.csv')==queue[:10]
assert rows('SECOND-INDEXING-SUBMISSION-QUEUE.csv')==queue[10:]
assert len(rows('INDEXED-PAGES-PROTECTION.csv'))==181
assert len(rows('REDIRECT-47-VALIDATION.csv'))==47 and all(r['result']=='PASS locally' for r in rows('REDIRECT-47-VALIDATION.csv'))
assert len(rows('GENUINE-404-VALIDATION.csv'))==7 and all(r['result']=='PASS locally' for r in rows('GENUINE-404-VALIDATION.csv'))
assert len(rows('PROGRAMMATIC-PAGES-DECISION.csv'))==60
coverage=rows('SOLUTION-CONTENT-COVERAGE.csv')
assert sum(r['seed_indexable']=='True' and r['has_distinct_override']=='True' for r in coverage)==31
live=rows('PRODUCTION-SEO-VALIDATION.csv');assert len(live)==580
assert all(r['http_status']!='NOT CRAWLED' for r in live)
assert sum(r['error'].startswith('HTTP Error 404') for r in rows('PRODUCT-IMAGE-VALIDATION.csv'))==100
result={'passed':True,'required_deliverables':len(required),'production_url_rows':len(live),'product_rows':len(products),'held_rows':len(held),'queue_rows':len(queue),'top_10':10,'remaining_queue':len(queue)-10,'production_changes_applied':False}
(out/'data/DELIVERABLE-VERIFICATION.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
print(json.dumps(result))
