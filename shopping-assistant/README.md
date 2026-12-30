# 똑똑한 쇼핑 비서 (shopping-assistant)

살 물건을 담고 누르면 구매 완료 — 남은 장보기 예상 합계를 실시간으로 계산하고, 가격과 용량만 넣으면 **100g·100ml·1개당 단위 가격**으로 어느 쪽이 몇 % 더 싼지 바로 비교해 주는 무료 쇼핑 비서 웹앱입니다.

- **라이브**: https://hyunseok1220.github.io/korean-name-hangul-studio/shopping-assistant/
- **피클 미니앱 원본**: `mini-apps/shopping-assistant/index.html` (장보기 체크리스트 · 단위가격 비교)
- **토스 미니앱 빌드**: `toss-miniapp/shopping-assistant-toss/` → `shopping-assistant.ait` (콘솔 업로드 대기, `plans/toss-policy-safe-rollout-plan.md`)

## 기능

- **장보기 체크 탭**: 품목명 · 분류(생필품 / 식료품 / 의류·잡화 / 가전·디지털 / 기타) · 예상 가격을 적어 ‘목록에 담기’ → 맨 아래에 추가
- **예상 합계**: 남은 품목의 예상 가격 합계와 `남은 품목 N건 · 완료 N건`, 전체 품목 수를 상단 요약 카드에 표시
- **구매 완료 체크**: 품목(체크박스 또는 글)을 누르면 완료 처리 → 합계에서 빠지고 목록 아래로 내려감. 다시 누르면 되돌리기
- **삭제**: 각 품목의 ‘삭제’ 버튼
- **100g·1개당 가성비 비교 탭**: 상품 A·B의 가격과 용량/개수, 단위(g · ml · 개)를 넣으면
  - 단위 가격 = 가격 ÷ 용량(개수) → g·ml은 100g·100ml당, 개는 1개당으로 환산
  - 더 싼 쪽과 몇 % 더 저렴한지(`(비싼 쪽 단위가 − 싼 쪽 단위가) ÷ 비싼 쪽 단위가 × 100`)를 소수 첫째 자리까지 표시
  - 단위가 다르면(개 vs g 등) 비교하지 않고 안내만 표시
  - 두 상품의 단위 가격 막대(짧을수록 쌈)로 한눈에 비교
- **공유 · 복사 · 저장**: 하단 한 손 공유 바 → 기기 공유 시트(Web Share API) 또는 시트에서 복사·`.txt` 파일 저장
- **로컬 저장**: `localStorage` 접두사 `shop_v1_` · 현재 탭 `sessionStorage` `shop_tab`
- **첫 방문 예시 3건**(생수 2L 12병 · 무항생제 계란 30구 · 주방 세제 리필 1L)은 한 번만 채워지고(`shop_v1_seeded`), 사용자가 지우면 다시 생기지 않습니다.

## 원칙

- 광고 SDK · 인앱 결제 · 토스페이 · 제휴 링크 **0개**, 로그인 없음, 서버 전송 없음
- 외부 폰트·CDN 요청 없음 (Pretendard · Noto Serif KR woff2 자체 호스팅, SIL OFL 1.1 — `fonts/OFL-LICENSE.txt`)
- 모바일 390px · 데스크톱 1440px 반응형, 가로 넘침 0, 터치 타깃 ≥44px, 라이트/다크 모드
- 공개용 앱이며 현석님 개인 정보·개인 항목은 포함하지 않습니다.

## 검수

```bash
python3 tests/shopping-assistant/e2e_test.py local 1   # 모바일 390×844 전 흐름 + 단위가격 계산 정확성 + 공유 시트
python3 tests/shopping-assistant/e2e_test.py local 2   # 데스크톱 1440×900 + 320px + 키보드·공유 성공 경로 + 빈 상태
python3 tests/shopping-assistant/e2e_test.py live 1
python3 tests/shopping-assistant/e2e_test.py live 2
```
