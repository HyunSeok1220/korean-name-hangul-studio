/* 🤝 영업·영업지원 10초 견적·팔로업 — 고객 파이프라인, 견적서/발주서 카드, 팔로업 문구 */
(function () {
  'use strict';
  var U = OT.util, ui = OT.ui;
  var K_CUS = 'sales.customers', K_QUO = 'sales.quotes', K_TGT = 'sales.target', K_DRAFT = 'sales.draft';

  var STAGES = [
    { key: 'lead', label: '리드', cls: 'neutral' },
    { key: 'meeting', label: '미팅', cls: 'accent' },
    { key: 'quote', label: '견적', cls: 'warn' },
    { key: 'nego', label: '협상', cls: 'warn' },
    { key: 'won', label: '성약', cls: 'good' },
    { key: 'hold', label: '보류', cls: 'neutral' }
  ];
  function stageOf(key) {
    for (var i = 0; i < STAGES.length; i++) if (STAGES[i].key === key) return STAGES[i];
    return STAGES[0];
  }
  function nextStage(key) {
    var order = ['lead', 'meeting', 'quote', 'nego', 'won'];
    var idx = order.indexOf(key);
    if (idx < 0) return 'meeting';
    return order[Math.min(order.length - 1, idx + 1)];
  }

  var SITUATIONS = [
    { key: 'thanks', label: '미팅 감사 인사' },
    { key: 'quote', label: '견적서 발송 안내' },
    { key: 'revisit', label: '재방문 리마인드' },
    { key: 'closing', label: '계약 임박 확인' },
    { key: 'checkin', label: '안부·재연락' }
  ];

  function defaultQuote() {
    return {
      id: null, no: '', kind: '견적서', date: U.todayISO(), due: U.addDaysISO(U.todayISO(), 14),
      clientId: '', clientName: '', clientContact: '', lines: [{ name: '', qty: 1, price: 0 }],
      discount: 0, note: '', terms: '계약금 30% / 잔금 납품 후 30일 이내'
    };
  }
  function normalizeQuote(q) {
    var d = defaultQuote();
    q = q || {};
    Object.keys(d).forEach(function (k) { if (q[k] === undefined || q[k] === null) q[k] = d[k]; });
    if (!Array.isArray(q.lines) || !q.lines.length) q.lines = d.lines;
    q.lines = q.lines.map(function (l) { return { name: String(l.name || ''), qty: Number(l.qty) || 0, price: Number(l.price) || 0 }; });
    return q;
  }
  function quoteTotals(q) {
    var sub = 0;
    (q.lines || []).forEach(function (l) { sub += (Number(l.qty) || 0) * (Number(l.price) || 0); });
    var disc = Math.min(sub, Math.max(0, Number(q.discount) || 0));
    var taxable = Math.max(0, sub - disc);
    var vat = Math.round(taxable * 0.1);
    return { sub: sub, disc: disc, taxable: taxable, vat: vat, total: taxable + vat };
  }
  function nextDocNo(kind, quotes) {
    var prefix = kind === '발주서' ? 'P' : 'Q';
    var today = U.todayISO().replace(/-/g, '');
    var n = 0;
    (quotes || []).forEach(function (x) { if (x.no && x.no.indexOf(prefix + '-' + today) === 0) n++; });
    return prefix + '-' + today + '-' + U.pad2(n + 1);
  }
  function docNo(q, quotes) { return q.no || nextDocNo(q.kind, quotes); }

  function quoteText(q, quotes) {
    var isOrder = q.kind === '발주서';
    var t = quoteTotals(q);
    var lines = [];
    lines.push('[' + q.kind + '] ' + (isOrder ? '발주번호 ' : '견적번호 ') + docNo(q, quotes));
    lines.push('작성일: ' + U.fmtDate(q.date, true) + ' / ' + (isOrder ? '납기일: ' : '유효기간: ') + (q.due ? U.fmtDate(q.due, true) + '까지' : '-'));
    lines.push('수신: ' + (q.clientName || '고객사') + (q.clientContact ? ' (' + q.clientContact + ')' : ''));
    lines.push('');
    lines.push((isOrder ? '발주' : '견적') + ' 내역');
    q.lines.forEach(function (l, i) {
      if (!l.name && !l.qty && !l.price) return;
      lines.push((i + 1) + '. ' + (l.name || '품목') + ' × ' + U.fmtNum(l.qty) + ' / 단가 ' + U.fmtWon(l.price) + ' = ' + U.fmtWon((Number(l.qty) || 0) * (Number(l.price) || 0)));
    });
    lines.push('');
    lines.push('공급가액: ' + U.fmtWon(t.sub));
    if (t.disc > 0) lines.push('할인: -' + U.fmtWon(t.disc));
    lines.push('과세표준: ' + U.fmtWon(t.taxable));
    lines.push('부가세(10%): ' + U.fmtWon(t.vat));
    lines.push('합계금액: ' + U.fmtWon(t.total));
    if (q.terms) lines.push('결제 조건: ' + q.terms);
    if (q.note) lines.push('비고: ' + q.note);
    lines.push('');
    lines.push('— 오피스 툴킷 · 10초 견적');
    return lines.join('\n');
  }

  function printHtml(q, quotes) {
    var isOrder = q.kind === '발주서';
    var t = quoteTotals(q);
    var rows = q.lines.filter(function (l) { return l.name || l.qty || l.price; }).map(function (l, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + U.esc(l.name || '품목') + '</td><td>' + U.fmtNum(l.qty) + '</td><td>' + U.fmtWon(l.price) + '</td><td>' + U.fmtWon((Number(l.qty) || 0) * (Number(l.price) || 0)) + '</td></tr>';
    }).join('');
    return '<h1>' + U.esc(q.kind) + '</h1>' +
      '<p style="margin:0 0 4px">' + (isOrder ? '발주번호' : '견적번호') + ': ' + U.esc(docNo(q, quotes)) + ' · 작성일: ' + U.esc(U.fmtDate(q.date, true)) + ' · ' + (isOrder ? '납기일' : '유효기간') + ': ' + U.esc(q.due ? U.fmtDate(q.due, true) : '-') + '</p>' +
      '<p style="margin:0 0 12px">수신: ' + U.esc(q.clientName || '고객사') + (q.clientContact ? ' (' + U.esc(q.clientContact) + ')' : '') + '</p>' +
      '<table><thead><tr><th>No</th><th>품명</th><th>수량</th><th>단가</th><th>금액</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="ps-total">공급가액 ' + U.esc(U.fmtWon(t.sub)) + (t.disc > 0 ? ' · 할인 -' + U.esc(U.fmtWon(t.disc)) : '') + ' · 부가세 ' + U.esc(U.fmtWon(t.vat)) + '<br><strong>합계 ' + U.esc(U.fmtWon(t.total)) + '</strong></div>' +
      (q.terms ? '<p style="margin-top:14px">결제 조건: ' + U.esc(q.terms) + '</p>' : '') +
      (q.note ? '<p>비고: ' + U.esc(q.note) + '</p>' : '');
  }

  function followText(f, situation) {
    var name = (f.name || '').trim() || '고객님';
    var company = (f.company || '').trim();
    var needs = (f.needs || '').trim() || '말씀하신 건';
    var amount = (f.amount || '').trim();
    var sender = (f.sender || '').trim();
    var isMail = f.tone === 'mail';
    var body = '';
    if (situation === 'thanks') {
      body = name + '님, 오늘 미팅 시간 내어 주셔서 감사합니다. 말씀하신 ' + needs + ' 관련해서 정리해서 다시 연락드리겠습니다. 편한 일정 있으실 때 말씀 주세요.';
    } else if (situation === 'quote') {
      body = name + '님, 요청하신 견적서 보내드립니다. ' + (amount ? '총 금액은 ' + amount + '입니다. ' : '') + needs + ' 기준으로 정리했습니다. 궁금하신 점이나 조정이 필요한 부분이 있으면 편하게 말씀해 주세요. 검토 후 회신 기다리겠습니다.';
    } else if (situation === 'revisit') {
      body = name + '님, 지난번에 말씀 나눈 ' + needs + ' 건 잘 검토해 보셨는지요? 궁금하신 부분이 있으면 언제든 편하게 연락 주세요. 이번 주 중 짧게 통화 가능하실까요?';
    } else if (situation === 'closing') {
      body = name + '님, ' + needs + ' 관련해서 진행 방향을 정리하고 싶습니다. ' + (amount ? (amount + ' 견적 기준으로 ') : '') + '계약 진행에 필요한 서류나 일정이 있으면 말씀해 주세요. 좋은 결과로 이어질 수 있도록 꼼꼼히 챙기겠습니다.';
    } else {
      body = name + '님, 잘 지내고 계시는지요. 지난번 ' + needs + ' 건 이후로 소식이 궁금해서 연락드렸습니다. 진행 계획에 변화가 있으면 편하게 알려 주세요.';
    }
    if (!isMail) return body;
    var greet = '안녕하세요, ' + name + '님.' + (sender ? ' ' + sender + '입니다.' : '');
    var sign = '감사합니다.' + (sender ? '\n' + sender + ' 드림' : '');
    return greet + '\n\n' + company + ' 관련하여 연락드립니다.\n\n' + body + '\n\n' + sign;
  }

  OT.register('sales', {
    tab: '영업', name: '영업·영업지원 10초 견적·팔로업', icon: '🤝',
    title: '🤝 영업·영업지원 10초 견적·팔로업',
    kicker: '영업 · 영업지원 파트',
    subtitle: '고객 미팅 메모와 파이프라인을 한곳에 모으고, 10초 만에 견적서·발주서 텍스트와 인쇄용 카드를 만들고, 카톡·메일 팔로업 문구를 원탭으로 복사하세요.',
    chips: ['고객 카드·파이프라인', '10초 견적서·발주서', '팔로업 문구 원탭 복사', '무료 · 광고 없음'],
    accent: { main: '#4338CA', soft: '#ECEEFF', deep: '#312E81', ring: '#D5D9FB' },

    mount: function (root) {
      var state = {
        customers: OT.store.get(K_CUS, []),
        quotes: OT.store.get(K_QUO, []),
        target: OT.store.get(K_TGT, { revenue: 0, contracts: 0 }),
        tab: 'pipeline',
        stageFilter: 'all',
        q: '',
        quote: normalizeQuote(OT.store.get(K_DRAFT, null)),
        follow: { customerId: '', name: '', company: '', needs: '', amount: '', sender: '', situation: 'thanks', tone: 'kakao' }
      };
      function saveCus() { OT.store.set(K_CUS, state.customers); }
      function saveQuo() { OT.store.set(K_QUO, state.quotes); }
      function saveTgt() { OT.store.set(K_TGT, state.target); }
      var saveDraft = U.debounce(function () { OT.store.set(K_DRAFT, state.quote); }, 300);

      root.innerHTML =
        '<div class="mod-head">' +
          '<div class="mod-ico">🤝</div>' +
          '<div><div class="mod-name">영업·영업지원 10초 견적·팔로업</div><div class="mod-desc">미팅 직후 1분이면 팔로업까지. 고객 카드 → 견적서 → 후속 문자를 한 번에.</div></div>' +
        '</div>' +
        '<div class="seg mb-14" id="salesSeg" role="tablist" aria-label="영업 도구 선택">' +
          '<button type="button" data-tab="pipeline" role="tab">고객·파이프라인</button>' +
          '<button type="button" data-tab="quote" role="tab">10초 견적</button>' +
          '<button type="button" data-tab="follow" role="tab">팔로업</button>' +
        '</div>' +
        '<div id="salesBody"></div>' +
        '<div class="print-sheet" id="salesPrint"></div>';

      var body = root.querySelector('#salesBody');
      var seg = root.querySelector('#salesSeg');
      var printEl = root.querySelector('#salesPrint');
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
        if (state.tab === 'pipeline') renderPipeline();
        else if (state.tab === 'quote') renderQuote();
        else renderFollow();
      }

      /* ───────────── 고객·파이프라인 ───────────── */
      function pipelineItemsHtml(list) {
        if (!list.length) {
          return '<div class="empty"><b>' + (state.q ? '검색 결과가 없어요' : '아직 고객 카드가 없어요') + '</b>' + (state.q ? '다른 단어로 찾아보세요.' : '「+ 고객 추가」로 첫 거래처를 등록해 보세요.') + '</div>';
        }
        return list.map(function (c) {
          var st = stageOf(c.stage);
          var dd = c.nextDate && c.stage !== 'won' ? U.ddayInfo(c.nextDate) : null;
          return '<div class="item">' +
            '<div class="item-main">' +
              '<div class="item-title">' + U.esc(c.company || '고객사') + ' <span class="badge badge-' + st.cls + '">' + st.label + '</span>' +
                (dd ? ' <span class="badge badge-' + (dd.cls === 'neutral' ? 'neutral' : dd.cls) + '">' + U.esc(dd.label) + '</span>' : '') +
              '</div>' +
              '<div class="item-sub">' + (c.contact ? U.esc(c.contact) : '담당자 미입력') + (c.phone ? ' · ' + U.esc(c.phone) : '') + ' · 예상 ' + U.fmtWon(c.amount || 0) + ' · 성약률 ' + (Number(c.prob) || 0) + '%</div>' +
              (c.needs ? '<div class="item-sub">🎯 ' + U.esc(c.needs) + '</div>' : '') +
              (c.memo ? '<div class="item-sub">📝 ' + U.esc(c.memo) + '</div>' : '') +
              '<div class="row wrap mt-6" style="gap:6px">' +
                (c.stage !== 'won' ? '<button type="button" class="btn btn-soft btn-sm" data-act="stage-next" data-id="' + U.esc(c.id) + '">→ ' + stageOf(nextStage(c.stage)).label + ' 단계</button>' : '') +
                '<button type="button" class="btn btn-ghost btn-sm" data-act="follow" data-id="' + U.esc(c.id) + '">💬 팔로업</button>' +
                '<button type="button" class="icon-btn" data-act="edit" data-id="' + U.esc(c.id) + '" aria-label="수정">✎</button>' +
                '<button type="button" class="icon-btn danger" data-act="del" data-id="' + U.esc(c.id) + '" aria-label="삭제">🗑</button>' +
              '</div>' +
            '</div>' +
          '</div>';
        }).join('');
      }

      function renderPipeline() {
        var t = state.target || { revenue: 0, contracts: 0 };
        var won = state.customers.filter(function (c) { return c.stage === 'won'; });
        var wonAmt = won.reduce(function (a, c) { return a + (Number(c.amount) || 0); }, 0);
        var revPct = t.revenue > 0 ? Math.min(100, Math.round(wonAmt / t.revenue * 100)) : 0;
        var conPct = t.contracts > 0 ? Math.min(100, Math.round(won.length / t.contracts * 100)) : 0;
        var today = U.todayISO();
        var dueToday = state.customers.filter(function (c) { return c.nextDate && c.nextDate <= today && c.stage !== 'won'; });
        var counts = {};
        state.customers.forEach(function (c) { counts[c.stage] = (counts[c.stage] || 0) + 1; });

        var list = state.customers.slice();
        if (state.stageFilter !== 'all') list = list.filter(function (c) { return c.stage === state.stageFilter; });
        if (state.q) {
          var q = state.q.toLowerCase();
          list = list.filter(function (c) { return ((c.company || '') + ' ' + (c.contact || '') + ' ' + (c.needs || '') + ' ' + (c.memo || '')).toLowerCase().indexOf(q) >= 0; });
        }
        list.sort(function (a, b) {
          var ad = a.nextDate || '9999-12-31', bd = b.nextDate || '9999-12-31';
          return ad === bd ? (b.updatedAt || 0) - (a.updatedAt || 0) : (ad < bd ? -1 : 1);
        });

        var chipsHtml = '<button type="button" class="chip chip-mini' + (state.stageFilter === 'all' ? ' active' : '') + '" data-act="sfilter" data-f="all">전체 ' + state.customers.length + '</button>' +
          STAGES.map(function (s) {
            return '<button type="button" class="chip chip-mini' + (state.stageFilter === s.key ? ' active' : '') + '" data-act="sfilter" data-f="' + s.key + '">' + s.label + ' ' + (counts[s.key] || 0) + '</button>';
          }).join('');

        var itemsHtml = pipelineItemsHtml(list);

        body.innerHTML =
          '<section class="card tint">' +
            '<div class="card-h"><div><div class="card-kicker">이번 달 목표</div><h2 class="card-title">매출 · 계약 달성률</h2></div><button type="button" class="btn btn-ghost btn-sm" data-act="target-edit">목표 설정</button></div>' +
            '<div class="col" style="gap:9px">' +
              '<div class="bar-row"><span class="bar-label">매출 ' + U.fmtNum(wonAmt) + '원</span><div class="bar-track"><div class="bar-fill" style="width:' + revPct + '%"></div></div><span class="bar-val">' + revPct + '%</span></div>' +
              '<div class="bar-row"><span class="bar-label">계약 ' + won.length + '건</span><div class="bar-track"><div class="bar-fill" style="width:' + conPct + '%"></div></div><span class="bar-val">' + conPct + '%</span></div>' +
            '</div>' +
            '<div class="help mt-10">목표 매출 ' + (t.revenue ? U.fmtWon(t.revenue) : '미설정') + ' · 목표 계약 ' + (t.contracts ? t.contracts + '건' : '미설정') + ' · 성약 금액은 「성약」 단계 고객의 예상 금액 합계예요.</div>' +
          '</section>' +
          (dueToday.length ?
            '<section class="card" style="border-color:var(--warn);background:var(--warn-soft)">' +
              '<div class="card-h"><h2 class="card-title">⏰ 오늘 챙길 팔로업 ' + dueToday.length + '건</h2></div>' +
              '<div class="chips">' + dueToday.map(function (c) { return '<button type="button" class="chip" data-act="follow" data-id="' + U.esc(c.id) + '">' + U.esc(c.company) + ' · ' + U.esc(c.contact || '담당자') + ' 💬</button>'; }).join('') + '</div>' +
            '</section>' : '') +
          '<section class="card">' +
            '<div class="card-h wrap"><h2 class="card-title"><span class="num">1</span>고객 카드 <span class="muted small" style="font-weight:600">' + state.customers.length + '곳</span></h2><button type="button" class="btn btn-primary btn-sm" data-act="add">+ 고객 추가</button></div>' +
            '<div class="chips mb-10">' + chipsHtml + '</div>' +
            '<input class="input input-sm mb-10" id="salesSearch" type="search" placeholder="회사·담당자·니즈 검색" value="' + U.esc(state.q) + '" aria-label="고객 검색">' +
            '<div class="list" id="salesItems">' + itemsHtml + '</div>' +
          '</section>';
      }

      function openCustomerSheet(c) {
        var isNew = !c;
        c = c || { id: '', company: '', contact: '', phone: '', stage: 'lead', amount: 0, prob: 20, nextDate: '', needs: '', memo: '' };
        var stageOpts = STAGES.map(function (s) { return '<option value="' + s.key + '"' + (s.key === c.stage ? ' selected' : '') + '>' + s.label + '</option>'; }).join('');
        ui.openSheet({
          title: isNew ? '고객 카드 추가' : '고객 카드 수정',
          body:
            '<div class="form-grid cols-2">' +
              '<div class="field span-2"><label for="csCompany">회사·고객명 *</label><input class="input" id="csCompany" type="text" value="' + U.esc(c.company) + '" placeholder="예: 한빛상사"></div>' +
              '<div class="field"><label for="csContact">담당자</label><input class="input" id="csContact" type="text" value="' + U.esc(c.contact) + '" placeholder="예: 김민수 팀장"></div>' +
              '<div class="field"><label for="csPhone">연락처</label><input class="input" id="csPhone" type="tel" value="' + U.esc(c.phone) + '" placeholder="010-0000-0000"></div>' +
              '<div class="field"><label for="csStage">단계</label><select class="select" id="csStage">' + stageOpts + '</select></div>' +
              '<div class="field"><label for="csNext">다음 연락일</label><input class="input" id="csNext" type="date" value="' + U.esc(c.nextDate) + '"></div>' +
              '<div class="field"><label for="csAmount">예상 금액(원)</label><input class="input mono" id="csAmount" type="number" inputmode="numeric" min="0" step="10000" value="' + (Number(c.amount) || 0) + '"></div>' +
              '<div class="field"><label for="csProb">성약 확률(%)</label><input class="input" id="csProb" type="number" inputmode="numeric" min="0" max="100" step="10" value="' + (Number(c.prob) || 0) + '"></div>' +
              '<div class="field span-2"><label for="csNeeds">니즈·요청 사항</label><textarea class="textarea" id="csNeeds" rows="2" placeholder="예: 사무용 복합기 3대, 12월 말 설치 희망">' + U.esc(c.needs) + '</textarea></div>' +
              '<div class="field span-2"><label for="csMemo">미팅 메모·거절 사유</label><textarea class="textarea" id="csMemo" rows="2" placeholder="예: 예산 3천만원선, 기존 업체 계약 2월 만료">' + U.esc(c.memo) + '</textarea></div>' +
            '</div>' +
            '<div class="sheet-actions"><button type="button" class="btn btn-ghost" data-sheet-close="1">취소</button><button type="button" class="btn btn-primary" id="csSave">' + (isNew ? '추가' : '저장') + '</button></div>',
          onMount: function (sheet) {
            setTimeout(function () { try { sheet.querySelector('#csCompany').focus(); } catch (e) {} }, 80);
            sheet.querySelector('#csSave').addEventListener('click', function () {
              var company = sheet.querySelector('#csCompany').value.trim();
              if (!company) { ui.toast('회사·고객명을 입력해 주세요'); sheet.querySelector('#csCompany').focus(); return; }
              var rec = {
                id: c.id || U.uid('cus'), company: company,
                contact: sheet.querySelector('#csContact').value.trim(), phone: sheet.querySelector('#csPhone').value.trim(),
                stage: sheet.querySelector('#csStage').value,
                nextDate: sheet.querySelector('#csNext').value || '',
                amount: Math.max(0, Math.round(Number(sheet.querySelector('#csAmount').value) || 0)),
                prob: U.clamp(Math.round(Number(sheet.querySelector('#csProb').value) || 0), 0, 100),
                needs: sheet.querySelector('#csNeeds').value.trim(), memo: sheet.querySelector('#csMemo').value.trim(),
                updatedAt: Date.now()
              };
              if (isNew) state.customers.push(rec);
              else {
                for (var i = 0; i < state.customers.length; i++) if (state.customers[i].id === rec.id) state.customers[i] = rec;
              }
              saveCus(); ui.closeSheet(); render(); ui.toast(isNew ? '고객 카드를 추가했어요 ✓' : '수정했어요 ✓');
            });
          }
        });
      }

      function openTargetSheet() {
        var t = state.target || { revenue: 0, contracts: 0 };
        ui.openSheet({
          title: '이번 달 목표 설정',
          body:
            '<div class="form-grid cols-2">' +
              '<div class="field span-2"><label for="tgRev">매출 목표(원)</label><input class="input mono" id="tgRev" type="number" inputmode="numeric" min="0" step="1000000" value="' + (Number(t.revenue) || 0) + '"></div>' +
              '<div class="field span-2"><label for="tgCon">계약 목표(건)</label><input class="input" id="tgCon" type="number" inputmode="numeric" min="0" step="1" value="' + (Number(t.contracts) || 0) + '"></div>' +
            '</div>' +
            '<p class="help mt-10">「성약」 단계로 옮긴 고객의 예상 금액과 건수로 달성률을 계산해요.</p>' +
            '<div class="sheet-actions"><button type="button" class="btn btn-ghost" data-sheet-close="1">취소</button><button type="button" class="btn btn-primary" id="tgSave">저장</button></div>',
          onMount: function (sheet) {
            sheet.querySelector('#tgSave').addEventListener('click', function () {
              state.target = {
                revenue: Math.max(0, Math.round(Number(sheet.querySelector('#tgRev').value) || 0)),
                contracts: Math.max(0, Math.round(Number(sheet.querySelector('#tgCon').value) || 0))
              };
              saveTgt(); ui.closeSheet(); render(); ui.toast('목표를 저장했어요 ✓');
            });
          }
        });
      }

      /* ───────────── 10초 견적 ───────────── */
      function renderQuote() {
        var q = state.quote;
        var t = quoteTotals(q);
        var cusOpts = '<option value="">직접 입력</option>' + state.customers.map(function (c) {
          return '<option value="' + U.esc(c.id) + '"' + (c.id === q.clientId ? ' selected' : '') + '>' + U.esc(c.company + (c.contact ? ' · ' + c.contact : '')) + '</option>';
        }).join('');
        var linesHtml = q.lines.map(function (l, i) {
          return '<div class="quote-line" data-li="' + i + '" style="display:grid;grid-template-columns:minmax(0,1fr) 54px 90px 44px;gap:6px;align-items:center;margin-bottom:6px">' +
            '<input class="input input-sm" data-lf="name" type="text" placeholder="품명' + (i + 1) + '" value="' + U.esc(l.name) + '" aria-label="품명 ' + (i + 1) + '">' +
            '<input class="input input-sm mono" data-lf="qty" type="number" inputmode="numeric" min="0" step="1" value="' + (Number(l.qty) || 0) + '" aria-label="수량 ' + (i + 1) + '">' +
            '<input class="input input-sm mono" data-lf="price" type="number" inputmode="numeric" min="0" step="1000" value="' + (Number(l.price) || 0) + '" aria-label="단가 ' + (i + 1) + '">' +
            '<button type="button" class="icon-btn danger" data-act="line-del" data-li="' + i + '" aria-label="항목 삭제"' + (q.lines.length <= 1 ? ' disabled style="opacity:.35"' : '') + '>✕</button>' +
          '</div>';
        }).join('');
        var savedHtml = '';
        if (state.quotes.length) {
          savedHtml = '<hr class="section-rule"><div class="card-title" style="font-size:14px;margin-bottom:8px">저장된 문서 <span class="muted small" style="font-weight:600">' + state.quotes.length + '건</span></div><div class="list">' +
            state.quotes.slice().reverse().map(function (sq) {
              var st = quoteTotals(sq);
              return '<div class="item"><div class="item-main"><div class="item-title">' + U.esc(sq.kind) + ' ' + U.esc(sq.no) + ' <span class="badge badge-neutral">' + U.esc(sq.clientName || '고객사') + '</span></div>' +
                '<div class="item-sub">' + U.esc(U.fmtDate(sq.date, false)) + ' · 합계 ' + U.fmtWon(st.total) + '</div></div>' +
                '<div class="item-actions"><button type="button" class="icon-btn" data-act="q-copy" data-id="' + U.esc(sq.id) + '" aria-label="텍스트 복사">📋</button>' +
                '<button type="button" class="icon-btn" data-act="q-load" data-id="' + U.esc(sq.id) + '" aria-label="불러오기">↩</button>' +
                '<button type="button" class="icon-btn danger" data-act="q-del" data-id="' + U.esc(sq.id) + '" aria-label="삭제">🗑</button></div></div>';
            }).join('') + '</div>';
        }

        body.innerHTML =
          '<section class="card tint">' +
            '<div class="card-h wrap"><h2 class="card-title"><span class="num">2</span>10초 견적서 · 발주서</h2><span class="badge badge-accent">' + U.esc(docNo(q, state.quotes)) + '</span></div>' +
            '<div class="seg mb-10" id="qKindSeg">' +
              '<button type="button" data-qkind="견적서" class="' + (q.kind === '견적서' ? 'active' : '') + '">견적서</button>' +
              '<button type="button" data-qkind="발주서" class="' + (q.kind === '발주서' ? 'active' : '') + '">발주서</button>' +
            '</div>' +
            '<div class="form-grid cols-2">' +
              '<div class="field span-2"><label for="qClientSel">고객 불러오기</label><select class="select" id="qClientSel" data-q="clientId">' + cusOpts + '</select></div>' +
              '<div class="field"><label for="qClientName">고객사</label><input class="input" id="qClientName" type="text" data-q="clientName" value="' + U.esc(q.clientName) + '" placeholder="예: 한빛상사"></div>' +
              '<div class="field"><label for="qClientContact">담당자</label><input class="input" id="qClientContact" type="text" data-q="clientContact" value="' + U.esc(q.clientContact) + '" placeholder="예: 김민수 팀장"></div>' +
              '<div class="field"><label for="qDate">작성일</label><input class="input" id="qDate" type="date" data-q="date" value="' + U.esc(q.date) + '"></div>' +
              '<div class="field"><label for="qDue" id="qDueLabel">' + (q.kind === '발주서' ? '납기일' : '유효기간') + '</label><input class="input" id="qDue" type="date" data-q="due" value="' + U.esc(q.due) + '"></div>' +
            '</div>' +
            '<hr class="section-rule">' +
            '<div class="row between mb-10"><span class="field-label">품목 · 수량 · 단가</span><span class="help">단가는 부가세 별도 금액</span></div>' +
            '<div id="qLines">' + linesHtml + '</div>' +
            '<button type="button" class="btn btn-ghost btn-sm btn-block" data-act="line-add">+ 품목 추가</button>' +
            '<div class="form-grid cols-2 mt-14">' +
              '<div class="field"><label for="qDiscount">할인 금액(원)</label><input class="input mono" id="qDiscount" type="number" inputmode="numeric" min="0" step="1000" data-q="discount" value="' + (Number(q.discount) || 0) + '"></div>' +
              '<div class="field"><label for="qTerms">결제 조건</label><input class="input" id="qTerms" type="text" data-q="terms" value="' + U.esc(q.terms) + '"></div>' +
              '<div class="field span-2"><label for="qNote">비고</label><input class="input" id="qNote" type="text" data-q="note" value="' + U.esc(q.note) + '" placeholder="예: 배송비 포함, 설치 후 7일 내 잔금"></div>' +
            '</div>' +
            '<div class="mt-14" id="qTotals">' + quoteTotalsHtml(t) + '</div>' +
            '<div class="btn-group mt-14">' +
              '<button type="button" class="btn btn-primary" data-act="q-copy-current">📋 ' + (q.kind === '발주서' ? '발주서' : '견적서') + ' 텍스트 복사</button>' +
              '<button type="button" class="btn btn-soft" data-act="q-card">🖼 카드 PNG</button>' +
            '</div>' +
            '<div class="btn-group mt-6">' +
              '<button type="button" class="btn btn-ghost btn-sm" data-act="q-print">🖨 인쇄용으로 열기</button>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-act="q-save">💾 문서 저장</button>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-act="q-reset">새로 작성</button>' +
            '</div>' +
            '<p class="help mt-10">입력 내용은 이 기기에 자동 임시 저장돼요. 새로고침해도 이어서 쓸 수 있어요.</p>' +
          '</section>' +
          '<section class="card">' + savedHtml + (state.quotes.length ? '' : '<div class="empty"><b>저장된 문서가 없어요</b>견적서를 만들고 「문서 저장」을 누르면 여기에 모여요.</div>') + '</section>';
      }
      function quoteTotalsHtml(t) {
        function row(label, val, strong) {
          return '<div class="row between" style="gap:10px;padding:3px 0"><span class="' + (strong ? 'bold' : 'muted small semibold') + '">' + label + '</span><span class="mono ' + (strong ? 'bold' : 'semibold') + '" style="white-space:nowrap">' + U.fmtWon(val) + '</span></div>';
        }
        return '<div class="parse-preview" style="margin-top:0;padding:10px 14px;width:100%">' +
          row('공급가액 (품목 합계)', t.sub) +
          (t.disc > 0 ? '<div class="row between" style="gap:10px;padding:3px 0"><span class="muted small semibold">할인</span><span class="mono semibold" style="white-space:nowrap;color:var(--danger)">−' + U.fmtWon(t.disc) + '</span></div>' : '') +
          row('과세표준', t.taxable) +
          row('부가세 10%', t.vat) +
          '<div class="hr" style="margin:7px 0"></div>' +
          '<div class="row between" style="gap:10px"><span class="bold" style="font-size:15px">합계금액 <span class="muted tiny" style="font-weight:600">부가세 포함</span></span><span class="mono" style="font-size:20px;font-weight:800;color:var(--accent-deep);white-space:nowrap">' + U.fmtWon(t.total) + '</span></div>' +
        '</div>';
      }
      function updateQuoteTotals() {
        var el = $('#qTotals'); if (el) el.innerHTML = quoteTotalsHtml(quoteTotals(state.quote));
        var badge = body.querySelector('.badge-accent'); if (badge) badge.textContent = docNo(state.quote, state.quotes);
      }
      function renderQuoteLines() {
        var el = $('#qLines'); if (!el) return;
        var q = state.quote;
        el.innerHTML = q.lines.map(function (l, i) {
          return '<div class="quote-line" data-li="' + i + '" style="display:grid;grid-template-columns:minmax(0,1fr) 54px 90px 44px;gap:6px;align-items:center;margin-bottom:6px">' +
            '<input class="input input-sm" data-lf="name" type="text" placeholder="품명' + (i + 1) + '" value="' + U.esc(l.name) + '" aria-label="품명 ' + (i + 1) + '">' +
            '<input class="input input-sm mono" data-lf="qty" type="number" inputmode="numeric" min="0" step="1" value="' + (Number(l.qty) || 0) + '" aria-label="수량 ' + (i + 1) + '">' +
            '<input class="input input-sm mono" data-lf="price" type="number" inputmode="numeric" min="0" step="1000" value="' + (Number(l.price) || 0) + '" aria-label="단가 ' + (i + 1) + '">' +
            '<button type="button" class="icon-btn danger" data-act="line-del" data-li="' + i + '" aria-label="항목 삭제"' + (q.lines.length <= 1 ? ' disabled style="opacity:.35"' : '') + '>✕</button>' +
          '</div>';
        }).join('');
      }
      function quoteCard() {
        var q = state.quote, t = quoteTotals(q);
        var topLines = q.lines.filter(function (l) { return l.name || l.price; }).slice(0, 3).map(function (l) {
          return '· ' + (l.name || '품목') + ' × ' + U.fmtNum(l.qty) + ' — ' + U.fmtWon((Number(l.qty) || 0) * (Number(l.price) || 0));
        }).join('\n');
        ui.saveCard({
          filename: (q.kind === '발주서' ? '발주서_' : '견적서_') + U.todayISO() + '.png',
          accent: '#4338CA', soft: '#ECEEFF',
          tag: q.kind + ' · ' + docNo(q, state.quotes),
          title: q.clientName || '고객사',
          subtitle: (q.clientContact ? q.clientContact + ' · ' : '') + '작성일 ' + U.fmtDate(q.date, false),
          rows: [
            { label: '합계금액 (부가세 포함)', value: U.fmtWon(t.total), big: true },
            { label: '내역', value: topLines || '품목을 입력해 주세요', maxLines: 3 },
            { label: (q.kind === '발주서' ? '납기일' : '유효기간'), value: q.due ? U.fmtDate(q.due, true) + '까지' : '-' }
          ],
          footer: '문의: ' + (q.clientContact || q.clientName || '담당자') + ' · 무료로 만든 문서'
        });
      }

      /* ───────────── 팔로업 ───────────── */
      function renderFollow() {
        var f = state.follow;
        var cusOpts = '<option value="">직접 입력</option>' + state.customers.map(function (c) {
          return '<option value="' + U.esc(c.id) + '"' + (c.id === f.customerId ? ' selected' : '') + '>' + U.esc(c.company + (c.contact ? ' · ' + c.contact : '')) + '</option>';
        }).join('');
        var chips = SITUATIONS.map(function (s) {
          return '<button type="button" class="chip' + (f.situation === s.key ? ' active' : '') + '" data-act="situation" data-s="' + s.key + '">' + s.label + '</button>';
        }).join('');
        var txt = followText(f, f.situation);
        body.innerHTML =
          '<section class="card tint">' +
            '<div class="card-h"><h2 class="card-title"><span class="num">3</span>상황별 팔로업 문구</h2><span class="badge badge-accent">원탭 복사</span></div>' +
            '<div class="form-grid cols-2">' +
              '<div class="field span-2"><label for="fCus">고객 불러오기</label><select class="select" id="fCus" data-f="customerId">' + cusOpts + '</select></div>' +
              '<div class="field"><label for="fName">받는 분 이름</label><input class="input" id="fName" type="text" data-f="name" value="' + U.esc(f.name) + '" placeholder="예: 김민수 팀장"></div>' +
              '<div class="field"><label for="fCompany">회사·소속(메일용)</label><input class="input" id="fCompany" type="text" data-f="company" value="' + U.esc(f.company) + '" placeholder="예: 한빛상사"></div>' +
              '<div class="field span-2"><label for="fNeeds">니즈·안건</label><input class="input" id="fNeeds" type="text" data-f="needs" value="' + U.esc(f.needs) + '" placeholder="예: 복합기 3대 견적"></div>' +
              '<div class="field"><label for="fAmount">금액·조건(선택)</label><input class="input" id="fAmount" type="text" data-f="amount" value="' + U.esc(f.amount) + '" placeholder="예: 2,850,000원, 12월 말 납품"></div>' +
              '<div class="field"><label for="fSender">내 이름(서명·선택)</label><input class="input" id="fSender" type="text" data-f="sender" value="' + U.esc(f.sender) + '" placeholder="예: 이현석"></div>' +
            '</div>' +
            '<div class="field-label mt-14 mb-10">어떤 상황인가요?</div>' +
            '<div class="chips mb-10">' + chips + '</div>' +
            '<div class="seg mb-10" id="fToneSeg">' +
              '<button type="button" data-tone="kakao" class="' + (f.tone === 'kakao' ? 'active' : '') + '">💬 카톡용 (간결)</button>' +
              '<button type="button" data-tone="mail" class="' + (f.tone === 'mail' ? 'active' : '') + '">✉️ 메일용 (정중)</button>' +
            '</div>' +
            '<div class="parse-preview" style="margin-top:0">' +
              '<div class="parse-head"><strong>💬 보낼 문구 미리보기</strong></div>' +
              '<div class="pre" id="followOut" style="font-size:14px;line-height:1.65;background:#fff;border:1px solid var(--line-2);border-radius:13px;padding:12px;min-height:96px"></div>' +
            '</div>' +
            '<div class="btn-group mt-14">' +
              '<button type="button" class="btn btn-primary" data-act="follow-copy">📋 문구 복사</button>' +
              '<button type="button" class="btn btn-soft" data-act="follow-share">📤 바로 공유</button>' +
            '</div>' +
          '</section>';
        var out = $('#followOut'); if (out) out.textContent = txt;
      }
      function updateFollowOut() {
        var out = $('#followOut'); if (out) out.textContent = followText(state.follow, state.follow.situation);
      }
      function pickCustomer(id) {
        var c = state.customers.filter(function (x) { return x.id === id; })[0];
        state.follow.customerId = id;
        if (c) {
          state.follow.name = c.contact || '';
          state.follow.company = c.company || '';
          state.follow.needs = c.needs || '';
          state.follow.amount = c.amount ? U.fmtWon(c.amount) : '';
        }
      }

      /* ───────────── 이벤트 (위임) ───────────── */
      seg.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('button[data-tab]') : null;
        if (!b) return;
        state.tab = b.getAttribute('data-tab');
        render();
      });

      root.addEventListener('click', function (ev) {
        var btn = ev.target.closest ? ev.target.closest('[data-act]') : null;
        if (!btn || !root.contains(btn)) return;
        var act = btn.getAttribute('data-act');
        var id = btn.getAttribute('data-id');

        if (act === 'add') { openCustomerSheet(null); return; }
        if (act === 'edit') { openCustomerSheet(state.customers.filter(function (c) { return c.id === id; })[0]); return; }
        if (act === 'del') {
          var c = state.customers.filter(function (x) { return x.id === id; })[0];
          if (!c) return;
          ui.confirmSheet('고객 카드 삭제', (c.company || '') + ' 카드를 삭제할까요?', '삭제', function () {
            state.customers = state.customers.filter(function (x) { return x.id !== id; });
            saveCus(); render(); ui.toast('삭제했어요');
          });
          return;
        }
        if (act === 'stage-next') {
          var c2 = state.customers.filter(function (x) { return x.id === id; })[0];
          if (!c2) return;
          var nk = nextStage(c2.stage);
          c2.stage = nk; c2.updatedAt = Date.now();
          if (nk === 'won') c2.prob = 100;
          saveCus(); render(); ui.toast(stageOf(nk).label + ' 단계로 옮겼어요 ✓');
          return;
        }
        if (act === 'follow') {
          state.tab = 'follow';
          pickCustomer(id);
          render();
          return;
        }
        if (act === 'sfilter') { state.stageFilter = btn.getAttribute('data-f'); renderPipeline(); return; }
        if (act === 'target-edit') { openTargetSheet(); return; }

        if (act === 'situation') {
          state.follow.situation = btn.getAttribute('data-s');
          renderFollow();
          return;
        }
        if (act === 'follow-copy') { ui.copyText(followText(state.follow, state.follow.situation)); return; }
        if (act === 'follow-share') { ui.shareText({ title: '팔로업 문구', text: followText(state.follow, state.follow.situation) }); return; }

        if (act === 'line-add') {
          state.quote.lines.push({ name: '', qty: 1, price: 0 });
          saveDraft(); renderQuoteLines(); updateQuoteTotals();
          var lines = root.querySelectorAll('#qLines [data-lf="name"]');
          if (lines.length) lines[lines.length - 1].focus();
          return;
        }
        if (act === 'line-del') {
          var li = Number(btn.getAttribute('data-li'));
          if (state.quote.lines.length <= 1) return;
          state.quote.lines.splice(li, 1);
          saveDraft(); renderQuoteLines(); updateQuoteTotals();
          return;
        }
        if (act === 'q-copy-current') { ui.copyText(quoteText(state.quote, state.quotes)); return; }
        if (act === 'q-card') { quoteCard(); return; }
        if (act === 'q-print') {
          printEl.innerHTML = printHtml(state.quote, state.quotes);
          try { window.print(); } catch (e) { ui.toast('인쇄를 지원하지 않는 환경이에요'); }
          return;
        }
        if (act === 'q-save') {
          var q = state.quote;
          if (!q.clientName && !q.lines.some(function (l) { return l.name; })) { ui.toast('고객사나 품목을 먼저 입력해 주세요'); return; }
          if (!q.no) q.no = nextDocNo(q.kind, state.quotes);
          if (!q.id) q.id = U.uid('quo');
          var copy = JSON.parse(JSON.stringify(q));
          var idx = -1;
          state.quotes.forEach(function (x, i) { if (x.id === copy.id) idx = i; });
          if (idx >= 0) state.quotes[idx] = copy; else state.quotes.push(copy);
          saveQuo(); OT.store.set(K_DRAFT, q); renderQuote(); ui.toast('문서를 저장했어요 ✓');
          return;
        }
        if (act === 'q-reset') {
          state.quote = defaultQuote();
          OT.store.set(K_DRAFT, state.quote); renderQuote(); ui.toast('새 문서로 비웠어요');
          return;
        }
        if (act === 'q-load') {
          var sq = state.quotes.filter(function (x) { return x.id === id; })[0];
          if (!sq) return;
          state.quote = normalizeQuote(JSON.parse(JSON.stringify(sq)));
          state.quote.no = ''; // 불러온 뒤 저장하면 새 번호 부여
          OT.store.set(K_DRAFT, state.quote); renderQuote(); ui.toast('문서를 불러왔어요');
          return;
        }
        if (act === 'q-copy') {
          var sq2 = state.quotes.filter(function (x) { return x.id === id; })[0];
          if (sq2) ui.copyText(quoteText(sq2, state.quotes));
          return;
        }
        if (act === 'q-del') {
          var sq3 = state.quotes.filter(function (x) { return x.id === id; })[0];
          if (!sq3) return;
          ui.confirmSheet('문서 삭제', sq3.kind + ' ' + sq3.no + ' 문서를 삭제할까요?', '삭제', function () {
            state.quotes = state.quotes.filter(function (x) { return x.id !== id; });
            saveQuo(); renderQuote(); ui.toast('삭제했어요');
          });
          return;
        }
      });

      /* 입력 위임 */
      root.addEventListener('input', function (ev) {
        var t = ev.target;
        if (!t || !t.getAttribute) return;
        if (t.id === 'salesSearch') {
          state.q = (t.value || '').trim();
          var c = state.customers.slice();
          if (state.stageFilter !== 'all') c = c.filter(function (x) { return x.stage === state.stageFilter; });
          if (state.q) { var q = state.q.toLowerCase(); c = c.filter(function (x) { return ((x.company || '') + ' ' + (x.contact || '') + ' ' + (x.needs || '') + ' ' + (x.memo || '')).toLowerCase().indexOf(q) >= 0; }); }
          c.sort(function (a, b) { var ad = a.nextDate || '9999-12-31', bd = b.nextDate || '9999-12-31'; return ad === bd ? (b.updatedAt || 0) - (a.updatedAt || 0) : (ad < bd ? -1 : 1); });
          var wrapItems = root.querySelector('#salesItems');
          if (wrapItems) wrapItems.innerHTML = pipelineItemsHtml(c);
          return;
        }
        var qk = t.getAttribute('data-q');
        if (qk && state.tab === 'quote') {
          var v = t.value;
          if (qk === 'discount') state.quote.discount = Math.max(0, Number(v) || 0);
          else if (qk === 'clientId') return; // change 이벤트에서 처리
          else state.quote[qk] = v;
          saveDraft(); updateQuoteTotals();
          return;
        }
        var lf = t.getAttribute('data-lf');
        if (lf && state.tab === 'quote') {
          var lineEl = t.closest ? t.closest('[data-li]') : null;
          if (!lineEl) return;
          var i = Number(lineEl.getAttribute('data-li'));
          if (!state.quote.lines[i]) return;
          if (lf === 'name') state.quote.lines[i].name = t.value;
          else state.quote.lines[i][lf] = Math.max(0, Number(t.value) || 0);
          saveDraft(); updateQuoteTotals();
          return;
        }
        var fk = t.getAttribute('data-f');
        if (fk && state.tab === 'follow') {
          if (fk === 'customerId') return;
          state.follow[fk] = t.value;
          updateFollowOut();
        }
      });

      root.addEventListener('change', function (ev) {
        var t = ev.target;
        if (!t || !t.getAttribute) return;
        if (t.getAttribute('data-q') === 'clientId' && state.tab === 'quote') {
          var id = t.value;
          state.quote.clientId = id;
          var c = state.customers.filter(function (x) { return x.id === id; })[0];
          if (c) {
            state.quote.clientName = c.company || '';
            state.quote.clientContact = c.contact || '';
            var n1 = root.querySelector('#qClientName'), n2 = root.querySelector('#qClientContact');
            if (n1) n1.value = state.quote.clientName;
            if (n2) n2.value = state.quote.clientContact;
          }
          saveDraft();
          return;
        }
        if (t.getAttribute('data-f') === 'customerId' && state.tab === 'follow') {
          pickCustomer(t.value);
          renderFollow();
          return;
        }
      });

      root.addEventListener('click', function (ev) {
        var kb = ev.target.closest ? ev.target.closest('[data-qkind]') : null;
        if (kb && state.tab === 'quote') {
          state.quote.kind = kb.getAttribute('data-qkind');
          if (!state.quote.id) state.quote.no = '';
          saveDraft(); renderQuote(); return;
        }
        var tb = ev.target.closest ? ev.target.closest('[data-tone]') : null;
        if (tb && state.tab === 'follow') {
          state.follow.tone = tb.getAttribute('data-tone');
          renderFollow(); return;
        }
      });

      render();

      function quickCopyText() {
        if (state.tab === 'quote') return quoteText(state.quote, state.quotes);
        if (state.tab === 'follow') return followText(state.follow, state.follow.situation);
        var lines = ['🤝 고객 파이프라인 (' + state.customers.length + '곳)'];
        state.customers.forEach(function (c) {
          var st = stageOf(c.stage);
          lines.push('• ' + (c.company || '고객사') + ' [' + st.label + '] ' + (c.contact || '') + ' · 예상 ' + U.fmtWon(c.amount || 0) + (c.nextDate ? ' · 다음 연락 ' + U.fmtDate(c.nextDate, false) : ''));
        });
        if (state.customers.length === 0) lines.push('아직 등록된 고객 카드가 없어요.');
        lines.push('— 오피스 툴킷 · 영업 10초 견적·팔로업');
        return lines.join('\n');
      }

      return {
        destroy: function () {},
        quickCopy: function () { ui.copyText(quickCopyText()); },
        quickShare: function () { ui.shareText({ title: '영업 10초 견적·팔로업', text: quickCopyText() }); }
      };
    }
  });

  OT.salesLib = { quoteTotals: quoteTotals, quoteText: quoteText, followText: followText, nextStage: nextStage, STAGES: STAGES };
})();
