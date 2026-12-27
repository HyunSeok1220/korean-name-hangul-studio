# 🔳 QR 스튜디오 — 디자인 커스텀 QR 코드 생성기 (100% 로컬 · 만료 없음)

**Live:** https://hyunseok1220.github.io/korean-name-hangul-studio/qr-studio/

URL · 와이파이 · 명함(vCard) · 텍스트를 담은 QR 코드를 색상·모양·중앙 로고까지 꾸며
실시간 미리보기로 확인하고 PNG(1024px)·SVG로 저장하는 무료 유틸리티 웹앱입니다.

## 기능
- **유형 4가지**
  - URL — 스킴이 없으면 `https://` 자동 보완, 형식 검증
  - 와이파이 — SSID · 비밀번호 · 보안(WPA/WEP/없음) · 숨김 네트워크 → `WIFI:T:...;S:...;P:...;;`
  - 명함 — 이름·회사·직함·전화·이메일·웹사이트·주소 → 표준 vCard 3.0
  - 텍스트 — 줄바꿈·이모지 포함 최대 1200자
- **디자인**
  - 추천 색 조합 8종(잉크·바이올렛·포레스트·선셋·민트·골드·미드나잇·블랙) + 도트/배경 색 직접 선택
  - 도트 모양 5종(사각·둥근·점·클래식·더 둥글게) · 코너 모양 3종(사각·둥근·점)
  - 중앙 로고 — 이모지·글자(캔버스로 렌더) 또는 이미지 업로드(2MB 이하 권장). 로고가 있으면 오류 복원 수준을 자동으로 H(최대)로 올림
- **실시간 미리보기** — 입력·옵션 변경 시 즉시 다시 그림, 담기는 실제 페이로드·글자수·오류복원 배지 표시
- **저장** — PNG 1024×1024, SVG 벡터(현수막·포스터용), 모바일 하단 바에서 바로 저장
- **한글·이모지 안전 인코딩** — qr-code-styling 기본 인코더의 `charCode & 0xff` 한계를 보완해 UTF-8 바이트로 넘김(한글 vCard·와이파이 이름·이모지가 정확히 스캔됨)
- **공유** — Web Share API / 주소 복사, **VoC 소리함**(`voc-widget.js`) 내장

## 사용한 MIT 오픈소스
| 라이브러리 | 버전 | 라이선스 | 저작권 |
|---|---|---|---|
| [qr-code-styling](https://github.com/kozakdenys/qr-code-styling) | 1.9.2 | MIT | Copyright (c) 2019 Denys Kozak |

- 번들 파일: `vendor/qr-code-styling.min.js` · 라이선스 원문: `vendor/qr-code-styling.LICENSE`
- 폰트: Pretendard · Noto Serif KR (SIL OFL 1.1, `fonts/OFL-LICENSE.txt`)

## 안전·정책
- 서버 업로드 0건 — 입력 내용·로고는 브라우저 안에서만 처리, 외부 도메인 요청 0건
- 워터마크 없음 · 만료 없음 · 광고·제휴·결제·로그인 없음 (면책 확정 전 무수익 원칙)
- 한국어 UI · 모바일 390px 원핸드(하단 바) · 320px~1280px 반응형 · 다크 모드
- JSON-LD(`WebApplication`·`FAQPage`·`BreadcrumbList`) · OpenGraph · canonical
- 하단에 통합 허브(`../hub/`)와 형제 도구(PDF 스튜디오·이미지 스퀴시) 링크

## 파일 구성
```
qr-studio/
├── index.html        # 화면 마크업 + SEO 메타·JSON-LD (히어로 장식 QR은 인라인 SVG)
├── base.css          # 3종 공통 디자인 시스템 (라이트/다크)
├── styles.css        # QR 스튜디오 전용 테마(바이올렛 #4B3FD6)
├── app.js            # 페이로드 빌더(URL·Wi-Fi·vCard·텍스트) · UTF-8 인코딩 · 스타일 · 저장
├── fonts.css · fonts/ # 자체 호스팅 Pretendard·Noto Serif KR (OFL)
├── vendor/           # qr-code-styling.min.js + LICENSE
└── voc-widget.js     # 내장 VoC 소리함 (외부 요청 0)
```

## 검수
`tests/mit-3-apps/e2e_test.py` — 라이브 2회 검수(모바일 390 기능 전수 / 데스크톱 1280 심화 + 320px + 다크 모드).
스캔 가능성은 다운로드한 PNG를 zxing-cpp로 디코드해 페이로드(한글 vCard·Wi-Fi·이모지·로고 포함)와 일치하는지 실제 검증합니다.
결과: `tests/mit-3-apps/results-live-round1.json`, `results-live-round2.json`
