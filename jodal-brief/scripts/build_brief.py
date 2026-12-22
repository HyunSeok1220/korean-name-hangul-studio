#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""조달 브리프 — notices.json → index.html 브리프 생성기 (프로토타입)

- 금액·마감일·기관명은 입력 JSON의 원문 필드 값을 그대로 표시합니다(요약·추정 금지).
- '왜 볼 만한가' 한 줄은 규칙 템플릿으로만 만듭니다(면책 전 LLM 호출 없음).
- 사용 예:
    python3 collector.py --sample --output data/notices.json
    python3 build_brief.py data/notices.json index.html
    DATA_GO_KR_API_KEY=... python3 collector.py --live --output data/notices.json
    python3 build_brief.py data/notices.json index.html
"""
from __future__ import annotations

import argparse
import html
import json
import pathlib
from datetime import datetime, timedelta, timezone

KST = timezone(timedelta(hours=9))
WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"]

KEYWORD_SETS = {
    "시설관리": ["시설관리", "유지관리", "청사관리", "소방", "냉난방", "승강기"],
    "조경·녹지": ["조경", "녹지", "수목", "잔디", "공원", "환경정비"],
    "소프트웨어·IT": ["정보시스템", "소프트웨어", "클라우드", "데이터", "인공지능", "AI"],
    "교육·체험": ["교육", "연수", "강좌", "체험", "학습", "교재"],
    "인쇄·홍보물": ["인쇄", "간행물", "홍보물", "현수막", "배너", "제작"],
}


def esc(s) -> str:
    return html.escape(str(s or ""))


def won(n) -> str:
    if n is None:
        return "-"
    return "{:,}원".format(int(n))


def won_short(n) -> str:
    """합계 표시용 짧은 금액 (1조/억/만)."""
    if not n:
        return "0원"
    n = int(n)
    if n >= 1_0000_0000_0000:
        return "%.1f조 원" % (n / 1_0000_0000_0000)
    if n >= 1_0000_0000:
        return "%.1f억 원" % (n / 1_0000_0000)
    if n >= 1_0000:
        return "%s만 원" % "{:,}".format(int(n / 1_0000))
    return "{:,}원".format(n)


def parse_dt(s):
    if not s:
        return None
    try:
        return datetime.fromisoformat(s)
    except ValueError:
        return None


def fmt_close(dt) -> str:
    if not dt:
        return "-"
    return "%d월 %d일 (%s) %02d:%02d" % (dt.month, dt.day, WEEKDAYS[dt.weekday()], dt.hour, dt.minute)


def dday(close_dt, now) -> tuple[str, str]:
    if not close_dt:
        return ("-", "")
    days = (close_dt.date() - now.date()).days
    if days < 0:
        return ("마감", "closed")
    if days == 0:
        return ("D-DAY", "hot")
    if days <= 2:
        return ("D-%d" % days, "hot")
    if days <= 5:
        return ("D-%d" % days, "soon")
    return ("D-%d" % days, "")


def why_line(rec, close_dt, now) -> str:
    """규칙 기반 '왜 볼 만한가' 한 줄 — 숫자는 원문 필드만 사용."""
    parts = []
    if close_dt:
        d = (close_dt.date() - now.date()).days
        if d <= 2:
            parts.append("마감이 %d일 남아 지금 바로 서류를 준비해야 합니다." % max(d, 0))
        elif d <= 7:
            parts.append("이번 주 안에 마감합니다.")
    if rec.get("budget"):
        parts.append("예상금액 %s 규모입니다." % won(rec["budget"]))
    if rec.get("matchedKeywords"):
        parts.append("내 키워드(%s)와 겹칩니다." % ", ".join(rec["matchedKeywords"][:3]))
    return " ".join(parts) or "원문 공고를 확인해 보세요."


def build(data: dict, out_path: pathlib.Path) -> None:
    notices = data.get("notices", [])
    is_sample = bool(data.get("isSample"))
    gen = parse_dt(data.get("generatedAt")) or datetime.now(KST)
    if gen.tzinfo is None:
        gen = gen.replace(tzinfo=KST)
    now = gen.astimezone(KST)

    for n in notices:
        n["_close"] = parse_dt(n.get("closeAt"))
    notices_sorted = sorted(notices, key=lambda r: (r.get("closeAt") or "9999", -(r.get("budget") or 0)))
    top = notices_sorted[:3]

    total_budget = sum(n.get("budget") or 0 for n in notices)
    hot_count = sum(1 for n in notices if n["_close"] is not None and 0 <= (n["_close"].date() - now.date()).days <= 3)
    stats = data.get("stats") or {}
    fetched_n = stats.get("fetched", len(notices))
    matched_n = stats.get("matched", len(notices))
    live_n = stats.get("live", len(notices))
    active_sets = set()
    for n in notices:
        for set_name, words in KEYWORD_SETS.items():
            if any(w in (n.get("title") or "") for w in words):
                active_sets.add(set_name)

    def top_card(n):
        dd_text, dd_cls = dday(n["_close"], now)
        kws = "".join('<span class="kw">%s</span>' % esc(k) for k in (n.get("matchedKeywords") or [])[:3])
        href = esc(n.get("url") or "#")
        return (
            '<article class="top-card">'
            '<div class="tc-head"><span class="tc-cat">%s</span><span class="dday %s">%s</span></div>'
            '<h3 class="tc-title">%s</h3>'
            '<div class="tc-meta">'
            '<div class="tc-row"><span>기관</span><b>%s</b></div>'
            '<div class="tc-row"><span>예상금액</span><b class="num">%s</b></div>'
            '<div class="tc-row"><span>마감</span><b>%s</b></div>'
            '</div>'
            '<p class="tc-why">%s</p>'
            '<div class="tc-kws">%s</div>'
            '<a class="tc-link" href="%s" target="_blank" rel="noopener">원문 공고 보기 →</a>'
            '</article>'
        ) % (
            esc(n.get("category")), dd_cls, esc(dd_text), esc(n.get("title")),
            esc(n.get("agency")), esc(n.get("budgetText") or won(n.get("budget"))), esc(fmt_close(n["_close"])),
            esc(why_line(n, n["_close"], now)), kws, href,
        )

    def list_row(n):
        dd_text, dd_cls = dday(n["_close"], now)
        kws = " ".join(esc(k) for k in (n.get("matchedKeywords") or [])[:4])
        kind = (n.get("kind") or "").strip()
        kind_badge = '' if kind in ("", "등록공고") else '<span class="kind">%s</span> ' % esc(kind)
        return (
            '<div class="row" data-title="%s" data-kws="%s" data-sub="%s">'
            '<div class="r-dday %s">%s<small>%s</small></div>'
            '<div class="r-main"><div class="r-title">%s%s</div>'
            '<div class="r-sub">%s · %s · <span class="num">%s</span></div>'
            '<div class="r-kw">%s</div></div>'
            '<a class="r-link" href="%s" target="_blank" rel="noopener" aria-label="원문 공고 보기">원문 →</a>'
            '</div>'
        ) % (
            esc(n.get("title")), esc(" ".join(n.get("matchedKeywords") or [])),
            esc(n.get("agency")),
            dd_cls, esc(dd_text), esc(fmt_close(n["_close"]).split(" ")[0] if n["_close"] else ""),
            kind_badge, esc(n.get("title")), esc(n.get("category")), esc(n.get("agency")),
            esc(n.get("budgetText") or won(n.get("budget"))), kws, esc(n.get("url") or "#"),
        )

    tabs = ['<button type="button" class="tab on" data-set="*">전체 <small>%d</small></button>' % len(notices)]
    for set_name, words in KEYWORD_SETS.items():
        cnt = sum(1 for n in notices if any(w in (n.get("title") or "") for w in words))
        tabs.append('<button type="button" class="tab" data-set="%s" data-words="%s">%s <small>%d</small></button>' % (
            esc(set_name), esc(",".join(words)), esc(set_name), cnt))

    banner = (
        '<div class="notice"><b>샘플 데이터(가상 공고) 데모입니다.</b> 아래 공고는 브리프 UI 확인용으로 만든 예시이며 실제 입찰공고가 아닙니다. '
        '실제 공고는 공공데이터포털 <b>조달청 나라장터 입찰공고정보서비스</b> 무료 API 키를 발급받은 뒤 수집합니다. '
        '<small>금액·마감일·기관명은 원문 필드 값을 그대로 표시합니다. 원문 우선.</small></div>'
    ) if is_sample else (
        '<div class="notice"><b>오늘의 무료 조달 브리프</b> — 공공데이터포털 조달청 나라장터 입찰공고정보서비스에서 '
        '최근 %s일간 등록된 공고 %s건 중 업종 키워드에 맞는 %s건을 추렸습니다(취소·마감 공고 제외). '
        '금액·마감일·기관명·공고번호는 원문 필드 값 그대로입니다.'
        '<small>공고는 수정·취소될 수 있으니 입찰 전 원문 공고를 꼭 확인하세요. 원문 우선.</small></div>'
        % (esc((data.get("period") or {}).get("days", 1)), "{:,}".format(fetched_n), "{:,}".format(matched_n))
    )

    page = f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#FAF7F0">
<meta name="color-scheme" content="light">
<title>조달 브리프 — 오늘 내 업종 공고 3분 컷</title>
<style>
@font-face{{font-family:"Pretendard";src:url("https://hyunseok1220.github.io/korean-name-hangul-studio/one-page-summary/assets/fonts/Pretendard-Regular.woff2") format("woff2");font-weight:400;font-display:swap}}
@font-face{{font-family:"Pretendard";src:url("https://hyunseok1220.github.io/korean-name-hangul-studio/one-page-summary/assets/fonts/Pretendard-SemiBold.woff2") format("woff2");font-weight:600;font-display:swap}}
@font-face{{font-family:"Noto Serif KR";src:url("https://hyunseok1220.github.io/korean-name-hangul-studio/one-page-summary/assets/fonts/NotoSerif-900.woff2") format("woff2");font-weight:900;font-display:swap}}
@font-face{{font-family:"Noto Serif KR";src:url("https://hyunseok1220.github.io/korean-name-hangul-studio/one-page-summary/assets/fonts/NotoSerif-700.woff2") format("woff2");font-weight:700;font-display:swap}}
:root{{--paper:#FAF7F0;--panel:#F3EDE1;--card:#FFFDF8;--ink:#1B3A31;--text:#2A2925;--muted:#736B5E;--accent:#B4552E;--line:#DCD3C1;--line2:#ECE5D7;--serif:"Noto Serif KR",Georgia,serif;--sans:"Pretendard",-apple-system,"Apple SD Gothic Neo","Noto Sans KR",sans-serif}}
*{{box-sizing:border-box;-webkit-tap-highlight-color:transparent}}
html,body{{margin:0;padding:0}} html{{scroll-behavior:smooth}}
body{{background:var(--paper);color:var(--text);font-family:var(--sans);font-size:16px;line-height:1.55;-webkit-font-smoothing:antialiased;overflow-x:hidden;padding-bottom:40px}}
body::before{{content:"";position:fixed;inset:0;pointer-events:none;z-index:0;opacity:.55;background-image:radial-gradient(rgba(27,58,49,.045) 1px,transparent 1px);background-size:22px 22px}}
.shell{{position:relative;z-index:1;max-width:860px;margin:0 auto;padding:0 20px}}
.mast{{padding:26px 0 8px}} .rule{{height:1px;background:var(--line);margin-bottom:16px}}
.eyebrow{{font-size:11.5px;font-weight:600;letter-spacing:.22em;text-transform:uppercase;color:var(--accent);display:flex;align-items:center;gap:10px}}
.eyebrow::before{{content:"";width:26px;height:1px;background:var(--accent)}}
.mast-top{{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap}}
.mast-right{{font-size:11px;letter-spacing:.08em;color:var(--muted)}}
h1{{font-family:var(--serif);font-weight:900;color:var(--ink);font-size:clamp(34px,9vw,58px);line-height:1.1;letter-spacing:-.02em;margin:16px 0 0;word-break:keep-all}}
h1 em{{font-style:normal;color:var(--accent)}}
.lede{{color:var(--muted);font-size:14.5px;line-height:1.7;margin-top:14px;max-width:36em;word-break:keep-all}}
.stats{{display:grid;grid-template-columns:1fr 1fr;gap:14px 18px;margin-top:20px;padding:14px 0;border-top:1px solid var(--line2);border-bottom:1px solid var(--line2)}}
.stat strong{{display:block;font-family:var(--serif);font-weight:900;font-size:23px;color:var(--ink);line-height:1.2}}
.stat span{{font-size:11px;letter-spacing:.05em;color:var(--muted)}}
.notice{{margin-top:18px;padding:14px 16px 14px 18px;border:1px solid var(--line);border-left:3px solid var(--accent);border-radius:14px;background:var(--card);font-size:13px;line-height:1.65}}
.notice b{{color:var(--ink)}} .notice small{{display:block;color:var(--muted);font-size:12px;margin-top:4px}}
.sec{{margin-top:34px}}
.sec-head{{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding-bottom:10px;border-bottom:1px solid var(--line);flex-wrap:wrap}}
.sec-head h2{{font-family:var(--serif);font-weight:900;font-size:clamp(22px,5.6vw,28px);color:var(--ink);margin:0;letter-spacing:-.01em}}
.sec-meta{{font-size:11px;letter-spacing:.14em;color:var(--muted);text-transform:uppercase}} .sec-meta b{{color:var(--accent)}}
.top-grid{{display:grid;grid-template-columns:1fr;gap:14px;margin-top:16px}}
.top-card{{position:relative;background:var(--card);border:1px solid var(--line2);border-radius:18px;padding:20px 18px 16px 20px;overflow:hidden}}
.top-card::before{{content:"";position:absolute;left:0;top:0;width:3px;height:100%;background:var(--accent)}}
.tc-head{{display:flex;justify-content:space-between;align-items:center;gap:8px}}
.tc-cat{{font-size:11px;font-weight:600;letter-spacing:.08em;color:var(--muted);border:1px solid var(--line);border-radius:999px;padding:4px 10px}}
.dday{{font-family:var(--serif);font-weight:900;font-size:14px;color:var(--muted);display:inline-flex;flex-direction:column;align-items:center;line-height:1.15}}
.dday small{{font-family:var(--sans);font-weight:500;font-size:10px;color:var(--muted);margin-top:2px}}
.dday.hot{{color:var(--accent)}} .dday.soon{{color:var(--ink)}}
.tc-title{{font-family:var(--serif);font-weight:700;font-size:19px;line-height:1.4;color:var(--ink);margin:10px 0 0;word-break:keep-all}}
.tc-meta{{margin-top:10px}}
.tc-row{{display:flex;gap:10px;padding:7px 0;border-top:1px solid var(--line2);font-size:13px;align-items:baseline}}
.tc-row span{{flex:0 0 64px;color:var(--muted);font-size:11.5px;font-weight:600}}
.tc-row b{{color:var(--text);font-weight:600;word-break:keep-all}} .num{{font-variant-numeric:tabular-nums}}
.tc-why{{margin:10px 0 0;font-size:12.5px;color:var(--muted);line-height:1.6;word-break:keep-all}}
.tc-kws{{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}}
.kw{{font-size:10.5px;font-weight:600;color:var(--ink);background:var(--panel);border-radius:999px;padding:4px 8px}}
.tc-link{{display:flex;align-items:center;justify-content:center;min-height:48px;margin-top:12px;border-radius:12px;background:var(--ink);color:var(--paper);font-size:14px;font-weight:600;text-decoration:none}}
.tabs{{display:flex;gap:8px;overflow-x:auto;padding:12px 0 4px;scrollbar-width:none}}
.tabs::-webkit-scrollbar{{display:none}}
.tab{{flex:0 0 auto;min-height:44px;padding:0 14px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--text);font-size:13px;font-weight:600;white-space:nowrap}}
.tab small{{font-size:11px;color:var(--muted);font-weight:500}}
.tab.on{{background:var(--ink);border-color:var(--ink);color:var(--paper)}} .tab.on small{{color:rgba(250,247,240,.7)}}
.list{{margin-top:8px;border-top:1px solid var(--line2)}}
.row{{display:grid;grid-template-columns:52px 1fr;gap:10px 12px;padding:14px 0;border-bottom:1px solid var(--line2);align-items:start}}
.row.hide{{display:none}}
.r-dday{{font-family:var(--serif);font-weight:900;font-size:14px;color:var(--muted);text-align:center;padding-top:2px}}
.r-dday small{{display:block;font-family:var(--sans);font-weight:500;font-size:9.5px;margin-top:2px;color:var(--muted)}}
.r-dday.hot{{color:var(--accent)}} .r-dday.soon{{color:var(--ink)}}
.r-title{{font-family:var(--serif);font-weight:700;font-size:16px;line-height:1.4;color:var(--ink);word-break:keep-all}}
.kind{{font-family:var(--sans);font-size:10.5px;font-weight:600;color:var(--accent);border:1px solid var(--accent);border-radius:6px;padding:1px 5px;margin-right:2px;vertical-align:2px;white-space:nowrap}}
.search{{display:flex;gap:8px;margin-top:12px}}
.search input{{flex:1;min-width:0;min-height:44px;padding:0 14px;border:1px solid var(--line);border-radius:12px;background:var(--card);color:var(--text);font-family:var(--sans);font-size:14px}}
.search input::placeholder{{color:var(--muted)}}
.search button{{flex:0 0 auto;white-space:nowrap;min-height:44px;padding:0 14px;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--ink);font-weight:600;font-size:13px}}
.more{{display:flex;justify-content:center;margin-top:12px}}
.more button{{min-height:44px;padding:0 18px;border:1px solid var(--line);border-radius:999px;background:var(--card);color:var(--ink);font-weight:600;font-size:13px}}
.r-sub{{font-size:12px;color:var(--muted);margin-top:3px;line-height:1.5}} .r-kw{{font-size:11.5px;color:var(--muted);margin-top:3px;word-break:break-all}}
.r-link{{grid-column:1 / -1;min-height:44px;display:inline-flex;align-items:center;justify-content:center;border:1px solid var(--line);border-radius:11px;background:var(--paper);color:var(--ink);font-size:13px;font-weight:600;text-decoration:none}}
.empty{{padding:20px 0;color:var(--muted);font-size:13.5px}}
.foot{{margin-top:44px;padding:20px 0 10px;border-top:1px solid var(--line);color:var(--muted);font-size:12px;line-height:1.7}}
.foot b{{color:var(--ink)}}
.foot ul{{margin:8px 0 0;padding-left:18px}}
@media(min-width:760px){{
  .stats{{display:flex;gap:30px;flex-wrap:wrap}}
  .top-grid{{grid-template-columns:repeat(3,1fr)}}
  .row{{grid-template-columns:64px 1fr auto}}
  .r-link{{grid-column:auto;min-height:44px;padding:0 14px;align-self:center}}
}}
</style>
</head>
<body>
<main class="shell">
  <header class="mast">
    <div class="rule"></div>
    <div class="mast-top">
      <div class="eyebrow">JODAL BRIEF · DAILY PROCUREMENT DIGEST</div>
      <div class="mast-right">{now.strftime('%Y. %m. %d')} 발행</div>
    </div>
    <h1>오늘, 내 업종에서<br><em>나온 공고 3분 컷.</em></h1>
    <p class="lede">조달청 나라장터 공개 데이터에서 새 입찰공고를 모아 <b>마감·예상금액·기관·원문 링크</b>만 골라 정리했습니다. 금액과 날짜는 원문 필드 그대로입니다.</p>
    <div class="stats">
      <div class="stat"><strong>{fetched_n:,}건</strong><span>오늘 수집 공고</span></div>
      <div class="stat"><strong>{hot_count}건</strong><span>3일 내 마감</span></div>
      <div class="stat"><strong>{won_short(total_budget)}</strong><span>매칭 예상금액 합계</span></div>
      <div class="stat"><strong>{matched_n:,}건</strong><span>내 업종 매칭 ({len(active_sets)}개 세트)</span></div>
    </div>
    {banner}
  </header>

  <section class="sec">
    <div class="sec-head"><h2>오늘의 3건</h2><div class="sec-meta"><b>TOP 3</b> · 마감 임박순</div></div>
    <div class="top-grid">
      {''.join(top_card(n) for n in top) or '<p class="empty">오늘 수집된 공고가 없습니다.</p>'}
    </div>
  </section>

  <section class="sec">
    <div class="sec-head"><h2>전체 공고</h2><div class="sec-meta"><b>{len(notices):,}건</b> · 마감순</div></div>
    <div class="tabs" id="tabs" role="group" aria-label="업종 키워드 필터">{''.join(tabs)}</div>
    <div class="search" role="search"><input id="q" type="search" placeholder="공고명·기관명 검색 (예: 청소, 소방, 도서관)" aria-label="공고 검색"><button type="button" id="qclear">초기화</button></div>
    <div class="list" id="list">
      {''.join(list_row(n) for n in notices_sorted) or '<p class="empty">표시할 공고가 없습니다.</p>'}
    </div>
    <div class="more"><button type="button" id="more">공고 더 보기</button></div>
  </section>

  <footer class="foot">
    <p><b>조달 브리프</b> · 무료 공개 버전 · 결제·광고·제휴·로그인 없음.</p>
    <ul>
      <li>금액·마감일·기관명·공고번호는 나라장터 원문 필드 값을 그대로 표시하며, 요약·추정하지 않습니다. 입찰 전 원문 공고를 꼭 확인하세요.</li>
      <li>원천: 공공데이터포털 <b>조달청_나라장터 입찰공고정보서비스</b>(무료, 이용허락 제한 없음). 취소·마감 지난 공고는 뺐습니다.</li>
      <li>이 페이지는 공고 안내용 무료 정보이며, 입찰 참여·자격 판단은 원문 공고와 나라장터를 기준으로 하세요.</li>
    </ul>
  </footer>
</main>
<script>
(function(){{
  var tabs = Array.prototype.slice.call(document.querySelectorAll('#tabs .tab'));
  var rows = Array.prototype.slice.call(document.querySelectorAll('#list .row'));
  var q = document.getElementById('q');
  var more = document.getElementById('more');
  var PAGE = 40;
  var shownMax = PAGE;
  var curTab = tabs[0];
  function matched(r, tab){{
    if (!r.hasAttribute('data-visible')) r.setAttribute('data-visible', '1');
    var tabWords = (tab.getAttribute('data-words') || '').split(',').filter(Boolean);
    var okTab = tabWords.length === 0 || tabWords.some(function(w){{ return (r.getAttribute('data-title') || '').indexOf(w) >= 0; }});
    var term = (q.value || '').trim().toLowerCase();
    var hay = ((r.getAttribute('data-title') || '') + ' ' + (r.getAttribute('data-sub') || '')).toLowerCase();
    var okQ = !term || hay.indexOf(term) >= 0;
    return okTab && okQ;
  }}
  function render(){{
    var shown = 0;
    rows.forEach(function(r){{
      if (!matched(r, curTab)) {{ r.classList.add('hide'); return; }}
      shown++;
      r.classList.toggle('hide', shown > shownMax);
    }});
    var total = rows.filter(function(r){{ return matched(r, curTab); }}).length;
    more.style.display = total > shownMax ? '' : 'none';
  }}
  tabs.forEach(function(t){{ t.addEventListener('click', function(){{
    tabs.forEach(function(x){{ x.classList.toggle('on', x === t); }});
    curTab = t; shownMax = PAGE; render();
  }}); }});
  q.addEventListener('input', function(){{ shownMax = PAGE; render(); }});
  document.getElementById('qclear').addEventListener('click', function(){{ q.value = ''; shownMax = PAGE; render(); }});
  more.addEventListener('click', function(){{ shownMax += PAGE; render(); }});
  render();
}})();
</script>
</body>
</html>
"""
    out_path.write_text(page, encoding="utf-8")
    print("[done] %s (%d notices, sample=%s)" % (out_path, len(notices), is_sample))


def main():
    ap = argparse.ArgumentParser(description="조달 브리프 HTML 생성기 (프로토타입)")
    ap.add_argument("input", help="notices.json 경로")
    ap.add_argument("output", help="출력 HTML 경로")
    args = ap.parse_args()
    data = json.loads(pathlib.Path(args.input).read_text(encoding="utf-8"))
    build(data, pathlib.Path(args.output))


if __name__ == "__main__":
    main()
