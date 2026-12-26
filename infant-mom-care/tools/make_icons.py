"""육아 수첩 · 영유아 엄마 도우미 — PWA 아이콘 생성 (PIL, 외부 의존 없음).

실행: python3 infant-mom-care/tools/make_icons.py
출력: infant-mom-care/icons/icon-192.png · icon-512.png · icon-maskable-512.png · apple-touch-icon.png · favicon-32.png

모티프는 앱 머리글의 새싹(brandMark)과 같은 색이다 — 웜밀크(#F5EEE2) 밤 수유등 바탕 위
세이지 새싹 한 줄기와 소프트 코랄 해(수유등) 한 점.
"""
import math
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "icons")
os.makedirs(OUT, exist_ok=True)

MILK = (245, 238, 226, 255)      # #F5EEE2
MILK_DEEP = (234, 224, 207, 255) # #EAE0CF
SAGE = (78, 93, 58, 255)         # #4E5D3A
SAGE_DEEP = (70, 85, 58, 255)    # #46553A
CORAL = (168, 64, 43, 255)       # #A8402B
CORAL_SOFT = (248, 221, 211, 255)  # #F8DDD3


def leaf(d, base, tip, width, fill):
    """두 원호 사이의 잎(렌즈꼴) — base에서 tip까지."""
    bx, by = base
    tx, ty = tip
    mx, my = (bx + tx) / 2.0, (by + ty) / 2.0
    dx, dy = tx - bx, ty - by
    L = math.hypot(dx, dy) or 1.0
    nx, ny = -dy / L, dx / L
    n = 24
    pts = []
    # 한쪽 배
    for i in range(n + 1):
        t = i / n
        px = (1 - t) ** 2 * bx + 2 * (1 - t) * t * (mx + nx * width) + t * t * tx
        py = (1 - t) ** 2 * by + 2 * (1 - t) * t * (my + ny * width) + t * t * ty
        pts.append((px, py))
    # 반대쪽 배 (tip → base)
    for i in range(n + 1):
        t = i / n
        px = (1 - t) ** 2 * tx + 2 * (1 - t) * t * (mx - nx * width) + t * t * bx
        py = (1 - t) ** 2 * ty + 2 * (1 - t) * t * (my - ny * width) + t * t * by
        pts.append((px, py))
    d.polygon(pts, fill=fill)


def make_icon(size, maskable=False, rounded=False):
    S = size * 4  # supersample
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if rounded:
        r = int(S * 0.22)
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=r, fill=MILK)
        inset = int(S * 0.045)
        d.rounded_rectangle([inset, inset, S - inset - 1, S - inset - 1],
                            radius=int(S * 0.185), outline=MILK_DEEP, width=max(1, int(S * 0.012)))
    else:
        d.rectangle([0, 0, S, S], fill=MILK)

    # 수유등 해 — 소프트 코랄 원 + 가운데 진한 코랄 점
    k = 0.56 if maskable else 0.70   # 안전 영역 80% 안에 들어오도록 maskable 은 작게
    cx = S / 2.0
    sun_r = S * k * 0.34
    sun_cy = S * (0.5 - k * 0.24)
    d.ellipse([cx - sun_r, sun_cy - sun_r, cx + sun_r, sun_cy + sun_r], fill=CORAL_SOFT)
    dot_r = sun_r * 0.42
    d.ellipse([cx - dot_r, sun_cy - dot_r, cx + dot_r, sun_cy + dot_r], fill=CORAL)

    # 새싹 — 앱 brandMark(sprout)와 같은 좌표계(24×24)를 k 크기로 옮긴다
    scale = S * k / 24.0
    ox = (S - 24 * scale) / 2.0
    oy = (S - 24 * scale) / 2.0 - S * 0.02

    def X(x):
        return ox + x * scale

    def Y(y):
        return oy + y * scale

    stem_w = max(2, int(round(1.9 * scale)))
    # 줄기: (12,20) → (12,12.2)
    d.line([(X(12), Y(20.2)), (X(12), Y(12.4))], fill=SAGE_DEEP, width=stem_w)
    for ex, ey in [(X(12), Y(20.2)), (X(12), Y(12.4))]:
        rr = stem_w / 2.0
        d.ellipse([ex - rr, ey - rr, ex + rr, ey + rr], fill=SAGE_DEEP)
    # 오른쪽 큰 잎: (12,13) → (19,6.6)
    leaf(d, (X(12), Y(13.2)), (X(19.2), Y(6.4)), 2.6 * scale, SAGE)
    # 왼쪽 잎: (12,15.2) → (6.4,10.0)
    leaf(d, (X(12), Y(15.4)), (X(6.2), Y(10.0)), 2.1 * scale, SAGE)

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
        print("wrote", name, size, os.path.getsize(os.path.join(OUT, name)), "bytes")


if __name__ == "__main__":
    main()
