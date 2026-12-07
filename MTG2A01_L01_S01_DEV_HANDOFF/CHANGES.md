# CHANGES — MTG2A01_L01_S01 «संख्याओं की तुलना»

## «अब आपकी बारी!» only before P04 (2026-12-07)

**Ask (user):** the «अब आपकी बारी!» transition screen should come only before P04; remove it anywhere else.

- It also came up at G06 -> P01: the shell's own gate for the practice phase. That one is now off (the practice phase
  is marked as already gated when a slide carries `gate_before: "practice"`), so G06 goes straight on to P01.
- Before P04 it plays as before. The other screens are unchanged: the start «चलिए, शुरू करें!» and T02 -> G01
  «चलिए, साथ में करें!».
- Checked: T02 -> G01 «चलिए, साथ में करें!», G06 -> P01 no screen, P03 -> P04 «अब आपकी बारी!». Full QA 143 / 0.

## Title slide: white bubble title, no outline (2026-12-07, SME)

- The title «संख्याओं की तुलना» is white bubble letters with no amber outline. A white edge in the letters' own colour makes
  them fuller, and a soft purple shadow sits under them. The banner is unchanged.

## P04: tray later, pulse-only boxes with VO-synced labels, no repeat wiggle (2026-12-07)

**Ask (user):** the cards' tray was there from the start. It should come in after the boxes, with the cards after it. The
box highlight should be a pulse with no orange glow, and the label text should light in sync with the VO. After a wrong drop
the card wiggled again once the guide had lit it.

- **Order:** the boxes come in, then the tray (on «देखिए»), then the cards rise into it one by one.
- **Highlight:** a box pulses only. Its label lights word by word with the VO: «50» on «पचास», «से», then «छोटी» / «बड़ी».
  The text turns yellow and the pill pulses, in the prompt and in the WA3 line. WA3 no longer shows the orange ring.
- **Wiggle:** `cmpWiggle` now takes its class off when the wiggle ends, and `cmpFlash` drops any leftover wiggle or pulse
  first. Before, the wiggle replayed when the highlight ended. This shared fix applies to every screen.
- QA driver: the WA3 check now looks for the pulse and the label words instead of the orange ring. Full QA 143 / 0.

## Space Race: both buttons go when the right sign turns green (2026-12-07)

**Ask (user):** after a right answer, the tapped button stayed on screen until the asteroid broke. It should go as soon
as the sign lands and turns green.

- `clearBlocker` (game.js) now hides both buttons as the sign turns green. Before, it kept the tapped one until the
  break, about a second later. A wrong answer still keeps both up for the retry.

## Space Race: the asteroid row blocks all three lanes (2026-12-07)

**Ask (user):** the asteroids looked like the two side racers could fly past them. Make them a little bigger so the
path looks blocked, without overlapping the racers and without going too big.

- The asteroids are 264 px (they were 196), overlap a little more, and the row starts higher (top 40, it was 64). The row's
  ends now sit over the side racers. The numbers, the "?" box and the landed sign grow with them.
- Checked at the worst case (every racer at its furthest lead, 58 px, plus the 8 px bob): the rocks still clear every racer.

## Space Race: no button glow, soft curved signs (2026-12-07)

**Ask (user):** take the light-blue glow off the < > buttons; the sign that lands in the asteroid is too sharp. Make it
curved like the game's title, since sharp shapes don't suit kids.

- The breathing sky-blue halo (`.sr-btn::before`) and the sign's blue haze are gone. The buttons keep their face, rim
  and base.
- The race's signs (on the buttons and the one that flies into the asteroid) now come from `srSoftSym` in
  `6_GAME_SPACE_RACE/game.js`. The tip is a smooth curve, the arms bow slightly, the ends are round and the stroke is
  13 (it was 11). The tutorials' and practice slides' signs (`cmpSym`) are unchanged.

## Title slide: white bubble title, no stroke (2026-12-07)

**Ask (user):** the title's words in white, bubble style, without a stroke - kid-friendly.

- The words are white (a soft white-to-lilac fill toward the bottom, for a puffy look). There is no outline round the
  letters any more, only a deeper-violet step right under each letter for depth and a soft shadow. The purple banner
  with the gold rim is unchanged. Measured: nothing touches. Full QA 143 / 0.

## G02 / G03: the tables open step by step, blocks one by one (2026-12-07)

**Ask (user):** on a wrong attempt the blocks seemed to slide in from left to right all at once. Instead: first the box,
then the blocks one by one («टुक टुक»), a little quick, in sequence with the VO, smooth enough for kids to follow.

- The number chart no longer slides into the table: its layout switches at once (no transitions while opening) under a
  quick fade, so the table and its number card appear on the card (~0.4 s).
- Then the blocks come in one by one, rods first and then cubes, 0.11 s apart, each with the cube «tuk» (rising notes;
  the two tables tick side by side with one sound per step).
- The wrong-attempt VO now starts only when the last block is in, so «दहाइयाँ» / «इकाइयाँ» light up finished tables.
  G02: about 1.3 s from the tap to the line. Full QA 143 / 0.

## P01 / P02: the sentence in a panel, the number in a box (2026-12-07)

**Ask (user, picture of «? < 41»):** add a box panel here too.

- The sentence now has the G04-G06 look: a white panel around it (border + soft shadow), and the given number (41 / 49)
  in its own light-blue box, the same size as the «?» box (196 x 146). Once the answer lands in the «?» box, that box
  turns the same light blue, so the finished sentence reads [39] < [41] / [49] < [51]. Full QA 143 / 0.

## Slide changes: no flash of the new slide's pieces (2026-12-07)

**Ask (user):** going from one slide to the next, the pieces showed, vanished and came back. They should come in smoothly,
one by one, in sync with the VO.

- Cause: a new slide's cards / options were drawn visible and hidden a moment later (after a layout read), so their
  opacity transitions ran that hide as a visible fade-out before their own entrance.
- Fix (every slide, in the `mountSlide` wrapper): while a slide mounts and for its first frames, `body.cmp-mounting`
  turns transitions off on the stage. What starts hidden is hidden from the first frame and comes in only on its own cue
  (T02: 34 on «चौंतीस», 38 on «अड़तीस»; G01-G03: the cards rise in one by one; etc.).
- Filmed at 50 ms (T02, G02, G05, P02, reached through the real slide change): no flash. Full QA 143 / 0.

## SME round 6: the tutorial review (2026-12-07)

1. **Visual hierarchy (T01, T02):** the number is the focus now. The number card is 116 px tall with 92 px digits (it was
   82 / 60), and its centre still sits on the table's top border. The place-value table and blocks are smaller: card
   290 px (was 340), rods 19 px (was 25), cubes 22 px (was 29), headings 22 px (was 28). After the tracing the
   numbers grow to 116 px.
2. **T01, the children one by one:** «आरू और परी ब्लॉक्स से खेल रहे हैं।» Aaru's face, tray and blocks rise in on «आरू»,
   then Pari's on «परी», with the bloop. They are no longer both there at load with a late second one. The faces
   bounce on «किसके» / «ज़्यादा» as before.
3. **T01 block containers:** a plain purple border, no shadow and no tinted inside (the face ring has no shadow either).
4. **Digit highlight:** a lit tens / ones digit grows evenly from its own centre (it was anchored low, so it rose
   upward). It is green for tens and yellow for ones, lit at 1.16x with a 1.16x pulse. The digits keep a little room
   between them so a lit digit never runs into its neighbour.
5. **Number-card highlight (every number card in the lesson):** the card pops up to 1.12x and gets a yellow border with a
   soft glow. It stays like that until the VO has finished saying its number (the recorded word timings: from the word's
   start to the next word), at least 0.7 s, and then settles back. Every cue now knows its word's length (`cmpCueSpan`,
   `CMP.cueSpan`). The children's faces keep the old bounce (`cmpFacePop`), as they are not number cards.
6. **Tracing > / <, a margin at the point:** near the point the finger may stray further (34 units, not 22), a jump
   across the corner still counts, and a stroke that went from one end down both arms to the other end completes the
   whole sign, including any untraced bit at the point. Checked: a wobbly stroke that cuts the corner 38 % before the
   point completes both > (T01) and < (T02) with no wrong attempt.
7. **The open mouth stays inside the sign:** the two scissor lines start at a pivot inside the opening (17 units from
   both arms) and grow out of it as they turn. They end parallel to the arms, a clear gap inside them, and stop short of
   the arms' ends. They never touch or cross the sign's strokes (checked on both signs, frame by frame).
8. **T02, the numbers one by one:** «आइए, अब चौंतीस और अड़तीस की तुलना करते हैं।» 34 rises in with its table and
   blocks on «चौंतीस», then 38 on «अड़तीस». The extra pop / pulse on the second number is gone.

Also: T01's rod split lays its ten blocks out at 24 px (was 27) so the row fits the smaller card. Full QA 143 / 0.

## Title slide: the title's colours as the user's picture; the < back to its earlier look (2026-12-07, round 4)

**Ask (user):** make the title look better (space theme, one colour). After a night-sky banner try, they asked for the
colours exactly as their picture, smooth curves on the matras (ों, ी), and the earlier < sign. Change nothing else.

- The night-sky banner try was dropped; the purple banner with the gold rim stays as it was.
- The words are cream at the top to golden yellow at the bottom, as in the picture (no orange at the bottom any more). They have
  a smooth amber edge drawn in 8 directions, so it follows the curves of the matras instead of squaring them off, plus a
  darker amber step below and a soft purple shadow. The font is unchanged (Baloo 2 ExtraBold, the same as the picture).
- The < is back to its earlier look (blue line on a white rim, soft blue glow). Its size and its place, centred on the
  numbers' line, are unchanged.
- Nothing else changed. Measured: nothing touches. Full QA 143 / 0.

## Title slide: smaller दहाई / इकाई panels, the < on the numbers' line (2026-12-07, round 3)

**Ask (user):** make the «दहाई» / «इकाई» panels a little smaller, the same size on both sides, so the numbers get the focus;
put the < exactly between the two numbers, on their line.

- Cards are 262 px wide (were 300). Each panel is a fixed 118 px tall (was 160+) on both cards. Rods are 76 px, cubes 13 px,
  headings 16 px. The number tabs keep their size (70 px numbers).
- The < is 100 px. Its centre sits on the tabs' centre line (measured: both at y 338), halfway between the two numbers.
- Measured: nothing touches (tabs 26 px under the title, the sign 55 px above Play). Full QA 143 / 0.

## Title slide: the place-value cards exactly as the user's picture (2026-12-07, round 2)

**Ask (user, the SME did not like the row; picture of 25 < 32):** make the cover's place-value cards exactly like the picture.

- Each number is a tall white card (300 px wide). The number is 70 px on a light tab that rides the card's top edge, with a green
  «दहाई» panel (rods, 104 px) and a peach «इकाई» panel (cubes, 18 px, stacked from the bottom) side by side below it.
- The < sits between the two cards near their top as a neon tube: a light core in a blue band, glowing. Play is below it.
- The card stays at the repo's 1114 x 456. Measured: title / tabs / cards / sign / Play never touch (tabs 12 px under the
  title, the sign 24 px above Play). Full QA 143 / 0. CSS appended at the end of `4_ENGINE/cmp_styles.css`.
- The small yellow rays above the sign in the picture stay out (the user had asked for them to be removed on 2026-12-06).

## Title slide: the repo's card size, the row from the user's picture (2026-12-07)

**Ask (user, with a picture of [table | 34] < [38 | table]):** the cover's card at the same size as the repo
(ananya-goswami/MT02A01_L04_S01), and the place-value table, number and sign laid out like the picture. Follow-up:
keep the sign as it is and change only where it sits.

- **Card:** back to the repo's 1114 × 456 (it was 548 tall).
- **Row:** one row, like the picture: [place-value table | 25]  <  [32 | place-value table]. Each side is a white panel
  holding the table and its number in a light-blue number box, the number on the side nearer the sign.
- **Sign:** looks the same as before (blue, white rim). Only its place changed: it sits in the middle, between the two
  panels, centred on them.
- **Play:** 18 px from the card's bottom, under the sign. Measured: nothing touches (panels end above Play, 171 px gap
  between the panels).

## Title slide: no title rays, bigger cards, the < in the middle of them (2026-12-06)

**Ask (user, with a crop of the yellow rays):** remove these; make the place-value number cards bigger; put the sign
in the centre of both numbers.

- **Rays:** the yellow rays either side of the title banner are gone. Follow-up (user, with a crop): the small rays
  above the < are gone too.
- **Cards:** the place-value cards are 1.62× (were 1.42×): 201 / 219 px wide.
- **Sign:** the < is centred between the two cards, horizontally and vertically (on the cards' middle). Play sits 12 px
  lower under it.
- Measured: no overlaps (title → tabs 12 px). QA 143 pass / 0 fail.

## Game intro smoother; it always starts from the beginning; the cover without rocket / planets / bushes (2026-12-06)

**Ask (user):**
- In the game's opening (the big ship, then the camera down to the three racers on their pads), the place where they
  stand looks cut and the move is glitchy; smooth it.
- From the dev tool, the game (and every slide) should start from the beginning.
- Remove the rocket, the planets and the bushes from the title slide.

- **Ground cut (filmed frame by frame):** on the zoom-out the moon ground, drawn at its own 2048 px (round 4 made it sharp),
  was much narrower than the wide view and showed as a chopped-off strip. It now grows with the camera's distance about
  its crest: 2.5× on the widest shot, always wider than the view. It eases back to its own sharp size as the camera
  arrives at the pads.
- **Pods popping in:** they used to fade in mid-air, in view during the dive, and land while the camera was still moving.
  They now start high above the view, fall in down the beam and land just after the camera settles; the landing puffs
  are re-timed.
- **Always from the start:** a revisit of the game (dev navigator ◀ ▶, or the slide again) used to skip the intro
  (`CMP.srSeen`) and open on the landed pods. The intro now always plays from the start; only reduced motion skips it.
  Checked: P04 → GAME, back, GAME again, CEL → back to GAME: the intro starts each time. (The other slides already
  mount fresh.)
- **Title slide:** no rocket, ringed planet, purple moon (and its halo), bushes or rocks; the starry sky and the moon
  ground remain.
- QA 143 pass / 0 fail.

## Round 5 — SME review (2026-12-06)

The SME's list, item by item. New VO: `audio_title.wav` (the greeting, same words, a new take) and `audio_P04.wav`
(P04's new question), brought in with `1_SPEC/import_vo_recordings.py` (checked word by word, timed by the aligner).
**Slides: 16 → 14** (T01-T04 → T01, T02); the game is now `?slide=12`. QA **143 pass / 0 fail**.

### One highlight mechanism (common to the whole file)
- **A whole number:** its number card pops (`cmpPop`), with no yellow glow. That is the PV card's tab; on G04-G06 / P03
  the number box; on P01 / P02 the option card or the sentence's number.
- **A tens digit:** a little bigger and green. **A ones digit:** a little bigger and yellow (`cmpDigit`), always with
  their blocks, which keep the pop + glow (`cmpPlace` = blocks + digits together).
- **Held highlights:** `cmpHold` keeps blocks and digits lit until the child taps again (G01-G03 WA1, P01 / P02).

### Title slide
- **Redesign after the reference:**
  - a taller card (548 px);
  - the title in a purple banner with a gold rim and yellow rays on both sides, the banner popping in before the words
    drop;
  - bigger place-value cards (1.42×) set apart, with the glowing < (white rim, blue glow, small rays above) between
    them;
  - the Play button below the sign, between the cards;
  - the purple moon and the ringed planet at card height, the rocket left of new bushes and rocks on the moon.
  - Measured: no overlaps.
- **VO:** `vo_landing` replaced by the new recording. The < still appears on «सही चिह्न».

### T01 & T02 (now one slide, **T01** — `CMP_TEACH_TENS`)
- **Merged:** the story, then tens first, then the > traced, in one continuous scene with no slide change.
- **Faces:** «आरू…परी» and «किसके / ज़्यादा»: the faces pop with no yellow glow.
- **The rod comes apart:** «एक बंडल में दस ब्लॉक्स हैं»: the first rod comes apart into its ten yellow blocks, in a row
  across the card (the rest dims). They are counted 1-10 with the existing count (each lights with its number), then
  close up into the green rod, which glows.
- **Number cards pop:** «यानी चौंतीस / छब्बीस ब्लॉक्स हैं»: the whole number card pops, with no glow.
- **Number card on the border:** in the tutorial the PV table's top border now runs behind the middle of the number card
  (tab centre on the 3 px border). QA measures it.
- **Digits with blocks:** with the rods the tens digits turn green; with the cubes the ones digits turn yellow. In the
  tens comparison («पहले दहाइयाँ देखिए…») both tens digits stay green until «इसलिए…».
- **Tracing:**
  - a tighter margin (start within 17, stay within 22 units of the middle line; was 30 / 40; the channel is 20 wide);
  - a stroke that goes through the point and reaches the far end now completes the WHOLE sign as one solid line with its
    point, even if the turn was cut a little. Checked: a corner-cutting stroke completes with 0 wrong attempts.
- **Open mouth:** the dotted V is gone. Two orange lines start together at the point and open like scissors until they
  lie along both arms (`cmpScissor` in every sign; on «मुँह»).

### T03 & T04 (now one slide, **T02** — `CMP_TEACH_ONES`)
- **Merged** the same way: ones next, then the < traced, in one scene.
- **Same mechanism:** number cards pop, the tens digits green with the rods, then the ones digits yellow with the cubes
  (lit through the ones comparison), the same tracing and scissor.

### G01
- **Cards:** both cards still come in one by one with their blocks and the bloop.
- **WA1:** «दहाइयाँ»: both tens digits turn green and grow, the tens rods glow, and both **stay lit until the child taps
  again**.
- **WA2:** in step with the line: the number card pops, then its tens digit with its rods, for each number.

### G02 & G03
- **Options:** they come in one by one, as before.
- **Same mechanism** after the cards open: G02 tens; G03 tens, then ones yellow with the cubes (held). WA2 is in step
  with the line.

### G04-G06
- **Right sign:** the equation now grows **downward from where it is** (top edge fixed, measured; the sign cards'
  place is kept), not shifted down first.
- **Feedback:** the tens digits turn green, number boxes pop, and the scissor shows on «मुँह».

### P01 (and P02, the same screen type)
- **Wrong attempts:** every option's tens digit and the sentence's tens digit turn green and **stay so** after the
  feedback line, until the next tap. WA3's numbers pop.

### P04
- **No per-card praise:** no «शाबाश! सही जगह रखा।» after each card (the correct SFX alone). `vo_sort_correct` is
  removed.
- **Drag demo:** the first card is not placed any more. The hand shows a drag of it once (a ghost under the hand), the
  screen locked meanwhile, then the child drags it in.
- **New line:** «हर संख्या को देखिए। क्या वह पचास से छोटी है या पचास से बड़ी? उसे खींचकर सही डिब्बे में रखिए।». The headings
  «50 से छोटी» and «50 से बड़ी» light on «पचास से छोटी» (2.55 s) and «पचास से बड़ी» (4.25 s).

### Game
- **«GO!»:** no «GO!» text when the race begins.

### Next button
- **Tutorial only:** the Next button stays only on the tutorial slides. A solved guided / practice slide moves on by
  itself 1.2 s after its praise / confetti (the shell's `completeSlide`, which waits for the confetti to land, as its
  Next did).

### Files
- `cmp_modules.js`: helpers, scissor, tracer, `CMP_TEACH_TENS` / `CMP_TEACH_ONES` with `cmpStoryPart` / `cmpTensPart`
  / `cmpOnesPart` / `cmpSplitRod`, G / P / P04 changes, `cmpNavOn`.
- `cmp_styles.css`: the round 5 block, title slide block.
- Builder: merged slides, P04 text and cues.
- `make_vo_manifest.py`: the merged slides and the new cue wording. Manifest: 65 clips, 76 rows.
- `game.js`: no GO.
- QA: the new checks.
- **Note:** `.cmp-pop` was already taken by a round-2 pop-up style, so the card pop is `.cmp-cardpop`.

## No sound effect plays while the tab is in the background (2026-12-05)

**Ask (user):** find the bug where pop-type SFX play when I'm in another tab, and fix it.

- **Found** with a hidden-tab audit (`document.hidden` + `visibilitychange`, as a real tab switch; every `<audio>` play,
  context resume and tone start logged while hidden). On P04, 12 tones played in the background: the cards' «bloop» at
  the prompt's cue word. Two causes:
  1. the shell holds the voice while the tab is hidden, but the screens' step timers (`T.after`) ran on. The cue
     timers fired (cards popping in with sound), and on return the voice resumed mid-line with its highlights already
     gone;
  2. the shell's WebAudio helper `_ac()` wakes the audio context for any tone, so the context the shell suspended on
     hiding came back on with the first bloop or tap. File SFX started by a timer while hidden also played.
- **Fixed** (`cmp_modules.js`):
  - Step timers freeze while the page is hidden and run out their remaining time when it is back (`cmpTimer`,
    `cmpTimersClear`), so cues stay in step with the held voice and nothing moves on without the child.
  - No sound effect starts while hidden: `playSfxFile` skips. `playSfx` skips, and a caller waiting for its end gets the
    end when the page is back. `_ac()` gives no audio context, so tones, bloops and taps stay silent.
  - Game: if the race music would start while hidden, it starts when the page is back.
- **Checked:** T01, G01 idle, P04 (prompt, mid-demo, child's turn), the game (race start, an asteroid waiting) and the
  end screen: 0 sounds started in a hidden tab, and each screen carries on after the tab is back.
- QA: new checks «hidden tab: no sound starts in the background» and «P04 carries on when the tab is back».
  116 pass / 0 fail.

## End screen exactly like the repo (2026-12-05)

**Ask (user):** «end screen like repo».

- **Compared** with the reference: the pinned `4_ENGINE/_baseline/index.html` and the repo's current `index.html` on
  GitHub (renamed `ananya-goswami/MT02A01_L04_S01`, last commit 2026-11-30). The end screen code and CSS are unchanged
  there apart from minification. Rendered side by side at 1333×750, 1920×900 and 1280×900: same layout, same 330 px
  mascot box, same jingle → jump animation → arrow sequence.
- The only thing that made ours differ was the side fade added in the entry below. It is **removed**, so the end screen
  is the repo's as it is. The arm crop in `last_swifty_end.webp` is in the repo's own file too.
- **Kept:** the end screen closes when another slide is mounted (dev navigator ◀). That is invisible in normal play.
- QA 114 pass / 0 fail.

## End screen: no hard cut at the sides; it no longer follows the dev navigator onto other slides (2026-12-05)

**Ask (user):** the very last screen looks cut at the sides; and in the dev tool, stepping left/right, the GIF moves along
onto every slide.

- **Cut at the sides:** the end animation `last_swifty_end.webp` (400×564, 72 frames) is the team's standard file, the
  same in HI02H02, MTG2A04 and the rest. In 15 of its frames Swiftee's spread arms run past the frame's edges and stop on
  a hard vertical line. The pixels are not in the file (no wider original exists), so the frame's left and right 13 %
  now fade out softly (CSS mask on `.end-screen .end-mascot`) and the arms melt away instead of being sliced. Option, not
  done: swap in `sw_lg_celebrating_anim.webp` (476×516, 16 frames, not cropped), a different animation.
- **Follows the dev navigator:** the shell opens the end screen (`#endScreen.show`, the mascot animation, confetti, the
  «आगे बढ़ें» button) but nothing closed it when another slide was mounted. After ◀ from the end screen it sat over GAME,
  P04 and so on. The lesson's `mountSlide` wrapper now closes it for any other slide: it hides it, stops the 1.7 MB
  animation, clears the confetti and resets the button. Checked: CEL ◀ GAME ◀ P04 ▶ GAME ▶ CEL, the end screen shows
  only on CEL.
- QA 114 pass / 0 fail.

## A transition screen («अब आपकी बारी!») before P04 (2026-12-05)

**Ask (user):** put the repo's transition screen before P04, like the one after Play, with the text «अब आपकी बारी».

- The shell shows its transition (Swiftee peeking) only when the phase changes. P01-P04 are one phase, and its
  transition already plays before P01, so P04 had none.
- P04 now carries `gate_before: "practice"` (builder). The lesson's `mountSlide` wrapper (`cmp_modules.js`) plays the
  shell's own practice transition before P04 opens: the same blur, Swiftee peeking with her lip-synced «वाह! अब आपकी
  बारी!», and the headline «अब आपकी बारी!». It plays once, only on the way in from P03; a jump straight to P04 skips it.
- VO manifest: a row for the second transition (after P03's Next), 77 rows.
- QA: new checks «P03 → transition screen «अब आपकी बारी!»» and «P03 → (transition) → P04». 114 pass / 0 fail.

## Space race: neon sky-blue buttons, no planet flash, the race starts where the pods land, sharp moon, preload (2026-12-05)

**Ask (user):**
- make the `<` `>` buttons crisp, in a light neon sky blue, softly glowing;
- the pink planet glitches as the ship flies up;
- the game should start right where the pods land after the intro;
- the moon ground is blurry and stretched: show it unstretched and a bit higher;
- preload all of it.

- **Buttons** (`game.css` end): a pale sky face, a bright sky rim `#7FD8FF`, a sky base `#36A6DD`, a crisp sky-blue
  sign `#1A9BEA`, and a soft sky glow that breathes. The glow is an opacity animation on a halo layer, so it doesn't
  repaint every frame.
- **Planet flash, found by tracking each piece every frame:** a new drifting piece was drawn for one frame at the top
  of the screen (no transform yet), then jumped 250 px up, out of view. Now each piece gets its place before it is shown
  (`translate3d`). A piece leaving the bottom is reused (new look, new place above the top) instead of being removed and
  re-made. Measured: 4 pieces recycled, 0 flashes.
- **The race starts where the pods land:** the race lanes are built (hidden) before the intro, and the intro lands
  each pod on its lane's exact spot (measured: within 1 px). Rockets are 124 px, the UFO 236 px; pads, start lines and
  puffs are placed from those spots. When the intro ends, the lane racers replace the landed pods in place, engines on.
  The moon slides down out of view as they lift off (3.2 s), and the intro sky fades into the race sky. No cut, no jump;
  each racer eases up from its pad to its lead.
- **Moon:** `l4_moon_surface` (2048×512) was drawn at 4096×1024, twice its size, hence blurry. It is now drawn 1:1,
  its crest just under the pads, a little higher on screen.
- **Preload** (`srPreload`): all 20 game pictures (intro layers, racers, flames, puffs, planets, clouds, stars, dust)
  are fetched and decoded, and kept so the browser keeps them. It starts by itself 4 s after the lesson loads (checked:
  20/20 ready on the title screen), and the game waits for it (3 s at most) before the intro.
- QA 112 pass / 0 fail.

## P04: a hand shows the first card going into its box; the cards are shuffled (2026-12-05)

**Ask (user):** show a hand-nudge animation on the first (left) option: the hand and the option go together and the
card lands in its box. Nothing should be draggable or tappable while it plays. The options are reshuffled; if the first
card is below 50 the hand goes to «50 से छोटी», if above, to «50 से बड़ी».

- **Shuffle:** the six numbers come in a new random order on every visit (`items` in `CMP_SORT`).
- **Demo** (`cmpHandPlace`, new): when the question ends, the hand comes up to the first tray card and nudges it twice.
  It presses (the card lifts), carries the real card into that card's right box (hand and card move together) and lets
  go. The card stays placed and the next card fills the tray; then it is the child's turn. The shown card is not scored
  (no `question_answered` / signal for it).
- **Locked meanwhile:** Swiftee's turn is held (`holdTurn(true)`), so the clear `#voLock` layer covers the screen; no
  card can be dragged and nothing (speaker included) can be tapped until the demo ends. Checked: a real drag on another
  card mid-demo does nothing.
- **Checked both ways:** first card 27 went to «50 से छोटी», first card 55 to «50 से बड़ी».
- **QA:** the P04 run now reads the shuffled order from the screen. New checks: the screen is locked during the demo,
  the demo card goes into its right box, and the tray is full again after it. 112 pass / 0 fail.

## P04: the cards wait in a tray, three at a time (2026-12-05)

**Ask (user):** six options at once is a lot for young children. Put a panel at the bottom with three options; when one
is placed right, the next takes its place; as they run out, the rest stay centred; after the last drop, the panel goes
and the confetti comes.

- **Tray** (`.cmp-chiptray`): a soft light-blue panel under the boxes, sized for three cards. It shows the first three
  numbers (49, 38, 72); the other three wait.
- **Refill:** a card dropped in its right box is replaced, in its own place, by the next waiting card (pop-in + bloop).
- **Running out:** once no card is waiting, the emptied place folds away, so the cards left slide together and stay
  centred (measured offset 0 px at 3, 2 and 1 cards).
- **Last card:** the tray fades down and away and the confetti fires straight away. The praise lines play after, then
  Next. Before, the confetti waited for both lines.
- **Unchanged:** wrong drops (per-card ladder, WA3 light + hand drag, from the tray), drops outside the boxes, scoring
  and signals.
- **QA:** new checks «the tray holds three cards at a time» and «after the last card the tray is gone». 109 pass / 0 fail.

## No ✓ tick badge on right answers (2026-12-05)

**Ask (user, with a screenshot of the green ✓ circle on a card corner):** remove the tick icon; it isn't needed.

- `cmpGood` no longer adds the `.cmp-tick` badge on any screen (it showed on P03's right card; the other screens already
  hid it). As a safety net, `.cmp-tick{display:none !important}` is at the end of `cmp_styles.css`. The right card still
  turns green with its glow.
- QA: a new check, «P03: the right card turns green, no ✓ tick badge». 107 pass / 0 fail.

## P04: the right box («50 से बड़ी») is light blue (2026-12-05)

**Ask (user):** the right box's outline should be light blue (asked: the right box only, not the placed cards).

- `.cmp-bin.big`: the outline is light blue `#6EC1F7` (was green `#45AE5C`), the tint pale blue `#F1F8FE`, and the label pill
  blue `#3D9FE6` (shadow `#2A84C9`), a shade deeper so the white «50 से बड़ी» stays readable. The left violet box and the
  placed cards are unchanged. (`cmp_styles.css` end block.) QA 106 pass / 0 fail.

## Space race: no repeating «puk puk» when the child is idle or in another tab (2026-12-05)

**Ask (user):** when I'm inactive or switch to another tab, an SFX keeps playing («puk puk»); remove it.

- **The sound** was the idle nudge chime (`sfx_nudge`). While the `<` `>` buttons wait, the game re-armed it every 13 s,
  forever. The shell pauses sounds that are playing when the tab hides, but a chime started later, by the still-running
  timer, played in the background. The game's idle reminder now only pulses the buttons, with no sound (`game.js`).
- **Every screen:** the shared idle timer (`cmpIdle`, `cmp_modules.js`) does not fire while the page is hidden, so no
  nudge sound or re-ask starts in a background tab. It fires normally once the child is back.
- **Race music:** the shell already suspends WebAudio in a hidden tab. Without new notes, the bars written meanwhile
  would all sound together on return. The music now writes no notes while hidden and fades to silence; it comes back
  with the tab.
- **Checked live:** 30 s idle at an asteroid, 0 sound files played, buttons pulsing. QA 106 pass / 0 fail.

## Wrong answers: only the wiggle and the sound - no orange (2026-12-05)

**Ask (user):** on a wrong attempt, the wiggle comes with an orange highlight; keep only the wiggle and the SFX.

- **Lesson screens:** `cmpBad` (G01-G03, P01, P02, P03) no longer calls the shell's `FLNMotion.wrongSelect`, which added
  the orange border `#F5A524`, an orange shadow and a pulsing orange ring. It now plays the wiggle (`cmpWiggle`), the soft
  error sound and Swiftee's try-again face. Checked live: a wrong G01 card wiggles with its own light-blue border.
- **Game:** the wrong sign that flies into the asteroid stays white; it no longer turns orange. Its wiggle, the error
  sound and the asteroid's shake stay.
- Paths that never had orange (tracing, the G04-G06 sign drop, the P04 card drop) are unchanged. QA 106 pass / 0 fail.

## Space race: glitch fixes - no moving masks, the racers no longer jump (2026-12-05)

**Ask (user, with screenshots):** the game glitches now and then, e.g. a drifting planet cut by a hard vertical line.

- **Hard-edged gaps / flicker:** the side-edge fade was a CSS `mask-image` on the moving sky (its two star layers are
  1430 and 1240 px tall) and on the moving dust layer (1690 px tall). A masked layer with moving content is re-rendered
  every frame and doubles its GPU memory. On a weaker GPU, Chromium drops drawing tiles, which shows as straight-edged
  gaps. The masks are gone (sky, dust, intro); one still overlay (`.sr-root::after`) shades the side edges instead.
- **Racers jumping:** the bob (a CSS animation on `translate`) and the race lead (set on `translate` every frame by
  game.js) fought over one property. The animation won (code asked −41 px, screen showed −8 px), and each restart made
  the ship jump. The bob now moves the pod inside the ship, and the ship carries only the lead. Side effect: the lead
  shows now as designed in round 3.20, so the child's UFO flies a little ahead of the rockets and drops back on a wrong
  answer.
- **Measured** in the test browser over 13 s of racing: frames later than 33 ms went from 223 of 671 (33 %) to 59 of
  824 (7 %), and no frame went over 50 ms. Frames checked by eye: no cut planets. QA 106 pass / 0 fail.

## Space race: no racer picker - the child flies Swiftee's UFO (2026-12-05)

**Ask (user, with the art):** remove the character-choice screen (the carousel with the Play button). After the
transition into the game, use this image (Swiftee in a UFO); the asteroids keep coming, and the placement and the
rest of the game stay the same.

- **Art:** `6_GAME_SPACE_RACE/assets/sr/sp_ufo_swiftee.webp`, from the user's PNG. The transparent edges were cleaned
  (only the ship kept), it was trimmed and saved at 640×385 (55 KB).
- **game.js:**
  - The picker is gone (carousel, arrows, Play button, «अपना साथी चुनिए» and its idle re-ask). The Mothership Drop
    intro starts by itself 0.3 s into the game.
  - In the intro, Swiftee's UFO lands on the middle pad (300 wide, its glow ring on the pad, an engine flame under it).
    The race then starts on its own, as before.
  - In the race, the UFO has the middle lane, with dino and alien on either side as before. It gets a slot about twice
    a pod's width (`.sr-ship.ufo`, `game.css` end block), plus the gold «me» glow and a widened ring.
  - Asteroids, `<` `>` buttons, leads, wrong-answer surges, docking (the UFO first) and confetti are unchanged.
- **game_spec.py:** `data.player = {"id": "swiftee"}`. The `vo_game_choose` line is removed (nothing plays it), so the
  build pruned its clip and its timing entry. `prompt_hi` is now «सही चिह्न चुनकर रास्ता खोलिए।». `creatures` stays: the
  first two (dino, alien) race; dragon and kawaii are kept for later.
- **Elsewhere:** the VO manifest drops the picker row (66 clips, 76 rows). The QA run's picker checks are replaced:
  no picker, the intro starts by itself, the UFO is on the middle pad, the UFO is the outlined racer in the middle lane.
  QA 106 pass / 0 fail.
- The start line «आपको अपने साथी को अंतरिक्ष स्टेशन तक पहुँचाना है!» still fits: the «साथी» is Swiftee now.
- Follow-up (user: «remove the circle»): the gold ring under the child's racer is gone (`.sr-ship.me::after{display:none}`);
  the gold glow around the UFO still marks it.

## Signs: variation 07 «3D solid» on every lesson screen, cover excepted (2026-12-05)

**Ask (user):** «7th in my file except cover page» (from the 10 neon-blue sign variations).

- **Every < / > sign** (tracing, G04-G06 buttons and blanks, the reference sign, P03 cards, the T04 intro): solid neon
  blue `#1E90FF`, stroke 16, on a darker blue base `#0A5BC4`. The base is a second line under the sign, 4 units lower,
  in `cmpSym` and `cmpTraceSVG`. It scales with the sign, draws in with it, and leaves the highlight glows (CSS filters)
  alone. It replaces the violet `#6A45D8`.
- **Tracing follows the colour:** the dotted outline is `#2F86E8`, the guide line `#CFE6FF`, the start dot `#1E90FF`,
  and the finger's scratch colour is a blue gradient `#5CB8FF → #1E90FF`. The finished sign gets the same base.
- **Not changed:** the cover (its 08 «Sticker» sign; the base is hidden there) and the game (`body.cmp-game` keeps its
  own signs; the base is hidden there too, so `6_GAME_SPACE_RACE/` is untouched).
- QA 110 pass / 0 fail.

## Cover page: the whole title is visible, bigger cards and numbers, a blue «sticker» sign (2026-12-05)

**Ask (user, with a screenshot):** the title looks cut at the top; zoom the number cards a little and make them bigger;
use sign variation 08 «Sticker» (blue, white rim) on the cover.

- **Title cut:** each word is painted by a gradient clipped to the word's box, and that box was one line tall
  (`line-height:1`). So the marks above the line («ं», «ों», «ी») fell outside it and were not painted. Each word's box
  now reaches .3em above and .14em below the line, with the same negative margin, so the layout doesn't move.
- **Cards:** 1.1× (zoom). The numbers on the tabs go 36 → 44 px, so they are 1.34× bigger on screen. To make room, the
  title + cards block starts 6 px higher, the cards sit 22 px below the title, and Play sits 12 px lower.
- **Sign:** variation 08, solid neon blue `#1E90FF` with a white rim and a soft shadow. The rim is a second, wider line
  under the blue one and draws in with it. Cover only; every other screen keeps its sign.
- **Checks:** measured with Play showing; the title, tabs, cards, sign and Play never touch. The sign still appears on
  «सही चिह्न». QA 110 pass / 0 fail. (`cmp_styles.css` end block; the rim is in `cmp_modules.js` cmpLanding)

## Voice-over: the recorded batch (voiceovers_batch 3) replaces the synthetic voice, word-synced (2026-12-05)

**Ask (user):** implement `voiceovers_batch (3)/voiceovers` (66 `.wav`) in sequence, without any mistake.

- **63 clips imported** with the new `1_SPEC/import_vo_recordings.py`. For each clip, the script:
  - transcribes it with faster-whisper large-v3, no prompt, and lines the transcript up with the script, word by word.
    A missing, extra or different word stops the whole import. Transcripts: `1_SPEC/vo_recordings_asr.json`;
  - converts it to Ogg/Opus 48 kHz mono 40 kb/s, like every other clip;
  - times every script word with Meta's MMS forced aligner (torchaudio), each mark pulled to its sound's onset.
    The word list is the script's own split, so every `{w: k}` cue keeps its word. Whisper's own word times were
    100-500 ms off inside running speech (e.g. «बड़ी» marked inside «बयालीस»), so Whisper is only the checker.
- **Seven clips say different words from the script.** The script now matches the recordings, so the manifest and
  cues match what plays:
  - `vo_landing`: «…कौन-सी संख्या बड़ी है और कौन-सी छोटी। साथ ही, हम इनके लिए सही चिह्न लगाना भी सीखेंगे।» It no longer has
    «या दोनों बराबर हैं» or «चलिए शुरू करें!». The < still appears on «सही चिह्न».
  - `vo_sym_wa1`: «चिह्न का खुला हुआ मुँह बड़ी संख्या की ओर होता है।» (was «…मुँह हमेशा बड़ी संख्या की ओर खुलता है।»)
  - `vo_trace_correct`: «शाबाश! चिह्न का खुला हुआ मुँह बड़ी संख्या की ओर होता है।»
  - `vo_g04_wa2`, `vo_g05_wa2`, `vo_g06_wa2`, `vo_p03_wa2`: «…इसलिए चिह्न का खुला हुआ मुँह X की ओर होगा।» (was
    «…चिह्न का मुँह X की ओर खुलेगा।»).
  - The SME wrote the old wording. If the SME wants it back, these 7 clips need re-recording.
- **Cue moved:** in G04-G06 and P03, the big number after «मुँह» glowed on `{w: 4, after: "इसलिए"}`. With
  «खुला हुआ» added that is now word 6, so the cue is `{w: 1, after: "मुँह"}`. It holds for either wording
  (`cmp_modules.js`, `make_vo_manifest.py`).
- **Kept as they are:**
  - `vo_pt_tutorial` / `vo_pt_guided` / `vo_pt_practice`: Swiftee's beak in `peeking_*.webp` is cut to the syllables
    of the clips that ship. The batch's new takes would not match it (same voice, about 200 Hz).
  - `vo_sort_correct` («शाबाश! सही जगह रखा।», P04 after each correct drop) is not in the batch. It is still Microsoft's
    voice, and the manifest notes it.
- **Checks:**
  - Whisper spelled 13 words differently but accepted them (`टाप` = टैप, `छूटी` = छोटी, `छे` = छह, `वो` = वह…).
  - «सड़सठ» (G05) came out as «सरसट». A control test settled it: Whisper garbles the same word in the known-good
    Microsoft clip too.
  - The aligner placed no word with low confidence.
  - A live probe at normal speed shows every highlight fires about 50 ms before its word, including the moved cue
    (G04 «इकतीस», P03 «चौवन»).
  - QA 110 pass / 0 fail.
- `gen_vo_edge.py` never replaces a recorded clip whose text is current, not even with `--force`. The manifest
  names each clip's source. Total voice: 426.7 s → 332.5 s (the recordings are faster).
- Needs (import only): faster-whisper, torch + torchaudio CPU wheels; the aligner model (1.2 GB) is in the torch cache.

## Cover page: the lesson title is now «संख्याओं की तुलना» (2026-12-05)

**Ask (user):** «संख्याओं की तुलना» — make this the cover-page title.

- `1_SPEC/build_skill_MTG2A01_L01_S01.py`: `title.hi` «बड़ी, छोटी या बराबर» → «संख्याओं की तुलना». The injector puts it on the
  landing (`#sgTitle`) and in the page `<title>`; the VO manifest (CSV / JSON / xlsx / recording list) picks it up too.
- The Sunny-drop animation now drops 3 words (was 4). QA checks updated (`_drive_and_capture.py`: title text, 3 words).
- Landing layout re-checked: no overlap with the cards, sign or Play button (title → tabs gap 4 px).
- Not changed: `vo_landing` still says «…कौन-सी संख्या बड़ी है, कौन-सी छोटी है या दोनों बराबर हैं…» — it describes the
  lesson and doesn't read the title word for word. `title.en` and `subtitle_hi` are unchanged (the subtitle isn't
  shown on the landing).
- QA: 110 pass / 0 fail.

## Space race: a fourth racer, the user's kawaii dino pod (2026-12-05)

**Ask (user):** add `kawaii_dino_space_pod.glb` (a 3D model) as a new racer option in the game.

- **Rendering:** the race draws its racers as 2D sprites, so the model was rendered to 2D with three.js.
  - Front view, soft studio light, transparent background.
  - Four frames (open, half-closed, closed, half-closed), made by squashing the model's own eye parts.
  - Saved in the racers' format: `6_GAME_SPACE_RACE/assets/sr/sp_pod_blink_kawaii.webp`, 4 × 480 × 720 (3× the old
    160 × 240 frames, so it stays sharp on the picker card).
  - The pod's bottom sits where the race hangs the flame.
- **`game_spec.py`:** the picker now has 4 racers (dino, alien, dragon, kawaii); the carousel spaces them by count.
- **`game.js`:** the race keeps its 3 lanes. The child's pick races in the middle with the first two of the others
  (`others()` capped at 2), because the intro's pads, the lanes and the leads are laid out for 3.
- These are edits in the game developer's folder (`6_GAME_SPACE_RACE`), made at the user's request.
- QA: **110 pass / 0 fail**. Also checked: the picker with 4 cards, turning to the new racer, the intro and the race.

## Title screen: space background, mini place-value cards, «Sunny drop» title (2026-12-05)

**Ask (user):** better title-screen designs. The user picked from the mock-ups:
- background **«Sky & clouds»**;
- picture **«mini place-value cards»**;
- title style **«Sunny drop»**, with animation and a new colour.

- **Background (then changed to «space theme», user's reference):**
  - A deep indigo sky with stars and sparkles, a purple planet, a ringed planet, the moon's surface along the bottom,
    and a rocket on the right.
  - Drawn as small inline SVGs in the CSS, nothing borrowed from the race's folder.
  - The violet `<` gets a soft white glow so it stays clear on the dark sky.
  - It replaces the brief «Sky & clouds».
- **Picture:** 25 and 32 each on a small place-value card.
  - The number sits on a tab across the top edge.
  - The rods are in «दहाई» and the cubes in «इकाई», using the lesson's own block art.
  - The cards pop in as the screen appears.
  - The `<` between them still appears on «सही चिह्न लगाना» in the greeting.
- **Title:** yellow-to-orange words with a white outline and a navy shadow. They drop in one by one with a bounce.
  - Whole words move («बड़ी,» «छोटी» «या» «बराबर»), never single letters, because the Devanagari letters join.
  - The drop starts when the loader clears.
  - The shell rewrites the title's text after start-up, so the words are re-wrapped whenever that happens.
  - The plain title is hidden only while the animated words exist, so the title can never vanish.
  - Reduced-motion users get the title without the drop.
- **Checked:** nothing overlaps (4 px between the title and the tabs, 32 px between the cards and Play).
- QA: two title-screen checks updated (the cards with their blocks; the title dropping word by word).

## P04: white page, outlined boxes with a floating label (2026-12-05)

**Ask (user):** the background behind P04 should be plain white.

- P04's page is plain white (it was a soft purple-blue-green gradient). The prompt band, the boxes and the cards are
  unchanged.
- **The boxes (user's reference «Outline + floating label»):**
  - A solid coloured outline (purple `#8A5CDB` / green `#45AE5C`) around a very light tint.
  - The label is a solid pill with white text, centred on the top border.
  - Dragging, the help steps and the hand demo are unchanged.
  - Checked by dragging 49 and 72 in: no overlaps, and a 39 px gap between the labels and the prompt band.
- QA: **109 pass / 0 fail**.

## Signs: «Bold & rounded»; the open side no longer sticks out (2026-12-05)

**Ask (user):** the sign looks odd, and the bit sticking out of its side like a beak doesn't look good either; show
ten simple, kid-friendly designs. The user chose **«1 · Bold & rounded»**.

- **Every `<` / `>` in the lesson** is a bold violet (`#6A45D8`) stroke, 16 units in the sign's 100-unit box, with
  round ends and a round corner. It applies to:
  - the title screen;
  - the traced sign in T02 / T04 once it is done (the painted channel fades into the crisp sign);
  - the G04–G06 sign cards and the sign that lands in the box;
  - the sign in P01 / P02;
  - the P03 cards.
- **The race's buttons keep their own style**, because `6_GAME_SPACE_RACE` is the game developer's folder.
- **The open side («मुँह»):** the thin dotted V the user asked for in round 3.11 stays, but it now sits fully inside the
  opening, parallel to the arms and 15 units in from them. Before, it ran past the arms and stuck out like a beak.
  No glow (round 3.11).
- QA: **109 pass / 0 fail**. Each place was checked in screenshots; the game was checked unchanged.

## G02 / G03 number cards: a place-value chart (2026-12-05)

**Ask (user):** a new layout for the number cards. The user chose **V2 «place-value chart»** from the mock-ups
(V1 number tile, V2 chart, V3 underlined number, then five chart variants C1–C5).

- **The number card** (before it opens) is a small place-value chart, 306 × 256 px, centred in the card.
  - Solid green «दहाई» and orange «इकाई» header bands with white text.
  - The digits at 150 px, in green and orange, in the soft green / orange cells.
  - One white line between the columns.
- **On a wrong answer** the card opens into its block table exactly as before: the number goes up to its box on the
  card's edge and the rods and cubes pop in.
- QA: **109 pass / 0 fail**. G02 and G03 were also checked before and after opening.

## After tracing: the «split row» focus (2026-12-05)

**Ask (user):**
- When the sign is made, the numbers come to the centre and each table moves out to its own side; numbers bigger,
  tables smaller.
- The user picked **V1 «split row»** from three mock-ups (V1 split row, V2 numbers on top, V3 sideways cards).

- **T02 / T04, right after a complete trace:** the screen becomes **[table] 34 > 26 [table]** / **[table] 34 < 38 [table]**.
  - Each card drops its white frame and lies in a row.
  - Its table, framed on its own at 60 %, goes to the outer edge.
  - Its number, now 108 px, stands beside the sign (160 px) in the middle.
- **The motion:** the new layout is set at once and every piece glides into it from where it was, in 0.6 s: both
  numbers, both tables and the sign. Only translate and scale animate.
  - This replaces the earlier «shrink in place» focus.
- **Checked:**
  - nothing overlaps (Swiftie included) and everything stays inside the frame;
  - spacing is symmetric (35 / 17 / 17 / 35 px);
  - the praise and the reading light the numbers and the sign as before, and Next appears after the reading.
- QA: **109 pass / 0 fail**.

## Tutorial cards: equal दहाई / इकाई panels; T01 cards no longer blink (2026-12-05)

**Ask (user):**
- the green दहाई panel and the light-orange इकाई panel should be the same size;
- fix the glitchy box effect in T01 around «किसके पास ज़्यादा ब्लॉक्स हैं».

- **G01–G03 too (user, same ask with the G01 screen):**
  - Equal दहाई / इकाई panels, 175 × 298 px each.
  - Rods are 22 px with 4 px gaps, so G03's six rods (64, 61) fit inside the half-width panel.
  - Opening a number card (G02 / G03) no longer widens दहाई.
- **Equal panels (T01–T04):**
  - Both panels are now the same width; the heights already matched. Each is 143 × 232 px.
  - Not changed in T01's tray, where the blocks are still packed together before they sort.
  - G01–G03 keep the wider दहाई panel, because G03 shows 6 rods.
- **The blink, and its cause:**
  - The highlight on a whole card (Aaru's on «किसके», Pari's on «ज़्यादा») replaced the card's fade-in animation.
  - When the highlight ended, the browser re-ran the fade from invisible, so the card blinked out and back.
  - Measured: opacity dropped to 0 at 6.96 s (Aaru) and 7.87 s (Pari).
- **The fix:** `cmpFlash` now drops a finished `.cmp-in` before flashing. Through all of T01 neither card's opacity
  now drops below 1 after its fade-in.
- QA: **109 pass / 0 fail**. Tracing and the focus states were also re-checked.

## Tutorial cards: number on the card's edge, equal spacing; focus on the numbers after tracing (2026-12-04 / 05)

**Ask (user):**
- the same space on every side of the place-value card;
- once the sign is made, the focus is only on the two numbers: the blocks get smaller, and the sign sits between
  the numbers, which grow.
- Then (2026-12-05), with their reference card «42 | 35»: the number box sits on the card's top edge, not inside.

Scope: **tutorial cards only** (the user's choice).

- **T01–T04 cards:**
  - The number box sits on the card's top edge like a tab: mostly inside, 14 px above the border.
  - 16 px everywhere: card edge to both panels, number box to panels, and between the panels.
  - T01's faces sit in the number box's spot until the VO reaches the number.
  - G01–G03 cards are unchanged.
- **T02 / T04, right after a complete trace:**
  - The tables shrink to 62 % and the numbers grow from 60 to 112 px.
  - The cards narrow, and the traced sign moves up onto the numbers' row: **34 > 26**, **34 < 38**.
  - Everything glides together in 0.6 s, using scale, width, font-size and translate transitions.
  - The praise and the reading, with their highlights, then play on the big numbers.
- **Note:** commit `6169731` holds a built `index.html` with the focus effect, but its `cmp_modules.js` /
  `cmp_styles.css` predate it; they were overwritten with an older copy at the moment of that commit. This entry
  restores the change in the sources.
- QA: **109 pass / 0 fail**. T01, T03, and the T02 / T04 focus states were also checked in screenshots.

## Tracing sign: a kids' worksheet outline, coloured in by the finger (2026-12-04)

**Ask (user):** make the sign the child traces (T02 `>`, T04 `<`) look like a hollow outline for kids, and have the
colour inside appear where the finger scratches.

- **The sign:** a wide hollow channel in the sign's shape, about 46 px wide.
  - Dotted violet border, white inside.
  - Round ends and a rounded outer corner.
  - The pulsing start dot sits at the start of the stroke.
- **While tracing:** wherever the finger goes, the inside is coloured violet, like scratching the paint off.
  - The colour is revealed through the ink, so it never spills outside the outline.
- **The hand demo** colours the channel light lavender as it traces.
- **A wrong (short or off-path) stroke:** its colour fades away, then the hand demonstrates again. Same rules as before.
- **Done:** the outline and dots go, and the child's fully coloured sign stays. It glows for the praise and the reading.
- QA: **109 pass / 0 fail**. Tracing was also driven on T02 and T04 (half, wrong, full) with screenshots.

## VO manifest (2026-12-04)

**Ask (user):** a VO manifest in the same format as `HI02H02_L01_S01_bindu/VO_MANIFEST.csv`.

- **The files:**
  - `VO_MANIFEST.csv`: same 11 columns, UTF-8 with BOM.
  - `VO_MANIFEST.json`: same wrapper as the reference.
  - `1_SPEC/VO_RECORDING_LIST.md`: the same rows as a table.
- **When they are written:** `1_SPEC/make_vo_manifest.py` writes all three on every build.
- **Excel workbook (user):** also **`VO_Manifest_MTG2A01_L01_S01.xlsx`**, in the format of
  `VO_Manifest_HI03H11_L01_S01.xlsx`.
  - Sheet «Recording list», one row per clip (67), in the order each clip is first heard.
  - Columns: S.No · Audio ID · Hindi script (spoken exactly) · Plays on · Duration (s).
  - «Plays on» reads «Start screen», «Transition 1 (before page 1)» or «Page 2 (T02), Page 4 (T04)».
  - Same fonts, header colour, banded rows, borders, widths, frozen header and filter as the reference.
- **Content:**
  - one row per time a line plays: 77 rows for 67 clips, 426.7 s;
  - durations read from the clips;
  - every highlight cue with the word it fires on and its time, computed from the recording's word timings;
  - drafted lines noted.

## T01: the children's faces give way to the numbers (2026-12-04)

**Ask (user):** put each child's profile in the centre, and when the VO teaches the number, remove the profile and put
the number in its place.

- **T01, Aaru and Pari:** each child's face now sits in the centre of the card's top edge, where the number goes.
- **The swap, on each child's line («आरू/परी के पास तीन/दो दहाई…»):**
  1. On «पास», the face pops away.
  2. 0.28 s later, the empty number tab pops in at the same place, so the face and the tab never show together.
  3. The digits then build as before: tens on «तीन» / «दो», ones on «चार» / «छह».
- **Pari keeps her face** while Aaru's line plays.
- **T02 onwards:** no faces, only the numbers.
- QA: **109 pass / 0 fail**.

## Game split into its own folder (2026-12-04)

**Ask (user):** move the game into a separate folder, so a second developer can work on it without clashing with the
rest of the lesson; combine later.

- **New `6_GAME_SPACE_RACE/`:** the game now lives here. The rest of the lesson is in `1_SPEC/` and `4_ENGINE/`.

  | file | moved from |
  |---|---|
  | `game.js` | the SPACE_RACE block of `4_ENGINE/cmp_modules.js` |
  | `game.css` | every `.sr-*` / `cmp-game` rule of `4_ENGINE/cmp_styles.css`, split rule by rule; no rule mixed the two |
  | `game_spec.py` | the GAME slide and its three VO lines, from the builder |
  | `assets/sr/` | the game art |
  | `vo_word_times.json` | the `vo_game_*` word timings |

  The folder also has a README for the game developer.
- **It is already combined:**
  - `inject_cmp.py` adds `game.css` and `game.js` right after the shared files, and copies `assets/sr/` into the build.
  - The builder takes the game slide from `game_spec.py`.
  - `gen_vo_edge.py` writes `vo_game_*` timings to the game folder.
  - Nothing has to be pasted back later.
- **Nothing changed for the child:**
  - `card.json` is byte-identical.
  - Game screenshots before and after the split match; only the randomly placed background planets differ.
  - QA: **109 pass / 0 fail**, no console errors.

## Round 4 — SME review (2026-12-04)

**Ask (user):** apply every SME suggestion (title, T01–T05, G01–G06, P01–P05, game). The user will send any VO
changes later; until then every line is the SME's text, and the few the SME did not write follow the SME's own
pattern (marked ✎ below). All 67 lines are recorded with the lesson's voice (edge-tts hi-IN-SwaraNeural, −8 %),
with word timings, so every highlight lands on its word. Numbers the SME wrote as digits inside a VO are spelled
out (numeral policy: the voice speaks words, the screen shows digits).

| # | change | status | proof |
|---|---|---|---|
| S1 | **Title slide:** 25 and 32 in a large font, each with its blocks below; the < appears between them on «सही चिह्न लगाना» in the greeting (its recorded word time) and flashes there again on a replay. The children are gone from the title picture | ✅ `driven` | 00_landing_play |
| S2 | **New place-value card** (the user's reference image): white rounded card, number on a light-blue tab across its top edge, green «दहाई» panel with the rods, peach «इकाई» panel with the cubes. Used on T01–T04 and G01–G03 | ✅ | every T / G capture |
| S3 | **T01:** VO «ब्लॉक्स से खेल रहे हैं», «आइए देखते हैं, …», «एक बंडल में दस ब्लॉक्स हैं, यानी यह एक दहाई है।», «…, यानी चौंतीस / छब्बीस ब्लॉक्स हैं।». On each child's line the blocks glide out of the tray into their columns (FLIP), the दहाई / इकाई headings appear, and the number builds on its tab: tens digit on «तीन दहाई», ones digit on «चार इकाई». No "3 दहाई 4 इकाई" labels. **No Next:** T01 runs straight on into T02 (same layout, no slide-in) | ✅ `driven` | 01_T01_a_mid, _b_tables |
| S4 | **T02:** new opening «आइए, दोनों संख्याओं की तुलना करते हैं।»; «दहाइयाँ / दहाइयों», «इसलिए, संख्या चौंतीस, संख्या छब्बीस से बड़ी है।». The tap-the-bigger-number step and its VO are gone. **Tracing:** «आइए, अब दोनों संख्याओं के बीच सही तुलना चिह्न लगाते हैं।» → a dotted **>** (violet, not green) appears between 34 and 26 → the hand traces it → the child traces it (the ink follows the sign's path; 90 % covered = done). A short / off-path stroke = wrong: soft sound, ink fades, the hand traces again and keeps tracing until the child tries; inactivity (13 s) does the same. Right: «शाबाश! चिह्न का मुँह हमेशा बड़ी संख्या की ओर खुलता है।» (open side on «मुँह», 34 on «बड़ी संख्या») → 0.5 s → «इसे हम पढ़ेंगे, संख्या चौंतीस, संख्या छब्बीस से बड़ी है।» (34, 26, the sign, each as read) → Next | ✅ `driven` | 02_T02_a–d |
| S5 | **T03:** the five new lines (34 vs 38, «चार इकाइयाँ, आठ इकाइयों से कम हैं», «…से छोटी है»), highlights re-timed to them; 34 left, 38 right. **No Next:** runs on into T04 | ✅ `driven` | 03_T03 |
| S6 | **T04:** no swap (34 left, 38 right); the old four lines replaced by the tracing step with a dotted **<** opening toward 38, same mechanism and feedback as T02, reading «…संख्या चौंतीस, संख्या अड़तीस से छोटी है।»; Next after it | ✅ `driven` | 04_T04 |
| S7 | **T05 removed** (and its picture) | ✅ | |
| S8 | **G01–G03:** the new cards (G01 with blocks; G02 / G03 as number cards — each digit big in its coloured column, the two close together — whose tables open on WA1). OST «बड़ी / छोटी संख्या चुनिए।», VO «इनमें से … पर टैप कीजिए।». **G02 now asks for the smaller number** (answer 38). Two wrong attempts: WA1 = the SME's column highlight (G03: tens, then ones); WA2 = the SME's explanation, each number and column lit as it is named, and only after the line ends the wrong card is disabled and the hand points at the right one. ✎ G02 right: «शाबाश! अड़तीस छोटी संख्या है।» | ✅ `driven` | 05–07_G0x |
| S9 | **G04 → G05 → G06** (G04 moved before G05; its numbers 31 and 13). Signs drawn as math signs (straight arms, sharp point, violet); number tiles and a dashed «?» box; sign cards closer, raised, with a press state. VO «दोनों संख्याओं की तुलना कीजिए और सही चिह्न चुनिए।». Right: the sign moves into the box, the other card leaves the screen, no tick. WA1: tens digits + both open sides equally, «चिह्न का मुँह हमेशा …»; WA2: the SME's line, then the wrong card disabled + hand. The old pop-up hint and auto-placed WA3 are gone. ✎ G04 right «शाबाश! इकतीस, तेरह से बड़ी संख्या है।», G04 WA2 «इकतीस, तेरह से बड़ी है। इसलिए चिह्न का मुँह इकतीस की ओर खुलेगा।», G06 WA2 «उनतीस, इकतालीस से छोटी है। इसलिए चिह्न का मुँह इकतालीस की ओर खुलेगा।» | ✅ `driven` (tap + drag) | 08–10_G0x |
| S10 | **P01 / P02:** new OST / VOs («उस पर टैप कीजिए।»; P02 «संख्या उनचास, किस संख्या से छोटी है?»). Right: the card flies into the gap, the other cards leave, the sentence grows. WA1 «फिर से कोशिश कीजिए।» and WA2 (tens hint) with every tens digit lit; WA3 lights only the two numbers that matter, then the hand. P02 right «शाबाश! उनचास, इक्यावन से छोटी है।» | ✅ `driven` | 11–12_P0x |
| S11 | **P03:** OST «सही तुलना चुनिए।», VO «पैंतालीस और चौवन की तुलना कीजिए। …», right «…से छोटी संख्या है।». WA1 tens digits + both open sides equally; WA2 the SME's line with the right card's open side lit, then the hand | ✅ `driven` | 13_P03 |
| S12 | **P04:** soft colourful page, light-blue instruction panel; two big boxes — left light purple «50 से छोटी», right light green «50 से बड़ी» — bold headings, solid borders; six white cards in one row. OST / VO as the SME's. WA1 «फिर से कोशिश कीजिए।», WA2 «ध्यान से देखिए। …» (no pop-up), WA3 the number's own line (✎ «उनचास, पचास से छोटी है। इसे इस डिब्बे में रखिए।» pattern for all six) with card + box lit, then the hand shows the drag (repeats until the child picks the card up). Completion «…सही जगह रख दीं।» | ✅ `driven` | 14_P04 |
| S13 | **P05 removed** | ✅ | |
| S14 | **Game:** picker without heading and names, VO «अपना साथी चुनिए।», a Play button (the shell's play art) instead of «शुरू करें»; bigger racers; shaded asteroids; a greyed «?» in the sign box; < > as math signs on raised cards with a press. **Fresh numbers** 92/48, 36/63, 75/57, 24/21, 83/86 — none used earlier, none repeated (the builder now fails if that is ever broken). Start / finish VOs as the SME's; end screen «बहुत बढ़िया, दोस्त! तुमने कमाल कर दिया!» | ✅ `driven` | 15_GAME |
| S16 | **Fix found while testing:** a tap could scroll the page body sideways (235 px), moving the whole screen off-centre; the page now never scrolls (`html, body {overflow: clip}`) | ✅ `driven` (G01–G03 WA2) | |
| S15 | **Not done (needs the images):** the SME's "attached image" for G05, P04 and the game did not come through; those three screens follow the written notes only | ⏳ | |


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
greeting · `ASSET_SIZES` regenerated from this build's files. (A fourth one, dropping the reference's
`pv_rod11.webp` from the head preload list, was retired in round 3.2: that file ships now.)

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

**Round 3.2 (2026-11-26): the reference repo's blocks** (user: "i want use the repo blocks in my game"):

| # | change | status | proof |
|---|---|---|---|
| B1 | Every ten is the reference's green rod `pv_rod11.webp` and every one is its yellow cube `pv_cube10.webp` (copied verbatim from `ananya-goswami/MTG2A01_L03_S01/assets/`). Replaces the CSS-drawn orange rectangles on the landing, T01–T03, T05, G01–G03 boards and the G04–G06 hint pop-ups. | ✅ | 00_landing, 01_T01_*, 03_T03_*, 06_G01_*, 09_G04_c_wa2_popup |
| B2 | The trays lay the rods flat (SME mock-ups): `pv_rod11_h.webp` is the same rod turned a quarter left (`1_SPEC/make_rod_h.py`), with its top faces up | ✅ | 01_T01_* |
| B3 | Highlights use the reference's own block light (`#pvInGlow`, inner light pulsing, small grow), the same on green and yellow; matched pairs blue, the extra ones held light + gold pulse; dimming unchanged | ✅ `driven` | 06_G01_b_wa1 (rods lit, ones dimmed), 09_G04_c_wa2_popup |
| B4 | T01 "highlight its ten blocks in sequence": the rod's ten cells still light one by one with their count, now over the art's ten cubes | ✅ | |
| B5 | Rods keep their old lengths, so no layout moved; loose cubes sized to match a rod's cube | ✅ | every capture |

**Verification:** `1_SPEC/_drive_and_capture.py` — **73/73 checks, 0 console errors, 0 failed requests**;
one continuous playthrough (landing → every screen → game → end) with the validator passing.

**Round 3.3 (2026-11-27): trays stand the tens upright** (user: the दहाई / इकाई on the landing and the next
screen should be vertical, so the child can analyse them, and nothing should overlap):

| # | change | status | proof |
|---|---|---|---|
| V1 | The landing, T01 and T05 trays use the upright rod `pv_rod11.webp` (supersedes B2; `pv_rod11_h.webp` is no longer used). Tens stand side by side on the left, ones stack bottom-up in a column on the right: the same order as the दहाई / इकाई boards that follow | ✅ | 00_landing, 01_T01_*, 05_T05_* |
| V2 | Ones up to 6 form one column; 7–9 split into two even columns (8 → 4 + 4), so a column never outgrows the rod | ✅ | 05_T05_* (38) |
| V3 | No overlap: checked in the DOM: no block touches another or leaves its tray, the trays don't touch each other or the children; the T01 number badges clear the title | ✅ `driven` | |
| V4 | T01 count-up runs down the zoomed upright rod, 1 → 10 top to bottom | ✅ | 01_T01_* |

**Round 3.4 (2026-11-27): faces on the trays, numbers below** (user: remove the आरू / परी name tags, show the
numbers there, put each child's profile picture on their tray, and stop the count-up looking crowded):

| # | change | status | proof |
|---|---|---|---|
| F1 | T01 and T05: the name tags are gone. Each tray wears its child's round face on its top edge (`ch_aaru_face.webp` / `ch_pari_face.webp`, 192 px, cut from the game's own Aaru / Pari art by `1_SPEC/make_avatars.py`; the reference repo's children are Kabir / Tara, so not used) | ✅ | 01_T01_*, 05_T05_* |
| F2 | The tray's number (34 / 26, 34 / 38) now appears **below** the tray, where the name was; it still pops in on its VO word | ✅ `driven` | 01_T01_* |
| F3 | T01 count-up: rods 28 px wide (were 26); the counted rod grows only 1.12× so it stays inside its tray, and each count number sits just left of its cube instead of on it: nothing overlaps | ✅ | 01_T01_* |
| F4 | Checked in the DOM: badges clear the blocks, the children and the title (about 15 px under the title's letters); the numbers and trays clear the Next button | ✅ `driven` | |

**Round 3.5 (2026-11-27): no full-body kids beside the trays** (user: remove the standing boy and girl, move the
profile pictures up, make the blocks a bit bigger without overlap):

| # | change | status | proof |
|---|---|---|---|
| K1 | T01 and T05: the standing Aaru / Pari beside the trays are removed; the round face now sits **above** its tray (no longer on its edge), the number stays below | ✅ | 01_T01_*, 05_T05_* |
| K2 | Bigger blocks: rods 32 px wide × 215 tall (were 28 × 188), ones 31 × 30 (were 27 × 26), trays 290 px wide (were 256) | ✅ | 01_T01_* |
| K3 | ~~The trays stand 200 px apart so the Next pill appears between them~~ (superseded by round 3.6: the group now sits above the Next pill) | n/a | |
| K4 | T01 count-up: the zoomed rod (1.12×) stays inside its tray; the count numbers sit left of the cubes | ✅ | 01_T01_* |

(The landing keeps its standing Aaru and Pari; this change is only on the tray screens T01 and T05.)

**Round 3.6 (2026-11-27): decluttered** (user: "looking very clutter", remove the text, move the trays up):

| # | change | status | proof |
|---|---|---|---|
| D1 | T01: the on-screen title «किसके पास ज़्यादा ब्लॉक्स हैं?» is hidden (CSS, tray screens only). The text stays in the card and the VO still asks it | ✅ | 01_T01_* |
| D2 | The group (face → tray → number) is centred in the card, well above the Next pill; the trays stand 72 px apart | ✅ `driven` | 01_T01_*, 05_T05_* |
| D3 | Nothing overlaps: blocks, faces, numbers, Next pill, Swifty: checked in the DOM | ✅ `driven` | |

**Round 3.7 (2026-11-27): T02 / T03 boards in the reference's look** (user: remove Aaru / Pari's faces here, it
looks like a box inside a box, and the answer numbers should look like the repo's white / grey tiles):

| # | change | status | proof |
|---|---|---|---|
| R1 | T02 and T03: the peeking Aaru / Pari heads are removed; round 3.9 removed T04's too (user: "remove the boy and girl"), so no screen has peeking kids now | ✅ | 02_T02_*, 03_T03_*, 04_T04_* |
| R2 | Each board is one table, like the reference's place-value board: no cream card around it. Light-blue frame `#BCD3EA`; दहाई header `#E7F6DC` / `#1E6400`, इकाई header `#FFF1D8` / `#9A4300` (the reference's `.pv-th-t` / `.pv-th-o`), soft green / cream columns; the "3 दहाई 4 इकाई" line below uses the same two colours | ✅ | 02_T02_* |
| R3 | The number is the reference's answer tile: white, border `#D5D8DF`, grey bottom edge `0 4px 0 #D9D9D9` (6 px while tappable), navy `#012F76`. Correct = the reference's filled style (5 px `#00B132`, `#EFFBF2`) + tick; while the VO talks about it = the reference's `.pv-say` gold. Replaces the yellow pill | ✅ `driven` | 02_T02_* |
| R4 | Sized to fit between the title and the Next pill: nothing overlaps (checked in the DOM: title, Next, Swifty, card edge) | ✅ `driven` | |

**Round 3.8 (2026-11-27): one box per board, no title** (user: keep everything inside the box; remove the
«पहले दहाई देखिए» text on top; no overlap):

| # | change | status | proof |
|---|---|---|---|
| O1 | T02 / T03: each board is one box: number row on top, दहाई / इकाई table, "3 दहाई 4 इकाई" row at the bottom. Supersedes R3's separate tile | ✅ | 02_T02_*, 03_T03_* |
| O2 | No title on screen on T02 / T03 (all its steps: «पहले दहाई देखिए», «बड़ी संख्या पर टैप कीजिए।», «दहाई बराबर, अब इकाई देखिए»). Hidden by CSS; the texts stay in the card and the VO still says them | ✅ | |
| O3 | The whole box is the reference's answer card: white / grey border + grey bottom edge while tappable, and a tap anywhere on the box counts; green border + tick when correct; gold while the VO talks about the number; T03's answer box glows gold | ✅ `driven` | 02_T02_* |
| O4 | Boards centred in the card, clear of Swifty and the Next pill (checked in the DOM) | ✅ `driven` | |
| S1 | (round 3.10 → 3.11, T04) «चिह्न का खुला हिस्सा बड़ी संख्या की ओर है»: a **thin dotted V inside the open mouth**, parallel to the symbol's arms (a clear gap from them) and a little longer, fading in on that line, **no glow, no motion**. Replaces the blurred yellow ellipse everywhere the open side is pointed out (T04, G04–G06 hints and reveals, P screens); the symbol itself does not glow then | ✅ `driven` | 04_T04_*, 09_G04_b_wa1 |
| S2 | (round 3.10, all screens) **Highlights = pulse + glow together, in the element's own shape**: numbers and symbols get a drop-shadow glow that follows their glyphs / strokes and pulses with them (`cmpShapeGlow`). The radial yellow blob behind numbers (`.cmp-glow-num`, `.cmp-ref-num`) is gone; `.cmp-read` pulses instead of a static scale. Blocks already used the reference's in-shape light | ✅ | 04_T04_*, 09_G04_d_wa3_reveal |
| S3 | (round 3.10, T04) No panel behind 38 > 34. Smoother motion: one easing for the swap (1 s), the tables fade out *before* they collapse (they used to jump: `max-height` animated from `none`), the numbers grow on the same curve, the symbol slides in and draws once (the erase-and-redraw "trace" on step 3 is gone); the symbol's glow is no longer cut square by its slot | ✅ | 04_T04_* |
| P1 | (round 3.12, G01–P05) **No panel** behind any guided / practice screen (`.cmp-panel` background, shadow and P03's dotted frame removed) | ✅ | 06_G01_* … 16_P05_* |
| P2 | (round 3.12) G01: each number is **one box** like T02: number row on top, दहाई / इकाई table in the reference's green / peach; G02 / G03: the digits box uses the same headers, column tints and digit colours (दहाई green `#1E6400`, इकाई brown `#9A4300`). The whole box is the reference's white / grey answer tile; no ✓ badge on these boxes | ✅ `driven` | 06_G01_*, 07_G02_*, 08_G03_* |
| P3 | (round 3.12) P01 / P02 options, G04–G06 symbol buttons, P03 statement cards and P04 / P05 number chips are the reference's answer tile (white, `#D5D8DF`, grey bottom edge); placed chips use the reference's green filled style; the blank is the reference's dashed question slot (`#8DB8E8`, `#F4F9FF`) | ✅ | 09_G04_*, 12_P01_*, 14_P03_*, 15_P04_* |
| P4 | (round 3.12) No overlap on G01–P05: tiles vs each other, the prompt bar and the screen edge, checked in the DOM | ✅ `driven` | |
| H1 | (round 3.13, all screens) **Every highlight is one pulse + glow, ~1 s, on the word that names it, then it is over** (user, on T04: "जो बोले 38 तब वो हाईलाइटेड हो … 1 सेकंड हो उसके बाद खत्म"). One mechanism (`cmpFlash` + `.cmp-flash`) replaces the highlights that stayed lit until the next line or looped forever (`.cmp-hl`, `.cmp-glow`, `.cmp-glow-num`, `.cmp-read`, `.cmp-hl-dg`, `.cmp-soft-hl`, the blue / gold pairing marks). Cues land on the recorded word timings (new `{w: k}` cue = the k-th word of the line), e.g. T04: "यह चिह्न" → symbol, "खुला" → dotted V, "बड़ी संख्या" → 38, "अड़तीस / चौंतीस / से बड़ा" → 38, 34, symbol. Replaying a line (speaker) replays its highlights | ✅ `driven` (timeline vs word timings, T01–T05) | 04_T04_* |
| H2 | (round 3.13) The dotted V on the open side now **pulses and glows along its dots** for that second (dots swell, glow sized for the symbol's viewBox), then stays a plain thin dotted V until the line ends. Also on G04–G06 / P03 WA1, on the word "मुँह" | ✅ | 04_T04_c, 09_G04_b_wa1 |
| H3 | (round 3.13) Read-outs follow the **VO's** order: P03 correct / reveal and G04–G06 correct read "पैंतालीस, चौवन से छोटा" → 45, 54, then the symbol (the deck says 45, <, 54; the recorded line puts "से छोटा" last). T04 step 4 had the symbol on "चौंतीस" — fixed | ✅ | |
| C1 | (round 3.14, G02 / G03) The green "correct" box no longer has square inner corners poking past its rounded border. Cause: the shell's correct beat (`.ck-correct`) sets `overflow:visible !important` so its sparks can leave the tile, which turned off the box's corner clipping; the दहाई / इकाई halves and header rows now carry the inner radius themselves (G01 got the same fix in 3.12) | ✅ `render` | 07_G02_c_done, 08_G03_c_done |
| C2 | (round 3.15, G04–G06) The question (e.g. 64 ? 61) is **on screen the moment the screen opens** (it used to wait for the whole prompt line, ~2.7 s). The two symbol buttons rise in **one by one on "चुनिए"** (≈1.05 s, then +0.26 s); taps open when the line ends, as before | ✅ `driven` (timeline) | 09_G04_a_question |
| C3 | (round 3.16, P01–P03) The question is **on screen from the start** (it used to wait for the whole prompt line). **When the line ends the options rise in one by one** (260 ms apart: P01 / P02's three numbers, P03's two statement cards), then taps open | ✅ `driven` (timeline) | 12_P01_a, 13_P02_a, 14_P03_a |
| C5 | (round 3.17, P03) P03's prompt is 8.4 s long, so waiting for its end was still late: the two statement cards are **on screen as it opens**, rising in one by one straight away (0.15 s, 0.41 s); taps still open when the line ends | ✅ `driven` (timeline) | 14_P03_a |
| C6 | (round 3.18, P03) The statement cards' symbol is a **plain green < / >** — the crocodile's eye and teeth (from round 1) are removed; its dotted open-side V on WA1 is unchanged | ✅ | 14_P03_* |
| Q1 | (round 3.21, QA self-review checklist) **Title VO ≤ 10 s:** «नमस्ते दोस्त! मैं हूँ स्विफ्टी। आज सीखेंगे—कौन-सी संख्या बड़ी है!» (re-recorded with the lesson's voice; 9.1 s, was 10.9 s) | ✅ | |
| Q2 | (checklist) **Speaker tap disables Play at once:** while the speaker replays the greeting, Play is greyed and untappable; when the line ends it is live and pulses again (≈ 0.8 s, the shell's own ready step). Added beside the shell's landing code, which is unchanged | ✅ `driven` | |
| Q3 | (checklist, "like the repo") **Nudges at 13 s, audio + visual:** the card's `nudge_timeout_ms` is 13 s for every phase (it was 7 s; the shell's Next-button hand reads the same value), counted from the last tap and from the end of the last line. On a question the nudge asks it again (its own VO) while the options pulse, and never locks the screen (the repo's re-ask); where there is no question to repeat (the hint pop-up's arrow, the race) it is the pulse + the nudge chime | ✅ `driven` (G01: re-ask 13.0 s after the line) | zz_G03_ghost_hand |
| Q4 | (checklist) **Options one by one with SFX:** every option enters one by one with the repo's bloop (`sfxCubePop`, one step higher per card, a sparkle on the last): G01–G03 cards (now before the question, the repo's order), G04–G06 symbol buttons, P01–P03 options, P04 / P05 number chips, the race's three racers | ✅ `driven` | |
| Q5 | (checklist) **Easier → harder:** the guided order is now G01, G02, G03, **G05, G06, G04**: G04 (64 ? 61, equal tens, the ones decide) comes after the two with different tens. Screen ids and their VO are unchanged | ✅ | 09_G05_*, 10_G06_*, 11_G04_* |
| Q6 | (checklist) **Wrong is never red:** the race's wrong symbol is the shell's amber `#F5A524` (it was red `#FF5A5A`) | ✅ `driven` | |
| Q7 | (checklist) **A sound for every interaction in the game:** «शुरू करें» plays the standard start sound, each symbol tap a tap sound (then correct / wrong), the music toggle a tap sound, and the race's nudges the nudge chime | ✅ `driven` | |
| R1 | (round 3.22, GAME, user) **The < > buttons come only with the asteroid:** during the flight there are no buttons on screen. When an asteroid stops in front of the ship they pop in one by one with the bloop and only then take taps. On a right answer the other button vanishes at once, then both leave with the asteroid as it breaks, so the next asteroid brings them in fresh. A wrong answer keeps both up for the retry | ✅ `driven` (flight: none · stop: < then > · right: the other gone · break: none) | 17_GAME_c_blocker1, _d_clearing |
| R2 | (round 3.22, user) **The dev label is gone:** the shell's «engine ready · slides=18» strip (and its signals check), shown with `?dev=1` / `?nav=1`, is hidden by CSS; the slide-jump panel still opens. The shell file is unchanged | ✅ | |
| R3 | (round 3.22, GAME, user) **The racer picker comes first, as a 3D carousel:** the race opens on a plain dark screen with the three racers on a ring that GSAP turns. It spins in (a bloop per racer), then «अपने साथी को चुनिए।». The ← → arrows, a swipe, or a tap on a side racer turns it; the racer in front is the choice (gold frame, its name under it). «शुरू करें» fades the picker away and only then the Mothership Drop intro plays, with the chosen racer landing in the middle lane; the race follows by itself. Nudge: the question again with the arrows pulsing; after a turn, शुरू करें pulses | ✅ `driven` | 17_GAME_a_select, _b_selected, _0_intro |
| R4 | (round 3.22, GAME, user) **No progress strip, no speaker button** in the race (the top bar is hidden; the steps still fill for the log) | ✅ | |
| R5 | (round 3.22, GAME, user: "glitching") **Smoother race:** the star and dust layers no longer repaint their background every frame; each is one tile taller than the screen and slides on the GPU (translate3d, wrapping by exactly one tile). The racers' lead is eased every frame in the race loop (it restarted a 1.1 s `top` transition every 0.5 s, which stepped) | ✅ `driven` (even steps per frame) | |
| R6 | (round 3.22, GAME, user) **Margins in the game's colour:** on a screen wider or taller than 16:9 the bands beside the game are its own dark sky gradient (the shell mirrors the stage's background into them; it was navy), and the sky / dust / intro / picker fade out over their last 80 px, so nothing ends in a hard line at the edge | ✅ (1700×760) | |
| R7 | (round 3.22, title slide, user) **Title «बड़ी, छोटी या बराबर»** (was «कौन-सी संख्या बड़ी?»; landing + page title) and the greeting «नमस्ते, दोस्त! मैं हूँ स्विफ्टी। आज हम जानेंगे कि कौन-सी संख्या बड़ी है, कौन-सी छोटी है या दोनों बराबर हैं। साथ ही, हम इनके लिए सही चिह्न लगाना भी सीखेंगे। चलिए शुरू करें!» re-recorded with the lesson's voice: **20.6 s** (the user's text; it replaces Q1's 9.1 s line, so the checklist's ≤ 10 s is no longer met). The shell's 18 s Play watchdog would have forced Play on mid-greeting (a tap then is swallowed by the VO lock), so patch P6 (inject_cmp.py) makes it 26 s: Play comes when the line ends (≈ 20.4 s) | ✅ `driven` | 00_landing |
| C10 | (round 3.20, GAME finish, user) **The mothership is the finish station** (it replaces the drawn station). It comes in from the top (≈ 19 px below the progress bar), its blinking lights and a tractor beam (with its shimmer sprite) switch on, and the pods rise into its belly one by one, shrinking as they go: the child's first, then the other two. The moment the child's pod is inside: the lesson's standard confetti, applause and «वाह! आप अंतरिक्ष स्टेशन पहुँच गए!»; when that line ends the lesson moves straight on to the **reference end screen (Swiftie's GIF, unchanged)**. The old finish overlay (message + «फिर से खेलें») is gone; the retired drawn rockets and station were removed from the code | ✅ `driven` (QA: beam → confetti → end screen) | 17_GAME_e_docking, _f_confetti, _g_endscreen |
| C8 | (round 3.20, GAME) **The Mothership Drop art is in the race** (the supplied 2.5D pack, `2_MOCKUPS/art_mothership_drop/`; 20 WebP files in `assets/sr/`, ≈ 320 KB). **Intro:** when the race screen opens, the mothership arrives, its beam switches on, the camera zooms out and dives to the moon, and the three pods drop onto their pads (≈ 6.3 s, one GSAP timeline, 6 parallax layers, sprite sheets for the ship lights, beam shimmer, flames, blinks and landing puffs). Tap to skip after 1 s; a replay («फिर से खेलें») and reduced motion go straight to the landed pods. Then the picker and the race run **exactly as before**, with GO! as the race starts. **Race art:** the pods (blinking, with sprite flames) replace the drawn rockets in the picker and the race; the sky uses the new star tiles, nebula clouds and blue planet, and a fast foreground dust layer adds parallax. GSAP 3.12.5 (official cdnjs build, `4_ENGINE/vendor/`) is inlined by `inject_cmp.py` (P5) | ✅ `driven` | 17_GAME_* |
| C9 | (round 3.20, GAME, user) **Race positions:** the child's racer starts in front. While a question waits more than 4 s, the other two creep up; a wrong answer makes them surge (their flames flare), so they pass the child a little. A right answer puts the child back in front, and the child always reaches the station first. Movement is kept between the asteroids and the buttons (≥ 17 px clear at the extremes, measured) | ✅ `driven` (positions measured after wrong / 15 s wait / right) | |
| C7 | (round 3.19, T05) The houses scene is the **supplied final art** («Kids Building Glossy Block Houses», 1672×941, saved as `2_MOCKUPS/art_build_houses.png`; `cut_characters.py` now makes `sc_build_houses.webp` from it, whole, instead of cropping the mock-up). It sits 18 px clear of the frame top and bottom (its top edge used to touch the border) | ✅ `render` | 05_T05_* |
| C4 | (round 3.16, P01 / P02) The **underline for the missing number is gone**: it is the reference's dashed "?" slot (as on G04–G06), centred with the number and the symbol; the chosen answer lands in it | ✅ | 12_P01_*, 13_P02_* |
| H4 | (round 3.13) A shown answer keeps its outline (it is what the child taps) but it no longer blinks; the sort bins' "say" glow is 1 s | ✅ | |
| O6 | (round 3.9, user: "remove the right tick") No ✓ badge on the T02 / T03 boxes; the green box marks the right answer. QA check updated to "the 34 box turns green, no tick badge" | ✅ `driven` | 02_T02_* |
| O5 | Tap-anywhere verified with a real press on the ones column (not the number). Pitfall fixed: the number row must never get a `translate` / `transform` on `:active`, or its `::after` tap layer shrinks to the row mid-press and the click is lost | ✅ `driven` | |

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
