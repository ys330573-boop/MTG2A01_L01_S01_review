"""Cut Aaru & Pari (and the house-building scene) out of the SME's mockups in 2_MOCKUPS.
Background removal = flood fill from the crop border over 'background-like' pixels (light, low-saturation
blue/grey grid), stopping at the characters' dark outlines. Output: transparent PNGs in assets/Images.
Usage: python -I cut_characters.py <handoff_root>"""
import sys, os
from collections import deque
from PIL import Image, ImageFilter
import numpy as np

ROOT = sys.argv[1]
MK = os.path.join(ROOT, "2_MOCKUPS")
OUT = os.path.join(ROOT, "3_CURRENT_BUILD", "assets")   # round 3: flat assets/, WebP (the reference's layout)

def is_bg(px):
    r, g, b = int(px[0]), int(px[1]), int(px[2])
    mx, mn = max(r, g, b), min(r, g, b)
    # light (>=200) and either low saturation or a pale blue (the grid paper / sky)
    if mn >= 188 and (mx - mn <= 40 or (b >= g >= r - 8 and b - r <= 70)):
        return True
    # the boards' orange/yellow border + cream fill (only ever reached from OUTSIDE the outline)
    return (r >= 200 and 120 <= g <= 225 and b <= 150 and r - b >= 100) or (r >= 235 and g >= 220 and b >= 180)

def largest_component(fg):
    h, w = fg.shape
    lab = np.zeros((h, w), np.int32); best, best_n, cur = 0, 0, 0
    for y0 in range(h):
        for x0 in range(w):
            if not fg[y0, x0] or lab[y0, x0]:
                continue
            cur += 1; n = 0; q = deque([(y0, x0)]); lab[y0, x0] = cur
            while q:
                y, x = q.popleft(); n += 1
                for dy in (-1, 0, 1):
                    for dx in (-1, 0, 1):
                        yy, xx = y + dy, x + dx
                        if 0 <= yy < h and 0 <= xx < w and fg[yy, xx] and not lab[yy, xx]:
                            lab[yy, xx] = cur; q.append((yy, xx))
            if n > best_n:
                best, best_n = cur, n
    return lab == best

def key(src, box, out, seeds_extra=(), erode=1, shadow_cut=None, erase=(), post_erase=()):
    im = Image.open(os.path.join(MK, src)).convert("RGBA").crop(box)
    a = np.array(im)
    h, w = a.shape[:2]
    bg = np.zeros((h, w), bool)
    seen = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        q.append((0, x)); q.append((h - 1, x))
    for y in range(h):
        q.append((y, 0)); q.append((y, w - 1))
    for s in seeds_extra:
        q.append(s)
    while q:
        y, x = q.popleft()
        if y < 0 or x < 0 or y >= h or x >= w or seen[y, x]:
            continue
        seen[y, x] = True
        if not is_bg(a[y, x]):
            continue
        bg[y, x] = True
        q.extend(((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)))
    if shadow_cut is not None:
        bg[shadow_cut:, :] = True
    for (x0, y0, x1, y1) in erase:          # crop-local rectangles forced to background
        bg[y0:y1, x0:x1] = True
    fg = largest_component(~bg)
    alpha = np.where(fg, 255, 0).astype(np.uint8)
    m = Image.fromarray(alpha)
    if erode:
        m = m.filter(ImageFilter.MinFilter(3))
    m = m.filter(ImageFilter.GaussianBlur(0.8))
    im.putalpha(m)
    bb = im.getbbox()
    im = im.crop(bb)
    for (x0, y0, x1, y1) in post_erase:     # final-image rectangles (after the bbox trim)
        im.paste((0, 0, 0, 0), (x0, y0, x1, y1))
    out = out.replace(".png", ".webp"); im.save(os.path.join(OUT, out), "WEBP", quality=88, method=6)
    print(out, im.size)

# standing, pointing (slide05_tap_bigger_34_26.png)
key("slide05_tap_bigger_34_26.png", (40, 195, 320, 690), "ch_aaru_point.png",
    erase=[(250, 0, 280, 180), (250, 222, 280, 495)])
key("slide05_tap_bigger_34_26.png", (1350, 222, 1640, 700), "ch_pari_point.png",
    erase=[(0, 0, 22, 178), (0, 215, 22, 478)])
# peeking over a board (slide05_tens_first_34_26.png) — cut at the hands
key("slide05_tens_first_34_26.png", (270, 60, 440, 246), "ch_aaru_peek.png", erase=[(0, 178, 170, 186)])
key("slide05_tens_first_34_26.png", (1235, 75, 1420, 246), "ch_pari_peek.png", erase=[(0, 163, 185, 171), (0, 0, 18, 120)], post_erase=[(0, 100, 31, 140)])

# ---- full-scene crops (no keying): the SME's own scene art, minus the baked-in UI chrome ----
def scene(src, box, out, radius=28):
    from PIL import ImageDraw
    im = Image.open(os.path.join(MK, src)).convert("RGBA").crop(box)
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width - 1, im.height - 1), radius, fill=255)
    im.putalpha(m)
    out = out.replace(".png", ".webp"); im.save(os.path.join(OUT, out), "WEBP", quality=88, method=6)
    print(out, im.size)

# deck slide 8 / T05: Aaru and Pari building houses. Round 3.19: the supplied final art (2_MOCKUPS/art_build_houses.png,
# "Kids Building Glossy Block Houses", 1672x941), used whole. It replaces the crop of the mock-up
# (slide08_build_houses.png, box (222, 40, 1612, 790)) that stood in until the art arrived.
scene("art_build_houses.png", (0, 0, 1672, 941), "sc_build_houses.png")
# (round 2's landing illustration hero_trays is retired: round 3 builds the landing from the cut-out children)
