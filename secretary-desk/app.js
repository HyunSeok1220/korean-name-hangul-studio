/* ==========================================================================
   직군별 비서 데스크 — 5대 직군 비서 루틴 · 보고 문구 템플릿
   저장: 이 브라우저의 localStorage에만 (서버 전송 0 · 광고 0 · 로그인 0)
   ========================================================================== */
(function () {
  'use strict';

  var STATE_PREFIX = 'secdesk_v1_state_';
  var ACTIVE_KEY = 'secdesk_v1_active';
  var MAX_TASK_LEN = 120;
  var MAX_TPL_LEN = 1200;
  var ROLE_ORDER = ['exec', 'medical', 'legal', 'sales', 'creator'];

  var ROLES = {
    exec: {
      short: '대표·임원',
      tag: '대표·임원용',
      label: '👔 대표·임원 비서 루틴',
      lead: '오전 브리핑·결재·접대 동선까지, 대표님이 묻기 전에 먼저 챙기는 루틴이에요.',
      placeholder: '대표·임원 업무 추가…',
      tasks: [
        '오전 8:30 금일 일정 · 외부 미팅 동선 브리핑',
        '결재 대기 문서 및 긴급 메일 우선순위 분류',
        '점심 · 저녁 접대 예약 및 주차 · 룸 확인',
        '회의 종료 후 지시사항 3줄 요약 및 담당자 전달'
      ],
      template: '[오늘 오전 브리핑]\n1. 금일 주요 일정: \n2. 긴급 결재/확인 건: \n3. 오후 외부 미팅 이동 시간: \n확인 후 변동 사항 있으면 말씀 부탁드립니다.'
    },
    medical: {
      short: '병원·원장',
      tag: '병원·원장용',
      label: '🏥 병원·원장 비서 루틴',
      lead: '진료·수술 시간표와 환자 안내, 원외 일정을 놓치지 않게 챙기는 루틴이에요.',
      placeholder: '병원·원장 업무 추가…',
      tasks: [
        '오전 진료 · 수술 타임테이블 및 VIP 예약 확인',
        '전일 미내원 · 재진 환자 안부 안내 문자 발송',
        '학회 · 세미나 발표 자료 및 이동 일정 점검',
        '제약 · 거래처 미팅 시간 조율 및 전달'
      ],
      template: '[진료 · 일정 안내]\n원장님, 금일 오전/오후 주요 예약 현황 공유드립니다.\n- 주요 예약: \n- 원외 미팅/학회: \n- 특이사항: '
    },
    legal: {
      short: '변호사·법무',
      tag: '변호사·법무용',
      label: '⚖️ 변호사·법무 비서 루틴',
      lead: '기일·서면 마감과 의뢰인 안내를 날짜 단위로 놓치지 않게 챙기는 루틴이에요.',
      placeholder: '변호사·법무 업무 추가…',
      tasks: [
        '금주 변론기일 · 서면 제출 마감(D-Day) 확인',
        '신규 의뢰인 상담 일정 및 사전 서류 수령 체크',
        '법원 송달 · 전자소송 알림 수시 확인 및 보고',
        '기일 전날 의뢰인 출석 · 준비물 안내'
      ],
      template: '[기일 · 서면 마감 보고]\n변호사님, 금일 기준 기한 임박 사건 정리해 드립니다.\n- 3일 내 서면 제출 건: \n- 금주 재판/조사 기일: \n- 의뢰인 상담 예정: '
    },
    sales: {
      short: '영업·부동산',
      tag: '영업·부동산용',
      label: '🏢 영업·부동산 비서 루틴',
      lead: '미팅·현장 안내 동선과 팔로업, 계약·잔금 일정을 챙기는 루틴이에요.',
      placeholder: '영업·부동산 업무 추가…',
      tasks: [
        '금일 방문 · 현장 안내(임장) 매물 및 동선 확인',
        '견적서 · 계약서 발송 후 48시간 미회신 고객 팔로업',
        '계약 · 잔금 일정 D-3 사전 안내 연락',
        '신규 문의 고객 등급 분류 및 담당자 배정'
      ],
      template: '[고객 미팅 · 팔로업 현황]\n오늘 진행할 미팅과 팔로업 대상 정리입니다.\n- 금일 미팅/현장 안내: \n- 회신 대기 고객: \n- 이번 주 계약/잔금 예정: '
    },
    creator: {
      short: '크리에이터·강사',
      tag: '크리에이터·강사용',
      label: '🎬 크리에이터·강사 비서 루틴',
      lead: '촬영·강의 타임라인과 검수 마감, 섭외 답장을 챙기는 루틴이에요.',
      placeholder: '크리에이터·강사 업무 추가…',
      tasks: [
        '촬영 · 강의 · 라이브 방송 타임라인 및 장비 체크',
        '협찬 · 원고 · 광고 검수 마감일 확인',
        '섭외 · 협업 문의 메일 1차 분류 및 회신 초안',
        '업로드 후 댓글 · 팬 반응 주요 요약 보고'
      ],
      template: '[금일 촬영 · 협업 브리핑]\n오늘 스케줄과 마감 임박 협업 건 정리해 드립니다.\n- 촬영/강의 일정: \n- 검수·업로드 마감: \n- 주요 섭외 문의: '
    }
  };

  var $ = function (id) { return document.getElementById(id); };

  function storageGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function storageSet(key, val) {
    try { window.localStorage.setItem(key, val); return true; } catch (e) { return false; }
  }

  function tossLog(name, params) {
    try {
      if (window.SEC_TOSS && typeof window.SEC_TOSS.log === 'function') {
        window.SEC_TOSS.log(name, params || {});
      }
    } catch (e) { /* 로그 실패는 앱 동작에 영향을 주지 않아요. */ }
  }

  var currentRole = storageGet(ACTIVE_KEY) || 'exec';
  if (!ROLES[currentRole]) currentRole = 'exec';
  var toastTimer = null;

  /* ── 상태 저장 (직군별 따로) ─────────────────────────────── */
  function defaultState(role) {
    return {
      tasks: ROLES[role].tasks.map(function (t, i) {
        return { id: role + '-s' + (i + 1), title: t, done: false };
      }),
      tpl: null
    };
  }

  function sanitizeState(role, obj) {
    var out = { tasks: [], tpl: null };
    if (obj && Array.isArray(obj.tasks)) {
      obj.tasks.forEach(function (t, i) {
        if (!t || typeof t.title !== 'string' || !t.title.trim()) return;
        out.tasks.push({
          id: String(t.id || (role + '-x' + (i + 1))),
          title: t.title.slice(0, MAX_TASK_LEN),
          done: !!t.done
        });
      });
    }
    if (obj && typeof obj.tpl === 'string') out.tpl = obj.tpl.slice(0, MAX_TPL_LEN);
    return out;
  }

  function saveState(role, st) {
    storageSet(STATE_PREFIX + role, JSON.stringify({ tasks: st.tasks, tpl: st.tpl }));
  }

  function loadState(role) {
    var raw = storageGet(STATE_PREFIX + role);
    if (raw !== null) {
      try {
        var obj = JSON.parse(raw);
        if (obj && typeof obj === 'object' && Array.isArray(obj.tasks)) {
          return sanitizeState(role, obj);
        }
      } catch (e) { /* 깨진 저장값은 기본값으로 되살려요. */ }
    }
    var st = defaultState(role);
    saveState(role, st);
    return st;
  }

  function templateOf(role, st) {
    return st.tpl === null ? ROLES[role].template : st.tpl;
  }

  function showToast(msg) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1900);
  }

  function makeCheckSvg() {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    var poly = document.createElementNS(ns, 'polyline');
    poly.setAttribute('points', '20 6 9 17 4 12');
    svg.appendChild(poly);
    return svg;
  }

  /* ── 업무 행 ─────────────────────────────────────────────── */
  function makeRow(item) {
    var row = document.createElement('div');
    row.className = 'item' + (item.done ? ' done' : '');
    row.setAttribute('role', 'listitem');
    row.setAttribute('data-id', item.id);

    var check = document.createElement('button');
    check.type = 'button';
    check.className = 'item-check';
    check.setAttribute('aria-pressed', item.done ? 'true' : 'false');
    check.setAttribute('aria-label', (item.done ? '완료 해제: ' : '완료 처리: ') + item.title);
    var box = document.createElement('i');
    box.setAttribute('aria-hidden', 'true');
    box.appendChild(makeCheckSvg());
    check.appendChild(box);

    var body = document.createElement('button');
    body.type = 'button';
    body.className = 'item-body';
    var title = document.createElement('span');
    title.className = 'item-title';
    title.textContent = item.title;
    body.appendChild(title);

    var del = document.createElement('button');
    del.type = 'button';
    del.className = 'item-del';
    del.textContent = '삭제';
    del.setAttribute('aria-label', '업무 삭제: ' + item.title);

    function toggle() {
      var st = loadState(currentRole);
      var found = null;
      for (var i = 0; i < st.tasks.length; i++) {
        if (st.tasks[i].id === item.id) { found = st.tasks[i]; break; }
      }
      if (!found) return;
      found.done = !found.done;
      saveState(currentRole, st);
      render();
      if (found.done) {
        showToast('완료했어요 · 다시 누르면 되돌릴 수 있어요');
        tossLog('task_done', { role: currentRole });
      } else {
        showToast('다시 남은 업무로 옮겼어요');
        tossLog('task_restore', { role: currentRole });
      }
    }

    check.addEventListener('click', toggle);
    body.addEventListener('click', toggle);

    del.addEventListener('click', function () {
      var st = loadState(currentRole);
      st.tasks = st.tasks.filter(function (t) { return t.id !== item.id; });
      saveState(currentRole, st);
      render();
      showToast('삭제했어요');
      tossLog('task_delete', { role: currentRole });
    });

    row.appendChild(check);
    row.appendChild(body);
    row.appendChild(del);
    return row;
  }

  /* ── 렌더 ───────────────────────────────────────────────── */
  function render() {
    var role = ROLES[currentRole];
    var state = loadState(currentRole);

    var tabs = document.querySelectorAll('.role-tab');
    for (var t = 0; t < tabs.length; t++) {
      var active = tabs[t].getAttribute('data-role') === currentRole;
      tabs[t].classList.toggle('active', active);
      tabs[t].setAttribute('aria-selected', active ? 'true' : 'false');
      tabs[t].tabIndex = active ? 0 : -1;
    }
    $('deskPanel').setAttribute('aria-labelledby', 'tab-' + currentRole);

    $('roleTitle').textContent = role.label;
    $('roleLead').textContent = role.lead;
    $('tplTag').textContent = role.tag;
    $('addInput').placeholder = role.placeholder;

    var tasks = state.tasks;
    var doneCount = 0;
    for (var i = 0; i < tasks.length; i++) if (tasks[i].done) doneCount++;
    var total = tasks.length;
    var left = total - doneCount;
    var pct = total ? Math.round(doneCount / total * 100) : 0;

    $('leftBadge').textContent = left + '건 남음';
    $('progressFill').style.width = pct + '%';
    $('progressBar').setAttribute('aria-valuenow', String(pct));
    $('progressText').textContent = total ? (total + '건 중 ' + doneCount + '건 완료') : '아직 업무가 없어요';

    // 남은 업무 먼저, 완료한 업무는 아래로 (각각 원래 순서 유지)
    var ordered = tasks.map(function (x, idx) { return { x: x, idx: idx }; })
      .sort(function (a, b) { return (a.x.done ? 1 : 0) - (b.x.done ? 1 : 0) || a.idx - b.idx; })
      .map(function (o) { return o.x; });

    var listEl = $('taskList');
    listEl.innerHTML = '';
    if (ordered.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'empty';
      var em = document.createElement('p');
      em.className = 'empty-emoji';
      em.setAttribute('aria-hidden', 'true');
      em.textContent = '🗂️';
      var et = document.createElement('p');
      et.className = 'empty-title';
      et.textContent = '이 직군의 루틴을 비워 두었어요.';
      var ed = document.createElement('p');
      ed.className = 'empty-desc';
      ed.textContent = '위 칸에 오늘 챙길 업무를 적어 추가하거나, ‘기본 루틴으로 되돌리기’를 눌러 보세요.';
      empty.appendChild(em);
      empty.appendChild(et);
      empty.appendChild(ed);
      listEl.appendChild(empty);
    } else {
      ordered.forEach(function (item) { listEl.appendChild(makeRow(item)); });
    }

    var tpl = templateOf(currentRole, state);
    var box = $('tplBox');
    if (box.value !== tpl) box.value = tpl;
    $('tplMeta').textContent = '고친 문구는 이 직군에 자동 저장 · ' + tpl.length + '자';
  }

  function switchRole(role) {
    if (!ROLES[role]) return;
    currentRole = role;
    storageSet(ACTIVE_KEY, role);
    render();
    tossLog('role_switch', { role: role });
  }

  /* ── 공유 시트 ───────────────────────────────────────────── */
  var lastFocused = null;

  function openSheet(role, text) {
    var sheet = $('shareSheet');
    $('sheetTitle').textContent = ROLES[role].short + ' 보고 · 안내 문구';
    $('shareText').textContent = text;
    var dl = $('shareDownload');
    dl.setAttribute('download', 'secretary-report-' + role + '.txt');
    try {
      var blob = new Blob([text + '\n'], { type: 'text/plain;charset=utf-8' });
      if (dl.getAttribute('data-blob-url')) URL.revokeObjectURL(dl.getAttribute('data-blob-url'));
      var url = URL.createObjectURL(blob);
      dl.setAttribute('data-blob-url', url);
      dl.href = url;
    } catch (e) {
      dl.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(text);
    }
    lastFocused = document.activeElement;
    sheet.hidden = false;
    var closeBtn = $('sheetClose');
    if (closeBtn) closeBtn.focus();
  }

  function closeSheet() {
    var sheet = $('shareSheet');
    if (sheet.hidden) return;
    sheet.hidden = true;
    if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
  }

  function copyText(text) {
    function legacyCopy() {
      try {
        var pre = $('shareText');
        var range = document.createRange();
        range.selectNodeContents(pre);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        var ok = document.execCommand('copy');
        sel.removeAllRanges();
        return ok;
      } catch (e) { return false; }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () {
        return legacyCopy();
      });
    }
    return Promise.resolve(legacyCopy());
  }

  /* ── 초기화 ─────────────────────────────────────────────── */
  function init() {
    var tabs = document.querySelectorAll('.role-tab');
    for (var i = 0; i < tabs.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () { switchRole(btn.getAttribute('data-role')); });
        btn.addEventListener('keydown', function (e) {
          var idx = ROLE_ORDER.indexOf(btn.getAttribute('data-role'));
          var next = -1;
          if (e.key === 'ArrowRight') next = (idx + 1) % ROLE_ORDER.length;
          else if (e.key === 'ArrowLeft') next = (idx + ROLE_ORDER.length - 1) % ROLE_ORDER.length;
          else if (e.key === 'Home') next = 0;
          else if (e.key === 'End') next = ROLE_ORDER.length - 1;
          if (next >= 0) {
            e.preventDefault();
            switchRole(ROLE_ORDER[next]);
            var target = document.querySelector('.role-tab[data-role="' + ROLE_ORDER[next] + '"]');
            if (target) target.focus();
          }
        });
      })(tabs[i]);
    }

    $('addForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = $('addInput');
      var text = input.value.replace(/\s+/g, ' ').trim();
      if (!text) {
        showToast('업무를 먼저 적어 주세요');
        input.focus();
        return;
      }
      if (text.length > MAX_TASK_LEN) text = text.slice(0, MAX_TASK_LEN);
      var st = loadState(currentRole);
      var id = 'u' + Date.now() + '-' + Math.floor(Math.random() * 1000);
      var dup = false;
      for (var k = 0; k < st.tasks.length; k++) if (st.tasks[k].id === id) dup = true;
      if (dup) id += 'x';
      st.tasks.push({ id: id, title: text, done: false });
      saveState(currentRole, st);
      input.value = '';
      render();
      showToast(ROLES[currentRole].short + ' 루틴에 추가했어요');
      tossLog('task_add', { role: currentRole });
      input.focus();
    });

    $('taskReset').addEventListener('click', function () {
      var st = loadState(currentRole);
      st.tasks = defaultState(currentRole).tasks;
      saveState(currentRole, st);
      render();
      showToast('기본 루틴 ' + st.tasks.length + '건으로 되돌렸어요');
      tossLog('task_reset', { role: currentRole });
    });

    $('tplBox').addEventListener('input', function (e) {
      var v = e.target.value;
      if (v.length > MAX_TPL_LEN) { v = v.slice(0, MAX_TPL_LEN); e.target.value = v; }
      var st = loadState(currentRole);
      st.tpl = v;
      saveState(currentRole, st);
      $('tplMeta').textContent = '고친 문구는 이 직군에 자동 저장 · ' + v.length + '자';
    });

    $('tplReset').addEventListener('click', function () {
      var st = loadState(currentRole);
      st.tpl = null;
      saveState(currentRole, st);
      $('tplBox').value = ROLES[currentRole].template;
      $('tplMeta').textContent = '고친 문구는 이 직군에 자동 저장 · ' + ROLES[currentRole].template.length + '자';
      showToast('기본 문구로 되돌렸어요');
      tossLog('tpl_reset', { role: currentRole });
    });

    $('shareBtn').addEventListener('click', function () {
      var st = loadState(currentRole);
      var text = templateOf(currentRole, st).trim();
      if (!text) {
        showToast('문구를 먼저 적어 주세요');
        $('tplBox').focus();
        return;
      }
      tossLog('share', { role: currentRole });
      if (navigator.share) {
        navigator.share({ title: ROLES[currentRole].label, text: text }).then(function () {
          showToast('공유했어요');
        }, function (err) {
          if (err && err.name === 'AbortError') return;
          openSheet(currentRole, text);
        });
        return;
      }
      openSheet(currentRole, text);
    });

    $('sheetClose').addEventListener('click', closeSheet);
    $('shareSheet').addEventListener('click', function (e) {
      if (e.target === this) closeSheet();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeSheet();
    });
    $('shareCopy').addEventListener('click', function () {
      copyText($('shareText').textContent).then(function (ok) {
        showToast(ok ? '복사했어요' : '복사가 안 되면 글을 길게 눌러 선택해 주세요');
        tossLog('copy', { role: currentRole });
      });
    });
    $('shareDownload').addEventListener('click', function () {
      tossLog('download', { role: currentRole });
    });

    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
