# 다이어리 앱 8선 비교 가이드 — 한국어 · English · 日本語 (2026.12)

2026년 12월 20일 기준으로 Daylio · My Diary · DailyBean · Diaro · Day One · Diarly · MOODA · Across 8개 앱을
공식 홈페이지·도움말·App Store·Google Play에서 직접 확인해 정리한 **무료 비교·추천 가이드**입니다.
제휴 링크·광고·유료 판매가 없습니다.

## 언어별 구성

| 언어 | 주소 | 웹 | 요약 카드 (1200×1600) | 블로그 원고 |
|---|---|---|---|---|
| 한국어 | `ko/` | `ko/index.html` | `ko/summary-card-ko.png` | `ko/blog-post-ko.md` |
| English | `en/` | `en/index.html` | `en/summary-card-en.png` | `en/blog-post-en.md` |
| 日本語 | `ja/` | `ja/index.html` | `ja/summary-card-ja.png` | `ja/blog-post-ja.md` |

- **루트** `index.html`: 방문자 브라우저 언어(`navigator.language`)를 감지해 해당 에디션(`ko/`·`en/`·`ja/`)으로
  안내·자동 이동하는 에디토리얼 랜딩. 지원하지 않는 언어(예: `fr-FR`)는 English로 이동합니다.
  `?stay=1`을 붙이면 자동 이동 없이 언어 선택 카드가 그대로 보입니다.
- **언어 스위처**: 세 에디션 상단 바 오른쪽에 `한국어 · EN · 日本語` 링크가 서로를 연결합니다.
- 세 에디션은 같은 `data/apps-data.json`(검증 팩트)을 공유하며, UI 문구·앱 소개·FAQ·퀴즈·혜택 정보는 각 언어권에 맞게 현지화했습니다.

## 폴더 구조

```
diary-apps-guide/
├── index.html, landing.css        루트 랜딩(브라우저 언어 감지 → ko/en/ja)
├── README.md, LICENSE             (저장소 배포용, MIT)
├── data/apps-data.json            원본 데이터(ko 기본 + en/ja i18n + 가격 환산 메모)
├── build/                         재생성·검증 스크립트 (배포 저장소에는 미포함)
│   ├── translations_en.json, translations_ja.json
│   ├── make_data.py               데이터 병합 → data/ + ko|en|ja/apps-data.{json,js}
│   ├── make_pages.py              로케일 index.html · styles.css · app.js · 루트 랜딩 생성
│   ├── templates/app.js           공용 인터랙션(로케일 인식 v3)
│   ├── make_fonts.py              로케일별 woff2 서브셋 (font-src 원본 → 각 에디션 assets/fonts)
│   ├── make_card.py               ko 요약 카드 생성
│   ├── make_card_locale.py        en/ja 요약 카드 생성
│   ├── verify_locales.py          ko/en/ja 웹 + 랜딩 2회 검증 (Playwright)
│   ├── check_card.py              ko 카드 2회 검증
│   ├── check_card_locale.py       en/ja 카드 2회 검증
│   ├── check_blog.py              ko 원고 2회 검증
│   └── check_blog_locale.py       en/ja 원고 2회 검증
├── font-src/                      폰트 원본(OFL) — 배포 제외
├── ko/  en/  ja/                  각 에디션
│   ├── index.html, styles.css, app.js, apps-data.js, apps-data.json
│   ├── summary-card-{ko,en,ja}.png
│   ├── blog-post-{ko,en,ja}.md
│   ├── assets/fonts/              서브셋 woff2 + OFL 라이선스
│   └── evidence/                  1·2회차 검증 리포트(JSON)와 스크린샷 (배포 저장소에는 미포함)
└── evidence/QA-2rounds-all-locales.md  3개 언어 통합 검증 요약
```

## v6 리디자인 — 화이트/연보라 파스텔 + 다크 플로팅 필바 (ref4)

레퍼런스 `downloads/design-refs/ref4-food-fuelup.png`(화이트/연보라 파스텔 카드 + 주간/필터 칩 + 다크 플로팅 필바 & 타임라인)를 세 에디션과 루트 랜딩에 적용했습니다. 기존 기능(8개 앱 비교·3중 필터·1분 진단·상세 카드·FAQ·퀵쉐어·저장·무광고)은 그대로 유지합니다.

- **히어로 카드(주간 스트립 · 지표 · 미니 타임라인)**: 7일 주간 스트립(오늘 20일 퍼플 강조), 데이터에서 계산한 지표 3개(광고 없음 3/8 · PC·웹 6/8 · 자동 동기화 7/8), 아침·점심·밤 미니 타임라인.
- **하루의 기록 타임라인(`#timeline`)**: 07:00 ~ 23:00 시간 순서로 그 순간에 어울리는 다이어리 앱을 안내합니다. 앱 칩을 누르면 해당 상세 카드로 이동·하이라이트됩니다.
- **하단 다크 플로팅 필(pill) 내비게이션 바(`#bottom-bar`)**: 화면 하단 중앙에 떠 있는 다크 필바 5버튼 — `맨 위로` · `1분 취향 진단` · 중앙 흰색 `+`(공유하기) · `비교표` · `상세 카드`. 버튼 높이 48px, 스크롤에 따라 현재 섹션을 강조합니다.
- **상단 필터 칩**: 연보라 트랙 위 흰색 알약(단일 선택) · 퍼플 그라데이션 ✓(조건 토글) 스타일.
- **터치 타겟 44~48px**: 필터 칩 44px, 진단 선택지 52px, 버튼·저장/공유 버튼 44~46px, FAQ 헤더 44px, 필바 버튼 48px, 스위처 링크 44px.
- **공유하기(Quick Share)**: `navigator.share`를 지원하는 안드로이드 등에서는 시스템 공유 시트(퀵쉐어·카카오톡·메시지·메일)로 현재 페이지 링크를 바로 전송합니다. 미지원 브라우저에서는 링크를 클립보드에 복사하고 토스트로 알립니다.
- **요약 카드 저장·공유**: `summary-card-{ko,en,ja}.png`를 다운로드하거나, `navigator.canShare({files})` 지원 시 이미지 파일 자체를 공유 시트로 보냅니다(미지원 시 다운로드 폴백).
- **비교 요약 파일(.md)**: 현재 적용한 필터와 표에 보이는 앱들의 비교표를 마크다운 파일(`diary-guide-comparison-{lang}.md`)로 저장·파일 공유합니다.
- **진단 결과 파일(.md)**: 고른 조건·1순위 추천 앱·2순위 추천을 정리한 `diary-guide-result-{lang}.md`를 저장하거나 파일로 공유합니다.
- 관련 코드: `build/make_data.py`의 `SHARE_I18N`·`V6_I18N`, `build/templates/app.js`의 `v6: 히어로 카드 · 하루 타임라인 · 다크 플로팅 필바` 섹션, `build/make_pages.py`의 `v6` CSS 블록과 `SWITCHER_CSS`(pill-nav), 토스 미니앱 `toss-miniapp/diary-guide-toss/`.

## 디자인 기준 — 화이트/연보라 파스텔 (ref4: Food FuelUp)

| 토큰 | 값 |
|---|---|
| 캔버스 | `#F3F3FB` (+ 연보라·핑크·민트 소프트 글로우) |
| 카드 | `#FFFFFF` · 둥근 모서리 20~32px · 부드러운 그림자 |
| 잉크/본문 | `#1C1C2B` · `#24263A` · 보조 `#7B7D96` |
| 포인트 | 페리윙클 퍼플 `#6759F5` (그라데이션 `#7F72FF → #5A4BF0`) |
| 파스텔 | 핑크 `#FF8FBF` · 민트 `#45CFAE` · 선 `#FFC857` · 연보라 `#EFEDFF` |
| 다크 필바 | `#1B1B22` (그라데이션 `#26262F → #17171D`) |
| 폰트 | 전 에디션 산세리프 — ko/en `Pretendard` · ja `Noto Sans JP` (OFL) |

- 외부 이미지·앱 로고·스크린샷 0개. 아이콘·목업·도트는 모두 코드 생성(인라인 SVG/CSS)입니다.
- 폰트는 각 에디션에 실제로 쓰이는 글자만 서브셋한 woff2로 동봉해(ko 383KB · en 134KB · ja 734KB) 네트워크 없이 로컬에서 동작합니다.
- 언어에 맞춘 타이포 보정: 영문 `text-wrap: balance` 히어로 제목, 일문 줄바꿈(`・` 뒤·`（` 앞 우선, `word-break: normal`), 언어 스위처 전용 글리프 처리.

## 가격 표기 원칙

- 한국 스토어 표시 원화(₩)는 **2026년 12월 20일 환율**(1 US$ = ₩1,342.8 / 1 US$ = ¥161.7 / ₩1,000 ≈ ¥120.1)로 환산한
  **대략값**을 `≈US$`·`（約¥）`로 병기했습니다. 확인되지 않은 추측 가격은 넣지 않았습니다.
- 공식 USD 표시가 있는 앱(Day One Silver/Gold, Diarly, Diaro)은 USD를 원문대로 두고, 일어 에디션에는 같은 환율의 대략 엔화를 병기했습니다.
- 결제 전에는 각국 스토어와 앱 내 최종 금액 확인을 안내합니다.

## 재생성·검증 명령

```bash
cd /workspace/diary-apps-guide
python3 build/make_data.py          # 번역 병합 → data/ + 각 에디션 apps-data
python3 build/make_pages.py         # index.html · styles.css · app.js · 루트 랜딩
python3 build/make_fonts.py         # woff2 서브셋 (HTML/데이터 문구 바꾼 뒤 실행)
python3 build/make_card_locale.py   # en/ja 카드 생성 (ko는 build/make_card.py)
python3 build/check_card.py 1 && python3 build/check_card.py 2
python3 build/check_card_locale.py 1 && python3 build/check_card_locale.py 2
python3 build/check_blog.py 1 && python3 build/check_blog.py 2
python3 build/check_blog_locale.py 1 && python3 build/check_blog_locale.py 2
# 웹 검증 (헤드리스 Chromium은 로컬 라이브러리 경로가 필요)
export LD_LIBRARY_PATH="/workspace/.libs/root/usr/lib/x86_64-linux-gnu:/workspace/.libs/root/lib/x86_64-linux-gnu:/workspace/.libs/root/lib64:/workspace/.libs/root/usr/lib64:$LD_LIBRARY_PATH"
python3 build/verify_locales.py 1   # 1회차: 모바일 390 + 기능·필터·진단·스위처·공유/저장·콘솔·글리프
python3 build/verify_locales.py 2   # 2회차: 데스크톱 1280 + 320/430 회귀 + 랜딩 리다이렉트
python3 build/verify_live.py 1      # 라이브 1회차 (GitHub Pages 실서버)
python3 build/verify_live.py 2      # 라이브 2회차 (실서버 HTTP 200 전수 + 320/430)
```

## 저작권·무수익 원칙

- 원문 블로그(2025.06)의 문장·이미지·스크린샷을 복제하지 않았습니다. ko/en/ja 원고는 모두 새로 집필했고, 원문 고유 문장 20개 미포함을 자동 검사합니다.
- 앱 아이콘·로고·UI 스크린샷 등 타사 이미지를 사용하지 않았습니다(웹 `img` 0개, 카드 이미지는 타이포그래피와 코드 생성 종이 질감만 사용).
- 제휴 링크·광고·유료 판매 유도 문구 없음. 외부 링크는 각 앱의 공식 홈페이지·공식 스토어만 연결합니다.
- 가격·기능은 2026년 12월 20일 확인 기준이며, 결제 전에는 앱 내 최종 금액 확인을 안내합니다.
- 폰트는 OFL 라이선스(Noto Serif KR/JP, Noto Sans JP, Pretendard)이며 각 에디션 `assets/fonts/`에 라이선스 전문을 동봉합니다.
