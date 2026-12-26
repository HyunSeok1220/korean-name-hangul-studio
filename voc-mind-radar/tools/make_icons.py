"""VoC 마음 레이더 — PWA 아이콘 생성 (PIL).

실행: python3 voc-mind-radar/tools/make_icons.py
출력: voc-mind-radar/icons/*.png

모티프: 딥인디고 라운드 스퀘어 + 라일락 레이더 링 3겹 + 가운데 라일락 하트.
"""
import math
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "icons")
os.makedirs(OUT, exist_ok=True)

INDIGO = (36, 30, 92, 255)       # #241E5C
INDIGO_2 = (52, 44, 128, 255)    # #342C80
LILAC = (201, 188, 242, 255)     # #C9BCF2
PAPER = (246, 240, 227, 255)     # #F6F0E3


def heart(d, cx, cy, s, fill):
    """s = 전체 너비 기준 하트."""
    r = s * 0.27
    left = (cx - r * 0.95, cy - r * 0.42)
    right = (cx + r * 0.95, cy - r * 0.42)
    d.ellipse([left[0] - r, left[1] - r, left[0] + r, left[1] + r], fill=fill)
    d.ellipse([right[0] - r, right[1] - r, right[0] + r, right[1] + r], fill=fill)
    d.polygon([
        (cx - r * 1.88, cy - r * 0.05),
        (cx + r * 1.88, cy - r * 0.05),
        (cx, cy + r * 1.72),
    ], fill=fill)


def make_icon(size, mode="rounded"):
    S = size * 4
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if mode == "maskable":
        d.rectangle([0, 0, S, S], fill=INDIGO)
        cx, cy = S / 2, S / 2
        unit = S * 0.34   # 안전 영역 안쪽 모티프
    else:
        radius = int(S * 0.225)
        d.rounded_rectangle([0, 0, S, S], radius=radius, fill=INDIGO)
        cx, cy = S / 2, S / 2
        unit = S * 0.42

    # 레이더 링 3겹
    for i, frac in enumerate((0.42, 0.66, 0.90)):
        r = unit * frac
        width = max(2, int(S * 0.014))
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=LILAC, width=width)

    # 레이더 빔 (오른쪽 위 대각선)
    beam_end = (cx + unit * 0.90 * math.cos(math.radians(-38)),
                cy + unit * 0.90 * math.sin(math.radians(-38)))
    d.line([(cx, cy), beam_end], fill=LILAC, width=max(3, int(S * 0.022)))

    # 가운데 라일락 하트
    heart(d, cx, cy + unit * 0.02, unit * 0.62, LILAC)

    # 작은 점 3개 (다른 목소리 신호)
    for ang, dist, rr in ((150, 0.90, 0.055), (20, 0.62, 0.045), (205, 0.58, 0.04)):
        px = cx + unit * dist * math.cos(math.radians(ang))
        py = cy + unit * dist * math.sin(math.radians(ang))
        rad = unit * rr
        d.ellipse([px - rad, py - rad, px + rad, py + rad], fill=PAPER)

    return img.resize((size, size), Image.LANCZOS)


def main():
    sizes = {
        "favicon-32.png": (32, "rounded"),
        "apple-touch-icon.png": (180, "rounded"),
        "icon-192.png": (192, "rounded"),
        "icon-512.png": (512, "rounded"),
        "icon-maskable-512.png": (512, "maskable"),
    }
    for name, (size, mode) in sizes.items():
        out = os.path.join(OUT, name)
        make_icon(size, mode).save(out)
        print("saved", out)


if __name__ == "__main__":
    main()
