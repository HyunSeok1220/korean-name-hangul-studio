#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""K-Life Free Sticker & Icon Pack (20 items) — original vector generator.

Every illustration is built from scratch in code (closed, filled shapes only:
no strokes, no gradients, no filters, no clipping masks, no external assets,
no text). That keeps the pack 100% copyright-clean and within MiriCanvas
DesignHub SVG element guidance (<150KB, <=5 colours, presentation attributes).

Outputs
  assets/svg/<slug>.svg   512x512 viewBox, filled shapes only
  assets/png/<slug>.png   1024x1024 RGBA transparent, 120 dpi
  assets/thumb/<slug>.png 384x384 RGBA transparent
  assets/stickers.js + assets/stickers.json  (catalogue for the showcase page)
  assets/k-life-free-stickers-20.zip         (full one-tap pack)

Run:  python3 free-stickers/tools/build_stickers.py
"""
from __future__ import annotations

import io
import json
import math
import os
import re
import sys
import zipfile

from PIL import Image
import resvg_py

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)                       # .../free-stickers
SVG_DIR = os.path.join(ROOT, "assets", "svg")
PNG_DIR = os.path.join(ROOT, "assets", "png")
THUMB_DIR = os.path.join(ROOT, "assets", "thumb")

# ---------------------------------------------------------------- palette ---
INK = "#1F3A32"      # deep forest outline
CREAM = "#FFF6E8"    # warm die-cut border (never pure #FFFFFF)
TERRA = "#D2603A"
TERRA_D = "#B4552E"
GOLD = "#F4B860"
GOLD_D = "#E0A445"
PEACH = "#F6D3B4"
PINK = "#EFA9A0"
SAGE = "#86A98F"
TEAL = "#6FA6A0"
CELADON = "#CFE0D2"
GLASS = "#DCEBE0"
BROWN = "#A86C3A"
BREAD = "#E2A961"
COFFEE = "#6E4326"
PAPER = "#FDF4E1"
LINE = "#D9CDB5"
NAVY = "#3F6273"
PERSIMMON = "#EE8A3C"
PEARL = "#AFD3CB"
TAPE = "#F4E2BF"
SYRUP = "#8E5028"
DALGONA = "#E7B45A"
DALGONA_D = "#B97D36"
TEA = "#F2B94B"

KO_KO = 1.045      # outline scale around shape centre
KO_BD = 1.095      # die-cut border scale


# --------------------------------------------------------------- geometry ---
def circle(cx, cy, r):
    return (f"M{cx - r:.1f} {cy:.1f} A{r:.1f} {r:.1f} 0 1 0 {cx + r:.1f} {cy:.1f} "
            f"A{r:.1f} {r:.1f} 0 1 0 {cx - r:.1f} {cy:.1f} Z")


def ellipse(cx, cy, rx, ry):
    return (f"M{cx - rx:.1f} {cy:.1f} A{rx:.1f} {ry:.1f} 0 1 0 {cx + rx:.1f} {cy:.1f} "
            f"A{rx:.1f} {ry:.1f} 0 1 0 {cx - rx:.1f} {cy:.1f} Z")


def rrect(x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    return (f"M{x + r:.1f} {y:.1f} H{x + w - r:.1f} Q{x + w:.1f} {y:.1f} {x + w:.1f} {y + r:.1f} "
            f"V{y + h - r:.1f} Q{x + w:.1f} {y + h:.1f} {x + w - r:.1f} {y + h:.1f} "
            f"H{x + r:.1f} Q{x:.1f} {y + h:.1f} {x:.1f} {y + h - r:.1f} "
            f"V{y + r:.1f} Q{x:.1f} {y:.1f} {x + r:.1f} {y:.1f} Z")


def _fmt(v):
    return f"{v:.1f}".rstrip("0").rstrip(".") if isinstance(v, float) else str(v)


def heart(cx, cy, s):
    """Heart centred on (cx, cy); s = half-width in px."""
    pts = [(0, 0.62), (-0.52, 0.28), (-0.86, 0.02), (-0.86, -0.30), (-0.86, -0.56),
           (-0.66, -0.72), (-0.42, -0.72), (-0.24, -0.72), (-0.08, -0.62), (0, -0.48),
           (0.08, -0.62), (0.24, -0.72), (0.42, -0.72), (0.66, -0.72), (0.86, -0.56),
           (0.86, -0.30), (0.86, 0.02), (0.52, 0.28), (0, 0.62)]
    def p(x, y):
        return f"{cx + x * s:.1f} {cy + y * s:.1f}"
    return (f"M{p(*pts[0])} C{p(*pts[1])} {p(*pts[2])} {p(*pts[3])} "
            f"C{p(*pts[4])} {p(*pts[5])} {p(*pts[6])} "
            f"C{p(*pts[7])} {p(*pts[8])} {p(*pts[9])} "
            f"C{p(*pts[10])} {p(*pts[11])} {p(*pts[12])} "
            f"C{p(*pts[13])} {p(*pts[14])} {p(*pts[15])} "
            f"C{p(*pts[16])} {p(*pts[17])} {p(*pts[18])} Z")


def sparkle(cx, cy, R, k=0.17):
    """4-point concave star."""
    r = R * k
    return (f"M{cx:.1f} {cy - R:.1f} Q{cx + r:.1f} {cy - r:.1f} {cx + R:.1f} {cy:.1f} "
            f"Q{cx + r:.1f} {cy + r:.1f} {cx:.1f} {cy + R:.1f} "
            f"Q{cx - r:.1f} {cy + r:.1f} {cx - R:.1f} {cy:.1f} "
            f"Q{cx - r:.1f} {cy - r:.1f} {cx:.1f} {cy - R:.1f} Z")


def _rot(px, py, cx, cy, deg):
    a = math.radians(deg)
    dx, dy = px - cx, py - cy
    return cx + dx * math.cos(a) - dy * math.sin(a), cy + dx * math.sin(a) + dy * math.cos(a)


def leaf(cx, cy, length, width, deg):
    """A pointed leaf whose stem sits at (cx, cy), growing along -Y then rotated."""
    tip = (cx, cy - length)
    c1, c2 = (cx - width, cy - length * 0.32), (cx - width * 0.72, cy - length * 0.82)
    c3, c4 = (cx + width * 0.72, cy - length * 0.82), (cx + width, cy - length * 0.32)
    pts = [_rot(*p, cx, cy, deg) for p in (tip, c1, c2, c3, c4)]
    return (f"M{cx:.1f} {cy:.1f} C{pts[1][0]:.1f} {pts[1][1]:.1f} {pts[2][0]:.1f} {pts[2][1]:.1f} {pts[0][0]:.1f} {pts[0][1]:.1f} "
            f"C{pts[3][0]:.1f} {pts[3][1]:.1f} {pts[4][0]:.1f} {pts[4][1]:.1f} {cx:.1f} {cy:.1f} Z")


def petal(cx, cy, dist, rx, ry, deg):
    """Petals arranged around (cx, cy): ellipse pushed outward along -Y, rotated by deg."""
    ox, oy = _rot(cx, cy - dist, cx, cy, deg)
    return f'<ellipse cx="{ox:.1f}" cy="{oy:.1f}" rx="{rx}" ry="{ry}" transform="rotate({deg} {ox:.1f} {oy:.1f})"{{}}/>'


def zigzag_strip(x0, x1, y0, y1, steps=6, amp=12):
    left, right = [], []
    for i in range(steps + 1):
        y = y0 + (y1 - y0) * i / steps
        dx = amp if i % 2 == 0 else -amp * 0.35
        left.append((x0 + dx, y))
        right.append((x1 - dx, y))
    pts = left + right[::-1]
    return "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + " Z"


_TOK = re.compile(r"[MLCQHVAZ]|-?\d*\.?\d+")


def bbox(d):
    """Bounding box of a path built from absolute M/L/C/Q/H/V/A/Z commands."""
    # ellipse-style path from circle()/ellipse(): M x0 y0 A rx ry ... x1 y1 A ... -> exact box
    if d.count("A") == 2 and "C" not in d and "Q" not in d and "H" not in d and "V" not in d:
        nums = [float(v) for v in re.findall(r"-?\d*\.?\d+", d)]
        x0, y0, rx, ry, x1 = nums[0], nums[1], nums[2], nums[3], nums[7]
        return x0, y0 - ry, x1, y0 + ry
    toks = _TOK.findall(d)
    i, xs, ys = 0, [], []
    cmd = None
    cx = cy = 0.0
    while i < len(toks):
        if toks[i].isalpha():
            cmd = toks[i]
            i += 1
            if cmd == "Z":
                continue
        if cmd == "M" or cmd == "L":
            cx, cy = float(toks[i]), float(toks[i + 1]); i += 2
            xs.append(cx); ys.append(cy)
            if cmd == "M":
                cmd = "L"
        elif cmd == "C":
            xs += [float(toks[i]), float(toks[i + 2]), float(toks[i + 4])]
            ys += [float(toks[i + 1]), float(toks[i + 3]), float(toks[i + 5])]
            cx, cy = float(toks[i + 4]), float(toks[i + 5]); i += 6
        elif cmd == "Q":
            xs += [float(toks[i]), float(toks[i + 2])]
            ys += [float(toks[i + 1]), float(toks[i + 3])]
            cx, cy = float(toks[i + 2]), float(toks[i + 3]); i += 4
        elif cmd == "H":
            cx = float(toks[i]); i += 1
            xs.append(cx); ys.append(cy)
        elif cmd == "V":
            cy = float(toks[i]); i += 1
            xs.append(cx); ys.append(cy)
        elif cmd == "A":
            rx, ry = float(toks[i]), float(toks[i + 1])
            nx, ny = float(toks[i + 5]), float(toks[i + 6]); i += 7
            mx, my = (cx + nx) / 2, (cy + ny) / 2
            xs += [cx, nx, mx - rx, mx + rx]
            ys += [cy, ny, my - ry, my + ry]
            cx, cy = nx, ny
        else:
            raise ValueError(f"unsupported path command {cmd!r}")
    return min(xs), min(ys), max(xs), max(ys)


T_OUT = 8.0       # ink outline thickness (512 grid)
T_BORDER = 18.0   # cream die-cut border thickness (512 grid)


class Art:
    """Collects filled shapes, then renders border / outline / fill passes.

    Outlines are pure fills: each shape is duplicated and pushed outward by a
    fixed thickness on every side (per-axis scale computed from the shape's
    own bounding box), so no stroke / filter / gradient is needed anywhere.
    """

    def __init__(self, num, slug, ko, en, cat, note):
        self.num, self.slug, self.ko, self.en, self.cat, self.note = num, slug, ko, en, cat, note
        self.items = []      # (d, fill, kind, extra, xform, box)
        self.colors = []

    # kind: 'body' = border + outline + fill, 'out' = outline + fill, 'flat' = fill only
    # xform: transform applied to ALL passes (rotation etc.)   extra: fill pass only
    def add(self, d, fill, center, kind="body", extra="", ko=None, kb=None, xform=None):
        x0, y0, x1, y1 = bbox(d)
        self.items.append((d, fill, kind, extra, xform, (x0, y0, x1, y1)))
        if fill not in self.colors:
            self.colors.append(fill)

    @staticmethod
    def _grow(box, t):
        x0, y0, x1, y1 = box
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        hw, hh = max((x1 - x0) / 2, 0.5), max((y1 - y0) / 2, 0.5)
        kx, ky = 1 + t / hw, 1 + t / hh
        return f"translate({cx:.2f} {cy:.2f}) scale({kx:.4f} {ky:.4f}) translate({-cx:.2f} {-cy:.2f})"

    def svg(self):
        parts = [f'<g id="{self.slug}">']

        def emit(d, fill, attrs, xform=None):
            o = f'<g transform="{xform}">' if xform else ''
            c = '</g>' if xform else ''
            parts.append(f'{o}<path d="{d}" fill="{fill}"{attrs}/>{c}')

        # pass 1 : cream die-cut border (behind everything)
        for d, fill, kind, extra, xform, box in self.items:
            if kind == "body":
                emit(d, CREAM, f' transform="{self._grow(box, T_BORDER)}"', xform)
        # pass 2 : ink outline
        for d, fill, kind, extra, xform, box in self.items:
            if kind in ("body", "out"):
                emit(d, INK, f' transform="{self._grow(box, T_OUT)}"', xform)
        # pass 3 : fills and interior details, in drawing order
        for d, fill, kind, extra, xform, box in self.items:
            emit(d, fill, extra, xform)
        parts.append("</g>")
        body = "\n".join(parts)
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" '
                f'fill="none" role="img" aria-label="{self.ko}">\n<title>{self.ko}</title>\n{body}\n</svg>\n')


# ================================================================== 20 ART ===
def art_01():
    a = Art(1, "bungeoppang", "붕어빵", "Bungeoppang fish bread", "winter",
            "겨울 길거리 간식. 붕어 모양 틀에 구운 붕어빵을 금빛·갈색 두 톤으로 담았어요.")
    body = ("M78 256 C78 188 148 142 238 142 C312 142 366 182 396 256 "
            "C366 330 312 370 238 370 C148 370 78 324 78 256 Z")
    tail = ("M392 256 C412 226 438 202 470 194 C456 226 452 242 460 256 "
            "C452 270 456 286 470 318 C438 310 412 286 392 256 Z")
    fin = "M286 164 C296 128 336 120 350 152 C332 152 312 160 300 176 Z"
    a.add(fin, BREAD, (318, 150))
    a.add(tail, BREAD, (430, 256))
    a.add(body, BREAD, (236, 256))
    # belly highlight
    a.add(ellipse(226, 322, 94, 24), CREAM, (226, 322), "flat", ' opacity="0.45"')
    # gill + scales
    a.add("M192 204 Q226 256 192 308 Q212 256 192 204 Z", BROWN, (204, 256), "flat")
    a.add("M256 210 Q284 256 256 302 Q270 256 256 210 Z", BROWN, (266, 256), "flat")
    a.add("M312 222 Q334 256 312 290 Q324 256 312 222 Z", BROWN, (320, 256), "flat")
    a.add("M270 302 Q292 326 322 318 Q298 340 268 322 Z", BROWN, (294, 320), "flat")
    # cheek + eye + mouth
    a.add(ellipse(176, 290, 20, 12), "#E98A66", (176, 290), "flat", ' opacity="0.85"')
    a.add(circle(148, 232, 14), INK, (148, 232), "flat")
    a.add(circle(143, 227, 5), CREAM, (143, 227), "flat")
    a.add("M112 268 Q132 286 158 276 Q134 298 110 282 Z", BROWN, (134, 280), "flat")
    return a


def steam(x, ybottom, h, w, fill, lean=0.0, op="0.95"):
    """Soft wavy steam ribbon (closed shape)."""
    t = ybottom - h
    d = (f"M{x - w / 2:.1f} {ybottom:.1f} "
         f"C{x - w * 1.5:.1f} {ybottom - h * 0.26:.1f} {x + w * 1.4 + lean:.1f} {ybottom - h * 0.38:.1f} {x - w * 0.05:.1f} {ybottom - h * 0.52:.1f} "
         f"C{x - w * 1.3:.1f} {ybottom - h * 0.64:.1f} {x + w * 1.3 + lean:.1f} {ybottom - h * 0.76:.1f} {x + lean:.1f} {t:.1f} "
         f"C{x + w * 1.15 + lean:.1f} {ybottom - h * 0.78:.1f} {x - w * 0.35 + lean:.1f} {ybottom - h * 0.64:.1f} {x + w * 0.5:.1f} {ybottom - h * 0.5:.1f} "
         f"C{x + w * 1.55:.1f} {ybottom - h * 0.36:.1f} {x - w * 1.05:.1f} {ybottom - h * 0.24:.1f} {x + w / 2:.1f} {ybottom:.1f} Z")
    return d


def art_02():
    a = Art(2, "hotteok", "호떡", "Hotteok sweet pancake", "winter",
            "바삭한 겉면 사이로 달콤한 흑당 소가 흐르는 겨울 호떡이에요.")
    a.add(steam(200, 172, 88, 17, SAGE), SAGE, (200, 128), "flat")
    a.add(steam(256, 160, 104, 18, SAGE), SAGE, (256, 108), "flat")
    a.add(steam(314, 172, 88, 17, SAGE), SAGE, (314, 128), "flat")
    a.add(ellipse(256, 286, 180, 144), BREAD, (256, 286))
    a.add(ellipse(256, 296, 136, 98), SYRUP, (256, 296), "flat")
    # caramel swirl + highlights on syrup
    a.add("M186 300 Q226 336 278 322 Q238 354 184 326 Z", "#C68145", (232, 326), "flat", ' opacity="0.9"')
    a.add("M256 240 Q304 240 334 268 Q296 258 256 262 Z", "#C68145", (296, 252), "flat", ' opacity="0.9"')
    a.add(ellipse(200, 220, 70, 30), CREAM, (200, 220), "flat", ' opacity="0.5" transform="rotate(-16 200 220)"')
    for sx, sy in ((232, 288), (276, 300), (252, 274), (300, 280), (216, 314)):
        a.add(circle(sx, sy, 6), CREAM, (sx, sy), "flat", ' opacity="0.9"')
    return a


def art_03():
    a = Art(3, "americano", "따뜻한 아메리카노", "Hot Americano mug", "cafe",
            "김 모락모락 피어오르는 테라코타 머그잔의 따뜻한 아메리카노예요.")
    a.add(steam(212, 180, 70, 14, TEAL), TEAL, (212, 145), "flat")
    a.add(steam(288, 172, 82, 15, TEAL), TEAL, (288, 131), "flat")
    # saucer behind mug
    a.add(ellipse(252, 424, 156, 26), TEAL, (252, 424))
    # handle (closed C)
    a.add("M356 238 C446 228 458 376 356 382 L356 346 C404 344 408 274 356 272 Z", TERRA, (396, 310))
    a.add(rrect(132, 198, 240, 218, 46), TERRA, (252, 307))
    # rim + coffee
    a.add(ellipse(252, 206, 120, 34), TERRA_D, (252, 206), "out")
    a.add(ellipse(252, 208, 100, 24), COFFEE, (252, 208), "flat")
    a.add(ellipse(226, 204, 44, 8), CREAM, (226, 204), "flat", ' opacity="0.35"')
    # mug highlight stripe
    a.add(rrect(162, 250, 16, 112, 8), CREAM, (170, 306), "flat", ' opacity="0.55"')
    return a


def art_04():
    a = Art(4, "yuja-tea", "유자차", "Yuja citrus tea glass", "cafe",
            "노란 유자청과 유자 슬라이스가 동동 띄운 유리잔 유자차예요.")
    a.add(leaf(300, 232, 52, 26, 58), SAGE, (326, 196))
    # glass handle (behind body)
    a.add("M358 258 C440 250 446 372 352 380 L352 346 C398 342 400 288 356 288 Z", GLASS, (396, 316))
    # glass + tea
    a.add("M156 188 L188 428 Q190 446 210 446 L314 446 Q334 446 336 428 L368 188 Z", GLASS, (262, 320))
    a.add("M166 218 L194 418 Q196 434 214 434 L310 434 Q328 434 330 418 L358 218 Z", TEA, (262, 330), "flat")
    # yuja slice 1
    a.add(circle(238, 310, 46), CREAM, (238, 310), "out")
    a.add(circle(238, 310, 37), TEA, (238, 310), "flat")
    for ang in (0, 45, 90, 135):
        a.add(f'<rect x="235" y="276" width="6" height="68" rx="3" transform="rotate({ang} 238 310)"/>'
              if False else f"M235.5 278 H240.5 V342 H235.5 Z", CREAM, (238, 310), "flat", f' transform="rotate({ang} 238 310)" opacity="0.85"')
    a.add(circle(238, 310, 8), CREAM, (238, 310), "flat")
    # yuja slice 2 (half hidden)
    a.add(circle(318, 256, 32), CREAM, (318, 256), "out")
    a.add(circle(318, 256, 24), TEA, (318, 256), "flat")
    a.add(circle(318, 256, 6), CREAM, (318, 256), "flat")
    # glass shine
    a.add(rrect(182, 250, 14, 130, 7), CREAM, (189, 315), "flat", ' opacity="0.6" transform="rotate(3 189 315)"')
    a.add(ellipse(262, 198, 104, 18), CREAM, (262, 198), "flat", ' opacity="0.35"')
    return a


def art_05():
    a = Art(5, "dalgona", "달고나", "Dalgona honeycomb candy", "cafe",
            "하트 모양이 눌린 달고나 사탕. 설탕 과자 특유의 노릇한 색이에요.")
    a.add(circle(256, 282, 164), DALGONA, (256, 282))
    a.add(circle(256, 282, 138), CREAM, (256, 282), "flat", ' opacity="0.22"')
    outer = heart(256, 284, 96)
    inner = heart(256, 278, 74)
    a.add(outer, DALGONA_D, (256, 284), "flat")
    a.add(inner, DALGONA, (256, 278), "flat")
    a.add(inner, DALGONA_D, (256, 278), "out", ko=1.008)  # thin inner groove edge
    a.add(heart(256, 280, 62), DALGONA, (256, 280), "flat")
    # cracks + crumbs
    a.add("M128 220 Q146 232 150 252 Q138 236 122 230 Z", DALGONA_D, (136, 236), "flat")
    a.add("M380 352 Q364 344 358 326 Q372 340 388 342 Z", DALGONA_D, (372, 342), "flat")
    for cx, cy, r in ((388, 434, 12), (420, 418, 7), (366, 452, 6)):
        a.add(circle(cx, cy, r), DALGONA, (cx, cy))
    return a


def art_06():
    a = Art(6, "calendar-memo", "달력 메모지", "Calendar memo sheet", "ddakku",
            "한 달을 한눈에 적어 두는 달력 메모지. 오늘 칸만 테라코타로 표시했어요.")
    # rings first (top)
    for rx_ in (172, 340):
        a.add(rrect(rx_ - 15, 62, 30, 76, 15), INK, (rx_, 100))
        a.add(rrect(rx_ - 7, 72, 14, 40, 7), CREAM, (rx_, 92), "flat")
    a.add(rrect(92, 100, 328, 350, 24), PAPER, (256, 275))
    a.add("M116 100 H396 Q420 100 420 124 V176 H92 V124 Q92 100 116 100 Z", TERRA, (256, 138), "flat")
    a.add(rrect(120, 124, 96, 14, 7), CREAM, (168, 131), "flat", ' opacity="0.85"')
    a.add(rrect(300, 124, 56, 14, 7), CREAM, (328, 131), "flat", ' opacity="0.55"')
    # 6 x 4 date cells
    cw, ch, gx, gy = 38, 34, 46, 58
    x0, y0 = 122, 200
    hi = (2, 1)   # col, row highlight
    for r in range(4):
        for c in range(6):
            x = x0 + c * gx
            y = y0 + r * gy
            if (c, r) == hi:
                a.add(rrect(x, y, cw, ch, 9), TERRA, (x + cw / 2, y + ch / 2))
                a.add(circle(x + cw / 2, y + ch / 2, 7), CREAM, (x + cw / 2, y + ch / 2), "flat")
            else:
                a.add(rrect(x, y, cw, ch, 9), LINE, (x + cw / 2, y + ch / 2), "flat",
                      ' opacity="0.9"' if (r + c) % 5 else ' opacity="0.55"')
    a.add(heart(372, 404, 22), TERRA, (372, 404))
    return a


def art_07():
    a = Art(7, "checklist-memo", "체크리스트 메모지", "Checklist memo sheet", "ddakku",
            "할 일을 하나씩 지워 가는 체크리스트 메모지. 세 칸에 체크가 끝났어요.")
    # masking tape at top
    a.add(rrect(186, 58, 140, 52, 8), TERRA, (256, 84), "out")
    a.add(rrect(198, 70, 10, 28, 5), CREAM, (203, 84), "flat", ' opacity="0.5"')
    a.add(rrect(100, 96, 312, 350, 22), PAPER, (256, 271))
    rows = [(170, 168, True), (236, 168, True), (302, 168, False), (368, 112, True)]
    for y, w, checked in rows:
        a.add(rrect(130, y, 40, 40, 11), PAPER, (150, y + 20), "out")
        if checked:
            a.add("M138 190 L150 203 L171 178 L177 184 L151 213 L132 195 Z", TERRA, (154, 195), "flat")
        a.add(rrect(194, y + 14, w, 14, 7), LINE, (194 + w / 2, y + 21), "flat")
    # second check mark geometry for row 2 and 4 built from the same path shifted
    a.add("M138 256 L150 269 L171 244 L177 250 L151 279 L132 261 Z", TERRA, (154, 261), "flat")
    a.add("M138 388 L150 401 L171 376 L177 382 L151 411 L132 393 Z", TERRA, (154, 393), "flat")
    return a


def art_08():
    a = Art(8, "check-badge", "체크 배지", "Scalloped check badge", "ddakku",
            "다이어리 완료 표시로 붙이는 톱니 체크 배지. 리본 꼬리가 달려 있어요.")
    # ribbons
    a.add("M198 372 L166 470 L214 448 L242 396 Z", TERRA, (204, 420))
    a.add("M314 372 L346 470 L298 448 L270 396 Z", TERRA, (308, 420))
    cx, cy = 256, 246
    for i in range(12):
        ang = math.radians(i * 30 + 15)
        sx, sy = cx + 132 * math.cos(ang), cy + 132 * math.sin(ang)
        a.add(circle(sx, sy, 50), SAGE, (sx, sy), "body", ko=1.03, kb=1.055)
    a.add(circle(cx, cy, 150), SAGE, (cx, cy), "body", ko=1.03, kb=1.06)
    a.add(circle(cx, cy, 104), CREAM, (cx, cy), "flat")
    a.add("M190 250 L232 294 L322 194 L346 218 L236 340 L168 272 Z", TERRA, (256, 268), "flat")
    return a


def art_09():
    a = Art(9, "star-point", "별 포인트", "Sparkle star points", "ddakku",
            "다이어리 여백에 톡톡 찍는 네 갈래 반짝 별 포인트예요.")
    a.add(sparkle(226, 250, 146, 0.16), GOLD, (226, 250), "body", ko=1.03, kb=1.07)
    a.add(sparkle(394, 158, 72, 0.18), PINK, (394, 158), "body", ko=1.05, kb=1.11)
    a.add(sparkle(398, 376, 48, 0.2), SAGE, (398, 376), "body", ko=1.06, kb=1.14)
    a.add(circle(110, 392, 18), GOLD, (110, 392), "body")
    a.add(circle(96, 140, 12), TERRA, (96, 140), "body")
    a.add(circle(232, 246, 12), CREAM, (232, 246), "flat", ' opacity="0.85"')
    return a


def art_10():
    a = Art(10, "heart-point", "하트 포인트", "Heart point trio", "ddakku",
            "포근한 핑크 큰 하트와 작은 하트 두 개. 메모 옆에 붙이기 좋아요.")
    a.add(heart(234, 268, 152), PINK, (234, 268), "body", ko=1.035, kb=1.075)
    a.add(heart(400, 150, 66), GOLD, (400, 150), "body", ko=1.05, kb=1.11)
    a.add(heart(400, 372, 48), TERRA, (400, 372), "body", ko=1.06, kb=1.14)
    a.add(ellipse(168, 232, 16, 38), CREAM, (168, 232), "flat",
          ' opacity="0.6" transform="rotate(-32 168 232)"')
    a.add(circle(200, 210, 9), CREAM, (200, 210), "flat", ' opacity="0.6"')
    return a


def art_11():
    a = Art(11, "winter-scarf", "겨울 목도리", "Cozy winter scarf", "winter",
            "따뜻한 테라코타 목도리에 크림 줄무늬와 술이 달린 겨울 소품이에요.")
    def fringe(x, y, n, w, gap, h, fill):
        for i in range(n):
            fx = x + i * gap
            a.add(rrect(fx, y, w, h, w / 2), fill, (fx + w / 2, y + h / 2))
    # short back end (left)
    a.add(rrect(126, 250, 104, 176, 22), TERRA_D, (178, 338))
    for y in (296, 340, 384):
        a.add(rrect(126, y, 104, 16, 8), CREAM, (178, y + 8), "flat", ' opacity="0.85"')
    fringe(138, 420, 4, 18, 26, 46, TERRA_D)
    # long front end (right)
    a.add(rrect(280, 236, 108, 210, 22), TERRA, (334, 341))
    for y in (292, 348, 404):
        a.add(rrect(280, y, 108, 16, 8), CREAM, (334, y + 8), "flat", ' opacity="0.85"')
    fringe(292, 440, 4, 18, 26, 44, TERRA)
    # wrap band over the top, tilted
    a.add(rrect(56, 156, 404, 104, 52), TERRA, (258, 208), "body", xform="rotate(-7 258 208)")
    a.add(rrect(126, 160, 34, 96, 12), CREAM, (143, 208), "flat", ' opacity="0.85" transform="rotate(-7 258 208)"')
    a.add(rrect(222, 160, 20, 96, 10), GOLD, (232, 208), "flat", ' opacity="0.95" transform="rotate(-7 258 208)"')
    a.add(rrect(360, 160, 34, 96, 12), CREAM, (377, 208), "flat", ' opacity="0.85" transform="rotate(-7 258 208)"')
    return a


def art_12():
    a = Art(12, "lucky-pouch", "복주머니", "Lucky silk pouch", "korean",
            "금실로 조인 주홍빛 복주머니. 새해 소원을 담아 선물하는 한국 전통 장식이에요.")
    # top bow loops
    a.add("M250 158 C214 138 208 102 232 94 C258 88 266 126 258 156 Z", GOLD, (238, 128))
    a.add("M262 158 C298 138 304 102 280 94 C254 88 246 126 254 156 Z", GOLD, (274, 128))
    # pouch body
    a.add("M256 196 C194 196 138 244 126 322 C114 400 162 458 256 458 C350 458 398 400 386 322 C374 244 318 196 256 196 Z", TERRA, (256, 330))
    # gathered frill
    a.add("M200 214 C190 158 220 120 256 120 C292 120 322 158 312 214 Z", GOLD, (256, 168))
    # ribbon band
    a.add(rrect(194, 188, 124, 30, 15), GOLD, (256, 203))
    a.add(rrect(300, 196, 58, 22, 11), GOLD, (329, 207), "body", extra=' transform="rotate(14 329 207)"')
    # flower motif
    for i in range(5):
        ang = math.radians(i * 72 - 90)
        px, py = 256 + 34 * math.cos(ang), 340 + 34 * math.sin(ang)
        a.add(circle(px, py, 22), GOLD, (px, py), "flat")
    a.add(circle(256, 340, 17), CREAM, (256, 340), "flat")
    # highlight
    a.add(ellipse(186, 292, 16, 40), CREAM, (186, 292), "flat",
          ' opacity="0.35" transform="rotate(24 186 292)"')
    return a


def art_13():
    a = Art(13, "gat", "갓", "Korean traditional hat (gat)", "korean",
            "한복 차림의 품격을 더하는 전통 갓. 넓은 챙과 금빛 끈 장식이 포인트예요.")
    # chin strap beads (behind)
    for bx, by in ((138, 396), (182, 416), (256, 430), (330, 416), (374, 396)):
        a.add(circle(bx, by, 13), GOLD, (bx, by), "out")
    # brim
    a.add(ellipse(256, 336, 214, 64), NAVY, (256, 336), "body", ko=1.03, kb=1.065)
    a.add(ellipse(256, 330, 168, 40), "#55798C", (256, 330), "flat", ' opacity="0.55"')
    # crown
    a.add("M186 332 L194 194 C194 142 222 112 256 112 C290 112 318 142 318 194 L326 332 Z", NAVY, (256, 222), "body", ko=1.04, kb=1.08)
    # crown highlight
    a.add(rrect(212, 150, 16, 140, 8), CREAM, (220, 220), "flat", ' opacity="0.3" transform="rotate(2 220 220)"')
    # gold band
    a.add(rrect(186, 290, 140, 24, 12), GOLD, (256, 302))
    # top knob
    a.add(circle(256, 108, 16), GOLD, (256, 108), "out")
    return a


def art_14():
    a = Art(14, "hanbok-knot", "한복 매듭 노리개", "Hanbok knot norigae", "korean",
            "한복 고름에 다는 노리개. 매듭·옥 구슬·술이 주홍과 금빛으로 이어져요.")
    # top cord + knot
    a.add(rrect(247, 58, 18, 66, 9), TERRA, (256, 91))
    a.add("M256 112 Q306 124 306 152 Q306 180 256 192 Q206 180 206 152 Q206 124 256 112 Z", TERRA, (256, 152))
    a.add(rrect(247, 190, 18, 26, 9), GOLD, (256, 203))
    # jade pendant ring
    a.add(circle(256, 276, 52), GOLD, (256, 276), "body")
    a.add(circle(256, 276, 38), SAGE, (256, 276), "flat")
    a.add(circle(244, 264, 10), CREAM, (244, 264), "flat", ' opacity="0.6"')
    # tassel cap + strands
    a.add(rrect(208, 328, 96, 30, 15), GOLD, (256, 343))
    for i, (sx, h) in enumerate([(212, 94), (236, 108), (260, 114), (284, 106), (300, 90)]):
        a.add(rrect(sx, 356, 17, h, 8.5), TERRA if i % 2 == 0 else TERRA_D, (sx + 8.5, 356 + h / 2))
    return a


def art_15():
    a = Art(15, "cloud-motif", "단청 구름", "Dancheong cloud motif", "korean",
            "궁궐 단청에서 빌려온 둥근 구름 무늬. 금빛 구름 위에 주홍 소용돌이 세 개가 앉았어요.")
    # tail bands
    a.add(rrect(56, 300, 128, 46, 23), GOLD, (120, 323))
    a.add(rrect(84, 356, 92, 36, 18), GOLD, (130, 374))
    # lobes
    for cx, cy, r in ((196, 288, 96), (316, 288, 96), (256, 226, 104), (256, 336, 86)):
        a.add(circle(cx, cy, r), GOLD, (cx, cy), "body", ko=1.03, kb=1.06)
    # swirls
    for cx, cy, r in ((202, 276, 46), (312, 276, 46), (256, 338, 38)):
        a.add(circle(cx, cy, r), TERRA, (cx, cy), "flat")
        a.add(circle(cx, cy, r * 0.62), GOLD, (cx, cy), "flat")
        a.add(circle(cx, cy, r * 0.3), TERRA, (cx, cy), "flat")
    # leaf accent
    a.add(leaf(386, 402, 56, 24, 128), SAGE, (360, 384))
    a.add(leaf(430, 372, 44, 20, 64), SAGE, (416, 350))
    return a


def art_16():
    a = Art(16, "lantern", "청사초롱", "Cheongsachorong lantern", "korean",
            "전통 청사초롱. 주홍 비단 몸체에 옥빛 꽃 문양과 금빛 술이 달려 있어요.")
    # hanging loop + top knob
    a.add(circle(256, 82, 20), GOLD, (256, 82), "body")
    a.add(circle(256, 82, 8), CREAM, (256, 82), "flat")
    # top cap
    a.add("M182 118 H330 Q336 118 333 126 L306 166 H206 L179 126 Q176 118 182 118 Z", GOLD, (256, 142))
    # body
    a.add(rrect(162, 160, 188, 224, 42), TERRA, (256, 272))
    for x in (196, 226, 256, 286, 316):
        a.add(rrect(x - 3, 170, 6, 204, 3), CREAM, (x, 272), "flat", ' opacity="0.35"')
    # medallion
    a.add(circle(256, 272, 50), SAGE, (256, 272), "out")
    for i in range(4):
        ang = math.radians(i * 90)
        px, py = 256 + 22 * math.cos(ang), 272 + 22 * math.sin(ang)
        a.add(circle(px, py, 14), CREAM, (px, py), "flat")
    a.add(circle(256, 272, 10), GOLD, (256, 272), "flat")
    # bottom cap
    a.add("M206 380 H306 L332 416 H180 Z", GOLD, (256, 398))
    # tassel
    a.add(rrect(247, 416, 18, 26, 9), TERRA, (256, 429))
    for i, sx in enumerate((222, 240, 258, 276)):
        a.add(rrect(sx, 442, 14, 36 + (i % 2) * 8, 7), TERRA if i % 2 else TERRA_D, (sx + 7, 462))
    return a


def art_17():
    a = Art(17, "mugunghwa", "무궁화", "Mugunghwa (Rose of Sharon)", "korean",
            "우리나라 꽃 무궁화. 다섯 장 분홍 꽃잎 가운데 붉은 중심과 수술대가 길게 뻗었어요.")
    # leaves
    a.add(leaf(168, 452, 96, 42, -38), SAGE, (150, 420))
    a.add(leaf(344, 452, 96, 42, 38), SAGE, (362, 420))
    # petals
    cx, cy = 256, 262
    for i in range(5):
        deg = i * 72
        ox, oy = _rot(cx, cy - 88, cx, cy, deg)
        # ellipse outline path rotated by deg via path transform handled manually: approximate with circle-based petal
        d = ellipse(ox, oy, 66, 90)
        extra = f' transform="rotate({deg} {ox:.1f} {oy:.1f})"'
        a.add(d, PINK, (ox, oy), "body", xform=f"rotate({deg} {ox:.1f} {oy:.1f})", ko=1.03, kb=1.06)
    # petal veins
    for i in range(5):
        deg = i * 72
        ox, oy = _rot(cx, cy - 104, cx, cy, deg)
        d = ellipse(ox, oy, 9, 52)
        extra = f' transform="rotate({deg} {ox:.1f} {oy:.1f})" opacity="0.75"'
        a.add(d, CREAM, (ox, oy), "flat", extra=extra)
    # stamen column + anthers
    a.add(rrect(249, 142, 14, 104, 7), TERRA, (256, 194))
    for i in range(5):
        ang = math.radians(-90 + (i - 2) * 34)
        px, py = 256 + 34 * math.cos(ang), 150 + 34 * math.sin(ang) * 0.75
        a.add(circle(px, py, 9), TERRA, (px, py), "flat")
    # red centre eye
    a.add(circle(256, 262, 46), TERRA, (256, 262), "body")
    a.add(circle(256, 262, 30), TERRA_D, (256, 262), "flat")
    return a


def art_18():
    a = Art(18, "persimmon", "감", "Ripe persimmon", "winter",
            "겨울 창가에 놓아 두는 잘 익은 감. 네 갈래 꼭지가 초록으로 남았어요.")
    a.add(ellipse(256, 306, 162, 140), PERSIMMON, (256, 306), "body", ko=1.035, kb=1.07)
    # bottom shade + highlight
    a.add(ellipse(268, 388, 96, 26), INK, (268, 388), "flat", ' opacity="0.12"')
    a.add(ellipse(190, 250, 50, 32), CREAM, (190, 250), "flat",
          ' opacity="0.5" transform="rotate(-28 190 250)"')
    a.add(circle(156, 226, 10), CREAM, (156, 226), "flat", ' opacity="0.6"')
    # calyx leaves (4)
    for i in range(4):
        deg = i * 90 + 45
        a.add(leaf(256, 214, 82, 34, deg), SAGE, (256, 176), "body", ko=1.05, kb=1.1)
    # stem
    a.add("M248 168 L251 120 Q256 112 261 120 L264 168 Z", INK, (256, 144), "out", ko=1.06)
    return a


def art_19():
    a = Art(19, "washi-tape", "K-패턴 마스킹 테이프", "K-pattern masking tape", "ddakku",
            "한국 전통 창살에서 빌려온 격자 무늬 마스킹 테이프. 톡톡 끊은 듯한 끝선이에요.")
    # tape body (zigzag ends), tilted
    rot = f' transform="rotate(-16 256 256)"'
    d = zigzag_strip(52, 460, 188, 324, steps=7, amp=13)
    a.add(d, TAPE, (256, 256), "body", xform="rotate(-16 256 256)", ko=1.02, kb=1.045)
    # checker cells fully inside the tape
    cols, rows = 9, 3
    cell = 38
    x0, y0 = 82, 205
    pal = [TERRA, CREAM, SAGE, CREAM, TERRA, TAPE]
    for r in range(rows):
        for c in range(cols):
            x = x0 + c * cell
            y = y0 + r * cell
            fill = pal[(c + r * 2) % len(pal)]
            if fill == TAPE:
                continue
            if c % 2 == 1 and r == 1:
                continue
            a.add(rrect(x + 2, y + 2, cell - 4, cell - 4, 7), fill, (x + cell / 2, y + cell / 2), "flat",
                  extra=f' transform="rotate(-16 256 256)" opacity="0.95"')
    # centre diamond accents
    for c in range(0, cols, 2):
        x = x0 + c * cell + cell / 2
        y = y0 + cell + cell / 2
        a.add(f"M{x:.1f} {y - 15:.1f} L{x + 15:.1f} {y:.1f} L{x:.1f} {y + 15:.1f} L{x - 15:.1f} {y:.1f} Z",
              TERRA, (x, y), "flat", extra=rot)
    # shine strip
    a.add(rrect(70, 198, 376, 10, 5), CREAM, (256, 203), "flat", extra=f' transform="rotate(-16 256 256)" opacity="0.6"')
    return a


def art_20():
    a = Art(20, "najeon-moon", "자개 달", "Najeon mother-of-pearl moon", "korean",
            "나전칠기에서 빌려온 초승달. 달빛 조각과 꽃 자개를 박아 넣었어요.")
    crescent = circle(228, 264, 174) + " " + circle(316, 204, 152)
    a.add(crescent, PEARL, (228, 264), "body", ko=1.03, kb=1.065)
    # sparkle stars
    a.add(sparkle(398, 148, 54, 0.18), GOLD, (398, 148), "body", ko=1.04, kb=1.1)
    a.add(sparkle(430, 268, 26, 0.2), GOLD, (430, 268), "body", ko=1.07, kb=1.16)
    a.add(sparkle(150, 112, 28, 0.2), PINK, (150, 112), "body", ko=1.07, kb=1.16)
    # inlay flower + dots on the crescent
    for i in range(5):
        ang = math.radians(i * 72 - 90)
        px, py = 150 + 20 * math.cos(ang), 352 + 20 * math.sin(ang)
        a.add(circle(px, py, 13), CREAM, (px, py), "flat")
    a.add(circle(150, 352, 10), PINK, (150, 352), "flat")
    for dx, dy in ((180, 262), (132, 282), (204, 336), (120, 336), (172, 412), (224, 396)):
        a.add(circle(dx, dy, 8), CREAM, (dx, dy), "flat", ' opacity="0.9"')
    a.add(leaf(206, 416, 44, 18, 130), SAGE, (186, 400))
    return a


ARTWORKS = [art_01, art_02, art_03, art_04, art_05, art_06, art_07, art_08, art_09, art_10,
            art_11, art_12, art_13, art_14, art_15, art_16, art_17, art_18, art_19, art_20]


# ------------------------------------------------------------------ build ---
def render_png(svg_text, size):
    data = resvg_py.svg_to_bytes(svg_string=svg_text, width=size, height=size)
    im = Image.open(io.BytesIO(data)).convert("RGBA")
    return im


def main():
    os.makedirs(SVG_DIR, exist_ok=True)
    os.makedirs(PNG_DIR, exist_ok=True)
    os.makedirs(THUMB_DIR, exist_ok=True)

    cat_meta = {
        "winter": ("겨울", "Winter"),
        "cafe": ("카페", "Cafe"),
        "ddakku": ("다꾸", "Stationery"),
        "korean": ("한국 전통", "Korean"),
    }
    catalogue = []
    problems = []
    for fn in ARTWORKS:
        art = fn()
        svg = art.svg()
        if art.slug == "najeon-moon":
            # ensure the evenodd rule survives on all three passes
            svg = svg.replace(f'<path d="{circle(228, 264, 174)}', f'<path fill-rule="evenodd" d="{circle(228, 264, 174)}')
        slug = f"{art.num:02d}-{art.slug}"
        svg_path = os.path.join(SVG_DIR, slug + ".svg")
        with open(svg_path, "w", encoding="utf-8") as f:
            f.write(svg)
        svg_kb = os.path.getsize(svg_path) / 1024
        if svg_kb > 150:
            problems.append(f"{slug}: SVG {svg_kb:.1f}KB > 150KB")
        if len(art.colors) > 5:
            problems.append(f"{slug}: {len(art.colors)} colours > 5")
        for forbidden in ("#FFFFFF", "#353840", "stroke=", "Gradient", "filter", "clipPath"):
            if forbidden.lower() in svg.lower():
                problems.append(f"{slug}: contains {forbidden}")

        im = render_png(svg, 1024)
        if im.size != (1024, 1024):
            problems.append(f"{slug}: PNG size {im.size}")
        if im.getpixel((0, 0))[3] != 0:
            problems.append(f"{slug}: corner is not transparent")
        bbox = im.getbbox()
        if not bbox or (bbox[0] < 4 or bbox[1] < 4 or bbox[2] > 1020 or bbox[3] > 1020):
            problems.append(f"{slug}: content touches canvas edge bbox={bbox}")
        im.save(os.path.join(PNG_DIR, slug + ".png"), "PNG", optimize=True, dpi=(120, 120))
        thumb = im.resize((384, 384), Image.LANCZOS)
        thumb.save(os.path.join(THUMB_DIR, slug + ".png"), "PNG", optimize=True, dpi=(120, 120))

        ko_cat, en_cat = cat_meta[art.cat]
        catalogue.append({
            "id": art.num, "slug": slug, "ko": art.ko, "en": art.en,
            "cat": art.cat, "catKo": ko_cat, "catEn": en_cat, "note": art.note,
            "svg": f"assets/svg/{slug}.svg", "png": f"assets/png/{slug}.png",
            "thumb": f"assets/thumb/{slug}.png", "colors": len(art.colors),
            "svgKB": round(svg_kb, 1),
        })

    with open(os.path.join(ROOT, "assets", "stickers.json"), "w", encoding="utf-8") as f:
        json.dump({"name": "K-Life Free Sticker & Icon Pack", "count": len(catalogue),
                   "items": catalogue}, f, ensure_ascii=False, indent=1)
    with open(os.path.join(ROOT, "assets", "stickers.js"), "w", encoding="utf-8") as f:
        f.write("window.STICKERS = " + json.dumps(catalogue, ensure_ascii=False) + ";\n")

    # one-tap full ZIP (SVG + PNG + license)
    zip_path = os.path.join(ROOT, "assets", "k-life-free-stickers-20.zip")
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for it in catalogue:
            z.write(os.path.join(ROOT, it["svg"]), f"k-life-free-stickers-20/svg/{it['slug']}.svg")
            z.write(os.path.join(ROOT, it["png"]), f"k-life-free-stickers-20/png/{it['slug']}.png")
        z.writestr("k-life-free-stickers-20/README.txt",
                   "K-Life Free Sticker & Icon Pack — 20 items (20 SVG + 20 transparent PNG 1024x1024)\n"
                   "Original vector artwork created from code. Free for personal and commercial use.\n"
                   "No attribution required. Do not resell or redistribute the files as-is.\n"
                   "Source: https://hyunseok1220.github.io/korean-name-hangul-studio/free-stickers/\n")
    zip_mb = os.path.getsize(zip_path) / 1024 / 1024
    print(f"built {len(catalogue)} stickers | zip {zip_mb:.1f}MB")
    for it in catalogue:
        print(f"  {it['slug']:28s} {it['ko']:12s} svg {it['svgKB']:5.1f}KB  colors {it['colors']}")
    if problems:
        print("PROBLEMS:")
        for p in problems:
            print("  -", p)
        sys.exit(1)
    print("checks OK: <=150KB, <=5 colours, no #FFFFFF/#353840, no strokes/gradients/filters/clip, transparent edges")


if __name__ == "__main__":
    main()
