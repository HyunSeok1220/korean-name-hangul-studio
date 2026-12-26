# 📐 기획·디자인 브리프 & 체크리스트

> 질문에 답하면 1장 기획서가 완성되고, 시안은 빠짐없이 검수까지.

- **라이브 주소**: https://hyunseok1220.github.io/korean-name-hangul-studio/office-planning/
- **통합 허브**: https://hyunseok1220.github.io/korean-name-hangul-studio/office-toolkit/ (기획·디자인 탭)
- 무료 · 광고 0 · 로그인 0 · 외부 요청 0 · 데이터는 이 브라우저에만 저장

## 기능

1. **1장 기획서 빌더** — 템플릿(캠페인·신제품·이벤트·주간 보고) 선택 → 질문 5개(배경·타깃·KPI·핵심 메시지·실행 항목)에 답하면 실시간 문서 미리보기, 마크다운 복사, 카톡 요약 복사, 퀵쉐어, PNG 카드, 저장·불러오기·삭제, 자동 임시 저장
2. **시안 검수 체크리스트** — 12항목(규격·메시지·가독성·명암비 4.5:1·여백·브랜드·CTA·390px 모바일·오탈자·라이선스·2차 검토·2회 확인) + 사용자 항목 추가, 진행률, 결과 복사·공유·초기화
3. **규격·대비 치트시트** — 인스타 1080×1350, 쇼츠 1080×1920, 유튜브 썸네일 1280×720, OG 1200×630 등 10종 규격 원탭 복사, 브랜드 컬러 WCAG 명암비 즉시 체크(색 선택·HEX 입력)

## 구조

```
office-planning/
├── index.html
├── styles.css
├── assets/fonts/
└── js/core.js · js/planning.js
```

데이터는 `../office-toolkit/`과 같은 저장소(`oi.office.v1.planning.*`)를 공유합니다.
