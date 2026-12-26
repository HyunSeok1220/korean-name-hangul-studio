/* 유용한 도구 허브 — 앱 셸: 라우팅 · 검색 · 카테고리 · 즐겨찾기 · 최근 사용 · 결과 액션(복사/PNG 카드/파일/공유) · 원핸드 바 */
(function () {
  "use strict";
  const U = window.UT, h = U.h, $ = U.$;
  // 피클 미니앱 빌드(index.html 에서 window.UT_MINI = true): 하위 packs/·tools/ HTML 이 없으므로
  // 묶음·단독 링크를 허브 안 전환/시트로 바꾸고, 클립보드 API 대신 선택 가능 텍스트 폴백을 쓴다.
  const MINI = !!window.UT_MINI;
  const CATS = [
    { id: "finance", name: "금융·생활", en: "MONEY & LIFE" },
    { id: "doc", name: "문서·변환", en: "TEXT & FILES" },
    { id: "fun", name: "생산성·재미", en: "DAILY & PLAY" },
    { id: "math", name: "수학·과학", en: "MATH & SCIENCE" },
    { id: "game", name: "레트로 게임", en: "RETRO GAMES" },
  ];
  const TOOLS = window.Tools ? window.Tools.list.slice() : [];
  TOOLS.forEach(function (t, i) { t.no = i + 1; });
  const FAV_KEY = "usefultools.v1.favs", RECENT_KEY = "usefultools.v1.recents", HIDE_KEY = "usefultools.v1.hidden";
  const STREAK_KEY = "usefultools.v1.streak", DAILY_KEY = "usefultools.v1.daily";
  const RECOMMENDED = ["loan", "pay", "percent", "date", "textcount", "qr", "color", "secret", "bmi", "menu", "lotto", "stats"];
  const DAILY_MENUS = [
    { n: "김치찌개", c: "한식", t: "얼큰 · 밥 한 공기" }, { n: "된장찌개", c: "한식", t: "구수한 집밥" },
    { n: "비빔밥", c: "한식", t: "나물 가득" }, { n: "불고기 덮밥", c: "한식", t: "달콤 짭짤" },
    { n: "칼국수", c: "한식", t: "따뜻한 국물" }, { n: "제육볶음", c: "한식", t: "매콤 불맛" },
    { n: "국밥", c: "한식", t: "든든한 한 그릇" }, { n: "삼겹살 구이", c: "한식", t: "고기 한 점" },
    { n: "짜장면", c: "중식", t: "고전 한 그릇" }, { n: "짬뽕", c: "중식", t: "얼큰 해물" },
    { n: "마라탕", c: "중식", t: "원하는 재료로" }, { n: "탕수육", c: "중식", t: "바삭 달콤" },
    { n: "초밥", c: "일식", t: "한 점씩 골라" }, { n: "라멘", c: "일식", t: "진한 육수" },
    { n: "돈카츠", c: "일식", t: "바삭한 튀김" }, { n: "우동", c: "일식", t: "가볍게 한 그릇" },
    { n: "카레라이스", c: "일식", t: "부드러운 한 접시" }, { n: "파스타", c: "양식", t: "토마토·크림" },
    { n: "함박스테이크", c: "양식", t: "밥과 함께" }, { n: "스테이크", c: "양식", t: "특별한 한 끼" },
    { n: "샐러드", c: "양식", t: "가볍게 채소 가득" }, { n: "떡볶이", c: "분식", t: "매콤 쫄깃" },
    { n: "김밥", c: "분식", t: "간단하고 든든" }, { n: "라볶이", c: "분식", t: "라면 + 떡볶이" },
  ];
  const STARTER_FAVS = ["loan", "qr", "lotto", "menu"];
  const HUB_URL = "https://hyunseok1220.github.io/korean-name-hangul-studio/useful-tools/";
  const HUB_TEXT = "유용한 도구 허브 — 대출·급여·날짜 계산, QR, 색상 대비, 수학·과학, 레트로 미니게임까지 무료 도구 21가지 (광고·로그인 없음)\n" + HUB_URL;

  let favs = U.storage.get(FAV_KEY, []);
  if (!Array.isArray(favs)) favs = [];
  let recents = U.storage.get(RECENT_KEY, []);
  if (!Array.isArray(recents)) recents = [];
  let hidden = U.storage.get(HIDE_KEY, []);
  if (!Array.isArray(hidden)) hidden = [];
  hidden = hidden.filter(function (id) { return !!byId(id); });
  let editing = false;
  let filter = { cat: "all", q: "" };
  let view = { name: "home" };
  let active = { def: null, inst: null, result: null };
  let toastTimer = null, sheetKeyHandler = null;

  function catName(id) { for (let i = 0; i < CATS.length; i++) if (CATS[i].id === id) return CATS[i].name; return id; }
  function byId(id) { for (let i = 0; i < TOOLS.length; i++) if (TOOLS[i].id === id) return TOOLS[i]; return null; }
  function pad2(n) { return String(n).padStart(2, "0"); }
  function isHidden(id) { return hidden.indexOf(id) >= 0; }
  function visibleTools() { return TOOLS.filter(function (t) { return !isHidden(t.id); }); }
  function countIn(catId) { return visibleTools().filter(function (t) { return t.cat === catId; }).length; }
  function saveHidden() { U.storage.set(HIDE_KEY, hidden); }
  function hideTool(id) {
    const t = byId(id);
    if (!t || isHidden(id)) return;
    hidden.push(id); saveHidden();
    toast("‘" + t.name + "’ 숨김 — 표시 관리에서 다시 켤 수 있어요.");
    if (view.name === "home") renderHome();
  }

  /* ───────────── 토스트 ───────────── */
  function track(name, params) {
    try { if (window.UT_TOSS && typeof window.UT_TOSS.log === "function") window.UT_TOSS.log(name, params || {}); } catch (e) {}
  }
  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2400);
  }

  /* ───────────── 원핸드 하단 바 ───────────── */
  const HANDS = [
    { k: "search", t: "검색", i: "search", label: "검색 포커스" },
    { k: "cats", t: "카테고리", i: "grid", label: "카테고리 열기" },
    { k: "favs", t: "즐겨찾기", i: "star", label: "즐겨찾기 보기" },
    { k: "recent", t: "최근", i: "clock", label: "최근 사용" },
    { k: "share", t: "공유", i: "share", label: "공유하기" },
  ];
  function buildHandbar() {
    const row = $("#handRow");
    row.innerHTML = "";
    row.classList.add("cols-hub");
    const PLUS_SVG = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
    HANDS.forEach(function (x, i) {
      const b = h("button", { type: "button", class: "hand-btn", "data-hand": x.k, "aria-label": x.label, id: "hand-" + x.k, html: U.icon(x.i, 21) + "<span>" + x.t + "</span>" });
      b.addEventListener("click", function () { onHand(x.k); });
      row.appendChild(b);
      if (i === 1) {
        // 클린 파스텔 내비게이션 가운데 + 버튼 → 내 도구 편집(도구 켜기·숨기기)
        const plus = h("button", { type: "button", class: "hand-plus", id: "hand-plus", "aria-label": "내 도구 편집 — 도구 켜기·숨기기", title: "내 도구 편집", html: PLUS_SVG });
        plus.addEventListener("click", function () { track("ut_hand_action", { action: "edit" }); openVisSheet(); });
        row.appendChild(plus);
      }
    });
  }
  function updateHandActive() {
    const favBtn = $("#hand-favs");
    if (favBtn) {
      const on = view.name === "home" && filter.cat === "fav";
      favBtn.classList.toggle("active", on);
      favBtn.setAttribute("aria-pressed", on ? "true" : "false");
    }
  }

  /* ───────────── 즐겨찾기 · 최근 사용 ───────────── */
  function toggleFav(id) {
    const i = favs.indexOf(id);
    if (i >= 0) { favs.splice(i, 1); toast("즐겨찾기에서 뺐어요."); }
    else { favs.push(id); toast("즐겨찾기에 추가했어요."); }
    U.storage.set(FAV_KEY, favs);
    document.querySelectorAll('[data-star="' + id + '"]').forEach(function (b) { b.setAttribute("aria-pressed", favs.indexOf(id) >= 0 ? "true" : "false"); });
    const ft = $("#favToggle");
    if (ft && active.def && active.def.id === id) {
      const on = favs.indexOf(id) >= 0;
      ft.setAttribute("aria-pressed", on ? "true" : "false");
      ft.innerHTML = U.icon("star", 18) + "<span>" + (on ? "즐겨찾기됨" : "즐겨찾기") + "</span>";
    }
    if (view.name === "home" && (filter.cat === "fav" || !filter.q)) renderListArea();
    refreshDailyFavs();
  }
  function recordRecent(id) {
    recents = [{ id: id, ts: Date.now() }].concat(recents.filter(function (r) { return r && r.id !== id; })).slice(0, 8);
    U.storage.set(RECENT_KEY, recents);
  }

  /* ───────────── 홈 화면 ───────────── */
  function filteredTools() {
    const q = filter.q.trim().toLowerCase();
    const terms = q ? q.split(/\s+/) : [];
    return TOOLS.filter(function (t) {
      if (isHidden(t.id)) return false;
      if (filter.cat === "fav" && favs.indexOf(t.id) < 0) return false;
      if (filter.cat !== "all" && filter.cat !== "fav" && t.cat !== filter.cat) return false;
      if (!terms.length) return true;
      const hay = (t.name + " " + t.sub + " " + t.kw.join(" ") + " " + catName(t.cat) + " " + t.id).toLowerCase();
      return terms.every(function (x) { return hay.indexOf(x) >= 0; });
    });
  }

  function toolCard(t) {
    const on = favs.indexOf(t.id) >= 0;
    return h("article", { class: "tool-card", role: "button", tabindex: "0", "data-id": t.id, "aria-label": t.name + " 열기" },
      h("span", { class: "tc-no", text: pad2(t.no) }),
      h("span", { class: "tc-icon", html: U.icon(t.icon, 22) }),
      h("span", { class: "tc-body" },
        h("span", { class: "tc-title", text: t.name }),
        h("span", { class: "tc-sub", text: t.sub }),
        h("span", { class: "tc-go", text: "열기 →" })
      ),
      h("button", { type: "button", class: "tc-star", "data-star": t.id, "aria-pressed": on ? "true" : "false", "aria-label": t.name + " 즐겨찾기", html: U.icon("star", 22) }),
      h("button", { type: "button", class: "tc-hide", "data-hide": t.id, "aria-label": t.name + " 숨기기", title: "숨기기", html: U.icon("eyeOff", 20) })
    );
  }
  function toolList(list) {
    const wrap = h("div", { class: "tool-list" + (editing ? " editing" : "") });
    list.forEach(function (t) { wrap.appendChild(toolCard(t)); });
    wrap.addEventListener("click", function (e) {
      const hideBtn = e.target.closest(".tc-hide");
      if (hideBtn) { e.stopPropagation(); hideTool(hideBtn.getAttribute("data-hide")); return; }
      const star = e.target.closest(".tc-star");
      if (star) { e.stopPropagation(); toggleFav(star.getAttribute("data-star")); return; }
      const card = e.target.closest(".tool-card");
      if (card) openTool(card.getAttribute("data-id"));
    });
    wrap.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      const card = e.target.closest(".tool-card");
      if (card && e.target === card) { e.preventDefault(); openTool(card.getAttribute("data-id")); }
    });
    return wrap;
  }
  function sectionHead(title, meta) {
    return h("div", { class: "cat-head" }, h("h2", { text: title }), meta ? h("span", { class: "cat-meta", html: meta }) : null);
  }
  function stripBlock(title, items) {
    const row = h("div", { class: "strip-row" });
    items.forEach(function (t) {
      const b = h("button", { type: "button", class: "mini-card", "data-id": t.id },
        h("span", { class: "mc-no", text: pad2(t.no) }), h("span", { text: t.name }));
      b.addEventListener("click", function () { openTool(t.id); });
      row.appendChild(b);
    });
    return h("div", { class: "strip" }, h("div", { class: "strip-head" }, h("h3", { text: title })), row);
  }

  /* ───────────── 오늘의 한 컷 · 데일리 루틴 (100% 로컬) ───────────── */
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function seededRand(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function drawLucky(seedStr) {
    const rnd = seededRand(hashStr(seedStr));
    const set = [];
    while (set.length < 6) { const n = 1 + Math.floor(rnd() * 45); if (set.indexOf(n) < 0) set.push(n); }
    return set.sort(function (a, b) { return a - b; });
  }
  function loadStreak() {
    let s = U.storage.get(STREAK_KEY, null);
    if (!s || typeof s !== "object" || typeof s.count !== "number") s = { last: "", count: 0 };
    return s;
  }
  function loadDaily(today) {
    let ds = U.storage.get(DAILY_KEY, null);
    if (!ds || typeof ds !== "object" || ds.date !== today || !Array.isArray(ds.lucky) || ds.lucky.length !== 6) {
      ds = { date: today, reroll: 0, lucky: drawLucky("lucky:" + today) };
      U.storage.set(DAILY_KEY, ds);
    }
    return ds;
  }
  function checkIn() {
    const now = new Date(), today = U.todayStr(now), yest = U.todayStr(new Date(now.getTime() - U.DAY));
    const s = loadStreak();
    if (s.last === today) { toast("오늘은 이미 출석했어요 — " + s.count + "일째 방문"); return; }
    s.count = s.last === yest ? (s.count || 0) + 1 : 1;
    s.last = today;
    U.storage.set(STREAK_KEY, s);
    toast("🔥 " + s.count + "일째 방문! 오늘도 좋은 하루 보내세요.");
    if (view.name === "home") renderHome();
  }
  function paintFavChips(host) {
    host.innerHTML = "";
    const items = favs.map(byId).filter(function (t) { return t && !isHidden(t.id); }).slice(0, 4);
    if (items.length) {
      items.forEach(function (t) {
        const b = h("button", { type: "button", class: "di-chip", "data-id": t.id, html: U.icon("star", 15) + "<span>" + t.name + "</span>" });
        b.addEventListener("click", function () { openTool(t.id); });
        host.appendChild(b);
      });
      return;
    }
    const starters = STARTER_FAVS.map(byId).filter(function (t) { return t && !isHidden(t.id); }).slice(0, 4);
    if (!starters.length) { host.appendChild(h("span", { class: "di-empty", text: "숨긴 도구를 켜면 바로가기가 여기에 모여요." })); return; }
    starters.forEach(function (t) {
      const b = h("button", { type: "button", class: "di-chip starter", "data-id": t.id, html: U.icon(t.icon, 16) + "<span>" + t.name + "</span>" });
      b.addEventListener("click", function () { openTool(t.id); });
      host.appendChild(b);
    });
  }
  function refreshDailyFavs() {
    const host = $("#dailyFavChips");
    if (host) paintFavChips(host);
  }
  function dailyCard() {
    const now = new Date();
    const today = U.todayStr(now);
    const yest = U.todayStr(new Date(now.getTime() - U.DAY));
    const streak = loadStreak();
    const ds = loadDaily(today);
    const checked = streak.last === today;
    const dateTxt = (now.getMonth() + 1) + "월 " + now.getDate() + "일 " + U.DOW[now.getDay()] + "요일";

    let bigTxt, subTxt;
    if (checked) { bigTxt = streak.count + "일째 방문"; subTxt = "오늘 출석 완료 ✓ · 내일 또 만나요"; }
    else if (streak.last === yest && streak.count > 0) { bigTxt = "오늘 출석 체크"; subTxt = "🔥 " + streak.count + "일째에서 이어서 " + (streak.count + 1) + "일째"; }
    else { bigTxt = "오늘 출석 체크"; subTxt = "눌러서 1일째 시작"; }
    const checkBtn = h("button", { type: "button", class: "daily-check" + (checked ? " done" : ""), id: "dailyCheckin", "aria-pressed": checked ? "true" : "false", "aria-label": "오늘 출석 체크",
      html: "<span class=\"dc-ic\" aria-hidden=\"true\">" + (checked ? "✓" : "🔥") + "</span><span class=\"dc-txt\"><b id=\"dailyStreakBig\">" + bigTxt + "</b><small id=\"dailyStreakSub\">" + subTxt + "</small></span>" });
    checkBtn.addEventListener("click", checkIn);

    const menuBig = h("strong", { class: "di-big", id: "dailyMenu" });
    const menuSub = h("span", { class: "di-sub", id: "dailyMenuCat" });
    function paintMenu() {
      const list = DAILY_MENUS;
      const idx = (hashStr("menu:" + today) + (ds.reroll || 0)) % list.length;
      menuBig.textContent = list[idx].n;
      menuSub.textContent = list[idx].c + " · " + list[idx].t;
    }
    paintMenu();
    const menuReroll = h("button", { type: "button", class: "di-btn", id: "dailyMenuReroll", html: U.icon("refresh", 15) + "<span>새로 뽑기</span>" });
    menuReroll.addEventListener("click", function () {
      ds.reroll = (ds.reroll || 0) + 1;
      U.storage.set(DAILY_KEY, ds);
      paintMenu();
      toast("오늘의 메뉴를 새로 뽑았어요 — " + menuBig.textContent);
    });
    const menuOpen = h("button", { type: "button", class: "di-btn", id: "dailyMenuOpen", html: "<span>메뉴 추천기</span>" + U.icon("arrow", 15) });
    menuOpen.addEventListener("click", function () { openTool("menu"); });

    const luckyRow = h("div", { class: "lucky-row daily-lucky", id: "dailyLucky", "aria-label": "오늘의 행운 번호" });
    ds.lucky.forEach(function (n) {
      const cls = n <= 10 ? "" : n <= 20 ? " n2" : n <= 30 ? " n3" : n <= 40 ? " n4" : " n5";
      luckyRow.appendChild(h("span", { class: "lball" + cls, text: String(n) }));
    });
    const luckyCopy = h("button", { type: "button", class: "di-btn", id: "dailyLuckyCopy", html: U.icon("copy", 15) + "<span>복사</span>" });
    luckyCopy.addEventListener("click", async function () {
      const txt = ds.lucky.join(", ");
      const ok = await copyText(txt);
      if (ok) toast("오늘의 행운 번호를 복사했어요 — " + txt);
    });
    const luckyOpen = h("button", { type: "button", class: "di-btn", id: "dailyLuckyOpen", html: "<span>로또 조합기</span>" + U.icon("arrow", 15) });
    luckyOpen.addEventListener("click", function () { openTool("lotto"); });

    const favWrap = h("div", { class: "fixed-chips", id: "dailyFavChips" });
    paintFavChips(favWrap);

    return h("section", { class: "daily-card", id: "dailyCard", "aria-label": "오늘의 한 컷 · 데일리 루틴" },
      h("div", { class: "daily-head" },
        h("div", { class: "daily-head-txt" },
          h("span", { class: "eyebrow", text: "DAILY · 오늘의 한 컷" }),
          h("h2", { class: "daily-title", id: "dailyDate", html: dateTxt.replace(/(\S+요일)$/, "<em>$1</em>") })
        ),
        checkBtn
      ),
      h("div", { class: "daily-grid" },
        h("div", { class: "daily-item dm-menu" },
          h("span", { class: "di-label", text: "오늘의 추천 메뉴" }),
          menuBig, menuSub,
          h("div", { class: "di-actions" }, menuReroll, menuOpen)
        ),
        h("div", { class: "daily-item dm-lucky" },
          h("span", { class: "di-label", text: "오늘의 행운 번호" }),
          luckyRow,
          h("div", { class: "di-actions" }, luckyCopy, luckyOpen)
        ),
        h("div", { class: "daily-item dm-fixed" },
          h("span", { class: "di-label", text: "내 고정 도구" }),
          favWrap,
          h("span", { class: "di-sub", text: "카드의 ☆를 누르면 여기에 최대 4개까지 고정돼요." })
        )
      )
    );
  }

  function packStrip() {
    const TP = window.ToolPacks;
    if (!TP) return null;
    const row = h("div", { class: "pack-grid", id: "homePacks" });
    TP.list.forEach(function (p) {
      const parts = [
        h("span", { class: "pc-no", text: "PACK " + pad2(p.no) }),
        h("span", { class: "pc-name", text: p.name }),
        h("span", { class: "pc-desc", text: p.tagline }),
        h("span", { class: "pc-meta", text: p.tools.length + "종 · " + p.en }),
      ];
      if (MINI) {
        const b = h("button", { type: "button", class: "pack-card", "data-pack": p.slug, "aria-label": p.name + " 묶음 " + p.tools.length + "종 열기" }, parts);
        b.addEventListener("click", function () { openPackSheet(p.slug); });
        row.appendChild(b);
      } else {
        row.appendChild(h("a", { class: "pack-card", href: "packs/" + p.slug + "/", "data-pack": p.slug, "aria-label": p.name + " 묶음 " + p.tools.length + "종 열기" }, parts));
      }
    });
    return h("section", { class: "home-sec pack-sec", "aria-label": "용도별 묶음" },
      sectionHead("용도별 묶음", "<b>5</b> · PACKS"),
      row
    );
  }

  function renderHome() {
    document.title = "유용한 도구 허브 — 무료 계산기·변환기·미니게임 21선";
    const app = $("#app");
    app.innerHTML = "";
    const shell = h("div", { class: "shell" });

    const topVisText = visibleTools().length + "/" + TOOLS.length;
    const topEdit = h("button", { type: "button", class: "mast-edit", id: "openVisSheetTop", "aria-label": "내 도구 편집 열기", html: U.icon("sliders", 16) + "<span>내 도구 편집 <b id=\"visTopCount\">(" + topVisText + ")</b></span>" });
    topEdit.addEventListener("click", openVisSheet);
    const mast = h("header", { class: "masthead" },
      h("div", { class: "mast-rule" }),
      h("div", { class: "mast-top" },
        h("span", { class: "eyebrow", text: "USEFUL TOOLS · " + TOOLS.length }),
        h("div", { class: "mast-top-right" }, topEdit, h("span", { class: "mast-right", text: "무료 · 광고 없음 · 가입 없음" }))
      ),
      h("h1", { class: "mast-title", html: "매일 쓰는<br><em>유용한 도구</em> " + TOOLS.length + "선" }),
      h("p", { class: "mast-lede", html: "대출·급여·날짜 계산부터 QR, 색상 대비, 수학·과학, 레트로 미니게임까지 — 스마트폰 <b>한 손으로 바로 쓰는</b> 무료 도구 모음이에요. 모든 계산은 이 기기 안에서만 이뤄지고, 광고·로그인·결제는 없어요." }),
      h("div", { class: "mast-stats" },
        h("div", { class: "mast-stat" }, h("strong", { text: visibleTools().length + " / " + TOOLS.length }), h("span", { text: "사용 중인 도구" })),
        h("div", { class: "mast-stat" }, h("strong", { text: String(CATS.length) }), h("span", { text: "분야" })),
        h("div", { class: "mast-stat" }, h("strong", { text: "0" }), h("span", { text: "광고 · 로그인" }))
      )
    );

    const searchInput = h("input", { type: "search", class: "search-input", id: "search", placeholder: "도구 검색 — 예: 대출, QR, 로또, 표준편차", "aria-label": "도구 검색", autocomplete: "off", enterkeyhint: "search" });
    searchInput.value = filter.q;
    const clearBtn = h("button", { type: "button", class: "search-clear", id: "searchClear", "aria-label": "검색어 지우기", html: U.icon("close", 20) });
    clearBtn.hidden = !filter.q;
    const searchWrap = h("div", { class: "search-wrap" }, h("span", { class: "search-icon", html: U.icon("search", 20) }), searchInput, clearBtn);
    searchInput.addEventListener("input", function () {
      filter.q = searchInput.value;
      clearBtn.hidden = !filter.q;
      renderListArea();
    });
    clearBtn.addEventListener("click", function () { searchInput.value = ""; filter.q = ""; clearBtn.hidden = true; renderListArea(); searchInput.focus(); });

    const chipsEl = h("div", { class: "chips", id: "homeCats", role: "tablist", "aria-label": "카테고리" });
    const chipDefs = [{ v: "all", t: "전체", n: visibleTools().length }].concat(CATS.map(function (c) { return { v: c.id, t: c.name, n: countIn(c.id) }; }));
    chipDefs.forEach(function (c) {
      const on = filter.cat === c.v || (filter.cat === "fav" && c.v === "all" && false);
      const b = h("button", { type: "button", class: "chip" + (filter.cat === c.v ? " on" : ""), role: "tab", "aria-selected": filter.cat === c.v ? "true" : "false", "data-cat": c.v },
        h("span", { text: c.t }), h("small", { text: String(c.n) }));
      b.addEventListener("click", function () { filter.cat = c.v; filter.q = ""; renderHome(); });
      chipsEl.appendChild(b);
    });

    const listHost = h("div", { id: "homeList" });
    shell.appendChild(mast);
    shell.appendChild(dailyCard());
    const packs = packStrip();
    if (packs) shell.appendChild(packs);
    shell.appendChild(searchWrap);

    const visText = visibleTools().length + " / " + TOOLS.length + " 사용 중" + (hidden.length ? " · 숨김 " + hidden.length : "");
    const visOpen = h("button", { type: "button", class: "vis-open", id: "openVisSheet", "aria-label": "내 도구 편집 — 표시 관리 열기", html: U.icon("sliders", 19) + '<span class="vo-txt"><b>내 도구 편집 <i id="visBadge">(' + visibleTools().length + '/' + TOOLS.length + ')</i></b><small id="visCount">' + visText + "</small></span>" });
    visOpen.addEventListener("click", openVisSheet);
    const editBtn = h("button", { type: "button", class: "vis-edit" + (editing ? " on" : ""), id: "editToggle", "aria-pressed": editing ? "true" : "false", html: U.icon(editing ? "check" : "eyeOff", 18) + "<span>" + (editing ? "편집 완료" : "숨기기 강조") + "</span>" });
    editBtn.addEventListener("click", function () {
      editing = !editing;
      renderHome();
      if (editing) toast("카드의 ‘숨기기’ 버튼을 눌러 필요 없는 도구를 숨겨요.");
    });
    const visRow = h("div", { class: "vis-row", id: "visRow" }, visOpen, editBtn,
      editing ? h("p", { class: "vis-edit-note", id: "editNote", text: "숨기기 강조 모드 — 카드 오른쪽 ‘숨기기’ 버튼을 눌러 도구를 숨겨요. 다시 켜려면 ‘내 도구 편집’을 열어 주세요." }) : null
    );
    shell.appendChild(visRow);
    shell.appendChild(h("nav", { class: "cats-row", "aria-label": "카테고리 필터" }, chipsEl));
    shell.appendChild(listHost);
    shell.appendChild(h("div", { class: "voc-foot", id: "vocFoot" },
      h("button", { type: "button", class: "vocw-trigger", "data-voc-open": "1", "aria-label": "의견·불만 남기기 — 마음·불만 소리함 열기" }, "💜 의견·불만 남기기"),
      h("p", { class: "voc-foot-note", text: "불편했던 점을 남겨 주시면 3층으로 정리해 다음 업데이트에 반영해요. 이 기기에만 저장돼요." })
    ));
    app.appendChild(shell);
    renderListArea();
    updateHandActive();
  }

  function openVisSheet() {
    const wrap = h("div", null);
    const summary = h("p", { class: "mini-note vis-summary", id: "visSummary" });
    function refreshSummary() {
      summary.textContent = visibleTools().length + " / " + TOOLS.length + " 사용 중 · 숨김 " + hidden.length + "개";
    }
    function syncRows() {
      wrap.querySelectorAll(".vis-item").forEach(function (row) {
        row.setAttribute("aria-checked", isHidden(row.getAttribute("data-id")) ? "false" : "true");
      });
    }
    function applyHidden(next, msg) {
      hidden = next.slice();
      saveHidden();
      syncRows();
      refreshSummary();
      if (view.name === "home") renderHome();
      if (msg) toast(msg);
    }
    const quick = h("div", { class: "vis-quick" },
      (function () { const b = h("button", { type: "button", class: "btn primary", id: "visAllOn", text: "전체 켜기" }); b.addEventListener("click", function () { applyHidden([], "모든 도구를 켰어요. (" + TOOLS.length + " / " + TOOLS.length + ")"); }); return b; })(),
      (function () { const b = h("button", { type: "button", class: "btn", id: "visRecommended", text: "추천만 남기기" }); b.addEventListener("click", function () { applyHidden(TOOLS.filter(function (t) { return RECOMMENDED.indexOf(t.id) < 0; }).map(function (t) { return t.id; }), "추천 도구 " + RECOMMENDED.length + "개만 남겼어요."); }); return b; })(),
      (function () { const b = h("button", { type: "button", class: "btn ghost", id: "visReset", text: "초기화" }); b.addEventListener("click", function () { applyHidden([], "표시 설정을 초기화했어요."); }); return b; })()
    );
    const list = h("div", { class: "vis-list", id: "visList" });
    TOOLS.forEach(function (t) {
      const row = h("button", { type: "button", class: "vis-item", id: "vis-item-" + t.id, role: "switch", "aria-checked": isHidden(t.id) ? "false" : "true", "data-id": t.id },
        h("span", { class: "vi-no", text: pad2(t.no) }),
        h("span", { class: "vi-body" }, h("span", { class: "vi-name", text: t.name }), h("span", { class: "vi-cat", text: catName(t.cat) })),
        h("span", { class: "vi-switch", "aria-hidden": "true", html: "<i></i>" })
      );
      row.addEventListener("click", function () {
        const on = row.getAttribute("aria-checked") === "true";
        if (on) { if (!isHidden(t.id)) hidden.push(t.id); }
        else { hidden = hidden.filter(function (x) { return x !== t.id; }); }
        applyHidden(hidden, on ? "‘" + t.name + "’ 숨김" : "‘" + t.name + "’ 다시 표시");
      });
      list.appendChild(row);
    });
    wrap.appendChild(sheetHeader("표시 관리 — 내 도구 편집"));
    wrap.appendChild(summary);
    wrap.appendChild(quick);
    wrap.appendChild(list);
    wrap.appendChild(h("p", { class: "mini-note", text: "숨긴 도구는 이 기기에만 저장돼요. 언제든 여기서 다시 켜거나 ‘전체 켜기’로 되돌릴 수 있어요." }));
    refreshSummary();
    openSheet(wrap);
  }

  function visEmptyCard() {
    const openBtn = h("button", { type: "button", class: "btn primary", id: "emptyVisOpen", text: "표시 관리 열기" });
    openBtn.addEventListener("click", openVisSheet);
    const allBtn = h("button", { type: "button", class: "btn", id: "emptyVisAll", text: "전체 켜기" });
    allBtn.addEventListener("click", function () {
      hidden = []; saveHidden(); toast("21개 도구를 모두 켰어요."); renderHome();
    });
    return h("div", { class: "vis-empty", id: "visEmpty" },
      h("span", { class: "ve-ic", html: U.icon("eyeOff", 28) }),
      h("h3", { text: "표시할 도구가 없어요" }),
      h("p", { text: "표시 관리에서 필요한 도구를 다시 켜 주세요. ‘전체 켜기’로 21개를 한 번에 복원할 수도 있어요." }),
      h("div", { class: "ve-actions" }, openBtn, allBtn)
    );
  }

  function renderListArea() {
    const host = $("#homeList");
    if (!host) return;
    host.innerHTML = "";
    if (!visibleTools().length) {
      host.appendChild(visEmptyCard());
      updateHandActive();
      return;
    }
    const q = filter.q.trim();
    if (filter.cat === "all" && !q) {
      if (favs.length) {
        const items = favs.map(byId).filter(function (t) { return t && !isHidden(t.id); });
        if (items.length) host.appendChild(stripBlock("FAVORITES · 즐겨찾기", items));
      }
      if (recents.length) {
        const items = recents.map(function (r) { return byId(r.id); }).filter(function (t) { return t && !isHidden(t.id); });
        if (items.length) host.appendChild(stripBlock("RECENT · 최근 사용", items));
      }
      CATS.forEach(function (c) {
        const list = visibleTools().filter(function (t) { return t.cat === c.id; });
        if (!list.length) return;
        const sec = h("section", { class: "home-sec", "data-cat": c.id },
          sectionHead(c.name, "<b>" + list.length + "</b> · " + c.en),
          toolList(list)
        );
        host.appendChild(sec);
      });
    } else {
      const list = filteredTools();
      let title, meta = "<b>" + list.length + "</b>개";
      if (filter.cat === "fav") title = "즐겨찾기";
      else if (q) title = "‘" + q + "’ 검색 결과";
      else title = catName(filter.cat);
      const sec = h("section", { class: "home-sec" }, sectionHead(title, meta));
      if (!list.length) {
        const msg = filter.cat === "fav" ? "아직 즐겨찾기에 핀한 도구가 없어요. 카드 오른쪽 별을 눌러 추가해 보세요."
          : (hidden.length ? "표시 중인 도구에서 검색 결과가 없어요. ‘표시 관리’에서 숨긴 도구를 다시 켜 보세요." : "검색 결과가 없어요. 다른 낱말로 찾아보거나 카테고리를 골라 보세요.");
        sec.appendChild(h("p", { class: "empty-note", text: msg }));
      } else sec.appendChild(toolList(list));
      host.appendChild(sec);
    }
    updateHandActive();
  }

  /* ───────────── 도구 화면 ───────────── */
  function openTool(id) {
    if (!byId(id)) return;
    if (MINI) { view = { name: "tool", id: id }; render(); return; }
    const target = "#/tool/" + id;
    if (location.hash !== target) location.hash = target;
    else { view = { name: "tool", id: id }; render(); }
  }

  function buildActionBar() {
    const isToss = !!window.UT_TOSS;
    const defs = [
      { a: "copy", t: "복사", i: "copy" },
      { a: "png", t: isToss ? "이미지" : "카드 저장", i: "image" },
      { a: "file", t: "파일 저장", i: "download" },
      { a: "share", t: "공유", i: "share" },
    ].filter(function (d) { return !(isToss && d.a === "file"); });
    const bar = h("div", { class: "action-bar" + (defs.length === 3 ? " three" : ""), id: "actionBar", role: "toolbar", "aria-label": "결과 저장 · 공유" });
    defs.forEach(function (d) {
      const b = h("button", { type: "button", class: "action-btn", id: "act-" + d.a, "data-act": d.a, "aria-label": d.t, html: U.icon(d.i, 19) + "<span>" + d.t + "</span>" });
      b.addEventListener("click", function () { onAction(d.a); });
      bar.appendChild(b);
    });
    return bar;
  }

  // 도구 화면을 떠날 때(홈 복귀·다른 도구 열기) 타이머·키보드 리스너를 반드시 정리한다.
  function teardownActive() {
    if (active.inst && active.inst.destroy) { try { active.inst.destroy(); } catch (e) {} }
    active = { def: null, inst: null, result: null };
    document.body.classList.remove("menu-clay-theme");
  }

  function renderTool(id) {
    const def = byId(id);
    if (!def) { goHome(); return; }
    teardownActive();
    // 이 마운트 전용 상태 객체 — 다른 도구로 옮긴 뒤 늦게 도착한 콜백(디바운스 등)이 새 도구 결과를 덮어쓰지 않게 한다.
    const run = { def: def, inst: null, result: null };
    active = run;
    recordRecent(id);
    document.title = def.name + " · 유용한 도구 허브";

    const app = $("#app");
    app.innerHTML = "";
    const shell = h("div", { class: "tool-shell tool-view" });
    const back = h("button", { type: "button", class: "back-btn", id: "toolBack", html: U.icon("back", 20) + "<span>전체 도구</span>" });
    back.addEventListener("click", function () { goHome(); });

    const favOn = favs.indexOf(id) >= 0;
    const favBtn = h("button", { type: "button", class: "fav-toggle", id: "favToggle", "aria-pressed": favOn ? "true" : "false", html: U.icon("star", 18) + "<span>" + (favOn ? "즐겨찾기됨" : "즐겨찾기") + "</span>" });
    favBtn.addEventListener("click", function () { toggleFav(id); });

    const head = h("header", { class: "tool-head" },
      h("span", { class: "eyebrow", text: "NO." + pad2(def.no) + " · " + catName(def.cat) }),
      h("div", { class: "tool-head-row" },
        h("h1", { class: "tool-title", text: def.name }),
        favBtn
      ),
      h("p", { class: "tool-sub", text: def.sub })
    );
    const TP = window.ToolPacks;
    let headLinks = null;
    if (TP) {
      const slug = TP.slugOf(id), pk = TP.packOf(id);
      const standaloneLink = MINI ? null : h("a", { class: "link-btn", id: "standaloneLink", href: "tools/" + slug + "/", html: U.icon("arrow", 17) + "<span>단독 페이지</span>" });
      let packLink = null;
      if (pk) {
        if (MINI) {
          packLink = h("button", { type: "button", class: "link-btn", id: "toolPackLink", html: "<span>묶음 · " + pk.name + " " + pk.tools.length + "종</span>" });
          packLink.addEventListener("click", function () { openPackSheet(pk.slug); });
        } else {
          packLink = h("a", { class: "link-btn", id: "toolPackLink", href: "packs/" + pk.slug + "/", html: "<span>묶음 · " + pk.name + " " + pk.tools.length + "종</span>" });
        }
      }
      const copyUrlBtn = h("button", { type: "button", class: "link-btn", id: "copyToolUrl", html: U.icon("copy", 17) + "<span>단독 링크 복사</span>" });
      copyUrlBtn.addEventListener("click", async function () {
        const ok = await copyText(TP.urlTool(id));
        if (ok) toast("단독 페이지 링크를 복사했어요.");
      });
      headLinks = h("div", { class: "tool-links", id: "toolLinks" }, standaloneLink, packLink, copyUrlBtn);
    }
    const toolBody = h("div", { class: "tool-body", id: "toolBody" });
    const resultWrap = h("div", { id: "resultWrap" });
    const actionBar = buildActionBar();
    shell.appendChild(back);
    shell.appendChild(head);
    if (headLinks) shell.appendChild(headLinks);
    shell.appendChild(toolBody);
    shell.appendChild(resultWrap);
    shell.appendChild(actionBar);
    app.appendChild(shell);

    const api = {
      setResult: function (res) {
        if (active !== run) return;
        active.result = res || null;
        renderResult();
      },
      toast: toast,
    };
    try {
      active.inst = def.mount(toolBody, api) || null;
    } catch (e) {
      toolBody.appendChild(h("p", { class: "empty-note", text: "도구를 불러오다 문제가 생겼어요. 페이지를 새로고침해 주세요." }));
      if (window.console && console.error) console.error(e);
    }
    renderResult();
    window.scrollTo(0, 0);
    updateHandActive();
    track("ut_tool_open", { tool: id });
  }

  function renderResult() {
    const wrap = $("#resultWrap");
    if (!wrap) return;
    wrap.innerHTML = "";
    const r = active.result;
    if (!r) {
      wrap.appendChild(h("div", { class: "result-placeholder", id: "resultPlaceholder", text: "값을 입력하면 결과가 여기에 바로 나타나요." }));
      setActionState(false);
      return;
    }
    setActionState(true);
    const card = h("section", { class: "result-card", id: "resultCard", "aria-live": "polite" },
      h("div", { class: "r-eyebrow", text: "RESULT · " + catName(active.def.cat) }),
      h("div", { class: "r-big-label", id: "resultBigLabel", text: r.bigLabel || "" }),
      h("div", { class: "r-big", id: "resultBig", text: r.big || "" })
    );
    if (r.rows && r.rows.length) {
      const dl = h("dl", { class: "r-rows", id: "resultRows" });
      r.rows.forEach(function (row) {
        dl.appendChild(h("div", { class: "r-row" }, h("dt", { text: row.label }), h("dd", { text: String(row.value) })));
      });
      card.appendChild(dl);
    }
    if (r.table && r.table.rows && r.table.rows.length) {
      const table = h("table", { class: "r-table", id: "resultTable" });
      table.appendChild(h("thead", null, h("tr", null, r.table.head.map(function (th) { return h("th", { text: th }); }))));
      const tb = h("tbody");
      r.table.rows.slice(0, 12).forEach(function (row) {
        tb.appendChild(h("tr", null, row.map(function (td) { return h("td", { text: String(td) }); })));
      });
      table.appendChild(tb);
      card.appendChild(h("div", { class: "r-table-wrap" }, table));
      card.appendChild(tableCards(r.table));
      if (r.table.rows.length > 12) card.appendChild(h("p", { class: "mini-note", text: "표는 앞 12행까지 보여요. 전체 표는 '파일 저장'으로 받을 수 있어요." }));
    }
    if (r.note) card.appendChild(h("p", { class: "r-note", text: r.note }));
    wrap.appendChild(card);
  }
  // 좁은 화면(≤540px)에서는 가로 스크롤 표 대신 연도별 카드 목록으로 보여 준다.
  // 값은 표(r.table)와 완전히 같은 문자열을 그대로 쓴다(CSV·텍스트·PNG 데이터는 그대로 r.table·r.csv 사용).
  function tableCards(tbl) {
    const box = h("div", { class: "sch-cards", id: "resultCards" });
    const head = tbl.head || [];
    tbl.rows.slice(0, 12).forEach(function (row) {
      const title = String(row[0] == null ? "" : row[0]);
      const m = title.match(/^(.+?)\s*\((.+)\)$/);
      const hd = h("div", { class: "sch-head" },
        h("span", { class: "sch-title", text: m ? m[1] : title }),
        m ? h("span", { class: "sch-sub", text: m[2] }) : null
      );
      const grid = h("div", { class: "sch-grid" });
      for (let i = 1; i < row.length; i++) {
        grid.appendChild(h("div", { class: "sch-item" },
          h("span", { class: "sch-k", text: String(head[i] == null ? "" : head[i]) }),
          h("span", { class: "sch-v", text: String(row[i]) })
        ));
      }
      box.appendChild(h("div", { class: "sch-card" }, hd, grid));
    });
    return box;
  }
  function setActionState(enabled) {
    document.querySelectorAll(".action-btn").forEach(function (b) {
      b.style.opacity = enabled ? "1" : ".45";
    });
  }

  /* ───────────── 결과 액션: 복사 · PNG 카드 · 파일 · 공유 ───────────── */
  const NO_RESULT = "먼저 값을 입력해 결과를 만들어 주세요.";
  function shareTextOf(r) {
    if (r.text) return r.text;
    const lines = [];
    if (r.bigLabel) lines.push(r.bigLabel + ": " + r.big);
    (r.rows || []).forEach(function (row) { lines.push(row.label + ": " + row.value); });
    return lines.join("\n");
  }
  function legacyCopy(text) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;";
      document.body.appendChild(ta);
      ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }
  async function copyText(text) {
    if (window.UT_TOSS && typeof window.UT_TOSS.copy === "function") {
      try { const ok = await window.UT_TOSS.copy(text); if (ok) return true; } catch (e) {}
    }
    if (U.safeCopy) {
      try { const ok = await U.safeCopy(text); if (ok) return true; } catch (e) {}
    }
    // 웹에서는 위 U.safeCopy(clipboard-web.js)가 브라우저 클립보드 API로 복사한다.
    // 피클 미니앱에는 clipboard-web.js 가 없어, 탭 처리 안에서 바로 execCommand('copy') 를 시도하고
    // 실패하면 선택된 텍스트 시트(길게 눌러 복사)를 띄운다.
    if (legacyCopy(text)) return true;
    openTextSheet("복사하기 — 길게 눌러 복사", text, "복사가 막혀 아래 글을 전체 선택했어요. 선택된 글을 길게 눌러 '복사'를 골라 주세요.");
    return false;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.rel = "noopener";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1500);
  }

  function truncateText(g, text, maxW) {
    text = String(text);
    if (g.measureText(text).width <= maxW) return text;
    let t = text;
    while (t.length > 1 && g.measureText(t + "…").width > maxW) t = t.slice(0, -1);
    return t + "…";
  }
  function wrapLines(g, text, maxW, maxLines) {
    const words = String(text).split(/\s+/).filter(Boolean);
    const lines = []; let cur = "";
    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const test = cur ? cur + " " + w : w;
      if (g.measureText(test).width <= maxW) { cur = test; continue; }
      if (cur) { lines.push(cur); cur = w; } else {
        // 긴 단어는 글자 단위로 자름
        let chunk = "";
        for (const ch of w) { if (g.measureText(chunk + ch).width > maxW) { lines.push(chunk); chunk = ch; } else chunk += ch; }
        cur = chunk;
      }
      if (lines.length >= maxLines) break;
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    if (lines.length === maxLines && (cur !== lines[lines.length - 1] || words.length > lines.join(" ").split(/\s+/).length)) {
      // 넘치는 부분은 마지막 줄을 줄여서 말줄임
      let last = lines[lines.length - 1];
      while (last.length > 1 && g.measureText(last + "…").width > maxW) last = last.slice(0, -1);
      lines[lines.length - 1] = last + "…";
    }
    return lines;
  }

  async function drawResultCard(r, def) {
    try {
      if (document.fonts && document.fonts.load) {
        await Promise.all([
          document.fonts.load('700 60px "Pretendard"'),
          document.fonts.load('600 30px "Pretendard"'),
          document.fonts.load('500 26px "Pretendard"'),
        ]);
      }
    } catch (e) {}
    const W = 1080, H = 1350;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const g = c.getContext("2d");
    function rr(x, y, w, h, rad) {
      const q = Math.min(rad, w / 2, h / 2);
      g.beginPath(); g.moveTo(x + q, y);
      g.arcTo(x + w, y, x + w, y + h, q); g.arcTo(x + w, y + h, x, y + h, q);
      g.arcTo(x, y + h, x, y, q); g.arcTo(x, y, x + w, y, q); g.closePath();
    }
    function blob(bx, by, rad, col) {
      const gr = g.createRadialGradient(bx, by, 0, bx, by, rad);
      gr.addColorStop(0, col); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    }
    // 클린 파스텔 배경 + 흰 둥근 카드
    g.fillStyle = "#EDF5FB"; g.fillRect(0, 0, W, H);
    blob(60, 30, 520, "rgba(191,223,244,.85)");
    blob(1050, 70, 460, "rgba(207,226,198,.8)");
    blob(540, 1330, 560, "rgba(251,232,180,.7)");
    g.save();
    g.shadowColor = "rgba(54,94,130,.20)"; g.shadowBlur = 44; g.shadowOffsetY = 18;
    rr(48, 48, W - 96, H - 96, 56); g.fillStyle = "#FFFFFF"; g.fill();
    g.restore();
    g.textBaseline = "alphabetic";
    // 상단 칩
    rr(96, 104, 326, 56, 28); g.fillStyle = "#E6F3FC"; g.fill();
    g.textAlign = "left"; g.fillStyle = "#2E6E9A"; g.font = "700 24px Pretendard, sans-serif";
    g.fillText("USEFUL TOOLS · NO." + pad2(def.no), 122, 141);
    const catTxt = catName(def.cat);
    g.font = "700 24px Pretendard, sans-serif";
    const cw = g.measureText(catTxt).width + 48;
    rr(W - 96 - cw, 104, cw, 56, 28); g.fillStyle = "#EBF4E6"; g.fill();
    g.textAlign = "right"; g.fillStyle = "#46714C";
    g.fillText(catTxt, W - 120, 141);
    // 제목
    g.textAlign = "left"; g.fillStyle = "#1F2B37"; g.font = "700 60px Pretendard, sans-serif";
    const titleLines = wrapLines(g, def.name, W - 192, 2);
    let y = 266;
    titleLines.forEach(function (line) { g.fillText(line, 96, y); y += 76; });
    rr(96, y - 40, 112, 12, 6); g.fillStyle = "#8CC2E6"; g.fill();
    // 핵심 숫자
    let yy = y + 50;
    g.fillStyle = "#7C8B99"; g.font = "500 28px Pretendard, sans-serif";
    g.fillText(truncateText(g, r.bigLabel || "", W - 192), 96, yy);
    yy += 36;
    const big = String(r.big || "");
    let fs = 86;
    do { g.font = "700 " + fs + 'px Pretendard, sans-serif'; if (g.measureText(big).width <= W - 192) break; fs -= 4; } while (fs > 30);
    g.fillStyle = "#1F2B37";
    yy += fs * 0.9;
    g.fillText(truncateText(g, big, W - 192), 96, yy);
    // 상세 행
    const rows = (r.rows || []).slice(0, 8);
    let ry = yy + 66;
    rows.forEach(function (row) {
      if (ry > 1120) return;
      g.fillStyle = "#E6F0F7"; g.fillRect(96, ry - 32, W - 192, 2);
      g.textAlign = "left"; g.fillStyle = "#7C8B99"; g.font = "500 26px Pretendard, sans-serif";
      g.fillText(truncateText(g, row.label, (W - 220) * 0.52), 96, ry + 22);
      g.textAlign = "right"; g.fillStyle = "#22303D"; g.font = "600 30px Pretendard, sans-serif";
      g.fillText(truncateText(g, String(row.value), (W - 220) * 0.48), W - 96, ry + 22);
      ry += 66;
    });
    // 하단
    g.fillStyle = "#E1EDF6"; g.fillRect(96, 1196, W - 192, 2);
    g.textAlign = "left"; g.fillStyle = "#7C8B99"; g.font = "500 22px Pretendard, sans-serif";
    g.fillText("무료 · 광고 없음 · 기기 안에서만 계산", 96, 1242);
    g.textAlign = "right"; g.fillText("USEFUL TOOLS", W - 96, 1242);
    g.textAlign = "left"; g.fillStyle = "#A5B4C1"; g.font = "500 20px Pretendard, sans-serif";
    g.fillText("hyunseok1220.github.io/korean-name-hangul-studio/useful-tools", 96, 1280);
    return await new Promise(function (resolve) { c.toBlob(function (b) { resolve(b); }, "image/png"); });
  }

  function buildMd(r, def) {
    const now = new Date();
    const date = U.todayStr(now) + " " + pad2(now.getHours()) + ":" + pad2(now.getMinutes());
    const lines = ["# " + def.name + " 결과", "", "- 계산 시각: " + date, "", "## 핵심", "", "**" + (r.bigLabel || "결과") + "**: " + (r.big || ""), "", "## 상세", "", "| 항목 | 값 |", "| --- | --- |"];
    (r.rows || []).forEach(function (row) { lines.push("| " + String(row.label).replace(/\|/g, "\\|") + " | " + String(row.value).replace(/\|/g, "\\|") + " |"); });
    if (r.table && r.table.rows && r.table.rows.length) {
      lines.push("", "## 표", "", "| " + r.table.head.join(" | ") + " |", "| " + r.table.head.map(function () { return "---"; }).join(" | ") + " |");
      r.table.rows.forEach(function (row) { lines.push("| " + row.join(" | ") + " |"); });
    }
    if (r.note) lines.push("", "> " + r.note);
    lines.push("", "---", "유용한 도구 허브 · " + HUB_URL);
    return lines.join("\n") + "\n";
  }

  function blobToDataURL(blob) {
    return new Promise(function (resolve) {
      try {
        const fr = new FileReader();
        fr.onload = function () { resolve(String(fr.result || "")); };
        fr.onerror = function () { resolve(""); };
        fr.readAsDataURL(blob);
      } catch (e) { resolve(""); }
    });
  }
  async function actPng() {
    const r = active.result, def = active.def;
    if (!r) { toast(NO_RESULT); return; }
    let blob = null;
    try { blob = r.png ? await r.png() : await drawResultCard(r, def); } catch (e) { blob = null; }
    if (!blob) { toast("이미지를 만들지 못했어요."); return; }
    const filename = "usefultools-" + def.id + "-card.png";
    if ((window.UT_TOSS && typeof window.UT_TOSS.showImage === "function") || MINI) {
      let url = await blobToDataURL(blob);
      if (!url) url = URL.createObjectURL(blob);
      openImageSheet(url, filename);
      toast("이미지를 길게 눌러 사진에 저장할 수 있어요.");
      track("ut_result_png_card", { tool: def.id, via: MINI ? "mini_image" : "toss_image" });
      return;
    }
    downloadBlob(blob, filename);
    toast("결과 카드 PNG를 저장했어요.");
    track("ut_result_png_card", { tool: def.id, via: "download" });
  }
  function actFile() {
    const r = active.result, def = active.def;
    if (!r) { toast(NO_RESULT); return; }
    if (r.file) {
      downloadBlob(new Blob([r.file.content], { type: r.file.mime || "application/octet-stream" }), r.file.name);
      toast(r.file.name.split(".").pop().toUpperCase() + " 파일을 저장했어요.");
    } else if (r.csv) {
      downloadBlob(new Blob(["\uFEFF" + r.csv], { type: "text/csv;charset=utf-8" }), "usefultools-" + def.id + ".csv");
      toast("CSV 파일을 저장했어요.");
    } else {
      downloadBlob(new Blob([buildMd(r, def)], { type: "text/markdown;charset=utf-8" }), "usefultools-" + def.id + ".md");
      toast("MD 파일을 저장했어요.");
    }
    track("ut_file_save", { tool: def.id });
  }
  async function actCopy() {
    if (!active.result) { toast(NO_RESULT); return; }
    const ok = await copyText(shareTextOf(active.result));
    if (ok) { toast("결과를 복사했어요."); track("ut_result_copy", { tool: active.def.id, via: "copy" }); }
  }
  async function quickShare(title, text) {
    if (window.UT_TOSS && typeof window.UT_TOSS.share === "function") {
      try { const handled = await window.UT_TOSS.share(title, text); if (handled) return; } catch (e) {}
    }
    if (!MINI && typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try { await navigator.share({ title: title, text: text }); toast("공유했어요."); track("ut_share_sent", { via: "web" }); return; }
      catch (e) { if (e && e.name === "AbortError") return; }
    }
    openTextSheet("공유하기", text, "이 브라우저에서는 공유 API를 쓸 수 없어요. 아래 글을 복사해서 노트북·친구에게 보내 보세요.");
  }
  async function actShare() {
    if (view.name === "tool" && active.def) {
      if (!active.result) { toast(NO_RESULT); return; }
      const toolUrl = window.ToolPacks ? window.ToolPacks.urlTool(active.def.id) : HUB_URL;
      await quickShare(active.def.name + " · 유용한 도구 허브", shareTextOf(active.result) + "\n\n" + toolUrl);
    } else {
      await quickShare("유용한 도구 허브", HUB_TEXT);
    }
  }
  function onAction(act) {
    if (act === "copy") return actCopy();
    if (act === "png") return actPng();
    if (act === "file") return actFile();
    if (act === "share") return actShare();
  }

  /* ───────────── 시트(모달) ───────────── */
  function closeSheet() {
    const root = $("#overlayRoot");
    if (root) root.innerHTML = "";
    if (sheetKeyHandler) { document.removeEventListener("keydown", sheetKeyHandler); sheetKeyHandler = null; }
  }
  function openSheet(node) {
    closeSheet();
    const root = $("#overlayRoot");
    const backdrop = h("div", { class: "sheet-backdrop", id: "sheetBackdrop" });
    const sheet = h("div", { class: "sheet", role: "dialog", "aria-modal": "true" }, h("div", { class: "sheet-grip" }), node);
    backdrop.appendChild(sheet);
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) closeSheet(); });
    root.appendChild(backdrop);
    sheetKeyHandler = function (e) { if (e.key === "Escape") closeSheet(); };
    document.addEventListener("keydown", sheetKeyHandler);
    return sheet;
  }
  function sheetHeader(title) {
    const close = h("button", { type: "button", class: "sheet-close", "aria-label": "닫기", html: U.icon("close", 22) });
    close.addEventListener("click", closeSheet);
    return h("div", { class: "sheet-head" }, h("h2", { text: title }), close);
  }

  function openTextSheet(title, text, note) {
    const ta = h("textarea", { class: "sheet-text", id: "sheetText", readonly: true, rows: "7", "aria-label": "공유 · 복사할 텍스트" });
    ta.value = text;
    const copyBtn = h("button", { type: "button", class: "btn primary", id: "sheetCopy", html: U.icon("copy", 18) + "<span>복사</span>" });
    const selectBtn = h("button", { type: "button", class: "btn", id: "sheetSelect", text: "전체 선택" });
    const closeBtn = h("button", { type: "button", class: "btn ghost", id: "sheetCloseBtn", text: "닫기" });
    copyBtn.addEventListener("click", async function () {
      let ok = false;
      if (U.safeCopy) {
        try { ok = await U.safeCopy(text); } catch (e) {}
      }
      if (!ok) ok = legacyCopy(text);
      ta.focus(); ta.select();
      ta.classList.add("is-selected");
      toast(ok ? "복사했어요." : "전체 선택했어요 — 길게 눌러 복사해 주세요.");
    });
    selectBtn.addEventListener("click", function () {
      ta.focus(); ta.select();
      try { ta.setSelectionRange(0, ta.value.length); } catch (e) {}
      toast("전체 선택했어요. 이제 복사할 수 있어요.");
    });
    closeBtn.addEventListener("click", closeSheet);
    const node = h("div", null, sheetHeader(title),
      note ? h("p", { class: "mini-note", text: note, style: "margin:0 0 12px" }) : null,
      ta,
      h("div", { class: "sheet-actions" }, copyBtn, selectBtn),
      h("div", { class: "sheet-actions", style: "grid-template-columns:1fr" }, closeBtn)
    );
    openSheet(node);
    setTimeout(function () { try { ta.focus(); ta.select(); ta.classList.add("is-selected"); } catch (e) {} }, 30);
  }
  function openImageSheet(url, filename) {
    const img = h("img", { class: "share-poster", src: url, alt: "결과 카드 이미지 — 길게 눌러 저장" });
    const node = h("div", null, sheetHeader("결과 카드 이미지"),
      h("p", { class: "mini-note", text: "이미지를 길게 눌러 '사진에 저장'을 골라 주세요. (" + filename + ")", style: "margin:0 0 12px" }),
      img,
      h("div", { class: "sheet-actions", style: "grid-template-columns:1fr" }, (function () { const b = h("button", { type: "button", class: "btn", text: "닫기" }); b.addEventListener("click", closeSheet); return b; })())
    );
    openSheet(node);
  }

  function openPackSheet(slug) {
    const TP = window.ToolPacks;
    const pk = TP ? TP.bySlug(slug) : null;
    if (!pk) return;
    const list = h("div", { class: "sheet-list", id: "packSheetList" });
    pk.tools.forEach(function (tid) {
      const d = byId(tid);
      if (!d) return;
      const b = h("button", { type: "button", class: "sheet-item", "data-id": tid },
        h("span", { text: pad2(d.no) + " · " + d.name }),
        h("span", { class: "si-meta", text: "열기" }));
      b.addEventListener("click", function () { closeSheet(); openTool(tid); });
      list.appendChild(b);
    });
    openSheet(h("div", null, sheetHeader("묶음 · " + pk.name + " " + pk.tools.length + "종"),
      h("p", { class: "mini-note", text: pk.tagline + " — " + pk.lede, style: "margin:0 0 10px" }),
      list
    ));
  }

  function openCatSheet() {
    const items = [{ v: "all", name: "전체 도구", n: TOOLS.length }].concat(CATS.map(function (c) { return { v: c.id, name: c.name, n: countIn(c.id) }; }));
    const list = h("div", { class: "sheet-list", id: "catSheetList" });
    items.forEach(function (it) {
      const on = filter.cat === it.v;
      const b = h("button", { type: "button", class: "sheet-item" + (on ? " on" : ""), "data-cat": it.v },
        h("span", { text: it.name }), h("span", { class: "si-meta", text: it.n + "개" + (on ? " · 선택됨" : "") }));
      b.addEventListener("click", function () {
        filter.cat = it.v; filter.q = "";
        closeSheet();
        goHome();
      });
      list.appendChild(b);
    });
    openSheet(h("div", null, sheetHeader("카테고리"), list));
  }
  function relTime(ts) {
    const d = new Date(ts);
    const today = U.todayStr();
    const ds = U.todayStr(d);
    return (ds === today ? "오늘 " : ds) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }
  function openRecentSheet() {
    const items = recents.map(function (r) { return { r: r, t: byId(r.id) }; }).filter(function (x) { return x.t; });
    const list = h("div", { class: "sheet-list", id: "recentSheetList" });
    if (!items.length) list.appendChild(h("p", { class: "empty-note", text: "최근에 연 도구가 없어요. 도구를 열면 여기에 기록돼요." }));
    items.forEach(function (x) {
      const b = h("button", { type: "button", class: "sheet-item", "data-id": x.t.id },
        h("span", { text: pad2(x.t.no) + " · " + x.t.name }), h("span", { class: "si-meta", text: relTime(x.r.ts) }));
      b.addEventListener("click", function () { closeSheet(); openTool(x.t.id); });
      list.appendChild(b);
    });
    openSheet(h("div", null, sheetHeader("최근 사용"), list));
  }

  /* ───────────── 원핸드 바 동작 ───────────── */
  function goHome() {
    if (MINI) { view = { name: "home" }; render(); return; }
    if (location.hash !== "#/" && location.hash !== "") { location.hash = "#/"; }
    else { view = { name: "home" }; render(); }
  }
  function focusSearch() {
    const el = $("#search");
    if (el) { el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) {} el.scrollIntoView({ block: "center", behavior: "smooth" }); }
  }
  function onHand(k) {
    track("ut_hand_action", { action: k });
    if (k === "search") {
      if (view.name !== "home") { filter = { cat: "all", q: "" }; goHome(); setTimeout(focusSearch, 60); }
      else { window.scrollTo({ top: 0, behavior: "smooth" }); focusSearch(); }
    } else if (k === "cats") openCatSheet();
    else if (k === "favs") {
      filter.cat = filter.cat === "fav" ? "all" : "fav"; filter.q = "";
      if (!favs.length) toast("즐겨찾기에 핀한 도구가 없어요. 카드의 별을 눌러 추가해 보세요.");
      closeSheet();
      if (view.name !== "home") goHome(); else renderHome();
    } else if (k === "recent") openRecentSheet();
    else if (k === "share") actShare();
  }

  /* ───────────── 라우팅 & 부팅 ───────────── */
  function parseHash() {
    const mh = (location.hash || "").match(/^#\/tool\/([a-z0-9-]+)/);
    if (mh && byId(mh[1])) return { name: "tool", id: mh[1] };
    return { name: "home" };
  }
  function render() {
    closeSheet();
    if (view.name === "tool") renderTool(view.id);
    else { teardownActive(); renderHome(); }
  }
  function onHash() {
    view = parseHash();
    render();
  }

  function boot() {
    buildHandbar();
    view = parseHash();
    window.addEventListener("hashchange", onHash);
    render();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
