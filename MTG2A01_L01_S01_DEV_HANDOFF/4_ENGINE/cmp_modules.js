/* MTG2A01_L01_S01 — per-game modules for «कौन-सी संख्या बड़ी?» (round 3).
   Injected by 4_ENGINE/inject_cmp.py into the REFERENCE SHELL (ananya-goswami/MTG2A01_L03_S01, pinned
   verbatim in 4_ENGINE/_baseline/index.html), just before its boot(). Everything around these screens is
   that shell's own behaviour - loader, landing + play button, peeking transitions, speakers greying while
   a line plays (VoLock / holdTurn), Swiftie's heads, the hand nudge, SFX + music, confetti, the Next pill,
   the end screen, xAPI. See 1_SPEC/REFERENCE_CHROME_INVENTORY.md.

   ADDITIVE: new entries on SlideModules (= the shell's PVModules), a landing picture, one wrapper around
   play() and one around mountSlide(). The screens' content, steps, VO lines and help ladders are the SME
   deck's (round 2, unchanged).

   Audio: every line goes through the shell's play() and its one VO element. A clip that does not ship yet
   (not in ASSET_SIZES - the VO is not recorded) is a SILENT line paced by its text: the speakers grey and
   taps are held exactly as for a real line, and the highlight cues still land where the voice will. */

const CMP = { tok: 0, timers: [], sayGen: 0, idle: null, music: null, lineMs: 0 };

/* ---------------- session / timers ---------------- */
function cmpSession(){
  const tok = ++CMP.tok;
  return {
    tok,
    alive(){ return tok === CMP.tok; },
    after(ms, fn){ return cmpTimer(ms, ()=>{ if(tok === CMP.tok) fn(); }); }
  };
}
/* user 2026-12-05 («sounds / pops play when I'm in another tab»): the shell holds the voice while the tab is hidden, but
   the screens' own step timers ran on - at the line's cue words the cards popped in with their bloop in the background,
   and on return the voice resumed mid-line with its highlights already gone. A step timer now FREEZES while the page is
   hidden and runs out its remaining time when the page is back. */
function cmpTimer(ms, fn){
  const t = { rem: Math.max(0, ms || 0), due: 0, id: 0, done: false };
  t.arm = ()=>{ t.due = performance.now() + t.rem;
    t.id = setTimeout(()=>{ t.done = true; t.id = 0; const k = CMP.timers.indexOf(t); if(k >= 0) CMP.timers.splice(k, 1); fn(); }, t.rem); };
  CMP.timers.push(t);
  if(!document.hidden) t.arm();
  return t;
}
function cmpTimersClear(){ CMP.timers.forEach(t => clearTimeout(t.id)); CMP.timers = []; }
document.addEventListener("visibilitychange", ()=>{
  if(document.hidden) CMP.timers.forEach(t =>{ if(t.id){ clearTimeout(t.id); t.id = 0; t.rem = Math.max(0, t.due - performance.now()); } });
  else CMP.timers.slice().forEach(t =>{ if(!t.id && !t.done) t.arm(); });
});
/* ... and no sound effect STARTS while the page is hidden (the shell only paused the ones already sounding): a file SFX is
   skipped (a playSfx that someone waits on reports its end when the page is back); the WebAudio helper _ac() - which
   used to wake the suspended audio context for any tone, bloop or tap - gives no context while hidden, so they stay silent */
(function(){
  const sfx = playSfxFile, sfx2 = playSfx, ac = _ac;
  playSfxFile = function(){ if(document.hidden) return; return sfx.apply(this, arguments); };
  playSfx = function(id, onEnd){
    if(!document.hidden) return sfx2.apply(this, arguments);
    if(onEnd){ const back = ()=>{ if(document.hidden) return; document.removeEventListener("visibilitychange", back); onEnd(); };
      document.addEventListener("visibilitychange", back); }
  };
  _ac = function(){ if(document.hidden) return null; return ac.apply(this, arguments); };
})();
function cmpText(id){ return (CARD.assets && CARD.assets.audio_text && CARD.assets.audio_text[id]) || ""; }
const CMP_FAST = /[?&]fast=1\b/.test(location.search);   /* QA only: shortens the silent-VO estimates 8x */
function cmpEstMs(id){ const t = cmpText(id); const ms = t ? Math.max(1400, Math.min(9500, 380 + t.length * 64)) : 900; return CMP_FAST ? Math.round(ms / 8) : ms; }
function cmpMs(ms){ return CMP_FAST ? Math.round(ms / 8) : ms; }   /* animation delays inside a step, scaled the same way */
const CMP_RATE = CMP_FAST ? 4 : 1;                                    /* QA only: recorded clips play 4x under ?fast=1 */
if(CMP_FAST){ try{ voEl.defaultPlaybackRate = CMP_RATE; voEl.playbackRate = CMP_RATE; }catch(e){} }
/* the recorded word timings of a clip (card.assets.vo_words, from 1_SPEC/gen_vo_edge.py): { ms, w: [[startMs, word], ...] } */
function cmpWords(id){ const W = CARD.assets && CARD.assets.vo_words; return (W && W[id]) || null; }
/* a line's length on the wall clock: the recording's when it ships, else the estimate */
function cmpLineMs(id){ const w = cmpWords(id); return (w && cmpShipped(cmpSrc(id))) ? Math.round(w.ms / CMP_RATE) : cmpEstMs(id); }
/* when, in ms into a line of length total, a cue fires: a number is a fraction of the line; a phrase fires on the
   word it starts with (the recording's word timings), else at its share of the text */
function cmpCueMs(id, at, total){
  if(typeof at === "number") return at * total;
  if(at && typeof at === "object") return cmpWordMs(id, at, total);
  const text = cmpText(id), ci = text.indexOf(at);
  if(ci < 0) return 0;
  const w = cmpWords(id);
  if(w && w.w.length){
    let pos = 0;
    for(const [ms, word] of w.w){
      const k = text.indexOf(word, pos);
      if(k < 0) continue;
      if(k + word.length > ci) return ms * (total / w.ms);   // the word the phrase starts in
      pos = k + word.length;
    }
  }
  return ci / text.length * total;
}
/* a line's words as the recording splits them ("तीन-तीन" is one word; punctuation dropped) */
function cmpToks(id){ return cmpText(id).split(/[\s—]+/).map(t => t.replace(/[!,।?.]/g, "")).filter(Boolean); }
/* cue {w: k} = the k-th word of the line; {w: k, after: "इसलिए"} = the k-th word after that word. Used where a
   number is named ("शाबाश! चौंसठ, इकसठ से…" → {w:1}, {w:2}) so the highlight lands as the voice says it. */
function cmpWordMs(id, at, total){
  const toks = cmpToks(id); let k = at.w || 0;
  if(at.after){ const i = toks.indexOf(at.after); if(i >= 0) k += i; }
  const w = cmpWords(id);
  if(w && w.w[k]) return w.w[k][0] * (total / w.ms);
  const text = cmpText(id); let pos = 0;                       // no recording: the word's share of the text
  for(let j = 0; j < toks.length; j++){ const p = text.indexOf(toks[j], pos); if(p < 0) continue; if(j === k) return p / text.length * total; pos = p + toks[j].length; }
  return 0;
}
/* how long the word a cue lands on is spoken: from its start to the next word's start (or the line's end), on the same
   clock as cmpCueMs. No word timings: 0 (the caller's default applies). */
function cmpCueSpan(id, start, total){
  const w = cmpWords(id); if(!w || !w.w.length) return 0;
  const k = total / w.ms, nxt = w.w.find(x => x[0] * k > start + 1);
  return Math.max(0, (nxt ? nxt[0] * k : total) - start);
}
function cmpSrc(id){ const A = CARD.assets && CARD.assets.audio; return (A && A[id]) || ("assets/voiceover/" + id + "." + AUDIO_EXT); }
function cmpShipped(src){ return Object.prototype.hasOwnProperty.call(ASSET_SIZES, src); }

/* the shell's play(), with one addition: a clip that is not shipped is a silent line of its text's length
   (no request, so no 404) - speakers grey, taps held, its chip lit, released at its end - instead of a 404 + a
   flat 1.2 s beat. Shipped clips, blob: URLs and null go to the shell's play() untouched. */
const _cmpShellPlay = play;
play = function(src, onEnd){
  if(!src || /^blob:/.test(src) || cmpShipped(String(src).split("?")[0])) return _cmpShellPlay(src, onEnd);
  stopAudio();
  const tok = _playTok, id = String(src).split("/").pop().replace(/\.[a-z0-9]+$/i, ""), ms = cmpEstMs(id);
  CMP.lineMs = ms;
  setPlaying(true); VoLock.arm(src); speakersBusy(true);
  const chip = chipFor(src); if(chip) chip.classList.add("playing");
  setTimeout(()=>{
    if(tok !== _playTok) return;                        // superseded / stopped: never fires late
    _voEndAt = performance.now(); VoLock.release(); setPlaying(false);
    window.__cmpSilentEnded = true;
    try{ if(onEnd) onEnd(); } finally { window.__cmpSilentEnded = false; }
  }, ms);
};

/* say(T, id, cb, cues): one VO line through play(). A superseded line never fires its callback.
   cues: [{at: "phrase in the line" | 0..1, fn}] fire at that point of the clip (real or silent). */
function cmpSay(T, id, cb, cues){
  const g = ++CMP.sayGen;
  if(!id){ T.after(250, ()=>{ if(g === CMP.sayGen && cb) cb(); }); return; }
  const src = cmpSrc(id), text = cmpText(id);
  play(src, ()=>{ if(g !== CMP.sayGen || !T.alive()) return; if(cb) cb(); });
  const ptok = _playTok;
  let cued = false;
  const runCues = ms =>{ if(cued || ptok !== _playTok) return; cued = true;
    (cues || []).forEach(c =>{
      const t0 = Math.max(0, cmpCueMs(id, c.at, ms)), span = typeof c.at === "number" ? 0 : cmpCueSpan(id, t0, ms);
      T.after(t0, ()=>{ if(g === CMP.sayGen && ptok === _playTok){ CMP.cueSpan = span; try{ c.fn(); } finally{ CMP.cueSpan = 0; } } });
    }); };
  if(!cmpShipped(src)) runCues(CMP.lineMs);
  else if(cues && cues.length){
    /* timed from the moment the clip really starts sounding (decode, a held tab or a turned phone delay it) */
    voEl.addEventListener("playing", ()=>{
      const d = isFinite(voEl.duration) && voEl.duration > 0 ? voEl.duration * 1000 / (voEl.playbackRate || 1) : cmpLineMs(id);
      runCues(d); }, { once: true });
  }
}
/* several lines back to back: steps = [{id, cues, before(at)}]. `at(ms, fn)` is a timer scoped to THAT
   step - it never fires once the sequence has moved on. The whole run is Swiftie's turn (holdTurn). */
function cmpSeq(T, steps, done){
  let i = 0; holdTurn(true);
  (function next(){
    if(!T.alive()) return;
    if(i >= steps.length){ if(done) done(); return; }
    const s = steps[i++], me = i;
    const at = (ms, fn)=> T.after(cmpMs(ms), ()=>{ if(i === me) fn(); });
    if(s.before) s.before(at);
    cmpSay(T, s.id, ()=> T.after(s.gap != null ? s.gap : 350, next), s.cues);
  })();
}

/* ---------------- idle: never during a line, never a wrong attempt ----------------
   round 3.21 (QA checklist "inactivity nudges are activated after 12-14 seconds"): the wait is the card's own
   scaffold_rules.nudge_timeout_ms for the slide's phase (13 s - the reference shell's setting, which its Next-button hand
   nudge reads too), counted from the last tap AND from the end of the last line (the repo's voQuietLeft rule). */
function cmpNudgeMs(){ const s = CARD.slides[state.idx] || {}; return (((CARD.scaffold_rules || {}).nudge_timeout_ms || {})[s.phase]) || 13000; }
function cmpIdleStop(){ if(CMP.idle){ clearTimeout(CMP.idle.t); CMP.idle = null; } }
function cmpIdle(T, ms, fn){
  cmpIdleStop();
  ms = ms || cmpNudgeMs();
  const I = { t: 0, n: 0 };
  I.arm = (wait)=>{ clearTimeout(I.t); I.t = setTimeout(()=>{ if(!T.alive() || CMP.idle !== I) return;
    if(document.hidden){ I.arm(); return; }            // another tab / app in front: no nudge (its sound would start in the background - user 2026-12-05)
    if(isPlaying){ I.arm(); return; }                  // a line is sounding (a speaker replay): wait for quiet
    const quiet = ms - (performance.now() - (_voEndAt || 0)); if(quiet > 30){ I.arm(quiet); return; }   // and a full wait after it
    I.n++; fn(I.n); I.arm(); }, wait || ms); };
  CMP.idle = I; I.arm();
}
document.addEventListener("pointerdown", ()=>{ if(CMP.idle) CMP.idle.arm(); }, true);

/* ---------------- small visual helpers ---------------- */
function cmpEl(html){ const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; }
function cmpAll(root, sel){ return [...root.querySelectorAll(sel)]; }
function cmpRe(el, cls){ if(!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
function cmpPulse(els){ (Array.isArray(els) ? els : [els]).forEach(e => cmpRe(e, "cmp-pulse")); }
/* round 3.13 — THE highlight: one pulse + glow in the element's own shape, ~1 s, started on the VO word that
   names it, then gone (user, on T04: "जो बोले 38 तब वो हाईलाइटेड हो ... 1 सेकंड हो उसके बाद खत्म"). */
function cmpFlash(els){
  (Array.isArray(els) ? els : [els]).forEach(e =>{
    if(!e) return;
    /* (user 2026-12-05) an element that came in with .cmp-in (a fade) drops it first: .cmp-flash replaces its animation, and
       when the flash ended the browser re-ran the fade from 0 - the T01 cards blinked out after «किसके» / «ज़्यादा» */
    e.classList.remove("cmp-in", "cmp-wiggle", "cmp-pulse");      /* (user 2026-12-07) nor an old wiggle / pulse, which would replay */
    clearTimeout(e._cmpFl); e.classList.remove("cmp-flash"); void e.getBoundingClientRect(); e.classList.add("cmp-flash");
    e._cmpFl = setTimeout(()=> e.classList.remove("cmp-flash"), 1050);
  });
}
/* SME round 5 - ONE highlight mechanism across the lesson:
   - a whole number: its number card pops (cmpPop) - no yellow glow;
   - a tens digit: a little bigger and green; a ones digit: a little bigger and yellow (cmpDigit) - always together with
     its blocks, which keep the pulse + glow (cmpFlash); cmpHold keeps blocks / digits lit until the child taps again. */
const _arr = x => (Array.isArray(x) ? x : [x]).filter(Boolean);
/* SME round 6: a number card pops up AND gets a yellow border, and stays that way until the VO has finished saying its
   number (the cue's word span, CMP.cueSpan; at least 0.7 s), then settles back. Every number card of the lesson. */
function cmpPop(els, ms){
  const hold = Math.max(700, ms || CMP.cueSpan || 0);
  _arr(els).forEach(e =>{ e.classList.remove("cmp-in", "cmp-cardout"); clearTimeout(e._cmpPop); e.classList.remove("cmp-cardpop");
    void e.getBoundingClientRect(); e.classList.add("cmp-cardpop");
    e._cmpPop = setTimeout(()=>{ e.classList.remove("cmp-cardpop"); cmpRe(e, "cmp-cardout");
      e._cmpPop = setTimeout(()=> e.classList.remove("cmp-cardout"), 400); }, hold); }); }
/* the children's faces only bounce (they are not number cards) */
function cmpFacePop(els){ _arr(els).forEach(e =>{ clearTimeout(e._cmpFp); cmpRe(e, "cmp-facepop"); e._cmpFp = setTimeout(()=> e.classList.remove("cmp-facepop"), 650); }); }
/* ms: how long it stays lit (default 1.5 s); 0 = until cmpHoldOff / cmpDigitOff */
function cmpDigit(els, ms){ _arr(els).forEach(e =>{ clearTimeout(e._cmpDg); e.classList.add("cmp-dg-hl");
  if(ms !== 0) e._cmpDg = setTimeout(()=> e.classList.remove("cmp-dg-hl"), ms || 1500); }); }
function cmpDigitOff(root){ cmpAll(root, ".cmp-dg-hl").forEach(e =>{ clearTimeout(e._cmpDg); e.classList.remove("cmp-dg-hl"); }); }
function cmpHold(els){ _arr(els).forEach(e => e.classList.add("cmp-hold")); }
function cmpHoldOff(root){ cmpClear(root, "cmp-hold"); cmpDigitOff(root); }
/* a place-value card's number card (its tab; a closed number card - m-digits - is its own number card) and its digits */
const cmpPvTab = c => c.classList.contains("m-digits") ? c : c.querySelector(".cmp-pvc-tab");
const cmpPvDg = (c, k) => c.classList.contains("m-digits") ? c.querySelector(".cmp-pvc-col." + (k === "t" ? "tens" : "ones") + " .cmp-pvc-big")
                                                         : c.querySelector(".cmp-pvc-tab .cmp-dg." + k);
/* the tens (k "t") or ones ("o") of cards: their blocks pulse + glow and their digits turn green / yellow, together;
   hold: both stay lit until the child's next tap */
function cmpPlace(cards, k, hold){
  const cs = _arr(cards), blocks = cs.flatMap(c => cmpAll(c, k === "t" ? ".cmp-rod" : ".cmp-cube")), dgs = cs.map(c => cmpPvDg(c, k));
  cmpFlash(blocks); cmpDigit(dgs, hold ? 0 : 1500);
  if(hold) cmpHold(blocks);
}
/* the open side of < / > (SME round 5): no dotted V any more - two lines start together at the point and open out like a
   pair of scissors until they lie along both arms (cmpScissor in the sign's SVG; on «मुँह» / «खुला») */
function cmpMouthOn(syms){ _arr(syms).forEach(s =>{ s.classList.remove("cmp-open-on"); void s.getBoundingClientRect(); s.classList.add("cmp-open-on"); }); }
/* options enter one by one (round 3.16, P01–P03): each rises in 260 ms after the last; `done` when the last has landed */
function cmpOptsIn(T, els, done){
  els.forEach((e, i)=> T.after(cmpMs(i * 260), ()=>{ e.classList.add("cmp-opt-in"); cmpBloop(i, i === els.length - 1); }));
  T.after(cmpMs((els.length - 1) * 260 + 300), done);
}
const cmpNumOf = el => el && (el.querySelector(".cmp-bnum .cmp-num") || el.querySelector(".cmp-num"));
/* the shell's idle cue: the pulse restarts, with its encouraging nudge chime */
function cmpIdlePulse(els){ cmpPulse(els); try{ sfxNudge(); }catch(e){} }
/* the repo's inactivity nudge, audio + visual (round 3.21): the question is asked again (its own VO) while what can be
   tapped pulses. Like the repo's re-ask it never locks the screen - a tap while it speaks cuts it short and counts. */
function cmpReask(T, id, els){
  cmpPulse(els);
  if(!id){ try{ sfxNudge(); }catch(e){} return; }
  cmpSay(T, id, null);
  voEl.addEventListener("playing", ()=> setTimeout(()=>{ try{ VoLock.release(); }catch(e){} }, 0), { once: true });
  if(!cmpShipped(cmpSrc(id))) setTimeout(()=>{ try{ VoLock.release(); }catch(e){} }, 0);
}
/* options come one by one, each with the repo's bloop (sfxCubePop: one step higher per card, a sparkle on the last) */
function cmpBloop(i, last){ try{ sfxCubePop(i, last); }catch(e){} }
/* user 2026-12-07 (P04): the wiggle class is taken off when the wiggle ends. Left on, it replayed the wiggle the moment a
   later highlight (.cmp-flash, which overrides the animation) ended - after a wrong drop the card wiggled again after the
   guide VO had lit it. */
function cmpWiggle(el){ if(!el) return; cmpRe(el, "cmp-wiggle"); clearTimeout(el._cmpWg); el._cmpWg = setTimeout(()=> el.classList.remove("cmp-wiggle"), 600); }
function cmpClear(root, classes){ classes.split(" ").forEach(c => cmpAll(root, "." + c).forEach(e => e.classList.remove(c))); }
function cmpTick(el){ if(el && !el.querySelector(".cmp-tick")) el.appendChild(cmpEl('<span class="cmp-tick">✓</span>')); }
/* a right answer: the kit's correct-select beat + the shell's correct SFX + Swiftie's cheer */
function cmpGood(el, noTick){
  el.classList.remove("cmp-outline"); el.classList.add("cmp-correct");   /* no ✓ badge on any screen (user 2026-12-05) - the green box marks it */
  try{ FLNMotion.correctSelect.play(el); }catch(e){}
  sfxCorrect(); setSwMood("happy");
}
/* a wrong one: the kit's wrong-select beat (amber shake) + the shell's wrong SFX + Swiftie's try-again head */
/* a wrong answer: the wiggle + the soft error sound only (user 2026-12-05: no orange border / glow / pulse ring - the
   shell's FLNMotion.wrongSelect added those, so it is no longer used here) */
function cmpBad(el){ cmpWiggle(el); sfxWrongSoft(); setSwMood("tryagain"); }

function cmpNavOff(){ const b = $("navBtn"); b.style.display = ""; setNavActive(false); }
/* the deck's "Enable Next": the shell's Next pill (it appears once any confetti has landed, then pulses).
   SME round 5: the Next pill stays ONLY on the tutorial slides - a solved guided / practice slide moves on by itself
   (the shell's completeSlide waits for the confetti to land, as its Next did) */
function cmpNavOn(T, success){
  const sl = CARD.slides[state.idx];
  if(sl && sl.phase !== "tutorial"){ cmpIdleStop(); T.after(1200, ()=> completeSlide(success !== false)); return; }   /* a beat to see it solved */
  const b = $("navBtn"); b.style.display = "";
  b.onclick = ()=>{ if(b.disabled) return; cmpIdleStop(); setNavActive(false); completeSlide(success !== false); };
  setNavActive(true);
}
/* a solved screen: confetti LAST (the shell's order), then the Next pill once it has landed */
function cmpSolved(T, success){ cmpIdleStop(); try{ confettiCannon(); }catch(e){} setSwMood("celebrate"); cmpNavOn(T, success); }
function cmpAnswered(slide, ok, attempt, response){
  try{ XAPI.send("question_answered", { slide_id: slide.id, type: slide.type, phase: slide.phase },
                 { is_correct: !!ok, attempt: attempt, score: ok && attempt === 1 ? 1 : 0, response: response }); }catch(e){}
}
function cmpSignal(slide, first, extra){
  GameBus.emit((slide.data && slide.data.signal_name) || "answer_correct",
    Object.assign({ slide_id: slide.id, phase: slide.phase, value: true, first_try: first,
      attempts: state.attempts + 1, latency_ms: Date.now() - state.slideStart }, extra || {}));
  if(slide.phase !== "tutorial") recordResult(slide, first);      // the shell's score: guided + practice questions
}
function cmpWrongSignal(slide){ state.attempts++; GameBus.emit("answer_wrong", { slide_id: slide.id, phase: slide.phase, attempts: state.attempts }); }
function cmpPrompt(text){ const p = document.querySelector(".tut-prompt"); if(p){ p.textContent = text; cmpRe(p, "cmp-fadein"); cmpFitTitle(); } }
/* a tutorial title keeps the shell's 64px unless it would run under the peeking children (or past the frame):
   then it steps down just enough to fit between them */
function cmpFitTitle(){
  const p = document.querySelector(".tut-card.cmp-tc .tut-prompt");
  if(!p || !p.textContent.trim()) return;
  p.style.fontSize = "";
  const k = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
  const pr = p.getBoundingClientRect();
  let maxW = pr.width / k - 60;
  const peeks = [...p.closest(".tut-card").querySelectorAll(".cmp-peek")].filter(e => e.offsetWidth);
  if(peeks.length === 2){
    const a = peeks[0].getBoundingClientRect(), b = peeks[1].getBoundingClientRect();
    const l = Math.min(a.right, b.right), r = Math.max(a.left, b.left);
    if(a.bottom > pr.top && b.bottom > pr.top) maxW = Math.min(maxW, (r - l) / k - 28);
  }
  const range = document.createRange(); range.selectNodeContents(p);
  let fs = parseFloat(getComputedStyle(p).fontSize);
  while(fs > 34 && range.getBoundingClientRect().width / k > maxW){ fs -= 2; p.style.fontSize = fs + "px"; }
}
function cmpPlain(T, slide){ cmpNavOff(); $("stage").classList.add("cmp-wide"); }
function cmpTutFrame(host, T){
  const tc = host.closest(".tut-card"); if(tc) tc.classList.add("cmp-tc");
  T.after(700, ()=> document.body.classList.remove("cmp-seamless"));     /* a run-on slide (cmpAutoNext) has landed */
  requestAnimationFrame(()=> requestAnimationFrame(cmpFitTitle));
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(()=>{ if(T.alive()) cmpFitTitle(); });
}

/* ---------------- block / board builders ---------------- */
const TENS = n => Math.floor(n / 10), ONES = n => n % 10;
function cmpRodV(){ return '<div class="cmp-rod">' + "<i></i>".repeat(10) + "</div>"; }
function cmpRodH(){ return '<div class="cmp-hrod">' + "<i></i>".repeat(10) + "</div>"; }
function cmpCubes(n){ let h = ""; for(let i = 0; i < n; i++) h += '<i class="cmp-cube"></i>'; return h; }
function cmpNum(n, cls){ return `<span class="cmp-num ${cls || ""}"><span class="cmp-dg t">${TENS(n)}</span><span class="cmp-dg o">${ONES(n)}</span></span>`; }
function cmpScale(){ return parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1; }
/* a block tray, blocks only (the landing picture): tens stand upright, ones stack beside them */
function cmpTray(n){
  let rods = ""; for(let i = 0; i < TENS(n); i++) rods += cmpRodV();
  return `<div class="cmp-tray-wrap" data-n="${n}">
    <div class="cmp-tray"><div class="cmp-tray-rods">${rods}</div><div class="cmp-tray-loose" style="--k:${ONES(n) <= 6 ? Math.max(ONES(n), 1) : Math.ceil(ONES(n) / 2)}">${cmpCubes(ONES(n))}</div></div></div>`;
}
function cmpImg(id, cls){ return `<img class="${cls}" src="assets/${id}.${IMG_EXT}" alt="" draggable="false">`; }

/* round 4 (SME: "proper mathematical signs rather than navigation arrows"): the comparison sign is two straight arms
   meeting in a sharp point, an even medium stroke, in the lesson's violet (not green - SME on T02). .cmp-mouth is the
   thin dotted V inside the open side (lights up on «मुँह»). */
const CMP_SIGN = { ">": [[24, 20], [80, 50], [24, 80]], "<": [[76, 20], [20, 50], [76, 80]] };
/* the open side («मुँह»): a thin dotted V INSIDE the opening, parallel to the arms and 15 units in from them - it never reaches
   past the arms (user 2026-12-05: the old one stuck out of the side like a beak) */
const CMP_MOUTH = { ">": "26,38.1 48.3,50 26,61.9", "<": "74,38.1 51.7,50 74,61.9" };
/* the scissor: from the point V, one line to each arm's end; closed, both lie along the middle line of the opening
   (each turned by --r0 about V), and the open-mouth animation turns them out onto the arms */
/* SME round 6: the scissor stays INSIDE the sign - its pivot P sits in the opening, IN units from both arms, and each line
   runs parallel to its arm (IN units inside it) and stops short of the arm's end, so it never touches or crosses the
   sign's strokes (half-width 10 for the traced sign + the line's own 2.5 leaves a clear gap) */
const CMP_SCIS_IN = 17;
function cmpScissor(s){
  const [A, V, B] = CMP_SIGN[s], u = p =>{ const dx = p[0] - V[0], dy = p[1] - V[1], l = Math.hypot(dx, dy); return [dx / l, dy / l, l]; };
  const a = u(A), b = u(B), bis = [a[0] + b[0], a[1] + b[1]], bl = Math.hypot(bis[0], bis[1]);
  const half = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) / 2, d = CMP_SCIS_IN / Math.sin(half);
  const P = [V[0] + bis[0] / bl * d, V[1] + bis[1] / bl * d], along = CMP_SCIS_IN / Math.tan(half);
  const end = q =>{ const L = q[2] - along - 6; return [P[0] + q[0] * L, P[1] + q[1] * L]; };
  const ang = q => Math.atan2(q[1], q[0]) * 180 / Math.PI, mid = Math.atan2(bis[1], bis[0]) * 180 / Math.PI;
  const r0 = q =>{ let x = mid - ang(q); while(x > 180) x -= 360; while(x < -180) x += 360; return x.toFixed(2); };
  /* the lines GROW out of the pivot as they turn (stroke-dash, CSS cmpScis6), so while they still point along the middle
     they are short and never poke out of the opening */
  const ln = q =>{ const e = end(q); return `<line pathLength="100" x1="${P[0].toFixed(2)}" y1="${P[1].toFixed(2)}" x2="${e[0].toFixed(2)}" y2="${e[1].toFixed(2)}" style="--r0:${r0(q)}deg;transform-origin:${P[0].toFixed(2)}px ${P[1].toFixed(2)}px"/>`; };
  return `<g class="cmp-scis">${ln(a)}${ln(b)}</g>`;
}
function cmpSym(sym, cls){
  const s = sym === ">" ? ">" : "<", pts = CMP_SIGN[s].map(p => p.join(",")).join(" ");
  return `<svg class="cmp-sym ${cls || ""}" viewBox="0 0 100 100" data-s="${s}" aria-label="${s === ">" ? "से बड़ा" : "से छोटा"}">
    <polyline class="cmp-base" points="${pts}" pathLength="100" transform="translate(0 4)"/>
    <polyline class="cmp-stroke" points="${pts}" pathLength="100"/>${cmpScissor(s)}</svg>`;
}
function cmpCroc(sym){ return cmpSym(sym, "croc"); }

/* round 4 — THE place-value card (the user's reference, G01 «42 | 35»): a white rounded card with a soft border and
   shadow, the number on a light-blue tab across its top edge, a green «दहाई» panel holding the rods and a peach «इकाई»
   panel holding the cubes. Used by T01-T04 and G01-G03.
   Modes (a class on .cmp-pvc): m-tray = T01's block tray, before its blocks sort themselves into the columns;
   m-digits = a number card (G02 / G03: each digit in its own coloured column, the two close together) whose blocks
   open on a wrong attempt (cmpPvOpen). */
function cmpPVCard(n, o){
  o = o || {};
  let rods = ""; for(let i = 0; i < TENS(n); i++) rods += `<div class="cmp-rod" style="--i:${i}">${"<i></i>".repeat(10)}</div>`;
  let cubes = ""; for(let i = 0; i < ONES(n); i++) cubes += `<i class="cmp-cube" style="--i:${TENS(n) + i}"></i>`;
  const tag = o.button ? "button" : "div";
  const face = o.kid ? `<img class="cmp-pvc-face" src="assets/${o.kid.replace(/_point$/, "_face")}.${IMG_EXT}" alt="" draggable="false">` : "";
  return `<${tag} class="cmp-pvc ${o.cls || ""}" data-n="${n}">${face}
    <span class="cmp-pvc-tab">${cmpNum(n)}</span>
    <span class="cmp-pvc-body">
      <span class="cmp-pvc-col tens"><span class="cmp-pvc-head">दहाई</span><span class="cmp-pvc-big">${TENS(n)}</span><span class="cmp-pvc-in">${rods}</span></span>
      <span class="cmp-pvc-col ones"><span class="cmp-pvc-head">इकाई</span><span class="cmp-pvc-big">${ONES(n)}</span><span class="cmp-pvc-in"><span class="cmp-units">${cubes}</span></span></span>
    </span></${tag}>`;
}
const cmpPvNum = c => c.classList.contains("m-digits") ? cmpAll(c, ".cmp-pvc-big") : c.querySelector(".cmp-pvc-tab .cmp-num");
const cmpPvCol = (c, k) => c.querySelector(".cmp-pvc-col." + k);
/* a number card opens into its place-value table: the digits go up into the tab, the blocks pop into their columns */
/* user 2026-12-07 (G02 / G03): first the table appears on the card (a quick fade, nothing slides), then the blocks come
   in ONE BY ONE - rods first, then cubes - each with a «tuk», CMP_BLK_STEP apart. Returns how long that takes (ms), so
   the VO waits for the last block. */
const CMP_BLK_STEP = 110, CMP_BOX_MS = 380;
function cmpPvOpen(c){
  if(!c.classList.contains("m-digits")) return 0;
  const blks = [...cmpAll(c, ".cmp-rod"), ...cmpAll(c, ".cmp-cube")], step = cmpMs(CMP_BLK_STEP), box = cmpMs(CMP_BOX_MS);
  blks.forEach(b => b.classList.add("cmp-blk-wait"));
  c.classList.add("cmp-opening"); c.classList.remove("m-digits");
  blks.forEach((b, i)=> setTimeout(()=>{ if(!c.isConnected) return;
    b.classList.remove("cmp-blk-wait"); b.classList.add("cmp-blk-in");
    if(!c.dataset.quiet) try{ sfxCubePop(Math.min(i, 9), i === blks.length - 1); }catch(e){} }, box + i * step));
  const total = box + blks.length * step + cmpMs(220);
  setTimeout(()=>{ c.classList.remove("cmp-opening"); blks.forEach(b => b.classList.remove("cmp-blk-in")); }, total + 400);
  return total;
}
/* two cards side by side with the sign's place between them (tutorial). faces: Aaru / Pari on the cards' corners */
function cmpPVScene(d, o){
  o = o || {};
  const card = side => cmpPVCard(side.n, { kid: o.faces ? side.kid : null, cls: o.cardCls });
  return `<div class="cmp-pvscene ${o.cls || ""}"><div class="cmp-pvside l">${card(d.left)}</div><div class="cmp-pvslot"></div><div class="cmp-pvside r">${card(d.right)}</div></div>`;
}
/* FLIP: run change() (a layout switch) and let each element glide from where it was to where it is now */
function cmpFlip(els, change, ms){
  const sc = cmpScale(), before = els.map(e => e.getBoundingClientRect());
  change();
  const after = els.map(e => e.getBoundingClientRect());
  els.forEach((e, i)=>{ e.style.transition = "none";
    e.style.transform = `translate(${((before[i].left - after[i].left) / sc).toFixed(1)}px,${((before[i].top - after[i].top) / sc).toFixed(1)}px)`; });
  void document.body.offsetWidth;
  els.forEach((e, i)=>{ e.style.transition = `transform ${ms}ms cubic-bezier(.5,0,.2,1) ${i * 45}ms`; e.style.transform = ""; });
  setTimeout(()=> els.forEach(e =>{ e.style.transition = ""; }), ms + els.length * 45 + 80);
}
/* T01 -> T02 and T03 -> T04 run on with no Next (SME): the next slide is mounted at once, without the slide-in
   animation, and it opens on exactly the layout this one ended on */
function cmpAutoNext(T){
  if(!T.alive()) return;
  document.body.classList.add("cmp-seamless");
  completeSlide(true);
}
const CMP_HAND = `<span class="cmp-thand" aria-hidden="true"><img src="assets/nudge_hand_new.svg" alt="" draggable="false"></span>`;
const HAND_TIP = { x: 34.2, y: 15.8 };    /* the shell's nudge hand: fingertip inside its 86 x 108 box */

/* ---------------- round 4: trace the comparison sign (T02, T04) ----------------
   A dotted sign sits between the two cards. The child drags a finger along it and the ink follows the sign's own path
   (each finger point is projected onto it), so a wobbly finger still draws a clean sign; either end may be the start.
   Done = 90% of the path covered. A stroke that leaves the path, or a finger lifted before the end, is a wrong attempt:
   soft sound, the ink fades, and the hand shows the tracing again - over and over until the child tries again
   (SME: "on an incorrect response or inactivity, continuously show the hand tracing animation"). */
/* user 2026-12-04: the sign to trace is a hollow outline, like a kids' tracing worksheet - a wide channel in the sign's
   shape with a dotted border and a white inside. Wherever the finger goes the inside is coloured in, as if scratching
   the paint off (the ink is a mask over the violet fill, so the colour stays inside the outline). */
const TR_W = 20;                                   /* the channel's width, in the sign's 100-unit box (~46 px) */
let cmpTraceN = 0;
/* the outline of the polyline A-V-B thickened to TR_W: round ends, round outer corner, sharp inner corner */
function cmpTraceOutline(P){
  const h = TR_W / 2, [A, V, B] = P;
  const unit = (p, q)=>{ const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); return [dx / l, dy / l]; };
  const d1 = unit(A, V), d2 = unit(V, B), n1 = [-d1[1], d1[0]], n2 = [-d2[1], d2[0]];
  const si = (n1[0] * d2[0] + n1[1] * d2[1]) > 0 ? 1 : -1, so = -si;          // inner side: the offset leans into the next arm
  const off = (p, n, k)=> [p[0] + n[0] * h * k, p[1] + n[1] * h * k];
  const ang = v => Math.atan2(v[1], v[0]), TAU = Math.PI * 2, norm = x => ((x % TAU) + TAU) % TAU;
  const arc = (c, from, to, via)=>{ const a0 = ang(from), dl = norm(ang(to) - a0), dv = norm(ang(via) - a0);
    const sweep = dv < dl ? dl : dl - TAU, pts = [];
    for(let i = 1; i <= 12; i++){ const t = a0 + sweep * i / 12; pts.push([c[0] + Math.cos(t) * h, c[1] + Math.sin(t) * h]); }
    return pts; };
  const scale = (n, k)=> [n[0] * k, n[1] * k];
  /* inner corner: where the two inner offset lines cross */
  const p1 = off(A, n1, si), p2 = off(B, n2, si);
  const den = d1[0] * d2[1] - d1[1] * d2[0];
  const t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den;
  const I = [p1[0] + d1[0] * t, p1[1] + d1[1] * t];
  const pts = [off(A, n1, so), off(V, n1, so),
    ...arc(V, scale(n1, so), scale(n2, so), [scale(n1, so)[0] + scale(n2, so)[0], scale(n1, so)[1] + scale(n2, so)[1]]),
    off(B, n2, so),
    ...arc(B, scale(n2, so), scale(n2, si), d2),
    I, off(A, n1, si),
    ...arc(A, scale(n1, si), scale(n1, so), [-d1[0], -d1[1]])];
  return "M" + pts.map(p => p[0].toFixed(2) + " " + p[1].toFixed(2)).join(" L") + " Z";
}
function cmpTraceSVG(sym){
  const P = CMP_SIGN[sym], pts = P.map(p => p.join(",")).join(" "), o = cmpTraceOutline(P), id = "tr" + (++cmpTraceN);
  return `<svg class="cmp-sym cmp-trace" viewBox="0 0 100 100" data-s="${sym}" aria-label="${sym === ">" ? "से बड़ा" : "से छोटा"}">
    <defs>
      <clipPath id="${id}c"><path d="${o}"/></clipPath>
      <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5CB8FF"/><stop offset="1" stop-color="#1E90FF"/></linearGradient>
      <mask id="${id}m" maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140"><path class="tr-ink" d=""/></mask>
    </defs>
    <path class="tr-bed" d="${o}"/>
    <g clip-path="url(#${id}c)"><polyline class="tr-demo" points="${pts}" pathLength="100"/></g>
    <path class="tr-paint" d="${o}" fill="url(#${id}g)" mask="url(#${id}m)"/>
    <path class="tr-outline" d="${o}"/>
    <polyline class="cmp-base tr-base" points="${pts}" pathLength="100" transform="translate(0 4)"/>
    <polyline class="cmp-stroke tr-done" points="${pts}" pathLength="100"/>
    <circle class="tr-start" cx="${P[0][0]}" cy="${P[0][1]}" r="5"/>${cmpScissor(sym)}</svg>`;
}
function cmpTracer(T, slot, sym, on){
  const svg = slot.querySelector(".cmp-trace"), ink = svg.querySelector(".tr-ink"), line = svg.querySelector(".tr-demo");
  const hand = slot.querySelector(".cmp-thand");
  const P = CMP_SIGN[sym], seg = [[P[0], P[1]], [P[1], P[2]]];
  const len = seg.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1])), L = len[0] + len[1];
  const at = s =>{ let d = Math.max(0, Math.min(1, s)) * L;
    for(let k = 0; k < 2; k++){ if(d <= len[k] || k === 1){ const [a, b] = seg[k], t = Math.min(1, d / len[k]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; } d -= len[k]; } };
  const proj = (x, y)=>{ let best = { s: 0, d: 1e9 }, acc = 0;
    seg.forEach(([a, b], k)=>{ const vx = b[0] - a[0], vy = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy)));
      const dd = Math.hypot(x - (a[0] + vx * t), y - (a[1] + vy * t));
      if(dd < best.d) best = { s: (acc + t * len[k]) / L, d: dd };
      acc += len[k]; });
    return best; };
  /* SME round 5: a tighter margin - the finger must start on the channel (NEAR) and stay within it plus a little (LOST);
     the channel is TR_W = 20 wide, so 10 from the middle line is its own edge (was 30 / 40) */
  const N = 48, cov = new Array(N).fill(false), NEAR = 17, LOST = 22;      /* in the sign's 100-unit box (~2 px each) */
  /* SME round 6: around the point the finger may cut the corner - near the point it may stray further (LOST_V), a jump
     across the corner still counts, and a stroke that went from one end down both arms to the other end completes the
     whole sign, the untraced bit at the point included */
  const LOST_V = 34, nearV = s => Math.abs(s - .5) < .22;
  let active = false, drawing = false, done = false, last = 0, pid = null, wrongs = 0, tl = null, s0 = 0, viaV = false;
  /* ... and a stroke that went through the point and reached the far end completes the WHOLE sign (solid, with its point),
     even if the turn was cut a little (SME: the point stayed unfilled) */
  const farEnd = s => s0 < .5 ? s >= .95 : s <= .05;
  const local = e =>{ const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100]; };
  const mark = (s0, s1)=>{ const a = Math.min(s0, s1), b = Math.max(s0, s1);
    for(let i = Math.floor(a * N); i <= Math.min(N - 1, Math.floor(b * N)); i++) cov[i] = true; };
  const draw = ()=>{ let dstr = "", i = 0;
    while(i < N){ if(!cov[i]){ i++; continue; } let j = i; while(j + 1 < N && cov[j + 1]) j++;
      const s0 = i / N, s1 = (j + 1) / N, pts = [at(s0)]; if(s0 < .5 && s1 > .5) pts.push(P[1]); pts.push(at(s1));
      dstr += "M" + pts.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L") + " "; i = j + 1; }
    ink.setAttribute("d", dstr.trim()); };
  const covered = ()=> cov.filter(Boolean).length / N;
  const demoStop = ()=>{ if(tl){ tl.kill(); tl = null; } if(typeof gsap !== "undefined") gsap.set([hand, line], { opacity: 0 }); };
  /* the hand draws the sign: start of the top arm -> the point -> the end of the lower arm, a faint line behind it */
  const demo = (loop)=>{
    if(typeof gsap === "undefined" || done || !T.alive()) return;
    demoStop();
    const sc = cmpScale(), rs = slot.getBoundingClientRect(), rv = svg.getBoundingClientRect();
    const pt = ([x, y]) => ({ x: (rv.left - rs.left) / sc + x * rv.width / sc / 100 - HAND_TIP.x, y: (rv.top - rs.top) / sc + y * rv.height / sc / 100 - HAND_TIP.y });
    const a = pt(P[0]), v = pt(P[1]), b = pt(P[2]);
    tl = gsap.timeline({ repeat: loop ? -1 : 1, repeatDelay: .7, onComplete(){ tl = null; },
                         onRepeat(){ if(!T.alive() || done) demoStop(); } });
    tl.set(hand, { x: a.x, y: a.y, opacity: 0, scale: 1 }).set(line, { strokeDashoffset: 100, opacity: .9 })
      .to(hand, { opacity: 1, duration: .25 })
      .to(hand, { scale: .9, duration: .15 })
      .to(hand, { x: v.x, y: v.y, duration: .8, ease: "power1.inOut" })
      .to(line, { strokeDashoffset: 50, duration: .8, ease: "power1.inOut" }, "<")
      .to(hand, { x: b.x, y: b.y, duration: .8, ease: "power1.inOut" })
      .to(line, { strokeDashoffset: 0, duration: .8, ease: "power1.inOut" }, "<")
      .to(hand, { scale: 1, duration: .15 })
      .to([hand, line], { opacity: 0, duration: .35 }, "+=.25");
  };
  const finish = ()=>{
    if(done) return; done = true; drawing = false; active = false; demoStop();
    cov.fill(true); draw(); svg.classList.remove("drawing"); svg.classList.add("done");
    on.done(wrongs === 0);
  };
  const fail = ()=>{
    drawing = false; wrongs++; svg.classList.remove("drawing"); svg.classList.add("fade");
    setTimeout(()=>{ cov.fill(false); draw(); svg.classList.remove("fade"); }, 380);
    on.wrong(wrongs);
  };
  slot.addEventListener("pointerdown", e =>{
    if(!active || done) return;
    const [x, y] = local(e), p = proj(x, y);
    if(p.d > NEAR) return;                         // a touch away from the sign: nothing happens
    demoStop(); stopAudio();
    drawing = true; pid = e.pointerId; try{ slot.setPointerCapture(pid); }catch(_){}
    cov.fill(false); last = p.s; s0 = p.s; viaV = false; mark(p.s, p.s); draw(); svg.classList.add("drawing");
  });
  slot.addEventListener("pointermove", e =>{
    if(!drawing || e.pointerId !== pid) return;
    const [x, y] = local(e), p = proj(x, y);
    if(p.d > (nearV(p.s) ? LOST_V : LOST)){ fail(); return; }   // the finger left the sign
    const acrossV = (last - .5) * (p.s - .5) <= 0 && nearV(last) && nearV(p.s);
    if(Math.abs(p.s - last) < .2 || acrossV) mark(last, p.s);   // a jump along the path is not inked - except across the point
    if(Math.abs(p.s - .5) < .07 || acrossV || (s0 < .5 ? p.s > .5 : p.s < .5)) viaV = true;
    last = p.s; draw();
    if(covered() >= .9 || (viaV && farEnd(p.s) && covered() >= .55)) finish();
  });
  const up = e =>{ if(!drawing || (e && e.pointerId !== pid)) return; drawing = false;
    if(covered() >= .86 || (viaV && farEnd(last) && covered() >= .55)) finish(); else fail(); };
  slot.addEventListener("pointerup", up); slot.addEventListener("pointercancel", up);
  return {
    svg, demo, stop: demoStop,
    arm(){ active = true; holdTurn(false); demo(false);
      cmpIdle(T, null, ()=>{ if(active && !drawing && !done && !tl) demo(true); }); }
  };
}
/* the tracing step: «आइए, अब … चिह्न लगाते हैं।» (the dotted sign appears on «चिह्न») -> the hand shows it -> the child
   traces -> «शाबाश! चिह्न का मुँह …» -> 0.5 s -> «इसे हम पढ़ेंगे, …» (34, 26, the sign, each lit as it is read) -> Next */
/* user 2026-12-05 (their pick of three mock-ups, «V1 split row»): once the sign is traced the focus is on the two numbers -
   each place-value table slides out to its own edge of the screen (small, 60 %), the numbers grow and stand on either
   side of the sign in the middle: [table] 34 > 26 [table]. The new layout is set at once and every piece (both numbers,
   both tables, the sign) glides from where it was to where it is now (FLIP, 0.6 s): only translate and scale animate. */
const CMP_FOCUS = { k: .6, frame: 38, sign: 160, gap: 14 };   /* frame: the table's own padding + border (2 x 16 + 2 x 3) */
function cmpFocusNumbers(scene){
  const cards = cmpAll(scene, ".cmp-pvc"), svg = scene.querySelector(".cmp-trace");
  if(cards.length !== 2 || scene.classList.contains("cmp-focus")) return;
  const F = CMP_FOCUS, sc = cmpScale();
  const tabs = cards.map(c => c.querySelector(".cmp-pvc-tab")), bodies = cards.map(c => c.querySelector(".cmp-pvc-body"));
  const els = [...tabs, ...bodies, svg].filter(Boolean), finalScale = e => bodies.includes(e) ? F.k : 1;
  const before = els.map(e => e.getBoundingClientRect());
  const bw = bodies[0].offsetWidth, bh = bodies[0].offsetHeight;
  const cw = Math.floor((scene.clientWidth - parseFloat(getComputedStyle(scene).paddingLeft) - parseFloat(getComputedStyle(scene).paddingRight)
                         - F.sign - 2 * F.gap) / 2);
  cards.forEach(c =>{ c.style.setProperty("--bw", bw + "px"); c.style.setProperty("--bh", bh + "px"); c.style.setProperty("--cw", cw + "px"); });
  scene.classList.add("cmp-focus");
  const after = els.map(e => e.getBoundingClientRect());
  els.forEach((e, i)=>{
    const b = before[i], a = after[i], k = finalScale(e);
    const dx = (b.left - a.left) / sc, dy = (b.top - a.top) / sc, s0 = (b.width / a.width) * k;
    const keep = e.style.transformOrigin; e.style.transformOrigin = "0 0";
    const anim = e.animate([{ translate: `${dx.toFixed(1)}px ${dy.toFixed(1)}px`, scale: String(s0) }, { translate: "0px 0px", scale: String(k) }],
                           { duration: cmpMs(600), easing: "cubic-bezier(.5,0,.2,1)" });
    anim.onfinish = anim.oncancel = ()=>{ if(!bodies.includes(e)) e.style.transformOrigin = keep; };
  });
}
function cmpTracePhase(T, slide, root, sym){
  const A = slide.audio, slot = root.querySelector(".cmp-pvslot");
  const [cl, cr] = cmpAll(root, ".cmp-pvc"), big = +cl.dataset.n > +cr.dataset.n ? cl : cr;
  slot.innerHTML = cmpTraceSVG(sym) + CMP_HAND;
  let stage = "intro", first = true;
  const readCues = [ { at: { w: 2, after: "पढ़ेंगे" }, fn(){ cmpPop(cmpPvTab(cl)); } },
                     { at: { w: 4, after: "पढ़ेंगे" }, fn(){ cmpPop(cmpPvTab(cr)); } },
                     { at: { w: 5, after: "पढ़ेंगे" }, fn(){ cmpFlash(tr.svg); } } ];
  const tr = cmpTracer(T, slot, sym, {
    done(firstTry){
      first = firstTry; stage = "praise"; cmpIdleStop(); holdTurn(true);
      sfxCorrect(); setSwMood("happy"); cmpFlash(tr.svg); cmpSignal(slide, firstTry);
      T.after(cmpMs(250), ()=> cmpFocusNumbers(root));
      T.after(cmpMs(800), ()=> cmpSay(T, A.trace_correct, ()=> T.after(cmpMs(500), ()=>{
        tr.svg.classList.remove("cmp-open-on");
        cmpSay(T, A.read, ()=>{ stage = "end"; setSwMood("point"); cmpSolved(T, first); }, readCues);
      }), [ { at: "मुँह", fn(){ cmpMouthOn(tr.svg); } }, { at: "बड़ी संख्या", fn(){ cmpPop(cmpPvTab(big)); } } ]));
    },
    wrong(){ cmpWrongSignal(slide); sfxWrongSoft(); setSwMood("tryagain");
      T.after(cmpMs(550), ()=>{ setSwMood("point"); tr.demo(true); }); }
  });
  setSwMood("talk"); holdTurn(true);
  cmpSay(T, A.trace, ()=>{ stage = "trace"; setSwMood("point"); tr.arm(); },
    [ { at: "चिह्न", fn(){ slot.classList.add("on"); } } ]);
  return { replay(){ if(stage === "trace") cmpSay(T, A.trace, null); else if(stage === "end") cmpSay(T, A.read, null, readCues); } };
}

/* SME round 5 (T01 «एक बंडल में दस ब्लॉक्स हैं»): the first rod comes apart into its ten yellow blocks, which stand
   apart in a row across the card and are counted 1-10 (the existing count: each block lights with its number); once
   counted they close up into the green rod again, which glows. The rest of the card dims meanwhile. */
function cmpSplitRod(T, scene, rod, id, at){
  if(!rod) return;
  const card = rod.closest(".cmp-pvc"), sc = cmpScale(), rs = scene.getBoundingClientRect(), rc = card.getBoundingClientRect();
  const box = r => ({ x: (r.left - rs.left) / sc, y: (r.top - rs.top) / sc, w: r.width / sc, h: r.height / sc });
  const B = cmpAll(rod, "i").map(i => box(i.getBoundingClientRect())), R = box(rod.getBoundingClientRect()), C = box(rc);
  const S = 24, G = 5, rowW = 10 * S + 9 * G, x0 = C.x + (C.w - rowW) / 2, y0 = R.y + R.h / 2 - S / 2;
  const lay = cmpEl(`<div class="cmp-splitlay">${B.map((b, i)=> `<i class="cmp-scube" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px"><b>${i + 1}</b></i>`).join("")}</div>`);
  const cubes = cmpAll(lay, ".cmp-scube");
  const move = (to, ms)=> cubes.forEach((c, i)=>{ const t = to(i);
    c.animate([{ left: c.style.left, top: c.style.top, width: c.style.width, height: c.style.height }, { left: t.x + "px", top: t.y + "px", width: t.w + "px", height: t.h + "px" }],
              { duration: ms, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" });
    Object.assign(c.style, { left: t.x + "px", top: t.y + "px", width: t.w + "px", height: t.h + "px" }); });
  const total = cmpLineMs(id) * CMP_RATE, per = Math.max(170, Math.min(320, (total * .62 - 750) / 10));
  at(80, ()=>{ scene.appendChild(lay); card.classList.add("cmp-splitting"); rod.classList.add("cmp-split-src");
    requestAnimationFrame(()=> move(i => ({ x: x0 + i * (S + G), y: y0, w: S, h: S }), cmpMs(520))); });
  cubes.forEach((c, i)=> at(750 + i * per, ()=> c.classList.add("on")));
  const back = 750 + 10 * per + 250;
  at(back, ()=> move(i => B[i], cmpMs(480)));
  at(back + 520, ()=>{ lay.remove(); rod.classList.remove("cmp-split-src"); card.classList.remove("cmp-splitting"); cmpFlash(rod); });
}

/* part 1 of T01: Aaru (34) and Pari (26) with their block trays. Each child's face sits where the number goes; on each
   child's line the blocks sort themselves into a दहाई / इकाई table, on «पास» the face gives way to the number card, the
   tens digit comes on «तीन दहाई» (green, with the rods), the ones digit on «चार इकाई» (yellow, with the cubes), and on
   the number («चौंतीस») the whole number card pops. Faces pop (no glow) as the children are named. */
function cmpStoryPart(T, root, S, done){
  const [cl, cr] = cmpAll(root, ".cmp-pvc"), face = c => c.querySelector(".cmp-pvc-face");
  cmpAll(root, ".cmp-pvc-tab .cmp-dg").forEach(e => e.classList.add("cmp-hid"));
  [cl, cr].forEach(c => c.classList.add("cmp-hidden", "has-face", "tab-wait"));
  /* the face leaves first, then the (still empty) number card pops in where it was - never both at once */
  const faceToNumber = c =>{ c.classList.remove("has-face"); T.after(cmpMs(280), ()=> c.classList.remove("tab-wait")); };
  const toTable = c => cmpFlip(cmpAll(c, ".cmp-rod, .cmp-cube"), ()=> c.classList.remove("m-tray"), 800);
  const digit = (c, k)=>{ const e = c.querySelector(".cmp-pvc-tab .cmp-dg." + k); e.classList.remove("cmp-hid"); cmpRe(e, "cmp-dg-pop"); };
  /* "आरू के पास तीन दहाई और चार इकाई, यानी चौंतीस ब्लॉक्स हैं।" — face → number card on word 2, digits on 3 and 6, the number on 9 */
  const kidCues = c => [ { at: { w: 2 }, fn(){ faceToNumber(c); } },
                         { at: { w: 3 }, fn(){ digit(c, "t"); cmpPlace(c, "t"); } },
                         { at: { w: 6 }, fn(){ digit(c, "o"); cmpPlace(c, "o"); } },
                         { at: { w: 9 }, fn(){ cmpPop(cmpPvTab(c)); } } ];
  cmpSeq(T, [
    /* SME round 6: «आरू और परी ब्लॉक्स से खेल रहे हैं।» - Aaru's face, tray and blocks come in on «आरू», then Pari's on «परी» */
    { id: S[0], cues: [ { at: { w: 0 }, fn(){ cmpCardIn(cl, 0); } }, { at: { w: 2 }, fn(){ cmpCardIn(cr, 1); } } ] },
    { id: S[1], cues: [ { at: "किसके", fn(){ cmpFacePop(face(cl)); } }, { at: "ज़्यादा", fn(){ cmpFacePop(face(cr)); } } ] },
    { id: S[2], before(at){ cmpSplitRod(T, root, cl.querySelector(".cmp-rod"), S[2], at); } },
    { id: S[3], cues: kidCues(cl), before(){ toTable(cl); } },
    { id: S[4], cues: kidCues(cr), before(){ toTable(cr); } }
  ], done);
}
/* a card (face / tray / table and its blocks) comes in: it rises and grows from 90 %, with the bloop */
function cmpCardIn(c, i){ if(!c.classList.contains("cmp-hidden")) return; c.classList.remove("cmp-hidden"); cmpRe(c, "cmp-cardin"); cmpBloop(i, i === 1);
  setTimeout(()=> c.classList.remove("cmp-cardin"), 700); }   /* dropped once done, so a later highlight never re-runs it */
/* part 2 of T01: compare 34 and 26, tens first - the tens digits turn green with their rods and stay lit through the
   comparison; the numbers pop as they are named */
function cmpTensPart(T, root, S, done){
  const [cl, cr] = cmpAll(root, ".cmp-pvc"), big = +cl.dataset.n > +cr.dataset.n ? cl : cr, small = big === cl ? cr : cl;
  const extraRods = ()=> cmpAll(big, ".cmp-rod").slice(cmpAll(small, ".cmp-rod").length);
  cmpSeq(T, [
    { id: S[0], cues: [ { at: "दोनों", fn(){ cmpPop([cmpPvTab(cl), cmpPvTab(cr)]); } } ] },                       // "आइए, दोनों संख्याओं की तुलना…"
    { id: S[1], before(){ [cl, cr].forEach(c => cmpPvCol(c, "ones").classList.add("cmp-dim")); },
      cues: [ { at: "दहाइयाँ", fn(){ cmpFlash([cmpPvCol(cl, "tens"), cmpPvCol(cr, "tens")]); cmpDigit([cmpPvDg(cl, "t"), cmpPvDg(cr, "t")], 0); } } ] },   // "पहले दहाइयाँ देखिए।"
    { id: S[2], cues: [ { at: { w: 0 }, fn(){ cmpFlash(cmpAll(big, ".cmp-rod")); cmpRe(cmpPvDg(big, "t"), "cmp-dg-pop"); } },       // "तीन दहाइयाँ,"
                        { at: { w: 2 }, fn(){ cmpFlash(cmpAll(small, ".cmp-rod")); cmpRe(cmpPvDg(small, "t"), "cmp-dg-pop"); } },   // "दो दहाइयों से"
                        { at: "ज़्यादा", fn(){ cmpFlash(extraRods()); } } ] },
    { id: S[3], before(){ cmpClear(root, "cmp-dim"); cmpDigitOff(root); },
      cues: [ { at: { w: 2 }, fn(){ cmpPop(cmpPvTab(cl)); } }, { at: { w: 4 }, fn(){ cmpPop(cmpPvTab(cr)); } } ] }    // "संख्या चौंतीस, संख्या छब्बीस"
  ], done);
}
/* part 1 of T02: tens equal (34 vs 38), so look at the ones - the tens digits green with the rods, then the ones digits
   yellow with the cubes (lit through the ones comparison); the numbers pop as they are named */
function cmpOnesPart(T, root, S, done){
  const [cl, cr] = cmpAll(root, ".cmp-pvc"), big = +cl.dataset.n > +cr.dataset.n ? cl : cr, small = big === cl ? cr : cl;
  [cl, cr].forEach(c => c.classList.add("cmp-hidden"));
  cmpSeq(T, [
    /* SME round 6: «आइए, अब चौंतीस और अड़तीस की तुलना करते हैं।» - 34 with its table and blocks comes in on «चौंतीस», 38 on «अड़तीस» */
    { id: S[0], cues: [ { at: { w: 2 }, fn(){ cmpCardIn(cl, 0); } }, { at: { w: 4 }, fn(){ cmpCardIn(cr, 1); } } ] },
    { id: S[1], cues: [ { at: "तीन-तीन", fn(){ cmpPlace([cl, cr], "t"); } } ] },
    { id: S[2], cues: [ { at: "दहाइयाँ", fn(){ cmpPlace([cl, cr], "t"); } },
                        { at: "इकाइयाँ", fn(){ [cl, cr].forEach(c => cmpPvCol(c, "tens").classList.add("cmp-dim"));
                                                cmpFlash(cmpAll(root, ".cmp-pvc-col.ones")); cmpDigit([cmpPvDg(cl, "o"), cmpPvDg(cr, "o")], 0); } } ] },
    { id: S[3], cues: [ { at: { w: 0 }, fn(){ cmpFlash(cmpAll(small, ".cmp-cube")); cmpRe(cmpPvDg(small, "o"), "cmp-dg-pop"); } },  // "चार इकाइयाँ,"
                        { at: { w: 2 }, fn(){ cmpFlash(cmpAll(big, ".cmp-cube")); cmpRe(cmpPvDg(big, "o"), "cmp-dg-pop"); } },      // "आठ इकाइयों से"
                        { at: "कम", fn(){ cmpFlash(cmpAll(small, ".cmp-cube")); } } ] },
    { id: S[4], cues: [ { at: 0, fn(){ cmpClear(root, "cmp-dim"); cmpDigitOff(root); } },
                        { at: { w: 2 }, fn(){ cmpPop(cmpPvTab(cl)); } }, { at: { w: 4 }, fn(){ cmpPop(cmpPvTab(cr)); } } ] }
  ], done);
}

/* =====================================================================================
   TUTORIAL (SME round 4)
   ===================================================================================== */
Object.assign(SlideModules, {

  /* SME round 5: T01 + T02 are ONE continuous teaching sequence (the story, tens first, the > traced) and T03 + T04
     are one too (ones next, the < traced) - the same scene carries on, no slide change in between. */
  CMP_TEACH_TENS: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data, A = slide.audio;
      cmpTutFrame(host, T); state.ownsAudio = true; cmpNavOff();
      const root = cmpEl(cmpPVScene(d, { faces: true, cardCls: "m-tray", cls: "cmp-t01" }));
      host.appendChild(root);
      let phase = null;
      setSwMood("talk");
      cmpStoryPart(T, root, A.steps, ()=>{ setSwMood("point");
        T.after(cmpMs(700), ()=>{ cmpPrompt(d.prompt2_hi); setSwMood("talk");
          cmpTensPart(T, root, A.steps2, ()=>{ phase = cmpTracePhase(T, slide, root, d.symbol); }); }); });
      state.replayAudio = ()=>{ if(phase) phase.replay(); };
    }
  },
  CMP_TEACH_ONES: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data, A = slide.audio;
      cmpTutFrame(host, T); state.ownsAudio = true; cmpNavOff();
      const root = cmpEl(cmpPVScene(d));
      host.appendChild(root);
      let phase = null;
      setSwMood("talk");
      cmpOnesPart(T, root, A.steps, ()=>{ setSwMood("point");
        T.after(cmpMs(700), ()=>{ cmpPrompt(d.prompt2_hi); phase = cmpTracePhase(T, slide, root, d.symbol); }); });
      state.replayAudio = ()=>{ if(phase) phase.replay(); };
    }
  },

/* =====================================================================================
   GUIDED / PRACTICE
   ===================================================================================== */

  /* G01-G03 — pick the bigger (data.want "big") / smaller ("small") number. data.style: "blocks" = place-value cards with
     their blocks; "digits" = number cards whose tables open on WA1. Two wrong attempts (SME round 4):
     WA1 = a look at the columns; WA2 = the explanation, each part lit as it is said, and only when the line has ended
     is the wrong card disabled and the hand shown on the right one. */
  CMP_TAP_BIGGER: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data, A = slide.audio;
      cmpPlain(T, slide); state.ownsAudio = true;
      const digits = d.style === "digits";
      const root = cmpEl(`<div class="cmp-panel cmp-tap">${d.cards.map(n => cmpPVCard(n, { button: true, cls: "cmp-tcard" + (digits ? " m-digits" : "") })).join("")}</div>`);
      host.appendChild(root);
      const cards = cmpAll(root, ".cmp-tcard");
      const wantN = d.want === "small" ? Math.min(...d.cards) : Math.max(...d.cards);
      const right = cards.find(c => +c.dataset.n === wantN), wrong = cards.find(c => c !== right);
      const rungs = A.ladder || [], shows = d.ladder || [];
      let active = false, wrongs = 0, solved = false, revealed = false;
      cards.forEach(c => c.classList.add("cmp-pre"));
      const ghost = ()=>{ if(placeNudge(right)) T.after(2600, ()=>{ if(!revealed && !solved) stopNudge(); }); };
      const idleFn = (n)=>{
        if(!active) return;
        if(d.ghost_hand_first_idle && n === 1 && wrongs === 0){ ghost(); return; }
        if(revealed){ cmpIdlePulse([right]); placeNudge(right, true); } else cmpReask(T, A.prompt, cards.filter(c => !c.classList.contains("cmp-off")));
      };
      const arm = ()=>{ active = true; holdTurn(false); cmpIdle(T, null, idleFn); };
      /* both tables open together (their blocks tick in side by side; one «tuk» per step); the line waits for them */
      let pre = 0;
      const open = ()=>{ const n = cards.map(c => cmpAll(c, ".cmp-rod, .cmp-cube").length), loud = n[0] >= n[1] ? 0 : 1;
        cards.forEach((c, i)=>{ if(i !== loud) c.dataset.quiet = "1"; pre = Math.max(pre, cmpPvOpen(c)); }); };
      /* what a wrong attempt shows, as cues on its VO line. SME round 5: the tens (or ones) digits of both numbers turn
         green (yellow) and get a little bigger, together with their rods (cubes); WA1 keeps them lit until the child taps
         again; WA2 lights each part as it is said, and a whole number is its number card popping */
      const show = (what)=>{
        if(what === "tens_cols") return [ { at: "दहाइयाँ", fn(){ cmpPlace(cards, "t", true); } } ];
        if(what === "open_tens_cols"){ open(); return [ { at: "दहाइयाँ", fn(){ cmpPlace(cards, "t", true); } } ]; }
        if(what === "open_tens_then_ones"){ open(); return [ { at: "दहाइयाँ", fn(){ cmpPlace(cards, "t"); } },
                                                              { at: "अब इकाइयाँ", fn(){ cmpPlace(cards, "o", true); } } ]; }
        if(what === "explain_tens" || what === "explain_ones"){
          /* "बयालीस में चार दहाइयाँ हैं और पैंतीस में तीन दहाइयाँ हैं। इसलिए बयालीस, पैंतीस से बड़ी है।" (right card named first) */
          open(); const k = what === "explain_tens" ? "t" : "o";
          return [ { at: { w: 0 }, fn(){ cmpPop(cmpPvTab(right)); } }, { at: { w: 2 }, fn(){ cmpPlace(right, k); } },
                   { at: { w: 6 }, fn(){ cmpPop(cmpPvTab(wrong)); } }, { at: { w: 8 }, fn(){ cmpPlace(wrong, k); } },
                   { at: { w: 1, after: "इसलिए" }, fn(){ cmpPop(cmpPvTab(right)); } },
                   { at: { w: 2, after: "इसलिए" }, fn(){ cmpPop(cmpPvTab(wrong)); } } ];
        }
        return [];
      };
      cards.forEach(c => c.addEventListener("click", ()=>{
        if(!active || solved || c.classList.contains("cmp-off")) return;
        cmpHoldOff(root);                                    // what WA1 kept lit goes off at the child's next tap
        if(c === right){
          solved = true; active = false; cmpIdleStop(); stopNudge(); stopAudio(); cmpClear(root, "cmp-pulse"); holdTurn(true);
          cmpGood(c, true); cmpSignal(slide, wrongs === 0); cmpAnswered(slide, true, wrongs + 1, wantN);
          if(revealed){ T.after(cmpMs(900), ()=> cmpSolved(T, false)); return; }   // after the shown answer: no VO (the shell's rule)
          cmpSay(T, A.correct, ()=> cmpSolved(T, wrongs === 0));
          return;
        }
        const k = wrongs++; cmpWrongSignal(slide); cmpAnswered(slide, false, wrongs, +c.dataset.n);
        cmpBad(c); holdTurn(true); active = false; stopNudge();
        const rung = Math.min(k, rungs.length - 1), last = rung === rungs.length - 1;
        T.after(450, ()=>{ setSwMood("hint"); pre = 0; const cues = show(shows[rung]);
          T.after(pre, ()=> cmpSay(T, rungs[rung], ()=>{
            setSwMood("point");
            if(last && !revealed){   // only now, the line over: the wrong card is disabled and the hand points at the right one
              revealed = true; wrong.classList.add("cmp-off");
              GameBus.emit("answer_revealed", { slide_id: slide.id, phase: slide.phase, attempts: wrongs });
              T.after(250, ()=>{ if(!solved) placeNudge(right); });
            }
            arm(); }, cues)); });
      }));
      setSwMood("talk"); holdTurn(true);
      /* the cards pop in one by one, each with the repo's bloop; the question is asked once the last has landed */
      root.classList.add("cmp-entering");
      T.after(cmpMs(200), ()=> cmpOptsIn(T, cards, ()=>{
        cmpSay(T, A.prompt, ()=>{ cards.forEach(c => c.classList.remove("cmp-pre")); setSwMood("point"); arm(); }); }));
      state.replayAudio = ()=>{ if(active) cmpSay(T, A.prompt, ()=>{}); };
    }
  },

  /* G04-G06 — put the right sign between two numbers (tap OR drag a sign card). SME round 4:
     WA1: the tens digits light up, then both signs' open sides, equally (no answer given away) - «चिह्न का मुँह…».
     WA2: the tens digits again and the explanation; when it has ended the wrong sign is disabled and the hand points
     at the right one. Right: the sign moves into the box, the other sign card leaves the screen; no tick. */
  CMP_SYMBOL_FILL: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data, A = slide.audio;
      cmpPlain(T, slide); state.ownsAudio = true;
      const root = cmpEl(`<div class="cmp-panel cmp-symfill">
        <div class="cmp-expr"><span class="cmp-xnum l">${cmpNum(d.left)}</span><span class="cmp-blank"><span class="q">?</span></span><span class="cmp-xnum r">${cmpNum(d.right)}</span></div>
        <div class="cmp-symbtns">
          <button class="cmp-symbtn" data-s="<">${cmpSym("<")}</button>
          <button class="cmp-symbtn" data-s=">">${cmpSym(">")}</button>
        </div></div>`);
      host.appendChild(root);
      const blank = root.querySelector(".cmp-blank"), btns = cmpAll(root, ".cmp-symbtn");
      const rightBtn = btns.find(b => b.dataset.s === d.correct), wrongBtn = btns.find(b => b !== rightBtn);
      const bigEl = root.querySelector(d.left > d.right ? ".cmp-xnum.l" : ".cmp-xnum.r");
      const tensDg = ()=> cmpAll(root, ".cmp-xnum .cmp-dg.t");
      let active = false, wrongs = 0, solved = false, busy = false, revealed = false;
      root.classList.add("cmp-pre");
      const arm = ()=>{ active = true; busy = false; holdTurn(false);
        cmpIdle(T, null, ()=>{ if(!active || busy) return; if(revealed){ cmpIdlePulse([rightBtn]); placeNudge(rightBtn, true); } else cmpReask(T, A.prompt, btns); }); };
      /* fly a copy of the card's sign into the box */
      const flyIn = (btn, cb)=>{
        const sc = cmpScale(), rb = btn.getBoundingClientRect(), rz = blank.getBoundingClientRect();
        const fly = cmpEl(`<span class="cmp-fly">${cmpSym(btn.dataset.s)}</span>`);
        blank.appendChild(fly);
        fly.style.transform = `translate(${(rb.left + rb.width / 2 - rz.left - rz.width / 2) / sc}px, ${(rb.top + rb.height / 2 - rz.top - rz.height / 2) / sc}px) scale(.9)`;
        void fly.offsetWidth; fly.classList.add("go"); fly.style.transform = "";
        btn.classList.add("cmp-used");
        T.after(520, ()=> cb(fly));
      };
      const place = (btn)=>{
        if(!active || busy || solved || btn.classList.contains("cmp-off")) return;
        busy = true; cmpIdleStop(); stopNudge(); stopAudio(); holdTurn(true);
        const ok = btn === rightBtn;
        cmpAnswered(slide, ok, wrongs + 1, btn.dataset.s);
        flyIn(btn, (fly)=>{
          if(ok){
            solved = true; active = false; blank.classList.add("filled");
            cmpGood(root.querySelector(".cmp-expr"), true); cmpSignal(slide, wrongs === 0);
            btns.forEach(b => b.classList.add("cmp-gone"));                  // both sign cards leave; only the sum stays
            T.after(450, ()=> root.classList.add("cmp-solved"));
            if(revealed){ T.after(cmpMs(900), ()=> cmpSolved(T, false)); return; }
            /* "शाबाश! छिहत्तर, सड़सठ से बड़ी…": each part lights as it is read */
            cmpSay(T, A.correct, ()=> cmpSolved(T, wrongs === 0), [
              { at: { w: 1 }, fn(){ cmpPop(root.querySelector(".cmp-xnum.l")); } },
              { at: { w: 2 }, fn(){ cmpPop(root.querySelector(".cmp-xnum.r")); } },
              { at: { w: 3 }, fn(){ cmpFlash(blank.querySelector(".cmp-sym")); } } ]);
            return;
          }
          const k = wrongs++; cmpWrongSignal(slide);
          sfxWrongSoft(); setSwMood("tryagain"); cmpWiggle(fly);
          T.after(500, ()=> setSwMood("hint"));
          T.after(650, ()=>{ fly.classList.add("back"); btn.classList.remove("cmp-used"); T.after(380, ()=> fly.remove()); });
          if(k === 0){
            /* WA1 "चिह्न का खुला हुआ मुँह बड़ी संख्या की ओर होता है।" */
            T.after(800, ()=> cmpSay(T, A.wa1, ()=>{ cmpClear(root, "cmp-open-on"); setSwMood("point"); arm(); }, [
              { at: 0, fn(){ cmpDigit(tensDg(), 2000); } },
              { at: "मुँह", fn(){ cmpMouthOn(btns.map(b => b.querySelector(".cmp-sym"))); } } ]));
          } else {
            /* WA2 "छिहत्तर, सड़सठ से बड़ी है। इसलिए चिह्न का खुला हुआ मुँह छिहत्तर की ओर होगा।" (the big number = the word after «मुँह») */
            T.after(800, ()=> cmpSay(T, A.wa2, ()=>{
              cmpClear(root, "cmp-open-on"); setSwMood("point");
              if(!revealed){ revealed = true; wrongBtn.classList.add("cmp-off");
                GameBus.emit("answer_revealed", { slide_id: slide.id, phase: slide.phase, attempts: wrongs });
                T.after(250, ()=>{ if(!solved) placeNudge(rightBtn); }); }
              arm(); }, [
              { at: 0, fn(){ cmpDigit(tensDg(), 2000); } },
              { at: { w: 0 }, fn(){ cmpPop(root.querySelector(".cmp-xnum.l")); } },
              { at: { w: 1 }, fn(){ cmpPop(root.querySelector(".cmp-xnum.r")); } },
              { at: "मुँह", fn(){ cmpMouthOn(rightBtn.querySelector(".cmp-sym")); } },
              { at: { w: 1, after: "मुँह" }, fn(){ cmpPop(bigEl); } } ]));
          }
        });
      };
      /* tap a card, or drag it onto the box */
      btns.forEach(btn => {
        let sx = 0, sy = 0, drag = false, down = false;
        btn.addEventListener("pointerdown", (e)=>{ if(!active || busy || btn.classList.contains("cmp-off")) return; down = true; drag = false; sx = e.clientX; sy = e.clientY; btn.setPointerCapture(e.pointerId); btn.classList.add("pressed"); });
        btn.addEventListener("pointermove", (e)=>{ if(!down) return;
          const sc = cmpScale(), dx = (e.clientX - sx) / sc, dy = (e.clientY - sy) / sc;
          if(!drag && Math.hypot(dx, dy) > 10) drag = true;
          if(drag){ btn.style.transform = `translate(${dx}px,${dy}px) scale(1.06)`; btn.classList.add("dragging"); } });
        btn.addEventListener("pointerup", (e)=>{ if(!down) return; down = false;
          btn.style.transform = ""; btn.classList.remove("dragging", "pressed");
          if(!drag){ place(btn); return; }
          const r = blank.getBoundingClientRect();
          if(e.clientX > r.left - 30 && e.clientX < r.right + 30 && e.clientY > r.top - 30 && e.clientY < r.bottom + 30) place(btn); });
        btn.addEventListener("pointercancel", ()=>{ down = false; btn.style.transform = ""; btn.classList.remove("dragging", "pressed"); });
      });
      /* the question is on screen from the start; the two sign cards come in one by one as the VO says «चुनिए» */
      const showBtns = ()=> btns.forEach((b, i)=> T.after(cmpMs(i * 260), ()=>{ b.classList.add("cmp-btn-in"); cmpBloop(i, i === btns.length - 1); }));
      setSwMood("talk"); holdTurn(true);
      cmpSay(T, A.prompt, ()=>{ btns.forEach(b => b.classList.add("cmp-btn-in")); root.classList.remove("cmp-pre"); setSwMood("point"); arm(); },
        [ { at: "चुनिए", fn: showBtns } ]);
      state.replayAudio = ()=>{ if(active && !busy) cmpSay(T, A.prompt, ()=>{}); };
    }
  },

  /* P01 / P02 — pick the number that fits the sentence ("__ < 41", "49 < __"). SME round 4: three wrong attempts -
     WA1 «फिर से कोशिश कीजिए» and WA2 (a tens hint) with every tens digit lit; WA3 the explanation with only the two
     numbers that matter lit, then the hand on the answer. Right: the card flies into the gap, the other cards leave,
     the finished sentence grows. */
  CMP_REF_PICK: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data, A = slide.audio;
      cmpPlain(T, slide); state.ownsAudio = true;
      const refHTML = `<span class="cmp-ref-num">${cmpNum(d.ref)}</span>`;
      const blankHTML = `<span class="cmp-ref-blank"></span>`;
      const root = cmpEl(`<div class="cmp-panel cmp-refpick">
        <div class="cmp-ref">${d.relation === "less" ? blankHTML + cmpSym("<", "ref") + refHTML : refHTML + cmpSym("<", "ref") + blankHTML}</div>
        <div class="cmp-opts">${d.options.map(n => `<button class="cmp-opt" data-n="${n}">${cmpNum(n)}</button>`).join("")}</div></div>`);
      host.appendChild(root);
      const opts = cmpAll(root, ".cmp-opt"), ref = root.querySelector(".cmp-ref-num"), blank = root.querySelector(".cmp-ref-blank");
      const right = opts.find(o => +o.dataset.n === d.answer);
      const elOf = n => n === d.ref ? ref : opts.find(o => +o.dataset.n === n);
      const allTens = ()=> [ref.querySelector(".t")].concat(opts.filter(o => !o.classList.contains("cmp-off")).map(o => o.querySelector(".t")));
      let active = false, wrongs = 0, solved = false, revealed = false;
      root.classList.add("cmp-pre");
      const arm = ()=>{ active = true; holdTurn(false); cmpIdle(T, null, ()=>{ if(!active) return; if(revealed){ cmpIdlePulse([right]); placeNudge(right, true); } else cmpReask(T, A.prompt, opts.filter(o => !o.classList.contains("cmp-off"))); }); };
      const fill = (cb)=>{   // the right card flies into the gap
        const sc = cmpScale(), ro = right.getBoundingClientRect(), rb = blank.getBoundingClientRect();
        const fly = cmpEl(`<span class="cmp-ref-fly">${cmpNum(d.answer)}</span>`); blank.appendChild(fly);
        fly.style.transform = `translate(${((ro.left + ro.width / 2) - (rb.left + rb.width / 2)) / sc}px,${((ro.top + ro.height / 2) - (rb.top + rb.height / 2)) / sc}px)`;
        right.classList.add("cmp-flown"); void fly.offsetWidth; fly.classList.add("go"); fly.style.transform = "";
        T.after(560, ()=>{ fly.remove(); blank.innerHTML = cmpNum(d.answer); blank.classList.add("filled");
          root.classList.add("cmp-solved"); cb(); });
      };
      opts.forEach(o => o.addEventListener("click", ()=>{
        if(!active || solved || o.classList.contains("cmp-off")) return;
        cmpDigitOff(root);                                   // the tens digits a wrong attempt lit stay lit until this tap
        if(o === right){
          solved = true; active = false; cmpIdleStop(); stopNudge(); stopAudio(); cmpClear(root, "cmp-pulse"); holdTurn(true);
          sfxCorrect(); setSwMood("happy"); cmpSignal(slide, wrongs === 0); cmpAnswered(slide, true, wrongs + 1, d.answer);
          opts.forEach(x =>{ if(x !== right) x.classList.add("cmp-gone"); });
          fill(()=>{
            if(revealed){ T.after(cmpMs(700), ()=> cmpSolved(T, false)); return; }
            cmpSay(T, A.correct, ()=> cmpSolved(T, wrongs === 0));
          });
          return;
        }
        const k = wrongs++; cmpWrongSignal(slide); cmpAnswered(slide, false, wrongs, +o.dataset.n); cmpBad(o); holdTurn(true);
        active = false; stopNudge();
        if(k === 0){
          /* SME round 5: every option's tens digit and the sentence's tens digit turn green (a little bigger) and STAY so
             after the line, until the child taps again */
          T.after(450, ()=>{ setSwMood("hint"); cmpSay(T, A.wa1, ()=>{ setSwMood("point"); arm(); }, [ { at: 0, fn(){ cmpDigit(allTens(), 0); } } ]); });
        } else if(k === 1){   // "इकतालीस में चार दहाइयाँ हैं। ध्यान से देखिए, किस संख्या में चार से कम दहाइयाँ हैं?"
          T.after(450, ()=>{ setSwMood("hint"); cmpSay(T, A.wa2, ()=>{ setSwMood("point"); arm(); }, [
            { at: 0, fn(){ cmpDigit(allTens(), 0); } },
            { at: { w: 0 }, fn(){ cmpPop(ref); } },
            { at: { w: 2 }, fn(){ cmpRe(ref.querySelector(".t"), "cmp-dg-pop"); } },
            { at: "किस संख्या", fn(){ cmpDigit(allTens(), 0); } } ]); });
        } else {              // "उनतालीस में तीन दहाइयाँ हैं। इसलिए उनतालीस, इकतालीस से छोटी है।" — then the hand
          revealed = true;
          opts.forEach(x => { if(x !== right) x.classList.add("cmp-off"); });
          GameBus.emit("answer_revealed", { slide_id: slide.id, phase: slide.phase, attempts: wrongs });
          const named = d.wa3_order || [d.answer, d.answer, d.ref];
          T.after(450, ()=>{ setSwMood("hint"); cmpSay(T, A.wa3, ()=>{ setSwMood("point"); T.after(250, ()=>{ if(!solved) placeNudge(right); }); arm(); }, [
            { at: 0, fn(){ cmpDigit([ref.querySelector(".t"), right.querySelector(".t")], 0); } },
            { at: { w: 0 }, fn(){ cmpPop(elOf(named[0])); } },
            { at: { w: 1, after: "इसलिए" }, fn(){ cmpPop(elOf(named[1])); } },
            { at: { w: 2, after: "इसलिए" }, fn(){ cmpPop(elOf(named[2])); } } ]); });
        }
      }));
      setSwMood("talk"); holdTurn(true);
      /* the question is there from the start; when the line ends the options come in one by one */
      cmpSay(T, A.prompt, ()=> cmpOptsIn(T, opts, ()=>{ root.classList.remove("cmp-pre"); setSwMood("point"); arm(); }));
      state.replayAudio = ()=>{ if(active) cmpSay(T, A.prompt, ()=>{}); };
    }
  },

  /* P03 — which card has the right sign? (45 < 54 vs 45 > 54). SME round 4: WA1 = the tens digits and both cards'
     open sides, equally; WA2 = the explanation with the right card's open side lit, then the hand on it. */
  CMP_TRUE_STATEMENT: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data, A = slide.audio;
      cmpPlain(T, slide); state.ownsAudio = true;
      const card = (s)=> `<button class="cmp-stmt" data-s="${s}"><span class="cmp-xnum l">${cmpNum(d.a)}</span>${cmpCroc(s)}<span class="cmp-xnum r">${cmpNum(d.b)}</span></button>`;
      const root = cmpEl(`<div class="cmp-panel cmp-truestmt dotted">${d.cards.map(card).join("")}</div>`);
      host.appendChild(root);
      const cards = cmpAll(root, ".cmp-stmt");
      const right = cards.find(c => c.dataset.s === d.correct), wrong = cards.find(c => c !== right);
      let active = false, wrongs = 0, solved = false, revealed = false;
      root.classList.add("cmp-pre");
      const arm = ()=>{ active = true; holdTurn(false); cmpIdle(T, null, ()=>{ if(!active) return; if(revealed){ cmpIdlePulse([right]); placeNudge(right, true); } else cmpReask(T, A.prompt, cards); }); };
      cards.forEach(c => c.addEventListener("click", ()=>{
        if(!active || solved || c.classList.contains("cmp-off")) return;
        if(c === right){
          solved = true; active = false; cmpIdleStop(); stopNudge(); stopAudio(); cmpClear(root, "cmp-pulse cmp-open-on"); holdTurn(true);
          cmpGood(c); cmpSignal(slide, wrongs === 0); cmpAnswered(slide, true, wrongs + 1, c.dataset.s);
          if(revealed){ T.after(cmpMs(900), ()=> cmpSolved(T, false)); return; }
          const parts = [c.querySelector(".cmp-xnum.l"), c.querySelector(".cmp-sym"), c.querySelector(".cmp-xnum.r")];
          /* "शाबाश! पैंतालीस, चौवन से छोटी संख्या है।" — 45, 54, then the sign, each as it is read */
          cmpSay(T, A.correct, ()=> cmpSolved(T, wrongs === 0), [
            { at: { w: 1 }, fn(){ cmpPop(parts[0]); } }, { at: { w: 2 }, fn(){ cmpPop(parts[2]); } }, { at: { w: 3 }, fn(){ cmpFlash(parts[1]); } } ]);
          return;
        }
        const k = wrongs++; cmpWrongSignal(slide); cmpAnswered(slide, false, wrongs, c.dataset.s); cmpBad(c); holdTurn(true);
        active = false; stopNudge();
        if(k === 0){   // "चिह्न का खुला हुआ मुँह बड़ी संख्या की ओर होता है।"
          T.after(450, ()=>{ setSwMood("hint"); cmpSay(T, A.wa1, ()=>{ cmpClear(root, "cmp-open-on"); setSwMood("point"); arm(); }, [
            { at: 0, fn(){ cmpDigit(cmpAll(root, ".cmp-xnum .cmp-dg.t"), 2000); } },
            { at: "मुँह", fn(){ cmpMouthOn(cmpAll(root, ".cmp-sym")); } } ]); });
        } else {       // "पैंतालीस, चौवन से छोटी संख्या है। इसलिए, चिह्न का खुला हुआ मुँह चौवन की ओर होगा।"
          T.after(450, ()=>{ setSwMood("hint"); cmpSay(T, A.wa2, ()=>{
              cmpClear(root, "cmp-open-on"); setSwMood("point");
              if(!revealed){ revealed = true; wrong.classList.add("cmp-off");
                GameBus.emit("answer_revealed", { slide_id: slide.id, phase: slide.phase, attempts: wrongs });
                T.after(250, ()=>{ if(!solved) placeNudge(right); }); }
              arm(); }, [
            { at: { w: 0 }, fn(){ cmpPop(right.querySelector(".cmp-xnum.l")); } },
            { at: { w: 1 }, fn(){ cmpPop(right.querySelector(".cmp-xnum.r")); } },
            { at: "मुँह", fn(){ cmpMouthOn(right.querySelector(".cmp-sym")); } },
            { at: { w: 1, after: "मुँह" }, fn(){ cmpPop(right.querySelector(".cmp-xnum.r")); } } ]); });
        }
      }));
      setSwMood("talk"); holdTurn(true);
      T.after(cmpMs(150), ()=> cmpOptsIn(T, cards, ()=>{}));
      cmpSay(T, A.prompt, ()=>{ cards.forEach(c => c.classList.add("cmp-opt-in")); root.classList.remove("cmp-pre"); setSwMood("point"); arm(); });
      state.replayAudio = ()=>{ if(active) cmpSay(T, A.prompt, ()=>{}); };
    }
  },

  /* P04 — drag each number into «50 से छोटी» (left, light purple) or «50 से बड़ी» (right, light green). Wrong
     attempts are tracked PER NUMBER (SME round 4): WA1 «फिर से कोशिश कीजिए»; WA2 «ध्यान से देखिए…» (no pop-up);
     WA3 the number's own line with its card and its box lit, then the hand shows the drag. A drop outside both boxes
     just returns the card (not an error). The cards wait in a tray, three at a time (user 2026-12-05; see refill). */
  CMP_SORT: {
    mount(host, slide){
      const SORT_VIS = 3, chipHTML = n => `<button class="cmp-chip" data-n="${n}">${cmpNum(n)}</button>`;
      /* user 2026-12-05: the cards come in a new order on every visit (so the first one may be either side of the pivot) */
      const items = slide.data.items.slice();
      for(let i = items.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
      const T = cmpSession(), d = slide.data, A = slide.audio, P = d.pivot;
      cmpPlain(T, slide); state.ownsAudio = true;
      $("stage").classList.add("cmp-sortpage");
      /* user 2026-12-07: a box's label lights word by word as the VO says it («50» on «पचास», «से», «छोटी»), so each word
         is its own span */
      const lblHTML = t => t.split(" ").map(w => `<span class="w">${w}</span>`).join(" ");
      const root = cmpEl(`<div class="cmp-panel cmp-sort plain">
        <div class="cmp-bins">
          <div class="cmp-bin small" data-k="small"><div class="cmp-bin-lbl">${lblHTML(d.labels.small)}</div><div class="cmp-bin-in"></div></div>
          <div class="cmp-bin big" data-k="big"><div class="cmp-bin-lbl">${lblHTML(d.labels.big)}</div><div class="cmp-bin-in"></div></div>
        </div>
        <div class="cmp-chiptray cmp-pre"><div class="cmp-chips">${items.slice(0, SORT_VIS).map(n => `<div class="cmp-chip-slot">${chipHTML(n)}</div>`).join("")}</div></div>
      </div>`);
      host.appendChild(root);
      /* user 2026-12-05: six cards at once is a lot for young children - the tray holds THREE; each card dropped in its
         right box is replaced (in its own place) by the next waiting card; when none are left waiting, the emptied
         place folds away so the cards left stay centred; after the last card the tray goes and the confetti comes */
      const tray = root.querySelector(".cmp-chiptray"), waiting = items.slice(SORT_VIS).map(n => cmpEl(chipHTML(n)));
      const bins = cmpAll(root, ".cmp-bin"), chips = cmpAll(root, ".cmp-chip").concat(waiting);
      const binFor = n => root.querySelector(n > P ? ".cmp-bin.big" : ".cmp-bin.small");
      const wrongBy = {};
      let active = false, busy = false, placed = 0, firstTryAll = true, forced = null, demo = null;
      bins.forEach(b => b.classList.add("cmp-pre")); chips.forEach(c => c.classList.add("cmp-pre"));
      const demoStop = ()=>{ if(demo){ demo.stop(); demo = null; } };
      /* user 2026-12-07: a box is highlighted with a PULSE only (no orange glow behind it) */
      const binPulse = b =>{ if(!b) return; cmpRe(b, "cmp-bin-pulse"); clearTimeout(b._cmpBp); b._cmpBp = setTimeout(()=> b.classList.remove("cmp-bin-pulse"), 1100); };
      /* ...and its label's words light one by one in sync with the VO that names the box (the cue phrase d.cue_small /
         d.cue_big, found among the line's words), the label pill pulsing with them; all go off once the phrase is said */
      const lblCues = (id, phrase, bin)=>{
        const toks = cmpToks(id), ph = phrase.split(" "), words = cmpAll(bin, ".cmp-bin-lbl .w"), lbl = bin.querySelector(".cmp-bin-lbl");
        const i = toks.findIndex((t, j)=> ph.every((p, k)=> toks[j + k] === p));
        if(i < 0) return [];
        const off = ()=>{ words.forEach(w => w.classList.remove("on")); lbl.classList.remove("cmp-lbl-say"); };
        return ph.map((p, k)=> ({ at: { w: i + k }, fn(){
          if(k === 0){ clearTimeout(lbl._cmpLs); off(); cmpRe(lbl, "cmp-lbl-say"); binPulse(bin); }
          const w = words[Math.min(k, words.length - 1)]; if(w) w.classList.add("on");
          if(k === ph.length - 1){ clearTimeout(lbl._cmpLs); lbl._cmpLs = setTimeout(off, Math.max(500, CMP.cueSpan || 0) + 250); } } }));
      };
      const remaining = ()=> cmpAll(tray, ".cmp-chip");          /* the cards in the tray now */
      const refill = (slot)=>{
        if(waiting.length){ const nx = waiting.shift(); nx.classList.remove("cmp-pre"); slot.appendChild(nx); void nx.offsetWidth;
          T.after(220, ()=>{ nx.classList.add("cmp-showing"); cmpBloop(0, false); }); }
        else { slot.classList.add("cmp-slot-out"); T.after(420, ()=> slot.remove()); }
      };
      const arm = ()=>{ active = true; busy = false; holdTurn(false);
        cmpIdle(T, null, ()=>{ if(!active || busy) return;
          if(forced){ if(!demo) demo = cmpHandDrag(T, root, forced, binFor(+forced.dataset.n)); }
          else cmpReask(T, A.prompt, remaining()); }); };
      const drop = (chip, bin)=>{
        const n = +chip.dataset.n, want = binFor(n);
        if(!bin){ chip.style.transform = ""; return; }                    // outside both boxes: just return
        if(forced && chip === forced && bin !== want){ chip.style.transform = ""; return; }   // after WA3 only the right box takes it
        if(bin === want){
          busy = true; cmpIdleStop(); stopAudio(); stopNudge(); demoStop(); holdTurn(true);
          const slot = chip.closest(".cmp-chip-slot");
          chip.style.transform = ""; chip.classList.add("placed"); chip.classList.remove("cmp-pulse");
          bin.querySelector(".cmp-bin-in").appendChild(chip);
          if(chip === forced) forced = null;
          cmpRe(chip, "cmp-snap"); sfxCorrect(); setSwMood("happy");
          const first = !wrongBy[n]; if(!first) firstTryAll = false;
          cmpAnswered(slide, true, (wrongBy[n] || 0) + 1, n);
          GameBus.emit(d.signal_name || "gender_sort_correct", { slide_id: slide.id, phase: slide.phase, value: n, first_try: first, attempts: (wrongBy[n] || 0) + 1 });
          placed++;
          if(placed === items.length){
            active = false; recordResult(slide, firstTryAll);
            T.after(300, ()=> tray.classList.add("gone"));                         /* the tray goes ... */
            T.after(550, ()=>{ try{ confettiCannon(); }catch(e){} setSwMood("celebrate"); });   /* ... and the confetti comes */
            T.after(cmpMs(700), ()=>{ bins.forEach(b => cmpRe(b, "cmp-bin-done"));
              cmpSay(T, A.all_done, ()=>{ cmpIdleStop(); setSwMood("celebrate"); cmpNavOn(T, firstTryAll); }); });
          } else { T.after(260, ()=> refill(slot)); T.after(cmpMs(650), ()=>{ setSwMood("point"); arm(); }); }   /* SME round 5: no VO, the SFX alone */
          return;
        }
        const k = (wrongBy[n] = (wrongBy[n] || 0) + 1);
        cmpWrongSignal(slide); cmpAnswered(slide, false, k, n); busy = true; active = false; cmpIdleStop(); holdTurn(true);
        sfxWrongSoft(); setSwMood("tryagain"); T.after(500, ()=> setSwMood("hint"));
        chip.style.transition = "transform .35s ease"; chip.style.transform = "";
        T.after(380, ()=>{ chip.style.transition = ""; cmpWiggle(chip); });
        if(k === 1){ T.after(400, ()=> cmpSay(T, A.wa1, ()=>{ setSwMood("point"); arm(); })); }
        else if(k === 2){ T.after(500, ()=> cmpSay(T, A.wa2, ()=>{ setSwMood("point"); arm(); }, [ { at: "यह संख्या", fn(){ cmpFlash(chip); } } ])); }
        else {
          forced = chip;
          GameBus.emit("answer_revealed", { slide_id: slide.id, phase: slide.phase, value: n });
          /* "उनचास, पचास से छोटी है। इसे इस डिब्बे में रखिए।" — the card on its number, the box on «इस डिब्बे» */
          T.after(400, ()=> cmpSay(T, A.reveal[String(n)], ()=>{ setSwMood("point"); arm(); if(forced === chip && !demo) demo = cmpHandDrag(T, root, chip, want); }, [
            { at: { w: 0 }, fn(){ cmpFlash(chip); } },
            ...lblCues(A.reveal[String(n)], n > P ? d.cue_big : d.cue_small, want),
            { at: "इस डिब्बे", fn(){ binPulse(want); } } ]));
        }
      };
      chips.forEach(chip => {
        let sx = 0, sy = 0, down = false;
        chip.addEventListener("pointerdown", (e)=>{
          if(!active || busy || chip.classList.contains("placed")) return;
          if(forced && chip !== forced) return;   // after a shown answer, that card first
          demoStop();
          down = true; sx = e.clientX; sy = e.clientY; chip.setPointerCapture(e.pointerId); chip.classList.add("dragging"); stopAudio();
        });
        chip.addEventListener("pointermove", (e)=>{ if(!down) return; const sc = cmpScale();
          chip.style.transform = `translate(${(e.clientX - sx) / sc}px,${(e.clientY - sy) / sc}px) scale(1.08)`;
          bins.forEach(b => { const r = b.getBoundingClientRect(); b.classList.toggle("hover", e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom); });
        });
        const up = (e)=>{ if(!down) return; down = false; chip.classList.remove("dragging"); bins.forEach(b => b.classList.remove("hover"));
          const bin = bins.find(b => { const r = b.getBoundingClientRect(); return e && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; });
          drop(chip, bin || null); };
        chip.addEventListener("pointerup", up);
        chip.addEventListener("pointercancel", ()=>{ down = false; chip.classList.remove("dragging"); chip.style.transform = ""; });
      });
      setSwMood("talk"); holdTurn(true);
      T.after(200, ()=> bins.forEach((b, i)=> T.after(i * 200, ()=> b.classList.remove("cmp-pre"))));
      /* user 2026-12-05: when the question ends, the hand nudges the FIRST card in the tray, then hand and card travel
         together into that card's box (left «छोटी» or right «बड़ी», whichever is right for it) and the card stays there.
         Nothing can be dragged or tapped meanwhile (Swiftee's turn holds the clear #voLock layer up); then the next card
         fills the tray and it is the child's turn. The shown card is not scored. */
      /* SME round 5: the first card is NOT placed for the child - the hand shows a drag of it (a ghost of the card rides
         under the hand into its box, once), then the child drags it in. Nothing can be tapped while the hand shows it. */
      const demoFirst = ()=>{
        const chip = remaining()[0]; if(!chip){ arm(); return; }
        busy = true; holdTurn(true); root.classList.add("cmp-demo"); setSwMood("point");
        demo = cmpHandDrag(T, root, chip, binFor(+chip.dataset.n), { once: true, done(){ demo = null; root.classList.remove("cmp-demo"); arm(); } });
      };
      /* user 2026-12-07: the tray is not there from the start - the boxes come in, then (on «देखिए») the tray, and once
         it has landed the cards rise into it one by one */
      let shown = false;
      const showCards = ()=>{ if(shown) return; shown = true; tray.classList.remove("cmp-pre");
        T.after(cmpMs(450), ()=>{ const on = remaining(); on.forEach((c, i)=> T.after(cmpMs(i * 160), ()=>{ c.classList.add("cmp-showing"); cmpBloop(i, i === on.length - 1); })); }); };
      cmpSay(T, A.prompt, ()=>{ showCards(); chips.forEach(c => c.classList.remove("cmp-pre")); T.after(cmpMs(350), demoFirst); }, [
        { at: "देखिए", fn: showCards },
        /* each box's label lights word by word as the line says it («पचास से छोटी» / «पचास से बड़ी») - pulse, no glow */
        ...lblCues(A.prompt, d.cue_small, root.querySelector(".cmp-bin.small")),
        ...lblCues(A.prompt, d.cue_big, root.querySelector(".cmp-bin.big"))
      ]);
      state.replayAudio = ()=>{ if(active && !busy) cmpSay(T, A.prompt, ()=>{}); };
    }
  }
});

/* the hand PLACES a card (P04's opening demo, user 2026-12-05): the hand comes up to the card and nudges it twice, presses
   (the card lifts), carries the real card into the box - hand and card move together - and lets go; then done() */
function cmpHandPlace(T, root, chip, to, done){
  if(typeof gsap === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches){ done(); return; }
  const sc = cmpScale(), rr = root.getBoundingClientRect(), rf = chip.getBoundingClientRect(), rt = to.getBoundingClientRect();
  const hand = cmpEl(CMP_HAND); hand.style.zIndex = 40; root.appendChild(hand);
  const w = rf.width / sc, h = rf.height / sc, fx = (rf.left - rr.left) / sc, fy = (rf.top - rr.top) / sc;
  const tx = (rt.left - rr.left) / sc + rt.width / sc / 2 - w / 2, ty = (rt.top - rr.top) / sc + rt.height / sc * .58 - h / 2;
  const tip = (x, y)=> ({ x: x + w / 2 - HAND_TIP.x, y: y + h * .62 - HAND_TIP.y });
  const a = tip(fx, fy), b = tip(tx, ty), mv = { x: 0, y: 0, s: 1 };
  const put = ()=>{ chip.style.transform = `translate(${mv.x.toFixed(1)}px,${mv.y.toFixed(1)}px) scale(${mv.s.toFixed(3)})`; };
  chip.classList.add("dragging");
  const tl = gsap.timeline({ onComplete(){ gsap.to(hand, { opacity: 0, duration: .25, onComplete(){ hand.remove(); } }); if(T.alive()) done(); } });
  tl.set(hand, { x: a.x, y: a.y + 46, opacity: 0, scale: 1 })
    .to(hand, { y: a.y, opacity: 1, duration: .45, ease: "power2.out" })
    .to(hand, { scale: .88, duration: .14, repeat: 1, yoyo: true }, "+=.1")            // nudge, nudge
    .to(mv, { s: 1.05, duration: .14, repeat: 1, yoyo: true, onUpdate: put }, "<")
    .to(hand, { scale: .88, duration: .14, repeat: 1, yoyo: true }, "+=.12")
    .to(mv, { s: 1.05, duration: .14, repeat: 1, yoyo: true, onUpdate: put }, "<")
    .to(hand, { scale: .9, duration: .16 }, "+=.15").to(mv, { s: 1.08, duration: .16, onUpdate: put }, "<")   // press: pick it up
    .to(mv, { x: tx - fx, y: ty - fy, duration: 1.25, ease: "power2.inOut", onUpdate: put }, "+=.1")
    .to(hand, { x: b.x, y: b.y, duration: 1.25, ease: "power2.inOut" }, "<")
    .to(mv, { s: 1, duration: .16, onUpdate: put }).to(hand, { scale: 1, duration: .16 }, "<");             // let go
}
/* the hand shows a drag (P04 WA3): a ghost of the card rides under the hand from the card to its box, over and over,
   until the child picks the card up */
function cmpHandDrag(T, root, from, to, opt){
  opt = opt || {};
  if(typeof gsap === "undefined"){ if(opt.done) opt.done(); return { stop(){} }; }
  const sc = cmpScale(), rr = root.getBoundingClientRect(), rf = from.getBoundingClientRect(), rt = to.getBoundingClientRect();
  const ghost = cmpEl(`<div class="cmp-dragghost">${from.innerHTML}</div>`), hand = cmpEl(CMP_HAND);
  root.appendChild(ghost); root.appendChild(hand);
  const fx = (rf.left - rr.left) / sc, fy = (rf.top - rr.top) / sc, w = rf.width / sc, h = rf.height / sc;
  const tx = (rt.left - rr.left) / sc + rt.width / sc / 2 - w / 2, ty = (rt.top - rr.top) / sc + rt.height / sc * .6 - h / 2;
  Object.assign(ghost.style, { left: fx + "px", top: fy + "px", width: w + "px", height: h + "px" });
  const tip = (x, y)=> ({ x: x + w / 2 - HAND_TIP.x, y: y + h * .62 - HAND_TIP.y });
  const a = tip(fx, fy), b = tip(tx, ty);
  const stop = ()=>{ tl.kill(); ghost.remove(); hand.remove(); };
  /* opt.once: the drag is shown one time, then opt.done() (P04's opening demo); otherwise it repeats until stopped */
  const tl = gsap.timeline(opt.once ? { onComplete(){ stop(); if(T.alive() && opt.done) opt.done(); } }
                                     : { repeat: -1, repeatDelay: .8, onRepeat(){ if(!T.alive() || !root.isConnected) stop(); } });
  tl.set(ghost, { x: 0, y: 0, opacity: 0 }).set(hand, { x: a.x, y: a.y, opacity: 0, scale: 1 })
    .to(hand, { opacity: 1, duration: .25 })
    .to(hand, { scale: .9, duration: .15 }).to(ghost, { opacity: .9, duration: .15 }, "<")
    .to(ghost, { x: tx - fx, y: ty - fy, duration: 1.1, ease: "power2.inOut" })
    .to(hand, { x: b.x, y: b.y, duration: 1.1, ease: "power2.inOut" }, "<")
    .to(hand, { scale: 1, duration: .15 })
    .to([ghost, hand], { opacity: 0, duration: .3 }, "+=.2");
  return { stop };
}

/* (the Space Race - slide type SPACE_RACE - lives in 6_GAME_SPACE_RACE/game.js; inject_cmp.py adds it
    right after this file) */

/* ---------------- slide-change cleanup (wraps the engine's mountSlide; behaviour otherwise unchanged) ---------------- */
const _cmpMountSlide = mountSlide;
/* user 2026-12-05: a screen with `gate_before` (P04) opens with the repo's transition screen - the shell's own phase gate
   for that phase (Swiftee peeking, her lip-synced line, the headline «अब आपकी बारी!»), even though the phase does not
   change. Once, and only on the way in from the screen before it (a jump straight to it skips the gate). */
const _cmpGated = new Set();
/* user 2026-12-07: the «अब आपकी बारी!» screen (the shell's practice-phase gate) comes ONLY before P04 (its gate_before,
   below) - not when the practice phase starts at P01. Marking the practice phase as already gated stops the shell's
   own one (completeSlide G06 -> P01 then goes straight on); the tutorial / guided screens are unchanged. */
try{ if(CARD.slides.some(x => x.gate_before === "practice")) _gatedPhases.add("practice"); }catch(e){}
mountSlide = function(idx){
  const sl = CARD.slides[idx];
  if(sl && sl.gate_before && !_cmpGated.has(idx) && state.idx === idx - 1 && typeof phaseBlurTransition === "function"){
    _cmpGated.add(idx);
    CMP.tok++; cmpTimersClear(); cmpIdleStop();
    phaseBlurTransition(()=> mountSlide(idx), sl.gate_before);
    return;
  }
  CMP.tok++; cmpTimersClear(); cmpIdleStop(); if(typeof srMusicStop === "function") srMusicStop();
  const st = $("stage"); st.classList.remove("cmp-wide", "cmp-game", "cmp-dimmed", "cmp-sortpage"); document.body.classList.remove("cmp-game");
  if(BGM.el) BGM.el.muted = false;
  document.querySelectorAll(".cmp-overlay").forEach(o => o.remove());
  /* user 2026-12-05: stepping back from the end screen (dev navigator ◀ / a jump) left it up - Swiftee's end animation and
     its confetti sat over every slide after it. Any other slide now closes it (as it was before the end screen opened). */
  if(!(sl && sl.type === "CELEBRATION")){
    const es = $("endScreen");
    if(es && es.classList.contains("show")){
      es.classList.remove("show"); document.body.classList.remove("is-end"); state.endBtnPending = false;
      const eb = $("endBtn"); if(eb){ eb.classList.remove("show"); eb.dataset.done = ""; eb.disabled = false; }
      const em = es.querySelector(".end-mascot"); if(em) em.removeAttribute("src");          /* stops the 1.7 MB animation */
      const cf = $("confetti"); if(cf) cf.innerHTML = "";
    }
  }
  /* user 2026-12-07: a new slide's pieces showed, faded out, then came in again - they were drawn visible and hidden a
     moment later, and their opacity transitions ran that hide as a fade. While a slide mounts (and for its first frames)
     nothing transitions: what starts hidden IS hidden from the first frame, and comes in only on its own cue. */
  document.body.classList.add("cmp-mounting"); clearTimeout(CMP.mountT);
  const r = _cmpMountSlide(idx);
  CMP.mountT = setTimeout(()=> requestAnimationFrame(()=> requestAnimationFrame(()=> document.body.classList.remove("cmp-mounting"))), 60);
  return r;
};

/* ---------------- the landing picture (card.landing_hero.kind "cmp_story") ----------------
   The shell draws the landing (sky, card, title, waving Swiftee, speaker, play button). This fills its picture slot
   (SME round 4): 25 and 32 in a large font, each with its blocks below; the < between them appears as the greeting
   says «सही चिह्न लगाना» (its recorded word timing), and flashes there again when the greeting is replayed. */
(function cmpLanding(){
  const h = CARD.landing_hero, el = document.getElementById("sgHero");
  if(!h || h.kind !== "cmp_story" || !el) return;
  /* user 2026-12-05 (their picks: background «Sky & clouds», picture «mini place-value cards», title «Sunny drop»): each
     number is a small place-value card - the number on a tab across its top edge, its rods in «दहाई», its cubes in «इकाई» */
  const blk = (n, h)=>{ const w = Math.round(h * 147 / 987), r = "assets/pv_rod11." + IMG_EXT, c = "assets/pv_cube10." + IMG_EXT;
    return `<span class="cmp-lbk"><span class="r">${`<img src="${r}" alt="" draggable="false" style="height:${h}px;width:${w}px">`.repeat(Math.floor(n / 10))}</span>` +
           `<span class="c">${`<img src="${c}" alt="" draggable="false" style="width:${w}px;height:${w}px">`.repeat(n % 10)}</span></span>`; };
  const grp = n => `<div class="cmp-lgrp"><div class="cmp-lpv"><div class="cmp-lpv-tab"><span class="cmp-lnum">${n}</span></div>` +
    `<div class="cmp-lpv-col t">दहाई${blk(n - n % 10, 62)}</div><div class="cmp-lpv-col o">इकाई${blk(n % 10, 62)}</div></div></div>`;
  /* the title drops in word by word (whole words: the Devanagari letters join, so they are never split) */
  const ttl = document.getElementById("sgTitle");
  /* the shell (re)writes the title's text after this runs, so the words are wrapped again whenever that happens */
  const wrapTitle = ()=>{
    if(!ttl || ttl.querySelector(".cmp-tw") || !ttl.textContent.trim()) return;
    const words = ttl.textContent.trim().split(/\s+/);
    ttl.innerHTML = words.map((w, i)=> `<span class="cmp-tw" style="--i:${i}">${w}</span>`).join(" ");
  };
  wrapTitle();
  if(ttl) new MutationObserver(wrapTitle).observe(ttl, { childList: true, characterData: true, subtree: true });
  el.innerHTML = `<div class="cmp-land cmp-land2">${grp(h.left.n)}<div class="cmp-lsym">${cmpSym(h.symbol || "<")}</div>${grp(h.right.n)}</div>`;
  const slot = el.querySelector(".cmp-lsym"), sym = slot.querySelector(".cmp-sym");
  /* user 2026-12-05 (sign «08 Sticker»): a white rim under the blue line - the same line, wider, drawn in with it */
  { const s = sym.querySelector(".cmp-stroke"), rim = s.cloneNode(); rim.setAttribute("class", "cmp-rim"); s.before(rim); }
  const go = ()=>{ const r = el.querySelector(".cmp-land"); if(r) r.classList.add("go"); wrapTitle(); if(ttl) ttl.classList.add("cmp-tgo");
    try{ playSfxFile("sfx_whoosh", 0.5); }catch(e){} };
  if(document.body.classList.contains("loaded")) go();
  else new MutationObserver((m, o)=>{ if(document.body.classList.contains("loaded")){ o.disconnect(); go(); } })
         .observe(document.body, { attributes: true, attributeFilter: ["class"] });
  let tm = 0;
  const isGreeting = ()=> /vo_landing\./.test(voEl.getAttribute("data-asset") || voEl.currentSrc || "");   /* the shell plays a blob: copy; data-asset names the file */
  voEl.addEventListener("playing", ()=>{
    if(!isGreeting()) return;
    clearTimeout(tm);
    const rate = voEl.playbackRate || 1;
    const dur = isFinite(voEl.duration) && voEl.duration > 0 ? voEl.duration * 1000 / rate : cmpLineMs("vo_landing");
    const ms = cmpCueMs("vo_landing", h.symbol_cue || "चिह्न", dur) - voEl.currentTime * 1000 / rate;
    tm = setTimeout(()=>{
      if(!isGreeting() || voEl.paused || !slot.isConnected) return;
      if(!slot.classList.contains("on")){ slot.classList.add("on"); sym.classList.add("cmp-draw"); setTimeout(()=> cmpFlash(sym), 700); }
      else cmpFlash(sym);
    }, Math.max(0, ms));
  });
})();


/* ---------------- round 3.21: the title screen's speaker holds the Play button ----------------
   QA checklist: "When the speaker button is clicked, the play button should be immediately disabled" (and "the Play button
   pulsates immediately after the VO is complete"). A speaker tap that replays the greeting greys Play out and makes it
   untappable at once; the moment the greeting ends, Play is live again and pulses. (The shell's own landing code is
   untouched: this listens beside it.) */
(function(){
  const vo = document.getElementById("sgVo"), btn = document.getElementById("sgBtn");
  if(!vo || !btn) return;
  let held = false;
  const release = ()=>{ if(!held) return; held = false;
    btn.classList.remove("cmp-play-hold"); btn.setAttribute("aria-disabled", "false");
    btn.classList.remove("idle-pulse"); void btn.offsetWidth; btn.classList.add("idle-pulse"); };
  vo.addEventListener("click", ()=> setTimeout(()=>{
    if(btn.classList.contains("sg-waiting") || !isPlaying) return;     // Play not out yet (first greeting), or nothing replayed
    held = true; btn.classList.add("cmp-play-hold"); btn.setAttribute("aria-disabled", "true"); btn.classList.remove("idle-pulse");
    const done = ()=>{ ["ended", "error", "pause"].forEach(t => voEl.removeEventListener(t, done)); release(); };
    ["ended", "error", "pause"].forEach(t => voEl.addEventListener(t, done));
  }, 0));
  btn.addEventListener("click", e =>{ if(held){ e.stopImmediatePropagation(); e.preventDefault(); } }, true);
})();
