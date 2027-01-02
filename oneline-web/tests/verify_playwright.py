#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""한줄웹 (OneLine Web) — 2회 E2E 검수 (Playwright Chromium).

사용:
  python3 github-repos/korean-name-hangul-studio/oneline-web/tests/verify_playwright.py local 1
  python3 github-repos/korean-name-hangul-studio/oneline-web/tests/verify_playwright.py local 2
  python3 github-repos/korean-name-hangul-studio/oneline-web/tests/verify_playwright.py live 1
  python3 github-repos/korean-name-hangul-studio/oneline-web/tests/verify_playwright.py live 2

1회차 (모바일 390×844 + 320×740):
  스플릿 STEP1 마크업 · 예시 칩 6 · 테마 5 · 분위기 3 · 생성 → STEP2 · 라이브 미리보기 ·
  편집(상호명·테마·폰트·분위기) · 모바일/데스크톱 전환 · 섹션·배지 토글 · HTML 다운로드 검증 ·
  HTML 복사 · 공유 링크 해시 복원(새로고침 포함) · 초안 저장/불러오기 · 성장 체크리스트 유지 ·
  법적 고지 모달 · 배포 가이드 모달 · 가로 넘침 0 · 콘솔/페이지 오류 0 · 외부 요청 0
2회차 (데스크톱 1440×900 + 생성 HTML 자체 검수):
  좌우 스플릿 배치 · 미니카드 호버 전환 · 프리랜서 예시 흐름 · 미리보기 폭 전환 ·
  다운로드 HTML의 meta/OG/JSON-LD/디스클레이머 · 생성 HTML 390/1440 넘침 0 · 금지 문구 0 ·
  모달·해시 복원 재확인 · 허브 카드/사이트맵/llms.txt(local)
"""
import functools
import http.server
import json
import os
import pathlib
import re
import socketserver
import sys
import threading
import time
import urllib.request

os.environ["LD_LIBRARY_PATH"] = (
    "/workspace/.libs/root/usr/lib/x86_64-linux-gnu:/workspace/.libs/root/lib/x86_64-linux-gnu:"
    + os.environ.get("LD_LIBRARY_PATH", "")
)
from playwright.sync_api import sync_playwright  # noqa: E402

ROOT = pathlib.Path("/workspace")
REPO = ROOT / "github-repos" / "korean-name-hangul-studio"
APP_DIR = REPO / "oneline-web"
OUT = ROOT / "tests" / "oneline-web"
SHOTS = OUT / "screens"
SHOTS.mkdir(parents=True, exist_ok=True)

LIVE = "https://hyunseok1220.github.io/korean-name-hangul-studio/oneline-web/"
FORBIDDEN = [
    "SITE123", "site123", "Site123", "5점 만점", "별점 5", "★★★★★", "광고 수익", "adsbygoogle",
    "googlesyndication", "doubleclick", "coupang", "utm_source=", "affiliate", "이현석", "현석님",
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
      offenders.push({ tag: el.tagName, id: el.id, cls: String(el.className || '').slice(0, 56), left: Math.round(r.left), right: Math.round(r.right) });
    }
  }
  return { overflow, count: offenders.length, offenders: offenders.slice(0, 10) };
}"""

RESULTS = []


def check(name, cond, detail=""):
    ok = bool(cond)
    RESULTS.append({"name": name, "ok": ok, "detail": "" if ok else str(detail)})
    print(("  PASS  " if ok else "  FAIL  ") + name + ("" if ok else "  :: " + str(detail)))
    return ok


class Probe:
    def __init__(self, page, origin):
        self.page = page
        self.origin = origin
        self.console_errors = []
        self.page_errors = []
        self.bad_responses = []
        self.requests = []
        self.external = []
        page.on("console", lambda m: self.console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: self.page_errors.append(str(e)))
        page.on("request", self._on_req)
        page.on("response", self._on_res)

    def _on_req(self, req):
        url = req.url
        self.requests.append(url)
        if url.startswith("http://") or url.startswith("https://"):
            if not url.startswith(self.origin):
                self.external.append(url)

    def _on_res(self, res):
        try:
            if res.status >= 400:
                self.bad_responses.append("%s %s" % (res.status, res.url))
        except Exception:
            pass

    def clean(self, label):
        check("%s 콘솔 오류 0" % label, len(self.console_errors) == 0, self.console_errors[:4])
        check("%s 페이지 오류 0" % label, len(self.page_errors) == 0, self.page_errors[:4])
        check("%s 외부 요청 0" % label, len(self.external) == 0, self.external[:6])
        check("%s 실패 응답 0" % label, len(self.bad_responses) == 0, self.bad_responses[:6])


def start_server():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(REPO))

    class Quiet(http.server.ThreadingHTTPServer):
        allow_reuse_address = True
        daemon_threads = True

        def handle_error(self, *a):
            pass

    httpd = Quiet(("127.0.0.1", 0), handler)
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, "http://127.0.0.1:%d" % httpd.server_address[1]


def srcdoc(page):
    return page.evaluate("() => document.getElementById('preview').getAttribute('srcdoc') || ''")


def wait_src(page, needle, timeout=4000):
    page.wait_for_function(
        "n => { const f = document.getElementById('preview'); const s = f ? (f.getAttribute('srcdoc') || '') : ''; return s.indexOf(n) !== -1; }",
        arg=needle, timeout=timeout)


def overflow(page):
    return page.evaluate(LAYOUT_JS)


def audit_html_file(path):
    html = pathlib.Path(path).read_text(encoding="utf-8")
    res = {}
    res["doctype"] = html.lstrip().lower().startswith("<!doctype html>")
    res["meta_desc"] = bool(re.search(r'<meta name="description" content="[^"]{10,}"', html))
    res["og_title"] = bool(re.search(r'<meta property="og:title" content="[^"]+"', html))
    res["og_desc"] = bool(re.search(r'<meta property="og:description" content="[^"]+"', html))
    res["twitter"] = 'name="twitter:card"' in html
    res["viewport"] = 'name="viewport"' in html
    m = re.search(r'<script type="application/ld\+json">\s*(\{.*?\})\s*</script>', html, re.S)
    res["ld_raw"] = m.group(1) if m else ""
    try:
        ld = json.loads(m.group(1)) if m else {}
    except Exception:
        ld = {}
    res["ld_ok"] = ld.get("@context") == "https://schema.org" and ld.get("@type") in (
        "LocalBusiness", "CafeOrCoffeeShop", "BeautySalon", "HealthClub", "EducationalOrganization", "ProfessionalService")
    res["ld_name"] = ld.get("name", "")
    res["sections"] = {k: ('id="%s"' % k) in html for k in ("services", "menu", "faq", "contact")}
    res["faq_details"] = html.count("<details")
    res["menu_rows"] = html.count('<li><div class="m-txt">')
    res["service_cards"] = html.count('<article class="card">')
    res["disclaimer"] = "운영자가 직접 확인하고 관리합니다" in html
    res["badge_on"] = "한줄웹으로 무료 제작" in html
    res["map_links"] = "map.kakao.com/link/search/" in html and "map.naver.com/p/search/" in html
    res["tel_or_link"] = ('href="tel:' in html) or ('href="https://' in html)
    # 외부 리소스 로드 없음 (하이퍼링크 제외)
    res["no_ext_script"] = not re.search(r'<script[^>]+src=', html)
    res["no_ext_css"] = not re.search(r'<link[^>]+rel="stylesheet"', html)
    res["no_ext_img"] = not re.search(r'<img[^>]+src="http', html)
    res["no_css_url_http"] = not re.search(r'url\(\s*["\']?https?://', html)
    res["no_import"] = "@import" not in html
    res["no_forbidden"] = not any(tok in html for tok in FORBIDDEN)
    res["html"] = html
    return res


def mobile_round(origin, browser, label, width, height, example_key, name_expect):
    print("\n[Round 1 · %s %dx%d]" % (label, width, height))
    ctx = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=1,
                              is_mobile=True, has_touch=True, accept_downloads=True)
    page = ctx.new_page()
    probe = Probe(page, origin)
    page.goto(origin + "/oneline-web/", wait_until="load")
    page.wait_for_timeout(200)

    # ── STEP 1 구조
    check("%s title 한줄웹" % label, "한줄웹" in page.title(), page.title())
    check("%s h1 태그라인" % label, "한 줄만 적으면" in page.inner_text("#heroTitle"), page.inner_text("#heroTitle"))
    check("%s 가치 칩 3개" % label, page.locator(".value-chips li").count() == 3, page.locator(".value-chips li").count())
    check("%s 미니 카드 3장" % label, page.locator(".mini").count() == 3, page.locator(".mini").count())
    step_txt = page.inner_text("#step1 .stepbar").replace("\n", " ")
    check("%s 2단계 표시" % label, "1" in step_txt and "설명하기" in step_txt and "미리보기·내려받기" in step_txt, step_txt)
    check("%s 예시 칩 6개" % label, page.locator(".ex-chip").count() == 6, page.locator(".ex-chip").count())
    check("%s 테마 5개" % label, page.locator("#palettePick .swatch").count() == 5, page.locator("#palettePick .swatch").count())
    check("%s 분위기 3개" % label, page.locator("#moodPick .mood-btn").count() == 3, page.locator("#moodPick .mood-btn").count())
    check("%s CTA 문구" % label, "무료로 바로 만들기" in page.inner_text("#genBtn"), page.inner_text("#genBtn"))
    check("%s placeholder 안내" % label, "어떤 가게나 서비스" in page.inner_text("label[for=prompt]"), page.inner_text("label[for=prompt]"))
    o = overflow(page)
    check("%s STEP1 가로 넘침 0" % label, o["overflow"] <= 0 and o["count"] == 0, o)
    page.screenshot(path=str(SHOTS / ("%s-%dx%d-step1.png" % (label, width, height))), full_page=True)

    # 빈 입력으로 생성 시도 → 막힘
    page.fill("#prompt", "")
    page.click("#genBtn")
    page.wait_for_timeout(150)
    check("%s 빈 입력은 STEP1 유지" % label, page.locator("#step1").is_visible() and page.locator("#step2").is_hidden())

    # ── 예시 칩 → 생성
    chip = page.locator('.ex-chip[data-example="%s"]' % example_key)
    chip.click()
    page.wait_for_timeout(120)
    check("%s 예시 칩 → 설명 채움" % label, len(page.input_value("#prompt")) > 20, page.input_value("#prompt")[:30])
    check("%s 예시 칩 활성 표시" % label, "is-active" in (chip.get_attribute("class") or ""))
    page.click("#genBtn")
    page.wait_for_selector("#step2:not([hidden])")
    page.wait_for_timeout(350)
    check("%s STEP2 열림·STEP1 숨김" % label, page.locator("#step2").is_visible() and page.locator("#step1").is_hidden())
    src = srcdoc(page)
    check("%s 미리보기에 상호명 '%s'" % (label, name_expect), name_expect in src, src[:200])
    check("%s 미리보기 standalone HTML5" % label, src.lstrip().startswith("<!DOCTYPE html>") and "</html>" in src)
    check("%s 미리보기 JSON-LD" % label, '"@context": "https://schema.org"' in src)
    meta_txt = page.inner_text("#pvMeta")
    check("%s 생성 KB 표시" % label, "KB" in meta_txt, meta_txt)

    # STEP2 모바일 넘침 0
    o2 = overflow(page)
    check("%s STEP2 가로 넘침 0" % label, o2["overflow"] <= 0 and o2["count"] == 0, o2)
    page.screenshot(path=str(SHOTS / ("%s-%dx%d-step2.png" % (label, width, height))), full_page=True)

    # ── 인라인 편집
    page.fill("#fName", "테스트 카페")
    wait_src(page, "테스트 카페")
    check("%s 상호명 편집 → 미리보기 반영" % label, "테스트 카페" in srcdoc(page))

    page.fill("#fTag", "매일 아침 직접 구운 빵과 커피를 파는 동네 빵집입니다.")
    wait_src(page, "매일 아침 직접 구운 빵")
    check("%s 한 줄 소개 편집 반영" % label, "매일 아침 직접 구운 빵" in srcdoc(page))

    page.fill("#fContact", "https://open.kakao.com/o/testroom")
    page.fill("#fAddress", "서울 성동구 연무장길 12")
    page.fill("#fCta", "예약하기")
    wait_src(page, "open.kakao.com/o/testroom")
    src = srcdoc(page)
    check("%s 오픈채팅 링크 반영" % label, 'href="https://open.kakao.com/o/testroom"' in src and "온라인으로 문의하기" in src, src[:120])
    check("%s 주소·버튼 문구 반영" % label, "서울 성동구 연무장길 12" in src and "예약하기" in src)

    # 테마 변경 (포레스트)
    page.click('#paletteEdit .swatch[data-palette="forest"]')
    wait_src(page, "#1F6F54")
    check("%s 테마 변경 → 생성 CSS 반영" % label, "--primary:#1F6F54" in srcdoc(page))
    check("%s 테마 이름 표시" % label, "포레스트 세이지" in page.inner_text("#paletteName2"), page.inner_text("#paletteName2"))

    # 폰트 변경 (명조)
    page.click('#fontEdit .seg-btn[data-font="serif"]')
    wait_src(page, "Nanum Myeongjo")
    check("%s 폰트 분위기(명조) 반영" % label, "Nanum Myeongjo" in srcdoc(page))

    # 분위기 변경 (신뢰감)
    page.click('#moodEdit .mood-btn[data-mood="trust"]')
    wait_src(page, 'class="m-trust"')
    check("%s 분위기(신뢰감) 반영" % label, 'class="m-trust"' in srcdoc(page))

    # ── 미리보기 화면 전환
    w_desktop = page.locator(".pv-device").bounding_box()["width"]
    page.click('#viewToggle .seg-btn[data-view="mobile"]')
    page.wait_for_timeout(420)
    check("%s 모바일 미리보기 전환" % label, page.get_attribute("#pvFrame", "data-view") == "mobile")
    w_mobile = page.locator(".pv-device").bounding_box()["width"]
    check("%s 모바일 미리보기 폭 축소(%d→%d)" % (label, w_desktop, w_mobile), w_mobile <= 394 and w_mobile <= w_desktop + 1, (w_desktop, w_mobile))
    o3 = overflow(page)
    check("%s 모바일 전환 뒤 넘침 0" % label, o3["overflow"] <= 0 and o3["count"] == 0, o3)
    page.screenshot(path=str(SHOTS / ("%s-%dx%d-step2-mobileview.png" % (label, width, height))), full_page=True)
    page.click('#viewToggle .seg-btn[data-view="desktop"]')
    page.wait_for_timeout(360)
    check("%s 데스크톱 미리보기 복귀" % label, page.get_attribute("#pvFrame", "data-view") == "desktop")

    # ── 섹션·배지 토글
    page.uncheck('.toggles input[data-sec="menu"]')
    page.wait_for_function("() => !/id=\"menu\"/.test(document.getElementById('preview').getAttribute('srcdoc') || '')")
    check("%s 메뉴 섹션 OFF" % label, 'id="menu"' not in srcdoc(page))
    page.check('.toggles input[data-sec="menu"]')
    wait_src(page, 'id="menu"')
    check("%s 메뉴 섹션 ON 복원" % label, 'id="menu"' in srcdoc(page))

    page.uncheck('.toggles input[data-sec="badge"]')
    page.wait_for_function("() => (document.getElementById('preview').getAttribute('srcdoc') || '').indexOf('한줄웹으로 무료 제작') === -1")
    check("%s 배지 OFF (자유롭게 끔)" % label, "한줄웹으로 무료 제작" not in srcdoc(page))
    check("%s 배지 OFF에도 디스클레이머 유지" % label, "운영자가 직접 확인하고 관리합니다" in srcdoc(page))
    page.check('.toggles input[data-sec="badge"]')
    wait_src(page, "한줄웹으로 무료 제작")
    check("%s 배지 ON 복원" % label, "한줄웹으로 무료 제작" in srcdoc(page))

    page.uncheck('.toggles input[data-sec="faq"]')
    page.wait_for_function("() => !/id=\"faq\"/.test(document.getElementById('preview').getAttribute('srcdoc') || '')")
    check("%s FAQ 섹션 OFF" % label, 'id="faq"' not in srcdoc(page))
    page.check('.toggles input[data-sec="faq"]')
    wait_src(page, 'id="faq"')

    # ── HTML 다운로드
    with page.expect_download(timeout=6000) as dl_info:
        page.click("#dlBtn")
    dl = dl_info.value
    dl_path = OUT / ("download-%s-%dx%d.html" % (label, width, height))
    dl.save_as(str(dl_path))
    check("%s 다운로드 파일명 .html" % label, dl.suggested_filename.endswith(".html") and "테스트-카페" in dl.suggested_filename, dl.suggested_filename)
    a = audit_html_file(dl_path)
    check("%s 생성HTML DOCTYPE·viewport·meta description" % label, a["doctype"] and a["viewport"] and a["meta_desc"])
    check("%s 생성HTML OG·Twitter 카드" % label, a["og_title"] and a["og_desc"] and a["twitter"])
    check("%s 생성HTML JSON-LD LocalBusiness 파싱" % label, a["ld_ok"] and a["ld_name"] == "테스트 카페", (a["ld_ok"], a["ld_name"]))
    check("%s 생성HTML 섹션 4종·서비스3·메뉴4·FAQ3" % label,
          all(a["sections"].values()) and a["service_cards"] == 3 and a["menu_rows"] == 4 and a["faq_details"] == 3,
          (a["sections"], a["service_cards"], a["menu_rows"], a["faq_details"]))
    check("%s 생성HTML 디스클레이머·배지·지도링크" % label, a["disclaimer"] and a["badge_on"] and a["map_links"])
    check("%s 생성HTML 외부 리소스 로드 0" % label, a["no_ext_script"] and a["no_ext_css"] and a["no_ext_img"] and a["no_css_url_http"] and a["no_import"])
    check("%s 생성HTML 금지 문구 0(SITE123·별점 등)" % label, a["no_forbidden"])
    check("%s 생성HTML 편집값 반영" % label, "테스트 카페" in a["html"] and "서울 성동구 연무장길 12" in a["html"] and "예약하기" in a["html"])
    check("%s 토스트 표시" % label, "내려받" in page.inner_text("#toast"), page.inner_text("#toast"))

    # ── HTML 복사
    page.click("#copyHtmlBtn")
    page.wait_for_timeout(250)
    check("%s HTML 복사 토스트" % label, "복사" in page.inner_text("#toast"), page.inner_text("#toast"))

    # ── 공유 링크(해시) 복사 → 새 페이지에서 복원
    page.click("#copyLinkBtn")
    page.wait_for_timeout(250)
    share_url = page.evaluate("() => location.href")
    check("%s 공유 링크 해시 생성" % label, "#d=" in share_url and len(share_url) > 80, share_url[:80])
    check("%s 공유 링크 토스트" % label, "복사" in page.inner_text("#toast"), page.inner_text("#toast"))

    ctx2 = browser.new_context(viewport={"width": width, "height": height}, is_mobile=True, has_touch=True)
    p2 = ctx2.new_page()
    pr2 = Probe(p2, origin)
    p2.goto(share_url, wait_until="load")
    p2.wait_for_timeout(300)
    check("%s 해시 URL → STEP2 복원" % label, p2.locator("#step2").is_visible() and p2.locator("#step1").is_hidden())
    check("%s 해시 복원 상호명" % label, p2.input_value("#fName") == "테스트 카페", p2.input_value("#fName"))
    check("%s 해시 복원 테마·분위기·폰트" % label,
          p2.get_attribute('#paletteEdit .swatch[data-palette="forest"]', "aria-checked") == "true"
          and p2.get_attribute('#moodEdit .mood-btn[data-mood="trust"]', "aria-checked") == "true"
          and p2.get_attribute('#fontEdit .seg-btn[data-font="serif"]', "aria-checked") == "true")
    s2 = p2.evaluate("() => document.getElementById('preview').getAttribute('srcdoc') || ''")
    check("%s 해시 복원 미리보기 내용" % label, "테스트 카페" in s2 and "--primary:#1F6F54" in s2)
    p2.reload(wait_until="load")
    p2.wait_for_timeout(300)
    check("%s 해시 URL 새로고침 후에도 복원" % label, p2.locator("#step2").is_visible() and p2.input_value("#fName") == "테스트 카페")
    o4 = overflow(p2)
    check("%s 해시 복원 화면 넘침 0" % label, o4["overflow"] <= 0 and o4["count"] == 0, o4)
    pr2.clean(label + " 해시복원")
    ctx2.close()

    # ── 초안 저장/불러오기 + 성장 체크리스트 유지
    page.click("#saveDraftBtn")
    page.wait_for_timeout(150)
    check("%s 초안 저장 토스트" % label, "초안" in page.inner_text("#toast"), page.inner_text("#toast"))
    cnt = int(page.inner_text("#draftCount"))
    check("%s 초안 목록 1개 이상" % label, cnt >= 1 and page.locator("#draftList .draft-open").count() == cnt, cnt)
    page.check('#growthList input[data-grow="1"]')
    page.check('#growthList input[data-grow="3"]')
    page.wait_for_timeout(150)

    page.click("#backBtn")
    page.wait_for_timeout(200)
    check("%s 처음부터 다시 → STEP1" % label, page.locator("#step1").is_visible() and page.locator("#step2").is_hidden())
    check("%s 최근 초안 칩 노출" % label, page.locator("#recentChips .recent-chip").count() >= 1)
    check("%s 해시 제거됨" % label, page.evaluate("() => location.hash") == "", page.evaluate("() => location.hash"))
    o5 = overflow(page)
    check("%s STEP1 복귀 뒤 넘침 0" % label, o5["overflow"] <= 0 and o5["count"] == 0, o5)

    # 법적 고지 모달
    page.click('footer [data-open="legalModal"]')
    page.wait_for_timeout(150)
    check("%s 법적 고지 모달 열림" % label, page.locator("#legalModal").evaluate("d => d.open"))
    lt = page.inner_text("#legalModal")
    check("%s 고지: 무료·저작권·개인정보·100%% 소유" % label,
          ("무료" in lt) and ("저작권" in lt) and ("개인정보" in lt) and ("100%" in lt) and ("localStorage" in lt))
    check("%s 고지: 서버 전송 없음 안내" % label, "서버" in lt and "전송되지 않습니다" in lt)
    page.click('#legalModal [data-close]')
    page.wait_for_timeout(120)
    check("%s 법적 고지 모달 닫힘" % label, not page.locator("#legalModal").evaluate("d => d.open"))

    # 새 홈페이지 → 초안은 남고 입력 초기화
    page.click("#genBtn")
    page.wait_for_selector("#step2:not([hidden])")
    page.wait_for_timeout(200)
    page.click("#newBtn")
    page.wait_for_timeout(150)
    check("%s 새 홈페이지 → STEP1·입력 초기화" % label, page.locator("#step1").is_visible() and page.input_value("#prompt") == "")
    check("%s 초안은 유지" % label, page.locator("#recentChips .recent-chip").count() >= 1)

    # 성장 체크리스트 유지(새로고침 뒤)
    page.reload(wait_until="load")
    page.wait_for_timeout(250)
    page.evaluate("() => document.querySelector('#recentChips .recent-chip').click()")
    page.wait_for_selector("#step2:not([hidden])")
    page.wait_for_timeout(300)
    check("%s 최근 초안 불러오기" % label, page.input_value("#fName") != "", page.input_value("#fName"))
    check("%s 성장 체크리스트 유지" % label,
          page.is_checked('#growthList input[data-grow="1"]') and page.is_checked('#growthList input[data-grow="3"]')
          and not page.is_checked('#growthList input[data-grow="2"]'))

    # 배포 가이드 모달
    page.click("#guideBtn")
    page.wait_for_timeout(150)
    gt = page.inner_text("#deployModal")
    check("%s 배포 가이드 모달(GitHub·Cloudflare·Netlify)" % label,
          page.locator("#deployModal").evaluate("d => d.open") and "GitHub Pages" in gt and "Cloudflare Pages" in gt and "Netlify" in gt and "index.html" in gt)
    page.screenshot(path=str(SHOTS / ("%s-%dx%d-deploy-modal.png" % (label, width, height))))
    page.keyboard.press("Escape")
    page.wait_for_timeout(120)
    check("%s 배포 가이드 Esc 닫힘" % label, not page.locator("#deployModal").evaluate("d => d.open"))

    # 초안 삭제
    page.click("#draftList .draft-del")
    page.wait_for_timeout(150)
    check("%s 초안 삭제" % label, "삭제" in page.inner_text("#toast"), page.inner_text("#toast"))

    probe.clean(label)
    ctx.close()


def mobile_round_320(origin, browser):
    print("\n[Round 1 · 320x740 좁은 화면]")
    ctx = browser.new_context(viewport={"width": 320, "height": 740}, is_mobile=True, has_touch=True, accept_downloads=True)
    page = ctx.new_page()
    probe = Probe(page, origin)
    page.goto(origin + "/oneline-web/", wait_until="load")
    page.wait_for_timeout(200)
    o = overflow(page)
    check("320 STEP1 가로 넘침 0", o["overflow"] <= 0 and o["count"] == 0, o)
    page.screenshot(path=str(SHOTS / "mobile-320-step1.png"), full_page=True)
    page.click('.ex-chip[data-example="beauty"]')
    page.click("#genBtn")
    page.wait_for_selector("#step2:not([hidden])")
    page.wait_for_timeout(350)
    check("320 미리보기 생성(글로우 네일)", "글로우 네일" in srcdoc(page))
    o2 = overflow(page)
    check("320 STEP2 가로 넘침 0", o2["overflow"] <= 0 and o2["count"] == 0, o2)
    page.click('#viewToggle .seg-btn[data-view="mobile"]')
    page.wait_for_timeout(420)
    o3 = overflow(page)
    check("320 모바일 미리보기 넘침 0", o3["overflow"] <= 0 and o3["count"] == 0, o3)
    page.screenshot(path=str(SHOTS / "mobile-320-step2.png"), full_page=True)
    # 주요 버튼 터치 타깃 ≥ 44px
    sizes = page.evaluate("""() => Array.from(document.querySelectorAll('.pv-actions .gbtn, .viewseg .seg-btn, .ws-head-actions .gbtn')).map(b => Math.round(b.getBoundingClientRect().height))""")
    check("320 주요 버튼 높이 ≥44px", all(h >= 44 for h in sizes), sizes)
    probe.clean("320")
    ctx.close()


def desktop_round(origin, browser, mode, live=False):
    print("\n[Round 2 · 데스크톱 1440×900 · %s]" % mode)
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
    page = ctx.new_page()
    probe = Probe(page, origin)
    page.goto(origin + "/oneline-web/", wait_until="load")
    page.wait_for_timeout(250)

    # 좌우 스플릿 배치
    hero_box = page.locator(".hero-panel").bounding_box()
    card_box = page.locator(".builder-card").bounding_box()
    check("데스크톱 좌우 스플릿(히어로 왼쪽·빌더 오른쪽)", hero_box["x"] + hero_box["width"] <= card_box["x"] + 2 and abs(hero_box["y"] - card_box["y"]) < 6, (hero_box, card_box))
    check("데스크톱 히어로 높이 ≥ 600", hero_box["height"] >= 600, hero_box["height"])
    o = overflow(page)
    check("데스크톱 STEP1 넘침 0", o["overflow"] <= 0 and o["count"] == 0, o)

    # 미니 카드 호버 전환
    active_before = page.evaluate("() => Array.from(document.querySelectorAll('.mini')).findIndex(m => m.classList.contains('is-active'))")
    page.hover(".mini-c")
    page.wait_for_timeout(150)
    active_after = page.evaluate("() => Array.from(document.querySelectorAll('.mini')).findIndex(m => m.classList.contains('is-active'))")
    check("미니 카드 호버 시 앞으로 전환", active_after == 2 and active_before != active_after, (active_before, active_after))
    page.screenshot(path=str(SHOTS / ("%s-1440-step1.png" % mode)), full_page=False)

    # 프리랜서 예시
    page.click('.ex-chip[data-example="freelance"]')
    page.wait_for_timeout(100)
    check("프리랜서 예시 → 네이비·미니멀 자동 선택",
          page.get_attribute('#palettePick .swatch[data-palette="navy"]', "aria-checked") == "true"
          and page.get_attribute('#moodPick .mood-btn[data-mood="minimal"]', "aria-checked") == "true")
    page.click("#genBtn")
    page.wait_for_selector("#step2:not([hidden])")
    page.wait_for_timeout(350)
    src = srcdoc(page)
    check("프리랜서 생성: 상호명 '스튜디오 모노'", "스튜디오 모노" in src)
    check("프리랜서 생성: 업종 문구·JSON-LD ProfessionalService", "브랜드의 한 줄을 함께 쓰는 파트너" in src and '"@type": "ProfessionalService"' in src)
    check("프리랜서 생성: 기본 테마 네이비·미니멀", "--primary:#1E3A8A" in src and 'class="m-minimal"' in src)

    # STEP2 데스크톱 배치(편집 왼쪽·미리보기 오른쪽)
    eb = page.locator(".editor").bounding_box()
    pb = page.locator(".preview-panel").bounding_box()
    check("데스크톱 워크스페이스 좌우 배치", eb["x"] + eb["width"] <= pb["x"] + 2, (eb, pb))

    # 미리보기 폭 전환(데스크톱→모바일)
    w_d = page.locator(".pv-device").bounding_box()["width"]
    page.click('#viewToggle .seg-btn[data-view="mobile"]')
    page.wait_for_timeout(420)
    w_m = page.locator(".pv-device").bounding_box()["width"]
    check("데스크톱 미리보기 폭: 데스크톱→모바일 축소", w_d > 600 and 380 <= w_m <= 394, (w_d, w_m))
    page.screenshot(path=str(SHOTS / ("%s-1440-step2-mobileview.png" % mode)), full_page=False)
    page.click('#viewToggle .seg-btn[data-view="desktop"]')
    page.wait_for_timeout(360)

    # 편집·테마·섹션 토글
    page.fill("#fName", "모노 스튜디오")
    wait_src(page, "모노 스튜디오")
    page.click('#paletteEdit .swatch[data-palette="plum"]')
    wait_src(page, "#6D28D9")
    page.click('#moodEdit .mood-btn[data-mood="warm"]')
    wait_src(page, 'class="m-warm"')
    page.click('#fontEdit .seg-btn[data-font="round"]')
    wait_src(page, "SF Pro Rounded")
    check("데스크톱 편집 반영(이름·테마·분위기·폰트)",
          "모노 스튜디오" in srcdoc(page) and "--primary:#6D28D9" in srcdoc(page) and 'class="m-warm"' in srcdoc(page) and "SF Pro Rounded" in srcdoc(page))

    page.uncheck('.toggles input[data-sec="services"]')
    page.wait_for_function("() => !/id=\"services\"/.test(document.getElementById('preview').getAttribute('srcdoc') || '')")
    page.uncheck('.toggles input[data-sec="contact"]')
    page.wait_for_function("() => !/id=\"contact\"/.test(document.getElementById('preview').getAttribute('srcdoc') || '')")
    src_off = srcdoc(page)
    check("특징·연락처 섹션 OFF 시 본문에서 제거", 'id="services"' not in src_off and 'id="contact"' not in src_off and 'id="menu"' in src_off)
    page.check('.toggles input[data-sec="services"]')
    page.check('.toggles input[data-sec="contact"]')
    wait_src(page, 'id="contact"')

    # 다운로드 HTML 정밀 검수 + 자체 반응형 검수
    with page.expect_download(timeout=6000) as dl_info:
        page.click("#dlBtn")
    dl_path = OUT / ("download-%s-desktop.html" % mode)
    dl_info.value.save_as(str(dl_path))
    a = audit_html_file(dl_path)
    check("데스크톱 생성HTML: 메타·OG·JSON-LD·섹션·디스클레이머",
          a["doctype"] and a["meta_desc"] and a["og_title"] and a["twitter"] and a["ld_ok"] and all(a["sections"].values()) and a["disclaimer"])
    check("데스크톱 생성HTML: 금지 문구 0·외부 리소스 0",
          a["no_forbidden"] and a["no_ext_script"] and a["no_ext_css"] and a["no_ext_img"] and a["no_css_url_http"] and a["no_import"])
    html = a["html"]
    check("생성HTML: tel/메일/링크 처리", 'href="tel:' in html and "map.kakao.com/link/search/" in html)

    # 생성 HTML 자체를 390·1440 뷰포트에서 열어 넘침·오류 검수
    for vw, vh in ((390, 844), (320, 740), (1440, 900)):
        gctx = browser.new_context(viewport={"width": vw, "height": vh}, is_mobile=(vw < 600))
        gp = gctx.new_page()
        gprobe = Probe(gp, origin)
        gp.set_content(html, wait_until="load")
        gp.wait_for_timeout(200)
        go = overflow(gp)
        check("생성HTML %dpx 넘침 0" % vw, go["overflow"] <= 0 and go["count"] == 0, go)
        gprobe.clean("생성HTML %dpx" % vw)
        # FAQ 아코디언 동작 (details)
        det = gp.locator("#faq details").nth(1)
        if det.count() > 0:
            was = det.evaluate("d => d.open")
            det.locator("summary").click()
            gp.wait_for_timeout(120)
            now = det.evaluate("d => d.open")
            check("생성HTML FAQ 아코디언 열림(%dpx)" % vw, now and not was, (was, now))
        if vw == 390:
            gp.screenshot(path=str(SHOTS / ("generated-390.png")), full_page=True)
        if vw == 1440:
            gp.screenshot(path=str(SHOTS / ("generated-1440.png")), full_page=True)
        gctx.close()

    # 해시 복원 재확인 (데스크톱)
    page.click("#copyLinkBtn")
    page.wait_for_timeout(250)
    share_url = page.evaluate("() => location.href")
    check("데스크톱 공유 링크 해시", "#d=" in share_url)
    dctx = browser.new_context(viewport={"width": 1440, "height": 900})
    dp = dctx.new_page()
    dprobe = Probe(dp, origin)
    dp.goto(share_url, wait_until="load")
    dp.wait_for_timeout(300)
    check("데스크톱 해시 복원: 상호명·테마·분위기",
          dp.input_value("#fName") == "모노 스튜디오"
          and dp.get_attribute('#paletteEdit .swatch[data-palette="plum"]', "aria-checked") == "true"
          and dp.get_attribute('#moodEdit .mood-btn[data-mood="warm"]', "aria-checked") == "true")
    check("데스크톱 해시 복원 미리보기", "모노 스튜디오" in dp.evaluate("() => document.getElementById('preview').getAttribute('srcdoc') || ''"))
    dprobe.clean("데스크톱 해시복원")
    dctx.close()

    # 모달 2종 (배포 가이드·법적 고지) 데스크톱
    page.click("#guideBtn")
    page.wait_for_timeout(150)
    check("데스크톱 배포 가이드 모달 열림", page.locator("#deployModal").evaluate("d => d.open"))
    page.click("#deployModal [data-close]")
    page.wait_for_timeout(120)
    page.click("#backBtn")
    page.wait_for_timeout(200)
    page.click('footer [data-open="legalModal"]')
    page.wait_for_timeout(150)
    check("데스크톱 법적 고지 모달 열림", page.locator("#legalModal").evaluate("d => d.open"))
    page.screenshot(path=str(SHOTS / ("%s-1440-legal-modal.png" % mode)))
    page.click("#legalModal .modal-foot [data-close]")
    page.wait_for_timeout(120)

    # 금지 문구: 앱 화면 전체 텍스트
    body_txt = page.inner_text("body")
    check("앱 화면 금지 문구 0(SITE123·가짜 별점 없음)", not any(tok in body_txt for tok in FORBIDDEN), [t for t in FORBIDDEN if t in body_txt])
    probe.clean("데스크톱")
    ctx.close()


def static_checks(live=False):
    print("\n[Static] 소스·허브·사이트맵·llms.txt")
    idx = (APP_DIR / "index.html").read_text(encoding="utf-8")
    css = (APP_DIR / "styles.css").read_text(encoding="utf-8")
    js = (APP_DIR / "app.js").read_text(encoding="utf-8")
    allsrc = idx + css + js
    check("소스에 SITE123 토큰 0", "SITE123" not in allsrc and "site123" not in allsrc.lower())
    check("소스에 가짜 별점/후기 문구 0", not any(t in allsrc for t in ("5점 만점", "별점 5", "★★★★★", "고객 후기", "만족도 100")))
    check("소스에 광고·제휴 0", not any(t in allsrc.lower() for t in ("adsbygoogle", "googlesyndication", "doubleclick", "coupang", "utm_source=")))
    check("외부 폰트/스크립트/스타일 로드 0", not re.search(r'<script[^>]+src="http', idx) and "@import" not in css and not re.search(r'url\(\s*["\']?https?://', css))
    check("앱 SEO: canonical·OG·JSON-LD(WebApplication+FAQPage)",
          "oneline-web/" in idx and 'property="og:title"' in idx and '"@type": "WebApplication"' in idx and '"@type": "FAQPage"' in idx)
    check("법적 고지 모달 문구 존재", "무료·오픈 이용 안내" in idx and "저작권·개인정보 고지" in idx and "100%" in idx)
    check("성장 5단계 체크리스트 존재", "네이버 서치어드바이저" in idx and "카카오맵" in idx and "당근 비즈프로필" in idx and "QR 스튜디오" in idx)
    check("README 존재", (APP_DIR / "README.md").exists())

    hub_p = REPO / "hub" / "index.html"
    if hub_p.exists() and not live:
        hub = hub_p.read_text(encoding="utf-8")
        check("허브 카드 oneline-web 추가", 'data-slug="oneline-web"' in hub and 'href="../oneline-web/"' in hub)
        check("허브 총 개수 73 반영", "무료 웹앱 73종" in hub and "무료 도구 73" in hub and "73 APPS" in hub and "무료 웹앱 72종" not in hub)
        check("허브 유틸리티 칩 10", 'data-cat="util" data-name="유틸리티" aria-pressed="false">유틸리티 <span class="n">10</span>' in hub)
        check("허브 ItemList 73개", '"numberOfItems": 73' in hub and '"position": 73' in hub)
    sm = (REPO / "sitemap.xml").read_text(encoding="utf-8")
    check("sitemap에 oneline-web URL", "korean-name-hangul-studio/oneline-web/</loc>" in sm)
    llms = (REPO / "llms.txt").read_text(encoding="utf-8")
    check("llms.txt에 한줄웹 항목", "oneline-web/" in llms and "한줄웹" in llms)

    if live:
        check("라이브 URL HTTP 200", urllib.request.urlopen(LIVE, timeout=30).status == 200)


def live_round(browser, which):
    origin = "https://hyunseok1220.github.io"
    if which == 1:
        mobile_round(origin + "/korean-name-hangul-studio", browser, "라이브-모바일", 390, 844, "cafe", "모닝빈")
    else:
        desktop_round(origin + "/korean-name-hangul-studio", browser, "라이브-데스크톱", False, live=True)
        # 라이브 허브 카드·개수 확인
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        p = ctx.new_page()
        pr = Probe(p, origin)
        p.goto(origin + "/korean-name-hangul-studio/hub/", wait_until="load")
        p.wait_for_timeout(400)
        check("라이브 허브: oneline-web 카드", p.locator('article[data-slug="oneline-web"]').count() == 1)
        check("라이브 허브: 전체 73개 표시", "73" in p.inner_text('.chip[data-cat="all"] .n'), p.inner_text('.chip[data-cat="all"] .n'))
        check("라이브 허브: util 칩 10", p.inner_text('.chip[data-cat="util"] .n').strip() == "10", p.inner_text('.chip[data-cat="util"] .n'))
        # 카드 링크로 실제 이동
        p.click('article[data-slug="oneline-web"] a.stretch')
        p.wait_for_load_state("load")
        p.wait_for_timeout(300)
        check("라이브 허브 카드 → 한줄웹 이동", "oneline-web" in p.url and "한줄웹" in p.title(), p.url)
        o = overflow(p)
        check("라이브 한줄웹 1440 넘침 0", o["overflow"] <= 0 and o["count"] == 0, o)
        p.set_viewport_size({"width": 390, "height": 844})
        p.wait_for_timeout(250)
        o2 = overflow(p)
        check("라이브 한줄웹 390 넘침 0", o2["overflow"] <= 0 and o2["count"] == 0, o2)
        pr.clean("라이브 허브")
        ctx.close()


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "local"
    which = sys.argv[2] if len(sys.argv) > 2 else "all"
    httpd = None
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--no-sandbox"])
        if mode == "local":
            httpd, origin = start_server()
            static_checks(live=False)
            if which in ("1", "all"):
                mobile_round(origin, browser, "모바일", 390, 844, "cafe", "모닝빈")
                mobile_round_320(origin, browser)
            if which in ("2", "all"):
                desktop_round(origin, browser, "로컬")
        elif mode == "live":
            static_checks(live=True)
            if which in ("1", "all"):
                live_round(browser, 1)
            if which in ("2", "all"):
                live_round(browser, 2)
        browser.close()
    if httpd:
        httpd.shutdown()

    passed = sum(1 for r in RESULTS if r["ok"])
    total = len(RESULTS)
    out = OUT / ("results-%s-round%s.json" % (mode, which))
    out.write_text(json.dumps({"mode": mode, "round": which, "passed": passed, "total": total, "results": RESULTS}, ensure_ascii=False, indent=1), encoding="utf-8")
    print("\nRESULT %s round %s: %d / %d PASS" % (mode, which, passed, total))
    if passed != total:
        print("FAILED:")
        for r in RESULTS:
            if not r["ok"]:
                print("  -", r["name"], "::", r["detail"][:300])
        sys.exit(1)


if __name__ == "__main__":
    main()
