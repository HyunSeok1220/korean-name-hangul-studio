# 🎙️ 말소리 클리너 — 녹음 잡음 제거 (audio-noise-cleaner)

**녹음 속 잡음을 이 기기 안에서 조용히 걷어내는 무료 웹 앱.**

- Live: https://hyunseok1220.github.io/korean-name-hangul-studio/audio-noise-cleaner/
- 순수 정적(HTML/CSS/JS) — 빌드 없음, 외부 라이브러리 없음, 서버 없음, **광고·제휴·결제·로그인 0건**
- 파일은 브라우저 메모리에서만 읽고 처리합니다. **네트워크로 보내는 요청 0건** (폰트까지 폴더에 포함)
- 결과는 **16-bit PCM WAV**로 바로 저장 (`<a download>` + `blob:` URL)

## 기능

| 단계 | 내용 |
| --- | --- |
| ① 파일 | 드래그&드롭 · 모바일 파일 선택 — MP3 · WAV · M4A · OGG · WebM · FLAC (브라우저가 읽는 형식) |
| ② 샘플 체험 | 파일이 없어도 **잡음 섞인 샘플 목소리**를 합성(스테레오 8초 · 44.1kHz)해 전/후를 바로 들어 볼 수 있음 |
| ③ 프리셋 | 회의·강의 / 카페·야외 / 유튜브·팟캐스트 보이스 (3종) + 강도 슬라이더(약·중·강) |
| ④ 처리 | 하이패스(80~140Hz, 4차) → 디히스(고역 셸프 + 로우패스) → 프레즌스(2.5~3.5kHz 피킹) → 컴프레서 → 적응형 노이즈 게이트 → 노멀라이즈(−0.7dBFS) |
| ⑤ 비교 | 원본·정리 후 **파형 비교 캔버스** + **A/B 실시간 전환 재생** (두 `<audio>`를 동시에 재생하고 음소거만 교체) |
| ⑥ 저장 | **WAV 즉시 다운로드** + 배경 소음 감소(dB)·SNR 개선(dB)·처리 시간 통계 |
| ⑦ 안내 | 5단계 DSP 설명 · 무료 잡음 제거 프로그램 비교(Audacity·Krisp·Ocenaudio·NoiseGator·WavePad·Lalal.ai·UniConverter) · FAQ 7문항 · JSON-LD(WebApplication·FAQPage·ItemList) |
| ⑧ 의견 | 내장형 VoC ‘마음·불만 소리함’ (`voc-widget.js`, `localStorage` `voc:audio-noise-cleaner:v1`) |

## DSP 체인 (dsp.js · 100% 로컬)

1. **하이패스** — 2차 biquad 2개 직렬(4차), 컷오프 80~140Hz(프리셋·강도별) → 에어컨·선풍기·바람·책상 진동 험 제거
2. **디히스** — 고역 셸프 감쇠 + 로우패스 → 고주파 쉬익(히스) 정리
3. **프레즌스** — 2.5~3.5kHz 피킹 부스트 → 말소리 선명도
4. **다이나믹 컴프레서**(6ms/120ms, 소프트 니 6dB) + **적응형 노이즈 게이트** — 조용한 구간의 실측 노이즈 플로어(프레임 RMS 15백분위) 기준 히스테리시스 상태형 게이트(열림 16~20ms · 닫힘 160~220ms)
5. **피크 노멀라이즈** — 목표 피크 0.92(−0.7dBFS), 5ms 페이드 인/아웃

측정 통계: 원본·결과의 20ms 프레임 RMS 15백분위(배경 소음 플로어)와 85백분위(말소리) 비교.

| 샘플(8초) | 약 | 중 | 강 |
| --- | --- | --- | --- |
| 회의·강의 (배경 소음 감소 / SNR 개선) | −10.5 dB / +11.6 dB | −15.8 dB / +16.3 dB | −20.1 dB / +20.3 dB |
| 카페·야외 | −8.3 dB / +8.8 dB | −10.7 dB / +11.2 dB | −12.6 dB / +13.3 dB |
| 유튜브·팟캐스트 | −7.4 dB / +8.5 dB | −12.8 dB / +13.6 dB | −18.2 dB / +18.3 dB |

## 파일 구조

```
audio-noise-cleaner/
├── index.html          화면 + SEO 메타 + JSON-LD + 비교/FAQ 섹션
├── styles.css          종이 톤 라이트/다크 테마 · 320~1280px 반응형 · 안전영역
├── dsp.js              합성·디코딩 후 DSP 체인·통계·WAV 인코더 (UMD)
├── app.js              파일/샘플·프리셋·처리·파형 캔버스·A/B 재생·다운로드·하단 한손 바
├── voc-widget.js       내장형 VoC 마음·불만 소리함
└── fonts/              Pretendard 4종 · Noto Serif KR 2종 (OFL, woff2)
```

같은 원본이 **피클 미니앱**(`mini-apps/audio-noise-cleaner/`, `pickle://mini-app?id=…`)과
**토스 미니앱 빌드**(`toss-miniapp/audio-noise-cleaner-toss/`, `.ait`)로 이어집니다.
토스 빌드는 외부 `<a href>`를 제거하고 라이트 모드로 고정합니다.

## 로컬에서 쓰기

```bash
python3 -m http.server 8000
# http://localhost:8000/audio-noise-cleaner/
```

또는 `index.html`을 브라우저로 바로 열어도 됩니다(파일 업로드·샘플·WAV 저장 모두 로컬 동작).

## 검수

- DSP 단위 테스트: `node tests/audio-noise-cleaner/test_dsp.js` (프리셋 3종 × 강도 3단계 — NaN 0 · 피크 0.92 · SNR 개선 ≥7dB · 말소리 보존 · 강도 단조 증가)
- E2E 2회 검수: `python3 tests/audio-noise-cleaner/e2e_test.py <local|pickle|live|tossdist> <1|2>`
  - 1회차(390×844): 샘플 생성 → 처리 → 통계·파형 → A/B 재생 → WAV 다운로드 실제 헤더·감쇠 검증 → 프리셋·강도 → WAV 업로드 → FAQ·VoC → 콘솔/페이지 오류 0 · 가로 넘침 0 · 터치 타깃 ≥44px · 외부 요청 0
  - 2회차(1280×900 + 320px + 다크): 레이아웃 · 프리셋 3×강도 3 전수 · MP3/OGG 업로드 · 글자 잘림 0 · JSON-LD/정책 검증
- 결과 리포트: `tests/audio-noise-cleaner/results-*.json`

## 자료

- 비교·FAQ 섹션은 FliFlik ‘잡음 제거 프로그램 랭킹’ 자료(2025-12)와 각 프로그램 공식 안내를 바탕으로 새로 정리했습니다. 외부 링크는 각 프로그램 공식 사이트 5곳뿐이며 광고·제휴 파라미터가 없습니다.
- 면책 확정 전 무수익 원칙에 따라 광고·결제·유료 유도 요소가 전혀 없습니다.
