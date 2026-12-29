# 한눈에 할 일 (todo-planner)

오늘 할 일 · 일주일 할 일 · 한 달 할 일을 탭 하나로 나눠 적고, 누르면 완료되는 무료 할 일 정리 웹앱입니다.

- **라이브**: https://hyunseok1220.github.io/korean-name-hangul-studio/todo-planner/
- **피클 미니앱 원본**: `mini-apps/public-todo-3cat/index.html` (공개용 3카테고리 할 일)
- **토스 미니앱 빌드**: `toss-miniapp/todo-planner-toss/` → `todo-planner.ait` (콘솔 업로드 대기, `plans/toss-policy-safe-rollout-plan.md`)

## 기능

- **3개 기간 탭**: 오늘 할 일 · 일주일 할 일 · 한 달 할 일 (탭별 남은 개수 배지)
- **추가**: 한 줄 입력 후 추가(또는 Enter) → 해당 탭 목록 맨 아래에 저장
- **완료**: 할 일(체크박스 또는 글)을 누르면 완료 처리, 요약 카드에 남은 개수·완료 개수 표시
- **완료된 항목**: 펼쳐서 보기 → 항목을 누르면 복원, ‘삭제’ 버튼으로 삭제
- **공유 · 복사 · 저장**: 하단 한 손 공유 바 → 기기 공유 시트(Web Share API) 또는 시트에서 복사·`.txt` 파일 저장
- **로컬 저장**: `localStorage` 접두사 `glance_todo_v1_` · 현재 탭 `sessionStorage` `glance_todo_cat`
- **첫 방문 예시 3건**은 한 번만 채워지고(`glance_todo_seeded`), 사용자가 지우면 다시 생기지 않습니다.

## 원칙

- 광고 SDK · 인앱 결제 · 토스페이 · 제휴 링크 **0개**, 로그인 없음, 서버 전송 없음
- 외부 폰트·CDN 요청 없음 (Pretendard · Noto Serif KR woff2 자체 호스팅, SIL OFL 1.1)
- 모바일 390px · 데스크톱 1440px 반응형, 가로 넘침 0, 터치 타깃 ≥44px, 라이트/다크 모드
- 공개용 앱이며 현석님 개인 항목·개인정보는 포함하지 않습니다.

## 검수

```bash
python3 tests/todo-planner/e2e_test.py local 1   # 모바일 390×844 전 흐름
python3 tests/todo-planner/e2e_test.py local 2   # 데스크톱 1440×900 + 320px + 키보드·공유 성공 경로
python3 tests/todo-planner/e2e_test.py live 1
python3 tests/todo-planner/e2e_test.py live 2
```
