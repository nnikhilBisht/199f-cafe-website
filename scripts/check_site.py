"""Site checks for the 199°F Cafe website, run locally and in CI.

Checks that the menu data is well formed, that the home page menu, photo showcase and
Highlights cards use the same names and prices as the menu page, that ids are unique,
every image has alt text, and that every local link, image and script path exists.

Usage: python3 scripts/check_site.py [path-to-site]   (exit code 1 if any check fails)
"""
import os, re, json, sys
from html.parser import HTMLParser
ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), ".."))
os.chdir(ROOT)
R = []
def res(name, ok, detail=""):
    R.append({"test": name, "pass": bool(ok), "detail": detail})

# ---- menu data (source of truth: the menu page bundle, copied from Zomato) ----
m = open("assets/menu-h8fiiP4E.js", encoding="utf-8").read()
a = m.index('y=[{"id":"coffee-tea"') + 2; b = m.index('];function H()') + 1
data = json.loads(m[a:b])
menu = {}
for c in data:
    for s in c["sections"]:
        for it in s["items"]:
            menu.setdefault(it["name"], []).append(it.get("price") or "")
total = sum(len(s["items"]) for c in data for s in c["sections"])
dups = [n for n, v in menu.items() if len(v) > 1]
res("Menu page: total dishes", total == 58, f"{total} dishes in {len(data)} categories")
res("Menu page: no duplicate dish names", not dups, ", ".join(dups) or "none")
res("Menu page: every dish has a price", all(p for v in menu.values() for p in v), "")
res("Menu page: every dish has a name", all(n.strip() for n in menu), "")
nodesc = [n for c in data for s in c["sections"] for it in s["items"] for n in [it["name"]] if not it.get("description")]
res("Menu page: dishes without a description (none on Zomato either)", True, f"{len(nodesc)}: " + ", ".join(nodesc))

def price_num(p):
    p = p.replace("from ", "")
    mm = re.search(r"₹(\d+)", p); return int(mm.group(1)) if mm else None

h = open("index.html", encoding="utf-8").read()
# ---- home page short menu vs menu data ----
items = re.findall(r'<span class="item-name">([^<]*)</span>(?: <span class="tag">[^<]*</span>)?<span class="item-lead" aria-hidden="true"></span><span class="item-price">([^<]*)</span>', h)
items = [(re.sub("&amp;", "&", n), p) for n, p in items]
mism = [f"{n}: home {p} / menu {menu.get(n)}" for n, p in items if n not in menu or price_num(p) != price_num(menu[n][0])]
res("Home menu: dish count", len(items) == total, f"{len(items)} on the home page, {total} on the menu page")
res("Home menu: names and prices match the menu page", not mism, "; ".join(mism) or "all 58 match")
missing = [n for n in menu if n not in dict(items)]
res("Home menu: no menu-page dish missing", not missing, ", ".join(missing) or "none")

# ---- tab counts ----
tabs = re.findall(r'id="tab-([a-z-]+)"[^>]*>[^<]*(?:&amp;[^<]*)?<sup>(\d+)</sup>', h)
bad = []
for tid, n in tabs:
    i = h.index(f'id="panel-{tid}"'); j = h.find('<div class="panel" id="panel-', i + 10); j = j if j > 0 else h.index('<div class="menu-foot">', i)
    cnt = h[i:j].count('<li class="item">')
    if cnt != int(n): bad.append(f"{tid}: label {n}, rows {cnt}")
res("Home menu: tab counts match their rows", tabs and not bad, "; ".join(bad) or ", ".join(f"{t} {n}" for t, n in tabs))
res("Home menu: categories match menu page", [t for t, _ in tabs] == [c["id"] for c in data], " / ".join(t for t, _ in tabs))

# ---- showcase + and signature prices ----
sc = re.findall(r'<figure class="sc is-dish" data-add="([^"]*)" data-price="(\d+)"><img src="([^"]*)"', h)
scbad = [f"{n} {p}" for n, p, src in sc if n not in menu or price_num(menu[n][0]) != int(p)]
res("Showcase: + buttons use menu prices", not scbad, f"{len(sc)} priced photos; " + ("; ".join(scbad) or "all match"))
unlabelled = [src for n, p, src in sc if "/illustrative/" in src and not re.search(re.escape(src) + r'[^>]*alt="Illustrative photo: ', h)]
res("Showcase: illustrative photos show a menu dish and say they are illustrative", not unlabelled, ", ".join(unlabelled) or f"{sum('/illustrative/' in x for _, _, x in sc)} illustrative photos")
sig = re.findall(r'<li class="sig-card[^"]*"( data-dish="([^"]*)")?>.*?<h3>([^<]*)</h3>.*?</li>', h, flags=re.S)
sigprice = re.findall(r'<li class="sig-card[^"]*"(?: data-dish="([^"]*)")?>(?:(?!</li>).)*?<div class="sig-price"><span>([^<]*)</span>', h, flags=re.S)
SIG = {"Cappuccino": "Cappuccino", "White sauce pasta": "White Sauce Pasta"}
sbad = []
for card in re.findall(r'<li class="sig-card.*?</li>', h, flags=re.S):
    dd = re.search(r'data-dish="([^"]*)"', card); t = re.search(r"<h3>([^<]*)</h3>", card).group(1)
    pr = re.search(r'<div class="sig-price"><span>([^<]*)</span>', card)
    if not pr: continue
    name = dd.group(1) if dd else SIG.get(t)
    p = price_num(pr.group(1).replace("From ", "from "))
    if name:
        if name not in menu or price_num(menu[name][0]) != p: sbad.append(f"{t}: card {pr.group(1)} / menu {menu.get(name)}")
    else:
        # "From" cards: lowest price of that family
        fam = {"Mojitos": "Mojito", "Pizza": "Pizza", "Chinese": None}.get(t)
        prices = [price_num(v[0]) for n, v in menu.items() if fam and fam in n] if fam else None
        if prices and min(prices) != p: sbad.append(f"{t}: card {pr.group(1)} / lowest {min(prices)}")
res("Highlights: card prices match the menu", not sbad, "; ".join(sbad) or "all priced cards match")
cards = re.findall(r'<li class="sig-card.*?</li>', h, flags=re.S)
priced = [c for c in cards if 'sig-price' in c]
res("Highlights: card count, and only menu dishes have a price", len(cards) == 17 and not sbad, f"{len(cards)} cards, {len(priced)} with a price")

# ---- HTML structure: ids, anchors, alt text ----
class P(HTMLParser):
    def __init__(s): super().__init__(); s.ids = []; s.imgs = []; s.hrefs = []; s.ext = []
    def handle_starttag(s, tag, at):
        d = dict(at)
        if "id" in d: s.ids.append(d["id"])
        if tag == "img": s.imgs.append(d)
        if tag == "a" and "href" in d: s.hrefs.append(d)
for page in ["index.html", "menu.html", "404.html"]:
    p = P(); p.feed(open(page, encoding="utf-8").read())
    dup = sorted({i for i in p.ids if p.ids.count(i) > 1})
    res(f"{page}: unique ids", not dup, ", ".join(dup) or f"{len(p.ids)} ids, no duplicates")
    noalt = [d.get("src") for d in p.imgs if "alt" not in d]
    res(f"{page}: every <img> has an alt attribute", not noalt, ", ".join(noalt) or f"{len(p.imgs)} images")
    broken = []
    for d in p.hrefs:
        href = d["href"]
        if href.startswith("#") and len(href) > 1 and href[1:] not in p.ids: broken.append(href)
        if href.startswith("./") and not href.startswith("./#"):
            f = href[2:].split("#")[0].split("?")[0] or "index.html"
            if not os.path.exists(f): broken.append(href)
        if href.startswith("http") and d.get("target") == "_blank" and "noopener" not in d.get("rel", "") and "noreferrer" not in d.get("rel", ""): broken.append("no rel: " + href)
    res(f"{page}: in-page and local links resolve", not broken, ", ".join(broken) or f"{len(p.hrefs)} static links checked (menu page header/footer are added by its script)")
    srcs = [d.get("src") for d in p.imgs if d.get("src", "").startswith("./")]
    gone = [x for x in srcs if not os.path.exists(x[2:])]
    res(f"{page}: image files exist", not gone, ", ".join(gone) or f"{len(srcs)} local images")

# ---- scripts referenced in JS/CSS ----
refs = set()
for f in ["assets/dish-photos.js", "assets/menu-photos.js", "assets/menu-hero.js", "assets/styles-BvhGAdNn.js", "assets/menu-h8fiiP4E.js"]:
    s = open(f, encoding="utf-8").read()
    refs |= set(re.findall(r'(?:\./)?photos/[A-Za-z0-9/_.-]+\.(?:webp|jpg|png)', s))
    for mm in re.findall(r'"((?:199f|illustrative)/[a-z0-9-]+\.webp)"', s): refs.add("photos/" + mm)
gone = sorted(r for r in refs if not os.path.exists(r.lstrip("./")))
res("Scripts: every photo path they use exists", not gone, ", ".join(gone) or f"{len(refs)} paths")

# ---- required files for GitHub Pages ----
need = ["index.html", "menu.html", "404.html", ".nojekyll", "robots.txt", "sitemap.xml", "brand/favicon.svg", "assets/cafe.js"]
res("Required files are present", all(os.path.exists(f) for f in need), ", ".join(f for f in need if not os.path.exists(f)) or "all present")
s404 = open("404.html", encoding="utf-8").read()
rel = re.findall(r'(?:href|src)="(\./[^"]*)"', s404)
res("404 page uses root-relative links (it is served at any depth)", not rel, ", ".join(rel) or "ok")

# ---- every outside photo is still shown somewhere ----
on_site = set(re.findall(r'photos/illustrative/([a-z0-9-]+\.webp)', h))
folder = set(os.listdir("photos/illustrative"))
res("Photos: every file in photos/illustrative is used on the home page", folder <= on_site, f"{len(folder & on_site)}/{len(folder)} used")
on199 = set(re.findall(r'photos/199f/([a-z0-9-]+\.(?:webp|jpg))', h + open("assets/menu-photos.js").read() + open("assets/styles-BvhGAdNn.js").read() + open("assets/menu-hero.js").read()))
unused = sorted(set(os.listdir("photos/199f")) - on199)
res("Photos: 199f photos not referenced (informational)", True, ", ".join(unused) or "none")

if "--json" in sys.argv:
    print(json.dumps(R, ensure_ascii=False, indent=1))
else:
    for r in R:
        print(("PASS" if r["pass"] else "FAIL") + "  " + r["test"] + (" :: " + r["detail"] if r["detail"] else ""))
failed = [r["test"] for r in R if not r["pass"]]
print(f"\n{len(R) - len(failed)} passed, {len(failed)} failed")
sys.exit(1 if failed else 0)
