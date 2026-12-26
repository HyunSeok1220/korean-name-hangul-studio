# K-Life Free Sticker & Icon Pack (20 items)

**무료 스티커 · 아이콘 20종** — 다이어리(다꾸) · 카페 · 겨울 · 한국 전통 테마의 오리지널 벡터 스티커 팩입니다.
모든 도형을 코드로 직접 그렸고(100% original vector artwork), 외부 이미지·폰트·타사 캐릭터를 전혀 쓰지 않았습니다.

- **Live**: https://hyunseok1220.github.io/korean-name-hangul-studio/free-stickers/
- **구성**: SVG 20 + 투명 PNG 1024×1024(120dpi) 20 + 전체 ZIP 1개 (`assets/k-life-free-stickers-20.zip`)
- **원칙**: 광고 0 · 결제 0 · 제휴 링크 0 · 로그인 0 · 외부 요청 0 (모든 폰트 자체 호스팅)
- **라이선스**: 개인·상업 디자인 무료, 출처 표시 불필요. 파일 자체의 재판매·원본 재배포만 금지.

## 20종

| NO. | 파일 | 이름 | 카테고리 |
|---|---|---|---|
| 01 | `01-bungeoppang` | 붕어빵 | 겨울 |
| 02 | `02-hotteok` | 호떡 | 겨울 |
| 03 | `03-americano` | 따뜻한 아메리카노 | 카페 |
| 04 | `04-yuja-tea` | 유자차 | 카페 |
| 05 | `05-dalgona` | 달고나 | 카페 |
| 06 | `06-calendar-memo` | 달력 메모지 | 다꾸 |
| 07 | `07-checklist-memo` | 체크리스트 메모지 | 다꾸 |
| 08 | `08-check-badge` | 체크 배지 | 다꾸 |
| 09 | `09-star-point` | 별 포인트 | 다꾸 |
| 10 | `10-heart-point` | 하트 포인트 | 다꾸 |
| 11 | `11-winter-scarf` | 겨울 목도리 | 겨울 |
| 12 | `12-lucky-pouch` | 복주머니 | 한국 전통 |
| 13 | `13-gat` | 갓 | 한국 전통 |
| 14 | `14-hanbok-knot` | 한복 매듭 노리개 | 한국 전통 |
| 15 | `15-cloud-motif` | 단청 구름 | 한국 전통 |
| 16 | `16-lantern` | 청사초롱 | 한국 전통 |
| 17 | `17-mugunghwa` | 무궁화 | 한국 전통 |
| 18 | `18-persimmon` | 감 | 겨울 |
| 19 | `19-washi-tape` | K-패턴 마스킹 테이프 | 다꾸 |
| 20 | `20-najeon-moon` | 자개 달 | 한국 전통 |

## 폴더 구조

```
free-stickers/
├─ index.html / styles.css / app.js    쇼케이스 페이지 (필터·라이트박스·공유·원핸드 하단 바)
├─ assets/
│  ├─ svg/*.svg      512 viewBox, 면(닫힌 도형)만 사용
│  ├─ png/*.png      1024×1024 RGBA 투명, 120dpi
│  ├─ thumb/*.png    384×384 미리보기
│  ├─ stickers.json  카탈로그(국·영 제목, 카테고리, 설명, 용량)
│  ├─ stickers.js    위 json을 페이지용으로 래핑
│  ├─ k-life-free-stickers-20.zip
│  └─ fonts/         Pretendard · Noto Serif KR (OFL, 자체 호스팅)
├─ tools/build_stickers.py   20종 SVG 생성 → PNG 렌더 → 규격 자동 검사
├─ tools/build_og.py         og-cover.png 생성
├─ tools/qa_check.py         2-pass Playwright 검증 (데스크톱 1920 / 모바일 390)
├─ miricanvas-ready.md       미리캔버스 디자인허브 제출 준비 목록 (면책 확정 후)
└─ miricanvas-submission.csv 제출 파일명·메타데이터 매핑표
```

## 다시 빌드하기

```bash
python3 free-stickers/tools/build_stickers.py   # SVG/PNG/thumb/zip/json 재생성 + 규격 검사
python3 free-stickers/tools/build_og.py         # og-cover.png
python3 free-stickers/tools/qa_check.py         # 로컬 서버 띄우고 2-pass 브라우저 검증
python3 free-stickers/tools/qa_check.py --url https://hyunseok1220.github.io/korean-name-hangul-studio/free-stickers/   # 라이브 검증
```

`build_stickers.py`는 150KB 초과, 5색 초과, `#FFFFFF`/`#353840` 사용, `stroke=`/`Gradient`/`filter`/`clipPath` 포함, 모서리 비투명, 캔버스 가장자리 접촉이 하나라도 있으면 빌드를 실패시킵니다.

## 사용 범위

- 다이어리(굿노트·노타빌리티·삼성노트), 카페 메뉴판, 카드뉴스, PPT, 굿즈 등 개인·상업 작업에 무료로 사용할 수 있습니다.
- 출처 표시는 필요 없습니다. 파일 자체를 다시 파는 것과 원본 재배포만 하지 말아 주세요.
- 미리캔버스 디자인허브 요소 제출용 규격은 [`miricanvas-ready.md`](miricanvas-ready.md) 참고.
