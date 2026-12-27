/*! QR 스튜디오 — 100% 브라우저 로컬 디자인 QR 코드 생성기 (qr-code-styling, MIT) */
(function () {
  'use strict';

  var QRCodeStyling = window.QRCodeStyling;
  var $ = function (sel) { return document.querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var els = {
    tabs: $('#typeTabs'), panels: { url: $('#panel-url'), wifi: $('#panel-wifi'), vcard: $('#panel-vcard'), text: $('#panel-text') },
    urlInput: $('#urlInput'), wifiSsid: $('#wifiSsid'), wifiPass: $('#wifiPass'), wifiSec: $('#wifiSec'), wifiHidden: $('#wifiHidden'),
    vcName: $('#vcName'), vcOrg: $('#vcOrg'), vcTitle: $('#vcTitle'), vcTel: $('#vcTel'), vcEmail: $('#vcEmail'), vcUrl: $('#vcUrl'), vcAddr: $('#vcAddr'),
    textInput: $('#textInput'),
    swatches: $('#swatches'), swVal: $('#swVal'), dotColor: $('#dotColor'), dotHex: $('#dotHex'), bgColor: $('#bgColor'), bgHex: $('#bgHex'),
    dotType: $('#dotType'), dotVal: $('#dotVal'), cornerType: $('#cornerType'), cornerVal: $('#cornerVal'),
    logoMode: $('#logoMode'), logoVal: $('#logoVal'), logoTextRow: $('#logoTextRow'), logoText: $('#logoText'), logoTextPreview: $('#logoTextPreview'),
    logoImageRow: $('#logoImageRow'), logoFile: $('#logoFile'), logoImagePreview: $('#logoImagePreview'), logoClear: $('#logoClear'),
    qrPreview: $('#qrPreview'), qrEmpty: $('#qrEmpty'), qrEmptyText: $('#qrEmptyText'),
    payloadBox: $('#payloadBox'), payloadNote: $('#payloadNote'), badgeType: $('#badgeType'), badgeEcc: $('#badgeEcc'), badgeLen: $('#badgeLen'),
    btnPng: $('#btnPng'), btnSvg: $('#btnSvg'), handPng: $('#handPng'), handSvg: $('#handSvg'),
    toast: $('#toast'), btnShare: $('#btnShare')
  };

  var TYPE_LABEL = { url: 'URL', wifi: 'Wi‑Fi', vcard: '명함 vCard', text: '텍스트' };
  var DOT_LABEL = { square: '사각', rounded: '둥근', dots: '점', classy: '클래식', 'extra-rounded': '더 둥글게' };
  var CORNER_LABEL = { square: '사각', 'extra-rounded': '둥근', dot: '점' };
  var LOGO_LABEL = { none: '없음', emoji: '이모지 · 글자', image: '이미지' };

  var state = {
    type: 'url', dots: '#1B1A16', bg: '#FFFFFF', dotType: 'rounded', cornerType: 'extra-rounded',
    logoMode: 'none', logoText: '', logoImage: '', logoData: '', logoCache: {},
    currentData: '', currentType: 'url', currentLogo: '', enabled: false,
    renderTimer: 0, toastTimer: 0
  };

  /* ───────── 유틸 ───────── */
  function stamp() {
    var d = new Date();
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
  }
  function toast(msg, ms) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () { els.toast.classList.remove('show'); }, ms || 3000);
  }
  function setRadio(container, value) {
    $$('button[role="radio"]', container).forEach(function (b) {
      b.setAttribute('aria-checked', b.getAttribute('data-value') === String(value) ? 'true' : 'false');
    });
  }
  function setEnabled(on) {
    state.enabled = !!on;
    [els.btnPng, els.btnSvg, els.handPng, els.handSvg].forEach(function (b) { if (b) b.disabled = !on; });
  }

  /* ───────── 탭 ───────── */
  function switchTab(type) {
    if (!els.panels[type]) return;
    state.type = type;
    $$('button[role="tab"]', els.tabs).forEach(function (b) {
      var on = b.getAttribute('data-type') === type;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    Object.keys(els.panels).forEach(function (k) { els.panels[k].hidden = k !== type; });
    scheduleRender(0);
  }
  els.tabs.addEventListener('click', function (e) {
    var b = e.target.closest('button[role="tab"]');
    if (b) switchTab(b.getAttribute('data-type'));
  });
  els.tabs.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
    var tabs = $$('button[role="tab"]', els.tabs);
    var cur = tabs.indexOf(document.activeElement);
    if (cur < 0) return;
    var next = cur;
    if (e.key === 'ArrowRight') next = (cur + 1) % tabs.length;
    if (e.key === 'ArrowLeft') next = (cur - 1 + tabs.length) % tabs.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = tabs.length - 1;
    e.preventDefault();
    tabs[next].focus();
    switchTab(tabs[next].getAttribute('data-type'));
  });

  /* ───────── 내용 → QR 데이터 ───────── */
  function escWifi(v) { return String(v).replace(/([\\;,":])/g, '\\$1'); }
  function escVCard(v) {
    return String(v).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  }

  function buildPayload() {
    var t = state.type;
    if (t === 'url') {
      var raw = els.urlInput.value.trim();
      if (!raw) return { hint: '연결할 주소를 입력하면 QR이 만들어져요.' };
      if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = 'https://' + raw;
      try {
        var u = new URL(raw);
        if (!u.hostname || u.hostname.indexOf('.') < 0 && u.hostname !== 'localhost') {
          return { error: '주소를 확인해 주세요. 예: https://example.com' };
        }
      } catch (e) {
        return { error: '주소를 확인해 주세요. 예: https://example.com' };
      }
      return { data: raw };
    }
    if (t === 'wifi') {
      var ssid = els.wifiSsid.value.trim();
      if (!ssid) return { hint: '와이파이 이름(SSID)을 입력하면 QR이 만들어져요.' };
      var sec = els.wifiSec.value;
      var pw = els.wifiPass.value;
      var s = 'WIFI:T:' + sec + ';S:' + escWifi(ssid) + ';';
      if (sec !== 'nopass' && pw) s += 'P:' + escWifi(pw) + ';';
      if (els.wifiHidden.checked) s += 'H:true;';
      s += ';';
      return { data: s, note: '와이파이 QR이에요. 카메라로 비추면 바로 연결돼요. 비밀번호는 이 기기 밖으로 나가지 않아요.' };
    }
    if (t === 'vcard') {
      var name = els.vcName.value.trim();
      if (!name) return { hint: '이름을 입력하면 명함 QR이 만들어져요.' };
      var lines = ['BEGIN:VCARD', 'VERSION:3.0', 'N:;' + escVCard(name) + ';;;', 'FN:' + escVCard(name)];
      var org = els.vcOrg.value.trim(), title = els.vcTitle.value.trim();
      if (org) lines.push('ORG:' + escVCard(org));
      if (title) lines.push('TITLE:' + escVCard(title));
      var tel = els.vcTel.value.trim(); if (tel) lines.push('TEL;TYPE=CELL:' + escVCard(tel));
      var email = els.vcEmail.value.trim(); if (email) lines.push('EMAIL;TYPE=INTERNET:' + escVCard(email));
      var url = els.vcUrl.value.trim();
      if (url) { if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) url = 'https://' + url; lines.push('URL:' + escVCard(url)); }
      var addr = els.vcAddr.value.trim(); if (addr) lines.push('ADR;TYPE=WORK:;;' + escVCard(addr) + ';;;;');
      lines.push('END:VCARD');
      return { data: lines.join('\n'), note: '표준 vCard 3.0 명함이에요. 스캔하면 연락처 앱에 저장할 수 있어요.' };
    }
    var text = els.textInput.value.trim();
    if (!text) return { hint: 'QR에 담을 글자를 입력하면 만들어져요.' };
    return { data: text };
  }

  /* ───────── 로고 ───────── */
  function isEmoji(str) {
    try { return /\p{Extended_Pictographic}/u.test(str); } catch (e) { return /[\uD800-\uDFFF]/.test(str); }
  }
  function makeLogoData(text) {
    var key = 't:' + text;
    if (state.logoCache[key]) return state.logoCache[key];
    var c = document.createElement('canvas');
    c.width = 160; c.height = 160;
    var x = c.getContext('2d');
    if (isEmoji(text)) {
      x.font = '104px "Apple Color Emoji","Noto Color Emoji","Segoe UI Emoji","Android Emoji",sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(text.slice(0, 2), 80, 86);
    } else {
      var r = 34;
      x.beginPath();
      if (x.roundRect) x.roundRect(8, 8, 144, 144, r); else x.rect(8, 8, 144, 144);
      x.closePath();
      x.fillStyle = state.dots || '#1B1A16';
      x.fill();
      x.font = '800 82px "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillStyle = '#FFFFFF';
      x.fillText(text.slice(0, 2), 80, 84);
    }
    var url = c.toDataURL('image/png');
    state.logoCache[key] = url;
    return url;
  }
  function getLogo() {
    if (state.logoMode === 'emoji') {
      var t = els.logoText.value.trim();
      return t ? makeLogoData(t) : '';
    }
    if (state.logoMode === 'image') return state.logoImage || '';
    return '';
  }
  function updateLogoUI() {
    state.logoMode = state.logoMode;
    setRadio(els.logoMode, state.logoMode);
    els.logoVal.textContent = LOGO_LABEL[state.logoMode];
    els.logoTextRow.hidden = state.logoMode !== 'emoji';
    els.logoImageRow.hidden = state.logoMode !== 'image';
    var lt = els.logoText.value.trim();
    els.logoTextPreview.textContent = lt ? lt.slice(0, 2) : 'A';
    if (state.logoMode === 'emoji' && lt && !isEmoji(lt)) els.logoTextPreview.style.background = state.dots;
    else els.logoTextPreview.style.background = '';
  }
  els.logoMode.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-value]');
    if (!b) return;
    state.logoMode = b.getAttribute('data-value');
    updateLogoUI();
    scheduleRender(60);
  });
  els.logoText.addEventListener('input', function () { updateLogoUI(); scheduleRender(160); });
  els.logoFile.addEventListener('change', function () {
    var f = els.logoFile.files && els.logoFile.files[0];
    if (!f) return;
    if (!/^image\//.test(f.type)) { toast('이미지 파일만 로고로 쓸 수 있어요.'); els.logoFile.value = ''; return; }
    if (f.size > 2 * 1024 * 1024) toast('2MB가 넘는 이미지는 QR이 무거워질 수 있어요.', 3600);
    var reader = new FileReader();
    reader.onload = function () {
      state.logoImage = String(reader.result || '');
      els.logoImagePreview.innerHTML = '';
      var img = document.createElement('img'); img.src = state.logoImage; img.alt = '';
      els.logoImagePreview.appendChild(img);
      state.logoMode = 'image';
      updateLogoUI();
      scheduleRender(60);
    };
    reader.onerror = function () { toast('로고 이미지를 읽지 못했어요.'); };
    reader.readAsDataURL(f);
  });
  els.logoClear.addEventListener('click', function () {
    state.logoImage = '';
    els.logoImagePreview.innerHTML = '';
    els.logoFile.value = '';
    state.logoMode = 'none';
    updateLogoUI();
    scheduleRender(60);
    toast('로고를 뺐어요.');
  });

  /* ───────── 색·모양 ───────── */
  function syncSwatches() {
    var matched = '';
    $$('.swatch', els.swatches).forEach(function (b) {
      var on = b.getAttribute('data-dots').toLowerCase() === state.dots.toLowerCase() && b.getAttribute('data-bg').toLowerCase() === state.bg.toLowerCase();
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) matched = b.getAttribute('data-name');
    });
    els.swVal.textContent = matched || '직접 선택';
  }
  function applyColors(dots, bg) {
    state.dots = dots; state.bg = bg;
    els.dotColor.value = dots; els.bgColor.value = bg;
    els.dotHex.textContent = dots.toUpperCase(); els.bgHex.textContent = bg.toUpperCase();
    syncSwatches();
  }
  els.swatches.addEventListener('click', function (e) {
    var b = e.target.closest('.swatch');
    if (!b) return;
    applyColors(b.getAttribute('data-dots'), b.getAttribute('data-bg'));
    state.logoCache = {};
    updateLogoUI();
    scheduleRender(40);
  });
  els.dotColor.addEventListener('input', function () {
    applyColors(els.dotColor.value, state.bg);
    state.logoCache = {}; updateLogoUI();
    scheduleRender(140);
  });
  els.bgColor.addEventListener('input', function () {
    applyColors(state.dots, els.bgColor.value);
    scheduleRender(140);
  });
  els.dotType.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-value]');
    if (!b) return;
    state.dotType = b.getAttribute('data-value');
    setRadio(els.dotType, state.dotType);
    els.dotVal.textContent = DOT_LABEL[state.dotType];
    scheduleRender(40);
  });
  els.cornerType.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-value]');
    if (!b) return;
    state.cornerType = b.getAttribute('data-value');
    setRadio(els.cornerType, state.cornerType);
    els.cornerVal.textContent = CORNER_LABEL[state.cornerType];
    scheduleRender(40);
  });

  /* ───────── QR 옵션·렌더 ───────── */
  // qr-code-styling(qrcode-generator)의 기본 바이트 인코더는 charCode & 0xff라 한글·이모지가 깨져요.
  // 미리 UTF-8 바이트를 1바이트 문자열로 바꿔 넘기면 QR에 정확한 UTF-8 바이트가 실립니다.
  function toQrData(str) {
    if (typeof TextEncoder === 'undefined') return str;
    var bytes = new TextEncoder().encode(str);
    var out = '';
    var CH = 0x8000;
    for (var i = 0; i < bytes.length; i += CH) {
      out += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    }
    return out;
  }
  function optionsFor(size, renderType, data, logo) {
    return {
      width: size, height: size, type: renderType, data: toQrData(data), margin: 12,
      qrOptions: { errorCorrectionLevel: logo ? 'H' : 'M' },
      imageOptions: { hideBackgroundDots: true, imageSize: 0.36, margin: 6, crossOrigin: 'anonymous' },
      image: logo || '',
      dotsOptions: { color: state.dots, type: state.dotType },
      backgroundOptions: { color: state.bg },
      cornersSquareOptions: { color: state.dots, type: state.cornerType },
      cornersDotOptions: { color: state.dots, type: state.cornerType === 'square' ? 'square' : 'dot' }
    };
  }

  function fail(msg) {
    els.qrPreview.innerHTML = '';
    els.qrEmpty.hidden = false;
    els.qrEmptyText.textContent = msg;
    state.currentData = '';
    setEnabled(false);
  }

  function renderNow() {
    if (!QRCodeStyling) { fail('QR 엔진을 불러오지 못했어요. 새로고침해 주세요.'); return; }
    var p = buildPayload();
    var logo = getLogo();
    state.currentLogo = logo || '';
    var ecc = logo ? 'H' : 'M';
    els.badgeType.textContent = TYPE_LABEL[state.type];
    els.badgeEcc.textContent = '오류 복원 ' + ecc + (logo ? ' · 로고' : '');
    if (p.error) {
      els.badgeLen.textContent = '-';
      els.payloadBox.textContent = p.error;
      els.payloadNote.textContent = '내용을 고치면 QR이 바로 만들어져요.';
      fail(p.error);
      return;
    }
    if (!p.data) {
      els.badgeLen.textContent = '0자';
      els.payloadBox.textContent = p.hint || '내용을 입력하면 QR이 만들어져요.';
      els.payloadNote.textContent = 'QR에 담기는 실제 내용이에요. 스캔하면 이 내용이 열려요.';
      fail(p.hint || '내용을 입력하면 QR이 만들어져요.');
      return;
    }
    els.badgeLen.textContent = p.data.length + '자';
    els.payloadBox.textContent = p.data;
    els.payloadNote.textContent = p.note || 'QR에 담기는 실제 내용이에요. 스캔하면 이 내용이 열려요.';
    try {
      var inst = new QRCodeStyling(optionsFor(300, 'canvas', p.data, logo));
      els.qrPreview.innerHTML = '';
      inst.append(els.qrPreview);
      els.qrEmpty.hidden = true;
      state.currentData = p.data;
      state.currentType = state.type;
      setEnabled(true);
    } catch (err) {
      fail('QR을 만들지 못했어요: ' + (err && err.message ? err.message : err));
    }
  }

  function scheduleRender(delay) {
    clearTimeout(state.renderTimer);
    state.renderTimer = setTimeout(renderNow, delay == null ? 120 : delay);
  }

  /* ───────── 저장 ───────── */
  async function downloadQr(ext) {
    if (!state.currentData || !QRCodeStyling) { toast('먼저 QR 내용을 입력해 주세요.'); return; }
    try {
      var inst = new QRCodeStyling(optionsFor(1024, ext === 'svg' ? 'svg' : 'canvas', state.currentData, state.currentLogo));
      await inst.download({ name: 'qr-' + state.currentType + '-' + stamp(), extension: ext });
      toast(ext === 'svg' ? 'SVG(벡터)로 저장했어요 · 현수막·포스터용' : 'PNG 1024×1024로 저장했어요');
    } catch (e) {
      toast('저장하지 못했어요: ' + (e && e.message ? e.message : e));
    }
  }
  els.btnPng.addEventListener('click', function () { downloadQr('png'); });
  els.btnSvg.addEventListener('click', function () { downloadQr('svg'); });
  els.handPng.addEventListener('click', function () { downloadQr('png'); });
  els.handSvg.addEventListener('click', function () { downloadQr('svg'); });

  /* ───────── 입력 이벤트 ───────── */
  ['urlInput', 'wifiSsid', 'wifiPass', 'wifiSec', 'wifiHidden', 'vcName', 'vcOrg', 'vcTitle', 'vcTel', 'vcEmail', 'vcUrl', 'vcAddr', 'textInput'].forEach(function (key) {
    var el = els[key];
    if (!el) return;
    var ev = el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input';
    el.addEventListener(ev, function () { scheduleRender(180); });
  });

  /* ───────── 공유 ───────── */
  async function copyText(text) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; } } catch (e) {}
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      ta.remove(); return ok;
    } catch (e2) { return false; }
  }
  els.btnShare.addEventListener('click', async function () {
    var url = location.href;
    if (navigator.share) {
      try { await navigator.share({ title: 'QR 스튜디오 — 디자인 QR 코드 생성기', text: '브라우저에서 바로 꾸미는 무료 QR 코드', url: url }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    var ok = await copyText(url);
    toast(ok ? '주소를 복사했어요. 붙여넣기로 공유해 보세요!' : '주소를 복사하지 못했어요: ' + url);
  });

  /* ───────── 시작 ───────── */
  applyColors(state.dots, state.bg);
  setRadio(els.dotType, state.dotType);
  setRadio(els.cornerType, state.cornerType);
  els.dotVal.textContent = DOT_LABEL[state.dotType];
  els.cornerVal.textContent = CORNER_LABEL[state.cornerType];
  updateLogoUI();
  renderNow();
  if (!QRCodeStyling) toast('QR 엔진(qr-code-styling)을 불러오지 못했어요. 새로고침해 주세요.');
})();
