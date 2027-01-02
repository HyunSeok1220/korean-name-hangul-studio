# 🌐 한줄웹 (OneLine Web) — 무료 1분 홈페이지·랜딩페이지 생성기 (100% 로컬)

**Live:** https://hyunseok1220.github.io/korean-name-hangul-studio/oneline-web/

어떤 가게나 서비스를 **한두 문장**으로 적으면, 업종을 읽어 홈페이지·랜딩페이지 **단일 HTML 파일**을 브라우저 안에서 바로 만들어 주는 무료 웹 도구입니다.
가입·로그인·광고·결제·서버 전송 없이 100% 방문자 브라우저에서만 동작합니다.

## 기능
- **STEP 1 · 스플릿 화면** — 왼쪽 브랜드 패널(인디고→틸 그라디언트, 가치 칩 3, 호버 시 앞으로 나오는 미니 미리보기 카드 3장) + 오른쪽 빌더 카드(2단계 표시, 설명 입력, 빠른 예시 6종, 색상 테마 5종, 분위기 3종, `무료로 바로 만들기`)
- **설명 분석(로컬 규칙)** — 업종 7종(카페·뷰티/네일·피트니스·1인 클래스·상담/병원·프리랜서·일반) 판별, 따옴표/문장/동네+업종 패턴으로 상호명 추출, 첫 문장을 한 줄 소개로, 전화번호·URL·이메일·주소 추출
- **STEP 2 · 라이브 빌더** — 상호명 · 한 줄 소개 · 연락처/오픈채팅 링크 · 주소 · 버튼 문구 편집, 색상 테마 5종 · 폰트 분위기 3종(고딕/명조/둥근) · 분위기 3종(미니멀/따뜻함/신뢰감), 섹션 ON/OFF(특징·서비스 3카드 / 메뉴·가격표 / FAQ / 연락처·오시는 길 / 푸터 제작 배지)
- **실시간 미리보기** — `iframe srcdoc`에 실제 생성 HTML을 그대로 렌더, 데스크톱/모바일(390px) 폭 전환
- **내보내기** — 단일 `.html` 다운로드 · 전체 HTML 코드 복사 · **공유 링크 복사**(설정 JSON을 URL 해시 `#d=…`에 담아 서버 없이 초안 공유·복원) · 친구에게 공유(Web Share → 미지원 시 링크 복사)
- **생성 HTML** — 반응형 HTML5(hero, 특징 3카드, 메뉴·가격표, FAQ `<details>` 아코디언, 연락처·오시는 길+카카오맵/네이버지도 검색 링크, SEO meta·OG·Twitter·JSON-LD `LocalBusiness`, 푸터 디스클레이머, 선택형 ‘한줄웹으로 무료 제작’ 배지) · 외부 리소스 0 · 시스템 글꼴 + 인라인 SVG
- **초안** — `localStorage`(`oneline_web_v1`)에 최대 12개 저장/불러오기/삭제, 편집 시 자동 저장
- **무료 유입 5단계 체크리스트** — 네이버 서치어드바이저 · 카카오맵/네이버 플레이스 · 당근 비즈프로필 · SNS 프로필 · QR(QR 스튜디오 연결), 체크 상태 저장
- **모달** — ‘무료·오픈 이용 안내 & 저작권·개인정보 고지’, ‘3분 무료 배포 가이드’(GitHub Pages / Cloudflare Pages / Netlify)
- **UI/UX** — 320~1440px 반응형 · 390px 한 손 조작 · 주요 버튼 ≥44px · 키보드 접근 · `prefers-reduced-motion` 존중 · 라이트 테마

## 안전·정책 (무수익·면책 전 원칙)
- **무수익 원칙**: 광고 0 · 결제 0 · 제휴 링크 0 · 로그인/회원가입 0
- **로컬 처리**: 외부 요청 0건. 입력·초안·체크리스트는 이 브라우저의 `localStorage`에만 저장
- **개인정보**: 서버 전송 없음. 공유 링크에는 사용자가 적은 내용이 URL 해시에 담기므로 민감정보는 담지 않도록 고지
- **저작권**: 어떤 서비스의 이름·로고·화면·문구도 사용하지 않은 독자 제작. 외부 폰트·이미지·아이콘 라이브러리 0(시스템 글꼴 + 직접 그린 SVG)
- **정직성**: 가짜 별점·후기·수상·“AI 서버” 문구 없음. 외부 AI 없이 로컬 규칙으로 문구 템플릿을 채우며, 메뉴·가격·운영시간은 예시임을 화면과 생성 HTML에 명시
- 생성된 HTML과 그 안의 디자인·문구는 **100% 사용자 소유**(수정·배포·상업 이용 무료)

## 파일 구성
```
oneline-web/
├── index.html      # STEP1/STEP2 마크업 + SEO 메타·JSON-LD + 고지·배포 모달
├── styles.css      # 스플릿 히어로·빌더 카드·워크스페이스·모달·반응형
├── app.js          # 설명 분석·업종 템플릿 7종·HTML 생성기·편집·내보내기·해시·초안
├── README.md
└── tests/
    └── verify_playwright.py   # 2회 E2E 검수 (local/live × 1/2회차)
```

## 검수
```bash
python3 github-repos/korean-name-hangul-studio/oneline-web/tests/verify_playwright.py local 1
python3 github-repos/korean-name-hangul-studio/oneline-web/tests/verify_playwright.py local 2
python3 github-repos/korean-name-hangul-studio/oneline-web/tests/verify_playwright.py live 1
python3 github-repos/korean-name-hangul-studio/oneline-web/tests/verify_playwright.py live 2
```
- 결과 JSON·스크린샷: `/workspace/tests/oneline-web/`
