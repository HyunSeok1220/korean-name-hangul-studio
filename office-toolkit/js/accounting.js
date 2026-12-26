/* 🎙️ 음성 경리·회계 장부 — 문장/음성으로 지출·수입을 정리하고 월별 요약·CSV·카톡 공유 */
(function () {
  'use strict';
  var U = OT.util, ui = OT.ui;
  var KEY = 'accounting.entries';
  var MONTH_KEY = 'accounting.month';
  var MIC_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" stroke="none"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/><path d="M8.5 21h7"/></svg>';

  var CATS = [
    { name: '복리후생비', words: ['식대', '점심', '저녁', '야식', '커피', '스타벅스', '카페', '간식', '도시락', '복리후생', '음료', '식비'], vat: '공제 가능', note: '임직원 식대·간식은 복리후생비. 법인카드·세금계산서 등 적격증빙이 있으면 부가세를 공제받을 수 있어요.' },
    { name: '접대비', words: ['접대', '거래처', '회식', '술', '골프', '고객', '선물', '미팅'], vat: '공제 불가', note: '접대비 관련 매입세액은 원칙적으로 공제되지 않아요. 법인카드·세금계산서 등 적격증빙을 꼭 챙기세요(건당 3만원 초과 시 적격증빙 필수).' },
    { name: '여비교통비', words: ['택시', '주유', '기차', 'KTX', '항공', '버스', '출장', '주차', '통행료', '교통'], vat: '공제 가능', note: '출장·업무 이동 교통비. 적격증빙이 있으면 부가세 공제 대상이에요.' },
    { name: '소모품비', words: ['문구', '사무용품', '종이', '프린터', '토너', '소모품'], vat: '공제 가능', note: '사무용품·소모품. 세금계산서·카드매출전표 등 적격증빙이 있으면 공제 대상이에요.' },
    { name: '통신비', words: ['통신', '인터넷', '휴대폰', '전화', '요금'], vat: '공제 가능', note: '통신비. 사업자 명의 + 적격증빙이면 공제 대상이에요.' },
    { name: '임차료', words: ['임대', '월세', '사무실', '렌트'], vat: '공제 가능', note: '사업장 임차료. 세금계산서 등 적격증빙이 있으면 공제 대상이에요.' },
    { name: '광고선전비', words: ['광고', '홍보', '배너', '포스터', '인쇄', '명함', '마케팅'], vat: '공제 가능', note: '광고·홍보비. 적격증빙이 있으면 공제 대상이에요.' },
    { name: '지급수수료', words: ['수수료', '컨설팅', '용역', '대행', '구독'], vat: '공제 가능', note: '용역·수수료. 세금계산서 등 적격증빙이 있으면 공제 대상이에요.' },
    { name: '차량유지비', words: ['차량', '세차', '보험', '수리'], vat: '공제 가능', note: '업무용 차량 유지비. 적격증빙이 있으면 공제 대상이에요.' },
    { name: '교육훈련비', words: ['교육', '강의', '세미나', '도서', '수강'], vat: '공제 가능', note: '교육·도서. 적격증빙이 있으면 공제 대상이에요.' },
    { name: '기타', words: [], vat: '확인 필요', note: '계정과목을 직접 선택해 주세요.' }
  ];
  var EVIDENCES = ['세금계산서', '현금영수증', '법인카드', '영수증', '계좌이체', '기타'];

  function findCat(name) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].name === name) return CATS[i];
    return CATS[CATS.length - 1];
  }

  function detectCat(text) {
    var t = text || '';
    for (var i = 0; i < CATS.length; i++) {
      if (CATS[i].name !== '기타' && t.indexOf(CATS[i].name) >= 0) return CATS[i];
    }
    // '접대'는 다른 단어보다 우선
    var top = ['접대비', '여비교통비', '복리후생비'];
    for (var k = 0; k < top.length; k++) {
      var c = findCat(top[k]);
      for (var w = 0; w < c.words.length; w++) if (t.indexOf(c.words[w]) >= 0 && (top[k] !== '복리후생비' || t.indexOf('거래처') < 0)) return c;
    }
    for (var j = 0; j < CATS.length; j++) {
      if (CATS[j].name === '기타') continue;
      for (var m = 0; m < CATS[j].words.length; m++) if (t.indexOf(CATS[j].words[m]) >= 0) return CATS[j];
    }
    return findCat('기타');
  }

  function detectEvidence(text) {
    var t = text || '';
    if (t.indexOf('세금계산서') >= 0 || t.indexOf('계산서') >= 0) return '세금계산서';
    if (t.indexOf('현금영수증') >= 0) return '현금영수증';
    if (t.indexOf('법인카드') >= 0) return '법인카드';
    if (t.indexOf('카드') >= 0) return '법인카드';
    if (t.indexOf('영수증') >= 0) return '영수증';
    if (t.indexOf('계좌이체') >= 0 || t.indexOf('이체') >= 0 || t.indexOf('송금') >= 0) return '계좌이체';
    return '기타';
  }

  function detectType(text) {
    var t = text || '';
    if (/(매출|수입|입금|판매|청구|계약금|용역대금|외상대)/.test(t)) return 'income';
    return 'expense';
  }

  var STOP = { '오늘': 1, '어제': 1, '그제': 1, '내일': 1, '방금': 1, '지출': 1, '수입': 1, '결제': 1, '사용': 1, '지급': 1, '지불': 1, '원': 1, '비용': 1, '내역': 1, '매출': 1, '입금': 1, '카드': 1, '현금': 1, '으로': 1, '에서': 1, '에게': 1 };

  function extractVendor(text, catObj) {
    var t = ' ' + (text || '') + ' ';
    t = t.replace(/\d{4}\s*년/g, ' ').replace(/\d{1,2}\s*월\s*\d{1,2}\s*일/g, ' ').replace(/\d{1,2}\s*월/g, ' ').replace(/\d{1,2}\s*일/g, ' ')
      .replace(/\d{1,2}\s*시/g, ' ').replace(/\d{1,2}\s*\/\s*\d{1,2}/g, ' ');
    t = t.replace(/[0-9][0-9,\.]*(?:\s*(?:억|만|천|백))?(?:\s*[0-9]+(?:\s*(?:만|천|백))?)*\s*원?/g, ' ');
    t = t.replace(/[영공일이삼사오육칠팔구십백천만억]+\s*원/g, ' ');
    t = t.replace(/세금계산서|현금영수증|법인카드|카드|영수증|계좌이체|이체|송금|결제|지급|지불|사용|내역|매출|입금|수입/g, ' ');
    var c = catObj || CATS[CATS.length - 1];
    if (c.name !== '기타') t = t.split(c.name).join(' ');
    for (var w = 0; w < c.words.length; w++) {
      if (c.words[w] === '스타벅스') continue; /* 브랜드명은 거래처로 남깁니다 */
      t = t.split(c.words[w]).join(' ');
    }
    t = t.replace(/\b(비|비용|값|대금)\b/g, ' ');
    var tokens = t.split(/[\s,]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    var out = [];
    for (var k = 0; k < tokens.length; k++) {
      var tk = tokens[k].replace(/(에서|에게|한테|으로|까지|부터|께서|은|는|이|가|을|를|의|에|로|와|과|도|만|씨|님)$/g, '');
      if (tk.length < 2) continue;
      if (STOP[tk]) continue;
      if (/^[0-9]+$/.test(tk)) continue;
      out.push(tk);
    }
    return out.slice(0, 2).join(' ') || '거래처 미입력';
  }

  function parseEntry(text, baseISO) {
    var base = baseISO || U.todayISO();
    var date = U.parseDateText(text, base, 'past') || base;
    var amount = U.parseAmount(text);
    var cat = detectCat(text);
    var evidence = detectEvidence(text);
    var type = detectType(text);
    var vendor = extractVendor(text, cat);
    var vat;
    if (type === 'income') vat = '매출 부가세는 세금계산서 발행 시 신고';
    else if (cat.name === '접대비') vat = '공제 불가';
    else if (evidence === '세금계산서' || evidence === '현금영수증' || evidence === '법인카드') vat = '공제 가능';
    else if (evidence === '영수증' || evidence === '기타') vat = '공제 불가(적격증빙 필요)';
    else vat = '공제 가능(적격증빙 확인)';
    return { date: date, amount: amount || 0, cat: cat.name, catObj: cat, evidence: evidence, type: type, vendor: vendor, vat: vat, raw: text };
  }

  function vatOf(e) {
    if (e.type !== 'expense') return 0;
    if (e.cat === '접대비') return 0;
    if (e.evidence === '세금계산서' || e.evidence === '현금영수증' || e.evidence === '법인카드') return Math.round(e.amount / 11);
    return 0;
  }

  function nextDeadline(baseISO) {
    var base = U.parseISO(baseISO) || new Date();
    var list = [];
    function pushMonthly(day, name) {
      var y = base.getFullYear(), m = base.getMonth();
      var d = new Date(y, m, day, 12);
      if (U.daysBetween(U.toISO(base), U.toISO(d)) < 0) d = new Date(y, m + 1, day, 12);
      list.push({ date: U.toISO(d), name: name });
    }
    pushMonthly(10, '원천세·세금계산서 합계표 제출');
    pushMonthly(10, '4대보험 납부');
    var y = base.getFullYear();
    [new Date(y, 0, 25, 12), new Date(y, 6, 25, 12), new Date(y + 1, 0, 25, 12)].forEach(function (d) {
      if (U.daysBetween(U.toISO(base), U.toISO(d)) >= 0) list.push({ date: U.toISO(d), name: '부가세 확정신고' });
    });
    list.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    return list[0];
  }

  OT.register('accounting', {
    tab: '경리·회계', name: '음성 경리·회계 장부', icon: '🎙️',
    title: '🎙️ 음성 경리·회계 장부',
    kicker: '경리·회계 파트',
    subtitle: '"12월 26일 스타벅스 접대비 45,000원 세금계산서"처럼 말하거나 적으면 날짜·거래처·금액·증빙·계정과목을 자동으로 정리하고, 월별 수입·지출과 부가세 공제 힌트까지 한눈에 보여드려요.',
    chips: ['음성·문장 자동 정리', '월별 요약·부가세 힌트', 'CSV·카톡 내보내기', '무료 · 광고 없음'],
    accent: { main: '#0B7A5B', soft: '#E4F4EE', deep: '#075E46', ring: '#BFE4D7' },

    mount: function (root) {
      var state = {
        entries: OT.store.get(KEY, []),
        month: OT.store.get(MONTH_KEY, U.monthKey()),
        filter: 'all',
        q: '',
        parsed: null,
        editId: null
      };
      var rec = null;

      root.innerHTML =
        '<div class="mod-head">' +
          '<div class="mod-ico">🎙️</div>' +
          '<div><div class="mod-name">음성 경리·회계 장부</div><div class="mod-desc">한 문장이면 지출·수입 기록 끝. 월별 요약과 증빙·부가세 힌트까지.</div></div>' +
        '</div>' +

        '<section class="card tint">' +
          '<div class="card-h"><h2 class="card-title"><span class="num">1</span>말로 부르면 장부에 쏙</h2><span class="badge badge-accent">음성 · 문장</span></div>' +
          '<div class="voice-card">' +
            '<div class="voice-top">' +
              '<button type="button" class="mic-btn" id="accMic" aria-label="음성으로 장부 입력">' + MIC_SVG + '</button>' +
              '<div class="voice-copy"><strong id="accMicTitle">눌러서 말하기</strong><span>“어제 한빛상사 접대비 12만 8천원 세금계산서”처럼 한 문장으로 말해 주세요.</span></div>' +
            '</div>' +
            '<div class="voice-live" id="accLive" hidden aria-live="polite"></div>' +
            '<div class="voice-text-row">' +
              '<input class="input" id="accText" type="text" inputmode="text" autocomplete="off" placeholder="예: 12월 26일 스타벅스 접대비 45,000원 세금계산서" aria-label="장부 문장 입력">' +
              '<button type="button" class="btn btn-primary btn-auto" id="accParse">정리</button>' +
            '</div>' +
            '<div class="voice-note">💡 음성 인식이 안 되는 브라우저에서는 문장 입력으로 똑같이 정리돼요.</div>' +
            '<div id="accPreview" aria-live="polite"></div>' +
          '</div>' +
        '</section>' +

        '<section class="card" id="accSummary"></section>' +
        '<section class="card" id="accList"></section>' +
        '<div class="print-sheet" id="accPrint"></div>';

      var $ = function (sel) { return root.querySelector(sel); };
      var previewEl = $('#accPreview'), summaryEl = $('#accSummary'), listEl = $('#accList');

      function save() { OT.store.set(KEY, state.entries); }
      function monthEntries() {
        return state.entries.filter(function (e) { return String(e.date || '').slice(0, 7) === state.month; });
      }
      function summaryOf(list) {
        var inc = 0, exp = 0, vat = 0, catMap = {};
        list.forEach(function (e) {
          if (e.type === 'income') inc += Number(e.amount) || 0;
          else {
            exp += Number(e.amount) || 0;
            vat += vatOf(e);
            catMap[e.cat] = (catMap[e.cat] || 0) + (Number(e.amount) || 0);
          }
        });
        var cats = Object.keys(catMap).map(function (k) { return { name: k, amount: catMap[k] }; }).sort(function (a, b) { return b.amount - a.amount; });
        return { inc: inc, exp: exp, net: inc - exp, vat: vat, cats: cats, count: list.length };
      }
      function summaryText() {
        var s = summaryOf(monthEntries());
        var lines = ['📒 ' + U.monthLabel(state.month) + ' 경리 요약',
          '• 지출 ' + U.fmtWon(s.exp) + ' (' + monthEntries().filter(function (e) { return e.type !== 'income'; }).length + '건)',
          '• 수입 ' + U.fmtWon(s.inc) + ' (' + monthEntries().filter(function (e) { return e.type === 'income'; }).length + '건)',
          '• 순액 ' + (s.net >= 0 ? '+' : '-') + U.fmtWon(Math.abs(s.net)),
          '• 공제 예상 부가세 약 ' + U.fmtWon(s.vat)];
        if (s.cats.length) lines.push('• 지출 TOP: ' + s.cats.slice(0, 3).map(function (c) { return c.name + ' ' + U.fmtWon(c.amount); }).join(', '));
        lines.push('— 오피스 툴킷 · 음성 경리·회계 장부');
        return lines.join('\n');
      }
      function csvText(list) {
        var rows = [['날짜', '구분', '거래처', '계정과목', '증빙', '금액', '부가세공제', '메모']];
        list.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (e) {
          rows.push([e.date, e.type === 'income' ? '수입' : '지출', e.vendor, e.cat, e.evidence, String(Number(e.amount) || 0), e.type === 'income' ? '-' : (vatOf(e) ? U.fmtNum(vatOf(e)) : '0'), e.memo || '']);
        });
        return rows.map(function (r) {
          return r.map(function (c) { return '"' + String(c === null || c === undefined ? '' : c).replace(/"/g, '""') + '"'; }).join(',');
        }).join('\r\n');
      }

      /* ── 미리보기(파싱 결과) ── */
      function renderPreview() {
        var p = state.parsed;
        if (!p) { previewEl.innerHTML = ''; return; }
        var catOpts = CATS.map(function (c) { return '<option value="' + U.esc(c.name) + '"' + (c.name === p.cat ? ' selected' : '') + '>' + U.esc(c.name) + '</option>'; }).join('');
        var evOpts = EVIDENCES.map(function (c) { return '<option value="' + U.esc(c) + '"' + (c === p.evidence ? ' selected' : '') + '>' + U.esc(c) + '</option>'; }).join('');
        var cat = findCat(p.cat);
        var isExp = p.type !== 'income';
        previewEl.innerHTML =
          '<div class="parse-preview">' +
            '<div class="parse-head"><strong>✨ 이렇게 정리했어요</strong><button type="button" class="icon-btn plain" data-act="parse-cancel" aria-label="미리보기 닫기">✕</button></div>' +
            '<div class="parse-tags">' +
              '<span class="badge badge-accent">' + (isExp ? '지출' : '수입') + '</span>' +
              '<span class="badge badge-neutral">' + U.esc(p.cat) + '</span>' +
              '<span class="badge ' + (p.vat.indexOf('공제 가능') === 0 ? 'badge-good' : (p.vat === '공제 불가' ? 'badge-danger' : 'badge-warn')) + '">부가세 ' + U.esc(p.vat) + '</span>' +
            '</div>' +
            '<div class="form-grid cols-2">' +
              '<div class="field"><label for="pfDate">날짜</label><input class="input input-sm" id="pfDate" type="date" value="' + U.esc(p.date) + '"></div>' +
              '<div class="field"><label for="pfType">구분</label><select class="select input-sm" id="pfType"><option value="expense"' + (isExp ? ' selected' : '') + '>지출</option><option value="income"' + (!isExp ? ' selected' : '') + '>수입</option></select></div>' +
              '<div class="field span-2"><label for="pfVendor">거래처</label><input class="input input-sm" id="pfVendor" type="text" value="' + U.esc(p.vendor) + '" placeholder="거래처·상호"></div>' +
              '<div class="field"><label for="pfAmount">금액(원)</label><input class="input input-sm mono" id="pfAmount" type="number" inputmode="numeric" min="0" step="1" value="' + (Number(p.amount) || 0) + '"></div>' +
              '<div class="field"><label for="pfEvidence">증빙</label><select class="select input-sm" id="pfEvidence">' + evOpts + '</select></div>' +
              '<div class="field"><label for="pfCat">계정과목</label><select class="select input-sm" id="pfCat">' + catOpts + '</select></div>' +
              '<div class="field"><label for="pfMemo">메모 (선택)</label><input class="input input-sm" id="pfMemo" type="text" value="" placeholder="적요·사용처"></div>' +
            '</div>' +
            '<p class="help mt-10" id="pfNote">💡 ' + U.esc(cat.note) + '</p>' +
            '<div class="btn-group mt-10"><button type="button" class="btn btn-ghost" data-act="parse-cancel">취소</button><button type="button" class="btn btn-primary" data-act="parse-save">장부에 저장</button></div>' +
          '</div>';
        var catSel = $('#pfCat'), typeSel = $('#pfType');
        catSel.addEventListener('change', function () {
          state.parsed.cat = catSel.value;
          var c = findCat(catSel.value);
          var noteEl = $('#pfNote');
          if (noteEl) noteEl.textContent = '💡 ' + c.note;
          var vat = typeSel.value === 'income' ? '매출 부가세는 세금계산서 발행 시 신고' : (c.name === '접대비' ? '공제 불가' : (['세금계산서', '현금영수증', '법인카드'].indexOf($('#pfEvidence').value) >= 0 ? '공제 가능' : '공제 불가(적격증빙 필요)'));
          var tags = previewEl.querySelector('.parse-tags');
          if (tags) {
            tags.children[1].textContent = c.name;
            tags.children[2].textContent = '부가세 ' + vat;
            tags.children[2].className = 'badge ' + (vat.indexOf('공제 가능') === 0 ? 'badge-good' : (vat === '공제 불가' ? 'badge-danger' : 'badge-warn'));
          }
        });
        typeSel.addEventListener('change', function () {
          state.parsed.type = typeSel.value;
          var tags = previewEl.querySelector('.parse-tags');
          if (tags) tags.children[0].textContent = typeSel.value === 'income' ? '수입' : '지출';
        });
      }

      function handleParse(text) {
        var t = (text || '').trim();
        if (!t) { ui.toast('예: 어제 스타벅스 접대비 45,000원 세금계산서'); return; }
        var p = parseEntry(t);
        state.parsed = p;
        renderPreview();
        var amt = $('#pfAmount');
        if (!p.amount) {
          ui.toast('금액을 찾지 못했어요. 금액 칸에 직접 넣어 주세요');
          if (amt) { amt.focus(); }
        } else {
          setTimeout(function () { var pv = previewEl.querySelector('.parse-preview'); if (pv && pv.scrollIntoView) pv.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 30);
        }
      }

      /* ── 월 요약 ── */
      function renderSummary() {
        var list = monthEntries();
        var s = summaryOf(list);
        var dl = nextDeadline();
        var dlInfo = U.ddayInfo(dl.date);
        var dlShort = dl.name.indexOf('원천세') === 0 ? '원천세·합계표' : dl.name.indexOf('4대보험') === 0 ? '4대보험 납부' : '부가세 신고';
        var maxCat = s.cats.length ? s.cats[0].amount : 0;
        var bars = s.cats.slice(0, 5).map(function (c) {
          return '<div class="bar-row"><span class="bar-label">' + U.esc(c.name) + '</span><div class="bar-track"><div class="bar-fill" style="width:' + Math.max(3, Math.round(c.amount / maxCat * 100)) + '%"></div></div><span class="bar-val">' + U.fmtWon(c.amount) + '</span></div>';
        }).join('');
        summaryEl.innerHTML =
          '<div class="card-h wrap">' +
            '<div><div class="card-kicker">월별 요약</div><h2 class="card-title">' + U.monthLabel(state.month) + '</h2></div>' +
            '<div class="row">' +
              '<button type="button" class="icon-btn" data-act="month-prev" aria-label="이전 달">◀</button>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-act="month-now">이번 달</button>' +
              '<button type="button" class="icon-btn" data-act="month-next" aria-label="다음 달">▶</button>' +
            '</div>' +
          '</div>' +
          '<div class="stat-grid two">' +
            '<div class="stat"><div class="stat-label">지출</div><div class="stat-value">' + U.fmtWon(s.exp) + '</div><div class="stat-note">' + list.filter(function (e) { return e.type !== 'income'; }).length + '건</div></div>' +
            '<div class="stat"><div class="stat-label">수입</div><div class="stat-value">' + U.fmtWon(s.inc) + '</div><div class="stat-note">' + list.filter(function (e) { return e.type === 'income'; }).length + '건</div></div>' +
          '</div>' +
          '<div class="stat mt-10" style="display:flex;align-items:center;justify-content:space-between;gap:10px;border-color:' + (s.net >= 0 ? 'var(--accent-ring);background:var(--accent-soft)' : '#F2CFCA;background:var(--danger-soft)') + '">' +
            '<div><div class="stat-label">순액 (수입 − 지출)</div><div class="stat-note">' + U.esc(U.monthLabel(state.month)) + '</div></div>' +
            '<div class="stat-value" style="font-size:clamp(19px,5.4vw,24px);color:' + (s.net >= 0 ? 'var(--accent-deep)' : 'var(--danger)') + '">' + (s.net < 0 ? '-' : '+') + U.fmtWon(Math.abs(s.net)) + '</div>' +
          '</div>' +
          '<div class="stat-grid two mt-10">' +
            '<div class="stat"><div class="stat-label">공제 예상 부가세</div><div class="stat-value">' + U.fmtWon(s.vat) + '</div><div class="stat-note">적격증빙 · 공제 가능 항목 기준</div></div>' +
            '<div class="stat"><div class="stat-label">다음 경리 마감</div><div class="stat-value" style="font-size:15px;white-space:normal;line-height:1.35">' + U.esc(dlShort) + ' <span class="badge badge-' + (dlInfo.cls === 'neutral' ? 'neutral' : dlInfo.cls) + '">' + U.esc(dlInfo.label) + '</span></div><div class="stat-note">' + U.esc(U.fmtDate(dl.date, false)) + ' · ' + U.esc(dl.name) + '</div></div>' +
          '</div>' +
          (bars ? '<hr class="section-rule"><div class="card-title" style="font-size:13.5px;margin-bottom:8px">지출 계정과목 TOP</div><div class="col" style="gap:7px">' + bars + '</div>' : '') +
          '<div class="btn-group mt-14">' +
            '<button type="button" class="btn btn-soft btn-sm" data-act="csv">⬇ CSV 저장</button>' +
            '<button type="button" class="btn btn-soft btn-sm" data-act="copy-summary">💬 카톡 요약 복사</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-act="card-summary">🖼 요약 카드 PNG</button>' +
          '</div>' +
          '<p class="help mt-10">※ 참고용 정리 도구예요. 세부 공제·신고 기준은 거래처의 세무대리인과 확인해 주세요.</p>';
      }

      /* ── 내역 목록 ── */
      function renderItems() {
        var wrapItems = $('#accItems');
        if (!wrapItems) return;
        var list = monthEntries().slice();
        if (state.filter === 'expense') list = list.filter(function (e) { return e.type !== 'income'; });
        if (state.filter === 'income') list = list.filter(function (e) { return e.type === 'income'; });
        if (state.q) {
          var q = state.q.toLowerCase();
          list = list.filter(function (e) { return ((e.vendor || '') + ' ' + (e.cat || '') + ' ' + (e.memo || '') + ' ' + (e.evidence || '')).toLowerCase().indexOf(q) >= 0; });
        }
        list.sort(function (a, b) { return a.date === b.date ? (b.createdAt || 0) - (a.createdAt || 0) : (a.date < b.date ? 1 : -1); });
        var html = '';
        if (!list.length) {
          html = '<div class="empty"><b>아직 기록이 없어요</b>위에서 한 문장으로 첫 장부를 남겨 보세요.</div>';
        } else {
          var lastDate = null;
          list.forEach(function (e) {
            if (e.date !== lastDate) {
              html += '<div class="items-day">' + U.esc(U.fmtDate(e.date, false)) + '</div>';
              lastDate = e.date;
            }
            html += '<div class="item">' +
              '<div class="item-main">' +
                '<div class="item-title">' + U.esc(e.vendor || '거래처 미입력') + ' <span class="badge badge-neutral">' + U.esc(e.cat) + '</span>' + (e.evidence ? ' <span class="badge badge-' + (e.evidence === '기타' ? 'warn' : 'good') + '">' + U.esc(e.evidence) + '</span>' : '') + '</div>' +
                '<div class="item-sub">' + (e.memo ? U.esc(e.memo) + ' · ' : '') + (e.type === 'income' ? '수입' : '부가세 ' + U.esc(e.type === 'income' ? '' : (e.cat === '접대비' ? '공제 불가' : (vatOf(e) ? '공제 가능' : '확인 필요')))) + '</div>' +
              '</div>' +
              '<div class="item-side"><span class="item-amount ' + (e.type === 'income' ? 'in' : 'out') + '">' + (e.type === 'income' ? '+' : '−') + U.fmtWon(e.amount) + '</span>' +
                '<div class="item-actions"><button type="button" class="icon-btn" data-act="edit" data-id="' + U.esc(e.id) + '" aria-label="수정">✎</button><button type="button" class="icon-btn danger" data-act="del" data-id="' + U.esc(e.id) + '" aria-label="삭제">🗑</button></div>' +
              '</div>' +
            '</div>';
          });
        }
        wrapItems.innerHTML = html;
      }
      function renderList() {
        listEl.innerHTML =
          '<div class="card-h wrap"><h2 class="card-title"><span class="num">2</span>장부 내역 <span class="muted small" id="accCount" style="font-weight:600">' + monthEntries().length + '건</span></h2>' +
            '<div class="chips">' +
              '<button type="button" class="chip chip-mini' + (state.filter === 'all' ? ' active' : '') + '" data-act="filter" data-f="all">전체</button>' +
              '<button type="button" class="chip chip-mini' + (state.filter === 'expense' ? ' active' : '') + '" data-act="filter" data-f="expense">지출</button>' +
              '<button type="button" class="chip chip-mini' + (state.filter === 'income' ? ' active' : '') + '" data-act="filter" data-f="income">수입</button>' +
            '</div>' +
          '</div>' +
          '<input class="input input-sm mb-10" id="accSearch" type="search" placeholder="거래처·계정·메모 검색" value="' + U.esc(state.q) + '" aria-label="장부 검색">' +
          '<div class="list" id="accItems"></div>';
        renderItems();
        var search = $('#accSearch');
        if (search) {
          search.addEventListener('input', U.debounce(function () {
            state.q = (search.value || '').trim();
            var c = $('#accCount');
            if (c) c.textContent = monthEntries().length + '건';
            renderItems();
          }, 220));
        }
      }

      function renderAll() { renderSummary(); renderList(); }

      /* ── 수정 시트 ── */
      function openEdit(id) {
        var e = state.entries.filter(function (x) { return x.id === id; })[0];
        if (!e) return;
        var catOpts = CATS.map(function (c) { return '<option value="' + U.esc(c.name) + '"' + (c.name === e.cat ? ' selected' : '') + '>' + U.esc(c.name) + '</option>'; }).join('');
        var evOpts = EVIDENCES.map(function (c) { return '<option value="' + U.esc(c) + '"' + (c === e.evidence ? ' selected' : '') + '>' + U.esc(c) + '</option>'; }).join('');
        ui.openSheet({
          title: '장부 내역 수정',
          body:
            '<div class="form-grid cols-2">' +
              '<div class="field"><label for="edDate">날짜</label><input class="input input-sm" id="edDate" type="date" value="' + U.esc(e.date) + '"></div>' +
              '<div class="field"><label for="edType">구분</label><select class="select input-sm" id="edType"><option value="expense"' + (e.type !== 'income' ? ' selected' : '') + '>지출</option><option value="income"' + (e.type === 'income' ? ' selected' : '') + '>수입</option></select></div>' +
              '<div class="field span-2"><label for="edVendor">거래처</label><input class="input input-sm" id="edVendor" type="text" value="' + U.esc(e.vendor) + '"></div>' +
              '<div class="field"><label for="edAmount">금액(원)</label><input class="input input-sm mono" id="edAmount" type="number" min="0" step="1" value="' + (Number(e.amount) || 0) + '"></div>' +
              '<div class="field"><label for="edEvidence">증빙</label><select class="select input-sm" id="edEvidence">' + evOpts + '</select></div>' +
              '<div class="field"><label for="edCat">계정과목</label><select class="select input-sm" id="edCat">' + catOpts + '</select></div>' +
              '<div class="field"><label for="edMemo">메모</label><input class="input input-sm" id="edMemo" type="text" value="' + U.esc(e.memo || '') + '"></div>' +
            '</div>' +
            '<div class="sheet-actions"><button type="button" class="btn btn-ghost" data-sheet-close="1">취소</button><button type="button" class="btn btn-primary" id="edSave">수정 저장</button></div>',
          onMount: function (sheet) {
            sheet.querySelector('#edSave').addEventListener('click', function () {
              e.date = sheet.querySelector('#edDate').value || e.date;
              e.type = sheet.querySelector('#edType').value;
              e.vendor = sheet.querySelector('#edVendor').value.trim() || '거래처 미입력';
              e.amount = Math.max(0, Math.round(Number(sheet.querySelector('#edAmount').value) || 0));
              e.evidence = sheet.querySelector('#edEvidence').value;
              e.cat = sheet.querySelector('#edCat').value;
              e.memo = sheet.querySelector('#edMemo').value.trim();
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
        if (act === 'parse-cancel') { state.parsed = null; renderPreview(); return; }
        if (act === 'parse-save') {
          var p = state.parsed;
          if (!p) return;
          var amount = Math.max(0, Math.round(Number($('#pfAmount').value) || 0));
          if (!amount) { ui.toast('금액을 입력해 주세요'); $('#pfAmount').focus(); return; }
          var entry = {
            id: U.uid('acc'), date: $('#pfDate').value || U.todayISO(), type: $('#pfType').value,
            vendor: ($('#pfVendor').value || '').trim() || '거래처 미입력', amount: amount,
            cat: $('#pfCat').value, evidence: $('#pfEvidence').value, memo: ($('#pfMemo').value || '').trim(),
            raw: p.raw || '', createdAt: Date.now()
          };
          state.entries.push(entry);
          save();
          state.month = entry.date.slice(0, 7); OT.store.set(MONTH_KEY, state.month);
          state.parsed = null; renderPreview();
          $('#accText').value = '';
          renderAll();
          ui.toast('장부에 저장했어요 ✓');
          return;
        }
        if (act === 'month-prev') { state.month = U.shiftMonth(state.month, -1); OT.store.set(MONTH_KEY, state.month); renderAll(); return; }
        if (act === 'month-next') { state.month = U.shiftMonth(state.month, 1); OT.store.set(MONTH_KEY, state.month); renderAll(); return; }
        if (act === 'month-now') { state.month = U.monthKey(); OT.store.set(MONTH_KEY, state.month); renderAll(); return; }
        if (act === 'filter') { state.filter = btn.getAttribute('data-f'); renderList(); return; }
        if (act === 'edit') { openEdit(btn.getAttribute('data-id')); return; }
        if (act === 'del') {
          var id = btn.getAttribute('data-id');
          var target = state.entries.filter(function (x) { return x.id === id; })[0];
          if (!target) return;
          ui.confirmSheet('내역 삭제', (target.vendor || '') + ' · ' + U.fmtWon(target.amount) + ' 내역을 삭제할까요?', '삭제', function () {
            state.entries = state.entries.filter(function (x) { return x.id !== id; });
            save(); renderAll(); ui.toast('삭제했어요');
          });
          return;
        }
        if (act === 'csv') {
          var list = monthEntries();
          if (!list.length) { ui.toast('내보낼 내역이 없어요'); return; }
          ui.download('경리장부_' + state.month + '.csv', '\uFEFF' + csvText(list), 'text/csv;charset=utf-8');
          ui.toast('CSV 파일을 저장했어요 ✓');
          return;
        }
        if (act === 'copy-summary') { ui.copyText(summaryText()); return; }
        if (act === 'card-summary') {
          var s = summaryOf(monthEntries());
          var dl2 = nextDeadline();
          ui.saveCard({
            filename: '경리요약_' + state.month + '.png', tag: '월별 경리 요약', title: U.monthLabel(state.month),
            subtitle: '수입 · 지출 · 부가세 공제 예상 한눈에 보기',
            accent: '#0B7A5B', soft: '#E4F4EE',
            rows: [
              { label: '지출', value: U.fmtWon(s.exp), big: true },
              { label: '수입', value: U.fmtWon(s.inc) },
              { label: '순액', value: (s.net < 0 ? '-' : '+') + U.fmtWon(Math.abs(s.net)) },
              { label: '공제 예상 부가세', value: U.fmtWon(s.vat) },
              { label: '다음 경리 마감 (' + U.fmtDate(dl2.date, false) + ' · ' + U.ddayInfo(dl2.date).label + ')', value: dl2.name }
            ]
          });
          return;
        }
      });

      root.addEventListener('keydown', function (ev) {
        if (ev.target && ev.target.id === 'accText' && ev.key === 'Enter') {
          ev.preventDefault();
          handleParse(ev.target.value);
        }
      });

      var micBtn = $('#accMic'), liveEl = $('#accLive'), micTitle = $('#accMicTitle'), textInput = $('#accText');
      function stopRecUi() {
        micBtn.classList.remove('rec'); micTitle.textContent = '눌러서 말하기'; liveEl.hidden = true;
      }
      micBtn.addEventListener('click', function () {
        if (rec) { try { rec.stop(); } catch (e) {} rec = null; stopRecUi(); return; }
        if (!OT.speech.supported()) {
          OT.openVoiceFallback({
            title: '문장으로 불러 주세요',
            note: '이 브라우저에서는 음성 인식을 쓸 수 없어요. 말하듯 문장을 입력하면 똑같이 정리해 드려요.',
            placeholder: '예: 어제 한빛상사 접대비 12만 8천원 세금계산서',
            value: textInput.value,
            onSubmit: function (val) { textInput.value = val; handleParse(val); }
          });
          return;
        }
        var started = false;
        rec = OT.speech.start({
          onStart: function () { started = true; micBtn.classList.add('rec'); micTitle.textContent = '듣고 있어요… (다시 누르면 멈춤)'; liveEl.hidden = false; liveEl.textContent = '말씀해 주세요…'; },
          onResult: function (t) { liveEl.hidden = false; liveEl.textContent = t || '말씀해 주세요…'; },
          onError: function (err) {
            rec = null; stopRecUi();
            if (err === 'not-allowed' || err === 'service-not-allowed') { ui.toast('마이크 권한을 허용해 주세요'); }
            else if (err === 'no-speech' || err === 'aborted') { return; }
            OT.openVoiceFallback({
              title: '문장으로 불러 주세요',
              note: '음성 인식을 쓸 수 없어 문장 입력으로 전환했어요. 말하듯 적으면 똑같이 정리해 드려요.',
              placeholder: '예: 어제 한빛상사 접대비 12만 8천원 세금계산서',
              value: textInput.value,
              onSubmit: function (val) { textInput.value = val; handleParse(val); }
            });
          },
          onEnd: function (t) {
            rec = null; stopRecUi();
            if (t) { textInput.value = t; handleParse(t); }
            else if (started) { ui.toast('잘 들리지 않았어요. 다시 시도하거나 문장으로 입력해 주세요'); }
          }
        });
      });
      $('#accParse').addEventListener('click', function () { handleParse(textInput.value); });

      renderAll();

      return {
        destroy: function () { if (rec) { try { rec.abort(); } catch (e) {} rec = null; } },
        quickCopy: function () { ui.copyText(summaryText()); },
        quickShare: function () { ui.shareText({ title: U.monthLabel(state.month) + ' 경리 요약', text: summaryText() }); }
      };
    }
  });

  /* 테스트·재사용을 위한 파서 노출 */
  OT.accountingParser = { parseEntry: parseEntry, parseAmount: U.parseAmount, parseDateText: U.parseDateText, detectCat: detectCat, detectEvidence: detectEvidence };
})();
