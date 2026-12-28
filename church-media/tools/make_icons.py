"""교회 미디어 · 설교쇼츠·예배 준비함 — PWA 아이콘 생성 (PIL, 외부 의존 없음).

실행: python3 church-media/tools/make_icons.py
출력: church-media/icons/icon-192.png · icon-512.png · icon-maskable-512.png · apple-touch-icon.png · favicon-32.png

모티프는 앱 머리글의 표지(brandMark)와 같다 — 짙은 남색 보드(#1B3350) 위 금빛 '교'(#F2D792),
제목 활자와 같은 함렡(Hahmlet) ExtraBold. 한지(#F3ECDD)는 아이콘 바깥의 앱 바탕색이다.
"""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "icons")
os.makedirs(OUT, exist_ok=True)

NAVY = (27, 51, 80, 255)        # #1B3350 — 짙은 남색 보드
NAVY_SOFT = (44, 76, 114, 255)  # #2C4C72 — 안쪽 테두리
GOLD = (242, 215, 146, 255)     # #F2D792 — 금빛 활자

FONT_CANDIDATES = [
    "/workspace/.fonts/Hahmlet.ttf",
    "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf",
]


def load_font(px):
    for path in FONT_CANDIDATES:
        if os.path.exists(path):
            f = ImageFont.truetype(path, px)
            try:
                f.set_variation_by_name("ExtraBold")
            except Exception:
                pass
            return f
    return ImageFont.load_default()


def draw_glyph(img, d, ch, S, cx, cy, size_frac):
    f = load_font(int(S * size_frac))
    b = d.textbbox((0, 0), ch, font=f)
    d.text((cx - (b[0] + b[2]) / 2.0, cy - (b[1] + b[3]) / 2.0), ch, font=f, fill=GOLD)


def make_icon(size, maskable=False, rounded=True):
    S = size * 4  # supersample
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if rounded:
        r = int(S * 0.225)
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=r, fill=NAVY)
        if size > 48:
            inset = int(S * 0.05)
            d.rounded_rectangle([inset, inset, S - inset - 1, S - inset - 1],
                                radius=int(S * 0.185), outline=NAVY_SOFT, width=max(1, int(S * 0.012)))
    else:
        d.rectangle([0, 0, S, S], fill=NAVY)
        if maskable:
            inset = int(S * 0.06)
            d.rounded_rectangle([inset, inset, S - inset - 1, S - inset - 1],
                                radius=int(S * 0.18), outline=NAVY_SOFT, width=max(1, int(S * 0.012)))

    # maskable 은 안전 영역(가운데 80%) 안에 들어오도록 글자를 작게, 32px 파비콘은 크게
    frac = 0.50 if maskable else (0.66 if size <= 48 else 0.58)
    draw_glyph(img, d, "교", S, S / 2.0, S * 0.49, frac)

    return img.resize((size, size), Image.LANCZOS)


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
        print("wrote", name, size, os.path.getsize(os.path.join(OUT, name)), "bytes")


if __name__ == "__main__":
    main()
