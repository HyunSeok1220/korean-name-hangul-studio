# ⚡ 오너·임원 → 부장 10초 지시 보드

> 구두·카톡 지시가 묻히지 않게. 10초 만에 5W1H 지시서를 만들고 마감까지 챙깁니다.

- **라이브 주소**: https://hyunseok1220.github.io/korean-name-hangul-studio/office-executive/
- **통합 허브**: https://hyunseok1220.github.io/korean-name-hangul-studio/office-toolkit/ (오너 지시 탭)
- 무료 · 광고 0 · 로그인 0 · 외부 요청 0 · 데이터는 이 브라우저에만 저장

## 기능

1. **10초 지시 만들기** — 음성·문장 입력(“영업부장에게 이번 주 금요일까지 12월 매출 보고서 정리해줘”) → 부서(8개)·담당(부장/팀장)·마감일·우선순위(긴급/중요/보통) 자동 판별 → What·Why·Who·When·How·기대 결과로 구조화해 미리보기에서 수정 후 등록
2. **원탭 프리셋** — 부서별 3개씩 24개 지시 프리셋
3. **지시서·확인 요청 복사** — 부서장에게 보낼 카톡·슬랙용 지시서, 진행 현황 확인 요청 문구 원탭 복사
4. **현황 트래킹** — 상태(대기→진행→검토→완료) 원탭 전환, 지연(D+)/오늘 마감/검토 대기/완료 필터, 대시보드(지연·오늘 마감·검토 대기·완료 수), 부서별 실행률 랭킹, 수정·삭제
5. **음성 인식 폴백** — Web Speech API 미지원·오류 시 문장 입력 시트로 자동 전환

## 구조

```
office-executive/
├── index.html
├── styles.css
├── assets/fonts/
└── js/core.js · js/executive.js
```

데이터는 `../office-toolkit/`과 같은 저장소(`oi.office.v1.executive.*`)를 공유합니다.
