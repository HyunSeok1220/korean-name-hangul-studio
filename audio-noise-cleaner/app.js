/*!
 * app.js — 말소리 클리너 화면 동작
 * 파일 선택·샘플 체험 → 프리셋/강도 → 잡음 제거 → 파형 비교·A/B 재생 → WAV 저장
 * 모든 처리는 이 기기 안에서만 (네트워크 요청 0)
 */
(function () {
  'use strict';

  var DSP = window.NoiseDSP;

  function $(id) { return document.getElementById(id); }

  var el = {
    fileInput: $('fileInput'), dropzone: $('dropzone'), btnSample: $('btnSample'),
    noAudioNote: $('noAudioNote'), fileInfo: $('fileInfo'), previewCanvas: $('previewCanvas'),
    fileInfoName: $('fileInfoName'), fileInfoMeta: $('fileInfoMeta'), btnClear: $('btnClear'),
    presetGrid: $('presetGrid'), strength: $('strength'), strengthOut: $('strengthOut'),
    strengthDesc: $('strengthDesc'), btnProcess: $('btnProcess'), btnProcessLabel: $('btnProcessLabel'),
    panelResult: $('panelResult'), waveCanvas: $('waveCanvas'), waveMeta: $('waveMeta'),
    waveEnd: $('waveEnd'), statReduction: $('statReduction'), statSnr: $('statSnr'),
    statTime: $('statTime'), statDetail: $('statDetail'), btnPlay: $('btnPlay'),
    abOrig: $('abOrig'), abClean: $('abClean'), playTime: $('playTime'), progressFill: $('progressFill'),
    btnDownload: $('btnDownload'), btnAgain: $('btnAgain'), resultNote: $('resultNote'),
    statusLine: $('statusLine'), handFile: $('handFile'), handSample: $('handSample'),
    handMain: $('handMain'), handMainLabel: $('handMainLabel'),
    audioOrig: $('audioOrig'), audioClean: $('audioClean')
  };

  var STRENGTH_DESC = {
    1: '약: 말소리 결을 가장 많이 남기고 배경 소음을 부드럽게만 줄여요.',
    2: '중: 말소리는 그대로 두고 배경 소음을 또렷하게 줄여요. 더 조용하게 하려면 강으로 올려 보세요.',
    3: '강: 배경 소음을 최대한 줄여요. 말소리 끝부분이 살짝 작아질 수 있어요.'
  };
  var PRESET_ORDER = ['meeting', 'cafe', 'podcast'];
  var MAX_FILE_BYTES = 200 * 1024 * 1024;
  var MAX_DURATION_SEC = 15 * 60;

  var state = {
    audioCtx: null,
    decoded: null,
    source: null,
    processed: null,
    origBlobUrl: null,
    preset: 'meeting',
    strength: 2,
    activeTrack: 'clean',
    isPlaying: false,
    raf: 0,
    busy: false,
    loading: false
  };

  /* ---------------- 유틸 ---------------- */

  function prefersReducedMotion() {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
    catch (e) { return false; }
  }

  function nextPaint() {
    return new Promise(function (resolve) {
      if (typeof requestAnimationFrame !== 'function') { setTimeout(resolve, 16); return; }
      requestAnimationFrame(function () { requestAnimationFrame(resolve); });
    });
  }

  function fmtDuration(sec) {
    var s = Math.max(0, Math.floor((sec || 0) + 1e-6));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function fmtBytes(n) {
    if (!n) return '';
    if (n >= 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + 'MB';
    if (n >= 1024) return Math.round(n / 1024) + 'KB';
    return n + 'B';
  }

  function fmtKHz(sr) {
    var k = sr / 1000;
    return (Math.abs(k - Math.round(k)) < 0.05 ? Math.round(k) : k.toFixed(1)) + 'kHz';
  }

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function setStatus(text, tone) {
    el.statusLine.textContent = text || '';
    el.statusLine.className = 'status' + (tone ? ' is-' + tone : '');
  }

  /* 토스 미니앱에서만(ANC_TOSS 존재 시) Analytics 이벤트를 남깁니다. 웹·피클에서는 아무 일도 하지 않아요. */
  function logEvent(name, params) {
    try { if (window.ANC_TOSS && window.ANC_TOSS.log) window.ANC_TOSS.log(name, params); } catch (e) { /* noop */ }
  }

  function scrollToEl(node) {
    if (!node || node.hidden) return;
    var r = node.getBoundingClientRect();
    if (r.top >= 8 && r.bottom <= window.innerHeight - 8) return;
    try { node.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' }); }
    catch (e) { node.scrollIntoView(); }
  }

  /* ---------------- 오디오 디코딩 ---------------- */

  function hasAudioContext() {
    return !!(window.AudioContext || window.webkitAudioContext);
  }

  function getAudioCtx() {
    if (state.audioCtx) return state.audioCtx;
    var Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    try { state.audioCtx = new Ctor(); } catch (e) { return null; }
    return state.audioCtx;
  }

  function decodeAudio(ctx, arrayBuffer) {
    return new Promise(function (resolve, reject) {
      var settled = false;
      function ok(buf) { if (!settled) { settled = true; resolve(buf); } }
      function fail(err) { if (!settled) { settled = true; reject(err || new Error('decode failed')); } }
      try {
        var p = ctx.decodeAudioData(arrayBuffer, ok, fail);
        if (p && typeof p.then === 'function') p.then(ok, fail);
      } catch (e) { fail(e); }
    });
  }

  function extractChannels(audioBuffer) {
    var n = audioBuffer.numberOfChannels;
    var out = [];
    if (n >= 2) {
      out.push(audioBuffer.getChannelData(0).slice(0));
      out.push(audioBuffer.getChannelData(1).slice(0));
    } else {
      out.push(audioBuffer.getChannelData(0).slice(0));
    }
    return out;
  }

  /* ---------------- 상태 → 화면 ---------------- */

  function syncUI() {
    var processed = !!state.processed;
    var decoded = !!state.decoded;

    el.btnProcess.disabled = !decoded || state.busy;
    el.btnProcess.classList.toggle('is-busy', state.busy);
    el.btnProcessLabel.textContent = state.busy ? '정리하는 중…' : (processed ? '다시 정리하기' : '잡음 제거하기');

    el.handMain.disabled = state.busy || (!decoded && !processed);
    el.handMainLabel.textContent = state.busy ? '정리 중…' : (processed ? 'WAV 저장' : (decoded ? '잡음 제거하기' : '정리하기'));
    var hbIco = el.handMain.querySelector('.hb-ico');
    if (hbIco) hbIco.textContent = processed ? '⬇️' : '✨';

    var presets = el.presetGrid.querySelectorAll('.preset');
    for (var i = 0; i < presets.length; i++) {
      var on = presets[i].getAttribute('data-preset') === state.preset;
      presets[i].setAttribute('aria-checked', on ? 'true' : 'false');
      presets[i].tabIndex = on ? 0 : -1;
    }
    el.strength.value = String(state.strength);
    el.strength.style.setProperty('--pct', ((state.strength - 1) / 2 * 100) + '%');
    el.strengthOut.textContent = DSP.STRENGTHS[state.strength] ? DSP.STRENGTHS[state.strength].label : '중';
    el.strengthDesc.textContent = STRENGTH_DESC[state.strength] || STRENGTH_DESC[2];

    updatePlayUI();
  }

  /* ---------------- 파형 그리기 ---------------- */

  function drawTracks(canvas, tracks) {
    if (!canvas) return;
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(1, Math.round(rect.width));
    var h = Math.max(1, Math.round(rect.height));
    if (rect.width === 0 || rect.height === 0) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!tracks || !tracks.length) return;

    var n = tracks.length;
    var padTop = 8, padBottom = 8, gap = n > 1 ? 16 : 4;
    var trackH = (h - padTop - padBottom - gap * (n - 1)) / n;
    var lineColor = cssVar('--line-soft') || 'rgba(0,0,0,.1)';

    for (var t = 0; t < n; t++) {
      var tr = tracks[t];
      var top = padTop + t * (trackH + gap);
      var mid = top + trackH / 2;
      var half = Math.max(1, trackH / 2 - 1);

      ctx.globalAlpha = 1;
      ctx.fillStyle = lineColor;
      ctx.fillRect(0, Math.round(mid), w, 1);

      var channels = tr.channels;
      var len = channels[0].length;
      if (!len) continue;
      var spans = tr.spans || null; // [{s0, s1}] 구간만 그리기
      var color = tr.color;
      ctx.fillStyle = color;

      function column(x, s0, s1) {
        var mn = 1, mx = -1;
        for (var c = 0; c < channels.length; c++) {
          var d = channels[c];
          for (var i = s0; i < s1; i++) { var v = d[i]; if (v < mn) mn = v; if (v > mx) mx = v; }
        }
        if (mx < mn) return;
        var y1 = mid - mx * half;
        var y2 = mid - mn * half;
        ctx.fillRect(x, y1, 1, Math.max(1, y2 - y1));
      }

      if (spans) {
        var count = spans.length;
        for (var sx = 0; sx < w; sx++) {
          var si = Math.min(count - 1, Math.floor(sx / w * count));
          var sp = spans[si];
          if (sp && sp.s1 > sp.s0) column(sx, sp.s0, sp.s1);
        }
      } else {
        var perPx = len / w;
        for (var x = 0; x < w; x++) {
          var s0 = Math.floor(x * perPx);
          var s1 = Math.min(len, Math.max(s0 + 1, Math.floor((x + 1) * perPx)));
          if (s1 - s0 > 400) {
            // 아주 긴 녹음: 열마다 400샘플 정도만 훑어 빠르게
            var step = Math.ceil((s1 - s0) / 400);
            var mn2 = 1, mx2 = -1;
            for (var c2 = 0; c2 < channels.length; c2++) {
              var d2 = channels[c2];
              for (var i2 = s0; i2 < s1; i2 += step) { var v2 = d2[i2]; if (v2 < mn2) mn2 = v2; if (v2 > mx2) mx2 = v2; }
            }
            if (mx2 >= mn2) ctx.fillRect(x, mid - mx2 * half, 1, Math.max(1, (mx2 - mn2) * half));
          } else {
            column(x, s0, s1);
          }
        }
      }
      ctx.globalAlpha = 1;
    }
  }

  function drawPreview() {
    if (!state.decoded || el.fileInfo.hidden) return;
    drawTracks(el.previewCanvas, [{ channels: state.decoded.channels, color: cssVar('--orig') || '#A29886' }]);
  }

  function drawResultWave() {
    if (!state.processed) return;
    drawTracks(el.waveCanvas, [
      { channels: state.decoded.channels, color: cssVar('--orig') || '#A29886' },
      { channels: state.processed.channels, color: cssVar('--clean') || '#1B6A5B' }
    ]);
  }

  var drawScheduled = false;
  function scheduleRedraw() {
    if (drawScheduled) return;
    drawScheduled = true;
    requestAnimationFrame(function () {
      drawScheduled = false;
      drawPreview();
      drawResultWave();
    });
  }

  /* ---------------- 미디어 정리 ---------------- */

  function cancelTick() {
    if (state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
  }

  function setTimeSafe(audio, t) {
    if (!audio) return;
    try {
      if (audio.readyState >= 1) audio.currentTime = t;
      else {
        var once = function () { try { audio.currentTime = t; } catch (e) {} audio.removeEventListener('loadedmetadata', once); };
        audio.addEventListener('loadedmetadata', once);
      }
    } catch (e) { /* noop */ }
  }

  function releaseMedia() {
    el.audioOrig.pause();
    el.audioClean.pause();
    cancelTick();
    state.isPlaying = false;
    if (state.processed && state.processed.url) { try { URL.revokeObjectURL(state.processed.url); } catch (e) {} }
    if (state.origBlobUrl) { try { URL.revokeObjectURL(state.origBlobUrl); } catch (e) {} }
    state.processed = null;
    state.origBlobUrl = null;
    el.audioOrig.removeAttribute('src');
    el.audioClean.removeAttribute('src');
    el.audioOrig.muted = false;
    el.audioClean.muted = false;
  }

  function clearProcessed() {
    releaseMedia();
    el.panelResult.hidden = true;
    el.progressFill.style.width = '0%';
    el.playTime.textContent = '0:00 / 0:00';
    updatePlayUI();
  }

  function clearAll() {
    if (state.busy || state.loading) return;
    clearProcessed();
    state.decoded = null;
    state.source = null;
    el.fileInfo.hidden = true;
    el.fileInfoName.textContent = '—';
    el.fileInfoMeta.textContent = '—';
    el.fileInput.value = '';
    syncUI();
    setStatus('', '');
  }

  /* ---------------- 불러오기 ---------------- */

  function applyDecoded(decoded, source) {
    clearProcessed();
    state.decoded = decoded;
    state.source = source;

    var chLabel = decoded.channels.length === 1 ? '모노' : '스테레오';
    var meta = fmtDuration(decoded.duration) + ' · ' + fmtKHz(decoded.sampleRate) + ' · ' + chLabel;
    if (source.size) meta += ' · ' + fmtBytes(source.size);
    el.fileInfoName.textContent = source.name;
    el.fileInfoMeta.textContent = meta;
    el.fileInfo.hidden = false;
    el.fileInfoName.title = source.name;

    syncUI();
    requestAnimationFrame(function () { drawPreview(); });
    logEvent('anc_load', { kind: source.kind });
    setStatus(source.kind === 'sample'
      ? '샘플을 만들었어요. 아래에서 「잡음 제거하기」를 눌러 주세요.'
      : '파일을 불러왔어요. 아래에서 「잡음 제거하기」를 눌러 주세요.', '');
    scrollToEl(document.getElementById('panelSetup'));
  }

  function loadFile(file) {
    if (!file || state.busy || state.loading) return;
    var name = file.name || '녹음 파일';
    if (file.size > MAX_FILE_BYTES) {
      setStatus('파일이 너무 커요. 200MB 이하 녹음을 올려 주세요.', 'error');
      return;
    }
    var ctx = getAudioCtx();
    if (!ctx) {
      setStatus('이 브라우저에서는 파일을 읽지 못해요. 샘플 체험은 바로 쓸 수 있어요.', 'error');
      return;
    }
    state.loading = true;
    el.dropzone.classList.add('is-loading');
    setStatus('파일을 읽는 중…', '');
    file.arrayBuffer().then(function (buf) {
      return decodeAudio(ctx, buf);
    }).then(function (audioBuffer) {
      if (audioBuffer.duration > MAX_DURATION_SEC) throw new Error('too-long');
      var channels = extractChannels(audioBuffer);
      var decoded = { channels: channels, sampleRate: audioBuffer.sampleRate, duration: channels[0].length / audioBuffer.sampleRate };
      applyDecoded(decoded, { kind: 'file', name: name, fileName: name, size: file.size });
    }).catch(function (err) {
      if (err && err.message === 'too-long') setStatus('15분 이하 녹음만 정리할 수 있어요.', 'error');
      else setStatus('이 파일을 읽지 못했어요. MP3·WAV로 다시 시도해 주세요.', 'error');
    }).then(function () {
      state.loading = false;
      el.dropzone.classList.remove('is-loading');
    });
  }

  function makeSample() {
    if (state.busy || state.loading) return;
    state.loading = true;
    el.btnSample.disabled = true;
    el.handSample.disabled = true;
    setStatus('샘플 잡음 녹음을 만드는 중…', '');
    nextPaint().then(function () {
      try {
        var s = DSP.synthesizeSample({ profile: state.preset });
        applyDecoded(
          { channels: s.channels, sampleRate: s.sampleRate, duration: s.duration },
          { kind: 'sample', name: s.name, fileName: 'sample-' + s.profile + '.wav', size: 0 }
        );
      } catch (e) {
        setStatus('샘플을 만들지 못했어요. 다시 시도해 주세요.', 'error');
      }
      state.loading = false;
      el.btnSample.disabled = false;
      el.handSample.disabled = false;
    });
  }

  /* ---------------- 처리 ---------------- */

  function processAudio() {
    if (!state.decoded || state.busy) return;
    state.busy = true;
    syncUI();
    setStatus('잡음 제거 중…', 'busy');
    nextPaint().then(function () {
      try {
        var out = DSP.process(state.decoded, state.preset, state.strength);
        var wavBytes = DSP.encodeWav(out.channels, out.sampleRate);
        var blob = new Blob([wavBytes], { type: 'audio/wav' });
        var url = URL.createObjectURL(blob);

        // 원본 A/B 재생용 WAV
        if (state.origBlobUrl) { try { URL.revokeObjectURL(state.origBlobUrl); } catch (e) {} }
        var origWav = DSP.encodeWav(state.decoded.channels, state.decoded.sampleRate);
        state.origBlobUrl = URL.createObjectURL(new Blob([origWav], { type: 'audio/wav' }));

        if (state.processed && state.processed.url) { try { URL.revokeObjectURL(state.processed.url); } catch (e) {} }

        var baseName = state.source && state.source.fileName ? state.source.fileName : 'recording';
        baseName = baseName.replace(/\.[^.\\/]+$/, '') || 'recording';

        state.processed = {
          channels: out.channels,
          sampleRate: out.sampleRate,
          duration: out.duration,
          stats: out.stats,
          params: out.params,
          gateApplied: out.gateApplied,
          processingMs: out.processingMs,
          wavBytes: wavBytes,
          blob: blob,
          url: url,
          fileName: baseName + '-clean.wav'
        };

        el.audioOrig.src = state.origBlobUrl;
        el.audioClean.src = url;
        state.activeTrack = 'clean';
        el.audioOrig.muted = true;
        el.audioClean.muted = false;
        cancelTick();
        state.isPlaying = false;
        el.audioOrig.pause();
        el.audioClean.pause();
        setTimeSafe(el.audioOrig, 0);
        setTimeSafe(el.audioClean, 0);

        el.panelResult.hidden = false;
        renderResult();
        state.busy = false;
        syncUI();
        var red = out.stats.reductionDb;
        logEvent('anc_process', { preset: out.params.preset, strength: String(out.params.strength), reductionDb: String(Math.abs(red).toFixed(1)) });
        setStatus('정리 완료 — 배경 소음이 ' + Math.abs(red).toFixed(1) + ' dB 줄었어요.', 'ok');
        scrollToEl(el.panelResult);
      } catch (err) {
        state.busy = false;
        syncUI();
        setStatus('처리 중 문제가 생겼어요. 다시 시도해 주세요.', 'error');
      }
    });
  }

  function renderResult() {
    var p = state.processed;
    var st = p.stats;

    el.statReduction.textContent = '-' + Math.abs(st.reductionDb).toFixed(1) + ' dB';
    el.statSnr.textContent = '+' + Math.max(0, st.snrGainDb).toFixed(1) + ' dB';
    el.statTime.textContent = p.processingMs < 1000
      ? (p.processingMs / 1000).toFixed(2) + '초'
      : (p.processingMs / 1000).toFixed(1) + '초';

    var detail = '배경 소음 플로어 ' + st.noiseBeforeDb.toFixed(1) + ' dB → ' + st.noiseAfterDb.toFixed(1) + ' dB'
      + ' · 말소리 레벨 ' + (st.speechDeltaDb >= 0 ? '+' : '') + st.speechDeltaDb.toFixed(1) + ' dB';
    if (!p.gateApplied) detail += ' · 말소리와 배경음 차이가 작아 게이트는 약하게 동작했어요';
    el.statDetail.textContent = detail;

    var chLabel = state.decoded.channels.length === 1 ? '모노' : '스테레오';
    el.waveMeta.textContent = fmtKHz(p.sampleRate) + ' · ' + chLabel + ' · ' + fmtDuration(p.duration);
    el.waveEnd.textContent = fmtDuration(p.duration);

    el.btnDownload.href = p.url;
    el.btnDownload.setAttribute('download', p.fileName);
    el.playTime.textContent = '0:00 / ' + fmtDuration(p.duration);
    el.progressFill.style.width = '0%';

    updatePlayUI();
    requestAnimationFrame(function () { drawResultWave(); });
  }

  /* ---------------- 재생 · A/B ---------------- */

  function updateProgress(cur, dur) {
    var c = Math.max(0, Math.min(cur || 0, dur || 0));
    el.playTime.textContent = fmtDuration(c) + ' / ' + fmtDuration(dur || 0);
    el.progressFill.style.width = (dur ? Math.min(100, (c / dur) * 100) : 0) + '%';
  }

  function updatePlayUI() {
    el.btnPlay.classList.toggle('is-playing', state.isPlaying);
    el.btnPlay.setAttribute('aria-label', state.isPlaying ? '일시정지' : '재생');
    var origOn = state.activeTrack === 'orig';
    el.abOrig.setAttribute('aria-pressed', origOn ? 'true' : 'false');
    el.abClean.setAttribute('aria-pressed', origOn ? 'false' : 'true');
  }

  function syncMute() {
    el.audioOrig.muted = state.activeTrack !== 'orig';
    el.audioClean.muted = state.activeTrack !== 'clean';
  }

  function safePlay(audio) {
    try {
      var p = audio.play();
      if (p && typeof p.then === 'function') return p.then(function () { return true; }, function () { return false; });
    } catch (e) { /* noop */ }
    return Promise.resolve(true);
  }

  function tick() {
    if (!state.isPlaying) return;
    var master = state.activeTrack === 'orig' ? el.audioOrig : el.audioClean;
    var dur = state.processed ? state.processed.duration : 0;
    if (master.ended || (dur && master.currentTime >= dur - 0.03)) {
      stopPlayback(true);
      return;
    }
    updateProgress(master.currentTime, dur);
    state.raf = requestAnimationFrame(tick);
  }

  function startTick() {
    cancelTick();
    state.raf = requestAnimationFrame(tick);
  }

  function playAudio() {
    if (!state.processed || state.busy) return;
    var a = el.audioOrig, b = el.audioClean;
    var master = state.activeTrack === 'orig' ? a : b;
    var other = state.activeTrack === 'orig' ? b : a;

    if (master.ended || (master.duration && master.currentTime >= master.duration - 0.05)) {
      setTimeSafe(a, 0); setTimeSafe(b, 0);
    } else if (Math.abs(other.currentTime - master.currentTime) > 0.04) {
      setTimeSafe(other, master.currentTime);
    }
    syncMute();
    state.isPlaying = true;
    updatePlayUI();
    logEvent('anc_play', { track: state.activeTrack });
    Promise.all([safePlay(a), safePlay(b)]).then(function (res) {
      if (!state.isPlaying) return;
      if (master.paused) {
        state.isPlaying = false;
        updatePlayUI();
        setStatus('재생을 시작하지 못했어요. 재생 버튼을 다시 눌러 주세요.', 'error');
        return;
      }
      startTick();
    });
  }

  function pauseAudio() {
    el.audioOrig.pause();
    el.audioClean.pause();
    cancelTick();
    state.isPlaying = false;
    updatePlayUI();
    if (state.processed) {
      var master = state.activeTrack === 'orig' ? el.audioOrig : el.audioClean;
      updateProgress(master.currentTime, state.processed.duration);
    }
  }

  function stopPlayback(reset) {
    el.audioOrig.pause();
    el.audioClean.pause();
    cancelTick();
    state.isPlaying = false;
    if (reset) { setTimeSafe(el.audioOrig, 0); setTimeSafe(el.audioClean, 0); }
    updatePlayUI();
    if (state.processed) {
      var cur = reset ? 0 : (state.activeTrack === 'orig' ? el.audioOrig.currentTime : el.audioClean.currentTime);
      updateProgress(cur, state.processed.duration);
    }
  }

  function togglePlay() {
    if (state.isPlaying) pauseAudio();
    else playAudio();
  }

  function setTrack(track) {
    if (!state.processed) return;
    if (state.activeTrack === track) { syncMute(); updatePlayUI(); return; }
    var prev = state.activeTrack === 'orig' ? el.audioOrig : el.audioClean;
    var next = track === 'orig' ? el.audioOrig : el.audioClean;
    var t = prev.currentTime || 0;
    state.activeTrack = track;
    if (state.isPlaying) {
      if (Math.abs(next.currentTime - t) > 0.06) setTimeSafe(next, t);
    } else {
      setTimeSafe(el.audioOrig, t);
      setTimeSafe(el.audioClean, t);
      updateProgress(t, state.processed.duration);
    }
    syncMute();
    updatePlayUI();
    logEvent('anc_ab_switch', { track: track });
  }

  /* ---------------- 설정 변경 ---------------- */

  function setPreset(preset) {
    if (PRESET_ORDER.indexOf(preset) === -1 || state.preset === preset) { syncUI(); return; }
    state.preset = preset;
    if (state.processed) clearProcessed();
    syncUI();
    // 샘플로 체험 중이면 새 프리셋에 맞춰 샘플을 다시 만들어요.
    if (state.source && state.source.kind === 'sample' && !state.loading && !state.busy) {
      makeSample();
    }
  }

  function setStrength(v) {
    var n = parseInt(v, 10);
    if (!(n >= 1 && n <= 3)) n = 2;
    if (state.strength === n) { syncUI(); return; }
    state.strength = n;
    if (state.processed) clearProcessed();
    syncUI();
    if (state.decoded) setStatus('강도를 ' + DSP.STRENGTHS[n].label + '(으)로 바꿨어요. 「잡음 제거하기」를 눌러 주세요.', '');
  }

  /* ---------------- 이벤트 연결 ---------------- */

  function bind() {
    // 파일 선택
    el.fileInput.addEventListener('change', function () {
      var f = el.fileInput.files && el.fileInput.files[0];
      el.fileInput.value = '';
      if (f) loadFile(f);
    });
    el.btnClear.addEventListener('click', clearAll);

    // 끌어다 놓기
    ['dragenter', 'dragover'].forEach(function (evt) {
      el.dropzone.addEventListener(evt, function (e) {
        e.preventDefault(); e.stopPropagation();
        el.dropzone.classList.add('is-drag');
      });
    });
    ['dragleave', 'dragend'].forEach(function (evt) {
      el.dropzone.addEventListener(evt, function (e) {
        e.preventDefault(); e.stopPropagation();
        el.dropzone.classList.remove('is-drag');
      });
    });
    el.dropzone.addEventListener('drop', function (e) {
      e.preventDefault(); e.stopPropagation();
      el.dropzone.classList.remove('is-drag');
      var dt = e.dataTransfer;
      if (dt && dt.files && dt.files[0]) loadFile(dt.files[0]);
    });
    window.addEventListener('dragover', function (e) { e.preventDefault(); });
    window.addEventListener('drop', function (e) {
      e.preventDefault();
      var dt = e.dataTransfer;
      if (dt && dt.files && dt.files[0]) loadFile(dt.files[0]);
    });

    // 샘플
    el.btnSample.addEventListener('click', makeSample);
    el.handSample.addEventListener('click', makeSample);

    // 프리셋 (라디오 그룹)
    el.presetGrid.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.preset') : null;
      if (btn) setPreset(btn.getAttribute('data-preset'));
    });
    el.presetGrid.addEventListener('keydown', function (e) {
      var key = e.key;
      if (key !== 'ArrowRight' && key !== 'ArrowDown' && key !== 'ArrowLeft' && key !== 'ArrowUp') return;
      e.preventDefault();
      var idx = PRESET_ORDER.indexOf(state.preset);
      var dir = (key === 'ArrowRight' || key === 'ArrowDown') ? 1 : -1;
      var next = PRESET_ORDER[(idx + dir + PRESET_ORDER.length) % PRESET_ORDER.length];
      setPreset(next);
      var b = el.presetGrid.querySelector('.preset[data-preset="' + next + '"]');
      if (b) b.focus();
    });

    // 강도
    el.strength.addEventListener('input', function () { setStrength(el.strength.value); });

    // 처리 · 다른 파일
    el.btnProcess.addEventListener('click', processAudio);
    el.btnAgain.addEventListener('click', function () {
      clearAll();
      scrollToEl(document.getElementById('panelSource'));
      el.fileInput.click();
    });
    el.handMain.addEventListener('click', function () {
      if (state.busy) return;
      if (state.processed) el.btnDownload.click();
      else if (state.decoded) processAudio();
    });
    el.handFile.addEventListener('click', function () { el.fileInput.click(); });
    el.btnDownload.addEventListener('click', function () { logEvent('anc_download', { preset: state.preset }); });

    // 재생 · A/B
    el.btnPlay.addEventListener('click', togglePlay);
    el.abOrig.addEventListener('click', function () { setTrack('orig'); });
    el.abClean.addEventListener('click', function () { setTrack('clean'); });
    [el.audioOrig, el.audioClean].forEach(function (audio) {
      audio.addEventListener('ended', function () {
        if (!state.isPlaying) return;
        var master = state.activeTrack === 'orig' ? el.audioOrig : el.audioClean;
        if (audio === master) stopPlayback(true);
      });
    });

    // 크기·테마 변화 시 파형 다시 그리기
    window.addEventListener('resize', scheduleRedraw);
    if (window.ResizeObserver) {
      try {
        var ro = new ResizeObserver(scheduleRedraw);
        ro.observe(el.waveCanvas);
        ro.observe(el.previewCanvas);
      } catch (e) { /* noop */ }
    }
    try {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) mq.addEventListener('change', scheduleRedraw);
      else if (mq.addListener) mq.addListener(scheduleRedraw);
    } catch (e) { /* noop */ }

    // 화면 복귀 시 재생 상태 동기화
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && state.isPlaying) pauseAudio();
    });
  }

  function init() {
    if (!hasAudioContext()) el.noAudioNote.hidden = false;
    bind();
    syncUI();
    el.panelResult.hidden = true;
    el.fileInfo.hidden = true;
  }

  init();
})();
