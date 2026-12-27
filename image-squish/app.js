/*! 이미지 스퀴시 — 100% 브라우저 로컬 일괄 이미지 압축·포맷 변환 (browser-image-compression, MIT) */
(function () {
  'use strict';

  var $ = function (sel) { return document.querySelector(sel); };
  var compress = window.imageCompression;

  var els = {
    dropzone: $('#dropzone'), fileInput: $('#fileInput'), btnSample: $('#btnSample'),
    optFormat: $('#optFormat'), fmtVal: $('#fmtVal'), quality: $('#quality'), qualVal: $('#qualVal'),
    optMax: $('#optMax'), maxVal: $('#maxVal'), maxDim: $('#maxDim'), dimVal: $('#dimVal'),
    keepSmaller: $('#keepSmaller'), btnRun: $('#btnRun'), runState: $('#runState'),
    sumOrig: $('#sumOrig'), sumNew: $('#sumNew'), sumSaved: $('#sumSaved'), sumCount: $('#sumCount'),
    btnClear: $('#btnClear'), btnZip: $('#btnZip'), imgList: $('#imgList'), resultsEmpty: $('#resultsEmpty'),
    toast: $('#toast'), btnShare: $('#btnShare'), handAdd: $('#handAdd'), handZip: $('#handZip')
  };

  var state = {
    seq: 0, items: [], opts: { fmt: 'original', quality: 0.8, maxKB: 0, maxDim: 0, keepSmaller: true },
    running: false, runToken: 0, autoTimer: 0, toastTimer: 0
  };

  /* ───────── 유틸 ───────── */
  function fmtSize(bytes) {
    if (!isFinite(bytes)) return '-';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(bytes < 10240 ? 1 : 0) + ' KB';
    return (bytes / 1024 / 1024).toFixed(2) + ' MB';
  }
  function stamp() {
    var d = new Date();
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
  }
  function stripExt(name) { return String(name).replace(/\.[^.]+$/, ''); }
  function extOfMime(mime) {
    if (mime === 'image/webp') return 'webp';
    if (mime === 'image/jpeg') return 'jpg';
    if (mime === 'image/png') return 'png';
    if (mime === 'image/gif') return 'gif';
    if (mime === 'image/avif') return 'avif';
    if (mime === 'image/bmp') return 'bmp';
    return '';
  }
  function extOfName(name) { var m = /\.([a-z0-9]+)$/i.exec(name || ''); return m ? m[1].toLowerCase() : ''; }
  function toast(msg, ms) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () { els.toast.classList.remove('show'); }, ms || 3200);
  }
  function icon(kind) {
    var paths = {
      x: '<path d="M6 6l12 12M18 6 6 18"/>',
      dl: '<path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/>',
      check: '<path d="m5 12 4.5 4.5L19 7"/>'
    };
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2.2'); svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = paths[kind] || '';
    return svg;
  }

  /* ───────── 파일 담기 ───────── */
  function isImageFile(f) {
    return (f.type && /^image\//.test(f.type)) || /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(f.name || '');
  }

  function addFiles(fileList) {
    if (!compress) { toast('압축 엔진을 불러오지 못했어요. 새로고침해 주세요.'); return; }
    var all = Array.prototype.slice.call(fileList || []);
    if (!all.length) return;
    var added = 0, skipped = 0;
    all.forEach(function (f) {
      if (!isImageFile(f)) { skipped++; return; }
      var item = {
        id: 'i' + (++state.seq), file: f, name: f.name || ('image-' + state.seq), size: f.size,
        url: URL.createObjectURL(f), w: 0, h: 0,
        status: 'idle', progress: 0, result: null, resultUrl: '', resultName: '', resultSize: 0,
        resultMime: '', usedOriginal: false, note: '', error: ''
      };
      state.items.push(item);
      added++;
      if (typeof createImageBitmap === 'function') {
        createImageBitmap(f).then(function (bmp) {
          item.w = bmp.width; item.h = bmp.height;
          if (bmp.close) bmp.close();
          refreshItem(item);
        }).catch(function () {});
      }
    });
    if (skipped) toast('이미지가 아닌 파일 ' + skipped + '개는 건너뛰었어요.');
    if (added) {
      renderList();
      updateSummaries();
      scheduleRun(80);
    }
  }

  async function makeSampleFile(kind) {
    var w = kind === 'jpg' ? 1600 : 1200;
    var h = kind === 'jpg' ? 1200 : 1200;
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var x = c.getContext('2d');
    if (kind === 'jpg') {
      var g = x.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#BFE3D6'); g.addColorStop(0.45, '#2E8E78'); g.addColorStop(1, '#123B33');
      x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(255,226,140,.85)';
      x.beginPath(); x.arc(w * 0.76, h * 0.24, 130, 0, Math.PI * 2); x.fill();
      x.fillStyle = 'rgba(10,50,42,.55)';
      x.beginPath(); x.moveTo(0, h); x.lineTo(w * 0.34, h * 0.42); x.lineTo(w * 0.62, h * 0.74); x.lineTo(w * 0.78, h * 0.56); x.lineTo(w, h * 0.82); x.lineTo(w, h); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 3;
      for (var i = 0; i < 12; i++) { x.beginPath(); x.moveTo(60 + i * 130, 0); x.lineTo(20 + i * 130, h); x.stroke(); }
    } else {
      var g2 = x.createLinearGradient(0, 0, 0, h);
      g2.addColorStop(0, '#FDF6E3'); g2.addColorStop(1, '#DDF1EA');
      x.fillStyle = g2; x.fillRect(0, 0, w, h);
      var cols = ['#0E7C63', '#C2402A', '#E9B949', '#2B4C7E', '#7A5195'];
      for (var k = 0; k < 28; k++) {
        x.fillStyle = cols[k % cols.length];
        x.globalAlpha = 0.75;
        x.beginPath();
        if (k % 2) x.arc(120 + (k * 197) % (w - 200), 120 + (k * 331) % (h - 200), 42 + (k * 37) % 90, 0, Math.PI * 2);
        else x.roundRect(100 + (k * 213) % (w - 260), 100 + (k * 271) % (h - 220), 90 + (k * 29) % 160, 70 + (k * 31) % 140, 18);
        x.fill();
      }
      x.globalAlpha = 1;
      x.fillStyle = '#1B1A16'; x.font = '800 92px sans-serif'; x.fillText('IMAGE SQUISH', 88, h - 110);
      x.font = '500 44px sans-serif'; x.fillStyle = '#3A4A44'; x.fillText('샘플 그래픽 · PNG · 1200×1200', 92, h - 44);
    }
    // 미세 노이즈로 사진 느낌의 용량 만들기
    var img = x.getImageData(0, 0, w, h);
    var d = img.data;
    var seed = kind === 'jpg' ? 7 : 21;
    for (var p = 0; p < d.length; p += 4) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      var n = ((seed >> 16) & 15) - 7;
      d[p] = Math.max(0, Math.min(255, d[p] + n));
      d[p + 1] = Math.max(0, Math.min(255, d[p + 1] + n));
      d[p + 2] = Math.max(0, Math.min(255, d[p + 2] + n));
    }
    x.putImageData(img, 0, 0);
    var type = kind === 'jpg' ? 'image/jpeg' : 'image/png';
    var blob = await new Promise(function (res) { c.toBlob(function (b) { res(b); }, type, 0.95); });
    var name = kind === 'jpg' ? '샘플-사진.jpg' : '샘플-그래픽.png';
    return new File([blob], name, { type: type });
  }

  async function addSamples() {
    if (!compress) { toast('압축 엔진을 불러오지 못했어요.'); return; }
    try {
      var a = await makeSampleFile('jpg');
      var b = await makeSampleFile('png');
      addFiles([a, b]);
      toast('샘플 이미지 2장(사진 1600×1200 · 그래픽 1200×1200)을 담았어요.');
    } catch (e) {
      toast('샘플을 만들지 못했어요: ' + (e && e.message ? e.message : e));
    }
  }

  /* ───────── 설정 UI ───────── */
  function setRadio(container, attr, value) {
    container.querySelectorAll('button[role="radio"]').forEach(function (b) {
      b.setAttribute('aria-checked', b.getAttribute(attr) === String(value) ? 'true' : 'false');
    });
  }
  function readQuality() { return Math.max(10, Math.min(100, Number(els.quality.value) || 80)); }

  function updateOptLabels() {
    var fmtNames = { original: '원본 유지', 'image/webp': 'WebP', 'image/jpeg': 'JPEG', 'image/png': 'PNG' };
    els.fmtVal.textContent = fmtNames[state.opts.fmt] || '원본 유지';
    els.qualVal.textContent = Math.round(state.opts.quality * 100) + '%';
    var maxBtn = els.optMax.querySelector('[aria-checked="true"]');
    els.maxVal.textContent = maxBtn ? maxBtn.textContent : '제한 없음';
    var sel = els.maxDim.options[els.maxDim.selectedIndex];
    els.dimVal.textContent = sel ? sel.textContent.split(' · ')[0] : '원본 유지';
  }

  els.optFormat.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-fmt]');
    if (!b) return;
    state.opts.fmt = b.getAttribute('data-fmt');
    setRadio(els.optFormat, 'data-fmt', state.opts.fmt);
    updateOptLabels();
    scheduleRun(180);
  });
  els.quality.addEventListener('input', function () {
    state.opts.quality = readQuality() / 100;
    els.qualVal.textContent = Math.round(state.opts.quality * 100) + '%';
    scheduleRun(420);
  });
  els.optMax.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-max]');
    if (!b) return;
    state.opts.maxKB = Number(b.getAttribute('data-max')) || 0;
    setRadio(els.optMax, 'data-max', state.opts.maxKB);
    updateOptLabels();
    scheduleRun(180);
  });
  els.maxDim.addEventListener('change', function () {
    state.opts.maxDim = Number(els.maxDim.value) || 0;
    updateOptLabels();
    scheduleRun(180);
  });
  els.keepSmaller.addEventListener('change', function () {
    state.opts.keepSmaller = els.keepSmaller.checked;
    scheduleRun(180);
  });
  els.btnRun.addEventListener('click', function () {
    if (!state.items.length) { toast('먼저 이미지를 담아 주세요.'); return; }
    runAll();
  });

  /* ───────── 압축 실행 ───────── */
  function scheduleRun(delay) {
    if (!state.items.length) return;
    clearTimeout(state.autoTimer);
    state.autoTimer = setTimeout(function () { runAll(); }, delay == null ? 200 : delay);
  }

  function snapshotOpts() {
    return { fmt: state.opts.fmt, quality: state.opts.quality, maxKB: state.opts.maxKB, maxDim: state.opts.maxDim, keepSmaller: state.opts.keepSmaller };
  }

  function targetInfo(item, o) {
    var origMime = item.file.type || ('image/' + (extOfName(item.name) === 'png' ? 'png' : 'jpeg'));
    var mime = o.fmt === 'original' ? origMime : o.fmt;
    return { mime: mime };
  }

  async function compressOne(item, o, token) {
    var ti = targetInfo(item, o);
    var isPng = ti.mime === 'image/png';
    var options = {
      initialQuality: o.quality,
      useWebWorker: false,
      fileType: ti.mime,
      maxIteration: 10,
      preserveExif: false,
      onProgress: function (p) {
        if (token !== state.runToken) return;
        var np = Math.max(0, Math.min(100, Math.round(p)));
        if (np >= item.progress + 6 || np === 100) {
          item.progress = np;
          refreshItem(item);
        }
      }
    };
    if (o.maxDim) options.maxWidthOrHeight = o.maxDim;
    if (o.maxKB) options.maxSizeMB = o.maxKB / 1024;
    if (isPng && o.maxKB && !o.maxDim) options.alwaysKeepResolution = true;

    var out;
    try {
      out = await compress(item.file, options);
    } catch (e1) {
      // 일부 형식·브라우저에서 라이브러리가 실패하면 Canvas로 한 번 더 시도
      out = await canvasFallback(item, o, ti.mime);
    }
    if (token !== state.runToken) return null;

    var usedOriginal = false;
    if (o.fmt === 'original' && o.keepSmaller && out.size >= item.size) {
      out = item.file;
      usedOriginal = true;
    }
    var mime = usedOriginal ? (item.file.type || ti.mime) : ti.mime;
    var ext = extOfMime(mime) || extOfName(item.name) || 'jpg';
    var base = stripExt(item.name).slice(0, 80) || 'image';
    var name = base + '-squished.' + ext;
    return { blob: out, name: name, mime: mime, size: out.size, ext: ext, usedOriginal: usedOriginal };
  }

  async function canvasFallback(item, o, mime) {
    var bmp = await createImageBitmap(item.file);
    var scale = 1;
    if (o.maxDim && Math.max(bmp.width, bmp.height) > o.maxDim) scale = o.maxDim / Math.max(bmp.width, bmp.height);
    var w = Math.max(1, Math.round(bmp.width * scale)), h = Math.max(1, Math.round(bmp.height * scale));
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d');
    if (mime === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); }
    x.drawImage(bmp, 0, 0, w, h);
    if (bmp.close) bmp.close();
    var q = o.quality;
    var blob = await new Promise(function (res) { c.toBlob(res, mime, q); });
    if (!blob) throw new Error('이 브라우저에서는 이 형식으로 저장할 수 없어요.');
    var guard = 0;
    while (o.maxKB && blob.size > o.maxKB * 1024 && guard < 8 && mime !== 'image/png') {
      guard++; q = Math.max(0.1, q - 0.12);
      blob = await new Promise(function (res) { c.toBlob(res, mime, q); });
    }
    return blob;
  }

  async function runAll() {
    if (!state.items.length || !compress) return;
    clearTimeout(state.autoTimer);
    var token = ++state.runToken;
    var o = snapshotOpts();
    state.running = true;
    updateRunUI();

    state.items.forEach(function (it) {
      if (it.resultUrl) { URL.revokeObjectURL(it.resultUrl); it.resultUrl = ''; }
      it.status = 'idle'; it.progress = 0; it.error = ''; it.result = null; it.resultSize = 0;
    });
    refreshAll();

    var doneCount = 0, failCount = 0;
    for (var i = 0; i < state.items.length; i++) {
      if (token !== state.runToken) return;
      var item = state.items[i];
      if (!item) continue;
      item.status = 'working'; item.progress = 0;
      refreshItem(item);
      try {
        var r = await compressOne(item, o, token);
        if (token !== state.runToken) return;
        if (!r) continue;
        item.result = r.blob;
        item.resultUrl = URL.createObjectURL(r.blob);
        item.resultName = r.name; item.resultSize = r.size; item.resultMime = r.mime;
        item.usedOriginal = r.usedOriginal;
        item.note = r.usedOriginal ? '원본이 더 작아 그대로 유지' : '';
        item.status = 'done'; item.progress = 100;
        doneCount++;
      } catch (err) {
        if (token !== state.runToken) return;
        item.status = 'error';
        item.error = (err && err.message ? err.message : String(err || '압축 실패'));
        failCount++;
      }
      refreshItem(item);
      updateSummaries();
    }
    if (token !== state.runToken) return;
    state.running = false;
    updateRunUI();
    refreshAll();
    updateSummaries();
    if (failCount && !doneCount) toast('압축하지 못했어요: ' + (state.items[0] && state.items[0].error ? state.items[0].error : '지원하지 않는 이미지'), 4200);
    else if (failCount) toast(doneCount + '장 완료 · ' + failCount + '장은 압축하지 못했어요.');
    else if (doneCount) toast(doneCount + '장 압축 완료 · 전체 ' + els.sumSaved.textContent + ' 절감');
  }

  function updateRunUI() {
    var n = state.items.length;
    if (state.running) {
      els.runState.innerHTML = '<b>압축 중…</b> 이미지를 하나씩 처리하고 있어요.';
    } else if (n) {
      els.runState.innerHTML = '<b>' + n + '장 준비됨.</b> 설정을 바꾸면 새 설정으로 다시 압축해요.';
    } else {
      els.runState.innerHTML = '<b>이미지를 담으면</b> 위 설정으로 바로 압축을 시작해요.';
    }
    els.btnRun.disabled = state.running || !n;
    updateSummaries();
  }

  /* ───────── 목록 렌더 ───────── */
  function savingsPct(orig, now) {
    if (!orig) return 0;
    return Math.round((1 - now / orig) * 100);
  }

  function renderItem(item) {
    var li = document.createElement('li');
    li.className = 'img-item is-' + item.status;
    li.dataset.id = item.id;

    var img = document.createElement('img');
    img.className = 'img-thumb'; img.src = item.url; img.alt = ''; img.decoding = 'async';
    li.appendChild(img);

    var main = document.createElement('div'); main.className = 'img-main';
    var nm = document.createElement('div'); nm.className = 'img-name'; nm.textContent = item.name; nm.title = item.name;
    var meta = document.createElement('div'); meta.className = 'img-meta';
    var dimTxt = item.w ? (item.w + '×' + item.h + ' · ') : '';
    if (item.status === 'done') {
      var oldS = document.createElement('span'); oldS.className = 'img-old'; oldS.textContent = fmtSize(item.size);
      var ar = document.createElement('span'); ar.className = 'img-arrow'; ar.textContent = '→';
      var newS = document.createElement('span'); newS.className = 'img-new'; newS.textContent = fmtSize(item.resultSize);
      var pct = savingsPct(item.size, item.resultSize);
      var bd = document.createElement('span');
      bd.className = 'badge ' + (pct > 0 ? 'ok' : (pct < 0 ? 'warn' : ''));
      bd.textContent = pct > 0 ? '-' + pct + '%' : (pct < 0 ? '+' + (-pct) + '%' : '0%');
      var tag = document.createElement('span'); tag.className = 'state-tag'; tag.textContent = item.resultMime === 'image/jpeg' ? 'JPG' : item.resultMime.replace('image/', '').toUpperCase();
      meta.appendChild(oldS); meta.appendChild(ar); meta.appendChild(newS); meta.appendChild(bd); meta.appendChild(tag);
      if (item.note) { var nt = document.createElement('span'); nt.className = 'img-dims'; nt.textContent = item.note; meta.appendChild(nt); }
      else if (item.w) { var dm = document.createElement('span'); dm.className = 'img-dims'; dm.textContent = dimTxt.replace(/ · $/, ''); meta.appendChild(dm); }
    } else if (item.status === 'working') {
      var t0 = document.createElement('span'); t0.textContent = fmtSize(item.size) + ' → 압축 중… ' + item.progress + '%';
      var tg = document.createElement('span'); tg.className = 'state-tag work'; tg.textContent = '처리 중';
      meta.appendChild(t0); meta.appendChild(tg);
    } else if (item.status === 'error') {
      var t1 = document.createElement('span'); t1.textContent = fmtSize(item.size);
      var te = document.createElement('span'); te.className = 'state-tag err'; te.textContent = '실패';
      var er = document.createElement('span'); er.className = 'img-dims'; er.textContent = item.error.slice(0, 60);
      meta.appendChild(t1); meta.appendChild(te); meta.appendChild(er);
    } else {
      var t2 = document.createElement('span'); t2.textContent = fmtSize(item.size);
      var ti = document.createElement('span'); ti.className = 'state-tag work'; ti.textContent = '대기';
      meta.appendChild(t2); meta.appendChild(ti);
    }
    main.appendChild(nm); main.appendChild(meta);
    li.appendChild(main);

    var side = document.createElement('div'); side.className = 'img-side';
    if (item.status === 'done' && item.resultUrl) {
      var a = document.createElement('a');
      a.className = 'btn primary sm img-dl'; a.href = item.resultUrl; a.download = item.resultName;
      a.setAttribute('aria-label', item.resultName + ' 저장');
      a.appendChild(icon('dl'));
      var sp = document.createElement('span'); sp.textContent = '저장'; a.appendChild(sp);
      side.appendChild(a);
    }
    var x = document.createElement('button');
    x.type = 'button'; x.className = 'img-x'; x.dataset.remove = item.id;
    x.setAttribute('aria-label', item.name + ' 빼기'); x.appendChild(icon('x'));
    side.appendChild(x);
    li.appendChild(side);

    var bar = document.createElement('span'); bar.className = 'img-bar'; bar.setAttribute('aria-hidden', 'true');
    var fill = document.createElement('i');
    fill.style.width = (item.status === 'done' ? 100 : item.status === 'working' ? item.progress : 0) + '%';
    bar.appendChild(fill); li.appendChild(bar);
    return li;
  }

  function renderList() {
    els.imgList.innerHTML = '';
    state.items.forEach(function (item) { els.imgList.appendChild(renderItem(item)); });
    els.resultsEmpty.hidden = state.items.length > 0;
  }

  function refreshItem(item) {
    var old = els.imgList.querySelector('[data-id="' + item.id + '"]');
    if (!old) return;
    var fresh = renderItem(item);
    els.imgList.replaceChild(fresh, old);
  }
  function refreshAll() { renderList(); updateSummaries(); }

  function updateSummaries() {
    var done = state.items.filter(function (i) { return i.status === 'done'; });
    var orig = done.reduce(function (s, i) { return s + i.size; }, 0);
    var now = done.reduce(function (s, i) { return s + i.resultSize; }, 0);
    els.sumOrig.textContent = fmtSize(orig);
    els.sumNew.textContent = fmtSize(now);
    var pct = orig > 0 ? Math.round((1 - now / orig) * 100) : 0;
    els.sumSaved.textContent = (state.items.length && orig > 0) ? (pct >= 0 ? pct + '%' : '+' + (-pct) + '%') : '0%';
    els.sumCount.textContent = state.running ? (done.length + '/' + state.items.length + '장') : (state.items.length + '장');
    var zipOk = done.length > 0 && !state.running;
    els.btnZip.disabled = !zipOk;
    els.handZip.disabled = !zipOk;
    els.btnClear.disabled = !state.items.length;
  }

  /* ───────── ZIP (store 방식 · 외부 라이브러리 없음) ───────── */
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(u8) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function dosDateTime(d) {
    var time = (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2);
    var date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    return { time: time, date: date };
  }
  function buildZip(entries) {
    var parts = [], central = [], offset = 0;
    var dt = dosDateTime(new Date());
    var enc = new TextEncoder();
    entries.forEach(function (e) {
      var nameBytes = enc.encode(e.name);
      var data = e.data;
      var crc = crc32(data);
      var local = new Uint8Array(30 + nameBytes.length);
      var lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, dt.time, true);
      lv.setUint16(12, dt.date, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      local.set(nameBytes, 30);
      parts.push(local, data);

      var cen = new Uint8Array(46 + nameBytes.length);
      var cv = new DataView(cen.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dt.time, true);
      cv.setUint16(14, dt.date, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint32(42, offset, true);
      cen.set(nameBytes, 46);
      central.push(cen);
      offset += local.length + data.length;
    });
    var centralSize = central.reduce(function (s, c) { return s + c.length; }, 0);
    var eocd = new Uint8Array(22);
    var ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [eocd]), { type: 'application/zip' });
  }

  async function downloadZip() {
    var done = state.items.filter(function (i) { return i.status === 'done' && i.result; });
    if (!done.length || state.running) return;
    try {
      var used = {};
      var entries = [];
      for (var i = 0; i < done.length; i++) {
        var it = done[i];
        var nm = it.resultName;
        if (used[nm]) {
          var dot = nm.lastIndexOf('.');
          nm = nm.slice(0, dot) + '-' + (used[nm] + 1) + nm.slice(dot);
        }
        used[it.resultName] = (used[it.resultName] || 1) + 1;
        var buf = await it.result.arrayBuffer();
        entries.push({ name: nm, data: new Uint8Array(buf) });
      }
      var zip = buildZip(entries);
      var url = URL.createObjectURL(zip);
      var a = document.createElement('a');
      a.href = url; a.download = 'image-squish-' + stamp() + '.zip';
      a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 4000);
      toast(done.length + '장을 ZIP 하나로 묶었어요 · ' + fmtSize(zip.size));
    } catch (e) {
      toast('ZIP을 만들지 못했어요: ' + (e && e.message ? e.message : e));
    }
  }

  /* ───────── 이벤트 ───────── */
  els.fileInput.addEventListener('change', function () {
    var files = els.fileInput.files;
    addFiles(files);
    els.fileInput.value = '';
  });
  els.btnSample.addEventListener('click', addSamples);
  els.btnZip.addEventListener('click', downloadZip);
  els.handZip.addEventListener('click', downloadZip);
  els.handAdd.addEventListener('click', function () { els.fileInput.click(); });
  els.btnClear.addEventListener('click', function () {
    state.runToken++;
    state.running = false;
    clearTimeout(state.autoTimer);
    state.items.forEach(function (it) {
      if (it.url) URL.revokeObjectURL(it.url);
      if (it.resultUrl) URL.revokeObjectURL(it.resultUrl);
    });
    state.items = [];
    refreshAll();
    updateRunUI();
    toast('목록을 비웠어요.');
  });

  els.imgList.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-remove]');
    if (!btn) return;
    var id = btn.getAttribute('data-remove');
    var idx = -1;
    for (var i = 0; i < state.items.length; i++) if (state.items[i].id === id) { idx = i; break; }
    if (idx < 0) return;
    var it = state.items[idx];
    if (it.url) URL.revokeObjectURL(it.url);
    if (it.resultUrl) URL.revokeObjectURL(it.resultUrl);
    state.items.splice(idx, 1);
    if (state.running) { state.runToken++; state.running = false; }
    refreshAll();
    updateRunUI();
    if (state.items.length) scheduleRun(200);
  });

  ['dragenter', 'dragover'].forEach(function (ev) {
    els.dropzone.addEventListener(ev, function (e) { e.preventDefault(); els.dropzone.classList.add('is-over'); });
  });
  ['dragleave', 'dragend'].forEach(function (ev) {
    els.dropzone.addEventListener(ev, function (e) { e.preventDefault(); els.dropzone.classList.remove('is-over'); });
  });
  els.dropzone.addEventListener('drop', function (e) {
    e.preventDefault();
    els.dropzone.classList.remove('is-over');
    if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
  });
  window.addEventListener('dragover', function (e) { e.preventDefault(); });
  window.addEventListener('drop', function (e) { e.preventDefault(); });
  document.addEventListener('paste', function (e) {
    var items = (e.clipboardData && e.clipboardData.items) || [];
    var files = [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].kind === 'file') {
        var f = items[i].getAsFile();
        if (f) files.push(f);
      }
    }
    if (files.length) { e.preventDefault(); addFiles(files); }
  });

  /* ───────── 공유 ───────── */
  async function copyText(text) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; } } catch (e) {}
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      ta.remove(); return ok;
    } catch (e2) { return false; }
  }
  els.btnShare.addEventListener('click', async function () {
    var url = location.href;
    if (navigator.share) {
      try { await navigator.share({ title: '이미지 스퀴시 — 일괄 이미지 압축·변환', text: '서버 업로드 없이 브라우저에서 사진 용량 줄이기', url: url }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    var ok = await copyText(url);
    toast(ok ? '주소를 복사했어요. 붙여넣기로 공유해 보세요!' : '주소를 복사하지 못했어요: ' + url);
  });

  /* ───────── 시작 ───────── */
  updateOptLabels();
  updateRunUI();
  renderList();
  if (!compress) toast('압축 엔진(browser-image-compression)을 불러오지 못했어요. 새로고침해 주세요.');
})();
