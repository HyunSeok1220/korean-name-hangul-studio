/* 📐 기획·디자인 브리프 & 체크리스트 — 1장 기획서 빌더, 디자인 시안 검수, 규격·명암비 치트시트 */
(function () {
  'use strict';
  var U = OT.util, ui = OT.ui;
  var K_BRIEFS = 'planning.briefs', K_BRIEF = 'planning.brief', K_CHECKS = 'planning.checks';

  var TEMPLATES = [
    { key: 'campaign', label: '캠페인', title: '캠페인 기획서', hint: '인스타·블로그·영상 통합 캠페인' },
    { key: 'product', label: '신제품', title: '신제품 출시 기획서', hint: '새 상품·서비스 출시' },
    { key: 'event', label: '이벤트', title: '이벤트 기획서', hint: '프로모션·체험단·공모전' },
    { key: 'weekly', label: '주간 보고', title: '주간 업무 보고', hint: '이번 주 성과와 다음 주 계획' }
  ];
  function templateOf(key) {
    for (var i = 0; i < TEMPLATES.length; i++) if (TEMPLATES[i].key === key) return TEMPLATES[i];
    return TEMPLATES[0];
  }
  function defaultBrief() {
    return { id: '', type: 'campaign', name: '', oneLiner: '', problem: '', target: '', message: '', kpi: '', actions: '', start: U.todayISO(), end: U.addDaysISO(U.todayISO(), 14), budget: '', owner: '', risks: '', savedAt: 0 };
  }
  function normalizeBrief(b) {
    var d = defaultBrief();
    b = b || {};
    Object.keys(d).forEach(function (k) { if (b[k] === undefined || b[k] === null) b[k] = d[k]; });
    return b;
  }

  var CHECK_ITEMS = [
    { id: 'size', text: '플랫폼 규격(픽셀·비율)에 맞는가', sub: '인스타 1080×1350, 쇼츠 1080×1920, OG 1200×630 등' },
    { id: 'msg', text: '핵심 메시지가 한눈에 1개로 읽히는가', sub: '썸네일로 줄여도 3초 안에 이해되는지' },
    { id: 'font', text: '모바일에서 글자가 충분히 큰가', sub: '본문 14px 이상 · 작게 줄여도 읽히는지' },
    { id: 'contrast', text: '글자와 배경의 명암비가 4.5:1 이상인가', sub: '「규격·대비」 탭에서 바로 확인할 수 있어요' },
    { id: 'space', text: '여백과 정렬이 일관되는가', sub: '좌우 마진·요소 간격 통일' },
    { id: 'brand', text: '로고·컬러·폰트가 브랜드 기준과 맞는가', sub: '로고 안전 여백 확보' },
    { id: 'cta', text: '행동 유도(CTA)가 분명한가', sub: '버튼·문구·링크 위치' },
    { id: 'mobile', text: '390px 모바일 화면에서 잘리거나 넘치지 않는가', sub: '실제 휴대폰으로 확인' },
    { id: 'typo', text: '오탈자·맞춤법·숫자·날짜를 확인했는가', sub: '가격·일정·연락처 재확인' },
    { id: 'license', text: '이미지·폰트·아이콘 저작권·라이선스를 확인했는가', sub: '상업용 사용 가능 여부' },
    { id: 'review', text: '최종 카피를 다른 사람이 한 번 더 읽었는가', sub: '담당자·의사결정자 검토' },
    { id: 'twice', text: '두 번 확인(모바일·데스크톱) 후 전달하는가', sub: '한 번 더 보기' }
  ];

  var SIZES = [
    { name: '인스타그램 피드 (4:5)', size: '1080 × 1350', note: '피드에서 가장 크게 보이는 비율' },
    { name: '인스타그램 정사각', size: '1080 × 1080', note: '카드뉴스·프로필 그리드' },
    { name: '인스타 스토리 · 릴스', size: '1080 × 1920', note: '상하단 UI 여백 250px 확보' },
    { name: '유튜브 쇼츠', size: '1080 × 1920', note: '자막은 중앙~하단 안전 영역에' },
    { name: '유튜브 썸네일', size: '1280 × 720', note: '16:9 · 글자 크게, 3단어 이내' },
    { name: '오픈그래프 (링크 미리보기)', size: '1200 × 630', note: '카톡·SNS 링크 카드' },
    { name: 'X(트위터) 헤더', size: '1500 × 500', note: '3:1 비율' },
    { name: '페이스북 커버', size: '851 × 315', note: '모바일·PC 잘림 고려' },
    { name: '명함', size: '90 × 50mm (1063 × 591px)', note: '300dpi 기준 · 도련 3mm 추가' },
    { name: 'A4 포스터', size: '210 × 297mm (2480 × 3508px)', note: '300dpi 기준' }
  ];

  function hexToRgb(hex) {
    var h = String(hex || '').replace('#', '').trim();
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
  }
  function luminance(rgb) {
    function ch(v) { v = v / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * ch(rgb.r) + 0.7152 * ch(rgb.g) + 0.0722 * ch(rgb.b);
  }
  function contrastRatio(hex1, hex2) {
    var a = hexToRgb(hex1), b = hexToRgb(hex2);
    if (!a || !b) return null;
    var la = luminance(a), lb = luminance(b);
    var hi = Math.max(la, lb), lo = Math.min(la, lb);
    return (hi + 0.05) / (lo + 0.05);
  }
  function contrastVerdict(ratio) {
    if (ratio === null) return { label: 'HEX를 확인해 주세요', cls: 'neutral' };
    if (ratio >= 7) return { label: 'AAA 통과 · 아주 좋아요', cls: 'good' };
    if (ratio >= 4.5) return { label: 'AA 통과 · 읽기 편해요', cls: 'good' };
    if (ratio >= 3) return { label: '큰 글자(18px+)만 가능', cls: 'warn' };
    return { label: '대비 부족 · 색을 바꿔 주세요', cls: 'danger' };
  }

  function briefMarkdown(b) {
    var tpl = templateOf(b.type);
    var actions = String(b.actions || '').split(/\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    var period = (b.start || '-') + ' ~ ' + (b.end || '-');
    var lines = [];
    lines.push('# [' + tpl.label + '] ' + (b.name || '프로젝트명'));
    if (b.oneLiner) lines.push('> ' + b.oneLiner);
    lines.push('');
    lines.push('- 작성일: ' + U.fmtDate(U.todayISO(), true));
    if (b.owner) lines.push('- 담당·협업: ' + b.owner);
    lines.push('- 기간: ' + period + (b.end ? ' (' + U.ddayInfo(b.end).label + ')' : ''));
    if (b.budget) lines.push('- 예산: ' + b.budget);
    lines.push('');
    lines.push('## 1. 배경 · 문제');
    lines.push(b.problem || '-');
    lines.push('');
    lines.push('## 2. 타깃');
    lines.push(b.target || '-');
    lines.push('');
    lines.push('## 3. 핵심 메시지');
    lines.push(b.message || '-');
    lines.push('');
    lines.push('## 4. 성공 지표 (KPI)');
    lines.push(b.kpi || '-');
    lines.push('');
    lines.push('## 5. 실행 항목');
    if (actions.length) actions.forEach(function (a) { lines.push('- [ ] ' + a.replace(/^[-*•]\s*/, '')); });
    else lines.push('- [ ] 실행 항목을 입력해 주세요');
    lines.push('');
    lines.push('## 6. 일정');
    lines.push(period + (b.end ? ' · ' + U.ddayInfo(b.end).label : ''));
    lines.push('');
    lines.push('## 7. 예산');
    lines.push(b.budget || '-');
    lines.push('');
    lines.push('## 8. 리스크 · 체크포인트');
    lines.push(b.risks || '-');
    lines.push('');
    lines.push('— 오피스 툴킷 · 1장 기획서');
    return lines.join('\n');
  }
  function briefKakao(b) {
    var tpl = templateOf(b.type);
    var actions = String(b.actions || '').split(/\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    var lines = ['📐 [' + tpl.label + '] ' + (b.name || '프로젝트명')];
    if (b.oneLiner) lines.push('🎯 ' + b.oneLiner);
    if (b.target) lines.push('👥 타깃: ' + b.target);
    if (b.message) lines.push('💬 메시지: ' + b.message);
    if (b.kpi) lines.push('📈 KPI: ' + b.kpi);
    if (actions.length) lines.push('✅ 실행: ' + actions.slice(0, 4).map(function (a) { return a.replace(/^[-*•]\s*/, ''); }).join(' / ') + (actions.length > 4 ? ' 외 ' + (actions.length - 4) + '개' : ''));
    if (b.end) lines.push('📅 ' + (b.start || '-') + ' ~ ' + b.end + ' (' + U.ddayInfo(b.end).label + ')');
    if (b.owner) lines.push('🙋 ' + b.owner);
    lines.push('— 오피스 툴킷 · 1장 기획서');
    return lines.join('\n');
  }

  function loadChecks() {
    var c = OT.store.get(K_CHECKS, null);
    if (!c || typeof c !== 'object') c = { checked: {}, custom: [] };
    if (!c.checked) c.checked = {};
    if (!Array.isArray(c.custom)) c.custom = [];
    return c;
  }

  OT.register('planning', {
    tab: '기획·디자인', name: '기획·디자인 브리프 & 체크리스트', icon: '📐',
    title: '📐 기획·디자인 브리프 & 체크리스트',
    kicker: '기획 · 디자인 파트',
    subtitle: '질문에 답하면 1장 기획서가 자동으로 완성되고, 시안 검수 체크리스트와 매체별 규격·명암비 4.5:1 확인까지 한 화면에서 끝내요.',
    chips: ['1장 기획서 빌더', '시안 검수 체크리스트', '규격·명암비 치트시트', '마크다운·퀵쉐어'],
    accent: { main: '#3B5B8C', soft: '#EAF0F8', deep: '#243B5E', ring: '#C9D8EA' },

    mount: function (root) {
      var state = {
        briefs: OT.store.get(K_BRIEFS, []),
        brief: normalizeBrief(OT.store.get(K_BRIEF, null)),
        checks: loadChecks(),
        tab: 'brief',
        fg: '#131A2B', bg: '#FFFFFF'
      };
      var saveBriefDraft = U.debounce(function () { OT.store.set(K_BRIEF, state.brief); }, 300);
      function saveChecks() { OT.store.set(K_CHECKS, state.checks); }
      function saveBriefs() { OT.store.set(K_BRIEFS, state.briefs); }

      root.innerHTML =
        '<div class="mod-head">' +
          '<div class="mod-ico">📐</div>' +
          '<div><div class="mod-name">기획·디자인 브리프 & 체크리스트</div><div class="mod-desc">흩어진 아이디어를 1장 기획서로, 시안은 빠짐없이 검수까지.</div></div>' +
        '</div>' +
        '<div class="seg mb-14" id="planSeg" role="tablist" aria-label="기획 도구 선택">' +
          '<button type="button" data-tab="brief" role="tab">1장 기획서</button>' +
          '<button type="button" data-tab="check" role="tab">시안 검수</button>' +
          '<button type="button" data-tab="size" role="tab">규격·대비</button>' +
        '</div>' +
        '<div id="planBody"></div>';

      var body = root.querySelector('#planBody');
      var seg = root.querySelector('#planSeg');
      var $ = function (sel) { return root.querySelector(sel); };

      function renderSeg() {
        Array.prototype.forEach.call(seg.querySelectorAll('button'), function (b) {
          var on = b.getAttribute('data-tab') === state.tab;
          b.classList.toggle('active', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
      }
      function render() {
        renderSeg();
        if (state.tab === 'brief') renderBrief();
        else if (state.tab === 'check') renderCheck();
        else renderSize();
      }

      /* ───────────── 1장 기획서 ───────────── */
      function renderDocPreview() {
        var el = $('#planPreview');
        if (!el) return;
        var b = state.brief, tpl = templateOf(b.type);
        var actions = String(b.actions || '').split(/\n/).map(function (s) { return s.trim(); }).filter(Boolean);
        el.innerHTML =
          '<div class="doc-preview">' +
            '<div class="card-kicker">' + U.esc(tpl.title) + '</div>' +
            '<h3>' + U.esc(b.name || '프로젝트명을 입력하세요') + '</h3>' +
            '<div class="doc-meta">' + (b.oneLiner ? U.esc(b.oneLiner) + ' · ' : '') + U.esc(b.start || '-') + ' ~ ' + U.esc(b.end || '-') + (b.end ? ' (' + U.ddayInfo(b.end).label + ')' : '') + '</div>' +
            '<h4>배경 · 문제</h4><p>' + U.esc(b.problem || '—') + '</p>' +
            '<h4>타깃</h4><p>' + U.esc(b.target || '—') + '</p>' +
            '<h4>핵심 메시지</h4><p>' + U.esc(b.message || '—') + '</p>' +
            '<h4>성공 지표 KPI</h4><p>' + U.esc(b.kpi || '—') + '</p>' +
            '<h4>실행 항목</h4>' + (actions.length ? '<ul style="margin:4px 0 0;padding-left:18px">' + actions.map(function (a) { return '<li style="font-size:13.5px;color:var(--text)">' + U.esc(a.replace(/^[-*•]\s*/, '')) + '</li>'; }).join('') + '</ul>' : '<p>—</p>') +
            '<h4>예산 · 담당</h4><p>' + U.esc([b.budget, b.owner].filter(Boolean).join(' · ') || '—') + '</p>' +
            '<h4>리스크 · 체크포인트</h4><p>' + U.esc(b.risks || '—') + '</p>' +
          '</div>';
      }

      function renderBrief() {
        var b = state.brief;
        var tplChips = TEMPLATES.map(function (t) {
          return '<button type="button" class="chip' + (b.type === t.key ? ' active' : '') + '" data-act="tpl" data-t="' + t.key + '">' + t.label + '</button>';
        }).join('');
        var actionsCount = String(b.actions || '').split(/\n/).filter(function (s) { return s.trim(); }).length;
        var savedHtml = state.briefs.length
          ? '<hr class="section-rule"><div class="card-title" style="font-size:14px;margin-bottom:8px">저장한 기획서 <span class="muted small" style="font-weight:600">' + state.briefs.length + '건</span></div><div class="list">' +
            state.briefs.slice().reverse().map(function (sb) {
              return '<div class="item"><div class="item-main"><div class="item-title">' + U.esc(sb.name || '제목 없음') + ' <span class="badge badge-neutral">' + templateOf(sb.type).label + '</span></div>' +
                '<div class="item-sub">' + U.esc(U.fmtDate(U.toISO(sb.savedAt ? new Date(sb.savedAt) : new Date()), false)) + ' 저장 · ' + U.esc((sb.oneLiner || '').slice(0, 40)) + '</div></div>' +
                '<div class="item-actions"><button type="button" class="icon-btn" data-act="brief-load" data-id="' + U.esc(sb.id) + '" aria-label="불러오기">↩</button>' +
                '<button type="button" class="icon-btn danger" data-act="brief-del" data-id="' + U.esc(sb.id) + '" aria-label="삭제">🗑</button></div></div>';
            }).join('') + '</div>'
          : '<hr class="section-rule"><div class="empty"><b>저장한 기획서가 없어요</b>기획서를 쓰고 「기획서 저장」을 누르면 여기에 모여요.</div>';

        body.innerHTML =
          '<section class="card tint">' +
            '<div class="card-h wrap"><h2 class="card-title"><span class="num">1</span>1장 기획서 빌더</h2><span class="badge badge-accent">' + U.esc(templateOf(b.type).hint) + '</span></div>' +
            '<div class="field-label mb-10">목적을 고르면 질문이 바뀌어요</div>' +
            '<div class="chips mb-14">' + tplChips + '</div>' +
            '<div class="form-grid cols-2">' +
              '<div class="field span-2"><label for="pbName">프로젝트명 *</label><input class="input" id="pbName" type="text" data-b="name" value="' + U.esc(b.name) + '" placeholder="예: 12월 연말 감사 캠페인"></div>' +
              '<div class="field span-2"><label for="pbOne">한 줄 목표</label><input class="input" id="pbOne" type="text" data-b="oneLiner" value="' + U.esc(b.oneLiner) + '" placeholder="예: 2주 만에 인스타 팔로워 1,000명 늘리기"></div>' +
              '<div class="field span-2"><label for="pbProblem">① 왜 지금 이걸 해야 하나요? (배경·문제)</label><textarea class="textarea" id="pbProblem" data-b="problem" rows="2" placeholder="예: 연말 시즌인데 채널 노출이 줄고 신규 유입이 없다">' + U.esc(b.problem) + '</textarea></div>' +
              '<div class="field"><label for="pbTarget">② 누구에게 보여줄까요? (타깃)</label><input class="input" id="pbTarget" type="text" data-b="target" value="' + U.esc(b.target) + '" placeholder="예: 30~40대 직장인"></div>' +
              '<div class="field"><label for="pbKpi">③ 성공을 무엇으로 확인할까요? (KPI)</label><input class="input" id="pbKpi" type="text" data-b="kpi" value="' + U.esc(b.kpi) + '" placeholder="예: 저장 300·프로필 방문 1,000"></div>' +
              '<div class="field span-2"><label for="pbMessage">④ 한 문장으로 전하고 싶은 건? (핵심 메시지)</label><textarea class="textarea" id="pbMessage" data-b="message" rows="2" placeholder="예: 연말 정산 전에 꼭 챙겨야 할 3가지를 알려드려요">' + U.esc(b.message) + '</textarea></div>' +
              '<div class="field span-2"><label for="pbActions">⑤ 무엇을 어떤 순서로 할까요? (실행 항목 · 한 줄에 하나)</label><textarea class="textarea" id="pbActions" data-b="actions" rows="4" placeholder="예:\n기획안 확정\n카드뉴스 5장 제작\n인스타·스레드 동시 게시">' + U.esc(b.actions) + '</textarea><div class="help">' + actionsCount + '개 실행 항목 · 한 줄에 하나씩 적으면 체크리스트로 정리돼요</div></div>' +
              '<div class="field"><label for="pbStart">시작일</label><input class="input" id="pbStart" type="date" data-b="start" value="' + U.esc(b.start) + '"></div>' +
              '<div class="field"><label for="pbEnd">마감일</label><input class="input" id="pbEnd" type="date" data-b="end" value="' + U.esc(b.end) + '"></div>' +
              '<div class="field"><label for="pbBudget">예산(원)</label><input class="input" id="pbBudget" type="text" data-b="budget" value="' + U.esc(b.budget) + '" placeholder="예: 300,000원"></div>' +
              '<div class="field"><label for="pbOwner">담당·협업</label><input class="input" id="pbOwner" type="text" data-b="owner" value="' + U.esc(b.owner) + '" placeholder="예: 기획 이현석 + 디자인 김지은"></div>' +
              '<div class="field span-2"><label for="pbRisks">리스크 · 체크포인트</label><textarea class="textarea" id="pbRisks" data-b="risks" rows="2" placeholder="예: 이미지 저작권 확인, 12/29 중간 검수">' + U.esc(b.risks) + '</textarea></div>' +
            '</div>' +
            '<div class="btn-group mt-14">' +
              '<button type="button" class="btn btn-primary" data-act="brief-save">💾 기획서 저장</button>' +
              '<button type="button" class="btn btn-soft" data-act="brief-md">📋 마크다운 복사</button>' +
            '</div>' +
            '<div class="btn-group mt-6">' +
              '<button type="button" class="btn btn-ghost btn-sm" data-act="brief-kakao">💬 카톡 요약 복사</button>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-act="brief-share">📤 퀵쉐어</button>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-act="brief-card">🖼 카드 PNG</button>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-act="brief-new">＋ 새로 쓰기</button>' +
            '</div>' +
            '<p class="help mt-10">입력 내용은 이 기기에 자동 임시 저장돼요. 새로고침해도 이어서 쓸 수 있어요.</p>' +
          '</section>' +
          '<section class="card">' +
            '<div class="card-h"><h2 class="card-title"><span class="num">2</span>미리보기</h2><span class="pill-note">실시간</span></div>' +
            '<div id="planPreview"></div>' +
            savedHtml +
          '</section>';
        renderDocPreview();
      }

      /* ───────────── 시안 검수 체크리스트 ───────────── */
      function checkReport() {
        var total = CHECK_ITEMS.length + state.checks.custom.length;
        var done = 0;
        var lines = ['🎨 디자인 시안 검수 체크리스트'];
        CHECK_ITEMS.forEach(function (it) {
          var on = !!state.checks.checked[it.id];
          if (on) done++;
          lines.push((on ? '✅ ' : '⬜ ') + it.text);
        });
        state.checks.custom.forEach(function (ci) {
          if (ci.done) done++;
          lines.push((ci.done ? '✅ ' : '⬜ ') + ci.text);
        });
        lines.push('');
        lines.push('진행률: ' + done + ' / ' + total + ' (' + (total ? Math.round(done / total * 100) : 0) + '%)');
        lines.push('— 오피스 툴킷 · 시안 검수 체크리스트');
        return { text: lines.join('\n'), done: done, total: total };
      }
      function renderCheck() {
        var total = CHECK_ITEMS.length + state.checks.custom.length;
        var done = CHECK_ITEMS.filter(function (it) { return state.checks.checked[it.id]; }).length + state.checks.custom.filter(function (c) { return c.done; }).length;
        var pct = total ? Math.round(done / total * 100) : 0;
        var items = CHECK_ITEMS.map(function (it) {
          var on = !!state.checks.checked[it.id];
          return '<label class="check-item' + (on ? ' done' : '') + '"><input type="checkbox" data-chk="' + it.id + '"' + (on ? ' checked' : '') + '><span class="ci-text">' + U.esc(it.text) + '<span class="ci-sub">' + U.esc(it.sub) + '</span></span></label>';
        }).join('');
        var custom = state.checks.custom.map(function (c) {
          return '<div class="check-item' + (c.done ? ' done' : '') + '"><input type="checkbox" data-cchk="' + U.esc(c.id) + '"' + (c.done ? ' checked' : '') + ' aria-label="' + U.esc(c.text) + '"><span class="ci-text">' + U.esc(c.text) + '</span><button type="button" class="icon-btn danger" data-act="c-del" data-id="' + U.esc(c.id) + '" aria-label="항목 삭제">✕</button></div>';
        }).join('');
        body.innerHTML =
          '<section class="card tint">' +
            '<div class="card-h wrap"><h2 class="card-title"><span class="num">1</span>시안 검수 체크리스트</h2><span class="badge badge-' + (pct === 100 ? 'good' : 'accent') + '">' + done + ' / ' + total + ' · ' + pct + '%</span></div>' +
            '<div class="bar-track mb-14"><div class="bar-fill" style="width:' + pct + '%"></div></div>' +
            '<div class="check-list">' + items + '</div>' +
            (custom ? '<div class="field-label mt-14 mb-6">내가 추가한 항목</div><div class="check-list">' + custom + '</div>' : '') +
            '<div class="row mt-14" style="gap:6px"><input class="input input-sm grow" id="customCheck" type="text" placeholder="체크 항목 직접 추가 (예: 로고 금색 인쇄 확인)" aria-label="체크 항목 추가"><button type="button" class="btn btn-soft btn-sm btn-auto" data-act="c-add">추가</button></div>' +
            '<div class="btn-group mt-14">' +
              '<button type="button" class="btn btn-primary" data-act="check-copy">📋 검수 결과 복사</button>' +
              '<button type="button" class="btn btn-soft" data-act="check-share">📤 공유</button>' +
              '<button type="button" class="btn btn-ghost" data-act="check-reset">초기화</button>' +
            '</div>' +
          '</section>' +
          '<section class="card">' +
            '<div class="card-h"><h2 class="card-title"><span class="num">2</span>시안 전달 전 3초 점검</h2></div>' +
            '<div class="col" style="gap:8px">' +
              '<div class="item"><div class="item-main"><div class="item-title">📱 390px 모바일에서 먼저 보기</div><div class="item-sub">작은 화면에서 글자·버튼이 읽히고 잘리지 않는지 확인</div></div></div>' +
              '<div class="item"><div class="item-main"><div class="item-title">🔤 실제 텍스트로 오탈자 확인</div><div class="item-sub">이미지 속 글자는 검색이 안 되니 원문을 한 번 더 읽어요</div></div></div>' +
              '<div class="item"><div class="item-main"><div class="item-title">📎 라이선스 한 줄 메모</div><div class="item-sub">사용한 이미지·폰트·아이콘 출처를 남겨 두면 나중에 안전해요</div></div></div>' +
            '</div>' +
          '</section>';
      }

      /* ───────────── 규격·대비 ───────────── */
      function contrastHtml() {
        var ratio = contrastRatio(state.fg, state.bg);
        var v = contrastVerdict(ratio);
        return '<div class="stat-grid two">' +
          '<div class="stat ' + (v.cls === 'good' ? 'good' : (v.cls === 'danger' ? 'danger' : (v.cls === 'warn' ? 'warn' : ''))) + '"><div class="stat-label">명암비</div><div class="stat-value">' + (ratio ? ratio.toFixed(2) + ' : 1' : '—') + '</div><div class="stat-note">' + U.esc(v.label) + '</div></div>' +
          '<div class="stat" style="background:' + U.esc(state.bg) + ';border-color:var(--line);color:' + U.esc(state.fg) + '"><div class="stat-label" style="color:inherit;opacity:.7">미리보기</div><div class="stat-value" style="font-size:16px;color:inherit">가나다 ABC 123</div><div class="stat-note" style="color:inherit;opacity:.75">본문 텍스트 예시예요</div></div>' +
        '</div>' +
        '<p class="help mt-10">WCAG 기준: 일반 본문은 4.5:1 이상(AA), 큰 글자(18px 이상 굵은 글씨)는 3:1 이상이면 읽기 편해요.</p>';
      }
      function renderSize() {
        var rows = SIZES.map(function (s, i) {
          return '<div class="item"><div class="item-main"><div class="item-title">' + U.esc(s.name) + '</div><div class="item-sub mono" style="font-weight:700;color:var(--accent-deep)">' + U.esc(s.size) + ' px</div><div class="item-sub">' + U.esc(s.note) + '</div></div>' +
            '<div class="item-side"><button type="button" class="icon-btn" data-act="size-copy" data-i="' + i + '" aria-label="규격 복사">📋</button></div></div>';
        }).join('');
        body.innerHTML =
          '<section class="card tint">' +
            '<div class="card-h"><h2 class="card-title"><span class="num">1</span>브랜드 컬러 명암비 체크</h2><span class="badge badge-accent">WCAG 4.5:1</span></div>' +
            '<div class="form-grid cols-2 mb-10">' +
              '<div class="field"><label for="ctFg">글자색 (HEX)</label><div class="row"><input type="color" id="ctFgPick" value="' + U.esc(state.fg) + '" aria-label="글자색 선택" style="width:46px;height:46px;border:1px solid var(--line);border-radius:12px;background:#fff;padding:3px"><input class="input input-sm mono grow" id="ctFg" type="text" value="' + U.esc(state.fg) + '" maxlength="7" aria-label="글자색 HEX"></div></div>' +
              '<div class="field"><label for="ctBg">배경색 (HEX)</label><div class="row"><input type="color" id="ctBgPick" value="' + U.esc(state.bg) + '" aria-label="배경색 선택" style="width:46px;height:46px;border:1px solid var(--line);border-radius:12px;background:#fff;padding:3px"><input class="input input-sm mono grow" id="ctBg" type="text" value="' + U.esc(state.bg) + '" maxlength="7" aria-label="배경색 HEX"></div></div>' +
            '</div>' +
            '<div id="ctResult">' + contrastHtml() + '</div>' +
          '</section>' +
          '<section class="card">' +
            '<div class="card-h wrap"><h2 class="card-title"><span class="num">2</span>매체별 황금 규격 치트시트</h2><span class="pill-note">탭하면 복사</span></div>' +
            '<div class="list">' + rows + '</div>' +
            '<p class="help mt-10">※ 플랫폼 정책이 바뀌면 규격이 달라질 수 있어요. 최종 업로드 전 플랫폼 안내를 한 번 더 확인해 주세요.</p>' +
          '</section>';
        var fg = $('#ctFg'), bg = $('#ctBg'), fgPick = $('#ctFgPick'), bgPick = $('#ctBgPick');
        function sync(from) {
          if (from === 'pick') { state.fg = (fgPick.value || '').toUpperCase(); state.bg = (bgPick.value || '').toUpperCase(); fg.value = state.fg; bg.value = state.bg; }
          else { if (hexToRgb(fg.value)) state.fg = fg.value.toUpperCase(); if (hexToRgb(bg.value)) state.bg = bg.value.toUpperCase(); if (hexToRgb(state.fg)) fgPick.value = state.fg; if (hexToRgb(state.bg)) bgPick.value = state.bg; }
          var r = $('#ctResult'); if (r) r.innerHTML = contrastHtml();
        }
        fgPick.addEventListener('input', function () { sync('pick'); });
        bgPick.addEventListener('input', function () { sync('pick'); });
        fg.addEventListener('input', function () { sync('text'); });
        bg.addEventListener('input', function () { sync('text'); });
      }

      /* ───────────── 이벤트 ───────────── */
      seg.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('button[data-tab]') : null;
        if (!b) return;
        state.tab = b.getAttribute('data-tab');
        render();
      });

      root.addEventListener('input', function (ev) {
        var t = ev.target;
        if (!t || !t.getAttribute) return;
        var bk = t.getAttribute('data-b');
        if (bk && state.tab === 'brief') {
          state.brief[bk] = t.value;
          saveBriefDraft();
          if (bk === 'actions') { var h = t.parentNode.querySelector('.help'); if (h) h.textContent = String(t.value || '').split(/\n/).filter(function (s) { return s.trim(); }).length + '개 실행 항목 · 한 줄에 하나씩 적으면 체크리스트로 정리돼요'; }
          renderDocPreview();
        }
      });
      root.addEventListener('change', function (ev) {
        var t = ev.target;
        if (!t || !t.getAttribute) return;
        var ck = t.getAttribute('data-chk');
        if (ck && state.tab === 'check') {
          state.checks.checked[ck] = t.checked;
          if (!t.checked) delete state.checks.checked[ck];
          saveChecks(); renderCheck(); return;
        }
        var cck = t.getAttribute('data-cchk');
        if (cck && state.tab === 'check') {
          state.checks.custom.forEach(function (c) { if (c.id === cck) c.done = t.checked; });
          saveChecks(); renderCheck(); return;
        }
      });
      root.addEventListener('keydown', function (ev) {
        if (ev.target && ev.target.id === 'customCheck' && ev.key === 'Enter') {
          ev.preventDefault();
          addCustomCheck();
        }
      });
      function addCustomCheck() {
        var inp = $('#customCheck');
        if (!inp) return;
        var v = inp.value.trim();
        if (!v) { ui.toast('체크 항목을 입력해 주세요'); return; }
        state.checks.custom.push({ id: U.uid('chk'), text: v, done: false });
        saveChecks(); renderCheck(); ui.toast('항목을 추가했어요 ✓');
      }

      root.addEventListener('click', function (ev) {
        var btn = ev.target.closest ? ev.target.closest('[data-act]') : null;
        if (!btn || !root.contains(btn)) return;
        var act = btn.getAttribute('data-act');
        var id = btn.getAttribute('data-id');

        if (act === 'tpl') {
          state.brief.type = btn.getAttribute('data-t');
          saveBriefDraft(); renderBrief(); return;
        }
        if (act === 'brief-save') {
          var b = state.brief;
          if (!b.name.trim()) { ui.toast('프로젝트명을 먼저 입력해 주세요'); var n = $('#pbName'); if (n) n.focus(); return; }
          if (!b.id) b.id = U.uid('brf');
          b.savedAt = Date.now();
          var copy = JSON.parse(JSON.stringify(b));
          var idx = -1;
          state.briefs.forEach(function (x, i) { if (x.id === copy.id) idx = i; });
          if (idx >= 0) state.briefs[idx] = copy; else state.briefs.push(copy);
          saveBriefs(); OT.store.set(K_BRIEF, b); renderBrief(); ui.toast('기획서를 저장했어요 ✓'); return;
        }
        if (act === 'brief-md') { ui.copyText(briefMarkdown(state.brief)); return; }
        if (act === 'brief-kakao') { ui.copyText(briefKakao(state.brief)); return; }
        if (act === 'brief-share') { ui.shareText({ title: '1장 기획서 · ' + (state.brief.name || ''), text: briefMarkdown(state.brief) }); return; }
        if (act === 'brief-card') {
          var b2 = state.brief;
          ui.saveCard({
            filename: '기획서_' + U.todayISO() + '.png',
            accent: '#3B5B8C', soft: '#EAF0F8',
            tag: templateOf(b2.type).title, title: b2.name || '프로젝트명',
            subtitle: b2.oneLiner || '한 줄 목표를 적어 보세요',
            rows: [
              { label: '타깃', value: b2.target || '—' },
              { label: '핵심 메시지', value: b2.message || '—', maxLines: 2 },
              { label: 'KPI · 일정', value: [b2.kpi, b2.end ? U.fmtDate(b2.end, false) + '까지 (' + U.ddayInfo(b2.end).label + ')' : ''].filter(Boolean).join(' · ') || '—', maxLines: 2 }
            ],
            footer: '무료 · 광고 없음 · 데이터는 내 기기에만 저장'
          });
          return;
        }
        if (act === 'brief-new') {
          ui.confirmSheet('새 기획서 쓰기', '지금 쓰고 있는 내용을 비우고 새로 시작할까요? 저장한 기획서는 그대로 남아요.', '새로 쓰기', function () {
            state.brief = defaultBrief(); OT.store.set(K_BRIEF, state.brief); renderBrief(); ui.toast('새 기획서를 열었어요');
          });
          return;
        }
        if (act === 'brief-load') {
          var sb = state.briefs.filter(function (x) { return x.id === id; })[0];
          if (!sb) return;
          state.brief = normalizeBrief(JSON.parse(JSON.stringify(sb)));
          OT.store.set(K_BRIEF, state.brief); renderBrief(); ui.toast('기획서를 불러왔어요'); return;
        }
        if (act === 'brief-del') {
          ui.confirmSheet('기획서 삭제', '저장한 기획서를 삭제할까요?', '삭제', function () {
            state.briefs = state.briefs.filter(function (x) { return x.id !== id; });
            saveBriefs(); renderBrief(); ui.toast('삭제했어요');
          });
          return;
        }

        if (act === 'c-add') { addCustomCheck(); return; }
        if (act === 'c-del') {
          state.checks.custom = state.checks.custom.filter(function (c) { return c.id !== id; });
          saveChecks(); renderCheck(); return;
        }
        if (act === 'check-copy') { ui.copyText(checkReport().text); return; }
        if (act === 'check-share') { ui.shareText({ title: '디자인 시안 검수 체크리스트', text: checkReport().text }); return; }
        if (act === 'check-reset') {
          ui.confirmSheet('체크리스트 초기화', '체크한 내용과 추가한 항목을 모두 비울까요?', '초기화', function () {
            state.checks = { checked: {}, custom: [] };
            saveChecks(); renderCheck(); ui.toast('초기화했어요');
          });
          return;
        }
        if (act === 'size-copy') {
          var s = SIZES[Number(btn.getAttribute('data-i'))];
          if (s) ui.copyText(s.name + ' ' + s.size + 'px');
          return;
        }
      });

      function quickCopyText() {
        if (state.tab === 'check') return checkReport().text;
        if (state.tab === 'size') return SIZES.map(function (s) { return '• ' + s.name + ': ' + s.size + 'px'; }).join('\n');
        return briefKakao(state.brief);
      }

      render();
      return {
        destroy: function () {},
        quickCopy: function () { ui.copyText(quickCopyText()); },
        quickShare: function () {
          if (state.tab === 'brief') ui.shareText({ title: '1장 기획서', text: briefMarkdown(state.brief) });
          else ui.shareText({ title: '기획·디자인 체크리스트', text: quickCopyText() });
        }
      };
    }
  });

  OT.planningLib = { contrastRatio: contrastRatio, briefMarkdown: briefMarkdown, CHECK_ITEMS: CHECK_ITEMS, SIZES: SIZES };
})();
