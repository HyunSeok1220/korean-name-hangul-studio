# 🧭 사업검증 · 인세수입 & 수익성 시뮬레이터 (biz-validator)

> **근원사고 비즈니스 엔진** — 아이디어를 근원사고 5문·10지표로 검증하고, 인세 자산이 1·6·12개월 뒤 얼마를 벌어주는지 계산하는 100% 로컬 웹앱.

- **라이브**: https://hyunseok1220.github.io/korean-name-hangul-studio/biz-validator/
- **생태계 허브**: https://hyunseok1220.github.io/korean-name-hangul-studio/hub/
- **기획서**: `plans/first-principles-business-engine.md` (워크스페이스 `plans/` 폴더)
- **원칙**: 광고·제휴·로그인·결제·추적 0건 · 외부 요청 0건 · 100% 브라우저 로컬(localStorage)

---

## 1. 무엇을 하는 앱인가

| 탭 | 이름 | 하는 일 |
|---|---|---|
| 01 | **근원사고 사업검증** | 아이디어/트랙 이름·유형을 적고 10개 지표(0~10)를 자기 진단 → 100점·S~D 등급·Go/보완/보물창고 보류 판정, 5문 점수, 병목 2개 처방(30일 실험 포함), 필수 게이트 4개 체크, 결과 카드 복사·공유·Markdown 저장 |
| 02 | **인세수입 시뮬레이터** | 월 유입·성장률·전환율·단가·인세율·자산 수(음원·전자책·템플릿·미니앱·허브)·수익화 시작 시점(면책 전후)을 넣으면 1·6·12개월 월 수익·누적 손익·손익분기점·민감도(전환율 ±30%)를 실시간 계산 (막대 차트 + 12개월 표) |
| 03 | **연계성 로드맵** | `hub/`·`useful-tools/`·`office-toolkit/`·`creator-fee-calculator/`·`agro-margin/` 등 생태계 연결 지도 + 연계성·확장 12단계 체크리스트(이 기기에 저장) |

### 핵심 규칙 (앱과 기획서 동일)

- **10지표** (각 0~10, 합계 100): 근원 문제 · 증거·수요 신호 · 10배 실용성 · 30초 첫 가치 · 0원 오가닉 유입성 · 공유·확산성 · 생태계 연계성 · 확장성·해자 · 인세·반복수입성 · 수익성·단위경제
- **5문**: ① 문제의 뿌리 ② 대체재 대비 10배 실용성 ③ 0원 오가닉 유입 경로 ④ 네트워크·연계성 해자 ⑤ 인세·반복수입 구조 (각 2지표 = 20점)
- **필수 게이트 4**: 법·플랫폼 규정·저작권 위반 없음 / 면책 확정 전 무수익 유지 / 자본 0원·무료 인프라 / 실제 증거 1건+
- **판정**
  - **GO · 즉시 실행**: 종합 75+ **그리고** 근원 문제 6+ · 0원 유입성 6+ · 인세·반복수입 5+ · 게이트 4/4
  - **보완**: 종합 55~74, 또는 75+이지만 핵심 조건·게이트 미달 → 병목 1~2개 30일 실험
  - **보물창고 보류**: 종합 55 미만, 또는 법·규정 게이트 미통과(점수 무관)
- **등급**: S(90+) · A(75+) · B(60+) · C(45+) · D(45 미만)

### 시뮬레이터 수식

- `자산(t) = 현재 자산 합계 + 매월 신규 합계 × (t − 1)`
- `유입(t) = 기초 월 유입 × (1 + 성장률)^(t − 1) + 자산(t) × 자산 1개당 월 유입`
- `유료 건(t) = 유입(t) × 전환율`
- `월 수익(t) = 유료 건(t) × 건당 단가 × 인세율` — 단, `t ≥ 수익화 시작 개월차`일 때만 (그 전은 0원)
- `누적 손익(t) = Σ (월 수익 − 월 고정비)`, **손익분기 = 누적 손익 ≥ 0이 되는 첫 달** (수익화 시작 이후)
- **민감도**: 전환율 −30% / 기본 / +30%일 때의 12개월 누적 수익
- 면책 확정 전에는 `수익화 시작 시점`을 6~9개월차로 두어 **수익 0원·유입·자산만 축적**하는 모습을 확인합니다.

기본 시나리오(가정) 수치: 1개월 ₩576,576 → 6개월 ₩910,323 → 12개월 ₩1,435,191 · 12개월 누적 ₩11,649,521 · 손익분기 1개월(고정비 0원) · 12개월 후 자산 84개.

---

## 2. 이식한 MIT 오픈소스

| 저장소 | 라이선스 / 확인 | 이 앱·기획서에 이식한 것 |
|---|---|---|
| [ferdinandobons/startup-skill](https://github.com/ferdinandobons/startup-skill) ★1,382 · v1.10.0 | MIT © 2026 Ferdinando Bons | 8단계 startup-design, Pre-Flight 3검사, Research Gate(Go/No-Go), Radical Honesty Protocol(증거 라벨·안티패턴·킬 크라이테리아), 2단계 재무모델(Stage A/B), 가정 민감도 ±30%, 스코어카드 → 10지표·4게이트·보물창고 재평가 트리거로 재구현 |
| [initPM/fintech-pricing-packaging-simulator](https://github.com/initPM/fintech-pricing-packaging-simulator) ★17 | MIT © 2026 Adi Shukla | React `useMemo` 실시간(client-side) 가격·패키징 시뮬레이터의 수익·COGS·총이익·총이익률·유효요율·티어 비교 구조 → 바닐라 JS 실시간 인세수입 시뮬레이터로 재구현 |
| [chriswokral/book-royalty-calculator](https://github.com/chriswokral/book-royalty-calculator) | MIT © 2026 Chris Wokral | 인세 구간(escalator)·정산 유보(reserve)·선급 회수(advance recoupment)·공동저자 분배·센트 단위 반올림 개념 → 인세수입 복리 루프와 유보/회수 설계 가이드에 적용 |

- 원 코드를 복사한 것이 아니라 아이디어·평가 규칙·수식 구조를 재구현했습니다. 라이선스 전문은 [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md).
- 글꼴: Pretendard · Noto Serif KR (SIL OFL 1.1, `fonts/OFL-LICENSE.txt`).
- 피클 미니앱 내장형 VoC 위젯: `voc-widget.js` (외부 요청 0 · 이 기기 localStorage 저장).

---

## 3. 파일 구조

```
biz-validator/
├── index.html              # 3탭 UI · OG/JSON-LD(WebApplication·FAQPage·BreadcrumbList) · FAQ · 출처
├── styles.css              # 라이트/다크 테마 · 390px 원핸드 반응형 · 한 손 바
├── app.js                  # 검증 로직 · 시뮬레이터 · 로드맵 · 공유/복사/MD 저장 · localStorage
├── voc-widget.js           # 내장형 마음·불만 소리함 (다른 앱과 동일 파일)
├── fonts.css, fonts/       # Pretendard · Noto Serif KR (OFL 1.1)
├── THIRD-PARTY-NOTICES.md  # MIT 3종 라이선스 고지
└── README.md
```

### 기능 세부

- **접근성**: 탭 ARIA(`role=tablist/tab/tabpanel`, 좌우 화살표·Home/End), 슬라이더·체크박스 키보드 조작, `aria-live` 상세, 포커스 링.
- **원핸드**: 모바일 390px에서 하단 한 손 바(검증·시뮬·로드맵·공유·의견·위로, 버튼 높이 ≥44px), 터치 슬라이더(24px 썸).
- **퀵쉐어/저장**: 결과 카드 복사(클립보드 실패 시 textarea 폴백), Web Share(미지원 시 복사 폴백), 결과 `.md` 다운로드.
- **자동 저장**: 아이디어·시뮬레이터 값·로드맵 체크를 `localStorage`(`biz-validator:v1`)에 저장. URL 해시 `#validate` / `#simulate` / `#roadmap`로 탭 공유.
- **테마**: `prefers-color-scheme` 자동 + 우상단 토글(`biz-validator-theme`).
- **SEO/GEO**: title·description·canonical·OG·Twitter·JSON-LD(WebApplication + FAQPage + BreadcrumbList). FAQ 7문항이 화면과 JSON-LD에 동일하게 들어 있음.

---

## 4. 검수 기록

Playwright(Chromium headless)로 **데스크톱 1440×900 + 모바일 390×844**를 2회 검수했습니다. (탭 전환 · 점수 계산 · 슬라이더/터치 조작 · 시뮬레이션 수치 변경 · 복사/공유/MD 저장 · 새로고침 후 저장 유지 · VoC · 다크 모드 · 콘솔 에러 0 · 가로 넘침 0 · 외부 요청 0)

| 회차 | 대상 | 결과 |
|---|---|---|
| Round 1 | 로컬 `127.0.0.1:8765` (최종 커밋 파일) — 2026-12-28 00:25:57~00:26:17 KST | **119/119 PASS** · 콘솔 에러 0 · 페이지 에러 0 · 가로 넘침 0 · 외부 요청 0 |
| Round 2 | GitHub Pages 라이브 `https://hyunseok1220.github.io/korean-name-hangul-studio/biz-validator/` — 2026-12-28 00:25:25~00:25:45 KST | **119/119 PASS** · 콘솔 에러 0 · 페이지 에러 0 · 가로 넘침 0 · 외부 요청 0 |

- 검수 스크립트: `tests/biz-validator/e2e_test.py` (워크스페이스)
- 결과 JSON·스크린샷: `tests/biz-validator/results-local-round1.json`, `results-live-round2.json`, `screens-local-round1/`, `screens-live-round2/`
- 실행 예: `LD_LIBRARY_PATH=... python3 tests/biz-validator/e2e_test.py --base https://hyunseok1220.github.io/korean-name-hangul-studio --round 2`

> 수치는 모두 가정 기반 추정 [Estimate]이며, 사업검증 점수는 자기진단 [Opinion]입니다. 실제 투자·법률·세무 판단은 전문가와 확인하세요.
