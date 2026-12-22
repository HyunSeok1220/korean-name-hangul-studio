/* 마음쉼 처방전 — 콘텐츠 데이터 (웹 · 피클 미니앱 · 토스 미니앱 공용)
 * 서지정보는 healing-music-hub/research-archive.md (2026-12-21 검증)에서 옮김.
 * 모든 문구는 의학적 진단·치료가 아닌 '돌봄 참고'입니다. */
(function (global) {
  'use strict';

  var HM_DATA = {
    updated: '2026-12-21',
    updatedLabel: '2026년 12월 21일',

    tracks: [
      {
        id: '01',
        file: 'audio/01-rain-piano.mp3',
        title: '빗소리와 어쿠스틱 피아노',
        kicker: '머리가 맑아지는',
        bpm: '60~70 BPM',
        seconds: 180,
        desc: '잔잔히 내리는 빗소리 위로 맑은 어쿠스틱 피아노가 흐르는 느린 곡이에요. 머리가 무겁고 지끈거릴 때, 조명을 낮추고 창밖을 보며 듣기 좋아요.',
        ev: ['s7', 's1', 's5']
      },
      {
        id: '02',
        file: 'audio/02-cello-lofi.mp3',
        title: '따뜻한 첼로와 로파이 패드',
        kicker: '마음을 안아주는',
        bpm: '60~70 BPM',
        seconds: 180,
        desc: '포근한 첼로 선율과 은은한 로파이 패드가 마음의 긴장을 천천히 풀어 주는 곡이에요. 마음이 답답하거나 지칠 때, 두 손으로 따뜻한 차를 감싸고 들어 보세요.',
        ev: ['s2', 's3', 's4']
      },
      {
        id: '03',
        file: 'audio/03-night-ambient.mp3',
        title: '밤의 앰비언트',
        kicker: '깊은 숨을 돕는',
        bpm: '약 60 BPM',
        seconds: 176,
        desc: '은은한 드론과 멀리 들리는 오션 웨이브, 드문드문 울리는 차임이 잠들기 전 마음을 가라앉히는 곡이에요. 불을 끄고 숨을 길게 내쉬며 들어 보세요.',
        ev: ['s6', 's5', 's15']
      }
    ],

    states: [
      {
        id: 'head',
        label: '머리 지끈',
        sub: '관자놀이·뒷목이 조이듯 지끈거려요',
        icon: 'temple',
        track: '01',
        altTrack: '02',
        summary: '머리 주변 근육이 긴장하고 생각이 과열된 상태예요. 빛과 소음을 조금 낮추고, 느린 숨으로 몸의 힘부터 빼 보세요.',
        routine: [
          { t: '물 한 컵 천천히 마시기', d: '탈수는 두통을 키울 수 있어요. 한 모금씩 천천히.', ev: ['s17'] },
          { t: '4초 들이쉬고 6초 내쉬는 숨 6번', d: '어깨를 내리고 날숨을 들이쉬는 것보다 길게.', ev: ['s5'] },
          { t: '관자놀이·뒷목 가볍게 풀기', d: '양손 끝으로 원을 그리며 30초씩. 통증이 심해지면 멈추기.', ev: ['s31'] }
        ],
        foods: [
          { n: '시금치·아몬드·통곡물', why: '마그네슘 — 편두통 환자에서 결핍이 흔해요', ev: ['s11'] },
          { n: '물 한 컵 (하루 1.5L 더)', why: '수분 섭취가 두통 삶의 질을 도왔어요', ev: ['s17'] },
          { n: '달걀·두부·콩나물국', why: '부드러운 단백질로 혈당 흔들림 줄이기', ev: ['s19'] }
        ],
        teas: [
          { n: '따뜻한 생강차', d: '속을 데워 순환을 돕는 전통 음료' },
          { n: '국화차', d: '한의학에서 머리·눈의 열을 내리는 차로 쓰여 왔어요' }
        ],
        avoid: '카페인 과음·늦은 술·오래 보는 화면은 오늘만 잠깐 줄여 보세요.'
      },
      {
        id: 'heart',
        label: '마음 답답',
        sub: '가슴이 답답하고 생각이 많아져요',
        icon: 'heart',
        track: '02',
        altTrack: '03',
        summary: '긴장과 걱정으로 가슴·어깨가 굳어 있기 쉬운 상태예요. 생각을 잠시 종이에 내려놓고, 따뜻한 것을 손에 쥐고 들려 보세요.',
        routine: [
          { t: '지금 감정에 이름 붙이기', d: '"답답해", "서운해", "지쳤어" — 한 단어라도 좋아요.', ev: ['s21'] },
          { t: '걱정을 3줄만 적고 접어 두기', d: '머릿속에서 맴도는 생각을 종이로 내리면 과열이 식어요.', ev: ['s21'] },
          { t: '따뜻한 차를 두 손으로 감싸고 5분', d: '온기와 향에 집중하면 생각이 잠시 멈춰요.', ev: ['s15'] }
        ],
        foods: [
          { n: '녹차·말차 3~4잔', why: 'L-테아닌 — 200mg/일 연구에서 불안·수면 개선 (차 한 잔은 8~30mg)', ev: ['s12'] },
          { n: '고등어·꽁치·들깨·호두', why: '오메가3 — RCT에서 불안 증상 20% 감소', ev: ['s14'] },
          { n: '채소·통곡물·생선 한 끼', why: '지중해식 식단 12주 RCT에서 우울 점수 개선', ev: ['s18'] }
        ],
        teas: [
          { n: '카모마일차', d: '범불안장애 RCT에서 완만한 항불안 효과', ev: ['s15'] },
          { n: '라벤더차 (은은하게)', d: '라벤더 오일 제제 RCT에서 불안·수면 개선 — 향으로도 편안함을', ev: ['s16'] }
        ],
        avoid: '커피·에너지드링크·단 음료로 기분을 잠깐 덮지 않기.'
      },
      {
        id: 'sleep',
        label: '불면',
        sub: '잠이 잘 오지 않고 뒤척여요',
        icon: 'moon',
        track: '03',
        altTrack: '02',
        summary: '몸은 피곤한데 머리는 깨어 있는 상태예요. 잠을 억지로 청하지 말고, 화면과 불빛을 줄인 채 느린 리듬으로 곁을 내어 주세요.',
        routine: [
          { t: '자기 30분 전 조명 낮추고 화면 멀리', d: '빛을 줄이면 몸이 밤을 알아차려요.' },
          { t: '4-7-8 호흡 4번', d: '4초 들이쉬고 7초 멈춤, 8초 내쉬기. 어지러우면 멈추세요.', ev: ['s5'] },
          { t: '취침 전 30분, 03번 트랙 크게 듣기', d: '이완 음악은 수면의 질을 도운 연구가 있어요.', ev: ['s6'] }
        ],
        foods: [
          { n: '따뜻한 우유·두부·바나나', why: '트립토판 — 세로토닌·멜라토닌의 원료', ev: ['s13'] },
          { n: '귀리·통곡물 저녁 (적게)', why: '잠들기 3시간 전 가벼운 한 끼' },
          { n: '호박씨·아몬드 한 줌', why: '마그네슘 보충', ev: ['s11'] }
        ],
        teas: [
          { n: '카모마일차', d: '따뜻하게 한 잔, 수면의 질을 돕는 완만한 근거', ev: ['s15'] },
          { n: '라벤더·레몬밤차', d: '라벤더 오일 제제 RCT에서 수면의 질 개선', ev: ['s16'] }
        ],
        avoid: '오후 3시 이후 커피·녹차, 자기 전 술·야식, 침대에서 보는 화면.'
      },
      {
        id: 'tired',
        label: '지침',
        sub: '몸도 마음도 축 처지고 의욕이 없어요',
        icon: 'battery',
        track: '01',
        altTrack: '02',
        summary: '에너지가 방전된 상태예요. 의욕을 억지로 끌어올리기보다, 작은 자극 하나로 몸의 리듬을 다시 켜 보세요.',
        routine: [
          { t: '창문을 3분 열고 깊은 숨 5번', d: '새 공기와 빛이 가장 빠른 리듬 전환이에요.', ev: ['s7'] },
          { t: '5분 스트레칭 또는 가벼운 산책', d: '몸을 먼저 움직이면 기분이 따라와요.', ev: ['s5'] },
          { t: '오늘 꼭 할 일 딱 1개만 고르기', d: '나머지는 내일로 넘겨도 괜찮아요.', ev: ['s21'] }
        ],
        foods: [
          { n: '귀리·현미·고구마', why: '복합 탄수화물로 천천히 에너지 채우기' },
          { n: '닭가슴살·달걀·두부', why: '단백질과 트립토판 보충', ev: ['s13'] },
          { n: '아몬드·바나나', why: '마그네슘·칼륨 보충', ev: ['s11'] }
        ],
        teas: [
          { n: '따뜻한 녹차 (오전까지)', d: 'L-테아닌으로 집중과 진정을 함께', ev: ['s12'] },
          { n: '생강·대추차', d: '따뜻한 수분 보충' }
        ],
        avoid: '당분으로 빠르게 올렸다 떨어지는 간식, 낮잠 30분 넘기기.'
      }
    ],

    mbtiTypes: {
      ISTJ: '청렴한 현실주의자', ISFJ: '수호자', INFJ: '옹호자', INTJ: '건축가',
      ISTP: '장인', ISFP: '예술가', INFP: '중재자', INTP: '논리술사',
      ESTP: '사업가', ESFP: '연예인', ENFP: '활동가', ENTP: '변론가',
      ESTJ: '경영자', ESFJ: '집정관', ENFJ: '선도자', ENTJ: '지휘관'
    },

    mbtiGroups: {
      NT: {
        label: '분석가 (NT)',
        headline: '생각으로 해결하려다 머리가 더 과열되기 쉬워요.',
        ev: ['s21', 's20'],
        routine: [
          { t: '걱정을 "사실"과 "추측" 두 칸으로 나눠 적기', d: '머릿속에서 돌던 생각을 종이에 꺼내면 과열이 식어요.', ev: ['s21'] },
          { t: '통제할 수 있는 것 / 없는 것 분류', d: '지금 내가 할 수 있는 작은 행동 하나에 닿을 때 마음이 진정돼요.', ev: ['s21'] },
          { t: '10분 감각 전환 산책', d: '생각의 늪에서 몸의 감각으로 시선을 옮겨요.', ev: ['s4'] }
        ]
      },
      NF: {
        label: '외교관 (NF)',
        headline: '감정의 파도가 크고, 남의 기분까지 떠안기 쉬워요.',
        ev: ['s21', 's20'],
        routine: [
          { t: '지금 감정에 이름 붙이기', d: '답답함·서운함·지침 — 한 단어라도 괜찮아요.', ev: ['s21'] },
          { t: '나에게 친구에게 말하듯 한 문장', d: '"오늘 많이 애썼어"처럼 다정하게 건네 보세요.', ev: ['s21'] },
          { t: '따뜻한 차를 두 손으로 감싸고 5분', d: '온기와 향에 집중하면 생각이 잠시 멈춰요.', ev: ['s15'] }
        ]
      },
      SJ: {
        label: '관리자 (SJ)',
        headline: '해야 할 일이 쌓이면 몸이 먼저 긴장해요.',
        ev: ['s21', 's20'],
        routine: [
          { t: '오늘 할 일을 "꼭 하는 1개"와 "내일로"로 나누기', d: '전부 해내려는 부담을 내려놓아요.', ev: ['s21'] },
          { t: '물·밥 시간을 평소보다 30분 일찍', d: '규칙적인 리듬이 몸의 긴장을 풀어요.', ev: ['s17'] },
          { t: '5분 정리정돈 — 눈에 보이는 한 곳만', d: '작은 질서가 마음의 안정을 돕습니다.', ev: ['s21'] }
        ]
      },
      SP: {
        label: '탐험가 (SP)',
        headline: '가만히 있으면 답답해지고, 몸을 움직이면 풀려요.',
        ev: ['s21', 's20'],
        routine: [
          { t: '5분 스트레칭·가벼운 산책', d: '몸을 먼저 움직이면 기분이 따라와요.', ev: ['s5'] },
          { t: '뜨거운 컵·담요·발바닥 감각에 2분 집중', d: '지금 여기의 감각으로 주의를 돌려요.', ev: ['s4'] },
          { t: '좋아하는 노래 한 곡 처음부터 끝까지', d: '취향에 맞는 곡이 스트레스 회복에 더 도움이 돼요.', ev: ['s4'] }
        ]
      }
    },

    axes: {
      E: '사람과 이야기할 때 회복되는 성향이에요 — 믿는 사람에게 짧은 안부 한 줄을 보내 보세요.',
      I: '혼자만의 조용한 10분을 먼저 확보할 때 에너지가 돌아와요.',
      N: '큰 그림은 잠시 접어 두고, 지금 눈앞의 작은 행동 하나에만 집중해 보세요.',
      S: '몸의 감각(온도·호흡·발바닥)을 세밀히 살펴보면 마음이 정리돼요.',
      T: '감정도 데이터처럼: 오늘 느낀 감정 3개와 강도(1~10)를 적어 보세요.',
      F: '나에게 해 주고 싶은 위로 한마디를, 친한 친구에게 하듯 다정하게 건네 보세요.',
      J: '계획을 하나 줄이고 오늘 하루에 30분의 여백을 남겨 보세요.',
      P: '작은 마무리 하나를 미리 정해 두면 마음이 한결 놓여요.'
    },

    bloods: {
      A: { label: 'A형', tag: '꼼꼼·배려형', line: '오늘은 남의 시선을 조금 덜 신경 쓰고, "나 먼저" 한 가지를 허락해 주세요.' },
      B: { label: 'B형', tag: '자유·몰입형', line: '흥미가 떨어지면 리듬을 바꿔 보세요. 장소나 음악을 과감히 바꾸는 것도 좋아요.' },
      O: { label: 'O형', tag: '활력·직진형', line: '에너지가 넘쳐도 한 번에 하나만. 끊어서 쉬는 것이 오늘의 포인트예요.' },
      AB: { label: 'AB형', tag: '관찰·균형형', line: '혼자와 함께 중 오늘 더 필요한 쪽을 골라 주세요. 둘의 균형이 회복의 열쇠예요.' }
    },

    elements: {
      wood: {
        key: 'wood', name: '목', hanja: '木', full: '목(木)', color: '#2F7A45',
        keywords: '성장 · 시작 · 뻗어 나감',
        lack: '새로운 시작과 뻗어 나가는 기운이 조금 부족해요.',
        care: '아침에 10분 밖을 걷거나 창문을 활짝 열어 보세요. 초록빛과 신맛이 오늘의 작은 힌트예요.',
        food: '시금치·브로콜리 같은 녹색 채소, 키위·자몽 같은 새삭한 과일',
        music: '01번 빗소리 & 어쿠스틱 피아노'
      },
      fire: {
        key: 'fire', name: '화', hanja: '火', full: '화(火)', color: '#B23A2E',
        keywords: '표현 · 온기 · 연결',
        lack: '표현하고 나누는 온기가 조금 부족해요.',
        care: '좋아하는 사람에게 안부를 전하거나, 오늘 고마운 일을 소리 내어 말해 보세요. 햇빛을 5분 쬐는 것도 좋아요.',
        food: '토마토·대추·고구마 같은 붉고 따뜻한 식재료, 따뜻한 차',
        music: '02번 따뜻한 첼로 & 로파이 패드'
      },
      earth: {
        key: 'earth', name: '토', hanja: '土', full: '토(土)', color: '#7A5210',
        keywords: '안정 · 중심 · 규칙',
        lack: '몸을 땅에 붙여 주는 안정감이 조금 부족해요.',
        care: '오늘 할 일은 딱 하나만 고르고, 정해진 시간에 밥과 물을 챙겨 보세요. 발바닥을 바닥에 딛고 30초 서 있어 보세요.',
        food: '단호박·감자·찹쌀·대추 같은 뿌리·노란 식재료, 규칙적인 세 끼',
        music: '02번 따뜻한 첼로 & 로파이 패드'
      },
      metal: {
        key: 'metal', name: '금', hanja: '金', full: '금(金)', color: '#4E5866',
        keywords: '정리 · 결실 · 호흡',
        lack: '정리하고 비워 내는 결실의 기운이 조금 부족해요.',
        care: '책상 위 한 칸만 정리하고, 숨을 길게 내쉬며 3분간 창밖을 바라보세요. 흰빛과 배·도라지가 힌트예요.',
        food: '배·무·도라지·마늘·흰살생선 같은 흰빛 식재료, 견과류',
        music: '01번 빗소리 & 어쿠스틱 피아노'
      },
      water: {
        key: 'water', name: '수', hanja: '水', full: '수(水)', color: '#1A5E9E',
        keywords: '휴식 · 깊이 · 지혜',
        lack: '쉬고 가라앉는 휴식의 기운이 조금 부족해요.',
        care: '오늘은 30분 일찍 누워 불을 끄고, 아무것도 하지 않는 10분을 허락해 주세요. 물을 자주 마시는 것도 좋아요.',
        food: '검은콩·미역·해조류·검은깨·해산물, 물 충분히',
        music: '03번 밤의 앰비언트'
      }
    },
    elementOrder: ['wood', 'fire', 'earth', 'metal', 'water'],
    excess: {
      wood: '생각과 계획이 많아져요. 오늘은 계획을 하나만 남겨 보세요.',
      fire: '열기가 빠르게 오를 수 있어요. 잠시 멈추고 숨을 길게 내쉬어요.',
      earth: '걱정이 무거워지기 쉬워요. 몸을 가볍게 움직여 보세요.',
      metal: '기준이 엄격해져 나와 남을 몰아세우기 쉬워요. 오늘은 하나만 느슨하게.',
      water: '생각이 깊어지며 가라앉기 쉬워요. 햇빛과 사람의 온기를 더해 보세요.'
    },

    /* 1909 라이더-웨이트-스미스(RWS) 오리지널 메이저 아르카나 중
       긍정·희망·치유·성장 메시지 18장 (XII 매달린 사람 · XIII 죽음 · XV 악마 · XVI 탑 제외).
       이미지: tarot/{id}.webp (Public Domain, tarot/SOURCES.md 참고) */
    tarot: [
      { id: 'fool', num: '0', title: '바보', en: 'The Fool', keyword: '가벼운 시작',
        message: '바보는 짐을 다 내려놓고 새 길로 가볍게 첫발을 내디뎌요. 완벽한 계획이 없어도 괜찮아요. 오늘은 호기심 가는 쪽으로 아주 작은 한 걸음이면 충분해요.',
        question: '나를 무겁게 누르는 것 중 오늘 내려놓아도 될 것은 무엇일까요?',
        action: '낯선 길로 5분만 걸어 보거나, 해 보지 않았던 작은 일 하나를 시작해 보세요.' },
      { id: 'magician', num: 'I', title: '마법사', en: 'The Magician', keyword: '내 안의 힘',
        message: '마법사는 책상 위의 도구들을 다 갖고도, 손을 뻗어 쓰기 전에는 아무 일도 일어나지 않는다는 걸 보여 줘요. 지금 내게 이미 있는 힘과 재료에 집중해 보세요.',
        question: '이미 내 손안에 있는 데도 아직 쓰지 않은 능력·도구는 무엇일까요?',
        action: '오늘 집중할 일 하나를 정하고, 15분만 온전히 거기에 몰입해 보세요.' },
      { id: 'priestess', num: 'II', title: '고위 여사제', en: 'The High Priestess', keyword: '고요한 직관',
        message: '고위 여사제는 소리 내어 말하지 않아도 마음 깊은 곳의 앎을 조용히 들여다봐요. 답을 밖에서 찾기보다, 잠시 고요히 나의 목소리에 귀 기울여 보세요.',
        question: '머리로는 아닌 척해도, 마음이 이미 알고 있는 것은 무엇일까요?',
        action: '1분간 눈을 감고 숨을 세며, 떠오르는 단어 하나를 적어 보세요.' },
      { id: 'empress', num: 'III', title: '여황제', en: 'The Empress', keyword: '돌봄과 풍요',
        message: '여황제는 자연처럼 서두르지 않고도 풍성하게 피어나요. 오늘은 나 자신을 돌보는 일을 가장 먼저 챙겨 보세요. 잘 먹고, 따뜻하게 입고, 몸을 편안히 두는 것이 곧 풍요예요.',
        question: '오늘 나에게 가장 먼저 베풀어 주고 싶은 돌봄 한 가지는 무엇인가요?',
        action: '따뜻한 음식이나 차 한 잔을 천천히, 맛을 느끼며 즐겨 보세요.' },
      { id: 'emperor', num: 'IV', title: '황제', en: 'The Emperor', keyword: '단단한 중심',
        message: '황제는 흔들리는 마음에 단단한 기둥 하나를 세워요. 규칙과 계획은 나를 옥죄는 족쇄가 아니라, 마음이 편히 쉴 수 있는 울타리가 되어 줘요.',
        question: '오늘 나를 안정시키기 위해 딱 하나만 정해 둘 규칙은 무엇일까요?',
        action: '하루 중 꼭 지킬 작은 약속 하나(기상·식사·산책 시간)를 정해 지켜 보세요.' },
      { id: 'hierophant', num: 'V', title: '교황', en: 'The Hierophant', keyword: '믿음의 울타리',
        message: '교황은 혼자만의 길보다, 오래 검증되어 온 지혜와 좋은 스승의 가르침을 빌려도 괜찮다고 알려 줘요. 기댈 수 있는 신념이나 배움의 자리가 나를 지탱해 줘요.',
        question: '요즘 나에게 힘이 되어 주는 믿음·사람·배움은 무엇일까요?',
        action: '나를 편안하게 해 주는 글귀·기도·좋은 말 한 줄을 소리 내어 읽어 보세요.' },
      { id: 'lovers', num: 'VI', title: '연인', en: 'The Lovers', keyword: '마음의 조화',
        message: '연인은 두 마음이 서로 다른 채로도 하나의 균형을 이루는 모습을 보여 줘요. 나를 몰아세우는 마음과 위로하는 마음 사이에서, 어느 쪽도 버리지 않고 함께 안아 주세요.',
        question: '지금 내 안에서 맞서는 두 마음은 각각 무엇을 바라고 있을까요?',
        action: '나 자신에게 "괜찮아, 수고했어"라고 소리 내어 한 번 말해 주세요.' },
      { id: 'chariot', num: 'VII', title: '전차', en: 'The Chariot', keyword: '나아가는 힘',
        message: '전차는 서로 다른 두 마음을 한 방향으로 몰고 가는 힘이에요. 마음이 흔들려도 괜찮아요. 오늘은 내가 가고 싶은 방향 하나만 또렷이 정하고, 작은 키만 잡아 보세요.',
        question: '내가 진짜로 가고 싶은 방향은 어디이며, 지금 나를 이끄는 것은 무엇일까요?',
        action: '오늘 이뤄 보고 싶은 작은 목표 하나를 적고, 그중 한 걸음만 떼어 보세요.' },
      { id: 'strength', num: 'VIII', title: '힘', en: 'Strength', keyword: '부드러운 용기',
        message: '힘 카드는 사자를 쓰다듬는 여인처럼, 억누르는 힘이 아니라 부드럽게 다독이는 용기를 그려요. 나 자신을 다그치기보다, 지치지 않게 안아 주는 것이 진짜 힘이에요.',
        question: '나를 가장 부드럽게 달래 줄 수 있는 말은 무엇일까요?',
        action: '힘들었던 순간 하나를 떠올리고, 친구에게 하듯 나에게 위로 한 마디 건네 보세요.' },
      { id: 'hermit', num: 'IX', title: '은둔자', en: 'The Hermit', keyword: '혼자만의 등불',
        message: '은둔자는 큰 등불이 아니라 손에 든 작은 등불로 한 걸음 앞만 비춰요. 잠시 사람들과 떨어져 나만의 조용한 시간을 가지면, 길이 조금 더 또렷해져요.',
        question: '소음에서 잠시 벗어나면, 내가 정말로 찾고 있는 것은 무엇일까요?',
        action: '휴대폰을 10분만 내려놓고, 조용히 창밖이나 불빛을 바라보세요.' },
      { id: 'wheel', num: 'X', title: '운명의 수레바퀴', en: 'Wheel of Fortune', keyword: '흐름의 전환',
        message: '운명의 수레바퀴는 오르내림이 멈추지 않고 돌아간다는 걸 알려 줘요. 지금의 힘든 국면도 영원하지 않아요. 바퀴에 매달리기보다 흐름을 타고 조금씩 자리를 바꿔 보세요.',
        question: '지금 바꾸고 싶지 않아도, 이미 굴러가고 있는 변화는 무엇일까요?',
        action: '오늘 평소와 다른 순서로 하루 일과 하나를 바꿔 보세요.' },
      { id: 'justice', num: 'XI', title: '정의', en: 'Justice', keyword: '공정한 균형',
        message: '정의 저울은 한쪽으로 기울지 않게 마음을 살펴요. 나에게도 남에게도 공평하게, 지금의 사실을 있는 그대로 인정하면 마음이 한결 가벼워져요.',
        question: '지금 내가 가장 공평하게 바라봐야 할 일은 무엇일까요?',
        action: '오늘 결정해야 할 일 하나를 장단점 두 줄로 적어 보며 저울을 맞춰 보세요.' },
      { id: 'temperance', num: 'XIV', title: '절제', en: 'Temperance', keyword: '균형과 치유',
        message: '절제는 한 손의 물을 다른 손의 잔에 천천히 부어 섞어요. 급하지 않게, 넘치지도 모자라지도 않게. 지금의 나에게는 한 번에 다 하는 것보다 조금씩 고르게 챙기는 균형이 약이 돼요.',
        question: '요즘 한쪽으로 너무 쏠려 있는 내 생활의 균형추는 어디일까요?',
        action: '일과 쉼 사이에 1분짜리 전환 시간을 두고 물 한 잔을 마셔 보세요.' },
      { id: 'star', num: 'XVII', title: '별', en: 'The Star', keyword: '희망과 회복',
        message: '별 카드는 큰 소란을 지나간 뒤에 찾아오는 고요한 회복을 그려요. 상처는 아직 다 낫지 않았어도, 잔잔히 빛나는 별처럼 마음의 희망은 다시 차오르고 있어요.',
        question: '힘든 시간을 지나 여기까지 온 나에게, 어떤 작은 소망을 허락해 줄 수 있나요?',
        action: '잠들기 전, 내일 바라는 좋은 일 한 가지를 조용히 떠올려 보세요.' },
      { id: 'moon', num: 'XVIII', title: '달', en: 'The Moon', keyword: '고요한 직관의 밤',
        message: '달 카드는 어둠 속에서도 발밑을 비춰 주는 은은한 빛이에요. 지금 느껴지는 불안과 흔들림은 틀린 것이 아니라, 마음이 뭔가를 알려 주는 파도예요. 서두르지 말고 감정의 물결을 그냥 지켜봐 주세요.',
        question: '이 불안 뒤에 숨은 내가 정말 바라는 것은 무엇일까요?',
        action: '오늘 느낀 감정을 한 단어로 적고, 잠들기 전에 깊게 숨을 세 번 쉬어 보세요.' },
      { id: 'sun', num: 'XIX', title: '태양', en: 'The Sun', keyword: '따스한 온기',
        message: '태양은 숨김없이 환하게 비춰요. 기쁨도 체면 없이 그대로 누려도 괜찮아요. 오늘은 햇빛 같은 작은 즐거움을 일부러라도 가까이 두고, 몸의 활력을 깨워 보세요.',
        question: '오늘 나를 가장 환하게 웃게 할 작은 즐거움은 무엇일까요?',
        action: '햇빛을 5분 쬐거나, 좋아하는 노래 한 곡에 맞춰 몸을 가볍게 움직여 보세요.' },
      { id: 'judgement', num: 'XX', title: '심판', en: 'Judgement', keyword: '다시 일어서는 새 출발',
        message: '심판 카드는 지나온 시간을 탓하는 목소리가 아니라, 다시 일어설 수 있게 불러 주는 나팔 소리예요. 어제의 나를 용서하고 오늘의 나를 새로 시작해 주세요.',
        question: '용서하고 내려놓아도 될 지난 일은 무엇일까요?',
        action: '지난 며칠 중 잘 안 풀린 일 하나에 "이제 괜찮아"라고 적어 주세요.' },
      { id: 'world', num: 'XXI', title: '세계', en: 'The World', keyword: '한 바퀴의 완성',
        message: '세계 카드는 오랜 여정이 하나의 원을 그리며 완성되는 순간이에요. 아직 모자라 보여도, 지금까지 걸어온 길은 이미 충분히 온전해요. 나를 축하해 주세요.',
        question: '지금까지의 나에게 가장 크게 칭찬해 주고 싶은 점은 무엇일까요?',
        action: '최근 해낸 일 하나를 떠올리고, 작은 선물이나 칭찬으로 나를 축하해 주세요.' }
    ],

    categories: [
      { id: 'music', label: '음악치료 · 음향심리' },
      { id: 'food', label: '영양심리 · 음식' },
      { id: 'personality', label: '성격심리' },
      { id: 'symbol', label: '명리 오행 · 타로 상담심리' },
      { id: 'safety', label: '안전 · 한계' }
    ],

    sources: [
      { id: 's1', short: 'Thoma 2013', cat: 'music', title: 'The Effect of Music on the Human Stress Response', cite: 'Thoma, M. V., La Marca, R., Brönnimann, R., Finkel, L., Ehlert, U., & Nater, U. M. (2013). PLoS ONE, 8(8), e70156.', doi: '10.1371/journal.pone.0070156', finding: '성인 여성 60명. 진정 음악을 들은 군에서 타액 알파아밀라아제가 가장 빨리 기준선으로 회복(p=0.026). 코르티솔 반응은 조건 간 차이(p=0.025)가 있었으나 음악군이 낮은 쪽은 아니었음.', apply: '음악은 스트레스 반응의 자율신경 회복을 돕는 방향 — 기대 효과는 사람마다 다르다고 정직하게 안내.' },
      { id: 's2', short: 'Linnemann 2015', cat: 'music', title: 'Music Listening as a Means of Stress Reduction in Daily Life', cite: 'Linnemann, A., Ditzen, B., Strahler, J., Doerr, J. M., & Nater, U. M. (2015). Psychoneuroendocrinology, 60, 82–90.', doi: '10.1016/j.psyneuen.2015.06.008', finding: '대학생 55명 일상 연구. 음악 청취만으로 주관적 스트레스 저하(p=0.010). 특히 "휴식"을 이유로 들은 경우 주관적 스트레스(p≤0.001)와 코르티솔(p≤0.001)이 함께 낮아짐.', apply: '"기분 전환"보다 "쉬려고 듣기"로 안내 — 휴식 목적의 처방 문구.' },
      { id: 's3', short: 'Finn & Fancourt 2018', cat: 'music', title: 'The Biological Impact of Listening to Music in Clinical and Nonclinical Settings: A Systematic Review', cite: 'Finn, S., & Fancourt, D. (2018). Progress in Brain Research, 237, 173–200.', doi: '10.1016/bs.pbr.2018.03.007', finding: '44편 체계적 고찰. 가장 많이 측정된 바이오마커는 코르티솔이며, 임상 연구의 절반에서 스트레스 저감 효과 보고. 33개 중 13개 바이오마커가 변화.', apply: '기록된 음악의 스트레스 반응 조절 — 아카이브 대표 근거.' },
      { id: 's4', short: 'Adiasto 2022', cat: 'music', title: 'Music Listening and Stress Recovery in Healthy Individuals: A Systematic Review with Meta-Analysis', cite: 'Adiasto, K., Beckers, D. G. J., van Hooff, M. L. M., Roelofs, K., & Geurts, S. A. E. (2022). PLoS ONE, 17(6), e0270031.', doi: '10.1371/journal.pone.0270031', finding: '실험 14편(N=706) 메타분석. 전체 효과 g=0.15(95% CI −0.21~0.52)로 유의하지 않음. 자기 선택 음악 g=0.336 vs 실험자 선택 g=0.030. 템포·장르·선택 주체가 조절 변인.', apply: '효과 크기는 크지 않을 수 있음 — "내가 고른 곡"을 강조하고 과장 문구 금지.' },
      { id: 's5', short: 'Bernardi 2006', cat: 'music', title: 'Cardiovascular, Cerebrovascular, and Respiratory Changes Induced by Different Types of Music: The Importance of Silence', cite: 'Bernardi, L., Porta, C., & Sleight, P. (2006). Heart, 92(4), 445–452.', doi: '10.1136/hrt.2005.064600', finding: '24명 대상. 빠른 템포는 호흡수·혈압·심박수를 올리고 느린/명상적 음악은 이완을 유도. 곡 사이 2분 정적에서 심박·혈압·분당환기가 가장 낮음. 효과는 템포에 좌우.', apply: '60~70 BPM 느린 트랙 제작 + "곡이 끝나면 30초 조용히 쉬기" 안내.' },
      { id: 's6', short: 'Harmat 2008', cat: 'music', title: 'Music Improves Sleep Quality in Students', cite: 'Harmat, L., Takács, J., & Bódizs, R. (2008). Journal of Advanced Nursing, 62(3), 327–335.', doi: '10.1111/j.1365-2648.2008.04602.x', finding: '수면 불편 학생 94명 RCT. 취침 전 45분 이완 클래식 3주 → PSQI 유의 개선(p<0.0001), 86%(30/35)가 좋은 수면자 범위로 호전. 오디오북·대조군은 유의 변화 없음.', apply: '"불면" 상태에 03번 밤의 앰비언트 + 취침 전 30분 듣기 루틴.' },
      { id: 's7', short: 'Buxton 2021', cat: 'music', title: 'A Synthesis of Health Benefits of Natural Sounds and Their Distribution in National Parks', cite: 'Buxton, R. T., Pearson, A. L., Allou, C., Fristrup, K. M., & Wittemyer, G. (2021). PNAS, 118(12), e2013097118.', doi: '10.1073/pnas.2013097118', finding: '자연음 36편 검토·18편 메타분석. 스트레스·불쾌감 감소(g=−0.60, 약 28%), 건강·긍정 정서 향상(g=1.63). 물소리가 긍정 정서에서 가장 큰 효과(2.01).', apply: '01번 빗소리 트랙의 근거 — "빗소리는 마음의 긴장을 낮추는 데 도움을 줄 수 있어요."' },
      { id: 's8', short: 'Koenig 2013', cat: 'music', title: 'Specific Music Therapy Techniques in the Treatment of Primary Headache Disorders in Adolescents: A Randomized Attention-Placebo-Controlled Trial', cite: 'Koenig, J., Oelkers-Ax, R., Kaess, M., Parzer, P., Lenzen, C., Hillecke, T. K., & Resch, F. (2013). The Journal of Pain, 14(10), 1196–1207.', doi: '10.1016/j.jpain.2013.05.006', finding: '청소년 원발성 두통 78명 RCT. 음악치료군과 주의-위약군 모두 두통 빈도 약 20% 감소, 두 군 간 차이는 없음 — 음악치료의 특이적 효과는 확인되지 않음.', apply: '두통에는 음악을 "치료"가 아닌 진정·휴식 보조로만 표현.' },
      { id: 's9', short: 'Dönmez 2025', cat: 'music', title: 'Analgesic and Anxiolytic Effects of Virtual Reality and Classical Music Therapy on Tension-Type Headache: A Randomized Controlled Trial', cite: 'Dönmez, S., Şener, A., Işık, N. İ., Koca, S., & Akbaş, İ. (2025/2026). Annals of Emergency Medicine, 87(2), 132–142.', doi: '10.1016/j.annemergmed.2025.04.032', finding: '긴장형 두통 환자 140명 RCT. 진통제 단독 vs 진통제 + VR 삼림 영상·클래식 음악. 120분 VAS 감소율 85.4% vs 43.2%, 긍정 기분 81.4% vs 31.4%.', apply: '"진정 음악 + 자연 풍경" 조합의 보조적 가치 — VR 병용 연구임을 명시.' },
      { id: 's10', short: 'Sacks 2007', cat: 'music', title: 'Musicophilia: Tales of Music and the Brain (서적)', cite: 'Sacks, O. (2007). Alfred A. Knopf. ISBN 978-1-4000-4081-0.', doi: '', finding: '음악과 뇌(기억·운동·감정·치매·파킨슨) 임상 사례. 음악은 언어보다 넓은 뇌 영역을 쓰며, 사람마다 반응하는 음악이 다르고 정서 기억과 강하게 연결됨.', apply: '"정답 곡은 하나가 아니에요" — 3곡 선택형 플레이어 설계의 배경.' },

      { id: 's11', short: 'Mauskop 2012', cat: 'food', title: 'Why All Migraine Patients Should Be Treated with Magnesium', cite: 'Mauskop, A., & Varughese, J. (2012). Journal of Neural Transmission, 119(5), 575–579.', doi: '10.1007/s00702-012-0790-2', finding: '마그네슘 결핍은 편두통 환자에서 흔함(최대 절반). 경구·정맥 마그네슘은 안전·저렴, 혼재된 시험 결과. 같은 호에 반론(Should magnesium be given to every migraineur? No.)도 있음.', apply: '"머리 지끈" 상태에 시금치·아몬드·통곡물. 영양제는 전문가와 상의.' },
      { id: 's12', short: 'Hidese 2019', cat: 'food', title: 'Effects of L-Theanine Administration on Stress-Related Symptoms and Cognitive Functions in Healthy Adults: A Randomized Controlled Trial', cite: 'Hidese, S., Ogawa, S., Ota, M., Ishida, I., Yasukawa, Z., Ozeki, M., & Kunugi, H. (2019). Nutrients, 11(10), 2362.', doi: '10.3390/nu11102362', finding: '건강 성인 30명, L-테아닌 200mg/일 4주 이중맹검 교차시험. 우울(p=0.019)·불안(p=0.006)·수면의 질(p=0.013) 개선. 녹차 한 잔 함량은 8~30mg으로 연구 용량보다 적음.', apply: '"마음 답답" 상태에 녹차·말차 + 차 한 잔 양은 연구 용량보다 적다는 솔직한 표기.' },
      { id: 's13', short: 'Richard 2009', cat: 'food', title: 'L-Tryptophan: Basic Metabolic Functions, Behavioral Research and Therapeutic Indications', cite: 'Richard, D. M., Dawes, M. A., Mathias, C. W., Acheson, A., Hill-Kapturczak, N., & Dougherty, D. M. (2009). International Journal of Tryptophan Research, 2, 45–60.', doi: '10.4137/ijtr.s2129', finding: 'L-트립토판은 세로토닌의 유일한 전구체이며 멜라토닌 경로로 수면에 관여. 수면 잠복기 개선(1g), 4단계 수면 개선(250mg) 보고. 우유·바나나·두부 등 단백질에 함유.', apply: '"불면" 상태에 따뜻한 우유·바나나·두부.' },
      { id: 's14', short: 'Kiecolt-Glaser 2011', cat: 'food', title: 'Omega-3 Supplementation Lowers Inflammation and Anxiety in Medical Students: A Randomized Controlled Trial', cite: 'Kiecolt-Glaser, J. K., Belury, M. A., Andridge, R., Malarkey, W. B., & Glaser, R. (2011). Brain, Behavior, and Immunity, 25(8), 1725–1734.', doi: '10.1016/j.bbi.2011.07.229', finding: '의대생 68명 12주 RCT. 오메가3(EPA 2085mg+DHA 348mg/일)군에서 IL-6 14% 감소, 불안 20% 감소(우울은 유의 변화 없음).', apply: '"마음 답답" 상태에 고등어·꽁치·들깨·호두.' },
      { id: 's15', short: 'Amsterdam 2009', cat: 'food', title: 'A Randomized, Double-Blind, Placebo-Controlled Trial of Oral Matricaria recutita (Chamomile) Extract Therapy for Generalized Anxiety Disorder', cite: 'Amsterdam, J. D., Li, Y., Soeller, I., Rockwell, K., Mao, J. J., & Shults, J. (2009). Journal of Clinical Psychopharmacology, 29(4), 378–382.', doi: '10.1097/jcp.0b013e3181ac935c', finding: '범불안장애 외래 57명 8주 RCT. 카모마일 추출물군 HAM-A가 위약군보다 유의하게 감소(p=0.047) — 완만한 항불안 활성 가능성, 표본 작음.', apply: '카모마일차 — "따뜻한 한 잔의 긴장 완화에 완만한 근거."' },
      { id: 's16', short: 'Kasper 2010', cat: 'food', title: 'Silexan, an Orally Administered Lavandula Oil Preparation, Is Effective in the Treatment of "Subsyndromal" Anxiety Disorder', cite: 'Kasper, S., Gastpar, M., Müller, W. E., Volz, H.-P., Möller, H.-J., Dienel, A., & Schläfke, S. (2010). International Clinical Psychopharmacology, 25(5), 277–287.', doi: '10.1097/yic.0b013e32833b3242', finding: '221명, 라벤더 오일 경구 제제 80mg/일 10주. HAM-A 59.3% vs 35.4% 감소, PSQI 44.7% vs 30.9% 개선.', apply: '불면·마음 답답에 라벤더 향/차 — 경구 캡슐 연구와 형태가 다름을 명시.' },
      { id: 's17', short: 'Spigt 2012', cat: 'food', title: 'A Randomized Trial on the Effects of Regular Water Intake in Patients with Recurrent Headaches', cite: 'Spigt, M., Weerkamp, N., Troost, J., van Schayck, C. P., & Knottnerus, J. A. (2012). Family Practice, 29(4), 370–375.', doi: '10.1093/fampra/cmr112', finding: '반복 두통 환자 102명 RCT. 하루 물 1.5L 추가군에서 MSQOL 4.5점 개선, "많이 좋아졌다" 47% vs 25%. 중등도 이상 두통 일수는 변화 없음.', apply: '모든 두통 처방의 첫 행동 — "물 한 컵 천천히."' },
      { id: 's18', short: 'Jacka 2017 (SMILES)', cat: 'food', title: 'A Randomised Controlled Trial of Dietary Improvement for Adults with Major Depression (the "SMILES" Trial)', cite: "Jacka, F. N., O'Neil, A., Opie, R., Itsiopoulos, C., Cotton, S., Mohebbi, M., ... Berk, M. (2017). BMC Medicine, 15, 23.", doi: '10.1186/s12916-017-0791-y', finding: '주요 우울 성인 67명 12주 RCT. 지중해식 식단 상담군이 사회적 지지 대조군보다 MADRS 유의 개선(d=−1.16), 관해 32.3% vs 8.0%.', apply: '"채소·생선·통곡물·견과·올리브유 중심의 한 끼" 전반 영양 안내.' },
      { id: 's19', short: 'Ramsey 2021', cat: 'food', title: 'Eat to Beat Depression and Anxiety (서적)', cite: 'Ramsey, D. (2021). Harper Wave (HarperCollins). ISBN 9780063031715.', doi: '', finding: '영양정신의학 임상의가 뇌 건강에 중요한 12가지 영양소와 항염 식품(잎채소·해산물 등)을 정리, 6주 식단 계획 제시.', apply: '음식 처방 문구의 친근한 톤 — "한 끼부터."' },

      { id: 's20', short: 'McCrae & Costa 1989', cat: 'personality', title: 'Reinterpreting the Myers-Briggs Type Indicator from the Perspective of the Five-Factor Model of Personality', cite: 'McCrae, R. R., & Costa, P. T., Jr. (1989). Journal of Personality, 57(1), 17–40.', doi: '10.1111/j.1467-6494.1989.tb00759.x', finding: '468명 자가보고·또래평가. MBTI가 진정한 이분형 유형을 측정한다는 근거는 없었고, 네 지표는 Big Five 중 네 차원과 관련.', apply: 'MBTI를 "유형 판정"이 아닌 "오늘의 성향 경향"으로 안내.' },
      { id: 's21', short: 'Connor-Smith & Flachsbart 2007', cat: 'personality', title: 'Relations Between Personality and Coping: A Meta-Analysis', cite: 'Connor-Smith, J. K., & Flachsbart, C. (2007). Journal of Personality and Social Psychology, 93(6), 1080–1107.', doi: '10.1037/0022-3514.93.6.1080', finding: '165표본·33,094명 메타분석. 외향성·성실성은 문제 해결·인지 재구성과, 신경증은 소망적 사고·회피·정서 중심 대처 및 지지 추구와 관련. 모든 5요인이 구체적 대처 전략을 예측.', apply: '성향별 스트레스 루틴 문장의 근거 — E는 지지 요청, T는 문제 해결, F는 감정 명명.' },
      { id: 's22', short: 'Wu 2005', cat: 'personality', title: 'Blood Type and the Five Factors of Personality in Asia', cite: 'Wu, K., Lindsted, K. D., & Lee, J. W. (2005). Personality and Individual Differences, 38(4), 797–808.', doi: '10.1016/j.paid.2004.06.004', finding: '대만 고등학생 2,681명 NEO-PI-R 분석. 혈액형과 Big Five 사이에 유의한 관계 없음(AB형 여성 성실성 1건은 우연 가능성).', apply: '혈액형 입력란에 "과학적 근거가 약해요 — 재미와 공감을 위한 참고로만" 고지.' },
      { id: 's23', short: 'Forer 1949', cat: 'personality', title: 'The Fallacy of Personal Validation: A Classroom Demonstration of Gullibility', cite: 'Forer, B. R. (1949). Journal of Abnormal and Social Psychology, 44(1), 118–123.', doi: '10.1037/h0059240', finding: '학생 39명이 모두 같은 "만능 성격 스케치"를 받았는데도 평균 10.2/13개 항목을 "나에게 맞다"고 수용(바넘/포러 효과).', apply: '타로·사주 메시지를 구체적 행동·질문으로 설계하고 단정 금지.' },

      { id: 's24', short: 'Semetsky 2005', cat: 'symbol', title: 'Integrating Tarot Readings into Counselling and Psychotherapy', cite: 'Semetsky, I. (2005). Spirituality and Health International, 6(2), 81–94.', doi: '10.1002/shi.52', finding: '타로 리딩 직후 내담자의 언어 보고를 자기성찰 자료로 분석. 타로를 상담·심리치료의 통합적 도구로 활용할 가능성 논의.', apply: '타로를 "점괘"가 아닌 자기성찰 질문 카드로 소개.' },
      { id: 's25', short: 'Semetsky 2006', cat: 'symbol', title: 'Tarot as a Projective Technique', cite: 'Semetsky, I. (2006). Spirituality and Health International, 7, 187–197.', doi: '10.1002/shi.252', finding: '타로를 투사적 가설(Rorschach·융 샌드플레이와 호환)의 관점에서 설명. 내담자가 레이아웃에 투사한 말하지 못한 자기 이해가 검증되는 과정.', apply: '카드 메시지 뒤에 "스스로에게 묻는 질문"을 붙여 투사적 성찰 유도.' },
      { id: 's26', short: 'Greer 2002', cat: 'symbol', title: 'Tarot for Your Self: A Workbook for Personal Transformation (2판, 서적)', cite: 'Greer, M. K. (2002; 초판 1984). New Page Books (The Career Press).', doi: '', finding: '타로를 점술이 아닌 자기 인식·변화를 위한 워크북 도구로 사용하는 방법 — 즉흥적 인상 기록, 저널, 질문 중심 해석.', apply: '"카드를 보고 떠오른 첫 느낌을 적어 보세요" 안내와 한 줄 메모.' },
      { id: 's27', short: '이남호·김만태 2018', cat: 'symbol', title: 'MBTI와 사주명리의 연관성 고찰 — 외향성과 내향성을 중심으로', cite: '이남호, 김만태 (2018). 인문사회 21, 9(3), 729–740.', doi: '10.22143/HSS21.9.3.54', finding: 'MBTI 외향형(E)·내향형(I) 각 10명의 사주 비교. E는 목·화, I는 금·수의 개수·비율과 관련(소규모 탐색).', apply: '오행 균형을 성향 해석의 참고 렌즈로만 사용.' },
      { id: 's28', short: '최영 2023', cat: 'symbol', title: 'MBTI(행동유형)와 명리학 오행의 성격유형 연관성 연구: 대학생의 스트레스 대처방식을 중심으로', cite: '최영 (2023). 인문사회 21, 14(3), 1579–1592. (KCI: ART002968868)', doi: '', finding: 'MBTI와 사주 오행의 상호 배속 및 스트레스 대처방식 차이 분석(EJ-화·수, EP-화·토, IJ-목·금, IP-목·토 유사).', apply: '스트레스 대처 루틴에 오행 키워드(목-성장, 화-표현, 토-안정, 금-정리, 수-휴식) 연결.' },
      { id: 's29', short: '안수현 2023', cat: 'symbol', title: '명리학과 MBTI의 성격심리에 관한 연관성 연구', cite: '안수현 (2023). 인문사회 21, 14(2), 2629–2642. (KCI: ART002953304)', doi: '', finding: '명리상담자 50명 표본. 사주팔자 음양 비율과 MBTI 외향·내향 구분 사이 유의미한 분석 결과 보고.', apply: '"오행·음양은 절대적 예언이 아닌 성향을 비춰 보는 상징 언어" 고지.' },
      { id: 's30', short: 'Ahn 2025', cat: 'symbol', title: 'A Study on the Use of the Tarot Major Arcana as a Guide in Individuation Counseling', cite: 'Ahn, M. (2025).', doi: '10.64725/kjft.2025.11.2.43', finding: '융의 개성화 이론에 기반해 타로 메이저 아르카나 22장을 자기탐색의 상징 체계로 분석, 상담 5단계로 재구성.', apply: '카드별 메시지를 "작은 행동 + 성찰 질문" 구조로 만드는 근거.' },

      { id: 's31', short: 'Do 2019 (SNNOOP10)', cat: 'safety', title: 'Red and Orange Flags for Secondary Headaches in Clinical Practice: SNNOOP10 List', cite: 'Do, T. P., Remmers, A., Schytz, H. W., Schankin, C., Nelson, S. E., Obermann, M., ... Schoonman, G. G. (2019). Neurology, 92(3), 134–144.', doi: '10.1212/WNL.0000000000006697', finding: '이차성 두통 위험 신호 정리: 발열 등 전신 증상, 암 병력, 신경학적 결손, 갑작스러운 벼락 두통, 65세 이후 첫 두통, 양상 변화, 자세에 따른 두통, 기침·운동 유발, 유두부종, 진행성 두통, 임신·산후, 눈 통증 동반, 외상 후, 면역이상, 진통제 과용.', apply: '앱 하단 고지 — 갑작스러운 극심한 두통·신경 결손·발열·65세 이후 첫 두통은 즉시 진료.' }
    ],

    redflags: [
      '갑자기 최고조에 달하는 벼락 같은 두통',
      '말이 어눌해지거나 팔다리 힘이 빠지고 보이는 것이 흐려짐',
      '발열·목 경직·의식 저하를 동반한 두통',
      '65세 이후 처음 생긴 두통, 또는 최근 3개월 사이 양상이 달라진 두통',
      '머리를 다친 뒤 생긴 두통, 기침·운동으로 심해지는 두통'
    ]
  };

  global.HM_DATA = HM_DATA;
})(typeof window !== 'undefined' ? window : this);
