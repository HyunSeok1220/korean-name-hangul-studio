"""짐로그 10초 — PWA 아이콘 생성 (PIL, 외부 의존 없음).

실행: python3 gym-log-10s/tools/make_icons.py
출력: gym-log-10s/icons/icon-192.png · icon-512.png · icon-maskable-512.png · apple-touch-icon.png · favicon-32.png

모티프: 딥 슬레이트 바탕 위 라임 덤벨 + 시안 펄스 점.
"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "icons")
os.makedirs(OUT, exist_ok=True)

SLATE = (10, 14, 19, 255)      # #0A0E13
SLATE_2 = (22, 32, 45, 255)    # #16202D
LIME = (201, 255, 61, 255)     # #C9FF3D
CYAN = (61, 232, 220, 255)     # #3DE8DC


def make_icon(size, maskable=False, rounded=False):
    S = size * 4
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    r = int(S * 0.22)
    if rounded:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=r, fill=SLATE)
    else:
        d.rectangle([0, 0, S, S], fill=SLATE)

    # 안쪽 슬레이트 패널 (깊이감)
    inset = int(S * 0.06)
    d.rounded_rectangle(
        [inset, inset, S - inset - 1, S - inset - 1],
        radius=int(S * 0.17),
        fill=SLATE_2,
        outline=(35, 48, 65, 255),
        width=max(1, int(S * 0.012)),
    )

    # 40x40 좌표계 → 아이콘
    scale = (0.56 if maskable else 0.68) * S / 40.0
    ox = (S - 40 * scale) / 2.0
    oy = (S - 40 * scale) / 2.0

    def X(x):
        return ox + x * scale

    def Y(y):
        return oy + y * scale

    def R(x0, y0, x1, y1, rad):
        d.rounded_rectangle([X(x0), Y(y0), X(x1), Y(y1)], radius=int(rad * scale), fill=LIME)

    # 바 (중심 축)
    R(9.5, 17.6, 30.5, 22.4, 2.4)

    # 바깥 큰 원판 2장
    R(4.2, 11.6, 9.6, 28.4, 2.6)
    R(30.4, 11.6, 35.8, 28.4, 2.6)

    # 안쪽 작은 원판 2장
    R(10.4, 13.8, 13.6, 26.2, 1.6)
    R(26.4, 13.8, 29.6, 26.2, 1.6)

    # 시안 펄스 점 (오른쪽 위)
    cx, cy, cr = 31.5, 8.8, 2.6
    d.ellipse([X(cx - cr), Y(cy - cr), X(cx + cr), Y(cy + cr)], fill=CYAN)

    # 왼쪽 아래 짧은 펄스 막대 2개
    d.rounded_rectangle([X(5.2), Y(32.4), X(15.8), Y(33.8)], radius=int(0.7 * scale), fill=CYAN)
    d.rounded_rectangle([X(17.2), Y(32.4), X(23.4), Y(33.8)], radius=int(0.7 * scale), fill=(61, 232, 220, 140))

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
