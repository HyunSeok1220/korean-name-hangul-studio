# 오이 워크플로 마트 — 무료 n8n 자동화 스타터 템플릿 3종

한국 소상공인·1인 사업자를 위한 **무료 n8n 워크플로 스타터 템플릿** 랜딩입니다. 결제·광고·제휴·로그인 없이 무료 공개만 포함합니다. (면책 확정 전 무수익 원칙)

- 라이브: https://hyunseok1220.github.io/korean-name-hangul-studio/workflow-mart/
- 템플릿 원본(import용 JSON): `workflow-mart/templates/`
  - `01-content-digest.json` — 유튜브·블로그 콘텐츠 수집 → 3줄 요약 알림
  - `02-form-to-sheet-reply.json` — 고객 문의·폼 접수 → 구글 시트 정리 + 회신 초안
  - `03-keyword-brief.json` — 일일 뉴스·공고 키워드 모니터링 → 이메일·텔레그램 브리프
  - `index.json` — 템플릿 메타데이터·5분 가이드 단계

## 페이지 구성

| 경로 | 내용 |
| --- | --- |
| `#/` | 마스트헤드 · 템플릿 카드 3종 · 5분 설치 요약 · 무료 요청 안내 |
| `#/t/{id}` | 템플릿 상세 — 바꿀 값 3곳 · 준비물 · 노드 흐름 · JSON 복사/다운로드/공유 · 원본 JSON 미리보기 |
| `#/guide` | 5분 설치 가이드 (5단계 체크리스트, 진행 상황 localStorage 저장) |
| `#/request` | 무료 새 템플릿 요청 폼 — 요청서를 만들어 공개 GitHub 이슈로 등록 |

## 원칙

- 순수 정적(HTML/CSS/JS) — 빌드 없음, 외부 라이브러리·외부 요청 없음. 같은 저장소의 `templates/*.json`만 읽습니다.
- 템플릿 JSON은 **실제 n8n import 형식**(`name` · `nodes` · `connections` · `settings`). 모든 Code 노드는 n8n의 `$input` / `$()` 를 사용합니다.
- AI 키 없이 동작하는 로컬 요약·정리 로직이 기본이며, 외부 서비스 자격증명은 사용자 본인의 무료 계정(텔레그램 봇 토큰, Google Sheets/Gmail)만 사용합니다.
- 디자인: `plans/design-benchmark-guide.md`의 ‘에디토리얼 페이퍼’ 토큰(종이 `#FAF7F0`, 딥 포레스트 `#1B3A31`, 테라코타 `#B4552E` 한 색, Noto Serif KR + Pretendard), 원핸드 하단 바(4버튼, 터치 44px+), 퀵쉐어 시트.
- 벤치마킹 레퍼런스(구도·타이포 위계·색감 비율만 참고, 문구·아트워크 100% 오리지널): Editorial Landing Page pack(Dont Make It Ugly), Broadsheet Editorial Landing(Rocket), Dateline Newsletter Template(pdfs.build).

## 업데이트 방법

1. `templates/0X-*.json` 을 편집하거나 새 템플릿 JSON을 추가합니다.
2. `templates/index.json` 의 `templates` 배열에 메타데이터를 추가합니다.
3. commit & push → GitHub Pages 자동 반영.
