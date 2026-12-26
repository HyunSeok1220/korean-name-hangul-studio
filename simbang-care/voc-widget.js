/*!
 * voc-widget.js — 마음·불만 소리함 (앱 내장형 경량 모듈 · 외부 요청 0 · 무료 · 결제·로그인 없음)
 *
 * 쓰는 법
 *   1) 정적 페이지: <script src="voc-widget.js" data-voc-app="useful-tools" data-voc-app-name="유용한 도구 허브"></script>
 *      또는 <html data-voc-app="useful-tools" data-voc-app-name="유용한 도구 허브">
 *   2) 번들(Vite 등): import "./voc-widget.js";  뒤에 <html data-voc-app="..." data-voc-app-name="..."> 또는
 *      window.VoCWidget.init({ appId, appName })
 *   여는 버튼: 아무 요소에 [data-voc-open] 속성을 달면 클릭 시 시트가 열립니다. VoCWidget.open() 도 가능.
 *   저장: 이 기기의 localStorage  key = "voc:<appId>:v1" (배열, 새 항목이 앞)
 *   분석 규칙은 「VoC 마음 레이더」(voc-mind-radar)와 같은 3층 엔진(표면 불만·숨은 욕구·위험도)을 씁니다.
 */
(function (global) {
  'use strict';
  if (global.VoCWidget) return;

  var doc = global.document;
  var scriptEl = doc.currentScript || null;

  /* -------------------- 기본 목록 (VoC 마음 레이더와 동일) -------------------- */

  var EMOTIONS = [
    { id: 'frustrated', label: '답답함', emoji: '😣', polarity: -1 },
    { id: 'regret', label: '아쉬움', emoji: '😕', polarity: -1 },
    { id: 'anxious', label: '불안/걱정', emoji: '😟', polarity: -1 },
    { id: 'excited', label: '기대됨', emoji: '🤩', polarity: 1 },
    { id: 'delight', label: '설렘/반가움', emoji: '😊', polarity: 1 },
    { id: 'tired', label: '피곤/번거로움', emoji: '😮‍💨', polarity: -1 }
  ];
  var TEMP_LABELS = ['', '잔잔', '옅음', '보통', '뜨거움', '활활'];
  var RISK = { urgent: { label: '긴급' }, normal: { label: '보통' }, positive: { label: '긍정' } };
  var KIND = {
    bug: { label: '🐞 지금 당장 고칠 버그' },
    idea: { label: '💡 새로 만들 앱 아이디어' },
    praise: { label: '🌿 칭찬·응원' }
  };

  /* -------------------- 3층 분석 키워드 사전 -------------------- */

  var SURFACE_RULES = [
    { id: 'bug', label: '버그·오류', fix: '오늘 안에 재현 1회 → 수정 → 390px 재검증',
      kws: ['오류', '에러', '버그', '안 됨', '안됨', '안돼', '안 돼', '작동 안', '작동안', '작동하지', '작동을 안', '먹통', '튕', '멈춰', '멈춤', '깨짐', '깨져', '404', '로딩', '무한', '실패', '잘못', '오탐', '안 열', '안열', '표시 안', '표시안', '사라짐', '날아', '반응이 없', '반응 없', '인식이 안', '인식 안', '안 보', '안보', '터짐', '지연'] },
    { id: 'ui', label: 'UI·레이아웃', fix: '390px 화면에서 잘림·겹침부터 재현해 고치기',
      kws: ['잘림', '잘려', '짤림', '겹침', '겹쳐', '넘침', '넘쳐', '너무 작', '작아서', '작게', '좁', '배치', '정렬', '가독', '깨져 보', '밀림', '표가 잘', '말줄임', '화면 밖', '가려', '한 줄에', '줄바꿈'] },
    { id: 'speed', label: '속도·성능', fix: '느린 구간을 찾아 로딩·렌더링 가볍게',
      kws: ['느려', '느림', '느리', '버벅', '오래 걸', '딜레이', '끊김', '로딩이 길', '로딩이 오래'] },
    { id: 'design', label: '디자인·분위기', fix: '바뀐 디자인이 낯설다는 신호 — 기존 흐름과 비교해 되돌리기 검토',
      kws: ['디자인', '색깔', '색이', '컬러', '촌스', '낯설', '낯선', '어색', '밋밋', '예쁘지', '별로', '투박', '산만', '폰트가', '분위기'] },
    { id: 'content', label: '문구·내용', fix: '오탐·오해 문구를 찾아 표현과 기준 손보기',
      kws: ['문구', '표현', '설명이', '오타', '내용이', '부정확', '틀려', '틀림', '맞지 않', '이상해', '어머니', '정보가', '번역'] },
    { id: 'feature', label: '기능 요청', fix: '요청 기능을 1주 안에 작은 버전으로 실험',
      kws: ['추가해', '추가로', '넣어', '만들어', '기능', '원해', '원하는', '있으면 좋', '필요해', '지원', '연동', '연결', '알림', '자동', '공유', '내보내', '저장'] },
    { id: 'ux', label: '사용성·동선', fix: '누르는 횟수와 찾는 길을 줄이는 동선으로 정리',
      kws: ['불편', '번거', '복잡', '헷갈', '찾기 어', '누르기 어', '한 손', '몇 번', '여러 번', '접근', '단계가', '귀찮', '헤매'] }
  ];

  var NEED_RULES = [
    { id: 'onetap', label: '원탭·간편 동선', advice: '누르는 즉시 결과가 보이는 원탭 동선으로 묶기',
      kws: ['누르면 바로', '바로', '한 번에', '한번에', '간편', '쉽게', '간단', '한 손', '원탭', '줄여', '줄이고', '빠르게', '빨리', '덜 누르'] },
    { id: 'trust', label: '정확·신뢰', advice: '결과에 “왜 이렇게 나왔는지” 근거 한 줄 붙이기',
      kws: ['정확', '믿', '신뢰', '제대로', '검증', '근거', '사실', '오탐', '틀리지', '확실', '문맥'] },
    { id: 'personal', label: '맞춤·내 것', advice: '내 위치·내 기록으로 자동으로 맞춰지는 화면 1개',
      kws: ['내 위치', '내 지역', '내 것', '내게', '맞춤', '취향', '나에게', '개인', '추천', '골라', '내 기록'] },
    { id: 'transparent', label: '이해·투명', advice: '판정·계산 기준을 카드 안에 짧게 설명하기',
      kws: ['왜', '이유', '알려', '설명', '기준', '어떻게', '과정', '보여줘', '투명'] },
    { id: 'free', label: '무료·방해 없음', advice: '방해·가입 없이 바로 쓰는 깔끔한 흐름 유지',
      kws: [decodeURIComponent('%EA%B4%91%EA%B3%A0'), '무료', '결제', '가입', '로그인', '방해', '깔끔', '끊김 없'] },
    { id: 'care', label: '안심·돌봄', advice: '안심 문구와 부드러운 안내로 불안 낮추기',
      kws: ['안심', '안전', '돌봄', '위로', '마음', '편안', '지켜', '챙겨', '걱정', '따뜻'] },
    { id: 'delight', label: '재미·감성', advice: '감성 카드·일러스트로 보는 재미 더하기',
      kws: ['재미', '귀엽', '예쁜', '예뻐', '감성', '설렘', '무드', '취향저격'] },
    { id: 'record', label: '기록·공유', advice: '기록 자동 저장 + 한 번에 공유·내보내기',
      kws: ['기록', '저장', '보관', '공유', '내보내', '백업', '리포트', '히스토리', '지난', '아카이브'] },
    { id: 'auto', label: '자동화·알림', advice: '알림·자동 챙김 1개로 다시 찾아오게',
      kws: ['자동', '알림', '리마인드', '미리', '까먹', '주기적', '매일', '때가 되면'] },
    { id: 'glance', label: '한눈에·시각화', advice: '한눈에 보는 요약 카드·차트로 재구성',
      kws: ['한눈에', '차트', '그래프', '요약', '정리', '보기 쉽', '시각', '표로', '한 장'] },
    { id: 'familiar', label: '익숙함·일관', advice: '기존 흐름은 그대로 두고 필요한 곳만 손보기',
      kws: ['원래', '기존', '익숙', '그대로', '유지', '바꾸지', '전처럼', '낯설지', '예전'] },
    { id: 'newlife', label: '새로운 가능성', advice: '작게라도 단독 미니앱 프로토타입을 1주 안에',
      kws: ['새 앱', '새앱', '아이디어', '있으면 좋겠', '이런 게', '하나 더', '새로', '새로운', '만들어 주', '만들어줘', '만들어줘요'] }
  ];

  var URGENT_KWS = ['다시는', '안 쓸', '안쓸', '지워', '삭제할', '탈퇴', '최악', '실망', '화나', '환불', '포기', '못 쓰', '못쓰', '무서', '큰일', '참을 수 없', '짜증', '열받'];
  var POSITIVE_KWS = ['좋아', '좋았', '좋겠', '감동', '최고', '만족', '잘했', '편해', '편안', '재밌', '기대', '설레', '고마', '사랑', '멋져', '짱', '행복'];

  /* -------------------- 유틸 -------------------- */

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
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  var DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  function fmtDateTime(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' (' + DAYS[d.getDay()] + ') ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function emoById(id) {
    for (var i = 0; i < EMOTIONS.length; i++) if (EMOTIONS[i].id === id) return EMOTIONS[i];
    return EMOTIONS[0];
  }
  function clampTemp(v) {
    v = parseInt(v, 10);
    if (isNaN(v)) return 3;
    return Math.max(1, Math.min(5, v));
  }
  function makeId() {
    return 'vocw-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  /* -------------------- 3층 자동 분석 엔진 (VoC 마음 레이더와 동일 규칙) -------------------- */

  function hitKeywords(text, kws) {
    var hits = [];
    for (var i = 0; i < kws.length; i++) if (text.indexOf(kws[i]) !== -1) hits.push(kws[i]);
    return hits;
  }
  function matchRules(rules, text) {
    var out = [];
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      var hits = hitKeywords(text, r.kws);
      if (hits.length) out.push({ id: r.id, label: r.label, hits: hits, advice: r.advice || r.fix || '' });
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
    if (kind === 'praise') return '좋은 신호예요 — 이 부분은 그대로 유지하고 감사 한 줄 남기기';
    var fix = '';
    for (var j = 0; j < surface.length; j++) if (surface[j].id !== 'feature') { fix = surface[j].advice; break; }
    if (!fix && surface.length) fix = surface[0].advice;
    if (!fix) fix = '재현 1회 → 고치기 → 390px 재검증';
    return needAdvice ? fix + ' · ' + needAdvice : fix;
  }
  function analyze(raw) {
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
    return {
      appId: raw.appId, app: raw.appName, emo: emo, temp: temp, tempLabel: TEMP_LABELS[temp],
      bother: bother, wish: wish, hidden: hidden, text: text,
      surface: surface, needs: needs, risk: risk, kind: kind, kindLabel: KIND[kind].label,
      next: next, summary: clip(bother || wish || hidden, 46)
    };
  }

  /* -------------------- 설정 -------------------- */

  var cfg = {
    appId: (scriptEl && scriptEl.getAttribute('data-voc-app')) || (doc.documentElement && doc.documentElement.getAttribute('data-voc-app')) || 'app',
    appName: (scriptEl && scriptEl.getAttribute('data-voc-app-name')) || (doc.documentElement && doc.documentElement.getAttribute('data-voc-app-name')) || '이 앱',
    accent: (scriptEl && scriptEl.getAttribute('data-voc-accent')) || '#5B45C4'
  };
  var state = { open: false, view: 'form', emotion: null, temp: 3, lastSaved: null, lastFocus: null, manualText: '' };
  var root = null, els = {};

  function storeKey() { return 'voc:' + cfg.appId + ':v1'; }
  function readEntries() {
    try {
      var raw = global.localStorage.getItem(storeKey());
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function writeEntries(arr) {
    try { global.localStorage.setItem(storeKey(), JSON.stringify(arr)); return true; } catch (e) { return false; }
  }

  /* -------------------- 내보내기 형식 (VoC 마음 레이더와 호환) -------------------- */

  function entryOut(e) {
    var a = analyze({ appId: e.appId || cfg.appId, appName: e.app || cfg.appName, emotion: e.emotion, temp: e.temp, bother: e.bother, wish: e.wish, hidden: e.hidden });
    return {
      id: e.id,
      appId: e.appId || cfg.appId,
      app: e.app || cfg.appName,
      emotion: e.emotion,
      emotionLabel: a.emo.label,
      temp: a.temp,
      bother: e.bother || '',
      wish: e.wish || '',
      hidden: e.hidden || '',
      createdAt: e.createdAt,
      updatedAt: e.updatedAt || null,
      seed: false,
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
  }
  function buildJson(entry) {
    var out = {
      app: 'VoC 마음 레이더',
      version: 1,
      generatedAt: new Date().toISOString(),
      source: 'embed:' + (entry.appId || cfg.appId),
      entries: [entryOut(entry)]
    };
    return JSON.stringify(out, null, 2);
  }
  function buildText(entry) {
    var o = entryOut(entry);
    var a = o.analysis;
    var L = [];
    L.push('[VoC 마음 소리함 · ' + o.app + ']');
    L.push('· 심리 태그: ' + emoById(o.emotion).emoji + ' ' + o.emotionLabel + ' · 감정 온도 ' + o.temp + '/5 (' + TEMP_LABELS[o.temp] + ')');
    L.push('· 불편했던 점: ' + (o.bother ? collapse(o.bother) : '—'));
    L.push('· 바뀌었으면 하는 점: ' + (o.wish ? collapse(o.wish) : '—'));
    L.push('· 진짜 원하는 것: ' + (o.hidden ? collapse(o.hidden) : '—'));
    L.push('· 3층 분석: 표면[' + (a.surface.length ? a.surface.join(', ') : '없음') + '] → 욕구[' + (a.needs.length ? a.needs.join(', ') : '없음') + '] → ' + a.riskLabel + ' ' + a.score + '/100');
    L.push('· 다음 한 수: ' + a.next);
    L.push('· 남긴 때: ' + fmtDateTime(o.createdAt));
    return L.join('\n');
  }

  /* -------------------- 스타일 (라이트 고정 · 외부 요청 0) -------------------- */

  var CSS = [
    '#vocw-root{position:fixed;inset:0;z-index:100000;font-family:Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif;color:#241E5C;-webkit-text-size-adjust:100%;text-align:left;line-height:1.45}',
    '#vocw-root,#vocw-root *{box-sizing:border-box}',
    '#vocw-root [hidden]{display:none !important}',
    '#vocw-root .vocw-backdrop{position:absolute;inset:0;z-index:0;background:rgba(22,17,52,.5);animation:vocwFade .18s ease-out}',
    '#vocw-root .vocw-wrap{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center;pointer-events:none}',
    '#vocw-root .vocw-sheet{pointer-events:auto;position:relative;z-index:1;width:100%;max-width:600px;max-height:92vh;max-height:92dvh;background:#FBF8F1;border-radius:24px 24px 0 0;box-shadow:0 -10px 40px rgba(20,14,60,.28);display:flex;flex-direction:column;overflow:hidden;outline:none;animation:vocwUp .22s ease-out}',
    '@keyframes vocwFade{from{opacity:0}to{opacity:1}}',
    '@keyframes vocwUp{from{transform:translateY(24px);opacity:.4}to{transform:none;opacity:1}}',
    '#vocw-root .vocw-grab{flex:none;width:44px;height:5px;border-radius:99px;background:#D9CFF0;margin:8px auto 2px}',
    '#vocw-root .vocw-head{flex:none;display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:8px 16px 10px 18px;border-bottom:1px solid #ECE4D6}',
    '#vocw-root .vocw-kicker{margin:0 0 2px;font-size:10.5px;font-weight:800;letter-spacing:.12em;color:#8A7DB8}',
    '#vocw-root .vocw-title{margin:0;font-size:18px;font-weight:800;line-height:1.3;color:#241E5C;letter-spacing:-.01em}',
    '#vocw-root .vocw-sub{margin:4px 0 0;font-size:12.5px;color:#5E5686;line-height:1.45}',
    '#vocw-root .vocw-x{flex:none;width:44px;height:44px;min-height:44px;border-radius:50%;border:1px solid #E3DAF4;background:#fff;color:#4A3E7C;font-size:17px;line-height:1;cursor:pointer;padding:0;margin:0;font-family:inherit}',
    '#vocw-root .vocw-x:active{transform:scale(.96)}',
    '#vocw-root .vocw-body{flex:1 1 auto;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:14px 18px calc(20px + env(safe-area-inset-bottom,0px));overscroll-behavior:contain}',
    '#vocw-root .vocw-fs{border:0;margin:0 0 16px;padding:0;min-width:0}',
    '#vocw-root .vocw-label{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px;margin:0 0 8px;padding:0;font-size:14px;font-weight:800;color:#241E5C}',
    '#vocw-root .vocw-label span{font-size:11.5px;font-weight:500;color:#7A70A3}',
    '#vocw-root .vocw-chips{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
    '#vocw-root .vocw-chip{display:flex;align-items:center;gap:6px;min-height:48px;padding:8px 10px;border:1.5px solid #E2D9F5;border-radius:14px;background:#fff;color:#2C2660;font-size:14px;font-weight:600;font-family:inherit;line-height:1.25;cursor:pointer;text-align:left;margin:0}',
    '#vocw-root .vocw-chip em{font-style:normal;font-size:19px;line-height:1;flex:none}',
    '#vocw-root .vocw-chip[aria-pressed="true"]{background:#EEE8FF;border-color:#6A55C9;color:#3A2A99;box-shadow:inset 0 0 0 1px #6A55C9}',
    '#vocw-root .vocw-temps{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}',
    '#vocw-root .vocw-temp{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:52px;padding:4px 2px;border:1.5px solid #E2D9F5;border-radius:14px;background:#fff;color:#2C2660;font-family:inherit;cursor:pointer;margin:0}',
    '#vocw-root .vocw-temp b{font-size:15px;line-height:1.1}',
    '#vocw-root .vocw-temp span{font-size:10.5px;color:#7A70A3;white-space:nowrap}',
    '#vocw-root .vocw-temp[aria-pressed="true"]{background:#EEE8FF;border-color:#6A55C9;color:#3A2A99;box-shadow:inset 0 0 0 1px #6A55C9}',
    '#vocw-root .vocw-temp[aria-pressed="true"] span{color:#5B45C4}',
    '#vocw-root .vocw-temp-now{margin:8px 0 0;font-size:12.5px;color:#5E5686;font-weight:600}',
    '#vocw-root .vocw-field{display:block;margin:0 0 10px}',
    '#vocw-root .vocw-field>span{display:block;margin:0 0 4px;font-size:13px;font-weight:700;color:#3A3270}',
    '#vocw-root .vocw-field textarea{display:block;width:100%;min-height:72px;padding:11px 12px;border:1.5px solid #E2D9F5;border-radius:14px;background:#fff;color:#241E5C;font-family:inherit;font-size:15px;line-height:1.5;resize:vertical;margin:0}',
    '#vocw-root textarea::placeholder{color:#9A93BB}',
    '#vocw-root textarea:focus,#vocw-root button:focus-visible{outline:2px solid #6A55C9;outline-offset:2px}',
    '#vocw-root .vocw-live{background:#F3EEFC;border:1px solid #E2D8F6;border-radius:16px;padding:10px 12px;margin:0 0 12px}',
    '#vocw-root .vocw-live-title{margin:0 0 6px;font-size:11.5px;font-weight:800;letter-spacing:.06em;color:#6A55C9}',
    '#vocw-root .vocw-live-row{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:1.5;padding:2px 0;color:#3A3270}',
    '#vocw-root .vocw-live-row .vocw-b{flex:none;min-width:74px;font-weight:800;color:#4A38A8}',
    '#vocw-root .vocw-err{margin:0 0 10px;padding:8px 10px;border-radius:12px;background:#FBE7E2;color:#8E2F22;font-size:13px;font-weight:600}',
    '#vocw-root .vocw-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:4px}',
    '#vocw-root .vocw-actions--row{margin-top:8px}',
    '#vocw-root .vocw-btn{flex:1 1 auto;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:48px;padding:10px 16px;border-radius:999px;border:1.5px solid #D9CFF5;background:#fff;color:#4A38A8;font-family:inherit;font-size:14.5px;font-weight:700;line-height:1.2;cursor:pointer;margin:0;text-align:center;text-decoration:none}',
    '#vocw-root .vocw-btn:active{transform:scale(.98)}',
    '#vocw-root .vocw-primary{background:#5B45C4;border-color:#5B45C4;color:#fff}',
    '#vocw-root .vocw-ok{margin:0 0 10px;padding:9px 12px;border-radius:12px;background:#E5F2E8;color:#235A40;font-size:13.5px;font-weight:700}',
    '#vocw-root .vocw-warn{margin:0 0 10px;padding:8px 10px;border-radius:12px;background:#F6EBD6;color:#7A5526;font-size:12.5px;font-weight:600}',
    '#vocw-root .vocw-layer{background:#fff;border:1px solid #E7DFF5;border-radius:16px;padding:11px 12px;margin:0 0 8px}',
    '#vocw-root .vocw-layer-t{display:flex;align-items:center;gap:6px;margin:0 0 6px;font-size:12px;font-weight:800;letter-spacing:.03em;color:#6A55C9}',
    '#vocw-root .vocw-layer-b{font-size:13px;color:#3A3270;line-height:1.5}',
    '#vocw-root .vocw-chipset{display:flex;flex-wrap:wrap;gap:5px}',
    '#vocw-root .vocw-tag{display:inline-block;padding:3px 8px;border-radius:999px;font-size:12px;font-weight:700;line-height:1.4}',
    '#vocw-root .vocw-tag--surface{background:#FCE8E3;color:#8E2F22}',
    '#vocw-root .vocw-tag--need{background:#E4F1E8;color:#265B41}',
    '#vocw-root .vocw-tag--urgent{background:#F5DDD7;color:#8E2F22}',
    '#vocw-root .vocw-tag--normal{background:#F0E4CE;color:#7A5526}',
    '#vocw-root .vocw-tag--positive{background:#DDEBE1;color:#235A40}',
    '#vocw-root .vocw-tag--kind{background:#ECE6FA;color:#4A38A8}',
    '#vocw-root .vocw-risk-score{font-size:20px;font-weight:900;color:#241E5C;line-height:1.1}',
    '#vocw-root .vocw-risk-reason{margin:4px 0 0;font-size:12px;color:#5E5686;line-height:1.5}',
    '#vocw-root .vocw-next{margin:6px 0 0;font-size:12.5px;font-weight:600;color:#3A3270}',
    '#vocw-root .vocw-copy{margin:12px 0 8px;padding:12px;border-radius:16px;border:1.5px dashed #C9BCF0;background:#F7F3FF}',
    '#vocw-root .vocw-copy-title{margin:0 0 3px;font-size:13.5px;font-weight:800;color:#3A2A99}',
    '#vocw-root .vocw-copy-desc{margin:0;font-size:12px;color:#5E5686;line-height:1.5}',
    '#vocw-root .vocw-manual{margin-top:10px}',
    '#vocw-root .vocw-manual-hint{margin:0 0 6px;font-size:12px;font-weight:600;color:#7A5526}',
    '#vocw-root .vocw-manual textarea{display:block;width:100%;min-height:110px;padding:10px;border:1.5px solid #D9CFF5;border-radius:12px;background:#fff;color:#241E5C;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12px;line-height:1.5;margin:0 0 8px}',
    '#vocw-root .vocw-toast{position:sticky;bottom:4px;margin:10px auto 0;width:max-content;max-width:100%;padding:8px 14px;border-radius:999px;background:#241E5C;color:#fff;font-size:13px;font-weight:700;box-shadow:0 4px 14px rgba(20,14,60,.25);opacity:0;pointer-events:none;transition:opacity .18s}',
    '#vocw-root .vocw-toast.show{opacity:1}',
    '#vocw-root .vocw-hist{margin-top:14px;border-top:1px solid #ECE4D6;padding-top:10px}',
    '#vocw-root .vocw-hist summary{display:flex;align-items:center;gap:6px;min-height:44px;padding:4px 2px;font-size:13.5px;font-weight:700;color:#4A38A8;cursor:pointer;list-style:none}',
    '#vocw-root .vocw-hist summary::-webkit-details-marker{display:none}',
    '#vocw-root .vocw-hist summary::before{content:"▸";display:inline-block;font-size:12px;transition:transform .15s}',
    '#vocw-root .vocw-hist[open] summary::before{transform:rotate(90deg)}',
    '#vocw-root .vocw-hist summary b{color:#241E5C}',
    '#vocw-root .vocw-hist-empty{margin:6px 0 0;font-size:12.5px;color:#7A70A3}',
    '#vocw-root .vocw-hitem{background:#fff;border:1px solid #E7DFF5;border-radius:14px;padding:10px 11px;margin:0 0 8px}',
    '#vocw-root .vocw-hhead{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px;color:#7A70A3;font-weight:600}',
    '#vocw-root .vocw-hsum{margin:3px 0 6px;font-size:13px;font-weight:600;color:#241E5C;line-height:1.45;word-break:break-word}',
    '#vocw-root .vocw-hmeta{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px}',
    '#vocw-root .vocw-hbtns{display:flex;gap:6px;flex-wrap:wrap}',
    '#vocw-root .vocw-hbtn{min-height:44px;padding:6px 12px;border-radius:999px;border:1.5px solid #D9CFF5;background:#F7F3FF;color:#4A38A8;font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer;margin:0}',
    '#vocw-root .vocw-trigger{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 18px;border-radius:999px;border:1.5px solid #D3C6F3;background:#F3EEFF;color:#4A38A8;font-family:inherit;font-size:14px;font-weight:700;line-height:1.2;cursor:pointer;margin:0;text-decoration:none;box-shadow:0 1px 2px rgba(36,30,92,.08)}',
    '#vocw-root .vocw-trigger:active{transform:scale(.98)}',
    '.vocw-trigger{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 18px;border-radius:999px;border:1.5px solid #D3C6F3;background:#F3EEFF;color:#4A38A8;font-family:inherit;font-size:14px;font-weight:700;line-height:1.2;cursor:pointer;margin:0;text-decoration:none}',
    '.vocw-trigger:active{transform:scale(.98)}',
    '@media (min-width:640px){#vocw-root .vocw-wrap{align-items:center;padding:24px}#vocw-root .vocw-sheet{border-radius:24px;max-height:88vh}}',
    '@media (max-width:360px){#vocw-root .vocw-body{padding-left:12px;padding-right:12px}#vocw-root .vocw-chip{font-size:13px;padding:6px 8px}}',
    '@media (prefers-reduced-motion:reduce){#vocw-root .vocw-sheet,#vocw-root .vocw-backdrop{animation:none}}'
  ].join('\n');

  /* -------------------- DOM 만들기 -------------------- */

  function emoChipHtml(e) {
    return '<button type="button" class="vocw-chip" data-vocw-emo="' + e.id + '" aria-pressed="false"><em aria-hidden="true">' + e.emoji + '</em><span>' + e.label + '</span></button>';
  }
  function tempBtnHtml(i) {
    return '<button type="button" class="vocw-temp" data-vocw-temp="' + i + '" aria-pressed="' + (i === 3 ? 'true' : 'false') + '" aria-label="감정 온도 ' + i + ' ' + TEMP_LABELS[i] + '"><b>' + i + '</b><span>' + TEMP_LABELS[i] + '</span></button>';
  }

  function buildRoot() {
    if (root) return;
    root = doc.createElement('div');
    root.id = 'vocw-root';
    root.setAttribute('hidden', '');
    var style = doc.createElement('style');
    style.id = 'vocw-style';
    style.textContent = CSS;
    root.appendChild(style);

    var imgs = '';
    var t = '';
    for (var i = 0; i < EMOTIONS.length; i++) imgs += emoChipHtml(EMOTIONS[i]);
    for (var k = 1; k <= 5; k++) t += tempBtnHtml(k);

    var wrap = doc.createElement('div');
    wrap.className = 'vocw-wrap';
    wrap.innerHTML =
      '<div class="vocw-backdrop" data-vocw-close="1"></div>' +
      '<section class="vocw-sheet" role="dialog" aria-modal="true" aria-labelledby="vocwTitle" tabindex="-1">' +
        '<div class="vocw-grab" aria-hidden="true"></div>' +
        '<header class="vocw-head">' +
          '<div>' +
            '<p class="vocw-kicker">VOICE OF HEART</p>' +
            '<h2 class="vocw-title" id="vocwTitle">💜 마음·불만 소리함</h2>' +
            '<p class="vocw-sub"><b id="vocwAppName"></b>에 대한 불편·바람·마음을 남겨 주세요 · 이 기기에만 저장돼요</p>' +
          '</div>' +
          '<button type="button" class="vocw-x" id="vocwClose" aria-label="닫기">✕</button>' +
        '</header>' +
        '<div class="vocw-body" id="vocwBody">' +
          '<div id="vocwForm">' +
            '<fieldset class="vocw-fs">' +
              '<legend class="vocw-label">1. 지금 마음은? <span>하나만 골라도 돼요</span></legend>' +
              '<div class="vocw-chips" id="vocwEmos" role="group" aria-label="지금 심리 상태 6가지">' + imgs + '</div>' +
            '</fieldset>' +
            '<fieldset class="vocw-fs">' +
              '<legend class="vocw-label">2. 감정 온도 <span>1 잔잔 ~ 5 활활</span></legend>' +
              '<div class="vocw-temps" id="vocwTemps" role="group" aria-label="감정 온도 1~5">' + t + '</div>' +
              '<p class="vocw-temp-now" id="vocwTempNow">지금 온도: 보통 (3/5)</p>' +
            '</fieldset>' +
            '<fieldset class="vocw-fs">' +
              '<legend class="vocw-label">3. 세 칸 이야기 <span>한 칸만 적어도 저장돼요</span></legend>' +
              '<label class="vocw-field" for="vocwBother"><span>불편했던 점</span><textarea id="vocwBother" rows="2" maxlength="400" placeholder="예) 버튼을 눌러도 아무 반응이 없어요"></textarea></label>' +
              '<label class="vocw-field" for="vocwWish"><span>바뀌었으면 하는 점</span><textarea id="vocwWish" rows="2" maxlength="400" placeholder="예) 한 번에 열리게 해 주세요"></textarea></label>' +
              '<label class="vocw-field" for="vocwHidden"><span>사실 진짜 원하는 것 (숨은 욕구)</span><textarea id="vocwHidden" rows="2" maxlength="400" placeholder="예) 누르면 바로 결과를 보고 싶어요"></textarea></label>' +
            '</fieldset>' +
            '<div class="vocw-live" id="vocwLive" aria-live="polite">' +
              '<p class="vocw-live-title">실시간 3층 미리 읽기</p>' +
              '<div class="vocw-live-row"><span class="vocw-b">① 표면 불만</span><span id="vocwLiveSurface">아직 없음</span></div>' +
              '<div class="vocw-live-row"><span class="vocw-b">② 숨은 욕구</span><span id="vocwLiveNeed">아직 없음</span></div>' +
              '<div class="vocw-live-row"><span class="vocw-b">③ 위험도</span><span id="vocwLiveRisk">마음과 온도를 고르면 보여요</span></div>' +
            '</div>' +
            '<p class="vocw-err" id="vocwErr" role="alert" hidden></p>' +
            '<div class="vocw-actions">' +
              '<button type="button" class="vocw-btn vocw-primary" id="vocwSave">💜 마음 남기기</button>' +
              '<button type="button" class="vocw-btn" data-vocw-close="1">닫기</button>' +
            '</div>' +
          '</div>' +
          '<div id="vocwResult" hidden>' +
            '<p class="vocw-ok" id="vocwOkMsg" role="status">✓ 마음을 남겼어요 · 이 기기에 저장됨</p>' +
            '<p class="vocw-warn" id="vocwStoreWarn" hidden>저장 공간을 쓸 수 없어 이 화면에서만 보여요.</p>' +
            '<div id="vocw3layer"></div>' +
            '<div class="vocw-copy">' +
              '<p class="vocw-copy-title">VoC 마음 레이더용으로 바로 옮기기</p>' +
              '<p class="vocw-copy-desc">복사 버튼을 누르면 VoC 마음 레이더에 붙여넣어 통합 분석할 수 있는 JSON·텍스트가 복사돼요.</p>' +
              '<div class="vocw-actions vocw-actions--row">' +
                '<button type="button" class="vocw-btn vocw-primary" id="vocwCopyJson">JSON 복사</button>' +
                '<button type="button" class="vocw-btn" id="vocwCopyText">텍스트 복사</button>' +
              '</div>' +
              '<div class="vocw-manual" id="vocwManual" hidden>' +
                '<p class="vocw-manual-hint">자동 복사가 막힌 화면이에요. 아래 글을 길게 눌러 전체 선택한 뒤 복사해 주세요.</p>' +
                '<textarea id="vocwManualText" class="vocw-manual-text" readonly rows="5" aria-label="복사할 내용"></textarea>' +
                '<button type="button" class="vocw-btn" id="vocwSelectAll">전체 선택</button>' +
              '</div>' +
            '</div>' +
            '<div class="vocw-actions">' +
              '<button type="button" class="vocw-btn" id="vocwAgain">또 남기기</button>' +
              '<button type="button" class="vocw-btn" data-vocw-close="1">닫기</button>' +
            '</div>' +
          '</div>' +
          '<details class="vocw-hist" id="vocwHist">' +
            '<summary id="vocwHistSum">이전에 남긴 마음 <b id="vocwHistCount">0</b>건</summary>' +
            '<div id="vocwHistList"></div>' +
          '</details>' +
          '<div class="vocw-toast" id="vocwToast" role="status" aria-live="polite"></div>' +
        '</div>' +
      '</section>';
    root.appendChild(wrap);
    doc.body.appendChild(root);

    els = {
      root: root, wrap: wrap,
      sheet: root.querySelector('.vocw-sheet'),
      backdrop: root.querySelector('.vocw-backdrop'),
      body: root.querySelector('#vocwBody'),
      appName: root.querySelector('#vocwAppName'),
      emos: root.querySelector('#vocwEmos'),
      temps: root.querySelector('#vocwTemps'),
      tempNow: root.querySelector('#vocwTempNow'),
      bother: root.querySelector('#vocwBother'),
      wish: root.querySelector('#vocwWish'),
      hidden: root.querySelector('#vocwHidden'),
      liveSurface: root.querySelector('#vocwLiveSurface'),
      liveNeed: root.querySelector('#vocwLiveNeed'),
      liveRisk: root.querySelector('#vocwLiveRisk'),
      err: root.querySelector('#vocwErr'),
      form: root.querySelector('#vocwForm'),
      result: root.querySelector('#vocwResult'),
      okMsg: root.querySelector('#vocwOkMsg'),
      warn: root.querySelector('#vocwStoreWarn'),
      layer: root.querySelector('#vocw3layer'),
      manual: root.querySelector('#vocwManual'),
      manualText: root.querySelector('#vocwManualText'),
      hist: root.querySelector('#vocwHist'),
      histCount: root.querySelector('#vocwHistCount'),
      histList: root.querySelector('#vocwHistList'),
      toast: root.querySelector('#vocwToast')
    };

    els.emos.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-vocw-emo]') : null;
      if (!b) return;
      state.emotion = b.getAttribute('data-vocw-emo');
      paintEmoTemps();
      updateLive();
    });
    els.temps.addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-vocw-temp]') : null;
      if (!b) return;
      state.temp = clampTemp(b.getAttribute('data-vocw-temp'));
      paintEmoTemps();
      updateLive();
    });
    function onInput() { updateLive(); }
    els.bother.addEventListener('input', onInput);
    els.wish.addEventListener('input', onInput);
    els.hidden.addEventListener('input', onInput);

    root.querySelector('#vocwClose').addEventListener('click', close);
    root.querySelector('#vocwSave').addEventListener('click', save);
    root.querySelector('#vocwAgain').addEventListener('click', again);
    root.querySelector('#vocwCopyJson').addEventListener('click', function () { copyFor('json'); });
    root.querySelector('#vocwCopyText').addEventListener('click', function () { copyFor('text'); });
    root.querySelector('#vocwSelectAll').addEventListener('click', function () {
      try { els.manualText.focus(); els.manualText.select(); if (els.manualText.setSelectionRange) els.manualText.setSelectionRange(0, els.manualText.value.length); } catch (e) {}
    });
    els.root.addEventListener('click', function (ev) {
      var t = ev.target.closest ? ev.target.closest('[data-vocw-close]') : null;
      if (t) { close(); return; }
      var hb = ev.target.closest ? ev.target.closest('[data-vocw-copy-hist]') : null;
      if (hb) {
        var id = hb.getAttribute('data-vocw-copy-hist');
        var entry = null;
        var arr = readEntries();
        for (var i = 0; i < arr.length; i++) if (arr[i].id === id) { entry = arr[i]; break; }
        if (entry) copyFor('json', entry);
      }
    });
    doc.addEventListener('keydown', function (ev) {
      if (!state.open) return;
      if (ev.key === 'Escape') { ev.preventDefault(); close(); return; }
      if (ev.key === 'Tab') trapFocus(ev);
    });
    doc.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('[data-voc-open]') : null;
      if (!t) return;
      ev.preventDefault();
      open(t);
    });
  }

  function trapFocus(ev) {
    if (!els.sheet) return;
    var f = els.sheet.querySelectorAll('button:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])');
    var list = [];
    for (var i = 0; i < f.length; i++) {
      var el = f[i];
      if (el.hidden) continue;
      var p = el;
      var visible = true;
      while (p && p !== els.sheet) { if (p.hidden) { visible = false; break; } p = p.parentNode; }
      if (visible) list.push(el);
    }
    if (!list.length) return;
    var first = list[0], last = list[list.length - 1];
    if (ev.shiftKey && doc.activeElement === first) { ev.preventDefault(); last.focus(); }
    else if (!ev.shiftKey && doc.activeElement === last) { ev.preventDefault(); first.focus(); }
  }

  /* -------------------- 그리기 · 동작 -------------------- */

  function paintEmoTemps() {
    var chips = els.emos.querySelectorAll('[data-vocw-emo]');
    for (var i = 0; i < chips.length; i++) chips[i].setAttribute('aria-pressed', chips[i].getAttribute('data-vocw-emo') === state.emotion ? 'true' : 'false');
    var ts = els.temps.querySelectorAll('[data-vocw-temp]');
    for (var j = 0; j < ts.length; j++) ts[j].setAttribute('aria-pressed', parseInt(ts[j].getAttribute('data-vocw-temp'), 10) === state.temp ? 'true' : 'false');
    els.tempNow.textContent = '지금 온도: ' + TEMP_LABELS[state.temp] + ' (' + state.temp + '/5)';
  }

  function currentAnalysis() {
    return analyze({ appId: cfg.appId, appName: cfg.appName, emotion: state.emotion || 'regret', temp: state.temp, bother: els.bother.value, wish: els.wish.value, hidden: els.hidden.value });
  }

  function updateLive() {
    var a = currentAnalysis();
    els.liveSurface.textContent = a.surface.length ? a.surface.map(function (x) { return x.label; }).join(' · ') : '아직 없음';
    els.liveNeed.textContent = a.needs.length ? a.needs.map(function (x) { return x.label; }).join(' · ') : '아직 없음';
    if (!state.emotion && !collapse(els.bother.value + els.wish.value + els.hidden.value)) {
      els.liveRisk.textContent = '마음과 온도를 고르면 보여요';
    } else {
      els.liveRisk.textContent = a.risk.label + ' ' + a.risk.score + '/100';
    }
  }

  function showErr(msg) {
    els.err.textContent = msg || '';
    els.err.hidden = !msg;
  }

  function renderSummary(entry) {
    var o = entryOut(entry);
    var a = o.analysis;
    var emo = emoById(o.emotion);
    var surfaceHtml = a.surface.length
      ? a.surface.map(function (s) { return '<span class="vocw-tag vocw-tag--surface">' + esc(s) + '</span>'; }).join('')
      : '<span class="vocw-tag">뚜렷한 불만 키워드 없음</span>';
    var needHtml = a.needs.length
      ? a.needs.map(function (s) { return '<span class="vocw-tag vocw-tag--need">' + esc(s) + '</span>'; }).join('')
      : '<span class="vocw-tag">아직 드러나지 않음</span>';
    els.layer.innerHTML =
      '<div class="vocw-layer" id="vocwLayerSurface">' +
        '<p class="vocw-layer-t">① 표면 불만</p>' +
        '<div class="vocw-chipset">' + surfaceHtml + '</div>' +
      '</div>' +
      '<div class="vocw-layer" id="vocwLayerNeed">' +
        '<p class="vocw-layer-t">② 숨은 욕구</p>' +
        '<div class="vocw-chipset">' + needHtml + '</div>' +
      '</div>' +
      '<div class="vocw-layer" id="vocwLayerRisk">' +
        '<p class="vocw-layer-t">③ 위험도</p>' +
        '<div><span class="vocw-tag vocw-tag--' + a.risk + '">' + esc(a.riskLabel) + '</span> <span class="vocw-risk-score">' + a.score + '</span><span class="vocw-risk-reason" style="display:inline;margin-left:2px">/100</span> <span class="vocw-tag vocw-tag--kind">' + esc(emo.emoji + ' ' + o.emotionLabel + ' · 온도 ' + o.temp + '/5 (' + TEMP_LABELS[o.temp] + ')') + '</span></div>' +
        '<p class="vocw-risk-reason">' + esc(a.reason) + '</p>' +
        '<p class="vocw-next">다음 한 수: ' + esc(a.next) + '</p>' +
      '</div>';
  }

  function renderHistory() {
    var arr = readEntries();
    els.histCount.textContent = String(arr.length);
    if (!arr.length) {
      els.histList.innerHTML = '<p class="vocw-hist-empty">아직 남긴 마음이 없어요.</p>';
      return;
    }
    var html = '';
    for (var i = 0; i < arr.length; i++) {
      var e = arr[i];
      var o = entryOut(e);
      var emo = emoById(o.emotion);
      var a = o.analysis;
      html +=
        '<div class="vocw-hitem" data-vocw-id="' + esc(o.id) + '">' +
          '<div class="vocw-hhead"><span>' + esc(fmtDateTime(o.createdAt)) + '</span><span>' + esc(emo.emoji + ' ' + o.emotionLabel + ' · ' + o.temp + '/5') + '</span></div>' +
          '<p class="vocw-hsum">' + esc(clip(o.bother || o.wish || o.hidden, 70)) + '</p>' +
          '<div class="vocw-hmeta">' +
            '<span class="vocw-tag vocw-tag--' + a.risk + '">' + esc(a.riskLabel) + ' ' + a.score + '</span>' +
            (a.surface.length ? '<span class="vocw-tag vocw-tag--surface">' + esc(a.surface[0]) + '</span>' : '') +
            (a.needs.length ? '<span class="vocw-tag vocw-tag--need">' + esc(a.needs[0]) + '</span>' : '') +
          '</div>' +
          '<div class="vocw-hbtns">' +
            '<button type="button" class="vocw-hbtn" data-vocw-copy-hist="' + esc(o.id) + '">JSON 복사</button>' +
          '</div>' +
        '</div>';
    }
    els.histList.innerHTML = html;
  }

  var toastTimer = null;
  function toast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.classList.remove('show'); }, 2400);
  }

  function legacyCopy(text) {
    try {
      var ta = doc.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.left = '-1000px'; ta.style.opacity = '0';
      doc.body.appendChild(ta);
      ta.focus(); ta.select();
      if (ta.setSelectionRange) ta.setSelectionRange(0, text.length);
      var ok = false;
      try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
      doc.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }

  function showManual(text) {
    state.manualText = text;
    els.manualText.value = text;
    els.manual.hidden = false;
    try { els.manualText.focus(); els.manualText.select(); if (els.manualText.setSelectionRange) els.manualText.setSelectionRange(0, text.length); } catch (e) {}
  }

  function copyFor(kind, entry) {
    var e = entry || state.lastSaved;
    if (!e) return;
    var text = kind === 'json' ? buildJson(e) : buildText(e);
    var label = kind === 'json' ? 'JSON' : '텍스트';
    function done(ok) {
      if (ok) { toast(label + '를 복사했어요'); els.manual.hidden = true; }
      else { showManual(text); toast('자동 복사가 막혀 아래 글상자에 담았어요'); }
    }
    try {
      if (global.navigator && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(legacyCopy(text)); });
        return;
      }
    } catch (e) {}
    done(legacyCopy(text));
  }

  function save() {
    if (!state.emotion) {
      showErr('지금 마음이 어떤지 하나만 골라 주세요.');
      try { els.emos.scrollIntoView({ block: 'center' }); } catch (e) {}
      return;
    }
    if (!collapse(els.bother.value + els.wish.value + els.hidden.value)) {
      showErr('세 칸 중 한 칸에라도 이야기를 적어 주세요.');
      try { els.bother.focus(); } catch (e) {}
      return;
    }
    showErr('');
    var entry = {
      id: makeId(),
      appId: cfg.appId,
      app: cfg.appName,
      emotion: state.emotion,
      temp: state.temp,
      bother: els.bother.value.trim(),
      wish: els.wish.value.trim(),
      hidden: els.hidden.value.trim(),
      createdAt: new Date().toISOString()
    };
    var arr = readEntries();
    arr.unshift(entry);
    var stored = writeEntries(arr);
    state.lastSaved = entry;
    state.view = 'result';
    renderSummary(entry);
    els.okMsg.textContent = stored ? '✓ 마음을 남겼어요 · 이 기기에 저장됨' : '✓ 마음을 남겼어요';
    els.warn.hidden = stored;
    els.manual.hidden = true;
    els.form.hidden = true;
    els.result.hidden = false;
    renderHistory();
    try { els.body.scrollTop = 0; } catch (e) {}
    try { els.sheet.focus({ preventScroll: true }); } catch (e) {}
  }

  function resetForm() {
    state.emotion = null;
    state.temp = 3;
    els.bother.value = '';
    els.wish.value = '';
    els.hidden.value = '';
    showErr('');
    paintEmoTemps();
    updateLive();
  }

  function again() {
    resetForm();
    state.view = 'form';
    els.result.hidden = true;
    els.form.hidden = false;
    try { els.body.scrollTop = 0; } catch (e) {}
  }

  var prevOverflow = '';
  function open(trigger) {
    buildRoot();
    state.lastFocus = trigger || doc.activeElement;
    state.open = true;
    state.emotion = null;
    state.temp = 3;
    els.appName.textContent = cfg.appName;
    resetForm();
    els.result.hidden = true;
    els.form.hidden = false;
    els.manual.hidden = true;
    els.hist.open = false;
    renderHistory();
    root.removeAttribute('hidden');
    prevOverflow = doc.body.style.overflow;
    doc.body.style.overflow = 'hidden';
    try { els.sheet.focus({ preventScroll: true }); } catch (e) {}
  }
  function close() {
    if (!root || !state.open) return;
    state.open = false;
    root.setAttribute('hidden', '');
    doc.body.style.overflow = prevOverflow || '';
    if (state.lastFocus && state.lastFocus.focus) { try { state.lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* -------------------- 공개 API -------------------- */

  var api = {
    init: function (opts) {
      if (opts) {
        if (opts.appId) cfg.appId = String(opts.appId);
        if (opts.appName) cfg.appName = String(opts.appName);
        if (opts.accent) cfg.accent = String(opts.accent);
      }
      buildRoot();
      els.appName.textContent = cfg.appName;
      renderHistory();
      return api;
    },
    open: function () { open(null); },
    close: close,
    analyze: function (raw) { return entryOut({ id: 'x', appId: cfg.appId, app: cfg.appName, emotion: raw.emotion, temp: raw.temp, bother: raw.bother, wish: raw.wish, hidden: raw.hidden, createdAt: new Date().toISOString() }); },
    storageKey: storeKey,
    entries: readEntries,
    config: cfg
  };
  global.VoCWidget = api;

  function boot() { if (doc.body && !root) api.init(); }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
