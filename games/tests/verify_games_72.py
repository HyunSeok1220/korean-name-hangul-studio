#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# NOTE(2027-01-02): 허브가 73종(한줄웹 추가)으로 늘어 이 72종 기준 검증은 과거 기록용입니다.
#   현재 기준 검증은 oneline-web/tests/verify_playwright.py 를 사용하세요.
"""2-Pass Playwright verification — 게임 19종 GitHub Pages 배포 (허브 53 → 72종 · games/ 포털 · sitemap 103 URL).

Usage:
  python3 github-repos/korean-name-hangul-studio/games/tests/verify_games_72.py
"""
import os
import re
import json
import subprocess

os.environ["LD_LIBRARY_PATH"] = (
    "/workspace/.libs/root/usr/lib/x86_64-linux-gnu:/workspace/.libs/root/lib/x86_64-linux-gnu:"
    + os.environ.get("LD_LIBRARY_PATH", "")
)

from playwright.sync_api import sync_playwright  # noqa: E402

GAMES_DIR = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
REPO_DIR = os.path.abspath(os.path.join(GAMES_DIR, ".."))
WORKSPACE = os.path.abspath(os.path.join(REPO_DIR, "..", ".."))
SHOT_DIR = os.path.join(WORKSPACE, "tool-results", "games-arcade-19", "verify")
os.makedirs(SHOT_DIR, exist_ok=True)

GAME_SLUGS = [
    "game-40s-arcade", "game-50s-alkkagi", "game-60s-matching", "game-70s-proverb",
    "game-30s-rocket", "game-40s-777", "game-50s-blackjack", "game-60s-roulette",
    "game-top1-blocks", "game-top2-rent", "game-top3-defense", "game-top4-recruit",
    "game-top5-farm", "game-top6-cooking", "game-top7-deck", "game-top8-rhythm",
    "game-top9-three", "game-top10-squad", "game-asf-pixel-hero",
]
POINTS_SLUGS = ["game-30s-rocket", "game-40s-777", "game-50s-blackjack", "game-60s-roulette"]
PHRASE = "무료 가상 포인트 · 결제/환전 불가"
ORIGINAL_53 = ["yearend-tax-2027", "smart-service-2027", "ai-voucher-2027", "child-benefit-2027", "sme-ai-security-2027",
               "menu-enhancer-demo", "shopping-assistant", "promise-places", "useful-tools", "video-editor-guide",
               "todo-planner", "secretary-desk", "shorts-thumbnail-demo", "agro-margin", "sugup-radar",
               "gov-benefits", "office-toolkit", "meeting-ttukttak", "infant-mom-care", "healing-music",
               "recycle-guide", "office-cs", "office-hr", "office-marketing", "office-devqa", "biz-validator",
               "audio-noise-cleaner", "image-squish", "pdf-studio", "qr-studio", "pouch-calendar",
               "secret-sticker-diary", "love-glow-guide", "car-care-note", "seasonal-living-note",
               "creator-fee-calculator", "office-planning", "office-sales", "office-executive", "workflow-mart",
               "office-accounting", "jodal-brief", "one-page-summary", "ai-studio-demo", "free-stickers",
               "maternity-care", "youth-quest", "voc-mind-radar", "simbang-care", "gym-log-10s",
               "diary-apps-guide", "vibe-checklist", "ui-kit-kr"]

CUR_VW = {"w": 390}

LAYOUT_JS = r"""(vwExp) => {
  const vw = vwExp || window.innerWidth;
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
  return {overflow: overflow, count: offenders.length, offenders: offenders.slice(0, 8), innerWidth: window.innerWidth};
}"""

RESULTS = []


def check(name, cond, detail=""):
    ok = bool(cond)
    RESULTS.append({"name": name, "ok": ok, "detail": ("" if ok else str(detail))})
    print(("  PASS  " if ok else "  FAIL  ") + name + ("" if ok else "  :: " + str(detail)))
    return ok


class PageProbe:
    def __init__(self, page):
        self.page = page
        self.console_errors = []
        self.page_errors = []
        self.bad_responses = []
        self.requests = []
        page.on("console", lambda m: self.console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: self.page_errors.append(str(e)))
        page.on("response", lambda r: self.bad_responses.append("%s %s" % (r.status, r.url)) if r.status >= 400 else None)
        page.on("request", lambda r: self.requests.append(r.url))

    def external(self, origin):
        return [u for u in self.requests if not (u.startswith(origin) or u.startswith("data:") or u.startswith("blob:"))]


def static_checks():
    print("\n[Static] hub 72 · games portal · 19 games · sitemap 103")
    hub = open(os.path.join(REPO_DIR, "hub", "index.html"), encoding="utf-8").read()
    portal = open(os.path.join(REPO_DIR, "games", "index.html"), encoding="utf-8").read()
    sitemap = open(os.path.join(REPO_DIR, "sitemap.xml"), encoding="utf-8").read()

    # ---- hub ----
    check("hub title 72종", "무료 웹앱 72종" in hub and "무료 웹앱 53종" not in hub, "title/meta")
    check("hub no '72' leftovers mismatch", "53 APPS" not in hub and "53 FREE APPS" not in hub and "무료 도구 53" not in hub and "53개 도구" not in hub)
    lds = re.findall(r'<script type="application/ld\+json">(.*?)</script>', hub, re.S)
    itemlist = None
    ok_ld = True
    for ld in lds:
        try:
            o = json.loads(ld)
        except Exception as e:  # noqa
            ok_ld = False
            print("json-ld error", e)
            continue
        for node in o.get("@graph", []):
            if node.get("@type") == "ItemList":
                itemlist = node
    check("hub JSON-LD parses", ok_ld and itemlist is not None, len(lds))
    check("hub ItemList numberOfItems 72", itemlist and itemlist["numberOfItems"] == 72, itemlist and itemlist["numberOfItems"])
    check("hub ItemList 72 entries, positions 1..72",
          itemlist and len(itemlist["itemListElement"]) == 72 and [x["position"] for x in itemlist["itemListElement"]] == list(range(1, 73)))
    game_items = [x["item"]["url"] for x in itemlist["itemListElement"][53:]]
    check("hub ItemList 54..72 are the 19 game URLs",
          len(game_items) == 19 and all(u.endswith("/games/%s/" % s) for u, s in zip(game_items, GAME_SLUGS)),
          game_items[:2])
    faq = [n for n in json.loads(lds[0])["@graph"] if n.get("@type") == "FAQPage"]
    check("hub FAQPage has 게임 question", faq and any("게임" in q["name"] for q in faq[0]["mainEntity"]))

    cards = re.findall(r'<article class="card" data-cat="([^"]+)" data-slug="([^"]+)"', hub)
    check("hub 72 cards in grid", len(cards) == 72, len(cards))
    from collections import Counter
    cnt = Counter(c for c, _ in cards)
    check("hub category counts 18/11/9/7/4/4 + game 19",
          cnt == {"office": 18, "life": 11, "util": 9, "media": 7, "family": 4, "mind": 4, "game": 19}, dict(cnt))
    slugs = [s for _, s in cards]
    check("hub original 53 slugs all preserved", all(s in slugs for s in ORIGINAL_53), [s for s in ORIGINAL_53 if s not in slugs][:5])
    check("hub 19 game slugs present", all(s in slugs for s in GAME_SLUGS))
    check("hub game card links ../games/<slug>/", all(('href="../games/%s/"' % s) in hub for s in GAME_SLUGS))
    check("hub game card share data-share=games/<slug>", all(('data-share="games/%s"' % s) in hub for s in GAME_SLUGS))
    check("hub game chip data-cat=game n=19", 'data-cat="game" data-name="게임·아케이드"' in hub and '게임·아케이드 <span class="n">19</span>' in hub)
    check("hub arcade band → ../games/", 'id="arcade"' in hub and 'class="arcade-go" href="../games/"' in hub)
    check("hub stat 72 / 7 / 0원", "<dt>무료 도구</dt><dd>72</dd>" in hub and "<dt>카테고리</dt><dd>7</dd>" in hub)
    check("hub 4 points cards carry phrase", all(('data-slug="%s"' % s) in hub for s in POINTS_SLUGS) and hub.count(PHRASE) >= 4, hub.count(PHRASE))
    # 무수익 토큰
    for tok in ["adsbygoogle", "googlesyndication", "AF4011646", "doubleclick"]:
        check("hub no token %s" % tok, tok.lower() not in hub.lower())
    ext_scripts = re.findall(r'<script[^>]+src="(https?:)?//', hub)
    check("hub external script src 0", len(ext_scripts) == 0, ext_scripts[:3])

    # ---- portal ----
    p_cards = re.findall(r'<article class="card[^"]*" data-slug="([^"]+)" data-genre="([^"]+)" data-coll="([^"]+)"', portal)
    check("portal 19 cards", len(p_cards) == 19, len(p_cards))
    check("portal slugs = 19 games", sorted(s for s, _, _ in p_cards) == sorted(GAME_SLUGS))
    check("portal card hrefs ./<slug>/", all(('href="./%s/"' % s) in portal for s in GAME_SLUGS))
    check("portal back link ../hub/", 'href="../hub/"' in portal and "오이 도구함" in portal)
    check("portal 무료·광고 0원 statement", "광고도, 로그인도" in portal and "0원" in portal)
    # 포인트 4종: 카드마다 문구
    for s in POINTS_SLUGS:
        m = re.search(r'<article class="card[^"]*" data-slug="%s".*?</article>' % s, portal, re.S)
        check("portal card %s has phrase" % s, m and PHRASE in m.group(0))
    # 포인트 아닌 게임 카드에는 phrase 없음
    non_points = [s for s in GAME_SLUGS if s not in POINTS_SLUGS]
    bad = []
    for s in non_points:
        m = re.search(r'<article class="card[^"]*" data-slug="%s".*?</article>' % s, portal, re.S)
        if m and PHRASE in m.group(0):
            bad.append(s)
    check("portal only 4 points cards carry phrase", not bad, bad)
    chip_n = len(re.findall(r'<button type="button" class="chip(?: is-active)?" data-genre=', portal))
    check("portal has 5 genre chips + all", chip_n == 6, chip_n)
    anchors = re.findall(r'<a\b[^>]*\bhref="([^"]+)"', portal)
    ext_anchors = [a for a in anchors if a.startswith("http") or a.startswith("//")]
    check("portal external anchors 0", len(ext_anchors) == 0, ext_anchors[:5])
    ext_res = re.findall(r'<(?:script|img|iframe|source)[^>]*\bsrc="(https?:)?//[^"]+"', portal)
    for tag in re.findall(r'<link\b[^>]*>', portal):
        rel = re.search(r'rel="([^"]+)"', tag)
        href = re.search(r'href="([^"]+)"', tag)
        if rel and href and rel.group(1) in ("stylesheet", "icon", "preload", "manifest", "apple-touch-icon") and href.group(1).startswith(("http", "//")):
            ext_res.append(tag[:80])
    check("portal external resource src/href 0", len(ext_res) == 0, ext_res[:5])
    check("portal only local stylesheet/fonts", 'href="../hub/fonts.css"' in portal and not re.search(r'<script[^>]+src=', portal))
    for tok in ["adsbygoogle", "googlesyndication", "AF4011646", "doubleclick", "fetch(", "XMLHttpRequest"]:
        check("portal no token %s" % tok, tok.lower() not in portal.lower())
    check("portal has sitemap link", 'href="../sitemap.xml"' in portal)

    # ---- 19 games ----
    missing = [s for s in GAME_SLUGS if not os.path.isfile(os.path.join(GAMES_DIR, s, "index.html"))]
    check("19 game index.html files exist", not missing, missing)
    bad_games = []
    for s in GAME_SLUGS:
        h = open(os.path.join(GAMES_DIR, s, "index.html"), encoding="utf-8").read()
        if re.search(r'(?:src|href)="(https?:)?//', h) or re.search(r'https?://(?!www\.w3\.org)', h):
            bad_games.append((s, "url"))
        for tok in ["adsbygoogle", "googlesyndication", "AF4011646", "doubleclick", "fetch(", "XMLHttpRequest", "sendBeacon", "localStorage.setItem('token"]:
            if tok.lower() in h.lower() and not (tok == "fetch(" and False):
                # games may not use fetch at all
                bad_games.append((s, tok))
    check("19 games: external URL / ad / network tokens 0", not bad_games, bad_games[:6])
    copied = all(open(os.path.join(GAMES_DIR, s, "index.html"), "rb").read() ==
                 open(os.path.join(WORKSPACE, "mini-apps", s, "index.html"), "rb").read() for s in GAME_SLUGS)
    check("19 games copied byte-identical from mini-apps/", copied)
    check("game-asf-pixel-hero CREDITS.txt shipped", os.path.isfile(os.path.join(GAMES_DIR, "game-asf-pixel-hero", "CREDITS.txt")))

    # ---- sitemap ----
    locs = re.findall(r"<loc>(.*?)</loc>", sitemap)
    check("sitemap 103 URLs", sitemap.count("<url>") == 103 and len(locs) == 103, (sitemap.count("<url>"), len(locs)))
    check("sitemap no duplicate loc", len(set(locs)) == len(locs))
    check("sitemap has /games/ + 19 game URLs",
          any(u.endswith("/games/") for u in locs) and all(any(u.endswith("/games/%s/" % s) for u in locs) for s in GAME_SLUGS))
    game_blocks = re.findall(r"<loc>([^<]*/games/(?:[^<]*)?)</loc>\s*<lastmod>([^<]+)</lastmod>", sitemap)
    check("sitemap 20 games entries lastmod 2027-01-01", len(game_blocks) == 20 and all(d == "2027-01-01" for _, d in game_blocks), len(game_blocks))
    hub_block = re.search(r"<loc>[^<]*/hub/</loc>\s*<lastmod>([^<]+)</lastmod>", sitemap)
    check("sitemap hub lastmod 2027-01-01", hub_block and hub_block.group(1) == "2027-01-01", hub_block and hub_block.group(1))
    check("sitemap valid xml", (lambda: (__import__("xml.etree.ElementTree").etree.ElementTree.fromstring(sitemap), True)[1])())


def run_pass(browser, label, viewport, dsf, mobile, origin_holder):
    print("\n=== %s ===" % label)
    CUR_VW["w"] = viewport["width"]
    ctx = browser.new_context(viewport=viewport, device_scale_factor=dsf, has_touch=mobile, is_mobile=mobile)
    origin = origin_holder["origin"]
    HUB = origin + "/hub/"
    PORTAL = origin + "/games/"

    # ── hub ──
    page = ctx.new_page()
    probe = PageProbe(page)
    page.goto(HUB, wait_until="load")
    page.wait_for_timeout(450)
    check("%s hub title 72종" % label, "무료 웹앱 72종" in page.title(), page.title())
    check("%s hub h1 무료 도구 72" % label, "무료 도구 72" in page.inner_text("#heroTitle"), page.inner_text("#heroTitle"))
    ht = page.inner_text(".hero-tags")
    check("%s hub hero tags 72 APPS · 7 CATEGORIES" % label, "72 APPS" in ht and "7 CATEGORIES" in ht, ht)
    stat = page.inner_text(".hb-stat .stat-row").replace("\n", " ")
    check("%s hub stat 72 · 7 · 0원" % label, "72" in stat and "7" in stat and "0" in stat, stat)
    check("%s hub all chip 72" % label, page.inner_text('.chip[data-cat="all"] .n') == "72", page.inner_text('.chip[data-cat="all"] .n'))
    counts = {c: page.inner_text('.chip[data-cat="%s"] .n' % c) for c in ["life", "office", "media", "family", "mind", "util", "game"]}
    check("%s hub chip counts 11/18/7/4/4/9/19" % label,
          counts == {"life": "11", "office": "18", "media": "7", "family": "4", "mind": "4", "util": "9", "game": "19"}, counts)
    check("%s hub resultCount 전체 72개" % label, page.inner_text("#resultCount") == "전체 72개", page.inner_text("#resultCount"))
    check("%s hub 72 cards in DOM" % label, page.locator("#grid .card").count() == 72, page.locator("#grid .card").count())
    gc = page.locator('#grid .card[data-slug="game-40s-arcade"]')
    check("%s hub game card visible + href" % label,
          gc.count() == 1 and gc.is_visible() and gc.locator("a.stretch").get_attribute("href") == "../games/game-40s-arcade/",
          gc.locator("a.stretch").get_attribute("href") if gc.count() else "missing")
    check("%s hub game card has NEW + star + share" % label,
          gc.locator(".badge.new").count() == 1 and gc.locator("button.star").count() == 1 and gc.locator("button.share").count() == 1)
    band = page.locator("#arcade .arcade-go")
    check("%s hub arcade band CTA → ../games/" % label, band.count() == 1 and band.is_visible() and band.get_attribute("href") == "../games/", band.count())
    lay = page.evaluate(LAYOUT_JS, CUR_VW["w"])
    check("%s hub overflow 0 (initial)" % label, lay["overflow"] <= 0 and lay["count"] == 0, lay)

    # hub category filter (game)
    page.click('.chip[data-cat="game"]')
    page.wait_for_timeout(300)
    vis = page.evaluate("() => Array.from(document.querySelectorAll('#grid .card')).filter(c => !c.hidden).length")
    check("%s hub game chip → 19 visible" % label, vis == 19 and "19개" in page.inner_text("#resultCount"), (vis, page.inner_text("#resultCount")))
    lay = page.evaluate(LAYOUT_JS, CUR_VW["w"])
    check("%s hub overflow 0 (game filter)" % label, lay["overflow"] <= 0 and lay["count"] == 0, lay)
    page.click('.chip[data-cat="all"]')
    page.wait_for_timeout(250)
    check("%s hub all chip → 72 again" % label, page.inner_text("#resultCount") == "전체 72개", page.inner_text("#resultCount"))

    # hub search game
    page.fill("#search", "벽돌깨기")
    page.wait_for_timeout(300)
    vis = page.evaluate("() => Array.from(document.querySelectorAll('#grid .card')).filter(c => !c.hidden).map(c => c.getAttribute('data-slug'))")
    check("%s hub search 벽돌깨기 → game-40s-arcade" % label, vis == ["game-40s-arcade"], vis)
    page.fill("#search", "속담")
    page.wait_for_timeout(300)
    vis = page.evaluate("() => Array.from(document.querySelectorAll('#grid .card')).filter(c => !c.hidden).map(c => c.getAttribute('data-slug'))")
    check("%s hub search 속담 → game-70s-proverb" % label, vis == ["game-70s-proverb"], vis)
    page.fill("#search", "")
    page.wait_for_timeout(250)
    check("%s hub clear search → 전체 72개" % label, page.inner_text("#resultCount") == "전체 72개", page.inner_text("#resultCount"))

    # hub existing filter regression
    page.click('.chip[data-cat="life"]')
    page.wait_for_timeout(250)
    vis_life = page.evaluate("() => Array.from(document.querySelectorAll('#grid .card')).filter(c => !c.hidden).length")
    check("%s hub life chip → 11 visible" % label, vis_life == 11, vis_life)
    page.click('.chip[data-cat="all"]')
    page.wait_for_timeout(200)

    page.screenshot(path=os.path.join(SHOT_DIR, "%s_01_hub_top.png" % (label.split()[0] + label.split()[1])))
    page.locator("#arcade").scroll_into_view_if_needed()
    page.wait_for_timeout(250)
    page.screenshot(path=os.path.join(SHOT_DIR, "%s_02_hub_arcade.png" % (label.split()[0] + label.split()[1])))
    page.locator('#grid .card[data-slug="game-top5-farm"]').scroll_into_view_if_needed()
    page.wait_for_timeout(250)
    page.screenshot(path=os.path.join(SHOT_DIR, "%s_03_hub_gamecards.png" % (label.split()[0] + label.split()[1])))

    check("%s hub console errors 0" % label, len(probe.console_errors) == 0, probe.console_errors[:3])
    check("%s hub page errors 0" % label, len(probe.page_errors) == 0, probe.page_errors[:3])
    check("%s hub bad responses 0" % label, len(probe.bad_responses) == 0, probe.bad_responses[:3])
    check("%s hub external requests 0" % label, len(probe.external(origin)) == 0, probe.external(origin)[:5])
    page.close()

    # ── portal ──
    page = ctx.new_page()
    probe = PageProbe(page)
    page.goto(PORTAL, wait_until="load")
    page.wait_for_timeout(450)
    check("%s portal title" % label, "미니 게임 아케이드" in page.title(), page.title())
    check("%s portal h1 미니 게임 19" % label, "미니 게임 19" in page.inner_text("#heroTitle"), page.inner_text("#heroTitle"))
    check("%s portal 19 cards DOM" % label, page.locator("article.card").count() == 19, page.locator("article.card").count())
    check("%s portal result 전체 19종" % label, page.inner_text("#resultCount") == "전체 19종", page.inner_text("#resultCount"))
    check("%s portal 8 retro + 10 top10 + 1 bonus" % label,
          page.locator('#retro article.card').count() == 8 and page.locator('#top10 article.card').count() == 10 and page.locator('#bonus article.card').count() == 1,
          (page.locator('#retro article.card').count(), page.locator('#top10 article.card').count(), page.locator('#bonus article.card').count()))
    check("%s portal 5 generation groups" % label, page.locator("#retro div.gen").count() == 5, page.locator("#retro div.gen").count())
    lay = page.evaluate(LAYOUT_JS, CUR_VW["w"])
    check("%s portal overflow 0 (initial)" % label, lay["overflow"] <= 0 and lay["count"] == 0, lay)
    page.screenshot(path=os.path.join(SHOT_DIR, "%s_04_portal_top.png" % (label.split()[0] + label.split()[1])))
    page.screenshot(path=os.path.join(SHOT_DIR, "%s_05_portal_full.png" % (label.split()[0] + label.split()[1])), full_page=True)

    # genre filter: table (5)
    page.click('.chip[data-genre="table"]')
    page.wait_for_timeout(350)
    vis = page.evaluate("() => Array.from(document.querySelectorAll('article.card')).filter(c => !c.hidden).map(c => c.getAttribute('data-slug'))")
    check("%s portal table chip → 5 cards" % label, len(vis) == 5 and set(vis) == {"game-50s-alkkagi", "game-40s-777", "game-50s-blackjack", "game-60s-roulette", "game-top7-deck"}, vis)
    check("%s portal result 한판·카드 5종" % label, page.inner_text("#resultCount") == "한판·카드 5종", page.inner_text("#resultCount"))
    check("%s portal table filter hides empty groups/sections" % label,
          page.locator('#retro [data-group="retro-30대"]').is_hidden() and page.locator('#retro [data-group="retro-50대"]').is_visible()
          and page.locator('#top10').is_visible() and page.locator('#bonus').is_hidden(),
          (page.locator('#retro [data-group="retro-30대"]').is_hidden(), page.locator('#top10').is_visible(), page.locator('#bonus').is_hidden()))
    lay = page.evaluate(LAYOUT_JS, CUR_VW["w"])
    check("%s portal overflow 0 (table filter)" % label, lay["overflow"] <= 0 and lay["count"] == 0, lay)
    # filter: arcade (4)
    page.click('.chip[data-genre="arcade"]')
    page.wait_for_timeout(350)
    vis = page.evaluate("() => Array.from(document.querySelectorAll('article.card')).filter(c => !c.hidden).map(c => c.getAttribute('data-slug'))")
    check("%s portal arcade chip → 4 cards" % label, len(vis) == 4 and set(vis) == {"game-30s-rocket", "game-40s-arcade", "game-top8-rhythm", "game-asf-pixel-hero"}, vis)
    check("%s portal arcade filter keeps bonus, hides empty generation groups" % label,
          page.locator("#bonus").is_visible() and page.locator('#retro [data-group="retro-30대"]').is_visible()
          and page.locator('#retro [data-group="retro-50대"]').is_hidden(),
          (page.locator("#bonus").is_visible(), page.locator('#retro [data-group="retro-30대"]').is_visible(), page.locator('#retro [data-group="retro-50대"]').is_hidden()))
    # back to all
    page.click('.chip[data-genre="all"]')
    page.wait_for_timeout(300)
    check("%s portal all chip → 전체 19종" % label, page.inner_text("#resultCount") == "전체 19종" and page.locator("article.card:visible").count() == 19,
          (page.inner_text("#resultCount"), page.locator("article.card:visible").count()))

    # theme toggle
    page.click("#themeBtn")
    page.wait_for_timeout(200)
    th = page.evaluate("() => document.documentElement.getAttribute('data-theme')")
    check("%s portal theme toggle works" % label, th in ("dark", "light"), th)
    lay = page.evaluate(LAYOUT_JS, CUR_VW["w"])
    check("%s portal overflow 0 (theme toggled)" % label, lay["overflow"] <= 0 and lay["count"] == 0, lay)
    page.screenshot(path=os.path.join(SHOT_DIR, "%s_06_portal_theme.png" % (label.split()[0] + label.split()[1])))
    page.click("#themeBtn")
    page.wait_for_timeout(200)

    check("%s portal console errors 0" % label, len(probe.console_errors) == 0, probe.console_errors[:3])
    check("%s portal page errors 0" % label, len(probe.page_errors) == 0, probe.page_errors[:3])
    check("%s portal bad responses 0" % label, len(probe.bad_responses) == 0, probe.bad_responses[:3])
    check("%s portal external requests 0" % label, len(probe.external(origin)) == 0, probe.external(origin)[:5])
    page.close()

    # ── random button navigates to a game ──
    page = ctx.new_page()
    errs = []
    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    page.goto(PORTAL, wait_until="load")
    page.wait_for_timeout(300)
    page.click("#randomBtn")
    try:
        page.wait_for_url(re.compile(r"/games/game-[a-z0-9-]+/$"), timeout=4000)
    except Exception as e:  # noqa
        pass
    u = page.url
    m = re.search(r"/games/(game-[a-z0-9-]+)/$", u)
    check("%s portal 랜덤 한 판 → game page" % label, m is not None and m.group(1) in GAME_SLUGS, u)
    page.wait_for_timeout(400)
    lay = page.evaluate(LAYOUT_JS, CUR_VW["w"])
    check("%s random game page overflow 0, console 0" % label, lay["overflow"] <= 0 and lay["count"] == 0 and len(errs) == 0, (lay, errs[:2]))
    page.close()

    # ── 19 game pages: HTTP 200 + load clean + overflow 0 + external requests 0 ──
    for s in GAME_SLUGS:
        resp = ctx.request.get(origin + "/games/%s/" % s)
        ok200 = resp.status == 200 and len(resp.body()) > 20000
        if not ok200:
            check("%s %s HTTP 200" % (label, s), False, (resp.status, len(resp.body() or b"")))
            continue
        if label.startswith("PASS 1") or label.startswith("PASS 2"):
            p2 = ctx.new_page()
            pr = PageProbe(p2)
            p2.goto(origin + "/games/%s/" % s, wait_until="load")
            p2.wait_for_timeout(350)
            l2 = p2.evaluate(LAYOUT_JS, CUR_VW["w"])
            ext = pr.external(origin)
            okall = ok200 and len(pr.console_errors) == 0 and len(pr.page_errors) == 0 and l2["overflow"] <= 0 and l2["count"] == 0 and len(ext) == 0 and len(pr.bad_responses) == 0
            check("%s %s 200 · console 0 · overflow 0 · ext 0" % (label, s), okall,
                  {"status": resp.status, "console": pr.console_errors[:2], "pageerr": pr.page_errors[:2], "lay": l2, "ext": ext[:3], "bad": pr.bad_responses[:2]})
            if label.startswith("PASS 1") and s in ("game-40s-arcade", "game-top10-squad", "game-asf-pixel-hero"):
                p2.screenshot(path=os.path.join(SHOT_DIR, "PASS1_%s.png" % s))
            p2.close()
    ctx.close()


def main():
    static_checks()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        holder = {"origin": ORIGIN}
        run_pass(browser, "PASS 1 Mobile 390x844", {"width": 390, "height": 844}, 2, True, holder)
        run_pass(browser, "PASS 2 Desktop 1440x900", {"width": 1440, "height": 900}, 1, False, holder)
        browser.close()
    passed = sum(1 for x in RESULTS if x["ok"])
    total = len(RESULTS)
    with open(os.path.join(SHOT_DIR, "verify_report.json"), "w", encoding="utf-8") as f:
        json.dump({"target": "games-19-hub-72", "passed": passed, "total": total, "results": RESULTS}, f, ensure_ascii=False, indent=1)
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
    ORIGIN = "http://127.0.0.1:%d" % port
    try:
        main()
    finally:
        srv.shutdown()
