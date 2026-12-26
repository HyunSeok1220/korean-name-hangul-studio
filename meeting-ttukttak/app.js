/* ============================================================
   회의뚝딱 v2.0.1 — 기존 버전 복원
   · 메모 → 01 핵심 결정사항 · 02 약속 To-Do · 03 타임스케줄 · 정리 못한 줄
   · 참석자 · 명함 · 녹음하며 받아쓰기 · 요약 카드(페이퍼/잉크/민트)
   · localStorage 기기 저장 · 서버 전송 0 · 로그인·광고·결제 0
   ============================================================ */
(function () {
  'use strict';

  var FONT = "'Pretendard', -apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";
  var DAY_KO = ['일', '월', '화', '수', '목', '금', '토'];
  var TAB_IDS = ['list', 'organize', 'card', 'settings'];

  /* ============================================================
     유틸
     ============================================================ */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var _uidSeq = 0;
  function uid(prefix) {
    _uidSeq += 1;
    return (prefix || 'i') + '_' + Date.now().toString(36) + _uidSeq.toString(36) + Math.random().toString(36).slice(2, 6);
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function todayDate() { var d = new Date(); d.setHours(0, 0, 0, 0); return d; }
  function todayISO() { return toISO(todayDate()); }
  function parseISO(iso) {
    var p = String(iso || '').split('-').map(Number);
    if (p.length < 3 || !p[0] || !p[1] || !p[2]) return todayDate();
    var d = new Date(p[0], p[1] - 1, p[2]);
    d.setHours(0, 0, 0, 0);
    return d;
  }
  function toISO(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function fmtFull(iso) {
    var d = parseISO(iso);
    return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + ' (' + DAY_KO[d.getDay()] + ')';
  }
  function fmtShort(iso) {
    var d = parseISO(iso);
    return (d.getMonth() + 1) + '.' + d.getDate() + ' (' + DAY_KO[d.getDay()] + ')';
  }
  function fmtMonthDay(iso) {
    var d = parseISO(iso);
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DAY_KO[d.getDay()] + ')';
  }
  function dayDiff(iso) {
    return Math.round((parseISO(iso).getTime() - todayDate().getTime()) / 86400000);
  }
  function ddayLabel(iso) {
    var n = dayDiff(iso);
    if (n === 0) return 'D-DAY';
    if (n > 0) return 'D-' + n;
    return 'D+' + (-n);
  }
  function ddayClass(iso) {
    var n = dayDiff(iso);
    return n < 0 ? ' is-over' : (n === 0 ? ' is-today' : '');
  }
  function fmtTime(t) {
    if (!t) return null;
    var p = String(t).split(':');
    var h = parseInt(p[0], 10), mi = parseInt(p[1] || '0', 10);
    if (isNaN(h)) return null;
    var ampm = h < 12 ? '오전' : (h === 12 ? '정오' : '오후');
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return { hhmm: h12 + ':' + pad2(mi), ampm: ampm, raw: pad2(h) + ':' + pad2(mi) };
  }
  function fmtDur(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60);
  }
  function cleanText(s) {
    return String(s == null ? '' : s)
      .replace(/\s+/g, ' ')
      .replace(/^[\s,·•●\-–—:]+/, '')
      .replace(/[\s,·•\-–—:]+$/, '')
      .replace(/[.。]+$/, '')
      .replace(/[\s,·•\-–—:]+$/, '')
      .trim();
  }
  function blobToDataURL(blob) {
    return new Promise(function (resolve) {
      try {
        var r = new FileReader();
        r.onload = function () { resolve(String(r.result || '')); };
        r.onerror = function () { resolve(''); };
        r.readAsDataURL(blob);
      } catch (e) { resolve(''); }
    });
  }
  function readImageFile(file, done) {
    if (!file) return;
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        try {
          var maxSide = 900;
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          if (w > maxSide || h > maxSide) {
            var r = Math.min(maxSide / w, maxSide / h);
            w = Math.max(1, Math.round(w * r)); h = Math.max(1, Math.round(h * r));
          }
          var c = document.createElement('canvas');
          c.width = w; c.height = h;
          var ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          done(c.toDataURL('image/jpeg', 0.82));
        } catch (e) { done(String(fr.result || '')); }
      };
      img.onerror = function () { toast('이미지를 열 수 없어요'); };
      img.src = String(fr.result || '');
    };
    fr.onerror = function () { toast('파일을 읽을 수 없어요'); };
    fr.readAsDataURL(file);
  }
  function readAudioDuration(dataUrl, cb) {
    try {
      var a = new Audio();
      var done = false;
      var fin = function (v) { if (!done) { done = true; cb(v); } };
      a.preload = 'metadata';
      a.onloadedmetadata = function () { fin(isFinite(a.duration) ? Math.round(a.duration) : 0); };
      a.onerror = function () { fin(0); };
      setTimeout(function () { fin(0); }, 1800);
      a.src = dataUrl;
    } catch (e) { cb(0); }
  }

  /* ============================================================
     아이콘
     ============================================================ */
  function svg(inner, size) {
    return '<svg viewBox="0 0 24 24" width="' + (size || 20) + '" height="' + (size || 20) + '" aria-hidden="true">' + inner + '</svg>';
  }
  var IC = {
    pencil: svg('<path d="M4.6 19.4l.9-4.1L16.1 4.7a1.6 1.6 0 0 1 2.3 0l.9.9a1.6 1.6 0 0 1 0 2.3L8.7 18.5l-4.1.9Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14.5 6.3l3.2 3.2" fill="none" stroke="currentColor" stroke-width="1.7"/>', 21),
    pencilSm: svg('<path d="M4.8 19.2l.8-3.8L15.9 5.1a1.5 1.5 0 0 1 2.1 0l.9.9a1.5 1.5 0 0 1 0 2.1L8.6 18.4l-3.8.8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14.4 6.6l3 3" fill="none" stroke="currentColor" stroke-width="1.7"/>', 19),
    check: svg('<path d="M5.2 12.6l4.2 4.2L18.9 7.6" fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>', 17),
    mic: svg('<rect x="9" y="3.4" width="6" height="10" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M5.5 11.3a6.5 6.5 0 0 0 13 0M12 17.8v2.7M9.2 20.5h5.6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>', 17),
    camera: svg('<path d="M3.8 8.4h3.4L8.4 6.5h7.2l1.2 1.9h3.4v10.2H3.8V8.4Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="13.4" r="2.6" fill="none" stroke="currentColor" stroke-width="1.6"/>', 15),
    personPlus: svg('<circle cx="10" cy="8.2" r="3.3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.8 19.4c.6-3 3-4.8 6.2-4.8 1.3 0 2.5.3 3.5.9M18.4 13.4v5M15.9 15.9h5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>', 18),
    sparkle: svg('<path d="M11 4l1.6 4.4L17 10l-4.4 1.6L11 16l-1.6-4.4L5 10l4.4-1.6L11 4ZM18.4 14.6l.6 1.7 1.7.6-1.7.6-.6 1.7-.6-1.7-1.7-.6 1.7-.6.6-1.7Z" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>', 16),
    card: svg('<rect x="4.5" y="4" width="15" height="16" rx="3.2" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8.3 9h7.4M8.3 12.4h4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="15.4" cy="15.4" r="1.5" fill="currentColor"/>', 22),
    download: svg('<path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19.5h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>', 22),
    share: svg('<path d="M12 15V4.5m0 0L8 8.5m4-4l4 4M5.5 12.5v5.5a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-5.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>', 21),
    play: svg('<path d="M8.5 5.8v12.4L18.5 12 8.5 5.8Z" fill="currentColor"/>', 16),
    pause: svg('<path d="M8.2 5.8v12.4M15.8 5.8v12.4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>', 16),
    x: svg('<path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>', 18),
    chev: svg('<path d="M9.5 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>', 17),
    copy: svg('<rect x="8" y="8" width="11" height="12" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M16 5.5H6.8A1.8 1.8 0 0 0 5 7.3v9" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>', 19),
    trash: svg('<path d="M5 7h14M9.5 7V4.8h5V7M7 7l.8 12h8.4L17 7M10 11v5M14 11v5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>', 19),
    image: svg('<rect x="3.5" y="4.5" width="17" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="8.6" cy="9.4" r="1.5" fill="currentColor"/><path d="M4.5 17l5-4.6 3.2 3 2.5-2.3 4.3 4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>', 19),
    plus: svg('<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>', 18),
    doc: svg('<path d="M7 3.8h7.4L18.5 8v12.2H7V3.8Z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M14 4v4.4h4.4M9.6 12h5.6M9.6 15.4h4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>', 18)
  };

  /* ============================================================
     저장소 & 상태
     ============================================================ */
  var LS = null;
  try { LS = window.localStorage; } catch (e) { LS = null; }
  var K = {
    list: 'mt.list',
    active: 'mt.active',
    settings: 'mt.settings',
    meta: function (id) { return 'mt.m.' + id + '.meta'; },
    memo: function (id) { return 'mt.m.' + id + '.memo'; },
    people: function (id) { return 'mt.m.' + id + '.participants'; },
    decisions: function (id) { return 'mt.m.' + id + '.decisions'; },
    todos: function (id) { return 'mt.m.' + id + '.todos'; },
    schedules: function (id) { return 'mt.m.' + id + '.schedules'; },
    loose: function (id) { return 'mt.m.' + id + '.loose'; },
    images: function (id) { return 'mt.m.' + id + '.images'; },
    audios: function (id) { return 'mt.m.' + id + '.audios'; }
  };
  function lsGet(key, fallback) {
    if (!LS) return fallback;
    try {
      var v = LS.getItem(key);
      return v == null ? fallback : JSON.parse(v);
    } catch (e) { return fallback; }
  }
  function lsSet(key, value) {
    if (!LS) { return false; }
    try { LS.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { toast('기기 저장 공간이 부족해 저장하지 못했어요. 사진·오디오를 줄여 주세요.'); return false; }
  }
  function lsDel(key) { if (!LS) return; try { LS.removeItem(key); } catch (e) {} }

  var state = {
    list: [],
    activeId: null,
    meetings: {},
    settings: { theme: 'paper' },
    tab: 'organize',
    fresh: false
  };

  function sampleMeeting() {
    return {
      id: 'sample-2026-12-18',
      title: '12월 정기 운영회의',
      date: '2026-12-18',
      memo: [
        '김민지: 12월 정시 예산은 300만원으로 확정하기로 함.',
        '이준호: 신규 협력사 계약서는 법무 검토 후 진행하기로 함.',
        '박서연: 홍보물 시안은 A안으로 결정.',
        '김민지: 참석자 명단 취합해 주세요. 12월 22일까지.',
        '이준호: 회의실 예약 확인하기로 함.',
        '박서연: 안내 메일 발송 12월 19일(토)까지.',
        '물품 발주 마감 12월 26일(토)까지.',
        '10:30 킥오프 및 안건 소개',
        '14:00 예산 검토',
        '16:30 신규 협력사 미팅',
        '12월 23일(수)',
        '11:00 홍보물 시안 공유',
        '지난달 회의록은 공유 폴더에 정리해 두었습니다.'
      ].join('\n'),
      participants: [
        { id: 'p1', name: '김민지', team: '기획팀', role: '대리', card: 'sample-namecard.png' },
        { id: 'p2', name: '이준호', team: '운영팀', role: '팀장', card: '' },
        { id: 'p3', name: '박서연', team: '홍보팀', role: '과장', card: '' }
      ],
      decisions: [
        { id: 'd1', text: '12월 정시 예산은 300만원으로 확정하기로 함' },
        { id: 'd2', text: '신규 협력사 계약서는 법무 검토 후 진행하기로 함' },
        { id: 'd3', text: '홍보물 시안은 A안으로 결정' }
      ],
      todos: [
        { id: 't1', text: '참석자 명단 취합해 주세요', assignee: '김민지', due: '2026-12-22', done: true, completedAt: '2026-12-22' },
        { id: 't2', text: '회의실 예약 확인하기로 함', assignee: '이준호', due: '', done: false, completedAt: '' },
        { id: 't3', text: '안내 메일 발송', assignee: '박서연', due: '2026-12-19', done: false, completedAt: '' },
        { id: 't4', text: '물품 발주 마감', assignee: '', due: '2026-12-26', done: false, completedAt: '' }
      ],
      schedules: [
        { id: 's1', date: '2026-12-18', time: '10:30', text: '킥오프 및 안건 소개' },
        { id: 's2', date: '2026-12-18', time: '14:00', text: '예산 검토' },
        { id: 's3', date: '2026-12-18', time: '16:30', text: '신규 협력사 미팅' },
        { id: 's4', date: '2026-12-23', time: '11:00', text: '홍보물 시안 공유' }
      ],
      loose: [
        { id: 'l1', text: '지난달 회의록은 공유 폴더에 정리해 두었습니다.' }
      ],
      images: [
        { id: 'img1', name: '운영회의 메모', src: 'sample-note.png' }
      ],
      audios: []
    };
  }

  function load() {
    var list = lsGet(K.list, null);
    state.settings = Object.assign({ theme: 'paper' }, lsGet(K.settings, {}) || {});
    if (!state.settings.theme || !['paper', 'ink', 'mint'].includes(state.settings.theme)) state.settings.theme = 'paper';
    if (Array.isArray(list) && list.length) {
      state.list = list.map(function (it) { return { id: it.id, title: it.title || '제목 없는 회의', date: it.date || todayISO() }; });
      state.meetings = {};
      state.list.forEach(function (it) {
        var id = it.id;
        var meta = lsGet(K.meta(id), null) || { title: it.title, date: it.date };
        state.meetings[id] = {
          id: id,
          title: meta.title || it.title || '제목 없는 회의',
          date: meta.date || it.date || todayISO(),
          memo: lsGet(K.memo(id), '') || '',
          participants: lsGet(K.people(id), []) || [],
          decisions: lsGet(K.decisions(id), []) || [],
          todos: lsGet(K.todos(id), []) || [],
          schedules: lsGet(K.schedules(id), []) || [],
          loose: lsGet(K.loose(id), []) || [],
          images: lsGet(K.images(id), []) || [],
          audios: lsGet(K.audios(id), []) || []
        };
      });
      state.activeId = lsGet(K.active, null);
      if (!state.activeId || !state.meetings[state.activeId]) state.activeId = state.list[0].id;
      state.fresh = false;
    } else {
      var s = sampleMeeting();
      state.list = [{ id: s.id, title: s.title, date: s.date }];
      state.meetings = {};
      state.meetings[s.id] = s;
      state.activeId = s.id;
      state.fresh = true; /* 아직 localStorage에 쓰지 않은 샘플 미리보기 */
    }
    var tab = null;
    try { tab = sessionStorage.getItem('mt.tab'); } catch (e) {}
    state.tab = TAB_IDS.includes(tab) ? tab : 'organize';
  }

  function activeMeeting() { return state.meetings[state.activeId] || null; }
  function getMeeting(id) { return state.meetings[id] || null; }

  function syncListEntry(m) {
    var it = state.list.find(function (x) { return x.id === m.id; });
    if (it) { it.title = m.title; it.date = m.date; }
  }
  function saveList() {
    lsSet(K.list, state.list);
    lsSet(K.active, state.activeId);
    lsSet(K.settings, state.settings);
  }
  function saveMeetingAll(m) {
    state.fresh = false;
    lsSet(K.list, state.list);
    lsSet(K.active, state.activeId);
    lsSet(K.settings, state.settings);
    lsSet(K.meta(m.id), { title: m.title, date: m.date });
    lsSet(K.memo(m.id), m.memo || '');
    lsSet(K.people(m.id), m.participants || []);
    lsSet(K.decisions(m.id), m.decisions || []);
    lsSet(K.todos(m.id), m.todos || []);
    lsSet(K.schedules(m.id), m.schedules || []);
    lsSet(K.loose(m.id), m.loose || []);
    lsSet(K.images(m.id), m.images || []);
    lsSet(K.audios(m.id), (m.audios || []).filter(function (a) { return !a.temp; }));
  }
  /* 샘플 미리보기 상태에서 처음 저장할 때만 전체를 한 번 기록 */
  function materialize() {
    if (!state.fresh) return;
    state.list.forEach(function (it) {
      if (it.id !== state.activeId) return;
    });
    var ids = Object.keys(state.meetings);
    state.fresh = false;
    lsSet(K.settings, state.settings);
    lsSet(K.list, state.list);
    lsSet(K.active, state.activeId);
    ids.forEach(function (id) {
      var m = state.meetings[id];
      lsSet(K.meta(id), { title: m.title, date: m.date });
      lsSet(K.memo(id), m.memo || '');
      lsSet(K.people(id), m.participants || []);
      lsSet(K.decisions(id), m.decisions || []);
      lsSet(K.todos(id), m.todos || []);
      lsSet(K.schedules(id), m.schedules || []);
      lsSet(K.loose(id), m.loose || []);
      lsSet(K.images(id), m.images || []);
      lsSet(K.audios(id), (m.audios || []).filter(function (a) { return !a.temp; }));
    });
  }
  function saveMeta(m) { materialize(); syncListEntry(m); lsSet(K.meta(m.id), { title: m.title, date: m.date }); saveList(); }
  function saveMemo(m) { materialize(); lsSet(K.memo(m.id), m.memo || ''); saveList(); }
  function savePeople(m) { materialize(); lsSet(K.people(m.id), m.participants || []); saveList(); }
  function saveDecisions(m) { materialize(); lsSet(K.decisions(m.id), m.decisions || []); saveList(); }
  function saveTodos(m) { materialize(); lsSet(K.todos(m.id), m.todos || []); saveList(); }
  function saveSchedules(m) { materialize(); lsSet(K.schedules(m.id), m.schedules || []); saveList(); }
  function saveLoose(m) { materialize(); lsSet(K.loose(m.id), m.loose || []); saveList(); }
  function saveImages(m) { materialize(); lsSet(K.images(m.id), m.images || []); saveList(); }
  function saveAudios(m) { materialize(); lsSet(K.audios(m.id), (m.audios || []).filter(function (a) { return !a.temp; })); saveList(); }
  function saveSettings() { materialize(); lsSet(K.settings, state.settings); saveList(); }

  function storageUsage() {
    if (!LS) return '0 KB';
    var total = 0;
    try {
      for (var i = 0; i < LS.length; i++) {
        var k = LS.key(i);
        if (k && k.indexOf('mt.') === 0) {
          var v = LS.getItem(k) || '';
          total += (k.length + v.length) * 2;
        }
      }
    } catch (e) {}
    if (total >= 1048576) return (total / 1048576).toFixed(1) + ' MB';
    return Math.max(1, Math.round(total / 1024)) + ' KB';
  }

  /* ============================================================
     토스트
     ============================================================ */
  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  /* ============================================================
     메모 파서 (규칙 기반 · 온디바이스)
     ============================================================ */
  var TITLE_WORDS = ['팀장', '대리', '과장', '차장', '부장', '사원', '주임', '매니저', '대표', '이사', '실장', '소장', '상무', '전무', '인턴', '디자이너', '개발자', '엔지니어', '기획자', '마케터', '리더', '수석', '책임', 'PM', 'PO'];
  var DECISION_RE = /(확정|결정|합의|승인|채택|선정|최종|의결|진행하기로|변경하기로|유지하기로|도입하기로|중단하기로|연기하기로|확대하기로|축소하기로)/;
  var TODO_RE = /(해\s*주세요|해주세요|하기로\s*(?:함|했다|합니다|했음)|부탁|필요|예정|마감|발송|취합|검토해|작성|준비|확인하|확인해|발주|예약하|예약해|공유하|전달|회신|업로드|수정해|연락|보내|제출|체크|완료해|세팅|맡아|챙겨|공지|안내\s*메일|알려)/;

  function resolveYear(year, month, day, baseISO) {
    if (!(month >= 1 && month <= 12 && day >= 1 && day <= 31)) return null;
    var d = new Date(year, month - 1, day);
    if (d.getMonth() !== month - 1 || d.getDate() !== day) return null;
    d.setHours(0, 0, 0, 0);
    var base = parseISO(baseISO);
    if (d.getTime() < base.getTime() - 180 * 86400000) { d = new Date(year + 1, month - 1, day); d.setHours(0, 0, 0, 0); }
    return d;
  }
  function extractLeadingTime(line) {
    var m = line.match(/^(오전|오후)?\s*(\d{1,2})\s*(?::|시)\s*(\d{1,2})?\s*(?:분)?\s*(?:[-~–]\s*(?:(?:오전|오후)?\s*\d{1,2}\s*(?::|시)\s*\d{0,2}\s*(?:분)?))?\s*(?:에\s+|[:.\-]\s+|\s+)(.+)$/);
    if (!m) return null;
    var h = parseInt(m[2], 10), mi = m[3] ? parseInt(m[3], 10) : 0;
    if (isNaN(h) || h > 24 || mi > 59) return null;
    if (m[1] === '오후' && h < 12) h += 12;
    if (m[1] === '오전' && h === 12) h = 0;
    var rest = (m[4] || '').trim();
    if (!rest) return null;
    return { time: pad2(h) + ':' + pad2(mi), rest: rest };
  }
  function extractDue(text, baseISO) {
    var base = parseISO(baseISO);
    var y = base.getFullYear();
    var due = '';
    var patterns = [
      { re: /(\d{4})[-./]\s*(\d{1,2})[-./]\s*(\d{1,2})\s*(?:까지)?/, fn: function (m) { return resolveYear(+m[1], +m[2], +m[3], baseISO); } },
      { re: /(\d{1,2})\s*월\s*(\d{1,2})\s*일\s*(?:\(\s*[일월화수목금토]\s*\))?\s*(?:까지)?/, fn: function (m) { return resolveYear(y, +m[1], +m[2], baseISO); } },
      { re: /(?<![\d.])(\d{1,2})[./]\s*(\d{1,2})(?!\d)(?!\s*%)\s*(?:\(\s*[일월화수목금토]\s*\))?\s*(?:까지)?/, fn: function (m) { return resolveYear(y, +m[1], +m[2], baseISO); } },
      { re: /(오늘|내일|모레)\s*(?:까지)?/, fn: function (m) { var d = new Date(base); d.setDate(d.getDate() + (m[1] === '오늘' ? 0 : (m[1] === '내일' ? 1 : 2))); return d; } },
      { re: /(?:(이번|다음)\s*주\s*)?([월화수목금토])요일\s*(?:까지)?/, fn: function (m) {
          var map = { 일: 0, 월: 1, 화: 2, 수: 3, 목: 4, 금: 5, 토: 6 };
          var diff = (map[m[2]] - base.getDay() + 7) % 7;
          if (m[1] === '다음') diff += 7;
          var d = new Date(base); d.setDate(d.getDate() + diff); return d;
        } },
      { re: /(이번\s*주\s*말|주말|이번\s*달\s*말|월말)\s*(?:까지)?/, fn: function (m) {
          var d;
          if (/주\s*말|주말/.test(m[1])) { d = new Date(base); d.setDate(d.getDate() + (6 - base.getDay())); }
          else { d = new Date(base.getFullYear(), base.getMonth() + 1, 0); }
          return d;
        } },
      { re: /(\d+)\s*일\s*(?:이내|안에|후)/, fn: function (m) { var d = new Date(base); d.setDate(d.getDate() + (+m[1])); return d; } }
    ];
    for (var i = 0; i < patterns.length; i++) {
      var mm = text.match(patterns[i].re);
      if (mm) {
        var d = patterns[i].fn(mm);
        if (d) { due = toISO(d); text = text.replace(mm[0], ' '); break; }
      }
    }
    text = text.replace(/\s*까지\s*$/g, '');
    text = text.replace(/^\s*(?:에|부터)\s+/, '').replace(/^\s*(?:에|부터)(?=\s|$)/, '');
    text = cleanText(text);
    return { due: due, rest: text };
  }
  function extractAssignee(text, participants) {
    for (var i = 0; i < participants.length; i++) {
      var name = participants[i].name || '';
      if (!name) continue;
      if (text.indexOf(name) >= 0) return name;
      if (name.length >= 3) {
        var given = name.slice(1);
        if (text.indexOf(given + ' 님') >= 0 || text.indexOf(given + '님이') >= 0) return name;
      }
    }
    return '';
  }
  function parseMemo(text, m) {
    var base = m.date || todayISO();
    var decisions = [], todos = [], schedules = [], loose = [];
    var schDate = base;
    var lines = String(text || '').split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim().replace(/^[-•●*]\s+/, '');
      if (!line) continue;
      /* 날짜 머리글: 12월 23일 (수) */
      var dm = line.match(/^(\d{1,2})\s*월\s*(\d{1,2})\s*일\s*(?:\(\s*[일월화수목금토]\s*\))?\s*$/);
      if (dm) {
        var dd = resolveYear(parseISO(base).getFullYear(), +dm[1], +dm[2], base);
        if (dd) { schDate = toISO(dd); continue; }
      }
      /* 화자: "김민지: ..." */
      var speaker = '';
      var sm = line.match(/^([가-힣]{2,4})\s*[:：]\s*(.+)$/);
      if (sm) { speaker = sm[1]; line = sm[2].trim(); }
      if (!line) continue;
      /* 시간으로 시작하면 일정 */
      var tm = extractLeadingTime(line);
      if (tm) {
        var stext = cleanText(tm.rest);
        if (stext) schedules.push({ id: uid('s'), date: schDate, time: tm.time, text: stext });
        continue;
      }
      /* 결정 (날짜를 마감일로 떼지 않고 문장 그대로 담기) */
      if (DECISION_RE.test(line)) {
        decisions.push({ id: uid('d'), text: cleanText(line) });
        continue;
      }
      /* 마감일 추출 */
      var du = extractDue(line, base);
      var body = du.rest;
      if (!body) continue;
      /* 할 일 */
      var explicit = extractAssignee(body, m.participants || []);
      var dateOnlyFact = du.due && (body.length > 30 || /(입니다|합니다|있습니다|였습니다|됩니다|입니다)$/.test(body));
      if (TODO_RE.test(body) || (du.due && !dateOnlyFact)) {
        var assignee = explicit || speaker || '';
        todos.push({ id: uid('t'), text: cleanText(body), assignee: assignee, due: du.due || '', done: false, completedAt: '' });
        continue;
      }
      loose.push({ id: uid('l'), text: cleanText(body) || cleanText(line) });
    }
    /* 기존 체크 상태는 같은 문장이면 유지 */
    todos = todos.map(function (t) {
      var old = (m.todos || []).find(function (o) { return o.text === t.text; });
      if (old) { t.id = old.id; t.done = !!old.done; t.completedAt = old.completedAt || ''; }
      return t;
    });
    return { decisions: decisions, todos: todos, schedules: schedules, loose: loose };
  }
  function scanParticipants(text, m) {
    var existing = {};
    (m.participants || []).forEach(function (p) { if (p.name) existing[p.name] = true; });
    var found = {};
    var order = [];
    var titles = TITLE_WORDS.join('|');
    var lines = String(text || '').split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (!line) continue;
      var sm = line.match(/^([가-힣]{2,4})\s*[:：]\s*(.+)$/);
      if (sm && !existing[sm[1]] && !found[sm[1]]) {
        if (!/(팀|실|부|본부|그룹|회의|일정|자료)$/.test(sm[1])) { found[sm[1]] = { name: sm[1], team: '', role: '' }; order.push(sm[1]); }
      }
      var re = new RegExp('([가-힣]{2,4})\\s*(?:\\(\\s*)?((?:[가-힣A-Za-z]{1,6}팀\\s*)?(?:' + titles + '))(?:\\s*\\))?', 'g');
      var mm;
      while ((mm = re.exec(line))) {
        var name = mm[1];
        if (existing[name] || found[name]) continue;
        if (/(팀|실|부|본부|그룹|위원회|회의|일정|자료|예산|계약|사업)$/.test(name)) continue;
        var qual = mm[2].trim();
        var team = '', role = '';
        var tmatch = qual.match(/^([가-힣A-Za-z]{1,6}팀)\s*(.*)$/);
        if (tmatch) { team = tmatch[1]; role = tmatch[2].trim(); } else { role = qual; }
        found[name] = { name: name, team: team, role: role };
        order.push(name);
      }
    }
    return order.map(function (n) { return found[n]; });
  }

  /* ============================================================
     렌더링 : 정리 탭
     ============================================================ */
  function chipHTML(p, i) {
    var role = [p.team, p.role].filter(Boolean).join(' · ');
    return '<button type="button" class="p-chip c' + (i % 3) + '" data-act="edit-person" data-id="' + esc(p.id) + '" aria-label="' + esc(p.name) + ' 참석자 수정">' +
      '<span class="dot" aria-hidden="true"></span><span>' + esc(p.name) + '</span>' +
      (role ? ' <span class="role">' + esc(role) + '</span>' : '') + '</button>';
  }
  function thumbsHTML(m) {
    if (!m.images.length) {
      return '<div class="thumbs"><button type="button" class="thumb" data-act="add-image" aria-label="사진 추가" style="display:grid;place-items:center;border-style:dashed;color:#8b95a1;gap:2px;font-size:11px;font-weight:600">' + IC.image + '<span>사진</span></button></div>';
    }
    return '<div class="thumbs">' + m.images.map(function (im, idx) {
      return '<button type="button" class="thumb" data-act="open-image" data-idx="' + idx + '" aria-label="첨부 이미지 ' + (idx + 1) + ' 크게 보기"><img src="' + esc(im.src) + '" alt="' + esc(im.name || '첨부 이미지') + '"></button>';
    }).join('') + '</div>';
  }
  function summaryBarHTML(m) {
    var done = m.todos.filter(function (t) { return t.done; }).length;
    var total = m.todos.length;
    var pct = total ? Math.round(done / total * 100) : 0;
    return '<div class="card summary-card">' +
      '<div class="sum-stats">' +
        '<div class="sum-stat"><b>' + m.decisions.length + '</b><span>결정</span></div>' +
        '<div class="sum-stat"><b>' + total + '</b><span>할 일</span></div>' +
        '<div class="sum-stat"><b>' + m.schedules.length + '</b><span>일정</span></div>' +
      '</div>' +
      '<div class="sum-progress">' +
        '<span class="sum-progress-top">완료 ' + done + '/' + total + '</span>' +
        '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="할 일 완료율"><i style="width:' + pct + '%"></i></div>' +
      '</div>' +
    '</div>';
  }
  function audioListHTML(m) {
    if (!m.audios.length) return '';
    return '<div class="audio-list">' + m.audios.map(function (a) {
      var playing = audioState.id === a.id && audioEl && !audioEl.paused;
      return '<div class="audio-row">' +
        '<button type="button" class="audio-play" data-act="audio-toggle" data-id="' + esc(a.id) + '" aria-label="' + esc(a.name) + ' 재생">' + (playing ? IC.pause : IC.play) + '</button>' +
        '<div class="audio-info"><b>' + esc(a.name) + '</b><span>' + (a.dur ? fmtDur(a.dur) + ' · ' : '') + (a.temp ? '이번 화면에서만 재생' : '기기 저장') + '</span></div>' +
        '<button type="button" class="audio-del" data-act="audio-del" data-id="' + esc(a.id) + '" aria-label="' + esc(a.name) + ' 삭제">' + IC.x + '</button>' +
      '</div>';
    }).join('') + '</div>';
  }
  function recordCardHTML(m) {
    return '<div class="card" id="sec-record">' +
      '<div class="card-head"><div class="badge-sq">녹</div><h2 class="card-title">회의 녹음</h2><span class="pill-count">' + (m.audios.length ? m.audios.length + '개' : '없음') + '</span></div>' +
      '<p class="card-desc">녹음하면서 받아쓰면 말한 내용이 회의 메모에 쌓여요. 녹음 파일은 이 기기에만 저장돼요.</p>' +
      '<div class="rec-actions">' +
        '<button type="button" class="btn-dark" data-act="open-record"><span class="rec-dot" aria-hidden="true"></span>녹음하며 받아쓰기</button>' +
        '<button type="button" class="btn-outline" data-act="attach-audio">' + IC.mic + ' 오디오 파일 첨부</button>' +
      '</div>' +
      audioListHTML(m) +
    '</div>';
  }
  function peopleCardHTML(m) {
    var cards = m.participants.filter(function (p) { return !!p.card; }).length;
    var rows = m.participants.map(function (p, i) {
      var sub = [p.team, p.role].filter(Boolean).join(' · ');
      var cardHtml = p.card
        ? '<img src="' + esc(p.card) + '" alt="' + esc(p.name) + ' 명함">'
        : IC.camera + '<span>명함</span>';
      return '<div class="person-row">' +
        '<div class="avatar c' + (i % 3) + '" aria-hidden="true">' + esc((p.name || '?').slice(0, 1)) + '</div>' +
        '<button type="button" class="person-info" data-act="edit-person" data-id="' + esc(p.id) + '" aria-label="' + esc(p.name) + ' 정보 수정"><b>' + esc(p.name) + '</b><span>' + esc(sub || '소속 · 직함 미정') + '</span></button>' +
        '<button type="button" class="namecard-btn' + (p.card ? ' has' : '') + '" data-act="attach-card" data-id="' + esc(p.id) + '" aria-label="' + esc(p.name) + ' 명함 사진 첨부">' + cardHtml + '</button>' +
        '<button type="button" class="row-edit" data-act="edit-person" data-id="' + esc(p.id) + '" aria-label="' + esc(p.name) + ' 수정">' + IC.pencilSm + '</button>' +
      '</div>';
    }).join('');
    return '<div class="card" id="sec-people">' +
      '<div class="card-head"><div class="badge-sq">참</div><h2 class="card-title">참석자 · 명함</h2><span class="pill-count">' + m.participants.length + '명 · 명함 ' + cards + '</span></div>' +
      (m.participants.length ? '<div class="person-list">' + rows + '</div>' : '<p class="empty-note">아직 참석자가 없어요. 참석자를 추가하거나 본문에서 찾아 보세요.</p>') +
      '<div class="people-foot">' +
        '<button type="button" class="link-blue" data-act="add-person">' + IC.personPlus + ' 참석자 추가</button>' +
        '<button type="button" class="btn-soft" data-act="find-people">' + IC.sparkle + ' 본문에서 참석자 찾기</button>' +
      '</div>' +
    '</div>';
  }
  function memoCardHTML(m) {
    return '<div class="card" id="sec-memo">' +
      '<div class="card-head"><div class="badge-sq">메</div><h2 class="card-title">회의 메모</h2><span class="pill-count" id="memoCount">' + (m.memo || '').length + '자</span></div>' +
      '<textarea id="memoInput" class="memo-input" rows="5" spellcheck="false" placeholder="회의에서 들은 내용을 붙여넣거나 타이핑하세요.&#10;예) 김민지: 예산은 300만원으로 확정하기로 함.&#10;이준호: 안내 메일 발송 12월 19일까지.">' + esc(m.memo || '') + '</textarea>' +
      '<div class="memo-actions"><button type="button" class="btn-primary btn-block" data-act="organize">' + IC.sparkle + ' 뚝딱 정리하기</button></div>' +
      '<p class="memo-hint">결정 · 할 일 · 일정을 문장에서 찾아 01~03으로 나눠 담아요. 어디에도 안 들어간 줄은 ‘정리 못한 줄’에 모아요.</p>' +
    '</div>';
  }
  function sectionHeadHTML(num, title, countText) {
    return '<div class="card-head"><div class="badge-sq blue">' + num + '</div><h2 class="card-title">' + title + '</h2><span class="pill-count">' + countText + '</span></div>';
  }
  function decisionsCardHTML(m) {
    var rows = m.decisions.map(function (d) {
      return '<div class="item-row"><span class="bullet" aria-hidden="true"></span>' +
        '<button type="button" class="item-text todo-text-btn" data-act="edit-decision" data-id="' + esc(d.id) + '"><span class="item-text">' + esc(d.text) + '</span></button>' +
        '<button type="button" class="row-edit" data-act="edit-decision" data-id="' + esc(d.id) + '" aria-label="결정사항 수정">' + IC.pencilSm + '</button></div>';
    }).join('');
    return '<div class="card" id="sec-decisions">' +
      sectionHeadHTML('01', '핵심 결정사항', String(m.decisions.length)) +
      (m.decisions.length ? '<div class="items">' + rows + '</div>' : '<p class="empty-note">아직 정리된 결정사항이 없어요.</p>') +
      '<div class="card-foot"><button type="button" class="link-blue" data-act="add-decision">' + IC.plus + ' 결정사항 추가</button></div>' +
    '</div>';
  }
  function todosCardHTML(m) {
    var done = m.todos.filter(function (t) { return t.done; }).length;
    var rows = m.todos.map(function (t) {
      var idx = m.participants.findIndex(function (p) { return p.name === t.assignee; });
      var who = t.assignee
        ? '<span class="who c' + ((idx < 0 ? 2 : idx) % 3) + '"><span class="dot" aria-hidden="true"></span>' + esc(t.assignee) + '</span>'
        : '<span class="who unset">담당 미정</span>';
      var badges = '';
      if (t.done) badges += '<span class="mini-badge done">완료</span>';
      if (t.due) badges += '<span class="mini-badge dday' + ddayClass(t.due) + '">' + ddayLabel(t.due) + '</span><span class="due-date">' + fmtShort(t.due) + '</span>';
      return '<div class="todo-row' + (t.done ? ' is-done' : '') + '">' +
        '<button type="button" class="check' + (t.done ? ' done' : '') + '" data-act="toggle-todo" data-id="' + esc(t.id) + '" role="checkbox" aria-checked="' + (t.done ? 'true' : 'false') + '" aria-label="' + esc(t.text) + ' 완료 표시">' + IC.check + '</button>' +
        '<div class="todo-main">' +
          '<button type="button" class="todo-text-btn" data-act="edit-todo" data-id="' + esc(t.id) + '"><p class="todo-text">' + esc(t.text) + '</p></button>' +
          '<div class="todo-meta">' + who + badges + '</div>' +
        '</div>' +
        '<button type="button" class="row-edit" data-act="edit-todo" data-id="' + esc(t.id) + '" aria-label="' + esc(t.text) + ' 수정">' + IC.pencilSm + '</button>' +
      '</div>';
    }).join('');
    return '<div class="card" id="sec-todos">' +
      sectionHeadHTML('02', '약속 To-Do', done + '/' + m.todos.length) +
      (m.todos.length ? '<div class="items">' + rows + '</div>' : '<p class="empty-note">아직 정리된 할 일이 없어요.</p>') +
      '<div class="card-foot"><button type="button" class="link-blue" data-act="add-todo">' + IC.plus + ' 할 일 추가</button></div>' +
    '</div>';
  }
  function schedulesCardHTML(m) {
    var groups = [];
    var map = {};
    m.schedules.forEach(function (s) {
      var key = s.date || m.date || '';
      if (!map[key]) { map[key] = []; groups.push(key); }
      map[key].push(s);
    });
    var body = '';
    groups.forEach(function (key) {
      var list = map[key].slice().sort(function (a, b) { return String(a.time || '').localeCompare(String(b.time || '')); });
      if (key && key !== m.date) body += '<div class="tl-date">' + fmtMonthDay(key) + '</div>';
      body += '<div class="tl-list">' + list.map(function (s) {
        var ft = fmtTime(s.time);
        return '<div class="tl-row">' +
          '<div class="tl-time"><b>' + (ft ? ft.hhmm : '--:--') + '</b>' + (ft ? '<span>' + ft.ampm + '</span>' : '') + '</div>' +
          '<div class="tl-rail" aria-hidden="true"><i class="tl-dot"></i></div>' +
          '<div class="tl-box"><p>' + esc(s.text) + '</p><button type="button" class="row-edit" data-act="edit-schedule" data-id="' + esc(s.id) + '" aria-label="일정 수정">' + IC.pencilSm + '</button></div>' +
        '</div>';
      }).join('') + '</div>';
    });
    return '<div class="card" id="sec-schedules">' +
      sectionHeadHTML('03', '타임스케줄', String(m.schedules.length)) +
      (m.schedules.length ? body : '<p class="empty-note">아직 정리된 일정이 없어요. ‘10:30 안건 소개’처럼 시간과 함께 적어 보세요.</p>') +
      '<div class="card-foot"><button type="button" class="link-blue" data-act="add-schedule">' + IC.plus + ' 일정 추가</button></div>' +
    '</div>';
  }
  function looseCardHTML(m) {
    var rows = m.loose.map(function (l) {
      return '<button type="button" class="loose-row" data-act="move-loose" data-id="' + esc(l.id) + '" aria-label="정리 못한 줄 옮기기"><span>' + esc(l.text) + '</span>' + IC.chev + '</button>';
    }).join('');
    return '<div class="card" id="sec-loose">' +
      sectionHeadHTML('04', '정리 못한 줄', String(m.loose.length)) +
      '<p class="loose-desc">어디에도 넣지 못한 줄이에요. 탭해서 결정 · 할 일 · 일정으로 옮길 수 있어요.</p>' +
      (m.loose.length ? '<div class="loose-list">' + rows + '</div>' : '<p class="empty-note">정리 못한 줄이 없어요. 깔끔하게 다 담겼어요!</p>') +
    '</div>';
  }

  var memoDebounce = null;
  function onMemoInput(e) {
    var m = activeMeeting();
    if (!m) return;
    m.memo = e.target.value;
    var cnt = $('#memoCount');
    if (cnt) cnt.textContent = m.memo.length + '자';
    clearTimeout(memoDebounce);
    memoDebounce = setTimeout(function () { var cur = activeMeeting(); if (cur) saveMemo(cur); }, 500);
  }

  function renderOrganize() {
    var el = $('#panel-organize');
    var m = activeMeeting();
    if (!el || !m) return;
    el.innerHTML =
      '<div class="meet-head">' +
        '<div class="meet-meta">' + fmtFull(m.date) + ' · 참석 ' + m.participants.length + '명</div>' +
        '<div class="meet-title-row">' +
          '<h1 class="meet-title">' + esc(m.title || '제목 없는 회의') + '</h1>' +
          '<button type="button" class="icon-sq" data-act="edit-meeting" aria-label="회의 정보 수정">' + IC.pencil + '</button>' +
        '</div>' +
        (m.participants.length ? '<div class="chips">' + m.participants.map(chipHTML).join('') + '</div>' : '') +
        thumbsHTML(m) +
      '</div>' +
      summaryBarHTML(m) +
      recordCardHTML(m) +
      peopleCardHTML(m) +
      memoCardHTML(m) +
      decisionsCardHTML(m) +
      todosCardHTML(m) +
      schedulesCardHTML(m) +
      looseCardHTML(m);
    var memo = $('#memoInput', el);
    if (memo) {
      memo.addEventListener('input', onMemoInput);
      memo.addEventListener('blur', function () {
        clearTimeout(memoDebounce);
        var cur = activeMeeting();
        if (cur) saveMemo(cur);
      });
    }
  }

  /* ============================================================
     렌더링 : 회의록 목록 탭
     ============================================================ */
  function renderList() {
    var el = $('#panel-list');
    if (!el) return;
    var cards = state.list.map(function (it) {
      var m = state.meetings[it.id];
      if (!m) return '';
      var isActive = it.id === state.activeId;
      var done = m.todos.filter(function (t) { return t.done; }).length;
      return '<button type="button" class="meeting-card' + (isActive ? ' is-active' : '') + '" data-act="open-meeting" data-id="' + esc(m.id) + '">' +
        '<div class="mc-top"><span class="mc-date">' + fmtFull(m.date) + '</span>' + (isActive ? '<span class="mc-now">작업 중</span>' : '') + '</div>' +
        '<p class="mc-title">' + esc(m.title || '제목 없는 회의') + '</p>' +
        '<div class="mc-meta"><span>참석 <b>' + m.participants.length + '</b>명</span><span class="sep">·</span><span>결정 <b>' + m.decisions.length + '</b></span><span class="sep">·</span><span>할 일 <b>' + done + '/' + m.todos.length + '</b></span><span class="sep">·</span><span>일정 <b>' + m.schedules.length + '</b></span></div>' +
      '</button>';
    }).join('');
    el.innerHTML =
      '<div class="page-head">' +
        '<h1 class="page-title">회의록</h1>' +
        '<p class="page-sub">이 기기에 저장된 회의 ' + state.list.length + '개 · 탭하면 정리 화면으로 열려요</p>' +
      '</div>' +
      '<div class="list-wrap">' + cards + '</div>';
  }

  /* ============================================================
     요약 카드 캔버스
     ============================================================ */
  var THEMES = {
    paper: {
      name: '페이퍼', bg1: '#fdfaf4', bg2: '#f4eee0', frame: '#ebe3d2', glow: 'rgba(255,255,255,0.65)',
      ink: '#1c1b18', sub: '#8b8476', muted: '#a8a294', accent: '#2f6fed', accentSoft: '#e7eefc',
      line: '#e6decd', checkFill: '#2f6fed', checkMark: '#ffffff', circle: '#c9c2b2', doneInk: '#2f6fed'
    },
    ink: {
      name: '잉크', bg1: '#1a1f27', bg2: '#0f1218', frame: '#2b323d', glow: 'rgba(92,140,255,0.10)',
      ink: '#f3f6fa', sub: '#9aa5b5', muted: '#76818f', accent: '#7cb0ff', accentSoft: '#1d2c44',
      line: 'rgba(255,255,255,0.12)', checkFill: '#7cb0ff', checkMark: '#11151b', circle: '#5a6677', doneInk: '#9cc4ff'
    },
    mint: {
      name: '민트', bg1: '#f4fcf7', bg2: '#e1f3e8', frame: '#cfe8db', glow: 'rgba(255,255,255,0.7)',
      ink: '#143228', sub: '#5f8174', muted: '#84a196', accent: '#0c9773', accentSoft: '#d6f0e4',
      line: '#cde7da', checkFill: '#10a67d', checkMark: '#ffffff', circle: '#a9cbbd', doneInk: '#0c8f6d'
    }
  };
  var mctx = document.createElement('canvas').getContext('2d');

  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function wrapLines(ctx, text, maxW) {
    var out = [];
    var paras = String(text || '').split(/\n/);
    for (var p = 0; p < paras.length; p++) {
      var words = paras[p].split(/\s+/).filter(Boolean);
      var line = '';
      for (var i = 0; i < words.length; i++) {
        var w = words[i];
        var test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width <= maxW) { line = test; continue; }
        if (line) out.push(line);
        if (ctx.measureText(w).width <= maxW) { line = w; continue; }
        var cur = '';
        for (var c = 0; c < w.length; c++) {
          var ch = w[c];
          if (ctx.measureText(cur + ch).width <= maxW) cur += ch;
          else { if (cur) out.push(cur); cur = ch; }
        }
        line = cur;
      }
      if (line) out.push(line);
    }
    return out;
  }
  function clipLines(lines, max, ctx, maxW) {
    if (lines.length <= max) return lines;
    var cut = lines.slice(0, max);
    var last = cut[max - 1];
    while (last.length > 1 && ctx.measureText(last + '…').width > maxW) last = last.slice(0, -1);
    cut[max - 1] = last + '…';
    return cut;
  }
  function drawCheckMark(ctx, cx, cy, r, color, lw) {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.52, cy + r * 0.02);
    ctx.lineTo(cx - r * 0.12, cy + r * 0.42);
    ctx.lineTo(cx + r * 0.56, cy - r * 0.38);
    ctx.stroke();
  }
  function drawLogoCtx(ctx, x, y, size) {
    ctx.save();
    var g = ctx.createLinearGradient(x, y, x + size, y + size);
    g.addColorStop(0, '#63a6ff'); g.addColorStop(1, '#2c74ee');
    roundRectPath(ctx, x, y, size, size, size * 0.28);
    ctx.fillStyle = g; ctx.fill();
    /* document */
    var dw = size * 0.52, dh = size * 0.62, dx = x + size * 0.19, dy = y + size * 0.15;
    roundRectPath(ctx, dx, dy, dw, dh, size * 0.09);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.fillStyle = '#3182f6';
    roundRectPath(ctx, dx + dw * 0.18, dy + dh * 0.18, dw * 0.5, size * 0.06, size * 0.03); ctx.fill();
    ctx.fillStyle = '#c9d5e3';
    roundRectPath(ctx, dx + dw * 0.18, dy + dh * 0.4, dw * 0.64, size * 0.035, size * 0.02); ctx.fill();
    roundRectPath(ctx, dx + dw * 0.18, dy + dh * 0.58, dw * 0.46, size * 0.035, size * 0.02); ctx.fill();
    roundRectPath(ctx, dx + dw * 0.18, dy + dh * 0.76, dw * 0.56, size * 0.035, size * 0.02); ctx.fill();
    /* green check badge */
    var cr = size * 0.2, cx = x + size * 0.76, cy = y + size * 0.76;
    ctx.beginPath(); ctx.arc(cx, cy, cr + size * 0.03, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fillStyle = '#12a67b'; ctx.fill();
    drawCheckMark(ctx, cx, cy, cr, '#ffffff', size * 0.075);
    ctx.restore();
  }

  function buildCardPlan(m, pal, a) {
    var ops = [];
    var L = 64, R = 836, W = R - L;
    var s = a.s;

    /* 배경 + 프레임 */
    ops.push(function (ctx) {
      var g = ctx.createLinearGradient(0, 0, 900, 1200);
      g.addColorStop(0, pal.bg1); g.addColorStop(1, pal.bg2);
      ctx.fillStyle = g; ctx.fillRect(0, 0, 900, 1200);
      if (pal.glow) {
        var rg = ctx.createRadialGradient(740, 110, 20, 740, 110, 520);
        rg.addColorStop(0, pal.glow); rg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = rg; ctx.fillRect(0, 0, 900, 1200);
      }
      ctx.strokeStyle = pal.frame; ctx.lineWidth = 2.5;
      roundRectPath(ctx, 18, 18, 864, 1164, 42); ctx.stroke();
    });

    /* 머리글 */
    ops.push(function (ctx) { drawLogoCtx(ctx, L, 56, 42); });
    ops.push(function (ctx) {
      ctx.fillStyle = pal.ink; ctx.font = '700 26px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('회의뚝딱', L + 54, 79);
    });
    ops.push(function (ctx) {
      ctx.fillStyle = pal.sub; ctx.font = '500 19px ' + FONT; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(fmtFull(m.date), R, 79);
    });
    ops.push(function (ctx) {
      ctx.strokeStyle = pal.line; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(L, 124); ctx.lineTo(R, 124); ctx.stroke();
    });

    /* MEETING SUMMARY */
    var y = 156;
    (function (yy) {
      ops.push(function (ctx) {
        ctx.fillStyle = pal.accent; ctx.font = '700 16px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        if ('letterSpacing' in ctx) ctx.letterSpacing = '3.5px';
        ctx.fillText('MEETING SUMMARY', L, yy);
        if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
      });
    })(y);
    y += 36;

    /* 제목 */
    var titleSize = Math.round(50 * s);
    var titleLh = Math.round(titleSize * 1.26);
    mctx.font = '700 ' + titleSize + 'px ' + FONT;
    var titleLines = clipLines(wrapLines(mctx, m.title || '제목 없는 회의', W), 2, mctx, W);
    (function (lines, ty) {
      ops.push(function (ctx) {
        ctx.fillStyle = pal.ink; ctx.font = '700 ' + titleSize + 'px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        for (var i = 0; i < lines.length; i++) ctx.fillText(lines[i], L, ty + i * titleLh);
      });
    })(titleLines, y);
    y += titleLines.length * titleLh + 10;

    /* 참석자 */
    if (m.participants.length) {
      var people = m.participants.slice(0, 4);
      var names = m.participants.map(function (p) { return p.name; }).join(' · ');
      var chipColors = [
        ['#fde8c8', '#9e5000'], ['#e4dbfa', '#523b9c'], ['#d5e7fd', '#0b4fb1'], ['#d5f0e3', '#0a7a5a']
      ];
      (function (ps, nm, py) {
        ops.push(function (ctx) {
          ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
          for (var i = 0; i < ps.length; i++) {
            var cc = chipColors[i % chipColors.length];
            roundRectPath(ctx, L + i * 30, py, 25, 25, 7);
            ctx.fillStyle = cc[0]; ctx.fill();
            ctx.fillStyle = cc[1]; ctx.font = '700 13.5px ' + FONT;
            ctx.fillText(String(ps[i].name || '?').slice(0, 1), L + i * 30 + 12.5, py + 13.5);
          }
          ctx.fillStyle = pal.sub; ctx.font = '500 18px ' + FONT; ctx.textAlign = 'left';
          ctx.fillText(nm, L + ps.length * 30 + 8, py + 13);
        });
      })(people, names, y);
      y += 25 + 22;
    }

    /* 섹션 */
    function sectionHeader(num, title, count) {
      (function (yy) {
        ops.push(function (ctx) {
          ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
          ctx.fillStyle = pal.accent; ctx.font = '700 17px ' + FONT;
          ctx.fillText(num, L, yy + 20);
          ctx.fillStyle = pal.ink; ctx.font = '700 24px ' + FONT;
          ctx.fillText(title, L + 30, yy + 21);
          ctx.fillStyle = pal.muted; ctx.font = '600 18px ' + FONT; ctx.textAlign = 'right';
          ctx.fillText(String(count), R, yy + 20);
          ctx.strokeStyle = pal.line; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(L, yy + 34); ctx.lineTo(R, yy + 34); ctx.stroke();
        });
      })(y);
      y += 36;
    }
    function emptyLine(txt) {
      (function (yy) {
        ops.push(function (ctx) {
          ctx.fillStyle = pal.muted; ctx.font = '500 20px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillText(txt, L, yy + 12);
        });
      })(y);
      y += 48;
    }
    function moreLine(txt) {
      (function (yy) {
        ops.push(function (ctx) {
          ctx.fillStyle = pal.accent; ctx.font = '600 17px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillText(txt, L, yy + 6);
        });
      })(y);
      y += 30;
    }
    function sectionGap() { y += 14; }

    var fs = 23 * s;
    var lineH = Math.round(fs * 1.52);

    /* 01 핵심 결정사항 */
    sectionHeader('01', '핵심 결정사항', m.decisions.length);
    sectionGap();
    if (!m.decisions.length) emptyLine('아직 정리된 결정사항이 없어요');
    else {
      var ds = m.decisions.slice(0, a.d);
      mctx.font = '500 ' + fs + 'px ' + FONT;
      ds.forEach(function (d) {
        var lines = clipLines(wrapLines(mctx, d.text, W - 34), 2, mctx, W - 34);
        (function (ls, top, done) {
          ops.push(function (ctx) {
            ctx.fillStyle = pal.accent;
            roundRectPath(ctx, L + 5, top + 10 * s + 2, 8, 8, 2); ctx.fill();
            ctx.fillStyle = pal.ink; ctx.font = '500 ' + fs + 'px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
            for (var i = 0; i < ls.length; i++) ctx.fillText(ls[i], L + 30, top + i * lineH + 4 * s);
          });
        })(lines, y);
        y += lines.length * lineH + 9 * s;
      });
      if (m.decisions.length > a.d) moreLine('+ ' + (m.decisions.length - a.d) + '건 더');
    }

    /* 02 약속 To-Do */
    y += 14;
    sectionHeader('02', '약속 To-Do', m.todos.length);
    sectionGap();
    if (!m.todos.length) emptyLine('아직 정리된 할 일이 없어요');
    else {
      var ts = m.todos.slice(0, a.t);
      mctx.font = '500 ' + fs + 'px ' + FONT;
      ts.forEach(function (t) {
        var meta = [t.assignee, t.due ? fmtShort(t.due) : ''].filter(Boolean).join(' · ');
        mctx.font = '600 ' + (16 * s) + 'px ' + FONT;
        var metaW = meta ? mctx.measureText(meta).width + 18 : 0;
        mctx.font = '500 ' + fs + 'px ' + FONT;
        var maxTW = W - 34 - metaW;
        var lines = clipLines(wrapLines(mctx, t.text, maxTW), 2, mctx, maxTW);
        (function (ls, top, isDone, mtx) {
          ops.push(function (ctx) {
            var cy = top + 12 * s + 2;
            var r = 10.5 * s;
            if (isDone) {
              ctx.beginPath(); ctx.arc(L + 12, cy, r, 0, Math.PI * 2); ctx.fillStyle = pal.checkFill; ctx.fill();
              drawCheckMark(ctx, L + 12, cy, r * 1.05, pal.checkMark, 2.6 * s);
            } else {
              ctx.beginPath(); ctx.arc(L + 12, cy, r, 0, Math.PI * 2);
              ctx.strokeStyle = pal.circle; ctx.lineWidth = 2.2 * s; ctx.stroke();
            }
            ctx.fillStyle = isDone ? pal.doneInk : pal.ink;
            ctx.font = '500 ' + fs + 'px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
            for (var i = 0; i < ls.length; i++) ctx.fillText(ls[i], L + 34, top + i * lineH + 4 * s);
            if (mtx) {
              ctx.fillStyle = pal.accent; ctx.font = '600 ' + (16 * s) + 'px ' + FONT; ctx.textAlign = 'right';
              ctx.fillText(mtx, R, top + 7 * s);
            }
          });
        })(lines, y, !!t.done, meta);
        y += lines.length * lineH + 9 * s;
      });
      if (m.todos.length > a.t) moreLine('+ ' + (m.todos.length - a.t) + '건 더');
    }

    /* 03 타임스케줄 */
    y += 14;
    sectionHeader('03', '타임스케줄', m.schedules.length);
    sectionGap();
    if (!m.schedules.length) emptyLine('아직 정리된 일정이 없어요');
    else {
      var ss = m.schedules.slice().sort(function (p, q) {
        return (String(p.date || '') + String(p.time || '')).localeCompare(String(q.date || '') + String(q.time || ''));
      }).slice(0, a.sc);
      ss.forEach(function (sc) {
        var ft = fmtTime(sc.time);
        var timeTxt = ft ? ft.raw : '--:--';
        mctx.font = '500 ' + fs + 'px ' + FONT;
        var maxSW = W - 150;
        var lines = clipLines(wrapLines(mctx, sc.text, maxSW), 2, mctx, maxSW);
        (function (ls, top, tt) {
          ops.push(function (ctx) {
            ctx.fillStyle = pal.ink; ctx.font = '700 ' + fs + 'px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
            ctx.fillText(tt, L, top + 4 * s);
            ctx.font = '500 ' + fs + 'px ' + FONT;
            for (var i = 0; i < ls.length; i++) ctx.fillText(ls[i], L + 132, top + i * lineH + 4 * s);
          });
        })(lines, y, timeTxt);
        y += lines.length * lineH + 7 * s;
      });
      if (m.schedules.length > a.sc) moreLine('+ ' + (m.schedules.length - a.sc) + '건 더');
    }

    /* 푸터 */
    ops.push(function (ctx) {
      ctx.strokeStyle = pal.line; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(L, 1112); ctx.lineTo(R, 1112); ctx.stroke();
      ctx.fillStyle = pal.muted; ctx.font = '500 17px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('회의는 뚝딱, 정리는 한 장', L, 1148);
      ctx.fillStyle = pal.accent; ctx.font = '700 17px ' + FONT; ctx.textAlign = 'right';
      ctx.fillText('회의뚝딱', R, 1148);
    });

    return { ops: ops, height: y, fits: y <= 1092 };
  }

  function drawCard(canvas, opts) {
    opts = opts || {};
    var m = activeMeeting();
    if (!m || !canvas) return;
    var W = opts.width || 900;
    canvas.width = W;
    canvas.height = Math.round(W * 4 / 3);
    var ctx = canvas.getContext('2d');
    var themeKey = opts.theme || state.settings.theme || 'paper';
    var pal = THEMES[themeKey] || THEMES.paper;
    var u = W / 900;
    var attempts = [
      { s: 1.00, d: 6, t: 8, sc: 6 },
      { s: 0.94, d: 5, t: 7, sc: 5 },
      { s: 0.88, d: 5, t: 6, sc: 5 },
      { s: 0.82, d: 4, t: 5, sc: 4 },
      { s: 0.76, d: 4, t: 5, sc: 4 },
      { s: 0.70, d: 3, t: 4, sc: 3 }
    ];
    var plan = null;
    for (var i = 0; i < attempts.length; i++) {
      var p = buildCardPlan(m, pal, attempts[i]);
      plan = p;
      if (p.fits) break;
    }
    ctx.setTransform(u, 0, 0, u, 0, 0);
    ctx.clearRect(0, 0, 900, 1200);
    plan.ops.forEach(function (fn) {
      try { fn(ctx); } catch (e) {}
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return canvas;
  }

  function renderCardTab() {
    var el = $('#panel-card');
    var m = activeMeeting();
    if (!el || !m) return;
    var themeKey = state.settings.theme || 'paper';
    var tiles = ['paper', 'ink', 'mint'].map(function (k) {
      return '<button type="button" class="theme-tile' + (themeKey === k ? ' is-on' : '') + '" data-act="set-theme" data-theme="' + k + '" aria-pressed="' + (themeKey === k ? 'true' : 'false') + '"><span class="theme-swatch ' + k + '" aria-hidden="true"></span>' + THEMES[k].name + '</button>';
    }).join('');
    el.innerHTML =
      '<div class="card-tab-head">' +
        '<p class="ct-date">' + fmtFull(m.date) + ' · ' + esc(m.title || '제목 없는 회의') + '</p>' +
        '<h1 class="ct-title">요약 카드</h1>' +
        '<p class="ct-sub">참석자에게 보내면 회의가 한 장으로 남아요</p>' +
      '</div>' +
      '<div class="preview-wrap">' +
        '<div class="preview-frame"><canvas id="cardCanvas" width="900" height="1200" role="img" aria-label="' + esc(m.title || '회의') + ' 요약 카드 미리보기"></canvas></div>' +
      '</div>' +
      '<div class="theme-row" role="group" aria-label="카드 테마">' + tiles + '</div>' +
      '<p class="card-note">테마를 고르면 미리보기가 바로 바뀌어요 · 1080 × 1440 PNG</p>';
    var c = $('#cardCanvas', el);
    if (c) drawCard(c, { width: 900, theme: themeKey });
  }

  function getCardBlob(cb) {
    var m = activeMeeting();
    if (!m) { cb(null); return; }
    try {
      var c = document.createElement('canvas');
      drawCard(c, { width: 1080, theme: state.settings.theme });
      if (c.toBlob) c.toBlob(function (b) { cb(b); }, 'image/png');
      else {
        var data = c.toDataURL('image/png');
        var bin = atob(data.split(',')[1]);
        var arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        cb(new Blob([arr], { type: 'image/png' }));
      }
    } catch (e) { cb(null); }
  }

  /* ============================================================
     렌더링 : 설정 탭
     ============================================================ */
  function renderSettings() {
    var el = $('#panel-settings');
    if (!el) return;
    var m = activeMeeting();
    var theme = state.settings.theme || 'paper';
    var themeBtns = ['paper', 'ink', 'mint'].map(function (k) {
      return '<button type="button" class="theme-mini' + (theme === k ? ' is-on' : '') + '" data-act="set-theme" data-theme="' + k + '" aria-pressed="' + (theme === k ? 'true' : 'false') + '"><span class="theme-swatch ' + k + '" aria-hidden="true"></span>' + THEMES[k].name + '</button>';
    }).join('');
    el.innerHTML =
      '<div class="page-head">' +
        '<h1 class="page-title">설정</h1>' +
        '<p class="page-sub">기기 저장 · 무료 · 광고와 결제 없음</p>' +
      '</div>' +
      '<div class="card set-block">' +
        '<div class="card-head"><div class="badge-sq">기</div><h2 class="card-title">기기 저장</h2></div>' +
        '<p class="card-desc">회의록 · 참석자 · 사진 · 녹음은 이 기기의 브라우저 저장소(localStorage)에만 저장돼요. 서버로 보내지 않고, 로그인 · 광고 · 결제도 없어요.</p>' +
        '<div class="set-list">' +
          '<div class="set-row"><span>저장된 회의</span><b>' + state.list.length + '개</b></div>' +
          '<div class="set-row"><span>현재 회의 참석자</span><b>' + (m ? m.participants.length : 0) + '명</b></div>' +
          '<div class="set-row"><span>사용 용량</span><b>' + storageUsage() + '</b></div>' +
        '</div>' +
        '<div class="set-actions">' +
          '<button type="button" class="btn-quiet" data-act="restore-sample">샘플 회의 복원</button>' +
          '<button type="button" class="btn-danger-soft" data-act="wipe-all">' + IC.trash + ' 모든 회의록 지우기</button>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-head"><div class="badge-sq blue">테</div><h2 class="card-title">기본 카드 테마</h2></div>' +
        '<p class="card-desc">요약 카드에 바로 적용돼요.</p>' +
        '<div class="theme-mini-row" style="margin-top:10px">' + themeBtns + '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-head"><div class="badge-sq">녹</div><h2 class="card-title">녹음 · 받아쓰기</h2></div>' +
        '<p class="card-desc">‘녹음하며 받아쓰기’는 브라우저의 음성 인식(Web Speech API)을 써요. 이를 지원하지 않는 환경(피클 미니앱 등)에서는 회의 메모에 직접 붙여넣거나 오디오 파일을 첨부하면 돼요. 녹음 파일은 이 기기에만 저장되고 서버로 보내지 않아요.</p>' +
      '</div>' +
      '<div class="card" id="vocCard">' +
        '<div class="card-head"><div class="badge-sq">💜</div><h2 class="card-title">마음·불만 소리함</h2></div>' +
        '<p class="card-desc">불편했던 점·바라는 점·진짜 원하는 마음을 남겨 주세요. 바로 3층(표면 불만·숨은 욕구·위험도)으로 정리해 보여 드리고, 남긴 내용은 이 기기에만 저장돼요.</p>' +
        '<div class="set-actions"><button type="button" class="btn-quiet" id="vocOpenBtn" data-voc-open aria-label="의견·불만 남기기 — 마음·불만 소리함 열기">💜 의견·불만 남기기</button></div>' +
      '</div>' +
      '<div class="card about-line">' +
        '<div class="card-head"><div class="badge-sq">뚝</div><h2 class="card-title">회의뚝딱 v2.0.1</h2></div>' +
        '<p class="card-desc"><strong>기존 버전 복원</strong> · 회의 메모를 01 핵심 결정사항 · 02 약속 To-Do · 03 타임스케줄로 뚝딱 정리하고, 요약 카드 한 장으로 저장 · 전송해요. 무료 · 회원가입 없음 · 광고 · 결제 없음 · GitHub Pages 정적 배포.</p>' +
      '</div>';
  }

  function renderDock() {
    var dock = $('#dock');
    if (!dock) return;
    if (state.tab === 'organize') {
      dock.innerHTML = '<button type="button" class="dock-btn blue" data-act="go-card">' + IC.card + ' 요약 카드 만들기</button>';
    } else if (state.tab === 'card') {
      dock.innerHTML = '<div class="dock-split"><button type="button" class="dock-btn blue" data-act="save-image">' + IC.download + ' 이미지로 저장</button><button type="button" class="dock-btn white" data-act="share-card">' + IC.share + ' 보내기</button></div>';
    } else if (state.tab === 'list') {
      dock.innerHTML = '<button type="button" class="dock-btn blue" data-act="new-meeting">' + IC.plus + ' 새 회의 만들기</button>';
    } else {
      dock.innerHTML = '';
    }
  }

  function renderPanel(tab) {
    if (tab === 'organize') renderOrganize();
    else if (tab === 'list') renderList();
    else if (tab === 'card') renderCardTab();
    else if (tab === 'settings') renderSettings();
  }
  function renderAll() {
    TAB_IDS.forEach(function (t) {
      var panel = $('#panel-' + t);
      if (panel) panel.hidden = t !== state.tab;
      var btn = $('#tab-' + t);
      if (btn) btn.setAttribute('aria-selected', t === state.tab ? 'true' : 'false');
    });
    renderPanel(state.tab);
    renderDock();
  }
  function switchTab(tab, instant) {
    if (!TAB_IDS.includes(tab)) tab = 'organize';
    state.tab = tab;
    try { sessionStorage.setItem('mt.tab', tab); } catch (e) {}
    TAB_IDS.forEach(function (t) {
      var panel = $('#panel-' + t);
      if (panel) panel.hidden = t !== tab;
      var btn = $('#tab-' + t);
      if (btn) btn.setAttribute('aria-selected', t === tab ? 'true' : 'false');
    });
    renderPanel(tab);
    renderDock();
    if (!instant) window.scrollTo(0, 0);
  }

  /* ============================================================
     바텀시트
     ============================================================ */
  var activeSheet = null;
  function openSheet(html, opts) {
    opts = opts || {};
    if (activeSheet) dismissSheet();
    var root = $('#sheetRoot');
    root.innerHTML =
      '<div class="sheet-backdrop" data-sheet-close></div>' +
      '<div class="sheet-panel" role="dialog" aria-modal="true" aria-label="' + esc(opts.label || '창') + '" tabindex="-1">' +
        '<div class="sheet-handle" aria-hidden="true"></div>' + html +
      '</div>';
    root.classList.add('open');
    document.body.classList.add('sheet-open');
    activeSheet = { onClose: opts.onClose || null, label: opts.label || '' };
    var panel = root.querySelector('.sheet-panel');
    requestAnimationFrame(function () { panel.classList.add('in'); });
    if (opts.onMount) opts.onMount(panel);
  }
  function closeSheet(skipCallback) {
    var root = $('#sheetRoot');
    if (!root.innerHTML) { activeSheet = null; return; }
    var cur = activeSheet;
    activeSheet = null;
    root.classList.remove('open');
    document.body.classList.remove('sheet-open');
    root.innerHTML = '';
    if (cur && cur.onClose && !skipCallback) {
      try { cur.onClose(); } catch (e) {}
    }
  }
  function dismissSheet() { closeSheet(false); }

  function confirmSheet(title, desc, onOk, okLabel) {
    openSheet(
      '<h2 class="sheet-title">' + esc(title) + '</h2>' +
      (desc ? '<p class="sheet-desc">' + esc(desc) + '</p>' : '') +
      '<div class="sheet-actions">' +
        '<button type="button" class="btn-quiet" data-sheet-close>취소</button>' +
        '<button type="button" class="btn-danger-soft" id="btnConfirmOk">' + esc(okLabel || '삭제') + '</button>' +
      '</div>',
      { label: title, onMount: function (panel) {
          var b = panel.querySelector('#btnConfirmOk');
          if (b) b.addEventListener('click', function () { onOk(); });
        } }
    );
  }

  /* ---------- 회의 정보 ---------- */
  function openMeetingSheet() {
    var m = activeMeeting();
    if (!m) return;
    openSheet(
      '<h2 class="sheet-title">회의 정보</h2>' +
      '<div class="field"><label for="fTitle">회의 제목</label><input id="fTitle" class="input" maxlength="60" value="' + esc(m.title) + '" placeholder="예: 12월 정기 운영회의"></div>' +
      '<div class="field"><label for="fDate">회의 날짜</label><input id="fDate" class="input" type="date" value="' + esc(m.date) + '"></div>' +
      '<div class="sheet-actions">' +
        '<button type="button" class="btn-quiet" data-sheet-close>취소</button>' +
        '<button type="button" class="btn-primary" id="btnSaveMeeting">저장</button>' +
      '</div>' +
      '<button type="button" class="sheet-link-danger" id="btnDelMeeting">이 회의 삭제</button>',
      { label: '회의 정보', onMount: function (panel) {
          panel.querySelector('#btnSaveMeeting').addEventListener('click', function () {
            var title = panel.querySelector('#fTitle').value.trim() || '제목 없는 회의';
            var date = panel.querySelector('#fDate').value || todayISO();
            m.title = title; m.date = date;
            saveMeta(m);
            closeSheet(true);
            renderAll();
            toast('회의 정보를 저장했어요');
          });
          panel.querySelector('#btnDelMeeting').addEventListener('click', function () {
            confirmSheet('이 회의를 삭제할까요?', '‘' + m.title + '’의 메모 · 참석자 · 사진 · 녹음이 이 기기에서 지워져요.', function () {
              deleteMeeting(m.id);
            }, '삭제');
          });
        } }
    );
  }
  function deleteMeeting(id) {
    materialize();
    var idx = state.list.findIndex(function (x) { return x.id === id; });
    if (idx >= 0) state.list.splice(idx, 1);
    delete state.meetings[id];
    [K.meta(id), K.memo(id), K.people(id), K.decisions(id), K.todos(id), K.schedules(id), K.loose(id), K.images(id), K.audios(id)].forEach(lsDel);
    if (!state.list.length) {
      var nm = makeBlankMeeting('새 회의', todayISO());
      state.meetings[nm.id] = nm;
      state.list.push({ id: nm.id, title: nm.title, date: nm.date });
      state.activeId = nm.id;
      state.fresh = false;
      saveMeetingAll(nm);
    } else {
      if (state.activeId === id) state.activeId = state.list[0].id;
      state.fresh = false;
      saveList();
    }
    closeSheet(true);
    renderAll();
    toast('회의를 삭제했어요');
  }
  function makeBlankMeeting(title, date) {
    return { id: uid('m'), title: title, date: date, memo: '', participants: [], decisions: [], todos: [], schedules: [], loose: [], images: [], audios: [] };
  }

  /* ---------- 새 회의 ---------- */
  function openNewMeetingSheet() {
    openSheet(
      '<h2 class="sheet-title">새 회의</h2>' +
      '<p class="sheet-desc">제목과 날짜를 넣으면 바로 시작할 수 있어요. 메모를 붙여넣고 ‘뚝딱 정리하기’를 눌러 보세요.</p>' +
      '<div class="field"><label for="nTitle">회의 제목</label><input id="nTitle" class="input" maxlength="60" placeholder="예: 1월 정기 운영회의"></div>' +
      '<div class="field"><label for="nDate">회의 날짜</label><input id="nDate" class="input" type="date" value="' + todayISO() + '"></div>' +
      '<div class="sheet-actions">' +
        '<button type="button" class="btn-quiet" data-sheet-close>취소</button>' +
        '<button type="button" class="btn-primary" id="btnCreateMeeting">회의 만들기</button>' +
      '</div>',
      { label: '새 회의', onMount: function (panel) {
          panel.querySelector('#btnCreateMeeting').addEventListener('click', function () {
            var title = panel.querySelector('#nTitle').value.trim() || '새 회의';
            var date = panel.querySelector('#nDate').value || todayISO();
            materialize();
            var nm = makeBlankMeeting(title, date);
            state.meetings[nm.id] = nm;
            state.list.push({ id: nm.id, title: nm.title, date: nm.date });
            state.activeId = nm.id;
            state.fresh = false;
            saveMeetingAll(nm);
            closeSheet(true);
            switchTab('organize');
            toast('새 회의를 만들었어요 · 메모를 붙여넣고 뚝딱 정리해 보세요');
          });
          var inp = panel.querySelector('#nTitle');
          if (inp) setTimeout(function () { try { inp.focus(); } catch (e) {} }, 280);
        } }
    );
  }

  /* ---------- 참석자 ---------- */
  function openPersonSheet(personId) {
    var m = activeMeeting();
    if (!m) return;
    var p = personId ? m.participants.find(function (x) { return x.id === personId; }) : null;
    openSheet(
      '<h2 class="sheet-title">' + (p ? '참석자 수정' : '참석자 추가') + '</h2>' +
      '<div class="field"><label for="pName">이름</label><input id="pName" class="input" maxlength="20" value="' + esc(p ? p.name : '') + '" placeholder="예: 김민지"></div>' +
      '<div class="field-row2">' +
        '<div class="field"><label for="pTeam">팀</label><input id="pTeam" class="input" maxlength="16" value="' + esc(p ? p.team : '') + '" placeholder="예: 기획팀"></div>' +
        '<div class="field"><label for="pRole">직함</label><input id="pRole" class="input" maxlength="16" value="' + esc(p ? p.role : '') + '" placeholder="예: 대리"></div>' +
      '</div>' +
      '<div class="sheet-actions">' +
        '<button type="button" class="btn-quiet" data-sheet-close>취소</button>' +
        '<button type="button" class="btn-primary" id="btnSavePerson">저장</button>' +
      '</div>' +
      (p ? '<button type="button" class="sheet-link-danger" id="btnDelPerson">참석자 삭제</button>' : ''),
      { label: p ? '참석자 수정' : '참석자 추가', onMount: function (panel) {
          panel.querySelector('#btnSavePerson').addEventListener('click', function () {
            var name = panel.querySelector('#pName').value.trim();
            if (!name) { toast('이름을 입력해 주세요'); panel.querySelector('#pName').focus(); return; }
            var team = panel.querySelector('#pTeam').value.trim();
            var role = panel.querySelector('#pRole').value.trim();
            if (p) { p.name = name; p.team = team; p.role = role; }
            else { m.participants.push({ id: uid('p'), name: name, team: team, role: role, card: '' }); }
            savePeople(m);
            closeSheet(true);
            renderOrganize();
            toast(p ? '참석자 정보를 수정했어요' : name + ' 님을 참석자로 추가했어요');
          });
          var del = panel.querySelector('#btnDelPerson');
          if (del) del.addEventListener('click', function () {
            confirmSheet('참석자를 삭제할까요?', p.name + (p.team || p.role ? ' (' + [p.team, p.role].filter(Boolean).join(' · ') + ')' : ''), function () {
              m.participants = m.participants.filter(function (x) { return x.id !== p.id; });
              savePeople(m);
              closeSheet(true);
              renderOrganize();
              toast('참석자를 삭제했어요');
            }, '삭제');
          });
        } }
    );
  }

  var pendingCardPid = null;
  function openNamecardSheet(pid) {
    var m = activeMeeting();
    var p = m.participants.find(function (x) { return x.id === pid; });
    if (!p || !p.card) return;
    openSheet(
      '<h2 class="sheet-title">' + esc(p.name) + ' 명함</h2>' +
      '<img class="viewer-img" src="' + esc(p.card) + '" alt="' + esc(p.name) + ' 명함 사진">' +
      '<div class="sheet-actions">' +
        '<button type="button" class="btn-quiet" data-sheet-close>닫기</button>' +
        '<button type="button" class="btn-primary" id="btnChangeCard">명함 바꾸기</button>' +
      '</div>' +
      '<button type="button" class="sheet-link-danger" id="btnRemoveCard">명함 삭제</button>',
      { label: p.name + ' 명함', onMount: function (panel) {
          panel.querySelector('#btnChangeCard').addEventListener('click', function () {
            pendingCardPid = pid;
            $('#hiddenCardInput').click();
          });
          panel.querySelector('#btnRemoveCard').addEventListener('click', function () {
            p.card = '';
            savePeople(m);
            closeSheet(true);
            renderOrganize();
            toast('명함 사진을 삭제했어요');
          });
        } }
    );
  }

  /* ---------- To-Do ---------- */
  function assigneeChips(m, sel) {
    var html = '<button type="button" class="chip-opt' + (sel === '' ? ' is-on' : '') + '" data-assignee="">담당 미정</button>';
    m.participants.forEach(function (p, i) {
      html += '<button type="button" class="chip-opt' + (sel === p.name ? ' is-on' : '') + '" data-assignee="' + esc(p.name) + '"><span class="dot" style="background:' + ['#f39c3d', '#7d5fe0', '#3182f6'][i % 3] + '"></span>' + esc(p.name) + '</button>';
    });
    return html;
  }
  function openTodoSheet(todoId) {
    var m = activeMeeting();
    if (!m) return;
    var t = todoId ? m.todos.find(function (x) { return x.id === todoId; }) : null;
    var sel = t ? (t.assignee || '') : '';
    openSheet(
      '<h2 class="sheet-title">' + (t ? '할 일 수정' : '할 일 추가') + '</h2>' +
      '<div class="field"><label for="tText">할 일</label><input id="tText" class="input" maxlength="90" value="' + esc(t ? t.text : '') + '" placeholder="예: 안내 메일 발송"></div>' +
      '<div class="field"><span class="field-label">담당</span><div class="chip-select" id="tAssignees">' + assigneeChips(m, sel) + '</div></div>' +
      '<div class="field"><label for="tDue">마감일 (선택)</label><input id="tDue" class="input" type="date" value="' + esc(t && t.due ? t.due : '') + '"></div>' +
      '<div class="sheet-actions">' +
        '<button type="button" class="btn-quiet" data-sheet-close>취소</button>' +
        '<button type="button" class="btn-primary" id="btnSaveTodo">저장</button>' +
      '</div>' +
      (t ? '<button type="button" class="sheet-link-danger" id="btnDelTodo">할 일 삭제</button>' : ''),
      { label: t ? '할 일 수정' : '할 일 추가', onMount: function (panel) {
          var box = panel.querySelector('#tAssignees');
          box.addEventListener('click', function (e) {
            var b = e.target.closest('[data-assignee]');
            if (!b) return;
            sel = b.getAttribute('data-assignee') || '';
            $$('.chip-opt', box).forEach(function (x) { x.classList.toggle('is-on', x === b); });
          });
          panel.querySelector('#btnSaveTodo').addEventListener('click', function () {
            var text = panel.querySelector('#tText').value.trim();
            if (!text) { toast('할 일 내용을 입력해 주세요'); panel.querySelector('#tText').focus(); return; }
            var due = panel.querySelector('#tDue').value || '';
            if (t) { t.text = text; t.assignee = sel; t.due = due; }
            else { m.todos.push({ id: uid('t'), text: text, assignee: sel, due: due, done: false, completedAt: '' }); }
            saveTodos(m);
            closeSheet(true);
            renderOrganize();
            toast(t ? '할 일을 수정했어요' : '할 일을 추가했어요');
          });
          var del = panel.querySelector('#btnDelTodo');
          if (del) del.addEventListener('click', function () {
            confirmSheet('할 일을 삭제할까요?', t.text, function () {
              m.todos = m.todos.filter(function (x) { return x.id !== t.id; });
              saveTodos(m);
              closeSheet(true);
              renderOrganize();
              toast('할 일을 삭제했어요');
            }, '삭제');
          });
          if (!t) setTimeout(function () { try { panel.querySelector('#tText').focus(); } catch (e) {} }, 280);
        } }
    );
  }
  function toggleTodo(id) {
    var m = activeMeeting();
    if (!m) return;
    var t = m.todos.find(function (x) { return x.id === id; });
    if (!t) return;
    t.done = !t.done;
    t.completedAt = t.done ? todayISO() : '';
    saveTodos(m);
    renderOrganize();
  }

  /* ---------- 결정사항 ---------- */
  function openDecisionSheet(decId) {
    var m = activeMeeting();
    if (!m) return;
    var d = decId ? m.decisions.find(function (x) { return x.id === decId; }) : null;
    openSheet(
      '<h2 class="sheet-title">' + (d ? '결정사항 수정' : '결정사항 추가') + '</h2>' +
      '<div class="field"><label for="dText">결정사항</label><textarea id="dText" class="textarea" maxlength="160" placeholder="예: 12월 예산은 300만원으로 확정하기로 함">' + esc(d ? d.text : '') + '</textarea></div>' +
      '<div class="sheet-actions">' +
        '<button type="button" class="btn-quiet" data-sheet-close>취소</button>' +
        '<button type="button" class="btn-primary" id="btnSaveDecision">저장</button>' +
      '</div>' +
      (d ? '<button type="button" class="sheet-link-danger" id="btnDelDecision">결정사항 삭제</button>' : ''),
      { label: d ? '결정사항 수정' : '결정사항 추가', onMount: function (panel) {
          panel.querySelector('#btnSaveDecision').addEventListener('click', function () {
            var text = cleanText(panel.querySelector('#dText').value);
            if (!text) { toast('결정사항을 입력해 주세요'); panel.querySelector('#dText').focus(); return; }
            if (d) d.text = text; else m.decisions.push({ id: uid('d'), text: text });
            saveDecisions(m);
            closeSheet(true);
            renderOrganize();
            toast(d ? '결정사항을 수정했어요' : '결정사항을 추가했어요');
          });
          var del = panel.querySelector('#btnDelDecision');
          if (del) del.addEventListener('click', function () {
            confirmSheet('결정사항을 삭제할까요?', d.text, function () {
              m.decisions = m.decisions.filter(function (x) { return x.id !== d.id; });
              saveDecisions(m);
              closeSheet(true);
              renderOrganize();
              toast('결정사항을 삭제했어요');
            }, '삭제');
          });
        } }
    );
  }

  /* ---------- 일정 ---------- */
  function openScheduleSheet(schId) {
    var m = activeMeeting();
    if (!m) return;
    var s = schId ? m.schedules.find(function (x) { return x.id === schId; }) : null;
    openSheet(
      '<h2 class="sheet-title">' + (s ? '일정 수정' : '일정 추가') + '</h2>' +
      '<div class="field"><label for="sText">일정 내용</label><input id="sText" class="input" maxlength="90" value="' + esc(s ? s.text : '') + '" placeholder="예: 예산 검토"></div>' +
      '<div class="field-row2">' +
        '<div class="field"><label for="sDate">날짜</label><input id="sDate" class="input" type="date" value="' + esc(s ? (s.date || m.date) : (m.date || todayISO())) + '"></div>' +
        '<div class="field"><label for="sTime">시간</label><input id="sTime" class="input" type="time" value="' + esc(s ? (s.time || '') : '') + '"></div>' +
      '</div>' +
      '<div class="sheet-actions">' +
        '<button type="button" class="btn-quiet" data-sheet-close>취소</button>' +
        '<button type="button" class="btn-primary" id="btnSaveSchedule">저장</button>' +
      '</div>' +
      (s ? '<button type="button" class="sheet-link-danger" id="btnDelSchedule">일정 삭제</button>' : ''),
      { label: s ? '일정 수정' : '일정 추가', onMount: function (panel) {
          panel.querySelector('#btnSaveSchedule').addEventListener('click', function () {
            var text = panel.querySelector('#sText').value.trim();
            if (!text) { toast('일정 내용을 입력해 주세요'); panel.querySelector('#sText').focus(); return; }
            var date = panel.querySelector('#sDate').value || m.date || todayISO();
            var time = panel.querySelector('#sTime').value || '';
            if (s) { s.text = text; s.date = date; s.time = time; }
            else { m.schedules.push({ id: uid('s'), date: date, time: time, text: text }); }
            saveSchedules(m);
            closeSheet(true);
            renderOrganize();
            toast(s ? '일정을 수정했어요' : '일정을 추가했어요');
          });
          var del = panel.querySelector('#btnDelSchedule');
          if (del) del.addEventListener('click', function () {
            confirmSheet('일정을 삭제할까요?', s.text, function () {
              m.schedules = m.schedules.filter(function (x) { return x.id !== s.id; });
              saveSchedules(m);
              closeSheet(true);
              renderOrganize();
              toast('일정을 삭제했어요');
            }, '삭제');
          });
        } }
    );
  }

  /* ---------- 정리 못한 줄 옮기기 ---------- */
  function openMoveSheet(looseId) {
    var m = activeMeeting();
    if (!m) return;
    var l = m.loose.find(function (x) { return x.id === looseId; });
    if (!l) return;
    openSheet(
      '<h2 class="sheet-title">정리 못한 줄</h2>' +
      '<p class="sheet-desc">' + esc(l.text) + '</p>' +
      '<p class="sheet-desc" style="margin-top:6px;color:#8b95a1;font-size:13px">어디로 옮길까요?</p>' +
      '<div class="pick-list">' +
        '<button type="button" class="pick-btn" data-move="decision"><span class="badge-sq blue">01</span><span>핵심 결정사항으로<small>결정사항 목록에 담아요</small></span></button>' +
        '<button type="button" class="pick-btn" data-move="todo"><span class="badge-sq blue">02</span><span>약속 To-Do로<small>할 일 목록에 담아요</small></span></button>' +
        '<button type="button" class="pick-btn" data-move="schedule"><span class="badge-sq blue">03</span><span>타임스케줄로<small>시간이 있으면 시간순으로 담아요</small></span></button>' +
      '</div>' +
      '<div class="sheet-actions">' +
        '<button type="button" class="btn-quiet" data-sheet-close>닫기</button>' +
        '<button type="button" class="btn-danger-soft" id="btnDelLoose">줄 삭제</button>' +
      '</div>',
      { label: '정리 못한 줄 옮기기', onMount: function (panel) {
          function removeLoose() { m.loose = m.loose.filter(function (x) { return x.id !== l.id; }); }
          panel.addEventListener('click', function (e) {
            var b = e.target.closest('[data-move]');
            if (!b) return;
            var kind = b.getAttribute('data-move');
            var text = l.text;
            if (kind === 'decision') {
              removeLoose();
              m.decisions.push({ id: uid('d'), text: cleanText(text) });
              saveLoose(m); saveDecisions(m);
              closeSheet(true); renderOrganize();
              toast('01 핵심 결정사항에 담았어요');
            } else if (kind === 'todo') {
              var du = extractDue(text, m.date || todayISO());
              var who = extractAssignee(du.rest, m.participants) || '';
              removeLoose();
              m.todos.push({ id: uid('t'), text: cleanText(du.rest) || cleanText(text), assignee: who, due: du.due || '', done: false, completedAt: '' });
              saveLoose(m); saveTodos(m);
              closeSheet(true); renderOrganize();
              toast('02 약속 To-Do에 담았어요');
            } else {
              var tm = extractLeadingTime(text);
              removeLoose();
              m.schedules.push({ id: uid('s'), date: m.date || todayISO(), time: tm ? tm.time : '', text: cleanText(tm ? tm.rest : text) });
              saveLoose(m); saveSchedules(m);
              closeSheet(true); renderOrganize();
              toast('03 타임스케줄에 담았어요');
            }
          });
          panel.querySelector('#btnDelLoose').addEventListener('click', function () {
            removeLoose(); saveLoose(m); closeSheet(true); renderOrganize(); toast('줄을 삭제했어요');
          });
        } }
    );
  }

  /* ---------- 이미지 뷰어 ---------- */
  var pendingAddImage = false;
  function openImageViewer(idx) {
    var m = activeMeeting();
    var im = m.images[idx];
    if (!im) return;
    openSheet(
      '<h2 class="sheet-title">' + esc(im.name || '첨부 이미지') + '</h2>' +
      '<img class="viewer-img" src="' + esc(im.src) + '" alt="' + esc(im.name || '첨부 이미지') + '">' +
      '<div class="sheet-actions">' +
        '<button type="button" class="btn-quiet" data-sheet-close>닫기</button>' +
        '<button type="button" class="btn-primary" id="btnAddImg">사진 추가</button>' +
      '</div>' +
      '<button type="button" class="sheet-link-danger" id="btnDelImg">이 사진 삭제</button>',
      { label: '첨부 이미지', onMount: function (panel) {
          panel.querySelector('#btnAddImg').addEventListener('click', function () {
            pendingAddImage = true;
            $('#hiddenImageInput').click();
          });
          panel.querySelector('#btnDelImg').addEventListener('click', function () {
            m.images.splice(idx, 1);
            saveImages(m);
            closeSheet(true);
            renderOrganize();
            toast('사진을 삭제했어요');
          });
        } }
    );
  }

  /* ---------- 공유 시트 ---------- */
  function shareText(m) {
    var out = [];
    out.push('[회의뚝딱] ' + (m.title || '제목 없는 회의'));
    out.push(fmtFull(m.date) + (m.participants.length ? ' · 참석 ' + m.participants.length + '명' : ''));
    out.push('');
    out.push('01 핵심 결정사항');
    if (m.decisions.length) m.decisions.forEach(function (d) { out.push('• ' + d.text); });
    else out.push('• 없음');
    out.push('');
    out.push('02 약속 To-Do');
    if (m.todos.length) m.todos.forEach(function (t) {
      var meta = [t.assignee, t.due ? fmtShort(t.due) + ' ' + ddayLabel(t.due) : ''].filter(Boolean).join(' · ');
      out.push((t.done ? '☑ ' : '☐ ') + t.text + (meta ? ' (' + meta + ')' : ''));
    });
    else out.push('☐ 없음');
    out.push('');
    out.push('03 타임스케줄');
    if (m.schedules.length) m.schedules.forEach(function (s) {
      var ft = fmtTime(s.time);
      var pre = (s.date && s.date !== m.date) ? fmtMonthDay(s.date) + ' ' : '';
      out.push(pre + (ft ? ft.raw : '--:--') + ' ' + s.text);
    });
    else out.push('없음');
    out.push('');
    out.push('— 회의는 뚝딱, 정리는 한 장 · 회의뚝딱');
    return out.join('\n');
  }
  function openShareSheet(m, text) {
    openSheet(
      '<h2 class="sheet-title">보내기</h2>' +
      '<p class="sheet-desc">요약 카드를 이미지로 저장하거나, 회의 요약을 텍스트로 복사해 카톡 · 메일 어디든 붙여넣어 보내 보세요.</p>' +
      '<button type="button" class="share-opt primary" id="shImg"><span class="so-ic">' + IC.download + '</span><span><b>이미지로 저장 (퀵쉐어)</b><small>요약 카드 PNG 1080 × 1440</small></span></button>' +
      '<button type="button" class="share-opt" id="shCopy"><span class="so-ic">' + IC.copy + '</span><span><b id="shCopyTitle">요약 텍스트 복사</b><small id="shCopySub">결정 · 할 일 · 타임스케줄을 글로</small></span></button>' +
      '<div class="share-box" id="shBox" tabindex="0" aria-label="공유용 요약 텍스트">' + esc(text) + '</div>' +
      '<p class="share-hint">복사 버튼을 누르거나, 아래 글을 길게 눌러 직접 복사할 수도 있어요.</p>' +
      '<p class="rec-foot" style="margin-top:10px">서버로 보내지 않아요. 이미지와 글 모두 이 기기에서 만들어요.</p>',
      { label: '보내기', onMount: function (panel) {
          var canClip = !!(navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext);
          if (!canClip) {
            panel.querySelector('#shCopyTitle').textContent = '요약 텍스트 선택';
            panel.querySelector('#shCopySub').textContent = '아래 글을 길게 눌러 복사해요';
          }
          panel.querySelector('#shImg').addEventListener('click', function () { saveCardImage(); });
          panel.querySelector('#shCopy').addEventListener('click', function () {
            var box = panel.querySelector('#shBox');
            var selectBox = function () {
              try {
                var range = document.createRange(); range.selectNodeContents(box);
                var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
                box.classList.add('is-picked');
              } catch (e) {}
            };
            if (!canClip) { selectBox(); toast('아래 글을 길게 눌러 복사해 주세요'); return; }
            copyText(text).then(function (ok) {
              if (ok) toast('요약 텍스트를 복사했어요 · 원하는 곳에 붙여넣어 보내세요');
              else { selectBox(); toast('아래 글을 길게 눌러 복사해 주세요'); }
            });
          });
        } }
    );
  }
  function copyText(t) {
    return new Promise(function (resolve) {
      try {
        if (navigator.clipboard && window.isSecureContext && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(t).then(function () { resolve(true); }, function () { resolve(fallbackCopy(t)); });
          return;
        }
      } catch (e) {}
      resolve(fallbackCopy(t));
    });
  }
  function fallbackCopy(t) {
    try {
      var ta = document.createElement('textarea');
      ta.value = t;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, t.length);
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  function saveCardImage() {
    var m = activeMeeting();
    if (!m) return;
    var name = '회의뚝딱_요약카드_' + (m.date || todayISO()) + '.png';
    getCardBlob(function (blob) {
      if (!blob) { toast('이미지를 만들지 못했어요'); return; }
      try {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = name;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 8000);
        toast('요약 카드 이미지를 저장했어요');
      } catch (e) { toast('이 환경에서는 이미지 저장을 할 수 없어요'); }
    });
  }
  function shareCard() {
    var m = activeMeeting();
    if (!m) return;
    var text = shareText(m);
    getCardBlob(function (blob) {
      var file = null;
      try { if (blob) file = new File([blob], '회의뚝딱_요약카드_' + (m.date || todayISO()) + '.png', { type: 'image/png' }); } catch (e) { file = null; }
      if (navigator.share) {
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            navigator.share({ files: [file], title: '회의뚝딱 · ' + (m.title || '회의'), text: text }).catch(function (err) {
              if (!err || err.name !== 'AbortError') openShareSheet(m, text);
            });
            return;
          } catch (e) {}
        }
        try {
          navigator.share({ title: '회의뚝딱 · ' + (m.title || '회의'), text: text }).catch(function (err) {
            if (!err || err.name !== 'AbortError') openShareSheet(m, text);
          });
          return;
        } catch (e) {}
      }
      openShareSheet(m, text);
    });
  }

  /* ---------- 메모 정리 ---------- */
  function organizeMemo() {
    var m = activeMeeting();
    if (!m) return;
    var memoEl = $('#memoInput');
    if (memoEl) m.memo = memoEl.value;
    var text = (m.memo || '').trim();
    if (!text) {
      toast('먼저 회의 메모를 붙여넣거나 입력해 주세요');
      if (memoEl) { memoEl.focus(); memoEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
      return;
    }
    var res = parseMemo(text, m);
    var total = res.decisions.length + res.todos.length + res.schedules.length + res.loose.length;
    if (!total) { toast('정리할 문장을 찾지 못했어요'); return; }
    m.decisions = res.decisions;
    m.todos = res.todos;
    m.schedules = res.schedules;
    m.loose = res.loose;
    clearTimeout(memoDebounce);
    saveMemo(m); saveDecisions(m); saveTodos(m); saveSchedules(m); saveLoose(m);
    renderOrganize();
    var sec = $('#sec-decisions');
    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast('뚝딱 정리했어요 · 결정 ' + res.decisions.length + ' · 할 일 ' + res.todos.length + ' · 일정 ' + res.schedules.length);
  }

  function findPeople() {
    var m = activeMeeting();
    if (!m) return;
    var text = m.memo || '';
    var memoEl = $('#memoInput');
    if (memoEl) text = memoEl.value;
    if (!text.trim()) { toast('먼저 회의 메모를 입력해 주세요'); return; }
    var found = scanParticipants(text, m);
    if (!found.length) {
      var inText = m.participants.filter(function (p) { return p.name && text.indexOf(p.name) >= 0; }).length;
      if (inText) toast('본문의 참석자 ' + inText + '명이 이미 모두 들어 있어요');
      else toast('본문에서 새 참석자를 찾지 못했어요');
      return;
    }
    found.forEach(function (f) { m.participants.push({ id: uid('p'), name: f.name, team: f.team || '', role: f.role || '', card: '' }); });
    savePeople(m);
    renderOrganize();
    toast('본문에서 참석자 ' + found.length + '명을 찾았어요 · ' + found.map(function (f) { return f.name + (f.role ? ' ' + f.role : ''); }).join(', '));
  }

  /* ============================================================
     오디오 재생 · 첨부
     ============================================================ */
  var audioEl = null;
  var audioState = { id: null };

  function updateAudioButtons() {
    $$('.audio-play').forEach(function (b) {
      var id = b.getAttribute('data-id');
      var playing = audioState.id === id && audioEl && !audioEl.paused;
      b.innerHTML = playing ? IC.pause : IC.play;
      b.setAttribute('aria-label', playing ? '일시정지' : '재생');
    });
  }
  function stopAudio() {
    if (audioEl) { try { audioEl.pause(); } catch (e) {} }
    audioEl = null; audioState.id = null;
  }
  function toggleAudio(id) {
    var m = activeMeeting();
    if (!m) return;
    var a = m.audios.find(function (x) { return x.id === id; });
    if (!a) return;
    if (audioState.id === id && audioEl) {
      if (audioEl.paused) audioEl.play().catch(function () { toast('재생할 수 없어요'); });
      else audioEl.pause();
      updateAudioButtons();
      return;
    }
    stopAudio();
    try {
      audioEl = new Audio(a.src);
      audioState.id = id;
      audioEl.onended = function () { stopAudio(); updateAudioButtons(); };
      audioEl.onpause = updateAudioButtons;
      audioEl.onplay = updateAudioButtons;
      audioEl.play().catch(function () { toast('이 기기에서 재생할 수 없는 형식이에요'); stopAudio(); updateAudioButtons(); });
      updateAudioButtons();
    } catch (e) { toast('재생할 수 없어요'); }
  }
  function addAudioFile(file) {
    if (!file) return;
    var m = activeMeeting();
    if (!m) return;
    if (file.size > 3.5 * 1024 * 1024) { toast('3.5MB 이하 오디오 파일만 첨부할 수 있어요'); return; }
    var fr = new FileReader();
    fr.onload = function () {
      var src = String(fr.result || '');
      var item = { id: uid('a'), name: file.name || '오디오 파일', src: src, dur: 0 };
      if (src.length > 1500000) {
        try {
          var url = URL.createObjectURL(file);
          item.src = url; item.temp = true;
        } catch (e) {}
      }
      m.audios.push(item);
      saveAudios(m);
      renderOrganize();
      toast('오디오 파일을 첨부했어요 · ' + (item.name || ''));
      /* 길이는 뒤에서 읽어와 조용히 채워 넣기 */
      readAudioDuration(src, function (dur) {
        if (!dur) return;
        item.dur = dur;
        var cur = activeMeeting();
        if (cur && cur.id === m.id && cur.audios.some(function (a) { return a.id === item.id; })) {
          saveAudios(cur);
          renderOrganize();
        }
      });
    };
    fr.onerror = function () { toast('파일을 읽을 수 없어요'); };
    fr.readAsDataURL(file);
  }

  /* ============================================================
     녹음하며 받아쓰기 바텀시트
     ============================================================ */
  var rec = null;

  function recordSheetHTML() {
    var bars = '';
    for (var i = 0; i < 7; i++) bars += '<i></i>';
    return '<h2 class="sheet-title">회의 녹음</h2>' +
      '<p class="sheet-desc">말하는 대로 받아쓰기 글도 함께 쌓여요. 받아쓰기는 브라우저 음성 인식 기능을 쓰고, 받아쓴 글은 메모에서 고칠 수 있어요.</p>' +
      '<div class="rec-area">' +
        '<div class="rec-timer" id="recTimer" aria-live="off">00:00</div>' +
        '<div class="rec-wave" id="recWave" aria-hidden="true">' + bars + '</div>' +
        '<p class="rec-live" id="recLive">녹음을 시작하면 받아쓴 말이 여기에 보여요.</p>' +
        '<div class="rec-notice" id="recNotice" hidden></div>' +
        '<div class="rec-alt" id="recAlt" hidden>' +
          '<button type="button" class="btn-soft" id="recToMemo">메모에 붙여넣기</button>' +
          '<button type="button" class="btn-soft" id="recAttachAudio">' + IC.mic + ' 오디오 파일 첨부</button>' +
        '</div>' +
      '</div>' +
      '<button type="button" class="rec-main-btn" id="recMainBtn">' + IC.check + ' 녹음 끝내기</button>' +
      '<button type="button" class="rec-close-link" id="recCloseLink">녹음 끝내고 닫기</button>' +
      '<p class="rec-foot">녹음 파일은 이 기기 안에만 저장되고 서버로 보내지 않아요.</p>';
  }

  function openRecordSheet() {
    if (!activeMeeting()) return;
    if (rec) cleanupRecording(rec);
    rec = {
      meetingId: state.activeId,
      t0: Date.now(),
      elapsed: 0,
      transcript: '',
      final: '',
      chunks: [],
      stream: null,
      mr: null,
      recognition: null,
      speechOk: false,
      speechErr: '',
      micErr: '',
      timerId: null,
      panel: null,
      closed: false
    };
    openSheet(recordSheetHTML(), {
      label: '회의 녹음',
      onMount: function (panel) {
        rec.panel = panel;
        startRecording(panel);
        panel.querySelector('#recMainBtn').addEventListener('click', function () { finishRecording('stay'); });
        panel.querySelector('#recCloseLink').addEventListener('click', function () { finishRecording('close'); });
        panel.querySelector('#recToMemo').addEventListener('click', function () {
          finishRecording('discard');
          switchTab('organize');
          setTimeout(function () {
            var memo = $('#memoInput');
            if (memo) { memo.scrollIntoView({ behavior: 'smooth', block: 'center' }); memo.focus(); }
          }, 120);
        });
        panel.querySelector('#recAttachAudio').addEventListener('click', function () {
          finishRecording('discard');
          $('#hiddenAudioInput').click();
        });
      },
      onClose: function () {
        if (rec) {
          cleanupRecording(rec);
          rec = null;
          toast('녹음을 취소했어요');
        }
      }
    });
  }

  function startRecording(panel) {
    var r = rec;
    r.timerId = setInterval(function () {
      if (!rec || rec !== r || !document.body.contains(panel)) { clearInterval(r.timerId); return; }
      r.elapsed = Math.floor((Date.now() - r.t0) / 1000);
      var te = panel.querySelector('#recTimer');
      if (te) te.textContent = fmtDur(r.elapsed);
    }, 250);

    /* 스트림 · MediaRecorder */
    (function () {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
        r.micErr = 'no-api';
        updateRecNotice(panel);
        return;
      }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        if (rec !== r || r.closed) { try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} return; }
        r.stream = stream;
        try {
          var mr = new MediaRecorder(stream);
          r.mr = mr;
          mr.ondataavailable = function (e) { if (e.data && e.data.size) r.chunks.push(e.data); };
          mr.start();
        } catch (e) { r.micErr = 'recorder'; updateRecNotice(panel); }
      }).catch(function (err) {
        r.micErr = (err && err.name) || 'denied';
        updateRecNotice(panel);
      });
    })();

    /* 음성 인식(받아쓰기) */
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      r.speechOk = false; r.speechErr = 'unsupported';
      updateRecNotice(panel);
    } else {
      try {
        var sr = new SR();
        r.recognition = sr;
        r.speechOk = true;
        sr.lang = 'ko-KR';
        sr.continuous = true;
        sr.interimResults = true;
        sr.onresult = function (e) {
          if (rec !== r) return;
          var interim = '';
          for (var i = e.resultIndex; i < e.results.length; i++) {
            var res = e.results[i];
            var txt = (res[0] && res[0].transcript) || '';
            if (res.isFinal) r.final += txt.trim() + ' ';
            else interim += txt;
          }
          r.transcript = (r.final + interim).trim();
          var live = panel.querySelector('#recLive');
          if (live) {
            live.hidden = false;
            live.classList.add('has-text');
            live.textContent = r.transcript;
            live.scrollTop = live.scrollHeight;
          }
        };
        sr.onerror = function (ev) {
          if (rec !== r) return;
          var code = (ev && ev.error) || 'error';
          if (code === 'no-speech' || code === 'aborted') return;
          r.speechErr = code;
          r.speechOk = false;
          try { sr.stop(); } catch (e) {}
          updateRecNotice(panel);
        };
        sr.onend = function () {
          if (rec !== r || r.closed || !r.speechOk || r.speechErr) return;
          try { sr.start(); } catch (e) {}
        };
        sr.start();
      } catch (e) {
        r.speechOk = false; r.speechErr = 'start-failed';
        updateRecNotice(panel);
      }
    }
  }

  function updateRecNotice(panel) {
    if (!rec || !panel) return;
    var notice = panel.querySelector('#recNotice');
    var alt = panel.querySelector('#recAlt');
    var live = panel.querySelector('#recLive');
    if (!notice) return;
    var msgs = [];
    if (!rec.speechOk || rec.speechErr) {
      msgs.push('이 환경에서는 브라우저 음성 인식(받아쓰기)을 쓸 수 없어요. 메모에 직접 붙여넣거나 오디오 파일을 첨부해 주세요.');
    }
    if (rec.micErr) {
      msgs.push('마이크를 열 수 없어 지금은 시간만 재고 있어요.');
    }
    if (msgs.length) {
      notice.hidden = false;
      notice.textContent = msgs.join(' ');
      if (alt) alt.hidden = false;
      if (live && !live.classList.contains('has-text')) live.hidden = true;
    } else {
      notice.hidden = true;
      if (alt) alt.hidden = true;
      if (live) live.hidden = false;
    }
  }

  function cleanupRecording(r) {
    if (!r) return;
    r.closed = true;
    try { clearInterval(r.timerId); } catch (e) {}
    if (r.recognition) {
      try { r.recognition.onend = null; r.recognition.onresult = null; r.recognition.onerror = null; r.recognition.stop(); } catch (e) {}
    }
    if (r.mr && r.mr.state !== 'inactive') { try { r.mr.stop(); } catch (e) {} }
    if (r.stream) { try { r.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} }
  }

  function finishRecording(mode) {
    if (!rec) return;
    var r = rec;
    var panel = r.panel;
    rec = null;
    if (activeSheet) activeSheet.onClose = null;
    if (mode === 'discard') { cleanupRecording(r); closeSheet(true); return; }
    r.closed = true;
    try { clearInterval(r.timerId); } catch (e) {}
    if (r.recognition) { try { r.recognition.onend = null; r.recognition.onresult = null; r.recognition.onerror = null; r.recognition.stop(); } catch (e) {} }
    var elapsed = Math.max(r.elapsed, Math.round((Date.now() - r.t0) / 1000));

    var finalize = function (blob) {
      if (r.stream) { try { r.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} }
      var m = getMeeting(r.meetingId);
      var transcript = (r.transcript || r.final || '').replace(/[ \t]+/g, ' ').trim();
      var gotSomething = false;
      if (m) {
        if (transcript) {
          m.memo = (m.memo ? m.memo.replace(/\s+$/, '') + '\n' : '') + transcript;
          saveMemo(m);
          gotSomething = true;
        }
        if (blob && blob.size > 0) {
          blobToDataURL(blob).then(function (dataUrl) {
            var item = { id: uid('a'), name: '회의 녹음 ' + fmtDur(elapsed), src: dataUrl || '', dur: elapsed };
            if (!dataUrl || dataUrl.length > 1500000) {
              try { item.src = URL.createObjectURL(blob); item.temp = true; } catch (e) {}
            }
            m.audios.push(item);
            saveAudios(m);
            afterRecordSaved(mode, elapsed, transcript, gotSomething || true);
          });
          return;
        }
      }
      afterRecordSaved(mode, elapsed, transcript, gotSomething);
    };

    if (r.mr && r.mr.state !== 'inactive') {
      var timer = setTimeout(function () { finalize(r.chunks.length ? new Blob(r.chunks, { type: (r.mr && r.mr.mimeType) || 'audio/webm' }) : null); }, 500);
      r.mr.addEventListener('stop', function () {
        clearTimeout(timer);
        var blob = r.chunks.length ? new Blob(r.chunks, { type: r.mr.mimeType || 'audio/webm' }) : null;
        finalize(blob);
      }, { once: true });
      try { r.mr.stop(); } catch (e) { clearTimeout(timer); finalize(null); }
    } else {
      finalize(r.chunks.length ? new Blob(r.chunks, { type: 'audio/webm' }) : null);
    }
  }

  function afterRecordSaved(mode, elapsed, transcript, saved) {
    if (mode === 'close') {
      closeSheet(true);
      switchTab('organize');
      toast(transcript ? '녹음을 끝냈어요 · 받아쓴 내용을 회의 메모에 담았어요' : '녹음을 끝냈어요');
      return;
    }
    /* stay: 저장 완료 화면 */
    var panel = $('#sheetRoot .sheet-panel');
    if (!panel) return;
    var bars = '';
    for (var i = 0; i < 7; i++) bars += '<i></i>';
    panel.innerHTML = '<div class="sheet-handle" aria-hidden="true"></div>' +
      '<h2 class="sheet-title">회의 녹음</h2>' +
      '<p class="sheet-desc">' + (transcript ? '받아쓴 내용을 회의 메모에 담았어요.' : '녹음을 저장했어요. 받아쓴 글이 없으면 메모에 직접 붙여넣거나 오디오 파일을 첨부해 보세요.') + '</p>' +
      '<div class="rec-area">' +
        '<div class="rec-timer">' + fmtDur(elapsed) + '</div>' +
        '<div class="rec-wave paused" aria-hidden="true">' + bars + '</div>' +
        '<p class="rec-live' + (transcript ? ' has-text' : '') + '">' + esc(transcript || '받아쓴 글이 없어요.') + '</p>' +
      '</div>' +
      '<button type="button" class="rec-main-btn" id="recDoneBtn">' + IC.check + ' 닫기</button>' +
      '<p class="rec-foot">녹음 파일은 이 기기 안에만 저장되고 서버로 보내지 않아요.</p>';
    if (activeSheet) activeSheet.onClose = null;
    var b = panel.querySelector('#recDoneBtn');
    if (b) b.addEventListener('click', function () { closeSheet(true); });
    renderOrganize();
    if (transcript) toast('받아쓴 내용을 회의 메모에 담았어요');
  }

  /* ============================================================
     데이터 조작
     ============================================================ */
  function openMeeting(id) {
    if (!state.meetings[id]) return;
    state.activeId = id;
    stopAudio();
    lsSet(K.active, id);
    switchTab('organize');
  }
  function setTheme(theme) {
    if (!['paper', 'ink', 'mint'].includes(theme)) return;
    state.settings.theme = theme;
    saveSettings();
    if (state.tab === 'card') renderCardTab();
    if (state.tab === 'settings') renderSettings();
    if (state.tab !== 'card' && state.tab !== 'settings') renderDock();
  }
  function restoreSample() {
    materialize();
    var s = sampleMeeting();
    if (!state.meetings[s.id]) {
      state.meetings[s.id] = s;
      state.list.push({ id: s.id, title: s.title, date: s.date });
    } else {
      state.meetings[s.id] = s;
      state.list.forEach(function (it) { if (it.id === s.id) { it.title = s.title; it.date = s.date; } });
    }
    state.activeId = s.id;
    state.fresh = false;
    saveMeetingAll(s);
    closeSheet(true);
    switchTab('organize');
    toast('샘플 회의를 복원했어요');
  }
  function wipeAll() {
    try {
      if (LS) {
        var keys = [];
        for (var i = 0; i < LS.length; i++) { var k = LS.key(i); if (k && k.indexOf('mt.') === 0) keys.push(k); }
        keys.forEach(function (k) { LS.removeItem(k); });
      }
    } catch (e) {}
    state.settings = { theme: 'paper' };
    state.fresh = true;
    var s = sampleMeeting();
    state.list = [{ id: s.id, title: s.title, date: s.date }];
    state.meetings = {};
    state.meetings[s.id] = s;
    state.activeId = s.id;
    stopAudio();
    closeSheet(true);
    switchTab('organize');
    toast('모든 회의록을 지웠어요 · 샘플 회의로 돌아왔어요');
  }

  /* ============================================================
     전역 이벤트
     ============================================================ */
  document.addEventListener('click', function (e) {
    var closer = e.target.closest('[data-sheet-close]');
    if (closer && closer.closest('#sheetRoot')) {
      e.preventDefault();
      dismissSheet();
      return;
    }
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.getAttribute('data-act');
    var id = el.getAttribute('data-id');
    switch (act) {
      case 'tab': switchTab(el.getAttribute('data-tab')); break;
      case 'open-settings': switchTab('settings'); break;
      case 'open-record': openRecordSheet(); break;
      case 'go-card': switchTab('card'); break;
      case 'edit-meeting': openMeetingSheet(); break;
      case 'open-meeting': openMeeting(id); break;
      case 'new-meeting': openNewMeetingSheet(); break;
      case 'restore-sample': restoreSample(); break;
      case 'wipe-all':
        confirmSheet('모든 회의록을 지울까요?', '이 기기에 저장된 회의 · 참석자 · 사진 · 녹음이 모두 지워지고 샘플 회의로 돌아가요. 되돌릴 수 없어요.', wipeAll, '모두 지우기');
        break;
      case 'set-theme': setTheme(el.getAttribute('data-theme')); break;
      case 'save-image': saveCardImage(); break;
      case 'share-card': shareCard(); break;
      case 'toggle-todo': toggleTodo(id); break;
      case 'edit-todo': openTodoSheet(id); break;
      case 'add-todo': openTodoSheet(null); break;
      case 'edit-decision': openDecisionSheet(id); break;
      case 'add-decision': openDecisionSheet(null); break;
      case 'edit-schedule': openScheduleSheet(id); break;
      case 'add-schedule': openScheduleSheet(null); break;
      case 'move-loose': openMoveSheet(id); break;
      case 'add-person': openPersonSheet(null); break;
      case 'edit-person': openPersonSheet(id); break;
      case 'attach-card':
        var mm = activeMeeting();
        var pp = mm && mm.participants.find(function (x) { return x.id === id; });
        if (pp && pp.card) openNamecardSheet(id);
        else { pendingCardPid = id; $('#hiddenCardInput').click(); }
        break;
      case 'find-people': findPeople(); break;
      case 'open-image': openImageViewer(parseInt(el.getAttribute('data-idx'), 10)); break;
      case 'add-image': pendingAddImage = true; $('#hiddenImageInput').click(); break;
      case 'organize': organizeMemo(); break;
      case 'audio-toggle': toggleAudio(id); break;
      case 'audio-del':
        var am = activeMeeting();
        if (am) {
          if (audioState.id === id) stopAudio();
          am.audios = am.audios.filter(function (x) { return x.id !== id; });
          saveAudios(am);
          renderOrganize();
          toast('오디오를 삭제했어요');
        }
        break;
      case 'attach-audio': $('#hiddenAudioInput').click(); break;
      default: break;
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && activeSheet) { e.preventDefault(); dismissSheet(); }
  });

  /* 숨긴 파일 입력 */
  var cardInput = $('#hiddenCardInput');
  cardInput.addEventListener('change', function () {
    var file = cardInput.files && cardInput.files[0];
    cardInput.value = '';
    if (!file || !pendingCardPid) return;
    var m = activeMeeting();
    var p = m && m.participants.find(function (x) { return x.id === pendingCardPid; });
    var pid = pendingCardPid;
    pendingCardPid = null;
    if (!p) return;
    if (file.size > 12 * 1024 * 1024) { toast('12MB 이하 사진만 첨부할 수 있어요'); return; }
    readImageFile(file, function (dataUrl) {
      if (!dataUrl) return;
      var cur = activeMeeting();
      var pp = cur && cur.participants.find(function (x) { return x.id === pid; });
      if (!pp) return;
      pp.card = dataUrl;
      savePeople(cur);
      closeSheet(true);
      renderOrganize();
      toast(pp.name + ' 님의 명함 사진을 첨부했어요');
    });
  });

  var imageInput = $('#hiddenImageInput');
  imageInput.addEventListener('change', function () {
    var file = imageInput.files && imageInput.files[0];
    imageInput.value = '';
    if (!file) return;
    if (file.size > 12 * 1024 * 1024) { toast('12MB 이하 사진만 첨부할 수 있어요'); return; }
    readImageFile(file, function (dataUrl) {
      var m = activeMeeting();
      if (!m || !dataUrl) return;
      m.images.push({ id: uid('img'), name: (file.name || '사진').replace(/\.[^.]+$/, ''), src: dataUrl });
      saveImages(m);
      closeSheet(true);
      renderOrganize();
      toast('사진을 첨부했어요');
    });
  });

  var audioInput = $('#hiddenAudioInput');
  audioInput.addEventListener('change', function () {
    var file = audioInput.files && audioInput.files[0];
    audioInput.value = '';
    if (file) addAudioFile(file);
  });

  /* ============================================================
     시작
     ============================================================ */
  load();
  renderAll();

  /* 바깥(테스트)에서 확인용으로 열어 둠 */
  window.__MT = {
    state: state,
    parseMemo: parseMemo,
    extractDue: extractDue,
    extractLeadingTime: extractLeadingTime,
    scanParticipants: scanParticipants,
    shareText: shareText,
    drawCard: drawCard,
    getCardBlob: getCardBlob,
    switchTab: switchTab,
    toast: toast
  };
})();
