/* 오너스 차계부 — 소모품 D-Day 계산 · 주유/정비 기록 · 월간 유지비 요약 카드
   순수 바닐라 JS · 외부 요청 없음 · localStorage 저장 */
(function () {
  "use strict";

  var DATA = window.CAR_DATA;
  var STORAGE_KEY = "carCareNote.v1";
  var TYPES = DATA.RECORD_TYPES;
  var TYPE_MAP = {};
  TYPES.forEach(function (t) { TYPE_MAP[t.id] = t; });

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
  function parseISODate(s) {
    if (!s || typeof s !== "string") return null;
    var p = s.split("-"); if (p.length !== 3) return null;
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    if (isNaN(d.getTime())) return null;
    if (d.getFullYear() !== +p[0] || d.getMonth() !== +p[1] - 1 || d.getDate() !== +p[2]) return null;
    return d;
  }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function addMonths(d, n) {
    var y = d.getFullYear(), m = d.getMonth() + n, day = d.getDate();
    var last = new Date(y, m + 1, 0).getDate();
    return new Date(y, m, Math.min(day, last));
  }
  function daysBetween(a, b) { return Math.round((b.getTime() - a.getTime()) / 86400000); }
  function fmtDot(d) { return d.getFullYear() + "." + pad(d.getMonth() + 1) + "." + pad(d.getDate()); }
  var WD = ["일", "월", "화", "수", "목", "금", "토"];
  function fmtKo(d) { return (d.getMonth() + 1) + "월 " + d.getDate() + "일 (" + WD[d.getDay()] + ")"; }
  function digits(v) { return String(v == null ? "" : v).replace(/[^0-9]/g, ""); }
  function intOf(v, fallback) { var s = digits(v); if (!s) return fallback == null ? null : fallback; return parseInt(s, 10); }
  function num(n) { return Number(n || 0).toLocaleString("ko-KR"); }
  function won(n) { return num(Math.round(n || 0)) + "원"; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function shortWon(n) {
    if (!n) return "0";
    if (n >= 100000000) return (Math.round(n / 10000000) / 10) + "억";
    if (n >= 10000) { var m = Math.round(n / 10000); return m.toLocaleString("ko-KR") + "만"; }
    return num(n);
  }
  function ymdKey(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1); }

  /* ───────────────────────── 상태 ───────────────────────── */
  function freshState() {
    return {
      car: { name: "내 차", model: "", odo: 0, annualKm: 12000 },
      items: DATA.DEFAULT_ITEMS.map(function (d) {
        return { id: d.id, name: d.name, icon: d.icon, km: d.km, months: d.months, desc: d.desc, lastDate: "", lastKm: null };
      }),
      records: []
    };
  }
  function sampleState() {
    var s = freshState();
    s.car = { name: DATA.SAMPLE.car.name, model: DATA.SAMPLE.car.model, odo: DATA.SAMPLE.car.odo, annualKm: DATA.SAMPLE.car.annualKm };
    s.items = DATA.DEFAULT_ITEMS.map(function (d) {
      var x = DATA.SAMPLE.items[d.id] || {};
      return { id: d.id, name: d.name, icon: d.icon, km: d.km, months: d.months, desc: d.desc, lastDate: x.lastDate || "", lastKm: x.lastKm == null ? null : x.lastKm };
    });
    s.records = DATA.SAMPLE.records.map(function (r) { return Object.assign({}, r); });
    return s;
  }
  function normalizeState(raw) {
    var base = freshState();
    if (!raw || typeof raw !== "object") return base;
    var car = raw.car || {};
    base.car = {
      name: String(car.name || "내 차").slice(0, 16) || "내 차",
      model: String(car.model || "").slice(0, 24),
      odo: Math.max(0, parseInt(car.odo, 10) || 0),
      annualKm: Math.max(100, parseInt(car.annualKm, 10) || 12000)
    };
    if (Array.isArray(raw.items)) {
      base.items = base.items.map(function (def) {
        var found = null;
        for (var i = 0; i < raw.items.length; i++) { if (raw.items[i] && raw.items[i].id === def.id) { found = raw.items[i]; break; } }
        if (!found) return def;
        return {
          id: def.id, name: def.name, icon: def.icon, desc: def.desc,
          km: found.km === null ? null : (parseInt(found.km, 10) > 0 ? parseInt(found.km, 10) : def.km),
          months: found.months === null ? null : (parseInt(found.months, 10) > 0 ? parseInt(found.months, 10) : def.months),
          lastDate: parseISODate(found.lastDate) ? found.lastDate : "",
          lastKm: found.lastKm == null || found.lastKm === "" ? null : Math.max(0, parseInt(found.lastKm, 10) || 0)
        };
      });
    }
    if (Array.isArray(raw.records)) {
      base.records = raw.records.filter(function (r) { return r && parseISODate(r.date) && TYPE_MAP[r.type] && (parseInt(r.amount, 10) || 0) > 0; })
        .map(function (r) {
          return {
            id: String(r.id || ("r" + Math.random().toString(36).slice(2, 9))),
            date: r.date, type: r.type, amount: parseInt(r.amount, 10),
            liters: r.liters ? Number(r.liters) : null,
            memo: String(r.memo || "").slice(0, 40),
            odo: r.odo == null || r.odo === "" ? null : parseInt(r.odo, 10),
            created: r.created || 0
          };
        });
    }
    return base;
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return normalizeState(JSON.parse(raw));
    } catch (e) { return null; }
  }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  var state = loadState();
  var firstRun = !state;
  if (!state) state = freshState();
  state.records = state.records.map(function (r, i) { if (!r.created) r.created = i; return r; });

  var view = "home";
  var lastFocused = null;
  var openSheetEl = null;

  /* ───────────────────────── 계산 ───────────────────────── */
  function computeItem(item) {
    var today = todayDate();
    var car = state.car;
    var r = {
      id: item.id, name: item.name, icon: item.icon, desc: item.desc, km: item.km, months: item.months,
      lastDate: item.lastDate, lastKm: item.lastKm,
      hasDate: false, hasKm: false, dateDue: null, kmDue: null,
      daysLeft: null, kmLeft: null, estKmDays: null,
      progress: 0, metricDays: null, status: "none", ddayText: "미입력", statusText: "미입력"
    };
    var ld = parseISODate(item.lastDate);
    if (ld && item.months) {
      r.hasDate = true;
      r.dateDue = addMonths(ld, item.months);
      r.daysLeft = daysBetween(today, r.dateDue);
      var total = Math.max(1, daysBetween(ld, r.dateDue));
      r.dateProgress = daysBetween(ld, today) / total;
      r.progress = Math.max(r.progress, r.dateProgress);
      r.metricDays = r.daysLeft;
    }
    if (item.km && item.lastKm != null && item.lastKm !== "" && car.odo > 0) {
      r.hasKm = true;
      r.kmDue = item.lastKm + item.km;
      r.kmLeft = r.kmDue - car.odo;
      r.kmProgress = (car.odo - item.lastKm) / item.km;
      r.progress = Math.max(r.progress, r.kmProgress);
      var perDay = car.annualKm / 365;
      r.estKmDays = perDay > 0 ? r.kmLeft / perDay : null;
      if (r.metricDays == null) r.metricDays = r.estKmDays;
      else if (r.estKmDays != null) r.metricDays = Math.min(r.metricDays, r.estKmDays);
    }
    if (!r.hasDate && !r.hasKm) {
      r.status = "none"; r.ddayText = "미입력"; r.statusText = "미입력"; r.progress = 0;
      return r;
    }
    var overdue = (r.hasDate && r.daysLeft <= 0) || (r.hasKm && r.kmLeft <= 0);
    var soon = (r.hasDate && r.daysLeft <= 30) || (r.hasKm && r.kmLeft <= 1000) || r.progress >= 0.85;
    r.status = overdue ? "overdue" : (soon ? "soon" : "ok");
    r.statusText = overdue ? "교체 시기" : (soon ? "곧 교체" : "여유");

    if (overdue) {
      if (r.hasDate && r.daysLeft < 0) r.ddayText = "D+" + Math.abs(r.daysLeft);
      else if (r.hasDate && r.daysLeft === 0) r.ddayText = "D-DAY";
      else r.ddayText = "주행 초과";
    } else if (r.hasDate) {
      r.ddayText = r.daysLeft === 0 ? "D-DAY" : "D-" + r.daysLeft;
    } else if (r.estKmDays != null) {
      r.ddayText = "약 " + Math.max(1, Math.ceil(r.estKmDays)) + "일";
    } else {
      r.ddayText = "여유";
    }
    return r;
  }
  function computeAll() {
    var order = { overdue: 0, soon: 1, ok: 2, none: 3 };
    var idx = {};
    state.items.forEach(function (it, i) { idx[it.id] = i; });
    return state.items.map(computeItem).sort(function (a, b) {
      if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
      var am = a.metricDays == null ? Infinity : a.metricDays;
      var bm = b.metricDays == null ? Infinity : b.metricDays;
      if (am !== bm) return am - bm;
      return idx[a.id] - idx[b.id];
    });
  }
  function sortedRecords() {
    return state.records.slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return (b.created || 0) - (a.created || 0);
    });
  }
  function monthRecords(y, m) {
    var prefix = y + "-" + pad(m + 1) + "-";
    return state.records.filter(function (r) { return r.date.indexOf(prefix) === 0; });
  }
  function sumAmount(list) { return list.reduce(function (s, r) { return s + (r.amount || 0); }, 0); }

  /* ───────────────────────── 토스트 ───────────────────────── */
  var toastEl = $("#toast"), toastTimer = null;
  function showToast(msg, actionLabel, actionFn) {
    toastEl.innerHTML = "";
    var span = document.createElement("span");
    span.textContent = msg;
    toastEl.appendChild(span);
    if (actionLabel) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = actionLabel;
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

  /* ───────────────────────── 시트 ───────────────────────── */
  var backdrop = $("#backdrop");
  function showSheet(id) {
    var el = document.getElementById(id);
    if (openSheetEl && openSheetEl !== el) { openSheetEl.classList.remove("open"); openSheetEl.hidden = true; }
    openSheetEl = el;
    lastFocused = document.activeElement;
    el.hidden = false;
    backdrop.hidden = false;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { el.classList.add("open"); backdrop.classList.add("show"); });
    });
  }
  function closeSheet() {
    if (!openSheetEl) return;
    var el = openSheetEl; openSheetEl = null;
    el.classList.remove("open");
    backdrop.classList.remove("show");
    document.body.style.overflow = "";
    setTimeout(function () {
      if (!el.classList.contains("open")) el.hidden = true;
      if (!openSheetEl) backdrop.hidden = true;
    }, 320);
    if (lastFocused && lastFocused.focus) { try { lastFocused.focus({ preventScroll: true }); } catch (e) {} }
  }
  backdrop.addEventListener("click", closeSheet);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && openSheetEl) { e.preventDefault(); closeSheet(); }
  });
  $$("[data-close]").forEach(function (b) { b.addEventListener("click", closeSheet); });

  /* ───────────────────────── 헤더 · 내비 ───────────────────────── */
  function renderHeader() {
    $("#topCarName").textContent = state.car.name || "내 차";
    $("#heroTitle").textContent = state.car.name || "내 차";
    $("#heroModel").textContent = state.car.model || "";
    $("#odoNum").textContent = num(state.car.odo);
    $("#annualKmTxt").textContent = num(state.car.annualKm) + " km";
    var t = todayDate();
    $("#todayLabel").textContent = fmtKo(t);
    var now = new Date();
    var cur = monthRecords(now.getFullYear(), now.getMonth());
    $("#heroMonthCost").textContent = won(sumAmount(cur));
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
    if (v === "care") renderCare();
    if (v === "records") renderRecords();
    if (v === "summary") renderSummary();
  }
  $$(".dock-btn").forEach(function (b) { b.addEventListener("click", function () { navTo(b.getAttribute("data-nav")); }); });
  document.addEventListener("click", function (e) {
    var g = e.target.closest ? e.target.closest("[data-goto]") : null;
    if (g) navTo(g.getAttribute("data-goto"));
  });

  /* ───────────────────────── 홈 렌더 ───────────────────────── */
  function itemCardHTML(it) {
    var next;
    if (it.hasDate) next = "다음 교체 " + fmtDot(it.dateDue);
    else if (it.hasKm) next = "다음 교체 " + num(it.kmDue) + "km";
    else next = "최근 교체일을 입력해 주세요";
    var foot;
    if (it.hasKm) foot = it.kmLeft >= 0 ? ("남은 주행거리 <b>" + num(it.kmLeft) + "km</b>") : ("주행거리 <b>" + num(Math.abs(it.kmLeft)) + "km 초과</b>");
    else if (it.hasDate) foot = it.daysLeft >= 0 ? ("<b>" + it.daysLeft + "일</b> 남음") : ("<b>" + Math.abs(it.daysLeft) + "일</b> 지남");
    else foot = "주기 · 날짜를 입력해 주세요";
    var pct = Math.round(clamp(it.progress, 0, 1) * 100);
    var pctTxt = it.progress > 1 ? "100%+" : pct + "%";
    return '' +
      '<button type="button" class="item-card st-' + it.status + '" data-item-edit="' + esc(it.id) + '" aria-label="' + esc(it.name) + ' 정비 기준 수정">' +
        '<span class="item-row">' +
          '<span class="item-ic" aria-hidden="true"><svg class="ic"><use href="#i-' + esc(it.icon) + '"/></svg></span>' +
          '<span class="item-txt"><span class="item-name">' + esc(it.name) + '</span><span class="item-next">' + esc(next) + '</span></span>' +
          '<span class="status-chip st-' + it.status + '">' + esc(it.ddayText) + '</span>' +
        '</span>' +
        '<span class="meter" style="display:block"><span style="display:block;width:' + (it.status === "none" ? 0 : pct) + '%"></span></span>' +
        '<span class="item-foot"><span>' + foot + '</span><span>' + pctTxt + ' 진행</span></span>' +
      '</button>';
  }

  function renderHome() {
    var all = computeAll();
    var urgent = all.filter(function (x) { return x.status !== "none"; })[0] || null;
    var gauge = $(".gauge"), arc = $("#gaugeArc"), gNum = $("#gaugeNum"), gLabel = $("#gaugeLabel"), gSub = $("#gaugeSub");
    var urgentCard = $("#urgentCard");

    if (!urgent) {
      gauge.setAttribute("data-status", "none");
      arc.setAttribute("stroke-dashoffset", "100");
      gLabel.textContent = "정비 현황";
      gNum.textContent = "–";
      gNum.classList.remove("long");
      gSub.textContent = "최근 교체일을 입력해 주세요";
      $("#urgentNote").textContent = "";
      urgentCard.removeAttribute("data-status");
      urgentCard.innerHTML =
        '<div class="empty-card"><strong>아직 입력한 정비 기록이 없어요</strong>' +
        '차 이름과 주행거리를 넣고, 최근 교체일만 알려주시면 D-Day를 계산해 드릴게요.' +
        '<div style="margin-top:14px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap">' +
        '<button type="button" class="btn amber" id="quickCarBtn">차 정보 입력</button>' +
        '<button type="button" class="btn line" data-goto="care">정비 항목 보기</button></div></div>';
      var qb = $("#quickCarBtn"); if (qb) qb.addEventListener("click", openCarSheet);
    } else {
      gauge.setAttribute("data-status", urgent.status);
      var gpct = Math.round(clamp(urgent.progress, 0, 1) * 100);
      arc.setAttribute("stroke-dashoffset", String(100 - gpct));
      gLabel.textContent = urgent.name + " · " + urgent.statusText;
      gNum.textContent = urgent.ddayText;
      gNum.classList.toggle("long", urgent.ddayText.length > 5);
      var subTxt;
      if (urgent.hasDate && urgent.hasKm) subTxt = (urgent.kmLeft >= 0 ? num(urgent.kmLeft) + "km 남음" : num(Math.abs(urgent.kmLeft)) + "km 초과") + " · " + gpct + "% 진행";
      else if (urgent.hasKm) subTxt = (urgent.kmLeft >= 0 ? num(urgent.kmLeft) + "km 남음" : num(Math.abs(urgent.kmLeft)) + "km 초과") + " · " + gpct + "% 진행";
      else subTxt = gpct + "% 진행 · " + (urgent.daysLeft >= 0 ? urgent.daysLeft + "일 남음" : Math.abs(urgent.daysLeft) + "일 지남");
      gSub.textContent = subTxt;
      $("#urgentNote").textContent = urgent.status === "overdue" ? "지금 교체를 챙겨 주세요" : (urgent.status === "soon" ? "한 달 안에 챙겨 주세요" : "가장 먼저 다가오는 항목");

      var dueTxt = [];
      if (urgent.hasDate) dueTxt.push("날짜 " + fmtDot(urgent.dateDue));
      if (urgent.hasKm) dueTxt.push("주행거리 " + num(urgent.kmDue) + "km");
      var remainTxt;
      if (urgent.hasDate && urgent.hasKm) remainTxt = (urgent.daysLeft >= 0 ? "<b>" + urgent.daysLeft + "일</b> 남음" : "<b>" + Math.abs(urgent.daysLeft) + "일</b> 지남") + " · " + (urgent.kmLeft >= 0 ? "<b>" + num(urgent.kmLeft) + "km</b> 남음" : "<b>" + num(Math.abs(urgent.kmLeft)) + "km</b> 초과");
      else if (urgent.hasDate) remainTxt = urgent.daysLeft >= 0 ? "<b>" + urgent.daysLeft + "일</b> 남았어요" : "<b>" + Math.abs(urgent.daysLeft) + "일</b> 지났어요";
      else remainTxt = urgent.kmLeft >= 0 ? "<b>" + num(urgent.kmLeft) + "km</b> 남았어요" : "<b>" + num(Math.abs(urgent.kmLeft)) + "km</b> 초과했어요";

      urgentCard.setAttribute("data-status", urgent.status);
      urgentCard.innerHTML = '' +
        '<div class="urgent-top">' +
          '<span class="item-ic big" aria-hidden="true"><svg class="ic"><use href="#i-' + esc(urgent.icon) + '"/></svg></span>' +
          '<div class="item-txt"><p class="urgent-name">' + esc(urgent.name) + '</p><p class="urgent-due">' + esc(dueTxt.join(" · ")) + '</p></div>' +
          '<div class="urgent-dday"><strong>' + esc(urgent.ddayText) + '</strong><span>' + esc(urgent.statusText) + '</span></div>' +
        '</div>' +
        '<div class="meter"><span style="width:' + gpct + '%"></span></div>' +
        '<div class="urgent-foot"><p class="remaining">' + remainTxt + '</p>' +
          '<div class="urgent-actions">' +
            '<button type="button" class="btn small amber" data-item-done="' + esc(urgent.id) + '">오늘 교체 완료</button>' +
            '<button type="button" class="btn small line" data-item-edit="' + esc(urgent.id) + '">기준 수정</button>' +
          '</div>' +
        '</div>';
    }

    var rest = all.filter(function (x) { return !urgent || x.id !== urgent.id; }).slice(0, 6);
    var homeCards = $("#homeCards");
    if (!rest.length) homeCards.innerHTML = '<div class="empty-card" style="grid-column:1/-1"><strong>모든 항목이 등록됐어요</strong>정비 탭에서 전체 항목을 확인할 수 있어요.</div>';
    else homeCards.innerHTML = rest.map(itemCardHTML).join("");
  }

  /* ───────────────────────── 정비 탭 ───────────────────────── */
  var careFilter = "all";
  function renderCare() {
    var all = computeAll();
    var counts = {
      all: all.length,
      due: all.filter(function (x) { return x.status === "overdue" || x.status === "soon"; }).length,
      ok: all.filter(function (x) { return x.status === "ok"; }).length,
      none: all.filter(function (x) { return x.status === "none"; }).length
    };
    var chips = [
      { id: "all", label: "전체" }, { id: "due", label: "교체 임박" }, { id: "ok", label: "여유" }, { id: "none", label: "미입력" }
    ];
    $("#careFilters").innerHTML = chips.map(function (c) {
      return '<button type="button" class="chip' + (careFilter === c.id ? " on" : "") + '" data-care-filter="' + c.id + '" aria-pressed="' + (careFilter === c.id) + '">' + c.label + ' <span class="cnt">' + counts[c.id] + '</span></button>';
    }).join("");

    var list = all.filter(function (x) {
      if (careFilter === "all") return true;
      if (careFilter === "due") return x.status === "overdue" || x.status === "soon";
      return x.status === careFilter;
    });
    var el = $("#careList");
    if (!list.length) {
      el.innerHTML = '<div class="empty-card" style="grid-column:1/-1"><strong>해당하는 항목이 없어요</strong>다른 상태를 눌러 전체 항목을 확인해 보세요.</div>';
      return;
    }
    el.innerHTML = list.map(function (it) {
      var dateVal = it.hasDate ? fmtDot(it.dateDue) : "—";
      var kmVal = it.hasKm ? num(it.kmDue) + " km" : "—";
      var dateSub = it.hasDate ? (it.daysLeft >= 0 ? it.daysLeft + "일 남음" : Math.abs(it.daysLeft) + "일 지남") : "날짜 기준 없음";
      var kmSub = it.hasKm ? (it.kmLeft >= 0 ? num(it.kmLeft) + "km 남음" : num(Math.abs(it.kmLeft)) + "km 초과") : (it.km ? "주행거리 입력 필요" : "주행거리 기준 없음");
      var pct = Math.round(clamp(it.progress, 0, 1) * 100);
      var cycle = [];
      if (it.km) cycle.push("주행 " + num(it.km) + "km");
      if (it.months) cycle.push(it.months + "개월");
      var lastTxt = it.lastDate ? fmtDot(parseISODate(it.lastDate)) + (it.lastKm != null && it.km ? " · " + num(it.lastKm) + "km" : "") : "최근 교체 기록 없음";
      return '' +
        '<article class="care-card st-' + it.status + '" data-care-card="' + esc(it.id) + '">' +
          '<div class="care-top">' +
            '<span class="item-ic" aria-hidden="true"><svg class="ic"><use href="#i-' + esc(it.icon) + '"/></svg></span>' +
            '<div class="care-title"><h3>' + esc(it.name) + '</h3><p>최근 교체 ' + esc(lastTxt) + '</p></div>' +
            '<span class="status-chip st-' + it.status + '">' + esc(it.ddayText) + '</span>' +
          '</div>' +
          '<div class="care-facts">' +
            '<div class="care-fact"><span>다음 교체일</span><strong>' + esc(dateVal) + '</strong><span>' + esc(dateSub) + '</span></div>' +
            '<div class="care-fact"><span>다음 교체 거리</span><strong>' + esc(kmVal) + '</strong><span>' + esc(kmSub) + '</span></div>' +
          '</div>' +
          '<p class="care-desc">' + esc(it.desc) + '</p>' +
          '<div class="meter"><span style="width:' + (it.status === "none" ? 0 : pct) + '%"></span></div>' +
          '<div class="item-foot"><span>주기 <b>' + esc(cycle.join(" / ") || "—") + '</b></span><span>' + (it.status === "none" ? "미입력" : pct + "% 진행") + '</span></div>' +
          '<div class="care-actions">' +
            '<button type="button" class="btn small amber" data-item-done="' + esc(it.id) + '">오늘 교체 완료</button>' +
            '<button type="button" class="btn small line" data-item-edit="' + esc(it.id) + '">기준 수정</button>' +
          '</div>' +
        '</article>';
    }).join("");
  }
  $("#careFilters").addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-care-filter]") : null;
    if (!b) return;
    careFilter = b.getAttribute("data-care-filter");
    renderCare();
  });

  /* ───────────────────────── 기록 탭 ───────────────────────── */
  var recFilter = "all";
  function recordRowHTML(r) {
    var t = TYPE_MAP[r.type];
    var d = parseISODate(r.date);
    var parts = [];
    if (r.memo) parts.push(r.memo);
    if (r.type === "fuel" && r.liters) {
      parts.push(r.liters + "L");
      parts.push("리터당 " + won(r.amount / r.liters));
    }
    if (r.odo) parts.push(num(r.odo) + "km");
    if (!parts.length) parts.push(t.label + " 기록");
    return '' +
      '<li class="rec-row">' +
        '<span class="rec-date">' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()) + '</span>' +
        '<span class="rec-badge t-' + esc(r.type) + '">' + esc(t.label) + '</span>' +
        '<div class="rec-main"><strong>' + esc(won(r.amount)) + '</strong><span>' + esc(parts.join(" · ")) + '</span></div>' +
        '<button type="button" class="rec-del" data-del="' + esc(r.id) + '" aria-label="' + esc(won(r.amount) + " " + t.label + " 기록 삭제") + '"><svg class="ic"><use href="#i-trash"/></svg></button>' +
      '</li>';
  }
  function renderRecords() {
    var now = new Date();
    var cur = monthRecords(now.getFullYear(), now.getMonth());
    var yearRecs = state.records.filter(function (r) { return r.date.indexOf(now.getFullYear() + "-") === 0; });
    var fuelSum = sumAmount(cur.filter(function (r) { return r.type === "fuel"; }));
    var repairSum = sumAmount(cur.filter(function (r) { return r.type === "repair"; }));
    $("#recSummary").innerHTML = '' +
      '<div class="rec-sum-box amber"><span>이번 달 합계</span><strong>' + esc(won(sumAmount(cur))) + '</strong></div>' +
      '<div class="rec-sum-box"><span>이번 달 주유비</span><strong>' + esc(won(fuelSum)) + '</strong></div>' +
      '<div class="rec-sum-box"><span>이번 달 정비비</span><strong>' + esc(won(repairSum)) + '</strong></div>' +
      '<div class="rec-sum-box"><span>올해 누적</span><strong>' + esc(won(sumAmount(yearRecs))) + '</strong></div>';

    var typeCounts = { all: state.records.length };
    TYPES.forEach(function (t) { typeCounts[t.id] = state.records.filter(function (r) { return r.type === t.id; }).length; });
    var chips = [{ id: "all", label: "전체" }].concat(TYPES.map(function (t) { return { id: t.id, label: t.label }; }));
    $("#recFilters").innerHTML = chips.map(function (c) {
      return '<button type="button" class="chip' + (recFilter === c.id ? " on" : "") + '" data-rec-filter="' + c.id + '" aria-pressed="' + (recFilter === c.id) + '">' + c.label + ' <span class="cnt">' + typeCounts[c.id] + '</span></button>';
    }).join("");

    var recs = sortedRecords().filter(function (r) { return recFilter === "all" || r.type === recFilter; });
    var el = $("#recList");
    if (!recs.length) {
      el.innerHTML = '<div class="empty-card"><strong>아직 기록이 없어요</strong>주유 한 번, 정비 한 번 남기면 월간 유지비 요약이 자동으로 만들어져요.' +
        '<div style="margin-top:14px"><button type="button" class="btn amber" data-add="fuel">첫 기록 추가하기</button></div></div>';
      return;
    }
    var groups = [];
    var map = {};
    recs.forEach(function (r) {
      var key = r.date.slice(0, 7);
      if (!map[key]) { map[key] = { key: key, list: [], total: 0 }; groups.push(map[key]); }
      map[key].list.push(r); map[key].total += r.amount;
    });
    el.innerHTML = groups.map(function (g) {
      var y = g.key.slice(0, 4), m = +g.key.slice(5, 7);
      return '<section class="rec-month" aria-label="' + y + '년 ' + m + '월 기록">' +
        '<div class="rec-month-head"><h3>' + y + '년 ' + m + '월</h3><span>' + esc(won(g.total)) + '</span></div>' +
        '<ul>' + g.list.map(recordRowHTML).join("") + '</ul></section>';
    }).join("");
  }
  $("#recFilters").addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-rec-filter]") : null;
    if (!b) return;
    recFilter = b.getAttribute("data-rec-filter");
    renderRecords();
  });

  var lastDeleted = null;
  document.addEventListener("click", function (e) {
    var del = e.target.closest ? e.target.closest("[data-del]") : null;
    if (!del) return;
    var id = del.getAttribute("data-del");
    var idx = -1;
    for (var i = 0; i < state.records.length; i++) { if (state.records[i].id === id) { idx = i; break; } }
    if (idx < 0) return;
    var removed = state.records.splice(idx, 1)[0];
    lastDeleted = { rec: removed, index: idx };
    saveState(); renderAll();
    showToast("기록을 삭제했어요", "되돌리기", function () {
      if (!lastDeleted) return;
      state.records.splice(Math.min(lastDeleted.index, state.records.length), 0, lastDeleted.rec);
      lastDeleted = null; saveState(); renderAll(); showToast("기록을 되돌렸어요");
    });
  });

  /* ───────────────────────── 기록 시트 ───────────────────────── */
  var recType = "fuel";
  function renderRecTypeChips() {
    $("#recTypeChips").innerHTML = TYPES.map(function (t) {
      return '<button type="button" class="chip' + (recType === t.id ? " on" : "") + '" data-rt="' + t.id + '" aria-pressed="' + (recType === t.id) + '">' + t.label + '</button>';
    }).join("");
  }
  function syncRecordForm() {
    var isFuel = recType === "fuel";
    $("#fuelField").hidden = !isFuel;
    $("#recLiters").value = isFuel ? $("#recLiters").value : "";
    $("#sheetRecordTitle").textContent = recType === "fuel" ? "주유 기록 추가" : (recType === "repair" ? "정비 기록 추가" : "기록 추가");
    updateUnitPrice();
  }
  function updateUnitPrice() {
    var amount = intOf($("#recAmount").value, 0) || 0;
    var lv = String($("#recLiters").value || "").replace(",", ".");
    var liters = parseFloat(lv.replace(/[^0-9.]/g, ""));
    var hint = $("#unitPriceHint");
    if (amount > 0 && liters > 0 && isFinite(liters)) hint.textContent = "리터당 " + won(amount / liters) + " · " + liters + "L";
    else hint.textContent = "금액과 주유량을 넣으면 리터당 단가를 계산해요.";
  }
  $("#recTypeChips").addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-rt]") : null;
    if (!b) return;
    recType = b.getAttribute("data-rt");
    renderRecTypeChips(); syncRecordForm();
  });
  $("#recAmount").addEventListener("input", function () {
    var d = digits(this.value).slice(0, 9);
    this.value = d ? num(parseInt(d, 10)) : "";
    updateUnitPrice();
  });
  $("#recLiters").addEventListener("input", function () {
    var v = this.value.replace(/[^0-9.]/g, "");
    var parts = v.split(".");
    if (parts.length > 2) v = parts[0] + "." + parts.slice(1).join("");
    this.value = v;
    updateUnitPrice();
  });
  $("#recOdo").addEventListener("input", function () {
    var d = digits(this.value).slice(0, 8);
    this.value = d ? num(parseInt(d, 10)) : "";
  });

  function openRecordSheet(type) {
    recType = type || "fuel";
    $("#recordForm").reset();
    $("#recDate").value = iso(todayDate());
    $("#recAmount").value = "";
    $("#recLiters").value = "";
    $("#recMemo").value = "";
    $("#recOdo").value = state.car.odo > 0 ? num(state.car.odo) : "";
    renderRecTypeChips(); syncRecordForm();
    showSheet("sheetRecord");
    setTimeout(function () { try { $("#recAmount").focus({ preventScroll: true }); } catch (e) {} }, 340);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-add]") : null;
    if (b) { openRecordSheet(b.getAttribute("data-add")); }
  });
  $("#dockAdd").addEventListener("click", function () { openRecordSheet("fuel"); });
  $("#recAddBtn").addEventListener("click", function () { openRecordSheet("fuel"); });

  $("#recordForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var date = $("#recDate").value;
    if (!parseISODate(date)) { showToast("날짜를 확인해 주세요"); return; }
    var amount = intOf($("#recAmount").value, 0) || 0;
    if (amount <= 0) { showToast("금액을 입력해 주세요"); try { $("#recAmount").focus(); } catch (er) {} return; }
    var liters = null;
    if (recType === "fuel") {
      var lv = parseFloat(String($("#recLiters").value || "").replace(",", "."));
      if (isFinite(lv) && lv > 0) liters = Math.round(lv * 10) / 10;
    }
    var odo = intOf($("#recOdo").value, null);
    if (odo != null && odo > 0 && odo > state.car.odo) state.car.odo = odo;
    var rec = {
      id: "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      date: date, type: recType, amount: amount, liters: liters,
      memo: $("#recMemo").value.trim().slice(0, 40), odo: odo && odo > 0 ? odo : null,
      created: Date.now()
    };
    state.records.push(rec);
    saveState();
    closeSheet();
    renderAll();
    showToast(TYPE_MAP[recType].label + " 기록 " + won(amount) + "을 저장했어요");
  });

  /* ───────────────────────── 정비 항목 시트 ───────────────────────── */
  var currentItemId = null;
  function findItem(id) {
    for (var i = 0; i < state.items.length; i++) { if (state.items[i].id === id) return state.items[i]; }
    return null;
  }
  function openItemSheet(id) {
    var item = findItem(id); if (!item) return;
    currentItemId = id;
    $("#itemSheetName").textContent = item.name;
    $("#itemSheetDesc").textContent = item.desc || "";
    $("#itemSheetIcon").innerHTML = '<svg class="ic"><use href="#i-' + esc(item.icon) + '"/></svg>';
    $("#itemLastDate").value = item.lastDate || "";
    var usesKm = item.km != null;
    var usesDate = item.months != null;
    $("#itemLastKmField").hidden = !usesKm;
    $("#itemKmField").hidden = !usesKm;
    $("#itemMonthsField").hidden = !usesDate;
    $("#itemLastKm").value = item.lastKm != null ? num(item.lastKm) : "";
    $("#itemKm").value = item.km != null ? num(item.km) : "";
    $("#itemMonths").value = item.months != null ? item.months : "";
    showSheet("sheetItem");
  }
  $("#itemLastKm").addEventListener("input", function () {
    var d = digits(this.value).slice(0, 8);
    this.value = d ? num(parseInt(d, 10)) : "";
  });
  $("#itemKm").addEventListener("input", function () {
    var d = digits(this.value).slice(0, 7);
    this.value = d ? num(parseInt(d, 10)) : "";
  });
  $("#itemMonths").addEventListener("input", function () {
    this.value = digits(this.value).slice(0, 3);
  });

  function markItemDone(id, silent) {
    var item = findItem(id); if (!item) return;
    item.lastDate = iso(todayDate());
    if (item.km != null) item.lastKm = state.car.odo > 0 ? state.car.odo : null;
    saveState(); renderAll();
    if (!silent) showToast(item.name + " 교체 완료! 다음 시기를 다시 계산했어요");
  }
  document.addEventListener("click", function (e) {
    var done = e.target.closest ? e.target.closest("[data-item-done]") : null;
    if (done) { markItemDone(done.getAttribute("data-item-done")); return; }
    var edit = e.target.closest ? e.target.closest("[data-item-edit]") : null;
    if (edit) { openItemSheet(edit.getAttribute("data-item-edit")); }
  });
  $("#itemDoneToday").addEventListener("click", function () {
    if (!currentItemId) return;
    markItemDone(currentItemId);
    closeSheet();
  });
  $("#itemClear").addEventListener("click", function () {
    var item = findItem(currentItemId); if (!item) return;
    item.lastDate = ""; item.lastKm = null;
    saveState(); renderAll(); closeSheet(); showToast(item.name + " 입력을 지웠어요");
  });
  $("#itemForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var item = findItem(currentItemId); if (!item) return;
    var lastDate = $("#itemLastDate").value;
    if (lastDate && !parseISODate(lastDate)) { showToast("최근 교체일을 확인해 주세요"); return; }
    var usesKm = item.km != null;
    var usesDate = item.months != null;
    item.lastDate = lastDate || "";
    if (usesKm) {
      var lkm = intOf($("#itemLastKm").value, null);
      item.lastKm = lkm != null && lkm >= 0 ? lkm : null;
      var kmv = intOf($("#itemKm").value, null);
      item.km = kmv && kmv > 0 ? kmv : null;
    }
    if (usesDate) {
      var mv = intOf($("#itemMonths").value, null);
      item.months = mv && mv > 0 ? mv : null;
    }
    saveState(); renderAll(); closeSheet();
    showToast(item.name + " 기준을 저장했어요");
  });

  /* ───────────────────────── 차량 정보 시트 ───────────────────────── */
  var resetArmed = false;
  function syncResetBtn() {
    var b = $("#resetAllBtn");
    if (resetArmed) { b.textContent = "한 번 더 누르면 모두 지워요"; b.classList.add("armed"); }
    else { b.textContent = "모든 데이터 지우기"; b.classList.remove("armed"); }
  }
  function openCarSheet(blank) {
    resetArmed = false; syncResetBtn();
    $("#carName").value = blank ? "내 차" : (state.car.name || "내 차");
    $("#carModel").value = blank ? "" : (state.car.model || "");
    $("#carOdo").value = blank ? "" : (state.car.odo ? num(state.car.odo) : "");
    $("#carAnnual").value = state.car.annualKm ? num(state.car.annualKm) : "12,000";
    showSheet("sheetCar");
  }
  $("#carBtn").addEventListener("click", function () { openCarSheet(false); });
  $("#odoEditBtn").addEventListener("click", function () { openCarSheet(false); setTimeout(function () { try { $("#carOdo").focus({ preventScroll: true }); } catch (e) {} }, 350); });
  ["#carOdo", "#carAnnual"].forEach(function (sel) {
    $(sel).addEventListener("input", function () {
      var d = digits(this.value).slice(0, 8);
      this.value = d ? num(parseInt(d, 10)) : "";
    });
  });
  $("#carForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("#carName").value.trim().slice(0, 16) || "내 차";
    var model = $("#carModel").value.trim().slice(0, 24);
    var odo = intOf($("#carOdo").value, 0) || 0;
    var annual = intOf($("#carAnnual").value, 12000) || 12000;
    state.car = { name: name, model: model, odo: odo, annualKm: Math.max(1000, annual) };
    saveState(); renderAll(); closeSheet();
    showToast("차량 정보를 저장했어요");
  });
  $("#loadSampleBtn").addEventListener("click", function () {
    state = sampleState();
    state.records = state.records.map(function (r, i) { return Object.assign({}, r, { created: i }); });
    saveState(); renderAll(); closeSheet();
    showToast("예시 데이터를 불러왔어요");
  });
  $("#resetAllBtn").addEventListener("click", function () {
    if (!resetArmed) { resetArmed = true; syncResetBtn(); return; }
    resetArmed = false; syncResetBtn();
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    state = freshState();
    saveState(); renderAll(); closeSheet();
    showToast("모든 데이터를 지웠어요");
  });

  $("#welcomeStartBtn").addEventListener("click", function () {
    closeSheet();
    setTimeout(function () { openCarSheet(true); }, 260);
  });
  $("#welcomeSampleBtn").addEventListener("click", function () {
    state = sampleState();
    state.records = state.records.map(function (r, i) { return Object.assign({}, r, { created: i }); });
    saveState(); renderAll(); closeSheet();
    showToast("예시 데이터를 불러왔어요");
  });

  /* ───────────────────────── 요약 탭 ───────────────────────── */
  var sumDate = new Date(todayDate().getFullYear(), todayDate().getMonth(), 1);
  function summaryData() {
    var y = sumDate.getFullYear(), m = sumDate.getMonth();
    var recs = monthRecords(y, m);
    var total = sumAmount(recs);
    var prev = new Date(y, m - 1, 1);
    var prevRecs = monthRecords(prev.getFullYear(), prev.getMonth());
    var prevTotal = sumAmount(prevRecs);
    var byType = [];
    TYPES.forEach(function (t) {
      var s = sumAmount(recs.filter(function (r) { return r.type === t.id; }));
      if (s > 0) byType.push({ id: t.id, label: t.label, color: t.color, amount: s });
    });
    byType.sort(function (a, b) { return b.amount - a.amount; });
    var yearRecs = state.records.filter(function (r) { return r.date.indexOf(y + "-") === 0; });
    var yearTotal = sumAmount(yearRecs);
    var monthsSet = {};
    yearRecs.forEach(function (r) { monthsSet[r.date.slice(0, 7)] = 1; });
    var monthsWith = Object.keys(monthsSet).length;
    var last6 = [];
    for (var i = 5; i >= 0; i--) {
      var d = new Date(y, m - i, 1);
      var t2 = sumAmount(monthRecords(d.getFullYear(), d.getMonth()));
      last6.push({ y: d.getFullYear(), m: d.getMonth(), total: t2 });
    }
    return {
      y: y, m: m, recs: recs, total: total, prevTotal: prevTotal, prevHas: prevRecs.length > 0,
      byType: byType, yearTotal: yearTotal, yearAvg: monthsWith ? yearTotal / monthsWith : 0, monthsWith: monthsWith,
      last6: last6, count: recs.length
    };
  }
  function deltaText(s) {
    if (!s.prevHas) return "지난달 기록 없음";
    if (s.prevTotal === 0) return "지난달 대비 " + won(s.total);
    var d = s.total - s.prevTotal;
    var pct = Math.abs(d) / s.prevTotal * 100;
    if (Math.abs(d) < 1) return "지난달과 같아요 (" + won(s.prevTotal) + ")";
    return "지난달 " + won(s.prevTotal) + " 대비 " + (d > 0 ? "▲ " : "▼ ") + (Math.round(pct * 10) / 10) + "% " + (d > 0 ? "증가" : "감소");
  }
  function summaryText(s) {
    var lines = [];
    lines.push("[오너스 차계부] " + s.y + "년 " + (s.m + 1) + "월 차량 유지비");
    lines.push("· 합계: " + won(s.total) + " (" + deltaText(s) + ")");
    if (s.byType.length) lines.push("· " + s.byType.map(function (b) { return b.label + " " + won(b.amount); }).join(" · "));
    lines.push("· 올해 누적: " + won(s.yearTotal) + (s.monthsWith ? " / 월평균 " + won(s.yearAvg) : ""));
    lines.push("· 차량: " + (state.car.name || "내 차") + (state.car.model ? " (" + state.car.model + ")" : "") + " · 주행 " + num(state.car.odo) + "km");
    return lines.join("\n");
  }

  function renderSummary() {
    var s = summaryData();
    $("#sumMonthTitle").textContent = s.y + "년 " + (s.m + 1) + "월";
    $("#sumTotal").textContent = won(s.total);
    $("#sumDelta").textContent = deltaText(s);
    var top = s.byType.slice(0, 2).map(function (b) { return "<span>" + esc(b.label) + " <b>" + esc(won(b.amount)) + "</b></span>"; }).join("");
    $("#sumMini").innerHTML = top + "<span>기록 <b>" + s.count + "건</b></span>";
    $("#sumYearTotal").textContent = won(s.yearTotal);
    $("#sumYearAvg").textContent = s.monthsWith ? won(s.yearAvg) : "—";
    $("#sumCount").textContent = s.count + "건";
    var bd = $("#sumBreakdown");
    if (!s.byType.length) {
      bd.innerHTML = '<p class="hint">이 달에는 기록이 없어요. 기록 탭에서 주유·정비 내역을 남겨 보세요.</p>';
    } else {
      bd.innerHTML = s.byType.map(function (b) {
        var pct = s.total > 0 ? Math.round(b.amount / s.total * 100) : 0;
        return '<div class="bd-row"><div class="bd-top"><b>' + esc(b.label) + '</b><span><b>' + esc(won(b.amount)) + '</b> · ' + pct + '%</span></div>' +
          '<div class="bd-track"><i style="width:' + Math.max(3, pct) + '%;background:' + b.color + '"></i></div></div>';
      }).join("");
    }
    var max = Math.max.apply(null, s.last6.map(function (x) { return x.total; }).concat([1]));
    $("#sumBars").innerHTML = s.last6.map(function (x, i) {
      var h = x.total > 0 ? Math.max(6, Math.round(x.total / max * 108)) : 4;
      var cur = i === s.last6.length - 1;
      return '<div class="bar-col' + (cur ? " cur" : "") + '" title="' + x.y + '년 ' + (x.m + 1) + '월 ' + esc(won(x.total)) + '">' +
        '<span class="bar-val">' + esc(shortWon(x.total)) + '</span>' +
        '<div class="bar" style="height:' + h + 'px"></div>' +
        '<span class="bar-lbl">' + (x.m + 1) + '월</span></div>';
    }).join("");
  }
  $("#sumPrev").addEventListener("click", function () { sumDate = new Date(sumDate.getFullYear(), sumDate.getMonth() - 1, 1); renderSummary(); });
  $("#sumNext").addEventListener("click", function () { sumDate = new Date(sumDate.getFullYear(), sumDate.getMonth() + 1, 1); renderSummary(); });

  /* ── 요약 카드 캔버스 (1080×1350) ── */
  function rr(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
  function fitFont(ctx, text, weight, size, family, maxW) {
    var s = size;
    while (s > 24) {
      ctx.font = weight + " " + s + 'px ' + family;
      if (ctx.measureText(text).width <= maxW) break;
      s -= 4;
    }
    return s;
  }
  function drawSummaryCard() {
    var s = summaryData();
    var cv = $("#summaryCanvas");
    var ctx = cv.getContext("2d");
    var W = 1080, H = 1350;
    var SANS = 'Pretendard, "Apple SD Gothic Neo", sans-serif';
    var SERIF = '"Noto Serif KR", Georgia, serif';

    // 배경
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#182C49"); g.addColorStop(0.5, "#0F1E33"); g.addColorStop(1, "#0A1422");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var rg = ctx.createRadialGradient(980, -80, 0, 980, -80, 760);
    rg.addColorStop(0, "rgba(255,176,46,.22)"); rg.addColorStop(1, "rgba(255,176,46,0)");
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);

    // 프레임
    ctx.strokeStyle = "rgba(238,243,249,.14)"; ctx.lineWidth = 2;
    rr(ctx, 30, 30, W - 60, H - 60, 34); ctx.stroke();

    var P = 84, R = W - 84;
    ctx.textBaseline = "alphabetic"; ctx.textAlign = "left";

    // 상단 아이브로
    ctx.fillStyle = "#9FB0C4";
    ctx.font = "600 26px " + SANS;
    try { ctx.letterSpacing = "5px"; } catch (e) {}
    ctx.fillText("OWNER'S CAR LEDGER · MONTHLY REPORT", P, 128);
    try { ctx.letterSpacing = "0px"; } catch (e) {}

    // 월 타이틀
    ctx.fillStyle = "#EEF3F9";
    ctx.font = "900 88px " + SERIF;
    ctx.fillText(s.y + "년 " + (s.m + 1) + "월", P, 238);

    // 차량명
    var carLine = (state.car.name || "내 차") + (state.car.model ? " · " + state.car.model : "") + " · " + num(state.car.odo) + "km";
    ctx.fillStyle = "#C3CEDC"; ctx.font = "500 34px " + SANS;
    ctx.fillText(carLine, P, 296);
    ctx.fillStyle = "rgba(238,243,249,.14)"; ctx.fillRect(P, 336, R - P, 2);

    // 합계
    ctx.fillStyle = "#9FB0C4"; ctx.font = "500 32px " + SANS;
    ctx.fillText("이번 달 차량 유지비", P, 404);
    var totalTxt = won(s.total);
    var tSize = fitFont(ctx, totalTxt, "900", 112, SERIF, R - P);
    ctx.fillStyle = "#FFB02E"; ctx.font = "900 " + tSize + "px " + SERIF;
    ctx.fillText(totalTxt, P, 524);

    ctx.fillStyle = "#C3CEDC"; ctx.font = "500 33px " + SANS;
    ctx.fillText(deltaText(s) + " · 기록 " + s.count + "건", P, 586);

    // 항목별
    var y = 664;
    ctx.fillStyle = "#9FB0C4"; ctx.font = "600 28px " + SANS;
    ctx.fillText("항목별 지출", P, y);
    y += 26;
    if (!s.byType.length) {
      ctx.fillStyle = "#8395AB"; ctx.font = "500 32px " + SANS;
      ctx.fillText("이 달에는 기록이 없어요.", P, y + 50);
      y += 100;
    } else {
      var rows = s.byType.slice(0, 5);
      var extra = s.byType.length > 5 ? sumAmount(s.byType.slice(5).map(function (b) { return { amount: b.amount }; })) : 0;
      if (extra > 0) rows[rows.length - 1] = { label: "기타 합계", color: "#9AA9BC", amount: rows[rows.length - 1].amount + extra };
      rows.forEach(function (b) {
        y += 58;
        var pct = s.total > 0 ? b.amount / s.total : 0;
        ctx.fillStyle = "#EEF3F9"; ctx.font = "600 32px " + SANS; ctx.textAlign = "left";
        ctx.fillText(b.label, P, y);
        // 트랙
        var bx = P + 190, bw = R - bx - 220;
        ctx.fillStyle = "#0B1A2E"; rr(ctx, bx, y - 20, bw, 16, 8); ctx.fill();
        ctx.fillStyle = b.color; rr(ctx, bx, y - 20, Math.max(8, bw * pct), 16, 8); ctx.fill();
        ctx.fillStyle = "#EEF3F9"; ctx.font = "700 31px " + SANS; ctx.textAlign = "right";
        ctx.fillText(won(b.amount) + "  " + Math.round(pct * 100) + "%", R, y);
        ctx.textAlign = "left";
      });
    }

    // 최근 6개월
    var hy = 1040;
    ctx.fillStyle = "rgba(238,243,249,.14)"; ctx.fillRect(P, hy, R - P, 2);
    ctx.fillStyle = "#9FB0C4"; ctx.font = "600 28px " + SANS;
    ctx.fillText("최근 6개월 유지비", P, hy + 52);
    var max = Math.max.apply(null, s.last6.map(function (x) { return x.total; }).concat([1]));
    var baseY = 1234, maxH = 96, colW = (R - P) / 6;
    s.last6.forEach(function (x, i) {
      var cx = P + colW * i + colW / 2;
      var h = x.total > 0 ? Math.max(8, Math.round(x.total / max * maxH)) : 4;
      var isCur = i === s.last6.length - 1;
      var bw2 = 62;
      ctx.fillStyle = isCur ? "#FFB02E" : "#3D5E8C";
      rr(ctx, cx - bw2 / 2, baseY - h, bw2, h, 8); ctx.fill();
      ctx.textAlign = "center";
      ctx.fillStyle = isCur ? "#FFB02E" : "#C3CEDC"; ctx.font = "600 24px " + SANS;
      ctx.fillText(shortWon(x.total), cx, baseY - h - 12);
      ctx.fillStyle = isCur ? "#EEF3F9" : "#9FB0C4"; ctx.font = (isCur ? "700" : "500") + " 25px " + SANS;
      ctx.fillText((x.m + 1) + "월", cx, baseY + 34);
    });
    ctx.textAlign = "left";

    // 푸터
    ctx.fillStyle = "#9FB0C4"; ctx.font = "500 23px " + SANS;
    ctx.fillText("오너스 차계부 · 내 차 소모품 D-Day & 유지비", P, 1304);
    ctx.textAlign = "right";
    ctx.fillText(fmtKo(todayDate()), R, 1304);
    ctx.textAlign = "left";
    return cv;
  }
  function downloadSummaryCard() {
    var cv = drawSummaryCard();
    var s = summaryData();
    var fname = "owners-car-ledger-" + s.y + "-" + pad(s.m + 1) + ".png";
    function doDownload() {
      try {
        cv.toBlob(function (blob) {
          if (!blob) { showToast("이미지를 만들지 못했어요"); return; }
          var url = URL.createObjectURL(blob);
          var a = document.createElement("a");
          a.href = url; a.download = fname;
          document.body.appendChild(a); a.click(); document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
          showToast("요약 카드 PNG를 저장했어요");
        }, "image/png");
      } catch (e) { showToast("이미지 저장을 지원하지 않는 환경이에요"); }
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        Promise.all([
          document.fonts.load('900 88px "Noto Serif KR"'),
          document.fonts.load('600 32px "Pretendard"')
        ]).then(doDownload, doDownload);
      });
    } else doDownload();
  }
  function shareSummaryCard() {
    var s = summaryData();
    var text = summaryText(s);
    var run = function () {
      var cv = drawSummaryCard();
      cv.toBlob(function (blob) {
        var fname = "owners-car-ledger-" + s.y + "-" + pad(s.m + 1) + ".png";
        if (blob && navigator.canShare && typeof File === "function") {
          try {
            var file = new File([blob], fname, { type: "image/png" });
            if (navigator.canShare({ files: [file] })) {
              navigator.share({ files: [file], title: "오너스 차계부 월간 유지비", text: text }).catch(function (err) {
                if (err && err.name === "AbortError") return;
                copyText(text).then(function (ok) {
                  showToast(ok ? "공유가 안 돼 요약 문구를 복사했어요" : "공유를 지원하지 않는 환경이에요");
                });
              });
              return;
            }
          } catch (e) {}
        }
        copyText(text).then(function (ok) {
          showToast(ok ? "공유 기능이 없는 환경이라 문구를 복사했어요" : "공유를 지원하지 않는 환경이에요");
        });
      }, "image/png");
    };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run, run); else run();
  }
  $("#saveCardBtn").addEventListener("click", downloadSummaryCard);
  $("#shareCardBtn").addEventListener("click", shareSummaryCard);
  $("#copySummaryBtn").addEventListener("click", function () {
    copyText(summaryText(summaryData())).then(function (ok) {
      showToast(ok ? "요약 문구를 복사했어요" : "복사에 실패했어요");
    });
  });

  /* ───────────────────────── 초기화 ───────────────────────── */
  function renderAll() {
    renderHeader();
    renderHome();
    renderCare();
    renderRecords();
    renderSummary();
  }

  function buildGaugeTicks() {
    var g = $("#gaugeTicks"); if (!g) return;
    var svgNS = "http://www.w3.org/2000/svg";
    for (var i = 0; i <= 12; i++) {
      var ang = Math.PI * (1 - i / 12);
      var x1 = 120 + Math.cos(ang) * 106, y1 = 140 - Math.sin(ang) * 106;
      var x2 = 120 + Math.cos(ang) * 113, y2 = 140 - Math.sin(ang) * 113;
      var ln = document.createElementNS(svgNS, "line");
      ln.setAttribute("x1", x1.toFixed(1)); ln.setAttribute("y1", y1.toFixed(1));
      ln.setAttribute("x2", x2.toFixed(1)); ln.setAttribute("y2", y2.toFixed(1));
      g.appendChild(ln);
    }
  }

  buildGaugeTicks();
  renderAll();

  if (firstRun) {
    showSheet("sheetWelcome");
  }

  /* 서비스 워커 (오프라인 지원 · 정적 자산만) */
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }
})();
