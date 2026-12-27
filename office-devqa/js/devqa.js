/* 🛠️ 개발·QA — 배포 전 12항목 체크, API/에러 코드 사전, JSON·타임스탬프·Base64 변환, 장애 포스트모템 */
(function () {
  'use strict';
  var U = OT.util, ui = OT.ui;
  var K_CHK = 'devqa.checks', K_PM = 'devqa.postmortem';

  var DEPLOY_ITEMS = [
    { id: 'build', text: '빌드·컴파일 오류 없이 통과했는가', sub: '로컬 빌드 로그 확인' },
    { id: 'env', text: '환경변수·API 키가 코드에 하드코딩되지 않았는가', sub: '저장소 검색으로 시크릿 노출 점검' },
    { id: 'http', text: '주요 페이지가 HTTP 200으로 열리는가', sub: '홈·로그인·결제 등 핵심 경로' },
    { id: 'console', text: '브라우저 콘솔 에러가 0인가', sub: '개발자 도구 Console 확인' },
    { id: 'mobile', text: '모바일 390px에서 가로 넘침·깨짐이 없는가', sub: '실기기 또는 반응형 모드' },
    { id: 'viewport', text: '모바일 뷰포트 메타 태그가 들어 있는가', sub: 'width=device-width, initial-scale=1' },
    { id: 'og', text: '제목·설명·OG 이미지 태그가 맞는가', sub: '카톡·SNS 링크 미리보기 확인' },
    { id: 'empty', text: '404·에러·빈 화면 처리가 되어 있는가', sub: '빈 목록·실패 상태 UI' },
    { id: 'perf', text: '이미지·폰트 용량이 과하지 않은가', sub: '1MB 이상 이미지는 압축' },
    { id: 'cache', text: '캐시·서비스워커 버전을 올렸는가', sub: '정적 파일 변경 시 캐시 무효화' },
    { id: 'log', text: '에러 로깅·모니터링이 연결되어 있는가', sub: '장애 시 원인 추적 가능' },
    { id: 'rollback', text: '되돌리기(롤백) 방법을 알고 있는가', sub: '이전 커밋·버전 태그 확인' }
  ];

  var CODES = [
    { code: '200', name: 'OK', meaning: '요청 성공', cause: '정상 처리', action: '응답 본문·캐시 헤더 확인' },
    { code: '201', name: 'Created', meaning: '새 리소스 생성됨', cause: 'POST 등록 성공', action: 'Location 헤더·생성 ID 확인' },
    { code: '204', name: 'No Content', meaning: '성공했고 본문 없음', cause: '삭제·수정 성공', action: '클라이언트가 빈 본문을 처리하는지 확인' },
    { code: '301', name: 'Moved Permanently', meaning: '주소가 영구 이동', cause: 'http→https, 도메인 변경', action: '새 주소로 리디렉트·링크 갱신' },
    { code: '302', name: 'Found', meaning: '임시 이동', cause: '로그인 후 원래 페이지로 이동', action: '리디렉트 URL 확인' },
    { code: '304', name: 'Not Modified', meaning: '수정 없음(캐시 사용)', cause: 'If-Modified-Since 조건 충족', action: '캐시 버전·ETag 확인' },
    { code: '400', name: 'Bad Request', meaning: '요청 형식이 잘못됨', cause: 'JSON 형식 오류·필수값 누락', action: '요청 본문·파라미터 검증 메시지 확인' },
    { code: '401', name: 'Unauthorized', meaning: '인증 필요', cause: '토큰 없음·만료', action: '로그인·토큰 갱신 후 재시도' },
    { code: '403', name: 'Forbidden', meaning: '권한 없음', cause: '로그인은 됐지만 접근 권한 부족', action: '권한·역할·IP 허용 목록 확인' },
    { code: '404', name: 'Not Found', meaning: '리소스 없음', cause: '주소 오타·삭제된 데이터', action: '경로·ID·배포 버전 확인' },
    { code: '405', name: 'Method Not Allowed', meaning: '허용되지 않은 메서드', cause: 'GET/POST 혼용', action: 'API 메서드·라우팅 확인' },
    { code: '408', name: 'Request Timeout', meaning: '요청 시간 초과', cause: '네트워크 지연·서버 대기', action: '재시도·타임아웃 값 조정' },
    { code: '409', name: 'Conflict', meaning: '충돌', cause: '중복 등록·동시 수정', action: '중복 여부·최신 데이터 재조회' },
    { code: '413', name: 'Payload Too Large', meaning: '요청 본문이 너무 큼', cause: '파일·이미지 업로드 용량 초과', action: '압축·분할 업로드·제한 확인' },
    { code: '422', name: 'Unprocessable Entity', meaning: '형식은 맞지만 처리 불가', cause: '유효성 검증 실패', action: '필드별 오류 메시지 확인' },
    { code: '429', name: 'Too Many Requests', meaning: '요청이 너무 많음', cause: '호출 제한(레이트 리밋)', action: '잠시 후 재시도·캐시·백오프 적용' },
    { code: '500', name: 'Internal Server Error', meaning: '서버 내부 오류', cause: '처리 중 예외·버그', action: '서버 로그·스택 추적 확인' },
    { code: '502', name: 'Bad Gateway', meaning: '게이트웨이 오류', cause: '서버가 상위 서버에서 잘못된 응답', action: '서버 상태·업스트림 확인' },
    { code: '503', name: 'Service Unavailable', meaning: '서비스 일시 중단', cause: '점검·과부하·배포 중', action: '상태 페이지·잠시 후 재시도' },
    { code: '504', name: 'Gateway Timeout', meaning: '게이트웨이 시간 초과', cause: '업스트림 응답 지연', action: '느린 쿼리·외부 API 타임아웃 확인' }
  ];

  function fmtKst(ms) {
    var d = new Date(ms);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + U.pad2(d.getMonth() + 1) + '-' + U.pad2(d.getDate()) + ' ' + U.pad2(d.getHours()) + ':' + U.pad2(d.getMinutes()) + ':' + U.pad2(d.getSeconds());
  }
  function b64Encode(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function b64Decode(str) {
    var bin = atob(String(str).replace(/\s+/g, ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function defaultPm() {
    var now = new Date();
    return { time: now.getFullYear() + '-' + U.pad2(now.getMonth() + 1) + '-' + U.pad2(now.getDate()) + 'T' + U.pad2(now.getHours()) + ':' + U.pad2(now.getMinutes()), found: '', impact: '', cause: '', action: '', prevent: '', owner: '' };
  }
  function pmMarkdown(p) {
    var t = p.time ? p.time.replace('T', ' ') : '-';
    return ['# 장애 포스트모템', '',
      '- 발생 시각: ' + t,
      '- 발견 경로: ' + (p.found || '-'),
      '- 영향 범위: ' + (p.impact || '-'),
      '- 담당·작성: ' + (p.owner || '-'), '',
      '## 원인', p.cause || '-', '',
      '## 조치 내용', p.action || '-', '',
      '## 재발 방지', p.prevent || '-', '',
      '— 오피스 툴킷 · 장애 대응 노트'].join('\n');
  }
  function pmSlack(p) {
    var t = p.time ? p.time.replace('T', ' ') : '-';
    return ['🚨 장애 포스트모템 (' + t + ')',
      '• 발견: ' + (p.found || '-'),
      '• 영향: ' + (p.impact || '-'),
      '• 원인: ' + (p.cause || '-'),
      '• 조치: ' + (p.action || '-'),
      '• 재발 방지: ' + (p.prevent || '-'),
      '• 담당: ' + (p.owner || '-')].join('\n');
  }

  OT.register('devqa', {
    tab: '개발·QA', name: '배포 전 10초 체크 & 장애 대응 노트', icon: '🛠️',
    title: '🛠️ 배포 전 10초 체크 & 장애 대응 노트',
    kicker: '개발 · QA 파트',
    subtitle: '배포 전 필수 12항목을 10초에 점검하고, 에러 코드 사전·JSON/타임스탬프/Base64 변환기·장애 포스트모템 초안까지 한곳에서 처리하세요.',
    chips: ['배포 전 12항목 체크', '에러 코드 빠른 사전', 'JSON·시간·Base64 변환', '장애 포스트모템 초안'],
    accent: { main: '#0E6E6E', soft: '#E2F2F2', deep: '#0A5252', ring: '#BFE0E0' },

    mount: function (root) {
      var chk = OT.store.get(K_CHK, null);
      if (!chk || typeof chk !== 'object') chk = {};
      var state = {
        tab: 'deploy',
        checks: chk,
        codeQ: '',
        pm: OT.store.get(K_PM, null) || defaultPm(),
        jsonOut: '',
        jsonStatus: '',
        tsMs: Date.now(),
        tsDate: U.todayISO(),
        b64Out: '',
        b64Status: ''
      };
      if (!state.pm.time) state.pm = defaultPm();
      function saveChecks() { OT.store.set(K_CHK, state.checks); }
      function savePm() { OT.store.set(K_PM, state.pm); }

      root.innerHTML =
        '<div class="mod-head">' +
          '<div class="mod-ico">🛠️</div>' +
          '<div><div class="mod-name">배포 전 10초 체크 & 장애 대응 노트</div><div class="mod-desc">빼먹기 쉬운 배포 점검과 장애 정리를 10초 안에.</div></div>' +
        '</div>' +
        '<div class="seg mb-14" id="devSeg" role="tablist" aria-label="개발 도구 선택">' +
          '<button type="button" data-tab="deploy">배포 체크</button>' +
          '<button type="button" data-tab="codes">에러 코드</button>' +
          '<button type="button" data-tab="conv">변환기</button>' +
          '<button type="button" data-tab="pm">장애 노트</button>' +
        '</div>' +
        '<div id="devBody"></div>';

      var body = root.querySelector('#devBody');
      var seg = root.querySelector('#devSeg');
      var $ = function (sel) { return root.querySelector(sel); };

      function renderSeg() {
        Array.prototype.forEach.call(seg.querySelectorAll('button'), function (b) {
          var on = b.getAttribute('data-tab') === state.tab;
          b.classList.toggle('active', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
      }
      function render() {
        renderSeg();
        if (state.tab === 'deploy') renderDeploy();
        else if (state.tab === 'codes') renderCodes();
        else if (state.tab === 'conv') renderConv();
        else renderPm();
      }
      function deployReport() {
        var done = 0;
        var lines = ['🛠️ 배포 전 체크리스트'];
        DEPLOY_ITEMS.forEach(function (it) { var on = !!state.checks[it.id]; if (on) done++; lines.push((on ? '✅ ' : '⬜ ') + it.text); });
        lines.push('', '진행률: ' + done + ' / ' + DEPLOY_ITEMS.length + ' (' + Math.round(done / DEPLOY_ITEMS.length * 100) + '%)', '— 오피스 툴킷 · 배포 전 체크');
        return { text: lines.join('\n'), done: done };
      }
      function renderDeploy() {
        var done = DEPLOY_ITEMS.filter(function (it) { return state.checks[it.id]; }).length;
        var pct = Math.round(done / DEPLOY_ITEMS.length * 100);
        body.innerHTML =
          '<section class="card tint">' +
            '<div class="card-h wrap"><h2 class="card-title"><span class="num">1</span>배포 전 필수 12항목</h2><span class="badge badge-' + (pct === 100 ? 'good' : 'accent') + '">' + done + ' / ' + DEPLOY_ITEMS.length + ' · ' + pct + '%</span></div>' +
            '<div class="bar-track mb-14"><div class="bar-fill" style="width:' + pct + '%"></div></div>' +
            '<div class="check-list">' + DEPLOY_ITEMS.map(function (it) {
              var on = !!state.checks[it.id];
              return '<label class="check-item' + (on ? ' done' : '') + '"><input type="checkbox" data-dchk="' + it.id + '"' + (on ? ' checked' : '') + '><span class="ci-text">' + U.esc(it.text) + '<span class="ci-sub">' + U.esc(it.sub) + '</span></span></label>';
            }).join('') + '</div>' +
            '<div class="btn-group mt-14">' +
              '<button type="button" class="btn btn-primary" data-act="deploy-copy">📋 체크 결과 복사</button>' +
              '<button type="button" class="btn btn-ghost" data-act="deploy-reset">초기화</button>' +
            '</div>' +
            (pct === 100 ? '<p class="help mt-10">🎉 12항목 모두 확인했어요. 배포 전 마지막으로 롤백 방법만 한 번 더 확인하세요.</p>' : '') +
          '</section>';
      }
      function codesHtml(q) {
        var f = CODES.filter(function (c) {
          if (!q) return true;
          var s = (c.code + ' ' + c.name + ' ' + c.meaning + ' ' + c.cause + ' ' + c.action).toLowerCase();
          return s.indexOf(q.toLowerCase()) >= 0;
        });
        if (!f.length) return '<div class="empty"><b>검색 결과가 없어요</b>다른 코드나 단어로 찾아보세요.</div>';
        return f.map(function (c) {
          return '<div class="item"><div class="item-main"><div class="item-title"><span class="badge ' + (Number(c.code) >= 500 ? 'badge-danger' : Number(c.code) >= 400 ? 'badge-warn' : 'badge-good') + '">' + c.code + '</span> ' + U.esc(c.name) + ' <span class="muted small" style="font-weight:600">' + U.esc(c.meaning) + '</span></div>' +
            '<div class="item-sub">원인: ' + U.esc(c.cause) + '</div><div class="item-sub">대응: ' + U.esc(c.action) + '</div></div>' +
            '<div class="item-side"><button type="button" class="icon-btn" data-act="code-copy" data-code="' + c.code + '" aria-label="' + c.code + ' 복사">📋</button></div></div>';
        }).join('');
      }
      function renderCodes() {
        body.innerHTML =
          '<section class="card">' +
            '<div class="card-h wrap"><h2 class="card-title"><span class="num">1</span>API · 에러 코드 빠른 사전</h2><span class="pill-note">' + CODES.length + '개 코드</span></div>' +
            '<input class="input input-sm mb-10" id="codeSearch" type="search" placeholder="코드·영문·상황 검색 (예: 429, timeout, 권한)" value="' + U.esc(state.codeQ) + '" aria-label="에러 코드 검색">' +
            '<div class="list" id="codeList">' + codesHtml(state.codeQ) + '</div>' +
          '</section>';
        var inp = $('#codeSearch');
        inp.addEventListener('input', U.debounce(function () { state.codeQ = (inp.value || '').trim(); var l = $('#codeList'); if (l) l.innerHTML = codesHtml(state.codeQ); }, 150));
      }
      function renderConv() {
        body.innerHTML =
          '<section class="card tint">' +
            '<div class="card-h"><h2 class="card-title"><span class="num">1</span>JSON 정리 · 압축</h2></div>' +
            '<textarea class="textarea" id="jsonIn" rows="5" placeholder=\'{"name":"오피스","items":[1,2,3]}\' aria-label="JSON 입력" style="font-family:ui-monospace,Menlo,monospace;font-size:13px"></textarea>' +
            '<div class="btn-group mt-10">' +
              '<button type="button" class="btn btn-primary btn-sm" data-act="json-pretty">✨ 예쁘게 정리</button>' +
              '<button type="button" class="btn btn-soft btn-sm" data-act="json-min">🗜 한 줄로 압축</button>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-act="json-copy">📋 복사</button>' +
            '</div>' +
            '<div id="jsonStatus" class="help mt-10">' + (state.jsonStatus ? U.esc(state.jsonStatus) : '입력한 JSON을 정리하거나 압축해요. 오류가 있으면 위치를 알려드려요.') + '</div>' +
            '<pre class="md-box mt-10" id="jsonOut" style="margin:0;min-height:64px" aria-live="polite">' + U.esc(state.jsonOut || '결과가 여기에 표시돼요') + '</pre>' +
          '</section>' +
          '<section class="card">' +
            '<div class="card-h"><h2 class="card-title"><span class="num">2</span>타임스탬프 ↔ 날짜 (KST)</h2></div>' +
            '<div class="form-grid cols-2">' +
              '<div class="field"><label for="tsMs">유닉스 타임스탬프 (초 또는 밀리초)</label><input class="input input-sm mono" id="tsMs" type="text" inputmode="numeric" value="' + state.tsMs + '"></div>' +
              '<div class="field"><label for="tsDate">날짜·시간 (한국 시간)</label><input class="input input-sm" id="tsDate" type="datetime-local" value="' + U.esc(state.tsDate) + '"></div>' +
            '</div>' +
            '<div class="parse-preview" style="margin-top:12px">' +
              '<div class="parse-head"><strong>🕒 변환 결과</strong><button type="button" class="icon-btn plain" data-act="ts-copy" aria-label="변환 결과 복사">📋</button></div>' +
              '<div id="tsOut" class="pre" style="font-size:13.5px;font-weight:600"></div>' +
            '</div>' +
          '</section>' +
          '<section class="card">' +
            '<div class="card-h"><h2 class="card-title"><span class="num">3</span>Base64 인코딩 · 디코딩 (한글 지원)</h2></div>' +
            '<textarea class="textarea" id="b64In" rows="3" placeholder="텍스트를 입력하면 Base64로, Base64를 넣으면 텍스트로 바꿔요" aria-label="Base64 입력" style="font-family:ui-monospace,Menlo,monospace;font-size:13px"></textarea>' +
            '<div class="btn-group mt-10">' +
              '<button type="button" class="btn btn-primary btn-sm" data-act="b64-enc">→ Base64 인코딩</button>' +
              '<button type="button" class="btn btn-soft btn-sm" data-act="b64-dec">← 텍스트 디코딩</button>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-act="b64-copy">📋 복사</button>' +
            '</div>' +
            '<div id="b64Status" class="help mt-10">' + U.esc(state.b64Status || '한글·이모지도 깨지지 않게 UTF-8로 변환해요.') + '</div>' +
            '<pre class="md-box mt-10" id="b64Out" style="margin:0;min-height:52px;white-space:pre-wrap" aria-live="polite">' + U.esc(state.b64Out || '결과가 여기에 표시돼요') + '</pre>' +
          '</section>';
        updateTs();
        var tsMs = $('#tsMs'), tsDate = $('#tsDate');
        tsMs.addEventListener('input', function () {
          var raw = tsMs.value.trim();
          if (!/^\d+$/.test(raw)) { state.tsMs = ''; updateTs(); return; }
          var n = Number(raw);
          state.tsMs = n < 100000000000 ? n * 1000 : n;
          state.tsDate = toLocalInput(state.tsMs);
          tsDate.value = state.tsDate;
          updateTs();
        });
        tsDate.addEventListener('input', function () {
          if (!tsDate.value) return;
          var d = new Date(tsDate.value);
          if (isNaN(d.getTime())) return;
          state.tsDate = tsDate.value; state.tsMs = d.getTime();
          tsMs.value = state.tsMs;
          updateTs();
        });
      }
      function toLocalInput(ms) {
        var d = new Date(ms);
        return d.getFullYear() + '-' + U.pad2(d.getMonth() + 1) + '-' + U.pad2(d.getDate()) + 'T' + U.pad2(d.getHours()) + ':' + U.pad2(d.getMinutes());
      }
      function updateTs() {
        var el = $('#tsOut'); if (!el) return;
        var ms = Number(state.tsMs) || 0;
        var d = new Date(ms);
        var lines = [];
        lines.push('KST: ' + fmtKst(ms) + (isNaN(d.getTime()) ? '' : ' (' + U.WEEKDAYS[d.getDay()] + '요일)'));
        lines.push('초(sec): ' + Math.floor(ms / 1000) + '  ·  밀리초(ms): ' + ms);
        lines.push('ISO 8601: ' + (isNaN(d.getTime()) ? '-' : d.toISOString()));
        el.textContent = lines.join('\n');
      }
      function renderPm() {
        var p = state.pm;
        body.innerHTML =
          '<section class="card tint">' +
            '<div class="card-h wrap"><h2 class="card-title"><span class="num">1</span>장애 포스트모템 초안</h2><span class="badge badge-accent">1분 작성</span></div>' +
            '<div class="form-grid cols-2">' +
              '<div class="field"><label for="pmTime">발생 시각</label><input class="input input-sm" id="pmTime" type="datetime-local" data-pm="time" value="' + U.esc(p.time) + '"></div>' +
              '<div class="field"><label for="pmFound">발견 경로</label><input class="input input-sm" id="pmFound" type="text" data-pm="found" value="' + U.esc(p.found) + '" placeholder="예: 고객 문의·모니터링 알림"></div>' +
              '<div class="field span-2"><label for="pmImpact">영향 범위</label><input class="input input-sm" id="pmImpact" type="text" data-pm="impact" value="' + U.esc(p.impact) + '" placeholder="예: 결제 페이지 3분간 500 오류, 약 40건 실패"></div>' +
              '<div class="field span-2"><label for="pmCause">원인</label><textarea class="textarea" id="pmCause" data-pm="cause" rows="2" placeholder="예: 배포 시 환경변수 누락">' + U.esc(p.cause) + '</textarea></div>' +
              '<div class="field span-2"><label for="pmAction">조치 내용</label><textarea class="textarea" id="pmAction" data-pm="action" rows="2" placeholder="예: 이전 버전으로 롤백 후 환경변수 재설정, 14:32 정상화">' + U.esc(p.action) + '</textarea></div>' +
              '<div class="field span-2"><label for="pmPrevent">재발 방지</label><textarea class="textarea" id="pmPrevent" data-pm="prevent" rows="2" placeholder="예: 배포 전 체크리스트에 환경변수 확인 항목 추가">' + U.esc(p.prevent) + '</textarea></div>' +
              '<div class="field span-2"><label for="pmOwner">담당·작성자</label><input class="input input-sm" id="pmOwner" type="text" data-pm="owner" value="' + U.esc(p.owner) + '" placeholder="예: 개발 이현석"></div>' +
            '</div>' +
            '<div class="btn-group mt-14">' +
              '<button type="button" class="btn btn-primary" data-act="pm-md">📋 마크다운 복사</button>' +
              '<button type="button" class="btn btn-soft" data-act="pm-slack">💬 슬랙용 복사</button>' +
            '</div>' +
            '<div class="btn-group mt-6">' +
              '<button type="button" class="btn btn-ghost btn-sm" data-act="pm-share">📤 공유</button>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-act="pm-reset">초기화</button>' +
            '</div>' +
            '<p class="help mt-10">입력 내용은 이 기기에 자동 저장돼요. 사내 공유 전 고객 개인정보는 빼고 적어 주세요.</p>' +
          '</section>';
      }

      /* ── 이벤트 ── */
      seg.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('button[data-tab]') : null;
        if (!b) return;
        state.tab = b.getAttribute('data-tab');
        render();
      });
      root.addEventListener('change', function (ev) {
        var t = ev.target;
        if (!t || !t.getAttribute) return;
        var dk = t.getAttribute('data-dchk');
        if (dk) { if (t.checked) state.checks[dk] = true; else delete state.checks[dk]; saveChecks(); renderDeploy(); return; }
      });
      root.addEventListener('input', function (ev) {
        var t = ev.target;
        if (!t || !t.getAttribute) return;
        var pk = t.getAttribute('data-pm');
        if (pk) { state.pm[pk] = t.value; savePm(); }
      });
      root.addEventListener('click', function (ev) {
        var btn = ev.target.closest ? ev.target.closest('[data-act]') : null;
        if (!btn || !root.contains(btn)) return;
        var act = btn.getAttribute('data-act');

        if (act === 'deploy-copy') { ui.copyText(deployReport().text); return; }
        if (act === 'deploy-reset') {
          ui.confirmSheet('체크리스트 초기화', '체크한 항목을 모두 해제할까요?', '초기화', function () {
            state.checks = {}; saveChecks(); renderDeploy(); ui.toast('초기화했어요');
          });
          return;
        }
        if (act === 'code-copy') {
          var c = CODES.filter(function (x) { return x.code === btn.getAttribute('data-code'); })[0];
          if (c) ui.copyText(c.code + ' ' + c.name + ' — ' + c.meaning + ' / 원인: ' + c.cause + ' / 대응: ' + c.action);
          return;
        }
        if (act === 'json-pretty' || act === 'json-min') {
          var inp = $('#jsonIn'); if (!inp) return;
          var raw = inp.value.trim();
          var outEl = $('#jsonOut'), stEl = $('#jsonStatus');
          if (!raw) { if (stEl) stEl.textContent = 'JSON을 입력해 주세요.'; return; }
          try {
            var obj = JSON.parse(raw);
            var res = act === 'json-pretty' ? JSON.stringify(obj, null, 2) : JSON.stringify(obj);
            state.jsonOut = res; state.jsonStatus = act === 'json-pretty' ? '✅ 정리 완료 · ' + res.split('\n').length + '줄' : '✅ 압축 완료 · ' + res.length + '자';
            if (outEl) outEl.textContent = res;
            if (stEl) stEl.textContent = state.jsonStatus;
          } catch (err) {
            state.jsonStatus = '⚠️ JSON 오류: ' + (err && err.message ? err.message : '형식이 올바르지 않아요');
            if (stEl) stEl.textContent = state.jsonStatus;
          }
          return;
        }
        if (act === 'json-copy') { ui.copyText(state.jsonOut || ''); return; }
        if (act === 'ts-copy') { ui.copyText(($('#tsOut') || {}).textContent || ''); return; }
        if (act === 'b64-enc' || act === 'b64-dec') {
          var bi = $('#b64In'); if (!bi) return;
          var v = bi.value;
          var bo = $('#b64Out'), bs = $('#b64Status');
          if (!v.trim()) { if (bs) bs.textContent = '내용을 입력해 주세요.'; return; }
          try {
            if (act === 'b64-enc') { state.b64Out = b64Encode(v); state.b64Status = '✅ Base64로 인코딩했어요 (' + state.b64Out.length + '자)'; }
            else { state.b64Out = b64Decode(v); state.b64Status = '✅ 텍스트로 디코딩했어요 (' + Array.from(state.b64Out).length + '자)'; }
            if (bo) bo.textContent = state.b64Out;
            if (bs) bs.textContent = state.b64Status;
          } catch (err) {
            state.b64Status = '⚠️ Base64 형식이 올바르지 않아요.';
            if (bs) bs.textContent = state.b64Status;
          }
          return;
        }
        if (act === 'b64-copy') { ui.copyText(state.b64Out || ''); return; }
        if (act === 'pm-md') { ui.copyText(pmMarkdown(state.pm)); return; }
        if (act === 'pm-slack') { ui.copyText(pmSlack(state.pm)); return; }
        if (act === 'pm-share') { ui.shareText({ title: '장애 포스트모템', text: pmMarkdown(state.pm) }); return; }
        if (act === 'pm-reset') {
          ui.confirmSheet('장애 노트 초기화', '입력한 내용을 비울까요?', '초기화', function () {
            state.pm = defaultPm(); savePm(); renderPm(); ui.toast('초기화했어요');
          });
          return;
        }
      });

      function quickCopyText() {
        if (state.tab === 'codes') return CODES.slice(0, 8).map(function (c) { return c.code + ' ' + c.name + ' — ' + c.meaning; }).join('\n');
        if (state.tab === 'pm') return pmSlack(state.pm);
        if (state.tab === 'conv') { var o = $('#tsOut'); return o ? o.textContent : ''; }
        return deployReport().text;
      }
      render();
      return {
        destroy: function () {},
        quickCopy: function () { ui.copyText(quickCopyText()); },
        quickShare: function () {
          ui.shareText({ title: '배포 전 체크 · 장애 노트', text: state.tab === 'pm' ? pmMarkdown(state.pm) : quickCopyText() });
        }
      };
    }
  });

  OT.devqaLib = { CODES: CODES, DEPLOY_ITEMS: DEPLOY_ITEMS, b64Encode: b64Encode, b64Decode: b64Decode };
})();
