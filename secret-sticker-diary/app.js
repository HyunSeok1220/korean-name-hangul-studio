/* 비밀 스티커 일기 — 오늘의 기분·짧은 일기·우정 문답 + 오리지널 SVG 스티커/프레임 + PNG 카드 내보내기
 * 외부 라이브러리·CDN·광고 없음. 일기는 이 브라우저(localStorage)에만 저장. */
(function () {
  'use strict';

  var STORE_KEY = 'secret-sticker-diary-v1';
  var APP_URL = 'https://hyunseok1220.github.io/korean-name-hangul-studio/secret-sticker-diary/';
  var MAX_TEXT = 200;
  var MAX_QA = 3;
  var MAX_ANS = 40;
  var CQ = 10.8; // 카드 1080px 기준 1cqw = 10.8px

  /* ── 유틸 ─────────────────────────────────────── */
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseYmd(s) { var p = String(s).split('-').map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1); }
  function todayStr() { return ymd(new Date()); }
  function addDays(s, n) { var d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  var DAY_KR = ['일', '월', '화', '수', '목', '금', '토'];
  function fmtLong(s) { var d = parseYmd(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + DAY_KR[d.getDay()] + '요일'; }
  function fmtDot(s) { var d = parseYmd(s); return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + DAY_KR[d.getDay()]; }
  function fmtShort(s) { var d = parseYmd(s); return (d.getMonth() + 1) + '.' + pad2(d.getDate()); }
  function fmtKR(s) { var d = parseYmd(s); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DAY_KR[d.getDay()] + ')'; }
  function dayNumber(s) { return Math.floor(parseYmd(s).getTime() / 86400000); }

  /* ── 스티커 20종 (오리지널 SVG, viewBox 0 0 100 100) ── */
  var STICKERS = [
    { k: 'heart', name: '하트', inner:
      '<path d="M50 86 C20 64 10 48 10 34 C10 22 20 14 31 14 C39 14 46 19 50 27 C54 19 61 14 69 14 C80 14 90 22 90 34 C90 48 80 64 50 86 Z" fill="#FF8A9B" stroke="#F26D82" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M30 28 C25 32 23 38 24 44" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>' },
    { k: 'star', name: '별', inner:
      '<path d="M50 10 L61 37 L90 40 L68 59 L75 87 L50 72 L25 87 L32 59 L10 40 L39 37 Z" fill="#FFD86B" stroke="#F5B423" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<circle cx="40" cy="46" r="3" fill="#8A5A10"/><circle cx="60" cy="46" r="3" fill="#8A5A10"/>' +
      '<path d="M44 56 Q50 62 56 56" fill="none" stroke="#8A5A10" stroke-width="3.2" stroke-linecap="round"/>' },
    { k: 'rainbow', name: '무지개', inner:
      '<path d="M14 76 A36 36 0 0 1 86 76" fill="none" stroke="#FF8A9B" stroke-width="9"/>' +
      '<path d="M23 76 A27 27 0 0 1 77 76" fill="none" stroke="#FFD86B" stroke-width="9"/>' +
      '<path d="M32 76 A18 18 0 0 1 68 76" fill="none" stroke="#9BE3C8" stroke-width="9"/>' +
      '<path d="M41 76 A9 9 0 0 1 59 76" fill="none" stroke="#B79CFF" stroke-width="9"/>' +
      '<ellipse cx="17" cy="78" rx="13" ry="8" fill="#fff" stroke="#CFD8F2" stroke-width="2.5"/>' +
      '<ellipse cx="83" cy="78" rx="13" ry="8" fill="#fff" stroke="#CFD8F2" stroke-width="2.5"/>' },
    { k: 'cloud', name: '구름', inner:
      '<path d="M26 74 C13 74 8 63 12 54 C15 46 24 43 30 46 C32 33 44 24 56 28 C62 30 66 36 67 42 C76 38 88 45 88 57 C88 67 81 74 72 74 Z" fill="#EAF4FF" stroke="#8FC3EE" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M34 58 q4 -5 8 0 M58 58 q4 -5 8 0" fill="none" stroke="#6FA8DC" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M44 65 q6 5 12 0" fill="none" stroke="#6FA8DC" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="30" cy="65" r="4" fill="#FFB6C8" opacity=".7"/><circle cx="70" cy="65" r="4" fill="#FFB6C8" opacity=".7"/>' },
    { k: 'sun', name: '해님', inner:
      '<g stroke="#F5B423" stroke-width="5" stroke-linecap="round"><path d="M50 5 V15"/><path d="M50 85 V95"/><path d="M5 50 H15"/><path d="M85 50 H95"/><path d="M18 18 L25 25"/><path d="M75 75 L82 82"/><path d="M82 18 L75 25"/><path d="M25 75 L18 82"/></g>' +
      '<circle cx="50" cy="50" r="28" fill="#FFE08A" stroke="#F5B423" stroke-width="3.5"/>' +
      '<circle cx="40" cy="47" r="3.2" fill="#7A4A00"/><circle cx="60" cy="47" r="3.2" fill="#7A4A00"/>' +
      '<path d="M41 57 Q50 65 59 57" fill="none" stroke="#7A4A00" stroke-width="3.2" stroke-linecap="round"/>' +
      '<circle cx="32" cy="57" r="4" fill="#FFB6C8" opacity=".8"/><circle cx="68" cy="57" r="4" fill="#FFB6C8" opacity=".8"/>' },
    { k: 'moon', name: '초승달', inner:
      '<path d="M66 12 C44 16 28 36 32 58 C35 77 54 90 76 85 C59 80 48 64 48 48 C48 34 55 22 66 12 Z" fill="#FFE08A" stroke="#F5C542" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M70 24 l3.4 7 7.6 1.1 -5.5 5.3 1.3 7.5 -6.8 -3.6 -6.8 3.6 1.3 -7.5 -5.5 -5.3 7.6 -1.1 z" fill="#FFD86B" stroke="#F5C542" stroke-width="2"/>' },
    { k: 'cat', name: '고양이', inner:
      '<path d="M18 42 L14 12 L42 28 Z" fill="#FFD9C0" stroke="#E8A27B" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M82 42 L86 12 L58 28 Z" fill="#FFD9C0" stroke="#E8A27B" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M22 32 L20 18 L34 27 Z" fill="#FFB6C8"/><path d="M78 32 L80 18 L66 27 Z" fill="#FFB6C8"/>' +
      '<ellipse cx="50" cy="56" rx="32" ry="28" fill="#FFD9C0" stroke="#E8A27B" stroke-width="3.5"/>' +
      '<circle cx="38" cy="53" r="3.8" fill="#5C4A63"/><circle cx="62" cy="53" r="3.8" fill="#5C4A63"/>' +
      '<path d="M50 60 l-4.5 4 h9 z" fill="#FF8A9B"/>' +
      '<path d="M44 69 q6 5 12 0" fill="none" stroke="#C97B56" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M11 57 H25 M11 65 H25 M75 57 H89 M75 65 H89" stroke="#E8A27B" stroke-width="2.6" stroke-linecap="round"/>' +
      '<circle cx="28" cy="64" r="4.5" fill="#FFB6C8" opacity=".75"/><circle cx="72" cy="64" r="4.5" fill="#FFB6C8" opacity=".75"/>' },
    { k: 'bunny', name: '토끼', inner:
      '<ellipse cx="34" cy="26" rx="9" ry="22" fill="#FFF6F8" stroke="#E7B9C8" stroke-width="3.5" transform="rotate(-8 34 26)"/>' +
      '<ellipse cx="66" cy="26" rx="9" ry="22" fill="#FFF6F8" stroke="#E7B9C8" stroke-width="3.5" transform="rotate(8 66 26)"/>' +
      '<ellipse cx="34" cy="28" rx="4" ry="13" fill="#FFC9D6" transform="rotate(-8 34 28)"/>' +
      '<ellipse cx="66" cy="28" rx="4" ry="13" fill="#FFC9D6" transform="rotate(8 66 28)"/>' +
      '<ellipse cx="50" cy="63" rx="30" ry="26" fill="#FFF6F8" stroke="#E7B9C8" stroke-width="3.5"/>' +
      '<circle cx="39" cy="59" r="3.6" fill="#5C4A63"/><circle cx="61" cy="59" r="3.6" fill="#5C4A63"/>' +
      '<ellipse cx="50" cy="67" rx="4" ry="3" fill="#FF8A9B"/>' +
      '<path d="M50 70 v4 M50 74 q-5 5 -10 1 M50 74 q5 5 10 1" fill="none" stroke="#C97B8C" stroke-width="2.8" stroke-linecap="round"/>' +
      '<circle cx="30" cy="69" r="4.5" fill="#FFB6C8" opacity=".8"/><circle cx="70" cy="69" r="4.5" fill="#FFB6C8" opacity=".8"/>' },
    { k: 'bear', name: '곰돌이', inner:
      '<circle cx="22" cy="28" r="12" fill="#D9B08C" stroke="#B98B66" stroke-width="3.5"/>' +
      '<circle cx="78" cy="28" r="12" fill="#D9B08C" stroke="#B98B66" stroke-width="3.5"/>' +
      '<circle cx="22" cy="28" r="5.5" fill="#F2D3B8"/><circle cx="78" cy="28" r="5.5" fill="#F2D3B8"/>' +
      '<ellipse cx="50" cy="59" rx="32" ry="28" fill="#E6C3A1" stroke="#B98B66" stroke-width="3.5"/>' +
      '<circle cx="38" cy="55" r="3.6" fill="#5C4A63"/><circle cx="62" cy="55" r="3.6" fill="#5C4A63"/>' +
      '<ellipse cx="50" cy="67" rx="13" ry="10" fill="#FFF1E2"/>' +
      '<ellipse cx="50" cy="63" rx="4.5" ry="3.2" fill="#5C4A63"/>' +
      '<path d="M50 66 v4 M50 70 q-5 4 -9 0 M50 70 q5 4 9 0" fill="none" stroke="#8A5E3C" stroke-width="2.8" stroke-linecap="round"/>' },
    { k: 'cherry', name: '체리', inner:
      '<path d="M34 62 Q42 30 58 22 Q70 18 78 24" fill="none" stroke="#7BB661" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M66 68 Q62 38 58 22" fill="none" stroke="#7BB661" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M58 22 C64 12 78 10 88 14 C80 24 68 28 58 22 Z" fill="#9BD47A" stroke="#6FA552" stroke-width="3" stroke-linejoin="round"/>' +
      '<circle cx="32" cy="70" r="17" fill="#FF6B7A" stroke="#D94A5C" stroke-width="3.5"/>' +
      '<circle cx="68" cy="72" r="17" fill="#FF6B7A" stroke="#D94A5C" stroke-width="3.5"/>' +
      '<circle cx="26" cy="64" r="4" fill="#fff" opacity=".7"/><circle cx="62" cy="66" r="4" fill="#fff" opacity=".7"/>' },
    { k: 'flower', name: '꽃', inner:
      '<g fill="#FFB6C8" stroke="#F28DA6" stroke-width="3"><circle cx="50" cy="22" r="14"/><circle cx="76" cy="40" r="14"/><circle cx="66" cy="70" r="14"/><circle cx="34" cy="70" r="14"/><circle cx="24" cy="40" r="14"/></g>' +
      '<circle cx="50" cy="52" r="14" fill="#FFE08A" stroke="#F5C542" stroke-width="3"/>' +
      '<circle cx="45" cy="49" r="2.4" fill="#7A4A00"/><circle cx="55" cy="49" r="2.4" fill="#7A4A00"/>' +
      '<path d="M45 56 q5 4 10 0" fill="none" stroke="#7A4A00" stroke-width="2.4" stroke-linecap="round"/>' },
    { k: 'tulip', name: '튤립', inner:
      '<path d="M50 46 V88" stroke="#7BB661" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M50 72 C40 70 30 62 30 52 C42 54 50 62 50 72 Z" fill="#9BD47A" stroke="#6FA552" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M50 70 C60 68 70 60 70 50 C58 52 50 60 50 70 Z" fill="#9BD47A" stroke="#6FA552" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M30 22 L42 40 L50 26 L58 40 L70 22 C70 40 62 52 50 52 C38 52 30 40 30 22 Z" fill="#FF8A9B" stroke="#F26D82" stroke-width="3.5" stroke-linejoin="round"/>' },
    { k: 'ribbon', name: '리본', inner:
      '<path d="M50 46 C38 30 22 22 14 30 C6 40 18 62 46 54 Z" fill="#FFB3C1" stroke="#F28DA6" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M50 46 C62 30 78 22 86 30 C94 40 82 62 54 54 Z" fill="#FFB3C1" stroke="#F28DA6" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M46 56 L34 88 L46 82 L50 92 L54 82 L66 88 L54 56 Z" fill="#FFC9D3" stroke="#F28DA6" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<circle cx="50" cy="48" r="9" fill="#FF8A9B" stroke="#F26D82" stroke-width="3.5"/>' },
    { k: 'crown', name: '왕관', inner:
      '<path d="M16 74 L10 28 L32 46 L50 16 L68 46 L90 28 L84 74 Z" fill="#FFD86B" stroke="#F5B423" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<rect x="16" y="70" width="68" height="15" rx="5" fill="#FFC94A" stroke="#F5B423" stroke-width="3.5"/>' +
      '<circle cx="50" cy="44" r="5.5" fill="#FF8A9B"/><circle cx="28" cy="62" r="3.6" fill="#B79CFF"/><circle cx="72" cy="62" r="3.6" fill="#9BE3C8"/>' +
      '<circle cx="50" cy="16" r="5.5" fill="#FF8A9B" stroke="#F26D82" stroke-width="2.5"/>' },
    { k: 'cake', name: '케이크', inner:
      '<rect x="14" y="54" width="72" height="34" rx="8" fill="#FFE3D0" stroke="#E8B394" stroke-width="3.5"/>' +
      '<path d="M14 60 C22 70 30 60 38 68 C46 76 54 62 62 68 C70 74 78 64 86 60 L86 54 C86 50 82 48 78 48 L22 48 C18 48 14 50 14 54 Z" fill="#FFF6F8" stroke="#F0C6D0" stroke-width="3"/>' +
      '<rect x="42" y="40" width="16" height="10" rx="4" fill="#FFB6C8"/>' +
      '<circle cx="50" cy="30" r="11" fill="#FF6B7A" stroke="#D94A5C" stroke-width="3"/>' +
      '<path d="M52 19 C50 13 56 10 53 4" fill="none" stroke="#7BB661" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="28" cy="68" r="3" fill="#FF8A9B"/><circle cx="42" cy="74" r="3" fill="#FFD86B"/><circle cx="58" cy="68" r="3" fill="#9BE3C8"/><circle cx="72" cy="76" r="3" fill="#B79CFF"/>' },
    { k: 'icecream', name: '아이스크림', inner:
      '<path d="M28 48 L50 94 L72 48 Z" fill="#F5C98B" stroke="#D9A05B" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M34 60 L66 60 M40 72 L60 72" stroke="#D9A05B" stroke-width="2.6"/>' +
      '<circle cx="38" cy="42" r="16" fill="#FFB6C8" stroke="#F28DA6" stroke-width="3.5"/>' +
      '<circle cx="62" cy="42" r="16" fill="#FFC9A8" stroke="#E8A27B" stroke-width="3.5"/>' +
      '<circle cx="50" cy="26" r="15" fill="#C9B6F7" stroke="#A78CE8" stroke-width="3.5"/>' +
      '<circle cx="50" cy="12" r="5" fill="#FF6B7A" stroke="#D94A5C" stroke-width="2.5"/>' },
    { k: 'balloon', name: '풍선', inner:
      '<ellipse cx="50" cy="40" rx="30" ry="34" fill="#FF9EB0" stroke="#F26D82" stroke-width="3.5"/>' +
      '<path d="M44 74 L50 83 L56 74 Z" fill="#FF8A9B" stroke="#F26D82" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M50 83 C44 89 58 91 50 98" fill="none" stroke="#C9A2B0" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M33 26 C30 32 30 40 33 46" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>' },
    { k: 'clover', name: '네잎클로버', inner:
      '<g fill="#A8DC86" stroke="#6FA552" stroke-width="3.2" stroke-linejoin="round">' +
      '<path d="M50 50 C43 45 30 37 30 27 C30 19 38 15 44 19 C47 21 49 24 50 27 C51 24 53 21 56 19 C62 15 70 19 70 27 C70 37 57 45 50 50 Z"/>' +
      '<path d="M50 50 C43 45 30 37 30 27 C30 19 38 15 44 19 C47 21 49 24 50 27 C51 24 53 21 56 19 C62 15 70 19 70 27 C70 37 57 45 50 50 Z" transform="rotate(90 50 50)"/>' +
      '<path d="M50 50 C43 45 30 37 30 27 C30 19 38 15 44 19 C47 21 49 24 50 27 C51 24 53 21 56 19 C62 15 70 19 70 27 C70 37 57 45 50 50 Z" transform="rotate(180 50 50)"/>' +
      '<path d="M50 50 C43 45 30 37 30 27 C30 19 38 15 44 19 C47 21 49 24 50 27 C51 24 53 21 56 19 C62 15 70 19 70 27 C70 37 57 45 50 50 Z" transform="rotate(270 50 50)"/>' +
      '</g><circle cx="50" cy="50" r="5" fill="#6FA552"/>' },
    { k: 'butterfly', name: '나비', inner:
      '<path d="M50 50 C34 22 12 22 12 40 C12 52 30 56 46 54 Z" fill="#C9B6F7" stroke="#A78CE8" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M50 50 C66 22 88 22 88 40 C88 52 70 56 54 54 Z" fill="#C9B6F7" stroke="#A78CE8" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M50 58 C38 64 24 76 32 86 C40 94 50 82 50 66 Z" fill="#FFB6C8" stroke="#F28DA6" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M50 58 C62 64 76 76 68 86 C60 94 50 82 50 66 Z" fill="#FFB6C8" stroke="#F28DA6" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<ellipse cx="50" cy="56" rx="5" ry="18" fill="#5C4A63"/>' +
      '<path d="M48 39 C42 29 36 27 32 29 M52 39 C58 29 64 27 68 29" fill="none" stroke="#5C4A63" stroke-width="2.8" stroke-linecap="round"/>' +
      '<circle cx="30" cy="38" r="4" fill="#fff" opacity=".8"/><circle cx="70" cy="38" r="4" fill="#fff" opacity=".8"/>' },
    { k: 'donut', name: '도넛', inner:
      '<circle cx="50" cy="52" r="34" fill="#F5C98B" stroke="#D9A05B" stroke-width="3.5"/>' +
      '<path d="M50 18 C66 18 80 28 84 42 C74 36 66 44 56 38 C48 33 44 42 34 38 C28 36 22 40 16 42 C20 28 34 18 50 18 Z" fill="#FF9EB0" stroke="#F26D82" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<circle cx="50" cy="52" r="11" fill="#FFF6E9" stroke="#D9A05B" stroke-width="3.5"/>' +
      '<g stroke-width="3" stroke-linecap="round"><path d="M34 58 l4 4" stroke="#B79CFF"/><path d="M62 62 l-4 4" stroke="#5FC29D"/><path d="M44 72 l4 -3" stroke="#F5B423"/><path d="M68 44 l-5 2" stroke="#F5B423"/><path d="M30 44 l5 1" stroke="#6FA8DC"/></g>' }
  ];
  var STICKER_MAP = {};
  STICKERS.forEach(function (s) { STICKER_MAP[s.k] = s; });
  function stickerSvg(k) { return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' + STICKER_MAP[k].inner + '</svg>'; }

  /* ── 기분 8종 (오리지널 SVG 얼굴) ─────────────── */
  var MOODS = [
    { k: 'excited', name: '신나요', inner:
      '<circle cx="50" cy="50" r="42" fill="#FFE08A" stroke="#F5B423" stroke-width="4"/>' +
      '<path d="M30 44 q6 -8 12 0 M58 44 q6 -8 12 0" fill="none" stroke="#7A4A00" stroke-width="4.5" stroke-linecap="round"/>' +
      '<path d="M34 60 Q50 80 66 60 Z" fill="#8A3A2A"/><path d="M42 69 Q50 63 58 69 Q50 77 42 69 Z" fill="#FF8A9B"/>' +
      '<circle cx="25" cy="58" r="6" fill="#FF9EB0" opacity=".7"/><circle cx="75" cy="58" r="6" fill="#FF9EB0" opacity=".7"/>' },
    { k: 'happy', name: '행복해요', inner:
      '<circle cx="50" cy="50" r="42" fill="#FFC9D6" stroke="#F28DA6" stroke-width="4"/>' +
      '<path d="M30 46 q6 -7 12 0 M58 46 q6 -7 12 0" fill="none" stroke="#6B3A47" stroke-width="4.5" stroke-linecap="round"/>' +
      '<path d="M34 58 q16 16 32 0" fill="none" stroke="#6B3A47" stroke-width="4.5" stroke-linecap="round"/>' +
      '<circle cx="27" cy="60" r="6" fill="#FF8A9B" opacity=".6"/><circle cx="73" cy="60" r="6" fill="#FF8A9B" opacity=".6"/>' },
    { k: 'calm', name: '평온해요', inner:
      '<circle cx="50" cy="50" r="42" fill="#BFE3F5" stroke="#7FB6EA" stroke-width="4"/>' +
      '<circle cx="37" cy="46" r="4" fill="#2F4F6B"/><circle cx="63" cy="46" r="4" fill="#2F4F6B"/>' +
      '<path d="M40 62 q10 8 20 0" fill="none" stroke="#2F4F6B" stroke-width="4.5" stroke-linecap="round"/>' +
      '<circle cx="27" cy="58" r="6" fill="#FFB6C8" opacity=".55"/><circle cx="73" cy="58" r="6" fill="#FFB6C8" opacity=".55"/>' },
    { k: 'flutter', name: '설레요', inner:
      '<circle cx="50" cy="50" r="42" fill="#D7C4FF" stroke="#A78CE8" stroke-width="4"/>' +
      '<path d="M37 50 C31 45 26 41 26 37 C26 33 30 31 33 33 C35 34 36 36 37 38 C38 36 39 34 41 33 C44 31 48 33 48 37 C48 41 43 45 37 50 Z" fill="#FF6B8A"/>' +
      '<path d="M63 50 C57 45 52 41 52 37 C52 33 56 31 59 33 C61 34 62 36 63 38 C64 36 65 34 67 33 C70 31 74 33 74 37 C74 41 69 45 63 50 Z" fill="#FF6B8A"/>' +
      '<path d="M42 63 q8 8 16 0" fill="none" stroke="#5A3F9A" stroke-width="4.5" stroke-linecap="round"/>' +
      '<circle cx="25" cy="60" r="6" fill="#FF9EB0" opacity=".65"/><circle cx="75" cy="60" r="6" fill="#FF9EB0" opacity=".65"/>' },
    { k: 'cool', name: '멋져요', inner:
      '<circle cx="50" cy="50" r="42" fill="#B8F0DC" stroke="#5FC29D" stroke-width="4"/>' +
      '<rect x="22" y="37" width="25" height="15" rx="6" fill="#3B3B55"/><rect x="53" y="37" width="25" height="15" rx="6" fill="#3B3B55"/>' +
      '<path d="M47 43 H53" stroke="#3B3B55" stroke-width="4"/>' +
      '<path d="M40 64 q10 7 18 0" fill="none" stroke="#245C4A" stroke-width="4.5" stroke-linecap="round"/>' },
    { k: 'playful', name: '장난꾸러기', inner:
      '<circle cx="50" cy="50" r="42" fill="#FFD3B8" stroke="#E8A27B" stroke-width="4"/>' +
      '<path d="M30 44 q6 -7 12 0" fill="none" stroke="#6B4A3A" stroke-width="4.5" stroke-linecap="round"/>' +
      '<circle cx="63" cy="45" r="4.2" fill="#6B4A3A"/>' +
      '<path d="M36 61 q14 9 28 -2" fill="none" stroke="#6B4A3A" stroke-width="4.5" stroke-linecap="round"/>' +
      '<path d="M50 65 q8 0 8 8 q-8 2 -8 -8 Z" fill="#FF8A9B"/>' +
      '<circle cx="27" cy="58" r="6" fill="#FF9EB0" opacity=".65"/><circle cx="73" cy="58" r="6" fill="#FF9EB0" opacity=".65"/>' },
    { k: 'grumpy', name: '시무룩', inner:
      '<circle cx="50" cy="50" r="42" fill="#DCE3EC" stroke="#A8B6C9" stroke-width="4"/>' +
      '<circle cx="37" cy="49" r="4" fill="#44506A"/><circle cx="63" cy="49" r="4" fill="#44506A"/>' +
      '<path d="M28 37 l14 6 M72 37 l-14 6" stroke="#44506A" stroke-width="4" stroke-linecap="round"/>' +
      '<path d="M40 69 q10 -8 20 0" fill="none" stroke="#44506A" stroke-width="4.5" stroke-linecap="round"/>' +
      '<path d="M68 55 q5 7 0 12 q-6 -2 0 -12 Z" fill="#8FC3EE"/>' },
    { k: 'sleepy', name: '졸려요', inner:
      '<circle cx="50" cy="50" r="42" fill="#D9D4F5" stroke="#9E96D8" stroke-width="4"/>' +
      '<path d="M30 48 q7 6 14 0 M56 48 q7 6 14 0" fill="none" stroke="#4A4270" stroke-width="4.5" stroke-linecap="round"/>' +
      '<ellipse cx="50" cy="64" rx="5.5" ry="6.5" fill="#4A4270"/>' +
      '<path d="M64 22 h12 l-12 13 h12" fill="none" stroke="#7C74B8" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>' }
  ];
  var MOOD_MAP = {};
  MOODS.forEach(function (m) { MOOD_MAP[m.k] = m; });
  function moodSvg(k) { return '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">' + MOOD_MAP[k].inner + '</svg>'; }
  var MOOD_PLACEHOLDER_SVG = '<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><circle cx="50" cy="50" r="42" fill="#FFF4F5" stroke="#FFC9D2" stroke-width="4" stroke-dasharray="7 7"/><text x="50" y="66" text-anchor="middle" font-size="46" font-weight="800" fill="#FFB3C1" font-family="Pretendard,sans-serif">?</text></svg>';

  /* ── 프레임 7종 (viewBox 0 0 400 500, 카드 비율 4:5) ── */
  var FRAMES = [
    { id: 'none', name: '기본', fw: '⋯', border: { color: '#FFD1C9', w: 1.2, dash: [2.4, 2.2] }, motifs: [] },
    { id: 'heart', name: '하트', fw: '💗', border: { color: '#FFB3C1', w: 1.8, dash: [] }, motifs: [
      { k: 'heart', x: 38, y: 36, s: 0.48, r: -10 }, { k: 'heart', x: 362, y: 36, s: 0.48, r: 10 },
      { k: 'heart', x: 38, y: 464, s: 0.48, r: -170 }, { k: 'heart', x: 362, y: 464, s: 0.48, r: 170 },
      { k: 'heart', x: 200, y: 16, s: 0.34, r: 0 }, { k: 'heart', x: 200, y: 484, s: 0.34, r: 180 }
    ] },
    { id: 'cloud', name: '구름', fw: '☁️', border: { color: '#A9D8FF', w: 1.8, dash: [0.5, 3] }, motifs: [
      { k: 'cloud', x: 42, y: 40, s: 0.52, r: 0 }, { k: 'cloud', x: 358, y: 40, s: 0.52, r: 0 },
      { k: 'cloud', x: 42, y: 460, s: 0.52, r: 180 }, { k: 'cloud', x: 358, y: 460, s: 0.52, r: 180 },
      { k: 'sun', x: 350, y: 100, s: 0.38, r: 0 }
    ] },
    { id: 'rainbow', name: '무지개', fw: '🌈', border: { color: '#C9B6F7', w: 1.8, dash: [2.6, 2] }, motifs: [
      { k: 'rainbow', x: 40, y: 40, s: 0.54, r: 0 }, { k: 'rainbow', x: 360, y: 460, s: 0.54, r: 180 },
      { k: 'star', x: 352, y: 52, s: 0.34, r: 12 }, { k: 'star', x: 48, y: 448, s: 0.34, r: -12 }
    ] },
    { id: 'flower', name: '꽃', fw: '🌸', border: { color: '#9BE3C8', w: 1.8, dash: [] }, motifs: [
      { k: 'flower', x: 40, y: 40, s: 0.5, r: 0 }, { k: 'flower', x: 360, y: 40, s: 0.5, r: 18 },
      { k: 'flower', x: 40, y: 460, s: 0.5, r: -12 }, { k: 'flower', x: 360, y: 460, s: 0.5, r: 8 },
      { k: 'tulip', x: 200, y: 18, s: 0.36, r: 0 }, { k: 'tulip', x: 200, y: 482, s: 0.36, r: 180 }
    ] },
    { id: 'ribbon', name: '리본', fw: '🎀', border: { color: '#FFB3C1', w: 1.8, dash: [1.8, 2.2] }, motifs: [
      { k: 'ribbon', x: 44, y: 40, s: 0.52, r: -8 }, { k: 'ribbon', x: 356, y: 460, s: 0.52, r: 172 },
      { k: 'cherry', x: 354, y: 50, s: 0.38, r: 8 }, { k: 'clover', x: 46, y: 450, s: 0.38, r: -8 }
    ] },
    { id: 'star', name: '별빛', fw: '⭐', border: { color: '#FFD86B', w: 1.8, dash: [] }, motifs: [
      { k: 'star', x: 40, y: 40, s: 0.46, r: -8 }, { k: 'star', x: 360, y: 40, s: 0.46, r: 8 },
      { k: 'star', x: 40, y: 460, s: 0.46, r: 12 }, { k: 'star', x: 360, y: 460, s: 0.46, r: -12 },
      { k: 'moon', x: 348, y: 100, s: 0.4, r: 0 }, { k: 'heart', x: 52, y: 100, s: 0.3, r: -8 }
    ] }
  ];
  var FRAME_MAP = {};
  FRAMES.forEach(function (f) { FRAME_MAP[f.id] = f; });

  /* ── 우정 문답 질문 ───────────────────────────── */
  var QUESTIONS = [
    '오늘 제일 고마웠던 친구는?',
    '친구에게 해주고 싶은 칭찬 한마디!',
    '오늘 우리 반에서 제일 웃긴 순간은?',
    '제일 친한 친구와 같이 하고 싶은 놀이는?',
    '친구에게 비밀을 하나 말한다면?',
    '오늘 친구를 웃게 만든 일은?',
    '가장 기억에 남는 생일 파티는?',
    '친구와 함께 가고 싶은 곳은?',
    '내가 가진 장점 3가지는?',
    '오늘 가장 용감했던 순간은?',
    '친구에게 듣고 싶은 말은?',
    '우리 우정을 한 단어로 말하면?',
    '친구와 나눠 먹고 싶은 간식은?',
    '10년 뒤 친구와 뭘 하고 있을까?',
    '친구가 슬플 때 어떻게 위로해 줄까?',
    '오늘 새로 알게 된 것은?'
  ];
  function defaultQa(date) {
    var n = dayNumber(date);
    var L = QUESTIONS.length;
    return [
      { q: QUESTIONS[((n % L) + L) % L], a: '' },
      { q: QUESTIONS[(((n + 5) % L) + L) % L], a: '' }
    ];
  }
  function nextQuestion(current, allSlots) {
    var used = [];
    (allSlots || []).forEach(function (x) { used.push(x.q); });
    var pool = QUESTIONS.filter(function (q) { return q !== current && used.indexOf(q) < 0; });
    if (!pool.length) pool = QUESTIONS.filter(function (q) { return q !== current; });
    return pool[Math.floor(Math.random() * pool.length)] || QUESTIONS[0];
  }

  /* ── 상태 ─────────────────────────────────────── */
  function freshEntry(date) {
    return { date: date, mood: null, text: '', qa: defaultQa(date), stickers: [], frame: 'none', updatedAt: 0 };
  }
  function normalizeEntry(e, date) {
    var out = freshEntry(date);
    if (!e || typeof e !== 'object') return out;
    out.mood = (e.mood && MOOD_MAP[e.mood]) ? e.mood : null;
    out.text = String(e.text == null ? '' : e.text).slice(0, MAX_TEXT);
    if (Array.isArray(e.qa) && e.qa.length) {
      out.qa = e.qa.slice(0, MAX_QA).map(function (x) {
        return { q: String((x && x.q) || '').slice(0, 44), a: String((x && x.a) || '').slice(0, MAX_ANS) };
      });
      if (!out.qa.length) out.qa = defaultQa(date);
    }
    if (Array.isArray(e.stickers)) {
      out.stickers = e.stickers.filter(function (s) { return s && STICKER_MAP[s.k]; }).map(function (s) {
        return {
          id: String(s.id || ('st-' + uid())), k: s.k,
          x: clamp(Number(s.x) || 50, 0, 100), y: clamp(Number(s.y) || 50, 0, 100),
          s: clamp(Number(s.s) || 20, 8, 48), r: Number(s.r) || 0
        };
      });
    }
    out.frame = FRAME_MAP[e.frame] ? e.frame : 'none';
    out.updatedAt = Number(e.updatedAt) || 0;
    return out;
  }
  function loadState() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { raw = null; }
    var st = { v: 1, entries: {}, ui: {} };
    if (!raw || typeof raw !== 'object') return st;
    if (raw.entries && typeof raw.entries === 'object') {
      Object.keys(raw.entries).forEach(function (k) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k) && raw.entries[k] && typeof raw.entries[k] === 'object') {
          var ne = normalizeEntry(raw.entries[k], k);
          if (hasContent(ne)) st.entries[k] = ne;
        }
      });
    }
    if (raw.ui && typeof raw.ui === 'object') {
      if (/^\d{4}-\d{2}-\d{2}$/.test(raw.ui.date || '')) st.ui.date = raw.ui.date;
      if (['write', 'deco', 'archive'].indexOf(raw.ui.tab) >= 0) st.ui.tab = raw.ui.tab;
    }
    return st;
  }
  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* 저장 불가 브라우저 */ }
  }
  function hasContent(e) {
    if (!e) return false;
    if (e.mood) return true;
    if (String(e.text || '').trim()) return true;
    if ((e.qa || []).some(function (x) { return String(x.a || '').trim(); })) return true;
    if ((e.stickers || []).length) return true;
    return false;
  }

  var state = loadState();
  var curDate = (state.ui.date && state.ui.date <= todayStr()) ? state.ui.date : todayStr();
  var cur = state.entries[curDate] ? normalizeEntry(state.entries[curDate], curDate) : freshEntry(curDate);
  var selStickerId = null;
  var saveTimer = null;
  var curToday = todayStr();

  /* ── 저장 흐름 ────────────────────────────────── */
  function flashSaved() {
    var el = $('#saveState');
    if (!hasContent(cur)) { el.textContent = '아직 비어 있어요'; el.classList.remove('is-saved'); return; }
    var t = new Date();
    el.textContent = '자동 저장됨 ✓ ' + pad2(t.getHours()) + ':' + pad2(t.getMinutes());
    el.classList.add('is-saved');
  }
  function persistCur() {
    if (hasContent(cur)) {
      cur.updatedAt = Date.now();
      state.entries[curDate] = cur;
    } else {
      delete state.entries[curDate];
    }
    state.ui.date = curDate;
    saveState();
    flashSaved();
  }
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { saveTimer = null; persistCur(); }, 320);
  }
  function flushSave() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; persistCur(); }
  }
  window.addEventListener('beforeunload', flushSave);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) flushSave();
    else if (todayStr() !== curToday) { curToday = todayStr(); refreshDateLabels(); }
  });

  /* ── 토스트 · 컨페티 ──────────────────────────── */
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg; el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2300);
  }
  function prefersReduced() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function confetti(n) {
    if (prefersReduced()) return;
    var layer = $('#confettiLayer');
    var colors = ['#FF8A9B', '#FFD86B', '#9BE3C8', '#B79CFF', '#A9D8FF', '#FFB6C8'];
    for (var i = 0; i < n; i++) {
      var p = document.createElement('span');
      p.className = 'confetti-piece';
      p.style.left = (Math.random() * 100) + 'vw';
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
      p.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
      p.style.width = (6 + Math.random() * 7) + 'px';
      p.style.height = (9 + Math.random() * 8) + 'px';
      p.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
      p.style.animationDuration = (1.6 + Math.random() * 1.1) + 's';
      p.style.animationDelay = (Math.random() * 0.2) + 's';
      layer.appendChild(p);
      (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3200); })(p);
    }
  }

  /* ── 시트 공통 ────────────────────────────────── */
  var lastFocus = null;
  var revokeUrl = null;
  function openSheet(title, html, onMount) {
    lastFocus = document.activeElement;
    $('#sheetTitle').textContent = title;
    $('#sheetBody').innerHTML = html;
    $('#sheetBackdrop').hidden = false;
    document.body.style.overflow = 'hidden';
    if (onMount) onMount($('#sheetBody'));
  }
  function closeSheet() {
    $('#sheetBackdrop').hidden = true;
    $('#sheetBody').innerHTML = '';
    document.body.style.overflow = '';
    if (revokeUrl) { try { URL.revokeObjectURL(revokeUrl); } catch (e) {} revokeUrl = null; }
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
    lastFocus = null;
  }
  $('#sheetClose').addEventListener('click', closeSheet);
  $('#sheetBackdrop').addEventListener('click', function (e) { if (e.target === $('#sheetBackdrop')) closeSheet(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#sheetBackdrop').hidden) closeSheet(); });
  function confirmSheet(title, msg, okLabel, okCls, onOk) {
    openSheet(title,
      '<p class="confirm-msg">' + esc(msg) + '</p>' +
      '<div class="sheet-actions">' +
        '<button class="btn btn-white btn-lg" type="button" id="cfNo">취소</button>' +
        '<button class="btn ' + okCls + ' btn-lg" type="button" id="cfYes">' + esc(okLabel) + '</button>' +
      '</div>',
      function (body) {
        body.querySelector('#cfNo').addEventListener('click', closeSheet);
        body.querySelector('#cfYes').addEventListener('click', function () { closeSheet(); onOk(); });
      });
  }

  /* ── 쓰기 화면 ────────────────────────────────── */
  function dateSubLabel(date) {
    var t = todayStr();
    if (date === t) return '오늘';
    if (date === addDays(t, -1)) return '어제';
    if (parseYmd(date).getFullYear() !== parseYmd(t).getFullYear()) return parseYmd(date).getFullYear() + '년';
    return '지난 일기';
  }
  function refreshDateLabels() {
    $('#dayLabel').textContent = fmtLong(curDate);
    $('#daySub').textContent = dateSubLabel(curDate);
    var picker = $('#dayPicker');
    picker.value = curDate;
    picker.max = todayStr();
    $('#dayNext').disabled = curDate >= todayStr();
  }
  function renderMoodGrid() {
    $('#moodGrid').innerHTML = MOODS.map(function (m) {
      var on = cur.mood === m.k;
      return '<button class="mood-btn' + (on ? ' is-on' : '') + '" type="button" data-mood="' + m.k + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="mood-face" aria-hidden="true">' + moodSvg(m.k) + '</span>' +
        '<span class="mood-name">' + m.name + '</span></button>';
    }).join('');
    $('#moodHint').textContent = cur.mood ? MOOD_MAP[cur.mood].name + ' 기분이에요' : '하나를 골라 봐요';
  }
  function renderQaList() {
    $('#qaList').innerHTML = cur.qa.map(function (qa, i) {
      return '<div class="qa-slot" data-i="' + i + '">' +
        '<div class="qa-qrow">' +
          '<span class="qa-badge" aria-hidden="true">Q</span>' +
          '<p class="qa-q">' + esc(qa.q) + '</p>' +
          '<button class="qa-shuffle" type="button" data-act="shuffleQa" aria-label="다른 질문으로 바꾸기">🎲</button>' +
        '</div>' +
        '<input class="qa-a" type="text" maxlength="' + MAX_ANS + '" autocomplete="off" placeholder="짧게 답해 봐요 (' + MAX_ANS + '자까지)" aria-label="우정 문답 답 ' + (i + 1) + '" value="' + esc(qa.a) + '">' +
      '</div>';
    }).join('');
    $('#btnMoreQa').hidden = cur.qa.length >= MAX_QA;
  }
  function renderWriteFull() {
    refreshDateLabels();
    renderMoodGrid();
    var ta = $('#diaryText');
    ta.value = cur.text;
    $('#charCount').textContent = cur.text.length + ' / ' + MAX_TEXT;
    renderQaList();
    if (hasContent(cur)) flashSaved(); else { $('#saveState').textContent = '아직 비어 있어요'; $('#saveState').classList.remove('is-saved'); }
  }
  function setDate(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || date > todayStr()) { refreshDateLabels(); return; }
    flushSave();
    curDate = date;
    cur = state.entries[curDate] ? normalizeEntry(state.entries[curDate], curDate) : freshEntry(curDate);
    selStickerId = null;
    state.ui.date = curDate;
    saveState();
    renderWriteFull();
    renderDeco();
  }

  /* ── 꾸미기 화면 ──────────────────────────────── */
  function renderFrameRow() {
    $('#frameRow').innerHTML = FRAMES.map(function (f) {
      var on = f.id === cur.frame;
      return '<button class="frame-chip' + (on ? ' is-on' : '') + '" type="button" data-frame="' + f.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="fw" aria-hidden="true">' + f.fw + '</span><span>' + f.name + '</span></button>';
    }).join('');
    $('#frameName').textContent = (FRAME_MAP[cur.frame] || FRAMES[0]).name + ' 프레임';
  }
  function renderTray() {
    $('#stickerTray').innerHTML = STICKERS.map(function (st) {
      return '<button class="stk-btn" type="button" data-k="' + st.k + '" aria-label="' + st.name + ' 스티커 붙이기" title="' + st.name + '">' + stickerSvg(st.k) + '</button>';
    }).join('');
  }
  function buildFrameSvg(frameId) {
    var f = FRAME_MAP[frameId] || FRAMES[0];
    var b = f.border;
    var rect = '<rect x="11" y="11" width="378" height="478" rx="24" fill="none" stroke="' + b.color + '" stroke-width="' + b.w + '"' +
      (b.dash.length ? ' stroke-dasharray="' + b.dash.join(' ') + '" stroke-linecap="round"' : '') + '/>';
    var motifs = f.motifs.map(function (m) {
      return '<g transform="translate(' + m.x + ',' + m.y + ') rotate(' + m.r + ') scale(' + m.s + ') translate(-50,-50)">' + STICKER_MAP[m.k].inner + '</g>';
    }).join('');
    return '<svg viewBox="0 0 400 500" aria-hidden="true" focusable="false">' + rect + motifs + '</svg>';
  }
  function renderCard() {
    $('#cardDate').textContent = fmtDot(curDate);
    $('#cardFoot').textContent = '오늘의 비밀 일기 · ' + fmtShort(curDate);
    if (cur.mood) {
      $('#cardMoodFace').innerHTML = moodSvg(cur.mood);
      $('#cardMoodName').textContent = MOOD_MAP[cur.mood].name;
    } else {
      $('#cardMoodFace').innerHTML = MOOD_PLACEHOLDER_SVG;
      $('#cardMoodName').textContent = '기분을 골라요';
    }
    var txt = $('#cardText');
    if (cur.text.trim()) { txt.textContent = cur.text; txt.classList.remove('is-empty'); }
    else { txt.textContent = '아직 일기가 비어 있어요 ✏️'; txt.classList.add('is-empty'); }
    var qaHtml = cur.qa.filter(function (x) { return String(x.a || '').trim(); }).map(function (x) {
      return '<div class="qa-item"><p class="q">Q. ' + esc(x.q) + '</p><p class="a">' + esc(x.a) + '</p></div>';
    }).join('');
    $('#cardQa').innerHTML = qaHtml;
    // 글자가 많은 날은 카드 안 글자 크기를 줄여 넘침을 막아요 (PNG도 같은 방식으로 줄여 그려요)
    var cardEl = $('#cardPreview');
    cardEl.style.setProperty('--ts', '1');
    if (!txt.classList.contains('is-empty')) {
      var ts = 1;
      while (txt.scrollHeight > txt.clientHeight + 1 && ts > 0.58) {
        ts = Math.round((ts - 0.04) * 100) / 100;
        cardEl.style.setProperty('--ts', String(ts));
      }
    }
    $('#cardFrame').innerHTML = buildFrameSvg(cur.frame);
    // 스티커
    var wrap = $('#cardStickers');
    if (!cur.stickers.length) { wrap.innerHTML = ''; }
    else {
      wrap.innerHTML = cur.stickers.map(function (st) {
        return '<div class="stk' + (st.id === selStickerId ? ' is-sel' : '') + '" data-sid="' + esc(st.id) + '" ' +
          'style="left:' + st.x + '%;top:' + st.y + '%;width:' + st.s + 'cqw;--r:' + st.r + 'deg" role="img" aria-label="' + STICKER_MAP[st.k].name + ' 스티커">' +
          stickerSvg(st.k) + '</div>';
      }).join('');
    }
    var sel = findSticker(selStickerId);
    if (!sel) selStickerId = null;
    $('#selBar').hidden = !sel;
    var chips = $$('#frameRow .frame-chip');
    chips.forEach(function (c) { var on = c.dataset.frame === cur.frame; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $('#frameName').textContent = (FRAME_MAP[cur.frame] || FRAMES[0]).name + ' 프레임';
  }
  function renderDeco() {
    if (!$('#frameRow').children.length) renderFrameRow();
    if (!$('#stickerTray').children.length) renderTray();
    renderCard();
  }
  function findSticker(id) {
    if (!id) return null;
    for (var i = 0; i < cur.stickers.length; i++) if (cur.stickers[i].id === id) return cur.stickers[i];
    return null;
  }
  function selectSticker(id) {
    selStickerId = findSticker(id) ? id : null;
    $$('#cardStickers .stk').forEach(function (el) { el.classList.toggle('is-sel', el.dataset.sid === selStickerId); });
    $('#selBar').hidden = !selStickerId;
  }
  function addSticker(k) {
    if (!STICKER_MAP[k]) return;
    var st = {
      id: 'st-' + uid(), k: k,
      x: 28 + Math.round(Math.random() * 44),
      y: 46 + Math.round(Math.random() * 30),
      s: 20 + Math.round(Math.random() * 4),
      r: Math.round(Math.random() * 24 - 12)
    };
    cur.stickers.push(st);
    selStickerId = st.id;
    persistCur(); renderCard();
    toast(STICKER_MAP[k].name + ' 스티커를 붙였어요!');
  }
  function stickerAction(act) {
    var st = findSticker(selStickerId);
    if (!st) return;
    if (act === 'smaller') st.s = Math.max(8, Math.round(st.s * 0.85 * 10) / 10);
    else if (act === 'bigger') st.s = Math.min(48, Math.round(st.s * 1.18 * 10) / 10);
    else if (act === 'rotate') st.r = (st.r + 15) % 360;
    else if (act === 'front') {
      cur.stickers = cur.stickers.filter(function (x) { return x.id !== st.id; }).concat([st]);
    } else if (act === 'remove') {
      cur.stickers = cur.stickers.filter(function (x) { return x.id !== st.id; });
      selStickerId = null;
    }
    persistCur(); renderCard();
  }

  // 드래그(끌어서 옮기기)
  var drag = null;
  var cardEl = $('#cardPreview');
  var stickersEl = $('#cardStickers');
  stickersEl.addEventListener('pointerdown', function (e) {
    var el = e.target.closest ? e.target.closest('.stk') : null;
    if (!el) { selectSticker(null); return; }
    var id = el.dataset.sid;
    if (!findSticker(id)) return;
    selectSticker(id);
    var rect = cardEl.getBoundingClientRect();
    drag = { id: id, el: el, pid: e.pointerId, rect: rect, sx: e.clientX, sy: e.clientY, moved: false };
    try { el.setPointerCapture(e.pointerId); } catch (err) {}
    el.classList.add('is-drag');
    e.preventDefault();
  });
  stickersEl.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.pid) return;
    var st = findSticker(drag.id); if (!st) return;
    var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
    if (!drag.moved) return;
    var r = drag.rect;
    st.x = clamp(Math.round(((e.clientX - r.left) / r.width) * 1000) / 10, 0, 100);
    st.y = clamp(Math.round(((e.clientY - r.top) / r.height) * 1000) / 10, 0, 100);
    drag.el.style.left = st.x + '%';
    drag.el.style.top = st.y + '%';
  });
  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.pid)) return;
    var d = drag; drag = null;
    try { d.el.classList.remove('is-drag'); } catch (err) {}
    if (d.moved) persistCur();
  }
  stickersEl.addEventListener('pointerup', endDrag);
  stickersEl.addEventListener('pointercancel', endDrag);

  /* ── 보관함 ───────────────────────────────────── */
  function allEntries() {
    return Object.keys(state.entries).map(function (k) { return normalizeEntry(state.entries[k], k); })
      .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  }
  function openEntry(date) {
    setDate(date);
    switchTab('deco');
  }
  function askDeleteEntry(date) {
    confirmSheet('일기 삭제', fmtLong(date) + ' 일기를 지울까요? 되돌릴 수 없어요.', '지우기', 'btn-danger', function () {
      delete state.entries[date];
      saveState();
      if (date === curDate) {
        cur = freshEntry(curDate); selStickerId = null;
        renderWriteFull(); renderCard();
      }
      renderArchive();
      toast('일기를 지웠어요');
    });
  }
  function renderArchive() {
    var entries = allEntries();
    var stats = $('#arcStats');
    var mk = todayStr().slice(0, 7);
    var monthCount = entries.filter(function (e) { return e.date.slice(0, 7) === mk; }).length;
    var moodCount = {}, topMood = null;
    entries.forEach(function (e) { if (e.mood) { moodCount[e.mood] = (moodCount[e.mood] || 0) + 1; } });
    Object.keys(moodCount).forEach(function (k) { if (!topMood || moodCount[k] > moodCount[topMood]) topMood = k; });
    var stickerTotal = entries.reduce(function (s, e) { return s + e.stickers.length; }, 0);
    stats.innerHTML =
      '<div class="stat-card"><small>이번 달 일기</small><b>' + monthCount + '편</b></div>' +
      '<div class="stat-card"><small>가장 많은 기분</small>' +
        (topMood ? '<span class="stat-face" aria-hidden="true">' + moodSvg(topMood) + '</span><b>' + MOOD_MAP[topMood].name + '</b>' : '<b>아직 없어요</b>') +
      '</div>' +
      '<div class="stat-card"><small>붙인 스티커</small><b>' + stickerTotal + '개</b></div>';

    var list = $('#arcList');
    if (!entries.length) {
      list.innerHTML = '<div class="empty">' +
        '<svg class="empty-art" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><rect x="20" y="10" width="60" height="80" rx="12" fill="#FFF6F8" stroke="#F2C6CE" stroke-width="3.5"/><path d="M32 30 H68 M32 44 H68 M32 58 H56" stroke="#F2C6CE" stroke-width="3.5" stroke-linecap="round"/><path d="M70 72 C60 66 56 60 56 55 C56 51 60 48 64 48 C66 48 68 50 70 53 C72 50 74 48 76 48 C80 48 84 51 84 55 C84 60 80 66 70 72 Z" fill="#FF8A9B" stroke="#F26D82" stroke-width="3" transform="translate(-12 -4) scale(1.06)"/></svg>' +
        '<b>아직 일기가 없어요</b>' +
        '<span>오늘의 기분을 고르고 첫 일기를 써 보면 여기에 차곡차곡 모여요.</span>' +
        '<button class="btn btn-coral" id="arcGoWrite" type="button" style="margin-top:10px;min-height:48px">첫 일기 쓰러 가기 ✏️</button>' +
      '</div>';
      var go = $('#arcGoWrite');
      if (go) go.addEventListener('click', function () { setDate(todayStr()); switchTab('write'); });
      return;
    }
    list.innerHTML = entries.map(function (e) {
      var d = parseYmd(e.date);
      var snippet = e.text.trim() || (e.qa.filter(function (x) { return x.a.trim(); }).map(function (x) { return 'Q. ' + x.q + ' ' + x.a; })[0]) || '스티커로 꾸민 날';
      var chips = '';
      if (e.mood) chips += '<span class="arc-chip coral">' + MOOD_MAP[e.mood].name + '</span>';
      if (e.frame && e.frame !== 'none' && FRAME_MAP[e.frame]) chips += '<span class="arc-chip">' + FRAME_MAP[e.frame].fw + ' ' + FRAME_MAP[e.frame].name + '</span>';
      if (e.stickers.length) chips += '<span class="arc-chip">스티커 ' + e.stickers.length + '</span>';
      return '<div class="arc-item" data-date="' + e.date + '" role="button" tabindex="0" aria-label="' + esc(fmtLong(e.date)) + ' 일기 열기">' +
        '<div class="arc-date"><b>' + d.getDate() + '</b><small>' + (d.getMonth() + 1) + '월 ' + DAY_KR[d.getDay()] + '</small></div>' +
        '<div class="arc-main">' +
          '<div class="arc-top">' + (e.mood ? '<span class="arc-face" aria-hidden="true">' + moodSvg(e.mood) + '</span>' : '') + '<b>' + esc(fmtLong(e.date)) + '</b></div>' +
          '<p class="arc-text">' + esc(snippet) + '</p>' +
          '<div class="arc-chips">' + chips + '</div>' +
        '</div>' +
        '<button class="arc-del" type="button" data-act="delEntry" aria-label="' + esc(fmtLong(e.date)) + ' 일기 삭제"><span>✕</span></button>' +
      '</div>';
    }).join('');
  }

  /* ── 공유 글 ──────────────────────────────────── */
  function shareText() {
    var lines = [];
    lines.push('✏️ 비밀 스티커 일기 · ' + fmtKR(curDate));
    if (cur.mood) lines.push('오늘의 기분: ' + MOOD_MAP[cur.mood].name);
    if (cur.text.trim()) lines.push(cur.text.trim());
    cur.qa.forEach(function (x) {
      if (String(x.a || '').trim()) lines.push('Q. ' + x.q + ' → ' + x.a.trim());
    });
    lines.push('');
    lines.push('비밀 스티커 일기 — 무료 앱 (광고·결제 없음)');
    lines.push(APP_URL);
    return lines.join('\n');
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta);
      ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function downloadBlob(blob, name) {
    var a = document.createElement('a');
    var url = URL.createObjectURL(blob);
    a.href = url; a.download = name; a.style.display = 'none';
    document.body.appendChild(a); a.click();
    setTimeout(function () { try { URL.revokeObjectURL(url); a.parentNode.removeChild(a); } catch (e) {} }, 1500);
  }
  function canvasToBlob(c) {
    return new Promise(function (resolve) {
      if (c.toBlob) { c.toBlob(function (b) { resolve(b); }, 'image/png'); return; }
      var bin = atob(c.toDataURL('image/png').split(',')[1]);
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      resolve(new Blob([arr], { type: 'image/png' }));
    });
  }

  /* ── PNG 카드 렌더링 (1080×1350) ───────────────── */
  function rrect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function glow(ctx, x, y, r, color) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function fitText(ctx, text, maxW) {
    var t = String(text);
    if (ctx.measureText(t).width <= maxW) return t;
    while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  }
  function wrapLines(ctx, text, maxW) {
    var out = [];
    String(text == null ? '' : text).split('\n').forEach(function (par) {
      if (!par.length) { out.push(''); return; }
      var words = par.split(' ');
      var line = '';
      words.forEach(function (w) {
        var test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width <= maxW) { line = test; return; }
        if (line) { out.push(line); line = ''; }
        if (ctx.measureText(w).width > maxW) {
          var chunk = '';
          for (var i = 0; i < w.length; i++) {
            var t2 = chunk + w[i];
            if (ctx.measureText(t2).width > maxW && chunk) { out.push(chunk); chunk = w[i]; }
            else chunk = t2;
          }
          line = chunk;
        } else line = w;
      });
      out.push(line);
    });
    return out.length ? out : [''];
  }
  function svgDataUrl(inner) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' + inner + '</svg>');
  }
  function loadImg(url) {
    return new Promise(function (res) {
      var im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { res(null); };
      im.src = url;
    });
  }
  function preloadForEntry(entry) {
    var imgs = { mood: null, stickers: {}, frame: {} };
    var jobs = [];
    var frame = FRAME_MAP[entry.frame] || FRAMES[0];
    if (entry.mood && MOOD_MAP[entry.mood]) {
      jobs.push(loadImg(svgDataUrl(MOOD_MAP[entry.mood].inner)).then(function (im) { imgs.mood = im; }));
    }
    entry.stickers.forEach(function (st) {
      if (!imgs.stickers[st.k]) jobs.push(loadImg(svgDataUrl(STICKER_MAP[st.k].inner)).then(function (im) { imgs.stickers[st.k] = im; }));
    });
    frame.motifs.forEach(function (m) {
      if (!imgs.frame[m.k]) jobs.push(loadImg(svgDataUrl(STICKER_MAP[m.k].inner)).then(function (im) { imgs.frame[m.k] = im; }));
    });
    return Promise.all(jobs).then(function () { return imgs; });
  }
  function drawImgRot(ctx, img, cx, cy, side, deg) {
    if (!img) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((deg || 0) * Math.PI / 180);
    ctx.drawImage(img, -side / 2, -side / 2, side, side);
    ctx.restore();
  }
  function drawDiaryCard(ctx, entry, imgs) {
    var W = 1080, H = 1350, C = CQ;
    var F = '"Pretendard","Noto Sans KR","Apple SD Gothic Neo",sans-serif';
    var FS = '"Noto Serif KR","Nanum Myeongjo",Georgia,serif';

    // 크림 배경 + 파스텔 블롭 + 도트
    ctx.fillStyle = '#FFF9F1'; ctx.fillRect(0, 0, W, H);
    glow(ctx, 50, 50, 440, 'rgba(255,158,176,.44)');
    glow(ctx, 1030, 80, 420, 'rgba(201,182,247,.40)');
    glow(ctx, 1030, 1310, 460, 'rgba(255,224,138,.44)');
    glow(ctx, 50, 1310, 420, 'rgba(169,216,255,.38)');
    ctx.fillStyle = 'rgba(242,109,130,.12)';
    var step = 5 * C;
    for (var gy = step / 2; gy < H; gy += step) {
      for (var gx = step / 2; gx < W; gx += step) { ctx.beginPath(); ctx.arc(gx, gy, 4.2, 0, 6.29); ctx.fill(); }
    }

    var padX = 12 * C, top = 17 * C, bottom = 16 * C;
    var contentW = W - padX * 2;
    var limit = H - bottom;
    var y = top;

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    // 헤더
    ctx.fillStyle = '#7A5C6E'; ctx.font = '800 ' + (3.2 * C) + 'px ' + F;
    ctx.fillText(fmtDot(entry.date), padX, y + 3.2 * C);
    ctx.textAlign = 'right'; ctx.fillStyle = '#C99AA8'; ctx.font = '700 ' + (2.3 * C) + 'px ' + FS;
    try { ctx.letterSpacing = (0.18 * 2.3 * C) + 'px'; } catch (e) {}
    ctx.fillText('SECRET DIARY', W - padX, y + 3.1 * C);
    try { ctx.letterSpacing = '0px'; } catch (e) {}
    ctx.textAlign = 'left';
    var headBottom = y + 5.6 * C;
    ctx.strokeStyle = '#F0CFCB'; ctx.lineWidth = 2.6; ctx.setLineDash([10, 10]);
    ctx.beginPath(); ctx.moveTo(padX, headBottom); ctx.lineTo(W - padX, headBottom); ctx.stroke();
    ctx.setLineDash([]);

    // 기분
    y = headBottom + 4.2 * C;
    var face = 14 * C;
    if (imgs.mood) {
      ctx.drawImage(imgs.mood, padX, y, face, face);
    } else {
      ctx.save();
      ctx.strokeStyle = '#FFC9D2'; ctx.lineWidth = 6; ctx.setLineDash([12, 12]);
      ctx.beginPath(); ctx.arc(padX + face / 2, y + face / 2, face / 2 - 4, 0, 6.29); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#FFB3C1'; ctx.font = '800 ' + (6 * C) + 'px ' + F;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('?', padX + face / 2, y + face / 2 + 2);
      ctx.restore();
    }
    var tx = padX + face + 3.2 * C;
    ctx.fillStyle = '#C0A3AE'; ctx.font = '700 ' + (2.6 * C) + 'px ' + F;
    ctx.fillText('오늘의 기분', tx, y + 3 * C);
    ctx.fillStyle = '#4A3B52'; ctx.font = '900 ' + (5.8 * C) + 'px ' + FS;
    ctx.fillText(fitText(ctx, entry.mood ? MOOD_MAP[entry.mood].name : '기분을 골라요', contentW - face - 3.2 * C), tx, y + 11.4 * C);
    y += face + 4.4 * C;

    // 본문 + 우정 문답: 글자 크기를 단계적으로 줄여 맞춘다
    var scales = [1, 0.96, 0.92, 0.88, 0.84, 0.8, 0.76, 0.72, 0.68, 0.64, 0.6, 0.56, 0.52];
    var txt = entry.text.trim() ? entry.text : '아직 일기가 비어 있어요 ✏️';
    var isEmptyText = !entry.text.trim();
    var qaItems = entry.qa.filter(function (x) { return String(x.a || '').trim(); });
    var plan = null;
    for (var si = 0; si < scales.length; si++) {
      var S = scales[si];
      var fsT = 4.1 * C * S, lhT = fsT * 1.72;
      ctx.font = '500 ' + fsT + 'px ' + F;
      var tLines = wrapLines(ctx, txt, contentW);
      var tH = tLines.length * lhT;
      var blocks = [], qaH = 0;
      var gapB = 2.4 * C * S;
      for (var qi = 0; qi < qaItems.length; qi++) {
        var fsQ = 2.9 * C * S, fsA = 3.5 * C * S;
        var padB = 2.2 * C * S, padXq = 3 * C * S;
        var innerW = contentW - padXq * 2 - 2 * C * S;
        ctx.font = '800 ' + fsQ + 'px ' + F;
        var qL = wrapLines(ctx, 'Q. ' + qaItems[qi].q, innerW);
        ctx.font = '600 ' + fsA + 'px ' + F;
        var aL = wrapLines(ctx, qaItems[qi].a, innerW);
        var bH = padB * 2 + qL.length * fsQ * 1.45 + 0.9 * C * S + aL.length * fsA * 1.55;
        blocks.push({ qL: qL, aL: aL, qH: qL.length * fsQ * 1.45, aH: aL.length * fsA * 1.55, h: bH });
        qaH += bH + (qi ? gapB : 0);
      }
      var qaTotal = blocks.length ? (3.2 * C * S + qaH) : 0;
      var footH = 2.6 * C + 2.3 * C;
      if (y + tH + 3.2 * C * S + qaTotal + footH <= limit || si === scales.length - 1) {
        plan = { S: S, fsT: fsT, lhT: lhT, tLines: tLines, tH: tH, blocks: blocks, qaH: qaH, qaTotal: qaTotal, gapB: gapB, footH: footH, isEmptyText: isEmptyText };
        break;
      }
    }
    var S2 = plan.S;
    // 일기 본문
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = plan.isEmptyText ? '#C9B3BC' : '#57445F';
    ctx.font = (plan.isEmptyText ? '500 ' : '500 ') + plan.fsT + 'px ' + F;
    var ty = y;
    plan.tLines.forEach(function (ln, i) {
      ctx.fillText(ln, padX, ty + plan.fsT * 0.88 + i * plan.lhT);
    });
    // 우정 문답 (아래쪽에 붙임)
    var qaTop = Math.max(ty + plan.tH + 3.2 * C * S2, limit - plan.footH - plan.qaTotal);
    var by = qaTop + 3.2 * C * S2;
    plan.blocks.forEach(function (b, bi) {
      var fsQ = 2.9 * C * S2, fsA = 3.5 * C * S2;
      var padB = 2.2 * C * S2, padXq = 3 * C * S2;
      rrect(ctx, padX, by, contentW, b.h, 3 * C * S2);
      ctx.fillStyle = 'rgba(255,255,255,.70)'; ctx.fill();
      ctx.strokeStyle = '#F6E1E4'; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.fillStyle = '#E8576E'; ctx.font = '800 ' + fsQ + 'px ' + F;
      b.qL.forEach(function (ln, i) {
        ctx.fillText(ln, padX + padXq, by + padB + fsQ * 0.9 + i * fsQ * 1.45);
      });
      ctx.fillStyle = '#57445F'; ctx.font = '600 ' + fsA + 'px ' + F;
      var aTop = by + padB + b.qH + 0.9 * C * S2;
      b.aL.forEach(function (ln, i) {
        ctx.fillText(ln, padX + padXq, aTop + fsA * 0.9 + i * fsA * 1.55);
      });
      by += b.h + plan.gapB;
    });
    // 푸터
    ctx.fillStyle = '#C0A3AE'; ctx.font = '700 ' + (2.3 * C) + 'px ' + F;
    ctx.fillText('오늘의 비밀 일기 · ' + fmtShort(entry.date), padX, limit);

    // 프레임 + 스티커 (카드 모서리 둥글게 클립)
    ctx.save();
    rrect(ctx, 0, 0, W, H, 72); ctx.clip();
    var f = FRAME_MAP[entry.frame] || FRAMES[0];
    var k = W / 400; // 2.7
    var bd = f.border;
    rrect(ctx, 11 * k, 11 * k, 378 * k, 478 * k, 24 * k);
    ctx.strokeStyle = bd.color; ctx.lineWidth = bd.w * k;
    if (bd.dash.length) { ctx.setLineDash(bd.dash.map(function (d) { return d * k; })); ctx.lineCap = 'round'; }
    ctx.stroke();
    ctx.setLineDash([]);
    f.motifs.forEach(function (m) {
      var img = imgs.frame[m.k];
      if (img) drawImgRot(ctx, img, m.x * k, m.y * k, 100 * m.s * k, m.r);
    });
    entry.stickers.forEach(function (st) {
      var img = imgs.stickers[st.k];
      if (img) drawImgRot(ctx, img, (st.x / 100) * W, (st.y / 100) * H, st.s * C, st.r);
    });
    ctx.restore();
  }
  function fontsReady() {
    return new Promise(function (res) {
      var done = false;
      function fin() { if (!done) { done = true; res(); } }
      try {
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(fin); else fin();
      } catch (e) { fin(); }
      setTimeout(fin, 1500);
    });
  }
  function buildCardCanvas(entry) {
    return preloadForEntry(entry).then(function (imgs) {
      return fontsReady().then(function () {
        var c = document.createElement('canvas');
        c.width = 1080; c.height = 1350;
        var ctx = c.getContext('2d');
        drawDiaryCard(ctx, entry, imgs);
        return c;
      });
    });
  }
  function exportPng() {
    flushSave();
    var snapshot = JSON.parse(JSON.stringify(cur));
    return buildCardCanvas(snapshot).then(canvasToBlob);
  }

  /* ── PNG 저장 · 퀵쉐어 ────────────────────────── */
  function savePng() {
    var entry = cur;
    if (!hasContent(entry)) { toast('먼저 기분이나 일기를 적어 주세요 ✏️'); return; }
    exportPng().then(function (blob) {
      downloadBlob(blob, 'secret-sticker-diary-' + curDate + '.png');
      toast('PNG 카드를 저장했어요! 🖼');
      confetti(14);
    }).catch(function () { toast('이미지를 만들지 못했어요'); });
  }
  function openShareFallback(blob) {
    var url = URL.createObjectURL(blob);
    revokeUrl = url;
    var txt = shareText();
    openSheet('카드가 완성됐어요!',
      '<div class="share-preview"><img id="shareImg" alt="비밀 스티커 일기 카드 미리보기" src="' + url + '"></div>' +
      '<div class="share-actions">' +
        '<button class="btn btn-coral" id="shSave" type="button">🖼 PNG 저장</button>' +
        '<button class="btn btn-white" id="shCopy" type="button">📋 일기 글 복사</button>' +
        '<button class="btn btn-soft btn-wide" id="shClose2" type="button">닫기</button>' +
      '</div>' +
      '<p class="hint">이 기기에서는 이미지 공유를 바로 열 수 없어 저장으로 대신해요.<br>카카오톡·문자로 보내려면 PNG를 저장한 뒤 사진으로 보내 주세요.</p>',
      function (body) {
        body.querySelector('#shSave').addEventListener('click', function () {
          downloadBlob(blob, 'secret-sticker-diary-' + curDate + '.png');
          toast('PNG 카드를 저장했어요! 🖼');
        });
        body.querySelector('#shCopy').addEventListener('click', function () {
          copyText(txt).then(function (ok) { toast(ok ? '일기 글을 복사했어요! 📋' : '복사가 안 됐어요. 글을 길게 눌러 주세요'); });
        });
        body.querySelector('#shClose2').addEventListener('click', closeSheet);
      });
  }
  function quickShare() {
    if (!hasContent(cur)) { toast('먼저 기분이나 일기를 적어 주세요 ✏️'); return; }
    exportPng().then(function (blob) {
      var file = null;
      try { file = new File([blob], 'secret-sticker-diary-' + curDate + '.png', { type: 'image/png' }); } catch (e) { file = null; }
      if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: '비밀 스티커 일기', text: shareText() }).then(function () {
          toast('공유 창을 열었어요! 📤'); confetti(12);
        }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          openShareFallback(blob);
        });
      } else {
        openShareFallback(blob);
      }
    }).catch(function () { toast('이미지를 만들지 못했어요'); });
  }

  /* ── 탭 전환 ──────────────────────────────────── */
  function switchTab(tab, noScroll) {
    if (['write', 'deco', 'archive'].indexOf(tab) < 0) tab = 'write';
    flushSave();
    state.ui = state.ui || {}; state.ui.tab = tab; state.ui.date = curDate;
    saveState();
    $$('.view').forEach(function (v) { v.hidden = v.id !== 'view-' + tab; });
    $$('.dock-btn[data-tab]').forEach(function (b) {
      var on = b.dataset.tab === tab;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (tab === 'write') renderWriteFull();
    else if (tab === 'deco') renderDeco();
    else if (tab === 'archive') renderArchive();
    if (!noScroll) window.scrollTo(0, 0);
  }

  /* ── 이벤트 연결 ──────────────────────────────── */
  $$('.dock-btn[data-tab]').forEach(function (b) {
    b.addEventListener('click', function () { switchTab(b.dataset.tab); });
  });

  // 날짜 이동
  $('#dayPrev').addEventListener('click', function () { setDate(addDays(curDate, -1)); });
  $('#dayNext').addEventListener('click', function () { if (curDate < todayStr()) setDate(addDays(curDate, 1)); });
  $('#dayPicker').addEventListener('change', function (e) { if (e.target.value) setDate(e.target.value); });

  // 기분
  $('#moodGrid').addEventListener('click', function (e) {
    var b = e.target.closest('[data-mood]'); if (!b) return;
    var k = b.dataset.mood;
    cur.mood = cur.mood === k ? null : k;
    persistCur(); renderMoodGrid();
    if (cur.mood) toast(MOOD_MAP[cur.mood].name + ' 기분이네요! ' + (cur.mood === 'happy' || cur.mood === 'excited' || cur.mood === 'flutter' ? '💕' : '✏️'));
  });

  // 일기 입력
  $('#diaryText').addEventListener('input', function (e) {
    var v = String(e.target.value || '');
    if (v.length > MAX_TEXT) { v = v.slice(0, MAX_TEXT); e.target.value = v; }
    cur.text = v;
    $('#charCount').textContent = v.length + ' / ' + MAX_TEXT;
    scheduleSave();
  });

  // 우정 문답
  $('#qaList').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act="shuffleQa"]'); if (!b) return;
    var slot = b.closest('.qa-slot'); if (!slot) return;
    var i = Number(slot.dataset.i);
    if (!cur.qa[i]) return;
    var others = cur.qa.filter(function (_, idx) { return idx !== i; });
    cur.qa[i].q = nextQuestion(cur.qa[i].q, others);
    persistCur(); renderQaList();
  });
  $('#qaList').addEventListener('input', function (e) {
    var inp = e.target.closest('.qa-a'); if (!inp) return;
    var slot = inp.closest('.qa-slot'); if (!slot) return;
    var i = Number(slot.dataset.i);
    if (!cur.qa[i]) return;
    cur.qa[i].a = String(inp.value || '').slice(0, MAX_ANS);
    scheduleSave();
  });
  $('#btnMoreQa').addEventListener('click', function () {
    if (cur.qa.length >= MAX_QA) return;
    cur.qa.push({ q: nextQuestion('', cur.qa), a: '' });
    persistCur(); renderQaList();
    var inputs = $$('#qaList .qa-a');
    if (inputs.length) inputs[inputs.length - 1].focus();
  });
  $('#btnToDeco').addEventListener('click', function () {
    flushSave(); switchTab('deco');
  });

  // 프레임
  $('#frameRow').addEventListener('click', function (e) {
    var b = e.target.closest('[data-frame]'); if (!b) return;
    cur.frame = FRAME_MAP[b.dataset.frame] ? b.dataset.frame : 'none';
    persistCur(); renderCard();
    toast(FRAME_MAP[cur.frame].name + ' 프레임을 골랐어요!');
  });
  // 스티커 붙이기
  $('#stickerTray').addEventListener('click', function (e) {
    var b = e.target.closest('[data-k]'); if (!b) return;
    addSticker(b.dataset.k);
  });
  // 고른 스티커 조작
  $('#selBar').addEventListener('click', function (e) {
    var b = e.target.closest('[data-sact]'); if (!b) return;
    stickerAction(b.dataset.sact);
  });

  // 보관함
  $('#arcList').addEventListener('click', function (e) {
    var del = e.target.closest('[data-act="delEntry"]');
    var item = e.target.closest('.arc-item');
    if (!item) return;
    if (del) { askDeleteEntry(item.dataset.date); return; }
    openEntry(item.dataset.date);
  });
  $('#arcList').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var item = e.target.closest ? e.target.closest('.arc-item') : null;
    if (!item) return;
    e.preventDefault();
    openEntry(item.dataset.date);
  });

  // 내보내기
  $('#btnPngSave').addEventListener('click', savePng);
  $('#btnShare').addEventListener('click', quickShare);

  // ── 시작 ───────────────────────────────────────
  renderWriteFull();
  renderFrameRow();
  renderTray();
  renderCard();
  switchTab(state.ui && state.ui.tab ? state.ui.tab : 'write', true);
})();
