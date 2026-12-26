/* 🗂️ HR·총무 — 연차 계산기, 경조사 문구·기준, 비품 요청 목록 */
(function () {
  'use strict';
  var U = OT.util, ui = OT.ui;
  var K_LEAVE = 'hr.leave', K_WELF = 'hr.welfare', K_SUP = 'hr.supplies';

  var WELFARE_TYPES = [
    { key: 'wedding', label: '결혼 (축의)', short: '결혼' },
    { key: 'funeral', label: '장례 (조의)', short: '장례' },
    { key: 'promotion', label: '승진·취임 (축하)', short: '승진' },
    { key: 'birthday', label: '생일 (축하)', short: '생일' },
    { key: 'join', label: '입사·합류 (환영)', short: '입사' },
    { key: 'baby', label: '출산 (축하)', short: '출산' },
    { key: 'open', label: '개업 (축하)', short: '개업' }
  ];
  var DEFAULT_WELF = {
    rules: { wedding: { days: '', money: '' }, funeral: { days: '', money: '' }, baby: { days: '', money: '' } }
  };

  function calcLeave(hireISO, baseISO, used, mode) {
    var hire = U.parseISO(hireISO), base = U.parseISO(baseISO || U.todayISO());
    if (!hire || !base || hire > base) return null;
    var y = base.getFullYear() - hire.getFullYear();
    var m = base.getMonth() - hire.getMonth();
    var d = base.getDate() - hire.getDate();
    if (d < 0) { m--; }
    if (m < 0) { y--; m += 12; }
    var totalMonths = y * 12 + m;
    var years = Math.floor(totalMonths / 12);
    var months = totalMonths % 12;
    var note = '';
    var entitled = 0;
    if (mode === 'fiscal') {
      var jan1 = new Date(base.getFullYear(), 0, 1, 12);
      if (hire < jan1) {
        var yJan = jan1.getFullYear() - hire.getFullYear();
        var mJan = jan1.getMonth() - hire.getMonth();
        var dJan = jan1.getDate() - hire.getDate();
        if (dJan < 0) mJan--;
        if (mJan < 0) { yJan--; mJan += 12; }
        var yrsJan = Math.floor((yJan * 12 + mJan) / 12);
        entitled = leaveDaysForYears(yrsJan);
        note = '회계연도(1/1) 기준 · 1월 1일 시점 근속 ' + yrsJan + '년';
      } else {
        var dec31 = new Date(base.getFullYear(), 11, 31, 12);
        var leftDays = Math.max(0, U.daysBetween(hireISO, U.toISO(dec31)) + 1);
        entitled = Math.round(15 * leftDays / 365 * 10) / 10;
        note = '회계연도 기준 · 입사연도 비례(' + leftDays + '일/365일 × 15일)';
      }
    } else {
      if (years < 1) {
        entitled = Math.min(11, totalMonths);
        note = '입사 1년 미만 · 1개월 개근 시 1일 (최대 11일)';
      } else {
        entitled = leaveDaysForYears(years);
        note = '입사일 기준 · 근속 ' + years + '년차';
      }
    }
    var usedN = Math.max(0, Number(used) || 0);
    return { years: years, months: months, entitled: entitled, used: usedN, remain: Math.round((entitled - usedN) * 10) / 10, note: note, totalMonths: totalMonths };
  }
  function leaveDaysForYears(yrs) {
    if (yrs < 1) return 0;
    var days = 15;
    if (yrs >= 3) days += Math.min(10, Math.floor((yrs - 1) / 2));
    return days;
  }

  function welfareText(key, name, sender) {
    var n = (name || '').trim() || '선생님';
    var s = (sender || '').trim();
    var sign = s ? ' — ' + s + ' 드림' : '';
    var short = '', formal = '';
    if (key === 'wedding') {
      short = n + '님, 결혼을 진심으로 축하드립니다! 두 분의 앞날에 행복만 가득하길 바랄게요.' + sign;
      formal = n + '님의 결혼을 진심으로 축하드립니다. 새로운 출발을 응원하며, 행복한 가정을 이루시길 기원합니다.' + sign;
    } else if (key === 'funeral') {
      short = n + '님, 삼가 고인의 명복을 빕니다. 마음 편히 쉬실 수 있도록 곁을 지키겠습니다.' + sign;
      formal = n + '님께 깊은 위로의 말씀을 드립니다. 소중한 분을 잃으신 마음 헤아리며, 삼가 고인의 명복을 빕니다.' + sign;
    } else if (key === 'promotion') {
      short = n + '님, 승진 진심으로 축하드립니다! 그간의 노력이 좋은 결실을 맺었네요.' + sign;
      formal = n + '님의 승진을 진심으로 축하드립니다. 새 자리에서 보여 주실 멋진 활약을 기대하겠습니다.' + sign;
    } else if (key === 'birthday') {
      short = n + '님, 생일 축하드려요! 늘 건강하고 좋은 일 가득하시길 바랍니다.' + sign;
      formal = n + '님, 생일을 진심으로 축하드립니다. 한 해 동안 건강하고 행복한 일만 가득하시길 기원합니다.' + sign;
    } else if (key === 'join') {
      short = n + '님, 합류를 진심으로 환영합니다! 앞으로 함께 즐겁게 일해요.' + sign;
      formal = n + '님, 저희 팀에 오신 것을 진심으로 환영합니다. 함께 성장해 나가는 시간이 되길 기대합니다.' + sign;
    } else if (key === 'baby') {
      short = n + '님, 출산을 진심으로 축하드립니다! 아이와 가족 모두 건강하고 행복하세요.' + sign;
      formal = n + '님의 출산을 진심으로 축하드립니다. 소중한 새 생명과 가족 모두 건강하고 평안하시길 기원합니다.' + sign;
    } else {
      short = n + '님, 개업을 진심으로 축하드립니다! 번창하고 대박 나시길 바랍니다.' + sign;
      formal = n + '님의 개업을 진심으로 축하드립니다. 새 출발을 응원하며, 사업이 날로 번창하시길 기원합니다.' + sign;
    }
    return { short: short, formal: formal };
  }

  var SUP_STATUS = ['요청', '승인', '구매완료'];
  function supCls(s) { return s === '구매완료' ? 'good' : s === '승인' ? 'accent' : 'neutral'; }

  OT.register('hr', {
    tab: 'HR·총무', name: 'HR·총무 — 연차·경조사·비품', icon: '🗂️',
    title: '🗂️ HR·총무 — 연차·경조사·비품',
    kicker: 'HR · 총무 파트',
    subtitle: '연차 발생·잔여 일수를 입사일만으로 계산하고, 경조사 축의·조의 문구와 비품 요청 목록까지 한 화면에서 정리하세요.',
    chips: ['연차 계산기(입사일·회계연도)', '경조사 문구·기준표', '비품 요청 목록', '무료 · 광고 없음'],
    accent: { main: '#7C5C2E', soft: '#F7EEDF', deep: '#5C431F', ring: '#E8D6B8' },

    mount: function (root) {
      var state = {
        tab: 'leave',
        leave: OT.store.get(K_LEAVE, { hireDate: '', used: 0, mode: 'hire' }),
        welf: OT.store.get(K_WELF, DEFAULT_WELF),
        welfare: { type: 'wedding', name: '', sender: '' },
        supplies: OT.store.get(K_SUP, []),
        supForm: { name: '', qty: 1, requester: '' }
      };
      if (!state.welf || !state.welf.rules) state.welf = DEFAULT_WELF;
      if (!state.welf.rules.wedding) state.welf.rules = DEFAULT_WELF.rules;

      root.innerHTML =
        '<div class="mod-head">' +
          '<div class="mod-ico">🗂️</div>' +
          '<div><div class="mod-name">HR·총무 — 연차·경조사·비품</div><div class="mod-desc">총무가 매번 찾던 것들을 한 화면에. 연차 계산 · 경조사 문구 · 비품 요청.</div></div>' +
        '</div>' +
        '<div class="seg mb-14" id="hrSeg" role="tablist" aria-label="HR 도구 선택">' +
          '<button type="button" data-tab="leave">연차 계산</button>' +
          '<button type="button" data-tab="welfare">경조사</button>' +
          '<button type="button" data-tab="sup">비품 요청</button>' +
        '</div>' +
        '<div id="hrBody"></div>';

      var body = root.querySelector('#hrBody');
      var seg = root.querySelector('#hrSeg');
      var $ = function (sel) { return root.querySelector(sel); };

      function renderSeg() {
        Array.prototype.forEach.call(seg.querySelectorAll('button'), function (b) {
          var on = b.getAttribute('data-tab') === state.tab;
          b.classList.toggle('active', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
      }
      function render() {
        renderSeg();
        if (state.tab === 'leave') renderLeave();
        else if (state.tab === 'welfare') renderWelfare();
        else renderSup();
      }

      /* ── 연차 ── */
      function renderLeave() {
        var L = state.leave;
        var res = L.hireDate ? calcLeave(L.hireDate, U.todayISO(), L.used, L.mode) : null;
        var today = U.todayISO();
        var out = res ? (
          '<div class="stat-grid">' +
            '<div class="stat accent"><div class="stat-label">발생 연차</div><div class="stat-value">' + res.entitled + '<span style="font-size:13px;font-weight:700">일</span></div><div class="stat-note">' + U.esc(res.note) + '</div></div>' +
            '<div class="stat"><div class="stat-label">사용 연차</div><div class="stat-value">' + res.used + '<span style="font-size:13px;font-weight:700">일</span></div><div class="stat-note">' + U.esc(U.fmtDate(today, false)) + ' 기준</div></div>' +
            '<div class="stat ' + (res.remain < 0 ? 'danger' : 'good') + '"><div class="stat-label">잔여 연차</div><div class="stat-value">' + res.remain + '<span style="font-size:13px;font-weight:700">일</span></div><div class="stat-note">' + (res.remain < 0 ? '초과 사용' : '사용 가능') + '</div></div>' +
          '</div>' +
          '<div class="row wrap mt-10" style="gap:6px"><span class="pill-note">근속 ' + res.years + '년 ' + res.months + '개월</span><span class="pill-note">입사 ' + U.esc(U.fmtDate(L.hireDate, true)) + '</span><span class="pill-note">기준일 ' + U.esc(U.fmtDate(today, true)) + '</span></div>'
        ) : '<div class="empty"><b>입사일을 입력하면 바로 계산돼요</b>입사일과 기준일로 발생 연차·잔여 연차를 알려드려요.</div>';

        body.innerHTML =
          '<section class="card tint">' +
            '<div class="card-h wrap"><h2 class="card-title"><span class="num">1</span>연차 발생 · 잔여 계산기</h2><span class="badge badge-accent">근로기준법 기준</span></div>' +
            '<div class="seg mb-10" id="hrModeSeg">' +
              '<button type="button" data-mode="hire" class="' + (L.mode === 'hire' ? 'active' : '') + '">입사일 기준</button>' +
              '<button type="button" data-mode="fiscal" class="' + (L.mode === 'fiscal' ? 'active' : '') + '">회계연도(1/1) 기준</button>' +
            '</div>' +
            '<div class="form-grid cols-2">' +
              '<div class="field"><label for="lvHire">입사일</label><input class="input" id="lvHire" type="date" value="' + U.esc(L.hireDate) + '" max="' + today + '"></div>' +
              '<div class="field"><label for="lvUsed">올해 사용한 연차(일)</label><input class="input mono" id="lvUsed" type="number" inputmode="decimal" min="0" step="0.5" value="' + (Number(L.used) || 0) + '"></div>' +
            '</div>' +
            '<div class="mt-14" id="lvOut">' + out + '</div>' +
            '<p class="help mt-10">※ 일반적인 근로기준법 기준(1년 미만 월 1일·최대 11일, 1년 이상 15일, 3년 이상 2년마다 +1일·최대 25일)으로 계산한 참고값이에요. 회사 취업규칙·근로계약이 더 유리하면 그 기준을 따릅니다.</p>' +
          '</section>' +
          '<section class="card">' +
            '<div class="card-h"><h2 class="card-title"><span class="num">2</span>꼭 알아 둘 연차 규칙</h2></div>' +
            '<div class="col" style="gap:8px">' +
              '<div class="item"><div class="item-main"><div class="item-title">🕐 입사 1년 미만</div><div class="item-sub">1개월 개근할 때마다 1일씩 발생(최대 11일). 입사 1년이 되면 15일이 새로 발생해요.</div></div></div>' +
              '<div class="item"><div class="item-main"><div class="item-title">📈 근속 가산</div><div class="item-sub">3년 이상 근무하면 2년마다 1일씩 늘어 최대 25일까지 발생해요.</div></div></div>' +
              '<div class="item"><div class="item-main"><div class="item-title">⏳ 사용 촉진 제도</div><div class="item-sub">회사가 연차 사용을 촉구하면 미사용 연차가 소멸할 수 있어요. 사용 계획을 미리 세워 두세요.</div></div></div>' +
              '<div class="item"><div class="item-main"><div class="item-title">🧾 퇴직 시 미사용 연차</div><div class="item-sub">퇴직할 때 남은 연차는 수당으로 정산해야 해요(회사가 사용을 촉진하지 않은 경우).</div></div></div>' +
            '</div>' +
          '</section>';
        var hire = $('#lvHire'), used = $('#lvUsed');
        function upd() { state.leave.hireDate = hire.value; state.leave.used = Math.max(0, Number(used.value) || 0); OT.store.set(K_LEAVE, state.leave); var o = $('#lvOut'); if (o) o.innerHTML = leaveOutHtml(); }
        function leaveOutHtml() {
          var L2 = state.leave;
          var r = L2.hireDate ? calcLeave(L2.hireDate, U.todayISO(), L2.used, L2.mode) : null;
          if (!r) return '<div class="empty"><b>입사일을 입력하면 바로 계산돼요</b>입사일과 기준일로 발생 연차·잔여 연차를 알려드려요.</div>';
          return '<div class="stat-grid">' +
            '<div class="stat accent"><div class="stat-label">발생 연차</div><div class="stat-value">' + r.entitled + '<span style="font-size:13px;font-weight:700">일</span></div><div class="stat-note">' + U.esc(r.note) + '</div></div>' +
            '<div class="stat"><div class="stat-label">사용 연차</div><div class="stat-value">' + r.used + '<span style="font-size:13px;font-weight:700">일</span></div><div class="stat-note">' + U.esc(U.fmtDate(U.todayISO(), false)) + ' 기준</div></div>' +
            '<div class="stat ' + (r.remain < 0 ? 'danger' : 'good') + '"><div class="stat-label">잔여 연차</div><div class="stat-value">' + r.remain + '<span style="font-size:13px;font-weight:700">일</span></div><div class="stat-note">' + (r.remain < 0 ? '초과 사용' : '사용 가능') + '</div></div>' +
          '</div>' +
          '<div class="row wrap mt-10" style="gap:6px"><span class="pill-note">근속 ' + r.years + '년 ' + r.months + '개월</span><span class="pill-note">입사 ' + U.esc(U.fmtDate(L2.hireDate, true)) + '</span><span class="pill-note">기준일 ' + U.esc(U.fmtDate(U.todayISO(), true)) + '</span></div>';
        }
        hire.addEventListener('input', upd);
        hire.addEventListener('change', upd);
        used.addEventListener('input', upd);
        $('#hrModeSeg').addEventListener('click', function (e) {
          var b = e.target.closest ? e.target.closest('button[data-mode]') : null;
          if (!b) return;
          state.leave.mode = b.getAttribute('data-mode');
          OT.store.set(K_LEAVE, state.leave);
          renderLeave();
        });
      }

      /* ── 경조사 ── */
      function renderWelfare() {
        var w = state.welfare;
        var txt = welfareText(w.type, w.name, w.sender);
        var rules = state.welf.rules;
        var typeChips = WELFARE_TYPES.map(function (t) {
          return '<button type="button" class="chip' + (w.type === t.key ? ' active' : '') + '" data-act="welf-type" data-k="' + t.key + '">' + t.label + '</button>';
        }).join('');
        function ruleRow(key, label) {
          var r = rules[key] || { days: '', money: '' };
          return '<div class="row" style="gap:6px;align-items:center">' +
            '<span class="grow semibold" style="font-size:13.5px">' + label + '</span>' +
            '<input class="input input-sm mono" style="width:74px" type="text" inputmode="decimal" data-wr="' + key + ':days" value="' + U.esc(r.days) + '" placeholder="휴가일" aria-label="' + label + ' 휴가일">' +
            '<input class="input input-sm mono" style="flex:1;min-width:96px" type="text" inputmode="numeric" data-wr="' + key + ':money" value="' + U.esc(r.money) + '" placeholder="경조금(원)" aria-label="' + label + ' 경조금">' +
          '</div>';
        }
        body.innerHTML =
          '<section class="card tint">' +
            '<div class="card-h wrap"><h2 class="card-title"><span class="num">1</span>경조사 문구 만들기</h2><span class="badge badge-accent">복사 한 번</span></div>' +
            '<div class="field-label mb-10">경조사 종류</div>' +
            '<div class="chips mb-14">' + typeChips + '</div>' +
            '<div class="form-grid cols-2">' +
              '<div class="field"><label for="wfName">받는 분 (이름·호칭)</label><input class="input" id="wfName" type="text" data-wf="name" value="' + U.esc(w.name) + '" placeholder="예: 김민수 팀장"></div>' +
              '<div class="field"><label for="wfSender">보내는 사람 (선택)</label><input class="input" id="wfSender" type="text" data-wf="sender" value="' + U.esc(w.sender) + '" placeholder="예: 이현석"></div>' +
            '</div>' +
            '<div class="field-label mt-14 mb-10">카톡·문자용 (짧게)</div>' +
            '<div class="pre" id="wfShort" style="background:#fff;border:1px solid var(--line-2);border-radius:13px;padding:12px;font-size:14px;min-height:54px">' + U.esc(txt.short) + '</div>' +
            '<div class="btn-group mt-10"><button type="button" class="btn btn-primary btn-sm" data-act="wf-copy-short">📋 짧은 문구 복사</button></div>' +
            '<div class="field-label mt-14 mb-10">편지·메시지용 (정중하게)</div>' +
            '<div class="pre" id="wfFormal" style="background:#fff;border:1px solid var(--line-2);border-radius:13px;padding:12px;font-size:14px;min-height:54px">' + U.esc(txt.formal) + '</div>' +
            '<div class="btn-group mt-10"><button type="button" class="btn btn-soft btn-sm" data-act="wf-copy-formal">📋 정중한 문구 복사</button></div>' +
          '</section>' +
          '<section class="card">' +
            '<div class="card-h wrap"><h2 class="card-title"><span class="num">2</span>우리 회사 경조사 기준 메모</h2><span class="pill-note">이 기기에 저장</span></div>' +
            '<div class="col" style="gap:8px">' +
              ruleRow('wedding', '결혼') + ruleRow('funeral', '장례') + ruleRow('baby', '출산') +
            '</div>' +
            '<p class="help mt-10">※ 경조 휴가·경조금은 법정 의무가 아니라 회사 취업규칙·규정에 따라 달라요. 우리 회사 기준을 적어 두면 바로 확인할 수 있어요.</p>' +
          '</section>';
        var name = $('#wfName'), sender = $('#wfSender');
        function upd() {
          state.welfare.name = name.value; state.welfare.sender = sender.value;
          var t = welfareText(state.welfare.type, state.welfare.name, state.welfare.sender);
          var a = $('#wfShort'), b = $('#wfFormal');
          if (a) a.textContent = t.short; if (b) b.textContent = t.formal;
        }
        name.addEventListener('input', upd); sender.addEventListener('input', upd);
        body.querySelectorAll('[data-wr]').forEach(function (inp) {
          inp.addEventListener('input', function () {
            var p = inp.getAttribute('data-wr').split(':');
            if (!state.welf.rules[p[0]]) state.welf.rules[p[0]] = { days: '', money: '' };
            state.welf.rules[p[0]][p[1]] = inp.value;
            OT.store.set(K_WELF, state.welf);
          });
        });
      }

      /* ── 비품 요청 ── */
      function supText() {
        var lines = ['🗂️ 비품 요청 목록 (' + state.supplies.length + '건)'];
        state.supplies.forEach(function (s) {
          lines.push('• [' + s.status + '] ' + s.name + ' × ' + s.qty + (s.requester ? ' — ' + s.requester : '') + (s.reason ? ' (' + s.reason + ')' : ''));
        });
        if (!state.supplies.length) lines.push('• 요청된 비품이 없어요.');
        lines.push('— 오피스 툴킷 · HR·총무');
        return lines.join('\n');
      }
      function renderSup() {
        var f = state.supForm;
        var list = state.supplies.slice().reverse();
        var items = list.length ? list.map(function (s) {
          var next = SUP_STATUS[Math.min(SUP_STATUS.length - 1, SUP_STATUS.indexOf(s.status) + 1)];
          return '<div class="item"><div class="item-main"><div class="item-title">' + U.esc(s.name) + ' × ' + U.fmtNum(s.qty) + ' <span class="badge badge-' + supCls(s.status) + '">' + s.status + '</span></div>' +
            '<div class="item-sub">' + (s.requester ? U.esc(s.requester) + ' · ' : '') + U.esc(U.fmtDate(s.date, false)) + (s.reason ? ' · ' + U.esc(s.reason) : '') + '</div></div>' +
            '<div class="item-side"><div class="item-actions">' +
              (s.status !== '구매완료' ? '<button type="button" class="btn btn-soft btn-sm" data-act="sup-next" data-id="' + U.esc(s.id) + '">→ ' + next + '</button>' : '') +
              '<button type="button" class="icon-btn danger" data-act="sup-del" data-id="' + U.esc(s.id) + '" aria-label="삭제">🗑</button></div></div></div>';
        }).join('') : '<div class="empty"><b>요청된 비품이 없어요</b>아래에서 첫 비품을 요청해 보세요.</div>';
        body.innerHTML =
          '<section class="card tint">' +
            '<div class="card-h wrap"><h2 class="card-title"><span class="num">1</span>비품 요청 추가</h2><span class="badge badge-accent">' + state.supplies.length + '건</span></div>' +
            '<div class="form-grid cols-3">' +
              '<div class="field span-2"><label for="supName">품목 *</label><input class="input" id="supName" type="text" data-sf="name" value="' + U.esc(f.name) + '" placeholder="예: A4용지"></div>' +
              '<div class="field"><label for="supQty">수량</label><input class="input mono" id="supQty" type="number" inputmode="numeric" min="1" step="1" data-sf="qty" value="' + (Number(f.qty) || 1) + '"></div>' +
              '<div class="field"><label for="supReq">요청자</label><input class="input" id="supReq" type="text" data-sf="requester" value="' + U.esc(f.requester) + '" placeholder="예: 영업팀 김민수"></div>' +
              '<div class="field span-2"><label for="supReason">사유 (선택)</label><input class="input" id="supReason" type="text" data-sf="reason" value="' + U.esc(f.reason || '') + '" placeholder="예: 회의용 출력 재고 부족"></div>' +
            '</div>' +
            '<button type="button" class="btn btn-primary btn-block mt-10" data-act="sup-add">+ 요청 추가</button>' +
          '</section>' +
          '<section class="card">' +
            '<div class="card-h wrap"><h2 class="card-title"><span class="num">2</span>비품 요청 목록</h2><button type="button" class="btn btn-soft btn-sm" data-act="sup-copy">📋 목록 복사</button></div>' +
            '<div class="list">' + items + '</div>' +
          '</section>';
      }

      /* ── 이벤트 ── */
      seg.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('button[data-tab]') : null;
        if (!b) return;
        state.tab = b.getAttribute('data-tab');
        render();
      });
      root.addEventListener('input', function (ev) {
        var t = ev.target;
        if (!t || !t.getAttribute) return;
        var wf = t.getAttribute('data-wf');
        if (wf) { state.welfare[wf] = t.value; var a = $('#wfShort'), b = $('#wfFormal'); var tx = welfareText(state.welfare.type, state.welfare.name, state.welfare.sender); if (a) a.textContent = tx.short; if (b) b.textContent = tx.formal; return; }
        var sf = t.getAttribute('data-sf');
        if (sf) { state.supForm[sf] = sf === 'qty' ? Math.max(1, Number(t.value) || 1) : t.value; }
      });
      root.addEventListener('click', function (ev) {
        var btn = ev.target.closest ? ev.target.closest('[data-act]') : null;
        if (!btn || !root.contains(btn)) return;
        var act = btn.getAttribute('data-act');
        var id = btn.getAttribute('data-id');

        if (act === 'welf-type') { state.welfare.type = btn.getAttribute('data-k'); renderWelfare(); return; }
        if (act === 'wf-copy-short') { ui.copyText($('#wfShort').textContent); return; }
        if (act === 'wf-copy-formal') { ui.copyText($('#wfFormal').textContent); return; }

        if (act === 'sup-add') {
          var f = state.supForm;
          if (!f.name.trim()) { ui.toast('품목을 입력해 주세요'); var n = $('#supName'); if (n) n.focus(); return; }
          state.supplies.push({ id: U.uid('sup'), name: f.name.trim(), qty: Math.max(1, Number(f.qty) || 1), requester: (f.requester || '').trim(), reason: (f.reason || '').trim(), status: '요청', date: U.todayISO() });
          state.supForm = { name: '', qty: 1, requester: '', reason: '' };
          OT.store.set(K_SUP, state.supplies); renderSup(); ui.toast('비품을 요청 목록에 추가했어요 ✓'); return;
        }
        if (act === 'sup-next') {
          var s = state.supplies.filter(function (x) { return x.id === id; })[0];
          if (!s) return;
          s.status = SUP_STATUS[Math.min(SUP_STATUS.length - 1, SUP_STATUS.indexOf(s.status) + 1)];
          OT.store.set(K_SUP, state.supplies); renderSup(); ui.toast('상태를 「' + s.status + '」(으)로 바꿨어요'); return;
        }
        if (act === 'sup-del') {
          state.supplies = state.supplies.filter(function (x) { return x.id !== id; });
          OT.store.set(K_SUP, state.supplies); renderSup(); ui.toast('삭제했어요'); return;
        }
        if (act === 'sup-copy') { ui.copyText(supText()); return; }
      });

      function quickCopyText() {
        if (state.tab === 'welfare') { var t = welfareText(state.welfare.type, state.welfare.name, state.welfare.sender); return t.short + '\n' + t.formal; }
        if (state.tab === 'sup') return supText();
        var r = state.leave.hireDate ? calcLeave(state.leave.hireDate, U.todayISO(), state.leave.used, state.leave.mode) : null;
        if (!r) return '연차 계산기 — 입사일을 입력하면 발생 연차와 잔여 연차를 계산해 드려요.';
        return '🗂️ 연차 현황\n• 입사일: ' + U.fmtDate(state.leave.hireDate, true) + '\n• 근속: ' + r.years + '년 ' + r.months + '개월\n• 발생 ' + r.entitled + '일 / 사용 ' + r.used + '일 / 잔여 ' + r.remain + '일\n— 오피스 툴킷 · HR·총무';
      }
      render();
      return {
        destroy: function () {},
        quickCopy: function () { ui.copyText(quickCopyText()); },
        quickShare: function () { ui.shareText({ title: 'HR·총무', text: quickCopyText() }); }
      };
    }
  });

  OT.hrLib = { calcLeave: calcLeave, leaveDaysForYears: leaveDaysForYears, welfareText: welfareText };
})();
