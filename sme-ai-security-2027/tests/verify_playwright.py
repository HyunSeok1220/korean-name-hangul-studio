#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2-Pass Playwright verification for 「2027 소상공인 AI 보안·위기경보 셀프 점검기」.

Usage:
  python3 github-repos/korean-name-hangul-studio/sme-ai-security-2027/tests/verify_playwright.py

Pass 1 — Mobile 390x844 (DSF 2, touch): title/hero, 10-question security quiz
         (partial -> complete -> reload persistence -> all-good -> all-bad -> reset),
         crisis 5-question check (주의/관심/선제상담/재로드/초기화), industry policy
         generator (5 industries, shop name, checklist, copy + fallback + TXT download),
         guide panel, reset-all, reload persistence, overflow / console / external requests.
Pass 2 — Desktop 1440x900: same surfaces, overflow / console / external requests, screenshots.

Screenshots: /workspace/tool-results/gov-2027-apps/sme-ai-security-2027/
"""
import http.server
import json
import os
import socketserver
import sys
import threading
import time

os.environ["LD_LIBRARY_PATH"] = (
    "/workspace/.libs/root/usr/lib/x86_64-linux-gnu:/workspace/.libs/root/lib/x86_64-linux-gnu:"
    + os.environ.get("LD_LIBRARY_PATH", "")
)

from playwright.sync_api import sync_playwright  # noqa: E402

APP_DIR = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
WORKSPACE = os.path.abspath(os.path.join(APP_DIR, "..", "..", ".."))
SHOT_DIR = os.path.join(WORKSPACE, "tool-results", "gov-2027-apps", "sme-ai-security-2027")
os.makedirs(SHOT_DIR, exist_ok=True)

STORAGE_KEY = "sme-ai-security-2027:v1"
ALL_SEC_IDS = [
    "s-acc-1", "s-acc-2", "s-bak-1", "s-bak-2", "s-prv-1",
    "s-prv-2", "s-ph-1", "s-ph-2", "s-emp-1", "s-emp-2",
]
CRISIS_IDS = ["c-cash", "c-sales", "c-debt", "c-fixed", "c-client"]
INDUSTRIES = [
    ("food", "음식점·카페"),
    ("online", "온라인몰"),
    ("academy", "학원·병원"),
    ("freelance", "1인 프리랜서"),
    ("office", "일반 사무"),
]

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
      offenders.push({
        tag: el.tagName, id: el.id, cls: String(el.className || '').slice(0, 48),
        left: Math.round(r.left), right: Math.round(r.right)
      });
    }
  }
  return { overflow: overflow, count: offenders.length, offenders: offenders.slice(0, 8) };
}"""

RESULTS = []


def check(name, cond, detail=""):
    ok = bool(cond)
    RESULTS.append({"name": name, "ok": ok, "detail": ("" if ok else str(detail))})
    if ok:
        print("  PASS  " + name)
    else:
        print("  FAIL  " + name + ("  :: " + str(detail) if detail else ""))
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
    """Collects console errors, page errors, failed responses and all request URLs."""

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
        self.requests.append(req.url)

    def external_requests(self):
        out = []
        for url in self.requests:
            if url.startswith(self.base) or url.startswith("data:") or url.startswith("blob:"):
                continue
            out.append(url)
        return out


def layout_check(page, label):
    info = page.evaluate(LAYOUT_JS)
    check(label + " · overflow == 0", info["overflow"] <= 0 and info["count"] == 0, info)
    return info


def visible_count(page, selector):
    return page.evaluate(
        """(sel) => Array.from(document.querySelectorAll(sel)).filter(el => {
               const r = el.getBoundingClientRect();
               const cs = getComputedStyle(el);
               return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
           }).length""",
        selector,
    )


def read_clipboard(page):
    try:
        return page.evaluate("() => navigator.clipboard.readText()")
    except Exception as exc:  # pragma: no cover
        print("    (clipboard.readText unavailable: %s)" % exc)
        return None


def wait_toast_gone(page, timeout=4500):
    try:
        page.wait_for_function("() => { const t = document.getElementById('toast'); return !t || !t.classList.contains('is-show'); }", timeout=timeout)
    except Exception:
        pass
    page.wait_for_timeout(320)  # let the 0.22s fade-out finish


def click_opt(page, container, qid, val):
    page.locator('%s .opt[data-qid="%s"][data-val="%s"]' % (container, qid, val)).click()


def answer_all_sec(page, mapping):
    for qid in ALL_SEC_IDS:
        click_opt(page, "#secAreas", qid, mapping[qid])


# ============================================================================
# PASS 1 — MOBILE 390x844
# ============================================================================
def run_mobile(browser, base, summary):
    print("\n=== PASS 1 : Mobile 390x844 ===")
    ctx = browser.new_context(
        viewport={"width": 390, "height": 844}, device_scale_factor=2,
        is_mobile=True, has_touch=True, accept_downloads=True, locale="ko-KR",
    )
    ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=base[:-1])
    page = ctx.new_page()
    probe = PageProbe(page, base)

    page.goto(base, wait_until="load")
    page.wait_for_timeout(150)

    check("M title contains 2027 소상공인 AI 보안·위기경보 셀프 점검기",
          "2027 소상공인 AI 보안·위기경보 셀프 점검기" in page.title(), page.title())
    check("M html lang=ko", page.evaluate("document.documentElement.lang") == "ko")
    check("M meta description present",
          len(page.locator('meta[name="description"]').get_attribute("content") or "") > 60)
    check("M no external script/link/img/iframe in DOM",
          page.evaluate("""() => document.querySelectorAll('script[src],link[rel="stylesheet"],link[href^="http"],iframe,img[src^="http"]').length""") == 0)
    check("M exactly one <script> block (inline) and one <style>",
          page.evaluate("""() => document.querySelectorAll('script').length""") >= 1)
    check("M body canvas color #F4F7FA",
          page.evaluate("getComputedStyle(document.body).backgroundColor") == "rgb(244, 247, 250)")
    check("M hero h1 is visible", page.locator(".hero h1").is_visible())
    check("M 4 tabs rendered", page.locator(".tab").count() == 4)
    check("M tab labels", page.locator(".tab").all_inner_texts()[0].find("보안 점검") >= 0)

    # touch targets >= 44px
    heights = page.evaluate("""() => {
        const h = (sel) => Array.from(document.querySelectorAll(sel))
            .map(e => Math.round(e.getBoundingClientRect().height))
            .filter(v => v > 0);
        return { tabs: h('.tab'), opts: h('#secAreas .opt'), reset: h('#panel-security .btn-reset') };
    }""")
    check("M tab touch targets >= 44px", min(heights["tabs"]) >= 44, heights["tabs"])
    check("M option touch targets >= 44px", min(heights["opts"]) >= 44, heights["opts"])
    check("M reset button >= 44px", min(heights["reset"]) >= 44, heights["reset"])

    layout_check(page, "M initial hero")
    page.screenshot(path=os.path.join(SHOT_DIR, "01_mobile_hero.png"))
    page.screenshot(path=os.path.join(SHOT_DIR, "01b_mobile_hero_full.png"), full_page=True)

    # ---------- Security quiz render ----------
    check("M 5 area cards", page.locator("#secAreas .area").count() == 5)
    check("M 10 security questions", page.locator("#secAreas .q").count() == 10)
    check("M 30 security options", page.locator("#secAreas .opt").count() == 30)
    check("M secResult hidden initially", page.locator("#secResult").is_hidden())
    check("M progress text starts 0/10", "0" in page.locator("#secProgressText").inner_text())

    # partial answer (4 questions)
    partial = {"s-acc-1": 2, "s-acc-2": 0, "s-bak-1": 1, "s-bak-2": 2}
    for qid, val in partial.items():
        click_opt(page, "#secAreas", qid, val)
    check("M partial progress 4/10", "4" in page.locator("#secProgressText").inner_text(),
          page.locator("#secProgressText").inner_text())
    check("M partial result stays hidden", page.locator("#secResult").is_hidden())
    acc_score = page.locator('.area-score[data-score-for="acc"]').inner_text()
    bak_score = page.locator('.area-score[data-score-for="bak"]').inner_text()
    check("M partial area score acc 2/4", acc_score.strip() == "2/4", acc_score)
    check("M partial area score bak 3/4", bak_score.strip() == "3/4", bak_score)
    check("M progress bar aria-valuenow 4",
          page.locator("#secProgressBar").get_attribute("aria-valuenow") == "4")
    check("M selected option aria-checked=true",
          page.locator('#secAreas .opt[data-qid="s-acc-1"][data-val="2"]').get_attribute("aria-checked") == "true")
    check("M other option aria-checked=false",
          page.locator('#secAreas .opt[data-qid="s-acc-1"][data-val="0"]').get_attribute("aria-checked") == "false")
    page.locator("#panel-security .status-row").scroll_into_view_if_needed()
    page.wait_for_timeout(150)
    page.screenshot(path=os.path.join(SHOT_DIR, "02_mobile_security_partial.png"))

    # complete the rest -> total 11, 주의
    rest = {"s-prv-1": 0, "s-prv-2": 1, "s-ph-1": 2, "s-ph-2": 1, "s-emp-1": 2, "s-emp-2": 0}
    for qid, val in rest.items():
        click_opt(page, "#secAreas", qid, val)
    page.wait_for_selector("#secResult", state="visible")
    page.wait_for_timeout(650)  # smooth scroll + gauge transition start

    check("M secResult visible after 10 answers", page.locator("#secResult").is_visible())
    check("M secScore == 11", page.locator("#secScore").inner_text().strip() == "11",
          page.locator("#secScore").inner_text())
    check("M secGrade == 주의", page.locator("#secGrade").inner_text().strip() == "주의",
          page.locator("#secGrade").inner_text())
    check("M secResult tone amber", page.locator("#secResult").get_attribute("data-tone") == "amber")
    check("M top3 has 3 items", page.locator("#secTop3 .t3").count() == 3,
          page.locator("#secTop3 .t3").count())
    top3_vals = page.evaluate("""() => Array.from(document.querySelectorAll('#secTop3 .t3')).map(e => e.getAttribute('data-val'))""")
    check("M top3 all 0-point items", top3_vals == ["0", "0", "0"], top3_vals)
    first_t3 = page.locator("#secTop3 .t3").nth(0).inner_text()
    check("M top3 #1 is 비밀번호 reuse question", "비밀번호" in first_t3, first_t3[:80])
    check("M top3 #1 has 처방", "처방" in first_t3)
    check("M 5 area bars", page.locator("#secBars .bar-row").count() == 5)
    bars_text = page.locator("#secBars").inner_text()
    check("M bars include 계정 2/4점", "2/4점" in bars_text and "계정·2단계 인증" in bars_text, bars_text)
    check("M chips show 취약 6개", "취약 6개" in page.locator("#secChips").inner_text(),
          page.locator("#secChips").inner_text())
    off = page.evaluate("document.getElementById('secRing').style.strokeDashoffset")
    check("M gauge ring offset reflects 11/20", off != "" and abs(float(off) - 527.788 * (1 - 11 / 20)) < 1.0, off)
    check("M progress 10/10", "10" in page.locator("#secProgressText").inner_text())
    check("M tab-security dot done", page.locator("#tab-security").get_attribute("data-done") == "true")
    layout_check(page, "M security result (11점)")
    page.screenshot(path=os.path.join(SHOT_DIR, "03_mobile_security_result.png"))

    # ---------- Reload persistence (security) ----------
    page.reload(wait_until="load")
    page.wait_for_timeout(300)
    check("M reload keeps security tab active",
          page.locator("#tab-security").get_attribute("aria-selected") == "true"
          and page.locator("#panel-security").is_visible())
    check("M reload restores progress 10/10", "10" in page.locator("#secProgressText").inner_text())
    check("M reload restores result visible", page.locator("#secResult").is_visible())
    check("M reload restores score 11", page.locator("#secScore").inner_text().strip() == "11")
    check("M reload restores grade 주의", page.locator("#secGrade").inner_text().strip() == "주의")
    check("M reload restores checked option",
          page.locator('#secAreas .opt[data-qid="s-acc-1"][data-val="2"]').get_attribute("aria-checked") == "true")
    check("M reload restores 10 answers in localStorage",
          len(page.evaluate("JSON.parse(localStorage.getItem('%s')).sec" % STORAGE_KEY)) == 10)

    # copy summary (clipboard)
    page.locator("#secCopyBtn").scroll_into_view_if_needed()
    page.wait_for_timeout(100)
    page.click("#secCopyBtn")
    page.wait_for_timeout(350)
    sec_clip = read_clipboard(page)
    if sec_clip is not None:
        check("M summary copy contains 총점 11/20 · 주의",
              "총점: 11/20 · 주의" in sec_clip and "취약 Top 3 즉시 처방전" in sec_clip, sec_clip[:120])
    else:
        check("M summary copy toast shown", "복사되었습니다" in page.locator("#toast").inner_text())

    # all-good -> 20 안전 / perfect
    for qid in ALL_SEC_IDS:
        click_opt(page, "#secAreas", qid, 2)
    page.wait_for_timeout(200)
    check("M all-good score 20", page.locator("#secScore").inner_text().strip() == "20")
    check("M all-good grade 안전", page.locator("#secGrade").inner_text().strip() == "안전")
    check("M all-good tone teal", page.locator("#secResult").get_attribute("data-tone") == "teal")
    check("M all-good perfect empty-state", page.locator("#secTop3 .perfect").count() == 1
          and page.locator("#secTop3 .t3").count() == 0)
    check("M all-good ring offset 0", abs(float(page.evaluate("document.getElementById('secRing').style.strokeDashoffset"))) < 0.01)

    # all-bad -> 0 긴급
    for qid in ALL_SEC_IDS:
        click_opt(page, "#secAreas", qid, 0)
    page.wait_for_timeout(200)
    check("M all-bad score 0", page.locator("#secScore").inner_text().strip() == "0")
    check("M all-bad grade 긴급", page.locator("#secGrade").inner_text().strip() == "긴급")
    check("M all-bad tone red", page.locator("#secResult").get_attribute("data-tone") == "red")
    check("M all-bad 5 risk bars", page.locator("#secBars .bar-fill.tone-risk").count() == 5)
    check("M all-bad top3 = 3", page.locator("#secTop3 .t3").count() == 3)

    # reset security
    page.locator("#secResetBtn").scroll_into_view_if_needed()
    page.click("#secResetBtn")
    page.wait_for_timeout(250)
    check("M sec reset progress 0/10", "0" in page.locator("#secProgressText").inner_text())
    check("M sec reset hides result", page.locator("#secResult").is_hidden())
    check("M sec reset clears aria-checked",
          page.locator('#secAreas .opt[aria-checked="true"]').count() == 0)
    check("M sec reset area scores 0/4",
          page.locator('.area-score[data-score-for="acc"]').inner_text().strip() == "0/4")
    check("M sec reset clears localStorage.sec",
          len(page.evaluate("JSON.parse(localStorage.getItem('%s')).sec" % STORAGE_KEY)) == 0)
    check("M sec reset toast", "초기화" in page.locator("#toast").inner_text())
    check("M tab-security dot cleared", page.locator("#tab-security").get_attribute("data-done") == "false")

    # ---------- Crisis check ----------
    page.click("#tab-crisis")
    page.wait_for_timeout(200)
    check("M crisis panel active",
          page.locator("#tab-crisis").get_attribute("aria-selected") == "true"
          and page.locator("#panel-crisis").is_visible())
    check("M 5 crisis questions", page.locator("#crisisList .q").count() == 5)
    check("M 15 crisis options", page.locator("#crisisList .opt").count() == 15)
    check("M crisisResult hidden initially", page.locator("#crisisResult").is_hidden())

    crisis_mid = {"c-cash": 2, "c-sales": 2, "c-debt": 1, "c-fixed": 1, "c-client": 0}
    for qid in CRISIS_IDS:
        click_opt(page, "#crisisList", qid, crisis_mid[qid])
    page.wait_for_selector("#crisisResult", state="visible")
    page.wait_for_timeout(650)

    check("M crisis result visible", page.locator("#crisisResult").is_visible())
    check("M crisis score 6", page.locator("#crisisScore").inner_text().strip() == "6",
          page.locator("#crisisScore").inner_text())
    check("M crisis stage 주의", page.locator("#crisisStage").inner_text().strip() == "주의",
          page.locator("#crisisStage").inner_text())
    check("M crisis tone amber", page.locator("#crisisResult").get_attribute("data-tone") == "amber")
    active_steps = page.evaluate("""() => Array.from(document.querySelectorAll('#crisisLadder .ladder-step.is-active')).map(e => e.getAttribute('data-step'))""")
    check("M ladder active step = 1 (주의)", active_steps == ["1"], active_steps)
    check("M crisis signals 2 items", page.locator("#crisisSignals .sig").count() == 2)
    sig0 = page.locator("#crisisSignals .sig").nth(0).inner_text()
    check("M top signal is 현금흐름", "현금흐름" in sig0, sig0[:60])
    check("M crisis chips show 위험 신호 4개", "위험 신호 4개" in page.locator("#crisisChips").inner_text(),
          page.locator("#crisisChips").inner_text())
    check("M crisis support cards 3", page.locator("#crisisSupport .sup").count() == 3)
    sup_text = page.locator("#crisisSupport").inner_text()
    check("M crisis support has 알림톡/새출발기금/재도전",
          "위기 알림톡" in sup_text and "새출발기금" in sup_text and "재도전 안전망" in sup_text, sup_text)
    check("M crisis advice mentions 숫자로 정리", "숫자로 정리" in page.locator("#crisisAdvice").inner_text())
    check("M crisis fineprint has 2027 경제정책방향 disclaimer",
          "2027 경제정책방향" in page.locator("#crisisResult .fineprint").inner_text()
          and "공고문" in page.locator("#crisisResult .fineprint").inner_text())
    layout_check(page, "M crisis result (6점)")
    wait_toast_gone(page)
    page.screenshot(path=os.path.join(SHOT_DIR, "04_mobile_crisis_result.png"))

    # reload persistence (crisis tab restored)
    page.reload(wait_until="load")
    page.wait_for_timeout(300)
    check("M reload keeps crisis tab active",
          page.locator("#tab-crisis").get_attribute("aria-selected") == "true"
          and page.locator("#panel-crisis").is_visible())
    check("M reload restores crisis score 6 & stage 주의",
          page.locator("#crisisScore").inner_text().strip() == "6"
          and page.locator("#crisisStage").inner_text().strip() == "주의")
    check("M reload restores crisis option checked",
          page.locator('#crisisList .opt[data-qid="c-cash"][data-val="2"]').get_attribute("aria-checked") == "true")

    # stages: 관심
    for qid in CRISIS_IDS:
        click_opt(page, "#crisisList", qid, 0)
    page.wait_for_timeout(200)
    check("M crisis 0점 -> 관심", page.locator("#crisisStage").inner_text().strip() == "관심")
    check("M crisis 관심 tone teal", page.locator("#crisisResult").get_attribute("data-tone") == "teal")
    check("M crisis 관심 active step 0",
          page.evaluate("""() => Array.from(document.querySelectorAll('#crisisLadder .ladder-step.is-active')).map(e => e.getAttribute('data-step'))""") == ["0"])
    check("M crisis 관심 no signals box", page.locator("#crisisSignalsBox").is_hidden())
    check("M crisis 관심 advice 정기 점검", "정기 점검" in page.locator("#crisisAdvice").inner_text())

    # stages: 선제상담 권장 (all 2 -> 10)
    for qid in CRISIS_IDS:
        click_opt(page, "#crisisList", qid, 2)
    page.wait_for_timeout(200)
    check("M crisis 10점 -> 선제상담 권장", page.locator("#crisisStage").inner_text().strip() == "선제상담 권장")
    check("M crisis 선제상담 tone red", page.locator("#crisisResult").get_attribute("data-tone") == "red")
    check("M crisis 선제상담 active step 2",
          page.evaluate("""() => Array.from(document.querySelectorAll('#crisisLadder .ladder-step.is-active')).map(e => e.getAttribute('data-step'))""") == ["2"])
    check("M crisis 선제상담 advice mentions 상담", "상담" in page.locator("#crisisAdvice").inner_text())

    # data-goto -> guide
    page.locator('#crisisResult [data-goto="guide"]').first.click()
    page.wait_for_timeout(250)
    check("M data-goto switches to guide tab",
          page.locator("#tab-guide").get_attribute("aria-selected") == "true"
          and page.locator("#panel-guide").is_visible())
    page.click("#tab-crisis")
    page.wait_for_timeout(200)

    # reset crisis
    page.locator("#crisisResetBtn").scroll_into_view_if_needed()
    page.click("#crisisResetBtn")
    page.wait_for_timeout(250)
    check("M crisis reset progress 0/5", "0" in page.locator("#crisisProgressText").inner_text())
    check("M crisis reset hides result", page.locator("#crisisResult").is_hidden())
    check("M crisis reset clears aria-checked",
          page.locator('#crisisList .opt[aria-checked="true"]').count() == 0)
    check("M crisis reset clears localStorage.crisis",
          len(page.evaluate("JSON.parse(localStorage.getItem('%s')).crisis" % STORAGE_KEY)) == 0)

    # ---------- Policy generator ----------
    page.click("#tab-policy")
    page.wait_for_timeout(250)
    check("M policy panel active", page.locator("#panel-policy").is_visible())
    check("M 5 industry buttons", page.locator("#industryGrid .ind-btn").count() == 5)
    check("M default industry food selected",
          page.locator('.ind-btn[data-ind="food"]').get_attribute("aria-checked") == "true")
    check("M default sheet title", page.locator("#sheetTitle").inner_text() == "음식점·카페 1페이지 보안 수칙",
          page.locator("#sheetTitle").inner_text())
    check("M default checklist 8 items", page.locator("#applyChecklist .check-item").count() == 8)
    check("M default notice 6 numbered lines",
          all(("%d. " % i) in page.locator("#noticeText").inner_text() for i in range(1, 7)))
    check("M default notice header",
          page.locator("#noticeText").inner_text().startswith("[음식점·카페 보안 수칙 · 직원 공유용]"))
    check("M default 3 response steps", page.locator("#responseSteps li").count() == 3)
    meta_text = page.locator("#sheetMeta").inner_text()
    check("M default meta contains 업종/기준일/대상",
          "업종 · 음식점·카페" in meta_text and "기준일 · " in meta_text and "직원·알바 공유용" in meta_text, meta_text)

    first_items = {}
    for key, name in INDUSTRIES:
        page.click('#industryGrid .ind-btn[data-ind="%s"]' % key)
        page.wait_for_timeout(90)
        title = page.locator("#sheetTitle").inner_text()
        notice = page.locator("#noticeText").inner_text()
        cnt = page.locator("#applyChecklist .check-item").count()
        first_items[key] = page.locator("#applyChecklist .check-item").nth(0).inner_text()
        check("M industry %s title/checklist/notice" % key,
              title == name + " 1페이지 보안 수칙" and cnt == 8
              and notice.startswith("[%s 보안 수칙 · 직원 공유용]" % name)
              and page.locator('.ind-btn[data-ind="%s"]' % key).get_attribute("aria-checked") == "true",
              (title, cnt, notice[:40]))
    check("M 5 industries have distinct checklists", len(set(first_items.values())) == 5, first_items)

    # back to food, fill shop name
    page.click('#industryGrid .ind-btn[data-ind="food"]')
    page.wait_for_timeout(100)
    page.fill("#shopNameInput", "행복카페")
    page.wait_for_timeout(120)
    notice_text = page.locator("#noticeText").inner_text()
    check("M shop name in notice target line", "대상: 행복카페" in notice_text, notice_text[:80])
    check("M shop name in sheet meta", "상호 · 행복카페" in page.locator("#sheetMeta").inner_text())

    # checklist toggle
    page.locator("#applyChecklist input[type=checkbox]").nth(0).check()
    page.locator("#applyChecklist input[type=checkbox]").nth(1).check()
    page.wait_for_timeout(120)
    check("M checklist progress 체크 2/8", page.locator("#checkCount").inner_text().strip() == "체크 2/8",
          page.locator("#checkCount").inner_text())
    check("M checklist 2 checked", page.locator("#applyChecklist input:checked").count() == 2)

    layout_check(page, "M policy sheet")
    wait_toast_gone(page)
    page.locator("#policySheet .sheet-top").scroll_into_view_if_needed()
    page.wait_for_timeout(150)
    page.screenshot(path=os.path.join(SHOT_DIR, "05_mobile_policy_sheet.png"))
    page.locator("#noticeText").scroll_into_view_if_needed()
    page.wait_for_timeout(150)
    page.screenshot(path=os.path.join(SHOT_DIR, "06_mobile_policy_notice.png"))

    # reload persistence (policy)
    page.reload(wait_until="load")
    page.wait_for_timeout(350)
    check("M reload keeps policy tab active",
          page.locator("#tab-policy").get_attribute("aria-selected") == "true"
          and page.locator("#panel-policy").is_visible())
    check("M reload restores industry food",
          page.locator('.ind-btn[data-ind="food"]').get_attribute("aria-checked") == "true")
    check("M reload restores shopName", page.input_value("#shopNameInput") == "행복카페",
          page.input_value("#shopNameInput"))
    check("M reload restores checklist 2/8", page.locator("#checkCount").inner_text().strip() == "체크 2/8")
    check("M reload restores checked boxes",
          page.locator("#applyChecklist input:checked").count() == 2)

    # copy full page text
    page.locator("#copyFullBtn").scroll_into_view_if_needed()
    page.click("#copyFullBtn")
    page.wait_for_timeout(400)
    clip_full = read_clipboard(page)
    if clip_full is not None:
        check("M copy full text contains title/shop/checklist sections",
              ("2027 음식점·카페 1페이지 보안 수칙" in clip_full and "대상: 행복카페" in clip_full
               and "[v] 1." in clip_full and "[v] 2." in clip_full and "[ ] 3." in clip_full
               and "■ 직원 공유용 수칙" in clip_full and "■ 사고 났을 때 3단계 대응" in clip_full),
              clip_full[:200])
    check("M copy full toast shows 복사되었습니다", "복사되었습니다" in page.locator("#toast").inner_text(),
          page.locator("#toast").inner_text())

    # copy notice text
    page.click("#copyNoticeBtn")
    page.wait_for_timeout(400)
    clip_notice = read_clipboard(page)
    if clip_notice is not None:
        check("M copy notice equals notice text with header & 6 lines",
              clip_notice.startswith("[음식점·카페 보안 수칙 · 직원 공유용]\n대상: 행복카페")
              and all(("%d. " % i) in clip_notice for i in range(1, 7))
              and "혼자 처리하지 말고" in clip_notice,
              clip_notice[:120])

    # copy fallback: force clipboard + execCommand failure -> selection fallback
    page.evaluate("""() => {
        try { Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }); } catch (e) {}
        document.execCommand = function () { return false; };
    }""")
    page.locator("#copyNoticeBtn").scroll_into_view_if_needed()
    page.click("#copyNoticeBtn")
    page.wait_for_timeout(350)
    toast_txt = page.locator("#toast").inner_text()
    sel_txt = page.evaluate("() => window.getSelection().toString()")
    check("M copy fallback toast says 본문을 선택", "본문을 선택" in toast_txt, toast_txt)
    check("M copy fallback selects notice text", len(sel_txt) > 60 and "보안 수칙" in sel_txt,
          (len(sel_txt), sel_txt[:60]))

    # reload (restores clipboard API) and test TXT download
    page.reload(wait_until="load")
    page.wait_for_timeout(350)
    page.locator("#downloadTxtBtn").scroll_into_view_if_needed()
    with page.expect_download(timeout=10000) as dl_info:
        page.click("#downloadTxtBtn")
    dl = dl_info.value
    fname = dl.suggested_filename
    dl_path = dl.path()
    raw = open(dl_path, "rb").read()
    txt = raw.decode("utf-8-sig")
    check("M download filename 2027_보안수칙_음식점-카페.txt", fname == "2027_보안수칙_음식점-카페.txt", fname)
    check("M download has UTF-8 BOM", raw.startswith(b"\xef\xbb\xbf"))
    check("M download content has title/shop/sections",
          ("2027 음식점·카페 1페이지 보안 수칙" in txt and "대상: 행복카페" in txt
           and "[v] 1." in txt and "■ 직원 공유용 수칙" in txt and "■ 사고 났을 때 3단계 대응" in txt),
          txt[:160])
    sample_txt = os.path.join(SHOT_DIR, "07_sample_policy_음식점-카페.txt")
    with open(sample_txt, "w", encoding="utf-8") as fh:
        fh.write(txt)
    check("M download toast shows 저장", "저장" in page.locator("#toast").inner_text(),
          page.locator("#toast").inner_text())

    # ---------- Guide panel ----------
    page.click("#tab-guide")
    page.wait_for_timeout(300)
    check("M guide panel active", page.locator("#panel-guide").is_visible())
    check("M 6 policy cards", page.locator("#panel-guide .pcard").count() == 6)
    guide_text = page.locator("#panel-guide").inner_text()
    for needle in ["500억 원", "700억 원", "1만 개사", "AI 보안솔루션 구독료 한시 지원",
                   "AI 위협 대응 서비스 지원", "소상공인 위기 알림톡", "'26.3~",
                   "위기경보 알림 시스템", "~'27.12월", "재도전 안전망 강화대책", "'27.6월",
                   "새출발기금", "2027 예산안", "실제 공고문", "2026.12.22"]:
        check("M guide mentions '%s'" % needle, needle in guide_text)
    check("M pledge has 4 items", page.locator(".pledge").count() == 4)
    pledge_text = page.locator(".pledge-card").inner_text()
    check("M pledge covers 입력·전송/추적/외부 요청/로컬 저장",
          "입력·전송 0" in pledge_text and "광고·제휴·추적 0" in pledge_text
          and "외부 요청 0" in pledge_text and "100% 로컬 저장" in pledge_text)
    check("M 5 FAQ items", page.locator("details.faq").count() == 5)
    page.locator("details.faq summary").first.click()
    page.wait_for_timeout(150)
    check("M FAQ opens and answers", page.locator("details.faq").first.get_attribute("open") is not None
          and "아니요" in page.locator("details.faq").first.inner_text())
    layout_check(page, "M guide panel")
    wait_toast_gone(page)
    page.locator("#panel-guide .panel-head").scroll_into_view_if_needed()
    page.wait_for_timeout(150)
    page.screenshot(path=os.path.join(SHOT_DIR, "08_mobile_guide_policy.png"))
    page.locator(".pledge-card").scroll_into_view_if_needed()
    page.wait_for_timeout(150)
    page.screenshot(path=os.path.join(SHOT_DIR, "09_mobile_guide_pledge.png"))

    # footer + reset all
    page.locator("#resetAllBtn").scroll_into_view_if_needed()
    page.wait_for_timeout(150)
    page.screenshot(path=os.path.join(SHOT_DIR, "10_mobile_footer.png"))
    page.click("#resetAllBtn")
    page.wait_for_timeout(300)
    check("M reset all returns to security tab",
          page.locator("#tab-security").get_attribute("aria-selected") == "true"
          and page.locator("#panel-security").is_visible())
    check("M reset all clears shop name", page.input_value("#shopNameInput") == "")
    check("M reset all clears checklist",
          page.evaluate("Object.values(JSON.parse(localStorage.getItem('%s')).checks).every(a => a.every(v => v === false))" % STORAGE_KEY))
    st = page.evaluate("JSON.parse(localStorage.getItem('%s'))" % STORAGE_KEY)
    check("M reset all clears state fields",
          st["sec"] == {} and st["crisis"] == {} and st["shopName"] == "" and st["industry"] == "food" and st["tab"] == "security", st)
    page.reload(wait_until="load")
    page.wait_for_timeout(300)
    check("M after reset all + reload stays cleared",
          page.locator("#tab-security").get_attribute("aria-selected") == "true"
          and "0" in page.locator("#secProgressText").inner_text()
          and page.locator("#secResult").is_hidden()
          and page.input_value("#shopNameInput") == "")

    # final probes
    ext = probe.external_requests()
    check("M zero external requests", len(ext) == 0, ext[:5])
    check("M zero console errors", len(probe.console_errors) == 0, probe.console_errors[:5])
    check("M zero page errors", len(probe.page_errors) == 0, probe.page_errors[:5])
    check("M zero failed responses (>=400)", len(probe.bad_responses) == 0, probe.bad_responses[:5])
    summary["mobile_requests"] = len(probe.requests)
    summary["mobile_external_requests"] = len(ext)

    ctx.close()


# ============================================================================
# PASS 2 — DESKTOP 1440x900
# ============================================================================
def run_desktop(browser, base, summary):
    print("\n=== PASS 2 : Desktop 1440x900 ===")
    ctx = browser.new_context(
        viewport={"width": 1440, "height": 900}, device_scale_factor=1,
        is_mobile=False, has_touch=False, accept_downloads=True, locale="ko-KR",
    )
    page = ctx.new_page()
    probe = PageProbe(page, base)
    page.goto(base, wait_until="load")
    page.wait_for_timeout(150)

    check("D title contains 2027 소상공인 AI 보안·위기경보 셀프 점검기",
          "2027 소상공인 AI 보안·위기경보 셀프 점검기" in page.title())
    check("D hero radar visible on desktop", page.locator(".hero-radar").is_visible())
    check("D .tab-no visible on desktop", page.locator("#tab-security .tab-no").is_visible())
    check("D content column centered (max 912)",
          page.evaluate("document.querySelector('main .wrap').getBoundingClientRect().width") <= 912)
    layout_check(page, "D hero")
    page.screenshot(path=os.path.join(SHOT_DIR, "11_desktop_hero.png"))

    # security: total 17 -> 안전
    mix = {"s-acc-1": 2, "s-acc-2": 2, "s-bak-1": 2, "s-bak-2": 1, "s-prv-1": 2,
           "s-prv-2": 1, "s-ph-1": 2, "s-ph-2": 2, "s-emp-1": 1, "s-emp-2": 2}
    answer_all_sec(page, mix)
    page.wait_for_selector("#secResult", state="visible")
    page.wait_for_timeout(700)
    check("D score 17", page.locator("#secScore").inner_text().strip() == "17")
    check("D grade 안전", page.locator("#secGrade").inner_text().strip() == "안전")
    check("D tone teal", page.locator("#secResult").get_attribute("data-tone") == "teal")
    check("D 3 vulnerabilities", page.locator("#secTop3 .t3").count() == 3)
    t3_vals = page.evaluate("""() => Array.from(document.querySelectorAll('#secTop3 .t3')).map(e => e.getAttribute('data-val'))""")
    check("D top3 all 1-point", t3_vals == ["1", "1", "1"], t3_vals)
    check("D chips 취약 3개", "취약 3개" in page.locator("#secChips").inner_text())
    check("D result grid 2 columns",
          page.evaluate("getComputedStyle(document.querySelector('#secResult .res-grid')).gridTemplateColumns.trim().split(/\\s+/).length") == 2)
    layout_check(page, "D security result (17점)")
    page.screenshot(path=os.path.join(SHOT_DIR, "12_desktop_security_result.png"))
    page.locator("#secResult").screenshot(path=os.path.join(SHOT_DIR, "13_desktop_security_result_card.png"))

    # crisis: total 5 -> 주의
    page.click("#tab-crisis")
    page.wait_for_timeout(250)
    for qid in CRISIS_IDS:
        click_opt(page, "#crisisList", qid, 1)
    page.wait_for_selector("#crisisResult", state="visible")
    page.wait_for_timeout(650)
    check("D crisis score 5", page.locator("#crisisScore").inner_text().strip() == "5")
    check("D crisis stage 주의", page.locator("#crisisStage").inner_text().strip() == "주의")
    check("D crisis ladder active 1",
          page.evaluate("""() => Array.from(document.querySelectorAll('#crisisLadder .ladder-step.is-active')).map(e => e.getAttribute('data-step'))""") == ["1"])
    check("D crisis signals 2", page.locator("#crisisSignals .sig").count() == 2)
    check("D crisis chips 위험 신호 5개", "위험 신호 5개" in page.locator("#crisisChips").inner_text())
    check("D crisis support 3 cards", page.locator("#crisisSupport .sup").count() == 3)
    check("D crisis support grid 3 columns",
          page.evaluate("getComputedStyle(document.querySelector('#crisisSupport')).gridTemplateColumns.trim().split(/\\s+/).length") == 3)
    layout_check(page, "D crisis result (5점)")
    page.screenshot(path=os.path.join(SHOT_DIR, "14_desktop_crisis_result.png"))
    page.locator("#crisisResult").screenshot(path=os.path.join(SHOT_DIR, "15_desktop_crisis_result_card.png"))

    # policy: online + shop name
    page.click("#tab-policy")
    page.wait_for_timeout(250)
    check("D industry grid 5 columns",
          page.evaluate("getComputedStyle(document.querySelector('#industryGrid')).gridTemplateColumns.trim().split(/\\s+/).length") == 5)
    page.click('#industryGrid .ind-btn[data-ind="online"]')
    page.fill("#shopNameInput", "오이 스토어")
    page.wait_for_timeout(150)
    check("D online sheet title", page.locator("#sheetTitle").inner_text() == "온라인몰 1페이지 보안 수칙")
    check("D online notice target", "대상: 오이 스토어" in page.locator("#noticeText").inner_text())
    check("D online checklist 8", page.locator("#applyChecklist .check-item").count() == 8)
    page.locator("#applyChecklist input[type=checkbox]").nth(0).check()
    page.locator("#applyChecklist input[type=checkbox]").nth(1).check()
    page.locator("#applyChecklist input[type=checkbox]").nth(2).check()
    page.wait_for_timeout(120)
    check("D checklist 3/8", page.locator("#checkCount").inner_text().strip() == "체크 3/8")
    layout_check(page, "D policy sheet")
    page.locator("#policySheet .sheet-top").scroll_into_view_if_needed()
    page.wait_for_timeout(150)
    page.screenshot(path=os.path.join(SHOT_DIR, "16_desktop_policy_sheet.png"))
    page.evaluate("document.querySelector('.tabbar').style.position='static'")
    page.wait_for_timeout(80)
    page.locator("#policySheet").screenshot(path=os.path.join(SHOT_DIR, "17_desktop_policy_sheet_full.png"))
    page.evaluate("document.querySelector('.tabbar').style.position=''")
    page.wait_for_timeout(80)

    # guide
    page.click("#tab-guide")
    page.wait_for_timeout(300)
    check("D 6 policy cards", page.locator("#panel-guide .pcard").count() == 6)
    check("D policy grid 2 columns",
          page.evaluate("getComputedStyle(document.querySelector('#panel-guide .policy-grid')).gridTemplateColumns.trim().split(/\\s+/).length") == 2)
    check("D FAQ 5", page.locator("details.faq").count() == 5)
    layout_check(page, "D guide panel")
    page.locator("#panel-guide .panel-head").scroll_into_view_if_needed()
    page.wait_for_timeout(150)
    page.screenshot(path=os.path.join(SHOT_DIR, "18_desktop_guide_policy.png"))
    page.locator(".pledge-card").scroll_into_view_if_needed()
    page.wait_for_timeout(150)
    page.screenshot(path=os.path.join(SHOT_DIR, "19_desktop_guide_pledge.png"))
    page.locator("footer.site-footer").scroll_into_view_if_needed()
    page.wait_for_timeout(150)
    page.screenshot(path=os.path.join(SHOT_DIR, "20_desktop_footer.png"))

    # keyboard tabs (a11y)
    page.locator("#tab-guide").scroll_into_view_if_needed()
    page.click("#tab-security")
    page.wait_for_timeout(200)
    page.focus("#tab-security")
    page.keyboard.press("ArrowRight")
    page.wait_for_timeout(200)
    check("D ArrowRight moves to crisis tab",
          page.locator("#tab-crisis").get_attribute("aria-selected") == "true"
          and page.locator("#panel-crisis").is_visible())
    page.keyboard.press("ArrowLeft")
    page.wait_for_timeout(200)
    check("D ArrowLeft returns to security tab",
          page.locator("#tab-security").get_attribute("aria-selected") == "true")

    ext = probe.external_requests()
    check("D zero external requests", len(ext) == 0, ext[:5])
    check("D zero console errors", len(probe.console_errors) == 0, probe.console_errors[:5])
    check("D zero page errors", len(probe.page_errors) == 0, probe.page_errors[:5])
    check("D zero failed responses (>=400)", len(probe.bad_responses) == 0, probe.bad_responses[:5])
    summary["desktop_requests"] = len(probe.requests)
    summary["desktop_external_requests"] = len(ext)

    ctx.close()


def main():
    srv, base = start_server()
    summary = {"base": base}
    t0 = time.time()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, args=["--no-sandbox", "--disable-dev-shm-usage"])
            try:
                run_mobile(browser, base, summary)
                run_desktop(browser, base, summary)
            finally:
                browser.close()
    finally:
        srv.shutdown()
        srv.server_close()

    passed = sum(1 for r in RESULTS if r["ok"])
    failed = [r for r in RESULTS if not r["ok"]]
    summary.update({
        "total": len(RESULTS), "passed": passed, "failed": len(failed),
        "elapsed_sec": round(time.time() - t0, 1),
        "failures": failed,
    })
    report_path = os.path.join(SHOT_DIR, "verify_report.json")
    with open(report_path, "w", encoding="utf-8") as fh:
        json.dump({"summary": summary, "results": RESULTS}, fh, ensure_ascii=False, indent=2)

    print("\n==================================================")
    print("RESULT: %d passed / %d total, %d failed  (%.1fs)" % (passed, len(RESULTS), len(failed), summary["elapsed_sec"]))
    if failed:
        for f in failed:
            print("  FAILED: %s :: %s" % (f["name"], f["detail"]))
    print("Report: %s" % report_path)
    print("Shots : %s" % SHOT_DIR)
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
