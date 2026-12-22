#!/usr/bin/env python3
"""신혼·육아 정부혜택 — 공공데이터포털(보조금24) 실데이터 갱신 스크립트.

행정안전부 「대한민국 공공서비스(혜택) 정보」(data.go.kr/data/15113968) 오픈API를 전량 수집해
gov-benefits/data.b64.js (deflate+base64) 로 저장한다.

- 인증키: 환경변수 DATA_GO_KR_API_KEY (절대 파일·저장소에 저장하지 않음)
- 필요: Python 3.10+ (표준 라이브러리만 사용), 인터넷
- 사용: DATA_GO_KR_API_KEY=... python3 gov-benefits/tools/refresh_gov_benefits.py
"""
import base64, collections, html, json, math, os, re, sys, time, urllib.parse, urllib.request, zlib
from datetime import datetime, timezone, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
APP_DIR = os.path.dirname(HERE)                       # .../gov-benefits
RAW_DIR = os.environ.get("GB_RAW_DIR", os.path.join(APP_DIR, ".cache"))
MUNI_URL = "https://raw.githubusercontent.com/southkorea/southkorea-maps/master/kostat/2018/json/skorea-municipalities-2018-geo.json"
API_BASE = "https://api.odcloud.kr/api/gov24/v3"
PER_PAGE = 1000

SIDO = ['강원특별자치도','경기도','경상남도','경상북도','대구광역시','대전광역시','부산광역시','서울특별시','세종특별자치시','울산광역시','인천광역시','전남광주통합특별시','전북특별자치도','제주특별자치도','충청남도','충청북도']
SIDO_IDX = {s: i for i, s in enumerate(SIDO)}
ALIAS = {'서울':'서울특별시','부산':'부산광역시','대구':'대구광역시','인천':'인천광역시','대전':'대전광역시','울산':'울산광역시','세종':'세종특별자치시','경기':'경기도','강원':'강원특별자치도','충북':'충청북도','충남':'충청남도','전북':'전북특별자치도','전남':'전남광주통합특별시','경북':'경상북도','경남':'경상남도','제주':'제주특별자치도','광주':'전남광주통합특별시'}
OVERRIDE = {
    '고성교육재단': ('강원특별자치도', '고성군'), '벡스코': ('부산광역시', None), '남도장학회': ('전남광주통합특별시', None),
    '한국전통문화전당': ('전북특별자치도', '전주시'), '녹색에너지연구원': ('전남광주통합특별시', None),
    '고양산업진흥원': ('경기도', '고양시'), '남양주시복지재단': ('경기도', '남양주시'), '남양주도시공사': ('경기도', '남양주시'),
}
PREFIX_SIDO = {'11':'서울특별시','21':'부산광역시','22':'대구광역시','23':'인천광역시','24':'전남광주통합특별시','36':'전남광주통합특별시','25':'대전광역시','26':'울산광역시','29':'세종특별자치시','31':'경기도','32':'강원특별자치도','33':'충청북도','34':'충청남도','35':'전북특별자치도','37':'경상북도','38':'경상남도','39':'제주특별자치도'}
MANUAL_CENTER = {  # (lon, lat)
    ('인천광역시','제물포구'): (126.625, 37.4735), ('인천광역시','영종구'): (126.5600, 37.4925),
    ('인천광역시','서해구'): (126.6650, 37.5350), ('인천광역시','검단구'): (126.6850, 37.6020),
    ('전남광주통합특별시','동구'): (126.9230, 35.1460), ('전남광주통합특별시','서구'): (126.8900, 35.1520),
    ('전남광주통합특별시','남구'): (126.9020, 35.1330), ('전남광주통합특별시','북구'): (126.9120, 35.1740),
    ('전남광주통합특별시','광산구'): (126.7930, 35.1390),
}


# ---------------- 수집 ----------------
def http_json(url, timeout=90):
    req = urllib.request.Request(url, headers={"User-Agent": "gov-benefits-refresh/1.0"})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8"))


def collect(op, key):
    page, rows, total = 1, [], None
    while True:
        qs = urllib.parse.urlencode({"page": page, "perPage": PER_PAGE, "returnType": "JSON", "serviceKey": key})
        last = None
        for attempt in range(4):
            try:
                payload = http_json(f"{API_BASE}/{op}?{qs}")
                if "data" not in payload:
                    raise RuntimeError("no data: " + str(payload)[:160])
                break
            except Exception as e:  # noqa: BLE001
                last = e; payload = None; time.sleep(2 + attempt * 2)
        if payload is None:
            raise RuntimeError(f"{op} page {page} failed: {last}")
        total = payload.get("totalCount", total)
        data = payload.get("data") or []
        rows.extend(data)
        print(f"{op} page {page}: +{len(data)} / {total}", flush=True)
        if not data or len(rows) >= (total or 0):
            break
        page += 1; time.sleep(0.25)
    seen = {}
    for r in rows:
        sid = r.get("서비스ID") or r.get("SVC_ID")
        if sid:
            seen[str(sid)] = r
    return list(seen.values())


def get_raw():
    os.makedirs(RAW_DIR, exist_ok=True)
    key = os.environ.get("DATA_GO_KR_API_KEY", "").strip()
    if not key:
        sys.exit("DATA_GO_KR_API_KEY is not set")
    out = {}
    for op in ("serviceList", "serviceDetail"):
        p = os.path.join(RAW_DIR, f"{op}.json")
        if os.environ.get("GB_REUSE_RAW") == "1" and os.path.exists(p):
            out[op] = json.load(open(p, encoding="utf-8"))
        else:
            out[op] = collect(op, key)
            json.dump(out[op], open(p, "w", encoding="utf-8"), ensure_ascii=False)
    return out["serviceList"], out["serviceDetail"]


# ---------------- 지역(2026) ----------------
def dp(points, tol):
    if len(points) < 3:
        return points
    keep = [False] * len(points); keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = points[a]; bx, by = points[b]
        dx, dy = bx - ax, by - ay; norm = math.hypot(dx, dy)
        md, mi = -1.0, -1
        for i in range(a + 1, b):
            px, py = points[i]
            d = math.hypot(px - ax, py - ay) if norm == 0 else abs(dy * px - dx * py + bx * ay - by * ax) / norm
            if d > md: md, mi = d, i
        if md > tol:
            keep[mi] = True; stack.append((a, mi)); stack.append((mi, b))
    return [p for p, k in zip(points, keep) if k]


def ring_area(r):
    return sum(r[i][0] * r[(i + 1) % len(r)][1] - r[(i + 1) % len(r)][0] * r[i][1] for i in range(len(r))) / 2.0


def ring_centroid(r):
    a = ring_area(r)
    if abs(a) < 1e-12:
        return (sum(p[0] for p in r) / len(r), sum(p[1] for p in r) / len(r))
    cx = cy = 0.0
    for i in range(len(r)):
        x1, y1 = r[i]; x2, y2 = r[(i + 1) % len(r)]
        f = x1 * y2 - x2 * y1; cx += (x1 + x2) * f; cy += (y1 + y2) * f
    return (cx / (6 * a), cy / (6 * a))


def weighted_center(polys):
    tot = sx = sy = 0.0
    for poly in polys:
        a = abs(ring_area(poly[0]))
        if a <= 0: continue
        c = ring_centroid(poly[0]); tot += a; sx += c[0] * a; sy += c[1] * a
    return None if tot == 0 else (sx / tot, sy / tot)


def build_regions(list_rows):
    sg_set = set()
    for r in list_rows:
        if (r.get("소관기관유형") or "").strip() == "시군구":
            org = (r.get("소관기관명") or "").strip()
            for s in SIDO:
                if org.startswith(s):
                    sg_set.add((s, org[len(s):].strip()))
    muni_path = os.path.join(RAW_DIR, "skorea-municipalities-2018.json")
    if not os.path.exists(muni_path) or os.path.getsize(muni_path) < 1000:
        print("downloading muni geojson…", flush=True)
        req = urllib.request.Request(MUNI_URL, headers={"User-Agent": "gov-benefits-refresh/1.0"})
        with urllib.request.urlopen(req, timeout=120) as r, open(muni_path, "wb") as f:
            f.write(r.read())
    muni = json.load(open(muni_path, encoding="utf-8"))
    buckets = {}
    for f in muni["features"]:
        p = f["properties"]; code = str(p["code"]); name = p["name"]
        sido = PREFIX_SIDO.get(code[:2])
        if not sido or sido in ("세종특별자치시", "제주특별자치도"):
            continue
        geom = f["geometry"]; polys = [geom["coordinates"]] if geom["type"] == "Polygon" else (geom["coordinates"] if geom["type"] == "MultiPolygon" else [])
        if not polys: continue
        rule = None
        if sido == "인천광역시":
            if name == "중구": rule, key_sg = "ic_jung", "중구(old)"
            elif name == "동구": rule, key_sg = "ic_dong", "동구(old)"
            elif name == "서구": rule, key_sg = "ic_seo", "서구(old)"
            elif name == "남구": key_sg = "미추홀구"
            else: key_sg = name
        elif name == "군위군":
            sido, key_sg = "대구광역시", "군위군"
        else:
            key_sg = name
            if key_sg.endswith("구"):
                for s, n in sg_set:
                    if s == sido and key_sg.startswith(n) and key_sg != n and len(n) >= 3:
                        key_sg = n; break
        buckets.setdefault((sido, key_sg, rule), []).extend(polys)

    def pack(polys, tol):
        out = []
        for poly in polys:
            rings = []
            for ri, ring in enumerate(poly):
                pts = [(round(x, 4), round(y, 4)) for x, y in ring]
                simp = dp(pts, tol if ri == 0 else tol * 1.5)
                if len(simp) >= 3:
                    flat = []
                    for x, y in simp:
                        flat.append(int(round(x * 10000))); flat.append(int(round(y * 10000)))
                    rings.append(flat)
            if rings: out.append(rings)
        return out

    def tol_for(polys):
        big = max((poly[0] for poly in polys), key=lambda r: abs(ring_area(r)))
        b = (min(p[0] for p in big), min(p[1] for p in big), max(p[0] for p in big), max(p[1] for p in big))
        span = max(b[2] - b[0], b[3] - b[1], 0.01)
        return max(0.0015, min(0.02, span / 55.0))

    sg_out, pseudo_out, built = [], [], set()
    for (sido, sg, rule), polys in buckets.items():
        if rule:
            pseudo_out.append([SIDO_IDX[sido], sg, rule, pack(polys, 0.004)])
            continue
        if (sido, sg) not in sg_set:
            continue
        center = MANUAL_CENTER.get((sido, sg)) or tuple(round(v, 5) for v in weighted_center(polys))
        sg_out.append([SIDO_IDX[sido], sg, center[1], center[0], pack(polys, tol_for(polys))])
        built.add((sido, sg))
    # split-rule 로만 존재하는 지역(인천 신설 4구)
    for (sido, sg) in sorted(sg_set - built):
        c = MANUAL_CENTER.get((sido, sg))
        if c: sg_out.append([SIDO_IDX[sido], sg, c[1], c[0], []])
    # geo 병합으로 생긴 중복 이름 제거(안전장치)
    uniq = {}
    for r in sg_out: uniq[(r[0], r[1])] = r
    sg_out = list(uniq.values())
    return sg_set, sg_out, pseudo_out


# ---------------- 텍스트 정리/분류 ----------------
def clean(s, cap=None):
    if s is None: return ""
    s = html.unescape(str(s)).replace("\u00a0", " ")
    s = s.replace("\r\n", "\n").replace("\r", "\n")
    s = re.sub(r"[ \t\f\v]+", " ", s); s = re.sub(r"\n\s*\n+", "\n", s).strip()
    if cap and len(s) > cap: s = s[:cap].rstrip() + "…"
    return s


def norm_url(u):
    u = clean(u)
    if not u or u in ("-", "해당없음"): return ""
    for p in [x.strip() for x in re.split(r"[\s,]+", u) if x.strip()]:
        if p.startswith("http://") or p.startswith("https://"): return p
        if re.match(r"^[\w.-]+\.[a-z]{2,}(/.*)?$", p): return "https://" + p
    return u[:200]


def build_rows(L, D, sg_out):
    sg_names = collections.defaultdict(set)
    for sd_i, nm, *_ in sg_out:
        sg_names[nm].add(SIDO[sd_i])
    sg_idx = {(SIDO[r[0]], r[1]): i for i, r in enumerate(sg_out)}
    stem = collections.defaultdict(set)
    for n, vs in sg_names.items():
        st = re.sub(r"(특별자치시|특별시|광역시|시|군|구)$", "", n)
        if len(st) >= 2:
            for s in vs: stem[st].add((s, n))
    stems_sorted = sorted([(k, list(v)[0]) for k, v in stem.items() if len(v) == 1], key=lambda kv: -len(kv[0]))

    def sido_of(o):
        for s in SIDO:
            if s in o: return s
        for a, s in sorted(ALIAS.items(), key=lambda x: -len(x[0])):
            if a in o and not (a == "광주" and "광주시" in o): return s
        return None

    def match_local(org):
        o = org.replace("재단법인", "").replace("(재)", "").replace("(주)", "").replace("주식회사", "")
        for k, v in OVERRIDE.items():
            if k in o: return v
        for s in SIDO:
            if s in o:
                rest = o.split(s, 1)[1]
                for n in sg_names:
                    if n in rest and s in sg_names[n]: return (s, n)
        hits = {(list(v)[0], n) for n, v in sg_names.items() if len(v) == 1 and n in o}
        if len(hits) == 1: return list(hits)[0]
        sh = sido_of(o); matches = [(st, v) for st, v in stems_sorted if st in o]
        if matches:
            best_len = len(matches[0][0]); best = set(v for st, v in matches if len(st) == best_len)
            if len(best) == 1:
                v = list(best)[0]
                return (sh, None) if sh and v[0] != sh else v
            if sh:
                hinted = [v for v in best if v[0] == sh]
                if len(hinted) == 1: return hinted[0]
        if sh: return (sh, None)
        return None

    def classify(r):
        t = (r.get("소관기관유형") or "").strip(); org = (r.get("소관기관명") or "").strip()
        if t in ("중앙행정기관", "공공기관"): return 0, -1, -1
        if t == "광역시도": return 1, SIDO_IDX.get(org, 0), -1
        if t == "시군구":
            for s in SIDO:
                if org.startswith(s):
                    return 2, SIDO_IDX[s], sg_idx.get((s, org[len(s):].strip()), -1)
        if t == "교육청":
            s = org.replace("교육청", "").strip()
            if s in SIDO_IDX: return 1, SIDO_IDX[s], -1
        if t in ("지방출자_출연기관", "지방공기업"):
            m = match_local(org)
            if m and m[0] in SIDO_IDX:
                s, n = m
                if n is None: return 1, SIDO_IDX[s], -1
                gi = sg_idx.get((s, n))
                return (2, SIDO_IDX[s], gi) if gi is not None else (1, SIDO_IDX[s], -1)
        return 0, -1, -1

    rows = []
    for r in L:
        sid = r["서비스ID"]; d = D.get(sid, {})
        scope, si, gi = classify(r)
        url = r.get("상세조회URL") or ""
        m = re.match(r"https://plus\.gov\.kr/portal/benefitV2/benefitTotalSrvcList/benefitSrvcDtl\?svcSeq=(\d+)&bnefType=([^&]*)&svcId=(\d+)$", url)
        url_enc = ("s:" + m.group(1) + ":" + m.group(2)) if (m and m.group(3) == sid) else url
        rows.append([
            sid, clean(r.get("서비스명"), 100), clean(r.get("서비스목적요약"), 120), clean(r.get("지원대상"), 700),
            clean(r.get("선정기준"), 500), clean(r.get("지원내용"), 700), clean(r.get("신청방법"), 60), clean(r.get("신청기한"), 120),
            clean(r.get("소관기관명"), 40), clean(r.get("소관기관유형"), 12), clean(r.get("서비스분야"), 10), clean(r.get("지원유형"), 60),
            clean(r.get("사용자구분"), 60), clean(r.get("접수기관") or d.get("접수기관명"), 80), clean(r.get("전화문의") or d.get("문의처"), 120),
            int(r.get("조회수") or 0), str(r.get("수정일시") or "")[:8], clean(d.get("서비스목적"), 400), clean(d.get("구비서류"), 600),
            norm_url(d.get("온라인신청사이트URL")), url_enc, clean(r.get("부서명"), 30), scope, si, gi,
        ])
    return rows


def main():
    today = datetime.now(timezone(timedelta(hours=9))).strftime("%Y-%m-%d")
    L, D = get_raw()
    Dm = {r["서비스ID"]: r for r in D}
    sg_set, sg_out, pseudo_out = build_regions(L)
    rows = build_rows(L, Dm, sg_out)
    data = {
        "meta": {
            "source": "행정안전부_대한민국 공공서비스(혜택) 정보(보조금24)",
            "api": "https://api.odcloud.kr/api/gov24/v3/serviceList",
            "page": "https://www.data.go.kr/data/15113968/openapi.do",
            "updated": today, "total": len(rows),
            "fields": ["id","name","summary","target","criteria","content","how","deadline","org","orgType","field","types","userType","receipt","phone","views","updated","purpose","docs","applyUrl","detail","dept","scope","sido","sigungu"],
        },
        "sidos": SIDO, "sigungu": sg_out, "pseudo": pseudo_out,
        "doh": [[SIDO_IDX["제주특별자치도"], [33.4996, 126.5312], [33.2541, 126.5601]], [SIDO_IDX["세종특별자치시"], [36.4800, 127.2890]]],
        "rows": rows,
    }
    js = json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    comp = zlib.compressobj(9, zlib.DEFLATED, -15); deflated = comp.compress(js) + comp.flush()
    payload = len(js).to_bytes(4, "little") + deflated
    b64 = base64.b64encode(payload).decode()
    out_js = os.path.join(APP_DIR, "data.b64.js")
    with open(out_js, "w", encoding="utf-8") as f:
        f.write("/* 행정안전부_대한민국 공공서비스(혜택) 정보(보조금24) 스냅샷 " + today + " · (uncompressed len LE32 + raw-deflate) */\n")
        f.write('window.GB_DATA_B64="' + b64 + '";\n')
    meta = {"updated": today, "total": len(rows), "scope": {"national": sum(1 for r in rows if r[22] == 0), "sido": sum(1 for r in rows if r[22] == 1), "sigungu": sum(1 for r in rows if r[22] == 2)}, "sigungu_count": len(sg_out)}
    json.dump(meta, open(os.path.join(APP_DIR, "data-meta.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"saved {out_js} ({os.path.getsize(out_js):,} bytes) · rows={len(rows)} · updated={today}")


if __name__ == "__main__":
    main()
