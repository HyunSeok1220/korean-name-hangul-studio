/*!
 * biz-validator — 사업검증 · 인세수입 & 수익성 시뮬레이터
 * 100% 브라우저 로컬 · 광고/제휴/추적 0 · 외부 요청 0
 *
 * 이식한 MIT 오픈소스(재구현, 원 코드 복사 아님):
 *  - ferdinandobons/startup-skill (MIT © 2026 Ferdinando Bons) — 10지표·게이트·정직 프로토콜·민감도·재무 2단계
 *  - initPM/fintech-pricing-packaging-simulator (MIT © 2026 Adi Shukla) — 실시간 단위경제·티어 비교 구조
 *  - chriswokral/book-royalty-calculator (MIT © 2026 Chris Wokral) — 인세 구간·유보·선급 회수 개념
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'biz-validator:v1';
  var THEME_KEY = 'biz-validator-theme';
  var LIVE_URL = 'https://hyunseok1220.github.io/korean-name-hangul-studio/biz-validator/';
  var MONTHS = 12;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function clamp(v, min, max) { v = Number(v); if (!isFinite(v)) v = min; return Math.min(max, Math.max(min, v)); }
  function toNum(v, fallback) { var n = Number(v); return isFinite(n) ? n : (fallback || 0); }
  function num(v) { return Math.round(toNum(v, 0)).toLocaleString('ko-KR'); }
  function won(v) { return '₩' + Math.round(toNum(v, 0)).toLocaleString('ko-KR'); }
  function compactWon(v) {
    v = toNum(v, 0);
    var a = Math.abs(v);
    if (a >= 100000000) return '약 ' + (v / 100000000).toFixed(1) + '억 원';
    if (a >= 10000) return '약 ' + Math.round(v / 10000).toLocaleString('ko-KR') + '만 원';
    return won(v);
  }
  function axisWon(v) {
    v = toNum(v, 0);
    var a = Math.abs(v);
    if (a >= 100000000) return (v / 100000000).toFixed(1) + '억';
    if (a >= 10000) return Math.round(v / 10000).toLocaleString('ko-KR') + '만';
    if (a >= 1000) return Math.round(v / 1000).toLocaleString('ko-KR') + '천';
    return num(v);
  }
  function deepCopy(o) { return JSON.parse(JSON.stringify(o)); }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ------------------------------------------------------------------ *
   *  정의: 근원사고 5문 · 10지표 · 4게이트 · 처방
   * ------------------------------------------------------------------ */

  var METRICS = [
    { id: 'root', q: 1, name: '근원 문제' },
    { id: 'evidence', q: 1, name: '증거·수요 신호' },
    { id: 'practicality', q: 2, name: '10배 실용성' },
    { id: 'firstValue', q: 2, name: '30초 첫 가치' },
    { id: 'organic', q: 3, name: '0원 오가닉 유입성' },
    { id: 'shareability', q: 3, name: '공유·확산성' },
    { id: 'linkage', q: 4, name: '생태계 연계성' },
    { id: 'moat', q: 4, name: '확장성·해자' },
    { id: 'royalty', q: 5, name: '인세·반복수입성' },
    { id: 'unitEconomics', q: 5, name: '수익성·단위경제' }
  ];

  var QUESTIONS = [
    { q: 1, title: '문제의 뿌리', short: '문제의 뿌리', ids: ['root', 'evidence'] },
    { q: 2, title: '대체재 대비 10배 실용성', short: '10배 실용성', ids: ['practicality', 'firstValue'] },
    { q: 3, title: '0원 오가닉 유입 경로', short: '0원 유입', ids: ['organic', 'shareability'] },
    { q: 4, title: '네트워크·연계성 해자', short: '연계·해자', ids: ['linkage', 'moat'] },
    { q: 5, title: '인세·반복수입 구조', short: '인세 구조', ids: ['royalty', 'unitEconomics'] }
  ];

  var GATES = [
    { id: 'gateLegal', short: '법·규정' },
    { id: 'gateNoRevenue', short: '면책 전 무수익' },
    { id: 'gateZeroCost', short: '0원 인프라' },
    { id: 'gateEvidence', short: '증거 1건+' }
  ];

  var PRESCRIPTIONS = {
    root: {
      action: '5 Whys로 문제의 뿌리를 한 문장으로 쓰고, 실제 불편을 겪는 사람 5명의 말이나 커뮤니티 글 3건을 모아 인용하세요.',
      exp: '문제를 겪는 사람 3명에게 "가장 최근에 이 불편을 겪은 순간"을 물어 메모 3장 남기기'
    },
    evidence: {
      action: '대체재(엑셀·유료 앱·수작업)를 이미 쓰고 있는지 확인하고, 검색량·댓글·민원·인터뷰 중 1건 이상을 증거로 남기세요.',
      exp: '관련 검색어 5개와 커뮤니티 불편 글 10개를 캡처해 "실제로 사람들이 쓰는 말" 목록 만들기'
    },
    practicality: {
      action: '가장 번거로운 단계 1개를 골라 "30초·설치 0·로그인 0"으로 줄이세요. 대체재 대비 시간·비용 배수를 숫자로 적어보세요.',
      exp: '대체재로 같은 일을 해보고 걸린 시간·비용을 재서 "우리 방법은 몇 배 빠른가" 수치화하기'
    },
    firstValue: {
      action: '첫 화면에서 로그인·설치 없이 1번 탭으로 결과가 나오게 만드세요. 예시 데이터와 프리셋 버튼을 넣으세요.',
      exp: '처음 온 사람 5명에게 링크만 주고 "첫 결과까지 걸린 시간"을 측정하기 (목표 30초)'
    },
    organic: {
      action: '0원 채널 2개를 고르세요: ① 검색 키워드(제목·FAQ·JSON-LD), ② 숏폼·커뮤니티 1편, ③ 생태계 허브·미니앱 내부 링크.',
      exp: '0원 채널 1곳에 올려 7일간 방문·체류·반응 수치를 기록하기'
    },
    shareability: {
      action: '결과를 한 장 카드·링크로 바로 공유하도록 퀵쉐어(Web Share)와 복사 버튼을 넣고, 공유 문구에 결과 숫자를 담으세요.',
      exp: '결과 카드 공유 링크를 지인 3명에게 보내 "무엇이 인상적이었나" 한 줄 받기'
    },
    linkage: {
      action: 'hub/ 등재 + 양방향 역링크 + VoC 소리함을 연결하고, 기존 앱에서 새 앱으로 1탭 이동을 만드세요.',
      exp: '탭 3 로드맵에서 "생태계 연결" 3항목을 모두 체크하고 허브 → 새 앱 → 허브 왕복을 실제로 눌러보기'
    },
    moat: {
      action: '복제하기 어려운 자산(공공데이터·실측 데이터·오픈소스 이식 엔진·사용자 기록)을 하나 붙이고, 다음 2·3단계 확장 경로를 적으세요.',
      exp: '경쟁 앱 3개를 써보고 "우리만 가진 자산 1개"를 문장으로 적기'
    },
    royalty: {
      action: '반복 수입 축을 1개 정하세요: 음원 인세·전자책·템플릿·미니앱 IAA/IAP·허브 제휴. 면책 확정 후 전환할 수 있게 자산 목록과 채널을 미리 쌓아두세요.',
      exp: '탭 2에서 내 자산 수·단가·인세율을 넣어 1·6·12개월 수익을 계산하고, 면책 후 전환할 축 1개 정하기'
    },
    unitEconomics: {
      action: '건당 단가 × 인세율 × 전환율로 월 손익분기를 계산하세요. 0원 서버·무자본 운영인지 확인하고, 탭 2로 6·12개월 수치를 검증하세요.',
      exp: '탭 2 민감도(전환율 ±30%)를 보고 "최악의 경우에도 버틸 수 있는가"를 한 줄로 판단하기'
    }
  };

  var IDEA_PRESETS = {
    hub: {
      name: '유용한 도구 허브 · 무료 계산기 21선',
      type: '허브',
      scores: { root: 8, evidence: 8, practicality: 9, firstValue: 9, organic: 8, shareability: 8, linkage: 9, moat: 8, royalty: 6, unitEconomics: 6 },
      gates: { gateLegal: true, gateNoRevenue: true, gateZeroCost: true, gateEvidence: true }
    },
    agro: {
      name: '제철 농수산물 마진 계산기',
      type: '미니앱',
      scores: { root: 8, evidence: 7, practicality: 9, firstValue: 8, organic: 7, shareability: 8, linkage: 8, moat: 7, royalty: 8, unitEconomics: 8 },
      gates: { gateLegal: true, gateNoRevenue: true, gateZeroCost: true, gateEvidence: true }
    },
    royalty: {
      name: '인세수입 복리 루프 (음원·전자책·템플릿)',
      type: '음원',
      scores: { root: 7, evidence: 7, practicality: 7, firstValue: 6, organic: 8, shareability: 7, linkage: 7, moat: 8, royalty: 10, unitEconomics: 8 },
      gates: { gateLegal: true, gateNoRevenue: true, gateZeroCost: true, gateEvidence: false }
    },
    ugc: {
      name: 'AI UGC 바운티 (플랫폼 규정 리스크)',
      type: '기타',
      scores: { root: 6, evidence: 6, practicality: 5, firstValue: 4, organic: 5, shareability: 5, linkage: 3, moat: 4, royalty: 5, unitEconomics: 4 },
      gates: { gateLegal: false, gateNoRevenue: true, gateZeroCost: true, gateEvidence: false }
    }
  };

  /* ------------------------------------------------------------------ *
   *  정의: 인세 자산 시뮬레이터
   * ------------------------------------------------------------------ */

  var ASSET_TYPES = [
    { id: 'music', label: '음원' },
    { id: 'ebook', label: '전자책' },
    { id: 'template', label: '템플릿' },
    { id: 'app', label: '미니앱' },
    { id: 'hub', label: '허브' }
  ];

  var SIM_PRESETS = {
    conservative: {
      traffic: 1000, growth: 3, conversion: 1, price: 4900, royalty: 50, assetTraffic: 15, fixedCost: 0, startMonth: 1,
      assets: { music: 4, ebook: 0, template: 1, app: 2, hub: 1 },
      newPerMonth: { music: 1, ebook: 0, template: 0, app: 1, hub: 0 }
    },
    base: {
      traffic: 3000, growth: 8, conversion: 2, price: 9900, royalty: 70, assetTraffic: 40, fixedCost: 0, startMonth: 1,
      assets: { music: 12, ebook: 2, template: 4, app: 10, hub: 1 },
      newPerMonth: { music: 2, ebook: 0, template: 1, app: 2, hub: 0 }
    },
    aggressive: {
      traffic: 10000, growth: 12, conversion: 3, price: 19900, royalty: 70, assetTraffic: 80, fixedCost: 100000, startMonth: 1,
      assets: { music: 24, ebook: 5, template: 10, app: 20, hub: 2 },
      newPerMonth: { music: 4, ebook: 1, template: 2, app: 3, hub: 0 }
    }
  };

  var SIM_KEYS = ['traffic', 'growth', 'conversion', 'price', 'royalty', 'assetTraffic', 'fixedCost', 'startMonth'];
  var SIM_LIMITS = {
    traffic: [0, 10000000], growth: [0, 30], conversion: [0, 15], price: [0, 100000000],
    royalty: [10, 100], assetTraffic: [0, 10000], fixedCost: [0, 100000000], startMonth: [1, 12]
  };

  var ROADMAP_IDS = ['a1', 'a2', 'a3', 'b1', 'b2', 'b3', 'c1', 'c2', 'c3', 'd1', 'd2', 'd3'];

  /* ------------------------------------------------------------------ *
   *  상태
   * ------------------------------------------------------------------ */

  var state = {
    tab: 'validate',
    idea: deepCopy(IDEA_PRESETS.hub),
    sim: deepCopy(SIM_PRESETS.base),
    simPreset: 'base',
    roadmap: {}
  };
  var selectedMonth = 12;
  var saveTimer = null;

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveState, 120);
  }
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        tab: state.tab, idea: state.idea, sim: state.sim, simPreset: state.simPreset, roadmap: state.roadmap
      }));
    } catch (e) { /* 저장소를 못 쓰는 환경에서도 동작에는 지장 없음 */ }
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return;

      if (saved.idea && typeof saved.idea === 'object') {
        if (typeof saved.idea.name === 'string') state.idea.name = saved.idea.name.slice(0, 60);
        if (typeof saved.idea.type === 'string') {
          var typeOk = $$('#ideaType option').some(function (o) { return o.value === saved.idea.type; });
          if (typeOk) state.idea.type = saved.idea.type;
        }
        if (saved.idea.scores) {
          METRICS.forEach(function (m) {
            if (Number.isFinite(Number(saved.idea.scores[m.id]))) {
              state.idea.scores[m.id] = clamp(Math.round(Number(saved.idea.scores[m.id])), 0, 10);
            }
          });
        }
        if (saved.idea.gates) {
          GATES.forEach(function (g) { state.idea.gates[g.id] = !!saved.idea.gates[g.id]; });
        }
      }

      if (saved.sim && typeof saved.sim === 'object') {
        SIM_KEYS.forEach(function (k) {
          if (Number.isFinite(Number(saved.sim[k]))) {
            state.sim[k] = clamp(Number(saved.sim[k]), SIM_LIMITS[k][0], SIM_LIMITS[k][1]);
          }
        });
        state.sim.startMonth = Math.round(clamp(state.sim.startMonth, 1, 12));
        ASSET_TYPES.forEach(function (a) {
          if (saved.sim.assets && Number.isFinite(Number(saved.sim.assets[a.id]))) {
            state.sim.assets[a.id] = Math.max(0, Math.round(Number(saved.sim.assets[a.id])));
          }
          if (saved.sim.newPerMonth && Number.isFinite(Number(saved.sim.newPerMonth[a.id]))) {
            state.sim.newPerMonth[a.id] = Math.max(0, Math.round(Number(saved.sim.newPerMonth[a.id])));
          }
        });
        if (typeof saved.simPreset === 'string' && SIM_PRESETS[saved.simPreset]) state.simPreset = saved.simPreset;
        else state.simPreset = null;
      }

      if (saved.roadmap && typeof saved.roadmap === 'object') {
        state.roadmap = {};
        ROADMAP_IDS.forEach(function (id) { if (saved.roadmap[id]) state.roadmap[id] = true; });
      }
      if (typeof saved.tab === 'string' && ['validate', 'simulate', 'roadmap'].indexOf(saved.tab) !== -1) {
        state.tab = saved.tab;
      }
    } catch (e) { /* 손상된 저장값은 무시하고 기본값으로 시작 */ }
  }

  /* ------------------------------------------------------------------ *
   *  탭
   * ------------------------------------------------------------------ */

  var TAB_NAMES = ['validate', 'simulate', 'roadmap'];

  function setTab(name, opts) {
    opts = opts || {};
    if (TAB_NAMES.indexOf(name) === -1) name = 'validate';
    state.tab = name;
    $$('.tab').forEach(function (t) {
      var active = t.dataset.tab === name;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', active ? 'true' : 'false');
      t.tabIndex = active ? 0 : -1;
    });
    $$('.panel').forEach(function (p) {
      var active = p.dataset.panel === name;
      p.classList.toggle('is-active', active);
      if (active) p.removeAttribute('hidden'); else p.setAttribute('hidden', '');
    });
    if (!opts.skipHash) {
      try { history.replaceState(null, '', '#' + name); } catch (e) { /* noop */ }
    }
    if (!opts.skipSave) saveState();
  }

  /* ------------------------------------------------------------------ *
   *  Tab 1 — 근원사고 사업검증
   * ------------------------------------------------------------------ */

  function evaluateIdea(idea) {
    var total = 0;
    var scores = {};
    METRICS.forEach(function (m) {
      var v = clamp(Math.round(toNum(idea.scores[m.id], 0)), 0, 10);
      scores[m.id] = v;
      total += v;
    });
    var gatesOk = 0;
    GATES.forEach(function (g) { if (idea.gates[g.id]) gatesOk++; });
    var allGates = gatesOk === GATES.length;
    var core = { root: scores.root >= 6, organic: scores.organic >= 6, royalty: scores.royalty >= 5 };

    var verdict, reason;
    if (!idea.gates.gateLegal) {
      verdict = 'hold';
      reason = '법·플랫폼 규정·저작권 게이트를 통과하지 못했어요. 점수와 무관하게 보물창고 보류입니다. 규정 리스크가 해소되면 다시 진단하세요.';
    } else if (total >= 75 && core.root && core.organic && core.royalty && allGates) {
      verdict = 'go';
      reason = '10지표와 필수 게이트를 모두 통과했어요. 지금 바로 30일 실험을 시작하세요.';
    } else if (total >= 55) {
      verdict = 'fix';
      if (total >= 75) {
        var missing = [];
        if (!allGates) missing.push('필수 게이트 ' + gatesOk + '/4');
        if (!core.root) missing.push('근원 문제 6+');
        if (!core.organic) missing.push('0원 유입성 6+');
        if (!core.royalty) missing.push('인세·반복수입 5+');
        reason = '점수는 Go 구간이지만 핵심 조건(' + missing.join(' · ') + ')이 남았어요. 아래 처방부터 채우면 됩니다.';
      } else {
        reason = '가능성은 있지만 병목 지표를 먼저 검증해야 해요. 아래 처방 1~2개를 30일 안에 끝내세요.';
      }
    } else {
      verdict = 'hold';
      reason = '종합 점수가 55점 미만이에요. 지금은 접지 말고 보물창고에 보관한 뒤, 재평가 트리거(면책 확정 · 0원 채널 월 100명 방문 · 규정 리스크 해소)가 생기면 다시 꺼내세요.';
    }

    var grade = total >= 90 ? 'S' : total >= 75 ? 'A' : total >= 60 ? 'B' : total >= 45 ? 'C' : 'D';
    var label = verdict === 'go' ? 'GO · 즉시 실행' : verdict === 'fix' ? '보완' : '보물창고 보류';
    return { total: total, scores: scores, gatesOk: gatesOk, allGates: allGates, core: core, verdict: verdict, reason: reason, grade: grade, label: label };
  }

  function bottleneckList(ev) {
    var arr = METRICS.map(function (m, idx) {
      return { id: m.id, name: m.name, score: ev.scores[m.id], idx: idx };
    }).sort(function (a, b) { return a.score - b.score || a.idx - b.idx; });
    return arr.slice(0, 2);
  }

  function buildExperiments(ev) {
    var top = bottleneckList(ev);
    var exps = [];
    top.forEach(function (b) { exps.push(PRESCRIPTIONS[b.id].exp); });
    var extra = '탭 3 로드맵에서 새 자산을 hub/와 기존 앱에 연결하고, 결과 카드 공유 링크를 0원 채널 1곳에 올려 7일 수치 기록하기';
    if (exps.indexOf(extra) === -1) exps.push(extra);
    return exps.slice(0, 3);
  }

  function renderIdea() {
    var idea = state.idea;
    var ev = evaluateIdea(idea);

    // 동기화: outputs / track
    METRICS.forEach(function (m) {
      var v = ev.scores[m.id];
      var input = $('[data-metric-input="' + m.id + '"]');
      if (input) {
        input.value = v;
        input.style.setProperty('--p', (v * 10) + '%');
      }
      var out = $('[data-metric-out="' + m.id + '"]');
      if (out) {
        out.textContent = v;
        out.setAttribute('data-level', v >= 7 ? 'high' : v >= 4 ? 'mid' : 'low');
      }
    });

    var nameEl = $('#ideaName');
    if (nameEl && nameEl.value !== idea.name) nameEl.value = idea.name;
    var typeEl = $('#ideaType');
    if (typeEl && typeEl.value !== idea.type) typeEl.value = idea.type;
    GATES.forEach(function (g) {
      var cb = $('[data-gate="' + g.id + '"]');
      if (cb) cb.checked = !!idea.gates[g.id];
    });

    // 점수/등급/판정
    $('#scoreNum').textContent = ev.total;
    var gauge = $('#scoreGauge');
    gauge.style.setProperty('--score', ev.total);
    gauge.setAttribute('data-verdict', ev.verdict);
    var badge = $('#verdictBadge');
    badge.textContent = ev.label;
    badge.setAttribute('data-verdict', ev.verdict);
    $('#gradeLetter').textContent = ev.grade;
    $('#verdictDesc').textContent = ev.total === 0 ? '10지표를 입력하면 여기에 판정이 나와요. 예시를 눌러 먼저 체험해 볼 수도 있어요.' : ev.reason;
    $('#metricSumChip').textContent = ev.total + '/100';
    $('#gateChip').textContent = ev.gatesOk + '/4';

    // 아이디어 줄
    var ideaBox = $('#resultIdea');
    ideaBox.textContent = '';
    var b = document.createElement('b');
    b.textContent = idea.name || '아이디어 이름을 입력해 주세요';
    var small = document.createElement('small');
    small.textContent = '유형 · ' + idea.type + ' · 필수 게이트 ' + ev.gatesOk + '/4' + (ev.verdict === 'go' ? ' · 통과' : '');
    ideaBox.appendChild(b);
    ideaBox.appendChild(small);

    // Q1~Q5 점수 + 결과 바
    var barsHtml = '';
    QUESTIONS.forEach(function (q) {
      var s = 0;
      q.ids.forEach(function (id) { s += ev.scores[id]; });
      var pct = Math.round((s / 20) * 100);
      var level = s >= 14 ? 'high' : s >= 9 ? 'mid' : 'low';
      var qEl = document.getElementById('q' + q.q + 'Score');
      if (qEl) qEl.textContent = s + '/20';
      barsHtml += '<div class="qbar">' +
        '<span class="qbar-label"><i>Q' + q.q + '</i>' + q.short + '</span>' +
        '<span class="qbar-score">' + s + '/20</span>' +
        '<span class="qbar-track"><span class="qbar-fill" data-level="' + level + '" style="width:' + pct + '%"></span></span>' +
        '</div>';
    });
    $('#qBars').innerHTML = barsHtml;

    // 병목 처방
    var bnEl = $('#bottleneckList');
    var bnHtml = '';
    if (ev.total === 0) {
      bnHtml = '<li><b>아직 진단 전이에요</b>왼쪽(모바일은 아래)의 10개 슬라이더를 움직이거나 예시 버튼을 눌러 주세요. 점수가 낮은 지표 2개에 30일 실험을 만들지어 드려요.</li>';
    } else {
      var top = bottleneckList(ev);
      if (top[0].score >= 8) {
        bnHtml = '<li><b>약한 지표가 없어요 — 병목 없음</b>10지표가 모두 8점 이상이에요. 다음은 확장입니다: 탭 2에서 1·6·12개월 수익을 계산하고, 탭 3 로드맵으로 연계성을 넓히세요.</li>';
      } else {
        top.forEach(function (item) {
          var p = PRESCRIPTIONS[item.id];
          bnHtml += '<li><b>' + escapeHtml(item.name) + ' · ' + item.score + '/10</b>' +
            escapeHtml(p.action) + '<em>30일 실험: ' + escapeHtml(p.exp) + '</em></li>';
        });
      }
    }
    bnEl.innerHTML = bnHtml;

    // 게이트 결과
    var gateHtml = '';
    GATES.forEach(function (g) {
      var on = !!idea.gates[g.id];
      gateHtml += '<span class="gate-pill' + (on ? '' : ' off') + '">' + (on ? '✓ ' : '✕ ') + escapeHtml(g.short) + '</span>';
    });
    $('#gateResult').innerHTML = gateHtml;

    return ev;
  }

  function buildResultText() {
    var idea = state.idea;
    var ev = evaluateIdea(idea);
    var lines = [];
    lines.push('📊 사업검증 결과 카드 — ' + (idea.name || '(이름 없음)'));
    lines.push('유형: ' + idea.type + ' · 종합 ' + ev.total + '/100 (' + ev.grade + '등급) → ' + ev.label);
    lines.push('필수 게이트: ' + ev.gatesOk + '/4 ' + GATES.map(function (g) { return (idea.gates[g.id] ? '✓' : '✕') + g.short; }).join(' '));
    lines.push('');
    lines.push('■ 근원사고 5문 점수');
    QUESTIONS.forEach(function (q) {
      var s = 0;
      q.ids.forEach(function (id) { s += ev.scores[id]; });
      lines.push('Q' + q.q + '. ' + q.title + ' — ' + s + '/20');
      q.ids.forEach(function (id) {
        var m = METRICS.filter(function (x) { return x.id === id; })[0];
        lines.push('   · ' + m.name + ': ' + ev.scores[id] + '/10');
      });
    });
    lines.push('');
    lines.push('■ 병목 처방');
    if (ev.total === 0) {
      lines.push('아직 지표를 입력하지 않았어요.');
    } else {
      bottleneckList(ev).forEach(function (item, i) {
        lines.push((i + 1) + '. ' + item.name + ' ' + item.score + '/10 — ' + PRESCRIPTIONS[item.id].action);
      });
    }
    lines.push('');
    lines.push('■ 다음 30일 실험');
    buildExperiments(ev).forEach(function (e, i) { lines.push((i + 1) + '. ' + e); });
    lines.push('');
    lines.push('판정: ' + (ev.total === 0 ? '지표를 입력하면 판정이 나와요.' : ev.reason));
    lines.push('* 자기진단 [Opinion] · 가정은 실측으로 보정하세요.');
    lines.push(LIVE_URL);
    return lines.join('\n');
  }

  function sanitizeFilename(s) {
    return (s || 'idea').replace(/[\\/:*?"<>|\s]+/g, '-').replace(/-+/g, '-').slice(0, 40) || 'idea';
  }

  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('is-show'); }, 2300);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function downloadText(filename, text) {
    try {
      var blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
      return true;
    } catch (e) { return false; }
  }

  function shareText(title, text) {
    if (navigator.share) {
      return navigator.share({ title: title, text: text, url: LIVE_URL }).then(function () { return 'shared'; }).catch(function (err) {
        if (err && err.name === 'AbortError') return 'aborted';
        return copyThenToast(text + '\n' + LIVE_URL);
      });
    }
    return copyThenToast(text + '\n' + LIVE_URL);
  }
  function copyThenToast(text) {
    return copyText(text).then(function (ok) {
      toast(ok ? '공유 기능이 없어 결과를 복사했어요' : '복사가 막혔어요 — MD 저장을 이용해 주세요');
      return ok ? 'copied' : 'failed';
    });
  }

  /* ------------------------------------------------------------------ *
   *  Tab 2 — 인세수입 · 수익성 복리 시뮬레이터
   * ------------------------------------------------------------------ */

  function assetTotals(sim) {
    sim = sim || state.sim;
    var now = 0, add = 0;
    ASSET_TYPES.forEach(function (a) {
      now += Math.max(0, Math.round(toNum(sim.assets[a.id], 0)));
      add += Math.max(0, Math.round(toNum(sim.newPerMonth[a.id], 0)));
    });
    return { now: now, add: add };
  }

  function computeSim(sim) {
    var totals = assetTotals(sim);
    var A0 = totals.now, n = totals.add;
    var traffic = Math.max(0, toNum(sim.traffic, 0));
    var growth = clamp(toNum(sim.growth, 0), 0, 30) / 100;
    var conversion = clamp(toNum(sim.conversion, 0), 0, 15) / 100;
    var price = Math.max(0, toNum(sim.price, 0));
    var royalty = clamp(toNum(sim.royalty, 0), 0, 100) / 100;
    var assetTraffic = Math.max(0, toNum(sim.assetTraffic, 0));
    var fixedCost = Math.max(0, toNum(sim.fixedCost, 0));
    var startMonth = Math.round(clamp(toNum(sim.startMonth, 1), 1, 12));

    var rows = [];
    var cumRevenue = 0, cumProfit = 0;
    var totalPayers = 0;
    var breakEvenMonth = null;

    for (var t = 1; t <= MONTHS; t++) {
      var assets = A0 + n * (t - 1);
      var visitors = traffic * Math.pow(1 + growth, t - 1) + assets * assetTraffic;
      var payers = visitors * conversion;
      var active = t >= startMonth;
      var revenue = active ? payers * price * royalty : 0;
      var cost = fixedCost;
      cumRevenue += revenue;
      cumProfit += revenue - cost;
      if (active) totalPayers += payers;
      if (breakEvenMonth === null && t >= startMonth && cumProfit >= 0) breakEvenMonth = t;
      rows.push({
        t: t, assets: assets, visitors: visitors, payers: payers,
        active: active, revenue: revenue, cost: cost,
        cumRevenue: cumRevenue, cumProfit: cumProfit
      });
    }

    var beUnits = (price * royalty > 0) ? Math.ceil(fixedCost / (price * royalty)) : null;
    return {
      rows: rows, A0: A0, n: n, traffic: traffic, growth: growth, conversion: conversion,
      price: price, royalty: royalty, assetTraffic: assetTraffic, fixedCost: fixedCost,
      startMonth: startMonth, breakEvenMonth: breakEvenMonth, beUnits: beUnits,
      totalPayers: totalPayers, totalRevenue: cumRevenue, totalProfit: cumProfit
    };
  }

  function cumRevenue12(sim) {
    return computeSim(sim).totalRevenue;
  }

  function formatRate(v, decimals) {
    v = toNum(v, 0);
    if (decimals === 0) return Math.round(v) + '%';
    return (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(decimals)) + '%';
  }

  function syncSimInputs() {
    var sim = state.sim;
    SIM_KEYS.forEach(function (k) {
      var input = $('[data-sim="' + k + '"]');
      if (!input) return;
      input.value = sim[k];
      if (input.type === 'range') {
        var min = Number(input.min), max = Number(input.max);
        input.style.setProperty('--p', (max > min ? ((sim[k] - min) / (max - min)) * 100 : 0) + '%');
      }
    });
    // range outputs
    var g = $('#out-growth'); if (g) g.textContent = formatRate(sim.growth, 1);
    var c = $('#out-conversion'); if (c) c.textContent = toNum(sim.conversion, 0).toFixed(1) + '%';
    var r = $('#out-royalty'); if (r) r.textContent = formatRate(sim.royalty, 0);

    ASSET_TYPES.forEach(function (a) {
      var now = $('[data-asset-now="' + a.id + '"]');
      var add = $('[data-asset-new="' + a.id + '"]');
      if (now) now.value = sim.assets[a.id];
      if (add) add.value = sim.newPerMonth[a.id];
    });

    var totals = assetTotals();
    $('#assetNowSum').textContent = totals.now;
    $('#assetNewSum').textContent = totals.add;
    $('#assetTrafficShow').textContent = num(sim.assetTraffic);

    $$('[data-sim-preset]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.simPreset === state.simPreset);
    });
  }

  function setText(id, text) { var el = document.getElementById(id); if (el) el.textContent = text; }
  function setHtml(id, html) { var el = document.getElementById(id); if (el) el.innerHTML = html; }

  function ensureBars() {
    var wrap = $('#simBars');
    var plot = wrap.querySelector('.bars-plot');
    if (plot && plot.children.length === MONTHS) return plot;
    wrap.innerHTML = '<div class="bars-axis" aria-hidden="true"><span id="barAxisMax"></span><span id="barAxisHalf"></span><span>0</span></div><div class="bars-plot"></div>';
    plot = wrap.querySelector('.bars-plot');
    for (var t = 1; t <= MONTHS; t++) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bar-col';
      btn.setAttribute('data-bar-month', String(t));
      btn.innerHTML = '<span class="bar-track"><span class="bar-fill"><span class="bar-val"></span></span></span><span class="bar-label">' + t + '</span>';
      plot.appendChild(btn);
    }
    return plot;
  }

  function renderSim() {
    var sim = state.sim;
    var res = computeSim(sim);
    var rows = res.rows;
    var r1 = rows[0], r6 = rows[5], r12 = rows[11];

    // KPI
    setText('kpiM1', won(r1.revenue));
    setText('kpiM1Sub', r1.active ? ('유료 ' + num(r1.payers) + '건 · ' + compactWon(r1.revenue)) : '면책 전 · 유입만 축적');
    setText('kpiM6', won(r6.revenue));
    setText('kpiM6Sub', r6.active ? ('유료 ' + num(r6.payers) + '건 · ' + compactWon(r6.revenue)) : '면책 전 · 유입만 축적');
    setText('kpiM12', won(r12.revenue));
    setText('kpiM12Sub', r12.active ? ('유료 ' + num(r12.payers) + '건 · ' + compactWon(r12.revenue)) : '면책 전 · 유입만 축적');
    setText('kpiCum12', won(res.totalRevenue));
    setText('kpiCum12Sub', res.startMonth > 1
      ? ('면책 전 ' + (res.startMonth - 1) + '개월 0원 · ' + res.startMonth + '개월차부터 수익화')
      : ('첫 달부터 수익화 · 고정비 ' + won(res.fixedCost) + ' · 순이익 ' + compactWon(res.totalProfit)));
    setText('kpiBreakEven', res.breakEvenMonth ? res.breakEvenMonth + '개월' : '12개월 내 없음');
    if (res.fixedCost <= 0) {
      setText('kpiBreakEvenSub', res.startMonth > 1 ? (res.startMonth + '개월차 수익 발생부터 흑자') : '고정비 0원 · 첫 수익 달부터 흑자');
    } else if (res.beUnits === null) {
      setText('kpiBreakEvenSub', '단가·인세율이 0이라 회수 불가');
    } else {
      setText('kpiBreakEvenSub', '월 손익분기 유료 ' + num(res.beUnits) + '건 · 고정비 ' + compactWon(res.fixedCost));
    }
    setText('kpiAssets', num(r12.assets) + '개');
    setText('kpiAssetsSub', '현재 ' + num(res.A0) + '개 + 매월 ' + num(res.n) + '개 신규');
    setText('simNote', res.startMonth > 1
      ? '모든 수치는 가정 기반 추정 [Estimate]입니다. 면책 확정 전 ' + (res.startMonth - 1) + '개월은 수익 0원으로 계산했어요.'
      : '모든 수치는 가정 기반 추정 [Estimate]입니다. 실제 방문·판매 데이터가 생기면 같은 칸에 넣어 다시 계산하세요.');

    // 차트 — 막대 DOM은 한 번만 만들고 값만 갱신한다
    // (입력 blur의 change 이벤트로 재렌더되어도 클릭 대상 노드가 사라지지 않게)
    var maxRev = 0;
    rows.forEach(function (row) { if (row.revenue > maxRev) maxRev = row.revenue; });
    var scaleMax = maxRev > 0 ? maxRev : 1;
    var plot = ensureBars();
    setText('barAxisMax', '₩' + axisWon(scaleMax));
    setText('barAxisHalf', '₩' + axisWon(scaleMax / 2));
    Array.prototype.forEach.call(plot.children, function (btn, idx) {
      var row = rows[idx];
      var h = row.revenue <= 0 ? 2 : Math.max(3, (row.revenue / scaleMax) * 100);
      var cls = 'bar-col' + (row.revenue >= scaleMax && maxRev > 0 ? ' is-peak' : '') + (row.revenue <= 0 ? ' is-off' : '') + (row.t === selectedMonth ? ' is-selected' : '');
      if (btn.className !== cls) btn.className = cls;
      btn.setAttribute('aria-label', row.t + '개월 차 월 수익 ' + won(row.revenue) + ', 누적 손익 ' + won(row.cumProfit));
      var fill = btn.querySelector('.bar-fill');
      var val = btn.querySelector('.bar-val');
      var hStr = h.toFixed(1) + '%';
      if (fill && fill.style.height !== hStr) fill.style.height = hStr;
      if (val) {
        var label = row.revenue > 0 ? won(row.revenue) : '₩0';
        if (val.textContent !== label) val.textContent = label;
      }
    });

    // 선택한 달 상세
    var sel = rows.filter(function (r) { return r.t === selectedMonth; })[0] || rows[11];
    var detail = document.getElementById('barDetail');
    if (detail) {
      detail.textContent = sel.t + '개월 차 · 유입 ' + num(sel.visitors) + '명 · 자산 ' + num(sel.assets) + '개 · ' +
        (sel.active ? ('유료 ' + num(sel.payers) + '건 · 월 수익 ' + won(sel.revenue)) : '면책 전(수익화 전) · 월 수익 ₩0') +
        ' · 누적 손익 ' + won(sel.cumProfit);
    }

    setText('chartNote', res.startMonth > 1
      ? '면책 전 ' + (res.startMonth - 1) + '개월은 수익 0원(회색 막대)으로 두고 유입·자산만 쌓았어요. 막대를 누르면 그 달의 상세가 위에 표시돼요.'
      : '막대를 누르면 그 달의 유입·자산·유료 건·누적 손익이 위에 표시돼요. 세로축 단위: 원(₩).');

    // 테이블
    var tb = '';
    rows.forEach(function (row) {
      var trCls = (row.t === res.startMonth ? 'is-monetize ' : '') + (row.t < res.startMonth ? 'is-hold' : '');
      tb += '<tr' + (trCls ? ' class="' + trCls.trim() + '"' : '') + '>' +
        '<td>' + row.t + '개월</td>' +
        '<td>' + num(row.visitors) + '</td>' +
        '<td>' + num(row.assets) + '</td>' +
        '<td>' + (row.active ? num(row.payers) : '—') + '</td>' +
        '<td class="rev">' + won(row.revenue) + (row.active ? '' : ' <span class="off-tag">면책 전</span>') + '</td>' +
        '<td>' + won(row.cumProfit) + '</td>' +
        '</tr>';
    });
    tb += '<tr class="is-total"><td>합계</td><td>—</td><td>' + num(r12.assets) + '</td><td>' + num(res.totalPayers) + '</td><td class="rev">' + won(res.totalRevenue) + '</td><td>' + won(res.totalProfit) + '</td></tr>';
    $('#simTableBody').innerHTML = tb;

    // 민감도 (전환율 ±30%)
    var simMinus = deepCopy(sim); simMinus.conversion = Math.max(0, toNum(sim.conversion, 0) * 0.7);
    var simPlus = deepCopy(sim); simPlus.conversion = Math.min(15, toNum(sim.conversion, 0) * 1.3);
    var minus = cumRevenue12(simMinus), base = res.totalRevenue, plus = cumRevenue12(simPlus);
    var sensHtml =
      '<div class="sens-item"><span>−30% · 전환율 ' + toNum(simMinus.conversion, 0).toFixed(1) + '%</span><b>' + compactWon(minus) + '</b><small>' + won(minus) + '</small></div>' +
      '<div class="sens-item base"><span>기본 · 전환율 ' + toNum(sim.conversion, 0).toFixed(1) + '%</span><b>' + compactWon(base) + '</b><small>' + won(base) + '</small></div>' +
      '<div class="sens-item"><span>+30% · 전환율 ' + toNum(simPlus.conversion, 0).toFixed(1) + '%</span><b>' + compactWon(plus) + '</b><small>' + won(plus) + '</small></div>';
    setHtml('sensitivity', sensHtml);
  }

  function buildSimText() {
    var res = computeSim(state.sim);
    var rows = res.rows;
    var lines = [];
    lines.push('📈 인세수입 · 수익성 시뮬레이션 [Estimate]');
    lines.push('12개월 차 월 수익 ' + won(rows[11].revenue) + ' · 12개월 누적 ' + won(res.totalRevenue) + ' · 손익분기 ' + (res.breakEvenMonth ? res.breakEvenMonth + '개월' : '12개월 내 없음'));
    lines.push('1개월 차 ' + won(rows[0].revenue) + ' · 6개월 차 ' + won(rows[5].revenue));
    lines.push('가정: 기초 유입 ' + num(res.traffic) + '명/월 · 성장 ' + formatRate(res.growth * 100, 1) + '/월 · 전환율 ' + (res.conversion * 100).toFixed(1) + '% · 단가 ' + won(res.price) + ' · 인세율 ' + Math.round(res.royalty * 100) + '%');
    lines.push('자산: 현재 ' + res.A0 + '개 + 매월 ' + res.n + '개 · 1개당 월 유입 ' + num(res.assetTraffic) + '명 · 수익화 시작 ' + res.startMonth + '개월차');
    lines.push('* 가정 [Assumption] 기반 추정 · 실측으로 보정하세요.');
    lines.push(LIVE_URL);
    return lines.join('\n');
  }

  /* ------------------------------------------------------------------ *
   *  Tab 3 — 연계성·확장 로드맵
   * ------------------------------------------------------------------ */

  function renderRoadmap() {
    var done = 0;
    ROADMAP_IDS.forEach(function (id) {
      var cb = $('[data-roadmap="' + id + '"]');
      var on = !!state.roadmap[id];
      if (cb) cb.checked = on;
      if (on) done++;
    });
    var pct = Math.round((done / ROADMAP_IDS.length) * 100);
    var ring = $('#roadmapRing');
    if (ring) ring.style.setProperty('--p', pct);
    setText('roadmapPct', pct + '%');
    setText('roadmapDone', done);
  }

  /* ------------------------------------------------------------------ *
   *  테마
   * ------------------------------------------------------------------ */

  function updateThemeIcon() {
    var btn = $('#themeToggle');
    if (!btn) return;
    var dark = document.documentElement.getAttribute('data-theme') === 'dark';
    btn.textContent = dark ? '☀️' : '🌙';
    btn.setAttribute('aria-label', dark ? '라이트 테마로 전환' : '다크 테마로 전환');
  }
  function toggleTheme() {
    var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* noop */ }
    updateThemeIcon();
  }

  /* ------------------------------------------------------------------ *
   *  이벤트 바인딩
   * ------------------------------------------------------------------ */

  function applyIdeaPreset(key) {
    var preset = IDEA_PRESETS[key];
    if (!preset) return;
    state.idea = deepCopy(preset);
    renderIdea();
    saveState();
    toast('예시 "' + preset.name + '"을 불러왔어요');
  }

  function bindIdeaEvents() {
    $('#ideaName').addEventListener('input', function (e) {
      state.idea.name = e.target.value.slice(0, 60);
      renderIdea();
      scheduleSave();
    });
    $('#ideaType').addEventListener('change', function (e) {
      state.idea.type = e.target.value;
      renderIdea();
      saveState();
    });
    $$('[data-metric-input]').forEach(function (input) {
      input.addEventListener('input', function () {
        var id = input.dataset.metricInput;
        state.idea.scores[id] = clamp(Math.round(toNum(input.value, 0)), 0, 10);
        renderIdea();
        scheduleSave();
      });
    });
    $$('[data-gate]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        state.idea.gates[cb.dataset.gate] = cb.checked;
        renderIdea();
        saveState();
      });
    });
    $$('[data-idea-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () { applyIdeaPreset(btn.dataset.ideaPreset); });
    });
    $('#resetIdeaBtn').addEventListener('click', function () {
      var scores = {};
      METRICS.forEach(function (m) { scores[m.id] = 0; });
      state.idea = {
        name: '', type: state.idea.type,
        scores: scores,
        gates: { gateLegal: false, gateNoRevenue: false, gateZeroCost: false, gateEvidence: false }
      };
      renderIdea();
      saveState();
      toast('초기화했어요. 아이디어를 새로 적어보세요.');
    });

    $('#copyResultBtn').addEventListener('click', function () {
      var text = buildResultText();
      copyText(text).then(function (ok) {
        toast(ok ? '결과 카드를 복사했어요 — 어디에든 붙여넣어 보세요' : '복사가 막혔어요 — MD 저장을 눌러 주세요');
      });
    });
    $('#shareResultBtn').addEventListener('click', function () {
      shareText('사업검증 결과 카드 — ' + (state.idea.name || '근원사고 비즈니스 엔진'), buildResultText());
    });
    $('#saveMdBtn').addEventListener('click', function () {
      var filename = '사업검증-' + sanitizeFilename(state.idea.name) + '.md';
      var ok = downloadText(filename, buildResultText() + '\n');
      toast(ok ? filename + ' 파일을 저장했어요' : '저장이 막혔어요 — 결과 카드를 복사해 주세요');
    });
  }

  function applySimPreset(key) {
    var preset = SIM_PRESETS[key];
    if (!preset) return;
    state.sim = deepCopy(preset);
    state.simPreset = key;
    syncSimInputs();
    renderSim();
    saveState();
    toast('시나리오 "' + (key === 'conservative' ? '보수적' : key === 'aggressive' ? '공격적' : '기본') + '"을 불러왔어요');
  }

  function bindSimEvents() {
    $$('[data-sim]').forEach(function (input) {
      var key = input.dataset.sim;
      input.addEventListener('input', function () {
        var v = input.value === '' ? 0 : toNum(input.value, 0);
        state.sim[key] = clamp(v, SIM_LIMITS[key][0], SIM_LIMITS[key][1]);
        if (key === 'startMonth') state.sim.startMonth = Math.round(state.sim.startMonth);
        if (input.type === 'range') {
          var min = Number(input.min), max = Number(input.max);
          input.style.setProperty('--p', (max > min ? ((v - min) / (max - min)) * 100 : 0) + '%');
        }
        if (key === 'growth') setText('out-growth', formatRate(state.sim.growth, 1));
        if (key === 'conversion') setText('out-conversion', toNum(state.sim.conversion, 0).toFixed(1) + '%');
        if (key === 'royalty') setText('out-royalty', formatRate(state.sim.royalty, 0));
        if (key === 'assetTraffic') setText('assetTrafficShow', num(state.sim.assetTraffic));
        state.simPreset = null;
        $$('[data-sim-preset]').forEach(function (btn) { btn.classList.remove('is-active'); });
        renderSim();
        scheduleSave();
      });
      input.addEventListener('change', function () {
        // 입력이 끝나면 범위 안으로 정리해 다시 보여줌
        var v = input.value === '' ? 0 : toNum(input.value, 0);
        v = clamp(v, SIM_LIMITS[key][0], SIM_LIMITS[key][1]);
        if (key === 'startMonth') v = Math.round(v);
        state.sim[key] = v;
        input.value = v;
        if (input.type === 'range') {
          var min = Number(input.min), max = Number(input.max);
          input.style.setProperty('--p', (max > min ? ((v - min) / (max - min)) * 100 : 0) + '%');
        }
        if (key === 'growth') setText('out-growth', formatRate(v, 1));
        if (key === 'conversion') setText('out-conversion', v.toFixed(1) + '%');
        if (key === 'royalty') setText('out-royalty', formatRate(v, 0));
        if (key === 'assetTraffic') setText('assetTrafficShow', num(v));
        renderSim();
        saveState();
      });
    });

    $$('[data-asset-now]').forEach(function (input) {
      var id = input.dataset.assetNow;
      input.addEventListener('input', function () {
        state.sim.assets[id] = Math.max(0, Math.round(input.value === '' ? 0 : toNum(input.value, 0)));
        var totals = assetTotals();
        setText('assetNowSum', totals.now);
        state.simPreset = null;
        $$('[data-sim-preset]').forEach(function (btn) { btn.classList.remove('is-active'); });
        renderSim();
        scheduleSave();
      });
      input.addEventListener('change', function () {
        var v = Math.max(0, Math.round(toNum(input.value, 0)));
        state.sim.assets[id] = v;
        input.value = v;
        syncSimInputs();
        renderSim();
        saveState();
      });
    });
    $$('[data-asset-new]').forEach(function (input) {
      var id = input.dataset.assetNew;
      input.addEventListener('input', function () {
        state.sim.newPerMonth[id] = Math.max(0, Math.round(input.value === '' ? 0 : toNum(input.value, 0)));
        var totals = assetTotals();
        setText('assetNewSum', totals.add);
        state.simPreset = null;
        $$('[data-sim-preset]').forEach(function (btn) { btn.classList.remove('is-active'); });
        renderSim();
        scheduleSave();
      });
      input.addEventListener('change', function () {
        var v = Math.max(0, Math.round(toNum(input.value, 0)));
        state.sim.newPerMonth[id] = v;
        input.value = v;
        syncSimInputs();
        renderSim();
        saveState();
      });
    });

    $$('[data-sim-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () { applySimPreset(btn.dataset.simPreset); });
    });

    $('#simBars').addEventListener('click', function (e) {
      var bar = e.target.closest ? e.target.closest('.bar-col') : null;
      if (!bar) return;
      selectedMonth = clamp(Math.round(toNum(bar.dataset.barMonth, 12)), 1, 12);
      renderSim();
    });
  }

  function bindRoadmapEvents() {
    $$('[data-roadmap]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var id = cb.dataset.roadmap;
        if (cb.checked) state.roadmap[id] = true; else delete state.roadmap[id];
        renderRoadmap();
        saveState();
      });
    });
    $('#roadmapResetBtn').addEventListener('click', function () {
      state.roadmap = {};
      renderRoadmap();
      saveState();
      toast('로드맵 체크를 초기화했어요');
    });
  }

  function bindTabsAndHandbar() {
    var tabs = $$('.tab');
    tabs.forEach(function (t) {
      t.addEventListener('click', function () { setTab(t.dataset.tab); });
      t.addEventListener('keydown', function (e) {
        var idx = tabs.indexOf(t);
        var next = null;
        if (e.key === 'ArrowRight') next = tabs[(idx + 1) % tabs.length];
        else if (e.key === 'ArrowLeft') next = tabs[(idx - 1 + tabs.length) % tabs.length];
        else if (e.key === 'Home') next = tabs[0];
        else if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) {
          e.preventDefault();
          setTab(next.dataset.tab);
          next.focus();
        }
      });
    });

    $$('[data-tab-jump]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setTab(btn.dataset.tabJump);
        var wrap = $('.tabs-wrap');
        if (wrap && wrap.scrollIntoView) wrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    $('#handShare').addEventListener('click', function () {
      if (state.tab === 'simulate') {
        shareText('인세수입 시뮬레이션 — 근원사고 비즈니스 엔진', buildSimText());
      } else if (state.tab === 'roadmap') {
        var done = ROADMAP_IDS.filter(function (id) { return state.roadmap[id]; }).length;
        shareText('연계성 로드맵 ' + done + '/12 — 근원사고 비즈니스 엔진', '연계성·확장 로드맵 ' + done + '/12 완료 · 근원사고 비즈니스 엔진');
      } else {
        shareText('사업검증 결과 카드 — ' + (state.idea.name || '근원사고 비즈니스 엔진'), buildResultText());
      }
    });

    $('#topBtn').addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    window.addEventListener('hashchange', function () {
      var h = location.hash.replace('#', '');
      if (TAB_NAMES.indexOf(h) !== -1 && h !== state.tab) setTab(h, { skipHash: true });
    });
  }

  function init() {
    loadState();

    // 이벤트 연결 (초기 동기화 전에 연결해도 무방)
    bindIdeaEvents();
    bindSimEvents();
    bindRoadmapEvents();
    bindTabsAndHandbar();

    var tt = $('#themeToggle');
    if (tt) tt.addEventListener('click', toggleTheme);
    updateThemeIcon();

    // 해시가 있으면 그 탭으로
    var hashTab = location.hash.replace('#', '');
    var initialTab = TAB_NAMES.indexOf(hashTab) !== -1 ? hashTab : state.tab;
    setTab(initialTab, { skipHash: true, skipSave: true });

    // 첫 렌더
    syncSimInputs();
    renderIdea();
    renderSim();
    renderRoadmap();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
