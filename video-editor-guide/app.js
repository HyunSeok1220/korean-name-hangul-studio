/*!
 * app.js — 무료 동영상 편집 프로그램 비교 · 10초 맞춤 추천기
 * 기능: 실시간 필터/검색 · 10초 맞춤 추천 진단기(링크 공유) · 최대 3종 비교표 ·
 *       5단계 가이드 체크(진행률 저장) · 상세 시트 · 복사/공유 · 다크 모드
 * 원칙: 외부 요청 0 · 광고/제휴 파라미터 0 · 저장은 이 기기 localStorage만.
 */
(function () {
  "use strict";

  /* ════════════════════════════════════════════════════════════════════
     [면책 확정 후에만 켜는 수익화 슬롯 — 지금은 꺼 둠: enabled = false]

     현석님의 개인파산·면책 확정(사건 2025하단(하면)1306) 전에는
     광고 코드·제휴 파라미터(?ref=, ?aff=, utm 등)·유료 결제 유도·후원 버튼을
     절대 넣지 않습니다. 이 객체는 면책 확정 후 대표님 확인을 받은 뒤에만
     값을 채워 enabled: true로 바꾸는 '자리'일 뿐, 지금은 아무 효과가 없습니다.

     켜는 순간 동작(미리 구현해 둔 자리):
       - 공식 사이트 링크(official) 대신 affiliate[id] 주소가 있으면 그 주소로 바뀜
       - rel 에 "sponsored nofollow" 가 붙고, 화면에 "제휴 링크" 표시가 붙음
       - 광고/스폰서 슬롯 배열은 별도 스크립트 주입 자리로만 비워 둠
     ════════════════════════════════════════════════════════════════════ */
  var MONETIZATION_CONFIG = {
    enabled: false,          // ← 면책 확정 + 대표님 확인 후에만 true
    adsenseClient: "",       // 예: "ca-pub-..." (지금은 비움)
    affiliate: {             // id → 제휴 랜딩 주소 (지금은 전부 빈 문자열)
      capcut: "", vrew: "", clipchamp: "", davinci: "", shotcut: "", vlogger: "",
      imovie: "", lightworks: "", videoproc: "", openshot: "", kdenlive: "", vsdc: "",
      powerdirector: "", blender: "", movavi: "", olive: ""
    },
    sponsoredSlots: []       // B2B 숏폼·썸네일 대행 리드 자리 (지금은 비움)
  };

  var D = window.VEG_DATA;
  if (!D) return;
  var PROGRAMS = D.PROGRAMS;
  var PLATFORMS = D.PLATFORMS;
  var OS_LABEL = { win: "Windows", mac: "macOS", linux: "Linux", ios: "iOS·iPadOS", android: "Android", web: "웹 브라우저" };
  var USE_LABEL = { shorts: "쇼츠·릴스", vlog: "브이로그·일상", caption: "AI 자막·강의", pro: "4K·전문 색보정" };
  var SPEC_LABEL = { low: "가벼운 노트북", mid: "일반 PC", high: "고성능 PC" };

  var STORAGE = {
    compare: "veg.v1.compare",
    quiz: "veg.v1.quiz",
    steps: "veg.v1.steps",
    theme: "veg.theme"
  };
  var BASE_URL = location.origin + location.pathname;
  var APP_TITLE = "무료 동영상 편집 프로그램 비교 · 10초 맞춤 추천기";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function byId(id) {
    for (var i = 0; i < PROGRAMS.length; i++) if (PROGRAMS[i].id === id) return PROGRAMS[i];
    return null;
  }
  function rankOf(id) {
    for (var i = 0; i < PROGRAMS.length; i++) if (PROGRAMS[i].id === id) return i + 1;
    return 0;
  }
  function pad2(n) { return String(n).padStart(2, "0"); }

  /* 수익화 슬롯: 지금은 항상 순수 공식 URL을 반환 */
  function officialHref(p) {
    if (MONETIZATION_CONFIG.enabled && MONETIZATION_CONFIG.affiliate[p.id]) {
      return MONETIZATION_CONFIG.affiliate[p.id];
    }
    return p.official || "";
  }
  function officialRel() {
    return MONETIZATION_CONFIG.enabled ? "sponsored nofollow noopener noreferrer" : "noopener noreferrer";
  }
  function officialLinkHTML(p, small) {
    var href = officialHref(p);
    if (!href) return "";
    var isAff = MONETIZATION_CONFIG.enabled && !!MONETIZATION_CONFIG.affiliate[p.id];
    return '<a class="btn btn-small btn-ghost" href="' + esc(href) + '" target="_blank" rel="' + officialRel() + '">공식 사이트' +
      (isAff ? " (제휴)" : "") + ' <span aria-hidden="true">↗</span></a>';
  }

  /* ---------- 상태 ---------- */
  function loadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function saveJSON(key, v) {
    try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {}
  }

  var savedCompare = loadJSON(STORAGE.compare, null);
  if (!Array.isArray(savedCompare)) savedCompare = ["capcut", "vrew", "clipchamp"];
  savedCompare = savedCompare.filter(function (id, i, arr) { return byId(id) && arr.indexOf(id) === i; }).slice(0, 3);

  var savedSteps = loadJSON(STORAGE.steps, []);
  if (!Array.isArray(savedSteps)) savedSteps = [];

  var savedQuiz = loadJSON(STORAGE.quiz, null);
  if (!savedQuiz || typeof savedQuiz !== "object") savedQuiz = { os: "", use: "", spec: "" };

  var state = {
    filter: "all",
    os: "all",
    q: "",
    compare: savedCompare,
    quiz: savedQuiz,
    steps: savedSteps.filter(function (n) { return n >= 1 && n <= 5; }),
    sheetOpen: false,
    lastFocus: null
  };

  var els = {
    grid: $("#cardGrid"),
    empty: $("#emptyState"),
    count: $("#listCount"),
    search: $("#searchInput"),
    quizResult: $("#quizResult"),
    quizBar: $("#quizBar"),
    quizProgress: $("#quizProgress"),
    comparePicker: $("#comparePicker"),
    compareTable: $("#compareTable"),
    compareCount: $("#compareCount"),
    compareScroll: $("#compareScroll"),
    guideBar: $("#guideBar"),
    guideStatus: $("#guideStatus"),
    toast: $("#toast"),
    sheetRoot: $("#sheetRoot"),
    themeToggle: $("#themeToggle")
  };

  /* ---------- 토스트 ---------- */
  var toastTimer = null;
  function showToast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.classList.remove("is-show"); }, 2400);
  }

  /* ---------- 복사·공유 ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", "");
      ta.style.position = "fixed"; ta.style.left = "-9999px"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  function shareOrCopy(title, text, url) {
    if (navigator.share) {
      return navigator.share({ title: title, text: text, url: url }).then(function () {
        return "shared";
      }, function (err) {
        if (err && err.name === "AbortError") return "cancel";
        return copyText(text + "\n" + url).then(function (ok) {
          showToast(ok ? "링크를 복사했어요 — 붙여넣어 공유하세요." : "공유를 열 수 없어요. 주소창의 링크를 복사해 주세요.");
          return ok ? "copied" : "fail";
        });
      });
    }
    return copyText(text + "\n" + url).then(function (ok) {
      showToast(ok ? "링크를 복사했어요 — 붙여넣어 공유하세요." : "복사에 실패했어요. 주소창의 링크를 복사해 주세요.");
      return ok ? "copied" : "fail";
    });
  }

  /* ---------- 필터/검색 ---------- */
  function matchesFilter(p) {
    var f = state.filter;
    if (f === "all") return true;
    if (f === "nowm") return p.wm === "none";
    if (f === "oss") return p.freeType === "opensource";
    if (f === "kocap") return p.koCaption === "yes" || p.koCaption === "paid";
    if (f === "lowspec") return p.spec === 1 && p.status === "active";
    if (f === "4k") return p.fourK === "yes" || p.fourK === "paid";
    return true;
  }
  function haystack(p) {
    return [
      p.name, p.ko, p.maker, p.kind, p.badge, p.bestFor, p.beginner, p.collab, p.pro,
      p.freeLabel, p.wmLabel, p.fourKLabel, p.koCaptionLabel, p.ai, p.specLabel,
      (p.pros || []).join(" "), (p.cons || []).join(" "),
      p.os.map(function (k) { return PLATFORMS[k]; }).join(" ")
    ].join(" ").toLowerCase();
  }
  function matchesQuery(p) {
    var q = state.q.trim().toLowerCase();
    if (!q) return true;
    var parts = q.split(/\s+/);
    var hay = haystack(p);
    return parts.every(function (w) { return hay.indexOf(w) >= 0; });
  }
  function filteredPrograms() {
    return PROGRAMS.filter(function (p) {
      return matchesFilter(p) && (state.os === "all" || p.os.indexOf(state.os) >= 0) && matchesQuery(p);
    });
  }

  /* ---------- 카드 렌더 ---------- */
  function osBadges(p) {
    return p.os.map(function (k) {
      return '<span class="badge os os-' + k + '">' + esc(PLATFORMS[k]) + "</span>";
    }).join("");
  }
  function wmFact(p) {
    var map = {
      none: ["없음", "ok"],
      partial: ["조건부", "paid"],
      yes: ["있음", "warn"],
      na: ["—", "no"]
    };
    var m = map[p.wm] || map.na;
    return { text: m[0], cls: m[1] };
  }
  function fourKFact(p) {
    var map = {
      yes: ["무료 OK", "ok"],
      paid: ["유료", "paid"],
      no: ["불가", "no"],
      na: ["—", "no"]
    };
    var m = map[p.fourK] || map.na;
    return { text: m[0], cls: m[1] };
  }
  function koCapFact(p) {
    var map = {
      yes: ["무료", "ok"],
      paid: ["유료 기능", "paid"],
      partial: ["확인 필요", "no"],
      no: ["없음", "no"],
      na: ["—", "no"]
    };
    var m = map[p.koCaption] || map.na;
    return { text: m[0], cls: m[1] };
  }
  function specFact(p) {
    var map = { 1: ["저사양 OK", "ok"], 2: ["일반 PC", ""], 3: ["고사양 권장", "paid"] };
    return map[p.spec] || map[2];
  }
  function cardHTML(p) {
    var n = rankOf(p.id);
    var compared = state.compare.indexOf(p.id) >= 0;
    var wm = wmFact(p), fk = fourKFact(p), kc = koCapFact(p), sp = specFact(p);
    var badges = osBadges(p);
    if (p.badge) {
      badges = '<span class="badge ' + (p.status === "beta" ? "beta" : p.status === "discontinued" ? "warn" : "featured") + '">' +
        (p.status === "discontinued" ? "⚠ " : "") + esc(p.badge) + "</span>" + badges;
    }
    var cls = "card" + (compared ? " is-compared" : "") +
      (p.status === "discontinued" ? " is-discontinued" : p.status === "beta" ? " is-beta" : "");
    var html = '<article class="' + cls + '" data-id="' + p.id + '" aria-labelledby="card-title-' + p.id + '">';
    html += '<div class="card-top"><span class="card-rank" aria-hidden="true">' + pad2(n) + "</span>";
    html += '<div class="card-head"><h3 class="card-title" id="card-title-' + p.id + '">' + esc(p.name) +
      "<small>" + esc(p.ko) + "</small></h3>";
    html += '<p class="card-maker">' + esc(p.maker) + " · " + esc(p.kind) + "</p>";
    html += '<div class="badges">' + badges + "</div></div></div>";

    html += '<p class="card-best">' + esc(p.bestFor) + "</p>";

    if (p.statusNote) {
      html += '<p class="card-status' + (p.status === "beta" ? " beta" : "") + '">' + (p.status === "discontinued" ? "⚠ " : "") + esc(p.statusNote) + "</p>";
    }

    html += '<dl class="facts">';
    html += '<div class="fact fact-wide"><dt>무료 범위</dt><dd>' + esc(p.freeLabel) + "</dd></div>";
    html += '<div class="fact"><dt>워터마크</dt><dd class="' + wm.cls + '">' + wm.text + "</dd></div>";
    html += '<div class="fact"><dt>4K 출력</dt><dd class="' + fk.cls + '">' + fk.text + "</dd></div>";
    html += '<div class="fact"><dt>한글 자동 자막</dt><dd class="' + kc.cls + '">' + kc.text + "</dd></div>";
    html += '<div class="fact"><dt>PC 사양</dt><dd class="' + sp[1] + '">' + sp[0] + "</dd></div>";
    html += "</dl>";

    html += '<div class="verdicts">';
    html += '<div class="verdict"><span>초보자</span><p>' + esc(p.beginner) + "</p></div>";
    html += '<div class="verdict"><span>협업</span><p>' + esc(p.collab) + "</p></div>";
    html += '<div class="verdict"><span>전문가</span><p>' + esc(p.pro) + "</p></div>";
    html += "</div>";

    html += '<div class="card-actions">';
    html += '<button type="button" class="btn btn-small btn-primary" data-act="detail" data-id="' + p.id + '">자세히 보기</button>';
    html += '<button type="button" class="btn btn-small btn-ghost" data-act="compare" data-id="' + p.id + '" aria-pressed="' + (compared ? "true" : "false") + '">' +
      (compared ? "✓ 비교 담김" : "＋ 비교 담기") + "</button>";
    html += officialLinkHTML(p, true);
    html += "</div>";
    html += "</article>";
    return html;
  }

  function renderCards() {
    var list = filteredPrograms();
    els.grid.innerHTML = list.map(cardHTML).join("");
    els.empty.hidden = list.length > 0;
    var extra = [];
    if (state.filter !== "all") {
      for (var i = 0; i < D.FILTERS.length; i++) if (D.FILTERS[i].id === state.filter) extra.push(D.FILTERS[i].label);
    }
    if (state.os !== "all") extra.push(PLATFORMS[state.os]);
    if (state.q.trim()) extra.push("‘" + state.q.trim() + "’");
    els.count.textContent = "18종 중 " + list.length + "종" + (extra.length ? " · " + extra.join(" · ") : "");
  }

  /* ---------- 비교표 ---------- */
  function compareCell(p, kind) {
    if (kind === "free") return esc(p.freeLabel);
    if (kind === "wm") {
      var cls = p.wm === "none" ? "ct-ok" : p.wm === "yes" ? "ct-warn" : p.wm === "partial" ? "ct-paid" : "ct-no";
      return '<span class="' + cls + '">' + esc(p.wmLabel) + "</span>";
    }
    if (kind === "os") return p.os.map(function (k) { return esc(PLATFORMS[k]); }).join(" · ");
    if (kind === "4k") {
      var c4 = p.fourK === "yes" ? "ct-ok" : p.fourK === "paid" ? "ct-paid" : "ct-no";
      return '<span class="' + c4 + '">' + esc(p.fourKLabel) + "</span>";
    }
    if (kind === "kocap") {
      var ck = p.koCaption === "yes" ? "ct-ok" : p.koCaption === "paid" ? "ct-paid" : "ct-no";
      return '<span class="' + ck + '">' + esc(p.koCaptionLabel) + "</span>";
    }
    if (kind === "ai") return esc(p.ai);
    if (kind === "spec") return esc(p.specLabel);
    if (kind === "beginner") return esc(p.beginner);
    if (kind === "collab") return esc(p.collab);
    if (kind === "pro") return esc(p.pro);
    if (kind === "rating") return p.rating ? esc(p.rating) + "/5 <small>· " + esc(p.ratingNote) + "</small>" : "—";
    if (kind === "official") {
      var href = officialHref(p);
      if (!href) return '<span class="ct-no">지원 종료</span>';
      return '<a href="' + esc(href) + '" target="_blank" rel="' + officialRel() + '">바로가기 ↗</a>';
    }
    return "";
  }

  var COMPARE_ROWS = [
    ["무료 범위", "free"],
    ["워터마크", "wm"],
    ["지원 OS", "os"],
    ["4K 출력", "4k"],
    ["한글 자막", "kocap"],
    ["AI 기능", "ai"],
    ["PC 사양", "spec"],
    ["초보자", "beginner"],
    ["협업", "collab"],
    ["전문가", "pro"],
    ["원문 평점", "rating"],
    ["공식 사이트", "official"]
  ];

  function renderComparePicker() {
    els.comparePicker.innerHTML = PROGRAMS.map(function (p) {
      var on = state.compare.indexOf(p.id) >= 0;
      var disabled = !on && state.compare.length >= 3;
      return '<button type="button" class="pick' + (on ? " is-on" : "") + '" data-pick="' + p.id + '" aria-pressed="' + on + '"' +
        (disabled ? " disabled" : "") + ">" + (on ? "✓ " : "") + esc(p.ko) + "</button>";
    }).join("");
  }

  function renderCompareTable() {
    var list = state.compare.map(byId).filter(Boolean);
    if (!list.length) {
      els.compareTable.innerHTML = '<tbody><tr><td style="padding:24px;text-align:center;color:var(--muted)">비교할 프로그램을 위 칩에서 2~3개 골라 주세요.</td></tr></tbody>';
      els.compareCount.textContent = "0 / 3 선택";
      return;
    }
    var head = '<thead><tr><th scope="col">항목</th>' + list.map(function (p) {
      return '<th scope="col"><div class="ct-head"><b>' + esc(p.name) + "</b><small>" + esc(p.ko) + " · " + esc(p.maker) + "</small>" +
        '<button type="button" class="ct-del" data-ct-del="' + p.id + '" aria-label="' + esc(p.name) + ' 비교에서 빼기">빼기 ✕</button></div></th>';
    }).join("") + "</tr></thead>";
    var body = "<tbody>" + COMPARE_ROWS.map(function (row) {
      return '<tr><th scope="row">' + row[0] + "</th>" + list.map(function (p) {
        return "<td>" + compareCell(p, row[1]) + "</td>";
      }).join("") + "</tr>";
    }).join("") + "</tbody>";
    els.compareTable.innerHTML = head + body;
    els.compareCount.textContent = list.length + " / 3 선택 · " + list.map(function (p) { return p.ko; }).join(" vs ");
  }

  function renderCompareAll() {
    renderComparePicker();
    renderCompareTable();
    renderCards();
    saveJSON(STORAGE.compare, state.compare);
  }

  function toggleCompare(id) {
    var idx = state.compare.indexOf(id);
    if (idx >= 0) {
      state.compare.splice(idx, 1);
      showToast(byId(id).ko + "을(를) 비교에서 뺐어요.");
    } else {
      if (state.compare.length >= 3) {
        showToast("비교는 최대 3개까지 담을 수 있어요. 비교표에서 하나를 먼저 빼 주세요.");
        return;
      }
      state.compare.push(id);
      showToast(byId(id).ko + "을(를) 비교에 담았어요. (" + state.compare.length + "/3)");
    }
    renderCompareAll();
    if (state.sheetOpen) refreshSheet();
  }

  function compareSummaryText() {
    var list = state.compare.map(byId).filter(Boolean);
    if (!list.length) return "";
    var lines = ["📊 무료 영상편집 프로그램 비교 — " + list.map(function (p) { return p.name; }).join(" vs ")];
    list.forEach(function (p) {
      lines.push("• " + p.name + "(" + p.ko + ")");
      lines.push("  - 무료 범위: " + p.freeLabel);
      lines.push("  - 워터마크: " + p.wmLabel);
      lines.push("  - 4K: " + p.fourKLabel);
      lines.push("  - 한글 자동 자막: " + p.koCaptionLabel);
      lines.push("  - 사양: " + p.specLabel);
    });
    lines.push("내 조건에 맞는 Top 3 추천: " + BASE_URL);
    return lines.join("\n");
  }

  /* ---------- 10초 맞춤 추천 진단기 ---------- */
  function quizComplete() {
    return !!(state.quiz.os && state.quiz.use && state.quiz.spec);
  }

  function scoreProgram(p, ans) {
    if (p.status === "discontinued") return -1;
    if (p.os.indexOf(ans.os) < 0) return -1;
    var s = 40;
    s += (p.fit[ans.use] || 0) * 9;
    var specMap = { low: [18, 6, -14], mid: [10, 18, 4], high: [4, 12, 18] };
    s += specMap[ans.spec][p.spec - 1];
    if (p.freeType === "free" || p.freeType === "opensource") s += 8;
    else if (p.freeType === "freemium") s += 4;
    if (p.wm === "none") s += 7;
    if (p.fourK === "yes") s += 5;
    if (ans.use === "caption") {
      if (p.koCaption === "yes") s += 12;
      else if (p.koCaption === "paid") s += 4;
    }
    if (p.status === "beta") s -= 14;
    return s;
  }

  function quizReasons(p, ans) {
    var r = [];
    r.push(OS_LABEL[ans.os] + " 지원");
    var f = p.fit[ans.use] || 0;
    if (ans.use === "shorts" && f >= 5) r.push("쇼츠·릴스 최적");
    if (ans.use === "shorts" && f === 4) r.push("쇼츠에 강함");
    if (ans.use === "vlog" && f >= 4) r.push("브이로그 편집 편함");
    if (ans.use === "caption" && f >= 4) r.push("한국어 자막 강점");
    if (ans.use === "pro" && f >= 4) r.push("4K·색보정 전문급");
    if (p.freeType === "free" || p.freeType === "opensource") r.push("완전 무료");
    else if (p.wm === "none") r.push("워터마크 없음");
    if (p.koCaption === "yes") r.push("한글 자막 무료");
    if (p.fourK === "yes") r.push("무료 4K");
    if (p.spec === 1) r.push("저사양 OK");
    if (ans.spec === "high" && p.spec === 3) r.push("고사양에 최적");
    return r.slice(0, 4);
  }

  function computeQuiz(ans) {
    return PROGRAMS.filter(function (p) { return p.status !== "discontinued"; })
      .map(function (p) { return { p: p, score: scoreProgram(p, ans) }; })
      .filter(function (x) { return x.score >= 0; })
      .sort(function (a, b) {
        return b.score - a.score || rankOf(a.p.id) - rankOf(b.p.id);
      })
      .slice(0, 3);
  }

  function quizShareURL(ans) {
    return BASE_URL + "#quiz=" + ans.os + "-" + ans.use + "-" + ans.spec;
  }

  function renderQuizResult(scroll) {
    if (!quizComplete()) {
      els.quizResult.innerHTML = "";
      return;
    }
    var ans = state.quiz;
    var top = computeQuiz(ans);
    var summary = OS_LABEL[ans.os] + " · " + USE_LABEL[ans.use] + " · " + SPEC_LABEL[ans.spec];
    var html = '<div class="qr-head"><h3>내 조건에 맞는 Top ' + top.length + "</h3><p>" + esc(summary) + "</p></div>";
    if (!top.length) {
      html += '<p class="qr-note">조건에 맞는 프로그램이 없어요. 기기 선택을 바꿔 보세요.</p>';
      els.quizResult.innerHTML = html;
      return;
    }
    html += '<div class="qr-grid">';
    top.forEach(function (item, i) {
      var p = item.p;
      var compared = state.compare.indexOf(p.id) >= 0;
      html += '<article class="qr-card' + (i === 0 ? " is-top" : "") + '">';
      html += '<span class="qr-rank">' + (i + 1) + "위 · 궁합 " + Math.min(99, Math.round(item.score / 135 * 100)) + "%</span>";
      html += '<h4 class="qr-name">' + esc(p.name) + "<small>" + esc(p.ko) + " · " + esc(p.maker) + "</small></h4>";
      html += '<p class="qr-best">' + esc(p.bestFor) + "</p>";
      html += '<div class="qr-reasons">' + quizReasons(p, ans).map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + "</div>";
      html += '<div class="qr-actions">';
      html += '<button type="button" class="btn btn-small btn-primary" data-act="detail" data-id="' + p.id + '">자세히</button>';
      html += '<button type="button" class="btn btn-small btn-ghost" data-act="compare" data-id="' + p.id + '" aria-pressed="' + compared + '">' + (compared ? "✓ 담김" : "＋ 비교") + "</button>";
      var href = officialHref(p);
      if (href) html += '<a class="btn btn-small btn-ghost" href="' + esc(href) + '" target="_blank" rel="' + officialRel() + '">공식 ↗</a>';
      html += "</div></article>";
    });
    html += "</div>";
    if (top.length < 3) {
      html += '<p class="qr-note">이 기기에서 무료로 쓸 수 있는 프로그램이 ' + top.length + "개예요. 웹 브라우저를 고르면 Vrew·Clipchamp까지 후보에 들어요.</p>";
    }
    html += '<div class="qr-bar">';
    html += '<button type="button" class="btn btn-small btn-primary" data-act="copy-quiz">결과 링크 복사</button>';
    html += '<button type="button" class="btn btn-small btn-ghost" data-act="share-quiz">공유하기</button>';
    html += '<span class="qr-note">결과는 조건 기반 추천이에요. 최종 선택 전 ‘자세히’에서 무료 범위를 꼭 확인하세요.</span>';
    html += "</div>";
    els.quizResult.innerHTML = html;
    if (scroll) {
      try { els.quizResult.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (e) {}
    }
  }

  function syncQuizUI() {
    $$(".quiz-field").forEach(function (field) {
      var key = field.getAttribute("data-field");
      $$(".chip", field).forEach(function (chip) {
        var on = chip.getAttribute("data-val") === state.quiz[key];
        chip.classList.toggle("is-on", on);
        chip.setAttribute("aria-pressed", on ? "true" : "false");
      });
    });
    var filled = ["os", "use", "spec"].filter(function (k) { return !!state.quiz[k]; }).length;
    els.quizProgress.textContent = filled + " / 3 선택";
    els.quizBar.style.width = (filled / 3 * 100) + "%";
  }

  function selectQuiz(field, val) {
    state.quiz[field] = val;
    saveJSON(STORAGE.quiz, state.quiz);
    syncQuizUI();
    if (quizComplete()) {
      try { history.replaceState(null, "", quizShareURL(state.quiz).replace(BASE_URL, "")); } catch (e) {}
      renderQuizResult(true);
    } else {
      els.quizResult.innerHTML = "";
    }
  }

  function resetQuiz() {
    state.quiz = { os: "", use: "", spec: "" };
    saveJSON(STORAGE.quiz, state.quiz);
    syncQuizUI();
    els.quizResult.innerHTML = "";
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
  }

  function readHashQuiz() {
    var m = location.hash.match(/^#quiz=(win|mac|linux|ios|android|web)-(shorts|vlog|caption|pro)-(low|mid|high)$/);
    if (!m) return false;
    state.quiz = { os: m[1], use: m[2], spec: m[3] };
    return true;
  }

  /* ---------- 5단계 가이드 체크 ---------- */
  function syncGuide() {
    var done = state.steps.length;
    els.guideBar.style.width = (done / 5 * 100) + "%";
    els.guideStatus.textContent = done === 5 ? "5 / 5 단계 완료 — 첫 영상 완성! 🎉" : done + " / 5 단계 완료";
    $$(".step").forEach(function (li) {
      var n = Number(li.getAttribute("data-step"));
      var cb = $(".step-check input", li);
      var on = state.steps.indexOf(n) >= 0;
      if (cb) cb.checked = on;
      li.classList.toggle("is-done", on);
    });
  }

  /* ---------- 상세 시트 ---------- */
  function sheetHTML(p) {
    var compared = state.compare.indexOf(p.id) >= 0;
    var badges = osBadges(p);
    if (p.badge) {
      badges = '<span class="badge ' + (p.status === "beta" ? "beta" : p.status === "discontinued" ? "warn" : "featured") + '">' +
        (p.status === "discontinued" ? "⚠ " : "") + esc(p.badge) + "</span>" + badges;
    }
    var h = '<div class="sheet-grab" aria-hidden="true"></div>';
    h += '<div class="sheet-top"><div><h3 class="sheet-title" id="sheetTitle">' + esc(p.name) + "<small>" + esc(p.ko) + " · " + esc(p.maker) + " · " + esc(p.kind) + "</small></h3></div>";
    h += '<button type="button" class="sheet-close" data-act="close-sheet" aria-label="닫기">✕</button></div>';
    h += '<div class="badges">' + badges + "</div>";
    if (p.statusNote) h += '<p class="card-status' + (p.status === "beta" ? " beta" : "") + '">' + (p.status === "discontinued" ? "⚠ " : "") + esc(p.statusNote) + "</p>";
    h += '<p class="card-best">' + esc(p.bestFor) + "</p>";

    h += '<div class="sheet-block"><h4>무료 범위·조건</h4><dl class="facts">';
    h += '<div class="fact fact-wide"><dt>무료 범위</dt><dd>' + esc(p.freeLabel) + "</dd></div>";
    h += '<div class="fact"><dt>워터마크</dt><dd>' + esc(p.wmLabel) + "</dd></div>";
    h += '<div class="fact"><dt>4K 출력</dt><dd>' + esc(p.fourKLabel) + "</dd></div>";
    h += '<div class="fact"><dt>한글 자동 자막</dt><dd>' + esc(p.koCaptionLabel) + "</dd></div>";
    h += '<div class="fact"><dt>PC 사양</dt><dd>' + esc(p.specLabel) + "</dd></div>";
    h += '<div class="fact fact-wide"><dt>AI 기능</dt><dd>' + esc(p.ai) + "</dd></div>";
    h += "</dl></div>";

    h += '<div class="sheet-block"><h4>누구에게 맞나 — 한 줄 결론</h4><div class="sheet-verdicts verdicts">';
    h += '<div class="verdict"><span>초보자</span><p>' + esc(p.beginner) + "</p></div>";
    h += '<div class="verdict"><span>협업</span><p>' + esc(p.collab) + "</p></div>";
    h += '<div class="verdict"><span>전문가</span><p>' + esc(p.pro) + "</p></div>";
    h += "</div></div>";

    h += '<div class="sheet-block"><h4>장점</h4><ul class="sheet-list sheet-pros">' + (p.pros || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>";
    h += '<div class="sheet-block"><h4>주의할 점</h4><ul class="sheet-list sheet-cons">' + (p.cons || []).map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>";

    if (p.rating) {
      h += '<p class="qr-note">원문 평점 ' + esc(p.rating) + "/5 · " + esc(p.ratingNote) + " (2026.12 각사 공식 문서로 무료 범위 재확인)</p>";
    }

    if (p.alternatives && p.alternatives.length) {
      h += '<div class="sheet-block"><h4>지금 쓸 수 있는 대안</h4><div class="sheet-alts">' +
        p.alternatives.map(function (id) {
          var a = byId(id);
          return a ? '<button type="button" data-act="detail" data-id="' + a.id + '">' + esc(a.name) + " 보기 →</button>" : "";
        }).join("") + "</div></div>";
    }

    h += '<div class="sheet-actions">';
    h += '<button type="button" class="btn btn-primary" data-act="compare" data-id="' + p.id + '" aria-pressed="' + compared + '">' + (compared ? "✓ 비교 담김 — 빼기" : "＋ 비교에 담기") + "</button>";
    h += '<button type="button" class="btn btn-ghost" data-act="copy-detail" data-id="' + p.id + '">요약 복사</button>';
    h += officialLinkHTML(p, false);
    h += "</div>";
    return h;
  }

  function openDetail(id) {
    var p = byId(id);
    if (!p) return;
    var alreadyOpen = state.sheetOpen;
    if (!alreadyOpen) state.lastFocus = document.activeElement;
    els.sheetRoot.innerHTML = '<div class="sheet-backdrop" data-backdrop="1"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle" tabindex="-1" data-sheet-id="' + p.id + '">' + sheetHTML(p) + "</div></div>";
    document.body.classList.add("has-sheet");
    state.sheetOpen = true;
    var closeBtn = $(".sheet-close", els.sheetRoot);
    if (closeBtn) closeBtn.focus();
  }
  function refreshSheet() {
    if (!state.sheetOpen) return;
    var sheet = $(".sheet", els.sheetRoot);
    if (!sheet) return;
    var p = byId(sheet.getAttribute("data-sheet-id"));
    if (!p) return;
    var top = sheet.scrollTop;
    els.sheetRoot.innerHTML = '<div class="sheet-backdrop" data-backdrop="1"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle" tabindex="-1" data-sheet-id="' + p.id + '">' + sheetHTML(p) + "</div></div>";
    var s2 = $(".sheet", els.sheetRoot);
    if (s2) s2.scrollTop = top;
  }
  function closeDetail() {
    if (!state.sheetOpen) return;
    els.sheetRoot.innerHTML = "";
    document.body.classList.remove("has-sheet");
    state.sheetOpen = false;
    if (state.lastFocus && state.lastFocus.focus) {
      try { state.lastFocus.focus(); } catch (e) {}
    }
  }

  function detailSummaryText(p) {
    var lines = ["🎬 " + p.name + " (" + p.ko + ") — " + p.bestFor];
    lines.push("• 무료 범위: " + p.freeLabel);
    lines.push("• 워터마크: " + p.wmLabel);
    lines.push("• 4K: " + p.fourKLabel);
    lines.push("• 한글 자동 자막: " + p.koCaptionLabel);
    lines.push("• 사양: " + p.specLabel);
    lines.push("• 초보자: " + p.beginner);
    lines.push("자세히 보기: " + BASE_URL);
    return lines.join("\n");
  }

  /* ---------- 테마 ---------- */
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "dark" ? "#111311" : "#F3F0E8");
    if (els.themeToggle) {
      els.themeToggle.setAttribute("aria-label", t === "dark" ? "라이트 모드로 전환" : "다크 모드로 전환");
    }
    try { localStorage.setItem(STORAGE.theme, t); } catch (e) {}
  }
  function toggleTheme() {
    var cur = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    applyTheme(cur === "dark" ? "light" : "dark");
  }

  /* ---------- 이벤트 ---------- */
  function bindEvents() {
    // 필터
    $$(".fchip[data-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.filter = btn.getAttribute("data-filter");
        $$(".fchip[data-filter]").forEach(function (b) { b.classList.toggle("is-on", b === btn); });
        renderCards();
      });
    });
    $$(".fchip[data-os]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.os = btn.getAttribute("data-os");
        $$(".fchip[data-os]").forEach(function (b) { b.classList.toggle("is-on", b === btn); });
        renderCards();
      });
    });
    if (els.search) {
      els.search.addEventListener("input", function () {
        state.q = els.search.value || "";
        renderCards();
      });
    }
    var clearBtn = $("#clearFilters");
    if (clearBtn) {
      clearBtn.addEventListener("click", function () {
        state.filter = "all"; state.os = "all"; state.q = "";
        if (els.search) els.search.value = "";
        $$(".fchip[data-filter]").forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-filter") === "all"); });
        $$(".fchip[data-os]").forEach(function (b) { b.classList.toggle("is-on", b.getAttribute("data-os") === "all"); });
        renderCards();
      });
    }

    // 카드 액션 (위임)
    els.grid.addEventListener("click", function (ev) {
      var btn = ev.target.closest ? ev.target.closest("[data-act]") : null;
      if (!btn) return;
      var act = btn.getAttribute("data-act");
      var id = btn.getAttribute("data-id");
      if (act === "detail") openDetail(id);
      else if (act === "compare") toggleCompare(id);
    });

    // 진단기 칩
    $$(".quiz-field").forEach(function (field) {
      var key = field.getAttribute("data-field");
      field.addEventListener("click", function (ev) {
        var chip = ev.target.closest ? ev.target.closest(".chip") : null;
        if (!chip) return;
        selectQuiz(key, chip.getAttribute("data-val"));
      });
    });
    var resetBtn = $("#quizReset");
    if (resetBtn) resetBtn.addEventListener("click", resetQuiz);

    // 진단기 결과 액션
    els.quizResult.addEventListener("click", function (ev) {
      var btn = ev.target.closest ? ev.target.closest("[data-act]") : null;
      if (!btn) return;
      var act = btn.getAttribute("data-act");
      if (act === "detail") openDetail(btn.getAttribute("data-id"));
      else if (act === "compare") toggleCompare(btn.getAttribute("data-id"));
      else if (act === "copy-quiz") {
        var url = quizShareURL(state.quiz);
        copyText(url).then(function (ok) {
          showToast(ok ? "결과 링크를 복사했어요 — 붙여넣으면 같은 추천이 열려요." : "복사에 실패했어요. 주소창의 링크를 복사해 주세요.");
        });
      } else if (act === "share-quiz") {
        var top = computeQuiz(state.quiz).map(function (x) { return x.p.name; }).join(", ");
        var txt = "🎬 내 조건(" + OS_LABEL[state.quiz.os] + " · " + USE_LABEL[state.quiz.use] + " · " + SPEC_LABEL[state.quiz.spec] + ")에 맞는 무료 영상 편집 프로그램 Top 3: " + top;
        shareOrCopy(APP_TITLE, txt, quizShareURL(state.quiz));
      }
    });

    // 비교 칩·표
    els.comparePicker.addEventListener("click", function (ev) {
      var btn = ev.target.closest ? ev.target.closest("[data-pick]") : null;
      if (!btn) return;
      toggleCompare(btn.getAttribute("data-pick"));
    });
    els.compareTable.addEventListener("click", function (ev) {
      var btn = ev.target.closest ? ev.target.closest("[data-ct-del]") : null;
      if (!btn) return;
      toggleCompare(btn.getAttribute("data-ct-del"));
    });
    var copyCompareBtn = $("#copyCompare");
    if (copyCompareBtn) {
      copyCompareBtn.addEventListener("click", function () {
        if (!state.compare.length) { showToast("비교할 프로그램을 먼저 골라 주세요."); return; }
        shareOrCopy("무료 영상편집 비교표", compareSummaryText(), BASE_URL + "#compare");
      });
    }

    // 가이드 체크
    $$("[data-step-check]").forEach(function (cb) {
      cb.addEventListener("change", function () {
        var n = Number(cb.getAttribute("data-step-check"));
        var idx = state.steps.indexOf(n);
        if (cb.checked && idx < 0) state.steps.push(n);
        if (!cb.checked && idx >= 0) state.steps.splice(idx, 1);
        state.steps.sort(function (a, b) { return a - b; });
        saveJSON(STORAGE.steps, state.steps);
        syncGuide();
        if (state.steps.length === 5) showToast("5단계 완료! 이제 내보내기만 남았어요 🎉");
      });
    });

    // 상세 시트 (위임)
    els.sheetRoot.addEventListener("click", function (ev) {
      var backdrop = ev.target.getAttribute && ev.target.getAttribute("data-backdrop");
      if (backdrop) { closeDetail(); return; }
      var btn = ev.target.closest ? ev.target.closest("[data-act]") : null;
      if (!btn) return;
      var act = btn.getAttribute("data-act");
      if (act === "close-sheet") closeDetail();
      else if (act === "detail") openDetail(btn.getAttribute("data-id"));
      else if (act === "compare") toggleCompare(btn.getAttribute("data-id"));
      else if (act === "copy-detail") {
        var p = byId(btn.getAttribute("data-id"));
        if (p) copyText(detailSummaryText(p)).then(function (ok) {
          showToast(ok ? "요약을 복사했어요." : "복사에 실패했어요.");
        });
      }
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && state.sheetOpen) closeDetail();
    });

    // 테마
    if (els.themeToggle) els.themeToggle.addEventListener("click", toggleTheme);

    // 맨 위로
    var topBtn = $("#topBtn");
    if (topBtn) topBtn.addEventListener("click", function () {
      try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch (e) { window.scrollTo(0, 0); }
    });

    // 해시 변경(링크로 진입) 대응
    window.addEventListener("hashchange", function () {
      if (readHashQuiz()) {
        syncQuizUI();
        renderQuizResult(false);
      }
    });
  }

  /* ---------- 초기화 ---------- */
  function init() {
    applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
    readHashQuiz();
    syncQuizUI();
    renderQuizResult(false);
    renderCompareAll();
    syncGuide();
    bindEvents();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
