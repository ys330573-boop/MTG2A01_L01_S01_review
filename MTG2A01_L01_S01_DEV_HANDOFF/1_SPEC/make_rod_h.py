"""The reference shell's blocks (ananya-goswami/MTG2A01_L03_S01: assets/pv_rod11.webp = a green ten-rod standing,
assets/pv_cube10.webp = a yellow unit cube) are copied verbatim into 3_CURRENT_BUILD/assets/. This lesson's trays
lay the rods flat (SME mock-ups, deck pages 2-4), so the standing rod is turned a quarter left once, here:
its top face becomes the left end and its right side face becomes the top - a flat rod seen from above-left.

    python -I 1_SPEC/make_rod_h.py      ->  3_CURRENT_BUILD/assets/pv_rod11_h.webp
"""
import os
from PIL import Image
A = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "3_CURRENT_BUILD", "assets")
im = Image.open(os.path.join(A, "pv_rod11.webp")).convert("RGBA")
out = im.rotate(90, expand=True)          # PIL: positive = counter-clockwise
out.save(os.path.join(A, "pv_rod11_h.webp"), "WEBP", quality=92, method=6)
print("pv_rod11_h.webp", out.size)
