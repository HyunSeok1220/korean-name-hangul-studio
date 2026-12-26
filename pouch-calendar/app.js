/* =========================================================
   내 파우치 캘린더 · pouch-calendar — app.js
   • 개봉일 → 권장 사용기한(PAO) D-Day 자동 계산 · 임박 순 정렬
   • 4계절 퍼스널 컬러 진단 + 추천 팔레트 매칭
   • 중복 구매 방지 위시리스트 (파우치 교차 검사)
   • 모든 데이터는 localStorage에만 저장 (광고·결제·로그인 0)
   ========================================================= */
(function () {
  "use strict";

  var STORE_KEY = "pouchcal:v1";
  var DAY_MS = 86400000;

  var CATS = [
    { id: "lip", name: "립", en: "LIP", months: 12, note: "립스틱 · 틴트 · 립밤" },
    { id: "cushion", name: "쿠션", en: "CUSHION", months: 12, note: "쿠션 · 파운데이션" },
    { id: "sun", name: "선크림", en: "SUN CARE", months: 12, note: "선크림 · 선스틱" },
    { id: "skincare", name: "스킨케어", en: "SKINCARE", months: 12, note: "토너 · 크림 · 클렌저" },
    { id: "serum", name: "세럼", en: "SERUM", months: 6, note: "세럼 · 앰플 · 에센스" },
    { id: "perfume", name: "향수", en: "PERFUME", months: 36, note: "퍼퓸 · 미스트" },
    { id: "etc", name: "기타", en: "ETC", months: 12, note: "브러시 · 툴 등" }
  ];
  var TABS = ["pouch", "color", "wish"];

  var SEASONS = {
    spring: {
      name: "봄웜", en: "SPRING WARM", tag: "피치 글로우",
      desc: "노란기 도는 밝은 피부에 맑고 생기 있는 코랄 · 피치 컬러가 잘 어울려요. 가볍고 화사한 발색이 포인트예요.",
      metal: "골드 · 로즈골드",
      swatches: [
        { name: "피치 코랄", hex: "#FF8A70" }, { name: "웜 아프리콧", hex: "#FFB38A" }, { name: "봄 피오니", hex: "#FF9AA2" },
        { name: "클리어 살몬", hex: "#FF7F6E" }, { name: "밀크티 베이지", hex: "#E8C7A8" }, { name: "골든 허니", hex: "#F2C14E" },
        { name: "프레시 그린", hex: "#9BCB6B" }, { name: "웜 카멜", hex: "#C98F5E" }, { name: "아이보리 크림", hex: "#FFF3E0" },
        { name: "코랄 레드", hex: "#F05A4E" }
      ],
      lips: ["피치 코랄 틴트", "웜 살몬 립글로스", "아프리콧 누드 립", "클리어 코랄 레드", "피오니 핑크"],
      base: "웜 아이보리 쿠션 21~22호 · 골드 펄 하이라이터",
      sun: "피치 · 핑크 톤업 선크림, 골드 베이스",
      avoid: ["차콜 그레이", "블루톤 퍼플", "딥 버건디"]
    },
    summer: {
      name: "여쿨", en: "SUMMER COOL", tag: "로지 미스트",
      desc: "핑크기 도는 차가운 피부에 부드럽고 화사한 로즈 · 라벤더 · 베리 컬러가 잘 어울려요. 뮤트 톤이 자연스러워요.",
      metal: "실버 · 화이트골드",
      swatches: [
        { name: "로지 핑크", hex: "#F28BA8" }, { name: "라벤더 미스트", hex: "#C3B1E1" }, { name: "쿨 베리", hex: "#C95B8B" },
        { name: "소프트 모브", hex: "#B784A7" }, { name: "아이스 핑크", hex: "#F7C6D9" }, { name: "쿨 로즈", hex: "#E06C8E" },
        { name: "라일락 그레이", hex: "#B9B0D0" }, { name: "스카이 미스트", hex: "#A7C7E7" }, { name: "애쉬 로즈", hex: "#D8A7B1" },
        { name: "밀키 화이트", hex: "#F4EEF2" }
      ],
      lips: ["로지 핑크 틴트", "라즈베리 워터 립", "쿨 베리 글로스", "모브 로즈 립", "밀키 핑크"],
      base: "쿨 핑크 베이스 13~21호 · 실버/펄 하이라이터",
      sun: "핑크 · 라벤더 톤업 선크림, 쿨 민트 베이스",
      avoid: ["오렌지 코랄", "골드 브라운", "머스터드"]
    },
    autumn: {
      name: "갈웜", en: "AUTUMN WARM", tag: "테라 브릭",
      desc: "따뜻하고 깊이 있는 피부 톤에 테라코타 · 브릭 · 올리브 같은 뮤트 딥 컬러가 잘 어울려요. 가을의 분위기가 그대로 살아요.",
      metal: "골드 · 앤틱골드",
      swatches: [
        { name: "테라코타", hex: "#C65D3B" }, { name: "브릭 레드", hex: "#A63D2F" }, { name: "웜 브라운", hex: "#8B5E3C" },
        { name: "올리브", hex: "#7A7A3C" }, { name: "머스터드", hex: "#C99A2E" }, { name: "딥 카멜", hex: "#A9713C" },
        { name: "코코아", hex: "#6B4A3A" }, { name: "웜 베이지", hex: "#C9A98A" }, { name: "펌킨 스파이스", hex: "#D2691E" },
        { name: "다크 초콜릿", hex: "#4A2E24" }
      ],
      lips: ["테라코타 립", "브릭 레드 립", "웜 누드 브라운", "뮬드 로즈", "코코아 브라운"],
      base: "웜 샌드 베이스 23호 · 골드 브론저",
      sun: "베이지 톤업 선크림, 웜 그린 베이스",
      avoid: ["파스텔 핑크", "아이스 블루", "실버 그레이"]
    },
    winter: {
      name: "겨쿨", en: "WINTER COOL", tag: "체리 플럼",
      desc: "뚜렷한 대비와 차가운 피부 톤에 체리 레드 · 플럼 · 로열 블루 같은 선명한 컬러가 잘 어울려요. 강렬한 포인트가 잘 받아요.",
      metal: "실버 · 크롬",
      swatches: [
        { name: "체리 레드", hex: "#C8102E" }, { name: "플럼 와인", hex: "#6B2D5C" }, { name: "로열 블루", hex: "#1E3A8A" },
        { name: "아이시 실버", hex: "#D9DEE7" }, { name: "페일 핑크", hex: "#F2C4D0" }, { name: "딥 베리", hex: "#7B1E4B" },
        { name: "쿨 누드 그레이", hex: "#B9A9A5" }, { name: "퓨어 블랙", hex: "#111317" }, { name: "쿨 화이트", hex: "#F7F8FA" },
        { name: "루비", hex: "#D81E5B" }
      ],
      lips: ["체리 레드 립", "플럼 와인", "딥 베리 립", "쿨 핑크 틴트", "루비 글로스"],
      base: "쿨 아이보리 · 핑크 베이스 13~17호 · 실버/홀로그램 하이라이터",
      sun: "핑크 톤업 선크림, 쿨 그린 베이스",
      avoid: ["웜 오렌지", "카멜 브라운", "골드 옐로"]
    }
  };

  var QUIZ = [
    { q: "손목 안쪽 혈관 색은?", a: { label: "초록빛이 도는 편", axis: "warm" }, b: { label: "파란 · 보라빛이 도는 편", axis: "cool" } },
    { q: "더 잘 어울리는 액세서리는?", a: { label: "골드 · 로즈골드", axis: "warm" }, b: { label: "실버 · 화이트골드", axis: "cool" } },
    { q: "흰색과 크림색 중 더 잘 어울리는 건?", a: { label: "크림 · 아이보리", axis: "warm" }, b: { label: "순백 · 블랙", axis: "cool" } },
    { q: "피부와 머리카락 톤은?", a: { label: "노란기 도는 피부 · 브라운/카멜 머리", axis: "warm" }, b: { label: "핑크기 도는 피부 · 블랙/다크브라운 머리", axis: "cool" } },
    { q: "잘 어울리는 색의 채도는?", a: { label: "맑고 선명한 색", axis: "clear" }, b: { label: "부드럽고 차분한 색", axis: "soft" } },
    { q: "잘 어울리는 색의 명도는?", a: { label: "밝고 화사한 색", axis: "light" }, b: { label: "깊고 어두운 색", axis: "deep" } }
  ];

  /* ---------------- helpers ---------------- */
  function $(id) { return document.getElementById(id); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function genId() { return "id_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function catById(id) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i];
    return CATS[CATS.length - 1];
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  /* ---------------- dates ---------------- */
  function dateKey(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function todayDate() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  function todayKey() { return dateKey(todayDate()); }
  function parseDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(s || ""))) return null;
    var p = String(s).split("-").map(Number);
    var d = new Date(p[0], p[1] - 1, p[2]);
    if (d.getFullYear() !== p[0] || d.getMonth() !== p[1] - 1 || d.getDate() !== p[2]) return null;
    return d;
  }
  function addMonths(dateStr, months) {
    var p = String(dateStr).split("-").map(Number);
    var idx = p[1] - 1 + months;
    var y = p[0] + Math.floor(idx / 12);
    var m = ((idx % 12) + 12) % 12;
    var lastDay = new Date(y, m + 1, 0).getDate();
    var d = Math.min(p[2], lastDay);
    return new Date(y, m, d);
  }
  function daysBetween(a, b) {
    var ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
    var ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((ub - ua) / DAY_MS);
  }
  function fmtDate(d) { return d.getFullYear() + "." + pad2(d.getMonth() + 1) + "." + pad2(d.getDate()); }
  function fmtDateKey(k) { return String(k).replace(/-/g, "."); }
  function shortKey(k) { var p = String(k).split("-"); return Number(p[1]) + "." + Number(p[2]); }

  function itemStatus(item) {
    var opened = parseDate(item.openedAt) || todayDate();
    var months = Number(item.paoMonths) || 12;
    var expiry = addMonths(item.openedAt, months);
    var today = todayDate();
    var dday = daysBetween(today, expiry);
    var total = Math.max(1, daysBetween(opened, expiry));
    var elapsed = clamp(daysBetween(opened, today), 0, total);
    var pct = Math.round((elapsed / total) * 100);
    var state = dday < 0 ? "over" : dday <= 7 ? "urgent" : dday <= 30 ? "soon" : "ok";
    return { opened: opened, expiry: expiry, dday: dday, pct: pct, state: state, total: total, elapsed: elapsed };
  }
  function ddayInfo(st) {
    if (st.dday > 0) return { big: "D-" + st.dday, label: st.dday <= 7 ? "임박" : st.dday <= 30 ? "주의" : "여유" };
    if (st.dday === 0) return { big: "D-0", label: "오늘까지" };
    return { big: "D+" + (-st.dday), label: "기한 지남" };
  }
  function stateLabel(st) {
    if (st.dday < 0) return "기한 지남";
    if (st.dday === 0) return "오늘까지";
    if (st.dday <= 7) return "임박";
    if (st.dday <= 30) return "주의";
    return "여유";
  }

  /* ---------------- state ---------------- */
  function defaultState() { return { items: [], wishes: [], season: null, quiz: [] }; }
  var state = defaultState();

  function loadState() {
    var base = defaultState();
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return base;
      var p = JSON.parse(raw);
      if (p && typeof p === "object") {
        if (Array.isArray(p.items)) {
          base.items = p.items.filter(function (it) {
            return it && typeof it.id === "string" && typeof it.name === "string" && parseDate(it.openedAt);
          }).map(function (it) {
            var c = catById(it.category);
            return {
              id: it.id, name: String(it.name).slice(0, 30), brand: String(it.brand || "").slice(0, 20),
              category: c.id, openedAt: it.openedAt,
              paoMonths: clamp(parseInt(it.paoMonths, 10) || c.months, 1, 60),
              note: String(it.note || "").slice(0, 40),
              status: it.status === "done" ? "done" : "active",
              doneAt: it.doneAt || null,
              createdAt: it.createdAt || it.openedAt
            };
          });
        }
        if (Array.isArray(p.wishes)) {
          base.wishes = p.wishes.filter(function (w) {
            return w && typeof w.id === "string" && typeof w.name === "string";
          }).map(function (w) {
            return {
              id: w.id, name: String(w.name).slice(0, 30), category: catById(w.category).id,
              keyword: String(w.keyword || "").slice(0, 24), memo: String(w.memo || "").slice(0, 40),
              createdAt: w.createdAt || todayKey()
            };
          });
        }
        if (p.season && SEASONS[p.season]) base.season = p.season;
        if (Array.isArray(p.quiz)) base.quiz = p.quiz.slice(0, 6);
      }
    } catch (e) { /* 기본값으로 시작 */ }
    return base;
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* noop */ }
  }

  /* ---------------- toast + copy ---------------- */
  var toastTimer = null;
  function showToast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    void t.offsetWidth;
    t.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.classList.remove("show");
      setTimeout(function () { if (!t.classList.contains("show")) t.hidden = true; }, 240);
    }, 2300);
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.top = "-1000px"; ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus(); ta.select();
      var ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function shareOrCopy(title, text, okMsg) {
    if (navigator.share) {
      navigator.share({ title: title, text: text }).then(function () {
        showToast("공유 창을 열었어요");
      }).catch(function (err) {
        if (err && err.name === "AbortError") return;
        copyText(text).then(function (ok) {
          showToast(ok ? okMsg : "공유할 문구를 만들었어요: " + text);
        });
      });
    } else {
      copyText(text).then(function (ok) {
        showToast(ok ? okMsg : "복사가 막혀 있어요. 길게 눌러 복사해 주세요.");
      });
    }
  }

  /* ---------------- ui vars ---------------- */
  var currentTab = "pouch";
  var pouchFilter = "all";
  var detailItemId = null;
  var formCategory = "lip";
  var wishCategory = "lip";
  var editingId = null;
  var pendingWishId = null;
  var pendingWish = null;
  var deleteArmed = false;

  /* ---------------- sheets ---------------- */
  function openSheet(id) { $(id).hidden = false; document.body.style.overflow = "hidden"; document.body.classList.add("sheet-open"); }
  function closeSheet(id) {
    $(id).hidden = true;
    if ($("productSheet").hidden && $("itemSheet").hidden && $("dupModal").hidden) {
      document.body.style.overflow = "";
      document.body.classList.remove("sheet-open");
    }
  }
  function closeAllSheets() {
    $("productSheet").hidden = true; $("itemSheet").hidden = true; $("dupModal").hidden = true;
    document.body.style.overflow = "";
    document.body.classList.remove("sheet-open");
    pendingWish = null; pendingWishId = null; editingId = null;
  }

  /* ---------------- tabs ---------------- */
  function switchTab(tab) {
    if (TABS.indexOf(tab) === -1) tab = "pouch";
    currentTab = tab;
    $$(".view").forEach(function (v) { v.hidden = v.getAttribute("data-view") !== tab; });
    $$(".dock-btn").forEach(function (b) {
      if (b.getAttribute("data-tab") === tab) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    if (location.hash !== "#" + tab) {
      try { history.replaceState(null, "", "#" + tab); } catch (e) { /* noop */ }
    }
    try { window.scrollTo(0, 0); } catch (e) { /* noop */ }
  }

  /* ---------------- render: chips/guide ---------------- */
  function renderCatChips() {
    function build(box, current, onClick) {
      box.innerHTML = "";
      CATS.forEach(function (c) {
        var b = el("button", "cat-chip", c.name);
        b.type = "button";
        b.setAttribute("data-cat", c.id);
        b.setAttribute("aria-pressed", c.id === current() ? "true" : "false");
        b.addEventListener("click", function () { onClick(c.id); });
        box.appendChild(b);
      });
    }
    build($("pfCats"), function () { return formCategory; }, function (id) {
      formCategory = id;
      $$("#pfCats .cat-chip").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-cat") === id ? "true" : "false"); });
      $("pfMonths").value = catById(id).months;
      syncMonthQuick();
      updatePfPreview();
    });
    build($("wishCats"), function () { return wishCategory; }, function (id) {
      wishCategory = id;
      $$("#wishCats .cat-chip").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-cat") === id ? "true" : "false"); });
    });
  }

  function syncMonthQuick() {
    var v = parseInt($("pfMonths").value, 10);
    $$("#pfMonthQuick button").forEach(function (b) {
      b.classList.toggle("is-on", Number(b.getAttribute("data-months")) === v);
    });
  }

  function renderGuideTable() {
    var box = $("guideTable");
    box.innerHTML = "";
    CATS.forEach(function (c) {
      var row = el("div", "guide-row");
      var left = el("span", "", c.name);
      var ls = el("small", "", c.note);
      left.appendChild(ls);
      var right = el("b", "", "개봉 후 " + c.months + "개월");
      row.appendChild(left); row.appendChild(right);
      box.appendChild(row);
    });
  }

  /* ---------------- pouch ---------------- */
  function badgeFor(st, isDone, doneAt) {
    if (isDone) return { big: "완료", label: (doneAt ? shortKey(doneAt) + " " : "") + "사용 완료" };
    return ddayInfo(st);
  }

  function renderPouch() {
    var active = state.items.filter(function (i) { return i.status !== "done"; });
    var done = state.items.filter(function (i) { return i.status === "done"; });
    var rows = active.map(function (it) { return { it: it, st: itemStatus(it) }; });
    rows.sort(function (a, b) { return a.st.dday - b.st.dday || a.it.name.localeCompare(b.it.name, "ko"); });

    var soon = rows.filter(function (r) { return r.st.dday >= 0 && r.st.dday <= 30; });
    var over = rows.filter(function (r) { return r.st.dday < 0; });

    $("statActive").textContent = active.length;
    $("statSoon").textContent = soon.length;
    $("statOver").textContent = over.length;
    $("statSoonTile").classList.toggle("has-value", soon.length > 0);
    $("statOverTile").classList.toggle("has-value", over.length > 0);

    $("fCntAll").textContent = active.length;
    $("fCntSoon").textContent = soon.length;
    $("fCntOver").textContent = over.length;
    $("fCntDone").textContent = done.length;
    $$("#pouchFilters .filter-chip").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-filter") === pouchFilter ? "true" : "false");
    });

    var box = $("pouchList");
    box.innerHTML = "";
    var list = [];
    if (pouchFilter === "all") list = rows;
    else if (pouchFilter === "soon") list = soon;
    else if (pouchFilter === "over") list = over;
    else if (pouchFilter === "done") {
      list = done.map(function (it) { return { it: it, st: itemStatus(it), isDone: true }; });
      list.sort(function (a, b) { return String(b.it.doneAt || "").localeCompare(String(a.it.doneAt || "")); });
    }

    if (!state.items.length) {
      var es = el("div", "empty-state");
      var mk = el("span", "empty-mark", "P"); mk.setAttribute("aria-hidden", "true");
      es.appendChild(mk);
      es.appendChild(el("b", "", "아직 파우치가 비어 있어요"));
      es.appendChild(el("span", "", "립 · 쿠션 · 선크림의 개봉일을 넣으면 사용기한을 자동으로 챙겨 드려요."));
      var add = el("button", "btn-primary rose", "＋ 첫 제품 추가");
      add.type = "button";
      add.addEventListener("click", function () { openProductSheet(null); });
      es.appendChild(add);
      box.appendChild(es);
      box.classList.remove("has-items");
      return;
    }

    if (!list.length) {
      var es2 = el("div", "empty-state");
      es2.appendChild(el("b", "", pouchFilter === "done" ? "다 쓴 제품이 아직 없어요" : "조건에 맞는 제품이 없어요"));
      es2.appendChild(el("span", "", pouchFilter === "over" ? "기한이 지난 제품이 없어요. 아주 좋아요!" : pouchFilter === "soon" ? "30일 안에 기한이 오는 제품이 없어요." : "다른 필터를 눌러 확인해 보세요."));
      if (pouchFilter !== "all") {
        var allBtn = el("button", "chip-btn", "전체 보기");
        allBtn.type = "button";
        allBtn.style.marginTop = "12px";
        allBtn.addEventListener("click", function () { pouchFilter = "all"; renderPouch(); });
        es2.appendChild(allBtn);
      }
      box.appendChild(es2);
      box.classList.add("has-items");
      return;
    }

    list.forEach(function (r) {
      var it = r.it, st = r.st;
      var cat = catById(it.category);
      var isDone = !!r.isDone;
      var card = el("article", "pouch-card state-" + (isDone ? "ok" : st.state) + (isDone ? " is-done" : ""));
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");
      card.setAttribute("data-id", it.id);
      var bg = badgeFor(st, isDone, it.doneAt);
      card.setAttribute("aria-label", it.name + ", " + cat.name + ", " + bg.big + " " + bg.label);

      var main = el("div", "pc-main");
      main.appendChild(el("span", "pc-cat", cat.name));
      main.appendChild(el("h3", "pc-name", it.name));
      var meta = (it.brand ? it.brand + " · " : "") + "개봉 " + fmtDateKey(it.openedAt);
      main.appendChild(el("p", "pc-meta", meta));
      main.appendChild(el("p", "pc-expiry", "권장 사용기한 " + fmtDate(st.expiry)));
      var prog = el("div", "pc-progress");
      var fill = el("i");
      fill.style.width = (isDone ? 100 : st.pct) + "%";
      prog.appendChild(fill);
      main.appendChild(prog);

      var dday = el("div", "pc-dday");
      dday.appendChild(el("strong", "", bg.big));
      dday.appendChild(el("span", "", bg.label));

      card.appendChild(main);
      card.appendChild(dday);

      card.addEventListener("click", function () { openItemSheet(it.id); });
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openItemSheet(it.id); }
      });
      box.appendChild(card);
    });
    box.classList.add("has-items");
  }

  /* ---------------- item detail sheet ---------------- */
  function openItemSheet(id) {
    var it = null;
    for (var i = 0; i < state.items.length; i++) if (state.items[i].id === id) it = state.items[i];
    if (!it) return;
    detailItemId = id;
    var cat = catById(it.category);
    var st = itemStatus(it);
    var isDone = it.status === "done";
    var bg = badgeFor(st, isDone, it.doneAt);

    $("isCat").textContent = cat.en + " · " + cat.name;
    $("isName").textContent = it.name;
    $("isBrand").textContent = (it.brand ? it.brand + " · " : "") + cat.name;
    var dd = $("isDday");
    dd.textContent = bg.big;
    dd.className = "is-dday" + (isDone ? "" : " state-" + st.state);
    $("isDdayLabel").textContent = bg.label;
    $("isOpened").textContent = fmtDate(st.opened);
    $("isExpiry").textContent = fmtDate(st.expiry);
    $("isPao").textContent = it.paoMonths + "개월";
    $("isProgressFill").style.width = (isDone ? 100 : st.pct) + "%";
    $("isNote").textContent = it.note ? "메모 · " + it.note : "";

    var doneBtn = $("isDoneBtn");
    if (isDone) {
      doneBtn.textContent = "파우치로 되돌리기";
      doneBtn.classList.remove("rose");
    } else {
      doneBtn.textContent = "다 썼어요";
      doneBtn.classList.add("rose");
    }
    openSheet("itemSheet");
  }

  function itemShareText(it) {
    var st = itemStatus(it);
    var cat = catById(it.category);
    var isDone = it.status === "done";
    var bg = badgeFor(st, isDone, it.doneAt);
    var lines = ["[내 파우치 캘린더] " + it.name];
    lines.push(cat.name + (it.brand ? " · " + it.brand : ""));
    lines.push("개봉 " + fmtDate(st.opened) + " → 권장 사용기한 " + fmtDate(st.expiry) + " (" + bg.big + " · " + bg.label + ")");
    if (it.note) lines.push("메모: " + it.note);
    return lines.join("\n");
  }

  function toggleDone(id) {
    var it = null;
    for (var i = 0; i < state.items.length; i++) if (state.items[i].id === id) it = state.items[i];
    if (!it) return;
    if (it.status === "done") {
      it.status = "active"; it.doneAt = null;
      save(); closeSheet("itemSheet"); renderAll();
      showToast("파우치로 되돌렸어요");
    } else {
      it.status = "done"; it.doneAt = todayKey();
      save(); closeSheet("itemSheet"); renderAll();
      showToast("다 썼어요! 파우치에서 정리했어요");
    }
  }

  /* ---------------- product sheet ---------------- */
  function openProductSheet(opts) {
    opts = opts || {};
    editingId = opts.editId || null;
    pendingWishId = opts.pendingWishId || null;
    $("pfError").hidden = true;
    $("pfError").textContent = "";

    var it = null;
    if (editingId) {
      for (var i = 0; i < state.items.length; i++) if (state.items[i].id === editingId) it = state.items[i];
    }

    if (it) {
      formCategory = it.category;
      $("psEyebrow").textContent = "EDIT PRODUCT";
      $("psTitle").textContent = "제품 수정";
      $("pfSubmit").textContent = "수정 저장";
      $("pfName").value = it.name;
      $("pfBrand").value = it.brand || "";
      $("pfOpened").value = it.openedAt;
      $("pfMonths").value = it.paoMonths;
      $("pfNote").value = it.note || "";
    } else {
      formCategory = opts.category || "lip";
      $("psEyebrow").textContent = pendingWishId ? "FROM WISHLIST" : "ADD PRODUCT";
      $("psTitle").textContent = pendingWishId ? "제품 추가 · 위시에서" : "제품 추가";
      $("pfSubmit").textContent = "파우치에 담기";
      $("pfName").value = opts.name || "";
      $("pfBrand").value = "";
      $("pfOpened").value = todayKey();
      $("pfMonths").value = catById(formCategory).months;
      $("pfNote").value = opts.note || "";
    }
    $("pfOpened").max = todayKey();
    deleteArmed = false;
    $("pfDelete").hidden = !it;
    $("pfDelete").textContent = "삭제";
    $("pfDelete").classList.remove("is-armed");
    renderCatChips();
    syncMonthQuick();
    updatePfPreview();
    openSheet("productSheet");
  }

  function updatePfPreview() {
    var opened = $("pfOpened").value;
    var months = parseInt($("pfMonths").value, 10);
    var box = $("pfPreview");
    var od = parseDate(opened);
    if (!od || !isFinite(months) || months < 1 || months > 60) {
      box.textContent = "개봉일과 개월 수를 고르면 권장 사용기한을 계산해 드려요.";
      return;
    }
    var expiry = addMonths(opened, months);
    var dday = daysBetween(todayDate(), expiry);
    var txt;
    if (dday > 0) txt = "D-" + dday;
    else if (dday === 0) txt = "D-0 (오늘까지)";
    else txt = "D+" + (-dday) + " (기한 지남)";
    box.innerHTML = "권장 사용기한 <b>" + fmtDate(expiry) + "</b> · " + txt;
  }

  function submitProduct() {
    var name = $("pfName").value.trim();
    var brand = $("pfBrand").value.trim();
    var opened = $("pfOpened").value;
    var months = parseInt($("pfMonths").value, 10);
    var note = $("pfNote").value.trim();
    var err = $("pfError");

    function fail(msg) {
      err.textContent = msg;
      err.hidden = false;
    }
    if (!name) { fail("제품 이름을 입력해 주세요."); $("pfName").focus(); return; }
    if (!parseDate(opened)) { fail("개봉일을 선택해 주세요."); $("pfOpened").focus(); return; }
    if (opened > todayKey()) { fail("개봉일은 오늘까지 선택할 수 있어요."); $("pfOpened").focus(); return; }
    if (!isFinite(months) || months < 1 || months > 60) { fail("권장 사용기한은 1~60개월 사이로 입력해 주세요."); $("pfMonths").focus(); return; }
    err.hidden = true;

    if (editingId) {
      for (var i = 0; i < state.items.length; i++) {
        if (state.items[i].id === editingId) {
          var it = state.items[i];
          it.name = name.slice(0, 30); it.brand = brand.slice(0, 20);
          it.category = formCategory; it.openedAt = opened;
          it.paoMonths = months; it.note = note.slice(0, 40);
          break;
        }
      }
      save();
      closeSheet("productSheet");
      editingId = null;
      renderAll();
      showToast("제품 정보를 수정했어요");
      return;
    }

    var item = {
      id: genId(), name: name.slice(0, 30), brand: brand.slice(0, 20),
      category: formCategory, openedAt: opened, paoMonths: months, note: note.slice(0, 40),
      status: "active", doneAt: null, createdAt: todayKey()
    };
    state.items.push(item);
    var fromWish = pendingWishId;
    if (pendingWishId) {
      state.wishes = state.wishes.filter(function (w) { return w.id !== pendingWishId; });
    }
    save();
    closeSheet("productSheet");
    pendingWishId = null;
    renderAll();
    showToast(fromWish ? "파우치에 담고 위시에서 옮겼어요" : "파우치에 담았어요 · " + ddayInfo(itemStatus(item)).big);
  }

  /* ---------------- duplicate detection ---------------- */
  function normText(s) { return String(s || "").toLowerCase().replace(/[\s\-_.,/()[\]~!@#$%^&*+:'"·]+/g, ""); }
  function tokens(s) {
    return String(s || "").toLowerCase().split(/[\s\-_.,/()[\]~!@#$%^&*+:'"·]+/).filter(function (t) { return t.length >= 2; });
  }

  function matchReason(aName, aCat, aTokens, bName, bKeywords, bCat) {
    var an = normText(aName), bn = normText(bName);
    if (an && bn && an.length >= 2 && (bn.indexOf(an) !== -1 || an.indexOf(bn) !== -1)) return "이름이 비슷해요";
    if (aCat === bCat) {
      var hay = normText(bName + " " + bKeywords);
      for (var i = 0; i < aTokens.length; i++) {
        if (hay.indexOf(aTokens[i]) !== -1) return "같은 카테고리 · 키워드가 겹쳐요";
      }
    }
    return "";
  }

  function findDuplicates(name, categoryId, keyword, excludeWishId) {
    var tks = tokens(name).concat(tokens(keyword));
    var pouch = [], wish = [];
    state.items.forEach(function (it) {
      if (it.status === "done") return;
      var hay = it.brand + " " + it.name + " " + it.note;
      var why = matchReason(name, categoryId, tks, it.name, hay + " " + keyword, it.category) ||
        (keyword && it.category === categoryId && normText(hay).indexOf(normText(keyword)) !== -1 ? "같은 카테고리 · 색상/키워드가 겹쳐요" : "");
      if (why) pouch.push({ item: it, st: itemStatus(it), why: why });
    });
    state.wishes.forEach(function (w) {
      if (w.id === excludeWishId) return;
      var why = matchReason(name, categoryId, tks, w.name, w.keyword + " " + w.memo, w.category);
      if (why) wish.push({ item: w, why: why });
    });
    return { pouch: pouch, wish: wish };
  }

  /* ---------------- wish ---------------- */
  function doAddWish(w) {
    state.wishes.unshift({
      id: genId(), name: w.name.slice(0, 30), category: w.category,
      keyword: w.keyword.slice(0, 24), memo: w.memo.slice(0, 40), createdAt: todayKey()
    });
    save();
    renderAll();
    $("wishName").value = "";
    $("wishKeyword").value = "";
    $("wishMemo").value = "";
    showToast("위시리스트에 담았어요");
  }

  function tryAddWish() {
    var name = $("wishName").value.trim();
    var keyword = $("wishKeyword").value.trim();
    var memo = $("wishMemo").value.trim();
    var err = $("wishError");
    if (!name) {
      err.textContent = "제품 이름을 입력해 주세요.";
      err.hidden = false;
      $("wishName").focus();
      return;
    }
    err.hidden = true;
    var candidate = { name: name, category: wishCategory, keyword: keyword, memo: memo };
    var dups = findDuplicates(name, wishCategory, keyword, null);
    if (dups.pouch.length || dups.wish.length) {
      pendingWish = candidate;
      var intro = [];
      if (dups.pouch.length) intro.push("파우치에 비슷한 제품이 " + dups.pouch.length + "개 있어요.");
      if (dups.wish.length) intro.push("위시리스트에 비슷한 제품이 " + dups.wish.length + "개 있어요.");
      $("dupIntro").textContent = intro.join(" ") + " 중복 구매인지 한 번 더 확인해 주세요.";
      var ul = $("dupList");
      ul.innerHTML = "";
      dups.pouch.forEach(function (d) {
        var li = document.createElement("li");
        li.appendChild(el("b", "", "[" + catById(d.item.category).name + "] " + d.item.name));
        li.appendChild(el("span", "", "파우치에 이미 있어요 · 개봉 " + fmtDateKey(d.item.openedAt) + " · " + ddayInfo(d.st).big + " · " + d.why));
        ul.appendChild(li);
      });
      dups.wish.forEach(function (d) {
        var li = document.createElement("li");
        li.appendChild(el("b", "", "[" + catById(d.item.category).name + "] " + d.item.name));
        li.appendChild(el("span", "", "위시리스트에 이미 있어요 · " + d.why));
        ul.appendChild(li);
      });
      openSheet("dupModal");
      return;
    }
    doAddWish(candidate);
  }

  function renderWishes() {
    $("wishCount").textContent = state.wishes.length;
    var box = $("wishList");
    box.innerHTML = "";
    if (!state.wishes.length) {
      var es = el("div", "empty-state");
      es.appendChild(el("span", "empty-mark", "♡"));
      es.appendChild(el("b", "", "위시리스트가 비어 있어요"));
      es.appendChild(el("span", "", "사고 싶은 화장품을 적어 두면, 살 때 파우치와 겹치는지 먼저 확인해 드려요."));
      box.appendChild(es);
      return;
    }
    state.wishes.forEach(function (w) {
      var cat = catById(w.category);
      var card = el("article", "wish-card");
      card.setAttribute("data-id", w.id);

      var top = el("div", "wish-top");
      top.appendChild(el("span", "pc-cat", cat.name));
      top.appendChild(el("h3", "wish-name", w.name));
      var del = el("button", "wish-del", "×");
      del.type = "button";
      del.setAttribute("aria-label", w.name + " 위시 삭제");
      del.addEventListener("click", function () {
        state.wishes = state.wishes.filter(function (x) { return x.id !== w.id; });
        save(); renderAll(); showToast("위시에서 지웠어요");
      });
      top.appendChild(del);
      card.appendChild(top);

      var metaParts = [];
      if (w.keyword) metaParts.push(w.keyword);
      if (w.memo) metaParts.push(w.memo);
      if (metaParts.length) {
        var meta = el("p", "wish-meta");
        meta.textContent = metaParts.join(" · ");
        card.appendChild(meta);
      }

      var dups = findDuplicates(w.name, w.category, w.keyword, w.id);
      if (dups.pouch.length) {
        var note = dups.pouch.map(function (d) {
          return "[" + catById(d.item.category).name + "] " + d.item.name + " (" + ddayInfo(d.st).big + ")";
        }).join(", ");
        card.appendChild(el("div", "dup-note", "파우치에 비슷한 제품이 있어요: " + note));
      } else if (dups.wish.length) {
        card.appendChild(el("div", "dup-note", "위시리스트에 비슷한 제품이 있어요: " + dups.wish[0].item.name));
      }

      var actions = el("div", "wish-actions");
      var buy = el("button", "chip-btn rose", "샀어요 → 파우치로");
      buy.type = "button";
      buy.addEventListener("click", function () {
        openProductSheet({
          name: w.name, category: w.category, pendingWishId: w.id,
          note: w.keyword ? "색상·키워드: " + w.keyword + (w.memo ? " / " + w.memo : "") : w.memo
        });
      });
      actions.appendChild(buy);
      card.appendChild(actions);
      box.appendChild(card);
    });
  }

  function pouchShareText() {
    var active = state.items.filter(function (i) { return i.status !== "done"; })
      .map(function (it) { return { it: it, st: itemStatus(it) }; })
      .sort(function (a, b) { return a.st.dday - b.st.dday; });
    var soon = active.filter(function (r) { return r.st.dday >= 0 && r.st.dday <= 30; }).length;
    var over = active.filter(function (r) { return r.st.dday < 0; }).length;
    var lines = ["[내 파우치 캘린더] 파우치 현황 — 사용 중 " + active.length + " · 임박 " + soon + " · 지남 " + over];
    active.slice(0, 10).forEach(function (r, i) {
      var bg = ddayInfo(r.st);
      lines.push((i + 1) + ". " + bg.big + " " + r.it.name + " (" + catById(r.it.category).name + ") — " + fmtDate(r.st.expiry) + "까지");
    });
    if (active.length > 10) lines.push("+ 외 " + (active.length - 10) + "개");
    if (!active.length) lines.push("아직 등록한 제품이 없어요.");
    return lines.join("\n");
  }

  function wishShareText() {
    var lines = ["[내 파우치 캘린더] 위시리스트 (" + state.wishes.length + ")"];
    if (!state.wishes.length) lines.push("아직 담은 위시가 없어요.");
    state.wishes.forEach(function (w, i) {
      var extra = [w.keyword, w.memo].filter(Boolean).join(" · ");
      lines.push((i + 1) + ". " + w.name + " (" + catById(w.category).name + ")" + (extra ? " — " + extra : ""));
    });
    return lines.join("\n");
  }

  /* ---------------- color ---------------- */
  function computeSeason(ans) {
    var warmCount = 0;
    for (var i = 0; i < 4; i++) if (ans[i] === "a") warmCount++;
    var isWarm = warmCount > 2 ? true : warmCount < 2 ? false : ans[3] === "a";
    var clear = ans[4] === "a";
    var light = ans[5] === "a";
    if (isWarm) return light ? "spring" : "autumn";
    return (clear && !light) ? "winter" : "summer";
  }

  function renderColor() {
    var chip = $("seasonChip");
    if (state.season && SEASONS[state.season]) {
      chip.textContent = SEASONS[state.season].name;
      chip.classList.add("is-set");
      $("colorQuiz").hidden = true;
      $("colorResult").hidden = false;
      renderSeasonResult(state.season);
    } else {
      chip.textContent = "시즌 미진단";
      chip.classList.remove("is-set");
      $("colorQuiz").hidden = false;
      $("colorResult").hidden = true;
      renderQuiz();
    }
  }

  function renderQuiz() {
    var box = $("colorQuiz");
    box.innerHTML = "";
    var head = el("div", "panel-head");
    var hd = document.createElement("div");
    hd.appendChild(el("p", "eyebrow", "QUICK DIAGNOSIS · 6 QUESTIONS"));
    hd.appendChild(el("h2", "panel-title", "6가지 질문으로 내 시즌 찾기"));
    head.appendChild(hd);
    box.appendChild(head);
    box.appendChild(el("p", "quiz-intro", "정답은 없어요. 평소 더 잘 어울린다고 느끼는 쪽을 골라 주세요."));

    QUIZ.forEach(function (q, qi) {
      var qWrap = el("div", "quiz-q");
      var title = el("div", "quiz-q-title");
      title.appendChild(el("span", "quiz-no", "Q" + (qi + 1)));
      title.appendChild(el("span", "", q.q));
      qWrap.appendChild(title);
      var opts = el("div", "quiz-opts");
      ["a", "b"].forEach(function (key) {
        var opt = q[key];
        var b = el("button", "quiz-opt");
        b.type = "button";
        b.setAttribute("data-qi", String(qi));
        b.setAttribute("data-pick", key);
        b.setAttribute("aria-pressed", state.quiz[qi] === key ? "true" : "false");
        var dot = el("span", "opt-dot"); dot.setAttribute("aria-hidden", "true");
        b.appendChild(dot);
        b.appendChild(el("span", "", opt.label));
        b.addEventListener("click", function () {
          state.quiz[qi] = key;
          save();
          $$('.quiz-opt[data-qi="' + qi + '"]', box).forEach(function (x) {
            x.setAttribute("aria-pressed", x.getAttribute("data-pick") === key ? "true" : "false");
          });
          updateQuizFoot();
        });
        opts.appendChild(b);
      });
      qWrap.appendChild(opts);
      box.appendChild(qWrap);
    });

    var foot = el("div", "quiz-foot");
    var prog = el("div", "quiz-progress");
    prog.id = "quizProgress";
    foot.appendChild(prog);
    var submit = el("button", "btn-primary rose", "내 시즌 찾기");
    submit.type = "button";
    submit.id = "quizSubmit";
    submit.disabled = true;
    submit.addEventListener("click", function () {
      for (var i = 0; i < QUIZ.length; i++) if (state.quiz[i] !== "a" && state.quiz[i] !== "b") return;
      state.season = computeSeason(state.quiz);
      save();
      renderColor();
      try { window.scrollTo(0, 0); } catch (e) { /* noop */ }
      showToast(SEASONS[state.season].name + " 시즌을 찾았어요!");
    });
    foot.appendChild(submit);

    var manual = el("div", "manual-row");
    manual.appendChild(el("div", "f-label", "이미 아는 시즌이 있다면 직접 고르기"));
    var mc = el("div", "manual-chips");
    ["spring", "summer", "autumn", "winter"].forEach(function (k) {
      var b = el("button", "", SEASONS[k].name);
      b.type = "button";
      b.setAttribute("data-season", k);
      b.addEventListener("click", function () {
        state.season = k;
        save();
        renderColor();
        try { window.scrollTo(0, 0); } catch (e) { /* noop */ }
        showToast(SEASONS[k].name + " 팔레트를 열었어요");
      });
      mc.appendChild(b);
    });
    manual.appendChild(mc);
    foot.appendChild(manual);
    box.appendChild(foot);
    updateQuizFoot();
  }

  function updateQuizFoot() {
    var answered = 0;
    for (var i = 0; i < QUIZ.length; i++) if (state.quiz[i] === "a" || state.quiz[i] === "b") answered++;
    var prog = $("quizProgress");
    var submit = $("quizSubmit");
    if (prog) prog.textContent = answered + " / " + QUIZ.length + " 답변 완료";
    if (submit) submit.disabled = answered < QUIZ.length;
  }

  function paletteShareText(seasonKey) {
    var s = SEASONS[seasonKey];
    var lines = ["[내 파우치 캘린더] 내 퍼스널 컬러 — " + s.name + " (" + s.en + " · " + s.tag + ")"];
    lines.push("추천 팔레트: " + s.swatches.map(function (x) { return x.name + " " + x.hex; }).join(", "));
    lines.push("추천 립: " + s.lips.join(", "));
    lines.push("베이스: " + s.base);
    lines.push("선크림: " + s.sun);
    lines.push("피하면 좋은 컬러: " + s.avoid.join(", "));
    return lines.join("\n");
  }

  function renderSeasonResult(seasonKey) {
    var s = SEASONS[seasonKey];
    var box = $("colorResult");
    box.innerHTML = "";

    var hero = el("div", "season-hero");
    hero.appendChild(el("p", "eyebrow", "YOUR SEASON · " + s.en));
    hero.appendChild(el("h2", "season-name", s.name));
    hero.appendChild(el("div", "season-tag", s.tag));
    hero.appendChild(el("p", "season-desc", s.desc));
    hero.appendChild(el("span", "season-metal", "잘 맞는 메탈 · " + s.metal));
    box.appendChild(hero);

    var sub1 = el("div", "res-subhead", "추천 팔레트 ");
    sub1.appendChild(el("small", "", "탭하면 HEX가 복사돼요"));
    box.appendChild(sub1);
    var grid = el("div", "palette-grid");
    grid.id = "paletteGrid";
    s.swatches.forEach(function (sw) {
      var b = el("button", "swatch");
      b.type = "button";
      b.setAttribute("data-hex", sw.hex);
      b.setAttribute("aria-label", sw.name + " " + sw.hex + " 복사");
      var i = el("i"); i.style.background = sw.hex;
      b.appendChild(i);
      b.appendChild(el("b", "", sw.name));
      b.appendChild(el("small", "", sw.hex));
      b.addEventListener("click", function () {
        copyText(sw.hex).then(function (ok) {
          showToast(ok ? sw.name + " " + sw.hex + " 복사됨" : sw.name + " " + sw.hex);
        });
      });
      grid.appendChild(b);
    });
    box.appendChild(grid);

    box.appendChild(el("div", "res-subhead", "추천 립"));
    var lips = el("div", "chip-list");
    s.lips.forEach(function (x) { lips.appendChild(el("span", "", x)); });
    box.appendChild(lips);

    box.appendChild(el("div", "res-subhead", "베이스 · 쿠션"));
    box.appendChild(el("p", "res-text", s.base));

    box.appendChild(el("div", "res-subhead", "선크림 · 베이스 톤"));
    box.appendChild(el("p", "res-text", s.sun));

    box.appendChild(el("div", "res-subhead", "피하면 좋은 컬러"));
    var avoid = el("div", "chip-list avoid");
    s.avoid.forEach(function (x) { avoid.appendChild(el("span", "", x)); });
    box.appendChild(avoid);

    var actions = el("div", "res-actions");
    var share = el("button", "btn-primary rose", "팔레트 공유 · 복사");
    share.type = "button";
    share.id = "sharePaletteBtn";
    share.addEventListener("click", function () {
      shareOrCopy("내 퍼스널 컬러 · " + s.name, paletteShareText(seasonKey), "팔레트를 복사했어요");
    });
    var again = el("button", "btn-ghost", "다시 진단");
    again.type = "button";
    again.id = "reQuizBtn";
    again.addEventListener("click", function () {
      state.season = null;
      state.quiz = [];
      save();
      renderColor();
      try { window.scrollTo(0, 0); } catch (e) { /* noop */ }
      showToast("다시 진단을 시작해요");
    });
    actions.appendChild(share);
    actions.appendChild(again);
    box.appendChild(actions);

    box.appendChild(el("p", "fine", "퍼스널 컬러는 조명·화장·사진 보정에 따라 달라 보일 수 있어요. 자연광에서 팔레트를 피부에 대 보며 즐겁게 확인해 보세요."));
  }

  /* ---------------- render all ---------------- */
  function renderAll() {
    var d = todayDate();
    $("todayChip").textContent = pad2(d.getMonth() + 1) + "." + pad2(d.getDate());
    renderPouch();
    renderWishes();
    renderColor();
    $("pfOpened").max = todayKey();
  }

  /* ---------------- events ---------------- */
  function bindEvents() {
    $$(".dock-btn").forEach(function (b) {
      b.addEventListener("click", function () { switchTab(b.getAttribute("data-tab")); });
    });
    $("dockAddBtn").addEventListener("click", function () { openProductSheet(null); });
    $("seasonChip").addEventListener("click", function () { switchTab("color"); });
    window.addEventListener("hashchange", function () {
      var h = location.hash.replace("#", "");
      if (TABS.indexOf(h) !== -1 && h !== currentTab) switchTab(h);
    });

    // 필터
    $$("#pouchFilters .filter-chip").forEach(function (b) {
      b.addEventListener("click", function () {
        pouchFilter = b.getAttribute("data-filter");
        renderPouch();
      });
    });
    $("sharePouchBtn").addEventListener("click", function () {
      shareOrCopy("내 파우치 현황", pouchShareText(), "파우치 현황을 복사했어요");
    });

    // 시트 닫기 공통
    $$("[data-close]").forEach(function (b) {
      b.addEventListener("click", function () { closeSheet(b.getAttribute("data-close")); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && (!$("productSheet").hidden || !$("itemSheet").hidden || !$("dupModal").hidden)) closeAllSheets();
    });

    // 제품 시트
    $("pfOpened").addEventListener("input", updatePfPreview);
    $("pfOpened").addEventListener("change", updatePfPreview);
    $("pfMonths").addEventListener("input", function () { syncMonthQuick(); updatePfPreview(); });
    $("pfMonths").addEventListener("change", function () { syncMonthQuick(); updatePfPreview(); });
    $$("#pfMonthQuick button").forEach(function (b) {
      b.addEventListener("click", function () {
        $("pfMonths").value = b.getAttribute("data-months");
        syncMonthQuick();
        updatePfPreview();
      });
    });
    $("pfSubmit").addEventListener("click", submitProduct);
    $("pfName").addEventListener("keydown", function (e) { if (e.key === "Enter") submitProduct(); });
    $("pfDelete").addEventListener("click", function () {
      if (!editingId) return;
      if (!deleteArmed) {
        deleteArmed = true;
        $("pfDelete").textContent = "정말 삭제?";
        $("pfDelete").classList.add("is-armed");
        return;
      }
      var id = editingId;
      state.items = state.items.filter(function (it) { return it.id !== id; });
      editingId = null;
      save();
      closeSheet("productSheet");
      renderAll();
      showToast("제품을 삭제했어요");
    });

    // 상세 시트
    $("isDoneBtn").addEventListener("click", function () { if (detailItemId) toggleDone(detailItemId); });
    $("isEditBtn").addEventListener("click", function () {
      var id = detailItemId;
      closeSheet("itemSheet");
      if (id) openProductSheet({ editId: id });
    });
    $("isShareBtn").addEventListener("click", function () {
      var it = null;
      for (var i = 0; i < state.items.length; i++) if (state.items[i].id === detailItemId) it = state.items[i];
      if (!it) return;
      shareOrCopy("내 파우치 캘린더", itemShareText(it), "제품 정보를 복사했어요");
    });

    // 위시
    $("wishAddBtn").addEventListener("click", tryAddWish);
    $("wishName").addEventListener("keydown", function (e) { if (e.key === "Enter") tryAddWish(); });
    $("shareWishBtn").addEventListener("click", function () {
      shareOrCopy("내 위시리스트", wishShareText(), "위시리스트를 복사했어요");
    });
    $("dupCancel").addEventListener("click", function () {
      pendingWish = null;
      closeSheet("dupModal");
    });
    $("dupConfirm").addEventListener("click", function () {
      var w = pendingWish;
      pendingWish = null;
      closeSheet("dupModal");
      if (w) doAddWish(w);
    });
  }

  /* ---------------- init ---------------- */
  function init() {
    state = loadState();
    renderCatChips();
    renderGuideTable();
    bindEvents();
    renderAll();
    var initHash = location.hash.replace("#", "");
    switchTab(TABS.indexOf(initHash) !== -1 ? initHash : "pouch");

    if ("serviceWorker" in navigator && location.protocol === "https:") {
      try { navigator.serviceWorker.register("sw.js").catch(function () { /* noop */ }); } catch (e) { /* noop */ }
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
