"""Fetch pages and compute pairwise near-duplicate similarity (word 5-shingle Jaccard on main content,
excluding header/nav/footer). Usage: python similarity.py <urls.txt> <out.csv>"""
import sys, re, html, csv, urllib.request, itertools
from concurrent.futures import ThreadPoolExecutor
UA = "Mozilla/5.0 (compatible; PrintkeeSEOAudit/1.0)"
def main_text(url):
    body = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=40).read().decode("utf-8", "replace")
    m = re.search(r"<main\b.*?</main>", body, re.S | re.I)
    b = m.group(0) if m else body
    b = re.sub(r"<(script|style|noscript|nav|header|footer)[^>]*>.*?</\1>", " ", b, flags=re.S | re.I)
    return html.unescape(re.sub(r"<[^>]+>", " ", b)).lower()
def shingles(t, k=5):
    w = re.findall(r"[a-z0-9]+", t); return set(tuple(w[i:i+k]) for i in range(max(0, len(w)-k+1)))
urls = [u.strip() for u in open(sys.argv[1]) if u.strip()]
with ThreadPoolExecutor(4) as ex: texts = list(ex.map(main_text, urls))
S = [shingles(t) for t in texts]
rows = []
for i, j in itertools.combinations(range(len(urls)), 2):
    if not S[i] or not S[j]: continue
    jac = len(S[i] & S[j]) / len(S[i] | S[j])
    if jac >= 0.3: rows.append((urls[i], urls[j], round(jac, 3)))
with open(sys.argv[2], "w", newline="") as f:
    w = csv.writer(f); w.writerow(["url_a", "url_b", "jaccard_5shingle"]); w.writerows(sorted(rows, key=lambda r: -r[2]))
best = {}
for a, b, s in rows:
    best[a] = max(best.get(a, 0), s); best[b] = max(best.get(b, 0), s)
print("pages", len(urls), "pairs>=0.3", len(rows))
for th in (0.3, 0.5, 0.7): print(f"pages with a twin >= {th}:", sum(1 for v in best.values() if v >= th))
print("main-content words:", sorted(len(t.split()) for t in texts)[::10])
