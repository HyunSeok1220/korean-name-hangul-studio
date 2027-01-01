#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# NOTE(2027-01-01): 허브가 72종(게임 19종 추가)으로 늘어 이 53종 기준 검증은 과거 기록용입니다.
#   현재 기준 검증은 games/tests/verify_games_72.py 를 사용하세요.
"""2-Pass Playwright verification for 「오이 도구함」 hub after 2027-01 additions (51 → 53 apps).

Usage:
  python3 github-repos/korean-name-hangul-studio/hub/tests/verify_hub_53.py

Checks
  · hub meta/title/hero/JSON-LD/counts updated to 53 (was 51), category chips 11/18/7/4/4/9
  · 53 cards, new cards `yearend-tax-2027` (life) and `smart-service-2027` (office)
  · new card links resolve (HTTP 200) and each app page loads without console errors
  · search '연말정산' / '스마트서비스' → 1 result each; life chip → 11; office chip → 18; clear → 53
  · sitemap.xml = 83 URLs incl. both new locs (lastmod 2027-01-01), no duplicate loc
  · Pass 1 Mobile 390x844 and Pass 2 Desktop 1440x900: overflow 0, console errors 0,
    external requests 0, screenshots
"""
import os
import re
import json

os.environ["LD_LIBRARY_PATH"] = (
    "/workspace/.libs/root/usr/lib/x86_64-linux-gnu:/workspace/.libs/root/lib/x86_64-linux-gnu:"
    + os.environ.get("LD_LIBRARY_PATH", "")
)

from playwright.sync_api import sync_playwright  # noqa: E402

HUB_DIR = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
REPO_DIR = os.path.abspath(os.path.join(HUB_DIR, ".."))
WORKSPACE = os.path.abspath(os.path.join(REPO_DIR, "..", ".."))
SHOT_DIR = os.path.join(WORKSPACE, "tool-results", "gov-2027-apps", "hub-53")
os.makedirs(SHOT_DIR, exist_ok=True)

LAYOUT_JS = r"""() => {
  const vw = window.innerWidth;
  const doc = document.documentElement;
  const overflow = doc.scrollWidth - vw;
  const isClipped = (el) => {
    let p = el.parentElement;
    while (p && p !== document.documentElement) {
      const cs = getComputedStyle(p);
      const ox = cs.overflowX;
      if (ox === 'hidden' || ox === 'clip' || ox === 'auto' || ox === 'scroll') return true;
      p = p.parentElement;
    }
    return false;
  };
  const offenders = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if ((r.right > vw + 1 || r.left < -1) && !isClipped(el)) {
      offenders.push({tag: el.tagName, id: el.id, cls: String(el.className || '').slice(0, 48), left: Math.round(r.left), right: Math.round(r.right)});
    }
  }
  return {overflow: overflow, count: offenders.length, offenders: offenders.slice(0, 8)};
}"""

RESULTS = []


def check(name, cond, detail=""):
    ok = bool(cond)
    RESULTS.append({"name": name, "ok": ok, "detail": ("" if ok else str(detail))})
    print(("  PASS  " if ok else "  FAIL  ") + name + ("" if ok else "  :: " + str(detail)))
    return ok


class PageProbe:
    def __init__(self, page, origin):
        self.page = page
        self.origin = origin
        self.console_errors = []
        self.page_errors = []
        self.bad_responses = []
        self.requests = []
        page.on("console", lambda m: self.console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: self.page_errors.append(str(e)))
        page.on("response", lambda r: self.bad_responses.append("%s %s" % (r.status, r.url)) if r.status >= 400 else None)
        page.on("request", lambda r: self.requests.append(r.url))

    def external_requests(self):
        return [u for u in self.requests if not (u.startswith(self.origin) or u.startswith("data:") or u.startswith("blob:"))]


def static_checks():
    print("\n[Static] hub source + sitemap")
    html = open(os.path.join(HUB_DIR, "index.html"), encoding="utf-8").read()
    check("title says 53종", "무료 웹앱 53종" in html and "무료 웹앱 51종" not in html, "title/meta")
    check("no remaining '51' app-count tokens", ("51종" not in html) and ("51 APPS" not in html) and ("51개" not in html) and ('"numberOfItems": 51' not in html), "51 tokens")
    lds = re.findall(r'<script type="application/ld\+json">(.*?)</script>', html, re.S)
    ok_ld = True
    itemlist = None
    for ld in lds:
        try:
            o = json.loads(ld)
        except Exception as e:
            ok_ld = False
            print("json-ld error", e)
        if isinstance(o, dict) and "@graph" in o:
            for node in o["@graph"]:
                if node.get("@type") == "ItemList":
                    itemlist = node
    check("JSON-LD parses", ok_ld and len(lds) >= 1, len(lds))
    check("ItemList numberOfItems 53", itemlist and itemlist["numberOfItems"] == 53, itemlist and itemlist["numberOfItems"])
    check("ItemList entries 53 & positions 1..53", itemlist and len(itemlist["itemListElement"]) == 53 and [x["position"] for x in itemlist["itemListElement"]] == list(range(1, 54)), "positions")
    names53 = itemlist["itemListElement"][-1]["item"]["name"] if itemlist else ""
    names52 = itemlist["itemListElement"][-2]["item"]["name"] if itemlist else ""
    check("ItemList 52=연말정산, 53=스마트서비스", ("연말정산" in names52) and ("스마트서비스" in names53), (names52, names53))
    cards = re.findall(r'<article class="card" data-cat="([^"]+)" data-slug="([^"]+)"', html)
    check("53 cards in grid", len(cards) == 53, len(cards))
    from collections import Counter
    cnt = Counter(c for c, _ in cards)
    check("category counts 18/11/9/7/4/4", cnt == {"office": 18, "life": 11, "util": 9, "media": 7, "family": 4, "mind": 4}, dict(cnt))
    slugs = [s for _, s in cards]
    check("new slugs present", "yearend-tax-2027" in slugs and "smart-service-2027" in slugs, slugs[:3])
    check("new card categories", ("life", "yearend-tax-2027") in cards and ("office", "smart-service-2027") in cards, "cat")
    check("new card links", ('href="../yearend-tax-2027/"' in html) and ('href="../smart-service-2027/"' in html), "href")

    sm = open(os.path.join(REPO_DIR, "sitemap.xml"), encoding="utf-8").read()
    locs = re.findall(r"<loc>(.*?)</loc>", sm)
    check("sitemap 83 URLs", sm.count("<url>") == 83 and len(locs) == 83, (sm.count("<url>"), len(locs)))
    check("sitemap no duplicate loc", len(set(locs)) == len(locs), len(locs) - len(set(locs)))
    check("sitemap has both new URLs", any(u.endswith("/yearend-tax-2027/") for u in locs) and any(u.endswith("/smart-service-2027/") for u in locs), "new loc")
    hub_block = re.search(r"<loc>[^<]*/hub/</loc>\s*<lastmod>([^<]+)</lastmod>", sm)
    check("sitemap hub lastmod 2027-01-01", hub_block and hub_block.group(1) == "2027-01-01", hub_block and hub_block.group(1))
    new_block = re.search(r"<loc>[^<]*/yearend-tax-2027/</loc>\s*<lastmod>([^<]+)</lastmod>", sm)
    check("sitemap new URL lastmod 2027-01-01", new_block and new_block.group(1) == "2027-01-01", new_block and new_block.group(1))


def run_pass(browser, label, viewport, dsf, mobile):
    print("\n=== %s ===" % label)
    ctx = browser.new_context(viewport=viewport, device_scale_factor=dsf, has_touch=mobile, is_mobile=mobile)
    page = ctx.new_page()
    origin = "http://127.0.0.1"
    # probe after navigation origin known
    probe = PageProbe(page, origin)
    page.goto(HUB_URL, wait_until="load")
    page.wait_for_timeout(400)

    check("%s title 53종" % label, "무료 웹앱 53종" in page.title(), page.title())
    check("%s hero h1 53" % label, "무료 도구 53" in page.inner_text("#heroTitle"), page.inner_text("#heroTitle"))
    check("%s hero tag 53 APPS" % label, "53 APPS" in page.inner_text(".hero-tags"), page.inner_text(".hero-tags"))
    stat = page.inner_text(".hb-stat .stat-row")
    check("%s stat dd 53" % label, "53" in stat, stat.replace("\n", " "))
    check("%s all chip 53" % label, page.inner_text('.chip[data-cat="all"] .n') == "53", page.inner_text('.chip[data-cat="all"] .n'))
    counts = {c: page.inner_text('.chip[data-cat="%s"] .n' % c) for c in ["life", "office", "media", "family", "mind", "util"]}
    check("%s chip counts 11/18/7/4/4/9" % label, counts == {"life": "11", "office": "18", "media": "7", "family": "4", "mind": "4", "util": "9"}, counts)
    check("%s resultCount 전체 53개" % label, page.inner_text("#resultCount") == "전체 53개", page.inner_text("#resultCount"))
    check("%s 53 cards in DOM" % label, page.locator("#grid .card").count() == 53, page.locator("#grid .card").count())

    # new cards
    c1 = page.locator('#grid .card[data-slug="yearend-tax-2027"]')
    c2 = page.locator('#grid .card[data-slug="smart-service-2027"]')
    check("%s new card 1 visible" % label, c1.count() == 1 and c1.is_visible(), c1.count())
    check("%s new card 2 visible" % label, c2.count() == 1 and c2.is_visible(), c2.count())
    check("%s new card 1 href" % label, c1.locator("a.stretch").get_attribute("href") == "../yearend-tax-2027/", c1.locator("a.stretch").get_attribute("href"))
    check("%s new card 2 href" % label, c2.locator("a.stretch").get_attribute("href") == "../smart-service-2027/", c2.locator("a.stretch").get_attribute("href"))
    check("%s new cards have NEW badge + fav/share" % label,
          c1.locator(".badge.new").count() == 1 and c2.locator(".badge.new").count() == 1 and
          c1.locator("button.star").count() == 1 and c1.locator("button.share").count() == 1 and
          c2.locator("button.star").count() == 1 and c2.locator("button.share").count() == 1, "badges")

    lay = page.evaluate(LAYOUT_JS)
    check("%s overflow 0 initial" % label, lay["overflow"] <= 0 and lay["count"] == 0, lay)

    # search
    page.fill("#search", "연말정산")
    page.wait_for_timeout(350)
    rc = page.inner_text("#resultCount")
    check("%s search 연말정산 → 1 result" % label, "1개" in rc, rc)
    vis = page.evaluate("() => Array.from(document.querySelectorAll('#grid .card')).filter(c => !c.hidden).map(c => c.getAttribute('data-slug'))")
    check("%s search 연말정산 → yearend-tax-2027" % label, vis == ["yearend-tax-2027"], vis)
    page.fill("#search", "스마트서비스")
    page.wait_for_timeout(350)
    vis = page.evaluate("() => Array.from(document.querySelectorAll('#grid .card')).filter(c => !c.hidden).map(c => c.getAttribute('data-slug'))")
    check("%s search 스마트서비스 → smart-service-2027" % label, vis == ["smart-service-2027"], vis)
    page.fill("#search", "")
    page.wait_for_timeout(300)
    check("%s clear search → 전체 53개" % label, page.inner_text("#resultCount") == "전체 53개", page.inner_text("#resultCount"))

    # category filters
    page.click('.chip[data-cat="life"]')
    page.wait_for_timeout(300)
    vis_life = page.evaluate("() => Array.from(document.querySelectorAll('#grid .card')).filter(c => !c.hidden).length")
    check("%s life chip → 11 visible" % label, vis_life == 11 and "11개" in page.inner_text("#resultCount"), (vis_life, page.inner_text("#resultCount")))
    page.click('.chip[data-cat="office"]')
    page.wait_for_timeout(300)
    vis_office = page.evaluate("() => Array.from(document.querySelectorAll('#grid .card')).filter(c => !c.hidden).length")
    check("%s office chip → 18 visible" % label, vis_office == 18 and "18개" in page.inner_text("#resultCount"), (vis_office, page.inner_text("#resultCount")))
    page.click('.chip[data-cat="all"]')
    page.wait_for_timeout(300)
    check("%s all chip → 53 again" % label, page.inner_text("#resultCount") == "전체 53개", page.inner_text("#resultCount"))

    # links resolve 200
    for slug in ["yearend-tax-2027/", "smart-service-2027/"]:
        resp = page.request.get(HUB_URL.rsplit("/hub/", 1)[0] + "/" + slug)
        check("%s %s HTTP 200" % (label, slug), resp.status == 200 and len(resp.body()) > 20000, (resp.status, len(resp.body() or b"")))

    # new app pages load clean
    if label.startswith("PASS 1"):
        for slug in ["yearend-tax-2027/", "smart-service-2027/"]:
            p2 = ctx.new_page()
            errs = []
            p2.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            p2.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
            p2.goto(HUB_URL.rsplit("/hub/", 1)[0] + "/" + slug, wait_until="load")
            p2.wait_for_timeout(300)
            lay2 = p2.evaluate(LAYOUT_JS)
            check("linked app %s loads, console 0, overflow 0" % slug, len(errs) == 0 and lay2["overflow"] <= 0 and lay2["count"] == 0, (errs[:2], lay2))
            p2.close()

    page.screenshot(path=os.path.join(SHOT_DIR, "%s_hub_top.png" % ("01_mobile" if label.startswith("PASS 1") else "10_desktop")), full_page=False)
    # scroll to new cards and screenshot
    c1.scroll_into_view_if_needed()
    page.wait_for_timeout(250)
    page.screenshot(path=os.path.join(SHOT_DIR, "%s_hub_newcards.png" % ("02_mobile" if label.startswith("PASS 1") else "11_desktop")), full_page=False)

    ext = [u for u in probe.requests if not (u.startswith("http://127.0.0.1") or u.startswith("data:") or u.startswith("blob:"))]
    check("%s console errors 0" % label, len(probe.console_errors) == 0, probe.console_errors[:3])
    check("%s page errors 0" % label, len(probe.page_errors) == 0, probe.page_errors[:3])
    check("%s bad responses 0" % label, len(probe.bad_responses) == 0, probe.bad_responses[:3])
    check("%s external requests 0" % label, len(ext) == 0, ext[:5])
    ctx.close()


def main():
    static_checks()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        run_pass(browser, "PASS 1 Mobile 390x844", {"width": 390, "height": 844}, 2, True)
        run_pass(browser, "PASS 2 Desktop 1440x900", {"width": 1440, "height": 900}, 1, False)
        browser.close()
    passed = sum(1 for x in RESULTS if x["ok"])
    total = len(RESULTS)
    with open(os.path.join(SHOT_DIR, "verify_report.json"), "w", encoding="utf-8") as f:
        json.dump({"target": "hub-53", "passed": passed, "total": total, "results": RESULTS}, f, ensure_ascii=False, indent=1)
    print("\nRESULT: %d / %d passed" % (passed, total))
    if passed != total:
        raise SystemExit(1)


if __name__ == "__main__":
    import http.server
    import socketserver
    import threading

    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, fmt, *args):
            pass

    class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
        daemon_threads = True
        allow_reuse_address = True

    handler = lambda *a, **kw: QuietHandler(*a, directory=REPO_DIR, **kw)  # noqa: E731
    srv = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    HUB_URL = "http://127.0.0.1:%d/hub/" % port
    try:
        main()
    finally:
        srv.shutdown()
