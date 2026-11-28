"""Polite read-only crawler: records status, redirect chain, robots meta, X-Robots-Tag, canonical,
title, H1, visible word count and internal links for each URL. Usage:
  python live_crawl.py <urls.txt> <out.json> [--origin https://printkee.com] [--workers 4]
"""
import sys, json, re, time, html, argparse
import urllib.request, urllib.error, urllib.parse
from concurrent.futures import ThreadPoolExecutor

UA = "Mozilla/5.0 (compatible; PrintkeeSEOAudit/1.0; +https://printkee.com)"

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k): return None
opener = urllib.request.build_opener(NoRedirect)

def attr(tag, name):
    m = re.search(name + r'\s*=\s*["\']([^"\']*)["\']', tag, re.I)
    return html.unescape(m.group(1)) if m else ""

def parse(body):
    out = {}
    metas = re.findall(r"<meta\b[^>]*>", body, re.I)
    out["meta_robots"] = ";".join(attr(m, "content") for m in metas if re.search(r'name=["\'](robots|googlebot)["\']', m, re.I))
    links = re.findall(r"<link\b[^>]*>", body, re.I)
    out["canonical"] = next((attr(l, "href") for l in links if re.search(r'rel=["\']canonical["\']', l, re.I)), "")
    t = re.search(r"<title[^>]*>(.*?)</title>", body, re.I | re.S); out["title"] = html.unescape(t.group(1).strip()) if t else ""
    out["meta_description"] = next((attr(m, "content") for m in metas if re.search(r'name=["\']description["\']', m, re.I)), "")
    h1 = re.findall(r"<h1[^>]*>(.*?)</h1>", body, re.I | re.S)
    out["h1"] = " | ".join(re.sub(r"<[^>]+>", "", h).strip() for h in h1)[:200]
    main = re.sub(r"<(script|style|noscript)[^>]*>.*?</\1>", " ", body, flags=re.I | re.S)
    text = html.unescape(re.sub(r"<[^>]+>", " ", main))
    out["word_count"] = len(text.split())
    out["hrefs"] = sorted(set(h for h in re.findall(r'<a\b[^>]*href=["\']([^"\'#]+)', body, re.I)))
    out["jsonld_types"] = sorted(set(re.findall(r'"@type"\s*:\s*"([A-Za-z]+)"', " ".join(re.findall(r'<script[^>]*application/ld\+json[^>]*>(.*?)</script>', body, re.S)))))
    out["not_found_markers"] = bool(re.search(r"(page|product|category|subcategory) not found|404", out["title"], re.I))
    return out

LOCAL = None  # e.g. "http://127.0.0.1:3099": map printkee.com URLs to a local server

def target(cur):
    """Returns (request_url, host_header) honouring --local."""
    if not LOCAL: return cur, None
    m = re.match(r"^https?://((?:www\.)?printkee\.com)(.*)$", cur)
    if not m: return cur, None
    return LOCAL + (m.group(2) or "/"), m.group(1)

def fetch(url, max_hops=6):
    chain, cur = [], url
    for _ in range(max_hops):
        try:
            req_url, host = target(cur)
            safe = urllib.parse.quote(req_url, safe=":/?=&%#~+@!$,;'()*[]")
            headers = {"User-Agent": UA, "Accept": "text/html,*/*"}
            if host: headers["Host"] = host
            req = urllib.request.Request(safe, headers=headers)
            t0 = time.time()
            try:
                r = opener.open(req, timeout=40); status = r.status; headers = r.headers; body = r.read(3_000_000)
            except urllib.error.HTTPError as e:
                status, headers = e.code, e.headers; body = e.read(3_000_000) if status < 300 or status >= 400 else b""
            ms = int((time.time() - t0) * 1000)
            chain.append({"url": cur, "status": status, "ms": ms})
            if 300 <= status < 400 and headers.get("Location"):
                loc = headers["Location"]
                if LOCAL and loc.startswith(LOCAL): loc = "https://printkee.com" + loc[len(LOCAL):]
                cur = urllib.parse.urljoin(cur, loc); continue
            res = {"url": url, "status": status, "final_url": cur, "chain": chain,
                   "x_robots_tag": headers.get("X-Robots-Tag", ""), "content_type": headers.get("Content-Type", "")}
            if "html" in res["content_type"]:
                res.update(parse(body.decode("utf-8", "replace")))
            return res
        except Exception as e:
            chain.append({"url": cur, "error": str(e)[:200]})
            return {"url": url, "status": "ERR", "final_url": cur, "chain": chain, "error": str(e)[:200]}
    return {"url": url, "status": "LOOP", "final_url": cur, "chain": chain}

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("urls"); ap.add_argument("out")
    ap.add_argument("--workers", type=int, default=4); ap.add_argument("--local", default=None); a = ap.parse_args()
    LOCAL = a.local
    urls = [u.rstrip("\r\n") for u in open(a.urls, encoding="utf-8") if u.strip()]
    with ThreadPoolExecutor(a.workers) as ex: results = list(ex.map(fetch, urls))
    json.dump(results, open(a.out, "w", encoding="utf-8"), indent=1)
    from collections import Counter
    print(len(results), Counter(str(r["status"]) for r in results))
