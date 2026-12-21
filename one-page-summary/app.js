/* 한 장 정리 (One Page Summary) v0.1 — 브라우저 내 로컬 파싱 + BYOK(선택) + CSV/PNG/MD 내보내기
 * 의존성 0, 서버 0, 광고·결제·로그인 0. 외부 전송은 사용자가 BYOK AI를 직접 누를 때만 발생. */
(function () {
  "use strict";

  var PAGE_URL = "https://hyunseok1220.github.io/korean-name-hangul-studio/one-page-summary/";
  var BYOK_KEY = "ops_byok_v1";
  var BYOK_SESS = "ops_byok_sess_v1";

  var ICONS = {
    input: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M14 7l3 3"/></svg>',
    samples: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6.5" height="6.5" rx="1.4"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.4"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.4"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.4"/></svg>',
    ai: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.6L18.5 9.5l-4.7 1.9L12 16l-1.8-4.6L5.5 9.5l4.7-1.9z"/><path d="M18 15l.9 2.2L21 18l-2.1.8L18 21l-.9-2.2L15 18l2.1-.8z"/></svg>',
    run: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.2"/><circle cx="17.5" cy="5.5" r="2.2"/><circle cx="17.5" cy="18.5" r="2.2"/><path d="M8 11l7.5-4.5M8 13l7.5 4.5"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11"/><path d="M7.5 11 12 15.5 16.5 11"/><path d="M5 19.5h14"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  };

  /* ───────────── 기본 유틸 ───────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === "class") el.className = attrs[k];
        else if (k === "html") el.innerHTML = attrs[k];
        else if (k === "text") el.textContent = attrs[k];
        else if (k.slice(0, 2) === "on" && typeof attrs[k] === "function") el.addEventListener(k.slice(2), attrs[k]);
        else if (attrs[k] === true) el.setAttribute(k, "");
        else if (attrs[k] !== false && attrs[k] != null) el.setAttribute(k, attrs[k]);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x != null) el.appendChild(typeof x === "string" ? document.createTextNode(x) : x); });
      else el.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    }
    return el;
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function todayStr() { var d = new Date(); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function todayDot() { var d = new Date(); return d.getFullYear() + ". " + pad2(d.getMonth() + 1) + ". " + pad2(d.getDate()); }
  function toNum(s) {
    if (s == null) return null;
    var t = String(s).trim().replace(/[₩원\s]/g, "").replace(/,/g, "");
    if (!t) return null;
    var m = t.match(/^(-?\d+(?:\.\d+)?)\s*만$/);
    if (m) return parseFloat(m[1]) * 10000;
    if (/^-?\d+(?:\.\d+)?$/.test(t)) return parseFloat(t);
    return null;
  }
  function fmtNum(n) { return Number(n).toLocaleString("ko-KR", { maximumFractionDigits: 2 }); }
  function fmtWon(n) { return fmtNum(Math.round(Number(n) || 0)) + "원"; }

  /* ───────────── 토스트 · 시트 ───────────── */
  var toastTimer = null;
  function toast(msg) {
    var el = $("#toast"); if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }
  var sheetKeyHandler = null;
  function closeSheet() {
    var root = $("#overlayRoot");
    if (root) root.innerHTML = "";
    if (sheetKeyHandler) { document.removeEventListener("keydown", sheetKeyHandler); sheetKeyHandler = null; }
  }
  function openSheet(node) {
    closeSheet();
    var root = $("#overlayRoot");
    var backdrop = h("div", { class: "sheet-backdrop", id: "sheetBackdrop" });
    var sheet = h("div", { class: "sheet", role: "dialog", "aria-modal": "true" }, h("div", { class: "sheet-grip" }), node);
    backdrop.appendChild(sheet);
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) closeSheet(); });
    root.appendChild(backdrop);
    sheetKeyHandler = function (e) { if (e.key === "Escape") closeSheet(); };
    document.addEventListener("keydown", sheetKeyHandler);
    return sheet;
  }
  function sheetHeader(title) {
    var close = h("button", { type: "button", class: "sheet-close", "aria-label": "닫기", html: ICONS.close });
    close.addEventListener("click", closeSheet);
    return h("div", { class: "sheet-head" }, h("h2", { text: title }), close);
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;";
      document.body.appendChild(ta);
      ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }
  async function copyText(text) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; } } catch (e) {}
    return legacyCopy(text);
  }
  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url; a.download = filename; a.rel = "noopener";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { try { document.body.removeChild(a); } catch (e) {} URL.revokeObjectURL(url); }, 1500);
  }
  function openTextSheet(title, text, note) {
    var ta = h("textarea", { class: "sheet-text", id: "sheetText", readonly: true, rows: "8", "aria-label": "공유 · 복사할 텍스트" });
    ta.value = text;
    var copyBtn = h("button", { type: "button", class: "btn primary", id: "sheetCopy", html: ICONS.copy + "<span> 복사</span>" });
    var selectBtn = h("button", { type: "button", class: "btn", id: "sheetSelect", text: "전체 선택" });
    var closeBtn = h("button", { type: "button", class: "btn ghost", id: "sheetCloseBtn", text: "닫기" });
    copyBtn.addEventListener("click", async function () {
      var ok = false;
      try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); ok = true; } } catch (e) {}
      if (!ok) ok = legacyCopy(text);
      ta.focus(); ta.select();
      toast(ok ? "복사했어요." : "전체 선택했어요 — 길게 눌러 복사해 주세요.");
    });
    selectBtn.addEventListener("click", function () { ta.focus(); ta.select(); try { ta.setSelectionRange(0, ta.value.length); } catch (e) {} toast("전체 선택했어요."); });
    closeBtn.addEventListener("click", closeSheet);
    openSheet(h("div", null, sheetHeader(title),
      note ? h("p", { class: "mini-note", text: note, style: "margin:0 0 12px" }) : null,
      ta,
      h("div", { class: "sheet-actions" }, copyBtn, selectBtn),
      h("div", { class: "sheet-actions", style: "grid-template-columns:1fr" }, closeBtn)));
    setTimeout(function () { try { ta.focus(); ta.select(); } catch (e) {} }, 30);
  }
  function openImageSheet(url, filename, blob) {
    var img = h("img", { class: "share-poster", src: url, alt: "한 장 요약 카드 이미지 — 길게 눌러 저장" });
    var dl = h("button", { type: "button", class: "btn primary", id: "sheetDownload", html: ICONS.download + "<span> PNG 저장</span>" });
    dl.addEventListener("click", function () { downloadBlob(blob, filename); toast("PNG 카드를 저장했어요."); });
    var sh = h("button", { type: "button", class: "btn", id: "sheetShareImg", html: ICONS.share + "<span> 이미지 공유</span>" });
    sh.addEventListener("click", async function () {
      try {
        var f = new File([blob], filename, { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: "한 장 정리 카드" }); toast("공유했어요."); return; }
        toast("이 브라우저는 이미지 공유를 지원하지 않아요. PNG 저장을 눌러 주세요.");
      } catch (e) { if (!e || e.name !== "AbortError") toast("이미지 공유를 할 수 없어요."); }
    });
    var closeBtn = h("button", { type: "button", class: "btn ghost", text: "닫기" });
    closeBtn.addEventListener("click", closeSheet);
    openSheet(h("div", null, sheetHeader("한 장 요약 카드 (PNG)"),
      h("p", { class: "mini-note", text: "스마트폰에서는 이미지를 길게 눌러 ‘사진에 저장’을 골라도 돼요. (" + filename + ")", style: "margin:0 0 12px" }),
      img,
      h("div", { class: "sheet-actions" }, dl, sh),
      h("div", { class: "sheet-actions", style: "grid-template-columns:1fr" }, closeBtn)));
  }

  /* ───────────── 상태 ───────────── */
  var state = { mode: "auto", result: null, engine: "local", pendingImage: null, byok: null, busy: false };

  function getByok() {
    try { var o = JSON.parse(localStorage.getItem(BYOK_KEY) || "null"); if (o && o.key) return o; } catch (e) {}
    try { var s = JSON.parse(sessionStorage.getItem(BYOK_SESS) || "null"); if (s && s.key) return s; } catch (e) {}
    return null;
  }
  function saveByok(o, persist) {
    state.byok = o;
    try { localStorage.removeItem(BYOK_KEY); sessionStorage.removeItem(BYOK_SESS); } catch (e) {}
    if (o && o.key) {
      try { (persist ? localStorage : sessionStorage).setItem(persist ? BYOK_KEY : BYOK_SESS, JSON.stringify(o)); } catch (e) {}
    }
    updateEngineUI();
  }
  function aiReady() { return !!(state.byok && state.byok.key); }

  /* ───────────── 샘플 데이터 3종 ───────────── */
  var SAMPLES = {
    receipt: {
      name: "거래명세서 샘플",
      sub: "품목 4건 · 합계·부가세·결제금액",
      text: [
        "2026 문구마트 거래명세서",
        "거래일: 2026-12-18",
        "공급자: 오이문구 주식회사 (123-45-67890)",
        "",
        "품목                 수량   단가      금액",
        "A4 복사용지(박스)      2   25,000    50,000",
        "검정 볼펜(묶음)        5    3,000    15,000",
        "파일철(10개입)         3    4,500    13,500",
        "포장 테이프           4    2,000     8,000",
        "",
        "합계금액: 86,500원",
        "부가세: 7,864원",
        "결제금액: 94,364원"
      ].join("\n")
    },
    table: {
      name: "표 데이터 샘플",
      sub: "12월 지출 내역 8건 (탭 구분)",
      text: [
        "날짜\t항목\t분류\t금액\t메모",
        "2026-12-01\t네이버 광고\t마케팅\t120,000\t12월 캠페인",
        "2026-12-03\t디자인 폰트 라이선스\t제작\t55,000\t상업용",
        "2026-12-05\t택배비\t물류\t38,000\t샘플 발송",
        "2026-12-09\t구글 워크스페이스\t도구\t9,600\t월 구독",
        "2026-12-12\t인쇄 제작\t제작\t210,000\t전단 500부",
        "2026-12-15\t네이버 광고\t마케팅\t80,000\t추가 집행",
        "2026-12-18\t회의실 대여\t기타\t30,000\t2시간",
        "2026-12-20\t포장재\t물류\t42,000\t박스·테이프"
      ].join("\n")
    },
    text: {
      name: "긴 텍스트 샘플",
      sub: "운영회의 메모 · 할 일·날짜·금액 추출",
      text: [
        "12월 운영회의 메모 (2026-12-19)",
        "",
        "- 유튜브 쇼츠 업로드 시간을 매일 저녁 7시로 고정하기로 했다.",
        "- 블로그 상단 배너 디자인은 12월 24일까지 교체한다.",
        "- 뉴스레터 구독자 300명 달성 때까지 주 1회 발송을 유지한다.",
        "- 12월 예산은 50만 원으로 확정했다.",
        "- 고객 문의 답장은 24시간 안에 보내야 한다.",
        "- 다음 회의는 2027년 1월 5일 오전 10시에 진행한다.",
        "",
        "메모: 신규 템플릿 3종은 12월 말까지 무료로 공개하고, 반응을 보고 1월에 보완하기로 했다."
      ].join("\n")
    }
  };

  /* ───────────── 공용: CSV · MD ───────────── */
  function csvCell(v) {
    v = v == null ? "" : String(v);
    return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }
  function toCsv(columns, rows) {
    var out = [columns.map(csvCell).join(",")];
    rows.forEach(function (r) { out.push(r.map(csvCell).join(",")); });
    return out.join("\r\n");
  }
  function mdCell(v) { return String(v == null ? "" : v).replace(/\|/g, "\\|").replace(/\n/g, " "); }
  function mdTable(columns, rows) {
    var out = ["| " + columns.map(mdCell).join(" | ") + " |", "| " + columns.map(function () { return "---"; }).join(" | ") + " |"];
    rows.forEach(function (r) { out.push("| " + r.map(mdCell).join(" | ") + " |"); });
    return out.join("\n");
  }
  function kindLabelOf(kind) { return kind === "receipt" ? "영수증·거래명세서" : (kind === "table" ? "표 데이터" : "긴 텍스트"); }
  function shareTextOf(res) {
    return "[" + "한 장 정리" + "] " + res.title + "\n" + res.bigLabel + ": " + res.bigValue + "\n" + (res.highlights || []).map(function (x) { return "· " + x; }).join("\n");
  }

  /* ───────────── 자동 감지 ───────────── */
  function detectTableDelimiter(lines, allowWs) {
    if (lines.length < 2) return null;
    var n = lines.length;
    var tabs = 0, commas = 0, pipes = 0, ws = 0;
    lines.forEach(function (l) {
      tabs += l.split("\t").length - 1;
      // 천 단위 콤마(1,000)는 구분자로 세지 않습니다.
      commas += l.replace(/(\d),(\d)/g, "$1$2").split(",").length - 1;
      pipes += l.split("|").length - 1;
      if (/\s{2,}/.test(l)) ws++;
    });
    if (tabs >= Math.max(2, n - 1)) return "\t";
    if (commas >= Math.max(2, n - 1)) return ",";
    if (pipes >= Math.max(2, n - 1)) return "|";
    if (allowWs && ws >= Math.max(2, n - 1)) return "ws";
    return null;
  }
  function autoDetect(text) {
    var lines = String(text).replace(/\r\n?/g, "\n").split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
    // 1) 탭·쉼표·파이프는 표로 확정
    if (detectTableDelimiter(lines, false)) return "table";
    // 2) 영수증·거래명세서 신호가 있으면 표(공백 정렬)보다 영수증을 먼저
    if (/(영수증|거래\s*명세서|세금\s*계산서|합계\s*금액|결제\s*금액|청구\s*금액|받을\s*금액|부가세|총\s*액)/.test(text)) return "receipt";
    // 3) 두 칸 이상 공백으로 정렬된 표
    if (detectTableDelimiter(lines, true)) return "table";
    return "text";
  }

  /* ───────────── 표 데이터 파서 ───────────── */
  function parseCommaLine(line) {
    var out = [], cur = "", q = false;
    for (var i = 0; i < line.length; i++) {
      var c = line[i];
      if (q) {
        if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; }
        else cur += c;
      } else {
        if (c === '"') q = true;
        else if (c === ",") { out.push(cur.trim()); cur = ""; }
        else cur += c;
      }
    }
    out.push(cur.trim());
    return out;
  }

  function parseTable(text) {
    var lines = String(text).replace(/\r\n?/g, "\n").split("\n").map(function (l) { return l.trim(); }).filter(function (l) { return l.length; });
    lines = lines.filter(function (l) { return !/^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/.test(l); });
    if (lines.length < 2) return null;
    var delim = detectTableDelimiter(lines, true);
    if (!delim) return null;
    var rows = lines.map(function (l) {
      var cells;
      if (delim === ",") cells = parseCommaLine(l);
      else if (delim === "ws") cells = l.split(/\s{2,}/);
      else if (delim === "|") cells = l.replace(/^\|/, "").replace(/\|$/, "").split("|");
      else cells = l.split("\t");
      return cells.map(function (c) { return String(c).trim().replace(/^"(.*)"$/, "$1"); });
    });
    rows = rows.map(function (r) { while (r.length && r[r.length - 1] === "") r.pop(); return r; }).filter(function (r) { return r.length; });
    // 쉼표 구분 CSV에서 따옴표 없는 천 단위 숫자(예: 120,000)가 잘리지 않도록 다시 합칩니다.
    if (delim === ",") {
      rows = rows.map(function (r) {
        var merged = [];
        for (var ri = 0; ri < r.length; ri++) {
          var cur = r[ri];
          while (ri + 1 < r.length && /^\d{1,3}$/.test(cur) && /^\d{3}$/.test(r[ri + 1])) { cur = cur + "," + r[ri + 1]; ri++; }
          merged.push(cur);
        }
        return merged;
      });
    }
    var width = 0;
    rows.forEach(function (r) { if (r.length > width) width = r.length; });
    if (width < 2 || rows.length < 2) return null;
    rows = rows.map(function (r) { var c = r.slice(); while (c.length < width) c.push(""); return c; });

    var first = rows[0];
    var firstHasNum = first.some(function (c) { return toNum(c) !== null; });
    var hasHeader = !firstHasNum && first.some(function (c) { return c !== "" && toNum(c) === null; });
    var headers, data;
    if (hasHeader) { headers = first.map(function (c, i) { return c || ("컬럼 " + (i + 1)); }); data = rows.slice(1); }
    else { headers = first.map(function (_, i) { return "컬럼 " + (i + 1); }); data = rows; }
    if (!data.length) return null;

    var numericCols = headers.map(function (_, i) {
      var nonEmpty = 0, nums = 0;
      data.forEach(function (r) { if (String(r[i]).trim() !== "") { nonEmpty++; if (toNum(r[i]) !== null) nums++; } });
      return nonEmpty > 0 && nums >= Math.max(1, Math.ceil(nonEmpty * 0.6));
    });

    var strongAmt = /(금액|합계|총액|지출|매출|비용|결제|수입|amount|total|cost)/i;
    var weakAmt = /(가격|단가|price)/i;
    var amtCol = -1, i;
    for (i = 0; i < headers.length; i++) if (numericCols[i] && strongAmt.test(headers[i])) { amtCol = i; break; }
    if (amtCol < 0) for (i = 0; i < headers.length; i++) if (numericCols[i] && weakAmt.test(headers[i])) { amtCol = i; break; }
    if (amtCol < 0) {
      var best = -Infinity;
      for (i = 0; i < headers.length; i++) if (numericCols[i]) { var sm = data.reduce(function (a, r) { return a + (toNum(r[i]) || 0); }, 0); if (sm > best) { best = sm; amtCol = i; } }
    }
    var nameCol = -1, nameRe = /(항목|이름|내역|상품|품목|거래처|name|item|title|제목)/i;
    for (i = 0; i < headers.length; i++) if (!numericCols[i] && nameRe.test(headers[i])) { nameCol = i; break; }
    if (nameCol < 0) for (i = 0; i < headers.length; i++) if (!numericCols[i]) { nameCol = i; break; }
    var catCol = -1, catRe = /(분류|카테고리|구분|종류|유형|type|category)/i;
    for (i = 0; i < headers.length; i++) if (i !== nameCol && catRe.test(headers[i])) { catCol = i; break; }
    var dateCol = -1, dateRe = /(날짜|일자|일시|date|날)/i;
    for (i = 0; i < headers.length; i++) if (dateRe.test(headers[i])) { dateCol = i; break; }

    var count = data.length;
    var amounts = data.map(function (r) { return amtCol >= 0 ? (toNum(r[amtCol]) || 0) : 0; });
    var total = amounts.reduce(function (a, b) { return a + b; }, 0);
    var avg = count ? total / count : 0;
    var maxIdx = 0;
    amounts.forEach(function (v, idx) { if (v > amounts[maxIdx]) maxIdx = idx; });
    var maxVal = amounts.length ? amounts[maxIdx] : 0;

    var cats = [];
    if (catCol >= 0 && amtCol >= 0) {
      var map = {};
      data.forEach(function (r, idx) { var k = r[catCol] || "(미분류)"; map[k] = (map[k] || 0) + amounts[idx]; });
      cats = Object.keys(map).map(function (k) { return { name: k, sum: map[k] }; }).sort(function (a, b) { return b.sum - a.sum; });
    }
    var dateRange = "";
    if (dateCol >= 0) {
      var ds = data.map(function (r) { return String(r[dateCol]).trim(); }).filter(Boolean);
      if (ds.length) dateRange = (ds.length > 1 && ds[0] !== ds[ds.length - 1]) ? (ds[0] + " ~ " + ds[ds.length - 1]) : ds[0];
    }

    var previewIdx = [];
    [dateCol, nameCol, catCol, amtCol].forEach(function (ix) { if (ix >= 0 && previewIdx.indexOf(ix) < 0) previewIdx.push(ix); });
    for (i = 0; i < headers.length && previewIdx.length < 5; i++) if (previewIdx.indexOf(i) < 0 && !numericCols[i]) previewIdx.push(i);
    if (!previewIdx.length) for (i = 0; i < Math.min(5, headers.length); i++) previewIdx.push(i);

    var order = data.map(function (_, idx) { return idx; });
    if (amtCol >= 0) order.sort(function (a, b) { return amounts[b] - amounts[a]; });
    var previewCols = previewIdx.map(function (ix) { return headers[ix]; });
    var previewRows = order.slice(0, 8).map(function (idx) {
      return previewIdx.map(function (ix) { return ix === amtCol ? fmtWon(amounts[idx]) : (data[idx][ix] || ""); });
    });

    var bigLabel, bigValue, stats = [], highlights = [];
    if (amtCol >= 0) {
      bigLabel = headers[amtCol] + " 합계";
      bigValue = fmtWon(total);
      stats = [
        { label: "건수", value: count + "건" },
        { label: "평균", value: fmtWon(avg) },
        { label: "최대", value: fmtWon(maxVal) },
        { label: cats.length ? "분류" : (dateRange ? "기간" : "컬럼"), value: cats.length ? (cats.length + "개") : (dateRange || (headers.length + "개")) }
      ];
      highlights.push(count + "건 · 합계 " + fmtWon(total) + " (평균 " + fmtWon(avg) + ")");
      if (cats.length) highlights.push("가장 큰 분류: " + cats[0].name + " " + fmtWon(cats[0].sum) + " (" + (total ? Math.round(cats[0].sum / total * 100) : 0) + "%)");
      if (data[maxIdx]) highlights.push("최대 항목: " + (nameCol >= 0 ? data[maxIdx][nameCol] : ("행 " + (maxIdx + 1))) + " " + fmtWon(maxVal));
      if (dateRange) highlights.push("기간: " + dateRange);
    } else {
      bigLabel = "전체 행";
      bigValue = count + "행";
      stats = [{ label: "행", value: count + "행" }, { label: "컬럼", value: headers.length + "개" }];
      highlights.push(count + "행 · " + headers.length + "개 컬럼");
      highlights.push("컬럼: " + headers.slice(0, 5).join(" · "));
    }

    var title = "표 데이터 · " + count + "행";
    var csv = toCsv(headers, data);
    var md = "# " + title + "\n\n";
    md += "- 데이터: 표 (" + count + "행 × " + headers.length + "컬럼)\n";
    md += "- " + bigLabel + ": **" + bigValue + "**\n\n";
    md += "## 핵심 요약\n" + highlights.map(function (x) { return "- " + x; }).join("\n") + "\n\n";
    if (cats.length) md += "## 분류별 합계\n" + mdTable(["분류", "금액"], cats.map(function (c) { return [c.name, fmtWon(c.sum)]; })) + "\n\n";
    md += "## 상위 항목\n" + mdTable(previewCols, previewRows) + "\n\n";
    md += "> 한 장 정리 v0.1 · 브라우저에서만 처리\n";

    return {
      kind: "table", kindLabel: kindLabelOf("table"), title: title, bigLabel: bigLabel, bigValue: bigValue,
      stats: stats, highlights: highlights, columns: previewCols, rows: previewRows.slice(0, 4),
      csv: csv, md: md, shareText: "",
      notes: ["표 " + count + "행 × " + headers.length + "컬럼을 로컬에서 정리했어요.", "금액 열: " + (amtCol >= 0 ? headers[amtCol] : "없음") + (dateRange ? " · 기간: " + dateRange : "")]
    };
  }

  /* ───────────── 영수증·거래명세서 파서 ───────────── */
  function parseReceipt(text) {
    var rawLines = String(text).replace(/\r\n?/g, "\n").split("\n").map(function (l) { return l.trim(); });
    var lines = rawLines.filter(Boolean);
    if (!lines.length) return null;
    var title = lines[0].replace(/^[#>\-\*]\s*/, "").slice(0, 60) || "영수증";
    var date = "";
    var dm = text.match(/(20\d{2})\s*[.\-\/년]\s*(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})/);
    if (dm) date = dm[1] + "-" + pad2(dm[2]) + "-" + pad2(dm[3]);
    var supplier = "";
    lines.forEach(function (l) {
      var m = l.match(/^(?:공급자|상호|가맹점|매장|상호명)\s*[:：]?\s*(.+)$/);
      if (m && !supplier) supplier = m[1].replace(/\(.*?\)/g, "").trim().slice(0, 40);
    });
    var totalRe = /(결제\s*금액|결제금액|청구\s*금액|청구금액|받을\s*금액|총\s*결제|합계\s*금액|합계금액|총\s*액|총액|합계)\s*[:：]?\s*[₩\|]?\s*([0-9][0-9,\.]*)\s*원?/;
    var total = null, totalLabel = "", vat = null, supply = null;
    lines.forEach(function (l) {
      var m = l.match(totalRe);
      if (m) { var n = toNum(m[2]); if (n != null) { total = n; totalLabel = m[1].replace(/\s+/g, " "); } }
      var mv = l.match(/(부가세|세액)\s*[:：]?\s*[₩]?\s*([0-9][0-9,\.]*)\s*원?/);
      if (mv) { var vn = toNum(mv[2]); if (vn != null) vat = vn; }
      var ms = l.match(/(공급\s*가액|공급가액)\s*[:：]?\s*[₩]?\s*([0-9][0-9,\.]*)\s*원?/);
      if (ms) { var sn = toNum(ms[2]); if (sn != null) supply = sn; }
    });

    var skipRe = /(합계|총\s*액|총액|결제|청구|받을|부가세|세액|공급\s*가액|공급가액|거래\s*일|거래일|일자|날짜|전화|TEL|FAX|사업자|등록번호|주소|대표|공급자|공급받는|영수증\s*번호|승인\s*번호|카드|현금|거스름|품목\s+수량)/i;
    var bizRe = /\d{3}\s*-\s*\d{2}\s*-\s*\d{5}/;
    var items = [];
    lines.forEach(function (l) {
      if (l === lines[0]) return;
      if (skipRe.test(l) || bizRe.test(l)) return;
      if (/^20\d{2}[.\-\/년]/.test(l)) return;
      if (/^[-=_*·•]{3,}$/.test(l)) return;
      var cleaned = l.replace(/^\d+[.)]\s*/, "");
      var parts = cleaned.split(/\s+/);
      var nums = [];
      while (parts.length > 1 && /^[₩]?[0-9][0-9,\.]*원?$/.test(parts[parts.length - 1])) nums.unshift(parts.pop());
      if (!nums.length) return;
      var name = parts.join(" ").replace(/^[·•\-\*\[\]]+|[·•\-\*\[\]]+$/g, "").trim();
      if (!name || name.length < 2) return;
      var vals = nums.map(toNum).filter(function (v) { return v != null; });
      if (!vals.length) return;
      var qty = 1, unit, amount;
      if (vals.length >= 3) { qty = vals[vals.length - 3]; unit = vals[vals.length - 2]; amount = vals[vals.length - 1]; }
      else if (vals.length === 2) {
        amount = vals[1];
        if (vals[0] > 0 && vals[0] <= 50 && amount % vals[0] === 0) { qty = vals[0]; unit = amount / vals[0]; }
        else { qty = 1; unit = vals[0]; }
      } else { amount = vals[0]; qty = 1; unit = amount; }
      if (!(amount > 0)) return;
      items.push({ name: name, qty: qty, unit: unit, amount: amount });
    });

    var itemSum = items.reduce(function (a, b) { return a + b.amount; }, 0);
    if (total == null) { if (!items.length) return null; total = itemSum; totalLabel = "합계"; }
    var totalQty = items.reduce(function (a, b) { return a + (Number(b.qty) || 0); }, 0);
    var top = items.slice().sort(function (a, b) { return b.amount - a.amount; })[0];

    var highlights = [];
    highlights.push("품목 " + items.length + "건 · 수량 " + fmtNum(totalQty) + "개 · 품목 합계 " + fmtWon(itemSum));
    if (vat != null) highlights.push("부가세 " + fmtWon(vat) + (supply != null ? " · 공급가액 " + fmtWon(supply) : ""));
    if (top) highlights.push("가장 큰 항목: " + top.name + " " + fmtWon(top.amount) + " (" + (itemSum ? Math.round(top.amount / itemSum * 100) : 0) + "%)");
    if (date || supplier) highlights.push([date ? "거래일 " + date : "", supplier ? "공급자 " + supplier : ""].filter(Boolean).join(" · "));
    highlights = highlights.slice(0, 4);

    var stats = [
      { label: "품목", value: items.length + "건" },
      { label: "수량 합계", value: fmtNum(totalQty) + "개" },
      { label: "최대 항목", value: top ? fmtWon(top.amount) : "-" },
      { label: "평균 단가", value: totalQty ? fmtWon(itemSum / totalQty) : "-" }
    ];
    var cols = ["품목", "수량", "단가", "금액"];
    var rows = items.map(function (it) { return [it.name, fmtNum(it.qty), fmtWon(it.unit), fmtWon(it.amount)]; });
    var csv = toCsv(cols, items.map(function (it) { return [it.name, it.qty, it.unit, it.amount]; }));
    var md = "# " + title + "\n\n";
    if (date) md += "- 거래일: " + date + "\n";
    if (supplier) md += "- 공급자: " + supplier + "\n";
    md += "- " + (totalLabel || "합계") + ": **" + fmtWon(total) + "**\n\n";
    md += "## 핵심 요약\n" + highlights.map(function (x) { return "- " + x; }).join("\n") + "\n\n";
    if (rows.length) md += "## 품목\n" + mdTable(cols, rows) + "\n\n";
    md += "> 한 장 정리 v0.1 · 브라우저에서만 처리\n";

    return {
      kind: "receipt", kindLabel: kindLabelOf("receipt"), title: title, bigLabel: totalLabel || "합계", bigValue: fmtWon(total),
      stats: stats, highlights: highlights, columns: cols, rows: rows.length ? rows.slice(0, 4) : [],
      csv: csv, md: md, shareText: "",
      notes: [
        "품목 " + items.length + "건을 로컬에서 읽었어요." + (items.length === 0 ? " 품목 줄을 못 찾았다면 ‘긴 텍스트’ 모드로도 볼 수 있어요." : ""),
        "숫자는 원문과 꼭 한 번 대조해 주세요."
      ]
    };
  }

  /* ───────────── 긴 텍스트 파서 ───────────── */
  var STOP_WORDS = { "그리고": 1, "하지만": 1, "그래서": 1, "또는": 1, "위해": 1, "대한": 1, "있는": 1, "있다": 1, "한다": 1, "했다": 1, "하기로": 1, "까지": 1, "부터": 1, "에서": 1, "으로": 1, "에게": 1, "오늘": 1, "내일": 1, "다음": 1, "경우": 1, "때문": 1, "관련": 1, "통해": 1, "대해": 1, "모든": 1, "각각": 1, "이번": 1, "지난": 1, "통한": 1, "위한": 1, "또": 1, "더": 1, "것": 1, "등": 1, "및": 1, "후": 1, "전": 1, "때": 1, "안": 1, "두": 1, "세": 1, "없다": 1, "아니라": 1, "그러나": 1, "또한": 1, "이후": 1, "메모": 1 };

  function parseText(text) {
    var raw = String(text).replace(/\r\n?/g, "\n").trim();
    if (!raw) return null;
    var lines = raw.split("\n").map(function (l) { return l.trim(); }).filter(Boolean);
    var firstLine = lines[0].replace(/^[#>\-\*•]\s*/, "");
    var titleIsFirst = firstLine.length <= 60;
    var title = titleIsFirst ? firstLine : "긴 텍스트 요약";

    var sentList = [];
    lines.forEach(function (l, li) {
      if (li === 0 && titleIsFirst) return;
      var isBullet = /^[#>\-\*•□○·]\s*/.test(l) || /^\d+[.)]\s*/.test(l);
      var stripped = l.replace(/^[#>\-\*•□○·]\s*/, "").replace(/^\d+[.)]\s*/, "").trim();
      var parts = stripped.split(/(?<=[.!?。])\s+/);
      parts.forEach(function (p) {
        p = p.trim();
        if (p.length >= 6) sentList.push({ text: p, isBullet: isBullet, line: li });
      });
    });
    if (!sentList.length) sentList.push({ text: raw.slice(0, 200), isBullet: false, line: 0 });

    var freq = {};
    (raw.match(/[가-힣]{2,}/g) || []).forEach(function (w) { if (!STOP_WORDS[w]) freq[w] = (freq[w] || 0) + 1; });
    var keywords = Object.keys(freq).sort(function (a, b) { return (freq[b] - freq[a]) || (b.length - a.length); }).slice(0, 5);

    var actions = [];
    sentList.forEach(function (s) {
      if (s.isBullet || /(하기로|할 것|해야|예정|필요|까지|진행한다|교체한다|유지한다|공개한다|보내야|확인하기|보완하기로)/.test(s.text)) {
        if (actions.indexOf(s.text) < 0) actions.push(s.text);
      }
    });
    actions = actions.slice(0, 8);

    var dates = [], m, dre = /(20\d{2}\s*[.\-\/년]\s*\d{1,2}\s*[.\-\/월]\s*\d{1,2}\s*일?|\d{1,2}\s*월\s*\d{1,2}\s*일)/g;
    while ((m = dre.exec(raw))) { var dv = m[0].replace(/\s+/g, " ").trim(); if (dates.indexOf(dv) < 0) dates.push(dv); }
    dates = dates.slice(0, 4);
    var amounts = [], are = /([0-9][0-9,\.]*\s*(?:만\s*원|천\s*원|억\s*원|원))/g;
    while ((m = are.exec(raw))) { var av = m[0].replace(/\s+/g, " ").trim(); if (amounts.indexOf(av) < 0) amounts.push(av); }
    amounts = amounts.slice(0, 4);

    var scored = sentList.map(function (s, idx) {
      var sc = 0;
      keywords.forEach(function (k) { if (s.text.indexOf(k) >= 0) sc += (freq[k] || 1); });
      if (s.isBullet) sc += 0.5;
      if (s.text.length >= 12 && s.text.length <= 120) sc += 0.5;
      return { idx: idx, s: s, sc: sc };
    });
    var summary = scored.slice().sort(function (a, b) { return b.sc - a.sc; }).slice(0, 3).sort(function (a, b) { return a.idx - b.idx; }).map(function (x) { return x.s.text; });
    var decisions = sentList.filter(function (s) { return /(확정|결정|합의|고정|승인)/.test(s.text) && summary.indexOf(s.text) < 0; }).map(function (s) { return s.text; }).slice(0, 2);

    var highlights = summary.concat(decisions).slice(0, 4);
    if (!highlights.length) highlights = sentList.slice(0, 3).map(function (s) { return s.text; });

    var bigLabel = actions.length ? "뽑은 할 일" : "핵심 문장";
    var bigValue = (actions.length ? actions.length : summary.length) + "개";
    var stats = [
      { label: "글자", value: fmtNum(raw.length) + "자" },
      { label: "문장", value: sentList.length + "개" },
      { label: "날짜", value: dates.length + "개" },
      { label: "금액", value: amounts.length + "개" }
    ];

    var actionOnly = actions.filter(function (a) { return summary.indexOf(a) < 0; });
    var rows = [];
    summary.slice(0, 2).forEach(function (s) { rows.push(["요약", s]); });
    actionOnly.slice(0, 2).forEach(function (a) { rows.push(["할 일", a]); });
    if (rows.length < 4) dates.slice(0, 1).forEach(function (d) { rows.push(["날짜", d]); });
    if (rows.length < 4) amounts.slice(0, 1).forEach(function (a) { rows.push(["금액", a]); });
    if (rows.length < 4) summary.slice(2, 3).forEach(function (s) { rows.push(["요약", s]); });
    if (rows.length < 4) actionOnly.slice(2).forEach(function (a) { if (rows.length < 4) rows.push(["할 일", a]); });

    var csvRows = [["제목", title]];
    summary.forEach(function (s) { csvRows.push(["요약", s]); });
    actions.forEach(function (a) { csvRows.push(["할 일", a]); });
    dates.forEach(function (d) { csvRows.push(["날짜", d]); });
    amounts.forEach(function (a) { csvRows.push(["금액", a]); });
    if (keywords.length) csvRows.push(["키워드", keywords.join(", ")]);
    var csv = toCsv(["구분", "내용"], csvRows);

    var md = "# " + title + "\n\n";
    md += "- " + bigLabel + ": **" + bigValue + "**\n\n";
    md += "## 핵심 요약\n" + summary.map(function (s) { return "- " + s; }).join("\n") + "\n\n";
    if (actions.length) md += "## 할 일\n" + actions.map(function (a) { return "- [ ] " + a; }).join("\n") + "\n\n";
    if (dates.length) md += "## 날짜\n" + dates.map(function (d) { return "- " + d; }).join("\n") + "\n\n";
    if (amounts.length) md += "## 금액\n" + amounts.map(function (a) { return "- " + a; }).join("\n") + "\n\n";
    if (keywords.length) md += "## 키워드\n" + keywords.map(function (k) { return "`" + k + "`"; }).join(" ") + "\n\n";
    md += "> 한 장 정리 v0.1 · 브라우저에서만 처리\n";

    return {
      kind: "text", kindLabel: kindLabelOf("text"), title: title, bigLabel: bigLabel, bigValue: bigValue,
      stats: stats, highlights: highlights, columns: ["구분", "내용"], rows: rows.slice(0, 4),
      csv: csv, md: md, shareText: "",
      notes: ["긴 글을 로컬 규칙으로 정리했어요. 날짜·금액·할 일은 원문과 대조해 주세요."]
    };
  }

  /* ───────────── 로컬 실행 · 결과 렌더 ───────────── */
  function scrollToResult() {
    var sec = $("#resultSection");
    if (!sec) return;
    sec.hidden = false;
    setTimeout(function () { try { sec.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {} }, 60);
  }
  function runLocal() {
    var text = $("#rawInput").value.trim();
    if (!text) { toast("먼저 내용을 붙여넣거나 샘플을 불러와 주세요."); return; }
    var mode = state.mode === "auto" ? autoDetect(text) : state.mode;
    var res = null;
    if (mode === "receipt") res = parseReceipt(text);
    else if (mode === "table") res = parseTable(text);
    else res = parseText(text);
    if (!res) {
      res = parseText(text);
      if (res) res.notes = (res.notes || []).concat(["선택한 모드로 읽지 못해 긴 텍스트로 정리했어요."]);
    }
    if (!res) { toast("정리할 내용을 찾지 못했어요."); return; }
    res.engine = "local";
    res.shareText = shareTextOf(res);
    state.result = res;
    state.engine = "local";
    renderResult();
    scrollToResult();
  }

  function renderResult() {
    var res = state.result;
    if (!res) return;
    var sec = $("#resultSection");
    sec.hidden = false;
    var meta = $("#resultKind");
    if (meta) meta.innerHTML = "<b>" + res.kindLabel + "</b> · " + todayStr();

    var card = $("#resultCard");
    card.innerHTML = "";
    card.appendChild(h("div", { class: "r-eyebrow", text: "ONE PAGE SUMMARY · " + res.kindLabel }));
    card.appendChild(h("h3", { class: "r-title", text: res.title }));
    card.appendChild(h("div", { class: "r-rule" }));
    card.appendChild(h("div", { class: "r-big-label", text: res.bigLabel }));
    card.appendChild(h("div", { class: "r-big", id: "resultBig", text: res.bigValue }));

    if (res.stats && res.stats.length) {
      var statsEl = h("div", { class: "r-stats" });
      res.stats.slice(0, 4).forEach(function (s) {
        statsEl.appendChild(h("div", { class: "r-stat" }, h("span", { text: s.label }), h("strong", { text: s.value })));
      });
      card.appendChild(statsEl);
    }
    if (res.highlights && res.highlights.length) {
      card.appendChild(h("div", { class: "r-sub-h", text: "핵심 요약" }));
      var ul = h("ul", { class: "r-highlights", id: "resultHighlights" });
      res.highlights.forEach(function (x) { ul.appendChild(h("li", { text: x })); });
      card.appendChild(ul);
    }
    if (res.columns && res.columns.length && res.rows && res.rows.length) {
      card.appendChild(h("div", { class: "r-sub-h", text: res.kind === "text" ? "요약·할 일" : "상위 항목" }));
      var numRe = /(금액|수량|단가|가격|합계|원)$/;
      var table = h("table", { class: "r-table", id: "resultTable" });
      var thead = h("thead"), trh = h("tr");
      res.columns.forEach(function (c, i) { trh.appendChild(h("th", { class: (i > 0 && numRe.test(c)) ? "num" : "", text: c })); });
      thead.appendChild(trh); table.appendChild(thead);
      var tbody = h("tbody");
      res.rows.forEach(function (r) {
        var tr = h("tr");
        res.columns.forEach(function (c, i) {
          var cls = (i > 0 && numRe.test(c)) ? "num" : "";
          tr.appendChild(h("td", { class: cls, text: r[i] == null ? "" : r[i] }));
        });
        tbody.appendChild(tr);
      });
      table.appendChild(tbody);
      card.appendChild(h("div", { class: "r-table-wrap" }, table));
    }
    var badge = h("span", { class: "engine-badge" + (res.engine === "byok" ? " byok" : ""), id: "engineBadge", text: res.engine === "byok" ? "BYOK AI 정리" : "로컬 처리 · 서버 전송 없음" });
    card.appendChild(badge);
    if (res.notes && res.notes.length) {
      card.appendChild(h("p", { class: "r-note", text: res.notes.join(" ") }));
    }
    var note = $("#resultNote");
    if (note) note.textContent = res.engine === "byok" ? "AI가 정리한 결과예요. 금액·날짜는 원문과 꼭 대조해 주세요. (BYOK 키는 이 브라우저에만)" : "입력한 내용은 이 기기 밖으로 나가지 않았어요. 아래에서 CSV·PNG 카드·MD로 저장하거나 공유하세요.";
    setHand("run");
  }

  /* ───────────── 내보내기 ───────────── */
  function actCsv() {
    if (!state.result) { toast("먼저 정리하기를 눌러 주세요."); return; }
    var name = "한장정리-" + state.result.kind + "-" + todayStr() + ".csv";
    downloadBlob(new Blob(["\uFEFF" + state.result.csv], { type: "text/csv;charset=utf-8" }), name);
    toast("CSV 파일을 저장했어요. (" + name + ")");
  }
  function actMd() {
    if (!state.result) { toast("먼저 정리하기를 눌러 주세요."); return; }
    var name = "한장정리-" + state.result.kind + "-" + todayStr() + ".md";
    downloadBlob(new Blob([state.result.md], { type: "text/markdown;charset=utf-8" }), name);
    toast("MD 파일을 저장했어요. (" + name + ")");
  }

  /* ───────────── PNG 한 장 카드 (1080 × 1350) ───────────── */
  function fitCanvas(g, text, maxW) {
    text = String(text == null ? "" : text);
    if (g.measureText(text).width <= maxW) return text;
    var t = text;
    while (t.length > 1 && g.measureText(t + "…").width > maxW) t = t.slice(0, -1);
    return t + "…";
  }
  function wrapCanvas(g, text, maxW, maxLines) {
    text = String(text == null ? "" : text).replace(/\s+/g, " ").trim();
    var lines = [], cur = "", truncated = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (g.measureText(cur + ch).width <= maxW) { cur += ch; continue; }
      if (lines.length === maxLines - 1) { truncated = true; break; }
      if (cur) {
        var sp = cur.lastIndexOf(" ");
        if (sp > 0 && ch !== " ") { lines.push(cur.slice(0, sp)); cur = cur.slice(sp + 1) + ch; }
        else { lines.push(cur); cur = ch === " " ? "" : ch; }
      } else { cur = ch; }
    }
    if (!truncated) {
      if (cur && lines.length < maxLines) lines.push(cur);
      else if (cur) truncated = true;
    }
    if (truncated && lines.length) {
      var last = lines[lines.length - 1];
      while (last.length > 1 && g.measureText(last + "…").width > maxW) last = last.slice(0, -1);
      lines[lines.length - 1] = last + "…";
    }
    return lines.length ? lines : [""];
  }
  function drawCell(g, text, x, baseline, w, alignRight, header) {
    var t = fitCanvas(g, text, w - 12);
    g.textAlign = alignRight ? "right" : "left";
    g.fillText(t, alignRight ? x + w - 8 : x, baseline);
    g.textAlign = "left";
  }
  async function buildCardCanvas(res) {
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) {}
    var W = 1080, H = 1350;
    var c = document.createElement("canvas"); c.width = W; c.height = H;
    var g = c.getContext("2d");
    var X = 84, R = W - 84, MAXW = R - X;
    // 종이 바탕 + 도트 그레인
    g.fillStyle = "#FAF7F0"; g.fillRect(0, 0, W, H);
    g.fillStyle = "rgba(27,58,49,0.055)";
    for (var yy = 36; yy < H; yy += 36) for (var xx = 36; xx < W; xx += 36) { g.beginPath(); g.arc(xx, yy, 1.5, 0, Math.PI * 2); g.fill(); }
    // 상단 헤어라인
    g.strokeStyle = "#DCD3C1"; g.lineWidth = 2; g.beginPath(); g.moveTo(X, 84); g.lineTo(R, 84); g.stroke();
    // 아이브로
    g.fillStyle = "#B4552E"; g.font = '600 25px "Pretendard", "Noto Sans KR", sans-serif';
    try { g.letterSpacing = "4px"; } catch (e) {}
    g.fillText("ONE PAGE SUMMARY · 한 장 정리", X, 136);
    try { g.letterSpacing = "0px"; } catch (e) {}
    // 제목
    g.fillStyle = "#1B3A31"; g.font = '900 60px "Noto Serif KR", Georgia, serif';
    var y = 214;
    var titleLines = wrapCanvas(g, res.title, MAXW, 2);
    titleLines.forEach(function (l) { g.fillText(l, X, y); y += 72; });
    y += 4;
    // 테라코타 룰
    g.fillStyle = "#B4552E"; g.fillRect(X, y, 96, 6); y += 46;
    // 큰 숫자
    g.fillStyle = "#736B5E"; g.font = '500 27px "Pretendard", "Noto Sans KR", sans-serif';
    g.fillText(fitCanvas(g, res.bigLabel, MAXW), X, y); y += 16;
    var bigSize = 104; g.font = '900 ' + bigSize + 'px "Noto Serif KR", Georgia, serif';
    while (g.measureText(res.bigValue).width > MAXW && bigSize > 46) { bigSize -= 4; g.font = '900 ' + bigSize + 'px "Noto Serif KR", Georgia, serif'; }
    g.fillStyle = "#1B3A31"; g.fillText(res.bigValue, X, y + bigSize * 0.84); y += bigSize * 0.84 + 36;
    // 스탯 2×2
    var stats = (res.stats || []).slice(0, 4);
    if (stats.length) {
      var colW = MAXW / 2;
      stats.forEach(function (s, i) {
        var cx = X + (i % 2) * colW;
        var cy = y + Math.floor(i / 2) * 104;
        g.strokeStyle = "#ECE5D7"; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + colW - 28, cy); g.stroke();
        g.fillStyle = "#736B5E"; g.font = '500 23px "Pretendard", "Noto Sans KR", sans-serif';
        g.fillText(fitCanvas(g, s.label, colW - 36), cx, cy + 36);
        g.fillStyle = "#1B3A31"; g.font = '700 36px "Noto Serif KR", Georgia, serif';
        g.fillText(fitCanvas(g, s.value, colW - 36), cx, cy + 84);
      });
      y += Math.ceil(stats.length / 2) * 104 + 34;
    }
    // 핵심 요약
    g.fillStyle = "#B4552E"; g.font = '600 21px "Pretendard", "Noto Sans KR", sans-serif';
    try { g.letterSpacing = "3px"; } catch (e) {}
    g.fillText("핵심 요약", X, y);
    try { g.letterSpacing = "0px"; } catch (e) {}
    y += 16;
    var hl = (res.highlights || []).slice(0, 3);
    for (var i = 0; i < hl.length; i++) {
      var lines = wrapCanvas(g, hl[i], MAXW - 30, 2);
      g.fillStyle = "#B4552E"; g.beginPath(); g.arc(X + 6, y + 14, 4.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#2A2925"; g.font = '400 28px "Pretendard", "Noto Sans KR", sans-serif';
      lines.forEach(function (ln) { g.fillText(ln, X + 28, y + 24); y += 42; });
      y += 12;
      if (y > 1000) break;
    }
    // 미니 표 (공간이 남을 때)
    var cols = res.columns || [], rows = (res.rows || []).slice(0, 4);
    if (cols.length && rows.length && y <= 1090) {
      y += 6;
      g.strokeStyle = "#1B3A31"; g.lineWidth = 2; g.beginPath(); g.moveTo(X, y); g.lineTo(R, y); g.stroke();
      y += 32;
      var n = cols.length;
      var widths;
      if (n === 2) widths = [MAXW * 0.30, MAXW * 0.70];
      else if (n === 3) widths = [MAXW * 0.44, MAXW * 0.22, MAXW * 0.34];
      else widths = cols.map(function (_, ix) { return ix === 0 ? MAXW * 0.36 : (MAXW * 0.64) / (n - 1); });
      var numRe = /(금액|수량|단가|가격|합계|원)$/;
      g.font = '600 21px "Pretendard", "Noto Sans KR", sans-serif'; g.fillStyle = "#736B5E";
      var cx = X;
      cols.forEach(function (cc, ix) {
        var ar = ix > 0 && n <= 4 && numRe.test(cc);
        drawCell(g, cc, cx, y, widths[ix], ar, true); cx += widths[ix];
      });
      y += 22;
      g.strokeStyle = "#DCD3C1"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X, y); g.lineTo(R, y); g.stroke();
      for (var ri = 0; ri < rows.length; ri++) {
        if (y + 50 > 1244) break;
        g.font = '500 24px "Pretendard", "Noto Sans KR", sans-serif'; g.fillStyle = "#2A2925";
        cx = X;
        var row = rows[ri];
        for (var ci = 0; ci < cols.length; ci++) {
          var ar2 = ci > 0 && n <= 4 && numRe.test(cols[ci]);
          drawCell(g, row[ci] == null ? "" : String(row[ci]), cx, y + 33, widths[ci], ar2, false);
          cx += widths[ci];
        }
        y += 52;
        g.strokeStyle = "#ECE5D7"; g.lineWidth = 1; g.beginPath(); g.moveTo(X, y - 8); g.lineTo(R, y - 8); g.stroke();
      }
    }
    // 푸터
    g.strokeStyle = "#DCD3C1"; g.lineWidth = 2; g.beginPath(); g.moveTo(X, 1272); g.lineTo(R, 1272); g.stroke();
    g.fillStyle = "#736B5E"; g.font = '500 22px "Pretendard", "Noto Sans KR", sans-serif';
    g.fillText("한 장 정리 · 무료 마이크로 툴 v0.1 · 브라우저에서만 처리", X, 1314);
    g.textAlign = "right"; g.fillText(todayDot(), R, 1314); g.textAlign = "left";
    return c;
  }
  async function actPng() {
    if (!state.result) { toast("먼저 정리하기를 눌러 주세요."); return; }
    try {
      var c = await buildCardCanvas(state.result);
      c.toBlob(function (blob) {
        if (!blob) { toast("이미지를 만들지 못했어요."); return; }
        var filename = "한장정리-카드-" + state.result.kind + "-" + todayStr() + ".png";
        var url = URL.createObjectURL(blob);
        openImageSheet(url, filename, blob);
        toast("한 장 요약 카드를 만들었어요.");
      }, "image/png");
    } catch (e) { toast("카드 생성 실패: " + (e && e.message || e)); }
  }
  async function actShare() {
    if (!state.result) { toast("먼저 정리하기를 눌러 주세요."); return; }
    var res = state.result;
    var text = res.shareText || shareTextOf(res);
    if (typeof navigator !== "undefined" && navigator.canShare && typeof File !== "undefined") {
      try {
        var c = await buildCardCanvas(res);
        var blob = await new Promise(function (resolve) { c.toBlob(resolve, "image/png"); });
        var f = new File([blob], "한장정리-카드.png", { type: "image/png" });
        if (navigator.canShare({ files: [f] })) {
          await navigator.share({ title: "한 장 정리 · " + res.title, text: text, files: [f] });
          toast("공유했어요."); return;
        }
      } catch (e) { if (e && e.name === "AbortError") return; }
    }
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try { await navigator.share({ title: "한 장 정리 · " + res.title, text: text + "\n\n" + PAGE_URL }); toast("공유했어요."); return; }
      catch (e) { if (e && e.name === "AbortError") return; }
    }
    openTextSheet("공유하기", text + "\n\n" + PAGE_URL, "이 브라우저에서는 공유 API를 쓸 수 없어요. 아래 글을 복사해서 보내 보세요.");
  }

  /* ───────────── BYOK AI (선택) ───────────── */
  var AI_PROMPT = [
    "당신은 영수증·거래명세서·표 데이터·회의 메모를 정리하는 도우미입니다. 아래 입력을 읽고 한국어 JSON만 출력하세요.",
    "스키마:",
    '{"kind":"receipt|table|text","title":"문서 제목","bigLabel":"핵심 숫자 이름","bigValue":"예: 94,364원","stats":[{"label":"..","value":".."}],"highlights":["핵심 3~4줄"],"columns":["컬럼1","컬럼2"],"rows":[["셀","셀"]],"notes":["메모"]}',
    "규칙: 숫자는 입력에 있는 값만 사용하고 절대 지어내지 마세요. rows는 핵심 행 최대 8개. 표·영수증이면 실제 컬럼과 행, 긴 텍스트면 columns는 [\"구분\",\"내용\"]으로 요약·할 일을 rows에 넣으세요. stats는 최대 4개. bigValue는 숫자 금액이면 천 단위 콤마+'원'으로 쓰세요. JSON 외의 문장은 쓰지 마세요.",
    "입력:",
    "<<<",
    "{{INPUT}}",
    ">>>"
  ].join("\n");

  function parseAiJson(txt) {
    var t = String(txt || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim();
    var s = t.indexOf("{"), e = t.lastIndexOf("}");
    if (s >= 0 && e > s) t = t.slice(s, e + 1);
    return JSON.parse(t);
  }
  function resultFromAi(obj, hint) {
    var kind = (obj.kind === "receipt" || obj.kind === "table" || obj.kind === "text") ? obj.kind : (hint || "text");
    var columns = Array.isArray(obj.columns) ? obj.columns.map(String) : [];
    var rawRows = Array.isArray(obj.rows) ? obj.rows.map(function (r) { return Array.isArray(r) ? r.map(function (v) { return String(v == null ? "" : v); }) : [String(r)]; }) : [];
    var width = columns.length;
    rawRows.forEach(function (r) { if (r.length > width) width = r.length; });
    if (!width) width = 2;
    if (!columns.length) { columns = []; for (var k = 0; k < width; k++) columns.push("컬럼 " + (k + 1)); }
    var rows = rawRows.map(function (r) { var c = r.slice(); while (c.length < columns.length) c.push(""); return c; });
    var stats = (Array.isArray(obj.stats) ? obj.stats : []).slice(0, 4).map(function (s) { return { label: String(s && s.label || ""), value: String(s && s.value || "") }; });
    var highlights = (Array.isArray(obj.highlights) ? obj.highlights : []).slice(0, 4).map(String);
    var notes = (Array.isArray(obj.notes) ? obj.notes : []).slice(0, 3).map(String);
    notes.push("BYOK AI가 정리했어요. 금액·날짜는 원문과 꼭 대조해 주세요.");
    var title = String(obj.title || "한 장 정리");
    var bigLabel = String(obj.bigLabel || "핵심");
    var bigValue = String(obj.bigValue || "-");
    var csv = toCsv(columns, rows);
    var md = "# " + title + "\n\n- " + bigLabel + ": **" + bigValue + "**\n\n## 핵심 요약\n" + highlights.map(function (x) { return "- " + x; }).join("\n") + "\n\n";
    if (rows.length) md += "## 상위 항목\n" + mdTable(columns, rows) + "\n\n";
    md += "> 한 장 정리 v0.1 · BYOK AI 정리 · 원문 대조 필요\n";
    var res = {
      kind: kind, kindLabel: kindLabelOf(kind), title: title, bigLabel: bigLabel, bigValue: bigValue,
      stats: stats, highlights: highlights, columns: columns, rows: rows.slice(0, 4),
      csv: csv, md: md, engine: "byok", notes: notes
    };
    res.shareText = shareTextOf(res);
    return res;
  }
  function aiHeaders(kind) {
    if (kind === "receipt") return "영수증";
    if (kind === "table") return "표 데이터";
    return "긴 텍스트";
  }
  async function callGemini(b, prompt, img) {
    var model = b.model || "gemini-2.0-flash";
    var parts = [{ text: prompt }];
    if (img) parts.push({ inline_data: { mime_type: img.mime, data: img.data } });
    var r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(b.key), {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: parts }], generationConfig: { temperature: 0.2, responseMimeType: "application/json" } })
    });
    var data = await r.json().catch(function () { return {}; });
    if (!r.ok) throw new Error((data && data.error && data.error.message) || ("HTTP " + r.status));
    var cand = data.candidates && data.candidates[0];
    var t = cand && cand.content && cand.content.parts ? cand.content.parts.map(function (p) { return p.text || ""; }).join("") : "";
    if (!t) throw new Error("응답이 비어 있어요.");
    return t;
  }
  async function callOpenAI(b, prompt, img) {
    var model = b.model || "gpt-4o-mini";
    var userContent = img
      ? [{ type: "text", text: prompt }, { type: "image_url", image_url: { url: "data:" + img.mime + ";base64," + img.data } }]
      : prompt;
    var r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + b.key },
      body: JSON.stringify({
        model: model, temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [{ role: "system", content: "한국어 JSON만 출력합니다." }, { role: "user", content: userContent }]
      })
    });
    var data = await r.json().catch(function () { return {}; });
    if (!r.ok) throw new Error((data && data.error && data.error.message) || ("HTTP " + r.status));
    var t = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!t) throw new Error("응답이 비어 있어요.");
    return t;
  }
  function setBusy(on, msg) {
    state.busy = on;
    var btn = $("#aiBtn"), run = $("#runBtn");
    if (btn) { btn.disabled = on; btn.textContent = on ? (msg || "정리하는 중…") : "AI로 정리하기 (BYOK)"; }
    if (run) run.disabled = on;
  }
  async function runAI() {
    var b = state.byok;
    if (!b || !b.key) { openByokSheet(); return; }
    var text = $("#rawInput").value.trim();
    var img = state.pendingImage;
    if (!text && !img) { toast("먼저 내용을 붙여넣거나 이미지를 불러와 주세요."); return; }
    if (state.busy) return;
    setBusy(true, "AI가 정리하는 중…");
    try {
      var prompt = AI_PROMPT.replace("{{INPUT}}", text ? text.slice(0, 12000) : "(첨부한 이미지의 내용을 읽어 주세요)");
      var out = b.provider === "openai" ? await callOpenAI(b, prompt, img) : await callGemini(b, prompt, img);
      var obj = parseAiJson(out);
      var res = resultFromAi(obj, state.mode === "auto" ? undefined : state.mode);
      state.result = res;
      state.engine = "byok";
      renderResult();
      scrollToResult();
      toast("AI로 정리했어요. 숫자는 원문과 대조해 주세요.");
    } catch (e) {
      toast("AI 정리에 실패했어요: " + (e && e.message ? e.message : e));
    } finally {
      setBusy(false);
    }
  }

  function openByokSheet() {
    var cur = state.byok || { provider: "gemini", key: "", model: "", persist: false };
    var sel = h("select", { class: "inp sel", id: "byokProvider" });
    [{ v: "gemini", t: "Google Gemini (무료 티어 키 사용 가능)" }, { v: "openai", t: "OpenAI" }].forEach(function (o) {
      var op = h("option", { value: o.v, text: o.t }); if (cur.provider === o.v) op.selected = true; sel.appendChild(op);
    });
    var keyInp = h("input", { class: "inp", id: "byokKey", type: "password", autocomplete: "off", spellcheck: "false", placeholder: "내 API 키를 붙여넣으세요", value: cur.key || "" });
    var modelInp = h("input", { class: "inp", id: "byokModel", type: "text", autocomplete: "off", spellcheck: "false", placeholder: "비워 두면 기본 모델 (gemini-2.0-flash / gpt-4o-mini)", value: cur.model || "" });
    var chk = h("input", { type: "checkbox", id: "byokPersist" }); chk.checked = !!cur.persist;
    var persistLabel = h("label", { class: "byok-check", for: "byokPersist" }, chk, h("span", { text: "이 기기에 키 저장 (끄면 이 탭을 닫을 때 사라져요)" }));

    function collect() { return { provider: sel.value, key: keyInp.value.trim(), model: modelInp.value.trim(), persist: chk.checked }; }
    var saveBtn = h("button", { type: "button", class: "btn primary", id: "byokSave", text: "저장하고 돌아가기" });
    saveBtn.addEventListener("click", function () {
      var o = collect();
      if (!o.key) { toast("API 키를 넣어 주세요."); return; }
      saveByok(o, o.persist);
      closeSheet();
      toast(o.persist ? "BYOK 키를 이 기기에 저장했어요." : "BYOK 키를 이 탭에서만 쓰도록 저장했어요.");
      if (state.pendingImage) { toast("이제 [AI로 정리하기]로 이미지를 읽을 수 있어요."); }
    });
    var clearBtn = h("button", { type: "button", class: "btn ghost", id: "byokClear", text: "키 지우기" });
    clearBtn.addEventListener("click", function () { saveByok(null, false); closeSheet(); toast("저장된 시크릿 키를 지웠어요."); });
    var closeBtn = h("button", { type: "button", class: "btn ghost", text: "닫기" });
    closeBtn.addEventListener("click", closeSheet);

    openSheet(h("div", null,
      sheetHeader("AI 설정 (BYOK · 선택)"),
      h("p", { class: "mini-note", style: "margin:0 0 6px", text: "기본은 100% 로컬 파싱이라 아무것도 전송하지 않아요. AI 정리를 쓸 때만 내 키로 Gemini·OpenAI에 요청합니다." }),
      h("div", { class: "field" }, h("label", { class: "f-label", for: "byokProvider", text: "제공자" }), sel),
      h("div", { class: "field" }, h("label", { class: "f-label", for: "byokKey", text: "API 키 (내 키)" }), keyInp,
        h("span", { class: "f-hint", text: "키는 이 브라우저에만 보관되고, 어떤 서버로도 따로 보내지 않아요. 공용 기기에서는 ‘이 기기에 키 저장’을 끄세요." })),
      h("div", { class: "field" }, h("label", { class: "f-label", for: "byokModel", text: "모델 (선택)" }), modelInp,
        h("span", { class: "f-hint", text: "Gemini 기본 gemini-2.0-flash · OpenAI 기본 gpt-4o-mini" })),
      persistLabel,
      h("div", { class: "sheet-actions" }, saveBtn, clearBtn),
      h("div", { class: "sheet-actions", style: "grid-template-columns:1fr" }, closeBtn)
    ));
  }

  /* ───────────── 시트: 샘플 목록 ───────────── */
  function openSampleSheet() {
    var list = h("div", { class: "sheet-list", id: "sampleSheetList" });
    [["receipt", "01"], ["table", "02"], ["text", "03"]].forEach(function (pair) {
      var s = SAMPLES[pair[0]];
      var b = h("button", { type: "button", class: "sheet-item", "data-sample": pair[0] },
        h("span", null, h("b", { text: pair[1] + " · " + s.name }), h("br"), h("small", { class: "si-meta", text: s.sub })),
        h("span", { class: "si-meta", text: "불러오기 →" }));
      b.addEventListener("click", function () { closeSheet(); loadSample(pair[0], true); });
      list.appendChild(b);
    });
    openSheet(h("div", null, sheetHeader("샘플 데이터 3종"),
      h("p", { class: "mini-note", style: "margin:0 0 8px", text: "누르면 예시 데이터가 입력칸에 채워지고 바로 한 장 요약을 만들어요." }),
      list));
  }

  function loadSample(key, autoRun) {
    var s = SAMPLES[key];
    if (!s) return;
    $("#rawInput").value = s.text;
    state.pendingImage = null;
    setMode("auto");
    var fi = $("#fileInfo"); if (fi) fi.textContent = "샘플: " + s.name + " (" + s.text.length + "자)";
    updateEngineUI();
    if (autoRun) runLocal();
    else toast(s.name + "을 불러왔어요.");
  }

  /* ───────────── 핸드바 · 모드 · 엔진 UI ───────────── */
  function buildHandbar() {
    var row = $("#handRow"); if (!row) return;
    row.innerHTML = "";
    var items = [
      { k: "input", t: "새로 정리", i: ICONS.input },
      { k: "samples", t: "샘플 3종", i: ICONS.samples },
      { k: "ai", t: "AI 설정", i: ICONS.ai },
      { k: "run", t: "정리하기", i: ICONS.run },
      { k: "share", t: "공유", i: ICONS.share }
    ];
    items.forEach(function (it) {
      var b = h("button", { type: "button", class: "hand-btn", "data-hand": it.k, "aria-label": it.t, html: it.i + "<span>" + it.t + "</span>" });
      b.addEventListener("click", function () { onHand(it.k); });
      row.appendChild(b);
    });
  }
  function setHand(k) {
    $$("#handRow .hand-btn").forEach(function (b) { b.classList.toggle("active", b.getAttribute("data-hand") === k); });
  }
  function onHand(k) {
    if (k === "input") {
      closeSheet(); setHand("input");
      var el = $("#inputSection"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(function () { try { $("#rawInput").focus(); } catch (e) {} }, 250);
    } else if (k === "samples") { openSampleSheet(); }
    else if (k === "ai") { openByokSheet(); }
    else if (k === "run") { runLocal(); }
    else if (k === "share") { actShare(); }
  }
  function setMode(m) {
    state.mode = m;
    $$("#modeSeg .seg-btn").forEach(function (b) {
      var on = b.getAttribute("data-mode") === m;
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function updateEngineUI() {
    var ai = aiReady();
    var aiBtn = $("#aiBtn");
    if (aiBtn) {
      aiBtn.hidden = !ai;
      aiBtn.textContent = state.pendingImage ? "AI로 이미지 읽기 (BYOK)" : "AI로 정리하기 (BYOK)";
    }
    var note = $("#engineNote");
    if (note) {
      if (ai) note.innerHTML = "지금 엔진: <b>로컬 파싱</b>(기본) + <b>BYOK AI</b> 사용 가능 — AI 버튼을 누를 때만 내 키의 서비스로 전송돼요.";
      else if (state.pendingImage) note.innerHTML = "이미지가 준비됐어요. 하단 <b>AI 설정</b>에서 내 키(BYOK)를 넣으면 이미지를 정리할 수 있어요. (또는 글자를 붙여넣기)";
      else note.innerHTML = "지금 엔진: <b>로컬 파싱</b> — 입력한 내용은 이 기기 밖으로 나가지 않아요.";
    }
  }

  /* ───────────── 파일 · 이벤트 · 부팅 ───────────── */
  function bindFile() {
    var input = $("#fileInput"), btn = $("#fileBtn");
    if (btn) btn.addEventListener("click", function () { input.click(); });
    input.addEventListener("change", function () {
      var f = this.files && this.files[0];
      this.value = "";
      if (!f) return;
      if (/^image\//.test(f.type)) {
        if (f.size > 6 * 1024 * 1024) { toast("이미지는 6MB 이하만 올릴 수 있어요."); return; }
        var fr = new FileReader();
        fr.onload = function () {
          var dataUrl = String(fr.result || "");
          var comma = dataUrl.indexOf(",");
          state.pendingImage = { name: f.name, mime: f.type, data: dataUrl.slice(comma + 1), dataUrl: dataUrl };
          $("#fileInfo").textContent = "이미지: " + f.name + " (" + Math.round(f.size / 1024) + "KB)" + (aiReady() ? " — [AI로 이미지 읽기]를 누르세요." : " — AI 설정(BYOK)이 필요해요.");
          updateEngineUI();
          toast(aiReady() ? "이미지를 불러왔어요. AI 버튼을 눌러 주세요." : "이미지를 불러왔어요. AI 설정(BYOK)을 하거나 글자를 붙여넣어 주세요.");
        };
        fr.readAsDataURL(f);
        return;
      }
      var fr2 = new FileReader();
      fr2.onload = function () {
        var txt = String(fr2.result || "");
        $("#rawInput").value = txt;
        state.pendingImage = null;
        $("#fileInfo").textContent = "파일 불러옴: " + f.name + " (" + fmtNum(txt.length) + "자)";
        updateEngineUI();
        toast("파일을 불러왔어요. [한 장으로 정리하기]를 눌러 주세요.");
      };
      fr2.readAsText(f, "utf-8");
    });
  }

  var deferredInstall = null;
  function bindPwa() {
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault(); deferredInstall = e;
      var b = $("#installBtn"); if (b) b.hidden = false;
    });
    var ib = $("#installBtn");
    if (ib) ib.addEventListener("click", async function () {
      if (!deferredInstall) { toast("브라우저 메뉴의 ‘홈 화면에 추가’를 이용해 주세요."); return; }
      try { deferredInstall.prompt(); await deferredInstall.userChoice; } catch (e) {}
      deferredInstall = null; ib.hidden = true;
    });
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").then(function () {
          return navigator.serviceWorker.ready;
        }).then(function () {
          var badge = $("#offlineBadge"); if (badge) badge.hidden = false;
        }).catch(function () {});
      });
    }
  }

  function boot() {
    buildHandbar();
    setHand("input");
    state.byok = getByok();
    updateEngineUI();
    bindFile();
    bindPwa();
    $$("#sampleChips .sample-btn").forEach(function (b) {
      b.addEventListener("click", function () { loadSample(b.getAttribute("data-sample"), true); });
    });
    $$("#modeSeg .seg-btn").forEach(function (b) {
      b.addEventListener("click", function () { setMode(b.getAttribute("data-mode")); });
    });
    $("#runBtn").addEventListener("click", runLocal);
    $("#aiBtn").addEventListener("click", runAI);
    $("#act-csv").addEventListener("click", actCsv);
    $("#act-png").addEventListener("click", actPng);
    $("#act-md").addEventListener("click", actMd);
    $("#act-share").addEventListener("click", actShare);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
