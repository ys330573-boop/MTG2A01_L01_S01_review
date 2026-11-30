MOTHERSHIP DROP — 2.5D ASSET PACK

Open index.html in a browser to play the animation. It also works over a local
server: python -m http.server 8000 --directory output/mothership-drop-2.5d

DELIVERY
assets/ contains 23 transparent PNG masters at the handoff's exact sizes,
plus 23 optimized WebP files at half the master dimensions (native display
resolution). manifest.json records sizes, pivots, sprite frames, FPS, looping,
and the measured runtime image budget. No background/checkerboard is baked in.

The user's requested 2.5D style replaces the handoff's flat 2D treatment:
rounded dimensional forms, bevels, soft surface shading, glass highlights,
and a consistent upper-left light. These are raster assets, not 3D meshes.

ART AND REGISTRATION
The built-in image_gen tool generated the solid objects and atmospheric art.
prompts.json preserves the exact 2.5D prompt set. source/ preserves generated
originals, including candidates not selected for final delivery. Simple stars,
rim lights, shimmer rings and foreground dust are deterministic geometric
effects so positions, counts and loop phases can be exact.

Ship hull, canopy, glow and lights share a 1600 x 480 registration canvas.
The 11 light centers run from x=220 to 1380 in 116-pixel increments, y=290.
All pods share a 320 x 480 canvas and (0.5, 0.85) pivot. Each still is exactly
the first frame of its corresponding blink sheet. Generated sprite artwork
is cropped to its principal silhouette and registered before sheet packing.
Small internal differences between AI-generated blink frames may remain;
their outer canvases and bounding boxes are fixed. No animation is baked
into a flattened scene image.

ANIMATION
The preview uses bundled GSAP, a 1333 x 750 design stage, depth-based parallax,
transform/opacity animation, transform-stepped sprites, staggered bounce
landings, 3 / 2 / 1 / GO!, replay, pause, scrubbing and reduced motion.
Reduced motion immediately seeks the final layout and fades it in without
camera motion. Hidden tabs pause playback. The preview is standalone and
does not modify the existing lesson or publish/deploy any changes.

The wide camera shot uses y=900, z=0.30 to keep both the ship and moon inside
the frame. The beam dims after landing and engine flames stop at touchdown.
The start-line graphic sits on the visible moon surface at y=2090. These are
small staging adjustments to the original timing/placement spec.

SPRITES
sp_flame: 6 frames, 128 x 256 cells, 12 fps, loop.
l4_ship_lights: 4 frames, 1600 x 480 cells, 8 fps, loop.
sp_beam_shimmer: 4 frames, 400 x 800 cells, 10 fps, loop.
sp_land_puff: 6 frames, 384 x 192 cells, 18 fps, play once.
sp_pod_blink_dino/alien/dragon: 4 frames, 320 x 480 cells, 8 fps,
open / half / closed / half, with a 2.75-second open-eye pause.

REBUILD AND CHECK
python package_assets.py     (Pillow, numpy, scipy)
python verify_preview.py     (Pillow, Playwright, Chromium)
verification.json records the latest checks. screenshots/ contains the key
animation beats; asset-collection.png shows the whole asset gallery.
Android 2 GB / 60 fps performance has not been measured on physical hardware.
PNG masters and generated originals are outside the 300 KB runtime budget.
