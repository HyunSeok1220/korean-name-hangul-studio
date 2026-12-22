/* 유용한 도구 허브 — 공용 유틸리티 (DOM 빌더 · 숫자 포맷 · 저장소 · 아이콘)
 * 100% 자체 구현. 외부 라이브러리 없음. */
(function () {
  "use strict";

  const SVG_ATTR = 'viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

  const ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
    grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    star: '<path d="M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 17l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    share: '<path d="M12 15V4"/><path d="M8 7.5L12 4l4 3.5"/><path d="M5 12v6.5a1.5 1.5 0 001.5 1.5h11A1.5 1.5 0 0019 18.5V12"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0014.5 4h-9A1.5 1.5 0 004 5.5v9A1.5 1.5 0 005.5 16H8"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l4.5-4.5 3.5 3.5 3-3 5 5"/>',
    download: '<path d="M12 4v11"/><path d="M7.5 11.5L12 16l4.5-4.5"/><path d="M5 19.5h14"/>',
    back: '<path d="M14 5l-7 7 7 7"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    refresh: '<path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 5v6h-6"/>',
    arrow: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
    // 도구 아이콘 21종
    loan: '<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="M3.5 10h17"/><circle cx="12" cy="14.5" r="1.6"/><path d="M6.5 14.5h1.5M16 14.5h1.5"/>',
    pay: '<rect x="4.5" y="3.5" width="15" height="17" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    percent: '<path d="M18.5 5.5l-13 13"/><circle cx="7.5" cy="7.5" r="2.4"/><circle cx="16.5" cy="16.5" r="2.4"/>',
    date: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h2.5M13.5 14H16M8 17h2.5"/>',
    textcount: '<path d="M5 6.5h14M12 6.5V19M8.5 19h7"/><path d="M4 20.5h16"/>',
    unit: '<rect x="3" y="8.5" width="18" height="7" rx="1.5"/><path d="M7 8.5v3M10.5 8.5v2M14 8.5v3M17.5 8.5v2"/>',
    qr: '<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><path d="M13.5 13.5h2v2h-2zM18 18h2v2h-2zM18 13.5h2M13.5 18v2"/>',
    color: '<path d="M12 3.5a8.5 8.5 0 000 17c1.4 0 2.3-.9 2.3-2 0-1.5-1.2-1.8-1.2-3.1 0-1 .8-1.9 2-1.9h2.2c1.7 0 3.2-1.1 3.2-3.2 0-3.8-3.8-6.8-8.5-6.8z"/><circle cx="7.8" cy="11" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/>',
    secret: '<circle cx="8" cy="15" r="3.5"/><path d="M10.5 12.5L19 4M15.5 7.5l2.5 2.5M13 10l2 2"/>',
    bmi: '<path d="M4 20a8 8 0 0116 0"/><path d="M12 20v-6M12 14l3-4"/><circle cx="12" cy="10" r="6"/>',
    menu: '<path d="M4 11h16a8 8 0 01-16 0z"/><path d="M9 7.5c0-1.5 1-1.5 1-3M12.5 7.5c0-1.5 1-1.5 1-3M16 7.5c0-1.5 1-1.5 1-3"/><path d="M8 20h8"/>',
    lotto: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 8.5l1.5 2M15.5 8.5L14 10.5M8.5 15.5l1.5-1.5M15.5 15.5L14 14"/><circle cx="12" cy="12" r="1.4"/>',
    equation: '<path d="M5 7h6M8 4v6"/><path d="M13 5l6 6M19 5l-6 6"/><path d="M5 16h6M13 16h6M13 19h6"/>',
    fraction: '<path d="M5 15c1-4 4-6 7-6s6 2 7 6"/><path d="M4 12.5h16"/><path d="M8.5 17.5l1-5M15.5 17.5l-1-5"/>',
    geometry: '<path d="M12 4l8 15H4z"/><circle cx="17" cy="17" r="3"/><path d="M12 4l5 13"/>',
    science: '<path d="M9.5 4h5M10.5 4v5.5L5 18.5a1.6 1.6 0 001.4 2.3h11.2a1.6 1.6 0 001.4-2.3L13.5 9.5V4"/><path d="M8 15h8"/><circle cx="11" cy="17.5" r=".8"/><circle cx="14.5" cy="13" r=".8"/>',
    stats: '<path d="M4 20V4"/><path d="M4 20h16"/><rect x="7" y="12" width="2.8" height="5"/><rect x="12" y="8" width="2.8" height="9"/><rect x="17" y="5" width="2.8" height="12"/>',
    tictactoe: '<path d="M9 4v16M15 4v16M4 9h16M4 15h16"/>',
    snake: '<path d="M5 7h9a3 3 0 010 6h-4a3 3 0 000 6h9"/><circle cx="17.5" cy="7" r="1.2"/>',
    maze: '<path d="M4 4h16v16H4z"/><path d="M8 4v8h4V8h4v8h-8M20 12h-4M12 20v-4"/>',
    bricks: '<rect x="4" y="6" width="6.5" height="3.5" rx=".8"/><rect x="13.5" y="6" width="6.5" height="3.5" rx=".8"/><rect x="8.5" y="11.5" width="6.5" height="3.5" rx=".8"/><path d="M6 19h12"/><circle cx="17" cy="16.5" r="1.1"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    eyeOff: '<path d="M3.5 3.5l17 17"/><path d="M10.6 6.2A9.6 9.6 0 0112 6c5 0 8.5 6 8.5 6a15.7 15.7 0 01-3.2 3.8M6.6 7.6A15.4 15.4 0 003.5 12s3.5 6 8.5 6c1.3 0 2.5-.4 3.5-.9"/><path d="M9.9 9.9a3 3 0 004.2 4.2"/>',
  };

  function icon(name, size) {
    const body = ICONS[name] || ICONS.grid;
    const s = size || 22;
    return '<svg ' + SVG_ATTR.replace('width="22" height="22"', 'width="' + s + '" height="' + s + '"') + '>' + body + "</svg>";
  }

  function h(tag, attrs) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        const v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "class") node.className = v;
        else if (k === "text") node.textContent = v;
        else if (k === "html") node.innerHTML = v;
        else if (k === "value") node.value = v;
        else if (k.slice(0, 2) === "on" && typeof v === "function") node.addEventListener(k.slice(2), v);
        else if (v === true) node.setAttribute(k, "");
        else node.setAttribute(k, v);
      });
    }
    for (let i = 2; i < arguments.length; i++) {
      const c = arguments[i];
      if (c === null || c === undefined || c === false) continue;
      if (Array.isArray(c)) {
        c.forEach(function (x) {
          if (x === null || x === undefined || x === false) return;
          node.appendChild(typeof x === "string" ? document.createTextNode(x) : x);
        });
      } else {
        node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
      }
    }
    return node;
  }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function round(v, d) {
    const p = Math.pow(10, d === undefined ? 0 : d);
    return Math.round((v + Number.EPSILON) * p) / p;
  }
  function num(v, d) {
    if (v === null || v === undefined || isNaN(v)) return "-";
    return Number(v).toLocaleString("ko-KR", { minimumFractionDigits: d || 0, maximumFractionDigits: d === undefined ? 0 : d });
  }
  function won(v) { return num(Math.round(v)) + "원"; }
  function pct(v, d) { return num(v, d === undefined ? 2 : d) + "%"; }
  function parseNum(s) {
    if (typeof s === "number") return isFinite(s) ? s : NaN;
    if (s === null || s === undefined) return NaN;
    const t = String(s).replace(/,/g, "").replace(/\s/g, "").replace(/[원%₩]/g, "");
    if (t === "" || t === "-" || t === ".") return NaN;
    const n = Number(t);
    return isFinite(n) ? n : NaN;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function todayStr(d) {
    const t = d ? new Date(d) : new Date();
    const y = t.getFullYear(), m = String(t.getMonth() + 1).padStart(2, "0"), dd = String(t.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + dd;
  }
  function parseDate(s) {
    if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const p = s.split("-").map(Number);
    const y = p[0], m = p[1], d = p[2];
    if (m < 1 || m > 12 || d < 1 || d > 31) return null;
    const dt = new Date(Date.UTC(y, m - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
    return { y: y, m: m, d: d, utc: dt.getTime(), dow: dt.getUTCDay() };
  }
  const DOW = ["일", "월", "화", "수", "목", "금", "토"];
  const DAY = 86400000;

  const storage = {
    get: function (key, def) {
      try {
        const raw = localStorage.getItem(key);
        return raw === null ? def : JSON.parse(raw);
      } catch (e) { return def; }
    },
    set: function (key, val) {
      try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
    },
    remove: function (key) { try { localStorage.removeItem(key); } catch (e) {} },
  };

  function debounce(fn, ms) {
    let t = null;
    return function () {
      const args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms || 120);
    };
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function field(labelText, inputEl, unit, hint) {
    return h("label", { class: "field" },
      h("span", { class: "f-label", text: labelText }),
      h("div", { class: "f-box" }, inputEl, unit ? h("span", { class: "f-unit", text: unit }) : null),
      hint ? h("span", { class: "f-hint", text: hint }) : null
    );
  }
  function numInput(value, attrs) {
    const a = Object.assign({ type: "number", inputmode: "decimal", class: "inp", value: value === undefined || value === null ? "" : String(value) }, attrs || {});
    return h("input", a);
  }
  function textInput(value, attrs) {
    const a = Object.assign({ type: "text", class: "inp", value: value === undefined ? "" : String(value) }, attrs || {});
    return h("input", a);
  }
  // 세그먼트 컨트롤: [{v, t}] → { el, get(), set(v) }
  function seg(options, value, onChange) {
    let cur = value;
    const btns = options.map(function (o) {
      const b = h("button", { type: "button", class: "seg-btn" + (o.v === value ? " on" : ""), text: o.t, "data-v": o.v });
      b.addEventListener("click", function () {
        if (cur === o.v) return;
        cur = o.v;
        btns.forEach(function (x) { x.classList.toggle("on", x.getAttribute("data-v") === cur); });
        if (onChange) onChange(cur);
      });
      return b;
    });
    const el = h("div", { class: "seg", role: "tablist" }, btns);
    return { el: el, get: function () { return cur; }, set: function (v) { cur = v; btns.forEach(function (x) { x.classList.toggle("on", x.getAttribute("data-v") === cur); }); } };
  }
  function select(options, value, onChange, attrs) {
    const s = h("select", Object.assign({ class: "inp sel" }, attrs || {}));
    options.forEach(function (o) {
      const op = h("option", { value: o.v, text: o.t });
      if (String(o.v) === String(value)) op.selected = true;
      s.appendChild(op);
    });
    if (onChange) s.addEventListener("change", function () { onChange(s.value); });
    return s;
  }
  // 칩 그룹: options [{v,t}], multi=false → { el, get(), set(v) }
  function chips(options, value, onChange, opts) {
    opts = opts || {};
    let cur = opts.multi ? (Array.isArray(value) ? value.slice() : []) : value;
    const btns = options.map(function (o) {
      const on = opts.multi ? cur.indexOf(o.v) >= 0 : cur === o.v;
      const b = h("button", { type: "button", class: "chip" + (on ? " on" : ""), text: o.t, "data-v": o.v, "aria-pressed": on ? "true" : "false" });
      b.addEventListener("click", function () {
        if (opts.multi) {
          const i = cur.indexOf(o.v);
          if (i >= 0) cur.splice(i, 1); else cur.push(o.v);
          b.classList.toggle("on", cur.indexOf(o.v) >= 0);
          b.setAttribute("aria-pressed", cur.indexOf(o.v) >= 0 ? "true" : "false");
        } else {
          cur = o.v;
          btns.forEach(function (x) { const on2 = x.getAttribute("data-v") === cur; x.classList.toggle("on", on2); x.setAttribute("aria-pressed", on2 ? "true" : "false"); });
        }
        if (onChange) onChange(opts.multi ? cur.slice() : cur);
      });
      return b;
    });
    const el = h("div", { class: "chips" + (opts.multi ? " multi" : "") }, btns);
    return { el: el, get: function () { return opts.multi ? cur.slice() : cur; }, set: function (v) {
      cur = opts.multi ? v.slice() : v;
      btns.forEach(function (b) {
        const dv = b.getAttribute("data-v");
        const on = opts.multi ? cur.indexOf(dv) >= 0 : dv === cur;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
    } };
  }

  window.Tools = window.Tools || { list: [], register: function (def) { this.list.push(def); } };
  window.UT = {
    ICONS: ICONS, icon: icon, h: h, $: $, $$: $$,
    field: field, numInput: numInput, textInput: textInput, seg: seg, select: select, chips: chips,
    round: round, num: num, won: won, pct: pct, parseNum: parseNum, clamp: clamp,
    todayStr: todayStr, parseDate: parseDate, DOW: DOW, DAY: DAY,
    storage: storage, debounce: debounce, escapeHtml: escapeHtml,
    safeCopy: null, // 토스 브리지 등에서 덮어쓸 수 있는 클립보드 구현
  };
})();
