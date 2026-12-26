# 비밀 스티커 일기 (secret-sticker-diary)

초등학생 여아를 위한 무료 감성 다이어리. 오늘의 기분·짧은 일기·우정 문답을 적고, 코드로 직접 그린 오리지널 SVG 스티커 20종과 프레임 7종으로 꾸며 PNG 이미지 카드(1080×1350)로 저장·퀵쉐어한다.

- 라이브: https://hyunseok1220.github.io/korean-name-hangul-studio/secret-sticker-diary/
- 무수익 원칙: 광고·결제·로그인·제휴 링크 0건. 일기는 브라우저 `localStorage`(`secret-sticker-diary-v1`)에만 저장되고 서버로 보내지 않는다.
- 외부 CDN 없음: Pretendard·Noto Serif KR 웹폰트는 `assets/fonts/` 셀프 호스팅, 스티커·기분 얼굴·프레임·아이콘은 전부 인라인 SVG.

## 기능

- **쓰기**: 날짜 이동(‹ › · 날짜 선택, 오늘 이전만), 오늘의 기분 8종, 일기 200자(줄 노트 배경), 우정 문답 2~3개(질문 바꾸기 🎲 · 질문 추가)
- **꾸미기**: 4:5 카드 미리보기(컨테이너 쿼리 `cqw` 단위), 프레임 7종(기본 점선·하트·구름·무지개·꽃·리본·별빛), 스티커 20종 탭해서 붙이기, 끌어서 이동(포인터 드래그), 선택 툴바(작게·크게·돌리기·맨 앞으로·지우기)
- **자동 맞춤**: 글이 많으면 카드 글자 크기를 자동으로 줄여 넘침 없이 보여 주고, PNG도 같은 비율로 다시 그린다
- **PNG 저장·퀵쉐어**: `secret-sticker-diary-YYYY-MM-DD.png`(1080×1350). Web Share(파일) 지원 기기에서는 바로 공유, 미지원·거부 시 카드 미리보기 시트에서 PNG 저장·일기 글 복사로 대신한다
- **보관함**: 이번 달 일기 수·가장 많은 기분·붙인 스티커 수 통계, 최신순 목록(탭하면 꾸미기로 열기), 삭제, 빈 상태 안내
- **한 손 조작**: 하단 고정 3버튼 바(쓰기·꾸미기·보관함), 모든 터치 영역 ≥44px

## 파일

- `index.html` · `styles.css` · `app.js` · `assets/fonts/` (Pretendard·Noto Serif KR woff2 + OFL 라이선스)

## 검수

`tests/secret-sticker-diary/e2e_test.py` — Playwright로 로컬/라이브 × 라운드 1·2를 검사한다(HTTP 200, 콘솔 에러 0, 외부 요청 0, 1920/390/320px 가로 넘침 0, 기분·일기·문답·자동 저장·프레임·스티커·드래그·PNG·공유 스텁·보관함 통계 전 흐름).

```
python3 tests/secret-sticker-diary/e2e_test.py local 1
python3 tests/secret-sticker-diary/e2e_test.py local 2
python3 tests/secret-sticker-diary/e2e_test.py live  1
python3 tests/secret-sticker-diary/e2e_test.py live  2
```
