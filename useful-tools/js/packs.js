/* 유용한 도구 허브 — 용도별 5묶음 & 도구별 단독 페이지 메타데이터
 * 허브(app.js) · 단독 페이지/묶음 페이지(standalone.js)가 함께 사용해요. 100% 자체 구현. */
(function () {
  "use strict";

  var BASE = "https://hyunseok1220.github.io/korean-name-hangul-studio/useful-tools/";

  var PACKS = [
    {
      slug: "money-life", no: 1, name: "금융·생활 계산기", en: "MONEY & LIFE", count: 4,
      tagline: "대출·급여·퍼센트·날짜를 한자리에서",
      title: "금융·생활<br><em>계산기</em> 4종",
      lede: "돈과 날짜 계산을 한 묶음으로 모았어요. 대출 상환액, 월급 실수령액, 할인율, 만 나이와 D-Day까지 — 검색도 로그인도 없이 바로 입력해 결과를 확인하세요.",
      tools: ["loan", "pay", "percent", "date"]
    },
    {
      slug: "docs-convert", no: 2, name: "문서·QR·색상 변환", en: "TEXT & FILES", count: 4,
      tagline: "글자수·단위·QR/바코드·색상 대비",
      title: "문서·QR·색상<br><em>변환</em> 4종",
      lede: "문서 작업과 변환을 한 묶음으로 모았어요. 글자수와 바이트, 단위와 온도, QR·바코드 생성, 색상 변환과 WCAG 대비 검사까지 바로 처리하세요.",
      tools: ["textcount", "unit", "qr", "color"]
    },
    {
      slug: "daily-fun", no: 3, name: "생활 편의·추천", en: "DAILY & PLAY", count: 4,
      tagline: "암호·BMI·오늘 뭐 먹지·로또",
      title: "생활 편의·<br><em>추천</em> 4종",
      lede: "매일 소소하게 쓰는 네 가지를 모았어요. 안전한 암호와 UUID, BMI·기초대사량, 오늘 뭐 먹지 메뉴 추천, 로또 번호 조합기예요.",
      tools: ["secret", "bmi", "menu", "lotto"]
    },
    {
      slug: "math-science", no: 4, name: "학생·공부용 수학·과학", en: "MATH & SCIENCE", count: 5,
      tagline: "방정식·분수·도형·화학/물리·통계/확률",
      title: "학생·공부용<br><em>수학·과학</em> 5종",
      lede: "학생과 공부를 위한 다섯 가지 계산기예요. 방정식, 분수와 GCD, 도형 넓이·부피, 기초 화학·물리, 통계·확률을 풀이 과정과 함께 보여 줘요.",
      tools: ["equation", "fraction", "geometry", "science", "stats"]
    },
    {
      slug: "retro-games", no: 5, name: "한 손 레트로 게임", en: "RETRO GAMES", count: 4,
      tagline: "틱택토·스네이크·미로·벽돌깨기",
      title: "한 손<br><em>레트로 게임</em> 4종",
      lede: "한 손으로 즐기는 미니 게임 네 가지예요. 틱택토, 스네이크, 미로 찾기, 벽돌깨기 — 최고 기록은 이 기기에만 저장돼요.",
      tools: ["tictactoe", "snake", "maze", "bricks"]
    }
  ];

  var TOOLS = {
    loan:      { no: 1,  slug: "loan-interest",        pack: "money-life" },
    pay:       { no: 2,  slug: "salary-net",           pack: "money-life" },
    percent:   { no: 3,  slug: "percent-discount",     pack: "money-life" },
    date:      { no: 4,  slug: "date-age",             pack: "money-life" },
    textcount: { no: 5,  slug: "text-counter",         pack: "docs-convert" },
    unit:      { no: 6,  slug: "unit-temp",            pack: "docs-convert" },
    qr:        { no: 7,  slug: "qr-barcode",           pack: "docs-convert" },
    color:     { no: 8,  slug: "color-contrast",       pack: "docs-convert" },
    secret:    { no: 9,  slug: "password-uuid",        pack: "daily-fun" },
    bmi:       { no: 10, slug: "bmi-bmr",              pack: "daily-fun" },
    menu:      { no: 11, slug: "menu-picker",          pack: "daily-fun" },
    lotto:     { no: 12, slug: "lotto-picker",         pack: "daily-fun" },
    equation:  { no: 13, slug: "equations",            pack: "math-science" },
    fraction:  { no: 14, slug: "fractions-gcd",        pack: "math-science" },
    geometry:  { no: 15, slug: "geometry-area-volume", pack: "math-science" },
    science:   { no: 16, slug: "chem-physics",         pack: "math-science" },
    stats:     { no: 17, slug: "stats-probability",    pack: "math-science" },
    tictactoe: { no: 18, slug: "tictactoe",            pack: "retro-games" },
    snake:     { no: 19, slug: "snake",                pack: "retro-games" },
    maze:      { no: 20, slug: "maze",                 pack: "retro-games" },
    bricks:    { no: 21, slug: "bricks",               pack: "retro-games" }
  };

  window.ToolPacks = {
    base: BASE,
    list: PACKS,
    tools: TOOLS,
    bySlug: function (slug) {
      for (var i = 0; i < PACKS.length; i++) if (PACKS[i].slug === slug) return PACKS[i];
      return null;
    },
    packOf: function (toolId) {
      var t = TOOLS[toolId];
      return t ? this.bySlug(t.pack) : null;
    },
    slugOf: function (toolId) { return TOOLS[toolId] ? TOOLS[toolId].slug : toolId; },
    metaOf: function (toolId) {
      return TOOLS[toolId] || { no: 0, slug: toolId, pack: null };
    },
    urlHub: function () { return BASE; },
    urlTool: function (toolId) { return BASE + "tools/" + this.slugOf(toolId) + "/"; },
    urlPack: function (packSlug) { return BASE + "packs/" + packSlug + "/"; }
  };
})();
