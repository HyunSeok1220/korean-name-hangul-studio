/* 유용한 도구 허브 — 1단계 코어 (1~6): 대출 이자 · 급여/시급 실수령 · 퍼센트/할인 · 날짜/만 나이 · 글자수 · 단위 변환 */
(function () {
  "use strict";
  const U = window.UT, h = U.h, T = window.Tools;

  /* ───────────────────────── 01. 대출 이자 계산기 ───────────────────────── */
  T.register({
    id: "loan", cat: "finance", icon: "loan",
    name: "대출 이자 계산기",
    sub: "원리금균등·원금균등·만기일시 — 월 상환액, 총 이자, 연도별 상환표",
    kw: ["대출", "이자", "원리금균등", "원금균등", "만기일시", "상환", "할부", "신용대출", "주택담보", "계산기"],
    mount: function (root, api) {
      const pIn = U.numInput(30000000, { min: 0, step: 1000000, id: "loan-p" });
      const rIn = U.numInput(4.5, { min: 0, max: 100, step: 0.01, id: "loan-r" });
      const mIn = U.numInput(36, { min: 1, max: 600, step: 1, id: "loan-m" });
      const seg = U.seg([
        { v: "equal", t: "원리금균등" }, { v: "principal", t: "원금균등" }, { v: "bullet", t: "만기일시" },
      ], "equal", calc);
      const quick = U.chips([{ v: "12", t: "12개월" }, { v: "24", t: "24개월" }, { v: "36", t: "36개월" }, { v: "60", t: "60개월" }, { v: "120", t: "120개월" }], "36", function (v) { mIn.value = v; calc(); });
      const mNote = h("p", { class: "mini-note", id: "loan-mnote" });

      root.appendChild(h("div", { class: "form-grid" },
        U.field("대출 원금", pIn, "원"),
        U.field("연 이자율", rIn, "%"),
        U.field("기간", mIn, "개월")
      ));
      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "상환 방식" }), seg.el));
      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "빠른 기간 선택" }), quick.el));
      root.appendChild(mNote);
      [pIn, rIn, mIn].forEach(function (el) { el.addEventListener("input", function () { calc(); }); });

      function schedule(P, r, n, method) {
        const rows = [];
        let bal = P, yearPay = 0, yearPrin = 0, yearInt = 0;
        const payEq = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
        for (let m = 1; m <= n; m++) {
          const interest = bal * r;
          let principal, pay;
          if (method === "equal") {
            pay = payEq; principal = pay - interest;
            if (m === n) { principal = bal; pay = principal + interest; }
          } else if (method === "principal") {
            principal = P / n; if (m === n) principal = bal;
            pay = principal + interest;
          } else {
            principal = m === n ? bal : 0;
            pay = principal + interest;
          }
          bal = Math.max(0, bal - principal);
          yearPay += pay; yearPrin += principal; yearInt += interest;
          if (m % 12 === 0 || m === n) {
            rows.push(["년차", Math.ceil(m / 12) + "년차(" + Math.ceil(m / 12) + "년째)", U.won(yearPay), U.won(yearPrin), U.won(yearInt), U.won(bal)]);
            yearPay = 0; yearPrin = 0; yearInt = 0;
          }
        }
        return rows;
      }

      function calc() {
        const P = U.parseNum(pIn.value), rate = U.parseNum(rIn.value), n = Math.floor(U.parseNum(mIn.value));
        const method = seg.get();
        if (!(P > 0) || !(rate >= 0) || !(n >= 1)) {
          mNote.textContent = "원금·이자율·기간을 입력하면 바로 계산돼요.";
          api.setResult(null);
          return;
        }
        const r = rate / 100 / 12;
        const years = n >= 12 ? " (" + U.num(n / 12, n % 12 === 0 ? 0 : 1) + "년)" : "";
        mNote.textContent = "총 " + U.num(n) + "개월" + years + " · 연 " + U.num(rate, 2) + "% 기준";
        let bigLabel, big, rows = [], firstPay, lastPay, totalInt, totalPay;
        if (method === "equal") {
          const pay = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
          totalPay = pay * n; totalInt = totalPay - P;
          firstPay = pay; lastPay = pay;
          bigLabel = "월 상환액 (원리금균등)"; big = U.won(pay);
          rows.push({ label: "매월 상환액", value: U.won(pay) });
        } else if (method === "principal") {
          firstPay = P / n + P * r;
          lastPay = P / n + (P / n) * r;
          totalInt = P * r * (n + 1) / 2;
          totalPay = P + totalInt;
          bigLabel = "첫 달 상환액 (원금균등)"; big = U.won(firstPay);
          rows.push({ label: "첫 달 상환액", value: U.won(firstPay) });
          rows.push({ label: "마지막 달 상환액", value: U.won(lastPay) });
          rows.push({ label: "매월 원금", value: U.won(P / n) });
        } else {
          firstPay = P * r; lastPay = P + P * r;
          totalInt = P * r * n;
          totalPay = P + totalInt;
          bigLabel = "매월 이자 (만기일시)"; big = U.won(firstPay);
          rows.push({ label: "매월 이자만 납부", value: U.won(firstPay) });
          rows.push({ label: "만기 상환액 (원금+이자)", value: U.won(lastPay) });
        }
        rows.push({ label: "총 이자", value: U.won(totalInt) });
        rows.push({ label: "총 상환액", value: U.won(totalPay) });
        rows.push({ label: "총 이자 비율", value: U.pct((totalInt / P) * 100, 1) + " (원금 대비)" });
        rows.push({ label: "대출 원금", value: U.won(P) });

        const table = { head: ["기간", "상환액", "원금", "이자", "남은 원금"], rows: schedule(P, r, n, method).map(function (r2) { return r2.slice(1); }) };
        const methodName = { equal: "원리금균등", principal: "원금균등", bullet: "만기일시" }[method];
        const text = ["[대출 이자 계산 결과]", "원금 " + U.won(P) + " · 연 " + U.num(rate, 2) + "% · " + U.num(n) + "개월 · " + methodName,
          bigLabel + ": " + big, "총 이자: " + U.won(totalInt), "총 상환액: " + U.won(totalPay)].join("\n");
        api.setResult({
          bigLabel: bigLabel, big: big, rows: rows, table: table, text: text,
          note: "실제 금융기관의 상환액은 이자 계산 방식(일수 계산·중도상환·수수료)에 따라 조금 달라질 수 있어요.",
          csv: "기간,상환액,원금,이자,남은원금\n" + table.rows.map(function (row) { return row.map(function (c) { return String(c).replace(/,/g, ""); }).join(","); }).join("\n"),
        });
      }
      calc();
    },
  });

  /* ───────────────────── 02. 급여·시급 실수령 간이 계산기 ───────────────────── */
  T.register({
    id: "pay", cat: "finance", icon: "pay",
    name: "급여·시급 실수령 계산기",
    sub: "월급↔시급 전환, 주휴수당, 4대보험·소득세 간이 공제 후 실수령액",
    kw: ["급여", "월급", "시급", "실수령", "실수령액", "주휴수당", "4대보험", "소득세", "연봉", "알바", "최저임금"],
    mount: function (root, api) {
      const MIN_WAGE_2026 = 10320;
      const seg = U.seg([{ v: "monthly", t: "월급" }, { v: "hourly", t: "시급" }], "monthly", function () { syncMode(); calc(); });
      const mIn = U.numInput(3000000, { min: 0, step: 100000, id: "pay-m" });
      const hIn = U.numInput(MIN_WAGE_2026, { min: 0, step: 10, id: "pay-h" });
      const wIn = U.numInput(40, { min: 0, max: 168, step: 1, id: "pay-w" });
      const holiday = U.chips([{ v: "on", t: "주휴수당 포함" }], ["on"], function () { calc(); }, { multi: true });

      const monthlyBox = h("div", { class: "mode-box" }, U.field("월 세전 급여", mIn, "원"));
      const hourlyBox = h("div", { class: "mode-box" }, h("div", { class: "form-grid" },
        U.field("시급", hIn, "원"),
        U.field("주 근무시간", wIn, "시간")
      ), h("div", { class: "block" }, h("span", { class: "f-label", text: "주휴수당" }), holiday.el));
      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "입력 방식" }), seg.el));
      root.appendChild(monthlyBox);
      root.appendChild(hourlyBox);
      const info = h("p", { class: "mini-note", id: "pay-info" });
      root.appendChild(info);
      [mIn, hIn, wIn].forEach(function (el) { el.addEventListener("input", calc); });

      function syncMode() {
        const m = seg.get() === "monthly";
        monthlyBox.hidden = !m;
        hourlyBox.hidden = m;
      }

      function estimateIncomeTax(annual) {
        let ded;
        if (annual <= 5000000) ded = annual * 0.7;
        else if (annual <= 15000000) ded = 3500000 + (annual - 5000000) * 0.4;
        else if (annual <= 45000000) ded = 7500000 + (annual - 15000000) * 0.15;
        else if (annual <= 100000000) ded = 12000000 + (annual - 45000000) * 0.05;
        else ded = 14750000 + (annual - 100000000) * 0.02;
        const base = Math.max(0, annual - ded - 1500000); // 본인 기본공제 150만 원만 반영
        const brackets = [
          [14000000, 0.06, 0], [50000000, 0.15, 1260000], [88000000, 0.24, 5760000],
          [150000000, 0.35, 15440000], [300000000, 0.38, 19940000], [500000000, 0.4, 25940000],
          [1000000000, 0.42, 35940000], [Infinity, 0.45, 65940000],
        ];
        let computed = 0;
        for (let i = 0; i < brackets.length; i++) {
          if (base <= brackets[i][0]) { computed = base * brackets[i][1] - brackets[i][2]; break; }
        }
        computed = Math.max(0, computed);
        let credit = computed <= 1300000 ? computed * 0.55 : 715000 + (computed - 1300000) * 0.3;
        const cap = annual <= 33000000 ? 740000 : annual <= 70000000 ? 660000 : 500000;
        credit = Math.min(credit, cap);
        const decided = Math.max(0, computed - credit);
        const monthly = Math.floor(decided / 12 / 10) * 10;
        return { annualTax: decided, monthly: monthly };
      }

      function calc() {
        const mode = seg.get();
        let monthly = 0, weeklyNote = "";
        const extra = [];
        if (mode === "monthly") {
          const v = U.parseNum(mIn.value);
          if (!(v > 0)) { api.setResult(null); info.textContent = "세전 월급을 입력하면 실수령액을 계산해요."; return; }
          monthly = v;
        } else {
          const hourly = U.parseNum(hIn.value), hours = U.parseNum(wIn.value);
          if (!(hourly > 0) || !(hours > 0)) { api.setResult(null); info.textContent = "시급과 주 근무시간을 입력하면 계산해요."; return; }
          const withHoliday = holiday.get().indexOf("on") >= 0;
          const holidayHours = withHoliday && hours >= 15 ? (Math.min(hours, 40) / 40) * 8 : 0;
          const weekWork = hourly * hours;
          const weekHoliday = hourly * holidayHours;
          const weekTotal = weekWork + weekHoliday;
          monthly = weekTotal * (365 / 7 / 12);
          extra.push({ label: "주 소정근로 급여", value: U.won(weekWork) + " / 주" });
          if (withHoliday) {
            extra.push({ label: "주휴수당", value: holidayHours > 0 ? U.won(weekHoliday) + " / 주 (" + U.num(holidayHours, 1) + "시간)" : "없음 (주 15시간 미만)" });
          } else {
            extra.push({ label: "주휴수당", value: "미포함" });
          }
          extra.push({ label: "월 환산 급여 (세전)", value: U.won(monthly) });
          if (hourly < MIN_WAGE_2026) weeklyNote = " ※ 2026년 최저임금 " + U.num(MIN_WAGE_2026) + "원보다 낮아요.";
          else if (hours >= 15 && withHoliday) weeklyNote = " ※ 주휴수당 포함 월 환산(" + U.num(365 / 7 / 12, 2) + "주) 기준이에요.";
        }
        const np = monthly * 0.045;
        const hi = monthly * 0.03545;
        const lt = hi * 0.1295; // 노인장기요양보험 = 건강보험료 × 12.95%
        const ei = monthly * 0.009;
        const tax = estimateIncomeTax(monthly * 12);
        const local = Math.floor(tax.monthly * 0.1 / 10) * 10;
        const ded = np + hi + lt + ei + tax.monthly + local;
        const net = monthly - ded;

        const rows = extra.slice();
        rows.push({ label: "세전 월급", value: U.won(monthly) });
        rows.push({ label: "국민연금 (4.5%)", value: "-" + U.won(np) });
        rows.push({ label: "건강보험 (3.545%)", value: "-" + U.won(hi) });
        rows.push({ label: "장기요양 (0.4591%)", value: "-" + U.won(lt) });
        rows.push({ label: "고용보험 (0.9%)", value: "-" + U.won(ei) });
        rows.push({ label: "소득세 (간이)", value: "-" + U.won(tax.monthly) });
        rows.push({ label: "지방소득세 (10%)", value: "-" + U.won(local) });
        rows.push({ label: "공제 합계", value: "-" + U.won(ded) });
        rows.push({ label: "연 세전 (×12)", value: U.won(monthly * 12) });
        rows.push({ label: "연 실수령 환산", value: U.won(net * 12) });

        info.textContent = "2026년 최저임금 " + U.num(MIN_WAGE_2026) + "원(월 209시간 2,156,880원) 기준." + weeklyNote;
        const text = ["[급여 실수령 간이 계산]", (mode === "hourly" ? "시급 " + U.num(U.parseNum(hIn.value)) + "원 · 주 " + U.num(U.parseNum(wIn.value)) + "시간" : "월급 " + U.won(monthly)),
          "세전 월급: " + U.won(monthly),
          "국민연금 " + U.won(np) + " · 건강 " + U.won(hi) + " · 장기요양 " + U.won(lt) + " · 고용 " + U.won(ei),
          "소득세 " + U.won(tax.monthly) + " · 지방소득세 " + U.won(local),
          "공제 합계: " + U.won(ded),
          "실수령액: " + U.won(net)].join("\n");
        api.setResult({
          bigLabel: "월 실수령액 (간이)", big: U.won(net),
          rows: rows, text: text,
          note: "4대보험료는 근로자 부담분 기준이며, 소득세는 근로소득공제·본인 기본공제만 반영한 간이 추정이에요. 부양가족·비과세·상여·회사 규정에 따라 실제 금액과 달라질 수 있어요.",
        });
      }
      syncMode();
      calc();
    },
  });

  /* ───────────────────────── 03. 퍼센트·할인율 계산기 ───────────────────────── */
  T.register({
    id: "percent", cat: "finance", icon: "percent",
    name: "퍼센트·할인율 계산기",
    sub: "할인가·할인율, 증감률, 원가 대비 마진율을 한 화면에서",
    kw: ["퍼센트", "할인", "할인율", "할인가", "증감률", "마진", "마진율", "비율", "세일", "계산기"],
    mount: function (root, api) {
      const seg = U.seg([
        { v: "discount", t: "할인가" }, { v: "rate", t: "할인율" }, { v: "change", t: "증감률" }, { v: "margin", t: "마진율" },
      ], "discount", function () { sync(); calc(); });

      // 각 모드 입력
      const a1 = U.numInput(50000, { id: "pc-a1", step: 100 }); // 정가
      const b1 = U.numInput(20, { id: "pc-b1", step: 0.1 }); // 할인율
      const a2 = U.numInput(50000, { id: "pc-a2", step: 100 }); // 정가
      const b2 = U.numInput(40000, { id: "pc-b2", step: 100 }); // 판매가
      const a3 = U.numInput(100000, { id: "pc-a3", step: 100 }); // 이전
      const b3 = U.numInput(125000, { id: "pc-b3", step: 100 }); // 이후
      const a4 = U.numInput(6000, { id: "pc-a4", step: 100 }); // 원가
      const b4 = U.numInput(10000, { id: "pc-b4", step: 100 }); // 판매가

      const boxes = {
        discount: h("div", { class: "form-grid" }, U.field("정가", a1, "원"), U.field("할인율", b1, "%")),
        rate: h("div", { class: "form-grid" }, U.field("정가", a2, "원"), U.field("할인가(판매가)", b2, "원")),
        change: h("div", { class: "form-grid" }, U.field("이전 값", a3), U.field("이후 값", b3)),
        margin: h("div", { class: "form-grid" }, U.field("원가", a4, "원"), U.field("판매가", b4, "원")),
      };
      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "계산 종류" }), seg.el));
      Object.keys(boxes).forEach(function (k) { root.appendChild(boxes[k]); });
      root.appendChild(h("p", { class: "mini-note", text: "값을 바꾸면 결과가 바로 갱신돼요." }));
      [a1, b1, a2, b2, a3, b3, a4, b4].forEach(function (el) { el.addEventListener("input", calc); });

      function sync() {
        const m = seg.get();
        Object.keys(boxes).forEach(function (k) { boxes[k].hidden = k !== m; });
      }

      function calc() {
        const m = seg.get();
        let bigLabel, big, rows = [], text;
        if (m === "discount") {
          const p = U.parseNum(a1.value), d = U.parseNum(b1.value);
          if (!(p > 0) || !(d >= 0)) { api.setResult(null); return; }
          const amount = p * d / 100, sale = p - amount;
          bigLabel = "할인가"; big = U.won(sale);
          rows = [{ label: "할인 금액", value: U.won(amount) }, { label: "정가", value: U.won(p) }, { label: "할인율", value: U.pct(d, 2) }];
          text = "[할인가 계산]\n정가 " + U.won(p) + " · 할인율 " + U.pct(d, 2) + "\n할인 금액 " + U.won(amount) + "\n할인가 " + U.won(sale);
        } else if (m === "rate") {
          const p = U.parseNum(a2.value), s = U.parseNum(b2.value);
          if (!(p > 0) || !(s >= 0)) { api.setResult(null); return; }
          const amount = p - s, rate = (amount / p) * 100;
          bigLabel = "할인율"; big = U.pct(rate, 1);
          rows = [{ label: "할인 금액", value: U.won(amount) }, { label: "정가", value: U.won(p) }, { label: "판매가", value: U.won(s) }];
          text = "[할인율 계산]\n정가 " + U.won(p) + " → 판매가 " + U.won(s) + "\n할인 금액 " + U.won(amount) + "\n할인율 " + U.pct(rate, 2);
        } else if (m === "change") {
          const a = U.parseNum(a3.value), b = U.parseNum(b3.value);
          if (!isFinite(a) || !isFinite(b) || a === 0) { api.setResult(null); return; }
          const diff = b - a, rate = (diff / Math.abs(a)) * 100;
          bigLabel = "증감률"; big = (rate > 0 ? "+" : "") + U.pct(rate, 1);
          rows = [{ label: "증감", value: rate === 0 ? "변화 없음" : rate > 0 ? "증가" : "감소" }, { label: "증감액", value: (diff > 0 ? "+" : "") + U.num(diff, 2) }, { label: "이전 값", value: U.num(a, 2) }, { label: "이후 값", value: U.num(b, 2) }];
          text = "[증감률 계산]\n" + U.num(a, 2) + " → " + U.num(b, 2) + "\n증감액 " + (diff > 0 ? "+" : "") + U.num(diff, 2) + "\n증감률 " + (rate > 0 ? "+" : "") + U.pct(rate, 2);
        } else {
          const cost = U.parseNum(a4.value), price = U.parseNum(b4.value);
          if (!(cost > 0) || !(price >= 0)) { api.setResult(null); return; }
          const profit = price - cost, margin = price > 0 ? (profit / price) * 100 : 0, markup = (profit / cost) * 100;
          bigLabel = "마진율 (판매가 기준)"; big = U.pct(margin, 1);
          rows = [{ label: "마진액", value: U.won(profit) }, { label: "원가 대비 마크업", value: U.pct(markup, 1) }, { label: "원가", value: U.won(cost) }, { label: "판매가", value: U.won(price) }];
          text = "[마진율 계산]\n원가 " + U.won(cost) + " · 판매가 " + U.won(price) + "\n마진액 " + U.won(profit) + "\n마진율 " + U.pct(margin, 2) + " (판매가 기준)\n원가 대비 마크업 " + U.pct(markup, 2);
        }
        api.setResult({ bigLabel: bigLabel, big: big, rows: rows, text: text, note: "마진율은 판매가 기준(판매가 − 원가) ÷ 판매가로 계산했어요." });
      }
      sync();
      calc();
    },
  });

  /* ───────────────────────── 04. 날짜·만 나이 계산기 ───────────────────────── */
  T.register({
    id: "date", cat: "finance", icon: "date",
    name: "날짜·만 나이 계산기",
    sub: "두 날짜 차이, D-Day, 생년월일 기준 만 나이·연 나이·다음 생일",
    kw: ["날짜", "디데이", "D-Day", "만나이", "나이", "연나이", "생일", "며칠", "기념일", "계산기"],
    mount: function (root, api) {
      const today = U.todayStr();
      const seg = U.seg([{ v: "diff", t: "날짜 차이" }, { v: "dday", t: "D-Day" }, { v: "age", t: "만 나이" }], "diff", function () { sync(); calc(); });
      const d1 = h("input", { type: "date", class: "inp", value: today, id: "dt-1" });
      const d2 = h("input", { type: "date", class: "inp", value: today, id: "dt-2" });
      const dday = h("input", { type: "date", class: "inp", value: today, id: "dt-dday" });
      const base = h("input", { type: "date", class: "inp", value: today, id: "dt-base" });
      const base2 = h("input", { type: "date", class: "inp", value: today, id: "dt-base2" });
      const birth = h("input", { type: "date", class: "inp", value: "1990-01-01", id: "dt-birth" });

      const boxes = {
        diff: h("div", { class: "form-grid" }, U.field("시작일", d1), U.field("종료일", d2)),
        dday: h("div", { class: "form-grid" }, U.field("목표일", dday), U.field("기준일 (오늘)", base)),
        age: h("div", { class: "form-grid" }, U.field("생년월일", birth), U.field("기준일 (오늘)", base2)),
      };
      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "계산 종류" }), seg.el));
      Object.keys(boxes).forEach(function (k) { root.appendChild(boxes[k]); });
      root.appendChild(h("p", { class: "mini-note", text: "날짜는 이 기기의 오늘 날짜를 기준으로 기본 설정돼요." }));
      [d1, d2, dday, base, birth, base2].forEach(function (el) { el.addEventListener("input", calc); el.addEventListener("change", calc); });

      function sync() {
        const m = seg.get();
        Object.keys(boxes).forEach(function (k) { boxes[k].hidden = k !== m; });
      }
      function diffDays(a, b) { return Math.round((b.utc - a.utc) / U.DAY); }
      function calendarDiff(a, b) {
        // a ≤ b 가정
        let y = b.y - a.y, m = b.m - a.m, d = b.d - a.d;
        if (d < 0) { m--; const prev = new Date(Date.UTC(b.y, b.m - 1, 0)); d += prev.getUTCDate(); }
        if (m < 0) { y--; m += 12; }
        return { y: y, m: m, d: d };
      }

      function calc() {
        const m = seg.get();
        let bigLabel, big, rows = [], text;
        if (m === "diff") {
          const a = U.parseDate(d1.value), b = U.parseDate(d2.value);
          if (!a || !b) { api.setResult(null); return; }
          const lo = a.utc <= b.utc ? a : b, hi = a.utc <= b.utc ? b : a;
          const days = diffDays(lo, hi);
          const cal = calendarDiff({ y: lo.y, m: lo.m, d: lo.d }, hi);
          let weekdays = 0;
          for (let i = 0; i < days; i++) {
            const dow = new Date(lo.utc + i * U.DAY).getUTCDay();
            if (dow !== 0 && dow !== 6) weekdays++;
          }
          bigLabel = "두 날짜 차이"; big = U.num(days) + "일";
          rows = [
            { label: "주로 환산", value: U.num(Math.floor(days / 7)) + "주 " + (days % 7) + "일" },
            { label: "연·월·일", value: cal.y + "년 " + cal.m + "개월 " + cal.d + "일" },
            { label: "평일(월~금) 수", value: U.num(weekdays) + "일" },
            { label: "시작일", value: lo.y + ". " + lo.m + ". " + lo.d + ". (" + U.DOW[lo.dow] + ")" },
            { label: "종료일", value: hi.y + ". " + hi.m + ". " + hi.d + ". (" + U.DOW[hi.dow] + ")" },
          ];
          text = "[날짜 차이]\n" + lo.y + "-" + String(lo.m).padStart(2, "0") + "-" + String(lo.d).padStart(2, "0") + " ~ " + hi.y + "-" + String(hi.m).padStart(2, "0") + "-" + String(hi.d).padStart(2, "0") + "\n총 " + U.num(days) + "일 (" + cal.y + "년 " + cal.m + "개월 " + cal.d + "일)";
        } else if (m === "dday") {
          const t = U.parseDate(dday.value), b = U.parseDate(base.value);
          if (!t || !b) { api.setResult(null); return; }
          const diff = diffDays(b, t);
          bigLabel = "D-Day"; big = diff === 0 ? "D-DAY" : diff > 0 ? "D-" + U.num(diff) : "D+" + U.num(-diff);
          rows = [
            { label: diff > 0 ? "남은 날" : diff < 0 ? "지난 날" : "바로 오늘", value: U.num(Math.abs(diff)) + "일" },
            { label: "목표일", value: t.y + ". " + t.m + ". " + t.d + ". (" + U.DOW[t.dow] + "요일)" },
            { label: "기준일", value: b.y + ". " + b.m + ". " + b.d + ". (" + U.DOW[b.dow] + "요일)" },
            { label: "주로 환산", value: U.num(Math.floor(Math.abs(diff) / 7)) + "주 " + (Math.abs(diff) % 7) + "일" },
          ];
          text = "[D-Day]\n목표일 " + t.y + "-" + String(t.m).padStart(2, "0") + "-" + String(t.d).padStart(2, "0") + " (" + U.DOW[t.dow] + ")\n" + big + " · " + U.num(Math.abs(diff)) + "일";
        } else {
          const bd = U.parseDate(birth.value), b = U.parseDate(base2.value);
          if (!bd || !b) { api.setResult(null); return; }
          if (bd.utc > b.utc) { api.setResult(null); return; }
          let man = b.y - bd.y;
          const hadBirthday = b.m > bd.m || (b.m === bd.m && b.d >= bd.d);
          if (!hadBirthday) man--;
          const yeon = b.y - bd.y;
          const totalDays = diffDays(bd, b);
          let next = { y: b.y, m: bd.m, d: bd.d };
          // 2월 29일생: 평년엔 3월 1일? 단순히 3/1로 보정
          let nextUtc = Date.UTC(next.y, next.m - 1, next.d);
          if (hadBirthday) nextUtc = Date.UTC(b.y + 1, bd.m - 1, bd.d);
          let nextDays = Math.round((nextUtc - b.utc) / U.DAY);
          // 2/29 → 다음 생일이 존재하지 않는 해에는 3/1로 맞춤
          if (bd.m === 2 && bd.d === 29) {
            const ny = new Date(nextUtc).getUTCFullYear();
            const isLeap = (ny % 4 === 0 && ny % 100 !== 0) || ny % 400 === 0;
            if (!isLeap) nextDays += 1;
          }
          bigLabel = "만 나이"; big = U.num(man) + "세";
          rows = [
            { label: "연 나이", value: U.num(yeon) + "세" },
            { label: "다음 생일까지", value: nextDays === 0 ? "바로 오늘!" : "D-" + U.num(nextDays) },
            { label: "태어난 요일", value: U.DOW[bd.dow] + "요일" },
            { label: "살아온 날", value: U.num(totalDays + 1) + "일" },
            { label: "기준일", value: b.y + ". " + b.m + ". " + b.d + "." },
          ];
          text = "[만 나이]\n생년월일 " + bd.y + "-" + String(bd.m).padStart(2, "0") + "-" + String(bd.d).padStart(2, "0") + "\n만 나이 " + man + "세 · 연 나이 " + yeon + "세\n다음 생일까지 D-" + nextDays;
        }
        api.setResult({ bigLabel: bigLabel, big: big, rows: rows, text: text, note: "만 나이는 생일을 기준으로 정확히 하루씩 계산하며, 대한민국 법적 만 나이 기준과 같아요." });
      }
      sync();
      calc();
    },
  });

  /* ───────────────────────── 05. 글자수·단어수·바이트 ───────────────────────── */
  T.register({
    id: "textcount", cat: "doc", icon: "textcount",
    name: "글자수·단어수·바이트 계산기",
    sub: "공백 포함/제외 글자수, 단어·문장·줄 수, UTF-8 바이트, 원고지 매수",
    kw: ["글자수", "단어수", "바이트", "원고지", "문자", "세기", "문장", "줄수", "UTF-8", "자소서"],
    mount: function (root, api) {
      const ta = h("textarea", { class: "inp area", id: "tc-text", rows: "6", placeholder: "여기에 글을 입력하거나 붙여넣으면 바로 세어 드려요.", "aria-label": "글자수를 셀 텍스트" });
      ta.value = "스마트폰 한 손으로 바로 쓰는 무료 도구 허브입니다.";
      root.appendChild(U.field("텍스트", ta));
      root.appendChild(h("p", { class: "mini-note", text: "입력한 글은 이 기기 밖으로 나가지 않아요." }));
      ta.addEventListener("input", calc);

      function calc() {
        const text = ta.value;
        const chars = Array.from(text).length;
        const noSpace = Array.from(text.replace(/\s/g, "")).length;
        const words = text.trim() === "" ? 0 : text.trim().split(/\s+/).length;
        const lines = text === "" ? 0 : text.split(/\r?\n/).length;
        const sentences = text.trim() === "" ? 0 : text.split(/[.!?。！？\n]+/).map(function (s) { return s.trim(); }).filter(Boolean).length;
        const bytes = new TextEncoder().encode(text).length;
        const sheets = chars === 0 ? 0 : Math.ceil(chars / 200);
        let hangul = 0, alpha = 0, digit = 0, space = 0, other = 0;
        Array.from(text).forEach(function (c) {
          if (/\s/.test(c)) space++;
          else if (/[가-힣]/.test(c)) hangul++;
          else if (/[a-zA-Z]/.test(c)) alpha++;
          else if (/[0-9]/.test(c)) digit++;
          else other++;
        });
        const rows = [
          { label: "공백 포함 글자수", value: U.num(chars) + "자" },
          { label: "공백 제외 글자수", value: U.num(noSpace) + "자" },
          { label: "단어 수", value: U.num(words) + "개" },
          { label: "문장 수", value: U.num(sentences) + "개" },
          { label: "줄 수", value: U.num(lines) + "줄" },
          { label: "UTF-8 바이트", value: U.num(bytes) + " bytes" },
          { label: "원고지 매수 (200자)", value: U.num(sheets, 1) + "매" },
          { label: "한글 · 영문 · 숫자 · 공백 · 기타", value: U.num(hangul) + " · " + U.num(alpha) + " · " + U.num(digit) + " · " + U.num(space) + " · " + U.num(other) },
        ];
        const textOut = ["[글자수 세기]", "공백 포함 " + U.num(chars) + "자 · 공백 제외 " + U.num(noSpace) + "자",
          "단어 " + U.num(words) + "개 · 문장 " + U.num(sentences) + "개 · " + U.num(lines) + "줄",
          "UTF-8 " + U.num(bytes) + "바이트 · 원고지 " + U.num(sheets, 1) + "매"].join("\n");
        api.setResult({ bigLabel: "공백 포함 글자수", big: U.num(chars) + "자", rows: rows, text: textOut, note: "원고지 매수는 200자 원고지 기준(공백 포함)이에요. 한글 1자 = UTF-8 3바이트, 영문·숫자·공백 1바이트로 계산해요." });
      }
      calc();
    },
  });

  /* ───────────────────────── 06. 단위·온도 변환기 ───────────────────────── */
  T.register({
    id: "unit", cat: "doc", icon: "unit",
    name: "단위·온도 변환기",
    sub: "길이(m·cm·inch·ft), 무게(g·kg·lb·oz), 넓이(㎡·평), 온도(°C·°F·K)",
    kw: ["단위", "변환", "온도", "섭씨", "화씨", "평", "제곱미터", "inch", "cm", "kg", "lb", "길이", "무게", "넓이"],
    mount: function (root, api) {
      const CATS = {
        length: { name: "길이", units: [["m", "미터(m)", 1], ["cm", "센티미터(cm)", 0.01], ["mm", "밀리미터(mm)", 0.001], ["km", "킬로미터(km)", 1000], ["in", "인치(inch)", 0.0254], ["ft", "피트(ft)", 0.3048], ["yd", "야드(yd)", 0.9144], ["mi", "마일(mile)", 1609.344]], defFrom: "cm", defTo: "in" },
        weight: { name: "무게", units: [["kg", "킬로그램(kg)", 1], ["g", "그램(g)", 0.001], ["mg", "밀리그램(mg)", 0.000001], ["t", "톤(t)", 1000], ["lb", "파운드(lb)", 0.45359237], ["oz", "온스(oz)", 0.028349523125], ["geun", "근(600g)", 0.6]], defFrom: "kg", defTo: "lb" },
        area: { name: "넓이", units: [["m2", "제곱미터(㎡)", 1], ["pyeong", "평", 3.305785123966942], ["km2", "제곱킬로미터(㎢)", 1000000], ["ha", "헥타르(ha)", 10000], ["ft2", "제곱피트(ft²)", 0.09290304], ["acre", "에이커(acre)", 4046.8564224]], defFrom: "m2", defTo: "pyeong" },
        temp: { name: "온도", units: [["c", "섭씨(°C)", 1], ["f", "화씨(°F)", 1], ["k", "켈빈(K)", 1]], defFrom: "c", defTo: "f" },
      };
      const seg = U.seg(Object.keys(CATS).map(function (k) { return { v: k, t: CATS[k].name }; }), "length", function () { rebuild(); calc(); });
      const valIn = U.numInput(180, { step: "any", id: "un-v" });
      const fromSel = h("select", { class: "inp sel", id: "un-from" });
      const toSel = h("select", { class: "inp sel", id: "un-to" });
      const swapBtn = h("button", { type: "button", class: "btn ghost small", id: "un-swap", html: U.icon("refresh", 18) + " <span>단위 바꾸기</span>" });
      const box = h("div", { class: "conv-grid" },
        U.field("값", valIn),
        U.field("변환 전", fromSel),
        U.field("변환 후", toSel)
      );
      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "종류" }), seg.el));
      root.appendChild(box);
      root.appendChild(h("div", { class: "block" }, swapBtn));
      const noteEl = h("p", { class: "mini-note", text: "값을 바꾸면 오른쪽 결과와 전체 단위 표가 바로 바뀌어요." });
      root.appendChild(noteEl);
      valIn.addEventListener("input", calc);
      fromSel.addEventListener("change", calc);
      toSel.addEventListener("change", calc);
      swapBtn.addEventListener("click", function () {
        const a = fromSel.value; fromSel.value = toSel.value; toSel.value = a; calc();
      });

      function rebuild() {
        const cat = CATS[seg.get()];
        fromSel.innerHTML = ""; toSel.innerHTML = "";
        cat.units.forEach(function (u) {
          fromSel.appendChild(h("option", { value: u[0], text: u[1] }));
          toSel.appendChild(h("option", { value: u[0], text: u[1] }));
        });
        fromSel.value = cat.defFrom; toSel.value = cat.defTo;
        valIn.value = seg.get() === "temp" ? "25" : seg.get() === "length" ? "180" : seg.get() === "weight" ? "70" : "84";
      }
      function toBase(catKey, u, v) {
        if (catKey === "temp") return u === "c" ? v : u === "f" ? (v - 32) * 5 / 9 : v - 273.15;
        const def = CATS[catKey].units.filter(function (x) { return x[0] === u; })[0];
        return v * (def ? def[2] : 1);
      }
      function fromBase(catKey, u, base) {
        if (catKey === "temp") return u === "c" ? base : u === "f" ? base * 9 / 5 + 32 : base + 273.15;
        const def = CATS[catKey].units.filter(function (x) { return x[0] === u; })[0];
        return base / (def ? def[2] : 1);
      }
      function unitLabel(catKey, u) { const d = CATS[catKey].units.filter(function (x) { return x[0] === u; })[0]; return d ? d[1] : u; }
      function fmt(v) {
        const a = Math.abs(v);
        if (a !== 0 && (a < 0.0001 || a >= 1e12)) return v.toExponential(4);
        return U.num(U.round(v, 6), 6).replace(/(\.\d*?[1-9])0+$/, "$1").replace(/\.0+$/, "");
      }
      function calc() {
        const catKey = seg.get(), cat = CATS[catKey];
        const v = U.parseNum(valIn.value);
        if (!isFinite(v)) { api.setResult(null); return; }
        const base = toBase(catKey, fromSel.value, v);
        const out = fromBase(catKey, toSel.value, base);
        const rows = cat.units.map(function (u) {
          return { label: u[1], value: fmt(fromBase(catKey, u[0], base)) + (u[0] === "c" ? " °C" : u[0] === "f" ? " °F" : u[0] === "k" ? " K" : "") };
        });
        const text = ["[단위 변환]", fmt(v) + " " + unitLabel(catKey, fromSel.value) + " = " + fmt(out) + " " + unitLabel(catKey, toSel.value)].concat(rows.map(function (r) { return r.label + ": " + r.value; })).join("\n");
        api.setResult({
          bigLabel: fmt(v) + " " + unitLabel(catKey, fromSel.value) + " →",
          big: fmt(out) + " " + unitLabel(catKey, toSel.value),
          rows: [{ label: "변환 결과", value: fmt(out) + " " + unitLabel(catKey, toSel.value) }].concat(rows),
          text: text,
          note: "1평 = 3.305785㎡, 1근 = 600g, 1인치 = 2.54cm 기준이에요. 온도는 섭씨·화씨·켈빈을 서로 변환해요.",
        });
      }
      rebuild();
      calc();
    },
  });
})();
