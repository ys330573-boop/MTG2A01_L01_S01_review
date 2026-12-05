# Space Race: the game's own folder

This folder contains everything for the lesson's game (slide type `SPACE_RACE`).

**Work only in this folder.** The rest of the lesson is being finished by someone else in `1_SPEC/` and `4_ENGINE/`.
Keeping to separate files means the two of you never edit the same file. The build already puts the game into the
lesson, so nothing needs copying back later.

## What is here

| file | what it is |
|---|---|
| `game.js` | the game's code: intro, race, asteroids, `<` `>` buttons, docking and music. No racer picker since 2026-12-05: the child flies Swiftee's UFO (`assets/sr/sp_ufo_swiftee.webp`) in the middle lane |
| `game.css` | the game's styles (every selector is `.sr-*` or `cmp-game`) |
| `game_spec.py` | the game's data: the five asteroid number pairs, the player (`swiftee`), the other racers (the first two race) and the two VO lines |
| `assets/sr/` | the game's art (WebP). The build copies this folder to `3_CURRENT_BUILD/assets/sr/`, so always edit **this** copy |
| `vo_word_times.json` | word timings for the game's VO lines, written by `1_SPEC/gen_vo_edge.py`; don't hand-edit |

## Build and preview

Run these from `MTG2A01_L01_S01_DEV_HANDOFF/`:

```
python -I 1_SPEC/build_skill_MTG2A01_L01_S01.py      # rebuilds 3_CURRENT_BUILD/index.html (game included)
```

The builder prints the game's slide number, for example `the Space Race is slide 14`. Serve `3_CURRENT_BUILD/`
(VS Code Go Live, or `python -m http.server` inside it) and open:

- `index.html?slide=14`: jumps straight to the game
- `index.html?slide=14&fast=1`: the same, with voice and animations sped up (for quick checks)

The slide number can change if the lesson gains or loses screens; the builder always prints the current one.

## VO

1. Add or change a line in `game_spec.py` with `vo("vo_game_<name>", "…")`.
   - Keep the `vo_game_` prefix.
   - Write numbers as Hindi words: the voice speaks words, the screen shows digits.
2. Build once.
3. Run `python -I 1_SPEC/gen_vo_edge.py` (needs `pip install edge-tts` and ffmpeg). It records only new or changed lines into
   `3_CURRENT_BUILD/assets/voiceover/vo_game_*.ogg`, and their timings into this folder.
4. Build again.

## Shared code: use it, don't edit it

`game.js` is pasted right after `4_ENGINE/cmp_modules.js` in the same `<script>`, so it can call the lesson's helpers.
If one of them needs to change, ask the lesson owner rather than editing `4_ENGINE/`. The helpers the game uses today:

- **voice:** `cmpSay(T, id, done, cues)`; `cmpIdle` / `cmpIdleStop` / `cmpIdlePulse` / `cmpReask` (idle nudges)
- **DOM:** `cmpEl(html)`, `cmpAll(root, sel)`, `cmpRe(el, cls)` (restart an animation class), `cmpMs(ms)` (timing that respects `?fast=1`)
- **signs and options:** `cmpSym("<" | ">")` (the violet maths sign as SVG), `cmpOptsIn(T, els, done)` (pops options in one by one with a sound)
- **lesson flow:** `cmpSession`, `cmpAnswered`, `cmpNavOff`, `completeSlide(true)`, `GameBus.emit(...)` (telemetry), `state.replayAudio` (the speaker button)
- **shell effects:** `sfxTap` / `sfxCorrect` / `sfxWrongSoft` / `sfxPlay`, `cmpBloop`, `confettiCannon()`, `setSwMood(...)`, `BGM` (lesson music), and `gsap` (GSAP 3.12.5 is loaded)
- **game state:** `CMP.music` and `CMP.sr` hold the game's own state

The lesson calls `srMusicStop()` whenever the screen changes, so keep a function with that name.

## Rules the build checks

The build fails if any of these is broken:

- Each race number is new: it doesn't appear on any earlier screen of the lesson, and no number repeats within the race.
- No VO line contains English (Latin) letters.
- `game.js` and `game.css` must not contain a closing `</script>` or `</style>` tag.
- Every slide needs an on-screen prompt (`prompt_hi`).

Not checked, so take care yourself: write numbers in VO lines as Hindi words, never as digits.

## Git: working without clashes

```
git checkout -b game        # once: your own branch
# ...edit only 6_GAME_SPACE_RACE/, build, test...
git add -A && git commit -m "Game: ..." && git push -u origin game
```

When the two branches are merged, a conflict can appear only in generated files:

- `3_CURRENT_BUILD/index.html`
- `3_CURRENT_BUILD/card.json`
- `3_CURRENT_BUILD/assets/sr/`

Don't fix these by hand. Accept either side, run the builder once, and commit the result.
