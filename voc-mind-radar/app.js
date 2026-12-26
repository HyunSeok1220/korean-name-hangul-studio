/* ============================================================
   VoC 마음 레이더 — app.js (외부 의존 0, 100% 자체 구현)
   저장: localStorage  vocMindRadar:v1:*  (ids / item:<id> / meta)
   초안: sessionStorage  vocMindRadar:draft
   ============================================================ */
(function () {
  'use strict';

  var STORE = 'vocMindRadar:v1';
  var KEY_IDS = STORE + ':ids';
  var KEY_ITEM = STORE + ':item:';
  var KEY_META = STORE + ':meta';
  var DRAFT_KEY = 'vocMindRadar:draft';

  /* -------------------- 기본 목록 -------------------- */

  var APPS = [
    { id: 'harudolbom', name: '하루돌봄' },
    { id: 'useful-tools', name: '유용한 도구 허브' },
    { id: 'healing-music', name: '마음쉼 처방전' },
    { id: 'diary-guide', name: '다이어리 앱 8선' },
    { id: 'meeting', name: '회의뚝딱' },
    { id: 'simbang', name: '심방 동행' },
    { id: 'sugup', name: '수급레이더' },
    { id: 'jodal', name: '조달 브리프' },
    { id: 'agro', name: '농수산물 마진' },
    { id: 'stickers', name: '무료 스티커' },
    { id: 'love-glow', name: '연애·꾸미기 치트키' },
    { id: 'other', name: '기타 / 새 앱 제안' }
  ];

  var EMOTIONS = [
    { id: 'frustrated', label: '답답함', emoji: '😣', polarity: -1 },
    { id: 'regret', label: '아쉬움', emoji: '😕', polarity: -1 },
    { id: 'anxious', label: '불안/걱정', emoji: '😟', polarity: -1 },
    { id: 'excited', label: '기대됨', emoji: '🤩', polarity: 1 },
    { id: 'delight', label: '설렘/반가움', emoji: '😊', polarity: 1 },
    { id: 'tired', label: '피곤/번거로움', emoji: '😮‍💨', polarity: -1 }
  ];

  var TEMP_LABELS = ['', '잔잔', '옅음', '보통', '뜨거움', '활활'];

  var RISK = {
    urgent: { label: '긴급' },
    normal: { label: '보통' },
    positive: { label: '긍정' }
  };

  var KIND = {
    bug: { label: '🐞 지금 당장 고칠 버그' },
    idea: { label: '💡 새로 만들 앱 아이디어' },
    praise: { label: '🌿 칭찬·응원' }
  };

  /* -------------------- 3층 분석 키워드 사전 -------------------- */

  var SURFACE_RULES = [
    {
      id: 'bug', label: '버그·오류',
      fix: '오늘 안에 재현 1회 → 수정 → 390px 재검증',
      kws: ['오류', '에러', '버그', '안 됨', '안됨', '안돼', '안 돼', '작동 안', '작동안', '작동하지', '작동을 안', '먹통', '튕', '멈춰', '멈춤', '깨짐', '깨져', '404', '로딩', '무한', '실패', '잘못', '오탐', '안 열', '안열', '표시 안', '표시안', '사라짐', '날아', '반응이 없', '반응 없', '인식이 안', '인식 안', '안 보', '안보', '터짐', '지연']
    },
    {
      id: 'ui', label: 'UI·레이아웃',
      fix: '390px 화면에서 잘림·겹침부터 재현해 고치기',
      kws: ['잘림', '잘려', '짤림', '겹침', '겹쳐', '넘침', '넘쳐', '너무 작', '작아서', '작게', '좁', '배치', '정렬', '가독', '깨져 보', '밀림', '표가 잘', '말줄임', '화면 밖', '가려', '한 줄에', '줄바꿈']
    },
    {
      id: 'speed', label: '속도·성능',
      fix: '느린 구간을 찾아 로딩·렌더링 가볍게',
      kws: ['느려', '느림', '느리', '버벅', '오래 걸', '딜레이', '끊김', '로딩이 길', '로딩이 오래']
    },
    {
      id: 'design', label: '디자인·분위기',
      fix: '바뀐 디자인이 낯설다는 신호 — 기존 흐름과 비교해 되돌리기 검토',
      kws: ['디자인', '색깔', '색이', '컬러', '촌스', '낯설', '낯선', '어색', '밋밋', '예쁘지', '별로', '투박', '산만', '폰트가', '분위기']
    },
    {
      id: 'content', label: '문구·내용',
      fix: '오탐·오해 문구를 찾아 표현과 기준 손보기',
      kws: ['문구', '표현', '설명이', '오타', '내용이', '부정확', '틀려', '틀림', '맞지 않', '이상해', '어머니', '정보가', '번역']
    },
    {
      id: 'feature', label: '기능 요청',
      fix: '요청 기능을 1주 안에 작은 버전으로 실험',
      kws: ['추가해', '추가로', '넣어', '만들어', '기능', '원해', '원하는', '있으면 좋', '필요해', '지원', '연동', '연결', '알림', '자동', '공유', '내보내', '저장']
    },
    {
      id: 'ux', label: '사용성·동선',
      fix: '누르는 횟수와 찾는 길을 줄이는 동선으로 정리',
      kws: ['불편', '번거', '복잡', '헷갈', '찾기 어', '누르기 어', '한 손', '몇 번', '여러 번', '접근', '단계가', '귀찮', '헤매']
    }
  ];

  var NEED_RULES = [
    {
      id: 'onetap', label: '원탭·간편 동선',
      advice: '누르는 즉시 결과가 보이는 원탭 동선으로 묶기',
      kws: ['누르면 바로', '바로', '한 번에', '한번에', '간편', '쉽게', '간단', '한 손', '원탭', '줄여', '줄이고', '빠르게', '빨리', '덜 누르']
    },
    {
      id: 'trust', label: '정확·신뢰',
      advice: '결과에 “왜 이렇게 나왔는지” 근거 한 줄 붙이기',
      kws: ['정확', '믿', '신뢰', '제대로', '검증', '근거', '사실', '오탐', '틀리지', '확실', '문맥']
    },
    {
      id: 'personal', label: '맞춤·내 것',
      advice: '내 위치·내 기록으로 자동으로 맞춰지는 화면 1개',
      kws: ['내 위치', '내 지역', '내 것', '내게', '맞춤', '취향', '나에게', '개인', '추천', '골라', '내 기록']
    },
    {
      id: 'transparent', label: '이해·투명',
      advice: '판정·계산 기준을 카드 안에 짧게 설명하기',
      kws: ['왜', '이유', '알려', '설명', '기준', '어떻게', '과정', '보여줘', '투명']
    },
    {
      id: 'free', label: '무료·방해 없음',
      advice: '광고·가입 없이 바로 쓰는 깔끔한 흐름 유지',
      kws: ['광고', '무료', '결제', '가입', '로그인', '방해', '깔끔', '끊김 없']
    },
    {
      id: 'care', label: '안심·돌봄',
      advice: '안심 문구와 부드러운 안내로 불안 낮추기',
      kws: ['안심', '안전', '돌봄', '위로', '마음', '편안', '지켜', '챙겨', '걱정', '따뜻']
    },
    {
      id: 'delight', label: '재미·감성',
      advice: '감성 카드·일러스트로 보는 재미 더하기',
      kws: ['재미', '귀엽', '예쁜', '예뻐', '감성', '설렘', '무드', '취향저격']
    },
    {
      id: 'record', label: '기록·공유',
      advice: '기록 자동 저장 + 한 번에 공유·내보내기',
      kws: ['기록', '저장', '보관', '공유', '내보내', '백업', '리포트', '히스토리', '지난', '아카이브']
    },
    {
      id: 'auto', label: '자동화·알림',
      advice: '알림·자동 챙김 1개로 다시 찾아오게',
      kws: ['자동', '알림', '리마인드', '미리', '까먹', '주기적', '매일', '때가 되면']
    },
    {
      id: 'glance', label: '한눈에·시각화',
      advice: '한눈에 보는 요약 카드·차트로 재구성',
      kws: ['한눈에', '차트', '그래프', '요약', '정리', '보기 쉽', '시각', '표로', '한 장']
    },
    {
      id: 'familiar', label: '익숙함·일관',
      advice: '기존 흐름은 그대로 두고 필요한 곳만 손보기',
      kws: ['원래', '기존', '익숙', '그대로', '유지', '바꾸지', '전처럼', '낯설지', '예전']
    },
    {
      id: 'newlife', label: '새로운 가능성',
      advice: '작게라도 단독 미니앱 프로토타입을 1주 안에',
      kws: ['새 앱', '새앱', '아이디어', '있으면 좋겠', '이런 게', '하나 더', '새로', '새로운', '만들어 주', '만들어줘', '만들어줘요']
    }
  ];

  var URGENT_KWS = ['다시는', '안 쓸', '안쓸', '지워', '삭제할', '탈퇴', '최악', '실망', '화나', '환불', '포기', '못 쓰', '못쓰', '무서', '큰일', '참을 수 없', '짜증', '열받'];
  var POSITIVE_KWS = ['좋아', '좋았', '좋겠', '감동', '최고', '만족', '잘했', '편해', '편안', '재밌', '기대', '설레', '고마', '사랑', '멋져', '짱', '행복'];

  /* -------------------- 샘플(시드) 5건 — 실제 기록 기반 -------------------- */

  var SEEDS = [
    {
      id: 'seed-01', appId: 'useful-tools', emotion: 'frustrated', temp: 4,
      bother: '핸드폰에서 내 위치 확인 버튼을 눌러도 오류가 나고, 지도 버튼이 작동하지 않아요.',
      wish: '스마트폰에 설치된 지도 앱으로 바로 연결되게 해 주세요.',
      hidden: '누르면 한 번에 가게까지 찾아가고 싶어요.',
      createdAt: '2026-12-22T15:18:00+09:00', seed: true
    },
    {
      id: 'seed-02', appId: 'useful-tools', emotion: 'regret', temp: 3,
      bother: '대출 이자 계산기 결과 표가 오른쪽이 잘려서 금액 비교가 어려워요.',
      wish: '좁은 화면에서도 표가 전부 보이게 해 주세요.',
      hidden: '스크롤 없이 한눈에 비교하고 싶어요.',
      createdAt: '2026-12-24T09:05:00+09:00', seed: true
    },
    {
      id: 'seed-03', appId: 'simbang', emotion: 'anxious', temp: 4,
      bother: '성경 구절에 어머니가 나오면 가정 갈등 위험 54%로 오탐이 떠요.',
      wish: '문맥을 보고 판단해 주세요.',
      hidden: '틀린 분석이 무서워서 믿고 쓰고 싶어요.',
      createdAt: '2026-12-26T08:40:00+09:00', seed: true
    },
    {
      id: 'seed-04', appId: 'healing-music', emotion: 'excited', temp: 4,
      bother: '타로 카드가 낯선 그림으로 바뀌어서 예전 카드가 그리워요.',
      wish: '원래 쓰던 카드로 되돌아왔으면 좋겠고, 긍정 카드는 전부 쓰고 싶어요.',
      hidden: '마음이 편안해지는 익숙한 경험을 그대로 갖고 싶어요.',
      createdAt: '2026-12-22T17:32:00+09:00', seed: true
    },
    {
      id: 'seed-05', appId: 'other', emotion: 'excited', temp: 4,
      bother: '여러 앱의 건의와 수정 요청이 채팅에 흩어져 있어서 놓치는 일이 생겨요.',
      wish: '모든 앱의 불만·개선·욕구를 한곳에 모아 주는 앱을 만들어 주세요.',
      hidden: '매일 아침 한 장으로 지금 뭘 고칠지 보고 싶어요.',
      createdAt: '2026-12-22T17:45:00+09:00', seed: true
    }
  ];

  /* -------------------- 유틸 -------------------- */

  function q(id) { return document.getElementById(id); }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  var DAYS = ['일', '월', '화', '수', '목', '금', '토'];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function collapse(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
  function clip(s, n) {
    s = collapse(s);
    if (s.length <= n) return s;
    return s.slice(0, n - 1).replace(/\s+$/, '') + '…';
  }
  function fmtDateTime(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' (' + DAYS[d.getDay()] + ') ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function fmtDateDot(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate());
  }
  function fmtStamp(iso) {
    var d = new Date(iso);
    return '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes());
  }
  function todayLabel() {
    var d = new Date();
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][d.getDay()];
  }
  function appById(id) {
    for (var i = 0; i < APPS.length; i++) if (APPS[i].id === id) return APPS[i];
    return null;
  }
  function appName(id) { var a = appById(id); return a ? a.name : '기타 / 새 앱 제안'; }
  function emoById(id) {
    for (var i = 0; i < EMOTIONS.length; i++) if (EMOTIONS[i].id === id) return EMOTIONS[i];
    return EMOTIONS[0];
  }
  function clampTemp(v) {
    v = parseInt(v, 10);
    if (isNaN(v)) return 3;
    return Math.max(1, Math.min(5, v));
  }

  /* -------------------- 3층 자동 분석 엔진 -------------------- */

  function hitKeywords(text, kws) {
    var hits = [];
    for (var i = 0; i < kws.length; i++) {
      if (text.indexOf(kws[i]) !== -1) hits.push(kws[i]);
    }
    return hits;
  }

  function matchRules(rules, text) {
    var out = [];
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      var hits = hitKeywords(text, r.kws);
      if (hits.length) {
        out.push({ id: r.id, label: r.label, hits: hits, advice: r.advice || r.fix || '' });
      }
    }
    return out;
  }

  function judgeRisk(emo, temp, surfaceIds, text) {
    var urgentHits = hitKeywords(text, URGENT_KWS);
    var posHits = hitKeywords(text, POSITIVE_KWS);
    var hasSevere = false;
    for (var i = 0; i < surfaceIds.length; i++) {
      var sid = surfaceIds[i];
      if (sid === 'bug' || sid === 'ui' || sid === 'speed' || sid === 'content' || sid === 'ux') { hasSevere = true; break; }
    }
    var level;
    if (urgentHits.length || (emo.polarity < 0 && temp >= 5) || (emo.polarity < 0 && temp >= 4 && hasSevere)) level = 'urgent';
    else if (emo.polarity > 0 && !hasSevere) level = 'positive';
    else level = 'normal';

    var score = temp * 14 + (emo.polarity < 0 ? 12 : -18) + (hasSevere ? 8 : 0) + (urgentHits.length ? 22 : 0) - (posHits.length ? 14 : 0);
    if (level === 'urgent') score = Math.max(72, score);
    else if (level === 'positive') score = Math.min(34, score);
    else score = Math.min(68, Math.max(40, score));
    score = Math.max(5, Math.min(100, Math.round(score)));

    var reason;
    if (level === 'urgent') {
      var why = [];
      if (urgentHits.length) why.push('“' + urgentHits[0] + '” 표현 감지');
      if (emo.polarity < 0 && temp >= 5) why.push('온도 5까지 올라간 ' + emo.label);
      if (emo.polarity < 0 && temp >= 4 && hasSevere) why.push(emo.emoji + ' ' + emo.label + ' · 온도 ' + temp + ' + 고칠 버그 신호');
      reason = why.join(' · ') + ' → 지금 바로 확인할 긴급 신호';
    } else if (level === 'positive') {
      reason = emo.emoji + ' ' + emo.label + ' · 온도 ' + temp + ' → 기대·응원 신호, 팬으로 남을 가능성';
    } else {
      reason = emo.emoji + ' ' + emo.label + ' · 온도 ' + temp + ' → 다음 업데이트 때 반영할 보통 신호';
    }
    return { level: level, label: RISK[level].label, score: score, reason: reason };
  }

  function decideKind(raw, emo, surface, needs) {
    var i;
    if (raw.appId === 'other') return 'idea';
    for (i = 0; i < surface.length; i++) {
      var sid = surface[i].id;
      if (sid === 'bug' || sid === 'ui' || sid === 'speed' || sid === 'content' || sid === 'ux' || sid === 'design' || sid === 'feature') return 'bug';
    }
    for (i = 0; i < needs.length; i++) if (needs[i].id === 'newlife') return 'idea';
    if (emo.polarity < 0) return 'bug';
    return 'praise';
  }

  function buildNext(kind, surface, needs) {
    var needAdvice = needs.length ? needs[0].advice : '';
    if (kind === 'idea') {
      var nl = null;
      for (var i = 0; i < needs.length; i++) if (needs[i].id === 'newlife') { nl = needs[i]; break; }
      var base = nl ? nl.advice : '작게라도 단독 미니앱 프로토타입을 1주 안에';
      if (needAdvice && (!nl || needAdvice !== nl.advice)) return base + ' · ' + needAdvice;
      return base;
    }
    if (kind === 'praise') {
      return '좋은 신호예요 — 이 부분은 그대로 유지하고 감사 한 줄 남기기';
    }
    var fix = '';
    for (var j = 0; j < surface.length; j++) {
      if (surface[j].id !== 'feature') { fix = surface[j].advice; break; }
    }
    if (!fix && surface.length) fix = surface[0].advice;
    if (!fix) fix = '재현 1회 → 고치기 → 390px 재검증';
    return needAdvice ? fix + ' · ' + needAdvice : fix;
  }

  function analyze(raw) {
    var app = appById(raw.appId) || APPS[APPS.length - 1];
    var emo = emoById(raw.emotion);
    var temp = clampTemp(raw.temp);
    var bother = String(raw.bother || '').trim();
    var wish = String(raw.wish || '').trim();
    var hidden = String(raw.hidden || '').trim();
    var text = (bother + ' ' + wish + ' ' + hidden).toLowerCase();

    var surface = matchRules(SURFACE_RULES, text);
    var needs = matchRules(NEED_RULES, text);
    var surfaceIds = surface.map(function (s) { return s.id; });
    var risk = judgeRisk(emo, temp, surfaceIds, text);
    var kind = decideKind(raw, emo, surface, needs);
    var next = buildNext(kind, surface, needs);
    var summary = clip(bother || wish || hidden, 46);

    return {
      app: app, emo: emo, temp: temp, tempLabel: TEMP_LABELS[temp],
      bother: bother, wish: wish, hidden: hidden, text: text,
      surface: surface, needs: needs,
      risk: risk, kind: kind, kindLabel: KIND[kind].label,
      next: next, summary: summary
    };
  }

  /* -------------------- 저장소 -------------------- */

  var state = {
    entries: [],
    view: 'write',
    kind: 'all',
    app: 'all',
    risk: 'all',
    reportFmt: 'md',
    editingId: null,
    pendingDeleteId: null,
    lastSavedId: null,
    form: { appId: null, emotion: null, temp: 3, bother: '', wish: '', hidden: '' }
  };

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsRemove(k) { try { localStorage.removeItem(k); } catch (e) {} }

  function readIds() {
    var raw = lsGet(KEY_IDS);
    if (raw == null) return null;
    try {
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function writeIds(ids) { lsSet(KEY_IDS, JSON.stringify(ids)); }

  function saveEntry(entry) {
    var ok = lsSet(KEY_ITEM + entry.id, JSON.stringify(entry));
    if (!ok) return false;
    var ids = readIds() || [];
    if (ids.indexOf(entry.id) === -1) { ids.push(entry.id); writeIds(ids); }
    return true;
  }

  function removeEntry(id) {
    lsRemove(KEY_ITEM + id);
    var ids = readIds() || [];
    ids = ids.filter(function (x) { return x !== id; });
    writeIds(ids);
  }

  function loadEntries() {
    var ids = readIds() || [];
    var list = [];
    for (var i = 0; i < ids.length; i++) {
      var raw = lsGet(KEY_ITEM + ids[i]);
      if (!raw) continue;
      try {
        var e = JSON.parse(raw);
        if (e && e.id) {
          e.temp = clampTemp(e.temp);
          if (!appById(e.appId)) e.appId = 'other';
          if (!e.emotion) e.emotion = 'regret';
          list.push(e);
        }
      } catch (err) { /* 손상된 항목은 건너뜀 */ }
    }
    list.sort(function (a, b) { return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(); });
    return list;
  }

  function seedOnceIfNeeded() {
    if (lsGet(KEY_IDS) !== null) return;
    var ids = [];
    SEEDS.forEach(function (s) {
      if (lsSet(KEY_ITEM + s.id, JSON.stringify(s))) ids.push(s.id);
    });
    writeIds(ids);
    lsSet(KEY_META, JSON.stringify({ v: 1, seeded: true, seededAt: new Date().toISOString() }));
  }

  function restoreSamples() {
    var ids = readIds() || [];
    var added = 0;
    SEEDS.forEach(function (s) {
      if (ids.indexOf(s.id) === -1) {
        if (lsSet(KEY_ITEM + s.id, JSON.stringify(s))) { ids.push(s.id); added += 1; }
      }
    });
    writeIds(ids);
    state.entries = loadEntries();
    renderAll();
    showToast(added ? '샘플 ' + added + '건을 다시 불러왔어요' : '샘플 5건이 이미 모두 있어요');
  }

  function clearEverything() {
    var ids = readIds() || [];
    ids.forEach(function (id) { lsRemove(KEY_ITEM + id); });
    writeIds([]);
    state.entries = [];
    state.pendingDeleteId = null;
    state.lastSavedId = null;
    renderAll();
    showToast('모든 기록을 비웠어요');
  }

  function makeId() {
    return 'voc-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  /* -------------------- 초안(sessionStorage) -------------------- */

  function saveDraft() {
    if (state.editingId) return;
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(state.form)); } catch (e) {}
  }
  function clearDraft() {
    try { sessionStorage.removeItem(DRAFT_KEY); } catch (e) {}
  }
  function loadDraft() {
    try {
      var raw = sessionStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (d && typeof d === 'object') {
        state.form.appId = appById(d.appId) ? d.appId : null;
        state.form.emotion = d.emotion || null;
        state.form.temp = clampTemp(d.temp);
        state.form.bother = String(d.bother || '').slice(0, 600);
        state.form.wish = String(d.wish || '').slice(0, 600);
        state.form.hidden = String(d.hidden || '').slice(0, 600);
      }
    } catch (e) {}
  }

  function resetForm() {
    state.form = { appId: null, emotion: null, temp: 3, bother: '', wish: '', hidden: '' };
    state.editingId = null;
    clearDraft();
  }

  /* -------------------- 알림 / 복사 / 내려받기 -------------------- */

  var toastTimer = null;
  function showToast(msg) {
    var t = q('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function copyText(text) {
    return new Promise(function (resolve) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { resolve(true); }, function () { resolve(fallbackCopy(text)); });
          return;
        }
      } catch (e) {}
      resolve(fallbackCopy(text));
    });
  }

  function showCopyHelper(text) {
    var box = q('copyHelper');
    var ta = q('copyHelperText');
    if (!box || !ta) return;
    ta.value = text;
    box.hidden = false;
    try {
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      ta.focus();
      ta.select();
    } catch (e) {}
  }

  function hideCopyHelper() {
    var box = q('copyHelper');
    if (box) box.hidden = true;
  }

  function downloadFile(name, text, mime) {
    try {
      var blob = new Blob([text], { type: mime + ';charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 4000);
      return true;
    } catch (e) { return false; }
  }

  /* -------------------- 집계 -------------------- */

  function aggregate(entries) {
    var byApp = {}, byEmo = {}, risk = { urgent: 0, normal: 0, positive: 0 }, kind = { bug: 0, idea: 0, praise: 0 };
    var surface = {}, need = {}, tempSum = 0;
    var analyzed = entries.map(function (e) { return { e: e, a: analyze(e) }; });

    analyzed.forEach(function (row) {
      var e = row.e, a = row.a;
      byApp[e.appId] = (byApp[e.appId] || 0) + 1;
      byEmo[e.emotion] = (byEmo[e.emotion] || 0) + 1;
      risk[a.risk.level] += 1;
      kind[a.kind] += 1;
      tempSum += a.temp;
      a.surface.forEach(function (t) { surface[t.id] = (surface[t.id] || 0) + 1; });
      a.needs.forEach(function (t) { need[t.id] = (need[t.id] || 0) + 1; });
    });

    var n = entries.length;

    function toTop(map, rules) {
      var arr = [];
      rules.forEach(function (r, i) { if (map[r.id]) arr.push({ id: r.id, label: r.label, count: map[r.id], order: i }); });
      arr.sort(function (x, y) { return y.count - x.count || x.order - y.order; });
      return arr;
    }

    var apps = APPS.filter(function (ap) { return byApp[ap.id]; }).map(function (ap) {
      return { id: ap.id, label: ap.name, count: byApp[ap.id] };
    });
    apps.sort(function (x, y) { return y.count - x.count; });

    var emos = EMOTIONS.filter(function (em) { return byEmo[em.id]; }).map(function (em) {
      return { id: em.id, label: em.emoji + ' ' + em.label, count: byEmo[em.id] };
    });
    emos.sort(function (x, y) { return y.count - x.count; });

    return {
      n: n,
      avgTemp: n ? Math.round((tempSum / n) * 10) / 10 : 0,
      risk: risk, kind: kind,
      byApp: byApp, byEmo: byEmo,
      apps: apps, emos: emos,
      surfaceTop: toTop(surface, SURFACE_RULES),
      needTop: toTop(need, NEED_RULES),
      analyzed: analyzed
    };
  }

  /* -------------------- HTML 조각 -------------------- */

  function tagList(list, cls) {
    if (!list.length) return '<span class="tag tag-none">뚜렷한 태그 없음</span>';
    return list.map(function (t) {
      return '<span class="tag ' + cls + '">' + esc(t.label) + '</span>';
    }).join('');
  }

  function riskBadge(risk) {
    return '<span class="badge badge-risk is-' + risk.level + '">' + esc(risk.label) + '</span>';
  }

  function kindBadge(kind) {
    return '<span class="badge badge-kind is-' + kind + '">' + esc(KIND[kind].label) + '</span>';
  }

  function barRows(list, cls, labelTitle) {
    if (!list.length) return '<p class="chart-empty">아직 쌓인 마음이 없어요.</p>';
    var max = 1;
    list.forEach(function (it) { if (it.count > max) max = it.count; });
    return list.map(function (it) {
      var pct = Math.round((it.count / max) * 100);
      return '<div class="bar-row">' +
        '<span class="bar-lab" title="' + esc(it.label) + '">' + esc(it.label) + '</span>' +
        '<span class="bar-track"><span class="bar-fill ' + (cls || '') + '" style="width:' + pct + '%"></span></span>' +
        '<span class="bar-val">' + it.count + '</span>' +
        '</div>';
    }).join('');
  }

  function cardHtml(e, a, no) {
    var layer1 = '<div class="vc-layer">' +
      '<div class="vc-layer-head"><span class="vc-lno">①</span> 표면 불만 <span class="vc-lsub">버그 · UX</span></div>' +
      '<div class="vc-tags">' + tagList(a.surface, 'tag-surface') + '</div>' +
      (a.bother ? '<p class="vc-quote"><span class="q-k">불편했던 점</span> ' + esc(a.bother) + '</p>' : '') +
      '</div>';

    var layer2 = '<div class="vc-layer">' +
      '<div class="vc-layer-head"><span class="vc-lno">②</span> 숨은 욕구 <span class="vc-lsub">진짜 해결책</span></div>' +
      '<div class="vc-tags">' + tagList(a.needs, 'tag-need') + '</div>' +
      (a.wish ? '<p class="vc-quote"><span class="q-k">바뀌었으면 하는 점</span> ' + esc(a.wish) + '</p>' : '') +
      (a.hidden ? '<p class="vc-quote q-hidden"><span class="q-k">사실 진짜 원하는 것</span> ' + esc(a.hidden) + '</p>' : '') +
      '</div>';

    var layer3 = '<div class="vc-layer">' +
      '<div class="vc-layer-head"><span class="vc-lno">③</span> 심리·이탈 위험도 <span class="vc-lsub">긴급 · 보통 · 긍정</span></div>' +
      '<div class="vc-risk-line">' + riskBadge(a.risk) + '<span class="vc-score">' + a.risk.score + '/100</span>' +
      '<span class="vc-reason">' + esc(a.risk.reason) + '</span></div>' +
      '<div class="risk-meter"><span class="risk-fill is-' + a.risk.level + '" style="width:' + a.risk.score + '%"></span></div>' +
      '</div>';

    return '<article class="voc-card" data-id="' + esc(e.id) + '" data-kind="' + a.kind + '" data-risk="' + a.risk.level + '">' +
      '<div class="vc-top">' +
        '<div class="vc-head">' +
          '<span class="vc-no">NO.' + pad2(no) + '</span>' +
          '<h3 class="vc-app">' + esc(a.app.name) + '</h3>' +
          '<p class="vc-meta">' + a.emo.emoji + ' ' + esc(a.emo.label) + ' · 온도 ' + a.temp + '/5 <span class="vc-tempword">' + esc(TEMP_LABELS[a.temp]) + '</span></p>' +
        '</div>' +
        '<div class="vc-badges">' + kindBadge(a.kind) + riskBadge(a.risk) + (e.seed ? '<span class="badge badge-seed">샘플</span>' : '') + '</div>' +
      '</div>' +
      layer1 + layer2 + layer3 +
      '<div class="vc-next"><span class="next-k">오이의 다음 한 수</span> ' + esc(a.next) + '</div>' +
      '<div class="vc-foot"><span class="vc-date">' + esc(fmtDateTime(e.createdAt)) + '</span>' +
      '<span class="vc-foot-tags">' + (e.updatedAt ? '수정됨 · ' : '') + '저장됨</span></div>' +
      '</article>';
  }

  /* -------------------- 렌더: 헤더 / 쓰기 -------------------- */

  function renderHeader() {
    var chip = q('issueChip');
    if (chip) chip.textContent = state.entries.length + ' VOICES';
    var cd = q('coverDate');
    if (cd) cd.textContent = todayLabel() + ' · 오늘의 마음 점검';
  }

  function buildChipsOnce() {
    var ac = q('appChips');
    ac.innerHTML = APPS.map(function (ap) {
      return '<button class="app-chip" type="button" data-app="' + ap.id + '" aria-pressed="false">' + esc(ap.name) + '</button>';
    }).join('');

    var eg = q('emotionGrid');
    eg.innerHTML = EMOTIONS.map(function (em) {
      return '<button class="emo-tile" type="button" data-emotion="' + em.id + '" aria-pressed="false">' +
        '<span class="emo-emoji" aria-hidden="true">' + em.emoji + '</span>' +
        '<span class="emo-label">' + esc(em.label) + '</span></button>';
    }).join('');

    var ts = q('tempSteps');
    var html = '';
    for (var i = 1; i <= 5; i++) {
      html += '<button class="temp-step" type="button" data-temp="' + i + '" aria-pressed="false" aria-label="감정 온도 ' + i + ' ' + TEMP_LABELS[i] + '">' +
        '<span class="ts-num">' + i + '</span><span class="ts-word">' + TEMP_LABELS[i] + '</span></button>';
    }
    ts.innerHTML = html;

    var fa = q('filterApp');
    APPS.forEach(function (ap) {
      var opt = document.createElement('option');
      opt.value = ap.id;
      opt.textContent = ap.name;
      fa.appendChild(opt);
    });
  }

  function renderFormUI() {
    var f = state.form;
    var i;
    var appChips = document.querySelectorAll('#appChips .app-chip');
    for (i = 0; i < appChips.length; i++) {
      var on = appChips[i].getAttribute('data-app') === f.appId;
      appChips[i].classList.toggle('is-on', on);
      appChips[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var emoTiles = document.querySelectorAll('#emotionGrid .emo-tile');
    for (i = 0; i < emoTiles.length; i++) {
      var onE = emoTiles[i].getAttribute('data-emotion') === f.emotion;
      emoTiles[i].classList.toggle('is-on', onE);
      emoTiles[i].setAttribute('aria-pressed', onE ? 'true' : 'false');
    }
    var steps = document.querySelectorAll('#tempSteps .temp-step');
    for (i = 0; i < steps.length; i++) {
      var onT = parseInt(steps[i].getAttribute('data-temp'), 10) === f.temp;
      steps[i].classList.toggle('is-on', onT);
      steps[i].setAttribute('aria-pressed', onT ? 'true' : 'false');
    }
    var tr = q('tempReadout');
    if (tr) tr.textContent = f.temp + ' · ' + TEMP_LABELS[f.temp];

    var btn = q('submitBtn');
    if (btn) btn.textContent = state.editingId ? '수정 저장하기' : '마음 보내기';
    var ce = q('cancelEdit');
    if (ce) ce.hidden = !state.editingId;

    var tb = q('inpBother'), tw = q('inpWish'), th = q('inpHidden');
    if (tb && tb.value !== f.bother) tb.value = f.bother;
    if (tw && tw.value !== f.wish) tw.value = f.wish;
    if (th && th.value !== f.hidden) th.value = f.hidden;
  }

  function renderLive() {
    var f = state.form;
    var hasText = collapse(f.bother + f.wish + f.hidden).length > 0;
    var ls = q('liveSurface'), ln = q('liveNeed'), lr = q('liveRisk');
    if (!ls) return;

    if (!hasText) {
      ls.innerHTML = '<span class="live-empty">한 칸만 적어도 바로 읽어 드려요</span>';
      ln.innerHTML = '<span class="live-empty">아직 비어 있어요</span>';
      if (f.emotion) {
        var emoOnly = analyze({ appId: f.appId || 'other', emotion: f.emotion, temp: f.temp, bother: '', wish: '', hidden: '' });
        lr.innerHTML = '<span class="tag tag-risk is-' + emoOnly.risk.level + '">' + esc(emoOnly.risk.label) + ' · ' + emoOnly.risk.score + '/100</span><span class="live-note">' + esc(emoOnly.risk.reason) + '</span>';
      } else {
        lr.innerHTML = '<span class="live-empty">마음과 온도를 고르면 미리 읽어 드려요</span>';
      }
      return;
    }
    var a = analyze({ appId: f.appId || 'other', emotion: f.emotion || 'regret', temp: f.temp, bother: f.bother, wish: f.wish, hidden: f.hidden });
    ls.innerHTML = a.surface.length ? tagList(a.surface, 'tag-surface') : '<span class="live-empty">뚜렷한 표면 불만은 아직 없어요</span>';
    ln.innerHTML = a.needs.length ? tagList(a.needs, 'tag-need') : '<span class="live-empty">아직 읽힌 숨은 욕구가 없어요</span>';
    lr.innerHTML = '<span class="tag tag-risk is-' + a.risk.level + '">' + esc(a.risk.label) + ' · ' + a.risk.score + '/100</span><span class="live-note">' + esc(a.risk.reason) + '</span>';
  }

  function renderLastSaved() {
    var box = q('lastSaved');
    var body = q('lastSavedBody');
    if (!box || !body) return;
    var entry = null;
    if (state.lastSavedId) {
      for (var i = 0; i < state.entries.length; i++) if (state.entries[i].id === state.lastSavedId) entry = state.entries[i];
    }
    if (!entry) { box.hidden = true; body.innerHTML = ''; return; }
    var a = analyze(entry);
    body.innerHTML = '<p class="ls-line"><strong>' + esc(a.app.name) + '</strong> · ' + a.emo.emoji + ' ' + esc(a.emo.label) + ' · 온도 ' + a.temp + '/5</p>' +
      '<div class="ls-tags">' + tagList(a.surface, 'tag-surface') + tagList(a.needs, 'tag-need') + '<span class="tag tag-risk is-' + a.risk.level + '">' + esc(a.risk.label) + ' · ' + a.risk.score + '/100</span></div>' +
      '<p class="ls-next"><span class="next-k">오이의 다음 한 수</span> ' + esc(a.next) + '</p>';
    box.hidden = false;
  }

  /* -------------------- 렌더: 보드 -------------------- */

  function renderBoard() {
    var agg = aggregate(state.entries);
    var n = agg.n;

    var bm = q('boardMeta');
    if (bm) bm.textContent = n + '건의 마음 · 평균 감정 온도 ' + (n ? agg.avgTemp.toFixed(1) : '0.0') + '/5 · ' + todayLabel() + ' 기준';

    q('statTotal').textContent = n;
    q('statUrgent').textContent = agg.risk.urgent;
    q('statBug').textContent = agg.kind.bug;
    q('statIdea').textContent = agg.kind.idea;

    // 3층 요약 카드
    q('layerSurfaceTop').innerHTML = agg.surfaceTop.length
      ? agg.surfaceTop.slice(0, 4).map(function (t) { return '<span class="tag tag-surface">' + esc(t.label) + ' <b>' + t.count + '</b></span>'; }).join('')
      : '<span class="tag tag-none">아직 없음</span>';
    q('layerNeedTop').innerHTML = agg.needTop.length
      ? agg.needTop.slice(0, 4).map(function (t) { return '<span class="tag tag-need">' + esc(t.label) + ' <b>' + t.count + '</b></span>'; }).join('')
      : '<span class="tag tag-none">아직 없음</span>';
    q('layerRiskTop').innerHTML =
      '<div class="risk-mini"><span class="rm is-urgent" style="width:' + (n ? Math.round(agg.risk.urgent / n * 100) : 0) + '%"></span>' +
      '<span class="rm is-normal" style="width:' + (n ? Math.round(agg.risk.normal / n * 100) : 0) + '%"></span>' +
      '<span class="rm is-positive" style="width:' + (n ? Math.round(agg.risk.positive / n * 100) : 0) + '%"></span></div>' +
      '<div class="risk-legend">' +
      '<span class="rl is-urgent">긴급 <b>' + agg.risk.urgent + '</b></span>' +
      '<span class="rl is-normal">보통 <b>' + agg.risk.normal + '</b></span>' +
      '<span class="rl is-positive">긍정 <b>' + agg.risk.positive + '</b></span>' +
      '</div>';

    // 차트
    q('chartApps').innerHTML = barRows(agg.apps, 'is-app');
    q('chartEmotions').innerHTML = barRows(agg.emos, 'is-emo');
    q('chartSurfaceTop').innerHTML = barRows(agg.surfaceTop.slice(0, 5), 'is-surface');
    q('chartNeedTop').innerHTML = barRows(agg.needTop.slice(0, 5), 'is-need');

    var riskBar = q('chartRisk');
    var legend = q('chartRiskLegend');
    if (!n) {
      riskBar.innerHTML = '';
      legend.innerHTML = '<span class="chart-empty">아직 쌓인 마음이 없어요.</span>';
    } else {
      riskBar.innerHTML =
        '<span class="risk-seg is-urgent" style="width:' + (agg.risk.urgent / n * 100) + '%"></span>' +
        '<span class="risk-seg is-normal" style="width:' + (agg.risk.normal / n * 100) + '%"></span>' +
        '<span class="risk-seg is-positive" style="width:' + (agg.risk.positive / n * 100) + '%"></span>';
      legend.innerHTML =
        '<span class="rl is-urgent"><i></i>긴급 <b>' + agg.risk.urgent + '</b> · 지금 확인</span>' +
        '<span class="rl is-normal"><i></i>보통 <b>' + agg.risk.normal + '</b> · 다음 업데이트</span>' +
        '<span class="rl is-positive"><i></i>긍정 <b>' + agg.risk.positive + '</b> · 유지할 강점</span>';
    }

    // 필터 UI
    var kbtns = document.querySelectorAll('#kindFilter .seg-btn');
    for (var i = 0; i < kbtns.length; i++) {
      var on = kbtns[i].getAttribute('data-kind') === state.kind;
      kbtns[i].classList.toggle('is-on', on);
      kbtns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    q('filterApp').value = state.app;
    q('filterRisk').value = state.risk;

    renderBoardList();
  }

  function filteredAnalyzed() {
    return state.entries.map(function (e) { return { e: e, a: analyze(e) }; }).filter(function (row) {
      if (state.kind !== 'all' && row.a.kind !== state.kind) return false;
      if (state.app !== 'all' && row.e.appId !== state.app) return false;
      if (state.risk !== 'all' && row.a.risk.level !== state.risk) return false;
      return true;
    });
  }

  function renderBoardList() {
    var total = state.entries.length;
    var rows = filteredAnalyzed();
    var rc = q('resultCount');
    if (rc) rc.textContent = rows.length + '건 / 전체 ' + total + '건';
    var list = q('boardList');
    var empty = q('boardEmpty');
    if (!rows.length) {
      list.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    var noById = {};
    state.entries.forEach(function (e, i) { noById[e.id] = total - i; });
    list.innerHTML = rows.map(function (row) { return cardHtml(row.e, row.a, noById[row.e.id]); }).join('');
  }

  /* -------------------- 렌더: 기록 -------------------- */

  function renderLog() {
    var n = state.entries.length;
    var lm = q('logMeta');
    if (lm) lm.textContent = n + '건의 마음이 이 기기에 저장돼 있어요.';
    var list = q('logList');
    var empty = q('logEmpty');
    var cc = q('clearConfirm');
    if (cc) cc.hidden = true;
    var ca = q('clearAll');
    if (ca) ca.disabled = n === 0;

    if (!n) {
      list.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    list.innerHTML = state.entries.map(function (e) {
      var a = analyze(e);
      var lines = '';
      if (a.bother) lines += '<span class="lr-line"><span class="lr-k">불편</span>' + esc(a.bother) + '</span>';
      if (a.wish) lines += '<span class="lr-line"><span class="lr-k">바람</span>' + esc(a.wish) + '</span>';
      if (a.hidden) lines += '<span class="lr-line"><span class="lr-k">숨은 욕구</span>' + esc(a.hidden) + '</span>';
      var actions;
      if (state.pendingDeleteId === e.id) {
        actions = '<span class="lr-actions lr-confirm"><span class="lr-confirm-text">정말 지울까요?</span>' +
          '<button class="btn btn-sm btn-danger" type="button" data-act="del-yes" data-id="' + esc(e.id) + '">지우기</button>' +
          '<button class="btn btn-sm" type="button" data-act="del-no" data-id="' + esc(e.id) + '">취소</button></span>';
      } else {
        actions = '<span class="lr-actions">' +
          '<button class="btn btn-sm" type="button" data-act="edit" data-id="' + esc(e.id) + '">수정</button>' +
          '<button class="btn btn-sm btn-danger-ghost" type="button" data-act="del" data-id="' + esc(e.id) + '">삭제</button></span>';
      }
      return '<article class="log-row" data-id="' + esc(e.id) + '">' +
        '<div class="lr-top">' +
          '<strong class="lr-app">' + esc(a.app.name) + '</strong>' +
          '<span class="lr-meta">' + a.emo.emoji + ' ' + esc(a.emo.label) + ' · 온도 ' + a.temp + '/5</span>' +
          kindBadge(a.kind) + riskBadge(a.risk) + (e.seed ? '<span class="badge badge-seed">샘플</span>' : '') +
        '</div>' +
        '<div class="lr-text">' + lines + '</div>' +
        '<div class="lr-foot"><span class="lr-date">' + esc(fmtDateTime(e.createdAt)) + '</span>' + actions + '</div>' +
        '</article>';
    }).join('');
  }

  /* -------------------- 리포트 -------------------- */

  function buildDigest() {
    var agg = aggregate(state.entries);
    var d = new Date();
    var dateStr = d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate());
    var head = '[VoC 마음 레이더 · ' + dateStr + '] 총 ' + agg.n + '건 · 긴급 ' + agg.risk.urgent + ' · 고칠 버그 ' + agg.kind.bug + ' · 새 앱 아이디어 ' + agg.kind.idea + ' · 평균 온도 ' + (agg.n ? agg.avgTemp.toFixed(1) : '0.0') + '/5';
    var urgent = agg.analyzed.filter(function (row) { return row.a.risk.level === 'urgent'; }).slice(0, 3).map(function (row) {
      return row.a.app.name + ' — ' + clip(row.a.bother || row.a.wish || row.a.hidden, 28);
    });
    return head + '\n' + (urgent.length ? '긴급: ' + urgent.join(' / ') : '긴급 신호 없음 — 오늘은 다음 업데이트 준비에 집중');
  }

  function buildMarkdown() {
    var agg = aggregate(state.entries);
    var L = [];
    L.push('# VoC 마음 레이더 리포트');
    L.push('');
    L.push('- 만든 시각: ' + fmtDateTime(new Date().toISOString()));
    L.push('- 전체 마음: ' + agg.n + '건 · 평균 감정 온도 ' + (agg.n ? agg.avgTemp.toFixed(1) : '0.0') + '/5');
    L.push('- ③ 심리·이탈 위험도: 긴급 ' + agg.risk.urgent + ' · 보통 ' + agg.risk.normal + ' · 긍정 ' + agg.risk.positive);
    L.push('- 분류: 고칠 버그 ' + agg.kind.bug + ' · 새 앱 아이디어 ' + agg.kind.idea + ' · 칭찬·응원 ' + agg.kind.praise);
    L.push('');
    L.push('## 3층 요약');
    L.push('- ① 표면 불만 Top: ' + (agg.surfaceTop.length ? agg.surfaceTop.slice(0, 5).map(function (t) { return t.label + ' ' + t.count; }).join(', ') : '없음'));
    L.push('- ② 숨은 욕구 Top: ' + (agg.needTop.length ? agg.needTop.slice(0, 5).map(function (t) { return t.label + ' ' + t.count; }).join(', ') : '없음'));
    L.push('- ③ 위험도: 긴급 ' + agg.risk.urgent + ' · 보통 ' + agg.risk.normal + ' · 긍정 ' + agg.risk.positive);
    L.push('');

    function pushGroup(title, kind) {
      var rows = agg.analyzed.filter(function (row) { return row.a.kind === kind; });
      L.push('## ' + title + ' (' + rows.length + ')');
      if (!rows.length) { L.push('- 없음'); L.push(''); return; }
      rows.forEach(function (row, i) {
        var a = row.a, e = row.e;
        L.push('### ' + (i + 1) + '. ' + a.app.name + ' · ' + a.emo.emoji + ' ' + a.emo.label + ' · 온도 ' + a.temp + '/5 · ' + a.risk.label + ' ' + a.risk.score + '/100');
        if (a.bother) L.push('- 불편했던 점: ' + a.bother);
        if (a.wish) L.push('- 바뀌었으면 하는 점: ' + a.wish);
        if (a.hidden) L.push('- 사실 진짜 원하는 것: ' + a.hidden);
        L.push('- 3층 분석: 표면[' + (a.surface.length ? a.surface.map(function (t) { return t.label; }).join(', ') : '없음') + '] → 욕구[' + (a.needs.length ? a.needs.map(function (t) { return t.label; }).join(', ') : '없음') + '] → ' + a.risk.label + ' ' + a.risk.score + '/100');
        L.push('- 오이의 다음 한 수: ' + a.next);
        L.push('- 기록한 때: ' + fmtDateTime(e.createdAt) + (e.seed ? ' (샘플)' : ''));
        L.push('');
      });
    }

    pushGroup('🐞 지금 당장 고칠 버그', 'bug');
    pushGroup('💡 새로 만들 앱 아이디어', 'idea');
    pushGroup('🌿 칭찬·응원', 'praise');

    L.push('## 앱별 분포');
    if (agg.apps.length) agg.apps.forEach(function (it) { L.push('- ' + it.label + ': ' + it.count + '건'); });
    else L.push('- 없음');
    L.push('');
    L.push('## 감정 분포');
    if (agg.emos.length) agg.emos.forEach(function (it) { L.push('- ' + it.label + ': ' + it.count + '건'); });
    else L.push('- 없음');
    L.push('');
    L.push('---');
    L.push('VoC 마음 레이더 · 무료 · 광고·결제·로그인 없음');
    return L.join('\n');
  }

  function buildJson() {
    var agg = aggregate(state.entries);
    var out = {
      app: 'VoC 마음 레이더',
      version: 1,
      generatedAt: new Date().toISOString(),
      summary: {
        total: agg.n,
        avgTemp: agg.n ? agg.avgTemp : 0,
        risk: agg.risk,
        kind: agg.kind,
        surfaceTop: agg.surfaceTop.slice(0, 8),
        needTop: agg.needTop.slice(0, 8),
        byApp: agg.apps,
        byEmotion: agg.emos.slice()
      },
      entries: agg.analyzed.map(function (row) {
        var e = row.e, a = row.a;
        return {
          id: e.id,
          appId: e.appId,
          app: a.app.name,
          emotion: e.emotion,
          emotionLabel: a.emo.label,
          temp: a.temp,
          bother: a.bother,
          wish: a.wish,
          hidden: a.hidden,
          createdAt: e.createdAt,
          updatedAt: e.updatedAt || null,
          seed: !!e.seed,
          analysis: {
            kind: a.kind,
            kindLabel: a.kindLabel,
            risk: a.risk.level,
            riskLabel: a.risk.label,
            score: a.risk.score,
            reason: a.risk.reason,
            surface: a.surface.map(function (t) { return t.label; }),
            needs: a.needs.map(function (t) { return t.label; }),
            next: a.next
          }
        };
      })
    };
    return JSON.stringify(out, null, 2);
  }

  function currentReportText() {
    return state.reportFmt === 'json' ? buildJson() : buildMarkdown();
  }

  function renderReport() {
    var agg = aggregate(state.entries);
    var rs = q('reportSummary');
    if (rs) rs.textContent = agg.n + '건 · 긴급 ' + agg.risk.urgent + ' · 고칠 버그 ' + agg.kind.bug + ' · 새 앱 아이디어 ' + agg.kind.idea + ' · 평균 온도 ' + (agg.n ? agg.avgTemp.toFixed(1) : '0.0') + '/5';
    var tabs = document.querySelectorAll('#reportTabs .seg-btn');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-fmt') === state.reportFmt;
      tabs[i].classList.toggle('is-on', on);
      tabs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    q('reportPreview').textContent = currentReportText();
    q('digestText').textContent = buildDigest();
  }

  /* -------------------- 전체 렌더 -------------------- */

  function renderAll() {
    renderHeader();
    renderFormUI();
    renderLive();
    renderLastSaved();
    renderBoard();
    renderLog();
    renderReport();
  }

  /* -------------------- 동작 -------------------- */

  function setView(view) {
    state.view = view;
    ['write', 'board', 'log', 'report'].forEach(function (v) {
      var sec = q('view-' + v);
      if (sec) sec.hidden = v !== view;
      var btn = q('nav-' + v);
      if (btn) {
        if (v === view) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
      }
    });
    if (view === 'board') renderBoardList();
    if (view === 'report') renderReport();
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function showFormError(msg) {
    var el = q('formError');
    if (!el) return;
    el.textContent = msg;
    el.hidden = !msg;
  }

  function handleSubmit(ev) {
    if (ev) ev.preventDefault();
    var f = state.form;
    if (!f.appId) {
      showFormError('어떤 앱 이야기인지 하나 골라 주세요.');
      try { q('appChips').scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
      return;
    }
    if (!f.emotion) {
      showFormError('지금 마음을 하나 골라 주세요.');
      try { q('emotionGrid').scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
      return;
    }
    if (!collapse(f.bother + f.wish + f.hidden)) {
      showFormError('세 칸 중 한 칸에라도 이야기를 적어 주세요.');
      try { q('inpBother').focus(); } catch (e) {}
      return;
    }
    showFormError('');

    var now = new Date().toISOString();
    var entry;
    if (state.editingId) {
      var prev = null;
      for (var i = 0; i < state.entries.length; i++) if (state.entries[i].id === state.editingId) prev = state.entries[i];
      entry = {
        id: state.editingId,
        appId: f.appId,
        emotion: f.emotion,
        temp: f.temp,
        bother: f.bother.trim(),
        wish: f.wish.trim(),
        hidden: f.hidden.trim(),
        createdAt: prev ? prev.createdAt : now,
        updatedAt: now,
        seed: prev ? !!prev.seed : false
      };
    } else {
      entry = {
        id: makeId(),
        appId: f.appId,
        emotion: f.emotion,
        temp: f.temp,
        bother: f.bother.trim(),
        wish: f.wish.trim(),
        hidden: f.hidden.trim(),
        createdAt: now,
        seed: false
      };
    }

    if (!saveEntry(entry)) {
      showFormError('저장에 실패했어요. 저장 공간이 부족할 수 있어요.');
      return;
    }

    var wasEditing = !!state.editingId;
    state.entries = loadEntries();
    state.lastSavedId = entry.id;
    resetForm();
    renderAll();

    var a = analyze(entry);
    showToast(wasEditing ? '수정해서 다시 저장했어요 · ' + a.risk.label + ' ' + a.risk.score + '/100' : '마음이 보드에 쌓였어요 · ' + a.kindLabel + ' · ' + a.risk.label);
    try { q('lastSaved').scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
  }

  function startEdit(id) {
    var entry = null;
    for (var i = 0; i < state.entries.length; i++) if (state.entries[i].id === id) entry = state.entries[i];
    if (!entry) return;
    state.editingId = id;
    state.form = {
      appId: entry.appId, emotion: entry.emotion, temp: clampTemp(entry.temp),
      bother: entry.bother || '', wish: entry.wish || '', hidden: entry.hidden || ''
    };
    showFormError('');
    setView('write');
    renderFormUI();
    renderLive();
    showToast('수정 중이에요 — 고친 뒤 ‘수정 저장하기’를 눌러 주세요');
  }

  function deleteEntry(id) {
    removeEntry(id);
    state.entries = loadEntries();
    if (state.pendingDeleteId === id) state.pendingDeleteId = null;
    if (state.lastSavedId === id) state.lastSavedId = null;
    if (state.editingId === id) resetForm();
    renderAll();
    showToast('기록을 지웠어요');
  }

  /* -------------------- 이벤트 바인딩 -------------------- */

  function bindEvents() {
    // 하단 독
    ['write', 'board', 'log', 'report'].forEach(function (v) {
      var b = q('nav-' + v);
      if (b) b.addEventListener('click', function () { setView(v); });
    });

    // 앱 칩
    q('appChips').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.app-chip') : null;
      if (!b) return;
      state.form.appId = b.getAttribute('data-app');
      showFormError('');
      renderFormUI();
      renderLive();
      saveDraft();
    });

    // 감정 타일
    q('emotionGrid').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.emo-tile') : null;
      if (!b) return;
      state.form.emotion = b.getAttribute('data-emotion');
      showFormError('');
      renderFormUI();
      renderLive();
      saveDraft();
    });

    // 온도 스텝
    q('tempSteps').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.temp-step') : null;
      if (!b) return;
      state.form.temp = clampTemp(b.getAttribute('data-temp'));
      renderFormUI();
      renderLive();
      saveDraft();
    });

    // 세 칸 입력
    var liveTimer = null;
    ['inpBother', 'inpWish', 'inpHidden'].forEach(function (id) {
      var el = q(id);
      var field = id === 'inpBother' ? 'bother' : id === 'inpWish' ? 'wish' : 'hidden';
      el.addEventListener('input', function () {
        state.form[field] = el.value;
        if (!el.value.trim()) showFormError('');
        clearTimeout(liveTimer);
        liveTimer = setTimeout(function () { renderLive(); }, 110);
        saveDraft();
      });
    });

    // 보내기 / 수정 취소
    q('vocForm').addEventListener('submit', handleSubmit);
    q('cancelEdit').addEventListener('click', function () {
      resetForm();
      showFormError('');
      renderAll();
      showToast('수정을 취소했어요');
    });
    q('goBoardBtn').addEventListener('click', function () { setView('board'); });

    // 보드 필터
    q('kindFilter').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.seg-btn') : null;
      if (!b) return;
      state.kind = b.getAttribute('data-kind');
      renderBoard();
    });
    q('filterApp').addEventListener('change', function () { state.app = q('filterApp').value; renderBoardList(); });
    q('filterRisk').addEventListener('change', function () { state.risk = q('filterRisk').value; renderBoardList(); });
    function resetFilters() {
      state.kind = 'all'; state.app = 'all'; state.risk = 'all';
      renderBoard();
    }
    q('filterReset').addEventListener('click', resetFilters);
    q('emptyResetBtn').addEventListener('click', resetFilters);

    // 기록 관리
    q('restoreSamples').addEventListener('click', restoreSamples);
    q('clearAll').addEventListener('click', function () {
      var cc = q('clearConfirm');
      if (cc) cc.hidden = !cc.hidden;
    });
    q('clearNo').addEventListener('click', function () { q('clearConfirm').hidden = true; });
    q('clearYes').addEventListener('click', clearEverything);
    q('logEmptyBtn').addEventListener('click', function () { setView('write'); });

    q('logList').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('button[data-act]') : null;
      if (!b) return;
      var act = b.getAttribute('data-act');
      var id = b.getAttribute('data-id');
      if (act === 'edit') startEdit(id);
      else if (act === 'del') { state.pendingDeleteId = id; renderLog(); }
      else if (act === 'del-no') { state.pendingDeleteId = null; renderLog(); }
      else if (act === 'del-yes') deleteEntry(id);
    });

    // 리포트
    q('reportTabs').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.seg-btn') : null;
      if (!b) return;
      state.reportFmt = b.getAttribute('data-fmt');
      renderReport();
    });
    q('reportCopy').addEventListener('click', function () {
      var text = currentReportText();
      copyText(text).then(function (ok) {
        if (ok) {
          hideCopyHelper();
          showToast(state.reportFmt === 'json' ? 'JSON 리포트를 복사했어요' : 'Markdown 리포트를 복사했어요');
        } else {
          showCopyHelper(text);
          showToast('자동 복사가 막혀 있어요 — 아래 글을 길게 눌러 복사해 주세요');
        }
      });
    });
    q('reportDownload').addEventListener('click', function () {
      var stamp = fmtStamp(new Date().toISOString());
      var isJson = state.reportFmt === 'json';
      var name = 'voc-mind-radar-' + stamp + (isJson ? '.json' : '.md');
      var ok = downloadFile(name, currentReportText(), isJson ? 'application/json' : 'text/markdown');
      showToast(ok ? name + ' 파일을 내려받았어요' : '내려받기에 실패했어요');
    });
    q('reportShare').addEventListener('click', function () {
      var text = buildDigest() + '\n\n' + buildMarkdown();
      if (navigator.share) {
        try {
          navigator.share({ title: 'VoC 마음 레이더 리포트', text: text }).then(function () {
            showToast('공유 시트로 보냈어요');
          }, function (err) {
            if (err && err.name === 'AbortError') return;
            copyText(text).then(function (ok) {
              if (ok) { hideCopyHelper(); showToast('공유 대신 클립보드에 복사했어요'); }
              else { showCopyHelper(text); showToast('자동 복사가 막혀 있어요 — 아래 글을 길게 눌러 복사해 주세요'); }
            });
          });
          return;
        } catch (e) {}
      }
      copyText(text).then(function (ok) {
        if (ok) {
          hideCopyHelper();
          showToast('공유 시트가 없어 클립보드에 복사했어요');
        } else {
          showCopyHelper(text);
          showToast('공유와 자동 복사가 막혀 있어요 — 아래 글을 길게 눌러 복사해 주세요');
        }
      });
    });
    q('copyDigest').addEventListener('click', function () {
      var text = buildDigest();
      copyText(text).then(function (ok) {
        if (ok) {
          hideCopyHelper();
          showToast('한 줄 요약을 복사했어요');
        } else {
          showCopyHelper(text);
          showToast('자동 복사가 막혀 있어요 — 아래 글을 길게 눌러 복사해 주세요');
        }
      });
    });
  }

  /* -------------------- 시작 -------------------- */

  function init() {
    seedOnceIfNeeded();
    state.entries = loadEntries();
    buildChipsOnce();
    loadDraft();
    bindEvents();
    renderAll();
    setView('write');
    document.documentElement.setAttribute('data-ready', '1');

    // PWA 서비스 워커 (http/https에서만, 미니앱 프로토콜에서는 조용히 건너뜀)
    try {
      if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
        navigator.serviceWorker.register('sw.js').catch(function () {});
      }
    } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})();
