"""Acceptance checks over a crawl JSON + sitemap folder. Usage: acceptance.py <crawl.json> <sitemap-dir>"""
import json, re, glob, sys, collections
R = json.load(open(sys.argv[1], encoding="utf-8")); D = sys.argv[2]
by = {r["url"]: r for r in R}
sm = set()
for f in glob.glob(D + "/sitemaps-*.xml"): sm |= set(re.findall(r"<loc>(.*?)</loc>", open(f, encoding="utf-8").read()))
res = collections.OrderedDict(); fails = collections.defaultdict(list)
for u in sorted(sm):
    r = by.get(u)
    if not r: fails["sitemap URL not crawled"].append(u); continue
    if len(r["chain"]) > 1: fails["sitemap URL redirects"].append(u)
    if r["status"] != 200: fails["sitemap URL not 200"].append(f'{u} {r["status"]}')
    if "noindex" in r.get("meta_robots", "") or "noindex" in r.get("x_robots_tag", ""): fails["sitemap URL noindex"].append(u)
    c = (r.get("canonical") or "").rstrip("/"); f_ = r["final_url"].rstrip("/")
    if c != f_: fails["sitemap URL not self-canonical"].append(f"{u} -> {c}")
    if not r.get("h1"): fails["sitemap URL missing H1"].append(u)
    if not r.get("title"): fails["sitemap URL missing title"].append(u)
for r in R:
    hops = len(r["chain"]) - 1
    if hops > 1: fails["redirect chain > 1 hop"].append(f'{r["url"]} ({hops})')
    if r["status"] == "LOOP": fails["redirect loop"].append(r["url"])
    if hops >= 1 and r["status"] != 200: fails["redirect ends in non-200"].append(f'{r["url"]} -> {r["final_url"]} {r["status"]}')
    c = r.get("canonical")
    if r["status"] == 200 and c and c.rstrip("/") != r["final_url"].rstrip("/"):
        t = by.get(c) or by.get(c.rstrip("/")) or by.get(c + "/")
        if t and (t["status"] != 200 or "noindex" in t.get("meta_robots", "")): fails["canonical target not indexable 200"].append(f'{r["url"]} -> {c}')
    if c and "noindex" in r.get("meta_robots", "") and c.rstrip("/") != r["final_url"].rstrip("/"): fails["noindex combined with cross-canonical"].append(r["url"])
# internal links
links = collections.Counter(); bad_links = collections.defaultdict(set)
for r in R:
    if r["status"] != 200: continue
    for h in r.get("hrefs", []):
        if h.startswith("/") and not h.startswith("//"): u = "https://printkee.com" + h
        elif h.startswith("https://printkee.com"): u = h
        else: continue
        u = u.split("#")[0]
        t = by.get(u) or by.get(u.rstrip("/"))
        if t and t["status"] == 404: bad_links[u].add(r["url"])
        if t and len(t["chain"]) > 1: fails["internal link to a redirect"].append(f'{r["url"]} -> {h}')
for u, src in bad_links.items(): fails["internal link to 404"].append(f"{u} (from {len(src)} pages, e.g. {sorted(src)[0]})")
noidx = [r["final_url"] for r in R if r["status"] == 200 and "noindex" in r.get("meta_robots", "")]
print(json.dumps({"crawled": len(R), "sitemap_urls": len(sm), "status": collections.Counter(str(r["status"]) for r in R),
  "noindex_200_pages": sorted(set(noidx)), "failures": {k: (len(v), sorted(set(v))[:25]) for k, v in fails.items()}}, indent=1, ensure_ascii=False))
