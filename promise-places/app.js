/* 약속 한 방 — 약속 장소 저장 & 단톡방 공지 생성기 (100% 로컬 · 무료)
 * - 저장: localStorage (pr_room_v1_place_*, pr_room_v1_ev) · 현재 탭은 sessionStorage
 * - 웹: 카카오맵·네이버지도는 새 탭 링크 / 토스(data-platform="toss"): PP_TOSS.openMap(Device.openURL)
 * - 공유: 토스 Share.sendMessage → Web Share → 공유 시트(복사 · .txt 저장)
 */
(function () {
  'use strict';

  var PREFIX = 'pr_room_v1_place_';
  var EV_KEY = 'pr_room_v1_ev';
  var TAB_KEY = 'pr_room_v1_tab';
  var SEED_FLAG = 'pr_room_v1_seeded';
  var IS_TOSS = document.documentElement.getAttribute('data-platform') === 'toss';
  var TOSS = window.PP_TOSS || null;

  var DEFAULTS = [
    { key: PREFIX + 'seed_1', name: '광화문 조용한 한정식', cat: '식당', memo: '룸 예약 가능 · 어른 모임 추천', picked: true, order: 1 },
    { key: PREFIX + 'seed_2', name: '성수동 넓은 로스터리 카페', cat: '카페', memo: '좌석 넓음 · 대화하기 좋음', picked: true, order: 2 },
    { key: PREFIX + 'seed_3', name: '강남역 스터디 모임룸', cat: '모임공간', memo: '8인 테이블 · 화이트보드 구비', picked: false, order: 3 }
  ];

  var $ = function (id) { return document.getElementById(id); };
  var tabBtns = Array.prototype.slice.call(document.querySelectorAll('.tab-btn'));
  var panelPlaces = $('panelPlaces');
  var panelPlan = $('panelPlan');
  var badgePlaces = $('badgePlaces');
  var badgePicked = $('badgePicked');
  var listCount = $('listCount');
  var pickedHint = $('pickedHint');
  var placeList = $('placeList');
  var placeForm = $('placeForm');
  var pName = $('pName');
  var pCat = $('pCat');
  var pMemo = $('pMemo');
  var formMsg = $('formMsg');
  var evTitle = $('evTitle');
  var evDate1 = $('evDate1');
  var evDate2 = $('evDate2');
  var evNote = $('evNote');
  var previewBox = $('previewBox');
  var shareBtn = $('shareBtn');
  var shareSheet = $('shareSheet');
  var sheetText = $('sheetText');
  var sheetClose = $('sheetClose');
  var sheetCopy = $('sheetCopy');
  var sheetDl = $('sheetDl');
  var copyMsg = $('copyMsg');
  var toastEl = $('toast');

  var currentTab = 'places';
  var lastFocus = null;
  var dlUrl = null;
  var toastTimer = null;

  try {
    if (sessionStorage.getItem(TAB_KEY) === 'plan') currentTab = 'plan';
  } catch (e) { /* noop */ }

  function storeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function storeSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function storeDel(k) { try { localStorage.removeItem(k); } catch (e) { /* noop */ } }

  function track(name, params) {
    if (TOSS && typeof TOSS.log === 'function') {
      try { TOSS.log(name, params || {}); } catch (e) { /* noop */ }
    }
  }

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  function seedIfEmpty() {
    if (storeGet(SEED_FLAG) === '1') return;
    var has = false;
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(PREFIX) === 0) { has = true; break; }
      }
    } catch (e) { return; }
    if (!has) {
      DEFAULTS.forEach(function (p) { storeSet(p.key, JSON.stringify(p)); });
    }
    storeSet(SEED_FLAG, '1');
  }

  function loadPlaces() {
    var arr = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k.indexOf(PREFIX) !== 0) continue;
        try {
          var obj = JSON.parse(localStorage.getItem(k));
          if (obj && typeof obj.name === 'string' && obj.name) {
            obj.key = k;
            arr.push(obj);
          }
        } catch (e) { /* skip broken entries */ }
      }
    } catch (e) { /* storage unavailable */ }
    arr.sort(function (a, b) {
      return (Number(a.order) || 9999999999999) - (Number(b.order) || 9999999999999);
    });
    return arr;
  }

  function loadEv() {
    try {
      var ev = JSON.parse(storeGet(EV_KEY) || '{}');
      return ev && typeof ev === 'object' ? ev : {};
    } catch (e) { return {}; }
  }

  function saveEv() {
    var ev = {
      title: evTitle.value.trim(),
      date1: evDate1.value.trim(),
      date2: evDate2.value.trim(),
      note: evNote.value.trim()
    };
    storeSet(EV_KEY, JSON.stringify(ev));
    return ev;
  }

  function mapUrls(name) {
    var q = encodeURIComponent(name);
    return {
      kakao: 'https://map.kakao.com/link/search/' + q,
      naver: 'https://map.naver.com/p/search/' + q
    };
  }

  function buildNotice(places, ev) {
    ev = ev || {};
    var title = (ev.title || '').trim() || '우리 모임 약속 안내';
    var picked = places.filter(function (p) { return p.picked; });
    var lines = ['📌 [' + title + ']'];
    if (ev.date1 || ev.date2) {
      lines.push('');
      lines.push('🗓️ 후보 날짜 · 시간');
      if (ev.date1) lines.push('1) ' + ev.date1);
      if (ev.date2) lines.push('2) ' + ev.date2);
    }
    lines.push('');
    lines.push('📍 장소 후보 (' + picked.length + '곳)');
    if (picked.length === 0) {
      lines.push('- 저장한 장소에서 후보를 담아 주세요');
    } else {
      picked.forEach(function (p, i) {
        lines.push((i + 1) + '. ' + p.name + ' (' + (p.cat || '장소') + ')' + (p.memo ? ' · ' + p.memo : ''));
        lines.push('   지도: ' + mapUrls(p.name).kakao);
      });
    }
    if (ev.note) {
      lines.push('');
      lines.push('💬 안내: ' + ev.note);
    }
    lines.push('');
    lines.push('👉 가능한 날짜와 선호 장소 번호를 답장으로 남겨 주세요!');
    return lines.join('\n');
  }

  function openMap(url, mapId, placeName) {
    if (!/^https:\/\//i.test(url)) return;
    track('pp_map_open', { map: mapId });
    if (IS_TOSS && TOSS && typeof TOSS.openMap === 'function') {
      Promise.resolve(TOSS.openMap(url, mapId, placeName)).then(function (ok) {
        if (!ok) showToast('지도를 열지 못했어요. 장소 이름을 복사해 검색해 보세요.');
      }).catch(function () { /* noop */ });
      return;
    }
    try {
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (e) { /* noop */ }
  }

  function buildPlaceItem(p) {
    var box = document.createElement('article');
    box.className = 'place-item' + (p.picked ? ' is-picked' : '');
    box.setAttribute('data-key', p.key);
    box.setAttribute('data-name', p.name);
    box.setAttribute('data-picked', p.picked ? '1' : '0');

    var top = document.createElement('div');
    top.className = 'place-top';
    var nm = document.createElement('div');
    nm.className = 'place-name';
    nm.textContent = p.name;
    var ct = document.createElement('span');
    ct.className = 'place-cat';
    ct.textContent = p.cat || '장소';
    top.appendChild(nm);
    top.appendChild(ct);
    box.appendChild(top);

    if (p.memo) {
      var mm = document.createElement('p');
      mm.className = 'place-memo';
      mm.textContent = p.memo;
      box.appendChild(mm);
    }

    var acts = document.createElement('div');
    acts.className = 'place-actions';

    var pickBtn = document.createElement('button');
    pickBtn.type = 'button';
    pickBtn.className = 'chip-btn pick-btn' + (p.picked ? ' picked' : '');
    pickBtn.setAttribute('data-action', 'pick');
    pickBtn.setAttribute('aria-pressed', p.picked ? 'true' : 'false');
    pickBtn.textContent = p.picked ? '✓ 후보 담김' : '+ 약속 후보 담기';
    pickBtn.addEventListener('click', function () {
      p.picked = !p.picked;
      storeSet(p.key, JSON.stringify(p));
      track('pp_pick', { on: p.picked ? '1' : '0' });
      render();
    });
    acts.appendChild(pickBtn);

    var urls = mapUrls(p.name);
    [['kakao', '카카오맵', urls.kakao], ['naver', '네이버지도', urls.naver]].forEach(function (m) {
      var mapId = m[0], label = m[1], url = m[2];
      if (IS_TOSS) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'chip-link map-btn';
        btn.setAttribute('data-map-open', mapId);
        btn.setAttribute('data-map-url', url);
        btn.setAttribute('aria-label', label + '에서 ' + p.name + ' 검색');
        btn.textContent = label;
        btn.addEventListener('click', function () { openMap(url, mapId, p.name); });
        acts.appendChild(btn);
      } else {
        var a = document.createElement('a');
        a.className = 'chip-link';
        a.setAttribute('data-map', mapId);
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.setAttribute('aria-label', label + '에서 ' + p.name + ' 검색 (새 탭)');
        a.textContent = label;
        acts.appendChild(a);
      }
    });

    var delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'chip-btn del';
    delBtn.setAttribute('data-action', 'delete');
    delBtn.setAttribute('aria-label', p.name + ' 삭제');
    delBtn.textContent = '삭제';
    delBtn.addEventListener('click', function () {
      storeDel(p.key);
      track('pp_place_del', {});
      render();
      showToast('「' + p.name + '」을(를) 삭제했어요.');
    });
    acts.appendChild(delBtn);

    box.appendChild(acts);
    return box;
  }

  function setVal(input, v) {
    if (input.value !== v) input.value = v;
  }

  function render() {
    var places = loadPlaces();
    var pickedCount = places.filter(function (p) { return p.picked; }).length;

    badgePlaces.textContent = String(places.length);
    badgePicked.textContent = String(pickedCount);
    listCount.textContent = places.length + '곳 · 지도 바로 연결';
    pickedHint.textContent = '후보 ' + pickedCount + '곳';

    tabBtns.forEach(function (b) {
      var on = b.getAttribute('data-tab') === currentTab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
    panelPlaces.hidden = currentTab !== 'places';
    panelPlan.hidden = currentTab !== 'plan';

    placeList.innerHTML = '';
    if (places.length === 0) {
      var em = document.createElement('p');
      em.className = 'empty';
      em.id = 'placeEmpty';
      em.textContent = '아직 저장한 장소가 없어요. 위에서 첫 장소를 추가해 보세요!';
      placeList.appendChild(em);
    } else {
      places.forEach(function (p) { placeList.appendChild(buildPlaceItem(p)); });
    }

    var ev = loadEv();
    setVal(evTitle, ev.title || '');
    setVal(evDate1, ev.date1 || '');
    setVal(evDate2, ev.date2 || '');
    setVal(evNote, ev.note || '');
    previewBox.textContent = buildNotice(places, ev);
  }

  function setTab(tab) {
    currentTab = tab === 'plan' ? 'plan' : 'places';
    try { sessionStorage.setItem(TAB_KEY, currentTab); } catch (e) { /* noop */ }
    render();
  }

  tabBtns.forEach(function (b, i) {
    b.addEventListener('click', function () { setTab(b.getAttribute('data-tab')); });
    b.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = tabBtns[(i + 1) % tabBtns.length];
      else if (e.key === 'ArrowLeft') next = tabBtns[(i - 1 + tabBtns.length) % tabBtns.length];
      else if (e.key === 'Home') next = tabBtns[0];
      else if (e.key === 'End') next = tabBtns[tabBtns.length - 1];
      if (next) {
        e.preventDefault();
        setTab(next.getAttribute('data-tab'));
        next.focus();
      }
    });
  });

  placeForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = pName.value.trim().replace(/\s+/g, ' ');
    formMsg.classList.remove('err');
    if (!name) {
      formMsg.classList.add('err');
      formMsg.textContent = '장소 이름을 먼저 적어 주세요.';
      pName.focus();
      return;
    }
    var existing = loadPlaces().filter(function (p) { return p.name === name; });
    if (existing.length > 0) {
      formMsg.classList.add('err');
      formMsg.textContent = '이미 저장한 장소예요. 아래 목록에서 확인해 주세요.';
      pName.focus();
      return;
    }
    var now = Date.now();
    var item = {
      key: PREFIX + now,
      name: name,
      cat: pCat.value,
      memo: pMemo.value.trim(),
      picked: true,
      order: now
    };
    if (!storeSet(item.key, JSON.stringify(item))) {
      formMsg.classList.add('err');
      formMsg.textContent = '지금 브라우저에는 저장할 수 없어요. 저장 공간을 확인해 주세요.';
      return;
    }
    pName.value = '';
    pMemo.value = '';
    pCat.value = '식당';
    formMsg.textContent = '「' + name + '」 저장했어요. 약속 후보로 담아 뒀어요.';
    track('pp_place_add', { cat: item.cat });
    render();
  });

  pName.addEventListener('input', function () {
    if (formMsg.classList.contains('err')) {
      formMsg.classList.remove('err');
      formMsg.textContent = '';
    }
  });

  [evTitle, evDate1, evDate2, evNote].forEach(function (input) {
    input.addEventListener('input', function () {
      var ev = saveEv();
      previewBox.textContent = buildNotice(loadPlaces(), ev);
      if (currentTab !== 'plan') { /* preview updates anyway */ }
    });
  });

  /* ---------- 공유 시트 ---------- */
  function openSheet(text) {
    sheetText.textContent = text;
    if (sheetDl) {
      try {
        if (dlUrl) URL.revokeObjectURL(dlUrl);
        dlUrl = URL.createObjectURL(new Blob([text + '\n'], { type: 'text/plain;charset=utf-8' }));
        sheetDl.href = dlUrl;
        sheetDl.setAttribute('download', '약속-한-방-공지.txt');
      } catch (e) { /* noop */ }
    }
    copyMsg.textContent = '';
    copyMsg.classList.remove('ok');
    shareSheet.classList.add('open');
    shareSheet.setAttribute('aria-hidden', 'false');
    lastFocus = document.activeElement;
    try { sheetClose.focus(); } catch (e) { /* noop */ }
  }

  function closeSheet() {
    shareSheet.classList.remove('open');
    shareSheet.setAttribute('aria-hidden', 'true');
    if (lastFocus && typeof lastFocus.focus === 'function') {
      try { lastFocus.focus(); } catch (e) { /* noop */ }
    }
  }

  shareSheet.addEventListener('click', function (e) {
    if (e.target === shareSheet) closeSheet();
  });
  sheetClose.addEventListener('click', closeSheet);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && shareSheet.classList.contains('open')) closeSheet();
  });

  async function copyText(text) {
    var ok = false;
    if (TOSS && typeof TOSS.copy === 'function') {
      try { ok = await TOSS.copy(text); } catch (e) { ok = false; }
    }
    if (!ok && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { ok = false; }
    }
    if (!ok) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '0';
        ta.style.left = '0';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (e) { ok = false; }
    }
    return ok;
  }

  sheetCopy.addEventListener('click', async function () {
    var text = buildNotice(loadPlaces(), loadEv());
    var ok = await copyText(text);
    copyMsg.classList.toggle('ok', ok);
    copyMsg.textContent = ok
      ? '복사됐어요. 단톡방에 붙여넣어 보세요.'
      : '자동 복사가 막혔어요. 위 글을 길게 눌러 직접 복사해 주세요.';
    track('pp_copy', { ok: ok ? '1' : '0' });
  });

  shareBtn.addEventListener('click', async function () {
    var text = buildNotice(loadPlaces(), loadEv());
    track('pp_share_click', { tab: currentTab });

    if (IS_TOSS && TOSS && typeof TOSS.share === 'function') {
      var tossed = false;
      try { tossed = await TOSS.share('약속 한 방 공지', text); } catch (e) { tossed = false; }
      if (tossed) {
        showToast('공유 창을 열었어요.');
        return;
      }
      openSheet(text);
      return;
    }

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: '약속 한 방 공지', text: text });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }
    openSheet(text);
  });

  seedIfEmpty();
  render();
})();
