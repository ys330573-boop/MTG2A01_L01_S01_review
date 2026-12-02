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
    after(ms, fn){ const id = setTimeout(()=>{ if(tok === CMP.tok) fn(); }, ms); CMP.timers.push(id); return id; }
  };
}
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
      T.after(Math.max(0, cmpCueMs(id, c.at, ms)), ()=>{ if(g === CMP.sayGen && ptok === _playTok) c.fn(); });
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
    clearTimeout(e._cmpFl); e.classList.remove("cmp-flash"); void e.getBoundingClientRect(); e.classList.add("cmp-flash");
    e._cmpFl = setTimeout(()=> e.classList.remove("cmp-flash"), 1050);
  });
}
/* the open side of < / >: the thin dotted V appears and flashes with the word ("खुला" / "मुँह") */
function cmpMouthOn(syms){ (Array.isArray(syms) ? syms : [syms]).forEach(s =>{ if(!s) return; s.classList.add("cmp-open-on"); cmpFlash(s.querySelector(".cmp-mouth")); }); }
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
function cmpWiggle(el){ cmpRe(el, "cmp-wiggle"); }
function cmpClear(root, classes){ classes.split(" ").forEach(c => cmpAll(root, "." + c).forEach(e => e.classList.remove(c))); }
function cmpTick(el){ if(el && !el.querySelector(".cmp-tick")) el.appendChild(cmpEl('<span class="cmp-tick">✓</span>')); }
/* a right answer: the kit's correct-select beat + the shell's correct SFX + Swiftie's cheer */
function cmpGood(el){
  el.classList.remove("cmp-outline"); el.classList.add("cmp-correct"); cmpTick(el);
  try{ FLNMotion.correctSelect.play(el); }catch(e){}
  sfxCorrect(); setSwMood("happy");
}
/* a wrong one: the kit's wrong-select beat (amber shake) + the shell's wrong SFX + Swiftie's try-again head */
function cmpBad(el){ try{ FLNMotion.wrongSelect.play(el); }catch(e){ cmpWiggle(el); } sfxWrongSoft(); setSwMood("tryagain"); }

function cmpNavOff(){ const b = $("navBtn"); b.style.display = ""; setNavActive(false); }
/* the deck's "Enable Next": the shell's Next pill (it appears once any confetti has landed, then pulses) */
function cmpNavOn(T, success){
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
  requestAnimationFrame(()=> requestAnimationFrame(cmpFitTitle));
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(()=>{ if(T.alive()) cmpFitTitle(); });
}

/* ---------------- block / board builders ---------------- */
const TENS = n => Math.floor(n / 10), ONES = n => n % 10;
function cmpRodV(){ return '<div class="cmp-rod">' + "<i></i>".repeat(10) + "</div>"; }
function cmpRodH(){ return '<div class="cmp-hrod">' + "<i></i>".repeat(10) + "</div>"; }
function cmpCubes(n){ let h = ""; for(let i = 0; i < n; i++) h += '<i class="cmp-cube"></i>'; return h; }
function cmpNum(n, cls){ return `<span class="cmp-num ${cls || ""}"><span class="cmp-dg t">${TENS(n)}</span><span class="cmp-dg o">${ONES(n)}</span></span>`; }
/* place-value board. variant: "tut" (deck slides 5/6 — number pill, header row, footer),
   "card" (deck slide 9 — yellow दहाई / blue इकाई halves, big number above), "pop" (hint pop-up) */
function cmpBoard(n, variant){
  let rods = ""; for(let i = 0; i < TENS(n); i++) rods += cmpRodV();
  const foot = variant === "tut" ? `<div class="cmp-bfoot"><b>${TENS(n)}</b> दहाई <b class="sp">${ONES(n)}</b> इकाई</div>` : "";
  return `<div class="cmp-board v-${variant}" data-n="${n}">
    <div class="cmp-bnum">${cmpNum(n)}</div>
    <div class="cmp-btable">
      <div class="cmp-bcol tens"><div class="cmp-bhead">दहाई</div><div class="cmp-bbody">${rods}</div></div>
      <div class="cmp-bcol ones"><div class="cmp-bhead">इकाई</div><div class="cmp-bbody"><div class="cmp-units">${cmpCubes(ONES(n))}</div></div></div>
    </div>${foot}</div>`;
}
/* a block tray. With a kid (T01, T05) the kid's round face sits ABOVE the tray (no full-body kids beside the trays
   any more, no name tag) and its number appears BELOW it; without one (landing) it is blocks only. */
function cmpTray(n, name, kid){
  let rods = ""; for(let i = 0; i < TENS(n); i++) rods += cmpRodV();   /* tens stand upright, ones stack beside them */
  const face = kid ? `<img class="cmp-tray-face" src="assets/${kid.replace(/_point$/, "_face")}.${IMG_EXT}" alt="${name || ""}" draggable="false">` : "";
  return `<div class="cmp-tray-wrap${face ? " has-face" : ""}" data-n="${n}">${face}
    <div class="cmp-tray"><div class="cmp-tray-rods">${rods}</div><div class="cmp-tray-loose" style="--k:${ONES(n) <= 6 ? Math.max(ONES(n), 1) : Math.ceil(ONES(n) / 2)}">${cmpCubes(ONES(n))}</div></div>
    <div class="cmp-tray-num">${n}</div></div>`;
}
function cmpImg(id, cls){ return `<img class="${cls}" src="assets/${id}.${IMG_EXT}" alt="" draggable="false">`; }
/* the comparison symbol: a thick green chevron; .open marks its open side (glows on demand) */
function cmpSym(sym, cls){
  const pts = sym === ">" ? "26,16 76,50 26,84" : "74,16 24,50 74,84";
  const ox = sym === ">" ? 18 : 82;
  return `<svg class="cmp-sym ${cls || ""}" viewBox="0 0 100 100" aria-label="${sym === ">" ? "से बड़ा" : "से छोटा"}">
    <ellipse class="cmp-open" cx="${ox}" cy="50" rx="20" ry="40"/>
    <polyline class="cmp-mouth" points="${sym === ">" ? "-5,18 42,50 -5,82" : "105,18 58,50 105,82"}"/>
    <polyline class="cmp-stroke" points="${pts}" pathLength="100"/></svg>`;
}
/* P03's statement-card symbol: a plain thick green chevron (round 3.18, user: "remove the eyes and teeth" — it was
   round 1's crocodile mouth). Same shape and dotted open-side V as before, nothing drawn on it. */
function cmpCroc(sym){
  const R = sym === ">";
  const pts = R ? "22,14 80,50 22,86" : "78,14 20,50 78,86";
  return `<svg class="cmp-sym croc" viewBox="0 0 100 100" aria-label="${R ? "से बड़ा" : "से छोटा"}">
    <ellipse class="cmp-open" cx="${R ? 16 : 84}" cy="50" rx="18" ry="40"/>
    <polyline class="cmp-mouth" points="${R ? "-8,18 44,50 -8,82" : "108,18 56,50 108,82"}"/>
    <polyline class="cmp-stroke" points="${pts}" pathLength="100"/></svg>`;
}

/* =====================================================================================
   TUTORIAL
   ===================================================================================== */
Object.assign(SlideModules, {

  /* deck slide 4 — Aaru & Pari with their block trays (34 vs 26) */
  CMP_TRAYS_INTRO: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data, S = slide.audio.steps;
      cmpTutFrame(host, T); state.ownsAudio = true; cmpNavOff();
      const root = cmpEl(`<div class="cmp-trays-scene cmp-faces">
        <div class="cmp-trays">${cmpTray(d.left.n, d.left.name, d.left.kid)}${cmpTray(d.right.n, d.right.name, d.right.kid)}</div></div>`);
      host.appendChild(root);
      const [tl, tr] = cmpAll(root, ".cmp-tray-wrap");
      const kids = cmpAll(root, ".cmp-kid");
      let ended = false;
      /* every highlight = one 1 s flash on the word that names it ("तीन दहाई" → the rods, "चार इकाई" → the cubes,
         "चौंतीस" → the number), round 3.13 */
      const kidCues = (t)=> [ { at: { w: 3 }, fn(){ cmpFlash(cmpAll(t, ".cmp-rod")); } },          // "तीन दहाई"
                              { at: { w: 6 }, fn(){ cmpFlash(cmpAll(t, ".cmp-cube")); } },         // "चार इकाई"
                              { at: { w: 8 }, fn(){ t.classList.add("cmp-show-num"); cmpFlash(t.querySelector(".cmp-tray-num")); } } ];   // "चौंतीस"
      const cues = [
        [],
        [ { at: "किसके", fn(){ cmpFlash(tl.querySelector(".cmp-tray")); } }, { at: "ज़्यादा", fn(){ cmpFlash(tr.querySelector(".cmp-tray")); } } ],
        [ { at: "एक दहाई", fn(){ cmpFlash(tl.querySelector(".cmp-rod")); } } ],
        kidCues(tl), kidCues(tr)
      ];
      const run = (animate)=> cmpSeq(T, [
        { id: S[0], before(){ if(animate){ kids.concat([tl, tr]).forEach((e, i)=> T.after(cmpMs(i * 160), ()=> e.classList.add("cmp-in"))); } } },
        { id: S[1], cues: cues[1] },
        { id: S[2], cues: cues[2], before(at){
            const rod = tl.querySelector(".cmp-rod"); rod.classList.add("cmp-zoom");
            const cells = cmpAll(rod, "i"); const per = cmpLineMs(S[2]) / (CMP_FAST ? 1 / 8 : 1) * 0.75 / 10;
            cells.forEach((c, i)=> at(200 + i * per, ()=>{ c.classList.add("cmp-lit"); c.setAttribute("data-k", i + 1); }));
          } },
        { id: S[3], cues: cues[3], before(){ cmpAll(root, ".cmp-zoom").forEach(e => e.classList.remove("cmp-zoom")); cmpClear(root, "cmp-lit"); cmpAll(root, "[data-k]").forEach(e => e.removeAttribute("data-k")); } },
        { id: S[4], cues: cues[4] }
      ], ()=>{ ended = true; cmpNavOn(T, true); setSwMood("point"); });
      setSwMood("talk");
      run(true);
      state.replayAudio = ()=>{ if(ended) cmpSeq(T, S.map((id, i) => ({ id, cues: cues[i] })), ()=> cmpNavOn(T, true)); };
    }
  },

  /* deck slide 5 — tens first (34 vs 26), then tap the bigger number */
  CMP_TENS_FIRST: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data, A = slide.audio, S = A.steps;
      cmpTutFrame(host, T); state.ownsAudio = true; cmpNavOff();
      const root = cmpEl(`<div class="cmp-boards-scene">
        <div class="cmp-boards">${cmpBoard(d.left, "tut")}${cmpBoard(d.right, "tut")}</div></div>`);   /* no peeking kids (round 3.7) */
      host.appendChild(root);
      const [bl, br] = cmpAll(root, ".cmp-board");
      const big = d.left > d.right ? bl : br, small = big === bl ? br : bl;
      let active = false, wrongs = 0, done = false;
      const pills = [bl, br].map(b => b.querySelector(".cmp-bnum"));
      const finishTap = (pill)=>{
        done = true; active = false; cmpIdleStop();
        pills.forEach(p => p.classList.remove("cmp-btn-on"));
        cmpGood(pill); holdTurn(true);                 // the deck: "chime and confetti; no VO"
        cmpSignal(slide, wrongs === 0);
        T.after(cmpMs(900), ()=> cmpSolved(T, wrongs === 0));
      };
      pills.forEach(p => p.addEventListener("click", ()=>{
        if(!active || done) return;
        const board = p.closest(".cmp-board");
        if(board === big){ finishTap(p); return; }
        wrongs++; cmpWrongSignal(slide); cmpBad(p); active = false; holdTurn(true);
        cmpSay(T, A.wrong, ()=>{ active = true; holdTurn(false); setSwMood("point"); }, [{ at: 0, fn(){ setSwMood("hint"); } }, { at: "दहाई", fn(){ cmpFlash(cmpAll(root, ".cmp-rod")); } }]);
      }));
      const activate = ()=>{
        cmpClear(root, "cmp-dim cmp-hl cmp-pair cmp-extra cmp-glow");
        cmpPrompt(d.tap_prompt_hi);
        active = true; pills.forEach(p => p.classList.add("cmp-btn-on")); holdTurn(false);
        cmpIdle(T, null, ()=>{ if(!active) return; cmpReask(T, A.idle, pills); });
      };
      /* round 3.13: each highlight is a 1 s flash on its word — "तीन दहाई" → 34's rods, "दो दहाई" → 26's rods,
         "ज़्यादा" → the rod 34 has extra; "चौंतीस" / "छब्बीस" → that number. Nothing stays lit. */
      const extraRods = ()=> cmpAll(big, ".cmp-rod").slice(cmpAll(small, ".cmp-rod").length);
      const sayCues = [ { at: { w: 1 }, fn(){ cmpFlash(cmpNumOf(big)); } }, { at: { w: 2 }, fn(){ cmpFlash(cmpNumOf(small)); } } ];
      setSwMood("talk");
      cmpSeq(T, [
        { id: S[0], before(){ cmpAll(root, ".cmp-bcol.ones").forEach(c => c.classList.add("cmp-dim")); },
          cues: [ { at: "दहाई", fn(){ cmpFlash(cmpAll(root, ".cmp-rod")); } } ] },
        { id: S[1], cues: [ { at: { w: 0 }, fn(){ cmpFlash(cmpAll(big, ".cmp-rod")); } },
                            { at: { w: 2 }, fn(){ cmpFlash(cmpAll(small, ".cmp-rod")); } },
                            { at: "ज़्यादा", fn(){ cmpFlash(extraRods()); } } ] },
        { id: S[2], before(){ cmpClear(root, "cmp-dim"); }, cues: sayCues },
        { id: S[3] }
      ], ()=>{ activate(); setSwMood("point"); });
      state.replayAudio = ()=>{ if(active) cmpSay(T, A.idle); else if(done) cmpSay(T, S[2], null, sayCues); };
    }
  },

  /* deck slide 6 — tens equal, so look at the ones (34 vs 38) */
  CMP_ONES_NEXT: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data, S = slide.audio.steps;
      cmpTutFrame(host, T); state.ownsAudio = true; cmpNavOff();
      const root = cmpEl(`<div class="cmp-boards-scene">
        <div class="cmp-boards">${cmpBoard(d.left, "tut")}${cmpBoard(d.right, "tut")}</div></div>`);   /* no peeking kids (round 3.7) */
      host.appendChild(root);
      const [bl, br] = cmpAll(root, ".cmp-board");
      const big = d.left > d.right ? bl : br, small = big === bl ? br : bl;
      [bl, br].forEach(b => b.classList.add("cmp-hidden"));
      let ended = false;
      setSwMood("talk");
      /* round 3.13: every highlight is a 1 s flash on the word that names it; nothing stays lit at the end */
      const cues = [
        [ { at: { w: 1 }, fn(){ cmpFlash(cmpNumOf(bl)); } }, { at: { w: 3 }, fn(){ cmpFlash(cmpNumOf(br)); } } ],          // "चौंतीस और अड़तीस"
        [ { at: "तीन-तीन", fn(){ cmpFlash(cmpAll(root, ".cmp-rod")); } } ],
        [ { at: "दहाई", fn(){ cmpFlash(cmpAll(root, ".cmp-rod")); } },
          { at: "इकाई", fn(){ cmpAll(root, ".cmp-bcol.tens").forEach(c => c.classList.add("cmp-dim"));
                               cmpFlash(cmpAll(root, ".cmp-cube, .cmp-bnum .o, .cmp-bfoot .sp")); } } ],
        [ { at: { w: 0 }, fn(){ cmpFlash(cmpAll(big, ".cmp-cube")); } },                                                       // "आठ इकाई"
          { at: { w: 2 }, fn(){ cmpFlash(cmpAll(small, ".cmp-cube")); } },                                                     // "चार इकाई"
          { at: "ज़्यादा", fn(){ cmpFlash(cmpAll(big, ".cmp-cube").slice(cmpAll(small, ".cmp-cube").length)); } } ],
        [ { at: 0, fn(){ cmpClear(root, "cmp-dim"); } },
          { at: { w: 1 }, fn(){ cmpFlash(cmpNumOf(big)); } }, { at: { w: 2 }, fn(){ cmpFlash(cmpNumOf(small)); } } ]           // "अड़तीस, चौंतीस"
      ];
      cmpSeq(T, [
        { id: S[0], cues: cues[0], before(){ [bl, br].forEach((b, i)=> T.after(cmpMs(i * 260), ()=>{ b.classList.remove("cmp-hidden"); b.classList.add("cmp-in"); })); } },
        { id: S[1], cues: cues[1] },
        { id: S[2], cues: cues[2], before(){ cmpPrompt(d.title_after_hi); } },
        { id: S[3], cues: cues[3] },
        { id: S[4], cues: cues[4] }
      ], ()=>{ ended = true; setSwMood("point"); cmpNavOn(T, true); });
      state.replayAudio = ()=>{ if(ended) cmpSeq(T, S.map((id, i) => ({ id, cues: cues[i] })), ()=> cmpNavOn(T, true)); };
    }
  },

  /* deck slide 7 — the symbol: 38 > 34 */
  CMP_SYMBOL_INTRO: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data, S = slide.audio.steps;
      cmpTutFrame(host, T); state.ownsAudio = true; cmpNavOff();
      const root = cmpEl(`<div class="cmp-symintro">   <!-- no peeking kids (round 3.9) -->
        <div class="cmp-sym-panel">
          <div class="cmp-grp a" data-n="${d.from_left}">${cmpBoard(d.from_left, "pop")}</div>
          <div class="cmp-slot">${cmpSym(d.symbol, "big")}</div>
          <div class="cmp-grp b" data-n="${d.from_right}">${cmpBoard(d.from_right, "pop")}</div>
        </div></div>`);
      host.appendChild(root);
      const ga = root.querySelector(".cmp-grp.a"), gb = root.querySelector(".cmp-grp.b"), slot = root.querySelector(".cmp-slot");
      const sym = slot.querySelector(".cmp-sym");
      const bigG = d.from_left === d.big ? ga : gb, smallG = bigG === ga ? gb : ga;
      let ended = false;
      const swap = ()=>{   // move the bigger number (and its blocks) to the LEFT, the smaller to the RIGHT
        if(bigG === ga) return;
        const ra = ga.getBoundingClientRect(), rb = gb.getBoundingClientRect();
        const sc = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
        const dx = (rb.left - ra.left) / sc;
        ga.style.transform = `translateX(${dx}px)`; gb.style.transform = `translateX(${-dx}px)`;
        T.after(cmpMs(1050), ()=>{ ga.style.transition = gb.style.transition = "none"; ga.style.transform = gb.style.transform = "";
          ga.parentNode.insertBefore(gb, ga); ga.parentNode.insertBefore(slot, ga); void ga.offsetWidth; ga.style.transition = gb.style.transition = ""; });
      };
      /* round 3.13 — each highlight is ONE 1 s pulse + glow on the word that names it, then it is over:
         "यह चिह्न" → the symbol; "खुला" → the dotted V on the open side; "बड़ी संख्या" → 38;
         "अड़तीस" / "चौंतीस" / "से बड़ा" → 38, 34, the symbol, as the sentence is read. Nothing glows on after. */
      const cues = [
        [],
        [ { at: "यह चिह्न", fn(){ cmpFlash(sym); } } ],
        [ { at: "खुला", fn(){ cmpMouthOn(sym); } }, { at: "बड़ी संख्या", fn(){ cmpFlash(bigG); } } ],
        [ { at: 0, fn(){ sym.classList.remove("cmp-open-on"); } },
          { at: { w: 0, after: "अड़तीस" }, fn(){ cmpFlash(bigG); } },
          { at: { w: 0, after: "चौंतीस" }, fn(){ cmpFlash(smallG); } },
          { at: "से बड़ा", fn(){ cmpFlash(sym); } } ]
      ];
      setSwMood("talk");
      cmpSeq(T, [
        { id: S[0], before(){ swap(); T.after(cmpMs(1300), ()=> root.classList.add("cmp-numbers-only")); } },
        { id: S[1], cues: cues[1], before(){ slot.classList.add("cmp-show"); sym.classList.add("cmp-draw"); } },
        { id: S[2], cues: cues[2] },
        { id: S[3], cues: cues[3] }
      ], ()=>{ ended = true; setSwMood("point"); cmpNavOn(T, true); });
      state.replayAudio = ()=>{ if(ended) cmpSeq(T, S.map((id, i) => ({ id, cues: cues[i] })), ()=> cmpNavOn(T, true)); };
    }
  },

  /* deck slide 8 — story ends: Pari has more; both build houses */
  CMP_HOUSES: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data, S = slide.audio.steps;
      cmpTutFrame(host, T); state.ownsAudio = true; cmpNavOff();
      const root = cmpEl(`<div class="cmp-houses">
        <div class="cmp-trays-scene cmp-faces">
          <div class="cmp-trays">${cmpTray(d.left.n, d.left.name, d.left.kid)}${cmpTray(d.right.n, d.right.name, d.right.kid)}</div></div>
        <div class="cmp-houses-img">${cmpImg(d.scene_image, "cmp-scene")}</div></div>`);
      host.appendChild(root);
      const [tl, tr] = cmpAll(root, ".cmp-tray-wrap");
      [tl, tr].forEach(t => t.classList.add("cmp-in", "cmp-show-num"));
      const pariTray = d.right.n > d.left.n ? tr : tl;
      let ended = false;
      setSwMood("talk");
      cmpSeq(T, [
        { id: S[0], cues: [ { at: { w: 0 }, fn(){ cmpFlash(pariTray.querySelector(".cmp-tray")); } },          // "परी" → her tray
                            { at: "अधिक", fn(){ cmpFlash(pariTray.querySelector(".cmp-tray-num")); } } ] },      // "अधिक" → her number
        { id: S[1], before(){ root.classList.add("cmp-building"); } },
        { id: S[2], before(){ root.classList.add("cmp-smile"); } }
      ], ()=>{ ended = true; setSwMood("happy"); cmpNavOn(T, true); });
      state.replayAudio = ()=>{ if(ended) cmpSeq(T, S.map(id => ({ id })), ()=> cmpNavOn(T, true)); };
    }
  },

/* =====================================================================================
   GUIDED / PRACTICE
   ===================================================================================== */

  /* deck slides 9-11 — tap the bigger number. data.style: "blocks" (number + rods) | "digits" (दहाई/इकाई digit card).
     data.ladder[k] = what wrong attempt k+1 shows; the LAST rung is the show-answer (disable the wrong card,
     outline the right one, child taps it → tick + chime → Next). */
  CMP_TAP_BIGGER: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data, A = slide.audio;
      cmpPlain(T, slide); state.ownsAudio = true;
      const cardHTML = (n)=> d.style === "blocks"
        ? `<button class="cmp-tcard blocks" data-n="${n}"><div class="cmp-tnum">${cmpNum(n)}</div>${cmpBoard(n, "card")}</button>`
        : `<button class="cmp-tcard digits" data-n="${n}"><div class="cmp-half tens"><span class="lbl">दहाई</span><span class="cmp-dg t">${TENS(n)}</span></div>
             <div class="cmp-half ones"><span class="lbl">इकाई</span><span class="cmp-dg o">${ONES(n)}</span></div></button>`;
      const root = cmpEl(`<div class="cmp-panel cmp-tap ${d.style}">${d.cards.map(cardHTML).join("")}</div>`);
      host.appendChild(root);
      const cards = cmpAll(root, ".cmp-tcard");
      const bigN = Math.max(...d.cards);
      const right = cards.find(c => +c.dataset.n === bigN), wrong = cards.find(c => c !== right);
      const rungs = A.ladder || [], shows = d.ladder || [];
      let active = false, wrongs = 0, solved = false, revealed = false;
      cards.forEach(c => c.classList.add("cmp-pre"));
      const idleFn = (n)=>{
        if(!active) return;
        if(d.ghost_hand_first_idle && n === 1 && wrongs === 0){ ghost(); return; }
        if(revealed) cmpIdlePulse([right]); else cmpReask(T, A.prompt, cards.filter(c => !c.classList.contains("cmp-off")));
      };
      const ghost = ()=>{   // the shell's hand demonstrates a tap on the right card; it does NOT submit
        if(placeNudge(right)) T.after(2600, ()=>{ if(!revealed) stopNudge(); });
      };
      const arm = ()=>{ active = true; holdTurn(false); cmpIdle(T, null, idleFn); };
      /* a rung's look, as cues on its VO line (round 3.13: each highlight = one 1 s flash on its word) */
      const show = (what, k)=>{
        cmpClear(root, "cmp-hl cmp-hl-dg cmp-dim");
        if(what === "hl_tens_fade_ones"){   // "दहाई की पट्टियाँ देखिए…"
          cmpAll(root, ".cmp-bcol.ones").forEach(c => c.classList.add("cmp-dim"));
          return [ { at: "पट्टियाँ", fn(){ cmpFlash(cmpAll(root, ".cmp-rod")); } } ];
        }
        if(what === "hl_tens_digits") return [ { at: "दहाई", fn(){ cmpFlash(cmpAll(root, ".cmp-dg.t")); } } ];
        if(what === "hl_tens_then_ones") return [ { at: "दहाई", fn(){ cmpFlash(cmpAll(root, ".cmp-dg.t")); } },
                                                  { at: "अब इकाई", fn(){ cmpFlash(cmpAll(root, ".cmp-dg.o")); } } ];
        if(what === "show_tens_outline" || what === "show_ones_outline"){   // "चार दहाई, … बयालीस बड़ी संख्या है। उस पर टैप कीजिए।"
          revealed = true; wrong.classList.add("cmp-off");
          const sel = what === "show_tens_outline" ? (d.style === "blocks" ? ".cmp-rod" : ".cmp-dg.t") : ".cmp-dg.o";
          const num = d.style === "blocks" ? right.querySelector(".cmp-tnum .cmp-num") : cmpAll(right, ".cmp-dg");
          return [ { at: { w: 0 }, fn(){ cmpFlash(cmpAll(right, sel)); } },
                   { at: { w: -1, after: "बड़ी" }, fn(){ cmpFlash(num); right.classList.add("cmp-outline"); T.after(600, ()=>{ if(!solved) placeNudge(right); }); } } ];
        }
        return [];
      };
      cards.forEach(c => c.addEventListener("click", ()=>{
        if(!active || solved || c.classList.contains("cmp-off")) return;
        if(c === right){
          solved = true; active = false; cmpIdleStop(); stopNudge(); stopAudio(); cmpClear(root, "cmp-pulse"); holdTurn(true);
          cmpGood(c); cmpSignal(slide, wrongs === 0); cmpAnswered(slide, true, wrongs + 1, bigN);
          if(revealed){ T.after(cmpMs(900), ()=> cmpSolved(T, false)); return; }   // after the shown answer: no VO (the shell's rule)
          cmpSay(T, A.correct, ()=> cmpSolved(T, wrongs === 0));
          return;
        }
        const k = wrongs++; cmpWrongSignal(slide); cmpAnswered(slide, false, wrongs, +c.dataset.n);
        cmpBad(c); holdTurn(true);
        const rung = Math.min(k, rungs.length - 1);
        active = false;
        T.after(450, ()=>{ setSwMood("hint"); const cues = show(shows[rung], rung);
          cmpSay(T, rungs[rung], ()=>{ cmpClear(root, "cmp-dim"); setSwMood("point"); arm(); }, cues); });
      }));
      setSwMood("talk"); holdTurn(true);
      /* round 3.21 (QA checklist: "options ... come one by one accompanied with some SFX"): the cards pop in one by one,
         each with the repo's bloop, and the question is asked once the last has landed (the repo's order) */
      root.classList.add("cmp-entering");
      T.after(cmpMs(200), ()=> cmpOptsIn(T, cards, ()=>{
        cmpSay(T, A.prompt, ()=>{ cards.forEach(c => c.classList.remove("cmp-pre")); setSwMood("point"); arm(); }); }));
      state.replayAudio = ()=>{ if(active) cmpSay(T, A.prompt, ()=>{}); };
    }
  },

  /* deck slides 12-14 — put the right symbol between two numbers (tap OR drag a symbol button).
     WA1: symbol enters, wiggles, returns; open sides of both buttons glow equally.
     WA2: dimmed hint pop-up with दहाई–इकाई columns; return arrow enabled when the hint finishes.
     WA3: the right symbol is placed automatically, its open side glows toward the bigger number; Next. */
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
      const bigEl = root.querySelector(d.left > d.right ? ".cmp-xnum.l" : ".cmp-xnum.r");
      let active = false, wrongs = 0, solved = false, busy = false;
      root.classList.add("cmp-pre");
      const arm = ()=>{ active = true; busy = false; holdTurn(false); cmpIdle(T, null, ()=>{ if(active && !busy) cmpReask(T, A.prompt, btns); }); };
      /* fly a copy of the button's symbol into the blank */
      const flyIn = (btn, cb)=>{
        const sc = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
        const rb = btn.getBoundingClientRect(), rz = blank.getBoundingClientRect();
        const fly = cmpEl(`<span class="cmp-fly">${cmpSym(btn.dataset.s)}</span>`);
        blank.appendChild(fly);
        fly.style.transform = `translate(${(rb.left + rb.width / 2 - rz.left - rz.width / 2) / sc}px, ${(rb.top + rb.height / 2 - rz.top - rz.height / 2) / sc}px) scale(.9)`;
        void fly.offsetWidth; fly.classList.add("go"); fly.style.transform = "";
        btn.classList.add("cmp-used");
        T.after(520, ()=> cb(fly));
      };
      const place = (btn)=>{
        if(!active || busy || solved) return;
        busy = true; cmpIdleStop(); stopAudio(); holdTurn(true);
        const ok = btn.dataset.s === d.correct;
        cmpAnswered(slide, ok, wrongs + 1, btn.dataset.s);
        flyIn(btn, (fly)=>{
          if(ok){
            solved = true; active = false; blank.classList.add("filled"); btn.classList.remove("cmp-used");
            cmpGood(root.querySelector(".cmp-expr")); cmpSignal(slide, wrongs === 0);
            btns.forEach(b => b.classList.add("cmp-off"));
            /* "शाबाश! चौंसठ, इकसठ से बड़ी…": each part flashes as it is read (round 3.13) */
            cmpSay(T, A.correct, ()=> cmpSolved(T, wrongs === 0), [
              { at: { w: 1 }, fn(){ cmpFlash(root.querySelector(".cmp-xnum.l")); } },
              { at: { w: 2 }, fn(){ cmpFlash(root.querySelector(".cmp-xnum.r")); } },
              { at: { w: 3 }, fn(){ cmpFlash(blank.querySelector(".cmp-sym")); } } ]);
            return;
          }
          const k = wrongs++; cmpWrongSignal(slide);
          sfxWrongSoft(); setSwMood("tryagain"); cmpWiggle(fly);
          T.after(500, ()=> setSwMood("hint"));
          T.after(650, ()=>{ fly.classList.add("back"); btn.classList.remove("cmp-used"); T.after(380, ()=> fly.remove()); });
          if(k === 0){
            T.after(800, ()=>{   // "चिह्न का मुँह…": the dotted V on both buttons, on the word "मुँह"
              cmpSay(T, A.wa1, ()=>{ btns.forEach(b => b.querySelector(".cmp-sym").classList.remove("cmp-open-on")); setSwMood("point"); arm(); },
                [ { at: "मुँह", fn(){ cmpMouthOn(btns.map(b => b.querySelector(".cmp-sym"))); } } ]); });
          } else if(k === 1){
            T.after(800, hintPopup);
          } else {
            T.after(800, reveal);
          }
        });
      };
      const hintPopup = ()=>{
        active = false;
        const ov = cmpEl(`<div class="cmp-overlay"><div class="cmp-pop">
          <div class="cmp-pop-boards">${cmpBoard(d.left, "pop")}${cmpBoard(d.right, "pop")}</div>
          <button class="cmp-return" disabled aria-label="वापस">${'<svg viewBox="0 0 48 48"><path d="M20 12 L8 24 L20 36 M9 24 H40" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>'}</button>
        </div></div>`);
        $("stage").appendChild(ov); $("stage").classList.add("cmp-dimmed");
        requestAnimationFrame(()=> ov.classList.add("show"));
        const ret = ov.querySelector(".cmp-return");
        const steps = d.hint_steps || ["tens"];
        const cues = [{ at: "दहाई", fn(){ cmpFlash(cmpAll(ov, ".cmp-rod")); } }];
        if(steps.indexOf("ones") >= 0) cues.push({ at: "अब इकाई", fn(){ cmpFlash(cmpAll(ov, ".cmp-cube")); } });
        setSwMood("hint");
        cmpSay(T, A.hint, ()=>{
          ret.disabled = false; ret.classList.add("on"); setSwMood("point"); holdTurn(false);   // the arrow waits for the child
          cmpIdle(T, null, ()=> cmpIdlePulse(ret));
        }, cues);
        ret.onclick = ()=>{
          if(ret.disabled) return; cmpIdleStop();
          ov.classList.remove("show"); $("stage").classList.remove("cmp-dimmed"); T.after(260, ()=> ov.remove());
          arm();                       // both symbol buttons are live again the moment the pop-up closes
          cmpSay(T, A.return, null);
        };
      };
      const reveal = ()=>{
        active = false; solved = true;
        const btn = btns.find(b => b.dataset.s === d.correct);
        btns.forEach(b => b.classList.add("cmp-off"));
        let placedSym = false, voDone = false;   // Next only once the explanation has ended AND the symbol sits in the blank
        const maybeNext = ()=>{ if(placedSym && voDone){ setSwMood("point"); cmpNavOn(T, false); } };
        const placeIt = ()=>{ if(placedSym || blank.querySelector(".cmp-fly")) return;
          flyIn(btn, ()=>{ blank.classList.add("filled"); btn.classList.remove("cmp-used"); placedSym = true; maybeNext(); }); };
        /* "चौंसठ, इकसठ से बड़ी संख्या है। इसलिए यह चिह्न आएगा।" — each number flashes as it is named, the symbol flies in
           on "इसलिए" and flashes on "चिह्न" (round 3.13: no glow that stays on) */
        cmpSay(T, A.reveal, ()=>{ voDone = true; placeIt(); maybeNext(); }, [
          { at: { w: 0 }, fn(){ cmpFlash(root.querySelector(".cmp-xnum.l")); } },
          { at: { w: 1 }, fn(){ cmpFlash(root.querySelector(".cmp-xnum.r")); } },
          { at: "इसलिए", fn: placeIt },
          { at: "चिह्न", fn(){ cmpFlash(blank.querySelector(".cmp-fly .cmp-sym")); } } ]);
        GameBus.emit("answer_revealed", { slide_id: slide.id, phase: slide.phase, attempts: wrongs });
      };
      /* tap a button, or drag it onto the blank */
      btns.forEach(btn => {
        let sx = 0, sy = 0, drag = false, down = false;
        btn.addEventListener("pointerdown", (e)=>{ if(!active || busy) return; down = true; drag = false; sx = e.clientX; sy = e.clientY; btn.setPointerCapture(e.pointerId); });
        btn.addEventListener("pointermove", (e)=>{ if(!down) return;
          const sc = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
          const dx = (e.clientX - sx) / sc, dy = (e.clientY - sy) / sc;
          if(!drag && Math.hypot(dx, dy) > 10) drag = true;
          if(drag){ btn.style.transform = `translate(${dx}px,${dy}px) scale(1.06)`; btn.classList.add("dragging"); } });
        btn.addEventListener("pointerup", (e)=>{ if(!down) return; down = false;
          btn.style.transform = ""; btn.classList.remove("dragging");
          if(!drag){ place(btn); return; }
          const r = blank.getBoundingClientRect();
          if(e.clientX > r.left - 30 && e.clientX < r.right + 30 && e.clientY > r.top - 30 && e.clientY < r.bottom + 30) place(btn); });
        btn.addEventListener("pointercancel", ()=>{ down = false; btn.style.transform = ""; btn.classList.remove("dragging"); });
      });
      /* round 3.15 (user, on G04/G05): the question is on screen from the start; the two symbol buttons come in one
         by one as the VO says "चुनिए"; taps open when the line ends */
      const showBtns = ()=> btns.forEach((b, i)=> T.after(cmpMs(i * 260), ()=>{ b.classList.add("cmp-btn-in"); cmpBloop(i, i === btns.length - 1); }));
      setSwMood("talk");
      holdTurn(true);
      cmpSay(T, A.prompt, ()=>{ btns.forEach(b => b.classList.add("cmp-btn-in")); root.classList.remove("cmp-pre"); setSwMood("point"); arm(); },
        [ { at: "चुनिए", fn: showBtns } ]);
      state.replayAudio = ()=>{ if(active && !busy) cmpSay(T, A.prompt, ()=>{}); };
    }
  },

  /* deck slides 15-16 — pick the number that is less than / greater than a reference ("__ < 41", "49 < __") */
  CMP_REF_PICK: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data, A = slide.audio;
      cmpPlain(T, slide); state.ownsAudio = true;
      const refHTML = `<span class="cmp-ref-num">${cmpNum(d.ref)}</span>`;
      const blankHTML = `<span class="cmp-ref-blank"></span>`;
      const root = cmpEl(`<div class="cmp-panel cmp-refpick">
        <div class="cmp-ref">${d.relation === "less" ? blankHTML + cmpSym("<", "ref") + refHTML : refHTML + cmpSym("<", "ref") + blankHTML}</div>
        <div class="cmp-opts">${d.options.map(n => `<button class="cmp-opt" data-n="${n}">${n}</button>`).join("")}</div></div>`);
      host.appendChild(root);
      const opts = cmpAll(root, ".cmp-opt"), ref = root.querySelector(".cmp-ref-num"), blank = root.querySelector(".cmp-ref-blank");
      const right = opts.find(o => +o.dataset.n === d.answer);
      let active = false, wrongs = 0, solved = false, revealed = false;
      root.classList.add("cmp-pre");
      const arm = ()=>{ active = true; holdTurn(false); cmpIdle(T, null, ()=>{ if(!active) return; if(revealed) cmpIdlePulse([right]); else cmpReask(T, A.prompt, opts.filter(o => !o.classList.contains("cmp-off"))); }); };
      opts.forEach(o => o.addEventListener("click", ()=>{
        if(!active || solved || o.classList.contains("cmp-off")) return;
        if(o === right){
          solved = true; active = false; cmpIdleStop(); stopNudge(); stopAudio(); cmpClear(root, "cmp-pulse cmp-hl-dg cmp-glow-num"); holdTurn(true);
          cmpGood(o); cmpSignal(slide, wrongs === 0); cmpAnswered(slide, true, wrongs + 1, d.answer);
          blank.textContent = d.answer; blank.classList.add("filled");
          if(revealed){ T.after(cmpMs(900), ()=> cmpSolved(T, false)); return; }
          cmpSay(T, A.correct, ()=> cmpSolved(T, wrongs === 0));
          return;
        }
        const k = wrongs++; cmpWrongSignal(slide); cmpAnswered(slide, false, wrongs, +o.dataset.n); cmpBad(o); holdTurn(true);
        active = false;
        if(k === 0){ T.after(450, ()=>{ setSwMood("hint"); cmpSay(T, A.wa1, ()=>{ setSwMood("point"); arm(); }); }); }
        else if(k === 1){   // same-screen hint: 41 → its tens digit → its ones digit, in sync with the VO
          T.after(450, ()=>{ setSwMood("hint"); cmpSay(T, A.hint, ()=>{ cmpSay(T, A.return, ()=>{ setSwMood("point"); arm(); }); }, [
            { at: { w: 0 }, fn(){ cmpFlash(ref); } },                                   // "इकतालीस"
            { at: d.cue_tens, fn(){ cmpFlash(ref.querySelector(".t")); } },            // "चार दहाई"
            { at: d.cue_ones, fn(){ cmpFlash(ref.querySelector(".o")); } }             // "एक इकाई"
          ]); });
        } else {            // show answer: outline the right card, disable the others; the child taps it
          revealed = true;
          opts.forEach(x => { if(x !== right) x.classList.add("cmp-off"); });
          right.classList.add("cmp-outline"); T.after(600, ()=>{ if(!solved) placeNudge(right); });
          GameBus.emit("answer_revealed", { slide_id: slide.id, phase: slide.phase, attempts: wrongs });
          T.after(450, ()=> cmpSay(T, A.reveal, ()=>{ setSwMood("point"); arm(); }));
        }
      }));
      setSwMood("talk");
      holdTurn(true);
      /* round 3.16: the question is there from the start; when the line ends the options come in one by one */
      cmpSay(T, A.prompt, ()=> cmpOptsIn(T, opts, ()=>{ root.classList.remove("cmp-pre"); setSwMood("point"); arm(); }));
      state.replayAudio = ()=>{ if(active) cmpSay(T, A.prompt, ()=>{}); };
    }
  },

  /* deck slide 17 — which statement is true? (45 < 54 vs 45 > 54) */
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
      const arm = ()=>{ active = true; holdTurn(false); cmpIdle(T, null, ()=>{ if(!active) return; if(revealed) cmpIdlePulse([right]); else cmpReask(T, A.prompt, cards); }); };
      cards.forEach(c => c.addEventListener("click", ()=>{
        if(!active || solved || c.classList.contains("cmp-off")) return;
        if(c === right){
          solved = true; active = false; cmpIdleStop(); stopNudge(); stopAudio(); cmpClear(root, "cmp-pulse cmp-hl-dg cmp-open-on"); holdTurn(true);
          cmpGood(c); cmpSignal(slide, wrongs === 0); cmpAnswered(slide, true, wrongs + 1, c.dataset.s);
          if(revealed){ T.after(cmpMs(900), ()=> cmpSolved(T, false)); return; }
          const parts = [c.querySelector(".cmp-xnum.l"), c.querySelector(".cmp-sym"), c.querySelector(".cmp-xnum.r")];
          /* "शाबाश! पैंतालीस, चौवन से छोटा है।" — 45, 54, then the symbol, each as it is read */
          cmpSay(T, A.correct, ()=> cmpSolved(T, wrongs === 0), [
            { at: { w: 1 }, fn(){ cmpFlash(parts[0]); } },
            { at: { w: 2 }, fn(){ cmpFlash(parts[2]); } },
            { at: { w: 3 }, fn(){ cmpFlash(parts[1]); } }
          ]);
          return;
        }
        const k = wrongs++; cmpWrongSignal(slide); cmpAnswered(slide, false, wrongs, c.dataset.s); cmpBad(c); holdTurn(true);
        active = false;
        if(k === 0){   // both cards' open sides glow equally, then both cards' numbers pulse — no answer marked
          T.after(450, ()=>{ setSwMood("hint"); cmpSay(T, A.wa1, ()=>{ cmpClear(root, "cmp-open-on"); setSwMood("point"); arm(); }, [
            { at: "मुँह", fn(){ cmpMouthOn(cmpAll(root, ".cmp-sym")); } },
            { at: "ध्यान से", fn(){ cmpFlash(cmpAll(root, ".cmp-xnum")); } }
          ]); });
        } else {       // show answer: 4 and 5, then <; outline the right card; disable the wrong one
          revealed = true; wrong.classList.add("cmp-off"); T.after(1200, ()=>{ if(!solved) placeNudge(right); });
          GameBus.emit("answer_revealed", { slide_id: slide.id, phase: slide.phase, attempts: wrongs });
          /* "चार दहाई, पाँच दहाई से कम हैं। इसलिए पैंतालीस, चौवन से छोटा है।" */
          T.after(450, ()=> cmpSay(T, A.reveal, ()=>{ setSwMood("point"); arm(); }, [
            { at: { w: 0 }, fn(){ cmpFlash(right.querySelector(".cmp-xnum.l .cmp-dg.t")); } },
            { at: { w: 2 }, fn(){ cmpFlash(right.querySelector(".cmp-xnum.r .cmp-dg.t")); } },
            { at: "इसलिए", fn(){ right.classList.add("cmp-outline"); } },
            { at: { w: 1, after: "इसलिए" }, fn(){ cmpFlash(right.querySelector(".cmp-xnum.l")); } },
            { at: { w: 2, after: "इसलिए" }, fn(){ cmpFlash(right.querySelector(".cmp-xnum.r")); } },
            { at: { w: 3, after: "इसलिए" }, fn(){ cmpFlash(right.querySelector(".cmp-sym")); } }
          ]));
        }
      }));
      setSwMood("talk");
      holdTurn(true);
      /* round 3.17 (user: "show the screen P03 option already"): the two cards are there as the screen opens — they
         rise in one by one straight away (0.15 s, 0.41 s), not after the 8.4 s line; taps open when the line ends */
      T.after(cmpMs(150), ()=> cmpOptsIn(T, cards, ()=>{}));
      cmpSay(T, A.prompt, ()=>{ cards.forEach(c => c.classList.add("cmp-opt-in")); root.classList.remove("cmp-pre"); setSwMood("point"); arm(); });
      state.replayAudio = ()=>{ if(active) cmpSay(T, A.prompt, ()=>{}); };
    }
  },

  /* deck slides 18-19 — drag each number into "N से बड़ी" / "N से छोटी". Wrong attempts are tracked PER
     NUMBER. A drop outside both boxes just returns the card (not an error). */
  CMP_SORT: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data, A = slide.audio, P = d.pivot;
      cmpPlain(T, slide); state.ownsAudio = true;
      const root = cmpEl(`<div class="cmp-panel cmp-sort plain">
        <div class="cmp-bins">
          <div class="cmp-bin big" data-k="big"><div class="cmp-bin-lbl">${d.labels[0]}</div><div class="cmp-bin-in"></div></div>
          <div class="cmp-bin small" data-k="small"><div class="cmp-bin-lbl">${d.labels[1]}</div><div class="cmp-bin-in"></div></div>
        </div>
        <div class="cmp-chips">${d.items.map(n => `<div class="cmp-chip-slot"><button class="cmp-chip" data-n="${n}">${cmpNum(n)}</button></div>`).join("")}</div>
      </div>`);
      host.appendChild(root);
      const bins = cmpAll(root, ".cmp-bin"), chips = cmpAll(root, ".cmp-chip");
      const binFor = n => root.querySelector(n > P ? ".cmp-bin.big" : ".cmp-bin.small");
      const wrongBy = {};
      let active = false, busy = false, placed = 0, firstTryAll = true, forced = null;
      bins.forEach(b => b.classList.add("cmp-pre")); chips.forEach(c => c.classList.add("cmp-pre"));
      const remaining = ()=> chips.filter(c => !c.classList.contains("placed"));
      const arm = ()=>{ active = true; busy = false; holdTurn(false); cmpIdle(T, null, ()=>{ if(!active || busy) return; if(forced){ cmpIdlePulse([forced, binFor(+forced.dataset.n)]); } else cmpReask(T, A.prompt, remaining()); }); };
      const sc = ()=> parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
      const comparePop = (n, cb)=>{   // enlarge the card beside the pivot; tens digits highlighted equally
        const eq = TENS(n) === TENS(P);
        const pop = cmpEl(`<div class="cmp-cmp-pop"><span class="cmp-cmp-card">${cmpNum(n)}</span><span class="cmp-cmp-vs">?</span><span class="cmp-cmp-card piv">${cmpNum(P)}</span></div>`);
        root.appendChild(pop); requestAnimationFrame(()=> pop.classList.add("show"));
        const id = eq ? A.hint_equal_tens : A.hint;
        /* round 3.13: the tens digits flash on "दहाई" / "देखिए", the ones on "इकाई" — once each, 1 s */
        const cues = eq ? [ { at: "दहाई", fn(){ cmpFlash(cmpAll(pop, ".cmp-dg.t")); } }, { at: "इकाई", fn(){ cmpFlash(cmpAll(pop, ".cmp-dg.o")); } } ]
                        : [ { at: "देखिए", fn(){ cmpFlash(cmpAll(pop, ".cmp-dg.t")); } } ];
        cmpSay(T, id, ()=>{ T.after(400, ()=>{ pop.classList.remove("show"); T.after(300, ()=> pop.remove()); cb(); }); }, cues);
      };
      const drop = (chip, bin)=>{
        const n = +chip.dataset.n, want = binFor(n);
        if(!bin){ chip.style.transform = ""; return; }                    // outside both boxes: just return
        if(forced && chip === forced && bin !== want){ chip.style.transform = ""; return; }   // WA3: only the right box accepts it
        if(bin === want){
          busy = true; cmpIdleStop(); stopAudio(); stopNudge(); holdTurn(true);
          chip.style.transform = ""; chip.classList.add("placed"); chip.classList.remove("cmp-pulse", "cmp-outline");
          bin.querySelector(".cmp-bin-in").appendChild(chip);
          if(chip === forced){ forced = null; cmpClear(root, "cmp-bin-hl"); }
          cmpRe(chip, "cmp-snap"); sfxCorrect(); setSwMood("happy");
          const first = !wrongBy[n]; if(!first) firstTryAll = false;
          cmpAnswered(slide, true, (wrongBy[n] || 0) + 1, n);
          GameBus.emit(d.signal_name || "gender_sort_correct", { slide_id: slide.id, phase: slide.phase, value: n, first_try: first, attempts: (wrongBy[n] || 0) + 1 });
          placed++;
          const vo = d.correct_vo === "explain" ? A.explain[String(n)] : A.correct;
          if(placed === d.items.length){
            active = false;
            recordResult(slide, firstTryAll);
            cmpSay(T, vo, ()=>{ bins.forEach(b => cmpRe(b, "cmp-bin-done")); setSwMood("happy");
              cmpSay(T, A.all_done, ()=> cmpSolved(T, firstTryAll)); });
          } else cmpSay(T, vo, ()=>{ setSwMood("point"); arm(); });
          return;
        }
        const k = (wrongBy[n] = (wrongBy[n] || 0) + 1);
        cmpWrongSignal(slide); cmpAnswered(slide, false, k, n); busy = true; active = false; cmpIdleStop(); holdTurn(true);
        sfxWrongSoft(); setSwMood("tryagain"); T.after(500, ()=> setSwMood("hint"));
        chip.style.transition = "transform .35s ease"; chip.style.transform = "";
        T.after(380, ()=>{ chip.style.transition = ""; cmpWiggle(chip); });
        if(k === 1){ T.after(400, ()=> cmpSay(T, A.wa1, ()=>{ setSwMood("point"); arm(); })); }
        else if(k === 2){ T.after(500, ()=>{ setSwMood("hint"); comparePop(n, ()=>{ setSwMood("point"); arm(); }); }); }
        else {
          forced = chip; want.classList.add("cmp-bin-hl"); chip.classList.add("cmp-outline"); T.after(900, ()=>{ if(forced === chip) placeNudge(chip); });
          GameBus.emit("answer_revealed", { slide_id: slide.id, phase: slide.phase, value: n });
          T.after(400, ()=> cmpSay(T, A.reveal[String(n)], ()=>{ setSwMood("point"); arm(); cmpPulse([chip, want]); }));
        }
      };
      chips.forEach(chip => {
        let sx = 0, sy = 0, down = false;
        chip.addEventListener("pointerdown", (e)=>{
          if(!active || busy || chip.classList.contains("placed")) return;
          if(forced && chip !== forced) return;   // after a show-answer, finish that card first
          down = true; sx = e.clientX; sy = e.clientY; chip.setPointerCapture(e.pointerId); chip.classList.add("dragging"); stopAudio();
        });
        chip.addEventListener("pointermove", (e)=>{ if(!down) return;
          chip.style.transform = `translate(${(e.clientX - sx) / sc()}px,${(e.clientY - sy) / sc()}px) scale(1.08)`;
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
      cmpSay(T, A.prompt, ()=>{ chips.forEach(c => c.classList.remove("cmp-pre")); setSwMood("point"); arm(); }, [
        { at: 0.18, fn(){ chips.forEach((c, i)=> T.after(i * 120, ()=>{ c.classList.add("cmp-showing"); cmpBloop(i, i === chips.length - 1); })); } },
        { at: d.cue_big, fn(){ cmpRe(root.querySelector(".cmp-bin.big"), "cmp-bin-say"); } },
        { at: d.cue_small, fn(){ cmpRe(root.querySelector(".cmp-bin.small"), "cmp-bin-say"); } }
      ]);
      state.replayAudio = ()=>{ if(active && !busy) cmpSay(T, A.prompt, ()=>{}); };
    }
  }
});

/* =====================================================================================
   SPACE_RACE — deck slides 20-22: pick a creature, fly up, clear 5 asteroid blockers by
   choosing < or >, reach the space station. Wrong = error sound only (no hint/VO/hand, ever).
   ===================================================================================== */
/* (round 3.20: the drawn rockets srShipSVG / SR_CREATURES are retired — the race uses the Mothership Drop pods, srPod) */
function srRock(seed){
  const pts = []; const N = 11;
  for(let i = 0; i < N; i++){
    const a = (Math.PI * 2 * i) / N, r = 46 + ((seed * 7 + i * 13) % 9) - 2;
    pts.push((60 + Math.cos(a) * r).toFixed(1) + "," + (60 + Math.sin(a) * r * 0.92).toFixed(1));
  }
  return `<svg class="sr-rock-svg" viewBox="0 0 120 120" aria-hidden="true">
    <polygon points="${pts.join(" ")}" fill="#8C93A8" stroke="#2E3348" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="${34 + seed % 7}" cy="36" r="8" fill="#6E748A"/><circle cx="86" cy="${40 + seed % 9}" r="6" fill="#6E748A"/>
    <circle cx="${40 + seed % 5}" cy="86" r="7" fill="#6E748A"/><circle cx="84" cy="82" r="5" fill="#6E748A"/>
    <path class="sr-crack" d="M60 14 L54 40 L66 56 L50 76 L60 106 M66 56 L92 64" fill="none" stroke="#1D2133" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}
/* (round 3.20: the drawn station SR_STATION is retired — the mothership is the station) */

/* soft procedural space music (no audio file needed) + applause */
function srMusicStart(){
  srMusicStop();
  const ac = _ac(); if(!ac) return null;
  const master = ac.createGain(); master.gain.value = 0.0; master.connect(ac.destination);
  master.gain.linearRampToValueAtTime(0.05, ac.currentTime + 2);
  const chords = [[220, 277.2, 329.6], [196, 246.9, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
  let k = 0, stop = false;
  const bar = ()=>{
    if(stop) return;
    const t = ac.currentTime, ch = chords[k++ % chords.length];
    ch.forEach(f => { const o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 1.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.2);
      o.connect(g).connect(master); o.start(t); o.stop(t + 4.3); });
    [0, 1, 2, 3].forEach(i => { const o = ac.createOscillator(), g = ac.createGain(); o.type = "triangle";
      o.frequency.value = ch[i % 3] * 2 * (i === 3 ? 1.5 : 1); const ts = t + 0.5 + i * 0.9;
      g.gain.setValueAtTime(0.0001, ts); g.gain.exponentialRampToValueAtTime(0.18, ts + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, ts + 0.8);
      o.connect(g).connect(master); o.start(ts); o.stop(ts + 0.85); });
  };
  bar(); const iv = setInterval(bar, 3600);
  CMP.music = { master, ac, muted: false, stop(){ stop = true; clearInterval(iv); try{ master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(0, ac.currentTime, 0.2); }catch(e){} setTimeout(()=>{ try{ master.disconnect(); }catch(e){} }, 800); } };
  return CMP.music;
}
function srMusicStop(){ if(CMP.music){ CMP.music.stop(); CMP.music = null; } }
function srMute(on){ const m = CMP.music; if(!m) return; m.muted = on; m.master.gain.cancelScheduledValues(m.ac.currentTime); m.master.gain.setTargetAtTime(on ? 0 : 0.05, m.ac.currentTime, 0.15); }
function srApplause(){
  const ac = _ac(); if(!ac) return;
  const len = ac.sampleRate * 2.6, buf = ac.createBuffer(1, len, ac.sampleRate), ch = buf.getChannelData(0);
  for(let i = 0; i < len; i++){ const t = i / ac.sampleRate; const clap = (Math.sin(t * 61) + Math.sin(t * 37 + 1) + Math.sin(t * 23 + 2)) > 1.6 ? 1 : 0.25;
    ch[i] = (Math.random() * 2 - 1) * clap * Math.min(1, t * 3) * Math.max(0, 1 - t / 2.6); }
  const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = buf; bp.type = "bandpass"; bp.frequency.value = 1800; bp.Q.value = 0.8; g.gain.value = 0.22;
  src.connect(bp).connect(g).connect(ac.destination); src.start();
}

/* ---------------- round 3.20: the Mothership Drop art (2_MOCKUPS/art_mothership_drop; files in assets/sr) ----------------
   srPod: a creature's racer pod — its blink sheet (open / half / closed / half) and the looping engine-flame sheet,
   both CSS sprites. Sized by --pw on the element (height = 1.5 × width; the flame hangs below the nozzle). */
const SR_A = n => `assets/sr/${n}.${IMG_EXT}`;
function srPod(id){
  return `<span class="sr-pod"><i class="sr-pflame" style="background-image:url('${SR_A("sp_flame")}')"></i><i class="sr-pbody" style="background-image:url('${SR_A("sp_pod_blink_" + id)}')"></i></span>`;
}
/* srIntro: the opening shot, built from the layered assets and driven by ONE GSAP timeline.
   A camera {x, y, z} moves every layer; a layer of depth d is drawn at scale 1 + (z − 1)·d and shifted by −camera·d,
   so far layers move less than near ones (the parallax). Sprites (ship lights, beam shimmer, flames, blinks, landing
   puffs) step on GSAP's ticker. `done` runs once when the shot ends (or is skipped); leave() fades it away.
   Skips: a tap after the first second; a replay of the race (CMP.srSeen); reduced motion; no GSAP. */
function srIntro(T, root, ids, done){
  const wrap = cmpEl(`<div class="sr-intro" aria-hidden="true"><div class="sr-iworld"></div></div>`);
  root.insertBefore(wrap, root.querySelector(".sr-select"));
  let called = false;
  const finish = ()=>{ if(called) return; called = true; CMP.srSeen = true; done(); };
  if(typeof gsap === "undefined"){ wrap.remove(); finish(); return { leave(){} }; }
  const world = wrap.firstElementChild, W = root.clientWidth || 1333, H = root.clientHeight || 750;
  const cam = { x: 0, y: -60, z: 1.2 }, shake = { x: 0, y: 0 }, layers = [], sprites = [];
  const px = v => v + "px";
  const div = (cls, p, st)=>{ const e = document.createElement("div"); e.className = cls; if(st) Object.assign(e.style, st); p.appendChild(e); return e; };
  const layer = d =>{ const e = div("sr-il", world); layers.push({ e, d }); return e; };
  const piece = (n, p, x, y, w, h)=>{ const i = new Image(); i.className = "sr-ip"; i.src = SR_A(n); i.alt = ""; i.draggable = false;
    Object.assign(i.style, { left: px(x), top: px(y), width: px(w), height: px(h) }); p.appendChild(i); return i; };
  const sprite = (n, p, x, y, w, h, frames, fps, mode)=>{ const e = div("sr-isp", p, { left: px(x), top: px(y), width: px(w), height: px(h) });
    const i = new Image(); i.src = SR_A(n); i.alt = ""; i.draggable = false; i.style.width = px(frames * w); e.appendChild(i);
    const s = { e, i, w, frames, fps, mode: mode || "loop", frame: -1, off: 0 }; sprites.push(s); return s; };
  const tile = (n, p, size, op)=> div("sr-itile", p, { backgroundImage: `url("${SR_A(n)}")`, backgroundSize: px(size), opacity: op });

  /* the layers, back to front (positions in action-plane units; the moon's horizon is at y ≈ 2020) */
  tile("l1_stars_far", layer(.08), 1500, .85);
  const neb = layer(.28);
  piece("l2_nebula_purple", neb, -1400, -650, 1600, 800); piece("l2_nebula_teal", neb, 100, -350, 1400, 700);
  piece("l2_nebula_magenta", neb, -650, 500, 1800, 600); tile("l2_stars_warm", neb, 1800, .65);
  piece("l3_planet_blue", layer(.55), 420, 0, 220, 220);
  const act = layer(1);
  piece("l4_moon_surface", act, -2048, 1700, 4096, 1024);
  [-215, 215].forEach(x => div("sr-ilane", act, { left: px(x), top: "2070px" }));
  div("sr-istart", act);
  const beam = div("sr-ig sr-ibeam", act, { left: "-640px", top: "-100px", width: "1280px", height: "2250px" });
  piece("l4_ship_beam", beam, 0, 0, 1280, 2250); sprite("sp_beam_shimmer", beam, 0, 0, 1280, 2250, 4, 10);
  const ship = div("sr-ig sr-iship", act, { left: "-400px", top: "-270px" });
  piece("l4_ship_belly_glow", ship, 0, 0, 800, 240); piece("l4_ship_hull", ship, 0, 0, 800, 240);
  piece("l4_ship_canopy", ship, 0, 0, 800, 240); sprite("l4_ship_lights", ship, 0, 0, 800, 240, 4, 8);
  const drops = [];
  ids.forEach((id, i)=>{
    const x = [-430, 0, 430][i];
    piece("l4_launch_pad", act, x - 128, 1988, 256, 80);
    const g = div("sr-ig sr-ipod", act, { left: px(x - 80), top: "1824px", width: "160px", height: "240px" });
    const flame = sprite("sp_flame", g, 52, 200, 56, 96, 6, 12);
    sprite("sp_pod_blink_" + id, g, 0, 0, 160, 240, 4, 8, "blink").off = i * .8;
    sprite("sp_land_puff", act, x - 150, 1950, 300, 150, 6, 18, "puff").off = 5.3 + i * .18;
    drops.push({ g, flame: flame.e });
  });
  tile("l5_dust", layer(1.35), 1700, .45);

  let clock = 0;
  const tl = gsap.timeline({ onComplete: finish });
  const render = ()=>{
    layers.forEach(({ e, d })=>{ const s = 1 + (cam.z - 1) * d;
      e.style.transform = `translate3d(${W / 2 + shake.x}px,${H / 2 + shake.y}px,0) scale(${s}) translate(${-cam.x * d}px,${-cam.y * d}px)`; });
    const t = tl.time();
    sprites.forEach(s =>{
      let f;
      if(s.mode === "blink"){ const c = (clock + s.off) % 3.25; f = c < 2.75 ? 0 : Math.floor((c - 2.75) * 8); }
      else if(s.mode === "puff"){ f = Math.floor((t - s.off) * s.fps); s.e.style.opacity = t >= s.off && f < s.frames ? "1" : "0"; }
      else f = Math.floor(clock * s.fps) % s.frames;
      f = Math.max(0, Math.min(s.frames - 1, f));
      if(f !== s.frame){ s.i.style.transform = `translate3d(${-f * s.w}px,0,0)`; s.frame = f; }
    });
  };
  /* the shot: arrival (0–2 s) · beam (2 s) · zoom out (2.6–4 s) · dive to the pads (4–5.5 s) · pods land (4.5–5.7 s) */
  tl.set(ship, { y: -1050 }, 0).set(beam, { opacity: 0, scaleY: .75 }, 0)
    .to(cam, { y: -150, duration: 1.8, ease: "power2.out" }, 0)
    .to(ship, { y: 0, duration: 1.7, ease: "power3.out" }, .2)
    .to(shake, { keyframes: [{ x: 12 }, { x: -10 }, { x: 7 }, { x: -3 }, { x: 0 }], duration: .45, ease: "none" }, 1.75)
    .to(beam, { opacity: .85, scaleY: 1, duration: .4, ease: "power2.out" }, 2)
    .to(cam, { y: 900, z: .30, duration: 1.4, ease: "power2.inOut" }, 2.6)
    .to(cam, { y: 1770, z: 1, duration: 1.5, ease: "power3.inOut" }, 4)
    .to(beam, { opacity: .16, duration: .6, ease: "power2.out" }, 5.5);
  drops.forEach(({ g, flame }, i)=>{
    tl.set(g, { y: -700, opacity: 0 }, 0)
      .to(g, { y: 0, duration: .8, ease: "bounce.out" }, 4.5 + i * .18)
      .to(g, { opacity: 1, duration: .18, ease: "power1.out" }, 4.5 + i * .18)
      .to(flame, { opacity: 0, duration: .25 }, 5.3 + i * .18);
  });
  tl.to({}, { duration: .35 }, 5.95);
  const tick = (time, delta)=>{
    if(!T.alive() || !wrap.isConnected){ gsap.ticker.remove(tick); tl.kill(); return; }
    if(!document.hidden) clock += Math.min(delta, 50) / 1000;
    render();
  };
  gsap.ticker.add(tick);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(CMP.srSeen || reduce) tl.progress(1);                              // replay / reduced motion: straight to the landed pods
  else wrap.addEventListener("pointerdown", ()=>{ if(tl.time() > 1) tl.progress(1); });   // tap to skip, after the first second
  render();
  return { leave(){ gsap.to(wrap, { opacity: 0, duration: .6, ease: "power1.out", onComplete(){ wrap.remove(); } }); } };
}

SlideModules.SPACE_RACE = {
  mount(host, slide){
    const T = cmpSession(), d = slide.data, A = slide.audio;
    state.ownsAudio = true;
    $("stage").classList.add("cmp-game"); document.body.classList.add("cmp-game");
    cmpNavOff(); $("navBtn").style.display = "none";
    if(BGM.el) BGM.el.muted = true;      // the race has its own soft space music (the deck); the lesson track rests meanwhile
    const root = cmpEl(`<div class="sr-root">
      <div class="sr-sky"><div class="sr-stars s1"></div><div class="sr-stars s2"></div><div class="sr-deco"></div></div>
      <div class="sr-top">
        <div class="sr-progress">${d.blockers.map(()=> '<span class="sr-step"></span>').join("")}</div>
        <button class="sr-sound" aria-label="संगीत"><span class="on">🔊</span><span class="off">🔇</span></button>
      </div>
      <div class="sr-station"><div class="sr-ms">
        <i class="sr-msbeam" style="background-image:url('${SR_A("l4_ship_beam")}')"></i><i class="sr-msshim" style="background-image:url('${SR_A("sp_beam_shimmer")}')"></i>
        <img src="${SR_A("l4_ship_belly_glow")}" alt="" draggable="false"><img src="${SR_A("l4_ship_hull")}" alt="" draggable="false">
        <img src="${SR_A("l4_ship_canopy")}" alt="" draggable="false"><i class="sr-mslights" style="background-image:url('${SR_A("l4_ship_lights")}')"></i>
      </div></div>
      <div class="sr-blocker"></div>
      <div class="sr-lanes"></div>
      <div class="sr-dust"></div>
      <div class="sr-panel"><button class="sr-btn" data-s="<">${cmpSym("<")}</button><button class="sr-btn" data-s=">">${cmpSym(">")}</button></div>
      <div class="sr-select">
        <div class="sr-title">${slide.prompt_hi}</div>
        <div class="sr-carousel">
          <div class="sr-ring">${d.creatures.map(c => `<button class="sr-card" data-id="${c.id}">${srPod(c.id)}</button>`).join("")}</div>
          <button class="sr-arrow l" aria-label="पिछला"><svg viewBox="0 0 40 40"><path d="M25 8 L13 20 L25 32"/></svg></button>
          <button class="sr-arrow r" aria-label="अगला"><svg viewBox="0 0 40 40"><path d="M15 8 L27 20 L15 32"/></svg></button>
        </div>
        <div class="sr-name"></div>
        <button class="sr-go" disabled>शुरू करें</button>
      </div>
    </div>`);
    host.appendChild(root);
    const sel = root.querySelector(".sr-select"), go = sel.querySelector(".sr-go");
    const lanes = root.querySelector(".sr-lanes"), blockerEl = root.querySelector(".sr-blocker");
    const btns = cmpAll(root, ".sr-btn"), steps = cmpAll(root, ".sr-step"), panel = root.querySelector(".sr-panel");
    const sky = root.querySelector(".sr-sky"), deco = root.querySelector(".sr-deco");
    const station = root.querySelector(".sr-station");
    let picked = null, idx = 0, inputOpen = false, wrongs = 0, speed = 0, target = 0, y = 0, raf = 0, last = 0;
    const dust = root.querySelector(".sr-dust"), s1 = sky.querySelector(".s1"), s2 = sky.querySelector(".s2");
    /* round 3.22 (user: "glitching"): the star / dust layers no longer repaint their background every frame. Each layer
       is one tile taller than the screen and slides on the GPU (translate3d), wrapping by exactly one tile (seamless).
       The racers' lead is eased toward its target every frame here too (it used to restart a 1.1 s `top` transition
       every 0.5 s, which stepped). */
    const slide3d = (el, v, h)=>{ el.style.transform = `translate3d(0,${(((v % h) + h) % h).toFixed(2)}px,0)`; };
    let shipEls = [];
    const shown = {};

    /* background scroll (stars + drifting planets/asteroids) */
    const decoItems = [];
    const addDeco = (top)=>{
      const kinds = ["planet p1", "planet p2", "pb", "neb nebp", "neb nebt", "neb nebm", "mini", "mini"];
      const k = kinds[(Math.random() * kinds.length) | 0];
      const el = document.createElement("span"); el.className = "sr-d " + k;
      el.dataset.k = k.indexOf("neb") === 0 ? .45 : .9;      /* clouds are far away: they scroll at half speed */
      const side = Math.random() < 0.5;   // keep decoration at the edges, away from the question + controls
      el.style.left = (side ? 2 + Math.random() * 12 : 82 + Math.random() * 13) + "%";
      el.dataset.y = top; deco.appendChild(el); decoItems.push(el);
    };
    for(let i = 0; i < 4; i++) addDeco(-100 + i * 220);
    const loop = (t)=>{
      if(!T.alive()){ cancelAnimationFrame(raf); return; }
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t;
      speed += (target - speed) * Math.min(1, dt * 2.5);
      y += speed * dt;
      slide3d(s1, y * 0.35, 640); slide3d(s2, y * 0.7, 450);
      slide3d(dust, y * 1.35, 900);      /* foreground dust: faster than the ships (parallax) */
      shipEls.forEach(sh =>{ const id = sh.dataset.id, want = -(lead[id] || 0), cur = shown[id] === undefined ? want : shown[id];
        const nv = cur + (want - cur) * Math.min(1, dt * 2.6); shown[id] = nv; sh.style.translate = `0 ${nv.toFixed(2)}px`; });
      decoItems.slice().forEach(el => { const ny = +el.dataset.y + speed * dt * (+el.dataset.k || 0.9); el.dataset.y = ny; el.style.transform = `translateY(${ny}px)`;
        if(ny > 820){ el.remove(); decoItems.splice(decoItems.indexOf(el), 1); addDeco(-160 - Math.random() * 120); } });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    /* sound toggle (music only — VO always plays) */
    const sound = root.querySelector(".sr-sound");
    sound.onclick = ()=>{ const m = !sound.classList.contains("muted"); sound.classList.toggle("muted", m); srMute(m); sfxTap(); };
    srMusicStart();

    /* 1. character selection FIRST (round 3.22, user): a 3D carousel on a plain dark screen. The racers sit on a ring
       (GSAP turns it): the arrows, a swipe, or a tap on a side racer turns it; the racer in front is the choice and its
       name shows under it. «शुरू करें» → the picker fades away and the Mothership Drop intro plays, with the chosen
       racer landing in the middle lane, then the race starts on its own. */
    const cards = cmpAll(sel, ".sr-card"), N = cards.length, STEP = 360 / N, R = 420;
    const nameEl = sel.querySelector(".sr-name"), car = { rot: 0 };
    const arrows = cmpAll(sel, ".sr-arrow"), carousel = sel.querySelector(".sr-carousel");
    let pos = 0, touched = false, started = false, intro = null;
    const place = ()=> cards.forEach((c, i)=>{
      const th = (((i * STEP - car.rot) % 360) + 540) % 360 - 180, r = th * Math.PI / 180, k = (Math.cos(r) + 1) / 2;
      c.style.transform = `translate(-50%,-50%) translate3d(${(Math.sin(r) * R).toFixed(1)}px,0,${((Math.cos(r) - 1) * R * .5).toFixed(1)}px) rotateY(${(th * .22).toFixed(1)}deg)`;
      c.style.opacity = (.5 + .5 * k).toFixed(3); c.style.filter = `brightness(${(.62 + .38 * k).toFixed(3)})`; c.style.zIndex = Math.round(k * 100);
    });
    const setCur = ()=>{ const cur = ((pos % N) + N) % N; picked = cards[cur].dataset.id;
      cards.forEach((c, i)=> c.classList.toggle("on", i === cur)); nameEl.textContent = d.creatures[cur].name; cmpRe(nameEl, "pop"); };
    const spin = (p)=>{ if(started) return; pos = p; touched = true; setCur(); sfxTap();
      gsap.to(car, { rot: pos * STEP, duration: .65, ease: "back.out(1.3)", onUpdate: place, overwrite: true }); };
    arrows[0].onclick = ()=> spin(pos - 1);
    arrows[1].onclick = ()=> spin(pos + 1);
    let drag = null, dragged = false;
    carousel.addEventListener("pointerdown", e =>{ if(started || e.target.closest(".sr-arrow")) return; gsap.killTweensOf(car); drag = { x: e.clientX, rot: car.rot }; dragged = false; });
    const unhook = ()=>{ window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerup", onUp); };
    const onMove = e =>{ if(!T.alive()){ unhook(); return; } if(!drag) return; const sc = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1, dx = (e.clientX - drag.x) / sc;
      if(Math.abs(dx) > 10) dragged = true; if(dragged){ car.rot = drag.rot - dx * .45; place(); } };
    const onUp = ()=>{ if(!T.alive()){ unhook(); return; } if(!drag) return; drag = null; if(dragged) spin(Math.round(car.rot / STEP)); else gsap.to(car, { rot: pos * STEP, duration: .3, onUpdate: place }); };
    window.addEventListener("pointermove", onMove); window.addEventListener("pointerup", onUp);
    cards.forEach((c, i)=> c.onclick = ()=>{ if(dragged || started) return; const cur = ((pos % N) + N) % N, dd = ((i - cur) % N + N) % N;
      if(dd === 1) spin(pos + 1); else if(dd === N - 1) spin(pos - 1); else sfxTap(); });
    /* the opening: the ring spins in (a bloop per racer passing the front), then the line, then शुरू करें goes live */
    setCur(); car.rot = -2 * 360 / N * 1.5; place();
    gsap.to(car, { rot: 0, duration: 1.3, ease: "power3.out", onUpdate: place });
    cards.forEach((c, i)=> T.after(cmpMs(150 + i * 260), ()=> cmpBloop(i, i === N - 1)));
    T.after(cmpMs(1100), ()=>{ go.disabled = false; go.classList.add("on");
      cmpSay(T, A.choose, null);
      cmpIdle(T, null, ()=>{ if(started) return; if(!touched) cmpReask(T, A.choose, arrows); else cmpIdlePulse(go); }); });
    go.onclick = ()=>{ if(go.disabled || started) return; started = true; cmpIdleStop(); try{ stopAudio(); }catch(e){} try{ sfxPlay(); }catch(e){} begin(); };
    /* 0. then the Mothership Drop intro (round 3.20), the chosen racer landing in the middle; the race follows by itself */
    const raceOrder = ()=>{ const o = d.creatures.map(c => c.id).filter(id => id !== picked); o.splice(1, 0, picked); return o; };
    const begin = ()=>{
      sel.classList.add("gone"); T.after(450, ()=>{ sel.remove(); unhook(); });
      intro = srIntro(T, root, raceOrder(), ()=> T.after(cmpMs(300), start));
    };

    /* 2. race begins — selected creature in the centre lane, companions either side */
    const start = ()=>{
      const order = raceOrder();
      lanes.innerHTML = order.map(id => `<div class="sr-ship ${id === picked ? "me" : ""}" data-id="${id}">${srPod(id)}</div>`).join("");
      shipEls = cmpAll(lanes, ".sr-ship");
      root.classList.add("racing");
      intro.leave();
      const pop = cmpEl(`<div class="sr-gopop">GO!</div>`); root.appendChild(pop); T.after(1100, ()=> pop.remove());
      order.forEach(id => { lead[id] = id === picked ? LEAD_ME : 10; }); lead[others()[1]] = 2; showLead(); posTick();
      GameBus.emit("space_race_started", { slide_id: slide.id, creature: picked });
      cmpSay(T, A.start, ()=>{ target = 260; T.after(1600, nextBlocker); });
      T.after(500, ()=>{ target = 160; });
    };
    /* 5. blocker: number · empty symbol slot · number, stopping all three ships */
    const nextBlocker = ()=>{
      const [a, b] = d.blockers[idx]; wrongs = 0;
      blockerEl.innerHTML = `<div class="sr-rock n">${srRock(idx * 3 + 1)}<span class="sr-rnum">${a}</span></div>
        <div class="sr-rock mid">${srRock(idx * 3 + 2)}<span class="sr-slot"></span></div>
        <div class="sr-rock n">${srRock(idx * 3 + 3)}<span class="sr-rnum">${b}</span></div>`;
      blockerEl.className = "sr-blocker coming";
      T.after(60, ()=> blockerEl.classList.add("in"));
      T.after(1300, ()=>{ target = 0; });
      T.after(2300, ()=>{ blockerEl.classList.add("settled"); openInput(); });
    };
    /* race positions (round 3.20, user): the child's racer leads. While they wait (after a 4 s grace) the other two
       creep up, and a wrong answer lets them surge, so they pass the child a little; a right answer puts the child back
       in front. lead = px above the start row, 0…LEAD_MAX (kept clear of the asteroids above). */
    const lead = {}, LEAD_MAX = 58, LEAD_ME = 42;
    let waited = 0;
    const others = ()=> d.creatures.map(c => c.id).filter(id => id !== picked);
    const showLead = ()=> cmpAll(lanes, ".sr-ship").forEach(sh =>{ const id = sh.dataset.id;
      lead[id] = Math.max(0, Math.min(LEAD_MAX, lead[id])); });      /* the loop eases each ship to it */
    const surge = (id, by)=>{ lead[id] += by; const sh = lanes.querySelector(`.sr-ship[data-id="${id}"]`); if(sh) cmpRe(sh, "boost"); };
    const posTick = ()=>{
      if(root.classList.contains("arriving")) return;
      if(inputOpen && (waited += .5) > 4){ others().forEach((id, i)=>{ lead[id] += i ? 1.8 : 2.6; }); lead[picked] = Math.max(12, lead[picked] - 1.2); showLead(); }
      T.after(500, posTick);
    };
    /* round 3.22 (user): the < > buttons are not on screen during the flight. They pop in one by one (bloop) only once
       the asteroid has stopped in front of the ship; on a right answer the other button vanishes at once, then both go
       with the asteroid, so each asteroid brings them in fresh. (A wrong answer keeps both up for the retry.) */
    const hideBtns = (keep)=>{ btns.forEach(x => { if(x !== keep) x.classList.remove("cmp-opt-in", "live"); }); if(!keep) panel.classList.remove("on"); };
    const openInput = ()=>{
      if(!panel.classList.contains("on")){ panel.classList.add("on"); cmpOptsIn(T, btns, ()=> openInput()); return; }
      inputOpen = true; waited = 0; btns.forEach(x => x.classList.add("live"));
      cmpIdle(T, null, ()=>{ if(inputOpen) cmpIdlePulse(btns); }); };      /* the race: pulse + the nudge chime (no VO in the race, ever) */
    const closeInput = ()=>{ inputOpen = false; btns.forEach(x => x.classList.remove("live")); };
    /* 6. answer: the chosen symbol moves from the panel into the middle asteroid */
    btns.forEach(btn => btn.onclick = ()=>{
      if(!inputOpen) return;
      closeInput(); cmpIdleStop(); sfxTap();          /* every tap answers with a sound (round 3.21) */
      const [a, b] = d.blockers[idx], want = a > b ? ">" : "<", ok = btn.dataset.s === want;
      const slot = blockerEl.querySelector(".sr-slot");
      const sc = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
      const rb = btn.getBoundingClientRect(), rs = slot.getBoundingClientRect();
      const fly = cmpEl(`<span class="sr-fly">${cmpSym(btn.dataset.s)}</span>`); slot.appendChild(fly);
      fly.style.transform = `translate(${(rb.left + rb.width / 2 - rs.left - rs.width / 2) / sc}px, ${(rb.top + rb.height / 2 - rs.top - rs.height / 2) / sc}px)`;
      void fly.offsetWidth; fly.classList.add("go"); fly.style.transform = "";
      T.after(560, ()=>{
        if(ok){ clearBlocker(fly, btn); return; }
        wrongs++; GameBus.emit("answer_wrong", { slide_id: slide.id, phase: slide.phase, blocker: idx + 1, attempts: wrongs });
        cmpAnswered(slide, false, wrongs, btn.dataset.s);
        sfxWrongSoft(); cmpRe(blockerEl, "shake"); fly.classList.add("bad");
        others().forEach((id, i)=> surge(id, i ? 14 : 20)); lead[picked] = Math.max(12, lead[picked] - 10); showLead();     /* the others pull ahead a little */
        T.after(700, ()=>{ fly.classList.add("out"); T.after(300, ()=>{ fly.remove(); openInput(); }); });
      });
    });
    /* 7. only the right symbol clears it: crack → break apart → drift away → fly on */
    const clearBlocker = (fly, btn)=>{
      hideBtns(btn); fly.classList.add("good"); sfxCorrect(); cmpAnswered(slide, true, wrongs + 1, d.blockers[idx][0] > d.blockers[idx][1] ? ">" : "<");
      GameBus.emit("space_race_blocker", { slide_id: slide.id, blocker: idx + 1, first_try: wrongs === 0, attempts: wrongs + 1 });
      T.after(450, ()=>{
        blockerEl.classList.add("crack");
        T.after(500, ()=>{
          blockerEl.classList.add("break"); hideBtns();
          cmpAll(blockerEl, ".sr-rock").forEach((r, i)=>{
            for(let k = 0; k < 6; k++){ const p = document.createElement("i"); p.className = "sr-bit";
              const ang = Math.random() * Math.PI * 2, dist = 90 + Math.random() * 160;
              p.style.setProperty("--dx", (Math.cos(ang) * dist).toFixed(0) + "px"); p.style.setProperty("--dy", (Math.sin(ang) * dist - 40).toFixed(0) + "px");
              p.style.setProperty("--r", ((Math.random() * 360) | 0) + "deg"); r.appendChild(p); }
          });
          steps[idx].classList.add("done"); idx++;
          surge(picked, 0); lead[picked] = 56; others().forEach(id => { lead[id] = Math.min(lead[id] - 8, 32); }); showLead();   /* back in front */
          target = 260;
          T.after(1500, ()=>{ blockerEl.className = "sr-blocker"; blockerEl.innerHTML = "";
            if(idx < d.blockers.length) T.after(700, nextBlocker); else T.after(600, arrive); });
        });
      });
    };
    /* 8. finish (round 3.20, user): the MOTHERSHIP is the station. It comes in from the top and switches on its beam;
       the pods rise into its belly one by one, the child's first. The moment the child's pod is inside: confetti and
       «वाह! आप अंतरिक्ष स्टेशन पहुँच गए!»; when that line has ended the lesson moves on to its end screen. */
    const dockInto = (sh, ms)=>{
      const sc = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--scale")) || 1;
      const b = station.getBoundingClientRect(), r = sh.getBoundingClientRect();
      const dx = (b.left + b.width / 2 - (r.left + r.width / 2)) / sc, dy = (b.top + b.height * .66 - (r.top + r.height / 2)) / sc;
      sh.style.transition = `transform ${ms}ms cubic-bezier(.55,0,.75,.2), opacity 360ms ease ${ms - 380}ms`;
      sh.style.transform = `translate(${dx.toFixed(0)}px,${dy.toFixed(0)}px) scale(.18)`;
      sh.style.opacity = "0";
    };
    const arrive = ()=>{
      root.classList.add("arriving"); station.classList.add("in"); target = 120;
      lead[picked] = LEAD_MAX; others().forEach(id => { lead[id] = 24; }); showLead();      /* the child arrives first */
      T.after(1400, ()=>{ target = 0; });
      T.after(1900, ()=> station.classList.add("beam"));
      const ships = cmpAll(lanes, ".sr-ship"), me = ships.find(sh => sh.classList.contains("me"));
      T.after(2400, ()=> dockInto(me, 1300));
      ships.filter(sh => sh !== me).forEach((sh, i)=> T.after(2900 + i * 450, ()=> dockInto(sh, 1300)));
      T.after(3700, ()=>{                                        // the child's pod is inside
        cmpRe(station, "gulp"); try{ confettiCannon(); }catch(e){} sfxCorrect(); srApplause(); setSwMood("celebrate");
        GameBus.emit(d.signal_name || "space_race_completed", { slide_id: slide.id, phase: slide.phase, creature: picked });
        cmpSay(T, A.finish, ()=> T.after(700, ()=>{ $("navBtn").style.display = ""; completeSlide(true); }));
      });
    };
    state.replayAudio = ()=>{ if(!picked) cmpSay(T, A.choose); };
  }
};

/* ---------------- slide-change cleanup (wraps the engine's mountSlide; behaviour otherwise unchanged) ---------------- */
const _cmpMountSlide = mountSlide;
mountSlide = function(idx){
  CMP.tok++; CMP.timers.forEach(clearTimeout); CMP.timers = []; cmpIdleStop(); srMusicStop();
  const st = $("stage"); st.classList.remove("cmp-wide", "cmp-game", "cmp-dimmed"); document.body.classList.remove("cmp-game");
  if(BGM.el) BGM.el.muted = false;
  document.querySelectorAll(".cmp-overlay").forEach(o => o.remove());
  return _cmpMountSlide(idx);
};

/* ---------------- the landing picture (card.landing_hero.kind "cmp_story") ----------------
   The shell draws the landing (sky, card, title, waving Swiftee, speaker, play button). This fills its picture
   slot the way the reference's own landing does: the two children come in from either side with their block
   trays (34 / 26) as the loader lifts. The play button still arrives only once the greeting is over (the shell). */
(function cmpLanding(){
  const h = CARD.landing_hero, el = document.getElementById("sgHero");
  if(!h || h.kind !== "cmp_story" || !el) return;
  el.innerHTML = `<div class="cmp-land">${cmpImg(h.left.kid, "cmp-land-kid l")}
    <div class="cmp-land-trays">${cmpTray(h.left.n)}${cmpTray(h.right.n)}</div>${cmpImg(h.right.kid, "cmp-land-kid r")}</div>`;
  const go = ()=>{ const r = el.querySelector(".cmp-land"); if(r) r.classList.add("go"); try{ playSfxFile("sfx_whoosh", 0.5); }catch(e){} };
  if(document.body.classList.contains("loaded")) go();
  else new MutationObserver((m, o)=>{ if(document.body.classList.contains("loaded")){ o.disconnect(); go(); } })
         .observe(document.body, { attributes: true, attributeFilter: ["class"] });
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
