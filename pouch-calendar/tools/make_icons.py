"""내 파우치 캘린더 — PWA 아이콘 생성 (PIL, 외부 의존 없음).

실행: python3 pouch-calendar/tools/make_icons.py
출력: pouch-calendar/icons/icon-192.png · icon-512.png · icon-maskable-512.png · apple-touch-icon.png · favicon-32.png

모티프: 웜 아이보리 바탕 위 로즈골드 파우치 + 골드 스파클.
"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "icons")
os.makedirs(OUT, exist_ok=True)

IVORY = (251, 246, 238, 255)     # #FBF6EE
IVORY_2 = (246, 239, 227, 255)   # #F6EFE3
ROSE = (183, 110, 121, 255)      # #B76E79
ROSE_DEEP = (156, 85, 97, 255)   # #9C5561
ROSE_SOFT = (244, 227, 226, 255) # #F4E3E2
GOLD = (201, 162, 122, 255)      # #C9A27A
CHARCOAL = (42, 37, 34, 255)     # #2A2522


def make_icon(size, maskable=False, rounded=False):
    S = size * 4
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if rounded:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=IVORY)
    else:
        d.rectangle([0, 0, S, S], fill=IVORY)

    # 안쪽 아이보리 패널 + 헤어라인
    inset = int(S * 0.065)
    d.rounded_rectangle(
        [inset, inset, S - inset - 1, S - inset - 1],
        radius=int(S * 0.17),
        fill=IVORY_2,
        outline=(231, 220, 203, 255),
        width=max(1, int(S * 0.010)),
    )

    scale = (0.56 if maskable else 0.68) * S / 40.0
    ox = (S - 40 * scale) / 2.0
    oy = (S - 40 * scale) / 2.0

    def X(x):
        return ox + x * scale

    def Y(y):
        return oy + y * scale

    # 손잡이 아치 (파우치 클래습)
    d.arc(
        [X(14.2), Y(8.4), X(25.8), Y(22.4)],
        start=180, end=360,
        fill=ROSE_DEEP,
        width=max(2, int(1.9 * scale)),
    )

    # 파우치 본체 (둥근 사각형)
    d.rounded_rectangle(
        [X(7.0), Y(15.6), X(33.0), Y(32.6)],
        radius=int(5.2 * scale),
        fill=ROSE,
    )

    # 윗 덮개의 부드러운 곡선 하이라이트
    d.rounded_rectangle(
        [X(7.0), Y(15.6), X(33.0), Y(22.4)],
        radius=int(5.2 * scale),
        fill=ROSE_DEEP,
    )
    d.rounded_rectangle(
        [X(7.0), Y(20.4), X(33.0), Y(32.6)],
        radius=int(5.2 * scale),
        fill=ROSE,
    )
    d.rounded_rectangle(
        [X(7.0), Y(15.6), X(33.0), Y(20.4)],
        radius=int(2.4 * scale),
        fill=ROSE_DEEP,
    )

    # 클래스프 (가운데 골드 버튼)
    cx, cy, cr = 20.0, 20.4, 2.3
    d.ellipse([X(cx - cr), Y(cy - cr), X(cx + cr), Y(cy + cr)], fill=GOLD)
    d.ellipse([X(cx - 0.9), Y(cy - 0.9), X(cx + 0.9), Y(cy + 0.9)], fill=IVORY)

    # 라벨 태그 (아이보리 작은 사각형)
    d.rounded_rectangle(
        [X(12.0), Y(25.2), X(28.0), Y(28.6)],
        radius=int(1.2 * scale),
        fill=ROSE_SOFT,
    )
    d.rounded_rectangle(
        [X(14.2), Y(26.4), X(22.0), Y(27.4)],
        radius=int(0.5 * scale),
        fill=ROSE_DEEP,
    )

    # 골드 스파클 (오른쪽 위 4-point star)
    sx, sy, sr = 31.0, 9.4, 3.0
    star = [
        (X(sx), Y(sy - sr)), (X(sx + sr * 0.30), Y(sy - sr * 0.30)),
        (X(sx + sr), Y(sy)), (X(sx + sr * 0.30), Y(sy + sr * 0.30)),
        (X(sx), Y(sy + sr)), (X(sx - sr * 0.30), Y(sy + sr * 0.30)),
        (X(sx - sr), Y(sy)), (X(sx - sr * 0.30), Y(sy - sr * 0.30)),
    ]
    d.polygon(star, fill=GOLD)

    # 왼쪽 아래 작은 차콜 점 (D-Day 감각)
    d.ellipse([X(6.2), Y(31.0), X(8.6), Y(33.4)], fill=CHARCOAL)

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
