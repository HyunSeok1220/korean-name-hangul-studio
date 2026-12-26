/* 연애·꾸미기 1분 치트키 — 앱 로직 (외부 라이브러리·CDN 없음) */
(function () {
  "use strict";

  var D = window.LGG_DATA;
  var KEY = "loveglow:v1";

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function ymd(d) { d = d || new Date(); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function parseYmd(s) {
    var p = String(s).split("-");
    return new Date(+p[0], (+p[1]) - 1, +p[2]);
  }
  function todayDate() {
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }
  function diffDays(a, b) { return Math.round((b - a) / 86400000); }
  var WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];

  /* ---------- 질문 30선 플랫 리스트 ---------- */
  var ALL_Q = [];
  D.situations.forEach(function (s) {
    s.items.forEach(function (it) {
      ALL_Q.push({ no: ALL_Q.length + 1, id: it.id, text: it.text, tip: it.tip, sit: s.id, sitLabel: s.label });
    });
  });

  /* ---------- 상태 ---------- */
  function loadSaved() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && typeof p === "object") return p;
      }
    } catch (e) { /* 저장소를 쓸 수 없으면 기본값 */ }
    return {};
  }
  var saved = loadSaved();
  var state = {
    gender: saved.gender === "female" ? "female" : "male",
    place: D.placeOrder.indexOf(saved.place) >= 0 ? saved.place : "cafe",
    glowChecks: saved.glowChecks && typeof saved.glowChecks === "object" ? saved.glowChecks : {},
    mistakes: Array.isArray(saved.mistakes) ? saved.mistakes : [],
    routineStart: typeof saved.routineStart === "string" ? saved.routineStart : null,
    routineChecks: saved.routineChecks && typeof saved.routineChecks === "object" ? saved.routineChecks : {}
  };
  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        v: 1,
        gender: state.gender,
        place: state.place,
        glowChecks: state.glowChecks,
        mistakes: state.mistakes,
        routineStart: state.routineStart,
        routineChecks: state.routineChecks
      }));
    } catch (e) { /* 저장 실패는 조용히 무시 */ }
  }

  /* ---------- 날짜 기반 ---------- */
  function dayIndex() {
    var t = todayDate();
    var n = Math.floor(t.getTime() / 86400000);
    return ((n % ALL_Q.length) + ALL_Q.length) % ALL_Q.length;
  }
  function currentDay() {
    if (!state.routineStart) return 1;
    var d = diffDays(parseYmd(state.routineStart), todayDate()) + 1;
    return Math.max(1, Math.min(28, d));
  }
  function isStarted() { return !!state.routineStart; }

  /* ---------- 루틴 체크 ---------- */
  function dayChecks(day) {
    var arr = state.routineChecks[String(day)];
    return Array.isArray(arr) ? arr : [];
  }
  function isTaskDone(day, idx) { return dayChecks(day).indexOf(idx) >= 0; }
  function dayDoneCount(day) {
    var arr = dayChecks(day);
    var n = 0;
    for (var i = 0; i < 3; i++) if (arr.indexOf(i) >= 0) n++;
    return n;
  }
  function totalDone() {
    var n = 0;
    for (var d = 1; d <= 28; d++) n += dayDoneCount(d);
    return n;
  }

  /* ---------- 코디 체크 ---------- */
  function glowKey(g, p) { return g + ":" + p; }
  function glowChecksArr() {
    var k = glowKey(state.gender, state.place);
    if (!Array.isArray(state.glowChecks[k])) state.glowChecks[k] = [];
    return state.glowChecks[k];
  }
  function glowList() {
    var out = [];
    var base = D.glowBase[state.gender];
    var pl = D.glowPlace[state.place][state.gender];
    base.forEach(function (it, i) { out.push({ id: "b" + i, cat: it.cat, label: it.label, tip: it.tip }); });
    pl.forEach(function (it, i) { out.push({ id: "p" + i, cat: it.cat, label: it.label, tip: it.tip }); });
    return out;
  }
  function glowDoneCount() {
    var arr = glowChecksArr();
    var n = 0;
    glowList().forEach(function (it) { if (arr.indexOf(it.id) >= 0) n++; });
    return n;
  }

  /* ---------- 토스트 ---------- */
  var toastTimer = null;
  function toast(msg) {
    var el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("is-on"); }, 2400);
  }

  /* ---------- 복사 (클립보드 차단 시 선택 복사 시트) ---------- */
  function copyFallbackSheet(text) {
    var old = $("#copySheet");
    if (old) old.parentNode.removeChild(old);
    var sheet = document.createElement("div");
    sheet.id = "copySheet";
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-label", "직접 복사");
    sheet.style.cssText = "position:fixed;inset:0;z-index:60;background:rgba(28,26,25,.55);display:flex;align-items:flex-end;justify-content:center;padding:16px;";
    var box = document.createElement("div");
    box.style.cssText = "width:100%;max-width:560px;background:#FFFDF8;border:1px solid #DDD2BF;border-radius:16px;padding:18px;";
    var p = document.createElement("p");
    p.textContent = "클립보드가 막혀 있어요. 아래 글을 길게 눌러 직접 복사해 주세요.";
    p.style.cssText = "font-size:13.5px;color:#463F3A;margin-bottom:10px;";
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "width:100%;height:150px;border:1px solid #DDD2BF;border-radius:10px;padding:12px;font:inherit;font-size:14px;background:#fff;color:#1C1A19;resize:none;";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-primary";
    btn.textContent = "닫기";
    btn.style.cssText = "margin-top:12px;width:100%;";
    btn.addEventListener("click", function () { sheet.parentNode.removeChild(sheet); });
    sheet.addEventListener("click", function (e) { if (e.target === sheet) sheet.parentNode.removeChild(sheet); });
    box.appendChild(p); box.appendChild(ta); box.appendChild(btn);
    sheet.appendChild(box);
    document.body.appendChild(sheet);
    ta.focus(); ta.select();
  }
  function copyText(text, cb) {
    function fallback() {
      var ok = false;
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.cssText = "position:fixed;top:-1000px;left:0;opacity:0;";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        try { ta.setSelectionRange(0, text.length); } catch (e) { /* 무시 */ }
        try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
        document.body.removeChild(ta);
      } catch (e) { ok = false; }
      cb && cb(ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { cb && cb(true); }, function () { fallback(); });
    } else {
      fallback();
    }
  }

  /* ---------- 오늘 화면 ---------- */
  function renderToday() {
    var now = new Date();
    var iss = "ISSUE " + pad2(now.getMonth() + 1) + " · " + ymd(now) + " " + WEEKDAY[now.getDay()];
    $("#coverIssue").textContent = iss;
    $("#issueChip").textContent = pad2(now.getMonth() + 1) + "." + pad2(now.getDate());

    var q = ALL_Q[dayIndex()];
    $("#tqTag").textContent = q.sitLabel + " · Q" + pad2(q.no);
    $("#tqText").textContent = q.text;
    $("#tqTip").textContent = q.tip;

    var d = currentDay();
    var tasks = D.routineDays[d - 1].tasks;
    $("#scDate").textContent = pad2(now.getMonth() + 1) + "." + pad2(now.getDate());
    $("#scQuestion").textContent = q.text;
    $("#scDay").textContent = d + "일차";
    var ul = $("#scTasks");
    ul.innerHTML = "";
    tasks.forEach(function (t) {
      var li = document.createElement("li");
      li.textContent = t.text;
      ul.appendChild(li);
    });

    renderTodayStats();
  }
  function renderTodayStats() {
    var d = currentDay();
    $("#statDay").textContent = isStarted() ? d + "일차" : "1일차";
    $("#statRoutine").textContent = dayDoneCount(d) + "/3";
    $("#statGlow").textContent = glowDoneCount() + "/10";
  }

  /* ---------- 공유 카드 텍스트 / 캔버스 ---------- */
  function buildCardText() {
    var now = new Date();
    var q = ALL_Q[dayIndex()];
    var d = currentDay();
    var tasks = D.routineDays[d - 1].tasks;
    var lines = [];
    lines.push("[연애·꾸미기 1분 치트키 · " + pad2(now.getMonth() + 1) + "." + pad2(now.getDate()) + "]");
    lines.push("");
    lines.push("오늘의 대화");
    lines.push(q.text);
    lines.push("");
    lines.push("오늘의 28일 루틴 (" + d + "일차)");
    tasks.forEach(function (t) { lines.push("□ " + t.text); });
    lines.push("");
    lines.push("1분이면 충분한 호감 준비 — 무료 · 광고 없음");
    return lines.join("\n");
  }

  function loadCardFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var reqs = [
      document.fonts.load('700 64px "LGG Serif"', "가나다"),
      document.fonts.load('900 64px "LGG Serif"', "가나다"),
      document.fonts.load('400 30px "LGG Sans"', "가나다"),
      document.fonts.load('500 30px "LGG Sans"', "가나다"),
      document.fonts.load('600 30px "LGG Sans"', "가나다"),
      document.fonts.load('700 30px "LGG Sans"', "가나다")
    ];
    return Promise.all(reqs).catch(function () { /* 폰트 없으면 대체 폰트 */ });
  }

  function wrapLines(ctx, text, maxWidth) {
    var lines = [];
    var line = "";
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      var test = line + ch;
      if (line.length && ctx.measureText(test).width > maxWidth) {
        lines.push(line.replace(/\s+$/, ""));
        line = ch === " " ? "" : ch;
      } else {
        line = test;
      }
    }
    if (line.replace(/\s+$/, "").length) lines.push(line.replace(/\s+$/, ""));
    return lines;
  }

  function drawCheckBox(ctx, x, y, size) {
    ctx.save();
    ctx.strokeStyle = "#A64B5E";
    ctx.lineWidth = 3;
    var r = 6;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + size - r, y);
    ctx.quadraticCurveTo(x + size, y, x + size, y + r);
    ctx.lineTo(x + size, y + size - r);
    ctx.quadraticCurveTo(x + size, y + size, x + size - r, y + size);
    ctx.lineTo(x + r, y + size);
    ctx.quadraticCurveTo(x, y + size, x, y + size - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  function buildCardCanvas() {
    return loadCardFonts().then(function () {
      var W = 1080, H = 1350;
      var c = document.createElement("canvas");
      c.width = W; c.height = H;
      var x = c.getContext("2d");
      var now = new Date();
      var q = ALL_Q[dayIndex()];
      var d = currentDay();
      var tasks = D.routineDays[d - 1].tasks;
      var L = 104, R = W - 104;

      x.fillStyle = "#F6F1E7";
      x.fillRect(0, 0, W, H);
      x.strokeStyle = "#DDD2BF";
      x.lineWidth = 2;
      x.strokeRect(40, 40, W - 80, H - 80);
      x.fillStyle = "#7A1F33";
      x.fillRect(40, 40, 12, H - 80);

      x.textBaseline = "alphabetic";
      x.textAlign = "left";
      x.fillStyle = "#7A1F33";
      x.font = '600 25px "LGG Sans", sans-serif';
      x.fillText("T H E   1 - M I N U T E   E D I T", L, 128);

      x.textAlign = "right";
      x.fillStyle = "#1C1A19";
      x.font = '700 62px "LGG Serif", serif';
      x.fillText(pad2(now.getMonth() + 1) + "." + pad2(now.getDate()), R, 132);
      x.textAlign = "left";

      x.fillStyle = "#1C1A19";
      x.fillRect(L, 162, R - L, 2);

      /* 오늘의 대화 */
      x.fillStyle = "#857A70";
      x.font = '600 25px "LGG Sans", sans-serif';
      x.fillText("오늘의 대화", L, 226);

      var qSize = 68;
      var qLines;
      while (qSize >= 42) {
        x.font = '700 ' + qSize + 'px "LGG Serif", serif';
        qLines = wrapLines(x, q.text, R - L);
        if (qLines.length <= 3) break;
        qSize -= 4;
      }
      x.fillStyle = "#1C1A19";
      var qLineH = Math.round(qSize * 1.4);
      var y = 226 + 26 + qSize;
      qLines.forEach(function (ln) {
        x.fillText(ln, L, y);
        y += qLineH;
      });
      var qEnd = y - qLineH + 20;

      /* 로즈 룰 */
      x.fillStyle = "#7A1F33";
      x.fillRect(L, qEnd, 76, 6);

      /* 오늘의 28일 루틴 */
      var labelY = qEnd + 70;
      x.fillStyle = "#857A70";
      x.font = '600 25px "LGG Sans", sans-serif';
      x.fillText("오늘의 28일 루틴 · " + d + "일차", L, labelY);

      var ty = labelY + 34;
      x.font = '500 36px "LGG Sans", sans-serif';
      tasks.forEach(function (t) {
        var tLines = wrapLines(x, t.text, R - L - 58);
        drawCheckBox(x, L, ty + 3, 32);
        x.fillStyle = "#1C1A19";
        x.fillText(tLines[0], L + 54, ty + 31);
        var extra = tLines.slice(1);
        var yy = ty + 31;
        extra.forEach(function (ln) {
          yy += 50;
          x.fillText(ln, L + 54, yy);
        });
        ty = yy + 76;
      });

      /* 한 줄 팁 (공간이 남을 때만) */
      x.font = '400 28px "LGG Sans", sans-serif';
      var tipLines = wrapLines(x, q.tip, R - L - 120);
      if (tipLines.length > 2) tipLines = tipLines.slice(0, 2);
      var tipY = ty + 14;
      if (tipY + (tipLines.length - 1) * 40 + 16 < H - 240) {
        x.fillStyle = "#7A1F33";
        x.font = '600 22px "LGG Sans", sans-serif';
        x.fillText("TIP", L, tipY + 26);
        x.fillStyle = "#857A70";
        x.font = '400 28px "LGG Sans", sans-serif';
        tipLines.forEach(function (ln, i) {
          x.fillText(ln, L + 72, tipY + 26 + i * 40);
        });
      }

      /* 하단 */
      x.fillStyle = "#DDD2BF";
      x.fillRect(L, H - 208, R - L, 2);
      x.fillStyle = "#1C1A19";
      x.font = '600 28px "LGG Sans", sans-serif';
      x.fillText("연애·꾸미기 1분 치트키", L, H - 150);
      x.textAlign = "right";
      x.fillStyle = "#857A70";
      x.font = '500 24px "LGG Sans", sans-serif';
      x.fillText("무료 · 광고 없음", R, H - 150);
      x.textAlign = "left";
      x.fillStyle = "#857A70";
      x.font = '400 22px "LGG Sans", sans-serif';
      x.fillText("1분이면 충분한 호감 준비 · 기록은 이 기기에만", L, H - 104);
      x.textAlign = "right";
      x.fillStyle = "#7A1F33";
      x.font = '700 24px "LGG Serif", serif';
      x.fillText("LOVE & GLOW", R, H - 104);
      x.textAlign = "left";

      return c;
    });
  }

  function cardFileName() {
    var now = new Date();
    return "love-glow-card-" + ymd(now).replace(/-/g, "") + ".png";
  }

  function downloadCard() {
    buildCardCanvas().then(function (canvas) {
      canvas.toBlob(function (blob) {
        if (!blob) { toast("카드 이미지를 만들지 못했어요."); return; }
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = cardFileName();
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
        toast("오늘의 호감 준비 카드를 PNG로 저장했어요.");
      }, "image/png");
    });
  }

  function shareCard() {
    var text = buildCardText();
    buildCardCanvas().then(function (canvas) {
      canvas.toBlob(function (blob) {
        var file = null;
        try {
          if (blob) file = new File([blob], cardFileName(), { type: "image/png" });
        } catch (e) { file = null; }

        function afterShareFail() {
          copyText(text, function (ok) {
            if (ok) toast("카드 텍스트를 복사했어요. 붙여넣어 공유해 보세요.");
            else { toast("복사가 막혀 있어요. 직접 복사 창을 열었어요."); copyFallbackSheet(text); }
          });
        }

        if (navigator.share) {
          var payload = { title: "오늘의 호감 준비 카드", text: text };
          var canFiles = file && navigator.canShare && navigator.canShare({ files: [file] });
          if (canFiles) payload.files = [file];
          try {
            navigator.share(payload).then(function () {
              toast("공유 창을 열었어요.");
            }, function (err) {
              if (err && err.name === "AbortError") return;
              afterShareFail();
            });
          } catch (e) {
            afterShareFail();
          }
        } else {
          afterShareFail();
        }
      }, "image/png");
    });
  }

  /* ---------- 대화 화면 ---------- */
  var sitCurrent = D.situations[0].id;
  function renderSitTabs() {
    var wrapEl = $("#sitTabs");
    wrapEl.innerHTML = "";
    D.situations.forEach(function (s) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.dataset.sit = s.id;
      b.dataset.testid = "sit-" + s.id;
      b.setAttribute("aria-selected", String(s.id === sitCurrent));
      b.textContent = s.label;
      wrapEl.appendChild(b);
    });
  }
  function renderTalk() {
    renderSitTabs();
    var s = D.situations.filter(function (x) { return x.id === sitCurrent; })[0] || D.situations[0];
    $("#sitDesc").textContent = s.kicker + " · " + s.desc;

    var ol = $("#qList");
    ol.innerHTML = "";
    s.items.forEach(function (it) {
      var q = ALL_Q.filter(function (x) { return x.id === it.id; })[0];
      var li = document.createElement("li");
      li.className = "q-item";
      li.dataset.q = q.id;
      li.innerHTML =
        '<span class="q-no" aria-hidden="true">' + pad2(q.no) + "</span>" +
        '<p class="q-text">' + esc(it.text) + "</p>" +
        '<p class="q-tip">' + esc(it.tip) + "</p>" +
        '<div class="q-act"><button class="btn-copy" type="button" data-copy="' + q.id + '" data-testid="copy-' + q.id + '" aria-label="Q' + q.no + ' 질문과 팁 복사">질문 복사</button></div>';
      ol.appendChild(li);
    });

    renderMistakes();
  }
  function renderMistakes() {
    var ml = $("#mistakeList");
    ml.innerHTML = "";
    D.mistakes.forEach(function (m, i) {
      var on = state.mistakes.indexOf(m.id) >= 0;
      var el = document.createElement("label");
      el.className = "mistake-item" + (on ? " is-on" : "");
      el.dataset.mistakeItem = m.id;
      el.innerHTML =
        '<input type="checkbox" data-mistake="' + m.id + '" data-testid="mistake-' + i + '"' + (on ? " checked" : "") + ">" +
        '<span class="box" aria-hidden="true"></span>' +
        '<span class="body"><span class="mistake-text">' + esc(m.text) + "</span>" +
        '<span class="mistake-fix">' + esc(m.fix) + "</span></span>";
      ml.appendChild(el);
    });
    updateMistakeMeta();
  }
  function updateMistakeMeta() {
    var n = 0;
    D.mistakes.forEach(function (m) { if (state.mistakes.indexOf(m.id) >= 0) n++; });
    $("#mistakeMeta").textContent = n + "/" + D.mistakes.length + " 확인";
  }

  /* ---------- 코디 화면 ---------- */
  function renderGenderTabs() {
    var el = $("#genderTabs");
    el.innerHTML = "";
    ["male", "female"].forEach(function (g) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "tab");
      b.dataset.gender = g;
      b.dataset.testid = "gender-" + g;
      b.setAttribute("aria-selected", String(state.gender === g));
      b.textContent = D.genderLabel[g];
      el.appendChild(b);
    });
  }
  function renderPlaceChips() {
    var el = $("#placeChips");
    el.innerHTML = "";
    D.placeOrder.forEach(function (p) {
      var pl = D.glowPlace[p];
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.setAttribute("role", "tab");
      b.dataset.place = p;
      b.dataset.testid = "place-" + p;
      b.setAttribute("aria-selected", String(state.place === p));
      b.innerHTML = '<span class="chip-k">' + esc(pl.kicker) + "</span><span>" + esc(pl.label) + "</span>";
      el.appendChild(b);
    });
  }
  function renderGlow() {
    renderGenderTabs();
    renderPlaceChips();
    var pl = D.glowPlace[state.place];
    $("#glowKicker").textContent = (state.gender === "male" ? "MALE" : "FEMALE") + " · " + pl.kicker;
    $("#glowTitle").textContent = D.genderLabel[state.gender] + " · " + pl.label + " 점검";
    $("#glowDesc").textContent = pl.desc;

    var list = glowList();
    var checks = glowChecksArr();
    var box = $("#glowList");
    box.innerHTML = "";
    list.forEach(function (it, i) {
      var on = checks.indexOf(it.id) >= 0;
      var el = document.createElement("label");
      el.className = "check-item" + (on ? " is-on" : "");
      el.innerHTML =
        '<input type="checkbox" data-glow="' + it.id + '" data-testid="glow-item-' + i + '"' + (on ? " checked" : "") + ">" +
        '<span class="box" aria-hidden="true"></span>' +
        '<span class="body"><span class="check-top"><span class="cat-tag">' + esc(it.cat) + '</span><span class="check-label">' + esc(it.label) + "</span></span>" +
        '<span class="check-tip">' + esc(it.tip) + "</span></span>";
      box.appendChild(el);
    });

    var done = 0;
    list.forEach(function (it) { if (checks.indexOf(it.id) >= 0) done++; });
    $("#glowScore").textContent = done + "/" + list.length;
    $("#glowMeter").style.width = Math.round((done / list.length) * 100) + "%";
    renderTodayStats();
  }

  /* ---------- 28일 화면 ---------- */
  var selectedDay = null;
  function renderRoutine() {
    var started = isStarted();
    var cur = currentDay();
    if (selectedDay == null || selectedDay < 1 || selectedDay > 28) selectedDay = cur;

    var banner = $("#startBanner");
    if (started) {
      banner.classList.add("is-started");
      var sd = parseYmd(state.routineStart);
      $("#startTitle").textContent = cur + "일차 진행 중이에요.";
      var left = 28 - cur;
      $("#startSub").textContent = "시작일 " + sd.getFullYear() + "." + pad2(sd.getMonth() + 1) + "." + pad2(sd.getDate()) +
        " (" + WEEKDAY[sd.getDay()] + ") · " + (left > 0 ? left + "일 남았어요." : "28일을 채웠어요. 수고했어요.");
    } else {
      banner.classList.remove("is-started");
      $("#startTitle").textContent = "오늘부터 1일차를 시작해 볼까요?";
      $("#startSub").textContent = "시작일이 기록되고, 미룬 날만큼 일차가 자연스럽게 이어져요.";
    }

    $("#routineNow").textContent = cur;
    $("#gridMeta").textContent = "오늘 " + cur + "일차";

    var total = totalDone();
    var pct = Math.round((total / 84) * 100);
    $("#routineOverallPct").textContent = pct + "%";
    $("#routineOverallMeter").style.width = pct + "%";
    $("#routineOverallSub").textContent = total + " / 84개 완료";

    /* 달력 */
    var grid = $("#dayGrid");
    grid.innerHTML = "";
    D.routineDays.forEach(function (d) {
      var done = dayDoneCount(d.day);
      var b = document.createElement("button");
      b.type = "button";
      b.className = "day-cell" +
        (done >= 3 ? " is-done" : "") +
        (d.day === cur ? " is-today" : "") +
        (d.day === selectedDay ? " is-sel" : "") +
        (started && d.day > cur ? " is-future" : "");
      b.dataset.day = d.day;
      b.dataset.testid = "routine-day-" + d.day;
      b.setAttribute("aria-label", d.day + "일차, 3개 중 " + done + "개 완료");
      b.setAttribute("aria-pressed", String(d.day === selectedDay));
      var dots = "";
      for (var i = 0; i < 3; i++) dots += '<span class="dot' + (isTaskDone(d.day, i) ? " on" : "") + '"></span>';
      b.innerHTML = '<span class="dn">' + d.day + '</span><span class="dots" aria-hidden="true">' + dots + "</span>";
      grid.appendChild(b);
    });

    /* 선택한 날 */
    var day = D.routineDays[selectedDay - 1];
    var week = D.weeks[day.week - 1];
    $("#dayKicker").textContent = week.kicker;
    $("#dayTitle").textContent = "Day " + day.day + " · " + week.title;
    $("#todayBadge").hidden = selectedDay !== cur;
    $("#h-today-tasks").textContent = selectedDay === cur ? "오늘의 루틴" : "선택한 날의 루틴";
    $("#backToToday").hidden = selectedDay === cur;

    var taskBox = $("#dayTasks");
    taskBox.innerHTML = "";
    day.tasks.forEach(function (t, i) {
      var on = isTaskDone(day.day, i);
      var el = document.createElement("label");
      el.className = "check-item" + (on ? " is-on" : "");
      el.innerHTML =
        '<input type="checkbox" data-task="' + i + '" data-testid="day-task-' + i + '"' + (on ? " checked" : "") + ">" +
        '<span class="box" aria-hidden="true"></span>' +
        '<span class="body"><span class="check-top"><span class="cat-tag">' + esc(t.cat) + '</span><span class="check-label">' + esc(t.text) + "</span></span></span>";
      taskBox.appendChild(el);
    });

    /* 주별 진행 */
    var wl = $("#weekList");
    wl.innerHTML = "";
    D.weeks.forEach(function (w) {
      var done = 0;
      for (var dd = (w.no - 1) * 7 + 1; dd <= w.no * 7; dd++) done += dayDoneCount(dd);
      var wp = Math.round((done / 21) * 100);
      var li = document.createElement("li");
      li.className = "week-item";
      li.innerHTML =
        '<div class="week-top"><span class="week-name"><small>WEEK ' + w.no + "</small>" + esc(w.title) + "</span>" +
        '<span class="week-count">' + done + " / 21</span></div>" +
        '<p class="week-desc">' + esc(w.desc) + "</p>" +
        '<div class="meter" aria-hidden="true"><span style="width:' + wp + '%"></span></div>';
      wl.appendChild(li);
    });

    renderTodayStats();
  }

  /* ---------- 화면 전환 ---------- */
  var VIEWS = ["today", "talk", "glow", "routine"];
  function showView(name) {
    if (VIEWS.indexOf(name) < 0) name = "today";
    VIEWS.forEach(function (v) {
      var sec = document.getElementById("view-" + v);
      if (sec) sec.hidden = v !== name;
      var btn = $('.nav-btn[data-nav="' + v + '"]');
      if (btn) {
        btn.classList.toggle("is-active", v === name);
        btn.setAttribute("aria-selected", v === name ? "true" : "false");
      }
    });
    if (name === "routine") {
      selectedDay = currentDay();
      renderRoutine();
    }
    window.scrollTo(0, 0);
  }

  /* ---------- 이벤트 ---------- */
  function bindEvents() {
    $$(".nav-btn").forEach(function (btn) {
      btn.addEventListener("click", function () { showView(btn.dataset.nav); });
    });

    /* 오늘 */
    $("#tqCopy").addEventListener("click", function () {
      var q = ALL_Q[dayIndex()];
      var text = q.text + "\n→ " + q.tip;
      copyText(text, function (ok) {
        if (ok) toast("오늘의 질문을 복사했어요.");
        else { toast("복사가 막혀 있어요. 직접 복사 창을 열었어요."); copyFallbackSheet(text); }
      });
    });
    $("#tqMore").addEventListener("click", function () {
      sitCurrent = ALL_Q[dayIndex()].sit;
      renderTalk();
      showView("talk");
    });
    $("#cardDownload").addEventListener("click", downloadCard);
    $("#cardShare").addEventListener("click", shareCard);
    $("#cardCopyText").addEventListener("click", function () {
      var text = buildCardText();
      copyText(text, function (ok) {
        if (ok) toast("오늘의 카드 텍스트를 복사했어요.");
        else { toast("복사가 막혀 있어요. 직접 복사 창을 열었어요."); copyFallbackSheet(text); }
      });
    });

    /* 대화 */
    $("#sitTabs").addEventListener("click", function (e) {
      var b = e.target.closest("[data-sit]");
      if (!b) return;
      sitCurrent = b.dataset.sit;
      renderTalk();
    });
    $("#qList").addEventListener("click", function (e) {
      var b = e.target.closest("[data-copy]");
      if (!b) return;
      var q = ALL_Q.filter(function (x) { return x.id === b.dataset.copy; })[0];
      if (!q) return;
      var text = q.text + "\n→ " + q.tip;
      copyText(text, function (ok) {
        if (ok) {
          toast("질문을 복사했어요.");
          b.classList.add("is-done");
          b.textContent = "복사됨 ✓";
          clearTimeout(b._t);
          b._t = setTimeout(function () { b.classList.remove("is-done"); b.textContent = "질문 복사"; }, 1600);
        } else {
          toast("복사가 막혀 있어요. 직접 복사 창을 열었어요.");
          copyFallbackSheet(text);
        }
      });
    });
    $("#mistakeList").addEventListener("change", function (e) {
      var inp = e.target;
      if (!inp || !inp.dataset.mistake) return;
      var id = inp.dataset.mistake;
      var idx = state.mistakes.indexOf(id);
      if (inp.checked && idx < 0) state.mistakes.push(id);
      if (!inp.checked && idx >= 0) state.mistakes.splice(idx, 1);
      var row = inp.closest(".mistake-item");
      if (row) row.classList.toggle("is-on", inp.checked);
      updateMistakeMeta();
      persist();
    });

    /* 코디 */
    $("#genderTabs").addEventListener("click", function (e) {
      var b = e.target.closest("[data-gender]");
      if (!b) return;
      state.gender = b.dataset.gender;
      persist();
      renderGlow();
    });
    $("#placeChips").addEventListener("click", function (e) {
      var b = e.target.closest("[data-place]");
      if (!b) return;
      state.place = b.dataset.place;
      persist();
      renderGlow();
    });
    $("#glowList").addEventListener("change", function (e) {
      var inp = e.target;
      if (!inp || !inp.dataset.glow) return;
      var arr = glowChecksArr();
      var id = inp.dataset.glow;
      var idx = arr.indexOf(id);
      if (inp.checked && idx < 0) arr.push(id);
      if (!inp.checked && idx >= 0) arr.splice(idx, 1);
      var row = inp.closest(".check-item");
      if (row) row.classList.toggle("is-on", inp.checked);
      var list = glowList();
      var done = 0;
      list.forEach(function (it) { if (arr.indexOf(it.id) >= 0) done++; });
      $("#glowScore").textContent = done + "/" + list.length;
      $("#glowMeter").style.width = Math.round((done / list.length) * 100) + "%";
      persist();
      renderTodayStats();
    });
    $("#glowReset").addEventListener("click", function () {
      state.glowChecks[glowKey(state.gender, state.place)] = [];
      persist();
      renderGlow();
      toast("이 조합의 점검을 초기화했어요.");
    });

    /* 28일 */
    $("#routineStart").addEventListener("click", function () {
      state.routineStart = ymd(new Date());
      selectedDay = currentDay();
      persist();
      renderRoutine();
      toast("오늘부터 28일 루틴을 시작해요.");
    });
    $("#dayGrid").addEventListener("click", function (e) {
      var b = e.target.closest("[data-day]");
      if (!b) return;
      selectedDay = parseInt(b.dataset.day, 10);
      renderRoutine();
      var head = $("#h-today-tasks");
      if (head && head.scrollIntoView) head.scrollIntoView({ block: "start", behavior: "smooth" });
    });
    $("#backToToday").addEventListener("click", function () {
      selectedDay = currentDay();
      renderRoutine();
    });
    $("#dayTasks").addEventListener("change", function (e) {
      var inp = e.target;
      if (!inp || !inp.dataset.task) return;
      var idx = parseInt(inp.dataset.task, 10);
      var key = String(selectedDay);
      var arr = dayChecks(selectedDay).slice();
      var at = arr.indexOf(idx);
      if (inp.checked && at < 0) arr.push(idx);
      if (!inp.checked && at >= 0) arr.splice(at, 1);
      arr.sort(function (a, b) { return a - b; });
      state.routineChecks[key] = arr;
      persist();
      var focusSel = '[data-testid="day-task-' + idx + '"]';
      renderRoutine();
      var again = $(focusSel);
      if (again && again.focus) { try { again.focus({ preventScroll: true }); } catch (err) { again.focus(); } }
      if (arr.length === 3) toast(selectedDay + "일차 루틴 3가지를 모두 했어요.");
    });
  }

  /* ---------- 초기화 ---------- */
  function init() {
    renderToday();
    renderTalk();
    renderGlow();
    renderRoutine();
    bindEvents();
    showView("today");
    document.documentElement.dataset.ready = "1";

    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("./sw.js").catch(function () { /* 오프라인 캐시는 선택 사항 */ });
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
