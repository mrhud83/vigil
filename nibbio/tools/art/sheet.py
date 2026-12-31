#!/usr/bin/env python3
"""Labelled contact sheet. usage: python3 -I sheet.py OUT.jpg CELL COLS files..."""
import sys, os
from PIL import Image, ImageDraw
Image.MAX_IMAGE_PIXELS = None
out, cell, cols, files = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
rows = -(-len(files) // cols); S = Image.new('RGB', (cols * cell, rows * (cell + 14)), (20, 20, 20)); d = ImageDraw.Draw(S)
for i, f in enumerate(files):
    im = Image.open(f).convert('RGB'); im.thumbnail((cell, cell), Image.LANCZOS); x, y = i % cols * cell, i // cols * (cell + 14)
    S.paste(im, (x, y + 14)); d.text((x + 2, y + 1), os.path.basename(f).rsplit('.', 1)[0][:cell // 6], fill=(255, 255, 0))
S.save(out, quality=88)
