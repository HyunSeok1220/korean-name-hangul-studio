/* 유용한 도구 허브 — 2단계 레트로 미니게임 팩 (18~21):
 * 틱택토 · 스네이크 · 미로 찾기 · 벽돌깨기 — 스마트폰 한 손 조작(방향 패드 48px+ · 스와이프 · 키보드) */
(function () {
  "use strict";
  const U = window.UT, h = U.h, T = window.Tools;
  const INK = "#2B3D4E", ACCENT = "#5B9FD2", PAPER = "#F5FAFE", CARD = "#F5FAFE", LINE = "#DFEAF3", LINE2 = "#E3EEF6", MUTED = "#7C8B99";
  const SNAKE_BODY = "#6FAF8A", BRICK_COLORS = ["#5B9FD2", "#6FAF8A", "#E0AE52", "#D99472", "#9A8BC9"];

  function setupCanvas(canvas, w, hgt) {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(hgt * dpr);
    canvas.style.width = "100%";
    canvas.style.maxWidth = w + "px";
    canvas.style.aspectRatio = w + " / " + hgt;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }
  function dpad(onDir) {
    const mk = function (dir, label, pos) {
      const b = h("button", { type: "button", class: "dpad-btn " + pos, "data-dir": dir, "aria-label": label, text: label });
      const fire = function (e) { e.preventDefault(); onDir(dir); };
      b.addEventListener("pointerdown", fire);
      b.addEventListener("click", function (e) { if (e.detail === 0) onDir(dir); });
      return b;
    };
    return h("div", { class: "dpad" },
      mk("up", "▲", "up"), mk("left", "◀", "left"), mk("down", "▼", "down"), mk("right", "▶", "right"));
  }
  function addSwipe(el, onDir) {
    let sx = 0, sy = 0, active = false;
    el.addEventListener("pointerdown", function (e) { active = true; sx = e.clientX; sy = e.clientY; });
    el.addEventListener("pointerup", function (e) {
      if (!active) return; active = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
      if (Math.abs(dx) > Math.abs(dy)) onDir(dx > 0 ? "right" : "left");
      else onDir(dy > 0 ? "down" : "up");
    });
    el.addEventListener("pointercancel", function () { active = false; });
  }
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  /* ───────────────────────── 18. 틱택토 ───────────────────────── */
  T.register({
    id: "tictactoe", cat: "game", icon: "tictactoe",
    name: "틱택토",
    sub: "사람 vs AI(미니맥스) 또는 2인 플레이 — 전적은 기기에 저장",
    kw: ["틱택토", "게임", "오목", "전략", "AI", "미니맥스", "보드게임", "삼목"],
    mount: function (root, api) {
      const KEY = "usefultools.v1.ttt";
      const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
      let scores = U.storage.get(KEY, { ai: { X: 0, O: 0, D: 0 }, pvp: { X: 0, O: 0, D: 0 } });
      if (!scores.ai || !scores.pvp) scores = { ai: { X: 0, O: 0, D: 0 }, pvp: { X: 0, O: 0, D: 0 } };
      const modeSeg = U.seg([{ v: "ai", t: "사람 vs AI" }, { v: "pvp", t: "2인 플레이" }], "ai", function () { newGame(); });
      const status = h("p", { class: "game-status", id: "ttt-status", "aria-live": "polite", text: "X 차례 — 칸을 눌러 주세요." });
      const boardEl = h("div", { class: "ttt-board", id: "ttt-board", role: "grid", "aria-label": "틱택토 판" });
      const scoreEl = h("p", { class: "mini-note", id: "ttt-score" });
      const resetBtn = h("button", { type: "button", class: "btn primary", id: "ttt-new", html: U.icon("refresh", 18) + " <span>새 게임</span>" });
      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "모드" }), modeSeg.el));
      root.appendChild(status);
      root.appendChild(boardEl);
      root.appendChild(scoreEl);
      root.appendChild(h("div", { class: "block" }, resetBtn));

      let board = new Array(9).fill(null), turn = "X", over = false, winLine = null, winPlayer = null, busy = false, gen = 0;
      const cells = [];
      for (let i = 0; i < 9; i++) {
        (function (i) {
          const c = h("button", { type: "button", class: "ttt-cell", "data-i": i, "aria-label": "칸 " + (i + 1) });
          c.addEventListener("click", function () { play(i, true); });
          cells.push(c); boardEl.appendChild(c);
        })(i);
      }
      function paint() {
        for (let i = 0; i < 9; i++) {
          cells[i].textContent = board[i] || "";
          cells[i].className = "ttt-cell" + (board[i] ? " p" + board[i] : "") + (winLine && winLine.indexOf(i) >= 0 ? " win" : "");
          cells[i].disabled = over || !!board[i] || (modeSeg.get() === "ai" && turn === "O");
        }
      }
      function check(b) {
        for (let i = 0; i < LINES.length; i++) {
          const L = LINES[i];
          if (b[L[0]] && b[L[0]] === b[L[1]] && b[L[1]] === b[L[2]]) return { p: b[L[0]], line: L };
        }
        return b.every(function (x) { return x; }) ? { p: "D", line: null } : null;
      }
      function minimax(b, player, depth) {
        const w = check(b);
        if (w) return { score: w.p === "O" ? 10 - depth : w.p === "X" ? depth - 10 : 0, idx: -1 };
        // O는 최대화, X는 최소화
        let bestScore = player === "O" ? -Infinity : Infinity, bestIdx = -1;
        for (let i = 0; i < 9; i++) {
          if (b[i]) continue;
          b[i] = player;
          const s = minimax(b, player === "O" ? "X" : "O", depth + 1).score;
          b[i] = null;
          if (player === "O" ? s > bestScore : s < bestScore) { bestScore = s; bestIdx = i; }
        }
        return { score: bestScore, idx: bestIdx };
      }
      function aiMove() {
        if (over) return;
        busy = true;
        const myGen = gen;
        status.textContent = "AI가 생각 중…";
        setTimeout(function () {
          if (myGen !== gen) return; // 그 사이 새 게임/모드 변경 → 이전 AI 응수 취소
          busy = false;
          if (over) return;
          const best = minimax(board.slice(), "O", 0);
          if (best.idx >= 0) place(best.idx, "O");
          if (!over) { turn = "X"; status.textContent = "X 차례 — 칸을 눌러 주세요."; paint(); }
        }, 160);
      }
      function place(i, p) {
        board[i] = p;
        const res = check(board);
        if (res) {
          over = true; winPlayer = res.p; winLine = res.line;
          const mode = modeSeg.get();
          if (mode === "ai") {
            if (res.p === "X") scores.ai.X++; else if (res.p === "O") scores.ai.O++; else scores.ai.D++;
          } else {
            if (res.p === "X") scores.pvp.X++; else if (res.p === "O") scores.pvp.O++; else scores.pvp.D++;
          }
          U.storage.set(KEY, scores);
          status.textContent = res.p === "D" ? "무승부예요." : res.p + " 승리!" + (mode === "ai" ? (res.p === "X" ? " AI를 이겼어요." : " AI가 이겼어요.") : "");
          emit();
        } else {
          turn = p === "X" ? "O" : "X";
          status.textContent = modeSeg.get() === "ai" && turn === "O" ? "AI 차례" : turn + " 차례 — 칸을 눌러 주세요.";
        }
        paint();
        updateScore();
      }
      function play(i, human) {
        if (over || board[i] || busy) return;
        const mode = modeSeg.get();
        if (mode === "ai") {
          if (turn !== "X") return;
          place(i, "X");
          if (!over) aiMove();
        } else {
          place(i, turn);
        }
      }
      function updateScore() {
        const s = scores[modeSeg.get()];
        scoreEl.textContent = "전적 — X " + s.X + "승 · " + (modeSeg.get() === "ai" ? "AI(O) " : "O ") + s.O + "승 · 무 " + s.D + "무";
      }
      function emit() {
        const s = scores[modeSeg.get()];
        const modeName = modeSeg.get() === "ai" ? "사람 vs AI" : "2인 플레이";
        const big = winPlayer === "D" ? "무승부" : winPlayer + " 승리";
        const rows = [
          { label: "결과", value: big },
          { label: "모드", value: modeName },
          { label: "전적 (X · O · 무)", value: s.X + " · " + s.O + " · " + s.D },
        ];
        api.setResult({
          bigLabel: "틱택토 최근 결과", big: big, rows: rows,
          text: "[틱택토] " + big + " (" + modeName + ")\n전적 X " + s.X + "승 · O " + s.O + "승 · 무 " + s.D + "무",
          note: "AI는 미니맥스(완전 탐색)로 두기 때문에 최선수를 두면 비기거나 이길 수 있어요.",
        });
      }
      function newGame() {
        gen++;
        board = new Array(9).fill(null); turn = "X"; over = false; winLine = null; winPlayer = null; busy = false;
        status.textContent = "X 차례 — 칸을 눌러 주세요.";
        paint(); updateScore();
      }
      resetBtn.addEventListener("click", newGame);
      newGame();
      return { destroy: function () {} };
    },
  });

  /* ───────────────────────── 19. 스네이크 ───────────────────────── */
  T.register({
    id: "snake", cat: "game", icon: "snake",
    name: "스네이크",
    sub: "방향 패드·스와이프로 사과를 먹고 최고 기록에 도전 — 최고 점수 저장",
    kw: ["스네이크", "게임", "뱀", "아케이드", "레트로", "최고점수", "미니게임"],
    mount: function (root, api) {
      const KEY = "usefultools.v1.snake.high";
      const N = 18, SIZE = 360, CELL = SIZE / N;
      const canvas = h("canvas", { class: "game-canvas", id: "snake-canvas", "aria-label": "스네이크 게임 화면" });
      const ctx = setupCanvas(canvas, SIZE, SIZE);
      const status = h("p", { class: "game-status", id: "snake-status", "aria-live": "polite", text: "시작을 누르고 방향 키로 움직여요." });
      const speedSeg = U.seg([{ v: "180", t: "느림" }, { v: "130", t: "보통" }, { v: "90", t: "빠름" }], "130", function () { newGame(false); });
      const startBtn = h("button", { type: "button", class: "btn primary", id: "snake-start", text: "시작" });
      const pad = dpad(function (d) { setDir(d); });
      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "속도" }), speedSeg.el));
      root.appendChild(status);
      root.appendChild(canvas);
      root.appendChild(h("div", { class: "block" }, startBtn));
      root.appendChild(h("div", { class: "game-controls" }, pad, h("p", { class: "mini-note", text: "방향 패드·스와이프·키보드(←↑↓→ 또는 WASD)로 조작해요." })));

      let snake, dir, queued, food, score, high, state, timer, destroyed = false;
      high = Number(U.storage.get(KEY, 0)) || 0;

      function newGame(render) {
        snake = [{ x: 9, y: 9 }, { x: 8, y: 9 }, { x: 7, y: 9 }];
        dir = { x: 1, y: 0 }; queued = { x: 1, y: 0 };
        score = 0; state = "idle";
        placeFood();
        clearTimeout(timer);
        startBtn.textContent = "시작";
        status.textContent = "시작을 누르고 방향 키로 움직여요. 최고 점수 " + high + "점";
        if (render !== false) draw();
      }
      function placeFood() {
        let ok = false;
        while (!ok) {
          food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) };
          ok = !snake.some(function (s) { return s.x === food.x && s.y === food.y; });
        }
      }
      function setDir(d) {
        const v = DIRS[d]; if (!v) return;
        if (state === "idle") start();
        if (state !== "running") return;
        if (v[0] === -dir.x && v[1] === -dir.y) return; // 반대 방향 금지
        if (v[0] === dir.x && v[1] === dir.y) return;
        queued = { x: v[0], y: v[1] };
      }
      function draw() {
        ctx.fillStyle = CARD; ctx.fillRect(0, 0, SIZE, SIZE);
        // 은은한 점 격자
        ctx.fillStyle = LINE2;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) ctx.fillRect(x * CELL + CELL / 2 - 0.6, y * CELL + CELL / 2 - 0.6, 1.2, 1.2);
        // 음식
        ctx.fillStyle = ACCENT;
        ctx.beginPath(); ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL * 0.3, 0, Math.PI * 2); ctx.fill();
        // 몸통
        snake.forEach(function (s, i) {
          const pad = i === 0 ? 1.5 : 2.5;
          ctx.fillStyle = i === 0 ? INK : SNAKE_BODY;
          roundRect(ctx, s.x * CELL + pad, s.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, 5);
          ctx.fill();
        });
        // 눈
        const hd = snake[0];
        ctx.fillStyle = CARD;
        const cx = hd.x * CELL + CELL / 2 + dir.x * 3, cy = hd.y * CELL + CELL / 2 + dir.y * 3;
        const px = dir.x !== 0 ? 0 : 3.5, py = dir.y !== 0 ? 0 : 3.5;
        ctx.beginPath(); ctx.arc(cx - px, cy - py, 1.7, 0, Math.PI * 2); ctx.arc(cx + px, cy + py, 1.7, 0, Math.PI * 2); ctx.fill();
        if (state === "idle" || state === "over" || state === "paused") {
          ctx.fillStyle = "rgba(245,250,254,.86)"; ctx.fillRect(0, SIZE / 2 - 44, SIZE, 88);
          ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.font = "700 30px Pretendard, sans-serif";
          ctx.fillText(state === "over" ? "게임 오버" : state === "paused" ? "일시정지" : "스네이크", SIZE / 2, SIZE / 2 - 4);
          ctx.fillStyle = MUTED; ctx.font = "500 15px Pretendard, sans-serif";
          ctx.fillText(state === "over" ? "점수 " + score + " · 최고 " + high : state === "paused" ? "계속을 누르면 이어서 움직여요" : "시작을 누르세요 · 점수 " + score, SIZE / 2, SIZE / 2 + 22);
        }
      }
      function roundRect(c, x, y, w, hgt, r) {
        c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + hgt, r); c.arcTo(x + w, y + hgt, x, y + hgt, r); c.arcTo(x, y + hgt, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
      }
      function step() {
        if (state !== "running" || destroyed) return;
        dir = queued;
        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        if (head.x < 0 || head.y < 0 || head.x >= N || head.y >= N || snake.some(function (s) { return s.x === head.x && s.y === head.y; })) {
          endGame(); return;
        }
        snake.unshift(head);
        if (head.x === food.x && head.y === food.y) {
          score += 10;
          if (score > high) { high = score; U.storage.set(KEY, high); }
          placeFood();
        } else snake.pop();
        draw();
        status.textContent = "점수 " + score + " · 최고 " + high + " · 길이 " + snake.length;
        timer = setTimeout(step, Number(speedSeg.get()));
      }
      function start() {
        if (state === "running") { state = "paused"; startBtn.textContent = "계속"; status.textContent = "일시정지 — 계속을 누르면 이어서 움직여요."; draw(); return; }
        if (state === "paused") { state = "running"; startBtn.textContent = "일시정지"; draw(); timer = setTimeout(step, Number(speedSeg.get())); return; }
        if (state === "over") newGame();
        state = "running"; startBtn.textContent = "일시정지";
        status.textContent = "점수 " + score + " · 최고 " + high;
        timer = setTimeout(step, Number(speedSeg.get()));
      }
      function endGame() {
        state = "over"; clearTimeout(timer); startBtn.textContent = "다시 시작";
        draw();
        status.textContent = "게임 오버! 점수 " + score + "점 · 최고 " + high + "점";
        api.setResult({
          bigLabel: "스네이크 점수", big: score + "점",
          rows: [
            { label: "이번 점수", value: score + "점 (사과 " + score / 10 + "개)" },
            { label: "최고 점수", value: high + "점" },
            { label: "길이", value: snake.length + "칸" },
            { label: "속도", value: speedSeg.get() === "180" ? "느림" : speedSeg.get() === "90" ? "빠름" : "보통" },
          ],
          text: "[스네이크]\n점수 " + score + "점 · 최고 " + high + "점 · 길이 " + snake.length + "칸",
          note: "최고 점수는 이 기기에 저장돼요. 방향 패드·스와이프·키보드로 조작할 수 있어요.",
        });
      }
      startBtn.addEventListener("click", start);
      addSwipe(canvas, function (d) { setDir(d); });
      const onKey = function (e) {
        const map = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right" };
        if (map[e.key]) { if (state === "running") e.preventDefault(); setDir(map[e.key]); }
        else if (e.key === " " && e.target === document.body) { e.preventDefault(); start(); }
      };
      document.addEventListener("keydown", onKey);
      newGame();
      return {
        destroy: function () { destroyed = true; clearTimeout(timer); document.removeEventListener("keydown", onKey); },
      };
    },
  });

  /* ───────────────────────── 20. 미로 찾기 ───────────────────────── */
  T.register({
    id: "maze", cat: "game", icon: "maze",
    name: "미로 찾기",
    sub: "랜덤 미로 자동 생성 — 한 손 터치로 출발점에서 도착점까지",
    kw: ["미로", "게임", "퍼즐", "랜덤", "미로찾기", "두뇌", "최단기록", "미니게임"],
    mount: function (root, api) {
      const KEY = "usefultools.v1.maze.best";
      const SIZE = 360, PAD = 12;
      const canvas = h("canvas", { class: "game-canvas", id: "maze-canvas", "aria-label": "미로 게임 화면" });
      const ctx = setupCanvas(canvas, SIZE, SIZE);
      const sizeSeg = U.seg([{ v: "9", t: "쉬움 9×9" }, { v: "13", t: "보통 13×13" }, { v: "17", t: "어려움 17×17" }], "9", function () { newMaze(); });
      const status = h("p", { class: "game-status", id: "maze-status", "aria-live": "polite", text: "방향 패드로 출발점에서 도착점까지 이동해요." });
      const newBtn = h("button", { type: "button", class: "btn primary", id: "maze-new", html: U.icon("refresh", 18) + " <span>새 미로</span>" });
      const pad = dpad(move);
      root.appendChild(h("div", { class: "block" }, h("span", { class: "f-label", text: "난이도" }), sizeSeg.el));
      root.appendChild(status);
      root.appendChild(canvas);
      root.appendChild(h("div", { class: "block" }, newBtn));
      root.appendChild(h("div", { class: "game-controls" }, pad, h("p", { class: "mini-note", text: "방향 패드·스와이프·키보드로 조작해요. 도착하면 걸린 시간이 기록돼요." })));

      let n, cells, px, py, moves, startedAt, elapsed, done, tick, destroyed = false;
      let best = U.storage.get(KEY, {});
      if (!best || typeof best !== "object") best = {};

      function newMaze() {
        n = Number(sizeSeg.get());
        cells = [];
        for (let i = 0; i < n * n; i++) cells.push({ n: true, e: true, s: true, w: true, v: false });
        // 재귀적 되돌리기(DFS)로 완벽 미로 생성
        const stack = [0]; cells[0].v = true;
        const idx = function (x, y) { return y * n + x; };
        while (stack.length) {
          const cur = stack[stack.length - 1];
          const cx = cur % n, cy = Math.floor(cur / n);
          const nb = [];
          if (cy > 0 && !cells[idx(cx, cy - 1)].v) nb.push(["n", cx, cy - 1]);
          if (cx < n - 1 && !cells[idx(cx + 1, cy)].v) nb.push(["e", cx + 1, cy]);
          if (cy < n - 1 && !cells[idx(cx, cy + 1)].v) nb.push(["s", cx, cy + 1]);
          if (cx > 0 && !cells[idx(cx - 1, cy)].v) nb.push(["w", cx - 1, cy]);
          if (!nb.length) { stack.pop(); continue; }
          const pick = nb[Math.floor(Math.random() * nb.length)];
          const ni = idx(pick[1], pick[2]);
          if (pick[0] === "n") { cells[cur].n = false; cells[ni].s = false; }
          if (pick[0] === "e") { cells[cur].e = false; cells[ni].w = false; }
          if (pick[0] === "s") { cells[cur].s = false; cells[ni].n = false; }
          if (pick[0] === "w") { cells[cur].w = false; cells[ni].e = false; }
          cells[ni].v = true; stack.push(ni);
        }
        px = 0; py = 0; moves = 0; startedAt = 0; elapsed = 0; done = false;
        clearInterval(tick); tick = null;
        status.textContent = "방향 패드로 출발점에서 도착점까지 이동해요. 최고 기록 " + (best[n] !== undefined ? fmtTime(best[n]) : "—");
        draw();
        api.setResult(null);
      }
      function fmtTime(sec) { const s = Math.floor(sec); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); }
      function draw() {
        const cs = (SIZE - PAD * 2) / n;
        ctx.fillStyle = CARD; ctx.fillRect(0, 0, SIZE, SIZE);
        // 도착점
        ctx.fillStyle = ACCENT;
        ctx.fillRect(PAD + (n - 1) * cs + cs * 0.22, PAD + (n - 1) * cs + cs * 0.22, cs * 0.56, cs * 0.56);
        // 벽
        ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.4, cs * 0.1); ctx.lineCap = "round";
        ctx.beginPath();
        for (let y = 0; y < n; y++) {
          for (let x = 0; x < n; x++) {
            const c = cells[y * n + x];
            const x0 = PAD + x * cs, y0 = PAD + y * cs;
            if (c.n) { ctx.moveTo(x0, y0); ctx.lineTo(x0 + cs, y0); }
            if (c.w) { ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + cs); }
            if (c.s && y === n - 1) { ctx.moveTo(x0, y0 + cs); ctx.lineTo(x0 + cs, y0 + cs); }
            if (c.e && x === n - 1) { ctx.moveTo(x0 + cs, y0); ctx.lineTo(x0 + cs, y0 + cs); }
          }
        }
        ctx.stroke();
        // 플레이어
        ctx.fillStyle = INK;
        ctx.beginPath();
        ctx.arc(PAD + px * cs + cs / 2, PAD + py * cs + cs / 2, cs * 0.3, 0, Math.PI * 2);
        ctx.fill();
        if (done) {
          ctx.fillStyle = "rgba(245,250,254,.88)"; ctx.fillRect(0, SIZE / 2 - 40, SIZE, 80);
          ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.font = "700 28px Pretendard, sans-serif";
          ctx.fillText("도착!", SIZE / 2, SIZE / 2 + 8);
        }
      }
      function move(d) {
        if (done || destroyed) return;
        if (d === "up" && !cells[py * n + px].n) py--;
        else if (d === "down" && !cells[py * n + px].s) py++;
        else if (d === "left" && !cells[py * n + px].w) px--;
        else if (d === "right" && !cells[py * n + px].e) px++;
        else return;
        if (!startedAt) {
          startedAt = Date.now();
          tick = setInterval(function () { elapsed = (Date.now() - startedAt) / 1000; if (!done) status.textContent = "시간 " + fmtTime(elapsed) + " · " + moves + "걸음"; }, 250);
        }
        moves++;
        if (px === n - 1 && py === n - 1) { finish(); return; }
        status.textContent = "시간 " + fmtTime(elapsed) + " · " + moves + "걸음";
        draw();
      }
      function finish() {
        done = true; clearInterval(tick);
        elapsed = startedAt ? (Date.now() - startedAt) / 1000 : 0;
        const prev = best[n];
        const isBest = prev === undefined || elapsed < prev;
        if (isBest) { best[n] = Math.round(elapsed * 10) / 10; U.storage.set(KEY, best); }
        const sizeName = n === 9 ? "쉬움 9×9" : n === 13 ? "보통 13×13" : "어려움 17×17";
        status.textContent = "도착! 시간 " + fmtTime(elapsed) + " · " + moves + "걸음" + (isBest ? " · 신기록!" : "");
        draw();
        api.setResult({
          bigLabel: "미로 완주 (" + sizeName + ")", big: fmtTime(elapsed),
          rows: [
            { label: "걸린 시간", value: fmtTime(elapsed) + " (" + elapsed.toFixed(1) + "초)" },
            { label: "걸음 수", value: moves + "걸음" },
            { label: "난이도", value: sizeName },
            { label: "이 난이도 최고 기록", value: fmtTime(best[n]) + (isBest ? " · 신기록!" : "") },
          ],
          text: "[미로 찾기]\n" + sizeName + " 완주 · 시간 " + fmtTime(elapsed) + " · " + moves + "걸음" + (isBest ? " · 신기록!" : ""),
          note: "미로는 들어갈 때마다 새로 만들어져요. 최고 기록은 이 기기에 저장돼요.",
        });
      }
      newBtn.addEventListener("click", newMaze);
      addSwipe(canvas, move);
      const onKey = function (e) {
        const map = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right" };
        if (map[e.key]) { e.preventDefault(); move(map[e.key]); }
      };
      document.addEventListener("keydown", onKey);
      newMaze();
      return { destroy: function () { destroyed = true; clearInterval(tick); document.removeEventListener("keydown", onKey); } };
    },
  });

  /* ───────────────────────── 21. 벽돌깨기 ───────────────────────── */
  T.register({
    id: "bricks", cat: "game", icon: "bricks",
    name: "벽돌깨기",
    sub: "터치 드래그·좌우 버튼으로 패들을 움직여 벽돌을 모두 깨 보세요",
    kw: ["벽돌깨기", "게임", "아케이드", "레트로", "공튀기기", "블록", "최고점수", "미니게임"],
    mount: function (root, api) {
      const KEY = "usefultools.v1.bricks.high";
      const W = 360, H = 480;
      const canvas = h("canvas", { class: "game-canvas", id: "bricks-canvas", "aria-label": "벽돌깨기 게임 화면" });
      const ctx = setupCanvas(canvas, W, H);
      const status = h("p", { class: "game-status", id: "bricks-status", "aria-live": "polite", text: "시작을 누르고 패들을 좌우로 움직여요." });
      const startBtn = h("button", { type: "button", class: "btn primary", id: "bricks-start", text: "시작" });
      const leftBtn = h("button", { type: "button", class: "pad-wide-btn", id: "bricks-left", "aria-label": "왼쪽으로", text: "◀" });
      const rightBtn = h("button", { type: "button", class: "pad-wide-btn", id: "bricks-right", "aria-label": "오른쪽으로", text: "▶" });
      root.appendChild(status);
      root.appendChild(canvas);
      root.appendChild(h("div", { class: "block" }, startBtn));
      root.appendChild(h("div", { class: "bricks-controls" }, leftBtn, rightBtn, h("p", { class: "mini-note", text: "화면을 좌우로 드래그하거나 ◀ ▶ 버튼·키보드(←→)로 패들을 움직여요." })));

      const ROWS = 5, COLS = 7, PADX = 16, GAP = 4, TOP = 54;
      const BW = (W - PADX * 2 - GAP * (COLS - 1)) / COLS, BH = 16;
      let paddle, ball, bricks, score, lives, level, high, state, raf, lastT, moveL, moveR, destroyed = false;
      high = Number(U.storage.get(KEY, 0)) || 0;

      function buildBricks() {
        bricks = [];
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            bricks.push({ x: PADX + c * (BW + GAP), y: TOP + r * (BH + GAP), w: BW, h: BH, alive: true, row: r });
          }
        }
      }
      function resetBall() {
        paddle = { x: W / 2 - 36, y: H - 28, w: 72, h: 10, speed: 6 };
        ball = { x: W / 2, y: paddle.y - 8, r: 6, vx: (Math.random() < 0.5 ? -1 : 1) * 3 * (1 + (level - 1) * 0.12), vy: -3.6 * (1 + (level - 1) * 0.12), stuck: true };
      }
      function newGame() {
        score = 0; lives = 3; level = 1; moveL = false; moveR = false;
        buildBricks(); resetBall(); state = "idle";
        startBtn.textContent = "시작";
        status.textContent = "시작을 누르고 패들을 좌우로 움직여요. 최고 점수 " + high + "점";
        draw();
      }
      function draw() {
        ctx.fillStyle = CARD; ctx.fillRect(0, 0, W, H);
        // 벽돌 — 잉크·차분한 톤 위주, 한 줄만 테라코타
        bricks.forEach(function (b) {
          if (!b.alive) return;
          ctx.fillStyle = b.row === 0 ? ACCENT : BRICK_COLORS[(b.row + 1) % BRICK_COLORS.length];
          ctx.fillRect(b.x, b.y, b.w, b.h);
        });
        // 패들
        ctx.fillStyle = INK;
        rrect(paddle.x, paddle.y, paddle.w, paddle.h, 5); ctx.fill();
        // 공
        ctx.fillStyle = ACCENT;
        ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill();
        // 하단 정보
        ctx.fillStyle = MUTED; ctx.font = "500 13px Pretendard, sans-serif"; ctx.textAlign = "left";
        ctx.fillText("점수 " + score, PADX, 24);
        ctx.textAlign = "center"; ctx.fillText("레벨 " + level, W / 2, 24);
        ctx.textAlign = "right"; ctx.fillText("♥ " + lives, W - PADX, 24);
        if (state !== "running") {
          ctx.fillStyle = "rgba(245,250,254,.88)"; ctx.fillRect(0, H / 2 - 46, W, 92);
          ctx.fillStyle = INK; ctx.textAlign = "center"; ctx.font = "700 30px Pretendard, sans-serif";
          ctx.fillText(state === "over" ? "게임 오버" : state === "paused" ? "일시정지" : "벽돌깨기", W / 2, H / 2 - 4);
          ctx.fillStyle = MUTED; ctx.font = "500 15px Pretendard, sans-serif";
          ctx.fillText(state === "over" ? "점수 " + score + " · 최고 " + high : state === "paused" ? "계속을 누르면 이어서 움직여요" : "시작을 누르세요 · 공을 패들로 받아내세요", W / 2, H / 2 + 24);
        }
      }
      function rrect(x, y, w, hgt, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hgt, r); ctx.arcTo(x + w, y + hgt, x, y + hgt, r); ctx.arcTo(x, y + hgt, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

      function start() {
        if (state === "running") { state = "paused"; startBtn.textContent = "계속"; status.textContent = "일시정지 — 계속을 누르면 이어서 움직여요."; draw(); return; }
        if (state === "paused") { state = "running"; startBtn.textContent = "일시정지"; lastT = 0; raf = requestAnimationFrame(loop); return; }
        if (state === "over") newGame();
        state = "running"; ball.stuck = false; ball.vx = ball.vx || 3; ball.vy = ball.vy || -3.6;
        startBtn.textContent = "일시정지";
        lastT = 0; raf = requestAnimationFrame(loop);
      }
      function loop(t) {
        if (destroyed || state !== "running") return;
        if (!lastT) lastT = t;
        const dt = Math.min(2.5, (t - lastT) / 16.667); lastT = t;
        update(dt);
        draw();
        if (state === "running") raf = requestAnimationFrame(loop);
      }
      function update(dt) {
        if (moveL) paddle.x -= paddle.speed * dt;
        if (moveR) paddle.x += paddle.speed * dt;
        paddle.x = U.clamp(paddle.x, 0, W - paddle.w);
        if (ball.stuck) { ball.x = paddle.x + paddle.w / 2; ball.y = paddle.y - ball.r - 1; return; }
        ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        if (ball.x < ball.r) { ball.x = ball.r; ball.vx = Math.abs(ball.vx); }
        if (ball.x > W - ball.r) { ball.x = W - ball.r; ball.vx = -Math.abs(ball.vx); }
        if (ball.y < ball.r) { ball.y = ball.r; ball.vy = Math.abs(ball.vy); }
        // 패들 충돌
        if (ball.vy > 0 && ball.y + ball.r >= paddle.y && ball.y - ball.r <= paddle.y + paddle.h && ball.x >= paddle.x - ball.r && ball.x <= paddle.x + paddle.w + ball.r) {
          const rel = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
          const speed = Math.min(7.5, Math.hypot(ball.vx, ball.vy) + 0.06);
          const ang = rel * (Math.PI / 3);
          ball.vx = speed * Math.sin(ang); ball.vy = -Math.abs(speed * Math.cos(ang));
          ball.y = paddle.y - ball.r - 0.5;
        }
        // 벽돌 충돌
        for (let i = 0; i < bricks.length; i++) {
          const b = bricks[i];
          if (!b.alive) continue;
          if (ball.x + ball.r > b.x && ball.x - ball.r < b.x + b.w && ball.y + ball.r > b.y && ball.y - ball.r < b.y + b.h) {
            b.alive = false; score += 10;
            if (score > high) { high = score; U.storage.set(KEY, high); }
            // 어느 면에 부딪혔는지 판정
            const overlapX = Math.min(ball.x + ball.r - b.x, b.x + b.w - (ball.x - ball.r));
            const overlapY = Math.min(ball.y + ball.r - b.y, b.y + b.h - (ball.y - ball.r));
            if (overlapX < overlapY) ball.vx = -ball.vx; else ball.vy = -ball.vy;
            break;
          }
        }
        status.textContent = "점수 " + score + " · 레벨 " + level + " · 남은 공 " + lives + " · 최고 " + high;
        if (bricks.every(function (b) { return !b.alive; })) {
          level++; score += 50; buildBricks(); resetBall(); ball.stuck = false; ball.vx = (Math.random() < 0.5 ? -1 : 1) * 3.2 * (1 + (level - 1) * 0.15); ball.vy = -3.8 * (1 + (level - 1) * 0.15);
          status.textContent = "레벨 " + level + " 시작! 점수 " + score;
        }
        if (ball.y - ball.r > H) {
          lives--;
          if (lives <= 0) { endGame(); return; }
          resetBall(); ball.stuck = false;
        }
      }
      function endGame() {
        state = "over"; cancelAnimationFrame(raf); startBtn.textContent = "다시 시작";
        draw();
        status.textContent = "게임 오버! 점수 " + score + "점 · 최고 " + high + "점";
        api.setResult({
          bigLabel: "벽돌깨기 점수", big: score + "점",
          rows: [
            { label: "이번 점수", value: score + "점" },
            { label: "최고 점수", value: high + "점" },
            { label: "도달 레벨", value: "레벨 " + level },
            { label: "깬 벽돌", value: Math.floor(score / 10) + "개 (보너스 제외)" },
          ],
          text: "[벽돌깨기]\n점수 " + score + "점 · 레벨 " + level + " · 최고 " + high + "점",
          note: "최고 점수는 이 기기에 저장돼요. 화면 드래그·◀ ▶ 버튼·키보드로 패들을 움직여요.",
        });
      }
      // 포인터 드래그로 패들 이동
      canvas.addEventListener("pointerdown", function (e) { e.preventDefault(); movePaddle(e); });
      canvas.addEventListener("pointermove", function (e) { if (e.buttons || e.pointerType === "touch") { e.preventDefault(); movePaddle(e); } });
      canvas.addEventListener("touchmove", function (e) { e.preventDefault(); }, { passive: false });
      function movePaddle(e) {
        const r = canvas.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * W;
        paddle.x = U.clamp(x - paddle.w / 2, 0, W - paddle.w);
        if (state === "idle" || state === "over") draw();
      }
      function hold(btn, set) {
        btn.addEventListener("pointerdown", function (e) { e.preventDefault(); set(true); });
        btn.addEventListener("pointerup", function () { set(false); });
        btn.addEventListener("pointerleave", function () { set(false); });
        btn.addEventListener("pointercancel", function () { set(false); });
      }
      hold(leftBtn, function (v) { moveL = v; });
      hold(rightBtn, function (v) { moveR = v; });
      startBtn.addEventListener("click", start);
      const onKey = function (e) {
        if (e.key === "ArrowLeft") { moveL = true; e.preventDefault(); }
        else if (e.key === "ArrowRight") { moveR = true; e.preventDefault(); }
        else if ((e.key === " " || e.key === "ArrowUp") && (state !== "running")) { e.preventDefault(); start(); }
      };
      const offKey = function (e) { if (e.key === "ArrowLeft") moveL = false; if (e.key === "ArrowRight") moveR = false; };
      document.addEventListener("keydown", onKey);
      document.addEventListener("keyup", offKey);
      newGame();
      return { destroy: function () { destroyed = true; cancelAnimationFrame(raf); document.removeEventListener("keydown", onKey); document.removeEventListener("keyup", offKey); } };
    },
  });
})();
