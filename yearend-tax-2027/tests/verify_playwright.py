#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2-Pass Playwright verification for 「2026 귀속 연말정산 환급액 간이 추정기」.

Usage:
  python3 github-repos/korean-name-hangul-studio/yearend-tax-2027/tests/verify_playwright.py

Pass 1 — Mobile 390x844 (DSF 2, touch):
  · formula unit tests (window.YT2027) vs independent Python reference
  · gross input / quick chips / steppers / example fill / reset
  · result card, breakdown rows, localStorage persistence after reload
  · copy result (clipboard) + share fallback
  · tab switching (calc → cards → rev → guide), card golden-ratio diagnosis,
    2027 revision rent preview (youth toggle), guide FAQ + wipeAll
  · theme toggle + reload persistence
  · overflow 0, console/page errors 0, external requests 0, revenue-surface check
Pass 2 — Desktop 1440x900: two-column result layout, tabs, overflow / console /
  external requests, dark-mode screenshot.

Screenshots: tool-results/gov-2027-apps/yearend-tax-2027/
"""
import http.server
import json
import os
import socketserver
import threading

os.environ["LD_LIBRARY_PATH"] = (
    "/workspace/.libs/root/usr/lib/x86_64-linux-gnu:/workspace/.libs/root/lib/x86_64-linux-gnu:"
    + os.environ.get("LD_LIBRARY_PATH", "")
)

from playwright.sync_api import sync_playwright  # noqa: E402

APP_DIR = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
WORKSPACE = os.path.abspath(os.path.join(APP_DIR, "..", "..", ".."))
SHOT_DIR = os.path.join(WORKSPACE, "tool-results", "gov-2027-apps", "yearend-tax-2027")
os.makedirs(SHOT_DIR, exist_ok=True)

STORAGE_KEY = "yearend-tax-2027:v1"
MAN = 10000

LAYOUT_JS = r"""() => {
  const vw = window.innerWidth;
  const doc = document.documentElement;
  const overflow = doc.scrollWidth - vw;
  const isClipped = (el) => {
    let p = el.parentElement;
    while (p && p !== document.documentElement) {
      const cs = getComputedStyle(p);
      const ox = cs.overflowX;
      if (ox === 'hidden' || ox === 'clip' || ox === 'auto' || ox === 'scroll') return true;
      p = p.parentElement;
    }
    return false;
  };
  const offenders = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.position === 'fixed') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if ((r.right > vw + 1 || r.left < -1) && !isClipped(el)) {
      offenders.push({tag: el.tagName, id: el.id, cls: String(el.className || '').slice(0, 48), left: Math.round(r.left), right: Math.round(r.right)});
    }
  }
  return {overflow: overflow, count: offenders.length, offenders: offenders.slice(0, 8)};
}"""

REVENUE_JS = r"""() => {
  const bad = [];
  document.querySelectorAll('script[src], link[rel="stylesheet"][href^="http"], link[rel="preload"][href^="http"], link[rel="preconnect"], img[src^="http"], iframe, form[action], object, embed').forEach(e => bad.push(e.tagName));
  const anchors = Array.from(document.querySelectorAll('a[href]')).map(a => a.getAttribute('href'));
  const ext = anchors.filter(h => /^https?:|^\/\//i.test(h));
  const text = document.body.innerText;
  const revenueWords = ['광고 배너', '제휴 링크', '유료 결제하기', '구독하기', '결제하기', '스폰서', 'Sponsored', 'buy now', 'purchase'];
  const hits = revenueWords.filter(w => text.includes(w));
  return {badTags: bad, externalAnchors: ext, revenueHits: hits};
}"""

RESULTS = []


def check(name, cond, detail=""):
    ok = bool(cond)
    RESULTS.append({"name": name, "ok": ok, "detail": ("" if ok else str(detail))})
    print(("  PASS  " if ok else "  FAIL  ") + name + ("" if ok else "  :: " + str(detail)))
    return ok


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def start_server():
    handler = lambda *a, **kw: QuietHandler(*a, directory=APP_DIR, **kw)  # noqa: E731
    srv = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/" % port


class PageProbe:
    def __init__(self, page, base):
        self.page = page
        self.base = base
        self.console_errors = []
        self.page_errors = []
        self.bad_responses = []
        self.requests = []
        page.on("console", self._console)
        page.on("pageerror", self._pageerror)
        page.on("response", self._response)
        page.on("request", self._request)

    def _console(self, msg):
        if msg.type == "error":
            self.console_errors.append(msg.text)

    def _pageerror(self, err):
        self.page_errors.append(str(err))

    def _response(self, resp):
        try:
            if resp.status >= 400:
                self.bad_responses.append("%s %s" % (resp.status, resp.url))
        except Exception:
            pass

    def _request(self, req):
        try:
            self.requests.append(req.url)
        except Exception:
            pass

    def external_requests(self):
        out = []
        for u in self.requests:
            if u.startswith("data:") or u.startswith("blob:"):
                continue
            if not u.startswith(self.base):
                out.append(u)
        return out


# --------------------------------------------------------------------------
# Independent Python reference implementation (2026년 귀속)
# --------------------------------------------------------------------------
def py_earned(g):
    if g <= 0:
        return 0
    if g <= 500 * MAN:
        d = g * 0.7
    elif g <= 1500 * MAN:
        d = 350 * MAN + (g - 500 * MAN) * 0.4
    elif g <= 4500 * MAN:
        d = 750 * MAN + (g - 1500 * MAN) * 0.15
    elif g <= 10000 * MAN:
        d = 1200 * MAN + (g - 4500 * MAN) * 0.05
    else:
        d = 1475 * MAN + (g - 10000 * MAN) * 0.02
    return min(max(0, int(d + 1e-6)), 2000 * MAN)


def py_ins(g):
    if g <= 0:
        return 0
    pen = int(min(g, 79080000) * 0.0475 + 1e-6)
    health = int(g * 0.03595 + 1e-6)
    ltc = int(health * 0.1314 + 1e-6)
    emp = int(g * 0.009 + 1e-6)
    return pen + health + ltc + emp


def py_tax(base):
    if base <= 0:
        return 0
    b = (base // 1000) * 1000
    brackets = [
        (1400 * MAN, 0.06, 0),
        (5000 * MAN, 0.15, 84 * MAN),
        (8800 * MAN, 0.24, 624 * MAN),
        (15000 * MAN, 0.35, 1536 * MAN),
        (30000 * MAN, 0.38, 3706 * MAN),
        (50000 * MAN, 0.40, 9406 * MAN),
        (100000 * MAN, 0.42, 17406 * MAN),
        (float("inf"), 0.45, 38406 * MAN),
    ]
    lowers = [0, 1400 * MAN, 5000 * MAN, 8800 * MAN, 15000 * MAN, 30000 * MAN, 50000 * MAN, 100000 * MAN]
    for i, (upper, rate, base_tax) in enumerate(brackets):
        if b <= upper:
            return max(0, int(base_tax + (b - lowers[i]) * rate + 1e-6))
    return 0


def py_labor(calc, gross):
    if calc <= 0:
        return 0
    raw = calc * 0.55 if calc <= 130 * MAN else 71.5 * MAN + (calc - 130 * MAN) * 0.30
    if gross <= 3300 * MAN:
        cap = 74 * MAN
    elif gross <= 7000 * MAN:
        cap = max(66 * MAN, 74 * MAN - (gross - 3300 * MAN) * 0.008)
    elif gross <= 12000 * MAN:
        cap = max(50 * MAN, 66 * MAN - (gross - 7000 * MAN) * 0.5)
    else:
        cap = max(20 * MAN, 50 * MAN - (gross - 12000 * MAN) * 0.5)
    return min(int(raw + 1e-6), int(cap + 1e-6), calc)


def py_child(n):
    if n <= 0:
        return 0
    if n == 1:
        return 25 * MAN
    if n == 2:
        return 55 * MAN
    return 55 * MAN + (n - 2) * 40 * MAN


def py_card(gross, credit, check, trad, transit, culture, children):
    under = gross <= 7000 * MAN
    elig_cult = culture if under else 0
    total = credit + check + trad + transit + elig_cult
    threshold = int(gross * 0.25)
    base_limit = (300, 350, 400)[min(children, 2)] * MAN if under else (250, 275, 300)[min(children, 2)] * MAN
    add_limit = (300 if under else 200) * MAN
    if gross <= 0 or total <= threshold:
        return {"total": total, "threshold": threshold, "eligible": 0, "baseDed": 0, "addDed": 0, "totalDed": 0}
    a1, a2, a3, a4, a5 = credit * .15, check * .30, elig_cult * .30, trad * .40, transit * .40
    cnt = credit + check + elig_cult
    if credit >= threshold:
        mind = threshold * .15
    elif cnt >= threshold:
        mind = credit * .15 + (threshold - credit) * .30
    else:
        mind = credit * .15 + (check + elig_cult) * .30 + (threshold - credit - check - elig_cult) * .40
    eligible = max(0, int(a1 + a2 + a3 + a4 + a5 - mind + 1e-6))
    base_ded = min(eligible, base_limit)
    add_elig = int(trad * .40 + transit * .40 + elig_cult * .30 + 1e-6)
    add_ded = max(0, min(eligible - base_ded, add_elig, add_limit))
    return {"total": total, "threshold": threshold, "eligible": eligible, "baseDed": base_ded, "addDed": add_ded, "totalDed": base_ded + add_ded}


def py_special(gross, d):
    rate_p = 0.15 if gross <= 5500 * MAN else 0.12
    pbase = min(d.get("pension", 0), 600 * MAN)
    ibase = min(d.get("irp", 0), max(0, 900 * MAN - pbase))
    pension = int((pbase + ibase) * rate_p + 1e-6)
    rent = 0
    if gross <= 8000 * MAN:
        rent = int(min(d.get("rent", 0), 1000 * MAN) * (0.17 if gross <= 5500 * MAN else 0.15) + 1e-6)
    med = max(0, min(d.get("medical", 0), 7000 * MAN) - int(gross * 0.03))
    medical = int(med * 0.15 + 1e-6)
    don = d.get("donation", 0)
    donation = int(don * 0.15 + 1e-6) if don <= 1000 * MAN else int(150 * MAN + (don - 1000 * MAN) * 0.30 + 1e-6)
    h = min(d.get("hometown", 0), 2000 * MAN)
    if h <= 100000:
        hc = h * 100 / 110
    elif h <= 200000:
        hc = 100000 * 100 / 110 + (h - 100000) * 0.40
    else:
        hc = 100000 * 100 / 110 + 100000 * 0.40 + (h - 200000) * 0.15
    hometown = int(hc + 1e-6)
    s = pension + rent + medical + donation + hometown
    return {"pension": pension, "rent": rent, "medical": medical, "donation": donation, "hometown": hometown,
            "sum": s, "applied": max(s, 130000), "usingStandard": s < 130000}


def py_calc(st):
    """st: {gross, spouse, dependents, children, teens, seniors, disabled, credit, check, traditional,
            transit, culture, pension, irp, rent, medical, donation, hometown, prepaid, prepaidGiven} in 원"""
    g = st.get("gross", 0)
    if g <= 0:
        return {"finalTax": 0, "refund": 0, "determined": 0, "calculated": 0}
    earned = py_earned(g)
    ins = py_ins(g)
    people = (1 + st.get("spouse", 0) + st.get("dependents", 0) + st.get("children", 0)) * 150 * MAN \
        + st.get("seniors", 0) * 100 * MAN + st.get("disabled", 0) * 200 * MAN
    card = py_card(g, st.get("credit", 0), st.get("check", 0), st.get("traditional", 0), st.get("transit", 0),
                   st.get("culture", 0), st.get("children", 0))
    base = max(0, g - earned - ins - people - card["totalDed"])
    calc = py_tax(base)
    labor = py_labor(calc, g)
    child = py_child(min(st.get("teens", 0), st.get("children", 0)))
    sp = py_special(g, st)
    det = max(0, calc - labor - child - sp["applied"])
    local = int(det * 0.10)
    final = det + local
    if st.get("prepaidGiven") and st.get("prepaid", 0) > 0:
        prepaid_total = st["prepaid"] + int(st["prepaid"] * 0.10)
    else:
        pbase = max(0, g - earned - ins - people)
        pcalc = py_tax(pbase)
        plabor = py_labor(pcalc, g)
        pdet = max(0, pcalc - plabor - child)
        prepaid_total = pdet + int(pdet * 0.10)
    return {"earned": earned, "ins": ins, "people": people, "card": card, "taxBase": base, "calculated": calc,
            "labor": labor, "child": child, "special": sp, "determined": det, "local": local, "finalTax": final,
            "prepaidTotal": prepaid_total, "refund": prepaid_total - final}


def won(n):
    return format(int(round(n)), ",") + "원"


def unit_tests(page):
    print("\n[Unit] formula tests vs Python reference")
    r = page.evaluate("""() => {
      const Y = window.YT2027;
      const M = 10000;
      return {
        earned: [0, 500*M, 1500*M, 4500*M, 10000*M, 50000*M].map(g => Y.earnedDeduction(g)),
        taxBracket: [1400*M, 5000*M, 8800*M, 15000*M, 30000*M].map(b => Y.taxBracket(b)),
        labor: [[100*M, 3000*M], [500*M, 3300*M], [500*M, 4000*M], [500*M, 5000*M], [900*M, 7000*M], [1200*M, 8000*M], [2500*M, 12000*M], [3000*M, 13000*M]].map(x => Y.laborTaxCredit(x[0], x[1])),
        child: [0, 1, 2, 3, 4].map(n => Y.childCredit(n)),
        cardNTS: [0, 1, 2].map(n => Y.cardDeduction(68000000, 30000000, 7000000, 3000000, 2000000, 1000000, n)),
        cardExact: Y.cardDeduction(50000000, 12500000, 0, 0, 0, 0, 0),
        cardOver: Y.cardDeduction(50000000, 13500000, 0, 0, 0, 0, 0),
        cardCultureOver70: Y.cardDeduction(80000000, 0, 0, 0, 0, 5000000, 0),
        cardCulture: Y.cardDeduction(60000000, 15000000, 0, 0, 0, 2000000, 0),
        spPension50: Y.specialCredits(50000000, {pension: 7000000, irp: 5000000, rent: 0, medical: 0, donation: 0, hometown: 0}),
        spPension60: Y.specialCredits(60000000, {pension: 6000000, irp: 3000000, rent: 0, medical: 0, donation: 0, hometown: 0}),
        spRent50: Y.specialCredits(50000000, {pension: 0, irp: 0, rent: 12000000, medical: 0, donation: 0, hometown: 0}),
        spRent60: Y.specialCredits(60000000, {pension: 0, irp: 0, rent: 12000000, medical: 0, donation: 0, hometown: 0}),
        spRent85: Y.specialCredits(85000000, {pension: 0, irp: 0, rent: 12000000, medical: 0, donation: 0, hometown: 0}),
        spMed: Y.specialCredits(50000000, {pension: 0, irp: 0, rent: 0, medical: 3000000, donation: 0, hometown: 0}),
        spMedBig: Y.specialCredits(50000000, {pension: 0, irp: 0, rent: 0, medical: 80000000, donation: 0, hometown: 0}),
        spDon10: Y.specialCredits(50000000, {pension: 0, irp: 0, rent: 0, medical: 0, donation: 10000000, hometown: 0}),
        spDon20: Y.specialCredits(50000000, {pension: 0, irp: 0, rent: 0, medical: 0, donation: 20000000, hometown: 0}),
        spHome1: Y.specialCredits(50000000, {pension: 0, irp: 0, rent: 0, medical: 0, donation: 0, hometown: 100000}),
        spHome2: Y.specialCredits(50000000, {pension: 0, irp: 0, rent: 0, medical: 0, donation: 0, hometown: 200000}),
        spHome3: Y.specialCredits(50000000, {pension: 0, irp: 0, rent: 0, medical: 0, donation: 0, hometown: 1000000}),
        spZero: Y.specialCredits(50000000, {pension: 0, irp: 0, rent: 0, medical: 0, donation: 0, hometown: 0}),
        rentY: [
          Y.previewRent2027(60000000, 14400000, true),
          Y.previewRent2027(60000000, 14400000, false),
          Y.previewRent2027(50000000, 8000000, false),
          Y.previewRent2027(85000000, 12000000, true)
        ]
      };
    }""")
    # earned
    exp_earned = [py_earned(x) for x in [0, 500 * MAN, 1500 * MAN, 4500 * MAN, 10000 * MAN, 50000 * MAN]]
    check("earnedDeduction 6 brackets/cap", r["earned"] == exp_earned, (r["earned"], exp_earned))
    check("earnedDeduction cap 2,000만", r["earned"][-1] == 2000 * MAN, r["earned"][-1])
    exp_tax = [py_tax(b) for b in [1400 * MAN, 5000 * MAN, 8800 * MAN, 15000 * MAN, 30000 * MAN]]
    check("taxBracket 5 thresholds", r["taxBracket"] == exp_tax, (r["taxBracket"], exp_tax))
    check("taxBracket 1,400만 = 84만", r["taxBracket"][0] == 840000, r["taxBracket"][0])
    exp_labor = [py_labor(a, b) for a, b in [(100 * MAN, 3000 * MAN), (500 * MAN, 3300 * MAN), (500 * MAN, 4000 * MAN), (500 * MAN, 5000 * MAN), (900 * MAN, 7000 * MAN), (1200 * MAN, 8000 * MAN), (2500 * MAN, 12000 * MAN), (3000 * MAN, 13000 * MAN)]]
    check("laborTaxCredit 8 cases (cap/floor)", r["labor"] == exp_labor, (r["labor"], exp_labor))
    check("laborTaxCredit 4,000만 cap 68.4만", r["labor"][2] == 684000, r["labor"][2])
    check("laborTaxCredit 7,000만 floor 66만", r["labor"][4] == 660000, r["labor"][4])
    check("laborTaxCredit 1.3억 floor 20만", r["labor"][7] == 200000, r["labor"][7])
    exp_child = [py_child(n) for n in [0, 1, 2, 3, 4]]
    check("childCredit 0..4", r["child"] == exp_child, (r["child"], exp_child))
    # NTS example
    check("card NTS example eligible 635만", r["cardNTS"][0]["eligible"] == 6350000, r["cardNTS"][0]["eligible"])
    check("card NTS example 530/580/630만", [x["totalDed"] for x in r["cardNTS"]] == [5300000, 5800000, 6300000], [x["totalDed"] for x in r["cardNTS"]])
    check("card at threshold exactly → 0", r["cardExact"]["totalDed"] == 0, r["cardExact"])
    check("card over threshold 100만 → 15만", r["cardOver"]["totalDed"] == 150000, r["cardOver"])
    check("card culture ineligible over 7천만", r["cardCultureOver70"]["totalDed"] == 0, r["cardCultureOver70"])
    check("card culture 30% under 7천만", r["cardCulture"]["totalDed"] == 600000, r["cardCulture"])
    # special
    check("pension+IRP cap 900만 @15% = 135만", r["spPension50"]["pension"] == 1350000, r["spPension50"]["pension"])
    check("pension+IRP @12% (gross 6,000만) = 108만", r["spPension60"]["pension"] == 1080000, r["spPension60"]["pension"])
    check("rent 17% (≤5,500만) cap 1,000만 = 170만", r["spRent50"]["rent"] == 1700000, r["spRent50"]["rent"])
    check("rent 15% (5,500~8,000만) = 150만", r["spRent60"]["rent"] == 1500000, r["spRent60"]["rent"])
    check("rent 0 (gross 8,500만)", r["spRent85"]["rent"] == 0, r["spRent85"]["rent"])
    check("medical 3% threshold → 22.5만", r["spMed"]["medical"] == 225000, r["spMed"]["medical"])
    check("medical 7,000만 cap", r["spMedBig"]["medical"] == int((70000000 - 1500000) * 0.15), r["spMedBig"]["medical"])
    check("donation 15% / 30%", (r["spDon10"]["donation"], r["spDon20"]["donation"]) == (1500000, 4500000), (r["spDon10"]["donation"], r["spDon20"]["donation"]))
    check("hometown 10만 100%/20만 44%/100만", (r["spHome1"]["hometown"], r["spHome2"]["hometown"], r["spHome3"]["hometown"]) == (90909, 130909, 250909), (r["spHome1"]["hometown"], r["spHome2"]["hometown"], r["spHome3"]["hometown"]))
    check("standard credit 13만 when special<13만", r["spZero"]["applied"] == 130000 and r["spZero"]["usingStandard"] is True, r["spZero"])
    # 2027 rent preview (news example: gross 6,000만, 33세, 월 120만 → 150만 vs 238만, +88만)
    y = r["rentY"]
    check("rent2027 youth: 150만 → 238만 (+88만)", (y[0]["y2026"]["credit"], y[0]["y2027"]["credit"], y[0]["diff"]) == (1500000, 2380000, 880000), y[0])
    check("rent2027 non-youth 6,000만: 150만 → 210만", (y[1]["y2026"]["credit"], y[1]["y2027"]["credit"]) == (1500000, 2100000), y[1])
    check("rent2027 below 5,500만 both 17%", (y[2]["y2026"]["credit"], y[2]["y2027"]["credit"]) == (1360000, 1360000), y[2])
    check("rent2027 over 8,000만 → 0", (y[3]["y2026"]["credit"], y[3]["y2027"]["credit"]) == (0, 0), y[3])

    # calcAll vs python on 3 cases
    cases = [
        {"gross": 50000000},
        {"gross": 52000000, "spouse": 1, "dependents": 1, "children": 2, "teens": 1, "seniors": 1,
         "credit": 11000000, "check": 6000000, "traditional": 800000, "transit": 600000, "culture": 400000,
         "pension": 3000000, "irp": 2000000, "rent": 8400000, "medical": 1800000, "hometown": 100000},
        {"gross": 120000000, "children": 1, "teens": 1, "credit": 30000000, "check": 10000000,
         "traditional": 3000000, "transit": 1000000, "culture": 0, "pension": 6000000, "irp": 3000000,
         "rent": 0, "medical": 5000000, "donation": 3000000, "prepaid": 8000000, "prepaidGiven": True},
        {"gross": 38000000, "children": 1, "teens": 0, "credit": 5000000, "check": 3000000, "rent": 6000000,
         "medical": 1000000, "hometown": 200000},
    ]
    for i, c in enumerate(cases):
        got = page.evaluate("(x) => window.YT2027.calcAll(x)", c)
        exp = py_calc(c)
        ok = (got["finalTax"] == exp["finalTax"] and got["refund"] == exp["refund"]
              and got["determined"] == exp["determined"]
              and got["calculated"] == exp["calculated"] and got["taxBase"] == exp["taxBase"]
              and got["card"]["totalDed"] == exp["card"]["totalDed"]
              and got["prepaid"]["total"] == exp["prepaidTotal"])
        check("calcAll case %d matches Python reference" % (i + 1), ok,
              {"got": {k: got[k] for k in ["taxBase", "calculated", "finalTax", "refund"]}, "exp": exp})
        check("calcAll case %d refund = prepaid - final" % (i + 1), got["refund"] == got["prepaid"]["total"] - got["finalTax"], got)


def run_pass1(browser, base):
    print("\n=== PASS 1 — Mobile 390x844 ===")
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True,
                              permissions=["clipboard-read", "clipboard-write"])
    page = ctx.new_page()
    probe = PageProbe(page, base)
    page.goto(base, wait_until="load")
    page.wait_for_timeout(300)

    check("title contains 2026 귀속 연말정산", "2026 귀속 연말정산" in page.title(), page.title())
    check("hero h1 visible", page.is_visible(".hero h1"), "hero")
    check("4 tabs rendered", page.locator(".tab").count() == 4, page.locator(".tab").count())

    lay = page.evaluate(LAYOUT_JS)
    check("initial overflow 0 @390", lay["overflow"] <= 0 and lay["count"] == 0, lay)

    unit_tests(page)

    # ---- gross input ----
    page.fill("#in-gross", "5000")
    page.wait_for_timeout(150)
    check("gross 5000 → 50,000,000원 hint", page.inner_text("#gross-won") == "50,000,000원", page.inner_text("#gross-won"))
    r5000 = page.evaluate("() => window.YT2027.calcAll({gross:50000000})")
    check("UI result for gross 5000 matches calcAll", page.inner_text("#b-final") == won(r5000["finalTax"]), (page.inner_text("#b-final"), won(r5000["finalTax"])))
    check("quick chip 5,000 highlighted", "on" in (page.get_attribute('.qbtn[data-gross="5000"]', "class") or ""), "chip")

    # prepaid given
    page.fill("#in-prepaid", "300")
    page.wait_for_timeout(120)
    exp_pp = page.evaluate("() => window.YT2027.calcAll({gross:50000000, prepaid:3000000, prepaidGiven:true})")
    check("prepaid input 300만 → refund = prepaid+local − final",
          page.inner_text("#b-refund").replace("+", "") == won(abs(exp_pp["refund"])), (page.inner_text("#b-refund"), exp_pp["refund"]))
    page.fill("#in-prepaid", "")
    page.wait_for_timeout(120)

    # ---- steppers ----
    page.click('[data-step="spouse"][data-delta="1"]')
    page.click('[data-step="children"][data-delta="1"]')
    page.click('[data-step="children"][data-delta="1"]')
    page.wait_for_timeout(120)
    check("stepper spouse=1 children=2", page.inner_text("#out-spouse") == "1" and page.inner_text("#out-children") == "2",
          (page.inner_text("#out-spouse"), page.inner_text("#out-children")))
    check("teens + enabled after children=2", page.is_enabled('[data-step="teens"][data-delta="1"]'), "teens +")
    page.click('[data-step="teens"][data-delta="1"]')
    page.click('[data-step="teens"][data-delta="1"]')
    page.wait_for_timeout(100)
    check("teens capped at children", page.inner_text("#out-teens") == "2", page.inner_text("#out-teens"))
    check("teens + disabled at max", page.is_disabled('[data-step="teens"][data-delta="1"]'), "teens + max")
    check("spouse + disabled at max (1)", page.is_disabled('[data-step="spouse"][data-delta="1"]'), "spouse + max")
    check("spouse stays 1", page.inner_text("#out-spouse") == "1", page.inner_text("#out-spouse"))

    # ---- fill example + compare with python ----
    page.click("#fillExample")
    page.wait_for_timeout(200)
    check("example gross 4,800", page.input_value("#in-gross") == "4,800", page.input_value("#in-gross"))
    ex_state = {"gross": 48000000, "spouse": 1, "children": 1, "teens": 0, "credit": 8000000, "check": 4000000,
                "traditional": 400000, "transit": 300000, "culture": 200000, "pension": 2000000, "irp": 1000000,
                "rent": 4800000, "medical": 1000000, "hometown": 100000}
    exp_ex = py_calc(ex_state)
    check("example final tax matches Python ref", page.inner_text("#b-final") == won(exp_ex["finalTax"]), (page.inner_text("#b-final"), won(exp_ex["finalTax"])))
    check("example refund matches Python ref", page.inner_text("#b-refund").replace("+", "") == won(abs(exp_ex["refund"])), (page.inner_text("#b-refund"), won(exp_ex["refund"])))
    check("example final > 0 (determined tax non-zero)", exp_ex["finalTax"] > 0, exp_ex["finalTax"])

    lay = page.evaluate(LAYOUT_JS)
    check("overflow 0 after example @390", lay["overflow"] <= 0 and lay["count"] == 0, lay)

    # ---- copy result ----
    page.click("#copyResult")
    page.wait_for_timeout(350)
    clip = page.evaluate("() => navigator.clipboard.readText().catch(() => '')")
    check("copy result → clipboard has report", ("2026년 귀속" in clip) and ("예상 환급액" in clip) and ("도구: https://" in clip), clip[:120])
    check("toast visible after copy", "결과를 복사" in page.inner_text("#toast"), page.inner_text("#toast"))

    # ---- persistence ----
    before = page.inner_text("#b-refund")
    page.reload(wait_until="load")
    page.wait_for_timeout(300)
    check("reload restores input (4,800)", page.input_value("#in-gross") == "4,800", page.input_value("#in-gross"))
    check("reload restores result", page.inner_text("#b-refund") == before, (page.inner_text("#b-refund"), before))
    st = page.evaluate("() => Object.keys(localStorage).filter(k => k.startsWith('yearend-tax-2027'))")
    check("localStorage holds state key", STORAGE_KEY in st, st)

    # ---- cards tab ----
    page.click('.tab[data-panel="cards"]')
    page.wait_for_timeout(200)
    check("cards panel visible", page.is_visible("#panel-cards") and page.is_hidden("#panel-calc"), "cards")
    check("cards tab aria-selected", page.get_attribute('.tab[data-panel="cards"]', "aria-selected") == "true")
    check("my diagnosis threshold = 12,000,000원", page.inner_text("#dg-threshold") == "12,000,000원", page.inner_text("#dg-threshold"))
    allc = page.inner_text("#gp-allcredit"); gold = page.inner_text("#gp-golden")
    # gross 4,800만 → threshold 1,200만; cardSpend 1,600만: all-credit 60만, golden 120만 (children=1 → base limit 350만 not binding)
    check("golden ratio: all-credit 600,000원", allc == "600,000원", allc)
    check("golden ratio: golden 1,200,000원", gold == "1,200,000원", gold)
    check("golden ratio diff text +600,000", "600,000원 더" in page.inner_text("#gp-diff"), page.inner_text("#gp-diff"))
    page.fill("#in-cardspend", "2400")
    page.wait_for_timeout(150)
    check("cardspend 2,400 updates ratio", page.inner_text("#cardspend-ratio") == "50%", page.inner_text("#cardspend-ratio"))
    lay = page.evaluate(LAYOUT_JS)
    check("overflow 0 on cards tab @390", lay["overflow"] <= 0 and lay["count"] == 0, lay)
    page.screenshot(path=os.path.join(SHOT_DIR, "05_mobile_cards.png"), full_page=False)

    # ---- rev tab ----
    page.click('.tab[data-panel="rev"]')
    page.wait_for_timeout(200)
    check("rev panel visible", page.is_visible("#panel-rev") and page.is_hidden("#panel-cards"), "rev")
    check("rev has 2027 1,400만 / 300만 / 17% text",
          all(x in page.inner_text("#panel-rev") for x in ["1,400만 원", "300만 원", "17%"]), "rev text")
    # set rent2 1200 & youth, first make gross 6000: go calc tab, set gross 6000
    page.click('.tab[data-panel="calc"]')
    page.wait_for_timeout(120)
    page.fill("#in-gross", "6000")
    page.wait_for_timeout(120)
    page.click('.tab[data-panel="rev"]')
    page.wait_for_timeout(150)
    page.fill("#in-rent2", "1200")
    page.wait_for_timeout(150)
    check("rent preview non-youth 6,000만: 150만 / 180만", (page.inner_text("#rp-2026") == "1,500,000원" and page.inner_text("#rp-2027") == "1,800,000원"),
          (page.inner_text("#rp-2026"), page.inner_text("#rp-2027")))
    page.click('[data-seg="youth"][data-val="1"]')
    page.wait_for_timeout(150)
    check("rent preview youth: 2027 = 2,040,000원", page.inner_text("#rp-2027") == "2,040,000원", page.inner_text("#rp-2027"))
    check("rent preview youth diff text", "540,000원" in page.inner_text("#rp-diff"), page.inner_text("#rp-diff"))
    lay = page.evaluate(LAYOUT_JS)
    check("overflow 0 on rev tab @390", lay["overflow"] <= 0 and lay["count"] == 0, lay)
    page.screenshot(path=os.path.join(SHOT_DIR, "06_mobile_rev2027.png"), full_page=False)

    # ---- guide tab ----
    page.click('.tab[data-panel="guide"]')
    page.wait_for_timeout(200)
    check("guide panel visible", page.is_visible("#panel-guide") and page.is_hidden("#panel-rev"), "guide")
    check("guide has 5 FAQ items", page.locator("#panel-guide details.faq").count() == 5, page.locator("#panel-guide details.faq").count())
    check("disclaimer visible", "세무·법률 자문이 아닙니다" in page.inner_text("#panel-guide"), "disclaimer")
    lay = page.evaluate(LAYOUT_JS)
    check("overflow 0 on guide tab @390", lay["overflow"] <= 0 and lay["count"] == 0, lay)
    page.screenshot(path=os.path.join(SHOT_DIR, "07_mobile_guide.png"), full_page=False)

    # wipeAll
    page.click("#wipeAll")
    page.wait_for_timeout(200)
    st = page.evaluate("() => Object.keys(localStorage).filter(k => k.startsWith('yearend-tax-2027:v1'))")
    check("wipeAll removes state key", len(st) == 0, st)
    page.click('.tab[data-panel="calc"]')
    page.wait_for_timeout(150)
    check("after wipeAll gross empty", page.input_value("#in-gross") == "", page.input_value("#in-gross"))
    check("after wipeAll refund 0원", page.inner_text("#rcAmount") == "0원", page.inner_text("#rcAmount"))

    # ---- reset (no reload) ----
    page.click("#fillExample")
    page.wait_for_timeout(150)
    page.click("#resetBtn")
    page.wait_for_timeout(150)
    check("reset clears example", page.input_value("#in-gross") == "" and page.inner_text("#rcAmount") == "0원",
          (page.input_value("#in-gross"), page.inner_text("#rcAmount")))
    page.click("#fillExample")
    page.wait_for_timeout(200)

    # ---- theme ----
    t0 = page.get_attribute("html", "data-theme")
    page.click("#themeBtn")
    page.wait_for_timeout(200)
    t1 = page.get_attribute("html", "data-theme")
    check("theme toggles", t0 != t1 and t1 in ("light", "dark"), (t0, t1))
    page.screenshot(path=os.path.join(SHOT_DIR, "01_mobile_hero_%s.png" % t1), full_page=False)
    page.reload(wait_until="load")
    page.wait_for_timeout(300)
    check("theme persists after reload", page.get_attribute("html", "data-theme") == t1, page.get_attribute("html", "data-theme"))
    page.screenshot(path=os.path.join(SHOT_DIR, "02_mobile_calc_%s.png" % t1), full_page=False)

    # ---- console / requests / revenue ----
    ext = probe.external_requests()
    check("external requests 0 (network)", len(ext) == 0, ext[:5])
    check("console errors 0", len(probe.console_errors) == 0, probe.console_errors[:3])
    check("page errors 0", len(probe.page_errors) == 0, probe.page_errors[:3])
    check("bad responses 0", len(probe.bad_responses) == 0, probe.bad_responses[:3])
    rev = page.evaluate(REVENUE_JS)
    check("no revenue surfaces (tags/anchors/words)", rev["badTags"] == [] and rev["externalAnchors"] == [] and rev["revenueHits"] == [], rev)
    ctx.close()


def run_pass2(browser, base):
    print("\n=== PASS 2 — Desktop 1440x900 ===")
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
    page = ctx.new_page()
    probe = PageProbe(page, base)
    page.goto(base, wait_until="load")
    page.wait_for_timeout(300)
    page.click("#fillExample")
    page.wait_for_timeout(300)
    lay = page.evaluate(LAYOUT_JS)
    check("desktop overflow 0 @1440", lay["overflow"] <= 0 and lay["count"] == 0, lay)
    cols = page.evaluate("() => getComputedStyle(document.querySelector('.calc-grid')).gridTemplateColumns")
    check("desktop two-column calc grid", len(cols.split(" ")) == 2, cols)
    check("desktop handbar hidden", not page.is_visible(".handbar"), "handbar")
    sticky = page.evaluate("() => getComputedStyle(document.querySelector('.result-col')).position")
    check("desktop result column sticky", sticky == "sticky", sticky)
    check("desktop result amount non-zero", page.inner_text("#rcAmount") != "0원", page.inner_text("#rcAmount"))
    page.screenshot(path=os.path.join(SHOT_DIR, "10_desktop_calc.png"), full_page=False)
    page.evaluate("window.scrollTo(0, 700)")
    page.wait_for_timeout(150)
    page.screenshot(path=os.path.join(SHOT_DIR, "11_desktop_calc_scrolled.png"), full_page=False)
    for tab in ["cards", "rev", "guide"]:
        page.click('.tab[data-panel="%s"]' % tab)
        page.wait_for_timeout(200)
        lay = page.evaluate(LAYOUT_JS)
        check("desktop overflow 0 tab=%s" % tab, lay["overflow"] <= 0 and lay["count"] == 0, lay)
    page.click('.tab[data-panel="calc"]')
    page.wait_for_timeout(150)
    # dark desktop screenshot
    if page.get_attribute("html", "data-theme") != "dark":
        page.click("#themeBtn")
        page.wait_for_timeout(200)
    page.screenshot(path=os.path.join(SHOT_DIR, "12_desktop_calc_dark.png"), full_page=False)
    ext = probe.external_requests()
    check("desktop external requests 0", len(ext) == 0, ext[:5])
    check("desktop console errors 0", len(probe.console_errors) == 0, probe.console_errors[:3])
    check("desktop page errors 0", len(probe.page_errors) == 0, probe.page_errors[:3])
    check("desktop bad responses 0", len(probe.bad_responses) == 0, probe.bad_responses[:3])
    ctx.close()


def main():
    srv, base = start_server()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            run_pass1(browser, base)
            run_pass2(browser, base)
            browser.close()
    finally:
        srv.shutdown()
    passed = sum(1 for x in RESULTS if x["ok"])
    total = len(RESULTS)
    report = {"app": "yearend-tax-2027", "passed": passed, "total": total, "results": RESULTS}
    with open(os.path.join(SHOT_DIR, "verify_report.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)
    print("\nRESULT: %d / %d passed" % (passed, total))
    if passed != total:
        for x in RESULTS:
            if not x["ok"]:
                print("  FAILED:", x["name"], "::", x["detail"][:300])
        raise SystemExit(1)


if __name__ == "__main__":
    main()
