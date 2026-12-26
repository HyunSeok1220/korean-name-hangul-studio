/* =========================================================
   짐로그 10초 · gym-log-10s — app.js
   • 세트·무게·횟수 원탭 기록 (localStorage)
   • 3대 합계(스쿼트·벤치·데드) + 최근 7일 볼륨 통계
   • 체중·목표별 단백질/칼로리 10초 계산
   • 오운완 인증 카드 (1080×1350 PNG 저장 · Web Share · 복사 폴백)
   ========================================================= */
(function () {
  "use strict";

  var STORE_KEY = "gymlog10s:v1";
  var DAY_MS = 86400000;

  var EXERCISES = [
    { id: "squat", name: "스쿼트", icon: "🦵", big3: true, defW: 60, defR: 8 },
    { id: "bench", name: "벤치프레스", icon: "🏋️", big3: true, defW: 40, defR: 8 },
    { id: "dead", name: "데드리프트", icon: "⚡", big3: true, defW: 60, defR: 5 },
    { id: "ohp", name: "오버헤드프레스", icon: "🙌", defW: 30, defR: 8 },
    { id: "row", name: "바벨로우", icon: "🚣", defW: 40, defR: 8 },
    { id: "pullup", name: "풀업", icon: "🧗", defW: 0, defR: 8 },
    { id: "latpull", name: "랫풀다운", icon: "🔻", defW: 40, defR: 10 },
    { id: "legpress", name: "레그프레스", icon: "🦿", defW: 100, defR: 10 },
    { id: "curl", name: "덤벨컬", icon: "💪", defW: 10, defR: 10 },
    { id: "lateral", name: "사이드 레터럴 레이즈", icon: "↔️", defW: 8, defR: 12 }
  ];

  var GOAL = {
    cut: { label: "감량", kcalAdj: -0.18, pMin: 1.8, pMax: 2.2, pTarget: 2.0, fat: 0.8 },
    maintain: { label: "유지", kcalAdj: 0, pMin: 1.6, pMax: 2.0, pTarget: 1.8, fat: 0.8 },
    bulk: { label: "증량", kcalAdj: 0.12, pMin: 1.6, pMax: 2.2, pTarget: 1.9, fat: 0.9 }
  };
  var ACT = {
    low: { label: "주 2~3회", k: 30 },
    mid: { label: "주 4~5회", k: 33 },
    high: { label: "주 6회+", k: 36 }
  };
  var TABS = ["log", "stats", "fuel", "card"];
  var WEEKDAYS_KO = ["일", "월", "화", "수", "목", "금", "토"];
  var WEEKDAYS_EN = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

  /* ---------------- helpers ---------------- */
  function $(id) { return document.getElementById(id); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function fmt(n) { return Number(n || 0).toLocaleString("ko-KR"); }
  function fmtShort(n) {
    if (n >= 100000) return Math.round(n / 1000) + "t";
    if (n >= 10000) return (n / 1000).toFixed(1) + "t";
    if (n >= 1000) return (n / 1000).toFixed(1) + "k";
    return String(Math.round(n));
  }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function round1(x) { return Math.round(x * 10) / 10; }

  function dateKey(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function todayKey() { return dateKey(new Date()); }
  function daysAgoKey(n) {
    var d = new Date();
    return dateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n));
  }
  function parseKey(k) {
    var p = String(k).split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }
  function shortDate(k) {
    var p = String(k).split("-");
    return p[1] + "." + p[2];
  }
  function exById(id) {
    for (var i = 0; i < EXERCISES.length; i++) if (EXERCISES[i].id === id) return EXERCISES[i];
    return null;
  }

  /* ---------------- state ---------------- */
  function defaultState() {
    return {
      logs: {},
      prefs: { theme: "dark", cardTheme: "lime", nickname: "", memo: "" },
      fuel: { bodyweight: 70, goal: "maintain", activity: "mid" },
      last: {}
    };
  }
  var state = defaultState();

  function loadState() {
    var base = defaultState();
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return base;
      var p = JSON.parse(raw);
      if (p && typeof p === "object") {
        if (p.logs && typeof p.logs === "object") base.logs = p.logs;
        if (p.prefs && typeof p.prefs === "object") {
          base.prefs.theme = p.prefs.theme === "light" ? "light" : "dark";
          base.prefs.cardTheme = p.prefs.cardTheme === "cyan" ? "cyan" : "lime";
          base.prefs.nickname = typeof p.prefs.nickname === "string" ? p.prefs.nickname.slice(0, 14) : "";
          base.prefs.memo = typeof p.prefs.memo === "string" ? p.prefs.memo.slice(0, 28) : "";
        }
        if (p.fuel && typeof p.fuel === "object") {
          var bw = Number(p.fuel.bodyweight);
          base.fuel.bodyweight = isFinite(bw) && bw >= 30 && bw <= 200 ? bw : 70;
          base.fuel.goal = GOAL[p.fuel.goal] ? p.fuel.goal : "maintain";
          base.fuel.activity = ACT[p.fuel.activity] ? p.fuel.activity : "mid";
        }
        if (p.last && typeof p.last === "object") base.last = p.last;
      }
    } catch (e) { /* 저장소를 못 읽으면 기본값으로 시작 */ }
    return base;
  }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* 용량/차단 무시 */ }
  }

  /* ---------------- computations ---------------- */
  function computeDay(k) {
    var day = state.logs[k] || {};
    var out = { key: k, sets: 0, vol: 0, groups: [], big3: {}, big3Total: 0 };
    for (var i = 0; i < EXERCISES.length; i++) {
      var ex = EXERCISES[i];
      var list = day[ex.id];
      if (!list || !list.length) continue;
      var g = { id: ex.id, name: ex.name, icon: ex.icon, big3: !!ex.big3, sets: list.length, vol: 0, bestW: 0, bestR: 0, list: list };
      for (var j = 0; j < list.length; j++) {
        var s = list[j];
        var w = Number(s.w) || 0, r = Number(s.r) || 0;
        g.vol += w * r;
        if (w > g.bestW || (w === g.bestW && r > g.bestR)) { g.bestW = w; g.bestR = r; }
      }
      out.sets += g.sets;
      out.vol += g.vol;
      out.groups.push(g);
      if (ex.big3) {
        out.big3[ex.id] = { w: g.bestW, r: g.bestR };
        out.big3Total += g.bestW;
      }
    }
    return out;
  }

  function latestBig3Lift(exId) {
    var d = new Date();
    for (var i = 0; i < 30; i++) {
      var k = dateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - i));
      var day = state.logs[k];
      if (day && day[exId] && day[exId].length) {
        var bestW = 0, bestR = 0;
        for (var j = 0; j < day[exId].length; j++) {
          var s = day[exId][j];
          if ((Number(s.w) || 0) > bestW) { bestW = Number(s.w) || 0; bestR = Number(s.r) || 0; }
        }
        return { key: k, w: bestW, r: bestR };
      }
    }
    return null;
  }

  function calcFuel(bw, goal, act) {
    var g = GOAL[goal] || GOAL.maintain;
    var a = ACT[act] || ACT.mid;
    var tdee = bw * a.k;
    var kcal = Math.round((tdee * (1 + g.kcalAdj)) / 10) * 10;
    var kcalLo = Math.round((kcal * 0.95) / 10) * 10;
    var kcalHi = Math.round((kcal * 1.05) / 10) * 10;
    var pTarget = Math.round(bw * g.pTarget);
    var pLo = Math.round(bw * g.pMin);
    var pHi = Math.round(bw * g.pMax);
    var fat = Math.round(bw * g.fat);
    var carbs = Math.max(0, Math.round((kcal - pTarget * 4 - fat * 9) / 4 / 5) * 5);
    return { kcal: kcal, kcalLo: kcalLo, kcalHi: kcalHi, pTarget: pTarget, pLo: pLo, pHi: pHi, fat: fat, carbs: carbs };
  }

  /* ---------------- ui state ---------------- */
  var currentEx = "squat";
  var currentTab = "log";
  var toastTimer = null;

  function showToast(msg) {
    var el = $("toast");
    el.textContent = msg;
    el.hidden = false;
    // 강제 리플로우 후 표시 클래스
    void el.offsetWidth;
    el.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("show");
      setTimeout(function () { if (!el.classList.contains("show")) el.hidden = true; }, 240);
    }, 2300);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }
  function openCopyModal(text) {
    $("copyArea").value = text;
    $("copyModal").hidden = false;
    try { $("copyArea").focus(); $("copyArea").select(); } catch (e) { /* noop */ }
  }

  /* ---------------- confirm modal ---------------- */
  var confirmAction = null;
  function openConfirm(title, body, okLabel, fn) {
    $("confirmTitle").textContent = title;
    $("confirmBody").textContent = body;
    $("confirmOk").textContent = okLabel || "확인";
    confirmAction = fn;
    $("confirmModal").hidden = false;
    try { $("confirmCancel").focus(); } catch (e) { /* noop */ }
  }
  function closeConfirm() {
    $("confirmModal").hidden = true;
    confirmAction = null;
  }

  /* ---------------- theme ---------------- */
  function applyTheme(theme) {
    var t = theme === "light" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", t);
    var btn = $("themeToggle");
    btn.setAttribute("aria-pressed", t === "light" ? "true" : "false");
    btn.setAttribute("aria-label", t === "light" ? "다크 모드로 전환" : "라이트 모드로 전환");
    var meta = $("metaTheme");
    if (meta) meta.setAttribute("content", t === "light" ? "#EEF2F5" : "#0A0E13");
  }

  /* ---------------- tabs ---------------- */
  function switchTab(tab) {
    if (TABS.indexOf(tab) === -1) tab = "log";
    currentTab = tab;
    $$(".view").forEach(function (v) { v.hidden = v.getAttribute("data-view") !== tab; });
    $$(".dock-btn").forEach(function (b) {
      if (b.getAttribute("data-tab") === tab) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    if (location.hash !== "#" + tab) {
      try { history.replaceState(null, "", "#" + tab); } catch (e) { /* noop */ }
    }
    if (tab === "card") {
      ensureFonts().then(drawCard);
    }
    try { window.scrollTo(0, 0); } catch (e) { /* noop */ }
  }

  /* ---------------- render: today chip ---------------- */
  function renderTodayChip() {
    var d = new Date();
    $("todayChip").textContent = pad2(d.getMonth() + 1) + "." + pad2(d.getDate()) + " " + WEEKDAYS_EN[d.getDay()];
  }

  /* ---------------- render: exercise chips ---------------- */
  function renderExChips() {
    var box = $("exChips");
    box.innerHTML = "";
    EXERCISES.forEach(function (ex) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "ex-chip";
      b.setAttribute("data-ex", ex.id);
      b.setAttribute("aria-pressed", ex.id === currentEx ? "true" : "false");
      b.innerHTML = '<span class="ex-ic" aria-hidden="true">' + ex.icon + "</span>" +
        "<span>" + ex.name + "</span>" +
        (ex.big3 ? '<span class="big3-dot" aria-hidden="true"></span>' : "");
      b.addEventListener("click", function () { selectExercise(ex.id); });
      box.appendChild(b);
    });
  }

  function selectExercise(id) {
    var ex = exById(id);
    if (!ex) return;
    currentEx = id;
    $$(".ex-chip").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-ex") === id ? "true" : "false");
    });
    var last = state.last[id];
    if (last && typeof last.w === "number") {
      $("wInput").value = last.w;
      $("rInput").value = last.r || ex.defR;
    } else {
      $("wInput").value = ex.defW;
      $("rInput").value = ex.defR;
    }
    syncQuickReps();
    updateAddBtn();
  }

  function getWeight() {
    var v = parseFloat($("wInput").value);
    if (!isFinite(v)) return 0;
    return clamp(round1(v), 0, 600);
  }
  function getReps() {
    var v = parseInt($("rInput").value, 10);
    if (!isFinite(v)) return 1;
    return clamp(v, 1, 100);
  }
  function syncQuickReps() {
    var r = parseInt($("rInput").value, 10);
    $$("#quickReps button").forEach(function (b) {
      if (Number(b.getAttribute("data-reps")) === r) b.classList.add("is-on");
      else b.classList.remove("is-on");
    });
  }
  function updateAddBtn() {
    var ex = exById(currentEx);
    var w = parseFloat($("wInput").value);
    var r = parseInt($("rInput").value, 10);
    if (!isFinite(w)) w = 0;
    if (!isFinite(r)) r = 1;
    $("addSetLabel").textContent = ex ? ex.name : "";
    $("addSetSub").textContent = w + "kg × " + r + "회";
  }

  function addSet() {
    var ex = exById(currentEx);
    if (!ex) return;
    var w = getWeight();
    var r = getReps();
    $("wInput").value = w;
    $("rInput").value = r;
    var k = todayKey();
    if (!state.logs[k]) state.logs[k] = {};
    if (!state.logs[k][currentEx]) state.logs[k][currentEx] = [];
    state.logs[k][currentEx].push({ w: w, r: r });
    state.last[currentEx] = { w: w, r: r };
    save();
    renderAll();
    startRest();
    showToast(ex.name + " " + w + "kg × " + r + "회 기록!");
    try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) { /* noop */ }
  }

  function deleteSet(exId, idx) {
    var k = todayKey();
    var list = state.logs[k] && state.logs[k][exId];
    if (!list || idx < 0 || idx >= list.length) return;
    list.splice(idx, 1);
    if (!list.length) delete state.logs[k][exId];
    save();
    renderAll();
    showToast("세트를 삭제했어요");
  }

  /* ---------------- render: today summary + sets ---------------- */
  function renderToday() {
    var d = computeDay(todayKey());
    $("sumSets").textContent = fmt(d.sets);
    $("sumVol").textContent = fmt(d.vol);
    $("sumBig3").textContent = fmt(d.big3Total);
    $("todayCountBadge").textContent = d.sets + "세트";

    var box = $("todaySets");
    box.innerHTML = "";
    if (!d.groups.length) {
      box.innerHTML =
        '<div class="empty-state">' +
        '<span class="empty-ic" aria-hidden="true">🏋️</span>' +
        "<b>아직 오늘 기록이 없어요</b>" +
        "<span>종목을 고르고 [＋ 세트 기록]을 눌러 첫 세트를 남겨 보세요.</span>" +
        "</div>";
      return;
    }
    d.groups.forEach(function (g) {
      var group = document.createElement("div");
      group.className = "ex-group";
      var head = document.createElement("div");
      head.className = "ex-group-head";
      head.innerHTML =
        '<span class="ex-group-name"><span aria-hidden="true">' + g.icon + "</span>" + g.name + "</span>" +
        '<span class="ex-group-meta">' + g.sets + "세트 · " + fmt(g.vol) + "kg</span>";
      group.appendChild(head);
      g.list.forEach(function (s, i) {
        var row = document.createElement("div");
        row.className = "set-row";
        row.innerHTML =
          '<span class="set-no">' + (i + 1) + "</span>" +
          '<span class="set-main">' + s.w + " kg × " + s.r + "회</span>" +
          '<span class="set-vol">' + fmt((Number(s.w) || 0) * (Number(s.r) || 0)) + "kg</span>";
        var del = document.createElement("button");
        del.type = "button";
        del.className = "set-del";
        del.setAttribute("aria-label", g.name + " " + (i + 1) + "세트 삭제");
        del.textContent = "×";
        del.addEventListener("click", function () { deleteSet(g.id, i); });
        row.appendChild(del);
        group.appendChild(row);
      });
      box.appendChild(group);
    });
  }

  /* ---------------- render: stats ---------------- */
  function renderStats() {
    var d = computeDay(todayKey());
    var bw = state.fuel.bodyweight;
    $("big3Total").textContent = fmt(d.big3Total);

    var ratioEl = $("big3Ratio");
    if (d.big3Total <= 0) {
      ratioEl.textContent = "오늘 3대 운동을 기록하면 체중 대비 배수까지 보여드려요. (체중 " + bw + "kg)";
    } else {
      var ratio = d.big3Total / bw;
      var tier = ratio >= 4 ? "상위권!" : ratio >= 3 ? "고급자 구간" : ratio >= 2 ? "중급자 구간" : ratio >= 1 ? "입문자 구간" : "성장 중";
      ratioEl.textContent = "체중 " + bw + "kg 대비 " + ratio.toFixed(1) + "배 · " + tier;
    }

    var list = $("big3List");
    list.innerHTML = "";
    EXERCISES.filter(function (e) { return e.big3; }).forEach(function (ex) {
      var today = d.big3[ex.id];
      var row = document.createElement("div");
      row.className = "big3-row" + (today ? " is-today" : "");
      var stateText, valText;
      if (today) {
        stateText = "오늘 최고 · " + today.r + "회";
        valText = fmt(today.w) + "<small>kg</small>";
      } else {
        var recent = latestBig3Lift(ex.id);
        if (recent) {
          stateText = "최근 " + shortDate(recent.key) + " · " + recent.r + "회";
          valText = fmt(recent.w) + "<small>kg</small>";
        } else {
          stateText = "기록 없음";
          valText = "–";
        }
      }
      row.innerHTML =
        '<span class="b3-ic" aria-hidden="true">' + ex.icon + "</span>" +
        '<div><div class="b3-name">' + ex.name + '</div><div class="b3-state">' + stateText + "</div></div>" +
        '<div class="b3-val">' + valText + "</div>";
      list.appendChild(row);
    });

    // 최근 7일 막대
    var bars = [];
    var maxVol = 0, weekVol = 0, weekSets = 0, weekDays = 0;
    for (var i = 6; i >= 0; i--) {
      var k = daysAgoKey(i);
      var dd = computeDay(k);
      bars.push({ key: k, vol: dd.vol, sets: dd.sets, today: i === 0 });
      if (dd.vol > maxVol) maxVol = dd.vol;
      weekVol += dd.vol;
      weekSets += dd.sets;
      if (dd.sets > 0) weekDays++;
    }
    var barsBox = $("weekBars");
    barsBox.innerHTML = "";
    bars.forEach(function (b) {
      var dt = parseKey(b.key);
      var col = document.createElement("div");
      col.className = "bar-col" + (b.today ? " is-today" : "") + (b.vol > 0 ? "" : " is-empty");
      var hPct = b.vol > 0 && maxVol > 0 ? Math.max(6, Math.round((b.vol / maxVol) * 100)) : 4;
      col.innerHTML =
        '<span class="bar-val">' + (b.vol > 0 ? fmtShort(b.vol) : "") + "</span>" +
        '<div class="bar-track"><div class="bar-fill" style="height:' + hPct + '%"></div></div>' +
        '<span class="bar-day">' + (b.today ? "오늘" : WEEKDAYS_KO[dt.getDay()]) + "</span>";
      col.setAttribute("title", shortDate(b.key) + " · " + fmt(b.vol) + "kg · " + b.sets + "세트");
      barsBox.appendChild(col);
    });
    barsBox.setAttribute("aria-label", "최근 7일 일별 볼륨: " + bars.map(function (b) {
      return shortDate(b.key) + " " + fmt(b.vol) + "kg";
    }).join(", "));
    $("weekBadge").textContent = "최근 7일 · " + weekDays + "일 운동";
    $("weekVol").textContent = fmt(weekVol);
    $("weekSets").textContent = fmt(weekSets);

    // 최근 기록 (오늘 제외 최대 8일? 오늘 포함 최근 8일)
    var histKeys = [];
    for (var j = 0; j < 30 && histKeys.length < 8; j++) {
      var hk = daysAgoKey(j);
      if (computeDay(hk).sets > 0) histKeys.push(hk);
    }
    var ol = $("historyList");
    ol.innerHTML = "";
    if (!histKeys.length) {
      ol.innerHTML = '<li class="empty-state"><span class="empty-ic" aria-hidden="true">📅</span><b>아직 기록이 없어요</b><span>첫 세트를 기록하면 여기에 쌓여요.</span></li>';
      $("historyBadge").textContent = "기록 없음";
    } else {
      $("historyBadge").textContent = "최근 " + histKeys.length + "일";
      histKeys.forEach(function (hk) {
        var hd = computeDay(hk);
        var dt = parseKey(hk);
        var isToday = hk === todayKey();
        var li = document.createElement("li");
        li.className = "history-item";
        var summary = hd.groups.map(function (g) { return g.name + " " + g.sets; }).join(" · ");
        li.innerHTML =
          '<div class="h-date"><b>' + shortDate(hk) + (isToday ? '<span class="h-today">오늘</span>' : "") + "</b>" +
          "<span>" + WEEKDAYS_KO[dt.getDay()] + "요일</span></div>" +
          '<div class="h-mid">' + summary + "</div>" +
          '<div class="h-right"><b>' + fmt(hd.vol) + "kg</b><span>3대 " + (hd.big3Total > 0 ? fmt(hd.big3Total) + "kg" : "–") + "</span></div>";
        ol.appendChild(li);
      });
    }
  }

  /* ---------------- render: fuel ---------------- */
  function renderFuel() {
    var f = state.fuel;
    $("bwInput").value = f.bodyweight;
    $$("#goalSeg button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-goal") === f.goal ? "true" : "false"); });
    $$("#actSeg button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-act") === f.activity ? "true" : "false"); });

    var r = calcFuel(f.bodyweight, f.goal, f.activity);
    $("fuelKcal").textContent = fmt(r.kcal);
    $("fuelKcalRange").textContent = "하루 " + fmt(r.kcalLo) + "~" + fmt(r.kcalHi) + " kcal 범위";
    $("fuelProtein").textContent = fmt(r.pTarget);
    $("fuelProteinRange").textContent = "권장 " + fmt(r.pLo) + "~" + fmt(r.pHi) + "g";
    $("macroP").textContent = fmt(r.pTarget) + "g";
    $("macroF").textContent = fmt(r.fat) + "g";
    $("macroC").textContent = fmt(r.carbs) + "g";
    $("fuelGoalBadge").textContent = GOAL[f.goal].label + " · " + ACT[f.activity].label;

    var p3 = Math.ceil(r.pTarget / 3);
    var p4 = Math.max(1, Math.round(r.pTarget / 4));
    var k3 = Math.round(r.kcal / 3 / 10) * 10;
    var k4 = Math.round(r.kcal / 4 / 10) * 10;
    $("mealSplit").innerHTML =
      '<div class="meal"><span>3끼 기준</span><span>단백질 <b>' + p3 + "g</b> · <b>" + fmt(k3) + "</b>kcal</span></div>" +
      '<div class="meal"><span>4끼 기준</span><span>단백질 <b>' + p4 + "g</b> · <b>" + fmt(k4) + "</b>kcal</span></div>";

    var chicken = Math.ceil((r.pTarget / 23) * 10) * 10; // 닭가슴살 100g = 23g
    var scoops = Math.ceil(r.pTarget / 24);               // 프로틴 1스쿱 = 24g
    var eggs = Math.ceil(r.pTarget / 6);                  // 달걀 1개 = 6g
    $("proteinFoods").innerHTML =
      '<div class="food-row"><span class="food-ic" aria-hidden="true">🍗</span><span class="food-name">닭가슴살</span><span class="food-amt">약 ' + fmt(chicken) + "g</span></div>" +
      '<div class="food-row"><span class="food-ic" aria-hidden="true">🥤</span><span class="food-name">웨이 프로틴</span><span class="food-amt">' + scoops + "스쿱</span></div>" +
      '<div class="food-row"><span class="food-ic" aria-hidden="true">🥚</span><span class="food-name">달걀</span><span class="food-amt">' + eggs + "개</span></div>";
  }

  function fuelShareText() {
    var f = state.fuel;
    var r = calcFuel(f.bodyweight, f.goal, f.activity);
    return "[짐로그 10초] 오늘의 영양 목표\n" +
      "체중 " + f.bodyweight + "kg · " + GOAL[f.goal].label + " · " + ACT[f.activity].label + "\n" +
      "칼로리 " + fmt(r.kcal) + "kcal (" + fmt(r.kcalLo) + "~" + fmt(r.kcalHi) + ")\n" +
      "단백질 " + fmt(r.pTarget) + "g (" + fmt(r.pLo) + "~" + fmt(r.pHi) + "g)\n" +
      "지방 " + fmt(r.fat) + "g · 탄수화물 " + fmt(r.carbs) + "g\n" +
      "3끼 단백질 " + Math.ceil(r.pTarget / 3) + "g씩 / 4끼 " + Math.max(1, Math.round(r.pTarget / 4)) + "g씩";
  }

  /* ---------------- rest timer ---------------- */
  var REST_DEFAULT = 90;
  var rest = { endAt: 0, remain: REST_DEFAULT, timerId: null };

  function updateRestUI() {
    var m = Math.floor(rest.remain / 60), s = rest.remain % 60;
    var t = pad2(m) + ":" + pad2(s);
    $("restTime").textContent = t;
    $("restTime2").textContent = t;
  }
  function tickRest() {
    rest.remain = Math.max(0, Math.ceil((rest.endAt - Date.now()) / 1000));
    updateRestUI();
    if (rest.remain <= 0) stopRest(true);
  }
  function startRest() {
    rest.remain = REST_DEFAULT;
    rest.endAt = Date.now() + REST_DEFAULT * 1000;
    $("restBadge").hidden = false;
    $("restBar").hidden = false;
    updateRestUI();
    if (rest.timerId) clearInterval(rest.timerId);
    rest.timerId = setInterval(tickRest, 250);
  }
  function stopRest(finished) {
    if (rest.timerId) { clearInterval(rest.timerId); rest.timerId = null; }
    $("restBadge").hidden = true;
    $("restBar").hidden = true;
    if (finished) showToast("휴식 끝! 다음 세트 가자 💪");
  }
  function adjustRest(delta) {
    if ($("restBar").hidden) return;
    rest.endAt += delta * 1000;
    tickRest();
  }

  /* ---------------- 오운완 카드 (canvas 1080×1350) ---------------- */
  var canvas = $("cardCanvas");
  var ctx = canvas.getContext("2d");
  var fontsReady = false;
  var FONT = "Pretendard";

  var CARD_THEMES = {
    lime: {
      bg: "#090E14", accent: "#C9FF3D", accent2: "#3DE8DC",
      ink: "#F4F8FB", sub: "#A8B7C6", dim: "#6B7C8F",
      panel: "rgba(255,255,255,0.045)", line: "rgba(255,255,255,0.10)", onAccent: "#090E14"
    },
    cyan: {
      bg: "#07141A", accent: "#3DE8DC", accent2: "#C9FF3D",
      ink: "#F2F8FA", sub: "#9DB6BF", dim: "#62808A",
      panel: "rgba(255,255,255,0.05)", line: "rgba(255,255,255,0.10)", onAccent: "#07141A"
    }
  };

  function ensureFonts() {
    if (fontsReady) return Promise.resolve();
    if (!document.fonts || !document.fonts.load) { fontsReady = true; return Promise.resolve(); }
    var loads = [];
    try {
      loads.push(document.fonts.load('700 100px "' + FONT + '"'));
      loads.push(document.fonts.load('600 40px "' + FONT + '"'));
      loads.push(document.fonts.load('500 30px "' + FONT + '"'));
      loads.push(document.fonts.load('400 30px "' + FONT + '"'));
    } catch (e) { fontsReady = true; return Promise.resolve(); }
    return Promise.all(loads).then(function () { fontsReady = true; }).catch(function () { fontsReady = true; });
  }

  function rr(c, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }

  function setFont(size, weight, spacing) {
    ctx.font = (weight || 700) + " " + size + "px \"" + FONT + "\", \"Apple SD Gothic Neo\", sans-serif";
    if ("letterSpacing" in ctx) ctx.letterSpacing = (spacing || 0) + "px";
  }

  function fitFont(text, maxWidth, size, weight, spacing, minSize) {
    var s = size;
    var min = minSize || 18;
    while (s > min) {
      setFont(s, weight, spacing || 0);
      if (ctx.measureText(text).width <= maxWidth) break;
      s -= 2;
    }
    setFont(s, weight, spacing || 0);
    return s;
  }

  function cardData() {
    var d = computeDay(todayKey());
    var top = d.groups.slice().sort(function (a, b) { return b.vol - a.vol; });
    return { day: d, top: top };
  }

  function cardMemo(d) {
    var memo = (state.prefs.memo || "").trim();
    if (memo) return memo;
    if (d.big3Total > 0) return "3대 " + fmt(d.big3Total) + "kg · 오늘도 해냈다";
    if (d.sets > 0) return "오늘도 해냈다, 내일도 간다";
    return "오늘의 세트를 기록하고 카드를 완성해 보세요";
  }

  function drawCard() {
    if (!ctx) return;
    var T = CARD_THEMES[state.prefs.cardTheme] || CARD_THEMES.lime;
    var cd = cardData();
    var d = cd.day;
    var W = canvas.width, H = canvas.height;
    var nick = (state.prefs.nickname || "").trim();

    ctx.save();
    ctx.textBaseline = "alphabetic";
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";

    // 배경
    ctx.fillStyle = T.bg;
    ctx.fillRect(0, 0, W, H);

    var g1 = ctx.createRadialGradient(940, -40, 20, 940, -40, 980);
    g1.addColorStop(0, hexA(T.accent, 0.24));
    g1.addColorStop(0.55, hexA(T.accent, 0.06));
    g1.addColorStop(1, hexA(T.accent, 0));
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    var g2 = ctx.createRadialGradient(40, 1360, 20, 40, 1360, 760);
    g2.addColorStop(0, hexA(T.accent2, 0.16));
    g2.addColorStop(1, hexA(T.accent2, 0));
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // 은은한 그리드
    ctx.strokeStyle = "rgba(255,255,255,0.028)";
    ctx.lineWidth = 2;
    for (var gy = 90; gy < H; gy += 90) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
    }
    for (var gx = 90; gx < W; gx += 90) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
    }

    // 장식 링
    ctx.strokeStyle = hexA(T.accent, 0.22);
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(896, 380, 196, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = hexA(T.accent, 0.10);
    ctx.beginPath(); ctx.arc(896, 380, 250, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = T.accent;
    ctx.beginPath(); ctx.arc(896, 184, 12, 0, Math.PI * 2); ctx.fill();

    // 프레임
    ctx.strokeStyle = T.line;
    ctx.lineWidth = 2;
    rr(ctx, 36, 36, W - 72, H - 72, 44);
    ctx.stroke();

    // 헤더
    setFont(30, 700, 6);
    ctx.fillStyle = T.accent;
    ctx.textAlign = "left";
    ctx.fillText("GYM LOG · 10S", 70, 106);

    var now = new Date();
    setFont(28, 600, 2);
    ctx.fillStyle = T.sub;
    ctx.textAlign = "right";
    ctx.fillText(now.getFullYear() + "." + pad2(now.getMonth() + 1) + "." + pad2(now.getDate()) + " " + WEEKDAYS_EN[now.getDay()], W - 70, 106);

    ctx.strokeStyle = T.line;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(64, 136); ctx.lineTo(W - 64, 136); ctx.stroke();

    // 헤드라인
    setFont(26, 700, 8);
    ctx.fillStyle = T.accent2;
    ctx.textAlign = "left";
    ctx.fillText("WORKOUT COMPLETE", 68, 212);

    setFont(224, 700, -6);
    ctx.fillStyle = T.ink;
    ctx.textAlign = "left";
    ctx.fillText("오운완", 58, 438);
    var ow = ctx.measureText("오운완").width;
    ctx.fillStyle = T.accent;
    rr(ctx, 58 + ow + 26, 384, 40, 40, 10);
    ctx.fill();

    // 한 줄 문구
    var memo = cardMemo(d);
    fitFont(memo, 900, 42, 600, -1, 26);
    ctx.fillStyle = T.sub;
    ctx.textAlign = "left";
    ctx.fillText(memo, 68, 510);

    // 이름 (선택)
    if (nick) {
      setFont(30, 600, 1);
      var nw = ctx.measureText(nick + "님의 기록").width;
      ctx.fillStyle = T.accent;
      rr(ctx, 68, 534, nw + 40, 50, 25);
      ctx.fill();
      setFont(28, 700, 1);
      ctx.fillStyle = T.onAccent;
      ctx.fillText(nick + "님의 기록", 88, 568);
    }

    // 통계 패널
    var py = 616, ph = 204;
    ctx.fillStyle = T.panel;
    rr(ctx, 60, py, W - 120, ph, 32);
    ctx.fill();
    ctx.strokeStyle = T.line;
    ctx.lineWidth = 2;
    rr(ctx, 60, py, W - 120, ph, 32);
    ctx.stroke();

    var stats = [
      { label: "총 볼륨", val: fmt(d.vol), unit: "kg" },
      { label: "세트", val: fmt(d.sets), unit: "세트" },
      { label: "3대 합계", val: d.big3Total > 0 ? fmt(d.big3Total) : "–", unit: d.big3Total > 0 ? "kg" : "" }
    ];
    var colW = (W - 120) / 3;
    stats.forEach(function (st, i) {
      var cx = 60 + colW * i;
      if (i > 0) {
        ctx.strokeStyle = T.line;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx, py + 34); ctx.lineTo(cx, py + ph - 34); ctx.stroke();
      }
      ctx.textAlign = "left";
      setFont(24, 600, 2);
      ctx.fillStyle = T.dim;
      ctx.fillText(st.label, cx + (i === 0 ? 36 : 32), py + 52);

      var vSize = st.val.length > 6 ? 58 : 72;
      setFont(vSize, 700, -2);
      ctx.fillStyle = i === 2 ? T.accent : T.ink;
      ctx.fillText(st.val, cx + (i === 0 ? 36 : 32), py + 136);

      if (st.unit) {
        var vw = ctx.measureText(st.val).width;
        setFont(24, 600, 0);
        ctx.fillStyle = T.sub;
        ctx.fillText(st.unit, cx + (i === 0 ? 36 : 32) + vw + 10, py + 136);
      }
    });

    // 오늘의 기록
    if (d.groups.length) {
      setFont(24, 700, 6);
      ctx.fillStyle = T.accent2;
      ctx.textAlign = "left";
      ctx.fillText("TODAY'S LOG", 68, 892);

      var maxRows = 3;
      var shown = cd.top.slice(0, maxRows);
      shown.forEach(function (g, i) {
        var y = 960 + i * 74;
        ctx.fillStyle = T.accent;
        rr(ctx, 68, y - 30, 14, 14, 4);
        ctx.fill();
        setFont(36, 600, -0.5);
        ctx.fillStyle = T.ink;
        ctx.textAlign = "left";
        var nameSize = fitFont(g.name, 500, 36, 600, -0.5, 24);
        var nm = g.name;
        ctx.fillStyle = T.ink;
        ctx.fillText(nm, 100, y);
        var nameW = ctx.measureText(nm).width;
        if (nameW > 430) { /* 자동 축소됨 */ }

        setFont(27, 500, 0);
        ctx.fillStyle = T.sub;
        ctx.textAlign = "right";
        ctx.fillText(g.bestW + "kg × " + g.bestR + "회 · " + g.sets + "세트", W - 68, y);
      });
      if (cd.top.length > maxRows) {
        setFont(26, 500, 0);
        ctx.fillStyle = T.dim;
        ctx.textAlign = "left";
        ctx.fillText("+ 외 " + (cd.top.length - maxRows) + "종목", 100, 960 + maxRows * 74);
      }
    } else {
      ctx.setLineDash([12, 10]);
      ctx.strokeStyle = T.line;
      ctx.lineWidth = 2;
      rr(ctx, 64, 880, W - 128, 280, 30);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.textAlign = "center";
      setFont(38, 600, -0.5);
      ctx.fillStyle = T.sub;
      ctx.fillText("오늘 세트를 기록하면", W / 2, 1000);
      ctx.fillText("여기에 오늘의 운동이 정리돼요", W / 2, 1058);
    }

    // 푸터
    ctx.strokeStyle = T.line;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(64, 1218); ctx.lineTo(W - 64, 1218); ctx.stroke();

    setFont(34, 700, -0.5);
    ctx.fillStyle = T.ink;
    ctx.textAlign = "left";
    ctx.fillText("짐로그 10초", 68, 1276);

    setFont(24, 600, 3);
    ctx.fillStyle = T.dim;
    ctx.textAlign = "right";
    ctx.fillText("10초 기록 · 오운완 인증", W - 68, 1274);

    ctx.restore();
  }

  function hexA(hex, a) {
    var h = hex.replace("#", "");
    var r = parseInt(h.substring(0, 2), 16), g = parseInt(h.substring(2, 4), 16), b = parseInt(h.substring(4, 6), 16);
    return "rgba(" + r + "," + g + "," + b + "," + a + ")";
  }

  function todayHasData() {
    return computeDay(todayKey()).sets > 0;
  }

  function cardShareText() {
    var d = computeDay(todayKey());
    var lines = ["[짐로그 10초] 오늘의 오운완"];
    if (d.vol > 0) {
      lines.push("총 볼륨 " + fmt(d.vol) + "kg · " + d.sets + "세트" + (d.big3Total > 0 ? " · 3대 합계 " + fmt(d.big3Total) + "kg" : ""));
    }
    var top = d.groups.slice().sort(function (a, b) { return b.vol - a.vol; }).slice(0, 3);
    if (top.length) {
      lines.push(top.map(function (g) { return g.name + " " + g.bestW + "kg×" + g.bestR; }).join(", "));
    }
    var memo = (state.prefs.memo || "").trim();
    if (memo) lines.push(memo);
    var nick = (state.prefs.nickname || "").trim();
    if (nick) lines.push("— " + nick);
    return lines.join("\n");
  }

  function savePng() {
    if (!todayHasData()) { showToast("오늘 세트를 먼저 기록해 주세요"); return; }
    drawCard();
    canvas.toBlob(function (blob) {
      if (!blob) { showToast("PNG 생성에 실패했어요"); return; }
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "gymlog-10s-" + todayKey().replace(/-/g, "") + ".png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      showToast("오운완 카드 PNG를 저장했어요");
    }, "image/png");
  }

  function shareCard() {
    if (!todayHasData()) { showToast("오늘 세트를 먼저 기록해 주세요"); return; }
    drawCard();
    var text = cardShareText();
    var fname = "gymlog-10s-" + todayKey().replace(/-/g, "") + ".png";
    canvas.toBlob(function (blob) {
      var file = null;
      try { if (blob) file = new File([blob], fname, { type: "image/png" }); } catch (e) { file = null; }

      function fallback() {
        copyText(text).then(function (ok) {
          if (ok) showToast("공유 문구를 복사했어요. 이미지는 [PNG 저장]으로!");
          else openCopyModal(text);
        });
      }

      if (navigator.share) {
        var payload = { title: "오운완 인증 카드", text: text };
        var canFiles = false;
        try { canFiles = !!(file && navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) { canFiles = false; }
        if (canFiles) payload.files = [file];
        navigator.share(payload).then(function () {
          showToast("공유 창을 열었어요");
        }).catch(function (err) {
          if (err && err.name === "AbortError") return;
          fallback();
        });
      } else {
        fallback();
      }
    }, "image/png");
  }

  /* ---------------- render all ---------------- */
  function renderAll() {
    renderTodayChip();
    renderExChips();
    renderToday();
    renderStats();
    renderFuel();
    $("nickInput").value = state.prefs.nickname;
    $("memoInput").value = state.prefs.memo;
    $$("#cardThemeSeg button").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-ctheme") === state.prefs.cardTheme ? "true" : "false");
    });
    var hint = $("cardHint");
    if (todayHasData()) hint.textContent = "준비됐어요! [PNG 저장] 또는 [인스타 · 카톡 공유]를 눌러 보세요.";
    else hint.textContent = "오늘 세트를 기록하면 카드가 완성돼요.";
    updateAddBtn();
    ensureFonts().then(drawCard);
  }

  /* ---------------- events ---------------- */
  function bindEvents() {
    // 테마
    $("themeToggle").addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
      state.prefs.theme = next;
      applyTheme(next);
      save();
      showToast(next === "light" ? "라이트 모드로 바꿨어요" : "다크 모드로 바꿨어요");
    });

    // 하단 독
    $$(".dock-btn").forEach(function (b) {
      b.addEventListener("click", function () { switchTab(b.getAttribute("data-tab")); });
    });
    window.addEventListener("hashchange", function () {
      var h = location.hash.replace("#", "");
      if (TABS.indexOf(h) !== -1 && h !== currentTab) switchTab(h);
    });

    // 무게/횟수 스텝퍼
    $("wMinus").addEventListener("click", function () {
      $("wInput").value = clamp(round1(getWeight() - 2.5), 0, 600);
      updateAddBtn();
    });
    $("wPlus").addEventListener("click", function () {
      $("wInput").value = clamp(round1(getWeight() + 2.5), 0, 600);
      updateAddBtn();
    });
    $("rMinus").addEventListener("click", function () {
      $("rInput").value = clamp(getReps() - 1, 1, 100);
      syncQuickReps();
      updateAddBtn();
    });
    $("rPlus").addEventListener("click", function () {
      $("rInput").value = clamp(getReps() + 1, 1, 100);
      syncQuickReps();
      updateAddBtn();
    });
    $("wInput").addEventListener("input", updateAddBtn);
    $("rInput").addEventListener("input", function () { syncQuickReps(); updateAddBtn(); });
    $("wInput").addEventListener("change", function () {
      var w = getWeight();
      $("wInput").value = w;
      updateAddBtn();
    });
    $("rInput").addEventListener("change", function () {
      var r = getReps();
      $("rInput").value = r;
      syncQuickReps();
      updateAddBtn();
    });
    $$("#quickReps button").forEach(function (b) {
      b.addEventListener("click", function () {
        $("rInput").value = Number(b.getAttribute("data-reps"));
        syncQuickReps();
        updateAddBtn();
      });
    });
    $("addSetBtn").addEventListener("click", addSet);

    // 휴식 타이머
    $("restMinus").addEventListener("click", function () { adjustRest(-15); });
    $("restPlus").addEventListener("click", function () { adjustRest(15); });
    $("restSkip").addEventListener("click", function () { stopRest(false); });

    // 영양
    $("bwMinus").addEventListener("click", function () {
      state.fuel.bodyweight = clamp(round1(state.fuel.bodyweight - 1), 30, 200);
      save(); renderFuel(); renderStats(); flashSaved(); ensureFonts().then(drawCard);
    });
    $("bwPlus").addEventListener("click", function () {
      state.fuel.bodyweight = clamp(round1(state.fuel.bodyweight + 1), 30, 200);
      save(); renderFuel(); renderStats(); flashSaved(); ensureFonts().then(drawCard);
    });
    $("bwInput").addEventListener("input", function () {
      var v = parseFloat($("bwInput").value);
      if (isFinite(v) && v >= 30 && v <= 200) {
        state.fuel.bodyweight = round1(v);
        save(); renderFuel(); renderStats(); flashSaved(); ensureFonts().then(drawCard);
      }
    });
    $("bwInput").addEventListener("change", function () {
      var v = parseFloat($("bwInput").value);
      if (!isFinite(v)) v = 70;
      state.fuel.bodyweight = clamp(round1(v), 30, 200);
      save(); renderFuel(); renderStats(); flashSaved(); ensureFonts().then(drawCard);
    });
    $$("#goalSeg button").forEach(function (b) {
      b.addEventListener("click", function () {
        state.fuel.goal = b.getAttribute("data-goal");
        save(); renderFuel(); flashSaved();
      });
    });
    $$("#actSeg button").forEach(function (b) {
      b.addEventListener("click", function () {
        state.fuel.activity = b.getAttribute("data-act");
        save(); renderFuel(); flashSaved();
      });
    });
    $("shareFuelBtn").addEventListener("click", function () {
      var text = fuelShareText();
      if (navigator.share) {
        navigator.share({ title: "짐로그 10초 · 영양 목표", text: text }).then(function () {
          showToast("공유 창을 열었어요");
        }).catch(function (err) {
          if (err && err.name === "AbortError") return;
          copyText(text).then(function (ok) {
            if (ok) showToast("영양 목표를 복사했어요");
            else openCopyModal(text);
          });
        });
      } else {
        copyText(text).then(function (ok) {
          if (ok) showToast("영양 목표를 복사했어요");
          else openCopyModal(text);
        });
      }
    });

    // 카드
    $$("#cardThemeSeg button").forEach(function (b) {
      b.addEventListener("click", function () {
        state.prefs.cardTheme = b.getAttribute("data-ctheme");
        save();
        $$("#cardThemeSeg button").forEach(function (x) {
          x.setAttribute("aria-pressed", x === b ? "true" : "false");
        });
        drawCard();
        showToast(b.textContent + " 스타일로 바꿨어요");
      });
    });
    $("nickInput").addEventListener("input", function () {
      state.prefs.nickname = $("nickInput").value.slice(0, 14);
      save();
      ensureFonts().then(drawCard);
    });
    $("memoInput").addEventListener("input", function () {
      state.prefs.memo = $("memoInput").value.slice(0, 28);
      save();
      ensureFonts().then(drawCard);
    });
    $("savePngBtn").addEventListener("click", savePng);
    $("shareCardBtn").addEventListener("click", shareCard);
    $("copyCardBtn").addEventListener("click", function () {
      if (!todayHasData()) { showToast("오늘 세트를 먼저 기록해 주세요"); return; }
      var text = cardShareText();
      copyText(text).then(function (ok) {
        if (ok) showToast("오운완 문구를 복사했어요");
        else openCopyModal(text);
      });
    });

    // 데이터 관리
    $("clearTodayBtn").addEventListener("click", function () {
      openConfirm("오늘 기록을 비울까요?", "오늘(" + shortDate(todayKey()) + ") 기록한 세트만 삭제해요. 지난 기록은 그대로 남아요.", "오늘 기록 비우기", function () {
        delete state.logs[todayKey()];
        save();
        renderAll();
        showToast("오늘 기록을 비웠어요");
      });
    });
    $("resetAllBtn").addEventListener("click", function () {
      openConfirm("전체 데이터를 초기화할까요?", "모든 운동 기록과 영양 설정이 이 기기에서 지워져요. 되돌릴 수 없어요.", "전체 초기화", function () {
        state = defaultState();
        try { localStorage.removeItem(STORE_KEY); } catch (e) { /* noop */ }
        applyTheme(state.prefs.theme);
        save();
        selectExercise("squat");
        renderAll();
        showToast("전체 데이터를 초기화했어요");
      });
    });

    // 모달
    $("confirmCancel").addEventListener("click", closeConfirm);
    $("confirmBackdrop").addEventListener("click", closeConfirm);
    $("confirmOk").addEventListener("click", function () {
      var fn = confirmAction;
      closeConfirm();
      if (fn) fn();
    });
    $("copyClose").addEventListener("click", function () { $("copyModal").hidden = true; });
    $("copyBackdrop").addEventListener("click", function () { $("copyModal").hidden = true; });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (!$("confirmModal").hidden) closeConfirm();
        if (!$("copyModal").hidden) $("copyModal").hidden = true;
      }
    });
  }

  var savedFlashTimer = null;
  function flashSaved() {
    var el = $("fuelSavedBadge");
    if (!el) return;
    el.textContent = "저장됨 ✓";
    el.classList.add("accent");
    if (savedFlashTimer) clearTimeout(savedFlashTimer);
    savedFlashTimer = setTimeout(function () {
      el.textContent = "자동 저장";
      el.classList.remove("accent");
    }, 1500);
  }

  /* ---------------- init ---------------- */
  function init() {
    state = loadState();
    applyTheme(state.prefs.theme);
    renderExChips();
    // 첫 종목 입력값 초기화
    var first = exById(currentEx);
    $("wInput").value = first.defW;
    $("rInput").value = first.defR;
    syncQuickReps();
    bindEvents();
    renderAll();

    var initHash = location.hash.replace("#", "");
    switchTab(TABS.indexOf(initHash) !== -1 ? initHash : "log");

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { fontsReady = true; drawCard(); });
    }

    // 서비스 워커 (PWA)
    if ("serviceWorker" in navigator && location.protocol === "https:") {
      try {
        navigator.serviceWorker.register("sw.js").catch(function () { /* 오프라인 캐시는 선택 사항 */ });
      } catch (e) { /* noop */ }
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
