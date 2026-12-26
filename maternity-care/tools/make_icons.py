"""산모 수첩 · 임신·출산 준비함 — PWA 아이콘 생성 (PIL, 외부 의존 없음).

실행: python3 maternity-care/tools/make_icons.py
출력: maternity-care/icons/icon-192.png · icon-512.png · icon-maskable-512.png · apple-touch-icon.png · favicon-32.png

모티프는 앱 머리글의 '산' 표지와 같은 색이다 — 세이지 그린 천 표지 위에
아이보리 수첩 한 권, 테라코타 책갈피와 하트. (크림·세이지·테라코타)
"""
import math
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "icons")
os.makedirs(OUT, exist_ok=True)

SAGE = (71, 101, 76, 255)        # #47654C
SAGE_DEEP = (53, 81, 60, 255)    # #35513C
SAGE_SOFT = (140, 168, 142, 255) # #8CA88E
IVORY = (255, 253, 247, 255)     # #FFFDF7
TERRA = (168, 88, 63, 255)       # #A8583F
CREAM = (251, 245, 234, 255)     # #FBF5EA


def heart_points(cx, cy, s, n=120):
    """하트 곡선(파라메트릭) → 점 목록. s = 1일 때 대략 지름 2s."""
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((cx + x * s / 16.0, cy - y * s / 16.0))
    return pts


def rr(d, box, r, **kw):
    d.rounded_rectangle([int(round(v)) for v in box], radius=int(round(r)), **kw)


def make_icon(size, maskable=False, rounded=False):
    S = size * 4  # supersample
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # 바탕: 세이지 표지 (maskable·apple 은 꽉 찬 사각형, 나머지는 둥근 사각형)
    if rounded:
        r = int(S * 0.22)
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=r, fill=SAGE)
        inset = int(S * 0.045)
        d.rounded_rectangle([inset, inset, S - inset - 1, S - inset - 1],
                            radius=int(S * 0.185), outline=SAGE_DEEP, width=max(1, int(S * 0.012)))
    else:
        d.rectangle([0, 0, S, S], fill=SAGE)

    # 수첩 — 안전 영역(80%) 안에 들어오도록 maskable 은 작게
    k = 0.60 if maskable else 0.72          # 수첩 높이 비율
    bw = S * k * 0.74                       # 너비
    bh = S * k                              # 높이
    x0 = (S - bw) / 2.0
    y0 = (S - bh) / 2.0
    # 표지 뒤 옅은 그림자
    rr(d, (x0 + S * 0.018, y0 + S * 0.018, x0 + bw + S * 0.018, y0 + bh + S * 0.018),
       S * 0.085, fill=SAGE_DEEP)
    # 아이보리 표지
    rr(d, (x0, y0, x0 + bw, y0 + bh), S * 0.085, fill=IVORY)
    # 책등(왼쪽 세로 띠)
    spine_w = bw * 0.17
    d.rectangle([int(x0 + S * 0.03), int(y0 + S * 0.028), int(x0 + S * 0.03 + spine_w), int(y0 + bh - S * 0.028)], fill=SAGE_SOFT)
    # 책등 점선(재봉선) — 작은 점 3개
    dot_r = max(1, int(S * 0.012))
    for j in range(3):
        cy = y0 + bh * (0.28 + 0.22 * j)
        cx = x0 + S * 0.03 + spine_w / 2.0
        d.ellipse([cx - dot_r, cy - dot_r, cx + dot_r, cy + dot_r], fill=IVORY)
    # 테라코타 책갈피 (오른쪽 위)
    rib_w = bw * 0.15
    rx1 = x0 + bw - S * 0.045
    rx0 = rx1 - rib_w
    ry0 = y0 + S * 0.028
    ry1 = y0 + bh * 0.42
    d.polygon([(rx0, ry0), (rx1, ry0), (rx1, ry1), ((rx0 + rx1) / 2.0, ry1 - rib_w * 0.62), (rx0, ry1)], fill=TERRA)
    # 하트 (표지 가운데 — 책등 오른쪽 영역)
    hcx = x0 + S * 0.03 + spine_w + (bw - S * 0.03 - spine_w) / 2.0 - bw * 0.06
    hcy = y0 + bh * 0.56
    hs = bw * 0.27
    d.polygon(heart_points(hcx, hcy, hs), fill=TERRA)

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
