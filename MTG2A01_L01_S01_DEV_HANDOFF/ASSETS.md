# MTG2A01_L01_S01: asset sheet and sprite-sheet brief

**For:** the illustrator and animator making new art for «कौन-सी संख्या बड़ी?», and the developer who
will put it in. **Status:** brief only. The game has not been changed yet.

## Contents

1. Why new art
2. Rules for every file
3. How to deliver a sprite sheet
4. Keep: the shared SwiftPAL shell art
5. Characters: Aaru and Pari
6. Backgrounds
7. Teaching props: blocks, trays, cards, symbols
8. The space-race game
9. Screen-by-screen map
10. Sound
11. What stays in code
12. Priority and checklist

---

## 1. Why new art

The flow and the logic match the SME deck. The pictures do not. Here is what looks weak today:

| Where | Today | Problem |
|---|---|---|
| Story screens T01–T04 | Aaru and Pari are standing cut-outs taken from a mock-up, on a plain grid frame | Frozen pose, no room around them, and no motion when the voice talks about them. The SME mock-up has them sitting on a rug in a room. |
| T05, building houses | One flat picture | Nothing moves while the line «अब दोनों अपने-अपने ब्लॉक्स से घर बनाएँगे» plays |
| Guided G01–G06 and practice P01–P05 | Cream page, flat cards | No setting; reads like a worksheet |
| Ten-rods and unit blocks | **Done (2026-11-26):** the standard shell's glossy green ten-rod and yellow cube (`pv_rod11`, `pv_cube10`), the same blocks as the reference lesson | nothing to draw; see sections 4 and 7 |
| The < > crocodile | Thin green stroke with dots for teeth | Hard to read as a mouth, which is the whole teaching idea |
| Space race | Code-drawn rockets and creatures; a flat pink circle for a planet | Far below the SME mood board (deck page 22): no flight trails, no break-up, no proper station |
| Landing | A courtyard photo behind a bright cartoon | Two styles clash; the mock-up shows the room with the rug |

**Target look:** the SME mock-ups in `2_MOCKUPS/`. That means:

- `slide03_title_screen.png`, `slide04_story_trays_34_26.png`, `slide07_symbol_38_gt_34.png` and `slide08_build_houses.png` for the story.
- `slide22_space_game_moodboard.png` for the game.

---

## 2. Rules for every file

| Rule | Value |
|---|---|
| Stage | **1333 × 750** (landscape). The shell scales it to fit the screen. |
| Draw at | **2×** the size shown on screen (a character shown 320 px tall is drawn 640 px tall) |
| Final format | **WebP**: stills at quality 90, transparent art with alpha. Sprite sheets in WebP too (lossless if under budget, otherwise quality 92). |
| Source files | Also send layered source (PSD / AI / AE / Spine) and the PNG frames, in a `_source/` folder |
| Background | Transparent for everything except backgrounds |
| Outline | Dark warm brown `#3B2412`, about 5 px at 2×. Same weight on every character and prop (the mock-ups use one line weight) |
| Shading | Flat colour plus one soft shadow tone and one small highlight. No gradients on characters. |
| Light | From the top left on every asset, so shadows always fall the same way |
| Text inside art | **None.** Numbers, labels and Hindi text are drawn by the game so the voice can highlight them. Leave clean space where they go. |
| Size budget | Each still ≤ 150 KB. Each sprite sheet ≤ 400 KB. All new art together ≤ 6 MB (the shell already ships about 13 MB). |
| Names | lowercase_snake, prefixes as below, no spaces, no Hindi in file names |

**File prefixes**

| Prefix | Use | Example |
|---|---|---|
| `bg_` | full-screen or panel backgrounds | `bg_story_room.webp` |
| `ch_` | character stills | `ch_pari_peek.webp` |
| `ss_` | sprite sheets | `ss_aaru_sit_idle.webp` |
| `pr_` | teaching props | `pr_rod_h.webp` |
| `ui_` | buttons, panels, cards | `ui_card_number.webp` |
| `sr_` | space-race game art | `sr_asteroid_a.webp` |
| `fx_` | effect sheets | `fx_star_burst.webp` |

**Brand colours already in the build** (match them so new art sits with the shell):

| Token | Hex | Used for |
|---|---|---|
| Navy text | `#0D2A6B` | numbers, titles |
| Frame blue | `#2F7BEA` | frame, outlines, active outline |
| Next yellow | `#FCB717` → `#FFD23F` | Next pill, play button |
| Glow yellow | `#FFE45C` | highlight glow |
| Blocks | green rod / yellow cube | taken from the shell's `pv_rod11` / `pv_cube10` art (sample colours from those files) |
| Correct green | `#2BA84A` | symbol, correct glow |
| Purple | `#8B5BD6` / `#5E3BA6` | < > buttons, "smaller" box |

**Safe zones (stage pixels, 1×).** Keep faces, numbers and important detail out of these areas. The shell draws on top of them.

```
 0                                                                1333
 ┌──────────────────────────────────────────────────────────────────┐ 0
 │ [Swifty head 20-160 x 20-150]  [prompt bar 140-1290 x 45-130]    │   guided / practice
 │                                                                  │
 │        tutorial frame: x 100-1232, y 95-660 (blue rounded)       │
 │                                                                  │
 │ [Swifty + speaker                [Next pill                      │
 │  x 100-270, y 470-660]            x 575-760, y 555-625]          │
 └──────────────────────────────────────────────────────────────────┘ 750
 Game: progress bar x 508-826 y 18-58 · sound x 1240-1305 y 14-78 · < > panel x 472-862 y 575-732
```

---

## 3. How to deliver a sprite sheet

The game plays sheets with CSS `steps()`. That only works if every sheet follows these rules:

1. **Equal cells.** Every frame has the same width and height. No trimming and no packing.
2. **Grid, read left to right, then top to bottom.** Use as few rows as possible. Keep the sheet within **4096 × 4096** (older phones fail above that).
3. **No gaps** between cells. Leave the last cells empty if the grid isn't full, and say so.
4. **Fixed pivot.** The bottom-centre of the character (the seat for sitting poses, the hands' edge line for peeks) sits on the same pixel in every frame. Mark it on frame 1 of the source.
5. **First frame = last frame** for loops, so the loop has no visible jump.
6. **Hold frames** are repeated cells, not timing notes. For example, a blink is 1 open, 1 half, 1 shut, 1 half, then open cells repeated.
7. Send a JSON note with each sheet:

```json
{ "file": "ss_aaru_sit_idle.webp", "cell": [640, 640], "cols": 4, "rows": 3,
  "frames": 12, "fps": 12, "loop": true, "pivot": [320, 610] }
```

**Animated WebP or GIF instead?** Only for stand-alone, self-timed clips such as the end-screen jump the shell already uses. Use a sheet for anything the game has to start, stop or hold on a word.

---

## 4. Keep: the shared SwiftPAL shell art

These come from the standard shell (`ananya-goswami/MTG2A01_L03_S01`). Every lesson uses the same ones. **Do not redraw them for this lesson.**

| File | Size | What it is |
|---|---|---|
| `gif/loader.webp` | 300², 78 frames | loading animation |
| `gif/new_landing_swiftee_anim.webp` | 420×412, 37 frames | Swifty waving on the landing |
| `gif/peeking.webp`, `peeking_tutorial`, `peeking_guided`, `peeking_practice` | 900², ~118 frames | phase-change "peek" transitions (lip-synced to their lines) |
| `gif/sw_head_celebrate_anim`, `sw_head_hint_anim`, `sw_head_tryagain_anim` | 285×260, 36 frames | Swifty head reactions |
| `sw_head_talking/celebrate/hint/tryagain.webp`, `mascot.webp`, `start_mascot.webp` | stills | Swifty heads |
| `last_swifty_end.webp` + `last_swifty_still.webp` | 400×564, 72 frames | end-screen jump |
| `end_screen.webp`, `startnew_bg_plain.webp`, `bg_landing_v3.webp`, `start_card.webp` | stills | shell backgrounds |
| `btn-play-round.svg`, `nudge_hand_new.svg`, `nudge_fx_*.svg`, `bgdeco_*.svg` | vector | play button, hand nudge, decorations |
| `pv_rod11.webp` | 147×987 | **the ten-rod**: ten green cubes standing (the dahai columns of every place-value board) |
| `pv_cube10.webp` | 300×289 | **the unit cube**: one yellow cube |
| `pv_rod11_h.webp` | 987×147 | the same rod laid flat for the trays. Made from `pv_rod11` by `1_SPEC/make_rod_h.py`, not drawn. |
| `fonts/baloo2-600/700/800.woff2` | font | Baloo 2 |
| `sfx/*` | audio | shell sounds and music |

`bg_landing_v3.webp` (the courtyard) **stays in the shell for other lessons**. This lesson's landing gets its own background (`bg_landing_room`, below).

**Retire after the new art lands:** `ch_aaru_point.webp`, `ch_pari_point.webp`, `ch_aaru_peek.webp`, `ch_pari_peek.webp`, `ch_aaru_face.webp`, `ch_pari_face.webp`. These were cut from the mock-ups as stop-gaps. (`sc_build_houses.webp`, T05's scene, is now the supplied final art, `2_MOCKUPS/art_build_houses.png`, round 3.19.)

---

## 5. Characters: Aaru and Pari

**Look (from the mock-ups):**

- **Aaru:** brown messy hair, blue polo shirt, navy shorts.
- **Pari:** black bob, yellow hair clip on her **left** side, coral T-shirt, teal trousers.
- **Both:** about 7 years old, big eyes, open smile.
- **Draw Pari separately; do not mirror Aaru.** The hair clip and the parting must stay on her side.

**Where they stand:** Aaru is always on the **left** facing right, and Pari on the **right** facing left. They face the trays and numbers between them.

**Turnaround (send first, before any animation).** One sheet showing each child:

- front, ¾ and side views;
- sitting cross-legged;
- the peek pose (head and hands over an edge);
- three faces: happy, thinking, proud.

### Sprite sheets: Aaru (Pari has the same set, file names with `pari`)

| Sheet | Frames | fps | Loop | Cell (2×) | Shown on | When it plays |
|---|---|---|---|---|---|---|
| `ss_aaru_sit_idle` | 12 | 12 | yes | 640×640 | landing, T01, T02 | default: breathing plus one blink per loop |
| `ss_aaru_sit_present` | 10 + 6 hold | 12 | no | 640×640 | T01, T02 | on «आरू के पास…» (T01 step 4). Opens a hand toward the tray, holds, then back to idle. |
| `ss_aaru_sit_cheer` | 10 | 12 | no | 640×640 | T02 | when 34 is tapped (correct). Small fist-up, then back to idle. |
| `ss_aaru_sit_think` | 8 | 10 | no | 640×640 | T02 | wrong tap: head tilt, hand to chin |
| `ss_aaru_peek_idle` | 12 | 10 | yes | 480×400 | T03, T04 | looking over the top edge of the panel: blink plus a small bob |
| `ss_aaru_peek_look` | 8 | 12 | no | 480×400 | T03, T04 | eyes and head turn down toward the number being spoken |
| `ss_aaru_build` | 16 | 12 | yes | 720×640 | T05 | picks up a block, places it, reaches for the next |
| `ss_aaru_smile` | 8 | 12 | no | 720×640 | T05 | on «आइए, अब कुछ और…» (step 3): turns to camera and smiles |

**Notes for the animator:**

- **Sitting cells** (640×640) hold the child cross-legged on the rug with the tray in front. **The tray is not part of the character**; the game draws it. Leave the hands where the tray edge sits, about y 470–500 in the cell. Seat pivot: (320, 610).
- **Peek cells** (480×400) are cut at the panel edge. The hands rest on a straight line at y 330 and everything below it is empty. The panel covers the bottom of the cell.
- **Build cells** (720×640) show the child only. The house is a separate sheet (`ss_house_*`, below) so the game can grow it.
- **Mouths stay closed or smiling.** The children never talk; Swifty does. No lip-sync.

### Still images (fallbacks and thumbnails)

| File | Size (2×) | Use |
|---|---|---|
| `ch_aaru_sit.webp`, `ch_pari_sit.webp` | 640×640 | frame 1 of idle, shown before the sheet loads |
| `ch_aaru_peek.webp`, `ch_pari_peek.webp` | 480×400 | peek still (replaces today's cut-out) |
| `ch_aaru_face.webp`, `ch_pari_face.webp` | 192×192, round, soft blue / pink disc | face badge on each child's block tray (T01, T05). Today's are cut from the pointing art by `1_SPEC/make_avatars.py`; draw head + shoulders, centred, smiling, looking at the viewer |

### The block houses (T05)

Pari's house must look **bigger**: she has 38 blocks, Aaru has 34 (T05: «परी के पास आरू से अधिक ब्लॉक्स हैं»).

| Sheet | Frames | fps | Loop | Cell (2×) | Notes |
|---|---|---|---|---|---|
| `ss_house_aaru` | 8 build stages | (stepped by game) | no | 420×420 | from loose blocks on the rug to a finished house; frame 8 is the complete house |
| `ss_house_pari` | 8 build stages | (stepped by game) | no | 420×460 | same, ends taller or wider |

---

## 6. Backgrounds

All backgrounds are **1333×750 shown, 2666×1500 delivered**, with no characters, no text and no UI. Keep the middle quiet: trays, cards and numbers go there.

| File | Screens | Content | Keep empty |
|---|---|---|---|
| `bg_landing_room.webp` | landing | The room from `slide03_title_screen.png`: soft sky-blue wall, shelf with a toy house and books, plant, lavender rug. Brighter and simpler than the story room. | Title band y 140–230; play button x 600–730, y 470–580 |
| `bg_story_room.webp` | T01, T02, T05 | The room from `slide04_story_trays_34_26.png`: two windows with pink curtains, wooden shelf with a toy house and plant in the centre, oval pink rug, light floor | Centre x 380–950, y 230–560 for the trays. The rug sits where the children sit. |
| `bg_story_board.webp` | T03, T04 | Same room, blurred and lighter (about 60% wash) | The panel covers the middle |
| `bg_board_panel.webp` (9-slice) | T03, T04, and the hint pop-up | Cream panel `#FFF9EC`, 6 px blue `#2F7BEA` border, radius 36. The peeking children's hands rest on its top edge. | Slice insets 48 px |
| `bg_classroom_soft.webp` | G01–G06, P01–P05 | A very calm room: soft wall, a hint of shelf at the edges, warm floor. Detail only in the outer 120 px. | Everything inside x 60–1270, y 150–700 |
| `bg_hint_popup.webp` (9-slice) | G04–G06 hint, P01, P02 | Cream card, gold border `#F1D79E`, soft shadow | Slice insets 56 px |

**Optional, if time allows:** a dust-in-sunbeam loop over the story room (`fx_dust_motes`, 24 frames, 8 fps, transparent, 1333×750 at 1×).

---

## 7. Teaching props: blocks, trays, cards, symbols

The number of blocks must always be **exact and countable**. Blocks are placed one at a time by the game, so draw single pieces, not groups.

### Blocks: done, do not draw

The game now uses the standard shell's blocks, the same as the reference lesson `MTG2A01_L03_S01`:

- **ten-rod:** `pv_rod11.webp` (green, standing) and `pv_rod11_h.webp` (laid flat in the trays);
- **unit cube:** `pv_cube10.webp` (yellow).

Glow, dim, matched pairs and the count-up are all done in code with the shell's own inner light, so there are no
glow or faded versions to make. Any new art that shows blocks (the landing room, the T05 houses) should use
**these** cubes: same green and yellow, same glossy rounded look.

### Trays and labels

| File | Size (2×) | Notes |
|---|---|---|
| `ui_tray.webp` (9-slice) | 520×380 | Lavender-rimmed tray `#C9C2F2`, white inside, slight perspective as in the mock-up. Slice insets 40. |
| `ui_tray_glow.webp` (9-slice) | same | yellow rim glow (each tray highlighted in turn) |
| `ui_badge_number.webp` (9-slice) | 200×100 | white pill, blue `#2F7BEA` border (the 34 and 26 above the trays) |
| `ui_nameplate.webp` (9-slice) | 240×100 | cream `#FFF9EC` plate, lavender border (आरू / परी) |

### Answer cards and states

One 9-slice per state, all the same size (**280×220 at 2×**, radius 28). The game writes the number on top.

| File | State |
|---|---|
| `ui_card.webp` | default: white, navy border |
| `ui_card_glow.webp` | correct: green border, soft green glow, room for a tick top-right |
| `ui_card_wrong.webp` | wrong: brief red-orange border (the wiggle is done in code) |
| `ui_card_outline.webp` | show-answer: thick yellow dashed outline |
| `ui_card_disabled.webp` | 40% grey wash |
| `ui_tick.webp` | 96×96 round green tick badge |

**Statement cards (P03, `45 < 54`)** use the same set, at **560×300**.

### Sorting boxes (P04, P05)

| File | Size (2×) | Notes |
|---|---|---|
| `ui_box_more.webp` (9-slice) | 960×480 | open crate or tray in teal `#1FA38A`, front lip so dropped cards look *inside* |
| `ui_box_less.webp` (9-slice) | 960×480 | same in purple `#8B5BD6` |
| `ui_box_glow_more`, `ui_box_glow_less` | same | completed glow |

### The < and > crocodile

This is the key teaching image: the mouth opens toward the bigger number.

| Sheet | Frames | fps | Loop | Cell (2×) | Notes |
|---|---|---|---|---|---|
| `ss_croc_gt` | 12 | 12 | no | 360×360 | `>`. Jaw closed → opens wide toward the **left**. The two jaws are the two arms of the symbol, thick and green `#2BA84A`, with clear teeth and one eye. Last frame = the clean symbol shape. |
| `ss_croc_lt` | 12 | 12 | no | 360×360 | `<`, opening toward the **right**. Draw it as its own sheet (mirroring flips the eye). |
| `ss_croc_chomp` | 8 | 14 | no | 360×360 | small chomp toward the bigger side (T04 step 3, «खुला हिस्सा…») |
| `ui_sym_btn.webp` | 240×240 | | | | round white button, purple ring `#8B5BD6`, for the symbol choices |
| `ui_sym_blank.webp` | 240×240 | | | | the empty box the symbol drops into |

The plain `<` and `>` (no face) stay as text or code shapes, so they can be highlighted arm by arm.

---

## 8. The space-race game

> **Delivered (round 3.20):** the «Mothership Drop» 2.5D pack (`2_MOCKUPS/art_mothership_drop/`, brief `1_SPEC/INTRO_MOTHERSHIP_DROP.md`) now supplies the race's pods, flames, blinks, stars, nebulae, planet and dust, plus the intro's mothership, beam, moon and pads (`assets/sr/`). The asteroids and the finish station below are still the drawn stand-ins.

Follow `slide22_space_game_moodboard.png`:

- dark-blue 2D space;
- three cute creatures, each riding its own rocket;
- chunky grey asteroids;
- a flying-saucer space station with bunting at the finish.

### Characters (three creatures)

| Name (internal) | Look | Rocket colours |
|---|---|---|
| `dino` | round green baby dinosaur, back spikes | white body, red fins |
| `alien` | lilac alien, two antennae, floppy ears | white body, blue fins |
| `dragon` | orange baby dragon, small wings and horns | white body, purple fins |

Each creature sits **in** its rocket, waist up, both hands on the rim. Draw creature and rocket together, and the flame separately.

| Sheet (per creature: `dino`, `alien`, `dragon`) | Frames | fps | Loop | Cell (2×) | When |
|---|---|---|---|---|---|
| `ss_sr_<name>_idle` | 12 | 10 | yes | 320×480 | selection screen: bob, blink, look around |
| `ss_sr_<name>_picked` | 10 | 12 | no | 320×480 | tapped on selection: waves and cheers |
| `ss_sr_<name>_fly` | 8 | 12 | yes | 240×420 | racing up: slight sway, ears or spikes flutter |
| `ss_sr_<name>_wait` | 8 | 10 | yes | 240×420 | stopped under a blocker: looks up at the rocks |
| `ss_sr_<name>_cheer` | 10 | 12 | no | 240×420 | blocker cleared / station reached |

**Flames (shared):**

| Sheet | Frames | fps | Loop | Cell (2×) | Notes |
|---|---|---|---|---|---|
| `ss_sr_flame_small` | 6 | 16 | yes | 120×160 | hovering / waiting |
| `ss_sr_flame_big` | 6 | 16 | yes | 120×260 | flying, with the coloured trail start |
| `sr_trail_red`, `sr_trail_blue`, `sr_trail_purple` | still | | | 80×400 | soft gradient trail under each rocket (the mood board's coloured streaks) |

### Space background (parallax, scrolls downward)

Each layer is **1333×1500 at 1× (2666×3000 delivered)** and **tiles vertically without a seam** (the top edge continues the bottom edge).

| File | Speed | Content |
|---|---|---|
| `bg_sr_far.webp` | slowest | deep navy `#14135A` → purple, nebula wisps, tiny stars |
| `bg_sr_mid.webp` (transparent) | medium | pink striped planet (left), red planet (right), cut off by the edges as in the mood board. Keep them out of x 380–950. |
| `bg_sr_near.webp` (transparent) | fastest | small asteroids and sparkles at the edges only |
| `fx_speedlines.webp` (sheet) | | 8 frames, 18 fps, loop, 1333×750 at 1×: thin white streaks for the "flying" state |

### Asteroids and blocker

| File | Size (2×) | Notes |
|---|---|---|
| `sr_asteroid_num.webp` | 340×300 | Big lumpy grey asteroid with craters. **Flat calm face in the middle** for the white number. Two variants (`_a`, `_b`) so 64 and 61 don't look copied. |
| `sr_asteroid_blank.webp` | 340×300 | Same style with a dark rounded-square socket in the middle (the empty □). The symbol lands here. |
| `ss_sr_asteroid_crack` | 12 frames, 14 fps, no loop, cell 400×360 | cracks spread, then a glow through the cracks. Played on each of the three rocks at once. |
| `ss_sr_asteroid_break` | 10 frames, 14 fps, no loop, cell 520×480 | breaks into 6–8 chunks that drift outward and fade |
| `sr_rock_bits_1..4.webp` | 40–90 px | loose chips the game can scatter |
| `ss_sr_wrong_shake_fx` | 6 frames, 16 fps, no loop, cell 340×300 | dust puff when a wrong symbol bounces off the blank rock |

### Finish

| File | Frames / size | Notes |
|---|---|---|
| `sr_station.webp` | 1000×560 | Flying-saucer station, lilac and white, round windows, three docking bays (the leader enters the middle one) |
| `ss_sr_station_lights` | 8 frames, 8 fps, loop, 1000×560 | windows and rim lights chase (overlay on the still) |
| `sr_bunting.webp` | 1333×200 at 1× | coloured triangle flags across the top |
| `ss_fx_star_burst` | 14 frames, 16 fps, no loop, 600×600 | yellow stars and sparkles bursting (the mood board's celebration rays) |

### Game UI

| File | Size (2×) | Notes |
|---|---|---|
| `ui_sr_card_select.webp` (9-slice) | 440×600 | navy card, lilac border; selected state `ui_sr_card_select_on` with a thick yellow `#FFD23F` border |
| `ui_sr_btn_start.webp` (9-slice) | 440×170 | «शुरू करें» pill (text by the game); also a `_disabled` grey version |
| `ui_sr_btn_again.webp` (9-slice) | 440×170 | «फिर से खेलें» pill |
| `ui_sr_ctrl_panel.webp` (9-slice) | 780×310 | translucent navy panel holding the two < > buttons |
| `ui_sr_progress.webp` + `ui_sr_progress_pip_on/off` | 640×80, pips 92×28 | five-step progress |
| `ui_sr_select_ring.webp` | 220×60 | gold oval under the chosen creature |

---

## 9. Screen-by-screen map

**T** = tutorial, **G** = guided, **P** = practice. Sheets written short: "aaru/pari sit_idle" means `ss_aaru_sit_idle` + `ss_pari_sit_idle`.

| Screen | Background | Characters | Props / UI | Sprite triggers (on the spoken word) |
|---|---|---|---|---|
| **Landing** | `bg_landing_room` | aaru/pari `sit_idle` with trays (34 · 26), Swifty (shell) | trays, rods, units | idle loop; the play button is shell |
| **T01** story trays | `bg_story_room` | aaru/pari `sit_idle` | trays, rods, units, number badges, name plates | «आरू के पास» → `aaru_sit_present` · «परी के पास» → `pari_sit_present` |
| **T02** tens first, tap bigger | `bg_story_room` | same | + number badges as buttons, `pr_unit_dim` | correct 34 → `aaru_sit_cheer` · wrong → `pari_sit_think` |
| **T03** 34 vs 38, ones | `bg_story_board` + `bg_board_panel` | aaru/pari `peek_idle` | rods, units, unit glow | «इकाई देखिए» → both `peek_look` · «इसलिए अड़तीस» → `pari_peek_look` |
| **T04** 38 > 34 symbol | `bg_story_board` + `bg_board_panel` | aaru/pari `peek_idle` | `ss_croc_gt`, `ss_croc_chomp` | «यह चिह्न» → `croc_gt` · «खुला हिस्सा» → `croc_chomp` |
| **T05** build houses | `bg_story_room` | aaru/pari `build`, then `smile` | `ss_house_aaru`, `ss_house_pari` | «घर बनाएँगे» → `build` loop and the houses step up · «आइए, अब…» → `smile` |
| **G01–G03** tap bigger (42/35, 38/52, 64/61) | `bg_classroom_soft` | — (Swifty head is shell) | `ui_card*`, rods under the cards (G01), `ui_tick` | card states only |
| **G04–G06** choose symbol (64□61, 76□67, 29□41) | `bg_classroom_soft` | — | `ui_sym_btn`, `ui_sym_blank`, `ss_croc_gt/lt`; hint: `bg_hint_popup` + `pr_rod_v` + `pr_unit` | symbol drops in → croc opens |
| **P01, P02** reference number (39/41, 51/49) | `bg_classroom_soft` | — | `ui_card*`, a bigger reference card | card states |
| **P03** true statement (45 < 54) | `bg_classroom_soft` | — | statement cards, croc symbols | card states |
| **P04, P05** sort around 50 / 30 | `bg_classroom_soft` | — | `ui_box_more/less`, `ui_card` (small, 132×132 at 1×) | box glow on complete |
| **GAME** | `bg_sr_far/mid/near`, `fx_speedlines` | 3 creatures, all sheets | asteroids, crack/break, station, UI | see section 8 |
| **CEL** end | shell | shell | shell | — |

---

## 10. Sound

**Already shipped (shell):**

- music: `bgm`;
- effects: `sfx_play`, `sfx_next`, `sfx_correct`, `sfx_wrong`, `sfx_confetti`, `sfx_nudge`, `sfx_whoosh`, `sfx_block`;
- 103 voice lines.

**New, needed for the art above** (Ogg / Opus, mono, 48 kHz, peaks at −3 dB, under 40 KB each unless noted):

| File | Length | Where |
|---|---|---|
| `sfx_block_place.ogg` | 0.2 s | wooden "tok" as each block appears / is placed (T01, T05) |
| `sfx_card_pick.ogg` | 0.15 s | picking up a card to drag (P04, P05) |
| `sfx_card_snap.ogg` | 0.3 s | card lands in a box |
| `sfx_croc_chomp.ogg` | 0.4 s | the croc's snap (T04, G04–G06) |
| `sfx_sr_select.ogg` | 0.4 s | choosing a creature |
| `sfx_sr_launch.ogg` | 1.2 s | race begins |
| `sfx_sr_fly_loop.ogg` | 4 s loop | soft engine hum under the flight (quiet; the voice must stay clear) |
| `sfx_sr_rock_crack.ogg` | 0.6 s | asteroid cracks |
| `sfx_sr_rock_break.ogg` | 0.9 s | asteroid breaks apart |
| `sfx_sr_bump.ogg` | 0.3 s | wrong symbol bounces off (the deck: only an error sound on wrong) |
| `sfx_sr_applause.ogg` | 2.5 s | station arrival |
| `bgm_space.ogg` | 60–90 s loop, ≤ 1.2 MB | soft space music for the game only (deck: "soft space music continuously") |

---

## 11. What stays in code

The game already animates these from the art above. **Do not draw them as sheets.**

- Glows and highlights pulsing in time with the voice
- Wrong-answer wiggle, card bounce and idle pulse
- Confetti, the Next pill, the play button, the hand nudge (shell)
- Moving rods into pairs (T02, T03), enlarging a card (P04 hint), sliding numbers left and right (T04)
- Fade-ins, the pop-up opening, the screen dim
- Scrolling the space layers, flying the rockets up, moving the symbol into the blank rock

---

## 12. Priority and checklist

**Send in this order.** Each step is usable on its own.

1. **Aaru and Pari turnaround**, then their `sit_idle` and `peek_idle` sheets, plus `bg_story_room`. This is the biggest visible change.
2. **Trays** and the **croc** sheets. The blocks are already done (shell's `pv_rod11` / `pv_cube10`).
3. **Space race**: the 3 creatures (`idle`, `fly`, `wait`, `cheer`), asteroids with crack and break, the parallax background, the station.
4. `bg_classroom_soft`, the card and box states, the hint pop-up.
5. T05 `build` + houses, `present` / `cheer` / `think` / `smile`, sounds, optional dust.

**Before you send each file, check:**

- [ ] Drawn at 2×; size and cell match the table
- [ ] Transparent where it should be; no stray pixels at the cell edges
- [ ] Sheet: equal cells, grid within 4096², pivot fixed, loop's first frame = last frame, JSON note included
- [ ] No text or numbers inside the art
- [ ] Same outline weight, light direction and palette as the turnaround
- [ ] File name follows the prefixes; WebP under budget; source in `_source/`
- [ ] Pari not mirrored from Aaru; croc `<` not mirrored from `>`
- [ ] Faces and key detail clear of the safe zones (section 2)

**Where files go:** `3_CURRENT_BUILD/assets/` (backgrounds, props, UI), `3_CURRENT_BUILD/assets/sprites/` (sheets + JSON), `3_CURRENT_BUILD/assets/sfx/` (sounds). After adding files, run `python -I 1_SPEC/build_skill_MTG2A01_L01_S01.py` once. The shell only loads files listed in its asset table, and the build regenerates that table.
