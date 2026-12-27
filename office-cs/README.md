# 💬 CS·운영 — 클레임 3단 응대·FAQ

> 화난 고객에게도 차분하게. 공감·사과 → 사실 확인 → 해결안 3단 응대 문구.

- **라이브 주소**: https://hyunseok1220.github.io/korean-name-hangul-studio/office-cs/
- **통합 허브**: https://hyunseok1220.github.io/korean-name-hangul-studio/office-toolkit/ (CS·운영 탭)
- 무료 · 광고 0 · 로그인 0 · 외부 요청 0 · 데이터는 이 브라우저에만 저장

## 기능

1. **클레임 3단 응대 문구** — 배송 지연·제품 불량·환불·서비스 불만·오배송·결제 오류·기타 유형을 고르면 공감·사과 → 사실 확인 질문 → 해결안·처리 기간까지 문구를 자동 구성, 채널(카톡·메일)별 복사
2. **FAQ 초안** — 질문·답변을 적어 FAQ 목록으로 저장, 복사·공유
3. **응대 기록 트래킹** — 고객·유형·상태(접수→진행→완료) 관리와 기록 검색

## 구조

```
office-cs/
├── index.html
├── styles.css
├── assets/fonts/
└── js/core.js · js/cs.js
```

데이터는 `../office-toolkit/`과 같은 저장소(`oi.office.v1.cs.*`)를 공유합니다.
