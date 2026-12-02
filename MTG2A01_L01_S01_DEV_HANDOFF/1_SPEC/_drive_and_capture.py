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
    ok(page.locator("#sgBtn.sg-waiting").count() == 1, "play button not offered while the greeting plays")
    wait("!document.getElementById('sgBtn').classList.contains('sg-waiting')", 30000, "play button after the greeting")
    shot("00_landing_play")
    ok(page.inner_text("#sgTitle") == "कौन-सी संख्या बड़ी?", "landing title is «कौन-सी संख्या बड़ी?»")
    ok(page.locator("#sgHero .cmp-land .cmp-tray-wrap").count() == 2, "landing picture: the children with their two trays")
    page.click("#sgBtn", force=True)
    page.wait_for_timeout(1500); shot("00_transition_tutorial")
    ok(page.locator("#phaseGate.show").count() == 1, "the play tap opens the reference's peeking transition")
    wait("document.getElementById('startGate').classList.contains('hidden')", 30000, "start gate to close")
    page.wait_for_timeout(600)
    ok(page.evaluate("CARD.slides[state.idx].id") == "T01", "शुरू करें opens T01")

    slides = CARD["slides"]
    for i, s in enumerate(slides):
        sid, typ = s["id"], s["type"]
        tag = f"{i + 1:02d}_{sid}"
        goto(i)
        if typ in ("CMP_TRAYS_INTRO", "CMP_ONES_NEXT", "CMP_SYMBOL_INTRO", "CMP_HOUSES"):
            ok(not page.evaluate(nav_on), f"{sid}: Next disabled while the story plays")
            page.wait_for_timeout(900)
            shot(tag + "_a_mid")
            wait(nav_on, 30000, f"{sid} Next to enable")
            page.wait_for_timeout(400)
            shot(tag + "_b_end")
            ok(page.evaluate(nav_on), f"{sid}: Next enabled after the last VO step")
            if typ == "CMP_SYMBOL_INTRO":
                ok(page.locator(".cmp-sym-panel .cmp-grp").first.get_attribute("data-n") == "38", "T04: 38 moved to the LEFT of 34")
        elif typ == "CMP_TENS_FIRST":
            wait("document.querySelectorAll('.cmp-bnum.cmp-btn-on').length===2", 30000, "T02 number buttons to activate")
            shot(tag + "_a_tap")
            ok(page.inner_text(".tut-prompt") == s["data"]["tap_prompt_hi"], "T02: title switches to «बड़ी संख्या पर टैप कीजिए।»")
            free(); page.click(".cmp-board[data-n='26'] .cmp-bnum")
            page.wait_for_timeout(500)
            ok(not page.evaluate(nav_on), "T02: wrong tap (26) does not enable Next")
            page.wait_for_timeout(900)
            free(); page.click(".cmp-board[data-n='34'] .cmp-bnum")
            wait(nav_on, 8000, "T02 Next after correct")
            shot(tag + "_b_correct")
            ok(page.locator(".cmp-board[data-n='34'] .cmp-bnum.cmp-correct").count() == 1 and not page.locator(".cmp-board[data-n='34'] .cmp-tick").is_visible(), "T02: the 34 box turns green, no tick badge")
        elif typ == "CMP_TAP_BIGGER":
            d = s["data"]; big = max(d["cards"]); small = min(d["cards"])
            wait("!document.querySelector('.cmp-tcard.cmp-pre')", 15000, f"{sid} cards to activate")
            shot(tag + "_a_question")
            ok(not page.evaluate(nav_on), f"{sid}: Next disabled during the question")
            for k in range(len(d["ladder"])):
                page.wait_for_timeout(300)
                if page.locator(f".cmp-tcard[data-n='{small}'].cmp-off").count():
                    break
                free(); page.click(f".cmp-tcard[data-n='{small}']")
                page.wait_for_timeout(1500)
                shot(f"{tag}_b_wa{k + 1}")
                wait("!state.locked", 2000)
                page.wait_for_timeout(1200)
            ok(page.locator(f".cmp-tcard[data-n='{small}'].cmp-off").count() == 1, f"{sid}: last rung disables {small}")
            ok(page.locator(f".cmp-tcard[data-n='{big}'].cmp-outline").count() == 1, f"{sid}: last rung outlines {big}")
            page.wait_for_timeout(800)
            free(); page.click(f".cmp-tcard[data-n='{big}']")
            wait(nav_on, 8000, f"{sid} Next after the child taps {big}")
            shot(tag + "_c_done")
            ok(page.locator(f".cmp-tcard[data-n='{big}'] .cmp-tick").count() == 1, f"{sid}: tick on {big}")
        elif typ == "CMP_SYMBOL_FILL":
            d = s["data"]; wrong = "<" if d["correct"] == ">" else ">"
            wait("!document.querySelector('.cmp-symfill.cmp-pre')", 15000, f"{sid} buttons")
            shot(tag + "_a_question")
            free(); page.click(f".cmp-symbtn[data-s='{wrong}']")
            page.wait_for_timeout(1700)
            shot(tag + "_b_wa1")
            ok(page.locator(".cmp-blank .cmp-fly").count() == 0, f"{sid}: WA1 wrong symbol returned to its button")
            wait("document.querySelector('.cmp-symfill') && !document.querySelector('.cmp-overlay')", 8000)
            page.wait_for_timeout(1500)
            free(); page.click(f".cmp-symbtn[data-s='{wrong}']")
            wait("document.querySelector('.cmp-overlay')", 6000, f"{sid} hint pop-up")
            ok(page.locator(".cmp-return[disabled]").count() == 1, f"{sid}: return arrow disabled while the hint plays")
            wait("document.querySelector('.cmp-return.on')", 12000, f"{sid} return arrow to enable")
            shot(tag + "_c_wa2_popup")
            free(); page.click(".cmp-return")
            page.wait_for_timeout(700)
            ok(page.locator(".cmp-overlay").count() == 0, f"{sid}: return closes the pop-up")
            free(); page.click(f".cmp-symbtn[data-s='{wrong}']")
            wait(nav_on, 15000, f"{sid} Next after WA3 show-answer")
            shot(tag + "_d_wa3_reveal")
            ok(page.locator(f".cmp-blank.filled").count() == 1, f"{sid}: WA3 places the right symbol automatically")
            # and a clean first-try run, by DRAG this time
            goto(i)
            wait("!document.querySelector('.cmp-symfill.cmp-pre')", 15000)
            free(); bb = page.locator(f".cmp-symbtn[data-s='{d['correct']}']").bounding_box()
            tb = page.locator(".cmp-blank").bounding_box()
            page.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2); page.mouse.down()
            page.mouse.move(tb["x"] + 40, tb["y"] + 40, steps=12); page.mouse.move(tb["x"] + tb["width"] / 2, tb["y"] + tb["height"] / 2, steps=4); page.mouse.up()
            wait(nav_on, 8000, f"{sid} Next after a correct DRAG")
            shot(tag + "_e_correct_drag")
        elif typ == "CMP_REF_PICK":
            d = s["data"]; wrongs = [n for n in d["options"] if n != d["answer"]]
            wait("!document.querySelector('.cmp-refpick.cmp-pre')", 15000)
            shot(tag + "_a_question")
            for k in range(3):
                free(); page.click(f".cmp-opt[data-n='{wrongs[k % 2]}']")
                page.wait_for_timeout(1300 if k < 2 else 900)
                shot(f"{tag}_b_wa{k + 1}")
                wait("true", 100)
                page.wait_for_timeout(1700)
            ok(page.locator(".cmp-opt.cmp-off").count() == 2, f"{sid}: WA3 disables the two wrong options")
            free(); page.click(f".cmp-opt[data-n='{d['answer']}']")
            wait(nav_on, 8000, f"{sid} Next")
            shot(tag + "_c_done")
            ok(page.inner_text(".cmp-ref-blank") == str(d["answer"]), f"{sid}: the blank fills with {d['answer']}")
        elif typ == "CMP_TRUE_STATEMENT":
            wait("!document.querySelector('.cmp-truestmt.cmp-pre')", 15000)
            shot(tag + "_a_question")
            free(); page.click(".cmp-stmt[data-s='>']"); page.wait_for_timeout(1200); shot(tag + "_b_wa1")
            page.wait_for_timeout(1500)
            free(); page.click(".cmp-stmt[data-s='>']"); page.wait_for_timeout(1500); shot(tag + "_c_wa2")
            ok(page.locator(".cmp-stmt[data-s='>'].cmp-off").count() == 1, "P03: WA2 disables the wrong card")
            page.wait_for_timeout(1200)
            free(); page.click(".cmp-stmt[data-s='<']")
            wait(nav_on, 8000, "P03 Next")
            shot(tag + "_d_done")
        elif typ == "CMP_SORT":
            d = s["data"]; P = d["pivot"]
            wait("!document.querySelector('.cmp-chip.cmp-pre')", 15000)
            shot(tag + "_a_question")

            def drag(n, which):
                free()
                cb = page.locator(f".cmp-chip[data-n='{n}']").bounding_box()
                tb = page.locator(f".cmp-bin.{which}").bounding_box()
                page.mouse.move(cb["x"] + cb["width"] / 2, cb["y"] + cb["height"] / 2); page.mouse.down()
                page.mouse.move(tb["x"] + tb["width"] / 2, tb["y"] + tb["height"] / 2, steps=10); page.mouse.up()
            first = d["items"][0]
            right_bin = "big" if first > P else "small"; wrong_bin = "small" if right_bin == "big" else "big"
            # drop outside both boxes: not an error
            free(); cb = page.locator(f".cmp-chip[data-n='{first}']").bounding_box()
            page.mouse.move(cb["x"] + 60, cb["y"] + 60); page.mouse.down(); page.mouse.move(80, 700, steps=6); page.mouse.up()
            page.wait_for_timeout(300)
            ok(page.evaluate("state.attempts") == 0, f"{sid}: a drop outside both boxes is not counted")
            for k in range(3):
                drag(first, wrong_bin); page.wait_for_timeout(1400 if k else 900)
                shot(f"{tag}_b_{first}_wa{k + 1}")
                page.wait_for_timeout(1600)
            ok(page.locator(f".cmp-bin.{right_bin}.cmp-bin-hl").count() == 1, f"{sid}: WA3 highlights the right box for {first}")
            drag(first, wrong_bin); page.wait_for_timeout(500)
            ok(page.locator(f".cmp-chip[data-n='{first}'].placed").count() == 0, f"{sid}: after WA3 the wrong box still refuses {first}")
            for n in d["items"]:
                if page.locator(f".cmp-chip[data-n='{n}'].placed").count():
                    continue
                drag(n, "big" if n > P else "small"); page.wait_for_timeout(700)
            wait(nav_on, 12000, f"{sid} Next after all sorted")
            shot(tag + "_c_done")
            ok(page.locator(".cmp-chip.placed").count() == len(d["items"]), f"{sid}: all {len(d['items'])} cards placed")
        elif typ == "SPACE_RACE":
            # round 3.22: the racer carousel comes FIRST, the Mothership Drop intro after शुरू करें
            ok(page.locator(".sr-intro").count() == 0, "GAME: the racer picker comes before the intro")
            page.wait_for_timeout(2200)
            shot(tag + "_a_select")
            ok(page.locator(".sr-card.on[data-id='dino']").count() == 1, "GAME: the racer in front of the carousel is the choice")
            page.click(".sr-arrow.r"); page.wait_for_timeout(900)
            ok(page.locator(".sr-card.on[data-id='alien']").count() == 1, "GAME: the → arrow turns the carousel to the next racer")
            page.click(".sr-arrow.l"); page.wait_for_timeout(900)
            ok(page.locator(".sr-card.on[data-id='dino']").count() == 1, "GAME: the ← arrow turns it back")
            free(); page.click(".sr-card[data-id='alien']"); page.wait_for_timeout(900)
            ok(page.locator(".sr-card.on[data-id='alien']").count() == 1, "GAME: a tap on a side racer brings it to the front")
            shot(tag + "_b_selected")
            page.click(".sr-go", force=True)
            page.wait_for_timeout(2600)
            shot(tag + "_0_intro")
            ok(page.locator(".sr-intro").count() == 1 and page.locator(".sr-select").count() == 0, "GAME: after शुरू करें the picker goes and the Mothership Drop intro plays")
            for bi, (a, b2) in enumerate(s["data"]["blockers"]):
                wait("document.querySelector('.sr-btn.live')", 30000, f"GAME blocker {bi + 1}")
                if bi == 0:
                    shot(tag + "_c_blocker1")
                    ok(page.locator(".sr-ship.me[data-id='alien']").count() == 1, "GAME: the chosen creature is outlined")
                want = ">" if a > b2 else "<"; wrong = "<" if want == ">" else ">"
                if bi in (0, 3):   # three wrong taps: error sound only, blocker stays, no VO/hint/hand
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
                ok(page.locator(".sr-step.done").count() >= bi, f"GAME: progress {bi + 1}/5")
            wait("document.querySelector('.sr-station.beam')", 30000, "GAME: the mothership arrives and beams the pods up")
            page.wait_for_timeout(1500)
            shot(tag + "_e_docking")
            ok(page.locator(".sr-step.done").count() == 5, "GAME: all 5 progress steps filled")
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

    # full-flow sanity: Next from T05 goes through the guided gate to G01
    goto(4)
    wait(nav_on, 30000)
    free(); page.click("#navBtn", force=True)   # the reference Next pulses forever: never "stable" to Playwright
    wait("CARD.slides[state.idx].id==='G01'", 30000, "T05 Next to open G01 (guided Q1)")
    ok(page.evaluate("CARD.slides[state.idx].id") == "G01", "T05 → (phase gate) → G01")

    # idle behaviour: G03 first idle = ghost hand (no submit); later idles pulse both cards
    goto([x["id"] for x in slides].index("G03"))
    wait("!document.querySelector('.cmp-tcard.cmp-pre')", 15000)
    free(); page.wait_for_timeout(13600)   # round 3.21: nudges after 13 s (checklist 12-14 s; card nudge_timeout_ms)
    ok(page.locator("#nudgeHand.show").count() == 1, "G03: first 13 s idle - the reference's hand demonstrates the tap")
    shot("zz_G03_ghost_hand")
    ok(not page.evaluate(nav_on) and page.locator(".cmp-tick").count() == 0, "G03: the hand does not submit")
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
