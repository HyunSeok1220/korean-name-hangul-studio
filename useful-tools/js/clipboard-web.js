/* 유용한 도구 허브 — 웹 브라우저용 클립보드 구현 (navigator.clipboard.writeText → UT.safeCopy)
 * 피클 미니앱 빌드에는 이 파일을 넣지 않습니다: 미니앱 웹뷰는 navigator.clipboard 를 지원하지 않아
 * app.js 가 탭 처리 안에서 execCommand('copy') → 선택 가능 텍스트 시트 폴백을 바로 사용합니다. */
(function () {
  "use strict";
  if (window.UT_MINI) return;
  if (!window.UT) return;
  window.UT.safeCopy = async function (text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) {}
    return false;
  };
})();
