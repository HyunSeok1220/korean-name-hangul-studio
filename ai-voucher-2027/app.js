/* 2027 AI·AX 바우처 1분 자격진단기
 * 100% client-side · zero external requests · localStorage only
 * 2027 예산안·2026 공고 기준 예상 데이터 — 실제 자격·금액·일정은 공고문 확인 필요
 */
(function () {
  'use strict';

  /* ============================================================
   * 0. helpers
   * ============================================================ */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function fmtInt(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function fmtWon(n) { return fmtInt(n) + '원'; }

  function fmtKor(n) {
    n = Math.round(n);
    if (!n) return '0원';
    var eok = Math.floor(n / 1e8);
    var man = Math.floor((n % 1e8) / 1e4);
    var won = n % 1e4;
    var out = [];
    if (eok) out.push(fmtInt(eok) + '억');
    if (man) out.push(fmtInt(man) + '만');
    if (won) out.push(fmtInt(won));
    return out.join(' ') + '원';
  }

  function pct1(x) {
    var v = Math.round(x * 10) / 10;
    return (v % 1 === 0 ? String(v) : v.toFixed(1)) + '%';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var KST_DATE = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' });
  function fmtTodayKor() {
    return KST_DATE.format(new Date()).replace(/\s+/g, '').replace(/\.$/, '');
  }

  var STORAGE_KEY = 'aiVoucher2027.v1';

  /* ============================================================
   * 1. data (2027 예산안 · 2026 공고 기준 예상)
   * ============================================================ */
  var TYPES = [
    { id: 'sme_small', label: '소상공인', sub: '소기업·자영업' },
    { id: 'sme', label: '영세·중소법인', sub: '중소기업' },
    { id: 'mid', label: '중견기업', sub: '중견기업' },
    { id: 'youth', label: '청년기업', sub: '대표 만 39세 이하' },
    { id: 'pre', label: '예비창업', sub: '사업자등록 전' },
    { id: 'mfg', label: '제조공장', sub: '제조 중소·중견' }
  ];
  var HISTORY = [
    { id: 'none', label: '없음', sub: '최근 5년 수혜 없음' },
    { id: 'once', label: '1회', sub: '최근 5년 내 1회' },
    { id: 'twice', label: '2회 이상', sub: '최근 5년 내 2회 이상' },
    { id: 'unknown', label: '잘 모르겠음', sub: '나중에 확인' }
  ];
  var INTERESTS = [
    { id: 'ai', label: 'AI 솔루션', sub: '업무 자동화·챗봇·비전' },
    { id: 'data', label: '데이터', sub: '구매·가공·분석' },
    { id: 'cloud', label: '클라우드', sub: 'SaaS·인프라 도입' },
    { id: 'smart', label: '스마트공장', sub: '제조 자동화·AI 공정' }
  ];

  var TYPE_LABEL = {};
  TYPES.forEach(function (t) { TYPE_LABEL[t.id] = t.label; });
  var INTEREST_LABEL = {};
  INTERESTS.forEach(function (i) { INTEREST_LABEL[i.id] = i.label; });
  var HISTORY_LABEL = {};
  HISTORY.forEach(function (h) { HISTORY_LABEL[h.id] = h.label; });

  var LEVEL = {
    good: { label: '신청 가능성 높음', cls: 'good' },
    caution: { label: '조건 확인 후 가능', cls: 'caution' },
    low: { label: '해당 가능성 낮음', cls: 'low' }
  };

  var ORDER = ['ai', 'data', 'cloud', 'ax', 'smart', 'youthv'];

  var PROGRAMS = {
    ai: {
      id: 'ai', name: 'AI바우처',
      budget: '예산안 2,621억 원',
      scale: '과제당 최대 2억 원 · 공급기업 POOL 매칭',
      window: '수요기업 공고 2~3월 예상 (공급기업 모집 12.30~1.12)',
      burdenLabel: '자부담',
      burden: '중소 20% · 중견 30% · 청년 10%',
      link: { label: 'NIPA 사업공고', url: 'https://www.nipa.kr/home/2-2' },
      interests: ['ai'],
      grade: function (t) {
        switch (t) {
          case 'sme_small': return { level: 'caution', why: '소기업(중소기업) 자부담 20% 기준 대상이지만, 과제당 최대 2억 원 규모 과제는 매출·투자 여력 심사가 관건입니다.' };
          case 'sme': return { level: 'good', why: '중소기업 자부담 20% 기준으로 신청을 검토할 수 있습니다.' };
          case 'mid': return { level: 'good', why: '중견기업 자부담 30% 기준 대상입니다.' };
          case 'youth': return { level: 'good', why: '청년기업 자부담 10% 우대 기준 대상입니다.' };
          case 'pre': return { level: 'low', why: '사업자 등록 전에는 신청이 어려울 수 있습니다. 등록 후 중소기업 자부담 20% 기준으로 검토하세요.' };
          default: return { level: 'good', why: '중소 제조기업(자부담 20%)으로 신청 가능하며, 스마트공장 사업과 병행 검토할 수 있습니다.' };
        }
      },
      cautions: function (t, h) {
        var c = ['공급기업 POOL 등록 기업과 매칭해야 하며, 2027 공급기업 모집은 2026.12.30~2027.01.12 17:00에 진행 중입니다.'];
        if (h === 'once') c.push('최근 5년 AI바우처 수혜 이력이 1회 있습니다. 재수혜·중복지원 제한 여부를 공고문에서 확인하세요.');
        if (h === 'twice') c.push('최근 5년 AI바우처 수혜 이력이 2회 이상입니다. 재수혜가 제한될 수 있으니 공고문을 먼저 확인하세요.');
        if (h === 'unknown') c.push('최근 5년 AI바우처 수혜 이력을 먼저 확인하세요(재수혜 제한 여부).');
        if (t === 'pre') c.push('사업자등록 등 신청 자격 요건을 공고문에서 확인하세요.');
        if (t === 'sme_small') c.push('소상공인·소기업의 자부담 비율 적용과 최소 과제 규모를 공고문에서 확인하세요.');
        c.push('예산·공고 시기는 2027 예산안 기준 예상치입니다.');
        return c;
      },
      score: function (t, h, ints) {
        var lv = this.grade(t).level;
        var s = lv === 'good' ? 30 : lv === 'caution' ? 18 : 4;
        if (ints.indexOf('ai') >= 0) s += 14;
        if (h === 'once') s -= 8; else if (h === 'twice') s -= 20; else if (h === 'unknown') s -= 4;
        return s;
      }
    },

    data: {
      id: 'data', name: '데이터바우처',
      budget: '예산안 1,028.5억 원',
      scale: '일반 최대 4,500만 원 · 공개활용 최대 7,500만 원',
      window: '수요기업 공고 2~3월 예상 (공급기업 모집 12.29~1.11)',
      burdenLabel: '자부담',
      burden: '중소 25% · 영세/청년 10%',
      link: { label: '데이터바우처 사업관리시스템', url: 'https://kdata.or.kr/pms' },
      interests: ['data'],
      grade: function (t) {
        switch (t) {
          case 'sme_small': return { level: 'good', why: '영세기업 기준에 해당하면 자부담 10% 우대 대상입니다(소상공인·영세기업 기준은 공고 확인).' };
          case 'sme': return { level: 'good', why: '중소기업 자부담 25% 기준 대상입니다.' };
          case 'mid': return { level: 'caution', why: '중견기업의 자부담 비율이 이 자료에 없습니다. 공고문에서 확인이 필요합니다.' };
          case 'youth': return { level: 'good', why: '청년기업 자부담 10% 우대 대상입니다.' };
          case 'pre': return { level: 'low', why: '사업자 등록 전에는 신청이 어려울 수 있습니다. 사업자 등록과 데이터 활용 계획을 먼저 준비하세요.' };
          default: return { level: 'good', why: '제조 중소기업(자부담 25%)으로 신청을 검토할 수 있습니다.' };
        }
      },
      cautions: function () {
        return [
          '데이터 구매·수집·가공·분석 등 데이터 활용 과제가 대상입니다. 순수 솔루션 도입은 AI바우처·AX원스톱바우처를 함께 보세요.',
          '공개활용 부문은 최대 7,500만 원으로 한도가 다릅니다.',
          '예산·공고 시기는 2027 예산안 기준 예상치입니다.'
        ];
      },
      score: function (t, h, ints) {
        var lv = this.grade(t).level;
        var s = lv === 'good' ? 30 : lv === 'caution' ? 18 : 4;
        if (ints.indexOf('data') >= 0) s += 14;
        return s;
      }
    },

    cloud: {
      id: 'cloud', name: '중소기업 클라우드 보급',
      budget: '예산안 528억 원',
      scale: '지원 한도 공고 확인 필요',
      window: '수요기업 공고 4월 예상 (공급기업 모집 12.30~1.12)',
      burdenLabel: '자부담',
      burden: '비율 미공개 — 공고 확인',
      link: { label: 'NIPA 사업공고', url: 'https://www.nipa.kr/home/2-2' },
      interests: ['cloud'],
      grade: function (t) {
        switch (t) {
          case 'sme_small': return { level: 'caution', why: '"중소기업 등" 대상 사업으로, 소상공인 포함 여부는 공고문에서 확인해야 합니다.' };
          case 'sme': return { level: 'good', why: '중소기업 대상 클라우드(SaaS·인프라) 도입 지원 후보입니다.' };
          case 'mid': return { level: 'caution', why: '중견기업 포함 여부는 공고문에서 확인해야 합니다.' };
          case 'youth': return { level: 'good', why: '중소기업인 청년기업으로 신청을 검토할 수 있습니다.' };
          case 'pre': return { level: 'low', why: '사업자 등록 전에는 신청이 어려울 수 있습니다.' };
          default: return { level: 'good', why: '제조 중소기업도 클라우드 도입 지원을 검토할 수 있습니다.' };
        }
      },
      cautions: function () {
        return [
          '클라우드 서비스(SaaS·인프라) 도입이 대상이며, 자부담 비율·지원 한도는 아직 공개되지 않았습니다.',
          '예산·공고 시기는 2027 예산안 기준 예상치입니다.'
        ];
      },
      score: function (t, h, ints) {
        var lv = this.grade(t).level;
        var s = lv === 'good' ? 30 : lv === 'caution' ? 18 : 4;
        if (ints.indexOf('cloud') >= 0) s += 14;
        return s;
      }
    },

    ax: {
      id: 'ax', name: 'AX원스톱바우처',
      budget: '예산안 4,000억 원',
      scale: 'AI·데이터·클라우드 통합 지원 (규모·자부담 비율 공고 확인)',
      window: '수요기업 접수 4~5월 예상 (공급기업 모집 12.30~1.12 · 데이터 분야 12.29~1.11)',
      burdenLabel: '자부담',
      burden: '비율 미공개 — 공고 확인',
      link: { label: 'NIPA 사업공고', url: 'https://www.nipa.kr/home/2-2' },
      interests: ['ai', 'data', 'cloud'],
      grade: function (t) {
        switch (t) {
          case 'sme_small': return { level: 'caution', why: '중소기업 대상으로 보이나 소상공인 대상 여부·지원 규모는 공고문 확인이 필요합니다.' };
          case 'sme': return { level: 'good', why: '중소기업 AX 통합 지원 후보입니다(자부담 비율은 공고 확인).' };
          case 'mid': return { level: 'caution', why: '중견기업 포함 여부·자부담 비율은 공고문 확인이 필요합니다.' };
          case 'youth': return { level: 'good', why: '청년기업도 검토할 수 있는 후보입니다(세부 대상은 공고 확인).' };
          case 'pre': return { level: 'low', why: '예비창업 대상 여부가 아직 확인되지 않았습니다. 사업자 등록 후 검토하세요.' };
          default: return { level: 'good', why: '제조 중소기업의 AI 전환(AX) 통합 지원 후보입니다.' };
        }
      },
      cautions: function () {
        return [
          'AI·데이터·클라우드 등을 한 번에 지원하는 통합 방식으로, 세부 지원 범위와 자부담 비율은 아직 공개되지 않았습니다.',
          '접수 시기 4~5월은 예산안 기준 예상치입니다.'
        ];
      },
      score: function (t, h, ints) {
        var lv = this.grade(t).level;
        var s = lv === 'good' ? 30 : lv === 'caution' ? 18 : 4;
        var self = this;
        if (ints.some(function (x) { return self.interests.indexOf(x) >= 0; })) s += 12;
        return s;
      }
    },

    smart: {
      id: 'smart', name: '2027 스마트공장 구축지원',
      budget: '2027년 1,021개사',
      scale: '제조 중소·중견기업 · 최대 2억~12억 원',
      window: '2026.12.07 ~ 2027.01.06 17:00 접수 확정',
      burdenLabel: '자부담',
      burden: '비율 공고문 확인 필요',
      link: { label: '스마트공장 사업관리시스템', url: 'https://www.smart-factory.kr' },
      interests: ['smart'],
      grade: function (t) {
        if (t === 'mfg') return { level: 'good', why: '제조 중소·중견기업 대상 확정 공고입니다. 접수 마감이 2027.01.06 17:00으로 임박했습니다.' };
        if (t === 'pre') return { level: 'low', why: '사업자 등록이 필요하고 제조기업만 대상입니다.' };
        if (t === 'sme' || t === 'mid' || t === 'youth') return { level: 'low', why: '도입기업은 제조기업이어야 합니다. 제조 사업장이 있다면 기업 유형을 "제조공장"으로 바꿔 다시 진단하세요.' };
        return { level: 'low', why: '도입기업은 제조 중소·중견기업입니다. 제조 사업장이 있다면 "제조공장"을 선택하세요.' };
      },
      cautions: function () {
        return [
          '접수 마감 2027.01.06(수) 17:00 — 공고문은 마감 2~3일 전 제출을 권장합니다.',
          '정부일반형·제조AI특화·자율형공장·대중소상생형 AX선도모델 중 하나만 신청할 수 있습니다.'
        ];
      },
      score: function (t, h, ints) {
        var lv = this.grade(t).level;
        var s = lv === 'good' ? 34 : lv === 'caution' ? 18 : 4;
        if (ints.indexOf('smart') >= 0) s += 14;
        return s;
      }
    },

    youthv: {
      id: 'youthv', name: 'AI 청년창업기업 동반성장 바우처',
      budget: '예산안 800억 원',
      scale: '지원 규모·자부담 비율 공고 확인 필요',
      window: '공급기업 모집 12.30~1.12 · 수요기업 일정 미공개',
      burdenLabel: '자부담',
      burden: '비율 미공개 — 공고 확인',
      link: { label: 'NIPA 사업공고', url: 'https://www.nipa.kr/home/2-2' },
      interests: ['ai'],
      grade: function (t) {
        if (t === 'youth') return { level: 'good', why: '청년창업기업 대상으로 신청을 검토할 수 있습니다(대표 연령·업력 요건은 공고 확인).' };
        if (t === 'pre') return { level: 'caution', why: '청년 예비창업자도 요건을 충족하면 대상이 될 수 있습니다. 사업자 등록·업력 요건은 공고문 확인이 필요합니다.' };
        return { level: 'low', why: '청년창업기업 대상 사업입니다. 대표가 청년(만 39세 이하 등) 요건에 해당하지 않으면 신청이 어렵습니다.' };
      },
      cautions: function () {
        return ['예산안 기준 사업으로 수요기업 공고 일정·세부 자격이 아직 공개되지 않았습니다.'];
      },
      score: function (t, h, ints) {
        var lv = this.grade(t).level;
        var s = lv === 'good' ? 26 : lv === 'caution' ? 16 : 2;
        if (ints.indexOf('ai') >= 0) s += 10;
        return s;
      }
    }
  };

  var CALC_PROGRAMS = ['ai', 'data', 'ax', 'cloud', 'smart'];

  function extraPrograms(t) {
    var modoo = {
      name: '모두의 창업',
      budget: '2027년 2만 명으로 확대 (1.5만→2만)',
      window: '2~3월 모집 공고 예상',
      desc: t === 'youth'
        ? '예비창업자·이종창업 기창업자 대상 창업 지원 프로그램(바우처 아님). 2027년 모집 규모가 2만 명으로 확대됩니다.'
        : '예비창업자 대상 창업 지원 프로그램(바우처 아님). 2027년 모집 규모가 2만 명으로 확대됩니다.',
      link: { label: 'K-Startup', url: 'https://www.k-startup.go.kr' }
    };
    if (t === 'pre' || t === 'youth') return [modoo];
    return [];
  }

  /* ============================================================
   * 2. state
   * ============================================================ */
  function defaultState() {
    return {
      tab: 'quiz',
      theme: 'light',
      quiz: { type: null, history: null, interests: [] },
      calc: { program: 'ai', dataMode: 'general', grant: 50000000, ratio: null, ratioAuto: true, inkind: 0 },
      draft: { program: 'ai', company: '', industry: '', pain: '', ai: '', time: '', cost: '' }
    };
  }

  var state = defaultState();

  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (!s || typeof s !== 'object') return;
      var d = defaultState();
      state.tab = typeof s.tab === 'string' ? s.tab : d.tab;
      state.theme = s.theme === 'dark' ? 'dark' : 'light';
      if (s.quiz) {
        state.quiz.type = TYPE_LABEL[s.quiz.type] ? s.quiz.type : null;
        state.quiz.history = HISTORY_LABEL[s.quiz.history] ? s.quiz.history : null;
        state.quiz.interests = Array.isArray(s.quiz.interests) ? s.quiz.interests.filter(function (x) { return INTEREST_LABEL[x]; }) : [];
      }
      if (s.calc) {
        state.calc.program = PROGRAMS[s.calc.program] && CALC_PROGRAMS.indexOf(s.calc.program) >= 0 ? s.calc.program : 'ai';
        state.calc.dataMode = s.calc.dataMode === 'open' ? 'open' : 'general';
        state.calc.grant = typeof s.calc.grant === 'number' && s.calc.grant >= 0 ? Math.min(s.calc.grant, 999999999999) : d.calc.grant;
        state.calc.ratio = (typeof s.calc.ratio === 'number' && isFinite(s.calc.ratio)) ? Math.min(100, Math.max(0, s.calc.ratio)) : null;
        state.calc.ratioAuto = s.calc.ratioAuto !== false;
        state.calc.inkind = typeof s.calc.inkind === 'number' ? Math.min(50, Math.max(0, s.calc.inkind)) : 0;
      }
      if (s.draft) {
        ['program', 'company', 'industry', 'pain', 'ai', 'time', 'cost'].forEach(function (k) {
          if (typeof s.draft[k] === 'string') state.draft[k] = s.draft[k];
        });
        if (CALC_PROGRAMS.indexOf(state.draft.program) < 0) state.draft.program = 'ai';
      }
      if (['quiz', 'calc', 'timeline', 'draft', 'about'].indexOf(state.tab) < 0) state.tab = 'quiz';
    } catch (e) { /* 저장소를 쓸 수 없으면 기본값으로 동작 */ }
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }

  /* ============================================================
   * 3. toast + theme + tabs
   * ============================================================ */
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2400);
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    var btn = $('#themeToggle');
    var dark = state.theme === 'dark';
    btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    btn.setAttribute('aria-label', dark ? '라이트 모드로 전환' : '다크 모드로 전환');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0B1220' : '#F6F8FA');
  }

  var TABS = ['quiz', 'calc', 'timeline', 'draft', 'about'];
  function setTab(tab, opts) {
    opts = opts || {};
    if (TABS.indexOf(tab) < 0) tab = 'quiz';
    state.tab = tab;
    $$('.tab').forEach(function (b) {
      var on = b.dataset.tab === tab;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    $$('.panel').forEach(function (p) { p.hidden = p.id !== 'panel-' + tab; });
    if (tab === 'calc') renderCalc();
    if (tab === 'timeline') renderTimeline();
    if (tab === 'draft') renderDraft();
    if (!opts.noScroll) {
      var panel = $('#panel-' + tab);
      if (panel) panel.scrollIntoView({ behavior: opts.instant ? 'auto' : 'smooth', block: 'start' });
    }
    save();
  }

  /* ============================================================
   * 4. quiz
   * ============================================================ */
  function makeChoice(value, title, sub, selected, role) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'choice' + (selected ? ' is-on' : '');
    b.dataset.value = value;
    if (role === 'radio') {
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', selected ? 'true' : 'false');
    } else {
      b.setAttribute('aria-pressed', selected ? 'true' : 'false');
    }
    var t = document.createElement('span');
    t.className = 'choice-title';
    t.textContent = title;
    var s = document.createElement('span');
    s.className = 'choice-sub';
    s.textContent = sub;
    var tick = document.createElement('span');
    tick.className = 'tick';
    tick.setAttribute('aria-hidden', 'true');
    tick.textContent = '✓';
    b.appendChild(t); b.appendChild(s); b.appendChild(tick);
    return b;
  }

  function renderQuizChoices() {
    var q = state.quiz;
    var typeBox = $('#qType');
    typeBox.innerHTML = '';
    TYPES.forEach(function (t) { typeBox.appendChild(makeChoice(t.id, t.label, t.sub, q.type === t.id, 'radio')); });

    var hisBox = $('#qHistory');
    hisBox.innerHTML = '';
    HISTORY.forEach(function (h) { hisBox.appendChild(makeChoice(h.id, h.label, h.sub, q.history === h.id, 'radio')); });

    var intBox = $('#qInterest');
    intBox.innerHTML = '';
    INTERESTS.forEach(function (i) { intBox.appendChild(makeChoice(i.id, i.label, i.sub, q.interests.indexOf(i.id) >= 0, null)); });
  }

  function emptyQuizHTML() {
    return '<div class="card empty-card">' +
      '<div class="empty-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg></div>' +
      '<h3>1분이면 끝납니다</h3>' +
      '<p>기업 유형과 최근 5년 AI바우처 수혜 이력만 고르면, 2027 예산안 기준 추천 바우처 Top 3와 예상 자격·주의사항이 바로 나옵니다.</p>' +
      '<ul class="empty-steps">' +
        '<li><b>1</b>기업 유형 선택</li>' +
        '<li><b>2</b>최근 5년 AI바우처 수혜 이력 선택</li>' +
        '<li><b>3</b>관심 영역 선택 (선택사항)</li>' +
      '</ul>' +
      '<p class="disclaimer">※ 결과는 2027 예산안·2026 공고 기준 예상 진단이며, 최종 자격은 공고문으로 확인하세요.</p>' +
    '</div>';
  }

  function recCard(r, rank) {
    var p = r.p, g = r.g, lv = LEVEL[g.level];
    var cautions = r.cautions || [];
    var html = '<article class="rec rec-' + g.level + '">' +
      '<div class="rec-top">' +
        '<span class="rec-rank num" aria-label="추천 순위 ' + rank + '">' + rank + '</span>' +
        '<div class="rec-main">' +
          '<div class="rec-title-row"><h3>' + esc(p.name) + '</h3><span class="lvl lvl-' + g.level + '">' + lv.label + '</span></div>' +
          '<p class="rec-sub">' + esc(p.scale) + '</p>' +
        '</div>' +
      '</div>' +
      '<p class="rec-why"><span class="ic ok" aria-hidden="true">✓</span><span>' + esc(g.why) + '</span></p>' +
      '<dl class="rec-meta">' +
        '<div><dt>예산(안)</dt><dd>' + esc(p.budget) + '</dd></div>' +
        '<div><dt>예상 일정</dt><dd>' + esc(p.window) + '</dd></div>' +
        '<div><dt>' + esc(p.burdenLabel) + '</dt><dd>' + esc(p.burden) + '</dd></div>' +
      '</dl>' +
      (cautions.length ? '<ul class="rec-cautions">' + cautions.map(function (c) {
        return '<li><span class="ic warn" aria-hidden="true">!</span><span>' + esc(c) + '</span></li>';
      }).join('') + '</ul>' : '') +
      '<div class="rec-actions">' +
        '<button type="button" class="btn primary small" data-calc="' + p.id + '">자부담 계산해보기 →</button>' +
        '<a class="btn outline small" href="' + esc(p.link.url) + '" target="_blank" rel="noopener noreferrer">' + esc(p.link.label) + ' ↗</a>' +
      '</div>' +
    '</article>';
    return html;
  }

  function extraCard(e) {
    return '<article class="rec extra">' +
      '<div class="rec-top">' +
        '<span class="rec-rank" aria-hidden="true">＋</span>' +
        '<div class="rec-main">' +
          '<div class="rec-title-row"><h3>' + esc(e.name) + '</h3><span class="lvl lvl-good">함께 보면 좋은 프로그램</span></div>' +
          '<p class="rec-sub">' + esc(e.window) + ' · ' + esc(e.budget) + '</p>' +
        '</div>' +
      '</div>' +
      '<p class="rec-why"><span class="ic ok" aria-hidden="true">✓</span><span>' + esc(e.desc) + '</span></p>' +
      '<div class="rec-actions">' +
        '<a class="btn outline small" href="' + esc(e.link.url) + '" target="_blank" rel="noopener noreferrer">' + esc(e.link.label) + ' ↗</a>' +
      '</div>' +
    '</article>';
  }

  var lastResultShown = false;

  function renderQuizResult(opts) {
    opts = opts || {};
    var q = state.quiz;
    var box = $('#quizResult');
    if (!q.type || !q.history) {
      box.innerHTML = emptyQuizHTML();
      lastResultShown = false;
      return;
    }

    var ranked = ORDER.map(function (id) {
      var p = PROGRAMS[id];
      return {
        p: p,
        g: p.grade(q.type, q.history),
        cautions: p.cautions(q.type, q.history),
        score: p.score(q.type, q.history, q.interests)
      };
    }).sort(function (a, b) {
      return b.score - a.score || ORDER.indexOf(a.p.id) - ORDER.indexOf(b.p.id);
    });

    var top = ranked.slice(0, 3);
    var extras = extraPrograms(q.type);

    var interestText = q.interests.length
      ? '관심 영역: ' + q.interests.map(function (x) { return INTEREST_LABEL[x]; }).join(' · ')
      : '관심 영역 미선택 — 기업 유형·수혜 이력 기준';

    var html = '<div class="rec-head">' +
      '<span class="rec-eyebrow">2027 예산안 · 2026 공고 기준 예상</span>' +
      '<h2>' + esc(TYPE_LABEL[q.type]) + ' 기준 추천 바우처 Top 3</h2>' +
      '<p class="hint">' + esc(interestText) + '</p>' +
    '</div>';

    if (q.history !== 'none') {
      var hText = q.history === 'unknown' ? '확인 필요' : (q.history === 'once' ? '1회' : '2회 이상');
      html += '<div class="notice warn"><span class="ic warn" aria-hidden="true">!</span><p>최근 5년 AI바우처 수혜 이력이 "' + hText + '"로 선택되었습니다. AI바우처 재수혜·중복지원 제한을 공고문에서 반드시 확인하세요.</p></div>';
    }

    top.forEach(function (r, i) { html += recCard(r, i + 1); });
    extras.forEach(function (e) { html += extraCard(e); });

    html += '<p class="disclaimer">※ 위 결과는 2027 예산안·2026 공고 기준 예상 진단으로 지원 자격을 보장하지 않습니다. 최종 자격·일정·자부담은 2027년 각 사업 공고문에서 확인하세요.</p>';

    box.innerHTML = html;

    $$('[data-calc]', box).forEach(function (btn) {
      btn.addEventListener('click', function () { gotoCalc(btn.dataset.calc); });
    });

    if (!lastResultShown && opts.autoScroll && window.innerWidth < 980) {
      box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    lastResultShown = true;
  }

  function onQuizPick(type, value) {
    var q = state.quiz;
    if (type === 'type') {
      setType(value);
      renderQuizResult({ autoScroll: true });
    } else if (type === 'history') {
      q.history = value;
      renderQuizChoices();
      renderQuizResult({ autoScroll: true });
    } else if (type === 'interest') {
      var idx = q.interests.indexOf(value);
      if (idx >= 0) q.interests.splice(idx, 1); else q.interests.push(value);
      renderQuizChoices();
      renderQuizResult();
    }
    save();
  }

  /* ============================================================
   * 5. shared type + calculator
   * ============================================================ */
  function autoRatio(program, type) {
    if (program === 'ai') {
      if (!type) return null;
      if (type === 'mid') return 30;
      if (type === 'youth') return 10;
      return 20;
    }
    if (program === 'data') {
      if (type === 'youth') return 10;
      if (type === 'sme' || type === 'mfg' || type === 'sme_small') return 25;
      return null;
    }
    return null;
  }

  function ratioHint(program, type) {
    if (program === 'ai') {
      if (!type) return '기업 유형을 선택하면 자부담 비율이 자동으로 채워집니다.';
      if (type === 'mid') return 'AI바우처 중견기업 자부담 30% — 정부출연금 대비 기준.';
      if (type === 'youth') return 'AI바우처 청년기업 자부담 10% — 정부출연금 대비 기준.';
      if (type === 'pre') return '예비창업은 사업자 등록 후 중소기업 20% 기준을 가정했습니다.';
      if (type === 'sme_small') return '소상공인은 중소기업 20% 기준을 가정했습니다(공고 확인).';
      return 'AI바우처 중소기업 자부담 20% — 정부출연금 대비 기준.';
    }
    if (program === 'data') {
      if (!type) return '기업 유형을 선택하면 자부담 비율이 자동으로 채워집니다.';
      if (type === 'youth') return '데이터바우처 청년 10% — 정부출연금 대비 기준.';
      if (type === 'sme_small') return '데이터바우처 중소 25% 가정 — 영세기업이면 10%까지 낮출 수 있습니다(공고 확인).';
      if (type === 'sme' || type === 'mfg') return '데이터바우처 중소기업 25% — 정부출연금 대비 기준.';
      return '데이터바우처의 중견·예비창업 자부담 비율은 이 자료에 없습니다. 공고문을 확인해 직접 입력하세요.';
    }
    return '이 사업의 자부담 비율은 본 자료에 공개되지 않았습니다. 공고문을 확인해 직접 입력하세요.';
  }

  function capFor(program, dataMode) {
    if (program === 'ai') return 200000000;
    if (program === 'data') return dataMode === 'open' ? 75000000 : 45000000;
    return null;
  }

  function setType(type) {
    state.quiz.type = type;
    var wasAuto = state.calc.ratioAuto;
    var ar = autoRatio(state.calc.program, type);
    if (ar !== null) {
      state.calc.ratio = ar;
      state.calc.ratioAuto = true;
    } else if (wasAuto) {
      state.calc.ratio = null;
      state.calc.ratioAuto = true;
    }
    renderQuizChoices();
    renderCalc();
    save();
  }

  function setCalcProgram(program) {
    var wasAuto = state.calc.ratioAuto;
    state.calc.program = program;
    var ar = autoRatio(program, state.quiz.type);
    if (ar !== null) {
      state.calc.ratio = ar;
      state.calc.ratioAuto = true;
    } else if (wasAuto) {
      state.calc.ratio = null;
      state.calc.ratioAuto = true;
    }
    renderCalc();
    save();
  }

  function gotoCalc(programId) {
    if (PROGRAMS[programId] && CALC_PROGRAMS.indexOf(programId) >= 0) {
      state.calc.program = programId;
      var ar = autoRatio(programId, state.quiz.type);
      if (ar !== null) { state.calc.ratio = ar; state.calc.ratioAuto = true; }
      else if (state.calc.ratioAuto) { state.calc.ratio = null; }
    }
    renderCalc();
    setTab('calc');
  }

  function renderCalc() {
    var c = state.calc;
    var t = state.quiz.type;
    var p = PROGRAMS[c.program];

    $$('#calcProgram .seg-btn').forEach(function (b) {
      var on = b.dataset.program === c.program;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    $('#dataModeWrap').hidden = c.program !== 'data';
    $$('#calcDataMode .seg-btn').forEach(function (b) {
      var on = b.dataset.mode === c.dataMode;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    $$('#calcType .seg-btn').forEach(function (b) {
      var on = b.dataset.type === t;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });

    $('#progMeta').textContent = p.budget + ' · ' + p.scale;

    var gi = $('#grantInput');
    if (document.activeElement !== gi) gi.value = c.grant ? fmtInt(c.grant) : '';
    $$('#grantChips .chip').forEach(function (ch) {
      ch.classList.toggle('is-on', parseInt(ch.dataset.amt, 10) === c.grant);
    });

    var cap = capFor(c.program, c.dataMode);
    if (cap) {
      $('#grantHint').textContent = '2027 예산안·2026 공고 기준 최대 한도: ' + fmtKor(cap) +
        (c.program === 'data' ? (c.dataMode === 'open' ? ' (공개활용형)' : ' (일반형)') : ' (과제당)');
    } else {
      $('#grantHint').textContent = '최대 한도는 공고문에서 확인하세요.';
    }

    var ri = $('#ratioInput');
    if (document.activeElement !== ri) ri.value = (c.ratio === null || c.ratio === undefined) ? '' : c.ratio;
    var note = ratioHint(c.program, t);
    if (c.ratioAuto === false && c.ratio !== null) note += ' · 직접 입력값';
    $('#ratioNote').textContent = note;

    $('#inkindRange').value = c.inkind;
    $('#inkindOut').textContent = c.inkind + '%';

    var G = Math.max(0, c.grant || 0);
    var hasRatio = c.ratio !== null && c.ratio !== undefined && c.ratio !== '' && isFinite(c.ratio);
    var r = hasRatio ? Math.min(100, Math.max(0, c.ratio)) / 100 : 0;
    var self = G * r;
    var total = G + self;
    var inkind = self * (c.inkind / 100);
    var cash = self - inkind;
    var sol = total * 0.6;
    var other = total - sol;

    function setText(id, v) { $(id).textContent = v; }

    if (hasRatio && total > 0) {
      setText('#calcTotal', fmtInt(total));
      setText('#calcTotalKor', fmtKor(total));
      setText('#calcGov', fmtWon(G)); setText('#calcGovKor', fmtKor(G));
      setText('#calcSelf', fmtWon(self)); setText('#calcSelfKor', fmtKor(self));
      setText('#calcCash', fmtWon(cash)); setText('#calcCashKor', fmtKor(cash) + ' · 자부담의 ' + (100 - c.inkind) + '%');
      setText('#calcInkind', fmtWon(inkind));
      setText('#calcInkindKor', c.inkind ? fmtKor(inkind) + ' · 자부담의 ' + c.inkind + '%' : '현물 미반영(전액 현금)');
      setText('#calcSol', fmtWon(sol)); setText('#calcSolKor', fmtKor(sol) + ' · 총사업비의 60%');
      setText('#calcOther', fmtWon(other)); setText('#calcOtherKor', fmtKor(other) + ' · 총사업비의 40%');

      var govW = (G / total) * 100;
      var selfW = (self / total) * 100;
      $('#bar1Gov').style.width = govW + '%';
      $('#bar1Self').style.width = selfW + '%';
      $('#bar1Label').textContent = '정부 ' + pct1(govW) + ' · 민간 ' + pct1(selfW);
    } else {
      setText('#calcTotal', G > 0 ? '—' : '0');
      setText('#calcTotalKor', G > 0 ? '자부담 비율을 입력하면 계산됩니다' : '정부출연금을 입력하세요');
      setText('#calcGov', fmtWon(G)); setText('#calcGovKor', fmtKor(G));
      setText('#calcSelf', '—'); setText('#calcSelfKor', '자부담 비율 입력 필요');
      setText('#calcCash', '—'); setText('#calcCashKor', '');
      setText('#calcInkind', '—'); setText('#calcInkindKor', '');
      setText('#calcSol', '—'); setText('#calcSolKor', '');
      setText('#calcOther', '—'); setText('#calcOtherKor', '');
      $('#bar1Gov').style.width = G > 0 ? '100%' : '0%';
      $('#bar1Self').style.width = '0%';
      $('#bar1Label').textContent = '자부담 비율 입력 필요';
    }

    var warns = [];
    if (!hasRatio) {
      warns.push({ k: 'info', text: '자부담 비율을 입력하면 민간부담·최소 현금 자부담·총사업비가 계산됩니다.' + (t ? '' : ' 기업 유형을 선택하면 자동으로 채워집니다.') });
    }
    if (cap && G > cap) {
      warns.push({ k: 'warn', text: '희망 정부출연금이 최대 한도(' + fmtKor(cap) + ')를 넘습니다. 한도 이내로 조정해 보세요. 한도는 2027 예산안·2026 공고 기준 예상입니다.' });
    }
    if (cap && G === cap && G > 0) {
      warns.push({ k: 'info', text: '최대 한도(' + fmtKor(cap) + ')에 맞췄습니다. 실제 한도는 2027 공고문에서 확인하세요.' });
    }
    if (c.program === 'smart' && t && t !== 'mfg') {
      warns.push({ k: 'warn', text: '스마트공장은 제조 중소·중견기업만 신청할 수 있습니다. 제조 사업장이 있으면 기업 유형을 "제조공장"으로 바꿔 보세요.' });
    }
    if (c.program === 'smart' && !t) {
      warns.push({ k: 'info', text: '스마트공장은 제조 중소·중견기업만 신청할 수 있습니다.' });
    }
    if (c.inkind > 0 && hasRatio) {
      warns.push({ k: 'info', text: '현물을 자부담의 ' + c.inkind + '% 반영했습니다. 현물 인정 한도·증빙 요건은 공고문에서 확인하세요.' });
    }
    if (['cloud', 'ax', 'smart'].indexOf(c.program) >= 0) {
      warns.push({ k: 'info', text: '이 사업은 자부담 비율·지원 한도가 아직 공개되지 않아 예상 계산입니다. 공고문의 비율을 직접 입력해 보세요.' });
    }

    $('#calcWarnings').innerHTML = warns.map(function (w) {
      return '<div class="notice ' + w.k + '"><span class="ic ' + (w.k === 'warn' ? 'warn' : 'ok') + '" aria-hidden="true">' + (w.k === 'warn' ? '!' : 'i') + '</span><p>' + esc(w.text) + '</p></div>';
    }).join('');
  }

  /* ============================================================
   * 6. timeline
   * ============================================================ */
  var LIVE_ITEMS = [
    {
      id: 'smart',
      start: '2026-12-07T00:00:00+09:00',
      end: '2027-01-06T17:00:00+09:00',
      month: '1월',
      tag: '수요기업 접수',
      title: '2027 스마트공장 구축지원사업 접수',
      org: '중소벤처기업부 · 스마트공장 사업관리시스템',
      period: '2026.12.07 ~ 2027.01.06 17:00',
      desc: '제조 중소·중견기업 1,021개사 · 최대 2억~12억 원. 정부일반형·제조AI특화·자율형공장·대중소상생형 AX선도모델 중 하나만 신청할 수 있습니다.',
      link: { label: '스마트공장 사업관리시스템', url: 'https://www.smart-factory.kr' }
    },
    {
      id: 'kdata',
      start: '2026-12-29T00:00:00+09:00',
      end: '2027-01-11T17:00:00+09:00',
      month: '1월',
      tag: '공급기업 모집',
      title: '2027 데이터바우처 · AX원스톱바우처(데이터 분야) 공급기업 모집',
      org: '과학기술정보통신부 · 한국데이터산업진흥원',
      period: '2026.12.29 ~ 2027.01.11 17:00',
      desc: '솔루션을 제공하는 공급기업 대상 공고입니다(수요기업 아님). 데이터사업자 신고를 마친 기업·기관이 대상입니다.',
      link: { label: '데이터바우처 사업관리시스템', url: 'https://kdata.or.kr/pms' }
    },
    {
      id: 'nipa',
      start: '2026-12-30T00:00:00+09:00',
      end: '2027-01-12T17:00:00+09:00',
      month: '1월',
      tag: '공급기업 모집',
      title: '2027 AI바우처 · AX원스톱 · AI 청년창업기업 동반성장 · 중소기업 클라우드 공급기업 모집',
      org: '정보통신산업진흥원(NIPA)',
      period: '2026.12.30 ~ 2027.01.12 17:00',
      desc: '공급기업(솔루션 제공사) 모집 공고입니다. 수요기업 공고는 이어서 열릴 예정이며, 공급기업 POOL에 등록된 기업과 매칭됩니다.',
      link: { label: 'NIPA 사업공고', url: 'https://www.nipa.kr/home/2-2' }
    },
    {
      id: 'modoo',
      start: '2026-12-17T11:00:00+09:00',
      end: '2027-01-14T16:00:00+09:00',
      month: '1월',
      tag: '기관 대상',
      title: '2027 모두의 창업 — 멘토기관 모집',
      org: '중소벤처기업부 · 창업진흥원',
      period: '2026.12.17 ~ 2027.01.14 16:00',
      desc: '창업자를 보육할 기관(대학·민간기관 등) 대상 공고입니다. 예비창업자의 도전자 모집은 별도 공고(2~3월 예상)로 열립니다.',
      link: { label: 'K-Startup', url: 'https://www.k-startup.go.kr' }
    }
  ];

  var SOON_ITEMS = [
    {
      month: '2·3월', period: '2027.02 ~ 03 (예상)',
      title: 'AI바우처 수요기업 공고',
      org: '정보통신산업진흥원(NIPA)',
      desc: '과제당 최대 2억 원 · 공급기업 POOL 매칭 · 자부담 중소 20% · 중견 30% · 청년 10% (예산안 기준)',
      link: { label: 'NIPA 사업공고', url: 'https://www.nipa.kr/home/2-2' }
    },
    {
      month: '2·3월', period: '2027.02 ~ 03 (예상)',
      title: '데이터바우처 수요기업 공고',
      org: '한국데이터산업진흥원',
      desc: '일반 최대 4,500만 원 · 공개활용 최대 7,500만 원 · 자부담 중소 25% · 영세/청년 10% (예산안 기준)',
      link: { label: '데이터바우처 사업관리시스템', url: 'https://kdata.or.kr/pms' }
    },
    {
      month: '2·3월', period: '2027.02 ~ 03 (예상)',
      title: '모두의 창업 모집 공고',
      org: '중소벤처기업부',
      desc: '2027년 1.5만 → 2만 명으로 확대. 예비창업자·이종창업 기창업자 대상(세부 자격은 공고 기준)',
      link: { label: 'K-Startup', url: 'https://www.k-startup.go.kr' }
    },
    {
      month: '4월', period: '2027.04 (예상)',
      title: '중소기업 클라우드 보급 수요기업 공고',
      org: '정보통신산업진흥원(NIPA)',
      desc: '예산안 528억 원 · 중소기업 클라우드(SaaS·인프라) 도입 지원',
      link: { label: 'NIPA 사업공고', url: 'https://www.nipa.kr/home/2-2' }
    },
    {
      month: '4·5월', period: '2027.04 ~ 05 (예상)',
      title: 'AX원스톱바우처 접수',
      org: '과학기술정보통신부 · NIPA (데이터 분야 KODATA)',
      desc: '예산안 4,000억 원 · AI·데이터·클라우드 통합 지원(지원 규모·자부담 비율은 공고 확인)',
      link: { label: 'NIPA 사업공고', url: 'https://www.nipa.kr/home/2-2' }
    },
    {
      month: '연중', period: '2027년 중 (일정 미공개)',
      title: 'AI 청년창업기업 동반성장 바우처',
      org: '정보통신산업진흥원(NIPA)',
      desc: '예산안 800억 원 · 청년창업기업 대상 · 공급기업 모집은 12.30~1.12 진행 중',
      link: { label: 'NIPA 사업공고', url: 'https://www.nipa.kr/home/2-2' }
    }
  ];

  function ddayInfo(startIso, endIso) {
    var now = new Date();
    var start = new Date(startIso), end = new Date(endIso);
    if (now < start) {
      var ds = Math.ceil((start - now) / 86400000);
      return { state: 'upcoming', label: '시작 D-' + ds };
    }
    if (now > end) return { state: 'closed', label: '마감' };
    var d = Math.ceil((end - now) / 86400000);
    return { state: 'open', label: d <= 0 ? '오늘 마감' : 'D-' + d };
  }

  function renderTimeline() {
    var liveSorted = LIVE_ITEMS.slice().sort(function (a, b) { return new Date(a.end) - new Date(b.end); });

    $('#tlLive').innerHTML = liveSorted.map(function (it) {
      var d = ddayInfo(it.start, it.end);
      var urgent = false;
      if (d.state === 'open') {
        var num = parseInt(d.label.replace(/[^0-9]/g, ''), 10);
        urgent = isNaN(num) || num <= 7;
      }
      var stateLabel = d.state === 'open' ? '접수 중' : d.state === 'closed' ? '마감' : '예정';
      var badgeCls = d.state === 'open' ? 'live' : d.state === 'closed' ? 'closed' : 'conf';
      return '<li class="tl-item ' + d.state + (d.state === 'open' ? ' live' : '') + '">' +
        '<div class="tl-when">' +
          '<span class="tl-month">' + esc(it.month) + '</span>' +
          '<span class="tl-dday num ' + (urgent ? 'urgent' : d.state === 'open' ? 'open' : '') + '">' + esc(d.label) + '</span>' +
        '</div>' +
        '<div class="tl-card">' +
          '<div class="tl-badges">' +
            '<span class="badge ' + badgeCls + '">' + stateLabel + '</span>' +
            '<span class="badge conf">확정 공고</span>' +
            '<span class="badge tag">' + esc(it.tag) + '</span>' +
          '</div>' +
          '<h3>' + esc(it.title) + '</h3>' +
          '<p class="tl-org">' + esc(it.org) + '</p>' +
          '<p class="tl-period num">' + esc(it.period) + '</p>' +
          '<p class="tl-desc">' + esc(it.desc) + '</p>' +
          '<a class="tl-link" href="' + esc(it.link.url) + '" target="_blank" rel="noopener noreferrer">' + esc(it.link.label) + ' ↗</a>' +
        '</div>' +
      '</li>';
    }).join('');

    $('#tlSoon').innerHTML = SOON_ITEMS.map(function (it) {
      return '<li class="tl-item upcoming">' +
        '<div class="tl-when">' +
          '<span class="tl-month">' + esc(it.month) + '</span>' +
          '<span class="tl-dday num">예상</span>' +
        '</div>' +
        '<div class="tl-card">' +
          '<div class="tl-badges">' +
            '<span class="badge est">예상</span>' +
            '<span class="badge tag">수요기업</span>' +
          '</div>' +
          '<h3>' + esc(it.title) + '</h3>' +
          '<p class="tl-org">' + esc(it.org) + '</p>' +
          '<p class="tl-period num">' + esc(it.period) + '</p>' +
          '<p class="tl-desc">' + esc(it.desc) + '</p>' +
          '<a class="tl-link" href="' + esc(it.link.url) + '" target="_blank" rel="noopener noreferrer">' + esc(it.link.label) + ' ↗</a>' +
        '</div>' +
      '</li>';
    }).join('');

    $('#tlBase').textContent = fmtTodayKor();

    var sf = LIVE_ITEMS.filter(function (x) { return x.id === 'smart'; })[0];
    if (sf) {
      var sd = ddayInfo(sf.start, sf.end);
      var heroEl = $('#heroDday');
      heroEl.textContent = sd.label;
      heroEl.classList.toggle('hot', sd.state === 'open');
    }
  }

  /* ============================================================
   * 7. draft generator
   * ============================================================ */
  function buildDraft() {
    var d = state.draft;
    var P = PROGRAMS[d.program] || PROGRAMS.ai;
    var company = (d.company || '').trim() || '[기업명]';
    var industry = (d.industry || '').trim() || '[업종]';
    var pain = (d.pain || '').trim() || '[현재 불편 업무]';
    var ai = (d.ai || '').trim() || '[도입 희망 AI]';
    var time = (d.time || '').trim() || '[시간 절감]';
    var cost = (d.cost || '').trim() || '[비용 절감]';
    var rule = '━━━━━━━━━━━━━━━━━━━━━━━━';
    var L = [];

    L.push('▶ 2027 ' + P.name + ' 사업계획서 초안 (1장 요약)');
    L.push('※ 2027 예산안·2026 공고 기준 예상 초안입니다. 실제 공고문의 서식·평가기준에 맞춰 보완하세요.');
    L.push('작성일: ' + fmtTodayKor());
    L.push('');
    L.push(rule);
    L.push('1. 사업 목표  (왜 이 사업을 하는가)');
    L.push(rule);
    L.push('· 기업명: ' + company);
    L.push('· 업종: ' + industry);
    L.push('· 현재 불편(문제): ' + pain);
    L.push('· 도입 희망 AI: ' + ai);
    L.push('· 목표: "' + pain + '" 업무에 "' + ai + '"를 도입해, 반복 업무는 AI가 처리하고 사람은 판단과 고객 응대에 집중하는 구조로 전환합니다.');
    L.push('· 정량 목표: 업무 시간 ' + time + ' 절감, 비용 ' + cost + ' 절감을 도입 1년 내 달성합니다.');
    L.push('');
    L.push(rule);
    L.push('2. 추진 계획  (일정·방법)');
    L.push(rule);
    L.push('· 1단계 — 진단·설계 (1~2개월): "' + pain + '" 업무의 절차·데이터·병목을 정리하고 요구사항 정의서를 작성합니다.');
    L.push('· 2단계 — 공급기업 매칭·구축 (2~4개월): ' + P.name + ' 공급기업 POOL에서 "' + ai + '" 구축 실적이 있는 공급기업과 매칭해 시범 적용 후 전사로 확대합니다.');
    L.push('· 3단계 — 검증·정착 (1~2개월): 도입 전후 처리 시간·오류율을 비교해 효과를 검증하고, 내부 매뉴얼과 교육으로 정착시킵니다.');
    L.push('· 일정: 2027년 상반기 착수 → 2027년 하반기 구축 완료 및 성과 보고');
    L.push('');
    L.push(rule);
    L.push('3. 기대 효과  (정량·정성)');
    L.push(rule);
    L.push('· 정량: 업무 시간 ' + time + ' 절감, 비용 ' + cost + ' 절감, 처리 오류·재작업 감소');
    L.push('· 정성: 담당자 업무 부담 완화, 고객 응대 속도 향상, 데이터 기반 의사결정');
    L.push('· 확산: 검증된 "' + ai + '" 활용을 ' + industry + ' 분야 거래처·협력사로 확대');
    L.push('');
    L.push(rule);
    L.push('4. 수요기업 역량  (도입 의지·수행 능력)');
    L.push(rule);
    L.push('· 대표와 실무자가 직접 참여해 요구사항을 정의하고, 도입 후 내부 운영을 맡을 담당자를 지정합니다.');
    L.push('· 현재 "' + pain + '" 업무의 기초 자료(문서·데이터)를 보유하고 있어 시범 적용이 가능합니다.');
    L.push('· 자부담(현금) 확보 계획과 목표 달성 의지를 보유하고 있으며, 공급기업과 정기 점검 체계를 운영합니다.');
    L.push('');
    L.push(rule);
    L.push('5. 공급기업 역량  (공급·유지보수)');
    L.push(rule);
    L.push('· ' + P.name + ' 공급기업 POOL에 등록된 기업 중 "' + ai + '" 구축 실적과 전문 인력을 보유한 공급기업과 매칭합니다.');
    L.push('· ' + industry + ' 분야 구축 레퍼런스, 상용 솔루션 보유 여부, 구축 후 유지보수·교육 지원 계획을 확인합니다.');
    L.push('· (공급기업과 협의 후 기재) 수행 인력 구성, 일정 준수 계획, 산출물·성과 지표');
    L.push('');
    L.push('───────────────────────');
    L.push('[평가항목 5가지 자가 점검]');
    L.push('□ 1. 목표 — 문제와 목표가 수치로 구체적인가');
    L.push('□ 2. 계획 — 일정·단계·역할이 현실적인가');
    L.push('□ 3. 효과 — 기대효과가 정량화되어 있는가');
    L.push('□ 4. 수요역량 — 우리 기업이 직접 수행·운영할 수 있는가');
    L.push('□ 5. 공급역량 — 공급기업의 실적·전문성·유지보수 계획이 있는가');
    L.push('');
    L.push('※ 본 초안은 브라우저에서만 생성되며 어디에도 전송되지 않습니다. 실제 공고문 양식에 맞춰 보완하세요.');

    return L.join('\n');
  }

  function syncDraftInputs() {
    var d = state.draft;
    $('#draftProgram').value = CALC_PROGRAMS.indexOf(d.program) >= 0 ? d.program : 'ai';
    $('#draftCompany').value = d.company || '';
    $('#draftIndustry').value = d.industry || '';
    $('#draftPain').value = d.pain || '';
    $('#draftAi').value = d.ai || '';
    $('#draftTime').value = d.time || '';
    $('#draftCost').value = d.cost || '';
  }

  function renderDraft() {
    var text = buildDraft();
    var out = $('#draftOutput');
    out.value = text;
    $('#draftCount').textContent = '약 ' + fmtInt(text.length) + '자 · A4 1장 내외';
  }

  function copyDraft() {
    var ta = $('#draftOutput');
    var text = ta.value;
    var done = function (ok) {
      if (ok) toast('초안을 복사했습니다');
      else {
        ta.focus();
        ta.select();
        try { ta.setSelectionRange(0, text.length); } catch (e) {}
        toast('자동 복사가 막혔습니다 — 선택된 텍스트를 길게 눌러 복사하세요');
      }
    };
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function' && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(ta, text)); });
        return;
      }
    } catch (e) { /* fall through */ }
    done(fallbackCopy(ta, text));
  }

  function fallbackCopy(ta, text) {
    var ok = false;
    try {
      ta.focus();
      ta.select();
      try { ta.setSelectionRange(0, text.length); } catch (e) {}
      ok = document.execCommand('copy');
    } catch (e) { ok = false; }
    return ok;
  }

  function downloadDraft() {
    var text = $('#draftOutput').value;
    var safeName = (state.draft.company || '기업').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 30) || '기업';
    var P = PROGRAMS[state.draft.program] || PROGRAMS.ai;
    var blob = new Blob(['\uFEFF' + text], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = '2027_' + P.name.replace(/\s+/g, '') + '_사업계획서_초안_' + safeName + '.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    toast('.txt 파일로 저장했습니다');
  }

  /* ============================================================
   * 8. init
   * ============================================================ */
  function buildCalcTypeButtons() {
    var box = $('#calcType');
    box.innerHTML = '';
    TYPES.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'seg-btn';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', 'false');
      b.dataset.type = t.id;
      b.textContent = t.label;
      box.appendChild(b);
    });
  }

  function buildDraftProgramOptions() {
    var sel = $('#draftProgram');
    sel.innerHTML = '';
    CALC_PROGRAMS.forEach(function (id) {
      var o = document.createElement('option');
      o.value = id;
      o.textContent = PROGRAMS[id].name;
      sel.appendChild(o);
    });
  }

  function bind() {
    // theme
    $('#themeToggle').addEventListener('click', function () {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme(); save();
    });

    // tabs
    $$('.tab').forEach(function (b) {
      b.addEventListener('click', function () { setTab(b.dataset.tab); });
      b.addEventListener('keydown', function (e) {
        var i = TABS.indexOf(b.dataset.tab);
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault();
          var ni = (i + (e.key === 'ArrowRight' ? 1 : -1) + TABS.length) % TABS.length;
          var nb = $$('.tab')[ni];
          nb.focus();
          setTab(nb.dataset.tab);
        }
      });
    });

    // quiz choices (delegation)
    $('#qType').addEventListener('click', function (e) {
      var b = e.target.closest('.choice'); if (!b) return; onQuizPick('type', b.dataset.value);
    });
    $('#qHistory').addEventListener('click', function (e) {
      var b = e.target.closest('.choice'); if (!b) return; onQuizPick('history', b.dataset.value);
    });
    $('#qInterest').addEventListener('click', function (e) {
      var b = e.target.closest('.choice'); if (!b) return; onQuizPick('interest', b.dataset.value);
    });
    $('#resetQuiz').addEventListener('click', function () {
      state.quiz = { type: null, history: null, interests: [] };
      if (state.calc.ratioAuto) state.calc.ratio = null;
      renderQuizChoices();
      renderQuizResult();
      renderCalc();
      save();
      toast('선택을 초기화했습니다');
    });

    // calculator
    $('#calcProgram').addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn'); if (!b) return; setCalcProgram(b.dataset.program);
    });
    $('#calcDataMode').addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn'); if (!b) return;
      state.calc.dataMode = b.dataset.mode === 'open' ? 'open' : 'general';
      renderCalc(); save();
    });
    $('#calcType').addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn'); if (!b) return;
      setType(b.dataset.type);
      renderQuizResult();
    });
    $('#grantInput').addEventListener('input', function (e) {
      var digits = e.target.value.replace(/[^0-9]/g, '').slice(0, 12);
      var n = digits ? parseInt(digits, 10) : 0;
      state.calc.grant = n;
      e.target.value = digits ? fmtInt(n) : '';
      renderCalc(); save();
    });
    $('#grantChips').addEventListener('click', function (e) {
      var ch = e.target.closest('.chip'); if (!ch) return;
      state.calc.grant = parseInt(ch.dataset.amt, 10);
      renderCalc(); save();
    });
    $('#ratioInput').addEventListener('input', function (e) {
      var v = e.target.value;
      if (v === '' || isNaN(Number(v))) {
        state.calc.ratio = null;
      } else {
        var rv = Math.min(100, Math.max(0, Number(v)));
        if (Number(v) > 100) e.target.value = '100';
        if (Number(v) < 0) e.target.value = '0';
        state.calc.ratio = rv;
      }
      state.calc.ratioAuto = false;
      renderCalc(); save();
    });
    $('#inkindRange').addEventListener('input', function (e) {
      state.calc.inkind = parseInt(e.target.value, 10) || 0;
      renderCalc(); save();
    });

    // draft
    $$('[data-draft]').forEach(function (el) {
      var handler = function () {
        state.draft[el.dataset.draft] = el.value;
        renderDraft(); save();
      };
      el.addEventListener('input', handler);
      el.addEventListener('change', handler);
    });
    $('#draftBuild').addEventListener('click', function () {
      renderDraft();
      $('.draft-preview-card').scrollIntoView({ behavior: 'smooth', block: 'start' });
      toast('초안을 만들었습니다');
    });
    $('#draftCopy').addEventListener('click', copyDraft);
    $('#draftDownload').addEventListener('click', downloadDraft);

    // clear all (two-step)
    var clearArmed = false, clearTimer = null;
    $('#clearAll').addEventListener('click', function () {
      var btn = $('#clearAll');
      if (!clearArmed) {
        clearArmed = true;
        btn.textContent = '한 번 더 누르면 모두 지워집니다';
        btn.classList.add('danger');
        clearTimer = setTimeout(function () {
          clearArmed = false;
          btn.textContent = '저장된 입력 모두 지우기';
          btn.classList.remove('danger');
        }, 4000);
        return;
      }
      clearTimeout(clearTimer);
      clearArmed = false;
      btn.textContent = '저장된 입력 모두 지우기';
      btn.classList.remove('danger');
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
      state = defaultState();
      syncAllFromState();
      toast('저장된 입력을 모두 지웠습니다');
    });
  }

  function syncAllFromState() {
    applyTheme();
    renderQuizChoices();
    renderQuizResult();
    $('#grantInput').value = state.calc.grant ? fmtInt(state.calc.grant) : '';
    $('#ratioInput').value = state.calc.ratio === null ? '' : state.calc.ratio;
    syncDraftInputs();
    renderDraft();
    renderCalc();
    renderTimeline();
    setTab(state.tab, { noScroll: true, instant: true });
  }

  function init() {
    load();
    buildCalcTypeButtons();
    buildDraftProgramOptions();
    bind();
    syncAllFromState();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
