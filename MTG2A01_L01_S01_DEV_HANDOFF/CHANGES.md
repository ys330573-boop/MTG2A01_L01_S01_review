# CHANGES — MTG2A01_L01_S01 «कौन-सी संख्या बड़ी?»

## Round 3 — the reference shell (`ananya-goswami/MTG2A01_L03_S01`)

**Ask (user, 2026-11-21):** take the common layout, design, background, GIFs and their timing — the speaker
icon (when it greys / animates / what a tap does), the play button, the Next button, the hand nudge, the
transitions, the end screen — from the reference repo, remove the old ones, and keep this lesson's concept
and flow exactly as matched to the PPT.

**How:** the reference build's `index.html` is now the pinned baseline (`4_ENGINE/_baseline/index.html`,
sha256 `039ee0fa…`, verbatim). This lesson's 16 screens (round 2's modules) are ported onto its API and
injected between fences; the build is one `index.html`, as the reference ships. What the shell does, trigger by
trigger, is written down in [`1_SPEC/REFERENCE_CHROME_INVENTORY.md`](1_SPEC/REFERENCE_CHROME_INVENTORY.md),
with the eight places it conflicts with the PPT and which side wins (the PPT wins on content and flow).

| # | change | status | proof |
|---|---|---|---|
| R1 | Old engine (2026.07.16i baseline, `app.js` + `style.css`) and its chrome assets (`assets/UI`, old loader/mascot GIFs, PNG art) removed from the build | ✅ | archived in `4_ENGINE/_baseline_round2/`, `1_SPEC/round2_archive/` |
| R2 | Boot loader, landing (sky decorations, start card with the courtyard scene, canvas-drawn waving Swiftee, speaker chip), fonts as files | ✅ | `render` 00_landing |
| R3 | Play button: not shown while the greeting plays; pops gold + pulses once it ends; `sfx_play`; background music starts on that tap | ✅ `driven` | "play button not offered while the greeting plays" · 00_landing_play |
| R4 | Phase transitions: the reference's three lip-synced peeking clips **and its three recorded lines** (`vo_pt_*`, the only clips this build ships) | ✅ `driven` | 00_transition_tutorial · T05 → gate → G01 |
| R5 | Speakers grey + taps held (VoLock) while any line plays and through Swiftie's whole turn; only the line's own chip animates; a replay tap mid-line is ignored | ✅ `driven` | `vo-speaking` / `vo-lock` checked during T01; every driven tap waits for the child's turn |
| R6 | Swiftie: the reference's circular heads (talking → try-again → hint → celebrate) on question screens; standing Swiftie in the tutorial frame | ✅ | every capture |
| R7 | Wrong / right beats: the animation kit's `wrongSelect` / `correctSelect`, `sfx_wrong` / `sfx_correct`, confetti **last** across the whole window | ✅ `driven` | 06_G01_c_done |
| R8 | Hand nudge: the reference hand (with tap ripple + chime), only under interactive targets, never on a button — at every last rung, the G03 first-idle demo and a sort card's show-answer | ✅ `driven` | 06_G01_b_wa2, zz_G03_ghost_hand |
| R9 | Next: the reference arrow pill — invisible until live, appears only after the confetti has landed, pulses, `sfx_next` | ✅ `driven` | |
| R10 | Idle: the reference's 7 s, never during a line, never a wrong attempt; the cue is the pulse + its nudge chime | ✅ `driven` | G03 second idle pulses both cards |
| R11 | End screen: the reference's (no text; jingle → Swiftie jumps and speaks → arrow) | ✅ `driven` | 18_CEL |
| R12 | Responsive stage with mirrored bands, rotate-your-phone card, tab-hidden pause, xAPI verbs through the platform bridge, first-try score over guided + practice | ✅ `driven` | full run: validator ✓, score 11/11, verbs launched/viewed/started/answered/completed |
| R13 | Lesson content unchanged: same 18 screens, order, numbers, VO lines, highlight cues and help ladders as round 2 | ✅ | `card.json` diff vs round 2: audio/image formats and paths, the landing picture, the three transition lines, `nudge_timeout_ms` for every phase (7 s, the reference's), and `answer_wrong` dropped from `signals_expected` (as the reference: a perfect run must pass the validator) |
| R14 | The tutorial pages fitted to the reference frame (its Next sits inside the frame): boards and trays compacted, a page with no title uses the full height | ✅ | 02_T02_*, 03_T03_* |
| R15 | Art moved to the reference layout: flat `assets/`, WebP; VO in `assets/voiceover/` as Ogg | ✅ | |

**Conflicts resolved (full table in the inventory):** a right answer still waits for Next (PPT) instead of
auto-advancing (reference) · question idle = pulse, no VO (PPT) instead of a re-ask · the game keeps "error
sound only" and its own space music, the lesson track resting while it runs · confetti, the last-rung hand and
the text-free end screen follow the reference (the PPT does not forbid them) · round 2's centred / boxed
titles and arrow-only Next overrides are gone (the reference's own are used).

**Small patches to the reference shell** (asserted by `inject_cmp.py`, each fails the build if its anchor
moves): xAPI type lists know this lesson's screens · the play button also releases after a not-yet-recorded
greeting · `ASSET_SIZES` regenerated from this build's files · the head preload list drops the reference's
`pv_rod11.webp`.

**Round 3.1 (2026-11-21) — voice, PPT triggers on the word, layout:**

| # | change | status | proof |
|---|---|---|---|
| V1 | **Voice-over recorded: all 103 lines now play** — 100 recorded with Microsoft's Hindi neural voice `hi-IN-SwaraNeural` (`1_SPEC/gen_vo_edge.py`, Ogg/Opus like the reference) + the reference's 3 transition lines | ✅ | real playback checked: the 10.9 s greeting plays, the play button arrives as it ends |
| V2 | **Every PPT trigger fires on its spoken word**: the generator stores when each word starts; the screens schedule cues on those words (e.g. T01 "Reveal 34" on «चौंतीस» — measured at 3.66 s against the word's 3.67 s; "26" at 3.41 s against 3.43 s) | ✅ `driven` | all 24 phrase cues verified anchored to a word |
| V3 | Step pacing (T01's ten cells lit one by one, the G01–G03 hint timings) uses each clip's real length | ✅ | |
| L1 | **The two trays between the children are one size** (T01, T05, landing): pills, trays and names line up whatever the block count | ✅ | 01_T01_*, 00_landing |
| L2 | Tutorial titles never run under the peeking children (T02/T03): the title keeps the reference's 64 px and steps down only as far as needed to fit between them (T02 60 px, T03 52 px) | ✅ | 02_T02_*, 03_T03_* |
| L4 | Landing: the title sits inside the start card (it rode the card's top edge); the children + trays below it end above the play button (no overlap) | ✅ | 00_landing |
| L3 | T05's house picture is shown whole (was cropped at the left), clear of Swifty and the speaker, above the Next pill | ✅ | 05_T05_* |

**Folders (2026-11-21, after round 3):** the served `3_CURRENT_BUILD/` holds only the game; captures moved to
`5_CURRENT_BUILD_SCREENSHOTS/round3/` (the `render` tags above refer to them); the original delivery moved to
`0_ORIGINAL_ROUND1/` (byte-identical); `.vscode/settings.json` makes VS Code's "Go Live" open the game.

**Verification:** `1_SPEC/_drive_and_capture.py` — **73/73 checks, 0 console errors, 0 failed requests**;
one continuous playthrough (landing → every screen → game → end) with the validator passing.

---

# Round 2 (SME review deck)

**Contract and scorecard in one document.** Every discrete ask in `MTG2A01_L01_S01_review.pptx` is a row
below, with its status and the evidence that it is in the built game. The deck's text is quoted (lightly
trimmed); the full extraction, table by table, is `1_SPEC/_SME_REVIEW_DECK_DUMP.txt`, and the deck's
mock-ups are in `2_MOCKUPS/`.

**Status:** ✅ DONE · ⚑ DONE WITH A DECISION THE SME SHOULD CONFIRM · ⏳ PENDING (needs an outside input)

**Proof tags**

| tag | means |
|---|---|
| `card` | in `3_CURRENT_BUILD/card.json` (built by `1_SPEC/build_skill_MTG2A01_L01_S01.py`) |
| `engine` | in `4_ENGINE/cmp_modules.js` / `cmp_styles.css`, injected into the pinned engine |
| `driven` | exercised in headless Chromium by `1_SPEC/_drive_and_capture.py` (wrong → wrong → right), outcome read back from the DOM — **71/71 checks pass, 0 console errors** |
| `render` | visible in the named capture in `3_CURRENT_BUILD/_review_shots/` |
| `vo` | the line is in the card's VO list. **No clip is recorded yet** (same as round 1 — see ⏳ V1) |

---

## How the deck maps onto the lesson

The deck reviews round 1's 33 pages but only carries 20 of them, re-ordered, plus three new tap screens
and a new game. Its own flow is explicit: slide 8's last step says *"Next arrow active हो; tap करने पर
guided practice का पहला सवाल खुले"*, i.e. the redesigned 5-screen story leads straight into the new
guided questions. **The deck's sequence is the lesson's sequence:**

| deck slide | round-1 page | round-2 screen | type |
|---|---|---|---|
| 3 | 1 landing | Landing — «कौन-सी संख्या बड़ी?» | landing |
| 4 | 2 | **T01** Aaru & Pari, block trays 34 / 26 | `CMP_TRAYS_INTRO` |
| 5 | 3 | **T02** पहले दहाई देखिए (34 vs 26) → tap the bigger | `CMP_TENS_FIRST` |
| 6 | 4 | **T03** दहाई बराबर, अब इकाई देखिए (34 vs 38) | `CMP_ONES_NEXT` |
| 7 | 5 | **T04** 38 > 34 — the symbol | `CMP_SYMBOL_INTRO` |
| 8 | 6 | **T05** story end — they build houses | `CMP_HOUSES` |
| 9 | *new* | **G01** tap the bigger: 42 / 35 (blocks) | `CMP_TAP_BIGGER` |
| 10 | *new* | **G02** tap the bigger: 38 / 52 (digits) | `CMP_TAP_BIGGER` |
| 11 | *new* | **G03** tap the bigger: 64 / 61 (digits) | `CMP_TAP_BIGGER` |
| 12 | 19 | **G04** 64 □ 61 | `CMP_SYMBOL_FILL` |
| 13 | 23 | **G05** 76 □ 67 | `CMP_SYMBOL_FILL` |
| 14 | 20 | **G06** 29 □ 41 | `CMP_SYMBOL_FILL` |
| 15 | 24 | **P01** कौन-सी संख्या 41 से छोटी है? | `CMP_REF_PICK` |
| 16 | 27 | **P02** 49 किस संख्या से छोटी है? | `CMP_REF_PICK` |
| 17 | 30 | **P03** which statement is true? 45 < 54 | `CMP_TRUE_STATEMENT` |
| 18 | 21 | **P04** sort around 50 | `CMP_SORT` |
| 19 | 26 | **P05** sort around 30 | `CMP_SORT` |
| 20–22 | 25 → "GAME" | **GAME** space race to the station | `SPACE_RACE` |
| 23 | 33 | **CEL** celebration (deck: "—", unchanged) | `CELEBRATION` |

Phase gates (the engine's peek interstitials) fire before G01 and before P01.

---

## Landing (deck slide 3)

| # | ask | status | proof |
|---|---|---|---|
| L1 | Title «कौन-सी संख्या बड़ी?» | ✅ | `card` title · `render` 00_landing |
| L2 | "Visual: Aaru and Pari with their block trays." | ✅ | hero image cut from the deck's own title art (34 and 26 trays) · `render` 00_landing |
| L3 | "Animation: Swifty waves; title fades in; start button pulses." | ✅ | waving landing Swifty kept; `cmpTitleIn` fade + `cmpBtnPulse` on शुरू करें · `engine` |
| L4 | VO "नमस्ते दोस्त! मैं हूँ स्विफ्टी। आज हम सीखेंगे—कौन-सी संख्या बड़ी है और कौन-सी छोटी।" | ✅ `vo` | `vo_landing` (the engine plays it on load / first tap / the 🔊 chip) |

## T01 — trays (deck slide 4)

| # | ask | status | proof |
|---|---|---|---|
| T1.1 | "Reveal both children and their trays." + VO1 | ✅ | kids + trays fade in on VO1 · `render` 01_T01_a |
| T1.2 | "Highlight each tray in turn." + VO2 | ✅ | trays glow one after the other, cued inside VO2 |
| T1.3 | "Enlarge one rod; highlight its ten blocks in sequence." + VO3 | ✅ | rod zooms, cells light 1→10 with a count on each, paced to VO3 |
| T1.4 | "Highlight his rods, then loose blocks. Reveal 34." + VO4 | ✅ | rods → loose blocks (cued at «चार इकाई») → 34 pops above the tray (at «चौंतीस») · `render` 01_T01_b |
| T1.5 | same for Pari, reveal 26 + VO5 | ✅ | as above, cued at «छह इकाई» / «छब्बीस» |
| T1.6 | "Write the instructional text here" (on-screen text left blank by the SME) | ⚑ | wrote **«किसके पास ज़्यादा ब्लॉक्स हैं?»**, taken from VO2 — please confirm |
| T1.7 | Idle (7s) | ✅ | Next is enabled after VO5 and pulses after 7 s idle |

## T02 — tens first, then tap (deck slide 5)

| # | ask | status | proof |
|---|---|---|---|
| T2.1 | "in the image: remove names; only keep the number icon (34 and 26 as headers)" | ✅ | boards carry only the number pill; no names · `render` 02_T02_a |
| T2.2 | "Fade the loose blocks slightly; keep rods bright." + «पहले दहाई देखिए।» | ✅ | इकाई column dims, rods glow |
| T2.3 | "Align two matching pairs of rods. Highlight Aaru's extra rod." | ✅ | paired rods outlined blue in step, the 3rd rod glows yellow |
| T2.4 | "Restore all blocks. Highlight 34 and 26." | ✅ | both pills glow |
| T2.5 | "Remove highlights; activate both number buttons." + «अब बड़ी संख्या पर टैप कीजिए।» | ✅ `driven` | pills turn into yellow buttons; title switches to the instruction (as mock-up 2) |
| T2.6 | Correct: "chime and confetti; no VO · 34 glows and soft chime" | ✅ `driven` | tick + green glow + chime + confetti, no VO; Next enables · `render` 02_T02_b |
| T2.7 | Incorrect: «दहाई देखिए। फिर से चुनिए।» · "26 wiggles; highlight the rods" | ✅ `driven` | wiggle + soft error + rods blink; both stay active; Next stays off |
| T2.8 | idle 10 s: VO «बड़ी संख्या पर टैप कीजिए।» + both buttons pulse, never revealing; any tap resets; not a wrong attempt | ✅ | measured real-time: pulse on both at 10 s |

## T03 — tens equal, look at ones (deck slide 6)

| # | ask | status | proof |
|---|---|---|---|
| T3.1 | "Reveal both block groups and their numbers." | ✅ | boards 34 / 38 fade in |
| T3.2 | "Highlight the three rods on each side together." | ✅ | `render` 03_T03_a |
| T3.3 | "Fade the rods slightly; highlight the loose blocks and digits 4 and 8." | ✅ | title becomes «दहाई बराबर, अब इकाई देखिए» (mock-up); ones digits + footer counts highlighted |
| T3.4 | "Align four matching pairs of loose blocks. Glow the four extra blocks on the right." | ✅ | 4 blue pairs, then the 4 extra cubes glow |
| T3.5 | "Highlight 38 and its full block group. Enable Next." + idle 7 s pulse | ✅ | `render` 03_T03_b |

## T04 — the symbol (deck slide 7)

| # | ask | status | proof |
|---|---|---|---|
| T4.1 | "Move 38 and its blocks to the left, 34 and its blocks to the right. Fade the blocks; enlarge the numbers." | ✅ `driven` | the two groups slide past each other, blocks fade, numbers grow to 196 px · DOM confirms 38 is first |
| T4.2 | "Reveal > between them: 38 > 34." | ✅ | green chevron draws itself in |
| T4.3 | "Trace the two arms of >; highlight its open side facing 38." | ✅ | stroke re-traced, then a glow on the open side + 38 glows |
| T4.4 | "Highlight 38 → > → 34 in sync with the VO. Enable Next." | ✅ | cued at «चौंतीस» / «से बड़ा» · `render` 04_T04_b (matches mock-up 38 > 34) |
| T4.5 | VO «इसे hum padhte hain—…» | ⚑ | romanised words written in Devanagari: «इसे हम पढ़ते हैं—अड़तीस, चौंतीस से बड़ा है।» |

## T05 — story end (deck slide 8)

| # | ask | status | proof |
|---|---|---|---|
| T5.1 | "दोनों अपनी trays के साथ दिखें। परी की tray हल्की highlight हो।" + «परी के पास आरू से adhik…» | ✅ ⚑ | trays 34 / 38, Pari's softly lit; "adhik" → «अधिक» |
| T5.2 | "आरू और परी ब्लॉक्स जोड़कर घर बनाने लगें।" | ✅ | cross-fade to the deck's house-building picture · `render` 05_T05_b |
| T5.3 | "दोनों मुस्कुराएँ। Next active; tap → guided practice का पहला सवाल" | ✅ `driven` | Next → phase gate → **G01** |

## G01–G03 — tap the bigger number (deck slides 9–11)

| # | ask | status | proof |
|---|---|---|---|
| G1.1 | 42 / 35 cards with दहाई–इकाई boards (mock-up), "activate after the VO. Keep Next disabled." | ✅ `driven` | `render` 06_G01_a |
| G1.2 | Correct: «शाबाश! बयालीस बड़ी संख्या है।» "glows with a tick and soft chime. Enable Next." | ✅ `driven` | tick + glow + chime; **Next is enabled, never auto-advanced** |
| G1.3 | WA1 «दहाई की पट्टियाँ देखिए…» "35 wiggles … highlight both sets of ten-rods equally; fade the unit blocks" | ✅ `driven` | `render` 06_G01_b_wa1 |
| G1.4 | WA2 «चार दहाई, तीन दहाई…» "Highlight the four rods under 42, then outline its whole card. Disable 35. After the child taps 42 → tick, chime; Next." | ✅ `driven` | `render` 06_G01_b_wa2, 06_G01_c |
| G1.5 | 7 s idle: pulse both; after WA2 only 42; never a wrong attempt | ✅ | `engine` idle handler |
| G1.6 | "Correct — Explanatory VO (alternative)" | ⚑ | recorded in the card as `correct_explain` (`vo_g01_correct_x`); the short VO plays. Switch per screen if preferred |
| G2.1 | 38 / 52 digit cards (mock-up) · WA1 «एक बार फिर देखिए…» · WA2 highlight 3 and 5 · WA3 highlight 5, outline 52, disable 38 · correct «शाबाश! बावन…» | ✅ `driven` | `render` 07_G02_* |
| G3.1 | 64 / 61 digit cards · WA1 «दोनों में छह दहाई…» (6s, then 4 and 1) · WA2 highlight 4, outline 64, disable 61 | ✅ `driven` | `render` 08_G03_* |
| G3.2 | speaker note: "first wrong attempt mein second wrong attempt ka hint aana hai. remove WA3" | ✅ | two rungs exactly as the table now reads; no WA3 |
| G3.3 | "First 7s idle — a ghost hand demonstrates tapping 64. The demonstration does not submit." Later idles pulse both | ✅ `driven` | `render` zz_G03_ghost_hand; DOM confirms nothing submitted; 2nd idle pulses both |

## G04–G06 — put the symbol (deck slides 12–14)

| # | ask | status | proof |
|---|---|---|---|
| S.1 | Q «सही चिह्न चुनिए।» "Reveal 64 □ 61 and both symbol buttons together. Activate after the VO. Keep Next disabled." | ✅ `driven` | on-screen prompt = the VO |
| S.2 | Correct: "Move > into the blank … green glow … soft chime. Highlight the expression in sync with the VO, then enable Next." | ✅ `driven` | tap **or drag** a symbol; it flies into the blank · `render` *_e_correct_drag |
| S.3 | WA1 «चिह्न का मुँह बड़ी संख्या की ओर खुलता है…» "incorrect symbol enters the blank, wiggles … returns to its button. Highlight the open sides of both symbols equally." | ✅ `driven` | `render` 09_G04_b_wa1 |
| S.4 | WA2 hint pop-up: "Dim the main screen … 64 left / 61 right with दहाई–इकाई columns … 6 rods + 4 units / 6 rods + 1 unit … rods together, then units … aligned … no number or symbol highlighted" | ✅ `driven` | `render` 09_G04_c (G05: 7+6 / 6+7, G06: 2+9 / 4+1, rods only) |
| S.5 | Return: "Enable the return arrow after the hint finishes. On tap, close the pop-up … both buttons active" + «अब सही चिह्न चुनिए।» · popup idle pulses the arrow | ✅ `driven` | arrow disabled during the hint, enabled after |
| S.6 | WA3: "automatically place > in the blank. Highlight the symbol's open side facing 64. Disable both options and enable Next after the explanation." | ✅ `driven` | Next waits for both the VO and the placement · `render` 09_G04_d |
| S.7 | G04 explanatory correct VO (alternative) | ⚑ | in the card as `vo_g04_correct_x`, not played by default (as G1.6) |
| S.8 | VO typos: «…उनतीस, इकतालीस ससे छोटी…» | ⚑ | «ससे» → «से». Spelling «चिन्ह» standardised to «चिह्न» (round 1's spelling, standard Hindi) |

## P01–P02 — less than / greater than (deck slides 15–16)

| # | ask | status | proof |
|---|---|---|---|
| R.1 | "Show 41 above the options as a reference" — mock-up `__ < 41` / `49 < __` | ✅ | replaces round 1's «प्रश्न सुनिए» box · `render` 12_P01_a, 13_P02_a |
| R.2 | VO «कौन-सी संख्या (इकतालीस) 41 से छोटी है?» | ⚑ | read as the reading note it is: VO «…इकतालीस से छोटी है?», screen «…41 से छोटी है?» |
| R.3 | Correct «शाबाश! उनतालीस, इकतालीस से छोटी है।» — glow, chime, Next | ✅ `driven` | the blank also fills with 39 / 51 |
| R.4 | WA1 «एक बार फिर देखिए।» / «फिर से कोशिश कीजिए।» — wiggle, all stay active | ✅ `driven` | |
| R.5 | WA2 same screen: highlight 41, then 4 at «चार दहाई», 1 at «एक इकाई»; no blocks or pop-up | ✅ `driven` | cued to the words |
| R.6 | "Return from hint — Enable the return arrow…" | ⚑ | these two screens have **no pop-up** (the row above says so), so there is no arrow to enable: the return VO plays straight after the hint and all cards stay active |
| R.7 | WA3 «उनतालीस, इकतालीस से छोटी है।» "Outline 39 and disable 43 and 50. After the child taps 39 → tick, chime; Next." | ✅ `driven` | |
| R.8 | P02 «इक्यावन, उनचास से बड़ी संख्या है।।» | ⚑ | doubled danda removed |

## P03 — which statement is true (deck slide 17)

| # | ask | status | proof |
|---|---|---|---|
| P3.1 | Q VO, both cards equally prominent, active after VO | ✅ | crocodile-mouth symbols kept from round 1 |
| P3.2 | Correct: "45 < 54 glows with a tick and soft chime. Highlight 45, then <, then 54 with the VO. Enable Next." | ✅ `driven` | |
| P3.3 | WA1: open sides of the symbol in **both** cards highlighted equally, then 45 and 54 in both cards pulse; nothing marked right | ✅ `driven` | `render` 14_P03_b |
| P3.4 | WA2: "highlight 4 and 5, then <. Outline the whole correct card and disable the wrong card. After the child taps → tick, chime; Next." | ✅ `driven` | `render` 14_P03_c, 14_P03_d |

## P04–P05 — sort (deck slides 18–19)

| # | ask | status | proof |
|---|---|---|---|
| ST.1 | "Reveal both labelled boxes, then all six cards. Highlight each box as its label is spoken. Activate after the VO." | ✅ | boxes glow at «पचास से बड़ी» / «पचास से छोटी» inside the prompt VO |
| ST.2 | Correct: "snaps into the box with a soft chime and brief green glow. Lock it." | ✅ `driven` | |
| ST.3 | WA1 «फिर से कोशिश कीजिए।» card wiggles, returns | ✅ `driven` | |
| ST.4 | WA2 «ध्यान से देखिए। यह संख्या 50 से बड़ी है या छोटी?» "Enlarge the selected card beside 50. Highlight both tens digits equally." | ✅ `driven` | `render` 15_P04_b_49_wa2 |
| ST.5 | "For 55: «दहाई बराबर हैं। अब इकाई देखकर तुलना कीजिए।» … tens 5s, then ones 5 and 0" | ✅ | applied to every equal-tens card (55 vs 50, 31 vs 30) |
| ST.6 | WA3 «उनचास, पचास से छोटा है। इसे इस डिब्बे में रखिए।» "Highlight the correct box … Allow that card to enter only the correct box." | ✅ `driven` | wrong box refuses it, not counted · per-number lines for all 12 numbers |
| ST.7 | "Track wrong attempts separately for each number. A drop outside both boxes … does not count." | ✅ `driven` | |
| ST.8 | All sorted «शाबाश! आपने सभी संख्याएँ सही जगह रखीं।» "Both completed boxes glow. Enable Next." | ✅ `driven` | `render` 15_P04_c |
| ST.9 | Explanatory correct VO (alternative) | ⚑ | all 12 lines recorded in the card (`vo_cmp_<n>_<pivot>`); `data.correct_vo: "short"` → set `"explain"` to switch |

## GAME — space race (deck slides 20–22)

| # | ask | status | proof |
|---|---|---|---|
| GM.1 | Character selection: three space creatures with spaceships, dark-blue space; tap one, highlight, activate «शुरू करें» · VO «अपने साथी को चुनिए।» | ✅ `driven` | dino / alien / dragon drawn as vector art after the mood board · `render` 17_GAME_a/b |
| GM.2 | Race begins: three creatures in vertical lanes near the bottom, selected one outlined, ships face up · VO «अंतरिक्ष स्टेशन तक पहुँचिए!…» | ✅ `driven` | chosen creature in the centre lane with a gold outline + ring |
| GM.3 | Fixed control panel **below the creatures** with two large buttons < and > | ✅ | (the mood board draws them at the side; the written spec says below — followed the spec) |
| GM.4 | Vertical flight: stars, planets, small asteroids scroll down; creatures stay low | ✅ | parallax star layers + drifting planets kept to the screen edges |
| GM.5 | Blocker: three large asteroids, number · empty symbol asteroid · number; all three stop at a safe distance | ✅ `driven` | `render` 17_GAME_c |
| GM.6 | Buttons activate once the blocker settles; the chosen symbol moves from the panel into the middle asteroid; left-to-right reading | ✅ `driven` | |
| GM.7 | Only a correct symbol clears it: crack, break into pieces, drift away; flight resumes; next blocker | ✅ `driven` | `render` 17_GAME_d |
| GM.8 | Finish after the 5th: space station, selected creature leads the arrival, companions follow; stars, applause, «फिर से खेलें» · VO «वाह! आप अंतरिक्ष स्टेशन पहुँच गए!» | ✅ `driven` | `render` 17_GAME_e; Next then goes to the celebration |
| GM.9 | Feedback: every wrong attempt = error sound only; blocker stays; both symbols active; 3rd wrong the same — no hint, VO or hand | ✅ `driven` | 3 wrong taps on blockers 1 and 4: blocker still there, no overlay/hand |
| GM.10 | Pairs 24<42, 64>61, 76>67, 29<41, 58>53 | ✅ `card` | |
| GM.11 | Dev rules: large clear numbers; same L→R layout; all stop at each blocker; wrong count reset per blocker; no restart on wrong; one tap at a time, input paused during movement/feedback/breaking; 5-step progress; gentle background away from question and controls | ✅ `driven` | progress fills 1→5 |
| GM.12 | "Play soft space music continuously, with a sound toggle. Keep VO audible above the music." | ✅ ⚑ | procedural WebAudio pad (no file) at low gain; 🔊/🔇 toggles music only. Swap in a real track later if wanted |

## Celebration (deck slide 23)

| # | ask | status |
|---|---|---|
| C1 | Recommendations "—" | ✅ unchanged · `render` 18_CEL |

## Chrome changes taken from the mock-ups

| # | change | status |
|---|---|---|
| U1 | Next is an arrow-only yellow pill (every mock-up) | ✅ |
| U2 | Tutorial titles sit in a white box with a blue border (mock-ups 5, 6) | ✅ |
| U3 | Header prompt centred and larger (mock-ups 9–11) | ✅ |
| U4 | Manual hint (💡) button hidden on the new screens — every ladder in the deck is automatic | ⚑ |

---

## Open questions for the SME

1. **Screens not in the deck were removed** (round-1 pages 7–18, 22, 28, 29, 31, 32: the 43/47 orange
   story, 27 vs 72, the mouth story, ordering 4 numbers ×2, "between 47 and 59", 90□99, 86□68). The deck's
   own flow (slide 8 → guided Q1; page 25 relabelled GAME) implies this. Their data is preserved in
   `1_SPEC/card.round1.json` and their art in `1_SPEC/round1_art/` if any should come back.
2. **Phases.** Guided = the 3 tap screens + 3 symbol screens (76□67 was practice in round 1); practice =
   41, 49, true statement, both sorts (sort-50 was guided), game. Mastery counts P01–P05.
3. **Story continuity.** Pari has 26 blocks on slide 4 and 38 on slides 6–8 (the deck's numbers). No beat
   says she got more — add a line, or change one number?
4. **Correct VO:** short or explanatory? (G01, G04, P02, sorts carry both.)
5. **Art.** Aaru, Pari and the two scenes are cut from the deck's own mock-up art (`1_SPEC/cut_characters.py`).
   Replace with final art if the mock-ups were placeholders; the game's creatures/asteroids/station are
   vector art in code.

## ⏳ Pending

| # | item |
|---|---|
| V1 | **Voice-over: 103 lines, none recorded** (as in round 1 — no TTS key here). List: `1_SPEC/VO_RECORDING_LIST.md`. The game runs silently meanwhile, pacing every step from the line's length. |
