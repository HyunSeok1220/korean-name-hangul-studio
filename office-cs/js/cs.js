/* 💬 CS·운영 — 클레임 3단 응대(공감→사실확인→해결안), FAQ 초안, 응대 기록 */
(function () {
  'use strict';
  var U = OT.util, ui = OT.ui;
  var K_LOG = 'cs.claims', K_FAQ = 'cs.faqs';

  var TYPES = [
    { key: 'delay', label: '배송 지연', question: '주문번호와 받으실 주소를 알려 주실 수 있을까요?', resolve: '배송 상태를 다시 확인해서 출고를 우선 처리해 드리겠습니다', period: '1~2일' },
    { key: 'defect', label: '제품 불량', question: '불량 부위 사진과 주문번호를 보내 주실 수 있을까요?', resolve: '확인 후 새 제품으로 교환 발송해 드리겠습니다', period: '2~3일' },
    { key: 'refund', label: '환불 요청', question: '주문번호와 환불받으실 결제 수단을 알려 주실 수 있을까요?', resolve: '결제 수단으로 환불 절차를 진행해 드리겠습니다', period: '3~5일' },
    { key: 'service', label: '서비스 불만', question: '불편을 겪으신 날짜와 시간대, 응대하신 담당자를 알려 주실 수 있을까요?', resolve: '내용을 확인하고 불편에 맞는 보상 방안을 안내해 드리겠습니다', period: '2~3일' },
    { key: 'wrong', label: '오배송', question: '받으신 상품 사진과 주문번호를 보내 주실 수 있을까요?', resolve: '주문하신 상품으로 빠르게 재발송해 드리겠습니다', period: '1~2일' },
    { key: 'pay', label: '결제 오류', question: '결제 일시와 승인번호(또는 영수증)를 확인해 주실 수 있을까요?', resolve: '결제 내역을 확인한 뒤 중복 결제·오류 여부를 안내해 드리겠습니다', period: '1~2일' },
    { key: 'etc', label: '기타 문의', question: '주문번호와 상황을 한 번 더 알려 주실 수 있을까요?', resolve: '확인 후 처리 방안을 자세히 안내해 드리겠습니다', period: '2~3일' }
  ];
  function typeOf(key) {
    for (var i = 0; i < TYPES.length; i++) if (TYPES[i].key === key) return TYPES[i];
    return TYPES[TYPES.length - 1];
  }
  function claimReply(c, channel) {
    var t = typeOf(c.type);
    var name = (c.customer || '').trim() || '고객님';
    var facts = (c.facts || '').trim();
    var fixMap = {
      resend: '확인되는 대로 다시 발송해 드리겠습니다',
      exchange: '새 제품으로 교환 처리해 드리겠습니다',
      refund: '결제 수단으로 환불 처리해 드리겠습니다',
      compensate: '불편에 대한 보상 방안을 함께 안내해 드리겠습니다',
      followup: '담당자가 확인한 뒤 처리 방안을 다시 안내해 드리겠습니다'
    };
    var fix = fixMap[c.fix] || '확인 후 가장 좋은 방법으로 처리해 드리겠습니다';
    var sender = (c.sender || '').trim();
    var sign = sender ? '\n— ' + sender + ' 드림' : '';
    var s1 = '① 공감 · 사과\n' + name + ', ' + (t.label) + '으로 불편을 드려 진심으로 죄송합니다.' + (facts ? ' 말씀해 주신 "' + facts + '" 내용은 담당자가 직접 확인하고 있습니다.' : ' 말씀해 주신 내용은 담당자가 직접 확인하고 있습니다.');
    var s2 = '② 사실 확인\n' + '정확한 처리를 위해 ' + t.question + '\n확인되는 대로 바로 처리해 드리겠습니다.';
    var s3 = '③ 해결안 · 후속 안내\n' + fix + '. 처리까지 ' + t.period + ' 정도 걸릴 수 있으며, 진행 상황을 다시 안내드리겠습니다.';
    if (channel === 'mail') {
      var plainName = name.replace(/\s*고객님$/, '') || '고객';
      return '안녕하세요, ' + name + '.\n' + plainName + '님의 문의에 답변드립니다.\n\n' + s1.replace('① 공감 · 사과\n', '') + '\n\n' + s2.replace('② 사실 확인\n', '') + '\n\n' + s3.replace('③ 해결안 · 후속 안내\n', '') + '\n\n추가로 궁금하신 점이 있으시면 편하게 회신해 주세요.\n감사합니다.' + sign;
    }
    return s1 + '\n\n' + s2 + '\n\n' + s3 + sign;
  }
  var STATUSES = ['접수', '처리중', '완료'];
  function statusCls(s) { return s === '완료' ? 'good' : s === '처리중' ? 'warn' : 'accent'; }

  var FAQ_TYPES = ['배송', '환불·교환', '이용 방법', '계정·결제', '기타'];
  function faqText(f) {
    var q = (f.question || '').trim() || '질문을 입력해 주세요';
    var a = (f.answer || '').trim() || '답변 핵심을 입력해 주세요';
    var lines = ['Q. ' + q, '', 'A. 안녕하세요, ' + ((f.brand || '').trim() || '고객지원팀') + '입니다.', a];
    if ((f.period || '').trim()) lines.push('• 안내 기준: ' + f.period.trim());
    if ((f.link || '').trim()) lines.push('• 참고 링크·경로: ' + f.link.trim());
    lines.push('', '추가로 궁금하신 점은 편하게 문의해 주세요. 감사합니다.');
    return lines.join('\n');
  }

  OT.register('cs', {
    tab: 'CS·운영', name: 'CS·운영 — 클레임 3단 응대·FAQ', icon: '💬',
    title: '💬 CS·운영 — 클레임 3단 응대·FAQ',
    kicker: 'CS · 운영 파트',
    subtitle: '화난 고객에게도 차분하게. 공감·사과 → 사실 확인 → 해결안 3단 응대 문구를 유형별로 만들고, FAQ 초안과 응대 기록을 한곳에 모아요.',
    chips: ['클레임 3단 응대 문구', '유형별 확인 질문·해결안', 'FAQ 초안·응대 기록', '무료 · 광고 없음'],
    accent: { main: '#A8435C', soft: '#FAE8ED', deep: '#7C2C41', ring: '#EECBD4' },

    mount: function (root) {
      var state = {
        tab: 'claim',
        claim: { type: 'delay', customer: '', facts: '', fix: 'followup', sender: '', channel: 'kakao' },
        faq: { type: '배송', question: '', answer: '', period: '', link: '', brand: '' },
        log: OT.store.get(K_LOG, []),
        faqs: OT.store.get(K_FAQ, []),
        logFilter: 'all'
      };
      var FIXES = [
        { key: 'resend', label: '재발송' }, { key: 'exchange', label: '교환' }, { key: 'refund', label: '환불' },
        { key: 'compensate', label: '부분 보상' }, { key: 'followup', label: '확인 후 회신' }
      ];

      root.innerHTML =
        '<div class="mod-head">' +
          '<div class="mod-ico">💬</div>' +
          '<div><div class="mod-name">CS·운영 — 클레임 3단 응대·FAQ</div><div class="mod-desc">당황하지 않고 3단으로 답하는 클레임 응대, FAQ, 응대 기록까지.</div></div>' +
        '</div>' +
        '<div class="seg mb-14" id="csSeg" role="tablist" aria-label="CS 도구 선택">' +
          '<button type="button" data-tab="claim">3단 응대</button>' +
          '<button type="button" data-tab="faq">FAQ 초안</button>' +
          '<button type="button" data-tab="log">응대 기록</button>' +
        '</div>' +
        '<div id="csBody"></div>';

      var body = root.querySelector('#csBody');
      var seg = root.querySelector('#csSeg');
      var $ = function (sel) { return root.querySelector(sel); };

      function renderSeg() {
        Array.prototype.forEach.call(seg.querySelectorAll('button'), function (b) {
          var on = b.getAttribute('data-tab') === state.tab;
          b.classList.toggle('active', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
      }
      function render() {
        renderSeg();
        if (state.tab === 'claim') renderClaim();
        else if (state.tab === 'faq') renderFaq();
        else renderLog();
      }

      /* ── 3단 응대 ── */
      function renderClaim() {
        var c = state.claim;
        var t = typeOf(c.type);
        var typeChips = TYPES.map(function (x) {
          return '<button type="button" class="chip' + (x.key === c.type ? ' active' : '') + '" data-act="c-type" data-k="' + x.key + '">' + x.label + '</button>';
        }).join('');
        var fixChips = FIXES.map(function (x) {
          return '<button type="button" class="chip chip-mini' + (x.key === c.fix ? ' active' : '') + '" data-act="c-fix" data-k="' + x.key + '">' + x.label + '</button>';
        }).join('');
        body.innerHTML =
          '<section class="card tint">' +
            '<div class="card-h wrap"><h2 class="card-title"><span class="num">1</span>클레임 3단 응대 문구</h2><span class="badge badge-accent">공감 → 확인 → 해결</span></div>' +
            '<div class="field-label mb-10">어떤 클레임인가요?</div>' +
            '<div class="chips mb-14">' + typeChips + '</div>' +
            '<div class="form-grid cols-2">' +
              '<div class="field"><label for="clCustomer">고객 호칭</label><input class="input" id="clCustomer" type="text" data-cl="customer" value="' + U.esc(c.customer) + '" placeholder="예: 김민수 고객님"></div>' +
              '<div class="field"><label for="clSender">담당자·브랜드명(선택)</label><input class="input" id="clSender" type="text" data-cl="sender" value="' + U.esc(c.sender) + '" placeholder="예: 한빛몰 고객지원팀"></div>' +
              '<div class="field span-2"><label for="clFacts">핵심 사실 (무슨 일이 있었나요?)</label><textarea class="textarea" id="clFacts" data-cl="facts" rows="2" placeholder="예: 12월 23일 주문한 상품이 아직 도착하지 않았고, 조회가 멈춰 있음">' + U.esc(c.facts) + '</textarea></div>' +
            '</div>' +
            '<div class="field-label mt-14 mb-10">해결안</div>' +
            '<div class="chips mb-14">' + fixChips + '</div>' +
            '<div class="seg mb-10" id="clChannelSeg">' +
              '<button type="button" data-act="c-channel" data-ch="kakao" class="' + (c.channel === 'kakao' ? 'active' : '') + '">💬 카톡용 (3단 메시지)</button>' +
              '<button type="button" data-act="c-channel" data-ch="mail" class="' + (c.channel === 'mail' ? 'active' : '') + '">✉️ 이메일용 (정중)</button>' +
            '</div>' +
            '<div class="parse-preview" style="margin-top:0">' +
              '<div class="parse-head"><strong>💬 보낼 응대 문구</strong><span class="pill-note">' + U.esc(t.period) + ' 처리 기준</span></div>' +
              '<div class="pre" id="clOut" style="background:#fff;border:1px solid var(--line-2);border-radius:13px;padding:12px;font-size:13.5px;line-height:1.65;min-height:120px"></div>' +
            '</div>' +
            '<div class="btn-group mt-14">' +
              '<button type="button" class="btn btn-primary" data-act="cl-copy">📋 응대 문구 복사</button>' +
              '<button type="button" class="btn btn-soft" data-act="cl-log">＋ 응대 기록에 저장</button>' +
            '</div>' +
            '<p class="help mt-10">※ 사과는 짧고 분명하게, 확인 질문은 한 번에 1~2개만, 해결안에는 처리 기간과 후속 안내를 꼭 넣어요.</p>' +
          '</section>' +
          '<section class="card">' +
            '<div class="card-h"><h2 class="card-title"><span class="num">2</span>유형별 응대 포인트</h2></div>' +
            '<div class="kv">' +
              '<dt>지금 유형</dt><dd>' + U.esc(t.label) + '</dd>' +
              '<dt>확인 질문</dt><dd>' + U.esc(t.question) + '</dd>' +
              '<dt>기본 해결안</dt><dd>' + U.esc(t.resolve) + '</dd>' +
              '<dt>처리 기간</dt><dd>' + U.esc(t.period) + ' (예시 · 실제 정책에 맞게 조정)</dd>' +
            '</div>' +
          '</section>';
        var out = $('#clOut'); if (out) out.textContent = claimReply(c, c.channel);
      }

      /* ── FAQ 초안 ── */
      function renderFaq() {
        var f = state.faq;
        var typeChips = FAQ_TYPES.map(function (x) {
          return '<button type="button" class="chip chip-mini' + (x === f.type ? ' active' : '') + '" data-act="f-type" data-k="' + x + '">' + x + '</button>';
        }).join('');
        var saved = state.faqs.length ? state.faqs.slice().reverse().map(function (x) {
          return '<div class="item"><div class="item-main"><div class="item-title">' + U.esc(x.question) + ' <span class="badge badge-neutral">' + U.esc(x.type) + '</span></div><div class="item-sub">' + U.esc(U.fmtDate(x.date, false)) + ' · ' + U.esc((x.answer || '').slice(0, 60)) + '</div></div>' +
            '<div class="item-actions"><button type="button" class="icon-btn" data-act="faq-copy" data-id="' + U.esc(x.id) + '" aria-label="복사">📋</button><button type="button" class="icon-btn danger" data-act="faq-del" data-id="' + U.esc(x.id) + '" aria-label="삭제">🗑</button></div></div>';
        }).join('') : '<div class="empty"><b>저장한 FAQ가 없어요</b>FAQ를 만들고 「FAQ 저장」을 누르면 여기에 쌓여요.</div>';
        body.innerHTML =
          '<section class="card tint">' +
            '<div class="card-h wrap"><h2 class="card-title"><span class="num">1</span>FAQ 초안 만들기</h2><span class="badge badge-accent">복사 한 번</span></div>' +
            '<div class="field-label mb-10">문의 유형</div>' +
            '<div class="chips mb-14">' + typeChips + '</div>' +
            '<div class="form-grid cols-2">' +
              '<div class="field span-2"><label for="fqQuestion">자주 받는 질문 *</label><input class="input" id="fqQuestion" type="text" data-fq="question" value="' + U.esc(f.question) + '" placeholder="예: 주문한 상품은 언제 배송되나요?"></div>' +
              '<div class="field span-2"><label for="fqAnswer">답변 핵심 *</label><textarea class="textarea" id="fqAnswer" data-fq="answer" rows="3" placeholder="예: 결제 확인 후 평균 2~3일 안에 발송되며, 송장 번호는 발송 당일 문자로 안내드립니다.">' + U.esc(f.answer) + '</textarea></div>' +
              '<div class="field"><label for="fqPeriod">안내 기준·기간 (선택)</label><input class="input input-sm" id="fqPeriod" type="text" data-fq="period" value="' + U.esc(f.period) + '" placeholder="예: 평균 2~3일 소요"></div>' +
              '<div class="field"><label for="fqLink">참고 링크·경로 (선택)</label><input class="input input-sm" id="fqLink" type="text" data-fq="link" value="' + U.esc(f.link) + '" placeholder="예: 마이페이지 > 주문조회"></div>' +
              '<div class="field span-2"><label for="fqBrand">브랜드·팀 이름 (선택)</label><input class="input input-sm" id="fqBrand" type="text" data-fq="brand" value="' + U.esc(f.brand) + '" placeholder="예: 한빛몰 고객지원팀"></div>' +
            '</div>' +
            '<div class="field-label mt-14 mb-10">FAQ 미리보기</div>' +
            '<div class="pre" id="fqOut" style="background:#fff;border:1px solid var(--line-2);border-radius:13px;padding:12px;font-size:13.5px;line-height:1.65;min-height:100px"></div>' +
            '<div class="btn-group mt-14">' +
              '<button type="button" class="btn btn-primary" data-act="faq-copy-cur">📋 FAQ 복사</button>' +
              '<button type="button" class="btn btn-soft" data-act="faq-save">💾 FAQ 저장</button>' +
            '</div>' +
          '</section>' +
          '<section class="card">' +
            '<div class="card-h"><h2 class="card-title"><span class="num">2</span>저장한 FAQ <span class="muted small" style="font-weight:600">' + state.faqs.length + '건</span></h2></div>' +
            '<div class="list">' + saved + '</div>' +
          '</section>';
        var out = $('#fqOut'); if (out) out.textContent = faqText(f);
      }

      /* ── 응대 기록 ── */
      function renderLog() {
        var list = state.log.slice();
        if (state.logFilter !== 'all') list = list.filter(function (x) { return x.status === state.logFilter; });
        list.sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
        var counts = { '접수': 0, '처리중': 0, '완료': 0 };
        state.log.forEach(function (x) { counts[x.status] = (counts[x.status] || 0) + 1; });
        var chips = '<button type="button" class="chip chip-mini' + (state.logFilter === 'all' ? ' active' : '') + '" data-act="log-filter" data-f="all">전체 ' + state.log.length + '</button>' +
          STATUSES.map(function (s) { return '<button type="button" class="chip chip-mini' + (state.logFilter === s ? ' active' : '') + '" data-act="log-filter" data-f="' + s + '">' + s + ' ' + counts[s] + '</button>'; }).join('');
        var items = list.length ? list.map(function (x) {
          var next = STATUSES[Math.min(STATUSES.length - 1, STATUSES.indexOf(x.status) + 1)];
          return '<div class="item"><div class="item-main">' +
            '<div class="item-title">' + U.esc(x.customer || '고객') + ' <span class="badge badge-neutral">' + U.esc(typeOf(x.type).label) + '</span> <span class="badge badge-' + statusCls(x.status) + '">' + x.status + '</span></div>' +
            '<div class="item-sub">' + U.esc(U.fmtDate(x.date, false)) + (x.facts ? ' · ' + U.esc(x.facts) : '') + '</div>' +
            '<div class="row wrap mt-10" style="gap:6px">' +
              (x.status !== '완료' ? '<button type="button" class="btn btn-soft btn-sm" data-act="log-next" data-id="' + U.esc(x.id) + '">→ ' + next + '로</button>' : '') +
              '<button type="button" class="btn btn-ghost btn-sm" data-act="log-copy" data-id="' + U.esc(x.id) + '">📋 요약 복사</button>' +
              '<button type="button" class="icon-btn danger" data-act="log-del" data-id="' + U.esc(x.id) + '" aria-label="삭제">🗑</button>' +
            '</div></div></div>';
        }).join('') : '<div class="empty"><b>' + (state.log.length ? '조건에 맞는 기록이 없어요' : '아직 응대 기록이 없어요') + '</b>' + (state.log.length ? '다른 상태를 눌러 보세요.' : '3단 응대에서 「응대 기록에 저장」을 누르면 여기에 남아요.') + '</div>';
        body.innerHTML =
          '<section class="card">' +
            '<div class="card-h wrap"><h2 class="card-title"><span class="num">1</span>클레임 응대 기록 <span class="muted small" style="font-weight:600">' + state.log.length + '건</span></h2></div>' +
            '<div class="chips mb-10">' + chips + '</div>' +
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
        var cl = t.getAttribute('data-cl');
        if (cl) { state.claim[cl] = t.value; var o = $('#clOut'); if (o) o.textContent = claimReply(state.claim, state.claim.channel); return; }
        var fq = t.getAttribute('data-fq');
        if (fq) { state.faq[fq] = t.value; var o2 = $('#fqOut'); if (o2) o2.textContent = faqText(state.faq); }
      });
      root.addEventListener('click', function (ev) {
        var btn = ev.target.closest ? ev.target.closest('[data-act]') : null;
        if (!btn || !root.contains(btn)) return;
        var act = btn.getAttribute('data-act');
        var id = btn.getAttribute('data-id');

        if (act === 'c-type') { state.claim.type = btn.getAttribute('data-k'); renderClaim(); return; }
        if (act === 'c-fix') { state.claim.fix = btn.getAttribute('data-k'); renderClaim(); return; }
        if (act === 'c-channel') { state.claim.channel = btn.getAttribute('data-ch'); renderClaim(); return; }
        if (act === 'cl-copy') { ui.copyText(claimReply(state.claim, state.claim.channel)); return; }
        if (act === 'cl-log') {
          var c = state.claim;
          if (!c.facts.trim() && !c.customer.trim()) { ui.toast('고객 호칭이나 핵심 사실을 먼저 적어 주세요'); return; }
          state.log.push({ id: U.uid('clm'), type: c.type, customer: c.customer.trim() || '고객', facts: c.facts.trim(), fix: c.fix, sender: c.sender.trim(), status: '접수', date: U.todayISO(), createdAt: Date.now() });
          OT.store.set(K_LOG, state.log);
          ui.toast('응대 기록에 저장했어요 ✓');
          state.tab = 'log'; render();
          return;
        }
        if (act === 'log-filter') { state.logFilter = btn.getAttribute('data-f'); renderLog(); return; }
        if (act === 'log-next') {
          var x = state.log.filter(function (y) { return y.id === id; })[0]; if (!x) return;
          x.status = STATUSES[Math.min(STATUSES.length - 1, STATUSES.indexOf(x.status) + 1)];
          OT.store.set(K_LOG, state.log); renderLog(); ui.toast('상태를 「' + x.status + '」(으)로 바꿨어요'); return;
        }
        if (act === 'log-copy') {
          var x2 = state.log.filter(function (y) { return y.id === id; })[0]; if (!x2) return;
          ui.copyText('[CS 응대 기록] ' + U.fmtDate(x2.date, false) + ' · ' + x2.customer + ' · ' + typeOf(x2.type).label + ' · ' + x2.status + '\n' + (x2.facts || ''));
          return;
        }
        if (act === 'log-del') {
          state.log = state.log.filter(function (y) { return y.id !== id; });
          OT.store.set(K_LOG, state.log); renderLog(); ui.toast('삭제했어요'); return;
        }
        if (act === 'f-type') { state.faq.type = btn.getAttribute('data-k'); renderFaq(); return; }
        if (act === 'faq-copy-cur') { ui.copyText(faqText(state.faq)); return; }
        if (act === 'faq-save') {
          var f = state.faq;
          if (!f.question.trim() || !f.answer.trim()) { ui.toast('질문과 답변 핵심을 입력해 주세요'); return; }
          var rec = { id: U.uid('faq'), type: f.type, question: f.question.trim(), answer: f.answer.trim(), period: f.period.trim(), link: f.link.trim(), brand: f.brand.trim(), date: U.todayISO() };
          state.faqs.push(rec); OT.store.set(K_FAQ, state.faqs);
          state.faq = { type: f.type, question: '', answer: '', period: '', link: '', brand: f.brand };
          renderFaq(); ui.toast('FAQ를 저장했어요 ✓'); return;
        }
        if (act === 'faq-copy') {
          var fx = state.faqs.filter(function (y) { return y.id === id; })[0];
          if (fx) ui.copyText(faqText(fx)); return;
        }
        if (act === 'faq-del') {
          state.faqs = state.faqs.filter(function (y) { return y.id !== id; });
          OT.store.set(K_FAQ, state.faqs); renderFaq(); ui.toast('삭제했어요'); return;
        }
      });

      function quickCopyText() {
        if (state.tab === 'faq') return faqText(state.faq);
        if (state.tab === 'log') {
          var lines = ['💬 클레임 응대 기록 (' + state.log.length + '건)'];
          state.log.forEach(function (x) { lines.push('• [' + x.status + '] ' + x.customer + ' · ' + typeOf(x.type).label + ' — ' + (x.facts || '')); });
          if (!state.log.length) lines.push('• 기록이 없어요.');
          return lines.join('\n');
        }
        return claimReply(state.claim, state.claim.channel);
      }
      render();
      return {
        destroy: function () {},
        quickCopy: function () { ui.copyText(quickCopyText()); },
        quickShare: function () { ui.shareText({ title: 'CS 응대 문구', text: quickCopyText() }); }
      };
    }
  });

  OT.csLib = { claimReply: claimReply, faqText: faqText, TYPES: TYPES };
})();
