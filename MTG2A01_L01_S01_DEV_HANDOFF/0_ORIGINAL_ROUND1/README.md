# MTG2A01_L01_S01 — किसके संतरे ज़्यादा? (Comparing groups & numbers 1–99, < and >)

**Grade:** G2 · **Attribute:** A01 Numbers & Operations · **Slides:** 32 (tutorial 15 / guided 6 / practice 11)

**Mastery bar (SME row):** Can compare groups and numbers and understand < and > symbols.

## Curriculum code — SME decision (2026-11-10): KEEP `MTG2A01_L01_S01`
The SME confirmed this code is correct for *Comparing groups and using symbols (1–99)*. Note for the curriculum
owner: the kit's bundled `maths_g2_g3_skills.json` still lists `MTG2A01_L01_S01` as *Counting forward and
backward (51–99)* — that local map needs updating so `skill_lookup.py` agrees with this game.

## Flow
1. **Tutorial (autonomous):** रानी और मोहन — who has more oranges? → warm-up with 6 vs 4 (count + match) →
   43 vs 47 is too many to count → ten-orange baskets (**दहाई**) + loose oranges (**इकाई**) → chart →
   **step 1: tens first** (equal) → **step 2: then ones** (7 > 3) → misconception beat **27 vs 72** →
   the symbol as a **mouth that opens toward the bigger number** (> then <, same pair) →
   **read left to right** ("43, 47 से छोटा है") → story ends: मोहन के संतरे ज़्यादा।
2. **Guided:** tap who has more (35 vs 53 baskets) · tens equal → tap the bigger by ones (64/61) ·
   put the symbol (64 ? 61, 29 ? 41) · sort around 50 · order 4 numbers.
3. **Practice:** 76?67 · less than 41 (39 trap) · 38?83 · sort around 30 · greater than 49 (51 trap) ·
   order 47/59/74/95 · the number between 47 and 59 · which statement is true (45 < 54) · 90?99 · 86?68.

Misconception (ones digit only) is targeted on purpose by 29/41, 39/41, 51/49, 27/72, 76/67, 38/83, 86/68.

## Mechanic SPEC for the dev team (KIT MODE — not built)
**Number-path connect ("जोड़ते जाओ")** — the SME's idea: a grid of numbers; the child drags a line from the
smallest number to the next bigger one, and so on, until the path reaches the biggest and the grid fills.
Needs a trace/path gesture module (the engine has none). Ordering is covered meanwhile by PATTERN_BUILD
("fill every slot, smallest first").

## Status
- Art: hand-drawn vector diagrams (`scripts/art_MTG2A01_L01_S01.py`, sources in `_art_src/`), content-true counts.
  The two children are simple vector figures — replace with Gemini character art if wanted.
- VO: 88 lines registered in `assets.audio_text` (numbers as Hindi words), **no audio files yet**
  (no GEMINI_KEY here) → run `gen_tts.py card.json --voice <voice> --ext mp3`.
