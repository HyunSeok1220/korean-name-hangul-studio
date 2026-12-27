# Third-Party Notices — biz-validator (사업검증 · 인세수입 & 수익성 시뮬레이터)

이 앱과 기획서(`plans/first-principles-business-engine.md`)는 아래 **MIT 라이선스 오픈소스**의 아이디어·평가 규칙·계산 구조를 참고해 **우리 사업 현실에 맞게 재구현**했습니다. 원 코드를 그대로 복사한 부분은 없으며, 개념·프레임워크·수식 구조만 이식했습니다.

| 저장소 | 라이선스 | 확인 시점 | 이식한 내용 |
|---|---|---|---|
| [ferdinandobons/startup-skill](https://github.com/ferdinandobons/startup-skill) (v1.10.0, ★1,382) | MIT © 2026 Ferdinando Bons | 2026-12-28 (`gh api` + `git clone --depth 1`) | Pre-Flight 3검사, 리서치 게이트(Go/No-Go), Radical Honesty Protocol(증거 라벨·안티패턴), 2단계 재무모델(Stage A/B), 가정 민감도 ±30%, 스코어카드, 킬 크라이테리아 → 10지표·4게이트·보물창고 재평가 트리거로 이식 |
| [initPM/fintech-pricing-packaging-simulator](https://github.com/initPM/fintech-pricing-packaging-simulator) (★17) | MIT © 2026 Adi Shukla | 2026-12-28 (`gh api` + `git clone --depth 1`) | 실시간(client-side) 가격·패키징 시뮬레이터의 수익·COGS·총이익·총이익률·유효요율·티어 비교 구조 → 인세수입 = 유입×전환율×단가×인세율, 비용=고정비, 월 수익·누적 손익·손익분기·민감도로 이식 |
| [chriswokral/book-royalty-calculator](https://github.com/chriswokral/book-royalty-calculator) | MIT © 2026 Chris Wokral | 2026-12-28 (`gh api` + `git clone --depth 1`) | 인세 구간(escalator), 정산 유보(reserve), 선급 회수(advance recoupment), 공동저자 분배, 센트 단위 반올림 개념 → 인세수입 복리 루프 설계와 기획서에 적용 (시뮬레이터는 단일 인세율로 단순화) |

글꼴: **Pretendard** (© 2021 Kil Hyung-jin, SIL Open Font License 1.1) · **Noto Serif KR** (SIL Open Font License 1.1) — `fonts/OFL-LICENSE.txt` 참고.

---

## MIT License (공통 전문)

The MIT License texts below apply to each respective project. Each project's copyright line is reproduced under its heading.

### ferdinandobons/startup-skill

Copyright (c) 2026 Ferdinando Bons

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

### initPM/fintech-pricing-packaging-simulator

Copyright (c) 2026 Adi Shukla

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

### chriswokral/book-royalty-calculator

Copyright (c) 2026 Chris Wokral

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
