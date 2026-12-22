/* 수급레이더 v1 — 공개 시장 수급 데이터 사실 정리 도구
 * 종목 추천·매수/매도 지시·투자자문 문구를 생성하지 않습니다. */
(function () {
  "use strict";

  var DATA_URL = "data/latest.json";
  var PAGE_URL = location.href.split("#")[0];
  var WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
  var MARKET_NAME = { KOSPI: "코스피", KOSDAQ: "코스닥" };
  var WHO_NAME = { FOREIGN: "외국인", INSTITUTION: "기관", BOTH: "외국인+기관" };
  var SORT_NAME = { amount: "순매수 금액", streak: "연속 일수", volume: "거래량 배수" };
  var MARKET_FILTERS = [["ALL", "전체"], ["KOSPI", "코스피"], ["KOSDAQ", "코스닥"]];
  var WHO_FILTERS = [["FOREIGN", "외국인"], ["INSTITUTION", "기관"], ["BOTH", "양매수"]];
  var SORT_FILTERS = [["amount", "금액"], ["streak", "연속일"], ["volume", "거래량"]];
  var BRIEF_TABS = [
    { key: "KOSPI:FOREIGN", market: "KOSPI", who: "FOREIGN", label: "코스피 외국인" },
    { key: "KOSPI:INSTITUTION", market: "KOSPI", who: "INSTITUTION", label: "코스피 기관" },
    { key: "KOSDAQ:FOREIGN", market: "KOSDAQ", who: "FOREIGN", label: "코스닥 외국인" },
    { key: "KOSDAQ:INSTITUTION", market: "KOSDAQ", who: "INSTITUTION", label: "코스닥 기관" }
  ];

  var state = {
    data: null,
    stockByCode: {},
    view: "brief",
    radar: { market: "ALL", who: "FOREIGN", sort: "amount", q: "", limit: 24 },
    radarSorted: [],
    briefTop: "KOSPI:FOREIGN",
    screen: null,
    openSheet: null,
    lastFocus: null
  };

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ───────── 숫자·문장 포맷 ───────── */
  function fmtNum(v, digits) {
    if (v == null || isNaN(v)) return "—";
    var d = digits || 0;
    return Number(v).toLocaleString("ko-KR", { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function signClass(v) {
    if (v == null || isNaN(v) || v === 0) return "flat";
    return v > 0 ? "pos" : "neg";
  }
  function fmtEok(v, opts) {
    opts = opts || {};
    if (v == null || isNaN(v)) return "—";
    var sign = v > 0 ? "+" : (v < 0 ? "-" : "");
    var abs = Math.abs(v);
    var body;
    if (abs >= 10000) {
      var jo = Math.floor(abs / 10000);
      var eok = Math.round(abs - jo * 10000);
      body = jo + "조 " + fmtNum(eok) + "억";
    } else {
      body = fmtNum(Math.round(abs)) + "억";
    }
    return (opts.approx ? "≈ " : "") + sign + body;
  }
  function fmtEokSigned(v) {
    if (v == null || isNaN(v)) return "—";
    var sign = v > 0 ? "+" : (v < 0 ? "-" : "");
    return sign + fmtNum(Math.abs(Math.round(v))) + "억";
  }
  function fmtEokAbs(v) {
    if (v == null || isNaN(v)) return "—";
    var abs = Math.abs(v);
    if (abs >= 10000) {
      var jo = Math.floor(abs / 10000);
      return jo + "조 " + fmtNum(Math.round(abs - jo * 10000)) + "억";
    }
    return fmtNum(Math.round(abs)) + "억";
  }
  function fmtPrice(v) {
    if (v == null || isNaN(v)) return "—";
    return fmtNum(Math.round(v)) + "원";
  }
  function fmtPct(v, digits) {
    if (v == null || isNaN(v)) return "—";
    var sign = v > 0 ? "+" : (v < 0 ? "-" : "");
    return sign + Math.abs(v).toFixed(digits == null ? 2 : digits) + "%";
  }
  function fmtCap(v) {
    if (v == null || isNaN(v)) return "—";
    if (v >= 10000) return (v / 10000).toFixed(1) + "조";
    return fmtNum(Math.round(v)) + "억";
  }
  function fmtShares(v) {
    if (v == null || isNaN(v)) return "—";
    var sign = v > 0 ? "+" : (v < 0 ? "-" : "");
    return sign + fmtNum(Math.abs(Math.round(v)));
  }
  function dateLabel(iso) {
    if (!iso) return "";
    var p = iso.split("-");
    if (p.length !== 3) return iso;
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    return (+p[1]) + "." + (+p[2]) + " (" + WEEKDAYS[d.getUTCDay()] + ")";
  }
  function generatedLabel(iso) {
    if (!iso) return "";
    return iso.slice(0, 16).replace("T", " ");
  }
  function marketName(m) { return MARKET_NAME[m] || m; }
  function isNum(v) { return v != null && !isNaN(v); }

  /* ───────── 수급 값 계산 ───────── */
  function netOf(stock, who) {
    // who: FOREIGN | INSTITUTION
    if (who === "FOREIGN") {
      if (stock.foreignNet != null) return { value: stock.foreignNet, approx: false, ranked: stock.foreignRank != null };
      return { value: stock.foreignAmtEst, approx: true, ranked: false };
    }
    if (stock.institutionNet != null) return { value: stock.institutionNet, approx: false, ranked: stock.institutionRank != null };
    return { value: stock.institutionAmtEst, approx: true, ranked: false };
  }
  function combinedNet(stock) {
    var f = netOf(stock, "FOREIGN"), i = netOf(stock, "INSTITUTION");
    return { value: f.value + i.value, approx: f.approx || i.approx, ranked: false };
  }
  function amountOf(stock, who) {
    if (who === "BOTH") return combinedNet(stock).value;
    return netOf(stock, who).value;
  }
  function streakOf(stock, who) {
    if (who === "BOTH") return stock.bothStreak || 0;
    return (who === "FOREIGN" ? stock.foreignStreak : stock.institutionStreak) || 0;
  }
  function labelFor(who) {
    if (who === "BOTH") return "외국인+기관 합산 순매수";
    return WHO_NAME[who] + " 순매수";
  }
  function topByExact(market, who, n) {
    var netKey = who === "FOREIGN" ? "foreignNet" : "institutionNet";
    var rankKey = who === "FOREIGN" ? "foreignRank" : "institutionRank";
    return state.data.stocks
      .filter(function (s) { return s.market === market && s[netKey] != null && s[rankKey] != null; })
      .sort(function (a, b) { return b[netKey] - a[netKey]; })
      .slice(0, n);
  }

  /* ───────── 헤더·푸터 ───────── */
  function renderMeta() {
    var meta = state.data.meta;
    $("#baseDatePill").textContent = meta.baseDateLabel + " 장 마감";
    $("#updatedAt").textContent = "데이터 갱신 " + generatedLabel(meta.generatedAt) + " KST";
    $("#footDisclaimer").textContent = meta.disclaimer;

    var html = "";
    html += "<h3>데이터 출처</h3><ul>";
    (meta.sources || []).forEach(function (s) {
      html += "<li><b>" + esc(s.name) + "</b> — " + esc(s.usedFor) + "</li>";
    });
    html += "</ul><h3>산정 방법</h3><ul>";
    (meta.methodology || []).forEach(function (m) { html += "<li>" + esc(m) + "</li>"; });
    html += "</ul>";
    $("#methodRoot").innerHTML = html;
  }

  /* ───────── 인포그래픽 자체 제작 SVG 일러스트 (외부 이미지 0) ───────── */
  var HERO_ART = '<svg viewBox="0 0 260 220" aria-hidden="true" focusable="false">' +
    '<defs>' +
    '<radialGradient id="bGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#F2C94C" stop-opacity=".4"/><stop offset="100%" stop-color="#F2C94C" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="bSweep" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F2C94C" stop-opacity=".92"/><stop offset="100%" stop-color="#F2C94C" stop-opacity=".05"/></linearGradient>' +
    '</defs>' +
    '<circle cx="152" cy="102" r="100" fill="url(#bGlow)"/>' +
    '<circle cx="152" cy="102" r="82" fill="#0A4A50" fill-opacity=".5" stroke="#8ED6D9" stroke-opacity=".5" stroke-width="2.2"/>' +
    '<circle cx="152" cy="102" r="59" fill="none" stroke="#8ED6D9" stroke-opacity=".45" stroke-width="1.6" stroke-dasharray="2 6"/>' +
    '<circle cx="152" cy="102" r="37" fill="none" stroke="#8ED6D9" stroke-opacity=".45" stroke-width="1.6"/>' +
    '<circle cx="152" cy="102" r="15" fill="none" stroke="#8ED6D9" stroke-opacity=".5" stroke-width="1.6"/>' +
    '<path d="M152 20v164M70 102h164" stroke="#8ED6D9" stroke-opacity=".28" stroke-width="1.3"/>' +
    '<path d="M152 102 L152 20 A82 82 0 0 1 224 62 Z" fill="url(#bSweep)"/>' +
    '<path d="M152 102 L209 45" stroke="#F2C94C" stroke-width="4.4" stroke-linecap="round"/>' +
    '<circle cx="200" cy="64" r="15" fill="#F2C94C" fill-opacity=".2"/><circle cx="200" cy="64" r="6.4" fill="#F2C94C"/>' +
    '<circle cx="100" cy="124" r="10" fill="#ffffff" fill-opacity=".16"/><circle cx="100" cy="124" r="4" fill="#EAF9F8"/>' +
    '<circle cx="178" cy="154" r="12" fill="#F2C94C" fill-opacity=".18"/><circle cx="178" cy="154" r="4.8" fill="#F2C94C"/>' +
    '<circle cx="152" cy="102" r="8.4" fill="#F2C94C"/><circle cx="152" cy="102" r="3.6" fill="#0A4A50"/>' +
    '<g transform="rotate(-6 46 176)">' +
    '<rect x="4" y="146" width="88" height="64" rx="12" fill="#F5F6F3"/>' +
    '<rect x="18" y="182" width="9" height="20" rx="2.5" fill="#AFD2D5"/><rect x="33" y="174" width="9" height="28" rx="2.5" fill="#18828C"/>' +
    '<rect x="48" y="166" width="9" height="36" rx="2.5" fill="#0E5E65"/><rect x="63" y="158" width="9" height="44" rx="2.5" fill="#F2C94C"/>' +
    '<path d="M22 174 L40 164 L53 168 L74 153" fill="none" stroke="#0E5E65" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="74" cy="153" r="4.4" fill="#F2C94C" stroke="#0E5E65" stroke-width="2.2"/>' +
    '</g>' +
    '<g transform="translate(228 182)"><circle r="22" fill="#F2C94C"/><circle r="22" fill="none" stroke="#D4A428" stroke-width="2.6"/>' +
    '<path d="M-8 7v-7M0 7v-15M8 7v-10" stroke="#0A4A50" stroke-width="4" stroke-linecap="round" fill="none"/></g>' +
    '</svg>';

  var ART_MARKET = '<svg class="mk-art" viewBox="0 0 72 34" aria-hidden="true">' +
    '<rect x="2" y="20" width="9" height="12" rx="2.5" fill="#B9D6D8"/>' +
    '<rect x="16" y="14" width="9" height="18" rx="2.5" fill="#7FBDC2"/>' +
    '<rect x="30" y="17" width="9" height="15" rx="2.5" fill="#3B98A0"/>' +
    '<rect x="44" y="10" width="9" height="22" rx="2.5" fill="#0E5E65"/>' +
    '<rect x="58" y="4" width="9" height="28" rx="2.5" fill="#F2C94C"/>' +
    '<path d="M5 16 L20 10 L34 13 L49 5 L64 2" fill="none" stroke="#0E5E65" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';

  var ART_SPARK = '<svg class="kp-art" viewBox="0 0 48 48" aria-hidden="true">' +
    '<rect x="1" y="1" width="46" height="46" rx="14" fill="#E3F0EF"/>' +
    '<path d="M10 32 L18 24 L24 28 L32 16 L38 20" fill="none" stroke="#0E5E65" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<circle cx="32" cy="16" r="4" fill="#F2C94C" stroke="#0E5E65" stroke-width="2"/>' +
    '</svg>';

  var ART_TROPHY = '<svg class="kp-art" viewBox="0 0 96 96" aria-hidden="true">' +
    '<circle cx="48" cy="48" r="44" fill="#0A4A50"/>' +
    '<circle cx="48" cy="48" r="38" fill="none" stroke="#7FD3D6" stroke-opacity=".4" stroke-width="2" stroke-dasharray="3 6"/>' +
    '<path d="M32 27h-9a5 5 0 0 0-5 5c0 10 6 17 15 19M64 27h9a5 5 0 0 1 5 5c0 10-6 17-15 19" fill="none" stroke="#E5B83B" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M31 21h34v14a17 17 0 0 1-34 0z" fill="#F2C94C"/>' +
    '<rect x="31" y="21" width="34" height="5" rx="2.5" fill="#E5B83B"/>' +
    '<rect x="44" y="51" width="8" height="10" fill="#E5B83B"/>' +
    '<rect x="34" y="60" width="28" height="7" rx="3.5" fill="#F2C94C"/>' +
    '<rect x="28" y="67" width="40" height="8" rx="4" fill="#E5B83B"/>' +
    '<path d="M48 28l2.4 5.2 5.7.8-4.2 3.9 1.1 5.6-5-2.8-5 2.8 1.1-5.6-4.2-3.9 5.7-.8z" fill="#0A4A50"/>' +
    '</svg>';

  var IC_UNIVERSE = '<svg class="stat-ic" viewBox="0 0 24 24" aria-hidden="true">' +
    '<rect x="3" y="3" width="7.5" height="7.5" rx="2" fill="#F2C94C"/>' +
    '<rect x="13.5" y="3" width="7.5" height="7.5" rx="2" fill="#ffffff" fill-opacity=".45"/>' +
    '<rect x="3" y="13.5" width="7.5" height="7.5" rx="2" fill="#ffffff" fill-opacity=".45"/>' +
    '<rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" fill="#F2C94C"/>' +
    '</svg>';
  var IC_BOTH = '<svg class="stat-ic" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M7 19V7M7 7L3.6 10.4M7 7l3.4 3.4" fill="none" stroke="#F2C94C" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M17 19V5M17 5l-3.4 3.4M17 5l3.4 3.4" fill="none" stroke="#ffffff" stroke-opacity=".75" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
    '</svg>';
  var IC_SURGE = '<svg class="stat-ic" viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M13.5 2L5 13.2h5L9 22l8.6-12.2h-5.2z" fill="#F2C94C"/>' +
    '</svg>';

  /* 핵심 포인트 문장을 카드용 굵은 헤드 + 보조 줄로 나눔 (문구는 그대로 유지) */
  function kpBodyHTML(line, isHl) {
    var text = String(line == null ? "" : line);
    if (!isHl) {
      var parts = text.split(" · ");
      var html = '<p class="kp-text"><strong class="kp-head">' + esc(parts[0]) + '</strong>';
      for (var i = 1; i < parts.length; i++) html += '<span class="kp-sub">' + esc(parts[i]) + '</span>';
      html += '</p>';
      return html;
    }
    var markets = text.split(" / ");
    var out = '<p class="kp-text kp-hl">';
    markets.forEach(function (part) {
      var seg = part.split(" · ");
      var m = seg[0].match(/^(.*?1위)\s*([^(]+?)(\(.*)?$/);
      out += '<span class="hl-line">';
      if (m) {
        out += '<span class="hl-label">' + esc(m[1].trim()) + '</span><strong class="hl-name">' + esc(m[2].trim()) + '</strong>';
        if (m[3]) out += ' <span class="hl-meta">' + esc(m[3].trim()) + '</span>';
      } else {
        out += '<strong class="hl-name">' + esc(seg[0]) + '</strong>';
      }
      for (var i = 1; i < seg.length; i++) {
        var sm = seg[i].match(/^(.*?1위)\s*([^(]+?)(\(.*)?$/);
        if (sm) out += '<span class="kp-sub">' + esc(sm[1].trim()) + ' <b>' + esc(sm[2].trim()) + '</b>' + (sm[3] ? ' ' + esc(sm[3].trim()) : '') + '</span>';
        else out += '<span class="kp-sub">' + esc(seg[i]) + '</span>';
      }
      out += '</span>';
    });
    out += '</p>';
    return out;
  }

  /* ───────── ① 브리프 (틸 인포그래픽 포스터) ───────── */
  function renderBrief() {
    var d = state.data, meta = d.meta, mk = d.market, stats = d.stats;
    var kp = (d.brief.keyPoints || []).slice(0, 3);
    var html = "";

    html += '<div class="brief-paper">';
    html += '<p class="ribbon brief-ribbon">오늘의 수급 TOP 시그널</p>';

    // 히어로: 날짜 + 큰 타이틀 + 자체 제작 레이더 일러스트
    html += '<div class="brief-hero">';
    html += '<div class="hero-copy">';
    html += '<h2 class="brief-title" id="briefTitle"><span class="bt-date">' + esc(meta.baseDateLabel) + '</span><span class="bt-main">수급 <em>브리프</em></span></h2>';
    html += '</div>';
    html += '<div class="hero-art" aria-hidden="true">' + HERO_ART + '</div>';
    html += '</div>';
    html += '<p class="brief-lead">코스피·코스닥에서 외국인과 기관이 순매수한 종목을 공개 데이터 사실만으로 정리했습니다. 종목 추천이나 투자자문이 아닙니다.</p>';

    // 번호 배지 1·2 — 시장 요약 카드
    html += '<div class="market-grid">';
    var mkNo = 1;
    ["KOSPI", "KOSDAQ"].forEach(function (m) {
      var v = mk[m] || {};
      var chg = v.changePct;
      html += '<article class="market-card" aria-label="' + esc(marketName(m)) + ' 시장 요약">';
      html += '<span class="card-no" aria-hidden="true">' + (mkNo++) + '</span>';
      html += '<div class="mk-head"><span class="mk-name">' + esc(v.name || marketName(m)) + '</span><span class="mk-tag">' + m + '</span></div>';
      html += '<div class="mk-index"><span class="mk-close num">' + fmtNum(v.close, 2) + '</span><span class="chg num ' + (chg > 0 ? "up" : (chg < 0 ? "down" : "flat")) + '">' + fmtPct(chg) + '</span>' + ART_MARKET + '</div>';
      html += '<dl class="mk-flows">';
      html += '<div><dt>기관 순매수</dt><dd class="num ' + signClass(v.institutionNet) + '">' + fmtEok(v.institutionNet) + '</dd></div>';
      html += '<div><dt>외국인 순매수</dt><dd class="num ' + signClass(v.foreignNet) + '">' + fmtEok(v.foreignNet) + '</dd></div>';
      html += '<div><dt>개인 순매수</dt><dd class="num ' + signClass(v.personalNet) + '">' + fmtEok(v.personalNet) + '</dd></div>';
      html += '</dl></article>';
    });
    html += '</div>';

    // 번호 배지 3·4 카드 + 5번 골드 풀폭 하이라이트 카드 (핵심 결론 = 1위 시그널)
    html += '<section class="brief-block" aria-labelledby="kpTitle">';
    html += '<h3 class="block-title" id="kpTitle"><span class="no">01</span> 핵심 수급 포인트 3줄</h3>';
    html += '<ol class="keypoints">';
    kp.forEach(function (line, i) {
      var isHl = (i === kp.length - 1);
      html += '<li class="kp-card' + (isHl ? ' kp-highlight' : '') + '">';
      html += '<span class="card-no" aria-hidden="true">' + (i + 3) + '</span>';
      html += kpBodyHTML(line, isHl);
      html += '<div class="kp-art-wrap" aria-hidden="true">' + (isHl ? ART_TROPHY : ART_SPARK) + '</div>';
      html += '</li>';
    });
    html += '</ol></section>';

    // 오늘의 숫자
    html += '<div class="stat-head"><span class="stat-cap">오늘의 숫자</span><span class="stat-note">수집 상위권 기준</span></div>';
    html += '<div class="stat-strip" aria-label="오늘의 숫자">';
    html += '<div class="stat-item">' + IC_UNIVERSE + '<span class="stat-num num">' + fmtNum(stats.universe) + '<em>종목</em></span><span class="stat-label">수집 종목 (ETF 제외)</span></div>';
    html += '<div class="stat-item">' + IC_BOTH + '<span class="stat-num num">' + fmtNum(stats.bothBuyCount) + '<em>종목</em></span><span class="stat-label">외국인·기관 동반 순매수</span></div>';
    html += '<div class="stat-item">' + IC_SURGE + '<span class="stat-num num">' + fmtNum(stats.volumeSurgeCount) + '<em>종목</em></span><span class="stat-label">거래량 급증 + 수급 유입</span></div>';
    html += '</div>';

    // 순매수 상위 5종목
    html += '<section class="brief-block" aria-labelledby="topTitle">';
    html += '<h3 class="block-title" id="topTitle"><span class="no">02</span> 순매수 상위 5종목 <span class="sub">금액 기준 · 주권</span></h3>';
    html += '<div class="mini-tabs" role="tablist" aria-label="시장·주체별 순매수 상위">';
    BRIEF_TABS.forEach(function (t) {
      var on = state.briefTop === t.key;
      html += '<button type="button" class="mini-tab' + (on ? " is-on" : "") + '" role="tab" aria-selected="' + (on ? "true" : "false") + '" data-brieftop="' + t.key + '">' + esc(t.label) + '</button>';
    });
    html += '</div><div class="top5-card"><ol class="top5" id="briefTopList"></ol></div></section>';

    // 버튼
    html += '<div class="brief-actions">';
    html += '<button type="button" class="btn btn-primary" data-action="copy-brief">브리프 복사</button>';
    html += '<button type="button" class="btn" data-action="png-brief">요약 카드 PNG</button>';
    html += '<button type="button" class="btn" data-action="share-brief">공유</button>';
    html += '</div>';

    html += '<p class="disclaimer">' + esc(meta.disclaimer) + '</p>';
    html += '</div>';

    $("#briefRoot").innerHTML = html;
    renderBriefTop();
  }

  function renderBriefTop() {
    var tab = BRIEF_TABS.filter(function (t) { return t.key === state.briefTop; })[0] || BRIEF_TABS[0];
    var list = topByExact(tab.market, tab.who, 5);
    var html = "";
    list.forEach(function (s, i) {
      var net = tab.who === "FOREIGN" ? s.foreignNet : s.institutionNet;
      var streak = streakOf(s, tab.who);
      var net5 = tab.who === "FOREIGN" ? s.foreignNet5d : s.institutionNet5d;
      var meta = streak >= 2 ? streak + "거래일 연속" : "5일 누적 " + fmtEokSigned(net5);
      html += '<li><button type="button" class="top5-row" data-code="' + esc(s.code) + '" aria-label="' + esc(s.name) + ' 상세 보기">';
      html += '<span class="t-rank" aria-hidden="true">' + (i + 1) + '</span>';
      html += '<span class="t-name">' + esc(s.name) + ' <span class="t-code">' + esc(s.code) + ' · ' + marketName(s.market) + '</span></span>';
      html += '<span class="t-meta">' + esc(meta) + '</span>';
      html += '<span class="t-val num ' + signClass(net) + '">' + fmtEokSigned(net) + '</span>';
      html += '</button></li>';
    });
    $("#briefTopList").innerHTML = html;
  }

  /* ───────── ② 레이더 ───────── */
  function renderChips(container, items, current, attr) {
    var html = "";
    items.forEach(function (it) {
      var on = current === it[0];
      html += '<button type="button" class="chip' + (on ? " is-on" : "") + '" ' + attr + '="' + it[0] + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(it[1]) + '</button>';
    });
    container.innerHTML = html;
  }

  function renderRadarControls() {
    renderChips($("#filterMarket"), MARKET_FILTERS, state.radar.market, "data-filter-market");
    renderChips($("#filterWho"), WHO_FILTERS, state.radar.who, "data-filter-who");
    renderChips($("#filterSort"), SORT_FILTERS, state.radar.sort, "data-filter-sort");
  }

  function computeRadarSorted() {
    var r = state.radar;
    var q = (r.q || "").trim().toLowerCase();
    var list = state.data.stocks.filter(function (s) {
      if (r.market !== "ALL" && s.market !== r.market) return false;
      if (r.who === "BOTH") { if (!s.bothBuy) return false; }
      else if (r.who === "FOREIGN") { if (!(s.foreignVol > 0)) return false; }
      else if (r.who === "INSTITUTION") { if (!(s.institutionVol > 0)) return false; }
      if (q) {
        var hay = (s.name + " " + s.code).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
    var cmp;
    if (r.sort === "streak") {
      cmp = function (a, b) {
        var d = streakOf(b, r.who) - streakOf(a, r.who);
        return d !== 0 ? d : amountOf(b, r.who) - amountOf(a, r.who);
      };
    } else if (r.sort === "volume") {
      cmp = function (a, b) {
        var d = (b.volumeRatio || 0) - (a.volumeRatio || 0);
        return d !== 0 ? d : amountOf(b, r.who) - amountOf(a, r.who);
      };
    } else {
      cmp = function (a, b) {
        return amountOf(b, r.who) - amountOf(a, r.who);
      };
    }
    list.sort(cmp);
    return list;
  }

  /* 카드 우하단 미니 스파크라인 — 최근 10거래일 누적 순매수 수량 흐름 (자체 SVG) */
  function sparklineSVG(s, who) {
    var days = (s.days || []).slice().reverse();
    if (days.length < 2) return "";
    var vals = [], sum = 0;
    days.forEach(function (d) {
      var v = who === "BOTH" ? ((d.foreignVol || 0) + (d.instVol || 0)) : (who === "FOREIGN" ? (d.foreignVol || 0) : (d.instVol || 0));
      sum += v; vals.push(sum);
    });
    var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    if (min === 0 && max === 0) return "";
    var span = (max - min) || 1;
    var W = 76, H = 28, padX = 4, padY = 4;
    var pts = vals.map(function (v, i) {
      var x = padX + (W - padX * 2) * i / (vals.length - 1);
      var y = padY + (H - padY * 2) * (1 - (v - min) / span);
      return x.toFixed(1) + "," + y.toFixed(1);
    });
    var last = pts[pts.length - 1].split(",");
    var rising = vals[vals.length - 1] >= vals[0];
    var stroke = rising ? "#12808A" : "#8A9A98";
    var area = '<path d="M' + padX + ',' + (H - 2) + ' L' + pts.join(" L") + ' L' + (W - padX) + ',' + (H - 2) + ' Z" fill="' + stroke + '" fill-opacity=".10"/>';
    return '<svg class="sc-spark" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' + area +
      '<polyline points="' + pts.join(" ") + '" fill="none" stroke="' + stroke + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="' + last[0] + '" cy="' + last[1] + '" r="3.2" fill="#F2C94C" stroke="#0E5E65" stroke-width="1.6"/></svg>';
  }

  function stockCardHTML(s, idx, who) {
    var net = who === "BOTH" ? combinedNet(s) : netOf(s, who);
    var mainValue = fmtEok(net.value, { approx: net.approx });
    var streak = streakOf(s, who);
    var net5 = who === "BOTH" ? s.combinedNet5d : (who === "FOREIGN" ? s.foreignNet5d : s.institutionNet5d);
    var chg = s.changePct;
    var html = "";
    html += '<button type="button" class="stock-card" data-code="' + esc(s.code) + '" aria-label="' + esc(s.name) + ' 수급 상세 보기">';
    html += '<div class="sc-top">';
    html += '<div class="sc-id"><span class="sc-rank" aria-hidden="true">' + String(idx + 1).padStart(2, "0") + '</span>';
    html += '<div><h3 class="sc-name">' + esc(s.name) + '</h3>';
    html += '<p class="sc-sub">' + esc(s.code) + ' · ' + marketName(s.market) + ' · <span class="num">' + fmtPrice(s.close) + '</span> <span class="num ' + signClass(chg) + '">' + fmtPct(chg) + '</span></p></div></div>';
    html += '<div class="sc-main"><span class="sc-label">' + esc(labelFor(who)) + '</span><span class="sc-value num ' + signClass(net.value) + '">' + mainValue + '</span></div>';
    html += '</div>';

    html += '<div class="sc-foot">';
    html += '<div class="sc-metrics">';
    if (streak >= 2) html += '<span class="m">연속 <b class="num">' + streak + '일</b></span>';
    else if (streak === 1) html += '<span class="m">오늘 순매수</span>';
    if (isNum(net5)) html += '<span class="m">5일 누적 <b class="num ' + signClass(net5) + '">' + fmtEokSigned(net5) + '</b></span>';
    if (isNum(s.volumeRatio)) html += '<span class="m">거래량 <b class="num">' + s.volumeRatio.toFixed(1) + '배</b></span>';
    if (s.bothBuy && who !== "BOTH") html += '<span class="tag tag-both">양매수</span>';
    if (s.volumeSurge) html += '<span class="tag tag-surge">거래량 급증</span>';
    html += '</div>';
    html += sparklineSVG(s, who);
    html += '</div>';
    html += '</button>';
    return html;
  }

  function renderRadar() {
    var r = state.radar;
    var sorted = computeRadarSorted();
    state.radarSorted = sorted;
    var visible = sorted.slice(0, r.limit);

    var q = (r.q || "").trim();
    var whoText = r.who === "BOTH" ? "양매수" : WHO_NAME[r.who] + " 순매수";
    var marketText = r.market === "ALL" ? "전체 시장" : marketName(r.market);
    var countHtml = "전체 <b>" + fmtNum(state.data.stats.universe) + "</b>종목 중 <b>" + fmtNum(sorted.length) + "</b>종목 · " + esc(marketText) + " · " + esc(whoText);
    if (q) countHtml += ' · 검색 "' + esc(q) + '"';
    $("#radarCount").innerHTML = countHtml;

    $("#radarList").innerHTML = visible.map(function (s, i) { return stockCardHTML(s, i, r.who); }).join("");
    $("#radarEmpty").hidden = sorted.length !== 0;
    $("#radarList").hidden = sorted.length === 0;
    var more = $("#radarMore");
    more.hidden = visible.length >= sorted.length;
    more.textContent = "더 보기 (" + fmtNum(visible.length) + " / " + fmtNum(sorted.length) + ")";

    var note = $("#csvNote");
    if (note) note.textContent = "레이더 현재 목록 기준 · " + marketText + " · " + whoText + " · " + SORT_NAME[r.sort];
  }

  /* ───────── ③ 기법별 필터 ───────── */
  function renderScreens() {
    var screens = state.data.screens || [];
    if (!state.screen && screens.length) state.screen = screens[0].id;
    var html = "";
    screens.forEach(function (sc) {
      var on = state.screen === sc.id;
      html += '<button type="button" class="chip' + (on ? " is-on" : "") + '" role="tab" aria-selected="' + (on ? "true" : "false") + '" data-screen="' + esc(sc.id) + '">' + esc(sc.label) + '</button>';
    });
    $("#screenChips").innerHTML = html;

    var cur = screens.filter(function (s) { return s.id === state.screen; })[0] || screens[0];
    if (!cur) { $("#screenPanel").innerHTML = '<div class="screen-empty">표시할 필터가 없습니다.</div>'; return; }
    var stocks = (cur.codes || []).map(function (c) { return state.stockByCode[c]; }).filter(Boolean);

    var panel = "";
    panel += '<div class="screen-card">';
    panel += '<div class="screen-head"><h3 class="screen-title">' + esc(cur.label) + '</h3>';
    panel += '<span class="screen-count"><b>' + fmtNum(cur.count) + '</b>종목 조건 충족</span></div>';
    panel += '<p class="screen-desc">' + esc(cur.desc) + ' 조건 충족 여부를 보여 주는 데이터 필터이며, 매매 신호나 종목 추천이 아닙니다.</p>';
    if (stocks.length) {
      panel += '<div class="stock-grid">';
      panel += stocks.map(function (s, i) {
        var who = screenPrimary(s, cur.id);
        return stockCardHTML(s, i, who);
      }).join("");
      panel += '</div>';
    } else {
      panel += '<p class="screen-empty">기준일 기준으로 이 조건을 충족한 종목이 수집 범위에 없습니다.</p>';
    }
    panel += '</div>';
    $("#screenPanel").innerHTML = panel;
  }

  function screenPrimary(s, id) {
    if (id === "inst-streak") return "INSTITUTION";
    if (id === "foreign-streak") return "FOREIGN";
    if (id === "both-streak" || id === "both-volume") return "BOTH";
    if (s.bothBuy) return "BOTH";
    return (s.foreignVol > 0) ? "FOREIGN" : "INSTITUTION";
  }

  /* ───────── 상세 시트 ───────── */
  function openDetail(code) {
    var s = state.stockByCode[code];
    if (!s) return;
    var f = netOf(s, "FOREIGN"), i = netOf(s, "INSTITUTION");
    var html = "";

    html += '<div class="detail-head">';
    html += '<p class="detail-eyebrow">' + esc(s.code) + ' · ' + marketName(s.market) + ' · 시총 ' + fmtNum(s.marketCapRank || 0) + '위</p>';
    html += '<h2 class="detail-name" id="detailName">' + esc(s.name) + '</h2>';
    html += '<p class="detail-price"><b class="num">' + fmtPrice(s.close) + '</b> <span class="num ' + signClass(s.changePct) + '">' + fmtPct(s.changePct) + '</span> <span>거래대금 ' + fmtEokAbs(s.tradingValue) + '</span></p>';
    html += '<div class="detail-tags">';
    if (s.bothBuy) html += '<span class="tag tag-both">외국인·기관 동반 순매수</span>';
    if (s.volumeSurge) html += '<span class="tag tag-surge">거래량 급증 ' + (s.volumeRatio || 0).toFixed(1) + '배</span>';
    if (s.foreignStreak >= 3) html += '<span class="tag tag-streak">외국인 ' + s.foreignStreak + '일 연속</span>';
    if (s.institutionStreak >= 3) html += '<span class="tag tag-streak">기관 ' + s.institutionStreak + '일 연속</span>';
    if (s.bothStreak >= 2) html += '<span class="tag tag-streak">양매수 ' + s.bothStreak + '일 연속</span>';
    html += '</div></div>';

    html += '<div class="metric-grid">';
    html += metricTile("외국인 순매수 (기준일)", fmtEok(f.value, { approx: f.approx }), signClass(f.value), f.approx ? "상위권 밖 · 수량×종가 추정" : (s.foreignRank ? "순매수 상위 " + s.foreignRank + "위" : "상위권"));
    html += metricTile("기관 순매수 (기준일)", fmtEok(i.value, { approx: i.approx }), signClass(i.value), i.approx ? "상위권 밖 · 수량×종가 추정" : (s.institutionRank ? "순매수 상위 " + s.institutionRank + "위" : "상위권"));
    html += metricTile("외국인 연속 순매수", s.foreignStreak + "거래일", s.foreignStreak > 0 ? "pos" : "flat", s.foreignStreak > 0 ? "최근 40거래일 기준" : "기준일 순매수 아님");
    html += metricTile("기관 연속 순매수", s.institutionStreak + "거래일", s.institutionStreak > 0 ? "pos" : "flat", s.institutionStreak > 0 ? "최근 40거래일 기준" : "기준일 순매수 아님");
    html += metricTile("양매수 연속", s.bothStreak + "거래일", s.bothStreak > 0 ? "pos" : "flat", "외국인·기관 동시 순매수");
    html += metricTile("외국인 5일 누적 (추정)", fmtEok(s.foreignNet5d, { approx: true }), signClass(s.foreignNet5d), "일별 수량×종가 합산");
    html += metricTile("기관 5일 누적 (추정)", fmtEok(s.institutionNet5d, { approx: true }), signClass(s.institutionNet5d), "일별 수량×종가 합산");
    html += metricTile("거래량 배수", (isNum(s.volumeRatio) ? s.volumeRatio.toFixed(1) + "배" : "—"), (s.volumeRatio || 0) >= 2 ? "pos" : "", "직전 5거래일 평균 대비");
    html += metricTile("외국인 보유율", (s.foreignOwnPct != null ? s.foreignOwnPct.toFixed(2) + "%" : "—"), "", (s.foreignOwnChg5d != null ? "5거래일 전 대비 " + (s.foreignOwnChg5d > 0 ? "+" : "") + s.foreignOwnChg5d.toFixed(2) + "%p" : ""));
    html += metricTile("52주 최고가 대비", (s.distTo52wHighPct != null ? s.distTo52wHighPct.toFixed(1) + "%" : "—"), (s.distTo52wHighPct != null && s.distTo52wHighPct >= 0) ? "pos" : "", s.high52wPrice ? "최고가 " + fmtPrice(s.high52wPrice) : "");
    html += metricTile("거래대금", fmtEokAbs(s.tradingValue), "", "기준일");
    html += metricTile("시가총액", fmtCap(s.marketCap), "", "시총 " + fmtNum(s.marketCapRank || 0) + "위");
    html += '</div>';

    // 최근 10거래일 표
    html += '<h3 class="detail-section-title">최근 ' + (s.days || []).length + '거래일 수급 <span>단위: 주 · 순매수 수량</span></h3>';
    html += '<table class="day-table"><thead><tr><th scope="col">일자</th><th scope="col">종가</th><th scope="col">외국인</th><th scope="col">기관</th></tr></thead><tbody>';
    var maxAbs = 1;
    (s.days || []).forEach(function (d) {
      maxAbs = Math.max(maxAbs, Math.abs(d.foreignVol), Math.abs(d.instVol));
    });
    (s.days || []).forEach(function (d) {
      var fw = Math.abs(d.foreignVol) / maxAbs * 100;
      var iw = Math.abs(d.instVol) / maxAbs * 100;
      html += '<tr>';
      html += '<th scope="row">' + dateLabel(d.date) + '</th>';
      html += '<td class="num">' + fmtNum(d.close) + '</td>';
      html += '<td class="num cell-bar ' + signClass(d.foreignVol) + '">' + fmtShares(d.foreignVol) + '<i style="--w:' + fw.toFixed(1) + '%"></i></td>';
      html += '<td class="num cell-bar ' + signClass(d.instVol) + '">' + fmtShares(d.instVol) + '<i style="--w:' + iw.toFixed(1) + '%"></i></td>';
      html += '</tr>';
    });
    html += '</tbody></table>';
    html += '<p class="fine-note">5일 누적·≈ 금액은 순매수 수량 × 종가로 추정한 값입니다. 연속 일수는 최근 40거래일 기준입니다.</p>';
    html += '<p class="disclaimer small">이 종목의 과거 수급은 미래 주가를 보장하지 않습니다. 본 화면은 공개 데이터의 사실 정리이며 매수·매도 추천이나 투자자문이 아닙니다.</p>';

    $("#detailBody").innerHTML = html;
    openSheet("detailSheet");
  }

  function metricTile(label, value, cls, note) {
    var html = '<div class="metric">';
    html += '<span class="metric-label">' + esc(label) + '</span>';
    html += '<span class="metric-value num ' + (cls || "") + '">' + esc(value) + '</span>';
    if (note) html += '<span class="metric-note">' + esc(note) + '</span>';
    html += '</div>';
    return html;
  }

  /* ───────── 시트 관리 ───────── */
  function openSheet(id) {
    closeSheet(true);
    state.lastFocus = document.activeElement;
    state.openSheet = id;
    $("#backdrop").hidden = false;
    $("#" + id).hidden = false;
    document.body.classList.add("sheet-open");
    var closeBtn = $("#" + id + " .sheet-close");
    if (closeBtn) setTimeout(function () { closeBtn.focus(); }, 40);
  }
  function closeSheet(silent) {
    if (!state.openSheet) return;
    $("#backdrop").hidden = true;
    $("#detailSheet").hidden = true;
    $("#shareSheet").hidden = true;
    document.body.classList.remove("sheet-open");
    state.openSheet = null;
    if (!silent && state.lastFocus && typeof state.lastFocus.focus === "function") {
      try { state.lastFocus.focus(); } catch (e) {}
    }
  }

  /* ───────── 뷰 전환 ───────── */
  function setView(view, fromHash) {
    if (["brief", "radar", "screens"].indexOf(view) === -1) view = "brief";
    state.view = view;
    $$(".view").forEach(function (v) { v.hidden = v.dataset.view !== view; });
    $$(".hand-btn[data-nav]").forEach(function (b) {
      var on = b.dataset.nav === view;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-current", on ? "page" : "false");
    });
    if (!fromHash) {
      try { history.replaceState(null, "", "#" + view); } catch (e) {}
    }
    // 뷰 전환 시 항상 즉시 맨 위로 (CSS smooth 스크롤에 영향받지 않도록)
    try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }
    catch (e) { window.scrollTo(0, 0); }
    if (window.scrollY > 0) { document.documentElement.scrollTop = 0; document.body.scrollTop = 0; }
  }

  /* ───────── 토스트 ───────── */
  var toastTimer = null;
  function toast(msg) {
    var t = $("#toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2400);
  }

  /* ───────── 복사·공유·내보내기 ───────── */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function buildBriefText() {
    var d = state.data, meta = d.meta;
    var lines = [];
    lines.push("수급레이더 | " + meta.baseDateLabel + " 수급 브리프");
    lines.push("");
    lines.push("[핵심 수급 포인트]");
    (d.brief.keyPoints || []).slice(0, 3).forEach(function (l, i) { lines.push((i + 1) + ". " + l); });
    lines.push("");
    BRIEF_TABS.forEach(function (t) {
      lines.push("[" + t.label + " 순매수 TOP 5]");
      var list = topByExact(t.market, t.who, 5);
      list.forEach(function (s, i) {
        var net = t.who === "FOREIGN" ? s.foreignNet : s.institutionNet;
        var streak = streakOf(s, t.who);
        lines.push((i + 1) + ". " + s.name + " (" + s.code + ") " + fmtEokSigned(net) + (streak >= 2 ? " · " + streak + "거래일 연속" : ""));
      });
      lines.push("");
    });
    lines.push("자료: Finance Daum 투자자별 매매동향(KRX 집계) · 네이버금융 · " + meta.baseDateLabel + " 정규장 마감 기준");
    lines.push(meta.disclaimer);
    lines.push(PAGE_URL);
    return lines.join("\n");
  }

  function buildMarkdown() {
    var d = state.data, meta = d.meta, mk = d.market;
    var out = [];
    out.push("# 수급레이더 — " + meta.baseDateLabel + " 수급 브리프");
    out.push("");
    out.push("> " + meta.disclaimer);
    out.push("");
    out.push("## 시장 요약");
    out.push("");
    out.push("| 시장 | 지수 | 등락률 | 외국인 순매수(억) | 기관 순매수(억) | 개인(억) |");
    out.push("|---|---:|---:|---:|---:|---:|");
    ["KOSPI", "KOSDAQ"].forEach(function (m) {
      var v = mk[m] || {};
      out.push("| " + marketName(m) + " | " + fmtNum(v.close, 2) + " | " + fmtPct(v.changePct) + " | " + fmtNum(v.foreignNet) + " | " + fmtNum(v.institutionNet) + " | " + fmtNum(v.personalNet) + " |");
    });
    out.push("");
    out.push("## 핵심 수급 포인트");
    out.push("");
    (d.brief.keyPoints || []).slice(0, 3).forEach(function (l, i) { out.push((i + 1) + ". " + l); });
    out.push("");
    out.push("## 시장·주체별 순매수 상위 10종목 (금액 기준)");
    BRIEF_TABS.forEach(function (t) {
      out.push("");
      out.push("### " + t.label);
      out.push("");
      out.push("| 순위 | 종목 | 코드 | 순매수(억) | 연속 순매수 | 거래량 배수 |");
      out.push("|---:|---|---|---:|---:|---:|");
      topByExact(t.market, t.who, 10).forEach(function (s, i) {
        var net = t.who === "FOREIGN" ? s.foreignNet : s.institutionNet;
        out.push("| " + (i + 1) + " | " + s.name + " | " + s.code + " | " + fmtNum(net, 1) + " | " + streakOf(s, t.who) + "거래일 | " + (isNum(s.volumeRatio) ? s.volumeRatio.toFixed(1) : "—") + " |");
      });
    });
    out.push("");
    out.push("## 조건별 필터 요약");
    out.push("");
    out.push("| 필터 | 조건 충족 종목 수 | 설명 |");
    out.push("|---|---:|---|");
    (d.screens || []).forEach(function (sc) {
      out.push("| " + sc.label + " | " + sc.count + " | " + sc.desc + " |");
    });
    out.push("");
    out.push("## 데이터 출처·산정 방법");
    out.push("");
    (meta.sources || []).forEach(function (s) { out.push("- " + s.name + " — " + s.usedFor); });
    (meta.methodology || []).forEach(function (m) { out.push("- " + m); });
    out.push("");
    out.push("자료: Finance Daum 투자자별 매매동향(KRX 집계) · 네이버금융 · " + meta.baseDateLabel + " 정규장 마감 기준");
    out.push(PAGE_URL);
    return out.join("\n");
  }

  function csvCell(v) {
    if (v == null) return "";
    var s = String(v);
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function buildCsv() {
    var base = state.data.meta.baseDate;
    var rows = computeRadarSorted();
    var head = [
      "기준일", "시장", "코드", "종목명", "종가(원)", "등락률(%)",
      "외국인 순매수(억)", "기관 순매수(억)", "외국인 순매수 추정(억)", "기관 순매수 추정(억)",
      "외국인 연속일", "기관 연속일", "양매수 연속일", "동반순매수",
      "외국인 5일 누적 추정(억)", "기관 5일 누적 추정(억)",
      "거래량 배수", "외국인 보유율(%)", "외국인 보유율 5일 변화(%p)", "52주 최고가 대비(%)", "거래대금(억)"
    ];
    var lines = [head.map(csvCell).join(",")];
    rows.forEach(function (s) {
      lines.push([
        base, marketName(s.market), s.code, s.name, s.close, s.changePct,
        s.foreignNet, s.institutionNet, s.foreignAmtEst, s.institutionAmtEst,
        s.foreignStreak, s.institutionStreak, s.bothStreak, s.bothBuy ? "Y" : "N",
        s.foreignNet5d, s.institutionNet5d,
        s.volumeRatio, s.foreignOwnPct, s.foreignOwnChg5d, s.distTo52wHighPct, s.tradingValue
      ].map(csvCell).join(","));
    });
    return "\uFEFF" + lines.join("\r\n");
  }

  function downloadBlob(name, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(url);
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 800);
  }
  function safeFileName(s) { return String(s).replace(/[^\w.-]+/g, "_"); }

  function shareText(title, text) {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      navigator.share({ title: title, text: text, url: PAGE_URL }).then(function () {
        toast("공유 창을 열었습니다.");
      }).catch(function (err) {
        if (err && err.name === "AbortError") return;
        copyText(text).then(function (ok) { toast(ok ? "공유를 지원하지 않아 텍스트를 복사했습니다." : "공유를 완료하지 못했습니다."); });
      });
      return;
    }
    copyText(text).then(function (ok) { toast(ok ? "브리프 텍스트를 복사했습니다." : "복사에 실패했습니다."); });
  }

  /* ───────── PNG 요약 카드 (1080×1350) ───────── */
  function roundRect(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === "function") { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    var lines = [];
    var tokens = String(text).split(" ");
    var cur = "";
    function addToken(tok) {
      var test = cur ? cur + " " + tok : tok;
      if (ctx.measureText(test).width <= maxWidth) { cur = test; return; }
      if (cur) { lines.push(cur); cur = ""; }
      if (ctx.measureText(tok).width <= maxWidth) { cur = tok; return; }
      var part = "";
      for (var i = 0; i < tok.length; i++) {
        var ch = tok[i];
        if (part && ctx.measureText(part + ch).width > maxWidth) { lines.push(part); part = ch; }
        else part += ch;
      }
      cur = part;
    }
    for (var i = 0; i < tokens.length; i++) addToken(tokens[i]);
    if (cur) lines.push(cur);
    return lines;
  }

  async function makeBriefCanvas() {
    var W = 1080, H = 1350;
    var canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext("2d");
    var meta = state.data.meta, mk = state.data.market;
    var kp = (state.data.brief.keyPoints || []).slice(0, 3);

    try {
      if (document.fonts && document.fonts.load) {
        await Promise.all([
          document.fonts.load('700 88px "Pretendard"', "수급 브리프 " + meta.baseDateLabel),
          document.fonts.load('700 50px "Pretendard"', "5,290.34"),
          document.fonts.load('700 30px "Pretendard"', "코스피 KOSPI"),
          document.fonts.load('500 24px "Pretendard"', "코스피·코스닥 외국인·기관 순매수 사실 정리"),
          document.fonts.load('400 18px "Pretendard"', meta.disclaimer)
        ]);
        if (document.fonts.ready) await document.fonts.ready;
      }
    } catch (e) {}

    // 배경: 딥 틸 그라데이션 + 도트 패턴 + 링 장식
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#157983"); bg.addColorStop(0.48, "#0E5E65"); bg.addColorStop(1, "#094348");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,.07)";
    for (var gx = 12; gx < W; gx += 24) {
      for (var gy = 12; gy < H; gy += 24) { ctx.beginPath(); ctx.arc(gx, gy, 1.4, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.strokeStyle = "rgba(255,255,255,.05)"; ctx.lineWidth = 70;
    ctx.beginPath(); ctx.arc(W - 60, -40, 330, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 30; ctx.beginPath(); ctx.arc(40, H + 30, 220, 0, Math.PI * 2); ctx.stroke();

    // 골드 리본
    ctx.fillStyle = "#F2C94C";
    ctx.beginPath(); ctx.moveTo(0, 44); ctx.lineTo(436, 44); ctx.lineTo(408, 68); ctx.lineTo(436, 92); ctx.lineTo(0, 92); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#063B41"; ctx.font = '700 25px "Pretendard", sans-serif'; ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";
    ctx.fillText("오늘의 수급 TOP 시그널", 40, 77);
    ctx.fillStyle = "#BFE0DE"; ctx.font = '600 19px "Pretendard", sans-serif'; ctx.textAlign = "right";
    ctx.fillText("DAILY FLOW BRIEF", W - 40, 77);
    ctx.textAlign = "left";

    // 날짜 알약
    ctx.font = '700 24px "Pretendard", sans-serif';
    var dateW = ctx.measureText(meta.baseDateLabel).width + 38;
    ctx.fillStyle = "#F2C94C"; roundRect(ctx, 64, 116, dateW, 44, 22); ctx.fill();
    ctx.fillStyle = "#063B41"; ctx.fillText(meta.baseDateLabel, 64 + 19, 146);

    // 큰 타이틀: 수급(흰색) + 브리프(골드)
    ctx.font = '700 86px "Pretendard", sans-serif';
    ctx.fillStyle = "#FFFFFF"; ctx.fillText("수급", 64, 254);
    var w1 = ctx.measureText("수급").width;
    ctx.fillStyle = "#F2C94C"; ctx.fillText("브리프", 64 + w1 + 18, 254);
    ctx.fillStyle = "#C9E3E1"; ctx.font = '500 24px "Pretendard", sans-serif';
    ctx.fillText("코스피·코스닥 외국인·기관 순매수 사실 정리 · 종목 추천 아님", 64, 302);

    // 레이더 일러스트 (우상단, 자체 벡터)
    (function drawRadar() {
      var cx = 894, cy = 204, R = 108;
      var glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, R * 1.35);
      glow.addColorStop(0, "rgba(242,201,76,.4)"); glow.addColorStop(1, "rgba(242,201,76,0)");
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, R * 1.35, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(10,74,80,.55)"; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(142,214,217,.5)"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([4, 10]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R * 0.72, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]); ctx.beginPath(); ctx.arc(cx, cy, R * 0.45, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, R * 0.19, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(142,214,217,.28)"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.stroke();
      var sweep = ctx.createLinearGradient(cx, cy, cx + R * 0.8, cy - R * 0.6);
      sweep.addColorStop(0, "rgba(242,201,76,.92)"); sweep.addColorStop(1, "rgba(242,201,76,.05)");
      ctx.fillStyle = sweep; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + 0.74); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#F2C94C"; ctx.lineWidth = 5.5; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + R * 0.62, cy - R * 0.79); ctx.stroke();
      function blip(bx, by, r, halo) {
        ctx.fillStyle = "rgba(242,201,76,.2)"; ctx.beginPath(); ctx.arc(bx, by, halo, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#F2C94C"; ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
      }
      blip(cx + R * 0.62, cy - R * 0.5, 9, 19);
      blip(cx - R * 0.45, cy + R * 0.25, 5.5, 12);
      blip(cx + R * 0.35, cy + R * 0.55, 6.5, 14);
      ctx.fillStyle = "#F2C94C"; ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0A4A50"; ctx.beginPath(); ctx.arc(cx, cy, 4.6, 0, Math.PI * 2); ctx.fill();
    })();

    function drawBadge(x, y, num, onGold) {
      roundRect(ctx, x, y, 46, 46, 10);
      ctx.fillStyle = onGold ? "#063B41" : "#0E5E65"; ctx.fill();
      ctx.fillStyle = onGold ? "#F2C94C" : "#FFFFFF";
      ctx.font = '700 23px "Pretendard", sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(num), x + 23, y + 24);
      ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    }

    // 1·2번 시장 요약 카드
    var cardY = 344, cardH = 240, cardW = 464, gap = 24;
    [
      { name: "코스피", tag: "KOSPI", v: mk.KOSPI || {}, no: 1 },
      { name: "코스닥", tag: "KOSDAQ", v: mk.KOSDAQ || {}, no: 2 }
    ].forEach(function (c, idx) {
      var x = 64 + idx * (cardW + gap), y = cardY, v = c.v;
      ctx.fillStyle = "#F5F6F3"; roundRect(ctx, x, y, cardW, cardH, 22); ctx.fill();
      drawBadge(x + cardW - 60, y + 14, c.no, false);
      ctx.fillStyle = "#12312F"; ctx.font = '700 30px "Pretendard", sans-serif';
      ctx.fillText(c.name, x + 24, y + 48);
      var nameW = ctx.measureText(c.name).width;
      ctx.fillStyle = "#136F78"; ctx.font = '700 15px "Pretendard", sans-serif';
      ctx.fillText(c.tag, x + 24 + nameW + 10, y + 44);
      ctx.fillStyle = "#12312F"; ctx.font = '700 50px "Pretendard", sans-serif';
      ctx.fillText(fmtNum(v.close, 2), x + 24, y + 110);
      var closeW = ctx.measureText(fmtNum(v.close, 2)).width;
      var chgText = fmtPct(v.changePct);
      ctx.font = '700 21px "Pretendard", sans-serif';
      var chgW = ctx.measureText(chgText).width + 26;
      var px = x + 24 + closeW + 14, py = y + 76;
      var up = v.changePct > 0, down = v.changePct < 0;
      ctx.fillStyle = up ? "#FCE7DA" : (down ? "#DFEEEE" : "#E8ECE8");
      roundRect(ctx, px, py, chgW, 36, 18); ctx.fill();
      ctx.fillStyle = up ? "#A8421C" : (down ? "#23606A" : "#6B7A78");
      ctx.fillText(chgText, px + 13, py + 26);
      ctx.strokeStyle = "#C7D2CE"; ctx.lineWidth = 1.5; ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.moveTo(x + 24, y + 132); ctx.lineTo(x + cardW - 24, y + 132); ctx.stroke(); ctx.setLineDash([]);
      var rows = [["기관 순매수", v.institutionNet], ["외국인 순매수", v.foreignNet], ["개인 순매수", v.personalNet]];
      rows.forEach(function (r, ri) {
        var ry = y + 166 + ri * 30;
        ctx.fillStyle = "#5F6F6C"; ctx.font = '500 20px "Pretendard", sans-serif'; ctx.textAlign = "left";
        ctx.fillText(r[0], x + 24, ry);
        ctx.fillStyle = r[1] > 0 ? "#BC4A24" : (r[1] < 0 ? "#2C6870" : "#6B7A78");
        ctx.font = '700 22px "Pretendard", sans-serif'; ctx.textAlign = "right";
        ctx.fillText(fmtEok(r[1]), x + cardW - 24, ry);
      });
      ctx.textAlign = "left";
    });

    // 3·4번 핵심 포인트 카드
    var kpY = 604, kpH = 190;
    function drawKpCard(x, y, no, text) {
      ctx.fillStyle = "#F5F6F3"; roundRect(ctx, x, y, cardW, kpH, 22); ctx.fill();
      drawBadge(x + cardW - 60, y + 14, no, false);
      var parts = String(text || "").split(" · ");
      var availW = cardW - 48 - 64;
      var headW = cardW - 48 - 54;
      var sizes = [[25, 19], [23, 18], [21, 17], [19, 16]];
      var chosen = sizes[sizes.length - 1];
      for (var si = 0; si < sizes.length; si++) {
        var hs = sizes[si][0], ss = sizes[si][1];
        ctx.font = '700 ' + hs + 'px "Pretendard", sans-serif';
        var hLines = wrapLines(ctx, parts[0] || "", headW);
        ctx.font = '500 ' + ss + 'px "Pretendard", sans-serif';
        var sLines = [];
        for (var i = 1; i < parts.length; i++) sLines = sLines.concat(wrapLines(ctx, parts[i], availW));
        var tot = 22 + hLines.length * Math.round(hs * 1.36) + 12 + sLines.length * Math.round(ss * 1.5);
        if (tot <= kpH - 26) { chosen = sizes[si]; break; }
      }
      var hs2 = chosen[0], ss2 = chosen[1];
      var hlh = Math.round(hs2 * 1.36), slh = Math.round(ss2 * 1.5);
      var ty = y + 46;
      ctx.fillStyle = "#12312F"; ctx.font = '700 ' + hs2 + 'px "Pretendard", sans-serif'; ctx.textAlign = "left";
      wrapLines(ctx, parts[0] || "", headW).forEach(function (ln) { ctx.fillText(ln, x + 24, ty); ty += hlh; });
      ty += 8;
      ctx.fillStyle = "#5F6F6C"; ctx.font = '500 ' + ss2 + 'px "Pretendard", sans-serif';
      for (var i = 1; i < parts.length; i++) {
        wrapLines(ctx, parts[i], availW).forEach(function (ln) { ctx.fillText(ln, x + 24, ty); ty += slh; });
      }
      // 우하단 미니 스파크 아이콘 (카드 3·4)
      var ix = x + cardW - 78, iy = y + kpH - 68;
      roundRect(ctx, ix, iy, 54, 54, 16); ctx.fillStyle = "#E3F0EF"; ctx.fill();
      ctx.strokeStyle = "#0E5E65"; ctx.lineWidth = 3.4; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(ix + 12, iy + 36); ctx.lineTo(ix + 21, iy + 26); ctx.lineTo(ix + 28, iy + 31); ctx.lineTo(ix + 37, iy + 18); ctx.lineTo(ix + 43, iy + 22); ctx.stroke();
      ctx.fillStyle = "#F2C94C"; ctx.beginPath(); ctx.arc(ix + 37, iy + 18, 4.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#0E5E65"; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(ix + 37, iy + 18, 4.6, 0, Math.PI * 2); ctx.stroke();
    }
    drawKpCard(64, kpY, 3, kp[0]);
    drawKpCard(64 + cardW + gap, kpY, 4, kp[1]);

    // 5번 골드 풀폭 하이라이트 카드 (1위 시그널)
    var gX = 64, gY = kpY + kpH + 16, gW = 952, gH = 258;
    ctx.save();
    roundRect(ctx, gX, gY, gW, gH, 22); ctx.clip();
    var gg = ctx.createLinearGradient(gX, gY, gX + gW, gY + gH);
    gg.addColorStop(0, "#F7D76B"); gg.addColorStop(0.5, "#F2C94C"); gg.addColorStop(1, "#E7B734");
    ctx.fillStyle = gg; ctx.fillRect(gX, gY, gW, gH);
    drawBadge(gX + gW - 60, gY + 14, 5, true);
    var tx = gX + gW - 88, ty2 = gY + gH / 2 + 6;
    ctx.fillStyle = "#0A4A50"; ctx.beginPath(); ctx.arc(tx, ty2, 52, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(127,211,214,.4)"; ctx.lineWidth = 2; ctx.setLineDash([4, 8]);
    ctx.beginPath(); ctx.arc(tx, ty2, 42, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#F2C94C"; ctx.font = '700 34px "Pretendard", sans-serif'; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("1위", tx, ty2 + 1);
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";

    var groups = String(kp[2] || "").split(" / ").map(function (part) {
      var seg = part.split(" · ");
      var m = seg[0].match(/^(.*?1위)\s*([^(]+?)(\(.*)?$/);
      return {
        label: m ? m[1].trim() : "",
        name: m ? m[2].trim() : seg[0],
        meta: (m && m[3]) ? m[3].trim() : "",
        sub: seg.slice(1).join(" · ")
      };
    });
    var maxW = gW - 52 - 140;
    var gy2 = gY + 44;
    groups.forEach(function (g) {
      if (g.label) { ctx.fillStyle = "#5A4709"; ctx.font = '700 19px "Pretendard", sans-serif'; ctx.fillText(g.label, gX + 26, gy2); }
      gy2 += 38;
      ctx.fillStyle = "#063B41"; ctx.font = '700 36px "Pretendard", sans-serif';
      ctx.fillText(g.name, gX + 26, gy2);
      var nw = ctx.measureText(g.name).width;
      if (g.meta) {
        ctx.fillStyle = "#4A3B08"; ctx.font = '600 20px "Pretendard", sans-serif';
        ctx.fillText(g.meta, gX + 26 + nw + 10, gy2);
      }
      gy2 += 28;
      if (g.sub) {
        ctx.fillStyle = "#4A3B08"; ctx.font = '600 18px "Pretendard", sans-serif';
        wrapLines(ctx, g.sub, maxW).slice(0, 2).forEach(function (ln) { ctx.fillText(ln, gX + 26, gy2); gy2 += 24; });
      }
      gy2 += 10;
    });
    ctx.restore();

    // 푸터: 출처 · 고지 · URL
    ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(64, 1106); ctx.lineTo(W - 64, 1106); ctx.stroke();
    ctx.fillStyle = "#BFE0DE"; ctx.font = '500 20px "Pretendard", sans-serif'; ctx.textAlign = "left";
    ctx.fillText("출처: Finance Daum 투자자별 매매동향(KRX 집계) · 네이버금융 · " + meta.baseDateLabel + " 정규장 마감 기준", 64, 1140);
    ctx.fillStyle = "#9FC6C4"; ctx.font = '400 18px "Pretendard", sans-serif';
    var disc = "본 서비스는 공개 시장 수급 데이터의 사실 정리 도구이며, 특정 종목의 매수·매도 추천이나 투자자문이 아닙니다. 모든 투자에는 원금 손실 위험이 있습니다.";
    wrapLines(ctx, disc, W - 128).slice(0, 2).forEach(function (ln, i) { ctx.fillText(ln, 64, 1172 + i * 27); });
    ctx.fillStyle = "#BFE0DE"; ctx.font = '600 18px "Pretendard", sans-serif'; ctx.textAlign = "left";
    ctx.fillText("무료 · 회원가입 없음 · 광고 없음", 64, 1256);
    ctx.fillStyle = "#F2C94C"; ctx.font = '700 19px "Pretendard", sans-serif'; ctx.textAlign = "right";
    ctx.fillText("hyunseok1220.github.io/korean-name-hangul-studio/sugup-radar/", W - 64, 1256);
    ctx.textAlign = "left";

    return canvas;
  }

  function canvasToBlob(canvas) {
    return new Promise(function (resolve) { canvas.toBlob(resolve, "image/png"); });
  }

  async function saveBriefPng() {
    try {
      toast("요약 카드를 만드는 중…");
      var canvas = await makeBriefCanvas();
      var blob = await canvasToBlob(canvas);
      var name = "sugup-radar-brief-" + state.data.meta.baseDate + ".png";
      downloadBlob(name, blob);
      toast("요약 카드 PNG를 저장했습니다.");
    } catch (e) {
      toast("이미지를 만들지 못했습니다.");
    }
  }

  async function shareBriefPng() {
    try {
      toast("요약 카드를 만드는 중…");
      var canvas = await makeBriefCanvas();
      var blob = await canvasToBlob(canvas);
      var file = new File([blob], "sugup-radar-brief-" + state.data.meta.baseDate + ".png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "수급레이더 " + state.data.meta.baseDateLabel + " 수급 브리프",
          text: state.data.brief.keyPoints.join("\n"),
          files: [file]
        });
        toast("공유 창을 열었습니다.");
      } else {
        downloadBlob(file.name, blob);
        toast("이미지 공유를 지원하지 않아 PNG로 저장했습니다.");
      }
    } catch (err) {
      if (err && err.name === "AbortError") return;
      toast("공유를 완료하지 못했습니다.");
    }
  }

  /* ───────── 이벤트 ───────── */
  function bindEvents() {
    document.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("button, [data-close]") : null;

      var nav = e.target.closest ? e.target.closest("[data-nav]") : null;
      if (nav) { setView(nav.dataset.nav); return; }

      var openShare = e.target.closest ? e.target.closest('[data-action="open-share"]') : null;
      if (openShare) { openSheet("shareSheet"); return; }

      var closeBtn = e.target.closest ? e.target.closest("[data-close]") : null;
      if (closeBtn) { closeSheet(); return; }

      var act = e.target.closest ? e.target.closest("[data-action]") : null;
      if (act) {
        var a = act.dataset.action;
        if (a === "copy-brief") { copyText(buildBriefText()).then(function (ok) { toast(ok ? "브리프 텍스트를 복사했습니다." : "복사에 실패했습니다."); }); return; }
        if (a === "png-brief") { saveBriefPng(); return; }
        if (a === "share-brief") { shareText("수급레이더 " + state.data.meta.baseDateLabel + " 수급 브리프", buildBriefText()); return; }
      }

      var tab = e.target.closest ? e.target.closest("[data-brieftop]") : null;
      if (tab) {
        state.briefTop = tab.dataset.brieftop;
        $$("#briefRoot .mini-tab").forEach(function (b) {
          var on = b.dataset.brieftop === state.briefTop;
          b.classList.toggle("is-on", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        renderBriefTop();
        return;
      }

      var fm = e.target.closest ? e.target.closest("[data-filter-market]") : null;
      if (fm) { state.radar.market = fm.dataset.filterMarket; state.radar.limit = 24; renderRadarControls(); renderRadar(); return; }
      var fw = e.target.closest ? e.target.closest("[data-filter-who]") : null;
      if (fw) { state.radar.who = fw.dataset.filterWho; state.radar.limit = 24; renderRadarControls(); renderRadar(); return; }
      var fs = e.target.closest ? e.target.closest("[data-filter-sort]") : null;
      if (fs) { state.radar.sort = fs.dataset.filterSort; state.radar.limit = 24; renderRadarControls(); renderRadar(); return; }

      var scr = e.target.closest ? e.target.closest("[data-screen]") : null;
      if (scr) { state.screen = scr.dataset.screen; renderScreens(); return; }

      var card = e.target.closest ? e.target.closest("[data-code]") : null;
      if (card) { openDetail(card.dataset.code); return; }
    });

    $("#backdrop").addEventListener("click", function () { closeSheet(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && state.openSheet) closeSheet();
    });

    $("#searchInput").addEventListener("input", function (e) {
      state.radar.q = e.target.value;
      state.radar.limit = 24;
      $("#searchClear").hidden = !state.radar.q;
      renderRadar();
    });
    $("#searchClear").addEventListener("click", function () {
      $("#searchInput").value = "";
      state.radar.q = "";
      state.radar.limit = 24;
      $("#searchClear").hidden = true;
      renderRadar();
      $("#searchInput").focus();
    });
    $("#radarMore").addEventListener("click", function () {
      state.radar.limit += 24;
      renderRadar();
    });
    $("#btnRetry").addEventListener("click", loadData);

    // 공유 시트 버튼
    $("#btnPngSave").addEventListener("click", saveBriefPng);
    $("#btnPngShare").addEventListener("click", shareBriefPng);
    $("#btnCopyBriefSheet").addEventListener("click", function () {
      copyText(buildBriefText()).then(function (ok) { toast(ok ? "브리프 텍스트를 복사했습니다." : "복사에 실패했습니다."); });
    });
    $("#btnCsv").addEventListener("click", function () {
      var blob = new Blob([buildCsv()], { type: "text/csv;charset=utf-8" });
      downloadBlob("sugup-radar-" + state.data.meta.baseDate + ".csv", blob);
      toast("CSV를 저장했습니다.");
    });
    $("#btnMd").addEventListener("click", function () {
      var blob = new Blob([buildMarkdown()], { type: "text/markdown;charset=utf-8" });
      downloadBlob("sugup-radar-brief-" + state.data.meta.baseDate + ".md", blob);
      toast("마크다운 파일을 저장했습니다.");
    });
    $("#btnDeviceShare").addEventListener("click", function () {
      shareText("수급레이더 " + state.data.meta.baseDateLabel + " 수급 브리프", buildBriefText());
    });

    window.addEventListener("hashchange", function () {
      var v = location.hash.replace("#", "");
      if (["brief", "radar", "screens"].indexOf(v) !== -1) setView(v, true);
    });
  }

  function initApp() {
    state.stockByCode = {};
    state.data.stocks.forEach(function (s) { state.stockByCode[s.code] = s; });
    renderMeta();
    renderBrief();
    renderRadarControls();
    renderRadar();
    renderScreens();
    var initial = location.hash.replace("#", "");
    setView(["brief", "radar", "screens"].indexOf(initial) !== -1 ? initial : "brief", true);
    $("#loading").hidden = true;
    $("#errorState").hidden = true;
  }

  function loadData() {
    $("#errorState").hidden = true;
    $("#loading").hidden = false;
    $$(".view").forEach(function (v) { v.hidden = true; });
    fetch(DATA_URL + "?v=" + Date.now(), { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data || !Array.isArray(data.stocks) || !data.meta) throw new Error("bad data");
        state.data = data;
        initApp();
      })
      .catch(function () {
        $("#loading").hidden = true;
        $("#errorState").hidden = false;
      });
  }

  document.addEventListener("DOMContentLoaded", function () {
    bindEvents();
    loadData();
  });
})();
