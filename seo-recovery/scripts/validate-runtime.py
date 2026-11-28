"""Download current sitemaps and check failure responses, without sending enquiries."""
import json, pathlib, sys, urllib.request, urllib.error
origin = sys.argv[1].rstrip('/')
output = pathlib.Path(sys.argv[2]); output.mkdir(parents=True, exist_ok=True)
checks = []
paths = ['/sitemap.xml', '/sitemap-index.xml', '/robots.txt'] + ['/sitemaps/'+s+'.xml' for s in ['static','categories','products','brands','blog','locations','seo-pages-1']]
for p in paths:
    try:
        r = urllib.request.urlopen(origin+p, timeout=30)
        raw = r.read(); status = r.status
    except urllib.error.HTTPError as e:
        status, raw = e.code, e.read()
    if status == 200:
        (output / p.strip('/').replace('/', '-')).write_bytes(raw)
    checks.append({'path':p,'status':status})
print(json.dumps(checks))
