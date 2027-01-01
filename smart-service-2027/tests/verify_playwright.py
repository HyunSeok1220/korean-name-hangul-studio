#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2-Pass Playwright verification for 「2027 중소기업 스마트서비스 자격진단 & 보조금 계산기」.

Usage:
  python3 github-repos/korean-name-hangul-studio/smart-service-2027/tests/verify_playwright.py

Pass 1 — Mobile 390x844 (DSF 2, touch):
  · unit tests (window.SS2027) vs independent Python reference:
      calcSupport (metro/nonmetro, new/upgrade, max 1억 cap, total cap clamp),
      diagnose (score weights / grades / core fail), buildDraft, computeTimeline
  · diagnosis UI: 예/아니오 toggles → score, grade, pill list, to-do list
  · calculator UI: type/region segments, total input, slider, quick chips, clamp
  · draft UI: example fill, edit, copy (clipboard), TXT download, print stub, reset
  · timeline, FAQ, wipeAll, theme toggle + reload persistence, reload persistence
  · overflow 0, console/page errors 0, external requests 0, revenue-surface check
Pass 2 — Desktop 1440x900: two-column calculator layout, tabs, overflow / console /
  external requests, dark-mode screenshot.

Screenshots: tool-results/gov-2027-apps/smart-service-2027/
"""
import http.server
import json
import os
import socketserver
import threading

os.environ["LD_LIBRARY_PATH"] = (
    "/workspace/.libs/root/usr/lib/x86_64-linux-gnu:/workspace/.libs/root/lib/x86_64-linux-gnu:"
    + os.environ.get("LD_LIBRARY_PATH", "")
)

from playwright.sync_api import sync_playwright  # noqa: E402

APP_DIR = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
WORKSPACE = os.path.abspath(os.path.join(APP_DIR, "..", "..", ".."))
SHOT_DIR = os.path.join(WORKSPACE, "tool-results", "gov-2027-apps", "smart-service-2027")
os.makedirs(SHOT_DIR, exist_ok=True)

STORAGE_KEY = "smart-service-2027:v1"
MAN = 10000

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

REVENUE_JS = r"""() => {
  const bad = [];
  document.querySelectorAll('script[src], link[rel="stylesheet"][href^="http"], link[rel="preload"][href^="http"], link[rel="preconnect"], img[src^="http"], iframe, form[action], object, embed').forEach(e => bad.push(e.tagName));
  const anchors = Array.from(document.querySelectorAll('a[href]')).map(a => a.getAttribute('href'));
  const ext = anchors.filter(h => /^https?:|^\/\//i.test(h));
  const text = document.body.innerText;
  const revenueWords = ['광고 배너', '제휴 링크', '유료 결제하기', '구독하기', '결제하기', '스폰서', 'Sponsored', 'buy now', 'purchase'];
  const hits = revenueWords.filter(w => text.includes(w));
  return {badTags: bad, externalAnchors: ext, revenueHits: hits};
}"""

RESULTS = []


def check(name, cond, detail=""):
    ok = bool(cond)
    RESULTS.append({"name": name, "ok": ok, "detail": ("" if ok else str(detail))})
    print(("  PASS  " if ok else "  FAIL  ") + name + ("" if ok else "  :: " + str(detail)))
    return ok


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def start_server():
    handler = lambda *a, **kw: QuietHandler(*a, directory=APP_DIR, **kw)  # noqa: E731
    srv = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/" % port


class PageProbe:
    def __init__(self, page, base):
        self.page = page
        self.base = base
        self.console_errors = []
        self.page_errors = []
        self.bad_responses = []
        self.requests = []
        page.on("console", self._console)
        page.on("pageerror", self._pageerror)
        page.on("response", self._response)
        page.on("request", self._request)

    def _console(self, msg):
        if msg.type == "error":
            self.console_errors.append(msg.text)

    def _pageerror(self, err):
        self.page_errors.append(str(err))

    def _response(self, resp):
        try:
            if resp.status >= 400:
                self.bad_responses.append("%s %s" % (resp.status, resp.url))
        except Exception:
            pass

    def _request(self, req):
        try:
            self.requests.append(req.url)
        except Exception:
            pass

    def external_requests(self):
        out = []
        for u in self.requests:
            if u.startswith("data:") or u.startswith("blob:"):
                continue
            if not u.startswith(self.base):
                out.append(u)
        return out


# --------------------------------------------------------------------------
# Independent Python reference
# --------------------------------------------------------------------------
CAPS = {"new": 135000000, "upgrade": 245000000}
RATES = {"metro": 0.50, "nonmetro": 0.70}
MAX_SUPPORT = 100000000
DEFAULT_TOTAL = {"new": 100000000, "upgrade": 200000000}


def py_support(kind, region, total):
    cap = CAPS[kind]
    t = max(0, min(int(total), cap))
    rate = RATES[region]
    theoretical = int(t * rate + 1e-6)
    gov = min(theoretical, MAX_SUPPORT, t)
    return {"total": t, "rate": rate, "theoretical": theoretical, "gov": gov, "self": t - gov,
            "eff": (gov / t if t else 0), "capped": theoretical > MAX_SUPPORT, "cap": cap}


def py_diag(ans):
    w = {"service": 15, "data": 15, "goal": 15, "growth": 15, "nonmetro": 15, "ready": 10, "scope": 5, "sched": 5, "tax": 5}
    core = ["service", "data", "goal", "growth"]
    score = 0
    core_fail = []
    for k, wt in w.items():
        v = ans.get(k)
        if v == 1:
            score += wt
        elif v == 0 and k in core:
            core_fail.append(k)
        elif v is None and k in core:
            core_fail.append("missing:" + k)
    return score, core_fail


def won(n):
    return "0원" if n == 0 else (format(int(round(n)), ",") + "원")


def manwon(n):
    return format(int(round((n or 0) / 10000)), ",") + "만 원"


def unit_tests(page):
    print("\n[Unit] policy / diagnosis / draft / timeline")

    # --- calcSupport expected (independent) ---
    cases = [("new", "metro", 100000000), ("new", "nonmetro", 100000000), ("new", "nonmetro", 135000000),
             ("new", "metro", 135000000), ("upgrade", "nonmetro", 245000000), ("upgrade", "metro", 245000000),
             ("new", "metro", 999999999), ("upgrade", "nonmetro", 200000000), ("upgrade", "metro", 200000000),
             ("upgrade", "nonmetro", 150000000), ("new", "nonmetro", 50000000), ("new", "metro", 0)]
    got_cases = page.evaluate("""(cases) => cases.map(c => window.SS2027.calcSupport({type: c[0], region: c[1], total: c[2]}))""", cases)
    for c, got in zip(cases, got_cases):
        exp = py_support(*c)
        ok = (got["total"] == exp["total"] and got["gov"] == exp["gov"] and got["selfShare"] == exp["self"] and
              got["theoreticalGov"] == exp["theoretical"] and got["cappedByMax"] is exp["capped"] and
              abs(got["effRate"] - exp["eff"]) < 1e-9 and got["cap"] == exp["cap"])
        check("calcSupport %s/%s/%d" % (c[0], c[1], c[2]), ok, {"got": got, "exp": exp})

    r = page.evaluate("() => window.SS2027.calcSupport({type:'new', region:'nonmetro', total:135000000})")
    check("new/nonmetro cap → 정부지원 9,450만 / 자부담 4,050만", (r["gov"], r["selfShare"]) == (94500000, 40500000), (r["gov"], r["selfShare"]))
    r = page.evaluate("() => window.SS2027.calcSupport({type:'upgrade', region:'nonmetro', total:245000000})")
    check("upgrade/nonmetro cap → 1억 cap, 이론 1억 7,150만, 자부담 1억 4,500만",
          (r["theoreticalGov"], r["gov"], r["selfShare"], r["cappedByMax"]) == (171500000, 100000000, 145000000, True), r)
    r = page.evaluate("() => window.SS2027.calcSupport({type:'new', region:'metro', total:100000000})")
    check("new/metro 1억 → 5,000만/5,000만 + other 7,000만", (r["gov"], r["selfShare"], r["otherGov"], r["otherSelf"], r["diffGov"]) == (50000000, 50000000, 70000000, 30000000, 20000000), r)
    r = page.evaluate("() => window.SS2027.calcSupport({type:'new', region:'nonmetro', total:100000000})")
    check("new/nonmetro 1억 → otherGov 5,000만, diffGov −2,000만", (r["otherGov"], r["diffGov"]) == (50000000, -20000000), r)

    # --- diagnose ---
    all_yes = {"service": 1, "data": 1, "goal": 1, "growth": 1, "nonmetro": 1, "ready": 1, "scope": 1, "sched": 1, "tax": 1}
    d_all = page.evaluate("(a) => window.SS2027.diagnose(a, 'new')", all_yes)
    check("diagnose all yes → 100점 · 신청 유력", d_all["score"] == 100 and d_all["grade"].startswith("신청 유력") and d_all["level"] == "good", d_all)
    d0 = page.evaluate("() => window.SS2027.diagnose({}, 'new')")
    check("diagnose empty → 0점 · 아직 답하지 않았어요", d0["score"] == 0 and d0["grade"] == "아직 답하지 않았어요" and d0["anyAnswered"] is False, d0)
    d_core = page.evaluate("() => window.SS2027.diagnose({service:1, data:1, goal:1, growth:1}, 'new')")
    s, cf = py_diag({"service": 1, "data": 1, "goal": 1, "growth": 1})
    check("diagnose core only → 60점 · 신청 가능(보완 필요)", d_core["score"] == s == 60 and d_core["grade"] == "신청 가능 — 보완 필요" and d_core["level"] == "warn", d_core)
    d_75 = page.evaluate("() => window.SS2027.diagnose({service:1, data:1, goal:1, growth:1, nonmetro:1}, 'new')")
    check("diagnose core+nonmetro → 75점 · 신청 권장", d_75["score"] == 75 and d_75["grade"] == "신청 권장 — 조금만 보완", d_75)
    d_85 = page.evaluate("() => window.SS2027.diagnose({service:1, data:1, goal:1, growth:1, nonmetro:1, ready:1}, 'new')")
    check("diagnose 85점 boundary → 신청 유력", d_85["score"] == 85 and d_85["grade"].startswith("신청 유력"), d_85)
    d_fail = page.evaluate("() => window.SS2027.diagnose({service:1, data:0, goal:1, growth:1}, 'new')")
    s2, cf2 = py_diag({"service": 1, "data": 0, "goal": 1, "growth": 1})
    check("diagnose data=0 → 신청 전 보완 필요 (coreFail data)", d_fail["score"] == s2 and d_fail["level"] == "bad" and d_fail["coreFail"] == cf2 == ["data"], d_fail)
    d_miss = page.evaluate("() => window.SS2027.diagnose({service:1, data:1, goal:1}, 'new')")
    check("diagnose unanswered core → coreFail missing:growth", d_miss["coreFail"] == ["missing:growth"] and d_miss["level"] == "bad", d_miss)
    wsum = page.evaluate("() => { const w = window.SS2027.DIAG_WEIGHTS; return Object.values(w).reduce((a,b)=>a+b,0); }")
    check("diagnose weights sum to 100", wsum == 100, wsum)

    # --- buildDraft ---
    empty = page.evaluate("() => window.SS2027.buildDraft({type:'new', region:'metro', total:100000000, company:'', industry:'', data:'', idea:'', effect:''})")
    check("draft empty → no 'undefined', has placeholders", ("undefined" not in empty) and ("[업체명 입력]" in empty) and ("[보유 데이터" in empty), empty[:200])
    check("draft has 8 sections + notice", all(x in empty for x in ["1. 참여기업 개요", "2. 보유 데이터 현황", "3. 데이터 활용 목표", "4. AI 서비스 아이디어", "5. 추진 내용", "6. 기대효과", "7. 2027년 추진 일정", "8. 지원 규모", "초안"]), empty[-200:])
    ex = {"type": "new", "region": "metro", "total": 100000000, "company": "한결데이터", "industry": "반려동물 예약·상담 플랫폼",
          "data": "예약 로그 12만 건", "idea": "AI 상담 분류 서비스", "effect": "응대 시간 40% 절감"}
    d = page.evaluate("(s) => window.SS2027.buildDraft(s)", ex)
    check("draft example includes all inputs", all(x in d for x in ["한결데이터", "반려동물 예약·상담 플랫폼", "예약 로그 12만 건", "AI 상담 분류 서비스", "응대 시간 40% 절감"]), d[:300])
    check("draft example track/region/support line", ("신규 (신규 85개사 내외)" in d) and ("수도권 (정부지원 50%)" in d) and ("정부지원 5,000만 원 / 기업 자부담 5,000만 원" in d), d[-400:])
    ex2 = dict(ex, type="upgrade", region="nonmetro", total=245000000)
    d2 = page.evaluate("(s) => window.SS2027.buildDraft(s)", ex2)
    check("draft upgrade/nonmetro → 70%·가점 2점·1억 한도", ("고도화 (기존 지원기업)" in d2) and ("비수도권 (정부지원 70% · 가점 2점)" in d2) and ("정부지원 100,000,000원" not in d2) and ("정부지원 10,000만 원 / 기업 자부담 14,500만 원" in d2), d2[-500:])
    d3 = page.evaluate("(s) => window.SS2027.buildDraft(s)", dict(ex, total=135000000, region="nonmetro"))
    check("draft new/nonmetro cap → 9,450만 / 4,050만", "정부지원 9,450만 원 / 기업 자부담 4,050만 원" in d3, d3[-300:])

    # --- timeline ---
    tl = page.evaluate("() => window.SS2027.computeTimeline(new Date(2027, 0, 1, 8, 40))")
    check("timeline 7 items", len(tl) == 7, len(tl))
    keys = [x["key"] for x in tl]
    check("timeline order", keys == ["host-open", "host-close", "host-pick", "notice", "apply", "match", "run"], keys)
    check("timeline 2027-01-01: host-open 진행 중", tl[0]["status"] == "now" and tl[0]["dd"] == "진행 중", tl[0])
    check("timeline 2027-01-01: host-close D-17", tl[1]["status"] == "next" and tl[1]["dd"] == "D-17", tl[1])
    check("timeline 2027-01-01: later items 'later'", all(x["status"] == "later" for x in tl[2:]), [x["status"] for x in tl[2:]])
    tl2 = page.evaluate("() => window.SS2027.computeTimeline(new Date(2027, 0, 19, 10, 0))")
    check("timeline 2027-01-19: host-open done, host-close stage 진행 중, host-pick next", tl2[0]["status"] == "done" and tl2[1]["status"] == "now" and tl2[2]["status"] == "next", [(x["key"], x["status"], x["dd"]) for x in tl2[:3]])
    tl3 = page.evaluate("() => window.SS2027.computeTimeline(new Date(2026, 11, 30, 9, 0))")
    check("timeline 2026-12-30: host-open 진행 중, host-close D-19", tl3[0]["status"] == "now" and tl3[1]["dd"] == "D-19", (tl3[0], tl3[1]))


def run_pass1(browser, base):
    print("\n=== PASS 1 — Mobile 390x844 ===")
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True,
                              permissions=["clipboard-read", "clipboard-write"], accept_downloads=True)
    page = ctx.new_page()
    probe = PageProbe(page, base)
    page.goto(base, wait_until="load")
    page.wait_for_timeout(300)

    check("title contains 스마트서비스", "스마트서비스" in page.title(), page.title())
    check("hero h1 visible", page.is_visible(".hero h1"), "hero")
    check("4 tabs rendered", page.locator(".tab").count() == 4, page.locator(".tab").count())
    lay = page.evaluate(LAYOUT_JS)
    check("initial overflow 0 @390", lay["overflow"] <= 0 and lay["count"] == 0, lay)

    unit_tests(page)

    # ---- diagnosis UI ----
    check("initial grade 아직 답하지 않았어요", page.inner_text("#resGrade") == "아직 답하지 않았어요", page.inner_text("#resGrade"))
    check("initial gauge 0", page.text_content("#gaugeText") == "0", page.text_content("#gaugeText"))
    for k in ["service", "data", "goal", "growth"]:
        page.click('[data-yn="%s"][data-val="1"]' % k)
        page.wait_for_timeout(60)
    check("core 4 yes → 60점 · 신청 가능(보완 필요)", page.text_content("#gaugeText") == "60" and page.inner_text("#resGrade") == "신청 가능 — 보완 필요",
          (page.text_content("#gaugeText"), page.inner_text("#resGrade")))
    page.click('[data-yn="nonmetro"][data-val="1"]')
    page.wait_for_timeout(80)
    check("+nonmetro → 75점 · 신청 권장", page.text_content("#gaugeText") == "75" and page.inner_text("#resGrade") == "신청 권장 — 조금만 보완",
          (page.text_content("#gaugeText"), page.inner_text("#resGrade")))
    page.click('[data-yn="ready"][data-val="1"]')
    page.wait_for_timeout(80)
    check("+ready → 85점 · 신청 유력", page.text_content("#gaugeText") == "85" and page.inner_text("#resGrade").startswith("신청 유력"),
          (page.text_content("#gaugeText"), page.inner_text("#resGrade")))
    check("pill list shows answered pills", page.locator("#pillList .pill.ok").count() == 6, page.locator("#pillList .pill.ok").count())
    # toggle data to no
    page.click('[data-yn="data"][data-val="0"]')
    page.wait_for_timeout(100)
    check("data no → 신청 전 보완 필요", page.inner_text("#resGrade") == "신청 전 보완 필요", page.inner_text("#resGrade"))
    check("todo mentions 자체 데이터 보유", "자체 데이터 보유" in page.inner_text("#todoList"), page.inner_text("#todoList")[:120])
    page.click('[data-yn="data"][data-val="1"]')
    page.wait_for_timeout(100)
    check("data yes again → 신청 유력 복귀", page.inner_text("#resGrade").startswith("신청 유력"), page.inner_text("#resGrade"))
    lay = page.evaluate(LAYOUT_JS)
    check("overflow 0 diag answered @390", lay["overflow"] <= 0 and lay["count"] == 0, lay)

    page.click("#diagExample")
    page.wait_for_timeout(300)
    check("diagExample → 95점 · 신청 유력", page.text_content("#gaugeText") == "95" and page.inner_text("#resGrade").startswith("신청 유력"),
          (page.text_content("#gaugeText"), page.inner_text("#resGrade")))
    check("handbar text reflects grade", "신청 유력" in page.inner_text("#hbText"), page.inner_text("#hbText"))
    page.screenshot(path=os.path.join(SHOT_DIR, "01_mobile_diag_example.png"), full_page=False)
    page.click("#diagReset")
    page.wait_for_timeout(200)
    check("diagReset → 아직 답하지 않았어요", page.inner_text("#resGrade") == "아직 답하지 않았어요", page.inner_text("#resGrade"))

    # ---- calculator tab ----
    page.click('.tab[data-panel="calc"]')
    page.wait_for_timeout(200)
    check("calc panel visible", page.is_visible("#panel-calc") and page.is_hidden("#panel-diag"), "calc")
    check("default new/metro 1억 → 정부지원 5,000만", page.inner_text("#c-gov") == "5,000만 원" and page.inner_text("#k-self") == "5,000만 원",
          (page.inner_text("#c-gov"), page.inner_text("#k-self")))
    check("initial state = new/metro/1억", page.get_attribute('[data-type="new"]', "aria-pressed") == "true" and page.get_attribute('[data-region="metro"]', "aria-pressed") == "true",
          (page.get_attribute('[data-type="new"]', "aria-pressed"), page.get_attribute('[data-region="metro"]', "aria-pressed")))
    page.click('[data-region="nonmetro"]')
    page.wait_for_timeout(150)
    check("nonmetro → 정부지원 7,000만 / 자부담 3,000만", page.inner_text("#k-gov") == "7,000만 원" and page.inner_text("#k-self") == "3,000만 원",
          (page.inner_text("#k-gov"), page.inner_text("#k-self")))
    check("nonmetro pill shows 70%·가점 2점", "70%" in page.inner_text("#c-pills") and "가점 2점" in page.inner_text("#c-pills"), page.inner_text("#c-pills"))
    check("compare cards: metro 5,000만 vs nonmetro 7,000만", page.inner_text("#cmp-metro-gov") == "5,000만 원" and page.inner_text("#cmp-non-gov") == "7,000만 원",
          (page.inner_text("#cmp-metro-gov"), page.inner_text("#cmp-non-gov")))
    check("compare diff text 2,000만", "2,000만 원" in page.inner_text("#cmp-diff"), page.inner_text("#cmp-diff"))
    # total input
    page.fill("#in-total", "13500")
    page.wait_for_timeout(200)
    check("total 13,500 nonmetro → 9,450만 / 4,050만", page.inner_text("#k-gov") == "9,450만 원" and page.inner_text("#k-self") == "4,050만 원",
          (page.inner_text("#k-gov"), page.inner_text("#k-self")))
    check("total 13,500 → eff 70%", page.inner_text("#k-eff") == "70%", page.inner_text("#k-eff"))
    check("quick chip 한도 highlighted", "on" in (page.get_attribute('.qbtn[data-total="13500"]', "class") or ""), page.get_attribute('.qbtn[data-total="13500"]', "class"))
    # over cap clamp on blur
    page.fill("#in-total", "99999")
    page.locator("#in-total").blur()
    page.wait_for_timeout(200)
    check("total over cap clamps to 13,500", page.input_value("#in-total") == "13,500", page.input_value("#in-total"))
    # radio (slider) to 1억
    page.evaluate("() => { const r = document.getElementById('range-total'); r.value = '10000'; r.dispatchEvent(new Event('input', {bubbles:true})); }")
    page.wait_for_timeout(200)
    check("slider 10,000 → 7,000만 / 3,000만", page.inner_text("#k-gov") == "7,000만 원" and page.inner_text("#k-self") == "3,000만 원",
          (page.inner_text("#k-gov"), page.inner_text("#k-self")))
    # quick chip 5,000
    page.click('.qbtn[data-total="5000"]')
    page.wait_for_timeout(150)
    check("chip 5,000 nonmetro → 3,500만 / 1,500만", page.inner_text("#k-gov") == "3,500만 원" and page.inner_text("#k-self") == "1,500만 원",
          (page.inner_text("#k-gov"), page.inner_text("#k-self")))
    # upgrade (custom total 5,000만 is kept; check the cap note, then set 20,000)
    page.click('[data-type="upgrade"]')
    page.wait_for_timeout(200)
    check("upgrade → cap note 2억 4,500만, custom total kept", page.input_value("#in-total") == "5,000" and "24,500만 원" in page.inner_text("#total-cap-note"),
          (page.input_value("#in-total"), page.inner_text("#total-cap-note")))
    page.fill("#in-total", "20000")
    page.wait_for_timeout(200)
    check("upgrade nonmetro 2억 → gov 1억(한도), 이론 1억 4,000만", page.inner_text("#k-gov") == "10,000만 원" and "14,000만 원" in page.inner_text("#c-note"),
          (page.inner_text("#k-gov"), page.inner_text("#c-note")))
    check("upgrade capped pill", "최대 1억 원 한도 적용" in page.inner_text("#c-pills"), page.inner_text("#c-pills"))
    page.screenshot(path=os.path.join(SHOT_DIR, "03_mobile_calc_upgrade_capped.png"), full_page=False)
    # back to new, cap
    page.click('[data-type="new"]')
    page.wait_for_timeout(150)
    page.fill("#in-total", "13500")
    page.wait_for_timeout(150)
    check("new nonmetro cap → 9,450만 again", page.inner_text("#k-gov") == "9,450만 원", page.inner_text("#k-gov"))
    lay = page.evaluate(LAYOUT_JS)
    check("overflow 0 calc tab @390", lay["overflow"] <= 0 and lay["count"] == 0, lay)
    page.screenshot(path=os.path.join(SHOT_DIR, "02_mobile_calc.png"), full_page=False)

    # ---- draft tab ----
    page.click('.tab[data-panel="draft"]')
    page.wait_for_timeout(200)
    check("draft panel visible", page.is_visible("#panel-draft") and page.is_hidden("#panel-calc"), "draft")
    check("draft preview initially has placeholder", "[업체명 입력]" in page.inner_text("#draftOut"), page.inner_text("#draftOut")[:120])
    page.click("#draftExample")
    page.wait_for_timeout(300)
    dtxt = page.inner_text("#draftOut")
    check("draftExample output has company & sections", ("한결데이터" in dtxt) and ("1. 참여기업 개요" in dtxt) and ("8. 지원 규모" in dtxt), dtxt[:200])
    check("draftExample support line (new/nonmetro cap 9,450만)", "정부지원 9,450만 원 / 기업 자부담 4,050만 원" in dtxt, dtxt[-400:])
    page.fill("#d-company", "테스트상사")
    page.wait_for_timeout(200)
    check("editing company updates preview live", "테스트상사" in page.inner_text("#draftOut"), page.inner_text("#draftOut")[:80])
    page.fill("#d-idea", "상담 로그를 학습한 AI 예약 추천")
    page.wait_for_timeout(200)
    check("idea counter updates", page.inner_text("#cnt-idea").startswith("19 / 300"), page.inner_text("#cnt-idea"))
    page.click("#copyDraft")
    page.wait_for_timeout(350)
    clip = page.evaluate("() => navigator.clipboard.readText().catch(() => '')")
    check("copy draft → clipboard has company + section", ("테스트상사" in clip) and ("1. 참여기업 개요" in clip), clip[:100])
    # print stub
    page.evaluate("() => { window.__printed = 0; window.print = () => { window.__printed++; }; }")
    page.click("#printDraft")
    page.wait_for_timeout(150)
    check("print button calls window.print", page.evaluate("() => window.__printed") == 1, page.evaluate("() => window.__printed"))
    # TXT download
    with page.expect_download(timeout=8000) as dl:
        page.click("#downloadDraft")
    download = dl.value
    fname = download.suggested_filename
    path = os.path.join(SHOT_DIR, "sample_draft.txt")
    download.save_as(path)
    content = open(path, encoding="utf-8-sig").read()
    check("TXT download has .txt name with company", fname.endswith(".txt") and "테스트상사" in fname, fname)
    check("TXT download content matches draft", ("테스트상사" in content) and ("1. 참여기업 개요" in content) and ("초안" in content), content[:120])
    lay = page.evaluate(LAYOUT_JS)
    check("overflow 0 draft tab @390", lay["overflow"] <= 0 and lay["count"] == 0, lay)
    page.screenshot(path=os.path.join(SHOT_DIR, "04_mobile_draft.png"), full_page=False)

    # ---- persistence (reload) ----
    page.reload(wait_until="load")
    page.wait_for_timeout(300)
    check("reload keeps draft company (테스트상사)", page.input_value("#d-company") == "테스트상사", page.input_value("#d-company"))
    check("reload keeps region/type/total (hash #draft)", page.get_attribute(".tab[data-panel='draft']", "aria-selected") == "true", page.get_attribute(".tab[data-panel='draft']", "aria-selected"))
    check("reload keeps calc state (nonmetro/new/13,500)", page.inner_text("#k-gov") == "9,450만 원", page.inner_text("#k-gov"))
    st = page.evaluate("() => Object.keys(localStorage).filter(k => k.startsWith('smart-service-2027:v1'))")
    check("localStorage holds state key", STORAGE_KEY in st, st)

    # ---- info tab ----
    page.click('.tab[data-panel="info"]')
    page.wait_for_timeout(250)
    check("info panel visible", page.is_visible("#panel-info") and page.is_hidden("#panel-draft"), "info")
    check("timeline renders 7 items", page.locator("#timeline .tl").count() == 7, page.locator("#timeline .tl").count())
    dds = page.locator("#timeline .dd").all_inner_texts()
    check("timeline dd labels valid", all(("D-" in x) or x in ("진행 중", "완료", "D-DAY") for x in dds), dds)
    itxt = page.inner_text("#panel-info")
    check("info facts include 100억/70%/1억 3,500만/10곳", all(x in itxt for x in ["100억", "70%", "1억 3,500만", "10곳"]), "facts")
    check("info has 5 FAQ items", page.locator("#panel-info details.faq").count() == 5, page.locator("#panel-info details.faq").count())
    check("disclaimer present", "선정·지급을 보장하지 않습니다" in itxt, "disclaimer")
    lay = page.evaluate(LAYOUT_JS)
    check("overflow 0 info tab @390", lay["overflow"] <= 0 and lay["count"] == 0, lay)
    page.screenshot(path=os.path.join(SHOT_DIR, "05_mobile_info.png"), full_page=False)

    # wipeAll
    page.click("#wipeAll")
    page.wait_for_timeout(250)
    st = page.evaluate("() => Object.keys(localStorage).filter(k => k.startsWith('smart-service-2027:v1'))")
    check("wipeAll removes state key", len(st) == 0, st)
    page.click('.tab[data-panel="diag"]')
    page.wait_for_timeout(150)
    check("after wipeAll grade reset", page.inner_text("#resGrade") == "아직 답하지 않았어요", page.inner_text("#resGrade"))
    page.click('.tab[data-panel="draft"]')
    page.wait_for_timeout(150)
    check("after wipeAll draft company empty", page.input_value("#d-company") == "", page.input_value("#d-company"))

    # ---- share (fallback clipboard) ----
    page.click("#shareBtn")
    page.wait_for_timeout(350)
    clip2 = page.evaluate("() => navigator.clipboard.readText().catch(() => '')")
    check("share works (native or clipboard fallback)", ("스마트서비스" in clip2) or ("링크를 복사" in page.inner_text("#toast")), (clip2[:80], page.inner_text("#toast")))

    # ---- theme ----
    page.click('.tab[data-panel="diag"]')
    page.wait_for_timeout(150)
    t0 = page.get_attribute("html", "data-theme")
    page.click("#themeBtn")
    page.wait_for_timeout(200)
    t1 = page.get_attribute("html", "data-theme")
    check("theme toggles", t0 != t1 and t1 in ("light", "dark"), (t0, t1))
    page.screenshot(path=os.path.join(SHOT_DIR, "06_mobile_diag_%s.png" % t1), full_page=False)
    page.reload(wait_until="load")
    page.wait_for_timeout(300)
    check("theme persists after reload", page.get_attribute("html", "data-theme") == t1, page.get_attribute("html", "data-theme"))

    ext = probe.external_requests()
    check("external requests 0 (network)", len(ext) == 0, ext[:5])
    check("console errors 0", len(probe.console_errors) == 0, probe.console_errors[:3])
    check("page errors 0", len(probe.page_errors) == 0, probe.page_errors[:3])
    check("bad responses 0", len(probe.bad_responses) == 0, probe.bad_responses[:3])
    rev = page.evaluate(REVENUE_JS)
    check("no revenue surfaces (tags/anchors/words)", rev["badTags"] == [] and rev["externalAnchors"] == [] and rev["revenueHits"] == [], rev)
    ctx.close()


def run_pass2(browser, base):
    print("\n=== PASS 2 — Desktop 1440x900 ===")
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    page = ctx.new_page()
    probe = PageProbe(page, base)
    page.goto(base, wait_until="load")
    page.wait_for_timeout(300)
    lay = page.evaluate(LAYOUT_JS)
    check("desktop overflow 0 @1440", lay["overflow"] <= 0 and lay["count"] == 0, lay)
    page.click("#diagExample")
    page.wait_for_timeout(300)
    lay = page.evaluate(LAYOUT_JS)
    check("desktop overflow 0 diag example", lay["overflow"] <= 0 and lay["count"] == 0, lay)
    page.screenshot(path=os.path.join(SHOT_DIR, "10_desktop_diag.png"), full_page=False)
    page.click('.tab[data-panel="calc"]')
    page.wait_for_timeout(250)
    cols = page.evaluate("() => getComputedStyle(document.querySelector('#panel-calc .calc-cols')).gridTemplateColumns")
    check("desktop calc two columns", len(cols.split(" ")) == 2, cols)
    page.click('[data-region="nonmetro"]')
    page.wait_for_timeout(150)
    check("desktop nonmetro 1억 → 7,000만", page.inner_text("#k-gov") == "7,000만 원", page.inner_text("#k-gov"))
    page.screenshot(path=os.path.join(SHOT_DIR, "11_desktop_calc.png"), full_page=False)
    page.click('.tab[data-panel="draft"]')
    page.wait_for_timeout(200)
    page.click("#draftExample")
    page.wait_for_timeout(300)
    lay = page.evaluate(LAYOUT_JS)
    check("desktop overflow 0 draft", lay["overflow"] <= 0 and lay["count"] == 0, lay)
    page.screenshot(path=os.path.join(SHOT_DIR, "12_desktop_draft.png"), full_page=False)
    page.click('.tab[data-panel="info"]')
    page.wait_for_timeout(200)
    lay = page.evaluate(LAYOUT_JS)
    check("desktop overflow 0 info", lay["overflow"] <= 0 and lay["count"] == 0, lay)
    page.click('.tab[data-panel="calc"]')
    page.wait_for_timeout(150)
    if page.get_attribute("html", "data-theme") != "dark":
        page.click("#themeBtn")
        page.wait_for_timeout(200)
    page.screenshot(path=os.path.join(SHOT_DIR, "13_desktop_calc_dark.png"), full_page=False)
    ext = probe.external_requests()
    check("desktop external requests 0", len(ext) == 0, ext[:5])
    check("desktop console errors 0", len(probe.console_errors) == 0, probe.console_errors[:3])
    check("desktop page errors 0", len(probe.page_errors) == 0, probe.page_errors[:3])
    check("desktop bad responses 0", len(probe.bad_responses) == 0, probe.bad_responses[:3])
    ctx.close()


def main():
    srv, base = start_server()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            run_pass1(browser, base)
            run_pass2(browser, base)
            browser.close()
    finally:
        srv.shutdown()
    passed = sum(1 for x in RESULTS if x["ok"])
    total = len(RESULTS)
    report = {"app": "smart-service-2027", "passed": passed, "total": total, "results": RESULTS}
    with open(os.path.join(SHOT_DIR, "verify_report.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    print("\nRESULT: %d / %d passed" % (passed, total))
    if passed != total:
        for x in RESULTS:
            if not x["ok"]:
                print("  FAILED:", x["name"], "::", x["detail"][:300])
        raise SystemExit(1)


if __name__ == "__main__":
    main()
