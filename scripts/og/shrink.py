"""Palette-quantize public/og.png so the share image stays well under 200 KB.
Needs Pillow (pip install pillow). Usage: python3 scripts/og/shrink.py"""
from PIL import Image
import os

path = os.path.join(os.path.dirname(__file__), "..", "..", "public", "og.png")
im = Image.open(path).convert("RGB")
im.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(path, optimize=True)
print(os.path.getsize(path), "bytes")
