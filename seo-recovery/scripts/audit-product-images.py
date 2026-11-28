"""Check primary images for all backed-up products. Read-only, four requests at once."""
import concurrent.futures, csv, io, json, pathlib, sys, urllib.request
from PIL import Image
root=pathlib.Path(__file__).resolve().parents[2]
docs=[json.loads(l) for l in (root/'.local-backups/printkee-prod-codex-final-preflight/products.ndjson').read_text(encoding='utf-8').splitlines() if l]
def check(url):
    try:
        safe=urllib.request.quote(url,safe=':/%?=&') if hasattr(urllib.request,'quote') else url
        from urllib.parse import quote
        req=urllib.request.Request(quote(url,safe=':/%?=&'),headers={'User-Agent':'PrintkeeSEOAudit/1.0'})
        with urllib.request.urlopen(req,timeout=25) as r:
            raw=r.read(12000000); status=r.status; mime=r.headers.get('Content-Type','')
        im=Image.open(io.BytesIO(raw)); fmt=im.format; size=im.size; im.verify()
        return dict(http=status,mime=mime,image_format=fmt,width=size[0],height=size[1],valid_image=True,error='')
    except Exception as e: return dict(http='ERROR',mime='',image_format='',width='',height='',valid_image=False,error=str(e)[:180])
urls={}
for p in docs:
    u=(p.get('images') or [{}])[0].get('url','')
    if u and not u.startswith('http'): u='https://printkee.com/'+u.lstrip('/')
    urls[str(p['_id'].get('$oid',p['_id']))]=u
unique=sorted(set(urls.values())-set(['']))
prior={}
if '--retry-errors' in sys.argv:
    for r in csv.DictReader((root/'seo-recovery/PRODUCT-IMAGE-VALIDATION.csv').open(encoding='utf-8-sig')):
        if not r['error'] or r['error'].startswith('HTTP Error 404'):
            prior[r['image_url']]={k:(v=='True' if k=='valid_image' else v) for k,v in r.items() if k not in ['product_id','sku','image_url']}
    unique=[u for u in unique if u not in prior]
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
    results=dict(zip(unique,ex.map(check,unique)))
results.update(prior)
rows=[dict(product_id=str(p['_id'].get('$oid',p['_id'])),sku=p.get('sku',''),image_url=urls[str(p['_id'].get('$oid',p['_id']))],**results.get(urls[str(p['_id'].get('$oid',p['_id']))],dict(http='MISSING',mime='',image_format='',width='',height='',valid_image=False,error='No primary image'))) for p in docs]
with (root/'seo-recovery/PRODUCT-IMAGE-VALIDATION.csv').open('w',encoding='utf-8-sig',newline='') as f:
    w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
print(json.dumps(dict(products=len(rows),unique_images=len(set(urls.values())-set([''])),requests_this_run=len(unique),valid=sum(r['valid_image'] for r in rows),failures=[r for r in rows if not r['valid_image']],mime_mismatches=[r for r in rows if r['valid_image'] and not r['mime'].startswith('image/')]),indent=2))
