"""Build the served lesson (round 3): the reference shell + this lesson's card and modules.

    4_ENGINE/_baseline/index.html   (ananya-goswami/MTG2A01_L03_S01, verbatim, sha-pinned)
  + 3_CURRENT_BUILD/card.json       (from 1_SPEC/build_skill_MTG2A01_L01_S01.py)
  + 4_ENGINE/cmp_styles.css         (appended to the shell's stylesheet, between fences)
  + 4_ENGINE/cmp_modules.js         (injected just before the shell's boot(), between fences)
  + 6_GAME_SPACE_RACE/game.css      (the Space Race - the game developer's folder: appended right after cmp_styles.css)
  + 6_GAME_SPACE_RACE/game.js       (                                              pasted right after cmp_modules.js)
  + 6_GAME_SPACE_RACE/assets/sr/    (copied to 3_CURRENT_BUILD/assets/sr/ on every build - edit the game folder's copy)
  ->  3_CURRENT_BUILD/index.html    (one file, as the reference ships)

Plus four small, asserted patches to the shell (each fails the build if its anchor moves):
  P1 xAPI question_format + "answerable" lists know this lesson's slide types
  P2 the landing's play button also releases after a not-yet-recorded greeting (silent-VO pacing)
  P3 ASSET_SIZES regenerated from 3_CURRENT_BUILD/assets (the shell only prefetches / plays listed files)
  P5 GSAP 3.12.5 core inlined in <head> (4_ENGINE/vendor) for the Space Race intro
  P6 the landing's Play watchdog waits 26 s (this lesson's greeting is 20.6 s)
  (P4, which dropped pv_rod11.webp from the head preload list, is retired: the reference's blocks ship now)

Run from the handoff root:  python -I 4_ENGINE/inject_cmp.py   (the builder runs it for you)
"""
import sys as _sys
_sys.stdout.reconfigure(encoding="utf-8", errors="replace")
import hashlib, json, os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
BUILD = os.path.join(ROOT, "3_CURRENT_BUILD")
BASE = os.path.join(HERE, "_baseline", "index.html")
GAME = os.path.join(ROOT, "6_GAME_SPACE_RACE")
BASE_SHA = "039ee0fa5a073241b23a0b037a1cf84fedbf4579e21ce148a3023c6de15d5e76"
MY_TYPES = {"CMP_TAP_BIGGER": "mcq", "CMP_SYMBOL_FILL": "mcq", "CMP_REF_PICK": "mcq",
            "CMP_TRUE_STATEMENT": "mcq", "CMP_SORT": "drag_sort", "SPACE_RACE": "game"}


def read(p):
    return open(p, encoding="utf-8").read()


def die(msg):
    sys.exit("REFUSED: " + msg)


def once(s, a, b, what):
    if s.count(a) != 1:
        die(f"patch anchor for {what} found {s.count(a)}x (the baseline changed?)")
    return s.replace(a, b)


got = hashlib.sha256(open(BASE, "rb").read()).hexdigest()
if got != BASE_SHA:
    die(f"_baseline/index.html is not the pinned reference (sha {got[:12]}, want {BASE_SHA[:12]})")
html = read(BASE)
card_txt = read(os.path.join(BUILD, "card.json")).strip()
card = json.loads(card_txt)
js_src, css_src = read(os.path.join(HERE, "cmp_modules.js")), read(os.path.join(HERE, "cmp_styles.css"))
game_js, game_css = read(os.path.join(GAME, "game.js")), read(os.path.join(GAME, "game.css"))
for name, text in (("cmp_modules.js", js_src), ("cmp_styles.css", css_src), ("game.js", game_js), ("game.css", game_css),
                   ("card.json", card_txt)):
    for i, line in enumerate(text.splitlines(), 1):
        if re.search(r"</\s*(script|style)\b", line, re.I):
            die(f"{name}:{i} contains a closing </script>/</style> tag")

title = card["title"]["hi"]
html = once(html, "<title>SwiftPAL · MTG2A01_L03_S01 · संख्याओं की जोड़</title>",
            f"<title>SwiftPAL · {card['skill_code']} · {title}</title>", "page title")
html = once(html, '<div class="sg-title" id="sgTitle">संख्याओं की जोड़</div>',
            f'<div class="sg-title" id="sgTitle">{title}</div>', "landing title")

# card data
a = html.index('<script type="application/json" id="cardData">') + len('<script type="application/json" id="cardData">')
b = html.index("</script>", a)
html = html[:a] + "\n" + card_txt + "\n" + html[b:]

# (P4 retired 2026-11-26: the reference's blocks pv_rod11 / pv_cube10 now ship with this lesson, so the
#  shell's head preload list is kept verbatim)

# CSS: append to the shell's big stylesheet (the second <style> block)
m = [x for x in re.finditer(r"<style[^>]*>", html)]
if len(m) < 2:
    die("expected the shell's two <style> blocks")
end = html.index("</style>", m[1].end())
html = html[:end] + ("\n/* ==== CMP STYLES BEGIN ==== (generated from 4_ENGINE/cmp_styles.css - do not hand-edit) */\n"
                     + css_src + "\n/* ==== GAME STYLES (generated from 6_GAME_SPACE_RACE/game.css - do not hand-edit) ==== */\n"
                     + game_css + "\n/* ==== CMP STYLES END ==== */\n") + html[end:]

# P1 xAPI lists
qf = 'var QUESTION_FORMAT = { PV_MERGE_MCQ:"mcq", MENTAL_MCQ:"mcq", PV_NUMPAD:"numeric_input" };'
html = once(html, qf, qf[:-3] + ", " + ", ".join(f'{k}:"{v}"' for k, v in MY_TYPES.items()) + " };", "P1 question_format")
ans = 'const XAPI_ANSWERABLE = ["PV_MERGE_MCQ","PV_NUMPAD","MENTAL_MCQ"];'
html = once(html, ans, ans[:-2] + "," + ",".join(f'"{k}"' for k in MY_TYPES) + "];", "P1 answerable")
# P2 silent greeting releases the play button like a heard one
html = once(html, "play(landSrc, ()=>{ if(voEl.ended){ _greetingHeard = true; releaseStart(); } });",
            "play(landSrc, ()=>{ if(voEl.ended || window.__cmpSilentEnded){ _greetingHeard = true; releaseStart(); } });",
            "P2 landing greeting")
# P6 (round 3.22) the landing's Play watchdog waits 26 s, not 18 s: this lesson's greeting (the user's text) is 20.6 s, and
#    at 18 s the shell forced Play on while the greeting was still speaking (a tap then was swallowed by the VO lock)
html = once(html, "_startWatchT = setTimeout(()=> releaseStart(true), 18000);",
            "_startWatchT = setTimeout(()=> releaseStart(true), 26000);", "P6 landing watchdog")
# the game's art: 6_GAME_SPACE_RACE/assets/sr is the source; the served copy is replaced on every build
src_art, dst_art = os.path.join(GAME, "assets", "sr"), os.path.join(BUILD, "assets", "sr")
if not os.path.isdir(src_art):
    die("6_GAME_SPACE_RACE/assets/sr is missing")
if os.path.isdir(dst_art):
    shutil.rmtree(dst_art)
shutil.copytree(src_art, dst_art)

# P3 ASSET_SIZES
sizes = {}
for dp, _, fs in os.walk(os.path.join(BUILD, "assets")):
    for f in fs:
        full = os.path.join(dp, f)
        sizes[os.path.relpath(full, BUILD).replace(os.sep, "/")] = os.path.getsize(full)
body = "const ASSET_SIZES = {\n" + ",\n".join(f'  "{k}": {v}' for k, v in sorted(sizes.items())) + "\n};\n"
s0 = html.index("/* @asset-sizes:begin")
s0 = html.index("\n", s0) + 1
s1 = html.index("/* @asset-sizes:end */")
html = html[:s0] + body + html[s1:]

# P5 (round 3.20) GSAP 3.12.5 core, inlined in <head> (the Space Race intro's timeline; the official cdnjs build,
#    4_ENGINE/vendor/gsap-3.12.5.min.js — one file, no network request at run time)
gsap_src = read(os.path.join(HERE, "vendor", "gsap-3.12.5.min.js"))
if re.search(r"</\s*script", gsap_src, re.I):
    die("vendor/gsap-3.12.5.min.js contains a closing </script> tag")
html = once(html, "</head>", "<script>/* GSAP 3.12.5 (gsap.com, standard license) */\n" + gsap_src + "\n</script>\n</head>", "P5 gsap")

# JS: this lesson's modules, just before the shell's boot()
anchor = "\nboot();\n"
if html.count(anchor) != 1:
    die("could not find the single boot() call")
html = html.replace(anchor, "\n/* ==== CMP MODULES BEGIN ==== (generated from 4_ENGINE/cmp_modules.js - do not hand-edit) */\n"
                    + js_src + "\n/* ==== GAME MODULE (generated from 6_GAME_SPACE_RACE/game.js - do not hand-edit) ==== */\n"
                    + game_js + "\n/* ==== CMP MODULES END ==== */\n" + anchor)

out = os.path.join(BUILD, "index.html")
open(out, "w", encoding="utf-8", newline="\n").write(html)
print(f"injected: index.html {len(html.encode('utf-8')):,} B · {len(sizes)} shipped files listed in ASSET_SIZES")
