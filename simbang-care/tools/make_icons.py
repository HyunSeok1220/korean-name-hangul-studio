"""심방 동행 · 신앙관리 — PWA 아이콘 생성 (PIL, 외부 의존 없음).

실행: python3 simbang-care/tools/make_icons.py
출력: simbang-care/icons/icon-192.png · icon-512.png · icon-maskable-512.png · apple-touch-icon.png · favicon-32.png

모티프는 앱 머리글의 문장(emblem)과 같다 — 올리브 천 표지 위 금박 십자가와 펼친 성경.
"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "icons")
os.makedirs(OUT, exist_ok=True)

OLIVE = (31, 47, 41, 255)       # #1F2F29
OLIVE_2 = (45, 58, 52, 255)     # #2D3A34
GOLD = (214, 175, 114, 255)     # #D6AF72
IVORY = (248, 245, 238, 255)    # #F8F5EE


def make_icon(size, maskable=False, rounded=False):
    S = size * 4  # supersample
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if rounded:
        r = int(S * 0.22)
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=r, fill=OLIVE)
    else:
        d.rectangle([0, 0, S, S], fill=OLIVE)

    # 위에서 아래로 살짝 밝아지는 천 결 (안쪽 둥근 사각형)
    if rounded:
        inset = int(S * 0.055)
        d.rounded_rectangle([inset, inset, S - inset - 1, S - inset - 1],
                            radius=int(S * 0.17), outline=OLIVE_2, width=max(1, int(S * 0.012)))

    # 문장의 좌표계(40×40)를 아이콘 안쪽에 맞춰 옮긴다
    scale = (0.56 if maskable else 0.68) * S / 40.0
    ox = (S - 40 * scale) / 2.0
    oy = (S - 40 * scale) / 2.0

    def X(x):
        return ox + x * scale

    def Y(y):
        return oy + y * scale

    # 금박 십자가 (둥근 끝)
    lw = max(2, int(round(2.6 * scale)))
    d.line([(X(20), Y(6.5)), (X(20), Y(21.5))], fill=GOLD, width=lw)
    d.line([(X(14.0), Y(12.4)), (X(26.0), Y(12.4))], fill=GOLD, width=lw)
    for cx, cy in [(20, 6.5), (20, 21.5), (14.0, 12.4), (26.0, 12.4)]:
        rr = lw / 2.0
        d.ellipse([X(cx) - rr, Y(cy) - rr, X(cx) + rr, Y(cy) + rr], fill=GOLD)

    # 펼친 성경 (ivory 선)
    bw = max(2, int(round(1.9 * scale)))
    left = [(X(8.0), Y(25.6)), (X(13.0), Y(24.2)), (X(18.2), Y(25.3)), (X(20.0), Y(26.3))]
    right = [(X(20.0), Y(26.3)), (X(21.8), Y(25.3)), (X(27.0), Y(24.2)), (X(32.0), Y(25.6))]
    bottom_l = [(X(8.0), Y(32.3)), (X(13.2), Y(31.0)), (X(18.2), Y(32.0)), (X(20.0), Y(33.0))]
    bottom_r = [(X(20.0), Y(33.0)), (X(21.8), Y(32.0)), (X(26.8), Y(31.0)), (X(32.0), Y(32.3))]
    for pts in (left, right, bottom_l, bottom_r):
        d.line(pts, fill=IVORY, width=bw, joint="curve")
    # 양쪽 세로 모서리와 가운데 책등
    d.line([(X(8.0), Y(25.6)), (X(8.0), Y(32.3))], fill=IVORY, width=bw)
    d.line([(X(32.0), Y(25.6)), (X(32.0), Y(32.3))], fill=IVORY, width=bw)
    d.line([(X(20.0), Y(26.3)), (X(20.0), Y(33.0))], fill=IVORY, width=bw)

    img = img.resize((size, size), Image.LANCZOS)
    return img


def main():
    specs = [
        ("icon-192.png", 192, False, True),
        ("icon-512.png", 512, False, True),
        ("icon-maskable-512.png", 512, True, False),
        ("apple-touch-icon.png", 180, False, False),
        ("favicon-32.png", 32, False, True),
    ]
    for name, size, maskable, rounded in specs:
        img = make_icon(size, maskable=maskable, rounded=rounded)
        img.save(os.path.join(OUT, name), "PNG", optimize=True)
        print("wrote", name)


if __name__ == "__main__":
    main()
