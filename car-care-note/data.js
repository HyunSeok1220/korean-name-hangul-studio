/* 오너스 차계부 — 정비 항목·기록 유형·예시 데이터 (외부 요청 없음) */
(function () {
  "use strict";

  var DEFAULT_ITEMS = [
    {
      id: "engine-oil", name: "엔진오일", icon: "oil", km: 10000, months: 12,
      desc: "오일 필터는 오일과 함께 교환하는 것이 좋아요. 합성유는 1만 km, 광유는 5천 km가 기준입니다."
    },
    {
      id: "tire", name: "타이어", icon: "tire", km: 40000, months: 60,
      desc: "마모 한계는 1.6mm. 5년이 지나면 마모보다 갈라짐·경화를 먼저 확인하세요."
    },
    {
      id: "battery", name: "배터리", icon: "battery", km: null, months: 36,
      desc: "보통 3년 안팎. 겨울철 시동이 약해지거나 실내등이 어두워지면 미리 점검하세요."
    },
    {
      id: "wiper", name: "와이퍼", icon: "wiper", km: null, months: 12,
      desc: "빗자국이 남거나 '끽' 소리가 나면 즉시 교체하세요."
    },
    {
      id: "brake-pad", name: "브레이크 패드", icon: "brake", km: 40000, months: 24,
      desc: "제동할 때 끽끽 소리, 제동 거리가 길어지면 점검 시기입니다."
    },
    {
      id: "ac-filter", name: "에어컨 필터", icon: "filter", km: 10000, months: 12,
      desc: "냄새가 나거나 바람이 약해지면 미리 교체하세요. 셀프 교환이 쉬운 부품입니다."
    },
    {
      id: "coolant", name: "부동액", icon: "coolant", km: 40000, months: 24,
      desc: "냉각수 양과 누유 여부를 함께 확인하세요."
    },
    {
      id: "insurance", name: "자동차보험", icon: "shield", km: null, months: 12,
      desc: "만기 30일 전부터 갱신 견적을 비교해 보세요."
    },
    {
      id: "inspection", name: "정기검사", icon: "stamp", km: null, months: 24,
      desc: "만기일 30일 전부터 검사 예약이 가능해요. 비사업용 승용차 기준입니다."
    }
  ];

  var RECORD_TYPES = [
    { id: "fuel", label: "주유", color: "#FFB02E" },
    { id: "repair", label: "정비", color: "#8FB7E8" },
    { id: "insurance", label: "보험", color: "#C9D3E0" },
    { id: "tax", label: "세금", color: "#B9A6E8" },
    { id: "inspection", label: "검사", color: "#7FD1AE" },
    { id: "etc", label: "기타", color: "#9AA9BC" }
  ];

  /* 예시 데이터 — 2026년 12월 26일 기준으로 자연스럽게 보이는 날짜 */
  var SAMPLE = {
    car: { name: "내 차", model: "그랜저 IG 2.5", odo: 78420, annualKm: 14000 },
    items: {
      "engine-oil": { lastDate: "2026-08-14", lastKm: 71500 },
      "tire": { lastDate: "2023-05-10", lastKm: 48000 },
      "battery": { lastDate: "2024-02-20", lastKm: null },
      "wiper": { lastDate: "2026-01-10", lastKm: null },
      "brake-pad": { lastDate: "2025-06-18", lastKm: 64000 },
      "ac-filter": { lastDate: "2025-12-05", lastKm: 71000 },
      "coolant": { lastDate: "2025-03-22", lastKm: 56000 },
      "insurance": { lastDate: "2026-01-08", lastKm: null },
      "inspection": { lastDate: "2025-11-20", lastKm: null }
    },
    records: [
      { id: "s01", date: "2026-07-08", type: "fuel", amount: 64000, liters: 40.5, memo: "셀프 주유", odo: 73200 },
      { id: "s02", date: "2026-07-15", type: "repair", amount: 45000, memo: "타이어 위치 교환", odo: 73600 },
      { id: "s03", date: "2026-07-22", type: "fuel", amount: 66000, liters: 41.2, memo: "셀프 주유", odo: 74050 },
      { id: "s04", date: "2026-08-03", type: "repair", amount: 25000, memo: "브레이크 패드 점검", odo: 74500 },
      { id: "s05", date: "2026-08-12", type: "fuel", amount: 61000, liters: 38.6, memo: "", odo: 75000 },
      { id: "s06", date: "2026-08-14", type: "repair", amount: 85000, memo: "엔진오일·필터 교환", odo: 75100 },
      { id: "s07", date: "2026-08-26", type: "fuel", amount: 60000, liters: 37.9, memo: "", odo: 75600 },
      { id: "s08", date: "2026-09-09", type: "fuel", amount: 63000, liters: 39.4, memo: "", odo: 76100 },
      { id: "s09", date: "2026-09-21", type: "fuel", amount: 69000, liters: 43.0, memo: "", odo: 76650 },
      { id: "s10", date: "2026-10-05", type: "inspection", amount: 52000, memo: "정기검사", odo: 76900 },
      { id: "s11", date: "2026-10-14", type: "fuel", amount: 70000, liters: 43.5, memo: "", odo: 77300 },
      { id: "s12", date: "2026-10-21", type: "fuel", amount: 65000, liters: 40.4, memo: "", odo: 77700 },
      { id: "s13", date: "2026-11-02", type: "insurance", amount: 612000, memo: "자동차보험 갱신", odo: 77800 },
      { id: "s14", date: "2026-11-18", type: "fuel", amount: 66000, liters: 40.8, memo: "", odo: 78000 },
      { id: "s15", date: "2026-11-24", type: "fuel", amount: 64000, liters: 39.6, memo: "", odo: 78300 },
      { id: "s16", date: "2026-12-05", type: "fuel", amount: 62000, liters: 38.2, memo: "셀프 주유", odo: 78420 },
      { id: "s17", date: "2026-12-15", type: "tax", amount: 142000, memo: "자동차세 2기", odo: null },
      { id: "s18", date: "2026-12-22", type: "fuel", amount: 68000, liters: 42.1, memo: "셀프 주유", odo: 78420 }
    ]
  };

  window.CAR_DATA = {
    DEFAULT_ITEMS: DEFAULT_ITEMS,
    RECORD_TYPES: RECORD_TYPES,
    SAMPLE: SAMPLE
  };
})();
