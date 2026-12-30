"""2027 아이맞이·아동기본수당 — PWA 아이콘 생성 (PIL, 외부 의존 없음).

실행: python3 child-benefit-2027/tools/make_icons.py
출력: child-benefit-2027/icons/icon-192.png · icon-512.png · icon-maskable-512.png
      apple-touch-icon.png · favicon-32.png

모티프: 따뜻한 로즈(코랄) 바탕 위에 크림빛 새싹 두 잎과 앰버빛 씨앗(수당).
Buttercream & Rose-Cream 팔레트(#C96859 · #FFF2E6 · #D9822B).
"""
import math
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(os.path.dirname(HERE), "icons")
os.makedirs(OUT, exist_ok=True)

ROSE = (201, 104, 89, 255)       # #C96859
ROSE_DEEP = (169, 78, 64, 255)   # #A94E40
ROSE_LIGHT = (214, 126, 111, 255)
CREAM = (255, 244, 233, 255)     # #FFF4E9
AMBER = (244, 197, 124, 255)     # #F4C57C


def rr(d, box, r, **kw):
    d.rounded_rectangle([int(round(v)) for v in box], radius=int(round(r)), **kw)


def leaf(d, cx, cy, rx, ry, angle_deg, fill):
    """회전한 잎(타원) 하나를 폴리곤으로 그린다."""
    pts = []
    a = math.radians(angle_deg)
    ca, sa = math.cos(a), math.sin(a)
    for i in range(90):
        t = 2 * math.pi * i / 90
        x = rx * math.cos(t)
        y = ry * math.sin(t)
        pts.append((cx + x * ca - y * sa, cy + x * sa + y * ca))
    d.polygon(pts, fill=fill)


def make_icon(size, maskable=False, rounded=True):
    S = size * 4  # supersample
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # 바탕: 로즈 (maskable·apple 은 꽉 찬 사각형, 나머지는 둥근 사각형)
    if rounded:
        rad = int(S * 0.23)
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=rad, fill=ROSE)
        inset = int(S * 0.055)
        d.rounded_rectangle([inset, inset, S - inset - 1, S - inset - 1],
                            radius=int(S * 0.185), outline=ROSE_DEEP,
                            width=max(1, int(S * 0.012)))
    else:
        d.rectangle([0, 0, S, S], fill=ROSE)
        # 부드러운 상단 하이라이트
        d.ellipse([int(-S * 0.3), int(-S * 0.55), int(S * 0.9), int(S * 0.45)], fill=ROSE_LIGHT)

    k = 0.60 if maskable else 0.76   # 모티프 크기 비율 (maskable 안전영역 80% 안쪽)
    cx, cy = S / 2.0, S / 2.0

    # 씨앗(앰버 원) — 오른쪽 위
    seed_r = S * k * 0.095
    sx, sy = cx + S * k * 0.235, cy - S * k * 0.215
    d.ellipse([sx - seed_r, sy - seed_r, sx + seed_r, sy + seed_r], fill=AMBER)

    # 줄기
    sw = max(2, int(S * k * 0.05))
    d.line([(cx, cy + S * k * 0.40), (cx, cy - S * k * 0.02)], fill=CREAM, width=sw)
    for dy in (0.10, 0.24):
        d.ellipse([cx - sw * 0.75, cy + S * k * dy - sw * 0.75, cx + sw * 0.75, cy + S * k * dy + sw * 0.75], fill=CREAM)

    # 두 잎 (크림색)
    lrx, lry = S * k * 0.205, S * k * 0.105
    leaf(d, cx + lrx * 0.62, cy - S * k * 0.145, lrx, lry, -34, CREAM)
    leaf(d, cx - lrx * 0.62, cy + S * k * 0.05, lrx, lry, 34, CREAM)

    out = img.resize((size, size), Image.LANCZOS)
    return out


def main():
    make_icon(192, maskable=False, rounded=True).save(os.path.join(OUT, "icon-192.png"))
    make_icon(512, maskable=False, rounded=True).save(os.path.join(OUT, "icon-512.png"))
    make_icon(512, maskable=True, rounded=False).save(os.path.join(OUT, "icon-maskable-512.png"))
    make_icon(180, maskable=True, rounded=False).convert("RGB").save(os.path.join(OUT, "apple-touch-icon.png"))
    make_icon(32, maskable=False, rounded=True).save(os.path.join(OUT, "favicon-32.png"))
    print("icons written to", OUT)


if __name__ == "__main__":
    main()
