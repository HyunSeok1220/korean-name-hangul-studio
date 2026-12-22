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
├── useful-tools/     # 유용한 도구 허브 — 무료 계산기·변환기·미니게임 21선
│   ├── index.html
│   └── js/ …         # 자체 구현 도구 21종 (대출·급여·날짜·QR·색상·수학·과학·게임)
├── diary-apps-guide/ # 다이어리 앱 8선 비교 가이드 (한국어·English·日本語)
├── healing-music/    # 마음쉼 처방전 — 두통·마음 치유 음악 & 성향·타로·사주 웹앱
├── sugup-radar/      # 수급레이더 — 외국인·기관 순매수 사실 정리 대시보드 & 데일리 브리프
│   ├── index.html · styles.css · app.js
│   ├── data/latest.json  # 일별 수급 데이터 (scripts/fetch_sugup.py)
│   └── scripts/fetch_sugup.py
├── meeting-ttukttak/ # 회의뚝딱 — 회의록 1분 완성 (요약 3줄·결정·담당자별 할 일·안건별 정리)
│   ├── index.html · styles.css · app.js
│   └── fonts/        # Hahmlet · Noto Serif KR · Pretendard · Bodoni Moda · Barlow Condensed (OFL)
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

### 회의뚝딱 (meeting-ttukttak)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/meeting-ttukttak/
- 회의 녹취록·메모·스크립트(또는 `.txt/.md/.srt/.vtt`)를 붙여넣고 **한 번 누르면** 핵심 요약 3줄 · 결정사항 · 담당자별 액션아이템(체크리스트·마감일) · 안건별 정리로 나눠 주는 무료 회의록 웹앱.
- 샘플 회의록 3종(스타트업 주간회의 · 팀 프로젝트 킥오프 · 고객사 미팅) · 체크 상태/초안/최근 회의록 localStorage 저장 · 요약 카드 PNG(1080×1350) · MD/TXT/CSV · Google Docs/Sheets/메일 붙여넣기 · 기기 공유 시트 · 하단 원핸드 바(≥44px).
- 규칙 기반 온디바이스 처리(서버 전송 없음) · 무료 · 광고·결제 없음. 보그·매거진 에디토리얼 편집 디자인(아이보리 `#F4EFE5` · 에스프레소 `#1B1612` · 버건디 `#7A2A24`).

---

## License / 라이선스

MIT License © 2026 HyunSeok1220. See [LICENSE](LICENSE) for details.
You are free to use, copy, modify, and redistribute this project, including commercially, with attribution.
