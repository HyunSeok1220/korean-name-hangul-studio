# 수급레이더 (Sugup Radar) — v1

**매일 아침, 돈의 흐름 지도 한 장.**
코스피·코스닥의 외국인·기관 순매수, 연속 순매수, 거래량 변화를 **공개된 시장 데이터의 사실만**으로 정리해 보여 주는 무료 웹 대시보드입니다.

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/sugup-radar/
- 무료 · 회원가입 없음 · 결제·광고·제휴 없음 · GitHub Pages 정적 배포(서버비 0원)

> **고지**: 본 서비스는 공개 시장 수급 데이터의 사실 정리 도구이며, 특정 종목의 매수·매도 추천이나 투자자문이 아닙니다. 모든 투자에는 원금 손실 위험이 있으며, 투자 판단과 책임은 투자자 본인에게 있습니다.

---

## 기능

1. **오늘의 수급 브리프 (A4 한 장 요약)**
   - 기준일 코스피·코스닥 지수와 시장 전체 외국인·기관·개인 순매수 요약
   - 핵심 수급 포인트 3줄(사실 문장)과 오늘의 숫자(수집 종목 · 동반 순매수 · 거래량 급증 + 수급 유입)
   - 시장·주체별 순매수 상위 5종목(코스피/코스닥 × 외국인/기관)
   - 브리프 복사 · 요약 카드 PNG(1080×1350) · 공유
2. **수급 레이더 대시보드**
   - 필터: 시장(전체/코스피/코스닥) · 주체(외국인/기관/양매수) · 정렬(금액/연속일/거래량) · 종목 검색
   - 종목 카드 클릭 → 상세 수급 패널: 외국인·기관 순매수, 연속 순매수 일수, 양매수 연속, 5일 누적(추정), 거래량 배수, 외국인 보유율, 52주 최고가 대비, 최근 10거래일 일별 순매수
3. **기법별 필터 뷰** (조건 충족 여부만 보여 주는 데이터 필터)
   - 연속 기관·외인 양매수 · 거래량 급증 수급 유입 · 외국인 연속 순매수 · 기관 연속 순매수 · 양매수 + 거래량 동반 · 52주 신고가 10% 이내 근접 + 수급 유입
   - 각 조건은 매매 신호나 종목 추천이 아닙니다.
4. **하단 원핸드 바 + 퀵쉐어 + 내보내기**
   - 하단 4버튼 바(브리프/레이더/필터/공유), 터치 타깃 ≥ 44px, `safe-area-inset` 대응
   - 공유 시트: 요약 카드 PNG 저장·공유, 브리프 텍스트 복사, CSV 저장(현재 레이더 필터 기준), 마크다운(.md) 저장, 기기 공유 시트(Web Share API)

---

## 데이터

- **기준일**: `data/latest.json`의 `meta.baseDate` (예: 2026-12-21 (월), 정규장 15:30 마감 기준)
- **출처**
  - Finance Daum 투자자별 매매동향 (KRX 집계): 종목별 외국인·기관 순매수 상위·순매도 상위, 최근 40거래일 투자자별 매매동향(순매수 수량·보유율·거래량), 시세(정규장 종가·52주 최고가·시가총액)
  - 네이버금융 모바일 API: 코스피·코스닥 지수 시세, 시장 전체 투자자별 순매수(억원)
- **산정 방법**
  - ETF·ETN·리츠 등 주권 외 상품 제외
  - 종목 목록: 각 시장·주체별 순매수(매도) 금액 상위권에서 수집(현재 177종목)
  - 연속 순매수 일수: 최근 40거래일 일별 순매수 수량 기준
  - 5일 누적 금액·`≈` 금액: 일별/기준일 순매수 수량 × 종가로 추정(단위: 억원)
  - 거래량 배수: 기준일 거래량 ÷ 직전 5거래일 평균 거래량
  - 집계 기관·조회 시점에 따라 다른 서비스 수치와 소폭 차이가 있을 수 있습니다.

### 일별 자동 갱신

```bash
python3 scripts/fetch_sugup.py                 # data/latest.json 갱신 (표준 라이브러리만 사용)
python3 scripts/fetch_sugup.py --out test.json # 다른 경로로 저장
python3 scripts/fetch_sugup.py --per-page 60   # 주체·시장별 상위 수집 수 조정
```

- `scripts/update-sugup-radar.workflow.yml` — GitHub Actions 워크플로 예시 파일입니다. 평일 16:20 KST(07:20 UTC)에 자동 실행되어 `data/latest.json`을 커밋합니다. 현재 GitHub 연결 앱 토큰에는 `workflows` 권한이 없어 `.github/workflows/`에 바로 푸시할 수 없으므로 예시 파일로 두었습니다. 저장소에 워크플로 권한이 있는 계정으로 복사(`.github/workflows/update-sugup-radar.yml`)하고 Settings → Actions → General → Workflow permissions를 **Read and write**로 두면 자동 갱신이 켜집니다. 권한이 없으면 수동으로 스크립트를 실행해 JSON만 커밋하면 됩니다.

---

## 파일 구조

```
sugup-radar/
├── index.html              # 페이지 (마스트헤드 · 뷰 3종 · 시트 · 하단 바)
├── styles.css              # 에디토리얼 페이퍼 디자인 시스템
├── app.js                  # 데이터 로딩·렌더링·필터·상세·PNG/CSV/MD·공유
├── data/latest.json        # 기준일 수급 데이터 (스크립트가 생성)
├── assets/fonts/           # Noto Serif KR · Pretendard (OFL, 자체 호스팅)
└── scripts/fetch_sugup.py  # 데이터 수집 스크립트
```

---

## 디자인

`plans/design-benchmark-guide.md`의 **에디토리얼 페이퍼** 토큰을 따릅니다.

- 종이 `#FAF7F0` · 패널 `#F3EDE1` · 카드 `#FFFDF8` · 잉크 딥포레스트 `#1B3A31` · 포인트 테라코타 `#B4552E` 한 색
- Noto Serif KR(제목·큰 숫자) + Pretendard(본문), tabular 숫자
- 벤치마크 레퍼런스: Ledger financial broadsheet(크림 신문지·괘선·단일 적색 포인트), FT salmon newsprint briefing(멀티컬럼·스파크라인), Warm Editorial(세리프 헤드라인·괘선 구조), Tallyfold editorial dashboard(웜 페이퍼·tabular figures)
- 여백 30% 이상, 그라데이션·원색 남용·세로 격자 표 배제

---

## 검수

- 로컬 1차·2차, 라이브 1차·2차 (모바일 390×844 · 데스크톱 1280×900)
- 테스트 스크립트: `tests/sugup-radar/e2e_test.py` (결과 JSON·스크린샷: `tests/sugup-radar/`)
- 콘솔 에러 0건, 가로 오버플로 0건, 터치 타깃 ≥ 44px 확인

## 라이선스

MIT License © 2026 HyunSeok1220 (저장소 루트 `LICENSE` 참조). 번들 폰트는 OFL (`assets/fonts/OFL-LICENSE.txt`).
