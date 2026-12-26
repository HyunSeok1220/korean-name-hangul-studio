"""제철 살림 수첩 — PWA 아이콘 생성 (PIL, 외부 의존 없음).

실행: python3 seasonal-living-note/tools/make_icons.py
출력: seasonal-living-note/icons/icon-192.png · icon-512.png · icon-maskable-512.png · apple-touch-icon.png · favicon-32.png
"""
import math
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "icons")
os.makedirs(OUT, exist_ok=True)

SAGE = (78, 107, 85, 255)
SAGE_DEEP = (60, 87, 68, 255)
LINEN = (250, 247, 240, 255)
TERRA = (165, 74, 42, 255)
TERRA_SOFT = (244, 224, 213, 255)


def leaf(img, cx, cy, rx, ry, angle, fill):
    """Draw a rotated ellipse leaf centered at (cx, cy)."""
    S = img.size[0]
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=fill)
    layer = layer.rotate(angle, resample=Image.BICUBIC, center=(cx, cy))
    img.alpha_composite(layer)


def make_icon(size, maskable=False, rounded=False):
    S = size * 4
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if rounded:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=SAGE)
    else:
        d.rectangle([0, 0, S, S], fill=SAGE)

    cx = cy = S / 2
    # warm linen disc
    disc = S * (0.385 if maskable else 0.40)
    d.ellipse([cx - disc, cy - disc, cx + disc, cy + disc], fill=LINEN)

    # terracotta sun dot
    sun_r = S * (0.062 if maskable else 0.068)
    sx, sy = cx + disc * 0.52, cy - disc * 0.56
    d.ellipse([sx - sun_r, sy - sun_r, sx + sun_r, sy + sun_r], fill=TERRA)

    # sprout stem
    sw = S * 0.048
    d.rounded_rectangle([cx - sw / 2, cy - S * 0.02, cx + sw / 2, cy + disc * 0.66], radius=int(sw / 2), fill=SAGE_DEEP)

    # two leaves
    lr = S * (0.21 if maskable else 0.22)
    leaf(img, cx + lr * 0.62, cy - lr * 0.42, lr, lr * 0.46, -32, SAGE)
    leaf(img, cx - lr * 0.62, cy - lr * 0.22, lr, lr * 0.46, 32, SAGE_DEEP)

    # small soil line
    d.rounded_rectangle([cx - disc * 0.46, cy + disc * 0.70, cx + disc * 0.46, cy + disc * 0.70 + S * 0.026], radius=int(S * 0.013), fill=TERRA_SOFT)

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
