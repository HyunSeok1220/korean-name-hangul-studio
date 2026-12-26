/* K-Life Free Sticker & Icon Pack — showcase page logic (no dependencies) */
(function () {
  "use strict";
  var ITEMS = Array.isArray(window.STICKERS) ? window.STICKERS : [];
  var grid = document.getElementById("grid");
  var chipsEl = document.getElementById("chips");
  var countEl = document.getElementById("count");
  var toastEl = document.getElementById("toast");
  var lb = document.getElementById("lightbox");
  var lbImg = document.getElementById("lbImg");
  var lbTitle = document.getElementById("lbTitle");
  var lbSub = document.getElementById("lbSub");
  var lbDesc = document.getElementById("lbDesc");
  var lbPng = document.getElementById("lbPng");
  var lbSvg = document.getElementById("lbSvg");
  var lbBoard = document.getElementById("lbBoard");
  var boardToggle = document.getElementById("boardToggle");
  var boardToggleLabel = document.getElementById("boardToggleLabel");
  var toastTimer = null;
  var state = { cat: "all", checker: true };

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2200);
  }

  function fileBase(it) { return "k-life-sticker-" + it.slug; }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function categories() {
    var order = ["all"];
    ITEMS.forEach(function (it) { if (order.indexOf(it.cat) === -1) order.push(it.cat); });
    return order.map(function (key) {
      if (key === "all") return { key: "all", label: "전체", n: ITEMS.length };
      var first = ITEMS.filter(function (it) { return it.cat === key; })[0];
      return {
        key: key, label: first.catKo,
        n: ITEMS.filter(function (it) { return it.cat === key; }).length
      };
    });
  }

  function renderChips() {
    chipsEl.innerHTML = "";
    categories().forEach(function (c) {
      var b = el("button", "chip", c.label + " " + c.n);
      b.type = "button";
      b.setAttribute("aria-pressed", state.cat === c.key ? "true" : "false");
      b.dataset.cat = c.key;
      b.addEventListener("click", function () {
        state.cat = c.key;
        Array.prototype.forEach.call(chipsEl.children, function (x) {
          x.setAttribute("aria-pressed", x.dataset.cat === state.cat ? "true" : "false");
        });
        renderGrid();
      });
      chipsEl.appendChild(b);
    });
  }

  function card(it) {
    var art = el("article", "card");
    art.dataset.cat = it.cat;

    var board = el("button", "board" + (state.checker ? " checker" : ""));
    board.type = "button";
    board.setAttribute("aria-label", it.ko + " 크게 보기");
    var img = document.createElement("img");
    img.src = it.thumb;
    img.alt = it.ko + " 스티커 미리보기";
    img.width = 384; img.height = 384; img.loading = "lazy"; img.decoding = "async";
    board.appendChild(img);
    board.addEventListener("click", function () { openLightbox(it); });
    art.appendChild(board);

    var meta = el("div", "card-meta");
    meta.appendChild(el("span", "card-no", "NO. " + String(it.id).padStart(2, "0") + " · " + it.catKo));
    meta.appendChild(el("h2", "card-ko", it.ko));
    meta.appendChild(el("p", "card-en", it.en));
    art.appendChild(meta);

    var row = el("div", "dl-row");
    var png = el("a", "dl png");
    png.href = it.png;
    png.setAttribute("download", fileBase(it) + ".png");
    png.setAttribute("aria-label", it.ko + " 투명 PNG 1024 내려받기");
    png.innerHTML = 'PNG <small>1024</small>';
    var svg = el("a", "dl");
    svg.href = it.svg;
    svg.setAttribute("download", fileBase(it) + ".svg");
    svg.setAttribute("aria-label", it.ko + " SVG 벡터 내려받기");
    svg.textContent = "SVG";
    row.appendChild(png);
    row.appendChild(svg);
    art.appendChild(row);
    return art;
  }

  function renderGrid() {
    var list = ITEMS.filter(function (it) { return state.cat === "all" || it.cat === state.cat; });
    grid.innerHTML = "";
    list.forEach(function (it) { grid.appendChild(card(it)); });
    countEl.textContent = state.cat === "all"
      ? "스티커 " + list.length + "종 · PNG 1024px + SVG"
      : list[0].catKo + " 스티커 " + list.length + "종";
  }

  function openLightbox(it) {
    lbTitle.textContent = it.ko;
    lbSub.textContent = "NO. " + String(it.id).padStart(2, "0") + " · " + it.en;
    lbDesc.textContent = it.note;
    lbImg.src = it.png;
    lbImg.alt = it.ko + " 스티커 크게 보기";
    lbPng.href = it.png;
    lbPng.setAttribute("download", fileBase(it) + ".png");
    lbSvg.href = it.svg;
    lbSvg.setAttribute("download", fileBase(it) + ".svg");
    lbBoard.className = "lb-board" + (state.checker ? " checker" : "");
    if (typeof lb.showModal === "function") lb.showModal(); else lb.setAttribute("open", "");
  }

  document.getElementById("lbClose").addEventListener("click", function () { lb.close(); });
  lb.addEventListener("click", function (e) { if (e.target === lb) lb.close(); });

  function setChecker(on) {
    state.checker = on;
    boardToggle.setAttribute("aria-pressed", on ? "true" : "false");
    boardToggleLabel.textContent = on ? "체크 배경으로 보기" : "종이 배경으로 보기";
    Array.prototype.forEach.call(document.querySelectorAll(".board"), function (b) {
      b.classList.toggle("checker", on);
    });
    lbBoard.classList.toggle("checker", on);
  }
  boardToggle.addEventListener("click", function () { setChecker(!state.checker); });

  function share() {
    var data = {
      title: "K-라이프 무료 스티커 20종",
      text: "다이어리·카페 꾸미기에 바로 쓰는 무료 스티커 20종 (투명 PNG 1024 + SVG)",
      url: location.href.split("#")[0]
    };
    if (navigator.share) {
      navigator.share(data).then(function () { toast("공유 창을 열었어요"); })
        .catch(function (err) {
          if (err && err.name === "AbortError") return;
          copyLink(data.url);
        });
    } else {
      copyLink(data.url);
    }
  }

  function copyLink(text) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      toast(ok ? "링크를 복사했어요" : "주소창의 링크를 복사해 주세요");
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast("링크를 복사했어요"); }, fallback);
    } else { fallback(); }
  }

  document.getElementById("shareTop").addEventListener("click", share);
  document.getElementById("shareBottom").addEventListener("click", share);

  renderChips();
  renderGrid();
  setChecker(true);
})();
