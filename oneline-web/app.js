/* 한줄웹 (OneLine Web) — 무료 1분 홈페이지 생성기
   100% 브라우저 로컬 동작 (외부 요청 0) · 광고/가입/결제 0 · localStorage 전용 */
(function () {
  'use strict';

  var STORAGE_KEY = 'oneline_web_v1';
  var ONELINE_URL = 'https://hyunseok1220.github.io/korean-name-hangul-studio/oneline-web/';

  /* ─────────────────────────── 색상 테마 5종 (오리지널 팔레트) ─────────────────────────── */
  var PALETTES = [
    {
      id: 'indigo', name: '인디고 틸', swatch: ['#312E81', '#0D9488'],
      bg: '#F7F9FC', surface: '#FFFFFF', ink: '#0F172A', muted: '#4B5563',
      primary: '#3730A3', primaryInk: '#FFFFFF', accent: '#0D9488', soft: '#EEF2FF', line: '#E2E8F0',
      heroBg: 'linear-gradient(150deg,#1E1B4B 0%,#312E81 48%,#0F766E 100%)',
      heroInk: '#FFFFFF', heroMut: '#D9E2F2', chip: 'rgba(255,255,255,.14)'
    },
    {
      id: 'coral', name: '코랄 크림', swatch: ['#D24E32', '#E58B2A'],
      bg: '#FFF9F4', surface: '#FFFFFF', ink: '#2A1A12', muted: '#6B4E3F',
      primary: '#C8452B', primaryInk: '#FFFFFF', accent: '#D97706', soft: '#FFEEDF', line: '#F3DFD0',
      heroBg: 'linear-gradient(150deg,#7C2D12 0%,#C8452B 55%,#E58B2A 100%)',
      heroInk: '#FFF8F1', heroMut: '#FCE3D1', chip: 'rgba(255,255,255,.16)'
    },
    {
      id: 'forest', name: '포레스트 세이지', swatch: ['#1F6F54', '#7C9A5A'],
      bg: '#F6F9F3', surface: '#FFFFFF', ink: '#15261E', muted: '#4B6457',
      primary: '#1F6F54', primaryInk: '#FFFFFF', accent: '#5E7F4A', soft: '#E5F0E1', line: '#D8E5D2',
      heroBg: 'linear-gradient(150deg,#123328 0%,#1F5A46 55%,#5B7F48 100%)',
      heroInk: '#F4FAF2', heroMut: '#D5E7CF', chip: 'rgba(255,255,255,.15)'
    },
    {
      id: 'navy', name: '네이비 골드', swatch: ['#1E3A8A', '#A16207'],
      bg: '#F7F8FB', surface: '#FFFFFF', ink: '#101828', muted: '#475467',
      primary: '#1E3A8A', primaryInk: '#FFFFFF', accent: '#9A6B06', soft: '#E8EEFB', line: '#DCE3F0',
      heroBg: 'linear-gradient(150deg,#0B1B45 0%,#1E3A8A 58%,#8A6508 100%)',
      heroInk: '#F8FAFF', heroMut: '#D3DDF5', chip: 'rgba(255,255,255,.14)'
    },
    {
      id: 'plum', name: '플럼 베리', swatch: ['#6D28D9', '#BE185D'],
      bg: '#FBF8FF', surface: '#FFFFFF', ink: '#1E1233', muted: '#5B4A72',
      primary: '#6D28D9', primaryInk: '#FFFFFF', accent: '#B4236E', soft: '#F0E7FE', line: '#E4D8F5',
      heroBg: 'linear-gradient(150deg,#2E1065 0%,#6D28D9 55%,#BE185D 100%)',
      heroInk: '#FAF7FF', heroMut: '#E0D3F5', chip: 'rgba(255,255,255,.15)'
    }
  ];

  /* ─────────────────────────── 분위기(레이아웃 무드) 3종 ─────────────────────────── */
  var MOODS = {
    minimal: {
      name: '미니멀', radius: '12px', cardR: '14px', btnR: '12px', icoR: '12px',
      secPad: '84px', heroPad: '88px', hw: '700', ls: '-0.03em',
      shadow: '0 1px 2px rgba(15,23,42,.05)', cardBg: 'var(--surface)', altBg: 'var(--bg)',
      heroShape: 'radial-gradient(circle at 86% 12%, rgba(255,255,255,.18), transparent 55%)'
    },
    warm: {
      name: '따뜻함', radius: '24px', cardR: '26px', btnR: '999px', icoR: '50%',
      secPad: '92px', heroPad: '96px', hw: '800', ls: '-0.02em',
      shadow: '0 22px 44px -28px rgba(15,23,42,.35)', cardBg: 'var(--soft)', altBg: 'var(--soft)',
      heroShape: 'radial-gradient(circle at 18% 112%, rgba(255,255,255,.22), transparent 55%), radial-gradient(circle at 92% 0%, rgba(255,255,255,.14), transparent 45%)'
    },
    trust: {
      name: '신뢰감', radius: '8px', cardR: '10px', btnR: '8px', icoR: '8px',
      secPad: '76px', heroPad: '84px', hw: '800', ls: '-0.01em',
      shadow: 'none', cardBg: 'var(--surface)', altBg: 'var(--bg)',
      heroShape: 'linear-gradient(90deg, rgba(255,255,255,.07) 1px, transparent 1px) 0 0/44px 44px, linear-gradient(rgba(255,255,255,.07) 1px, transparent 1px) 0 0/44px 44px'
    }
  };

  /* ─────────────────────────── 폰트 분위기 3종 (시스템 글꼴만 사용) ─────────────────────────── */
  var FONTS = {
    gothic: { name: '고딕', stack: 'system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Segoe UI", sans-serif' },
    serif: { name: '명조', stack: '"Nanum Myeongjo", "AppleMyungjo", "Noto Serif KR", Batang, Georgia, serif' },
    round: { name: '둥근', stack: 'ui-rounded, "SF Pro Rounded", "NanumSquareRound", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif' }
  };

  /* ─────────────────────────── 인라인 SVG 아이콘 (직접 그린 오리지널) ─────────────────────────── */
  var ICONS = {
    bean: '<circle cx="12" cy="12" r="8"/><path d="M7.5 8.5c3 1.5 5.5 4.5 9 8.5"/>',
    cup: '<path d="M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V8z"/><path d="M16 9.5h2a2.8 2.8 0 0 1 0 5.5h-2"/><path d="M8.5 3.5v2M12 2.5v3M15.5 3.5v2"/>',
    seat: '<path d="M6 12V8a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4"/><path d="M4 12h16v4H4z"/><path d="M6 16v4M18 16v4"/>',
    sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    heart: '<path d="M12 20s-7-4.4-7-9.5A4 4 0 0 1 12 7.8 4 4 0 0 1 19 10.5C19 15.6 12 20 12 20z"/>',
    shield: '<path d="M12 3l7 3v5.5c0 4.4-3 8-7 9.5-4-1.5-7-5.1-7-9.5V6z"/><path d="M8.8 12l2.2 2.2 4.2-4.4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    chat: '<path d="M4.5 5h15A1.5 1.5 0 0 1 21 6.5v9a1.5 1.5 0 0 1-1.5 1.5H11l-4.5 4v-4h-2A1.5 1.5 0 0 1 3 15.5v-9A1.5 1.5 0 0 1 4.5 5z"/><path d="M8 9.5h8M8 12.5h5"/>',
    calendar: '<rect x="4" y="5.5" width="16" height="14" rx="2.5"/><path d="M8 3.5v4M16 3.5v4M4 10h16"/><path d="M9 14h2M13 14h2"/>',
    pen: '<path d="M4 20l4.2-1 10-10a2.1 2.1 0 0 0-3-3l-10 10z"/><path d="M13.5 7.5l3 3"/>',
    leaf: '<path d="M5 19c0-8 5.5-13 14-13 0 8.5-5 14-13 14"/><path d="M5 19c3-4.5 6.5-7.5 11-9"/>',
    bolt: '<path d="M13 3L5.5 13.5H11L10 21l7.5-10.5H12z"/>',
    check: '<circle cx="12" cy="12" r="8.5"/><path d="M8.3 12.4l2.5 2.5 4.9-5.2"/>',
    pin: '<path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15 12 21 12 21z"/><circle cx="12" cy="10" r="2.4"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
    book: '<path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v15H7.5A2.5 2.5 0 0 0 5 20.5z"/><path d="M5 20.5A2.5 2.5 0 0 1 7.5 18H19v3H7.5A2.5 2.5 0 0 1 5 20.5z"/>',
    users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16 14.7c2.2.2 3.9 1.7 4.5 4.3"/>'
  };

  /* ─────────────────────────── 업종별 문구 템플릿 7종 (오리지널 작성) ─────────────────────────── */
  var IND = {
    cafe: {
      label: '카페·디저트', defaultName: '모닝빈', schemaType: 'CafeOrCoffeeShop',
      headline: '천천히 내려 마시는, 동네 커피 한 잔',
      tagline: '매일 아침 직접 로스팅한 원두와 수제 디저트를 정성껏 내어 드립니다.',
      cta: '매장 오시는 길', servicesTitle: '이 공간이 좋은 이유',
      menuTitle: '대표 메뉴', menuKicker: 'MENU & PRICE',
      keywords: ['동네 카페', '커피', '디저트', '로스팅'],
      features: [
        { icon: 'bean', title: '직접 로스팅한 원두', desc: '매주 작은 배치로 신선하게 볶아 원두 본연의 향을 살립니다.' },
        { icon: 'cup', title: '매일 구운 수제 디저트', desc: '스콘과 케이크를 매장에서 직접 구워 커피와 어울리게 냅니다.' },
        { icon: 'seat', title: '오래 머물기 좋은 자리', desc: '콘센트와 넓은 테이블을 갖춰 혼자 일하기에도 편안합니다.' }
      ],
      menu: [
        { name: '아메리카노', price: '4,500원', desc: '산미와 바디를 골라 마시는 기본 커피' },
        { name: '카페라떼', price: '5,000원', desc: '부드러운 우유 거품과 진한 에스프레소' },
        { name: '수제 스콘', price: '4,000원', desc: '매일 아침 굽는 플레인 스콘' },
        { name: '계절 디저트', price: '5,500원', desc: '제철 과일을 올린 시즌 한정 메뉴' }
      ],
      faq: [
        { q: '주차는 되나요?', a: '매장 앞 공영주차장을 1시간 무료로 이용하실 수 있습니다.' },
        { q: '노트북 작업이 가능한가요?', a: '네, 콘센트가 있는 좌석이 있고 평일 오전에는 비교적 조용합니다.' },
        { q: '예약 없이 방문해도 되나요?', a: '네, 예약 없이 편하게 오시면 됩니다. 단체 방문은 미리 연락 주세요.' }
      ],
      hours: '매일 09:00 – 21:00 · 매주 월요일 휴무'
    },
    beauty: {
      label: '뷰티·네일', defaultName: '글로우 네일', schemaType: 'BeautySalon',
      headline: '손끝에서 시작되는 나만의 분위기',
      tagline: '1:1 예약제로 진행하는 맞춤 네일·속눈썹 케어로 편안한 시간을 드립니다.',
      cta: '예약 문의하기', servicesTitle: '이런 점을 약속해요',
      menuTitle: '대표 시술', menuKicker: 'MENU & PRICE',
      keywords: ['네일샵', '젤 네일', '속눈썹 펌', '뷰티'],
      features: [
        { icon: 'clock', title: '1:1 예약제', desc: '한 시간에 한 분만 모셔서 서두르지 않고 꼼꼼하게 진행합니다.' },
        { icon: 'shield', title: '위생 관리', desc: '사용한 도구는 매 시술마다 소독하고 일회용 도구를 함께 사용합니다.' },
        { icon: 'chat', title: '상담 후 시술', desc: '손 모양과 일상을 듣고 어울리는 디자인과 컬러를 함께 고릅니다.' }
      ],
      menu: [
        { name: '젤 네일 (원컬러)', price: '38,000원', desc: '기본 케어 포함' },
        { name: '아트 네일', price: '55,000원', desc: '디자인 상담 후 진행' },
        { name: '속눈썹 펌', price: '45,000원', desc: '약 60분 소요' },
        { name: '손 케어 & 패디', price: '42,000원', desc: '각질 정리와 영양 코팅' }
      ],
      faq: [
        { q: '예약은 어떻게 하나요?', a: '오픈채팅 또는 연락처로 희망 날짜와 시간을 보내 주시면 가능한 시간을 안내드립니다.' },
        { q: '시술 시간은 얼마나 걸리나요?', a: '기본 젤 네일은 약 60~80분, 아트는 디자인에 따라 90~120분 정도 걸립니다.' },
        { q: '처음인데 어떤 디자인이 좋을까요?', a: '상담 후 피부 톤과 손 모양에 맞는 디자인을 함께 추천해 드립니다.' }
      ],
      hours: '화–일 11:00 – 20:00 · 매주 월요일 휴무'
    },
    fitness: {
      label: '피트니스', defaultName: '밸런스 핏', schemaType: 'HealthClub',
      headline: '꾸준히 이어가는, 1:1 맞춤 운동',
      tagline: '체력과 목표를 함께 살피고 운동하는 습관을 만들어 가는 조용한 공간입니다.',
      cta: '체험 신청하기', servicesTitle: '이렇게 함께합니다',
      menuTitle: '프로그램 안내', menuKicker: 'PROGRAM & PRICE',
      keywords: ['헬스', '퍼스널 트레이닝', '피트니스', '운동'],
      features: [
        { icon: 'bolt', title: '1:1 맞춤 프로그램', desc: '체력과 목표를 확인한 뒤 개인에게 맞는 운동을 함께 정합니다.' },
        { icon: 'users', title: '소수 정예 수업', desc: '한 타임당 적은 인원으로 자세 하나하나 확인해 드립니다.' },
        { icon: 'calendar', title: '변화 기록', desc: '운동 기록과 체성분을 주기적으로 남겨 변화를 눈으로 확인합니다.' }
      ],
      menu: [
        { name: '1:1 퍼스널 트레이닝 (10회)', price: '550,000원', desc: '체험 포함, 상담 후 일정 조율' },
        { name: '소수 정예 그룹 수업 (월 8회)', price: '120,000원', desc: '4인 이하로 진행' },
        { name: '체험 수업 (1회)', price: '10,000원', desc: '첫 방문 시 운동 진단 포함' },
        { name: '등록 회원 월 이용', price: '80,000원', desc: '기구 자유 이용' }
      ],
      faq: [
        { q: '운동을 처음 시작해도 괜찮나요?', a: '네, 체력과 컨디션에 맞춰 가장 기본 동작부터 천천히 안내합니다.' },
        { q: '체험 수업에는 무엇이 포함되나요?', a: '기초 체력 진단과 30분 체험, 앞으로의 운동 방향 상담이 포함됩니다.' },
        { q: '주차는 가능한가요?', a: '건물 주차장을 1시간 무료로 이용하실 수 있습니다.' }
      ],
      hours: '평일 06:00 – 22:00 · 토요일 09:00 – 15:00 · 일요일 휴무'
    },
    class: {
      label: '1인 클래스', defaultName: '오후의 공방', schemaType: 'EducationalOrganization',
      headline: '한 번의 수업으로 완성하는, 작은 기술',
      tagline: '소수 인원으로 진행하는 원데이 클래스에서 나만의 작품을 완성해 보세요.',
      cta: '수강 신청하기', servicesTitle: '수업의 특징',
      menuTitle: '수업 목록', menuKicker: 'CLASS & PRICE',
      keywords: ['원데이 클래스', '공방', '취미', '수업'],
      features: [
        { icon: 'users', title: '소수 정예 수업', desc: '최대 4명으로 진행해 궁금한 점을 바로바로 확인해 드립니다.' },
        { icon: 'bag', title: '재료 포함', desc: '수업에 필요한 재료와 도구를 모두 준비해 두어 가볍게 오시면 됩니다.' },
        { icon: 'heart', title: '초보자 환영', desc: '처음이어도 완성할 수 있도록 단계별로 차근차근 알려드립니다.' }
      ],
      menu: [
        { name: '원데이 입문 클래스', price: '45,000원', desc: '약 2시간, 재료 포함' },
        { name: '4주 정규 클래스', price: '160,000원', desc: '주 1회, 재료 포함' },
        { name: '커플·친구 클래스', price: '80,000원', desc: '2인 1팀' },
        { name: '작품 완성 사진 촬영', price: '무료', desc: '수업 후 촬영해 드립니다' }
      ],
      faq: [
        { q: '수업은 어떻게 신청하나요?', a: '연락처나 오픈채팅으로 원하는 날짜를 보내 주시면 가능한 시간을 안내드립니다.' },
        { q: '준비물이 있나요?', a: '재료와 도구는 모두 준비되어 있어 편한 옷차림으로 오시면 됩니다.' },
        { q: '취소는 언제까지 가능한가요?', a: '수업 하루 전까지 알려 주시면 일정을 바꿔 드립니다.' }
      ],
      hours: '화–일 11:00 – 19:00 · 매주 월요일 휴무'
    },
    consult: {
      label: '상담·병원', defaultName: '마음쉼 상담소', schemaType: 'ProfessionalService',
      headline: '이야기만으로도 마음이 가벼워지도록',
      tagline: '예약제로 운영하는 1:1 상담 공간에서 편안하고 단정하게 이야기를 들어 드립니다.',
      cta: '상담 예약하기', servicesTitle: '이런 점을 지킵니다',
      menuTitle: '상담 안내', menuKicker: 'COUNSELING & FEE',
      keywords: ['상담', '예약제', '1:1 상담', '클리닉'],
      features: [
        { icon: 'heart', title: '1:1 비공개 상담', desc: '오롯이 한 분만을 위해 시간을 비워 두고 이야기를 듣습니다.' },
        { icon: 'calendar', title: '예약제 운영', desc: '기다리는 시간 없이 예약한 시간에 맞춰 진행합니다.' },
        { icon: 'check', title: '정기적인 경과 확인', desc: '상담 후에도 필요한 안내를 꾸준히 이어 드립니다.' }
      ],
      menu: [
        { name: '첫 상담 (50분)', price: '50,000원', desc: '현재 상황과 고민을 함께 정리' },
        { name: '정기 상담 (50분)', price: '50,000원', desc: '첫 상담 후 이어서 진행' },
        { name: '커플·가족 상담 (80분)', price: '80,000원', desc: '2인 이상 함께 진행' },
        { name: '전화·온라인 상담 (40분)', price: '40,000원', desc: '예약 후 진행' }
      ],
      faq: [
        { q: '예약 없이 방문해도 되나요?', a: '예약제로 운영하고 있어 미리 연락 주시면 바로 안내해 드립니다.' },
        { q: '상담 내용은 비밀이 지켜지나요?', a: '네, 상담에서 나눈 이야기는 관련 법과 규정에 따라 비밀이 지켜집니다.' },
        { q: '상담은 얼마나 걸리나요?', a: '첫 상담은 약 50분이며 상황에 따라 시간을 조율할 수 있습니다.' }
      ],
      hours: '평일 10:00 – 19:00 · 토요일 10:00 – 14:00 · 일요일 휴무'
    },
    freelance: {
      label: '프리랜서', defaultName: '스튜디오 모노', schemaType: 'ProfessionalService',
      headline: '브랜드의 한 줄을 함께 쓰는 파트너',
      tagline: '기획부터 결과물까지 혼자 책임지고 진행하는 1인 프리랜스 서비스입니다.',
      cta: '프로젝트 문의하기', servicesTitle: '함께 일하는 방식',
      menuTitle: '서비스 안내', menuKicker: 'SERVICE & PRICE',
      keywords: ['프리랜서', '포트폴리오', '외주', '1인 사업'],
      features: [
        { icon: 'pen', title: '혼자 책임지는 작업', desc: '기획·작업·수정을 한 사람이 끝까지 맡아 소통이 빠릅니다.' },
        { icon: 'calendar', title: '투명한 일정', desc: '시작 전에 단계별 일정과 결과물을 문서로 정해 두고 진행합니다.' },
        { icon: 'chat', title: '쉬운 수정', desc: '작업 중에도 편하게 의견을 주실 수 있도록 소통 창구를 열어 둡니다.' }
      ],
      menu: [
        { name: '브랜드 로고·상세페이지', price: '350,000원~', desc: '범위에 따라 견적 조율' },
        { name: '웹사이트 랜딩페이지', price: '500,000원~', desc: '기획·디자인·배포 포함' },
        { name: '숏폼 영상 편집 (1편)', price: '120,000원~', desc: '자막·효과음 포함' },
        { name: '월 유지보수', price: '150,000원', desc: '월 1회 수정 포함' }
      ],
      faq: [
        { q: '견적은 어떻게 받나요?', a: '연락처나 오픈채팅으로 원하는 작업과 일정을 보내 주시면 1~2일 안에 답변드립니다.' },
        { q: '작업 기간은 얼마나 걸리나요?', a: '작업 범위에 따라 다르지만 보통 1~3주 정도 걸립니다.' },
        { q: '대면 회의가 꼭 필요한가요?', a: '온라인으로 충분히 진행할 수 있고, 필요하면 편하게 조율합니다.' }
      ],
      hours: '평일 10:00 – 18:00 · 온라인 문의 상시 접수'
    },
    general: {
      label: '일반', defaultName: '우리 브랜드', schemaType: 'LocalBusiness',
      headline: '한 줄로 전하는, 우리 이야기',
      tagline: '작은 시작이지만 꼭 필요한 일을 정성껏 하고 있습니다.',
      cta: '문의하기', servicesTitle: '이런 점이 다릅니다',
      menuTitle: '제공 서비스', menuKicker: 'SERVICE & PRICE',
      keywords: ['소상공인', '가게 소개', '홈페이지'],
      features: [
        { icon: 'sparkle', title: '정성껏 만드는 일', desc: '작은 부분까지 직접 챙기고 꼼꼼하게 진행합니다.' },
        { icon: 'chat', title: '빠른 소통', desc: '궁금한 점은 편하게 연락 주시면 바로 답변드립니다.' },
        { icon: 'shield', title: '믿을 수 있는 진행', desc: '시작 전에 내용과 일정을 분명히 정하고 진행합니다.' }
      ],
      menu: [
        { name: '기본 서비스', price: '30,000원~', desc: '상담 후 범위 확정' },
        { name: '스탠다드', price: '80,000원~', desc: '기본 서비스 + 추가 옵션' },
        { name: '프리미엄', price: '150,000원~', desc: '기획부터 마무리까지' },
        { name: '맞춤 견적', price: '협의', desc: '필요한 것만 골라서 진행' }
      ],
      faq: [
        { q: '어떻게 문의하나요?', a: '연락처나 오픈채팅으로 편하게 연락 주시면 됩니다.' },
        { q: '가격은 정해져 있나요?', a: '기본 가격이 있고, 필요한 범위에 따라 조율합니다.' },
        { q: '어디서 진행하나요?', a: '오시는 길 안내를 참고해 주시고, 필요하면 방문 일정을 조율합니다.' }
      ],
      hours: '평일 10:00 – 18:00 · 주말 예약 가능'
    }
  };

  /* ─────────────────────────── 빠른 예시 6종 ─────────────────────────── */
  var EXAMPLES = {
    cafe: { palette: 'coral', mood: 'warm', prompt: "성수동에서 작은 동네 카페 '모닝빈'을 운영하고 있어요. 직접 로스팅한 원두와 수제 디저트를 팔고, 평일 오전에는 조용히 일하기 좋은 공간이에요." },
    beauty: { palette: 'plum', mood: 'warm', prompt: "홍대에서 1:1 예약제 네일샵 '글로우 네일'을 운영하고 있어요. 젤 네일과 속눈썹 펌을 전문으로 하고, 처음 오시는 분도 편하게 상담받을 수 있어요." },
    fitness: { palette: 'navy', mood: 'trust', prompt: "잠실에서 1:1 퍼스널 트레이닝을 하는 '밸런스 핏'을 운영하고 있어요. 운동을 처음 시작하는 직장인 회원이 많아요." },
    class: { palette: 'forest', mood: 'warm', prompt: "연남동에서 도자기 원데이 클래스를 진행하는 1인 공방 '오후의 공방'이에요. 최대 4명이 함께 손으로 그릇을 만드는 수업이에요." },
    consult: { palette: 'indigo', mood: 'trust', prompt: "분당에서 1:1 심리 상담을 하는 '마음쉼 상담소'를 운영하고 있어요. 예약제로 조용하게 상담하고 싶은 분들을 만나요." },
    freelance: { palette: 'navy', mood: 'minimal', prompt: "저는 브랜드 로고와 랜딩페이지를 만드는 프리랜서 디자이너 '스튜디오 모노'입니다. 기획부터 디자인, 배포까지 혼자 맡아서 진행해요." }
  };

  var DEFAULT_CONTACT = '010-1234-5678';
  var DEFAULT_ADDRESS = '서울 마포구 와우산로 15';

  var INDUSTRY_KEYWORDS = {
    cafe: ['카페', '커피', '디저트', '베이커리', '빵집', '브런치', '로스팅', '케이크', '스콘', '음료', '찻집'],
    beauty: ['네일', '뷰티', '미용실', '헤어', '속눈썹', '피부', '왁싱', '메이크업', '미용', '펌'],
    fitness: ['헬스', '피트니스', '요가', '필라테스', '퍼스널', '트레이닝', '운동', '체육관', '크로스핏', '수영', 'pt'],
    class: ['클래스', '원데이', '공방', '레슨', '과외', '도예', '베이킹', '드로잉', '수업', '취미', '악기'],
    consult: ['상담', '병원', '의원', '치과', '한의원', '심리', '세무', '노무', '변호사', '법무', '클리닉', '진료', '상담소'],
    freelance: ['프리랜서', '디자이너', '개발자', '작가', '편집', '마케팅', '영상', '번역', '일러스트', '웹디자인', '로고', '랜딩페이지']
  };

  /* ─────────────────────────── 작은 유틸 ─────────────────────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function str(v, max) { return typeof v === 'string' ? v.slice(0, max) : ''; }
  function shorten(s, n) {
    s = String(s || '').replace(/\s+/g, ' ').trim();
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  }
  function pal(id) {
    for (var i = 0; i < PALETTES.length; i++) if (PALETTES[i].id === id) return PALETTES[i];
    return PALETTES[0];
  }

  function b64urlEncode(text) {
    var bytes = new TextEncoder().encode(text);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64urlDecode(code) {
    var s = String(code).replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  /* ─────────────────────────── 설명 문장 → 설정값 분석 ─────────────────────────── */
  function detectIndustry(text) {
    var low = String(text).toLowerCase();
    var best = 'general', bestScore = 0, bestIndex = 999;
    Object.keys(INDUSTRY_KEYWORDS).forEach(function (key) {
      var score = 0, firstIdx = 999;
      INDUSTRY_KEYWORDS[key].forEach(function (kw) {
        var k = kw.toLowerCase();
        var idx = low.indexOf(k);
        var from = 0, hits = 0;
        while (idx !== -1 && hits < 6) {
          hits++;
          if (idx < firstIdx) firstIdx = idx;
          from = idx + k.length;
          idx = low.indexOf(k, from);
        }
        score += hits;
      });
      if (score > bestScore || (score === bestScore && score > 0 && firstIdx < bestIndex)) {
        best = key; bestScore = score; bestIndex = firstIdx;
      }
    });
    return bestScore > 0 ? best : 'general';
  }

  function extractName(text, industry) {
    var t = IND[industry] || IND.general;
    // 1) 따옴표로 감싼 이름: '모닝빈', "글로우 네일", 「오후의 공방」
    var mq = text.match(/[「『"'“”‘’]([^"'“”‘’「」『』\n]{1,24})[」』"'“”‘’]/);
    if (mq) {
      var q = mq[1].replace(/\s*(입니다|이에요|예요|이에요\.?)$/, '').trim();
      if (q.length >= 2) return q.slice(0, 24);
    }
    // 2) 문장 앞부분 "○○은/는/이라는 ..."
    var ms = text.match(/^([가-힣A-Za-z0-9]{2,12})(?:은|는|이라는|라고|입니다)\s/);
    if (ms) {
      var stop = { '저는': 1, '우리는': 1, '여기는': 1, '이곳은': 1, '제가': 1, '저희는': 1, '이곳': 1 };
      if (!stop[ms[1]]) return ms[1].slice(0, 24);
    }
    // 3) 동네 + 업종: "성수동에서 작은 카페를" → "성수동 카페"
    var mr = text.match(/([가-힣]{1,5}(?:동|역|구|읍|면))[^.!?\n]{0,18}?(카페|네일샵|네일|미용실|헤어샵|피트니스|헬스장|요가원|필라테스|공방|상담소|병원|의원|치과|한의원|스튜디오|학원)/);
    if (mr) return (mr[1] + ' ' + mr[2]).slice(0, 24);
    return '';
  }

  function extractTagline(text) {
    var s = String(text).replace(/\s+/g, ' ').trim();
    var m = s.match(/^(.{6,100}?[.!?。])(?:\s|$)/);
    var first = m ? m[1] : s;
    first = first.replace(/\s*[.!?。]$/, '').trim();
    if (first.length < 6) return '';
    return first.slice(0, 100);
  }

  function extractContact(text) {
    var url = text.match(/https?:\/\/[^\s]+/);
    if (url) return url[0].replace(/[),.]+$/, '');
    var tel = text.match(/(?:0\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4})/);
    if (tel && tel[0].replace(/\D/g, '').length >= 9) return tel[0].replace(/\s+/g, '');
    var mail = text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);
    if (mail) return mail[0];
    return '';
  }

  function extractAddress(text) {
    var m = text.match(/((?:서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충청|전라|경상|제주)[가-힣\s]{0,12}?(?:로|길|번길)\s?\d{1,4}(?:-\d{1,4})?)/);
    return m ? m[1].trim().slice(0, 80) : '';
  }

  function contactInfo(raw) {
    var c = String(raw || '').trim();
    if (!c) return { kind: 'none', href: '', label: '', tel: '' };
    if (/^https?:\/\//i.test(c)) {
      var isChat = /open\.kakao|kakao|talk|chat|forms\.gle|naver\.me|instagram\.com|blog\.naver|tally\.so|stripe\.com|booking/i.test(c);
      return { kind: 'link', href: c, label: isChat ? '온라인으로 문의하기' : '온라인으로 보기', tel: '' };
    }
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return { kind: 'email', href: 'mailto:' + c, label: c, tel: '' };
    var tel = c.replace(/[^\d+]/g, '');
    if (tel.length >= 7) return { kind: 'tel', href: 'tel:' + tel, label: c, tel: c };
    return { kind: 'text', href: '', label: c, tel: '' };
  }

  /* ─────────────────────────── 설정 정규화 ─────────────────────────── */
  function normalizeConfig(raw) {
    var r = raw && typeof raw === 'object' ? raw : {};
    var cfg = {
      v: 1,
      prompt: str(r.prompt, 400),
      industry: IND[r.industry] ? r.industry : 'general',
      name: str(r.name, 30),
      tagline: str(r.tagline, 120),
      contact: str(r.contact, 120),
      address: str(r.address, 80),
      cta: str(r.cta, 24),
      palette: PALETTES.some(function (p) { return p.id === r.palette; }) ? r.palette : 'indigo',
      mood: MOODS[r.mood] ? r.mood : 'minimal',
      font: FONTS[r.font] ? r.font : 'gothic',
      sections: {}
    };
    var secs = r.sections && typeof r.sections === 'object' ? r.sections : {};
    ['services', 'menu', 'faq', 'contact', 'badge'].forEach(function (k) {
      cfg.sections[k] = secs[k] === undefined ? true : !!secs[k];
    });
    return cfg;
  }

  /* ─────────────────────────── 생성 HTML 문서 만들기 ─────────────────────────── */
  function iconSvg(key) {
    var inner = ICONS[key] || ICONS.sparkle;
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + '</svg>';
  }

  function buildPageHtml(cfg) {
    var t = IND[cfg.industry] || IND.general;
    var p = pal(cfg.palette);
    var m = MOODS[cfg.mood] || MOODS.minimal;
    var f = FONTS[cfg.font] || FONTS.gothic;
    var s = cfg.sections || {};
    var name = (cfg.name || '').trim() || t.defaultName;
    var tagline = (cfg.tagline || '').trim() || t.tagline;
    var address = (cfg.address || '').trim();
    var cta = (cfg.cta || '').trim() || t.cta;
    var cl = contactInfo(cfg.contact);
    var hasContact = !!s.contact;
    var targets = [];
    if (s.services) targets.push('#services');
    if (s.menu) targets.push('#menu');
    if (s.faq) targets.push('#faq');
    if (hasContact) targets.push('#contact');
    var ctaHref = hasContact ? '#contact' : (targets[0] || '#top');
    var initial = name.slice(0, 1);
    var year = new Date().getFullYear();

    var title = name + ' — ' + shorten(tagline, 42);
    var desc = shorten(tagline + (address ? ' · ' + address : ''), 155);
    var keywords = [name, t.label].concat(t.keywords, ['홈페이지']).join(', ');
    var fav = 'data:image/svg+xml,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="' + p.primary + '"/><text x="32" y="43" font-size="32" font-weight="700" font-family="sans-serif" text-anchor="middle" fill="' + p.primaryInk + '">' + initial.replace(/[<&>]/g, '') + '</text></svg>'
    );

    var ld = { '@context': 'https://schema.org', '@type': t.schemaType || 'LocalBusiness', name: name, description: tagline };
    if (address) ld.address = { '@type': 'PostalAddress', streetAddress: address, addressCountry: 'KR' };
    if (cl.tel) ld.telephone = cl.tel;
    if (cl.kind === 'link') ld.sameAs = cl.href;
    var ldJson = JSON.stringify(ld, null, 2).replace(/</g, '\\u003c');

    var css = [
      ':root{--bg:' + p.bg + ';--surface:' + p.surface + ';--ink:' + p.ink + ';--mut:' + p.muted + ';--primary:' + p.primary + ';--primary-ink:' + p.primaryInk + ';--accent:' + p.accent + ';--soft:' + p.soft + ';--line:' + p.line + ';--hero-bg:' + p.heroBg + ';--hero-ink:' + p.heroInk + ';--hero-mut:' + p.heroMut + ';--chip:' + p.chip + ';--r:' + m.radius + ';--cr:' + m.cardR + ';--br:' + m.btnR + ';--ir:' + m.icoR + ';--sec:' + m.secPad + ';--hero-pad:' + m.heroPad + ';--shadow:' + m.shadow + ';--card-bg:' + m.cardBg + ';--alt-bg:' + m.altBg + ';--hw:' + m.hw + ';--ls:' + m.ls + ';--hero-shape:' + m.heroShape + '}',
      '*{box-sizing:border-box}',
      'html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}',
      'body{margin:0;font-family:' + f.stack + ';background:var(--bg);color:var(--ink);line-height:1.68;-webkit-font-smoothing:antialiased;word-break:keep-all}',
      'img,svg{display:block;max-width:100%}',
      'a{color:inherit}',
      '.wrap{width:min(1080px,100% - 40px);margin-inline:auto}',
      '.hdr{position:sticky;top:0;z-index:20;background:rgba(255,255,255,.88);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border-bottom:1px solid var(--line)}',
      '.hdr-in{display:flex;align-items:center;justify-content:space-between;gap:16px;height:64px}',
      '.logo-w{display:inline-flex;align-items:center;gap:9px;text-decoration:none;font-weight:800;letter-spacing:var(--ls);font-size:17px;min-width:0}',
      '.logo{width:32px;height:32px;flex:0 0 auto;border-radius:calc(var(--ir) * .8);background:var(--primary);color:var(--primary-ink);display:grid;place-items:center;font-size:14px;font-weight:800;font-style:normal}',
      '.logo-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:42vw}',
      '.nav{display:flex;gap:4px}',
      '.nav a{text-decoration:none;font-size:14px;font-weight:600;color:var(--mut);padding:8px 11px;border-radius:8px}',
      '.nav a:hover{color:var(--primary);background:var(--soft)}',
      '.hdr-cta{display:inline-flex;align-items:center;min-height:40px;padding:0 16px;border-radius:var(--br);background:var(--primary);color:var(--primary-ink);font-size:13.5px;font-weight:700;text-decoration:none;white-space:nowrap}',
      '.hero{position:relative;overflow:hidden;background:var(--hero-bg);color:var(--hero-ink);padding:var(--hero-pad) 0}',
      '.hero::before{content:"";position:absolute;inset:0;background:var(--hero-shape);pointer-events:none}',
      '.hero::after{content:"";position:absolute;width:420px;height:420px;border-radius:50%;right:-150px;bottom:-230px;background:radial-gradient(circle,rgba(255,255,255,.15),transparent 62%);pointer-events:none}',
      '.hero .wrap{position:relative;z-index:1}',
      '.kicker{display:inline-flex;align-items:center;gap:8px;margin:0 0 16px;padding:6px 13px;border-radius:999px;background:var(--chip);font-size:12.5px;font-weight:700;letter-spacing:.04em;color:var(--hero-ink)}',
      '.kicker::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.75}',
      '.hero h1{margin:0 0 14px;font-size:clamp(30px,5vw,54px);line-height:1.16;letter-spacing:var(--ls);font-weight:var(--hw);max-width:15em}',
      '.hero .lead{margin:0 0 26px;max-width:36em;font-size:clamp(15.5px,1.8vw,19px);color:var(--hero-mut);line-height:1.7}',
      '.actions{display:flex;flex-wrap:wrap;gap:10px}',
      '.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:50px;padding:0 24px;border-radius:var(--br);font-weight:700;font-size:15px;text-decoration:none;transition:transform .15s,filter .15s}',
      '.btn:hover{transform:translateY(-1px)}',
      '.btn-primary{background:var(--primary);color:var(--primary-ink)}',
      '.hero .btn-primary{background:#fff;color:var(--primary)}',
      '.hero .btn-ghost{border:1.5px solid rgba(255,255,255,.55);color:#fff}',
      '.hero .btn-ghost:hover{background:rgba(255,255,255,.12)}',
      '.hero-loc{display:inline-flex;align-items:center;gap:7px;margin:22px 0 0;font-size:13.5px;color:var(--hero-mut)}',
      '.hero-loc svg{width:15px;height:15px;flex:0 0 auto}',
      '.block{padding:var(--sec) 0}',
      '.block.alt{background:var(--alt-bg)}',
      '.sec-head{max-width:640px;margin:0 0 32px}',
      '.sec-k{display:block;margin:0 0 8px;font-size:12px;font-weight:800;letter-spacing:.14em;color:var(--accent)}',
      'h2{margin:0 0 8px;font-size:clamp(23px,3.2vw,34px);line-height:1.25;letter-spacing:var(--ls);font-weight:var(--hw)}',
      '.sec-sub{margin:0;font-size:15.5px;color:var(--mut)}',
      '.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}',
      '.card{background:var(--card-bg);border:1px solid var(--line);border-radius:var(--cr);padding:26px 24px;box-shadow:var(--shadow)}',
      '.m-trust .card{border-top:4px solid var(--primary)}',
      '.m-warm .card .ico{background:var(--surface)}',
      '.card .ico{width:46px;height:46px;border-radius:var(--ir);display:grid;place-items:center;background:var(--soft);color:var(--primary);margin-bottom:16px}',
      '.card .ico svg{width:24px;height:24px}',
      '.card h3{margin:0 0 8px;font-size:18px;font-weight:800;letter-spacing:-.01em;line-height:1.35}',
      '.card p{margin:0;font-size:14.5px;color:var(--mut);line-height:1.65}',
      '.menu{list-style:none;margin:0;padding:0;background:var(--surface);border:1px solid var(--line);border-radius:var(--cr);overflow:hidden;box-shadow:var(--shadow)}',
      '.menu li{display:flex;align-items:baseline;justify-content:space-between;gap:16px;padding:18px 24px;border-top:1px solid var(--line)}',
      '.menu li:first-child{border-top:0}',
      '.m-txt{display:flex;flex-direction:column;gap:2px;min-width:0}',
      '.m-txt strong{font-size:15.5px;font-weight:700;line-height:1.4}',
      '.m-txt span{font-size:13px;color:var(--mut);line-height:1.5}',
      '.m-price{flex:0 0 auto;font-size:15.5px;font-weight:800;color:var(--primary);white-space:nowrap;font-variant-numeric:tabular-nums}',
      '.faq{display:grid;gap:8px}',
      '.faq details{background:var(--surface);border:1px solid var(--line);border-radius:var(--cr);padding:0 20px;box-shadow:var(--shadow)}',
      '.faq summary{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:17px 0;cursor:pointer;font-size:15.5px;font-weight:700;line-height:1.45}',
      '.faq summary::-webkit-details-marker{display:none}',
      '.faq summary::after{content:"+";flex:0 0 auto;font-size:22px;font-weight:400;color:var(--accent);line-height:1;transition:transform .2s}',
      '.faq details[open] summary::after{transform:rotate(45deg)}',
      '.faq details p{margin:0 0 18px;font-size:14.5px;color:var(--mut);line-height:1.7}',
      '.contact-grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:30px;align-items:center}',
      '.cinfo{list-style:none;margin:18px 0 22px;padding:0;display:grid;gap:10px}',
      '.cinfo li{display:flex;gap:12px;align-items:baseline;font-size:14.5px}',
      '.cinfo li span{flex:0 0 72px;font-size:12.5px;font-weight:800;color:var(--accent);letter-spacing:.02em}',
      '.cinfo li strong{font-weight:700;min-width:0;overflow-wrap:anywhere}',
      '.cinfo li a{font-weight:700;color:var(--primary);text-decoration:underline;text-underline-offset:3px;min-width:0;overflow-wrap:anywhere}',
      '.mapcard{background:var(--surface);border:1px solid var(--line);border-radius:var(--cr);padding:14px;box-shadow:var(--shadow)}',
      '.mapcard svg{width:100%;height:auto;border-radius:calc(var(--cr) - 6px)}',
      '.map-lab{display:block;padding:10px 4px 2px;font-size:13px;font-weight:700;color:var(--mut);text-align:center}',
      '.map-links{display:flex;flex-wrap:wrap;gap:8px}',
      '.map-links .btn{min-height:44px;padding:0 16px;font-size:13.5px}',
      '.btn-line{background:var(--surface);color:var(--primary);border:1.5px solid var(--line)}',
      '.ftr{background:#101227;color:#B9BEDD;padding:34px 0 26px}',
      '.ftr-in{display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap}',
      '.ftr-brand{display:flex;gap:10px;align-items:flex-start}',
      '.ftr-brand .logo{background:var(--primary);color:#fff}',
      '.ftr-brand strong{display:block;color:#fff;font-size:16.5px;font-weight:800;letter-spacing:var(--ls)}',
      '.ftr-brand p{margin:2px 0 0;font-size:13px;color:#9AA0C4;max-width:34em}',
      '.ftr-meta{font-size:12.5px;color:#858BB0;line-height:1.7}',
      '.ftr-meta p{margin:0}',
      '.ftr-note{margin:22px 0 0;padding-top:14px;border-top:1px solid rgba(255,255,255,.09);font-size:12px;color:#7C82A6;line-height:1.65}',
      '.ftr-badge{margin-top:12px}',
      '.ftr-badge a{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:700;color:#9AA0C4;text-decoration:none;border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:5px 11px}',
      '.ftr-badge a:hover{color:#fff;border-color:rgba(255,255,255,.3)}',
      '@media (max-width:820px){.nav{display:none}.cards{grid-template-columns:1fr}.contact-grid{grid-template-columns:1fr;gap:18px}.mapcard{order:-1}.ftr-in{flex-direction:column;gap:14px}}',
      '@media (max-width:560px){.wrap{width:calc(100% - 32px)}.hero{padding:60px 0 52px}.block{padding:56px 0}.hdr-in{height:58px}.hero .btn{width:100%}.menu li{padding:15px 16px;gap:10px}.card{padding:22px 18px}.cinfo li span{flex-basis:64px}.hdr-cta{display:none}}',
      '@media (max-width:380px){.m-price{font-size:14px}.m-txt strong{font-size:14.5px}}'
    ].join('');

    var h = [];
    h.push('<!DOCTYPE html>');
    h.push('<html lang="ko">');
    h.push('<head>');
    h.push('<meta charset="utf-8">');
    h.push('<meta name="viewport" content="width=device-width, initial-scale=1">');
    h.push('<title>' + esc(title) + '</title>');
    h.push('<meta name="description" content="' + esc(desc) + '">');
    h.push('<meta name="keywords" content="' + esc(keywords) + '">');
    h.push('<meta name="author" content="' + esc(name) + '">');
    h.push('<meta name="robots" content="index,follow">');
    h.push('<meta property="og:type" content="website">');
    h.push('<meta property="og:locale" content="ko_KR">');
    h.push('<meta property="og:site_name" content="' + esc(name) + '">');
    h.push('<meta property="og:title" content="' + esc(title) + '">');
    h.push('<meta property="og:description" content="' + esc(desc) + '">');
    h.push('<meta name="twitter:card" content="summary">');
    h.push('<meta name="twitter:title" content="' + esc(title) + '">');
    h.push('<meta name="twitter:description" content="' + esc(desc) + '">');
    h.push('<link rel="icon" href="' + fav + '">');
    h.push('<script type="application/ld+json">');
    h.push(ldJson);
    h.push('<\/script>');
    h.push('<style>' + css + '</style>');
    h.push('</head>');
    h.push('<body class="m-' + esc(cfg.mood) + '">');
    h.push('<header class="hdr"><div class="wrap hdr-in">');
    h.push('<a class="logo-w" href="#top"><span class="logo" aria-hidden="true">' + esc(initial) + '</span><span class="logo-name">' + esc(name) + '</span></a>');

    var nav = [];
    if (s.services) nav.push('<a href="#services">특징</a>');
    if (s.menu) nav.push('<a href="#menu">' + esc(t.menuTitle) + '</a>');
    if (s.faq) nav.push('<a href="#faq">자주 묻는 질문</a>');
    if (hasContact) nav.push('<a href="#contact">오시는 길</a>');
    if (nav.length) h.push('<nav class="nav" aria-label="페이지 내 이동">' + nav.join('') + '</nav>');
    h.push('<a class="hdr-cta" href="' + ctaHref + '">' + esc(cta) + '</a>');
    h.push('</div></header>');

    h.push('<main id="top">');
    // ── HERO
    h.push('<section class="hero">');
    h.push('<div class="wrap">');
    h.push('<p class="kicker">' + esc(t.label) + ' · ' + esc(name) + '</p>');
    h.push('<h1>' + esc(t.headline) + '</h1>');
    h.push('<p class="lead">' + esc(tagline) + '</p>');
    var secBtn = '';
    if (cl.kind === 'tel') secBtn = '<a class="btn btn-ghost" href="' + esc(cl.href) + '">전화하기</a>';
    else if (cl.kind === 'link') secBtn = '<a class="btn btn-ghost" href="' + esc(cl.href) + '" target="_blank" rel="noopener noreferrer">온라인 문의</a>';
    else if (cl.kind === 'email') secBtn = '<a class="btn btn-ghost" href="' + esc(cl.href) + '">이메일 문의</a>';
    h.push('<div class="actions"><a class="btn btn-primary" href="' + ctaHref + '">' + esc(cta) + '</a>' + secBtn + '</div>');
    if (address) {
      h.push('<p class="hero-loc"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15 12 21 12 21z"/><circle cx="12" cy="10" r="2.4"/></svg>' + esc(address) + '</p>');
    }
    h.push('</div></section>');

    // ── SERVICES
    if (s.services) {
      h.push('<section class="block" id="services"><div class="wrap">');
      h.push('<div class="sec-head"><span class="sec-k">HIGHLIGHTS</span><h2>' + esc(t.servicesTitle) + '</h2></div>');
      h.push('<div class="cards">');
      t.features.forEach(function (feat) {
        h.push('<article class="card"><div class="ico" aria-hidden="true">' + iconSvg(feat.icon) + '</div><h3>' + esc(feat.title) + '</h3><p>' + esc(feat.desc) + '</p></article>');
      });
      h.push('</div></div></section>');
    }

    // ── MENU / PRICE
    if (s.menu) {
      h.push('<section class="block alt" id="menu"><div class="wrap">');
      h.push('<div class="sec-head"><span class="sec-k">' + esc(t.menuKicker) + '</span><h2>' + esc(t.menuTitle) + '</h2><p class="sec-sub">가격과 구성은 운영 상황에 따라 달라질 수 있습니다. 정확한 내용은 연락처로 문의해 주세요.</p></div>');
      h.push('<ul class="menu">');
      t.menu.forEach(function (row) {
        h.push('<li><div class="m-txt"><strong>' + esc(row.name) + '</strong><span>' + esc(row.desc) + '</span></div><span class="m-price">' + esc(row.price) + '</span></li>');
      });
      h.push('</ul></div></section>');
    }

    // ── FAQ
    if (s.faq) {
      h.push('<section class="block" id="faq"><div class="wrap">');
      h.push('<div class="sec-head"><span class="sec-k">FAQ</span><h2>자주 묻는 질문</h2></div>');
      h.push('<div class="faq">');
      t.faq.forEach(function (item, i) {
        h.push('<details' + (i === 0 ? ' open' : '') + '><summary>' + esc(item.q) + '</summary><p>' + esc(item.a) + '</p></details>');
      });
      h.push('</div></div></section>');
    }

    // ── CONTACT
    if (hasContact) {
      var q = encodeURIComponent((name + ' ' + address).trim());
      h.push('<section class="block alt" id="contact"><div class="wrap contact-grid"><div>');
      h.push('<span class="sec-k">VISIT &amp; CONTACT</span><h2>오시는 길 · 연락처</h2>');
      h.push('<ul class="cinfo">');
      if (address) h.push('<li><span>주소</span><strong>' + esc(address) + '</strong></li>');
      if (cl.kind !== 'none') {
        var cLabel = cl.kind === 'link' ? '온라인' : cl.kind === 'email' ? '이메일' : '연락처';
        if (cl.href) {
          h.push('<li><span>' + cLabel + '</span><a href="' + esc(cl.href) + '"' + (cl.kind === 'link' ? ' target="_blank" rel="noopener noreferrer"' : '') + '>' + esc(cl.label) + '</a></li>');
        } else {
          h.push('<li><span>' + cLabel + '</span><strong>' + esc(cl.label) + '</strong></li>');
        }
      }
      h.push('<li><span>운영시간</span><strong>' + esc(t.hours) + '</strong></li>');
      h.push('</ul>');
      if (address) {
        h.push('<div class="actions map-links"><a class="btn btn-primary" href="https://map.kakao.com/link/search/' + q + '" target="_blank" rel="noopener noreferrer">카카오맵에서 보기</a><a class="btn btn-line" href="https://map.naver.com/p/search/' + q + '" target="_blank" rel="noopener noreferrer">네이버지도에서 보기</a></div>');
      }
      h.push('</div>');
      h.push('<div class="mapcard" aria-hidden="true"><svg viewBox="0 0 320 260" role="presentation">' +
        '<rect width="320" height="260" rx="20" fill="var(--soft)"/>' +
        '<path d="M0 192 C72 172 112 122 182 120 S292 70 320 60" stroke="var(--line)" stroke-width="20" fill="none" stroke-linecap="round"/>' +
        '<path d="M72 0 C92 72 132 122 120 260" stroke="var(--line)" stroke-width="14" fill="none"/>' +
        '<path d="M220 0 C210 60 250 120 320 150" stroke="var(--line)" stroke-width="10" fill="none"/>' +
        '<circle cx="120" cy="122" r="52" fill="var(--accent)" opacity=".14"/>' +
        '<circle cx="120" cy="122" r="28" fill="var(--accent)" opacity=".24"/>' +
        '<path d="M120 92c-15 0-27 12-27 27 0 20 27 45 27 45s27-25 27-45c0-15-12-27-27-27z" fill="var(--primary)"/>' +
        '<circle cx="120" cy="119" r="9" fill="#fff"/>' +
        '</svg><span class="map-lab">' + esc(address || name) + '</span></div>');
      h.push('</div></section>');
    }
    h.push('</main>');

    // ── FOOTER
    h.push('<footer class="ftr"><div class="wrap ftr-in">');
    h.push('<div class="ftr-brand"><span class="logo" aria-hidden="true">' + esc(initial) + '</span><div><strong>' + esc(name) + '</strong><p>' + esc(tagline) + '</p></div></div>');
    h.push('<div class="ftr-meta"><p>© ' + year + ' ' + esc(name) + '. All rights reserved.</p><p>' + esc(address || t.label) + '</p></div>');
    h.push('</div><div class="wrap"><p class="ftr-note">이 페이지의 가격·운영시간·안내 내용은 운영자가 직접 확인하고 관리합니다. 궁금한 점은 위 연락처로 문의해 주세요.</p>');
    if (s.badge) h.push('<div class="ftr-badge"><a href="' + ONELINE_URL + '" target="_blank" rel="noopener">한줄웹으로 무료 제작</a></div>');
    h.push('</div></footer>');
    h.push('</body>');
    h.push('</html>');
    return h.join('\n');
  }

  /* ─────────────────────────── 상태 & 저장소 ─────────────────────────── */
  var state = { config: null, draftId: null, view: 'desktop', step: 1, html: '' };
  var step1Choice = { palette: 'indigo', mood: 'minimal' };
  var store = { drafts: [], growth: {} };
  var previewTimer = null;
  var saveTimer = null;
  var toastTimer = null;

  function loadStore() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          var drafts = Array.isArray(o.drafts) ? o.drafts.filter(function (d) { return d && d.id && d.config; }).slice(0, 12).map(function (d) {
            return { id: String(d.id), name: String(d.name || '내 홈페이지').slice(0, 40), savedAt: Number(d.savedAt) || Date.now(), config: normalizeConfig(d.config) };
          }) : [];
          return { drafts: drafts, growth: (o.growth && typeof o.growth === 'object') ? o.growth : {} };
        }
      }
    } catch (e) {}
    return { drafts: [], growth: {} };
  }
  function persistStore() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(store)); } catch (e) {}
  }

  function timeAgo(ts) {
    var d = Date.now() - ts;
    if (d < 60000) return '방금 전';
    if (d < 3600000) return Math.floor(d / 60000) + '분 전';
    if (d < 86400000) return Math.floor(d / 3600000) + '시간 전';
    var dt = new Date(ts);
    return (dt.getMonth() + 1) + '.' + dt.getDate();
  }

  function renderDrafts() {
    // STEP 1 최근 초안
    var recent = $('#recentDrafts'), chips = $('#recentChips');
    if (recent && chips) {
      if (store.drafts.length) {
        recent.hidden = false;
        chips.innerHTML = store.drafts.slice(0, 3).map(function (d) {
          return '<button type="button" class="recent-chip" data-load="' + esc(d.id) + '">' + esc(d.name || '내 홈페이지') + ' <small>' + timeAgo(d.savedAt) + '</small></button>';
        }).join('');
      } else {
        recent.hidden = true;
        chips.innerHTML = '';
      }
    }
    // STEP 2 초안 목록
    var list = $('#draftList'), count = $('#draftCount');
    if (list && count) {
      count.textContent = String(store.drafts.length);
      if (!store.drafts.length) {
        list.innerHTML = '<li><p class="draft-empty">아직 저장된 초안이 없어요. 내용을 고치면 자동으로 저장됩니다.</p></li>';
      } else {
        list.innerHTML = store.drafts.map(function (d) {
          var cur = d.id === state.draftId ? ' is-current' : '';
          return '<li><button type="button" class="draft-open' + cur + '" data-load="' + esc(d.id) + '"><span>' + esc(d.name || '내 홈페이지') + '</span><small>' + timeAgo(d.savedAt) + '</small></button><button type="button" class="draft-del" data-del="' + esc(d.id) + '" aria-label="' + esc(d.name || '초안') + ' 삭제" title="초안 삭제">✕</button></li>';
        }).join('');
      }
    }
  }

  function saveDraftNow(cfg) {
    if (!cfg) return;
    if (!state.draftId) state.draftId = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    var copy = normalizeConfig(JSON.parse(JSON.stringify(cfg)));
    var entry = { id: state.draftId, name: (copy.name || '내 홈페이지').slice(0, 40), savedAt: Date.now(), config: copy };
    var idx = -1;
    for (var i = 0; i < store.drafts.length; i++) if (store.drafts[i].id === state.draftId) { idx = i; break; }
    if (idx >= 0) store.drafts.splice(idx, 1);
    store.drafts.unshift(entry);
    if (store.drafts.length > 12) store.drafts.length = 12;
    persistStore();
    renderDrafts();
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { if (state.config) saveDraftNow(state.config); }, 500);
  }

  function loadDraft(id) {
    for (var i = 0; i < store.drafts.length; i++) {
      if (store.drafts[i].id === id) {
        state.config = normalizeConfig(store.drafts[i].config);
        state.draftId = store.drafts[i].id;
        state.step = 2;
        enterStep2();
        showToast('초안을 불러왔어요.');
        return;
      }
    }
  }

  function deleteDraft(id) {
    store.drafts = store.drafts.filter(function (d) { return d.id !== id; });
    if (state.draftId === id) state.draftId = null;
    persistStore();
    renderDrafts();
    showToast('초안을 삭제했어요.');
  }

  /* ─────────────────────────── 토스트 · 클립보드 ─────────────────────────── */
  function showToast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 3000);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  /* ─────────────────────────── STEP 1 ↔ STEP 2 ─────────────────────────── */
  function updateCharCount() {
    var ta = $('#prompt');
    var cc = $('#charCount');
    if (ta && cc) cc.textContent = String(ta.value.length) + ' / 400';
  }

  function syncChoiceUI() {
    $$('#palettePick .swatch').forEach(function (b) {
      var on = b.dataset.palette === step1Choice.palette;
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    var pn1 = $('#paletteName1');
    if (pn1) pn1.textContent = pal(step1Choice.palette).name;
    $$('#moodPick .mood-btn').forEach(function (b) {
      var on = b.dataset.mood === step1Choice.mood;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }

  function syncEditorFromConfig() {
    var c = state.config;
    if (!c) return;
    $('#fName').value = c.name;
    $('#fTag').value = c.tagline;
    $('#fContact').value = c.contact;
    $('#fAddress').value = c.address;
    $('#fCta').value = c.cta;
    $$('#paletteEdit .swatch').forEach(function (b) { b.setAttribute('aria-checked', b.dataset.palette === c.palette ? 'true' : 'false'); });
    var pn2 = $('#paletteName2');
    if (pn2) pn2.textContent = pal(c.palette).name;
    $$('#fontEdit .seg-btn').forEach(function (b) {
      var on = b.dataset.font === c.font;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    $$('#moodEdit .mood-btn').forEach(function (b) {
      var on = b.dataset.mood === c.mood;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    $$('.toggles input[data-sec]').forEach(function (i) { i.checked = !!c.sections[i.dataset.sec]; });
  }

  function enterStep2() {
    $('#step1').hidden = true;
    $('#step2').hidden = false;
    state.step = 2;
    syncEditorFromConfig();
    renderDrafts();
    updatePreview(true);
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function goStep1(reset) {
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    $('#step2').hidden = true;
    $('#step1').hidden = false;
    state.step = 1;
    if (reset) {
      state.config = null;
      state.draftId = null;
      var ta = $('#prompt');
      if (ta) ta.value = '';
      updateCharCount();
      $$('.ex-chip').forEach(function (b) { b.classList.remove('is-active'); });
      renderDrafts();
      syncChoiceUI();
    }
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  function generateFromPrompt() {
    var ta = $('#prompt');
    var text = (ta.value || '').trim();
    if (text.length < 4) {
      ta.classList.remove('shake');
      void ta.offsetWidth;
      ta.classList.add('shake');
      showToast('어떤 곳인지 한 문장만 적어 주세요.');
      ta.focus();
      return;
    }
    var industry = detectIndustry(text);
    var t = IND[industry];
    var cfg = normalizeConfig({
      prompt: text,
      industry: industry,
      name: extractName(text, industry) || t.defaultName,
      tagline: extractTagline(text) || t.tagline,
      contact: extractContact(text) || DEFAULT_CONTACT,
      address: extractAddress(text) || DEFAULT_ADDRESS,
      cta: t.cta,
      palette: step1Choice.palette,
      mood: step1Choice.mood,
      font: 'gothic',
      sections: { services: true, menu: true, faq: true, contact: true, badge: true }
    });
    state.config = cfg;
    state.draftId = null;
    state.view = 'desktop';
    var pv = $('#pvFrame');
    if (pv) pv.dataset.view = 'desktop';
    $$('#viewToggle .seg-btn').forEach(function (b) {
      var on = b.dataset.view === 'desktop';
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    enterStep2();
    saveDraftNow(cfg);
    showToast('홈페이지를 만들었어요. 아래에서 다듬고 내려받으세요.');
  }

  /* ─────────────────────────── 미리보기·내보내기 ─────────────────────────── */
  function onConfigChange() {
    if (!state.config) return;
    clearTimeout(previewTimer);
    previewTimer = setTimeout(updatePreviewNow, 120);
    scheduleSave();
  }

  function updatePreview(immediate) {
    if (!state.config) return;
    clearTimeout(previewTimer);
    if (immediate) updatePreviewNow();
    else previewTimer = setTimeout(updatePreviewNow, 140);
  }

  function updatePreviewNow() {
    if (!state.config) return;
    var html = buildPageHtml(state.config);
    state.html = html;
    var frame = $('#preview');
    if (frame) frame.srcdoc = html;
    var kb = (new Blob([html]).size / 1024).toFixed(1);
    var meta = $('#pvMeta');
    if (meta) meta.textContent = '생성 완료 · HTML ' + kb + 'KB · 미리보기는 실제로 내려받는 HTML과 동일합니다.';
  }

  function safeFileName() {
    var base = ((state.config && state.config.name) || 'oneline-web').trim().replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
    return (base || 'oneline-web') + '.html';
  }

  function downloadHtml() {
    if (!state.config) return;
    var html = buildPageHtml(state.config);
    var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = safeFileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    showToast('HTML 파일을 내려받았어요. 이 파일 하나로 바로 배포할 수 있어요.');
  }

  function getShareUrl() {
    var cfg = state.config || normalizeConfig({});
    var base = location.href.split('#')[0];
    return base + '#d=' + b64urlEncode(JSON.stringify(cfg));
  }

  function copyHtml() {
    if (!state.config) return;
    var html = buildPageHtml(state.config);
    copyText(html).then(function (ok) {
      showToast(ok ? '전체 HTML 코드를 복사했어요.' : '복사가 막혔어요. HTML 다운로드를 이용해 주세요.');
    });
  }

  function copyShareLink() {
    if (!state.config) return;
    var url = getShareUrl();
    try { history.replaceState(null, '', url); } catch (e) {}
    copyText(url).then(function (ok) {
      showToast(ok ? '공유 링크를 복사했어요. 링크를 열면 이 초안이 그대로 복원됩니다.' : '공유 링크를 만들었어요. 주소창의 주소를 복사해 주세요.');
    });
  }

  function sharePage() {
    if (!state.config) return;
    var url = getShareUrl();
    try { history.replaceState(null, '', url); } catch (e) {}
    if (navigator.share) {
      navigator.share({
        title: ((state.config && state.config.name) || '내 홈페이지') + ' — 한줄웹',
        text: '한줄웹으로 만든 홈페이지를 확인해 보세요.',
        url: url
      }).then(function () { showToast('공유 창을 열었어요.'); }).catch(function () { /* 사용자가 취소 */ });
      return;
    }
    copyText(url).then(function (ok) {
      showToast(ok ? '공유 링크를 복사했어요. 카톡·문자로 붙여 보내 보세요.' : '공유 링크를 만들었어요. 주소창의 주소를 복사해 주세요.');
    });
  }

  /* ─────────────────────────── 해시 URL 복원 ─────────────────────────── */
  function restoreFromHash() {
    var m = String(location.hash || '').match(/[#&]d=([A-Za-z0-9_-]+)/);
    if (!m) return false;
    try {
      var raw = JSON.parse(b64urlDecode(m[1]));
      if (!raw || typeof raw !== 'object') return false;
      state.config = normalizeConfig(raw);
      state.draftId = null;
      enterStep2();
      return true;
    } catch (e) { return false; }
  }

  /* ─────────────────────────── 성장 체크리스트 ─────────────────────────── */
  function applyGrowth() {
    $$('#growthList input[data-grow]').forEach(function (i) {
      i.checked = !!store.growth[i.dataset.grow];
    });
  }

  /* ─────────────────────────── 이벤트 연결 ─────────────────────────── */
  function buildSwatches(container, onPick) {
    if (!container) return;
    container.innerHTML = PALETTES.map(function (p) {
      return '<button type="button" class="swatch" role="radio" aria-checked="false" data-palette="' + p.id + '" title="' + esc(p.name) + '" aria-label="' + esc(p.name) + ' 색상 테마" style="background:linear-gradient(135deg,' + p.swatch[0] + ',' + p.swatch[1] + ')"><span class="tick" aria-hidden="true">✓</span></button>';
    }).join('');
    container.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.swatch') : null;
      if (!b) return;
      onPick(b.dataset.palette);
    });
  }

  function bindEvents() {
    // STEP 1: 프롬프트
    var ta = $('#prompt');
    ta.addEventListener('input', updateCharCount);
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); generateFromPrompt(); }
    });
    $('#clearPrompt').addEventListener('click', function () {
      ta.value = '';
      updateCharCount();
      $$('.ex-chip').forEach(function (b) { b.classList.remove('is-active'); });
      ta.focus();
    });

    // STEP 1: 예시 칩
    $$('.ex-chip').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var ex = EXAMPLES[btn.dataset.example];
        if (!ex) return;
        $$('.ex-chip').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        ta.value = ex.prompt;
        updateCharCount();
        step1Choice.palette = ex.palette;
        step1Choice.mood = ex.mood;
        syncChoiceUI();
        ta.focus();
      });
    });

    // STEP 1: 테마·분위기
    buildSwatches($('#palettePick'), function (id) {
      step1Choice.palette = id;
      syncChoiceUI();
    });
    $$('#moodPick .mood-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        step1Choice.mood = b.dataset.mood;
        syncChoiceUI();
      });
    });

    // 생성
    $('#genBtn').addEventListener('click', generateFromPrompt);

    // STEP 2: 헤더 버튼
    $('#backBtn').addEventListener('click', function () { goStep1(false); });
    $('#newBtn').addEventListener('click', function () { goStep1(true); });
    $('#saveDraftBtn').addEventListener('click', function () {
      if (state.config) { saveDraftNow(state.config); showToast('초안을 저장했어요.'); }
    });

    // STEP 2: 편집 필드
    function bindField(id, key, max) {
      var el = $(id);
      if (!el) return;
      el.addEventListener('input', function () {
        if (!state.config) return;
        state.config[key] = el.value.slice(0, max);
        onConfigChange();
      });
    }
    bindField('#fName', 'name', 30);
    bindField('#fTag', 'tagline', 120);
    bindField('#fContact', 'contact', 120);
    bindField('#fAddress', 'address', 80);
    bindField('#fCta', 'cta', 24);

    // STEP 2: 테마·폰트·분위기
    buildSwatches($('#paletteEdit'), function (id) {
      if (!state.config) return;
      state.config.palette = id;
      $$('#paletteEdit .swatch').forEach(function (b) { b.setAttribute('aria-checked', b.dataset.palette === id ? 'true' : 'false'); });
      var pn2 = $('#paletteName2');
      if (pn2) pn2.textContent = pal(id).name;
      onConfigChange();
    });
    $$('#fontEdit .seg-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!state.config) return;
        state.config.font = b.dataset.font;
        $$('#fontEdit .seg-btn').forEach(function (x) {
          var on = x === b;
          x.classList.toggle('is-active', on);
          x.setAttribute('aria-checked', on ? 'true' : 'false');
        });
        onConfigChange();
      });
    });
    $$('#moodEdit .mood-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!state.config) return;
        state.config.mood = b.dataset.mood;
        $$('#moodEdit .mood-btn').forEach(function (x) {
          var on = x === b;
          x.classList.toggle('is-active', on);
          x.setAttribute('aria-checked', on ? 'true' : 'false');
        });
        onConfigChange();
      });
    });

    // STEP 2: 섹션 토글
    $$('.toggles input[data-sec]').forEach(function (i) {
      i.addEventListener('change', function () {
        if (!state.config) return;
        state.config.sections[i.dataset.sec] = i.checked;
        onConfigChange();
      });
    });

    // STEP 2: 미리보기 화면 전환
    $$('#viewToggle .seg-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        state.view = b.dataset.view;
        var pv = $('#pvFrame');
        if (pv) pv.dataset.view = state.view;
        $$('#viewToggle .seg-btn').forEach(function (x) {
          var on = x === b;
          x.classList.toggle('is-active', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      });
    });

    // STEP 2: 내려받기·복사·공유
    $('#dlBtn').addEventListener('click', downloadHtml);
    $('#copyHtmlBtn').addEventListener('click', copyHtml);
    $('#copyLinkBtn').addEventListener('click', copyShareLink);
    $('#shareBtn').addEventListener('click', sharePage);
    $('#guideBtn').addEventListener('click', function () { openModal('deployModal'); });

    // 초안 목록 (이벤트 위임)
    document.addEventListener('click', function (e) {
      var loadBtn = e.target.closest ? e.target.closest('[data-load]') : null;
      if (loadBtn) { loadDraft(loadBtn.dataset.load); return; }
      var delBtn = e.target.closest ? e.target.closest('[data-del]') : null;
      if (delBtn) { deleteDraft(delBtn.dataset.del); return; }
    });

    // 성장 체크리스트
    $$('#growthList input[data-grow]').forEach(function (i) {
      i.addEventListener('change', function () {
        store.growth[i.dataset.grow] = i.checked;
        persistStore();
      });
    });

    // 모달
    document.addEventListener('click', function (e) {
      var opener = e.target.closest ? e.target.closest('[data-open]') : null;
      if (opener) { openModal(opener.dataset.open); return; }
      var closer = e.target.closest ? e.target.closest('[data-close]') : null;
      if (closer) {
        var dlg = closer.closest('dialog');
        if (dlg) dlg.close();
      }
    });
    $$('dialog.modal').forEach(function (dlg) {
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    });
  }

  function openModal(id) {
    var d = document.getElementById(id);
    if (!d) return;
    if (typeof d.showModal === 'function') {
      if (!d.open) d.showModal();
    } else {
      d.setAttribute('open', '');
    }
  }

  /* ─────────────────────────── 미니 카드 자동 순환 ─────────────────────────── */
  function initMiniStage() {
    var minis = $$('.mini');
    if (!minis.length) return;
    var idx = 0, timer = null, paused = false;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function setMini(i) {
      idx = i;
      minis.forEach(function (m, k) { m.classList.toggle('is-active', k === i); });
    }
    function start() {
      if (reduce) return;
      stop();
      timer = setInterval(function () { if (!paused) setMini((idx + 1) % minis.length); }, 3600);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    minis.forEach(function (m, k) {
      var act = function () { paused = true; setMini(k); };
      m.addEventListener('mouseenter', act);
      m.addEventListener('click', act);
      m.addEventListener('touchstart', act, { passive: true });
    });
    var stage = $('.mini-stage');
    if (stage) {
      stage.addEventListener('mouseenter', function () { paused = true; });
      stage.addEventListener('mouseleave', function () { paused = false; });
    }
    start();
  }

  /* ─────────────────────────── 시작 ─────────────────────────── */
  function init() {
    store = loadStore();
    bindEvents();
    syncChoiceUI();
    updateCharCount();
    renderDrafts();
    applyGrowth();
    initMiniStage();
    restoreFromHash();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
