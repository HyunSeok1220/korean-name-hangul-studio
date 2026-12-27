/*! PDF 스튜디오 — 100% 브라우저 로컬 PDF 합치기·분할·회전·추출 (pdf-lib, MIT) */
(function () {
  'use strict';

  var PDFLib = window.PDFLib;
  var $ = function (sel) { return document.querySelector(sel); };

  var els = {
    dropzone: $('#dropzone'), fileInput: $('#fileInput'), btnSample: $('#btnSample'),
    queueSec: $('#queueSec'), fileList: $('#fileList'), editorWrap: $('#editorWrap'),
    editorTitle: $('#editorTitle'), editorCount: $('#editorCount'), pageGrid: $('#pageGrid'),
    btnSelectAll: $('#btnSelectAll'), btnSelectNone: $('#btnSelectNone'), btnRotReset: $('#btnRotReset'),
    btnExtract: $('#btnExtract'), btnSplit: $('#btnSplit'),
    btnMerge: $('#btnMerge'), mergeBtnLabel: $('#mergeBtnLabel'), mergeBig: $('#mergeBig'), mergeSmall: $('#mergeSmall'),
    resultsHead: $('#resultsHead'), resultsList: $('#resultsList'), resultsEmpty: $('#resultsEmpty'),
    resultsCount: $('#resultsCount'), btnClearResults: $('#btnClearResults'),
    toast: $('#toast'), btnShare: $('#btnShare'), handAdd: $('#handAdd'), handMerge: $('#handMerge')
  };

  var state = { seq: 0, files: [], activeId: null, results: [], busy: false, toastTimer: 0 };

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
  function stripExt(name) { return String(name).replace(/\.pdf$/i, ''); }
  function safeBase(name) { return stripExt(name).replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, ' ').trim().slice(0, 60) || 'document'; }
  function toast(msg, ms) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () { els.toast.classList.remove('show'); }, ms || 3200);
  }
  function activeFile() {
    for (var i = 0; i < state.files.length; i++) if (state.files[i].id === state.activeId) return state.files[i];
    return null;
  }
  function icon(kind) {
    var paths = {
      up: '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
      down: '<path d="M12 5v14"/><path d="m6 13 6 6 6-6"/>',
      x: '<path d="M6 6l12 12M18 6 6 18"/>',
      check: '<path d="m5 12 4.5 4.5L19 7"/>',
      rot: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 4v5h-5"/>',
      file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
      dl: '<path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/>'
    };
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2.2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = paths[kind] || '';
    return svg;
  }

  /* ───────── 파일 담기 ───────── */
  function registerDoc(name, bytes, doc) {
    var pageCount = doc.getPageCount();
    if (!pageCount) throw new Error('페이지가 없어요');
    state.files.push({
      id: 'f' + (++state.seq), name: name, size: bytes.length, bytes: bytes, doc: doc,
      pageCount: pageCount,
      rotations: new Array(pageCount).fill(0),
      selected: new Array(pageCount).fill(false)
    });
  }

  async function addFiles(fileList) {
    if (!PDFLib) { toast('PDF 엔진을 불러오지 못했어요. 연결을 확인하고 새로고침해 주세요.'); return; }
    var all = Array.prototype.slice.call(fileList || []);
    if (!all.length) return;
    var added = 0, skipped = 0;
    for (var i = 0; i < all.length; i++) {
      var f = all[i];
      var isPdf = /\.pdf$/i.test(f.name) || f.type === 'application/pdf';
      if (!isPdf) { skipped++; continue; }
      try {
        var buf = new Uint8Array(await f.arrayBuffer());
        if (buf.length < 5 || String.fromCharCode(buf[0], buf[1], buf[2], buf[3], buf[4]) !== '%PDF-') {
          toast('‘' + f.name + '’ 은(는) 올바른 PDF가 아니에요.');
          continue;
        }
        var doc = null;
        try { doc = await PDFLib.PDFDocument.load(buf, { updateMetadata: false }); }
        catch (e1) { doc = null; }
        if (!doc) { toast('‘' + f.name + '’ 을(를) 열 수 없어요. 비밀번호가 걸렸거나 손상된 PDF예요.'); continue; }
        registerDoc(f.name, buf, doc);
        added++;
      } catch (err) {
        toast('‘' + f.name + '’ 을(를) 읽지 못했어요: ' + (err && err.message ? err.message : err));
      }
    }
    if (!state.activeId && state.files.length) state.activeId = state.files[0].id;
    if (skipped) toast('PDF가 아닌 파일 ' + skipped + '개는 건너뛰었어요.');
    if (added) toast('PDF ' + added + '개를 담았어요. 파일을 눌러 페이지를 편집해 보세요.');
    render();
  }

  async function addSamples() {
    if (!PDFLib) { toast('PDF 엔진을 불러오지 못했어요.'); return; }
    try {
      var specs = [
        { name: '샘플-A.pdf', pages: 2, title: 'Sample A', color: [0.76, 0.25, 0.16], tab: '계약서 · 2쪽' },
        { name: '샘플-B.pdf', pages: 3, title: 'Sample B', color: [0.10, 0.36, 0.33], tab: '회의자료 · 3쪽' }
      ];
      for (var s = 0; s < specs.length; s++) {
        var sp = specs[s];
        var doc = await PDFLib.PDFDocument.create();
        var fontB = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
        var fontR = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
        for (var p = 0; p < sp.pages; p++) {
          var page = doc.addPage([595.28, 841.89]);
          page.drawRectangle({ x: 0, y: 841.89 - 150, width: 595.28, height: 150, color: PDFLib.rgb(sp.color[0], sp.color[1], sp.color[2]) });
          page.drawText('PDF STUDIO · SAMPLE', { x: 46, y: 841.89 - 70, size: 13, font: fontR, color: PDFLib.rgb(1, 1, 1), opacity: 0.85 });
          page.drawText(sp.title, { x: 46, y: 841.89 - 118, size: 36, font: fontB, color: PDFLib.rgb(1, 1, 1) });
          page.drawText('Page ' + (p + 1) + ' / ' + sp.pages, { x: 46, y: 560, size: 46, font: fontB, color: PDFLib.rgb(0.13, 0.12, 0.1) });
          page.drawText('Made locally in your browser by PDF Studio — no upload, no server.', { x: 46, y: 520, size: 11, font: fontR, color: PDFLib.rgb(0.35, 0.33, 0.29) });
          for (var l = 0; l < 6; l++) {
            page.drawRectangle({ x: 46, y: 440 - l * 34, width: l % 3 === 2 ? 280 : 500, height: 10, radius: 5, color: PDFLib.rgb(0.9, 0.88, 0.83) });
          }
          page.drawText('p.' + (p + 1), { x: 540, y: 34, size: 10, font: fontR, color: PDFLib.rgb(0.5, 0.47, 0.42) });
        }
        var bytes = await doc.save();
        registerDoc(sp.name, bytes, doc);
      }
      if (!state.activeId) state.activeId = state.files[0].id;
      toast('샘플 PDF 2개(2쪽 + 3쪽)를 담았어요.');
      render();
    } catch (err) {
      toast('샘플을 만들지 못했어요: ' + (err && err.message ? err.message : err));
    }
  }

  /* ───────── 렌더: 파일 큐 ───────── */
  function renderQueue() {
    els.fileList.innerHTML = '';
    state.files.forEach(function (f, idx) {
      var li = document.createElement('li');
      li.className = 'q-item' + (f.id === state.activeId ? ' is-active' : '');
      li.dataset.id = f.id;

      var no = document.createElement('span');
      no.className = 'q-no'; no.textContent = String(idx + 1);
      li.appendChild(no);

      var ico = document.createElement('span');
      ico.className = 'q-ico'; ico.textContent = 'PDF'; ico.setAttribute('aria-hidden', 'true');
      li.appendChild(ico);

      var main = document.createElement('button');
      main.type = 'button'; main.className = 'q-main'; main.dataset.act = 'edit';
      main.setAttribute('aria-pressed', f.id === state.activeId ? 'true' : 'false');
      main.setAttribute('aria-label', f.name + ' 페이지 편집 ' + (f.id === state.activeId ? '닫기' : '열기'));
      var nm = document.createElement('span'); nm.className = 'q-name'; nm.textContent = f.name; nm.title = f.name;
      var meta = document.createElement('span'); meta.className = 'q-meta';
      meta.textContent = f.pageCount + '페이지 · ' + fmtSize(f.size) + ' · ';
      var cue = document.createElement('span'); cue.className = 'edit-cue';
      cue.textContent = f.id === state.activeId ? '편집 중' : '페이지 편집';
      meta.appendChild(cue);
      main.appendChild(nm); main.appendChild(meta);
      li.appendChild(main);

      var act = document.createElement('div'); act.className = 'q-act';
      var up = document.createElement('button');
      up.type = 'button'; up.className = 'q-btn'; up.dataset.act = 'up'; up.disabled = idx === 0;
      up.setAttribute('aria-label', '위로 옮기기'); up.appendChild(icon('up'));
      var dn = document.createElement('button');
      dn.type = 'button'; dn.className = 'q-btn'; dn.dataset.act = 'down'; dn.disabled = idx === state.files.length - 1;
      dn.setAttribute('aria-label', '아래로 옮기기'); dn.appendChild(icon('down'));
      var rm = document.createElement('button');
      rm.type = 'button'; rm.className = 'q-btn remove'; rm.dataset.act = 'remove';
      rm.setAttribute('aria-label', '파일 빼기'); rm.appendChild(icon('x'));
      act.appendChild(up); act.appendChild(dn); act.appendChild(rm);
      li.appendChild(act);

      els.fileList.appendChild(li);
    });
    els.queueSec.hidden = state.files.length === 0;
  }

  /* ───────── 렌더: 페이지 편집기 ───────── */
  function paperTransform(deg) {
    if (deg === 90 || deg === 270) return 'rotate(' + deg + 'deg) scale(0.78)';
    if (deg === 180) return 'rotate(180deg) scale(0.92)';
    return 'none';
  }

  function renderEditor() {
    var f = activeFile();
    if (!f) { els.editorWrap.hidden = true; return; }
    els.editorWrap.hidden = false;
    els.editorTitle.textContent = f.name;
    els.editorTitle.title = f.name;
    els.pageGrid.innerHTML = '';
    f.rotations.forEach(function (rot, i) {
      var tile = document.createElement('div');
      tile.className = 'pg-tile' + (f.selected[i] ? ' is-sel' : '');
      tile.dataset.idx = String(i);

      var pick = document.createElement('label');
      pick.className = 'pg-pick';
      var cb = document.createElement('input');
      cb.type = 'checkbox'; cb.checked = !!f.selected[i]; cb.dataset.idx = String(i);
      cb.setAttribute('aria-label', (i + 1) + '페이지 선택');
      var chk = document.createElement('span'); chk.className = 'pg-check'; chk.appendChild(icon('check'));
      var wrap = document.createElement('span'); wrap.className = 'pg-paper-wrap';
      var paper = document.createElement('span'); paper.className = 'pg-paper';
      paper.style.transform = paperTransform(rot);
      var num = document.createElement('span'); num.className = 'pg-no'; num.textContent = String(i + 1);
      paper.appendChild(num);
      wrap.appendChild(paper);
      if (rot) {
        var deg = document.createElement('span'); deg.className = 'pg-deg'; deg.textContent = rot + '°';
        wrap.appendChild(deg);
      }
      pick.appendChild(cb); pick.appendChild(chk); pick.appendChild(wrap);
      tile.appendChild(pick);

      var rb = document.createElement('button');
      rb.type = 'button'; rb.className = 'pg-rot'; rb.dataset.rot = String(i);
      rb.setAttribute('aria-label', (i + 1) + '페이지 시계 방향 90도 회전 (현재 ' + rot + '도)');
      rb.appendChild(icon('rot'));
      var lbl = document.createElement('span'); lbl.textContent = '90° 회전';
      rb.appendChild(lbl);
      tile.appendChild(rb);
      els.pageGrid.appendChild(tile);
    });
    updateEditorSummary();
  }

  function updateEditorSummary() {
    var f = activeFile();
    if (!f) return;
    var selCount = f.selected.filter(Boolean).length;
    els.editorCount.textContent = f.pageCount + '페이지 · ' + selCount + '장 선택';
    els.btnExtract.disabled = selCount === 0 || state.busy;
    els.btnExtract.textContent = selCount ? '선택 페이지 추출 (' + selCount + '장)' : '선택 페이지 추출';
    els.btnRotReset.disabled = !f.rotations.some(function (r) { return r; }) || state.busy;
  }

  function updateMergeUI() {
    var total = state.files.reduce(function (s, f) { return s + f.pageCount; }, 0);
    var bytes = state.files.reduce(function (s, f) { return s + f.size; }, 0);
    if (!state.files.length) {
      els.mergeBig.textContent = '파일을 담아 주세요';
      els.mergeSmall.textContent = '파일을 담으면 합칠 페이지 수가 여기에 표시돼요.';
    } else {
      els.mergeBig.innerHTML = '';
      els.mergeBig.appendChild(document.createTextNode(state.files.length + '개 파일 · '));
      var em = document.createElement('em'); em.textContent = total + '페이지';
      els.mergeBig.appendChild(em);
      els.mergeSmall.textContent = '위에서부터 이 순서로 합쳐요 · 원본 약 ' + fmtSize(bytes);
    }
    var dis = state.files.length === 0 || state.busy;
    els.btnMerge.disabled = dis;
    els.handMerge.disabled = dis;
    els.mergeBtnLabel.textContent = state.busy ? '만드는 중…' : '합치기 → PDF 저장';
  }

  /* ───────── 렌더: 결과 ───────── */
  function renderResults() {
    els.resultsList.innerHTML = '';
    state.results.forEach(function (r) {
      var li = document.createElement('li'); li.className = 'res-item';
      var ic = document.createElement('span'); ic.className = 'res-ico'; ic.appendChild(icon('file'));
      var main = document.createElement('div'); main.className = 'res-main';
      var nm = document.createElement('div'); nm.className = 'res-name'; nm.textContent = r.name; nm.title = r.name;
      var mt = document.createElement('div'); mt.className = 'res-meta';
      mt.textContent = r.pages + '페이지 · ' + fmtSize(r.size) + (r.note ? ' · ' + r.note : '');
      main.appendChild(nm); main.appendChild(mt);
      var a = document.createElement('a');
      a.className = 'btn primary sm'; a.href = r.url; a.download = r.name;
      a.setAttribute('aria-label', r.name + ' 저장');
      a.appendChild(icon('dl'));
      var sp = document.createElement('span'); sp.textContent = '저장';
      a.appendChild(sp);
      li.appendChild(ic); li.appendChild(main); li.appendChild(a);
      els.resultsList.appendChild(li);
    });
    var n = state.results.length;
    els.resultsHead.hidden = n === 0;
    els.resultsEmpty.hidden = n > 0;
    els.resultsCount.textContent = n ? '(' + n + ')' : '';
  }

  function addResult(name, bytes, pages, autoDownload, note) {
    var blob = new Blob([bytes], { type: 'application/pdf' });
    var url = URL.createObjectURL(blob);
    var r = { id: 'r' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), name: name, size: bytes.length, pages: pages, url: url, note: note || '' };
    state.results.unshift(r);
    renderResults();
    if (autoDownload) triggerDownload(url, name);
    return r;
  }

  function triggerDownload(url, name) {
    var a = document.createElement('a');
    a.href = url; a.download = name; a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { a.remove(); }, 1200);
  }

  function clearResults() {
    state.results.forEach(function (r) { URL.revokeObjectURL(r.url); });
    state.results = [];
    renderResults();
    toast('결과 목록을 비웠어요.');
  }

  /* ───────── 렌더 통합 ───────── */
  function render() {
    renderQueue();
    renderEditor();
    updateMergeUI();
    renderResults();
  }

  function setBusy(b) {
    state.busy = b;
    updateMergeUI();
    updateEditorSummary();
    if (activeFile()) { els.btnSplit.disabled = b; }
    els.btnSelectAll.disabled = b; els.btnSelectNone.disabled = b;
  }

  /* ───────── 핵심: 복사 + 회전 적용 ───────── */
  async function buildPdf(sources) {
    var out = await PDFLib.PDFDocument.create();
    out.setProducer('PDF Studio (pdf-lib)');
    out.setCreator('PDF Studio — korean-name-hangul-studio/pdf-studio');
    out.setCreationDate(new Date());
    out.setModificationDate(new Date());
    for (var s = 0; s < sources.length; s++) {
      var file = sources[s].file;
      var indices = sources[s].indices;
      if (!indices.length) continue;
      var copied = await out.copyPages(file.doc, indices);
      for (var k = 0; k < copied.length; k++) {
        var page = copied[k];
        var idx = indices[k];
        var base = 0;
        try { base = page.getRotation().angle || 0; } catch (e) { base = 0; }
        var delta = file.rotations[idx] || 0;
        if (delta) {
          var next = (((base + delta) % 360) + 360) % 360;
          page.setRotation(PDFLib.degrees(next));
        }
        out.addPage(page);
      }
    }
    return out;
  }

  async function doMerge() {
    if (state.busy || !state.files.length) return;
    setBusy(true);
    try {
      var t0 = performance.now();
      var sources = state.files.map(function (f) { return { file: f, indices: f.doc.getPageIndices() }; });
      var out = await buildPdf(sources);
      var pages = out.getPageCount();
      var bytes = await out.save();
      var name = 'merged-' + stamp() + '.pdf';
      addResult(name, bytes, pages, true);
      toast(pages + '페이지 PDF 완성 · ' + fmtSize(bytes.length) + ' · ' + Math.round(performance.now() - t0) + 'ms');
      if (window.innerWidth <= 760) {
        setTimeout(function () { els.resultsList.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 60);
      }
    } catch (err) {
      toast('합치지 못했어요: ' + (err && err.message ? err.message : err));
    }
    setBusy(false);
  }

  async function doExtract() {
    var f = activeFile();
    if (!f || state.busy) return;
    var indices = [];
    f.selected.forEach(function (s, i) { if (s) indices.push(i); });
    if (!indices.length) { toast('먼저 추출할 페이지를 골라 주세요.'); return; }
    setBusy(true);
    try {
      var out = await buildPdf([{ file: f, indices: indices }]);
      var bytes = await out.save();
      var label = indices.length <= 4 ? indices.map(function (i) { return i + 1; }).join('-') : (indices[0] + 1) + '-' + (indices[indices.length - 1] + 1);
      var name = safeBase(f.name) + '-p' + label + '.pdf';
      addResult(name, bytes, indices.length, true, '추출 ' + indices.length + '장');
      toast(indices.length + '페이지를 추출했어요 · ' + fmtSize(bytes.length));
    } catch (err) {
      toast('추출하지 못했어요: ' + (err && err.message ? err.message : err));
    }
    setBusy(false);
  }

  async function doSplit() {
    var f = activeFile();
    if (!f || state.busy) return;
    setBusy(true);
    try {
      var base = safeBase(f.name);
      var made = 0;
      for (var i = 0; i < f.pageCount; i++) {
        var out = await buildPdf([{ file: f, indices: [i] }]);
        var bytes = await out.save();
        addResult(base + '-p' + (i + 1) + '.pdf', bytes, 1, false, '낱장');
        made++;
      }
      toast(f.pageCount + '개 낱장 PDF를 만들었어요. 아래 목록에서 하나씩 저장하세요.');
      setTimeout(function () { els.resultsList.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, 60);
    } catch (err) {
      toast('분할하지 못했어요: ' + (err && err.message ? err.message : err));
    }
    setBusy(false);
  }

  /* ───────── 이벤트 ───────── */
  els.fileInput.addEventListener('change', function () {
    var files = els.fileInput.files;
    addFiles(files).then(function () { els.fileInput.value = ''; });
  });
  els.btnSample.addEventListener('click', addSamples);
  els.handAdd.addEventListener('click', function () { els.fileInput.click(); });
  els.handMerge.addEventListener('click', doMerge);
  els.btnMerge.addEventListener('click', doMerge);
  els.btnExtract.addEventListener('click', doExtract);
  els.btnSplit.addEventListener('click', doSplit);
  els.btnClearResults.addEventListener('click', clearResults);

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

  els.fileList.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]');
    if (!btn) return;
    var li = btn.closest('.q-item');
    if (!li) return;
    var id = li.dataset.id;
    var idx = -1;
    for (var i = 0; i < state.files.length; i++) if (state.files[i].id === id) { idx = i; break; }
    if (idx < 0) return;
    var act = btn.dataset.act;
    if (act === 'edit') {
      state.activeId = state.activeId === id ? null : id;
      render();
    } else if (act === 'up' && idx > 0) {
      var tmp = state.files[idx - 1]; state.files[idx - 1] = state.files[idx]; state.files[idx] = tmp;
      render();
    } else if (act === 'down' && idx < state.files.length - 1) {
      var tmp2 = state.files[idx + 1]; state.files[idx + 1] = state.files[idx]; state.files[idx] = tmp2;
      render();
    } else if (act === 'remove') {
      state.files.splice(idx, 1);
      if (state.activeId === id) state.activeId = state.files.length ? state.files[Math.min(idx, state.files.length - 1)].id : null;
      render();
      toast('파일을 뺐어요.');
    }
  });

  els.pageGrid.addEventListener('change', function (e) {
    var cb = e.target.closest('input[type="checkbox"]');
    if (!cb) return;
    var f = activeFile(); if (!f) return;
    var i = Number(cb.dataset.idx);
    f.selected[i] = cb.checked;
    var tile = cb.closest('.pg-tile');
    if (tile) tile.classList.toggle('is-sel', cb.checked);
    updateEditorSummary();
  });

  els.pageGrid.addEventListener('click', function (e) {
    var rb = e.target.closest('.pg-rot');
    if (!rb) return;
    var f = activeFile(); if (!f) return;
    var i = Number(rb.dataset.rot);
    f.rotations[i] = (f.rotations[i] + 90) % 360;
    var tile = rb.closest('.pg-tile');
    var wrap = tile.querySelector('.pg-paper-wrap');
    var paper = tile.querySelector('.pg-paper');
    paper.style.transform = paperTransform(f.rotations[i]);
    var deg = wrap.querySelector('.pg-deg');
    if (f.rotations[i]) {
      if (!deg) { deg = document.createElement('span'); deg.className = 'pg-deg'; wrap.appendChild(deg); }
      deg.textContent = f.rotations[i] + '°';
    } else if (deg) { deg.remove(); }
    var lbl = rb.querySelector('span');
    lbl.textContent = '90° 회전';
    rb.setAttribute('aria-label', (i + 1) + '페이지 시계 방향 90도 회전 (현재 ' + f.rotations[i] + '도)');
    updateEditorSummary();
  });

  els.btnSelectAll.addEventListener('click', function () {
    var f = activeFile(); if (!f) return;
    f.selected = f.selected.map(function () { return true; });
    renderEditor();
  });
  els.btnSelectNone.addEventListener('click', function () {
    var f = activeFile(); if (!f) return;
    f.selected = f.selected.map(function () { return false; });
    renderEditor();
  });
  els.btnRotReset.addEventListener('click', function () {
    var f = activeFile(); if (!f) return;
    f.rotations = f.rotations.map(function () { return 0; });
    renderEditor();
    toast('이 파일의 회전을 모두 되돌렸어요.');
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
    var data = { title: 'PDF 스튜디오 — PDF 합치기·분할·회전', text: '서버 업로드 없이 브라우저에서 PDF 정리', url: url };
    if (navigator.share) {
      try { await navigator.share(data); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    var ok = await copyText(url);
    toast(ok ? '주소를 복사했어요. 붙여넣기로 공유해 보세요!' : '주소를 복사하지 못했어요: ' + url);
  });

  window.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !els.btnMerge.disabled) { e.preventDefault(); doMerge(); }
  });

  /* ───────── 시작 ───────── */
  if (!PDFLib) {
    toast('PDF 엔진(pdf-lib)을 불러오지 못했어요. 새로고침해 주세요.');
    els.btnMerge.disabled = true; els.handMerge.disabled = true;
  } else {
    render();
  }
})();
