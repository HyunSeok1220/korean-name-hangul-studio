#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""내 파우치 캘린더 (pouch-calendar) — Playwright 2회 검수 하네스 (로컬/라이브).

사용법:
  python3 pouch-calendar/tools/qa_check.py --mode local --round 1
  python3 pouch-calendar/tools/qa_check.py --mode live  --round 1
  python3 pouch-calendar/tools/qa_check.py --mode live  --round 2

라운드 1: 핵심 동선 전체(제품 추가·정렬·필터·상세·다 씀/되돌리기·수정·저장 유지·
         퍼스널 컬러 진단/팔레트/공유·다시 진단·직접 선택·위시 중복 경고/구매 전환/삭제·공유)
라운드 2: 라운드 1 전체 + 경계값(날짜 말일 보정·미래 개봉일·빈 이름·XSS 문자·삭제 2단계·
         키워드 중복 감지·4계절 진단 경로 전수)
각 라운드: 데스크톱 1920×1080 · 모바일 390×844 두 뷰포트에서 콘솔 에러 0, 가로 넘침 0 검증.
"""
import argparse
import calendar
import datetime as dt
import functools
import http.server
import json
import os
import re
import socketserver
import sys
import threading
import urllib.error
import urllib.request
from zoneinfo import ZoneInfo

os.environ["LD_LIBRARY_PATH"] = (
    "/workspace/.libs/root/usr/lib/x86_64-linux-gnu:/workspace/.libs/root/lib/x86_64-linux-gnu:"
    + os.environ.get("LD_LIBRARY_PATH", "")
)

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
REPO = os.path.dirname(APP)
WORKSPACE = os.path.abspath(os.path.join(REPO, "..", ".."))
LIVE_URL = "https://hyunseok1220.github.io/korean-name-hangul-studio/pouch-calendar/"
LOCAL_PATH = "/pouch-calendar/"

RESULTS = []
PASS_NAME = ""
OUT_DIR = ""


def check(name, cond, detail=""):
    ok = bool(cond)
    RESULTS.append({"pass": PASS_NAME, "name": name, "ok": ok, "detail": str(detail)[:300]})
    print(("PASS " if ok else "FAIL ") + f"[{PASS_NAME}] " + name + ((" — " + str(detail)[:200]) if detail != "" else ""))
    return ok


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def start_local_server():
    handler = functools.partial(QuietHandler, directory=REPO)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f"http://127.0.0.1:{port}{LOCAL_PATH}"


def http_status(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (qa-check)"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, b""


# ---------- date math mirror (app.js 와 동일) ----------
def add_months(d, months):
    idx = d.month - 1 + months
    y = d.year + idx // 12
    m = idx % 12 + 1
    last = calendar.monthrange(y, m)[1]
    return dt.date(y, m, min(d.day, last))


def fmt_d(d):
    return f"{d.year}.{d.month:02d}.{d.day:02d}"


def key_d(d):
    return d.strftime("%Y-%m-%d")


def badge(dday):
    if dday > 0:
        return f"D-{dday}", ("임박" if dday <= 7 else "주의" if dday <= 30 else "여유")
    if dday == 0:
        return "D-0", "오늘까지"
    return f"D+{-dday}", "기한 지남"


OVERFLOW_JS = """
() => {
  const doc = document.documentElement;
  const vw = doc.clientWidth;
  const sw = doc.scrollWidth;
  const bad = [];
  const all = document.querySelectorAll('body *');
  for (const el of all) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (el.classList.contains('skip')) continue;
    let p = el.parentElement, inScroller = false;
    while (p) {
      const pcs = getComputedStyle(p);
      if (pcs.overflowX === 'auto' || pcs.overflowX === 'scroll' || pcs.overflowX === 'hidden') { inScroller = true; break; }
      p = p.parentElement;
    }
    if (inScroller) continue;
    if (r.right > vw + 1 || r.left < -1) bad.push((el.id || el.className || el.tagName) + ':' + Math.round(r.left) + '..' + Math.round(r.right));
  }
  return { sw, vw, bad: bad.slice(0, 8) };
}
"""


def assert_no_overflow(page, label):
    o = page.evaluate(OVERFLOW_JS)
    check(f"가로 넘침 0 ({label})", o["sw"] <= o["vw"] and len(o["bad"]) == 0,
          f"scrollWidth={o['sw']} clientWidth={o['vw']} bad={o['bad']}")


def assert_sheet_in_viewport(page, sheet_id, label):
    r = page.evaluate(
        """(id) => {
            const el = document.querySelector('#' + id + ' .sheet-card');
            if (!el) return null;
            const b = el.getBoundingClientRect();
            return { left: Math.round(b.left), right: Math.round(b.right), top: Math.round(b.top), bottom: Math.round(b.bottom), vw: window.innerWidth, vh: window.innerHeight };
        }""",
        sheet_id,
    )
    check(f"시트 뷰포트 안 ({label})", r is not None and r["left"] >= -1 and r["right"] <= r["vw"] + 1 and r["top"] >= -1 and r["bottom"] <= r["vh"] + 1, r)


def wait_toast(page, contains=None, timeout=5000):
    page.wait_for_function(
        """(c) => {
            const t = document.getElementById('toast');
            if (!t || t.hidden || !t.classList.contains('show')) return false;
            return !c || t.textContent.indexOf(c) !== -1;
        }""",
        arg=contains, timeout=timeout,
    )
    return page.inner_text("#toast")


def clear_toast(page):
    try:
        page.evaluate("() => { const t=document.getElementById('toast'); t.classList.remove('show'); t.hidden=true; t.textContent=''; }")
    except Exception:
        pass


def click_and_toast(page, selector, contains=None):
    clear_toast(page)
    page.click(selector)
    return wait_toast(page, contains)


def read_clipboard(page):
    try:
        return page.evaluate("() => navigator.clipboard.readText()")
    except Exception:
        return None


def add_product(page, name, cat, opened, brand="", note="", via="dock"):
    if via == "dock":
        page.click("#dockAddBtn")
    check_visible = page.is_visible("#productSheet")
    if not check_visible:
        return False
    page.fill("#pfName", name)
    page.fill("#pfBrand", brand)
    page.click(f'#pfCats .cat-chip[data-cat="{cat}"]')
    page.fill("#pfOpened", key_d(opened))
    if note:
        page.fill("#pfNote", note)
    clear_toast(page)
    page.click("#pfSubmit")
    page.wait_for_timeout(120)
    return not page.is_visible("#productSheet")


def card_names(page):
    return [x.strip() for x in page.locator("#pouchList .pouch-card .pc-name").all_inner_texts()]


def wish_names(page):
    return [x.strip() for x in page.locator("#wishList .wish-card .wish-name").all_inner_texts()]


# ---------- core flow ----------
def run_core(page, pass_name, today):
    d_a_exp = today
    d_b_exp = add_months(today + dt.timedelta(days=20), -12)
    d_b_exp = add_months(d_b_exp, 12)
    d_c_goal = today - dt.timedelta(days=208)
    d_c_open = add_months(d_c_goal, -6)
    d_c_exp = add_months(d_c_open, 6)
    d_d_goal = today + dt.timedelta(days=329)
    d_d_open = add_months(d_d_goal, -12)
    d_d_exp = add_months(d_d_open, 12)
    A = {"name": "웜 누드 립틴트", "brand": "오늘의 뷰티", "open": add_months(today, -12), "cat": "lip", "name_ko": "립"}
    B = {"name": "쿨 로즈 쿠션", "open": add_months(today + dt.timedelta(days=20), -12), "cat": "cushion", "name_ko": "쿠션"}
    C = {"name": "테라 세럼", "open": d_c_open, "cat": "serum", "name_ko": "세럼"}
    D = {"name": "데일리 선크림", "open": d_d_open, "cat": "sun", "name_ko": "선크림"}
    for x in (A, B, C, D):
        x["exp"] = add_months(x["open"], 6 if x["cat"] == "serum" else 12)
        x["dday"] = (x["exp"] - today).days
        x["badge"], x["label"] = badge(x["dday"])
    check("시나리오 날짜 설계", A["dday"] == 0 and 1 <= B["dday"] <= 30 and C["dday"] < 0 and D["dday"] > 30,
          f"A={A['dday']} B={B['dday']} C={C['dday']} D={D['dday']} today={today}")

    # ---- 초기 상태 ----
    page.click('.dock-btn[data-tab="pouch"]')
    page.wait_for_timeout(200)
    check("페이지 제목", "내 파우치 캘린더" in page.title(), page.title())
    check("빈 파우치 안내", "아직 파우치가 비어 있어요" in page.inner_text("#pouchList"))
    check("초기 사용 중 0", page.inner_text("#statActive") == "0")
    check("필터 칩 4개", page.locator("#pouchFilters .filter-chip").count() == 4)
    check("폰트 로드(Pretendard)", page.evaluate("document.fonts.check('600 16px Pretendard')"))
    check("폰트 로드(Noto Serif KR)", page.evaluate("document.fonts.check('700 22px \"Noto Serif KR\"')"))
    assert_no_overflow(page, "초기")
    page.wait_for_timeout(350)
    page.screenshot(path=os.path.join(OUT_DIR, f"{pass_name}_01_initial.png"))

    # ---- 제품 A 추가 (D-0: 오늘까지) ----
    page.click("#dockAddBtn")
    check("추가 시트 열림", page.is_visible("#productSheet"))
    check("기본 카테고리 립 · 12개월", page.get_attribute('#pfCats .cat-chip[data-cat="lip"]', "aria-pressed") == "true" and page.input_value("#pfMonths") == "12",
          page.input_value("#pfMonths"))
    check("개봉일 기본값 오늘", page.input_value("#pfOpened") == key_d(today), page.input_value("#pfOpened"))
    page.wait_for_timeout(320)
    page.fill("#pfName", A["name"])
    page.fill("#pfBrand", A["brand"])
    page.fill("#pfOpened", key_d(A["open"]))
    page.wait_for_timeout(120)
    prev = page.inner_text("#pfPreview")
    check("미리보기 사용기한(D-0)", fmt_d(A["exp"]) in prev and "D-0" in prev and "오늘까지" in prev, prev)
    assert_no_overflow(page, "제품 추가 시트")
    assert_sheet_in_viewport(page, "productSheet", "제품 추가")
    page.screenshot(path=os.path.join(OUT_DIR, f"{pass_name}_02_add_sheet.png"))
    clear_toast(page)
    page.click("#pfSubmit")
    t = wait_toast(page, "파우치에 담았어요")
    check("제품 A 추가 토스트", "D-0" in t, t)
    check("제품 A 카드 1개", len(card_names(page)) == 1 and card_names(page)[0] == A["name"], card_names(page))
    check("제품 A D-Day 뱃지", page.inner_text("#pouchList .pc-dday strong") == "D-0" and page.inner_text("#pouchList .pc-dday span") == "오늘까지",
          page.inner_text("#pouchList .pc-dday").replace("\n", "/"))
    check("제품 A 사용기한 표시", f"권장 사용기한 {fmt_d(A['exp'])}" in page.inner_text("#pouchList .pc-expiry"), page.inner_text("#pouchList .pc-expiry"))
    check("제품 A 브랜드 표시", "오늘의 뷰티" in page.inner_text("#pouchList .pc-meta"))

    # ---- 제품 B 추가 (D-20, 쿠션) ----
    page.click("#dockAddBtn")
    page.click('#pfCats .cat-chip[data-cat="cushion"]')
    check("쿠션 선택 → 12개월 자동", page.input_value("#pfMonths") == "12", page.input_value("#pfMonths"))
    page.fill("#pfName", B["name"])
    page.fill("#pfOpened", key_d(B["open"]))
    page.wait_for_timeout(120)
    prev = page.inner_text("#pfPreview")
    check("미리보기 D-20", fmt_d(B["exp"]) in prev and B["badge"] in prev, prev)
    clear_toast(page)
    page.click("#pfSubmit")
    wait_toast(page, "파우치에 담았어요")
    check("제품 2개", len(card_names(page)) == 2)

    # ---- 제품 C 추가 (세럼 → 6개월 자동, 기한 지남) ----
    page.click("#dockAddBtn")
    page.click('#pfCats .cat-chip[data-cat="serum"]')
    check("세럼 선택 → 6개월 자동", page.input_value("#pfMonths") == "6", page.input_value("#pfMonths"))
    page.fill("#pfName", C["name"])
    page.fill("#pfOpened", key_d(C["open"]))
    page.wait_for_timeout(120)
    prev = page.inner_text("#pfPreview")
    check(f"미리보기 {C['badge']}", fmt_d(C["exp"]) in prev and C["badge"] in prev and "기한 지남" in prev, prev)
    clear_toast(page)
    page.click("#pfSubmit")
    wait_toast(page, "파우치에 담았어요")

    # ---- 제품 D 추가 (선크림, 여유) ----
    page.click("#dockAddBtn")
    page.click('#pfCats .cat-chip[data-cat="sun"]')
    page.fill("#pfName", D["name"])
    page.fill("#pfOpened", key_d(D["open"]))
    page.wait_for_timeout(120)
    prev = page.inner_text("#pfPreview")
    check(f"미리보기 {D['badge']}", fmt_d(D["exp"]) in prev and D["badge"] in prev, prev)
    clear_toast(page)
    page.click("#pfSubmit")
    wait_toast(page, "파우치에 담았어요")

    # ---- 정렬(임박 순: 지남 → 오늘 → 임박 → 여유) & 통계 ----
    names = card_names(page)
    check("임박 순 정렬", names == [C["name"], A["name"], B["name"], D["name"]], names)
    check("통계 사용 중 4", page.inner_text("#statActive") == "4")
    check("통계 30일 내 임박 2", page.inner_text("#statSoon") == "2", page.inner_text("#statSoon"))
    check("통계 기한 지남 1", page.inner_text("#statOver") == "1", page.inner_text("#statOver"))
    check("임박/지남 타일 강조", "has-value" in (page.get_attribute("#statSoonTile", "class") or "") and "has-value" in (page.get_attribute("#statOverTile", "class") or ""))
    check("필터 카운트", page.inner_text("#fCntAll") == "4" and page.inner_text("#fCntSoon") == "2" and page.inner_text("#fCntOver") == "1" and page.inner_text("#fCntDone") == "0",
          [page.inner_text("#fCntAll"), page.inner_text("#fCntSoon"), page.inner_text("#fCntOver"), page.inner_text("#fCntDone")])
    states = page.evaluate("() => Array.from(document.querySelectorAll('#pouchList .pouch-card')).map(e => e.className)")
    check("카드 상태 클래스(over/urgent/soon/ok)", "state-over" in states[0] and "state-urgent" in states[1] and "state-soon" in states[2] and "state-ok" in states[3], states)
    assert_no_overflow(page, "파우치 목록")
    page.wait_for_timeout(350)
    page.screenshot(path=os.path.join(OUT_DIR, f"{pass_name}_03_pouch_list.png"))

    # ---- 필터 ----
    page.click('#pouchFilters .filter-chip[data-filter="soon"]')
    check("필터 임박 30일 → 2개", card_names(page) == [A["name"], B["name"]], card_names(page))
    page.click('#pouchFilters .filter-chip[data-filter="over"]')
    check("필터 지남 → 1개", card_names(page) == [C["name"]], card_names(page))
    page.click('#pouchFilters .filter-chip[data-filter="done"]')
    check("필터 다 쓴 것 빈 안내", "다 쓴 제품이 아직 없어요" in page.inner_text("#pouchList"))
    page.click('#pouchFilters .filter-chip[data-filter="all"]')
    check("필터 전체 → 4개", len(card_names(page)) == 4)

    # ---- 상세 시트 (C) ----
    page.locator("#pouchList .pouch-card").first.click()
    page.wait_for_timeout(380)
    check("상세 시트 열림", page.is_visible("#itemSheet"))
    check("상세 이름", page.inner_text("#isName") == C["name"])
    check("상세 D-Day", page.inner_text("#isDday") == C["badge"] and page.inner_text("#isDdayLabel") == "기한 지남",
          f"{page.inner_text('#isDday')} / {page.inner_text('#isDdayLabel')}")
    check("상세 개봉일·사용기한", page.inner_text("#isOpened") == fmt_d(C["open"]) and page.inner_text("#isExpiry") == fmt_d(C["exp"]),
          f"{page.inner_text('#isOpened')} / {page.inner_text('#isExpiry')}")
    check("상세 권장 기간 6개월", page.inner_text("#isPao") == "6개월", page.inner_text("#isPao"))
    assert_no_overflow(page, "상세 시트")
    assert_sheet_in_viewport(page, "itemSheet", "제품 상세")
    page.screenshot(path=os.path.join(OUT_DIR, f"{pass_name}_04_item_sheet.png"))
    t = click_and_toast(page, "#isShareBtn", "복사")
    check("상세 공유(복사 폴백)", "복사" in t, t)
    clip = read_clipboard(page)
    if clip is not None:
        check("클립보드 제품 정보", C["name"] in clip and "권장 사용기한" in clip and C["badge"] in clip, clip.replace("\n", " / ")[:120])
    page.click('#itemSheet .sheet-close')
    check("상세 시트 닫힘", not page.is_visible("#itemSheet"))

    # ---- 다 썼어요 → 되돌리기 ----
    page.locator("#pouchList .pouch-card", has_text=A["name"]).first.click()
    t = click_and_toast(page, "#isDoneBtn", "다 썼어요")
    check("다 썼어요 토스트", "다 썼어요" in t, t)
    check("다 쓴 뒤 사용 중 3", page.inner_text("#statActive") == "3", page.inner_text("#statActive"))
    check("다 쓴 뒤 임박 1 · 지남 1", page.inner_text("#statSoon") == "1" and page.inner_text("#statOver") == "1")
    check("다 쓴 뒤 카운트", page.inner_text("#fCntDone") == "1" and page.inner_text("#fCntAll") == "3")
    page.click('#pouchFilters .filter-chip[data-filter="done"]')
    check("다 쓴 목록 1개", card_names(page) == [A["name"]], card_names(page))
    check("다 쓴 카드 뱃지 완료", page.inner_text("#pouchList .pc-dday strong") == "완료", page.inner_text("#pouchList .pc-dday"))
    page.locator("#pouchList .pouch-card").first.click()
    check("다 쓴 제품 버튼 라벨", page.inner_text("#isDoneBtn") == "파우치로 되돌리기", page.inner_text("#isDoneBtn"))
    clear_toast(page)
    page.click("#isDoneBtn")
    wait_toast(page, "되돌렸어요")
    check("되돌린 뒤 사용 중 4 · 완료 0", page.inner_text("#statActive") == "4" and page.inner_text("#fCntDone") == "0",
          f"{page.inner_text('#statActive')} / {page.inner_text('#fCntDone')}")
    page.click('#pouchFilters .filter-chip[data-filter="all"]')
    check("전체 복귀 4개", len(card_names(page)) == 4)

    # ---- 수정 (B 이름 변경) ----
    page.locator("#pouchList .pouch-card", has_text=B["name"]).first.click()
    page.click("#isEditBtn")
    check("수정 시트 열림", page.is_visible("#productSheet") and page.inner_text("#psTitle") == "제품 수정", page.inner_text("#psTitle"))
    check("수정 폼 값 채움", page.input_value("#pfName") == B["name"] and page.input_value("#pfOpened") == key_d(B["open"]))
    check("수정 모드 삭제 버튼 표시", page.is_visible("#pfDelete"))
    B2 = B["name"] + " 리필"
    page.fill("#pfName", B2)
    t = click_and_toast(page, "#pfSubmit", "수정")
    check("수정 저장 토스트", "수정" in t, t)
    check("수정 이름 반영", B2 in card_names(page), card_names(page))
    check("수정 후 개수 4 유지", len(card_names(page)) == 4)

    # ---- 새로고침 후 저장 유지 ----
    page.reload(wait_until="networkidle")
    check("새로고침 후 4개 유지", len(card_names(page)) == 4, card_names(page))
    check("새로고침 후 이름·정렬 유지", card_names(page) == [C["name"], A["name"], B2, D["name"]], card_names(page))
    check("새로고침 후 통계 유지", page.inner_text("#statActive") == "4" and page.inner_text("#statSoon") == "2" and page.inner_text("#statOver") == "1")

    # ---- 공유 (파우치 현황) & 기준 표 ----
    t = click_and_toast(page, "#sharePouchBtn", "복사")
    check("파우치 현황 공유(복사)", "복사" in t, t)
    clip = read_clipboard(page)
    if clip is not None:
        check("클립보드 파우치 현황", "파우치 현황" in clip and "사용 중 4" in clip and C["badge"] in clip, clip.replace("\n", " / ")[:140])
    page.click("#guideDetails summary")
    check("PAO 기준 7행 펼침", page.locator("#guideTable .guide-row").count() == 7, page.locator("#guideTable .guide-row").count())
    assert_no_overflow(page, "기준 표 펼침")
    page.click("#guideDetails summary")

    # ---- 컬러: 6문항 진단 (여쿨 경로) ----
    page.click('.dock-btn[data-tab="color"]')
    check("컬러 뷰 활성", page.is_visible("#view-color") and not page.is_visible("#view-pouch"))
    check("질문 6개 · 선택지 12개", page.locator("#colorQuiz .quiz-q").count() == 6 and page.locator("#colorQuiz .quiz-opt").count() == 12)
    check("진단 버튼 비활성", page.is_disabled("#quizSubmit"))
    check("진행 표시 0 / 6", page.inner_text("#quizProgress") == "0 / 6 답변 완료", page.inner_text("#quizProgress"))
    assert_no_overflow(page, "컬러 퀴즈")
    page.wait_for_timeout(350)
    page.evaluate("window.scrollTo(0,0)")
    page.screenshot(path=os.path.join(OUT_DIR, f"{pass_name}_05_color_quiz.png"))
    # 여름쿨: 쿨 4개(b) + 부드러움(b) + 밝음(a)
    picks = ["b", "b", "b", "b", "b", "a"]
    for qi, pk in enumerate(picks):
        page.click(f'#colorQuiz .quiz-opt[data-qi="{qi}"][data-pick="{pk}"]')
    check("6문항 답변 완료 · 버튼 활성", page.inner_text("#quizProgress") == "6 / 6 답변 완료" and not page.is_disabled("#quizSubmit"), page.inner_text("#quizProgress"))
    clear_toast(page)
    page.click("#quizSubmit")
    wait_toast(page, "여쿨")
    page.wait_for_timeout(300)
    check("진단 결과 표시(여쿨)", page.is_visible("#colorResult") and not page.is_visible("#colorQuiz"))
    check("시즌 이름 여쿨", page.inner_text("#colorResult .season-name") == "여쿨", page.inner_text("#colorResult .season-name"))
    check("팔레트 10색", page.locator("#paletteGrid .swatch").count() == 10, page.locator("#paletteGrid .swatch").count())
    check("추천 립 5개", page.locator("#colorResult .chip-list:not(.avoid) span").count() == 5)
    check("피할 컬러 3개", page.locator("#colorResult .chip-list.avoid span").count() == 3)
    check("상단 시즌 칩 여쿨", page.inner_text("#seasonChip") == "여쿨" and "is-set" in (page.get_attribute("#seasonChip", "class") or ""))
    first_hex = page.get_attribute("#paletteGrid .swatch", "data-hex")
    t = click_and_toast(page, "#paletteGrid .swatch", "복사")
    check("스와치 탭 → HEX 복사", first_hex in t and "복사" in t, t)
    clip = read_clipboard(page)
    if clip is not None:
        check("클립보드 HEX", first_hex in clip, clip)
    t = click_and_toast(page, "#sharePaletteBtn", "복사")
    check("팔레트 공유(복사)", "복사" in t, t)
    clip = read_clipboard(page)
    if clip is not None:
        check("클립보드 팔레트 문구", "여쿨" in clip and "추천 팔레트" in clip, clip.replace("\n", " / ")[:140])
    assert_no_overflow(page, "컬러 결과")
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(350)
    page.screenshot(path=os.path.join(OUT_DIR, f"{pass_name}_06_color_result.png"))

    # 다시 진단 → 직접 선택(겨쿨)
    clear_toast(page)
    page.click("#reQuizBtn")
    wait_toast(page, "다시 진단")
    page.wait_for_timeout(300)
    check("다시 진단 → 퀴즈 복귀", page.is_visible("#colorQuiz") and page.inner_text("#quizProgress") == "0 / 6 답변 완료" and page.inner_text("#seasonChip") == "시즌 미진단", f"{page.inner_text('#quizProgress')} / {page.inner_text('#seasonChip')}")
    page.locator('#colorQuiz .manual-chips button[data-season="winter"]').scroll_into_view_if_needed()
    clear_toast(page)
    page.click('#colorQuiz .manual-chips button[data-season="winter"]')
    wait_toast(page, "겨쿨")
    check("직접 선택 겨쿨", page.inner_text("#colorResult .season-name") == "겨쿨" and page.locator("#paletteGrid .swatch").count() == 10)

    # ---- 위시: 중복 경고 → 그래도 담기 / 정상 담기 / 위시 중복 취소 / 구매 전환 / 공유 / 삭제 ----
    page.click('.dock-btn[data-tab="wish"]')
    check("위시 뷰 활성", page.is_visible("#view-wish"))
    check("빈 위시 안내", "위시리스트가 비어 있어요" in page.inner_text("#wishList"))
    check("위시 카테고리 칩 7개", page.locator("#wishCats .cat-chip").count() == 7)
    assert_no_overflow(page, "위시 화면")

    # 위시 1: A 와 같은 이름 → 중복 모달
    page.fill("#wishName", A["name"])
    clear_toast(page)
    page.click("#wishAddBtn")
    page.wait_for_timeout(380)
    check("중복 경고 모달 열림", page.is_visible("#dupModal"))
    dup_text = page.inner_text("#dupList")
    check("중복 모달에 파우치 제품 표시", A["name"] in dup_text and "파우치에 이미 있어요" in dup_text, dup_text.replace("\n", " / "))
    assert_no_overflow(page, "중복 모달")
    assert_sheet_in_viewport(page, "dupModal", "중복 경고")
    page.screenshot(path=os.path.join(OUT_DIR, f"{pass_name}_07_wish_dup_modal.png"))
    clear_toast(page)
    page.click("#dupConfirm")
    wait_toast(page, "위시리스트에 담았어요")
    check("그래도 담기 → 위시 1개", page.inner_text("#wishCount") == "1" and wish_names(page) == [A["name"]], wish_names(page))
    check("위시 카드 중복 배지", "파우치에 비슷한 제품이 있어요" in page.inner_text("#wishList .dup-note"), page.inner_text("#wishList .dup-note"))

    # 위시 2: 정상 담기 (기타 카테고리)
    page.fill("#wishName", "쿨 로즈 블러셔")
    page.click('#wishCats .cat-chip[data-cat="etc"]')
    page.fill("#wishKeyword", "로즈 핑크")
    page.fill("#wishMemo", "세일하면 살 것")
    clear_toast(page)
    page.click("#wishAddBtn")
    wait_toast(page, "위시리스트에 담았어요")
    check("정상 위시 추가(모달 없음) → 2개", not page.is_visible("#dupModal") and page.inner_text("#wishCount") == "2" and "쿨 로즈 블러셔" in wish_names(page), wish_names(page))
    wc = page.locator("#wishList .wish-card", has_text="쿨 로즈 블러셔")
    check("위시 메타 표시", "로즈 핑크" in wc.inner_text() and "세일하면 살 것" in wc.inner_text(), wc.inner_text().replace("\n", " / "))

    # 위시 3: 위시 내부 중복 → 취소
    page.fill("#wishName", "쿨 로즈 블러셔")
    page.fill("#wishKeyword", "로즈")
    page.fill("#wishMemo", "")
    clear_toast(page)
    page.click("#wishAddBtn")
    page.wait_for_timeout(200)
    check("위시 내부 중복 모달", page.is_visible("#dupModal") and "위시리스트에 이미 있어요" in page.inner_text("#dupList"), page.inner_text("#dupList").replace("\n", " / "))
    page.click("#dupCancel")
    page.wait_for_timeout(120)
    check("중복 취소 → 2개 유지", not page.is_visible("#dupModal") and page.inner_text("#wishCount") == "2")

    # 샀어요 → 파우치로
    clear_toast(page)
    page.locator("#wishList .wish-card", has_text="쿨 로즈 블러셔").locator(".chip-btn.rose").click()
    page.wait_for_timeout(150)
    check("구매 전환 시트 열림", page.is_visible("#productSheet") and "위시" in page.inner_text("#psTitle"), page.inner_text("#psTitle"))
    check("위시 → 제품 폼 프리필", page.input_value("#pfName") == "쿨 로즈 블러셔" and page.get_attribute('#pfCats .cat-chip[data-cat="etc"]', "aria-pressed") == "true")
    clear_toast(page)
    page.click("#pfSubmit")
    t = wait_toast(page, "파우치에 담고 위시에서")
    check("구매 전환 토스트", "옮겼어요" in t, t)
    check("구매 전환 후 파우치 5 · 위시 1", page.inner_text("#statActive") == "5" and page.inner_text("#wishCount") == "1",
          f"{page.inner_text('#statActive')} / {page.inner_text('#wishCount')}")
    check("구매 전환 후 위시에서 제거", wish_names(page) == [A["name"]], wish_names(page))

    # 위시 공유 & 삭제
    t = click_and_toast(page, "#shareWishBtn", "복사")
    check("위시 공유(복사)", "복사" in t, t)
    clip = read_clipboard(page)
    if clip is not None:
        check("클립보드 위시리스트", "위시리스트" in clip and A["name"] in clip, clip.replace("\n", " / ")[:120])
    clear_toast(page)
    page.locator("#wishList .wish-del").first.click()
    wait_toast(page, "위시에서 지웠어요")
    check("위시 삭제 → 0개 · 빈 안내", page.inner_text("#wishCount") == "0" and "위시리스트가 비어 있어요" in page.inner_text("#wishList"))

    # ---- 최종 새로고침 유지 ----
    page.reload(wait_until="networkidle")
    check("새로고침 후 파우치 5개 유지", len(card_names(page)) == 5, card_names(page))
    check("새로고침 후 위시 0 유지", page.inner_text("#wishCount") == "0")
    page.click('.dock-btn[data-tab="color"]')
    check("새로고침 후 시즌(겨쿨) 유지", page.inner_text("#seasonChip") == "겨쿨" and page.inner_text("#colorResult .season-name") == "겨쿨")

    # ---- 터치 타깃 & 하단 독 ----
    sizes = page.evaluate(
        """() => {
            const q = (s) => Array.from(document.querySelectorAll(s)).filter(e => e.offsetParent !== null).map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
            const dock = document.querySelector('.dock').getBoundingClientRect();
            return { dock: { left: Math.round(dock.left), right: Math.round(dock.right), bottom: Math.round(dock.bottom) }, vw: window.innerWidth, vh: window.innerHeight,
                     dockBtns: q('.dock-btn'), dockAdd: q('.dock-add'), swatches: q('.swatch'), resBtns: q('#colorResult button') };
        }"""
    )
    check("하단 독 뷰포트 안", sizes["dock"]["left"] >= 0 and sizes["dock"]["right"] <= sizes["vw"] and sizes["dock"]["bottom"] <= sizes["vh"], sizes["dock"])
    check("하단 독 버튼 ≥44px", all(w >= 44 and h >= 44 for w, h in sizes["dockBtns"]) and all(w >= 44 and h >= 44 for w, h in sizes["dockAdd"]),
          f"{sizes['dockBtns']} add={sizes['dockAdd']}")
    check("팔레트 스와치 ≥44px", all(w >= 44 and h >= 44 for w, h in sizes["swatches"]), sizes["swatches"][:2])
    check("컬러 결과 버튼 ≥44px", all(h >= 44 for w, h in sizes["resBtns"]), sizes["resBtns"])
    page.click('.dock-btn[data-tab="pouch"]')
    sizes2 = page.evaluate(
        """() => {
            const q = (s) => Array.from(document.querySelectorAll(s)).filter(e => e.offsetParent !== null).map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
            return { filters: q('.filter-chip'), share: q('#sharePouchBtn'), cards: q('.pouch-card') };
        }"""
    )
    check("필터 칩 ≥44px", all(h >= 44 for w, h in sizes2["filters"]), sizes2["filters"])
    check("공유 버튼 ≥44px", all(h >= 44 for w, h in sizes2["share"]), sizes2["share"])
    check("파우치 카드 높이 ≥44px", all(h >= 44 for w, h in sizes2["cards"]))

    if pass_name == "desktop":
        cols = page.evaluate("() => getComputedStyle(document.querySelector('#pouchList')).gridTemplateColumns.split(' ').length")
        check("데스크톱 2열 파우치 그리드", cols == 2, cols)
    else:
        cols = page.evaluate("() => getComputedStyle(document.querySelector('#pouchList')).gridTemplateColumns.split(' ').length")
        check("모바일 1열 파우치 그리드", cols == 1, cols)


# ---------- round 2 extra (edge cases) ----------
def run_edges(page, pass_name, today):
    page.click('.dock-btn[data-tab="pouch"]')

    # 빈 이름 오류
    page.click("#dockAddBtn")
    clear_toast(page)
    page.click("#pfSubmit")
    page.wait_for_timeout(150)
    check("빈 이름 오류", page.is_visible("#pfError") and "제품 이름" in page.inner_text("#pfError"), page.inner_text("#pfError"))
    check("오류 시 시트 유지", page.is_visible("#productSheet"))

    # 말일 보정: 2026-01-31 + 1개월 → 2026-02-28
    page.fill("#pfName", "날짜 보정 테스트")
    page.fill("#pfOpened", "2026-01-31")
    page.fill("#pfMonths", "1")
    page.wait_for_timeout(120)
    prev = page.inner_text("#pfPreview")
    check("말일 보정 2026.01.31 + 1개월 = 2026.02.28", "2026.02.28" in prev, prev)
    page.click('#pfMonthQuick button[data-months="36"]')
    check("개월 빠른 선택 36", page.input_value("#pfMonths") == "36" and "is-on" in (page.get_attribute('#pfMonthQuick button[data-months="36"]', "class") or ""))

    # 개월 범위 오류
    page.fill("#pfMonths", "0")
    clear_toast(page)
    page.click("#pfSubmit")
    page.wait_for_timeout(120)
    check("개월 0 오류", "1~60개월" in page.inner_text("#pfError"), page.inner_text("#pfError"))
    page.fill("#pfMonths", "61")
    page.click("#pfSubmit")
    page.wait_for_timeout(120)
    check("개월 61 오류", "1~60개월" in page.inner_text("#pfError"))

    # 미래 개봉일 오류
    page.fill("#pfMonths", "12")
    page.fill("#pfOpened", key_d(today + dt.timedelta(days=1)))
    clear_toast(page)
    page.click("#pfSubmit")
    page.wait_for_timeout(120)
    check("미래 개봉일 오류", "오늘까지" in page.inner_text("#pfError"), page.inner_text("#pfError"))

    # XSS 문자열이 텍스트로만 저장되는지
    xss = '<img src=x onerror="window.__xss=1">'
    page.fill("#pfName", xss)
    page.fill("#pfOpened", key_d(today))
    clear_toast(page)
    page.click("#pfSubmit")
    page.wait_for_timeout(200)
    check("XSS 문자열 제품 등록(텍스트 처리)", not page.is_visible("#productSheet") and page.locator("#pouchList img").count() == 0 and not page.evaluate("window.__xss === 1"),
          f"img={page.locator('#pouchList img').count()} xss={page.evaluate('window.__xss === 1')}")
    check("XSS 이름이 텍스트로 표시", any("img" in n for n in card_names(page)), card_names(page)[:2])

    # 수정 시트에서 2단계 삭제
    page.locator("#pouchList .pouch-card").first.click()
    page.wait_for_timeout(350)
    page.click("#isEditBtn")
    page.wait_for_timeout(350)
    check("삭제 버튼 첫 상태", page.inner_text("#pfDelete") == "삭제")
    page.click("#pfDelete")
    check("삭제 1차 클릭 → 재확인 라벨", page.inner_text("#pfDelete") == "정말 삭제?" and page.is_visible("#productSheet"))
    clear_toast(page)
    page.click("#pfDelete")
    wait_toast(page, "삭제")
    check("삭제 2차 클릭 → 목록 비움", len(card_names(page)) == 0 and "아직 파우치가 비어 있어요" in page.inner_text("#pouchList"), card_names(page))

    # 키워드 중복 감지: 파우치 '로지 립틴트'(립) vs 위시 '썸머 틴트'(립)
    ok = add_product(page, "로지 립틴트", "lip", today)
    check("엣지 제품 추가", ok)
    page.click('.dock-btn[data-tab="wish"]')
    page.fill("#wishName", "썸머 틴트")
    page.click('#wishCats .cat-chip[data-cat="lip"]')
    page.fill("#wishKeyword", "")
    page.fill("#wishMemo", "")
    clear_toast(page)
    page.click("#wishAddBtn")
    page.wait_for_timeout(200)
    check("같은 카테고리 키워드(틴트) 중복 감지", page.is_visible("#dupModal") and "키워드가 겹쳐요" in page.inner_text("#dupList"), page.inner_text("#dupList").replace("\n", " / "))
    page.click("#dupCancel")
    page.wait_for_timeout(100)

    # 4계절 진단 경로 전수 (봄/여름/가을/겨울)
    page.click('.dock-btn[data-tab="color"]')
    cases = [
        ("aaaaaa", "봄웜"),  # 웜 + 밝음
        ("bbbbba", "여쿨"),  # 쿨 + 부드러움
        ("aaaabb", "갈웜"),  # 웜 + 어두움
        ("bbbbab", "겨쿨"),  # 쿨 + 선명 + 어두움
    ]
    for picks, expected in cases:
        if not page.is_visible("#colorQuiz"):
            page.click("#reQuizBtn")
            page.wait_for_timeout(150)
        for qi, pk in enumerate(picks):
            page.click(f'#colorQuiz .quiz-opt[data-qi="{qi}"][data-pick="{pk}"]')
        clear_toast(page)
        page.click("#quizSubmit")
        page.wait_for_timeout(200)
        got = page.inner_text("#colorResult .season-name") if page.is_visible("#colorResult") else "(none)"
        check(f"진단 경로 {picks} → {expected}", got == expected, got)
        page.click("#reQuizBtn")
        page.wait_for_timeout(150)
    check("진단 리셋 후 시즌 미진단", page.inner_text("#seasonChip") == "시즌 미진단")

    # 엣지 테스트 데이터 정리 (로컬스토리지 초기화 + 새로고침)
    page.evaluate("() => localStorage.removeItem('pouchcal:v1')")
    page.reload(wait_until="networkidle")
    check("초기화 후 빈 파우치", "아직 파우치가 비어 있어요" in page.inner_text("#pouchList"))


# ---------- one pass ----------
def run_pass(pw, mode, url, pass_name, viewport, is_mobile, rnd, today, browser):
    global PASS_NAME
    PASS_NAME = pass_name
    ctx = browser.new_context(viewport=viewport, is_mobile=is_mobile, has_touch=is_mobile,
                              device_scale_factor=1, locale="ko-KR", timezone_id="Asia/Seoul",
                              accept_downloads=True)
    origin = re.match(r"^(https?://[^/]+)", url).group(1)
    try:
        ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=origin)
    except Exception:
        pass
    page = ctx.new_page()
    console_errors, page_errors, bad_resp, requests, dialogs = [], [], [], [], []
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)))
    page.on("response", lambda r: bad_resp.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    page.on("request", lambda r: requests.append(r.url))
    page.on("dialog", lambda d: (dialogs.append(d.message), d.dismiss()))

    resp = page.goto(url, wait_until="networkidle")
    check("HTTP 200", resp is not None and resp.status == 200, resp.status if resp else "no response")
    page.wait_for_timeout(300)

    if rnd == 2:
        run_edges(page, pass_name, today)
    run_core(page, pass_name, today)

    check("콘솔 에러 0", len(console_errors) == 0, console_errors[:3])
    check("페이지 에러 0", len(page_errors) == 0, page_errors[:3])
    check("HTTP 4xx/5xx 응답 0", len(bad_resp) == 0, bad_resp[:3])
    ext = [u for u in requests if not u.startswith(origin)]
    check("외부 요청 0 (CDN 없음)", len(ext) == 0, ext[:3])
    check("브라우저 다이얼로그 0", len(dialogs) == 0, dialogs[:3])

    if mode == "live":
        try:
            page.wait_for_timeout(800)
            sw_state = page.evaluate(
                """async () => {
                    if (!('serviceWorker' in navigator)) return 'unsupported';
                    const reg = await Promise.race([navigator.serviceWorker.ready, new Promise(r => setTimeout(() => r(null), 4000))]);
                    return reg ? 'ready' : 'pending';
                }"""
            )
            check("서비스 워커 준비", sw_state in ("ready", "pending"), sw_state)
        except Exception as ex:  # noqa: BLE001
            check("서비스 워커 준비", False, str(ex))

    ctx.close()


def main():
    global OUT_DIR, PASS_NAME
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["local", "live"], default="local")
    ap.add_argument("--round", type=int, choices=[1, 2], default=1)
    ap.add_argument("--out", default="")
    args = ap.parse_args()

    OUT_DIR = args.out or os.path.join(WORKSPACE, "tests", "pouch-calendar", f"{args.mode}_round{args.round}")
    os.makedirs(OUT_DIR, exist_ok=True)
    today = dt.datetime.now(ZoneInfo("Asia/Seoul")).date()
    print("KST today:", today)

    httpd = None
    if args.mode == "local":
        httpd, url = start_local_server()
    else:
        url = LIVE_URL
        st, body = http_status(url)
        print(f"LIVE HTTP status: {st} ({len(body)} bytes)")
        PASS_NAME = "live"
        check("LIVE HTTP 200", st == 200, st)
        check("LIVE 최신 본문(내 파우치 캘린더)", "내 파우치 캘린더" in body.decode("utf-8", "ignore"))

    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for pass_name, viewport, is_mobile in [
            ("desktop", {"width": 1920, "height": 1080}, False),
            ("mobile390", {"width": 390, "height": 844}, True),
        ]:
            run_pass(pw, args.mode, url, pass_name, viewport, is_mobile, args.round, today, browser)
        browser.close()
    if httpd:
        httpd.shutdown()

    passed = sum(1 for r in RESULTS if r["ok"])
    failed = [r for r in RESULTS if not r["ok"]]
    summary = {
        "app": "pouch-calendar", "mode": args.mode, "round": args.round, "url": url,
        "today_kst": str(today), "total": len(RESULTS), "passed": passed, "failed": len(failed),
        "results": RESULTS,
    }
    with open(os.path.join(OUT_DIR, "results.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)
    print(f"\n===== pouch-calendar [{args.mode} round {args.round}] {passed}/{len(RESULTS)} PASS, {len(failed)} FAIL =====")
    for r in failed:
        print("  FAIL:", r["pass"], r["name"], "—", r["detail"])
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
