/*!
 * dsp.js — 말소리 클리너 · 100% 로컬 녹음 잡음 제거 엔진
 *
 * 외부 서버·유료 API 없이 브라우저 안에서만 동작합니다.
 *  ① 하이패스(80~140Hz, 4차) — 에어컨·선풍기·바람·책상 진동 험 제거
 *  ② 디히스 로우패스 + 고역 셸프 — 고주파 쉬익(히스) 정리
 *  ③ 프레즌스 피킹(2.5~3.5kHz) — 말소리 선명도 부스트
 *  ④ 다이나믹 컴프레서 + 적응형 노이즈 게이트 — 말 사이 배경 소음 감쇠
 *  ⑤ 피크 노멀라이즈 — 목표 피크 0.92(-0.7dBFS)로 정리
 *
 * UMD 형태: 브라우저에서는 window.NoiseDSP, Node에서는 module.exports.
 */
(function (root) {
  'use strict';

  var PRESETS = {
    meeting: {
      id: 'meeting',
      name: '회의·강의',
      desc: '회의실·강의실 · 에어컨 험과 공조 소리',
      highpassHz: 98,
      lowpassHz: 11000,
      shelfHz: 5500,
      shelfDb: -3.0,
      presenceHz: 3000,
      presenceDb: 3.0,
      compRatio: 2.8,
      compThresholdBoostDb: 2.0,
      gateFloor: 0.16,
      gateOpenFactor: 2.6,
      gateReleaseMs: 180,
      gateAttackMs: 18
    },
    cafe: {
      id: 'cafe',
      name: '카페·야외',
      desc: '카페·야외 · 웅성거림과 바람, 주변 소음',
      highpassHz: 118,
      lowpassHz: 9000,
      shelfHz: 4600,
      shelfDb: -4.5,
      presenceHz: 3200,
      presenceDb: 4.0,
      compRatio: 3.2,
      compThresholdBoostDb: 2.0,
      gateFloor: 0.11,
      gateOpenFactor: 3.1,
      gateReleaseMs: 220,
      gateAttackMs: 16
    },
    podcast: {
      id: 'podcast',
      name: '유튜브·팟캐스트',
      desc: '유튜브·팟캐스트 · 말소리를 또렷하게, 히스 정리',
      highpassHz: 92,
      lowpassHz: 13000,
      shelfHz: 6000,
      shelfDb: -2.5,
      presenceHz: 2800,
      presenceDb: 2.5,
      compRatio: 2.5,
      compThresholdBoostDb: 1.5,
      gateFloor: 0.21,
      gateOpenFactor: 2.2,
      gateReleaseMs: 160,
      gateAttackMs: 20
    }
  };

  var STRENGTHS = {
    1: { value: 1, label: '약', hp: 0.84, lp: 1.16, shelf: 0.65, presence: 0.7, ratio: 0.82, floor: 1.85, open: 0.82 },
    2: { value: 2, label: '중', hp: 1.0, lp: 1.0, shelf: 1.0, presence: 1.0, ratio: 1.0, floor: 1.0, open: 1.0 },
    3: { value: 3, label: '강', hp: 1.2, lp: 0.8, shelf: 1.4, presence: 1.35, ratio: 1.25, floor: 0.52, open: 1.22 }
  };

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function dbToLin(db) {
    return Math.pow(10, db / 20);
  }

  function linToDb(v) {
    return 20 * Math.log10(Math.max(v, 1e-12));
  }

  /* ------------------------------------------------------------------ *
   *  필터 (RBJ Audio EQ Cookbook biquad)
   * ------------------------------------------------------------------ */

  function biquadCoeffs(type, sampleRate, freq, q, gainDb) {
    var w0 = 2 * Math.PI * clamp(freq, 10, sampleRate * 0.48) / sampleRate;
    var cosW = Math.cos(w0);
    var sinW = Math.sin(w0);
    var alpha = sinW / (2 * q);
    var A = Math.pow(10, (gainDb || 0) / 40);
    var b0, b1, b2, a0, a1, a2;

    if (type === 'highpass') {
      b0 = (1 + cosW) / 2; b1 = -(1 + cosW); b2 = (1 + cosW) / 2;
      a0 = 1 + alpha; a1 = -2 * cosW; a2 = 1 - alpha;
    } else if (type === 'lowpass') {
      b0 = (1 - cosW) / 2; b1 = 1 - cosW; b2 = (1 - cosW) / 2;
      a0 = 1 + alpha; a1 = -2 * cosW; a2 = 1 - alpha;
    } else if (type === 'peaking') {
      b0 = 1 + alpha * A; b1 = -2 * cosW; b2 = 1 - alpha * A;
      a0 = 1 + alpha / A; a1 = -2 * cosW; a2 = 1 - alpha / A;
    } else if (type === 'highshelf') {
      var sqrtA = Math.sqrt(A);
      var twoSqrtAAlpha = 2 * sqrtA * alpha;
      b0 = A * ((A + 1) + (A - 1) * cosW + twoSqrtAAlpha);
      b1 = -2 * A * ((A - 1) + (A + 1) * cosW);
      b2 = A * ((A + 1) + (A - 1) * cosW - twoSqrtAAlpha);
      a0 = (A + 1) - (A - 1) * cosW + twoSqrtAAlpha;
      a1 = 2 * ((A - 1) - (A + 1) * cosW);
      a2 = (A + 1) - (A - 1) * cosW - twoSqrtAAlpha;
    } else {
      throw new Error('unknown filter type: ' + type);
    }
    return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
  }

  /* 2차 biquad — 전치형(Direct Form II Transposed) */
  function applyBiquad(data, c) {
    var s1 = 0, s2 = 0;
    var b0 = c.b0, b1 = c.b1, b2 = c.b2, a1 = c.a1, a2 = c.a2;
    for (var i = 0, n = data.length; i < n; i++) {
      var x = data[i];
      var y = b0 * x + s1;
      s1 = b1 * x - a1 * y + s2;
      s2 = b2 * x - a2 * y;
      data[i] = y;
    }
  }

  /* ------------------------------------------------------------------ *
   *  레벨 분석 · 컴프레서 · 게이트 · 노멀라이즈
   * ------------------------------------------------------------------ */

  /* 20ms 프레임 RMS 목록 (정렬 전) */
  function frameRms(data, sampleRate, winMs, hopMs) {
    var win = Math.max(1, Math.round(sampleRate * (winMs || 20) / 1000));
    var hop = Math.max(1, Math.round(sampleRate * (hopMs || 20) / 1000));
    var out = [];
    for (var start = 0; start + win <= data.length; start += hop) {
      var sum = 0;
      for (var i = start; i < start + win; i++) sum += data[i] * data[i];
      out.push(Math.sqrt(sum / win));
    }
    if (!out.length) {
      var total = 0;
      for (var j = 0; j < data.length; j++) total += data[j] * data[j];
      out.push(Math.sqrt(total / Math.max(1, data.length)));
    }
    return out;
  }

  function percentileSorted(sorted, p) {
    if (!sorted.length) return 0;
    var idx = clamp((sorted.length - 1) * p, 0, sorted.length - 1);
    var lo = Math.floor(idx), hi = Math.ceil(idx);
    if (lo === hi) return sorted[lo];
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
  }

  function levelsOf(data, sampleRate) {
    var rms = frameRms(data, sampleRate, 20, 20).sort(function (a, b) { return a - b; });
    return {
      p10: percentileSorted(rms, 0.10),
      p15: percentileSorted(rms, 0.15),
      p50: percentileSorted(rms, 0.50),
      p85: percentileSorted(rms, 0.85),
      p95: percentileSorted(rms, 0.95),
      frames: rms
    };
  }

  /* 다이나믹 컴프레서 — 피크 엔벨로프 + 소프트 니(6dB) */
  function compressChannel(data, sampleRate, opts) {
    var attack = Math.exp(-1 / (sampleRate * 0.006));   // 6ms
    var release = Math.exp(-1 / (sampleRate * 0.120));  // 120ms
    var thresholdDb = opts.thresholdDb;
    var ratio = opts.ratio;
    var kneeDb = 6;
    var slope = 1 - 1 / ratio;
    var env = 0;
    for (var i = 0, n = data.length; i < n; i++) {
      var x = data[i];
      var ax = x < 0 ? -x : x;
      env = (ax > env ? attack * env + (1 - attack) * ax : release * env + (1 - release) * ax);
      var envDb = linToDb(env);
      var over = envDb - thresholdDb;
      var gr = 0;
      if (over > kneeDb / 2) {
        gr = over * slope;
      } else if (over > -kneeDb / 2) {
        var t = over + kneeDb / 2;
        gr = slope * t * t / (2 * kneeDb);
      }
      if (gr > 0) data[i] = x * dbToLin(-gr);
    }
  }

  /* 적응형 노이즈 게이트 — 조용한 구간의 실측 노이즈 플로어 기준(히스테리시스 상태형)
   *  · env > openTh → 열림, env < closeTh → 닫힘. 그 사이에서는 이전 상태 유지.
   *  · 닫힐 때는 release(150~220ms)로 부드럽게, 열릴 때는 attack(16~20ms)로 빠르게. */
  function gateChannel(data, sampleRate, opts) {
    var noiseFloor = opts.noiseFloor;
    var loudRms = opts.loudRms;
    var openTh = Math.min(noiseFloor * opts.openFactor, loudRms * 0.78);
    var closeTh = Math.min(noiseFloor * 1.35, openTh * 0.78);
    if (!(openTh > 1e-7)) return;
    if (opts.report) { opts.report.gateNoiseFloor = noiseFloor; opts.report.gateLoudRms = loudRms; opts.report.gateOpenTh = openTh; opts.report.gateLo = closeTh; }

    var envCoef = Math.exp(-1 / (sampleRate * 0.012));   // 12ms 평균 제곱 엔벨로프
    var attCoef = Math.exp(-1 / (sampleRate * opts.attackMs / 1000));
    var relCoef = Math.exp(-1 / (sampleRate * opts.releaseMs / 1000));
    var floorGain = opts.floorGain;
    var ms = 0, gain = floorGain, isOpen = false, openCount = 0;
    for (var i = 0, n = data.length; i < n; i++) {
      var x = data[i];
      ms = envCoef * ms + (1 - envCoef) * x * x;
      var env = Math.sqrt(ms + 1e-18);
      if (!isOpen) {
        if (env > openTh) isOpen = true;
      } else if (env < closeTh) {
        isOpen = false;
      }
      if (isOpen) openCount++;
      var target = isOpen ? 1 : floorGain;
      gain = (target > gain ? attCoef * gain + (1 - attCoef) * target : relCoef * gain + (1 - relCoef) * target);
      data[i] = x * gain;
    }
    if (opts.report && !opts.report.gateOpenRatio) opts.report.gateOpenRatio = openCount / data.length;
  }

  function normalizeChannels(channels, sampleRate, targetPeak) {
    var peak = 0;
    for (var c = 0; c < channels.length; c++) {
      var d = channels[c];
      for (var i = 0; i < d.length; i++) {
        var a = d[i] < 0 ? -d[i] : d[i];
        if (a > peak) peak = a;
      }
    }
    if (peak < 1e-6) return 1;
    var gain = (targetPeak || 0.92) / peak;
    var fade = Math.min(Math.floor(sampleRate * 0.005), Math.floor(channels[0].length / 4));
    for (var ch = 0; ch < channels.length; ch++) {
      var arr = channels[ch];
      for (var j = 0; j < arr.length; j++) arr[j] *= gain;
      for (var f = 0; f < fade; f++) {
        var w = f / fade;
        arr[f] *= w;
        arr[arr.length - 1 - f] *= w;
      }
    }
    return gain;
  }

  /* 원본·결과 비교 통계 — 배경 소음 플로어(프레임 RMS 15백분위)와 말소리 레벨(85백분위) 비교 */
  function channelFrameLevels(channels, sampleRate) {
    var n = channels[0].length;
    var win = Math.max(1, Math.round(sampleRate * 0.02));
    var hop = win;
    var frames = [];
    for (var start = 0; start + win <= n; start += hop) {
      var sum = 0;
      for (var c = 0; c < channels.length; c++) {
        var d = channels[c];
        for (var i = start; i < start + win; i++) sum += d[i] * d[i];
      }
      frames.push(Math.sqrt(sum / (win * channels.length)));
    }
    if (!frames.length) {
      var total = 0;
      for (var cc = 0; cc < channels.length; cc++) {
        var dd = channels[cc];
        for (var j = 0; j < dd.length; j++) total += dd[j] * dd[j];
      }
      frames.push(Math.sqrt(total / Math.max(1, n * channels.length)));
    }
    return frames;
  }

  function computeStats(origChannels, procChannels, sampleRate) {
    var origFrames = channelFrameLevels(origChannels, sampleRate);
    var procFrames = channelFrameLevels(procChannels, sampleRate);
    var origSorted = origFrames.slice().sort(function (a, b) { return a - b; });
    var procSorted = procFrames.slice().sort(function (a, b) { return a - b; });
    var o15 = percentileSorted(origSorted, 0.15);
    var o85 = percentileSorted(origSorted, 0.85);
    var p15 = percentileSorted(procSorted, 0.15);
    var p85 = percentileSorted(procSorted, 0.85);

    var noiseBeforeDb = linToDb(o15);
    var noiseAfterDb = linToDb(p15);
    var speechBeforeDb = linToDb(o85);
    var speechAfterDb = linToDb(p85);
    var reductionDb = clamp(noiseBeforeDb - noiseAfterDb, -60, 60);
    var speechDeltaDb = speechAfterDb - speechBeforeDb;
    var snrBeforeDb = speechBeforeDb - noiseBeforeDb;
    var snrAfterDb = speechAfterDb - noiseAfterDb;
    var snrGainDb = snrAfterDb - snrBeforeDb;
    var quietFrames = 0, loudFrames = 0;
    for (var i = 0; i < origFrames.length; i++) {
      if (origFrames[i] <= o15) quietFrames++;
      if (origFrames[i] >= o85) loudFrames++;
    }
    return {
      noiseBeforeDb: Math.round(noiseBeforeDb * 10) / 10,
      noiseAfterDb: Math.round(noiseAfterDb * 10) / 10,
      reductionDb: Math.round(reductionDb * 10) / 10,
      speechDeltaDb: Math.round(speechDeltaDb * 10) / 10,
      snrBeforeDb: Math.round(snrBeforeDb * 10) / 10,
      snrAfterDb: Math.round(snrAfterDb * 10) / 10,
      snrGainDb: Math.round(snrGainDb * 10) / 10,
      quietFrames: quietFrames,
      loudFrames: loudFrames,
      hasSpeechDynamics: (linToDb(o85) - linToDb(o15)) >= 4.5
    };
  }

  /* ------------------------------------------------------------------ *
   *  파라미터 계산 · 메인 처리
   * ------------------------------------------------------------------ */

  function resolveParams(presetId, strengthLevel) {
    var preset = PRESETS[presetId] || PRESETS.meeting;
    var strength = STRENGTHS[strengthLevel] || STRENGTHS[2];
    return {
      preset: preset.id,
      presetName: preset.name,
      strength: strength.value,
      strengthLabel: strength.label,
      highpassHz: clamp(preset.highpassHz * strength.hp, 80, 140),
      lowpassHz: preset.lowpassHz * strength.lp,
      shelfHz: preset.shelfHz,
      shelfDb: preset.shelfDb * strength.shelf,
      presenceHz: preset.presenceHz,
      presenceDb: preset.presenceDb * strength.presence,
      compRatio: Math.max(1.2, preset.compRatio * strength.ratio),
      compThresholdBoostDb: preset.compThresholdBoostDb,
      gateFloor: Math.min(0.85, Math.max(0.03, preset.gateFloor * strength.floor)),
      gateOpenFactor: preset.gateOpenFactor * strength.open,
      gateReleaseMs: preset.gateReleaseMs,
      gateAttackMs: preset.gateAttackMs
    };
  }

  function processChannel(src, sampleRate, params, report) {
    var data = new Float32Array(src); // 복사본에서 작업
    var nyq = sampleRate * 0.5;

    // ① 하이패스 4차 (2차 biquad 2개 직렬) — 험·진동·바람 제거
    var hp = biquadCoeffs('highpass', sampleRate, params.highpassHz, 0.7071);
    applyBiquad(data, hp);
    applyBiquad(data, hp);

    // ② 디히스 — 고역 셸프 감쇠 + 로우패스
    var shelf = biquadCoeffs('highshelf', sampleRate, params.shelfHz, 0.7071, params.shelfDb);
    applyBiquad(data, shelf);
    var lp = biquadCoeffs('lowpass', sampleRate, Math.min(params.lowpassHz, nyq * 0.92), 0.7071);
    applyBiquad(data, lp);

    // ③ 프레즌스 피킹 — 말소리 선명도
    var peak = biquadCoeffs('peaking', sampleRate, params.presenceHz, 1.0, params.presenceDb);
    applyBiquad(data, peak);

    // ④-a 다이나믹 컴프레서 — 큰 소리를 부드럽게 눌러 말소리 편차를 줄임
    var lv = levelsOf(data, sampleRate);
    var loudDb = linToDb(lv.p85);
    var thresholdDb = loudDb + params.compThresholdBoostDb;
    compressChannel(data, sampleRate, { thresholdDb: thresholdDb, ratio: params.compRatio });

    // ④-b 적응형 노이즈 게이트 — 조용한 구간의 실측 노이즈 플로어 기준
    var lv2 = levelsOf(data, sampleRate);
    var dynamicRangeDb = linToDb(lv2.p85) - linToDb(lv2.p15);
    if (dynamicRangeDb >= 4.5 && lv2.p85 > 1e-4) {
      gateChannel(data, sampleRate, {
        noiseFloor: lv2.p15,
        loudRms: lv2.p85,
        openFactor: params.gateOpenFactor,
        floorGain: params.gateFloor,
        attackMs: params.gateAttackMs,
        releaseMs: params.gateReleaseMs,
        report: report
      });
      report.gateApplied = true;
    } else {
      report.gateApplied = false;
    }
    return data;
  }

  /**
   * @param {{channels: Float32Array[]|Float32Array, sampleRate: number}} audio
   * @param {string} presetId meeting | cafe | podcast
   * @param {number} strengthLevel 1 | 2 | 3
   */
  function process(audio, presetId, strengthLevel) {
    var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var channels = Array.isArray(audio.channels) ? audio.channels : [audio.channels];
    var sampleRate = audio.sampleRate;
    var params = resolveParams(presetId, strengthLevel);
    var report = { gateApplied: false };
    var out = [];
    for (var c = 0; c < channels.length; c++) {
      out.push(processChannel(channels[c], sampleRate, params, report));
    }
    normalizeChannels(out, sampleRate, 0.92);
    var stats = computeStats(channels, out, sampleRate);
    var t1 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    return {
      channels: out,
      sampleRate: sampleRate,
      duration: out[0].length / sampleRate,
      params: params,
      gateApplied: report.gateApplied,
      gateInfo: { noiseFloor: report.gateNoiseFloor || 0, loudRms: report.gateLoudRms || 0, openTh: report.gateOpenTh || 0, lo: report.gateLo || 0, openRatio: report.gateOpenRatio || 0 },
      stats: stats,
      processingMs: Math.round((t1 - t0) * 10) / 10
    };
  }

  /* ------------------------------------------------------------------ *
   *  WAV 인코더 (16-bit PCM)
   * ------------------------------------------------------------------ */

  function encodeWav(channels, sampleRate) {
    var numCh = channels.length;
    var len = channels[0].length;
    var dataSize = len * numCh * 2;
    var buffer = new ArrayBuffer(44 + dataSize);
    var view = new DataView(buffer);
    function str(off, s) { for (var i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); }
    str(0, 'RIFF'); view.setUint32(4, 36 + dataSize, true); str(8, 'WAVE');
    str(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, numCh, true);
    view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * numCh * 2, true);
    view.setUint16(32, numCh * 2, true); view.setUint16(34, 16, true);
    str(36, 'data'); view.setUint32(40, dataSize, true);
    var off = 44;
    for (var i = 0; i < len; i++) {
      for (var c = 0; c < numCh; c++) {
        var s = channels[c][i];
        if (s > 1) s = 1; else if (s < -1) s = -1;
        view.setInt16(off, s < 0 ? Math.round(s * 32768) : Math.round(s * 32767), true);
        off += 2;
      }
    }
    return new Uint8Array(buffer);
  }

  /* ------------------------------------------------------------------ *
   *  샘플 잡음 녹음 합성 — 파일이 없어도 전/후 차이를 들어 볼 수 있는 데모
   * ------------------------------------------------------------------ */

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function gauss(rng) {
    var u = Math.max(rng(), 1e-9), v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  var VOWELS = {
    a: [730, 1090, 2440], e: [530, 1840, 2480], i: [290, 2250, 3000],
    o: [570, 840, 2410], u: [320, 870, 2240], eu: [390, 980, 2650]
  };

  /* 말소리: 성대 배음 + 3개 포먼트 가중 + 음절 엔벨로프 + 자음 마찰음 */
  function synthVoice(sr, dur, rng) {
    var n = Math.round(sr * dur);
    var voice = new Float32Array(n);

    // 문장 3개 · 음절 일정 (시작 s, 길이 d, 모음 v, 기본 주파수 f, 자음 c)
    var seq = [
      // 문장 1
      { t: 0.42, d: 0.17, v: 'a', f: 138, c: 0 }, { t: 0.63, d: 0.14, v: 'n', f: 132, c: 1 },
      { t: 0.81, d: 0.20, v: 'o', f: 140, c: 0 }, { t: 1.14, d: 0.16, v: 'e', f: 134, c: 1 },
      { t: 1.34, d: 0.22, v: 'i', f: 126, c: 0 }, { t: 1.62, d: 0.18, v: 'a', f: 120, c: 1 },
      { t: 1.95, d: 0.26, v: 'u', f: 112, c: 0 },
      // 문장 2
      { t: 3.02, d: 0.19, v: 'eu', f: 136, c: 1 }, { t: 3.26, d: 0.15, v: 'a', f: 142, c: 0 },
      { t: 3.45, d: 0.20, v: 'o', f: 136, c: 1 }, { t: 3.71, d: 0.16, v: 'i', f: 130, c: 0 },
      { t: 3.94, d: 0.24, v: 'e', f: 124, c: 1 }, { t: 4.28, d: 0.16, v: 'a', f: 120, c: 0 },
      { t: 4.50, d: 0.22, v: 'o', f: 116, c: 0 }, { t: 4.80, d: 0.24, v: 'u', f: 110, c: 0 },
      // 문장 3
      { t: 5.86, d: 0.18, v: 'i', f: 140, c: 1 }, { t: 6.08, d: 0.17, v: 'a', f: 134, c: 0 },
      { t: 6.30, d: 0.21, v: 'e', f: 128, c: 1 }, { t: 6.58, d: 0.16, v: 'o', f: 122, c: 0 },
      { t: 6.80, d: 0.20, v: 'u', f: 116, c: 1 }, { t: 7.08, d: 0.28, v: 'a', f: 108, c: 0 }
    ];
    // 'n'은 비음 — 모음 'eu'로 대체
    for (var s = 0; s < seq.length; s++) if (seq[s].v === 'n') seq[s].v = 'eu';

    for (var k = 0; k < seq.length; k++) {
      var ev = seq[k];
      var f1 = VOWELS[ev.v][0], f2 = VOWELS[ev.v][1], f3 = VOWELS[ev.v][2];
      var i0 = Math.floor(ev.t * sr);
      var len = Math.floor(ev.d * sr);
      var attack = Math.floor(0.014 * sr), release = Math.floor(0.03 * sr);
      var phase = rng() * 6.28;
      var f0 = ev.f;
      for (var i = 0; i < len && i0 + i < n; i++) {
        var tt = i / sr;
        // 음절 엔벨로프 (부드러운 공격·여림)
        var env = 1;
        if (i < attack) env = i / attack;
        else if (i > len - release) env = Math.max(0, (len - i) / release);
        env = env * env * (3 - 2 * env);
        // 억양: 음절 안에서 살짝 올랐다 내려오고, 전체적으로 완만히 하강
        var glide = 1 + 0.05 * Math.sin(Math.PI * (i / len)) - 0.0009 * ev.t + 0.012 * Math.sin(2 * Math.PI * 5.2 * tt);
        var curF0 = f0 * glide;
        phase += 2 * Math.PI * curF0 / sr;
        var sample = 0;
        var maxH = Math.min(28, Math.floor(4800 / curF0));
        for (var h = 1; h <= maxH; h++) {
          var hf = curF0 * h;
          var g = 0.07
            + 2.4 * Math.exp(-Math.pow((hf - f1) / 120, 2))
            + 1.7 * Math.exp(-Math.pow((hf - f2) / 150, 2))
            + 1.0 * Math.exp(-Math.pow((hf - f3) / 190, 2));
          g *= 1 / (1 + Math.pow(hf / 3200, 2));
          sample += (Math.sin(phase * h) * g) / h;
        }
        // 살짝 숨소리(breathiness)
        sample += gauss(rng) * 0.035;
        voice[i0 + i] += sample * env;
      }
      // 자음 마찰음 (ㅅ/ㅊ 느낌의 짧은 고역 소음)
      if (ev.c) {
        var cLen = Math.floor(0.035 * sr);
        var cStart = Math.max(0, i0 - cLen + Math.floor(0.008 * sr));
        var prev = 0;
        for (var j = 0; j < cLen && cStart + j < n; j++) {
          var w = gauss(rng);
          var hp = w - prev * 0.92; prev = w;        // 1차 고역
          var cenv = Math.sin(Math.PI * (j / cLen));
          voice[cStart + j] += hp * cenv * cenv * 0.55;
        }
      }
    }

    // 음성 전체 RMS를 0.13으로 맞춤
    var sum = 0;
    for (var q = 0; q < n; q++) sum += voice[q] * voice[q];
    var rms = Math.sqrt(sum / n) || 1;
    var g2 = 0.13 / rms;
    for (var q2 = 0; q2 < n; q2++) voice[q2] *= g2;
    return voice;
  }

  /* 잡음 환경 합성: 험(60/120/180Hz) + 저역 럼블 + 고역 히스 + (카페) 웅성거림 + 클릭 */
  function synthNoise(sr, dur, profile, rng) {
    var n = Math.round(sr * dur);
    var out = new Float32Array(n);
    var cfgs = {
      meeting: { hum: [0.034, 0.024, 0.010], rumble: 0.030, hiss: 0.026, babble: 0, clicks: 2 },
      cafe: { hum: [0.012, 0.008, 0.004], rumble: 0.014, hiss: 0.026, babble: 0.055, clicks: 5 },
      podcast: { hum: [0.018, 0.012, 0.006], rumble: 0.022, hiss: 0.036, babble: 0, clicks: 0 }
    };
    var cfg = cfgs[profile] || cfgs.meeting;

    // 저역 럼블 (1차 저역 2개 직렬 ≈ -12dB/oct @ 320Hz)
    var r1 = 0, r2 = 0;
    var lpCoef = 1 - Math.exp(-2 * Math.PI * 320 / sr);
    // 고역 히스 (1차 고역 2개 직렬 @ 2.8kHz)
    var h1 = 0, h2 = 0, hpPrev1 = 0, hpPrev2 = 0;
    var hpCoef = Math.exp(-2 * Math.PI * 2800 / sr);
    // 웅성거림 (밴드패스 250~1900Hz) + 느린 변조
    var b1 = 0, bPrev = 0, b2 = 0;
    var bHp = Math.exp(-2 * Math.PI * 250 / sr);
    var bLp = 1 - Math.exp(-2 * Math.PI * 1900 / sr);
    var mod = 0.65, modTarget = 0.65, modTimer = 0;

    var ph1 = rng() * 6.28, ph2 = rng() * 6.28, ph3 = rng() * 6.28;
    var w60 = 2 * Math.PI * 60 / sr, w120 = 2 * Math.PI * 120 / sr, w180 = 2 * Math.PI * 180 / sr;

    for (var i = 0; i < n; i++) {
      var t = i / sr;
      // 험: 60Hz + 120Hz + 180Hz, 아주 느린 진폭 변화
      var humMod = 0.8 + 0.2 * Math.sin(2 * Math.PI * 0.23 * t + 1.1);
      var hum = (Math.sin(ph1 + w60 * i) * cfg.hum[0]
        + Math.sin(ph2 + w120 * i) * cfg.hum[1]
        + Math.sin(ph3 + w180 * i) * cfg.hum[2]) * humMod;

      // 럼블
      r1 += lpCoef * (gauss(rng) - r1);
      r2 += lpCoef * (r1 - r2);
      var rumble = r2 * cfg.rumble * 3.2;

      // 히스
      var wn = gauss(rng);
      h1 = hpCoef * (h1 + wn - hpPrev1); hpPrev1 = wn;
      h2 = hpCoef * (h2 + h1 - hpPrev2); hpPrev2 = h1;
      var hissMod = 0.85 + 0.15 * Math.sin(2 * Math.PI * 0.11 * t + 0.4);
      var hiss = h2 * cfg.hiss * 1.4 * hissMod;

      // 웅성거림
      var babble = 0;
      if (cfg.babble > 0) {
        modTimer += 1 / sr;
        if (modTimer > 0.12) { modTimer = 0; modTarget = 0.7 + rng() * 0.4; }
        mod += (modTarget - mod) * 0.02;
        var bn = gauss(rng);
        b1 = bHp * (b1 + bn - bPrev); bPrev = bn;
        b2 += bLp * (b1 - b2);
        babble = b2 * cfg.babble * 2.2 * mod;
      }

      out[i] = hum + rumble + hiss + babble;
    }

    // 가끔 들리는 딸깍·컵 소리
    for (var cI = 0; cI < cfg.clicks; cI++) {
      var tStart = 0.25 + rng() * (dur - 0.5);
      var start = Math.floor(tStart * sr);
      var cLen = Math.floor(0.045 * sr);
      var fC = 1800 + rng() * 2200;
      var amp = 0.07 + rng() * 0.06;
      for (var j = 0; j < cLen && start + j < n; j++) {
        var e = Math.exp(-j / (cLen * 0.18));
        out[start + j] += Math.sin(2 * Math.PI * fC * j / sr) * e * amp;
      }
    }
    return out;
  }

  var SAMPLE_NAMES = {
    meeting: '회의실 잡음 섞인 목소리',
    cafe: '카페 소음 섞인 목소리',
    podcast: '거실 히스 섞인 목소리'
  };

  /**
   * 테스트용 샘플 잡음 녹음 생성 (스테레오 8초, 44.1kHz)
   * @param {{profile?: string, seconds?: number, sampleRate?: number, seed?: number}} opts
   */
  function synthesizeSample(opts) {
    opts = opts || {};
    var profile = opts.profile && PRESETS[opts.profile] ? opts.profile : 'meeting';
    var sr = opts.sampleRate || 44100;
    var dur = opts.seconds || 8.0;
    var seed = opts.seed || 20261227;
    var voice = synthVoice(sr, dur, mulberry32(seed));
    var left = new Float32Array(voice.length);
    var right = new Float32Array(voice.length);
    var nl = synthNoise(sr, dur, profile, mulberry32(seed + 101));
    var nr = synthNoise(sr, dur, profile, mulberry32(seed + 202));
    for (var i = 0; i < voice.length; i++) {
      // 스테레오 목소리(오른쪽 0.35ms 지연)
      var d = Math.floor(sr * 0.00035);
      var vr = i >= d ? voice[i - d] : 0;
      left[i] = clamp(voice[i] + nl[i], -0.98, 0.98);
      right[i] = clamp(vr + nr[i], -0.98, 0.98);
    }
    return {
      channels: [left, right],
      sampleRate: sr,
      duration: dur,
      profile: profile,
      name: '샘플 · ' + SAMPLE_NAMES[profile]
    };
  }

  var api = {
    PRESETS: PRESETS,
    STRENGTHS: STRENGTHS,
    SAMPLE_NAMES: SAMPLE_NAMES,
    resolveParams: resolveParams,
    process: process,
    encodeWav: encodeWav,
    synthesizeSample: synthesizeSample,
    biquadCoeffs: biquadCoeffs,
    levelsOf: levelsOf,
    clamp: clamp
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NoiseDSP = api;
})(typeof window !== 'undefined' ? window : globalThis);
