# 조달 브리프 (Jodal Brief) — 무료 데일리 입찰공고 브리프

공공데이터포털 **조달청_나라장터 입찰공고정보서비스**에서 최근 1일간 등록된 공고를 모아,
업종 키워드(시설관리 · 조경·녹지 · 소프트웨어·IT · 교육·체험 · 인쇄·홍보물)에 맞는 공고만
마감순으로 정리한 **무료** 브리프입니다. 결제·광고·제휴·로그인 없음(면책 전 무수익 원칙).

- 라이브: https://hyunseok1220.github.io/korean-name-hangul-studio/jodal-brief/
- 원천 API: https://www.data.go.kr/data/15129394/openapi.do (무료, 자동승인, 개발계정 1,000회/일)
- 금액·마감일·기관명·공고번호는 원문 필드 값을 그대로 표시하며 요약·추정하지 않습니다. 입찰 전 원문 공고를 꼭 확인하세요.

## 구조

| 경로 | 설명 |
|---|---|
| `index.html` | 데일리 브리프 HTML (생성물) |
| `data/notices.json` | 마지막 수집 결과(표준 레코드) |
| `scripts/collector.py` | 수집기 (`--live` / `--sample`) |
| `scripts/build_brief.py` | `notices.json` → `index.html` 생성기 |
| `scripts/sample_notices.json` | 오프라인 샘플(가상 공고 6건) |
| `.github/workflows/update-jodal-brief.yml` | 매일 06:30 KST 자동 갱신 (저장소 시크릿 `DATA_GO_KR_API_KEY`) |

## 수동 갱신

```bash
export DATA_GO_KR_API_KEY="공공데이터포털 일반 인증키(Decoding)"   # 저장소/문서에 적지 않음
python3 jodal-brief/scripts/collector.py --live --days 1 --output jodal-brief/data/notices.json
python3 jodal-brief/scripts/build_brief.py jodal-brief/data/notices.json jodal-brief/index.html
```

## API 메모 (2026-11-10 개정 기준)

- Base URL: `https://apis.data.go.kr/1230000/ad/BidPublicInfoService02`
- 오퍼레이션: `getBidPblancListInfoServc02`(용역) · `getBidPblancListInfoThng02`(물품) · `getBidPblancListInfoCnstwk02`(공사) · `getBidPblancListInfoFrgcpt02`(외자) · `getBidPblancListInfoEtc02`(기타)
- 파라미터: `serviceKey`(Decoding 키), `pageNo`, `numOfRows`, `type=json`, `inqryDiv=1`(등록일시), `inqryBgnDt`/`inqryEndDt`(YYYYMMDDHHMM, **최대 7일**)
- 수집 규칙: 취소공고 제외 · 마감 지난 공고 제외 · 키워드 매칭 공고만 발행 · 금액은 추정가격 우선(없으면 배정예산) · 원문 링크 `bidNtceDtlUrl` 우선
