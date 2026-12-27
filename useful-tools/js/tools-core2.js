/* 유용한 도구 허브 — 1단계 코어 (7~12): QR·바코드 · 색상·대비 · 암호·UUID · BMI·BMR · 메뉴 추천 · 로또 */
(function () {
  "use strict";
  const U = window.UT, h = U.h, T = window.Tools;

  function canvasToBlob(canvas) {
    return new Promise(function (resolve) {
      if (canvas.toBlob) canvas.toBlob(function (b) { resolve(b); }, "image/png");
      else resolve(null);
    });
  }

  /* ───────────────────────── 07. QR 코드 & 바코드 생성기 ───────────────────────── */
  T.register({
    id: "qr", cat: "doc", icon: "qr",
    name: "QR 코드 & 바코드 생성기",
    sub: "URL·텍스트 → QR 코드, 영문·숫자 → Code 128 바코드. 이미지 저장까지",
    kw: ["QR", "큐알", "바코드", "Code128", "코드", "링크", "공유", "생성기", "이미지"],
    mount: function (root, api) {
      const seg = U.seg([{ v: "qr", t: "QR 코드" }, { v: "bar", t: "바코드 (Code 128)" }], "qr", function () { sync(); calc(); });
      const ta = h("textarea", { class: "inp area", id: "qr-text", rows: "3", placeholder: "URL이나 텍스트를 입력하세요 (예: https://example.com)", "aria-label": "QR 코드에 담을 내용" });
      ta.value = "https://hyunseok1220.github.io/korean-name-hangul-studio/useful-tools/";
      const ecc = U.chips([{ v: "M", t: "오류 보정 M (표준)" }, { v: "L", t: "오류 보정 L (용량 우선)" }], "M", calc);
      const qrBox = h("div", { class: "qr-box" }, h("span", { class: "f-label", text: "QR 코드" }), ecc.el);
      const barBox = h("div", { class: "qr-box" }, h("span", { class: "f-label", text: "바코드 (Code 128, 영문·숫자·기호)" }));
      const barNote = h("p", { class: "mini-note", text: "바코드는 ASCII 문자(영문·숫자·기호)만 지원해요. 한글은 QR 코드를 이용해 주세요." });
      const stage = h("div", { class: "code-stage", id: "qr-stage", "aria-live": "polite" });
      const msg = h("p", { class: "mini-note", id: "qr-msg" });

      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "종류" }), seg.el));
      root.appendChild(U.field("담을 내용", ta));
      root.appendChild(qrBox);
      root.appendChild(barBox);
      root.appendChild(barNote);
      root.appendChild(stage);
      root.appendChild(msg);
      ta.addEventListener("input", U.debounce(calc, 140));

      let current = null;

      function sync() {
        const isQr = seg.get() === "qr";
        qrBox.hidden = !isQr;
        barBox.hidden = isQr;
        barNote.hidden = isQr;
      }

      function drawQrPng(qr, content) {
        const W = 1080, H = 1350;
        const c = document.createElement("canvas"); c.width = W; c.height = H;
        const g = c.getContext("2d");
        g.fillStyle = "#FAF7F0"; g.fillRect(0, 0, W, H);
        g.fillStyle = "#DCD3C1"; g.fillRect(84, 96, W - 168, 2);
        g.fillStyle = "#B4552E"; g.font = "600 26px Pretendard, sans-serif";
        g.fillText("USEFUL TOOLS · QR CODE", 84, 150);
        g.fillStyle = "#1B3A31"; g.font = "900 58px 'Noto Serif KR', serif";
        g.fillText("QR 코드", 84, 236);
        g.fillStyle = "#B4552E"; g.fillRect(84, 264, 96, 8);
        // 흰 카드 + QR
        const box = 820, bx = (W - box) / 2, by = 320;
        g.fillStyle = "#FFFFFF"; g.fillRect(bx, by, box, box);
        const n = qr.size + 8, mod = Math.floor(box / n), qrPx = mod * n;
        const ox = bx + Math.floor((box - qrPx) / 2), oy = by + Math.floor((box - qrPx) / 2);
        g.fillStyle = "#000000";
        for (let y = 0; y < qr.size; y++) {
          for (let x = 0; x < qr.size; x++) {
            if (qr.modules[y][x]) g.fillRect(ox + (x + 4) * mod, oy + (y + 4) * mod, mod, mod);
          }
        }
        g.fillStyle = "#736B5E"; g.font = "400 24px Pretendard, sans-serif"; g.textAlign = "center";
        let preview = content.length > 56 ? content.slice(0, 55) + "…" : content;
        g.fillText(preview, W / 2, 1200);
        g.fillStyle = "#DCD3C1"; g.fillRect(84, 1246, W - 168, 2);
        g.fillStyle = "#736B5E"; g.font = "500 22px Pretendard, sans-serif";
        g.fillText("무료 · 광고 없음 · 브라우저에서 바로 생성", W / 2, 1298);
        return canvasToBlob(c);
      }

      function drawBarPng(bc) {
        const quiet = 10, modW = 3, hpx = 220;
        const W = (bc.width + quiet * 2) * modW, H = hpx + 150;
        const c = document.createElement("canvas"); c.width = W; c.height = H;
        const g = c.getContext("2d");
        g.fillStyle = "#FFFDF8"; g.fillRect(0, 0, W, H);
        g.fillStyle = "#1B3A31";
        bc.bars.forEach(function (b) { g.fillRect((b[0] + quiet) * modW, 30, (b[1] - b[0]) * modW, hpx); });
        g.font = "600 " + Math.max(22, Math.round(W / (bc.text.length * 0.95 + 4))) + "px Pretendard, sans-serif";
        g.textAlign = "center";
        g.fillText(bc.text, W / 2, H - 36);
        return canvasToBlob(c);
      }

      function calc() {
        const content = ta.value;
        stage.innerHTML = "";
        if (!content.trim()) {
          stage.appendChild(h("p", { class: "empty-note", text: "내용을 입력하면 QR 코드나 바코드가 바로 만들어져요." }));
          msg.textContent = "";
          current = null; api.setResult(null);
          return;
        }
        if (seg.get() === "qr") {
          try {
            const q = window.QRKit.encode(content, ecc.get());
            const svg = window.QRKit.svg(q, { px: 8, quiet: 4 });
            stage.innerHTML = svg;
            const dim = (q.size + 8) * 8;
            stage.firstChild.style.width = "min(290px, 100%)";
            stage.firstChild.style.height = "auto";
            stage.firstChild.setAttribute("width", "100%");
            const svgFile = window.QRKit.svg(q, { px: 10, quiet: 4 });
            msg.textContent = "버전 " + q.version + " · " + q.size + "×" + q.size + " 모듈 · 오류 보정 " + q.ecl + " · 내용 " + U.num(q.bytes) + "바이트";
            current = {
              q: q, content: content,
              result: {
                bigLabel: "QR 코드 생성 완료",
                big: "버전 " + q.version + " · " + q.size + "×" + q.size,
                rows: [
                  { label: "담긴 내용", value: content.length > 60 ? content.slice(0, 60) + "…" : content },
                  { label: "내용 크기", value: U.num(q.bytes) + "바이트" },
                  { label: "오류 보정", value: q.ecl + " (" + (q.ecl === "M" ? "약 15%" : "약 7%") + " 복원)" },
                  { label: "마스크 패턴", value: String(q.mask) },
                ],
                text: "[QR 코드]\n" + content + "\n버전 " + q.version + " · " + q.size + "×" + q.size + " · 오류 보정 " + q.ecl,
                note: "'카드 저장'으로 QR PNG 이미지를, '파일 저장'으로 SVG를 받아요. 휴대폰 카메라로 바로 인식돼요.",
                png: function () { return drawQrPng(q, content); },
                file: { name: "qr-code.svg", mime: "image/svg+xml", content: svgFile },
              },
            };
            api.setResult(current.result);
          } catch (e) {
            const flen = new TextEncoder().encode(content).length;
            stage.appendChild(h("p", { class: "empty-note", text: "내용이 너무 길어 QR 버전 10(최대 약 270바이트)으로는 담을 수 없어요. 현재 " + flen + "바이트 — 내용을 줄이거나 오류 보정 L을 골라 주세요." }));
            msg.textContent = "";
            current = null; api.setResult(null);
          }
        } else {
          try {
            const bc = window.QRKit.encodeCode128(content);
            const svg = window.QRKit.barcodeSvg(bc, { modW: 2 });
            stage.innerHTML = svg;
            stage.firstChild.style.width = "min(100%, 520px)";
            stage.firstChild.style.height = "auto";
            const svgFile = window.QRKit.barcodeSvg(bc, { modW: 4 });
            msg.textContent = "Code 128B · " + content.length + "자 · 체크숫자 " + bc.checksum + " · " + bc.width + " 모듈";
            current = {
              bc: bc, content: content,
              result: {
                bigLabel: "Code 128 바코드 생성 완료",
                big: bc.width + " 모듈",
                rows: [
                  { label: "담긴 내용", value: content },
                  { label: "인코딩", value: "Code 128B (ASCII)" },
                  { label: "체크숫자", value: String(bc.checksum) },
                  { label: "글자 수", value: content.length + "자" },
                ],
                text: "[Code 128 바코드]\n" + content + "\n체크숫자 " + bc.checksum + " · " + bc.width + " 모듈",
                note: "'카드 저장'으로 바코드 PNG를, '파일 저장'으로 SVG를 받아요.",
                png: function () { return drawBarPng(bc); },
                file: { name: "barcode-code128.svg", mime: "image/svg+xml", content: svgFile },
              },
            };
            api.setResult(current.result);
          } catch (e) {
            const code = e && e.message;
            const m = code === "NON_ASCII" ? "바코드는 영문·숫자·기호(ASCII)만 담을 수 있어요. 한글·이모지는 QR 코드를 이용해 주세요."
              : code === "EMPTY" ? "내용을 입력하세요."
              : code === "TOO_LONG" ? "바코드는 60자 이하까지 만들 수 있어요."
              : "바코드를 만들 수 없는 내용이에요.";
            stage.appendChild(h("p", { class: "empty-note", text: m }));
            msg.textContent = "";
            current = null; api.setResult(null);
          }
        }
      }
      sync();
      calc();
    },
  });

  /* ───────────────────────── 08. 색상 변환기 & 접근성 대비 검사기 ───────────────────────── */
  T.register({
    id: "color", cat: "doc", icon: "color",
    name: "색상 변환기 & 대비 검사기",
    sub: "HEX·RGB·HSL 상호 변환 + WCAG 2.1 명도 대비(AA/AAA) 판정",
    kw: ["색상", "컬러", "HEX", "RGB", "HSL", "대비", "명도", "접근성", "WCAG", "AA", "AAA", "디자인"],
    mount: function (root, api) {
      function hexToRgb(hex) {
        let s = String(hex || "").trim().replace(/^#/, "");
        if (/^[0-9a-fA-F]{3}$/.test(s)) s = s.split("").map(function (c) { return c + c; }).join("");
        if (!/^[0-9a-fA-F]{6}$/.test(s)) return null;
        return { r: parseInt(s.slice(0, 2), 16), g: parseInt(s.slice(2, 4), 16), b: parseInt(s.slice(4, 6), 16) };
      }
      function rgbToHex(r, g, b) {
        return "#" + [r, g, b].map(function (v) { return Math.round(U.clamp(v, 0, 255)).toString(16).padStart(2, "0"); }).join("").toUpperCase();
      }
      function rgbToHsl(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        let hh = 0, ss = 0; const l = (max + min) / 2;
        const d = max - min;
        if (d !== 0) {
          ss = l > 0.5 ? d / (2 - max - min) : d / (max + min);
          if (max === r) hh = ((g - b) / d + (g < b ? 6 : 0)) / 6;
          else if (max === g) hh = ((b - r) / d + 2) / 6;
          else hh = ((r - g) / d + 4) / 6;
        }
        return { h: Math.round(hh * 360), s: Math.round(ss * 100), l: Math.round(l * 100) };
      }
      function lum(c) {
        const f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
        return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
      }
      function contrast(a, b) {
        const la = lum(a), lb = lum(b);
        return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
      }

      const hexIn = U.textInput("#1B3A31", { id: "col-hex", maxlength: "7", class: "inp mono", autocomplete: "off", spellcheck: "false" });
      const pick = h("input", { type: "color", class: "swatch", id: "col-pick", value: "#1b3a31", "aria-label": "색상 선택" });
      const fgHex = U.textInput("#1B3A31", { id: "col-fg", maxlength: "7", class: "inp mono", autocomplete: "off", spellcheck: "false" });
      const fgPick = h("input", { type: "color", class: "swatch", id: "col-fgpick", value: "#1b3a31", "aria-label": "전경색 선택" });
      const bgHex = U.textInput("#FAF7F0", { id: "col-bg", maxlength: "7", class: "inp mono", autocomplete: "off", spellcheck: "false" });
      const bgPick = h("input", { type: "color", class: "swatch", id: "col-bgpick", value: "#faf7f0", "aria-label": "배경색 선택" });
      const preview = h("div", { class: "contrast-preview", id: "col-preview" },
        h("span", { class: "cp-big", text: "가나다 Aa 123" }),
        h("span", { class: "cp-small", text: "본문 텍스트 예시 — 한 손으로 읽기 쉬운지 확인해 보세요." })
      );
      const msg = h("p", { class: "mini-note", id: "col-msg", text: "" });

      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "색상 변환 (HEX · RGB · HSL)" }),
        h("div", { class: "color-row" }, pick, hexIn)));
      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "접근성 대비 검사 (전경 / 배경)" }),
        h("div", { class: "color-row" }, fgPick, fgHex, bgPick, bgHex)));
      root.appendChild(preview);
      root.appendChild(msg);

      function syncPair(hexEl, pickEl) {
        hexEl.addEventListener("input", function () {
          const c = hexToRgb(hexEl.value);
          if (c) pickEl.value = rgbToHex(c.r, c.g, c.b).toLowerCase();
          calc();
        });
        pickEl.addEventListener("input", function () {
          hexEl.value = pickEl.value.toUpperCase();
          calc();
        });
      }
      syncPair(hexIn, pick);
      syncPair(fgHex, fgPick);
      syncPair(bgHex, bgPick);

      function calc() {
        const c = hexToRgb(hexIn.value), fg = hexToRgb(fgHex.value), bg = hexToRgb(bgHex.value);
        if (!c || !fg || !bg) {
          msg.textContent = "HEX는 #RGB 또는 #RRGGBB 형식으로 입력해 주세요 (예: #1B3A31).";
          api.setResult(null);
          return;
        }
        const hex = rgbToHex(c.r, c.g, c.b), hsl = rgbToHsl(c.r, c.g, c.b);
        const ratio = contrast(fg, bg);
        const r2 = Math.round(ratio * 100) / 100;
        const pv = preview.style;
        pv.color = rgbToHex(fg.r, fg.g, fg.b);
        pv.background = rgbToHex(bg.r, bg.g, bg.b);
        const pass = function (min) { return r2 >= min ? "통과 ✓" : "미달 ✗"; };
        const level = r2 >= 7 ? "AAA (본문)" : r2 >= 4.5 ? "AA (본문)" : r2 >= 3 ? "AA (큰 글씨·UI)" : "미달";
        msg.textContent = "WCAG 2.1 명도 대비 기준으로 판정했어요.";
        const rows = [
          { label: "HEX", value: hex },
          { label: "RGB", value: "rgb(" + c.r + ", " + c.g + ", " + c.b + ")" },
          { label: "HSL", value: "hsl(" + hsl.h + ", " + hsl.s + "%, " + hsl.l + "%)" },
          { label: "전경 / 배경", value: rgbToHex(fg.r, fg.g, fg.b) + " / " + rgbToHex(bg.r, bg.g, bg.b) },
          { label: "대비 판정", value: level },
          { label: "AA 본문 (4.5:1 이상)", value: pass(4.5) },
          { label: "AAA 본문 (7:1 이상)", value: pass(7) },
          { label: "AA 큰 글씨 (3:1 이상)", value: pass(3) },
          { label: "UI 컴포넌트 (3:1 이상)", value: pass(3) },
        ];
        const text = ["[색상 변환 & 대비 검사]", "HEX " + hex + " · RGB(" + c.r + ", " + c.g + ", " + c.b + ") · HSL(" + hsl.h + ", " + hsl.s + "%, " + hsl.l + "%)",
          "전경 " + rgbToHex(fg.r, fg.g, fg.b) + " · 배경 " + rgbToHex(bg.r, bg.g, bg.b), "명도 대비 " + r2.toFixed(2) + " : 1 — " + level,
          "AA 본문 " + pass(4.5) + " · AAA 본문 " + pass(7) + " · AA 큰 글씨 " + pass(3)].join("\n");
        api.setResult({
          bigLabel: "WCAG 2.1 명도 대비", big: r2.toFixed(2) + " : 1",
          rows: rows, text: text,
          note: "대비비는 (밝은 색 휘도 + 0.05) ÷ (어두운 색 휘도 + 0.05)로 계산해요. 본문 글씨는 4.5:1 이상(AA)을 권장해요.",
        });
      }
      calc();
    },
  });

  /* ───────────────────────── 09. 안전 암호 & UUID v4 생성기 ───────────────────────── */
  T.register({
    id: "secret", cat: "fun", icon: "secret",
    name: "안전 암호 & UUID v4 생성기",
    sub: "길이·문자 조합을 고르는 강력한 랜덤 암호 + UUID v4 대량 생성",
    kw: ["암호", "비밀번호", "패스워드", "랜덤", "UUID", "UUID v4", "보안", "강도", "생성기", "난수"],
    mount: function (root, api) {
      const SETS = {
        lower: "abcdefghijklmnopqrstuvwxyz",
        upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
        digits: "0123456789",
        symbols: "!@#$%^&*()-_=+[]{};:,.?",
      };
      const SIMILAR = "0O1lI|`'\"";
      const lenIn = h("input", { type: "range", class: "range", id: "sec-len", min: "8", max: "64", step: "1", value: "16" });
      const lenOut = h("span", { class: "range-val", id: "sec-len-val", text: "16자" });
      const opts = U.chips([
        { v: "lower", t: "소문자 a-z" }, { v: "upper", t: "대문자 A-Z" }, { v: "digits", t: "숫자 0-9" }, { v: "symbols", t: "특수문자 !@#" }, { v: "nosimilar", t: "헷갈리는 문자 제외(0·O·1·l·I)" },
      ], ["lower", "upper", "digits", "symbols"], function () { genPw(); }, { multi: true });
      const pwOut = h("div", { class: "secret-out", id: "sec-pw", "aria-live": "polite" });
      const strengthBar = h("div", { class: "meter" }, h("i", { id: "sec-meter" }));
      const strengthTxt = h("p", { class: "mini-note", id: "sec-strength" });
      const regen = h("button", { type: "button", class: "btn primary", id: "sec-regen", html: U.icon("refresh", 18) + " <span>새 암호 만들기</span>" });

      const uuidCount = U.numInput(1, { min: 1, max: 50, step: 1, id: "sec-uuid-n" });
      const uuidBtn = h("button", { type: "button", class: "btn", id: "sec-uuid-btn", html: U.icon("refresh", 18) + " <span>UUID 생성</span>" });
      const uuidOut = h("div", { class: "uuid-out", id: "sec-uuid-out", "aria-live": "polite" });

      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "암호 길이" }),
        h("div", { class: "range-row" }, lenIn, lenOut)));
      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "포함할 문자" }), opts.el));
      root.appendChild(h("div", { class: "block" }, regen));
      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "생성된 암호" }), pwOut, strengthBar, strengthTxt));

      root.appendChild(h("hr", { class: "rule" }));
      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "UUID v4 대량 생성" }),
        h("div", { class: "uuid-row" }, U.field("개수 (1~50)", uuidCount), uuidBtn)));
      root.appendChild(uuidOut);

      let password = "", uuids = [];

      function rndInt(max) {
        if (window.crypto && window.crypto.getRandomValues) {
          const limit = Math.floor(0xffffffff / max) * max;
          const arr = new Uint32Array(1);
          let v;
          do { window.crypto.getRandomValues(arr); v = arr[0]; } while (v >= limit);
          return v % max;
        }
        return Math.floor(Math.random() * max);
      }
      function shuffle(arr) {
        for (let i = arr.length - 1; i > 0; i--) { const j = rndInt(i + 1); const t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
        return arr;
      }
      function makeUuid() {
        if (window.crypto && typeof window.crypto.randomUUID === "function") {
          try { return window.crypto.randomUUID(); } catch (e) {}
        }
        const b = new Uint8Array(16);
        if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(b);
        else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
        b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
        const hx = Array.from(b).map(function (x) { return x.toString(16).padStart(2, "0"); });
        return hx.slice(0, 4).join("") + "-" + hx.slice(4, 6).join("") + "-" + hx.slice(6, 8).join("") + "-" + hx.slice(8, 10).join("") + "-" + hx.slice(10).join("");
      }

      function genPw() {
        const len = Number(lenIn.value);
        lenOut.textContent = len + "자";
        const chosen = opts.get().filter(function (k) { return k !== "nosimilar"; });
        const noSim = opts.get().indexOf("nosimilar") >= 0;
        if (!chosen.length) { opts.set(["lower", "upper", "digits", "symbols"]); }
        const active = opts.get().filter(function (k) { return k !== "nosimilar"; });
        const pools = active.map(function (k) {
          let s = SETS[k];
          if (noSim) s = s.split("").filter(function (ch) { return SIMILAR.indexOf(ch) < 0; }).join("");
          return s;
        }).filter(function (s) { return s.length > 0; });
        if (!pools.length) { password = ""; }
        else {
          const all = pools.join("");
          const chars = pools.map(function (p) { return p[rndInt(p.length)]; });
          while (chars.length < len) chars.push(all[rndInt(all.length)]);
          password = shuffle(chars.slice(0, len)).join("");
        }
        const poolSize = pools.reduce(function (a, p) { return a + p.length; }, 0);
        const entropy = password ? Math.round(len * Math.log2(poolSize)) : 0;
        pwOut.textContent = password || "문자를 하나 이상 선택하세요";
        const pctW = Math.min(100, Math.round(entropy));
        document.getElementById("sec-meter").style.width = pctW + "%";
        document.getElementById("sec-meter").className = entropy < 45 ? "weak" : entropy < 65 ? "fair" : entropy < 85 ? "good" : "strong";
        strengthTxt.textContent = password ? "엔트로피 " + entropy + "비트 · " + (entropy < 45 ? "약함" : entropy < 65 ? "보통" : entropy < 85 ? "강함" : "매우 강함") + " (문자 풀 " + poolSize + "개)" : "";
        renderResult();
      }

      function genUuids() {
        const n = U.clamp(Math.floor(U.parseNum(uuidCount.value) || 1), 1, 50);
        uuidCount.value = n;
        uuids = [];
        for (let i = 0; i < n; i++) uuids.push(makeUuid());
        uuidOut.innerHTML = "";
        uuids.forEach(function (u, i) { uuidOut.appendChild(h("code", { class: "uuid-line", text: (i + 1) + ". " + u })); });
        renderResult();
      }

      function renderResult() {
        const active = opts.get().filter(function (k) { return k !== "nosimilar"; });
        const len = Number(lenIn.value);
        const pools = active.map(function (k) {
          let s = SETS[k];
          if (opts.get().indexOf("nosimilar") >= 0) s = s.split("").filter(function (ch) { return SIMILAR.indexOf(ch) < 0; }).join("");
          return s.length;
        });
        const poolSize = pools.reduce(function (a, b) { return a + b; }, 0);
        const entropy = password ? Math.round(len * Math.log2(poolSize)) : 0;
        const rows = [
          { label: "암호 길이", value: len + "자" },
          { label: "포함 문자", value: active.map(function (k) { return { lower: "소문자", upper: "대문자", digits: "숫자", symbols: "특수문자" }[k]; }).join(", ") },
          { label: "엔트로피", value: entropy + "비트" },
          { label: "강도", value: entropy < 45 ? "약함" : entropy < 65 ? "보통" : entropy < 85 ? "강함" : "매우 강함" },
          { label: "UUID v4", value: uuids.length + "개" + (uuids[0] ? " · " + uuids[0] : "") },
        ];
        const text = ["[안전 암호 & UUID v4]", "암호: " + password, "길이 " + len + "자 · 엔트로피 " + entropy + "비트 · 강도 " + rows[3].value]
          .concat(uuids.length ? ["UUID v4 (" + uuids.length + "개):"] : [])
          .concat(uuids.map(function (u) { return u; })).join("\n");
        api.setResult({
          bigLabel: "생성된 암호 (" + len + "자)", big: password || "—",
          rows: rows, text: text,
          note: "암호는 브라우저의 암호학적 난수(crypto.getRandomValues)로 이 기기 안에서만 만들어요. 어디에도 저장·전송되지 않아요.",
        });
      }

      lenIn.addEventListener("input", genPw);
      regen.addEventListener("click", genPw);
      uuidBtn.addEventListener("click", genUuids);
      uuidCount.addEventListener("input", U.debounce(function () { if (uuids.length) genUuids(); }, 250));

      genPw();
      genUuids();
    },
  });

  /* ───────────────────────── 10. BMI & 기초대사량(BMR·TDEE) ───────────────────────── */
  T.register({
    id: "bmi", cat: "fun", icon: "bmi",
    name: "BMI & 기초대사량 계산기",
    sub: "BMI 판정, Mifflin-St Jeor 기초대사량(BMR), 활동량별 유지 칼로리(TDEE)",
    kw: ["BMI", "체질량", "비만", "기초대사량", "BMR", "TDEE", "칼로리", "다이어트", "체중", "건강"],
    mount: function (root, api) {
      const seg = U.seg([{ v: "m", t: "남성" }, { v: "f", t: "여성" }], "m", calc);
      const ageIn = U.numInput(35, { min: 1, max: 120, step: 1, id: "bmi-age" });
      const hIn = U.numInput(170, { min: 50, max: 250, step: 0.5, id: "bmi-h" });
      const wIn = U.numInput(68, { min: 10, max: 300, step: 0.1, id: "bmi-w" });
      const actSel = U.select([
        { v: "1.2", t: "거의 앉아서 지내요 (운동 없음) ×1.2" },
        { v: "1.375", t: "가볍게 운동 (주 1~3회) ×1.375" },
        { v: "1.55", t: "보통 운동 (주 3~5회) ×1.55" },
        { v: "1.725", t: "활발한 운동 (주 6~7회) ×1.725" },
        { v: "1.9", t: "매우 활발 (매일 고강도·육체노동) ×1.9" },
      ], "1.55", calc, { id: "bmi-act" });
      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "성별" }), seg.el));
      root.appendChild(h("div", { class: "form-grid" },
        U.field("나이", ageIn, "세"),
        U.field("키", hIn, "cm"),
        U.field("체중", wIn, "kg")
      ));
      root.appendChild(U.field("활동량", actSel));
      root.appendChild(h("p", { class: "mini-note", text: "BMI는 체질량지수, BMR은 Mifflin-St Jeor 공식 기준이에요." }));
      [ageIn, hIn, wIn].forEach(function (el) { el.addEventListener("input", calc); });

      function calc() {
        const male = seg.get() === "m";
        const age = U.parseNum(ageIn.value), ht = U.parseNum(hIn.value), wt = U.parseNum(wIn.value), act = Number(actSel.value);
        if (!(age >= 1 && age <= 120) || !(ht >= 50 && ht <= 250) || !(wt >= 10 && wt <= 300)) { api.setResult(null); return; }
        const m = ht / 100;
        const bmi = wt / (m * m);
        let cat;
        if (bmi < 18.5) cat = "저체중";
        else if (bmi < 23) cat = "정상";
        else if (bmi < 25) cat = "과체중";
        else if (bmi < 30) cat = "비만 1단계";
        else if (bmi < 35) cat = "비만 2단계";
        else cat = "비만 3단계 (고도)";
        const normalLo = 18.5 * m * m, normalHi = 22.9 * m * m;
        const bmr = 10 * wt + 6.25 * ht - 5 * age + (male ? 5 : -161);
        const tdee = bmr * act;
        const rows = [
          { label: "BMI 판정", value: U.num(bmi, 1) + " · " + cat },
          { label: "정상 체중 범위 (BMI 18.5~22.9)", value: U.num(normalLo, 1) + "kg ~ " + U.num(normalHi, 1) + "kg" },
          { label: "기초대사량 BMR", value: U.num(bmr) + " kcal/일" },
          { label: "유지 칼로리 TDEE", value: U.num(tdee) + " kcal/일" },
          { label: "감량 목표 (−500 kcal)", value: U.num(tdee - 500) + " kcal/일" },
          { label: "증량 목표 (+300 kcal)", value: U.num(tdee + 300) + " kcal/일" },
          { label: "BMI 계산", value: U.num(wt, 1) + " ÷ " + U.num(m * m, 2) + " = " + U.num(bmi, 1) },
        ];
        const text = ["[BMI & 기초대사량]", "키 " + U.num(ht, 1) + "cm · 체중 " + U.num(wt, 1) + "kg · " + (male ? "남성" : "여성") + " · " + U.num(age) + "세",
          "BMI " + U.num(bmi, 1) + " (" + cat + ")", "정상 체중 " + U.num(normalLo, 1) + "~" + U.num(normalHi, 1) + "kg",
          "BMR " + U.num(bmr) + " kcal · TDEE " + U.num(tdee) + " kcal", "감량 " + U.num(tdee - 500) + " kcal · 증량 " + U.num(tdee + 300) + " kcal"].join("\n");
        api.setResult({
          bigLabel: "BMI (체질량지수)", big: U.num(bmi, 1) + " · " + cat,
          rows: rows, text: text,
          note: "대한비만학회 기준(정상 18.5~22.9, 과체중 23~24.9, 비만 25 이상)으로 판정했어요. BMI는 근육량을 구분하지 못하니 참고용으로만 봐 주세요. 식단·운동은 전문가와 상의하세요.",
        });
      }
      calc();
    },
  });

  /* ───────────────────────── 11. 오늘 뭐 먹지 메뉴 추천기 (지도 비교 · 엄지척 추천 · 더치페이) ───────────────────────── */
  T.register({
    id: "menu", cat: "fun", icon: "menu",
    name: "오늘 뭐 먹지 메뉴 추천기",
    sub: "추천 메뉴 → 내 위치 확인 → 종류·조건 → 주변 가게 비교(👍 오이 추천) → 더치페이 정산",
    kw: ["메뉴", "점심", "저녁", "뭐먹지", "음식", "추천", "룰렛", "한식", "중식", "일식", "양식", "분식", "카페", "혼밥", "카카오맵", "네이버지도", "지도", "평점", "가게", "맛집", "더치페이", "정산", "계좌", "위치", "내 위치", "주변"],
    mount: function (root, api) {
      root.classList.add("menu-clay");
      document.body.classList.add("menu-clay-theme");
      function onThemeHash() { if (!document.querySelector(".menu-clay")) document.body.classList.remove("menu-clay-theme"); }
      window.addEventListener("hashchange", onThemeHash);
      const MENUS = [
        { n: "김치찌개", c: "한식", t: ["spicy", "soup"] }, { n: "된장찌개", c: "한식", t: ["soup"] },
        { n: "비빔밥", c: "한식", t: [] }, { n: "제육볶음", c: "한식", t: ["spicy", "meat"] },
        { n: "소불고기", c: "한식", t: ["meat"] }, { n: "삼계탕", c: "한식", t: ["soup", "meat"] },
        { n: "갈비탕", c: "한식", t: ["soup", "meat"] }, { n: "물냉면", c: "한식", t: ["noodle"] },
        { n: "칼국수", c: "한식", t: ["noodle", "soup", "flour"] }, { n: "순두부찌개", c: "한식", t: ["spicy", "soup"] },
        { n: "잡채밥", c: "한식", t: [] }, { n: "닭갈비", c: "한식", t: ["spicy", "meat"] },
        { n: "보쌈 정식", c: "한식", t: ["meat"] }, { n: "돌솥비빔밥", c: "한식", t: [] },
        { n: "짜장면", c: "중식", t: ["noodle", "flour"] }, { n: "짬뽕", c: "중식", t: ["spicy", "noodle", "soup", "flour"] },
        { n: "탕수육", c: "중식", t: ["meat", "flour"] }, { n: "마파두부 덮밥", c: "중식", t: ["spicy"] },
        { n: "새우볶음밥", c: "중식", t: [] }, { n: "고추잡채", c: "중식", t: ["spicy", "meat"] },
        { n: "양장피", c: "중식", t: [] }, { n: "군만두", c: "중식", t: ["meat", "flour"] },
        { n: "마라탕", c: "중식", t: ["spicy", "soup"] }, { n: "유린기", c: "중식", t: ["meat"] },
        { n: "초밥", c: "일식", t: [] }, { n: "돈코츠 라멘", c: "일식", t: ["soup", "noodle", "meat", "flour"] },
        { n: "가케우동", c: "일식", t: ["soup", "noodle", "flour"] }, { n: "돈가스", c: "일식", t: ["meat", "flour"] },
        { n: "카레라이스", c: "일식", t: ["spicy"] }, { n: "규동", c: "일식", t: ["meat"] },
        { n: "오야코동", c: "일식", t: ["meat"] }, { n: "소바", c: "일식", t: ["noodle", "flour"] },
        { n: "연어덮밥", c: "일식", t: [] }, { n: "텐동", c: "일식", t: ["flour"] },
        { n: "토마토 파스타", c: "양식", t: ["noodle", "flour"] }, { n: "페퍼로니 피자", c: "양식", t: ["meat", "flour"] },
        { n: "함박스테이크", c: "양식", t: ["meat", "flour"] }, { n: "치즈버거", c: "양식", t: ["meat", "flour"] },
        { n: "시저 샐러드", c: "양식", t: [] }, { n: "오므라이스", c: "양식", t: [] },
        { n: "버섯 리조또", c: "양식", t: [] }, { n: "크루아상 샌드위치", c: "양식", t: ["meat", "flour"] },
        { n: "그라탕", c: "양식", t: ["flour"] }, { n: "타코", c: "양식", t: ["meat", "flour"] },
        { n: "떡볶이", c: "분식", t: ["spicy"] }, { n: "참치김밥", c: "분식", t: [] },
        { n: "라면", c: "분식", t: ["spicy", "soup", "noodle", "flour"] }, { n: "모둠튀김", c: "분식", t: ["flour"] },
        { n: "순대", c: "분식", t: ["meat"] }, { n: "쫄면", c: "분식", t: ["spicy", "noodle", "flour"] },
        { n: "김치우동", c: "분식", t: ["spicy", "soup", "noodle", "flour"] }, { n: "참치마요덮밥", c: "분식", t: [] },
        { n: "치즈라볶이", c: "분식", t: ["spicy", "soup", "noodle", "flour"] }, { n: "컵밥", c: "분식", t: [] },
        { n: "아메리카노 + 케이크", c: "카페", t: ["sweet"] }, { n: "카페라떼 + 크루아상", c: "카페", t: ["flour", "sweet"] },
        { n: "브런치 토스트", c: "카페", t: ["flour"] }, { n: "베이글 + 커피", c: "카페", t: ["flour"] },
        { n: "클럽 샌드위치", c: "카페", t: ["meat", "flour"] }, { n: "리코타 팬케이크", c: "카페", t: ["flour", "sweet"] },
        { n: "와플 + 아이스크림", c: "카페", t: ["flour", "sweet"] }, { n: "아포가토", c: "카페", t: ["sweet"] },
        { n: "그릭요거트 볼", c: "카페", t: ["sweet"] }, { n: "크로플 + 커피", c: "카페", t: ["flour", "sweet"] },
        { n: "편의점 도시락", c: "혼밥", t: [] }, { n: "삼각김밥 + 컵라면", c: "혼밥", t: ["spicy", "soup", "noodle", "flour"] },
        { n: "혼밥 김치찌개 정식", c: "혼밥", t: ["spicy", "soup"] }, { n: "소고기 덮밥", c: "혼밥", t: ["meat"] },
        { n: "잔치국수 한 그릇", c: "혼밥", t: ["soup", "noodle", "flour"] }, { n: "에그 샌드위치", c: "혼밥", t: ["flour"] },
        { n: "김밥 + 라면", c: "혼밥", t: ["spicy", "soup", "noodle", "flour"] }, { n: "포장 초밥", c: "혼밥", t: [] },
        { n: "혼밥 돈가스", c: "혼밥", t: ["meat", "flour"] }, { n: "두부 조림 백반", c: "혼밥", t: [] },
        { n: "크리미 파스타", c: "혼밥", t: ["noodle", "flour"] }, { n: "혼밥 볶음밥", c: "혼밥", t: [] },
      ];
      const TAGNAME = { spicy: "매운맛", soup: "국물", noodle: "면", meat: "고기", flour: "밀가루", sweet: "단맛" };
      const EXCL_OPTS = ["spicy", "soup", "noodle", "meat", "flour"];
      const MOODS = [
        { v: "quiet", t: "조용한" }, { v: "lively", t: "활기찬" }, { v: "cozy", t: "아늑한" },
        { v: "date", t: "데이트" }, { v: "solo", t: "혼밥 편한" }, { v: "group", t: "단체 가능" },
      ];
      const MOODNAME = {}; MOODS.forEach(function (m) { MOODNAME[m.v] = m.t; });
      const PARTIES = [
        { v: "any", t: "상관없음" }, { v: "1", t: "1인" }, { v: "2", t: "2인" },
        { v: "34", t: "3~4인" }, { v: "5", t: "5인 이상" },
      ];
      const PRICES = [
        { v: "any", t: "가격 무관" }, { v: "under10", t: "1만원 이하" }, { v: "10to20", t: "1~2만원" },
        { v: "20to30", t: "2~3만원" }, { v: "over30", t: "3만원 이상" },
      ];
      const STORE_CATS = ["한식", "중식", "일식", "양식", "분식", "카페", "혼밥", "기타"];
      const LOC_KEY = "usefultools.v1.menu.loc";
      const ACC_KEY = "usefultools.v1.menu.account";
      const STORES_KEY = "usefultools.v1.menu.stores";
      const RECENT_LOC_KEY = "usefultools.v1.menu.recentLocs";
      const IS_TOSS = !!window.UT_TOSS;
      const IS_APP_WEBVIEW = (function () {
        try {
          if (/;\s*wv\)|Pickle/i.test((typeof navigator !== "undefined" && navigator.userAgent) || "")) return true;
          try { if (window.top !== window.self) return true; } catch (e) { return true; }
        } catch (e) {}
        return false;
      })();
      const MAX_STORES = 5;
      /* 지도 링크는 HTML 파일에 정적으로 적어 둔 <a href> 앵커를 그대로 옮겨 씁니다.
         피클 미니앱은 파일에 적힌 일반 <a href> 링크만 외부로 열어 주기 때문에,
         스크립트로 새로 만든 앵커 대신 정적 앵커의 href만 바꿔 끼워요. */
      const STATIC_MAP_IDS = ["menu-kakao", "menu-naver", "menu-google", "menu-route"];
      for (let smi = 0; smi < 5; smi++) {
        STATIC_MAP_IDS.push("menu-store-" + smi + "-kakao", "menu-store-" + smi + "-naver", "menu-store-" + smi + "-google");
      }
      /* 지도별 검색 결과 탭 · 선택한 가게 보기/길찾기 정적 앵커 (index.html #menu-map-links에 적어 둔 것) */
      ["menu-tab-kakao", "menu-tab-naver", "menu-tab-google",
        "menu-pick-kakao", "menu-pick-naver", "menu-pick-google",
        "menu-dir-kakao", "menu-dir-naver", "menu-dir-google"].forEach(function (id) { STATIC_MAP_IDS.push(id); });
      /* 피클 미니앱 빌드(window.UT_MINI)에서만 백엔드(api/menu-search · api/menu-directions)를 부릅니다.
         웹 정적 페이지(GitHub Pages)에는 백엔드가 없으므로 부르지 않고 지도 링크·검색어 복사로 안내해요. */
      const HAS_API = !!window.UT_MINI;
      const BANKS = ["국민", "신한", "우리", "하나", "농협", "카카오뱅크", "토스뱅크", "케이뱅크"];
      const QUICK_LOCS = ["창동역", "쌍문역", "도봉산역", "노원역", "강남역", "홍대입구역", "잠실역", "서울역"];

      /* 오프라인 좌표 사전 — 가까운 역·동네 이름 찾기용(외부 서버로 좌표를 보내지 않아요). [이름, 위도, 경도] */
      const PLACES = [
        ["창동역", 37.6563, 127.0472], ["쌍문역", 37.6486, 127.0344], ["방학역", 37.6675, 127.0432], ["도봉역", 37.6789, 127.0456],
        ["도봉산역", 37.6892, 127.0460], ["노원역", 37.6545, 127.0613], ["마들역", 37.6650, 127.0578], ["상계역", 37.6602, 127.0736],
        ["중계역", 37.6450, 127.0739], ["하계역", 37.6363, 127.0680], ["월계역", 37.6331, 127.0586], ["광운대역", 37.6236, 127.0617],
        ["석계역", 37.6147, 127.0656], ["녹천역", 37.6444, 127.0509], ["수락산역", 37.6778, 127.0555], ["수유역", 37.6379, 127.0256],
        ["미아역", 37.6265, 127.0259], ["미아사거리역", 37.6135, 127.0302], ["길음역", 37.6032, 127.0257], ["성신여대입구역", 37.5928, 127.0164],
        ["한성대입구역", 37.5884, 127.0059], ["혜화역", 37.5822, 127.0019], ["돌곶이역", 37.6106, 127.0567], ["상월곡역", 37.6063, 127.0482],
        ["월곡역", 37.6019, 127.0414], ["고려대역", 37.5905, 127.0364], ["안암역", 37.5862, 127.0292], ["보문역", 37.5853, 127.0196],
        ["창신역", 37.5794, 127.0150], ["동묘앞역", 37.5728, 127.0166], ["종로3가역", 37.5714, 126.9919], ["종각역", 37.5701, 126.9830],
        ["광화문역", 37.5716, 126.9768], ["경복궁역", 37.5758, 126.9736], ["안국역", 37.5765, 126.9856], ["을지로입구역", 37.5660, 126.9827],
        ["시청역", 37.5657, 126.9773], ["서울역", 37.5547, 126.9707], ["명동역", 37.5609, 126.9863], ["충무로역", 37.5612, 126.9941],
        ["동대문역사문화공원역", 37.5654, 127.0080], ["동대문역", 37.5714, 127.0098], ["신당역", 37.5657, 127.0180], ["약수역", 37.5544, 127.0106],
        ["금호역", 37.5478, 127.0157], ["옥수역", 37.5403, 127.0178], ["이태원역", 37.5345, 126.9946], ["한강진역", 37.5298, 127.0094],
        ["녹사평역", 37.5347, 126.9865], ["삼각지역", 37.5350, 126.9730], ["용산역", 37.5299, 126.9644], ["광장시장", 37.5700, 126.9995],
        ["남대문시장", 37.5595, 126.9775], ["인사동", 37.5744, 126.9850], ["북촌한옥마을", 37.5826, 126.9835], ["익선동", 37.5735, 126.9905],
        ["왕십리역", 37.5613, 127.0371], ["성수역", 37.5446, 127.0559], ["뚝섬역", 37.5473, 127.0475], ["서울숲역", 37.5436, 127.0446],
        ["한양대역", 37.5555, 127.0435], ["건대입구역", 37.5404, 127.0697], ["어린이대공원역", 37.5480, 127.0747], ["군자역", 37.5573, 127.0796],
        ["아차산역", 37.5517, 127.0896], ["광나루역", 37.5453, 127.1035], ["청량리역", 37.5802, 127.0469], ["제기동역", 37.5781, 127.0346],
        ["회기역", 37.5898, 127.0576], ["외대앞역", 37.5963, 127.0635], ["신이문역", 37.6019, 127.0673], ["중랑역", 37.5949, 127.0765],
        ["상봉역", 37.5968, 127.0856], ["면목역", 37.5880, 127.0874], ["망우역", 37.5995, 127.0920], ["신촌역", 37.5551, 126.9369],
        ["이대역", 37.5568, 126.9460], ["아현역", 37.5573, 126.9560], ["충정로역", 37.5597, 126.9640], ["서대문역", 37.5657, 126.9666],
        ["홍제역", 37.5889, 126.9430], ["녹번역", 37.6009, 126.9357], ["불광역", 37.6106, 126.9296], ["연신내역", 37.6199, 126.9210],
        ["구파발역", 37.6366, 126.9187], ["응암역", 37.5988, 126.9156], ["새절역", 37.5914, 126.9135], ["증산역", 37.5839, 126.9097],
        ["디지털미디어시티역", 37.5766, 126.9009], ["월드컵경기장역", 37.5698, 126.8991], ["마포구청역", 37.5637, 126.9033], ["망원역", 37.5560, 126.9100],
        ["합정역", 37.5495, 126.9139], ["홍대입구역", 37.5572, 126.9254], ["상수역", 37.5479, 126.9229], ["광흥창역", 37.5474, 126.9319],
        ["대흥역", 37.5477, 126.9422], ["공덕역", 37.5445, 126.9515], ["마포역", 37.5396, 126.9460], ["연남동", 37.5600, 126.9235],
        ["상암동", 37.5760, 126.8895], ["김포공항역", 37.5625, 126.8010], ["마곡역", 37.5603, 126.8255], ["발산역", 37.5586, 126.8376],
        ["우장산역", 37.5475, 126.8370], ["화곡역", 37.5416, 126.8400], ["까치산역", 37.5318, 126.8465], ["강서구청역", 37.5507, 126.8531],
        ["가양역", 37.5613, 126.8544], ["증미역", 37.5575, 126.8615], ["등촌역", 37.5506, 126.8650], ["염창역", 37.5469, 126.8737],
        ["신목동역", 37.5443, 126.8833], ["목동역", 37.5260, 126.8750], ["오목교역", 37.5245, 126.8827], ["여의도역", 37.5219, 126.9245],
        ["여의나루역", 37.5270, 126.9329], ["영등포구청역", 37.5249, 126.8957], ["영등포역", 37.5156, 126.9073], ["신도림역", 37.5088, 126.8912],
        ["당산역", 37.5346, 126.9025], ["구로디지털단지역", 37.4853, 126.9014], ["구로역", 37.5031, 126.8814], ["가산디지털단지역", 37.4807, 126.8827],
        ["신림역", 37.4842, 126.9296], ["노량진역", 37.5143, 126.9422], ["대방역", 37.5133, 126.9265], ["상도역", 37.5029, 126.9477],
        ["숭실대입구역", 37.4962, 126.9537], ["봉천역", 37.4824, 126.9419], ["서울대입구역", 37.4812, 126.9529], ["사당역", 37.4766, 126.9816],
        ["이수역", 37.4862, 126.9820], ["흑석역", 37.5088, 126.9636], ["서초역", 37.4917, 127.0077], ["교대역", 37.4934, 127.0142],
        ["남부터미널역", 37.4851, 127.0162], ["예술의전당", 37.4787, 127.0137], ["방배역", 37.4816, 126.9977], ["반포역", 37.5082, 126.9957],
        ["고속터미널역", 37.5048, 127.0048], ["신논현역", 37.5045, 127.0250], ["강남역", 37.4979, 127.0276], ["역삼역", 37.5006, 127.0365],
        ["선릉역", 37.5045, 127.0490], ["삼성역", 37.5089, 127.0632], ["종합운동장역", 37.5110, 127.0736], ["잠실새내역", 37.5115, 127.0863],
        ["잠실역", 37.5133, 127.1001], ["신사역", 37.5164, 127.0207], ["압구정역", 37.5271, 127.0285], ["압구정로데오역", 37.5274, 127.0407],
        ["청담역", 37.5194, 127.0531], ["강남구청역", 37.5172, 127.0410], ["학동역", 37.5143, 127.0316], ["논현역", 37.5110, 127.0214],
        ["신사동 가로수길", 37.5208, 127.0230], ["도곡역", 37.4909, 127.0553], ["대치역", 37.4946, 127.0631], ["학여울역", 37.4966, 127.0700],
        ["일원역", 37.4837, 127.0843], ["수서역", 37.4874, 127.1013], ["가락시장역", 37.4926, 127.1183], ["송파역", 37.5055, 127.1120],
        ["석촌역", 37.5054, 127.1069], ["방이역", 37.5088, 127.1260], ["오금역", 37.5027, 127.1280], ["천호역", 37.5385, 127.1235],
        ["강동역", 37.5357, 127.1324], ["길동역", 37.5378, 127.1400], ["명일역", 37.5510, 127.1438], ["고덕역", 37.5550, 127.1546],
        ["암사역", 37.5500, 127.1275], ["인천역", 37.4765, 126.6172], ["부평역", 37.4895, 126.7245], ["송도", 37.3890, 126.6430],
        ["인천시청역", 37.4570, 126.7020], ["계양역", 37.5715, 126.7355], ["부천역", 37.4843, 126.7828], ["부천시청역", 37.5046, 126.7636],
        ["수원역", 37.2658, 126.9997], ["수원인계동", 37.2635, 127.0286], ["행궁동", 37.2830, 126.9910], ["광교중앙역", 37.2887, 127.0515],
        ["판교역", 37.3947, 127.1112], ["서현역", 37.3850, 127.1236], ["정자역", 37.3670, 127.1080], ["야탑역", 37.4113, 127.1287],
        ["모란역", 37.4320, 127.1290], ["미금역", 37.3500, 127.1089], ["수지구청역", 37.3225, 127.0953], ["기흥역", 37.2755, 127.1159],
        ["동탄역", 37.2001, 127.0964], ["안양역", 37.4015, 126.9228], ["범계역", 37.3896, 126.9509], ["평촌역", 37.3943, 126.9639],
        ["안산중앙역", 37.3165, 126.8387], ["광명사거리역", 37.4793, 126.8547], ["철산역", 37.4760, 126.8679], ["의정부역", 37.7380, 127.0455],
        ["정발산역", 37.6586, 126.7746], ["대화역", 37.6765, 126.7474], ["백석역", 37.6428, 126.7895], ["주엽역", 37.6700, 126.7613],
        ["탄현역", 37.6940, 126.7613], ["원당역", 37.6530, 126.8429], ["서면역", 35.1578, 129.0594], ["부산역", 35.1152, 129.0420],
        ["남포동", 35.0980, 129.0330], ["해운대역", 35.1637, 129.1618], ["광안리", 35.1530, 129.1185], ["동래역", 35.2056, 129.0786],
        ["연산역", 35.1864, 129.0815], ["수영역", 35.1626, 129.1132], ["부산대역", 35.2300, 129.0890], ["사상역", 35.1450, 128.9810],
        ["센텀시티역", 35.1693, 129.1300], ["동성로", 35.8693, 128.5950], ["반월당역", 35.8657, 128.5930], ["대구역", 35.8760, 128.5910],
        ["동대구역", 35.8795, 128.6285], ["수성못", 35.8285, 128.6230], ["칠성시장", 35.8770, 128.6050], ["대전역", 36.3325, 127.4340],
        ["둔산동", 36.3510, 127.3780], ["유성온천역", 36.3538, 127.3410], ["광주역", 35.1656, 126.9090], ["충장로", 35.1480, 126.9170],
        ["상무지구", 35.1520, 126.8520], ["광주송정역", 35.1375, 126.7910], ["울산삼산", 35.5390, 129.3370], ["울산시청", 35.5390, 129.3110],
        ["태화강역", 35.5380, 129.3570], ["전주한옥마을", 35.8155, 127.1560], ["전주역", 35.8500, 127.1620], ["청주시청", 36.6425, 127.4890],
        ["성안길", 36.6360, 127.4880], ["천안역", 36.8107, 127.1470], ["천안시청", 36.8150, 127.1130], ["창원중앙역", 35.2375, 128.6310],
        ["창원시청", 35.2280, 128.6810], ["제주시청", 33.4996, 126.5312], ["제주공항", 33.5104, 126.4914], ["서귀포시청", 33.2541, 126.5600],
        ["제주연동", 33.4890, 126.4930], ["춘천역", 37.8846, 127.7169], ["강릉역", 37.7630, 128.8990], ["강릉안목해변", 37.7710, 128.9460],
        ["원주역", 37.3420, 127.9210], ["목포역", 34.7930, 126.3870], ["여수엑스포역", 34.7520, 127.7470], ["경주역", 35.7980, 129.1380],
        ["황리단길", 35.8350, 129.2110],
      ].filter(function (p) { return Array.isArray(p) && p.length === 3; });

      /* 주변 가게 샘플(예시) — 실제 가게가 아니며 화면에 '예시'로 표시돼요. 지도에서 찾은 실제 가게로 바꿔 주세요. */
      const SAMPLE_STORES = {
        "한식": [
          { name: "예시 · 동네 백반집", kakao: "4.5", naver: "4.7", menu: "제육볶음 10,000원, 김치찌개 9,000원", way: "역 1번 출구 도보 4분", cat: "한식", moods: ["solo", "quiet", "cozy"], feat: "반찬 리필 · 포장 가능" },
          { name: "예시 · 할머니 손맛집", kakao: "4.3", naver: "4.4", menu: "된장찌개 9,000원, 제육볶음 11,000원", way: "역 2번 출구 도보 7분", cat: "한식", moods: ["group", "cozy", "lively"], feat: "단체석 · 주차 가능" },
        ],
        "중식": [
          { name: "예시 · 골목 짜장집", kakao: "4.4", naver: "4.5", menu: "짜장면 7,000원, 짬뽕 9,000원", way: "역 1번 출구 도보 3분", cat: "중식", moods: ["solo", "group"], feat: "배달 가능" },
          { name: "예시 · 마라 전문점", kakao: "4.2", naver: "4.3", menu: "마라탕 12,000원, 꿔바로우 15,000원", way: "역 2번 출구 도보 6분", cat: "중식", moods: ["lively", "date"], feat: "맵기 조절" },
        ],
        "일식": [
          { name: "예시 · 역앞 초밥집", kakao: "4.6", naver: "4.8", menu: "초밥 10pcs 15,000원, 연어덮밥 13,000원", way: "역 1번 출구 도보 5분", cat: "일식", moods: ["date", "quiet"], feat: "점심 특선" },
          { name: "예시 · 라멘 야식집", kakao: "4.4", naver: "4.5", menu: "돈코츠 라멘 11,000원, 가케우동 9,000원", way: "역 2번 출구 도보 4분", cat: "일식", moods: ["solo", "lively"], feat: "23시까지" },
        ],
        "양식": [
          { name: "예시 · 골목 파스타집", kakao: "4.5", naver: "4.6", menu: "토마토 파스타 14,000원, 리조또 15,000원", way: "역 1번 출구 도보 6분", cat: "양식", moods: ["date", "cozy"], feat: "예약 가능" },
          { name: "예시 · 수제버거집", kakao: "4.3", naver: "4.4", menu: "치즈버거 12,000원, 감자튀김 5,000원", way: "역 2번 출구 도보 5분", cat: "양식", moods: ["lively", "solo"], feat: "포장 가능" },
        ],
        "분식": [
          { name: "예시 · 학교앞 김밥집", kakao: "4.4", naver: "4.6", menu: "참치김밥 4,500원, 라면 4,000원", way: "역 1번 출구 도보 2분", cat: "분식", moods: ["solo", "quiet"], feat: "가성비" },
          { name: "예시 · 시장 떡볶이집", kakao: "4.2", naver: "4.4", menu: "떡볶이 5,000원, 모둠튀김 6,000원", way: "역 2번 출구 도보 8분", cat: "분식", moods: ["lively", "group"], feat: "포장 가능" },
        ],
        "카페": [
          { name: "예시 · 골목 카페", kakao: "4.6", naver: "4.7", menu: "아메리카노 4,500원, 케이크 7,000원", way: "역 1번 출구 도보 3분", cat: "카페", moods: ["quiet", "date", "cozy"], feat: "와이파이 · 콘센트" },
          { name: "예시 · 브런치 카페", kakao: "4.4", naver: "4.6", menu: "브런치 토스트 12,000원, 베이글 8,000원", way: "역 2번 출구 도보 7분", cat: "카페", moods: ["date", "lively"], feat: "테라스" },
        ],
        "혼밥": [
          { name: "예시 · 1인 식당", kakao: "4.5", naver: "4.6", menu: "혼밥 돈가스 10,000원, 소고기 덮밥 11,000원", way: "역 1번 출구 도보 3분", cat: "혼밥", moods: ["solo", "quiet"], feat: "카운터석" },
          { name: "예시 · 카운터 라멘집", kakao: "4.3", naver: "4.4", menu: "돈코츠 라멘 11,000원, 규동 10,000원", way: "역 2번 출구 도보 6분", cat: "혼밥", moods: ["solo"], feat: "1인 키오스크" },
        ],
      };

      /* ── 공용 헬퍼 (복사 · 공유 · PNG 파일) ── */
      let picked = null, spinning = false, timer = null, geo = null, geoNear = null, pngModal = null;
      let stores = [{ name: "", kakao: "", naver: "", menu: "", way: "", cat: "", moods: [], feat: "", demo: false }];
      let people = 4;
      let searched = false;
      const unitState = { v: 1 };
      /* 지도별 실제 가게 검색 결과 · 선택한 가게 · 길찾기 상태 */
      const PLACE_TABS = [{ k: "kakao", t: "카카오맵" }, { k: "naver", t: "네이버지도" }, { k: "google", t: "구글맵" }];
      let placesState = null;    // { loading, error, data, active, query }
      let placesSeq = 0;
      let selectedPlace = null;  // { tab, place, key }
      let dirState = null;       // { loading, data, error, key }
      let dirSeq = 0;
      function placeKey(tab, p) { return tab + ":" + (p && (p.id || p.name)); }
      function apiGet(path) {
        if (!HAS_API || typeof fetch !== "function") return Promise.resolve(null);
        return fetch(path, { headers: { Accept: "application/json" } }).then(function (res) {
          if (!res || !res.ok) return null;
          return res.json().then(function (j) { return j; }, function () { return null; });
        }).catch(function () { return null; });
      }

      function blankStore() { return { name: "", kakao: "", naver: "", menu: "", way: "", cat: "", moods: [], feat: "", demo: false }; }
      /* HTML에 적어 둔 정적 지도 링크 앵커 보관함 — 도구를 닫을 때는 #menu-map-links로 돌려놓아요. */
      const staticMapAnchors = {};
      function grabStaticAnchor(id) {
        if (staticMapAnchors[id]) return staticMapAnchors[id];
        const dock = document.getElementById("menu-map-links");
        let el = dock ? dock.querySelector("#" + id) : null;
        if (!el) el = document.querySelector('a[data-static-map="1"]#' + id);
        if (el && el.tagName === "A") { staticMapAnchors[id] = el; return el; }
        return null;
      }
      function returnStaticAnchors() {
        const dock = document.getElementById("menu-map-links");
        if (!dock) return;
        Object.keys(staticMapAnchors).forEach(function (id) {
          const a = staticMapAnchors[id];
          if (a && a.parentNode !== dock) dock.appendChild(a);
        });
      }
      function safeTrack(name, params) {
        try { if (window.UT_TOSS && typeof window.UT_TOSS.log === "function") window.UT_TOSS.log(name, params || {}); } catch (e) {}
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
      function selectFallback(el, text) {
        if (!el) return;
        if (el.hasAttribute && el.hasAttribute("hidden")) el.hidden = false;
        el.value = text;
        try { el.focus(); el.select(); el.setSelectionRange(0, text.length); } catch (e) {}
      }
      async function copyOut(text, okMsg, fallbackEl) {
        if (window.UT_TOSS && typeof window.UT_TOSS.copy === "function") {
          try { const ok = await window.UT_TOSS.copy(text); if (ok) { api.toast(okMsg); return true; } } catch (e) {}
        }
        if (U.safeCopy) {
          try { const ok = await U.safeCopy(text); if (ok) { api.toast(okMsg); return true; } } catch (e) {}
        }
        if (legacyCopy(text)) { api.toast(okMsg); return true; }
        selectFallback(fallbackEl, text);
        api.toast("브라우저가 클립보드를 막고 있어요 — 아래 칸의 문구를 길게 눌러 복사해 주세요.");
        return false;
      }
      async function shareOut(title, text, okMsg, fallbackEl) {
        if (window.UT_TOSS && typeof window.UT_TOSS.share === "function") {
          try { const handled = await window.UT_TOSS.share(title, text); if (handled) { api.toast(okMsg); return true; } } catch (e) {}
        }
        if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
          try { await navigator.share({ title: title, text: text }); api.toast(okMsg); return true; }
          catch (e) { if (e && e.name === "AbortError") return true; }
        }
        selectFallback(fallbackEl, text);
        api.toast("공유 창을 열지 못해 문구를 전체 선택했어요 — 복사해서 보내 주세요.");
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
      function closeLocalImageModal() {
        if (pngModal && pngModal.parentNode) pngModal.parentNode.removeChild(pngModal);
        pngModal = null;
      }
      function openLocalImageModal(dataUrl) {
        closeLocalImageModal();
        const closeBtn = h("button", { type: "button", class: "btn small", id: "menuPngClose", text: "닫기" });
        pngModal = h("div", { class: "menu-modal", id: "menuPngModal", role: "dialog", "aria-modal": "true", "aria-label": "비교표 이미지" },
          h("div", { class: "menu-modal-card" },
            h("div", { class: "mm-head" }, h("h3", { text: "비교표 이미지" }), closeBtn),
            h("p", { class: "mini-note", text: "이미지를 길게 눌러 '사진에 저장'을 골라 주세요." }),
            h("img", { class: "share-poster", src: dataUrl, alt: "가게 비교표 이미지 — 길게 눌러 저장" })
          )
        );
        closeBtn.addEventListener("click", closeLocalImageModal);
        pngModal.addEventListener("click", function (e) { if (e.target === pngModal) closeLocalImageModal(); });
        document.body.appendChild(pngModal);
      }

      /* ── ① 메뉴 추천 (룰렛 + 추천 메뉴 카드) ── */
      const cat = U.chips([
        { v: "전체", t: "전체" }, { v: "한식", t: "한식" }, { v: "중식", t: "중식" }, { v: "일식", t: "일식" },
        { v: "양식", t: "양식" }, { v: "분식", t: "분식" }, { v: "카페", t: "카페" }, { v: "혼밥", t: "혼밥" },
      ], "전체", function () { renderCount(); renderQuickPicks(); renderCompare(); syncResult(); });
      const excl = U.chips(EXCL_OPTS.map(function (t) { return { v: t, t: TAGNAME[t] + " 제외" }; }), [], function () { renderCount(); renderQuickPicks(); }, { multi: true });
      const display = h("div", { class: "roulette", id: "menu-display", "aria-live": "polite" }, h("span", { class: "rq", text: "?" }));
      const spinBtn = h("button", { type: "button", class: "btn primary big", id: "menu-spin", html: U.icon("refresh", 20) + " <span>오늘의 메뉴 돌리기</span>" });
      const countEl = h("p", { class: "mini-note", id: "menu-count" });
      const quickPicksBox = h("div", { class: "qp-grid", id: "menu-quick-picks", role: "group", "aria-label": "추천 메뉴 빠른 선택" });

      /* ── ② 위치 (내 위치 확인 · 직접 입력 · 빠른/최근 지역 칩) ── */
      const savedLoc = U.storage.get(LOC_KEY, "");
      const locInput = h("input", { type: "text", class: "inp", id: "menu-loc", placeholder: "동네·역명 (예: 창동역, 도봉구, 강남역)", autocomplete: "off", "aria-label": "현재 위치 동네·역명", value: typeof savedLoc === "string" ? savedLoc : "" });
      const geoBtn = h("button", { type: "button", class: "btn small", id: "menu-geo", html: '<span class="geo-ico" aria-hidden="true">' + U.icon("pin", 18) + '</span><span id="menu-geo-label">내 위치 확인</span>' });
      const locStatus = h("p", { class: "mini-note", id: "menu-loc-status", text: "‘내 위치 확인’을 누르거나 동네·역명을 입력해 주세요. 빠른 지역 칩을 눌러도 바로 설정돼요." });
      const locChipsBox = h("div", { class: "loc-chips", id: "menu-loc-chips", role: "group", "aria-label": "빠른 지역 · 최근 검색 지역" });
      const mapBox = h("div", { class: "menu-map", id: "menu-map" });
      const menuFallback = h("textarea", { class: "inp area menu-fallback", id: "menu-fallback", readonly: true, rows: "4", "aria-label": "복사·공유할 문구", hidden: true });

      function normLoc() { return String(locInput.value || "").trim().replace(/\s+/g, " "); }
      function effectiveLoc() { return normLoc() || (geoNear ? geoNear.name : ""); }
      function mercX(lng) { return lng * 20037508.34 / 180; }
      function mercY(lat) { return Math.log(Math.tan((90 + lat) * Math.PI / 360)) * 20037508.34 / Math.PI; }
      function searchKeyword() {
        const d = picked ? picked.n : "";
        return [effectiveLoc(), d].filter(Boolean).join(" ");
      }
      function routeKeyword() {
        const top = storeRanked()[0];
        if (top) return [effectiveLoc(), top.name].filter(Boolean).join(" ");
        return searchKeyword();
      }
      function kakaoSearchUrl(kw) { return "https://map.kakao.com/link/search/" + encodeURIComponent(kw); }
      function naverSearchUrl(kw) {
        let u = "https://map.naver.com/p/search/" + encodeURIComponent(kw);
        if (geo && !normLoc()) u += "?c=" + mercX(geo.lng).toFixed(3) + "," + mercY(geo.lat).toFixed(3) + ",15,0,0,0,dh";
        return u;
      }
      function googleSearchUrl(kw) { return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(kw); }
      function extLink(id, label, url, cls, extra) {
        // 실제 URL 링크: HTML 파일에 정적으로 적어 둔 <a href="https://..."> 앵커를 그대로 옮기고
        // href만 현재 검색어(위치+메뉴/가게) URL로 바꿉니다. target="_blank"도 함께 둡니다.
        const a = id ? grabStaticAnchor(id) : null;
        if (a) {
          a.setAttribute("href", url);
          a.setAttribute("rel", "noopener noreferrer");
          a.setAttribute("target", "_blank");
          a.setAttribute("data-url", url);
          a.removeAttribute("download");
          a.className = cls || "btn";
          a.textContent = label;
          Object.keys(extra || {}).forEach(function (k) { a.setAttribute(k, String(extra[k])); });
          if (a.parentNode) a.parentNode.removeChild(a);
          return a;
        }
        const attrs = Object.assign({ class: cls || "btn", href: url, rel: "noopener noreferrer", target: "_blank", "data-url": url }, extra || {});
        if (id) attrs.id = id;
        return h("a", attrs, label);
      }
      function haversine(lat1, lng1, lat2, lng2) {
        const R = 6371000, toRad = Math.PI / 180;
        const dLat = (lat2 - lat1) * toRad, dLng = (lng2 - lng1) * toRad;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
      }
      function nearestPlace(lat, lng) {
        let best = null, bestD = Infinity;
        for (let i = 0; i < PLACES.length; i++) {
          const d = haversine(lat, lng, PLACES[i][1], PLACES[i][2]);
          if (d < bestD) { bestD = d; best = PLACES[i]; }
        }
        if (!best || bestD > 12000) return null;
        return { name: best[0], d: Math.round(bestD) };
      }
      function distShort(m) { return m < 1000 ? Math.round(m / 10) * 10 + "m" : (m / 1000).toFixed(1) + "km"; }

      /* 최근 · 빠른 지역 칩 */
      function loadRecentLocs() {
        const r = U.storage.get(RECENT_LOC_KEY, []);
        return Array.isArray(r) ? r.filter(function (x) { return typeof x === "string" && x.trim(); }).slice(0, 5) : [];
      }
      function addRecentLoc(name) {
        name = String(name || "").trim().replace(/\s+/g, " ");
        if (!name) return;
        let list = loadRecentLocs().filter(function (x) { return x !== name; });
        list.unshift(name);
        U.storage.set(RECENT_LOC_KEY, list.slice(0, 5));
        renderLocChips();
      }
      function setLoc(name, saveRecent) {
        locInput.value = name;
        U.storage.set(LOC_KEY, name);
        if (saveRecent) addRecentLoc(name);
        resetPlaces();
        renderLocChips(); renderMap(); renderCompare(); syncResult();
      }
      function renderLocChips() {
        locChipsBox.innerHTML = "";
        const recent = loadRecentLocs();
        const list = recent.concat(QUICK_LOCS.filter(function (q) { return recent.indexOf(q) < 0; })).slice(0, 10);
        const cur = normLoc();
        locChipsBox.appendChild(h("span", { class: "loc-chip-label", text: "빠른 지역" }));
        list.forEach(function (name) {
          const b = h("button", { type: "button", class: "loc-chip" + (name === cur ? " on" : ""), "data-loc": name, "aria-pressed": name === cur ? "true" : "false", text: name });
          b.addEventListener("click", function () { setLoc(name, true); api.toast("위치를 ‘" + name + "’으로 설정했어요."); });
          locChipsBox.appendChild(b);
        });
      }

      function renderMap() {
        mapBox.innerHTML = "";
        if (!picked) {
          mapBox.appendChild(h("p", { class: "mini-note", id: "menu-map-hint", text: "추천 메뉴를 고르면 카카오맵·네이버지도·구글지도에서 이 가게를 바로 찾아볼 수 있어요." }));
          return;
        }
        const kw = searchKeyword();
        const basis = normLoc() ? normLoc() + " 기준" : (geo ? (geoNear ? "내 위치 " + geoNear.name + " 기준" : "내 위치 기준 (" + geo.lat + ", " + geo.lng + ")") : "위치 미입력 — 위치를 입력하면 더 정확해요");
        mapBox.appendChild(h("div", { class: "menu-map-kw", id: "menu-map-kw" },
          h("span", { class: "f-label", text: "지도 검색어" }),
          h("strong", { id: "menu-kw-text", text: kw }),
          h("span", { class: "mm-basis", id: "menu-kw-basis", text: " · " + basis })
        ));
        const btns = h("div", { class: "menu-map-btns", id: "menu-map-btns" });
        if (IS_TOSS) {
          const ck = h("button", { type: "button", class: "btn", id: "menu-kakao", "data-query": kw, text: "카카오맵 검색어 복사" });
          const cn = h("button", { type: "button", class: "btn", id: "menu-naver", "data-query": kw, text: "네이버지도 검색어 복사" });
          const cr = h("button", { type: "button", class: "btn accent", id: "menu-route", "data-query": routeKeyword(), text: "길찾기 검색어 복사" });
          ck.addEventListener("click", function () { copyOut(kw, "카카오맵 검색어 \"" + kw + "\"를 복사했어요 — 지도 앱에 붙여넣어 주세요.", menuFallback); });
          cn.addEventListener("click", function () { copyOut(kw, "네이버지도 검색어 \"" + kw + "\"를 복사했어요 — 지도 앱에 붙여넣어 주세요.", menuFallback); });
          cr.addEventListener("click", function () { const q = routeKeyword(); copyOut(q, "길찾기 검색어 \"" + q + "\"를 복사했어요 — 지도 앱에 붙여넣어 주세요.", menuFallback); });
          btns.appendChild(ck); btns.appendChild(cn); btns.appendChild(cr);
          mapBox.appendChild(btns);
          mapBox.appendChild(h("p", { class: "mini-note", id: "menu-map-note", text: "토스 앱에서는 외부 지도 링크를 바로 열 수 없어요. 검색어를 복사한 뒤 카카오맵·네이버지도 앱 검색창에 붙여넣어 검색해 주세요." }));
        } else {
          btns.appendChild(extLink("menu-kakao", "카카오맵에서 검색", kakaoSearchUrl(kw), "btn", { "data-map": "kakao" }));
          btns.appendChild(extLink("menu-naver", "네이버지도에서 검색", naverSearchUrl(kw), "btn", { "data-map": "naver" }));
          btns.appendChild(extLink("menu-google", "구글지도에서 검색", googleSearchUrl(kw), "btn", { "data-map": "google" }));
          const copyKwBtn = h("button", { type: "button", class: "btn", id: "menu-copy-kw", "data-query": kw, text: "지도 검색어 복사" });
          copyKwBtn.addEventListener("click", function () { copyOut(kw, "지도 검색어 \"" + kw + "\"를 복사했어요 — 지도 앱에 붙여넣어 주세요.", menuFallback); });
          btns.appendChild(copyKwBtn);
          btns.appendChild(extLink("menu-route", "추천 1곳 길찾기", kakaoSearchUrl(routeKeyword()), "btn accent", { "data-map": "route" }));
          // 일반 브라우저에서만: 휴대폰 기본 지도 앱으로 바로 여는 geo: 링크(피클 미니앱은 https/tel만 열어 geo:는 넣지 않아요)
          if (!IS_APP_WEBVIEW) btns.appendChild(extLink("menu-geo-app", "기본 지도 앱으로 열기", "geo:0,0?q=" + encodeURIComponent(kw), "btn", { "data-map": "geo" }));
          mapBox.appendChild(btns);
          mapBox.appendChild(h("p", { class: "mini-note", id: "menu-map-note", text: IS_APP_WEBVIEW ? "버튼을 누르면 확인 창이 뜬 뒤 지도 앱/웹으로 연결돼요. 안 열리면 ‘지도 검색어 복사’로 복사해 지도 앱에 붙여넣어 주세요. ‘주변 가게 찾기 · 비교하기’를 누르면 지도별 실제 가게·평점·길찾기도 이 화면에 바로 나타나요." : "버튼을 누르면 지도가 열려요. 평점·메뉴판·찾아가는 방법을 확인한 뒤 아래 비교표에 적어 주세요." }));
        }
        const top = storeRanked()[0];
        const from = normLoc() || (geo ? (geoNear ? geoNear.name + " (내 위치)" : "내 위치 (" + geo.lat + ", " + geo.lng + ")") : "현재 위치 (또는 동네·역명 입력)");
        const to = top ? top.name : "지도에서 고른 가게";
        const wayText = top ? (top.way.trim() || "가게 비교표에 '찾아가는 방법'을 적으면 여기에 표시돼요.") : "가게 비교표에 '찾아가는 방법'(예: 창동역 1번 출구 도보 4분)을 적어 두면 여기에 표시돼요.";
        mapBox.appendChild(h("div", { class: "route-panel", id: "menu-route-panel" },
          h("span", { class: "f-label", text: "찾아가는 방법" }),
          h("div", { class: "route-row" }, h("span", { class: "route-k", text: "출발" }), h("span", { class: "route-v", id: "menu-route-from", text: from })),
          h("div", { class: "route-row" }, h("span", { class: "route-k", text: "도착" }), h("span", { class: "route-v", id: "menu-route-to", text: to })),
          h("div", { class: "route-row" }, h("span", { class: "route-k", text: "경로" }), h("span", { class: "route-v", id: "menu-route-way", text: wayText }))
        ));
      }
      locInput.addEventListener("input", function () {
        U.storage.set(LOC_KEY, normLoc());
        resetPlaces();
        renderLocChips();
        renderMap();
        renderCompare();
        syncResult();
      });
      locInput.addEventListener("change", function () {
        const typed = normLoc();
        if (!typed) return;
        // 칩을 누르는 순간(blur→change) 칩이 다시 그려져 탭이 씹히지 않도록 잠시 뒤에 최근 지역에 추가해요.
        setTimeout(function () {
          const r = loadRecentLocs();
          if (r.indexOf(typed) < 0 && normLoc() !== "") addRecentLoc(typed);
        }, 180);
      });
      locInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); if (normLoc()) addRecentLoc(normLoc()); locInput.blur(); } });
      geoBtn.addEventListener("click", function () {
        const geoLabel = document.getElementById("menu-geo-label");
        if (!navigator.geolocation) {
          locStatus.textContent = "이 브라우저에서는 위치 확인을 지원하지 않아요. 아래 빠른 지역 칩을 누르거나 동네·역명을 직접 입력해 주세요.";
          api.toast("위치 확인을 지원하지 않아요 — 동네·역명을 입력해 주세요");
          locInput.focus();
          return;
        }
        if (geoBtn.disabled) return;
        geoBtn.disabled = true;
        if (geoLabel) geoLabel.textContent = "위치 확인 중…";
        locStatus.textContent = "현재 위치를 확인하는 중… (권한 요청 창이 뜨면 ‘허용’을 눌러 주세요)";
        const finish = function () { geoBtn.disabled = false; if (geoLabel) geoLabel.textContent = "내 위치 확인"; };
        const onOk = function (pos) {
          finish();
          geo = { lat: Number(Number(pos.coords.latitude).toFixed(4)), lng: Number(Number(pos.coords.longitude).toFixed(4)) };
          const near = nearestPlace(geo.lat, geo.lng);
          geoNear = near;
          if (near) {
            locInput.value = near.name;
            U.storage.set(LOC_KEY, near.name);
            addRecentLoc(near.name);
            locStatus.textContent = "✓ 내 위치 확인: " + near.name + " 근처 (" + distShort(near.d) + ") — 검색 기준을 ‘" + near.name + "’으로 설정했어요. (" + geo.lat + ", " + geo.lng + ")";
            api.toast("✓ 내 위치 확인 — " + near.name + " 근처로 설정했어요");
          } else {
            locStatus.textContent = "✓ 내 위치 확인됨 (" + geo.lat + ", " + geo.lng + ") — 가까운 등록 지역을 찾지 못했어요. 동네·역명을 직접 입력해 주세요.";
            api.toast("현재 위치를 확인했어요 — 동네·역명을 직접 입력해 주세요");
            locInput.focus();
          }
          renderLocChips(); renderMap(); renderCompare(); syncResult();
        };
        const onErr = function (err) {
          finish();
          let msg = "위치를 가져오지 못했어요. 동네·역명을 직접 입력하거나 빠른 지역 칩을 눌러 주세요.";
          if (err && err.code === 1) msg = IS_APP_WEBVIEW
            ? "피클 앱 위치 권한이 꺼져 있어요. 휴대폰 [설정 → 앱 → Pickle → 권한 → 위치]를 켜거나, 아래 동네·역명·빠른 지역을 눌러 주세요."
            : "위치 권한이 꺼져 있어요. 피클 앱에서는 휴대폰 [설정 → 앱 → Pickle → 권한 → 위치]를, 브라우저에서는 주소창의 사이트 설정에서 위치를 켜거나, 아래 동네·역명·빠른 지역을 눌러 주세요.";
          else if (err && err.code === 2) msg = "위치 신호를 잡지 못했어요. 동네·역명을 입력하거나 빠른 지역 칩을 눌러 주세요.";
          else if (err && err.code === 3) msg = "위치 확인 시간이 초과됐어요. ‘내 위치 확인’을 한 번 더 누르거나 동네·역명을 직접 입력해 주세요.";
          locStatus.textContent = msg;
          api.toast(err && err.code === 1 ? "위치 권한이 꺼져 있어요 — 설정에서 켜거나 동네·역명을 눌러 주세요" : "위치를 확인하지 못했어요 — 동네·역명을 직접 입력해 주세요");
          locInput.focus();
        };
        try {
          navigator.geolocation.getCurrentPosition(onOk, onErr, { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 });
        } catch (e) { onErr(null); }
      });

      /* ── ③ 조건 필터 (인원 · 가격대 · 분위기) ── */
      const partyChips = U.chips(PARTIES, "any", function () { renderCompare(); syncResult(); });
      const priceChips = U.chips(PRICES, "any", function () { renderCompare(); syncResult(); });
      const moodChips = U.chips(MOODS, [], function () { renderCompare(); syncResult(); }, { multi: true });
      partyChips.el.id = "menu-party"; priceChips.el.id = "menu-price"; moodChips.el.id = "menu-mood";

      /* ── ④ 후보 가게 비교 (평점 · 거리 · 가격대 · 분위기 → 👍 오이 추천) ── */
      const editorBox = h("div", { class: "store-editor", id: "store-editor" });
      const addStoreBtn = h("button", { type: "button", class: "btn small", id: "store-add", text: "가게 추가 (1/5)" });
      const demoStoreBtn = h("button", { type: "button", class: "btn ghost small", id: "store-demo", text: "예시로 채우기" });
      const compareBox = h("div", { class: "store-compare", id: "store-compare", "aria-live": "polite" });
      const cmpCopyBtn = h("button", { type: "button", class: "btn small", id: "cmp-copy", text: "비교표 복사" });
      const cmpPngBtn = h("button", { type: "button", class: "btn small", id: "cmp-png", text: "비교표 PNG" });
      const cmpShareBtn = h("button", { type: "button", class: "btn small", id: "cmp-share", text: "비교표 공유" });
      const searchBtn = h("button", { type: "button", class: "btn primary big store-search-btn", id: "store-search", html: U.icon("search", 20) + " <span>주변 가게 찾기 · 비교하기</span>" });
      const editorSummary = h("span", { class: "se-sum-txt", id: "store-editor-summary", text: "후보 가게 직접 입력 · 수정 (0/5곳)" });
      const editorDetails = h("details", { class: "store-editor-details", id: "store-editor-details" },
        h("summary", null, editorSummary),
        editorBox,
        h("div", { class: "btn-row store-add-row" }, addStoreBtn, demoStoreBtn)
      );

      /* ── ④-a 지도별 실제 가게 검색 결과(카카오맵·네이버지도·구글맵) + 선택한 가게 길찾기 ── */
      const placesBox = h("div", { class: "menu-places", id: "menu-places", hidden: true });

      function placeRatingText(p) {
        const r = (typeof p.rating === "number" && isFinite(p.rating)) ? p.rating : null;
        const c = typeof p.rating_count === "number" ? p.rating_count : null;
        if (r !== null) return "★ " + r.toFixed(1) + (c !== null ? " · 리뷰 " + U.num(c) : "");
        if (c !== null) return "리뷰 " + U.num(c) + " · 평점 없음";
        return "평점 정보 없음";
      }
      function placeOpenText(p) {
        if (p.open_text) return p.open_text + (p.open_detail ? " · " + p.open_detail : "");
        if (p.hours_today) return "오늘 " + p.hours_today;
        return "";
      }
      function placeDistText(p) {
        const bits = [];
        if (typeof p.distance_m === "number" && p.distance_m >= 0) {
          bits.push(distShort(p.distance_m));
          if (p.distance_m > 60) bits.push("도보 " + Math.max(1, Math.round(p.distance_m / 80)) + "분");
        }
        if (p.way_hint) bits.push(p.way_hint);
        return bits.join(" · ");
      }
      function resetPlaces() {
        if (!placesState && !selectedPlace) return;
        placesSeq++; dirSeq++;
        placesState = null; selectedPlace = null; dirState = null;
        renderPlaces();
      }
      function pickDefaultTab(data) {
        const t = (data && data.tabs) || {};
        const order = ["kakao", "naver", "google"];
        for (let i = 0; i < order.length; i++) if (t[order[i]] && t[order[i]].count > 0) return order[i];
        return "kakao";
      }
      function dirSummaryText(d) {
        if (!d || !d.ok) return "";
        const bits = [];
        if (d.walking && d.walking.status === "ok" && typeof d.walking.minutes === "number") bits.push("도보 " + d.walking.minutes + "분");
        if (d.transit && d.transit.status === "ok" && typeof d.transit.minutes === "number") bits.push("대중교통 " + d.transit.minutes + "분");
        return bits.join(" · ");
      }
      function dirCard(iconTitle, r, mode) {
        const wrap = h("div", { class: "mp-dir-card" + (r && r.status === "ok" ? "" : " off"), id: "mp-dir-" + mode });
        wrap.appendChild(h("div", { class: "mp-dir-head" },
          h("b", { class: "mp-dir-title", text: iconTitle }),
          h("span", { class: "mp-dir-main", text: (r && r.status === "ok") ? (r.minutes + "분" + (r.km ? " · " + r.km + "km" : "")) : "" })
        ));
        if (!r || r.status !== "ok") {
          wrap.appendChild(h("p", { class: "mini-note", text: (r && r.note) || "경로를 찾지 못했어요." }));
          return wrap;
        }
        const bits = [];
        if (mode === "transit" && r.departure && r.arrival) bits.push(String(r.departure).slice(-5) + " 출발 → " + String(r.arrival).slice(-5) + " 도착");
        if (r.source) bits.push(r.source + (r.time_basis === "duration_estimate" ? " 경로 길이 기준 예상" : ""));
        if (bits.length) wrap.appendChild(h("p", { class: "mini-note mp-dir-meta", text: bits.join(" · ") }));
        const steps = (r.steps || []).filter(function (s) { return s.kind !== "walk" || s.text || (s.m && s.m > 60); }).slice(0, 4);
        if (steps.length) {
          const ol = h("ol", { class: "mp-dir-steps" });
          steps.forEach(function (s) {
            let t;
            if (s.kind === "walk") {
              t = "🚶 " + (s.text || (((s.m || 0) + "m") + (s.minutes ? " · " + s.minutes + "분" : "") + " 이동"));
            } else {
              t = (s.vehicle === "bus" ? "🚌 " : "🚇 ") + (s.line || s.line_name || "") + (s.headsign ? " (" + s.headsign + " 방면)" : "") +
                (s.departure && s.arrival ? " " + s.departure + " → " + s.arrival : "") + (typeof s.minutes === "number" ? " · " + s.minutes + "분" : "") +
                (s.from_stop ? " · " + s.from_stop + " 승차 → " + (s.to_stop || "하차") + " 하차" : "");
            }
            ol.appendChild(h("li", { text: t }));
          });
          wrap.appendChild(ol);
        }
        if (r.live && r.live.length) {
          wrap.appendChild(h("p", { class: "mini-note mp-dir-live", text: "실시간 · " + r.live.map(function (x) { return x.line + " " + x.message + " (" + x.stop + ")"; }).join(" / ") }));
        }
        return wrap;
      }
      function fillDirBox() {
        const box = document.getElementById("mp-dir");
        if (!box) return;
        box.innerHTML = "";
        if (!dirState) return;
        if (dirState.loading) {
          box.appendChild(h("p", { class: "mini-note mp-dir-loading", id: "mp-dir-loading", text: "이 가게까지 도보·대중교통 경로를 계산하는 중이에요…" }));
          return;
        }
        if (dirState.error) {
          box.appendChild(h("p", { class: "mini-note mp-dir-err", text: dirState.error }));
          return;
        }
        const d = dirState.data;
        if (!d || !d.ok) {
          box.appendChild(h("p", { class: "mini-note mp-dir-err", text: "길찾기 정보를 불러오지 못했어요. 아래 지도 앱 길찾기 버튼을 눌러 주세요." }));
          return;
        }
        box.appendChild(dirCard("🚶 도보", d.walking, "walking"));
        box.appendChild(dirCard("🚌 대중교통", d.transit, "transit"));
      }
      function fetchDirections(sel, center) {
        const p = sel.place;
        const seq = ++dirSeq;
        const qs = [];
        let fromTxt = "";
        if (center && typeof center.lat === "number" && typeof center.lng === "number") fromTxt = Number(center.lat).toFixed(6) + "," + Number(center.lng).toFixed(6);
        else if (geo) fromTxt = geo.lat + "," + geo.lng;
        if (fromTxt) qs.push("from=" + encodeURIComponent(fromTxt));
        else if (effectiveLoc()) qs.push("from=" + encodeURIComponent(effectiveLoc()));
        qs.push("to=" + encodeURIComponent(Number(p.lat).toFixed(6) + "," + Number(p.lng).toFixed(6)));
        if (effectiveLoc()) qs.push("from_name=" + encodeURIComponent(effectiveLoc()));
        if (p.name) qs.push("to_name=" + encodeURIComponent(p.name));
        apiGet("api/menu-directions?" + qs.join("&")).then(function (j) {
          if (seq !== dirSeq || !selectedPlace || selectedPlace.key !== sel.key) return;
          if (!j || !j.ok) {
            dirState = { loading: false, data: null, error: (j && j.message) || "길찾기 정보를 불러오지 못했어요. 아래 지도 앱 길찾기 버튼을 눌러 주세요.", key: sel.key };
          } else {
            dirState = { loading: false, data: j, error: null, key: sel.key };
          }
          fillDirBox();
          syncResult();
        });
      }
      function selectPlace(tab, p) {
        if (!p) return;
        if (typeof p.lat !== "number" || typeof p.lng !== "number") {
          api.toast("이 가게는 좌표가 없어 길찾기를 계산할 수 없어요 — 지도 앱 길찾기 버튼을 눌러 주세요");
          return;
        }
        selectedPlace = { tab: tab, place: p, key: placeKey(tab, p) };
        const data = placesState && placesState.data;
        dirState = { loading: true, data: null, error: null, key: selectedPlace.key };
        renderPlaces();
        fetchDirections(selectedPlace, data && data.center);
      }
      function catFromPlace(p) {
        const t = String((p.category || "") + " " + (p.name || ""));
        if (/카페|커피|디저트|베이커리|제과|빵|크루아상|와플/.test(t)) return "카페";
        if (/중식|중국|짜장|짬뽕|마라|딤섬/.test(t)) return "중식";
        if (/일식|초밥|라멘|우동|돈가스|돈카츠|일본|사시미/.test(t)) return "일식";
        if (/양식|피자|파스타|버거|스테이크|이탈리|리조또|샐러드/.test(t)) return "양식";
        if (/분식|김밥|떡볶이|순대|튀김/.test(t)) return "분식";
        if (/한식|국밥|백반|찌개|고기|갈비|냉면|칼국수|보쌈|족발|삼겹/.test(t)) return "한식";
        return "";
      }
      function addPlaceToCompare(tab, p) {
        if (!p) return;
        const nm = String(p.name || "").trim();
        if (!nm) return;
        const existing = stores.map(function (s) { return String(s.name || "").trim(); });
        if (existing.indexOf(nm) >= 0) { api.toast("‘" + nm + "’은(는) 이미 비교표에 담겨 있어요."); return; }
        const hasAny = stores.some(function (s) { return String(s.name || "").trim() !== ""; });
        if (hasAny && stores.length >= MAX_STORES) { api.toast("비교표는 최대 " + MAX_STORES + "곳까지 담을 수 있어요."); return; }
        const distTxt = typeof p.distance_m === "number" ? "약 " + distShort(p.distance_m) + " · 도보 " + Math.max(1, Math.round(p.distance_m / 80)) + "분" : "";
        const openTxt = placeOpenText(p);
        const featBits = [];
        if (openTxt) featBits.push(openTxt);
        if (typeof p.rating === "number") featBits.push((tab === "kakao" ? "카카오맵" : tab === "naver" ? "네이버지도" : "구글맵") + " ★" + p.rating.toFixed(1) + (p.rating_count ? " (" + U.num(p.rating_count) + ")" : ""));
        if (p.category) featBits.push(p.category);
        if (p.way_hint) featBits.push(p.way_hint);
        const st = {
          name: nm,
          kakao: tab === "kakao" && typeof p.rating === "number" ? String(p.rating) : "",
          naver: tab === "naver" && typeof p.rating === "number" ? String(p.rating) : "",
          menu: p.menu_text || "",
          way: distTxt || p.way_hint || "",
          cat: catFromPlace(p),
          moods: [],
          feat: featBits.join(" · ").slice(0, 90),
          demo: false,
        };
        if (!hasAny) stores[0] = st; else stores.push(st);
        saveStores();
        renderEditor(); renderCompare(); syncResult(); updateAddLabel();
        api.toast("‘" + nm + "’을(를) 비교표에 담았어요 — 아래 비교표에서 👍 오이 추천을 확인해 보세요");
      }
      function buildPickPanel() {
        const p = selectedPlace.place;
        const loc = (placesState && placesState.data && placesState.data.loc) || effectiveLoc() || "";
        const tabLabel = selectedPlace.tab === "kakao" ? "카카오맵" : selectedPlace.tab === "naver" ? "네이버지도" : "구글맵";
        const closeBtn = h("button", { type: "button", class: "mp-x", id: "mp-close", "aria-label": "선택한 가게 닫기", text: "✕" });
        closeBtn.addEventListener("click", function () { selectedPlace = null; dirState = null; dirSeq++; renderPlaces(); syncResult(); });
        const addBtn = h("button", { type: "button", class: "btn small mp-detail-add", id: "mp-detail-add", text: "＋ 비교표에 담기" });
        addBtn.addEventListener("click", function () { if (selectedPlace) addPlaceToCompare(selectedPlace.tab, selectedPlace.place); });
        const copyBtn = h("button", { type: "button", class: "btn small", id: "mp-copy-place", text: "가게 검색어 복사" });
        copyBtn.addEventListener("click", function () {
          const kw = [loc, p.name].filter(Boolean).join(" ");
          copyOut(kw, "‘" + p.name + "’ 검색어를 복사했어요 — 지도 앱에 붙여넣어 주세요.", menuFallback);
        });
        const panel = h("section", { class: "mp-detail", id: "mp-detail", "aria-label": "선택한 가게 정보와 길찾기" },
          h("div", { class: "mp-detail-head" },
            h("span", { class: "mp-detail-badge", text: "선택한 가게 · " + tabLabel }),
            closeBtn
          ),
          h("h3", { class: "mp-detail-name", id: "mp-detail-name", text: p.name }),
          h("p", { class: "mp-detail-sub", id: "mp-detail-sub", text: [placeRatingText(p), placeOpenText(p), p.category].filter(Boolean).join(" · ") }),
          p.address ? h("p", { class: "mp-detail-addr", text: "📍 " + p.address }) : null,
          (placeDistText(p) || p.phone) ? h("p", { class: "mp-detail-addr", text: [placeDistText(p), p.phone ? "☎ " + p.phone : ""].filter(Boolean).join(" · ") }) : null,
          p.menu_text ? h("p", { class: "mp-detail-menu", text: "메뉴 · " + p.menu_text }) : null
        );
        if (typeof p.lat === "number" && typeof p.lng === "number") {
          if (window.UT_MINI) {
            const src = "embed/googlemap/" + Number(p.lat).toFixed(6) + "," + Number(p.lng).toFixed(6) + ",15";
            panel.appendChild(h("iframe", { class: "mp-map-frame", title: p.name + " 위치 지도", src: src, loading: "lazy" }));
          } else {
            panel.appendChild(h("p", { class: "mini-note mp-pin-note", text: "지도 핀은 피클 앱에서만 보여요 — 아래 지도 버튼으로 위치를 확인해 주세요." }));
          }
        }
        panel.appendChild(h("div", { class: "mp-dir", id: "mp-dir", "aria-live": "polite" }));
        panel.appendChild(h("div", { class: "mp-detail-actions" }, addBtn, copyBtn));
        if (!IS_TOSS) {
          const pickKw = (p.name + " " + loc).trim();
          const links = p.links || {};
          const dl = p.dir || {};
          panel.appendChild(h("span", { class: "f-label mp-links-label", text: "이 가게로 길찾기 — 지도 앱에서 열기" }));
          panel.appendChild(h("div", { class: "mp-links mp-links-dir", id: "mp-dir-links" },
            extLink("menu-dir-kakao", "카카오맵 길찾기", dl.kakao || kakaoSearchUrl(pickKw), "btn small mp-dir-btn", { "data-map": "kakao" }),
            extLink("menu-dir-naver", "네이버지도 길찾기", dl.naver_walk || naverSearchUrl(pickKw), "btn small mp-dir-btn", { "data-map": "naver" }),
            extLink("menu-dir-google", "구글맵 길찾기", dl.google_walk || googleSearchUrl(pickKw), "btn small mp-dir-btn", { "data-map": "google" })
          ));
          panel.appendChild(h("span", { class: "f-label mp-links-label", text: "이 가게를 지도에서 보기" }));
          panel.appendChild(h("div", { class: "mp-links mp-links-view", id: "mp-view-links" },
            extLink("menu-pick-kakao", "카카오맵에서 보기", links.kakao || kakaoSearchUrl(pickKw), "btn small", { "data-map": "kakao" }),
            extLink("menu-pick-naver", "네이버지도에서 보기", links.naver || naverSearchUrl(pickKw), "btn small", { "data-map": "naver" }),
            extLink("menu-pick-google", "구글지도에서 보기", links.google || googleSearchUrl(pickKw), "btn small", { "data-map": "google" })
          ));
        }
        return panel;
      }
      function renderPlaces() {
        placesBox.innerHTML = "";
        if (!placesState) { placesBox.hidden = true; return; }
        placesBox.hidden = false;
        const data = placesState.data;
        const tabBar = h("div", { class: "mp-tabs", role: "tablist", "aria-label": "지도별 주변 가게 검색 결과" });
        PLACE_TABS.forEach(function (tb) {
          const td = data && data.tabs ? data.tabs[tb.k] : null;
          const cnt = td && typeof td.count === "number" ? td.count : 0;
          const b = h("button", { type: "button", class: "mp-tab" + (placesState.active === tb.k ? " on" : ""), role: "tab", "data-tab": tb.k, "aria-selected": placesState.active === tb.k ? "true" : "false" }, tb.t, data ? h("span", { class: "mp-tab-n", text: String(cnt) }) : null);
          b.addEventListener("click", function () {
            if (!placesState || !placesState.data) return;
            if (placesState.active === tb.k) return;
            placesState.active = tb.k;
            renderPlaces();
          });
          tabBar.appendChild(b);
        });
        placesBox.appendChild(tabBar);
        if (placesState.loading) {
          placesBox.appendChild(h("p", { class: "mini-note mp-status", id: "mp-status", text: "지도에서 ‘" + placesState.query + "’ 주변 가게를 찾는 중이에요… (카카오맵 · 네이버지도 · 구글맵)" }));
          return;
        }
        if (placesState.error) {
          placesBox.appendChild(h("p", { class: "mini-note mp-status mp-error", id: "mp-status", text: placesState.error }));
          const retry = h("button", { type: "button", class: "btn small", id: "mp-retry", text: "다시 검색" });
          retry.addEventListener("click", function () { runPlaceSearch(); });
          placesBox.appendChild(h("div", { class: "mp-foot-actions" }, retry));
          return;
        }
        const tab = (data.tabs && data.tabs[placesState.active]) || { label: "", count: 0, places: [], note: "", status: "empty" };
        const base = data.center && data.center.label ? " · " + data.center.label + " 기준" : "";
        placesBox.appendChild(h("div", { class: "mp-status" },
          h("strong", { id: "mp-status-query", text: "‘" + data.query + "’" }),
          h("span", { id: "mp-status-count", text: " · " + tab.label + " " + tab.count + "곳" + base })
        ));
        placesBox.appendChild(h("p", { class: "mini-note mp-note", id: "mp-status", text: tab.note }));
        const list = h("div", { class: "mp-list", id: "mp-list", role: "tabpanel" });
        if (!tab.places || !tab.places.length) {
          list.appendChild(h("p", { class: "empty-note mp-empty", id: "mp-empty", text: tab.note || "이 지도에서는 이 검색어의 결과를 찾지 못했어요." }));
        } else {
          tab.places.forEach(function (p, i) {
            const k = placeKey(placesState.active, p);
            const on = !!(selectedPlace && selectedPlace.key === k);
            const rTxt = placeRatingText(p);
            const subBits = [placeOpenText(p), p.category].filter(Boolean);
            const metaBits = [placeDistText(p), p.phone ? "☎ " + p.phone : ""].filter(Boolean);
            const main = h("button", { type: "button", class: "mp-card-main", "data-act": "select", "aria-pressed": on ? "true" : "false" },
              h("span", { class: "mp-card-top" },
                h("span", { class: "mp-rank", text: (i + 1) + "위" }),
                h("b", { class: "mp-name", text: p.name }),
                h("span", { class: "mp-rating", text: rTxt })
              ),
              h("span", { class: "mp-sub", text: subBits.join(" · ") }),
              p.address ? h("span", { class: "mp-addr", text: p.address }) : null,
              metaBits.length ? h("span", { class: "mp-meta", text: metaBits.join(" · ") }) : null,
              p.menu_text ? h("span", { class: "mp-menu", text: "메뉴 · " + p.menu_text }) : null
            );
            main.addEventListener("click", function () { selectPlace(placesState.active, p); });
            const addBtn = h("button", { type: "button", class: "mp-add", "data-act": "add", text: "＋ 비교표에 담기" });
            addBtn.addEventListener("click", function () { addPlaceToCompare(placesState.active, p); });
            list.appendChild(h("article", { class: "mp-card" + (on ? " on" : ""), "data-tab": placesState.active, "data-idx": i, "data-name": p.name },
              main,
              h("div", { class: "mp-card-actions" }, addBtn, on ? h("span", { class: "mp-sel-hint", text: "선택됨 · 아래에 길찾기" }) : null)
            ));
          });
        }
        placesBox.appendChild(list);
        const tabK = placesState.active;
        const tabUrl = tabK === "kakao" ? kakaoSearchUrl(data.query) : tabK === "naver" ? naverSearchUrl(data.query) : googleSearchUrl(data.query);
        const tabLabel = tabK === "kakao" ? "카카오맵에서 검색" : tabK === "naver" ? "네이버지도에서 검색" : "구글맵에서 검색";
        const foot = h("div", { class: "mp-foot" });
        if (!IS_TOSS) foot.appendChild(extLink("menu-tab-" + tabK, tabLabel, tabUrl, "btn small mp-tab-link", { "data-map": tabK }));
        const kwBtn = h("button", { type: "button", class: "btn small mp-kw-copy", id: "mp-copy-kw", text: "검색어 복사" });
        kwBtn.addEventListener("click", function () { copyOut(data.query, "지도 검색어 \"" + data.query + "\"를 복사했어요 — 지도 앱에 붙여넣어 주세요.", menuFallback); });
        foot.appendChild(kwBtn);
        placesBox.appendChild(foot);
        if (selectedPlace) {
          placesBox.appendChild(buildPickPanel());
          fillDirBox();
        }
      }
      function runPlaceSearch() {
        if (!picked || !effectiveLoc()) return Promise.resolve(false);
        if (!HAS_API) { renderPlaces(); return Promise.resolve(false); }
        const q = searchKeyword();
        const active = placesState && placesState.active ? placesState.active : "kakao";
        placesState = { loading: true, error: null, data: null, active: active, query: q };
        selectedPlace = null; dirState = null; dirSeq++;
        renderPlaces();
        const params = ["q=" + encodeURIComponent(q), "loc=" + encodeURIComponent(effectiveLoc()), "menu=" + encodeURIComponent(picked ? picked.n : "")];
        if (geo) params.push("lat=" + geo.lat, "lng=" + geo.lng);
        const seq = ++placesSeq;
        return apiGet("api/menu-search?" + params.join("&")).then(function (j) {
          if (seq !== placesSeq) return false;
          if (!j || !j.ok) {
            placesState.loading = false;
            placesState.error = (j && j.message) || "지도 검색 서버에 연결하지 못했어요 — 잠시 뒤 ‘다시 검색’을 눌러 주세요.";
            renderPlaces();
            api.toast("지도 검색에 실패했어요 — 아래 지도 앱 링크로도 확인할 수 있어요");
            return false;
          }
          placesState = { loading: false, error: null, data: j, active: pickDefaultTab(j), query: j.query || q };
          renderPlaces();
          syncResult();
          const t = j.tabs;
          api.toast("지도에서 찾았어요 — 카카오맵 " + t.kakao.count + " · 네이버지도 " + t.naver.count + " · 구글맵 " + t.google.count + "곳");
          return true;
        });
      }

      function ratingVal(v) {
        if (v === null || v === undefined) return null;
        const raw = String(v).trim().replace(",", ".");
        if (raw === "") return null;
        const n = Number(raw);
        if (!isFinite(n) || n < 0 || n > 5) return null;
        return n;
      }
      function extractWon(text) {
        const out = []; const re = /(\d[\d,]*)\s*원/g; let m;
        while ((m = re.exec(String(text || ""))) !== null) {
          const n = Number(m[1].replace(/,/g, ""));
          if (isFinite(n) && n > 0) out.push(n);
        }
        return out;
      }
      function priceBandOf(text) {
        const prices = extractWon(text);
        if (!prices.length) return null;
        const min = Math.min.apply(null, prices), max = Math.max.apply(null, prices);
        const rep = Math.round((min + max) / 2);
        let key = "over30", label = "3만원 이상";
        if (rep <= 10000) { key = "under10"; label = "1만원 이하"; }
        else if (rep <= 20000) { key = "10to20"; label = "1~2만원"; }
        else if (rep <= 30000) { key = "20to30"; label = "2~3만원"; }
        return { key: key, label: label, min: min, max: max, rep: rep };
      }
      function parseDistMeters(text) {
        const s = String(text || "");
        let m = s.match(/(\d+(?:\.\d+)?)\s*(?:km|킬로)/i); if (m) return Math.round(parseFloat(m[1]) * 1000);
        m = s.match(/(\d+)\s*(?:m|미터)/i); if (m) return parseInt(m[1], 10);
        m = s.match(/(\d+)\s*분/); if (m) return parseInt(m[1], 10) * 80;
        return null;
      }
      function distDisplay(way) {
        const m = parseDistMeters(way);
        if (m === null) return null;
        const mins = /\d+\s*분/.test(String(way || "")) ? null : Math.max(1, Math.round(m / 80));
        return "약 " + distShort(m) + (mins ? " · 도보 " + mins + "분" : "");
      }
      function storeScore(st) {
        const k = ratingVal(st.kakao), n = ratingVal(st.naver);
        const vals = [k, n].filter(function (x) { return x !== null; });
        const avg = vals.length ? vals.reduce(function (a, b) { return a + b; }, 0) / vals.length : null;
        const dist = parseDistMeters(st.way);
        const band = priceBandOf(st.menu);
        const selCat = cat.get(), selParty = partyChips.get(), selPrice = priceChips.get(), selMoods = moodChips.get();
        const moods = Array.isArray(st.moods) ? st.moods.slice() : [];
        let score = 0; const reasons = []; const tags = [];
        let catMatch = null, menuMatch = false, priceMatch = false, partyMatch = null, moodMatch = [];

        if (avg !== null) score += avg * 1.1;
        if (k !== null && n !== null) score += 0.2;
        if (st.menu && String(st.menu).trim()) score += 0.1;

        if (dist !== null) {
          if (dist <= 200) score += 2.0;
          else if (dist <= 400) score += 1.7;
          else if (dist <= 600) score += 1.4;
          else if (dist <= 1000) score += 1.0;
          else if (dist <= 1500) score += 0.5;
        }

        // 종류 조건
        if (selCat !== "전체" && selCat !== "혼밥") {
          if (st.cat === selCat) { score += 2.0; catMatch = selCat; }
          else if (!st.cat) { score += 0.2; }
        } else if (selCat === "혼밥") {
          if (moods.indexOf("solo") >= 0) { score += 1.5; catMatch = "혼밥"; }
        }
        // 추천 메뉴와의 일치
        if (picked) {
          if (String(st.menu || "").indexOf(picked.n) >= 0 || String(st.name || "").indexOf(picked.n) >= 0) { score += 1.5; menuMatch = true; }
          else if (st.cat === picked.c) score += 0.8;
        }
        // 가격대 조건
        if (selPrice !== "any" && band) {
          if (band.key === selPrice) { score += 2.0; priceMatch = true; }
          else {
            const order = { under10: 0, "10to20": 1, "20to30": 2, over30: 3 };
            if (Math.abs(order[band.key] - order[selPrice]) === 1) score += 0.4;
          }
        }
        // 인원 조건
        if (selParty === "1") { if (moods.indexOf("solo") >= 0) { score += 1.5; partyMatch = "1인"; } }
        else if (selParty === "5") { if (moods.indexOf("group") >= 0) { score += 1.5; partyMatch = "단체"; } }
        else if (selParty === "34") { if (moods.indexOf("group") >= 0) { score += 1.2; partyMatch = "3~4인"; } else if (moods.indexOf("solo") < 0) score += 0.3; }
        // 분위기 조건 (multi)
        selMoods.forEach(function (mv) {
          if (moods.indexOf(mv) >= 0) { score += 1.2; moodMatch.push(mv); }
        });

        return { kakao: k, naver: n, avg: avg, dist: dist, band: band, moods: moods, catMatch: catMatch, menuMatch: menuMatch, priceMatch: priceMatch, partyMatch: partyMatch, moodMatch: moodMatch, score: score };
      }
      function storeRanked() {
        const list = [];
        stores.forEach(function (st, idx) {
          const name = String(st.name || "").trim();
          if (!name) return;
          const sc = storeScore(st);
          list.push({
            idx: idx, name: name, kakao: sc.kakao, naver: sc.naver, avg: sc.avg, menu: String(st.menu || ""), way: String(st.way || ""),
            cat: String(st.cat || ""), feat: String(st.feat || ""), demo: !!st.demo,
            moods: sc.moods, dist: sc.dist, band: sc.band, catMatch: sc.catMatch, menuMatch: sc.menuMatch,
            priceMatch: sc.priceMatch, partyMatch: sc.partyMatch, moodMatch: sc.moodMatch, score: sc.score,
          });
        });
        list.sort(function (a, b) {
          if (b.score !== a.score) return b.score - a.score;
          if (a.avg === null && b.avg !== null) return 1;
          if (a.avg !== null && b.avg === null) return -1;
          if (a.avg !== null && b.avg !== null && b.avg !== a.avg) return b.avg - a.avg;
          return a.name.localeCompare(b.name, "ko");
        });
        // 특성 태그 · 추천 이유 계산
        const maxAvg = list.reduce(function (m, s) { return s.avg !== null && (m === null || s.avg > m) ? s.avg : m; }, null);
        const minDist = list.reduce(function (m, s) { return s.dist !== null && (m === null || s.dist < m) ? s.dist : m; }, null);
        list.forEach(function (s) {
          const tags = [];
          if (s.demo) tags.push("예시");
          if (s.avg !== null && maxAvg !== null && s.avg === maxAvg) tags.push("평점 최고");
          if (s.dist !== null && minDist !== null && s.dist === minDist) tags.push("가장 가까움");
          if (s.catMatch) tags.push(s.catMatch === "혼밥" ? "혼밥 좋음" : s.catMatch + " 일치");
          if (s.menuMatch) tags.push("추천 메뉴");
          if (s.priceMatch && s.band) tags.push(s.band.key === "under10" ? "가성비" : "가격대 일치");
          if (s.partyMatch) tags.push(s.partyMatch === "1인" ? "1인 식사" : s.partyMatch === "단체" ? "단체 모임" : "3~4인 모임");
          s.moodMatch.forEach(function (mv) { tags.push(MOODNAME[mv] || mv); });
          s.tags = tags.filter(function (t, i) { return tags.indexOf(t) === i; }).slice(0, 7);
          s.distText = distDisplay(s.way);
          s.featText = [s.feat.trim(), s.cat ? s.cat : ""].filter(Boolean).join(" · ");
        });
        if (list.length) list[0].reason = buildReason(list[0], list);
        return list;
      }
      function buildReason(top, list) {
        const maxAvg = list.reduce(function (m, s) { return s.avg !== null && (m === null || s.avg > m) ? s.avg : m; }, null);
        const minDist = list.reduce(function (m, s) { return s.dist !== null && (m === null || s.dist < m) ? s.dist : m; }, null);
        const rs = [];
        if (top.avg !== null && maxAvg !== null && top.avg === maxAvg) rs.push("평균 ★" + top.avg.toFixed(1) + "로 가장 높고");
        if (top.dist !== null && minDist !== null && top.dist === minDist) rs.push(distShort(top.dist) + "로 가장 가깝고");
        if (top.catMatch) rs.push("‘" + top.catMatch + "’ 조건에 맞고");
        if (top.menuMatch && picked) rs.push("추천 메뉴 ‘" + picked.n + "’가 메뉴에 있고");
        if (top.priceMatch && top.band) rs.push(top.band.label + " 가격대 조건에 맞고");
        if (top.partyMatch) rs.push(top.partyMatch + " 조건에 맞고");
        if (top.moodMatch.length) rs.push("‘" + top.moodMatch.map(function (mv) { return MOODNAME[mv] || mv; }).join("·") + "’ 분위기까지 맞아요");
        if (!rs.length) return "평점·거리·조건을 종합했을 때 가장 균형이 좋아 극대화했어요.";
        let txt = rs.join(" ");
        if (!/요$/.test(txt)) txt += "요";
        return txt.replace(/\s+/g, " ");
      }
      function updateAddLabel() {
        addStoreBtn.textContent = "가게 추가 (" + stores.length + "/" + MAX_STORES + ")";
        addStoreBtn.disabled = stores.length >= MAX_STORES;
        if (editorSummary) {
          const n = stores.filter(function (s) { return String(s.name || "").trim() !== ""; }).length;
          editorSummary.textContent = "후보 가게 직접 입력 · 수정 (" + n + "/" + MAX_STORES + "곳)" + (n ? "" : " — 지도에서 찾은 가게를 적어 주세요");
        }
      }
      function updateAvg(i) {
        const el = document.getElementById("store-avg-" + i);
        if (!el) return;
        const k = ratingVal(stores[i].kakao), n = ratingVal(stores[i].naver);
        const vals = [k, n].filter(function (x) { return x !== null; });
        el.textContent = vals.length ? "평균 ★ " + (vals.reduce(function (a, b) { return a + b; }, 0) / vals.length).toFixed(1) : "";
      }
      function saveStores() {
        try {
          U.storage.set(STORES_KEY, stores.map(function (s) {
            return { name: s.name || "", kakao: s.kakao || "", naver: s.naver || "", menu: s.menu || "", way: s.way || "", cat: s.cat || "", moods: Array.isArray(s.moods) ? s.moods.slice() : [], feat: s.feat || "", demo: !!s.demo };
          }));
        } catch (e) {}
      }
      function loadStores() {
        const raw = U.storage.get(STORES_KEY, null);
        if (!Array.isArray(raw) || !raw.length) return null;
        const out = raw.slice(0, MAX_STORES).map(function (s) {
          return { name: String(s.name || ""), kakao: String(s.kakao || ""), naver: String(s.naver || ""), menu: String(s.menu || ""), way: String(s.way || ""), cat: String(s.cat || ""), moods: Array.isArray(s.moods) ? s.moods.slice() : [], feat: String(s.feat || ""), demo: !!s.demo };
        });
        return out.length ? out : null;
      }
      function renderEditor(focusIdx) {
        editorBox.innerHTML = "";
        stores.forEach(function (st, i) {
          const nameI = h("input", { type: "text", class: "inp", id: "store-name-" + i, value: st.name, placeholder: "예: 창동 할매순대국", autocomplete: "off", "aria-label": "후보 " + (i + 1) + " 가게명" });
          const kakaoI = h("input", { type: "number", class: "inp", id: "store-kakao-" + i, value: st.kakao, min: "0", max: "5", step: "0.1", inputmode: "decimal", placeholder: "예: 4.5", "aria-label": "후보 " + (i + 1) + " 카카오맵 평점" });
          const naverI = h("input", { type: "number", class: "inp", id: "store-naver-" + i, value: st.naver, min: "0", max: "5", step: "0.1", inputmode: "decimal", placeholder: "예: 4.6", "aria-label": "후보 " + (i + 1) + " 네이버지도 평점" });
          const menuI = h("input", { type: "text", class: "inp", id: "store-menu-" + i, value: st.menu, placeholder: "예: 제육볶음 10,000원, 김치찌개 9,000원", "aria-label": "후보 " + (i + 1) + " 대표 메뉴와 가격" });
          const wayI = h("input", { type: "text", class: "inp", id: "store-way-" + i, value: st.way, placeholder: "예: 창동역 1번 출구 도보 4분 (또는 250m)", "aria-label": "후보 " + (i + 1) + " 찾아가는 방법·거리" });
          const featI = h("input", { type: "text", class: "inp", id: "store-feat-" + i, value: st.feat || "", placeholder: "예: 반찬 리필, 주차 가능, 웨이팅 있음", "aria-label": "후보 " + (i + 1) + " 한 줄 특징" });
          const catSel = U.select([{ v: "", t: "종류 선택" }].concat(STORE_CATS.map(function (c) { return { v: c, t: c }; })), st.cat || "", function (v) { stores[i].cat = v; saveStores(); renderCompare(); syncResult(); });
          catSel.id = "store-cat-" + i; catSel.setAttribute("aria-label", "후보 " + (i + 1) + " 음식 종류");
          const delBtn = h("button", { type: "button", class: "se-del", id: "store-del-" + i, "aria-label": "후보 " + (i + 1) + " 삭제", text: "삭제" });
          const avgEl = h("span", { class: "se-avg", id: "store-avg-" + i });
          function bind(inputEl, field) {
            inputEl.addEventListener("input", function () {
              stores[i][field] = inputEl.value;
              if (field === "name" || field === "menu" || field === "way") { stores[i].demo = false; }
              updateAvg(i);
              saveStores();
              renderCompare(); syncResult(); updateAddLabel();
            });
            inputEl.addEventListener("change", function () {
              if (field !== "kakao" && field !== "naver") return;
              const raw = inputEl.value.trim();
              if (raw === "") return;
              const n = Number(raw);
              if (!isFinite(n) || n < 0 || n > 5) {
                const c = isFinite(n) ? U.clamp(n, 0, 5) : "";
                inputEl.value = c === "" ? "" : String(Math.round(c * 10) / 10);
                stores[i][field] = inputEl.value;
                api.toast("평점은 0 ~ 5 사이로 입력해 주세요.");
                updateAvg(i); saveStores(); renderCompare(); syncResult();
              }
            });
          }
          bind(nameI, "name"); bind(kakaoI, "kakao"); bind(naverI, "naver"); bind(menuI, "menu"); bind(wayI, "way"); bind(featI, "feat");
          delBtn.addEventListener("click", function () {
            if (stores.length === 1) stores[0] = blankStore(); else stores.splice(i, 1);
            if (!stores.length) stores = [blankStore()];
            saveStores();
            renderEditor(); renderCompare(); syncResult(); updateAddLabel();
            api.toast("후보 " + (i + 1) + " 자리를 비웠어요.");
          });
          const moodRow = h("div", { class: "store-moods", role: "group", "aria-label": "후보 " + (i + 1) + " 분위기" });
          MOODS.forEach(function (m) {
            const on = (st.moods || []).indexOf(m.v) >= 0;
            const mb = h("button", { type: "button", class: "chip sm store-mood" + (on ? " on" : ""), "data-v": m.v, "aria-pressed": on ? "true" : "false", text: m.t });
            mb.addEventListener("click", function () {
              if (!Array.isArray(stores[i].moods)) stores[i].moods = [];
              const k = stores[i].moods.indexOf(m.v);
              if (k >= 0) stores[i].moods.splice(k, 1); else stores[i].moods.push(m.v);
              mb.classList.toggle("on", stores[i].moods.indexOf(m.v) >= 0);
              mb.setAttribute("aria-pressed", stores[i].moods.indexOf(m.v) >= 0 ? "true" : "false");
              saveStores(); renderCompare(); syncResult();
            });
            moodRow.appendChild(mb);
          });
          editorBox.appendChild(h("div", { class: "store-edit", "data-idx": i },
            h("div", { class: "se-head" }, h("span", { class: "se-no", text: "후보 " + (i + 1) + (st.demo ? " · 예시" : "") }), avgEl, delBtn),
            h("label", { class: "se-field" }, h("span", { class: "f-label", text: "가게명" }), nameI),
            h("div", { class: "store-rate" },
              h("label", { class: "se-field" }, h("span", { class: "f-label", text: "카카오맵 평점 ★" }), kakaoI),
              h("label", { class: "se-field" }, h("span", { class: "f-label", text: "네이버지도 평점 ★" }), naverI)
            ),
            h("label", { class: "se-field" }, h("span", { class: "f-label", text: "대표 메뉴 & 가격" }), menuI),
            h("div", { class: "store-rate" },
              h("label", { class: "se-field" }, h("span", { class: "f-label", text: "음식 종류" }), catSel),
              h("label", { class: "se-field" }, h("span", { class: "f-label", text: "거리 (도보 4분·250m 등)" }), wayI)
            ),
            h("div", { class: "se-field" }, h("span", { class: "f-label", text: "분위기 (여러 개 선택)" }), moodRow),
            h("label", { class: "se-field" }, h("span", { class: "f-label", text: "한 줄 특징" }), featI)
          ));
          updateAvg(i);
        });
        updateAddLabel();
        if (typeof focusIdx === "number") { const el = document.getElementById("store-name-" + focusIdx); if (el) el.focus(); }
      }
      function storeMapLinks(s, idx) {
        const sKw = [effectiveLoc(), s.name].filter(Boolean).join(" ");
        const links = h("div", { class: "rc-links" });
        if (IS_TOSS) {
          const cp = h("button", { type: "button", class: "btn small rc-copy", "data-query": sKw, text: "가게 검색어 복사" });
          cp.addEventListener("click", function () { copyOut(sKw, "‘" + s.name + "’ 검색어를 복사했어요 — 지도 앱에 붙여넣어 주세요.", menuFallback); });
          links.appendChild(cp);
        } else {
          const slot = (typeof idx === "number" && idx >= 0 && idx < MAX_STORES) ? idx : 0;
          links.appendChild(extLink("menu-store-" + slot + "-kakao", "카카오맵에서 보기", kakaoSearchUrl(sKw), "link-btn rc-map", { "data-map": "kakao", "data-name": s.name }));
          links.appendChild(extLink("menu-store-" + slot + "-naver", "네이버지도에서 보기", naverSearchUrl(sKw), "link-btn rc-map", { "data-map": "naver", "data-name": s.name }));
          links.appendChild(extLink("menu-store-" + slot + "-google", "구글지도에서 보기", googleSearchUrl(sKw), "link-btn rc-map", { "data-map": "google", "data-name": s.name }));
        }
        return links;
      }
      function renderCompare() {
        compareBox.innerHTML = "";
        const ranked = storeRanked();
        if (!ranked.length) {
          compareBox.appendChild(h("p", { class: "empty-note", id: "store-empty", text: picked ? (HAS_API ? "‘주변 가게 찾기 · 비교하기’를 누르면 지도별 실제 가게가 위에 나타나요. 마음에 드는 가게를 탭해 길찾기하거나 ‘비교표에 담기’를 누르면 여기에 비교표와 👍 오이 추천이 만들어져요." : "‘주변 가게 찾기 · 비교하기’를 누르면 조건에 잘 맞는 가게를 비교해 ‘👍 오이 추천’ 1곳을 골라 드려요.") : "먼저 위에서 추천 메뉴를 고르고 ‘주변 가게 찾기 · 비교하기’를 눌러 주세요." }));
          return;
        }
        if (ranked.some(function (s) { return s.demo; })) {
          compareBox.appendChild(h("p", { class: "mini-note sample-note", id: "store-sample-note", text: "지금 보이는 가게는 예시(샘플)예요. 지도에서 찾은 실제 가게 이름·평점·메뉴로 바꾸면 👍 오이 추천이 다시 계산돼요." }));
        } else if (searched) {
          compareBox.appendChild(h("p", { class: "mini-note cmp-result-lead", id: "store-result-lead", text: (effectiveLoc() || "내 주변") + " 기준 · ‘" + (picked ? picked.n : "추천 메뉴") + "’ 조건에 잘 맞는 순서로 정리했어요." }));
        }
        ranked.forEach(function (s, idx) {
          const isTop = idx === 0;
          const sub = "카카오맵 " + (s.kakao !== null ? "★ " + s.kakao.toFixed(1) : "—") + " · 네이버지도 " + (s.naver !== null ? "★ " + s.naver.toFixed(1) : "—");
          const card = h("article", { class: "rank-card" + (isTop ? " top" : ""), id: "store-card-" + idx, "data-name": s.name, "data-rank": idx + 1, "data-score": s.score.toFixed(2) },
            isTop ? h("div", { class: "oi-badge", id: "oi-pick-badge", html: '<span class="oi-thumb" aria-hidden="true">👍</span><span>오이 추천 <em class="oi-sub">(엄지척)</em></span>' }) : null,
            h("div", { class: "rc-top" },
              h("span", { class: "rc-rank", text: (idx + 1) + "위" }),
              h("span", { class: "rc-name", text: s.name }),
              h("span", { class: "rc-avg", text: s.avg !== null ? "★ " + s.avg.toFixed(1) : "평점 없음" })
            ),
            h("div", { class: "rc-ratings", text: sub }),
            isTop ? h("p", { class: "oi-reason", id: "oi-pick-reason", text: s.reason }) : null,
            s.tags.length ? h("div", { class: "rc-tags" }, s.tags.map(function (t) { return h("span", { class: "rc-tag", text: t }); })) : null,
            h("div", { class: "rc-row" }, h("span", { class: "rc-k", text: "거리" }), h("span", { class: "rc-v", text: s.distText || "미입력" })),
            h("div", { class: "rc-row" }, h("span", { class: "rc-k", text: "대표 메뉴" }), h("span", { class: "rc-v", text: s.menu.trim() || "메뉴·가격 미입력" })),
            h("div", { class: "rc-row" }, h("span", { class: "rc-k", text: "가격대" }), h("span", { class: "rc-v", text: s.band ? s.band.label + " (" + U.num(s.band.min) + "~" + U.num(s.band.max) + "원)" : "가격 미입력" })),
            h("div", { class: "rc-row" }, h("span", { class: "rc-k", text: "분위기" }), h("span", { class: "rc-v", text: s.moods.length ? s.moods.map(function (m) { return MOODNAME[m] || m; }).join(" · ") : "미입력" })),
            h("div", { class: "rc-row" }, h("span", { class: "rc-k", text: "특징" }), h("span", { class: "rc-v", text: s.featText || "미입력" })),
            h("div", { class: "rc-row" }, h("span", { class: "rc-k", text: "찾아가는 방법" }), h("span", { class: "rc-v", text: s.way.trim() || "경로 미입력" })),
            storeMapLinks(s, idx)
          );
          compareBox.appendChild(card);
        });
        if (ranked.length >= 2) {
          const rows = [
            ["평균 평점", function (s) { return s.avg !== null ? "★ " + s.avg.toFixed(1) : "—"; }],
            ["거리", function (s) { return s.distText || "미입력"; }],
            ["가격대", function (s) { return s.band ? s.band.label : "미입력"; }],
            ["분위기", function (s) { return s.moods.length ? s.moods.map(function (m) { return MOODNAME[m] || m; }).join("·") : "미입력"; }],
            ["특징", function (s) { return s.featText || "미입력"; }],
          ];
          const table = h("table", { class: "cmp-table", id: "store-table" });
          const thead = h("thead", null, h("tr", null, h("th", { text: "항목" }), ranked.map(function (s, i) { return h("th", { text: (i + 1) + "위 " + s.name + (i === 0 ? " 👍" : "") }); })));
          const tb = h("tbody");
          rows.forEach(function (r) {
            tb.appendChild(h("tr", null, h("th", { scope: "row", text: r[0] }), ranked.map(function (s) { return h("td", { text: r[1](s) }); })));
          });
          table.appendChild(thead); table.appendChild(tb);
          compareBox.appendChild(h("details", { class: "cmp-table-details", id: "store-table-details" },
            h("summary", { text: "한눈에 표로 비교 (" + ranked.length + "곳)" }),
            h("div", { class: "cmp-table-wrap" }, table)
          ));
        }
      }
      function compareText() {
        const ranked = storeRanked();
        const lines = ["[가게 비교표 · 조건에 잘 맞는 순]" + (picked ? " — " + picked.n : "")];
        if (effectiveLoc()) lines.push("위치: " + effectiveLoc());
        if (ranked.length) lines.push("👍 오이 추천(엄지척): " + ranked[0].name + (ranked[0].reason ? " — " + ranked[0].reason : ""));
        ranked.forEach(function (s, i) {
          lines.push((i + 1) + "위. " + s.name + " — " + (s.avg !== null ? "평균 ★ " + s.avg.toFixed(1) : "평점 없음") +
            " (카카오맵 " + (s.kakao !== null ? "★ " + s.kakao.toFixed(1) : "—") + " · 네이버지도 " + (s.naver !== null ? "★ " + s.naver.toFixed(1) : "—") + ")");
          lines.push("   거리: " + (s.distText || s.way.trim() || "미입력"));
          lines.push("   가격대: " + (s.band ? s.band.label + " (" + U.num(s.band.min) + "~" + U.num(s.band.max) + "원)" : "미입력"));
          lines.push("   메뉴판: " + (s.menu.trim() || "미입력"));
          lines.push("   분위기: " + (s.moods.length ? s.moods.map(function (m) { return MOODNAME[m] || m; }).join(", ") : "미입력"));
          lines.push("   특징: " + (s.featText || "미입력"));
          lines.push("   찾아가는 방법: " + (s.way.trim() || "미입력"));
        });
        return lines.join("\n");
      }
      function truncText(g, text, maxW) {
        text = String(text);
        if (g.measureText(text).width <= maxW) return text;
        let t = text;
        while (t.length > 1 && g.measureText(t + "…").width > maxW) t = t.slice(0, -1);
        return t + "…";
      }
      async function drawCompareCard(ranked) {
        try {
          if (document.fonts && document.fonts.load) {
            await Promise.race([
              Promise.all([
                document.fonts.load('700 40px "Pretendard"'),
                document.fonts.load('500 24px "Pretendard"'),
              ]),
              new Promise(function (resolve) { setTimeout(resolve, 600); }),
            ]);
          }
        } catch (e) {}
        const W = 1080, H = 1350;
        const c = document.createElement("canvas"); c.width = W; c.height = H;
        const g = c.getContext("2d");
        function rr(x, y, w, h, r) {
          g.beginPath();
          g.moveTo(x + r, y);
          g.arcTo(x + w, y, x + w, y + h, r);
          g.arcTo(x + w, y + h, x, y + h, r);
          g.arcTo(x, y + h, x, y, r);
          g.arcTo(x, y, x + w, y, r);
          g.closePath();
        }
        g.fillStyle = "#FAF6EE"; g.fillRect(0, 0, W, H);
        g.fillStyle = "rgba(207,227,220,.5)"; g.beginPath(); g.arc(60, 40, 300, 0, Math.PI * 2); g.fill();
        g.fillStyle = "rgba(250,210,192,.5)"; g.beginPath(); g.arc(1030, 60, 280, 0, Math.PI * 2); g.fill();
        g.fillStyle = "rgba(212,228,242,.45)"; g.beginPath(); g.arc(540, 1400, 300, 0, Math.PI * 2); g.fill();
        /* 버터 옐로우 히어로 배너 */
        rr(48, 58, 984, 280, 56); g.fillStyle = "#E8CC84"; g.fill();
        const hg = g.createLinearGradient(48, 48, 1032, 328); hg.addColorStop(0, "#FDEBB8"); hg.addColorStop(1, "#F9DB98");
        rr(48, 48, 984, 280, 56); g.fillStyle = hg; g.fill();
        rr(88, 86, 186, 46, 23); g.fillStyle = "rgba(255,255,255,.82)"; g.fill();
        g.textAlign = "center"; g.fillStyle = "#8A6420"; g.font = "700 23px Pretendard, sans-serif";
        g.fillText("오늘 뭐 먹지?", 181, 118);
        g.beginPath(); g.arc(922, 188, 58, 0, Math.PI * 2); g.fillStyle = "#FFFDF8"; g.fill();
        g.textAlign = "center"; g.fillStyle = "#F0B44A"; g.font = "700 60px Pretendard, sans-serif";
        g.fillText("★", 922, 209);
        g.textAlign = "left"; g.fillStyle = "#4B3A30"; g.font = "700 52px Pretendard, sans-serif";
        g.fillText(truncText(g, picked ? picked.n + " 가게 비교" : "조건에 맞는 가게 비교", 690), 88, 214);
        g.fillStyle = "#8B6B33"; g.font = "500 24px Pretendard, sans-serif";
        g.fillText(truncText(g, "👍 오이 추천 포함 · 조건에 잘 맞는 순 · " + (effectiveLoc() || "내 주변"), 690), 88, 262);
        /* 가게 카드 — 1위는 버터빛 + 👍 오이 추천 배지 */
        const maxN = Math.max(1, Math.min(ranked.length, 5));
        const topY = 376, gapY = 14, bottomY = 1240;
        const cardH = Math.min(maxN <= 3 ? 220 : 190, Math.floor((bottomY - topY - (maxN - 1) * gapY) / maxN));
        ranked.slice(0, 5).forEach(function (s, i) {
          const y = topY + i * (cardH + gapY);
          rr(48, y + 6, 984, cardH, 40); g.fillStyle = "rgba(150,115,80,.10)"; g.fill();
          rr(48, y, 984, cardH, 40); g.fillStyle = i === 0 ? "#FCE8B2" : "#FFFDF8"; g.fill();
          rr(80, y + 24, 74, 42, 21); g.fillStyle = i === 0 ? "#E88252" : "#F1E7D8"; g.fill();
          g.textAlign = "center"; g.fillStyle = i === 0 ? "#FFFFFF" : "#8A7667"; g.font = "700 21px Pretendard, sans-serif";
          g.fillText((i + 1) + "위", 117, y + 53);
          if (i === 0) {
            g.textAlign = "left"; g.fillStyle = "#C4652F"; g.font = "700 22px Pretendard, sans-serif";
            g.fillText("👍 오이 추천", 166, y + 54);
          }
          g.textAlign = "left"; g.fillStyle = "#4B3A30"; g.font = "700 34px Pretendard, sans-serif";
          g.fillText(truncText(g, s.name, 560), 166, y + 96);
          g.textAlign = "right"; g.fillStyle = i === 0 ? "#C4652F" : "#4B3A30"; g.font = "700 30px Pretendard, sans-serif";
          g.fillText(s.avg !== null ? "★ " + s.avg.toFixed(1) : "평점 없음", W - 88, y + 56);
          g.textAlign = "left"; g.fillStyle = "#9A8878"; g.font = "500 21px Pretendard, sans-serif";
          g.fillText("카카오맵 " + (s.kakao !== null ? "★ " + s.kakao.toFixed(1) : "—") + " · 네이버지도 " + (s.naver !== null ? "★ " + s.naver.toFixed(1) : "—"), 166, y + 128);
          g.fillStyle = "#6E5C4F"; g.font = "500 22px Pretendard, sans-serif";
          const yMenu = y + (cardH >= 190 ? 178 : 166);
          g.fillText(truncText(g, "메뉴판 · " + (s.menu.trim() || "미입력"), 810), 166, yMenu);
          g.fillStyle = "#9A8878";
          g.fillText(truncText(g, "거리 · " + (s.distText || s.way.trim() || "미입력") + "  |  " + (s.band ? s.band.label : "가격 미입력"), 810), 166, yMenu + 32);
        });
        g.textAlign = "left"; g.fillStyle = "#9A8878"; g.font = "500 22px Pretendard, sans-serif";
        g.fillText("무료 · 광고 없음 · 기기 안에서만 계산", 84, 1298);
        g.textAlign = "right"; g.fillText("오늘 뭐 먹지 · USEFUL TOOLS", W - 84, 1298);
        return await new Promise(function (resolve) { c.toBlob(function (b) { resolve(b); }, "image/png"); });
      }
      function sampleFor(catKey) {
        const key = SAMPLE_STORES[catKey] ? catKey : "한식";
        return SAMPLE_STORES[key].map(function (s) {
          return { name: s.name, kakao: s.kakao, naver: s.naver, menu: s.menu, way: s.way, cat: s.cat, moods: s.moods.slice(), feat: s.feat, demo: true };
        });
      }
      function fillSamples(silent) {
        if (stores.some(function (s) { return String(s.name || "").trim() !== ""; })) {
          if (!silent) api.toast("이미 입력한 가게가 있어요 — 빈 후보 칸에 직접 적어 주세요.");
          return false;
        }
        const key = picked ? (picked.c === "혼밥" ? "혼밥" : picked.c) : (cat.get() !== "전체" ? cat.get() : "한식");
        stores = sampleFor(key);
        saveStores();
        renderEditor(); renderCompare(); syncResult();
        return true;
      }
      searchBtn.addEventListener("click", function () {
        if (!picked) {
          api.toast("먼저 위에서 오늘의 메뉴(추천 메뉴)를 골라 주세요");
          const hero = root.querySelector(".menu-hero");
          if (hero) hero.scrollIntoView({ behavior: "smooth", block: "center" });
          return;
        }
        if (!effectiveLoc()) {
          api.toast("위치를 먼저 입력하거나 ‘내 위치 확인’을 눌러 주세요");
          goToSec("menu-nearby");
          setTimeout(function () { try { locInput.focus(); } catch (e) {} }, 320);
          return;
        }
        searched = true;
        if (HAS_API) {
          // 피클 미니앱: 백엔드로 카카오맵·네이버지도·구글맵 실제 가게 검색 → 지도별 탭 목록
          renderCompare(); syncResult();
          setTimeout(function () { goToSec("menu-places"); }, 60);
          runPlaceSearch();
          return;
        }
        let madeSample = false;
        if (!stores.some(function (s) { return String(s.name || "").trim() !== ""; })) {
          madeSample = fillSamples(true);
        }
        renderMap(); renderCompare(); syncResult();
        api.toast(madeSample ? "예시 가게로 비교표를 먼저 보여드려요 — 지도에서 찾은 실제 가게로 바꿔 보세요" : "조건에 잘 맞는 가게 순으로 비교했어요 — 👍 오이 추천을 확인해 보세요");
        setTimeout(function () { goToSec("menu-stores"); }, 80);
      });
      addStoreBtn.addEventListener("click", function () {
        if (stores.length >= MAX_STORES) { api.toast("후보 가게는 최대 " + MAX_STORES + "곳까지 비교할 수 있어요."); return; }
        stores.push(blankStore());
        saveStores();
        renderEditor(stores.length - 1);
        renderCompare(); syncResult(); updateAddLabel();
      });
      demoStoreBtn.addEventListener("click", function () {
        if (!fillSamples(false)) return;
        api.toast("예시 가게 2곳을 채웠어요 — 가게명·평점·메뉴를 실제 값으로 바꿔 보세요.");
      });
      cmpCopyBtn.addEventListener("click", function () {
        if (!storeRanked().length) { api.toast("비교할 가게를 먼저 입력해 주세요."); return; }
        copyOut(compareText(), "가게 비교표를 복사했어요.", menuFallback);
      });
      cmpPngBtn.addEventListener("click", async function () {
        const ranked = storeRanked();
        if (!ranked.length) { api.toast("비교할 가게를 먼저 입력해 주세요."); return; }
        let blob = null;
        try { blob = await drawCompareCard(ranked); } catch (e) { blob = null; }
        if (!blob) { api.toast("비교표 이미지를 만들지 못했어요."); return; }
        if (window.UT_TOSS && typeof window.UT_TOSS.showImage === "function") {
          let url = await blobToDataURL(blob);
          if (!url) url = URL.createObjectURL(blob);
          openLocalImageModal(url);
          api.toast("이미지를 길게 눌러 사진에 저장할 수 있어요.");
          safeTrack("ut_result_png_card", { tool: "menu", via: "toss_image" });
        } else {
          downloadBlob(blob, "usefultools-menu-compare.png");
          api.toast("비교표 PNG 카드를 저장했어요.");
          safeTrack("ut_result_png_card", { tool: "menu", via: "download" });
        }
      });
      cmpShareBtn.addEventListener("click", function () {
        if (!storeRanked().length) { api.toast("비교할 가게를 먼저 입력해 주세요."); return; }
        shareOut("가게 비교표 · 오늘 뭐 먹지", compareText(), "가게 비교표를 공유했어요.", menuFallback);
      });

      /* ── ⑤ 더치페이 계산기 + 입금계좌 정산 ── */
      const totalInput = h("input", { type: "text", inputmode: "numeric", class: "inp", id: "dp-total", placeholder: "예: 46,000", "aria-label": "총 식사 금액(원)" });
      const importBtn = h("button", { type: "button", class: "btn small", id: "dp-import", text: "메뉴 가격 불러오기" });
      const minusBtn = h("button", { type: "button", class: "step-btn", id: "dp-minus", "aria-label": "인원 한 명 줄이기", text: "−" });
      const peopleEl = h("span", { class: "step-val", id: "dp-people", text: String(people) });
      const plusBtn = h("button", { type: "button", class: "step-btn", id: "dp-plus", "aria-label": "인원 한 명 늘리기", text: "+" });
      const unitChips = U.chips([{ v: 1, t: "1원" }, { v: 10, t: "10원" }, { v: 100, t: "100원" }], 1, function (v) { unitState.v = Number(v); calcDutch(); });
      unitChips.el.id = "dp-unit";
      const perEl = h("div", { class: "dp-per", id: "dp-per", text: "0원" });
      const formulaEl = h("p", { class: "mini-note", id: "dp-formula", text: "총 식사 금액을 입력하면 1인당 입금액이 바로 계산돼요." });
      const bankInput = h("input", { type: "text", class: "inp", id: "dp-bank", placeholder: "은행 (예: 국민)", autocomplete: "off", "aria-label": "입금 은행" });
      const accountInput = h("input", { type: "text", class: "inp", id: "dp-account", placeholder: "계좌번호 (예: 123456-78-901234)", inputmode: "numeric", autocomplete: "off", "aria-label": "입금 계좌번호" });
      const ownerInput = h("input", { type: "text", class: "inp", id: "dp-owner", placeholder: "예금주 (예: 이현석)", autocomplete: "off", "aria-label": "예금주" });
      const saveCheck = h("input", { type: "checkbox", class: "dp-save-input", id: "dp-save" });
      const saveRow = h("label", { class: "dp-save", for: "dp-save" }, saveCheck, h("span", { text: "기기에 계좌 저장" }));
      const dpMsg = h("textarea", { class: "inp area dp-msg", id: "dp-msg", rows: "3", readonly: true, "aria-label": "정산 안내 문구" });
      const dpCopyBtn = h("button", { type: "button", class: "btn primary", id: "dp-copy", text: "정산 문구 복사" });
      const dpShareBtn = h("button", { type: "button", class: "btn", id: "dp-share", text: "퀵쉐어 보내기" });
      const bankChips = U.chips(BANKS.map(function (b) { return { v: b, t: b }; }), "", function (v) {
        bankInput.value = v; paintBankChips(); saveAccountIfChecked(); calcDutch();
      });
      bankChips.el.id = "dp-bank-chips";
      function paintBankChips() {
        const cur = bankInput.value.trim();
        Array.prototype.forEach.call(bankChips.el.querySelectorAll(".chip"), function (b) {
          const on = b.getAttribute("data-v") === cur;
          b.classList.toggle("on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
      }
      function totalVal() {
        const n = U.parseNum(totalInput.value);
        return isFinite(n) && n > 0 ? Math.round(n) : 0;
      }
      function dutchPer() {
        const total = totalVal();
        if (!total) return 0;
        return Math.floor(total / people / unitState.v) * unitState.v;
      }
      function settleMessage() {
        const total = totalVal(), per = dutchPer();
        const top = storeRanked()[0];
        const subject = top ? (picked ? top.name + " · " + picked.n : top.name) : (picked ? picked.n : "오늘의 메뉴");
        const bank = bankInput.value.trim(), acc = accountInput.value.trim(), own = ownerInput.value.trim();
        const pay = (bank || acc || own) ? ((bank || "은행") + " " + (acc || "계좌번호") + (own ? " (" + own + ")" : "")) : "계좌 미입력";
        return "[정산 안내] " + subject + " · 총 " + U.num(total) + "원 ÷ " + people + "명 = 1인 " + U.num(per) + "원 / 입금: " + pay;
      }
      function saveAccount() {
        U.storage.set(ACC_KEY, { bank: bankInput.value.trim(), account: accountInput.value.trim(), owner: ownerInput.value.trim() });
      }
      function saveAccountIfChecked() { if (saveCheck.checked) saveAccount(); }
      function calcDutch() {
        const total = totalVal(), per = dutchPer();
        const remainder = total - per * people;
        peopleEl.textContent = String(people);
        minusBtn.disabled = people <= 2;
        plusBtn.disabled = people >= 20;
        perEl.textContent = U.num(per) + "원";
        if (!total) formulaEl.textContent = "총 식사 금액을 입력하거나 '메뉴 가격 불러오기'를 눌러 주세요.";
        else formulaEl.textContent = "총 " + U.num(total) + "원 ÷ " + people + "명 · " + unitState.v + "원 단위 절삭" + (remainder > 0 ? " · 남는 금액 " + U.num(remainder) + "원" : " · 남는 금액 없음");
        dpMsg.value = settleMessage();
        syncResult();
      }
      totalInput.addEventListener("input", calcDutch);
      importBtn.addEventListener("click", function () {
        const top = storeRanked()[0];
        if (!top) { api.toast("먼저 가게 비교표에 메뉴·가격을 입력해 주세요."); return; }
        const prices = extractWon(top.menu);
        if (!prices.length) { api.toast("1위 가게 메뉴판에서 '10,000원' 같은 가격을 찾지 못했어요. 직접 입력해 주세요."); return; }
        const sum = prices.reduce(function (a, b) { return a + b; }, 0);
        totalInput.value = String(sum);
        calcDutch();
        api.toast("👍 오이 추천 " + top.name + " 메뉴판 가격 " + prices.length + "개 합계 " + U.num(sum) + "원을 불러왔어요.");
      });
      minusBtn.addEventListener("click", function () { people = U.clamp(people - 1, 2, 20); calcDutch(); });
      plusBtn.addEventListener("click", function () { people = U.clamp(people + 1, 2, 20); calcDutch(); });
      [bankInput, accountInput, ownerInput].forEach(function (el) {
        el.addEventListener("input", function () { paintBankChips(); saveAccountIfChecked(); calcDutch(); });
      });
      saveCheck.addEventListener("change", function () {
        if (saveCheck.checked) { saveAccount(); api.toast("입금계좌를 이 기기에 저장했어요."); }
        else { U.storage.remove(ACC_KEY); api.toast("저장된 입금계좌를 지웠어요."); }
      });
      dpCopyBtn.addEventListener("click", function () { copyOut(settleMessage(), "정산 문구를 복사했어요.", dpMsg); });
      dpShareBtn.addEventListener("click", function () { shareOut("정산 안내", settleMessage(), "정산 문구를 공유했어요.", dpMsg); });

      /* ── 결과 카드 연동 ── */
      function candidates() {
        const c = cat.get(), ex = excl.get();
        return MENUS.filter(function (m) {
          if (c !== "전체" && m.c !== c) return false;
          for (let i = 0; i < ex.length; i++) if (m.t.indexOf(ex[i]) >= 0) return false;
          return true;
        });
      }
      function tagsText(m) { return m.t.length ? m.t.map(function (t) { return "#" + TAGNAME[t].replace(" ", ""); }).join(" ") : "#순한맛 #아무거나"; }
      function renderCount() {
        const list = candidates();
        countEl.textContent = "조건에 맞는 메뉴 " + list.length + "가지" + (excl.get().length ? " · 제외: " + excl.get().map(function (t) { return TAGNAME[t]; }).join(", ") : "") + (picked ? " · 오늘의 추천: " + picked.n : "");
        if (!spinning && !display.getAttribute("data-picked")) {
          display.innerHTML = "";
          display.appendChild(h("span", { class: "rq", text: list.length ? "?" : "—" }));
        }
      }
      function quickPickList() {
        const list = candidates();
        if (!list.length) return [];
        if (list.length <= 6) return list.slice();
        const out = [];
        const step = list.length / 6;
        for (let i = 0; i < 6; i++) out.push(list[Math.min(list.length - 1, Math.floor(i * step + step / 2))]);
        return out.filter(function (m, i) { return out.indexOf(m) === i; });
      }
      function renderQuickPicks() {
        quickPicksBox.innerHTML = "";
        const list = quickPickList();
        list.forEach(function (m) {
          const on = picked && picked.n === m.n;
          const b = h("button", { type: "button", class: "qp-card" + (on ? " on" : ""), "data-menu": m.n, "aria-pressed": on ? "true" : "false" },
            h("span", { class: "qp-cat", text: m.c }),
            h("b", { class: "qp-name", text: m.n }),
            h("small", { class: "qp-tags", text: tagsText(m) })
          );
          b.addEventListener("click", function () { pick(m); });
          quickPicksBox.appendChild(b);
        });
      }
      function syncResult() {
        if (!picked) { api.setResult(null); return; }
        const list = candidates();
        const ranked = storeRanked();
        const total = totalVal(), per = dutchPer();
        const locLabel = normLoc() || (geo ? (geoNear ? geoNear.name + " (내 위치)" : "내 위치 (" + geo.lat + ", " + geo.lng + ")") : "미설정");
        const rows = [
          { label: "분류", value: picked.c },
          { label: "특징", value: tagsText(picked) },
          { label: "후보 메뉴 수", value: list.length + "가지" },
          { label: "제외 조건", value: excl.get().length ? excl.get().map(function (t) { return TAGNAME[t]; }).join(", ") : "없음" },
          { label: "위치", value: locLabel },
          { label: "지도 검색어", value: searchKeyword() },
        ];
        const cond = [];
        if (partyChips.get() !== "any") cond.push("인원 " + (PARTIES.filter(function (p) { return p.v === partyChips.get(); })[0] || {}).t);
        if (priceChips.get() !== "any") cond.push("가격대 " + (PRICES.filter(function (p) { return p.v === priceChips.get(); })[0] || {}).t);
        if (moodChips.get().length) cond.push("분위기 " + moodChips.get().map(function (m) { return MOODNAME[m] || m; }).join("·"));
        rows.push({ label: "가게 조건", value: cond.length ? cond.join(" · ") : "기본" });
        if (placesState && placesState.data && placesState.data.tabs) {
          const pt = placesState.data.tabs;
          rows.push({ label: "지도별 검색 결과", value: "카카오맵 " + pt.kakao.count + " · 네이버지도 " + pt.naver.count + " · 구글맵 " + pt.google.count + "곳" });
        }
        if (selectedPlace) {
          const dsum = (dirState && dirState.data) ? dirSummaryText(dirState.data) : "";
          rows.push({ label: "선택한 가게", value: selectedPlace.place.name + (dsum ? " · " + dsum : "") });
        }
        if (ranked.length) rows.push({ label: "👍 오이 추천", value: ranked[0].name + (ranked[0].avg !== null ? " · 평균 ★ " + ranked[0].avg.toFixed(1) : " · 평점 없음") });
        if (total > 0) rows.push({ label: "1인당 정산 (" + people + "명)", value: U.num(per) + "원" });
        const lines = [
          "[오늘 뭐 먹지?]",
          "오늘의 추천: " + picked.n + " (" + picked.c + ")",
          tagsText(picked),
          "후보 " + list.length + "가지 중에서 골랐어요.",
          "위치: " + locLabel,
          "지도 검색어: " + searchKeyword(),
        ];
        if (cond.length) lines.push("가게 조건: " + cond.join(" · "));
        if (placesState && placesState.data && placesState.data.tabs) {
          const pt = placesState.data.tabs;
          lines.push("지도별 검색 결과: 카카오맵 " + pt.kakao.count + " · 네이버지도 " + pt.naver.count + " · 구글맵 " + pt.google.count + "곳");
        }
        if (selectedPlace) {
          const dsum = (dirState && dirState.data) ? dirSummaryText(dirState.data) : "";
          lines.push("선택한 가게: " + selectedPlace.place.name + (dsum ? " (" + dsum + ")" : ""));
        }
        if (ranked.length) lines.push("", compareText());
        if (total > 0) lines.push("", settleMessage());
        api.setResult({
          bigLabel: "오늘의 메뉴 추천 (" + picked.c + ")",
          big: picked.n,
          rows: rows,
          text: lines.join("\n"),
          note: IS_TOSS ? "평점은 지도에서 확인한 값을 직접 입력해 평균을 내요. 토스 앱에서는 검색어를 복사해 카카오맵·네이버지도 앱에 붙여넣어 검색해 주세요." : "평점은 지도에서 확인한 값을 직접 입력해 평균을 내요. ‘카카오맵·네이버지도·구글지도에서 검색’을 누르면 그 위치의 메뉴를 바로 찾아 줘요.",
        });
      }
      let locPulseTimer = null;
      function revealLocation() {
        const sec = document.getElementById("menu-nearby");
        if (!sec) return;
        try { sec.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) {}
        sec.classList.add("attention");
        clearTimeout(locPulseTimer);
        locPulseTimer = setTimeout(function () { sec.classList.remove("attention"); }, 1600);
      }
      function pick(m) {
        picked = m;
        resetPlaces();
        display.innerHTML = "";
        display.appendChild(h("span", { class: "rp-name", text: m.n }));
        display.appendChild(h("span", { class: "rp-cat", text: m.c + " · " + tagsText(m) }));
        display.setAttribute("data-picked", m.n);
        renderCount();
        renderQuickPicks();
        renderMap();
        renderCompare();
        calcDutch();
        revealLocation();
      }
      function spin() {
        if (spinning) return;
        const list = candidates();
        if (!list.length) {
          countEl.textContent = "조건에 맞는 메뉴가 없어요. 제외 조건을 하나 풀거나 다른 종류를 골라 보세요.";
          api.setResult(null);
          return;
        }
        spinning = true;
        display.removeAttribute("data-picked");
        spinBtn.disabled = true;
        const start = Date.now(), dur = 1500;
        let last = -1;
        const tick = function () {
          const t = Math.min(1, (Date.now() - start) / dur);
          const idx = Math.floor(Math.random() * list.length);
          if (idx !== last) { last = idx; display.innerHTML = ""; display.appendChild(h("span", { class: "rp-name spinning", text: list[idx].n })); }
          if (t < 1) timer = setTimeout(tick, 60 + Math.round(220 * t * t * t));
          else { spinning = false; spinBtn.disabled = false; pick(list[Math.floor(Math.random() * list.length)]); }
        };
        tick();
      }
      spinBtn.addEventListener("click", spin);

      /* ── 화면 구성 (파스텔 클레이 × 우리동네GS 리디자인) ── */
      const ICO = {
        pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-5.6 7-11a7 7 0 10-14 0c0 5.4 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>',
        star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 17l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>',
        coins: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="9" r="5.5"/><path d="M15.2 5.6a5.5 5.5 0 11-2 10.8"/><path d="M9 6.8v4.4M7.2 8h3.6M7.2 10h3.6"/></svg>',
        spin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 5v6h-6"/></svg>',
        filter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
        shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5L5.5 4h13L20 9.5"/><path d="M4 9.5h16v2a2.5 2.5 0 01-5 0 2.5 2.5 0 01-5 0 2.5 2.5 0 01-5 0v-2z"/><path d="M5 13.5V20h14v-6.5"/><path d="M10 20v-4h4v4"/></svg>'
      };
      const HERO_ART = '<svg class="hero-svg" viewBox="0 0 160 140" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<defs>' +
        '<linearGradient id="mcHeroBowl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F8AC84"/><stop offset="1" stop-color="#E27E52"/></linearGradient>' +
        '<linearGradient id="mcHeroRice" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFEF9"/><stop offset="1" stop-color="#F6EDDD"/></linearGradient>' +
        '<linearGradient id="mcHeroEgg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE08A"/><stop offset="1" stop-color="#F7C85A"/></linearGradient>' +
        '</defs>' +
        '<ellipse cx="80" cy="127" rx="46" ry="9" fill="#B98B3E" opacity=".22"/>' +
        '<path d="M58 43c-6-7 6-10 0-18" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>' +
        '<path d="M80 37c-6-7 6-10 0-18" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>' +
        '<path d="M102 43c-6-7 6-10 0-18" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>' +
        '<rect x="104" y="18" width="40" height="6" rx="3" transform="rotate(24 104 18)" fill="#D9A66A"/>' +
        '<rect x="112" y="24" width="40" height="6" rx="3" transform="rotate(18 112 24)" fill="#C9935A"/>' +
        '<path d="M58 112h44l-6 12H64z" fill="#D6703F"/>' +
        '<path d="M22 70c0 30 26 48 58 48s58-18 58-48z" fill="url(#mcHeroBowl)"/>' +
        '<path d="M30 77c5 20 24 33 50 33s45-13 50-33" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".26"/>' +
        '<path d="M30 70c4-20 24-30 50-30s46 10 50 30c-12 8-30 12-50 12S42 78 30 70z" fill="url(#mcHeroRice)"/>' +
        '<rect x="46" y="46" width="16" height="16" rx="5" transform="rotate(-12 46 46)" fill="#3E5B4E"/>' +
        '<circle cx="88" cy="53" r="10" fill="url(#mcHeroEgg)"/>' +
        '<circle cx="110" cy="60" r="8" fill="#F08A63"/>' +
        '<circle cx="70" cy="60" r="7" fill="#8CC2A9"/>' +
        '<circle cx="98" cy="64" r="5" fill="#F7B36B"/>' +
        '<circle cx="54" cy="62" r="4" fill="#F6C1B4"/>' +
        '<circle cx="122" cy="52" r="4" fill="#FFF3C9"/>' +
        '<ellipse cx="58" cy="91" rx="7" ry="4.5" fill="#F9B3A4" opacity=".85"/>' +
        '<ellipse cx="102" cy="91" rx="7" ry="4.5" fill="#F9B3A4" opacity=".85"/>' +
        '<circle cx="67" cy="86" r="4.2" fill="#4B3A30"/><circle cx="93" cy="86" r="4.2" fill="#4B3A30"/>' +
        '<circle cx="68.5" cy="84.3" r="1.4" fill="#fff"/><circle cx="94.5" cy="84.3" r="1.4" fill="#fff"/>' +
        '<path d="M74 94c3.5 4 8.5 4 12 0" fill="none" stroke="#4B3A30" stroke-width="3.4" stroke-linecap="round"/>' +
        '<path d="M134 36l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z" fill="#FFF7DA"/>' +
        '<path d="M24 30l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2z" fill="#fff" opacity=".9"/>' +
        '<circle cx="138" cy="86" r="4" fill="#fff" opacity=".75"/><circle cx="20" cy="76" r="3" fill="#fff" opacity=".75"/>' +
        '</svg>';
      function sectionHead(tone, iconSvg, num, title, sub) {
        return h("div", { class: "mc-head" },
          h("span", { class: "mc-ico " + tone, "aria-hidden": "true", html: iconSvg }),
          h("div", { class: "mc-head-txt" },
            h("h2", { class: "mc-title" }, num ? h("span", { class: "mc-step", text: num + " " }) : null, h("span", { text: title })),
            sub ? h("p", { class: "mc-sub", text: sub }) : null
          )
        );
      }
      function goToSec(id) {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      function quickTile(tone, iconSvg, title, sub, onClick) {
        const b = h("button", { type: "button", class: "quick-tile " + tone, "aria-label": title + " — " + sub,
          html: '<span class="qt-ico" aria-hidden="true">' + iconSvg + '</span><span class="qt-txt"><b>' + title + '</b><small>' + sub + '</small></span>' });
        b.addEventListener("click", onClick);
        return b;
      }

      /* ① 히어로 — 버터 옐로우 배너 + 클레이 그릇 + 룰렛 + 추천 메뉴 카드 */
      root.appendChild(h("section", { class: "menu-hero", id: "menu-hero", "aria-label": "오늘의 메뉴 룰렛" },
        h("div", { class: "hero-top" },
          h("div", { class: "hero-copy" },
            h("span", { class: "hero-tag", text: "오늘 뭐 먹지?" }),
            h("h2", { class: "hero-title", text: "오늘 뭐 먹을까?" }),
            h("p", { class: "hero-sub", text: "룰렛을 돌리거나 추천 메뉴를 눌러 3초 만에 정해요!" })
          ),
          h("div", { class: "hero-art", "aria-hidden": "true", html: HERO_ART })
        ),
        display,
        spinBtn,
        countEl,
        h("div", { class: "qp-wrap" },
          h("span", { class: "f-label qp-label", text: "추천 메뉴 — 눌러서 바로 고르기" }),
          quickPicksBox
        )
      ));

      /* ② 위치 — 메뉴를 고르면 바로 밑에 위치 입력 + 바로 아래에 ‘주변 가게 찾기’ 버튼 */
      root.appendChild(h("section", { class: "menu-card menu-sec", id: "menu-nearby", "aria-label": "내 위치 확인과 위치 입력" },
        sectionHead("mint", ICO.pin, "②", "어디서 먹을까요?", "내 위치를 확인하거나 동네·역명을 골라 주세요"),
        h("div", { class: "geo-row" }, geoBtn),
        h("label", { class: "field" },
          h("span", { class: "f-label", text: "현재 위치 (동네·역명 직접 입력)" }),
          h("div", { class: "f-box" }, locInput)
        ),
        locChipsBox,
        locStatus,
        searchBtn
      ));

      /* ③ 종류 · 조건 */
      root.appendChild(h("section", { class: "menu-card menu-sec", id: "menu-filters", "aria-label": "음식 종류와 조건" },
        sectionHead("butter", ICO.filter, "③", "어떤 집이 좋아요?", "종류 · 인원 · 가격대 · 분위기를 고르면 가게 추천에 반영돼요"),
        h("div", { class: "block menu-cat-block" }, h("span", { class: "f-label", text: "음식 종류" }), cat.el),
        h("div", { class: "block" }, h("span", { class: "f-label", text: "인원" }), partyChips.el),
        h("div", { class: "block" }, h("span", { class: "f-label", text: "가격대 (1인 기준)" }), priceChips.el),
        h("div", { class: "block" }, h("span", { class: "f-label", text: "분위기 (여러 개 선택)" }), moodChips.el),
        h("div", { class: "block menu-excl-block" }, h("span", { class: "f-label", text: "제외 조건 (메뉴 추천에서 빼기 · 여러 개 선택)" }), excl.el)
      ));

      /* ④ 주변 가게 비교 — ②의 ‘주변 가게 찾기’를 누르면 여기로 이어져요: 지도 링크 + 가게 비교 + 👍 오이 추천 */
      root.appendChild(h("section", { class: "menu-card menu-sec", id: "menu-stores", "aria-label": "주변 가게 찾기와 가게 비교" },
        sectionHead("peach", ICO.shop, "④", "주변 가게 비교", "‘주변 가게 찾기’를 누르면 카카오맵·네이버지도·구글맵에서 찾은 실제 가게와 평점이 여기에 나타나요. 가게를 탭하면 길찾기, ‘비교표에 담기’를 누르면 👍 오이 추천 비교표가 만들어져요"),
        placesBox,
        compareBox,
        mapBox,
        editorDetails,
        h("div", { class: "cmp-actions" }, cmpCopyBtn, cmpPngBtn, cmpShareBtn),
        menuFallback
      ));

      /* ⑤ 더치페이 계산기 · 입금계좌 정산 */
      root.appendChild(h("section", { class: "menu-card menu-sec", id: "menu-dutch", "aria-label": "더치페이 계산기" },
        sectionHead("sky", ICO.coins, "⑤", "더치페이 계산기 · 입금계좌 정산", "총액과 인원만 넣으면 1인당 입금액과 정산 문구를 바로 만들어요"),
        h("label", { class: "field" },
          h("span", { class: "f-label", text: "총 식사 금액" }),
          h("div", { class: "dp-total-row" },
            h("div", { class: "f-box dp-total-box" }, totalInput, h("span", { class: "f-unit", text: "원" })),
            importBtn
          )
        ),
        h("div", { class: "dp-people-row" },
          h("span", { class: "f-label", text: "인원수 (2~20명)" }),
          h("div", { class: "dp-stepper" }, minusBtn, peopleEl, plusBtn)
        ),
        h("div", { class: "block" }, h("span", { class: "f-label", text: "절삭 단위 (1인당 금액을 아래로 맞춤)" }), unitChips.el),
        h("div", { class: "dp-result", id: "dp-result" },
          h("div", { class: "f-label", text: "1인당 입금액" }),
          perEl,
          formulaEl
        ),
        h("div", { class: "block" }, h("span", { class: "f-label", text: "입금계좌 — 자주 쓰는 은행" }), bankChips.el),
        h("label", { class: "field" }, h("span", { class: "f-label", text: "은행명 (직접 입력 가능)" }), h("div", { class: "f-box" }, bankInput)),
        h("label", { class: "field" }, h("span", { class: "f-label", text: "계좌번호" }), h("div", { class: "f-box" }, accountInput)),
        h("label", { class: "field" }, h("span", { class: "f-label", text: "예금주" }), h("div", { class: "f-box" }, ownerInput)),
        saveRow,
        h("p", { class: "mini-note", text: "체크하면 이 기기(브라우저)에만 계좌를 저장해요. 서버로 보내지 않아요." }),
        h("label", { class: "field dp-msg-field" }, h("span", { class: "f-label", text: "정산 문구 (자동 생성)" }), dpMsg),
        h("div", { class: "dp-actions" }, dpCopyBtn, dpShareBtn)
      ));

      /* 빠른 이동 타일 — 맨 아래(한 손 닿는 곳)에 배치 */
      root.appendChild(h("div", { class: "menu-quick", role: "group", "aria-label": "빠른 이동" },
        quickTile("mint", ICO.pin, "내 위치 확인", "위치·빠른 지역", function () { goToSec("menu-nearby"); }),
        quickTile("peach", ICO.star, "가게 비교", "👍 오이 추천", function () { goToSec("menu-stores"); }),
        quickTile("sky", ICO.coins, "더치페이", "1/N 정산", function () { goToSec("menu-dutch"); }),
        quickTile("butter", ICO.spin, "한 번 더 뽑기", "룰렛 돌리기", function () { spin(); })
      ));

      root.appendChild(h("p", { class: "mc-foot", text: "무료 · 광고 없음 · 로그인 없음 — 모든 계산과 위치 이름 찾기는 이 기기 안에서만 이뤄져요." }));

      const savedAcc = U.storage.get(ACC_KEY, null);
      if (savedAcc && typeof savedAcc === "object" && (savedAcc.bank || savedAcc.account || savedAcc.owner)) {
        bankInput.value = savedAcc.bank || "";
        accountInput.value = savedAcc.account || "";
        ownerInput.value = savedAcc.owner || "";
        saveCheck.checked = true;
        paintBankChips();
      }
      const savedStores = loadStores();
      if (savedStores) stores = savedStores;

      renderCount();
      renderQuickPicks();
      renderLocChips();
      renderEditor();
      renderCompare();
      renderMap();
      calcDutch();

      return {
        destroy: function () {
          clearTimeout(timer); clearTimeout(locPulseTimer); closeLocalImageModal();
          returnStaticAnchors();
          window.removeEventListener("hashchange", onThemeHash);
          document.body.classList.remove("menu-clay-theme");
        },
      };
    },
  });

  /* ───────────────────────── 12. 로또 번호 조합기 ───────────────────────── */
  T.register({
    id: "lotto", cat: "fun", icon: "lotto",
    name: "로또 번호 조합기",
    sub: "1~45 중복 없는 6개 + 보너스, 고정수·제외수 설정, 생성 기록 저장",
    kw: ["로또", "번호", "조합", "랜덤", "복권", "고정수", "제외수", "6/45", "추첨"],
    mount: function (root, api) {
      const KEY = "usefultools.v1.lotto";
      const state = {}; // num → 0 | 1(fixed) | 2(excluded)
      const grid = h("div", { class: "lotto-grid", id: "lotto-grid" });
      const btns = [];
      for (let n = 1; n <= 45; n++) {
        (function (n) {
          const b = h("button", { type: "button", class: "ball-btn", "data-n": n, "aria-label": "번호 " + n, "aria-pressed": "false" }, h("span", { text: String(n) }));
          b.addEventListener("click", function () {
            state[n] = ((state[n] || 0) + 1) % 3;
            paint(n);
            renderLegend();
          });
          btns.push(b);
          grid.appendChild(b);
        })(n);
      }
      function paint(n) {
        const b = btns[n - 1], st = state[n] || 0;
        b.setAttribute("data-state", String(st));
        b.setAttribute("aria-pressed", st ? "true" : "false");
        b.title = st === 1 ? "고정수" : st === 2 ? "제외수" : "선택 안 함";
      }
      const legend = h("p", { class: "mini-note", id: "lotto-legend" });
      const genBtn = h("button", { type: "button", class: "btn primary big", id: "lotto-gen", html: U.icon("lotto", 20) + " <span>번호 6개 뽑기</span>" });
      const resetBtn = h("button", { type: "button", class: "btn", id: "lotto-reset", text: "고정·제외 초기화" });
      const drawBox = h("div", { class: "lotto-draw", id: "lotto-draw", "aria-live": "polite" });
      const histTitle = h("h3", { class: "sub-h", text: "생성 기록" });
      const histBox = h("div", { class: "lotto-history", id: "lotto-history" });
      const clearBtn = h("button", { type: "button", class: "btn ghost small", id: "lotto-clear", text: "기록 지우기" });

      root.appendChild(h("p", { class: "mini-note", text: "번호를 한 번 누르면 고정수(테두리), 두 번 누르면 제외수(취소선), 세 번 누르면 해제돼요." }));
      root.appendChild(grid);
      root.appendChild(legend);
      root.appendChild(h("div", { class: "btn-row" }, genBtn, resetBtn));
      root.appendChild(drawBox);
      root.appendChild(h("hr", { class: "rule" }));
      root.appendChild(histTitle);
      root.appendChild(histBox);
      root.appendChild(clearBtn);

      let records = U.storage.get(KEY, []);
      if (!Array.isArray(records)) records = [];
      let current = null;

      function renderLegend() {
        const fixed = [], excluded = [];
        for (let n = 1; n <= 45; n++) { if (state[n] === 1) fixed.push(n); else if (state[n] === 2) excluded.push(n); }
        legend.textContent = "고정수 " + fixed.length + "개" + (fixed.length ? " (" + fixed.join(", ") + ")" : "") + " · 제외수 " + excluded.length + "개";
        return { fixed: fixed, excluded: excluded };
      }
      function paintHistory() {
        histBox.innerHTML = "";
        if (!records.length) { histBox.appendChild(h("p", { class: "empty-note", text: "아직 저장된 조합이 없어요. 번호를 뽑으면 이 기기에 자동 저장돼요." })); return; }
        records.slice().reverse().forEach(function (r) {
          const d = new Date(r.t);
          const ts = (d.getMonth() + 1) + "/" + d.getDate() + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
          histBox.appendChild(h("div", { class: "hist-row" },
            h("span", { class: "hist-time", text: ts }),
            h("span", { class: "hist-nums", text: r.nums.join(" ") + "  + " + r.bonus })
          ));
        });
      }
      function drawBalls(nums, bonus, bigMode) {
        drawBox.innerHTML = "";
        nums.forEach(function (n) { drawBox.appendChild(h("span", { class: "lball n" + (n <= 10 ? " a" : n <= 20 ? " b" : n <= 30 ? " c" : n <= 40 ? " d" : " e"), text: String(n) })); });
        if (bonus) {
          drawBox.appendChild(h("span", { class: "plus", text: "+" }));
          drawBox.appendChild(h("span", { class: "lball bonus", text: String(bonus) }));
        }
      }
      function emit() {
        if (!current) { api.setResult(null); return; }
        const { fixed, excluded } = renderLegend();
        const r = current;
        const csvLines = ["생성시각,번호1,번호2,번호3,번호4,번호5,번호6,보너스"];
        records.slice().reverse().forEach(function (x) {
          csvLines.push([new Date(x.t).toLocaleString("ko-KR"), x.nums[0], x.nums[1], x.nums[2], x.nums[3], x.nums[4], x.nums[5], x.bonus].join(","));
        });
        const text = ["[로또 번호 조합]", r.nums.join(" ") + " + 보너스 " + r.bonus,
          "고정수: " + (fixed.length ? fixed.join(", ") : "없음"), "제외수: " + (excluded.length ? excluded.join(", ") : "없음")].join("\n");
        api.setResult({
          bigLabel: "이번 조합 (6개 + 보너스)", big: r.nums.join(" ") + " + " + r.bonus,
          rows: [
            { label: "당첨 번호 6개", value: r.nums.join(", ") },
            { label: "보너스 번호", value: String(r.bonus) },
            { label: "고정수", value: fixed.length ? fixed.join(", ") : "없음" },
            { label: "제외수", value: excluded.length ? excluded.join(", ") + " (" + excluded.length + "개)" : "없음" },
            { label: "저장된 기록", value: records.length + "개" },
          ],
          text: text,
          csv: csvLines.join("\n"),
          note: "번호는 완전 무작위로 뽑아요. 로또는 확률 게임이니 즐거움용으로만 사용해 주세요. (1등 확률 1/8,145,060)",
        });
      }
      function generate() {
        const { fixed, excluded } = renderLegend();
        if (fixed.length > 5) { legend.textContent = "고정수는 최대 5개까지 고를 수 있어요. 하나를 해제해 주세요."; return; }
        const pool = [];
        for (let n = 1; n <= 45; n++) if (!excluded.includes(n) && !fixed.includes(n)) pool.push(n);
        if (fixed.length + pool.length < 6) { legend.textContent = "제외수가 너무 많아 6개를 뽑을 수 없어요. 제외수를 줄여 주세요."; return; }
        // Fisher–Yates
        for (let i = pool.length - 1; i > 0; i--) {
          let r;
          if (window.crypto && window.crypto.getRandomValues) { const a = new Uint32Array(1); window.crypto.getRandomValues(a); r = a[0] % (i + 1); }
          else r = Math.floor(Math.random() * (i + 1));
          const t = pool[i]; pool[i] = pool[r]; pool[r] = t;
        }
        const picked = fixed.slice();
        while (picked.length < 6) picked.push(pool.pop());
        picked.sort(function (a, b) { return a - b; });
        const remaining = pool.slice().sort(function (a, b) { return a - b; });
        let bonus = remaining.length ? remaining[(window.crypto ? (function () { const a = new Uint32Array(1); window.crypto.getRandomValues(a); return a[0] % remaining.length; })() : Math.floor(Math.random() * remaining.length))] : 0;
        const rec = { t: new Date().toISOString(), nums: picked, bonus: bonus };
        records.push(rec);
        if (records.length > 20) records = records.slice(-20);
        U.storage.set(KEY, records);
        current = rec;
        drawBalls(picked, bonus);
        renderLegend();
        paintHistory();
        emit();
      }
      genBtn.addEventListener("click", generate);
      resetBtn.addEventListener("click", function () {
        for (let n = 1; n <= 45; n++) { state[n] = 0; paint(n); }
        renderLegend();
        if (current) emit();
      });
      clearBtn.addEventListener("click", function () {
        records = []; U.storage.set(KEY, records); paintHistory();
        if (current) emit();
      });
      renderLegend();
      paintHistory();
    },
  });
})();
