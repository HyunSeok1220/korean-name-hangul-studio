/*! 메뉴판 보정 데모 — 100% 브라우저 로컬 처리 (Canvas 2D)
 * 샘플 음식 사진 4종(Canvas 생성) · 업종별 프리셋 5종 · 밝기/대비/색온도/채도/선명도
 * 메뉴명·가격·뱃지 오버레이 · Before/After 비교 슬라이더 · 1080×1080 PNG 저장·공유
 * 광고 0 · 결제 0 · 제휴 0 · 서버 전송 0
 */
(function () {
  'use strict';

  var SIZE = 1080;
  var PREVIEW = 720;
  var TAU = Math.PI * 2;
  var STORE_KEY = 'menu_enh_v1_state';
  var SAMPLE_IDS = ['jjigae', 'latte', 'katsu', 'jjajang'];
  var SAMPLE_LABELS = { jjigae: '한식 찌개', latte: '카페 라떼·디저트', katsu: '일식 돈카츠', jjajang: '중식 짜장·짬뽕' };

  var PRESETS = {
    basic: { label: '기본', bright: 100, contrast: 100, warmth: 0, sat: 100, sharp: 10 },
    korean: { label: '한식 감칠맛', bright: 106, contrast: 112, warmth: 12, sat: 130, sharp: 30 },
    cafe: { label: '카페 감성', bright: 108, contrast: 98, warmth: 8, sat: 92, sharp: 8 },
    menu: { label: '선명한 메뉴판', bright: 104, contrast: 118, warmth: 4, sat: 118, sharp: 55 },
    night: { label: '야간 매장 보정', bright: 122, contrast: 112, warmth: 6, sat: 112, sharp: 35 }
  };
  var PRESET_ORDER = ['basic', 'korean', 'cafe', 'menu', 'night'];

  var BADGES = {
    none: null,
    best: { t: '대표메뉴', bg: '#B4453A' },
    'new': { t: 'NEW', bg: '#1E3A5F' },
    hot: { t: '인기', bg: '#A98448' }
  };
  var POS = ['bottom', 'top'];

  var DEFAULTS = {
    sample: 'jjigae', preset: 'basic',
    bright: 100, contrast: 100, warmth: 0, sat: 100, sharp: 10,
    name: '', price: '', badge: 'none', pos: 'bottom', overlay: true,
    compare: true, comparePos: 50
  };

  function deep(o) { return JSON.parse(JSON.stringify(o)); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function num(v, d) { var n = Number(v); return isFinite(n) ? n : d; }
  function $(id) { return document.getElementById(id); }
  function qsa(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  var state = deep(DEFAULTS);

  /* ───────────── 샘플 사진 (Canvas로 그리는 예시 이미지, 외부 요청 0) ───────────── */
  function rng(seed) {
    var s = (seed >>> 0) || 1;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function finishPhoto(c, seed) {
    var S = SIZE;
    var g = c.createRadialGradient(S / 2, S / 2, S * 0.36, S / 2, S / 2, S * 0.8);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,.24)');
    c.fillStyle = g; c.fillRect(0, 0, S, S);
    var r = rng(seed);
    for (var i = 0; i < 2800; i++) {
      c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)';
      c.fillRect(r() * S, r() * S, 1.4 + r() * 1.6, 1.4 + r() * 1.6);
    }
  }
  function steam(c, x0, y0, count, rise, spread, seed) {
    var r = rng(seed);
    c.save();
    try { if ('filter' in c) c.filter = 'blur(15px)'; } catch (e) {}
    for (var i = 0; i < count; i++) {
      var sx = x0 + (i - (count - 1) / 2) * spread + (r() - 0.5) * 26;
      var g = c.createLinearGradient(0, y0, 0, y0 - rise);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.45, 'rgba(255,255,255,.30)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      c.strokeStyle = g; c.lineWidth = 28 + r() * 16; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(sx, y0);
      c.bezierCurveTo(sx - 56, y0 - rise * 0.35, sx + 64, y0 - rise * 0.65, sx - 18 + (r() - 0.5) * 40, y0 - rise);
      c.stroke();
    }
    c.restore();
  }

  /* 1. 한식 찌개 (김치찌개 뚝배기 + 공기밥 + 반찬) */
  function sampleJjigae(c) {
    var S = SIZE, r = rng(101), i, x;
    var g = c.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, '#784b2a'); g.addColorStop(0.45, '#593621'); g.addColorStop(1, '#291710');
    c.fillStyle = g; c.fillRect(0, 0, S, S);
    for (i = 0; i < 80; i++) {
      c.strokeStyle = (i % 2 ? 'rgba(30,16,8,' : 'rgba(170,116,66,') + (0.05 + r() * 0.07) + ')';
      c.lineWidth = 1 + r() * 3;
      var gy = r() * S;
      c.beginPath(); c.moveTo(0, gy);
      for (x = 0; x <= S; x += 90) c.lineTo(x, gy + Math.sin(x / 140 + i) * 7 + (r() - 0.5) * 8);
      c.stroke();
    }
    g = c.createRadialGradient(210, 90, 30, 210, 90, 900);
    g.addColorStop(0, 'rgba(255,214,150,.34)'); g.addColorStop(1, 'rgba(255,214,150,0)');
    c.fillStyle = g; c.fillRect(0, 0, S, S);

    /* 천 냅킨 (오른쪽 아래) */
    c.save(); c.translate(884, 906); c.rotate(-0.14);
    c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 36; c.shadowOffsetY = 14;
    c.fillStyle = '#efe6d2'; rr(c, -190, -140, 380, 280, 16); c.fill();
    c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.strokeStyle = 'rgba(170,60,45,.30)'; c.lineWidth = 8;
    for (i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-176, i * 52); c.lineTo(176, i * 52); c.stroke(); }
    c.restore();

    /* 공기밥 (오른쪽 위) */
    (function () {
      var bx = 838, by = 212, R = 150;
      c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 42; c.shadowOffsetY = 18;
      c.fillStyle = '#e9eef4'; c.beginPath(); c.arc(bx, by, R, 0, TAU); c.fill(); c.restore();
      c.strokeStyle = '#2b4f7c'; c.lineWidth = 14; c.beginPath(); c.arc(bx, by, R - 18, 0, TAU); c.stroke();
      c.strokeStyle = 'rgba(43,79,124,.45)'; c.lineWidth = 4; c.beginPath(); c.arc(bx, by, R - 34, 0, TAU); c.stroke();
      var rg = c.createRadialGradient(bx - 30, by - 34, 10, bx, by, R - 42);
      rg.addColorStop(0, '#fffdf6'); rg.addColorStop(0.7, '#f6f0e2'); rg.addColorStop(1, '#ddd2bc');
      c.fillStyle = rg; c.beginPath(); c.arc(bx, by, R - 42, 0, TAU); c.fill();
      for (i = 0; i < 70; i++) {
        var ang = r() * TAU, rad = r() * (R - 56);
        c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.6)' : 'rgba(190,175,148,.35)';
        c.beginPath(); c.ellipse(bx + Math.cos(ang) * rad, by + Math.sin(ang) * rad, 5 + r() * 4, 2.2 + r() * 1.5, r() * Math.PI, 0, TAU); c.fill();
      }
      for (i = 0; i < 16; i++) {
        var an = r() * TAU, rd = r() * (R - 70);
        c.fillStyle = '#1e1a16'; c.beginPath(); c.ellipse(bx + Math.cos(an) * rd, by + Math.sin(an) * rd, 4.5, 2.8, r() * Math.PI, 0, TAU); c.fill();
      }
    })();

    /* 반찬 1: 김치 접시 (왼쪽 위) */
    (function () {
      var px = 168, py = 196, R = 122;
      c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 36; c.shadowOffsetY = 14;
      c.fillStyle = '#f4f1ea'; c.beginPath(); c.ellipse(px, py, R, R * 0.9, 0, 0, TAU); c.fill(); c.restore();
      c.strokeStyle = 'rgba(30,58,95,.35)'; c.lineWidth = 5; c.beginPath(); c.ellipse(px, py, R - 16, R * 0.9 - 16, 0, 0, TAU); c.stroke();
      for (i = 0; i < 7; i++) {
        var a2 = r() * TAU, d2 = r() * 54;
        c.save(); c.translate(px + Math.cos(a2) * d2, py + Math.sin(a2) * d2 * 0.85); c.rotate(r() * Math.PI);
        var kg = c.createLinearGradient(-40, -18, 40, 18); kg.addColorStop(0, '#f0693a'); kg.addColorStop(0.5, '#d13a1e'); kg.addColorStop(1, '#9e2312');
        c.fillStyle = kg; rr(c, -40, -18, 80, 36, 10); c.fill();
        c.fillStyle = 'rgba(255,180,120,.35)'; rr(c, -30, -10, 34, 7, 4); c.fill();
        c.restore();
      }
    })();

    /* 반찬 2: 콩나물 무침 (왼쪽 아래) */
    (function () {
      var px = 150, py = 764, R = 112;
      c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 34; c.shadowOffsetY = 12;
      c.fillStyle = '#f4f1ea'; c.beginPath(); c.ellipse(px, py, R, R * 0.9, 0, 0, TAU); c.fill(); c.restore();
      c.strokeStyle = 'rgba(30,58,95,.35)'; c.lineWidth = 5; c.beginPath(); c.ellipse(px, py, R - 14, R * 0.9 - 14, 0, 0, TAU); c.stroke();
      for (i = 0; i < 46; i++) {
        var aa = r() * TAU, dd = r() * 66;
        c.save(); c.translate(px + Math.cos(aa) * dd * 0.8, py + Math.sin(aa) * dd * 0.7); c.rotate(r() * Math.PI);
        c.strokeStyle = r() < 0.5 ? '#f3ead0' : '#e2d4ae'; c.lineWidth = 6; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-26, 0); c.quadraticCurveTo(0, (r() - 0.5) * 16, 26, (r() - 0.5) * 8); c.stroke();
        if (r() < 0.5) { c.fillStyle = '#e9c84e'; c.beginPath(); c.arc(-28, 0, 5.5, 0, TAU); c.fill(); }
        c.restore();
      }
    })();

    /* 뚝배기 그림자 + 몸통 */
    var px = 540, py = 652, R = 306;
    c.save(); c.shadowColor = 'rgba(0,0,0,.65)'; c.shadowBlur = 60; c.shadowOffsetY = 26;
    c.fillStyle = 'rgba(10,8,6,.85)'; c.beginPath(); c.ellipse(540, 712, 296, 288, 0, 0, TAU); c.fill(); c.restore();

    var pg = c.createRadialGradient(px - 120, py - 140, 30, px, py, R);
    pg.addColorStop(0, '#4b4b52'); pg.addColorStop(0.55, '#26262b'); pg.addColorStop(1, '#0c0c0f');
    c.fillStyle = pg; c.beginPath(); c.arc(px, py, R, 0, TAU); c.fill();
    c.strokeStyle = '#5a5a63'; c.lineWidth = 20; c.beginPath(); c.arc(px, py, R - 28, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 5; c.beginPath(); c.arc(px, py, R - 38, Math.PI * 1.02, Math.PI * 1.46); c.stroke();
    c.fillStyle = '#141418'; c.beginPath(); c.arc(px, py, R - 48, 0, TAU); c.fill();

    var BR = R - 58;
    c.save(); c.beginPath(); c.arc(px, py, BR, 0, TAU); c.clip();
    var bg = c.createRadialGradient(px - 90, py - 100, 20, px, py, BR);
    bg.addColorStop(0, '#f4753f'); bg.addColorStop(0.42, '#d7471f'); bg.addColorStop(0.8, '#a12a12'); bg.addColorStop(1, '#681508');
    c.fillStyle = bg; c.fillRect(px - BR, py - BR, BR * 2, BR * 2);
    for (i = 0; i < 16; i++) {
      var oa = r() * TAU, od = r() * (BR - 40);
      c.fillStyle = 'rgba(255,180,110,' + (0.08 + r() * 0.10) + ')';
      c.beginPath(); c.ellipse(px + Math.cos(oa) * od, py + Math.sin(oa) * od, 18 + r() * 34, 8 + r() * 14, r() * Math.PI, 0, TAU); c.fill();
    }
    for (i = 0; i < 11; i++) {
      var ka = r() * TAU, kd = r() * (BR - 70);
      c.save(); c.translate(px + Math.cos(ka) * kd, py + Math.sin(ka) * kd); c.rotate(r() * Math.PI);
      var kw = 70 + r() * 46, kh = 34 + r() * 22;
      var kg2 = c.createLinearGradient(-kw / 2, -kh / 2, kw / 2, kh / 2);
      kg2.addColorStop(0, '#f27b45'); kg2.addColorStop(0.55, '#d43d20'); kg2.addColorStop(1, '#a02413');
      c.shadowColor = 'rgba(60,10,5,.5)'; c.shadowBlur = 10; c.shadowOffsetY = 4;
      c.fillStyle = kg2; rr(c, -kw / 2, -kh / 2, kw, kh, 12); c.fill(); c.shadowColor = 'transparent';
      c.fillStyle = 'rgba(255,196,140,.4)'; rr(c, -kw / 2 + 10, -kh / 2 + 7, kw * 0.42, 7, 4); c.fill();
      c.restore();
    }
    for (i = 0; i < 8; i++) {
      var ta = r() * TAU, td = r() * (BR - 90);
      c.save(); c.translate(px + Math.cos(ta) * td, py + Math.sin(ta) * td); c.rotate((r() - 0.5) * 0.9);
      var ts = 54 + r() * 14;
      c.shadowColor = 'rgba(70,20,5,.55)'; c.shadowBlur = 10; c.shadowOffsetY = 5;
      var tg = c.createLinearGradient(0, -ts / 2, ts, ts / 2); tg.addColorStop(0, '#fdf7e4'); tg.addColorStop(1, '#dccba6');
      c.fillStyle = tg; rr(c, -ts / 2, -ts / 2, ts, ts, 10); c.fill(); c.shadowColor = 'transparent';
      c.fillStyle = 'rgba(255,255,255,.55)'; rr(c, -ts / 2 + 6, -ts / 2 + 6, ts * 0.4, 7, 4); c.fill();
      c.restore();
    }
    for (i = 0; i < 16; i++) {
      var ga = r() * TAU, gd = r() * (BR - 40);
      c.strokeStyle = r() < 0.5 ? '#8cc552' : '#67a53c'; c.lineWidth = 7;
      c.beginPath(); c.ellipse(px + Math.cos(ga) * gd, py + Math.sin(ga) * gd, 13 + r() * 7, 9 + r() * 5, r() * Math.PI, 0, TAU); c.stroke();
    }
    for (i = 0; i < 6; i++) {
      var ca = r() * TAU, cd = r() * (BR - 50);
      c.strokeStyle = '#e5401f'; c.lineWidth = 6;
      c.beginPath(); c.arc(px + Math.cos(ca) * cd, py + Math.sin(ca) * cd, 12 + r() * 8, 0, TAU); c.stroke();
    }
    for (i = 0; i < 40; i++) {
      var sa = r() * TAU, sd = r() * (BR - 30);
      c.fillStyle = r() < 0.6 ? 'rgba(250,235,200,.9)' : '#f7f1de';
      c.beginPath(); c.ellipse(px + Math.cos(sa) * sd, py + Math.sin(sa) * sd, 3.6, 2.2, r() * Math.PI, 0, TAU); c.fill();
    }
    c.restore();

    steam(c, px, py - 110, 5, 300, 76, 71);

    /* 숟가락 + 젓가락 (냅킨 위) */
    c.save(); c.translate(850, 872); c.rotate(-0.62);
    c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 12; c.shadowOffsetY = 6;
    var sg2 = c.createLinearGradient(-10, -160, 10, 10); sg2.addColorStop(0, '#d9dde2'); sg2.addColorStop(0.5, '#f4f6f8'); sg2.addColorStop(1, '#9aa0a8');
    c.fillStyle = sg2; rr(c, -14, -170, 28, 170, 12); c.fill();
    c.beginPath(); c.ellipse(0, 30, 42, 58, 0, 0, TAU); c.fill();
    c.shadowColor = 'transparent';
    c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(-8, 12, 12, 26, 0.3, 0, TAU); c.fill();
    c.restore();
    c.save(); c.translate(792, 902); c.rotate(-0.5);
    for (i = 0; i < 2; i++) {
      c.fillStyle = i ? '#3b2414' : '#4a2d1a';
      c.shadowColor = 'rgba(0,0,0,.4)'; c.shadowBlur = 10; c.shadowOffsetY = 5;
      rr(c, -6 + i * 20, -230, 9, 360, 4); c.fill();
    }
    c.restore();

    finishPhoto(c, 202);
  }

  /* 2. 카페 라떼·디저트 (탑뷰) */
  function sampleLatte(c) {
    var S = SIZE, r = rng(202), i, x;
    var g = c.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, '#f3e9d7'); g.addColorStop(0.5, '#e3d4bd'); g.addColorStop(1, '#c9b596');
    c.fillStyle = g; c.fillRect(0, 0, S, S);
    for (i = 0; i < 70; i++) {
      c.strokeStyle = 'rgba(140,110,70,' + (0.03 + r() * 0.05) + ')';
      c.lineWidth = 1 + r() * 2.5;
      var gy = r() * S;
      c.beginPath(); c.moveTo(0, gy);
      for (x = 0; x <= S; x += 110) c.lineTo(x, gy + Math.sin(x / 160 + i) * 5);
      c.stroke();
    }
    g = c.createRadialGradient(140, 80, 20, 140, 80, 950);
    g.addColorStop(0, 'rgba(255,250,235,.55)'); g.addColorStop(1, 'rgba(255,250,235,0)');
    c.fillStyle = g; c.fillRect(0, 0, S, S);
    for (i = 0; i < 12; i++) {
      var bx = r() * S, by = r() * S * 0.5, br = 40 + r() * 120;
      c.fillStyle = 'rgba(255,236,200,' + (0.10 + r() * 0.10) + ')';
      c.beginPath(); c.arc(bx, by, br, 0, TAU); c.fill();
    }

    /* 린넨 냅킨 (왼쪽 아래) */
    c.save(); c.translate(360, 706); c.rotate(0.16);
    c.shadowColor = 'rgba(90,70,40,.4)'; c.shadowBlur = 24; c.shadowOffsetY = 10;
    c.fillStyle = '#f3ede0'; rr(c, -240, -230, 480, 460, 8); c.fill();
    c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(200,170,120,.55)'; c.lineWidth = 5; rr(c, -214, -204, 428, 408, 4); c.stroke();
    c.restore();

    /* 커피콩 (왼쪽 위) */
    for (i = 0; i < 7; i++) {
      var kx = 120 + r() * 190, ky = 110 + r() * 150, kr = r() * Math.PI;
      c.save(); c.translate(kx, ky); c.rotate(kr);
      c.shadowColor = 'rgba(70,40,20,.45)'; c.shadowBlur = 10; c.shadowOffsetY = 5;
      var kg = c.createRadialGradient(-6, -5, 3, 0, 0, 28);
      kg.addColorStop(0, '#6b4025'); kg.addColorStop(1, '#2f1a0d');
      c.fillStyle = kg; c.beginPath(); c.ellipse(0, 0, 27, 19, 0, 0, TAU); c.fill();
      c.shadowColor = 'transparent';
      c.strokeStyle = '#1d0f07'; c.lineWidth = 3.5; c.beginPath();
      c.moveTo(-16, 0); c.bezierCurveTo(-6, -8, 6, 8, 16, 0); c.stroke();
      c.restore();
    }

    /* 접시 + 컵 + 라떼아트 */
    var sx = 520, sy = 592;
    c.save(); c.shadowColor = 'rgba(70,50,30,.55)'; c.shadowBlur = 48; c.shadowOffsetY = 20;
    var sg = c.createRadialGradient(sx - 120, sy - 140, 40, sx, sy, 310);
    sg.addColorStop(0, '#ffffff'); sg.addColorStop(0.7, '#f4efe6'); sg.addColorStop(1, '#d8cfbf');
    c.fillStyle = sg; c.beginPath(); c.arc(sx, sy, 300, 0, TAU); c.fill(); c.restore();
    c.strokeStyle = 'rgba(160,140,110,.45)'; c.lineWidth = 5; c.beginPath(); c.arc(sx, sy, 268, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(160,140,110,.25)'; c.lineWidth = 3; c.beginPath(); c.arc(sx, sy, 236, 0, TAU); c.stroke();

    /* 스푼 (접시 위) */
    c.save(); c.translate(756, 722); c.rotate(-0.5);
    var sg2 = c.createLinearGradient(0, -60, 0, 120); sg2.addColorStop(0, '#f6f7f8'); sg2.addColorStop(1, '#9fa6ad');
    c.shadowColor = 'rgba(60,40,20,.45)'; c.shadowBlur = 14; c.shadowOffsetY = 8;
    c.fillStyle = sg2; c.beginPath(); c.ellipse(0, 60, 34, 48, 0, 0, TAU); c.fill();
    rr(c, -9, -140, 18, 160, 8); c.fill();
    c.restore();

    /* 컵 */
    c.save(); c.shadowColor = 'rgba(70,50,30,.45)'; c.shadowBlur = 30; c.shadowOffsetY = 12;
    c.fillStyle = '#fbf9f4'; c.beginPath(); c.arc(sx, sy, 208, 0, TAU); c.fill(); c.restore();
    c.strokeStyle = '#e2d8c8'; c.lineWidth = 12; c.beginPath(); c.arc(sx, sy, 204, 0, TAU); c.stroke();

    var cx = sx, cy = sy, CR = 176;
    c.save(); c.beginPath(); c.arc(cx, cy, CR, 0, TAU); c.clip();
    var cg = c.createRadialGradient(cx - 50, cy - 60, 20, cx, cy, CR);
    cg.addColorStop(0, '#d9a56e'); cg.addColorStop(0.55, '#a56c38'); cg.addColorStop(1, '#6d401d');
    c.fillStyle = cg; c.fillRect(cx - CR, cy - CR, CR * 2, CR * 2);
    for (i = 0; i < 5; i++) {
      c.strokeStyle = 'rgba(232,190,140,' + (0.26 - i * 0.03) + ')'; c.lineWidth = 12;
      c.beginPath(); c.arc(cx, cy, CR - 18 - i * 14, 0.2 + i, 0.2 + i + 2.4); c.stroke();
    }
    try { if ('filter' in c) c.filter = 'blur(1.2px)'; } catch (e) {}
    c.fillStyle = 'rgba(252,246,236,.92)';
    c.beginPath(); c.moveTo(cx - 8, cy + 122); c.quadraticCurveTo(cx - 2, cy + 40, cx, cy - 90); c.quadraticCurveTo(cx + 6, cy + 40, cx + 10, cy + 122); c.closePath(); c.fill();
    for (i = 0; i < 6; i++) {
      var ly = cy + 94 - i * 32, lw = 94 - i * 11;
      c.beginPath(); c.moveTo(cx - 2, ly);
      c.bezierCurveTo(cx - lw * 0.5, ly - 34, cx - lw, ly - 20, cx - lw, ly + 6);
      c.bezierCurveTo(cx - lw * 0.7, ly + 24, cx - lw * 0.3, ly + 18, cx - 2, ly + 10);
      c.closePath(); c.fill();
      c.beginPath(); c.moveTo(cx + 2, ly);
      c.bezierCurveTo(cx + lw * 0.5, ly - 34, cx + lw, ly - 20, cx + lw, ly + 6);
      c.bezierCurveTo(cx + lw * 0.7, ly + 24, cx + lw * 0.3, ly + 18, cx + 2, ly + 10);
      c.closePath(); c.fill();
    }
    c.beginPath(); c.ellipse(cx, cy - 106, 16, 22, 0, 0, TAU); c.fill();
    try { if ('filter' in c) c.filter = 'none'; } catch (e) {}
    c.strokeStyle = 'rgba(245,228,205,.4)'; c.lineWidth = 10; c.beginPath(); c.arc(cx, cy, CR - 10, 0, TAU); c.stroke();
    c.restore();

    /* 크루아상 접시 (오른쪽 위) */
    (function () {
      var px2 = 852, py2 = 236;
      c.save(); c.shadowColor = 'rgba(70,50,30,.5)'; c.shadowBlur = 36; c.shadowOffsetY = 14;
      c.fillStyle = '#faf6ef'; c.beginPath(); c.arc(px2, py2, 158, 0, TAU); c.fill(); c.restore();
      c.strokeStyle = 'rgba(160,140,110,.35)'; c.lineWidth = 4; c.beginPath(); c.arc(px2, py2, 140, 0, TAU); c.stroke();
      var segs = 7;
      for (i = 0; i < segs; i++) {
        var t = i / (segs - 1);
        var ang = Math.PI * 0.08 + t * Math.PI * 0.84;
        var rad = 88;
        var x2 = px2 + Math.cos(ang) * rad * 0.92, y2 = py2 + Math.sin(ang) * rad * 0.62 + 12;
        var sz = 1 - Math.abs(t - 0.5) * 0.9;
        c.save(); c.translate(x2, y2); c.rotate(ang + Math.PI / 2);
        c.shadowColor = 'rgba(80,40,10,.45)'; c.shadowBlur = 10; c.shadowOffsetY = 4;
        var kg2 = c.createRadialGradient(-8, -8, 4, 0, 0, 42);
        kg2.addColorStop(0, '#f3c679'); kg2.addColorStop(0.55, '#d99a4c'); kg2.addColorStop(1, '#9c6226');
        c.fillStyle = kg2; c.beginPath(); c.ellipse(0, 0, 40 * sz + 12, 26 * sz + 8, 0, 0, TAU); c.fill();
        c.shadowColor = 'transparent';
        c.strokeStyle = 'rgba(120,70,24,.5)'; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 30 * sz + 8, 17 * sz + 4, 0, 0, TAU); c.stroke();
        c.restore();
      }
      for (i = 0; i < 26; i++) {
        c.fillStyle = 'rgba(255,255,255,.65)';
        c.beginPath(); c.arc(px2 - 60 + r() * 120, py2 - 30 + r() * 70, 1.6 + r() * 2.2, 0, TAU); c.fill();
      }
    })();

    /* 딸기 케이크 접시 (왼쪽 아래) */
    (function () {
      var cx3 = 218, cy3 = 866;
      c.save(); c.shadowColor = 'rgba(70,50,30,.5)'; c.shadowBlur = 34; c.shadowOffsetY = 14;
      c.fillStyle = '#faf6ef'; c.beginPath(); c.arc(cx3, cy3, 150, 0, TAU); c.fill(); c.restore();
      c.strokeStyle = 'rgba(160,140,110,.35)'; c.lineWidth = 4; c.beginPath(); c.arc(cx3, cy3, 132, 0, TAU); c.stroke();
      c.save(); c.translate(cx3, cy3 - 4); c.rotate(-0.10);
      c.shadowColor = 'rgba(60,30,20,.45)'; c.shadowBlur = 16; c.shadowOffsetY = 8;
      for (i = 0; i < 3; i++) {
        c.fillStyle = '#e7c588'; rr(c, -94, -54 + i * 44, 188, 44, 8); c.fill();
        c.fillStyle = 'rgba(150,100,40,.35)'; rr(c, -94, -54 + i * 44, 188, 7, 4); c.fill();
        if (i < 2) { c.fillStyle = '#fff6e8'; rr(c, -94, -14 + i * 44, 188, 12, 4); c.fill(); }
      }
      c.shadowColor = 'transparent';
      for (i = 0; i < 5; i++) {
        c.fillStyle = '#d63e4a'; c.beginPath(); c.ellipse(-68 + i * 34, 36, 12, 8, 0, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,150,150,.5)'; c.beginPath(); c.ellipse(-70 + i * 34, 34, 4, 3, 0, 0, TAU); c.fill();
      }
      c.fillStyle = '#fff8ee'; rr(c, -96, -66, 192, 20, 9); c.fill();
      c.fillStyle = '#d63e4a'; c.beginPath(); c.moveTo(-10, -40); c.bezierCurveTo(-30, -80, 20, -108, 47, -104); c.bezierCurveTo(54, -70, 25, -44, -10, -40); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,170,170,.55)'; c.beginPath(); c.ellipse(8, -84, 9, 16, 0.5, 0, TAU); c.fill();
      c.fillStyle = '#4f9a3f'; c.beginPath(); c.ellipse(46, -106, 16, 7, 0.3, 0, TAU); c.fill();
      c.restore();
    })();

    finishPhoto(c, 303);
  }

  /* 3. 일식 돈카츠 (나무 도시락 판 + 양배추 채 + 밥 + 된장국) */
  function sampleKatsu(c) {
    var S = SIZE, r = rng(303), i, x;
    var g = c.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, '#3a2c22'); g.addColorStop(0.5, '#241a14'); g.addColorStop(1, '#120d0a');
    c.fillStyle = g; c.fillRect(0, 0, S, S);
    for (i = 0; i < 60; i++) {
      c.strokeStyle = 'rgba(0,0,0,' + (0.08 + r() * 0.1) + ')';
      c.lineWidth = 1 + r() * 2;
      var gy = r() * S;
      c.beginPath(); c.moveTo(0, gy); c.lineTo(S, gy + (r() - 0.5) * 10); c.stroke();
    }
    g = c.createRadialGradient(240, 60, 20, 240, 60, 820);
    g.addColorStop(0, 'rgba(255,220,170,.22)'); g.addColorStop(1, 'rgba(255,220,170,0)');
    c.fillStyle = g; c.fillRect(0, 0, S, S);

    /* 된장국 (위 가운데) */
    (function () {
      var mx = 590, my = 152, MR = 116;
      c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 32; c.shadowOffsetY = 12;
      var mg = c.createRadialGradient(mx - 40, my - 40, 10, mx, my, MR); mg.addColorStop(0, '#8a2a1c'); mg.addColorStop(1, '#3c110b');
      c.fillStyle = mg; c.beginPath(); c.arc(mx, my, MR, 0, TAU); c.fill(); c.restore();
      c.fillStyle = '#c4873f'; c.beginPath(); c.arc(mx, my, MR - 22, 0, TAU); c.fill();
      c.fillStyle = 'rgba(230,180,110,.5)'; c.beginPath(); c.ellipse(mx - 20, my - 16, 42, 20, 0.4, 0, TAU); c.fill();
      for (i = 0; i < 4; i++) {
        c.fillStyle = '#f8f0d8'; c.save(); c.translate(mx - 44 + i * 30 + (r() - 0.5) * 8, my - 8 + (r() - 0.5) * 28); c.rotate(r());
        rr(c, -12, -12, 24, 24, 4); c.fill(); c.restore();
      }
      for (i = 0; i < 7; i++) { c.strokeStyle = '#6fae43'; c.lineWidth = 5; c.beginPath(); c.arc(mx - 40 + r() * 80, my - 30 + r() * 60, 7, 0, TAU); c.stroke(); }
    })();

    /* 공기밥 (왼쪽 위) */
    (function () {
      var rx = 186, ry = 186, RR = 144;
      c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 36; c.shadowOffsetY = 14;
      var rg = c.createRadialGradient(rx - 50, ry - 50, 10, rx, ry, RR); rg.addColorStop(0, '#33302e'); rg.addColorStop(1, '#0d0b0a');
      c.fillStyle = rg; c.beginPath(); c.arc(rx, ry, RR, 0, TAU); c.fill(); c.restore();
      c.strokeStyle = 'rgba(180,69,58,.8)'; c.lineWidth = 8; c.beginPath(); c.arc(rx, ry, RR - 14, 0, TAU); c.stroke();
      var rrg = c.createRadialGradient(rx - 30, ry - 34, 10, rx, ry, RR - 30); rrg.addColorStop(0, '#fffdf6'); rrg.addColorStop(0.75, '#f3edde'); rrg.addColorStop(1, '#d6cbb4');
      c.fillStyle = rrg; c.beginPath(); c.arc(rx, ry, RR - 30, 0, TAU); c.fill();
      for (i = 0; i < 60; i++) {
        var a = r() * TAU, d = r() * (RR - 50);
        c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.55)' : 'rgba(185,170,140,.32)';
        c.beginPath(); c.ellipse(rx + Math.cos(a) * d, ry + Math.sin(a) * d, 5 + r() * 3, 2 + r(), r() * Math.PI, 0, TAU); c.fill();
      }
      for (i = 0; i < 12; i++) {
        var a2 = r() * TAU, d2 = r() * (RR - 64);
        c.fillStyle = '#181512'; c.beginPath(); c.ellipse(rx + Math.cos(a2) * d2, ry + Math.sin(a2) * d2, 4.5, 2.6, r() * Math.PI, 0, TAU); c.fill();
      }
    })();

    /* 소스 접시 (오른쪽 위) */
    (function () {
      var dx = 936, dy = 246, DR = 92;
      c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 28; c.shadowOffsetY = 10;
      c.fillStyle = '#f3efe6'; c.beginPath(); c.arc(dx, dy, DR, 0, TAU); c.fill(); c.restore();
      c.strokeStyle = 'rgba(30,58,95,.4)'; c.lineWidth = 5; c.beginPath(); c.arc(dx, dy, DR - 10, 0, TAU); c.stroke();
      var dg = c.createRadialGradient(dx - 20, dy - 20, 5, dx, dy, DR - 24);
      dg.addColorStop(0, '#4a2c17'); dg.addColorStop(1, '#1c0f07');
      c.fillStyle = dg; c.beginPath(); c.arc(dx, dy, DR - 24, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,230,190,.35)'; c.beginPath(); c.ellipse(dx - 18, dy - 18, 22, 10, 0.5, 0, TAU); c.fill();
      for (i = 0; i < 10; i++) { c.fillStyle = '#f5e7c8'; c.beginPath(); c.ellipse(dx - 30 + r() * 60, dy - 24 + r() * 48, 3, 1.8, r() * Math.PI, 0, TAU); c.fill(); }
    })();

    /* 나무 판 */
    c.save(); c.translate(540, 660); c.rotate(-0.02);
    c.shadowColor = 'rgba(0,0,0,.65)'; c.shadowBlur = 50; c.shadowOffsetY = 22;
    var bg2 = c.createLinearGradient(0, -280, 0, 280);
    bg2.addColorStop(0, '#b98b53'); bg2.addColorStop(0.5, '#a2733f'); bg2.addColorStop(1, '#7a5228');
    c.fillStyle = bg2; rr(c, -420, -270, 840, 540, 30); c.fill();
    c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(255,225,170,.25)'; c.lineWidth = 4; rr(c, -412, -262, 824, 524, 24); c.stroke();
    for (i = 0; i < 46; i++) {
      c.strokeStyle = 'rgba(70,40,15,' + (0.05 + r() * 0.08) + ')'; c.lineWidth = 1 + r() * 2.5;
      var ly2 = -256 + r() * 512;
      c.beginPath(); c.moveTo(-410, ly2);
      for (x = -410; x <= 410; x += 70) c.lineTo(x, ly2 + Math.sin(x / 90 + i) * 4);
      c.stroke();
    }
    c.restore();

    /* 양배추 채 (판 오른쪽) */
    c.save();
    c.fillStyle = 'rgba(50,28,8,.45)'; c.beginPath(); c.ellipse(792, 684, 186, 112, 0, 0, TAU); c.fill();
    c.restore();
    for (i = 0; i < 150; i++) {
      var ang = r() * TAU, dist = Math.pow(r(), 0.6) * 176;
      var x3 = 792 + Math.cos(ang) * dist * 1.05, y3 = 608 + Math.sin(ang) * dist * 0.72;
      c.strokeStyle = ['#f6f8ea', '#e4edc8', '#cfdca8', '#ffffff', '#bccf93'][Math.floor(r() * 5)];
      c.lineWidth = 5 + r() * 3; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x3, y3);
      var dir = ang + (r() - 0.5) * 1.6;
      c.quadraticCurveTo(x3 + Math.cos(dir) * 40, y3 + Math.sin(dir) * 26 - 14, x3 + Math.cos(dir) * 80 * (0.5 + r()), y3 + Math.sin(dir) * 46 * (0.5 + r()) - 22);
      c.stroke();
    }

    /* 돈카츠 6조각 (왼쪽 → 오른쪽으로 겹치듯) */
    for (i = 5; i >= 0; i--) {
      var sxx = 236 + i * 84, syy = 600 + i * 20;
      c.save(); c.translate(sxx, syy); c.rotate(-0.32 + i * 0.02);
      var w = 132, h = 108, k, bx2, by2;
      c.shadowColor = 'rgba(40,20,5,.55)'; c.shadowBlur = 16; c.shadowOffsetY = 8;
      var kg3 = c.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      kg3.addColorStop(0, '#eab96a'); kg3.addColorStop(0.5, '#cf9344'); kg3.addColorStop(1, '#9a6426');
      c.fillStyle = kg3; rr(c, -w / 2, -h / 2, w, h, 20); c.fill();
      c.shadowColor = 'transparent';
      for (k = 0; k < 46; k++) {
        bx2 = (r() - 0.5) * (w - 10); by2 = (r() - 0.5) * (h - 10);
        if (Math.abs(bx2) < w / 2 - 22 && Math.abs(by2) < h / 2 - 22) continue;
        c.fillStyle = ['#8a5a1f', '#f5d492', '#b9803a', '#f9e7c2'][Math.floor(r() * 4)];
        c.beginPath(); c.arc(bx2, by2, 1.6 + r() * 3.2, 0, TAU); c.fill();
      }
      var ig = c.createLinearGradient(-40, -30, 40, 30);
      ig.addColorStop(0, '#f2b6ae'); ig.addColorStop(0.55, '#dd8b86'); ig.addColorStop(1, '#b96a67');
      c.fillStyle = ig; rr(c, -w / 2 + 26, -h / 2 + 26, w - 52, h - 52, 10); c.fill();
      c.strokeStyle = 'rgba(250,236,224,.9)'; c.lineWidth = 8; rr(c, -w / 2 + 23, -h / 2 + 23, w - 46, h - 46, 9); c.stroke();
      c.strokeStyle = 'rgba(112,66,24,.55)'; c.lineWidth = 3; rr(c, -w / 2 + 27, -h / 2 + 27, w - 54, h - 54, 8); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.26)'; c.beginPath(); c.ellipse(-12, -10, 20, 8, 0.4, 0, TAU); c.fill();
      c.fillStyle = 'rgba(120,60,50,.35)'; c.beginPath(); c.ellipse(14, 16, 16, 6, -0.3, 0, TAU); c.fill();
      c.restore();
    }

    /* 레몬 웨지 (왼쪽 아래) */
    c.save(); c.translate(296, 812); c.rotate(-0.35);
    c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 14; c.shadowOffsetY = 6;
    c.fillStyle = '#e8c22c'; c.beginPath(); c.arc(0, 0, 74, Math.PI, TAU); c.closePath(); c.fill(); c.shadowColor = 'transparent';
    c.fillStyle = '#f6ee9c'; c.beginPath(); c.arc(0, 0, 62, Math.PI, TAU); c.closePath(); c.fill();
    c.fillStyle = '#f3dd44';
    for (var s = 0; s < 5; s++) {
      var a0 = Math.PI + s * Math.PI / 5;
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 58, a0, a0 + Math.PI / 5); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 3; c.stroke();
    }
    c.restore();

    /* 젓가락 (오른쪽 가장자리) */
    for (i = 0; i < 2; i++) {
      c.save(); c.translate(1004 + i * 20, 652); c.rotate(0.05 + i * 0.02);
      c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 10; c.shadowOffsetY = 5;
      c.fillStyle = i ? '#2b1a10' : '#3a2415'; rr(c, -5, -210, 10, 420, 4); c.fill();
      c.restore();
    }

    steam(c, 590, 110, 3, 170, 52, 91);
    steam(c, 186, 110, 3, 160, 52, 92);

    finishPhoto(c, 404);
  }

  /* 4. 중식 짜장·짬뽕 (두 그릇) */
  function bowlBase(c, bx, by, R) {
    c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 48; c.shadowOffsetY = 20;
    var wg = c.createRadialGradient(bx - R * 0.35, by - R * 0.4, R * 0.1, bx, by, R);
    wg.addColorStop(0, '#ffffff'); wg.addColorStop(0.75, '#f1ece2'); wg.addColorStop(1, '#cfc7b8');
    c.fillStyle = wg; c.beginPath(); c.arc(bx, by, R, 0, TAU); c.fill(); c.restore();
    c.strokeStyle = '#2e4d7c'; c.lineWidth = 12; c.beginPath(); c.arc(bx, by, R - 16, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(46,77,124,.55)'; c.lineWidth = 4; c.beginPath(); c.arc(bx, by, R - 34, 0, TAU); c.stroke();
    for (var k = 0; k < 28; k++) {
      var a = k / 28 * TAU;
      c.fillStyle = 'rgba(46,77,124,.55)';
      c.beginPath(); c.arc(bx + Math.cos(a) * (R - 25), by + Math.sin(a) * (R - 25), 4, 0, TAU); c.fill();
    }
    c.fillStyle = '#2a2622'; c.beginPath(); c.arc(bx, by, R - 48, 0, TAU); c.fill();
  }

  function sampleJjajang(c) {
    var S = SIZE, r = rng(404), i, x;
    var g = c.createLinearGradient(0, 0, S, S);
    g.addColorStop(0, '#8a5a34'); g.addColorStop(0.5, '#6e4426'); g.addColorStop(1, '#3f2513');
    c.fillStyle = g; c.fillRect(0, 0, S, S);
    for (i = 0; i < 60; i++) {
      c.strokeStyle = 'rgba(40,20,8,' + (0.05 + r() * 0.07) + ')';
      c.lineWidth = 1 + r() * 2.5;
      var gy = r() * S;
      c.beginPath(); c.moveTo(0, gy);
      for (x = 0; x <= S; x += 90) c.lineTo(x, gy + Math.sin(x / 130 + i) * 6);
      c.stroke();
    }
    g = c.createRadialGradient(180, 80, 20, 180, 80, 900);
    g.addColorStop(0, 'rgba(255,220,160,.26)'); g.addColorStop(1, 'rgba(255,220,160,0)');
    c.fillStyle = g; c.fillRect(0, 0, S, S);

    /* 단무지 접시 (왼쪽 위) */
    (function () {
      var px = 160, py = 186, R = 110;
      c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 32; c.shadowOffsetY = 12;
      c.fillStyle = '#f4f1ea'; c.beginPath(); c.arc(px, py, R, 0, TAU); c.fill(); c.restore();
      c.strokeStyle = 'rgba(30,58,95,.35)'; c.lineWidth = 5; c.beginPath(); c.arc(px, py, R - 14, 0, TAU); c.stroke();
      for (i = 0; i < 6; i++) {
        c.save(); c.translate(px + (r() - 0.5) * 46, py + (r() - 0.5) * 46); c.rotate(r() * Math.PI);
        c.shadowColor = 'rgba(80,60,10,.35)'; c.shadowBlur = 8; c.shadowOffsetY = 4;
        c.fillStyle = i % 2 ? '#f4da4e' : '#eccf3e'; rr(c, -46, -14, 92, 28, 12); c.fill();
        c.shadowColor = 'transparent';
        c.fillStyle = 'rgba(255,252,210,.6)'; rr(c, -38, -8, 44, 6, 3); c.fill();
        c.restore();
      }
    })();

    /* 오른쪽 그릇: 짬뽕 */
    (function () {
      var bx = 772, by = 502, R = 272, WR = R - 56;
      bowlBase(c, bx, by, R);
      c.save(); c.beginPath(); c.arc(bx, by, WR, 0, TAU); c.clip();
      var bg = c.createRadialGradient(bx - 60, by - 70, 20, bx, by, WR);
      bg.addColorStop(0, '#ec5a33'); bg.addColorStop(0.5, '#c2311a'); bg.addColorStop(1, '#7c1a0d');
      c.fillStyle = bg; c.fillRect(bx - WR, by - WR, WR * 2, WR * 2);
      for (i = 0; i < 26; i++) {
        c.strokeStyle = i % 2 ? '#f6e0a0' : '#ecd080'; c.lineWidth = 9; c.lineCap = 'round';
        var a0 = r() * TAU;
        c.beginPath(); c.arc(bx + (r() - 0.5) * 70, by + (r() - 0.5) * 60, 30 + r() * 80, a0, a0 + 1.6 + r() * 1.4); c.stroke();
      }
      for (i = 0; i < 4; i++) {
        var a = r() * TAU, d = WR * 0.55 + r() * 40;
        c.save(); c.translate(bx + Math.cos(a) * d, by + Math.sin(a) * d); c.rotate(r() * Math.PI);
        c.fillStyle = '#1d2430'; c.beginPath(); c.ellipse(0, 0, 32, 22, 0, 0, TAU); c.fill();
        c.fillStyle = '#f0893c'; c.beginPath(); c.ellipse(2, 0, 20, 13, 0, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,220,170,.4)'; c.beginPath(); c.ellipse(-4, -4, 8, 4, 0, 0, TAU); c.fill();
        c.restore();
      }
      for (i = 0; i < 4; i++) {
        var a2 = r() * TAU, d2 = WR * 0.5 + r() * 50;
        c.save(); c.translate(bx + Math.cos(a2) * d2, by + Math.sin(a2) * d2); c.rotate(r() * TAU);
        c.strokeStyle = '#f59a55'; c.lineWidth = 16; c.lineCap = 'round';
        c.beginPath(); c.arc(0, 0, 26, 0.4, 3.4); c.stroke();
        c.fillStyle = '#e2572b'; c.beginPath(); c.moveTo(22, 14); c.lineTo(44, 22); c.lineTo(24, 30); c.closePath(); c.fill();
        c.restore();
      }
      for (i = 0; i < 7; i++) {
        var a3 = r() * TAU, d3 = r() * WR * 0.8;
        c.save(); c.translate(bx + Math.cos(a3) * d3, by + Math.sin(a3) * d3); c.rotate(r() * Math.PI);
        c.fillStyle = '#f7f1e4'; rr(c, -20, -12, 40, 24, 10); c.fill();
        c.strokeStyle = 'rgba(190,170,140,.7)'; c.lineWidth = 3; rr(c, -20, -12, 40, 24, 10); c.stroke();
        c.restore();
      }
      for (i = 0; i < 10; i++) {
        var a4 = r() * TAU, d4 = r() * WR * 0.85;
        c.strokeStyle = '#4f9a45'; c.lineWidth = 8; c.lineCap = 'round';
        c.beginPath(); c.moveTo(bx + Math.cos(a4) * d4, by + Math.sin(a4) * d4);
        c.lineTo(bx + Math.cos(a4) * d4 + (r() - 0.5) * 60, by + Math.sin(a4) * d4 + (r() - 0.5) * 40); c.stroke();
      }
      for (i = 0; i < 22; i++) {
        var a5 = r() * TAU, d5 = r() * WR * 0.9;
        c.fillStyle = 'rgba(255,150,70,' + (0.2 + r() * 0.25) + ')';
        c.beginPath(); c.arc(bx + Math.cos(a5) * d5, by + Math.sin(a5) * d5, 3 + r() * 7, 0, TAU); c.fill();
      }
      c.restore();
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 6; c.beginPath(); c.arc(bx, by, WR, 0, TAU); c.stroke();
    })();

    /* 왼쪽 그릇: 짜장면 */
    (function () {
      var bx = 328, by = 628, R = 272, WR = R - 56;
      bowlBase(c, bx, by, R);
      c.save(); c.beginPath(); c.arc(bx, by, WR, 0, TAU); c.clip();
      var bg = c.createRadialGradient(bx - 70, by - 80, 20, bx, by, WR);
      bg.addColorStop(0, '#4a3524'); bg.addColorStop(0.5, '#2a1d13'); bg.addColorStop(1, '#120c08');
      c.fillStyle = bg; c.fillRect(bx - WR, by - WR, WR * 2, WR * 2);
      for (i = 0; i < 20; i++) {
        c.strokeStyle = i % 2 ? '#eecb72' : '#e2b958'; c.lineWidth = 8; c.lineCap = 'round';
        var a0 = r() * TAU;
        c.beginPath(); c.arc(bx, by, WR - 14 - r() * 26, a0, a0 + 0.7 + r() * 0.8); c.stroke();
      }
      var cen = c.createRadialGradient(bx - 30, by - 36, 10, bx, by, WR * 0.72);
      cen.addColorStop(0, 'rgba(96,66,38,.55)'); cen.addColorStop(1, 'rgba(96,66,38,0)');
      c.fillStyle = cen; c.fillRect(bx - WR, by - WR, WR * 2, WR * 2);
      for (i = 0; i < 9; i++) {
        var a = r() * TAU, d = r() * WR * 0.55;
        c.fillStyle = 'rgba(255,232,200,' + (0.05 + r() * 0.05) + ')';
        c.beginPath(); c.ellipse(bx + Math.cos(a) * d, by + Math.sin(a) * d, 26 + r() * 44, 10 + r() * 14, r() * Math.PI, 0, TAU); c.fill();
      }
      for (i = 0; i < 10; i++) {
        var a2 = r() * TAU, d2 = r() * WR * 0.75;
        c.save(); c.translate(bx + Math.cos(a2) * d2, by + Math.sin(a2) * d2); c.rotate(r());
        c.fillStyle = '#7d4d28'; rr(c, -16, -12, 32, 24, 6); c.fill();
        c.fillStyle = 'rgba(210,160,110,.5)'; rr(c, -12, -8, 14, 5, 3); c.fill();
        c.restore();
      }
      for (i = 0; i < 8; i++) {
        c.save(); c.translate(bx - 10 + (r() - 0.5) * 50, by - 40 + (r() - 0.5) * 30); c.rotate(-0.5 + r());
        c.fillStyle = i % 2 ? '#5aa845' : '#3f8a34'; rr(c, -40, -7, 80, 14, 7); c.fill();
        c.fillStyle = 'rgba(220,245,190,.5)'; rr(c, -34, -4, 40, 4, 2); c.fill();
        c.restore();
      }
      c.save(); c.translate(bx + 40, by - 66); c.rotate(-0.2);
      c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 10; c.shadowOffsetY = 4;
      c.fillStyle = '#fbf7ee'; c.beginPath(); c.ellipse(0, 0, 52, 40, 0, 0, TAU); c.fill(); c.shadowColor = 'transparent';
      c.fillStyle = '#f2b63a'; c.beginPath(); c.arc(0, 0, 24, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,240,190,.6)'; c.beginPath(); c.ellipse(-8, -8, 9, 6, 0.4, 0, TAU); c.fill();
      c.restore();
      c.restore();
      c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 6; c.beginPath(); c.arc(bx, by, WR, 0, TAU); c.stroke();
    })();

    /* 젓가락 (오른쪽 아래) */
    for (i = 0; i < 2; i++) {
      c.save(); c.translate(820 + i * 22, 968); c.rotate(-0.5);
      c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 10; c.shadowOffsetY = 5;
      c.fillStyle = i ? '#2b1a10' : '#3a2415'; rr(c, -5, -230, 10, 460, 4); c.fill();
      c.restore();
    }

    steam(c, 772, 250, 4, 220, 70, 95);
    steam(c, 328, 380, 4, 220, 70, 96);

    finishPhoto(c, 505);
  }

  var SAMPLE_FNS = { jjigae: sampleJjigae, latte: sampleLatte, katsu: sampleKatsu, jjajang: sampleJjajang };
  var sampleCache = {};

  function getSample(id) {
    if (!SAMPLE_FNS[id]) id = 'jjigae';
    if (sampleCache[id]) return sampleCache[id];
    var cv = document.createElement('canvas');
    cv.width = SIZE; cv.height = SIZE;
    var ctx = cv.getContext('2d');
    SAMPLE_FNS[id](ctx);
    sampleCache[id] = cv;
    return cv;
  }

  /* ───────────── 상태 · 저장 ───────────── */
  var baseCanvas = document.createElement('canvas');
  baseCanvas.width = SIZE; baseCanvas.height = SIZE;
  var hasBase = false;
  var uploadName = '';
  var lastSample = 'jjigae';

  function sanitize(input) {
    var out = deep(DEFAULTS);
    if (!input || typeof input !== 'object') return out;
    out.sample = SAMPLE_IDS.indexOf(input.sample) >= 0 ? input.sample : 'jjigae';
    out.preset = PRESETS[input.preset] ? input.preset : 'basic';
    out.bright = clamp(num(input.bright, 100), 50, 160);
    out.contrast = clamp(num(input.contrast, 100), 60, 160);
    out.warmth = clamp(num(input.warmth, 0), -50, 50);
    out.sat = clamp(num(input.sat, 100), 40, 170);
    out.sharp = clamp(num(input.sharp, 10), 0, 100);
    out.name = typeof input.name === 'string' ? input.name.slice(0, 24) : '';
    out.price = typeof input.price === 'string' ? input.price.slice(0, 14) : '';
    out.badge = BADGES.hasOwnProperty(input.badge) ? input.badge : 'none';
    out.pos = POS.indexOf(input.pos) >= 0 ? input.pos : 'bottom';
    out.overlay = input.overlay !== false;
    out.compare = input.compare !== false;
    out.comparePos = clamp(num(input.comparePos, 50), 0, 100);
    return out;
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (raw) state = sanitize(JSON.parse(raw));
    } catch (e) { state = deep(DEFAULTS); }
  }
  var saveTimer = null;
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveState, 200);
  }
  function saveState() {
    try {
      var copy = deep(state);
      if (SAMPLE_IDS.indexOf(copy.sample) < 0) copy.sample = lastSample;
      window.localStorage.setItem(STORE_KEY, JSON.stringify(copy));
    } catch (e) {}
  }

  /* ───────────── 이미지 보정 (Canvas 픽셀 처리) ───────────── */
  function adjState() {
    return { bright: state.bright, contrast: state.contrast, warmth: state.warmth, sat: state.sat, sharp: state.sharp };
  }
  function isIdentity(a) {
    return a.bright === 100 && a.contrast === 100 && a.warmth === 0 && a.sat === 100 && a.sharp === 0;
  }

  function processPhoto(srcCanvas, size, adj) {
    var cv = document.createElement('canvas');
    cv.width = size; cv.height = size;
    var ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(srcCanvas, 0, 0, size, size);
    if (isIdentity(adj)) return cv;

    var img = ctx.getImageData(0, 0, size, size);
    var d = img.data;
    var n = size * size;
    var i, p, idx;

    var lut = new Uint8ClampedArray(256);
    var b = adj.bright / 100, c2 = adj.contrast / 100;
    for (i = 0; i < 256; i++) lut[i] = Math.round(((i * b) - 128) * c2 + 128);

    var s = adj.sat / 100, w = adj.warmth / 100;
    var rMul = 1 + 0.16 * w, gMul = 1 + 0.025 * w, bMul = 1 - 0.16 * w;

    for (p = 0, idx = 0; p < n; p++, idx += 4) {
      var r = lut[d[idx]], g = lut[d[idx + 1]], bl = lut[d[idx + 2]];
      var lum = 0.299 * r + 0.587 * g + 0.114 * bl;
      r = lum + (r - lum) * s;
      g = lum + (g - lum) * s;
      bl = lum + (bl - lum) * s;
      d[idx] = r * rMul;
      d[idx + 1] = g * gMul;
      d[idx + 2] = bl * bMul;
    }

    var amt = adj.sharp / 100 * 1.35;
    if (amt > 0.01) {
      var src = new Uint8ClampedArray(d);
      var W = size, H = size, W4 = W * 4;
      for (var y = 1; y < H - 1; y++) {
        var row = y * W4;
        for (var x = 1; x < W - 1; x++) {
          var k = row + x * 4;
          for (var ch = 0; ch < 3; ch++) {
            var q = k + ch;
            var blur = (src[q - W4 - 4] + src[q - W4] * 2 + src[q - W4 + 4] + src[q - 4] * 2 + src[q] * 4 + src[q + 4] * 2 + src[q + W4 - 4] + src[q + W4] * 2 + src[q + W4 + 4]) / 16;
            d[q] = src[q] + amt * (src[q] - blur);
          }
        }
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }

  /* ───────────── 오버레이 (메뉴명·가격·뱃지) ───────────── */
  function drawOverlay(ctx, W) {
    if (!state.overlay) return;
    var name = (state.name || '').trim();
    var price = (state.price || '').trim();
    var badgeDef = BADGES[state.badge];
    if (!name && !price && !badgeDef) return;

    var H = W, sc = W / 1080;
    var isTop = state.pos === 'top';
    var bandH = 300 * sc;
    var g;
    if (isTop) {
      g = ctx.createLinearGradient(0, 0, 0, bandH);
      g.addColorStop(0, 'rgba(12,9,7,.86)'); g.addColorStop(0.55, 'rgba(12,9,7,.52)'); g.addColorStop(1, 'rgba(12,9,7,0)');
    } else {
      g = ctx.createLinearGradient(0, H - bandH, 0, H);
      g.addColorStop(0, 'rgba(12,9,7,0)'); g.addColorStop(0.45, 'rgba(12,9,7,.55)'); g.addColorStop(1, 'rgba(12,9,7,.88)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, isTop ? 0 : H - bandH, W, bandH);

    var padX = 56 * sc;
    var priceSize = 82 * sc;
    var priceW = 0;
    ctx.font = '900 ' + priceSize + 'px "Noto Serif KR", "Pretendard", serif';
    if (price) priceW = ctx.measureText(price).width;
    var maxPriceW = W * 0.46;
    if (price && priceW > maxPriceW) {
      priceSize = Math.max(34 * sc, priceSize * maxPriceW / priceW);
      ctx.font = '900 ' + priceSize + 'px "Noto Serif KR", "Pretendard", serif';
      priceW = ctx.measureText(price).width;
    }

    var nameSize = 72 * sc;
    var maxNameW = W - padX * 2 - (price ? priceW + 40 * sc : 0);
    if (name) {
      ctx.font = '700 ' + nameSize + 'px "Pretendard", "Noto Sans KR", sans-serif';
      var nw = ctx.measureText(name).width;
      if (nw > maxNameW) nameSize = Math.max(30 * sc, nameSize * maxNameW / nw);
    }

    var badgeSize = 33 * sc, badgeH = 58 * sc, badgeW = 0;
    if (badgeDef) {
      ctx.font = '700 ' + badgeSize + 'px "Pretendard", "Noto Sans KR", sans-serif';
      badgeW = ctx.measureText(badgeDef.t).width + 48 * sc;
    }

    var rowSize = Math.max(name ? nameSize : 0, price ? priceSize : 0, 40 * sc);
    var baseline = isTop ? (52 * sc + rowSize * 0.86) : (H - 60 * sc);
    var badgeTop;
    if (isTop) {
      badgeTop = baseline + 24 * sc;
    } else {
      badgeTop = baseline - rowSize * 0.90 - 18 * sc - badgeH;
    }

    ctx.save();
    ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(0,0,0,.62)';
    ctx.shadowBlur = 12 * sc;
    ctx.shadowOffsetY = 3 * sc;

    if (name) {
      ctx.font = '700 ' + nameSize + 'px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.fillText(name, padX, baseline);
    }
    if (price) {
      ctx.font = '900 ' + priceSize + 'px "Noto Serif KR", "Pretendard", serif';
      ctx.fillStyle = '#FFDF8A';
      ctx.textAlign = 'right';
      ctx.fillText(price, W - padX, baseline);
    }
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    if (badgeDef) {
      ctx.fillStyle = badgeDef.bg;
      rr(ctx, padX, badgeTop, badgeW, badgeH, badgeH / 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 ' + badgeSize + 'px "Pretendard", "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeDef.t, padX + badgeW / 2, badgeTop + badgeH / 2 + 1 * sc);
    }
    ctx.restore();
  }

  /* ───────────── 미리보기 렌더 ───────────── */
  var els = {};
  var rafId = 0;

  function render() {
    if (!hasBase) return;
    var bctx = els.beforeCanvas.getContext('2d');
    bctx.clearRect(0, 0, SIZE, SIZE);
    bctx.drawImage(baseCanvas, 0, 0, SIZE, SIZE);

    var out = processPhoto(baseCanvas, PREVIEW, adjState());
    var actx = els.afterCanvas.getContext('2d');
    actx.clearRect(0, 0, SIZE, SIZE);
    actx.imageSmoothingEnabled = true;
    actx.imageSmoothingQuality = 'high';
    actx.drawImage(out, 0, 0, SIZE, SIZE);
    drawOverlay(actx, SIZE);
  }
  function requestRender() {
    if (rafId) return;
    rafId = window.requestAnimationFrame(function () { rafId = 0; render(); });
  }

  function setBaseFromCanvas(cv) {
    var bctx = baseCanvas.getContext('2d');
    bctx.clearRect(0, 0, SIZE, SIZE);
    bctx.imageSmoothingEnabled = true;
    bctx.imageSmoothingQuality = 'high';
    bctx.drawImage(cv, 0, 0, SIZE, SIZE);
    hasBase = true;
  }

  function setBaseFromImage(img) {
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    if (!iw || !ih) return false;
    var side = Math.min(iw, ih);
    var sx = (iw - side) / 2, sy = (ih - side) / 2;
    var bctx = baseCanvas.getContext('2d');
    bctx.clearRect(0, 0, SIZE, SIZE);
    bctx.imageSmoothingEnabled = true;
    bctx.imageSmoothingQuality = 'high';
    bctx.drawImage(img, sx, sy, side, side, 0, 0, SIZE, SIZE);
    hasBase = true;
    return true;
  }

  function selectSample(id, silent) {
    if (SAMPLE_IDS.indexOf(id) < 0) id = 'jjigae';
    state.sample = id;
    lastSample = id;
    uploadName = '';
    setBaseFromCanvas(getSample(id));
    syncUI();
    render();
    scheduleSave();
    if (!silent) toast('‘' + SAMPLE_LABELS[id] + '’ 샘플 사진을 불러왔어요');
  }

  /* ───────────── 내보내기 · 공유 ───────────── */
  function fileName() {
    var d = new Date();
    function p(n) { return String(n).padStart(2, '0'); }
    var tag = state.sample === 'upload' ? 'myphoto' : state.sample;
    return 'menu-photo-' + tag + '-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + '.png';
  }

  function canvasBlob(cv) {
    return new Promise(function (resolve) {
      try {
        if (cv.toBlob) cv.toBlob(function (bl) { resolve(bl); }, 'image/png');
        else {
          var data = cv.toDataURL('image/png');
          var bin = atob(data.split(',')[1]);
          var arr = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          resolve(new Blob([arr], { type: 'image/png' }));
        }
      } catch (e) { resolve(null); }
    });
  }

  function ensureFonts() {
    if (document.fonts && document.fonts.load) {
      return Promise.all([
        document.fonts.load('700 100px Pretendard'),
        document.fonts.load('600 100px Pretendard'),
        document.fonts.load('900 100px "Noto Serif KR"'),
        document.fonts.load('700 100px "Noto Serif KR"'),
        document.fonts.ready
      ]).catch(function () {});
    }
    return Promise.resolve();
  }

  function buildExportCanvas() {
    var out = processPhoto(baseCanvas, SIZE, adjState());
    var octx = out.getContext('2d');
    drawOverlay(octx, SIZE);
    return out;
  }

  async function downloadPng() {
    if (!hasBase) return;
    await ensureFonts();
    var cv = buildExportCanvas();
    var blob = await canvasBlob(cv);
    if (!blob) { toast('이미지를 만들지 못했어요. 다시 시도해 주세요.'); return; }
    try {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = fileName();
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
      toast('고해상도 PNG(1080×1080) 저장을 시작했어요');
    } catch (e) {
      toast('저장을 시작하지 못했어요. 브라우저를 새로고침한 뒤 다시 시도해 주세요.');
    }
  }

  async function sharePng() {
    if (!hasBase) return;
    await ensureFonts();
    var cv = buildExportCanvas();
    var blob = await canvasBlob(cv);
    if (!blob) { toast('이미지를 만들지 못했어요.'); return; }
    var file = null;
    try { file = new File([blob], fileName(), { type: 'image/png' }); } catch (e) { file = null; }
    try {
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        await navigator.share({ files: [file], title: '메뉴판 보정 데모', text: '메뉴판 보정 데모로 보정한 메뉴 사진' });
        toast('공유 시트를 열었어요.');
      } else if (navigator.share) {
        await navigator.share({ title: '메뉴판 보정 데모 — 무료 음식 사진·메뉴판 보정', text: '탭 한 번으로 맛있게 — 메뉴판·배달앱 사진 보정', url: location.href });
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
    toastTimer = setTimeout(function () { els.toast.classList.remove('is-on'); }, 2800);
  }

  /* ───────────── UI 동기화 ───────────── */
  function applyCompareUI() {
    var single = !state.compare;
    els.cmp.classList.toggle('is-single', single);
    els.beforeCanvas.style.clipPath = 'inset(0 ' + (100 - state.comparePos) + '% 0 0)';
    els.cmpDivider.style.left = state.comparePos + '%';
    els.cmpRange.value = state.comparePos;
    els.cmpRange.setAttribute('aria-valuetext', '왼쪽 원본 ' + state.comparePos + '% · 오른쪽 보정 ' + (100 - state.comparePos) + '%');
    els.compareToggle.checked = state.compare;
  }

  function syncUI() {
    els.brightInput.value = state.bright; els.brightVal.textContent = state.bright;
    els.contrastInput.value = state.contrast; els.contrastVal.textContent = state.contrast;
    els.warmthInput.value = state.warmth; els.warmthVal.textContent = (state.warmth > 0 ? '+' : '') + state.warmth;
    els.satInput.value = state.sat; els.satVal.textContent = state.sat;
    els.sharpInput.value = state.sharp; els.sharpVal.textContent = state.sharp;

    qsa('[data-preset]').forEach(function (b) {
      var on = b.getAttribute('data-preset') === state.preset;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (state.preset === 'custom') {
      els.presetNote.textContent = '슬라이더를 직접 조정 중이에요 — 프리셋을 누르면 한 번에 세팅됩니다.';
    } else {
      els.presetNote.textContent = '‘' + PRESETS[state.preset].label + '’ 프리셋이 적용되어 있어요. 슬라이더로 세부 조정도 됩니다.';
    }

    qsa('[data-sample]').forEach(function (b) {
      var on = b.getAttribute('data-sample') === state.sample;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    els.removePhotoBtn.hidden = state.sample !== 'upload';

    els.nameInput.value = state.name;
    els.priceInput.value = state.price;
    qsa('[data-badge]').forEach(function (b) {
      var on = b.getAttribute('data-badge') === state.badge;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    qsa('[data-pos]').forEach(function (b) {
      var on = b.getAttribute('data-pos') === state.pos;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    els.overlayToggle.checked = state.overlay;
    applyCompareUI();

    var tip;
    if (state.sample === 'upload') tip = uploadName ? ('내 사진 · ' + uploadName) : '내 사진';
    else tip = SAMPLE_LABELS[state.sample];
    tip += ' · ' + (state.preset === 'custom' ? '직접 조정' : PRESETS[state.preset].label);
    els.statusTip.textContent = tip;
  }

  function applyPreset(id) {
    var p = PRESETS[id];
    if (!p) return;
    state.preset = id;
    state.bright = p.bright; state.contrast = p.contrast; state.warmth = p.warmth; state.sat = p.sat; state.sharp = p.sharp;
    syncUI();
    render();
    scheduleSave();
    toast('‘' + p.label + '’ 프리셋을 적용했어요');
  }

  function resetAll() {
    var photo = state.sample;
    state.preset = 'basic';
    state.bright = 100; state.contrast = 100; state.warmth = 0; state.sat = 100; state.sharp = 10;
    state.name = ''; state.price = ''; state.badge = 'none'; state.pos = 'bottom';
    state.overlay = true; state.compare = true; state.comparePos = 50;
    state.sample = photo;
    syncUI();
    render();
    scheduleSave();
    toast('처음 상태로 되돌렸어요 — 사진은 그대로예요');
  }

  function onSliderChange() {
    state.bright = clamp(num(els.brightInput.value, 100), 50, 160);
    state.contrast = clamp(num(els.contrastInput.value, 100), 60, 160);
    state.warmth = clamp(num(els.warmthInput.value, 0), -50, 50);
    state.sat = clamp(num(els.satInput.value, 100), 40, 170);
    state.sharp = clamp(num(els.sharpInput.value, 10), 0, 100);
    state.preset = 'custom';
    syncUI();
    requestRender();
    scheduleSave();
  }

  function handlePhotoFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type || '')) {
      toast('이미지 파일(JPG·PNG·WebP)만 열 수 있어요');
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        if (!setBaseFromImage(img)) { toast('이 이미지는 열지 못했어요. 다른 사진을 골라 주세요.'); return; }
        state.sample = 'upload';
        uploadName = (file.name || '내 사진').replace(/\.[^.]+$/, '').slice(0, 14);
        syncUI();
        render();
        scheduleSave();
        toast('내 사진을 불러왔어요 — 1080×1080에 맞춰 담았습니다');
      };
      img.onerror = function () { toast('이 이미지는 열지 못했어요. 다른 사진을 골라 주세요.'); };
      img.src = reader.result;
    };
    reader.onerror = function () { toast('파일을 읽지 못했어요. 다시 시도해 주세요.'); };
    reader.readAsDataURL(file);
  }

  /* ───────────── 초기화 · 이벤트 ───────────── */
  function cacheEls() {
    [
      'toast', 'cmp', 'afterCanvas', 'beforeCanvas', 'cmpDivider', 'cmpRange', 'tagBefore', 'statusTip',
      'sampleGrid', 'photoInput', 'removePhotoBtn', 'presets', 'presetNote',
      'brightInput', 'brightVal', 'contrastInput', 'contrastVal', 'warmthInput', 'warmthVal',
      'satInput', 'satVal', 'sharpInput', 'sharpVal', 'resetBtn', 'resetBtn2',
      'nameInput', 'priceInput', 'overlayToggle', 'compareToggle',
      'downloadBtn', 'downloadBtnM', 'shareBtn', 'shareBtnM'
    ].forEach(function (id) { els[id] = $(id); });
  }

  function drawThumbs() {
    qsa('canvas[data-sample-thumb]').forEach(function (cv) {
      var id = cv.getAttribute('data-sample-thumb');
      var sc = getSample(id);
      var ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(sc, 0, 0, cv.width, cv.height);
    });
  }

  function bind() {
    qsa('[data-sample]').forEach(function (b) {
      b.addEventListener('click', function () { selectSample(b.getAttribute('data-sample')); });
    });
    els.photoInput.addEventListener('change', function () {
      if (els.photoInput.files && els.photoInput.files[0]) handlePhotoFile(els.photoInput.files[0]);
      els.photoInput.value = '';
    });
    els.removePhotoBtn.addEventListener('click', function () {
      selectSample(lastSample || 'jjigae', true);
      toast('내 사진을 빼고 샘플 사진으로 돌아왔어요');
    });
    qsa('[data-preset]').forEach(function (b) {
      b.addEventListener('click', function () { applyPreset(b.getAttribute('data-preset')); });
    });
    [els.brightInput, els.contrastInput, els.warmthInput, els.satInput, els.sharpInput].forEach(function (inp) {
      inp.addEventListener('input', onSliderChange);
    });
    els.nameInput.addEventListener('input', function () { state.name = els.nameInput.value; requestRender(); scheduleSave(); });
    els.priceInput.addEventListener('input', function () { state.price = els.priceInput.value; requestRender(); scheduleSave(); });
    qsa('[data-badge]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.badge = b.getAttribute('data-badge');
        syncUI(); render(); scheduleSave();
      });
    });
    qsa('[data-pos]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.pos = b.getAttribute('data-pos');
        syncUI(); render(); scheduleSave();
      });
    });
    els.overlayToggle.addEventListener('change', function () {
      state.overlay = els.overlayToggle.checked;
      render(); scheduleSave();
    });
    els.compareToggle.addEventListener('change', function () {
      state.compare = els.compareToggle.checked;
      applyCompareUI(); scheduleSave();
    });
    els.cmpRange.addEventListener('input', function () {
      state.comparePos = clamp(num(els.cmpRange.value, 50), 0, 100);
      applyCompareUI(); scheduleSave();
    });
    els.resetBtn.addEventListener('click', resetAll);
    els.resetBtn2.addEventListener('click', resetAll);
    els.downloadBtn.addEventListener('click', downloadPng);
    els.downloadBtnM.addEventListener('click', downloadPng);
    els.shareBtn.addEventListener('click', sharePng);
    els.shareBtnM.addEventListener('click', sharePng);
  }

  async function boot() {
    cacheEls();
    loadState();
    lastSample = SAMPLE_IDS.indexOf(state.sample) >= 0 ? state.sample : 'jjigae';
    drawThumbs();
    if (SAMPLE_IDS.indexOf(state.sample) < 0) state.sample = lastSample;
    setBaseFromCanvas(getSample(state.sample));
    bind();
    syncUI();
    render();
    try {
      await ensureFonts();
      render();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { render(); }).catch(function () {});
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
