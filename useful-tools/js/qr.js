/* 유용한 도구 허브 — 자체 구현 QR 코드(모델 2, 버전 1~10, ECC L/M) & Code 128 바코드 인코더
 * ISO/IEC 18004 / Code 128 사양을 바탕으로 100% 직접 작성. 외부 라이브러리·네트워크 없음. */
(function () {
  "use strict";

  /* ============================== QR CODE ============================== */
  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (function () {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();
  function gfMul(a, b) { return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]]; }

  // 버전 1~10용 표준 파라미터 (ISO/IEC 18004 Table 9)
  const TOTAL_CW = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
  const ECC_PER_BLOCK = {
    L: [7, 10, 15, 20, 26, 18, 20, 24, 30, 18],
    M: [10, 16, 26, 18, 24, 16, 18, 22, 22, 26],
  };
  const NUM_BLOCKS = {
    L: [1, 1, 1, 1, 1, 2, 2, 2, 2, 4],
    M: [1, 1, 1, 2, 2, 4, 4, 4, 5, 5],
  };
  const ALIGN = [
    [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
    [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
  ];
  const ECL_BITS = { L: 1, M: 0, Q: 3, H: 2 };
  const REMAINDER_BITS = [0, 7, 7, 7, 7, 7, 0, 0, 0, 0];

  function rsGenerator(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly; // 최고차항 계수 1, 길이 degree+1
  }

  function rsRemainder(data, degree) {
    const gen = rsGenerator(degree);
    const res = new Array(degree).fill(0);
    for (let k = 0; k < data.length; k++) {
      const factor = data[k] ^ res[0];
      res.shift();
      res.push(0);
      if (factor !== 0) {
        for (let j = 0; j < degree; j++) res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
    return res;
  }

  function utf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") return Array.from(new TextEncoder().encode(str));
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        const c2 = str.charCodeAt(++i);
        const cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }

  function bitAt(arr, i) { return (arr[i >>> 3] >>> (7 - (i & 7))) & 1; }

  function buildQR(text, ecl) {
    if (ecl !== "L" && ecl !== "M") ecl = "M";
    const bytes = utf8Bytes(String(text));
    let version = 0, dataCw = 0, ccBits = 8;
    for (let v = 1; v <= 10; v++) {
      const d = TOTAL_CW[v - 1] - ECC_PER_BLOCK[ecl][v - 1] * NUM_BLOCKS[ecl][v - 1];
      const cb = v < 10 ? 8 : 16;
      if (4 + cb + bytes.length * 8 <= d * 8) { version = v; dataCw = d; ccBits = cb; break; }
    }
    if (!version) {
      const max = TOTAL_CW[9] - (ECC_PER_BLOCK[ecl][9] * NUM_BLOCKS[ecl][9]);
      throw new Error("TOO_LONG:" + (max - 2) + ":" + bytes.length);
    }
    const capBits = dataCw * 8;
    const bits = [];
    function pushBits(val, n) { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    pushBits(4, 4); // 바이트 모드
    pushBits(bytes.length, ccBits);
    bytes.forEach(function (b) { pushBits(b, 8); });
    // 종료자 + 바이트 정렬 + 패딩
    const term = Math.min(4, capBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const dataBytes = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      dataBytes.push(b);
    }
    const pad = [0xec, 0x11];
    let pi = 0;
    while (dataBytes.length < dataCw) dataBytes.push(pad[pi++ % 2]);

    // 블록 분할 + RS 오류정정
    const numBlocks = NUM_BLOCKS[ecl][version - 1];
    const ecLen = ECC_PER_BLOCK[ecl][version - 1];
    const shortLen = Math.floor(dataCw / numBlocks);
    const numLong = dataCw % numBlocks;
    const blocks = [], ecBlocks = [];
    let pos = 0;
    for (let b = 0; b < numBlocks; b++) {
      const len = shortLen + (b >= numBlocks - numLong ? 1 : 0);
      const blk = dataBytes.slice(pos, pos + len);
      pos += len;
      blocks.push(blk);
      ecBlocks.push(rsRemainder(blk, ecLen));
    }
    const all = [];
    for (let i = 0; i < shortLen; i++) blocks.forEach(function (b) { all.push(b[i]); });
    for (let b = numBlocks - numLong; b < numBlocks; b++) all.push(blocks[b][shortLen]);
    for (let i = 0; i < ecLen; i++) ecBlocks.forEach(function (b) { all.push(b[i]); });

    // 매트릭스
    const size = 17 + 4 * version;
    const mod = [], isFunc = [];
    for (let y = 0; y < size; y++) { mod.push(new Uint8Array(size)); isFunc.push(new Uint8Array(size)); }
    function setFunc(x, y, dark) {
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      mod[y][x] = dark ? 1 : 0;
      isFunc[y][x] = 1;
    }
    // 파인더 + 구분자
    [[0, 0], [size - 7, 0], [0, size - 7]].forEach(function (p) {
      for (let dy = -1; dy <= 7; dy++) {
        for (let dx = -1; dx <= 7; dx++) {
          const x = p[0] + dx, y = p[1] + dy;
          if (x < 0 || y < 0 || x >= size || y >= size) continue;
          const inRing = dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6 &&
            (dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4));
          setFunc(x, y, inRing);
        }
      }
    });
    // 타이밍 패턴
    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }
    // 정렬 패턴
    const centers = ALIGN[version - 1];
    centers.forEach(function (cy) {
      centers.forEach(function (cx) {
        if ((cx === 6 && cy === 6) || (cx === 6 && cy === size - 7) || (cx === size - 7 && cy === 6)) return;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const d = Math.max(Math.abs(dx), Math.abs(dy));
            setFunc(cx + dx, cy + dy, d !== 1);
          }
        }
      });
    });
    // 버전 정보 (버전 7 이상)
    if (version >= 7) {
      let rem = version;
      for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      const vbits = (version << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = (vbits >>> i) & 1;
        const a = size - 11 + (i % 3), b = Math.floor(i / 3);
        setFunc(a, b, bit); // 우상단
        setFunc(b, a, bit); // 좌하단
      }
    }
    // 포맷 정보 자리 확보(마스크 0으로 먼저 기록)
    function drawFormat(mask) {
      const data = (ECL_BITS[ecl] << 3) | mask;
      let rem = data;
      for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
      const fbits = ((data << 10) | rem) ^ 0x5412;
      const gb = function (i) { return (fbits >>> i) & 1; };
      for (let i = 0; i <= 5; i++) setFunc(8, i, gb(i));
      setFunc(8, 7, gb(6));
      setFunc(8, 8, gb(7));
      setFunc(7, 8, gb(8));
      for (let i = 9; i < 15; i++) setFunc(14 - i, 8, gb(i));
      for (let i = 0; i < 8; i++) setFunc(size - 1 - i, 8, gb(i));
      for (let i = 8; i < 15; i++) setFunc(8, size - 15 + i, gb(i));
      setFunc(8, size - 8, 1); // 다크 모듈
    }
    drawFormat(0);

    // 데이터 비트 배치 (지그재그)
    const dataLen = all.length;
    let bi = 0;
    const totalBits = dataLen * 8;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? size - 1 - vert : vert;
          if (!isFunc[y][x] && bi < totalBits) {
            mod[y][x] = bitAt(all, bi);
            bi++;
          }
        }
      }
    }
    // 나머지 비트(0)는 이미 0으로 초기화되어 있음

    const MASKF = [
      function (x, y) { return (x + y) % 2 === 0; },
      function (x, y) { return y % 2 === 0; },
      function (x, y) { return x % 3 === 0; },
      function (x, y) { return (x + y) % 3 === 0; },
      function (x, y) { return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0; },
      function (x, y) { return ((x * y) % 2) + ((x * y) % 3) === 0; },
      function (x, y) { return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; },
      function (x, y) { return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0; },
    ];
    function maskCopy(mask) {
      const m = [];
      for (let y = 0; y < size; y++) {
        const row = new Uint8Array(mod[y]);
        for (let x = 0; x < size; x++) if (!isFunc[y][x] && MASKF[mask](x, y)) row[x] ^= 1;
        m.push(row);
      }
      return m;
    }
    function penalty(m) {
      let score = 0;
      const N = size;
      for (let y = 0; y < N; y++) {
        let run = 1, color = m[y][0];
        for (let x = 1; x < N; x++) {
          if (m[y][x] === color) run++;
          else { if (run >= 5) score += run - 2; run = 1; color = m[y][x]; }
        }
        if (run >= 5) score += run - 2;
      }
      for (let x = 0; x < N; x++) {
        let run = 1, color = m[0][x];
        for (let y = 1; y < N; y++) {
          if (m[y][x] === color) run++;
          else { if (run >= 5) score += run - 2; run = 1; color = m[y][x]; }
        }
        if (run >= 5) score += run - 2;
      }
      for (let y = 0; y < N - 1; y++) {
        for (let x = 0; x < N - 1; x++) {
          const c = m[y][x];
          if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) score += 3;
        }
      }
      const P1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
      const P2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
      function checkSeq(get, start) {
        let same1 = true, same2 = true;
        for (let k = 0; k < 11; k++) {
          const v = get(start + k);
          if (v !== P1[k]) same1 = false;
          if (v !== P2[k]) same2 = false;
        }
        if (same1) score += 40;
        if (same2) score += 40;
      }
      for (let y = 0; y < N; y++) {
        for (let x = 0; x <= N - 11; x++) checkSeq(function (i) { return m[y][i]; }, x);
      }
      for (let x = 0; x < N; x++) {
        for (let y = 0; y <= N - 11; y++) checkSeq(function (i) { return m[i][x]; }, y);
      }
      let dark = 0;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) dark += m[y][x];
      const pctDark = (dark * 100) / (N * N);
      score += Math.floor(Math.abs(pctDark - 50) / 5) * 10;
      return score;
    }
    let best = 0, bestScore = Infinity, bestM = null;
    for (let k = 0; k < 8; k++) {
      const m = maskCopy(k);
      const sc = penalty(m);
      if (sc < bestScore) { bestScore = sc; best = k; bestM = m; }
    }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) mod[y][x] = bestM[y][x];
    drawFormat(best);

    return {
      size: size, version: version, ecl: ecl, mask: best, bytes: bytes.length,
      modules: mod, totalCodewords: all.length,
    };
  }

  function qrSvg(qr, opts) {
    opts = opts || {};
    const quiet = opts.quiet === undefined ? 4 : opts.quiet;
    const px = opts.px || 8; // 모듈당 픽셀(px 단위 지정)
    const n = qr.size + quiet * 2;
    const dim = n * px;
    let d = "";
    for (let y = 0; y < qr.size; y++) {
      let x = 0;
      while (x < qr.size) {
        if (qr.modules[y][x]) {
          let run = 1;
          while (x + run < qr.size && qr.modules[y][x + run]) run++;
          d += "M" + ((x + quiet) * px) + " " + ((y + quiet) * px) + "h" + (run * px) + "v" + px + "h-" + (run * px) + "z";
          x += run;
        } else x++;
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + dim + " " + dim + '" width="' + dim + '" height="' + dim + '" shape-rendering="crispEdges" role="img" aria-label="QR 코드">' +
      '<rect width="' + dim + '" height="' + dim + '" fill="' + (opts.dark ? "#FAF7F0" : "#FFFFFF") + '"/>' +
      '<path d="' + d + '" fill="' + (opts.dark ? "#1B3A31" : "#000000") + '"/></svg>';
  }

  /* ============================== CODE 128 ============================== */
  // 값 0~105 + STOP(7개 요소) 폭 패턴 (Code 128 표준)
  const C128 = [
    "212222", "222122", "222221", "121223", "121322", "131222", "122213", "122312", "132212", "221213",
    "221312", "231212", "112232", "122132", "122231", "113222", "123122", "123221", "223211", "221132",
    "221231", "213212", "223112", "312131", "311222", "321122", "321221", "312212", "322112", "322211",
    "212123", "212321", "232121", "111323", "131123", "131321", "112313", "132113", "132311", "211313",
    "231113", "231311", "112133", "112331", "132131", "113123", "113321", "133121", "313121", "211331",
    "231131", "213113", "213311", "213131", "311123", "311321", "331121", "312113", "312311", "332111",
    "314111", "221411", "431111", "111224", "111422", "121124", "121421", "141122", "141221", "112214",
    "112412", "122114", "122411", "142112", "142211", "241211", "221114", "413111", "241112", "134111",
    "111242", "121142", "121241", "114212", "124112", "124211", "411212", "421112", "421211", "212141",
    "214121", "412121", "111143", "111341", "131141", "114113", "114311", "411113", "411311", "113141",
    "114131", "311141", "411131", "211412", "211214", "211232", "2331112",
  ];

  function encodeCode128(text) {
    const s = String(text);
    if (!s.length) throw new Error("EMPTY");
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c < 32 || c > 126) throw new Error("NON_ASCII");
    }
    if (s.length > 60) throw new Error("TOO_LONG");
    const values = [];
    for (let i = 0; i < s.length; i++) values.push(s.charCodeAt(i) - 32);
    let checksum = 104; // Start B
    values.forEach(function (v, idx) { checksum += v * (idx + 1); });
    checksum %= 103;
    const seq = [104].concat(values, [checksum, 106]);
    const bars = []; // [start, end] (모듈 단위)
    let x = 0;
    seq.forEach(function (v) {
      const pat = C128[v];
      let bar = true;
      for (let i = 0; i < pat.length; i++) {
        const w = Number(pat[i]);
        if (bar) bars.push([x, x + w]);
        x += w;
        bar = !bar;
      }
    });
    // STOP 패턴 마지막 요소(2)는 bar로 끝나 이미 처리됨
    return { width: x, bars: bars, values: values, checksum: checksum, text: s };
  }

  function barcodeSvg(bc, opts) {
    opts = opts || {};
    const quiet = 10;
    const modW = opts.modW || 2;
    const h = opts.height || 88;
    const W = (bc.width + quiet * 2) * modW;
    const H = h + 50;
    let rects = "";
    bc.bars.forEach(function (b) {
      rects += '<rect x="' + ((b[0] + quiet) * modW) + '" y="8" width="' + ((b[1] - b[0]) * modW) + '" height="' + h + '" fill="#1B3A31"/>';
    });
    const fs = Math.max(13, Math.min(22, Math.floor(W / Math.max(10, bc.text.length * 1.05))));
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + " " + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Code 128 바코드">' +
      '<rect width="' + W + '" height="' + H + '" fill="#FFFDF8"/>' + rects +
      '<text x="' + (W / 2) + '" y="' + (H - 10) + '" text-anchor="middle" font-family="Pretendard, sans-serif" font-size="' + fs + '" letter-spacing="1.5" fill="#1B3A31">' + esc(bc.text) + "</text></svg>";
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  window.QRKit = {
    encode: buildQR, svg: qrSvg,
    encodeCode128: encodeCode128, barcodeSvg: barcodeSvg,
  };
})();
