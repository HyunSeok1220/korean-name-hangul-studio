#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2-pass Playwright QA for the K-Life Free Sticker showcase page.

Pass 1 — desktop 1920x1080, Pass 2 — mobile 390x844.
Checks: 20 previews load, 20 PNG + 20 SVG downloads are valid, zero console or
HTTP errors, zero external requests, zero horizontal overflow, lightbox and
filter interactions work, one-hand bottom bar visible on mobile.

Usage:  python3 free-stickers/tools/qa_check.py [--url http://127.0.0.1:8000/free-stickers/] [--live]
"""
import argparse
import functools
import http.server
import io
import json
import os
import socketserver
import sys
import threading
import time

from PIL import Image

# Chromium's shared libraries live in the workspace-local prefix
_LIBS = ":".join([
    "/workspace/.libs/root/usr/lib/x86_64-linux-gnu",
    "/workspace/.libs/root/lib/x86_64-linux-gnu",
    os.environ.get("LD_LIBRARY_PATH", ""),
])
os.environ["LD_LIBRARY_PATH"] = _LIBS.strip(":")

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
PACK = os.path.dirname(HERE)
REPO = os.path.dirname(PACK)
OUT = "/workspace/tmp/stickerqa"
os.makedirs(OUT, exist_ok=True)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):  # silence
        pass


def serve(directory):
    handler = functools.partial(Quiet, directory=directory)
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    httpd.allow_reuse_address = True
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def run_pass(pw, name, url, viewport, is_mobile):
    result = {"pass": name, "viewport": viewport, "url": url, "errors": [], "checks": {}}
    browser = pw.chromium.launch()
    ctx = browser.new_context(viewport=viewport, device_scale_factor=1,
                              is_mobile=is_mobile, has_touch=is_mobile,
                              accept_downloads=True)
    page = ctx.new_page()
    console_errors, page_errors, bad_resp, requests = [], [], [], []
    page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: page_errors.append(str(e)))
    page.on("response", lambda r: bad_resp.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    page.on("request", lambda r: requests.append(r.url))

    page.goto(url, wait_until="networkidle")
    page.wait_for_selector(".card", timeout=15000)
    # force lazy images to load
    page.evaluate("() => Promise.all(Array.from(document.images).map(i => { i.loading = 'eager'; return i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; }); }))")
    page.wait_for_timeout(400)

    cards = page.locator(".card")
    result["checks"]["cards"] = cards.count()
    imgs = page.evaluate("() => Array.from(document.querySelectorAll('.card .board img')).map(i => ({src: i.getAttribute('src'), w: i.naturalWidth, h: i.naturalHeight, complete: i.complete}))")
    result["checks"]["previews_loaded"] = sum(1 for i in imgs if i["w"] > 0 and i["complete"])
    result["checks"]["previews_bad"] = [i["src"] for i in imgs if i["w"] == 0 or not i["complete"]]

    svg_links = page.evaluate("() => Array.from(document.querySelectorAll('.card .dl-row a')).length")
    result["checks"]["download_links"] = svg_links

    # overflow check
    ov = page.evaluate("() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth, bw: document.body.scrollWidth})")
    result["checks"]["overflow"] = ov
    result["checks"]["no_horizontal_overflow"] = ov["sw"] <= ov["iw"] + 1

    # validate every PNG + SVG url (through the page context → same http path the user gets)
    asset_report = page.evaluate("""async () => {
      const out = [];
      for (const it of window.STICKERS) {
        for (const kind of ['png','svg']) {
          try {
            const r = await fetch(it[kind]);
            const buf = await r.arrayBuffer();
            out.push({slug: it.slug, kind, status: r.status, bytes: buf.byteLength,
                      type: r.headers.get('content-type')});
          } catch (e) { out.push({slug: it.slug, kind, status: 0, bytes: 0, err: String(e)}); }
        }
      }
      const z = await fetch('assets/k-life-free-stickers-20.zip');
      const zb = await z.arrayBuffer();
      out.push({slug: 'zip', kind: 'zip', status: z.status, bytes: zb.byteLength});
      return out;
    }""")
    result["checks"]["assets_checked"] = len(asset_report)
    result["checks"]["assets_failed"] = [a for a in asset_report if a["status"] != 200 or a["bytes"] < 200]
    pngs = [a for a in asset_report if a["kind"] == "png"]
    svgs = [a for a in asset_report if a["kind"] == "svg"]
    result["checks"]["png_count"] = len(pngs)
    result["checks"]["svg_count"] = len(svgs)
    result["checks"]["png_min_bytes"] = min(a["bytes"] for a in pngs)
    result["checks"]["svg_max_kb"] = round(max(a["bytes"] for a in svgs) / 1024, 1)

    # actual browser download (PNG + SVG) for the first card
    first_png = cards.nth(0).locator(".dl.png")
    with page.expect_download() as dl_info:
        first_png.click()
    dl = dl_info.value
    p = dl.path()
    im = Image.open(p)
    result["checks"]["download_png"] = {"name": dl.suggested_filename, "size": im.size, "mode": im.mode,
                                        "dpi": im.info.get("dpi")}
    first_svg = cards.nth(0).locator(".dl:not(.png)")
    with page.expect_download() as dl_info2:
        first_svg.click()
    dl2 = dl_info2.value
    head = open(dl2.path(), "rb").read(200).decode("utf-8", "replace")
    result["checks"]["download_svg"] = {"name": dl2.suggested_filename, "starts": head[:60],
                                        "ok": head.startswith("<svg xmlns=")}

    # lightbox
    cards.nth(3).locator(".board").click()
    page.wait_for_timeout(250)
    result["checks"]["lightbox_open"] = page.evaluate("() => document.getElementById('lightbox').open")
    result["checks"]["lightbox_img_loaded"] = page.evaluate("() => { const i = document.getElementById('lbImg'); return i.complete && i.naturalWidth > 0; }")
    page.screenshot(path=os.path.join(OUT, f"{name}-lightbox.png"))
    page.locator("#lbClose").click()
    page.wait_for_timeout(150)
    result["checks"]["lightbox_closed"] = not page.evaluate("() => document.getElementById('lightbox').open")

    # filter chip
    result["checks"]["cat_counts"] = page.evaluate("() => { const o = {}; window.STICKERS.forEach(it => o[it.cat] = (o[it.cat]||0)+1); return o; }")
    page.locator('.chip[data-cat="korean"]').click()
    page.wait_for_timeout(150)
    result["checks"]["filter_korean_cards"] = page.locator(".card").count()
    page.locator('.chip[data-cat="all"]').click()
    page.wait_for_timeout(150)
    result["checks"]["filter_all_cards"] = page.locator(".card").count()

    # background toggle
    page.locator("#boardToggle").click()
    result["checks"]["checker_off"] = page.evaluate("() => document.querySelector('.card .board').classList.contains('checker')") is False
    page.locator("#boardToggle").click()

    if is_mobile:
        hb = page.locator(".handbar").bounding_box()
        result["checks"]["handbar_visible"] = bool(hb and hb["height"] > 40 and page.locator(".handbar").is_visible())
        result["checks"]["handbar_height"] = round(hb["height"], 1) if hb else None
        result["checks"]["handbar_covers_content"] = page.evaluate("() => { const c = document.querySelector('.card'); const r = c.getBoundingClientRect(); return r.width > 100; }")
        result["checks"]["grid_columns_mobile"] = page.evaluate("() => getComputedStyle(document.getElementById('grid')).gridTemplateColumns.split(' ').length")

    # external requests must be zero
    host = url.split("/")[2]
    ext = [u for u in requests if not u.startswith("http") or host not in u]
    result["checks"]["external_requests"] = ext
    result["checks"]["console_errors"] = console_errors
    result["checks"]["page_errors"] = page_errors
    result["checks"]["bad_responses"] = bad_resp
    result["checks"]["request_count"] = len(requests)

    page.evaluate("() => window.scrollTo(0, 0)")
    page.wait_for_timeout(200)
    page.screenshot(path=os.path.join(OUT, f"{name}-top.png"))
    page.screenshot(path=os.path.join(OUT, f"{name}-full.png"), full_page=True)
    browser.close()
    return result


def evaluate(res):
    c = res["checks"]
    fails = []
    if c["cards"] != 20: fails.append(f"cards {c['cards']} != 20")
    if c["previews_loaded"] != 20: fails.append(f"previews loaded {c['previews_loaded']} != 20 {c['previews_bad']}")
    if c["download_links"] != 40: fails.append(f"download links {c['download_links']} != 40")
    if not c["no_horizontal_overflow"]: fails.append(f"horizontal overflow {c['overflow']}")
    if c["png_count"] != 20 or c["svg_count"] != 20: fails.append("asset count != 20/20")
    if c["assets_failed"]: fails.append(f"assets failed: {c['assets_failed'][:3]}")
    if list(c["download_png"]["size"]) != [1024, 1024] or c["download_png"]["mode"] != "RGBA": fails.append(f"png not 1024 RGBA: {c['download_png']}")
    if not c["download_svg"]["ok"]: fails.append("svg download invalid")
    if not c["lightbox_open"] or not c["lightbox_img_loaded"] or not c["lightbox_closed"]: fails.append("lightbox issue")
    exp = c.get("cat_counts", {}).get("korean", 0)
    if exp == 0 or c["filter_korean_cards"] != exp: fails.append(f"korean filter {c['filter_korean_cards']} != {exp}")
    if c["filter_all_cards"] != 20: fails.append("filter all != 20")
    if not c["checker_off"]: fails.append("checker toggle")
    if c["console_errors"] or c["page_errors"] or c["bad_responses"]: fails.append(f"errors {c['console_errors'][:2]} {c['page_errors'][:2]} {c['bad_responses'][:2]}")
    if c["external_requests"]: fails.append(f"external requests {c['external_requests'][:3]}")
    if res["viewport"]["width"] <= 400 and not c.get("handbar_visible"): fails.append("handbar not visible on mobile")
    if c.get("grid_columns_mobile") == 5: fails.append("mobile still 5 columns")
    return fails


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", default=None)
    ap.add_argument("--live", action="store_true")
    ap.add_argument("--json-out", default=os.path.join(OUT, "qa_report.json"))
    args = ap.parse_args()

    httpd = None
    if args.url:
        url = args.url
    else:
        httpd, port = serve(REPO)
        url = f"http://127.0.0.1:{port}/free-stickers/"
    print("target:", url)
    reports = []
    with sync_playwright() as pw:
        r1 = run_pass(pw, "pass1-desktop", url, {"width": 1920, "height": 1080}, False)
        reports.append(r1)
        r2 = run_pass(pw, "pass2-mobile", url, {"width": 390, "height": 844}, True)
        reports.append(r2)
    if httpd:
        httpd.shutdown()

    ok = True
    for r in reports:
        fails = evaluate(r)
        r["failures"] = fails
        print(f"\n== {r['pass']} {r['viewport']} ==")
        c = r["checks"]
        print(f"  cards={c['cards']} previews_loaded={c['previews_loaded']} links={c['download_links']} "
              f"png={c['png_count']} svg={c['svg_count']} overflow={c['overflow']} "
              f"external={len(c['external_requests'])} console_err={len(c['console_errors'])} bad_http={len(c['bad_responses'])}")
        print(f"  png download: {c['download_png']}  svg ok={c['download_svg']['ok']}")
        print(f"  lightbox={c['lightbox_open']}/{c['lightbox_img_loaded']}/{c['lightbox_closed']} "
              f"filter korean={c['filter_korean_cards']} all={c['filter_all_cards']} checker_off={c['checker_off']}")
        if "handbar_visible" in c:
            print(f"  handbar visible={c['handbar_visible']} h={c['handbar_height']} mobile cols={c.get('grid_columns_mobile')}")
        print("  RESULT:", "PASS" if not fails else "FAIL " + "; ".join(fails))
        if fails:
            ok = False
    with open(args.json_out, "w", encoding="utf-8") as f:
        json.dump(reports, f, ensure_ascii=False, indent=1)
    print("\nreport:", args.json_out)
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
