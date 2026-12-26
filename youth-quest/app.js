/* 용돈 퀘스트 — 퀘스트·XP 레벨업 + 용돈 기입장 + 목표 저축 게이지
 * 외부 라이브러리·CDN·광고 없음. 데이터는 이 브라우저(localStorage)에만 저장. */
(function () {
  'use strict';

  var STORE_KEY = 'youth-quest-v1';
  var APP_URL = 'https://hyunseok1220.github.io/korean-name-hangul-studio/youth-quest/';

  var AVATARS = ['🦸', '🦖', '🤖', '🚀', '🐯', '🦊', '🐼', '👾'];
  var QUEST_ICONS = ['📚', '🧹', '🏃', '📖', '🦷', '💧', '✏️', '🎹', '🧺', '🐶', '🍎', '😴', '🧠', '🎨', '⚽', '🧩'];
  var QUEST_XPS = [10, 20, 30, 50];
  var LEVEL_TITLES = ['새싹 탐험가', '주니어 기사', '용돈 수집가', '미션 헌터', '골드 챔피언', '전설의 용사'];
  var INCOME_CATS = [['용돈', '💰'], ['심부름', '🧺'], ['상', '🎁'], ['생일', '🎂'], ['기타', '🪙']];
  var EXPENSE_CATS = [['간식', '🍪'], ['장난감', '🧸'], ['문구', '✏️'], ['선물', '🎀'], ['저축', '🏦'], ['기타', '🪙']];
  var CAT_ICON = { '용돈': '💰', '심부름': '🧺', '상': '🎁', '생일': '🎂', '간식': '🍪', '장난감': '🧸', '문구': '✏️', '선물': '🎀', '저축': '🏦', '기타': '🪙' };
  var GOAL_EMOJIS = ['⚽', '👟', '🧱', '🎮', '🚲', '📚', '🎸', '🎧', '🛹', '🎨', '🎁', '🐶'];
  var WEEK_GOAL = 15;
  var RING_C = 2 * Math.PI * 44;

  var DEFAULT_QUESTS = [
    { id: 'q-homework', icon: '📚', title: '숙제 끝내기', xp: 30, builtin: true, repeat: 'daily' },
    { id: 'q-room', icon: '🧹', title: '방 정리하기', xp: 20, builtin: true, repeat: 'daily' },
    { id: 'q-exercise', icon: '🏃', title: '운동 30분 하기', xp: 30, builtin: true, repeat: 'daily' },
    { id: 'q-read', icon: '📖', title: '책 10쪽 읽기', xp: 25, builtin: true, repeat: 'daily' },
    { id: 'q-teeth', icon: '🦷', title: '양치 3번 하기', xp: 15, builtin: true, repeat: 'daily' },
    { id: 'q-water', icon: '💧', title: '물 2잔 마시기', xp: 10, builtin: true, repeat: 'daily' }
  ];

  /* ── 유틸 ─────────────────────────────────────── */
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseYmd(s) { var p = String(s).split('-').map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1); }
  function todayStr() { return ymd(new Date()); }
  function addDays(s, n) { var d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); }
  function diffDays(a, b) { return Math.round((parseYmd(b) - parseYmd(a)) / 86400000); }
  function fmtNum(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); }
  function won(n) { return fmtNum(n) + '원'; }
  function digits(s) { return String(s || '').replace(/[^\d]/g, ''); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  var DAY_KR = ['일', '월', '화', '수', '목', '금', '토'];
  function fmtKR(s) { var d = parseYmd(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DAY_KR[d.getDay()] + ')'; }
  function monthKey(s) { return s ? s.slice(0, 7) : todayStr().slice(0, 7); }

  function weekKeyOf(dateStr) {
    var d = parseYmd(dateStr);
    var day = (d.getDay() + 6) % 7; // 월=0
    d.setDate(d.getDate() - day);
    return ymd(d);
  }
  function weekDates(wk) { var a = []; for (var i = 0; i < 7; i++) a.push(addDays(wk, i)); return a; }

  /* ── 레벨 ─────────────────────────────────────── */
  function needForLevel(l) { return 100 + (l - 1) * 40; }
  function levelInfo(xp) {
    var l = 1, rem = Math.max(0, xp || 0);
    while (rem >= needForLevel(l) && l < 99) { rem -= needForLevel(l); l++; }
    var need = needForLevel(l);
    return {
      level: l, cur: rem, need: need,
      title: l <= LEVEL_TITLES.length ? LEVEL_TITLES[l - 1] : '전설의 용사',
      pct: Math.min(100, (rem / need) * 100)
    };
  }
  function levelTitle(l) { return l <= LEVEL_TITLES.length ? LEVEL_TITLES[l - 1] : '전설의 용사'; }

  /* ── 상태 ─────────────────────────────────────── */
  function freshState() {
    return {
      v: 1,
      profile: { name: '용사', avatar: '🦸' },
      xp: 0,
      quests: DEFAULT_QUESTS.map(function (q) { return Object.assign({}, q, { doneOn: null, createdAt: 0 }); }),
      doneLog: {},
      streak: { count: 0, last: null },
      weekly: { week: weekKeyOf(todayStr()), claimed: false },
      ledger: [],
      goals: [],
      filter: 'all',
      ui: { tab: 'quests' }
    };
  }
  function normalize(s) {
    var f = freshState();
    if (!s || typeof s !== 'object') return f;
    var out = f;
    if (s.profile && typeof s.profile === 'object') {
      out.profile.name = String(s.profile.name || '용사').slice(0, 12) || '용사';
      out.profile.avatar = AVATARS.indexOf(s.profile.avatar) >= 0 ? s.profile.avatar : '🦸';
    }
    out.xp = Math.max(0, Number(s.xp) || 0);
    if (Array.isArray(s.quests) && s.quests.length) {
      out.quests = s.quests.filter(function (q) { return q && q.id && q.title; }).map(function (q) {
        return {
          id: String(q.id), icon: String(q.icon || '⭐'), title: String(q.title).slice(0, 30),
          xp: Math.max(5, Math.min(200, Number(q.xp) || 10)),
          builtin: !!q.builtin, repeat: q.repeat === 'once' ? 'once' : 'daily',
          doneOn: q.doneOn ? String(q.doneOn) : null, createdAt: Number(q.createdAt) || 0
        };
      });
    }
    out.doneLog = {};
    if (s.doneLog && typeof s.doneLog === 'object') {
      Object.keys(s.doneLog).forEach(function (k) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(s.doneLog[k])) {
          out.doneLog[k] = s.doneLog[k].map(String);
        }
      });
    }
    if (s.streak && typeof s.streak === 'object') {
      out.streak.count = Math.max(0, Number(s.streak.count) || 0);
      out.streak.last = s.streak.last ? String(s.streak.last) : null;
    }
    if (s.weekly && typeof s.weekly === 'object' && s.weekly.week) {
      out.weekly.week = String(s.weekly.week);
      out.weekly.claimed = !!s.weekly.claimed;
    }
    if (Array.isArray(s.ledger)) {
      out.ledger = s.ledger.filter(function (e) { return e && e.id && Number(e.amount) > 0; }).map(function (e) {
        return {
          id: String(e.id), type: e.type === 'in' ? 'in' : 'out', amount: Math.max(1, Math.round(Number(e.amount) || 0)),
          category: String(e.category || '기타'), memo: String(e.memo || '').slice(0, 40),
          date: /^\d{4}-\d{2}-\d{2}$/.test(e.date || '') ? e.date : todayStr(), createdAt: Number(e.createdAt) || 0
        };
      });
    }
    if (Array.isArray(s.goals)) {
      out.goals = s.goals.filter(function (g) { return g && g.id && g.title && Number(g.target) > 0; }).map(function (g) {
        return {
          id: String(g.id), emoji: String(g.emoji || '🎁'), title: String(g.title).slice(0, 24),
          target: Math.max(1, Math.round(Number(g.target) || 0)), saved: Math.max(0, Math.round(Number(g.saved) || 0)),
          due: /^\d{4}-\d{2}-\d{2}$/.test(g.due || '') ? g.due : null, createdAt: Number(g.createdAt) || 0
        };
      });
    }
    if (['all', 'month', 'in', 'out'].indexOf(s.filter) >= 0) out.filter = s.filter;
    if (s.ui && ['quests', 'ledger', 'goals'].indexOf(s.ui.tab) >= 0) out.ui.tab = s.ui.tab;
    return out;
  }
  function loadState() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { raw = null; }
    return normalize(raw);
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* 저장 불가 브라우저 */ }
  }

  var state = loadState();
  var pendingLevel = null;
  var currentDay = todayStr();

  /* ── 계산 ─────────────────────────────────────── */
  function isDone(q, today) { return q.repeat === 'daily' ? q.doneOn === today : !!q.doneOn; }
  function dailyQuests() { return state.quests.filter(function (q) { return q.repeat === 'daily'; }); }
  function doneTodayCount(today) { return dailyQuests().filter(function (q) { return q.doneOn === today; }).length; }
  function balance() {
    return state.ledger.reduce(function (s, e) { return s + (e.type === 'in' ? e.amount : -e.amount); }, 0);
  }
  function monthSums(today) {
    var mk = monthKey(today), inSum = 0, outSum = 0, saveSum = 0;
    state.ledger.forEach(function (e) {
      if (e.date.slice(0, 7) !== mk) return;
      if (e.type === 'in') inSum += e.amount; else { outSum += e.amount; if (e.category === '저축') saveSum += e.amount; }
    });
    return { in: inSum, out: outSum, save: saveSum };
  }
  function todayXp(today) {
    var ids = state.doneLog[today] || [];
    var map = {};
    state.quests.forEach(function (q) { map[q.id] = q.xp; });
    return ids.reduce(function (s, id) { return s + (map[id] || 0); }, 0);
  }
  function liveStreak(today) {
    var s = state.streak;
    if (!s.last) return 0;
    if (s.last === today || s.last === addDays(today, -1)) return s.count;
    return 0;
  }
  function weeklyCount(today) {
    var wk = weekKeyOf(today), total = 0;
    weekDates(wk).forEach(function (d) { total += (state.doneLog[d] || []).length; });
    return total;
  }
  function ensureWeek(today) {
    var wk = weekKeyOf(today);
    if (state.weekly.week !== wk) { state.weekly = { week: wk, claimed: false }; return true; }
    return false;
  }
  function addLog(date, qid) {
    var l = state.doneLog[date] || (state.doneLog[date] = []);
    if (l.indexOf(qid) < 0) l.push(qid);
  }
  function removeLog(date, qid) {
    var l = state.doneLog[date]; if (!l) return;
    var i = l.indexOf(qid); if (i >= 0) l.splice(i, 1);
    if (!l.length) delete state.doneLog[date];
  }
  function goalPct(g) {
    if (!g.target) return 0;
    var p = Math.round((g.saved / g.target) * 100);
    return Math.max(0, Math.min(100, p));
  }

  /* ── 렌더 : 히어로 ────────────────────────────── */
  function renderHero(today) {
    var li = levelInfo(state.xp);
    $('#avatarEmoji').textContent = state.profile.avatar;
    $('#heroName').textContent = state.profile.name;
    $('#lvChip').textContent = 'Lv.' + li.level;
    $('#heroTitle').textContent = li.title;
    $('#xpRing').style.strokeDashoffset = String(RING_C * (1 - li.pct / 100));
    $('#xpBarFill').style.width = li.pct + '%';
    $('#xpBarWrap').setAttribute('aria-valuenow', String(Math.round(li.pct)));
    $('#xpText').textContent = fmtNum(li.cur) + ' / ' + fmtNum(li.need) + ' XP';
    $('#streakChip').textContent = '🔥 ' + liveStreak(today) + '일 연속';
    $('#hBalance').textContent = won(balance());
    $('#hTodayXp').textContent = fmtNum(todayXp(today)) + ' XP';
    var active = state.goals.filter(function (g) { return g.saved < g.target; }).length;
    $('#hGoal').textContent = active + '개';
  }

  /* ── 렌더 : 퀘스트 ────────────────────────────── */
  function renderQuests(today) {
    var wrap = $('#questList');
    var daily = dailyQuests();
    var doneN = doneTodayCount(today);
    $('#questDatePill').textContent = fmtKR(today);
    $('#questProgPill').textContent = doneN + ' / ' + daily.length;

    wrap.innerHTML = state.quests.map(function (q) {
      var done = isDone(q, today);
      return '<article class="quest-card' + (done ? ' is-done' : '') + '" data-id="' + esc(q.id) + '">' +
        '<span class="q-icon" aria-hidden="true">' + esc(q.icon) + '</span>' +
        '<div class="q-info">' +
          '<h3 class="q-title">' + esc(q.title) + '</h3>' +
          '<div class="q-meta">' +
            '<span class="q-xp">+' + q.xp + ' XP</span>' +
            (q.repeat === 'once' ? '<span class="q-tag">한 번만</span>' : '') +
            (q.builtin ? '' : '<span class="q-tag">내 퀘스트</span>') +
          '</div>' +
        '</div>' +
        (q.builtin ? '' : '<button class="q-del" type="button" data-act="del" aria-label="' + esc(q.title) + ' 퀘스트 삭제"><span>✕</span></button>') +
        '<button class="q-check" type="button" data-act="toggle" aria-pressed="' + (done ? 'true' : 'false') + '" aria-label="' + esc(q.title) + (done ? ' 완료 취소' : ' 완료') + '">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.2 4.2L19 7"/></svg>' +
        '</button>' +
      '</article>';
    }).join('');

    // 주간 도전
    var wc = weeklyCount(today);
    var capped = Math.min(wc, WEEK_GOAL);
    $('#weeklyCount').textContent = '이번 주 ' + wc + '개 완료';
    $('#weeklyFill').style.width = Math.min(100, (wc / WEEK_GOAL) * 100) + '%';
    $('#weeklyBar').setAttribute('aria-valuenow', String(capped));
    var btn = $('#btnWeekly');
    if (state.weekly.claimed) {
      btn.textContent = '보상 받았어요 ✓';
      btn.disabled = true;
    } else if (wc >= WEEK_GOAL) {
      btn.textContent = '보상 받기 +100 XP';
      btn.disabled = false;
    } else {
      btn.textContent = '보상 받기 +100 XP';
      btn.disabled = true;
    }
    $('#weeklyCard').classList.toggle('is-ready', !state.weekly.claimed && wc >= WEEK_GOAL);
  }

  /* ── 렌더 : 용돈 기입장 ───────────────────────── */
  function renderLedger(today) {
    var mk = monthKey(today);
    var d0 = parseYmd(today);
    $('#balanceMonth').textContent = d0.getFullYear() + '년 ' + (d0.getMonth() + 1) + '월';
    $('#ledgerMonthPill').textContent = (d0.getMonth() + 1) + '월';
    $('#balanceNum').textContent = won(balance());
    var ms = monthSums(today);
    $('#monthIn').textContent = '+' + won(ms.in);
    $('#monthOut').textContent = ms.out ? '-' + won(ms.out) : '0원';
    $('#monthSave').textContent = won(ms.save);

    $$('#ledgerFilter .chip').forEach(function (c) { c.classList.toggle('is-on', c.dataset.filter === state.filter); });

    var list = state.ledger.filter(function (e) {
      if (state.filter === 'month') return e.date.slice(0, 7) === mk;
      if (state.filter === 'in') return e.type === 'in';
      if (state.filter === 'out') return e.type === 'out';
      return true;
    }).slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

    var wrap = $('#ledgerList');
    if (!list.length) {
      wrap.innerHTML = '<div class="empty">' +
        '<svg class="empty-art" viewBox="0 0 96 96" aria-hidden="true" focusable="false"><circle cx="48" cy="48" r="40" fill="rgba(61,224,168,.08)" stroke="rgba(61,224,168,.35)" stroke-width="2" stroke-dasharray="6 6"/><circle cx="48" cy="48" r="26" fill="#1C2E63" stroke="#FFC94A" stroke-width="3"/><text x="48" y="57" text-anchor="middle" font-size="26" font-weight="800" fill="#FFC94A" font-family="Pretendard,sans-serif">₩</text></svg>' +
        '<b>' + (state.ledger.length ? '조건에 맞는 기록이 없어요' : '아직 기록이 없어요') + '</b>' +
        '<span>' + (state.ledger.length ? '다른 필터를 눌러 보세요.' : '받은 용돈이나 쓴 돈을 기록해 보세요. 첫 기록을 남기면 여기에 차곡차곡 쌓여요!') + '</span>' +
      '</div>';
      return;
    }

    var groups = {}, order = [];
    list.forEach(function (e) {
      if (!groups[e.date]) { groups[e.date] = []; order.push(e.date); }
      groups[e.date].push(e);
    });
    wrap.innerHTML = order.map(function (date) {
      var rows = groups[date];
      var net = rows.reduce(function (s, e) { return s + (e.type === 'in' ? e.amount : -e.amount); }, 0);
      var netTxt = (net > 0 ? '+' : net < 0 ? '-' : '') + won(Math.abs(net));
      return '<div class="day-group">' +
        '<div class="day-head"><b>' + esc(fmtKR(date)) + '</b><span>' + esc(netTxt) + '</span></div>' +
        rows.map(function (e) {
          var ico = CAT_ICON[e.category] || '🪙';
          var name = e.memo || e.category;
          return '<div class="led-row" data-id="' + esc(e.id) + '">' +
            '<span class="led-ico" aria-hidden="true">' + ico + '</span>' +
            '<div class="led-main"><b>' + esc(name) + '</b><small>' + esc(e.category) + ' · ' + (e.type === 'in' ? '받음' : '씀') + '</small></div>' +
            '<span class="led-amt ' + e.type + '">' + (e.type === 'in' ? '+' : '-') + esc(won(e.amount)) + '</span>' +
            '<button class="led-del" type="button" data-act="delLedger" aria-label="' + esc(name) + ' 기록 삭제"><span>✕</span></button>' +
          '</div>';
        }).join('') +
      '</div>';
    }).join('');
  }

  /* ── 렌더 : 목표 ──────────────────────────────── */
  function ddayInfo(g, today) {
    var pct = goalPct(g);
    if (pct >= 100) return { text: '달성 🎉', cls: 'done' };
    if (!g.due) return { text: '언제든', cls: '' };
    var left = diffDays(today, g.due);
    if (left > 0) return { text: 'D-' + left, cls: left <= 3 ? 'soon' : '' };
    if (left === 0) return { text: 'D-DAY', cls: 'soon' };
    return { text: 'D+' + (-left), cls: 'soon' };
  }
  function paceText(g, today) {
    var pct = goalPct(g), remain = Math.max(0, g.target - g.saved);
    if (pct >= 100) return '🎉 목표 달성! 정말 대단해요!';
    if (!g.due) return '🗓 목표일이 없어도 괜찮아요. 조금씩 모아 보자!';
    var left = diffDays(today, g.due);
    if (left > 0) {
      var per = Math.ceil(remain / left / 100) * 100;
      return '🗓 목표일까지 ' + left + '일 · 하루 ' + won(per) + '씩 모으면 돼요!';
    }
    if (left === 0) return '⏰ 오늘이 목표일! ' + won(remain) + ' 남았어요.';
    return '기한이 ' + (-left) + '일 지났어요 · ' + won(remain) + ' 남았어요.';
  }
  function renderGoals(today) {
    var wrap = $('#goalList');
    if (!state.goals.length) {
      wrap.innerHTML = '<div class="empty">' +
        '<svg class="empty-art" viewBox="0 0 96 96" aria-hidden="true" focusable="false"><circle cx="48" cy="48" r="40" fill="rgba(255,201,74,.08)" stroke="rgba(255,201,74,.35)" stroke-width="2" stroke-dasharray="6 6"/><circle cx="48" cy="48" r="27" fill="none" stroke="#FFC94A" stroke-width="3"/><circle cx="48" cy="48" r="16" fill="none" stroke="#3DE0A8" stroke-width="3"/><circle cx="48" cy="48" r="6" fill="#FF7E8A"/><path d="M48 48 L68 28" stroke="#FFC94A" stroke-width="3.5" stroke-linecap="round"/></svg>' +
        '<b>갖고 싶은 것을 정해 볼까요?</b>' +
        '<span>축구화, 레고, 자전거처럼 갖고 싶은 것을 목표로 세우고 용돈을 모아 보세요. D-Day와 저축 게이지가 쏙쏙 채워져요!</span>' +
      '</div>';
      return;
    }
    wrap.innerHTML = state.goals.map(function (g) {
      var pct = goalPct(g), dd = ddayInfo(g, today), done = pct >= 100;
      return '<article class="goal-card' + (done ? ' is-done' : '') + '" data-id="' + esc(g.id) + '">' +
        '<div class="goal-top">' +
          '<span class="goal-emoji" aria-hidden="true">' + esc(g.emoji) + '</span>' +
          '<div class="goal-head"><h3 class="goal-title">' + esc(g.title) + '</h3><span class="goal-dday ' + dd.cls + '">' + esc(dd.text) + '</span></div>' +
          '<button class="goal-del" type="button" data-act="delGoal" aria-label="' + esc(g.title) + ' 목표 삭제"><span>✕</span></button>' +
        '</div>' +
        '<div class="goal-nums"><b>' + esc(won(g.saved)) + '</b><span>/ ' + esc(won(g.target)) + '</span><strong class="goal-pct">' + pct + '%</strong></div>' +
        '<div class="goal-bar" role="progressbar" aria-label="' + esc(g.title) + ' 저축 게이지" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><span style="width:' + pct + '%"></span></div>' +
        '<p class="goal-pace">' + esc(paceText(g, today)) + '</p>' +
        '<div class="goal-actions">' +
          (done
            ? '<span class="goal-done-badge">🎉 목표 달성!</span><button class="btn btn-ghost btn-sm" type="button" data-act="addMore">더 모으기</button>'
            : '<button class="btn btn-mint btn-md" type="button" data-act="save">＋ 저축하기</button>') +
        '</div>' +
      '</article>';
    }).join('');
  }

  function renderAll() {
    var today = todayStr();
    if (ensureWeek(today)) save();
    renderHero(today);
    renderQuests(today);
    renderLedger(today);
    renderGoals(today);
  }

  /* ── 토스트 · 컨페티 · 레벨업 ─────────────────── */
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2300);
  }
  function prefersReduced() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function confetti(n) {
    if (prefersReduced()) return;
    var layer = $('#confettiLayer');
    var colors = ['#3DE0A8', '#FFC94A', '#5CC8FF', '#FF7E8A', '#B79CFF', '#ffffff'];
    for (var i = 0; i < n; i++) {
      var p = document.createElement('span');
      p.className = 'confetti-piece';
      p.style.left = (Math.random() * 100) + 'vw';
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--dx', (Math.random() * 180 - 90) + 'px');
      p.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
      p.style.width = (6 + Math.random() * 7) + 'px';
      p.style.height = (9 + Math.random() * 8) + 'px';
      p.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
      p.style.animationDuration = (1.6 + Math.random() * 1.1) + 's';
      p.style.animationDelay = (Math.random() * 0.2) + 's';
      layer.appendChild(p);
      (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3200); })(p);
    }
  }
  function maybeLevelUp(prevXp, newXp) {
    var a = levelInfo(prevXp).level, b = levelInfo(newXp).level;
    if (b > a) {
      pendingLevel = b;
      setTimeout(function () { if (pendingLevel != null) showLevelUp(); }, 420);
    }
  }
  function showLevelUp() {
    if (pendingLevel == null) return;
    var lv = pendingLevel; pendingLevel = null;
    var li = levelInfo(state.xp);
    $('#luLevel').textContent = 'Lv.' + lv;
    $('#luTitle').textContent = levelTitle(lv);
    $('#luDesc').textContent = '다음 레벨까지 ' + fmtNum(Math.max(0, li.need - li.cur)) + ' XP 남았어요!';
    $('#levelup').hidden = false;
    confetti(30);
    try { $('#luClose').focus(); } catch (e) {}
  }
  $('#luClose').addEventListener('click', function () { $('#levelup').hidden = true; });
  $('#levelup').addEventListener('click', function (e) { if (e.target === $('#levelup')) $('#levelup').hidden = true; });

  /* ── 퀘스트 동작 ──────────────────────────────── */
  function touchStreak(today) {
    var s = state.streak;
    if (s.last === today) return;
    if (s.last === addDays(today, -1)) s.count = (s.count || 0) + 1;
    else s.count = 1;
    s.last = today;
  }
  function toggleQuest(id) {
    var q = null;
    state.quests.forEach(function (x) { if (x.id === id) q = x; });
    if (!q) return;
    var today = todayStr();
    var done = isDone(q, today);
    if (!done) {
      var prev = state.xp;
      q.doneOn = today;
      addLog(today, q.id);
      state.xp = prev + q.xp;
      touchStreak(today);
      save();
      renderAll();
      toast('+' + q.xp + ' XP! ' + q.title + ' 완료 🎉');
      if (dailyQuests().every(function (x) { return x.doneOn === today; })) {
        setTimeout(function () { confetti(18); toast('오늘의 퀘스트 모두 완료! 최고예요 🏆'); }, 500);
      }
      maybeLevelUp(prev, state.xp);
    } else {
      var doneDate = q.doneOn;
      var prevXp = state.xp;
      removeLog(doneDate, q.id);
      q.doneOn = null;
      state.xp = Math.max(0, prevXp - q.xp);
      save();
      renderAll();
      toast(q.title + ' 완료를 취소했어요');
    }
  }
  function claimWeekly() {
    var today = todayStr();
    if (ensureWeek(today)) { save(); renderAll(); return; }
    if (state.weekly.claimed || weeklyCount(today) < WEEK_GOAL) return;
    var prev = state.xp;
    state.xp += 100;
    state.weekly.claimed = true;
    save();
    renderAll();
    confetti(22);
    toast('주간 도전 보상 +100 XP! 🏆');
    maybeLevelUp(prev, state.xp);
  }

  /* ── 시트 공통 ────────────────────────────────── */
  var lastFocus = null;
  function openSheet(title, html, onMount) {
    lastFocus = document.activeElement;
    $('#sheetTitle').textContent = title;
    $('#sheetBody').innerHTML = html;
    $('#sheetBackdrop').hidden = false;
    document.body.style.overflow = 'hidden';
    if (onMount) onMount($('#sheetBody'));
    try {
      var f = $('#sheetBody').querySelector('input:not([type=checkbox]):not([type=hidden]):not([type=file]), textarea');
      if (f && window.matchMedia('(min-width: 600px)').matches) f.focus();
    } catch (e) {}
  }
  function closeSheet() {
    $('#sheetBackdrop').hidden = true;
    $('#sheetBody').innerHTML = '';
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
    lastFocus = null;
  }
  $('#sheetClose').addEventListener('click', closeSheet);
  $('#sheetBackdrop').addEventListener('click', function (e) { if (e.target === $('#sheetBackdrop')) closeSheet(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!$('#levelup').hidden) { $('#levelup').hidden = true; return; }
      if (!$('#sheetBackdrop').hidden) closeSheet();
    }
  });

  function confirmSheet(title, msg, okLabel, okCls, onOk) {
    openSheet(title,
      '<p class="confirm-msg">' + esc(msg) + '</p>' +
      '<div class="sheet-actions">' +
        '<button class="btn btn-ghost btn-lg" type="button" id="cfNo">취소</button>' +
        '<button class="btn ' + okCls + ' btn-lg" type="button" id="cfYes">' + esc(okLabel) + '</button>' +
      '</div>',
      function (body) {
        body.querySelector('#cfNo').addEventListener('click', closeSheet);
        body.querySelector('#cfYes').addEventListener('click', function () { closeSheet(); onOk(); });
      });
  }

  /* ── 프로필 시트 ──────────────────────────────── */
  function openProfileSheet() {
    var picked = state.profile.avatar;
    openSheet('내 캐릭터 바꾸기',
      '<div class="field"><span class="field-label">캐릭터를 골라요</span>' +
        '<div class="pick-row" id="pfAvatars">' +
          AVATARS.map(function (a) {
            return '<button type="button" class="pick pick-ico' + (a === picked ? ' is-on' : '') + '" data-avatar="' + a + '" aria-label="캐릭터 ' + a + '">' + a + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="field"><label for="pfName">이름 (닉네임)</label>' +
        '<input class="input" id="pfName" maxlength="10" autocomplete="off" placeholder="예: 민준" value="' + esc(state.profile.name) + '">' +
      '</div>' +
      '<div class="sheet-actions">' +
        '<button class="btn btn-ghost btn-lg" type="button" id="pfCancel">취소</button>' +
        '<button class="btn btn-mint btn-lg" type="button" id="pfSave">저장!</button>' +
      '</div>',
      function (body) {
        body.querySelector('#pfAvatars').addEventListener('click', function (e) {
          var b = e.target.closest('[data-avatar]'); if (!b) return;
          picked = b.dataset.avatar;
          $$('#pfAvatars .pick').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        });
        body.querySelector('#pfCancel').addEventListener('click', closeSheet);
        body.querySelector('#pfSave').addEventListener('click', function () {
          var name = body.querySelector('#pfName').value.trim().slice(0, 10) || '용사';
          state.profile.name = name;
          state.profile.avatar = picked;
          save(); closeSheet(); renderAll();
          toast('캐릭터를 바꿨어요! ' + picked);
        });
      });
  }

  /* ── 퀘스트 추가 시트 ─────────────────────────── */
  function openAddQuestSheet() {
    var pickedIcon = '⭐', pickedXp = 20, pickedRepeat = 'daily';
    openSheet('내 퀘스트 추가',
      '<div class="field"><label for="qTitle">무엇을 할까요?</label>' +
        '<input class="input" id="qTitle" maxlength="20" autocomplete="off" placeholder="예: 피아노 20분 연습"></div>' +
      '<div class="field"><span class="field-label">아이콘</span>' +
        '<div class="pick-row" id="qIcons">' +
          QUEST_ICONS.map(function (ic, i) {
            return '<button type="button" class="pick pick-ico' + (i === 0 ? ' is-on' : '') + '" data-icon="' + ic + '" aria-label="아이콘 ' + ic + '">' + ic + '</button>';
          }).join('') +
        '</div></div>' +
      '<div class="field"><span class="field-label">얼마나 받을까요? (XP)</span>' +
        '<div class="pick-row" id="qXps">' +
          QUEST_XPS.map(function (x) {
            return '<button type="button" class="pick' + (x === pickedXp ? ' is-on' : '') + '" data-xp="' + x + '">+' + x + ' XP</button>';
          }).join('') +
        '</div></div>' +
      '<div class="field"><span class="field-label">반복</span>' +
        '<div class="seg" id="qRepeat">' +
          '<button type="button" data-repeat="daily" class="is-on">매일 반복</button>' +
          '<button type="button" data-repeat="once">한 번만</button>' +
        '</div></div>' +
      '<p class="hint" id="qHint" hidden></p>' +
      '<div class="sheet-actions">' +
        '<button class="btn btn-ghost btn-lg" type="button" id="qCancel">취소</button>' +
        '<button class="btn btn-mint btn-lg" type="button" id="qSave">추가하기</button>' +
      '</div>',
      function (body) {
        pickedIcon = QUEST_ICONS[0];
        body.querySelector('#qIcons').addEventListener('click', function (e) {
          var b = e.target.closest('[data-icon]'); if (!b) return;
          pickedIcon = b.dataset.icon;
          $$('#qIcons .pick').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        });
        body.querySelector('#qXps').addEventListener('click', function (e) {
          var b = e.target.closest('[data-xp]'); if (!b) return;
          pickedXp = Number(b.dataset.xp);
          $$('#qXps .pick').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        });
        body.querySelector('#qRepeat').addEventListener('click', function (e) {
          var b = e.target.closest('[data-repeat]'); if (!b) return;
          pickedRepeat = b.dataset.repeat;
          $$('#qRepeat button').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        });
        body.querySelector('#qCancel').addEventListener('click', closeSheet);
        body.querySelector('#qSave').addEventListener('click', function () {
          var title = body.querySelector('#qTitle').value.trim().slice(0, 20);
          var hint = body.querySelector('#qHint');
          if (!title) {
            hint.hidden = false; hint.textContent = '퀘스트 이름을 먼저 적어 주세요!';
            body.querySelector('#qTitle').focus();
            return;
          }
          state.quests.push({
            id: 'q-' + uid(), icon: pickedIcon, title: title, xp: pickedXp,
            builtin: false, repeat: pickedRepeat, doneOn: null, createdAt: Date.now()
          });
          save(); closeSheet(); renderAll();
          toast('새 퀘스트가 생겼어요! ' + pickedIcon);
        });
      });
  }
  function askDeleteQuest(id) {
    var q = null;
    state.quests.forEach(function (x) { if (x.id === id) q = x; });
    if (!q || q.builtin) return;
    confirmSheet('퀘스트 삭제', '"' + q.title + '" 퀘스트를 지울까요?', '지우기', 'btn-danger', function () {
      state.quests = state.quests.filter(function (x) { return x.id !== id; });
      save(); renderAll();
      toast('퀘스트를 지웠어요');
    });
  }

  /* ── 용돈 기록 시트 ───────────────────────────── */
  function openEntrySheet(type, keep) {
    keep = keep || {};
    type = type === 'out' ? 'out' : 'in';
    var cats = type === 'in' ? INCOME_CATS : EXPENSE_CATS;
    var selCat = keep.cat && cats.some(function (c) { return c[0] === keep.cat; }) ? keep.cat : cats[0][0];
    var quick = type === 'in' ? [1000, 5000, 10000] : [500, 1000, 5000];
    var rawInit = digits(keep.raw || '');
    openSheet(type === 'in' ? '받은 돈 기록' : '쓴 돈 기록',
      '<div class="seg" id="entType">' +
        '<button type="button" data-type="in" class="' + (type === 'in' ? 'is-on' : '') + '">＋ 받았어요</button>' +
        '<button type="button" data-type="out" class="' + (type === 'out' ? 'is-on' : '') + '">－ 썼어요</button>' +
      '</div>' +
      '<div class="field"><label for="entAmt">얼마였나요?</label>' +
        '<input class="input input-amt" id="entAmt" inputmode="numeric" autocomplete="off" placeholder="0" value="' + (rawInit ? fmtNum(rawInit) : '') + '" data-raw="' + rawInit + '"></div>' +
      '<div class="pick-row" id="entQuick">' +
        quick.map(function (v) { return '<button type="button" class="pick" data-add="' + v + '">+' + fmtNum(v) + '원</button>'; }).join('') +
      '</div>' +
      '<div class="field"><span class="field-label">' + (type === 'in' ? '어디서 받았나요?' : '어디에 썼나요?') + '</span>' +
        '<div class="pick-row" id="entCats">' +
          cats.map(function (c) {
            return '<button type="button" class="pick' + (c[0] === selCat ? ' is-on' : '') + '" data-cat="' + c[0] + '">' + c[1] + ' ' + c[0] + '</button>';
          }).join('') +
        '</div></div>' +
      '<div class="field"><label for="entMemo">메모 (없어도 돼요)</label>' +
        '<input class="input" id="entMemo" maxlength="24" autocomplete="off" placeholder="예: 할머니가 주신 용돈" value="' + esc(keep.memo || '') + '"></div>' +
      '<div class="field"><label for="entDate">날짜</label>' +
        '<input class="input date-input" id="entDate" type="date" value="' + esc(keep.date || todayStr()) + '"></div>' +
      '<p class="hint" id="entHint" hidden></p>' +
      '<div class="sheet-actions">' +
        '<button class="btn btn-ghost btn-lg" type="button" id="entCancel">취소</button>' +
        '<button class="btn ' + (type === 'in' ? 'btn-mint' : 'btn-rose') + ' btn-lg" type="button" id="entSave">기록하기</button>' +
      '</div>',
      function (body) {
        var amt = body.querySelector('#entAmt');
        var catEl = selCat;
        var hint = body.querySelector('#entHint');
        function paintAmt() {
          var raw = digits(amt.value).slice(0, 9);
          amt.dataset.raw = raw;
          amt.value = raw ? fmtNum(Number(raw)) : '';
        }
        amt.addEventListener('input', paintAmt);
        body.querySelector('#entQuick').addEventListener('click', function (e) {
          var b = e.target.closest('[data-add]'); if (!b) return;
          var v = Math.min(999999999, Number(amt.dataset.raw || 0) + Number(b.dataset.add));
          amt.value = fmtNum(v); amt.dataset.raw = String(v);
          hint.hidden = true;
        });
        body.querySelector('#entCats').addEventListener('click', function (e) {
          var b = e.target.closest('[data-cat]'); if (!b) return;
          catEl = b.dataset.cat;
          $$('#entCats .pick').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        });
        body.querySelector('#entType').addEventListener('click', function (e) {
          var b = e.target.closest('[data-type]'); if (!b || b.dataset.type === type) return;
          openEntrySheet(b.dataset.type, { raw: amt.dataset.raw, memo: body.querySelector('#entMemo').value, date: body.querySelector('#entDate').value });
        });
        body.querySelector('#entCancel').addEventListener('click', closeSheet);
        body.querySelector('#entSave').addEventListener('click', function () {
          var raw = Number(amt.dataset.raw || 0);
          if (raw <= 0) {
            hint.hidden = false; hint.textContent = '금액을 먼저 적어 주세요!';
            amt.focus(); return;
          }
          var date = body.querySelector('#entDate').value || todayStr();
          if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) date = todayStr();
          var memo = body.querySelector('#entMemo').value.trim().slice(0, 24);
          state.ledger.push({ id: 'e-' + uid(), type: type, amount: raw, category: catEl, memo: memo, date: date, createdAt: Date.now() });
          save(); closeSheet(); renderAll();
          toast((type === 'in' ? '+' : '-') + won(raw) + (type === 'in' ? ' 받았어요! 💰' : ' 기록했어요!'));
        });
      });
  }
  function askDeleteEntry(id) {
    var e = null;
    state.ledger.forEach(function (x) { if (x.id === id) e = x; });
    if (!e) return;
    confirmSheet('기록 삭제', (e.type === 'in' ? '+' : '-') + won(e.amount) + ' 「' + (e.memo || e.category) + '」 기록을 지울까요?', '지우기', 'btn-danger', function () {
      state.ledger = state.ledger.filter(function (x) { return x.id !== id; });
      save(); renderAll();
      toast('기록을 지웠어요');
    });
  }

  /* ── 목표 시트 ────────────────────────────────── */
  function openAddGoalSheet() {
    var pickedEmoji = GOAL_EMOJIS[0];
    openSheet('새 목표 만들기',
      '<div class="field"><label for="goalTitle">갖고 싶은 것</label>' +
        '<input class="input" id="goalTitle" maxlength="18" autocomplete="off" placeholder="예: 축구화, 레고, 자전거"></div>' +
      '<div class="field"><span class="field-label">아이콘</span>' +
        '<div class="pick-row" id="goalEmojis">' +
          GOAL_EMOJIS.map(function (em, i) {
            return '<button type="button" class="pick pick-ico' + (i === 0 ? ' is-on' : '') + '" data-emoji="' + em + '" aria-label="아이콘 ' + em + '">' + em + '</button>';
          }).join('') +
        '</div></div>' +
      '<div class="field"><label for="goalTarget">얼마예요?</label>' +
        '<input class="input input-amt" id="goalTarget" inputmode="numeric" autocomplete="off" placeholder="0" data-raw=""></div>' +
      '<div class="pick-row" id="goalQuick">' +
        [10000, 30000, 50000, 100000].map(function (v) { return '<button type="button" class="pick" data-add="' + v + '">+' + fmtNum(v) + '원</button>'; }).join('') +
      '</div>' +
      '<div class="field"><label for="goalDue">언제까지 모을까요?</label>' +
        '<input class="input date-input" id="goalDue" type="date" value="' + addDays(todayStr(), 30) + '" min="' + todayStr() + '"></div>' +
      '<p class="hint" id="goalHint" hidden></p>' +
      '<div class="sheet-actions">' +
        '<button class="btn btn-ghost btn-lg" type="button" id="goalCancel">취소</button>' +
        '<button class="btn btn-mint btn-lg" type="button" id="goalSave">목표 만들기</button>' +
      '</div>',
      function (body) {
        pickedEmoji = GOAL_EMOJIS[0];
        var tgt = body.querySelector('#goalTarget');
        var hint = body.querySelector('#goalHint');
        tgt.addEventListener('input', function () {
          var raw = digits(tgt.value).slice(0, 9);
          tgt.dataset.raw = raw; tgt.value = raw ? fmtNum(Number(raw)) : '';
        });
        body.querySelector('#goalEmojis').addEventListener('click', function (e) {
          var b = e.target.closest('[data-emoji]'); if (!b) return;
          pickedEmoji = b.dataset.emoji;
          $$('#goalEmojis .pick').forEach(function (x) { x.classList.toggle('is-on', x === b); });
        });
        body.querySelector('#goalQuick').addEventListener('click', function (e) {
          var b = e.target.closest('[data-add]'); if (!b) return;
          var v = Math.min(999999999, Number(tgt.dataset.raw || 0) + Number(b.dataset.add));
          tgt.value = fmtNum(v); tgt.dataset.raw = String(v);
          hint.hidden = true;
        });
        body.querySelector('#goalCancel').addEventListener('click', closeSheet);
        body.querySelector('#goalSave').addEventListener('click', function () {
          var title = body.querySelector('#goalTitle').value.trim().slice(0, 18);
          var target = Number(tgt.dataset.raw || 0);
          if (!title) { hint.hidden = false; hint.textContent = '갖고 싶은 것을 적어 주세요!'; body.querySelector('#goalTitle').focus(); return; }
          if (target <= 0) { hint.hidden = false; hint.textContent = '목표 금액을 적어 주세요!'; tgt.focus(); return; }
          var due = body.querySelector('#goalDue').value || null;
          state.goals.push({ id: 'g-' + uid(), emoji: pickedEmoji, title: title, target: target, saved: 0, due: due, createdAt: Date.now() });
          save(); closeSheet(); renderAll();
          toast('새 목표를 세웠어요! ' + pickedEmoji + ' 화이팅!');
        });
      });
  }
  function openSavingsSheet(id) {
    var g = null;
    state.goals.forEach(function (x) { if (x.id === id) g = x; });
    if (!g) return;
    var remain = Math.max(0, g.target - g.saved);
    var chips = [1000, 5000, 10000];
    openSheet('저축하기',
      '<div class="goal-mini">' +
        '<span class="goal-emoji" aria-hidden="true">' + esc(g.emoji) + '</span>' +
        '<div><b>' + esc(g.title) + '</b><small>' + esc(won(g.saved)) + ' / ' + esc(won(g.target)) + ' · ' + goalPct(g) + '%</small></div>' +
      '</div>' +
      '<div class="field"><label for="svAmt">얼마를 저축할까요?</label>' +
        '<input class="input input-amt" id="svAmt" inputmode="numeric" autocomplete="off" placeholder="0" data-raw=""></div>' +
      '<div class="pick-row" id="svQuick">' +
        chips.map(function (v) { return '<button type="button" class="pick" data-add="' + v + '">+' + fmtNum(v) + '원</button>'; }).join('') +
        (remain > 0 ? '<button type="button" class="pick" data-add="' + remain + '">남은 금액 ' + fmtNum(remain) + '원</button>' : '') +
      '</div>' +
      '<label class="check-row"><input type="checkbox" id="svLedger" checked><span>용돈 기입장에 \'저축\'으로 기록하기</span></label>' +
      '<p class="hint" id="svHint" hidden></p>' +
      '<div class="sheet-actions">' +
        '<button class="btn btn-ghost btn-lg" type="button" id="svCancel">취소</button>' +
        '<button class="btn btn-mint btn-lg" type="button" id="svSave">저축하기</button>' +
      '</div>',
      function (body) {
        var amt = body.querySelector('#svAmt');
        var hint = body.querySelector('#svHint');
        amt.addEventListener('input', function () {
          var raw = digits(amt.value).slice(0, 9);
          amt.dataset.raw = raw; amt.value = raw ? fmtNum(Number(raw)) : '';
        });
        body.querySelector('#svQuick').addEventListener('click', function (e) {
          var b = e.target.closest('[data-add]'); if (!b) return;
          var v = Math.min(999999999, Number(amt.dataset.raw || 0) + Number(b.dataset.add));
          amt.value = fmtNum(v); amt.dataset.raw = String(v);
          hint.hidden = true;
        });
        body.querySelector('#svCancel').addEventListener('click', closeSheet);
        body.querySelector('#svSave').addEventListener('click', function () {
          var v = Number(amt.dataset.raw || 0);
          if (v <= 0) { hint.hidden = false; hint.textContent = '저축할 금액을 적어 주세요!'; amt.focus(); return; }
          var wasDone = goalPct(g) >= 100;
          g.saved += v;
          if (body.querySelector('#svLedger').checked) {
            state.ledger.push({ id: 'e-' + uid(), type: 'out', amount: v, category: '저축', memo: g.title + ' 저축', date: todayStr(), createdAt: Date.now() });
          }
          save(); closeSheet(); renderAll();
          if (!wasDone && goalPct(g) >= 100) {
            confetti(30);
            toast('🎉 목표 달성! ' + g.title + ' 모으기 성공!');
          } else {
            toast(g.title + '에 ' + won(v) + ' 저축! ' + goalPct(g) + '%');
          }
        });
      });
  }
  function askDeleteGoal(id) {
    var g = null;
    state.goals.forEach(function (x) { if (x.id === id) g = x; });
    if (!g) return;
    confirmSheet('목표 삭제', '"' + g.title + '" 목표를 지울까요? (모은 금액 기록은 용돈 기입장에 그대로 남아요)', '지우기', 'btn-danger', function () {
      state.goals = state.goals.filter(function (x) { return x.id !== id; });
      save(); renderAll();
      toast('목표를 지웠어요');
    });
  }

  /* ── 공유 ─────────────────────────────────────── */
  function buildShareText() {
    var today = todayStr();
    var li = levelInfo(state.xp);
    var ms = monthSums(today);
    var lines = [];
    lines.push('🎮 용돈 퀘스트 리포트');
    lines.push('Lv.' + li.level + ' ' + li.title + ' · ' + fmtNum(state.xp) + ' XP');
    lines.push('🔥 ' + liveStreak(today) + '일 연속 · 오늘 퀘스트 ' + doneTodayCount(today) + '/' + dailyQuests().length);
    lines.push('💰 지금 내 용돈 ' + won(balance()));
    lines.push('📒 이번 달 받은 돈 +' + fmtNum(ms.in) + '원 · 쓴 돈 -' + fmtNum(ms.out) + '원');
    if (state.goals.length) {
      state.goals.filter(function (g) { return goalPct(g) < 100; }).concat(state.goals.filter(function (g) { return goalPct(g) >= 100; })).slice(0, 2).forEach(function (g) {
        var dd = ddayInfo(g, today);
        lines.push('🎯 ' + g.emoji + ' ' + g.title + ' ' + goalPct(g) + '% · ' + dd.text + ' (' + won(g.saved) + ' / ' + won(g.target) + ')');
      });
    }
    lines.push('');
    lines.push('용돈 퀘스트 — 무료 앱 (광고·결제 없음)');
    lines.push(APP_URL);
    return lines.join('\n');
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta);
      ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function selectNode(el) {
    try {
      var r = document.createRange(); r.selectNodeContents(el);
      var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
    } catch (e) {}
  }
  function downloadBlob(blob, name) {
    var a = document.createElement('a');
    var url = URL.createObjectURL(blob);
    a.href = url; a.download = name; a.style.display = 'none';
    document.body.appendChild(a); a.click();
    setTimeout(function () { try { URL.revokeObjectURL(url); a.parentNode.removeChild(a); } catch (e) {} }, 1500);
  }
  function canvasToBlob(c) {
    return new Promise(function (resolve) {
      if (c.toBlob) { c.toBlob(function (b) { resolve(b); }, 'image/png'); return; }
      var bin = atob(c.toDataURL('image/png').split(',')[1]);
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      resolve(new Blob([arr], { type: 'image/png' }));
    });
  }

  /* ── 리포트 카드 (캔버스 1080×1350) ─────────────── */
  function rrect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function glow(ctx, x, y, r, color) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function fitText(ctx, text, maxW) {
    var t = String(text);
    if (ctx.measureText(t).width <= maxW) return t;
    while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  }
  function drawReportCard() {
    var W = 1080, H = 1350;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var ctx = c.getContext('2d');
    var F = '"Pretendard","Noto Sans KR","Apple SD Gothic Neo",sans-serif';
    var today = todayStr(), li = levelInfo(state.xp), ms = monthSums(today);
    var X = 72, CW = W - X * 2;

    // 배경
    var bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#1D3477'); bg.addColorStop(0.5, '#0E1B42'); bg.addColorStop(1, '#070D24');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    glow(ctx, 940, 40, 420, 'rgba(61,224,168,.30)');
    glow(ctx, 60, 1260, 460, 'rgba(92,200,255,.18)');
    glow(ctx, 1040, 1040, 320, 'rgba(255,201,74,.16)');
    ctx.fillStyle = 'rgba(255,255,255,.06)';
    for (var gy = 0; gy < H; gy += 38) for (var gx = 0; gx < W; gx += 38) { ctx.beginPath(); ctx.arc(gx, gy, 1.7, 0, 6.29); ctx.fill(); }

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    // 헤더
    ctx.fillStyle = '#FFC94A'; ctx.font = '800 26px ' + F;
    ctx.fillText('ALLOWANCE QUEST · 용돈 퀘스트 리포트', X, 104);
    ctx.textAlign = 'right'; ctx.fillStyle = '#9FB0DA'; ctx.font = '700 26px ' + F;
    ctx.fillText(fmtKR(today), W - X, 104);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF'; ctx.font = '800 74px ' + F;
    ctx.fillText(fitText(ctx, state.profile.name + '의 모험', CW), X, 198);

    // 레벨 카드
    var ly = 240, lh = 190;
    rrect(ctx, X, ly, CW, lh, 34);
    ctx.fillStyle = '#17285A'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.stroke();
    ctx.beginPath(); ctx.arc(X + 100, ly + 96, 60, 0, 6.29); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '66px "Noto Color Emoji","Apple Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(state.profile.avatar, X + 100, ly + 118);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFD86B'; ctx.font = '800 64px ' + F;
    ctx.fillText('Lv.' + li.level, X + 186, ly + 102);
    ctx.fillStyle = '#FFFFFF'; ctx.font = '800 40px ' + F;
    ctx.fillText(fitText(ctx, li.title, CW - 420), X + 186 + 190, ly + 98);
    ctx.textAlign = 'right'; ctx.fillStyle = '#9FB0DA'; ctx.font = '700 28px ' + F;
    ctx.fillText(fmtNum(state.xp) + ' XP', X + CW - 40, ly + 98);
    ctx.textAlign = 'left';
    // XP 바
    var bx = X + 186, bw = CW - 186 - 40, by = ly + 132, bh = 22;
    rrect(ctx, bx, by, bw, bh, 11); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
    if (li.pct > 0) {
      rrect(ctx, bx, by, Math.max(bh, bw * li.pct / 100), bh, 11);
      var bg2 = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      bg2.addColorStop(0, '#1FC98F'); bg2.addColorStop(0.6, '#3DE0A8'); bg2.addColorStop(1, '#B6FFE2');
      ctx.fillStyle = bg2; ctx.fill();
    }
    ctx.fillStyle = '#B7C4E6'; ctx.font = '700 26px ' + F;
    ctx.fillText('다음 레벨까지 ' + fmtNum(li.need - li.cur) + ' XP 남았어요!', bx, by + 62);

    // 스탯 3칸
    var sy = ly + lh + 26, sh = 132, gap = 18, sw = (CW - gap * 2) / 3;
    var stats = [
      ['오늘 퀘스트', doneTodayCount(today) + ' / ' + dailyQuests().length, '✅'],
      ['연속 완료', liveStreak(today) + '일', '🔥'],
      ['이번 주', weeklyCount(today) + '개', '🏆']
    ];
    stats.forEach(function (st, i) {
      var sx = X + i * (sw + gap);
      rrect(ctx, sx, sy, sw, sh, 28); ctx.fillStyle = 'rgba(7,13,36,.55)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = '40px "Noto Color Emoji","Apple Color Emoji",sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#FFFFFF';
      ctx.fillText(st[2], sx + 26, sy + 62);
      ctx.fillStyle = '#9FB0DA'; ctx.font = '700 24px ' + F;
      ctx.fillText(st[0], sx + 82, sy + 58);
      ctx.fillStyle = '#FFFFFF'; ctx.font = '800 42px ' + F;
      ctx.fillText(fitText(ctx, st[1], sw - 52), sx + 26, sy + 110);
    });

    // 잔액 카드 (민트)
    var by2 = sy + sh + 26, bh2 = 220;
    rrect(ctx, X, by2, CW, bh2, 36);
    var mg = ctx.createLinearGradient(X, by2, X + CW, by2 + bh2);
    mg.addColorStop(0, '#2FE0A8'); mg.addColorStop(0.55, '#19B887'); mg.addColorStop(1, '#0E8F68');
    ctx.fillStyle = mg; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.arc(X + CW - 70, by2 + 10, 130, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(4,36,26,.80)'; ctx.font = '800 28px ' + F;
    ctx.fillText('지금 내 용돈', X + 44, by2 + 62);
    ctx.textAlign = 'right'; ctx.font = '700 26px ' + F;
    ctx.fillText('이번 달 +' + fmtNum(ms.in) + ' · -' + fmtNum(ms.out) + ' · 저축 ' + fmtNum(ms.save), X + CW - 44, by2 + 62);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#04241A'; ctx.font = '800 92px ' + F;
    ctx.fillText(fitText(ctx, won(balance()), CW - 88), X + 44, by2 + 164);

    // 목표 카드
    var gy2 = by2 + bh2 + 26, gh = H - gy2 - 150;
    rrect(ctx, X, gy2, CW, gh, 36);
    ctx.fillStyle = 'rgba(255,201,74,.12)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,201,74,.45)'; ctx.lineWidth = 2.5; ctx.stroke();
    var goal = state.goals.filter(function (g) { return goalPct(g) < 100; })[0] || state.goals[0] || null;
    if (goal) {
      var pct = goalPct(goal), dd = ddayInfo(goal, today);
      rrect(ctx, X + 40, gy2 + 40, 92, 92, 26); ctx.fillStyle = 'rgba(255,255,255,.09)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = '52px "Noto Color Emoji","Apple Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#FFFFFF';
      ctx.fillText(goal.emoji, X + 86, gy2 + 104);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#FFFFFF'; ctx.font = '800 46px ' + F;
      ctx.fillText(fitText(ctx, goal.title, CW - 460), X + 150, gy2 + 90);
      // D-day 칩
      var chipTxt = dd.text;
      ctx.font = '800 30px ' + F;
      var cw = ctx.measureText(chipTxt).width + 44;
      rrect(ctx, X + CW - 44 - cw, gy2 + 44, cw, 52, 26);
      ctx.fillStyle = 'rgba(255,201,74,.2)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,201,74,.6)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#FFD86B'; ctx.textAlign = 'center';
      ctx.fillText(chipTxt, X + CW - 44 - cw / 2, gy2 + 80);
      ctx.textAlign = 'left';
      // 금액/퍼센트
      ctx.fillStyle = '#FFFFFF'; ctx.font = '800 50px ' + F;
      var savedTxt = won(goal.saved);
      var sw2 = ctx.measureText(savedTxt).width;
      ctx.fillText(savedTxt, X + 44, gy2 + 186);
      ctx.fillStyle = '#9FB0DA'; ctx.font = '700 30px ' + F;
      ctx.fillText('/ ' + won(goal.target), X + 44 + sw2 + 14, gy2 + 184);
      ctx.textAlign = 'right'; ctx.fillStyle = '#5CF0BC'; ctx.font = '800 56px ' + F;
      ctx.fillText(pct + '%', X + CW - 44, gy2 + 188);
      ctx.textAlign = 'left';
      // 게이지
      var gbx = X + 44, gbw = CW - 88, gby = gy2 + 212, gbh = 30;
      rrect(ctx, gbx, gby, gbw, gbh, 15); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
      if (pct > 0) {
        rrect(ctx, gbx, gby, Math.max(gbh, gbw * pct / 100), gbh, 15);
        var gg = ctx.createLinearGradient(gbx, 0, gbx + gbw, 0);
        gg.addColorStop(0, '#1FC98F'); gg.addColorStop(0.45, '#3DE0A8'); gg.addColorStop(1, '#FFD86B');
        ctx.fillStyle = gg; ctx.fill();
      }
      ctx.fillStyle = '#C9D6F6'; ctx.font = '700 28px ' + F;
      ctx.fillText(fitText(ctx, paceText(goal, today), CW - 88), X + 44, gby + 78);
      if (state.goals.length > 1) {
        ctx.fillStyle = '#8FA1CC'; ctx.font = '700 24px ' + F;
        ctx.fillText('외 ' + (state.goals.length - 1) + '개 목표 진행 중', X + 44, gby + 114);
      }
    } else {
      ctx.fillStyle = '#FFFFFF'; ctx.font = '800 42px ' + F;
      ctx.fillText('아직 목표가 없어요', X + 44, gy2 + 96);
      ctx.fillStyle = '#C9D6F6'; ctx.font = '700 30px ' + F;
      ctx.fillText('갖고 싶은 것을 목표로 정하고 용돈을 모아 보세요!', X + 44, gy2 + 150);
    }

    // 푸터
    ctx.textAlign = 'left';
    ctx.fillStyle = '#C9D6F6'; ctx.font = '700 26px ' + F;
    ctx.fillText('용돈 퀘스트 · 무료 앱 · 광고·결제 없음', X, H - 84);
    ctx.fillStyle = '#7C8DB8'; ctx.font = '600 22px ' + F;
    ctx.fillText(APP_URL.replace(/^https?:\/\//, ''), X, H - 46);
    return c;
  }

  function openShareSheet() {
    var txt = buildShareText();
    var previewUrl = null;
    openSheet('공유하기',
      '<pre class="share-pre" id="sharePre">' + esc(txt) + '</pre>' +
      '<div class="share-grid">' +
        '<button class="btn btn-mint" id="shShare" type="button">📤 글로 공유</button>' +
        '<button class="btn btn-ghost" id="shCopy" type="button">📋 글 복사</button>' +
        '<button class="btn btn-gold" id="shPngSave" type="button">🖼 카드 PNG 저장</button>' +
        '<button class="btn btn-ghost" id="shPngShare" type="button">📤 카드 공유</button>' +
        '<div class="preview-wrap btn-wide" id="shPreview" hidden><img id="shPreviewImg" alt="용돈 퀘스트 리포트 카드 미리보기"></div>' +
      '</div>' +
      '<div class="backup-row">' +
        '<button class="link-btn" id="shBackup" type="button">💾 백업 파일 저장</button>' +
        '<button class="link-btn" id="shRestore" type="button">📂 백업 불러오기</button>' +
        '<input type="file" id="shFile" accept="application/json,.json" hidden>' +
      '</div>' +
      '<p class="hint">모든 기록은 이 기기(브라우저)에만 저장돼요. 서버로 보내지 않아요.</p>',
      function (body) {
        var pre = body.querySelector('#sharePre');
        function ensurePreview() {
          if (previewUrl) return previewUrl;
          var c = drawReportCard();
          previewUrl = c.toDataURL('image/png');
          var img = body.querySelector('#shPreviewImg');
          if (img) { img.src = previewUrl; }
          var pw = body.querySelector('#shPreview');
          if (pw) pw.hidden = false;
          return previewUrl;
        }
        body.querySelector('#shCopy').addEventListener('click', function () {
          copyText(txt).then(function (ok) {
            if (ok) toast('글을 복사했어요! 📋');
            else { selectNode(pre); toast('복사가 안 되면 글을 길게 눌러 복사해 주세요'); }
          });
        });
        body.querySelector('#shShare').addEventListener('click', function () {
          if (navigator.share) {
            navigator.share({ title: '용돈 퀘스트 리포트', text: txt }).then(function () {
              toast('공유 창을 열었어요! 📤');
            }).catch(function (err) {
              if (err && err.name === 'AbortError') return;
              copyText(txt).then(function (ok) { toast(ok ? '공유 대신 글을 복사했어요! 📋' : '공유를 열 수 없어요'); });
            });
          } else {
            copyText(txt).then(function (ok) { toast(ok ? '공유 기능이 없어 글을 복사했어요! 📋' : '글을 길게 눌러 복사해 주세요'); });
          }
        });
        body.querySelector('#shPngSave').addEventListener('click', function () {
          var c = drawReportCard();
          canvasToBlob(c).then(function (blob) {
            downloadBlob(blob, 'youth-quest-' + todayStr() + '.png');
            ensurePreview();
            toast('카드 PNG를 저장했어요! 🖼');
          });
        });
        body.querySelector('#shPngShare').addEventListener('click', function () {
          var c = drawReportCard();
          canvasToBlob(c).then(function (blob) {
            ensurePreview();
            var file = null;
            try { file = new File([blob], 'youth-quest-' + todayStr() + '.png', { type: 'image/png' }); } catch (e) { file = null; }
            if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
              navigator.share({ files: [file], title: '용돈 퀘스트 리포트', text: txt }).then(function () {
                toast('카드 공유 창을 열었어요! 📤');
              }).catch(function (err) {
                if (err && err.name === 'AbortError') return;
                downloadBlob(blob, 'youth-quest-' + todayStr() + '.png');
                toast('공유 대신 카드 PNG를 저장했어요!');
              });
            } else {
              downloadBlob(blob, 'youth-quest-' + todayStr() + '.png');
              toast('카드 PNG를 저장했어요! (공유는 지원되지 않아요)');
            }
          });
        });
        body.querySelector('#shBackup').addEventListener('click', function () {
          var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
          downloadBlob(blob, 'youth-quest-backup-' + todayStr().replace(/-/g, '') + '.json');
          toast('백업 파일을 저장했어요! 💾');
        });
        var fileInput = body.querySelector('#shFile');
        body.querySelector('#shRestore').addEventListener('click', function () { fileInput.click(); });
        fileInput.addEventListener('change', function () {
          var f = fileInput.files && fileInput.files[0];
          if (!f) return;
          var reader = new FileReader();
          reader.onload = function () {
            try {
              var data = JSON.parse(String(reader.result));
              if (!data || typeof data !== 'object' || (!data.profile && !data.ledger && !data.goals && !data.quests)) throw new Error('bad');
              state = normalize(data);
              save(); closeSheet(); renderAll();
              toast('백업을 불러왔어요! 📂');
            } catch (e) {
              toast('백업 파일을 읽을 수 없어요');
            }
          };
          reader.readAsText(f);
        });
      });
  }

  /* ── 탭 전환 ──────────────────────────────────── */
  function switchTab(tab, noScroll) {
    if (['quests', 'ledger', 'goals'].indexOf(tab) < 0) tab = 'quests';
    state.ui = state.ui || {};
    state.ui.tab = tab;
    save();
    $$('.view').forEach(function (v) { v.hidden = v.id !== 'view-' + tab; });
    $$('.dock-btn[data-tab]').forEach(function (b) {
      var on = b.dataset.tab === tab;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (!noScroll) window.scrollTo(0, 0);
  }
  $$('.dock-btn[data-tab]').forEach(function (b) {
    b.addEventListener('click', function () { switchTab(b.dataset.tab); });
  });
  $('#btnShare').addEventListener('click', openShareSheet);

  /* ── 이벤트 연결 ──────────────────────────────── */
  $('#profileBtn').addEventListener('click', openProfileSheet);
  $('#profileBtn2').addEventListener('click', openProfileSheet);
  $('#btnAddQuest').addEventListener('click', openAddQuestSheet);
  $('#btnWeekly').addEventListener('click', claimWeekly);
  $('#btnAddIncome').addEventListener('click', function () { openEntrySheet('in'); });
  $('#btnAddExpense').addEventListener('click', function () { openEntrySheet('out'); });
  $('#btnAddGoal').addEventListener('click', openAddGoalSheet);

  $('#questList').addEventListener('click', function (e) {
    var actEl = e.target.closest('[data-act]');
    if (actEl) {
      var card = actEl.closest('.quest-card');
      if (!card) return;
      if (actEl.dataset.act === 'toggle') toggleQuest(card.dataset.id);
      else if (actEl.dataset.act === 'del') askDeleteQuest(card.dataset.id);
      return;
    }
    var c2 = e.target.closest('.quest-card');
    if (c2) toggleQuest(c2.dataset.id);
  });
  $('#ledgerFilter').addEventListener('click', function (e) {
    var c = e.target.closest('.chip'); if (!c) return;
    state.filter = c.dataset.filter;
    save(); renderLedger(todayStr());
  });
  $('#ledgerList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act="delLedger"]'); if (!b) return;
    var row = b.closest('.led-row'); if (!row) return;
    askDeleteEntry(row.dataset.id);
  });
  $('#goalList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var card = b.closest('.goal-card'); if (!card) return;
    if (b.dataset.act === 'save' || b.dataset.act === 'addMore') openSavingsSheet(card.dataset.id);
    else if (b.dataset.act === 'delGoal') askDeleteGoal(card.dataset.id);
  });

  /* ── 날짜가 바뀌면 새로 그리기 ─────────────────── */
  function checkDayRollover() {
    var t = todayStr();
    if (t !== currentDay) { currentDay = t; renderAll(); }
  }
  setInterval(checkDayRollover, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) checkDayRollover(); });

  /* ── 시작 ─────────────────────────────────────── */
  renderAll();
  switchTab(state.ui && state.ui.tab ? state.ui.tab : 'quests', true);
})();
