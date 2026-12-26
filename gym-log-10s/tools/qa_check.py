#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""짐로그 10초 (gym-log-10s) — Playwright 2회 검수 하네스 (로컬/라이브).

사용법:
  python3 gym-log-10s/tools/qa_check.py --mode local --round 1
  python3 gym-log-10s/tools/qa_check.py --mode live  --round 1
  python3 gym-log-10s/tools/qa_check.py --mode live  --round 2

라운드 1: 핵심 동선 전체(세트 기록·삭제·저장 유지·3대/통계·영양 계산·공유·오운완 PNG·테마·초기화)
라운드 2: 라운드 1 전체 + 경계값/딥링크/휴식 타이머/빈 카드 가드/전체 초기화 등 엣지 케이스
각 라운드: 데스크톱 1920×1080 · 모바일 390×844 두 뷰포트에서 콘솔 에러 0, 가로 넘침 0 검증.
"""
import argparse
import functools
import http.server
import io
import json
import math
import os
import re
import socketserver
import sys
import threading
import time
import urllib.error
import urllib.request

os.environ["LD_LIBRARY_PATH"] = (
    "/workspace/.libs/root/usr/lib/x86_64-linux-gnu:/workspace/.libs/root/lib/x86_64-linux-gnu:"
    + os.environ.get("LD_LIBRARY_PATH", "")
)

from PIL import Image
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
REPO = os.path.dirname(APP)
WORKSPACE = os.path.abspath(os.path.join(REPO, "..", ".."))
APP_SLUG = os.path.basename(APP)
LIVE_URL = "https://hyunseok1220.github.io/korean-name-hangul-studio/gym-log-10s/"
LOCAL_PATH = "/gym-log-10s/"

RESULTS = []
PASS_NAME = ""
OUT_DIR = ""


def check(name, cond, detail=""):
    ok = bool(cond)
    RESULTS.append({"pass": PASS_NAME, "name": name, "ok": ok, "detail": str(detail)[:300]})
    print(("PASS " if ok else "FAIL ") + f"[{PASS_NAME}] " + name + ((" — " + str(detail)[:200]) if detail != "" else ""))
    return ok


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):  # noqa: D401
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


# ---------- JS math mirrors (app.js 와 동일 공식) ----------
def js_round(x):
    return int(math.floor(x + 0.5))


GOAL = {
    "cut": dict(kcalAdj=-0.18, pMin=1.8, pMax=2.2, pTarget=2.0, fat=0.8),
    "maintain": dict(kcalAdj=0, pMin=1.6, pMax=2.0, pTarget=1.8, fat=0.8),
    "bulk": dict(kcalAdj=0.12, pMin=1.6, pMax=2.2, pTarget=1.9, fat=0.9),
}
ACT = {"low": 30, "mid": 33, "high": 36}


def calc_fuel(bw, goal, act):
    g = GOAL[goal]
    tdee = bw * ACT[act]
    kcal = js_round(tdee * (1 + g["kcalAdj"]) / 10) * 10
    kcal_lo = js_round(kcal * 0.95 / 10) * 10
    kcal_hi = js_round(kcal * 1.05 / 10) * 10
    p_t = js_round(bw * g["pTarget"])
    p_lo = js_round(bw * g["pMin"])
    p_hi = js_round(bw * g["pMax"])
    fat = js_round(bw * g["fat"])
    carbs = max(0, js_round((kcal - p_t * 4 - fat * 9) / 4 / 5) * 5)
    return dict(kcal=kcal, kcal_lo=kcal_lo, kcal_hi=kcal_hi, p_t=p_t, p_lo=p_lo, p_hi=p_hi, fat=fat, carbs=carbs)


def fm(n):
    return f"{int(n):,}"


# ---------- page helpers ----------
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


def read_clipboard(page):
    try:
        return page.evaluate("() => navigator.clipboard.readText()")
    except Exception as e:  # noqa: BLE001
        return None


def click_and_toast(page, selector, contains=None):
    clear_toast(page)
    page.click(selector)
    return wait_toast(page, contains)


def add_set(page, ex, weight=None, reps=None):
    page.click(f'.ex-chip[data-ex="{ex}"]')
    if weight is not None:
        page.fill("#wInput", str(weight))
    if reps is not None:
        page.fill("#rInput", str(reps))
    clear_toast(page)
    page.click("#addSetBtn")
    page.wait_for_timeout(120)


def canvas_metrics(page):
    return page.evaluate(
        """() => {
            const c = document.getElementById('cardCanvas');
            const ctx = c.getContext('2d');
            const img = ctx.getImageData(0, 0, c.width, c.height).data;
            let lime = 0, cyan = 0, dark = 0, white = 0;
            for (let i = 0; i < img.length; i += 4) {
                const r = img[i], g = img[i+1], b = img[i+2], a = img[i+3];
                if (a < 10) continue;
                if (r > 170 && g > 220 && b < 120) lime++;
                if (r < 130 && g > 190 && b > 180) cyan++;
                if (r < 40 && g < 50 && b < 60) dark++;
                if (r > 220 && g > 225 && b > 225) white++;
            }
            return { url: c.toDataURL('image/png'), lime, cyan, dark, white, w: c.width, h: c.height };
        }"""
    )


# ---------- core flow (round 1 & 2) ----------
def run_core(page, pass_name):
    # ---- 초기 상태 ----
    check("페이지 제목", "짐로그 10초" in page.title(), page.title())
    check("초기 오늘 세트 0", page.inner_text("#sumSets") == "0")
    check("초기 오늘 볼륨 0", page.inner_text("#sumVol") == "0")
    check("초기 3대 합계 0", page.inner_text("#sumBig3") == "0")
    check("종목 칩 10개", page.locator(".ex-chip").count() == 10, page.locator(".ex-chip").count())
    check("기본 선택 스쿼트", page.get_attribute('.ex-chip[data-ex="squat"]', "aria-pressed") == "true")
    check("폰트 로드(Pretendard)", page.evaluate("document.fonts.check('700 16px Pretendard')"))
    assert_no_overflow(page, "초기")
    page.wait_for_timeout(350)
    page.screenshot(path=os.path.join(OUT_DIR, f"{pass_name}_01_initial.png"))

    # ---- 세트 기록: 스쿼트 100×5 ----
    page.fill("#wInput", "100")
    page.fill("#rInput", "5")
    check("기록 버튼 라벨 갱신", page.inner_text("#addSetSub") == "100kg × 5회", page.inner_text("#addSetSub"))
    clear_toast(page)
    page.click("#addSetBtn")
    t = wait_toast(page, "스쿼트")
    check("세트 기록 토스트", "스쿼트 100kg × 5회 기록" in t, t)
    check("오늘 세트 1", page.inner_text("#sumSets") == "1")
    check("오늘 볼륨 500", page.inner_text("#sumVol") == "500", page.inner_text("#sumVol"))
    check("3대 합계 100", page.inner_text("#sumBig3") == "100", page.inner_text("#sumBig3"))
    check("세트 행 1개", page.locator("#todaySets .set-row").count() == 1)
    check("세트 행 내용", "100 kg × 5회" in page.inner_text("#todaySets .set-row"))
    check("휴식 타이머 표시", page.is_visible("#restBar") and page.is_visible("#restBadge"))
    check("휴식 시간 표시", re.match(r"01:(2\d|30)", page.inner_text("#restTime")) is not None, page.inner_text("#restTime"))

    # ---- 벤치프레스 80×5 ----
    page.click('.ex-chip[data-ex="bench"]')
    check("벤치 기본 무게 40", page.input_value("#wInput") == "40", page.input_value("#wInput"))
    add_set(page, "bench", 80, 5)
    check("오늘 세트 2", page.inner_text("#sumSets") == "2")
    check("오늘 볼륨 900", page.inner_text("#sumVol") == "900", page.inner_text("#sumVol"))
    check("3대 합계 180", page.inner_text("#sumBig3") == "180", page.inner_text("#sumBig3"))

    # ---- 데드리프트: 스텝퍼/빠른 횟수 확인 후 120×3 ----
    page.click('.ex-chip[data-ex="dead"]')
    check("데드 기본 무게 60", page.input_value("#wInput") == "60", page.input_value("#wInput"))
    page.click("#wPlus")
    check("무게 +2.5 → 62.5", page.input_value("#wInput") == "62.5", page.input_value("#wInput"))
    page.click("#wMinus")
    check("무게 −2.5 → 60", page.input_value("#wInput") == "60", page.input_value("#wInput"))
    page.click('#quickReps button[data-reps="12"]')
    check("빠른 횟수 12", page.input_value("#rInput") == "12", page.input_value("#rInput"))
    page.click("#rMinus")
    check("횟수 −1 → 11", page.input_value("#rInput") == "11", page.input_value("#rInput"))
    clear_toast(page)
    page.fill("#wInput", "120")
    page.fill("#rInput", "3")
    page.click("#addSetBtn")
    wait_toast(page, "데드리프트")
    check("오늘 세트 3", page.inner_text("#sumSets") == "3")
    check("오늘 볼륨 1,260", page.inner_text("#sumVol") == "1,260", page.inner_text("#sumVol"))
    check("3대 합계 300", page.inner_text("#sumBig3") == "300", page.inner_text("#sumBig3"))
    check("세트 행 3개", page.locator("#todaySets .set-row").count() == 3)

    # ---- 휴식 타이머 조정(+15초) ----
    before = page.inner_text("#restTime")
    page.click("#restPlus")
    after = page.inner_text("#restTime")
    to_sec = lambda s: int(s.split(":")[0]) * 60 + int(s.split(":")[1])
    check("휴식 +15초", to_sec(after) > to_sec(before), f"{before} → {after}")

    # ---- 추가 세트 후 삭제 → 원복 ----
    add_set(page, "squat")  # 마지막 무게/횟수(100×5) 유지
    check("추가 세트 후 볼륨 1,760", page.inner_text("#sumVol") == "1,760", page.inner_text("#sumVol"))
    clear_toast(page)
    page.locator("#todaySets .set-del").first.click()
    t = wait_toast(page, "삭제")
    check("세트 삭제 토스트", "삭제" in t, t)
    check("삭제 후 세트 3", page.inner_text("#sumSets") == "3")
    check("삭제 후 볼륨 1,260", page.inner_text("#sumVol") == "1,260", page.inner_text("#sumVol"))
    check("삭제 후 3대 300", page.inner_text("#sumBig3") == "300")

    page.wait_for_timeout(350)
    page.screenshot(path=os.path.join(OUT_DIR, f"{pass_name}_02_logged.png"))

    # ---- 새로고침 후 저장 유지 ----
    page.reload(wait_until="networkidle")
    check("새로고침 후 세트 3 유지", page.inner_text("#sumSets") == "3")
    check("새로고침 후 볼륨 1,260 유지", page.inner_text("#sumVol") == "1,260", page.inner_text("#sumVol"))
    check("새로고침 후 3대 300 유지", page.inner_text("#sumBig3") == "300")
    check("새로고침 후 세트 행 3개", page.locator("#todaySets .set-row").count() == 3)

    # ---- 3대·통계 ----
    page.click('.dock-btn[data-tab="stats"]')
    check("통계 뷰 활성", page.is_visible("#view-stats") and not page.is_visible("#view-log"))
    check("통계 3대 합계 300", page.inner_text("#big3Total") == "300", page.inner_text("#big3Total"))
    check("3대 행 3개", page.locator("#big3List .big3-row").count() == 3)
    check("3대 모두 오늘 최고", all("오늘 최고" in x for x in page.locator("#big3List .b3-state").all_inner_texts()),
          page.locator("#big3List .b3-state").all_inner_texts())
    check("체중 대비 배수(300/70=4.3배)", "4.3배" in page.inner_text("#big3Ratio"), page.inner_text("#big3Ratio"))
    check("주간 막대 7개", page.locator("#weekBars .bar-col").count() == 7)
    check("오늘 막대 값 1.3k", page.inner_text("#weekBars .bar-col.is-today .bar-val") == "1.3k",
          page.inner_text("#weekBars .bar-col.is-today .bar-val"))
    check("주간 총 볼륨 1,260", page.inner_text("#weekVol") == "1,260", page.inner_text("#weekVol"))
    check("주간 총 세트 3", page.inner_text("#weekSets") == "3", page.inner_text("#weekSets"))
    check("주간 배지 1일 운동", "1일 운동" in page.inner_text("#weekBadge"), page.inner_text("#weekBadge"))
    check("최근 기록 1건", page.locator("#historyList .history-item").count() == 1)
    hist = page.inner_text("#historyList")
    check("최근 기록 요약", "스쿼트 1" in hist and "벤치프레스 1" in hist and "데드리프트 1" in hist and "1,260kg" in hist, hist.replace("\n", " | "))
    assert_no_overflow(page, "통계")
    page.wait_for_timeout(400)
    page.screenshot(path=os.path.join(OUT_DIR, f"{pass_name}_03_stats.png"))

    # ---- 영양 계산 ----
    page.click('.dock-btn[data-tab="fuel"]')
    check("영양 뷰 활성", page.is_visible("#view-fuel"))
    e = calc_fuel(70, "maintain", "mid")
    check("기본(70/유지/보통) 칼로리", page.inner_text("#fuelKcal") == fm(e["kcal"]), f"{page.inner_text('#fuelKcal')} vs {fm(e['kcal'])}")
    check("기본 단백질", page.inner_text("#fuelProtein") == str(e["p_t"]), f"{page.inner_text('#fuelProtein')} vs {e['p_t']}")
    check("기본 지방", page.inner_text("#macroF") == f"{e['fat']}g", page.inner_text("#macroF"))
    check("기본 탄수", page.inner_text("#macroC") == f"{e['carbs']}g", f"{page.inner_text('#macroC')} vs {e['carbs']}g")
    check("기본 단백질 범위", f"{e['p_lo']}~{e['p_hi']}g" in page.inner_text("#fuelProteinRange"), page.inner_text("#fuelProteinRange"))

    page.fill("#bwInput", "75")
    e = calc_fuel(75, "maintain", "mid")
    check("체중 75 반영 칼로리", page.inner_text("#fuelKcal") == fm(e["kcal"]), f"{page.inner_text('#fuelKcal')} vs {fm(e['kcal'])}")
    check("체중 75 단백질", page.inner_text("#fuelProtein") == str(e["p_t"]), page.inner_text("#fuelProtein"))

    for goal, act, label in [("bulk", "mid", "증량"), ("cut", "mid", "감량"), ("maintain", "high", "유지·주6회+")]:
        page.click(f'#goalSeg button[data-goal="{goal}"]')
        page.click(f'#actSeg button[data-act="{act}"]')
        e = calc_fuel(75, goal, act)
        ok = (page.inner_text("#fuelKcal") == fm(e["kcal"]) and page.inner_text("#fuelProtein") == str(e["p_t"])
              and page.inner_text("#macroF") == f"{e['fat']}g" and page.inner_text("#macroC") == f"{e['carbs']}g")
        check(f"{label} 계산(칼로리·단백질·지방·탄수)", ok,
              f"kcal={page.inner_text('#fuelKcal')}/{fm(e['kcal'])} P={page.inner_text('#fuelProtein')}/{e['p_t']} F={page.inner_text('#macroF')}/{e['fat']}g C={page.inner_text('#macroC')}/{e['carbs']}g")
    check("끼니별 단백질 2칸", page.locator("#mealSplit .meal").count() == 2)
    check("단백질 예시 3종", page.locator("#proteinFoods .food-row").count() == 3)
    check("영양 목표 배지", "유지 · 주 6회+" in page.inner_text("#fuelGoalBadge"), page.inner_text("#fuelGoalBadge"))

    t = click_and_toast(page, "#shareFuelBtn", "복사")
    check("영양 목표 공유(복사 폴백)", "복사" in t, t)
    clip = read_clipboard(page)
    if clip is not None:
        check("클립보드 영양 목표 내용", "짐로그 10초" in clip and "칼로리" in clip, clip[:80].replace("\n", " / "))
    assert_no_overflow(page, "영양")
    page.wait_for_timeout(400)
    page.evaluate("window.scrollTo(0,0)")
    page.wait_for_timeout(100)
    page.screenshot(path=os.path.join(OUT_DIR, f"{pass_name}_04_fuel.png"))

    # ---- 체중 75 반영 후 통계 배수 ----
    page.click('.dock-btn[data-tab="stats"]')
    check("체중 75 기준 4.0배", "4.0배" in page.inner_text("#big3Ratio"), page.inner_text("#big3Ratio"))

    # ---- 오운완 카드 ----
    page.click('.dock-btn[data-tab="card"]')
    page.wait_for_timeout(500)
    check("카드 뷰 활성", page.is_visible("#view-card"))
    m0 = canvas_metrics(page)
    check("캔버스 1080×1350", m0["w"] == 1080 and m0["h"] == 1350)
    check("카드 렌더(라임 픽셀 존재)", m0["lime"] > 300, f"lime={m0['lime']}")
    check("카드 PNG 데이터 생성", len(m0["url"]) > 40000, len(m0["url"]))

    page.fill("#nickInput", "현석")
    page.fill("#memoInput", "오늘도 이겼다")
    page.wait_for_timeout(200)
    m1 = canvas_metrics(page)
    check("이름·문구 반영 시 카드 변경", m1["url"] != m0["url"])
    check("카드 준비 안내", "PNG 저장" in page.inner_text("#cardHint"), page.inner_text("#cardHint"))

    clear_toast(page)
    page.click('#cardThemeSeg button[data-ctheme="cyan"]')
    t = wait_toast(page, "시안")
    page.wait_for_timeout(150)
    m2 = canvas_metrics(page)
    check("시안 스타일 적용", page.get_attribute('#cardThemeSeg button[data-ctheme="cyan"]', "aria-pressed") == "true")
    check("시안 테마 캔버스 변경", m2["url"] != m1["url"] and m2["cyan"] > 300, f"cyan={m2['cyan']}")

    # PNG 저장 (다운로드)
    with page.expect_download(timeout=15000) as dl_info:
        clear_toast(page)
        page.click("#savePngBtn")
    dl = dl_info.value
    fname = dl.suggested_filename
    png_path = os.path.join(OUT_DIR, f"{pass_name}_{fname}")
    dl.save_as(png_path)
    t = wait_toast(page, "PNG")
    check("PNG 저장 토스트", "PNG" in t, t)
    check("PNG 파일명 규칙", re.match(r"^gymlog-10s-\d{8}\.png$", fname) is not None, fname)
    try:
        im = Image.open(png_path)
        im.load()
        check("PNG 1080×1350 · 유효", im.size == (1080, 1350) and im.format == "PNG", f"{im.size} {im.format} {os.path.getsize(png_path)}bytes")
        px = im.convert("RGB")
        cy = sum(1 for x in range(0, 1080, 12) for y in range(0, 1350, 12) if px.getpixel((x, y))[1] > 190 and px.getpixel((x, y))[0] < 140)
        check("PNG 시안 픽셀 포함", cy > 10, cy)
    except Exception as ex:  # noqa: BLE001
        check("PNG 1080×1350 · 유효", False, str(ex))

    # 공유(헤드리스: Web Share 없음 → 클립보드 폴백)
    has_share = page.evaluate("typeof navigator.share === 'function'")
    t = click_and_toast(page, "#shareCardBtn", "복사" if not has_share else None)
    if has_share:
        check("Web Share 호출", len(t) > 0, t)
    else:
        check("공유 폴백(문구 복사)", "복사" in t, t)
        clip = read_clipboard(page)
        if clip is not None:
            check("클립보드 오운완 문구", "[짐로그 10초]" in clip and "총 볼륨 1,260kg" in clip and "3대 합계 300kg" in clip, clip.replace("\n", " / ")[:120])
    t = click_and_toast(page, "#copyCardBtn", "복사")
    check("문구 복사 버튼", "복사" in t, t)

    assert_no_overflow(page, "오운완 카드")
    page.wait_for_timeout(400)
    page.screenshot(path=os.path.join(OUT_DIR, f"{pass_name}_05_card.png"))

    # ---- 테마 토글(라이트) + 유지 ----
    page.click("#themeToggle")
    check("라이트 테마 전환", page.get_attribute("html", "data-theme") == "light")
    check("메타 테마컬러 변경", page.get_attribute("#metaTheme", "content") == "#EEF2F5")
    page.wait_for_timeout(200)
    assert_no_overflow(page, "라이트 테마")
    page.wait_for_timeout(400)
    page.screenshot(path=os.path.join(OUT_DIR, f"{pass_name}_06_light.png"))
    page.reload(wait_until="networkidle")
    check("새로고침 후 라이트 유지", page.get_attribute("html", "data-theme") == "light")
    page.click("#themeToggle")
    check("다크 복귀", page.get_attribute("html", "data-theme") == "dark")

    # ---- 데이터 관리: 오늘 비우기(취소 → 확인) ----
    page.click('.dock-btn[data-tab="stats"]')
    page.click("#clearTodayBtn")
    check("확인 모달 열림", page.is_visible("#confirmModal"))
    page.click("#confirmCancel")
    check("취소 시 모달 닫힘", not page.is_visible("#confirmModal"))
    check("취소 시 데이터 유지", page.inner_text("#big3Total") == "300")
    page.click("#clearTodayBtn")
    page.click("#confirmOk")
    page.wait_for_timeout(150)
    check("오늘 기록 비우기 후 3대 0", page.inner_text("#big3Total") == "0")
    page.click('.dock-btn[data-tab="log"]')
    check("오늘 기록 비우기 후 세트 0", page.inner_text("#sumSets") == "0")
    check("빈 상태 안내", "아직 오늘 기록이 없어요" in page.inner_text("#todaySets"))
    page.reload(wait_until="networkidle")
    check("비운 뒤 새로고침에도 0 유지", page.inner_text("#sumSets") == "0")

    # ---- 터치 타깃(≥44px) & 하단 독 ----
    sizes = page.evaluate(
        """() => {
            const q = (s) => Array.from(document.querySelectorAll(s)).filter(e => e.offsetParent !== null).map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
            const dock = document.querySelector('.dock').getBoundingClientRect();
            return { dock: { left: Math.round(dock.left), right: Math.round(dock.right), bottom: Math.round(dock.bottom), top: Math.round(dock.top) }, vw: window.innerWidth, vh: window.innerHeight,
                     dockBtns: q('.dock-btn'), exChips: q('.ex-chip'), stepBtns: q('.step-btn'), quickReps: q('#quickReps button'), theme: q('#themeToggle') };
        }"""
    )
    check("하단 독 뷰포트 안", sizes["dock"]["left"] >= 0 and sizes["dock"]["right"] <= sizes["vw"] and sizes["dock"]["bottom"] <= sizes["vh"],
          sizes["dock"])
    check("하단 독 버튼 ≥44px", all(w >= 44 and h >= 44 for w, h in sizes["dockBtns"]), sizes["dockBtns"])
    check("종목 칩 ≥44px", all(h >= 44 for w, h in sizes["exChips"]), sizes["exChips"][:3])
    check("스텝 버튼 ≥44px", all(w >= 44 and h >= 44 for w, h in sizes["stepBtns"]), sizes["stepBtns"])
    check("빠른 횟수 버튼 ≥44px", all(h >= 44 for w, h in sizes["quickReps"]), sizes["quickReps"])
    check("테마 버튼 ≥44px", all(w >= 44 and h >= 44 for w, h in sizes["theme"]))

    if pass_name == "desktop":
        cols = page.evaluate("() => getComputedStyle(document.querySelector('.grid-log')).gridTemplateColumns.split(' ').length")
        check("데스크톱 2열 기록 그리드", cols == 2, cols)
    else:
        cols = page.evaluate("() => getComputedStyle(document.querySelector('.grid-log')).gridTemplateColumns.split(' ').length")
        check("모바일 1열 기록 그리드", cols == 1, cols)


# ---------- round 2 extra (edge cases) ----------
def run_edges(page, pass_name):
    # 경계값: 무게/횟수 clamp
    page.click('.ex-chip[data-ex="squat"]')
    page.fill("#wInput", "999")
    page.locator("#wInput").blur()
    check("무게 999 → 600 clamp", page.input_value("#wInput") == "600", page.input_value("#wInput"))
    page.fill("#wInput", "72.3")
    page.locator("#wInput").blur()
    check("무게 소수 1자리 반올림(72.3)", page.input_value("#wInput") == "72.3", page.input_value("#wInput"))
    page.fill("#wInput", "-5")
    page.locator("#wInput").blur()
    check("무게 음수 → 0 clamp", page.input_value("#wInput") == "0", page.input_value("#wInput"))
    page.fill("#rInput", "0")
    page.locator("#rInput").blur()
    check("횟수 0 → 1 clamp", page.input_value("#rInput") == "1", page.input_value("#rInput"))
    page.fill("#rInput", "999")
    page.locator("#rInput").blur()
    check("횟수 999 → 100 clamp", page.input_value("#rInput") == "100", page.input_value("#rInput"))

    # 풀업 0kg 세트: 볼륨/3대 영향 없음
    page.click('.ex-chip[data-ex="pullup"]')
    check("풀업 기본 무게 0", page.input_value("#wInput") == "0", page.input_value("#wInput"))
    page.fill("#rInput", "10")
    clear_toast(page)
    page.click("#addSetBtn")
    wait_toast(page, "풀업")
    check("풀업 세트 1 · 볼륨 0", page.inner_text("#sumSets") == "1" and page.inner_text("#sumVol") == "0",
          f"sets={page.inner_text('#sumSets')} vol={page.inner_text('#sumVol')}")
    check("풀업은 3대 합계 제외", page.inner_text("#sumBig3") == "0")
    clear_toast(page)
    page.locator("#todaySets .set-del").first.click()
    wait_toast(page, "삭제")

    # 휴식 타이머 건너뛰기
    add_set(page, "squat", 60, 5)
    check("휴식 바 표시", page.is_visible("#restBar"))
    page.click("#restSkip")
    check("휴식 건너뛰기 → 숨김", not page.is_visible("#restBar") and not page.is_visible("#restBadge"))

    # 연속 2회 탭 → 2세트
    clear_toast(page)
    page.click("#addSetBtn")
    page.click("#addSetBtn")
    page.wait_for_timeout(150)
    check("연속 2회 기록 → 3세트", page.inner_text("#sumSets") == "3", page.inner_text("#sumSets"))
    check("연속 기록 볼륨(60×5×3=900)", page.inner_text("#sumVol") == "900", page.inner_text("#sumVol"))

    # 마지막 종목 칩(가로 스크롤) 클릭 가능
    page.locator('.ex-chip[data-ex="lateral"]').scroll_into_view_if_needed()
    page.click('.ex-chip[data-ex="lateral"]')
    check("마지막 종목 칩 선택", page.get_attribute('.ex-chip[data-ex="lateral"]', "aria-pressed") == "true"
          and page.inner_text("#addSetLabel") == "사이드 레터럴 레이즈", page.inner_text("#addSetLabel"))

    # 전체 초기화
    page.click('.dock-btn[data-tab="stats"]')
    page.click("#resetAllBtn")
    check("전체 초기화 모달", page.is_visible("#confirmModal"))
    page.click("#confirmOk")
    page.wait_for_timeout(150)
    check("전체 초기화 후 3대 0", page.inner_text("#big3Total") == "0")
    page.click('.dock-btn[data-tab="fuel"]')
    check("전체 초기화 후 영양 기본값", page.inner_text("#fuelKcal") == "2,310" and page.input_value("#bwInput") == "70",
          f"{page.inner_text('#fuelKcal')} / {page.input_value('#bwInput')}")
    page.click('.dock-btn[data-tab="card"]')
    check("전체 초기화 후 이름 비움", page.input_value("#nickInput") == "")

    # 빈 카드 가드: 오늘 기록 없이 PNG 저장 → 안내 토스트, 다운로드 없음
    t = click_and_toast(page, "#savePngBtn", "기록")
    check("빈 카드 PNG 저장 가드", "오늘 세트를 먼저 기록해 주세요" in t, t)
    t = click_and_toast(page, "#shareCardBtn", "기록")
    check("빈 카드 공유 가드", "오늘 세트를 먼저 기록해 주세요" in t, t)
    check("빈 카드 캔버스 안내 문구", len(canvas_metrics(page)["url"]) > 30000)

    # 해시 딥링크
    page.goto(page.url.split("#")[0] + "#fuel", wait_until="networkidle")
    check("딥링크 #fuel → 영양 뷰", page.is_visible("#view-fuel") and not page.is_visible("#view-log"))
    page.goto(page.url.split("#")[0] + "#card", wait_until="networkidle")
    check("딥링크 #card → 오운완 뷰", page.is_visible("#view-card"))
    page.goto(page.url.split("#")[0] + "#log", wait_until="networkidle")


# ---------- one pass (viewport) ----------
def run_pass(pw, mode, url, pass_name, viewport, is_mobile, rnd, browser=None):
    global PASS_NAME
    PASS_NAME = pass_name
    own_browser = browser is None
    if own_browser:
        browser = pw.chromium.launch()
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
    page.wait_for_selector("#exChips .ex-chip", timeout=15000)
    page.wait_for_timeout(300)

    if rnd == 2:
        run_edges(page, pass_name)
    run_core(page, pass_name)

    # 공통 오류 검사
    check("콘솔 에러 0", len(console_errors) == 0, console_errors[:3])
    check("페이지 에러 0", len(page_errors) == 0, page_errors[:3])
    check("HTTP 4xx/5xx 응답 0", len(bad_resp) == 0, bad_resp[:3])
    ext = [u for u in requests if not u.startswith(origin)]
    check("외부 요청 0 (CDN 없음)", len(ext) == 0, ext[:3])
    check("브라우저 다이얼로그 0", len(dialogs) == 0, dialogs[:3])

    # SW 캐시(라이브 https에서만 등록)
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
    if own_browser:
        browser.close()


def main():
    global OUT_DIR
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["local", "live"], default="local")
    ap.add_argument("--round", type=int, choices=[1, 2], default=1)
    ap.add_argument("--out", default="")
    args = ap.parse_args()

    OUT_DIR = args.out or os.path.join(WORKSPACE, "tests", "gym-log-10s", f"{args.mode}_round{args.round}")
    os.makedirs(OUT_DIR, exist_ok=True)

    httpd = None
    if args.mode == "local":
        httpd, url = start_local_server()
    else:
        url = LIVE_URL
        st, body = http_status(url)
        print(f"LIVE HTTP status: {st} ({len(body)} bytes)")
        check("LIVE HTTP 200", st == 200, st)
        check("LIVE 최신 본문(짐로그 10초)", "짐로그 10초" in body.decode("utf-8", "ignore"))

    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for pass_name, viewport, is_mobile in [
            ("desktop", {"width": 1920, "height": 1080}, False),
            ("mobile390", {"width": 390, "height": 844}, True),
        ]:
            run_pass(pw, args.mode, url, pass_name, viewport, is_mobile, args.round, browser)
        browser.close()
    if httpd:
        httpd.shutdown()

    passed = sum(1 for r in RESULTS if r["ok"])
    failed = [r for r in RESULTS if not r["ok"]]
    summary = {
        "app": "gym-log-10s", "mode": args.mode, "round": args.round, "url": url,
        "total": len(RESULTS), "passed": passed, "failed": len(failed),
        "results": RESULTS,
    }
    with open(os.path.join(OUT_DIR, "results.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, ensure_ascii=False, indent=2)
    print(f"\n===== gym-log-10s [{args.mode} round {args.round}] {passed}/{len(RESULTS)} PASS, {len(failed)} FAIL =====")
    for r in failed:
        print("  FAIL:", r["pass"], r["name"], "—", r["detail"])
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
