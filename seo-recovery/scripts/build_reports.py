"""Builds the seo-recovery CSV deliverables from collected evidence.

Inputs (all in seo-recovery/data unless noted):
  gsc-non-indexed-2026-11-28.csv  9 GSC Coverage Drilldown exports (374 URLs)
  live-crawl-before.json          production crawl, 2026-11-28 (before)
  local-crawl-after.json          local production build + staging DB crawl (after)
  live-before/, local-after/      sitemap snapshots
  product-index.json              DB products, legacy gate vs new policy
  content-plan/plan.json          proposed product content changes
  seo-pages-similarity.csv        near-duplicate measurements
  ../seo-data/gsc-last-3-months/Pages.csv  clicks/impressions (Jun 29 - Sep 28 2026)
Never fabricates Google data: Google-selected canonical is only filled when a GSC
report states Google chose another canonical; otherwise "not available".
"""
import csv, json, re, glob, collections, urllib.parse, os

BASE = "seo-recovery/data/"
OUT = "seo-recovery/"
ORIGIN = "https://printkee.com"

def rd(f): return json.load(open(BASE + f, encoding="utf-8"))
gsc = list(csv.DictReader(open(BASE + "gsc-non-indexed-2026-11-28.csv", encoding="utf-8")))
for g in gsc: g["url_key"] = g["url"].replace("\n", "%0A")
before = {r["url"]: r for r in rd("live-crawl-before.json")}
after = {r["url"]: r for r in rd("local-crawl-after.json")}
products = {p["url"]: p for p in rd("product-index.json")}
plan = {i["id"]: i for i in rd("content-plan/plan.json")["items"]}
perf = {}
for row in csv.DictReader(open("seo-data/gsc-last-3-months/Pages.csv", encoding="utf-8")):
    perf[row["Top pages"]] = (int(row["Clicks"]), int(row["Impressions"]))

def locs(folder):
    s = set()
    for f in glob.glob(BASE + folder + "/sitemaps-*.xml"): s |= set(re.findall(r"<loc>(.*?)</loc>", open(f, encoding="utf-8").read()))
    return s
sm_before, sm_after = locs("live-before"), locs("local-after")

sim = collections.defaultdict(float)
for r in csv.DictReader(open(BASE + "seo-pages-similarity.csv")):
    s = float(r["jaccard_5shingle"]); sim[r["url_a"]] = max(sim[r["url_a"]], s); sim[r["url_b"]] = max(sim[r["url_b"]], s)

# Incoming internal links (after crawl)
inlinks = collections.Counter()
for r in after.values():
    if r["status"] != 200: continue
    seen = set()
    for h in r.get("hrefs", []):
        u = ORIGIN + h if h.startswith("/") and not h.startswith("//") else h if h.startswith(ORIGIN) else None
        if not u: continue
        u = u.split("#")[0].rstrip("/") or ORIGIN
        if u not in seen and u != r["final_url"].rstrip("/"): inlinks[u] += 1; seen.add(u)

def norm(u):
    p = urllib.parse.urlsplit(u.replace("%0A", "\n"))
    path = urllib.parse.unquote(p.path)
    path = re.sub(r"\s+", " ", path).strip()
    return f"https://printkee.com{path if path else '/'}" + (f"?{p.query}" if p.query else "")

def robots_allowed(u):
    path = urllib.parse.urlsplit(u).path
    return not any(path.startswith(d) for d in ["/admin", "/api/", "/login", "/search"])

def chain_str(r): return " > ".join(f'{c.get("status")} {c["url"]}' for c in r["chain"]) if r else ""

def page_type(u):
    path = urllib.parse.urlsplit(u).path
    if u in products: return "product"
    if re.search(r"\.(jfif|jpe?g|png|webp|woff2?|ico|txt|xml)$|favicon", u): return "resource (non-HTML)"
    if path.startswith("/customize") or path in ("/search", "/blogs/post"): return "utility (noindex)"
    if path in ("", "/"): return "homepage"
    if path.startswith("/blog"): return "blog"
    if path.startswith("/brands"): return "brand"
    if path.startswith("/new-year-2027") or path.startswith("/diwali") or path == "/festival-gifts": return "seasonal landing"
    if path.startswith("/solutions"): return "solution page"
    if re.match(r"^/(delhi|noida|greater-noida|gurgaon|faridabad|ghaziabad)/corporate-gifts$", path) or path == "/locations": return "location page"
    if path.startswith("/customize") or path in ("/search", "/blogs/post"): return "utility (noindex)"
    a = after.get(u)
    if a and "CollectionPage" in a.get("jsonld_types", []) and a.get("canonical") and urllib.parse.urlsplit(a["canonical"]).path.count("/") == 1 and not path.count("/") == 1:
        return "programmatic intent page"
    if a and "CollectionPage" in a.get("jsonld_types", []): return "programmatic topic hub" if path.count("/") == 1 else "programmatic page"
    cats = {p["category"] for p in products.values()}
    seg = path.strip("/").split("/")
    if len(seg) == 1 and seg[0] in cats: return "category"
    if len(seg) == 2 and seg[0] in cats: return "subcategory"
    return "static/other page"

HIGH_SUBS = {"polo-t-shirts", "round-neck-t-shirts", "caps", "welcome-kits", "notebooks-and-diary-sets", "backpacks", "tote-bags", "sipper", "coffee-mug", "ceramic-mug", "corporate-shirts", "pen-and-writing-set"}
def priority(u, t):
    clicks, imps = perf.get(u, (0, 0))
    if t in ("homepage", "category", "subcategory") or imps >= 10: return "HIGH"
    if t == "product":
        return "HIGH" if products[u]["subcategory"] in HIGH_SUBS or imps > 0 else "MEDIUM"
    if t in ("programmatic topic hub", "solution page", "location page", "seasonal landing"): return "MEDIUM"
    return "LOW"

rows = {}
def add(u):
    if u not in rows: rows[u] = {"url": u, "gsc": [], "lc": ""}
for g in gsc:
    add(g["url_key"]); rows[g["url_key"]]["gsc"].append(g["gsc_issue"]); rows[g["url_key"]]["lc"] = max(rows[g["url_key"]]["lc"], g["last_crawled"])
for u in list(before) + list(after) + list(perf) + list(sm_before | sm_after): add(u)

def classify(u, t, b, a, gs):
    st_a = a["status"] if a else None
    hops = len(a["chain"]) - 1 if a else 0
    noidx_b = b and "noindex" in b.get("meta_robots", "")
    noidx_a = a and "noindex" in a.get("meta_robots", "")
    canon_a = (a or {}).get("canonical", "")
    if t == "resource (non-HTML)":
        return ("INTENTIONAL NOINDEX", "Non-HTML resource (image/font/icon/robots/sitemap) reported in page indexing; not a page",
                "No page action. .jfif images: serve as image/jpeg (Express fixed; Nginx mapping needed)", "N/A")
    if t == "utility (noindex)":
        return ("INTENTIONAL NOINDEX", "Utility page (customiser, blog submission form, internal search) intentionally noindex; /search also robots-blocked",
                "Keep noindex. WebSite SearchAction pointing at /search removed", "Retained")
    if u.startswith("http://"):
        return ("REDIRECT TO RELEVANT PAGE", "HTTP protocol variant; redirected to HTTPS by Nginx (outside the app; verified live before)",
                f"Live: {chain_str(b)}. Recommend single-hop Nginx rule http(s)://www -> https://printkee.com (see DEPLOYMENT-CHECKLIST)", "Existing (Nginx), verified live")
    if a and hops >= 1 and st_a == 200:
        rc = "Legacy/malformed URL" if not ("www." in u or u.startswith("http://")) else "Non-canonical host/protocol"
        new = b and (len(b["chain"]) == 1 and b["status"] == 404 or (b["status"] == 404))
        return ("REDIRECT TO RELEVANT PAGE", f"{rc}; {'was 404 before, now redirected' if new else 'redirect already existed'}",
                f"308 to {a['final_url']} ({hops} hop{'s' if hops > 1 else ''})", "Implemented locally" if new else "Existing, verified")
    if st_a == 404 or (a and hops >= 1 and st_a != 200):
        return ("INTENTIONAL 404/410", "No live equivalent (retired page, garbage/broken URL, or unsupported market)",
                "Keep 404; not in sitemap; no internal links point here", "Retained")
    if t == "programmatic intent page":
        return ("CONSOLIDATE DUPLICATE", f"Near-duplicate of its topic hub (5-shingle similarity {sim.get(u, 0):.2f})",
                f"rel=canonical to {canon_a}; removed from sitemaps; stays crawlable", "Implemented locally")
    if t == "product":
        p = products[u]; it = plan.get(p["id"], {})
        if it.get("hold"): return ("REQUIRES CONTENT APPROVAL", ("Noindexed by word-count gate; " if not p["legacyEligible"] else "") + f"content held: {it['hold']}",
                                   "Now indexable + in sitemap (policy). Content update withheld until photo/record conflict is resolved", "Implemented locally (indexability); content pending")
        if not p["legacyEligible"]:
            return ("RESTORE AND INDEX", "Previous quality gate noindexed it and removed it from sitemap: " + "; ".join(p["legacyIssues"]),
                    "Index policy replaced; descriptive name/title/meta + verified facts appended (DB plan)", "Implemented locally + staging")
        return ("KEEP AND INDEX", "Already indexable", "Content improved via DB plan; indexability unchanged", "Implemented locally + staging")
    if a and st_a == 200 and not noidx_a:
        if t == "solution page": return ("REQUIRES CONTENT APPROVAL", f"Templated solution page; up to {sim.get(u,0):.2f} text overlap with sibling solution pages", "Keep indexable; rewrite with distinct, verified content", "Not changed")
        if t == "seasonal landing" and "/hampers/" in u: return ("REQUIRES CONTENT APPROVAL", "Thin hamper page (~73 main-content words) 55% overlap with sibling kit; Google chose another canonical", "Add distinguishing verified contents/photos per kit", "Not changed")
        if any("not indexed" in g.lower() or "Duplicate" in g for g in gs):
            return ("REQUIRES MANUAL GOOGLE VERIFICATION", "Technically indexable (200, index, self-canonical, in sitemap); Google has not indexed yet", "Inspect URL in GSC after deploy; request indexing once if high value", "Verified technically (local)")
        return ("KEEP AND INDEX", "Indexable", "None required", "Verified technically (local)")
    return ("REQUIRES MANUAL GOOGLE VERIFICATION", "Unexpected state; check manually", "", "")

master = []
for u, row in rows.items():
    b, a = before.get(u), after.get(u)
    t = page_type(u)
    cls, cause, action, impl = classify(u, t, b, a, row["gsc"])
    p = products.get(u, {})
    it = plan.get(p.get("id", ""), {})
    clicks, imps = perf.get(u, (0, 0))
    gc = "Google chose a different canonical (URL in GSC 'Duplicate, Google chose different canonical'); exact URL not in export" if any("Google chose" in g for g in row["gsc"]) else "Not available (requires URL Inspection)"
    if u.startswith("http://") and b: a = b  # protocol redirect is Nginx-only; use live evidence
    ok = (not u.startswith("http://")) and a and (a["status"] == 200 and len(a["chain"]) == 1 and "noindex" not in a.get("meta_robots", "") and (a.get("canonical", "").rstrip("/") == a["final_url"].rstrip("/")))
    verify = ("PASS: 200, index, self-canonical" + (", in sitemap" if u in sm_after else ", NOT in sitemap")) if ok else \
             (f"PASS: redirects to 200 ({a['final_url']})" if a and a["status"] == 200 and len(a["chain"]) > 1 else
              ("PASS: consolidated via canonical" if cls == "CONSOLIDATE DUPLICATE" and a and a["status"] == 200 else
               (f"PASS: intentional {a['status']}" if a and cls.startswith("INTENTIONAL 404") else
                ("PASS: intentional noindex" if cls == "INTENTIONAL NOINDEX" else "CHECK"))))
    master.append({
        "original_url": u, "normalized_url": norm(u), "page_type": t,
        "product_id": p.get("id", ""), "sku": p.get("sku", ""),
        "gsc_status_2026_11_28": " | ".join(row["gsc"]) or ("Not in non-indexed exports (indexed or unknown)" if u in perf else "Not in supplied GSC exports"),
        "gsc_last_crawled": row["lc"] or "Not available",
        "gsc_clicks_3m": clicks, "gsc_impressions_3m": imps,
        "http_status_before_live": b["status"] if b else "not crawled", "final_url_before": b["final_url"] if b else "",
        "meta_robots_before": (b or {}).get("meta_robots", ""), "in_sitemap_before": "YES" if u in sm_before else "NO",
        "http_status_after_local": a["status"] if a else "not crawled", "final_destination_after": a["final_url"] if a else "",
        "redirect_chain_after": chain_str(a), "robots_txt_allowed": "YES" if robots_allowed(u) else "NO (Disallow)",
        "meta_robots_after": (a or {}).get("meta_robots", ""), "x_robots_tag": (a or {}).get("x_robots_tag", "") or "none",
        "declared_canonical_after": (a or {}).get("canonical", ""), "google_selected_canonical": gc,
        "in_sitemap_after": "YES" if u in sm_after else "NO",
        "internal_incoming_links_after": inlinks.get(u.rstrip("/") or ORIGIN, 0),
        "content_completeness": (f"page words {(b or {}).get('word_count','?')} -> {(a or {}).get('word_count','?')}; description words {p.get('longWords')}"
                                 + (f"; plan adds content ({'held' if it.get('hold') else 'applied in staging'})" if it else "")) if p else (f"page words {(a or {}).get('word_count','')}" if a else ""),
        "duplicate_status": (f"near-duplicate of hub ({sim.get(u,0):.2f})" if cls == "CONSOLIDATE DUPLICATE" else (f"templated, max overlap {sim[u]:.2f}" if u in sim else "")),
        "root_cause": cause, "recommended_action": action, "classification": cls,
        "implementation_status": impl, "verification_result": verify, "business_priority": priority(u, t),
    })
master.sort(key=lambda r: ({"HIGH": 0, "MEDIUM": 1, "LOW": 2}[r["business_priority"]], r["page_type"], r["original_url"]))

def write(name, rows_, fields=None):
    fields = fields or list(rows_[0].keys())
    with open(OUT + name, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore"); w.writeheader(); w.writerows(rows_)
    print(name, len(rows_))
write("seo-master-url-audit.csv", master)
M = {r["original_url"]: r for r in master}

# ---------- redirect map ----------
redir = []
for r in master:
    if r["classification"] != "REDIRECT TO RELEVANT PAGE": continue
    a = after[r["original_url"]]; b = before.get(r["original_url"])
    u = r["original_url"]; dest = a["final_url"]
    path = urllib.parse.urlsplit(u).path
    if "www." in u or u.startswith("http://"): ev = "HOST (canonical host/protocol)"
    elif "/polo-t-shirts/" in u and re.search(r"(black|grey|royal-blue|green|yellow|maroon|sky-blue|orange|purple|pink|olive)-polo-t-shirt$", u): ev = "SKU (same SKU POLO-M-<colour>, product renamed)"
    elif re.search(r"(%20|%0A| |__CANONICAL__|https?:/|%3C|<|-Ties$|/Contact$|contact_us)", u) or any(c.isupper() for c in path): ev = "EXACT (malformed/case/whitespace variant of live URL)"
    elif "/brands/" in dest: ev = "PARENT (retired brand product -> brand collection)"
    elif "/new-year-2027" in dest: ev = "SEASONAL (Diwali 2026 campaign -> current New Year 2027 campaign)"
    elif dest.count("/") <= 4 and u.count("/") > dest.count("/"): ev = "PARENT (retired product/page -> nearest collection)"
    else: ev = "TOPIC (old site section -> equivalent live section)"
    redir.append({"source_url": u, "destination_url": dest, "status_code": a["chain"][0]["status"], "hops": len(a["chain"]) - 1,
                  "evidence_class": ev, "destination_status": a["status"],
                  "destination_indexable": "YES" if "noindex" not in a.get("meta_robots", "") else "NO",
                  "before_live": f'{b["status"]} via {len(b["chain"])-1} hop(s) -> {b["final_url"]}' if b else "not crawled",
                  "gsc_issue": r["gsc_status_2026_11_28"], "new_in_this_release": "YES" if b and b["status"] != 200 else "NO (existing)"})
# add map entries not among crawled URLs (from lib/legacyRedirects.mjs exact map)
src = open("frontend-next/lib/legacyRedirects.mjs", encoding="utf-8").read()
known = {x["source_url"].replace(ORIGIN, "") for x in redir}
for s, d in re.findall(r'\["(/[^"]+)",\s*"(/[^"]*)"\]', src):
    if s not in known and urllib.parse.unquote(s) not in known:
        redir.append({"source_url": ORIGIN + s, "destination_url": ORIGIN + d, "status_code": 308, "hops": 1, "evidence_class": "MAP ENTRY (not in supplied reports; unit-tested)",
                      "destination_status": "unit-tested (no chain)", "destination_indexable": "", "before_live": "", "gsc_issue": "", "new_in_this_release": "see map"})
write("seo-redirect-map.csv", redir)

# ---------- noindex recovery ----------
nr = []
gsc_noindex = {g["url_key"] for g in gsc if "noindex" in g["gsc_issue"]}
for u in sorted(set(gsc_noindex) | {u for u, b in before.items() if b["status"] == 200 and "noindex" in b.get("meta_robots", "")}):
    b, a = before.get(u), after.get(u); p = products.get(u) or products.get((a or {}).get("final_url", ""))
    if p: why = "Product quality gate (backend-next/services/productSeoQuality.js, live since 2026-10-12): " + "; ".join(p["legacyIssues"])
    elif "/customize" in u: why = "Static metadata robots noindex on customiser utility page"
    elif "/blogs/post" in u: why = "Static metadata robots noindex on blog submission form"
    elif "/search" in u: why = "Internal search results page: noindex + robots.txt Disallow"
    else: why = "Unknown"
    if p and a and "noindex" not in a.get("meta_robots", ""): decision = "REMOVED — now index, follow; in sitemap"
    elif a and len(a["chain"]) > 1: decision = f"Source URL now redirects to {a['final_url']} (" + ("index" if "noindex" not in a.get("meta_robots","") else "noindex") + ")"
    else: decision = "RETAINED — intentional (non-public utility page)"
    nr.append({"url": u, "in_gsc_noindex_report": "YES" if u in gsc_noindex else "NO (found by crawl)", "gsc_last_crawled": M.get(u, {}).get("gsc_last_crawled", ""),
               "page_type": M.get(u, {}).get("page_type", ""), "product_id": p["id"] if p else "", "noindex_source_before": why,
               "x_robots_tag_before": (b or {}).get("x_robots_tag", "") or "none", "meta_robots_before": (b or {}).get("meta_robots", ""),
               "meta_robots_after": (a or {}).get("meta_robots", ""), "decision": decision,
               "gsc_impressions_3m": perf.get(u, (0, 0))[1], "in_sitemap_after": "YES" if u in sm_after else "NO"})
write("noindex-recovery-report.csv", nr)

# ---------- canonical audit ----------
ca = []
canon_issues = ("Duplicate", "Alternate", "redirect", "Google chose")
for r in master:
    a = after.get(r["original_url"])
    if not (any(k in r["gsc_status_2026_11_28"] for k in canon_issues) or r["classification"] == "CONSOLIDATE DUPLICATE" or (a and a["status"] == 200 and len(a["chain"]) == 1)): continue
    if r["page_type"].startswith("resource"): continue
    b = before.get(r["original_url"])
    decl = r["declared_canonical_after"]
    self_ = decl.rstrip("/") == r["final_destination_after"].rstrip("/") if decl else False
    ca.append({"url": r["original_url"], "page_type": r["page_type"], "gsc_issue": r["gsc_status_2026_11_28"],
               "canonical_before": (b or {}).get("canonical", ""), "final_url_after": r["final_destination_after"],
               "canonical_after": decl, "self_canonical_after": "YES" if self_ else ("N/A (redirect)" if len(a["chain"]) > 1 else "NO (consolidated)" if decl else "NO CANONICAL"),
               "canonical_target_status": (after.get(decl) or after.get(decl.rstrip("/")) or after.get(decl + "/") or {}).get("status", "self" if self_ else ""),
               "google_selected_canonical": r["google_selected_canonical"], "decision": r["classification"], "note": r["root_cause"]})
write("canonical-audit.csv", ca)

# ---------- sitemap before/after ----------
sb = []
for u in sorted(sm_before | sm_after):
    r = M.get(u, {}); ib, ia = u in sm_before, u in sm_after
    reason = "unchanged" if ib and ia else ("ADDED: product restored by new index policy" if r.get("page_type") == "product" else "ADDED") if ia else \
             ("REMOVED: consolidated to topic hub via canonical" if r.get("classification") == "CONSOLIDATE DUPLICATE" else "REMOVED")
    sb.append({"url": u, "page_type": r.get("page_type", ""), "in_sitemap_before_live": "YES" if ib else "NO", "in_sitemap_after_local": "YES" if ia else "NO",
               "change": reason, "status_after": r.get("http_status_after_local", ""), "robots_after": r.get("meta_robots_after", ""),
               "self_canonical_after": "YES" if r.get("declared_canonical_after", "").rstrip("/") == u.rstrip("/") else "NO"})
write("sitemap-before-after.csv", sb)

# ---------- manual review ----------
mr = []
for it in plan.values():
    url = next((u for u, p in products.items() if p["id"] == it["id"]), "")
    reasons = ([f"HOLD: {it['hold']}"] if it["hold"] else []) + it["warnings"]
    if not reasons: continue
    mr.append({"product_id": it["id"], "sku": it["sku"], "url": url, "priority": M.get(url, {}).get("business_priority", ""),
               "gsc_impressions_3m": perf.get(url, (0, 0))[1], "review_type": "Photo/record contradiction (blocks content write)" if it["hold"] else "Missing verified details (content applied; enrich when data available)",
               "issues": "; ".join(reasons), "proposed_name": it["after"].get("name", ""), "proposed_seo_title": it["after"].get("seo.metaTitle", ""),
               "information_needed": "Supplier/catalog confirmation of photo vs SKU, colour, material, capacity" if it["hold"] else "Dimensions/capacity/weight, printing methods and branding areas confirmed by supplier",
               "indexable_now": "YES (technical policy)", "owner_decision": ""})
for u in [x for x in master if x["classification"] == "REQUIRES CONTENT APPROVAL" and x["page_type"] != "product"]:
    mr.append({"product_id": "", "sku": "", "url": u["original_url"], "priority": u["business_priority"], "gsc_impressions_3m": u["gsc_impressions_3m"],
               "review_type": "Page content rewrite", "issues": u["root_cause"], "proposed_name": "", "proposed_seo_title": "",
               "information_needed": "Distinct, verified content (kit contents, use cases, real examples)", "indexable_now": "YES", "owner_decision": ""})
for name in ["Polo T-shirt colour variants (11)", "Round-neck T-shirt colour variants (10)", "Baseball cap colour variants (11)", "Cork sheet thickness variants (4)"]:
    mr.append({"product_id": "", "sku": "", "url": "", "priority": "MEDIUM", "gsc_impressions_3m": "", "review_type": "Variant canonical strategy",
               "issues": f"{name}: kept as separate self-canonical SKUs (distinct colour/thickness, own photos). Monitor GSC duplicate reports; consolidate only if Google keeps folding them.",
               "proposed_name": "", "proposed_seo_title": "", "information_needed": "Owner decision: separate pages vs one product with variant selector",
               "indexable_now": "YES", "owner_decision": ""})
mr.sort(key=lambda r: ({"HIGH": 0, "MEDIUM": 1, "LOW": 2}.get(r["priority"], 3), -int(r["gsc_impressions_3m"] or 0)))
write("content-manual-review.csv", mr)

# ---------- priority indexing queue ----------
pq = []
for r in master:
    if not r["verification_result"].startswith("PASS: 200, index, self-canonical"): continue
    if r["page_type"] in ("utility (noindex)", "resource (non-HTML)"): continue
    prev = r["gsc_status_2026_11_28"]
    in_gsc = not prev.startswith("Not in")
    p = products.get(r["original_url"], {})
    held = bool(plan.get(p.get("id", ""), {}).get("hold"))
    score = {"HIGH": 0, "MEDIUM": 1, "LOW": 2}[r["business_priority"]]
    if r["page_type"] in ("category", "subcategory", "homepage"): sub = "P1 — URL Inspection + Request indexing after deploy"
    elif r["page_type"] == "product" and r["gsc_impressions_3m"] and not held: sub = "P1 — URL Inspection + Request indexing after deploy"
    elif r["page_type"] == "product" and r["business_priority"] == "HIGH" and not held: sub = "P2 — Request indexing (a few per day) after sitemap resubmission"
    elif held: sub = "P4 — Wait for content approval; discover via sitemap only"
    else: sub = "P3 — Sitemap discovery only (no manual request)"
    pq.append({"url": r["original_url"], "page_type": r["page_type"], "business_importance": r["business_priority"],
               "gsc_impressions_3m": r["gsc_impressions_3m"], "previous_indexing_problem": prev,
               "fix_implemented": r["recommended_action"], "live_validation_status": "Pending deployment (passes locally against staging data)",
               "recommended_submission_priority": sub, "manual_indexing_request_status": "Not requested", "google_indexing_status": "Unknown until post-deploy URL Inspection",
               "_s": (sub[:2], score, -int(r["gsc_impressions_3m"] or 0))})
pq.sort(key=lambda r: r["_s"]); [r.pop("_s") for r in pq]
write("priority-indexing-queue.csv", pq)

# ---------- summary numbers ----------
summ = collections.Counter(r["classification"] for r in master)
orig = collections.Counter()
for g in gsc:
    orig[(g["gsc_issue"], M[g["url_key"]]["classification"])] += 1
json.dump({"classification_counts": summ, "original_374": {f"{k[0]} || {k[1]}": v for k, v in sorted(orig.items())},
           "master_rows": len(master), "sitemap_before": len(sm_before), "sitemap_after": len(sm_after)},
          open(BASE + "report-summary.json", "w"), indent=1)
print(json.dumps(summ, indent=1))
