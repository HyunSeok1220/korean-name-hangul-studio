# 📄 PDF 스튜디오 — PDF 합치기 · 분할 · 회전 · 추출 (100% 로컬)

**Live:** https://hyunseok1220.github.io/korean-name-hangul-studio/pdf-studio/

PDF 파일을 서버에 올리지 않고 브라우저 안에서만 정리하는 무료 유틸리티 웹앱입니다.
여러 PDF 합치기(순서 변경), 특정 페이지 추출, 낱장 분할, 페이지 90°/180°/270° 회전, 결과 PDF 즉시 저장을 지원합니다.

## 기능
- **여러 PDF 합치기** — 파일을 여러 개 담고 ↑/↓로 순서를 정한 뒤 `합치기 → PDF 저장`
- **페이지 추출** — 파일을 눌러 페이지 편집기를 열고 원하는 페이지만 골라 새 PDF로 저장
- **낱장 분할** — 모든 페이지를 1쪽짜리 PDF로 나눠 결과 목록에 쌓기
- **페이지 회전** — 페이지마다 90°씩 회전(원본에 이미 걸린 회전 + 편집 회전을 합산). 원본 파일은 변경하지 않음
- **샘플 PDF 2개** — 버튼 한 번으로 2쪽·3쪽 샘플을 만들어 바로 체험
- **결과 목록** — 합치기·추출·분할 결과가 목록에 쌓이고 하나씩 다시 저장 가능
- **공유** — Web Share API / 주소 복사, **VoC 소리함**(`voc-widget.js`) 내장

## 사용한 MIT 오픈소스
| 라이브러리 | 버전 | 라이선스 | 저작권 |
|---|---|---|---|
| [pdf-lib](https://github.com/Hopding/pdf-lib) | 1.17.1 | MIT | Copyright (c) 2019 Andrew Dillon |

- 번들 파일: `vendor/pdf-lib.min.js` · 라이선스 원문: `vendor/pdf-lib.LICENSE.md`
- 폰트: Pretendard · Noto Serif KR (SIL OFL 1.1, `fonts/OFL-LICENSE.txt`)

## 안전·정책
- 서버 업로드 0건 — 파일은 브라우저 메모리에서만 처리, 외부 도메인 요청 0건
- 광고·제휴·결제·로그인·회원가입 없음 (면책 확정 전 무수익 원칙)
- 한국어 UI · 모바일 390px 원핸드(하단 바) · 320px~1280px 반응형 · 다크 모드
- JSON-LD(`WebApplication`·`FAQPage`·`BreadcrumbList`) · OpenGraph · canonical
- 하단에 통합 허브(`../hub/`)와 형제 도구(이미지 스퀴시·QR 스튜디오) 링크

## 파일 구성
```
pdf-studio/
├── index.html        # 화면 마크업 + SEO 메타·JSON-LD
├── base.css          # 3종 공통 디자인 시스템 (종이·잉크 에디토리얼, 라이트/다크)
├── styles.css        # PDF 스튜디오 전용 테마(주홍 #C2402A)
├── app.js            # pdf-lib 합치기·추출·분할·회전 로직
├── fonts.css · fonts/ # 자체 호스팅 Pretendard·Noto Serif KR (OFL)
├── vendor/           # pdf-lib.min.js + LICENSE
└── voc-widget.js     # 내장 VoC 소리함 (외부 요청 0)
```

## 검수
`tests/mit-3-apps/e2e_test.py` — 라이브 2회 검수(모바일 390 기능 전수 / 데스크톱 1280 심화 + 320px + 다크 모드).
결과: `tests/mit-3-apps/results-live-round1.json`, `results-live-round2.json`
