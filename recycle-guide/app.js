/* 헷갈리는 분리수거 1초 판별기 — app.js (의존성 0, 순수 바닐라 JS) */
(function () {
  "use strict";

  var CATS = window.RECYCLE_CATS;
  var ITEMS = window.RECYCLE_ITEMS.slice();
  var BY_ID = {};
  ITEMS.forEach(function (it) { BY_ID[it.id] = it; });

  var ALL_SORTED = ITEMS.slice().sort(function (a, b) { return a.name.localeCompare(b.name, "ko"); });
  var HOT = ITEMS.filter(function (it) { return it.hot; }).sort(function (a, b) { return a.hot - b.hot; });
  var CAT_ORDER = ["general", "food", "recycle", "special", "bulky"];
  var THEME_KEY = "recycle-guide-theme";
  var RECENT_KEY = "recycle-guide-recent";
  var BASE = location.href.split("#")[0];

  var state = { q: "", cat: "all", hotMode: false, sheetId: null };
  var recent = loadRecent();
  var lastFocus = null;
  var toastTimer = null;
  var closeTimer = null;

  var $ = function (id) { return document.getElementById(id); };
  var qInput = $("q");
  var clearQ = $("clearQ");
  var catChips = $("catChips");
  var hotChips = $("hotChips");
  var recentBlock = $("recentBlock");
  var recentChips = $("recentChips");
  var grid = $("grid");
  var empty = $("empty");
  var resultTitle = $("resultTitle");
  var resultSub = $("resultSub");
  var resultCount = $("resultCount");
  var sheetRoot = $("sheetRoot");
  var sheetEl = $("sheet");
  var sheetScroll = $("sheetScroll");
  var sheetClose = $("sheetClose");
  var sheetBackdrop = $("sheetBackdrop");
  var sheetBadge = $("sheetBadge");
  var sheetCat = $("sheetCat");
  var sheetName = $("sheetName");
  var sheetVerdict = $("sheetVerdict");
  var sheetReason = $("sheetReason");
  var sheetTip = $("sheetTip");
  var sheetRelChips = $("sheetRelChips");
  var sheetShare = $("sheetShare");
  var sheetCopy = $("sheetCopy");
  var toastEl = $("toast");
  var dock = $("dock");

  /* ───────── 유틸 ───────── */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }
  function norm(s) { return String(s).replace(/\s+/g, "").toLowerCase(); }

  var CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
  function chosung(s) {
    var out = "";
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0xAC00 && c <= 0xD7A3) out += CHO[Math.floor((c - 0xAC00) / 588)];
      else if (c >= 0x3131 && c <= 0x314E) out += s.charAt(i);
    }
    return out;
  }
  function isChosung(s) { return /^[ㄱ-ㅎ]+$/.test(s); }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2400);
  }

  /* ───────── 검색 (초성 + 키워드) ───────── */
  function tokenScore(item, tok) {
    var t = norm(tok);
    if (!t) return 0;
    var name = norm(item.name);
    var aliases = item.aliases.map(norm);
    if (name === t) return 100;
    if (name.indexOf(t) === 0) return 92;
    if (name.indexOf(t) !== -1) return 76;
    if (aliases.indexOf(t) !== -1) return 88;
    for (var i = 0; i < aliases.length; i++) { if (aliases[i].indexOf(t) === 0) return 82; }
    for (var j = 0; j < aliases.length; j++) { if (aliases[j].indexOf(t) !== -1) return 64; }
    if (isChosung(t)) {
      if (chosung(item.name).indexOf(t) !== -1) return 56;
      for (var k = 0; k < item.aliases.length; k++) {
        if (chosung(item.aliases[k]).indexOf(t) !== -1) return 50;
      }
    }
    return 0;
  }

  function search(query) {
    var tokens = query.trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) return [];
    var full = norm(tokens.join(""));
    var out = [];
    ITEMS.forEach(function (item) {
      var total = 0;
      for (var i = 0; i < tokens.length; i++) {
        var s = tokenScore(item, tokens[i]);
        if (!s) return;
        total += s;
      }
      if (item.hot) total += 2;
      if (norm(item.name).indexOf(full) !== -1) total += 12;
      out.push({ item: item, score: total });
    });
    out.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.item.name.localeCompare(b.item.name, "ko");
    });
    return out.map(function (x) { return x.item; });
  }

  /* ───────── 렌더: 칩 ───────── */
  function countByCat() {
    var c = { all: ITEMS.length };
    CAT_ORDER.forEach(function (k) { c[k] = 0; });
    ITEMS.forEach(function (it) { c[it.cat] = (c[it.cat] || 0) + 1; });
    return c;
  }

  function renderCatChips() {
    var counts = countByCat();
    var html = '<button type="button" class="cat-chip" data-cat="all" aria-pressed="true"><span>전체</span><span class="chip-n">' + counts.all + "</span></button>";
    CAT_ORDER.forEach(function (k) {
      html += '<button type="button" class="cat-chip c-' + k + '" data-cat="' + k + '" aria-pressed="false"><span>' + esc(CATS[k].label) + '</span><span class="chip-n">' + counts[k] + "</span></button>";
    });
    catChips.innerHTML = html;
  }

  function renderHotChips() {
    hotChips.innerHTML = HOT.map(function (it) {
      return '<button type="button" class="hot-chip" data-hot="' + it.id + '"><span class="hot-rank">' + it.hot + "</span><span>" + esc(it.name) + "</span></button>";
    }).join("");
  }

  function renderRecent() {
    if (!recent.length) { recentBlock.hidden = true; recentChips.innerHTML = ""; return; }
    recentBlock.hidden = false;
    recentChips.innerHTML = recent.map(function (id) {
      return '<button type="button" class="recent-chip" data-recent="' + id + '">' + esc(BY_ID[id].name) + "</button>";
    }).join("");
  }

  function syncPills() {
    var chips = catChips.querySelectorAll(".cat-chip");
    for (var i = 0; i < chips.length; i++) {
      var on = !state.hotMode && chips[i].dataset.cat === state.cat;
      chips[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
    var hotBtn = dock.querySelector('[data-act="hot"]');
    if (hotBtn) hotBtn.setAttribute("aria-pressed", state.hotMode ? "true" : "false");
    clearQ.hidden = !state.q;
  }

  /* ───────── 렌더: 카드 ───────── */
  function cardHTML(item) {
    var c = CATS[item.cat];
    return '<button type="button" class="item-card c-' + item.cat + '" data-id="' + item.id + '" aria-label="' + esc(item.name) + " — " + esc(c.label) + " · " + esc(item.kind) + '. 자세히 보기">' +
      '<span class="card-top"><span class="pill">' + esc(c.badge) + '</span><span class="card-kind">' + esc(item.kind) + "</span></span>" +
      '<span class="card-name">' + esc(item.name) + "</span>" +
      '<span class="card-reason">' + esc(item.reason) + "</span>" +
      '<span class="card-arrow" aria-hidden="true">↗</span>' +
      "</button>";
  }

  function currentList() {
    var q = state.q.trim();
    var list, title, sub;
    if (state.hotMode) {
      list = HOT.slice();
      title = "자주 헷갈리는 TOP 10";
      sub = "가장 많이 찾는 품목 10개 · 탭하면 이유와 체크 팁이 열려요";
    } else if (q) {
      list = search(q);
      if (state.cat !== "all") list = list.filter(function (it) { return it.cat === state.cat; });
      title = (state.cat !== "all" ? CATS[state.cat].label + " · " : "") + "\u2018" + q + "\u2019 검색 결과";
      sub = "관련도순 · 카드를 탭하면 이유와 체크 팁이 열려요";
    } else if (state.cat !== "all") {
      list = ALL_SORTED.filter(function (it) { return it.cat === state.cat; });
      title = CATS[state.cat].label + " 품목";
      sub = CATS[state.cat].desc + " · 가나다순";
    } else {
      list = ALL_SORTED;
      title = "전체 품목";
      sub = "가나다순 · 카드를 탭하면 이유와 체크 팁이 열려요";
    }
    return { list: list, title: title, sub: sub };
  }

  function render() {
    var r = currentList();
    resultTitle.textContent = r.title;
    resultSub.textContent = r.sub;
    resultCount.textContent = r.list.length + "개";
    grid.innerHTML = r.list.map(cardHTML).join("");
    empty.hidden = r.list.length !== 0;
    grid.hidden = r.list.length === 0;
    syncPills();
  }

  /* ───────── 테마 ───────── */
  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }
  function applyTheme(t, persist) {
    document.documentElement.setAttribute("data-theme", t);
    var dark = t === "dark";
    var meta = $("metaTheme");
    if (meta) meta.setAttribute("content", dark ? "#0D120F" : "#FAF7F0");
    var top = $("themeBtnTop");
    if (top) {
      top.setAttribute("aria-label", dark ? "라이트 모드로 전환" : "다크 모드로 전환");
      top.setAttribute("aria-pressed", String(dark));
      var lbl = top.querySelector(".tt-label");
      if (lbl) lbl.textContent = dark ? "라이트" : "다크";
    }
    var dbtn = dock.querySelector('[data-act="theme"]');
    if (dbtn) dbtn.setAttribute("aria-pressed", String(dark));
    if (persist) { try { localStorage.setItem(THEME_KEY, t); } catch (e) {} }
  }
  function toggleTheme() {
    var next = currentTheme() === "dark" ? "light" : "dark";
    applyTheme(next, true);
    toast(next === "dark" ? "다크 모드로 바꿨어요" : "라이트 모드로 바꿨어요");
  }

  /* ───────── 최근 찾은 품목 ───────── */
  function loadRecent() {
    try {
      var r = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
      if (!Array.isArray(r)) return [];
      return r.filter(function (id) { return BY_ID[id]; }).slice(0, 6);
    } catch (e) { return []; }
  }
  function addRecent(id) {
    recent = [id].concat(recent.filter(function (x) { return x !== id; })).slice(0, 6);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(recent)); } catch (e) {}
    renderRecent();
  }

  /* ───────── 상세 시트 ───────── */
  function openSheet(id) {
    var item = BY_ID[id];
    if (!item) return;
    var c = CATS[item.cat];
    if (state.sheetId === null) lastFocus = document.activeElement;
    state.sheetId = id;

    sheetEl.className = "sheet c-" + item.cat;
    sheetBadge.textContent = c.badge;
    sheetCat.textContent = c.label + " · " + item.kind;
    sheetName.textContent = item.name;
    sheetVerdict.textContent = "→ " + c.label + " · " + item.kind;
    sheetReason.textContent = item.reason;
    sheetTip.textContent = item.tip;

    var same = ALL_SORTED.filter(function (i) { return i.cat === item.cat && i.id !== item.id; });
    var start = 0;
    for (var i = 0; i < same.length; i++) {
      if (same[i].name.localeCompare(item.name, "ko") > 0) { start = i; break; }
    }
    var rel = [];
    for (var k = 0; k < same.length && rel.length < 4; k++) rel.push(same[(start + k) % same.length]);
    sheetRelChips.innerHTML = rel.map(function (r) {
      return '<button type="button" class="rel-chip" data-rel="' + r.id + '">' + esc(r.name) + "</button>";
    }).join("");

    sheetRoot.hidden = false;
    sheetScroll.scrollTop = 0;
    void sheetRoot.offsetWidth;
    sheetRoot.classList.add("open");
    document.body.classList.add("sheet-open");
    addRecent(id);
    try { history.replaceState(null, "", "#i=" + encodeURIComponent(item.id)); } catch (e) {}
    try { sheetClose.focus({ preventScroll: true }); } catch (e) { sheetClose.focus(); }
  }

  function closeSheet(skipFocus) {
    if (state.sheetId === null) return;
    state.sheetId = null;
    sheetRoot.classList.remove("open");
    document.body.classList.remove("sheet-open");
    clearTimeout(closeTimer);
    closeTimer = setTimeout(function () { sheetRoot.hidden = true; }, 280);
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
    if (!skipFocus && lastFocus && lastFocus.focus) {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  /* ───────── 공유 / 복사 ───────── */
  function itemShareText(item) {
    var c = CATS[item.cat];
    return "♻️ " + item.name + "\n→ " + c.label + " · " + item.kind + "\n이유: " + item.reason + "\n체크: " + item.tip;
  }
  function itemUrl(item) { return BASE + "#i=" + encodeURIComponent(item.id); }

  function copyText(text) {
    return new Promise(function (resolve) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { resolve(true); }, function () { resolve(legacyCopy(text)); });
        return;
      }
      resolve(legacyCopy(text));
    });
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.top = "-1000px"; ta.style.left = "-1000px"; ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }

  function canNativeShare() {
    if (typeof navigator.share !== "function") return false;
    try {
      if (window.matchMedia && !window.matchMedia("(pointer: coarse)").matches) return false; // 데스크톱은 복사 폴백이 더 빠름
    } catch (e) {}
    return true;
  }

  function sharePayload(title, body, url) {
    var full = body + "\n\n" + url;
    if (canNativeShare()) {
      navigator.share({ title: title, text: body, url: url }).then(function () {
        toast("공유 창을 열었어요");
      }, function (err) {
        if (err && err.name === "AbortError") return;
        copyText(full).then(function (ok) {
          toast(ok ? "공유 문구를 복사했어요 — 붙여넣기만 하면 돼요" : "복사가 안 됐어요. 주소창의 링크를 복사해 주세요");
        });
      });
      return;
    }
    copyText(full).then(function (ok) {
      toast(ok ? "공유 문구를 복사했어요 — 붙여넣기만 하면 돼요" : "복사가 안 됐어요. 주소창의 링크를 복사해 주세요");
    });
  }

  function shareItem(item) {
    sharePayload("헷갈리는 분리수거 1초 판별기 · " + item.name, itemShareText(item), itemUrl(item));
  }
  function shareApp() {
    var body = "♻️ 헷갈리는 분리수거 1초 판별기\n달걀 껍데기·영수증·아이스팩·깨진 유리·보조배터리까지 " + ITEMS.length + "개 품목을 초성·키워드로 1초 판별! 이유와 실수 방지 체크 팁까지 무료로 확인하세요.";
    sharePayload("헷갈리는 분리수거 1초 판별기", body, BASE);
  }

  /* ───────── 해시 딥링크 ───────── */
  function applyHash() {
    var m = /(?:^|[#&])i=([^&]+)/.exec(location.hash || "");
    if (m) {
      var id = "";
      try { id = decodeURIComponent(m[1]); } catch (e) { id = m[1]; }
      if (BY_ID[id] && state.sheetId !== id) openSheet(id);
    }
  }

  /* ───────── 이벤트 ───────── */
  catChips.addEventListener("click", function (e) {
    var btn = e.target.closest(".cat-chip");
    if (!btn) return;
    state.cat = btn.dataset.cat;
    state.hotMode = false;
    render();
  });

  hotChips.addEventListener("click", function (e) {
    var btn = e.target.closest(".hot-chip");
    if (!btn) return;
    var id = btn.dataset.hot;
    state.q = BY_ID[id].name;
    qInput.value = state.q;
    state.hotMode = false;
    render();
    openSheet(id);
  });

  recentChips.addEventListener("click", function (e) {
    var btn = e.target.closest(".recent-chip");
    if (btn) openSheet(btn.dataset.recent);
  });
  $("clearRecent").addEventListener("click", function () {
    recent = [];
    try { localStorage.removeItem(RECENT_KEY); } catch (e) {}
    renderRecent();
    toast("최근 찾은 품목을 지웠어요");
  });

  grid.addEventListener("click", function (e) {
    var card = e.target.closest(".item-card");
    if (card) openSheet(card.dataset.id);
  });

  qInput.addEventListener("input", function () {
    state.q = qInput.value;
    if (state.hotMode) state.hotMode = false;
    render();
  });
  qInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      e.preventDefault();
      var first = grid.querySelector(".item-card");
      if (first) openSheet(first.dataset.id);
    }
  });
  clearQ.addEventListener("click", function () {
    state.q = "";
    qInput.value = "";
    render();
    qInput.focus();
  });
  $("emptyReset").addEventListener("click", function () {
    state.q = ""; qInput.value = ""; state.cat = "all"; state.hotMode = false;
    render();
  });

  $("themeBtnTop").addEventListener("click", toggleTheme);

  sheetClose.addEventListener("click", function () { closeSheet(); });
  sheetBackdrop.addEventListener("click", function () { closeSheet(); });
  sheetRelChips.addEventListener("click", function (e) {
    var btn = e.target.closest(".rel-chip");
    if (btn) openSheet(btn.dataset.rel);
  });
  sheetShare.addEventListener("click", function () {
    if (state.sheetId) shareItem(BY_ID[state.sheetId]);
  });
  sheetCopy.addEventListener("click", function () {
    if (!state.sheetId) return;
    var item = BY_ID[state.sheetId];
    copyText(itemShareText(item) + "\n\n" + itemUrl(item)).then(function (ok) {
      toast(ok ? "복사했어요 — 붙여넣기만 하면 돼요" : "복사가 안 됐어요. 길게 눌러 직접 복사해 주세요");
    });
  });

  dock.addEventListener("click", function (e) {
    var btn = e.target.closest(".dock-btn");
    if (!btn) return;
    var act = btn.dataset.act;
    if (act === "search") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      qInput.focus({ preventScroll: true });
    } else if (act === "hot") {
      state.hotMode = !state.hotMode;
      if (state.hotMode) { state.q = ""; qInput.value = ""; state.cat = "all"; }
      render();
      if (state.hotMode && window.innerWidth < 980) {
        $("results").scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } else if (act === "random") {
      var item = ITEMS[Math.floor(Math.random() * ITEMS.length)];
      openSheet(item.id);
    } else if (act === "theme") {
      toggleTheme();
    } else if (act === "share") {
      if (state.sheetId) shareItem(BY_ID[state.sheetId]);
      else shareApp();
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && state.sheetId !== null) { closeSheet(); return; }
    if (e.key === "/" && state.sheetId === null) {
      var t = e.target;
      var tag = t && t.tagName ? t.tagName.toLowerCase() : "";
      if (tag !== "input" && tag !== "textarea") {
        e.preventDefault();
        qInput.focus();
      }
    }
  });

  window.addEventListener("hashchange", function () {
    var m = /(?:^|[#&])i=([^&]+)/.exec(location.hash || "");
    if (!m && state.sheetId !== null) closeSheet(true);
    else applyHash();
  });

  /* ───────── 시작 ───────── */
  function init() {
    var total = String(ITEMS.length);
    if ($("mastTotal")) $("mastTotal").textContent = total + "품목";
    if ($("statTotal")) $("statTotal").textContent = total;
    renderCatChips();
    renderHotChips();
    renderRecent();
    applyTheme(currentTheme(), false);
    render();
    applyHash();

    if ("serviceWorker" in navigator && /^https?:/.test(location.protocol)) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("sw.js").catch(function () {});
      });
    }
  }

  init();
})();
