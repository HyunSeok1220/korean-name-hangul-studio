/* 제철 살림 수첩 — 제철 식재료 · 저녁 반찬 조합 · 장보기/냉장고 체크 · 데일리 건강 루틴
   순수 바닐라 JS · 외부 요청 없음 · localStorage 저장 */
(function () {
  "use strict";

  var DATA = window.SEASON_DATA;
  var STORAGE_KEY = "seasonalLivingNote.v1";
  var CAT_LABEL = {};
  DATA.SHOP_CATS.forEach(function (c) { CAT_LABEL[c.id] = c.label; });

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ───────────────────────── 유틸 ───────────────────────── */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function todayDate() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  var WD = ["일", "월", "화", "수", "목", "금", "토"];
  function fmtKo(d) { return (d.getMonth() + 1) + "월 " + d.getDate() + "일 (" + WD[d.getDay()] + ")"; }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function uid() { return "it" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  /* ───────────────────────── 상태 ───────────────────────── */
  function normalizeList(arr) {
    if (!Array.isArray(arr)) return [];
    return arr.filter(function (x) { return x && typeof x.name === "string" && x.name.trim(); }).map(function (x) {
      return {
        id: String(x.id || uid()),
        name: String(x.name).trim().slice(0, 30),
        cat: CAT_LABEL[x.cat] ? x.cat : "veg",
        done: !!x.done,
        at: Number(x.at) || 0
      };
    });
  }
  function normalizeHealth(h) {
    var out = { days: {} };
    if (!h || typeof h.days !== "object" || !h.days) return out;
    Object.keys(h.days).forEach(function (k) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) return;
      var d = h.days[k] || {};
      var st = Array.isArray(d.stretch) ? d.stretch : [];
      out.days[k] = {
        water: Math.max(0, Math.min(12, parseInt(d.water, 10) || 0)),
        bed: /^\d{2}:\d{2}$/.test(d.bed || "") ? d.bed : "",
        wake: /^\d{2}:\d{2}$/.test(d.wake || "") ? d.wake : "",
        stretch: [!!st[0], !!st[1], !!st[2]]
      };
    });
    return out;
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      return { shopping: normalizeList(s.shopping), fridge: normalizeList(s.fridge), health: normalizeHealth(s.health) };
    } catch (e) { return null; }
  }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }
  var state = loadState() || { shopping: [], fridge: [], health: { days: {} } };

  var view = "season";
  var today = todayDate();
  var curMonth = today.getMonth() + 1;
  var seasonMonth = curMonth;
  var dinnerFilter = "all";
  var dinnerIdx = today.getDate() % 3;
  var shopList = "shopping";
  var clearArmed = false;
  var lastDeleted = null;

  /* ───────────────────────── 토스트 · 복사 · 공유 ───────────────────────── */
  var toastEl = $("#toast"), toastTimer = null;
  function showToast(msg, actionLabel, actionFn) {
    toastEl.innerHTML = "";
    var span = document.createElement("span");
    span.textContent = msg;
    toastEl.appendChild(span);
    if (actionLabel) {
      var btn = document.createElement("button");
      btn.type = "button"; btn.textContent = actionLabel;
      btn.addEventListener("click", function () { toastEl.classList.remove("show"); actionFn && actionFn(); });
      toastEl.appendChild(btn);
    }
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, actionLabel ? 6000 : 2800);
  }
  function copyText(text) {
    return new Promise(function (resolve) {
      function fallback() {
        try {
          var ta = document.createElement("textarea");
          ta.value = text; ta.setAttribute("readonly", "");
          ta.style.position = "fixed"; ta.style.left = "-9999px"; ta.style.top = "0";
          document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
          var ok = document.execCommand("copy");
          document.body.removeChild(ta); resolve(ok);
        } catch (e) { resolve(false); }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { resolve(true); }, fallback);
      } else fallback();
    });
  }
  function shareOrCopy(text, title) {
    if (navigator.share) {
      try {
        navigator.share({ title: title, text: text }).catch(function (err) {
          if (err && err.name === "AbortError") return;
          copyText(text).then(function (ok) { showToast(ok ? "복사했어요. 카톡에 붙여넣기만 하세요" : "공유를 지원하지 않는 환경이에요"); });
        });
        return;
      } catch (e) {}
    }
    copyText(text).then(function (ok) {
      showToast(ok ? "복사했어요. 카톡에 붙여넣기만 하세요" : "복사에 실패했어요. 길게 눌러 복사해 주세요");
    });
  }

  /* ───────────────────────── 내비게이션 ───────────────────────── */
  function renderHeader() {
    $("#todayChip").textContent = fmtKo(todayDate());
  }
  function navTo(v) {
    view = v;
    $$(".view").forEach(function (sec) { sec.hidden = sec.getAttribute("data-view") !== v; });
    $$(".dock-btn").forEach(function (b) {
      var on = b.getAttribute("data-nav") === v;
      b.classList.toggle("on", on);
      if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    window.scrollTo(0, 0);
    if (v === "season") renderSeason();
    if (v === "dinner") renderDinner();
    if (v === "shop") renderShop();
    if (v === "health") renderHealth();
  }
  $$(".dock-btn").forEach(function (b) { b.addEventListener("click", function () { navTo(b.getAttribute("data-nav")); }); });

  /* ───────────────────────── 제철 탭 ───────────────────────── */
  function catLabel(c) { return (DATA.CATS[c] && DATA.CATS[c].label) || c; }
  function renderMonthChips() {
    var html = "";
    for (var i = 1; i <= 12; i++) {
      html += '<button type="button" class="mchip' + (i === seasonMonth ? " on" : "") + '" data-month="' + i + '" aria-pressed="' + (i === seasonMonth) + '" aria-label="' + i + '월">' + i + '월</button>';
    }
    $("#monthChips").innerHTML = html;
  }
  function renderSeason() {
    var m = DATA.MONTHS[seasonMonth];
    $("#monthEn").textContent = m.en + " · " + m.numWord;
    $("#monthNum").textContent = seasonMonth;
    $("#monthLine").textContent = m.line;
    $("#livingTip").textContent = m.living;
    $("#storeTip").textContent = m.store;
    $("#seasonCount").textContent = "재료 " + m.items.length + "가지";
    renderMonthChips();
    $("#seasonGrid").innerHTML = m.items.map(function (it) {
      var peak = it.tag === "한창";
      return '' +
        '<article class="season-card c-' + esc(it.cat) + '">' +
          '<div class="cat-row"><span class="tag-cat">' + esc(catLabel(it.cat)) + '</span><span class="' + (peak ? "tag-peak" : "tag-seas") + '">' + esc(it.tag) + '</span></div>' +
          '<h3 class="season-name">' + esc(it.name) + '</h3>' +
          '<p class="season-tip">' + esc(it.tip) + '</p>' +
          '<button type="button" class="season-add" data-season-add="' + esc(it.name) + '" data-season-cat="' + esc(it.cat) + '" aria-label="' + esc(it.name) + ' 장보기 목록에 담기"><svg class="ic" aria-hidden="true"><use href="#i-plus"/></svg>장보기</button>' +
        '</article>';
    }).join("");
  }
  function setSeasonMonth(m) {
    seasonMonth = ((m - 1 + 12) % 12) + 1;
    renderSeason();
  }
  $("#monthPrev").addEventListener("click", function () { setSeasonMonth(seasonMonth - 1); });
  $("#monthNext").addEventListener("click", function () { setSeasonMonth(seasonMonth + 1); });
  $("#monthChips").addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-month]") : null;
    if (!b) return;
    setSeasonMonth(parseInt(b.getAttribute("data-month"), 10));
  });

  /* 장보기 목록에 품목 추가 (공통) */
  function addToShopping(name, cat) {
    name = String(name || "").trim().slice(0, 30);
    if (!name) return false;
    for (var i = 0; i < state.shopping.length; i++) {
      if (state.shopping[i].name === name) return "dup";
    }
    state.shopping.push({ id: uid(), name: name, cat: CAT_LABEL[cat] ? cat : "veg", done: false, at: Date.now() });
    saveState();
    return true;
  }
  function seasonCatToShop(cat) { return cat === "fruit" ? "fruit" : (cat === "sea" ? "meat" : "veg"); }

  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-season-add]") : null;
    if (!b) return;
    var name = b.getAttribute("data-season-add");
    var res = addToShopping(name, seasonCatToShop(b.getAttribute("data-season-cat")));
    if (res === "dup") showToast("이미 장보기 목록에 있어요", "목록 보기", function () { navTo("shop"); });
    else if (res) {
      renderShop();
      showToast(name + " 장보기 목록에 담았어요", "목록 보기", function () { navTo("shop"); });
    }
  });

  /* ───────────────────────── 저녁 반찬 ───────────────────────── */
  function comboList() {
    var all = DATA.COMBOS[curMonth] || [];
    var list = all.filter(function (c) { return dinnerFilter === "all" || c.tags.indexOf(dinnerFilter) !== -1; });
    return list.length ? list : all;
  }
  function comboTime(combo) {
    var max = 0;
    combo.dishes.forEach(function (id) { var d = DATA.DISHES[id]; if (d && d.mins > max) max = d.mins; });
    return Math.max(15, Math.ceil((max + 6) / 5) * 5);
  }
  function matchSeasonItems(combo) {
    var tokens = [];
    combo.dishes.forEach(function (id) {
      var d = DATA.DISHES[id]; if (d) tokens = tokens.concat(d.ing);
    });
    var names = [];
    DATA.MONTHS[curMonth].items.forEach(function (it) {
      for (var i = 0; i < tokens.length; i++) {
        var t = tokens[i].trim();
        if (t === it.name || t.indexOf(it.name + " ") === 0 || t.indexOf(it.name + "(") === 0 || t.indexOf(it.name + "·") === 0) { names.push(it.name); break; }
      }
    });
    return names;
  }
  function currentCombo() {
    var list = comboList();
    if (!list.length) return null;
    if (dinnerIdx >= list.length) dinnerIdx = dinnerIdx % list.length;
    if (dinnerIdx < 0) dinnerIdx = 0;
    return list[dinnerIdx];
  }
  function renderDinnerFilters() {
    $("#dinnerFilters").innerHTML = DATA.DINNER_FILTERS.map(function (f) {
      return '<button type="button" class="chip' + (dinnerFilter === f.id ? " on" : "") + '" data-dfilter="' + f.id + '" aria-pressed="' + (dinnerFilter === f.id) + '">' + f.label + '</button>';
    }).join("");
  }
  function comboShareText(combo) {
    var t = todayDate();
    var lines = ["🍽 오늘 저녁 반찬 · " + fmtKo(t), "『" + combo.title + "』", ""];
    combo.dishes.forEach(function (id) {
      var d = DATA.DISHES[id]; if (!d) return;
      lines.push("· [" + d.role + "] " + d.name + " (" + d.mins + "분)");
      lines.push("  재료: " + d.ing.join(", "));
      d.steps.forEach(function (s, i) { lines.push("  " + (i + 1) + ") " + s); });
    });
    var ms = matchSeasonItems(combo);
    lines.push("");
    if (ms.length) lines.push("제철 재료: " + ms.slice(0, 5).join("·"));
    lines.push("— 제철 살림 수첩");
    return lines.join("\n");
  }
  function renderDinner() {
    renderDinnerFilters();
    var combo = currentCombo();
    if (!combo) return;
    var t = todayDate();
    var ms = matchSeasonItems(combo);
    var total = comboTime(combo);
    var dishHTML = combo.dishes.map(function (id) {
      var d = DATA.DISHES[id]; if (!d) return "";
      return '' +
        '<li class="dish">' +
          '<div class="dish-top"><span class="role">' + esc(d.role) + '</span><h3 class="dish-name">' + esc(d.name) + '</h3><span class="dish-mins">' + d.mins + '분</span></div>' +
          '<p class="dish-ing">재료 · ' + esc(d.ing.join(" / ")) + '</p>' +
          '<ol class="dish-steps">' + d.steps.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + '</ol>' +
        '</li>';
    }).join("");
    $("#comboCard").innerHTML = '' +
      '<div class="combo-head">' +
        '<p class="combo-date">' + esc(fmtKo(t)) + ' 저녁상</p>' +
        '<h2 class="combo-title">' + esc(combo.title) + '</h2>' +
        '<div class="combo-meta">' +
          (ms.length ? '<span>제철 재료 <b>' + esc(ms.slice(0, 4).join("·")) + '</b></span>' : '') +
          '<span>예상 조리 <b>약 ' + total + '분</b></span>' +
          '<span>반찬 <b>' + combo.dishes.length + '가지</b></span>' +
        '</div>' +
      '</div>' +
      '<ol class="dish-list">' + dishHTML + '</ol>';
  }
  $("#dinnerFilters").addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-dfilter]") : null;
    if (!b) return;
    dinnerFilter = b.getAttribute("data-dfilter");
    dinnerIdx = 0;
    renderDinner();
  });
  $("#shuffleBtn").addEventListener("click", function () {
    var list = comboList();
    if (list.length <= 1) { renderDinner(); showToast("이 달의 " + (dinnerFilter === "all" ? "조합" : "해당 조합") + "을 모두 보여드렸어요"); return; }
    dinnerIdx = (dinnerIdx + 1) % list.length;
    renderDinner();
  });
  $("#comboShareBtn").addEventListener("click", function () {
    var combo = currentCombo(); if (!combo) return;
    shareOrCopy(comboShareText(combo), "오늘 저녁 반찬 추천");
  });
  $("#comboAddBtn").addEventListener("click", function () {
    var combo = currentCombo(); if (!combo) return;
    var names = [];
    combo.dishes.forEach(function (id) {
      var d = DATA.DISHES[id]; if (!d) return;
      d.ing.forEach(function (s) {
        var n = s.trim().slice(0, 30);
        if (names.indexOf(n) === -1) names.push(n);
      });
    });
    var added = 0, dup = 0;
    names.forEach(function (n) {
      var cat = "veg";
      if (/소고기|돼지고기|굴|대구|방어|꼬막|쭈꾸미|병어|도다리|조기|바지락|민어|갈치|꽁치|전어|대하|도미|고등어|멸치/.test(n)) cat = "meat";
      else if (/계란|두부|새우젓/.test(n)) cat = "fresh";
      var res = addToShopping(n, cat);
      if (res === true) added++;
      else if (res === "dup") dup++;
    });
    renderShop();
    if (added) showToast("재료 " + added + "개를 장보기 목록에 담았어요", "목록 보기", function () { navTo("shop"); });
    else showToast("재료가 이미 장보기 목록에 있어요", "목록 보기", function () { navTo("shop"); });
  });

  /* ───────────────────────── 장보기 ───────────────────────── */
  function activeList() { return state[shopList]; }
  function listLabel() { return shopList === "shopping" ? "장보기 목록" : "냉장고 확인"; }
  function renderShop() {
    $("#itemCat").innerHTML = DATA.SHOP_CATS.map(function (c) { return '<option value="' + c.id + '">' + c.label + '</option>'; }).join("");
    $("#cntShopping").textContent = state.shopping.length;
    $("#cntFridge").textContent = state.fridge.length;
    $$(".seg-btn").forEach(function (b) {
      var on = b.getAttribute("data-list") === shopList;
      b.classList.toggle("on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    $("#shareListBtn").innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-copy"/></svg>' + (shopList === "shopping" ? "카톡으로 복사·공유" : "냉장고 목록 복사·공유");

    var month = DATA.MONTHS[curMonth];
    $("#quickAdd").innerHTML = '<p class="quick-label">' + curMonth + '월 제철 재료 · 누르면 장보기 목록에 담겨요</p><div class="quick-chips">' +
      month.items.slice(0, 8).map(function (it) {
        return '<button type="button" class="qchip" data-quick-add="' + esc(it.name) + '" data-quick-cat="' + esc(it.cat) + '"><svg class="ic" aria-hidden="true"><use href="#i-plus"/></svg>' + esc(it.name) + '</button>';
      }).join("") + '</div>';

    var items = activeList().slice().sort(function (a, b) { return (a.done === b.done) ? a.at - b.at : (a.done ? 1 : -1); });
    var el = $("#checkList");
    if (!items.length) {
      el.innerHTML = '<li class="empty-card" style="list-style:none"><strong>' + (shopList === "shopping" ? "장 볼 것을 적어 보세요" : "냉장고에 있는 재료를 적어 보세요") + '</strong>' +
        (shopList === "shopping" ? "위 칸에 품목을 쓰거나 제철 재료를 눌러 바로 담을 수 있어요." : "이미 있는 재료를 적으면 중복 구매를 줄일 수 있어요.") + '</li>';
      return;
    }
    el.innerHTML = items.map(function (it) {
      return '' +
        '<li class="check-item' + (it.done ? " done" : "") + '" data-item-li="' + esc(it.id) + '">' +
          '<button type="button" class="ci-check" role="checkbox" aria-checked="' + (it.done ? "true" : "false") + '" data-toggle="' + esc(it.id) + '" aria-label="' + esc(it.name) + ' 체크"><svg class="ic" aria-hidden="true"><use href="#i-check"/></svg></button>' +
          '<button type="button" class="ci-main" data-toggle="' + esc(it.id) + '"><span class="ci-name">' + esc(it.name) + '</span><span class="ci-cat">' + esc(CAT_LABEL[it.cat] || "기타") + '</span></button>' +
          '<button type="button" class="ci-del" data-item-del="' + esc(it.id) + '" aria-label="' + esc(it.name) + ' 삭제"><svg class="ic" aria-hidden="true"><use href="#i-trash"/></svg></button>' +
        '</li>';
    }).join("");
  }
  function syncClearBtn() {
    var b = $("#clearAllBtn");
    if (clearArmed) b.textContent = "한 번 더 누르면 비워요";
    else b.textContent = "목록 전체 비우기";
  }
  $$(".seg-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      shopList = b.getAttribute("data-list");
      clearArmed = false; syncClearBtn();
      renderShop();
    });
  });
  $("#addItemForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var input = $("#itemName");
    var name = input.value.trim().slice(0, 30);
    if (!name) { showToast("품목 이름을 적어 주세요"); try { input.focus(); } catch (er) {} return; }
    var cat = $("#itemCat").value;
    var exists = activeList().some(function (it) { return it.name === name; });
    if (exists) { showToast("이미 " + listLabel() + "에 있어요"); return; }
    activeList().push({ id: uid(), name: name, cat: cat, done: false, at: Date.now() });
    saveState();
    input.value = "";
    renderShop();
    showToast("'" + name + "' " + listLabel() + "에 담았어요");
    try { input.focus(); } catch (er) {}
  });
  $("#quickAdd").addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-quick-add]") : null;
    if (!b) return;
    var name = b.getAttribute("data-quick-add");
    var res = addToShopping(name, seasonCatToShop(b.getAttribute("data-quick-cat")));
    if (res === "dup") { showToast("이미 장보기 목록에 있어요"); return; }
    if (shopList !== "shopping") { shopList = "shopping"; }
    renderShop();
    showToast(name + " 장보기 목록에 담았어요");
  });
  $("#checkList").addEventListener("click", function (e) {
    if (!(e.target.closest)) return;
    var tg = e.target.closest("[data-toggle]");
    if (tg) {
      var id = tg.getAttribute("data-toggle");
      var list = activeList();
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === id) { list[i].done = !list[i].done; break; }
      }
      saveState(); renderShop();
      return;
    }
    var del = e.target.closest("[data-item-del]");
    if (del) {
      var did = del.getAttribute("data-item-del");
      var arr = activeList();
      for (var j = 0; j < arr.length; j++) {
        if (arr[j].id === did) {
          lastDeleted = { list: shopList, item: arr[j], index: j };
          arr.splice(j, 1);
          break;
        }
      }
      saveState(); renderShop();
      showToast("목록에서 삭제했어요", "되돌리기", function () {
        if (!lastDeleted) return;
        var target = state[lastDeleted.list];
        if (target) target.splice(Math.min(lastDeleted.index, target.length), 0, lastDeleted.item);
        lastDeleted = null; saveState(); renderShop(); showToast("되돌렸어요");
      });
    }
  });
  $("#clearDoneBtn").addEventListener("click", function () {
    var arr = activeList();
    var before = arr.length;
    var kept = arr.filter(function (it) { return !it.done; });
    var removed = before - kept.length;
    if (!removed) { showToast("체크한 품목이 없어요"); return; }
    state[shopList] = kept;
    saveState(); renderShop();
    showToast("체크한 " + removed + "개를 지웠어요");
  });
  $("#clearAllBtn").addEventListener("click", function () {
    if (!clearArmed) { clearArmed = true; syncClearBtn(); return; }
    clearArmed = false; syncClearBtn();
    if (!activeList().length) { showToast("이미 비어 있어요"); return; }
    state[shopList] = [];
    saveState(); renderShop();
    showToast(listLabel() + "을 비웠어요");
  });
  function shopShareText() {
    var t = todayDate();
    var lines = [];
    function block(title, arr) {
      var list = arr.slice().sort(function (a, b) { return (a.done === b.done) ? a.at - b.at : (a.done ? 1 : -1); });
      lines.push(title + " (" + list.length + ")");
      if (!list.length) { lines.push("  (비어 있음)"); }
      list.forEach(function (it) { lines.push("  " + (it.done ? "☑" : "□") + " " + it.name); });
    }
    block("🛒 장보기 목록 · " + fmtKo(t), state.shopping);
    lines.push("");
    block("🧊 냉장고 확인", state.fridge);
    lines.push("");
    lines.push("— 제철 살림 수첩");
    return lines.join("\n");
  }
  $("#shareListBtn").addEventListener("click", function () {
    if (!state.shopping.length && !state.fridge.length) { showToast("먼저 목록에 품목을 담아 주세요"); return; }
    shareOrCopy(shopShareText(), "장보기·냉장고 목록");
  });

  /* ───────────────────────── 건강 루틴 ───────────────────────── */
  function dayKey(d) { return iso(d || todayDate()); }
  function getDayObj(key, create) {
    if (!state.health.days[key] && create) {
      state.health.days[key] = { water: 0, bed: "", wake: "", stretch: [false, false, false] };
    }
    return state.health.days[key];
  }
  function sleepMinutes(d) {
    if (!d || !d.bed || !d.wake) return null;
    var b = d.bed.split(":"), w = d.wake.split(":");
    var bm = parseInt(b[0], 10) * 60 + parseInt(b[1], 10);
    var wm = parseInt(w[0], 10) * 60 + parseInt(w[1], 10);
    var diff = wm - bm;
    if (diff < 0) diff += 1440;
    if (diff === 0) return null;
    return diff;
  }
  function dayScore(d) {
    if (!d) return 0;
    var s = 0;
    if ((d.water || 0) >= 8) s++;
    var st = d.stretch || [];
    if (st[0] && st[1] && st[2]) s++;
    var sm = sleepMinutes(d);
    if (sm != null && sm >= 420) s++;
    return s;
  }
  function isComplete(d) { return dayScore(d) === 3; }
  function hm(min) { return Math.floor(min / 60) + "시간 " + (min % 60 ? (min % 60) + "분" : "").trim(); }
  function calcStreak() {
    var t = todayDate();
    var start = isComplete(state.health.days[dayKey(t)]) ? t : addDays(t, -1);
    var n = 0, guard = 0;
    while (guard < 400) {
      if (isComplete(state.health.days[dayKey(start)])) { n++; start = addDays(start, -1); guard++; }
      else break;
    }
    return n;
  }
  function renderHealth() {
    var key = dayKey();
    var d = state.health.days[key] || { water: 0, bed: "", wake: "", stretch: [false, false, false] };
    var t = todayDate();
    $("#healthDate").textContent = fmtKo(t) + " " + WD[t.getDay()] + "요일 · 오늘의 루틴을 하나씩 채워 보세요.";

    var water = d.water || 0;
    var st = d.stretch || [false, false, false];
    var stCount = st.filter(Boolean).length;
    var sm = sleepMinutes(d);
    var score = dayScore(d);
    var streak = calcStreak();

    var headTxt = score === 3 ? "오늘 루틴 완성!" : (score === 2 ? "거의 다 왔어요" : (score === 1 ? "좋은 시작이에요" : "오늘의 루틴을 채워 보세요"));
    var sumTxt = "물 " + Math.min(water, 8) + "/8 · 스트레칭 " + stCount + "/3 · 수면 " + (sm != null ? hm(sm) : "미입력");
    $("#scoreCard").innerHTML = '<p class="score-num">' + score + '<small>/ 3</small></p>' +
      '<div class="score-txt"><strong>' + esc(headTxt) + '</strong><span>' +
      (streak > 0 ? "연속 " + streak + "일 달성 중 · " : "오늘부터 시작! · ") + esc(sumTxt) + '</span></div>';

    $("#waterState").textContent = Math.min(water, 8) + " / 8잔";
    var cupsHTML = "";
    for (var i = 1; i <= 8; i++) {
      cupsHTML += '<button type="button" class="cup' + (i <= water ? " on" : "") + '" data-cup="' + i + '" aria-pressed="' + (i <= water) + '" aria-label="' + i + '잔 마심"><svg class="ic" aria-hidden="true"><use href="#i-drop"/></svg></button>';
    }
    $("#cups").innerHTML = cupsHTML;

    $("#stretchState").textContent = stCount + " / 3개";
    $("#stretchList").innerHTML = DATA.STRETCHES.map(function (s, idx) {
      return '<li><label class="stretch-item"><input type="checkbox" data-stretch="' + idx + '"' + (st[idx] ? " checked" : "") + '><span class="st-box" aria-hidden="true"><svg class="ic"><use href="#i-check"/></svg></span>' +
        '<span class="st-txt"><strong>' + esc(s.name) + '<small>' + esc(s.mins) + '</small></strong><p>' + esc(s.how) + '</p></span></label></li>';
    }).join("");

    var bedEl = $("#sleepBed"), wakeEl = $("#sleepWake");
    if (document.activeElement !== bedEl) bedEl.value = d.bed || "";
    if (document.activeElement !== wakeEl) wakeEl.value = d.wake || "";
    var sres = $("#sleepResult");
    if (sm == null) {
      sres.className = "sleep-result empty";
      sres.textContent = "취침·기상 시간을 넣어 주세요.";
      $("#sleepState").textContent = "7시간 목표";
    } else {
      var okSleep = sm >= 420;
      sres.className = "sleep-result" + (okSleep ? "" : " short");
      if (sm >= 420) { sres.textContent = hm(sm) + " · 잘 잤어요!"; $("#sleepState").textContent = hm(sm); }
      else if (sm >= 360) { sres.textContent = hm(sm) + " · 조금 부족해요. 30분만 일찍 자 볼까요?"; $("#sleepState").textContent = hm(sm); }
      else { sres.textContent = hm(sm) + " · 많이 부족해요. 오늘은 일찍 쉬어요."; $("#sleepState").textContent = hm(sm); }
    }

    var dots = "";
    var weekFull = 0;
    for (var k = 6; k >= 0; k--) {
      var dd = addDays(t, -k);
      var dObj = state.health.days[dayKey(dd)];
      var sc = dayScore(dObj);
      var cls = sc === 3 ? " full" : (sc >= 1 ? " half" : "");
      if (sc === 3) weekFull++;
      if (k === 0) cls += " today";
      dots += '<div class="wday' + cls + '" title="' + (dd.getMonth() + 1) + '월 ' + dd.getDate() + '일 ' + sc + '/3"><span class="wd-dot"><svg class="ic" aria-hidden="true"><use href="#' + (sc === 3 ? "i-check" : "i-dot") + '"/></svg></span><span class="wd-name">' + WD[dd.getDay()] + '</span><span class="wd-date">' + dd.getDate() + '</span></div>';
    }
    $("#weekDots").innerHTML = dots;
    $("#weekState").textContent = "7일 중 " + weekFull + "일 달성";
  }
  function updateHealth(mutator, toastMsg) {
    var key = dayKey();
    var before = dayScore(state.health.days[key]);
    var d = getDayObj(key, true);
    mutator(d);
    saveState();
    renderHealth();
    var after = dayScore(state.health.days[key]);
    if (toastMsg) showToast(toastMsg);
    else if (after === 3 && before < 3) showToast("오늘 루틴 3개 모두 완성했어요!");
  }
  $("#cups").addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-cup]") : null;
    if (!b) return;
    var n = parseInt(b.getAttribute("data-cup"), 10);
    var d = state.health.days[dayKey()] || { water: 0 };
    var water = d.water || 0;
    var next = (water === n) ? n - 1 : n;
    updateHealth(function (d2) { d2.water = next; }, next === 8 && water < 8 ? "물 8잔 완료! 오늘 수분 목표 달성" : null);
  });
  $("#stretchList").addEventListener("change", function (e) {
    var t = e.target;
    if (!t || !t.getAttribute) return;
    var idx = t.getAttribute("data-stretch");
    if (idx == null) return;
    var checked = t.checked;
    updateHealth(function (d) { if (!d.stretch) d.stretch = [false, false, false]; d.stretch[parseInt(idx, 10)] = checked; });
  });
  function onSleepChange() {
    var bed = $("#sleepBed").value, wake = $("#sleepWake").value;
    updateHealth(function (d) { d.bed = bed; d.wake = wake; });
  }
  $("#sleepBed").addEventListener("change", onSleepChange);
  $("#sleepWake").addEventListener("change", onSleepChange);

  /* ───────────────────────── 초기화 ───────────────────────── */
  function renderAll() { renderHeader(); renderSeason(); renderDinner(); renderShop(); renderHealth(); }
  renderAll();

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }
})();
