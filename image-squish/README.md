# 🖼️ 이미지 스퀴시 — 일괄 이미지 압축 · WebP/JPG/PNG 변환 (100% 로컬)

**Live:** https://hyunseok1220.github.io/korean-name-hangul-studio/image-squish/

사진 여러 장을 한 번에 압축하고 WebP·JPEG·PNG로 바꾸는 무료 유틸리티 웹앱입니다.
이미지는 서버에 올리지 않고 이 브라우저 안에서만 처리합니다.

## 기능
- **드래그 & 드롭 다중 이미지** — 파일 선택 / 끌어다 놓기 / 클립보드 붙여넣기(Ctrl+V)
- **출력 형식** — 원본 유지 · WebP · JPEG · PNG
- **품질 슬라이더** — 10~100% (5% 단위)
- **목표 용량** — 제한 없음 · 100KB · 300KB · 500KB · 1MB · 2MB (이하가 될 때까지 자동 반복 압축)
- **최대 가로·세로** — 원본 유지 · 1920 · 1280 · 800 · 640px
- **원본보다 커지면 원본 유지** — 같은 형식에서 결과가 원본보다 크면 원본을 그대로 사용
- **압축 전후 비교** — 항목별 원본 → 결과 용량 · 절감률(%) · 형식 배지 + 전체 합계·절감률
- **저장** — 항목별 개별 저장, 전체 ZIP 다운로드(외부 라이브러리 없는 store 방식 ZIP)
- **샘플 이미지 2장** — 버튼 한 번으로 사진(JPG 1600×1200)·그래픽(PNG 1200×1200)을 만들어 체험
- **공유** — Web Share API / 주소 복사, **VoC 소리함**(`voc-widget.js`) 내장

## 사용한 MIT 오픈소스
| 라이브러리 | 버전 | 라이선스 | 저작권 |
|---|---|---|---|
| [browser-image-compression](https://github.com/Donaldcwl/browser-image-compression) | 2.0.2 | MIT | Copyright (c) 2019 Donald Chan |

- 번들 파일: `vendor/browser-image-compression.js` · 라이선스 원문: `vendor/browser-image-compression.LICENSE`
- Canvas API로 실패 시 폴백 압축, ZIP 작성은 자체 구현(무의존)
- 폰트: Pretendard · Noto Serif KR (SIL OFL 1.1, `fonts/OFL-LICENSE.txt`)

## 안전·정책
- 서버 업로드 0건 — 이미지는 브라우저 메모리에서만 처리, 외부 도메인 요청 0건
- 광고·제휴·결제·로그인·회원가입 없음 (면책 확정 전 무수익 원칙)
- 한국어 UI · 모바일 390px 원핸드(하단 바) · 320px~1280px 반응형 · 다크 모드
- JSON-LD(`WebApplication`·`FAQPage`·`BreadcrumbList`) · OpenGraph · canonical
- 하단에 통합 허브(`../hub/`)와 형제 도구(PDF 스튜디오·QR 스튜디오) 링크

## 파일 구성
```
image-squish/
├── index.html        # 화면 마크업 + SEO 메타·JSON-LD
├── base.css          # 3종 공통 디자인 시스템 (라이트/다크)
├── styles.css        # 이미지 스퀴시 전용 테마(딥그린 #0E7C63)
├── app.js            # 압축 파이프라인 · 목록 렌더 · ZIP 작성 · 공유
├── fonts.css · fonts/ # 자체 호스팅 Pretendard·Noto Serif KR (OFL)
├── vendor/           # browser-image-compression.js + LICENSE
└── voc-widget.js     # 내장 VoC 소리함 (외부 요청 0)
```

## 검수
`tests/mit-3-apps/e2e_test.py` — 라이브 2회 검수(모바일 390 기능 전수 / 데스크톱 1280 심화 + 320px + 다크 모드).
다운로드 결과를 PIL로 열어 형식(JPEG/WEBP/PNG)·해상도·용량을 실제로 검증하고 ZIP 무결성도 확인합니다.
결과: `tests/mit-3-apps/results-live-round1.json`, `results-live-round2.json`
