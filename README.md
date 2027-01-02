# Korean Name · Hangul Studio (한글 이름 스튜디오)

**Type your name. Leave with a Korean one.**
A free, single-file web app that turns any English name into Hangul, pairs it with a Korean word that suits you, and sets it onto a poster you can download as a PNG.

글로벌 K-컬처 팬을 위한 무료 웹 앱입니다. 영문 이름을 입력하면 한글 표기(음차)와 어울리는 우리말 단어를 찾아 주고, 한글 캘리그래피 느낌의 포스터 카드(1080 × 1350 PNG)로 저장할 수 있습니다. 가입·설치·서버 없이 `index.html` 파일 하나로 동작합니다.

Built for K-culture fans around the world — K-pop, K-drama, and Korean language learners who want a Hangul spelling of their own name, a cute Korean nickname word, and a shareable card for Instagram or TikTok.

---

## Features / 기능

1. **English → Hangul transliteration / 영문 이름 한글 변환**
   A rule-based engine (spelling normalisation → phoneme tokens → syllable building → Hangul composition → Revised Romanisation) turns names like *Emily* into 에밀리. Works fully offline in the browser.

2. **Korean word that suits you / 어울리는 우리말 단어**
   Pick a mood (Bright · Calm · Bold · Dreamy) and choose from Korean words with their meaning and romanisation to pair with your name.

3. **Calligraphy-style poster card / 포스터 카드 생성 · PNG 저장**
   Four poster styles (Seoul Neon, Hanji & Ink, Y2K Pink, Celadon) rendered on canvas at 1080 × 1350 (4:5 for Instagram), plus an optional "phrase of the day". Download as PNG with one click.

Everything is plain HTML, CSS, and JavaScript — no build step, no dependencies, no network calls, no tracking. Your name stays in your browser (`localStorage` only).

---

## Run locally / 로컬 실행법

No installation is needed. Either:

```bash
git clone https://github.com/HyunSeok1220/korean-name-hangul-studio.git
cd korean-name-hangul-studio
```

then open `index.html` directly in any modern browser (double-click it), **or** serve the folder with any static server:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

Deploying is equally simple: push the folder to GitHub Pages, Netlify, Vercel, or any static host.

---

## Project structure / 구성

```
korean-name-hangul-studio/
├── index.html        # Korean Name · Hangul Studio (single file)
├── hub/              # 🧭 오이 도구함 — 무료 웹앱 73종 통합 허브 (실시간 검색·카테고리·공유·VoC·다크 모드)
│   ├── index.html · og-cover.png · voc-widget.js · fonts/ …
├── sitemap.xml       # 루트·허브·모든 라이브 웹앱 URL (Google SEO)
├── robots.txt        # 크롤링 허용 + Sitemap 안내
├── useful-tools/     # 유용한 도구 허브 — 무료 계산기·변환기·미니게임 21선
│   ├── index.html
│   └── js/ …         # 자체 구현 도구 21종 (대출·급여·날짜·QR·색상·수학·과학·게임)
├── diary-apps-guide/ # 다이어리 앱 8선 비교 가이드 (한국어·English·日本語)
├── healing-music/    # 마음쉼 처방전 — 두통·마음 치유 음악 & 성향·타로·사주 웹앱
├── sugup-radar/      # 수급레이더 — 외국인·기관 순매수 사실 정리 대시보드 & 데일리 브리프
│   ├── index.html · styles.css · app.js
│   ├── data/latest.json  # 일별 수급 데이터 (scripts/fetch_sugup.py)
│   └── scripts/fetch_sugup.py
├── gov-benefits/     # 🍼 신혼·육아 정부혜택 — 위치기반 전국 보조금24·지자체 혜택·월별 이슈 (무료)
├── meeting-ttukttak/ # 회의뚝딱 v2.0.1 — 기존 버전 복원 (결정·약속 To-Do·타임스케줄·요약 카드·녹음 받아쓰기)
│   ├── index.html · styles.css · app.js · logo.png
│   └── fonts/        # Pretendard Regular/SemiBold/Bold (OFL, woff)
├── recycle-guide/    # ♻️ 헷갈리는 분리수거 1초 판별기 — 138품목 초성·키워드 검색 PWA (무료)
│   ├── index.html · styles.css · app.js · data.js
│   ├── manifest.webmanifest · sw.js · icons/ · assets/fonts/
│   └── tools/make_icons.py
├── gym-log-10s/      # 🏋️ 짐로그 10초 — 세트·3대 합계·단백질/칼로리 계산·오운완 카드 PNG PWA (무료)
│   ├── index.html · styles.css · app.js
│   ├── manifest.webmanifest · sw.js · icons/ · assets/fonts/
│   └── tools/make_icons.py · qa_check.py
├── pouch-calendar/   # 💄 내 파우치 캘린더 — 개봉일 D-Day·퍼스널 컬러 팔레트·위시 중복 방지 PWA (무료)
│   ├── index.html · styles.css · app.js
│   ├── manifest.webmanifest · sw.js · icons/ · assets/fonts/
│   └── tools/make_icons.py · qa_check.py
├── audio-noise-cleaner/ # 🎙️ 말소리 클리너 — 녹음 잡음 제거 (100% 로컬 Web Audio DSP · WAV 저장 · 무료)
├── shorts-thumbnail-demo/ # 🎨 숏폼 썸네일 데모 — 업종 프리셋 6종·9:16/16:9 Canvas 썸네일 제작·고해상도 PNG 저장 (100% 로컬 · 무료)
├── todo-planner/     # ✅ 한눈에 할 일 — 오늘·일주일·한 달 할 일 정리·완료·복원·공유·텍스트 저장 (100% 로컬 · 무료)
├── secretary-desk/   # 🖋️ 직군별 비서 데스크 — 5대 직군 비서 루틴·보고 문구 템플릿 (100% 로컬 · 무료)
├── promise-places/   # 📍 약속 한 방 — 약속 장소 저장 & 단톡방 공지 생성기·카카오맵/네이버지도 링크 (100% 로컬 · 무료)
├── shopping-assistant/ # 🛒 똑똑한 쇼핑 비서 — 장보기 체크리스트·예상 합계 + 100g/1개당 단위가격 비교 (100% 로컬 · 무료)
├── menu-enhancer-demo/ # 🍽️ 메뉴판 보정 데모 — 샘플 음식 사진 4종·업종 프리셋 5종·메뉴명/가격/뱃지 오버레이·Before/After 비교·1080 PNG 저장 (100% 로컬 · 무료)
├── ai-voucher-2027/  # 🤖 2027 AI·AX 바우처 1분 자격진단기 — 자격 Top 3 진단·자부담/총사업비 계산·2027 공고 캘린더·사업계획서 1장 초안 (100% 로컬 · 무료)
├── child-benefit-2027/ # 🍼 2027 아이맞이·아동기본수당 & 1인 복지 내비게이터 — 1분 수령액 계산·시행 일정·신청 체크리스트 26항목 (PWA · 무료)
├── sme-ai-security-2027/ # 🛡️ 2027 소상공인 AI 보안·위기경보 셀프 점검기 — 10문항 AI 보안 진단·5문항 위기신호 체크·업종별 1페이지 보안 수칙 (무료)
├── README.md
└── LICENSE
```

### 유용한 도구 허브 (useful-tools)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/useful-tools/
- 21 free tools on one hand-friendly page: loan/pay/percent/date calculators, text counter, unit converter, self-implemented QR & Code 128 generator, color & WCAG contrast checker, password/UUID generator, BMI/BMR, menu picker, lotto, equation/fraction/geometry/science/stats calculators, and 4 retro mini games (tic-tac-toe, snake, maze, brick breaker).
- No ads, no accounts, no external libraries — everything runs locally in your browser. Editorial paper design system (Noto Serif KR + Pretendard, bundled OFL fonts).

---

### 마음쉼 처방전 (healing-music)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/healing-music/
- 머리가 지끈거리거나 마음이 답답한 날, 지금 상태(머리 지끈·마음 답답·불면·지침) · MBTI 16유형 · 혈액형 · 생년월일(간이 사주 오행) · 오늘의 타로 카드 1장에 맞춰 **치유 음악·스트레스 해소 루틴·음식과 차·작은 대안**을 처방합니다.
- 자체 제작 오리지널 힐링 인스트루멘탈 3곡(빗소리 & 어쿠스틱 피아노 · 따뜻한 첼로 & 로파이 패드 · 밤의 앰비언트)을 앱 안에서 바로 재생할 수 있어요.
- 결과 복사 · PNG 치유 카드 저장 · 퀵쉐어 · 근거 아카이브(검증 논문·서적 31건, [research-archive.md](healing-music/research-archive.md)).
- 무료 · 광고 없음 · 로그인 없음. 입력은 기기(localStorage)에만 저장. 의학적 진단·치료가 아닌 일상 돌봄 참고용이며, 위험 신호(갑작스러운 벼락 두통·신경학적 결손·발열 동반 등)는 즉시 진료를 안내합니다.
- Design: editorial paper (`#FAF7F0` paper · `#1B3A31` deep forest · `#B4552E` terracotta), Noto Serif KR + Pretendard (bundled OFL fonts), one-hand bottom bar (≥44px), 2-round QA at 390×844 · 1280×800.

### 수급레이더 (sugup-radar)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/sugup-radar/
- 코스피·코스닥 외국인·기관 순매수, 연속 순매수, 거래량 변화를 **공개 데이터 사실만**으로 정리한 무료 수급 대시보드 & A4 한 장 데일리 브리프.
- 오늘의 수급 브리프 · 수급 레이더(시장/주체/정렬 필터 · 종목 상세 수급) · 기법별 데이터 필터 6종 · PNG/CSV/MD 내보내기 · 퀵쉐어 · 하단 원핸드 바.
- 종목 추천·매수/매도 지시·목표가·투자자문 0건. 무료 · 광고·제휴·결제 없음. 데이터: Finance Daum 투자자별 매매동향(KRX 집계) · 네이버금융, `scripts/fetch_sugup.py`로 평일 장 마감 후 자동 갱신.

### 회의뚝딱 (meeting-ttukttak) — v2.0.1 기존 버전 복원

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/meeting-ttukttak/
- 토스 앱인토스 콘솔에 출시돼 있던 **기존 「회의뚝딱」 v2.0.1의 디자인·인터페이스·기능 그대로**를 피클 미니앱과 무료 웹앱으로 올렸습니다.
- 회의 메모를 붙여넣고 **뚝딱 정리하기** → `01 핵심 결정사항` · `02 약속 To-Do`(담당자·D-Day·체크) · `03 타임스케줄`(시간순 타임라인) · `04 정리 못한 줄`(탭해서 이동).
- `● 녹음하며 받아쓰기`(Web Speech API, 미지원 환경 안내·메모 붙여넣기·오디오 첨부) · 참석자·명함 사진 첨부 · 본문에서 참석자 찾기 · `요약 카드` 페이퍼/잉크/민트 3종 캔버스 렌더링 · PNG 저장 · 보내기(Web Share/복사/퀵쉐어).
- 샘플 `12월 정기 운영회의 (2026. 12. 18)` 내장 · `localStorage` 기기 저장 · 서버 전송·로그인·광고·결제 0건 · 화이트·블루(`#3182F6`) Toss 스타일 UI · 하단 플로팅 내비게이션 `회의록 | 정리 | ＋ | 카드 | 설정`.

### 🎨 K-라이프 무료 스티커·아이콘 20종 (free-stickers)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/free-stickers/
- 다이어리 꾸미기(다꾸)·카페·겨울·한국 전통 테마의 오리지널 벡터 스티커 **20종**(SVG 20 + 투명 PNG 1024×1024 20 + 전체 ZIP)을 무료로 내려받는 쇼케이스입니다.
- 붕어빵·호떡·아메리카노·유자차·달고나·달력/체크리스트 메모지·체크 배지·별/하트 포인트·겨울 목도리·복주머니·갓·한복 매듭 노리개·단청 구름·청사초롱·무궁화·감·K-패턴 마스킹 테이프·자개 달.
- 카테고리 필터 · 크게 보기(라이트박스) · PNG/SVG 원탭 다운로드 · 링크 공유 · 체크/종이 배경 전환 · 모바일 원핸드 하단 바. 모든 도형은 코드로 직접 그린 100% 오리지널(외부 이미지·글자 0)이며, 광고·결제·제휴·로그인·외부 요청 0건입니다.
- 미리캔버스 디자인허브 제출 준비: [`free-stickers/miricanvas-ready.md`](free-stickers/miricanvas-ready.md) · [`miricanvas-submission.csv`](free-stickers/miricanvas-submission.csv)

---

## License / 라이선스

MIT License © 2026 HyunSeok1220. See [LICENSE](LICENSE) for details.
You are free to use, copy, modify, and redistribute this project, including commercially, with attribution.

---

### 🍼 신혼·육아 정부혜택 (gov-benefits)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/gov-benefits/
- 내 위치(GPS) 기준으로 **내 지역(시·도·시·군·구) 혜택 + 전국 공통 혜택**만 먼저 보여주고, 「타지역 정보 보기」 토글로 전국 16개 시·도·227개 시·군·구를 비교할 수 있는 무료 정보 앱입니다.
- 행정안전부 보조금24 오픈API 실데이터 **10,859건**(2026-12-22 스냅샷)으로 정부 정책자금·지자체 주민 혜택을 검색하고, 지원대상·구비서류·신청기한·공식 신청 링크까지 연결합니다.
- **신혼·육아 월별 캘린더(1~12월)**: 연말정산·근로장려금·부모급여·아동수당·예방접종·유치원·초등 취학통지서·재산세 등 매월 챙길 일정을 공식 출처와 함께 정리. 광고·결제·외부 요청 없음.

### 🎨 ATELIER — AI 비주얼 스튜디오 (ai-studio-demo)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/ai-studio-demo/
- 2027 AI 6대 수익모델 中 모델 4(AI 광고·상품사진 제작) + 모델 6(B2B AI 유틸리티: 공인중개사 빈방 가상 인테리어)을 결합한 **무료 B2B 쇼케이스 데모**입니다.
- Before/After 슬라이더 3종: ① 소상공인 상품사진 업그레이드(수제 마카롱) ② 공인중개사 빈방 가상 홈스테이징(모던 우드) ③ 운동화 25초 숏폼 시네마틱 광고 키 비주얼. Case 03에는 4장면 25초 스토리보드 재생 플레이어와 카페 음료 확장 콘셉트가 있습니다.
- 모든 이미지는 **AI로 제작된 데모 샘플**이며, 결제·유료 견적·사업자번호·계좌·광고 코드·로그인 0건. 다크/라이트 에디토리얼 테마 · 하단 원핸드 독 · 공유/링크 복사 · 자체 호스팅 폰트(OFL).

### ♻️ 헷갈리는 분리수거 1초 판별기 (recycle-guide)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/recycle-guide/
- 달걀 껍데기·치킨 뼈·영수증(감열지)·아이스팩(젤/물)·깨진 유리·고무장갑·양파망·컵라면 용기·택배 보냉백·폐의약품·건전지·보조배터리까지 — 자주 헷갈리는 **138개 품목**을 초성(ㄷㄱ → 달걀)·키워드 실시간 검색과 5개 배출 구분 필터로 1초 판별합니다.
- 품목마다 배출 구분 배지(종량제/음식물/재활용/특수배출/대형폐기물) · 세부 배출처 · 이유 한 줄 · 실수 방지 체크 팁 · 같은 구분의 다른 품목. 자주 헷갈리는 TOP 10 빠른 탭 · 최근 찾은 품목 · 랜덤 판별.
- 한 손 조작 하단 독(검색·TOP 10·랜덤·테마·공유) · 퀵쉐어/문구 복사 · 품목 딥링크(`#i=id`) · 다크/라이트 테마 · PWA(매니페스트·서비스 워커·아이콘 5종).
- 기준: 환경부 분리배출 가이드라인 · 서울시 60여 품목 표준 배출기준(2025). 지자체 조례에 따라 다를 수 있어요. 무료 · 광고·제휴·결제·로그인 0건 · 외부 CDN 없음.

### 🏋️ 짐로그 10초 (gym-log-10s)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/gym-log-10s/
- 20대 남성 운동 입문~중급자용 **헬스 기록 · 오운완 인증 카드** 무료 PWA입니다. 종목 칩 10종(스쿼트·벤치프레스·데드리프트 + 7종)을 고르고 무게 ±2.5kg·횟수 ±1 스텝퍼로 **＋ 세트 기록** 한 번이면 오늘 세트·볼륨·**3대 합계**가 자동으로 쌓여요. 자동 휴식 타이머 90초(±15초·건너뛰기) 내장.
- **3대·통계**: 오늘 3대 합계와 체중 대비 배수, 최근 7일 볼륨 막대, 최근 운동 기록 8일, 오늘 비우기/전체 초기화.
- **영양 10초 계산**: 체중·목표(감량/유지/증량)·운동 빈도만 누르면 하루 칼로리·단백질·지방·탄수화물(3끼/4끼 배분·단백질 채우기 예시 포함).
- **오운완 카드**: 오늘 기록으로 1080×1350 카드(라임 펄스/시안 슬레이트 2종) → **PNG 저장** · **인스타·카톡 공유**(Web Share → 미지원 시 문구 복사). 다크/라이트 테마 · 하단 독 4탭 · PWA · 광고·로그인·결제 0건 · 외부 CDN 없음.

### 💄 내 파우치 캘린더 (pouch-calendar)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/pouch-calendar/
- 20대 여성용 **화장품 개봉일 D-Day · 퍼스널 컬러 · 위시리스트** 무료 PWA입니다. 립·쿠션·선크림·스킨케어·세럼·향수·기타의 개봉일을 넣으면 카테고리별 권장 사용기한(PAO)으로 사용기한을 자동 계산해 **임박 순**으로 정렬하고(지남/임박/주의/여유), 필터·상세·다 썼어요/되돌리기·수정·2단계 삭제를 지원해요.
- **퍼스널 컬러**: 6문항 진단으로 봄웜·여쿨·갈웜·겨쿨을 판정(직접 선택도 가능) → 시즌별 추천 팔레트 10색(탭 → HEX 복사)·추천 립 5·베이스/선크림 톤·피할 컬러·메탈·팔레트 공유.
- **위시리스트**: 담을 때 파우치·위시와 중복 비교(이름·같은 카테고리 키워드) → 경고 모달 → 그래도 담기/취소, **샀어요 → 파우치로** 한 번에 전환. 하단 독(＋추가)·바텀 시트 · PWA · 광고·로그인·결제 0건 · 외부 CDN 없음.

### 💜 VoC 마음 레이더 (voc-mind-radar)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/voc-mind-radar/
- 모든 앱에 흩어진 **불만 · 개선 요구 · 숨은 욕구 · 심리 상태**를 편하게 남기고 한눈에 분석·관리하는 **무료 단독 앱**(피클 미니앱 + 웹앱)입니다. 앱 선택 12종 · 심리 태그 6종(답답함·아쉬움·불안/걱정·기대됨·설렘/반가움·피곤/번거로움) · 감정 온도 1~5 · 세 칸 입력(불편했던 점 / 바뀌었으면 하는 점 / 사실 진짜 원하는 것).
- **3층 자동 분석**: ① 표면 불만(버그·오류, UI·레이아웃, 속도, 디자인, 문구·내용, 기능 요청, 사용성·동선) ② 숨은 욕구(원탭·간편 동선, 정확·신뢰, 맞춤, 안심·돌봄 등 12종) ③ 심리·이탈 위험도(긴급/보통/긍정 + 0~100 점수) + **오이의 다음 한 수** 추천. 입력 중 실시간 미리 읽기.
- **보드**: 앱별·감정별·위험도·표면 불만·숨은 욕구 CSS 바 차트, **🐞 지금 당장 고칠 버그 / 💡 새로 만들 앱 아이디어 / 🌿 칭찬·응원** 필터 + 앱·위험도 필터, 실제 기록 기반 **샘플 5건** 시드(복원·수정·2단계 삭제).
- **기록·리포트**: Markdown/JSON 미리보기·복사·다운로드·퀵쉐어, 매일 점검용 한 줄 요약. `localStorage` `vocMindRadar:v1:*` 항목별 키 저장 · 초안은 `sessionStorage`.
- 따뜻한 페이퍼(#F6F0E3) · 딥인디고(#241E5C) · 라일락(#C9BCF2/#6A55C9) 에디토리얼 UI · 한 손 하단 독(터치 ≥44px) · 자체 호스팅 폰트 · 다크 모드 · PWA · **광고·결제·유료화·제휴 링크 0건** · 외부 CDN 없음.
- **내장형 '마음·불만 소리함' (voc-widget.js)**: 6종 미니앱(유용한 도구 허브 · 하루돌봄 · 마음쉼 처방전 · 다이어리 앱 8선 · 회의뚝딱 · 심방 동행)의 화면 안에 `💜 의견·불만 남기기` 버튼을 두고, 누르면 같은 화면에서 바텀시트로 ① 심리 태그 6종 + 감정 온도 1~5 ② 세 칸 입력(불편했던 점 / 바뀌었으면 하는 점 / 진짜 원하는 것) ③ 저장(각 앱 `localStorage` `voc:<appId>:v1`) → 즉시 3층 요약(표면 불만 · 숨은 욕구 · 위험도) → **VoC 마음 레이더용 JSON/텍스트 복사**(차단 시 길게 눌러 복사 글상자 폴백)가 열립니다. 다른 앱으로 보내는 링크·외부 요청 0, 라이트 모드, 터치 ≥44px. 검수: `tests/voc-embedded/e2e_test.py`.

### 🎙️ 말소리 클리너 — 녹음 잡음 제거 (audio-noise-cleaner)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/audio-noise-cleaner/
- 녹음 파일의 잡음을 **브라우저 안에서만**(서버 업로드 0 · 외부 API 0) 정리하는 무료 도구입니다. 파일을 고르거나 끌어다 놓으면 Web Audio로 디코딩해 5단계 DSP 체인 — ① 하이패스(80~140Hz, 4차) ② 디히스(고역 셸프 + 로우패스) ③ 프레즌스(2.5~3.5kHz 피킹) ④ 다이나믹 컴프레서 + 적응형 노이즈 게이트(실측 노이즈 플로어 기준) ⑤ 피크 노멀라이즈(−0.7dBFS) — 을 적용하고 **16-bit WAV**로 바로 저장합니다.
- **파일이 없어도 체험**: ‘샘플 잡음 녹음으로 체험하기’ 버튼이 프리셋에 맞는 잡음 섞인 목소리(8초 · 스테레오)를 합성해 전/후 차이를 바로 들려줍니다. 프리셋 3종(회의·강의 / 카페·야외 / 유튜브·팟캐스트) × 강도 3단계(약·중·강).
- **비교·듣기**: 원본 vs 정리 후 **파형 비교 캔버스**, 두 트랙을 동시에 재생하고 음소거만 바꾸는 **A/B 실시간 전환**(원본 ↔ 정리 후), 진행 바·시간 표시. 배경 소음 감소(dB)·SNR 개선(dB)·처리 시간 통계(회의·강의 샘플 중간 강도 기준 −15.8dB / +16.3dB).
- **안내**: 5단계 DSP 설명 · 무료 잡음 제거 프로그램 비교(Audacity·Krisp·Ocenaudio·NoiseGator·WavePad·Lalal.ai·UniConverter) · FAQ 7문항 · JSON-LD(WebApplication·FAQPage·ItemList) · 내장 VoC ‘마음·불만 소리함’.
- 지원 형식: MP3·WAV·M4A·OGG·WebM·FLAC(브라우저 디코딩) · 결과 16-bit PCM WAV · 최대 15분/200MB · 다크 모드 · 320~1280px 반응형 · 한 손 하단 바 · 자체 호스팅 폰트(Pretendard·Noto Serif KR, OFL) · **광고·제휴·결제·로그인 0건**. 같은 원본이 피클 미니앱과 토스 미니앱(`toss-miniapp/audio-noise-cleaner-toss/`)으로 이어지며, 검수는 `tests/audio-noise-cleaner/e2e_test.py`(2회차).

### ✅ 한눈에 할 일 (todo-planner)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/todo-planner/
- 오늘 할 일 · 일주일 할 일 · 한 달 할 일을 탭 하나로 나눠 적고 누르면 완료되는 무료 할 일 정리 앱입니다. 공개용 3카테고리 할 일 앱이며 개인 항목·개인정보는 담지 않습니다.
- **기능**: 기간 탭 3개(탭별 남은 개수 배지) · 한 줄 추가(Enter) · 누르면 완료 · 완료된 항목 펼쳐 복원·삭제 · 남은 개수 요약 · 하단 한 손 공유 바(Web Share API · 복사 · `.txt` 파일 저장)
- **저장**: `localStorage` `glance_todo_v1_*` · `sessionStorage` `glance_todo_cat` (서버 전송 0 · 광고 0 · 로그인 0 · 외부 요청 0). 첫 방문 예시 3건은 한 번만 채움(`glance_todo_seeded`).
- SEO: `title`·`description`·`og:*`·`canonical`·JSON-LD(WebApplication·FAQPage) · `lang="ko"` · 자체 호스팅 폰트(Pretendard·Noto Serif KR, OFL) · 라이트/다크 · 390px~1440px 반응형 · 터치 타깃 ≥44px
- 토스 미니앱 `.ait`: `toss-miniapp/todo-planner-toss/todo-planner.ait` (분산 등록 대기열, `plans/toss-policy-safe-rollout-plan.md`)

### 📍 약속 한 방 (promise-places)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/promise-places/
- 가입·로그인 없이 약속 장소를 저장하고, 날짜·시간·장소 후보를 단톡방에 바로 붙일 공지로 10초 만에 정리하는 무료 웹앱입니다. 기존 장소 공유 서비스의 불편(로그인 강제·여러 탭 분산)을 없애고 **저장한 장소 → 약속 공지 만들기** 두 탭으로 재구성했습니다.
- **기능**: 장소 저장(장소명·종류 4종·메모, 빈 이름·중복 거절) · 후보 담기/해제 · 장소별 카카오맵·네이버지도 검색 링크 · 장소 삭제 · ‘약속 공지 만들기’ 탭에서 모임 이름·후보 날짜 2개·회비·전달사항 입력 → 실시간 공지 미리보기(후보 장소+지도 링크+답장 요청 문장) · 하단 한 손 바 공유(Web Share API → 공유 시트: 복사 · `.txt` 저장)
- **저장**: `localStorage` `pr_room_v1_place_*` · `pr_room_v1_ev` · `sessionStorage` `pr_room_v1_tab` (서버 전송 0 · 광고 0 · 로그인 0 · 외부 요청 0). 첫 방문 예시 3곳은 한 번만 채움(`pr_room_v1_seeded`).
- SEO: `title`·`description`·`og:*`·`canonical`·JSON-LD(WebApplication·FAQPage) · `lang="ko"` · 자체 호스팅 폰트(Pretendard·Noto Serif KR, OFL) · 라이트/다크 · 390px~1440px 반응형 · 터치 타깃 ≥44px · 키보드 탭 이동
- 토스 미니앱 `.ait`: `toss-miniapp/promise-places-toss/promise-places.ait` (분산 등록 대기열, `plans/toss-policy-safe-rollout-plan.md`)

### 🖋️ 직군별 비서 데스크 (secretary-desk)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/secretary-desk/
- 대표·임원 / 병원·원장 / 변호사·법무 / 영업·부동산 / 크리에이터·강사 — 5대 대표 직군의 오늘 챙길 비서 루틴 체크리스트와 바로 보내는 보고·안내 문구 템플릿을 한 화면에서 쓰는 무료 웹앱입니다. 공개용이며 개인 정보·개인 항목은 담지 않습니다.
- **기능**: 직군 탭 5개(키보드 ←/→/Home/End) · 직군별 기본 루틴 4건 · 한 줄 업무 추가(Enter)·누르면 완료·되돌리기·삭제 · 진행률 막대(남은 개수 배지·`N건 중 N건 완료`) · 보고 문구 템플릿 편집·자동 저장·기본 문구로 · 기본 루틴으로 되돌리기 · 하단 한 손 공유 바(Web Share API · 복사 · `.txt` 파일 저장)
- **저장**: `localStorage` — 직군별 `secdesk_v1_state_<role>` · 현재 직군 `secdesk_v1_active` (서버 전송 0 · 광고 0 · 로그인 0 · 외부 요청 0).
- SEO: `title`·`description`·`og:*`·`canonical`·JSON-LD(WebApplication·FAQPage) · `lang="ko"` · 자체 호스팅 폰트(Pretendard·Noto Serif KR, OFL) · 라이트/다크 · 390px~1440px 반응형(데스크톱 2단) · 터치 타깃 ≥44px
- 토스 미니앱 `.ait`: `toss-miniapp/secretary-desk-toss/secretary-desk.ait` (분산 등록 대기열, `plans/toss-policy-safe-rollout-plan.md`)

### 🛒 똑똑한 쇼핑 비서 (shopping-assistant)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/shopping-assistant/
- 살 물건을 담고 누르면 구매 완료 — 남은 장보기 예상 합계를 실시간으로 계산하고, 가격과 용량만 넣으면 **100g·100ml·1개당 단위 가격**으로 어느 쪽이 몇 % 더 싼지 바로 비교해 주는 무료 쇼핑 비서입니다. 피클 미니앱 `mini-apps/shopping-assistant/index.html`을 공개용 웹앱으로 다듬었습니다.
- **기능**: 장보기 체크 탭(품목명·분류 5종·예상 가격 → 담기, 누르면 구매 완료·되돌리기, 삭제, 빈 입력 거절) · 예상 합계·건수 요약 카드 · 가성비 비교 탭(가격·용량/개수·단위 g/ml/개 → 100g·100ml·1개당 가격과 % 차이, 단위 불일치·빈 값 안내, 막대 비교) · 하단 한 손 공유 바(Web Share API → 공유 시트: 복사 · `.txt` 저장)
- **계산**: 단위 가격 = 가격 ÷ 용량(개수) → g·ml은 100g·100ml당, 개는 1개당 환산. 더 싼 쪽 % = (비싼 쪽 단위가 − 싼 쪽 단위가) ÷ 비싼 쪽 단위가 × 100
- **저장**: `localStorage` `shop_v1_*` · `sessionStorage` `shop_tab` (서버 전송 0 · 광고 0 · 로그인 0 · 외부 요청 0). 첫 방문 예시 3건은 한 번만 채움(`shop_v1_seeded`).
- SEO: `title`·`description`·`og:*`·`canonical`·JSON-LD(WebApplication·FAQPage) · `lang="ko"` · 자체 호스팅 폰트(Pretendard·Noto Serif KR, OFL) · 라이트/다크 · 390px~1440px 반응형(데스크톱 추가 폼 4열·비교 2열) · 터치 타깃 ≥44px · 키보드 탭 이동
- 토스 미니앱 `.ait`: `toss-miniapp/shopping-assistant-toss/shopping-assistant.ait` (분산 등록 대기열, `plans/toss-policy-safe-rollout-plan.md`)

### 🍽️ 메뉴판 보정 데모 (menu-enhancer-demo)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/menu-enhancer-demo/
- 음식점·카페 사장님을 위한 **무료 음식 사진·메뉴판 보정 데모**입니다. 샘플 음식 사진 4종(한식 찌개 · 카페 라떼/디저트 · 일식 돈카츠 · 중식 짜장/짬뽕 — 모두 브라우저 Canvas로 그려 외부 요청 0) 또는 내 사진을 올리고, 업종 프리셋 하나로 밝기·대비·색온도·채도·선명도를 한 번에 보정하고 메뉴명·가격·추천 뱃지를 얹어 1080×1080 PNG로 저장합니다. 이진성(`@leejinseong8`) 님 PA 공동 기획 후속 데모 2종(숏폼 썸네일 → 메뉴판 보정)의 두 번째 데모입니다.
- **기능**: 샘플 4종 + 내 사진 업로드(정사각형 자동 크롭) · 업종 프리셋 5종(기본·한식 감칠맛·카페 감성·선명한 메뉴판·야간 매장 보정) · 세부 슬라이더 5종(밝기·대비·색온도/따뜻함·채도·선명도 언샤프 마스크) · 오버레이(메뉴명·가격·뱃지 대표메뉴/NEW/인기·위치 하단/상단·표시 on/off, 긴 문구 자동 축소) · Before/After 비교 슬라이더 + 비교 토글 · 1080×1080 PNG 저장 · 퀵쉐어(Web Share → 공유 시트, 미지원 시 링크 복사 안내) · 초기화
- **저장**: `localStorage` `menu_enh_v1_state` (조정값·프리셋·문구·비교 위치만 로컬 저장 · 업로드 사진은 저장·전송하지 않음 · 광고 0 · 로그인 0 · 결제 0 · 외부 요청 0)
- SEO: `title`·`description`·`og:*`·`canonical`·JSON-LD(WebApplication·FAQPage·BreadcrumbList) · `lang="ko"` · 자체 호스팅 폰트(Pretendard·Noto Serif KR, OFL) · 라이트 고정 팔레트(`ui-kit-kr`) · 390px~1920px 반응형(데스크톱 2단·sticky 미리보기) · 터치 타깃 ≥44px · 모바일 원핸드 하단 바

### 🤖 2027 AI·AX 바우처 1분 자격진단기 (ai-voucher-2027)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/ai-voucher-2027/
- 2027년 정부 AI 지원사업(바우처)의 **자격 1분 진단 · 자부담/총사업비 계산 · 2027 공고 예상 타임라인(D-Day) · 사업계획서 1장 초안**을 해 주는 무료 정적 웹앱입니다. 기업 유형(소상공인·영세/중소법인·중견·청년기업·예비창업·제조공장)과 관심 영역을 고르면 AI바우처·데이터바우처·AX원스톱·클라우드·스마트공장·모두의 창업 중 **추천 Top 3**(예상 자격 등급·예산·일정·자부담·공식 공고 링크)를 즉시 보여 줍니다.
- **기능**: 1분 자격진단 · 자부담률(정부출연금 대비) 기준 총사업비·정부출연금·민간부담·최소 현금 자부담 계산 + 비례 막대 · 확정 공고 4건 D-Day 자동 계산 + 2~5월 예상 일정 · 평가항목 5개에 맞춘 사업계획서 초안 복사(폴백 포함)·`.txt` 저장 · 저장 입력 일괄 삭제(2단계 확인)
- 100% 브라우저 로컬(`localStorage` `aiVoucher2027.v1`) · 광고·제휴·로그인·추적·서버 전송 0건 · 외부 CDN 0 · 다크 모드 · 44px 이상 터치 타깃
- 검증: 2-Pass Playwright(390×844 / 1440×900) **164/164 PASS** (콘솔·페이지 오류 0, 외부 요청 0, 가로 넘침 0)
- 근거: 2027 예산안·2026 공고 기준 예상치이며 실제 공고문 확인이 필요합니다(앱 내 명시).

### 🍼 2027 아이맞이·아동기본수당 & 1인 복지 내비게이터 (child-benefit-2027)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/child-benefit-2027/
- **2027 아이맞이지원금**(첫째 1,000만·둘째 1,200만·셋째 이상 1,500만, 우대지역 +500만)과 **아동기본수당**(월 20만·우대 30만, 0~1세 가정양육 +30만) 등 2027년 출산·육아 지원제도의 **1분 수령액 계산기**입니다. 출생 순위·지역·아이 나이·가정양육·부모 근로형태를 고르면 첫해 총 예상액과 월 정기 수령액(현금/지역사랑상품권 비율)을 보여 줍니다.
- **기능**: 1분 수령액 계산(첫해 총액·월 정기 수령액·구성 내역·추가 혜택 카드) · 시행 일정 타임라인(2027.01.01 → 2027.06 → 2027 하반기) · 신청 누락 방지 체크리스트 26항목(진행률 저장) · 가족 공유 요약(복사·`.txt` 저장) · 연계 링크(육아 수첩·산모 수첩)
- 단일 `index.html` PWA(서비스 워커·아이콘 5종) · `localStorage`(`cb:v1`·`cb:check:v1`·`cb:theme`·`cb:tab`) · 광고·가입·추적·외부 전송 0 · 다크 모드
- 검증: 2-Pass Playwright(390×844 118/118 · 1440×900·768·1024 24/24) **142/142 PASS**
- 2027 정부 예산안·정책방향 기준 예상치이며 최종 시행령·공고 확인이 필요합니다(앱 내 명시).

### 🛡️ 2027 소상공인 AI 보안·위기경보 셀프 점검기 (sme-ai-security-2027)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/sme-ai-security-2027/
- 소상공인·자영업자를 위한 **10문항 AI 보안·개인정보 진단 + 5문항 경영 위기신호 체크 + 업종별 1페이지 보안 수칙 생성기** 무료 웹앱입니다. 5개 영역(계정·2단계 인증 / 백업·랜섬웨어 / 고객 개인정보 / 피싱·스미싱·딥페이크 / 직원·공용기기) 각 2문항으로 100점 만점 원형 게이지·위험 등급(안전/주의/긴급)·취약 Top 3 처방전을 보여 줍니다.
- **기능**: 10문항 AI 보안 셀프 점검 · 5문항 경영 위기신호 체크(관심/주의/선제상담 권장 + 2027 지원제도 안내) · 업종별(음식점·카페 / 온라인몰 / 학원·병원 / 1인 프리랜서 / 일반 사무) 보안 수칙 8개 체크·직원 공유 문구·사고 대응 3단계 · 1페이지 전체 복사·`.txt` 저장
- 단일 `index.html` · 100% 로컬(`localStorage` `sme-ai-security-2027:v1`) · 설치·가입·광고·추적·외부 요청 0 · 오프라인 동작
- 검증: 2-Pass Playwright(390×844 / 1440×900) **201/201 PASS** (`sme-ai-security-2027/tests/verify_playwright.py`)
- 2027 예산안·경제정책방향 기준 정책 수치는 실제 공고문 확인이 필요합니다(앱 내 명시).
