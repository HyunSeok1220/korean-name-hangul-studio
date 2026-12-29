/* ==========================================================================
   한눈에 할 일 — 오늘 · 일주일 · 한 달 할 일 정리
   저장: 이 브라우저의 localStorage에만 (서버 전송 0 · 광고 0 · 로그인 0)
   ========================================================================== */
(function () {
  'use strict';

  var PREFIX = 'glance_todo_v1_';
  var CAT_KEY = 'glance_todo_cat';
  var SEED_KEY = 'glance_todo_seeded';
  var MAX_LEN = 120;

  var CATS = {
    today: {
      label: '오늘 할 일',
      short: '오늘',
      placeholder: '오늘 할 일 추가…',
      hint: '오늘 안에 끝낼 일을 한 줄로 적어 보세요.',
      emptyEmoji: '☀️',
      emptyTitle: '오늘 할 일을 비워 두었어요.',
      emptyDesc: '위 칸에 오늘 꼭 끝낼 일을 적어 보세요.'
    },
    week: {
      label: '일주일 할 일',
      short: '일주일',
      placeholder: '일주일 할 일 추가…',
      hint: '이번 주 안에 챙길 일정·약속을 적어 두세요.',
      emptyEmoji: '🗓️',
      emptyTitle: '이번 주 할 일이 없어요.',
      emptyDesc: '이번 주 안에 챙길 일정이나 약속을 적어 보세요.'
    },
    month: {
      label: '한 달 할 일',
      short: '한 달',
      placeholder: '한 달 할 일 추가…',
      hint: '이번 달 안에 꼭 챙길 목표를 적어 두세요.',
      emptyEmoji: '📌',
      emptyTitle: '이번 달 할 일이 없어요.',
      emptyDesc: '이번 달 안에 꼭 챙길 목표를 적어 보세요.'
    }
  };
  var CAT_ORDER = ['today', 'week', 'month'];

  var DEFAULTS = [
    { cat: 'today', title: '오늘 중요한 일 1가지 먼저 끝내기' },
    { cat: 'week', title: '이번 주 일정 · 약속 한 번에 정리하기' },
    { cat: 'month', title: '이번 달 꼭 챙길 목표 1개 정하기' }
  ];

  var $ = function (id) { return document.getElementById(id); };

  function CatLabel(cat) { return CATS[cat] ? CATS[cat].label : CATS.today.label; }

  function storageGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function storageSet(key, val) {
    try { window.localStorage.setItem(key, val); return true; } catch (e) { return false; }
  }
  function storageRemove(key) {
    try { window.localStorage.removeItem(key); } catch (e) {}
  }
  function sessionGet(key) {
    try { return window.sessionStorage.getItem(key); } catch (e) { return null; }
  }
  function sessionSet(key, val) {
    try { window.sessionStorage.setItem(key, val); } catch (e) {}
  }

  var currentCat = sessionGet(CAT_KEY) || 'today';
  if (!CATS[currentCat]) currentCat = 'today';
  var showDone = false;
  var toastTimer = null;

  function tossLog(name, params) {
    try {
      if (window.GLANCE_TOSS && typeof window.GLANCE_TOSS.log === 'function') {
        window.GLANCE_TOSS.log(name, params || {});
      }
    } catch (e) { /* 로그 실패는 앱 동작에 영향을 주지 않아요. */ }
  }

  function seedIfFirstVisit() {
    if (storageGet(SEED_KEY) === '1') return;
    if (storageGet(PREFIX + '1') !== null) {
      storageSet(SEED_KEY, '1');
      return;
    }
    DEFAULTS.forEach(function (d, i) {
      var key = PREFIX + (i + 1);
      storageSet(key, JSON.stringify({
        key: key, cat: d.cat, title: d.title, done: false, order: i + 1
      }));
    });
    storageSet(SEED_KEY, '1');
  }

  function loadItems() {
    var items = [];
    try {
      for (var i = 0; i < window.localStorage.length; i++) {
        var k = window.localStorage.key(i);
        if (!k || k.indexOf(PREFIX) !== 0) continue;
        var raw = window.localStorage.getItem(k);
        if (!raw) continue;
        try {
          var obj = JSON.parse(raw);
          if (obj && typeof obj.title === 'string' && obj.title.trim()) {
            obj.key = k;
            if (!CATS[obj.cat]) obj.cat = 'today';
            obj.done = !!obj.done;
            items.push(obj);
          }
        } catch (e) {}
      }
    } catch (e) {}
    items.sort(function (a, b) {
      return (a.order || 0) - (b.order || 0);
    });
    return items;
  }

  function saveItem(item) {
    storageSet(item.key, JSON.stringify({
      key: item.key, cat: item.cat, title: item.title, done: !!item.done, order: item.order
    }));
  }

  function showToast(msg) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1900);
  }

  function formatToday() {
    try {
      return new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date());
    } catch (e) {
      return '오늘';
    }
  }

  function makeCheckSvg() {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    var poly = document.createElementNS(ns, 'polyline');
    poly.setAttribute('points', '20 6 9 17 4 12');
    svg.appendChild(poly);
    return svg;
  }

  function makeRow(item, isDone) {
    var row = document.createElement('div');
    row.className = 'item' + (isDone ? ' done' : '');
    row.setAttribute('data-key', item.key);
    row.setAttribute('data-cat', item.cat);

    var check = document.createElement('button');
    check.type = 'button';
    check.className = 'item-check';
    check.setAttribute('aria-pressed', isDone ? 'true' : 'false');
    check.setAttribute('aria-label', (isDone ? '완료 해제: ' : '완료 처리: ') + item.title);
    var box = document.createElement('i');
    box.setAttribute('aria-hidden', 'true');
    box.appendChild(makeCheckSvg());
    check.appendChild(box);

    var body = document.createElement('button');
    body.type = 'button';
    body.className = 'item-body';
    var title = document.createElement('span');
    title.className = 'item-title';
    title.textContent = item.title;
    body.appendChild(title);

    function toggle() {
      item.done = !item.done;
      saveItem(item);
      render();
      if (item.done) {
        showToast('완료했어요 · ‘완료된 항목’에서 되돌릴 수 있어요');
        tossLog('todo_done', { cat: item.cat });
      } else {
        showToast('다시 남은 할 일로 옮겼어요');
        tossLog('todo_restore', { cat: item.cat });
      }
    }
    check.addEventListener('click', toggle);
    body.addEventListener('click', toggle);

    row.appendChild(check);
    row.appendChild(body);

    if (isDone) {
      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'del-btn';
      del.textContent = '삭제';
      del.setAttribute('aria-label', '삭제: ' + item.title);
      del.addEventListener('click', function () {
        storageRemove(item.key);
        render();
        showToast('삭제했어요');
        tossLog('todo_delete', { cat: item.cat });
      });
      row.appendChild(del);
    }

    return row;
  }

  function render() {
    var items = loadItems();
    var counts = { today: 0, week: 0, month: 0 };
    var doneCounts = { today: 0, week: 0, month: 0 };
    items.forEach(function (x) {
      if (x.done) doneCounts[x.cat]++; else counts[x.cat]++;
    });
    var totalActive = counts.today + counts.week + counts.month;

    $('badge-today').textContent = String(counts.today);
    $('badge-week').textContent = String(counts.week);
    $('badge-month').textContent = String(counts.month);

    $('todayDate').textContent = formatToday();
    $('headerLabel').textContent = CatLabel(currentCat);
    $('activeCount').textContent = String(counts[currentCat]);
    $('totalSummary').textContent = '전체 남은 할 일 ' + totalActive + '건';
    $('doneSummary').textContent = CATS[currentCat].short + ' 완료 ' + doneCounts[currentCat] + '건';
    $('addInput').placeholder = CATS[currentCat].placeholder;
    $('addLabel').textContent = CatLabel(currentCat) + ' 입력';
    $('addHint').textContent = CATS[currentCat].hint;
    $('listTitle').textContent = CatLabel(currentCat);

    var tabs = document.querySelectorAll('.tab-btn');
    for (var t = 0; t < tabs.length; t++) {
      var active = tabs[t].getAttribute('data-cat') === currentCat;
      tabs[t].classList.toggle('active', active);
      tabs[t].setAttribute('aria-selected', active ? 'true' : 'false');
      tabs[t].tabIndex = active ? 0 : -1;
    }
    var panel = $('activeList');
    panel.setAttribute('aria-labelledby', 'tab-' + currentCat);

    var catItems = items.filter(function (x) { return x.cat === currentCat; });
    var activeItems = catItems.filter(function (x) { return !x.done; });
    var doneItems = catItems.filter(function (x) { return x.done; });

    var activeEl = $('activeList');
    activeEl.innerHTML = '';
    if (activeItems.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'empty';
      var em = document.createElement('p');
      em.className = 'empty-emoji';
      em.setAttribute('aria-hidden', 'true');
      em.textContent = CATS[currentCat].emptyEmoji;
      var et = document.createElement('p');
      et.className = 'empty-title';
      et.textContent = CATS[currentCat].emptyTitle;
      var ed = document.createElement('p');
      ed.className = 'empty-desc';
      ed.textContent = CATS[currentCat].emptyDesc;
      empty.appendChild(em);
      empty.appendChild(et);
      empty.appendChild(ed);
      activeEl.appendChild(empty);
    } else {
      activeItems.forEach(function (item) { activeEl.appendChild(makeRow(item, false)); });
    }

    var doneSec = $('doneSection');
    var doneEl = $('doneList');
    if (doneItems.length === 0) {
      doneSec.hidden = true;
      doneEl.hidden = true;
      showDone = false;
      $('doneToggle').setAttribute('aria-expanded', 'false');
      doneEl.innerHTML = '';
    } else {
      doneSec.hidden = false;
      $('doneLabel').textContent = '완료된 항목 ' + doneItems.length + '건 (누르면 복원)';
      $('doneArrow').textContent = showDone ? '접기' : '보기';
      $('doneToggle').setAttribute('aria-expanded', showDone ? 'true' : 'false');
      doneEl.hidden = !showDone;
      doneEl.innerHTML = '';
      doneItems.forEach(function (item) { doneEl.appendChild(makeRow(item, true)); });
    }
  }

  function switchCat(cat) {
    if (!CATS[cat]) return;
    currentCat = cat;
    sessionSet(CAT_KEY, cat);
    render();
    tossLog('todo_tab', { cat: cat });
  }

  function buildShareText() {
    var items = loadItems().filter(function (x) { return !x.done; });
    var lines = ['[한눈에 할 일]'];
    CAT_ORDER.forEach(function (cat) {
      var list = items.filter(function (x) { return x.cat === cat; });
      if (list.length > 0) {
        lines.push('');
        lines.push(CatLabel(cat) + ' (' + list.length + '건)');
        list.forEach(function (x, idx) { lines.push((idx + 1) + '. ' + x.title); });
      }
    });
    if (lines.length === 1) {
      lines.push('남은 할 일이 없어요!');
    }
    return lines.join('\n');
  }

  var lastFocused = null;

  function openSheet(text) {
    var sheet = $('shareSheet');
    $('shareText').textContent = text;
    var dl = $('shareDownload');
    try {
      var blob = new Blob([text + '\n'], { type: 'text/plain;charset=utf-8' });
      if (dl.getAttribute('data-blob-url')) URL.revokeObjectURL(dl.getAttribute('data-blob-url'));
      var url = URL.createObjectURL(blob);
      dl.setAttribute('data-blob-url', url);
      dl.href = url;
    } catch (e) {
      dl.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(text);
    }
    lastFocused = document.activeElement;
    sheet.hidden = false;
    var closeBtn = $('sheetClose');
    if (closeBtn) closeBtn.focus();
  }

  function closeSheet() {
    var sheet = $('shareSheet');
    if (sheet.hidden) return;
    sheet.hidden = true;
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  function copyText(text) {
    function legacyCopy() {
      try {
        var pre = $('shareText');
        var range = document.createRange();
        range.selectNodeContents(pre);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        var ok = document.execCommand('copy');
        sel.removeAllRanges();
        return ok;
      } catch (e) { return false; }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () {
        return legacyCopy();
      });
    }
    return Promise.resolve(legacyCopy());
  }

  function init() {
    seedIfFirstVisit();

    var tabs = document.querySelectorAll('.tab-btn');
    for (var i = 0; i < tabs.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () { switchCat(btn.getAttribute('data-cat')); });
        btn.addEventListener('keydown', function (e) {
          var idx = CAT_ORDER.indexOf(btn.getAttribute('data-cat'));
          var next = -1;
          if (e.key === 'ArrowRight') next = (idx + 1) % CAT_ORDER.length;
          else if (e.key === 'ArrowLeft') next = (idx + CAT_ORDER.length - 1) % CAT_ORDER.length;
          else if (e.key === 'Home') next = 0;
          else if (e.key === 'End') next = CAT_ORDER.length - 1;
          if (next >= 0) {
            e.preventDefault();
            var target = document.querySelector('.tab-btn[data-cat="' + CAT_ORDER[next] + '"]');
            switchCat(CAT_ORDER[next]);
            if (target) target.focus();
          }
        });
      })(tabs[i]);
    }

    $('addForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = $('addInput');
      var text = input.value.replace(/\s+/g, ' ').trim();
      if (!text) {
        showToast('할 일을 먼저 적어 주세요');
        input.focus();
        return;
      }
      if (text.length > MAX_LEN) text = text.slice(0, MAX_LEN);
      var items = loadItems();
      var maxOrder = 0;
      items.forEach(function (x) { if (x.order > maxOrder) maxOrder = x.order; });
      var order = Math.max(Date.now(), maxOrder + 1);
      var key = PREFIX + order;
      var item = { key: key, cat: currentCat, title: text, done: false, order: order };
      saveItem(item);
      input.value = '';
      render();
      showToast(CatLabel(currentCat) + '에 추가했어요');
      tossLog('todo_add', { cat: currentCat });
      input.focus();
    });

    $('doneToggle').addEventListener('click', function () {
      showDone = !showDone;
      render();
    });

    $('shareBtn').addEventListener('click', function () {
      var text = buildShareText();
      tossLog('todo_share', { count: loadItems().filter(function (x) { return !x.done; }).length });
      if (navigator.share) {
        navigator.share({ title: '한눈에 할 일', text: text }).then(function () {
          showToast('공유했어요');
          return;
        }, function (err) {
          if (err && err.name === 'AbortError') return;
          openSheet(text);
        });
        return;
      }
      openSheet(text);
    });

    $('sheetClose').addEventListener('click', closeSheet);
    $('shareSheet').addEventListener('click', function (e) {
      if (e.target === this) closeSheet();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeSheet();
    });
    $('shareCopy').addEventListener('click', function () {
      copyText(buildShareText()).then(function (ok) {
        showToast(ok ? '복사했어요' : '복사가 안 되면 글을 길게 눌러 선택해 주세요');
      });
    });

    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
