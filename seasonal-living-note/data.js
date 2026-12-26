/* 제철 살림 수첩 — 12개월 제철 식재료 · 저녁 반찬 조합 · 건강 루틴 데이터 (외부 요청 없음) */
(function () {
  "use strict";

  var CATS = {
    veg: { label: "채소" },
    fruit: { label: "과일" },
    sea: { label: "수산" },
    nut: { label: "버섯·견과" }
  };

  var MONTHS = {
    1: {
      en: "JANUARY", numWord: "첫 번째 달",
      line: "뿌리채소와 겨울 바다가 가장 맛있는 달",
      items: [
        { name: "배추", cat: "veg", tag: "한창", tip: "속이 노랗고 묵직한 것. 김치·겉절이·국" },
        { name: "무", cat: "veg", tag: "한창", tip: "잎이 싱싱하고 단단한 것. 동치미·무국·생채" },
        { name: "시금치", cat: "veg", tag: "한창", tip: "뿌리 끝이 붉고 잎이 두꺼운 것. 나물·된장국" },
        { name: "우엉", cat: "veg", tag: "한창", tip: "껍질을 긁어 물에 담가야 갈변을 막아요. 조림·불고기" },
        { name: "연근", cat: "veg", tag: "한창", tip: "구멍 사이 흙을 빼고 식초물에 담가요. 조림·튀김" },
        { name: "딸기", cat: "fruit", tag: "한창", tip: "설향·죽향 등 향이 진하고 꼭지가 초록인 것" },
        { name: "귤", cat: "fruit", tag: "제철", tip: "들었을 때 가볍고 껍질에 탄력이 있는 것" },
        { name: "대구", cat: "sea", tag: "한창", tip: "살이 희고 탄력 있는 것. 지리·구이·탕" },
        { name: "방어", cat: "sea", tag: "한창", tip: "12~2월 겨울 방어가 기름이 가장 많아요. 구이·회" },
        { name: "꼬막", cat: "sea", tag: "제철", tip: "껍질에 진흙·이물이 없고 입을 다문 것. 삶아 무침" },
        { name: "굴", cat: "sea", tag: "한창", tip: "알이 통통하고 맑은 것. 굴전·굴국" }
      ],
      living: "새해 첫 장보기는 뿌리채소부터. 무·우엉·연근을 사 두면 국과 조림이 든든해요.",
      store: "베란다가 영하로 떨어지면 뿌리채소는 신문지에 싸서 실내 서늘한 곳에 두세요."
    },
    2: {
      en: "FEBRUARY", numWord: "두 번째 달",
      line: "봄의 문턱, 냉이·달래·봄동이 올라오는 달",
      items: [
        { name: "냉이", cat: "veg", tag: "한창", tip: "뿌리 향이 진하고 잎이 퍼지지 않은 것. 된장국·무침" },
        { name: "달래", cat: "veg", tag: "한창", tip: "알뿌리가 단단하고 잎이 곧은 것. 달래장·무침·불고기" },
        { name: "봄동", cat: "veg", tag: "한창", tip: "겉잎이 연둣빛이고 결이 단단한 것. 겉절이·된장국" },
        { name: "시금치", cat: "veg", tag: "한창", tip: "봄 시금치는 잎이 부드러워요. 나물·된장국" },
        { name: "무", cat: "veg", tag: "제철", tip: "겨울 무의 마지막 단맛. 생채·깍두기" },
        { name: "딸기", cat: "fruit", tag: "한창", tip: "당도가 오르는 시기. 우유·샐러드" },
        { name: "한라봉", cat: "fruit", tag: "한창", tip: "들었을 때 묵직하고 껍질에 탄력 있는 것" },
        { name: "도미", cat: "sea", tag: "제철", tip: "참돔 살집이 오르는 시기. 구이·조림" },
        { name: "대구", cat: "sea", tag: "제철", tip: "2월까지 지리·탕으로 제맛" },
        { name: "꼬막", cat: "sea", tag: "한창", tip: "살이 차는 때. 삶아 무침" }
      ],
      living: "냉이·달래는 흙을 털고 물에 두세 번만 헹궈야 향이 살아요.",
      store: "한라봉은 신문지에 싸 실온에 두면 향이 좋아요."
    },
    3: {
      en: "MARCH", numWord: "세 번째 달",
      line: "봄나물이 돋고 바다도 봄맛을 내는 달",
      items: [
        { name: "냉이", cat: "veg", tag: "한창", tip: "향이 가장 진한 때. 된장국·무침" },
        { name: "달래", cat: "veg", tag: "한창", tip: "알뿌리가 통통한 것. 달래장·무침" },
        { name: "봄동", cat: "veg", tag: "제철", tip: "단맛이 가장 오르는 마지막 봄동. 겉절이" },
        { name: "쑥", cat: "veg", tag: "한창", tip: "어린 잎이 연한 것. 된장국·떡·전" },
        { name: "취나물", cat: "veg", tag: "제철", tip: "잎이 연하고 줄기가 곧은 것. 나물무침" },
        { name: "미나리", cat: "veg", tag: "제철", tip: "줄기가 아삭하고 향이 좋은 것. 무침·국" },
        { name: "딸기", cat: "fruit", tag: "제철", tip: "끝물로 당도가 높아지는 시기. 잼·주스" },
        { name: "도다리", cat: "sea", tag: "한창", tip: "3~5월 살이 통통. 구이·찜" },
        { name: "조기", cat: "sea", tag: "제철", tip: "살이 연한 참조기. 구이·조림" },
        { name: "바지락", cat: "sea", tag: "제철", tip: "해감이 잘 된 것. 국·칼국수" }
      ],
      living: "봄나물이 가장 부드러운 시기. 데쳐서 소금·참기름만 더해도 반찬이 돼요.",
      store: "냉이는 뿌리를 자르지 말고 물에 담가야 향이 오래가요."
    },
    4: {
      en: "APRIL", numWord: "네 번째 달",
      line: "두릅·미나리·쭈꾸미, 봄의 제맛이 모이는 달",
      items: [
        { name: "두릅", cat: "veg", tag: "한창", tip: "순이 벌어지지 않고 잎이 붉은 것. 데쳐 전·산적" },
        { name: "미나리", cat: "veg", tag: "한창", tip: "줄기가 가늘고 수분이 많은 것. 무침·국" },
        { name: "쑥", cat: "veg", tag: "제철", tip: "어린 잎. 국·전" },
        { name: "달래", cat: "veg", tag: "제철", tip: "끝물 달래. 장·무침" },
        { name: "봄동", cat: "veg", tag: "제철", tip: "마지막 봄동. 겉절이" },
        { name: "열무", cat: "veg", tag: "제철", tip: "잎이 연하고 뿌리가 흰 것. 물김치·겉절이" },
        { name: "딸기", cat: "fruit", tag: "한창", tip: "4월까지 향 좋은 딸기" },
        { name: "쭈꾸미", cat: "sea", tag: "한창", tip: "3~5월 알이 찬 봄 쭈꾸미. 볶음·숙회" },
        { name: "도다리", cat: "sea", tag: "한창", tip: "산란 전 살이 통통. 구이·찜" },
        { name: "조기", cat: "sea", tag: "제철", tip: "참조기 구이" }
      ],
      living: "쭈꾸미는 끓는 물에 30초만 데치면 질기지 않아요.",
      store: "두릅은 데친 뒤 바로 찬물에 식혀 냉동하면 오래 두고 먹어요."
    },
    5: {
      en: "MAY", numWord: "다섯 번째 달",
      line: "햇양파·햇마늘·매실, 햇살이 들어오는 달",
      items: [
        { name: "매실", cat: "fruit", tag: "한창", tip: "5~6월 초록 매실. 청·장아찌·효소" },
        { name: "햇양파", cat: "veg", tag: "한창", tip: "속이 단단하고 꼭지가 마른 것. 장아찌·볶음" },
        { name: "햇마늘", cat: "veg", tag: "한창", tip: "알이 통통하고 피가 단단한 것. 장아찌·구이" },
        { name: "햇감자", cat: "veg", tag: "한창", tip: "눈이 얕고 껍질이 얇은 것. 조림·국" },
        { name: "열무", cat: "veg", tag: "한창", tip: "겉절이·물김치로 제맛" },
        { name: "미나리", cat: "veg", tag: "제철", tip: "끝물 미나리. 국·나물" },
        { name: "오이", cat: "veg", tag: "제철", tip: "가시가 살아 있고 단단한 것. 무침" },
        { name: "아스파라거스", cat: "veg", tag: "제철", tip: "순이 단단하고 팁이 자주색. 구이·볶음" },
        { name: "쭈꾸미", cat: "sea", tag: "한창", tip: "알이 통통한 봄 쭈꾸미. 볶음" },
        { name: "병어", cat: "sea", tag: "한창", tip: "5~6월 살이 오른 병어. 구이·조림" },
        { name: "딸기", cat: "fruit", tag: "제철", tip: "끝물 딸기. 잼·스무디" }
      ],
      living: "매실 청은 씻어 물기를 완전히 말린 뒤 담가야 곰팡이가 안 생겨요.",
      store: "햇양파·햇마늘은 바람이 잘 통하는 그늘에서 말려야 오래가요."
    },
    6: {
      en: "JUNE", numWord: "여섯 번째 달",
      line: "햇감자·매실·참외, 초여름의 단맛",
      items: [
        { name: "매실", cat: "fruit", tag: "한창", tip: "청 담그기 좋은 때. 은은한 향" },
        { name: "햇감자", cat: "veg", tag: "한창", tip: "껍질이 얇고 속이 촉촉한 것. 조림·국" },
        { name: "햇양파", cat: "veg", tag: "한창", tip: "단맛이 오르는 햇양파. 볶음·장아찌" },
        { name: "햇마늘", cat: "veg", tag: "한창", tip: "알이 단단한 것. 구이·장아찌" },
        { name: "참외", cat: "fruit", tag: "한창", tip: "노랗고 꼭지가 신선한 것. 껍질째 먹는 것" },
        { name: "오이", cat: "veg", tag: "한창", tip: "수분 가득한 여름 오이. 무침" },
        { name: "애호박", cat: "veg", tag: "제철", tip: "꼭지가 달리고 표면이 매끈한 것. 전·찌개" },
        { name: "가지", cat: "veg", tag: "제철", tip: "껍질에 광택이 있는 것. 무침·구이" },
        { name: "열무", cat: "veg", tag: "제철", tip: "겉절이·물김치" },
        { name: "민어", cat: "sea", tag: "제철", tip: "6~8월 여름 민어. 구이·탕" },
        { name: "복분자", cat: "fruit", tag: "제철", tip: "알이 크고 빛깔이 짙은 것. 청·주스" }
      ],
      living: "햇감자는 껍질째 조림하면 속살이 더 쫀득해요.",
      store: "참외는 냉장에서 2~3일 안에 드세요. 오래 두면 향이 줄어요."
    },
    7: {
      en: "JULY", numWord: "일곱 번째 달",
      line: "복숭아·수박·토마토, 여름 제철이 쏟아지는 달",
      items: [
        { name: "복숭아", cat: "fruit", tag: "한창", tip: "향이 좋고 털이 고른 것. 껍질째 잘 씻어요" },
        { name: "참외", cat: "fruit", tag: "한창", tip: "배꼽이 크고 꼭지가 신선한 것" },
        { name: "수박", cat: "fruit", tag: "한창", tip: "두드리면 통통 소리, 꼭지가 마른 것" },
        { name: "토마토", cat: "veg", tag: "한창", tip: "단단하고 무게 있는 것" },
        { name: "옥수수", cat: "veg", tag: "제철", tip: "껍질이 초록이고 수염이 갈색인 것" },
        { name: "가지", cat: "veg", tag: "한창", tip: "광택 있고 통통한 것. 무침·구이" },
        { name: "오이", cat: "veg", tag: "한창", tip: "아침에 딴 듯 싱싱한 것. 무침" },
        { name: "애호박", cat: "veg", tag: "제철", tip: "전·찌개" },
        { name: "열무", cat: "veg", tag: "제철", tip: "시원한 열무물김치" },
        { name: "민어", cat: "sea", tag: "한창", tip: "여름 민어. 구이·탕" },
        { name: "갈치", cat: "sea", tag: "제철", tip: "제주 여름 갈치. 구이" }
      ],
      living: "복숭아는 먹기 전까지 냉장 대신 서늘한 곳에 두는 게 향이 좋아요.",
      store: "수박 자른 건 랩을 씌워 1~2일 안에 드세요."
    },
    8: {
      en: "AUGUST", numWord: "여덟 번째 달",
      line: "복숭아 끝물·포도·옥수수, 늦여름 수확의 달",
      items: [
        { name: "복숭아", cat: "fruit", tag: "한창", tip: "늦복숭아는 더 달아요. 향 좋은 것" },
        { name: "포도", cat: "fruit", tag: "제철", tip: "송이가 성기고 껍질에 하얀 가루가 덮인 것" },
        { name: "수박", cat: "fruit", tag: "한창", tip: "끝물 수박. 소리가 통통한 것" },
        { name: "참외", cat: "fruit", tag: "제철", tip: "노란 것. 꼭지 신선한 것" },
        { name: "토마토", cat: "veg", tag: "한창", tip: "완숙 토마토" },
        { name: "옥수수", cat: "veg", tag: "한창", tip: "찌자마자 먹으면 단맛이 최고" },
        { name: "가지", cat: "veg", tag: "한창", tip: "가을 가지가 살이 오르는 때" },
        { name: "오이", cat: "veg", tag: "제철", tip: "아삭한 것. 무침" },
        { name: "꽁치", cat: "sea", tag: "제철", tip: "가을 꽁치가 오르는 때. 구이" },
        { name: "민어", cat: "sea", tag: "제철", tip: "민어 마지막 제철. 구이·탕" },
        { name: "무화과", cat: "fruit", tag: "제철", tip: "8~10월. 껍질이 말랑한 것" }
      ],
      living: "옥수수는 사자마자 껍질째 쪄서 남은 건 냉동 보관하세요.",
      store: "포도·복숭아는 냉장에서 3~4일, 포도는 씻기 전에 보관하세요."
    },
    9: {
      en: "SEPTEMBER", numWord: "아홉 번째 달",
      line: "포도·배·밤, 가을 수확이 시작되는 달",
      items: [
        { name: "사과", cat: "fruit", tag: "제철", tip: "단단하고 광택 있는 것. 추석 선물" },
        { name: "배", cat: "fruit", tag: "한창", tip: "들었을 때 묵직한 것. 시원한 과즙" },
        { name: "포도", cat: "fruit", tag: "한창", tip: "송이가 성기고 껍질에 가루가 덮인 것" },
        { name: "밤", cat: "nut", tag: "제철", tip: "껍질에 윤기, 알이 꽉 찬 것. 조림·구이" },
        { name: "버섯", cat: "nut", tag: "제철", tip: "느타리·새송이. 갓이 말리지 않은 것" },
        { name: "고구마", cat: "veg", tag: "제철", tip: "표면이 매끈하고 단단한 것. 군고구마·맛탕" },
        { name: "무", cat: "veg", tag: "제철", tip: "가을무. 생채·국" },
        { name: "꽁치", cat: "sea", tag: "한창", tip: "기름이 오른 꽁치. 구이" },
        { name: "전어", cat: "sea", tag: "한창", tip: "9~11월 기름 오른 전어. 구이·회무침" },
        { name: "대하", cat: "sea", tag: "한창", tip: "9~12월 새우. 소금구이·찜" }
      ],
      living: "전어는 손질 없이 소금구이만 해도 가시째 먹기 좋아요.",
      store: "밤은 껍질째 냉동해 두면 조림·구이에 바로 써요."
    },
    10: {
      en: "OCTOBER", numWord: "열 번째 달",
      line: "사과·배·단감·전어, 가을의 풍요가 가득한 달",
      items: [
        { name: "사과", cat: "fruit", tag: "한창", tip: "아삭하고 단단한 것. 주스·샐러드" },
        { name: "배", cat: "fruit", tag: "한창", tip: "묵직하고 껍질이 매끈한 것" },
        { name: "단감", cat: "fruit", tag: "한창", tip: "껍질이 투명하고 단단한 것" },
        { name: "밤", cat: "nut", tag: "한창", tip: "알이 꽉 찬 것. 조림·구이·밥" },
        { name: "버섯", cat: "nut", tag: "한창", tip: "향이 좋은 버섯이 가장 많아요" },
        { name: "고구마", cat: "veg", tag: "한창", tip: "단맛이 오르는 시기" },
        { name: "무", cat: "veg", tag: "한창", tip: "가을무가 단단하고 달아요" },
        { name: "시금치", cat: "veg", tag: "제철", tip: "가을 시금치가 다시 달아요" },
        { name: "꽁치", cat: "sea", tag: "한창", tip: "기름 오른 꽁치. 구이" },
        { name: "전어", cat: "sea", tag: "한창", tip: "전어 제철의 절정" },
        { name: "대하", cat: "sea", tag: "제철", tip: "대하 소금구이·찜" }
      ],
      living: "단감은 사과와 함께 봉지에 두면 2~3일이면 부드러워져요.",
      store: "고구마는 사과와 함께 서늘한 곳에 두면 싹이 나지 않아요."
    },
    11: {
      en: "NOVEMBER", numWord: "열한 번째 달",
      line: "배추·무·단감·굴, 김장과 겨울 바다의 달",
      items: [
        { name: "배추", cat: "veg", tag: "한창", tip: "김장 배추. 속이 꽉 차고 무거운 것" },
        { name: "무", cat: "veg", tag: "한창", tip: "김장 무. 단단하고 매끈한 것" },
        { name: "시금치", cat: "veg", tag: "한창", tip: "뿌리가 붉은 것. 나물·국" },
        { name: "단감", cat: "fruit", tag: "한창", tip: "껍질이 투명한 것" },
        { name: "사과", cat: "fruit", tag: "제철", tip: "저장성 좋은 가을 사과" },
        { name: "유자", cat: "fruit", tag: "한창", tip: "향이 강하고 껍질에 탄력 있는 것. 유자차" },
        { name: "귤", cat: "fruit", tag: "한창", tip: "11월부터 제맛. 껍질 얇고 가벼운 것" },
        { name: "굴", cat: "sea", tag: "한창", tip: "11~3월. 굴전·굴국" },
        { name: "방어", cat: "sea", tag: "한창", tip: "겨울 방어가 기름지기 시작" },
        { name: "꼬막", cat: "sea", tag: "제철", tip: "삶아 무침" },
        { name: "대하", cat: "sea", tag: "제철", tip: "끝물 대하. 소금구이" }
      ],
      living: "김장하고 남은 배추 잎은 배추전으로, 무청은 시래기국으로 아껴 쓰세요.",
      store: "굴·대하·방어는 받은 날 바로 쓰거나 냉동하세요."
    },
    12: {
      en: "DECEMBER", numWord: "열두 번째 달",
      line: "김장 끝, 겨울 바다와 뿌리채소가 깊어지는 달",
      items: [
        { name: "배추", cat: "veg", tag: "한창", tip: "겉절이·찌개·국으로 든든한 겨울 채소" },
        { name: "무", cat: "veg", tag: "한창", tip: "단단하고 매끈한 것. 생채·국·조림" },
        { name: "시금치", cat: "veg", tag: "한창", tip: "뿌리 끝이 붉고 잎이 두꺼운 것" },
        { name: "우엉", cat: "veg", tag: "제철", tip: "껍질을 긁어 물에 담가요. 조림·불고기" },
        { name: "연근", cat: "veg", tag: "한창", tip: "구멍 사이 흙을 빼고 식초물에 담가요. 조림·튀김" },
        { name: "귤", cat: "fruit", tag: "한창", tip: "가볍고 껍질에 탄력 있는 것" },
        { name: "유자", cat: "fruit", tag: "한창", tip: "유자차·청으로 향을 담아요" },
        { name: "딸기", cat: "fruit", tag: "제철", tip: "첫 수확 딸기. 향이 진한 것" },
        { name: "굴", cat: "sea", tag: "한창", tip: "알이 통통하고 맑은 것. 굴전·굴국" },
        { name: "방어", cat: "sea", tag: "한창", tip: "12월 방어가 가장 기름져요. 구이·회" },
        { name: "대구", cat: "sea", tag: "한창", tip: "지리·탕으로 제맛" },
        { name: "꼬막", cat: "sea", tag: "한창", tip: "삶아 양념무침" }
      ],
      living: "굴은 무·대파와 함께 대구지리나 굴국으로 겨울 저녁상에 딱이에요.",
      store: "배추·시금치를 손질해 소분 냉동해 두면 평일 저녁이 10분 빨라져요."
    }
  };

  /* ── 저녁 반찬: 요리 풀 ── */
  var DISHES = {
    /* 사계절 공통 */
    "gyeran-mari": { name: "계란말이", role: "곁들임", mins: 10, ing: ["계란 3개", "대파 약간", "소금"], steps: ["계란을 풀어 대파·소금을 섞어요.", "약불에서 얇게 부쳐 돌돌 말아요."] },
    "gyeran-steam": { name: "계란찜", role: "곁들임", mins: 10, ing: ["계란 3개", "물 1컵", "새우젓 약간"], steps: ["계란에 물을 1:1로 섞어 체에 걸러요.", "약불에서 뚜껑을 덮고 8분 쪄요."] },
    "dubu-buchim": { name: "두부부침", role: "곁들임", mins: 10, ing: ["두부 1모", "식용유", "소금"], steps: ["두부를 1cm로 썰어 물기를 빼요.", "노릇하게 앞뒤로 부쳐 소금을 곁들여요."] },
    "tofu-jorim": { name: "두부조림", role: "메인", mins: 15, ing: ["두부 1모", "양념장(간장·고춧가루·대파)", "물 반 컵"], steps: ["두부를 노릇하게 지져요.", "양념장과 물을 부어 자작하게 조려요."] },
    "kongnamul-guk": { name: "콩나물국", role: "국", mins: 10, ing: ["콩나물 한 줌", "물 3컵", "대파", "간장 약간"], steps: ["콩나물을 물과 함께 넣고 끓여요.", "끓어오르면 대파·간장으로 간을 해요."] },
    "myeolchi-bokkeum": { name: "멸치·견과볶음", role: "밑반찬", mins: 10, ing: ["잔멸치 한 컵", "견과 한 줌", "올리고당·식용유"], steps: ["멸치를 마른 팬에 바짝 볶아요.", "올리고당과 기름을 두른 뒤 견과를 섞어요."] },
    "mu-saengchae": { name: "무생채", role: "무침", mins: 10, ing: ["무 1/3개", "고춧가루·식초·설탕·소금"], steps: ["무를 굵은 채로 썰어요.", "양념에 버무려 5분 재워요."] },
    "mu-guk": { name: "무 맑은국", role: "국", mins: 15, ing: ["무 1/4개", "멸치·다시마 육수", "대파", "국간장"], steps: ["육수에 무를 얇게 썰어 넣어요.", "무가 투명해지면 대파·국간장으로 간해요."] },
    "sigeumchi-namul": { name: "시금치나물", role: "나물", mins: 10, ing: ["시금치 한 단", "참기름·국간장·다진 마늘"], steps: ["시금치를 데쳐 찬물에 헹궈요.", "참기름·국간장·마늘로 무쳐요."] },
    "baechu-geotjeori": { name: "배추겉절이", role: "겉절이", mins: 15, ing: ["배추 1/4포기", "고춧가루·액젓·마늘·생강"], steps: ["배추를 한입 크기로 썰어요.", "양념을 골고루 버무려 바로 먹어요."] },
    "oi-muchim": { name: "오이무침", role: "무침", mins: 10, ing: ["오이 2개", "고춧가루·식초·간장·마늘"], steps: ["오이를 반달로 썰어 소금에 살짝 절여요.", "양념을 넣고 아삭하게 버무려요."] },
    "gaji-namul": { name: "가지무침", role: "무침", mins: 15, ing: ["가지 2개", "대파·간장·들기름·고춧가루"], steps: ["가지를 쪄서 식혀요.", "대파·간장·들기름에 무쳐요."] },
    "hobak-doenjang-guk": { name: "애호박 된장국", role: "국", mins: 15, ing: ["애호박 1/2개", "된장 1큰술", "두부", "대파"], steps: ["된장을 풀어 끓여요.", "애호박·두부를 넣고 한소끔 더 끓여요."] },
    "hobak-jeon": { name: "애호박전", role: "곁들임", mins: 15, ing: ["애호박 1개", "부침가루", "계란", "소금"], steps: ["애호박을 0.5cm로 썰어 밑간해요.", "부침가루→계란 순으로 입혀 노릇하게 부쳐요."] },
    "baechu-doenjang-guk": { name: "배추 된장국", role: "국", mins: 15, ing: ["배추 3장", "된장 1큰술", "두부", "대파"], steps: ["된장을 풀어 끓여요.", "배추·두부를 넣고 익힌 뒤 대파를 올려요."] },
    "gamja-guk": { name: "감자 맑은국", role: "국", mins: 15, ing: ["감자 2개", "멸치육수", "대파", "국간장"], steps: ["육수에 감자를 넣어 익혀요.", "대파·국간장으로 간해요."] },
    "sigeumchi-doenjang-guk": { name: "시금치 된장국", role: "국", mins: 15, ing: ["시금치 한 줌", "된장 1큰술", "두부"], steps: ["된장을 풀어 끓여요.", "시금치와 두부를 넣고 한소끔 끓여요."] },

    /* 1~2월 */
    "ueong-bulgogi": { name: "우엉 소불고기", role: "메인", mins: 20, ing: ["우엉 1/2대", "소고기 불고기감 200g", "양파 1/2개", "간장 양념"], steps: ["우엉을 껍질 벗겨 얇게 썰어요.", "불고기감과 우엉을 간장 양념에 볶아요."] },
    "bangeo-gui": { name: "방어 소금구이", role: "구이", mins: 15, ing: ["방어 살 2토막", "소금", "레몬 약간"], steps: ["방어에 소금을 살짝 뿌려요.", "예열한 팬에 노릇하게 구워요."] },
    "kkotbaek-muchim": { name: "꼬막 양념무침", role: "무침", mins: 20, ing: ["꼬막 500g", "쪽파", "초고추장(고추장·식초·설탕)"], steps: ["꼬막을 소금물에 삶아 식혀요.", "쪽파와 초고추장으로 버무려요."] },
    "yeongeun-dubu-jorim": { name: "연근 두부조림", role: "메인", mins: 20, ing: ["연근 1/2개", "두부 1/2모", "간장·올리고당"], steps: ["연근을 얇게 썰어 데쳐요.", "두부와 함께 간장 양념에 조려요."] },
    "dallae-bulgogi": { name: "달래 간장불고기", role: "메인", mins: 20, ing: ["달래 한 줌", "소고기 불고기감 200g", "양파", "간장"], steps: ["달래를 씻어 4cm로 썰어요.", "불고기감을 볶다가 달래를 마지막에 넣어요."] },
    "naengi-doenjang-guk": { name: "냉이 된장국", role: "국", mins: 15, ing: ["냉이 한 줌", "된장 1큰술", "두부"], steps: ["냉이를 다듬어 씻어요.", "된장 푼 물에 냉이·두부를 넣고 끓여요."] },
    "bomdong-geotjeori": { name: "봄동 겉절이", role: "겉절이", mins: 15, ing: ["봄동 1/2포기", "고춧가루·액젓·올리고당"], steps: ["봄동을 한입 크기로 썰어요.", "액젓·고춧가루 양념에 버무려요."] },
    "domi-gui": { name: "도미 소금구이", role: "구이", mins: 15, ing: ["도미 살 2토막", "소금", "레몬"], steps: ["도미에 소금을 뿌려 10분 둬요.", "중불에서 껍질이 바삭하게 구워요."] },
    "dallae-muchim": { name: "달래 초고추장 무침", role: "무침", mins: 10, ing: ["달래 한 줌", "초고추장", "통깨"], steps: ["달래를 먹기 좋게 썰어요.", "초고추장에 살짝 무쳐요."] },

    /* 3월 */
    "jjukumi-bokkeum": { name: "쭈꾸미 볶음", role: "메인", mins: 20, ing: ["쭈꾸미 300g", "양파", "고추장·고춧가루·올리고당"], steps: ["쭈꾸미를 씻어 물기를 빼요.", "양념을 넣고 센 불에 빠르게 볶아요."] },
    "ssuk-doenjang-guk": { name: "쑥 된장국", role: "국", mins: 15, ing: ["쑥 한 줌", "된장 1큰술", "두부"], steps: ["쑥을 데쳐 찬물에 헹궈요.", "된장 푼 물에 쑥·두부를 넣고 끓여요."] },
    "chwinamul-muchim": { name: "취나물 무침", role: "나물", mins: 10, ing: ["데친 취나물 한 줌", "간장·들기름·마늘"], steps: ["데친 취나물의 물기를 짜요.", "들기름·간장으로 무쳐요."] },
    "minari-muchim": { name: "미나리 무침", role: "무침", mins: 10, ing: ["미나리 한 단", "초고추장", "통깨"], steps: ["미나리를 4cm로 썰어요.", "초고추장에 버무려요."] },

    /* 4월 */
    "dureup-jeon": { name: "두릅전", role: "곁들임", mins: 15, ing: ["두릅 10개", "부침가루", "계란", "소금"], steps: ["두릅 밑동을 다듬어 반으로 잘라요.", "부침가루→계란 입혀 노릇하게 부쳐요."] },
    "dureup-sanjeok": { name: "두릅 소고기 산적", role: "메인", mins: 20, ing: ["두릅 8개", "소고기 200g", "간장·올리고당"], steps: ["두릅을 데쳐 물기를 빼요.", "재운 소고기와 함께 꼬치에 꿰어 구워요."] },
    "doda-ri-gui": { name: "도다리 구이", role: "구이", mins: 15, ing: ["도다리 1마리", "소금", "레몬"], steps: ["도다리에 소금을 뿌려요.", "중불에서 양면을 노릇하게 구워요."] },
    "yeolmu-geotjeori": { name: "열무 겉절이", role: "겉절이", mins: 15, ing: ["열무 한 단", "고춧가루·액젓·마늘"], steps: ["열무를 소금에 살짝 절여요.", "양념에 버무려 바로 먹어요."] },

    /* 5월 */
    "dwaeji-gochu-bulgogi": { name: "돼지고기 고추장불고기", role: "메인", mins: 20, ing: ["돼지고기 300g", "햇양파 1개", "고추장·고춧가루·올리고당"], steps: ["고기를 양념에 10분 재워요.", "양파와 함께 센 불에 볶아요."] },
    "gamja-doenjang-guk": { name: "햇감자 된장국", role: "국", mins: 20, ing: ["햇감자 2개", "된장 1큰술", "애호박", "대파"], steps: ["감자를 깍둑썰어요.", "된장 푼 물에 감자·애호박을 익혀요."] },
    "byeong-eo-gui": { name: "병어 구이", role: "구이", mins: 15, ing: ["병어 2마리", "소금", "레몬"], steps: ["병어에 소금을 뿌려요.", "중불에서 양면을 구워요."] },
    "hatae-gamja-jorim": { name: "햇감자 조림", role: "메인", mins: 20, ing: ["햇감자 5개", "간장·올리고당·물", "통깨"], steps: ["햇감자는 껍질째 깨끗이 씻어요.", "간장·물을 붓고 윤기 나게 조려요."] },
    "minari-bajirak-guk": { name: "바지락 미나리국", role: "국", mins: 15, ing: ["바지락 한 줌", "미나리 한 줌", "대파", "국간장"], steps: ["바지락을 해감해요.", "입이 벌어지면 미나리·대파를 넣어요."] },

    /* 6월 */
    "dwaeji-ganjang-bokkeum": { name: "돼지고기 간장불고기", role: "메인", mins: 20, ing: ["돼지고기 300g", "햇양파", "햇마늘", "간장·올리고당"], steps: ["고기를 간장 양념에 재워요.", "양파·마늘과 함께 볶아요."] },
    "hatae-gamja-guk": { name: "햇감자 맑은국", role: "국", mins: 15, ing: ["햇감자 2개", "멸치육수", "대파", "국간장"], steps: ["육수에 감자를 넣어 익혀요.", "대파·국간장으로 간해요."] },
    "mineo-gui": { name: "민어 구이", role: "구이", mins: 15, ing: ["민어 살 2토막", "소금", "레몬"], steps: ["민어에 소금을 뿌려요.", "중불에서 속까지 익게 구워요."] },

    /* 7월 */
    "dwaeji-doenjang-gui": { name: "돼지고기 된장구이", role: "메인", mins: 20, ing: ["돼지고기 목살 300g", "된장·맛술·올리고당", "상추"], steps: ["된장 양념에 고기를 재워요.", "팬에 노릇하게 구워 상추에 싸 먹어요."] },
    "gaji-doenjang-gui": { name: "가지 된장구이", role: "메인", mins: 15, ing: ["가지 2개", "된장·올리고당·참기름"], steps: ["가지를 반으로 갈라 칼집을 내요.", "된장 양념을 올려 노릇하게 구워요."] },
    "galchi-gui": { name: "갈치 구이", role: "구이", mins: 15, ing: ["갈치 2토막", "소금", "레몬"], steps: ["갈치를 씻어 물기를 빼요.", "소금을 뿌려 노릇하게 구워요."] },

    /* 8월 */
    "kkongchi-gui": { name: "꽁치 소금구이", role: "구이", mins: 15, ing: ["꽁치 2마리", "소금", "레몬"], steps: ["꽁치를 씻어 물기를 빼요.", "소금을 뿌려 노릇하게 구워요."] },
    "oksusu-jeon": { name: "옥수수전", role: "곁들임", mins: 15, ing: ["옥수수 알 1컵", "부침가루", "계란", "소금"], steps: ["옥수수 알을 칼로 떼어내요.", "반죽에 섞어 노릇하게 부쳐요."] },

    /* 9~10월 */
    "dwaeji-bulgogi": { name: "돼지고기 불고기", role: "메인", mins: 20, ing: ["돼지고기 300g", "양파", "버섯", "간장·올리고당"], steps: ["고기를 간장 양념에 재워요.", "양파·버섯과 함께 볶아요."] },
    "jeoneo-gui": { name: "전어 소금구이", role: "구이", mins: 15, ing: ["전어 5마리", "소금", "레몬"], steps: ["전어를 씻어 물기를 빼요.", "소금을 뿌려 바삭하게 구워요."] },
    "daeha-gui": { name: "대하 소금구이", role: "구이", mins: 15, ing: ["대하 10마리", "소금", "레몬"], steps: ["대하를 씻어 물기를 빼요.", "소금을 뿌려 앞뒤로 구워요."] },
    "beoseot-jeon": { name: "버섯전", role: "곁들임", mins: 15, ing: ["새송이·느타리버섯 한 줌", "부침가루", "계란"], steps: ["버섯을 찢어 부침가루를 묻혀요.", "계란 옷을 입혀 노릇하게 부쳐요."] },
    "soegogi-beoseot-bulgogi": { name: "소고기 버섯 불고기", role: "메인", mins: 20, ing: ["소고기 불고기감 200g", "표고·새송이버섯", "양파", "간장"], steps: ["버섯을 썰어요.", "고기와 함께 간장 양념에 볶아요."] },
    "dubu-beoseot-jorim": { name: "두부 버섯조림", role: "메인", mins: 20, ing: ["두부 1모", "버섯 한 줌", "간장·올리고당"], steps: ["두부를 지지고 버섯을 썰어요.", "간장 양념에 자작하게 조려요."] },

    /* 11~12월 */
    "dwaeji-kimchi-jjigae": { name: "돼지고기 김치찌개", role: "메인", mins: 25, ing: ["묵은지 1/4포기", "돼지고기 200g", "두부", "대파"], steps: ["김치와 돼지고기를 먼저 볶아요.", "물을 붓고 끓인 뒤 두부·대파를 넣어요."] },
    "gul-jeon": { name: "굴전", role: "곁들임", mins: 20, ing: ["굴 200g", "부침가루", "계란", "소금"], steps: ["굴을 소금물에 살살 씻어요.", "부침가루→계란 입혀 노릇하게 부쳐요."] },
    "mu-dubu-jorim": { name: "무 두부조림", role: "메인", mins: 20, ing: ["무 1/4개", "두부 1/2모", "간장·올리고당·대파"], steps: ["무를 두툼하게 썰어요.", "두부와 함께 간장 양념에 조려요."] },
    "baechu-jeon": { name: "배추전", role: "곁들임", mins: 15, ing: ["배추 잎 4장", "부침가루", "계란"], steps: ["배추 잎을 반으로 잘라요.", "부침가루·계란 입혀 노릇하게 부쳐요."] },
    "daegu-jiri": { name: "대구 맑은지리", role: "국", mins: 25, ing: ["대구 1마리", "무 1/4개", "대파", "된장 약간"], steps: ["무를 큼직하게 썰어 국물을 우려요.", "대구를 넣고 익으면 대파를 올려요."] }
  };

  /* ── 월별 저녁 조합 (각 달 3가지: 고기·든든 / 생선·해산물 / 채소·가벼움) ── */
  var COMBOS = {
    1: [
      { id: "m01a", title: "우엉 불고기 든든 겨울상", tags: ["meat"], dishes: ["ueong-bulgogi", "baechu-doenjang-guk", "sigeumchi-namul", "gyeran-mari"] },
      { id: "m01b", title: "방어·꼬막 겨울 바다상", tags: ["fish"], dishes: ["bangeo-gui", "mu-guk", "kkotbaek-muchim", "mu-saengchae"] },
      { id: "m01c", title: "연근·두부 가벼운 상", tags: ["veg"], dishes: ["yeongeun-dubu-jorim", "kongnamul-guk", "baechu-geotjeori", "myeolchi-bokkeum"] }
    ],
    2: [
      { id: "m02a", title: "달래 불고기 봄맞이상", tags: ["meat"], dishes: ["dallae-bulgogi", "naengi-doenjang-guk", "bomdong-geotjeori", "gyeran-steam"] },
      { id: "m02b", title: "도미·꼬막 담백상", tags: ["fish"], dishes: ["domi-gui", "mu-guk", "kkotbaek-muchim", "sigeumchi-namul"] },
      { id: "m02c", title: "봄동·두부 반찬상", tags: ["veg"], dishes: ["tofu-jorim", "kongnamul-guk", "dallae-muchim", "bomdong-geotjeori"] }
    ],
    3: [
      { id: "m03a", title: "쭈꾸미·냉이 봄바다상", tags: ["fish"], dishes: ["jjukumi-bokkeum", "naengi-doenjang-guk", "minari-muchim", "gyeran-mari"] },
      { id: "m03b", title: "달래 불고기·취나물상", tags: ["meat"], dishes: ["dallae-bulgogi", "ssuk-doenjang-guk", "chwinamul-muchim", "gyeran-steam"] },
      { id: "m03c", title: "봄나물 초간단상", tags: ["veg"], dishes: ["tofu-jorim", "kongnamul-guk", "minari-muchim", "dubu-buchim"] }
    ],
    4: [
      { id: "m04a", title: "도다리·두릅 봄상", tags: ["fish"], dishes: ["doda-ri-gui", "naengi-doenjang-guk", "dureup-jeon", "minari-muchim"] },
      { id: "m04b", title: "두릅 산적 봄기운상", tags: ["meat"], dishes: ["dureup-sanjeok", "hobak-doenjang-guk", "chwinamul-muchim", "gyeran-steam"] },
      { id: "m04c", title: "열무·두부 초간단상", tags: ["veg"], dishes: ["tofu-jorim", "kongnamul-guk", "yeolmu-geotjeori", "dubu-buchim"] }
    ],
    5: [
      { id: "m05a", title: "돼지고기 불고기·햇감자상", tags: ["meat"], dishes: ["dwaeji-gochu-bulgogi", "gamja-doenjang-guk", "yeolmu-geotjeori", "gyeran-mari"] },
      { id: "m05b", title: "병어·쭈꾸미 바다상", tags: ["fish"], dishes: ["byeong-eo-gui", "minari-bajirak-guk", "jjukumi-bokkeum", "oi-muchim"] },
      { id: "m05c", title: "햇감자 조림 반찬상", tags: ["veg"], dishes: ["hatae-gamja-jorim", "hobak-doenjang-guk", "minari-muchim", "dubu-buchim"] }
    ],
    6: [
      { id: "m06a", title: "돼지고기 간장불고기상", tags: ["meat"], dishes: ["dwaeji-ganjang-bokkeum", "hatae-gamja-guk", "yeolmu-geotjeori", "gyeran-mari"] },
      { id: "m06b", title: "민어·애호박 바다상", tags: ["fish"], dishes: ["mineo-gui", "hobak-doenjang-guk", "gaji-namul", "dubu-buchim"] },
      { id: "m06c", title: "애호박전·열무 초간단상", tags: ["veg"], dishes: ["hobak-jeon", "kongnamul-guk", "oi-muchim", "dubu-buchim"] }
    ],
    7: [
      { id: "m07a", title: "돼지고기 된장구이 쌈상", tags: ["meat"], dishes: ["dwaeji-doenjang-gui", "hobak-doenjang-guk", "oi-muchim", "gyeran-mari"] },
      { id: "m07b", title: "갈치·가지 여름상", tags: ["fish"], dishes: ["galchi-gui", "kongnamul-guk", "gaji-namul", "dubu-buchim"] },
      { id: "m07c", title: "가지 된장구이 초간단상", tags: ["veg"], dishes: ["gaji-doenjang-gui", "kongnamul-guk", "oi-muchim", "gyeran-steam"] }
    ],
    8: [
      { id: "m08a", title: "고추장불고기 여름입맛상", tags: ["meat"], dishes: ["dwaeji-gochu-bulgogi", "hobak-doenjang-guk", "oi-muchim", "gyeran-steam"] },
      { id: "m08b", title: "꽁치·가지 구이상", tags: ["fish"], dishes: ["kkongchi-gui", "kongnamul-guk", "gaji-namul", "dubu-buchim"] },
      { id: "m08c", title: "옥수수전·오이무침 초간단상", tags: ["veg"], dishes: ["oksusu-jeon", "kongnamul-guk", "oi-muchim", "gyeran-mari"] }
    ],
    9: [
      { id: "m09a", title: "돼지고기 불고기·버섯상", tags: ["meat"], dishes: ["dwaeji-bulgogi", "sigeumchi-doenjang-guk", "mu-saengchae", "gyeran-mari"] },
      { id: "m09b", title: "전어·대하 가을바다상", tags: ["fish"], dishes: ["jeoneo-gui", "kongnamul-guk", "daeha-gui", "dubu-buchim"] },
      { id: "m09c", title: "버섯전·감자국 채소상", tags: ["veg"], dishes: ["beoseot-jeon", "gamja-guk", "sigeumchi-namul", "dubu-buchim"] }
    ],
    10: [
      { id: "m10a", title: "소고기 버섯불고기상", tags: ["meat"], dishes: ["soegogi-beoseot-bulgogi", "sigeumchi-doenjang-guk", "mu-saengchae", "gyeran-steam"] },
      { id: "m10b", title: "전어·꽁치 가을상", tags: ["fish"], dishes: ["jeoneo-gui", "kongnamul-guk", "sigeumchi-namul", "dubu-buchim"] },
      { id: "m10c", title: "두부 버섯조림상", tags: ["veg"], dishes: ["dubu-beoseot-jorim", "kongnamul-guk", "baechu-geotjeori", "mu-saengchae"] }
    ],
    11: [
      { id: "m11a", title: "김장철 김치찌개상", tags: ["meat"], dishes: ["dwaeji-kimchi-jjigae", "baechu-geotjeori", "gyeran-mari", "myeolchi-bokkeum"] },
      { id: "m11b", title: "굴전·방어 겨울바다상", tags: ["fish"], dishes: ["gul-jeon", "bangeo-gui", "mu-guk", "sigeumchi-namul"] },
      { id: "m11c", title: "무·배추 채소상", tags: ["veg"], dishes: ["mu-dubu-jorim", "baechu-jeon", "kongnamul-guk", "mu-saengchae"] }
    ],
    12: [
      { id: "m12a", title: "굴전·대구 겨울상", tags: ["fish"], dishes: ["gul-jeon", "daegu-jiri", "mu-saengchae", "gyeran-steam"] },
      { id: "m12b", title: "우엉 불고기 겨울상", tags: ["meat"], dishes: ["ueong-bulgogi", "baechu-doenjang-guk", "sigeumchi-namul", "gyeran-mari"] },
      { id: "m12c", title: "연근·두부 반찬상", tags: ["veg"], dishes: ["yeongeun-dubu-jorim", "kongnamul-guk", "baechu-geotjeori", "myeolchi-bokkeum"] }
    ]
  };

  var DINNER_FILTERS = [
    { id: "all", label: "전체" },
    { id: "meat", label: "고기·든든" },
    { id: "fish", label: "생선·해산물" },
    { id: "veg", label: "채소·가벼움" }
  ];

  /* ── 장보기 카테고리 ── */
  var SHOP_CATS = [
    { id: "veg", label: "채소" },
    { id: "fruit", label: "과일" },
    { id: "meat", label: "정육·수산" },
    { id: "fresh", label: "두부·계란" },
    { id: "grain", label: "곡류·양념" },
    { id: "living", label: "생활용품" }
  ];

  /* ── 건강 루틴: 관절 스트레칭 3종 ── */
  var STRETCHES = [
    { id: "neck", name: "목·어깨 돌리기", how: "숨을 내쉬며 천천히 10바퀴, 양방향", mins: "1분" },
    { id: "knee", name: "의자 앉아 무릎 펴기", how: "발끝을 당기며 다리를 펴 5초 유지 × 10회", mins: "2분" },
    { id: "calf", name: "종아리·발목 스트레칭", how: "벽을 짚고 한 발씩 뒤꿈치를 눌러 15초 × 3회", mins: "1분" }
  ];

  window.SEASON_DATA = {
    CATS: CATS,
    MONTHS: MONTHS,
    DISHES: DISHES,
    COMBOS: COMBOS,
    DINNER_FILTERS: DINNER_FILTERS,
    SHOP_CATS: SHOP_CATS,
    STRETCHES: STRETCHES
  };
})();
