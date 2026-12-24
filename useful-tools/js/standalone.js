/* 유용한 도구 허브 — 단독 도구 페이지(tools/{slug}/) & 용도별 묶음 페이지(packs/{slug}/) 셸
 * 허브의 도구 정의(Tools.list)와 공용 유틸(UT)을 그대로 재사용해요. 100% 자체 구현. */
(function () {
  "use strict";
  const U = window.UT, h = U.h, $ = U.$;
  const TP = window.ToolPacks || null;
  const CAT_NAMES = { finance: "금융·생활", doc: "문서·변환", fun: "생산성·재미", math: "수학·과학", game: "레트로 게임" };

  let mode = "tool";          // "tool" | "pack"
  let pack = null;            // pack object (pack mode)
  let currentId = null;       // current tool id
  let active = { def: null, inst: null, result: null };
  let toastTimer = null, sheetKeyHandler = null;

  function byId(id) {
    const list = window.Tools ? window.Tools.list : [];
    for (let i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function catName(id) { return CAT_NAMES[id] || id; }
  function pad2(n) { return String(n).padStart(2, "0"); }
  function metaOf(id) { return TP ? TP.metaOf(id) : { no: 0, slug: id, pack: null }; }
  function pageUrl() {
    try { return location.href.split("#")[0].split("?")[0]; } catch (e) { return ""; }
  }
  function shortUrl() {
    return pageUrl().replace(/^https?:\/\//, "").replace(/\/$/, "");
  }

  /* ───────────── 토스트 ───────────── */
  function toast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2400);
  }

  /* ───────────── 최근 사용(허브와 같은 저장소 키) ───────────── */
  function recordRecent(id) {
    try {
      let recents = U.storage.get("usefultools.v1.recents", []);
      if (!Array.isArray(recents)) recents = [];
      recents = [{ id: id, ts: Date.now() }].concat(recents.filter(function (r) { return r && r.id !== id; })).slice(0, 8);
      U.storage.set("usefultools.v1.recents", recents);
    } catch (e) {}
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
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) { /* 아래 폴백 */ }
    if (legacyCopy(text)) return true;
    openTextSheet("복사하기 — 직접 선택", text, "브라우저가 클립보드를 막고 있어요. 아래 글을 길게 눌러 전체 선택한 뒤 복사해 주세요.");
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
        let chunk = "";
        for (const ch of w) { if (g.measureText(chunk + ch).width > maxW) { lines.push(chunk); chunk = ch; } else chunk += ch; }
        cur = chunk;
      }
      if (lines.length >= maxLines) break;
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    if (lines.length === maxLines && (cur !== lines[lines.length - 1] || words.length > lines.join(" ").split(/\s+/).length)) {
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
    g.fillStyle = "#EDF5FB"; g.fillRect(0, 0, W, H);
    blob(60, 30, 520, "rgba(191,223,244,.85)");
    blob(1050, 70, 460, "rgba(207,226,198,.8)");
    blob(540, 1330, 560, "rgba(251,232,180,.7)");
    g.save();
    g.shadowColor = "rgba(54,94,130,.20)"; g.shadowBlur = 44; g.shadowOffsetY = 18;
    rr(48, 48, W - 96, H - 96, 56); g.fillStyle = "#FFFFFF"; g.fill();
    g.restore();
    g.textBaseline = "alphabetic";
    rr(96, 104, 326, 56, 28); g.fillStyle = "#E6F3FC"; g.fill();
    g.textAlign = "left"; g.fillStyle = "#2E6E9A"; g.font = "700 24px Pretendard, sans-serif";
    g.fillText("USEFUL TOOLS · NO." + pad2(metaOf(def.id).no || def.no || 0), 122, 141);
    const catTxt = catName(def.cat);
    g.font = "700 24px Pretendard, sans-serif";
    const cw = g.measureText(catTxt).width + 48;
    rr(W - 96 - cw, 104, cw, 56, 28); g.fillStyle = "#EBF4E6"; g.fill();
    g.textAlign = "right"; g.fillStyle = "#46714C";
    g.fillText(catTxt, W - 120, 141);
    g.textAlign = "left"; g.fillStyle = "#1F2B37"; g.font = "700 60px Pretendard, sans-serif";
    const titleLines = wrapLines(g, def.name, W - 192, 2);
    let y = 266;
    titleLines.forEach(function (line) { g.fillText(line, 96, y); y += 76; });
    rr(96, y - 40, 112, 12, 6); g.fillStyle = "#8CC2E6"; g.fill();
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
    g.fillStyle = "#E1EDF6"; g.fillRect(96, 1196, W - 192, 2);
    g.textAlign = "left"; g.fillStyle = "#7C8B99"; g.font = "500 22px Pretendard, sans-serif";
    g.fillText("무료 · 광고 없음 · 기기 안에서만 계산", 96, 1242);
    g.textAlign = "right"; g.fillText(mode === "pack" ? "PACK " + pad2(pack.no) : "USEFUL TOOLS", W - 96, 1242);
    g.textAlign = "left"; g.fillStyle = "#A5B4C1"; g.font = "500 20px Pretendard, sans-serif";
    g.fillText(truncateText(g, shortUrl(), W - 192), 96, 1280);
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
    lines.push("", "---", (mode === "pack" ? "용도별 묶음 · " : "단독 도구 · ") + pageUrl());
    return lines.join("\n") + "\n";
  }
  async function actCopy() {
    if (!active.result) { toast(NO_RESULT); return; }
    const ok = await copyText(shareTextOf(active.result));
    if (ok) toast("결과를 복사했어요.");
  }
  async function actPng() {
    const r = active.result, def = active.def;
    if (!r) { toast(NO_RESULT); return; }
    let blob = null;
    try { blob = r.png ? await r.png() : await drawResultCard(r, def); } catch (e) { blob = null; }
    if (!blob) { toast("이미지를 만들지 못했어요."); return; }
    const filename = "usefultools-" + def.id + "-card.png";
    if (window.UT_TOSS && typeof window.UT_TOSS.showImage === "function") {
      let url = "";
      try {
        url = await new Promise(function (resolve) {
          const fr = new FileReader();
          fr.onload = function () { resolve(String(fr.result || "")); };
          fr.onerror = function () { resolve(""); };
          fr.readAsDataURL(blob);
        });
      } catch (e) { url = ""; }
      if (!url) url = URL.createObjectURL(blob);
      openImageSheet(url, filename);
      toast("이미지를 길게 눌러 사진에 저장할 수 있어요.");
      return;
    }
    downloadBlob(blob, filename);
    toast("결과 카드 PNG를 저장했어요.");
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
  }
  async function quickShare(title, text) {
    if (window.UT_TOSS && typeof window.UT_TOSS.share === "function") {
      try { const handled = await window.UT_TOSS.share(title, text); if (handled) return; } catch (e) {}
    }
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try { await navigator.share({ title: title, text: text }); toast("공유했어요."); return; }
      catch (e) { if (e && e.name === "AbortError") return; }
    }
    openTextSheet("공유하기", text, "이 브라우저에서는 공유 API를 쓸 수 없어요. 아래 글을 복사해서 노트북·친구에게 보내 보세요.");
  }
  async function actShare() {
    if (mode === "pack") {
      if (active.result && active.def) {
        await quickShare(active.def.name + " · " + pack.name, shareTextOf(active.result) + "\n\n" + pageUrl());
      } else {
        await quickShare(pack.name + " · 유용한 도구 허브", pack.name + " — " + pack.tagline + "\n" + pageUrl());
      }
      return;
    }
    if (!active.result) { toast(NO_RESULT); return; }
    await quickShare(active.def.name + " · 유용한 도구 허브", shareTextOf(active.result) + "\n\n" + pageUrl());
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
      try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); ok = true; } } catch (e) {}
      if (!ok) ok = legacyCopy(text);
      ta.focus(); ta.select();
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
    setTimeout(function () { try { ta.focus(); ta.select(); } catch (e) {} }, 30);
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
  function openToolsSheet() {
    if (mode !== "pack" || !pack) return;
    const list = h("div", { class: "sheet-list", id: "packSheetList" });
    pack.tools.forEach(function (tid) {
      const d = byId(tid), meta = metaOf(tid);
      const on = tid === currentId;
      const b = h("button", { type: "button", class: "sheet-item" + (on ? " on" : ""), "data-id": tid },
        h("span", { text: pad2(meta.no) + " · " + d.name }), h("span", { class: "si-meta", text: on ? "사용 중" : "열기" }));
      b.addEventListener("click", function () { closeSheet(); selectPackTool(tid, true); });
      list.appendChild(b);
    });
    openSheet(h("div", null, sheetHeader(pack.name + " · " + pack.tools.length + "종"), list));
  }

  /* ───────────── 결과 카드 렌더 ───────────── */
  function renderResult() {
    const wrap = $("#resultWrap");
    if (!wrap) return;
    wrap.innerHTML = "";
    const r = active.result;
    if (!r) {
      wrap.appendChild(h("div", { class: "result-placeholder", id: "resultPlaceholder", text: "값을 입력하면 결과가 여기에 바로 나타나요." }));
      updateActionState(false);
      return;
    }
    updateActionState(true);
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
      if (r.table.rows.length > 12) card.appendChild(h("p", { class: "mini-note", text: "표는 앞 12행까지 보여요. 전체 표는 '" + (window.UT_TOSS ? "복사" : "저장") + "'로 받을 수 있어요." }));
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
  function updateActionState(enabled) {
    document.querySelectorAll(".action-btn").forEach(function (b) { b.style.opacity = enabled ? "1" : ".45"; });
  }

  /* ───────────── 도구 마운트 · 초기화 ───────────── */
  function destroyActive() {
    if (active.inst && active.inst.destroy) { try { active.inst.destroy(); } catch (e) {} }
    active.inst = null;
  }
  function mountInto(host, def) {
    destroyActive();
    const run = { def: def, inst: null, result: null };
    active = run;
    host.innerHTML = "";
    // 이전 도구가 남긴 테마 클래스(오늘 뭐 먹지 클레이) 잔여 제거 — 새 도구가 필요하면 mount에서 다시 붙입니다.
    host.classList.remove("menu-clay");
    document.body.classList.remove("menu-clay-theme");
    const api = {
      setResult: function (res) { if (active !== run) return; active.result = res || null; renderResult(); },
      toast: toast
    };
    try {
      active.inst = def.mount(host, api) || null;
    } catch (e) {
      host.appendChild(h("p", { class: "empty-note", text: "도구를 불러오다 문제가 생겼어요. 페이지를 새로고침해 주세요." }));
      if (window.console && console.error) console.error(e);
    }
    renderResult();
  }
  function resetActive() {
    if (!active.def) return;
    const host = $("#toolBody");
    if (!host) return;
    mountInto(host, active.def);
    const head = $("#toolTitle");
    try { (head || host).scrollIntoView({ block: "start", behavior: "smooth" }); } catch (e) {}
    toast("처음 상태로 되돌렸어요.");
  }

  /* ───────────── 원핸드 하단 바 ───────────── */
  function buildHandbar() {
    const row = $("#handRow");
    if (!row) return;
    row.innerHTML = "";
    row.className = "hand-row " + (mode === "pack" ? "cols-5" : "cols-6");
    const items = [];
    if (mode === "pack") {
      items.push(
        { k: "tools", t: "도구", label: "묶음 도구 목록 열기", i: "grid", fn: openToolsSheet },
        { k: "reset", t: "초기화", label: "도구 초기화", i: "refresh", fn: resetActive },
        { k: "standalone", t: "단독", label: "단독 페이지 열기", i: "arrow", href: "#" },
        { k: "hub", t: "허브", label: "전체 도구 허브로", i: "back", href: "../../index.html" },
        { k: "share", t: "공유", label: "공유하기", i: "share", fn: actShare }
      );
    } else {
      items.push(
        { k: "reset", t: "초기화", label: "도구 초기화", i: "refresh", fn: resetActive },
        { k: "copy", t: "복사", label: "결과 복사", i: "copy", fn: actCopy },
        { k: "png", t: "PNG 카드", label: "결과 카드 PNG 저장", i: "image", fn: actPng },
        { k: "file", t: "저장", label: "결과 파일 저장", i: "download", fn: actFile },
        { k: "share", t: "공유", label: "공유하기", i: "share", fn: actShare },
        { k: "hub", t: "허브", label: "전체 도구 허브로", i: "grid", href: "../../index.html" }
      );
    }
    items.forEach(function (x) {
      const inner = U.icon(x.i, 21) + "<span>" + x.t + "</span>";
      const attrs = { class: "hand-btn", "data-hand": x.k, id: "hand-" + x.k, "aria-label": x.label, html: inner };
      let el;
      if (x.href) { attrs.href = x.href; el = h("a", attrs); }
      else {
        attrs.type = "button";
        el = h("button", attrs);
        el.addEventListener("click", x.fn);
      }
      row.appendChild(el);
    });
  }

  /* ───────────── 단독 도구 페이지 ───────────── */
  function renderStandalone() {
    const toolId = document.body.getAttribute("data-ut-tool");
    const def = byId(toolId);
    if (!def) { location.replace("../../index.html"); return; }
    currentId = toolId;
    const meta = metaOf(toolId);
    const pk = meta.pack && TP ? TP.bySlug(meta.pack) : null;
    document.title = def.name + " — 무료 단독 도구 | 유용한 도구";
    const app = $("#app");
    app.innerHTML = "";
    const shell = h("div", { class: "tool-shell tool-view standalone-view" });
    shell.appendChild(h("div", { class: "standalone-top" },
      h("a", { class: "back-btn", id: "hubBack", href: "../../index.html", html: U.icon("back", 20) + "<span>전체 도구 허브</span>" }),
      pk ? h("a", { class: "link-btn", id: "packLink", href: "../../packs/" + pk.slug + "/", "data-pack": pk.slug, html: "<span>" + pk.name + " 묶음 " + pk.tools.length + "종</span>" + U.icon("arrow", 16) }) : null
    ));
    shell.appendChild(h("header", { class: "tool-head" },
      h("span", { class: "eyebrow", text: "NO." + pad2(meta.no) + " · " + catName(def.cat) + " · 단독 도구" }),
      h("h1", { class: "tool-title", id: "toolTitle", text: def.name }),
      h("p", { class: "tool-sub", id: "toolSub", text: def.sub })
    ));
    const toolBody = h("div", { class: "tool-body", id: "toolBody" });
    const resultWrap = h("div", { id: "resultWrap" });
    shell.appendChild(toolBody);
    shell.appendChild(resultWrap);
    app.appendChild(shell);
    buildHandbar();
    mountInto(toolBody, def);
    recordRecent(toolId);
  }

  /* ───────────── 용도별 묶음 페이지 ───────────── */
  function packHashTool() {
    const m = (location.hash || "").match(/^#\/tool\/([a-z0-9-]+)/);
    return m && pack && pack.tools.indexOf(m[1]) >= 0 ? m[1] : null;
  }
  function selectPackTool(id, writeHash) {
    if (!pack || pack.tools.indexOf(id) < 0) id = pack.tools[0];
    const def = byId(id);
    if (!def) return;
    currentId = id;
    const meta = metaOf(id);
    document.title = def.name + " · " + pack.name + " 묶음 " + pack.tools.length + "종 | 유용한 도구";
    document.querySelectorAll("#packTabs .pack-tab").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-id") === id ? "true" : "false");
    });
    const eb = $("#packToolEyebrow");
    if (eb) eb.textContent = "NO." + pad2(meta.no) + " · " + catName(def.cat) + " · " + pack.name;
    const tt = $("#toolTitle"); if (tt) tt.textContent = def.name;
    const ts = $("#toolSub"); if (ts) ts.textContent = def.sub;
    const sl = $("#standaloneLink");
    if (sl) sl.setAttribute("href", "../../tools/" + meta.slug + "/");
    const hs = $("#hand-standalone"); if (hs) hs.setAttribute("href", "../../tools/" + meta.slug + "/");
    const host = $("#toolBody");
    if (host) mountInto(host, def);
    recordRecent(id);
    if (writeHash) {
      const target = "#/tool/" + id;
      if (location.hash !== target) { try { history.replaceState(null, "", target); } catch (e) { location.hash = target; } }
    }
  }
  function renderPack() {
    const slug = document.body.getAttribute("data-ut-pack");
    pack = TP ? TP.bySlug(slug) : null;
    if (!pack) { location.replace("../../index.html"); return; }
    document.title = pack.name + " — 용도별 묶음 " + pack.tools.length + "종 | 유용한 도구";
    const app = $("#app");
    app.innerHTML = "";
    const shell = h("div", { class: "shell pack-shell" });

    shell.appendChild(h("header", { class: "masthead pack-mast" },
      h("div", { class: "mast-rule" }),
      h("div", { class: "mast-top" },
        h("span", { class: "eyebrow", text: "PACK " + pad2(pack.no) + " · " + pack.en }),
        h("span", { class: "mast-right", text: "무료 · 광고 없음 · 가입 없음" })
      ),
      h("h1", { class: "mast-title", html: pack.title }),
      h("p", { class: "mast-lede", text: pack.lede }),
      h("div", { class: "mast-stats" },
        h("div", { class: "mast-stat" }, h("strong", { text: String(pack.tools.length) }), h("span", { text: "무료 도구" })),
        h("div", { class: "mast-stat" }, h("strong", { text: pad2(pack.no) + " / 05" }), h("span", { text: "묶음 번호" })),
        h("div", { class: "mast-stat" }, h("strong", { text: "0" }), h("span", { text: "광고 · 로그인" }))
      )
    ));

    const tabs = h("nav", { class: "pack-tabs", id: "packTabs", "aria-label": pack.name + " 도구 전환" });
    pack.tools.forEach(function (tid) {
      const d = byId(tid), meta = metaOf(tid);
      if (!d) return;
      const b = h("button", { type: "button", class: "pack-tab", "data-id": tid, "aria-pressed": "false" },
        h("span", { class: "pt-no", text: pad2(meta.no) }), h("span", { text: d.name }));
      b.addEventListener("click", function () { selectPackTool(tid, true); });
      tabs.appendChild(b);
    });
    shell.appendChild(tabs);

    const section = h("section", { class: "pack-tool", id: "packTool", "aria-label": "도구 작업 영역" });
    section.appendChild(h("header", { class: "tool-head" },
      h("span", { class: "eyebrow", id: "packToolEyebrow", text: "" }),
      h("div", { class: "tool-head-row" },
        h("h2", { class: "tool-title", id: "toolTitle", text: "" }),
        h("a", { class: "tool-standalone", id: "standaloneLink", href: "#", html: "<span>단독 페이지</span>" + U.icon("arrow", 15) })
      ),
      h("p", { class: "tool-sub", id: "toolSub", text: "" })
    ));
    const toolBody = h("div", { class: "tool-body", id: "toolBody" });
    const resultWrap = h("div", { id: "resultWrap" });
    section.appendChild(toolBody);
    section.appendChild(resultWrap);

    const isToss = !!window.UT_TOSS;
    const defs = [
      { a: "copy", t: "복사", i: "copy", fn: actCopy },
      { a: "png", t: isToss ? "이미지" : "카드 저장", i: "image", fn: actPng },
      { a: "file", t: "파일 저장", i: "download", fn: actFile },
      { a: "share", t: "공유", i: "share", fn: actShare }
    ].filter(function (d) { return !(isToss && d.a === "file"); });
    const actionBar = h("div", { class: "action-bar" + (defs.length === 3 ? " three" : ""), id: "actionBar", role: "toolbar", "aria-label": "결과 저장 · 공유" });
    defs.forEach(function (d) {
      const b = h("button", { type: "button", class: "action-btn", id: "act-" + d.a, "data-act": d.a, "aria-label": d.t, html: U.icon(d.i, 19) + "<span>" + d.t + "</span>" });
      b.addEventListener("click", d.fn);
      actionBar.appendChild(b);
    });
    section.appendChild(actionBar);
    shell.appendChild(section);

    app.appendChild(shell);
    buildHandbar();
    const first = packHashTool() || pack.tools[0];
    selectPackTool(first, false);
  }

  function onPackHash() {
    if (mode !== "pack" || !pack) return;
    const id = packHashTool();
    if (id && id !== currentId) selectPackTool(id, false);
  }

  function boot() {
    mode = document.body.getAttribute("data-ut-mode") === "pack" ? "pack" : "tool";
    if (mode === "pack") {
      renderPack();
      window.addEventListener("hashchange", onPackHash);
    } else {
      renderStandalone();
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
