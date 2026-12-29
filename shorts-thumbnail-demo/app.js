/*! 숏폼 썸네일 데모 — 100% 로컬 Canvas 렌더링 · PNG 저장 · 공유 · 최근 작업(localStorage)
 * 외부 요청 0건 · 광고/결제/로그인 0건
 */
(function () {
  'use strict';

  /* ───────────── 상수 ───────────── */
  var RATIOS = {
    short: { w: 1080, h: 1920, label: '1080 × 1920 · 9:16 쇼츠', pad: 86, headBase: 172, badgeBase: 46, subBase: 50, gapBadge: 30, gapSub: 40 },
    long: { w: 1280, h: 720, label: '1280 × 720 · 16:9 롱폼', pad: 90, headBase: 114, badgeBase: 34, subBase: 38, gapBadge: 20, gapSub: 26 }
  };

  var BGS = [
    { id: 'midnight', name: '미드나잇', type: 'linear', stops: ['#0E2240', '#1E3A5F', '#081426'], glow: 'rgba(92,200,255,.20)' },
    { id: 'sunset', name: '선셋', type: 'linear', stops: ['#FF7A33', '#D2481E', '#5A1408'], glow: 'rgba(255,225,130,.26)' },
    { id: 'forest', name: '포레스트', type: 'linear', stops: ['#23493E', '#1B3A31', '#091A15'], glow: 'rgba(120,230,180,.16)' },
    { id: 'charcoal', name: '차콜', type: 'radial', stops: ['#565C66', '#2A2D33', '#0E0F12'], glow: null },
    { id: 'violet', name: '퍼플', type: 'radial', stops: ['#6A34A0', '#371A5C', '#12081F'], glow: null },
    { id: 'ocean', name: '오션', type: 'linear', stops: ['#2383C4', '#11527F', '#071E33'], glow: 'rgba(140,230,255,.18)' },
    { id: 'crimson', name: '크림슨', type: 'linear', stops: ['#C22B30', '#7A1318', '#2E0507'], glow: 'rgba(255,150,120,.22)' },
    { id: 'gold', name: '골드', type: 'radial', stops: ['#8A5E16', '#4A3008', '#150E04'], glow: null }
  ];

  var ACCENTS = [
    { name: '옐로', c: '#FFD23F' },
    { name: '레드', c: '#FF4D4D' },
    { name: '민트', c: '#3FE3B0' },
    { name: '스카이', c: '#4FC3FF' },
    { name: '오렌지', c: '#FF9F1C' },
    { name: '핑크', c: '#FF7AB8' },
    { name: '라임', c: '#C6F432' }
  ];

  var PRESETS = [
    { id: 'money', name: '경제·재테크', emoji: '💰', badge: '월급날 필독', headline: '월급 300만원\n저축은 이렇게', highlight: '300만원', sub: '몰라서 손해 보는 3가지', accent: '#FFD23F', bg: 'midnight', stickers: { arrow: false, box: false, dday: false, shock: false } },
    { id: 'living', name: '살림·꿀팁', emoji: '🧺', badge: '살림 고수 꿀팁', headline: '이것만 바꿔도\n집이 2배 넓어짐', highlight: '2배', sub: '버리지 말고 여기 쓰세요', accent: '#3FE3B0', bg: 'forest', stickers: { arrow: true, box: false, dday: false, shock: false } },
    { id: 'ai', name: 'AI·테크', emoji: '🤖', badge: 'AI 최신 정보', headline: 'AI로 1시간 일을\n3분에 끝내는 법', highlight: '3분', sub: '무료 툴 5개 공개', accent: '#4FC3FF', bg: 'violet', stickers: { arrow: false, box: true, dday: false, shock: false } },
    { id: 'story', name: '사이다 썰·스토리', emoji: '⚡', badge: '사이다 썰', headline: '그 말 한마디에\n회의실이 조용해졌다', highlight: '조용', sub: '결말은 영상에서 확인', accent: '#FF4D4D', bg: 'charcoal', stickers: { arrow: false, box: false, dday: false, shock: true } },
    { id: 'food', name: '맛집·여행', emoji: '🍜', badge: '요즘 핫플', headline: '성수동 숨은\n맛집 5곳', highlight: '맛집 5곳', sub: '웨이팅 없이 가는 시간', accent: '#FFD23F', bg: 'sunset', stickers: { arrow: true, box: false, dday: false, shock: false } },
    { id: 'health', name: '건강·운동', emoji: '💪', badge: '하루 10분 챌린지', headline: '하루 10분으로\n배가 쏙 들어가는 법', highlight: '10분', sub: '누워서 하는 운동 3개', accent: '#C6F432', bg: 'ocean', stickers: { arrow: false, box: false, dday: true, shock: false } }
  ];

  var COPY_BANK = {
    money: [
      { badge: '월급 실수령', headline: '월급 300만원\n실수령은 얼마?', highlight: '실수령', sub: '회사가 안 알려주는 4가지' },
      { badge: '1분 재테크', headline: '적금 대신\n예금을 골라야 하는 이유', highlight: '예금', sub: '금리 3.5% 계산해 봤다' },
      { badge: '연말정산 필독', headline: '놓치면 손해\n연말정산 7가지', highlight: '손해', sub: '13월의 월급 만드는 법' }
    ],
    living: [
      { badge: '살림 꿀팁', headline: '주방 싱크대\n이렇게 쓰면 2배 넓어짐', highlight: '2배', sub: '500원짜리 정리템 3개' },
      { badge: '대청소 끝판왕', headline: '욕실 물때\n10분에 지우는 법', highlight: '10분', sub: '집에 있는 걸로만' },
      { badge: '장 보기 고수', headline: '냉장고 정리\n이 순서 하나로 끝', highlight: '순서', sub: '버리는 음식 0개 만들기' }
    ],
    ai: [
      { badge: 'AI 최신 정보', headline: 'AI로 1시간 일을\n3분에 끝내는 법', highlight: '3분', sub: '무료 툴 5개 공개' },
      { badge: 'AI 무료 툴', headline: '이 프롬프트 하나로\n보고서 끝내기', highlight: '프롬프트', sub: '복붙용 템플릿 공개' },
      { badge: '테크 꿀팁', headline: '스마트폰 배터리\n이렇게 쓰면 2배 오래', highlight: '2배', sub: '설정 3곳만 바꾸세요' }
    ],
    story: [
      { badge: '사이다 썰', headline: '그 말 한마디에\n회의실이 조용해졌다', highlight: '조용', sub: '결말은 영상에서 확인' },
      { badge: '현실 사이다', headline: '퇴사한다고 하자\n사장님이 바뀌었다', highlight: '퇴사', sub: '3년 차의 실제 이야기' },
      { badge: '썰전', headline: '신입이 던진\n한 마디에 다들 얼어붙었다', highlight: '한 마디', sub: '숨겨 둔 반전 결말' }
    ],
    food: [
      { badge: '요즘 핫플', headline: '성수동 숨은\n맛집 5곳', highlight: '맛집 5곳', sub: '웨이팅 없이 가는 시간' },
      { badge: '여행 꿀팁', headline: '제주 1박 2일\n이 코스가 정답', highlight: '정답', sub: '교통비 5만원으로 다녀옴' },
      { badge: '먹방 후기', headline: '2만원대로\n이렇게 나온다?', highlight: '2만원대', sub: '분당 가성비 맛집 3곳' }
    ],
    health: [
      { badge: '하루 10분 챌린지', headline: '하루 10분으로\n배가 쏙 들어가는 법', highlight: '10분', sub: '누워서 하는 운동 3개' },
      { badge: '자세 교정', headline: '거북목 5분에\n펴는 방법', highlight: '5분', sub: '의자에서 바로 하세요' },
      { badge: '수면 꿀팁', headline: '이것 하나 바꾸면\n아침이 달라진다', highlight: '아침', sub: '잠들기 전 3분 루틴' }
    ]
  };

  var KEY_LAST = 'std.v1.last';
  var KEY_RECENT = 'std.v1.recent';

  /* ───────────── 상태 ───────────── */
  function defaultState() {
    return {
      ratio: 'short', preset: 'money',
      badge: '월급날 필독', headline: '월급 300만원\n저축은 이렇게', highlight: '300만원',
      sub: '몰라서 손해 보는 3가지', accent: '#FFD23F', font: 'gothic',
      fontScale: 100, outline: 8, shadow: 1,
      bg: 'midnight', scrim: 22, vignette: true, vignetteStrength: 55,
      photo: null,
      stickers: { arrow: false, box: false, dday: false, shock: false },
      ddayText: 'D-3', shockText: '충격'
    };
  }

  var state = defaultState();
  var photoImg = null;
  var canvas, ctx;
  var els = {};
  var rendered = false;

  /* ───────────── 유틸 ───────────── */
  function $(id) { return document.getElementById(id); }
  function qsa(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
  function deep(o) { return JSON.parse(JSON.stringify(o)); }

  function sanitize(input) {
    var d = defaultState();
    var out = Object.assign({}, d, input || {});
    out.stickers = Object.assign({}, d.stickers, (input && input.stickers) || {});
    out.ratio = RATIOS[out.ratio] ? out.ratio : 'short';
    if (!BGS.some(function (b) { return b.id === out.bg; })) out.bg = 'midnight';
    if (!ACCENTS.some(function (a) { return a.c === out.accent; })) out.accent = '#FFD23F';
    out.font = out.font === 'serif' ? 'serif' : 'gothic';
    out.fontScale = clamp(num(out.fontScale, 100), 70, 130);
    out.outline = clamp(num(out.outline, 8), 0, 20);
    out.shadow = clamp(num(out.shadow, 1), 0, 2);
    out.scrim = clamp(num(out.scrim, 22), 0, 70);
    out.vignetteStrength = clamp(num(out.vignetteStrength, 55), 10, 90);
    out.vignette = out.vignette !== false;
    ['badge', 'headline', 'highlight', 'sub', 'ddayText', 'shockText'].forEach(function (k) {
      if (typeof out[k] !== 'string') out[k] = d[k];
    });
    if (!(typeof out.photo === 'string' && out.photo.indexOf('data:image') === 0)) out.photo = null;
    return out;
  }

  /* ───────────── 폰트·캔버스 헬퍼 ───────────── */
  function font(weight, size, fam) {
    return weight + ' ' + Math.round(size) + 'px ' + (fam === 'serif' ? 'Hahmlet, "Hahmlet", serif' : 'Pretendard, "Pretendard", sans-serif');
  }

  function roundRect(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function fitFontSize(c, text, weight, startSize, minSize, maxW, fam) {
    var size = startSize;
    while (size > minSize) {
      c.font = font(weight, size, fam);
      if (c.measureText(text).width <= maxW) break;
      size -= 1;
    }
    return Math.max(minSize, Math.round(size));
  }

  function splitLongLines(c, lines, maxW) {
    var out = [];
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i];
      if (c.measureText(ln).width <= maxW || ln.length <= 1) { out.push(ln); continue; }
      var cur = '';
      for (var j = 0; j < ln.length; j++) {
        var ch = ln.charAt(j);
        if (cur && c.measureText(cur + ch).width > maxW) { out.push(cur); cur = ch; }
        else cur += ch;
      }
      if (cur) out.push(cur);
    }
    return out;
  }

  function wrapText(c, text, maxW) {
    var clean = String(text || '').replace(/\r/g, '');
    var paras = clean.split('\n');
    var out = [];
    for (var pi = 0; pi < paras.length; pi++) {
      var words = paras[pi].trim().split(/\s+/).filter(Boolean);
      if (!words.length) continue;
      var line = '';
      for (var wi = 0; wi < words.length; wi++) {
        var w = words[wi];
        var cand = line ? line + ' ' + w : w;
        if (line && c.measureText(cand).width > maxW) { out.push(line); line = w; }
        else line = cand;
      }
      if (line) out.push(line);
    }
    out = splitLongLines(c, out, maxW);
    return out.length ? out : [''];
  }

  function wrapHeadline(c, text, maxW, base, fam, weight) {
    var size = base;
    var lines = [''];
    var minSize = Math.max(26, base * 0.5);
    for (var i = 0; i < 36; i++) {
      c.font = font(weight, size, fam);
      lines = wrapText(c, text, maxW);
      if (lines.length <= 2 || size <= minSize) break;
      size *= 0.93;
    }
    if (lines.length > 2) {
      lines = lines.slice(0, 2);
      var last = lines[1];
      while (last.length > 1 && c.measureText(last + '…').width > maxW) last = last.slice(0, -1);
      lines[1] = last + '…';
    }
    c.font = font(weight, size, fam);
    return { size: size, lines: lines };
  }

  function splitHighlight(line, hl) {
    if (!hl || line.indexOf(hl) === -1) return [{ t: line, hl: false }];
    var segs = [];
    var i = 0;
    while (i < line.length) {
      var idx = line.indexOf(hl, i);
      if (idx === -1) { segs.push({ t: line.slice(i), hl: false }); break; }
      if (idx > i) segs.push({ t: line.slice(i, idx), hl: false });
      segs.push({ t: hl, hl: true });
      i = idx + hl.length;
    }
    return segs.length ? segs : [{ t: line, hl: false }];
  }

  /* ───────────── 배경 ───────────── */
  function drawBackground(c, W, H) {
    if (photoImg) {
      var iw = photoImg.naturalWidth || photoImg.width;
      var ih = photoImg.naturalHeight || photoImg.height;
      var sc = Math.max(W / iw, H / ih);
      var dw = iw * sc, dh = ih * sc;
      c.drawImage(photoImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
    } else {
      var bg = null;
      for (var i = 0; i < BGS.length; i++) if (BGS[i].id === state.bg) bg = BGS[i];
      if (!bg) bg = BGS[0];
      var g;
      if (bg.type === 'radial') {
        g = c.createRadialGradient(W * 0.5, H * 0.42, Math.min(W, H) * 0.04, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
        g.addColorStop(0, bg.stops[0]);
        g.addColorStop(0.55, bg.stops[1]);
        g.addColorStop(1, bg.stops[2]);
      } else {
        g = c.createLinearGradient(0, 0, W * 0.55, H);
        g.addColorStop(0, bg.stops[0]);
        g.addColorStop(0.55, bg.stops[1]);
        g.addColorStop(1, bg.stops[2]);
      }
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      if (bg.glow) {
        var rg = c.createRadialGradient(W * 0.72, H * 0.22, 0, W * 0.72, H * 0.22, Math.max(W, H) * 0.62);
        rg.addColorStop(0, bg.glow);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = rg;
        c.fillRect(0, 0, W, H);
      }
    }
    if (state.scrim > 0) {
      c.fillStyle = 'rgba(4,6,12,' + (state.scrim / 100).toFixed(3) + ')';
      c.fillRect(0, 0, W, H);
    }
    if (state.vignette) {
      var s = state.vignetteStrength / 100;
      var vg = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.30, W / 2, H / 2, Math.hypot(W, H) * 0.60);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(0.6, 'rgba(0,0,0,' + (0.16 * s).toFixed(3) + ')');
      vg.addColorStop(1, 'rgba(0,0,0,' + Math.min(0.9, 0.9 * s).toFixed(3) + ')');
      c.fillStyle = vg;
      c.fillRect(0, 0, W, H);
    }
  }

  /* ───────────── 본체 렌더 ───────────── */
  function render() {
    if (!canvas) return;
    var R = RATIOS[state.ratio] || RATIOS.short;
    var W = R.w, H = R.h;
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    var c = ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.clearRect(0, 0, W, H);
    drawBackground(c, W, H);

    var contentW = W - R.pad * 2;
    var accent = state.accent;
    var fam = state.font === 'serif' ? 'serif' : 'gothic';
    var headWeight = fam === 'serif' ? 900 : 700;

    /* --- 상단 배지 측정 --- */
    var badge = String(state.badge || '').trim();
    var badgeSize = R.badgeBase, badgeW = 0, badgeH = 0;
    if (badge) {
      badgeSize = fitFontSize(c, badge, 700, R.badgeBase, 24, contentW - 60, 'gothic');
      c.font = font(700, badgeSize, 'gothic');
      badgeW = Math.min(c.measureText(badge).width + badgeSize * 1.5, W - 100);
      badgeH = Math.round(badgeSize * 1.9);
    }

    /* --- 메인 카피 줄바꿈·자동 맞춤 --- */
    var headBase = R.headBase * (state.fontScale / 100);
    var hw = wrapHeadline(c, state.headline || '', contentW, headBase, fam, headWeight);
    var hSize = hw.size, lines = hw.lines;
    var lineH = Math.round(hSize * 1.16);
    var headBlockH = lines.length * lineH;

    /* --- 서브 문구 측정 --- */
    var subText = String(state.sub || '').trim();
    var subSize = R.subBase, subW = 0, subH = 0;
    if (subText) {
      subSize = fitFontSize(c, subText, 700, R.subBase, Math.round(R.subBase * 0.6), contentW - 90, 'gothic');
      c.font = font(700, subSize, 'gothic');
      subW = Math.min(c.measureText(subText).width + subSize * 1.5, W - 150);
      subH = Math.round(subSize * 1.95);
    }

    var totalH = badgeH + (badge ? R.gapBadge : 0) + headBlockH + (subText ? R.gapSub : 0) + subH;
    var cursor = Math.round(H * 0.5 - totalH / 2);
    var blockTop = cursor;

    /* --- 상단 배지 --- */
    if (badge) {
      c.save();
      c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = badgeSize * 0.35; c.shadowOffsetY = badgeSize * 0.12;
      roundRect(c, W / 2 - badgeW / 2, cursor, badgeW, badgeH, badgeH / 2);
      c.fillStyle = accent; c.fill();
      c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
      c.fillStyle = '#141610'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = font(700, badgeSize, 'gothic');
      c.fillText(badge, W / 2, cursor + badgeH / 2 + badgeSize * 0.05);
      c.restore();
      cursor += badgeH + R.gapBadge;
    }

    /* --- 메인 카피 --- */
    var headTop = cursor;
    var hl = String(state.highlight || '').trim();
    var shadowBlur = state.shadow === 1 ? 0.10 : (state.shadow === 2 ? 0.18 : 0);
    var shadowOff = state.shadow === 1 ? 0.045 : (state.shadow === 2 ? 0.065 : 0);
    var shadowAlpha = state.shadow === 1 ? 0.5 : (state.shadow === 2 ? 0.72 : 0);
    var lastLineW = 0, lastLineY = 0;
    c.save();
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.lineCap = 'round';
    for (var li = 0; li < lines.length; li++) {
      var lineText = lines[li];
      var cyLine = headTop + lineH * li + lineH / 2;
      c.font = font(headWeight, hSize, fam);
      c.textAlign = 'center';
      if (state.outline > 0) {
        c.save();
        if (state.shadow > 0) {
          c.shadowColor = 'rgba(0,0,0,' + shadowAlpha + ')';
          c.shadowBlur = hSize * shadowBlur;
          c.shadowOffsetY = hSize * shadowOff;
        }
        c.strokeStyle = '#0A0C11';
        c.lineWidth = state.outline * 2;
        c.strokeText(lineText, W / 2, cyLine);
        c.restore();
      }
      var totalW = c.measureText(lineText).width;
      var sx = W / 2 - totalW / 2;
      var segs = splitHighlight(lineText, hl);
      c.textAlign = 'left';
      if (state.outline === 0 && state.shadow > 0) {
        c.shadowColor = 'rgba(0,0,0,' + shadowAlpha + ')';
        c.shadowBlur = hSize * shadowBlur;
        c.shadowOffsetY = hSize * shadowOff;
      }
      for (var si = 0; si < segs.length; si++) {
        var seg = segs[si];
        var sw = c.measureText(seg.t).width;
        c.fillStyle = seg.hl ? accent : '#FFFFFF';
        c.fillText(seg.t, sx, cyLine);
        sx += sw;
      }
      c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
      lastLineW = totalW;
      lastLineY = cyLine;
    }
    c.restore();
    cursor += headBlockH;

    /* --- 서브 문구 --- */
    var subRect = null;
    if (subText) {
      var subTop = cursor + R.gapSub;
      var sx0 = W / 2 - subW / 2;
      c.save();
      c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = subSize * 0.4; c.shadowOffsetY = subSize * 0.12;
      roundRect(c, sx0, subTop, subW, subH, subH * 0.34);
      c.fillStyle = 'rgba(9,12,18,.72)'; c.fill();
      c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
      c.lineWidth = Math.max(2, subSize * 0.055);
      c.strokeStyle = 'rgba(255,255,255,.32)';
      c.stroke();
      c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = font(700, subSize, 'gothic');
      c.fillText(subText, W / 2, subTop + subH / 2 + subSize * 0.05);
      c.restore();
      subRect = { x: sx0, y: subTop, w: subW, h: subH };
      cursor += R.gapSub + subH;
    }
    var blockBottom = cursor;

    /* --- 스티커: 빨간 박스 --- */
    if (state.stickers.box) {
      var r = subRect
        ? { x: subRect.x, y: subRect.y, w: subRect.w, h: subRect.h }
        : { x: W / 2 - lastLineW / 2 - 12, y: lastLineY - lineH / 2, w: lastLineW + 24, h: lineH };
      var ex = state.ratio === 'short' ? 22 : 16;
      var bw = Math.min(r.w + ex * 2, W - 36);
      var bh = r.h + ex * 2;
      c.save();
      c.translate(r.x + r.w / 2, r.y + r.h / 2);
      c.rotate(-1.8 * Math.PI / 180);
      roundRect(c, -bw / 2, -bh / 2, bw, bh, 26);
      c.strokeStyle = '#FF3B30';
      c.lineWidth = state.ratio === 'short' ? 14 : 11;
      c.lineJoin = 'round';
      c.stroke();
      c.restore();
    }

    /* --- 스티커: 화살표 --- */
    if (state.stickers.arrow) {
      var aScale = state.ratio === 'short' ? 1 : 0.78;
      var ax, ay, acx, acy, aex, aey;
      if (state.ratio === 'short') {
        aex = W - 310; aey = Math.min(H - 120, blockBottom + 62);
        ax = W - 96; ay = Math.min(H - 140, blockBottom + 300);
        acx = W - 110; acy = Math.min(H - 60, blockBottom + 70);
      } else {
        aex = W - 360; aey = Math.min(H - 46, blockBottom + 42);
        ax = W - 96; ay = Math.min(H - 40, blockBottom + 170);
        acx = W - 112; acy = Math.min(H - 24, blockBottom + 44);
      }
      drawCurvedArrow(c, ax, ay, acx, acy, aex, aey, accent, aScale);
    }

    /* --- 스티커: D-DAY 원형 배지 --- */
    if (state.stickers.dday) {
      var dcx = state.ratio === 'short' ? W - 150 : W - 112;
      var dcy = state.ratio === 'short' ? 218 : 112;
      var dr = state.ratio === 'short' ? 102 : 76;
      var dText = String(state.ddayText || '').trim() || 'D-3';
      c.save();
      c.translate(dcx, dcy);
      c.rotate(9 * Math.PI / 180);
      c.beginPath(); c.arc(0, 0, dr, 0, Math.PI * 2);
      c.fillStyle = accent; c.fill();
      c.lineWidth = state.ratio === 'short' ? 10 : 8; c.strokeStyle = '#0B0D12'; c.stroke();
      c.beginPath(); c.arc(0, 0, dr * 0.8, 0, Math.PI * 2);
      c.setLineDash([10, 8]); c.lineWidth = 4; c.strokeStyle = 'rgba(11,13,18,.55)'; c.stroke();
      c.setLineDash([]);
      var dfs = fitFontSize(c, dText, 700, dr * 0.78, dr * 0.4, dr * 1.7, 'gothic');
      c.font = font(700, dfs, 'gothic');
      c.fillStyle = '#141610'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(dText, 0, dr * 0.03);
      c.restore();
    }

    /* --- 스티커: 충격 스타버스트 배지 --- */
    if (state.stickers.shock) {
      var scx = state.ratio === 'short' ? 172 : 116;
      var scy = state.ratio === 'short' ? 300 : 112;
      var sro = state.ratio === 'short' ? 104 : 74;
      var sText = String(state.shockText || '').trim() || '충격';
      c.save();
      c.translate(scx, scy);
      c.rotate(-11 * Math.PI / 180);
      starPath(c, 16, sro, sro * 0.76);
      c.fillStyle = '#E5252A'; c.fill();
      c.lineWidth = state.ratio === 'short' ? 8 : 6; c.strokeStyle = '#FFFFFF'; c.lineJoin = 'round'; c.stroke();
      var sfs = fitFontSize(c, sText, 700, sro * 0.7, sro * 0.4, sro * 1.5, 'gothic');
      c.font = font(700, sfs, 'gothic');
      c.fillStyle = '#FFFFFF'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(sText, 0, sro * 0.04);
      c.restore();
    }

    rendered = true;
  }

  function starPath(c, points, rOut, rIn) {
    c.beginPath();
    for (var i = 0; i < points * 2; i++) {
      var ang = -Math.PI / 2 + i * Math.PI / points;
      var r = (i % 2 === 0) ? rOut : rIn;
      var x = Math.cos(ang) * r, y = Math.sin(ang) * r;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
  }

  function drawCurvedArrow(c, x0, y0, cx, cy, x1, y1, color, scale) {
    var wOut = 34 * scale, wIn = 20 * scale;
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1);
    c.strokeStyle = '#0B0D12'; c.lineWidth = wOut; c.stroke();
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1);
    c.strokeStyle = color; c.lineWidth = wIn; c.stroke();
    var ang = Math.atan2(y1 - cy, x1 - cx);
    var ah = 56 * scale;
    var spread = 0.6;
    var tip = { x: x1 + Math.cos(ang) * ah * 0.16, y: y1 + Math.sin(ang) * ah * 0.16 };
    var p1 = { x: x1 - Math.cos(ang - spread) * ah, y: y1 - Math.sin(ang - spread) * ah };
    var p2 = { x: x1 - Math.cos(ang + spread) * ah, y: y1 - Math.sin(ang + spread) * ah };
    c.beginPath(); c.moveTo(tip.x, tip.y); c.lineTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.closePath();
    c.lineJoin = 'round';
    c.strokeStyle = '#0B0D12'; c.lineWidth = 20 * scale; c.stroke();
    c.fillStyle = color; c.fill();
    c.restore();
  }

  /* ───────────── 미리보기 크기 맞춤 ───────────── */
  function updateStageSize() {
    var stage = els.stage;
    if (!stage || !canvas) return;
    var maxW = Math.max(100, stage.clientWidth - 20);
    var mobile = window.innerWidth <= 980;
    var maxH = mobile
      ? Math.min(window.innerHeight * 0.36, 380)
      : Math.min(window.innerHeight - 280, 640);
    maxH = Math.max(150, maxH);
    var ratio = canvas.width / canvas.height;
    var dw = maxW, dh = maxW / ratio;
    if (dh > maxH) { dh = maxH; dw = maxH * ratio; }
    canvas.style.width = Math.round(dw) + 'px';
    canvas.style.height = Math.round(dh) + 'px';
  }

  /* ───────────── 로컬 저장 ───────────── */
  var saveTimer = null;
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveLast, 300);
  }
  function saveLast() {
    try { localStorage.setItem(KEY_LAST, JSON.stringify(state)); } catch (e) { /* 저장소 불가 시 조용히 무시 */ }
  }
  function loadRecent() {
    try {
      var raw = localStorage.getItem(KEY_RECENT);
      var arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (it) { return it && it.state && typeof it.id === 'string'; }).slice(0, 8);
    } catch (e) { return []; }
  }
  function makeThumb() {
    try {
      var W = canvas.width, H = canvas.height;
      var tw = state.ratio === 'short' ? 120 : 200;
      var th = Math.round(tw * H / W);
      var tc = document.createElement('canvas');
      tc.width = tw; tc.height = th;
      var tctx = tc.getContext('2d');
      tctx.drawImage(canvas, 0, 0, tw, th);
      return tc.toDataURL('image/jpeg', 0.72);
    } catch (e) { return ''; }
  }
  function addRecent() {
    var list = loadRecent();
    var snap = deep(state);
    if (list[0] && JSON.stringify(list[0].state) === JSON.stringify(snap)) return false;
    var item = { id: 'r' + Date.now() + '-' + Math.floor(Math.random() * 1000), at: Date.now(), state: snap, thumb: makeThumb() };
    list.unshift(item);
    var trimmed = list.slice(0, 8);
    while (trimmed.length) {
      try { localStorage.setItem(KEY_RECENT, JSON.stringify(trimmed)); break; }
      catch (e) { trimmed = trimmed.slice(0, -1); }
    }
    renderRecent();
    return true;
  }
  function fmtTime(at) {
    var d = new Date(at);
    function p(n) { return String(n).padStart(2, '0'); }
    return p(d.getMonth() + 1) + '/' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function renderRecent() {
    var list = loadRecent();
    var wrap = els.recentList;
    if (!wrap) return;
    wrap.innerHTML = '';
    els.recentEmpty.hidden = list.length > 0;
    els.clearRecentBtn.hidden = list.length === 0;
    list.forEach(function (item) {
      var st = sanitize(item.state);
      var row = document.createElement('div');
      row.className = 'recent-item';

      var openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'recent-open';
      openBtn.setAttribute('aria-label', '최근 작업 불러오기: ' + String(st.headline || st.badge || '무제').replace(/\n/g, ' '));
      if (item.thumb) {
        var img = document.createElement('img');
        img.src = item.thumb;
        img.alt = '';
        if (st.ratio === 'long') img.className = 'wide';
        openBtn.appendChild(img);
      }
      var meta = document.createElement('span');
      meta.className = 'recent-meta';
      var title = document.createElement('span');
      title.className = 'recent-title';
      title.textContent = String(st.headline || st.badge || '무제').replace(/\n/g, ' ').slice(0, 24) || '무제';
      var sub = document.createElement('span');
      sub.className = 'recent-sub';
      sub.textContent = (st.ratio === 'short' ? '9:16 쇼츠' : '16:9 롱폼') + ' · ' + fmtTime(item.at);
      meta.appendChild(title); meta.appendChild(sub);
      openBtn.appendChild(meta);
      openBtn.addEventListener('click', function () { openRecent(item); });

      var delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'recent-del';
      delBtn.textContent = '×';
      delBtn.setAttribute('aria-label', '최근 작업 삭제');
      delBtn.addEventListener('click', function () {
        var next = loadRecent().filter(function (x) { return x.id !== item.id; });
        try { localStorage.setItem(KEY_RECENT, JSON.stringify(next)); } catch (e) {}
        renderRecent();
        toast('최근 작업에서 지웠어요.');
      });

      row.appendChild(openBtn);
      row.appendChild(delBtn);
      wrap.appendChild(row);
    });
  }
  function openRecent(item) {
    state = sanitize(deep(item.state));
    if (state.photo) {
      setPhotoImg(state.photo);
    } else {
      photoImg = null;
    }
    syncUI();
    render();
    updateStageSize();
    scheduleSave();
    toast('작업을 불러왔어요.');
    var ed = $('editor');
    if (ed && window.scrollY > ed.offsetTop) window.scrollTo({ top: Math.max(0, ed.offsetTop - 64), behavior: 'smooth' });
  }

  /* ───────────── 사진 ───────────── */
  function setPhotoImg(src) {
    var img = new Image();
    img.onload = function () {
      photoImg = img;
      render();
    };
    img.onerror = function () { photoImg = null; render(); };
    img.src = src;
  }
  function storedPhotoFromImage(img) {
    try {
      var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
      var maxSide = 1000;
      var sc = Math.min(1, maxSide / Math.max(w, h));
      var cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
      var tc = document.createElement('canvas');
      tc.width = cw; tc.height = ch;
      var tc2 = tc.getContext('2d');
      tc2.fillStyle = '#0B0D12'; tc2.fillRect(0, 0, cw, ch);
      tc2.drawImage(img, 0, 0, cw, ch);
      return tc.toDataURL('image/jpeg', 0.82);
    } catch (e) { return null; }
  }
  function handlePhotoFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { toast('이미지 파일만 올릴 수 있어요 (JPG·PNG·WebP).'); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        photoImg = img;
        state.photo = storedPhotoFromImage(img);
        syncPhotoUI();
        requestRender();
        scheduleSave();
        toast('배경 사진을 불러왔어요. 어둡게 덮기·비네팅으로 글자를 또렷하게 맞춰 보세요.');
      };
      img.onerror = function () { toast('이 이미지는 열지 못했어요. 다른 사진을 골라 주세요.'); };
      img.src = String(reader.result);
    };
    reader.onerror = function () { toast('파일을 읽지 못했어요. 다시 시도해 주세요.'); };
    reader.readAsDataURL(file);
  }
  function syncPhotoUI() {
    if (els.removePhotoBtn) els.removePhotoBtn.hidden = !state.photo;
    qsa('.bg-btn').forEach(function (b) {
      var on = !state.photo && b.getAttribute('data-bg') === state.bg;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  /* ───────────── UI 구성 ───────────── */
  function buildPresets() {
    els.presets.innerHTML = '';
    PRESETS.forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'preset';
      b.setAttribute('data-preset', p.id);
      b.setAttribute('aria-pressed', 'false');
      var em = document.createElement('span');
      em.className = 'em'; em.setAttribute('aria-hidden', 'true'); em.textContent = p.emoji;
      var nm = document.createElement('span'); nm.textContent = p.name;
      b.appendChild(em); b.appendChild(nm);
      b.addEventListener('click', function () { applyPreset(p); });
      els.presets.appendChild(b);
    });
  }

  function buildSwatches() {
    els.accentSwatches.innerHTML = '';
    ACCENTS.forEach(function (a) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch';
      b.style.background = a.c;
      b.setAttribute('data-accent', a.c);
      b.setAttribute('aria-label', a.name + ' 강조색');
      b.setAttribute('title', a.name);
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () {
        state.accent = a.c;
        syncUI();
        requestRender();
        scheduleSave();
      });
      els.accentSwatches.appendChild(b);
    });
  }

  function bgCss(bg) {
    if (bg.type === 'radial') return 'radial-gradient(circle at 50% 40%, ' + bg.stops[0] + ' 0%, ' + bg.stops[1] + ' 58%, ' + bg.stops[2] + ' 100%)';
    return 'linear-gradient(160deg, ' + bg.stops[0] + ' 0%, ' + bg.stops[1] + ' 58%, ' + bg.stops[2] + ' 100%)';
  }

  function buildBgs() {
    els.bgGrid.innerHTML = '';
    BGS.forEach(function (bg) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'bg-btn';
      b.style.background = bgCss(bg);
      b.setAttribute('data-bg', bg.id);
      b.setAttribute('aria-label', bg.name + ' 배경');
      b.setAttribute('aria-pressed', 'false');
      b.textContent = bg.name;
      b.addEventListener('click', function () {
        state.bg = bg.id;
        state.photo = null;
        photoImg = null;
        syncPhotoUI();
        requestRender();
        scheduleSave();
      });
      els.bgGrid.appendChild(b);
    });
  }

  function applyPreset(p) {
    state.preset = p.id;
    state.badge = p.badge;
    state.headline = p.headline;
    state.highlight = p.highlight;
    state.sub = p.sub;
    state.accent = p.accent;
    state.bg = p.bg;
    state.photo = null;
    photoImg = null;
    state.stickers = Object.assign({ arrow: false, box: false, dday: false, shock: false }, p.stickers || {});
    if (p.id === 'health') state.ddayText = 'D-7';
    if (p.id === 'story') state.shockText = '충격';
    syncUI();
    render();
    updateStageSize();
    scheduleSave();
    toast('‘' + p.name + '’ 프리셋을 적용했어요.');
  }

  function applyRandomCopy() {
    var bank = COPY_BANK[state.preset] || COPY_BANK.money;
    var pick = bank[0];
    for (var i = 0; i < 6; i++) {
      var cand = bank[Math.floor(Math.random() * bank.length)];
      if (cand.headline !== state.headline) { pick = cand; break; }
    }
    state.badge = pick.badge;
    state.headline = pick.headline;
    state.highlight = pick.highlight;
    state.sub = pick.sub;
    syncUI();
    requestRender();
    scheduleSave();
    toast('새 카피를 넣었어요. 마음에 들면 PNG로 저장하세요!');
  }

  function syncUI() {
    qsa('[data-ratio]').forEach(function (b) {
      var on = b.getAttribute('data-ratio') === state.ratio;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    qsa('[data-preset]').forEach(function (b) {
      var on = b.getAttribute('data-preset') === state.preset;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    qsa('.swatch').forEach(function (b) {
      var on = b.getAttribute('data-accent') === state.accent;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    qsa('[data-font]').forEach(function (b) {
      var on = b.getAttribute('data-font') === state.font;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    qsa('[data-shadow]').forEach(function (b) {
      var on = Number(b.getAttribute('data-shadow')) === state.shadow;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    qsa('[data-sticker]').forEach(function (b) {
      var key = b.getAttribute('data-sticker');
      var on = !!state.stickers[key];
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    syncPhotoUI();

    if (els.badgeInput.value !== state.badge) els.badgeInput.value = state.badge;
    if (els.headlineInput.value !== state.headline) els.headlineInput.value = state.headline;
    if (els.highlightInput.value !== state.highlight) els.highlightInput.value = state.highlight;
    if (els.subInput.value !== state.sub) els.subInput.value = state.sub;
    if (els.ddayInput.value !== state.ddayText) els.ddayInput.value = state.ddayText;
    if (els.shockInput.value !== state.shockText) els.shockInput.value = state.shockText;

    els.fontScaleInput.value = state.fontScale;
    els.outlineInput.value = state.outline;
    els.scrimInput.value = state.scrim;
    els.vignetteStrengthInput.value = state.vignetteStrength;
    els.vignetteInput.checked = !!state.vignette;

    els.fontScaleVal.textContent = state.fontScale + '%';
    els.outlineVal.textContent = String(state.outline);
    els.scrimVal.textContent = state.scrim + '%';
    els.vignetteStrengthVal.textContent = state.vignetteStrength + '%';

    var R = RATIOS[state.ratio];
    els.sizeLabel.textContent = R.label;

    if (els.shareBtn) els.shareBtn.setAttribute('aria-label', '썸네일 이미지 공유하기');
  }

  /* ───────────── 렌더 예약 ───────────── */
  var rafPending = false;
  function requestRender() {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(function () {
      rafPending = false;
      render();
    });
  }

  /* ───────────── 저장·공유 ───────────── */
  function fileName() {
    var d = new Date();
    function p(n) { return String(n).padStart(2, '0'); }
    return 'shorts-thumbnail-' + (state.ratio === 'short' ? '9x16' : '16x9') + '-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '.png';
  }

  function canvasBlob() {
    return new Promise(function (resolve) {
      if (canvas.toBlob) canvas.toBlob(function (b) { resolve(b); }, 'image/png');
      else {
        try {
          var data = canvas.toDataURL('image/png');
          var bin = atob(data.split(',')[1]);
          var arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          resolve(new Blob([arr], { type: 'image/png' }));
        } catch (e) { resolve(null); }
      }
    });
  }

  async function ensureFonts() {
    if (document.fonts && document.fonts.load) {
      try {
        await Promise.all([
          document.fonts.load('700 100px Pretendard'),
          document.fonts.load('600 100px Pretendard'),
          document.fonts.load('900 100px Hahmlet'),
          document.fonts.load('700 100px Hahmlet'),
          document.fonts.ready
        ]);
      } catch (e) { /* 폰트 로드 실패 시 시스템 폰트로 대체 */ }
    }
  }

  async function downloadPng() {
    await ensureFonts();
    render();
    var blob = await canvasBlob();
    if (!blob) { toast('이미지를 만들지 못했어요. 다시 시도해 주세요.'); return; }
    addRecent();
    var name = fileName();
    try {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
      toast('고해상도 PNG 저장을 시작했어요 — ' + RATIOS[state.ratio].label.split(' · ')[0]);
    } catch (e) {
      toast('저장을 시작하지 못했어요. 브라우저를 새로고침한 뒤 다시 시도해 주세요.');
    }
  }

  async function sharePng() {
    await ensureFonts();
    render();
    var blob = await canvasBlob();
    if (!blob) { toast('이미지를 만들지 못했어요.'); return; }
    var file = null;
    try { file = new File([blob], fileName(), { type: 'image/png' }); } catch (e) { file = null; }
    try {
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        await navigator.share({ files: [file], title: '숏폼 썸네일', text: '숏폼 썸네일 데모로 만든 썸네일' });
        addRecent();
        toast('공유 시트를 열었어요.');
      } else if (navigator.share) {
        await navigator.share({ title: '숏폼 썸네일 데모 — 무료 쇼츠·롱폼 썸네일', text: '제목만 넣으면 3초 만에 시선 강탈 썸네일', url: location.href });
        toast('공유 시트를 열었어요.');
      } else {
        var copied = false;
        try { await navigator.clipboard.writeText(location.href); copied = true; } catch (e) { copied = false; }
        toast(copied
          ? '이 브라우저는 이미지 공유를 지원하지 않아 링크를 복사했어요. PNG 저장으로 이미지를 받아 주세요.'
          : '이 브라우저는 공유를 지원하지 않아요 — PNG 저장을 눌러 이미지를 받아 주세요.');
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      toast('공유를 열지 못했어요 — PNG 저장을 이용해 주세요.');
    }
  }

  var toastTimer = null;
  function toast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.classList.remove('is-on'); }, 2600);
  }

  /* ───────────── 이벤트 ───────────── */
  function bind() {
    qsa('[data-ratio]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.ratio = b.getAttribute('data-ratio');
        syncUI();
        render();
        updateStageSize();
        scheduleSave();
      });
    });
    qsa('[data-font]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.font = b.getAttribute('data-font');
        syncUI();
        requestRender();
        scheduleSave();
      });
    });
    qsa('[data-shadow]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.shadow = Number(b.getAttribute('data-shadow'));
        syncUI();
        requestRender();
        scheduleSave();
      });
    });
    qsa('[data-sticker]').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-sticker');
        state.stickers[key] = !state.stickers[key];
        syncUI();
        requestRender();
        scheduleSave();
      });
    });

    els.badgeInput.addEventListener('input', function () { state.badge = els.badgeInput.value; requestRender(); scheduleSave(); });
    els.headlineInput.addEventListener('input', function () { state.headline = els.headlineInput.value; requestRender(); scheduleSave(); });
    els.highlightInput.addEventListener('input', function () { state.highlight = els.highlightInput.value; requestRender(); scheduleSave(); });
    els.subInput.addEventListener('input', function () { state.sub = els.subInput.value; requestRender(); scheduleSave(); });
    els.ddayInput.addEventListener('input', function () { state.ddayText = els.ddayInput.value; requestRender(); scheduleSave(); });
    els.shockInput.addEventListener('input', function () { state.shockText = els.shockInput.value; requestRender(); scheduleSave(); });

    els.fontScaleInput.addEventListener('input', function () {
      state.fontScale = clamp(num(els.fontScaleInput.value, 100), 70, 130);
      els.fontScaleVal.textContent = state.fontScale + '%';
      requestRender(); scheduleSave();
    });
    els.outlineInput.addEventListener('input', function () {
      state.outline = clamp(num(els.outlineInput.value, 8), 0, 20);
      els.outlineVal.textContent = String(state.outline);
      requestRender(); scheduleSave();
    });
    els.scrimInput.addEventListener('input', function () {
      state.scrim = clamp(num(els.scrimInput.value, 22), 0, 70);
      els.scrimVal.textContent = state.scrim + '%';
      requestRender(); scheduleSave();
    });
    els.vignetteStrengthInput.addEventListener('input', function () {
      state.vignetteStrength = clamp(num(els.vignetteStrengthInput.value, 55), 10, 90);
      els.vignetteStrengthVal.textContent = state.vignetteStrength + '%';
      requestRender(); scheduleSave();
    });
    els.vignetteInput.addEventListener('change', function () {
      state.vignette = els.vignetteInput.checked;
      requestRender(); scheduleSave();
    });

    els.photoInput.addEventListener('change', function () {
      var f = els.photoInput.files && els.photoInput.files[0];
      handlePhotoFile(f);
      els.photoInput.value = '';
    });
    els.removePhotoBtn.addEventListener('click', function () {
      state.photo = null;
      photoImg = null;
      syncPhotoUI();
      requestRender(); scheduleSave();
      toast('배경 사진을 뺐어요.');
    });

    els.shuffleBtn.addEventListener('click', applyRandomCopy);
    els.downloadBtn.addEventListener('click', downloadPng);
    els.downloadBtnM.addEventListener('click', downloadPng);
    els.shareBtn.addEventListener('click', sharePng);
    els.shareBtnM.addEventListener('click', sharePng);
    els.saveWorkBtn.addEventListener('click', function () {
      render();
      var added = addRecent();
      toast(added ? '최근 작업에 저장했어요.' : '이미 최근 작업에 있는 그대로예요.');
    });
    els.clearRecentBtn.addEventListener('click', function () {
      try { localStorage.removeItem(KEY_RECENT); } catch (e) {}
      renderRecent();
      toast('최근 작업을 모두 지웠어요.');
    });

    window.addEventListener('resize', function () { updateStageSize(); });
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { updateStageSize(); });
      ro.observe(els.stage);
    }
  }

  /* ───────────── 시작 ───────────── */
  async function boot() {
    canvas = $('thumb');
    ctx = canvas.getContext('2d');
    els = {
      stage: $('stage'), sizeLabel: $('sizeLabel'),
      presets: $('presets'), shuffleBtn: $('shuffleBtn'),
      badgeInput: $('badgeInput'), headlineInput: $('headlineInput'), highlightInput: $('highlightInput'), subInput: $('subInput'),
      accentSwatches: $('accentSwatches'),
      fontScaleInput: $('fontScaleInput'), fontScaleVal: $('fontScaleVal'),
      outlineInput: $('outlineInput'), outlineVal: $('outlineVal'),
      photoInput: $('photoInput'), removePhotoBtn: $('removePhotoBtn'), bgGrid: $('bgGrid'),
      scrimInput: $('scrimInput'), scrimVal: $('scrimVal'),
      vignetteInput: $('vignetteInput'), vignetteStrengthInput: $('vignetteStrengthInput'), vignetteStrengthVal: $('vignetteStrengthVal'),
      ddayInput: $('ddayInput'), shockInput: $('shockInput'),
      recentList: $('recentList'), recentEmpty: $('recentEmpty'), clearRecentBtn: $('clearRecentBtn'),
      downloadBtn: $('downloadBtn'), downloadBtnM: $('downloadBtnM'),
      shareBtn: $('shareBtn'), shareBtnM: $('shareBtnM'), saveWorkBtn: $('saveWorkBtn'),
      toast: $('toast')
    };

    // 저장된 마지막 작업 복원
    try {
      var raw = localStorage.getItem(KEY_LAST);
      if (raw) {
        var obj = JSON.parse(raw);
        if (obj && typeof obj === 'object') state = sanitize(obj);
      }
    } catch (e) { state = defaultState(); }

    buildPresets();
    buildSwatches();
    buildBgs();
    syncUI();
    bind();
    render();
    updateStageSize();
    renderRecent();
    if (state.photo) setPhotoImg(state.photo);

    await ensureFonts();
    render();
    updateStageSize();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
