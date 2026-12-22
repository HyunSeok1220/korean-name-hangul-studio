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

  /* ───────────────────────── 11. 오늘 뭐 먹지 메뉴 추천기 (지도 비교 · 더치페이) ───────────────────────── */
  T.register({
    id: "menu", cat: "fun", icon: "menu",
    name: "오늘 뭐 먹지 메뉴 추천기",
    sub: "룰렛 메뉴 추천 + 내 위치 카카오맵·네이버지도 검색 + 평점 높은 가게 비교 + 더치페이 정산",
    kw: ["메뉴", "점심", "저녁", "뭐먹지", "음식", "추천", "룰렛", "한식", "중식", "일식", "분식", "혼밥", "카카오맵", "네이버지도", "지도", "평점", "가게", "맛집", "더치페이", "정산", "계좌", "위치"],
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
        { n: "편의점 도시락", c: "혼밥", t: [] }, { n: "삼각김밥 + 컵라면", c: "혼밥", t: ["spicy", "soup", "noodle", "flour"] },
        { n: "혼밥 김치찌개 정식", c: "혼밥", t: ["spicy", "soup"] }, { n: "소고기 덮밥", c: "혼밥", t: ["meat"] },
        { n: "잔치국수 한 그릇", c: "혼밥", t: ["soup", "noodle", "flour"] }, { n: "에그 샌드위치", c: "혼밥", t: ["flour"] },
        { n: "김밥 + 라면", c: "혼밥", t: ["spicy", "soup", "noodle", "flour"] }, { n: "포장 초밥", c: "혼밥", t: [] },
        { n: "혼밥 돈가스", c: "혼밥", t: ["meat", "flour"] }, { n: "두부 조림 백반", c: "혼밥", t: [] },
        { n: "크리미 파스타", c: "혼밥", t: ["noodle", "flour"] }, { n: "혼밥 볶음밥", c: "혼밥", t: [] },
      ];
      const TAGNAME = { spicy: "매운맛", soup: "국물", noodle: "면", meat: "고기", flour: "밀가루" };
      const LOC_KEY = "usefultools.v1.menu.loc";
      const ACC_KEY = "usefultools.v1.menu.account";
      const IS_TOSS = !!window.UT_TOSS;
      const MAX_STORES = 5;
      const BANKS = ["국민", "신한", "우리", "하나", "농협", "카카오뱅크", "토스뱅크", "케이뱅크"];
      const DEMO_STORES = [
        { name: "창동 할매순대국", kakao: "4.5", naver: "4.7", menu: "제육볶음 10,000원, 김치찌개 9,000원", way: "창동역 1번 출구 도보 4분" },
        { name: "도봉 골목식당", kakao: "4.3", naver: "4.4", menu: "제육볶음 11,000원, 된장찌개 9,000원", way: "창동역 2번 출구 도보 7분" },
      ];

      /* ── 공용 헬퍼 (복사 · 공유 · PNG 파일) ── */
      let picked = null, spinning = false, timer = null, geo = null, pngModal = null;
      let stores = [{ name: "", kakao: "", naver: "", menu: "", way: "" }];
      let people = 4;
      const unitState = { v: 1 };

      function blankStore() { return { name: "", kakao: "", naver: "", menu: "", way: "" }; }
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
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); api.toast(okMsg); return true; }
        } catch (e) {}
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

      /* ── ① 메뉴 룰렛 ── */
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

      /* ── ② 내 주변 · 지도에서 찾기 ── */
      const savedLoc = U.storage.get(LOC_KEY, "");
      const locInput = h("input", { type: "text", class: "inp", id: "menu-loc", placeholder: "동네·역명 (예: 창동, 도봉구, 강남역)", autocomplete: "off", "aria-label": "현재 위치 동네·역명", value: typeof savedLoc === "string" ? savedLoc : "" });
      const geoBtn = h("button", { type: "button", class: "btn small", id: "menu-geo", text: "내 위치 자동 감지" });
      const locStatus = h("p", { class: "mini-note", id: "menu-loc-status", text: "동네·역명을 입력하거나 '내 위치 자동 감지'를 누르면 그 기준으로 지도에서 검색해요." });
      const mapBox = h("div", { class: "menu-map", id: "menu-map" });
      const menuFallback = h("textarea", { class: "inp area menu-fallback", id: "menu-fallback", readonly: true, rows: "4", "aria-label": "복사·공유할 문구", hidden: true });

      function normLoc() { return String(locInput.value || "").trim().replace(/\s+/g, " "); }
      function mercX(lng) { return lng * 20037508.34 / 180; }
      function mercY(lat) { return Math.log(Math.tan((90 + lat) * Math.PI / 360)) * 20037508.34 / Math.PI; }
      function searchKeyword() {
        const d = picked ? picked.n : "";
        return [normLoc(), d].filter(Boolean).join(" ");
      }
      function routeKeyword() {
        const top = storeRanked()[0];
        if (top) return [normLoc(), top.name].filter(Boolean).join(" ");
        return searchKeyword();
      }
      function kakaoSearchUrl(kw) { return "https://map.kakao.com/link/search/" + encodeURIComponent(kw); }
      function naverSearchUrl(kw) {
        let u = "https://map.naver.com/p/search/" + encodeURIComponent(kw);
        if (geo && !normLoc()) u += "?c=" + mercX(geo.lng).toFixed(3) + "," + mercY(geo.lat).toFixed(3) + ",15,0,0,0,dh";
        return u;
      }
      function extLink(id, label, url, cls) {
        const attrs = { class: cls || "btn", href: url, rel: "noopener noreferrer", "data-url": url };
        if (id) attrs.id = id;
        const a = h("a", attrs, label);
        a.target = "_blank";
        return a;
      }
      function renderMap() {
        mapBox.innerHTML = "";
        if (!picked) {
          mapBox.appendChild(h("p", { class: "mini-note", id: "menu-map-hint", text: "메뉴를 뽑으면 카카오맵·네이버지도에서 바로 검색할 수 있어요." }));
          return;
        }
        const kw = searchKeyword();
        const basis = normLoc() ? normLoc() + " 기준" : (geo ? "내 위치 기준 (" + geo.lat + ", " + geo.lng + ")" : "위치 미입력");
        mapBox.appendChild(h("div", { class: "menu-map-kw", id: "menu-map-kw" },
          h("span", { class: "f-label", text: "지도 검색 기준" }),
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
          btns.appendChild(extLink("menu-kakao", "카카오맵에서 검색", kakaoSearchUrl(kw)));
          btns.appendChild(extLink("menu-naver", "네이버지도에서 검색", naverSearchUrl(kw)));
          btns.appendChild(extLink("menu-route", "찾아가는 방법(길찾기)", kakaoSearchUrl(routeKeyword()), "btn accent"));
          mapBox.appendChild(btns);
          mapBox.appendChild(h("p", { class: "mini-note", id: "menu-map-note", text: "버튼을 누르면 새 탭에서 지도가 열려요. 평점·메뉴판·찾아가는 방법을 확인한 뒤 아래 비교표에 적어 주세요." }));
        }
        const top = storeRanked()[0];
        const from = normLoc() || (geo ? "내 위치 (" + geo.lat + ", " + geo.lng + ")" : "현재 위치 (또는 동네·역명 입력)");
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
        renderMap();
        syncResult();
      });
      geoBtn.addEventListener("click", function () {
        if (!navigator.geolocation) {
          locStatus.textContent = "이 브라우저에서는 위치 자동 감지를 지원하지 않아요. 동네·역명을 직접 입력해 주세요.";
          api.toast("위치 자동 감지를 지원하지 않아요");
          return;
        }
        geoBtn.disabled = true;
        locStatus.textContent = "현재 위치를 확인하는 중…";
        navigator.geolocation.getCurrentPosition(function (pos) {
          geoBtn.disabled = false;
          geo = { lat: Number(Number(pos.coords.latitude).toFixed(4)), lng: Number(Number(pos.coords.longitude).toFixed(4)) };
          locStatus.textContent = "✓ 현재 위치 확인됨 (" + geo.lat + ", " + geo.lng + ") — 동네·역명을 입력하면 검색 범위를 좁혀요. 비워 두면 이 위치 기준으로 검색해요.";
          api.toast("현재 위치를 확인했어요 (" + geo.lat + ", " + geo.lng + ")");
          renderMap(); syncResult();
        }, function () {
          geoBtn.disabled = false;
          locStatus.textContent = "위치를 가져오지 못했어요. 동네·역명(예: 창동)을 직접 입력해 주세요.";
          api.toast("위치를 가져오지 못했어요 — 동네·역명을 직접 입력해 주세요");
        }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 });
      });

      /* ── ③ 후보 가게 비교 (평점 우선 · 최대 5곳) ── */
      const editorBox = h("div", { class: "store-editor", id: "store-editor" });
      const addStoreBtn = h("button", { type: "button", class: "btn small", id: "store-add", text: "가게 추가 (1/5)" });
      const demoStoreBtn = h("button", { type: "button", class: "btn ghost small", id: "store-demo", text: "예시 채우기" });
      const compareBox = h("div", { class: "store-compare", id: "store-compare", "aria-live": "polite" });
      const cmpCopyBtn = h("button", { type: "button", class: "btn small", id: "cmp-copy", text: "비교표 복사" });
      const cmpPngBtn = h("button", { type: "button", class: "btn small", id: "cmp-png", text: "비교표 PNG" });
      const cmpShareBtn = h("button", { type: "button", class: "btn small", id: "cmp-share", text: "비교표 공유" });

      function ratingVal(v) {
        if (v === null || v === undefined) return null;
        const raw = String(v).trim().replace(",", ".");
        if (raw === "") return null;
        const n = Number(raw);
        if (!isFinite(n) || n < 0 || n > 5) return null;
        return n;
      }
      function storeRanked() {
        const list = [];
        stores.forEach(function (st, idx) {
          const name = String(st.name || "").trim();
          if (!name) return;
          const k = ratingVal(st.kakao), n = ratingVal(st.naver);
          const vals = [k, n].filter(function (x) { return x !== null; });
          const avg = vals.length ? vals.reduce(function (a, b) { return a + b; }, 0) / vals.length : null;
          list.push({ idx: idx, name: name, kakao: k, naver: n, avg: avg, menu: String(st.menu || ""), way: String(st.way || "") });
        });
        list.sort(function (a, b) {
          if (a.avg === null && b.avg !== null) return 1;
          if (a.avg !== null && b.avg === null) return -1;
          if (a.avg !== null && b.avg !== null && b.avg !== a.avg) return b.avg - a.avg;
          const ca = (a.kakao !== null ? 1 : 0) + (a.naver !== null ? 1 : 0);
          const cb = (b.kakao !== null ? 1 : 0) + (b.naver !== null ? 1 : 0);
          if (cb !== ca) return cb - ca;
          return a.name.localeCompare(b.name, "ko");
        });
        return list;
      }
      function updateAddLabel() {
        addStoreBtn.textContent = "가게 추가 (" + stores.length + "/" + MAX_STORES + ")";
        addStoreBtn.disabled = stores.length >= MAX_STORES;
      }
      function updateAvg(i) {
        const el = document.getElementById("store-avg-" + i);
        if (!el) return;
        const k = ratingVal(stores[i].kakao), n = ratingVal(stores[i].naver);
        const vals = [k, n].filter(function (x) { return x !== null; });
        el.textContent = vals.length ? "평균 ★ " + (vals.reduce(function (a, b) { return a + b; }, 0) / vals.length).toFixed(1) : "";
      }
      function renderEditor(focusIdx) {
        editorBox.innerHTML = "";
        stores.forEach(function (st, i) {
          const nameI = h("input", { type: "text", class: "inp", id: "store-name-" + i, value: st.name, placeholder: "예: 창동 할매순대국", autocomplete: "off", "aria-label": "후보 " + (i + 1) + " 가게명" });
          const kakaoI = h("input", { type: "number", class: "inp", id: "store-kakao-" + i, value: st.kakao, min: "0", max: "5", step: "0.1", inputmode: "decimal", placeholder: "예: 4.5", "aria-label": "후보 " + (i + 1) + " 카카오맵 평점" });
          const naverI = h("input", { type: "number", class: "inp", id: "store-naver-" + i, value: st.naver, min: "0", max: "5", step: "0.1", inputmode: "decimal", placeholder: "예: 4.6", "aria-label": "후보 " + (i + 1) + " 네이버지도 평점" });
          const menuI = h("input", { type: "text", class: "inp", id: "store-menu-" + i, value: st.menu, placeholder: "예: 제육볶음 10,000원, 김치찌개 9,000원", "aria-label": "후보 " + (i + 1) + " 대표 메뉴와 가격" });
          const wayI = h("input", { type: "text", class: "inp", id: "store-way-" + i, value: st.way, placeholder: "예: 창동역 1번 출구 도보 4분", "aria-label": "후보 " + (i + 1) + " 찾아가는 방법" });
          const delBtn = h("button", { type: "button", class: "se-del", id: "store-del-" + i, "aria-label": "후보 " + (i + 1) + " 삭제", text: "삭제" });
          const avgEl = h("span", { class: "se-avg", id: "store-avg-" + i });
          function bind(inputEl, field) {
            inputEl.addEventListener("input", function () {
              stores[i][field] = inputEl.value;
              updateAvg(i);
              renderCompare(); syncResult();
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
                updateAvg(i); renderCompare(); syncResult();
              }
            });
          }
          bind(nameI, "name"); bind(kakaoI, "kakao"); bind(naverI, "naver"); bind(menuI, "menu"); bind(wayI, "way");
          delBtn.addEventListener("click", function () {
            if (stores.length === 1) stores[0] = blankStore(); else stores.splice(i, 1);
            renderEditor(); renderCompare(); syncResult(); updateAddLabel();
            api.toast("후보 " + (i + 1) + " 자리를 비웠어요.");
          });
          editorBox.appendChild(h("div", { class: "store-edit", "data-idx": i },
            h("div", { class: "se-head" }, h("span", { class: "se-no", text: "후보 " + (i + 1) }), avgEl, delBtn),
            h("label", { class: "se-field" }, h("span", { class: "f-label", text: "가게명" }), nameI),
            h("div", { class: "store-rate" },
              h("label", { class: "se-field" }, h("span", { class: "f-label", text: "카카오맵 평점 ★" }), kakaoI),
              h("label", { class: "se-field" }, h("span", { class: "f-label", text: "네이버지도 평점 ★" }), naverI)
            ),
            h("label", { class: "se-field" }, h("span", { class: "f-label", text: "대표 메뉴 & 가격" }), menuI),
            h("label", { class: "se-field" }, h("span", { class: "f-label", text: "찾아가는 방법" }), wayI)
          ));
          updateAvg(i);
        });
        updateAddLabel();
        if (typeof focusIdx === "number") { const el = document.getElementById("store-name-" + focusIdx); if (el) el.focus(); }
      }
      function renderCompare() {
        compareBox.innerHTML = "";
        const ranked = storeRanked();
        if (!ranked.length) {
          compareBox.appendChild(h("p", { class: "empty-note", id: "store-empty", text: "후보 가게를 1곳 이상 입력하면 평균 평점이 높은 순서로 비교표가 자동 정리돼요." }));
          return;
        }
        ranked.forEach(function (s, idx) {
          const sub = "카카오맵 " + (s.kakao !== null ? "★ " + s.kakao.toFixed(1) : "—") + " · 네이버지도 " + (s.naver !== null ? "★ " + s.naver.toFixed(1) : "—");
          const card = h("div", { class: "rank-card" + (idx === 0 ? " top" : ""), "data-name": s.name, "data-rank": idx + 1 },
            h("div", { class: "rc-top" },
              h("span", { class: "rc-rank", text: (idx + 1) + "위" }),
              h("span", { class: "rc-name", text: s.name }),
              h("span", { class: "rc-avg", text: s.avg !== null ? "★ " + s.avg.toFixed(1) : "평점 없음" })
            ),
            h("div", { class: "rc-ratings", text: sub }),
            h("div", { class: "rc-row" }, h("span", { class: "rc-k", text: "메뉴판" }), h("span", { class: "rc-v", text: s.menu.trim() || "메뉴·가격 미입력" })),
            h("div", { class: "rc-row" }, h("span", { class: "rc-k", text: "찾아가는 방법" }), h("span", { class: "rc-v", text: s.way.trim() || "경로 미입력" }))
          );
          const links = h("div", { class: "rc-links" });
          const sKw = [normLoc(), s.name].filter(Boolean).join(" ");
          if (IS_TOSS) {
            const cp = h("button", { type: "button", class: "btn small rc-copy", "data-query": sKw, text: "가게 검색어 복사" });
            cp.addEventListener("click", function () { copyOut(sKw, "‘" + s.name + "’ 검색어를 복사했어요 — 지도 앱에 붙여넣어 주세요.", menuFallback); });
            links.appendChild(cp);
          } else {
            links.appendChild(extLink(null, "카카오맵에서 보기", kakaoSearchUrl(sKw), "link-btn rc-map"));
            links.appendChild(extLink(null, "네이버지도에서 보기", naverSearchUrl(sKw), "link-btn rc-map"));
          }
          card.appendChild(links);
          compareBox.appendChild(card);
        });
      }
      function compareText() {
        const ranked = storeRanked();
        const lines = ["[가게 비교표 · 평점 높은 순]" + (picked ? " — " + picked.n : "")];
        if (normLoc()) lines.push("위치: " + normLoc());
        ranked.forEach(function (s, i) {
          lines.push((i + 1) + "위. " + s.name + " — " + (s.avg !== null ? "평균 ★ " + s.avg.toFixed(1) : "평점 없음") +
            " (카카오맵 " + (s.kakao !== null ? "★ " + s.kakao.toFixed(1) : "—") + " · 네이버지도 " + (s.naver !== null ? "★ " + s.naver.toFixed(1) : "—") + ")");
          lines.push("   메뉴판: " + (s.menu.trim() || "미입력"));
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
        g.fillText(truncText(g, picked ? picked.n + " 가게 비교" : "평점 높은 가게 비교", 690), 88, 214);
        g.fillStyle = "#8B6B33"; g.font = "500 24px Pretendard, sans-serif";
        g.fillText(truncText(g, "평점 높은 순 · " + (normLoc() || (geo ? "내 위치 기준" : "내 주변")), 690), 88, 262);
        /* 가게 카드 — 1위는 버터빛, 나머지는 화이트 클레이 */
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
          g.textAlign = "left"; g.fillStyle = "#4B3A30"; g.font = "700 34px Pretendard, sans-serif";
          g.fillText(truncText(g, s.name, 620), 172, y + 56);
          g.textAlign = "right"; g.fillStyle = i === 0 ? "#C4652F" : "#4B3A30"; g.font = "700 30px Pretendard, sans-serif";
          g.fillText(s.avg !== null ? "★ " + s.avg.toFixed(1) : "평점 없음", W - 88, y + 56);
          g.textAlign = "left"; g.fillStyle = "#9A8878"; g.font = "500 21px Pretendard, sans-serif";
          g.fillText("카카오맵 " + (s.kakao !== null ? "★ " + s.kakao.toFixed(1) : "—") + " · 네이버지도 " + (s.naver !== null ? "★ " + s.naver.toFixed(1) : "—"), 172, y + 88);
          g.fillStyle = "#6E5C4F"; g.font = "500 22px Pretendard, sans-serif";
          const yMenu = y + (cardH >= 190 ? 144 : cardH >= 150 ? 122 : 116);
          g.fillText(truncText(g, "메뉴판 · " + (s.menu.trim() || "미입력"), 810), 172, yMenu);
          g.fillStyle = "#9A8878";
          g.fillText(truncText(g, "찾아가는 방법 · " + (s.way.trim() || "미입력"), 810), 172, yMenu + (cardH >= 190 ? 36 : cardH >= 150 ? 30 : 28));
        });
        g.textAlign = "left"; g.fillStyle = "#9A8878"; g.font = "500 22px Pretendard, sans-serif";
        g.fillText("무료 · 광고 없음 · 기기 안에서만 계산", 84, 1298);
        g.textAlign = "right"; g.fillText("오늘 뭐 먹지 · USEFUL TOOLS", W - 84, 1298);
        return await new Promise(function (resolve) { c.toBlob(function (b) { resolve(b); }, "image/png"); });
      }
      addStoreBtn.addEventListener("click", function () {
        if (stores.length >= MAX_STORES) { api.toast("후보 가게는 최대 " + MAX_STORES + "곳까지 비교할 수 있어요."); return; }
        stores.push(blankStore());
        renderEditor(stores.length - 1);
        renderCompare(); syncResult();
      });
      demoStoreBtn.addEventListener("click", function () {
        if (stores.some(function (s) { return String(s.name || "").trim() !== ""; })) {
          api.toast("이미 입력한 가게가 있어요 — 빈 후보 칸에 직접 적어 주세요.");
          return;
        }
        stores = DEMO_STORES.map(function (s) { return { name: s.name, kakao: s.kakao, naver: s.naver, menu: s.menu, way: s.way }; });
        renderEditor(); renderCompare(); syncResult();
        api.toast("예시 가게 2곳을 채웠어요 — 값을 바꿔 비교해 보세요.");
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

      /* ── ④ 더치페이 계산기 + 입금계좌 정산 ── */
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
      function extractWon(text) {
        const out = []; const re = /(\d[\d,]*)\s*원/g; let m;
        while ((m = re.exec(String(text || ""))) !== null) {
          const n = Number(m[1].replace(/,/g, ""));
          if (isFinite(n) && n > 0) out.push(n);
        }
        return out;
      }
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
        api.toast("1위 " + top.name + " 메뉴판 가격 " + prices.length + "개 합계 " + U.num(sum) + "원을 불러왔어요.");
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
        countEl.textContent = "조건에 맞는 메뉴 " + list.length + "가지" + (excl.get().length ? " · 제외: " + excl.get().map(function (t) { return TAGNAME[t]; }).join(", ") : "");
        if (!spinning && !display.getAttribute("data-picked")) {
          display.innerHTML = "";
          display.appendChild(h("span", { class: "rq", text: list.length ? "?" : "—" }));
        }
      }
      function syncResult() {
        if (!picked) { api.setResult(null); return; }
        const list = candidates();
        const ranked = storeRanked();
        const total = totalVal(), per = dutchPer();
        const locLabel = normLoc() || (geo ? "내 위치 (" + geo.lat + ", " + geo.lng + ")" : "미설정");
        const rows = [
          { label: "분류", value: picked.c },
          { label: "특징", value: tagsText(picked) },
          { label: "후보 메뉴 수", value: list.length + "가지" },
          { label: "제외 조건", value: excl.get().length ? excl.get().map(function (t) { return TAGNAME[t]; }).join(", ") : "없음" },
          { label: "위치", value: locLabel },
          { label: "지도 검색어", value: searchKeyword() },
        ];
        if (ranked.length) rows.push({ label: "가게 1위", value: ranked[0].name + (ranked[0].avg !== null ? " · 평균 ★ " + ranked[0].avg.toFixed(1) : " · 평점 없음") });
        if (total > 0) rows.push({ label: "1인당 정산 (" + people + "명)", value: U.num(per) + "원" });
        const lines = [
          "[오늘 뭐 먹지?]",
          "오늘의 추천: " + picked.n + " (" + picked.c + ")",
          tagsText(picked),
          "후보 " + list.length + "가지 중에서 골랐어요.",
          "위치: " + locLabel,
          "지도 검색어: " + searchKeyword(),
        ];
        if (ranked.length) lines.push("", compareText());
        if (total > 0) lines.push("", settleMessage());
        api.setResult({
          bigLabel: "오늘의 메뉴 추천 (" + picked.c + ")",
          big: picked.n,
          rows: rows,
          text: lines.join("\n"),
          note: IS_TOSS ? "평점은 지도에서 확인한 값을 직접 입력해 평균을 내요. 토스 앱에서는 검색어를 복사해 카카오맵·네이버지도 앱에 붙여넣어 검색해 주세요." : "평점은 지도에서 확인한 값을 직접 입력해 평균을 내요. '카카오맵·네이버지도에서 검색'을 누르면 새 탭에서 그 위치의 메뉴를 찾아 줘요.",
        });
      }
      function pick(m) {
        picked = m;
        display.innerHTML = "";
        display.appendChild(h("span", { class: "rp-name", text: m.n }));
        display.appendChild(h("span", { class: "rp-cat", text: m.c + " · " + tagsText(m) }));
        display.setAttribute("data-picked", m.n);
        renderMap();
        calcDutch();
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
        spin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 10-2.3 5.7"/><path d="M20 5v6h-6"/></svg>'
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
      function sectionHead(tone, iconSvg, title, sub) {
        return h("div", { class: "mc-head" },
          h("span", { class: "mc-ico " + tone, "aria-hidden": "true", html: iconSvg }),
          h("div", { class: "mc-head-txt" },
            h("h2", { class: "mc-title", text: title }),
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

      /* 히어로 — 버터 옐로우 배너 + 클레이 그릇 일러스트 + 룰렛 */
      root.appendChild(h("section", { class: "menu-hero", "aria-label": "오늘의 메뉴 룰렛" },
        h("div", { class: "hero-top" },
          h("div", { class: "hero-copy" },
            h("span", { class: "hero-tag", text: "오늘 뭐 먹지?" }),
            h("h2", { class: "hero-title", text: "오늘 뭐 먹을까?" }),
            h("p", { class: "hero-sub", text: "룰렛 한 번 돌려서 3초 만에 정해요!" })
          ),
          h("div", { class: "hero-art", "aria-hidden": "true", html: HERO_ART })
        ),
        display,
        spinBtn,
        countEl
      ));

      /* 2열 퀵 타일 — 파스텔 민트 · 피치 · 스카이 · 버터 */
      root.appendChild(h("div", { class: "menu-quick", role: "group", "aria-label": "빠른 이동" },
        quickTile("mint", ICO.pin, "내 주변 맛집", "지도에서 찾기", function () { goToSec("menu-nearby"); }),
        quickTile("peach", ICO.star, "가게 비교", "평점 랭킹", function () { goToSec("menu-stores"); }),
        quickTile("sky", ICO.coins, "더치페이", "1/N 정산", function () { goToSec("menu-dutch"); }),
        quickTile("butter", ICO.spin, "한 번 더 뽑기", "룰렛 돌리기", function () { spin(); })
      ));

      /* 음식 종류 · 제외 조건 (툴바 직계 .block 유지) */
      root.appendChild(h("div", { class: "block menu-cat-block" },
        h("span", { class: "f-label", text: "음식 종류" }), cat.el));
      root.appendChild(h("div", { class: "block menu-excl-block" },
        h("span", { class: "f-label", text: "제외 조건 (여러 개 선택)" }), excl.el));

      /* ① 내 주변 */
      root.appendChild(h("section", { class: "menu-card menu-sec", id: "menu-nearby", "aria-label": "내 주변 맛집 찾기" },
        sectionHead("mint", ICO.pin, "내 주변 맛집", "동네·역명으로 카카오맵·네이버지도에서 바로 찾아요"),
        h("label", { class: "field" },
          h("span", { class: "f-label", text: "현재 위치 (동네·역명)" }),
          h("div", { class: "f-box" }, locInput)
        ),
        h("div", { class: "btn-row geo-row" }, geoBtn),
        locStatus,
        mapBox
      ));

      /* ② 후보 가게 비교 */
      root.appendChild(h("section", { class: "menu-card menu-sec", id: "menu-stores", "aria-label": "가게 비교" },
        sectionHead("peach", ICO.star, "가게 비교 — 평점 높은 순", "지도에서 본 가게를 최대 5곳 적으면 평균 평점 순으로 줄을 세워요"),
        h("p", { class: "mini-note mc-note", text: "카카오맵·네이버지도 평점의 평균이 높은 순서로 자동 정렬되고, 1위 가게는 버터빛 카드로 강조돼요." }),
        editorBox,
        h("div", { class: "btn-row store-add-row" }, addStoreBtn, demoStoreBtn),
        compareBox,
        h("div", { class: "cmp-actions" }, cmpCopyBtn, cmpPngBtn, cmpShareBtn),
        menuFallback
      ));

      /* ③ 더치페이 계산기 · 입금계좌 정산 */
      root.appendChild(h("section", { class: "menu-card menu-sec", id: "menu-dutch", "aria-label": "더치페이 계산기" },
        sectionHead("sky", ICO.coins, "더치페이 계산기 · 입금계좌 정산", "총액과 인원만 넣으면 1인당 입금액과 정산 문구를 바로 만들어요"),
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

      root.appendChild(h("p", { class: "mc-foot", text: "무료 · 광고 없음 · 로그인 없음 — 모든 계산은 이 기기 안에서만 이뤄져요." }));

      const savedAcc = U.storage.get(ACC_KEY, null);
      if (savedAcc && typeof savedAcc === "object" && (savedAcc.bank || savedAcc.account || savedAcc.owner)) {
        bankInput.value = savedAcc.bank || "";
        accountInput.value = savedAcc.account || "";
        ownerInput.value = savedAcc.owner || "";
        saveCheck.checked = true;
        paintBankChips();
      }

      renderCount();
      renderEditor();
      renderCompare();
      renderMap();
      calcDutch();

      return {
        destroy: function () {
          clearTimeout(timer); closeLocalImageModal();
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
