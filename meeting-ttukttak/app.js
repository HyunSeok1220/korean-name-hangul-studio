/* ═══════════════════════════════════════════════════════════════════════
   회의뚝딱 — 온디바이스 회의록 정리 (무료 · 서버 전송 없음 · 광고/결제 없음)
   - 입력: 붙여넣기 또는 .txt/.md/.srt/.vtt (UTF-8 / EUC-KR 자동)
   - 정리: 핵심 요약 3줄 · 결정사항 · 담당자별 액션아이템 · 안건별 정리
   - 저장: localStorage (초안 · 최근 회의록 · 체크 상태)
   - 내보내기: PNG 카드(1080×1350) · MD · TXT · CSV · TSV · Docs HTML · 메일 · Web Share
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ───────────────────────── 0. 유틸 ───────────────────────── */
  var $ = function (sel, el) { return (el || document).querySelector(sel); };
  var $$ = function (sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function escapeReg(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function normSpace(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function truncate(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; }

  var DAY_KO = ['일', '월', '화', '수', '목', '금', '토'];
  function toISO(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseISO(s) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(s || ''));
    if (!m) return null;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return isNaN(d.getTime()) ? null : d;
  }
  function todayISO() { return toISO(new Date()); }
  function koDate(iso) { var d = parseISO(iso); return d ? (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DAY_KO[d.getDay()] + ')' : ''; }
  function dotDate(iso) { var d = parseISO(iso); return d ? d.getFullYear() + '. ' + pad2(d.getMonth() + 1) + '. ' + pad2(d.getDate()) + ' (' + DAY_KO[d.getDay()] + ')' : ''; }
  function shortDate(iso) { var d = parseISO(iso); return d ? (d.getMonth() + 1) + '/' + d.getDate() : ''; }
  function longKoDate(iso) { var d = parseISO(iso); return d ? d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DAY_KO[d.getDay()] + ')' : ''; }
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function dayDiff(iso) {
    var d = parseISO(iso); if (!d) return null;
    return Math.round((startOfDay(d) - startOfDay(new Date())) / 86400000);
  }
  function ddayLabel(iso) {
    var diff = dayDiff(iso); if (diff == null) return '';
    if (diff === 0) return '오늘';
    if (diff > 0) return 'D-' + diff;
    return 'D+' + Math.abs(diff);
  }

  /* ───────────────────────── 1. 샘플 회의록 ───────────────────────── */
  var SAMPLES = [
    {
      short: '스타트업 주간회의',
      title: '스타트업 주간회의 — 12월 4주차',
      date: '2026-12-22',
      desc: '지표 리뷰, 온보딩 개선, 1월 캠페인, 채용·디자인까지 4개 안건.',
      meta: '4명 · 4안건 · 결정 3건 · 할 일 5건',
      text: [
        '지은: 오늘은 12월 넷째 주 주간회의를 시작하겠습니다. 먼저 이번 주 지표부터 볼게요.',
        '서연: 이번 주 신규 가입자는 320명으로 지난주보다 18% 늘었어요. 그런데 가입 후 7일 리텐션은 21%로 3%포인트 떨어졌습니다.',
        '민호: 원인은 온보딩 3단계 이탈인 것 같아요. 2단계에서 3단계로 넘어갈 때 이탈률이 42%나 됩니다.',
        '지은: 그럼 첫 번째 안건인 온보딩 개선부터 얘기하죠.',
        '지은: A안은 문구를 다듬는 방식이고, B안은 단계를 3개에서 2개로 줄이는 방식이에요. 지난주 사용자 테스트에서는 B안 완주율이 27% 더 높았습니다.',
        '민호: 개발 공수는 B안이 이틀이면 충분합니다.',
        '지은: 그럼 온보딩은 3단계를 2단계로 줄이는 B안을 채택하기로 했습니다. 민호 님이 온보딩 2단계 시안을 목요일까지 개발에 반영해 주세요.',
        '민호: 네, 온보딩 2단계 시안을 목요일까지 개발에 반영하겠습니다.',
        '지은: 다음 안건은 1월 캠페인 일정입니다.',
        '서연: 1월 5일부터 인스타그램 광고를 시작하려고 합니다. 랜딩 페이지가 먼저 준비돼야 해요.',
        '지은: 캠페인 예산은 300만 원으로 확정합시다. 서연 님이 이번 주 금요일까지 랜딩 페이지 초안을 공유해 주세요.',
        '서연: 네, 랜딩 페이지 초안은 금요일까지 공유하겠습니다.',
        '지은: 서연 님, 광고 소재 A/B 테스트 결과는 다음 주 화요일까지 정리해 주세요.',
        '서연: 알겠습니다. 광고 소재 A/B 테스트 결과는 다음 주 화요일까지 정리할게요.',
        '지은: 마지막 안건은 채용과 디자인입니다.',
        '지은: 신규 채용은 백엔드 개발자 1명으로 확정했습니다. 도윤 님이 앱 아이콘 리뉴얼 시안 3종을 다음 주 화요일까지 준비해 주세요.',
        '도윤: 아이콘 시안 3종은 다음 주 화요일까지 드릴게요.',
        '지은: 그리고 투자사 업데이트 메일은 제가 12월 26일까지 보내겠습니다.',
        '지은: 오늘 회의는 여기까지입니다. 수고하셨습니다.'
      ].join('\n')
    },
    {
      short: '팀 프로젝트 킥오프',
      title: '팀 프로젝트 킥오프 — 사내 지식검색 베타',
      date: '2026-12-22',
      desc: '목표·범위, 일정·마일스톤, 역할 분담, 리스크까지 정리한 킥오프.',
      meta: '5명 · 4안건 · 결정 6건 · 할 일 6건',
      text: [
        '현우: 오늘부터 사내 지식검색 프로젝트 킥오프 회의를 시작하겠습니다. 프로젝트 목표부터 확인하죠.',
        '수진: 목표는 사내 문서와 회의록을 한 곳에서 검색하게 하는 것입니다. 사용자는 전 직원 450명이고요.',
        '현우: 첫 번째 안건은 프로젝트 목표와 범위입니다.',
        '현우: 1차 베타 범위는 사내 문서 검색으로 한정합시다. 회의록 검색은 2차로 미룹시다.',
        '수진: 좋습니다. 대신 검색 결과 화면에서 문서 종류별 필터는 1차에 포함하는 게 좋겠어요.',
        '현우: 그럼 1차 베타 범위는 사내 문서 검색으로 한정하고, 문서 종류별 필터는 포함하기로 확정합니다.',
        '현우: 다음 안건은 일정과 마일스톤입니다.',
        '태윤: 검색 인덱스 프로토타입은 1월 8일까지 가능합니다. 그전에 데이터 접근 권한이 필요해요.',
        '하린: 검색 결과 화면 와이어프레임은 다음 주 수요일까지 정리하겠습니다.',
        '현우: 출시 목표일은 2월 10일로 확정합시다. 그리고 주간 싱크는 매주 화요일 오전 10시로 정합니다.',
        '수진: 요구사항 정의서는 이번 주 금요일까지 공유할게요.',
        '현우: 다음 안건은 역할 분담과 리스크입니다.',
        '현우: 태윤 님이 검색 인덱스 프로토타입을 1월 8일까지 개발해 주세요.',
        '태윤: 알겠습니다. 인덱스 프로토타입은 1월 8일까지 개발하겠습니다.',
        '현우: 수진 님은 요구사항 정의서를 이번 주 금요일까지 정리해 주시고, 하린 님은 와이어프레임을 다음 주 수요일까지 마무리해 주세요.',
        '유진: QA 체크리스트 초안은 1월 15일까지 작성하겠습니다.',
        '현우: 데이터 접근 승인은 제가 12월 29일까지 타 부서에 요청하겠습니다. 가장 큰 리스크는 개인정보 접근 권한입니다.',
        '수진: 개인정보 문서는 검색 대상에서 제외하는 방안을 검토해야 합니다.',
        '현우: 그건 보안팀과 협의해서 확정하죠. 오늘 회의는 여기까지입니다.'
      ].join('\n')
    },
    {
      short: '고객사 미팅',
      title: '고객사 미팅 — 한결 리뉴얼 킥오프',
      date: '2026-12-22',
      desc: '요구사항, 일정, 비용·계약 협의를 고객사와 함께 정리한 미팅.',
      meta: '3명 · 4안건 · 결정 5건 · 할 일 5건',
      text: [
        '소라: 한결 리뉴얼 킥오프 미팅을 시작하겠습니다. 고객사에서 정민 님이 참석하셨습니다.',
        '정민: 안녕하세요. 저희는 기존 예약 폼의 사용성이 가장 큰 문제라고 보고 있습니다. 신청 완료까지 이탈이 많아요.',
        '나윤: 메인 페이지와 예약 폼을 함께 개선하면 이탈을 줄일 수 있습니다. 첫 번째 안건인 요구사항부터 정리할게요.',
        '정민: 메인 페이지에는 시술 소개와 가격표, 예약 버튼이 꼭 있어야 합니다. 예약 폼은 최대한 짧게 줄였으면 좋겠어요.',
        '나윤: 예약 폼은 기존 예약 솔루션을 그대로 쓰는 게 안정적입니다.',
        '소라: 그럼 리뉴얼 범위는 메인 페이지와 예약 폼으로 확정합시다. 예약 폼은 기존 솔루션을 유지하기로 했습니다.',
        '소라: 다음 안건은 일정입니다.',
        '나윤: 메인 페이지 시안 2종은 1월 6일까지 준비하겠습니다.',
        '소라: 1차 시안 제출일은 1월 10일로 합의합시다. 정민 님, 내부 검토 일정이 어떻게 되세요?',
        '정민: 내부 요구사항 목록은 이번 주 금요일까지 정리해서 전달드리겠습니다.',
        '소라: 그럼 1차 시안은 1월 10일까지 제출하기로 확정합니다. 나윤 님이 메인 페이지 시안 2종을 1월 6일까지 준비해 주세요.',
        '나윤: 메인 페이지 시안 2종은 1월 6일까지 만들겠습니다.',
        '소라: 다음 안건은 비용과 계약입니다.',
        '소라: 견적서 수정본은 12월 24일까지 발송하겠습니다. 계약 기간은 3개월로 정합니다.',
        '정민: 견적서는 12월 24일까지 받으면 검토해서 답변드릴게요.',
        '소라: 오늘 회의 내용은 제가 내일까지 정리해서 공유하겠습니다. 감사합니다.'
      ].join('\n')
    }
  ];

  /* ───────────────────────── 2. 파서(규칙 기반 정리) ───────────────────────── */
  var SPEAKER_STOP = new Set([
    '안건', '아젠다', '결정', '결정사항', '액션', '액션아이템', '액션 아이템', '할 일', '할일', '회의', '회의록',
    '참석', '참석자', '일시', '날짜', '장소', '제목', '주제', '요약', '핵심', '핵심 요약', '메모', '비고',
    '다음', '정리', '공지', '안내', '결론', '논의', '논의사항', 'Todo', 'TODO', 'Action', 'Note', 'Agenda',
    'Decision', 'Time', 'Date', 'Topic', '오늘', '내일', '마감', '기한', '예산', '일정', '이슈', '리스크',
    '목표', '범위', '담당', '담당자', '진행', '요청', '공유', '확인', '검토'
  ]);
  function isStopLabel(label) {
    if (!label || SPEAKER_STOP.has(label)) return true;
    if (/^(?:안건|아젠다|결정|액션|할\s?일|요약|공지|안내|논의|회의|참석|일시|날짜|장소|제목|주제|메모|비고|TODO|Action|Note|Agenda|Decision)\b/i.test(label)) return true;
    if (/^\d/.test(label)) return true;
    return false;
  }
  function cleanName(s) { return normSpace(String(s || '')).replace(/\s*(?:님|씨)$/, '').slice(0, 14); }

  function splitLabel(t) {
    var m = /^\[([가-힣A-Za-z][가-힣A-Za-z0-9 _]{1,10})\]\s*(.+)$/.exec(t);
    if (m) return { label: normSpace(m[1]), role: '', body: m[2].trim() };
    m = /^([가-힣A-Za-z][가-힣A-Za-z0-9]{1,5}(?:\s?[가-힣A-Za-z]{1,4})?)\s*(?:\(([^)]{1,18})\))?\s*[:：]\s*(.+)$/.exec(t);
    if (m) {
      var label = normSpace(m[1]);
      if (label.length <= 10 && /^[가-힣A-Za-z][가-힣A-Za-z0-9 ]*$/.test(label)) return { label: label, role: m[2] || '', body: m[3].trim() };
    }
    return null;
  }

  /* 자막(SRT/VTT) → 큐 텍스트 */
  function cueTimeOf(line) {
    var m = /(?:(\d{1,2}):)?(\d{2}):(\d{2})(?:[.,]\d+)?\s*-->/.exec(line || '');
    if (!m) return '';
    return pad2(+(m[1] || 0)) + ':' + m[2] + ':' + m[3];
  }
  function parseSubtitleText(src) {
    var out = [];
    var blocks = src.split(/\n{2,}/);
    for (var bi = 0; bi < blocks.length; bi++) {
      var ls = blocks[bi].replace(/\r/g, '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      if (!ls.length) continue;
      if (/^WEBVTT/i.test(ls[0])) { ls.shift(); if (!ls.length) continue; }
      if (/^(NOTE|STYLE|REGION)\b/i.test(ls[0])) continue;
      var idx = -1;
      for (var i = 0; i < Math.min(2, ls.length); i++) { if (/-->/.test(ls[i])) { idx = i; break; } }
      if (idx === -1) continue;
      var time = cueTimeOf(ls[idx]);
      for (var j = idx + 1; j < ls.length; j++) {
        var raw = ls[j];
        var vm = /^<v(?:\.[^>]*)?\s+([^>]+)>/i.exec(raw);
        var t = raw.replace(/<[^>]+>/g, '').trim();
        if (vm) t = vm[1].trim() + ': ' + t;
        if (!t) continue;
        t = t.replace(/^[-–—]\s*/, '');
        out.push({ text: t, time: time });
      }
    }
    return out;
  }

  /* 문장 분리 (마침표·물음표·느낌표 뒤 공백 기준, 소수점 보호) */
  function splitSentences(text) {
    var out = [], buf = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      buf += ch;
      if (ch === '.' || ch === '!' || ch === '?' || ch === '。' || ch === '！' || ch === '？') {
        var j = i + 1;
        while (j < text.length && /["'”’)\]】]/.test(text.charAt(j))) { buf += text.charAt(j); j++; i = j - 1; }
        var next = text.charAt(j);
        if (j >= text.length || /\s/.test(next)) { var s = buf.trim(); if (s) out.push(s); buf = ''; }
      }
    }
    if (buf.trim()) out.push(buf.trim());
    return out;
  }

  /* 줄 단위 헤딩 */
  function headingOf(t) {
    var m;
    if (/^#{1,4}\s+/.test(t)) { var x = t.replace(/^#{1,4}\s+/, '').trim(); return x.length >= 2 ? { title: x, kind: 'doc' } : null; }
    if ((m = /^[\[【]([^\[\]【】]{1,30})[\]】]\s*(.*)$/.exec(t))) {
      var inner = normSpace(m[1]);
      var restB = normSpace(m[2]);
      if (/^(?:안건|아젠다|AGENDA|Agenda)\s*\d*\s*[.:：\-]?$/i.test(inner) && restB) return { title: restB, kind: 'agenda' };
      if (restB && /^[가-힣]{2,4}$/.test(inner) && !/^(?:안건|아젠다|공지|결정|액션|요약|이슈|주제|제목|안내|알림|TODO|To-?do)/i.test(inner) && (/[.。?!]$/.test(restB) || restB.length > 18)) {
        return null; // [이름] 발언 형태 → 헤딩 아님
      }
      var bt = normSpace((inner.replace(/^(?:안건|아젠다|AGENDA|Agenda)\s*\d*\s*[.:：\-]?\s*/i, '') + ' ' + restB).replace(/^[\s:：\-]+|[\s:：\-]+$/g, ''));
      if (bt.length >= 2 && bt.length <= 45) return { title: bt, kind: 'agenda' };
    }
    if ((m = /^(?:안건|아젠다|AGENDA|Agenda)\s*(?:\d+|[①②③④⑤⑥⑦⑧⑨⑩])?\s*[.:：\-)]\s*(.+)$/.exec(t))) return { title: m[1].trim(), kind: 'agenda' };
    if ((m = /^[■□▶▷◆◇●○★☆]\s*(.+)$/.exec(t))) {
      var rest = m[1].trim();
      if (rest.length <= 30 && !/[.!?]$/.test(rest) && !/(확정|결정|하기로|까지|하겠|합니다|해요|했|됐|입니다|공유|작성|준비|검토|요청|발행|게시|올릴)/.test(rest)) return { title: rest, kind: 'agenda' };
    }
    if ((m = /^\d{1,2}\s*[.)]\s*(.+)$/.exec(t))) {
      var r2 = m[1].trim();
      if (r2.length <= 32 && !/[.!?]$/.test(r2) && !/(확정|결정|하기로|까지|하겠|합니다|해요|했|됐|입니다|제안|부탁|공유|작성|준비|검토|요청|발행|게시|올릴)/.test(r2)) return { title: r2, kind: 'agenda' };
    }
    if (/^[^:：]{2,24}[:：]\s*$/.test(t)) return { title: t.replace(/[:：]\s*$/, '').trim(), kind: 'agenda' };
    return null;
  }

  /* 문장 안의 "첫 번째 안건은 ~" 형태 헤딩 */
  var INLINE_GENERIC = /^(?:세|두|네|여러)?\s?가지|^(?:많|없|있|시작|정리|공유|안건|다|끝|뭐|무엇|어떤|어떻게)/;
  function inlineHeadingOf(s) {
    var t = s.trim();
    if (!/안건/.test(t.slice(0, 22))) return '';
    var m = /^(?:(?:그럼|자|그러면|이제|먼저)\s*)?(?:(?:첫|두|세|네|다섯)\s*번째\s*|마지막\s*(?:번째\s*)?|다음\s*|그다음\s*|이번\s*)?안건(?:은|는|인|이|으로|부터)?\s*(.+)$/.exec(t);
    if (!m) return '';
    var body = m[1].trim().replace(/[.。!?]+$/, '');
    body = body.replace(/\s*(?:부터|에\s*대해|에\s*관해|관련(?:으로)?|을|를)?\s*(?:얘기|이야기|논의|다뤄|다루|살펴|짚어|시작|정리|공유|확인|진행)[가-힣]*\s*(?:하겠습니다|하죠|합시다|보겠습니다|봅시다|할게요|합니다|해요|하자)?$/, '');
    body = body.replace(/\s*(?:입니다|이에요|에요|입니다만|이죠|죠|시죠|이다)$/, '');
    body = normSpace(body).replace(/^[\s,]+|[\s,]+$/g, '');
    if (body.length < 2 || body.length > 34) return '';
    if (INLINE_GENERIC.test(body)) return '';
    return body;
  }

  /* 날짜·마감 파싱 */
  function mkDate(y, m, d, raw) {
    var dt = new Date(y, m - 1, d);
    if (isNaN(dt.getTime())) return null;
    return { raw: normSpace(raw), iso: toISO(dt) };
  }
  function mondayOf(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); var wd = x.getDay(); x.setDate(x.getDate() + (wd === 0 ? -6 : 1 - wd)); return x; }

  function parseDeadline(sentence, baseISO) {
    var base = parseISO(baseISO) || new Date();
    var m;
    // 1) 2026-12-25 / 2026.12.25
    if ((m = /(20\d{2})[.\-\/]\s?(\d{1,2})[.\-\/]\s?(\d{1,2})\s*(?:\(([월화수목금토일])\))?\s*(?:까지|전까지|안에|마감)?/.exec(sentence))) {
      var r1 = mkDate(+m[1], +m[2], +m[3], m[0]); if (r1) return r1;
    }
    // 2) M월 D일
    if ((m = /(\d{1,2})\s*월\s*(\d{1,2})\s*일\s*(?:\(([월화수목금토일])\))?\s*(?:까지|전까지|안에|마감|중)?/.exec(sentence))) {
      var y = base.getFullYear();
      var dt = new Date(y, +m[1] - 1, +m[2]);
      if (dt.getTime() < startOfDay(base).getTime() - 45 * 86400000) dt = new Date(y + 1, +m[1] - 1, +m[2]);
      return { raw: normSpace(m[0]), iso: toISO(dt) };
    }
    // 3) 이번 주/다음 주 + 요일 / X요일까지
    if ((m = /(?:(이번\s*주|금주|다음\s*주|차주|다다음\s*주)\s*)?(월|화|수|목|금|토|일)\s*요일\s*(까지|전까지|안에|마감|중)?/.exec(sentence))) {
      var mod = m[1] || ''; var wd = '일월화수목금토'.indexOf(m[2]); var suf = m[3] || '';
      if (mod || suf) {
        var target;
        if (mod) {
          var off = /다다음/.test(mod) ? 2 : /다음|차주/.test(mod) ? 1 : 0;
          var mon = mondayOf(base);
          target = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + off * 7 + ((wd + 6) % 7));
        } else {
          target = new Date(base.getFullYear(), base.getMonth(), base.getDate() + ((wd - base.getDay() + 7) % 7));
        }
        return { raw: normSpace(m[0]), iso: toISO(target) };
      }
    }
    // 4) 오늘/내일/모레 + 까지
    if ((m = /(오늘|내일|모레)\s*(?:까지|전까지|안에|마감)/.exec(sentence))) {
      var add = m[1] === '오늘' ? 0 : m[1] === '내일' ? 1 : 2;
      var t4 = new Date(base.getFullYear(), base.getMonth(), base.getDate() + add);
      return { raw: normSpace(m[0]), iso: toISO(t4) };
    }
    // 5) 이번 주/금주/다음 주/차주 + 까지
    if ((m = /(이번\s*주|금주|다음\s*주|차주)\s*(?:까지|전까지|안에|마감|중)/.exec(sentence))) {
      var off5 = /다음|차주/.test(m[1]) ? 1 : 0;
      var mon5 = mondayOf(base);
      var fri = new Date(mon5.getFullYear(), mon5.getMonth(), mon5.getDate() + off5 * 7 + 4);
      return { raw: normSpace(m[0]), iso: toISO(fri) };
    }
    // 6) 월말 / 주말
    if ((m = /(?:이번\s*달\s*말|이달\s*말|월말)\s*(?:까지|전까지|안에|마감)?/.exec(sentence))) {
      var last = new Date(base.getFullYear(), base.getMonth() + 1, 0);
      return { raw: normSpace(m[0]), iso: toISO(last) };
    }
    if ((m = /주말\s*(?:까지|전까지|안에|마감)/.exec(sentence))) {
      var sun = new Date(base.getFullYear(), base.getMonth(), base.getDate() + ((7 - base.getDay()) % 7));
      return { raw: normSpace(m[0]), iso: toISO(sun) };
    }
    // 7) N일/N주/N시간 이내·안에
    if ((m = /(\d+)\s*(일|주|시간)\s*(?:이내|안에|내)/.exec(sentence))) {
      var n = +m[1]; var unit = m[2];
      var add7 = unit === '일' ? n : unit === '주' ? n * 7 : 0;
      var t7 = new Date(base.getFullYear(), base.getMonth(), base.getDate() + add7);
      return { raw: normSpace(m[0]), iso: toISO(t7) };
    }
    // 8) D-3
    if ((m = /D\s*[-+]\s*(\d+)/i.exec(sentence))) {
      var n8 = +m[1];
      var t8 = new Date(base.getFullYear(), base.getMonth(), base.getDate() + (/D\s*\-/i.test(m[0]) ? n8 : -n8));
      return { raw: normSpace(m[0]), iso: toISO(t8) };
    }
    return null;
  }

  /* 결정·액션 판별 규칙 */
  var DECISION_RE = new RegExp(
    '(?:결정\\s*[:：]|결정(?:했|됐|하|합|된|한다|합니다|입니다|사항)|확정(?:했|됐|하|합|된|한다|합니다|입니다|합시다|하죠)|' +
    '승인(?:했|됐|하|합|된|한다|합니다)|채택(?:했|됐|하|합|된|한다|합니다|합시다)|의결(?:했|하|합|된)?|' +
    '합의(?:했|하|됐|했습니다|합시다|합니다|했어요)|선정(?:했|됐|하|합|된)?|한정(?:한다|합시다|하기로|했다|합니다|하죠|했어요)|' +
    '(?:하기|진행하기|유지하기|도입하기|사용하기|적용하기|변경하기|연기하기|취소하기|보류하기|제외하기|포함하기|축소하기|' +
    '확대하기|늦추기|당기기|공유하기|제출하기|발송하기|배포하기|오픈하기|시작하기|정하기|줄이기|늘리기|바꾸기|옮기기|잡기|만들기|' +
    '추가하기|삭제하기|교체하기|재개하기|중단하기|미루기|한정하기|확정하기)\\s*로\\s*(?:했|했어요|했습니다|했음|함|합니다|결정|정했|확정|합의|한다|하자|하죠)|' +
    '(?:으로|로)\\s*(?:한다|합니다|했다|함|하기로|정한다|정했다|정합니다|확정|결정|한정한다|미룹시다|미루기로|[가-힣]{1,5}시다|[가-힣]{1,5}죠))'
  );
  var ACTION_VERB = /(작성|준비|공유|전달|발송|제출|정리|확인|검토|리뷰|구현|개발|수정|보완|업로드|등록|예약|조사|분석|테스트|QA|기획|설계|제작|연락|회신|요청|보고(?:해|드리|하|할|서)|안내|세팅|셋업|배포|오픈|리서치|발주|결제|송금|반영|진행|처리|정독|공지|모집|인터뷰|촬영|편집|디자인|작업|마무리|점검|측정|수집|이관|정산|계약|서명|답변|만들|보내|알려|잡아|잡기|줄이|줄여|늘려|고치|고쳐|바꿔|바꾸|추가|삭제|교체|발행|게시|올릴|올려|올리|총괄)/;
  var ACTION_COMMIT = /(?:하겠|할게|드리겠|드릴게|보내겠|보낼게|올리겠|올릴게|맡겠|맡을게|할\s*예정|하기로\s*(?:했|함|합니다|했습니다|합의|결정|정했|확정)|드리겠습니다)/;
  var ACTION_SELF = /(?:^|\s)(?:제가|내가|저는|나는)(?:\s|$)/;
  var ACTION_MUST = /해야\s*(?:합니다|해요|한다|함|지)/;
  var ACTION_REQUEST = /(?:해\s*주(?:세요|시면|시고|면|시길|줘요|줘)|해\s*줘|부탁(?:해|드립|합|합니다|해요)|맡아\s*주)/;
  var ACTION_LABEL = /^(?:할\s?일|액션(?:\s?아이템)?|TODO|To-?do|Action|과제|요청)\s*[:：\-]\s*/i;

  function isQuestion(s) {
    return /[?？]\s*$/.test(s) || /(?:까요|나요|을까요|할까요|인가요|어때요|아닌가요|있나요|될까요|할지|건가요)\s*[.。]?\s*$/.test(s);
  }
  function isDecisionText(s) {
    var ex = /^(?:결정(?:사항)?|확정|의결)\s*[:：]/.test(s);
    return ex || (DECISION_RE.test(s) && !isQuestion(s));
  }
  function stripLead(t) {
    return String(t || '').trim()
      .replace(/^[■□▶▷◆◇●○★☆\-*•·▪◦→]+\s*/, '')
      .replace(/^(?:그래서|그럼|그러면|그리고|또한|또|자|일단|음+|어+|네+|아+|그런데|근데)\s*[,，]?\s*/, '')
      .replace(/^[■□▶▷◆◇●○★☆\-*•·▪◦→]+\s*/, '');
  }
  function cleanDecision(s) {
    var t = stripLead(s);
    t = t.replace(/^(?:결정(?:사항)?|확정|의결)\s*[:：\-]\s*/, '');
    t = normSpace(t).replace(/[.。]+$/, '');
    if (t.length > 170) t = t.slice(0, 168).trim() + '…';
    return t + '.';
  }
  function cleanTaskText(sentence, owner, deadlineRaw, alias) {
    var t = String(sentence || '');
    if (deadlineRaw) t = t.replace(deadlineRaw, ' ');
    t = stripLead(t);
    t = t.replace(/^(?:부터|까지|전까지|안에)\s*/, '');
    t = t.replace(ACTION_LABEL, '');
    t = t.replace(/^@[가-힣A-Za-z0-9_]+\s*[,，]?\s*/, '');
    if (owner && owner !== '미정' && owner !== '팀 전체' && owner.indexOf('·') === -1) {
      var er = '(?:' + escapeReg(owner) + (alias ? '|' + escapeReg(alias) : '') + ')';
      var leadRe = new RegExp('^(?:담당(?:자)?\\s*[:：]?\\s*)?' + er + '\\s*(?:님|씨)?\\s*(?:(?:이|가|은|는|도|께서|한테|에게|쪽에서|쪽은|에서|랑|와|과|하고|부터|까지)\\s*)?[,，]?\\s*[-–—:：]?\\s*');
      t = t.replace(leadRe, '');
    }
    t = t.replace(/^(?:그래서|그럼|그러면|그리고|또한|또|자|일단|음+|어+|네+|아+|그런데|근데)\s*[,，]?\s*/, '');
    t = t.replace(/(?:^|\s)(?:제가|내가|저희가|우리가)\s+/g, ' ');
    t = normSpace(t);
    var endings = [
      [/([가-힣A-Za-z0-9]+?)하기로\s*(?:했|했어요|했습니다|했음|함|합니다|결정했\w*|정했\w*|합의했\w*|확정했\w*)\s*(?:습니다|어요|다|음)?\s*[.。!]?$/, '$1하기'],
      [/답변드릴(?:게요|게|거예요)\s*[.。!]?$/, '답변하기'],
      [/알려드릴(?:게요|게|거예요)\s*[.。!]?$/, '알려주기'],
      [/답변드리(?:겠습니다|겠어요|겠다)\s*[.。!]?$/, '답변하기'],
      [/알려드리(?:겠습니다|겠어요|겠다)\s*[.。!]?$/, '알려주기'],
      [/([가-힣A-Za-z0-9]+?)드리겠(?:습니다|어요|요|다)?\s*[.。!]?$/, '$1하기'],
      [/([가-힣A-Za-z0-9]+?)드릴(?:게요|게|거예요)\s*[.。!]?$/, '$1하기'],
      [/([가-힣A-Za-z0-9]+?)하겠(?:습니다|어요|다|음)?\s*[.。!]?$/, '$1하기'],
      [/([가-힣A-Za-z0-9]+?)겠(?:습니다|어요|다|음)?\s*[.。!]?$/, '$1기'],
      [/([가-힣A-Za-z0-9]+?)할\s*(?:게요|게|예정입니다|예정이에요|예정|것입니다|것|거예요)\s*[.。!]?$/, '$1하기'],
      [/([가-힣A-Za-z0-9]+?)해야\s*(?:합니다|해요|한다|함|지)\s*[.。!]?$/, '$1하기'],
      [/([가-힣A-Za-z0-9]+?)해\s*주(?:세요|시면|시고|면|시길|줘요|줘|기로\s*(?:했|함|합니다|했습니다))\s*[.。!]?$/, '$1하기'],
      [/([가-힣A-Za-z0-9]+?)해\s*보겠(?:습니다|어요)?\s*[.。!]?$/, '$1하기'],
      [/\s*부탁(?:드립니다|드려요|해요|합니다|함)\s*[.。!]?$/, ''],
      [/\s*부탁\s*[.。!]?$/, '']
    ];
    for (var i = 0; i < endings.length; i++) {
      if (endings[i][0].test(t)) { t = t.replace(endings[i][0], endings[i][1]); break; }
    }
    t = t.replace(/\s*올릴\s*(?:것|게요|게)?\s*[.。!]?$/, ' 올리기').trim();
    t = t.replace(/[.。!?]+$/, '').replace(/^[\s,，·\-–—:：]+|[\s,，·\-–—:：]+$/g, '');
    t = t.replace(/\s*[은는이가을를]$/, '');
    t = normSpace(t);
    if (t.replace(/\s/g, '').length < 2) return normSpace(sentence).replace(/[.。]+$/, '');
    return t;
  }

  var NAME_STOP = new Set(['우리', '저희', '이번', '다음', '오늘', '내일', '모레', '전체', '모두', '각자', '회의', '일정', '예산', '범위', '결과', '내용', '관련', '모든', '먼저', '그럼', '그리고', '하지만', '그런데', '제가', '내가', '오전', '오후', '당일', '익일', '주말', '월말', '금주', '차주', '다음주', '이번주', '안건', '결정', '액션', '요약', '핵심', '목표', '기한', '마감', '작업', '검토', '확인', '진행', '공유', '제출', '발송', '작성', '준비', '수정', '변경', '개선', '도입', '확정', '회의록', '문서', '페이지', '서류', '고객', '담당', '팀', '채용', '면접', '공고', '비용', '계약', '일부', '해당', '관계', '내부', '외부', '신규', '기존', '최종', '초안', '완료', '진척', '상태', '그것', '이것', '저것', '이거', '그거', '저거', '누가', '무엇', '어디', '언제', '시안', '목록', '요구사항', '피드백', '리뷰', '테스트', '배포', '런칭', '마감일', '계획서', '보고서', '오류', '버그', '작업물', '아이콘', '랜딩', '캠페인', '광고', '예산안', '이사는', '대리가']);
  function nameVariants(p) {
    var arr = [p];
    var flat = String(p || '').replace(/\s/g, '');
    if (/^[가-힣]{3,4}$/.test(flat)) {
      var v1 = flat.slice(1);
      if (v1.length >= 2 && arr.indexOf(v1) === -1) arr.push(v1);
    }
    return arr;
  }
  function findOwnerByName(clause, participants) {
    var best = null;
    for (var i = 0; i < participants.length; i++) {
      var p = participants[i]; if (!p) continue;
      var vs = nameVariants(p);
      for (var vi = 0; vi < vs.length; vi++) {
        var v = vs[vi];
        var re = new RegExp(escapeReg(v) + '\\s*(?:님|씨)?', 'g');
        var mm;
        while ((mm = re.exec(clause))) {
          var prevCh = mm.index > 0 ? clause.charAt(mm.index - 1) : '';
          if (prevCh && /[가-힣A-Za-z0-9]/.test(prevCh)) continue;
          var afterIdx = mm.index + mm[0].length;
          var after = clause.slice(afterIdx, afterIdx + 4);
          var polite = /(?:님|씨)/.test(mm[0].slice(v.length));
          var part = /^(?:이|가|은|는|도|께서|한테|에게|쪽|부터|까지|랑|와|과|하고)/.test(after);
          var voc = /^[,，]/.test(clause.slice(afterIdx));
          if (part || polite || voc) {
            var score = (part ? 2 : 0) + (polite ? 1 : 0) + (vi === 0 ? 1 : 0) + (mm.index <= 2 ? 2 : 0);
            if (!best || score > best.score) best = { name: cleanName(p), alias: (vi > 0 ? v : ''), idx: mm.index, score: score };
          }
        }
      }
      if (!best) {
        var re2 = new RegExp('(?:^|[\\s,，(])' + escapeReg(p) + '(?=[\\s,，.)]|$)');
        var mm2 = re2.exec(clause);
        if (mm2) best = { name: cleanName(p), alias: '', idx: mm2.index + (mm2[0].length - p.length), score: 1 };
      }
    }
    return best;
  }
  function findOwner(clause, participants, fallbackSpeaker) {
    var m = /@([가-힣A-Za-z0-9_]{2,12})/.exec(clause);
    if (m) return { name: cleanName(m[1]), idx: m.index };
    m = /(?:담당(?:자)?|owner)\s*[:：]?\s*([가-힣]{2,4})/.exec(clause);
    if (m && !/[:：]\s*$/.test(m[0])) return { name: m[1], idx: m.index };
    var byP = findOwnerByName(clause, participants);
    if (byP) return byP;
    // 노트형 입력: 참석자 목록이 없어도 "서연 님이", "김대리가", "현우님은" 같은 이름을 찾음
    if (!participants || !participants.length) {
      var gm = /(?:^|[\s,，(])([가-힣]{2,4}?)\s*(?:님|씨)?\s*(?:이|가|은|는|도|께서|한테|에게|쪽에서)\s+/.exec(clause);
      if (gm) {
        var nm = gm[1];
        if (!NAME_STOP.has(nm) && !/요일$/.test(nm)) return { name: nm, idx: gm.index };
      }
    }
    return null;
  }
  function findOwnerInSentence(sentence, participants) { return findOwnerByName(sentence, participants); }

  function splitClauses(text) {
    var parts = String(text || '').split(/,(?!\d{3})/);
    return parts.map(function (x) { return x.trim(); }).filter(Boolean);
  }

  function extractActions(s, participants, baseISO) {
    var out = [];
    var text = s.text.trim();
    var isDec = isDecisionText(text);
    var clauses = splitClauses(text);
    for (var ci = 0; ci < clauses.length; ci++) {
      var clause = clauses[ci];
      if (!clause) continue;
      var hasLabel = ACTION_LABEL.test(clause);
      if (hasLabel) clause = clause.replace(ACTION_LABEL, '');
      var dl = parseDeadline(clause, baseISO);
      var verb = ACTION_VERB.test(clause);
      var commit = ACTION_COMMIT.test(clause);
      var self = ACTION_SELF.test(clause);
      var imperative = ACTION_REQUEST.test(clause);
      var must = ACTION_MUST.test(clause);
      var own = findOwner(clause, participants);
      var hasOwner = !!own;
      var signal = hasLabel || (verb && (hasOwner || commit || self || imperative || must || !!dl));
      if (!signal) continue;
      if (!verb && !hasLabel) {
        if (!(hasOwner && dl && (commit || imperative || must))) continue;
      }
      // 결정 문장인데 담당자·1인칭·요청이 없으면 액션으로 만들지 않음
      if (isDec && !hasOwner && !self && !imperative) continue;
      var owner = '미정';
      if (hasOwner) owner = own.name;
      else if (/(?:우리|다\s?같이|팀\s?전체|전체|모두|팀에서|팀이)/.test(clause)) owner = '팀 전체';
      else if (self && s.speaker) owner = s.speaker;
      else if (commit && s.speaker) owner = s.speaker;
      else if (must && s.speaker) owner = s.speaker;
      else if (/(?:제가|내가)/.test(text) && s.speaker) owner = s.speaker;
      var deadlineRaw = dl ? dl.raw : '';
      var ownerAlias = (hasOwner && own && own.alias && own.alias !== own.name) ? own.alias : '';
      var task = cleanTaskText(clause, owner, deadlineRaw, ownerAlias);
      if (!task || task.replace(/\s/g, '').length < 2) continue;
      out.push({
        owner: owner,
        task: task,
        deadlineRaw: deadlineRaw,
        deadlineISO: dl ? dl.iso : '',
        agendaIdx: s.agendaIdx,
        speaker: s.speaker || '',
        source: clause,
        sid: s.id
      });
    }
    return out;
  }

  /* 키워드 추출 (안건 이름 자동 생성용) */
  var KW_STOP = new Set(['회의', '오늘', '이번', '다음', '우리', '저희', '그것', '이것', '저것', '부분', '생각', '얘기', '이야기', '관련',
    '대한', '통해', '위해', '때문', '경우', '정도', '조금', '가장', '먼저', '일단', '그럼', '그리고', '그래서', '하지만', '그런데',
    '감사합니다', '수고', '시작', '정리', '공유', '확인', '진행', '가능', '필요', '중요', '문제', '내용', '방식', '것', '수', '때', '등',
    '및', '더', '잘', '안', '못', '같은', '다른', '새로운', '많은', '있는', '없는', '하는', '되는', '이런', '그런', '어떤', '모든',
    '각', '매', '주', '월', '일', '년', '명', '개', '건', '원', '이상', '이하', '마지막', '첫', '두', '세', '네', '네요', '있어요', '없어요',
    '넷째', '다섯째', '첫째', '둘째', '셋째', '주간회의', '주간회', '킥오프', '미팅', '사내', '안건', '아젠다', '회의록', '회의', '전체', '당사']);
  function stripParticle(w) {
    return w.replace(/(?:에서는|에서도|에게는|으로는|으로부터|으로|에서|에게|한테|까지|부터|처럼|보다|하고|이랑|랑|와|과|은|는|이|가|을|를|의|에|도|로|만|이다|입니다|이에요|예요|입니다만|합니다|했다|한다|하고|해서|하면|하지|되는|되고|된다)$/, '');
  }
  function extractKeywords(text) {
    var out = [];
    var cleaned = String(text || '').replace(/[^가-힣A-Za-z0-9%]+/g, ' ').trim();
    var toks = cleaned.split(/\s+/);
    for (var i = 0; i < toks.length; i++) {
      var raw = toks[i];
      if (raw.length < 2 || /^\d+$/.test(raw)) continue;
      if (KW_STOP.has(raw)) continue;
      var w = raw;
      for (var k = 0; k < 2; k++) { var nw = stripParticle(w); if (nw.length >= 2 && nw !== w) w = nw; else break; }
      if (w.length < 2 || KW_STOP.has(w) || KW_STOP.has(raw)) continue;
      if (/(?:하기|하는|하면|해서|했다|한다|합니다|입니다|이에요|해요|겠습니다|습니다|니까|는데|지만|인지|이다|볼게요|할게요|갈게요|할게|게요|하죠|보죠|시죠|있어요|없어요|같아요|해봐요)$/.test(w)) continue;
      if (/^[0-9%]+$/.test(w)) continue;
      if (/[0-9]/.test(w)) continue;
      out.push(w);
    }
    return out;
  }
  function topKeywords(text, limit) {
    var counts = new Map(), order = new Map();
    var kws = extractKeywords(text);
    for (var i = 0; i < kws.length; i++) {
      var w = kws[i];
      counts.set(w, (counts.get(w) || 0) + 1);
      if (!order.has(w)) order.set(w, i);
    }
    return Array.from(counts.entries())
      .sort(function (a, b) { return b[1] - a[1] || order.get(a[0]) - order.get(b[0]); })
      .slice(0, limit || 2).map(function (e) { return e[0]; });
  }

  function fallbackSections(sentences) {
    if (!sentences.length) return [];
    var paras = [], lastPara = null;
    for (var i = 0; i < sentences.length; i++) {
      var s = sentences[i];
      if (!lastPara || s.para !== lastPara.para) { lastPara = { para: s.para, sents: [] }; paras.push(lastPara); }
      lastPara.sents.push(s);
    }
    var multi = paras.filter(function (p) { return p.sents.length >= 2; });
    var groups = [];
    if (multi.length >= 2) {
      paras.forEach(function (p) { groups.push(p.sents); });
      var merged = [];
      groups.forEach(function (g) {
        if (g.length < 2 && merged.length) merged[merged.length - 1] = merged[merged.length - 1].concat(g);
        else merged.push(g);
      });
      groups = merged;
    } else {
      var cur = [], curKw = {};
      var flush = function () { if (cur.length) { groups.push(cur); cur = []; curKw = {}; } };
      for (var j = 0; j < sentences.length; j++) {
        var sj = sentences[j];
        var kws = extractKeywords(sj.text);
        var top = Object.keys(curKw).sort(function (a, b) { return curKw[b] - curKw[a]; }).slice(0, 3);
        var overlap = kws.some(function (k) { return top.indexOf(k) !== -1; });
        if (cur.length >= 3 && top.length && !overlap) flush();
        cur.push(sj);
        kws.forEach(function (k) { curKw[k] = (curKw[k] || 0) + 1; });
      }
      flush();
    }
    var secs = groups.map(function (g, idx) {
      var kw = topKeywords(g.map(function (x) { return x.text; }).join(' '), 2);
      return { title: kw.length ? kw.join(' · ') : ('논의 ' + (idx + 1)), sentences: g };
    });
    if (secs.length > 8) {
      var extra = secs.splice(7);
      extra.forEach(function (sec) { secs[6].sentences = secs[6].sentences.concat(sec.sentences); });
      secs[6].title += ' 외';
    }
    return secs;
  }

  function normKey(s) { return String(s || '').replace(/[^가-힣A-Za-z0-9]/g, ''); }
  function similarText(a, b) {
    var na = normKey(a), nb = normKey(b);
    if (!na || !nb) return false;
    if (na === nb) return true;
    var short = na.length <= nb.length ? na : nb, long = na.length <= nb.length ? nb : na;
    return short.length >= 8 && long.indexOf(short) !== -1;
  }
  function taskTokens(task) {
    var t = String(task || '').replace(/[.。]+$/g, '');
    var toks = t.split(/\s+/).map(function (w) { return stripParticle(w.replace(/[^\w가-힣%]+/g, '')); }).filter(function (w) { return w && w.length >= 1 && !/^(?:은|는|이|가|을|를|도|에|로|의|과|와|만)$/.test(w); });
    // 마지막 동작어(하기/전달하기 등)는 비교에서 제외
    if (toks.length > 1 && /(?:하기|하기로)$/.test(toks[toks.length - 1])) toks.pop();
    return toks.map(function (w) { return w.toLowerCase(); });
  }
  function taskSimilarity(a, b) {
    var ta = taskTokens(a), tb = taskTokens(b);
    if (!ta.length || !tb.length) return 0;
    var sa = new Set(ta), sb = new Set(tb), inter = 0;
    sa.forEach(function (x) { if (sb.has(x)) inter++; });
    var union = new Set(ta.concat(tb)).size;
    return union ? inter / union : 0;
  }
  function isSameAction(a, b) {
    if (a.deadlineISO && b.deadlineISO && a.deadlineISO !== b.deadlineISO) return false;
    var sim = taskSimilarity(a.task, b.task);
    if (a.owner === b.owner) {
      if (sim >= 0.55 || similarText(a.task, b.task)) return true;
      // 같은 담당자·같은 마감일이고 한쪽 표현이 다른 쪽에 완전히 포함되면 같은 할 일
      if (a.deadlineISO && b.deadlineISO && a.deadlineISO === b.deadlineISO) {
        var sa = new Set(taskTokens(a.task)), sb = new Set(taskTokens(b.task));
        if (sa.size && sb.size) {
          var small = sa.size <= sb.size ? sa : sb, big = sa.size <= sb.size ? sb : sa;
          var allIn = true; small.forEach(function (x) { if (!big.has(x)) allIn = false; });
          if (allIn) return true;
        }
      }
      return false;
    }
    return sim >= 0.72;
  }

  function pickSectionLines(sec) {
    var strong = [], others = [];
    sec.sentences.forEach(function (s, i) {
      if (s.text.length < 6) return;
      var score = 0;
      if (i === 0) score += 2;
      if (/\d/.test(s.text)) score += 1;
      if (/(현황|결과|문제|이슈|제안|의견|목표|일정|예산|비율|증가|감소|늘었|줄었|필요|중요|리스크|범위|공수|이탈|전환|가입|리텐션|검색|시안|견적|요구사항)/.test(s.text)) score += 1;
      if (s.text.length >= 12 && s.text.length <= 95) score += 1;
      if (isQuestion(s.text)) score -= 1;
      var item = { s: s, i: i, score: score };
      if (score >= 2) strong.push(item); else others.push(item);
    });
    strong.sort(function (a, b) { return b.score - a.score || a.i - b.i; });
    others.sort(function (a, b) { return b.score - a.score || a.i - b.i; });
    var picked = strong.slice(0, 3);
    for (var i = 0; i < others.length && picked.length < 3; i++) picked.push(others[i]);
    picked.sort(function (a, b) { return a.i - b.i; });
    return picked.map(function (p) { return { speaker: p.s.speaker || '', text: truncate(p.s.text, 130) }; });
  }

  function buildSummary(r) {
    var titles = r.agendas.map(function (a) { return a.title; }).filter(function (t) { return t && t.indexOf('여는 말') !== 0; }).slice(0, 3);
    var l1;
    if (titles.length) {
      l1 = titles.join(', ') + (r.agendas.filter(function (a) { return a.title.indexOf('여는 말') !== 0; }).length > 3 ? ' 등' : '') +
        ' 안건을 논의하고, 결정 ' + r.decisions.length + '건과 할 일 ' + r.actions.length + '건을 정리했습니다.';
    } else {
      l1 = '결정 ' + r.decisions.length + '건과 할 일 ' + r.actions.length + '건을 정리했습니다.';
    }
    var l2 = r.decisions.length
      ? '핵심 결정 — ' + r.decisions[0].text + (r.decisions.length > 1 ? ' (외 ' + (r.decisions.length - 1) + '건)' : '')
      : '기록에서 뚜렷한 결정사항은 찾지 못했습니다.';
    var l3;
    if (r.actions.length) {
      var a = r.actions[0];
      var dl = a.deadlineISO ? ' (~' + koDate(a.deadlineISO) + ')' : '';
      l3 = '가장 먼저 할 일 — ' + a.owner + ' · ' + a.task + dl + (r.actions.length > 1 ? ' (외 ' + (r.actions.length - 1) + '건)' : '');
    } else {
      l3 = '기록에서 담당자를 지정한 할 일은 찾지 못했습니다.';
    }
    return [l1, l2, l3].map(function (x) { return truncate(x, 120); });
  }

  function parseMeeting(raw, opts) {
    opts = opts || {};
    var text = String(raw == null ? '' : raw).replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').replace(/\ufeff/g, '').trim();
    if (!text) return null;

    var isSub = /-->/.test(text) && /\d{2}:\d{2}/.test(text);
    var rawLines = [];
    if (isSub) {
      var cues = parseSubtitleText(text);
      cues.forEach(function (c) { rawLines.push({ text: c.text, time: c.time, para: 0 }); });
    } else {
      var para = 0;
      text.split('\n').forEach(function (ln) {
        if (!ln.trim()) { para++; return; }
        rawLines.push({ text: ln.trim(), time: '', para: para });
      });
    }
    rawLines = rawLines.filter(function (l) { return !/^(?:```|---+|\*\*\*+|===+)$/.test(l.text); });
    if (!rawLines.length) return null;

    // 발화자 라벨 판별
    var counts = {};
    rawLines.forEach(function (l) { var p = splitLabel(l.text); if (p && !isStopLabel(p.label)) counts[p.label] = (counts[p.label] || 0) + 1; });
    var labels = Object.keys(counts);
    var repeated = labels.filter(function (k) { return counts[k] >= 2; });
    var plausible = labels.filter(function (k) { return /^[가-힣]{2,4}$/.test(k.replace(/\s/g, '')) || /^[A-Za-z][A-Za-z0-9 .]{1,10}$/.test(k); });
    var transcriptMode = repeated.length >= 1 || (labels.length >= 2 && plausible.length >= 2);

    var utterances = [];
    var curU = null;
    for (var li = 0; li < rawLines.length; li++) {
      var rl = rawLines[li];
      var t = rl.text.replace(/^[-*•·▪◦●○→▶▷]\s+/, '').trim();
      if (!t) continue;
      var h = headingOf(t);
      if (h) { curU = null; utterances.push({ type: 'heading', title: h.title, kind: h.kind || 'agenda', para: rl.para, time: rl.time }); continue; }
      if (transcriptMode) {
        var p = splitLabel(t);
        if (p && !isStopLabel(p.label)) {
          curU = { type: 'text', speaker: cleanName(p.label), role: p.role || '', text: p.body, time: rl.time || '', para: rl.para };
          utterances.push(curU);
        } else if (curU) {
          curU.text += ' ' + t;
        } else {
          curU = null;
          utterances.push({ type: 'text', speaker: '', role: '', text: t, time: rl.time || '', para: rl.para });
        }
      } else {
        utterances.push({ type: 'text', speaker: '', role: '', text: t, time: rl.time || '', para: rl.para });
      }
    }
    if (!utterances.length) return null;

    // 문장 토큰 + 인라인 헤딩
    var sentences = [];
    var secTokens = [];
    for (var ui = 0; ui < utterances.length; ui++) {
      var u = utterances[ui];
      if (u.type === 'heading') { secTokens.push({ type: 'heading', title: u.title, kind: u.kind || 'agenda' }); continue; }
      var parts = splitSentences(u.text);
      for (var pi = 0; pi < parts.length; pi++) {
        var sTxt = normSpace(parts[pi]);
        if (sTxt.replace(/[^가-힣A-Za-z0-9]/g, '').length < 2) continue;
        var ih = inlineHeadingOf(sTxt);
        if (ih) { secTokens.push({ type: 'heading', title: ih, inline: true, kind: 'agenda' }); continue; }
        var sid = sentences.length;
        sentences.push({ id: sid, text: sTxt, speaker: u.speaker || '', time: u.time || '', para: u.para });
        secTokens.push({ type: 'sentence', sid: sid });
      }
    }
    if (!sentences.length) return null;

    // 참석자
    var participants = [];
    var seenP = {};
    utterances.forEach(function (u2) {
      if (u2.type === 'text' && u2.speaker && !seenP[u2.speaker]) { seenP[u2.speaker] = 1; participants.push(u2.speaker); }
    });
    if (!participants.length) {
      for (var ri = 0; ri < rawLines.length; ri++) {
        var pm = /^(?:참석(?:자|인)?|참여자|Attendees?)\s*[:：]\s*(.+)$/i.exec(rawLines[ri].text.trim());
        if (pm) {
          participants = pm[1].split(/[,，·/]|\s+및\s+|\s+and\s+/).map(function (x) { return cleanName(x.replace(/\(.*?\)/g, '')); })
            .filter(function (x) { return x && x.length <= 12 && !/^(?:없음|없다)/.test(x); });
          break;
        }
      }
    }
    participants = participants.slice(0, 12);

    // 날짜
    var dateISO = /^\d{4}-\d{2}-\d{2}$/.test(opts.dateISO || '') ? opts.dateISO : '';
    if (!dateISO) {
      var dm = /(20\d{2})[.\-\/]\s?(\d{1,2})[.\-\/]\s?(\d{1,2})/.exec(text.slice(0, 400));
      if (dm) dateISO = dm[1] + '-' + pad2(+dm[2]) + '-' + pad2(+dm[3]);
      else {
        var md = /(\d{1,2})\s*월\s*(\d{1,2})\s*일/.exec(text.slice(0, 300));
        if (md) dateISO = new Date().getFullYear() + '-' + pad2(+md[1]) + '-' + pad2(+md[2]);
      }
    }
    if (!dateISO) dateISO = todayISO();

    // 제목
    var title = normSpace(opts.title || '');
    if (!title) {
      var fh = null;
      for (var ti = 0; ti < secTokens.length; ti++) { if (secTokens[ti].type === 'heading' && secTokens[ti].kind === 'doc') { fh = secTokens[ti]; break; } }
      if (fh) title = fh.title;
      else {
        var fl = normSpace(rawLines[0].text.replace(/^[-*•·]\s+/, ''));
        if (fl && fl.length >= 2 && fl.length <= 32 && !/[.。?!]$/.test(fl) && !splitLabel(fl)) title = fl;
      }
    }
    if (!title) title = '회의록 ' + koDate(dateISO);

    // 섹션 구성
    var sections = [];
    var curSec = null;
    var preSents = [];
    for (var si = 0; si < secTokens.length; si++) {
      var tok = secTokens[si];
      if (tok.type === 'heading') { curSec = { title: tok.title, sentences: [] }; sections.push(curSec); }
      else {
        var sent = sentences[tok.sid];
        if (curSec) curSec.sentences.push(sent); else preSents.push(sent);
      }
    }
    if (!sections.length) {
      sections = fallbackSections(preSents);
    } else if (preSents.length) {
      if (preSents.length >= 2) {
        var pre = { title: '여는 말', sentences: preSents };
        if (preSents.length >= 3) {
          var pk = topKeywords(preSents.map(function (x) { return x.text; }).join(' '), 2);
          if (pk.length) pre.title = '여는 말 · ' + pk.join(' · ');
        }
        sections.unshift(pre);
      } else {
        sections[0].sentences = preSents.concat(sections[0].sentences);
      }
    }
    sections = sections.filter(function (sec) { return sec.sentences.length; });
    if (!sections.length) sections = [{ title: '논의 전체', sentences: sentences.slice() }];
    if (sections.length > 8) {
      var extra = sections.splice(7);
      extra.forEach(function (sec) { sections[6].sentences = sections[6].sentences.concat(sec.sentences); });
      sections[6].title += ' 외';
    }
    sections.forEach(function (sec, idx) { sec.sentences.forEach(function (s2) { s2.agendaIdx = idx; }); });

    // 결정·액션 추출
    var decisions = [];
    var actions = [];
    for (var sIdx = 0; sIdx < sentences.length; sIdx++) {
      var s3 = sentences[sIdx];
      s3.agendaIdx = (s3.agendaIdx == null ? 0 : s3.agendaIdx);
      var st = s3.text;
      // 결정
      if (isDecisionText(st)) {
        var dtext = cleanDecision(st);
        var dupD = decisions.some(function (d) { return similarText(d.text, dtext); });
        if (!dupD && dtext.length > 3) decisions.push({ text: dtext, speaker: s3.speaker || '', agendaIdx: s3.agendaIdx, sid: s3.id });
      }
      // 액션
      var found = extractActions(s3, participants, dateISO);
      for (var fi = 0; fi < found.length; fi++) {
        var na = found[fi];
        var merged = false;
        for (var ai = 0; ai < actions.length; ai++) {
          if (isSameAction(actions[ai], na)) {
            if (actions[ai].owner === '미정' && na.owner !== '미정') {
              actions[ai].owner = na.owner;
              if (!actions[ai].agendaIdx && na.agendaIdx != null) actions[ai].agendaIdx = na.agendaIdx;
            }
            if (!actions[ai].deadlineISO && na.deadlineISO) { actions[ai].deadlineISO = na.deadlineISO; actions[ai].deadlineRaw = na.deadlineRaw; }
            merged = true; break;
          }
        }
        if (!merged) actions.push(na);
      }
    }
    actions.forEach(function (a, i) { a.id = 'a' + i; });

    var result = {
      id: '',
      createdAt: '',
      title: title,
      dateISO: dateISO,
      source: opts.source || 'text',
      participants: participants,
      stats: { sentences: sentences.length, agendas: sections.length, decisions: decisions.length, actions: actions.length },
      summary: [],
      decisions: decisions,
      actions: actions,
      agendas: []
    };
    result.agendas = sections.map(function (sec, idx) {
      return {
        title: sec.title,
        lines: pickSectionLines(sec),
        decisionIdxs: decisions.map(function (d, di) { return d.agendaIdx === idx ? di : -1; }).filter(function (x) { return x >= 0; }),
        actionIdxs: actions.map(function (a, ai) { return a.agendaIdx === idx ? ai : -1; }).filter(function (x) { return x >= 0; })
      };
    });
    result.summary = buildSummary(result);
    return result;
  }

  /* ───────────────────────── 3. 내보내기 텍스트 ───────────────────────── */
  function groupActions(r) {
    var map = new Map();
    r.actions.forEach(function (a, i) {
      var key = a.owner || '미정';
      if (!map.has(key)) map.set(key, { owner: key, items: [] });
      map.get(key).items.push({ idx: i, a: a });
    });
    var groups = Array.from(map.values());
    groups.sort(function (a, b) { return (a.owner === '미정' ? 1 : 0) - (b.owner === '미정' ? 1 : 0); });
    return groups;
  }
  function isDone(idx) { return !!(state.checks && state.checks[idx]); }

  function buildMarkdown(r) {
    var L = [];
    L.push('# ' + r.title);
    L.push('');
    var meta = [longKoDate(r.dateISO)];
    if (r.participants.length) meta.push('참석 ' + r.participants.join(', '));
    meta.push('안건 ' + r.stats.agendas + '개');
    meta.push('결정 ' + r.stats.decisions + '건');
    meta.push('할 일 ' + r.stats.actions + '건');
    L.push('> ' + meta.join(' · '));
    L.push('');
    L.push('## 핵심 요약');
    r.summary.forEach(function (s, i) { L.push((i + 1) + '. ' + s); });
    L.push('');
    L.push('## 결정사항');
    if (r.decisions.length) r.decisions.forEach(function (d) { L.push('- ' + d.text + (d.speaker ? ' — ' + d.speaker : '')); });
    else L.push('- 기록된 결정사항이 없습니다.');
    L.push('');
    L.push('## 담당자별 액션아이템');
    if (r.actions.length) {
      groupActions(r).forEach(function (g) {
        L.push('### ' + g.owner);
        g.items.forEach(function (it) {
          L.push('- [' + (isDone(it.idx) ? 'x' : ' ') + '] ' + it.a.task + (it.a.deadlineISO ? ' — 마감 ' + koDate(it.a.deadlineISO) : ''));
        });
        L.push('');
      });
    } else { L.push('- 기록된 액션아이템이 없습니다.'); L.push(''); }
    L.push('## 안건별 정리');
    r.agendas.forEach(function (ag, i) {
      L.push('### ' + pad2(i + 1) + '. ' + ag.title);
      ag.lines.forEach(function (l) { L.push('- ' + (l.speaker ? l.speaker + ': ' : '') + l.text); });
      ag.decisionIdxs.forEach(function (di) { L.push('- 결정: ' + r.decisions[di].text); });
      ag.actionIdxs.forEach(function (ai) { var a = r.actions[ai]; L.push('- 할 일: ' + a.owner + ' — ' + a.task + (a.deadlineISO ? ' (~' + koDate(a.deadlineISO) + ')' : '')); });
      L.push('');
    });
    L.push('---');
    L.push('회의뚝딱 — 무료 회의록 정리 (입력 내용은 기기에서만 처리)');
    return L.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  function buildText(r) {
    var L = [];
    L.push('[회의록] ' + r.title);
    L.push(longKoDate(r.dateISO) + (r.participants.length ? ' · 참석: ' + r.participants.join(', ') : ''));
    L.push('');
    L.push('■ 핵심 요약');
    r.summary.forEach(function (s, i) { L.push((i + 1) + '. ' + s); });
    L.push('');
    L.push('■ 결정사항');
    if (r.decisions.length) r.decisions.forEach(function (d) { L.push('· ' + d.text); });
    else L.push('· 없음');
    L.push('');
    L.push('■ 담당자별 할 일');
    if (r.actions.length) {
      groupActions(r).forEach(function (g) {
        L.push('[' + g.owner + ']');
        g.items.forEach(function (it) { L.push('  ' + (isDone(it.idx) ? '[x]' : '[ ]') + ' ' + it.a.task + (it.a.deadlineISO ? ' (마감 ' + koDate(it.a.deadlineISO) + ')' : '')); });
      });
    } else L.push('· 없음');
    L.push('');
    L.push('■ 안건별 정리');
    r.agendas.forEach(function (ag, i) {
      L.push((i + 1) + '. ' + ag.title);
      ag.lines.forEach(function (l) { L.push('   - ' + (l.speaker ? l.speaker + ': ' : '') + l.text); });
      ag.decisionIdxs.forEach(function (di) { L.push('   - 결정: ' + r.decisions[di].text); });
      ag.actionIdxs.forEach(function (ai) { var a = r.actions[ai]; L.push('   - 할 일: ' + a.owner + ' — ' + a.task + (a.deadlineISO ? ' (~' + koDate(a.deadlineISO) + ')' : '')); });
    });
    L.push('');
    L.push('— 회의뚝딱');
    return L.join('\n');
  }

  function csvEscape(v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function actionRows(r) {
    var rows = [['담당자', '할 일', '마감일', '상태', '안건']];
    r.actions.forEach(function (a, i) {
      rows.push([
        a.owner, a.task,
        a.deadlineISO || '',
        isDone(i) ? '완료' : '미완료',
        (a.agendaIdx != null && r.agendas[a.agendaIdx]) ? r.agendas[a.agendaIdx].title : ''
      ]);
    });
    if (rows.length === 1) rows.push(['-', '기록된 액션아이템이 없습니다.', '', '', '']);
    return rows;
  }
  function buildCsv(r) {
    return '\ufeff' + actionRows(r).map(function (row) { return row.map(csvEscape).join(','); }).join('\r\n') + '\r\n';
  }
  function buildTsv(r) {
    return actionRows(r).map(function (row) {
      return row.map(function (v) { return String(v == null ? '' : v).replace(/\t|\r?\n/g, ' '); }).join('\t');
    }).join('\n');
  }
  function buildDocsHtml(r) {
    var h = '<meta charset="utf-8"><h1>' + esc(r.title) + '</h1>';
    h += '<p>' + esc(longKoDate(r.dateISO)) + (r.participants.length ? ' · 참석: ' + esc(r.participants.join(', ')) : '') + '</p>';
    h += '<h2>핵심 요약</h2><ol>' + r.summary.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    h += '<h2>결정사항</h2>';
    h += r.decisions.length ? '<ul>' + r.decisions.map(function (d) { return '<li>' + esc(d.text) + '</li>'; }).join('') + '</ul>' : '<p>기록된 결정사항이 없습니다.</p>';
    h += '<h2>담당자별 액션아이템</h2>';
    if (r.actions.length) {
      groupActions(r).forEach(function (g) {
        h += '<h3>' + esc(g.owner) + '</h3><ul>';
        g.items.forEach(function (it) {
          h += '<li>' + (isDone(it.idx) ? '[완료]' : '[ ]') + ' ' + esc(it.a.task) + (it.a.deadlineISO ? ' — 마감 ' + esc(koDate(it.a.deadlineISO)) : '') + '</li>';
        });
        h += '</ul>';
      });
    } else h += '<p>기록된 액션아이템이 없습니다.</p>';
    h += '<h2>안건별 정리</h2>';
    r.agendas.forEach(function (ag, i) {
      h += '<h3>' + pad2(i + 1) + '. ' + esc(ag.title) + '</h3><ul>';
      ag.lines.forEach(function (l) { h += '<li>' + (l.speaker ? '<b>' + esc(l.speaker) + '</b>: ' : '') + esc(l.text) + '</li>'; });
      ag.decisionIdxs.forEach(function (di) { h += '<li><b>결정</b>: ' + esc(r.decisions[di].text) + '</li>'; });
      ag.actionIdxs.forEach(function (ai) { var a = r.actions[ai]; h += '<li><b>할 일</b>: ' + esc(a.owner) + ' — ' + esc(a.task) + (a.deadlineISO ? ' (~' + esc(koDate(a.deadlineISO)) + ')' : '') + '</li>'; });
      h += '</ul>';
    });
    h += '<p><i>회의뚝딱 — 무료 회의록 정리</i></p>';
    return h;
  }
  function downloadBaseName(r) {
    var slug = String(r.title || '회의록').replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_').slice(0, 40) || '회의록';
    return '회의뚝딱_' + slug + '_' + (r.dateISO || todayISO());
  }

  /* ───────────────────────── 4. 요약 카드 PNG (1080×1350) ───────────────────────── */
  var CARD_W = 1080, CARD_H = 1350;
  var CC = { paper: '#F4EFE5', ink: '#1B1612', accent: '#7A2A24', muted: '#6B6152', hair: '#CFC4B0', hair2: '#E3DACB', sand: '#D7BC9C', ivory: '#F7F2E8' };

  function ensureCardFonts() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var wants = [
      '900 58px "MT Display"', '700 27px "MT Serif"', '900 28px "MT Serif"', '700 23px "MT Serif"',
      '800 23px "MT Didone"', '800 28px "MT Didone"',
      '600 22px "MT Cond"', '600 18px "MT Cond"',
      '600 24px "MT Sans"', '500 24px "MT Sans"', '700 24px "MT Sans"', '400 20px "MT Sans"'
    ];
    try {
      return Promise.all(wants.map(function (f) { return document.fonts.load(f, '회의뚝딱 Aa 123'); }))
        .then(function () { return document.fonts.ready; }).catch(function () { });
    } catch (e) { return Promise.resolve(); }
  }
  function drawTracked(ctx, text, x, y, tracking) {
    if (typeof ctx.letterSpacing === 'string') {
      var prev = ctx.letterSpacing;
      ctx.letterSpacing = (tracking || 0) + 'px';
      ctx.fillText(text, x, y);
      ctx.letterSpacing = prev;
    } else ctx.fillText(text, x, y);
  }
  function wrapCanvasLines(ctx, text, maxWidth, maxLines) {
    var words = String(text == null ? '' : text).split(/\s+/).filter(Boolean);
    var lines = [], cur = '';
    var push = function () { if (cur) { lines.push(cur); cur = ''; } };
    for (var wi = 0; wi < words.length; wi++) {
      var w = words[wi];
      var test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width <= maxWidth) { cur = test; continue; }
      push();
      if (ctx.measureText(w).width <= maxWidth) { cur = w; continue; }
      var chunk = '';
      for (var ci = 0; ci < w.length; ci++) {
        var ch = w.charAt(ci);
        if (ctx.measureText(chunk + ch).width <= maxWidth) chunk += ch;
        else { if (chunk) lines.push(chunk); chunk = ch; }
      }
      cur = chunk;
    }
    push();
    if (lines.length > maxLines) {
      var kept = lines.slice(0, maxLines);
      var last = kept[maxLines - 1];
      while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1);
      kept[maxLines - 1] = last.replace(/[\s,]+$/, '') + '…';
      return kept;
    }
    return lines;
  }

  function drawCard(ctx, r) {
    var W = CARD_W, H = CARD_H, C = CC;
    var x0 = 84, xR = 996, contentW = xR - x0;
    ctx.save();
    ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
    // subtle paper grain
    ctx.fillStyle = 'rgba(27,22,18,.04)';
    for (var gy = 8; gy < H; gy += 16) {
      var off = ((gy / 16) % 2) ? 8 : 0;
      for (var gx = 8 + off; gx < W; gx += 16) ctx.fillRect(gx, gy, 1.3, 1.3);
    }
    // frame
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2.5; ctx.strokeRect(40, 40, W - 80, H - 80);
    ctx.strokeStyle = C.hair; ctx.lineWidth = 1; ctx.strokeRect(50, 50, W - 100, H - 100);
    // top double rule
    ctx.fillStyle = C.ink; ctx.fillRect(x0, 72, contentW, 3); ctx.fillRect(x0, 80, contentW, 1);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = C.ink; ctx.font = '600 22px "MT Cond"';
    drawTracked(ctx, 'MEETING NOTE · 회의뚝딱', x0, 118, 3.5);
    ctx.fillStyle = C.accent; ctx.font = '800 26px "MT Didone"'; ctx.textAlign = 'right';
    drawTracked(ctx, 'N° 01', xR, 118, 1);
    ctx.textAlign = 'left';
    ctx.fillStyle = C.hair; ctx.fillRect(x0, 134, contentW, 1);
    // date eyebrow
    ctx.fillStyle = C.accent; ctx.font = '600 22px "MT Cond"';
    drawTracked(ctx, 'MINUTES · ' + dotDate(r.dateISO), x0, 176, 3);
    // title (max 2 lines, auto shrink)
    var titleSize = 58, titleLines = [];
    var sizes = [58, 50, 44];
    for (var si = 0; si < sizes.length; si++) {
      ctx.font = '900 ' + sizes[si] + 'px "MT Display"';
      var tl = wrapCanvasLines(ctx, r.title, contentW, 2);
      var longest = 0;
      tl.forEach(function (l) { longest = Math.max(longest, ctx.measureText(l).width); });
      titleSize = sizes[si]; titleLines = tl;
      if (tl.length < 2 || longest <= contentW) { if (tl.length <= 2) break; }
    }
    ctx.font = '900 ' + titleSize + 'px "MT Display"';
    titleLines = wrapCanvasLines(ctx, r.title, contentW, 2);
    var titleLH = Math.round(titleSize * 1.18);
    var y = 176 + 26 + Math.round(titleSize * 0.9);
    ctx.fillStyle = C.ink;
    for (var li = 0; li < titleLines.length; li++) ctx.fillText(titleLines[li], x0, y + li * titleLH);
    var bottom = y + (titleLines.length - 1) * titleLH + 16;
    // meta
    ctx.fillStyle = C.muted; ctx.font = '500 23px "MT Sans"';
    ctx.fillText('참석 ' + (r.participants.length || '–') + '명  ·  안건 ' + r.stats.agendas + '개  ·  결정 ' + r.stats.decisions + '건  ·  할 일 ' + r.stats.actions + '건', x0, bottom + 32);
    ctx.fillStyle = C.hair; ctx.fillRect(x0, bottom + 50, contentW, 1);
    y = bottom + 50 + 34;

    var LIMIT = 1150;
    var textX = x0 + 50, textW = xR - textX;
    var sectionHead = function (yy, no, kr, en) {
      ctx.textAlign = 'left';
      ctx.fillStyle = C.accent; ctx.font = '800 22px "MT Didone"'; ctx.fillText(no, x0, yy);
      ctx.fillStyle = C.ink; ctx.font = '900 27px "MT Display"'; ctx.fillText(kr, x0 + 44, yy + 1);
      ctx.textAlign = 'right'; ctx.fillStyle = C.muted; ctx.font = '600 17px "MT Cond"';
      drawTracked(ctx, en, xR, yy - 1, 2.5);
      ctx.textAlign = 'left';
    };

    // 01 핵심 요약
    sectionHead(y, '01', '핵심 요약', 'THE SUMMARY');
    y += 30;
    var sumLH = 38;
    for (var i1 = 0; i1 < r.summary.length; i1++) {
      ctx.font = '700 27px "MT Serif"';
      var sl = wrapCanvasLines(ctx, r.summary[i1], textW, 2);
      ctx.fillStyle = C.accent; ctx.font = '800 20px "MT Didone"';
      ctx.fillText(pad2(i1 + 1), x0, y + 24);
      ctx.fillStyle = C.ink; ctx.font = '700 27px "MT Serif"';
      for (var sli = 0; sli < sl.length; sli++) ctx.fillText(sl[sli], textX, y + 24 + sli * sumLH);
      y += 24 + sl.length * sumLH + 8;
    }
    y += 10;
    // 02 결정사항
    if (y + 100 <= LIMIT) {
      sectionHead(y, '02', '결정사항', 'DECISIONS');
      y += 30;
      var decs = r.decisions.slice(0, 2);
      if (!decs.length) {
        ctx.fillStyle = C.muted; ctx.font = '500 23px "MT Sans"';
        ctx.fillText('기록된 결정사항이 없습니다.', textX, y + 20);
        y += 32;
      }
      for (var di = 0; di < decs.length; di++) {
        ctx.font = '600 24px "MT Sans"';
        var dl2 = wrapCanvasLines(ctx, decs[di].text, textW - 4, 2);
        if (y + 18 + dl2.length * 34 > LIMIT - 90) break;
        ctx.fillStyle = C.accent; ctx.fillRect(x0 + 2, y + 9, 10, 10);
        ctx.fillStyle = C.ink; ctx.font = '600 24px "MT Sans"';
        for (var dli = 0; dli < dl2.length; dli++) ctx.fillText(dl2[dli], textX, y + 20 + dli * 34);
        y += 20 + dl2.length * 34 + 6;
      }
      y += 8;
    }
    // 03 담당자별 할 일
    if (y + 46 <= LIMIT && r.actions.length) {
      sectionHead(y, '03', '담당자별 할 일', 'ACTIONS');
      y += 28;
      var acts = r.actions.slice(0, 3);
      for (var ai2 = 0; ai2 < acts.length; ai2++) {
        if (y + 30 > LIMIT) break;
        var a2 = acts[ai2];
        var dlTxt = a2.deadlineISO ? ('~' + shortDate(a2.deadlineISO)) : '';
        ctx.font = '600 17px "MT Cond"'; ctx.textAlign = 'right';
        var dlW = 0;
        if (dlTxt) { dlW = ctx.measureText(dlTxt).width + 12; ctx.fillStyle = C.accent; ctx.fillText(dlTxt, xR, y + 19); }
        ctx.textAlign = 'left';
        ctx.font = '700 23px "MT Sans"';
        var ownerTxt = wrapCanvasLines(ctx, a2.owner, 150, 1)[0] || '미정';
        var ownerW = ctx.measureText(ownerTxt).width;
        ctx.fillStyle = C.accent; ctx.fillText(ownerTxt, x0, y + 19);
        ctx.font = '500 23px "MT Sans"'; ctx.fillStyle = C.ink;
        var maxTaskW = textW - ownerW - dlW - 16;
        if (maxTaskW < 80) maxTaskW = 80;
        var tLines = wrapCanvasLines(ctx, a2.task, maxTaskW, 1);
        ctx.fillText(tLines[0] || '', x0 + ownerW + 12, y + 19);
        y += 30;
      }
    }
    // 에스프레소 푸터 패널
    var py = 1166, ph = 126;
    ctx.fillStyle = C.ink; ctx.fillRect(50, py, W - 100, ph);
    ctx.textAlign = 'left';
    ctx.fillStyle = C.ivory; ctx.font = '900 36px "MT Display"'; ctx.fillText('회의뚝딱', x0, py + 56);
    ctx.fillStyle = C.sand; ctx.font = '400 19px "MT Sans"'; ctx.fillText('회의가 끝나면, 1분 만에.', x0, py + 92);
    ctx.textAlign = 'right';
    ctx.fillStyle = C.ivory; ctx.font = '700 22px "MT Serif"';
    ctx.fillText('결정 ' + r.stats.decisions + '건 · 할 일 ' + r.stats.actions + '건', xR, py + 56);
    ctx.fillStyle = C.sand; ctx.font = '400 18px "MT Sans"';
    ctx.fillText('무료 · 광고 없음 · 기기 안에서만 처리', xR, py + 92);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  function buildCardCanvas(r) {
    return ensureCardFonts().then(function () {
      var c = document.createElement('canvas');
      c.width = CARD_W; c.height = CARD_H;
      var ctx = c.getContext('2d');
      drawCard(ctx, r);
      return c;
    });
  }
  function buildCardBlob(r) {
    return new Promise(function (resolve, reject) {
      buildCardCanvas(r).then(function (c) {
        if (c.toBlob) {
          c.toBlob(function (b) { if (b) resolve(b); else reject(new Error('toBlob failed')); }, 'image/png');
        } else {
          try {
            var url = c.toDataURL('image/png');
            var bin = atob(url.split(',')[1]);
            var arr = new Uint8Array(bin.length);
            for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            resolve(new Blob([arr], { type: 'image/png' }));
          } catch (e) { reject(e); }
        }
      }).catch(reject);
    });
  }

  /* ───────────────────────── 5. 저장소 (localStorage) ───────────────────────── */
  var PREFIX = 'mt_';
  function sGet(k) { try { return localStorage.getItem(PREFIX + k); } catch (e) { return null; } }
  function sSet(k, v) { try { localStorage.setItem(PREFIX + k, v); } catch (e) { } }
  function sDel(k) { try { localStorage.removeItem(PREFIX + k); } catch (e) { } }

  var state = {
    view: 'input',
    result: null,
    checks: {},
    lastSource: 'text'
  };

  function loadChecks(r) {
    state.checks = {};
    if (!r) return;
    r.actions.forEach(function (a, i) { state.checks[i] = sGet('check_' + r.id + '_' + i) === '1'; });
  }
  function saveDraftNow() {
    var d = readDraft();
    sSet('draft', JSON.stringify(d));
  }
  var draftTimer = null;
  function scheduleDraftSave() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(function () { saveDraftNow(); }, 350);
  }
  function readDraft() {
    return {
      title: ($('#meetingTitle') && $('#meetingTitle').value || '').trim(),
      dateISO: ($('#meetingDate') && $('#meetingDate').value) || '',
      text: ($('#meetingText') && $('#meetingText').value) || ''
    };
  }
  function updateCharCount() {
    var el = $('#meetingText'), cc = $('#charCount');
    if (!el || !cc) return;
    var n = el.value.trim().length;
    cc.textContent = n.toLocaleString('ko-KR') + '자';
    cc.classList.toggle('is-over', n > 30000);
  }

  function historyList() {
    try { var arr = JSON.parse(sGet('history') || '[]'); return Array.isArray(arr) ? arr : []; } catch (e) { return []; }
  }
  function addHistory(r) {
    var hist = historyList().filter(function (h) { return h.id !== r.id; });
    hist.unshift({ id: r.id, title: r.title, dateISO: r.dateISO, createdAt: r.createdAt, stats: r.stats });
    hist = hist.slice(0, 12);
    sSet('history', JSON.stringify(hist));
    try {
      var keep = {};
      hist.forEach(function (h) { keep[PREFIX + 'meeting_' + h.id] = 1; });
      var remove = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(PREFIX + 'meeting_') === 0 && !keep[k]) remove.push(k);
      }
      remove.forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) { }
    renderHistory();
  }

  /* ───────────────────────── 6. UI 렌더링 ───────────────────────── */
  function renderSamples() {
    var grid = $('#sampleGrid'); if (!grid) return;
    grid.innerHTML = SAMPLES.map(function (s, i) {
      return '<button type="button" class="sample-card" data-sample="' + i + '">' +
        '<span class="sample-no" aria-hidden="true">N°' + pad2(i + 1) + '</span>' +
        '<span class="sample-name">' + esc(s.short) + '</span>' +
        '<span class="sample-desc">' + esc(s.desc) + '</span>' +
        '<span class="sample-meta">' + esc(s.meta) + '</span>' +
        '</button>';
    }).join('');
  }

  function renderHistory() {
    var sec = $('#recentSec'), list = $('#recentList');
    if (!sec || !list) return;
    var hist = historyList();
    if (!hist.length) { sec.hidden = true; list.innerHTML = ''; return; }
    sec.hidden = false;
    list.innerHTML = hist.map(function (h, i) {
      return '<li><button type="button" class="recent-btn" data-history="' + esc(h.id) + '">' +
        '<span class="recent-idx" aria-hidden="true">' + pad2(i + 1) + '</span>' +
        '<span class="recent-main"><span class="recent-title">' + esc(h.title) + '</span>' +
        '<span class="recent-meta">' + esc(koDate(h.dateISO)) + ' · 결정 ' + h.stats.decisions + '건 · 할 일 ' + h.stats.actions + '건</span></span>' +
        '<svg class="recent-arrow" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9.5 5.5L16 12l-6.5 6.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        '</button></li>';
    }).join('');
  }

  function deadlineChip(iso) {
    var diff = dayDiff(iso); if (diff == null) return '';
    var cls = 'dl-chip';
    if (diff < 0) cls += ' is-over';
    else if (diff <= 2) cls += ' is-soon';
    return '<span class="' + cls + '">' + esc(koDate(iso)) + ' · ' + esc(ddayLabel(iso)) + '</span>';
  }

  function renderResult(r, fresh) {
    var root = $('#resultRoot'); if (!root) return;
    if (!r) { root.innerHTML = ''; return; }
    var groups = groupActions(r);
    var checks = state.checks || {};
    var doneCount = 0;
    r.actions.forEach(function (a, i) { if (checks[i]) doneCount++; });
    var people = r.participants.length ? r.participants.join(', ') : '참석자 표기 없음';
    var html = '';

    html += '<header class="minutes-cover">' +
      '<span class="eyebrow">MINUTES · ' + esc(dotDate(r.dateISO)) + '</span>' +
      '<h2 class="minutes-title" id="resultH">' + esc(r.title) + '</h2>' +
      '<div class="cover-meta">' +
      '<span>참석 <b>' + (r.participants.length || '–') + '</b>명</span>' +
      '<span>안건 <b>' + r.stats.agendas + '</b>개</span>' +
      '<span>결정 <b>' + r.stats.decisions + '</b>건</span>' +
      '<span>할 일 <b>' + r.stats.actions + '</b>건</span>' +
      '</div>' +
      '<p class="cover-people">' + esc(people) + '</p>' +
      '</header>';

    // ① 핵심 요약
    html += '<section class="min-section" aria-labelledby="h-sum">' +
      '<div class="rail"><span class="rail-no" aria-hidden="true">N°01</span><span class="rail-label">THE SUMMARY</span></div>' +
      '<div class="min-body"><h3 class="sec-h" id="h-sum">핵심 요약 <em>3줄</em></h3>' +
      '<ol class="summary-list">' +
      r.summary.map(function (s, i) {
        return '<li><span class="sum-no" aria-hidden="true">' + pad2(i + 1) + '</span><p>' + esc(s) + '</p></li>';
      }).join('') +
      '</ol></div></section>';

    // ② 결정사항
    var decHtml;
    if (r.decisions.length) {
      decHtml = '<ul class="decision-list">' + r.decisions.map(function (d) {
        var ag = (d.agendaIdx != null && r.agendas[d.agendaIdx]) ? r.agendas[d.agendaIdx].title : '';
        return '<li><span class="tick" aria-hidden="true"></span><div>' +
          '<p class="decision-text">' + esc(d.text) + '</p>' +
          '<div class="decision-src">' + (d.speaker ? '<span class="spk">' + esc(d.speaker) + '</span>' : '') + (ag ? '<span>' + esc(ag) + '</span>' : '') + '</div>' +
          '</div></li>';
      }).join('') + '</ul>';
    } else {
      decHtml = '<div class="empty-state"><b>결정 표현</b>이 담긴 문장을 찾지 못했어요. “확정”, “승인”, “하기로”처럼 결정을 알리는 표현이 있으면 여기에 모아 드립니다.</div>';
    }
    html += '<section class="min-section" aria-labelledby="h-dec">' +
      '<div class="rail"><span class="rail-no" aria-hidden="true">N°02</span><span class="rail-label">THE DECISIONS</span></div>' +
      '<div class="min-body"><h3 class="sec-h" id="h-dec">결정사항 <span class="count">' + r.decisions.length + '건</span></h3>' + decHtml + '</div></section>';

    // ③ 담당자별 액션아이템
    var actHtml;
    if (r.actions.length) {
      actHtml = '<div class="owner-groups">';
      groups.forEach(function (g) {
        actHtml += '<div class="owner-group"><div class="owner-head"><span class="owner-name">' + esc(g.owner) + '</span><span class="owner-count">' + g.items.length + '건</span></div><ul class="action-list">';
        g.items.forEach(function (it) {
          var done = !!checks[it.idx];
          var a = it.a;
          var agTitle = (a.agendaIdx != null && r.agendas[a.agendaIdx]) ? r.agendas[a.agendaIdx].title : '';
          actHtml += '<li class="action-item' + (done ? ' is-done' : '') + '" data-idx="' + it.idx + '">' +
            '<button type="button" class="check-btn" role="checkbox" aria-checked="' + (done ? 'true' : 'false') + '" aria-label="' + esc(a.owner + ' · ' + a.task) + ' 완료 표시" data-check="' + it.idx + '">' +
            '<span class="check-box"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M5 12.5l4.3 4.3L19 7" fill="none" stroke="#F4EFE5" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
            '</button>' +
            '<div class="action-main"><p class="action-task">' + esc(a.task) + '</p>' +
            '<div class="action-meta">' + (a.deadlineISO ? deadlineChip(a.deadlineISO) : '') + (agTitle ? '<span class="agenda-tag">' + esc(agTitle) + '</span>' : '') + '</div>' +
            '</div></li>';
        });
        actHtml += '</ul></div>';
      });
      actHtml += '</div>';
    } else {
      actHtml = '<div class="empty-state"><b>액션아이템</b>을 찾지 못했어요. “~까지”, “담당”, “하겠습니다”, “해 주세요” 같은 표현이 있으면 담당자별로 모아 드립니다.</div>';
    }
    html += '<section class="min-section" aria-labelledby="h-act">' +
      '<div class="rail"><span class="rail-no" aria-hidden="true">N°03</span><span class="rail-label">THE ACTIONS</span></div>' +
      '<div class="min-body"><h3 class="sec-h" id="h-act">담당자별 액션아이템 <span class="count" id="actionProgress">' + doneCount + '/' + r.actions.length + ' 완료</span></h3>' + actHtml + '</div></section>';

    // ④ 안건별 정리
    var agHtml = '<div class="agenda-list">';
    r.agendas.forEach(function (ag, i) {
      agHtml += '<article class="agenda-card"><header class="agenda-head"><span class="agenda-no" aria-hidden="true">' + pad2(i + 1) + '</span><h4>' + esc(ag.title) + '</h4></header><ul class="agenda-lines">';
      if (ag.lines.length) {
        ag.lines.forEach(function (l) {
          agHtml += '<li>' + (l.speaker ? '<span class="spk">' + esc(l.speaker) + '</span>' : '') + esc(l.text) + '</li>';
        });
      } else {
        agHtml += '<li class="empty-line">이 안건에서 뽑아낸 발언이 없습니다.</li>';
      }
      agHtml += '</ul>';
      if (ag.decisionIdxs.length || ag.actionIdxs.length) {
        agHtml += '<div class="agenda-extra">';
        ag.decisionIdxs.forEach(function (di) {
          agHtml += '<p><span class="x-label">결정</span>' + esc(r.decisions[di].text) + '</p>';
        });
        ag.actionIdxs.forEach(function (ai) {
          var a = r.actions[ai];
          agHtml += '<p class="x-act"><span class="x-label">할 일</span><span class="x-owner">' + esc(a.owner) + '</span><span>' + esc(a.task) + '</span>' +
            (a.deadlineISO ? '<span class="x-dl">~' + esc(shortDate(a.deadlineISO)) + '</span>' : '') + '</p>';
        });
        agHtml += '</div>';
      }
      agHtml += '</article>';
    });
    agHtml += '</div>';
    html += '<section class="min-section" aria-labelledby="h-ag">' +
      '<div class="rail"><span class="rail-no" aria-hidden="true">N°04</span><span class="rail-label">THE AGENDA</span></div>' +
      '<div class="min-body"><h3 class="sec-h" id="h-ag">안건별 정리 <span class="count">' + r.agendas.length + '안건</span></h3>' + agHtml + '</div></section>';

    // 하단 버튼
    html += '<div class="result-actions">' +
      '<button type="button" class="btn-primary" id="btnSharePrimary"><span class="btn-primary-label">공유 · 내보내기</span><span class="btn-primary-sub">PNG · MD · CSV · Docs · 메일</span></button>' +
      '<button type="button" class="btn-outline" id="btnEditResult">입력 수정</button>' +
      '</div>';

    root.innerHTML = html;
  }

  function toggleCheck(idx) {
    var r = state.result; if (!r) return;
    if (!r.actions[idx]) return;
    state.checks = state.checks || {};
    state.checks[idx] = !state.checks[idx];
    sSet('check_' + r.id + '_' + idx, state.checks[idx] ? '1' : '0');
    var li = $('.action-item[data-idx="' + idx + '"]');
    var btn = li ? $('.check-btn', li) : null;
    if (li) li.classList.toggle('is-done', !!state.checks[idx]);
    if (btn) btn.setAttribute('aria-checked', state.checks[idx] ? 'true' : 'false');
    var done = 0; r.actions.forEach(function (a, i) { if (state.checks[i]) done++; });
    var prog = $('#actionProgress'); if (prog) prog.textContent = done + '/' + r.actions.length + ' 완료';
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast'); if (!el) return;
    el.textContent = msg; el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 2800);
  }

  var stampTimer = null;
  function showStamp() {
    var el = $('#stampOverlay'); if (!el) return;
    el.classList.remove('is-fresh');
    void el.offsetWidth;
    el.classList.add('is-fresh');
    clearTimeout(stampTimer);
    stampTimer = setTimeout(function () { el.classList.remove('is-fresh'); }, 1700);
  }

  function showView(name, opts) {
    opts = opts || {};
    if (name === 'result' && !state.result) { toast('먼저 회의록을 정리해 주세요'); return; }
    var iv = $('#view-input'), rv = $('#view-result');
    iv.hidden = name !== 'input';
    rv.hidden = name !== 'result';
    state.view = name;
    document.body.setAttribute('data-view', name);
    $$('#handbar .hand-btn').forEach(function (b) {
      var on = b.getAttribute('data-nav') === name;
      b.classList.toggle('is-on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (!opts.keepScroll) {
      try { window.scrollTo({ top: 0, behavior: opts.smooth ? 'smooth' : 'auto' }); } catch (e) { window.scrollTo(0, 0); }
    }
  }

  /* ───────────────────────── 7. 동작 ───────────────────────── */
  function loadSample(i) {
    var s = SAMPLES[i]; if (!s) return;
    $('#meetingTitle').value = s.title;
    $('#meetingDate').value = s.date;
    $('#meetingText').value = s.text;
    state.lastSource = 'sample';
    $('#fileStatus').hidden = true;
    updateCharCount(); saveDraftNow();
    toast('샘플 ' + (i + 1) + ' 「' + s.short + '」을 불러왔어요. ‘뚝딱 정리하기’를 눌러 보세요');
    var cta = $('#btnAnalyze');
    if (cta) { cta.classList.remove('pulse'); void cta.offsetWidth; cta.classList.add('pulse'); }
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { }
  }

  function analyzeNow() {
    var d = readDraft();
    if (d.text.replace(/\s/g, '').length < 15) {
      toast('회의 내용을 조금 더 붙여넣어 주세요 (20자 이상)');
      var ta = $('#meetingText'); if (ta) ta.focus();
      return;
    }
    var btn = $('#btnAnalyze');
    if (btn) btn.disabled = true;
    try {
      var r = parseMeeting(d.text, { title: d.title, dateISO: d.dateISO || todayISO(), source: state.lastSource || 'text' });
      if (!r) { toast('정리할 문장을 찾지 못했어요. 내용을 확인해 주세요'); return; }
      r.id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      r.createdAt = new Date().toISOString();
      state.result = r;
      state.checks = {};
      sSet('draft', JSON.stringify(d));
      sSet('result', JSON.stringify(r));
      sSet('meeting_' + r.id, JSON.stringify(r));
      addHistory(r);
      renderResult(r, true);
      showView('result');
      showStamp();
      toast('뚝딱! 요약·결정·할 일·안건으로 정리했어요');
    } catch (err) {
      toast('정리 중 문제가 생겼어요. 내용을 조금 바꿔 다시 시도해 주세요');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function onFilePick(e) {
    var input = e.target;
    var file = input.files && input.files[0];
    if (!file) return;
    var name = file.name || 'file';
    var ext = (name.split('.').pop() || '').toLowerCase();
    if (['txt', 'md', 'srt', 'vtt'].indexOf(ext) === -1) {
      toast('지원 형식은 .txt · .md · .srt · .vtt 예요');
      input.value = '';
      return;
    }
    file.arrayBuffer().then(function (buf) {
      var text;
      try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); }
      catch (err1) {
        try { text = new TextDecoder('euc-kr').decode(buf); }
        catch (err2) { text = new TextDecoder('utf-8').decode(buf); }
      }
      text = text.replace(/^\ufeff/, '').trim();
      if (!text) { toast('파일이 비어 있어요'); return; }
      $('#meetingText').value = text;
      if (!$('#meetingTitle').value.trim()) {
        $('#meetingTitle').value = name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().slice(0, 70);
      }
      if (!$('#meetingDate').value) $('#meetingDate').value = todayISO();
      state.lastSource = 'file';
      updateCharCount(); saveDraftNow();
      var st = $('#fileStatus');
      st.hidden = false;
      st.textContent = '파일을 불러왔어요 — ' + name + ' (' + text.length.toLocaleString('ko-KR') + '자)';
      toast('파일을 불러왔어요');
    }).catch(function () {
      toast('파일을 읽지 못했어요');
    }).then(function () { input.value = ''; });
  }

  function openHistory(id) {
    var r = null;
    try { r = JSON.parse(sGet('meeting_' + id) || 'null'); } catch (e) { r = null; }
    if (!r && state.result && state.result.id === id) r = state.result;
    if (!r) { toast('회의록을 불러오지 못했어요'); return; }
    state.result = r;
    loadChecks(r);
    renderResult(r, false);
    showView('result');
  }

  /* ───── 공유 · 내보내기 ───── */
  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
      } catch (e) { /* 아래 legacy 경로로 */ }
    }
    try { return Promise.resolve(legacyCopy(text)); } catch (e) { return Promise.resolve(false); }
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, ta.value.length);
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }
  function copyRich(html, text) {
    if (navigator.clipboard && window.ClipboardItem) {
      try {
        var item = new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([text], { type: 'text/plain' })
        });
        return navigator.clipboard.write([item]).then(function () { return true; }).catch(function () { return copyText(text); });
      } catch (e) { }
    }
    return copyText(text);
  }
  /* 자동 복사가 막힌 화면(피클 미니앱 등)에서는 글을 길게 눌러 복사할 수 있는 창을 보여 줌 */
  function openCopyFallback(text) {
    var sheet = $('#copySheet'), area = $('#copyArea');
    if (!sheet || !area) { toast('복사에 실패했어요'); return; }
    area.value = text || '';
    sheet.hidden = false;
    document.body.classList.add('sheet-open');
    try { area.focus(); area.select(); area.setSelectionRange(0, area.value.length); } catch (e) { }
  }
  function closeCopyFallback() {
    var sheet = $('#copySheet');
    if (sheet) sheet.hidden = true;
    if ($('#shareSheet') && $('#shareSheet').hidden) document.body.classList.remove('sheet-open');
  }
  function copyWithFallback(text, okMsg) {
    return copyText(text).then(function (ok) {
      if (ok) { toast(okMsg); return true; }
      openCopyFallback(text);
      toast('자동 복사가 안 돼요 — 아래 글을 길게 눌러 복사하세요');
      return false;
    });
  }
  function nativeShare(r) {
    var text = buildMarkdown(r);
    if (!navigator.share) {
      return copyText(text).then(function (ok) {
        toast(ok ? '이 브라우저는 기기 공유를 지원하지 않아 대신 내용을 복사했어요' : '이 브라우저는 기기 공유를 지원하지 않아요');
      });
    }
    return buildCardBlob(r).then(function (blob) {
      try {
        if (blob && navigator.canShare) {
          var file = new File([blob], downloadBaseName(r) + '_요약카드.png', { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            return navigator.share({ title: r.title, text: truncate(text, 400), files: [file] }).catch(function (err) {
              if (err && err.name === 'AbortError') return;
              return navigator.share({ title: '회의록 — ' + r.title, text: text }).catch(function () { return copyText(text); });
            });
          }
        }
        return navigator.share({ title: '회의록 — ' + r.title, text: text }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          return copyText(text).then(function (ok) { toast(ok ? '공유 시트를 열지 못해 내용을 복사했어요' : '공유를 열지 못했어요'); });
        });
      } catch (e) {
        return copyText(text).then(function (ok) { toast(ok ? '공유 시트를 열지 못해 내용을 복사했어요' : '공유를 열지 못했어요'); });
      }
    }).catch(function () {
      toast('공유 카드를 준비하지 못했어요');
    });
  }

  function handleShare(kind) {
    var r = state.result;
    if (!r) { closeShare(); return Promise.resolve(); }
    var base = downloadBaseName(r);
    if (kind === 'md') {
      downloadBlob(new Blob([buildMarkdown(r)], { type: 'text/markdown;charset=utf-8' }), base + '.md');
      toast('마크다운 파일(.md)로 저장했어요'); return Promise.resolve();
    }
    if (kind === 'txt') {
      downloadBlob(new Blob([buildText(r)], { type: 'text/plain;charset=utf-8' }), base + '.txt');
      toast('텍스트 파일(.txt)로 저장했어요'); return Promise.resolve();
    }
    if (kind === 'csv') {
      downloadBlob(new Blob([buildCsv(r)], { type: 'text/csv;charset=utf-8' }), base + '_할일표.csv');
      toast('할 일 표(.csv)로 저장했어요'); return Promise.resolve();
    }
    if (kind === 'png') {
      return buildCardBlob(r).then(function (blob) {
        downloadBlob(blob, base + '_요약카드.png');
        toast('요약 카드 PNG(1080×1350)를 저장했어요');
      }).catch(function () { toast('카드를 만들지 못했어요'); });
    }
    if (kind === 'native') return nativeShare(r);
    if (kind === 'clip') {
      return copyWithFallback(buildMarkdown(r), '마크다운 원문을 복사했어요');
    }
    if (kind === 'mail') {
      return copyWithFallback(buildText(r), '메일 본문을 복사했어요 — 메일에 붙여넣으세요');
    }
    if (kind === 'tsv') {
      return copyWithFallback(buildTsv(r), '표를 복사했어요 — Google Sheets에서 붙여넣으세요');
    }
    if (kind === 'gdocs') {
      return copyRich(buildDocsHtml(r), buildText(r)).then(function (ok) {
        if (ok) { toast('복사했어요 — Google Docs에서 붙여넣으세요'); return true; }
        openCopyFallback(buildText(r));
        toast('자동 복사가 안 돼요 — 아래 글을 길게 눌러 복사하세요');
        return false;
      });
    }
    return Promise.resolve();
  }

  function openShare() {
    if (!state.result) { toast('먼저 회의록을 정리해 주세요'); return; }
    var r = state.result;
    var lead = $('#shareLead');
    if (lead) lead.textContent = '「' + r.title + '」 — 요약·결정·할 일 ' + r.stats.actions + '건을 이미지·문서·시트로 옮겨요.';
    var sheet = $('#shareSheet');
    sheet.hidden = false;
    document.body.classList.add('sheet-open');
    var panel = $('.sheet-panel', sheet);
    if (panel) { try { panel.focus(); } catch (e) { } }
  }
  function closeShare() {
    var sheet = $('#shareSheet');
    if (sheet) sheet.hidden = true;
    document.body.classList.remove('sheet-open');
  }

  function onResultClick(e) {
    var chk = e.target.closest('[data-check]');
    if (chk) { toggleCheck(+chk.getAttribute('data-check')); return; }
    if (e.target.closest('#btnSharePrimary')) { openShare(); return; }
    if (e.target.closest('#btnEditResult')) { showView('input', { smooth: true }); $('#meetingText').focus(); return; }
  }

  function wire() {
    $('#meetingTitle').addEventListener('input', scheduleDraftSave);
    $('#meetingDate').addEventListener('change', scheduleDraftSave);
    $('#meetingText').addEventListener('input', function () { updateCharCount(); scheduleDraftSave(); });
    $('#btnClear').addEventListener('click', function () {
      var had = $('#meetingText').value.trim().length > 0;
      if (had) { $('#meetingText').value = ''; $('#meetingTitle').value = ''; }
      $('#fileStatus').hidden = true;
      updateCharCount(); saveDraftNow();
      toast(had ? '입력을 비웠어요' : '비울 내용이 없어요');
      $('#meetingText').focus();
    });
    $('#fileInput').addEventListener('change', onFilePick);
    $('#btnAnalyze').addEventListener('click', analyzeNow);
    $('#sampleGrid').addEventListener('click', function (e) {
      var b = e.target.closest('[data-sample]');
      if (b) loadSample(+b.getAttribute('data-sample'));
    });
    $('#recentSec').addEventListener('click', function (e) {
      var b = e.target.closest('[data-history]');
      if (b) openHistory(b.getAttribute('data-history'));
    });
    $$('#handbar .hand-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        var nav = b.getAttribute('data-nav');
        if (nav === 'share') openShare();
        else showView(nav, { smooth: true });
      });
    });
    $('#btnBackInput').addEventListener('click', function () { showView('input', { smooth: true }); });
    $('#resultRoot').addEventListener('click', onResultClick);
    $('#shareSheet').addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) { closeShare(); return; }
      var sb = e.target.closest('[data-share]');
      if (sb) {
        handleShare(sb.getAttribute('data-share')).catch(function () { toast('처리에 실패했어요. 다시 시도해 주세요'); });
      }
    });
    $('#copySheet').addEventListener('click', function (e) {
      if (e.target.closest('[data-copy-close]')) { closeCopyFallback(); return; }
      if (e.target.closest('#btnCopySelectAll')) {
        var area = $('#copyArea');
        if (area) { try { area.focus(); area.select(); area.setSelectionRange(0, area.value.length); toast('전체 선택했어요 — 길게 눌러 복사하세요'); } catch (err) { } }
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' && e.key !== 'Esc') return;
      var cs = $('#copySheet');
      if (cs && !cs.hidden) { closeCopyFallback(); return; }
      if ($('#shareSheet') && !$('#shareSheet').hidden) closeShare();
    });
  }

  function boot() {
    renderSamples();
    wire();
    var dateInput = $('#meetingDate');
    var draft = null;
    try { draft = JSON.parse(sGet('draft') || 'null'); } catch (e) { draft = null; }
    if (draft && typeof draft === 'object') {
      $('#meetingTitle').value = draft.title || '';
      dateInput.value = draft.dateISO || todayISO();
      $('#meetingText').value = draft.text || '';
    } else {
      dateInput.value = todayISO();
    }
    updateCharCount();
    var res = null;
    try { res = JSON.parse(sGet('result') || 'null'); } catch (e) { res = null; }
    if (res && res.id && res.actions && res.summary) {
      state.result = res;
      loadChecks(res);
      renderResult(res, false);
    }
    renderHistory();
    showView('input', { keepScroll: true });
    document.body.setAttribute('data-view', 'input');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  // 테스트·디버깅용 (외부 노출 최소)
  window.__mt = { parseMeeting: parseMeeting, buildMarkdown: buildMarkdown, buildText: buildText, buildCsv: buildCsv, buildTsv: buildTsv, buildDocsHtml: buildDocsHtml, buildCardCanvas: buildCardCanvas, buildCardBlob: buildCardBlob, state: state };
})();
