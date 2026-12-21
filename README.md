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
├── README.md
└── LICENSE
```

### 유용한 도구 허브 (useful-tools)

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/useful-tools/
- 21 free tools on one hand-friendly page: loan/pay/percent/date calculators, text counter, unit converter, self-implemented QR & Code 128 generator, color & WCAG contrast checker, password/UUID generator, BMI/BMR, menu picker, lotto, equation/fraction/geometry/science/stats calculators, and 4 retro mini games (tic-tac-toe, snake, maze, brick breaker).
- No ads, no accounts, no external libraries — everything runs locally in your browser. Editorial paper design system (Noto Serif KR + Pretendard, bundled OFL fonts).

---

## License / 라이선스

MIT License © 2026 HyunSeok1220. See [LICENSE](LICENSE) for details.
You are free to use, copy, modify, and redistribute this project, including commercially, with attribution.
