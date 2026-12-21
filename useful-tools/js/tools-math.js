/* 유용한 도구 허브 — 2단계 수학·과학 계산기 팩 (13~17):
 * 방정식 · 분수/GCD/LCM/소인수분해 · 도형 넓이·부피 · 화학·물리 · 통계·확률 */
(function () {
  "use strict";
  const U = window.UT, h = U.h, T = window.Tools;

  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; }
  function fmtNum(v) {
    if (!isFinite(v)) return "—";
    if (Number.isInteger(v)) return U.num(v);
    const a = Math.abs(v);
    if (a !== 0 && (a < 1e-6 || a >= 1e12)) return v.toExponential(4);
    return (Math.round(v * 1e6) / 1e6).toString();
  }

  /* ───────────────────────── 13. 1차·2차 방정식 & 근의 공식 ───────────────────────── */
  T.register({
    id: "equation", cat: "math", icon: "equation",
    name: "1차·2차 방정식 & 근의 공식",
    sub: "ax²+bx+c=0의 판별식·실근·허근·근의 공식 과정을 단계별로",
    kw: ["방정식", "이차방정식", "일차방정식", "근의공식", "판별식", "근", "허근", "중근", "수학", "계산기"],
    mount: function (root, api) {
      const seg = U.seg([{ v: "q", t: "2차 방정식" }, { v: "l", t: "1차 방정식" }], "q", function () { sync(); calc(); });
      const aIn = U.numInput(1, { step: "any", id: "eq-a" });
      const bIn = U.numInput(-3, { step: "any", id: "eq-b" });
      const cIn = U.numInput(2, { step: "any", id: "eq-c" });
      const boxQ = h("div", { class: "form-grid" },
        U.field("a (x²의 계수)", aIn), U.field("b (x의 계수)", bIn), U.field("c (상수항)", cIn));
      // 1차 전용 입력은 별도로 만든다
      const aL = U.numInput(2, { step: "any", id: "eq-al" });
      const bL = U.numInput(-6, { step: "any", id: "eq-bl" });
      const boxL = h("div", { class: "form-grid" });
      boxL.appendChild(U.field("a (x의 계수)", aL));
      boxL.appendChild(U.field("b (상수항)", bL));
      const eqLine = h("div", { class: "eq-line", id: "eq-line" });
      const noteEl = h("p", { class: "mini-note", text: "a, b, c에 숫자를 넣으면 판별식과 근을 바로 계산해요." });

      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "방정식 종류" }), seg.el));
      root.appendChild(boxQ);
      root.appendChild(boxL);
      root.appendChild(eqLine);
      root.appendChild(noteEl);
      [aIn, bIn, cIn, aL, bL].forEach(function (el) { el.addEventListener("input", calc); });

      function sync() { const q = seg.get() === "q"; boxQ.hidden = !q; boxL.hidden = q; }
      function fracText(num, den) {
        if (den === 0) return "—";
        if (den < 0) { num = -num; den = -den; }
        const g = gcd(num, den) || 1;
        num /= g; den /= g;
        return den === 1 ? String(num) : num + "/" + den;
      }
      function term(v, name) {
        if (v === 0) return "";
        const av = Math.abs(v), sign = v < 0 ? " − " : " + ";
        const coef = av === 1 && name ? "" : fmtNum(av);
        return sign + coef + name;
      }
      function poly(a, b, c) {
        let s = (a < 0 ? "−" : "") + (Math.abs(a) === 1 ? "" : fmtNum(Math.abs(a))) + "x²";
        s += term(b, "x") + term(c, "");
        return s + " = 0";
      }

      function calc() {
        if (seg.get() === "q") {
          const a = U.parseNum(aIn.value), b = U.parseNum(bIn.value), c = U.parseNum(cIn.value);
          if (!isFinite(a) || !isFinite(b) || !isFinite(c)) { eqLine.textContent = ""; api.setResult(null); return; }
          if (a === 0) {
            eqLine.textContent = "a = 0이면 2차 방정식이 아니에요. '1차 방정식' 탭을 이용하거나 a를 0이 아닌 값으로 넣어 주세요.";
            api.setResult(null); return;
          }
          eqLine.textContent = poly(a, b, c);
          const D = b * b - 4 * a * c;
          const rows = [
            { label: "판별식 D = b² − 4ac", value: fmtNum(b) + "² − 4×" + fmtNum(a) + "×" + fmtNum(c) + " = " + fmtNum(D) },
          ];
          let bigLabel = "근", big, textLines;
          if (D > 0) {
            const sq = Math.sqrt(D);
            const r1 = (-b + sq) / (2 * a), r2 = (-b - sq) / (2 * a);
            const hi = Math.max(r1, r2), lo = Math.min(r1, r2);
            const isPerfect = Math.abs(sq - Math.round(sq)) < 1e-10;
            big = "x = " + fmtNum(lo) + ", " + fmtNum(hi);
            rows.push({ label: "판별식 해석", value: "D > 0 → 서로 다른 두 실근" });
            rows.push({ label: "근의 공식", value: "x = (−b ± √D) ÷ 2a = (" + fmtNum(-b) + " ± √" + fmtNum(D) + ") ÷ " + fmtNum(2 * a) });
            if (isPerfect) rows.push({ label: "정확한 근", value: "x = " + fracText(-b - Math.round(sq), 2 * a) + ", x = " + fracText(-b + Math.round(sq), 2 * a) });
            rows.push({ label: "두 근", value: "x₁ = " + fmtNum(lo) + " · x₂ = " + fmtNum(hi) });
            rows.push({ label: "두 근의 합 (−b/a)", value: fmtNum(-b / a) });
            rows.push({ label: "두 근의 곱 (c/a)", value: fmtNum(c / a) });
            textLines = [poly(a, b, c), "D = " + fmtNum(D) + " (> 0, 서로 다른 두 실근)", "x = " + fmtNum(lo) + ", " + fmtNum(hi)];
          } else if (D === 0) {
            const r = -b / (2 * a);
            bigLabel = "중근"; big = "x = " + fmtNum(r) + " (중근)";
            rows.push({ label: "판별식 해석", value: "D = 0 → 중근(같은 실근 두 개)" });
            rows.push({ label: "근의 공식", value: "x = −b ÷ 2a = " + fmtNum(-b) + " ÷ " + fmtNum(2 * a) + " = " + fmtNum(r) });
            if (Number.isInteger(-b) && Number.isInteger(2 * a)) rows.push({ label: "정확한 근", value: "x = " + fracText(-b, 2 * a) });
            textLines = [poly(a, b, c), "D = 0 (중근)", "x = " + fmtNum(r)];
          } else {
            const re = -b / (2 * a), im = Math.sqrt(-D) / (2 * a);
            const ai = Math.abs(im);
            bigLabel = "허근 (복소수 근)"; big = "x = " + fmtNum(re) + " ± " + fmtNum(ai) + "i";
            rows.push({ label: "판별식 해석", value: "D < 0 → 실근 없음, 서로 다른 두 허근" });
            rows.push({ label: "근의 공식", value: "x = (−b ± i√(−D)) ÷ 2a = (" + fmtNum(-b) + " ± i√" + fmtNum(-D) + ") ÷ " + fmtNum(2 * a) });
            rows.push({ label: "실수부", value: fmtNum(re) });
            rows.push({ label: "허수부", value: "±" + fmtNum(ai) + "i" });
            textLines = [poly(a, b, c), "D = " + fmtNum(D) + " (< 0, 두 허근)", "x = " + fmtNum(re) + " ± " + fmtNum(ai) + "i"];
          }
          api.setResult({
            bigLabel: bigLabel, big: big, rows: rows,
            text: "[2차 방정식]\n" + textLines.join("\n"),
            note: "근의 공식 x = (−b ± √(b²−4ac)) / 2a 로 계산했어요. D < 0이면 제곱근 안이 음수라 허수 i를 사용해요.",
          });
        } else {
          const a = U.parseNum(aL.value), b = U.parseNum(bL.value);
          if (!isFinite(a) || !isFinite(b)) { eqLine.textContent = ""; api.setResult(null); return; }
          if (a === 0) {
            eqLine.textContent = "a = 0이면 x²항이 사라져 1차 방정식이 아니게 돼요 (b = 0이면 모든 수가 해, b ≠ 0이면 해 없음).";
            api.setResult(null); return;
          }
          eqLine.textContent = (a < 0 ? "−" : "") + (Math.abs(a) === 1 ? "" : fmtNum(Math.abs(a))) + "x" + term(b, "") + " = 0";
          const x = -b / a;
          const rows = [
            { label: "이항", value: fmtNum(a) + "x = " + fmtNum(-b) },
            { label: "양변 ÷ a", value: "x = " + fmtNum(-b) + " ÷ " + fmtNum(a) },
            { label: "정확한 해", value: "x = " + fracText(-b, a) },
            { label: "검산", value: fmtNum(a) + "×" + fmtNum(x) + " + " + fmtNum(b) + " = " + fmtNum(a * x + b) },
          ];
          api.setResult({
            bigLabel: "해 (x)", big: "x = " + fmtNum(x), rows: rows,
            text: "[1차 방정식]\n" + eqLine.textContent + "\nx = " + fmtNum(x),
            note: "ax + b = 0 → x = −b ÷ a 로 풀어요.",
          });
        }
      }
      sync();
      calc();
    },
  });

  /* ───────────────────────── 14. 분수·약분·통분 & GCD/LCM/소인수분해 ───────────────────────── */
  T.register({
    id: "fraction", cat: "math", icon: "fraction",
    name: "분수·약분·통분 & GCD/LCM",
    sub: "최대공약수·최소공배수·소인수분해, 분수 약분·통분·덧셈·뺄셈",
    kw: ["분수", "약분", "통분", "최대공약수", "최소공배수", "GCD", "LCM", "소인수분해", "약수", "배수", "수학"],
    mount: function (root, api) {
      const aIn = U.numInput(12, { min: 1, step: 1, id: "fr-a" });
      const bIn = U.numInput(18, { min: 1, step: 1, id: "fr-b" });
      const n1 = U.numInput(1, { step: 1, id: "fr-n1" });
      const d1 = U.numInput(2, { min: 1, step: 1, id: "fr-d1" });
      const n2 = U.numInput(1, { step: 1, id: "fr-n2" });
      const d2 = U.numInput(3, { min: 1, step: 1, id: "fr-d2" });

      function factor(n) {
        n = Math.abs(n);
        if (n < 2) return n === 1 ? "1" : "0";
        const parts = [];
        let x = n;
        for (let p = 2; p * p <= x; p++) {
          if (x % p === 0) {
            let e = 0;
            while (x % p === 0) { x /= p; e++; }
            parts.push(p + (e > 1 ? "^" + e : ""));
          }
        }
        if (x > 1) parts.push(String(x));
        return parts.join(" × ");
      }
      function factorHtml(n) { return factor(n).replace(/\^(\d+)/g, "<sup>$1</sup>"); }
      function reduce(n, d) { const g = gcd(n, d) || 1; return [n / g, d / g]; }

      root.appendChild(h("h3", { class: "sub-h", text: "정수 두 개 — 최대공약수 · 최소공배수 · 소인수분해" }));
      root.appendChild(h("div", { class: "form-grid" }, U.field("첫 번째 수", aIn), U.field("두 번째 수", bIn)));
      root.appendChild(h("h3", { class: "sub-h", text: "분수 두 개 — 약분 · 통분 · 덧셈 · 뺄셈" }));
      root.appendChild(h("div", { class: "form-grid four" },
        U.field("분자 1", n1), U.field("분모 1", d1), U.field("분자 2", n2), U.field("분모 2", d2)));
      root.appendChild(h("p", { class: "mini-note", text: "정수는 1 이상, 분모는 0이 아니어야 해요." }));
      [aIn, bIn, n1, d1, n2, d2].forEach(function (el) { el.addEventListener("input", calc); });

      function calc() {
        const a = Math.floor(U.parseNum(aIn.value)), b = Math.floor(U.parseNum(bIn.value));
        const p = Math.floor(U.parseNum(n1.value)), q = Math.floor(U.parseNum(d1.value)), r = Math.floor(U.parseNum(n2.value)), s = Math.floor(U.parseNum(d2.value));
        const rows = [];
        let bigLabel = "최대공약수", big = "—", text = "[분수·약분·통분]";
        if (!(a >= 1) || !(b >= 1) || !(q !== 0) || !(s !== 0) || !isFinite(p) || !isFinite(r)) { api.setResult(null); return; }
        const g = gcd(a, b), l = Math.abs(a * b) / g;
        big = String(g);
        rows.push({ label: "최대공약수 GCD(" + a + ", " + b + ")", value: String(g) });
        rows.push({ label: "최소공배수 LCM(" + a + ", " + b + ")", value: String(l) });
        rows.push({ label: "소인수분해 " + a, value: factor(a) });
        rows.push({ label: "소인수분해 " + b, value: factor(b) });
        rows.push({ label: "약분 " + a + "/" + b, value: (function () { const x = reduce(a, b); return x[0] + "/" + x[1]; })() });
        const aq = Math.abs(q), as = Math.abs(s);
        const g1 = gcd(p, aq), g2 = gcd(r, as);
        const rn1 = p / g1, rd1 = aq / g1, rn2 = r / g2, rd2 = as / g2;
        rows.push({ label: "약분 " + p + "/" + q, value: p + "/" + q + " → " + rn1 + "/" + rd1 + (q < 0 ? " (분모 음수)" : "") });
        rows.push({ label: "약분 " + r + "/" + s, value: r + "/" + s + " → " + rn2 + "/" + rd2 });
        const lcmD = Math.abs(rd1 * rd2) / gcd(rd1, rd2);
        const tn1 = rn1 * (lcmD / rd1), tn2 = rn2 * (lcmD / rd2);
        rows.push({ label: "통분 (분모 " + lcmD + ")", value: tn1 + "/" + lcmD + " , " + tn2 + "/" + lcmD });
        const sum = reduce(tn1 + tn2, lcmD), diff = reduce(tn1 - tn2, lcmD);
        rows.push({ label: "덧셈", value: p + "/" + q + " + " + r + "/" + s + " = " + sum[0] + "/" + sum[1] });
        rows.push({ label: "뺄셈", value: p + "/" + q + " − " + r + "/" + s + " = " + diff[0] + "/" + diff[1] });
        text += "\nGCD(" + a + ", " + b + ") = " + g + " · LCM = " + l + "\n" + a + " = " + factor(a) + "\n" + b + " = " + factor(b) +
          "\n" + p + "/" + q + " + " + r + "/" + s + " = " + sum[0] + "/" + sum[1] + "\n" + p + "/" + q + " − " + r + "/" + s + " = " + diff[0] + "/" + diff[1];
        api.setResult({
          bigLabel: "GCD(" + a + ", " + b + ") · LCM(" + a + ", " + b + ")", big: g + " · " + l,
          rows: rows, text: text,
          note: "유클리드 호제법으로 최대공약수를, 소인수분해는 시행 나눗셈으로 계산해요. 덧셈·뺄셈 결과는 기약분수예요.",
        });
      }
      calc();
    },
  });

  /* ───────────────────────── 15. 도형 넓이·부피 계산기 ───────────────────────── */
  T.register({
    id: "geometry", cat: "math", icon: "geometry",
    name: "도형 넓이·부피 계산기",
    sub: "원·삼각형·사각형·구·원기둥·원뿔의 넓이, 둘레, 겉넓이, 부피",
    kw: ["도형", "넓이", "부피", "원", "삼각형", "사각형", "구", "원기둥", "원뿔", "둘레", "겉넓이", "수학"],
    mount: function (root, api) {
      const SHAPES = {
        circle: { name: "원", inputs: [["r", "반지름 r", "cm", 5]] },
        triangle: { name: "삼각형", inputs: [["b", "밑변 b", "cm", 8], ["h", "높이 h", "cm", 6]] },
        rect: { name: "사각형(직사각형)", inputs: [["w", "가로", "cm", 8], ["h", "세로", "cm", 6]] },
        sphere: { name: "구", inputs: [["r", "반지름 r", "cm", 5]] },
        cylinder: { name: "원기둥", inputs: [["r", "반지름 r", "cm", 4], ["h", "높이 h", "cm", 10]] },
        cone: { name: "원뿔", inputs: [["r", "반지름 r", "cm", 4], ["h", "높이 h", "cm", 9]] },
      };
      const sel = U.select(Object.keys(SHAPES).map(function (k) { return { v: k, t: SHAPES[k].name }; }), "circle", function () { build(); calc(); }, { id: "geo-shape" });
      const inBox = h("div", { class: "form-grid", id: "geo-inputs" });
      root.appendChild(U.field("도형", sel));
      root.appendChild(inBox);
      root.appendChild(h("p", { class: "mini-note", text: "길이 단위는 cm로 계산해요. π는 3.141592653589793을 사용해요." }));
      const inputs = {};

      function build() {
        inBox.innerHTML = "";
        Object.keys(inputs).forEach(function (k) { delete inputs[k]; });
        SHAPES[sel.value].inputs.forEach(function (f) {
          const inp = U.numInput(f[3], { min: 0, step: "any", id: "geo-" + f[0] });
          inp.addEventListener("input", calc);
          inputs[f[0]] = inp;
          inBox.appendChild(U.field(f[1] + " (" + f[2] + ")", inp, f[2]));
        });
      }
      function calc() {
        const shape = sel.value;
        const v = {};
        const def = SHAPES[shape];
        for (let i = 0; i < def.inputs.length; i++) {
          const key = def.inputs[i][0];
          const val = U.parseNum(inputs[key].value);
          if (!(val > 0)) { api.setResult(null); return; }
          v[key] = val;
        }
        const PI = Math.PI, rows = [], f = fmtNum;
        let bigLabel, big, formula;
        if (shape === "circle") {
          const area = PI * v.r * v.r, per = 2 * PI * v.r;
          bigLabel = "원의 넓이"; big = f(area) + " cm²";
          rows.push({ label: "넓이 (πr²)", value: f(area) + " cm²" });
          rows.push({ label: "둘레 (2πr)", value: f(per) + " cm" });
          rows.push({ label: "지름", value: f(2 * v.r) + " cm" });
          formula = "넓이 = π × " + f(v.r) + "² = " + f(area) + " cm², 둘레 = 2 × π × " + f(v.r) + " = " + f(per) + " cm";
        } else if (shape === "triangle") {
          const area = v.b * v.h / 2;
          bigLabel = "삼각형의 넓이"; big = f(area) + " cm²";
          rows.push({ label: "넓이 (½ × 밑변 × 높이)", value: f(area) + " cm²" });
          rows.push({ label: "계산", value: "½ × " + f(v.b) + " × " + f(v.h) + " = " + f(area) });
          formula = "넓이 = ½ × " + f(v.b) + " × " + f(v.h) + " = " + f(area) + " cm²";
        } else if (shape === "rect") {
          const area = v.w * v.h, per = 2 * (v.w + v.h), diag = Math.sqrt(v.w * v.w + v.h * v.h);
          bigLabel = "사각형의 넓이"; big = f(area) + " cm²";
          rows.push({ label: "넓이 (가로 × 세로)", value: f(area) + " cm²" });
          rows.push({ label: "둘레 (2 × (가로+세로))", value: f(per) + " cm" });
          rows.push({ label: "대각선 (√(가로²+세로²))", value: f(diag) + " cm" });
          formula = "넓이 = " + f(v.w) + " × " + f(v.h) + " = " + f(area) + " cm², 둘레 = " + f(per) + " cm";
        } else if (shape === "sphere") {
          const vol = 4 / 3 * PI * Math.pow(v.r, 3), surf = 4 * PI * v.r * v.r;
          bigLabel = "구의 부피"; big = f(vol) + " cm³";
          rows.push({ label: "부피 (4/3 πr³)", value: f(vol) + " cm³" });
          rows.push({ label: "겉넓이 (4πr²)", value: f(surf) + " cm²" });
          rows.push({ label: "대원의 넓이 (πr²)", value: f(PI * v.r * v.r) + " cm²" });
          formula = "부피 = 4/3 × π × " + f(v.r) + "³ = " + f(vol) + " cm³, 겉넓이 = 4 × π × " + f(v.r) + "² = " + f(surf) + " cm²";
        } else if (shape === "cylinder") {
          const base = PI * v.r * v.r, vol = base * v.h, surf = 2 * PI * v.r * (v.r + v.h);
          bigLabel = "원기둥의 부피"; big = f(vol) + " cm³";
          rows.push({ label: "부피 (πr²h)", value: f(vol) + " cm³" });
          rows.push({ label: "겉넓이 (2πr(r+h))", value: f(surf) + " cm²" });
          rows.push({ label: "밑면 넓이 (πr²)", value: f(base) + " cm²" });
          rows.push({ label: "옆면 넓이 (2πrh)", value: f(2 * PI * v.r * v.h) + " cm²" });
          formula = "부피 = π × " + f(v.r) + "² × " + f(v.h) + " = " + f(vol) + " cm³, 겉넓이 = " + f(surf) + " cm²";
        } else {
          const base = PI * v.r * v.r, vol = base * v.h / 3, slant = Math.sqrt(v.r * v.r + v.h * v.h), surf = PI * v.r * (v.r + slant);
          bigLabel = "원뿔의 부피"; big = f(vol) + " cm³";
          rows.push({ label: "부피 (⅓πr²h)", value: f(vol) + " cm³" });
          rows.push({ label: "모선 길이 (√(r²+h²))", value: f(slant) + " cm" });
          rows.push({ label: "겉넓이 (πr(r+모선))", value: f(surf) + " cm²" });
          rows.push({ label: "밑면 넓이 (πr²)", value: f(base) + " cm²" });
          formula = "부피 = ⅓ × π × " + f(v.r) + "² × " + f(v.h) + " = " + f(vol) + " cm³, 겉넓이 = " + f(surf) + " cm²";
        }
        api.setResult({
          bigLabel: def.name + " · " + bigLabel, big: big, rows: rows,
          text: "[" + def.name + " 계산]\n" + formula,
          note: "반올림한 소수는 최대 6자리까지 표시해요.",
        });
      }
      build();
      calc();
    },
  });

  /* ───────────────────────── 16. 기초 화학·물리 계산기 ───────────────────────── */
  T.register({
    id: "science", cat: "math", icon: "science",
    name: "기초 화학·물리 계산기",
    sub: "몰농도, pH·pOH, 옴의 법칙(V=IR·P=VI), 속도·가속도",
    kw: ["화학", "물리", "몰농도", "mol", "pH", "pOH", "옴의법칙", "전압", "전류", "저항", "전력", "속도", "가속도", "계산기"],
    mount: function (root, api) {
      const seg = U.seg([{ v: "mol", t: "몰농도" }, { v: "ph", t: "pH·pOH" }, { v: "ohm", t: "옴의 법칙" }, { v: "motion", t: "속도·가속도" }], "mol", function () { sync(); calc(); });

      // 몰농도
      const mw = U.numInput(58.44, { min: 0, step: "any", id: "sc-mw" });
      const mass = U.numInput(5.844, { min: 0, step: "any", id: "sc-mass" });
      const vol = U.numInput(100, { min: 0, step: "any", id: "sc-vol" });
      const boxMol = h("div", null,
        h("div", { class: "form-grid" }, U.field("몰질량 (g/mol)", mw), U.field("질량 (g)", mass), U.field("용액 부피 (mL)", vol)));
      // pH
      const hconc = h("input", { type: "text", class: "inp mono", id: "sc-h", value: "0.001", inputmode: "decimal", autocomplete: "off", spellcheck: "false" });
      const boxPh = h("div", null,
        U.field("수소 이온 농도 [H⁺] (mol/L)", hconc, "M", "예: 0.001, 1e-7, 2.5e-4"),
        h("div", { class: "chips" }, ["1e-2", "1e-3", "1e-7", "1e-10"].map(function (v) {
          return h("button", { type: "button", class: "chip", text: v, onclick: function () { hconc.value = v; calc(); } });
        })));
      // 옴의 법칙
      const ohmSolve = U.select([{ v: "V", t: "전압 V 구하기 (V = IR)" }, { v: "I", t: "전류 I 구하기 (I = V/R)" }, { v: "R", t: "저항 R 구하기 (R = V/I)" }, { v: "P", t: "전력 P 구하기 (P = VI)" }], "V", function () { buildOhm(); calc(); }, { id: "sc-ohmsolve" });
      const ohmBox = h("div", { class: "form-grid", id: "sc-ohm-ins" });
      const ohmInputs = {};
      const boxOhm = h("div", null, U.field("구하려는 값", ohmSolve), ohmBox);
      // 속도·가속도
      const sDist = U.numInput(100, { step: "any", id: "sc-dist" });
      const tTime = U.numInput(10, { min: 0, step: "any", id: "sc-time" });
      const v0 = U.numInput(0, { step: "any", id: "sc-v0" });
      const v1 = U.numInput(20, { step: "any", id: "sc-v1" });
      const t2 = U.numInput(5, { min: 0, step: "any", id: "sc-t2" });
      const boxMotion = h("div", null,
        h("h3", { class: "sub-h", text: "평균 속도 — 이동 거리 ÷ 시간" }),
        h("div", { class: "form-grid" }, U.field("이동 거리 (m)", sDist), U.field("걸린 시간 (s)", tTime)),
        h("h3", { class: "sub-h", text: "가속도 — 속도 변화 ÷ 시간" }),
        h("div", { class: "form-grid" }, U.field("처음 속도 (m/s)", v0), U.field("나중 속도 (m/s)", v1), U.field("걸린 시간 (s)", t2)));

      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "계산 종류" }), seg.el));
      root.appendChild(boxMol); root.appendChild(boxPh); root.appendChild(boxOhm); root.appendChild(boxMotion);
      root.appendChild(h("p", { class: "mini-note", text: "단위는 SI 기준(m, s, mol/L, V, A, Ω, W)으로 계산해요." }));
      [mw, mass, vol, hconc, sDist, tTime, v0, v1, t2].forEach(function (el) { el.addEventListener("input", calc); });

      function buildOhm() {
        ohmBox.innerHTML = "";
        Object.keys(ohmInputs).forEach(function (k) { delete ohmInputs[k]; });
        const mode = ohmSolve.value;
        const defs = {
          V: [["I", "전류 I (A)", 2], ["R", "저항 R (Ω)", 10]],
          I: [["V", "전압 V (V)", 12], ["R", "저항 R (Ω)", 4]],
          R: [["V", "전압 V (V)", 12], ["I", "전류 I (A)", 2]],
          P: [["V", "전압 V (V)", 12], ["I", "전류 I (A)", 2]],
        }[mode];
        defs.forEach(function (d) {
          const inp = U.numInput(d[2], { step: "any", id: "sc-ohm-" + d[0] });
          inp.addEventListener("input", calc);
          ohmInputs[d[0]] = inp;
          ohmBox.appendChild(U.field(d[1], inp));
        });
      }
      function sync() {
        boxMol.hidden = seg.get() !== "mol";
        boxPh.hidden = seg.get() !== "ph";
        boxOhm.hidden = seg.get() !== "ohm";
        boxMotion.hidden = seg.get() !== "motion";
      }

      function calc() {
        const mode = seg.get();
        if (mode === "mol") {
          const Mw = U.parseNum(mw.value), m = U.parseNum(mass.value), vmL = U.parseNum(vol.value);
          if (!(Mw > 0) || !(m >= 0) || !(vmL > 0)) { api.setResult(null); return; }
          const n = m / Mw, V = vmL / 1000, M = n / V;
          const rows = [
            { label: "몰수 n = 질량 ÷ 몰질량", value: f4(n) + " mol (" + f4(m / Mw * 1000) + " mmol)" },
            { label: "용액 부피", value: f4(V) + " L" },
            { label: "몰농도 M = n ÷ V", value: f4(M) + " M (mol/L)" },
            { label: "질량 농도 (g/L)", value: f4(m / V) + " g/L" },
            { label: "몰농도 계산", value: f4(m / Mw) + " ÷ " + f4(V) + " = " + f4(M) + " M" },
          ];
          api.setResult({
            bigLabel: "몰농도 (Molarity)", big: f4(M) + " M",
            rows: rows, text: "[몰농도]\n질량 " + f4(m) + "g ÷ 몰질량 " + f4(Mw) + "g/mol = " + f4(n) + "mol\n부피 " + f4(vmL) + "mL = " + f4(V) + "L\n몰농도 = " + f4(M) + " M (mol/L)",
            note: "몰농도(M) = 용질의 몰수(mol) ÷ 용액의 부피(L). 예: NaCl 몰질량 58.44 g/mol.",
          });
        } else if (mode === "ph") {
          let H = Number(String(hconc.value).trim());
          if (!(H > 0) || !isFinite(H)) { api.setResult(null); return; }
          const pH = -Math.log10(H);
          const pOH = 14 - pH;
          const OH = Math.pow(10, -pOH);
          const kind = Math.abs(pH - 7) < 0.05 ? "중성" : pH < 7 ? "산성" : "염기성";
          const rows = [
            { label: "pH = −log₁₀[H⁺]", value: round2(pH) },
            { label: "pOH = 14 − pH", value: round2(pOH) },
            { label: "[OH⁻] = 10^(−pOH)", value: OH.toExponential(3) + " M" },
            { label: "용액 성질", value: kind + " (pH " + (pH < 7 ? "< 7" : pH > 7 ? "> 7" : "= 7") + ")" },
            { label: "상온(25°C) 기준", value: "pH + pOH = 14" },
          ];
          api.setResult({
            bigLabel: "pH (" + kind + ")", big: round2(pH),
            rows: rows, text: "[pH·pOH]\n[H⁺] = " + H + " M\npH = " + round2(pH) + " · pOH = " + round2(pOH) + " · [OH⁻] = " + OH.toExponential(3) + " M\n" + kind,
            note: "25°C에서 물의 이온곱 Kw = 1.0×10⁻¹⁴, pH + pOH = 14 로 계산했어요.",
          });
        } else if (mode === "ohm") {
          const sd = ohmSolve.value;
          const g = {};
          for (const k in ohmInputs) { g[k] = U.parseNum(ohmInputs[k].value); if (!isFinite(g[k])) { api.setResult(null); return; } }
          let V, I, R, P, bigLabel, big, steps;
          if (sd === "V") {
            if (!(g.R > 0) || !(g.I >= 0)) { api.setResult(null); return; }
            V = g.I * g.R; P = V * g.I;
            bigLabel = "전압 V"; big = f4(V) + " V";
            steps = "V = I × R = " + f4(g.I) + " A × " + f4(g.R) + " Ω = " + f4(V) + " V";
          } else if (sd === "I") {
            if (!(g.R > 0) || !(g.V >= 0)) { api.setResult(null); return; }
            I = g.V / g.R; P = g.V * I;
            bigLabel = "전류 I"; big = f4(I) + " A";
            steps = "I = V ÷ R = " + f4(g.V) + " V ÷ " + f4(g.R) + " Ω = " + f4(I) + " A";
          } else if (sd === "R") {
            if (!(g.I > 0) || !(g.V >= 0)) { api.setResult(null); return; }
            R = g.V / g.I; P = g.V * g.I;
            bigLabel = "저항 R"; big = f4(R) + " Ω";
            steps = "R = V ÷ I = " + f4(g.V) + " V ÷ " + f4(g.I) + " A = " + f4(R) + " Ω";
          } else {
            if (!(g.V >= 0) || !(g.I >= 0)) { api.setResult(null); return; }
            P = g.V * g.I;
            bigLabel = "전력 P"; big = f4(P) + " W";
            steps = "P = V × I = " + f4(g.V) + " V × " + f4(g.I) + " A = " + f4(P) + " W";
          }
          if (P === undefined && V !== undefined && I !== undefined) P = V * I;
          const rows = [];
          if (sd === "V") { rows.push({ label: "전압 V = I × R", value: f4(V) + " V" }); rows.push({ label: "전력 P = V × I", value: f4(P) + " W" }); }
          if (sd === "I") { rows.push({ label: "전류 I = V ÷ R", value: f4(I) + " A (" + f4(I * 1000) + " mA)" }); rows.push({ label: "전력 P = V × I", value: f4(P) + " W" }); }
          if (sd === "R") { rows.push({ label: "저항 R = V ÷ I", value: f4(R) + " Ω" }); rows.push({ label: "전력 P = V × I", value: f4(P) + " W" }); }
          if (sd === "P") {
            const RR = g.I > 0 ? g.V / g.I : NaN;
            rows.push({ label: "전력 P = V × I", value: f4(P) + " W" });
            rows.push({ label: "저항 R = V ÷ I", value: f4(RR) + " Ω" });
          }
          api.setResult({
            bigLabel: "옴의 법칙 · " + bigLabel, big: big, rows: rows,
            text: "[옴의 법칙]\n" + steps + (P !== undefined ? "\n전력 P = " + f4(P) + " W" : ""),
            note: "V = I × R, P = V × I. 직류·저항성 회로 기준이에요.",
          });
        } else {
          const s = U.parseNum(sDist.value), t = U.parseNum(tTime.value), vv0 = U.parseNum(v0.value), vv1 = U.parseNum(v1.value), tt = U.parseNum(t2.value);
          if (!(s >= 0) || !(t > 0) || !isFinite(vv0) || !isFinite(vv1) || !(tt > 0)) { api.setResult(null); return; }
          const avg = s / t;
          const acc = (vv1 - vv0) / tt;
          const avg2 = (vv0 + vv1) / 2;
          const dist2 = avg2 * tt;
          const rows = [
            { label: "평균 속도 (s ÷ t)", value: f4(avg) + " m/s (" + f4(avg * 3.6) + " km/h)" },
            { label: "가속도 ((v − v₀) ÷ t)", value: f4(acc) + " m/s²" },
            { label: "평균 속도 ((v₀ + v) ÷ 2)", value: f4(avg2) + " m/s (" + f4(avg2 * 3.6) + " km/h)" },
            { label: "이동 거리 (평균 속도 × 시간)", value: f4(dist2) + " m" },
            { label: "속도 변화", value: f4(vv1 - vv0) + " m/s" },
          ];
          api.setResult({
            bigLabel: "평균 속도", big: f4(avg) + " m/s",
            rows: rows,
            text: "[속도·가속도]\n평균 속도 = " + f4(s) + "m ÷ " + f4(t) + "s = " + f4(avg) + " m/s (" + f4(avg * 3.6) + " km/h)\n가속도 = (" + f4(vv1) + " − " + f4(vv0) + ") ÷ " + f4(tt) + " = " + f4(acc) + " m/s²",
            note: "등가속도 운동을 가정하면 이동 거리 = (v₀ + v) ÷ 2 × t 예요.",
          });
        }
      }
      function f4(v) { return fmtNum(Math.round(v * 1e4) / 1e4); }
      function round2(v) { return Math.round(v * 100) / 100; }
      buildOhm();
      sync();
      calc();
    },
  });

  /* ───────────────────────── 17. 통계·확률 계산기 ───────────────────────── */
  T.register({
    id: "stats", cat: "math", icon: "stats",
    name: "통계·확률 계산기",
    sub: "평균·중앙값·최빈값·분산·표준편차 + 순열(nPr)·조합(nCr)",
    kw: ["통계", "평균", "중앙값", "최빈값", "표준편차", "분산", "순열", "조합", "확률", "nCr", "nPr", "계산기"],
    mount: function (root, api) {
      const ta = h("textarea", { class: "inp area", id: "st-nums", rows: "3", placeholder: "숫자를 쉼표나 줄바꿈으로 구분해 입력하세요" });
      ta.value = "12, 15, 15, 18, 20, 22, 25";
      const nIn = U.numInput(10, { min: 0, max: 170, step: 1, id: "st-n" });
      const rIn = U.numInput(3, { min: 0, max: 170, step: 1, id: "st-r" });
      root.appendChild(U.field("숫자 목록 (쉼표·공백·줄바꿈 구분)", ta));
      root.appendChild(h("h3", { class: "sub-h", text: "순열 · 조합 (n개 중 r개 선택)" }));
      root.appendChild(h("div", { class: "form-grid" }, U.field("전체 n", nIn), U.field("선택 r", rIn)));
      root.appendChild(h("p", { class: "mini-note", text: "숫자는 이 기기 안에서만 계산돼요." }));
      ta.addEventListener("input", calc);
      nIn.addEventListener("input", calc);
      rIn.addEventListener("input", calc);

      function bigFact(n) { let x = 1n; for (let i = 2n; i <= BigInt(n); i++) x *= i; return x; }
      function comb(n, r) { if (r < 0 || r > n) return null; r = Math.min(r, n - r); let x = 1n; for (let i = 1n; i <= BigInt(r); i++) x = (x * (BigInt(n) - BigInt(r) + i)) / i; return x; }
      function fmtBig(x) { return x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

      function calc() {
        const nums = ta.value.split(/[\s,]+/).filter(function (s) { return s.trim() !== ""; }).map(function (s) { return Number(s); }).filter(function (x) { return isFinite(x); });
        const n = Math.floor(U.parseNum(nIn.value)), r = Math.floor(U.parseNum(rIn.value));
        const rows = [];
        let bigLabel = "평균", big = "—", text = "[통계·확률]";
        if (nums.length) {
          const sorted = nums.slice().sort(function (a, b) { return a - b; });
          const cnt = nums.length;
          const sum = nums.reduce(function (a, b) { return a + b; }, 0);
          const mean = sum / cnt;
          const median = cnt % 2 ? sorted[(cnt - 1) / 2] : (sorted[cnt / 2 - 1] + sorted[cnt / 2]) / 2;
          const freq = {};
          sorted.forEach(function (x) { freq[x] = (freq[x] || 0) + 1; });
          let maxF = 0; Object.keys(freq).forEach(function (k) { if (freq[k] > maxF) maxF = freq[k]; });
          const modes = Object.keys(freq).filter(function (k) { return freq[k] === maxF; }).map(Number);
          const modeStr = maxF <= 1 ? "없음" : modes.join(", ") + " (각 " + maxF + "회)";
          const sq = nums.reduce(function (a, x) { return a + (x - mean) * (x - mean); }, 0);
          const varPop = sq / cnt;
          const varSam = cnt > 1 ? sq / (cnt - 1) : 0;
          big = fmtNum(Math.round(mean * 1e6) / 1e6);
          rows.push({ label: "개수", value: cnt + "개" });
          rows.push({ label: "합계", value: fmtNum(sum) });
          rows.push({ label: "평균", value: fnum(mean) });
          rows.push({ label: "중앙값", value: fnum(median) });
          rows.push({ label: "최빈값", value: modeStr });
          rows.push({ label: "분산 (모집단, ÷n)", value: fnum(varPop) });
          rows.push({ label: "표준편차 (모집단, √)", value: fnum(Math.sqrt(varPop)) });
          rows.push({ label: "분산 (표본, ÷(n−1))", value: cnt > 1 ? fnum(varSam) : "—" });
          rows.push({ label: "표준편차 (표본)", value: cnt > 1 ? fnum(Math.sqrt(varSam)) : "—" });
          rows.push({ label: "최솟값 · 최댓값 · 범위", value: fmtNum(sorted[0]) + " · " + fmtNum(sorted[cnt - 1]) + " · " + fmtNum(sorted[cnt - 1] - sorted[0]) });
          text += "\n개수 " + cnt + " · 합계 " + fmtNum(sum) + " · 평균 " + fnum(mean) + " · 중앙값 " + fnum(median) + " · 최빈값 " + modeStr +
            "\n표준편차(모집단) " + fnum(Math.sqrt(varPop)) + " · 분산 " + fnum(varPop) + " · 표본 표준편차 " + (cnt > 1 ? fnum(Math.sqrt(varSam)) : "—");
        } else {
          rows.push({ label: "숫자 목록", value: "숫자를 입력하면 평균·중앙값·분산·표준편차를 계산해요" });
        }
        if (isFinite(n) && isFinite(r) && n >= 0 && r >= 0 && n <= 170 && r <= 170) {
          if (r > n) {
            rows.push({ label: "순열 · 조합", value: "r가 n보다 커서 계산할 수 없어요 (n ≥ r)" });
          } else {
            const npr = comb(n, r) !== null ? comb(n, r) * bigFact(r) : null;
            const ncr = comb(n, r);
            rows.push({ label: "팩토리얼 n!", value: fmtBig(bigFact(n)) });
            rows.push({ label: "순열 nPr = n! ÷ (n−r)!", value: fmtBig(npr) });
            rows.push({ label: "조합 nCr = n! ÷ (r!(n−r)!)", value: fmtBig(ncr) });
            text += "\n" + n + "P" + r + " = " + fmtBig(npr) + " · " + n + "C" + r + " = " + fmtBig(ncr) + " · " + n + "! = " + fmtBig(bigFact(n));
          }
        }
        if (!nums.length && !(n >= 0 && r >= 0 && r <= n)) { api.setResult(null); return; }
        api.setResult({
          bigLabel: nums.length ? "평균 (" + nums.length + "개)" : "순열·조합", big: big,
          rows: rows, text: text,
          note: "분산은 모집단(÷n)과 표본(÷(n−1))을 모두 표시했어요. 순열·조합·팩토리얼은 큰 수도 정확히 계산해요.",
        });
      }
      function fnum(v) {
        if (!isFinite(v)) return "—";
        const s = U.num(Math.round(v * 1e4) / 1e4, Math.abs(v - Math.round(v)) < 1e-9 ? 0 : 4);
        return s.indexOf(".") >= 0 ? s.replace(/\.?0+$/, "") : s;
      }
      calc();
    },
  });
})();
