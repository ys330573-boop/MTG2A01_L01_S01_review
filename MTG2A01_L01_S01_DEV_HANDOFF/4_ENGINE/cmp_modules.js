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
function cmpGood(el, noTick){
  el.classList.remove("cmp-outline"); el.classList.add("cmp-correct"); if(!noTick) cmpTick(el);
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
function cmpSym(sym, cls){
  const s = sym === ">" ? ">" : "<", pts = CMP_SIGN[s].map(p => p.join(",")).join(" ");
  return `<svg class="cmp-sym ${cls || ""}" viewBox="0 0 100 100" data-s="${s}" aria-label="${s === ">" ? "से बड़ा" : "से छोटा"}">
    <polyline class="cmp-mouth" points="${s === ">" ? "-4,23 46,50 -4,77" : "104,23 54,50 104,77"}"/>
    <polyline class="cmp-stroke" points="${pts}" pathLength="100"/></svg>`;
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
function cmpPvOpen(c){
  if(!c.classList.contains("m-digits")) return;
  c.classList.remove("m-digits"); c.classList.add("cmp-opening");
  try{ sfxCubePop(0, true); }catch(e){}
  setTimeout(()=> c.classList.remove("cmp-opening"), 1800);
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
function cmpTraceSVG(sym){
  const P = CMP_SIGN[sym], pts = P.map(p => p.join(",")).join(" ");
  return `<svg class="cmp-sym cmp-trace" viewBox="0 0 100 100" data-s="${sym}" aria-label="${sym === ">" ? "से बड़ा" : "से छोटा"}">
    <polyline class="cmp-mouth" points="${sym === ">" ? "12,28 48,50 12,72" : "88,28 52,50 88,72"}"/>   <!-- kept inside the gap: never over a card -->
    <polyline class="tr-guide" points="${pts}"/>
    <polyline class="tr-demo" points="${pts}" pathLength="100"/>
    <path class="tr-ink" d=""/>
    <polyline class="cmp-stroke tr-done" points="${pts}" pathLength="100"/>
    <circle class="tr-start" cx="${P[0][0]}" cy="${P[0][1]}" r="5.5"/></svg>`;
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
  const N = 48, cov = new Array(N).fill(false), NEAR = 30, LOST = 40;      /* in the sign's 100-unit box (~2 px each) */
  let active = false, drawing = false, done = false, last = 0, pid = null, wrongs = 0, tl = null;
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
    cov.fill(false); last = p.s; mark(p.s, p.s); draw(); svg.classList.add("drawing");
  });
  slot.addEventListener("pointermove", e =>{
    if(!drawing || e.pointerId !== pid) return;
    const [x, y] = local(e), p = proj(x, y);
    if(p.d > LOST){ fail(); return; }              // the finger left the sign
    if(Math.abs(p.s - last) < .2) mark(last, p.s); // a jump along the path (a skipped stretch) is not inked
    last = p.s; draw();
    if(covered() >= .9) finish();
  });
  const up = e =>{ if(!drawing || (e && e.pointerId !== pid)) return; drawing = false; if(covered() >= .86) finish(); else fail(); };
  slot.addEventListener("pointerup", up); slot.addEventListener("pointercancel", up);
  return {
    svg, demo, stop: demoStop,
    arm(){ active = true; holdTurn(false); demo(false);
      cmpIdle(T, null, ()=>{ if(active && !drawing && !done && !tl) demo(true); }); }
  };
}
/* the tracing step: «आइए, अब … चिह्न लगाते हैं।» (the dotted sign appears on «चिह्न») -> the hand shows it -> the child
   traces -> «शाबाश! चिह्न का मुँह …» -> 0.5 s -> «इसे हम पढ़ेंगे, …» (34, 26, the sign, each lit as it is read) -> Next */
function cmpTracePhase(T, slide, root, sym){
  const A = slide.audio, slot = root.querySelector(".cmp-pvslot");
  const [cl, cr] = cmpAll(root, ".cmp-pvc"), big = +cl.dataset.n > +cr.dataset.n ? cl : cr;
  slot.innerHTML = cmpTraceSVG(sym) + CMP_HAND;
  let stage = "intro", first = true;
  const readCues = [ { at: { w: 2, after: "पढ़ेंगे" }, fn(){ cmpFlash(cmpPvNum(cl)); } },
                     { at: { w: 4, after: "पढ़ेंगे" }, fn(){ cmpFlash(cmpPvNum(cr)); } },
                     { at: { w: 5, after: "पढ़ेंगे" }, fn(){ cmpFlash(tr.svg); } } ];
  const tr = cmpTracer(T, slot, sym, {
    done(firstTry){
      first = firstTry; stage = "praise"; cmpIdleStop(); holdTurn(true);
      sfxCorrect(); setSwMood("happy"); cmpFlash(tr.svg); cmpSignal(slide, firstTry);
      T.after(cmpMs(800), ()=> cmpSay(T, A.trace_correct, ()=> T.after(cmpMs(500), ()=>{
        tr.svg.classList.remove("cmp-open-on");
        cmpSay(T, A.read, ()=>{ stage = "end"; setSwMood("point"); cmpSolved(T, first); }, readCues);
      }), [ { at: "मुँह", fn(){ cmpMouthOn(tr.svg); } }, { at: "बड़ी संख्या", fn(){ cmpFlash(cmpPvNum(big)); } } ]));
    },
    wrong(){ cmpWrongSignal(slide); sfxWrongSoft(); setSwMood("tryagain");
      T.after(cmpMs(550), ()=>{ setSwMood("point"); tr.demo(true); }); }
  });
  setSwMood("talk"); holdTurn(true);
  cmpSay(T, A.trace, ()=>{ stage = "trace"; setSwMood("point"); tr.arm(); },
    [ { at: "चिह्न", fn(){ slot.classList.add("on"); } } ]);
  return { replay(){ if(stage === "trace") cmpSay(T, A.trace, null); else if(stage === "end") cmpSay(T, A.read, null, readCues); } };
}

/* =====================================================================================
   TUTORIAL (SME round 4)
   ===================================================================================== */
Object.assign(SlideModules, {

  /* T01 — Aaru (34) and Pari (26) with their block trays. On each child's line the blocks sort themselves into a
     दहाई / इकाई table and the number builds on its tab above: the tens digit on «तीन दहाई», the ones digit on
     «चार इकाई». No "3 दहाई 4 इकाई" labels. Runs on into T02 (no Next). */
  CMP_TRAYS_INTRO: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data, S = slide.audio.steps;
      cmpTutFrame(host, T); state.ownsAudio = true; cmpNavOff();
      const root = cmpEl(cmpPVScene(d, { faces: true, cardCls: "m-tray", cls: "cmp-t01" }));
      host.appendChild(root);
      const [cl, cr] = cmpAll(root, ".cmp-pvc");
      cmpAll(root, ".cmp-pvc-tab .cmp-dg").forEach(e => e.classList.add("cmp-hid"));
      [cl, cr].forEach(c => c.classList.add("cmp-hidden"));
      const toTable = c => cmpFlip(cmpAll(c, ".cmp-rod, .cmp-cube"), ()=> c.classList.remove("m-tray"), 800);
      const digit = (c, k)=>{ const e = c.querySelector(".cmp-pvc-tab .cmp-dg." + k); e.classList.remove("cmp-hid"); cmpRe(e, "cmp-dg-pop"); };
      /* "आरू के पास तीन दहाई और चार इकाई, यानी चौंतीस ब्लॉक्स हैं।" — words 3, 6, 9 */
      const kidCues = c => [ { at: { w: 3 }, fn(){ digit(c, "t"); cmpFlash(cmpAll(c, ".cmp-rod")); } },
                             { at: { w: 6 }, fn(){ digit(c, "o"); cmpFlash(cmpAll(c, ".cmp-cube")); } },
                             { at: { w: 9 }, fn(){ cmpFlash(c.querySelector(".cmp-pvc-tab .cmp-num")); } } ];
      setSwMood("talk");
      cmpSeq(T, [
        { id: S[0], before(){ [cl, cr].forEach((c, i)=> T.after(cmpMs(150 + i * 220), ()=>{ c.classList.remove("cmp-hidden"); c.classList.add("cmp-in"); })); },
          cues: [ { at: { w: 0 }, fn(){ cmpFlash(cl.querySelector(".cmp-pvc-face")); } }, { at: { w: 2 }, fn(){ cmpFlash(cr.querySelector(".cmp-pvc-face")); } } ] },
        { id: S[1], cues: [ { at: "किसके", fn(){ cmpFlash(cl); } }, { at: "ज़्यादा", fn(){ cmpFlash(cr); } } ] },
        { id: S[2], cues: [ { at: "एक दहाई", fn(){ cmpFlash(cl.querySelector(".cmp-rod")); } } ], before(at){
            const rod = cl.querySelector(".cmp-rod"); rod.classList.add("cmp-zoom");
            const per = cmpLineMs(S[2]) / (CMP_FAST ? 1 / 8 : 1) * 0.62 / 10;
            cmpAll(rod, "i").forEach((c, i)=> at(250 + i * per, ()=>{ c.classList.add("cmp-lit"); c.setAttribute("data-k", i + 1); }));
          } },
        { id: S[3], cues: kidCues(cl), before(){
            cmpAll(root, ".cmp-zoom").forEach(e => e.classList.remove("cmp-zoom")); cmpClear(root, "cmp-lit");
            cmpAll(root, "[data-k]").forEach(e => e.removeAttribute("data-k")); toTable(cl); } },
        { id: S[4], cues: kidCues(cr), before(){ toTable(cr); } }
      ], ()=>{ setSwMood("point"); T.after(cmpMs(900), ()=> cmpAutoNext(T)); });
    }
  },

  /* T02 — compare 34 and 26 (tens first), then trace the > between them */
  CMP_TENS_FIRST: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data, S = slide.audio.steps;
      cmpTutFrame(host, T); state.ownsAudio = true; cmpNavOff();
      const root = cmpEl(cmpPVScene(d, { faces: true }));
      host.appendChild(root);
      const [cl, cr] = cmpAll(root, ".cmp-pvc");
      const big = d.left.n > d.right.n ? cl : cr, small = big === cl ? cr : cl;
      const extraRods = ()=> cmpAll(big, ".cmp-rod").slice(cmpAll(small, ".cmp-rod").length);
      let phase = null;
      setSwMood("talk");
      cmpSeq(T, [
        { id: S[0], cues: [ { at: "दोनों", fn(){ cmpFlash([cmpPvNum(cl), cmpPvNum(cr)]); } } ] },                      // "आइए, दोनों संख्याओं की तुलना…"
        { id: S[1], before(){ [cl, cr].forEach(c => cmpPvCol(c, "ones").classList.add("cmp-dim")); },
          cues: [ { at: "दहाइयाँ", fn(){ cmpFlash([cmpPvCol(cl, "tens"), cmpPvCol(cr, "tens")]); } } ] },               // "पहले दहाइयाँ देखिए।"
        { id: S[2], cues: [ { at: { w: 0 }, fn(){ cmpFlash(cmpAll(big, ".cmp-rod")); } },                              // "तीन दहाइयाँ,"
                            { at: { w: 2 }, fn(){ cmpFlash(cmpAll(small, ".cmp-rod")); } },                            // "दो दहाइयों से"
                            { at: "ज़्यादा", fn(){ cmpFlash(extraRods()); } } ] },
        { id: S[3], before(){ cmpClear(root, "cmp-dim"); },
          cues: [ { at: { w: 2 }, fn(){ cmpFlash(cmpPvNum(cl)); } }, { at: { w: 4 }, fn(){ cmpFlash(cmpPvNum(cr)); } } ] }   // "संख्या चौंतीस, संख्या छब्बीस"
      ], ()=>{ phase = cmpTracePhase(T, slide, root, d.symbol); });
      state.replayAudio = ()=>{ if(phase) phase.replay(); };
    }
  },

  /* T03 — tens equal (34 vs 38), so look at the ones. 34 stays on the left. Runs on into T04 (no Next). */
  CMP_ONES_NEXT: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data, S = slide.audio.steps;
      cmpTutFrame(host, T); state.ownsAudio = true; cmpNavOff();
      const root = cmpEl(cmpPVScene(d));
      host.appendChild(root);
      const [cl, cr] = cmpAll(root, ".cmp-pvc");
      const big = d.left.n > d.right.n ? cl : cr, small = big === cl ? cr : cl;
      [cl, cr].forEach(c => c.classList.add("cmp-hidden"));
      setSwMood("talk");
      cmpSeq(T, [
        { id: S[0], before(){ [cl, cr].forEach((c, i)=> T.after(cmpMs(i * 260), ()=>{ c.classList.remove("cmp-hidden"); c.classList.add("cmp-in"); })); },
          cues: [ { at: { w: 2 }, fn(){ cmpFlash(cmpPvNum(cl)); } }, { at: { w: 4 }, fn(){ cmpFlash(cmpPvNum(cr)); } } ] },   // "अब चौंतीस और अड़तीस"
        { id: S[1], cues: [ { at: "तीन-तीन", fn(){ cmpFlash(cmpAll(root, ".cmp-rod")); } } ] },
        { id: S[2], cues: [ { at: "दहाइयाँ", fn(){ cmpFlash(cmpAll(root, ".cmp-rod")); } },
                            { at: "इकाइयाँ", fn(){ [cl, cr].forEach(c => cmpPvCol(c, "tens").classList.add("cmp-dim"));
                                                    cmpFlash(cmpAll(root, ".cmp-pvc-col.ones")); } } ] },
        { id: S[3], cues: [ { at: { w: 0 }, fn(){ cmpFlash(cmpAll(small, ".cmp-cube")); } },                         // "चार इकाइयाँ,"
                            { at: { w: 2 }, fn(){ cmpFlash(cmpAll(big, ".cmp-cube")); } },                           // "आठ इकाइयों से"
                            { at: "कम", fn(){ cmpFlash(cmpAll(small, ".cmp-cube")); } } ] },
        { id: S[4], cues: [ { at: 0, fn(){ cmpClear(root, "cmp-dim"); } },
                            { at: { w: 2 }, fn(){ cmpFlash(cmpPvNum(cl)); } }, { at: { w: 4 }, fn(){ cmpFlash(cmpPvNum(cr)); } } ] }
      ], ()=>{ setSwMood("point"); T.after(cmpMs(900), ()=> cmpAutoNext(T)); });
    }
  },

  /* T04 — the same two cards (34 left, 38 right, no swap); trace the dotted < whose mouth opens toward 38 */
  CMP_TRACE: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data;
      cmpTutFrame(host, T); state.ownsAudio = true; cmpNavOff();
      const root = cmpEl(cmpPVScene(d));
      host.appendChild(root);
      const phase = cmpTracePhase(T, slide, root, d.symbol);
      state.replayAudio = ()=> phase.replay();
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
      const cols = k => cards.map(c => cmpPvCol(c, k));
      const open = ()=> cards.forEach(cmpPvOpen);
      /* what a wrong attempt shows, as cues on its VO line (each highlight = one 1 s flash on its word) */
      const show = (what)=>{
        if(what === "tens_cols") return [ { at: "दहाइयाँ", fn(){ cmpFlash(cols("tens")); } } ];
        if(what === "open_tens_cols"){ open(); return [ { at: "दहाइयाँ", fn(){ cmpFlash(cols("tens")); } } ]; }
        if(what === "open_tens_then_ones"){ open(); return [ { at: "दहाइयाँ", fn(){ cmpFlash(cols("tens")); } },
                                                              { at: "अब इकाइयाँ", fn(){ cmpFlash(cols("ones")); } } ]; }
        if(what === "explain_tens" || what === "explain_ones"){
          /* "बयालीस में चार दहाइयाँ हैं और पैंतीस में तीन दहाइयाँ हैं। इसलिए बयालीस, पैंतीस से बड़ी है।" (right card named first) */
          open(); const k = what === "explain_tens" ? "tens" : "ones";
          return [ { at: { w: 0 }, fn(){ cmpFlash(cmpPvNum(right)); } }, { at: { w: 2 }, fn(){ cmpFlash(cmpPvCol(right, k)); } },
                   { at: { w: 6 }, fn(){ cmpFlash(cmpPvNum(wrong)); } }, { at: { w: 8 }, fn(){ cmpFlash(cmpPvCol(wrong, k)); } },
                   { at: { w: 1, after: "इसलिए" }, fn(){ cmpFlash(cmpPvNum(right)); } },
                   { at: { w: 2, after: "इसलिए" }, fn(){ cmpFlash(cmpPvNum(wrong)); } } ];
        }
        return [];
      };
      cards.forEach(c => c.addEventListener("click", ()=>{
        if(!active || solved || c.classList.contains("cmp-off")) return;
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
        T.after(450, ()=>{ setSwMood("hint"); const cues = show(shows[rung]);
          cmpSay(T, rungs[rung], ()=>{
            setSwMood("point");
            if(last && !revealed){   // only now, the line over: the wrong card is disabled and the hand points at the right one
              revealed = true; wrong.classList.add("cmp-off");
              GameBus.emit("answer_revealed", { slide_id: slide.id, phase: slide.phase, attempts: wrongs });
              T.after(250, ()=>{ if(!solved) placeNudge(right); });
            }
            arm(); }, cues); });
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
            /* WA1 "चिह्न का मुँह हमेशा बड़ी संख्या की ओर खुलता है।" */
            T.after(800, ()=> cmpSay(T, A.wa1, ()=>{ cmpClear(root, "cmp-open-on"); setSwMood("point"); arm(); }, [
              { at: 0, fn(){ cmpFlash(tensDg()); } },
              { at: "मुँह", fn(){ cmpMouthOn(btns.map(b => b.querySelector(".cmp-sym"))); } } ]));
          } else {
            /* WA2 "छिहत्तर, सड़सठ से बड़ी है। इसलिए चिह्न का मुँह छिहत्तर की ओर खुलेगा।" */
            T.after(800, ()=> cmpSay(T, A.wa2, ()=>{
              cmpClear(root, "cmp-open-on"); setSwMood("point");
              if(!revealed){ revealed = true; wrongBtn.classList.add("cmp-off");
                GameBus.emit("answer_revealed", { slide_id: slide.id, phase: slide.phase, attempts: wrongs });
                T.after(250, ()=>{ if(!solved) placeNudge(rightBtn); }); }
              arm(); }, [
              { at: 0, fn(){ cmpFlash(tensDg()); } },
              { at: { w: 0 }, fn(){ cmpFlash(root.querySelector(".cmp-xnum.l")); } },
              { at: { w: 1 }, fn(){ cmpFlash(root.querySelector(".cmp-xnum.r")); } },
              { at: "मुँह", fn(){ cmpMouthOn(rightBtn.querySelector(".cmp-sym")); } },
              { at: { w: 4, after: "इसलिए" }, fn(){ cmpFlash(bigEl); } } ]));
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
          T.after(450, ()=>{ setSwMood("hint"); cmpSay(T, A.wa1, ()=>{ setSwMood("point"); arm(); }, [ { at: 0, fn(){ cmpFlash(allTens()); } } ]); });
        } else if(k === 1){   // "इकतालीस में चार दहाइयाँ हैं। ध्यान से देखिए, किस संख्या में चार से कम दहाइयाँ हैं?"
          T.after(450, ()=>{ setSwMood("hint"); cmpSay(T, A.wa2, ()=>{ setSwMood("point"); arm(); }, [
            { at: 0, fn(){ cmpFlash(allTens()); } },
            { at: { w: 2 }, fn(){ cmpFlash(ref.querySelector(".t")); } },
            { at: "किस संख्या", fn(){ cmpFlash(allTens()); } } ]); });
        } else {              // "उनतालीस में तीन दहाइयाँ हैं। इसलिए उनतालीस, इकतालीस से छोटी है।" — then the hand
          revealed = true;
          opts.forEach(x => { if(x !== right) x.classList.add("cmp-off"); });
          GameBus.emit("answer_revealed", { slide_id: slide.id, phase: slide.phase, attempts: wrongs });
          const named = d.wa3_order || [d.answer, d.answer, d.ref];
          T.after(450, ()=>{ setSwMood("hint"); cmpSay(T, A.wa3, ()=>{ setSwMood("point"); T.after(250, ()=>{ if(!solved) placeNudge(right); }); arm(); }, [
            { at: 0, fn(){ cmpFlash([ref.querySelector(".t"), right.querySelector(".t")]); } },
            { at: { w: 0 }, fn(){ cmpFlash(elOf(named[0])); } },
            { at: { w: 1, after: "इसलिए" }, fn(){ cmpFlash(elOf(named[1])); } },
            { at: { w: 2, after: "इसलिए" }, fn(){ cmpFlash(elOf(named[2])); } } ]); });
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
            { at: { w: 1 }, fn(){ cmpFlash(parts[0]); } }, { at: { w: 2 }, fn(){ cmpFlash(parts[2]); } }, { at: { w: 3 }, fn(){ cmpFlash(parts[1]); } } ]);
          return;
        }
        const k = wrongs++; cmpWrongSignal(slide); cmpAnswered(slide, false, wrongs, c.dataset.s); cmpBad(c); holdTurn(true);
        active = false; stopNudge();
        if(k === 0){   // "चिह्न का मुँह हमेशा बड़ी संख्या की ओर खुलता है।"
          T.after(450, ()=>{ setSwMood("hint"); cmpSay(T, A.wa1, ()=>{ cmpClear(root, "cmp-open-on"); setSwMood("point"); arm(); }, [
            { at: 0, fn(){ cmpFlash(cmpAll(root, ".cmp-xnum .cmp-dg.t")); } },
            { at: "मुँह", fn(){ cmpMouthOn(cmpAll(root, ".cmp-sym")); } } ]); });
        } else {       // "पैंतालीस, चौवन से छोटी संख्या है। इसलिए, चिह्न का मुँह चौवन की ओर खुलेगा।"
          T.after(450, ()=>{ setSwMood("hint"); cmpSay(T, A.wa2, ()=>{
              cmpClear(root, "cmp-open-on"); setSwMood("point");
              if(!revealed){ revealed = true; wrong.classList.add("cmp-off");
                GameBus.emit("answer_revealed", { slide_id: slide.id, phase: slide.phase, attempts: wrongs });
                T.after(250, ()=>{ if(!solved) placeNudge(right); }); }
              arm(); }, [
            { at: { w: 0 }, fn(){ cmpFlash(right.querySelector(".cmp-xnum.l")); } },
            { at: { w: 1 }, fn(){ cmpFlash(right.querySelector(".cmp-xnum.r")); } },
            { at: "मुँह", fn(){ cmpMouthOn(right.querySelector(".cmp-sym")); } },
            { at: { w: 4, after: "इसलिए" }, fn(){ cmpFlash(right.querySelector(".cmp-xnum.r")); } } ]); });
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
     just returns the card (not an error). */
  CMP_SORT: {
    mount(host, slide){
      const T = cmpSession(), d = slide.data, A = slide.audio, P = d.pivot;
      cmpPlain(T, slide); state.ownsAudio = true;
      $("stage").classList.add("cmp-sortpage");
      const root = cmpEl(`<div class="cmp-panel cmp-sort plain">
        <div class="cmp-bins">
          <div class="cmp-bin small" data-k="small"><div class="cmp-bin-lbl">${d.labels.small}</div><div class="cmp-bin-in"></div></div>
          <div class="cmp-bin big" data-k="big"><div class="cmp-bin-lbl">${d.labels.big}</div><div class="cmp-bin-in"></div></div>
        </div>
        <div class="cmp-chips">${d.items.map(n => `<div class="cmp-chip-slot"><button class="cmp-chip" data-n="${n}">${cmpNum(n)}</button></div>`).join("")}</div>
      </div>`);
      host.appendChild(root);
      const bins = cmpAll(root, ".cmp-bin"), chips = cmpAll(root, ".cmp-chip");
      const binFor = n => root.querySelector(n > P ? ".cmp-bin.big" : ".cmp-bin.small");
      const wrongBy = {};
      let active = false, busy = false, placed = 0, firstTryAll = true, forced = null, demo = null;
      bins.forEach(b => b.classList.add("cmp-pre")); chips.forEach(c => c.classList.add("cmp-pre"));
      const demoStop = ()=>{ if(demo){ demo.stop(); demo = null; } };
      const remaining = ()=> chips.filter(c => !c.classList.contains("placed"));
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
          chip.style.transform = ""; chip.classList.add("placed"); chip.classList.remove("cmp-pulse");
          bin.querySelector(".cmp-bin-in").appendChild(chip);
          if(chip === forced){ forced = null; cmpClear(root, "cmp-bin-hl"); }
          cmpRe(chip, "cmp-snap"); sfxCorrect(); setSwMood("happy");
          const first = !wrongBy[n]; if(!first) firstTryAll = false;
          cmpAnswered(slide, true, (wrongBy[n] || 0) + 1, n);
          GameBus.emit(d.signal_name || "gender_sort_correct", { slide_id: slide.id, phase: slide.phase, value: n, first_try: first, attempts: (wrongBy[n] || 0) + 1 });
          placed++;
          if(placed === d.items.length){
            active = false; recordResult(slide, firstTryAll);
            cmpSay(T, A.correct, ()=>{ bins.forEach(b => cmpRe(b, "cmp-bin-done")); setSwMood("happy");
              cmpSay(T, A.all_done, ()=> cmpSolved(T, firstTryAll)); });
          } else cmpSay(T, A.correct, ()=>{ setSwMood("point"); arm(); });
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
            { at: "इस डिब्बे", fn(){ want.classList.add("cmp-bin-hl"); cmpFlash(want); } } ]));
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
      cmpSay(T, A.prompt, ()=>{ chips.forEach(c => c.classList.remove("cmp-pre")); setSwMood("point"); arm(); }, [
        { at: 0.12, fn(){ chips.forEach((c, i)=> T.after(i * 120, ()=>{ c.classList.add("cmp-showing"); cmpBloop(i, i === chips.length - 1); })); } },
        { at: d.cue_small, fn(){ cmpRe(root.querySelector(".cmp-bin.small"), "cmp-bin-say"); } },
        { at: d.cue_big, fn(){ cmpRe(root.querySelector(".cmp-bin.big"), "cmp-bin-say"); } }
      ]);
      state.replayAudio = ()=>{ if(active && !busy) cmpSay(T, A.prompt, ()=>{}); };
    }
  }
});

/* the hand shows a drag (P04 WA3): a ghost of the card rides under the hand from the card to its box, over and over,
   until the child picks the card up */
function cmpHandDrag(T, root, from, to){
  if(typeof gsap === "undefined") return { stop(){} };
  const sc = cmpScale(), rr = root.getBoundingClientRect(), rf = from.getBoundingClientRect(), rt = to.getBoundingClientRect();
  const ghost = cmpEl(`<div class="cmp-dragghost">${from.innerHTML}</div>`), hand = cmpEl(CMP_HAND);
  root.appendChild(ghost); root.appendChild(hand);
  const fx = (rf.left - rr.left) / sc, fy = (rf.top - rr.top) / sc, w = rf.width / sc, h = rf.height / sc;
  const tx = (rt.left - rr.left) / sc + rt.width / sc / 2 - w / 2, ty = (rt.top - rr.top) / sc + rt.height / sc * .6 - h / 2;
  Object.assign(ghost.style, { left: fx + "px", top: fy + "px", width: w + "px", height: h + "px" });
  const tip = (x, y)=> ({ x: x + w / 2 - HAND_TIP.x, y: y + h * .62 - HAND_TIP.y });
  const a = tip(fx, fy), b = tip(tx, ty);
  const stop = ()=>{ tl.kill(); ghost.remove(); hand.remove(); };
  const tl = gsap.timeline({ repeat: -1, repeatDelay: .8, onRepeat(){ if(!T.alive() || !root.isConnected) stop(); } });
  tl.set(ghost, { x: 0, y: 0, opacity: 0 }).set(hand, { x: a.x, y: a.y, opacity: 0, scale: 1 })
    .to(hand, { opacity: 1, duration: .25 })
    .to(hand, { scale: .9, duration: .15 }).to(ghost, { opacity: .9, duration: .15 }, "<")
    .to(ghost, { x: tx - fx, y: ty - fy, duration: 1.1, ease: "power2.inOut" })
    .to(hand, { x: b.x, y: b.y, duration: 1.1, ease: "power2.inOut" }, "<")
    .to(hand, { scale: 1, duration: .15 })
    .to([ghost, hand], { opacity: 0, duration: .3 }, "+=.2");
  return { stop };
}

/* =====================================================================================
   SPACE_RACE — deck slides 20-22: pick a creature, fly up, clear 5 asteroid blockers by
   choosing < or >, reach the space station. Wrong = error sound only (no hint/VO/hand, ever).
   ===================================================================================== */
/* (round 3.20: the drawn rockets srShipSVG / SR_CREATURES are retired — the race uses the Mothership Drop pods, srPod) */
function srRock(seed){
  const pts = []; const N = 13;
  for(let i = 0; i < N; i++){
    const a = (Math.PI * 2 * i) / N, r = 50 + ((seed * 7 + i * 11) % 7) - 3;
    pts.push((60 + Math.cos(a) * r).toFixed(1) + "," + (60 + Math.sin(a) * r * 0.94).toFixed(1));
  }
  const g = "srg" + seed, c = (x, y, r)=> `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${(r * .8).toFixed(1)}" fill="#5E6585"/><ellipse cx="${x + r * .2}" cy="${y + r * .18}" rx="${(r * .72).toFixed(1)}" ry="${(r * .55).toFixed(1)}" fill="#4C5270"/>`;
  return `<svg class="sr-rock-svg" viewBox="0 0 120 120" aria-hidden="true">
    <defs><radialGradient id="${g}" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#B9BED3"/><stop offset=".55" stop-color="#8A90AB"/><stop offset="1" stop-color="#5A607C"/></radialGradient></defs>
    <polygon points="${pts.join(" ")}" fill="url(#${g})" stroke="#2C3150" stroke-width="3.5" stroke-linejoin="round"/>
    ${c(32 + seed % 6, 34, 8)}${c(88, 38 + seed % 8, 6)}${c(36 + seed % 5, 88, 7)}${c(86, 84, 5)}
    <path class="sr-crack" d="M60 12 L54 40 L66 56 L50 76 L60 108 M66 56 L94 64" fill="none" stroke="#1D2133" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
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
        <div class="sr-carousel">
          <div class="sr-ring">${d.creatures.map(c => `<button class="sr-card" data-id="${c.id}">${srPod(c.id)}</button>`).join("")}</div>
          <button class="sr-arrow l" aria-label="पिछला"><svg viewBox="0 0 40 40"><path d="M25 8 L13 20 L25 32"/></svg></button>
          <button class="sr-arrow r" aria-label="अगला"><svg viewBox="0 0 40 40"><path d="M15 8 L27 20 L15 32"/></svg></button>
        </div>
        <button class="sr-go" disabled aria-label="खेलें"><img src="assets/btn-play-round.svg" alt="" draggable="false"></button>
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
    const car = { rot: 0 };
    const arrows = cmpAll(sel, ".sr-arrow"), carousel = sel.querySelector(".sr-carousel");
    let pos = 0, touched = false, started = false, intro = null;
    const place = ()=> cards.forEach((c, i)=>{
      const th = (((i * STEP - car.rot) % 360) + 540) % 360 - 180, r = th * Math.PI / 180, k = (Math.cos(r) + 1) / 2;
      c.style.transform = `translate(-50%,-50%) translate3d(${(Math.sin(r) * R).toFixed(1)}px,0,${((Math.cos(r) - 1) * R * .5).toFixed(1)}px) rotateY(${(th * .22).toFixed(1)}deg)`;
      c.style.opacity = (.5 + .5 * k).toFixed(3); c.style.filter = `brightness(${(.62 + .38 * k).toFixed(3)})`; c.style.zIndex = Math.round(k * 100);
    });
    const setCur = ()=>{ const cur = ((pos % N) + N) % N; picked = cards[cur].dataset.id;
      cards.forEach((c, i)=> c.classList.toggle("on", i === cur)); };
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
        <div class="sr-rock mid">${srRock(idx * 3 + 2)}<span class="sr-slot"><b class="q">?</b></span></div>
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
  const st = $("stage"); st.classList.remove("cmp-wide", "cmp-game", "cmp-dimmed", "cmp-sortpage"); document.body.classList.remove("cmp-game");
  if(BGM.el) BGM.el.muted = false;
  document.querySelectorAll(".cmp-overlay").forEach(o => o.remove());
  return _cmpMountSlide(idx);
};

/* ---------------- the landing picture (card.landing_hero.kind "cmp_story") ----------------
   The shell draws the landing (sky, card, title, waving Swiftee, speaker, play button). This fills its picture slot
   (SME round 4): 25 and 32 in a large font, each with its blocks below; the < between them appears as the greeting
   says «सही चिह्न लगाना» (its recorded word timing), and flashes there again when the greeting is replayed. */
(function cmpLanding(){
  const h = CARD.landing_hero, el = document.getElementById("sgHero");
  if(!h || h.kind !== "cmp_story" || !el) return;
  const grp = n => `<div class="cmp-lgrp"><div class="cmp-lnum">${n}</div>${cmpTray(n)}</div>`;
  el.innerHTML = `<div class="cmp-land cmp-land2">${grp(h.left.n)}<div class="cmp-lsym">${cmpSym(h.symbol || "<")}</div>${grp(h.right.n)}</div>`;
  const slot = el.querySelector(".cmp-lsym"), sym = slot.querySelector(".cmp-sym");
  const go = ()=>{ const r = el.querySelector(".cmp-land"); if(r) r.classList.add("go"); try{ playSfxFile("sfx_whoosh", 0.5); }catch(e){} };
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
