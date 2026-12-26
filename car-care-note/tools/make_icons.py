"""오너스 차계부 — PWA 아이콘 생성 (PIL, 외부 의존 없음).

실행: python3 car-care-note/tools/make_icons.py
출력: car-care-note/icons/icon-192.png · icon-512.png · icon-maskable-512.png · apple-touch-icon.png · favicon-32.png
"""
import math
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "icons")
os.makedirs(OUT, exist_ok=True)

NAVY = (10, 20, 34, 255)
NAVY_2 = (22, 42, 69, 255)
SILVER = (238, 243, 249, 255)
AMBER = (255, 176, 46, 255)


def make_icon(size, maskable=False, rounded=False):
    S = size * 4
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if rounded:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=NAVY)
    else:
        d.rectangle([0, 0, S, S], fill=NAVY)

    # subtle inner disc
    cx = cy = S / 2
    disc = S * (0.41 if maskable else 0.44)
    d.ellipse([cx - disc, cy - disc, cx + disc, cy + disc], fill=NAVY_2)

    # gauge geometry
    gcx, gcy = cx, cy + S * 0.10
    R = S * (0.27 if maskable else 0.29)
    w = S * 0.058
    # background arc 180deg -> 0deg
    bbox = [gcx - R, gcy - R, gcx + R, gcy + R]
    d.arc(bbox, 180, 360, fill=(42, 65, 96, 255), width=int(w))
    # amber arc 180 -> 55 deg (fill ~70%)
    d.arc(bbox, 180, 305, fill=AMBER, width=int(w))
    # round caps
    for deg, col in ((180, AMBER), (305, AMBER), (360, (42, 65, 96, 255))):
        a = math.radians(deg)
        px, py = gcx + (R - w / 2) * math.cos(a), gcy + (R - w / 2) * math.sin(a)
        d.ellipse([px - w / 2, py - w / 2, px + w / 2, py + w / 2], fill=col)

    # ticks
    for k in range(7):
        a = math.radians(180 + k * 30)
        r1, r2 = R - w * 1.25, R - w * 0.65
        d.line([gcx + r1 * math.cos(a), gcy + r1 * math.sin(a),
                gcx + r2 * math.cos(a), gcy + r2 * math.sin(a)], fill=(238, 243, 249, 120), width=max(2, int(S * 0.012)))

    # needle pointing ~ 300deg
    na = math.radians(300)
    nl = R * 0.80
    nx, ny = gcx + nl * math.cos(na), gcy + nl * math.sin(na)
    d.line([gcx, gcy, nx, ny], fill=SILVER, width=int(S * 0.036))
    hub = S * 0.052
    d.ellipse([gcx - hub, gcy - hub, gcx + hub, gcy + hub], fill=AMBER)
    hub2 = S * 0.022
    d.ellipse([gcx - hub2, gcy - hub2, gcx + hub2, gcy + hub2], fill=NAVY)

    # base line
    d.rounded_rectangle([gcx - R * 0.72, gcy + S * 0.055, gcx + R * 0.72, gcy + S * 0.075], radius=int(S * 0.01), fill=(238, 243, 249, 90))

    img = img.resize((size, size), Image.LANCZOS)
    return img


def main():
    make_icon(192, rounded=False).save(os.path.join(OUT, "icon-192.png"))
    make_icon(512, rounded=False).save(os.path.join(OUT, "icon-512.png"))
    make_icon(512, maskable=True).save(os.path.join(OUT, "icon-maskable-512.png"))
    make_icon(180, rounded=False).save(os.path.join(OUT, "apple-touch-icon.png"))
    make_icon(32, rounded=True).save(os.path.join(OUT, "favicon-32.png"))
    print("icons written to", OUT)


if __name__ == "__main__":
    main()
