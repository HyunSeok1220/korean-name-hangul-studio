"""헷갈리는 분리수거 1초 판별기 — PWA 아이콘 생성 (PIL, 외부 의존 없음).

실행: python3 recycle-guide/tools/make_icons.py
출력: recycle-guide/icons/icon-192.png · icon-512.png · icon-maskable-512.png · apple-touch-icon.png · favicon-32.png
"""
import math
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "icons")
os.makedirs(OUT, exist_ok=True)

FOREST = (27, 58, 49, 255)
FOREST_2 = (34, 74, 63, 255)
CREAM = (250, 247, 240, 255)
TERRA = (180, 85, 46, 255)


def make_icon(size, maskable=False, rounded=False):
    S = size * 4  # supersample
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if rounded:
        r = int(S * 0.22)
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=r, fill=FOREST)
    else:
        d.rectangle([0, 0, S, S], fill=FOREST)

    # soft inner disc
    cx = cy = S / 2
    inner = S * (0.40 if maskable else 0.44)
    d.ellipse([cx - inner, cy - inner, cx + inner, cy + inner], fill=FOREST_2)

    # thin cream ring
    ring_r = S * (0.375 if maskable else 0.405)
    ring_w = max(2, int(S * 0.008))
    d.ellipse([cx - ring_r, cy - ring_r, cx + ring_r, cy + ring_r], outline=(250, 247, 240, 140), width=ring_w)

    # recycle triangle: 3 chunky arrows
    tri_r = S * (0.235 if maskable else 0.255)
    verts = []
    for k in range(3):
        ang = math.radians(-90 + k * 120)
        verts.append((cx + tri_r * math.cos(ang), cy + tri_r * math.sin(ang)))

    w = S * 0.064
    for k in range(3):
        a = verts[k]
        b = verts[(k + 1) % 3]
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dy)
        ux, uy = dx / L, dy / L
        px, py = -uy, ux

        def pt(t, off):
            return (a[0] + dx * t + px * off, a[1] + dy * t + py * off)

        t0, t1 = 0.14, 0.60
        neck = 0.60
        head_base = 0.74
        tip = 0.98
        band = [
            pt(t0, -w / 2), pt(neck, -w / 2), pt(head_base, -w * 1.18),
            pt(tip, 0),
            pt(head_base, w * 1.18), pt(neck, w / 2), pt(t0, w / 2),
        ]
        d.polygon(band, fill=CREAM)
        # round the tail
        tail = pt(t0, 0)
        d.ellipse([tail[0] - w / 2, tail[1] - w / 2, tail[0] + w / 2, tail[1] + w / 2], fill=CREAM)

    # center terracotta dot — the "1 second" point
    dot = S * 0.052
    d.ellipse([cx - dot, cy - dot, cx + dot, cy + dot], fill=TERRA)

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
