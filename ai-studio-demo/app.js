/* ==========================================================================
   ATELIER — AI Visual Studio (B2B Showcase Demo)
   - Theme toggle (dark / light, localStorage)
   - Before / After comparison sliders (pointer drag + keyboard range + snap)
   - 25-second storyboard player
   - Share / copy link with toast
   - Sticky topbar state, bottom dock scroll-spy, scroll reveal
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var THEME_KEY = 'atelier-theme';
  var activeCaseId = '';

  /* ---------------- Toast ---------------- */
  var toastEl = document.getElementById('toast');
  var toastTimer = 0;
  function toast(msg, ms) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-show'); }, ms || 2600);
  }

  /* ---------------- Theme ---------------- */
  var themeBtn = document.getElementById('themeToggle');
  var themeMeta = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    var light = theme === 'light';
    root.setAttribute('data-theme', light ? 'light' : 'dark');
    if (themeMeta) themeMeta.setAttribute('content', light ? '#f3eee5' : '#0f0e0c');
    if (themeBtn) themeBtn.setAttribute('aria-pressed', light ? 'true' : 'false');
  }
  var savedTheme = null;
  try { savedTheme = localStorage.getItem(THEME_KEY); } catch (e) {}
  applyTheme(savedTheme === 'light' ? 'light' : 'dark');

  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    });
  }

  /* ---------------- Share / copy link ---------------- */
  function getShareUrl() {
    var base = location.href.split('#')[0];
    return activeCaseId ? base + '#' + activeCaseId : base;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.left = '0';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) {
      return false;
    }
  }

  function sharePage() {
    var url = getShareUrl();
    var data = {
      title: 'ATELIER — AI 비주얼 스튜디오 (B2B 쇼케이스 데모)',
      text: 'AI로 만든 상품사진·빈방 홈스테이징·25초 숏폼 광고 Before/After 데모를 비교해 보세요.',
      url: url
    };
    var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (navigator.share && coarse) {
      navigator.share(data).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        copyText(url).then(function (ok) {
          toast(ok ? '링크를 복사했어요!' : '주소창의 링크를 복사해 주세요.');
        });
      });
      return;
    }
    copyText(url).then(function (ok) {
      if (ok) {
        toast('링크를 복사했어요! 붙여넣기로 바로 공유하세요.');
      } else {
        toast('주소창의 링크를 복사해 주세요: ' + url, 5000);
      }
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-share]'), function (btn) {
    btn.addEventListener('click', sharePage);
  });

  /* ---------------- Before / After comparison sliders ---------------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-compare]'), function (el) {
    var wrap = el.closest('.compare-col') || el.parentNode;
    var stage = el.querySelector('.compare-stage');
    var range = wrap.querySelector('.range');
    var snaps = Array.prototype.slice.call(wrap.querySelectorAll('.snap-btn'));
    var pos = 50;
    var dragging = false;
    var activePointer = null;

    function paint() {
      el.style.setProperty('--pos', pos.toFixed(2) + '%');
      el.classList.toggle('at-start', pos <= 1);
      el.classList.toggle('at-end', pos >= 99);
      if (range) {
        if (Math.abs(parseFloat(range.value) - pos) > 0.01) range.value = String(pos);
        range.setAttribute('aria-valuetext', 'Before ' + Math.round(pos) + '%, After ' + Math.round(100 - pos) + '%');
      }
      snaps.forEach(function (b) {
        var target = Number(b.getAttribute('data-snap'));
        b.classList.toggle('is-active', target === 0 ? pos <= 1 : pos >= 99);
      });
    }

    function setPos(p) {
      pos = Math.max(0, Math.min(100, p));
      paint();
    }

    function posFromEvent(e) {
      var r = stage.getBoundingClientRect();
      if (!r.width) return pos;
      return ((e.clientX - r.left) / r.width) * 100;
    }

    if (range) {
      range.addEventListener('input', function () {
        pos = Math.max(0, Math.min(100, parseFloat(range.value) || 0));
        paint();
      });
    }

    snaps.forEach(function (b) {
      b.addEventListener('click', function () {
        setPos(Number(b.getAttribute('data-snap')));
      });
    });

    stage.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true;
      activePointer = e.pointerId;
      el.classList.add('is-dragging');
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
      setPos(posFromEvent(e));
      e.preventDefault();
    });

    stage.addEventListener('pointermove', function (e) {
      if (!dragging || e.pointerId !== activePointer) return;
      setPos(posFromEvent(e));
    });

    function endDrag(e) {
      if (!dragging) return;
      if (e && e.pointerId !== undefined && e.pointerId !== activePointer) return;
      dragging = false;
      el.classList.remove('is-dragging');
      try { stage.releasePointerCapture(activePointer); } catch (err) {}
      activePointer = null;
    }
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    stage.addEventListener('lostpointercapture', function () {
      dragging = false;
      el.classList.remove('is-dragging');
    });
    stage.addEventListener('dragstart', function (e) { e.preventDefault(); });

    paint();
  });

  /* ---------------- 25-second storyboard player ---------------- */
  (function initStoryboard() {
    var stage = document.getElementById('sbStage');
    if (!stage) return;

    var frames = Array.prototype.slice.call(stage.querySelectorAll('.sb-frame'));
    var clips = Array.prototype.slice.call(document.querySelectorAll('.sb-clip'));
    var playBtn = document.getElementById('sbPlay');
    var bigPlay = document.getElementById('sbBigPlay');
    var playLabel = document.getElementById('sbPlayLabel');
    var playIco = playBtn ? playBtn.querySelector('.sb-play-ico') : null;
    var bar = document.getElementById('sbBar');
    var curEl = document.getElementById('sbCur');
    var shotEl = document.getElementById('sbShot');
    var nameEl = document.getElementById('sbName');
    var lineEl = document.getElementById('sbLine');
    var descEl = document.getElementById('sbDesc');
    var camEl = document.getElementById('sbCam');
    var sfxEl = document.getElementById('sbSfx');

    var DURATION = 25;
    var scenes = [
      {
        start: 0, end: 5, name: 'HOOK', title: '빗길 스플래시',
        line: '아침 6시, 도시는 아직 잠들어 있었다.',
        desc: '젖은 아스팔트에 닿는 순간을 초슬로모션으로 포착. 첫 1초 안에 시선을 붙잡는 훅.',
        cam: '로우 앵글 · 120fps 슬로모션 · 발끝 클로즈업',
        sfx: '빗소리 → 베이스 드롭'
      },
      {
        start: 5, end: 10, name: 'TEXTURE', title: '니트 디테일',
        line: '가벼움은, 디테일에서 시작된다.',
        desc: '니트 조직과 레이스의 질감을 골든 아워 조명으로 강조. 재질감을 전달하는 구간.',
        cam: '매크로 팬 · 골든 림라이트 · 얕은 심도',
        sfx: '앰비언트 패드 · 천 스치는 소리'
      },
      {
        start: 10, end: 18, name: 'MOTION', title: '새벽의 질주',
        line: '도시를 가로지르는 25초의 속도.',
        desc: '새벽 도시를 달리는 발걸음. 속도감과 에너지를 최고조로 끌어올리는 구간.',
        cam: '로우 트래킹 · 속도 램프 · 모션 블러',
        sfx: '비트 드롭 · 발걸음 리듬'
      },
      {
        start: 18, end: 25, name: 'OUTRO', title: '히어로 엔드컷',
        line: '당신의 하루를 바꾸는 한 걸음.',
        desc: '여백을 남긴 제품 히어로 컷. 태그라인과 로고를 얹을 수 있는 엔드 프레임.',
        cam: '제품 히어로 컷 · 스포트라이트 · 여백 확보',
        sfx: '리버브 테일 · 브랜드 사운드'
      }
    ];

    var current = -1;
    var t = 0;
    var playing = false;
    var rafId = 0;
    var lastTs = 0;

    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function fmt(s) {
      s = Math.max(0, Math.min(DURATION, s));
      return '00:' + pad(Math.min(59, Math.floor(s)));
    }
    function sceneAt(time) {
      for (var i = 0; i < scenes.length; i++) {
        if (time >= scenes[i].start && time < scenes[i].end) return i;
      }
      return scenes.length - 1;
    }

    function renderScene(i) {
      if (i === current) return;
      current = i;
      var s = scenes[i];
      frames.forEach(function (f, k) { f.classList.toggle('is-active', k === i); });
      clips.forEach(function (c, k) {
        var on = k === i;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-selected', on ? 'true' : 'false');
        c.tabIndex = on ? 0 : -1;
      });
      shotEl.textContent = 'SCENE ' + pad(i + 1) + ' · ' + s.name;
      nameEl.textContent = 'SCENE ' + pad(i + 1) + ' — ' + s.name + ' · ' + s.title;
      lineEl.textContent = s.line;
      descEl.textContent = s.desc;
      camEl.textContent = s.cam;
      sfxEl.textContent = s.sfx;
    }

    function renderTime() {
      curEl.textContent = fmt(t);
      bar.style.width = (Math.max(0, Math.min(1, t / DURATION)) * 100) + '%';
      renderScene(sceneAt(t >= DURATION ? DURATION - 0.001 : t));
    }

    function setPlayingUI() {
      stage.classList.toggle('is-playing', playing);
      var label, ariaLabel;
      if (playing) { label = '일시정지'; ariaLabel = '스토리보드 일시정지'; playIco.textContent = '❚❚'; }
      else if (t >= DURATION) { label = '다시 재생'; ariaLabel = '스토리보드 다시 재생'; playIco.textContent = '↻'; }
      else if (t > 0) { label = '계속 재생'; ariaLabel = '스토리보드 계속 재생'; playIco.textContent = '▶'; }
      else { label = '25초 미리보기 재생'; ariaLabel = '25초 스토리보드 재생'; playIco.textContent = '▶'; }
      if (playLabel) playLabel.textContent = label;
      if (playBtn) playBtn.setAttribute('aria-label', ariaLabel);
      if (bigPlay) {
        bigPlay.setAttribute('aria-label', playing ? '스토리보드 일시정지' : '스토리보드 재생');
        bigPlay.tabIndex = playing ? -1 : 0;
      }
    }

    function tick(ts) {
      if (!playing) return;
      if (!lastTs) lastTs = ts;
      var dt = (ts - lastTs) / 1000;
      lastTs = ts;
      t = Math.min(DURATION, t + dt);
      if (t >= DURATION) {
        playing = false;
        renderTime();
        setPlayingUI();
        return;
      }
      renderTime();
      rafId = requestAnimationFrame(tick);
    }

    function play() {
      if (t >= DURATION) { t = 0; current = -1; }
      playing = true;
      lastTs = 0;
      renderTime();
      setPlayingUI();
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(tick);
    }

    function pause() {
      playing = false;
      cancelAnimationFrame(rafId);
      setPlayingUI();
    }

    function toggle() {
      if (playing) pause(); else play();
    }

    if (playBtn) playBtn.addEventListener('click', toggle);
    if (bigPlay) bigPlay.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
    stage.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('button')) return;
      toggle();
    });

    clips.forEach(function (c, idx) {
      c.addEventListener('click', function () {
        pause();
        var i = Number(c.getAttribute('data-scene'));
        t = scenes[i].start;
        current = -1;
        renderTime();
        setPlayingUI();
      });
      c.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        var n = (idx + (e.key === 'ArrowRight' ? 1 : -1) + clips.length) % clips.length;
        clips[n].focus();
        clips[n].click();
      });
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden && playing) pause();
    });

    renderScene(0);
    renderTime();
    setPlayingUI();
  })();

  /* ---------------- Topbar state + dock scroll spy ---------------- */
  var topbar = document.getElementById('topbar');
  var dockLinks = Array.prototype.slice.call(document.querySelectorAll('.dock a[data-dock]'));
  var caseEls = Array.prototype.slice.call(document.querySelectorAll('[data-case]'));
  var ticking = false;

  function updateOnScroll() {
    ticking = false;
    if (topbar) topbar.classList.toggle('is-scrolled', (window.scrollY || window.pageYOffset || 0) > 8);
    var probe = window.innerHeight * 0.45;
    var found = null;
    for (var i = 0; i < caseEls.length; i++) {
      var r = caseEls[i].getBoundingClientRect();
      if (r.top <= probe && r.bottom >= probe) { found = caseEls[i]; break; }
    }
    if (found) {
      activeCaseId = found.id;
      dockLinks.forEach(function (a) {
        a.classList.toggle('is-active', a.getAttribute('data-dock') === found.id);
      });
    } else {
      dockLinks.forEach(function (a) { a.classList.remove('is-active'); });
    }
  }
  function requestScrollUpdate() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(updateOnScroll);
  }
  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate);
  updateOnScroll();

  /* ---------------- Scroll reveal ---------------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }
})();
