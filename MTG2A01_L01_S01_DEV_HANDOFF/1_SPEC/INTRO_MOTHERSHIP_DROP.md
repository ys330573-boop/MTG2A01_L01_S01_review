# Space Race intro: "Mothership Drop" — layered assets for GSAP + parallax

## 0. Read this first: how to make the images

The animation is built **in code** (GSAP) by moving many separate pieces at different depths (parallax). So I do **not** want a finished scene. I need **each piece as its own image**.

Rules for every image:

1. **One asset per image.** Only the object named in that row. No scene, no other objects, no text, no frame or border.
2. **Transparent background** (PNG with real alpha). Do not paint a checkerboard, a colour, a floor, a sky or a glow area behind the object.
3. **No cast shadow on the ground** and no ground line. The object floats on transparency.
4. **Centred and fully inside the canvas**, nothing cut off, with about 8% empty margin on every side.
5. **Same style for all assets** (section 2), so the pieces match when combined.
6. **Exact canvas size** as listed. Front view, flat 2D, no perspective tilt unless stated.
7. **Sprite sheets** follow the sprite rules in section 5 exactly.

Make the assets in the order of section 4. Name each file as listed. If you cannot make an asset with a transparent background, say so instead of adding a background.

If your image tool cannot make the exact canvas size:

- **Single images:** make it at the **same aspect ratio** at the largest size you can. The developer scales it.
- **Sprite sheets:** make **each frame as its own image** instead (for example `sp_flame_01.png` … `sp_flame_06.png`), all the same size with the object in the same place. The developer joins them into a sheet.

## 1. What the animation is (for context only, do not draw it)

A huge friendly mothership glides down out of a purple nebula and stops above a grey moon. A teal tractor beam switches on. The camera zooms far out, then dives down to three launch pads, where three racer pods drop out of the beam and bounce into place. Then a countdown: 3 · 2 · 1 · GO!

It opens the reward game of a Grade 2 maths lesson (children aged 7–8, Hindi-medium, low-cost Android phones). It must feel exciting, never scary.

## 2. Shared style (all assets)

| Item | Rule |
|---|---|
| Style | Flat 2D cartoon vector look, clean shapes, soft cel shading (one light tone + one shadow tone), friendly and rounded. No photo-realism, no 3D render, no grain. |
| Outline | Dark navy outline `#141B3A`, about 6 px at the delivered size, on all solid objects (not on stars, nebula or beam). |
| Light | Light comes from the top-left. |
| Palette | Navy `#2A3566`, slate blue `#46549A`, glass `#9FD8FF`, amber `#FFB020`, teal `#3FE0C5`, moon grey `#8D93B8` / `#5D638C`, white `#EEF2FB`. |
| Creatures | Dino green `#5BC236` / `#2F8A1E`, Alien purple `#B48BEA` / `#7A55B8`, Dragon orange `#FF9A2E` / `#D0651A`. |

## 3. The layers (back to front)

Each layer moves at its own speed. `d` is its depth: `0` = stays with the sky, `1` = the main action, `> 1` = foreground that rushes past the camera.

| Layer | Depth `d` | What it holds | Asset files |
|---|---|---|---|
| L0 Sky | 0 | Sky colour gradient | **None:** drawn in code (`#120B3A` → `#06081E`) |
| L1 Far stars | 0.08 | Tiny stars | `l1_stars_far.png` |
| L2 Nebula | 0.28 | Soft coloured clouds + some brighter stars | `l2_nebula_purple.png`, `l2_nebula_teal.png`, `l2_nebula_magenta.png`, `l2_stars_warm.png` |
| L3 Planet | 0.55 | One distant planet | `l3_planet_blue.png` |
| L4 Action | 1.0 | Mothership (in parts), moon, pads, racers | see section 4 |
| L5 Foreground | 1.35 | Big soft dust specks | `l5_dust.png` |
| HUD | screen | Countdown 3 · 2 · 1 · GO! | **None:** drawn in code with the game font |

Lane dashes and the start line are also drawn in code; no images are needed for them.

## 4. Asset list with prompts

Sizes are the delivered canvas size in pixels (2× the on-screen size, for sharp phones). "Pivot" is the point the animation rotates or scales around, given as a fraction of the canvas (0,0 = top-left).

### L1–L3: background pieces (each one transparent)

| File | Canvas | Pivot | Prompt |
|---|---|---|---|
| `l1_stars_far.png` | 2048 × 2048, **seamless tile** | — | Scattered tiny white and pale-blue stars of different sizes (1–4 px) and brightness, about 250 stars, evenly spread. The pattern must tile seamlessly on all four edges. Transparent background, stars only. |
| `l2_nebula_purple.png` | 1600 × 800 | 0.5, 0.5 | One soft, cloud-like nebula blob in violet `#6B3FD1`, very blurred edges that fade fully to transparent, 55% opacity at the centre. Nothing else. |
| `l2_nebula_teal.png` | 1400 × 700 | 0.5, 0.5 | Same as above in teal `#1FB5C9`, 40% opacity at the centre. |
| `l2_nebula_magenta.png` | 1800 × 600 | 0.5, 0.5 | Same as above, wider and flatter, in magenta `#B0389C`, 35% opacity at the centre. |
| `l2_stars_warm.png` | 2048 × 1024 | — | About 90 slightly bigger warm-white stars (3–6 px), a few with a tiny 4-point sparkle. Transparent background, stars only. |
| `l3_planet_blue.png` | 512 × 512 | 0.5, 0.5 | A distant cartoon planet, blue `#2E66D8`, one lighter curved band across it, a thin pale-blue rim light on the top-left edge. Round, centred, no rings, no stars around it. |

### L4: the moon and the pads

| File | Canvas | Pivot | Prompt |
|---|---|---|---|
| `l4_moon_surface.png` | 4096 × 1024 | 0.5, 0 (top-centre) | The top of a huge grey moon seen from the side: a very wide, gently curved horizon (like the top slice of a giant circle) in `#8D93B8` with darker `#5D638C` shallow oval craters. The curved top edge is the horizon; below it the moon fills to the bottom of the canvas. Everything above the curved edge is transparent. |
| `l4_launch_pad.png` | 512 × 160 | 0.5, 0.5 | One round launch pad seen at a low angle (a flat ellipse): metal grey ring, glowing teal `#3FE0C5` centre, four small amber lights on the rim. Used three times. |

### L4: the mothership, in separate parts

The mothership is built from parts so the lights, glow and beam can animate on their own. **All parts use the same canvas size (1600 × 480) and the same position of the hull**, so they line up exactly when stacked.

| File | Canvas | Pivot | Prompt |
|---|---|---|---|
| `l4_ship_hull.png` | 1600 × 480 | 0.5, 0.5 | A huge friendly flying saucer carrier, front view: wide flat oval hull in navy `#2A3566` with panel lines, a raised dome on top in slate blue `#46549A`. **No canopy glass, no lights, no glow** (those are separate files). Navy outline. |
| `l4_ship_canopy.png` | 1600 × 480 | 0.5, 0.5 | Only the glass canopy that sits on top of the dome of the hull above: a curved window in `#9FD8FF` with one white shine streak. Same position as on the hull; everything else transparent. |
| `l4_ship_belly_glow.png` | 1600 × 480 | 0.5, 0.5 | Only the soft teal `#3FE0C5` glowing oval under the hull's belly, edges fading to transparent. Same position as on the hull. |
| `l4_ship_lights.png` | sprite sheet, see section 5 | — | The 11 amber rim lights running along the hull's edge, in a chase pattern. |
| `l4_ship_beam.png` | 800 × 1600 | 0.5, 0 (top-centre) | A tractor-beam cone pointing down: narrow at the top, wide at the bottom, teal `#3FE0C5`, about 85% opacity at the top fading to fully transparent at the bottom, a few faint horizontal light rings inside it. No outline. |

### L4: the three racer pods

One pod per creature. Same canvas, same pose, same position, so they line up. **No flame** (the flame is a separate sprite sheet).

| File | Canvas | Pivot | Prompt |
|---|---|---|---|
| `l4_pod_dino.png` | 320 × 480 | 0.5, 0.85 (bottom-centre) | A small, cute cartoon rocket pod standing upright, white body `#EEF2FB`, two short fins in `#2F8A1E`, a round glass dome on the front showing a friendly green `#5BC236` baby dinosaur face (two dot eyes, small smile). Navy outline. No flame, no smoke. |
| `l4_pod_alien.png` | 320 × 480 | 0.5, 0.85 | Same rocket pod, fins `#7A55B8`, dome showing a friendly purple `#B48BEA` alien face with two small antennae. |
| `l4_pod_dragon.png` | 320 × 480 | 0.5, 0.85 | Same rocket pod, fins `#D0651A`, dome showing a friendly orange `#FF9A2E` baby dragon face with two tiny horns. |

### L5: foreground

| File | Canvas | Pivot | Prompt |
|---|---|---|---|
| `l5_dust.png` | 2048 × 2048, seamless tile | — | About 25 large, very soft, pale lavender `#C9D2FF` dust specks (20–60 px), blurred, 30–50% opacity, spread out. Transparent background. |

## 5. Sprite sheets

Use a sprite sheet only for things that change shape while they loop. Everything that just moves, scales or fades is a single image, and GSAP moves it.

**Rules for every sprite sheet:**

- All frames in **one horizontal row**, left to right, in playing order.
- **Every cell the same size**, no gaps and no padding between cells.
- The object sits in **exactly the same place in every cell** (same pivot), so it does not jitter.
- Transparent background in every cell.
- The last frame must loop smoothly back into the first.
- Also tell me the frame count and the frames per second.

| File | Cell size | Frames | Sheet size | FPS | Loop | Prompt |
|---|---|---|---|---|---|---|
| `sp_flame.png` | 128 × 256 | 6 | 768 × 256 | 12 | yes | A cartoon rocket-engine flame pointing **down**, attached at the top-centre of each cell: amber `#FFB020` outer flame, pale yellow `#FFF1B8` inner core. Each frame a slightly different length and flicker shape. Used under every pod and in the ship's engines. |
| `l4_ship_lights.png` | 1600 × 480 | 4 | 6400 × 480 | 8 | yes | Only the 11 round amber `#FFB020` rim lights along the hull's edge (same positions as on `l4_ship_hull.png`), each with a tiny glow. In frame 1 lights 1, 5, 9 are bright and the rest dim; each next frame shifts the bright ones one step to the right (a chase). Everything else transparent. |
| `sp_beam_shimmer.png` | 400 × 800 | 4 | 1600 × 800 | 10 | yes | Three or four faint white-teal light rings moving **down** inside an invisible cone shape (no cone drawn, only the rings), so it can sit over `l4_ship_beam.png`. |
| `sp_land_puff.png` | 384 × 192 | 6 | 2304 × 192 | 18 | **no** (plays once) | A small soft grey-lavender dust puff spreading sideways from the bottom-centre of the cell, from tiny (frame 1) to wide and faded (frame 6). Plays when a pod lands on its pad. |
| `sp_pod_blink_<creature>.png` | 320 × 480 | 4 | 1280 × 480 | 8 | yes, with pauses | Each pod again (dino / alien / dragon), identical to its still image, but the creature's eyes go: open, half, closed, half. Three sheets, one per creature. |

## 6. How the pieces are placed (for the developer)

Coordinates are action-layer units. The mothership rests at `(0, −150)`; the start line is at `y = 1880`; the pads at `x = −430, 0, 430`, `y = 2028`; the moon's horizon at about `y = 2020`.

**Camera model.** One camera `{x, y, z}` moves all layers. Each frame, a layer of depth `d` gets:

`translate(W/2 + shakeX, H/2 + shakeY) scale(1 + (z − 1)·d) translate(−x·d, −y·d)`

So far layers move and zoom less than near ones; that difference is the 2.5D depth. Shake is a separate offset added in screen space.

**Stage** 1333 × 750 design px (16:9), scaled by the game shell.

## 7. Timeline

| t (s) | Duration | What moves | Ease |
|---|---|---|---|
| 0.0 | 1.8 | Camera `{0, −60, 1.2}` → `{0, −150, 1.2}` (slow push) | `power2.out` |
| 0.2 | 1.7 | Mothership group (hull, canopy, glow, lights) `y −1050 → 0` | `power3.out` |
| 1.75 | 0.45 | Shake `x: 0, 12, −10, 7, −3, 0` (landing rumble) | linear |
| 2.0 | 0.4 | Beam + beam shimmer opacity `0 → 0.85` | default |
| 2.6 | 1.4 | Camera → `{0, 820, 0.36}` (wide reveal) | `power2.inOut` |
| 4.0 | 1.5 | Camera → `{0, 1770, 1}` (dive to the start) | `power3.inOut` |
| 4.5 / 4.68 / 4.86 | 0.8 each | Pods drop `y −700 → 0`, fade in, then `sp_land_puff` plays under each | `bounce.out` |
| ≈ 5.6 | 0.5 each | Countdown 3, 2, 1, GO! (scale 1.8 → 1) | `back.out(2)` |
| end | 0.6 | Hold on GO! | — |

Always-on loops: `sp_flame` under each pod; `l4_ship_lights` chase; `sp_beam_shimmer` while the beam is on; `sp_pod_blink_*` every 2–4 s.

## 8. Size and performance

| Rule | Value |
|---|---|
| Delivered files | PNG with alpha, at the sizes above. The developer converts them to WebP. |
| Budget after WebP | All intro images together **≤ 300 KB**. |
| Animate | Only `transform` and `opacity` (no animated blur or filters). |
| Target | 60 fps on a 2 GB RAM Android phone. |
| Reduced motion | No camera moves; fade straight to the final frame. |

## 9. Checklist for the delivered assets

- [ ] Every file is a single object on a **transparent** background, with no checkerboard, sky, floor or shadow.
- [ ] Nothing is cut off at the canvas edge.
- [ ] Mothership parts (hull, canopy, glow, lights) line up exactly when stacked.
- [ ] All three pods have the same size, pose and pivot.
- [ ] Every sprite sheet is one row, equal cells, no gaps, no jitter, and loops smoothly.
- [ ] Star and dust tiles repeat with no visible seams.
- [ ] Colours match section 2; style matches across every file.
