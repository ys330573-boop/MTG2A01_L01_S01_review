# MTG2A01_L01_S01 — «कौन-सी संख्या बड़ी?» · developer handoff (round 3)

**Skill:** compares groups and numbers 1–99 using दहाई / इकाई, and the symbols < and >.
*(G2 · A01 Numbers & Operations · SME decision 2026-11-10: keep this code.)*

This folder is self-contained: you do not need the wider SwiftPAL factory to read it, run the game, or
rebuild it.

## Status — ROUND 3 COMPLETE

- **Round 2** applied every ask of the SME deck `MTG2A01_L01_S01_review.pptx` (the Aaru & Pari story, the new
  tap / symbol / pick / sort screens with their help ladders, the space-race game).
- **Round 3** moved the whole lesson into the **reference shell** of
  [`ananya-goswami/MTG2A01_L03_S01`](https://github.com/ananya-goswami/MTG2A01_L03_S01): its loader, landing,
  play button, peeking transitions, speaker behaviour, Swiftie heads, hand nudge, SFX + music, confetti, Next
  pill, end screen and telemetry — with the lesson's content and flow unchanged.

**Read [`CHANGES.md`](CHANGES.md) first** (round 3 on top, then round 2's row-by-row deck contract and its
open questions), then [`1_SPEC/REFERENCE_CHROME_INVENTORY.md`](1_SPEC/REFERENCE_CHROME_INVENTORY.md) — what the
shell does, trigger by trigger, and where it conflicts with the PPT.

| | state |
|---|---|
| Screens | 18: landing + 5 tutorial · 6 guided · 5 practice · space-race game · celebration |
| Shell | the reference `index.html`, verbatim and sha-pinned, + this lesson's modules injected between fences |
| Checks | `_drive_and_capture.py`: **73/73, 0 console errors, 0 failed requests**; one continuous playthrough passes the validator |
| Voice-over | **67 lines, all with a clip**: 63 from the recorded batch (2026-12-05, `1_SPEC/import_vo_recordings.py`, word timings from the voice); `vo_sort_correct` still Microsoft's `hi-IN-SwaraNeural` (not in the batch - record it); 3 = the reference's lip-synced transition lines |
| Art | Aaru, Pari and the house scene cut from the SME's mock-ups (WebP); game art is vector, in code; the shell's art is the reference's |

## Read in this order

1. **[`CHANGES.md`](CHANGES.md)** — what changed, with proof; open questions for the SME.
2. **`1_SPEC/REFERENCE_CHROME_INVENTORY.md`** — the shell's behaviour and the PPT conflicts.
3. **`1_SPEC/_SME_REVIEW_DECK_DUMP.txt`** + **`2_MOCKUPS/`** — the deck's text and mock-ups. The deck wins on content.
4. **`3_CURRENT_BUILD/`** — the lesson (only the game: `index.html`, `card.json`, `assets/`).
5. **`4_ENGINE/`** — the pinned shell and this lesson's modules.
6. **`5_CURRENT_BUILD_SCREENSHOTS/`** — `round3/` = every screen and ladder rung of this build; `round1/`, `round2/` = before-pictures.

## What is in here

```
MTG2A01_L01_S01_DEV_HANDOFF/
├── 0_ORIGINAL_ROUND1/            the folder as it was first delivered (untouched copy)
├── 1_SPEC/                       builder, art cutter, QA driver, deck dump, VO list, inventory, archives
├── 2_MOCKUPS/                    the SME's mock-ups
├── 3_CURRENT_BUILD/              THE GAME  ->  index.html · card.json · assets/   (Go Live serves this)
├── 4_ENGINE/                     pinned reference shell + this lesson's modules + injector
├── 5_CURRENT_BUILD_SCREENSHOTS/  round1/ · round2/ · round3/
├── 6_GAME_SPACE_RACE/           the Space Race (game.js · game.css · game_spec.py · assets/sr) - the game developer's folder
├── .vscode/settings.json         Go Live -> the game
├── ASSETS.md                     art brief: every asset + sprite sheet to make (for the illustrator)
├── CHANGES.md · README.md · MTG2A01_L01_S01_review.pptx · vercel.json
```

| path | what it is |
|---|---|
| `0_ORIGINAL_ROUND1/` | the original delivery (round 1), byte-identical copy — kept for reference only, not served |
| `1_SPEC/` | builder, art cutter, QA driver, deck dump, VO list, inventory; `round2_archive/` (round 2's engine output, styles, modules, assets), round 1's card/README/art |
| `2_MOCKUPS/` | the SME's mock-ups |
| `3_CURRENT_BUILD/` | **the lesson** — `index.html` (one file, as the reference ships), `card.json`, `assets/` |
| `4_ENGINE/` | `_baseline/index.html` (the reference, untouched) · `cmp_modules.js` · `cmp_styles.css` · `inject_cmp.py` · `_baseline_round2/` |
| `6_GAME_SPACE_RACE/` | **the game, kept apart** so it can be built in parallel: its code, styles, data, VO timings and art. The builder pulls it into the one `index.html`; see its own README |
| `5_CURRENT_BUILD_SCREENSHOTS/` | round 1, round 2 and round 3 captures (the QA driver writes `round3/`) |

## Running it

**VS Code: click "Go Live"** (Live Server, bottom-right). `.vscode/settings.json` points Live Server at
`3_CURRENT_BUILD/`, so the browser opens straight into the game at <http://127.0.0.1:5500/> — whether you
opened the `shristi` folder or this handoff folder (both carry the setting). It reloads only when the game
itself changes.

Without VS Code:

```bash
cd 3_CURRENT_BUILD && python -m http.server 8901      # then open http://localhost:8901/
```

Don't open `index.html` by double-clicking (`file://`) — audio and the asset loader need a server. Dev switches: `?slide=N` (0-based) jumps to a screen, `?dev=1` shows the
validator and the slide picker, `?fast=1` runs the silent-VO pacing 8× faster (QA only).

## Rebuilding

Nothing in `3_CURRENT_BUILD/` except `assets/` is hand-made:

```
1_SPEC/build_skill_MTG2A01_L01_S01.py  ->  card.json  ->  4_ENGINE/inject_cmp.py  ->  3_CURRENT_BUILD/index.html
1_SPEC/cut_characters.py               ->  3_CURRENT_BUILD/assets/ch_*.webp (from 2_MOCKUPS), sc_build_houses.webp (from the final art 2_MOCKUPS/art_build_houses.png)
1_SPEC/make_rod_h.py                    ->  3_CURRENT_BUILD/assets/pv_rod11_h.webp (the reference's rod, laid flat; unused since round 3.3: trays stand the rods upright)
1_SPEC/make_avatars.py                  ->  3_CURRENT_BUILD/assets/ch_aaru_face.webp, ch_pari_face.webp (tray face badges)
2_MOCKUPS/art_mothership_drop/          ->  3_CURRENT_BUILD/assets/sr/*.webp (Space Race intro + race art, copied as delivered; manifest.json has sizes / frames / fps)
4_ENGINE/vendor/gsap-3.12.5.min.js      ->  inlined into index.html by inject_cmp.py (P5) for the race intro
```

```bash
python -I 1_SPEC/build_skill_MTG2A01_L01_S01.py     # 6 guards, then runs the injector
```

The injector refuses a baseline that is not the pinned reference, refuses a closing `</script>`/`</style>`
in any source, and applies three asserted one-line patches to the shell (listed at the top of
`inject_cmp.py` and in `CHANGES.md`). It regenerates the shell's `ASSET_SIZES` from `3_CURRENT_BUILD/assets` —
**the shell only prefetches and plays files listed there**, so always rebuild after adding a file.

**Never edit `4_ENGINE/_baseline/index.html`.** Every lesson change lives in `cmp_modules.js` /
`cmp_styles.css`.

## Voice-over

The lesson plays recorded clips (batch 3, 2026-12-05). To bring in a new batch (`<id>.wav`, one per VO id):

```bash
python -I 1_SPEC/import_vo_recordings.py "<folder>"     # checks each clip says its line, converts, times every word
python -I 1_SPEC/build_skill_MTG2A01_L01_S01.py          # ships it: card.assets.audio + word timings + ASSET_SIZES
```

`import_vo_recordings.py` transcribes every clip (faster-whisper large-v3, no prompt) and lines it up with the script:
a missing, extra or different word stops the import and lists the clip. The word timings come from Meta's MMS forced
aligner (torchaudio), pulled to each word's onset, so every highlight fires on its word. Needs ffmpeg, faster-whisper,
torch + torchaudio (CPU). It leaves the three transition clips alone (Swiftee's beak is cut to them) unless
`--replace-transitions`. If a recording's words differ from the script, change the script to what the clip says (or
re-record) - the import refuses a mismatch.

A line that has no recording yet can be voiced by Microsoft's `hi-IN-SwaraNeural` (edge-tts):

```bash
python -I 1_SPEC/build_skill_MTG2A01_L01_S01.py          # the card learns the new text (and drops the stale clip)
python -I 1_SPEC/gen_vo_edge.py                           # voices what is missing: edge-tts, hi-IN-SwaraNeural, -8%
python -I 1_SPEC/build_skill_MTG2A01_L01_S01.py
```

`gen_vo_edge.py` sends only the line's text to Microsoft's speech service. It never replaces a recorded clip whose text
is current, nor the three transition clips. Word timings live in `1_SPEC/vo_word_times.json` (the game's in
`6_GAME_SPACE_RACE/vo_word_times.json`). A line with no clip is paced silently by its length.

## Verifying a change

```bash
python -I 1_SPEC/_drive_and_capture.py        # serves the build, drives every screen, writes 5_CURRENT_BUILD_SCREENSHOTS/round3/
```

It plays every ladder (wrong → wrong → … → right) and checks the outcome in the DOM: the play button
waits for the greeting, the transition opens, Next appears only at the end of a tutorial slide (guided / practice
slides move on by themselves once solved - SME round 5), the last rung's
disabling / outline / hand, filled blanks, per-number sort attempts, the game's 5 blockers with three wrong
taps on two, the G03 hand demo not submitting, the end screen's arrow. Any console error, page error or
failed request fails it. **Then look at the captures.**

Things that cost time in round 3 (round 2's list is in `CHANGES.md`'s history and still applies — e.g. the
`.cmp-line` collision, step-scoped timers):

1. **The shell holds every tap while a line plays, and through Swiftie's whole turn** (`VoLock` +
   `holdTurn`). A screen must call `holdTurn(false)` the moment the child is expected to act — the hint
   pop-up's return arrow sat under the lock until that was added. QA scripts must wait for
   `body:not(.vo-lock)` before tapping.
2. **The stale-clip pruning deletes clips whose text changed.** Changing the transition lines' text to match
   the reference recordings deleted the freshly copied `.wav` files once; they were restored from the
   reference. Copy a clip in *after* its text is right in the card.
3. **A JS syntax error in the injected file stops the whole shell silently** (no landing, no watchdog). A
   one-character slice error in an injector patch did that; the QA driver's page-error check catches it.
4. **The reference renames things:** the bus is `GameBus` (the global `SwiftPAL` is the platform bridge),
   Swiftie's head is `.mascot-wrap`, VO lives in `assets/voiceover/`, everything is Ogg / WebP.
5. **Playwright calls a continuously pulsing button "not stable"** (play, शुरू करें, Next): click with `force=True`.

## Before this ships

- Record the remaining VO.
- `3_CURRENT_BUILD/` is ~13 MB, nearly all the reference shell's own art (the four peeking clips ~6 MB, the
  end-screen jump 1.7 MB, `bgm.ogg` 1.4 MB). Same files as the reference ships.
- Everything outside `3_CURRENT_BUILD/` is authoring material — `.vercelignore` keeps it off the CDN.
