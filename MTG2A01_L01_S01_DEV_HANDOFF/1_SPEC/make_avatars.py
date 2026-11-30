"""Round profile pictures for the tray badges (round 3.4): head + shoulders of Aaru / Pari, cut from the
pointing art the game already ships, on a soft disc. Writes 3_CURRENT_BUILD/assets/ch_{aaru,pari}_face.webp.
   python -I 1_SPEC/make_avatars.py"""
import os
from PIL import Image, ImageDraw
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "3_CURRENT_BUILD", "assets")
S = 192                                  # 2x of the 96px badge
CUTS = {  # source, square crop box (x0, y0, size), disc colour
    "aaru": ("ch_aaru_point.webp", (-8, -18, 230), (205, 228, 255)),
    "pari": ("ch_pari_point.webp", (34, -18, 230), (255, 222, 214)),
}
for kid, (src, (x, y, s), col) in CUTS.items():
    im = Image.open(os.path.join(A, src)).convert("RGBA")
    crop = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    crop.alpha_composite(im.crop((x, y, min(x + s, im.width), min(y + s, im.height))))
    crop = crop.resize((S, S), Image.LANCZOS)
    out = Image.new("RGBA", (S, S), col + (255,))
    out.alpha_composite(crop)
    mask = Image.new("L", (S * 4, S * 4), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, S * 4 - 1, S * 4 - 1), fill=255)
    out.putalpha(mask.resize((S, S), Image.LANCZOS))
    p = os.path.join(A, f"ch_{kid}_face.webp")
    out.save(p, "WEBP", quality=90, method=6)
    print(p, os.path.getsize(p), "B")
