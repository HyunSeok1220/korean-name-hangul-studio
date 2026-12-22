/* 다이어리 앱 8선 비교 가이드 — 인터랙션 (v3, ko/en/ja 공용)
   데이터: apps-data.js (data/apps-data.json에서 생성) · 외부 라이브러리 없음
   로케일: <html data-locale="ko|en|ja"> */
(function () {
  "use strict";

  var DATA = window.DIARY_APPS_DATA;
  if (!DATA) { return; }

  var LOCALE = document.documentElement.getAttribute("data-locale") || DATA.meta.defaultLocale;
  var L = DATA.i18n[LOCALE] || DATA.i18n[DATA.meta.defaultLocale];
  var SH = L.share || {};
  var APPS = DATA.apps.slice().sort(function (a, b) { return a.order - b.order; });

  function t(app, key) { return app.i18n[LOCALE][key]; }
  function appName(app) { return app.i18n[LOCALE].name || app.name; }
  function filterLabel(f) { return (f.labels && (f.labels[LOCALE] || f.labels.ko)) || f.label; }
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === "className") { node.className = attrs[k]; }
        else if (k === "text") { node.textContent = attrs[k]; }
        else if (attrs[k] !== null && attrs[k] !== undefined) { node.setAttribute(k, attrs[k]); }
      });
    }
    (children || []).forEach(function (c) {
      if (c === null || c === undefined) { return; }
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }
  function clear(node) { while (node.firstChild) { node.removeChild(node.firstChild); } }
  function setText(id, text) { var n = document.getElementById(id); if (n) { n.textContent = text; } }

  /* ---------------- 정적 텍스트 현지화 ---------------- */
  document.documentElement.lang = LOCALE;
  document.title = L.siteTitle + " · 2026.12";
  setText("mast-left", L.mastheadLeft);
  setText("mast-right", L.mastheadRight);
  setText("hero-eyebrow", L.heroEyebrow);

  var heroTitle = document.getElementById("hero-title");
  clear(heroTitle);
  heroTitle.appendChild(el("span", { className: "line", text: L.heroTitleLine1 }));
  heroTitle.appendChild(el("span", { className: "line" }, [
    el("span", { className: "accent", text: L.heroTitleAccent }),
    document.createTextNode(L.heroTitleRest || "")
  ]));
  setText("hero-sub", L.heroSub);
  setText("hero-art-mood", L.sections.heroArtMood);
  setText("hero-art-foot-l", L.sections.heroArtFootLeft);
  setText("hero-art-foot-r", L.sections.heroArtFootRight);

  var quoteNode = document.getElementById("hero-art-quote");
  if (quoteNode) {
    clear(quoteNode);
    L.sections.heroArtQuote.split("\n").forEach(function (line, i, arr) {
      quoteNode.appendChild(document.createTextNode(line));
      if (i < arr.length - 1) { quoteNode.appendChild(el("br")); }
    });
  }

  var stats = document.getElementById("hero-stats");
  clear(stats);
  L.stats.forEach(function (s) {
    stats.appendChild(el("div", null, [
      el("dt", { text: s.num }),
      el("dd", { text: s.label })
    ]));
  });

  setText("question-index-title", L.sections.heroIndexTitle);
  var qList = document.getElementById("question-list");
  if (qList) {
    clear(qList);
    L.questionIndex.forEach(function (item) {
      qList.appendChild(el("li", null, [
        el("span", { className: "q-num", text: item.num, "aria-hidden": "true" }),
        el("a", { href: "#faq", text: item.text })
      ]));
    });
  }

  setText("quiz-eyebrow", L.sections.quizEyebrow);
  setText("quiz-title", L.sections.quizTitle);
  setText("quiz-desc", L.sections.quizDesc);
  setText("matrix-eyebrow", L.sections.matrixEyebrow);
  setText("matrix-title", L.sections.matrixTitle);
  setText("matrix-desc", L.sections.matrixDesc);
  setText("cards-eyebrow", L.sections.cardsEyebrow);
  setText("cards-title", L.sections.cardsTitle);
  setText("cards-desc", L.sections.cardsDesc);
  setText("faq-eyebrow", L.sections.faqEyebrow);
  setText("faq-title", L.sections.faqTitle);
  setText("faq-desc", L.sections.faqDesc);
  setText("notes-eyebrow", L.sections.notesEyebrow);
  setText("notes-title", L.sections.notesTitle);
  setText("notes-body", L.sections.notesBody);
  setText("sources-title", L.sections.sourcesTitle);
  setText("footer-note", L.sections.footerNote);

  /* ---------------- 필터 ---------------- */
  var state = { device: "all", style: "all", feature: [] };
  var filterBar = document.getElementById("filter-bar");
  var countEl = document.getElementById("filter-count");
  var resetEl = document.getElementById("filter-reset");

  var chipRefs = { device: {}, style: {}, feature: {} };

  function hasPcWeb(app) {
    return app.platforms.indexOf("mac") !== -1 ||
      app.platforms.indexOf("windows") !== -1 ||
      app.platforms.indexOf("web") !== -1;
  }

  function passes(app) {
    var deviceOk = state.device === "all" ||
      (state.device === "pcweb" ? hasPcWeb(app) : app.platforms.indexOf(state.device) !== -1);
    var styleOk = state.style === "all" || app.styles.indexOf(state.style) !== -1;
    var featureOk = state.feature.every(function (fid) {
      return !!(app.flags && app.flags[fid]);
    });
    return deviceOk && styleOk && featureOk;
  }

  function buildFilters() {
    ["device", "style", "feature"].forEach(function (group) {
      var row = filterBar.querySelector('.filter-row[data-group="' + group + '"]');
      var label = row.querySelector(".filter-label");
      label.textContent = L.filterLabels[group];
      row.setAttribute("aria-label", L.filterLabels[group]);
      DATA.filters[group].forEach(function (f) {
        var pressed = group === "feature" ? state.feature.indexOf(f.id) !== -1 : state[group] === f.id;
        var btn = el("button", {
          type: "button",
          className: "chip",
          "data-group": group,
          "data-id": f.id,
          "aria-pressed": String(pressed),
          text: filterLabel(f)
        });
        btn.addEventListener("click", function () {
          if (group === "feature") {
            var i = state.feature.indexOf(f.id);
            if (i === -1) { state.feature.push(f.id); } else { state.feature.splice(i, 1); }
          } else {
            state[group] = f.id;
          }
          applyFilters();
        });
        chipRefs[group][f.id] = btn;
        row.appendChild(btn);
      });
    });
    resetEl.addEventListener("click", function () {
      state.device = "all";
      state.style = "all";
      state.feature = [];
      applyFilters();
    });
  }

  function isFilterDefault() {
    return state.device === "all" && state.style === "all" && state.feature.length === 0;
  }

  function applyFilters() {
    Object.keys(chipRefs).forEach(function (group) {
      Object.keys(chipRefs[group]).forEach(function (id) {
        var pressed = group === "feature" ? state.feature.indexOf(id) !== -1 : state[group] === id;
        chipRefs[group][id].setAttribute("aria-pressed", String(pressed));
      });
    });

    var shown = 0;
    APPS.forEach(function (app) {
      var ok = passes(app);
      if (ok) { shown += 1; }
      var card = document.querySelector('.app-card[data-id="' + app.id + '"]');
      if (card) { card.hidden = !ok; }
      var row = document.querySelector('#matrix-body tr[data-id="' + app.id + '"]');
      if (row) { row.hidden = !ok; }
    });

    var emptyRow = document.querySelector("#matrix-body .matrix-empty-row");
    if (emptyRow) { emptyRow.hidden = shown !== 0; }
    var gridEmpty = document.getElementById("cards-empty");
    if (gridEmpty) { gridEmpty.hidden = shown !== 0; }

    countEl.textContent = L.filterLabels.resultCount
      .replace("{shown}", String(shown))
      .replace("{total}", String(APPS.length));
    resetEl.hidden = isFilterDefault();
  }

  /* ---------------- 비교표 ---------------- */
  function styleLabels(app) {
    return app.styles.map(function (sid) {
      var f = DATA.filters.style.filter(function (x) { return x.id === sid; })[0];
      return f ? filterLabel(f) : sid;
    }).join(" · ");
  }

  function buildMatrix() {
    var body = document.getElementById("matrix-body");
    clear(body);
    APPS.forEach(function (app) {
      var ko = app.i18n[LOCALE];
      var q = ko.quick;
      var nameCell = el("th", { scope: "row" }, [
        el("a", { className: "m-name", href: "#card-" + app.id, text: appName(app) }),
        el("span", { className: "m-maker", text: app.maker })
      ]);
      if (app.status === "changed") {
        nameCell.appendChild(el("span", { className: "m-status", text: L.badges.changed }));
      }
      var adsCell = el("td", { className: q.adsShort === L.tokens.none ? "v-yes" : "v-muted", text: q.adsShort });
      var tr = el("tr", { "data-id": app.id }, [
        nameCell,
        el("td", { text: ko.matrix.platformShort }),
        adsCell,
        el("td", { text: q.syncShort }),
        el("td", { className: q.export === L.tokens.unknown ? "v-muted" : "", text: q.export }),
        el("td", { text: ko.matrix.freeShort }),
        el("td", { text: ko.matrix.paidShort }),
        el("td", { className: "m-kor", text: ko.matrix.koreanShort })
      ]);
      tr.setAttribute("data-style", styleLabels(app));
      body.appendChild(tr);
    });
    var emptyRow = el("tr", { className: "matrix-empty-row", hidden: "" }, [
      el("td", { colspan: "8", className: "matrix-empty", text: L.filterLabels.empty })
    ]);
    body.appendChild(emptyRow);
  }

  /* ---------------- 상세 카드 ---------------- */
  function linkLabel(kind) { return L.card[kind] || kind; }
  function linkOrder(links) {
    return ["official", "ios", "android", "web"].filter(function (k) { return !!links[k]; });
  }

  function quickFact(label, value, tone) {
    return el("div", null, [
      el("dt", { text: label }),
      el("dd", { className: tone || "", text: value })
    ]);
  }

  function buildCards() {
    var grid = document.getElementById("app-grid");
    clear(grid);

    APPS.forEach(function (app) {
      var ko = app.i18n[LOCALE];
      var q = ko.quick;
      var card = el("article", {
        className: "app-card",
        id: "card-" + app.id,
        "data-id": app.id,
        "aria-labelledby": "card-title-" + app.id
      });

      var statusText = app.status === "changed" ? L.card.statusChanged : L.card.statusOk;
      card.appendChild(el("div", { className: "card-top" }, [
        el("span", { className: "card-num", text: ("0" + app.order).slice(-2), "aria-hidden": "true" }),
        el("span", {
          className: "card-status" + (app.status === "changed" ? " is-changed" : ""),
          text: statusText
        })
      ]));

      card.appendChild(el("p", { className: "card-maker", text: app.maker }));
      card.appendChild(el("h3", { id: "card-title-" + app.id, text: appName(app) }));
      card.appendChild(el("p", { className: "card-tagline", text: ko.tagline }));
      card.appendChild(el("p", { className: "card-summary", text: ko.summary }));

      var quick = el("dl", { className: "quick-facts", "aria-label": L.card.quick });
      quick.appendChild(quickFact(L.card.quickAds, q.ads, q.adsShort === L.tokens.none ? "is-good" : ""));
      quick.appendChild(quickFact(L.card.quickPc, q.pcwebShort, q.pcwebShort === L.tokens.none ? "is-warn" : ""));
      quick.appendChild(quickFact(L.card.quickSync, q.sync, ""));
      quick.appendChild(quickFact(L.card.quickExport, q.export, q.export === L.tokens.unknown ? "is-warn" : ""));
      card.appendChild(quick);

      var meta = el("dl", { className: "card-meta" });
      [
        [L.card.platform, ko.platform],
        [L.card.korean, ko.korean],
        [L.card.free, ko.free],
        [L.card.paid, ko.paid]
      ].forEach(function (row) {
        meta.appendChild(el("div", null, [
          el("dt", { text: row[0] }),
          el("dd", { text: row[1] })
        ]));
      });
      card.appendChild(meta);

      var lists = el("div", { className: "card-lists" });
      var proWrap = el("div", null, [el("p", { className: "card-list-label is-pro", text: L.card.pros })]);
      var proList = el("ul", { className: "card-list is-pro" });
      ko.pros.forEach(function (item) { proList.appendChild(el("li", { text: item })); });
      proWrap.appendChild(proList);

      var conWrap = el("div", null, [el("p", { className: "card-list-label is-con", text: L.card.cons })]);
      var conList = el("ul", { className: "card-list is-con" });
      ko.cons.forEach(function (item) { conList.appendChild(el("li", { text: item })); });
      conWrap.appendChild(conList);

      lists.appendChild(proWrap);
      lists.appendChild(conWrap);
      card.appendChild(lists);

      card.appendChild(el("div", { className: "card-changes" }, [
        el("span", { className: "label", text: L.card.changes }),
        el("p", { text: ko.changes })
      ]));

      card.appendChild(el("p", { className: "card-bestfor" }, [
        el("strong", { text: L.card.bestFor + " · " }),
        document.createTextNode(ko.bestFor)
      ]));

      var links = el("div", { className: "card-links" });
      linkOrder(app.links).forEach(function (kind, idx) {
        var a = el("a", {
          className: "btn" + (idx === 0 ? " btn-primary" : ""),
          href: app.links[kind],
          target: "_blank",
          rel: "noopener noreferrer",
          "data-kind": kind,
          text: linkLabel(kind) + " ↗"
        });
        a.setAttribute("aria-label", appName(app) + " — " + linkLabel(kind) + " (" + L.card.newWindow + ")");
        links.appendChild(a);
      });
      if (app.id === "across") {
        var alt = el("a", {
          className: "btn btn-terra",
          href: "https://apps.apple.com/us/app/daymore-modern-diary/id1457149632",
          target: "_blank",
          rel: "noopener noreferrer",
          text: L.card.daymoreAlt
        });
        alt.setAttribute("aria-label", L.card.daymoreAlt.replace(" ↗", "") + " — " + linkLabel("ios") + " (" + L.card.newWindow + ")");
        links.appendChild(alt);
      }
      card.appendChild(links);

      grid.appendChild(card);
    });

    grid.appendChild(el("p", { className: "noscript", id: "cards-empty", hidden: "", text: L.filterLabels.empty }));
  }

  /* ---------------- FAQ ---------------- */
  function buildFaq() {
    var list = document.getElementById("faq-list");
    if (!list) { return; }
    clear(list);
    L.faq.forEach(function (item, i) {
      var d = el("details", { className: "faq-item" }, [
        el("summary", null, [
          el("span", { className: "faq-num", text: ("0" + (i + 1)).slice(-2), "aria-hidden": "true" }),
          el("span", { text: item.q }),
          el("span", { className: "faq-mark", text: "+", "aria-hidden": "true" })
        ]),
        el("p", { className: "faq-a", text: item.a })
      ]);
      if (i === 0) { d.setAttribute("open", ""); }
      list.appendChild(d);
    });
  }

  /* ---------------- 출처 목록 ---------------- */
  function buildSources() {
    var list = document.getElementById("sources-list");
    clear(list);
    APPS.forEach(function (app) {
      var flat = [];
      linkOrder(app.links).forEach(function (kind, i) {
        if (i > 0) { flat.push(document.createTextNode(" · ")); }
        flat.push(el("a", { href: app.links[kind], target: "_blank", rel: "noopener noreferrer", text: linkLabel(kind) }));
      });
      list.appendChild(el("li", null, [
        el("span", { className: "src-name", text: appName(app) }),
        el("span", null, flat)
      ]));
    });
  }

  /* ---------------- 1분 취향 진단 ---------------- */
  var QUIZ = L.quiz;
  var quizPanel = document.getElementById("quiz-panel");
  var quizState = { step: 0, answers: {} };
  var QUIZ_IDS = ["style", "device", "budget"];
  var SCORE_KEYS = { style: "q1", device: "q2", budget: "q3" };

  function quizCandidates() {
    return APPS.filter(function (app) { return app.id !== "across" && t(app, "quizPitch"); });
  }

  function optionLabel(qid, oid) {
    var q = QUIZ.questions.filter(function (x) { return x.id === qid; })[0];
    var o = q ? q.options.filter(function (x) { return x.id === oid; })[0] : null;
    return o ? o.label : oid;
  }

  function pickRecommendations() {
    var scored = quizCandidates().map(function (app) {
      var score = 0;
      QUIZ_IDS.forEach(function (qid) {
        var table = QUIZ.scores[SCORE_KEYS[qid]] || {};
        var byOption = table[quizState.answers[qid]] || {};
        score += (byOption[app.id] || 0);
      });
      return { app: app, score: score };
    });
    scored.sort(function (a, b) {
      if (b.score !== a.score) { return b.score - a.score; }
      return QUIZ.tieBreak.indexOf(a.app.id) - QUIZ.tieBreak.indexOf(b.app.id);
    });
    return scored;
  }

  function renderQuizQuestion() {
    quizPanel.className = "quiz-panel";
    clear(quizPanel);
    var q = QUIZ.questions[quizState.step];

    quizPanel.appendChild(el("div", { className: "quiz-top" }, [
      el("span", {
        className: "quiz-progress-label",
        text: QUIZ.progress.replace("{current}", String(quizState.step + 1)).replace("{total}", String(QUIZ.questions.length))
      }),
      el("button", { type: "button", className: "quiz-restart", text: QUIZ.restart, "data-action": "restart" })
    ]));
    var track = el("div", { className: "quiz-track", "aria-hidden": "true" }, [el("span")]);
    track.firstChild.style.width = Math.round((quizState.step / QUIZ.questions.length) * 100) + "%";
    quizPanel.appendChild(track);

    var title = el("h3", { className: "quiz-question serif", id: "quiz-question-title", tabindex: "-1", text: q.title });
    quizPanel.appendChild(title);

    var opts = el("div", { className: "quiz-options", role: "group", "aria-labelledby": "quiz-question-title" });
    q.options.forEach(function (opt, i) {
      opts.appendChild(el("button", { type: "button", className: "quiz-option", "data-q": q.id, "data-o": opt.id }, [
        el("span", { className: "key", text: String.fromCharCode(65 + i), "aria-hidden": "true" }),
        el("span", { text: opt.label })
      ]));
    });
    quizPanel.appendChild(opts);
    quizPanel.appendChild(el("p", { className: "quiz-note", text: QUIZ.note }));

    title.focus({ preventScroll: true });
  }

  function renderQuizResult() {
    var ranked = pickRecommendations();
    var top = ranked[0];
    var runner = ranked[1];
    var topKo = top.app.i18n[LOCALE];
    quizState.lastResult = ranked;
    quizPanel.className = "quiz-panel is-result";
    clear(quizPanel);

    var conditions = QUIZ_IDS.map(function (qid) { return optionLabel(qid, quizState.answers[qid]); }).join(" · ");

    quizPanel.appendChild(el("div", { className: "quiz-result" }, [
      el("p", { className: "eyebrow", text: QUIZ.resultEyebrow }),
      el("h3", { className: "quiz-result-name serif", id: "quiz-result-name", tabindex: "-1", text: appName(top.app) }),
      el("p", { className: "quiz-result-tag", text: topKo.tagline }),
      el("p", { className: "quiz-result-pitch", text: topKo.quizPitch }),
      el("p", { className: "quiz-result-conditions", text: QUIZ.resultReason.replace("{conditions}", conditions) }),
      el("div", { className: "quiz-result-actions" }, [
        el("button", { type: "button", className: "btn btn-primary", "data-action": "view-card", "data-id": top.app.id, text: QUIZ.viewCard + " ↓" }),
        el("button", { type: "button", className: "btn", "data-action": "restart", text: QUIZ.again })
      ]),
      el("p", { className: "quiz-runner" }, [
        document.createTextNode(QUIZ.runnerUp + ": "),
        el("strong", { text: appName(runner.app) }),
        document.createTextNode(" — " + t(runner.app, "tagline"))
      ]),
      el("div", { className: "quiz-share" }, [
        el("p", { className: "quiz-share-label", text: SH.resultLabel || "" }),
        el("div", { className: "quiz-share-actions" }, [
          el("button", { type: "button", className: "btn btn-primary", "data-action": "share-result", text: (SH.shareResult || "") + " ↗" }),
          el("button", { type: "button", className: "btn", "data-action": "download-result", text: SH.downloadResult || "" }),
          el("button", { type: "button", className: "btn", "data-action": "share-card", text: (SH.shareCard || "") + " ↗" }),
          el("button", { type: "button", className: "btn", "data-action": "download-card", text: SH.downloadCard || "" })
        ])
      ]),
      el("p", { className: "quiz-note", text: QUIZ.note })
    ]));

    document.getElementById("quiz-result-name").focus({ preventScroll: true });
  }

  function restartQuiz() {
    quizState = { step: 0, answers: {} };
    renderQuizQuestion();
  }

  function viewCard(id) {
    state.device = "all";
    state.style = "all";
    state.feature = [];
    applyFilters();
    var card = document.getElementById("card-" + id);
    if (!card) { return; }
    document.querySelectorAll(".app-card.is-highlight").forEach(function (c) { c.classList.remove("is-highlight"); });
    card.classList.add("is-highlight");
    card.scrollIntoView({ behavior: "smooth", block: "start" });
    var name = card.querySelector("h3");
    if (name) {
      name.setAttribute("tabindex", "-1");
      window.setTimeout(function () { name.focus({ preventScroll: true }); }, 350);
    }
  }

  quizPanel.addEventListener("click", function (ev) {
    var target = ev.target.closest("button");
    if (!target) { return; }
    var action = target.getAttribute("data-action");
    if (action === "restart") { restartQuiz(); return; }
    if (action === "view-card") { viewCard(target.getAttribute("data-id")); return; }
    if (action === "share-result" || action === "download-result" || action === "share-card" || action === "download-card") { return; }
    var qid = target.getAttribute("data-q");
    var oid = target.getAttribute("data-o");
    if (qid && oid) {
      quizState.answers[qid] = oid;
      if (quizState.step < QUIZ.questions.length - 1) {
        quizState.step += 1;
        renderQuizQuestion();
      } else {
        renderQuizResult();
      }
    }
  });

  /* ---------------- 공유 · 저장 (Quick Share / Web Share API) ---------------- */
  var toastEl = null;
  var CARD_FILE = "summary-card-" + LOCALE + ".png";

  function toast(msg) {
    if (!msg) { return; }
    if (!toastEl) {
      toastEl = el("div", { className: "toast", id: "toast", role: "status", "aria-live": "polite" });
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("is-on");
    window.clearTimeout(toast._t);
    toast._t = window.setTimeout(function () { toastEl.classList.remove("is-on"); }, 2600);
  }

  function legacyCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function sharePage() {
    var data = { title: document.title, text: SH.pageText || document.title, url: window.location.href };
    if (navigator.share) {
      navigator.share(data).then(function () { toast(SH.shared || ""); }).catch(function (err) {
        if (err && err.name === "AbortError") { return; }
        copyText(data.url).then(function (ok) { toast(ok ? SH.copied : (SH.shareFailed || "")); });
      });
      return;
    }
    copyText(data.url).then(function (ok) { toast(ok ? SH.copied : (SH.shareFailed || "")); });
  }

  function resultLines() {
    var ranked = quizState.lastResult;
    if (!ranked) { return null; }
    var top = ranked[0];
    var runner = ranked[1];
    var conditions = QUIZ_IDS.map(function (qid) { return optionLabel(qid, quizState.answers[qid]); }).join(" · ");
    var lines = [];
    lines.push("# " + (SH.resultTitle || document.title));
    lines.push("");
    lines.push("- " + (SH.conditionsLabel || "") + ": " + conditions);
    lines.push("- " + (SH.topPick || "") + ": **" + appName(top.app) + "** — " + t(top.app, "tagline"));
    lines.push("  " + t(top.app, "quizPitch"));
    lines.push("- " + (SH.runnerUpLabel || "") + ": " + appName(runner.app) + " — " + t(runner.app, "tagline"));
    lines.push("");
    lines.push((SH.generatedAt || "") + " · " + window.location.href);
    return lines.join("\n");
  }

  function activeFilterLabels() {
    var active = [];
    ["device", "style"].forEach(function (group) {
      if (state[group] !== "all") {
        var f = DATA.filters[group].filter(function (x) { return x.id === state[group]; })[0];
        if (f) { active.push(filterLabel(f)); }
      }
    });
    state.feature.forEach(function (fid) {
      var f = DATA.filters.feature.filter(function (x) { return x.id === fid; })[0];
      if (f) { active.push(filterLabel(f)); }
    });
    return active;
  }

  function compareLines() {
    var shown = APPS.filter(passes);
    var active = activeFilterLabels();
    var lines = [];
    lines.push("# " + (SH.compareTitle || document.title));
    lines.push("");
    lines.push("- " + (SH.filtersLabel || "") + ": " + (active.length ? active.join(" · ") : (SH.noFilter || "")));
    lines.push("- " + (SH.appCount || "{n}").replace("{n}", String(shown.length)));
    lines.push("");
    lines.push("| " + [L.matrix.app, L.matrix.platform, L.matrix.ads, L.matrix.sync, L.matrix.export, L.matrix.free, L.matrix.paid].join(" | ") + " |");
    lines.push("|---|---|---|---|---|---|---|");
    shown.forEach(function (app) {
      var a = app.i18n[LOCALE];
      var cells = [appName(app), a.matrix.platformShort, a.quick.adsShort, a.quick.syncShort, a.quick.export, a.matrix.freeShort, a.matrix.paidShort];
      lines.push("| " + cells.join(" | ") + " |");
    });
    lines.push("");
    lines.push((SH.generatedAt || "") + " · " + window.location.href);
    return lines.join("\n");
  }

  function downloadBlob(name, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    window.setTimeout(function () {
      if (a.parentNode) { a.parentNode.removeChild(a); }
      URL.revokeObjectURL(url);
    }, 800);
  }

  function downloadText(name, text, mime) {
    downloadBlob(name, new Blob([text], { type: (mime || "text/plain") + ";charset=utf-8" }));
    toast(SH.saved || "");
  }

  function shareTextFile(name, text, title, savedMsg) {
    var mime = "text/markdown";
    var file = null;
    try { file = new File([text], name, { type: mime }); } catch (e) { file = null; }
    if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: title, text: text }).then(function () {
        toast(SH.shared || "");
      }).catch(function (err) {
        if (err && err.name === "AbortError") { return; }
        downloadText(name, text, mime);
      });
      return;
    }
    downloadText(name, text, mime);
    if (savedMsg) { toast(savedMsg); }
  }

  function downloadCard() {
    var a = document.createElement("a");
    a.href = CARD_FILE;
    a.download = CARD_FILE;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    window.setTimeout(function () { if (a.parentNode) { a.parentNode.removeChild(a); } }, 400);
    toast(SH.savedCard || SH.saved || "");
  }

  function shareCard() {
    var title = SH.cardTitle || document.title;
    var text = SH.pageText || document.title;
    if (navigator.share && navigator.canShare && window.fetch) {
      window.fetch(CARD_FILE).then(function (r) {
        if (!r.ok) { throw new Error("http " + r.status); }
        return r.blob();
      }).then(function (blob) {
        var file = null;
        try { file = new File([blob], "diary-guide-summary-" + LOCALE + ".png", { type: "image/png" }); } catch (e) { file = null; }
        if (file && navigator.canShare({ files: [file] })) {
          return navigator.share({ files: [file], title: title, text: text }).then(function () {
            toast(SH.shared || "");
          }).catch(function (err) {
            if (err && err.name === "AbortError") { return; }
            downloadBlob("diary-guide-summary-" + LOCALE + ".png", blob);
            toast(SH.savedCard || SH.saved || "");
          });
        }
        downloadBlob("diary-guide-summary-" + LOCALE + ".png", blob);
        toast(SH.savedCard || SH.saved || "");
      }).catch(function () {
        downloadCard();
      });
      return;
    }
    downloadCard();
  }

  document.addEventListener("click", function (ev) {
    var btn = ev.target && ev.target.closest ? ev.target.closest("[data-action]") : null;
    if (!btn) { return; }
    var action = btn.getAttribute("data-action");
    if (action === "share-page") { sharePage(); }
    else if (action === "scroll-top") { window.scrollTo({ top: 0, behavior: "smooth" }); }
    else if (action === "view-card") { if (!btn.closest("#quiz-panel")) { viewCard(btn.getAttribute("data-id")); } }
    else if (action === "download-result") { var rt = resultLines(); if (rt) { downloadText("diary-guide-result-" + LOCALE + ".md", rt, "text/markdown"); } }
    else if (action === "share-result") { var rt2 = resultLines(); if (rt2) { shareTextFile("diary-guide-result-" + LOCALE + ".md", rt2, SH.resultTitle || document.title); } }
    else if (action === "download-compare") { downloadText("diary-guide-comparison-" + LOCALE + ".md", compareLines(), "text/markdown"); }
    else if (action === "share-compare") { shareTextFile("diary-guide-comparison-" + LOCALE + ".md", compareLines(), SH.compareTitle || document.title); }
    else if (action === "download-card") { downloadCard(); }
    else if (action === "share-card") { shareCard(); }
  });

  /* ---------------- v6: 히어로 카드 · 하루 타임라인 · 다크 플로팅 필바 ---------------- */
  var V6 = L.v6 || {};

  function countByKind(kind) {
    if (kind === "noAds") { return APPS.filter(function (a) { return !!(a.flags && a.flags.noAds); }).length; }
    if (kind === "autoSync") { return APPS.filter(function (a) { return !!(a.flags && a.flags.autoSync); }).length; }
    if (kind === "pcweb") { return APPS.filter(hasPcWeb).length; }
    return 0;
  }

  function renderHeroCard() {
    var hc = V6.heroCard || {};
    var week = document.getElementById("hero-week");
    if (week && hc.week) {
      clear(week);
      hc.week.forEach(function (label, i) {
        var active = i === hc.week.length - 1;
        week.appendChild(el("div", { className: "week-day" + (active ? " is-active" : "") }, [
          el("span", { className: "week-date", text: String(14 + i) }),
          el("span", { className: "week-label", text: label })
        ]));
      });
    }
    var metrics = document.getElementById("hero-metrics");
    if (metrics && hc.metrics) {
      clear(metrics);
      var total = APPS.length || 8;
      hc.metrics.forEach(function (m) {
        var n = countByKind(m.kind);
        var pct = Math.round((n / total) * 100);
        var cell = el("div", { className: "hc-metric tone-" + (m.tone || "purple") }, [
          el("div", { className: "hc-metric-top" }, [
            el("span", { className: "hc-metric-label", text: m.label }),
            el("span", { className: "hc-metric-val", text: n + "/" + total })
          ]),
          el("span", { className: "hc-bar" }, [el("i")])
        ]);
        var bar = cell.querySelector(".hc-bar i");
        if (bar) { bar.style.width = pct + "%"; }
        metrics.appendChild(cell);
      });
    }
    var tl = document.getElementById("hero-timeline");
    if (tl && hc.timeline) {
      clear(tl);
      hc.timeline.forEach(function (row) {
        tl.appendChild(el("div", { className: "hc-tl" }, [
          el("span", { className: "hc-tl-time", text: row.time }),
          el("span", { className: "hc-tl-dot" }),
          el("span", { className: "hc-tl-text", text: row.text }),
          el("span", { className: "hc-tl-plus", text: "+" })
        ]));
      });
    }
  }

  var TL_ICONS = {
    mood: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.4 2.2 2 3.5 2s2.5-.6 3.5-2"/><path d="M9 9.6h.01M15 9.6h.01"/></svg>',
    photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M4.5 17l4.6-4.3 3.4 3 2.6-2.3 4.4 4"/></svg>',
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l4.2-1 10.4-10.4a2.2 2.2 0 0 0-3.1-3.1L5.1 15.9z"/><path d="M14 6.5l3.5 3.5"/></svg>',
    sync: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.6-3.5"/><path d="M4.5 4v4h4"/><path d="M4 13a8 8 0 0 0 14.6 3.5"/><path d="M19.5 20v-4h-4"/></svg>'
  };

  function renderTimeline() {
    var list = document.getElementById("day-timeline");
    var tl = V6.timeline;
    if (!list || !tl || !tl.entries) { return; }
    clear(list);
    var byId = {};
    APPS.forEach(function (a) { byId[a.id] = a; });
    tl.entries.forEach(function (row) {
      var card = el("div", { className: "tl-card" }, [
        el("span", { className: "tl-icon", "aria-hidden": "true" }),
        el("div", { className: "tl-body" }, [
          el("h3", { className: "tl-title", text: row.title }),
          el("p", { className: "tl-desc", text: row.desc })
        ])
      ]);
      card.firstChild.innerHTML = TL_ICONS[row.icon] || TL_ICONS.pen;
      var apps = el("div", { className: "tl-apps" });
      (row.apps || []).forEach(function (id) {
        if (!byId[id]) { return; }
        apps.appendChild(el("button", {
          type: "button",
          className: "tl-app",
          "data-action": "view-card",
          "data-id": id,
          "aria-label": appName(byId[id])
        }, [
          document.createTextNode(appName(byId[id])),
          el("span", { "aria-hidden": "true", text: "↗" })
        ]));
      });
      card.lastChild.appendChild(apps);
      list.appendChild(el("li", { className: "tl-item tone-" + (row.tone || "purple") }, [
        el("span", { className: "tl-time", text: row.time }),
        el("span", { className: "tl-rail", "aria-hidden": "true" }, [el("i", { className: "tl-dot" })]),
        card
      ]));
    });
  }

  function initPillNav() {
    var nav = document.getElementById("bottom-bar");
    if (!nav) { return; }
    var buttons = Array.prototype.slice.call(nav.querySelectorAll("[data-nav]"));
    function goTo(id) {
      var sec = document.getElementById(id);
      if (!sec) { return; }
      sec.scrollIntoView({ behavior: "smooth", block: "start" });
      var heading = sec.querySelector("h2, h3");
      if (heading) {
        heading.setAttribute("tabindex", "-1");
        window.setTimeout(function () { heading.focus({ preventScroll: true }); }, 380);
      }
    }
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () { goTo(btn.getAttribute("data-nav")); });
    });
    var sections = buttons.map(function (b) { return document.getElementById(b.getAttribute("data-nav")); }).filter(Boolean);
    function setCurrent(id) {
      buttons.forEach(function (b) { b.classList.toggle("is-current", b.getAttribute("data-nav") === id); });
    }
    if ("IntersectionObserver" in window && sections.length) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { setCurrent(entry.target.id); }
        });
      }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });
      sections.forEach(function (sec) { io.observe(sec); });
    }
  }

  /* ---------------- 시작 ---------------- */
  renderHeroCard();
  renderTimeline();
  initPillNav();
  buildFilters();
  buildMatrix();
  buildCards();
  buildFaq();
  buildSources();
  applyFilters();
  renderQuizQuestion();

  window.__DIARY_GUIDE__ = {
    getState: function () { return { filter: state, quiz: quizState }; },
    recommendFor: function (answers) {
      var prev = quizState.answers;
      quizState.answers = answers;
      var ranked = pickRecommendations().slice(0, 2).map(function (r) { return { id: r.app.id, score: r.score }; });
      quizState.answers = prev;
      return ranked;
    },
    resultText: function () { return resultLines(); },
    compareText: function () { return compareLines(); },
    timelineCount: function () { return (V6.timeline && V6.timeline.entries) ? V6.timeline.entries.length : 0; },
    total: APPS.length
  };
})();
