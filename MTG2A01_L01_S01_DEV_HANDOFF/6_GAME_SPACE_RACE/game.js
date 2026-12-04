/* 6_GAME_SPACE_RACE/game.js - the Space Race (slide type SPACE_RACE).
   Owned by the game developer. inject_cmp.py pastes it right after 4_ENGINE/cmp_modules.js, inside the same
   <script>, so every shared helper (cmpSay, cmpEl, cmpSym, cmpOptsIn, CMP, T.after, ...) is available here.
   See 6_GAME_SPACE_RACE/README.md. */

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
