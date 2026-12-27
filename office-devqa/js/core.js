/* 오피스 툴킷 공통 코어 — 저장소·날짜/금액 파서·복사/공유·음성·카드 생성
 * 외부 요청 0 · 로그인 0 · 광고/결제 0. 모든 데이터는 이 기기(localStorage)에만 저장됩니다. */
(function (global) {
  'use strict';

  var NS = 'oi.office.v1.';
  var OT = global.OT = global.OT || {};
  OT.modules = OT.modules || {};

  /* ───────────────────────── 저장소 ───────────────────────── */
  var store = {
    get: function (key, fallback) {
      try {
        var raw = global.localStorage.getItem(NS + key);
        if (raw === null || raw === undefined) return fallback;
        return JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set: function (key, val) {
      try { global.localStorage.setItem(NS + key, JSON.stringify(val)); return true; }
      catch (e) { return false; }
    },
    remove: function (key) {
      try { global.localStorage.removeItem(NS + key); } catch (e) {}
    }
  };

  /* ───────────────────────── 기본 유틸 ───────────────────────── */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function toISO(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayISO() { return toISO(new Date()); }
  function parseISO(iso) {
    if (!iso) return null;
    var m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    return new Date(+m[1], +m[2] - 1, +m[3], 12, 0, 0);
  }
  function isValidYMD(y, m, d) {
    var dt = new Date(y, m - 1, d, 12);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
  }
  function addDaysISO(iso, n) {
    var d = parseISO(iso) || new Date();
    d.setDate(d.getDate() + n);
    return toISO(d);
  }
  var WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  function fmtDate(iso, withYear) {
    var d = parseISO(iso);
    if (!d) return '';
    var base = (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WEEKDAYS[d.getDay()] + ')';
    return withYear === false ? base : d.getFullYear() + '. ' + base;
  }
  function fmtDateShort(iso) {
    var d = parseISO(iso);
    if (!d) return '';
    return (d.getMonth() + 1) + '/' + d.getDate();
  }
  function monthKey(iso) { return (iso || todayISO()).slice(0, 7); }
  function monthLabel(ym) {
    var p = String(ym).split('-');
    return p[0] + '년 ' + Number(p[1]) + '월';
  }
  function shiftMonth(ym, delta) {
    var p = String(ym).split('-');
    var d = new Date(+p[0], +p[1] - 1 + delta, 1, 12);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
  }
  function daysBetween(fromISO, toISO2) {
    var a = parseISO(fromISO), b = parseISO(toISO2);
    if (!a || !b) return 0;
    return Math.round((b - a) / 86400000);
  }
  function fmtWon(n) {
    var num = Number(n) || 0;
    return num.toLocaleString('ko-KR') + '원';
  }
  function fmtNum(n) {
    return (Number(n) || 0).toLocaleString('ko-KR');
  }
  function ddayInfo(dueISO, baseISO) {
    var base = baseISO || todayISO();
    if (!dueISO) return { diff: null, label: '기한 없음', cls: 'neutral' };
    var diff = daysBetween(base, dueISO);
    if (diff < 0) return { diff: diff, label: '지연 D+' + Math.abs(diff), cls: 'danger' };
    if (diff === 0) return { diff: diff, label: '오늘 마감', cls: 'warn' };
    return { diff: diff, label: 'D-' + diff, cls: diff <= 3 ? 'warn' : 'neutral' };
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function debounce(fn, ms) {
    var t; return function () { var a = arguments, self = this; clearTimeout(t); t = setTimeout(function () { fn.apply(self, a); }, ms || 200); };
  }

  /* ───────────────────────── 날짜 문장 파서 ───────────────────────── */
  function parseDateText(text, baseISO, prefer) {
    if (!text) return null;
    var base = parseISO(baseISO || todayISO()) || new Date();
    var t = String(text).replace(/\s+/g, ' ');
    var d = null, m;

    if ((m = t.match(/(\d{4})\s*[년\-.\/]\s*(\d{1,2})\s*[월\-.\/]\s*(\d{1,2})\s*일?/))) {
      var y = +m[1], mo = +m[2], da = +m[3];
      if (isValidYMD(y, mo, da)) d = new Date(y, mo - 1, da, 12);
    }
    if (!d) {
      m = t.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/) || t.match(/(?:^|\s)(\d{1,2})\s*\/\s*(\d{1,2})(?:\s|$)/);
      if (m) {
        var mm = +m[1], dd = +m[2];
        var yy = base.getFullYear();
        if (isValidYMD(yy, mm, dd)) {
          d = new Date(yy, mm - 1, dd, 12);
          if (prefer === 'future' && daysBetween(toISO(base), toISO(d)) < -1) d = new Date(yy + 1, mm - 1, dd, 12);
          if (prefer === 'past' && daysBetween(toISO(base), toISO(d)) > 60) d = new Date(yy - 1, mm - 1, dd, 12);
        }
      }
    }
    if (!d) {
      if (/모레/.test(t)) d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 2, 12);
      else if (/내일/.test(t)) d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 1, 12);
      else if (/그제|그저께/.test(t)) d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - 2, 12);
      else if (/어제/.test(t)) d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - 1, 12);
      else if (/오늘|금일/.test(t)) d = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 12);
    }
    if (!d && (m = t.match(/(이번\s*주|다음\s*주|담주|이번주|다음주)?\s*(월|화|수|목|금|토|일)요일/))) {
      var want = ['일', '월', '화', '수', '목', '금', '토'].indexOf(m[2]);
      var prefix = (m[1] || '').replace(/\s/g, '');
      var diff = (want - base.getDay() + 7) % 7;
      if (prefix === '다음주' || prefix === '담주') diff += 7;
      else if (!prefix && diff < 1 && prefer === 'future') diff += 7;
      d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + diff, 12);
    }
    if (!d && (m = t.match(/(\d+)\s*일\s*(뒤|후|이내|까지)/))) {
      d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + (+m[1]), 12);
    }
    if (!d && (m = t.match(/(\d+)\s*일\s*전/))) {
      d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - (+m[1]), 12);
    }
    if (!d && /(월말|이번\s*달\s*말|이달\s*말)/.test(t)) {
      d = new Date(base.getFullYear(), base.getMonth() + 1, 0, 12);
    }
    if (!d && /(다음\s*달|담달|내달)\s*초/.test(t)) {
      d = new Date(base.getFullYear(), base.getMonth() + 1, 3, 12);
    }
    if (!d && /(이번\s*주\s*말|주말)/.test(t) && prefer === 'future') {
      var toSat = (6 - base.getDay() + 7) % 7 || 7;
      d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + toSat, 12);
    }
    return d ? toISO(d) : null;
  }

  /* ───────────────────────── 금액 문장 파서 ───────────────────────── */
  var KO_DIGIT = { '영': 0, '공': 0, '일': 1, '이': 2, '삼': 3, '사': 4, '오': 5, '육': 6, '칠': 7, '팔': 8, '구': 9 };
  var KO_SMALL = { '십': 10, '백': 100, '천': 1000 };
  function evalAmountPhrase(phrase) {
    var s = String(phrase || '').replace(/,/g, '').replace(/\s+/g, '').replace(/원$/, '').replace(/₩/g, '');
    if (!s) return null;
    var total = 0, section = 0, num = 0, sawUnit = false, sawAny = false, dec = 0;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === '.') {
        dec = 1; sawAny = true;
      } else if (ch >= '0' && ch <= '9') {
        var dg = ch.charCodeAt(0) - 48;
        if (dec > 0) { num = num + dg / Math.pow(10, dec); dec++; }
        else { num = num * 10 + dg; }
        sawAny = true;
      } else if (KO_DIGIT[ch] !== undefined) {
        if (dec > 0) { num = num + KO_DIGIT[ch] / Math.pow(10, dec); dec++; }
        else { num = num * 10 + KO_DIGIT[ch]; }
        sawAny = true;
      } else if (KO_SMALL[ch]) {
        section += (num || 1) * KO_SMALL[ch]; num = 0; sawUnit = true; sawAny = true; dec = 0;
      } else if (ch === '만') {
        section = (section + num) * 10000; total += section; section = 0; num = 0; sawUnit = true; sawAny = true; dec = 0;
      } else if (ch === '억') {
        section = (section + num) * 100000000; total += section; section = 0; num = 0; sawUnit = true; sawAny = true; dec = 0;
      } else {
        dec = 0;
      }
    }
    if (!sawAny) return null;
    var val = sawUnit ? total + section + num : num;
    return val > 0 ? Math.round(val) : null;
  }
  function parseAmount(text) {
    if (!text) return null;
    var t = ' ' + String(text) + ' ';
    // 날짜·시간·수량 표현을 먼저 제거해 금액 오탐을 막습니다.
    t = t.replace(/\d{4}\s*년/g, ' ')
      .replace(/\d{1,2}\s*월\s*\d{1,2}\s*일/g, ' ')
      .replace(/\d{1,2}\s*월/g, ' ')
      .replace(/\d{1,2}\s*\/\s*\d{1,2}/g, ' ')
      .replace(/(\d+)\s*일\s*(뒤|후|이내|까지|전)/g, ' ')
      .replace(/\d{1,2}\s*시(\s*\d{1,2}\s*분)?/g, ' ')
      .replace(/\d{4}\s*[-.]\s*\d{1,2}\s*[-.]\s*\d{1,2}/g, ' ');
    var m, best = null;
    var reWon = /(?:₩\s*)?([0-9][0-9,\.]*(?:\s*(?:억|만|천|백))?(?:\s*[0-9]+(?:\s*(?:만|천|백))?)*|[영공일이삼사오육칠팔구십백천만억]+)\s*원/g;
    while ((m = reWon.exec(t))) {
      var v = evalAmountPhrase(m[1]);
      if (v && v >= 10) { best = v; break; }
    }
    if (best) return best;
    var reKo = /([영공일이삼사오육칠팔구십백천만억]+)\s*원/g;
    while ((m = reKo.exec(t))) {
      var vk = evalAmountPhrase(m[1]);
      if (vk && vk >= 10) return vk;
    }
    // '원'이 빠진 경우: 만/천 단위 표현 또는 3자리 이상 숫자
    var reUnit = /([0-9][0-9,\.]*\s*(?:억|만|천|백)(?:\s*[0-9]+\s*(?:만|천|백)?)?)/g;
    while ((m = reUnit.exec(t))) {
      var vu = evalAmountPhrase(m[1]);
      if (vu && vu >= 100) return vu;
    }
    var reNum = /([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{3,})/g;
    while ((m = reNum.exec(t))) {
      var vn = evalAmountPhrase(m[1]);
      if (vn && vn >= 100) return vn;
    }
    return null;
  }

  /* ───────────────────────── UI: 토스트 ───────────────────────── */
  function toast(msg, ms) {
    var wrap = document.getElementById('ot-toast');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'ot-toast';
      wrap.className = 'ot-toast';
      wrap.setAttribute('role', 'status');
      wrap.setAttribute('aria-live', 'polite');
      document.body.appendChild(wrap);
    }
    wrap.textContent = msg;
    wrap.classList.add('show');
    clearTimeout(wrap._t);
    wrap._t = setTimeout(function () { wrap.classList.remove('show'); }, ms || 2200);
  }

  /* ───────────────────────── UI: 바텀 시트 ───────────────────────── */
  function closeSheet() {
    var cur = document.querySelector('.ot-sheet-wrap');
    if (cur) {
      cur.classList.remove('show');
      var el = cur;
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 180);
    }
    document.documentElement.classList.remove('sheet-open');
  }
  function openSheet(opts) {
    closeSheet();
    var wrap = document.createElement('div');
    wrap.className = 'ot-sheet-wrap';
    wrap.innerHTML =
      '<div class="ot-sheet-backdrop" data-sheet-close="1"></div>' +
      '<section class="ot-sheet" role="dialog" aria-modal="true" aria-label="' + esc(opts.title || '시트') + '">' +
      '<div class="ot-sheet-grip" aria-hidden="true"></div>' +
      '<header class="ot-sheet-head"><h2>' + esc(opts.title || '') + '</h2>' +
      '<button type="button" class="icon-btn" data-sheet-close="1" aria-label="닫기">✕</button></header>' +
      '<div class="ot-sheet-body">' + (opts.body || '') + '</div>' +
      '</section>';
    document.body.appendChild(wrap);
    document.documentElement.classList.add('sheet-open');
    requestAnimationFrame(function () { wrap.classList.add('show'); });
    wrap.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-sheet-close]') : null;
      if (t) closeSheet();
    });
    document.addEventListener('keydown', escClose);
    function escClose(e) { if (e.key === 'Escape') { document.removeEventListener('keydown', escClose); closeSheet(); } }
    var sheet = wrap.querySelector('.ot-sheet');
    if (opts.onMount) opts.onMount(sheet);
    return sheet;
  }
  function confirmSheet(title, message, okLabel, onOk) {
    openSheet({
      title: title,
      body: '<p class="sheet-note">' + esc(message) + '</p>' +
        '<div class="sheet-actions"><button type="button" class="btn btn-ghost" data-sheet-close="1">취소</button>' +
        '<button type="button" class="btn btn-danger" id="otConfirmOk">' + esc(okLabel || '확인') + '</button></div>',
      onMount: function (sheet) {
        sheet.querySelector('#otConfirmOk').addEventListener('click', function () { closeSheet(); onOk && onOk(); });
      }
    });
  }

  /* ───────────────────────── 복사·공유·다운로드 ───────────────────────── */
  function openCopyFallback(text) {
    openSheet({
      title: '길게 눌러 복사하세요',
      body: '<p class="sheet-note">이 브라우저에서는 자동 복사가 막혀 있어요. 아래 내용을 길게 눌러 전체 선택한 뒤 복사해 주세요.</p>' +
        '<textarea class="copy-fallback" id="otCopyFallback" rows="8" readonly>' + esc(text) + '</textarea>' +
        '<div class="sheet-actions"><button type="button" class="btn btn-primary" id="otCopySelectAll">전체 선택</button></div>',
      onMount: function (sheet) {
        var ta = sheet.querySelector('#otCopyFallback');
        var btn = sheet.querySelector('#otCopySelectAll');
        setTimeout(function () { try { ta.focus(); ta.select(); } catch (e) {} }, 80);
        btn.addEventListener('click', function () {
          try { ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length); document.execCommand('copy'); toast('복사했어요 ✓'); }
          catch (e) { toast('길게 눌러 직접 복사해 주세요'); }
        });
      }
    });
  }
  function copyText(text) {
    if (text === null || text === undefined || String(text).trim() === '') {
      toast('복사할 내용이 없어요');
      return Promise.resolve('empty');
    }
    text = String(text);
    if (navigator.clipboard && global.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () {
        toast('복사했어요 ✓');
        return 'copied';
      }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
      document.body.appendChild(ta);
      ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok) { toast('복사했어요 ✓'); return 'copied'; }
    } catch (e) {}
    openCopyFallback(text);
    return 'manual';
  }
  function shareText(opts) {
    var payload = typeof opts === 'string' ? { text: opts } : (opts || {});
    if (navigator.share) {
      try {
        return navigator.share({ title: payload.title || '오피스 툴킷', text: payload.text || '' })
          .then(function () { toast('공유했어요 ✓'); return 'shared'; })
          .catch(function (err) {
            if (err && err.name === 'AbortError') return 'cancelled';
            return copyText(payload.text || '');
          });
      } catch (e) { return Promise.resolve(copyText(payload.text || '')); }
    }
    return Promise.resolve(copyText(payload.text || ''));
  }
  function download(filename, content, mime) {
    try {
      var blob = (content instanceof Blob) ? content : new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = filename;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); URL.revokeObjectURL(url); }, 1200);
      return true;
    } catch (e) { toast('저장에 실패했어요'); return false; }
  }

  /* ───────────────────────── 음성 인식 (Web Speech API) ───────────────────────── */
  var speech = {
    supported: function () { return !!(global.SpeechRecognition || global.webkitSpeechRecognition); },
    start: function (opts) {
      opts = opts || {};
      var SR = global.SpeechRecognition || global.webkitSpeechRecognition;
      if (!SR) { opts.onError && opts.onError('unsupported'); return null; }
      var rec;
      try { rec = new SR(); } catch (e) { opts.onError && opts.onError('unsupported'); return null; }
      rec.lang = opts.lang || 'ko-KR';
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      var finalText = '';
      var ended = false;
      rec.onstart = function () { opts.onStart && opts.onStart(); };
      rec.onresult = function (ev) {
        var interim = '';
        for (var i = ev.resultIndex; i < ev.results.length; i++) {
          var r = ev.results[i];
          if (r.isFinal) finalText += r[0].transcript;
          else interim += r[0].transcript;
        }
        opts.onResult && opts.onResult((finalText + interim).trim(), { final: !!finalText && !interim });
      };
      rec.onerror = function (ev) {
        ended = true;
        opts.onError && opts.onError((ev && ev.error) || 'error');
      };
      rec.onend = function () {
        if (!ended) { ended = true; opts.onEnd && opts.onEnd(finalText.trim()); }
      };
      try { rec.start(); } catch (e) { opts.onError && opts.onError('start-failed'); return null; }
      return {
        stop: function () { try { rec.stop(); } catch (e) {} },
        abort: function () { try { rec.abort(); } catch (e) {} }
      };
    }
  };
  /* 음성 인식이 안 되는 기기·브라우저에서 쓰는 문장 입력 폴백 시트 */
  function openVoiceFallback(opts) {
    opts = opts || {};
    openSheet({
      title: opts.title || '문장으로 입력하기',
      body: '<p class="sheet-note">' + esc(opts.note || '이 브라우저에서는 음성 인식을 쓸 수 없어요. 말하듯 문장을 입력하면 똑같이 정리해 드려요.') + '</p>' +
        '<textarea class="textarea" id="otVoiceFallbackText" rows="4" placeholder="' + esc(opts.placeholder || '') + '">' + esc(opts.value || '') + '</textarea>' +
        '<div class="sheet-actions"><button type="button" class="btn btn-ghost" data-sheet-close="1">닫기</button>' +
        '<button type="button" class="btn btn-primary" id="otVoiceFallbackGo">' + esc(opts.confirmLabel || '정리하기') + '</button></div>',
      onMount: function (sheet) {
        var ta = sheet.querySelector('#otVoiceFallbackText');
        setTimeout(function () { try { ta.focus(); } catch (e) {} }, 80);
        sheet.querySelector('#otVoiceFallbackGo').addEventListener('click', function () {
          var val = ta.value.trim();
          if (!val) { toast('문장을 입력해 주세요'); return; }
          closeSheet();
          opts.onSubmit && opts.onSubmit(val);
        });
      }
    });
  }

  /* ───────────────────────── 카드 이미지(PNG) 생성 ───────────────────────── */
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function wrapCanvasText(ctx, text, maxWidth, maxLines) {
    var paragraphs = String(text || '').split(/\n/);
    var lines = [];
    for (var p = 0; p < paragraphs.length; p++) {
      var chars = Array.from(paragraphs[p]);
      var line = '';
      for (var i = 0; i < chars.length; i++) {
        var test = line + chars[i];
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = chars[i];
          if (lines.length >= maxLines) break;
        } else {
          line = test;
        }
      }
      if (lines.length >= maxLines) break;
      lines.push(line);
    }
    if (lines.length > maxLines) lines = lines.slice(0, maxLines);
    if (lines.length === maxLines) {
      var last = lines[maxLines - 1];
      var all = lines.join('');
      var total = Array.from(String(text || '').replace(/\n/g, '')).length;
      if (Array.from(all).length < total) {
        while (ctx.measureText(last + '…').width > maxWidth && last.length > 1) last = last.slice(0, -1);
        lines[maxLines - 1] = last + '…';
      }
    }
    return lines;
  }
  function saveCard(opts) {
    opts = opts || {};
    var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    return ready.then(function () {
      var W = 1080, H = opts.tall === false ? 1000 : 1350;
      var canvas = document.createElement('canvas');
      canvas.width = W; canvas.height = H;
      var ctx = canvas.getContext('2d');
      var accent = opts.accent || '#4338CA';
      var soft = opts.soft || '#EEF0FF';
      var ink = '#141B2D', text = '#2B3445', muted = '#6B7280', line = '#E6E3DA';
      var font = '"Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';

      // 배경
      ctx.fillStyle = '#FBFAF6'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = soft;
      ctx.beginPath(); ctx.arc(W - 40, 80, 300, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 20);

      var x = 84, maxW = W - 168;

      // 상단 브랜드
      ctx.fillStyle = accent;
      roundRect(ctx, x, 96, 28, 28, 8); ctx.fill();
      ctx.fillStyle = ink;
      ctx.font = '600 32px ' + font;
      ctx.textBaseline = 'middle';
      ctx.fillText(opts.brand || '오피스 툴킷', x + 46, 112);
      ctx.textAlign = 'right';
      ctx.fillStyle = muted; ctx.font = '500 28px ' + font;
      ctx.fillText(opts.dateText || fmtDate(todayISO()), W - x, 112);
      ctx.textAlign = 'left';

      // 태그
      var y = 210;
      if (opts.tag) {
        ctx.font = '700 30px ' + font;
        var tw = ctx.measureText(opts.tag).width + 48;
        ctx.fillStyle = accent;
        roundRect(ctx, x, y - 34, tw, 64, 32); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.textBaseline = 'middle';
        ctx.fillText(opts.tag, x + 24, y - 1);
        y += 92;
      }

      // 제목
      ctx.fillStyle = ink; ctx.textBaseline = 'top';
      ctx.font = '800 68px ' + font;
      var titleLines = wrapCanvasText(ctx, opts.title || '', maxW, 2);
      for (var i = 0; i < titleLines.length; i++) { ctx.fillText(titleLines[i], x, y); y += 86; }
      y += 6;

      if (opts.subtitle) {
        ctx.fillStyle = muted; ctx.font = '500 34px ' + font;
        var subLines = wrapCanvasText(ctx, opts.subtitle, maxW, 2);
        for (var s = 0; s < subLines.length; s++) { ctx.fillText(subLines[s], x, y); y += 48; }
      }
      y += 18;

      // 구분선
      ctx.fillStyle = line; ctx.fillRect(x, y, maxW, 2); y += 40;

      // 본문 행
      var rows = opts.rows || [];
      var bottomLimit = H - 190;
      var rowGap = 26;
      for (var r = 0; r < rows.length; r++) {
        var row = rows[r];
        ctx.font = '600 30px ' + font;
        var labelLines = row.label ? wrapCanvasText(ctx, row.label, maxW, 1) : [];
        ctx.font = '600 44px ' + font;
        var valLines = wrapCanvasText(ctx, row.value || '', maxW, row.maxLines || 2);
        var blockH = (labelLines.length ? 44 : 0) + valLines.length * 58 + rowGap;
        if (y + blockH > bottomLimit) break;
        if (row.label) {
          ctx.fillStyle = row.color || muted; ctx.font = '600 30px ' + font; ctx.textBaseline = 'top';
          ctx.fillText(labelLines[0], x, y); y += 44;
        }
        ctx.fillStyle = row.color || ink; ctx.font = (row.big ? '800 ' : '600 ') + (row.big ? 60 : 44) + 'px ' + font;
        for (var v = 0; v < valLines.length; v++) { ctx.fillText(valLines[v], x, y); y += (row.big ? 74 : 58); }
        y += rowGap;
      }

      // 푸터
      ctx.fillStyle = line; ctx.fillRect(x, H - 132, maxW, 2);
      ctx.fillStyle = muted; ctx.font = '500 28px ' + font; ctx.textBaseline = 'top';
      ctx.fillText(opts.footer || '무료 · 광고 없음 · 데이터는 내 기기에만 저장', x, H - 96);
      ctx.textAlign = 'right';
      ctx.fillStyle = accent; ctx.font = '700 28px ' + font;
      ctx.fillText(opts.badge || '오피스 툴킷', W - x, H - 96);
      ctx.textAlign = 'left';

      return new Promise(function (resolve) {
        canvas.toBlob(function (blob) {
          if (!blob) { toast('이미지 생성에 실패했어요'); resolve(null); return; }
          download(opts.filename || ('office-card-' + todayISO() + '.png'), blob, 'image/png');
          toast('PNG 카드를 저장했어요 ✓');
          resolve(blob);
        }, 'image/png');
      });
    });
  }

  /* ───────────────────────── 강조색 적용 ───────────────────────── */
  function applyAccent(accent) {
    if (!accent) return;
    var root = document.documentElement;
    root.style.setProperty('--accent', accent.main);
    root.style.setProperty('--accent-soft', accent.soft);
    root.style.setProperty('--accent-deep', accent.deep || accent.main);
    root.style.setProperty('--accent-ring', accent.ring || accent.soft);
  }

  /* ───────────────────────── 모듈 레지스트리 ───────────────────────── */
  OT.register = function (id, def) { def.id = id; OT.modules[id] = def; };
  OT.mountModule = function (id, root) {
    var def = OT.modules[id];
    if (!def) { root.innerHTML = '<div class="card">도구를 불러오지 못했어요.</div>'; return null; }
    if (OT._current && OT._current.destroy) { try { OT._current.destroy(); } catch (e) {} }
    root.innerHTML = '';
    applyAccent(def.accent);
    var inst = def.mount(root) || {};
    inst._def = def;
    OT._current = inst;
    return inst;
  };

  OT.store = store;
  OT.accent = applyAccent;
  OT.util = {
    uid: uid, esc: esc, pad2: pad2, toISO: toISO, todayISO: todayISO, parseISO: parseISO,
    addDaysISO: addDaysISO, fmtDate: fmtDate, fmtDateShort: fmtDateShort, monthKey: monthKey,
    monthLabel: monthLabel, shiftMonth: shiftMonth, daysBetween: daysBetween, fmtWon: fmtWon,
    fmtNum: fmtNum, ddayInfo: ddayInfo, clamp: clamp, debounce: debounce,
    parseDateText: parseDateText, parseAmount: parseAmount, evalAmountPhrase: evalAmountPhrase,
    WEEKDAYS: WEEKDAYS
  };
  OT.ui = {
    toast: toast, openSheet: openSheet, closeSheet: closeSheet, confirmSheet: confirmSheet,
    copyText: copyText, shareText: shareText, download: download, saveCard: saveCard
  };
  OT.speech = speech;
  OT.openVoiceFallback = openVoiceFallback;

  /* ───────────────────────── 독립 실행 앱 부트 ───────────────────────── */
  OT.bootStandalone = function (id) {
    var root = document.getElementById('moduleRoot');
    var bar = document.getElementById('handbar');
    var inst = OT.mountModule(id, root);
    if (!inst) return;
    var def = inst._def || {};
    document.title = (def.title || '오피스 툴킷') + ' — 무료 업무 도구';
    var titleEl = document.getElementById('heroTitle');
    if (titleEl && def.title) titleEl.textContent = def.title;
    var subEl = document.getElementById('heroSub');
    if (subEl && def.subtitle) subEl.textContent = def.subtitle;
    var kickerEl = document.getElementById('heroKicker');
    if (kickerEl && def.kicker) kickerEl.textContent = def.kicker;
    var chipsEl = document.getElementById('heroChips');
    if (chipsEl && def.chips) {
      chipsEl.innerHTML = def.chips.map(function (c) { return '<span class="hero-chip">' + esc(c) + '</span>'; }).join('');
    }
    if (bar) {
      bar.hidden = false;
      var bCopy = bar.querySelector('[data-hand="copy"]');
      var bShare = bar.querySelector('[data-hand="share"]');
      var bTop = bar.querySelector('[data-hand="top"]');
      bCopy.addEventListener('click', function () { if (inst.quickCopy) inst.quickCopy(); });
      bShare.addEventListener('click', function () { if (inst.quickShare) inst.quickShare(); });
      bTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    }
  };
})(window);
