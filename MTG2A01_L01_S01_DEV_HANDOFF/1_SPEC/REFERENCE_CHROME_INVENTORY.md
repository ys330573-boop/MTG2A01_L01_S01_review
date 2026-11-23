# Reference chrome inventory — `ananya-goswami/MTG2A01_L03_S01` (round 3)

What the reference build's shell does, read from its `index.html` (engine stamp `2026.07.16i-r4-unified`,
heavily revised) and checked by running it. **Round 3 adopts this shell as-is**; only this lesson's
screens (the PPT's content and flow) sit inside it. Format: *trigger → effect (asset)*.

## Boot and landing

| trigger | effect | asset |
|---|---|---|
| page opens | white boot loader until the landing's own files are in (10 s watchdog) | `gif/loader.webp` |
| loader lifts | landing: sky backdrop with drifting / twinkling decorations, the start card with a scene behind the title, Swiftee waving (drawn on a canvas so it never blinks) | `startnew_bg_plain.webp`, `bg_landing_v3.webp`, `start_card.webp`, `bgdeco_*.svg`, `gif/new_landing_swiftee_anim.webp` |
| loader lifts | greeting VO plays (autoplay blocked → on the first tap anywhere) | `vo_landing` |
| greeting playing | the speaker chip animates; a tap on it is ignored | landing `.sg-vo` chip (inline SVG) |
| greeting **ended** and landing build done | the play button appears for the first time — gold, one-shot pop + ring, then a strong idle pulse ~0.6 s later. Never a grey/disabled button on screen. 18 s watchdog forces it | `btn-play-round.svg` |
| play tapped | `sfx_play`; background music starts (never before); full-screen on phones; the tutorial transition | `sfx/sfx_play.ogg`, `sfx/bgm.ogg` |

## Phase transitions (automatic, once each: → tutorial, → guided, → practice)

| trigger | effect | asset |
|---|---|---|
| play tap / first slide of a new phase | stage blurs; Swiftie peeks up from the bottom edge (canvas player, lip-synced to her line) | `gif/peeking_tutorial.webp`, `peeking_guided.webp`, `peeking_practice.webp` |
| her mouth opens (2.72 s) | the line plays; the headline appears **as she says its words** | `vo_pt_tutorial` «ध्यान से देखिए और मेरे साथ जानिए। चलिए, शुरू करें!» · `vo_pt_guided` «बहुत बढ़िया! चलिए, साथ में करें!» · `vo_pt_practice` «वाह! अब आपकी बारी!» |
| line ends | she ducks back down; the next slide mounts | — |

## Every screen

| trigger | effect | asset |
|---|---|---|
| any `vo_*` line starts | every speaker greys out and is untappable; a clear layer blocks all taps (VoLock) | — |
| a run of lines (Swiftie's turn) | speakers stay grey through the gaps between lines (`holdTurn`) | — |
| the child's turn begins (answers ready / Next live) | speakers live at once; taps reach the game | — |
| VO playing | **only** the chip the line belongs to animates (feedback lines move no chip) | header `#audioChip` / tutorial `.tut-audio` |
| speaker tapped while a line plays | ignored (logged as `audio_replayed`, ignored) | — |
| Swiftie (non-tutorial screens) | circular head left of the prompt pill: talking still → try-again → hint → celebrate (animated heads play once) | `sw_head_*.webp`, `gif/sw_head_*_anim.webp` |
| tutorial screens | grid-paper frame, standing Swiftie bottom-left with the speaker chip at her shoulder; no header | `start_mascot.webp` |
| any VO | background music ducks under it (fade, not a jump) | — |
| tab hidden / phone held upright | VO, SFX, music pause and resume; a "turn your phone" card | — |
| screen sizes | the 1333×750 stage contain-fits; the bands beside it mirror the stage's own backdrop | — |

## Answering (their standard tap behaviour)

| trigger | effect | asset |
|---|---|---|
| answers appear | cards pop in one by one with a rising "bloop", **then** the question is asked | procedural `sfxCubePop` |
| wrong tap | amber shake (kit `wrongSelect`), `sfx_wrong`, Swiftie try-again → hint, the screen's help ladder plays; no taps meanwhile | `sfx/sfx_wrong.ogg` |
| last rung (show answer) | the others fade + lock, the right card glows, the **hand nudge** goes under it | `nudge_hand_new.svg` + ripple/spark SVGs + `sfx_nudge` |
| right tap | card green (kit `correctSelect`), the others leave, `sfx_correct`, Swiftie celebrates, the correct VO, **confetti last** across the whole window | `sfx/sfx_correct.ogg`, `sfx/sfx_confetti.ogg` |
| 7 s idle | the screen's idle cue; never counts as a wrong attempt; never interrupts a line (waits 7 s of quiet) | — |
| hand nudge rules | only ever under an interactive target, never on Next / play / any button; with an encouraging chime | `sfx/sfx_nudge.ogg` |

## Next and end

| trigger | effect | asset |
|---|---|---|
| screen finished | the Next arrow pill appears only **after the confetti has landed**; invisible until then; pulses continuously once live; no hand on it | — |
| Next tapped | `sfx_next` | `sfx/sfx_next.ogg` |
| celebration | sunburst end screen, no text; the jingle, then Swiftie jumps and says the line; star burst; "आगे बढ़ें" arrow after the line | `end_screen.webp`, `voiceover/sfx_celebrate.ogg`, `last_swifty_end.webp` → `last_swifty_still.webp` |

## Telemetry / platform

GameBus signals (dev-only firehose) + xAPI verbs through the platform bridge (`activity_launched`,
`screen_viewed` / `question_started`, `question_answered`, `hint_used`, `audio_replayed`,
`activity_completed`), first-try score over every guided + practice question (`recordResult`).

---

## Conflicts with the PPT, and what wins

| # | reference | PPT | round 3 |
|---|---|---|---|
| K1 | a right answer auto-advances after the confetti | "Enable Next" after a correct answer (every screen) | **PPT** — Next appears after the confetti (the reference's Next behaviour), no auto-advance |
| K2 | idle cue on questions = Swiftie re-asks the question | "7 seconds idle — **No VO**. Pulse the active cards" | **PPT** — pulse + the reference's nudge chime, no VO. T02 keeps its PPT idle VO (10 s) |
| K3 | hand nudge at the last rung | PPT doesn't ask for it, doesn't forbid it | **reference** — hand added under the right answer at the last rung (not in the game: PPT says no hand there) |
| K4 | confetti on every correct answer | some rows say only "glow + chime" | **reference** — confetti on every correct answer (PPT never forbids it) |
| K5 | end screen has no text | round 2 showed the title on it | **reference** |
| K6 | header prompt left-aligned, 30 px; tutorial title 64 px | the SME mock-ups draw a centred, boxed title | **reference** (round 2's centred / boxed overrides removed) |
| K7 | music = `bgm.ogg` from the play tap | the game wants "soft space music with a sound toggle" | both: `bgm.ogg` everywhere, the game's own space music while racing (`bgm` paused there; the toggle mutes the game's music) |
| K8 | game: their wrong taps run a hint ladder | game: "only error sound … no hint, VO or hand" | **PPT** |
