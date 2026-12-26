"""연애·꾸미기 1분 치트키 — PWA 아이콘 생성 (PIL).

실행: python3 love-glow-guide/tools/make_icons.py
출력: love-glow-guide/icons/*.png

모티프: 아이보리 바탕 위 로즈 버건디 라운드 스퀘어 + 세리프 '1분'.
"""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "icons")
os.makedirs(OUT, exist_ok=True)

IVORY = (246, 241, 231, 255)   # #F6F1E7
ROSE = (122, 31, 51, 255)      # #7A1F33
GOLD = (201, 168, 122, 255)    # #C9A87A

FONT_CANDIDATES = [
    "/workspace/.fonts/NotoSerifKR-700.ttf",
    "/workspace/.fonts/NotoSerifKR-900.ttf",
    "/usr/share/fonts/truetype/noto/NotoSerifCJK-Bold.ttc",
]


def load_font(px):
    for p in FONT_CANDIDATES:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, px)
            except Exception:
                continue
    return ImageFont.load_default()


def centered_text(d, box, text, font, fill):
    x0, y0, x1, y1 = box
    bb = d.textbbox((0, 0), text, font=font)
    w = bb[2] - bb[0]
    h = bb[3] - bb[1]
    tx = x0 + (x1 - x0 - w) / 2 - bb[0]
    ty = y0 + (y1 - y0 - h) / 2 - bb[1]
    d.text((tx, ty), text, font=font, fill=fill)


def make_icon(size, mode="rounded"):
    S = size * 4
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if mode == "maskable":
        d.rectangle([0, 0, S, S], fill=ROSE)
        inset = int(S * 0.20)
        panel = [inset, inset, S - inset, S - inset]
        text = "1분" if size >= 96 else "1"
        centered_text(d, panel, text, load_font(int(S * 0.30)), IVORY)
        # 골드 헤어라인
        lw = max(2, int(S * 0.012))
        y = int(S * 0.70)
        d.rectangle([int(S * 0.40), y, int(S * 0.60), y + lw], fill=GOLD)
        return img.resize((size, size), Image.LANCZOS)

    # 아이보리 바탕
    if mode == "rounded":
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=IVORY)
    else:
        d.rectangle([0, 0, S, S], fill=IVORY)

    m = int(S * 0.09)
    d.rounded_rectangle([m, m, S - m - 1, S - m - 1], radius=int(S * 0.19), fill=ROSE)

    # 얇은 골드 프레임
    m2 = int(S * 0.135)
    lw = max(2, int(S * 0.010))
    d.rounded_rectangle([m2, m2, S - m2 - 1, S - m2 - 1], radius=int(S * 0.15), outline=GOLD, width=lw)

    if size <= 40:
        centered_text(d, [0, 0, S, S], "1", load_font(int(S * 0.56)), IVORY)
        return img.resize((size, size), Image.LANCZOS)

    # '1분' — 1은 크게, 분은 작게
    f_big = load_font(int(S * 0.36))
    f_small = load_font(int(S * 0.25))
    bb1 = d.textbbox((0, 0), "1", font=f_big)
    bbf = d.textbbox((0, 0), "분", font=f_small)
    w1 = bb1[2] - bb1[0]
    wf = bbf[2] - bbf[0]
    gap = int(S * 0.02)
    total = w1 + gap + wf
    x = (S - total) / 2
    # '1' 베이스라인 정렬
    base_y = int(S * 0.60)
    d.text((x - bb1[0], base_y - bb1[3]), "1", font=f_big, fill=IVORY)
    d.text((x + w1 + gap - bbf[0], base_y - bbf[3]), "분", font=f_small, fill=IVORY)

    # 아래 골드 헤어라인 + 작은 하트 점
    ly = int(S * 0.70)
    lw2 = max(2, int(S * 0.008))
    d.rectangle([int(S * 0.34), ly, int(S * 0.66), ly + lw2], fill=GOLD)
    r = int(S * 0.018)
    cx, cy = int(S * 0.50), int(S * 0.78)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=GOLD)

    return img.resize((size, size), Image.LANCZOS)


def main():
    specs = [
        ("icon-192.png", 192, "rounded"),
        ("icon-512.png", 512, "rounded"),
        ("icon-maskable-512.png", 512, "maskable"),
        ("apple-touch-icon.png", 180, "square"),
        ("favicon-32.png", 32, "rounded"),
    ]
    for name, size, mode in specs:
        img = make_icon(size, mode=mode)
        img.save(os.path.join(OUT, name), "PNG", optimize=True)
        print("wrote", name)


if __name__ == "__main__":
    main()
