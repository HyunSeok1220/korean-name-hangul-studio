# 용돈 퀘스트 (youth-quest)

초등학생 남아를 위한 무료 게임형 용돈·습관 앱. 숙제·방 정리·운동·독서를 게임 퀘스트처럼 완료하면 XP와 레벨이 오르고, 용돈 기입장과 갖고 싶은 목표 아이템 저축 게이지·D-Day까지 한 화면에서 관리한다.

- 라이브: https://hyunseok1220.github.io/korean-name-hangul-studio/youth-quest/
- 무수익 원칙: 광고·결제·로그인·제휴 링크 0건. 모든 기록은 브라우저 `localStorage`(`youth-quest-v1`)에만 저장된다.
- 외부 CDN 없음: Pretendard 웹폰트는 `assets/fonts/` 셀프 호스팅, 아이콘은 이모지·인라인 SVG.

## 기능

- **오늘의 퀘스트 6종**(숙제 30 · 방 정리 20 · 운동 30 · 책 10쪽 25 · 양치 15 · 물 2잔 10 XP) + 내 퀘스트 추가(아이콘·XP 10/20/30/50·매일/한 번만)
- **XP·레벨**: Lv.1 새싹 탐험가 → 주니어 기사 → 용돈 수집가 → 미션 헌터 → 골드 챔피언 → 전설의 용사 (레벨업 축하 오버레이·컨페티), 연속 완료 일수 🔥
- **주간 도전**: 한 주에 퀘스트 15개 완료 시 +100 XP 보상(주 1회)
- **용돈 기입장**: 받은 돈/쓴 돈 기록, 분류·메모·날짜, 이번 달 합계·저축 합계, 전체/이번 달/받은 돈/쓴 돈 필터, 날짜별 그룹
- **목표 저축**: 목표 아이템·금액·목표일(D-Day) 설정, 저축 게이지 %, ‘하루 O원씩 모으면 돼요’ 안내, 저축 시 용돈 기입장에 ‘저축’ 지출로 자동 기록(선택), 100% 달성 축하
- **공유**: 요약 글 복사·Web Share, 리포트 카드 PNG(1080×1350) 저장/공유, JSON 백업 저장·불러오기
- **한 손 조작**: 하단 고정 4버튼 바(퀘스트·용돈·목표·공유), 모든 터치 영역 ≥44px

## 파일

- `index.html` · `styles.css` · `app.js` · `assets/fonts/` (Pretendard woff2 + OFL 라이선스)

## 검수

`tests/youth-quest/e2e_test.py` — Playwright로 로컬/라이브 × 라운드 1·2를 검사한다(HTTP 200, 콘솔 에러 0, 외부 요청 0, 1920/390/320px 가로 넘침 0, 퀘스트·XP·레벨업·기입장·목표·저축·공유·PNG·백업 전 흐름).

```
python3 tests/youth-quest/e2e_test.py local 1
python3 tests/youth-quest/e2e_test.py local 2
python3 tests/youth-quest/e2e_test.py live  1
python3 tests/youth-quest/e2e_test.py live  2
```
