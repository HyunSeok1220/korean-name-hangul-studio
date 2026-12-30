# 직군별 비서 데스크 (secretary-desk)

대표·임원 / 병원·원장 / 변호사·법무 / 영업·부동산 / 크리에이터·강사 — 5대 대표 직군의 오늘 챙길 비서 루틴 체크리스트와 바로 보내는 보고·안내 문구 템플릿을 한 화면에서 쓰는 무료 웹앱입니다.

- **라이브**: https://hyunseok1220.github.io/korean-name-hangul-studio/secretary-desk/
- **피클 미니앱 원본 참고**: `mini-apps/secretary-desk/index.html`
- **토스 미니앱 빌드**: `toss-miniapp/secretary-desk-toss/` → `secretary-desk.ait` (콘솔 업로드 대기, `plans/toss-policy-safe-rollout-plan.md`)

## 기능

- **5개 직군 탭**: 대표·임원 · 병원·원장 · 변호사·법무 · 영업·부동산 · 크리에이터·강사 (키보드 ←/→/Home/End 전환)
- **오늘 챙길 비서 루틴**: 직군별 기본 루틴 4건 시드 → 한 줄 업무 추가(Enter) → 누르면 완료 → 다시 누르면 되돌리기 → 삭제 → ‘기본 루틴으로 되돌리기’
- **진행률**: 남은 개수 배지(`N건 남음`), 진행률 막대, `N건 중 N건 완료`
- **보고 · 안내 문구**: 직군별 실전 템플릿 편집 → 자동 저장 → ‘기본 문구로’ 되돌리기
- **공유 · 저장**: 하단 한 손 공유 바 → 기기 공유 시트(Web Share API) 또는 시트에서 복사·`.txt` 파일 저장(blob)
- **로컬 저장**: `localStorage` — 직군별 `secdesk_v1_state_<role>` · 현재 직군 `secdesk_v1_active`

## 원칙

- 광고 SDK · 인앱 결제 · 토스페이 · 제휴 링크 **0개**, 로그인 없음, 서버 전송 없음
- 외부 폰트·CDN 요청 없음 (Pretendard · Noto Serif KR woff2 자체 호스팅, SIL OFL 1.1)
- 모바일 390px · 데스크톱 1440px 반응형, 가로 넘침 0, 터치 타깃 ≥44px, 라이트/다크 모드
- 공개용 앱이며 현석님 개인 정보·개인 항목은 포함하지 않습니다.

## 검수

```bash
python3 tests/secretary-desk/e2e_test.py local 1    # 모바일 390×844 전 흐름
python3 tests/secretary-desk/e2e_test.py local 2    # 데스크톱 1440×900 + 320px + 키보드·공유 성공 경로
python3 tests/secretary-desk/e2e_test.py live 1
python3 tests/secretary-desk/e2e_test.py live 2
python3 tests/secretary-desk/e2e_test.py tossdist 1  # 토스 .ait dist (라이트 고정·정책 검증)
python3 tests/secretary-desk/e2e_test.py tossdist 2
```
