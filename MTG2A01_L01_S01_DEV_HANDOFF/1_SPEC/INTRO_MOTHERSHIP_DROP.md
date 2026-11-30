# Space Race intro: "Mothership Drop" (animation brief)

## 0. What I need back from you

This is a brief for a short opening animation in a children's maths game. Please return **one improved Markdown file in the same section structure**, written so a developer can build it without guessing. Specifically:

1. Tighten the story beats so the shot feels cinematic and exciting (not scary) for 7–8-year-olds.
2. Give every beat exact timings, GSAP eases and the properties that move, in the tables of sections 6 and 7.
3. Improve the art direction in section 5 (shapes, colours, light) while staying inside the constraints in section 3.
4. Answer the open questions in section 11 with a recommendation each.
5. Keep every hard constraint in section 3. If you think one should change, say so in a "Proposed changes" section at the end instead of breaking it.

Do not write the implementation code. A developer will build from your spec.

## 1. Context

- **Product:** SwiftPAL lesson MTG2A01_L01_S01, «कौन-सी संख्या बड़ी?» (comparing 2-digit numbers with < and >). Grade 2, Hindi-medium, played on low-cost Android phones and tablets, often on slow data.
- **Where the intro sits:** the lesson ends with a reward game, the **Space Race**. Today that screen opens on a picker ("अपने साथी को चुनिए", choose your companion). The child picks one of three creature racers, taps "शुरू करें" (start), then flies up through 5 number asteroids, clearing each one by choosing < or >, until they reach a space station (the finish).
- **What the intro does:** it plays when the Space Race screen opens, before the race. It ends on the three creature racers sitting on their launch pads. That frame should hand over to the picker or the race (see section 11).

## 2. The shot in one paragraph

Deep space, purple nebula, stars. A shadow grows at the top of the screen and a huge, friendly **mothership** glides down out of the nebula, rim lights blinking, and settles above a grey moon with a soft rumble. It holds for a moment, then switches on a teal **tractor beam**. The camera **pulls far back**: the mothership becomes small and we see the moon, its three launch pads and the start line in one frame. Then the camera **dives down** to the pads as the **three racer pods drop out of the beam and bounce** onto them, one after another. **3 · 2 · 1 · GO!**

## 3. Hard constraints

| Constraint | Value |
|---|---|
| Look | **2.5D**: flat vector art on several depth layers. No 3D engine, no WebGL. |
| Format | Inline **SVG** only. No raster images, no video, no Lottie. |
| Animation | **GSAP 3.12.5 core** (`gsap.min.js`, ≈ 28 KB gzipped, loaded once). No paid plugins, no ScrollTrigger. One `gsap.timeline()` drives everything. |
| Parallax | A single camera object `{x, y, z}` moves every layer (formula in section 4). |
| Size budget | Intro art **≤ 10 KB gzipped**; intro script (excluding GSAP) **≤ 4 KB gzipped**. The prototype's art came to ≈ 6 KB. |
| Length | **6–7.5 s** in total, including the countdown. |
| Stage | Design size **1333 × 750** px (16:9), scaled to fit the screen by the game shell. Everything is placed in those design pixels. |
| Performance | 60 fps on a 2 GB RAM Android phone. Animate only `transform` and `opacity`. At most 6 layers and about 300 stars in total. **No live `feGaussianBlur` on large shapes**; fake nebula glow with radial gradients instead. |
| Accessibility | With `prefers-reduced-motion`, skip the camera moves and fade straight to the final frame. |
| Tone | Exciting, never frightening: no alarms, no red danger lights, gentle shake only. |
| Language | Any on-screen text is Hindi or numerals. "GO!" may stay in English. |

## 4. Camera model (how the 2.5D parallax works)

- Each layer has a depth `d`: `0` = pinned to the sky, `1` = the action plane (ship, moon, racers), `> 1` = foreground that rushes past.
- The camera is `{x, y, z}` in action-plane units, where `z` is zoom (`1` = normal, `< 1` = zoomed out).
- Each frame, every layer group gets:

  `translate(W/2 + shakeX, H/2 + shakeY) scale(1 + (z − 1)·d) translate(−x·d, −y·d)`

  where `W × H` is the stage. Far layers therefore move and zoom less than near ones; that difference is the depth effect.
- Camera shake is a separate `{x, y}` offset added in screen space, so it never fights the camera tweens.

## 5. Layers and art

All coordinates are action-plane units, with the mothership's resting point at `(0, −150)` and the start line at `y = 1880`.

| # | Depth `d` | Content |
|---|---|---|
| 1 | 0.08 | Far stars: about 260 small white dots, random sizes and opacity. |
| 2 | 0.28 | Nebula: 3 large soft blobs (purple `#6B3FD1`, teal `#1FB5C9`, magenta `#B0389C`) as radial gradients, plus about 90 warm stars. |
| 3 | 0.55 | A distant blue planet (`#2E66D8`) with a light band, to the right. |
| 4 | 1.00 | Action plane: the mothership; the moon surface (a wide grey ellipse with craters, top edge at about `y = 2020`); three launch pads (teal ellipses); dashed lanes and a chequered start line at `y = 1880`; the three racer pods. |
| 5 | 1.35 | Foreground: about 30 large, faint dust specks that streak past during the dive. |
| 6 | screen | The countdown text, not on a layer: it stays fixed in the centre of the screen. |

**Mothership:** a wide saucer-carrier (about 1120 × 240 units): dark navy hull `#2A3566`, a lighter dome `#46549A` with a glass canopy `#9FD8FF`, 11 amber rim lights `#FFB020` blinking in a chase pattern, and a teal belly glow `#3FE0C5` that becomes the tractor beam (a cone with a teal gradient fading to transparent).

**Racer pods:** the game's three creatures, each as a small rocket with a glass dome showing the creature's face colour:

| Creature | Body | Dark (fins) |
|---|---|---|
| Dino (डिनो) | `#5BC236` | `#2F8A1E` |
| Alien (एलियन) | `#B48BEA` | `#7A55B8` |
| Dragon (ड्रैगन) | `#FF9A2E` | `#D0651A` |

They sit at `x = −430, 0, 430`, each with a looping flame (scaleY flicker, 0.12 s).

**Palette:** sky gradient `#120B3A` → `#06081E`; accent amber `#FFB020`; HUD teal `#3FE0C5`; text white with a dark outline.

## 6. Camera keyframes

| Moment | Camera `{x, y, z}` | Shows |
|---|---|---|
| Start | `{0, −60, 1.2}` | Empty nebula; the ship is still above the frame. |
| Arrival hold | `{0, −150, 1.2}` | The whole mothership, filling the width. |
| Wide reveal | `{0, 820, 0.36}` | Mothership small at the top; moon, pads and start line at the bottom. |
| Start line | `{0, 1770, 1.0}` | The three pods on their pads, the start line across the screen. |

## 7. Timeline (prototype values, to refine)

| t (s) | Duration | What moves | Ease |
|---|---|---|---|
| 0.0 | 1.8 | Camera `y −60 → −150` (slow push) | `power2.out` |
| 0.2 | 1.7 | Mothership `y −1050 → 0` (glides down) | `power3.out` |
| 1.75 | 0.45 | Shake `x: 0, 12, −10, 7, −3, 0` (landing rumble) | linear keyframes |
| 2.0 | 0.4 | Tractor beam opacity `0 → 0.85` | default |
| 2.6 | 1.4 | Camera → wide reveal (`y 820, z 0.36`) | `power2.inOut` |
| 4.0 | 1.5 | Camera → start line (`y 1770, z 1`) | `power3.inOut` |
| 4.5 / 4.68 / 4.86 | 0.8 each | Pods drop `y −700 → 0`, opacity `0 → 1`, staggered | `bounce.out` |
| ≈ 5.6 | 0.5 per number | Countdown 3, 2, 1, GO!: each pops in (scale 1.8 → 1, `back.out(2)`), then fades | `back.out(2)` |
| end | 0.6 | Hold on GO! | — |

## 8. Sound cues (optional)

Every cue should be short and light (under 15 KB each, OGG). The game already has its own music and SFX switch, and the intro must respect it.

| t (s) | Cue |
|---|---|
| 0.2 | Low whoosh as the shadow appears. |
| 1.75 | Soft rumble on arrival. |
| 2.0 | Beam hum, fading in. |
| 4.5–4.9 | Three small "boing" landings. |
| Countdown | Beep, beep, beep, higher-pitched "GO". |

## 9. Interaction rules

- **Skip:** after the first 1 s, a tap anywhere jumps the timeline to the last frame.
- **Replay:** the full intro plays the first time only. After "फिर से खेलें" (play again), use the last frame directly, or a 1.5 s short version.
- **Voice:** the companion prompt "अपने साथी को चुनिए" plays after the intro ends, never over it.
- **Taps** on the game are blocked until the intro finishes or is skipped.

## 10. Acceptance checklist

- [ ] Total length 6–7.5 s; skip works after 1 s.
- [ ] Art ≤ 10 KB gzipped; no raster images; GSAP core only.
- [ ] 60 fps on a 2 GB Android phone (no live blur on large shapes).
- [ ] Parallax is visible: the far stars barely move, the foreground dust rushes past.
- [ ] Nothing overlaps the game's top bar or the creature names when the intro hands over.
- [ ] Reduced motion: a fade straight to the final frame.
- [ ] A 7-year-old sees excitement, not danger.

## 11. Open questions

1. **Hand-over:** should the final frame (three pods on pads) **become** the companion picker, so the child taps their pod right there? Or should the intro play **after** "शुरू करें", with the chosen pod in the middle lane and the other two beside it?
2. Should the mothership stay in the sky during the race (small, top of the screen), or fly away after the pods land?
3. Is "GO!" acceptable, or should it be "चलो!"?
4. What does a cheaper "short version" for replays look like?
