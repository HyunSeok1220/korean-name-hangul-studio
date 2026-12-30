/* ==========================================================================
   똑똑한 쇼핑 비서 — 장보기 체크리스트 · 예상 합계 · 100g/1개당 단위가격 비교
   저장: 이 브라우저의 localStorage에만 (서버 전송 0 · 광고 0 · 로그인 0)
   ========================================================================== */
(function () {
  'use strict';

  var PREFIX = 'shop_v1_';
  var SEED_KEY = 'shop_v1_seeded';
  var TAB_KEY = 'shop_tab';
  var MAX_LEN = 60;
  var TAB_ORDER = ['list', 'compare'];

  var CATS = ['생필품', '식료품', '의류·잡화', '가전·디지털', '기타'];

  var DEFAULTS = [
    { name: '생수 2L 12병', cat: '생필품', price: 8900 },
    { name: '무항생제 계란 30구', cat: '식료품', price: 7500 },
    { name: '주방 세제 리필 1L', cat: '생필품', price: 4900 }
  ];

  var $ = function (id) { return document.getElementById(id); };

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

  var currentTab = sessionGet(TAB_KEY) || 'list';
  if (TAB_ORDER.indexOf(currentTab) < 0) currentTab = 'list';
  var toastTimer = null;

  function tossLog(name, params) {
    try {
      if (window.SHOPPING_TOSS && typeof window.SHOPPING_TOSS.log === 'function') {
        window.SHOPPING_TOSS.log(name, params || {});
      }
    } catch (e) { /* 로그 실패는 앱 동작에 영향을 주지 않아요. */ }
  }

  function formatWon(n) {
    var v = Number(n);
    if (!isFinite(v)) v = 0;
    return Math.round(v).toLocaleString('ko-KR');
  }

  function normCat(cat) {
    return CATS.indexOf(cat) >= 0 ? cat : '기타';
  }

  /* ── 저장 ─────────────────────────────────────────────── */
  function seedIfFirstVisit() {
    if (storageGet(SEED_KEY) === '1') return;
    if (storageGet(PREFIX + '1') !== null) {
      storageSet(SEED_KEY, '1');
      return;
    }
    DEFAULTS.forEach(function (d, i) {
      var key = PREFIX + (i + 1);
      storageSet(key, JSON.stringify({
        key: key, name: d.name, cat: d.cat, price: d.price, done: false, order: i + 1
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
          if (obj && typeof obj.name === 'string' && obj.name.trim()) {
            obj.key = k;
            obj.name = obj.name.trim();
            obj.cat = normCat(obj.cat);
            obj.price = Math.max(0, Math.round(Number(obj.price) || 0));
            obj.done = !!obj.done;
            items.push(obj);
          }
        } catch (e) { /* 항목이 아닌 값은 건너뜁니다. */ }
      }
    } catch (e) {}
    items.sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    return items;
  }

  function saveItem(item) {
    storageSet(item.key, JSON.stringify({
      key: item.key, name: item.name, cat: item.cat, price: item.price, done: !!item.done, order: item.order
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

  /* ── 단위가격 비교 계산 ───────────────────────────────── */
  function unitMeta(unit) {
    if (unit === 'ml') return { per: 100, label: '100ml당', short: '/100ml' };
    if (unit === '개') return { per: 1, label: '1개당', short: '/개' };
    return { per: 100, label: '100g당', short: '/100g' };
  }

  function unitValue(price, qty, unit) {
    return (price / qty) * unitMeta(unit).per;
  }

  function formatUnitPrice(v) {
    if (!isFinite(v)) return '-';
    var r = Math.round(v * 10) / 10;
    if (Math.abs(r - Math.round(r)) < 1e-9) return Math.round(r).toLocaleString('ko-KR') + '원';
    return r.toLocaleString('ko-KR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '원';
  }

  function setCmpState(cls, verdict, detail) {
    var box = $('cmpResult');
    box.className = 'cmp-result' + (cls ? ' ' + cls : '');
    $('cmpVerdict').textContent = verdict;
    $('cmpDetail').textContent = detail || '';
  }

  function hideBars() {
    $('cmpBars').hidden = true;
    $('barFillA').style.width = '0%';
    $('barFillB').style.width = '0%';
  }

  function calcCompare() {
    var ap = Number($('aPrice').value);
    var aq = Number($('aQty').value);
    var bp = Number($('bPrice').value);
    var bq = Number($('bQty').value);
    var au = $('aUnit').value;
    var bu = $('bUnit').value;

    if (!(ap > 0) || !(aq > 0) || !(bp > 0) || !(bq > 0) ||
        !isFinite(ap) || !isFinite(aq) || !isFinite(bp) || !isFinite(bq)) {
      setCmpState('is-muted', '가격과 용량(또는 개수)을 모두 입력하면 바로 비교해 드려요.', '');
      hideBars();
      return;
    }

    if (au !== bu) {
      setCmpState('is-muted', '단위를 맞춰 주세요',
        'A 단위 ' + au + ' · B 단위 ' + bu + ' — 같은 단위(g · ml · 개)로 골라야 정확히 비교돼요.');
      hideBars();
      return;
    }

    var meta = unitMeta(au);
    var ua = unitValue(ap, aq, au);
    var ub = unitValue(bp, bq, bu);
    var hi = Math.max(ua, ub);
    var lo = Math.min(ua, ub);

    var bars = $('cmpBars');
    var labelA = $('aName').value.trim() || '상품 A';
    var labelB = $('bName').value.trim() || '상품 B';
    $('barLabelA').textContent = labelA;
    $('barLabelB').textContent = labelB;
    $('barPriceA').textContent = meta.label + ' ' + formatUnitPrice(ua);
    $('barPriceB').textContent = meta.label + ' ' + formatUnitPrice(ub);
    $('barFillA').style.width = Math.max(8, (ua / hi) * 100).toFixed(1) + '%';
    $('barFillB').style.width = Math.max(8, (ub / hi) * 100).toFixed(1) + '%';

    if (Math.abs(ua - ub) <= 1e-9 * Math.max(1, hi)) {
      setCmpState('is-muted', '두 상품의 단위 가격이 같아요', meta.label + ' ' + formatUnitPrice(ua) + '으로 똑같아요.');
      $('barFillA').className = 'cmp-bar-fill';
      $('barFillB').className = 'cmp-bar-fill';
      bars.hidden = false;
      return;
    }

    var aCheaper = ua < ub;
    var pct = ((hi - lo) / hi) * 100;
    setCmpState(aCheaper ? 'is-a' : 'is-b',
      '상품 ' + (aCheaper ? 'A' : 'B') + '가 ' + pct.toFixed(1) + '% 더 저렴해요!',
      'A ' + meta.label + ' ' + formatUnitPrice(ua) + ' · B ' + meta.label + ' ' + formatUnitPrice(ub));
    $('barFillA').className = 'cmp-bar-fill ' + (aCheaper ? 'cheap' : 'dear');
    $('barFillB').className = 'cmp-bar-fill ' + (aCheaper ? 'dear' : 'cheap');
    bars.hidden = false;
  }

  /* ── 목록 렌더 ─────────────────────────────────────────── */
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

  function makeRow(item) {
    var row = document.createElement('div');
    row.className = 'item' + (item.done ? ' done' : '');
    row.setAttribute('data-key', item.key);
    row.setAttribute('role', 'listitem');

    var check = document.createElement('button');
    check.type = 'button';
    check.className = 'item-check';
    check.setAttribute('aria-pressed', item.done ? 'true' : 'false');
    check.setAttribute('aria-label', (item.done ? '완료 해제: ' : '구매 완료: ') + item.name);
    var box = document.createElement('i');
    box.setAttribute('aria-hidden', 'true');
    box.appendChild(makeCheckSvg());
    check.appendChild(box);

    var body = document.createElement('button');
    body.type = 'button';
    body.className = 'item-body';
    var title = document.createElement('span');
    title.className = 'item-title';
    title.textContent = item.name;
    var meta = document.createElement('span');
    meta.className = 'item-meta';
    meta.textContent = item.cat + ' · ' + (item.price ? formatWon(item.price) + '원' : '가격 미입력');
    body.appendChild(title);
    body.appendChild(meta);

    function toggle() {
      item.done = !item.done;
      saveItem(item);
      render();
      if (item.done) {
        showToast('구매 완료로 체크했어요 · 합계에서 뺐어요');
        tossLog('shop_done', { cat: item.cat });
      } else {
        showToast('남은 품목으로 되돌렸어요');
        tossLog('shop_restore', { cat: item.cat });
      }
    }
    check.addEventListener('click', toggle);
    body.addEventListener('click', toggle);

    row.appendChild(check);
    row.appendChild(body);

    var del = document.createElement('button');
    del.type = 'button';
    del.className = 'del-btn';
    del.textContent = '삭제';
    del.setAttribute('aria-label', '삭제: ' + item.name);
    del.addEventListener('click', function () {
      storageRemove(item.key);
      render();
      showToast('삭제했어요');
      tossLog('shop_delete', { cat: item.cat });
    });
    row.appendChild(del);

    return row;
  }

  function render() {
    var items = loadItems();
    var left = items.filter(function (x) { return !x.done; });
    var done = items.filter(function (x) { return x.done; });
    var sum = left.reduce(function (acc, x) { return acc + (Number(x.price) || 0); }, 0);

    $('todayDate').textContent = formatToday();
    $('leftSum').textContent = formatWon(sum);
    $('countSub').textContent = '남은 품목 ' + left.length + '건 · 완료 ' + done.length + '건';
    $('totalSub').textContent = '전체 품목 ' + items.length + '건';

    var tabs = document.querySelectorAll('.tab-btn');
    for (var t = 0; t < tabs.length; t++) {
      var active = tabs[t].getAttribute('data-tab') === currentTab;
      tabs[t].classList.toggle('active', active);
      tabs[t].setAttribute('aria-selected', active ? 'true' : 'false');
      tabs[t].tabIndex = active ? 0 : -1;
    }
    $('panelList').hidden = currentTab !== 'list';
    $('panelCompare').hidden = currentTab !== 'compare';

    var listEl = $('itemList');
    listEl.innerHTML = '';
    if (items.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'empty';
      var em = document.createElement('p');
      em.className = 'empty-emoji';
      em.setAttribute('aria-hidden', 'true');
      em.textContent = '🛒';
      var et = document.createElement('p');
      et.className = 'empty-title';
      et.textContent = '장바구니가 비었어요.';
      var ed = document.createElement('p');
      ed.className = 'empty-desc';
      ed.textContent = '위 칸에 살 물건을 적어 담아 보세요.';
      empty.appendChild(em);
      empty.appendChild(et);
      empty.appendChild(ed);
      listEl.appendChild(empty);
    } else {
      left.concat(done).forEach(function (item) { listEl.appendChild(makeRow(item)); });
    }

    calcCompare();
  }

  function switchTab(tab) {
    if (TAB_ORDER.indexOf(tab) < 0) return;
    currentTab = tab;
    sessionSet(TAB_KEY, tab);
    render();
    tossLog('shop_tab', { tab: tab });
  }

  /* ── 공유 · 복사 · 저장 ───────────────────────────────── */
  function buildShareText() {
    var items = loadItems();
    var left = items.filter(function (x) { return !x.done; });
    var done = items.filter(function (x) { return x.done; });
    var sum = left.reduce(function (acc, x) { return acc + (Number(x.price) || 0); }, 0);
    var lines = ['🛒 [오늘 장보기 목록]'];
    if (left.length === 0) {
      lines.push('남은 품목이 없어요.');
    } else {
      left.forEach(function (x, i) {
        lines.push((i + 1) + '. ' + x.name + ' (' + x.cat + ')' + (x.price ? ' - ' + formatWon(x.price) + '원' : ''));
      });
    }
    lines.push('');
    lines.push('예상 합계: ' + formatWon(sum) + '원');
    if (done.length > 0) {
      lines.push('(구매 완료 ' + done.length + '건은 합계에서 빠져 있어요)');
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
        btn.addEventListener('click', function () { switchTab(btn.getAttribute('data-tab')); });
        btn.addEventListener('keydown', function (e) {
          var idx = TAB_ORDER.indexOf(btn.getAttribute('data-tab'));
          var next = -1;
          if (e.key === 'ArrowRight') next = (idx + 1) % TAB_ORDER.length;
          else if (e.key === 'ArrowLeft') next = (idx + TAB_ORDER.length - 1) % TAB_ORDER.length;
          else if (e.key === 'Home') next = 0;
          else if (e.key === 'End') next = TAB_ORDER.length - 1;
          if (next >= 0) {
            e.preventDefault();
            var target = document.querySelector('.tab-btn[data-tab="' + TAB_ORDER[next] + '"]');
            switchTab(TAB_ORDER[next]);
            if (target) target.focus();
          }
        });
      })(tabs[i]);
    }

    $('addForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = $('iName');
      var name = input.value.replace(/\s+/g, ' ').trim();
      if (!name) {
        showToast('품목명을 먼저 적어 주세요');
        input.focus();
        return;
      }
      if (name.length > MAX_LEN) name = name.slice(0, MAX_LEN);
      var rawPrice = Number($('iPrice').value);
      var price = (isFinite(rawPrice) && rawPrice > 0) ? Math.round(rawPrice) : 0;
      var cat = normCat($('iCat').value);

      var items = loadItems();
      var maxOrder = 0;
      items.forEach(function (x) { if (x.order > maxOrder) maxOrder = x.order; });
      var order = Math.max(Date.now(), maxOrder + 1);
      var key = PREFIX + order;
      saveItem({ key: key, name: name, cat: cat, price: price, done: false, order: order });

      input.value = '';
      $('iPrice').value = '';
      render();
      showToast('장보기 목록에 담았어요');
      tossLog('shop_add', { cat: cat });
      input.focus();
    });

    ['aPrice', 'aQty', 'bPrice', 'bQty', 'aName', 'bName'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', calcCompare);
    });
    ['aUnit', 'bUnit'].forEach(function (id) {
      var el = $(id);
      if (el) { el.addEventListener('change', calcCompare); el.addEventListener('input', calcCompare); }
    });

    $('shareBtn').addEventListener('click', function () {
      var text = buildShareText();
      var leftCount = loadItems().filter(function (x) { return !x.done; }).length;
      tossLog('shop_share', { count: leftCount });
      if (navigator.share) {
        navigator.share({ title: '장보기 목록', text: text }).then(function () {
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
