/* 📈 마케팅 — 캠페인 UTM 링크 빌더 & 성과 계산기(CTR·CVR·CPA·ROAS) */
(function () {
  'use strict';
  var U = OT.util, ui = OT.ui;
  var K_UTM = 'marketing.utm', K_PERF = 'marketing.perf';

  var PRESETS = [
    { label: '인스타그램', source: 'instagram', medium: 'social' },
    { label: '카카오톡', source: 'kakao', medium: 'social' },
    { label: '네이버 블로그', source: 'blog', medium: 'referral' },
    { label: '뉴스레터', source: 'newsletter', medium: 'email' },
    { label: '유튜브', source: 'youtube', medium: 'social' },
    { label: '검색광고', source: 'naver', medium: 'cpc' }
  ];
  function buildUtm(u) {
    var raw = (u.url || '').trim();
    if (!raw) return '';
    if (/\s/.test(raw)) return '';
    if (!/^https?:\/\//i.test(raw)) raw = 'https://' + raw;
    try {
      var url = new URL(raw);
      if (!url.hostname || (url.hostname.indexOf('.') < 0 && url.hostname !== 'localhost')) return '';
      var params = [['utm_source', u.source], ['utm_medium', u.medium], ['utm_campaign', u.campaign], ['utm_term', u.term], ['utm_content', u.content]];
      params.forEach(function (p) { if (p[1] && String(p[1]).trim()) url.searchParams.set(p[0], String(p[1]).trim()); });
      return url.toString();
    } catch (e) { return ''; }
  }
  function pct(a, b) { return b > 0 ? (a / b * 100) : null; }
  function ratio(a, b) { return b > 0 ? (a / b) : null; }
  function fmtPct(v) { return v === null ? '—' : (Math.round(v * 10) / 10).toLocaleString('ko-KR') + '%'; }
  function fmtMoneyOrDash(v) { return v === null ? '—' : U.fmtWon(Math.round(v)); }
  function perfMetrics(p) {
    var imp = Math.max(0, Number(p.impressions) || 0);
    var clk = Math.max(0, Number(p.clicks) || 0);
    var conv = Math.max(0, Number(p.conversions) || 0);
    var cost = Math.max(0, Number(p.cost) || 0);
    var rev = Math.max(0, Number(p.revenue) || 0);
    return {
      imp: imp, clk: clk, conv: conv, cost: cost, rev: rev,
      ctr: pct(clk, imp), cpc: ratio(cost, clk), cvr: pct(conv, clk), cpa: ratio(cost, conv),
      roas: pct(rev, cost), aov: ratio(rev, conv)
    };
  }

  OT.register('marketing', {
    tab: '마케팅', name: '마케팅 — 캠페인 UTM·성과 계산기', icon: '📈',
    title: '📈 마케팅 — 캠페인 UTM·성과 계산기',
    kicker: '마케팅 파트',
    subtitle: '캠페인 링크에 UTM을 규칙대로 붙이고, 노출·클릭·전환·비용만 넣으면 CTR·CVR·CPA·ROAS를 바로 계산해요.',
    chips: ['UTM 링크 빌더', '성과 계산기 CTR·CVR·ROAS', '프리셋 저장·복사', '무료 · 광고 없음'],
    accent: { main: '#B0435F', soft: '#FBEBF0', deep: '#7F2A42', ring: '#F0CBD6' },

    mount: function (root) {
      var state = {
        tab: 'utm',
        utm: OT.store.get(K_UTM + '.draft', { url: '', source: '', medium: '', campaign: '', term: '', content: '' }),
        saved: OT.store.get(K_UTM + '.list', []),
        perf: OT.store.get(K_PERF, { impressions: 0, clicks: 0, conversions: 0, cost: 0, revenue: 0 })
      };
      var saveDraft = U.debounce(function () { OT.store.set(K_UTM + '.draft', state.utm); }, 250);
      var savePerf = U.debounce(function () { OT.store.set(K_PERF, state.perf); }, 250);

      root.innerHTML =
        '<div class="mod-head">' +
          '<div class="mod-ico">📈</div>' +
          '<div><div class="mod-name">마케팅 — 캠페인 UTM·성과 계산기</div><div class="mod-desc">유입 경로는 UTM으로 깔끔하게, 캠페인 성과는 숫자로 바로 확인.</div></div>' +
        '</div>' +
        '<div class="seg mb-14" id="mkSeg" role="tablist" aria-label="마케팅 도구 선택">' +
          '<button type="button" data-tab="utm">UTM 링크 빌더</button>' +
          '<button type="button" data-tab="perf">성과 계산기</button>' +
        '</div>' +
        '<div id="mkBody"></div>';

      var body = root.querySelector('#mkBody');
      var seg = root.querySelector('#mkSeg');
      var $ = function (sel) { return root.querySelector(sel); };

      function renderSeg() {
        Array.prototype.forEach.call(seg.querySelectorAll('button'), function (b) {
          var on = b.getAttribute('data-tab') === state.tab;
          b.classList.toggle('active', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
      }
      function render() {
        renderSeg();
        if (state.tab === 'utm') renderUtm();
        else renderPerf();
      }

      /* ── UTM ── */
      function utmOutHtml() {
        var out = buildUtm(state.utm);
        if (!state.utm.url.trim()) return '<span class="muted">기본 URL을 입력하면 UTM 링크가 여기에 만들어져요.</span>';
        if (!out) return '<span style="color:var(--danger)">주소 형식을 확인해 주세요. 예: https://example.com/event</span>';
        return U.esc(out);
      }
      function renderUtm() {
        var u = state.utm;
        var presetChips = PRESETS.map(function (p, i) {
          return '<button type="button" class="chip chip-mini" data-act="utm-preset" data-i="' + i + '">' + p.label + '</button>';
        }).join('');
        var saved = state.saved.length ? state.saved.slice().reverse().map(function (s) {
          return '<div class="item"><div class="item-main"><div class="item-title">' + U.esc(s.campaign || '캠페인') + ' <span class="badge badge-neutral">' + U.esc(s.source || '-') + ' / ' + U.esc(s.medium || '-') + '</span></div><div class="item-sub break">' + U.esc(s.link) + '</div></div>' +
            '<div class="item-actions"><button type="button" class="icon-btn" data-act="utm-copy-saved" data-id="' + U.esc(s.id) + '" aria-label="복사">📋</button><button type="button" class="icon-btn danger" data-act="utm-del" data-id="' + U.esc(s.id) + '" aria-label="삭제">🗑</button></div></div>';
        }).join('') : '<div class="empty"><b>저장한 UTM 링크가 없어요</b>링크를 만들고 「링크 저장」을 누르면 여기에 모여요.</div>';
        body.innerHTML =
          '<section class="card tint">' +
            '<div class="card-h wrap"><h2 class="card-title"><span class="num">1</span>캠페인 UTM 링크 빌더</h2><span class="badge badge-accent">유입 분석</span></div>' +
            '<div class="form-grid cols-2">' +
              '<div class="field span-2"><label for="uUrl">기본 URL *</label><input class="input" id="uUrl" type="url" inputmode="url" data-u="url" value="' + U.esc(u.url) + '" placeholder="https://example.com/event"></div>' +
              '<div class="field span-2"><label>빠른 선택</label><div class="chips">' + presetChips + '</div></div>' +
              '<div class="field"><label for="uSource">utm_source * (어디서)</label><input class="input input-sm" id="uSource" type="text" data-u="source" value="' + U.esc(u.source) + '" placeholder="예: instagram"></div>' +
              '<div class="field"><label for="uMedium">utm_medium * (어떤 방식)</label><input class="input input-sm" id="uMedium" type="text" data-u="medium" value="' + U.esc(u.medium) + '" placeholder="예: social"></div>' +
              '<div class="field span-2"><label for="uCampaign">utm_campaign * (캠페인 이름)</label><input class="input input-sm" id="uCampaign" type="text" data-u="campaign" value="' + U.esc(u.campaign) + '" placeholder="예: 2026-12-year-end"></div>' +
              '<div class="field"><label for="uTerm">utm_term (선택 · 키워드)</label><input class="input input-sm" id="uTerm" type="text" data-u="term" value="' + U.esc(u.term) + '" placeholder="예: 연말정산"></div>' +
              '<div class="field"><label for="uContent">utm_content (선택 · 소재 구분)</label><input class="input input-sm" id="uContent" type="text" data-u="content" value="' + U.esc(u.content) + '" placeholder="예: banner-a"></div>' +
            '</div>' +
            '<div class="field-label mt-14 mb-10">완성된 UTM 링크</div>' +
            '<div class="pre break" id="utmOut" style="background:#fff;border:1px solid var(--line-2);border-radius:13px;padding:12px;font-size:13px;line-height:1.55;min-height:56px;color:var(--accent-deep);font-weight:600">' + utmOutHtml() + '</div>' +
            '<div class="btn-group mt-10">' +
              '<button type="button" class="btn btn-primary" data-act="utm-copy">📋 링크 복사</button>' +
              '<button type="button" class="btn btn-soft" data-act="utm-save">💾 링크 저장</button>' +
              '<button type="button" class="btn btn-ghost" data-act="utm-share">📤 공유</button>' +
            '</div>' +
            '<p class="help mt-10">규칙: 소문자·영문·하이픈(-)으로 통일하면 분석할 때 깔끔해요. 예) source=instagram, medium=social, campaign=2026-12-year-end</p>' +
          '</section>' +
          '<section class="card">' +
            '<div class="card-h"><h2 class="card-title"><span class="num">2</span>저장한 UTM 링크 <span class="muted small" style="font-weight:600">' + state.saved.length + '건</span></h2></div>' +
            '<div class="list">' + saved + '</div>' +
          '</section>';
      }

      /* ── 성과 계산기 ── */
      function perfHtml(p) {
        var m = perfMetrics(p);
        return '<div class="stat-grid">' +
            '<div class="stat accent"><div class="stat-label">CTR (클릭률)</div><div class="stat-value">' + fmtPct(m.ctr) + '</div><div class="stat-note">클릭 ' + U.fmtNum(m.clk) + ' / 노출 ' + U.fmtNum(m.imp) + '</div></div>' +
            '<div class="stat"><div class="stat-label">CVR (전환율)</div><div class="stat-value">' + fmtPct(m.cvr) + '</div><div class="stat-note">전환 ' + U.fmtNum(m.conv) + ' / 클릭 ' + U.fmtNum(m.clk) + '</div></div>' +
            '<div class="stat ' + (m.cpa !== null ? '' : '') + '"><div class="stat-label">CPA (전환당 비용)</div><div class="stat-value" style="font-size:16px">' + fmtMoneyOrDash(m.cpa) + '</div><div class="stat-note">광고비 ' + U.fmtWon(m.cost) + '</div></div>' +
          '</div>' +
          '<div class="stat-grid mt-10">' +
            '<div class="stat ' + (m.roas !== null ? (m.roas >= 100 ? 'good' : 'warn') : '') + '"><div class="stat-label">ROAS (광고 수익률)</div><div class="stat-value">' + fmtPct(m.roas) + '</div><div class="stat-note">매출 ' + U.fmtWon(m.rev) + ' / 비용 ' + U.fmtWon(m.cost) + '</div></div>' +
            '<div class="stat"><div class="stat-label">CPC (클릭당 비용)</div><div class="stat-value" style="font-size:16px">' + fmtMoneyOrDash(m.cpc) + '</div><div class="stat-note">광고비 / 클릭</div></div>' +
            '<div class="stat"><div class="stat-label">전환 1건당 매출</div><div class="stat-value" style="font-size:16px">' + fmtMoneyOrDash(m.aov) + '</div><div class="stat-note">매출 / 전환</div></div>' +
          '</div>';
      }
      function perfReport(p) {
        var m = perfMetrics(p);
        return ['📈 캠페인 성과 계산 결과',
          '• 노출 ' + U.fmtNum(m.imp) + ' · 클릭 ' + U.fmtNum(m.clk) + ' · 전환 ' + U.fmtNum(m.conv),
          '• 광고비 ' + U.fmtWon(m.cost) + ' · 매출 ' + U.fmtWon(m.rev),
          '• CTR ' + fmtPct(m.ctr) + ' · CVR ' + fmtPct(m.cvr),
          '• CPC ' + fmtMoneyOrDash(m.cpc) + ' · CPA ' + fmtMoneyOrDash(m.cpa) + ' · ROAS ' + fmtPct(m.roas),
          '— 오피스 툴킷 · 마케팅 성과 계산기'].join('\n');
      }
      function renderPerf() {
        var p = state.perf;
        body.innerHTML =
          '<section class="card tint">' +
            '<div class="card-h wrap"><h2 class="card-title"><span class="num">1</span>캠페인 성과 입력</h2><span class="badge badge-accent">실시간 계산</span></div>' +
            '<div class="form-grid cols-2">' +
              '<div class="field"><label for="pfImp">노출 수</label><input class="input mono" id="pfImp" type="number" inputmode="numeric" min="0" step="1" data-pf="impressions" value="' + (Number(p.impressions) || 0) + '"></div>' +
              '<div class="field"><label for="pfClk">클릭 수</label><input class="input mono" id="pfClk" type="number" inputmode="numeric" min="0" step="1" data-pf="clicks" value="' + (Number(p.clicks) || 0) + '"></div>' +
              '<div class="field"><label for="pfConv">전환 수 (구매·신청)</label><input class="input mono" id="pfConv" type="number" inputmode="numeric" min="0" step="1" data-pf="conversions" value="' + (Number(p.conversions) || 0) + '"></div>' +
              '<div class="field"><label for="pfCost">광고비 (원)</label><input class="input mono" id="pfCost" type="number" inputmode="numeric" min="0" step="1000" data-pf="cost" value="' + (Number(p.cost) || 0) + '"></div>' +
              '<div class="field span-2"><label for="pfRev">전환 매출 (원 · 선택)</label><input class="input mono" id="pfRev" type="number" inputmode="numeric" min="0" step="1000" data-pf="revenue" value="' + (Number(p.revenue) || 0) + '"></div>' +
            '</div>' +
            '<div class="field-label mt-14 mb-10">계산 결과</div>' +
            '<div id="perfOut">' + perfHtml(p) + '</div>' +
            '<div class="btn-group mt-14">' +
              '<button type="button" class="btn btn-primary" data-act="perf-copy">📋 결과 복사</button>' +
              '<button type="button" class="btn btn-ghost" data-act="perf-reset">초기화</button>' +
            '</div>' +
            '<p class="help mt-10">CTR = 클릭÷노출, CVR = 전환÷클릭, CPA = 광고비÷전환, ROAS = 매출÷광고비(100%면 본전)예요.</p>' +
          '</section>';
      }

      /* ── 이벤트 ── */
      seg.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('button[data-tab]') : null;
        if (!b) return;
        state.tab = b.getAttribute('data-tab'); render();
      });
      root.addEventListener('input', function (ev) {
        var t = ev.target;
        if (!t || !t.getAttribute) return;
        var uk = t.getAttribute('data-u');
        if (uk) {
          state.utm[uk] = t.value; saveDraft();
          var o = $('#utmOut'); if (o) o.innerHTML = utmOutHtml();
          return;
        }
        var pk = t.getAttribute('data-pf');
        if (pk) {
          state.perf[pk] = Math.max(0, Number(t.value) || 0); savePerf();
          var po = $('#perfOut'); if (po) po.innerHTML = perfHtml(state.perf);
        }
      });
      root.addEventListener('click', function (ev) {
        var btn = ev.target.closest ? ev.target.closest('[data-act]') : null;
        if (!btn || !root.contains(btn)) return;
        var act = btn.getAttribute('data-act');
        var id = btn.getAttribute('data-id');

        if (act === 'utm-preset') {
          var pr = PRESETS[Number(btn.getAttribute('data-i'))];
          if (!pr) return;
          state.utm.source = pr.source; state.utm.medium = pr.medium; saveDraft();
          var s = $('#uSource'), m = $('#uMedium');
          if (s) s.value = pr.source; if (m) m.value = pr.medium;
          var o = $('#utmOut'); if (o) o.innerHTML = utmOutHtml();
          return;
        }
        if (act === 'utm-copy') {
          var link = buildUtm(state.utm);
          if (!link) { ui.toast('기본 URL과 source·medium·campaign을 입력해 주세요'); return; }
          ui.copyText(link); return;
        }
        if (act === 'utm-share') {
          var link2 = buildUtm(state.utm);
          if (!link2) { ui.toast('먼저 UTM 링크를 만들어 주세요'); return; }
          ui.shareText({ title: 'UTM 캠페인 링크', text: link2 }); return;
        }
        if (act === 'utm-save') {
          var link3 = buildUtm(state.utm);
          if (!link3) { ui.toast('기본 URL과 campaign을 입력해 주세요'); return; }
          state.saved.push({ id: U.uid('utm'), link: link3, source: state.utm.source, medium: state.utm.medium, campaign: state.utm.campaign });
          OT.store.set(K_UTM + '.list', state.saved);
          renderUtm(); ui.toast('UTM 링크를 저장했어요 ✓'); return;
        }
        if (act === 'utm-copy-saved') {
          var sv = state.saved.filter(function (x) { return x.id === id; })[0];
          if (sv) ui.copyText(sv.link); return;
        }
        if (act === 'utm-del') {
          state.saved = state.saved.filter(function (x) { return x.id !== id; });
          OT.store.set(K_UTM + '.list', state.saved); renderUtm(); ui.toast('삭제했어요'); return;
        }
        if (act === 'perf-copy') { ui.copyText(perfReport(state.perf)); return; }
        if (act === 'perf-reset') {
          state.perf = { impressions: 0, clicks: 0, conversions: 0, cost: 0, revenue: 0 };
          OT.store.set(K_PERF, state.perf); renderPerf(); ui.toast('초기화했어요'); return;
        }
      });

      function quickCopyText() {
        if (state.tab === 'perf') return perfReport(state.perf);
        return buildUtm(state.utm) || 'UTM 링크 빌더 — 기본 URL과 캠페인 정보를 입력하면 UTM 링크를 만들어 드려요.';
      }
      render();
      return {
        destroy: function () {},
        quickCopy: function () { ui.copyText(quickCopyText()); },
        quickShare: function () { ui.shareText({ title: '마케팅 UTM·성과', text: quickCopyText() }); }
      };
    }
  });

  OT.marketingLib = { buildUtm: buildUtm, perfMetrics: perfMetrics };
})();
