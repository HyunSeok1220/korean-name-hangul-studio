# 🛠️ 배포 전 10초 체크 & 장애 대응 노트

> 배포 직전 10초 점검으로 사고를 막고, 장애가 나면 5분 만에 포스트모템 초안까지.

- **라이브 주소**: https://hyunseok1220.github.io/korean-name-hangul-studio/office-devqa/
- **통합 허브**: https://hyunseok1220.github.io/korean-name-hangul-studio/office-toolkit/ (개발·QA 탭)
- 무료 · 광고 0 · 로그인 0 · 외부 요청 0 · 데이터는 이 브라우저에만 저장

## 기능

1. **배포 전 12항목 체크** — 빌드·환경변수·HTTP 200·콘솔 에러·모바일 390px·뷰포트·OG·에러 처리·용량·캐시·로깅·롤백을 원탭 체크, 진행률과 남은 항목 요약
2. **API·에러 코드 빠른 사전** — 200·301·400·401·403·404·409·429·500·502·503·504 등 코드별 의미·원인·조치 검색
3. **개발 변환기** — JSON 정리(포맷·검증), Unix 타임스탬프↔날짜, Base64 인코드·디코드(한글 UTF-8)
4. **장애 포스트모템 초안** — 발생 시각·영향·원인·조치·재발 방지를 적어 마크다운 초안 복사·공유

## 구조

```
office-devqa/
├── index.html
├── styles.css
├── assets/fonts/
└── js/core.js · js/devqa.js
```

데이터는 `../office-toolkit/`과 같은 저장소(`oi.office.v1.devqa.*`)를 공유합니다.
