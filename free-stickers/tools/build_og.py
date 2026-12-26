#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Builds assets/og-cover.png (1200x630) for the K-Life Free Sticker pack page."""
import glob
import os

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FONTS = "/workspace/.fonts"
SERIF = os.path.join(FONTS, "NotoSerifKR-700.ttf")
SANS_B = os.path.join(FONTS, "Pretendard-Bold.ttf")
SANS_M = os.path.join(FONTS, "Pretendard-Medium.ttf")

W, H = 1200, 630
PAPER = (250, 247, 240)
INK = (27, 58, 49)
MUTED = (115, 107, 94)
ACCENT = (210, 96, 58)
PANEL = (243, 237, 225)

img = Image.new("RGB", (W, H), PAPER)
d = ImageDraw.Draw(img)

# left editorial block
d.rectangle([64, 70, 118, 75], fill=ACCENT)
f_eyebrow = ImageFont.truetype(SANS_B, 17)
f_h1 = ImageFont.truetype(SERIF, 60)
f_sub = ImageFont.truetype(SANS_M, 21)
f_chip = ImageFont.truetype(SANS_B, 18)

d.text((64, 92), "K-LIFE FREE STICKERS  ·  2026–2027", font=f_eyebrow, fill=MUTED)
d.text((64, 140), "K-라이프", font=f_h1, fill=INK)
d.text((64, 212), "무료 스티커 20종", font=f_h1, fill=INK)
# accent rule
d.rectangle([64, 300, 190, 305], fill=ACCENT)
d.text((64, 326), "다이어리 · 카페 · 일상 꾸미기", font=f_sub, fill=MUTED)
d.text((64, 358), "투명 PNG 1024 × 1024  +  SVG 벡터", font=f_sub, fill=MUTED)

# badge chip
d.rounded_rectangle([64, 430, 268, 484], radius=27, fill=INK)
d.text((92, 445), "무료 · 0원 · 광고 없음", font=f_chip, fill=(250, 247, 240))

# right: 5 x 2 stickers on a soft panel
thumbs = sorted(glob.glob(os.path.join(ROOT, "assets", "thumb", "*.png")))[:10]
cols, rows, cell, gap = 5, 2, 118, 12
gx, gy = 520, 140
panel_w = cols * cell + (cols - 1) * gap + 44
panel_h = rows * cell + (rows - 1) * gap + 44
d.rounded_rectangle([gx, gy, gx + panel_w, gy + panel_h], radius=28, fill=PANEL)
for i, tp in enumerate(thumbs):
    r, c = divmod(i, cols)
    t = Image.open(tp).convert("RGBA").resize((cell, cell), Image.LANCZOS)
    img.paste(t, (gx + 22 + c * (cell + gap), gy + 22 + r * (cell + gap)), t)

d.text((64, 560), "hyunseok1220.github.io/korean-name-hangul-studio/free-stickers/", font=ImageFont.truetype(SANS_M, 16), fill=MUTED)

out = os.path.join(ROOT, "assets", "og-cover.png")
img.save(out, "PNG", optimize=True)
print("wrote", out, os.path.getsize(out) // 1024, "KB")
