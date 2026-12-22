/* 신혼·육아 정부혜택 — app.js (vanilla JS, no external requests) */
(function () {
  'use strict';

  // ---------- 상수 ----------
  var WEB_URL = 'https://hyunseok1220.github.io/korean-name-hangul-studio/gov-benefits/';
  var ID = 0, NAME = 1, SUM = 2, TARGET = 3, CRIT = 4, CONTENT = 5, HOW = 6, DEADLINE = 7,
      ORG = 8, ORGTYPE = 9, FIELD = 10, TYPES = 11, USERTYPE = 12, RECEIPT = 13, PHONE = 14,
      VIEWS = 15, UPDATED = 16, PURPOSE = 17, DOCS = 18, APPLY = 19, DETAIL = 20, DEPT = 21,
      SCOPE = 22, SIDO_I = 23, SG_I = 24;
  var KEY_MYREGION = 'gb_myregion', KEY_SHOWOTHER = 'gb_show_other', KEY_OTHER = 'gb_other_region';
  var BM_PREFIX = 'gb_bm_';

  var SHORT_SIDO = {
    '서울특별시': '서울', '부산광역시': '부산', '대구광역시': '대구', '인천광역시': '인천',
    '대전광역시': '대전', '울산광역시': '울산', '세종특별자치시': '세종', '경기도': '경기',
    '강원특별자치도': '강원', '충청북도': '충북', '충청남도': '충남', '전북특별자치도': '전북',
    '전남광주통합특별시': '전남광주', '경상북도': '경북', '경상남도': '경남', '제주특별자치도': '제주'
  };
  var FIELD_ORDER = ['임신·출산', '보육·교육', '보호·돌봄', '주거·자립', '생활안정', '보건·의료', '고용·창업', '농림축산어업', '문화·환경', '행정·안전'];
  var TYPE_GROUPS = [
    { k: 'cash', label: '현금' }, { k: 'voucher', label: '바우처·이용권' }, { k: 'loan', label: '대출·융자' },
    { k: 'care', label: '돌봄·서비스' }, { k: 'reduce', label: '감면' }, { k: 'inkind', label: '현물·기타' }
  ];
  var AUDS = [
    { k: 'newly', label: '신혼·예비부모', words: ['신혼', '예비부모', '예비신혼', '예비 신혼', '결혼', '혼인'] },
    { k: 'preg', label: '임신·출산', words: ['임신', '임산부', '출산', '산모', '신생아', '난임', '태아', '산후', '입양', '유산'] },
    { k: 'child', label: '영유아·아동', words: ['영유아', '아동', '어린이', '유아', '소아', '신생아', '보육', '어린이집', '유치원', '양육'] },
    { k: 'multi', label: '다자녀', words: ['다자녀', '세자녀', '셋째', '3자녀', '다둥이'] },
    { k: 'single', label: '한부모·조손', words: ['한부모', '조손', '미혼모', '미혼부', '위탁아동'] },
    { k: 'low', label: '저소득', words: ['기초생활', '차상위', '수급자', '중위소득', '저소득', '생계급여'] }
  ];
  var KIND_ICON_FALLBACK = '•';
  var S = {
    rows: [], meta: null, sidos: [], sg: [], pseudo: [], doh: [],
    myRegion: null, showOther: false, other: { s: -1, g: '' },
    tab: 'home', month: new Date().getMonth() + 1,
    filters: { field: '', aud: '', type: '', q: '' },
    sort: { home: 'views', benefits: 'views' },
    limit: { home: 24, benefits: 30 },
    saved: new Set(),
    ready: false
  };
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  // ---------- 유틸 ----------
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }
  function svgIcon(id, cls) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('class', cls || 'ic');
    s.setAttribute('aria-hidden', 'true');
    var u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    u.setAttribute('href', '#' + id);
    s.appendChild(u);
    return s;
  }
  function fmtNum(n) { try { return Number(n).toLocaleString('ko-KR'); } catch (e) { return String(n); } }
  function shortSido(name) { return SHORT_SIDO[name] || name; }
  function storageGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function storageSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  function storageRemove(k) { try { window.localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  function safeJson(s) { try { return JSON.parse(s); } catch (e) { return null; } }
  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg; t.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2400);
  }
  function isValidHttp(u) { return typeof u === 'string' && /^https?:\/\//i.test(u); }

  // ---------- 데이터 로딩/복원 ----------
  function b64ToBytes(b64) {
    var bin = atob(b64);
    var len = bin.length, out = new Uint8Array(len);
    for (var i = 0; i < len; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function inflateWithStream(raw) {
    if (typeof DecompressionStream === 'undefined') return Promise.reject(new Error('no DecompressionStream'));
    try {
      var ds = new DecompressionStream('deflate-raw');
      var stream = new Blob([raw]).stream().pipeThrough(ds);
      return new Response(stream).arrayBuffer().then(function (buf) { return new Uint8Array(buf); });
    } catch (e) { return Promise.reject(e); }
  }
  function inflateWithTiny(raw, outLen) {
    if (typeof window.tinyInflate !== 'function') throw new Error('no inflate');
    var dest = new Uint8Array(outLen);
    var res = window.tinyInflate(raw, dest);
    return res;
  }
  function decodeData() {
    var b64 = window.GB_DATA_B64 || '';
    if (!b64) return Promise.reject(new Error('데이터가 없어요'));
    var bytes = b64ToBytes(b64);
    var outLen = bytes[0] | (bytes[1] << 8) | (bytes[2] << 16) | (bytes[3] << 24);
    var raw = bytes.subarray(4);
    return inflateWithStream(raw).catch(function () {
      return inflateWithTiny(raw, outLen);
    }).then(function (u8) {
      var text = new TextDecoder('utf-8').decode(u8);
      return JSON.parse(text);
    });
  }

  function prepareRows(data) {
    S.meta = data.meta; S.sidos = data.sidos; S.sg = data.sigungu; S.pseudo = data.pseudo || []; S.doh = data.doh || [];
    S.rows = data.rows.map(function (r) {
      r.hay = (r[NAME] + ' ' + r[SUM] + ' ' + r[ORG] + ' ' + r[FIELD] + ' ' + r[TYPES] + ' ' + r[USERTYPE] + ' ' + r[TARGET] + ' ' + r[PURPOSE] + ' ' + r[CONTENT] + ' ' + r[DEPT]).toLowerCase();
      r.tmask = typeMask(r[TYPES]);
      r.amask = audMask(r.hay);
      return r;
    });
  }
  function typeMask(types) {
    var toks = String(types || '').split('||');
    var m = 0;
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i].trim();
      if (!t) continue;
      if (t.indexOf('융자') >= 0 || t.indexOf('대출') >= 0) m |= 4;
      else if (t.indexOf('현금') >= 0) m |= 1;
      if (t.indexOf('이용권') >= 0 || t.indexOf('바우처') >= 0 || t.indexOf('상품권') >= 0) m |= 2;
      if (t.indexOf('서비스') >= 0 || t.indexOf('돌봄') >= 0) m |= 8;
      if (t.indexOf('감면') >= 0) m |= 16;
      if (t.indexOf('현물') >= 0) m |= 32;
    }
    if (!m) m = 32;
    return m;
  }
  var AUD_BITS = { newly: 1, preg: 2, child: 4, multi: 8, single: 16, low: 32 };
  function audMask(hay) {
    var m = 0;
    for (var i = 0; i < AUDS.length; i++) {
      var w = AUDS[i].words;
      for (var j = 0; j < w.length; j++) { if (hay.indexOf(w[j]) >= 0) { m |= AUD_BITS[AUDS[i].k]; break; } }
    }
    return m;
  }

  // ---------- 지역 매칭 ----------
  function pointInRingFlat(flat, x, y) {
    // flat: [x1,y1,x2,y2,...] in 1e-4 degree ints; x,y in same ints
    var inside = false, n = flat.length;
    for (var i = 0, j = n - 2; i < n; j = i, i += 2) {
      var xi = flat[i], yi = flat[i + 1], xj = flat[j], yj = flat[j + 1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }
  function pointInPolys(polys, lon, lat) {
    var x = Math.round(lon * 10000), y = Math.round(lat * 10000);
    for (var p = 0; p < polys.length; p++) {
      var rings = polys[p];
      if (!rings.length) continue;
      if (!pointInRingFlat(rings[0], x, y)) continue;
      var inHole = false;
      for (var h = 1; h < rings.length; h++) { if (pointInRingFlat(rings[h], x, y)) { inHole = true; break; } }
      if (!inHole) return true;
    }
    return false;
  }
  function findSgIndex(sidoIdx, name) {
    for (var i = 0; i < S.sg.length; i++) if (S.sg[i][0] === sidoIdx && S.sg[i][1] === name) return i;
    return -1;
  }
  var ICHEON_I = S.sidos.indexOf('인천광역시');
  function applyPseudoRule(rule, lon, lat) {
    if (rule === 'ic_jung') return (lon >= 126.60) ? '제물포구' : '영종구';
    if (rule === 'ic_dong') return '제물포구';
    if (rule === 'ic_seo') return (lat >= 37.57) ? '검단구' : '서해구';
    return null;
  }
  function haversineKm(lat1, lon1, lat2, lon2) {
    var R = 6371, dLat = (lat2 - lat1) * Math.PI / 180, dLon = (lon2 - lon1) * Math.PI / 180;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  function matchGeo(lat, lon) {
    var i;
    for (i = 0; i < S.sg.length; i++) {
      var g = S.sg[i];
      if (g[4] && g[4].length && pointInPolys(g[4], lon, lat)) return { s: g[0], g: g[1], how: 'poly' };
    }
    for (i = 0; i < S.pseudo.length; i++) {
      var p = S.pseudo[i];
      if (p && p[3] && p[3].length && pointInPolys(p[3], lon, lat)) {
        var nm = applyPseudoRule(p[2], lon, lat);
        var si = S.sidos.indexOf('인천광역시');
        if (nm) return { s: si, g: nm, how: 'rule' };
      }
    }
    // 도(제주·세종) 영역
    for (i = 0; i < S.doh.length; i++) {
      var d = S.doh[i];
      for (var k = 1; k < d.length; k++) {
        if (haversineKm(lat, lon, d[k][0], d[k][1]) < 28) return { s: d[0], g: null, how: 'doh' };
      }
    }
    // 최근접 시군구 중심
    var best = null, bd = 1e9;
    for (i = 0; i < S.sg.length; i++) {
      var g2 = S.sg[i];
      var dd = haversineKm(lat, lon, g2[2], g2[3]);
      if (dd < bd) { bd = dd; best = g2; }
    }
    if (best) return { s: best[0], g: best[1], how: 'nearest' };
    return null;
  }
  function regionLabel(reg) {
    if (!reg) return '';
    var sido = S.sidos[reg.s] || '';
    return reg.g ? (sido + ' ' + reg.g) : sido;
  }
  function myRegionShort() {
    if (!S.myRegion) return '';
    return shortSido(S.sidos[S.myRegion.s]) + (S.myRegion.g ? ' ' + S.myRegion.g : '');
  }

  // ---------- 행 판정 ----------
  function rowInRegion(r, s, g) {
    // s = sidoIdx, g = sigungu name or null (null = 시도 전체)
    if (r[SCOPE] === 0) return true;
    if (r[SIDO_I] !== s) return false;
    if (r[SCOPE] === 1) return true;
    if (r[SCOPE] === 2) return g ? (S.sg[r[SG_I]] && S.sg[r[SG_I]][1] === g) : true;
    return false;
  }
  function activeScope() {
    // returns {mode:'mine'|'other'|'none', s, g}
    if (!S.showOther) {
      if (!S.myRegion) return { mode: 'none', s: -1, g: null };
      return { mode: 'mine', s: S.myRegion.s, g: S.myRegion.g || null };
    }
    var o = S.other;
    if (o.s < 0) return { mode: 'other', s: -1, g: null };
    return { mode: 'other', s: o.s, g: o.g || null };
  }
  function scopeTextFor(scope) {
    if (scope.mode === 'none') return '내 지역을 설정하면 내 지역 혜택을 보여드려요';
    if (scope.mode === 'mine') return '내 지역: ' + regionLabel(S.myRegion);
    if (scope.s < 0) return '타지역 포함: 전국 전체 비교 중';
    return '타지역 포함: ' + S.sidos[scope.s] + (scope.g ? ' ' + scope.g : ' 전체');
  }

  function passesFilters(r) {
    var f = S.filters;
    if (f.field && r[FIELD] !== f.field) return false;
    if (f.aud && !(r.amask & AUD_BITS[f.aud])) return false;
    if (f.type && !(r.tmask & TYPE_GROUP_MASK[f.type])) return false;
    if (f.q) {
      var q = f.q;
      var toks = q.split(/\s+/).filter(Boolean);
      for (var i = 0; i < toks.length; i++) { if (r.hay.indexOf(toks[i]) < 0) return false; }
    }
    return true;
  }
  var TYPE_GROUP_MASK = { cash: 1, voucher: 2, loan: 4, care: 8, reduce: 16, inkind: 32 };

  function filterRows(scope) {
    if (scope.mode === 'none') return [];
    var out = [];
    var allSido = scope.s < 0;
    for (var i = 0; i < S.rows.length; i++) {
      var r = S.rows[i];
      if (!allSido && !rowInRegion(r, scope.s, scope.g)) continue;
      if (!passesFilters(r)) continue;
      out.push(r);
    }
    return out;
  }
  function sortRows(rows, sortKey) {
    var arr = rows.slice();
    if (sortKey === 'name') arr.sort(function (a, b) { return a[NAME].localeCompare(b[NAME], 'ko'); });
    else if (sortKey === 'new') arr.sort(function (a, b) { return (b[UPDATED] || '').localeCompare(a[UPDATED] || '') || (b[VIEWS] - a[VIEWS]); });
    else arr.sort(function (a, b) { return (b[VIEWS] - a[VIEWS]) || a[NAME].localeCompare(b[NAME], 'ko'); });
    return arr;
  }
  function countMyRegion() {
    // 시도+시군구 레벨(내 지역 전용 혜택) 개수와 전국 공통 개수
    var nat = 0, mine = 0;
    if (!S.myRegion) {
      for (var i = 0; i < S.rows.length; i++) if (S.rows[i][SCOPE] === 0) nat++;
      return { nat: nat, mine: 0 };
    }
    for (var j = 0; j < S.rows.length; j++) {
      var r = S.rows[j];
      if (r[SCOPE] === 0) nat++;
      else if (rowInRegion(r, S.myRegion.s, S.myRegion.g || null)) mine++;
    }
    return { nat: nat, mine: mine };
  }

  // ---------- 렌더: 카드 ----------
  function fieldBadge(r) { return el('span', 'badge badge-field', r[FIELD] || '복지'); }
  function scopeBadge(r, isMine) {
    var txt, cls = 'badge badge-scope';
    if (r[SCOPE] === 0) { txt = '전국 공통'; }
    else if (r[SCOPE] === 1) { txt = shortSido(S.sidos[r[SIDO_I]]) + ' 전체'; }
    else { var g = S.sg[r[SG_I]]; txt = shortSido(S.sidos[r[SIDO_I]]) + ' ' + (g ? g[1] : ''); }
    if (isMine) cls += ' is-mine';
    return el('span', cls, txt);
  }
  function typeBadgeLabel(r) {
    var toks = String(r[TYPES] || '').split('||').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!toks.length) return '지원';
    var uniq = [];
    toks.forEach(function (t) {
      var base = t.replace(/\(.*\)/, '').trim() || t;
      if (uniq.indexOf(base) < 0) uniq.push(base);
    });
    return uniq.slice(0, 2).join('·') + (uniq.length > 2 ? ' 외' : '');
  }
  function makeBookmarkBtn(r) {
    var b = el('button', 'bm-btn');
    b.type = 'button';
    b.setAttribute('data-bm', r[ID]);
    var on = S.saved.has(r[ID]);
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-label', (on ? '저장 해제: ' : '저장하기: ') + r[NAME]);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.appendChild(svgIcon(on ? 'i-bookmark-fill' : 'i-bookmark'));
    b.addEventListener('click', function (ev) {
      ev.stopPropagation();
      toggleSaved(r[ID]);
    });
    return b;
  }
  function fmtDeadline(s) {
    var t = String(s || '').replace(/○/g, '· ').replace(/\s+/g, ' ').trim();
    if (t.length > 44) t = t.slice(0, 44).trim() + '…';
    return t;
  }
  function buildCard(r, isMine) {
    var card = el('article', 'bcard');
    card.setAttribute('data-id', r[ID]);
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', r[NAME] + ' 상세 보기');

    var top = el('div', 'bcard-top');
    top.appendChild(scopeBadge(r, isMine));
    top.appendChild(fieldBadge(r));
    top.appendChild(el('span', 'badge badge-type', typeBadgeLabel(r)));
    card.appendChild(top);

    card.appendChild(el('h3', 'bcard-title', r[NAME]));
    if (r[SUM]) card.appendChild(el('p', 'bcard-summary', r[SUM]));

    var meta = el('div', 'bcard-meta');
    meta.appendChild(el('span', '', r[ORG] + (r[DEPT] ? ' · ' + r[DEPT] : '')));
    meta.appendChild(el('span', 'dot'));
    var dl = el('span', 'bcard-deadline');
    dl.appendChild(svgIcon('i-clock'));
    dl.appendChild(document.createTextNode(fmtDeadline(r[DEADLINE]) || '신청기한 확인'));
    meta.appendChild(dl);
    card.appendChild(meta);

    var more = el('span', 'bcard-more');
    more.appendChild(document.createTextNode('자세히 보기'));
    more.appendChild(svgIcon('i-chev', 'ic ic-sm'));
    card.appendChild(more);

    card.appendChild(makeBookmarkBtn(r));

    card.addEventListener('click', function () { openDetail(r); });
    card.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openDetail(r); }
    });
    return card;
  }
  function emptyBox(title, msg, actions) {
    var box = el('div', 'empty');
    box.appendChild(el('strong', '', title));
    box.appendChild(document.createTextNode(msg));
    if (actions && actions.length) {
      var row = el('div', 'loc-actions');
      row.style.marginTop = '12px';
      actions.forEach(function (a) {
        var b = el('button', 'btn ' + (a.cls || 'btn-soft'), a.label);
        b.type = 'button';
        b.addEventListener('click', a.fn);
        row.appendChild(b);
      });
      box.appendChild(row);
    }
    return box;
  }

  // ---------- 렌더: 홈 ----------
  function renderLocationUI() {
    var nameEl = $('#locName'), descEl = $('#locDesc');
    var act1 = $('#locActions'), act2 = $('#locActionsSet');
    if (S.myRegion) {
      nameEl.textContent = regionLabel(S.myRegion);
      descEl.textContent = S.myRegion.src === 'gps'
        ? '내 위치(GPS)로 찾은 지역이에요. 이 지역 혜택과 전국 공통 혜택을 모아 보여드려요.'
        : '직접 선택한 지역이에요. 이 지역 혜택과 전국 공통 혜택을 모아 보여드려요.';
      act1.hidden = true; act2.hidden = false;
    } else {
      nameEl.textContent = '위치를 확인해 주세요';
      descEl.textContent = '내 위치로 찾으면 우리 동네 혜택과 전국 공통 혜택만 골라 보여드려요. 위치 권한을 허용하지 않아도 직접 선택할 수 있어요.';
      act1.hidden = false; act2.hidden = true;
    }
    // 타지역 토글
    var sw = $('#btnOtherToggle');
    sw.setAttribute('aria-checked', S.showOther ? 'true' : 'false');
    var stEl = $('#toggleState');
    var panel = $('#otherPanel');
    panel.hidden = !S.showOther;
    if (!S.showOther) {
      stEl.textContent = '꺼짐 · 내 지역 + 전국 공통만';
    } else {
      stEl.textContent = S.other.s < 0 ? '켜짐 · 전국 전체 비교 중' : ('켜짐 · ' + S.sidos[S.other.s] + (S.other.g ? ' ' + S.other.g : ' 전체') + ' 포함');
    }
    // 통계
    var c = countMyRegion();
    $('#statNat').textContent = fmtNum(c.nat);
    $('#statLocal').textContent = S.myRegion ? fmtNum(c.mine) : '–';
    var mi = getMonthData(S.month);
    $('#statMonth').textContent = String(mi.items.length);
    $('#statMonthLabel').textContent = S.month + '월 일정';
  }
  function renderHomeList() {
    var scope = activeScope();
    var list = $('#homeList');
    var more = $('#btnMoreHome');
    list.innerHTML = '';
    var titleEl = $('#feedTitle');
    if (scope.mode === 'none') {
      titleEl.textContent = '내 지역 + 전국 공통 혜택';
      $('#feedCount').textContent = '';
      more.hidden = true;
      list.appendChild(emptyBox('먼저 내 지역을 알려주세요', '위의 “내 위치로 찾기”를 누르거나 “직접 선택”으로 시·도·시군구를 골라 주세요.', [
        { label: '내 위치로 찾기', cls: 'btn-primary', fn: locate },
        { label: '지역 직접 선택', cls: 'btn-soft', fn: function () { openRegionPicker(); } }
      ]));
      return;
    }
    var rows = sortRows(filterRows(scope), S.sort.home);
    titleEl.textContent = scope.mode === 'mine'
      ? (myRegionShort() + ' + 전국 공통 혜택')
      : (scope.s < 0 ? '전국 전체 혜택' : (S.sidos[scope.s] + (scope.g ? ' ' + scope.g : ' 전체') + ' + 전국 공통'));
    $('#feedCount').textContent = '총 ' + fmtNum(rows.length) + '개';
    if (!rows.length) {
      more.hidden = true;
      list.appendChild(emptyBox('조건에 맞는 혜택이 없어요', '필터를 줄이거나 검색어를 바꿔 보세요.', [{ label: '필터 초기화', fn: resetFilters }]));
      return;
    }
    var shown = rows.slice(0, S.limit.home);
    var frag = document.createDocumentFragment();
    var mineSido = S.myRegion ? S.myRegion.s : -1;
    shown.forEach(function (r) { frag.appendChild(buildCard(r, r[SCOPE] > 0 && r[SIDO_I] === mineSido)); });
    list.appendChild(frag);
    if (rows.length > shown.length) {
      more.hidden = false;
      more.textContent = '더 보기 (' + fmtNum(rows.length - shown.length) + '개 남음)';
    } else {
      more.hidden = true;
    }
  }
  function renderBenefitsList() {
    var scope = activeScope();
    var list = $('#benefitList');
    var more = $('#btnMoreBenefits');
    list.innerHTML = '';
    $('#scopeNote').textContent = scopeTextFor(scope) + (S.showOther ? ' · 홈의 토글로 변경할 수 있어요' : '');
    if (scope.mode === 'none') {
      more.hidden = true;
      $('#resultCount').textContent = '내 지역 미설정';
      list.appendChild(emptyBox('내 지역을 먼저 알려주세요', '홈에서 위치를 찾거나 지역을 선택하면 혜택을 찾아드려요. 또는 홈의 “타지역 정보 보기”를 켜면 전국 혜택을 바로 볼 수 있어요.', [
        { label: '홈으로 가서 설정', cls: 'btn-primary', fn: function () { switchTab('home'); } },
        { label: '전국 전체 보기', cls: 'btn-soft', fn: function () { setShowOther(true); S.other = { s: -1, g: '' }; saveOther(); syncOtherSelects(); renderLocationUI(); renderBenefitsList(); renderHomeList(); } }
      ]));
      return;
    }
    var rows = sortRows(filterRows(scope), S.sort.benefits);
    var q = S.filters.q;
    $('#resultCount').innerHTML = '';
    var rc = $('#resultCount');
    rc.appendChild(document.createTextNode((q ? '“' + q + '” 검색 결과 ' : '검색 결과 ') + ' '));
    var bEl = el('b', '', fmtNum(rows.length) + '개');
    rc.appendChild(bEl);
    if (!rows.length) {
      more.hidden = true;
      list.appendChild(emptyBox('검색 결과가 없어요', '다른 검색어를 입력하거나 필터를 초기화해 보세요.', [{ label: '필터·검색 초기화', fn: resetFilters }]));
      return;
    }
    var shown = rows.slice(0, S.limit.benefits);
    var frag = document.createDocumentFragment();
    var mineSido = S.myRegion ? S.myRegion.s : -1;
    shown.forEach(function (r) { frag.appendChild(buildCard(r, !S.showOther && r[SCOPE] > 0 && r[SIDO_I] === mineSido)); });
    list.appendChild(frag);
    if (rows.length > shown.length) {
      more.hidden = false;
      more.textContent = '더 보기 (' + fmtNum(rows.length - shown.length) + '개 남음)';
    } else more.hidden = true;
  }

  // ---------- 필터 칩 ----------
  function renderChips(containerId, group, items) {
    var box = $(containerId);
    if (!box) return;
    box.innerHTML = '';
    items.forEach(function (it) {
      var b = el('button', 'chip' + (S.filters[group] === it.k ? ' is-on' : ''));
      b.type = 'button';
      b.setAttribute('data-group', group);
      b.setAttribute('data-k', it.k);
      b.setAttribute('aria-pressed', S.filters[group] === it.k ? 'true' : 'false');
      b.appendChild(document.createTextNode(it.label));
      if (it.n !== undefined) b.appendChild(el('span', 'chip-n', fmtNum(it.n)));
      b.addEventListener('click', function () {
        S.filters[group] = S.filters[group] === it.k ? '' : it.k;
        S.limit.home = 24; S.limit.benefits = 30;
        syncChips();
        renderHomeList(); renderBenefitsList();
      });
      box.appendChild(b);
    });
  }
  function fieldItems() {
    var counts = {};
    for (var i = 0; i < S.rows.length; i++) counts[S.rows[i][FIELD]] = (counts[S.rows[i][FIELD]] || 0) + 1;
    var items = [{ k: '', label: '전체' }];
    FIELD_ORDER.forEach(function (f) { if (counts[f]) items.push({ k: f, label: f }); });
    Object.keys(counts).forEach(function (f) { if (FIELD_ORDER.indexOf(f) < 0) items.push({ k: f, label: f }); });
    return items;
  }
  function typeItems() {
    var items = [{ k: '', label: '지원유형 전체' }];
    TYPE_GROUPS.forEach(function (g) { items.push({ k: g.k, label: g.label }); });
    return items;
  }
  function audItems() {
    var items = [{ k: '', label: '맞춤 대상 전체' }];
    AUDS.forEach(function (a) { items.push({ k: a.k, label: a.label }); });
    return items;
  }
  function syncChips() {
    $$('.chip').forEach(function (c) {
      var g = c.getAttribute('data-group'), k = c.getAttribute('data-k');
      var on = (S.filters[g] || '') === k;
      c.classList.toggle('is-on', on);
      c.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function resetFilters() {
    S.filters = { field: '', aud: '', type: '', q: '' };
    $('#searchInput').value = '';
    $('#btnClearSearch').hidden = true;
    S.limit.home = 24; S.limit.benefits = 30;
    syncChips(); renderHomeList(); renderBenefitsList();
  }

  // ---------- 월별 탭 ----------
  function getMonthData(m) {
    var ms = (window.GB_CONTENT && window.GB_CONTENT.months) || [];
    for (var i = 0; i < ms.length; i++) if (ms[i].m === m) return ms[i];
    return { m: m, title: '', sub: '', items: [] };
  }
  function renderPeek() {
    var md = getMonthData(S.month);
    $('#peekTitle').textContent = S.month + '월에 챙길 것';
    var box = $('#peekScroll');
    box.innerHTML = '';
    md.items.slice(0, 4).forEach(function (it) {
      var b = el('button', 'peek-card');
      b.type = 'button';
      var k = el('span', 'peek-kind', it.kind + ' · ' + it.who); b.appendChild(k);
      b.appendChild(el('span', 'peek-title', it.title));
      b.appendChild(el('span', 'peek-when', it.when));
      b.addEventListener('click', function () { S.month = md.m; switchTab('monthly'); renderMonthly(); });
      box.appendChild(b);
    });
  }
  function renderMonthPills() {
    var box = $('#monthPills');
    box.innerHTML = '';
    for (var m = 1; m <= 12; m++) {
      var b = el('button', 'mpill' + (m === S.month ? ' is-on' : '') + (m === new Date().getMonth() + 1 ? ' is-now' : ''), m + '월');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', m === S.month ? 'true' : 'false');
      b.addEventListener('click', function (mm) { return function () { S.month = mm; renderMonthly(); }; }(m));
      box.appendChild(b);
    }
    var on = box.querySelector('.mpill.is-on');
    if (on && box.scrollTo) { try { box.scrollLeft = Math.max(0, on.offsetLeft - box.clientWidth / 2 + on.clientWidth / 2); } catch (e) {} }
  }
  function makeMonthItem(it) {
    var card = el('article', 'mitem');
    var top = el('div', 'mitem-top');
    var k = el('span', 'kind', it.kind); k.setAttribute('data-k', it.kind); top.appendChild(k);
    top.appendChild(el('span', 'who', it.who));
    card.appendChild(top);
    card.appendChild(el('h3', 'mitem-title', it.title));
    card.appendChild(el('div', 'mitem-when', it.when));
    card.appendChild(el('p', 'mitem-desc', it.desc));
    var foot = el('div', 'mitem-foot');
    var links = (it.links || []).map(function (lk) { return window.GB_CONTENT.links[lk]; }).filter(Boolean);
    links.forEach(function (lnk) {
      var a = el('a', 'mlink');
      a.href = lnk.u; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.appendChild(svgIcon('i-link'));
      a.appendChild(document.createTextNode(lnk.t));
      foot.appendChild(a);
    });
    var kw = deriveKeyword(it);
    if (kw) {
      var find = el('button', 'mitem-find');
      find.type = 'button';
      find.appendChild(document.createTextNode('관련 혜택 찾기'));
      find.appendChild(svgIcon('i-chev', 'ic ic-sm'));
      find.addEventListener('click', function () {
        S.filters = { field: '', aud: '', type: '', q: kw };
        $('#searchInput').value = kw;
        $('#btnClearSearch').hidden = false;
        S.limit.benefits = 30;
        syncChips();
        switchTab('benefits');
      });
      foot.appendChild(find);
    }
    card.appendChild(foot);
    return card;
  }
  var KW_CANDIDATES = ['부모급여', '아동수당', '아동기본수당', '아이맞이지원금', '첫만남', '양육수당', '근로장려금', '자녀장려금', '연말정산', '종합소득세', '건강검진', '예방접종', '독감', '인플루엔자', '유치원', '어린이집', '취학통지', '초등', '재산세', '자동차세', '주민세', '전세', '청약', '임신', '난임', '산모', '산후', '전기료', '전기요금', '난방', '돌봄', '늘봄', '아이돌봄', '다자녀', '한부모', '임대주택', '의료비', '본인부담', '난임시술', '행복출산', '전세자금', '육아휴직', '출산'];
  function deriveKeyword(it) {
    var hay = it.title + ' ' + it.desc;
    for (var i = 0; i < KW_CANDIDATES.length; i++) if (hay.indexOf(KW_CANDIDATES[i]) >= 0) return KW_CANDIDATES[i];
    return '';
  }
  function renderMonthly() {
    renderMonthPills();
    var md = getMonthData(S.month);
    var head = $('#monthHead');
    head.innerHTML = '';
    var band = el('div', 'mh-band');
    band.appendChild(el('span', 'mh-month', S.month + '월'));
    band.appendChild(el('div', '', null));
    var bt = band.lastChild;
    bt.appendChild(el('div', 'mh-title', md.title));
    bt.appendChild(el('div', 'mh-sub', md.sub));
    head.appendChild(band);
    var box = $('#monthItems');
    box.innerHTML = '';
    md.items.forEach(function (it) { box.appendChild(makeMonthItem(it)); });
    var ab = $('#alwaysItems');
    ab.innerHTML = '';
    ((window.GB_CONTENT && window.GB_CONTENT.always) || []).forEach(function (it) { ab.appendChild(makeMonthItem(it)); });
    $('#monthNote').textContent = '※ ' + (window.GB_CONTENT ? window.GB_CONTENT.note : '') + ' (확인일 ' + (window.GB_CONTENT ? window.GB_CONTENT.verified : '') + ')';
  }

  // ---------- 저장 탭 ----------
  function scanSaved() {
    S.saved = new Set();
    try {
      for (var i = 0; i < window.localStorage.length; i++) {
        var k = window.localStorage.key(i);
        if (k && k.indexOf(BM_PREFIX) === 0 && window.localStorage.getItem(k) === '1') S.saved.add(k.slice(BM_PREFIX.length));
      }
    } catch (e) { /* ignore */ }
  }
  function isSaved(id) { return S.saved.has(id); }
  function toggleSaved(id) {
    if (S.saved.has(id)) { S.saved.delete(id); storageRemove(BM_PREFIX + id); }
    else { S.saved.add(id); storageSet(BM_PREFIX + id, '1'); }
    var on = S.saved.has(id);
    $$('.bm-btn[data-bm="' + cssEsc(id) + '"]').forEach(function (b) {
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.innerHTML = '';
      b.appendChild(svgIcon(on ? 'i-bookmark-fill' : 'i-bookmark'));
    });
    var row = findRow(id);
    toast(on ? '저장했어요 · 저장 탭에서 볼 수 있어요' : '저장을 해제했어요');
    if (row && $('#sheet').hidden === false) syncDetailBookmark(row);
    renderSavedList();
  }
  function cssEsc(s) { return String(s).replace(/["\\]/g, '\\$&'); }
  function findRow(id) {
    for (var i = 0; i < S.rows.length; i++) if (S.rows[i][ID] === id) return S.rows[i];
    return null;
  }
  function savedRows() {
    var out = [];
    for (var i = 0; i < S.rows.length; i++) if (S.saved.has(S.rows[i][ID])) out.push(S.rows[i]);
    return out;
  }
  function renderSavedList() {
    var list = $('#savedList');
    list.innerHTML = '';
    var rows = savedRows();
    $('#savedCount').textContent = rows.length ? rows.length + '개' : '';
    if (!rows.length) {
      list.appendChild(emptyBox('아직 저장한 혜택이 없어요', '혜택 카드 오른쪽의 북마크(🔖)를 누르면 여기에 모아 볼 수 있어요.', [{ label: '혜택 둘러보기', cls: 'btn-primary', fn: function () { switchTab('benefits'); } }]));
      return;
    }
    var frag = document.createDocumentFragment();
    rows.forEach(function (r) { frag.appendChild(buildCard(r, false)); });
    list.appendChild(frag);
  }
  function buildShareText() {
    var lines = [];
    lines.push('🍼 신혼·육아 정부혜택');
    if (S.myRegion) lines.push('📍 내 지역: ' + regionLabel(S.myRegion));
    var c = countMyRegion();
    lines.push('📊 내 지역 혜택 ' + fmtNum(c.mine) + '개 · 전국 공통 ' + fmtNum(c.nat) + '개 (총 ' + fmtNum(S.meta ? S.meta.total : S.rows.length) + '개 중)');
    var md = getMonthData(S.month);
    if (md.items && md.items.length) lines.push('🗓 ' + S.month + '월 챙길 것: ' + md.items.slice(0, 3).map(function (x) { return x.title.split(' — ')[0].replace(/\s*\(.*\)\s*/g, ' ').trim(); }).join(' / '));
    var sv = savedRows();
    if (sv.length) {
      lines.push('🔖 저장한 혜택 ' + sv.length + '개');
      sv.slice(0, 8).forEach(function (r, i) { lines.push('  ' + (i + 1) + '. ' + r[NAME] + ' — ' + r[ORG] + (r[DEADLINE] ? ' (' + r[DEADLINE] + ')' : '')); });
    }
    lines.push('▶ 웹에서 열기: ' + WEB_URL);
    lines.push('※ 행정안전부 보조금24 실데이터 · ' + (S.meta ? S.meta.updated : ''));
    return lines.join('\n');
  }
  function copyText(text, okMsg) {
    // 클립보드 API가 없는 화면(피클 미니앱 안드로이드/아이폰)에서는 바로 선택 가능한 시트로 보여 줍니다.
    function fallback() { showCopySheet(text); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        navigator.clipboard.writeText(text).then(function () { toast(okMsg || '복사했어요'); }, fallback);
      } catch (e) { fallback(); }
    } else fallback();
  }
  function showCopySheet(text) {
    openSheet('복사할 내용', function (body) {
      body.appendChild(el('p', 'rp-msg', '아래 내용을 길게 눌러 전체 선택한 뒤 복사하세요.'));
      var ta = el('textarea');
      ta.value = text; ta.readOnly = true;
      ta.style.width = '100%'; ta.style.minHeight = '200px'; ta.style.borderRadius = '16px'; ta.style.border = '1.5px solid var(--line)'; ta.style.padding = '12px';
      ta.style.fontFamily = 'inherit'; ta.style.fontSize = '14px'; ta.style.lineHeight = '1.6'; ta.style.color = 'var(--ink)'; ta.style.background = '#fff';
      ta.style.userSelect = 'text'; ta.style.webkitUserSelect = 'text';
      body.appendChild(ta);
      var row = el('div', 'rp-go');
      var b = el('button', 'btn btn-primary'); b.type = 'button'; b.textContent = '전체 선택';
      b.addEventListener('click', function () { ta.focus(); ta.select(); ta.setSelectionRange(0, text.length); });
      row.appendChild(b);
      var sh = el('button', 'btn btn-soft'); sh.type = 'button';
      sh.appendChild(svgIcon('i-share')); sh.appendChild(document.createTextNode('공유하기'));
      sh.addEventListener('click', function () { if (navigator.share) { navigator.share({ title: '신혼·육아 정부혜택', text: text }).catch(function () {}); } else toast('이 화면에서는 공유 창이 열리지 않아요'); });
      row.appendChild(sh);
      body.appendChild(row);
    });
  }
  function exportTxt(filename, text) {
    try {
      var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click();
      setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1500);
      toast('TXT 파일을 내보냈어요 — 공유 시트에서 저장·전송하세요');
    } catch (e) { copyText(text, 'TXT 대신 내용을 복사했어요'); }
  }
  function shareText(title, text) {
    if (navigator.share) {
      try {
        navigator.share({ title: title, text: text }).then(function () { toast('공유했어요'); }, function (err) {
          if (err && err.name === 'AbortError') return;
          copyText(text, '공유 창을 열 수 없어 내용을 복사했어요');
        });
        return;
      } catch (e) { /* fall through */ }
    }
    copyText(text, '공유 창이 없어 내용을 복사했어요');
  }

  // ---------- 상세 시트 ----------
  var sheetMode = 'detail';
  function openSheet(title, buildBody) {
    var sheet = $('#sheet'), bd = $('#sheetBackdrop');
    $('#sheetTitle').textContent = title;
    var body = $('#sheetBody');
    body.innerHTML = '';
    body.scrollTop = 0;
    buildBody(body);
    bd.hidden = false; sheet.hidden = false;
    document.body.classList.add('no-scroll');
    var cb = $('#sheetClose'); if (cb) cb.focus({ preventScroll: true });
  }
  function closeSheet() {
    $('#sheet').hidden = true; $('#sheetBackdrop').hidden = true;
    document.body.classList.remove('no-scroll');
  }
  function scopeLabelOfRow(r) {
    if (r[SCOPE] === 0) return '전국 공통 (중앙부처·공공기관)';
    if (r[SCOPE] === 1) return S.sidos[r[SIDO_I]] + ' (시·도)';
    var g = S.sg[r[SG_I]];
    return S.sidos[r[SIDO_I]] + ' ' + (g ? g[1] : '') + ' (시·군·구)';
  }
  function detailShareText(r) {
    var L = ['🍼 신혼·육아 정부혜택', '📌 ' + r[NAME], '🏛 ' + r[ORG] + (r[DEPT] ? ' · ' + r[DEPT] : '')];
    if (r[SUM]) L.push('💡 ' + r[SUM]);
    if (r[DEADLINE]) L.push('🗓 신청기한: ' + r[DEADLINE]);
    if (r[CONTENT]) L.push('🎁 지원내용: ' + r[CONTENT].slice(0, 210) + (r[CONTENT].length > 210 ? '…' : ''));
    if (r[TARGET]) L.push('👥 지원대상: ' + r[TARGET].slice(0, 140) + (r[TARGET].length > 140 ? '…' : ''));
    if (r[APPLY] && isValidHttp(r[APPLY])) L.push('🔗 신청: ' + r[APPLY]);
    L.push('🔎 상세: ' + resolveDetailUrl(r));
    L.push('▶ ' + WEB_URL);
    return L.join('\n');
  }
  function resolveDetailUrl(r) {
    var v = r[DETAIL] || '';
    if (/^https?:\/\//i.test(v)) return v;
    if (v.indexOf('s:') === 0) {
      var p = v.split(':');
      return 'https://plus.gov.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl?svcSeq=' + p[1] + '&bnefType=' + (p[2] || 'all') + '&svcId=' + encodeURIComponent(r[ID]);
    }
    return 'https://www.gov.kr';
  }
  function detailBlock(title, text) {
    if (!text) return null;
    var b = el('section', 'd-block');
    b.appendChild(el('h4', '', title));
    b.appendChild(el('p', '', text));
    return b;
  }
  function syncDetailBookmark(r) {
    var btn = $('#detailBookmark');
    if (!btn) return;
    var on = isSaved(r[ID]);
    btn.classList.toggle('btn-primary', on);
    btn.classList.toggle('btn-soft', !on);
    btn.innerHTML = '';
    btn.appendChild(svgIcon(on ? 'i-bookmark-fill' : 'i-bookmark'));
    btn.appendChild(document.createTextNode(on ? '저장됨 · 저장 해제' : '저장하기'));
  }
  function openDetail(r) {
    openSheet('혜택 상세', function (body) {
      var badges = el('div', 'd-badges');
      badges.appendChild(scopeBadge(r, false));
      badges.appendChild(fieldBadge(r));
      badges.appendChild(el('span', 'badge badge-type', typeBadgeLabel(r)));
      body.appendChild(badges);
      var h = el('h3', 'd-name', r[NAME]); body.appendChild(h);
      if (r[SUM]) body.appendChild(el('p', 'd-summary', r[SUM]));

      var quick = el('div', 'd-quick');
      function q(label, val) {
        var d = el('div', 'd-q'); d.appendChild(el('span', '', label)); d.appendChild(el('strong', '', val || '–'));
        quick.appendChild(d);
      }
      q('신청기한', r[DEADLINE] || '공식 사이트 확인');
      q('접수기관', r[RECEIPT] || r[ORG]);
      q('문의처', r[PHONE] || '–');
      q('소관기관', r[ORG] + (r[DEPT] ? ' · ' + r[DEPT] : ''));
      body.appendChild(quick);

      var b1 = detailBlock('지원대상', r[TARGET]); if (b1) body.appendChild(b1);
      var b2 = detailBlock('선정기준', r[CRIT]); if (b2) body.appendChild(b2);
      var b3 = detailBlock('지원내용', r[CONTENT]); if (b3) body.appendChild(b3);
      if (r[PURPOSE] && r[PURPOSE] !== r[SUM]) { var b4 = detailBlock('사업 목적', r[PURPOSE]); if (b4) body.appendChild(b4); }
      var b5 = detailBlock('구비서류', r[DOCS]); if (b5) body.appendChild(b5);
      var b6 = detailBlock('신청방법', r[HOW]); if (b6) body.appendChild(b6);

      var more = el('section', 'd-block');
      more.appendChild(el('h4', '', '기본 정보'));
      var dl = el('dl', 'd-kv');
      var kvs = [
        ['지원유형', r[TYPES]], ['사용자구분', r[USERTYPE]], ['지역범위', scopeLabelOfRow(r)],
        ['서비스분야', r[FIELD]], ['수정일', fmtDate(r[UPDATED])], ['조회수', fmtNum(r[VIEWS]) + '회'], ['서비스ID', r[ID]]
      ];
      kvs.forEach(function (kv) {
        if (!kv[1]) return;
        dl.appendChild(el('dt', '', kv[0]));
        dl.appendChild(el('dd', '', String(kv[1])));
      });
      more.appendChild(dl);
      body.appendChild(more);

      var actions = el('div', 'd-actions');
      if (r[APPLY] && isValidHttp(r[APPLY])) {
        var a1 = el('a', 'btn btn-primary');
        a1.href = r[APPLY]; a1.target = '_blank'; a1.rel = 'noopener noreferrer';
        a1.appendChild(svgIcon('i-link'));
        a1.appendChild(document.createTextNode('공식 신청 사이트 바로가기'));
        actions.appendChild(a1);
      }
      var a2 = el('a', 'btn btn-soft');
      a2.href = resolveDetailUrl(r); a2.target = '_blank'; a2.rel = 'noopener noreferrer';
      a2.appendChild(svgIcon('i-link'));
      a2.appendChild(document.createTextNode('복지로 상세 페이지 보기'));
      actions.appendChild(a2);

      var row2 = el('div', 'loc-actions');
      var bm = el('button', 'btn btn-soft'); bm.type = 'button'; bm.id = 'detailBookmark';
      bm.addEventListener('click', function () { toggleSaved(r[ID]); });
      row2.appendChild(bm);
      var sh = el('button', 'btn btn-soft'); sh.type = 'button';
      sh.appendChild(svgIcon('i-share'));
      sh.appendChild(document.createTextNode('공유'));
      sh.addEventListener('click', function () { shareText(r[NAME], detailShareText(r)); });
      row2.appendChild(sh);
      actions.appendChild(row2);
      var tx = el('button', 'btn btn-ghost'); tx.type = 'button';
      tx.appendChild(svgIcon('i-download'));
      tx.appendChild(document.createTextNode('이 혜택 TXT로 저장'));
      tx.addEventListener('click', function () { exportTxt('혜택_' + safeFile(r[NAME]) + '.txt', detailShareText(r)); });
      actions.appendChild(tx);
      body.appendChild(actions);

      body.appendChild(el('p', 'd-note', '신청 전 공식 사이트에서 최신 기준·일정을 꼭 확인하세요. 데이터 기준일 ' + (S.meta ? S.meta.updated : '') + ' · 출처: 행정안전부 보조금24'));
      syncDetailBookmark(r);
    });
  }
  function safeFile(s) { return String(s || '').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40); }
  function fmtDate(yyyymmdd) {
    var s = String(yyyymmdd || '');
    if (s.length !== 8) return s;
    return s.slice(0, 4) + '.' + s.slice(4, 6) + '.' + s.slice(6, 8);
  }

  // ---------- 지역 선택 시트 ----------
  function fillSidoSelect(sel, includeAll) {
    sel.innerHTML = '';
    if (includeAll) { var o0 = el('option', '', '전국 전체'); o0.value = '-1'; sel.appendChild(o0); }
    for (var i = 0; i < S.sidos.length; i++) {
      var o = el('option', '', S.sidos[i]); o.value = String(i); sel.appendChild(o);
    }
  }
  function fillSguSelect(sel, sidoIdx, includeAllLabel) {
    sel.innerHTML = '';
    var oAll = el('option', '', includeAllLabel || '시·군·구 전체'); oAll.value = '';
    sel.appendChild(oAll);
    if (sidoIdx < 0) { sel.disabled = true; return; }
    sel.disabled = false;
    for (var i = 0; i < S.sg.length; i++) {
      if (S.sg[i][0] !== sidoIdx) continue;
      var o = el('option', '', S.sg[i][1]); o.value = S.sg[i][1];
      sel.appendChild(o);
    }
    if (sidoIdx === S.sidos.indexOf('제주특별자치도') || sidoIdx === S.sidos.indexOf('세종특별자치시')) {
      var oh = el('option', '', '시·군·구 없음(시·도 전체)'); oh.value = ''; sel.appendChild(oh);
    }
  }
  function openRegionPicker(msg) {
    openSheet('내 지역 선택', function (body) {
      if (msg) body.appendChild(el('p', 'rp-msg', msg));
      if (S.myRegion) body.appendChild(el('div', 'rp-current', '현재 설정된 내 지역: ' + regionLabel(S.myRegion)));
      else body.appendChild(el('p', 'rp-msg', '시·도와 시·군·구를 고르면 그 지역 혜택과 전국 공통 혜택을 보여드려요.'));
      var grid = el('div', 'rp-grid');
      var f1 = el('label', 'field'); f1.appendChild(el('span', 'field-label', '시·도'));
      var selS = el('select', 'select'); selS.id = 'rpSido'; fillSidoSelect(selS, false);
      f1.appendChild(selS); grid.appendChild(f1);
      var f2 = el('label', 'field'); f2.appendChild(el('span', 'field-label', '시·군·구'));
      var selG = el('select', 'select'); selG.id = 'rpSigungu';
      f2.appendChild(selG); grid.appendChild(f2);
      body.appendChild(grid);
      var curS = S.myRegion ? S.myRegion.s : S.sidos.indexOf('서울특별시');
      selS.value = String(curS);
      fillSguSelect(selG, curS, '시·군·구 전체');
      selG.value = S.myRegion && S.myRegion.g ? S.myRegion.g : '';
      selS.addEventListener('change', function () { fillSguSelect(selG, parseInt(selS.value, 10), '시·군·구 전체'); selG.value = ''; });
      var go = el('div', 'rp-go');
      var ok = el('button', 'btn btn-primary', '이 지역으로 설정'); ok.type = 'button';
      ok.addEventListener('click', function () {
        var si = parseInt(selS.value, 10);
        var gi = selG.value || null;
        setMyRegion({ s: si, g: gi, src: 'manual', at: Date.now() });
        closeSheet();
        toast('내 지역을 ' + regionLabel(S.myRegion) + '(으)로 설정했어요');
      });
      var loc = el('button', 'btn btn-soft'); loc.type = 'button';
      loc.appendChild(svgIcon('i-target'));
      loc.appendChild(document.createTextNode('내 위치로 찾기'));
      loc.addEventListener('click', function () { closeSheet(); locate(); });
      go.appendChild(ok); go.appendChild(loc);
      body.appendChild(go);
      body.appendChild(el('p', 'd-note', '위치는 기기 안에서만 지역을 찾는 데 쓰고 어디에도 저장·전송하지 않아요. “시·군·구 전체”를 고르면 시·도 혜택까지 함께 모아요.'));
    });
  }
  function setMyRegion(reg) {
    S.myRegion = reg;
    storageSet(KEY_MYREGION, JSON.stringify(reg));
    S.limit.home = 24; S.limit.benefits = 30;
    renderLocationUI(); renderHomeList(); renderBenefitsList();
  }

  // ---------- 타지역 토글 ----------
  function setShowOther(on) {
    S.showOther = !!on;
    storageSet(KEY_SHOWOTHER, on ? '1' : '0');
    if (on && S.other.s !== -1) { /* keep */ }
  }
  function saveOther() { storageSet(KEY_OTHER, JSON.stringify(S.other)); }
  function syncOtherSelects() {
    var selS = $('#selSido'), selG = $('#selSigungu');
    fillSidoSelect(selS, true);
    selS.value = String(S.other.s);
    fillSguSelect(selG, S.other.s, '시·군·구 전체');
    selG.value = S.other.g || '';
    var hint = $('#otherHint');
    hint.textContent = S.other.s < 0
      ? '전국 16개 시·도 전체 혜택을 조회수 순으로 비교해 볼 수 있어요.'
      : (S.sidos[S.other.s] + (S.other.g ? ' ' + S.other.g : ' 전체') + ' 혜택과 전국 공통 혜택을 함께 보여드려요.');
  }
  function toggleOther() {
    setShowOther(!S.showOther);
    if (S.showOther) { syncOtherSelects(); }
    renderLocationUI(); renderHomeList(); renderBenefitsList();
  }

  // ---------- 위치 ----------
  var locating = false;
  function locate() {
    if (locating) return;
    if (!navigator.geolocation) {
      toast('이 기기에서는 위치 기능을 쓸 수 없어요. 지역을 직접 선택해 주세요.');
      openRegionPicker('위치 기능을 지원하지 않아요. 아래에서 지역을 직접 선택해 주세요.');
      return;
    }
    locating = true;
    var b1 = $('#btnLocate'), b2 = $('#btnLocateAgain');
    var oldTxt = b1 ? b1.innerHTML : '';
    if (b1) { b1.disabled = true; b1.textContent = '위치 찾는 중…'; }
    if (b2) { b2.disabled = true; }
    navigator.geolocation.getCurrentPosition(function (pos) {
      locating = false;
      if (b1) { b1.disabled = false; b1.innerHTML = oldTxt; }
      if (b2) b2.disabled = false;
      var m = matchGeo(pos.coords.latitude, pos.coords.longitude);
      if (!m) { toast('위치를 지역으로 바꾸지 못했어요. 직접 선택해 주세요.'); openRegionPicker(); return; }
      setMyRegion({ s: m.s, g: m.g, src: 'gps', at: Date.now() });
      toast('📍 ' + regionLabel(S.myRegion) + ' — 내 지역으로 설정했어요');
    }, function (err) {
      locating = false;
      if (b1) { b1.disabled = false; b1.innerHTML = oldTxt; }
      if (b2) b2.disabled = false;
      var why = (err && err.code === 1) ? '위치 권한이 허용되지 않았어요.' : '위치를 가져오지 못했어요.';
      openRegionPicker(why + ' 아래에서 지역을 직접 선택해 주세요. (위치 권한을 허용하면 GPS로 자동으로 찾아드려요.)');
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
  }

  // ---------- 탭 ----------
  function switchTab(tab) {
    S.tab = tab;
    $$('.view').forEach(function (v) { v.hidden = v.id !== 'view-' + tab; });
    $$('.tab').forEach(function (b) {
      var on = b.getAttribute('data-tab') === tab;
      b.classList.toggle('is-on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    $('#top').style.display = (tab === 'home') ? '' : 'none';
    if (tab === 'monthly') renderMonthly();
    else if (tab === 'saved') renderSavedList();
    else if (tab === 'benefits') renderBenefitsList();
    else if (tab === 'home') { renderLocationUI(); renderHomeList(); }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  // ---------- 이벤트 바인딩 ----------
  function bind() {
    $$('.tab').forEach(function (b) { b.addEventListener('click', function () { switchTab(b.getAttribute('data-tab')); }); });
    $('#btnLocate').addEventListener('click', locate);
    $('#btnLocateAgain').addEventListener('click', locate);
    $('#btnPickRegion').addEventListener('click', function () { openRegionPicker(); });
    $('#btnPickRegion2').addEventListener('click', function () { openRegionPicker(); });
    $('#btnOtherToggle').addEventListener('click', toggleOther);
    $('#selSido').addEventListener('change', function () {
      S.other.s = parseInt(this.value, 10);
      S.other.g = '';
      saveOther(); syncOtherSelects(); renderLocationUI(); renderHomeList(); renderBenefitsList();
    });
    $('#selSigungu').addEventListener('change', function () {
      S.other.g = this.value || '';
      saveOther(); syncOtherSelects(); renderLocationUI(); renderHomeList(); renderBenefitsList();
    });
    $('#btnGoMonthly').addEventListener('click', function () { switchTab('monthly'); renderMonthly(); });
    $('#btnMoreHome').addEventListener('click', function () { S.limit.home += 24; renderHomeList(); });
    $('#btnMoreBenefits').addEventListener('click', function () { S.limit.benefits += 30; renderBenefitsList(); });
    $('#selSortHome').addEventListener('change', function () { S.sort.home = this.value; renderHomeList(); });
    $('#selSort').addEventListener('change', function () { S.sort.benefits = this.value; renderBenefitsList(); });
    var si = $('#searchInput'), deb = null;
    si.addEventListener('input', function () {
      var v = this.value.trim();
      $('#btnClearSearch').hidden = !v;
      if (deb) clearTimeout(deb);
      deb = setTimeout(function () {
        S.filters.q = v.toLowerCase();
        S.limit.benefits = 30;
        renderBenefitsList();
      }, 160);
    });
    si.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        if (deb) clearTimeout(deb);
        S.filters.q = this.value.trim().toLowerCase();
        S.limit.benefits = 30;
        this.blur();
        renderBenefitsList();
      }
    });
    $('#btnClearSearch').addEventListener('click', function () {
      si.value = ''; this.hidden = true;
      S.filters.q = ''; S.limit.benefits = 30; renderBenefitsList(); si.focus();
    });
    $('#sheetClose').addEventListener('click', closeSheet);
    $('#sheetBackdrop').addEventListener('click', closeSheet);
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
    $('#btnShareTop').addEventListener('click', function () { shareText('신혼·육아 정부혜택', buildShareText()); });
    $('#btnShare').addEventListener('click', function () { shareText('신혼·육아 정부혜택', buildShareText()); });
    $('#btnExportTxt').addEventListener('click', function () { exportTxt('신혼육아_정부혜택_' + (S.myRegion ? safeFile(myRegionShort()) : '전국') + '.txt', buildShareText()); });
    $('#btnCopySummary').addEventListener('click', function () { copyText(buildShareText(), '요약을 복사했어요'); });
  }

  // ---------- 초기화 ----------
  function restoreState() {
    var mr = safeJson(storageGet(KEY_MYREGION));
    if (mr && typeof mr.s === 'number' && mr.s >= 0 && mr.s < S.sidos.length) S.myRegion = mr;
    S.showOther = storageGet(KEY_SHOWOTHER) === '1';
    var ot = safeJson(storageGet(KEY_OTHER));
    if (ot && typeof ot.s === 'number') S.other = { s: ot.s, g: ot.g || '' };
    scanSaved();
  }
  function tryAutoLocate() {
    if (S.myRegion || !navigator.permissions || !navigator.permissions.query) return;
    navigator.permissions.query({ name: 'geolocation' }).then(function (st) {
      if (st.state === 'granted') locate();
    }).catch(function () {});
  }
  function init() {
    bind();
    decodeData().then(function (data) {
      prepareRows(data);
      S.ready = true;
      restoreState();
      // 칩 그리기
      renderChips('#fieldChips', 'field', fieldItems());
      renderChips('#fieldChips2', 'field', fieldItems());
      renderChips('#audChips', 'aud', audItems());
      renderChips('#audChips2', 'aud', audItems());
      renderChips('#typeChips', 'type', typeItems());
      renderChips('#typeChips2', 'type', typeItems());
      // 타지역 셀렉트
      syncOtherSelects();
      // 메타
      $('#brandSub').textContent = '전국 정부·지자체 혜택 ' + fmtNum(S.meta.total) + '개 · 내 위치 기준';
      var dm = $('#dataMeta');
      if (dm) dm.textContent = '출처: ' + S.meta.source + ' · 오픈API ' + S.meta.api + ' · 전국 ' + fmtNum(S.meta.total) + '건 (시·도 ' + fmtNum(S.rows.filter(function (r) { return r[SCOPE] === 1; }).length) + '건, 시·군·구 ' + fmtNum(S.rows.filter(function (r) { return r[SCOPE] === 2; }).length) + '건, 전국 공통 ' + fmtNum(S.rows.filter(function (r) { return r[SCOPE] === 0; }).length) + '건) · 수집일 ' + S.meta.updated;
      renderMonthPills();
      renderPeek();
      renderLocationUI();
      renderHomeList();
      renderBenefitsList();
      renderSavedList();
      $('#loading').classList.add('is-hidden');
      // 자동 위치(이미 권한이 허용된 경우에만)
      tryAutoLocate();
    }).catch(function (err) {
      var sub = $('#loadingSub');
      if (sub) sub.textContent = '데이터를 불러오지 못했어요: ' + (err && err.message ? err.message : err);
      var lt = document.querySelector('.loading-title');
      if (lt) lt.textContent = '잠시 문제가 생겼어요';
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // 테스트용 노출(읽기 전용 API)
  window.__GB = {
    state: S,
    matchGeo: matchGeo,
    filterRows: filterRows,
    activeScope: activeScope,
    countMyRegion: countMyRegion,
    getMonthData: getMonthData,
    deriveKeyword: deriveKeyword,
    buildShareText: buildShareText,
    openDetail: openDetail,
    openRegionPicker: openRegionPicker,
    resolveDetailUrl: resolveDetailUrl,
    WEB_URL: WEB_URL
  };
})();
