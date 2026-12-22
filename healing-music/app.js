/* 마음쉼 처방전 — 앱 로직 (웹 · 피클 미니앱 · 토스 미니앱 공용)
 * - 의존성 0, 외부 요청 0. 모든 자산은 상대 경로(audio/, fonts/).
 * - 토스 브리지가 있으면(window.UT_TOSS) 복사·공유·이미지 시트·분석 로그에 사용. */
(function (global) {
  'use strict';

  var D = global.HM_DATA;
  var doc = global.document;
  if (!D || !doc) return;

  /* ───────── 유틸 ───────── */
  function $(sel, root) { return (root || doc).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function dotDate(key) { return String(key).replace(/-/g, '.'); }
  function todayLabel() {
    var d = new Date();
    var wd = ['일', '월', '화', '수', '목', '금', '토'][d.getDay()];
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + wd + '요일';
  }
  function fmtTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    sec = Math.floor(sec);
    return Math.floor(sec / 60) + ':' + pad2(sec % 60);
  }
  function storeGet(k) { try { return global.localStorage.getItem(k); } catch (e) { return null; } }
  function storeSet(k, v) { try { global.localStorage.setItem(k, v); } catch (e) { /* 저장 불가 기기 */ } }
  function storeRemove(k) { try { global.localStorage.removeItem(k); } catch (e) { /* noop */ } }

  var toastTimer = null;
  function toast(msg, high) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.toggle('is-high', !!high);
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 2400);
  }

  /* ───────── 아이콘 (인라인 SVG) ───────── */
  var IC = {
    temple: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2a6.8 6.8 0 0 0-6.8 6.8c0 2.2 1 4.1 2.7 5.3v2.9a2.6 2.6 0 0 0 2.6 2.6h3a2.6 2.6 0 0 0 2.6-2.6v-2.9A6.6 6.6 0 0 0 18.8 10 6.8 6.8 0 0 0 12 3.2Z"/><path d="M9.4 9.2l2.6 1.2-1.9 1.8 2.5 1.2M9.6 17.6h4.8"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.2S4 15.4 4 9.6A4.1 4.1 0 0 1 8.1 5.5c1.6 0 3 .9 3.9 2.3.9-1.4 2.3-2.3 3.9-2.3A4.1 4.1 0 0 1 20 9.6c0 5.8-8 10.6-8 10.6Z"/><path d="M7.5 11.4h2.3l1.2-2 1.6 3.4 1.1-1.4h2.8"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19.4 14.2A8 8 0 0 1 9.8 4.6a8.2 8.2 0 1 0 9.6 9.6Z"/><path d="M16.8 5.2l.5 1.4 1.4.5-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.5.5-1.4Z"/></svg>',
    battery: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7.5" width="16" height="9" rx="2.2"/><path d="M21.2 10.8v2.4"/><path d="M6.2 10.5v3"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>',
    loop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3.5l2.5 2.5L17 8.5"/><path d="M4.5 11.5V10a4 4 0 0 1 4-4h11"/><path d="M7 20.5L4.5 18 7 15.5"/><path d="M19.5 12.5V14a4 4 0 0 1-4 4h-11"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="12" rx="2"/><path d="M15.5 8.5V5.8a1.8 1.8 0 0 0-1.8-1.8H5.8A1.8 1.8 0 0 0 4 5.8v8.9a1.8 1.8 0 0 0 1.8 1.8h2.7"/></svg>',
    image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2.2"/><circle cx="8.7" cy="9.8" r="1.6"/><path d="M4.5 16.8l4.6-4.2 3.4 3 2.7-2.3 4.3 3.8"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15.5V4.2M8.2 7.6L12 3.8l3.8 3.8"/><path d="M5.5 12.5v5.2a1.8 1.8 0 0 0 1.8 1.8h9.4a1.8 1.8 0 0 0 1.8-1.8v-5.2"/></svg>',
    cards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.2" y="4" width="11.5" height="15.5" rx="2" transform="rotate(8 14 12)"/><path d="M6.2 7.2L4.6 17.6a1.8 1.8 0 0 0 1.5 2l7.4 1.2"/></svg>',
    top: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5.5M6.5 11L12 5.5 17.5 11"/></svg>',
    rx: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4.5h9.5l4.5 4.5v10.5H5z"/><path d="M8.5 12h7M8.5 15.5h4.5"/><path d="M14.5 4.5V9H19"/></svg>'
  };

  /* ───────── 타로 아트 (1909 RWS 퍼블릭 도메인 오리지널 카드 18장 + 자체 디자인 카드 뒷면) ─────────
   * 앞면: Wikimedia Commons의 Rider-Waite-Smith 1909 (Public Domain) → tarot/{id}.webp (300×510)
   *       피클 미니앱은 window.HM_TAROT_IMG(260×442 base64 data URI)를 사용한다.
   * 뒷면: 딥 미드나잇 인디고 + 앤티크 골드 대칭 만다라(해·달·별) 자체 SVG. */
  var TAROT_W = 300, TAROT_H = 510;
  function tarotSrc(card) {
    var inline = global.HM_TAROT_IMG;
    if (inline && inline[card.id]) return inline[card.id];
    return 'tarot/' + card.id + '.webp';
  }
  function tarotImgHtml(card) {
    return '<img src="' + esc(tarotSrc(card)) + '" width="' + TAROT_W + '" height="' + TAROT_H +
      '" alt="' + esc(card.title + ' (' + card.en + ') 타로 카드') + '" draggable="false" decoding="async">';
  }
  var TAROT_BACK_CACHE = null;
  function tarotBackSvg() {
    if (TAROT_BACK_CACHE) return TAROT_BACK_CACHE;
    var cx = 150, cy = 255, i, a, rays = '', dots = '', petals = '', sunRays = '';
    for (i = 0; i < 24; i++) {
      a = i * Math.PI / 12;
      var r1 = 98, r2 = (i % 2 === 0) ? 114 : 104;
      rays += '<line x1="' + (cx + Math.cos(a) * r1).toFixed(1) + '" y1="' + (cy + Math.sin(a) * r1).toFixed(1) +
        '" x2="' + (cx + Math.cos(a) * r2).toFixed(1) + '" y2="' + (cy + Math.sin(a) * r2).toFixed(1) + '"/>';
    }
    for (i = 0; i < 12; i++) {
      a = (i + 0.5) * Math.PI / 6;
      dots += '<circle cx="' + (cx + Math.cos(a) * 91).toFixed(1) + '" cy="' + (cy + Math.sin(a) * 91).toFixed(1) + '" r="1.9"/>';
    }
    for (i = 0; i < 12; i++) {
      petals += '<path d="M0 -72 C-16 -56 -16 -38 0 -28 C16 -38 16 -56 0 -72 Z" transform="translate(' + cx + ' ' + cy + ') rotate(' + (i * 30) + ')" fill="' + (i % 2 ? '#2A2068' : '#D9AE4E') + '" stroke="' + (i % 2 ? '#D9AE4E' : '#F7E3A1') + '" stroke-width="' + (i % 2 ? '1.3' : '.9') + '"/>';
    }
    for (i = 0; i < 12; i++) {
      a = i * Math.PI / 6;
      sunRays += '<line x1="' + (cx + Math.cos(a) * 14).toFixed(1) + '" y1="' + (420 + Math.sin(a) * 14).toFixed(1) +
        '" x2="' + (cx + Math.cos(a) * 22).toFixed(1) + '" y2="' + (420 + Math.sin(a) * 22).toFixed(1) + '"/>';
    }
    function star(x, y, r, o) {
      var q = r * 0.28;
      return '<path d="M' + x + ' ' + (y - r) + 'L' + (x + q).toFixed(1) + ' ' + (y - q).toFixed(1) + 'L' + (x + r) + ' ' + y + 'L' + (x + q).toFixed(1) + ' ' + (y + q).toFixed(1) + 'L' + x + ' ' + (y + r) + 'L' + (x - q).toFixed(1) + ' ' + (y + q).toFixed(1) + 'L' + (x - r) + ' ' + y + 'L' + (x - q).toFixed(1) + ' ' + (y - q).toFixed(1) + 'Z" fill="#F7E3A1"' + (o ? ' fill-opacity="' + o + '"' : '') + '/>';
    }
    TAROT_BACK_CACHE = '<svg viewBox="0 0 300 510" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<defs>' +
        '<linearGradient id="tbBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#101A3E"/><stop offset=".48" stop-color="#241A58"/><stop offset="1" stop-color="#0B1230"/></linearGradient>' +
        '<radialGradient id="tbGlow" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#8B78E8" stop-opacity=".5"/><stop offset=".5" stop-color="#3C2C86" stop-opacity=".22"/><stop offset="1" stop-color="#0B1230" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="tbGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F9E7AC"/><stop offset=".5" stop-color="#DDB254"/><stop offset="1" stop-color="#B3832C"/></linearGradient>' +
        '<pattern id="tbLattice" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 11L11 0L22 11L11 22Z" fill="none" stroke="#E8C46A" stroke-opacity=".11" stroke-width=".8"/><circle cx="11" cy="11" r="1.1" fill="#E8C46A" fill-opacity=".2"/></pattern>' +
      '</defs>' +
      '<rect width="300" height="510" rx="14" fill="url(#tbBg)"/>' +
      '<rect width="300" height="510" rx="14" fill="url(#tbGlow)"/>' +
      '<rect x="17" y="17" width="266" height="476" rx="9" fill="url(#tbLattice)"/>' +
      '<rect x="8.5" y="8.5" width="283" height="493" rx="13" fill="none" stroke="url(#tbGold)" stroke-width="2.6"/>' +
      '<rect x="15.5" y="15.5" width="269" height="479" rx="10" fill="none" stroke="#E8C46A" stroke-opacity=".72" stroke-width="1"/>' +
      star(33, 33, 8) + star(267, 33, 8) + star(33, 477, 8) + star(267, 477, 8) +
      '<circle cx="48" cy="33" r="2" fill="#E8C46A"/><circle cx="252" cy="33" r="2" fill="#E8C46A"/><circle cx="48" cy="477" r="2" fill="#E8C46A"/><circle cx="252" cy="477" r="2" fill="#E8C46A"/>' +
      '<path d="M150 72 A20 20 0 1 0 150 112 A25 25 0 1 1 150 72 Z" fill="url(#tbGold)"/>' +
      star(167, 92, 7) +
      '<line x1="150" y1="118" x2="150" y2="142" stroke="#E8C46A" stroke-width="1.5" stroke-opacity=".8"/>' +
      '<path d="M150 124l4 6-4 6-4-6z" fill="#E8C46A"/>' +
      '<g stroke="#E8C46A" stroke-width="2.2" stroke-linecap="round">' + sunRays + '</g>' +
      '<circle cx="150" cy="420" r="11" fill="url(#tbGold)"/>' +
      '<circle cx="150" cy="420" r="16" fill="none" stroke="#E8C46A" stroke-opacity=".55" stroke-width="1"/>' +
      '<line x1="150" y1="368" x2="150" y2="393" stroke="#E8C46A" stroke-width="1.5" stroke-opacity=".8"/>' +
      '<path d="M150 374l4 6-4 6-4-6z" fill="#E8C46A"/>' +
      '<g stroke="#E8C46A" stroke-width="2" stroke-linecap="round" stroke-opacity=".85">' + rays + '</g>' +
      '<g fill="#F7E3A1">' + dots + '</g>' +
      '<circle cx="150" cy="255" r="84" fill="none" stroke="#E8C46A" stroke-opacity=".45" stroke-width="1" stroke-dasharray="2 5"/>' +
      '<circle cx="150" cy="255" r="79" fill="#171B4A" fill-opacity=".55" stroke="url(#tbGold)" stroke-width="2.4"/>' +
      petals +
      '<circle cx="150" cy="255" r="27" fill="#0B1230" stroke="url(#tbGold)" stroke-width="2.4"/>' +
      '<circle cx="150" cy="255" r="21" fill="none" stroke="#E8C46A" stroke-opacity=".6" stroke-width="1"/>' +
      star(150, 255, 15) +
      '<path d="M150 247l2.6 5.4 5.4 2.6-5.4 2.6-2.6 5.4-2.6-5.4-5.4-2.6 5.4-2.6z" fill="#241A58"/>' +
      star(146, 140, 4, '.9') + star(154, 372, 4, '.9') +
      star(46, 255, 6, '.85') + star(254, 255, 6, '.85') +
      '<circle cx="46" cy="150" r="1.8" fill="#E8C46A" fill-opacity=".8"/><circle cx="254" cy="150" r="1.8" fill="#E8C46A" fill-opacity=".8"/>' +
      '<circle cx="46" cy="360" r="1.8" fill="#E8C46A" fill-opacity=".8"/><circle cx="254" cy="360" r="1.8" fill="#E8C46A" fill-opacity=".8"/>' +
      '</svg>';
    return TAROT_BACK_CACHE;
  }

  /* ───────── 사주 간이 오행 계산 ───────── */
  var STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var BRANCHES = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var STEM_EL = ['wood', 'wood', 'fire', 'fire', 'earth', 'earth', 'metal', 'metal', 'water', 'water'];
  var BRANCH_EL = ['water', 'earth', 'wood', 'wood', 'earth', 'fire', 'fire', 'earth', 'metal', 'metal', 'earth', 'water'];
  var MONTH_B = [[1, 6, 1], [2, 4, 2], [3, 6, 3], [4, 5, 4], [5, 6, 5], [6, 6, 6], [7, 7, 7], [8, 8, 8], [9, 8, 9], [10, 8, 10], [11, 7, 11], [12, 7, 0]];

  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var yy = y + 4800 - a;
    var mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }

  function computeSaju(birthStr) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(birthStr || ''));
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (y < 1900 || y > 2030) return null;
    // 입춘(양력 2월 4일 무렵) 이후를 새해로 봄
    var yAdj = (mo < 2 || (mo === 2 && d < 4)) ? y - 1 : y;
    var yStem = ((yAdj - 4) % 10 + 10) % 10;
    var yBranch = ((yAdj - 4) % 12 + 12) % 12;
    // 월지(절기 근사)
    var mBranch = 0;
    for (var i = 0; i < MONTH_B.length; i++) {
      if (mo > MONTH_B[i][0] || (mo === MONTH_B[i][0] && d >= MONTH_B[i][1])) mBranch = MONTH_B[i][2];
    }
    // 일주(60갑자)
    var dayIdx = ((jdn(y, mo, d) + 49) % 60 + 60) % 60;
    var dStem = dayIdx % 10;
    var dBranch = dayIdx % 12;
    var counts = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
    [STEM_EL[yStem], BRANCH_EL[yBranch], BRANCH_EL[mBranch], STEM_EL[dStem], BRANCH_EL[dBranch]].forEach(function (e) { counts[e]++; });
    var lack = D.elementOrder[0], many = D.elementOrder[0];
    D.elementOrder.forEach(function (k) {
      if (counts[k] < counts[lack]) lack = k;
      if (counts[k] > counts[many]) many = k;
    });
    return {
      counts: counts, lack: lack, many: many,
      pillars: STEMS[yStem] + BRANCHES[yBranch] + '년 · ' + BRANCHES[mBranch] + '월 · ' + STEMS[dStem] + BRANCHES[dBranch] + '일',
      yearPillar: STEMS[yStem] + BRANCHES[yBranch], dayPillar: STEMS[dStem] + BRANCHES[dBranch]
    };
  }

  /* ───────── 앱 상태 ───────── */
  var state = { condition: null, mbti: null, mbtiSkip: false, blood: null, birth: '', tarot: null, tarotIdx: -1, tarotSpread: [] };
  var currentTrackId = null;
  var resultShown = false;
  var audioEls = {};
  var archiveBuilt = false;

  function mbtiGroupOf(code) {
    if (!code) return null;
    // 분석가(NT)·외교관(NF)은 3번째 글자(T/F), 관리자(SJ)·탐험가(SP)는 4번째 글자(J/P)로 나눠요.
    if (code.charAt(1) === 'N') return code.charAt(2) === 'T' ? 'NT' : 'NF';
    return code.charAt(3) === 'J' ? 'SJ' : 'SP';
  }
  function srcById(id) {
    for (var i = 0; i < D.sources.length; i++) if (D.sources[i].id === id) return D.sources[i];
    return null;
  }
  function evChips(ids) {
    if (!ids || !ids.length) return '';
    return '<span class="ev-row">' + ids.map(function (id) {
      var s = srcById(id);
      return s ? '<button class="ev-chip" type="button" data-src="' + s.id + '">' + esc(s.short) + '</button>' : '';
    }).join('') + '</span>';
  }
  function trackById(id) {
    for (var i = 0; i < D.tracks.length; i++) if (D.tracks[i].id === id) return D.tracks[i];
    return D.tracks[0];
  }
  function stateById(id) {
    for (var i = 0; i < D.states.length; i++) if (D.states[i].id === id) return D.states[i];
    return null;
  }
  function tarotById(id) {
    for (var i = 0; i < D.tarot.length; i++) if (D.tarot[i].id === id) return D.tarot[i];
    return null;
  }

  /* ───────── 입력 UI 렌더 ───────── */
  var STATE_EMOJI = { head: '😣', heart: '💗', sleep: '🌙', tired: '🔋' };

  function renderStateGrid() {
    var g = $('#stateGrid');
    g.innerHTML = D.states.map(function (s) {
      return '<button class="state-btn" type="button" data-state="' + s.id + '" aria-pressed="' + (state.condition === s.id) + '">' +
        '<span class="st-ic" aria-hidden="true">' + IC[s.icon] + '</span>' +
        '<span class="st-txt"><span class="st-label">' + esc(s.label) + '</span><span class="st-sub">' + esc(s.sub) + '</span></span>' +
        '<span class="st-check" aria-hidden="true"></span></button>';
    }).join('');
    $all('.state-btn', g).forEach(function (b) {
      b.addEventListener('click', function () {
        state.condition = b.getAttribute('data-state');
        storeSet('hm_state', state.condition);
        syncSelections();
        onInputChanged();
        log('hm_state_select', { state: state.condition });
      });
    });
  }

  function renderHeroChips() {
    var box = $('#heroChips');
    if (!box) return;
    box.innerHTML = D.states.map(function (s) {
      return '<button class="hero-chip" type="button" data-state="' + s.id + '" aria-pressed="' + (state.condition === s.id) + '">' +
        '<span class="hc-emoji" aria-hidden="true">' + (STATE_EMOJI[s.id] || '💛') + '</span>' + esc(s.label) + '</button>';
    }).join('');
    $all('.hero-chip', box).forEach(function (b) {
      b.addEventListener('click', function () {
        state.condition = b.getAttribute('data-state');
        storeSet('hm_state', state.condition);
        syncSelections();
        onInputChanged();
        log('hm_state_select', { state: state.condition, via: 'hero' });
        var st = stateById(state.condition);
        toast((st ? st.label : '상태') + ' 선택 — 아래로 내려가 처방전을 받아 보세요');
      });
    });
  }

  function renderMbtiGrid() {
    var g = $('#mbtiGrid');
    var codes = ['ISTJ', 'ISFJ', 'INFJ', 'INTJ', 'ISTP', 'ISFP', 'INFP', 'INTP', 'ESTP', 'ESFP', 'ENFP', 'ENTP', 'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ'];
    g.innerHTML = codes.map(function (c) {
      return '<button class="mbti-btn grp-' + mbtiGroupOf(c) + '" type="button" data-mbti="' + c + '" aria-pressed="' + (state.mbti === c) + '">' +
        '<span class="code">' + c + '</span><span class="name">' + esc(D.mbtiTypes[c]) + '</span></button>';
    }).join('');
    $all('.mbti-btn', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var c = b.getAttribute('data-mbti');
        state.mbti = (state.mbti === c) ? null : c;
        state.mbtiSkip = false;
        state.mbti ? storeSet('hm_mbti', state.mbti) : storeRemove('hm_mbti');
        storeRemove('hm_mbti_skip');
        syncSelections();
        onInputChanged();
        log('hm_mbti_select', { mbti: state.mbti || 'none' });
      });
    });
    $('#mbtiSkip').addEventListener('click', function () {
      state.mbti = null; state.mbtiSkip = !state.mbtiSkip;
      storeRemove('hm_mbti');
      state.mbtiSkip ? storeSet('hm_mbti_skip', '1') : storeRemove('hm_mbti_skip');
      syncSelections();
      onInputChanged();
    });
  }

  function renderBloodGrid() {
    var g = $('#bloodGrid');
    g.innerHTML = ['A', 'B', 'O', 'AB'].map(function (k) {
      return '<button class="blood-btn" type="button" data-blood="' + k + '" aria-pressed="' + (state.blood === k) + '">' + k + '형</button>';
    }).join('');
    $all('.blood-btn', g).forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-blood');
        state.blood = (state.blood === k) ? null : k;
        state.blood ? storeSet('hm_blood', state.blood) : storeRemove('hm_blood');
        syncSelections();
        onInputChanged();
      });
    });
  }

  function syncSelections() {
    $all('.state-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-state') === state.condition)); b.classList.toggle('is-on', b.getAttribute('data-state') === state.condition); });
    $all('.mbti-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mbti') === state.mbti)); b.classList.toggle('is-on', b.getAttribute('data-mbti') === state.mbti); });
    $all('.blood-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-blood') === state.blood)); b.classList.toggle('is-on', b.getAttribute('data-blood') === state.blood); });
    $all('.hero-chip').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-state') === state.condition)); b.classList.toggle('is-on', b.getAttribute('data-state') === state.condition); });
    var sk = $('#mbtiSkip');
    if (sk) { sk.classList.toggle('is-on', state.mbtiSkip); sk.setAttribute('aria-pressed', String(state.mbtiSkip)); }
    var birth = $('#birth');
    if (birth) birth.value = state.birth || '';
    renderElementPreview();
  }

  function renderElementPreview() {
    var box = $('#elementPreview');
    if (!box) return;
    var saju = state.birth ? computeSaju(state.birth) : null;
    if (!saju) { box.hidden = true; box.innerHTML = ''; return; }
    var lack = D.elements[saju.lack], many = D.elements[saju.many];
    box.hidden = false;
    box.innerHTML = '<p class="el-pv-head"><strong>' + esc(saju.pillars) + '</strong> · 간이 오행 균형 — ' +
      esc(lack.full) + ' ' + saju.counts[saju.lack] + '개로 가장 드물고, ' + esc(many.full) + ' ' + saju.counts[saju.many] + '개' + (saju.counts[saju.many] >= 3 ? '로 많은 편이에요.' : '예요.') + '</p>' +
      D.elementOrder.map(function (k) {
        var e = D.elements[k], c = saju.counts[k];
        return '<div class="el-mini-row"><span class="el-name" style="color:' + e.color + '">' + e.full + '</span>' +
          '<span class="el-bar"><span class="el-fill" style="width:' + (c / 5 * 100) + '%;background:' + e.color + '"></span></span>' +
          '<span class="el-ct">' + c + '</span></div>';
      }).join('');
  }

  /* ───────── 타로 ───────── */
  var tarotDeckBuilt = false;
  var TAROT_HAND = 5;
  function tarotRand() {
    try { var buf = new Uint32Array(1); global.crypto.getRandomValues(buf); return buf[0] / 4294967296; } catch (e) { return Math.random(); }
  }
  /* 긍정 메이저 아르카나 18장 전체 풀에서 5장을 무작위로 섞어 손패를 만든다. mustId가 있으면 반드시 포함. */
  function tarotHand(mustId) {
    var ids = D.tarot.map(function (c) { return c.id; });
    for (var i = ids.length - 1; i > 0; i--) {
      var j = Math.floor(tarotRand() * (i + 1));
      var t = ids[i]; ids[i] = ids[j]; ids[j] = t;
    }
    var hand = ids.slice(0, TAROT_HAND);
    if (mustId && hand.indexOf(mustId) < 0) hand[Math.floor(tarotRand() * TAROT_HAND)] = mustId;
    return hand;
  }
  function tarotSpreadFromStore() {
    var raw = storeGet('hm_tarot_spread_' + todayKey());
    if (!raw) return null;
    var ids = String(raw).split(',');
    if (ids.length !== TAROT_HAND) return null;
    for (var i = 0; i < ids.length; i++) {
      if (!tarotById(ids[i]) || ids.indexOf(ids[i]) !== i) return null;
    }
    return ids;
  }
  function renderTarotDeck() {
    var deck = $('#tarotDeck');
    var back = tarotBackSvg();
    deck.innerHTML = '';
    for (var i = 0; i < TAROT_HAND; i++) {
      var b = doc.createElement('button');
      b.type = 'button';
      b.className = 'tcard';
      b.setAttribute('data-idx', String(i));
      b.setAttribute('aria-label', '타로 카드 ' + (i + 1) + '번째 뒷면 — 눌러서 뽑기');
      b.innerHTML = '<span class="tcard-inner">' +
        '<span class="tcard-face tcard-back">' + back + '</span>' +
        '<span class="tcard-face tcard-front"></span></span>';
      b.addEventListener('click', (function (idx) { return function () { drawTarot(idx); }; })(i));
      deck.appendChild(b);
    }
    tarotDeckBuilt = true;
    restoreTodayTarot();
  }

  function restoreTodayTarot() {
    var saved = tarotById(storeGet('hm_tarot_' + todayKey()));
    if (saved) {
      var spread = tarotSpreadFromStore();
      var idx = spread ? spread.indexOf(saved.id) : -1;
      if (idx < 0) { spread = tarotHand(saved.id); idx = spread.indexOf(saved.id); }
      state.tarotSpread = spread;
      state.tarot = saved;
      state.tarotIdx = idx;
      paintTarot(idx, saved, false);
    } else {
      state.tarotSpread = tarotHand();
    }
  }

  function paintTarot(idx, card, animate) {
    var deck = $('#tarotDeck');
    var cards = $all('.tcard', deck);
    cards.forEach(function (c) {
      c.classList.remove('is-flipped');
      var front = $('.tcard-front', c);
      if (front) front.innerHTML = '';
    });
    deck.classList.remove('is-done');
    if (!card) { var rv0 = $('#tarotReveal'); rv0.hidden = true; rv0.innerHTML = ''; return; }
    var chosen = cards[idx] || cards[0];
    var front = $('.tcard-front', chosen);
    front.innerHTML = tarotImgHtml(card);
    if (animate) {
      // 다음 프레임에 뒤집어 애니메이션이 보이게
      requestAnimationFrame(function () { requestAnimationFrame(function () { chosen.classList.add('is-flipped'); }); });
    } else {
      chosen.classList.add('is-flipped');
    }
    deck.classList.add('is-done');
    renderTarotReveal(card);
  }

  function renderTarotReveal(card) {
    var rv = $('#tarotReveal');
    rv.hidden = false;
    rv.innerHTML = '<div class="tarot-reveal-in">' +
      '<div class="tr-art">' + tarotImgHtml(card) + '</div>' +
      '<div class="tr-body"><p class="tr-kicker">TODAY\'S TAROT · ' + esc(card.num) + '</p>' +
      '<p class="tr-name">' + esc(card.title) + '</p><p class="tr-en">' + esc(card.en) + '</p><p class="tr-key">' + esc(card.keyword) + '</p>' +
      '<p class="tr-msg">' + esc(card.message) + '</p>' +
      '<p class="tr-q">스스로에게 묻는 질문 — ' + esc(card.question) + '</p>' +
      '<p class="tr-act">작은 행동 — ' + esc(card.action) + '</p></div></div>' +
      '<button class="redraw-btn" id="redrawBtn" type="button">다른 카드로 다시 뽑기</button>';
    $('#redrawBtn').addEventListener('click', function () {
      state.tarot = null; state.tarotIdx = -1;
      storeRemove('hm_tarot_' + todayKey());
      storeRemove('hm_tarot_spread_' + todayKey());
      paintTarotEmpty();
      state.tarotSpread = tarotHand(); // 18장 전체 풀에서 새 5장 셔플
      onInputChanged();
    });
  }

  function paintTarotEmpty() {
    var deck = $('#tarotDeck');
    $all('.tcard', deck).forEach(function (c) { c.classList.remove('is-flipped'); $('.tcard-front', c).innerHTML = ''; });
    deck.classList.remove('is-done');
    var rv = $('#tarotReveal'); rv.hidden = true; rv.innerHTML = '';
  }

  function drawTarot(idx) {
    if (state.tarot) return; // 이미 뽑음
    if (!state.tarotSpread || state.tarotSpread.length !== TAROT_HAND) state.tarotSpread = tarotHand();
    var card = tarotById(state.tarotSpread[idx]);
    if (!card) { state.tarotSpread = tarotHand(); card = tarotById(state.tarotSpread[idx]) || D.tarot[0]; }
    state.tarot = card;
    state.tarotIdx = idx;
    storeSet('hm_tarot_' + todayKey(), card.id);
    storeSet('hm_tarot_spread_' + todayKey(), state.tarotSpread.join(','));
    paintTarot(idx, card, true);
    onInputChanged();
    log('hm_tarot_draw', { card: card.id });
  }

  /* ───────── 처방 계산 ───────── */
  function computeRx() {
    var cond = stateById(state.condition);
    if (!cond) return null;
    var groupKey = mbtiGroupOf(state.mbti);
    var group = groupKey ? D.mbtiGroups[groupKey] : null;
    var saju = state.birth ? computeSaju(state.birth) : null;
    return {
      cond: cond,
      group: group,
      groupKey: groupKey,
      mbtiName: state.mbti ? D.mbtiTypes[state.mbti] : '',
      blood: state.blood ? D.bloods[state.blood] : null,
      saju: saju,
      lackEl: saju ? D.elements[saju.lack] : null,
      manyEl: saju ? D.elements[saju.many] : null,
      tarot: state.tarot,
      track: trackById(cond.track),
      altTrack: trackById(cond.altTrack)
    };
  }

  function buildResultHtml(rx) {
    var c = rx.cond;
    var metaChips = ['<span class="meta-chip">' + esc(c.label) + '</span>'];
    if (state.mbti) metaChips.push('<span class="meta-chip">' + esc(state.mbti) + ' · ' + esc(rx.mbtiName) + '</span>');
    if (state.blood) metaChips.push('<span class="meta-chip">' + esc(state.blood) + '형</span>');
    if (rx.saju) metaChips.push('<span class="meta-chip">' + esc(rx.lackEl.full) + ' 부족</span>');
    if (rx.tarot) metaChips.push('<span class="meta-chip">' + esc(rx.tarot.num) + ' ' + esc(rx.tarot.title) + '</span>');

    var axes = state.mbti ? state.mbti.split('').map(function (k) { return D.axes[k]; }) : [];

    var html = '';
    html += '<div class="rx-head"><p class="eyebrow">오늘의 마음 처방</p>' +
      '<h2 class="rx-title" id="rxTitle">오늘의 처방전</h2>' +
      '<p class="rx-date">' + esc(todayLabel()) + '</p>' +
      '<div class="rx-meta-chips">' + metaChips.join('') + '</div></div>';

    /* 1. 추천 치유곡 */
    html += '<article class="rx-card" id="rxMusic">' +
      '<p class="rx-kicker">HEALING MUSIC</p><h3 class="rx-h">🎵 추천 치유곡</h3>' +
      '<p class="track-kicker">' + esc(rx.track.kicker) + ' · ' + esc(rx.track.bpm) + '</p>' +
      '<p class="track-name" id="trackName">' + esc(rx.track.id) + ' · ' + esc(rx.track.title) + '</p>' +
      '<p class="track-desc" id="trackDesc">' + esc(rx.track.desc) + '</p>' +
      '<div class="player" id="player">' +
      '<button class="play-btn" id="playBtn" type="button" aria-label="재생">' + IC.play + '</button>' +
      '<div class="player-main"><p class="player-title" id="playerTitle">' + esc(rx.track.title) + '</p>' +
      '<input class="seek" id="seek" type="range" min="0" max="100" step="0.1" value="0" aria-label="재생 위치">' +
      '<div class="player-times"><span id="curTime">0:00</span><span id="durTime">' + fmtTime(rx.track.seconds) + '</span></div></div>' +
      '<button class="loop-btn" id="loopBtn" type="button" aria-label="한 곡 반복" aria-pressed="false">' + IC.loop + '</button></div>' +
      '<div class="track-chips" id="trackChips">' + D.tracks.map(function (t) {
        return '<button class="tchip' + (t.id === rx.track.id ? ' is-on' : '') + '" type="button" data-track="' + t.id + '"><span class="num">' + t.id + '</span>' + esc(t.title) + '</button>';
      }).join('') + '</div>' +
      '<p class="player-note">' + esc(c.summary) + ' 곡이 끝나면 30초쯤 조용히 쉬었다가 다시 들어 보세요 — 정적이 가장 깊게 이완을 돕는다는 연구가 있어요. <button class="ev-chip" type="button" data-src="s5">Bernardi 2006</button></p>' +
      '</article>';

    /* 2. 루틴 */
    html += '<article class="rx-card" id="rxRoutine">' +
      '<p class="rx-kicker">ROUTINE</p><h3 class="rx-h">🌿 성향별 스트레스 해소 루틴</h3>';
    if (rx.group) {
      html += '<p class="rx-p"><strong>' + esc(rx.group.label) + '</strong> · ' + esc(rx.group.headline) + ' ' + evChips(rx.group.ev) + '</p>';
    } else {
      html += '<p class="rx-p">지금 상태에 맞춘 기본 루틴이에요. MBTI를 골라 주면 성향에 맞는 루틴이 더해집니다.</p>';
    }
    html += '<p class="food-sub">지금 상태에 먼저</p><ol class="rx-list">' + c.routine.map(function (it, i) {
      return '<li class="rx-item"><span class="rx-num">' + (i + 1) + '</span><div><p class="rx-item-t">' + esc(it.t) + '</p><p class="rx-item-d">' + esc(it.d) + '</p>' + evChips(it.ev) + '</div></li>';
    }).join('') + '</ol>';
    if (rx.group) {
      html += '<p class="food-sub" style="margin-top:14px">성향에 맞게</p><ol class="rx-list">' + rx.group.routine.map(function (it, i) {
        return '<li class="rx-item"><span class="rx-num">' + (i + 1) + '</span><div><p class="rx-item-t">' + esc(it.t) + '</p><p class="rx-item-d">' + esc(it.d) + '</p>' + evChips(it.ev) + '</div></li>';
      }).join('') + '</ol>';
    }
    if (axes.length) {
      html += '<div class="axis-line"><strong>성향 한마디</strong><br>' + axes.map(function (a) { return '· ' + esc(a); }).join('<br>') + '</div>';
    }
    if (rx.blood) {
      html += '<p class="blood-line"><strong>' + esc(rx.blood.label) + ' · ' + esc(rx.blood.tag) + '</strong> — ' + esc(rx.blood.line) + ' ' + evChips(['s22']) + '</p>';
    }
    html += '</article>';

    /* 3. 음식·차 */
    html += '<article class="rx-card" id="rxFood">' +
      '<p class="rx-kicker">FOOD &amp; TEA</p><h3 class="rx-h">🍵 지금 먹으면 좋은 음식 &amp; 따뜻한 차</h3>' +
      '<div class="food-block"><p class="food-sub">음식</p><ul class="food-list">' + c.foods.map(function (f) {
        return '<li class="food-item"><p class="food-n">' + esc(f.n) + '</p><p class="food-why">' + esc(f.why) + '</p>' + evChips(f.ev) + '</li>';
      }).join('') + '</ul></div>' +
      '<div class="food-block"><p class="food-sub">따뜻한 차</p><ul class="food-list">' + c.teas.map(function (t) {
        return '<li class="food-item"><p class="food-n">' + esc(t.n) + '</p><p class="food-why">' + esc(t.d) + '</p>' + evChips(t.ev) + '</li>';
      }).join('') + '</ul></div>';
    if (rx.lackEl) {
      html += '<p class="el-foods">오늘의 오행 힌트 — ' + esc(rx.lackEl.full) + '을 채우는 <strong>' + esc(rx.lackEl.food) + '</strong>도 곁들여 보세요.</p>';
    }
    html += '<p class="avoid-line">오늘만 잠깐 줄여요 — ' + esc(c.avoid) + '</p>' +
      '<p class="food-note">음식과 차는 약이 아닌 매일의 돌봄이에요. 복용 중인 약이 있거나 임신·수유 중이면 새로 먹는 차·영양제를 전문가와 상의해 주세요.</p>' +
      '</article>';

    /* 4. 오행 & 타로 */
    html += '<article class="rx-card" id="rxGuide">' +
      '<p class="rx-kicker">ELEMENT &amp; TAROT</p><h3 class="rx-h">🔮 사주 오행 &amp; 오늘의 타로</h3>';
    if (rx.saju) {
      html += '<div class="el-bars" aria-label="오행 균형">' + D.elementOrder.map(function (k) {
        var e = D.elements[k], n = rx.saju.counts[k];
        return '<div class="el-row' + (k === rx.saju.lack ? ' is-lack' : '') + (k === rx.saju.many && n >= 3 ? ' is-many' : '') + '">' +
          '<span class="el-name">' + e.full + '</span>' +
          '<span class="el-bar"><span class="el-fill" style="width:' + (n / 5 * 100) + '%;background:' + e.color + '"></span></span>' +
          '<span class="el-ct">' + n + '개</span></div>';
      }).join('') + '</div>' +
        '<p class="el-summary"><strong>' + esc(rx.saju.pillars) + '</strong> · <strong>' + esc(rx.lackEl.full) + '</strong>이 ' + rx.saju.counts[rx.saju.lack] + '개로 가장 드물어요. ' + esc(rx.lackEl.lack) + '</p>' +
        '<p class="el-care">' + esc(rx.lackEl.care) + '</p>' +
        '<p class="el-foods">어울리는 음식: ' + esc(rx.lackEl.food) + ' · 어울리는 음악: ' + esc(rx.lackEl.music) + '</p>' +
        (rx.saju.counts[rx.saju.many] >= 3 ? '<p class="el-care">' + esc(rx.manyEl.full) + '이 ' + rx.saju.counts[rx.saju.many] + '개로 많은 편이에요 — ' + esc(D.excess[rx.saju.many]) + '</p>' : '') +
        '<p class="symbol-note">태어난 시각(시주)은 반영하지 않은 간이 오행 계산이에요. 오행은 절대적 예언이 아닌 일상 돌봄의 상징 언어로만 봐 주세요. <button class="ev-chip" type="button" data-src="s28">최영 2023</button> <button class="ev-chip" type="button" data-src="s29">안수현 2023</button></p>';
    } else {
      html += '<p class="rx-p">생년월일을 입력하면 태어난 날의 오행 균형을 함께 봐 드려요. <button class="ghost-btn" type="button" data-goto="stepBirth" style="min-height:44px;padding:0 14px">생년월일 입력하러 가기</button></p>';
    }
    html += '<div class="tarot-res" id="tarotRes">';
    if (rx.tarot) {
      html += '<div class="tarot-res-in"><div class="tr-art">' + tarotImgHtml(rx.tarot) + '</div><div class="tr-body">' +
        '<p class="tr-kicker">TODAY\'S TAROT · ' + esc(rx.tarot.num) + '</p><p class="tr-name">' + esc(rx.tarot.title) + '</p>' +
        '<p class="tr-en">' + esc(rx.tarot.en) + '</p>' +
        '<p class="tr-key">' + esc(rx.tarot.keyword) + '</p><p class="tr-msg">' + esc(rx.tarot.message) + '</p>' +
        '<p class="tr-q">스스로에게 묻는 질문 — ' + esc(rx.tarot.question) + '</p>' +
        '<p class="tr-act">작은 행동 — ' + esc(rx.tarot.action) + '</p></div></div>';
    } else {
      html += '<p class="rx-p">아직 오늘의 카드를 뽑지 않았어요. 카드 다섯 장 중 마음이 가는 한 장을 눌러 보세요. <button class="ghost-btn" type="button" data-goto="stepTarot" style="min-height:44px;padding:0 14px">카드 뽑으러 가기</button></p>';
    }
    html += '<p class="symbol-note">타로와 사주는 미래를 예언하는 도구가 아니라 지금의 나를 돌아보는 상징 언어예요. 카드의 문장이 와닿았다면, 그것은 당신이 스스로에게 던진 질문에 대한 답이에요. <button class="ev-chip" type="button" data-src="s25">Semetsky 2006</button> <button class="ev-chip" type="button" data-src="s23">Forer 1949</button></p></div>' +
      '</article>';

    /* 액션 */
    html += '<div class="rx-actions">' +
      '<button class="act-btn is-primary" id="copyBtn" type="button">' + IC.copy + '<span>결과 복사</span></button>' +
      '<button class="act-btn" id="cardBtn" type="button">' + IC.image + '<span>PNG 카드 저장</span></button>' +
      '<button class="act-btn" id="shareBtn" type="button">' + IC.share + '<span>퀵쉐어</span></button></div>';

    /* 고지 */
    html += '<div class="disclaimer"><strong>꼭 읽어 주세요</strong>' +
      '이 처방전은 의학적 진단·치료가 아니에요. 두통·불안·불면이 계속되거나 일상을 방해하면 의사·정신건강 전문가와 상담해 주세요.<ul>' +
      D.redflags.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') +
      '</ul><p class="free-note">면책 확정 전 무수익 운영 — 광고·결제·후원·제휴 링크가 없어요. 입력한 내용은 이 기기(localStorage)에만 저장됩니다. 근거·출처: <button class="ev-chip" type="button" data-src="s31">Do 2019 · SNNOOP10</button></p></div>';

    return html;
  }

  function renderResult() {
    var rx = computeRx();
    var box = $('#result');
    if (!rx) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = buildResultHtml(rx);
    box.classList.remove('is-in');
    // reflow 후 애니메이션
    void box.offsetWidth;
    box.classList.add('is-in');
    resultShown = true;

    // 플레이어 연결
    if (!currentTrackId) currentTrackId = rx.track.id;
    syncTrackUi(currentTrackId);
    bindPlayerUi();
    bindResultActions();
    setupAudioFor(rx.track.id);

    // 결과 내 아카이브 칩 · 이동 버튼
    $all('.ev-chip', box).forEach(function (b) {
      b.addEventListener('click', function () { gotoArchive(b.getAttribute('data-src')); });
    });
    $all('[data-goto]', box).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-goto');
        var target = $('#' + id);
        if (target) { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); target.classList.remove('is-flash'); void target.offsetWidth; target.classList.add('is-flash'); }
      });
    });
  }

  /* ───────── 오디오 플레이어 ───────── */
  function setupAudio() {
    D.tracks.forEach(function (t) {
      if (audioEls[t.id]) return;
      var a = new Audio();
      a.preload = 'metadata';
      a.src = t.file;
      a.loop = false;
      a.id = 'audio-' + t.id;
      a.className = 'audio-src';
      a.style.display = 'none';
      doc.body.appendChild(a);
      audioEls[t.id] = a;
      a.addEventListener('timeupdate', function () { if (currentTrackId === t.id) updateProgress(); });
      a.addEventListener('loadedmetadata', function () { if (currentTrackId === t.id) updateProgress(); });
      a.addEventListener('ended', function () {
        if (currentTrackId !== t.id) return;
        updatePlayBtn(false);
        toast('한 곡이 끝났어요. 30초쯤 조용히 쉬었다가 다시 들어 보세요.');
        log('hm_track_end', { track: t.id });
      });
    });
  }
  function activeAudio() { return audioEls[currentTrackId] || null; }

  function setupAudioFor(trackId) {
    if (currentTrackId !== trackId) currentTrackId = trackId;
    var a = activeAudio();
    if (!a) return;
    if (!a.src) a.src = trackById(trackId).file;
    updateProgress();
  }

  function syncTrackUi(trackId) {
    var t = trackById(trackId);
    var nameEl = $('#trackName'), descEl = $('#trackDesc'), titleEl = $('#playerTitle');
    if (nameEl) nameEl.textContent = t.id + ' · ' + t.title;
    if (descEl) descEl.textContent = t.desc;
    if (titleEl) titleEl.textContent = t.title;
    $all('.tchip').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-track') === trackId); });
  }

  function updatePlayBtn(playing) {
    var b = $('#playBtn');
    if (!b) return;
    b.innerHTML = playing ? IC.pause : IC.play;
    b.setAttribute('aria-label', playing ? '일시정지' : '재생');
  }

  function updateProgress() {
    var a = activeAudio();
    if (!a) return;
    var dur = isFinite(a.duration) && a.duration > 0 ? a.duration : trackById(currentTrackId).seconds;
    var cur = a.currentTime || 0;
    var seek = $('#seek'), curEl = $('#curTime'), durEl = $('#durTime');
    if (seek) seek.value = dur ? String((cur / dur) * 100) : '0';
    if (curEl) curEl.textContent = fmtTime(cur);
    if (durEl) durEl.textContent = fmtTime(dur);
  }

  function togglePlay() {
    var a = activeAudio();
    if (!a) return;
    if (a.paused) {
      // 다른 곡 정지
      Object.keys(audioEls).forEach(function (k) { if (k !== currentTrackId && !audioEls[k].paused) audioEls[k].pause(); });
      var p = a.play();
      if (p && p.then) p.then(function () { updatePlayBtn(true); log('hm_play', { track: currentTrackId }); }).catch(function () { updatePlayBtn(false); toast('재생을 시작할 수 없어요. 한 번 더 눌러 주세요.'); });
      else updatePlayBtn(true);
    } else {
      a.pause(); updatePlayBtn(false);
    }
  }

  function selectTrack(trackId) {
    var prev = activeAudio();
    var wasPlaying = prev && !prev.paused;
    if (prev) prev.pause();
    setupAudio() ;
    var a = audioEls[trackId];
    if (!a) return;
    if (currentTrackId !== trackId) {
      currentTrackId = trackId;
      syncTrackUi(trackId);
      updatePlayBtn(false);
      updateProgress();
    }
    if (wasPlaying) {
      var p = a.play();
      if (p && p.then) p.then(function () { updatePlayBtn(true); }).catch(function () { updatePlayBtn(false); });
    }
    log('hm_track_select', { track: trackId });
  }

  function bindPlayerUi() {
    var play = $('#playBtn');
    if (play) play.addEventListener('click', togglePlay);
    var seek = $('#seek');
    if (seek) {
      seek.addEventListener('input', function () {
        var a = activeAudio(); if (!a) return;
        var dur = isFinite(a.duration) && a.duration > 0 ? a.duration : trackById(currentTrackId).seconds;
        try { a.currentTime = (parseFloat(seek.value) / 100) * dur; } catch (e) { /* noop */ }
      });
    }
    var loop = $('#loopBtn');
    if (loop) loop.addEventListener('click', function () {
      var a = activeAudio(); if (!a) return;
      a.loop = !a.loop;
      loop.classList.toggle('is-on', a.loop);
      loop.setAttribute('aria-pressed', String(a.loop));
      toast(a.loop ? '한 곡 반복을 켰어요' : '한 곡 반복을 껐어요');
    });
    $all('.tchip').forEach(function (b) {
      b.addEventListener('click', function () { selectTrack(b.getAttribute('data-track')); });
    });
  }

  /* ───────── 텍스트 · 복사 · 공유 ───────── */
  function buildShareText() {
    var rx = computeRx();
    if (!rx) return '';
    var lines = [];
    lines.push('🌙 마음쉼 처방전 · ' + dotDate(todayKey()));
    var meta = ['상태: ' + rx.cond.label];
    if (state.mbti) meta.push(state.mbti + '(' + rx.mbtiName + ')');
    if (state.blood) meta.push(state.blood + '형');
    if (rx.saju) meta.push(rx.lackEl.full + ' 부족');
    lines.push(meta.join(' · '));
    lines.push('');
    lines.push('🎵 추천 치유곡 — ' + rx.track.id + ' ' + rx.track.title + ' (' + rx.track.bpm + ')');
    lines.push(rx.track.desc);
    lines.push('');
    lines.push('🌿 오늘의 루틴');
    rx.cond.routine.forEach(function (it, i) { lines.push((i + 1) + '. ' + it.t); });
    if (rx.group) rx.group.routine.forEach(function (it, i) { lines.push((i + 4) + '. ' + it.t); });
    var axes = state.mbti ? state.mbti.split('').map(function (k) { return D.axes[k]; }) : [];
    if (axes.length) lines.push('· ' + axes.join(' '));
    if (rx.blood) lines.push('· ' + rx.blood.label + ' ' + rx.blood.tag + ' — ' + rx.blood.line);
    lines.push('');
    lines.push('🍵 음식 & 차');
    rx.cond.foods.forEach(function (f) { lines.push('· ' + f.n + ' — ' + f.why); });
    rx.cond.teas.forEach(function (t) { lines.push('· ' + t.n + ' — ' + t.d); });
    lines.push('· 오늘만 줄이기: ' + rx.cond.avoid);
    lines.push('');
    if (rx.saju) {
      lines.push('🔮 오행 — ' + rx.saju.pillars + ' · ' + rx.lackEl.full + ' ' + rx.saju.counts[rx.saju.lack] + '개로 가장 드물어요.');
      lines.push(rx.lackEl.care + ' (' + rx.lackEl.food + ')');
    }
    if (rx.tarot) {
      lines.push('🃏 오늘의 타로 — ' + rx.tarot.num + ' ' + rx.tarot.title + ' (' + rx.tarot.en + ') · ' + rx.tarot.keyword);
      lines.push('"' + rx.tarot.message + '"');
      lines.push('질문: ' + rx.tarot.question + ' / 작은 행동: ' + rx.tarot.action);
    }
    lines.push('');
    lines.push('※ 의학적 진단·치료가 아닌 돌봄 참고용이에요. 무료 · 광고 없음.');
    lines.push('https://hyunseok1220.github.io/korean-name-hangul-studio/healing-music/');
    return lines.join('\n');
  }

  function log(name, params) {
    try {
      var t = global.UT_TOSS;
      if (t && t.log) t.log(name, params || {});
    } catch (e) { /* noop */ }
  }
  function tossOn() {
    try { var t = global.UT_TOSS; return !!(t && t.isTossEnv && t.isTossEnv()); } catch (e) { return false; }
  }

  function copyResult() {
    if (!state.condition) { toast('먼저 오늘의 처방전을 받아 주세요'); return Promise.resolve(false); }
    if (!resultShown) renderResult();
    var text = buildShareText();
    return copyText(text).then(function (ok) {
      if (ok) toast('처방전을 복사했어요');
      else { toast('길게 눌러 복사할 수 있게 텍스트를 열었어요', true); showTextSheet(text); }
      log('hm_copy', { ok: ok ? '1' : '0' });
      return ok;
    });
  }

  /* 클립보드가 막힌 화면(일부 앱 WebView)에서도 길게 눌러 복사할 수 있게 전문을 보여 줍니다. */
  function showTextSheet(text) {
    var root = $('#overlayRoot');
    root.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="처방전 텍스트">' +
      '<div class="sheet-inner" style="width:min(92vw,520px)">' +
      '<p class="sheet-cap">아래 글을 길게 눌러 전체를 선택한 뒤 복사해 주세요.</p>' +
      '<textarea id="sheetText" readonly style="width:100%;height:46vh;padding:14px;border-radius:16px;border:1.5px solid #DCE8EE;background:#FFFFFF;color:#24313A;font:14px Pretendard,system-ui,sans-serif;line-height:1.6;user-select:text;-webkit-user-select:text">' + esc(text) + '</textarea>' +
      '<div class="sheet-btns"><button class="sheet-btn is-solid" id="sheetSelectAll" type="button">전체 선택</button>' +
      '<button class="sheet-btn" id="sheetClose" type="button">닫기</button></div></div></div>';
    var ta = $('#sheetText');
    $('#sheetSelectAll').addEventListener('click', function () { try { ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length); } catch (e) { /* noop */ } });
    $('#sheetClose').addEventListener('click', function () { root.innerHTML = ''; });
  }

  function copyText(text) {
    var t = global.UT_TOSS;
    var p;
    if (t && t.copy) {
      p = Promise.resolve(t.copy(text)).catch(function () { return false; });
    } else { p = Promise.resolve(false); }
    return p.then(function (ok) {
      if (ok) return true;
      if (global.navigator && navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
      }
      return legacyCopy(text);
    });
  }
  function legacyCopy(text) {
    try {
      var ta = doc.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', 'readonly');
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      doc.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = doc.execCommand('copy');
      ta.remove();
      return !!ok;
    } catch (e) { return false; }
  }

  /* ───────── PNG 치유 카드 (3D 아바타 · 파스텔 카드) ───────── */
  function wrapLines(ctx, text, maxWidth) {
    var words = String(text).split(/\s+/);
    var lines = [], line = '';
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = words[i]; } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }
  function drawParagraph(ctx, text, x, y, maxWidth, lineHeight, maxLines, color) {
    ctx.fillStyle = color || '#33454F';
    var lines = wrapLines(ctx, text, maxWidth);
    if (maxLines && lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] = lines[maxLines - 1].replace(/.{2}$/, '…'); }
    for (var i = 0; i < lines.length; i++) { ctx.fillText(lines[i], x, y + i * lineHeight); }
    return y + lines.length * lineHeight;
  }
  function drawParaTop(ctx, text, x, top, maxWidth, lineHeight, maxLines, color) {
    ctx.fillStyle = color || '#33454F';
    var lines = wrapLines(ctx, text, maxWidth);
    if (maxLines && lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] = lines[maxLines - 1].replace(/.{2}$/, '…'); }
    for (var i = 0; i < lines.length; i++) ctx.fillText(lines[i], x, top + i * lineHeight + Math.round(lineHeight * 0.76));
    return top + lines.length * lineHeight;
  }

  function renderCardCanvas() {
    var rx = computeRx();
    var W = 1080, H = 1350;
    var cv = doc.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var fontLoad = (doc.fonts && doc.fonts.load) ? Promise.resolve().then(function () { return Promise.all([
      doc.fonts.load('900 64px "Noto Serif KR"'), doc.fonts.load('700 40px "Noto Serif KR"'),
      doc.fonts.load('700 24px "Pretendard"'), doc.fonts.load('600 24px "Pretendard"'),
      doc.fonts.load('500 24px "Pretendard"'), doc.fonts.load('400 24px "Pretendard"')
    ]).catch(function () { /* 폰트 로드 실패해도 진행 */ }); }) : Promise.resolve();
    // 타로 카드 미니 썸네일(실제 RWS 일러스트)을 캔버스에 그리기 위해 미리 로드
    var tarotReady = (rx.tarot && typeof Image !== 'undefined') ? new Promise(function (resolve) {
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = function () { resolve(null); };
      im.src = tarotSrc(rx.tarot);
      if (im.complete && im.naturalWidth > 0) resolve(im);
    }) : Promise.resolve(null);

    return Promise.all([fontLoad, tarotReady]).then(function (loaded) {
      var tarotImg = loaded[1];
      var x = 76, maxW = W - 152;

      function rr(px, py, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(px + r, py);
        ctx.arcTo(px + w, py, px + w, py + h, r);
        ctx.arcTo(px + w, py + h, px, py + h, r);
        ctx.arcTo(px, py + h, px, py, r);
        ctx.arcTo(px, py, px + w, py, r);
        ctx.closePath();
      }
      function pill(text, px, py, bg, fg) {
        ctx.font = '700 22px "Pretendard", sans-serif';
        var w = ctx.measureText(text).width + 40, h = 42;
        ctx.fillStyle = bg; rr(px, py, w, h, 21); ctx.fill();
        ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(text, px + 20, py + h / 2 + 1);
        ctx.textBaseline = 'alphabetic';
        return w;
      }
      function banner(text, px, py, w, h, bg, num) {
        ctx.fillStyle = bg; rr(px, py, w, h, 20); ctx.fill();
        var tx = px + 22;
        if (num) {
          ctx.fillStyle = '#6A53D6'; ctx.beginPath(); ctx.arc(px + 32, py + h / 2, 18, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FFFFFF'; ctx.font = '700 21px "Pretendard", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(num), px + 32, py + h / 2 + 1);
          ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; tx = px + 62;
        }
        ctx.fillStyle = '#1B2A33'; ctx.font = '600 24px "Pretendard", sans-serif';
        var maxw = w - (tx - px) - 20, orig = String(text), str = orig;
        while (str.length > 1 && ctx.measureText(str + (str.length < orig.length ? '…' : '')).width > maxw) str = str.slice(0, -1);
        if (str.length < orig.length) str += '…';
        ctx.fillText(str, tx, py + h / 2 + 8);
      }

      // 1) 스카이블루~민트 히어로 배너
      var g = ctx.createLinearGradient(0, 0, 0, 470);
      g.addColorStop(0, '#26738B'); g.addColorStop(.34, '#3E97AF'); g.addColorStop(.66, '#7CC8D5'); g.addColorStop(1, '#C9EFEA');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, 470);
      ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.beginPath(); ctx.arc(910, 96, 150, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      ctx.beginPath(); ctx.ellipse(150, 228, 58, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(196, 212, 36, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(920, 190, 54, 18, 0, 0, Math.PI * 2); ctx.fill();
      // hills
      ctx.fillStyle = '#A9DF8E';
      ctx.beginPath(); ctx.moveTo(0, 404); ctx.bezierCurveTo(200, 334, 420, 404, 560, 384); ctx.bezierCurveTo(760, 354, 900, 404, 1080, 384); ctx.lineTo(1080, 470); ctx.lineTo(0, 470); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7CCB78';
      ctx.beginPath(); ctx.moveTo(0, 440); ctx.bezierCurveTo(240, 400, 480, 450, 700, 430); ctx.bezierCurveTo(880, 415, 980, 440, 1080, 432); ctx.lineTo(1080, 470); ctx.lineTo(0, 470); ctx.closePath(); ctx.fill();

      // 2) 친근한 아바타 (자체 draw)
      ctx.fillStyle = 'rgba(20,70,80,.16)'; ctx.beginPath(); ctx.ellipse(540, 292, 110, 16, 0, 0, Math.PI * 2); ctx.fill();
      // hoodie
      ctx.fillStyle = '#F3FBFE';
      ctx.beginPath(); ctx.moveTo(428, 304); ctx.quadraticCurveTo(430, 236, 540, 226); ctx.quadraticCurveTo(650, 236, 652, 304); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#C9E1EA'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(506, 230); ctx.quadraticCurveTo(540, 258, 574, 230); ctx.stroke();
      // neck + ears
      ctx.fillStyle = '#F1B791'; rr(506, 190, 68, 46, 18); ctx.fill();
      ctx.fillStyle = '#F7C7A4';
      ctx.beginPath(); ctx.arc(460, 152, 16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(620, 152, 16, 0, Math.PI * 2); ctx.fill();
      // head
      var hg = ctx.createRadialGradient(510, 118, 16, 540, 155, 96);
      hg.addColorStop(0, '#FFEBD9'); hg.addColorStop(1, '#F3BC94');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(540, 150, 78, 0, Math.PI * 2); ctx.fill();
      // hair
      ctx.fillStyle = '#63402A';
      ctx.beginPath(); ctx.moveTo(461, 152); ctx.quadraticCurveTo(452, 66, 540, 62); ctx.quadraticCurveTo(628, 66, 619, 152);
      ctx.quadraticCurveTo(598, 100, 566, 94); ctx.quadraticCurveTo(538, 106, 512, 88); ctx.quadraticCurveTo(478, 98, 461, 152); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#9C744E'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(486, 84); ctx.quadraticCurveTo(516, 66, 548, 72); ctx.stroke();
      // sprout
      ctx.strokeStyle = '#4FA45F'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(540, 64); ctx.lineTo(540, 30); ctx.stroke();
      ctx.fillStyle = '#7FD07E'; ctx.beginPath(); ctx.moveTo(540, 42); ctx.quadraticCurveTo(510, 36, 504, 12); ctx.quadraticCurveTo(534, 12, 542, 38); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5FBB74'; ctx.beginPath(); ctx.moveTo(543, 38); ctx.quadraticCurveTo(568, 26, 580, 6); ctx.quadraticCurveTo(548, 6, 536, 32); ctx.closePath(); ctx.fill();
      // eyebrows
      ctx.strokeStyle = '#6A4630'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(488, 124); ctx.quadraticCurveTo(502, 116, 514, 123); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(566, 123); ctx.quadraticCurveTo(578, 116, 592, 124); ctx.stroke();
      // eyes
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.ellipse(512, 152, 16, 19, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(568, 152, 16, 19, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3A2B27';
      ctx.beginPath(); ctx.arc(514, 154, 11, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(566, 154, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(518, 149, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(570, 149, 4, 0, Math.PI * 2); ctx.fill();
      // cheeks
      ctx.fillStyle = 'rgba(255,142,168,.42)';
      ctx.beginPath(); ctx.arc(484, 186, 18, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(596, 186, 18, 0, Math.PI * 2); ctx.fill();
      // mouth
      ctx.strokeStyle = '#8A4B3A'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(508, 188); ctx.quadraticCurveTo(540, 214, 572, 188); ctx.stroke();

      // 3) 히어로 타이틀 · 날짜 · 오늘 정보
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 44px "Noto Serif KR", serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText('마음쉼 처방전', x, 104);
      ctx.font = '600 24px "Pretendard", sans-serif'; ctx.fillStyle = '#EAF8FB';
      ctx.fillText('오늘도 마음을 쉬어 가요', x, 142);
      var dateTxt = dotDate(todayKey());
      ctx.font = '700 24px "Pretendard", sans-serif';
      var dw = ctx.measureText(dateTxt).width + 40;
      ctx.fillStyle = 'rgba(255,255,255,.84)'; rr(W - x - dw, 64, dw, 46, 23); ctx.fill();
      ctx.fillStyle = '#173A33'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(dateTxt, W - x - dw / 2, 88);
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#12262E'; ctx.font = '900 64px "Noto Serif KR", serif';
      ctx.fillText('오늘의 처방전', 540, 364);
      var meta = rx.cond.label;
      if (state.mbti) meta += ' · ' + state.mbti + ' ' + rx.mbtiName;
      if (state.blood) meta += ' · ' + state.blood + '형';
      if (rx.saju) meta += ' · ' + rx.lackEl.full + ' 부족';
      if (rx.tarot) meta += ' · ' + rx.tarot.title;
      ctx.fillStyle = '#173A33'; ctx.font = '600 25px "Pretendard", sans-serif';
      var metaTxt = meta;
      while (metaTxt.length > 8 && ctx.measureText(metaTxt).width > maxW) metaTxt = metaTxt.slice(0, -2);
      if (metaTxt !== meta) metaTxt += '…';
      ctx.fillText(metaTxt, 540, 408);

      // 4) 흰 시트 (둥근 상단)
      ctx.fillStyle = '#FFFFFF'; rr(0, 436, W, H - 436 + 60, 46); ctx.fill();
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

      var cur = 466;
      // 01 치유 음악
      pill('HEALING MUSIC', x, cur, '#EFE9FC', '#5740C0'); cur += 42 + 14;
      ctx.fillStyle = '#1B2A33'; ctx.font = '700 40px "Noto Serif KR", serif';
      ctx.fillText(rx.track.id + ' · ' + rx.track.title, x, cur + 40); cur += 52;
      ctx.font = '400 26px "Pretendard", sans-serif';
      var first = String(rx.track.desc).split('. ')[0]; if (first.indexOf('.') < 0) first += '.';
      cur = drawParaTop(ctx, rx.track.kicker + ' · ' + rx.track.bpm + ' — ' + first, x, cur, maxW, 36, 2, '#33454F');
      cur += 24;

      // 02·03 2단 (루틴 · 음식과 차)
      var rowTop = cur, colW = (maxW - 28) / 2, colR = x + colW + 28;
      // 루틴
      pill('오늘의 루틴', x, rowTop, '#DDF4EE', '#1C6A58');
      var ry = rowTop + 42 + 12;
      var items = [rx.cond.routine[0].t];
      if (rx.group) items.push(rx.group.routine[0].t); else items.push(rx.cond.routine[1].t);
      items.forEach(function (t, i) { banner(t, x, ry, colW, 58, '#F5FAFD', i + 1); ry += 58 + 8; });
      // 음식과 차
      pill('음식 & 차', colR, rowTop, '#FDE8D3', '#8A4A14');
      var fy = rowTop + 42 + 12;
      banner(rx.cond.foods[0].n + ' · ' + rx.cond.teas[0].n, colR, fy, colW, 58, '#FEF3E4', 0); fy += 58 + 8;
      if (rx.lackEl) { ctx.font = '500 21px "Pretendard", sans-serif'; fy = drawParaTop(ctx, '오행 힌트: ' + rx.lackEl.food, colR, fy, colW, 29, 2, '#5E6F79'); }
      cur = Math.max(ry, fy) + 24;

      // 04 타로 + 간이 오행
      var tLeftW = 560, sLeft = x + tLeftW + 24, sW = maxW - tLeftW - 24;
      var leftBottom = cur, rightBottom = cur;
      if (rx.tarot) {
        pill('오늘의 타로', x, cur, '#EFE9FC', '#5740C0');
        var ty = cur + 42 + 12;
        var thumbW = 92, thumbH = 156, tx = x;
        if (tarotImg) {
          ctx.save(); rr(x, ty, thumbW, thumbH, 10); ctx.clip();
          ctx.drawImage(tarotImg, x, ty, thumbW, thumbH);
          ctx.restore();
          ctx.strokeStyle = '#D9CDB6'; ctx.lineWidth = 2; rr(x + 1, ty + 1, thumbW - 2, thumbH - 2, 9); ctx.stroke();
          tx = x + thumbW + 18;
        }
        var tW = x + tLeftW - tx;
        var tTitle = rx.tarot.num + ' · ' + rx.tarot.title;
        var tfs = 27;
        ctx.fillStyle = '#1B2A33'; ctx.font = '600 ' + tfs + 'px "Pretendard", sans-serif';
        while (tfs > 19 && ctx.measureText(tTitle).width > tW) { tfs--; ctx.font = '600 ' + tfs + 'px "Pretendard", sans-serif'; }
        ctx.fillText(tTitle, tx, ty + 24);
        ctx.fillStyle = '#5740C0'; ctx.font = '600 21px "Pretendard", sans-serif';
        var tSub = rx.tarot.en + ' · ' + rx.tarot.keyword;
        while (tSub.length > 2 && ctx.measureText(tSub).width > tW) tSub = tSub.slice(0, -1);
        if (tSub.length < (rx.tarot.en + ' · ' + rx.tarot.keyword).length) tSub += '…';
        ctx.fillText(tSub, tx, ty + 52);
        ctx.font = '400 24px "Pretendard", sans-serif';
        var ty2 = drawParaTop(ctx, rx.tarot.message, tx, ty + 64, tW, 32, 2, '#33454F');
        ctx.font = '500 22px "Pretendard", sans-serif';
        ty2 = drawParaTop(ctx, '작은 행동 — ' + rx.tarot.action, tx, ty2, tW, 30, 1, '#2B3550');
        leftBottom = Math.max(ty + (tarotImg ? thumbH : 0), ty2);
      }
      if (rx.saju) {
        pill('간이 오행', sLeft, cur, '#E1F2FA', '#1F5F8F');
        var sy = cur + 42 + 12;
        ctx.font = '600 19px "Pretendard", sans-serif'; ctx.fillStyle = '#5E6F79';
        ctx.fillText(rx.saju.pillars, sLeft, sy + 15); sy += 26;
        D.elementOrder.forEach(function (k) {
          var e = D.elements[k], n = rx.saju.counts[k];
          ctx.fillStyle = e.color; ctx.font = '700 20px "Pretendard", sans-serif';
          ctx.fillText(e.full, sLeft, sy + 15);
          ctx.fillStyle = '#E3EEF4'; rr(sLeft + 72, sy + 3, sW - 118, 14, 7); ctx.fill();
          ctx.fillStyle = e.color; rr(sLeft + 72, sy + 3, Math.max(14, (sW - 118) * (n / 5)), 14, 7); ctx.fill();
          ctx.fillStyle = '#5E6F79'; ctx.font = '500 19px "Pretendard", sans-serif';
          ctx.fillText(n + '개', sLeft + sW - 34, sy + 15);
          sy += 27;
        });
        rightBottom = sy;
      }
      cur = Math.max(leftBottom, rightBottom) + 20;

      // 마무리 배너
      var bTop = Math.min(cur, H - 232);
      ctx.fillStyle = '#F4F0FD'; rr(x, bTop, maxW, 86, 24); ctx.fill();
      ctx.fillStyle = '#1B2A33'; ctx.font = '700 28px "Pretendard", sans-serif';
      ctx.fillText('오늘도 마음을 잘 챙겼어요', x + 28, bTop + 38);
      ctx.fillStyle = '#5E6F79'; ctx.font = '500 21px "Pretendard", sans-serif';
      ctx.fillText('hyunseok1220.github.io/korean-name-hangul-studio/healing-music', x + 28, bTop + 68);

      // footer
      ctx.strokeStyle = '#E4EEF3'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, H - 112); ctx.lineTo(W - x, H - 112); ctx.stroke();
      ctx.fillStyle = '#5740C0'; ctx.font = '700 22px "Pretendard", sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('무료 · 광고 없음 · 의학적 진단 아님', x, H - 64);
      ctx.fillStyle = '#5E6F79'; ctx.font = '500 20px "Pretendard", sans-serif'; ctx.textAlign = 'right';
      ctx.fillText('마음쉼 처방전', W - x, H - 64);
      ctx.textAlign = 'left';
      return cv;
    });
  }

  function showImageSheet(dataUrl, filename, canvas) {
    var root = $('#overlayRoot');
    root.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="치유 카드 이미지">' +
      '<div class="sheet-inner"><img alt="마음쉼 처방전 치유 카드" src="' + dataUrl + '">' +
      '<p class="sheet-cap">이미지를 길게 눌러 사진에 저장하거나, 아래 버튼으로 공유해 보세요.</p>' +
      '<div class="sheet-btns"><button class="sheet-btn is-solid" id="sheetDownload" type="button">파일로 저장</button>' +
      '<button class="sheet-btn" id="sheetShare" type="button">공유하기</button>' +
      '<button class="sheet-btn" id="sheetClose" type="button">닫기</button></div></div></div>';
    function close() { root.innerHTML = ''; }
    $('#sheetClose').addEventListener('click', close);
    $('.sheet', root).addEventListener('click', function (e) { if (e.target === $('.sheet', root)) close(); });
    $('#sheetDownload').addEventListener('click', function () {
      var a = doc.createElement('a'); a.href = dataUrl; a.download = filename; doc.body.appendChild(a); a.click(); a.remove();
      toast('이미지 파일을 저장했어요');
    });
    $('#sheetShare').addEventListener('click', function () {
      if (global.navigator && navigator.share && canvas && canvas.toBlob) {
        canvas.toBlob(function (blob) {
          try {
            var file = new File([blob], filename, { type: 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: '마음쉼 처방전' }).catch(function () {});
            else navigator.share({ title: '마음쉼 처방전', text: buildShareText() }).catch(function () {});
          } catch (e) { toast('공유를 지원하지 않아요 — 길게 눌러 저장해 주세요'); }
        }, 'image/png');
      } else { toast('공유를 지원하지 않아요 — 길게 눌러 저장해 주세요'); }
    });
  }

  function saveCard() {
    if (!state.condition) { toast('먼저 오늘의 처방전을 받아 주세요'); return; }
    if (!resultShown) renderResult();
    var filename = '마음쉼-처방전-' + todayKey() + '.png';
    renderCardCanvas().then(function (cv) {
      var dataUrl = cv.toDataURL('image/png');
      log('hm_card', { toss: tossOn() ? '1' : '0' });
      if (tossOn()) { showImageSheet(dataUrl, filename, cv); return; }
      try {
        var a = doc.createElement('a');
        a.href = dataUrl; a.download = filename;
        doc.body.appendChild(a); a.click(); a.remove();
        toast('치유 카드 PNG를 저장했어요');
      } catch (e) {
        showImageSheet(dataUrl, filename, cv);
      }
    }).catch(function () { toast('카드를 만들지 못했어요'); });
  }

  function quickShare() {
    if (!state.condition) { toast('먼저 오늘의 처방전을 받아 주세요'); return; }
    if (!resultShown) renderResult();
    var text = buildShareText();
    var t = global.UT_TOSS;
    var chain = Promise.resolve(false);
    if (t && t.share) chain = Promise.resolve(t.share('마음쉼 처방전', text)).catch(function () { return false; });
    chain.then(function (ok) {
      if (ok) { log('hm_share', { via: 'toss' }); toast('공유 창을 열었어요'); return null; }
      if (global.navigator && navigator.share) {
        return renderCardCanvas().then(function (cv) {
          return new Promise(function (resolve) {
            cv.toBlob(function (blob) {
              try {
                var file = new File([blob], '마음쉼-처방전-' + todayKey() + '.png', { type: 'image/png' });
                var payload = (navigator.canShare && navigator.canShare({ files: [file] })) ? { title: '마음쉼 처방전', text: text, files: [file] } : { title: '마음쉼 처방전', text: text };
                navigator.share(payload).then(function () { resolve(true); }).catch(function (e) { resolve(e && e.name === 'AbortError'); });
              } catch (e) { resolve(false); }
            }, 'image/png');
          });
        }).then(function (shared) {
          if (shared) { log('hm_share', { via: 'web' }); toast('공유 창을 열었어요'); return null; }
          return copyText(text).then(function (ok) { if (ok) toast('결과를 복사했어요'); else { toast('길게 눌러 복사할 수 있게 텍스트를 열었어요', true); showTextSheet(text); } log('hm_share', { via: 'copy' }); });
        });
      }
      return copyText(text).then(function (ok) { if (ok) toast('공유를 지원하지 않아 결과를 복사했어요'); else { toast('길게 눌러 복사할 수 있게 텍스트를 열었어요', true); showTextSheet(text); } log('hm_share', { via: 'copy' }); });
    });
  }

  function bindResultActions() {
    var copy = $('#copyBtn'), card = $('#cardBtn'), share = $('#shareBtn');
    if (copy) copy.addEventListener('click', copyResult);
    if (card) card.addEventListener('click', saveCard);
    if (share) share.addEventListener('click', quickShare);
  }

  /* ───────── 기록 (localStorage) ───────── */
  function saveRecord() {
    var rx = computeRx();
    if (!rx) return;
    var rec = {
      date: todayKey(), condition: state.condition, mbti: state.mbti || '', blood: state.blood || '',
      birth: state.birth || '', tarot: state.tarot ? state.tarot.id : '', track: rx.track.id,
      lack: rx.saju ? rx.saju.lack : '', ts: Date.now()
    };
    storeSet('hm_record_' + todayKey(), JSON.stringify(rec));
    renderHistory();
  }

  function renderHistory() {
    var sec = $('#historySec');
    if (!sec) return;
    var keys = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf('hm_record_') === 0) keys.push(k);
      }
    } catch (e) { /* noop */ }
    var recs = keys.map(function (k) {
      try { return JSON.parse(storeGet(k)); } catch (e) { return null; }
    }).filter(Boolean).sort(function (a, b) { return a.date < b.date ? 1 : -1; }).slice(0, 7);
    if (!recs.length) { sec.hidden = true; sec.innerHTML = ''; return; }
    sec.hidden = false;
    sec.innerHTML = '<h2 id="historyH">나의 처방 기록</h2><div class="history-list">' + recs.map(function (r) {
      var st = stateById(r.condition);
      var tc = tarotById(r.tarot);
      var parts = [];
      if (st) parts.push('<span class="h-state">' + esc(st.label) + '</span>');
      if (r.mbti) parts.push(esc(r.mbti));
      if (r.blood) parts.push(esc(r.blood) + '형');
      if (tc) parts.push('🃏 ' + esc(tc.title));
      return '<div class="history-item"><span class="h-date">' + esc(dotDate(r.date)) + '</span>' + parts.join(' · ') +
        (r.date === todayKey() ? ' <span class="meta-chip">오늘</span>' : '') + '</div>';
    }).join('') + '</div>';
  }

  /* ───────── 아카이브 ───────── */
  function renderArchive() {
    if (archiveBuilt) return;
    archiveBuilt = true;
    var box = $('#archiveList');
    var upd = $('#archiveUpdated');
    if (upd) upd.textContent = '최초 구축 ' + D.updatedLabel + ' · 실제 확인한 논문·서적만 서지정보와 핵심 요지를 인용했습니다(원문 전재 없음). 새 근거가 확인되면 계속 업데이트합니다.';
    var html = '';
    D.categories.forEach(function (cat) {
      var list = D.sources.filter(function (s) { return s.cat === cat.id; });
      if (!list.length) return;
      html += '<section class="arc-cat" aria-labelledby="arc-' + cat.id + '"><h3 class="arc-cat-title" id="arc-' + cat.id + '">' + esc(cat.label) + '<span class="n">' + list.length + '건</span></h3>';
      list.forEach(function (s) {
        html += '<article class="src-card" id="src-' + s.id + '" data-src-card="' + s.id + '">' +
          '<p class="src-id">' + esc(s.id.toUpperCase()) + ' · ' + esc(s.short) + '</p>' +
          '<p class="src-title">' + esc(s.title) + '</p>' +
          '<p class="src-cite">' + esc(s.cite) + '</p>' +
          '<p class="src-finding">' + esc(s.finding) + '</p>' +
          '<p class="src-apply"><strong>우리 서비스에서</strong> — ' + esc(s.apply) + '</p>' +
          (s.doi ? '<p class="src-doi">DOI: ' + esc(s.doi) + '</p>' : '') +
          '</article>';
      });
      html += '</section>';
    });
    html += '<div class="disclaimer" style="margin-top:22px"><strong>근거 읽는 법</strong>연구 결과는 사람·상황에 따라 다르게 나타날 수 있어요. 이 서비스는 진단·치료가 아닌 일상 돌봄의 참고이며, 단정적인 표현을 쓰지 않습니다. 새 자료는 이 탭과 healing-music-hub/research-archive.md에 계속 업데이트합니다.</div>';
    box.innerHTML = html;
  }

  function switchView(which) {
    var isArchive = which === 'archive';
    $('#viewRx').hidden = isArchive;
    $('#viewArchive').hidden = !isArchive;
    var tr = $('#tabRx'), ta = $('#tabArchive');
    tr.classList.toggle('is-on', !isArchive); tr.setAttribute('aria-selected', String(!isArchive));
    ta.classList.toggle('is-on', isArchive); ta.setAttribute('aria-selected', String(isArchive));
    var hb = $('#handRx');
    if (hb) hb.classList.toggle('is-primary', !isArchive);
    if (isArchive) renderArchive();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function gotoArchive(srcId) {
    switchView('archive');
    renderArchive();
    setTimeout(function () {
      var card = doc.getElementById('src-' + srcId);
      if (!card) return;
      $all('.src-card.is-target').forEach(function (c) { c.classList.remove('is-target'); });
      card.classList.add('is-target');
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  }

  /* ───────── 한 손 바 ───────── */
  function renderHandbar() {
    var row = $('#handRow');
    var items = [
      { id: 'handRx', label: '처방전', icon: IC.rx, primary: true },
      { id: 'handTarot', label: '타로', icon: IC.cards },
      { id: 'handCopy', label: '복사', icon: IC.copy },
      { id: 'handCard', label: '카드', icon: IC.image },
      { id: 'handShare', label: '공유', icon: IC.share }
    ];
    row.innerHTML = items.map(function (it) {
      return '<button class="hand-btn' + (it.primary ? ' is-primary' : '') + '" id="' + it.id + '" type="button"><span class="hand-ic" aria-hidden="true">' + it.icon + '</span><span class="hand-lb">' + it.label + '</span></button>';
    }).join('');
    $('#handRx').addEventListener('click', function () {
      if ($('#viewArchive').hidden === false) switchView('rx');
      runPrescription();
    });
    $('#handTarot').addEventListener('click', function () {
      if ($('#viewArchive').hidden === false) switchView('rx');
      var t = $('#stepTarot');
      if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'start' }); t.classList.remove('is-flash'); void t.offsetWidth; t.classList.add('is-flash'); }
      toast(state.tarot ? '오늘의 카드는 이미 뽑았어요 — 아래에서 다시 뽑을 수 있어요' : '마음이 가는 카드 한 장을 눌러 보세요', true);
    });
    $('#handCopy').addEventListener('click', copyResult);
    $('#handCard').addEventListener('click', saveCard);
    $('#handShare').addEventListener('click', quickShare);
  }

  /* ───────── 처방전 받기 ───────── */
  function runPrescription() {
    if (!state.condition) {
      toast('먼저 지금 상태를 골라 주세요', true);
      var s = $('#stepState');
      if (s) { s.scrollIntoView({ behavior: 'smooth', block: 'start' }); s.classList.remove('is-flash'); void s.offsetWidth; s.classList.add('is-flash'); }
      return;
    }
    if (!resultShown) renderResult(); else refreshResult();
    saveRecord();
    log('hm_rx', { state: state.condition, mbti: state.mbti || '', blood: state.blood || '', tarot: state.tarot ? state.tarot.id : '' });
    var r = $('#result');
    if (r) r.scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast('오늘의 처방전이 나왔어요');
  }

  function refreshResult() {
    if (!resultShown) return;
    var a = activeAudio();
    var wasPlaying = a && !a.paused;
    var prevTime = a ? a.currentTime : 0;
    var prevTrack = currentTrackId;
    renderResult();
    // 곡이 바뀌었고 재생 중이 아니면 추천곡으로 표시만 갱신
    var rx = computeRx();
    if (rx && !wasPlaying && prevTrack !== rx.track.id) {
      currentTrackId = rx.track.id;
      syncTrackUi(currentTrackId);
      updatePlayBtn(false);
      updateProgress();
    } else if (a) {
      try { a.currentTime = prevTime; } catch (e) { /* noop */ }
      updatePlayBtn(wasPlaying);
    }
  }

  function onInputChanged() {
    if (resultShown) refreshResult();
  }

  /* ───────── 초기화 ───────── */
  function restore() {
    var s = storeGet('hm_state'); if (s && stateById(s)) state.condition = s;
    var m = storeGet('hm_mbti'); if (m && D.mbtiTypes[m]) state.mbti = m;
    state.mbtiSkip = storeGet('hm_mbti_skip') === '1';
    var b = storeGet('hm_blood'); if (b && D.bloods[b]) state.blood = b;
    var d = storeGet('hm_birth'); if (d && computeSaju(d)) state.birth = d;
    return !!(state.condition || state.mbti || state.blood || state.birth);
  }

  function init() {
    setupAudio();
    renderHeroChips();
    renderStateGrid();
    renderMbtiGrid();
    renderBloodGrid();
    renderTarotDeck();
    renderHandbar();

    // 카테고리 원 → 해당 입력 단계로 이동
    $all('.cat-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = $('#' + b.getAttribute('data-step'));
        if (!t) return;
        t.scrollIntoView({ behavior: 'smooth', block: 'start' });
        t.classList.remove('is-flash'); void t.offsetWidth; t.classList.add('is-flash');
      });
    });
    // 히어로 상단 원형 버튼
    var ta = $('#topArchive');
    if (ta) ta.addEventListener('click', function () { switchView('archive'); });
    var tt = $('#topTarot');
    if (tt) tt.addEventListener('click', function () {
      if ($('#viewArchive').hidden === false) switchView('rx');
      var t = $('#stepTarot');
      if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'start' }); t.classList.remove('is-flash'); void t.offsetWidth; t.classList.add('is-flash'); }
    });

    var birth = $('#birth');
    if (birth) {
      birth.addEventListener('change', function () {
        state.birth = birth.value || '';
        if (state.birth && !computeSaju(state.birth)) { state.birth = ''; birth.value = ''; toast('생년월일을 다시 확인해 주세요'); }
        state.birth ? storeSet('hm_birth', state.birth) : storeRemove('hm_birth');
        renderElementPreview();
        onInputChanged();
      });
    }
    var bc = $('#birthClear');
    if (bc) bc.addEventListener('click', function () {
      state.birth = ''; storeRemove('hm_birth'); if (birth) birth.value = '';
      renderElementPreview(); onInputChanged();
    });

    var restored = restore();
    syncSelections();
    $('#rxBtn').addEventListener('click', runPrescription);

    // 상단 탭
    $('#tabRx').addEventListener('click', function () { switchView('rx'); });
    $('#tabArchive').addEventListener('click', function () { switchView('archive'); });

    // 문서 전역: 동적으로 그려지는 근거 칩 (입력 폼 쪽)
    doc.addEventListener('click', function (e) {
      var chip = e.target && e.target.closest ? e.target.closest('.ev-chip[data-src]') : null;
      if (!chip) return;
      if (chip.closest('#result')) return; // 결과 칩은 개별 바인딩
      gotoArchive(chip.getAttribute('data-src'));
    });

    renderHistory();
    if (restored) {
      toast('지난번에 골랐던 내용을 불러왔어요', true);
    }
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();

  // 테스트·디버그용 (읽기 전용)
  global.HM_APP = {
    computeSaju: computeSaju,
    getState: function () { return state; },
    tarotImgHtml: tarotImgHtml,
    tarotSrc: tarotSrc,
    tarotHand: tarotHand,
    renderCardCanvas: renderCardCanvas,
    buildShareText: buildShareText
  };
})(typeof window !== 'undefined' ? window : this);
