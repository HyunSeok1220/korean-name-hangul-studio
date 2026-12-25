# ATELIER — AI 비주얼 스튜디오 (B2B 쇼케이스 데모)

- **Live:** https://hyunseok1220.github.io/korean-name-hangul-studio/ai-studio-demo/
- 2027 AI 6대 수익모델 중 **모델 4(AI 광고·상품사진 제작) + 모델 6(B2B AI 유틸리티: 빈방 가상 인테리어)** 를 결합한 무료 포트폴리오·쇼케이스 웹앱입니다.
- **무수익 원칙:** 결제 · 유료 견적 · 사업자번호 · 계좌 · 광고 코드 · 로그인 · 개인정보 수집 0건. 면책 확정 전까지 무료 공개 포트폴리오로만 운영합니다.
- **모든 이미지는 AI로 제작된 데모 샘플입니다.** 실제 고객 의뢰물·실제 상품·공간이 아닌 가상 예시입니다.

## 구성

1. **Case 01 — 소상공인 상품사진 업그레이드**: 수제 마카롱 선물세트 주방 스냅 → 스튜디오 상업 화보 (Before/After 슬라이더)
2. **Case 02 — 공인중개사 빈방 가상 홈스테이징**: 텅 빈 원룸 → 모던 우드 무드 (벽·창·바닥 구조 유지, Before/After 슬라이더)
3. **Case 03 — 숏폼 시네마틱 제품 광고**: 운동화 25초 광고 키 비주얼(Before/After) + 4장면 스토리보드 재생 플레이어 + 카페 음료 확장 콘셉트
4. **함께 쓰면 좋은 무료 AI·웹 도구 (모두툴)**: 하단 투명성 섹션 아래, 이진성(`@leejinseong8`) 님 측 모두툴 무료 가이드 60편(AI 21 · 주식·세금 21 · 생활·사무 18) 메인(`https://modutool-9t8.pages.dev/guides/`)과 Batch 5 신규 딥링크 AI 상품사진 가이드(`https://modutool-9t8.pages.dev/guides/ai-product-photo-guide/`)로 이어지는 새 탭 크로스링크 카드

## 기능

- Before/After 인터랙티브 비교 슬라이더 3종 (터치 좌우 드래그 · 키보드 ← → · Before/After 스냅 버튼)
- 25초 시네마틱 스토리보드 플레이어 (재생/일시정지 · 장면 선택 · 타임코드 · 장면별 카메라·사운드 메모)
- 다크/라이트 에디토리얼 테마 토글 (localStorage 기억)
- 하단 한 손 조작 독(01·02·03·공유) · Web Share / 링크 복사 · 토스트 안내
- 자체 호스팅 폰트(Pretendard · Noto Serif KR, OFL) — 외부 CDN·광고·추적 없음

## 파일

```
ai-studio-demo/
├── index.html
├── styles.css
├── app.js
├── assets/
│   ├── favicon.svg · og-cover.jpg
│   ├── fonts/  (Pretendard, Noto Serif KR, OFL-LICENSE.txt)
│   └── img/    (AI 생성 데모 WebP 11컷)
└── README.md
```

## 검수

- `tests/ai-studio/e2e_test.py` — Playwright 기반 라이브 2회 검수 (데스크톱 1920×1080 · 모바일 375×812 / 390×844): 가로 넘침 · 이미지 HTTP 200 · 슬라이더/스토리보드/테마/공유 버튼 동작 · 콘솔 에러.
