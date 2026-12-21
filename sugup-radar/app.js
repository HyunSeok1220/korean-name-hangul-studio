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

  /* ───────── ① 브리프 ───────── */
  function renderBrief() {
    var d = state.data, meta = d.meta, mk = d.market, stats = d.stats;
    var html = "";

    html += '<div class="brief-paper">';
    html += '<div class="brief-head">';
    html += '<p class="brief-eyebrow">DAILY FLOW BRIEF · NO.001</p>';
    html += '<h2 class="brief-title" id="briefTitle">' + esc(meta.baseDateLabel) + '<br>수급 브리프</h2>';
    html += '<div class="rule-accent" aria-hidden="true"></div>';
    html += '<p class="brief-lead">코스피·코스닥에서 외국인과 기관이 순매수한 종목을 공개 데이터 사실만으로 정리했습니다. 종목 추천이나 투자자문이 아닙니다.</p>';
    html += '</div>';

    // 시장 요약
    html += '<div class="market-grid">';
    ["KOSPI", "KOSDAQ"].forEach(function (m) {
      var v = mk[m] || {};
      var chg = v.changePct;
      html += '<article class="market-card" aria-label="' + esc(marketName(m)) + ' 시장 요약">';
      html += '<div class="mk-head"><span class="mk-name">' + esc(v.name || marketName(m)) + '</span><span class="mk-tag">' + m + '</span></div>';
      html += '<div class="mk-index"><span class="mk-close num">' + fmtNum(v.close, 2) + '</span><span class="chg num ' + (chg > 0 ? "up" : (chg < 0 ? "down" : "flat")) + '">' + fmtPct(chg) + '</span></div>';
      html += '<dl class="mk-flows">';
      html += '<div><dt>기관 순매수</dt><dd class="num ' + signClass(v.institutionNet) + '">' + fmtEok(v.institutionNet) + '</dd></div>';
      html += '<div><dt>외국인 순매수</dt><dd class="num ' + signClass(v.foreignNet) + '">' + fmtEok(v.foreignNet) + '</dd></div>';
      html += '<div><dt>개인 순매수</dt><dd class="num ' + signClass(v.personalNet) + '">' + fmtEok(v.personalNet) + '</dd></div>';
      html += '</dl></article>';
    });
    html += '</div>';

    // 핵심 수급 포인트 3줄
    html += '<section class="brief-block" aria-labelledby="kpTitle">';
    html += '<h3 class="block-title" id="kpTitle"><span class="no">01</span> 핵심 수급 포인트 3줄</h3>';
    html += '<ol class="keypoints">';
    (d.brief.keyPoints || []).slice(0, 3).forEach(function (line, i) {
      html += '<li><span class="kp-no" aria-hidden="true">' + (i + 1) + '</span><p>' + esc(line) + '</p></li>';
    });
    html += '</ol></section>';

    // 오늘의 숫자
    html += '<div class="stat-strip" aria-label="오늘의 숫자">';
    html += '<div class="stat-item"><span class="stat-num num">' + fmtNum(stats.universe) + '<em>종목</em></span><span class="stat-label">수집 종목 (ETF 제외)</span></div>';
    html += '<div class="stat-item"><span class="stat-num num">' + fmtNum(stats.bothBuyCount) + '<em>종목</em></span><span class="stat-label">외국인·기관 동반 순매수</span></div>';
    html += '<div class="stat-item"><span class="stat-num num">' + fmtNum(stats.volumeSurgeCount) + '<em>종목</em></span><span class="stat-label">거래량 급증 + 수급 유입</span></div>';
    html += '</div>';

    // 순매수 상위 5종목
    html += '<section class="brief-block" aria-labelledby="topTitle">';
    html += '<h3 class="block-title" id="topTitle"><span class="no">02</span> 순매수 상위 5종목 <span class="sub">금액 기준 · 주권</span></h3>';
    html += '<div class="mini-tabs" role="tablist" aria-label="시장·주체별 순매수 상위">';
    BRIEF_TABS.forEach(function (t) {
      var on = state.briefTop === t.key;
      html += '<button type="button" class="mini-tab' + (on ? " is-on" : "") + '" role="tab" aria-selected="' + (on ? "true" : "false") + '" data-brieftop="' + t.key + '">' + esc(t.label) + '</button>';
    });
    html += '</div><ol class="top5" id="briefTopList"></ol></section>';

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

    html += '<div class="sc-metrics">';
    if (streak >= 2) html += '<span class="m">연속 <b class="num">' + streak + '일</b></span>';
    else if (streak === 1) html += '<span class="m">오늘 순매수</span>';
    if (isNum(net5)) html += '<span class="m">5일 누적 <b class="num ' + signClass(net5) + '">' + fmtEokSigned(net5) + '</b></span>';
    if (isNum(s.volumeRatio)) html += '<span class="m">거래량 <b class="num">' + s.volumeRatio.toFixed(1) + '배</b></span>';
    if (s.bothBuy && who !== "BOTH") html += '<span class="tag tag-both">양매수</span>';
    if (s.volumeSurge) html += '<span class="tag tag-surge">거래량 급증</span>';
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
    var rootEl = document.documentElement;
    var prevBehavior = rootEl.style.scrollBehavior;
    rootEl.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    rootEl.style.scrollBehavior = prevBehavior;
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

    try {
      if (document.fonts && document.fonts.load) {
        await Promise.all([
          document.fonts.load('900 88px "Noto Serif KR"', "수급 브리프 " + meta.baseDateLabel),
          document.fonts.load('700 40px "Noto Serif KR"', "코스피 5,290.34"),
          document.fonts.load('700 28px "Pretendard"', "핵심 수급 포인트"),
          document.fonts.load('500 26px "Pretendard"', "코스피·코스닥 외국인·기관 순매수 사실 정리"),
          document.fonts.load('400 22px "Pretendard"', meta.disclaimer)
        ]);
        if (document.fonts.ready) await document.fonts.ready;
      }
    } catch (e) {}

    // 바탕
    ctx.fillStyle = "#FAF7F0";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#DCD3C1";
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 40, W - 80, H - 80);

    // 상단 헤어라인
    ctx.fillStyle = "#1B3A31";
    ctx.fillRect(84, 92, W - 168, 3);
    ctx.fillStyle = "#B4552E";
    ctx.font = '700 24px "Pretendard", sans-serif';
    ctx.fillText("MARKET FLOW · DAILY BRIEF", 84, 148);
    ctx.fillStyle = "#6A6255";
    ctx.font = '500 24px "Pretendard", sans-serif';
    ctx.textAlign = "right";
    ctx.fillText("무료 · 광고 없음", W - 84, 148);
    ctx.textAlign = "left";

    // 제목
    ctx.fillStyle = "#1B3A31";
    ctx.font = '900 86px "Noto Serif KR", serif';
    ctx.fillText(meta.baseDateLabel, 84, 264);
    ctx.font = '900 96px "Noto Serif KR", serif';
    ctx.fillText("수급 브리프", 84, 372);
    ctx.fillStyle = "#B4552E";
    ctx.fillRect(84, 400, 96, 8);
    ctx.fillStyle = "#6A6255";
    ctx.font = '500 26px "Pretendard", sans-serif';
    ctx.fillText("코스피·코스닥 외국인·기관 순매수 사실 정리 · 종목 추천 아님", 84, 456);

    // 시장 요약 2단
    var cards = [
      { name: "코스피", tag: "KOSPI", v: mk.KOSPI },
      { name: "코스닥", tag: "KOSDAQ", v: mk.KOSDAQ }
    ];
    var cardY = 492, cardH = 236, cardW = 444, gap = 24;
    cards.forEach(function (c, idx) {
      var x = 84 + idx * (cardW + gap);
      ctx.fillStyle = "#F3EDE1";
      roundRect(ctx, x, cardY, cardW, cardH, 16);
      ctx.fill();
      ctx.fillStyle = "#1B3A31";
      ctx.fillRect(x, cardY, cardW, 4);
      ctx.font = '700 30px "Noto Serif KR", serif';
      ctx.fillText(c.name, x + 26, cardY + 48);
      ctx.fillStyle = "#6A6255";
      ctx.font = '600 18px "Pretendard", sans-serif';
      ctx.textAlign = "right";
      ctx.fillText(c.tag, x + cardW - 26, cardY + 44);
      ctx.textAlign = "left";
      ctx.fillStyle = "#1B3A31";
      ctx.font = '700 56px "Noto Serif KR", serif';
      ctx.fillText(fmtNum(c.v.close, 2), x + 26, cardY + 118);
      ctx.font = '700 26px "Pretendard", sans-serif';
      ctx.fillStyle = (c.v.changePct > 0) ? "#B4552E" : ((c.v.changePct < 0) ? "#5A6660" : "#6A6255");
      ctx.textAlign = "right";
      ctx.fillText(fmtPct(c.v.changePct), x + cardW - 26, cardY + 116);
      ctx.textAlign = "left";
      ctx.fillStyle = "#DCD3C1";
      ctx.fillRect(x + 26, cardY + 138, cardW - 52, 1.5);
      ctx.font = '500 22px "Pretendard", sans-serif';
      ctx.fillStyle = "#6A6255";
      ctx.fillText("기관 순매수", x + 26, cardY + 176);
      ctx.fillText("외국인 순매수", x + 26, cardY + 214);
      ctx.textAlign = "right";
      ctx.font = '700 25px "Pretendard", sans-serif';
      ctx.fillStyle = (c.v.institutionNet > 0) ? "#B4552E" : "#5A6660";
      ctx.fillText(fmtEok(c.v.institutionNet), x + cardW - 26, cardY + 176);
      ctx.fillStyle = (c.v.foreignNet > 0) ? "#B4552E" : "#5A6660";
      ctx.fillText(fmtEok(c.v.foreignNet), x + cardW - 26, cardY + 214);
      ctx.textAlign = "left";
    });

    // 핵심 수급 포인트
    var blockTop = 788;
    ctx.fillStyle = "#1B3A31";
    ctx.font = '700 32px "Noto Serif KR", serif';
    ctx.fillText("핵심 수급 포인트 3줄", 84, blockTop);
    ctx.fillStyle = "#DCD3C1";
    ctx.fillRect(84, blockTop + 16, W - 168, 2);

    var points = (state.data.brief.keyPoints || []).slice(0, 3);
    var maxBottom = 1136;
    var sizes = [30, 28, 26, 24, 22];
    var chosen = null;
    for (var si = 0; si < sizes.length; si++) {
      var fs = sizes[si], lh = Math.round(fs * 1.45);
      ctx.font = '500 ' + fs + 'px "Pretendard", sans-serif';
      var total = 0;
      points.forEach(function (p) { total += wrapLines(ctx, p, W - 168 - 64).length * lh + 10; });
      if (blockTop + 44 + total <= maxBottom) { chosen = { fs: fs, lh: lh }; break; }
    }
    if (!chosen) chosen = { fs: 22, lh: 32 };

    var y = blockTop + 44;
    ctx.font = '500 ' + chosen.fs + 'px "Pretendard", sans-serif';
    points.forEach(function (p, idx) {
      ctx.fillStyle = "#B4552E";
      ctx.font = '700 26px "Noto Serif KR", serif';
      ctx.fillText(String(idx + 1).padStart(2, "0"), 84, y + chosen.fs - 2);
      ctx.fillStyle = "#2A2925";
      ctx.font = '500 ' + chosen.fs + 'px "Pretendard", sans-serif';
      var lines = wrapLines(ctx, p, W - 168 - 64);
      lines.forEach(function (ln, li) {
        ctx.fillText(ln, 84 + 58, y + chosen.fs - 2 + li * chosen.lh);
      });
      y += lines.length * chosen.lh + 10;
    });

    // 하단 고지
    var footY = 1168;
    ctx.fillStyle = "#1B3A31";
    ctx.fillRect(84, footY, W - 168, 2);
    ctx.fillStyle = "#6A6255";
    ctx.font = '500 21px "Pretendard", sans-serif';
    ctx.fillText("출처: Finance Daum 투자자별 매매동향(KRX 집계) · 네이버금융 · " + meta.baseDateLabel + " 정규장 마감 기준", 84, footY + 32);
    ctx.font = '400 19px "Pretendard", sans-serif';
    var disc = "본 서비스는 공개 시장 수급 데이터의 사실 정리 도구이며, 특정 종목의 매수·매도 추천이나 투자자문이 아닙니다. 모든 투자에는 원금 손실 위험이 있습니다.";
    var discLines = wrapLines(ctx, disc, W - 168);
    discLines.slice(0, 2).forEach(function (ln, i) { ctx.fillText(ln, 84, footY + 62 + i * 25); });
    ctx.fillStyle = "#B4552E";
    ctx.font = '600 20px "Pretendard", sans-serif';
    ctx.textAlign = "right";
    ctx.fillText("hyunseok1220.github.io/korean-name-hangul-studio/sugup-radar/", W - 84, footY + 114);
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
