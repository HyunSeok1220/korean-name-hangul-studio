/* ⚡ 오너·임원 → 부장 10초 지시 보드 — 음성/원탭 지시 → 5W1H 구조화 → 지시서·확인 요청 복사 → 현황 트래킹 */
(function () {
  'use strict';
  var U = OT.util, ui = OT.ui;
  var K_DIR = 'executive.directives', K_LAST = 'executive.lastDept';
  var MIC_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" stroke="none"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/><path d="M8.5 21h7"/></svg>';

  var DEPTS = [
    { key: 'acct', label: '경리·재무', head: '경리부장', icon: '🧾', color: '#0B7A5B', soft: '#E4F4EE', words: ['경리', '회계', '재무', '세금', '정산', '결산', '법인카드', '부가세', '원천세'], presets: ['법인카드 영수증 취합 마감', '월말 결산 자료 정리', '부가세 신고 준비 상황 점검'] },
    { key: 'sales', label: '영업', head: '영업부장', icon: '🤝', color: '#4338CA', soft: '#ECEEFF', words: ['영업', '매출', '수주', '계약', '거래처', '고객사'], presets: ['주간 매출·수주 현황 보고', '주요 거래처 팔로업 점검', '이번 달 목표 달성률 보고'] },
    { key: 'support', label: '영업지원', head: '지원부장', icon: '📦', color: '#3B5B8C', soft: '#EAF0F8', words: ['지원', '발주', '납기', '출고', '입금', '미수금', '견적서', '배송'], presets: ['이번 주 발주·납기 현황 정리', '미수금·입금 지연 건 보고', '견적서 발송 현황 취합'] },
    { key: 'plan', label: '기획', head: '기획부장', icon: '📐', color: '#5F6B2E', soft: '#F0F2E2', words: ['기획', '캠페인', '신제품', '이벤트', '기획안', '보고서', '전략'], presets: ['신규 캠페인 기획안 초안', '신제품 출시 일정표 정리', '다음 분기 목표·과제 정리'] },
    { key: 'design', label: '디자인', head: '디자인부장', icon: '🎨', color: '#9A4A7A', soft: '#F8E9F2', words: ['디자인', '시안', '상세페이지', '배너', '썸네일', '로고', '포스터'], presets: ['신제품 상세페이지 시안', '이번 주 SNS 콘텐츠 시안', '브랜드 컬러·폰트 정리'] },
    { key: 'dev', label: '개발', head: '개발부장', icon: '🛠️', color: '#0E6E6E', soft: '#E2F2F2', words: ['개발', '배포', '버그', '장애', '서버', '앱', '기능', 'API'], presets: ['배포 전 체크리스트 점검', '이번 주 버그·이슈 현황', '신규 기능 개발 일정 보고'] },
    { key: 'hr', label: '총무·인사', head: '총무부장', icon: '🗂️', color: '#7C5C2E', soft: '#F7EEDF', words: ['총무', '인사', '연차', '비품', '채용', '교육', '복리후생', '급여'], presets: ['비품 신청 취합', '이번 달 연차 사용 현황', '다음 달 교육·행사 일정'] },
    { key: 'cs', label: 'CS·운영', head: 'CS팀장', icon: '💬', color: '#A8435C', soft: '#FAE8ED', words: ['CS', '클레임', '불만', '상담', '응대', '환불', '민원', '운영'], presets: ['주요 클레임 현황 보고', '자주 묻는 질문(FAQ) 정리', '응대 지연 건 점검'] }
  ];
  function deptOf(key) {
    for (var i = 0; i < DEPTS.length; i++) if (DEPTS[i].key === key) return DEPTS[i];
    return DEPTS[1];
  }
  var STATUSES = ['대기', '진행', '검토', '완료'];
  var PRIORITIES = ['긴급', '중요', '보통'];
  function statusCls(s) { return s === '완료' ? 'good' : s === '검토' ? 'warn' : s === '진행' ? 'accent' : 'neutral'; }
  function prioCls(p) { return p === '긴급' ? 'danger' : p === '중요' ? 'warn' : 'neutral'; }
  function nextStatus(s) { var i = STATUSES.indexOf(s); return STATUSES[Math.min(STATUSES.length - 1, (i < 0 ? 0 : i) + 1)]; }

  function detectDept(text) {
    var t = String(text || '');
    var best = null, bestScore = 0;
    DEPTS.forEach(function (d) {
      var sc = 0;
      d.words.forEach(function (w) { if (t.indexOf(w) >= 0) sc += w.length; });
      if (sc > bestScore) { bestScore = sc; best = d; }
    });
    return best;
  }
  function detectAssignee(text, dept) {
    var t = String(text || '');
    var STOPN = { '오늘': 1, '내일': 1, '모레': 1, '어제': 1, '이번': 1, '다음': 1, '이번주': 1, '다음주': 1, '긴급': 1, '중요': 1, '전체': 1, '모든': 1 };
    var re = /([가-힣]{2,4})\s+((?:[가-힣]{2,4}\s*)?)(본부장|실장|부장|팀장|차장|과장|대리)/g;
    var m;
    while ((m = re.exec(t))) {
      if (STOPN[m[1]]) continue;
      var mid = (m[2] || '').trim();
      return (m[1] + (mid ? ' ' + mid : '') + ' ' + m[3]).replace(/\s+/g, ' ').trim();
    }
    var m2 = t.match(/([가-힣]{2,4})\s*(본부장|실장|부장|팀장|차장|과장|대리)/);
    if (m2 && !STOPN[m2[1]]) return m2[1] + m2[2];
    return dept.head;
  }
  function detectPriority(text) {
    var t = String(text || '');
    if (/(긴급|급하게|급히|급한|최우선|즉시|ASAP|오늘\s*까지)/.test(t)) return '긴급';
    if (/(중요|반드시|꼭\s|필수)/.test(t)) return '중요';
    return '보통';
  }
  function cleanTitle(text) {
    var t = ' ' + String(text || '') + ' ';
    t = t.replace(/[가-힣]{2,4}\s*(?:본부장|실장|부장|팀장|차장|과장|대리)\s*(?:에게|한테|께)?/g, ' ');
    t = t.replace(/(에게|한테|께)/g, ' ');
    t = t.replace(/(오늘|내일|모레|그제|어제|이번\s*주|다음\s*주|담주|이번주|다음주)?\s*(?:월|화|수|목|금|토|일)요일/g, ' ');
    t = t.replace(/\d{4}\s*년\s*\d{1,2}\s*월\s*\d{1,2}\s*일/g, ' ').replace(/\d{1,2}\s*월\s*\d{1,2}\s*일/g, ' ');
    t = t.replace(/\d+\s*일\s*(뒤|후|이내|전)/g, ' ');
    t = t.replace(/(이번\s*달\s*말|이달\s*말|월말|이번\s*주\s*말|주말)/g, ' ');
    t = t.replace(/(긴급하게|급하게|급히|최우선으로|중요하게)/g, ' ');
    t = t.replace(/\s*(까지|안으로|내로)\s*/g, ' ');
    t = t.replace(/(해\s*줘|해줘|해라|해|하세요|하도록|부탁해|부탁합니다|부탁드려|바랍니다|보고해|보고\s*주세요|보고|챙겨줘|챙겨|정리해|점검해|확인해|제출해|알려줘)\s*$/g, ' ');
    t = t.replace(/^(급한\s*건|긴급\s*건|중요\s*건)[,:\s]*/g, ' ');
    t = t.replace(/\s+/g, ' ').trim();
    if (t.length > 48) t = t.slice(0, 46) + '…';
    return t || String(text || '').trim().slice(0, 48);
  }

  function parseDirective(text, baseISO, fallbackDept) {
    var base = baseISO || U.todayISO();
    var dept = detectDept(text) || deptOf(fallbackDept || 'sales');
    var due = U.parseDateText(text, base, 'future') || U.addDaysISO(base, 3);
    var priority = detectPriority(text);
    var assignee = detectAssignee(text, dept);
    var bodyText = String(text || '');
    if (assignee && bodyText.indexOf(assignee) >= 0) bodyText = bodyText.split(assignee).join(' ');
    var title = cleanTitle(bodyText);
    return {
      dept: dept.key, assignee: assignee, title: title, what: title, why: '',
      expected: '숫자·일정·담당이 담긴 1장 보고', how: '기한 내 정리 후 카톡·메일로 보고', due: due, priority: priority
    };
  }

  function directiveMessage(d) {
    var dept = deptOf(d.dept);
    var dd = U.ddayInfo(d.due);
    var lines = [];
    lines.push('[' + dept.label + ' ' + (d.assignee || dept.head) + '] 업무 지시');
    lines.push('📌 ' + d.title);
    lines.push('• 마감: ' + (d.due ? U.fmtDate(d.due, true) + ' (' + dd.label + ')' : '미정'));
    lines.push('• 우선순위: ' + d.priority);
    lines.push('• 내용: ' + (d.what || d.title));
    if (d.why) lines.push('• 목적: ' + d.why);
    if (d.expected) lines.push('• 기대 결과: ' + d.expected);
    if (d.how) lines.push('• 방법: ' + d.how);
    lines.push('');
    lines.push('진행 상황은 마감 전에 한 번 공유 부탁드립니다. 감사합니다.');
    lines.push('— ' + (d.sender || '오너'));
    return lines.join('\n');
  }
  function followupMessage(d) {
    var dept = deptOf(d.dept);
    var dd = U.ddayInfo(d.due);
    var lines = [];
    lines.push(dept.head + (d.assignee && d.assignee.indexOf('부장') < 0 && d.assignee.indexOf('팀장') < 0 ? ' / ' + d.assignee : '') + '님, "' + d.title + '" 건 진행 상황 확인드립니다.');
    lines.push('• 마감: ' + (d.due ? U.fmtDate(d.due, true) + ' (' + dd.label + ')' : '미정'));
    lines.push('• 현재 상태: ' + d.status);
    if (d.expected) lines.push('• 기대 결과: ' + d.expected);
    lines.push('');
    lines.push('마감까지 잘 진행되고 있는지, 막히는 부분이 있으면 편하게 말씀 주세요. 오늘 중으로 간단히 회신 부탁드립니다.');
    return lines.join('\n');
  }
  function deptRanking(dirs) {
    var map = {};
    dirs.forEach(function (d) {
      if (!map[d.dept]) map[d.dept] = { total: 0, done: 0 };
      map[d.dept].total++;
      if (d.status === '완료') map[d.dept].done++;
    });
    return Object.keys(map).map(function (k) {
      return { dept: deptOf(k), total: map[k].total, done: map[k].done, pct: Math.round(map[k].done / map[k].total * 100) };
    }).sort(function (a, b) { return b.pct === a.pct ? b.total - a.total : b.pct - a.pct; });
  }

  OT.register('executive', {
    tab: '오너 지시', name: '오너·임원 → 부장 10초 지시 보드', icon: '⚡',
    title: '⚡ 오너·임원 → 부장 10초 지시 보드',
    kicker: '오너 · 임원 파트',
    subtitle: '“영업부장에게 금요일까지 12월 매출 보고서 받아서 보고” 한 마디면 부서·담당·마감·우선순위가 5W1H 지시서로 정리되고, 부장에게 보낼 카톡·슬랙 문구를 원탭으로 복사해요.',
    chips: ['음성·원탭 지시 생성', '5W1H 지시서 복사', '지연·오늘 마감 트래킹', '부서별 실행률 리포트'],
    accent: { main: '#1F2A5C', soft: '#EAECF7', deep: '#141C42', ring: '#CBD1EA' },

    mount: function (root) {
      var state = {
        dirs: OT.store.get(K_DIR, []),
        lastDept: OT.store.get(K_LAST, 'sales'),
        presetDept: OT.store.get(K_LAST, 'sales'),
        filter: 'all',
        preview: null,
        editId: null,
        lastMsg: ''
      };
      var rec = null;
      function save() { OT.store.set(K_DIR, state.dirs); }

      root.innerHTML =
        '<div class="mod-head">' +
          '<div class="mod-ico">⚡</div>' +
          '<div><div class="mod-name">오너·임원 → 부장 10초 지시 보드</div><div class="mod-desc">구두·카톡 지시가 묻히지 않게. 10초 만에 지시서를 만들고 마감까지 챙깁니다.</div></div>' +
        '</div>' +
        '<section class="card tint">' +
          '<div class="card-h wrap"><h2 class="card-title"><span class="num">1</span>10초 지시 만들기</h2><span class="badge badge-accent">음성 · 문장</span></div>' +
          '<div class="voice-card">' +
            '<div class="voice-top">' +
              '<button type="button" class="mic-btn" id="exMic" aria-label="음성으로 지시 말하기">' + MIC_SVG + '</button>' +
              '<div class="voice-copy"><strong id="exMicTitle">눌러서 지시 말하기</strong><span>“영업부장에게 이번 주 금요일까지 12월 매출 보고서 정리해줘”처럼 말해 주세요.</span></div>' +
            '</div>' +
            '<div class="voice-live" id="exLive" hidden aria-live="polite"></div>' +
            '<div class="voice-text-row">' +
              '<input class="input" id="exText" type="text" autocomplete="off" placeholder="예: 영업부장에게 금요일까지 12월 매출 보고서 정리해줘" aria-label="지시 문장 입력">' +
              '<button type="button" class="btn btn-primary btn-auto" id="exParse">정리</button>' +
            '</div>' +
            '<div class="voice-note">💡 음성 인식이 안 되는 브라우저에서는 문장 입력으로 똑같이 정리돼요.</div>' +
          '</div>' +
          '<hr class="section-rule">' +
          '<div class="field-label mb-10">한 번에 누르는 원탭 지시 프리셋</div>' +
          '<div class="chips mb-10" id="exDeptChips">' +
            DEPTS.map(function (d) { return '<button type="button" class="chip chip-mini' + (d.key === state.presetDept ? ' active' : '') + '" data-act="preset-dept" data-k="' + d.key + '">' + d.icon + ' ' + d.label + '</button>'; }).join('') +
          '</div>' +
          '<div class="chips" id="exPresets"></div>' +
          '<div id="exPreview" aria-live="polite"></div>' +
        '</section>' +
        '<section class="card" id="exDash"></section>' +
        '<section class="card">' +
          '<div class="card-h wrap"><h2 class="card-title"><span class="num">2</span>지시 현황 <span class="muted small" id="exCount" style="font-weight:600"></span></h2></div>' +
          '<div class="seg mb-10" id="exFilterSeg">' +
            '<button type="button" data-f="all">전체</button>' +
            '<button type="button" data-f="overdue">지연</button>' +
            '<button type="button" data-f="today">오늘 마감</button>' +
            '<button type="button" data-f="review">검토 대기</button>' +
            '<button type="button" data-f="done">완료</button>' +
          '</div>' +
          '<div class="list" id="exList"></div>' +
        '</section>';

      var $ = function (sel) { return root.querySelector(sel); };
      var previewEl = $('#exPreview'), presetsEl = $('#exPresets'), dashEl = $('#exDash'), listEl = $('#exList');

      /* ── 프리셋 ── */
      function renderPresets() {
        var d = deptOf(state.presetDept);
        presetsEl.innerHTML = d.presets.map(function (p, i) {
          return '<button type="button" class="chip" data-act="preset" data-p="' + i + '">' + U.esc(p) + ' <span class="muted" style="font-weight:600">→ ' + U.esc(d.head) + '</span></button>';
        }).join('');
        Array.prototype.forEach.call($('#exDeptChips').querySelectorAll('button'), function (b) {
          b.classList.toggle('active', b.getAttribute('data-k') === state.presetDept);
        });
      }

      /* ── 미리보기 (구조화 확인) ── */
      function renderPreview() {
        var p = state.preview;
        if (!p) { previewEl.innerHTML = ''; return; }
        var deptOpts = DEPTS.map(function (d) { return '<option value="' + d.key + '"' + (d.key === p.dept ? ' selected' : '') + '>' + d.icon + ' ' + d.label + ' · ' + d.head + '</option>'; }).join('');
        var prioChips = PRIORITIES.map(function (x) { return '<button type="button" class="chip chip-mini' + (p.priority === x ? ' active' : '') + '" data-act="prio" data-v="' + x + '">' + x + '</button>'; }).join('');
        previewEl.innerHTML =
          '<div class="parse-preview">' +
            '<div class="parse-head"><strong>⚡ 5W1H 지시서로 정리했어요</strong><button type="button" class="icon-btn plain" data-act="ex-cancel" aria-label="닫기">✕</button></div>' +
            '<div class="parse-tags">' +
              '<span class="badge badge-accent">' + U.esc(deptOf(p.dept).label) + '</span>' +
              '<span class="badge badge-' + prioCls(p.priority) + '">' + U.esc(p.priority) + '</span>' +
              '<span class="badge badge-' + (U.ddayInfo(p.due).cls === 'neutral' ? 'neutral' : U.ddayInfo(p.due).cls) + '">' + U.esc(U.ddayInfo(p.due).label) + '</span>' +
            '</div>' +
            '<div class="form-grid cols-2">' +
              '<div class="field"><label for="pvDept">부서</label><select class="select input-sm" id="pvDept" data-pv="dept">' + deptOpts + '</select></div>' +
              '<div class="field"><label for="pvAssignee">담당(부장·팀장)</label><input class="input input-sm" id="pvAssignee" type="text" data-pv="assignee" value="' + U.esc(p.assignee) + '"></div>' +
              '<div class="field span-2"><label for="pvTitle">지시 제목</label><input class="input input-sm" id="pvTitle" type="text" data-pv="title" value="' + U.esc(p.title) + '"></div>' +
              '<div class="field"><label for="pvDue">마감일</label><input class="input input-sm" id="pvDue" type="date" data-pv="due" value="' + U.esc(p.due) + '"></div>' +
              '<div class="field"><label>우선순위</label><div class="chips" id="pvPrio">' + prioChips + '</div></div>' +
              '<div class="field span-2"><label for="pvWhat">무엇을 (What)</label><textarea class="textarea" id="pvWhat" data-pv="what" rows="2">' + U.esc(p.what) + '</textarea></div>' +
              '<div class="field"><label for="pvWhy">왜 (Why · 선택)</label><input class="input input-sm" id="pvWhy" type="text" data-pv="why" value="' + U.esc(p.why) + '" placeholder="예: 연말 정산 전에 누락을 막으려고"></div>' +
              '<div class="field"><label for="pvExpected">기대 결과 (Expected)</label><input class="input input-sm" id="pvExpected" type="text" data-pv="expected" value="' + U.esc(p.expected) + '"></div>' +
              '<div class="field span-2"><label for="pvHow">어떻게 (How)</label><input class="input input-sm" id="pvHow" type="text" data-pv="how" value="' + U.esc(p.how) + '"></div>' +
            '</div>' +
            '<div class="btn-group mt-10"><button type="button" class="btn btn-ghost" data-act="ex-cancel">취소</button><button type="button" class="btn btn-primary" data-act="ex-save">지시 등록</button></div>' +
          '</div>';
      }

      /* ── 대시보드 ── */
      function renderDash() {
        var dirs = state.dirs;
        var today = U.todayISO();
        var overdue = dirs.filter(function (d) { return d.status !== '완료' && d.due && d.due < today; }).length;
        var todayCnt = dirs.filter(function (d) { return d.status !== '완료' && d.due === today; }).length;
        var review = dirs.filter(function (d) { return d.status === '검토'; }).length;
        var done = dirs.filter(function (d) { return d.status === '완료'; }).length;
        var rank = deptRanking(dirs);
        var bars = rank.map(function (r) {
          return '<div class="bar-row"><span class="bar-label">' + r.dept.icon + ' ' + U.esc(r.dept.label) + '</span><div class="bar-track"><div class="bar-fill" style="width:' + r.pct + '%;background:' + r.dept.color + '"></div></div><span class="bar-val">' + r.pct + '% · ' + r.done + '/' + r.total + '</span></div>';
        }).join('');
        dashEl.innerHTML =
          '<div class="card-h wrap"><div><div class="card-kicker">한눈에 현황</div><h2 class="card-title">지시 트래킹 대시보드</h2></div>' +
            '<span class="pill-note">오늘 ' + U.fmtDate(today, false) + '</span></div>' +
          '<div class="stat-grid four" style="grid-template-columns:none">' +
            '<div class="stat ' + (overdue ? 'danger' : '') + '"><div class="stat-label">지연</div><div class="stat-value">' + overdue + '</div><div class="stat-note">마감 초과</div></div>' +
            '<div class="stat ' + (todayCnt ? 'warn' : '') + '"><div class="stat-label">오늘 마감</div><div class="stat-value">' + todayCnt + '</div><div class="stat-note">오늘까지</div></div>' +
            '<div class="stat ' + (review ? 'warn' : '') + '"><div class="stat-label">검토 대기</div><div class="stat-value">' + review + '</div><div class="stat-note">내 확인 필요</div></div>' +
            '<div class="stat good"><div class="stat-label">완료</div><div class="stat-value">' + done + '</div><div class="stat-note">전체 ' + dirs.length + '건</div></div>' +
          '</div>' +
          (bars ? '<hr class="section-rule"><div class="card-title" style="font-size:13.5px;margin-bottom:8px">부서별 실행률 랭킹</div><div class="col" style="gap:7px">' + bars + '</div>' : '<p class="help mt-10">지시를 등록하면 부서별 실행률이 여기에 쌓여요.</p>');
      }

      /* ── 목록 ── */
      function filtered() {
        var today = U.todayISO();
        var list = state.dirs.slice();
        if (state.filter === 'overdue') list = list.filter(function (d) { return d.status !== '완료' && d.due && d.due < today; });
        else if (state.filter === 'today') list = list.filter(function (d) { return d.status !== '완료' && d.due === today; });
        else if (state.filter === 'review') list = list.filter(function (d) { return d.status === '검토'; });
        else if (state.filter === 'done') list = list.filter(function (d) { return d.status === '완료'; });
        list.sort(function (a, b) {
          if ((a.status === '완료') !== (b.status === '완료')) return a.status === '완료' ? 1 : -1;
          var ad = a.due || '9999-12-31', bd = b.due || '9999-12-31';
          return ad === bd ? (b.createdAt || 0) - (a.createdAt || 0) : (ad < bd ? -1 : 1);
        });
        return list;
      }
      function renderList() {
        var list = filtered();
        var cnt = $('#exCount'); if (cnt) cnt.textContent = list.length + '건';
        Array.prototype.forEach.call(root.querySelectorAll('#exFilterSeg button'), function (b) {
          b.classList.toggle('active', b.getAttribute('data-f') === state.filter);
        });
        if (!list.length) {
          listEl.innerHTML = '<div class="empty"><b>' + (state.dirs.length ? '조건에 맞는 지시가 없어요' : '아직 등록된 지시가 없어요') + '</b>' + (state.dirs.length ? '다른 필터를 눌러 보세요.' : '위에서 말하거나 프리셋을 눌러 첫 지시를 내려 보세요.') + '</div>';
          return;
        }
        var today = U.todayISO();
        listEl.innerHTML = list.map(function (d) {
          var dept = deptOf(d.dept);
          var dd = d.status === '완료' ? { label: '완료', cls: 'good' } : U.ddayInfo(d.due, today);
          var ddCls = dd.cls === 'neutral' ? 'neutral' : (dd.cls === 'good' ? 'good' : dd.cls);
          var next = nextStatus(d.status);
          return '<div class="item" style="flex-direction:column;align-items:stretch">' +
            '<div class="row top" style="gap:10px">' +
              '<span class="badge" style="background:' + dept.soft + ';color:' + dept.color + ';padding:5px 8px;min-height:28px">' + dept.icon + ' ' + U.esc(dept.label) + '</span>' +
              '<div class="grow">' +
                '<div class="item-title">' + U.esc(d.title) + '</div>' +
                '<div class="item-sub">' + U.esc(d.assignee || dept.head) + ' · 우선순위 <span class="badge badge-' + prioCls(d.priority) + '">' + U.esc(d.priority) + '</span> · 상태 <span class="badge badge-' + statusCls(d.status) + '">' + U.esc(d.status) + '</span></div>' +
              '</div>' +
              '<span class="badge badge-' + ddCls + '">' + U.esc(dd.label) + '</span>' +
            '</div>' +
            (d.expected || d.why || d.what ? '<div class="item-sub" style="margin-top:8px">' +
              (d.what ? '<span style="color:var(--text)">• 내용: ' + U.esc(d.what) + '</span><br>' : '') +
              (d.why ? '• 목적: ' + U.esc(d.why) + '<br>' : '') +
              (d.expected ? '• 기대 결과: ' + U.esc(d.expected) : '') +
            '</div>' : '') +
            '<div class="row wrap mt-10" style="gap:6px">' +
              (d.status !== '완료' ? '<button type="button" class="btn btn-soft btn-sm" data-act="advance" data-id="' + U.esc(d.id) + '">→ ' + next + '로</button>' : '') +
              '<button type="button" class="btn btn-ghost btn-sm" data-act="msg" data-id="' + U.esc(d.id) + '">📋 지시서</button>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-act="nudge" data-id="' + U.esc(d.id) + '">💬 확인 요청</button>' +
              '<button type="button" class="icon-btn" data-act="edit" data-id="' + U.esc(d.id) + '" aria-label="수정">✎</button>' +
              '<button type="button" class="icon-btn danger" data-act="del" data-id="' + U.esc(d.id) + '" aria-label="삭제">🗑</button>' +
            '</div>' +
          '</div>';
        }).join('');
      }
      function renderAll() { renderDash(); renderList(); }

      /* ── 지시 시작 (문장/프리셋/음성) ── */
      function startFromText(text) {
        var t = (text || '').trim();
        if (!t) { ui.toast('예: 영업부장에게 금요일까지 12월 매출 보고서 정리해줘'); return; }
        state.preview = parseDirective(t, U.todayISO(), state.lastDept);
        state.lastDept = state.preview.dept; OT.store.set(K_LAST, state.lastDept);
        renderPreview();
        var pv = previewEl.querySelector('.parse-preview');
        if (pv && pv.scrollIntoView) setTimeout(function () { pv.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 30);
      }
      function openEdit(d) {
        ui.openSheet({
          title: '지시 수정',
          body:
            '<div class="form-grid cols-2">' +
              '<div class="field"><label for="edDept">부서</label><select class="select input-sm" id="edDept">' + DEPTS.map(function (x) { return '<option value="' + x.key + '"' + (x.key === d.dept ? ' selected' : '') + '>' + x.icon + ' ' + x.label + '</option>'; }).join('') + '</select></div>' +
              '<div class="field"><label for="edAssignee">담당</label><input class="input input-sm" id="edAssignee" type="text" value="' + U.esc(d.assignee) + '"></div>' +
              '<div class="field span-2"><label for="edTitle">제목</label><input class="input input-sm" id="edTitle" type="text" value="' + U.esc(d.title) + '"></div>' +
              '<div class="field"><label for="edDue">마감일</label><input class="input input-sm" id="edDue" type="date" value="' + U.esc(d.due || '') + '"></div>' +
              '<div class="field"><label for="edPrio">우선순위</label><select class="select input-sm" id="edPrio">' + PRIORITIES.map(function (x) { return '<option' + (x === d.priority ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>' +
              '<div class="field span-2"><label for="edStatus">상태</label><select class="select input-sm" id="edStatus">' + STATUSES.map(function (x) { return '<option' + (x === d.status ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></div>' +
              '<div class="field span-2"><label for="edWhat">무엇을 (What)</label><textarea class="textarea" id="edWhat" rows="2">' + U.esc(d.what) + '</textarea></div>' +
              '<div class="field"><label for="edWhy">왜 (Why)</label><input class="input input-sm" id="edWhy" type="text" value="' + U.esc(d.why || '') + '"></div>' +
              '<div class="field"><label for="edExpected">기대 결과</label><input class="input input-sm" id="edExpected" type="text" value="' + U.esc(d.expected || '') + '"></div>' +
              '<div class="field span-2"><label for="edHow">어떻게 (How)</label><input class="input input-sm" id="edHow" type="text" value="' + U.esc(d.how || '') + '"></div>' +
            '</div>' +
            '<div class="sheet-actions"><button type="button" class="btn btn-ghost" data-sheet-close="1">취소</button><button type="button" class="btn btn-primary" id="edSave">저장</button></div>',
          onMount: function (sheet) {
            sheet.querySelector('#edSave').addEventListener('click', function () {
              d.dept = sheet.querySelector('#edDept').value;
              d.assignee = sheet.querySelector('#edAssignee').value.trim() || deptOf(d.dept).head;
              d.title = sheet.querySelector('#edTitle').value.trim() || d.title;
              d.due = sheet.querySelector('#edDue').value || '';
              d.priority = sheet.querySelector('#edPrio').value;
              var ns = sheet.querySelector('#edStatus').value;
              if (ns === '완료' && d.status !== '완료') d.doneAt = Date.now();
              d.status = ns;
              d.what = sheet.querySelector('#edWhat').value.trim();
              d.why = sheet.querySelector('#edWhy').value.trim();
              d.expected = sheet.querySelector('#edExpected').value.trim();
              d.how = sheet.querySelector('#edHow').value.trim();
              d.updatedAt = Date.now();
              save(); ui.closeSheet(); renderAll(); ui.toast('수정했어요 ✓');
            });
          }
        });
      }

      /* ── 이벤트 ── */
      root.addEventListener('click', function (ev) {
        var btn = ev.target.closest ? ev.target.closest('[data-act]') : null;
        if (!btn || !root.contains(btn)) return;
        var act = btn.getAttribute('data-act');
        var id = btn.getAttribute('data-id');

        if (act === 'preset-dept') {
          state.presetDept = btn.getAttribute('data-k');
          state.lastDept = state.presetDept; OT.store.set(K_LAST, state.lastDept);
          renderPresets(); return;
        }
        if (act === 'preset') {
          var pd = deptOf(state.presetDept);
          var pt = pd.presets[Number(btn.getAttribute('data-p'))] || '';
          if (!pt) return;
          state.preview = parseDirective(pt, U.todayISO(), pd.key);
          state.preview.dept = pd.key;
          state.preview.assignee = pd.head;
          state.preview.title = pt;
          state.preview.what = pt;
          renderPreview();
          return;
        }
        if (act === 'prio') {
          if (state.preview) { state.preview.priority = btn.getAttribute('data-v'); renderPreview(); }
          return;
        }
        if (act === 'ex-cancel') { state.preview = null; renderPreview(); return; }
        if (act === 'ex-save') {
          var p = state.preview; if (!p) return;
          if (!p.title) { ui.toast('지시 제목을 입력해 주세요'); return; }
          var rec2 = {
            id: U.uid('dir'), dept: p.dept, assignee: p.assignee || deptOf(p.dept).head, title: p.title,
            what: p.what || p.title, why: p.why || '', expected: p.expected || '', how: p.how || '',
            due: p.due || '', priority: p.priority || '보통', status: '대기', createdAt: Date.now(), updatedAt: Date.now()
          };
          state.dirs.push(rec2); save();
          state.lastDept = rec2.dept; OT.store.set(K_LAST, rec2.dept);
          state.presetDept = rec2.dept;
          state.preview = null; renderPreview(); renderPresets(); renderAll();
          var inp = $('#exText'); if (inp) inp.value = '';
          ui.toast('지시를 등록했어요 ✓'); return;
        }
        if (act === 'advance') {
          var d = state.dirs.filter(function (x) { return x.id === id; })[0];
          if (!d) return;
          d.status = nextStatus(d.status); d.updatedAt = Date.now();
          if (d.status === '완료') d.doneAt = Date.now();
          save(); renderAll(); ui.toast('상태를 「' + d.status + '」(으)로 바꿨어요');
          return;
        }
        if (act === 'msg') {
          var d2 = state.dirs.filter(function (x) { return x.id === id; })[0];
          if (d2) { state.lastMsg = directiveMessage(d2); ui.copyText(state.lastMsg); }
          return;
        }
        if (act === 'nudge') {
          var d3 = state.dirs.filter(function (x) { return x.id === id; })[0];
          if (d3) { state.lastMsg = followupMessage(d3); ui.copyText(state.lastMsg); }
          return;
        }
        if (act === 'edit') { var d4 = state.dirs.filter(function (x) { return x.id === id; })[0]; if (d4) openEdit(d4); return; }
        if (act === 'del') {
          var d5 = state.dirs.filter(function (x) { return x.id === id; })[0];
          if (!d5) return;
          ui.confirmSheet('지시 삭제', '"' + d5.title + '" 지시를 삭제할까요?', '삭제', function () {
            state.dirs = state.dirs.filter(function (x) { return x.id !== id; });
            save(); renderAll(); ui.toast('삭제했어요');
          });
          return;
        }
      });

      root.addEventListener('input', function (ev) {
        var t = ev.target;
        if (!t || !t.getAttribute) return;
        var pv = t.getAttribute('data-pv');
        if (pv && state.preview) {
          state.preview[pv] = t.value;
          if (pv === 'title' && state.preview.what === state.preview.title) state.preview.what = t.value;
          var p = previewEl.querySelector('.parse-tags');
          if (p && pv === 'due') { p.children[2].textContent = U.ddayInfo(t.value).label; }
          return;
        }
      });
      root.addEventListener('change', function (ev) {
        var t = ev.target;
        if (!t || !t.getAttribute) return;
        if (t.getAttribute('data-pv') === 'dept' && state.preview) {
          var oldDept = state.preview.dept;
          state.preview.dept = t.value;
          var nd = deptOf(t.value);
          if (!state.preview.assignee || state.preview.assignee === deptOf(oldDept).head) {
            state.preview.assignee = nd.head;
          }
          renderPreview();
        }
      });

      var microBtn = $('#exMic'), liveEl = $('#exLive'), micTitle = $('#exMicTitle'), textInput = $('#exText');
      function stopRecUi() { microBtn.classList.remove('rec'); micTitle.textContent = '눌러서 지시 말하기'; liveEl.hidden = true; }
      microBtn.addEventListener('click', function () {
        if (rec) { try { rec.stop(); } catch (e) {} rec = null; stopRecUi(); return; }
        if (!OT.speech.supported()) {
          OT.openVoiceFallback({
            title: '문장으로 지시해 주세요',
            note: '이 브라우저에서는 음성 인식을 쓸 수 없어요. 말하듯 문장을 입력하면 똑같이 정리해 드려요.',
            placeholder: '예: 영업부장에게 금요일까지 12월 매출 보고서 정리해줘',
            value: textInput.value,
            confirmLabel: '지시 정리',
            onSubmit: function (val) { textInput.value = val; startFromText(val); }
          });
          return;
        }
        var started = false;
        rec = OT.speech.start({
          onStart: function () { started = true; microBtn.classList.add('rec'); micTitle.textContent = '듣고 있어요… (다시 누르면 멈춤)'; liveEl.hidden = false; liveEl.textContent = '지시를 말씀해 주세요…'; },
          onResult: function (t) { liveEl.hidden = false; liveEl.textContent = t || '지시를 말씀해 주세요…'; },
          onError: function (err) {
            rec = null; stopRecUi();
            if (err === 'not-allowed' || err === 'service-not-allowed') ui.toast('마이크 권한을 허용해 주세요');
            else if (err === 'no-speech' || err === 'aborted') return;
            OT.openVoiceFallback({
              title: '문장으로 지시해 주세요',
              note: '음성 인식을 쓸 수 없어 문장 입력으로 전환했어요. 말하듯 적으면 똑같이 정리해 드려요.',
              placeholder: '예: 영업부장에게 금요일까지 12월 매출 보고서 정리해줘',
              value: textInput.value, confirmLabel: '지시 정리',
              onSubmit: function (val) { textInput.value = val; startFromText(val); }
            });
          },
          onEnd: function (t) {
            rec = null; stopRecUi();
            if (t) { textInput.value = t; startFromText(t); }
            else if (started) ui.toast('잘 들리지 않았어요. 다시 시도하거나 문장으로 입력해 주세요');
          }
        });
      });
      $('#exParse').addEventListener('click', function () { startFromText(textInput.value); });
      textInput.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); startFromText(textInput.value); } });
      $('#exFilterSeg').addEventListener('click', function (ev) {
        var b = ev.target.closest ? ev.target.closest('button[data-f]') : null;
        if (!b) return;
        state.filter = b.getAttribute('data-f');
        renderList();
      });

      function quickCopyText() {
        var today = U.todayISO();
        var open = state.dirs.filter(function (d) { return d.status !== '완료'; }).sort(function (a, b) { return (a.due || '9999') < (b.due || '9999') ? -1 : 1; });
        var lines = ['⚡ 오늘의 지시 현황 (' + U.fmtDate(today, false) + ')'];
        if (!open.length) lines.push('• 진행 중인 지시가 없어요.');
        open.slice(0, 8).forEach(function (d) {
          var dd = U.ddayInfo(d.due, today);
          lines.push('• [' + deptOf(d.dept).label + ' · ' + d.assignee + '] ' + d.title + ' — ' + d.status + ' · ' + dd.label);
        });
        lines.push('— 오피스 툴킷 · 오너 지시 보드');
        return lines.join('\n');
      }

      renderPresets();
      renderAll();

      return {
        destroy: function () { if (rec) { try { rec.abort(); } catch (e) {} rec = null; } },
        quickCopy: function () { ui.copyText(quickCopyText()); },
        quickShare: function () { ui.shareText({ title: '오늘의 지시 현황', text: quickCopyText() }); }
      };
    }
  });

  OT.executiveLib = { parseDirective: parseDirective, directiveMessage: directiveMessage, followupMessage: followupMessage, DEPTS: DEPTS };
})();
