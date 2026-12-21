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

  /* ───────────────────────── 11. 오늘 뭐 먹지 메뉴 추천기 ───────────────────────── */
  T.register({
    id: "menu", cat: "fun", icon: "menu",
    name: "오늘 뭐 먹지 메뉴 추천기",
    sub: "한식·중식·일식·양식·분식·혼밥 필터 + 제외 조건 + 룰렛 추천",
    kw: ["메뉴", "점심", "저녁", "뭐먹지", "음식", "추천", "룰렛", "한식", "중식", "일식", "분식", "혼밥"],
    mount: function (root, api) {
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
        { n: "편의점 도시락", c: "혼밥", t: [] }, { n: "삼각김밥 + 컵라면", c: "혼밥", t: ["spicy", "soup", "noodle", "flour"] },
        { n: "혼밥 김치찌개 정식", c: "혼밥", t: ["spicy", "soup"] }, { n: "소고기 덮밥", c: "혼밥", t: ["meat"] },
        { n: "잔치국수 한 그릇", c: "혼밥", t: ["soup", "noodle", "flour"] }, { n: "에그 샌드위치", c: "혼밥", t: ["flour"] },
        { n: "김밥 + 라면", c: "혼밥", t: ["spicy", "soup", "noodle", "flour"] }, { n: "포장 초밥", c: "혼밥", t: [] },
        { n: "혼밥 돈가스", c: "혼밥", t: ["meat", "flour"] }, { n: "두부 조림 백반", c: "혼밥", t: [] },
        { n: "크리미 파스타", c: "혼밥", t: ["noodle", "flour"] }, { n: "혼밥 볶음밥", c: "혼밥", t: [] },
      ];
      const TAGNAME = { spicy: "매운맛", soup: "국물", noodle: "면", meat: "고기", flour: "밀가루" };
      const cat = U.chips([
        { v: "전체", t: "전체" }, { v: "한식", t: "한식" }, { v: "중식", t: "중식" }, { v: "일식", t: "일식" },
        { v: "양식", t: "양식" }, { v: "분식", t: "분식" }, { v: "혼밥", t: "혼밥" },
      ], "전체", function () { renderCount(); });
      const excl = U.chips([
        { v: "spicy", t: "매운맛 제외" }, { v: "soup", t: "국물 제외" }, { v: "noodle", t: "면 제외" },
        { v: "meat", t: "고기 제외" }, { v: "flour", t: "밀가루 제외" },
      ], [], function () { renderCount(); }, { multi: true });
      const display = h("div", { class: "roulette", id: "menu-display", "aria-live": "polite" }, h("span", { class: "rq", text: "?" }));
      const spinBtn = h("button", { type: "button", class: "btn primary big", id: "menu-spin", html: U.icon("refresh", 20) + " <span>오늘의 메뉴 돌리기</span>" });
      const countEl = h("p", { class: "mini-note", id: "menu-count" });
      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "음식 종류" }), cat.el));
      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "제외 조건 (여러 개 선택)" }), excl.el));
      root.appendChild(display);
      root.appendChild(h("div", { class: "block" }, spinBtn));
      root.appendChild(countEl);

      let spinning = false, timer = null;

      function candidates() {
        const c = cat.get(), ex = excl.get();
        return MENUS.filter(function (m) {
          if (c !== "전체" && m.c !== c) return false;
          for (let i = 0; i < ex.length; i++) if (m.t.indexOf(ex[i]) >= 0) return false;
          return true;
        });
      }
      function renderCount() {
        const list = candidates();
        countEl.textContent = "조건에 맞는 메뉴 " + list.length + "가지" + (excl.get().length ? " · 제외: " + excl.get().map(function (t) { return TAGNAME[t]; }).join(", ") : "");
        if (!spinning && !display.getAttribute("data-picked")) {
          display.innerHTML = "";
          display.appendChild(h("span", { class: "rq", text: list.length ? "?" : "—" }));
        }
      }
      function tagsText(m) { return m.t.length ? m.t.map(function (t) { return "#" + TAGNAME[t].replace(" ", ""); }).join(" ") : "#순한맛 #아무거나"; }
      function pick(m) {
        display.innerHTML = "";
        display.appendChild(h("span", { class: "rp-name", text: m.n }));
        display.appendChild(h("span", { class: "rp-cat", text: m.c + " · " + tagsText(m) }));
        display.setAttribute("data-picked", m.n);
        const list = candidates();
        const text = ["[오늘 뭐 먹지?]", "오늘의 추천: " + m.n + " (" + m.c + ")", tagsText(m), "후보 " + list.length + "가지 중에서 골랐어요."].join("\n");
        api.setResult({
          bigLabel: "오늘의 메뉴 추천 (" + m.c + ")", big: m.n,
          rows: [
            { label: "분류", value: m.c },
            { label: "특징", value: tagsText(m) },
            { label: "후보 메뉴 수", value: list.length + "가지" },
            { label: "제외 조건", value: excl.get().length ? excl.get().map(function (t) { return TAGNAME[t]; }).join(", ") : "없음" },
          ],
          text: text,
          note: "마음에 안 들면 다시 돌려 보세요. 제외 조건을 풀면 후보가 더 많아져요.",
        });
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
      renderCount();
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
