# 한 장 정리 (One Page Summary) — 무료 PWA v0.1

영수증·거래명세서·표 데이터·긴 텍스트를 **브라우저 안에서만** 정리해 **엑셀(CSV) + 한 장 요약 카드(PNG/MD)**로 뽑아주는 무료 마이크로 툴입니다. 서버비 0원, 데이터 외부 전송 없음(로컬 파싱 기본) + BYOK AI 선택.

- 라이브: https://hyunseok1220.github.io/korean-name-hangul-studio/one-page-summary/
- 기술: 순수 정적 HTML/CSS/JS + PWA(`manifest.webmanifest` · `sw.js` · 아이콘 5종). 빌드 없음, 외부 라이브러리 없음.
- 면책 전 무수익 원칙: 결제·가격표·광고·제휴·로그인 없음. 무료 공개만.

## 기능 (v0.1)

| 구분 | 내용 |
| --- | --- |
| 샘플 3종 원클릭 | ① 거래명세서(품목 4건·부가세·결제금액) ② 표 데이터(12월 지출 8건, 탭 구분) ③ 긴 텍스트(운영회의 메모) |
| 직접 입력 | 자동 감지 / 영수증 / 표·내역 / 긴 텍스트 모드. 탭·쉼표·파이프·두 칸 공백 구분자 자동 감지 |
| 파일 불러오기 | `.txt` `.csv` `.tsv` `.md` `.json` (텍스트) · 이미지(6MB 이하, BYOK AI로 읽기) |
| 로컬 파싱 엔진 | 표: 금액 열 합계·평균·최대·분류별 합계·기간 / 영수증: 품목·수량·단가·금액, 합계·부가세·결제금액 / 긴 텍스트: 핵심 3문장·할 일·날짜·금액·키워드 |
| BYOK(선택) | 사용자 본인 Gemini·OpenAI 키를 넣었을 때만 AI 정리. 키는 이 브라우저(localStorage 또는 sessionStorage)에만 보관, AI 버튼을 누를 때만 해당 서비스로 전송 |
| 내보내기 | CSV(UTF-8 BOM, 엑셀 호환) · MD · PNG 한 장 카드(1080×1350, 에디토리얼 페이퍼) · 공유(파일 공유 → 텍스트 공유 → 복사 시트 폴백) |
| 원핸드 UI | 하단 5버튼 바(새로 정리 · 샘플 3종 · AI 설정 · 정리하기 · 공유), 터치 타깃 44px 이상 |
| PWA | 매니페스트·서비스 워커(정적 자산 캐시) · 홈 화면 추가 버튼(beforeinstallprompt) · 오프라인 배지 |

## 파일 구성

- `index.html` — 마스트헤드 · 입력 · 결과 · 안내 (정적 셸)
- `styles.css` — 에디토리얼 페이퍼 토큰(종이 `#FAF7F0`, 딥 포레스트 `#1B3A31`, 테라코타 `#B4552E` 한 색, Noto Serif KR + Pretendard)
- `app.js` — 파서 3종, 결과 렌더, PNG 카드 캔버스, CSV/MD, BYOK, PWA
- `manifest.webmanifest`, `sw.js`, `icons/*`
- `assets/fonts/*` — Pretendard · Noto Serif KR (OFL, `OFL-LICENSE.txt`)

## 디자인 레퍼런스

`plans/design-benchmark-guide.md`의 ‘에디토리얼 페이퍼’ 토큰을 그대로 사용. 구도·타이포 위계는 다음 레퍼런스의 비율만 참고하고 문구·아트워크는 100% 오리지널입니다.
- Editorial Landing Page pack (Dont Make It Ugly) — 워드 중심, 웜 페이퍼, 한 가지 악센트
- Paper & Ink / Cori Corinne editorial warm paper — 큰 세리프 + 얇은 산세리프, 헤어라인
- Dateline Newsletter Template (pdfs.build) — 샌드·테라코타, 데이터리드 표

## 한계와 다음 단계(v0.2 후보)

- 이미지 OCR은 BYOK AI에만 의존(로컬 OCR 번들 없음). 필요하면 오픈소스 OCR을 v0.2에서 검토.
- 표 머리글은 첫 줄을 컬럼 이름으로 가정합니다. 머리글 없는 표는 컬럼 1..N으로 처리됩니다.
- AI 정리 결과의 숫자·날짜는 반드시 원문 대조가 필요합니다(카드에도 안내 문구 포함).
- 실제 영수증·거래명세서 샘플 20종 정확도 테스트와 피드백 수집이 다음 Gate입니다.
