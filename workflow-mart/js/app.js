/* 오이 워크플로 마트 — 정적 단일 페이지 (의존성 0, 외부 요청 0: 같은 저장소의 JSON만 읽음) */
(function () {
  "use strict";

  var REPO_BASE = "https://github.com/HyunSeok1220/korean-name-hangul-studio";
  var PAGE_URL = "https://hyunseok1220.github.io/korean-name-hangul-studio/workflow-mart/";
  var GUIDE_KEY = "oiwm_guide_v1";

  var ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5"/><path d="M6 9.5V20h12V9.5"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6.5" height="6.5" rx="1.4"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.4"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.4"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.4"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v15H7.5A2.5 2.5 0 0 0 5 20.5z"/><path d="M5 18V5.5"/><path d="M9 7.5h6M9 11h6"/></svg>',
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M14 7l3 3"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11"/><path d="M7.5 11 12 15.5 16.5 11"/><path d="M5 19.5h14"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.2"/><circle cx="17.5" cy="5.5" r="2.2"/><circle cx="17.5" cy="18.5" r="2.2"/><path d="M8 11l7.5-4.5M8 13l7.5 4.5"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 5 7.5 12l7 7"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 5h6v6"/><path d="M19 5l-8 8"/><path d="M11 6H6a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-5"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
  };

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

  /* ───────────── 상태 ───────────── */
  var state = { index: null, loaded: false, error: null, cache: {} };

  function loadIndex() {
    if (state.loaded) return Promise.resolve(state.index);
    return fetch("templates/index.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) { state.index = j; state.loaded = true; return j; })
      .catch(function (e) { state.error = String(e && e.message || e); throw e; });
  }
  function loadTemplate(t) {
    if (state.cache[t.id]) return Promise.resolve(state.cache[t.id]);
    return fetch("templates/" + t.file, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.text();
    }).then(function (txt) { state.cache[t.id] = txt; return txt; });
  }
  function templateUrl(t) { return PAGE_URL + "#/t/" + t.id; }
  function byId(id) {
    var arr = (state.index && state.index.templates) || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  /* ───────────── 토스트 · 시트 ───────────── */
  var toastTimer = null;
  function toast(msg) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2400);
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

  /* ───────────── 복사 · 다운로드 · 공유 ───────────── */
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
  async function quickShare(title, text, url) {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try { await navigator.share({ title: title, text: text, url: url }); toast("공유했어요."); return; } catch (e) { if (e && e.name === "AbortError") return; }
    }
    openTextSheet("공유하기", text + (url ? "\n\n" + url : ""), "이 브라우저에서는 공유 API를 쓸 수 없어요. 아래 글을 복사해서 보내 보세요.");
  }
  async function actCopyJson(t, btn) {
    try {
      var txt = await loadTemplate(t);
      var ok = await copyText(txt);
      if (ok) { toast(t.name.split("—")[0].trim() + " JSON을 복사했어요."); if (btn) flash(btn, "복사됨"); }
      else openTextSheet("JSON 직접 복사", txt, "브라우저가 클립보드를 막고 있어요. 아래에서 전체 선택 후 복사해 주세요.");
    } catch (e) { toast("JSON을 불러오지 못했어요: " + (e.message || e)); }
  }
  async function actDownloadJson(t) {
    try {
      var txt = await loadTemplate(t);
      downloadBlob(new Blob([txt], { type: "application/json;charset=utf-8" }), "oi-workflow-" + t.file);
      toast("JSON 파일을 저장했어요. (" + t.file + ")");
    } catch (e) { toast("JSON을 불러오지 못했어요: " + (e.message || e)); }
  }
  async function actShareJson(t) {
    try {
      var txt = await loadTemplate(t);
      var title = "오이 워크플로 마트 · " + t.name;
      var text = t.short + "\n\n" + title + " (무료 n8n 템플릿)";
      if (typeof navigator !== "undefined" && navigator.canShare && typeof File !== "undefined") {
        try {
          var f = new File([txt], "oi-workflow-" + t.file, { type: "application/json" });
          if (navigator.canShare({ files: [f] })) { await navigator.share({ title: title, text: text, url: templateUrl(t), files: [f] }); toast("공유했어요."); return; }
        } catch (e) { if (e && e.name === "AbortError") return; }
      }
      await quickShare(title, text, templateUrl(t));
    } catch (e) { toast("공유를 준비하지 못했어요: " + (e.message || e)); }
  }
  function flash(btn, label) {
    var old = btn.getAttribute("data-old") || btn.innerHTML;
    btn.setAttribute("data-old", old);
    btn.innerHTML = ICONS.check + "<span>" + label + "</span>";
    setTimeout(function () { btn.innerHTML = old; }, 1400);
  }

  /* ───────────── 원핸드 바 ───────────── */
  function buildHandbar() {
    var row = $("#handRow");
    if (!row) return;
    row.innerHTML = "";
    var items = [
      { k: "home", t: "홈", i: ICONS.home, href: "#/" },
      { k: "templates", t: "템플릿", i: ICONS.grid, href: "#/" },
      { k: "guide", t: "5분 설치", i: ICONS.book, href: "#/guide" },
      { k: "request", t: "템플릿 요청", i: ICONS.pen, href: "#/request" }
    ];
    items.forEach(function (it) {
      var a = h("a", { class: "hand-btn", href: it.href, "data-hand": it.k, "aria-label": it.t, html: it.i + "<span>" + it.t + "</span>" });
      a.addEventListener("click", function (e) {
        if (it.k === "templates") { e.preventDefault(); onHand("templates"); }
        else if (it.k === "home") { e.preventDefault(); onHand("home"); }
      });
      row.appendChild(a);
    });
  }
  function setActiveHand(k) {
    $$("#handRow .hand-btn").forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("data-hand") === k);
      if (a.getAttribute("data-hand") === k) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }
  function onHand(k) {
    if (k === "home") { closeSheet(); if (location.hash === "#/" || location.hash === "") { render(); window.scrollTo({ top: 0, behavior: "smooth" }); } else location.hash = "#/"; }
    else if (k === "templates") {
      closeSheet();
      var go = function () { var el = document.getElementById("templates"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); };
      if (location.hash === "#/" || location.hash === "") go(); else { location.hash = "#/"; setTimeout(go, 80); }
    }
    else if (k === "guide") { closeSheet(); location.hash = "#/guide"; }
    else if (k === "request") { closeSheet(); location.hash = "#/request"; }
  }

  /* ───────────── 뷰: 홈 ───────────── */
  function renderHome() {
    setActiveHand("home");
    var app = $("#app");
    app.innerHTML = "";
    var idx = state.index;
    var sec = h("section", { class: "shell" });

    // 마스트헤드
    sec.appendChild(h("header", { class: "masthead" },
      h("div", { class: "mast-rule" }),
      h("div", { class: "mast-top" },
        h("div", { class: "eyebrow", text: "OI WORKFLOW MART · 무료 스타터 v0.1" }),
        h("div", { class: "mast-right", text: "2026 · SEOUL" })),
      h("h1", { class: "mast-title", html: "반복 업무는,<br><em>오이가 접어 둡니다.</em>" }),
      h("p", { class: "mast-lede", html: "한국 소상공인·1인 사업자를 위한 <b>n8n 자동화 스타터 템플릿 3종</b>. 설치는 5분, 사용료는 0원, 가입도 없습니다. JSON을 받아 내 n8n에 import 해서 바로 쓰세요." }),
      h("div", { class: "mast-stats" },
        h("div", { class: "mast-stat" }, h("strong", { text: pad2(idx.templates.length) }), h("span", { text: "무료 템플릿" })),
        h("div", { class: "mast-stat" }, h("strong", { text: "05분" }), h("span", { text: "설치 가이드" })),
        h("div", { class: "mast-stat" }, h("strong", { text: "₩0" }), h("span", { text: "사용료 · 결제 없음" })),
        h("div", { class: "mast-stat" }, h("strong", { text: "100%" }), h("span", { text: "오리지널 · 출처 표기" }))),
      h("div", { class: "notice" },
        h("p", { html: "<b>면책 전 무료 공개 버전</b> — 이 페이지에는 결제 버튼·가격표·광고·제휴 링크가 없습니다. 모든 템플릿은 무료로 받아 <b>내 n8n 계정 안에서</b> 실행됩니다." }),
        h("small", { text: "템플릿은 사용자 본인의 n8n·Google·텔레그램 계정에서만 동작하며, 오이는 어떤 데이터도 받지 않습니다." }))
    ));

    // 템플릿 섹션
    var tplSec = h("div", { class: "section", id: "templates" });
    tplSec.appendChild(h("div", { class: "sec-head" },
      h("h2", { text: "무료 스타터 템플릿" }),
      h("div", { class: "sec-meta", html: "<b>" + pad2(idx.templates.length) + "</b> TEMPLATES · " + idx.version })));
    tplSec.appendChild(h("p", { class: "sec-sub", text: "모두 실제 n8n에 import 되는 JSON 파일입니다. AI 키 없이 돌아가는 로컬 요약·정리 로직을 넣었고, 텔레그램·구글 시트·Gmail은 무료 계정으로 연결해요." }));
    var grid = h("div", { class: "tpl-grid" });
    idx.templates.forEach(function (t) {
      var card = h("article", { class: "tpl-card", "data-id": t.id },
        h("div", { class: "tpl-top" },
          h("div", { class: "tpl-no", text: pad2(t.no) }),
          h("div", { class: "tpl-cat", text: t.category })),
        h("h3", { class: "tpl-title", text: t.name }),
        h("p", { class: "tpl-short", text: t.short }),
        h("div", { class: "tpl-meta" },
          h("span", { class: "mchip", text: "⏱ " + t.minutes + "분" }),
          h("span", { class: "mchip", text: t.level }),
          h("span", { class: "mchip", text: t.outputs.join(" · ") })),
        h("div", { class: "tpl-actions" },
          (function () { var b = h("button", { type: "button", class: "tpl-open js-open", "aria-label": t.name + " 자세히 보기", html: "자세히 보기 " + ICONS.ext }); b.addEventListener("click", function () { location.hash = "#/t/" + t.id; }); return b; })(),
          (function () { var b = h("button", { type: "button", class: "mini-btn js-copy", "aria-label": t.name + " JSON 복사", html: ICONS.copy + "<span>JSON 복사</span>" }); b.addEventListener("click", function () { actCopyJson(t, b); }); return b; })(),
          (function () { var b = h("button", { type: "button", class: "mini-btn js-download", "aria-label": t.name + " JSON 다운로드", html: ICONS.download + "<span>다운로드</span>" }); b.addEventListener("click", function () { actDownloadJson(t); }); return b; })())
      );
      grid.appendChild(card);
    });
    tplSec.appendChild(grid);
    sec.appendChild(tplSec);

    // 설치 미리보기
    var gSec = h("div", { class: "section", id: "guideTeaser" });
    gSec.appendChild(h("div", { class: "sec-head" },
      h("h2", { text: "5분이면 끝나는 설치" }),
      h("div", { class: "sec-meta", text: "5 STEPS" })));
    var list = h("div", { class: "list" });
    idx.guide_steps.forEach(function (s) {
      list.appendChild(h("div", { class: "list-row" },
        h("span", { class: "list-no", text: pad2(s.no) }),
        h("p", { html: "<b>" + escapeHtml(s.title) + "</b> — " + escapeHtml(s.body) })));
    });
    gSec.appendChild(list);
    gSec.appendChild(h("div", { class: "btn-row" },
      (function () { var b = h("button", { type: "button", class: "btn primary big", text: "전체 5분 설치 가이드 보기 →" }); b.addEventListener("click", function () { location.hash = "#/guide"; }); return b; })()));
    sec.appendChild(gSec);

    // 요청 미리보기
    var rSec = h("div", { class: "section" });
    rSec.appendChild(h("div", { class: "sec-head" },
      h("h2", { text: "원하는 템플릿이 없나요?" }),
      h("div", { class: "sec-meta", text: "FREE REQUEST" })));
    rSec.appendChild(h("p", { class: "sec-sub", text: "업종과 반복 업무를 적어 주시면 무료 템플릿 요청서로 정리해 드려요. 요청은 공개 GitHub 이슈에 등록되고, 답변도 이슈 댓글로 달아요. 결제·회원가입은 없습니다." }));
    rSec.appendChild(h("div", { class: "btn-row" },
      (function () { var b = h("button", { type: "button", class: "btn accent big", html: ICONS.pen + "<span> 무료 템플릿 요청하기</span>" }); b.addEventListener("click", function () { location.hash = "#/request"; }); return b; })()));
    sec.appendChild(rSec);

    sec.appendChild(siteFoot());
    app.appendChild(sec);
  }

  function siteFoot() {
    return h("footer", { class: "site-foot" },
      h("p", { html: "<b>오이 워크플로 마트</b> · 2026 · 무료 공개 · MIT 라이선스 — 결제·광고·제휴·로그인 없음." }),
      h("p", { text: "모든 템플릿은 오이가 직접 만든 오리지널 JSON이며, 사용자의 n8n 계정에서만 실행됩니다." }),
      h("div", { class: "foot-links" },
        h("a", { href: REPO_BASE + "/tree/main/workflow-mart", target: "_blank", rel: "noopener", text: "GitHub 저장소" }),
        h("a", { href: REPO_BASE + "/issues", target: "_blank", rel: "noopener", text: "템플릿 요청 · 질문 (이슈)" }),
        h("a", { href: GUIDE_KEY ? "#/guide" : "#/guide", text: "5분 설치 가이드" })
      ));
  }
  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; });
  }

  /* ───────────── 뷰: 템플릿 상세 ───────────── */
  function renderDetail(id) {
    var t = byId(id);
    var app = $("#app");
    if (!t) { location.hash = "#/"; return; }
    setActiveHand("");
    app.innerHTML = "";
    var wrap = h("section", { class: "narrow detail", id: "detailView", "data-id": t.id });

    var back = h("button", { type: "button", class: "back-btn", html: ICONS.back + "<span> 모든 템플릿</span>" });
    back.addEventListener("click", function () { location.hash = "#/"; });
    wrap.appendChild(back);

    wrap.appendChild(h("header", { class: "detail-head" },
      h("div", { class: "eyebrow", text: "TEMPLATE " + pad2(t.no) + " · " + t.category }),
      h("h1", { class: "detail-title", text: t.name }),
      h("p", { class: "detail-sub", text: t.short }),
      h("div", { class: "chip-list" },
        h("span", { class: "mchip", text: "⏱ " + t.minutes + "분 설치" }),
        h("span", { class: "mchip", text: t.level }),
        h("span", { class: "mchip", text: "무료 도구: " + t.free_tools.join(", ") }),
        h("span", { class: "mchip", text: "출력: " + t.outputs.join(" · ") }))));

    // 액션 바
    wrap.appendChild(h("div", { class: "action-bar", role: "group", "aria-label": "템플릿 JSON 작업" },
      (function () { var b = h("button", { type: "button", class: "action-btn", id: "act-copy", html: ICONS.copy + "<span>JSON 복사</span>" }); b.addEventListener("click", function () { actCopyJson(t); }); return b; })(),
      (function () { var b = h("button", { type: "button", class: "action-btn", id: "act-download", html: ICONS.download + "<span>JSON 다운로드</span>" }); b.addEventListener("click", function () { actDownloadJson(t); }); return b; })(),
      (function () { var b = h("button", { type: "button", class: "action-btn", id: "act-share", html: ICONS.share + "<span>공유</span>" }); b.addEventListener("click", function () { actShareJson(t); }); return b; })()));

    // 바꿀 값
    wrap.appendChild(h("h2", { class: "sub-h" }, "바꿀 값", h("span", { text: "EDIT 3 PLACES" })));
    var edits = h("div", { class: "edit-list" });
    t.edit_points.forEach(function (e) {
      edits.appendChild(h("div", { class: "edit-item" },
        h("div", { class: "edit-node" }, h("b", { text: e.node }), h("span", { class: "edit-field", text: e.field })),
        h("p", { class: "edit-hint", text: e.hint })));
    });
    wrap.appendChild(edits);

    // 필요한 것
    wrap.appendChild(h("h2", { class: "sub-h" }, "준비물", h("span", { text: "WHAT YOU NEED" })));
    var needs = h("ul", { class: "sticky-note" });
    t.needs.forEach(function (n) { needs.appendChild(h("li", { text: n })); });
    needs.appendChild(h("li", { text: "n8n 계정(무료 셀프호스팅 또는 클라우드 체험) — 설치는 5분 가이드 참고" }));
    wrap.appendChild(needs);

    // 노드 흐름
    wrap.appendChild(h("h2", { class: "sub-h" }, "노드 흐름", h("span", { text: "FLOW" })));
    var flow = h("ol", { class: "flow-list" });
    t.flow.forEach(function (f, i) {
      flow.appendChild(h("li", { class: "flow-item" },
        h("div", { class: "flow-dot", text: pad2(i + 1) }),
        h("div", null,
          h("div", { class: "flow-name" }, f.name, h("span", { class: "flow-type", text: f.type })),
          h("div", { class: "flow-desc", text: f.desc }))));
    });
    wrap.appendChild(flow);

    // 주의 메모
    if (t.note) wrap.appendChild(h("div", { class: "sticky-note" }, h("b", { text: "사용 메모 · " }), t.note));

    // JSON 미리보기
    wrap.appendChild(h("h2", { class: "sub-h" }, "JSON 미리보기", h("span", { text: "IMPORTABLE" })));
    var pre = h("pre", { class: "json-pre collapsed", id: "jsonPre", text: "불러오는 중…" });
    var toggle = h("button", { type: "button", class: "json-toggle", id: "jsonToggle", text: "전체 펼치기" });
    toggle.addEventListener("click", function () {
      var c = pre.classList.toggle("collapsed");
      toggle.textContent = c ? "전체 펼치기" : "접기";
    });
    var box = h("div", { class: "json-box" },
      h("div", { class: "json-bar" }, h("span", { text: "oi-workflow-" + t.file }), toggle),
      pre);
    wrap.appendChild(box);
    loadTemplate(t).then(function (txt) { pre.textContent = txt; })
      .catch(function (e) { pre.textContent = "JSON을 불러오지 못했어요: " + (e.message || e); });

    // 안내 링크
    wrap.appendChild(h("div", { class: "btn-row" },
      (function () { var b = h("button", { type: "button", class: "btn primary big", text: "5분 설치 가이드 보기 →" }); b.addEventListener("click", function () { location.hash = "#/guide"; }); return b; })()));

    wrap.appendChild(siteFoot());
    app.appendChild(wrap);
    window.scrollTo(0, 0);
  }

  /* ───────────── 뷰: 5분 설치 가이드 ───────────── */
  function getGuideDone() {
    try { var v = JSON.parse(localStorage.getItem(GUIDE_KEY) || "{}"); return (v && typeof v === "object") ? v : {}; } catch (e) { return {}; }
  }
  function setGuideDone(o) { try { localStorage.setItem(GUIDE_KEY, JSON.stringify(o)); } catch (e) {} }

  function renderGuide() {
    setActiveHand("guide");
    var app = $("#app");
    app.innerHTML = "";
    var idx = state.index;
    var done = getGuideDone();
    var wrap = h("section", { class: "narrow detail", id: "guideView" });

    var back = h("button", { type: "button", class: "back-btn", html: ICONS.back + "<span> 홈으로</span>" });
    back.addEventListener("click", function () { location.hash = "#/"; });
    wrap.appendChild(back);

    wrap.appendChild(h("header", { class: "detail-head" },
      h("div", { class: "eyebrow", text: "5-MINUTE SETUP GUIDE" }),
      h("h1", { class: "detail-title", text: "5분 설치 가이드" }),
      h("p", { class: "detail-sub", text: "n8n이 처음이어도 괜찮아요. 번호를 누르면 완료 표시가 남고, 진행 상황은 이 기기에만 저장됩니다. (로그인·서버 없음)" }),
      h("div", { class: "chip-list" },
        h("span", { class: "mchip", id: "guideProgress", text: "0 / " + idx.guide_steps.length + " 단계 완료" }),
        h("span", { class: "mchip", text: "무료 도구만 사용" }))));

    var list = h("div", { class: "guide-list" });
    idx.guide_steps.forEach(function (s) {
      var isDone = !!done[s.no];
      var check = h("button", { type: "button", class: "gs-check", "aria-label": s.no + "단계 완료 표시", "aria-pressed": isDone ? "true" : "false", text: isDone ? "✓" : pad2(s.no) });
      var step = h("div", { class: "guide-step" + (isDone ? " done" : ""), "data-step": s.no },
        h("div", { class: "gs-head" },
          check,
          h("div", null, h("div", { class: "gs-title", text: s.title }), h("span", { class: "gs-time", text: "STEP " + pad2(s.no) + " · 약 1분" }))),
        h("div", { class: "gs-body", text: s.body }));
      if (s.code) {
        var pre = h("pre", { text: s.code });
        var cp = h("button", { type: "button", class: "mini-btn", html: ICONS.copy + "<span>복사</span>", "aria-label": "명령어 복사" });
        cp.addEventListener("click", async function () { var ok = await copyText(s.code); toast(ok ? "명령어를 복사했어요." : "복사하지 못했어요. 길게 눌러 복사해 주세요."); });
        step.appendChild(h("div", { class: "g-code" }, pre, cp));
      }
      check.addEventListener("click", function () {
        var d = getGuideDone();
        if (d[s.no]) delete d[s.no]; else d[s.no] = true;
        setGuideDone(d);
        var on = !!d[s.no];
        step.classList.toggle("done", on);
        check.textContent = on ? "✓" : pad2(s.no);
        check.setAttribute("aria-pressed", on ? "true" : "false");
        refreshProgress();
        if (on) toast(pad2(s.no) + "단계 완료!");
      });
      list.appendChild(step);
    });
    wrap.appendChild(list);

    function refreshProgress() {
      var d = getGuideDone();
      var n = idx.guide_steps.filter(function (s) { return !!d[s.no]; }).length;
      var el = $("#guideProgress");
      if (el) el.textContent = n + " / " + idx.guide_steps.length + " 단계 완료" + (n === idx.guide_steps.length ? " · 준비 끝!" : "");
    }

    wrap.appendChild(h("h2", { class: "sub-h" }, "막히면 여기", h("span", { text: "QUICK FAQ" })));
    var faq = h("div", { class: "sticky-note" },
      h("p", { html: "<b>Import 메뉴가 안 보여요.</b> n8n 편집 화면 우측 상단 <b>…</b> → Import from File / Import from Clipboard. 또는 새 워크플로에서 <b>Ctrl/Cmd+V</b>." }),
      h("p", { style: "margin-top:8px", html: "<b>텔레그램 채팅 ID를 모르겠어요.</b> BotFather에서 봇을 만들고 봇에게 말을 한 번 건 뒤, 봇 API의 getUpdates 주소에서 chat.id 숫자를 확인합니다." }),
      h("p", { style: "margin-top:8px", html: "<b>실행했는데 ‘자격증명 없음’이 떠요.</b> 노드 옆 ⚠를 눌러 계정을 연결하거나, 먼저 텔레그램 노드만 연결해 보세요. 이메일 노드는 기본 꺼짐입니다." }));

    wrap.appendChild(faq);
    wrap.appendChild(h("div", { class: "btn-row" },
      (function () { var b = h("button", { type: "button", class: "btn primary big", text: "템플릿 고르러 가기 →" }); b.addEventListener("click", function () { location.hash = "#/"; }); return b; })()));

    wrap.appendChild(siteFoot());
    app.appendChild(wrap);
    refreshProgress();
    window.scrollTo(0, 0);
  }

  /* ───────────── 뷰: 무료 템플릿 요청 ───────────── */
  function renderRequest() {
    setActiveHand("request");
    var app = $("#app");
    app.innerHTML = "";
    var wrap = h("section", { class: "narrow detail", id: "requestView" });

    var back = h("button", { type: "button", class: "back-btn", html: ICONS.back + "<span> 홈으로</span>" });
    back.addEventListener("click", function () { location.hash = "#/"; });
    wrap.appendChild(back);

    wrap.appendChild(h("header", { class: "detail-head" },
      h("div", { class: "eyebrow", text: "FREE TEMPLATE REQUEST" }),
      h("h1", { class: "detail-title", text: "무료 새 템플릿 요청" }),
      h("p", { class: "detail-sub", text: "업종과 반복 업무를 적어 주시면 요청서를 만들어 공개 GitHub 이슈로 등록해요. 요청·답변 모두 무료이며 결제나 회원가입은 없습니다." }),
      h("div", { class: "notice" },
        h("p", { html: "<b>공개 이슈에 등록돼요.</b> 회사 기밀·개인정보(전화번호·주소·고객 명단)는 적지 마세요." }),
        h("small", { text: "GitHub 계정이 없으면 아래 ‘요청서 복사’로 내용을 복사해 보관하거나 다른 분에게 전달할 수 있어요." }))));

    var form = h("div", { class: "block", id: "reqForm" });
    function field(id, label, node) {
      var wrapEl = h("div", { class: "field" }, h("label", { class: "f-label", for: id, text: label }));
      node.id = id; node.name = id;
      wrapEl.appendChild(node);
      return wrapEl;
    }
    var inpOrg = h("input", { class: "inp", type: "text", placeholder: "예: 동네 미용실 / 온라인 향수 쇼핑몰 / 학원", autocomplete: "off", maxlength: "60" });
    var inpTask = h("textarea", { class: "inp area", placeholder: "예: 네이버 예약 문의가 오면 답장을 하나하나 쓰고, 예약 일정을 수기로 정리해요.", maxlength: "400" });
    var selTool = h("select", { class: "inp" });
    ["n8n", "Make", "Google Apps Script", "아직 없음 (무료 도구 추천 받고 싶어요)"].forEach(function (v) { var o = h("option", { value: v, text: v }); selTool.appendChild(o); });
    var inpOut = h("input", { class: "inp", type: "text", placeholder: "예: 문의가 오면 시트에 쌓이고, 답장 초안이 텔레그램으로 와요", autocomplete: "off", maxlength: "120" });

    form.appendChild(field("reqOrg", "업종 · 하는 일", inpOrg));
    form.appendChild(field("reqTask", "반복해서 하는 업무 (가장 아까운 것 하나)", inpTask));
    form.appendChild(field("reqTool", "지금 쓰는 도구", selTool));
    form.appendChild(field("reqOut", "받고 싶은 결과 (선택)", inpOut));
    form.appendChild(h("span", { class: "f-hint", text: "입력한 내용은 이 기기에서 요청서 글자로만 만들어집니다. 전송은 ‘GitHub 이슈로 요청하기’를 누를 때만 일어나요." }));

    // 미리보기
    var preview = h("pre", { class: "req-preview", id: "reqPreview", "aria-live": "polite" });
    form.appendChild(preview);

    function buildRequest() {
      var org = inpOrg.value.trim() || "(업종 미입력)";
      var task = inpTask.value.trim() || "(반복 업무 미입력)";
      var tool = selTool.value;
      var out = inpOut.value.trim() || "(자유롭게 적어 주세요)";
      var shortTask = task.replace(/\s+/g, " ").slice(0, 38);
      var title = "[템플릿 요청] " + org.replace(/\s+/g, " ").slice(0, 30) + " · " + shortTask;
      var body = [
        "## 새 템플릿 요청",
        "",
        "- **업종 · 하는 일**: " + org,
        "- **지금 쓰는 도구**: " + tool,
        "- **반복 업무**: " + task,
        "- **받고 싶은 결과**: " + out,
        "",
        "---",
        "요청일: " + new Date().toLocaleDateString("ko-KR") + " · 오이 워크플로 마트 요청 폼",
        "무료 요청입니다. (결제·회원가입 없음)"
      ].join("\n");
      var issueUrl = REPO_BASE + "/issues/new?title=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(body);
      return { title: title, body: body, text: title + "\n\n" + body, url: issueUrl, org: org, task: task };
    }
    function updatePreview() {
      var r = buildRequest();
      preview.textContent = (inpOrg.value.trim() || inpTask.value.trim()) ? r.text : "";
    }
    [inpOrg, inpTask, inpOut].forEach(function (el) { el.addEventListener("input", updatePreview); });
    selTool.addEventListener("change", updatePreview);

    var btnIssue = h("button", { type: "button", class: "btn primary big", id: "reqIssue", html: ICONS.ext + "<span> GitHub 이슈로 요청하기</span>" });
    btnIssue.addEventListener("click", function () {
      if (!inpOrg.value.trim() || !inpTask.value.trim()) { toast("업종과 반복 업무를 먼저 적어 주세요."); inpOrg.value.trim() ? inpTask.focus() : inpOrg.focus(); return; }
      var r = buildRequest();
      var w = window.open(r.url, "_blank", "noopener");
      if (!w) { toast("팝업이 막혔어요. ‘요청서 복사’로 내용을 복사해 GitHub 이슈에 붙여넣어 주세요."); }
      else toast("GitHub 이슈 작성 화면을 열었어요.");
    });
    var btnCopy = h("button", { type: "button", class: "btn big", id: "reqCopy", html: ICONS.copy + "<span> 요청서 복사</span>" });
    btnCopy.addEventListener("click", async function () {
      if (!inpOrg.value.trim() || !inpTask.value.trim()) { toast("업종과 반복 업무를 먼저 적어 주세요."); return; }
      var ok = await copyText(buildRequest().text);
      toast(ok ? "요청서를 복사했어요." : "복사하지 못했어요.");
    });
    var btnShare = h("button", { type: "button", class: "btn big", id: "reqShare", html: ICONS.share + "<span> 요청서 공유</span>" });
    btnShare.addEventListener("click", function () {
      if (!inpOrg.value.trim() || !inpTask.value.trim()) { toast("업종과 반복 업무를 먼저 적어 주세요."); return; }
      var r = buildRequest();
      quickShare("새 템플릿 요청서 · 오이 워크플로 마트", r.text, r.url);
    });
    form.appendChild(h("div", { class: "req-actions" }, btnIssue, btnCopy, btnShare));

    form.appendChild(h("h2", { class: "sub-h" }, "요청 전에 확인해 주세요", h("span", { text: "CHECK" })));
    form.appendChild(h("div", { class: "sticky-note" },
      h("p", { html: "· 오이는 <b>무료 공개 템플릿</b>만 만들어요. 유료 구매·계약·대행 영업은 하지 않습니다." }),
      h("p", { style: "margin-top:8px", html: "· 비슷한 요청이 많으면 다음 업데이트(무료 템플릿 12종 목표)에 먼저 반영돼요." }),
      h("p", { style: "margin-top:8px", html: "· 이 요청 폼은 어디에도 저장·전송하지 않아요. GitHub 이슈 등록은 공개 저장소에 남습니다." })));

    wrap.appendChild(form);
    wrap.appendChild(siteFoot());
    app.appendChild(wrap);
    window.scrollTo(0, 0);
  }

  /* ───────────── 로딩 · 라우팅 ───────────── */
  function renderLoading() {
    var app = $("#app");
    app.innerHTML = "";
    app.appendChild(h("section", { class: "shell" },
      h("div", { class: "masthead" },
        h("div", { class: "mast-rule" }),
        h("div", { class: "eyebrow", text: "OI WORKFLOW MART" }),
        h("h1", { class: "mast-title", text: "불러오는 중…" }))));
  }
  function renderError() {
    var app = $("#app");
    setActiveHand("");
    app.innerHTML = "";
    var b = h("button", { type: "button", class: "btn primary big", text: "다시 시도" });
    b.addEventListener("click", function () { state.loaded = false; state.error = null; boot(); });
    app.appendChild(h("section", { class: "narrow detail" },
      h("header", { class: "detail-head" },
        h("div", { class: "eyebrow", text: "ERROR" }),
        h("h1", { class: "detail-title", text: "템플릿 목록을 불러오지 못했어요" }),
        h("p", { class: "detail-sub", text: "네트워크 상태를 확인한 뒤 다시 시도해 주세요. (" + escapeHtml(state.error || "") + ")" })),
      h("div", { class: "btn-row" }, b)));
  }
  function parseHash() {
    var hash = location.hash || "";
    var m = hash.match(/^#\/t\/([a-z0-9-]+)/);
    if (m) return { name: "detail", id: m[1] };
    if (hash === "#/guide") return { name: "guide" };
    if (hash === "#/request") return { name: "request" };
    return { name: "home" };
  }
  function render() {
    closeSheet();
    if (!state.loaded) { renderLoading(); return; }
    var v = parseHash();
    if (v.name === "detail") renderDetail(v.id);
    else if (v.name === "guide") renderGuide();
    else if (v.name === "request") renderRequest();
    else renderHome();
  }
  function boot() {
    buildHandbar();
    renderLoading();
    loadIndex().then(function () {
      if (location.hash) { try { history.replaceState(null, "", location.hash); } catch (e) {} }
      render();
    }).catch(function () { renderError(); });
  }
  window.addEventListener("hashchange", render);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
