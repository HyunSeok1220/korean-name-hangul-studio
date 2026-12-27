# 🎬 무료 동영상 편집 프로그램 비교 · 10초 맞춤 추천기

- **라이브**: https://hyunseok1220.github.io/korean-name-hangul-studio/video-editor-guide/
- **확인 기준**: 2026년 12월 · 각사 공식 페이지·공식 도움말
- **비용·원칙**: 완전 무료 · 광고·제휴·추적 링크 0건 · 외부 요청 0(시스템 글꼴만 사용) · 저장은 이 기기 `localStorage`만

## 무엇을 하나요
1. **10초 맞춤 추천 진단기** — 기기(Windows·macOS·Linux·iOS·Android·웹) × 용도(쇼츠·릴스 / 브이로그 / AI 자막·강의 / 4K·색보정) × PC 사양(저사양·일반·고성능) → Top 3와 추천 이유. 결과는 `#quiz=win-shorts-low` 해시 링크로 복사·공유할 수 있어요.
2. **18종 실시간 필터·검색** — 워터마크 없음 / 완전 무료 오픈소스 / 한글 AI 자막 / 저사양 OK / 4K 지원 + 지원 OS 필터.
3. **나란히 비교표** — 최대 3종을 골라 무료 범위·워터마크·지원 OS·4K·한글 자막·AI 기능·사양·초보자/협업/전문가 한 줄 결론까지 나란히 보고 요약을 복사.
4. **Part 2. 초보자 10분 첫 영상 편집 5단계** — 체크리스트(진행률 저장).
5. **Part 3. 조회수·완주율 올리는 편집 실전 팁 3가지**.
6. **FAQ 5선 · 내장형 VoC 소리함**(`voc-widget.js`) · 다크 모드 · 한 손 이동 바.

## 데이터 구성 (18종)
원문 15종(VideoProc 「최고의 무료 동영상 편집 프로그램 15가지」) + 2026년 한국인 필수 3종(CapCut 무료 버전 · Vrew AI 자막 · Microsoft Clipchamp).

- **단종·지원종료 주의**: Windows Movie Maker(2017 종료 → Clipchamp·Shotcut 안내), HitFilm(2025-01-15 종료 → DaVinci Resolve·Blender 안내)
- **알파·개발 초기**: Olive Video Editor
- 원문 평점은 VideoProc 원문 기준으로만 표기하고, 무료 범위·워터마크·자동 자막·요금은 2026년 12월 각사 공식 문서로 다시 확인했어요.

## 파일
| 파일 | 역할 |
|---|---|
| `index.html` | 시맨틱 마크업·SEO 메타·JSON-LD(`WebApplication`·`ItemList`·`FAQPage`)·정적 가이드/팁/FAQ |
| `styles.css` | '편집실 데스크' 테마(라이트/다크)·반응형(390px 우선)·한 손 탭 영역 |
| `data.js` | 18종 구조화 데이터(무료 범위·워터마크·OS·4K·한글 자막·AI·사양·한 줄 결론·장단점) |
| `app.js` | 필터·검색·진단기·비교표·가이드 저장·상세 시트·공유/복사·테마 |
| `voc-widget.js` | 내장형 '마음·불만 소리함'(유용한 도구 허브와 동일 파일) |

## 면책 확정 후 수익화 슬롯
`app.js` 상단의 `MONETIZATION_CONFIG = { enabled: false, … }` 가 꺼진 상태로 들어 있어요. 면책 확정(`2025하단(하면)1306`)과 대표님 확인 전에는 광고 코드·제휴 파라미터를 넣지 않습니다. 켤 때의 절차는 `plans/video-editor-hub-roi-plan.md` 6장 참고.

## 검수
`tests/video-editor-guide/verify.py` — 데스크톱(1280×900) + 모바일(390×844)에서 34개 항목 검사.
```
python3 tests/video-editor-guide/verify.py local pre
python3 tests/video-editor-guide/verify.py live round1
python3 tests/video-editor-guide/verify.py live round2
```
