# 📍 약속 한 방 — 약속 장소 저장 & 단톡방 공지 생성기 (100% 로컬)

**Live:** https://hyunseok1220.github.io/korean-name-hangul-studio/promise-places/

가입·로그인 없이 약속 장소를 저장하고, 날짜·시간·장소 후보를 단톡방에 바로 붙일 공지로 10초 만에 정리하는 무료 웹앱입니다.
저장한 장소와 약속 정보는 서버로 보내지 않고 브라우저(`localStorage`)에만 남습니다.

## 기능
- **장소 저장** — 장소명 · 종류(식당·카페·모임공간·야외·나들이) · 메모. 첫 방문에는 예시 3곳이 채워집니다.
- **내 장소 목록** — 후보 담기/빼기 토글(후보 담김 표시), 삭제, 장소별 **카카오맵 · 네이버지도** 검색 링크(새 탭)
- **약속 공지 만들기 탭** — 모임 이름 · 후보 날짜 1/2 · 회비·전달사항을 적는 대로 **실시간 공지 미리보기**가 갱신됩니다.
- **공지 문구** — `📌 [모임 이름]`, 후보 날짜, 장소 후보(이름·종류·메모·카카오맵 검색 링크), 안내 문구, 답장 요청 문장
- **공유·저장** — 하단 한 손 바 `단톡방 공지 공유 · 저장`: Web Share API(카톡·문자) → 미지원 시 공유 시트(길게 눌러 복사 · `공지 복사` · `.txt` 저장)
- **UI/UX** — 편집 종이 팔레트(오이 도구함 정렬) · 라이트/다크 · 390px 한 손 조작 · 320~1440px 반응형 · 모든 버튼 ≥44px · 키보드 탭 이동(←/→/Home/End) · `lang="ko"` · skip link

## 안전·정책
- **무수익 원칙**: 광고 0 · 결제 0 · 제휴 링크 0 · 로그인/회원가입 0
- **로컬 처리**: 외부 도메인 요청 0건. 데이터는 이 브라우저의 `localStorage`(`pr_room_v1_place_*` · `pr_room_v1_ev`)에만 저장
- 외부 이동은 카카오맵·네이버지도 **검색 링크**(`https://map.kakao.com/link/search/…`, `https://map.naver.com/p/search/…`)뿐
- 자체 호스팅 폰트: Pretendard · Noto Serif KR (SIL OFL 1.1, `fonts/OFL-LICENSE.txt`)
- JSON-LD(`WebApplication` · `FAQPage`) · OpenGraph · canonical · `title`/`description`

## 파일 구성
```
promise-places/
├── index.html      # 화면 마크업 + SEO 메타·JSON-LD
├── styles.css      # 편집 종이 팔레트 · 라이트/다크 · 모바일 원핸드
├── app.js          # 장소 저장·후보 담기·공지 생성·공유 시트 (바닐라 JS)
├── fonts.css       # 자체 호스팅 폰트 선언
└── fonts/          # Pretendard(4)·Noto Serif KR(2) woff2 + OFL 라이선스
```

## 검수
- `tests/promise-places/e2e_test.py local 1|2` · `live 1|2` (Playwright Chromium · 모바일 390×844 / 데스크톱 1440×900 / 320px)
- 토스 미니앱 `.ait`: `toss-miniapp/promise-places-toss/promise-places.ait` (분산 등록 대기열, `plans/toss-policy-safe-rollout-plan.md`)
