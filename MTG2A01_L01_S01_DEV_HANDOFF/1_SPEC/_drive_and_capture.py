"""Serve 3_CURRENT_BUILD, open every screen in headless Chromium, DRIVE every mechanic
(wrong -> wrong -> ... -> right), read the outcome back from the DOM, capture screenshots, and fail on
any console error / page error / failed non-audio request.

    PYTHONUTF8=1 python -I 1_SPEC/_drive_and_capture.py [out_dir]

Round 3: the reference shell never requests a clip that does not ship (silent-paced lines), so ANY 404 counts.
Uses ?fast=1 so the silent-VO estimates run 8x faster. Screens land in 5_CURRENT_BUILD_SCREENSHOTS/round3/.
"""
import sys as _sys
_sys.stdout.reconfigure(encoding="utf-8", errors="replace")
import http.server, json, os, socketserver, sys, threading, functools, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUILD = os.path.join(ROOT, "3_CURRENT_BUILD")
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "5_CURRENT_BUILD_SCREENSHOTS", "round3")   # never inside the served game folder
os.makedirs(OUT, exist_ok=True)
PORT = 8917
CARD = json.load(open(os.path.join(BUILD, "card.json"), encoding="utf-8"))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = socketserver.ThreadingTCPServer(("127.0.0.1", PORT), functools.partial(Quiet, directory=BUILD))
srv.daemon_threads = True
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{PORT}/index.html"

problems, results = [], []


def ok(cond, msg):
    results.append(("PASS" if cond else "FAIL", msg))
    if not cond:
        problems.append(msg)


with sync_playwright() as p:
    b = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    ctx = b.new_context(viewport={"width": 1333, "height": 750})
    page = ctx.new_page()
    errors = []
    page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
    page.on("requestfailed", lambda r: errors.append(f"requestfailed: {r.url}") if "ERR_ABORTED" not in (r.failure or "") else None)
    page.on("response", lambda r: errors.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 else None)

    def shot(name):
        page.wait_for_timeout(350)   # let CSS transitions (nav pill, glows) settle before capturing
        page.screenshot(path=os.path.join(OUT, name + ".png"))

    def wait(js, timeout=20000, what=""):
        try:
            page.wait_for_function(js, timeout=timeout)
            return True
        except Exception:
            ok(False, f"timeout waiting for {what or js}")
            return False

    nav_on = "document.getElementById('navBtn').classList.contains('active') && getComputedStyle(document.getElementById('navBtn')).display!=='none'"

    def free(timeout=20000):   # the shell holds every tap while a line plays (VoLock) - wait for the child's turn
        try: page.wait_for_function("!document.body.classList.contains('vo-lock')", timeout=timeout)
        except Exception: ok(False, "timeout waiting for the VO lock to lift")

    def goto(i):
        page.goto(f"{URL}?slide={i}&fast=1")
        page.wait_for_timeout(250)

    # ---------------- landing
    page.goto(URL)
    page.wait_for_timeout(2600)
    shot("00_landing")
    ok(page.locator("#sgHero .cmp-lsym.on").count() == 0, "landing: no < before the greeting reaches «सही चिह्न»")
    ok(page.locator("#sgBtn.sg-waiting").count() == 1, "play button not offered while the greeting plays")
    wait("!document.getElementById('sgBtn').classList.contains('sg-waiting')", 40000, "play button after the greeting")
    shot("00_landing_play")
    ok(page.inner_text("#sgTitle") == "संख्याओं की तुलना", "landing title is «संख्याओं की तुलना»")
    ok(page.evaluate("[...document.querySelectorAll('#sgHero .cmp-lnum')].map(e=>e.textContent).join(' ')") == "25 32", "landing picture: 25 and 32, large")
    ok(page.locator("#sgHero .cmp-land .cmp-lpv").count() == 2 and page.locator("#sgHero .cmp-lpv .cmp-lbk img").count() == 2 + 5 + 3 + 2,
       "landing picture: each number on its own place-value card (2 rods + 5 cubes, 3 rods + 2 cubes)")
    ok(page.locator("#sgTitle.cmp-tgo .cmp-tw").count() == 3, "landing: the title drops in word by word («संख्याओं» «की» «तुलना»)")
    ok(page.locator("#sgHero .cmp-lsym.on .cmp-sym[data-s='<']").count() == 1, "landing: the < has appeared between them (on «सही चिह्न लगाना»)")
    page.click("#sgBtn", force=True)
    page.wait_for_timeout(1500); shot("00_transition_tutorial")
    ok(page.locator("#phaseGate.show").count() == 1, "the play tap opens the reference's peeking transition")
    wait("document.getElementById('startGate').classList.contains('hidden')", 30000, "start gate to close")
    page.wait_for_timeout(600)
    ok(page.evaluate("CARD.slides[state.idx].id") == "T01", "शुरू करें opens T01")

    slides = CARD["slides"]
    ids = [x["id"] for x in slides]
    SIGN = {">": [(24, 20), (80, 50), (24, 80)], "<": [(76, 20), (20, 50), (76, 80)]}

    def trace(sym, good=True):
        """drag a finger along the dotted sign (good) - or only a short way, then lift (a wrong attempt)"""
        free()
        box = page.locator(".cmp-pvslot .cmp-trace").bounding_box()
        pt = lambda q: (box["x"] + q[0] / 100 * box["width"], box["y"] + q[1] / 100 * box["height"])
        P = SIGN[sym]
        page.mouse.move(*pt(P[0])); page.mouse.down()
        legs = ((P[0], P[1]), (P[1], P[2])) if good else ((P[0], P[1]),)
        for a, b in legs:
            for k in range(1, (13 if good else 5)):
                t = k / 12
                page.mouse.move(*pt((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)))
        page.mouse.up()

    def trace_ready():
        wait("document.querySelector('.cmp-pvslot.on') && !document.body.classList.contains('vo-lock') && getComputedStyle(document.querySelector('.cmp-thand')).opacity > 0.5",
             40000, "the tracing hand after the instruction")

    for i, s in enumerate(slides):
        sid, typ = s["id"], s["type"]
        tag = f"{i + 1:02d}_{sid}"
        goto(i)
        if typ in ("CMP_TEACH_TENS", "CMP_TEACH_ONES"):
            # SME round 5: T01 (story + tens + trace >) and T02 (ones + trace <) are each ONE continuous sequence
            sym = s["data"]["symbol"]
            page.wait_for_timeout(900)
            shot(tag + "_a_mid")
            ok(not page.evaluate(nav_on), f"{sid}: no Next while the teaching plays")
            if typ == "CMP_TEACH_TENS":
                wait("document.querySelector('.cmp-splitlay .cmp-scube.on')", 40000, f"{sid}: the rod comes apart into its ten blocks, counted")
                ok(page.locator(".cmp-splitlay .cmp-scube").count() == 10, f"{sid}: «एक बंडल में दस ब्लॉक्स» - ten yellow blocks out of the rod")
                shot(tag + "_a2_split")
                wait("!document.querySelector('.cmp-splitlay')", 20000, f"{sid}: the ten blocks close up into the rod again")
            wait("document.querySelectorAll('.cmp-pvc:not(.m-tray)').length===2 && !document.querySelector('.cmp-pvc-tab .cmp-hid')", 60000, f"{sid}: both place-value tables built")
            page.wait_for_timeout(300)
            shot(tag + "_b_tables")
            ok(page.locator(".cmp-pvscene .cmp-pvc-head").count() == 4, f"{sid}: दहाई / इकाई headings on both tables")
            ok(page.evaluate("(()=>{const c=document.querySelector('.cmp-pvscene .cmp-pvc').getBoundingClientRect(),t=document.querySelector('.cmp-pvscene .cmp-pvc-tab').getBoundingClientRect();return Math.abs((t.top+t.bottom)/2-(c.top+1.5))<4})()"),
               f"{sid}: the table's top border runs behind the middle of the number card")
            ok(page.evaluate("CARD.slides[state.idx].id") == sid, f"{sid}: still the same slide (one continuous sequence)")
            trace_ready()
            shot(tag + "_c_trace_demo")
            ok(page.locator(f".cmp-pvslot .cmp-trace[data-s='{sym}']").count() == 1, f"{sid}: a dotted {sym} between {s['data']['left']['n']} and {s['data']['right']['n']}")
            trace(sym, good=False)
            page.wait_for_timeout(700)
            shot(tag + "_d_trace_wrong")
            ok(page.locator(".cmp-trace.done").count() == 0 and page.evaluate("state.attempts") == 1, f"{sid}: a short stroke is a wrong attempt (not done)")
            page.wait_for_timeout(600)
            ok(page.evaluate("getComputedStyle(document.querySelector('.cmp-thand')).opacity > 0"), f"{sid}: after a wrong stroke the hand shows the tracing again")
            trace(sym, good=True)
            page.wait_for_timeout(400)
            ok(page.locator(".cmp-trace.done").count() == 1, f"{sid}: a full trace completes the sign")
            shot(tag + "_e_traced")
            wait("document.querySelector('.cmp-trace.cmp-open-on')", 30000, f"{sid}: the open mouth on «मुँह»")
            ok(page.locator(".cmp-trace .cmp-scis line").count() == 2 and page.locator(".cmp-mouth").count() == 0, f"{sid}: the open mouth is the scissor (two lines from the point), no dotted V")
            wait(nav_on, 30000, f"{sid} Next after the praise + reading lines")
            shot(tag + "_f_end")
            ok(page.evaluate(nav_on), f"{sid}: Next (tutorial) only after the whole teaching sequence")
            if typ == "CMP_TEACH_ONES":
                ok([page.locator(".cmp-pvc").nth(k).get_attribute("data-n") for k in (0, 1)] == ["34", "38"], "T02: 34 stays LEFT, 38 right (no swap)")
        elif typ == "CMP_TAP_BIGGER":
            d = s["data"]
            want = min(d["cards"]) if d["want"] == "small" else max(d["cards"])
            other = [n for n in d["cards"] if n != want][0]
            wait("!document.querySelector('.cmp-tcard.cmp-pre')", 15000, f"{sid} cards to activate")
            shot(tag + "_a_question")
            ok(page.inner_text("#promptText").strip() == s["prompt_hi"], f"{sid}: OST «{s['prompt_hi']}»")
            if d["style"] == "digits":
                ok(page.locator(".cmp-tcard.m-digits").count() == 2, f"{sid}: number cards (tables closed) at first")
            ok(not page.evaluate(nav_on), f"{sid}: Next disabled during the question")
            free(); page.click(f".cmp-tcard[data-n='{other}']")
            page.wait_for_timeout(1500); shot(f"{tag}_b_wa1")
            if d["style"] == "digits":
                ok(page.locator(".cmp-tcard.m-digits").count() == 0, f"{sid}: WA1 opens both place-value tables")
            ok(page.locator(f".cmp-tcard[data-n='{other}'].cmp-off").count() == 0, f"{sid}: WA1 does not disable {other}")
            wait("!document.body.classList.contains('vo-lock')", 20000); page.wait_for_timeout(400)
            free(); page.click(f".cmp-tcard[data-n='{other}']")
            page.wait_for_timeout(900)
            ok(page.locator(f".cmp-tcard[data-n='{other}'].cmp-off").count() == 0, f"{sid}: WA2 does not disable {other} while its line plays")
            wait(f"document.querySelector(\".cmp-tcard[data-n='{other}'].cmp-off\")", 20000, f"{sid} WA2 line to end")
            page.wait_for_timeout(500); shot(f"{tag}_b_wa2")
            ok(page.evaluate("document.getElementById('stage').getBoundingClientRect().x === 0 && document.body.scrollLeft === 0"), f"{sid}: the screen stays centred (the page never scrolls)")
            ok(page.locator("#nudgeHand.show").count() == 1, f"{sid}: after WA2 the hand points at {want}")
            free(); page.click(f".cmp-tcard[data-n='{want}']")
            wait("document.querySelector('.cmp-tcard.cmp-correct')", 15000, f"{sid} the right card turns green")
            page.wait_for_timeout(700)
            ok(not page.evaluate(nav_on), f"{sid}: no Next button (guided / practice)")
            shot(tag + "_c_done")
            ok(not page.locator(f".cmp-tcard[data-n='{want}'] .cmp-tick").is_visible(), f"{sid}: green card, no tick badge")
            wait(f"state.idx !== {i}", 30000, f"{sid}: moves on by itself"); ok(page.evaluate("state.idx") == i + 1, f"{sid}: moves on by itself (no Next)")
        elif typ == "CMP_SYMBOL_FILL":
            d = s["data"]; wrong = "<" if d["correct"] == ">" else ">"
            wait("!document.querySelector('.cmp-symfill.cmp-pre')", 15000, f"{sid} buttons")
            shot(tag + "_a_question")
            free(); page.click(f".cmp-symbtn[data-s='{wrong}']")
            page.wait_for_timeout(1700); shot(tag + "_b_wa1")
            ok(page.locator(".cmp-blank .cmp-fly").count() == 0, f"{sid}: WA1 wrong sign returned to its card")
            ok(page.locator(".cmp-overlay").count() == 0, f"{sid}: no pop-up on a wrong attempt")
            wait("!document.body.classList.contains('vo-lock')", 20000); page.wait_for_timeout(400)
            free(); page.click(f".cmp-symbtn[data-s='{wrong}']")
            wait(f"document.querySelector(\".cmp-symbtn[data-s='{wrong}'].cmp-off\")", 20000, f"{sid} WA2 line to end")
            page.wait_for_timeout(500); shot(tag + "_c_wa2")
            ok(page.locator("#nudgeHand.show").count() == 1, f"{sid}: after WA2 the hand points at the right sign")
            ex0 = page.evaluate("document.querySelector('.cmp-expr').getBoundingClientRect().top")
            free(); page.click(f".cmp-symbtn[data-s='{d['correct']}']")
            wait("document.querySelector('.cmp-symfill.cmp-solved')", 15000, f"{sid} the right sign is in")
            page.wait_for_timeout(700)
            ok(not page.evaluate(nav_on), f"{sid}: no Next button (guided / practice)")
            page.wait_for_timeout(500)
            ok(abs(page.evaluate("document.querySelector('.cmp-expr').getBoundingClientRect().top") - ex0) < 3, f"{sid}: the equation grows downward from where it was (no shift)")
            shot(tag + "_d_done")
            ok(page.locator(".cmp-blank.filled").count() == 1, f"{sid}: the right sign sits in the box")
            ok(page.locator(".cmp-symfill.cmp-solved").count() == 1 and page.locator(".cmp-expr .cmp-tick").count() == 0, f"{sid}: the other sign card leaves the screen, no tick")
            # and a clean first-try run, by DRAG this time
            goto(i)
            wait("!document.querySelector('.cmp-symfill.cmp-pre')", 15000)
            free(); bb = page.locator(f".cmp-symbtn[data-s='{d['correct']}']").bounding_box()
            tb = page.locator(".cmp-blank").bounding_box()
            page.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); page.mouse.down()
            page.mouse.move(tb["x"] + 40, tb["y"] + 40, steps=12); page.mouse.move(tb["x"] + tb["width"] / 2, tb["y"] + tb["height"] / 2, steps=4); page.mouse.up()
            wait("document.querySelector('.cmp-blank.filled')", 15000, f"{sid} the sign dragged into the box")
            page.wait_for_timeout(700)
            ok(not page.evaluate(nav_on), f"{sid}: no Next button (guided / practice)")
            shot(tag + "_e_correct_drag")
            wait(f"state.idx !== {i}", 30000, f"{sid}: moves on by itself"); ok(page.evaluate("state.idx") == i + 1, f"{sid}: moves on by itself (no Next)")
        elif typ == "CMP_REF_PICK":
            d = s["data"]; wrongs = [n for n in d["options"] if n != d["answer"]]
            wait("!document.querySelector('.cmp-refpick.cmp-pre')", 15000)
            shot(tag + "_a_question")
            ok(page.inner_text("#promptText").strip() == s["prompt_hi"], f"{sid}: OST «{s['prompt_hi']}»")
            for k in range(3):
                free(); page.click(f".cmp-opt[data-n='{wrongs[k % 2]}']")
                page.wait_for_timeout(1300 if k < 2 else 900)
                shot(f"{tag}_b_wa{k + 1}")
                wait("!document.body.classList.contains('vo-lock')", 20000)
                page.wait_for_timeout(500)
            ok(page.locator(".cmp-opt.cmp-off").count() == 2, f"{sid}: WA3 leaves only the answer")
            ok(page.locator("#nudgeHand.show").count() == 1, f"{sid}: after WA3 the hand points at {d['answer']}")
            ok(page.locator(".cmp-dg-hl").count() >= 2, f"{sid}: after the wrong attempts the tens digits stay lit")
            free(); page.click(f".cmp-opt[data-n='{d['answer']}']")
            wait("document.querySelector('.cmp-refpick.cmp-solved')", 15000, f"{sid} the answer in the gap")
            page.wait_for_timeout(700)
            ok(not page.evaluate(nav_on), f"{sid}: no Next button (guided / practice)")
            shot(tag + "_c_done")
            ok(page.text_content(".cmp-ref-blank").strip() == str(d["answer"]), f"{sid}: {d['answer']} moved into the gap")
            ok(page.locator(".cmp-refpick.cmp-solved").count() == 1, f"{sid}: the other options leave, the sentence grows")
            wait(f"state.idx !== {i}", 30000, f"{sid}: moves on by itself"); ok(page.evaluate("state.idx") == i + 1, f"{sid}: moves on by itself (no Next)")
        elif typ == "CMP_TRUE_STATEMENT":
            wait("!document.querySelector('.cmp-truestmt.cmp-pre')", 15000)
            shot(tag + "_a_question")
            free(); page.click(".cmp-stmt[data-s='>']"); page.wait_for_timeout(1200); shot(tag + "_b_wa1")
            wait("!document.body.classList.contains('vo-lock')", 20000); page.wait_for_timeout(400)
            free(); page.click(".cmp-stmt[data-s='>']")
            wait("document.querySelector(\".cmp-stmt[data-s='>'].cmp-off\")", 20000, "P03 WA2 line to end")
            page.wait_for_timeout(500); shot(tag + "_c_wa2")
            ok(page.locator("#nudgeHand.show").count() == 1, "P03: after WA2 the hand points at the right card")
            free(); page.click(".cmp-stmt[data-s='<']")
            wait("document.querySelector('.cmp-stmt.cmp-correct')", 15000, f"{sid} the right card turns green")
            page.wait_for_timeout(700)
            ok(not page.evaluate(nav_on), f"{sid}: no Next button (guided / practice)")
            shot(tag + "_d_done")
            ok(page.locator(".cmp-tick").count() == 0, "P03: the right card turns green, no ✓ tick badge")
        elif typ == "CMP_SORT":
            d = s["data"]; P = d["pivot"]
            wait("!document.querySelector('.cmp-chip.cmp-pre')", 15000)
            shot(tag + "_a_question")
            boxes = page.evaluate("[...document.querySelectorAll('.cmp-bin')].map(b => b.dataset.k)")
            ok(boxes == ["small", "big"], f"{sid}: «{P} से छोटी» on the left, «{P} से बड़ी» on the right")
            ok(page.locator(".cmp-chiptray .cmp-chip").count() == 3, f"{sid}: the tray under the boxes holds three cards at a time")

            def drag(n, which):
                free()
                cb = page.locator(f".cmp-chip[data-n='{n}']").bounding_box()
                tb = page.locator(f".cmp-bin.{which}").bounding_box()
                page.mouse.move(cb["x"] + cb["width"] / 2, cb["y"] + cb["height"] / 2); page.mouse.down()
                page.mouse.move(tb["x"] + tb["width"] / 2, tb["y"] + tb["height"] / 2, steps=10); page.mouse.up()
            # user 2026-12-05: the order is shuffled, and when the question ends the hand carries the FIRST tray card into
            # its box - nothing can be dragged or tapped meanwhile
            wait("document.querySelector('.cmp-sort.cmp-demo')", 20000, f"{sid}: the hand demo starts")
            ok(page.evaluate("document.body.classList.contains('vo-lock')"), f"{sid}: during the hand demo the screen is locked (nothing to drag or tap)")
            shot(tag + "_a2_demo")
            ok(page.locator(".cmp-dragghost").count() == 1, f"{sid}: SME round 5 - the hand shows a drag of the first card (a ghost)")
            wait("!document.querySelector('.cmp-sort.cmp-demo') && !document.body.classList.contains('vo-lock')", 20000, f"{sid}: the hand demo ends, the child's turn")
            ok(page.locator(".cmp-bin .cmp-chip.placed").count() == 0 and page.locator(".cmp-chiptray .cmp-chip").count() == 3,
               f"{sid}: the demo places nothing - the child places the first card")
            first = page.evaluate("+document.querySelector('.cmp-chiptray .cmp-chip').dataset.n")
            right_bin = "big" if first > P else "small"; wrong_bin = "small" if right_bin == "big" else "big"
            free(); cb = page.locator(f".cmp-chip[data-n='{first}']").bounding_box()
            page.mouse.move(cb["x"] + 60, cb["y"] + 60); page.mouse.down(); page.mouse.move(80, 700, steps=6); page.mouse.up()
            page.wait_for_timeout(300)
            ok(page.evaluate("state.attempts") == 0, f"{sid}: a drop outside both boxes is not counted")
            for k in range(3):
                drag(first, wrong_bin); page.wait_for_timeout(1400 if k else 900)
                shot(f"{tag}_b_{first}_wa{k + 1}")
                if k == 1:
                    ok(page.locator(".cmp-cmp-pop, .cmp-overlay").count() == 0, f"{sid}: WA2 has no pop-up")
                wait("!document.body.classList.contains('vo-lock')", 20000)
                page.wait_for_timeout(600)
            ok(page.locator(f".cmp-bin.{right_bin}.cmp-bin-hl").count() == 1, f"{sid}: WA3 lights the right box for {first}")
            ok(page.locator(".cmp-dragghost").count() == 1, f"{sid}: WA3 then the hand shows the drag")
            shot(f"{tag}_b_{first}_handdrag")
            drag(first, wrong_bin); page.wait_for_timeout(500)
            ok(page.locator(f".cmp-chip[data-n='{first}'].placed").count() == 0, f"{sid}: after WA3 the wrong box still refuses {first}")
            drag(first, right_bin); page.wait_for_timeout(900)
            for _ in range(len(d["items"])):             # then whatever the tray holds, card by card
                left = page.evaluate("[...document.querySelectorAll('.cmp-chiptray .cmp-chip:not(.placed)')].map(c=>+c.dataset.n)")
                if not left:
                    break
                drag(left[0], "big" if left[0] > P else "small"); page.wait_for_timeout(900)
            wait("document.querySelector('.cmp-chiptray.gone')", 12000, f"{sid}: all sorted")
            page.wait_for_timeout(900)
            shot(tag + "_c_done")
            ok(not page.evaluate(nav_on), f"{sid}: no Next button (practice)")
            ok(page.locator(".cmp-chip.placed").count() == len(d["items"]), f"{sid}: all {len(d['items'])} cards placed")
            ok(page.locator(".cmp-chiptray.gone").count() == 1, f"{sid}: after the last card the tray is gone")
            wait(f"state.idx !== {i}", 30000, f"{sid}: moves on by itself after «शाबाश! आपने सभी…»")
        elif typ == "SPACE_RACE":
            # user 2026-12-05: no racer picker - the intro starts by itself, Swiftee's UFO lands in the middle
            ok(page.locator(".sr-select, .sr-card, .sr-go").count() == 0, "GAME: no racer picker and no Play button")
            page.wait_for_timeout(2600)
            shot(tag + "_0_intro")
            ok(page.locator(".sr-intro").count() == 1, "GAME: the intro starts by itself")
            ok(page.locator(".sr-intro .sr-iufo").count() == 1, "GAME: Swiftee's UFO lands on the middle pad")
            for bi, (a, b2) in enumerate(s["data"]["blockers"]):
                wait("document.querySelector('.sr-btn.live')", 30000, f"GAME blocker {bi + 1}")
                if bi == 0:
                    shot(tag + "_c_blocker1")
                    ok(page.locator(".sr-ship.me.ufo[data-id='swiftee']").count() == 1, "GAME: the child's racer is Swiftee's UFO, outlined")
                    ok([x for x in page.evaluate("[...document.querySelectorAll('.sr-ship')].map(e=>e.dataset.id)")] == ["dino", "swiftee", "alien"], "GAME: the UFO in the middle lane, dino and alien either side")
                    ok(page.locator(".sr-slot .q").count() == 1, "GAME: the sign box shows a grey «?»")
                want = ">" if a > b2 else "<"; wrong = "<" if want == ">" else ">"
                if bi in (0, 3):
                    for _ in range(3):
                        free(); page.click(f".sr-btn[data-s='{wrong}']")
                        page.wait_for_timeout(1700)
                        wait("document.querySelector('.sr-btn.live')", 4000)
                    ok(page.locator(".sr-blocker .sr-rnum").count() == 2, f"GAME: blocker {bi + 1} still there after 3 wrong taps")
                    ok(page.locator("#hintOverlay.show, .cmp-overlay, .nudge-hand.show").count() == 0, "GAME: no hint / pop-up / hand on wrong taps")
                free(); page.click(f".sr-btn[data-s='{want}']")
                if bi == 1:
                    page.wait_for_timeout(1100); shot(tag + "_d_clearing")
                page.wait_for_timeout(400)
            wait("document.querySelector('.sr-station.beam')", 30000, "GAME: the mothership arrives and beams the pods up")
            page.wait_for_timeout(1500)
            shot(tag + "_e_docking")
            ok(page.locator(".sr-step.done").count() == 5, "GAME: all 5 asteroids cleared")
            wait("document.querySelector('#fxLayer .fx-confetti, .fx-confetti')", 6000, "GAME: confetti when the child's pod is inside")
            shot(tag + "_f_confetti")
            wait("CARD.slides[state.idx].type==='CELEBRATION'", 30000, "GAME: on to the end screen after the line")
            page.wait_for_timeout(2500)
            shot(tag + "_g_endscreen")
            ok(page.locator("#endScreen.show").count() == 1, "GAME → the reference end screen (with its GIF)")
        elif typ == "CELEBRATION":
            page.wait_for_timeout(2500)
            shot(tag)
            ok(page.locator("#endScreen.show").count() == 1, "CEL: the reference end screen shows")
            wait("document.getElementById('endBtn').classList.contains('show')", 20000, "CEL arrow after the line")

    # full-flow sanity: Next after T02's tracing goes through the guided gate to G01
    goto(ids.index("T02"))
    trace_ready(); trace("<", good=True)
    wait(nav_on, 30000)
    free(); page.click("#navBtn", force=True)   # the reference Next pulses forever: never "stable" to Playwright
    wait("CARD.slides[state.idx].id==='G01'", 30000, "T02 Next to open G01 (guided Q1)")
    ok(page.evaluate("CARD.slides[state.idx].id") == "G01", "T02 → (phase gate) → G01")

    # user 2026-12-05: Next after P03 shows the repo's transition («अब आपकी बारी!») before P04
    goto(ids.index("P03"))
    wait("document.querySelectorAll('.cmp-stmt').length==2 && !document.body.classList.contains('vo-lock')", 30000, "P03 cards")
    page.wait_for_timeout(600)
    d3 = slides[ids.index("P03")]["data"]
    free(); page.locator(f".cmp-stmt[data-s='{d3['correct']}']").click(force=True)
    wait("document.getElementById('phaseGate').classList.contains('show')", 30000, "P03 solved → (by itself) the transition screen")
    page.wait_for_timeout(2500)
    shot("13b_gate_before_P04")
    ok(page.evaluate("document.getElementById('phaseGateTitle').textContent") == "अब आपकी बारी!", "P03 → transition screen «अब आपकी बारी!»")
    wait("CARD.slides[state.idx].id==='P04' && !document.getElementById('phaseGate').classList.contains('show')", 30000, "the transition ends on P04")
    ok(page.evaluate("CARD.slides[state.idx].id") == "P04", "P03 → (transition) → P04")

    # user 2026-12-05: no sound may START while the tab is hidden (P04's cards used to pop in with their bloop in the
    # background), and the screen carries on once the tab is back
    goto(ids.index("P04"))
    page.evaluate("""()=>{ window.__hid = false; window.__snd = [];
      const log = k =>{ if(window.__hid) window.__snd.push(k); };
      const p0 = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function(){ log('audio'); return p0.apply(this, arguments); };
      const o0 = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function(){ if(this.context.state === 'running') log('tone'); return o0.apply(this, arguments); };
      window.__hide = on =>{ window.__hid = on; Object.defineProperty(document, 'hidden', { configurable: true, get: ()=> on });
        document.dispatchEvent(new Event('visibilitychange')); }; }""")
    wait("document.querySelector('.cmp-chiptray')", 15000)
    page.evaluate("window.__hide(true)"); page.wait_for_timeout(12000)
    ok(page.evaluate("window.__snd.length") == 0, f"hidden tab: no sound starts in the background (heard: {page.evaluate('window.__snd')})")
    page.evaluate("window.__hide(false)")
    wait("!document.querySelector('.cmp-sort.cmp-demo') && !document.body.classList.contains('vo-lock') && document.querySelectorAll('.cmp-chiptray .cmp-chip').length==3", 40000, "hidden tab: P04 carries on when the tab is back")
    ok(page.evaluate("CARD.slides[state.idx].id") == "P04" and page.locator(".cmp-chiptray .cmp-chip").count() == 3, "hidden tab: P04 carries on when the tab is back (the demo has run, the child's turn)")

    # idle behaviour: G03 first idle = ghost hand (no submit); later idles pulse both cards
    goto(ids.index("G03"))
    wait("!document.querySelector('.cmp-tcard.cmp-pre')", 15000)
    free(); page.wait_for_timeout(13600)   # nudges after 13 s (checklist 12-14 s; card nudge_timeout_ms)
    ok(page.locator("#nudgeHand.show").count() == 1, "G03: first 13 s idle - the reference's hand demonstrates the tap")
    shot("zz_G03_ghost_hand")
    ok(not page.evaluate(nav_on) and page.locator(".cmp-tcard.cmp-correct").count() == 0, "G03: the hand does not submit")
    page.wait_for_timeout(13400)
    ok(page.locator(".cmp-tcard.cmp-pulse").count() == 2, "G03: second idle pulses both cards (and asks the question again)")

    ok(not errors, "no console errors / page errors / failed requests" + ("" if not errors else ": " + " | ".join(errors[:6])))
    b.close()

srv.shutdown()
w = max(len(m) for _, m in results)
for st, m in results:
    print(f"  {st}  {m}")
print(f"\n{sum(1 for s, _ in results if s == 'PASS')} pass / {len(problems)} fail · screenshots in {OUT}")
sys.exit(1 if problems else 0)
