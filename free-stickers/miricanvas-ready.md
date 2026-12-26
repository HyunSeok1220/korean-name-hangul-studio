# 미리캔버스 디자인허브 제출 준비 완료 목록 — K-Life 스티커 20종

- 상태: **무료 배포 중 / 디자인허브 제출은 개인파산 면책(`2025하단(하면)1306`) 확정 후에만**
- 이유: 면책 확정 전에는 본인 명의 수익·정산 계좌를 만들지 않는다는 원칙(2026-12-19 확정). 이 팩은 광고·결제·제휴 링크 없이 GitHub Pages에서 무료 공개만 하고, 심사에 올릴 파일·서류·규격 검증은 미리 끝내 둔다.
- 배포 주소: https://hyunseok1220.github.io/korean-name-hangul-studio/free-stickers/
- 원본 소스: `free-stickers/assets/svg/*.svg` (20) · `free-stickers/assets/png/*.png` (20) · 생성기 `free-stickers/tools/build_stickers.py`

---

## 1. 규격 자체 점검 결과 (2026-12-26 빌드 시 자동 검사)

공식 가이드: 「요소 디자인 작성 가이드」, 「[콘텐츠 타입별 상세 정보] SVG 요소 / PNG 요소」, 「요소등록 사전준비. 요소 규격 및 파일명」 (디자인허브 헬프센터)

| 항목 | 디자인허브 기준 | 이 팩 실측 | 결과 |
|---|---|---|---|
| PNG 최소 해상도/사이즈 | 120dpi, 최단변 700px 이상 | 1024×1024, 120dpi 메타데이터 | ✅ |
| PNG 최대 사이즈/용량 | 9800px / 50MB | 1024×1024 / 16.7~64.0KB | ✅ |
| PNG 배경 | 아트보드 배경 투명 | RGBA, 네 모서리 alpha=0 (빌드 시 자동 검사) | ✅ |
| PNG 여백 크롭 | 요소에 맞게 크롭 | 내용이 캔버스 가장자리에 닿지 않음(4px 이상 여백, 다이컷 테두리 포함) | ✅ |
| SVG 최대 사이즈/용량 | 6000px / 150KB | 512 viewBox / **2.1~9.3KB** | ✅ |
| SVG 색상 수 | 최대 5색 권장 | 3~5색 (팔레트: 딥포레스트 `#1F3A32`, 크림 `#FFF6E8` + 테마 1~3색) | ✅ |
| SVG 금지 색 | `#FFFFFF`, `#353840` 사용 자제 | 두 색 모두 미사용 (테두리도 `#FFF6E8`) | ✅ |
| SVG 오브젝트 | 선(stroke) 없이 **면(닫힌 도형)만** | `stroke=` 0건. 외곽선·다이컷 테두리도 같은 도형을 바깥으로 밀어 만든 **면** | ✅ |
| 효과 | 그림자·명암·클리핑 마스크·그라데이션 불가 | `filter`·`clipPath`·`linearGradient` 0건 | ✅ |
| 텍스트 | 폰트 기반 타이포그래피는 요소 불가 | 글자 0개 (체크·달력칸·술·무늬 모두 도형) | ✅ |
| 인물 | 인물은 피부색 변경 가능하게 | 해당 없음(인물·캐릭터 없음) | ✅ |
| 크랙(면 경계 실선) | 금지 | 인접 면은 겹쳐서 배치, 외곽선은 단일 `INK` 레이어 1장으로 통일 | ✅ |
| 외부 의존 | — | 외부 이미지·폰트·링크 0건, 100% 코드 생성 도형 | ✅ |

자동 검사는 `tools/build_stickers.py`가 빌드할 때마다 위 금지 항목(150KB·5색·`#FFFFFF`·`#353840`·`stroke=`·Gradient·filter·clipPath·모서리 투명·가장자리 접촉)을 확인하고, 하나라도 걸리면 빌드를 실패시킵니다.

## 2. 파일명 규칙 (제출 당일 변환)

등록용 파일명은 `출처_등록날짜_미리캔버스계정id_넘버링` 형식입니다.

- 출처: 직접 제작 → `uni`
- 등록날짜: **등록하는 당일** 6자리 (예: 2026-12-30 → `261230`)
- 계정 id: 미리캔버스 로그인 아이디(@·도메인 제외)
- 넘버링: `01`~`20` (아래 표의 NO. 그대로)

예: `uni_261230_<miricanvas-id>_01` (붕어빵 SVG)

기계용 매핑표: [`miricanvas-submission.csv`](miricanvas-submission.csv) — 20행, `pack_file`(현재 파일명) / `suggested_registration_name` / 제목·카테고리·용량·색상 수.

## 3. 20종 목록과 제출 메타데이터

| NO. | 파일 slug | 제목(국문) | 제목(영문) | 카테고리 | SVG KB | PNG KB | 색상 | 주 제출 포맷 |
|---|---|---|---|---|---|---|---|---|
| 01 | `01-bungeoppang` | 붕어빵 | Bungeoppang fish bread | 겨울 | 2.4 | 24 | 5 | SVG |
| 02 | `02-hotteok` | 호떡 | Hotteok sweet pancake | 겨울 | 2.1 | 23 | 5 | SVG |
| 03 | `03-americano` | 따뜻한 아메리카노 | Hot Americano mug | 카페 | 2.7 | 22 | 5 | SVG |
| 04 | `04-yuja-tea` | 유자차 | Yuja citrus tea glass | 카페 | 3.2 | 33 | 4 | SVG |
| 05 | `05-dalgona` | 달고나 | Dalgona honeycomb candy | 카페 | 3.5 | 22 | 3 | SVG |
| 06 | `06-calendar-memo` | 달력 메모지 | Calendar memo sheet | 다꾸 | 8.6 | 34 | 5 | SVG |
| 07 | `07-checklist-memo` | 체크리스트 메모지 | Checklist memo sheet | 다꾸 | 4.0 | 25 | 4 | SVG |
| 08 | `08-check-badge` | 체크 배지 | Scalloped check badge | 다꾸 | 7.8 | 30 | 3 | SVG |
| 09 | `09-star-point` | 별 포인트 | Sparkle star points | 다꾸 | 2.7 | 29 | 5 | SVG |
| 10 | `10-heart-point` | 하트 포인트 | Heart point trio | 다꾸 | 3.1 | 27 | 4 | SVG |
| 11 | `11-winter-scarf` | 겨울 목도리 | Cozy winter scarf | 겨울 | 8.9 | 29 | 4 | SVG |
| 12 | `12-lucky-pouch` | 복주머니 | Lucky silk pouch | 한국 전통 | 3.9 | 25 | 3 | SVG |
| 13 | `13-gat` | 갓 | Korean traditional hat (gat) | 한국 전통 | 3.5 | 24 | 4 | SVG |
| 14 | `14-hanbok-knot` | 한복 매듭 노리개 | Hanbok knot norigae | 한국 전통 | 6.3 | 26 | 5 | SVG |
| 15 | `15-cloud-motif` | 단청 구름 | Dancheong cloud motif | 한국 전통 | 4.9 | 27 | 3 | SVG |
| 16 | `16-lantern` | 청사초롱 | Cheongsachorong lantern | 한국 전통 | 6.8 | 29 | 5 | SVG |
| 17 | `17-mugunghwa` | 무궁화 | Mugunghwa (Rose of Sharon) | 한국 전통 | 6.2 | 32 | 5 | SVG |
| 18 | `18-persimmon` | 감 | Ripe persimmon | 겨울 | 3.0 | 24 | 4 | SVG |
| 19 | `19-washi-tape` | K-패턴 마스킹 테이프 | K-pattern masking tape | 다꾸 | 6.2 | 31 | 4 | SVG |
| 20 | `20-najeon-moon` | 자개 달 | Najeon mother-of-pearl moon | 한국 전통 | 4.4 | 31 | 5 | SVG |

> 팁: 요소 탭에서 색 변경이 가능한 **SVG 요소**로 먼저 올리고, 그라데이션·고디테일이 필요한 확장팩만 PNG 요소(1024×1024, 120dpi)로 올린다. 같은 디자인에서 색만 바꾼 중복 제출은 거부 사유.

## 4. 면책 확정 후 실행 순서 (그대로 따라 하면 됨)

1. **자격 확인**: 미리캔버스 디자인허브 기여자(파트너) 가입 조건·정산 계좌 등록 가능 시점 확인 → 가능해지면 계정 1개만 생성.
2. **파일명 변환**: 등록 당일 날짜와 계정 id로 `miricanvas-submission.csv`의 `suggested_registration_name`을 일괄 치환 (`YYYYMMDD` 6자리).
3. **SVG 먼저 20종 업로드**: 요소 등록 → 카테고리(일러스트/아이콘 > 계절·카페·전통) → 태그는 국·영문 병기 (예: `붕어빵, bungeoppang, winter, korean snack`).
4. **PNG 20종 등록**: 같은 디자인을 SVG로 올린 경우 PNG는 "다른 포맷"으로 중복 등록하지 말고, 필요 시 SVG 대신 PNG 한 가지만 선택.
5. **심사 제출 → 결과 확인**: 거부 시 사유(보통 색상 정리·크랙·여백 크롭·텍스트)별로 `build_stickers.py`에서 파라미터(`T_OUT`, `T_BORDER`, 팔레트 상수)를 고쳐 재빌드.
6. **2차 물량 계획**: 1차 20종 승인 확인 후, 같은 팩 스타일로 분기별 20종씩 추가(봄: 벚꽃·딸기라떼·냉면 / 여름: 수박화채·빙수·부채 / 가을: 단풍·송편·식혜 / 겨울 확장: 군고구마·호빵·눈사람). 1차와 같은 생성기 함수(`Art`, `circle`, `leaf`, `heart`, `sparkle`)를 재사용하면 20종당 1~2시간.

## 5. 제출 체크리스트

- [x] 20종 모두 SVG 150KB 이하 · 5색 이하 · 무Stroke · 무텍스트 · 무클리핑
- [x] 20종 모두 PNG 1024×1024 RGBA 투명 · 120dpi · 64KB 이하
- [x] `#FFFFFF` / `#353840` 미사용
- [x] 모든 파일명 영문 소문자·숫자·하이픈 (제출용은 별도 CSV 규칙)
- [x] 카테고리·태그·설명(국/영) 준비 (`assets/stickers.json`)
- [x] 라이선스 문구: 개인·상업 무료, 출처 표시 불필요, 파일 재판매·재배포 금지
- [ ] 미리캔버스 기여자 계정 생성 (면책 확정 후)
- [ ] 제출 당일 파일명 날짜 치환 (면책 확정 후)
- [ ] 1차 20종 심사 제출·결과 기록 (면책 확정 후)
