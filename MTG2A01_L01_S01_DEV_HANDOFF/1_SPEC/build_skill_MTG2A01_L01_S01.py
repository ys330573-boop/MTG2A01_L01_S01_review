"""MTG2A01_L01_S01 · «कौन-सी संख्या बड़ी?» — round-2 builder (SME review deck MTG2A01_L01_S01_review.pptx).

    card (this file)  ->  3_CURRENT_BUILD/card.json  ->  4_ENGINE/inject_cmp.py  ->  3_CURRENT_BUILD/index.html

Run from the handoff root:   python -I 1_SPEC/build_skill_MTG2A01_L01_S01.py   (runs the injector too)
Round 3: the shell is the reference build's (ananya-goswami/MTG2A01_L03_S01) - see 1_SPEC/REFERENCE_CHROME_INVENTORY.md.

Every VO line below is the deck's text, verbatim except for the fixes listed in CHANGES.md
(romanised words -> Devanagari, stray quotes, 'pr' -> 'पर', 'ससे' -> 'से', doubled danda).
The builder FAILS (exit 1) rather than ship a defect — see the guard_* functions at the bottom.
"""
import sys as _sys
_sys.stdout.reconfigure(encoding="utf-8", errors="replace")
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUILD = os.path.join(ROOT, "3_CURRENT_BUILD")
SKILL = "MTG2A01_L01_S01"

# --------------------------------------------------------------------------------------------
# Hindi number words (VO speaks words; the screen always shows Arabic digits — numeral policy)
# --------------------------------------------------------------------------------------------
HI = ("शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस "
      "बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस "
      "पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चौवालीस पैंतालीस छियालीस "
      "सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ "
      "इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर "
      "पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सतासी "
      "अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे").split()
assert len(HI) == 100, len(HI)

AUDIO_TEXT = {}          # id -> exact Hindi line (what gen_tts.py records; what popups may show)


def vo(i, text):
    text = re.sub(r"\s+", " ", text.strip().strip("“”\"").strip())
    if i in AUDIO_TEXT and AUDIO_TEXT[i] != text:
        raise SystemExit(f"[guard_vo_ids] {i} registered twice with different text")
    AUDIO_TEXT[i] = text
    return i


# ---------------------------------------------------------------- landing + phase gates
# (checklist: the greeting is a one-liner of at most 10 s - "नमस्ते दोस्त!" + the title; the old line ran 10.9 s)
# recorded batch 3 (2026-12-05): the clip says this - no «या दोनों बराबर हैं», no «चलिए शुरू करें!» (see CHANGES.md)
vo("vo_landing", "नमस्ते, दोस्त! मैं हूँ स्विफ्टी। आज हम जानेंगे कि कौन-सी संख्या बड़ी है और कौन-सी छोटी। साथ ही, हम इनके लिए सही चिह्न लगाना भी सीखेंगे।")
# the three transition lines are the reference build's own recordings (lip-synced to its peeking clips)
vo("vo_pt_tutorial", "ध्यान से देखिए और मेरे साथ जानिए। चलिए, शुरू करें!")
vo("vo_pt_guided", "बहुत बढ़िया! चलिए, साथ में करें!")
vo("vo_pt_practice", "वाह! अब आपकी बारी!")

slides = []

# ================================================================================================
# Round 4 (SME review 2026-12): every VO / OST below is the SME's text. Numbers the SME wrote as digits inside a VO
# are spelled out in words (numeral policy: the voice speaks words, the screen shows digits). Lines the SME did not
# give (G02 correct, G04 correct / WA2, G06 WA2, P04 per number) follow the SME's own pattern - see CHANGES.md R8.
# ================================================================================================

# shared tutorial lines: the tracing step (T02 + T04)
vo("vo_trace_prompt", "आइए, अब दोनों संख्याओं के बीच सही तुलना चिह्न लगाते हैं।")
vo("vo_trace_correct", "शाबाश! चिह्न का खुला हुआ मुँह बड़ी संख्या की ओर होता है।")   # as recorded (batch 3)

# ================================================================ TUTORIAL
# T01 -> T02 and T03 -> T04 run on without a Next button (data.auto_next); Next comes after each tracing step.
slides.append({
    "id": "T01", "phase": "tutorial", "eis": "enactive", "type": "CMP_TRAYS_INTRO",
    "prompt_hi": "किसके पास ज़्यादा ब्लॉक्स हैं?",
    "audio": {"steps": [
        vo("vo_t01_1", "आरू और परी ब्लॉक्स से खेल रहे हैं।"),
        vo("vo_t01_2", "आइए देखते हैं, किसके पास ज़्यादा ब्लॉक्स हैं!"),
        vo("vo_t01_3", "एक बंडल में दस ब्लॉक्स हैं, यानी यह एक दहाई है।"),
        vo("vo_t01_4", "आरू के पास तीन दहाई और चार इकाई, यानी चौंतीस ब्लॉक्स हैं।"),
        vo("vo_t01_5", "परी के पास दो दहाई और छह इकाई, यानी छब्बीस ब्लॉक्स हैं।"),
    ]},
    "data": {"left": {"n": 34, "name": "आरू", "kid": "ch_aaru_point"},
             "right": {"n": 26, "name": "परी", "kid": "ch_pari_point"}, "auto_next": True},
})
slides.append({
    "id": "T02", "phase": "tutorial", "eis": "iconic", "type": "CMP_TENS_FIRST",
    "prompt_hi": "पहले दहाइयाँ देखिए",
    "audio": {
        "steps": [
            vo("vo_t02_0", "आइए, दोनों संख्याओं की तुलना करते हैं।"),
            vo("vo_t02_1", "पहले दहाइयाँ देखिए।"),
            vo("vo_t02_2", "तीन दहाइयाँ, दो दहाइयों से ज़्यादा हैं।"),
            vo("vo_t02_3", "इसलिए, संख्या चौंतीस, संख्या छब्बीस से बड़ी है।"),
        ],
        "trace": "vo_trace_prompt",
        "trace_correct": "vo_trace_correct",
        "read": vo("vo_t02_read", "इसे हम पढ़ेंगे, संख्या चौंतीस, संख्या छब्बीस से बड़ी है।"),
    },
    "data": {"left": {"n": 34, "kid": "ch_aaru_point"}, "right": {"n": 26, "kid": "ch_pari_point"},
             "symbol": ">", "signal_name": "symbol_trace_first_try"},
})
slides.append({
    "id": "T03", "phase": "tutorial", "eis": "iconic", "type": "CMP_ONES_NEXT",
    "prompt_hi": "दहाइयाँ बराबर हैं, तो इकाइयाँ देखिए",
    "audio": {"steps": [
        vo("vo_t03_1", "आइए, अब चौंतीस और अड़तीस की तुलना करते हैं।"),
        vo("vo_t03_2", "दोनों संख्याओं में तीन-तीन दहाइयाँ हैं।"),
        vo("vo_t03_3", "दहाइयाँ बराबर हैं, तो अब इकाइयाँ देखते हैं।"),
        vo("vo_t03_4", "चार इकाइयाँ, आठ इकाइयों से कम हैं।"),
        vo("vo_t03_5", "इसलिए, संख्या चौंतीस, संख्या अड़तीस से छोटी है।"),
    ]},
    "data": {"left": {"n": 34}, "right": {"n": 38}, "auto_next": True},
})
slides.append({
    "id": "T04", "phase": "tutorial", "eis": "symbolic", "type": "CMP_TRACE",
    "prompt_hi": "सही तुलना चिह्न लगाइए",
    "audio": {
        "steps": [],
        "trace": "vo_trace_prompt",
        "trace_correct": "vo_trace_correct",
        "read": vo("vo_t04_read", "इसे हम पढ़ेंगे, संख्या चौंतीस, संख्या अड़तीस से छोटी है।"),
    },
    # 34 stays on the LEFT, 38 on the right (no swap); the dotted < opens toward 38
    "data": {"left": {"n": 34}, "right": {"n": 38}, "symbol": "<", "signal_name": "symbol_trace_first_try"},
})

# ================================================================ GUIDED
BIG_OST, BIG_VO = "बड़ी संख्या चुनिए।", "इनमें से बड़ी संख्या पर टैप कीजिए।"
SMALL_OST, SMALL_VO = "छोटी संख्या चुनिए।", "इनमें से छोटी संख्या पर टैप कीजिए।"
vo("vo_g_big_prompt", BIG_VO)
vo("vo_g_small_prompt", SMALL_VO)


def tap_slide(sid, eis, cards, want, style, correct, wa1, wa2, rungs, extra=None):
    d = {"cards": cards, "want": want, "style": style, "ladder": rungs, "signal_name": "compare_tap_first_try"}
    d.update(extra or {})
    return {
        "id": sid, "phase": "guided", "eis": eis, "type": "CMP_TAP_BIGGER",
        "prompt_hi": BIG_OST if want == "big" else SMALL_OST,
        "audio": {
            "prompt": "vo_g_big_prompt" if want == "big" else "vo_g_small_prompt",
            "correct": vo(f"vo_{sid.lower()}_correct", correct),
            "ladder": [vo(f"vo_{sid.lower()}_wa1", wa1), vo(f"vo_{sid.lower()}_wa2", wa2)],
        },
        "data": d,
    }


# data.style: "blocks" = place-value cards with their blocks from the start; "digits" = number cards whose
# place-value tables (blocks) open on WA1. data.ladder[k] = what wrong attempt k+1 shows.
slides.append(tap_slide("G01", "iconic", [42, 35], "big", "blocks", "शाबाश! बयालीस बड़ी संख्या है।",
                        "दोनों संख्याओं की दहाइयाँ देखिए। किसमें ज़्यादा दहाइयाँ हैं?",
                        "बयालीस में चार दहाइयाँ हैं और पैंतीस में तीन दहाइयाँ हैं। इसलिए बयालीस, पैंतीस से बड़ी है।",
                        ["tens_cols", "explain_tens"]))
slides.append(tap_slide("G02", "symbolic", [38, 52], "small", "digits", "शाबाश! अड़तीस छोटी संख्या है।",
                        "इस बार छोटी संख्या चुननी है। किस संख्या में दहाइयाँ कम हैं?",
                        "अड़तीस में तीन दहाइयाँ हैं और बावन में पाँच दहाइयाँ हैं। इसलिए अड़तीस, बावन से छोटी है।",
                        ["open_tens_cols", "explain_tens"]))
slides.append(tap_slide("G03", "symbolic", [64, 61], "big", "digits", "शाबाश! चौंसठ बड़ी संख्या है।",
                        "दोनों संख्याओं में दहाइयाँ बराबर हैं। अब इकाइयाँ देखिए। किसमें ज़्यादा इकाइयाँ हैं?",
                        "चौंसठ में चार इकाइयाँ हैं और इकसठ में एक इकाई है। इसलिए चौंसठ, इकसठ से बड़ी है।",
                        ["open_tens_then_ones", "explain_ones"], {"ghost_hand_first_idle": True}))

SYM_OST = "सही चिह्न चुनिए।"
vo("vo_sym_prompt", "दोनों संख्याओं की तुलना कीजिए और सही चिह्न चुनिए।")
vo("vo_sym_wa1", "चिह्न का खुला हुआ मुँह बड़ी संख्या की ओर होता है।")   # as recorded (batch 3)


def symbol_slide(sid, a, b, correct_text, wa2_text):
    sym = ">" if a > b else "<"
    return {
        "id": sid, "phase": "guided", "eis": "symbolic", "type": "CMP_SYMBOL_FILL",
        "prompt_hi": SYM_OST,
        "audio": {"prompt": "vo_sym_prompt", "correct": vo(f"vo_{sid.lower()}_correct", correct_text),
                  "wa1": "vo_sym_wa1", "wa2": vo(f"vo_{sid.lower()}_wa2", wa2_text)},
        "data": {"left": a, "right": b, "correct": sym, "signal_name": "symbol_fill_first_try"},
    }


# order G04 -> G05 -> G06 (SME); G04's numbers are now 31 and 13
slides.append(symbol_slide("G04", 31, 13, "शाबाश! इकतीस, तेरह से बड़ी संख्या है।",
                           "इकतीस, तेरह से बड़ी है। इसलिए चिह्न का खुला हुआ मुँह इकतीस की ओर होगा।"))
slides.append(symbol_slide("G05", 76, 67, "शाबाश! छिहत्तर, सड़सठ से बड़ी संख्या है।",
                           "छिहत्तर, सड़सठ से बड़ी है। इसलिए चिह्न का खुला हुआ मुँह छिहत्तर की ओर होगा।"))
slides.append(symbol_slide("G06", 29, 41, "शाबाश! उनतीस, इकतालीस से छोटी संख्या है।",
                           "उनतीस, इकतालीस से छोटी है। इसलिए चिह्न का खुला हुआ मुँह इकतालीस की ओर होगा।"))

# ================================================================ PRACTICE
vo("vo_try_again", "फिर से कोशिश कीजिए।")
slides.append({
    "id": "P01", "phase": "practice", "eis": "symbolic", "type": "CMP_REF_PICK",
    "prompt_hi": "कौन-सी संख्या 41 से छोटी है?",
    "audio": {
        "prompt": vo("vo_p01_prompt", "कौन-सी संख्या इकतालीस से छोटी है? उस पर टैप कीजिए।"),
        "correct": vo("vo_p01_correct", "शाबाश! उनतालीस, इकतालीस से छोटी है।"),
        "wa1": "vo_try_again",
        "wa2": vo("vo_p01_wa2", "इकतालीस में चार दहाइयाँ हैं। ध्यान से देखिए, किस संख्या में चार से कम दहाइयाँ हैं?"),
        "wa3": vo("vo_p01_wa3", "उनतालीस में तीन दहाइयाँ हैं। इसलिए उनतालीस, इकतालीस से छोटी है।"),
    },
    # wa3_order: the numbers WA3 names, in order (39 · then 39, 41) - each is lit as it is said
    "data": {"ref": 41, "relation": "less", "options": [43, 39, 50], "answer": 39, "wa3_order": [39, 39, 41], "mastery": True,
             "signal_name": "story_question_first_try"},
})
slides.append({
    "id": "P02", "phase": "practice", "eis": "symbolic", "type": "CMP_REF_PICK",
    "prompt_hi": "संख्या उनचास, किस संख्या से छोटी है?",
    "audio": {
        "prompt": vo("vo_p02_prompt", "संख्या उनचास, किस संख्या से छोटी है? उस पर टैप कीजिए।"),
        "correct": vo("vo_p02_correct", "शाबाश! उनचास, इक्यावन से छोटी है।"),
        "wa1": "vo_try_again",
        "wa2": vo("vo_p02_wa2", "उनचास में चार दहाइयाँ हैं। ध्यान से देखिए, किस संख्या में चार से ज़्यादा दहाइयाँ हैं?"),
        "wa3": vo("vo_p02_wa3", "इक्यावन में पाँच दहाइयाँ हैं। इसलिए उनचास, इक्यावन से छोटी है।"),
    },
    "data": {"ref": 49, "relation": "greater", "options": [47, 39, 51], "answer": 51, "wa3_order": [51, 49, 51], "mastery": True,
             "signal_name": "story_question_first_try"},
})
slides.append({
    "id": "P03", "phase": "practice", "eis": "symbolic", "type": "CMP_TRUE_STATEMENT",
    "prompt_hi": "सही तुलना चुनिए।",
    "audio": {
        "prompt": vo("vo_p03_prompt", "पैंतालीस और चौवन की तुलना कीजिए। किस कार्ड में सही चिह्न लगा है? उस पर टैप कीजिए।"),
        "correct": vo("vo_p03_correct", "शाबाश! पैंतालीस, चौवन से छोटी संख्या है।"),
        "wa1": "vo_sym_wa1",
        "wa2": vo("vo_p03_wa2", "पैंतालीस, चौवन से छोटी संख्या है। इसलिए, चिह्न का खुला हुआ मुँह चौवन की ओर होगा।"),
    },
    "data": {"a": 45, "b": 54, "cards": ["<", ">"], "correct": "<", "mastery": True,
             "signal_name": "true_statement_first_try"},
})


def sort_slide(sid, pivot, items):
    w = HI[pivot]
    a = {
        "prompt": vo(f"vo_{sid.lower()}_prompt", f"हर संख्या को देखिए। क्या वह {w} से छोटी है या बड़ी? उसे खींचकर सही डिब्बे में रखिए।"),
        "correct": vo("vo_sort_correct", "शाबाश! सही जगह रखा।"),
        "wa1": "vo_try_again",
        "wa2": vo(f"vo_{sid.lower()}_wa2", f"ध्यान से देखिए। यह संख्या {w} से छोटी है या बड़ी?"),
        "all_done": vo("vo_sort_all_done", "शाबाश! आपने सभी संख्याएँ सही जगह रख दीं।"),
        "reveal": {},
    }
    for n in items:
        rel = "बड़ी" if n > pivot else "छोटी"
        a["reveal"][str(n)] = vo(f"vo_put_{n}_{pivot}", f"{HI[n]}, {w} से {rel} है। इसे इस डिब्बे में रखिए।")
    return {
        "id": sid, "phase": "practice", "eis": "symbolic", "type": "CMP_SORT",
        # user 2026-12-05: the repo's transition screen (Swiftee peeking, «अब आपकी बारी!») plays before this screen too -
        # the shell's practice gate, re-used by cmp_modules.js (mountSlide wrapper) on the way in from the screen before
        "gate_before": "practice",
        "prompt_hi": "संख्याओं को सही डिब्बों में रखिए।",
        "audio": a,
        # left box: smaller (light purple), right box: bigger (light green)
        "data": {"pivot": pivot, "items": items, "labels": {"small": f"{pivot} से छोटी", "big": f"{pivot} से बड़ी"},
                 "cue_small": f"{w} से छोटी", "cue_big": "बड़ी?", "mastery": True, "signal_name": "gender_sort_correct"},
    }


slides.append(sort_slide("P04", 50, [49, 38, 72, 27, 61, 55]))

# the race lives in its own folder (6_GAME_SPACE_RACE - the game developer's): its slide, numbers and VO lines
import importlib.util as _ilu
sys.dont_write_bytecode = True                     # no __pycache__ inside the game folder
_gs = _ilu.spec_from_file_location("game_spec", os.path.join(ROOT, "6_GAME_SPACE_RACE", "game_spec.py"))
_gm = _ilu.module_from_spec(_gs)
_gs.loader.exec_module(_gm)
slides.append(_gm.game_slide(vo))

slides.append({
    "id": "CEL", "phase": "practice", "eis": "symbolic", "type": "CELEBRATION",
    "prompt_hi": "शाबाश! आपने संख्याओं की तुलना करना सीख लिया!",
    "audio": {"prompt": vo("vo_well_done", "बहुत बढ़िया, दोस्त! तुमने कमाल कर दिया!")},
    "data": {"end_subtitle": "पहले दहाई, फिर इकाई!"},
})

# ------------------------------------------------------------------------------------ card
IMAGES = ["ch_aaru_point", "ch_pari_point", "ch_aaru_face", "ch_pari_face"]
phase_counts = {}
for s in slides:
    phase_counts[s["phase"]] = phase_counts.get(s["phase"], 0) + 1

card = {
    "version": "0.3",
    "skill_code": SKILL, "lo_code": "MTG2A01_L01", "grade": "G2", "attribute": "A01",
    "skill_type": "CORE", "part_label": "", "theme": "toybox",
    # the landing picture (SME round 4): 25 and 32, large, each with its blocks below; the < between them appears on
    # «सही चिह्न लगाना» in the greeting - cmp_modules.js cmpLanding
    "landing_hero": {"kind": "cmp_story", "title_first": True, "left": {"n": 25}, "right": {"n": 32}, "symbol": "<",
                     "symbol_cue": "सही चिह्न"},
    "title": {"hi": "संख्याओं की तुलना", "en": "Comparing groups and numbers (1-99) using < and >"},
    "subtitle_hi": "संख्याओं की तुलना — से बड़ा, से छोटा",
    "skill_description_hi": "दहाई और इकाई देखकर 1 से 99 तक की संख्याओं की तुलना करना और चिह्न लगाना सीखिए।",
    "number_set": list(range(1, 100)),
    "phase_distribution": phase_counts,
    "scaffold_rules": {"nudge_timeout_ms": {"tutorial": 13000, "guided": 13000, "practice": 13000}, "max_attempts": 3},   # checklist: nudges after 12-14 s
    "signals_expected": ["slide_entered", "slide_completed", "symbol_trace_first_try", "compare_tap_first_try",
                         "symbol_fill_first_try", "story_question_first_try", "true_statement_first_try",
                         "gender_sort_correct", "space_race_completed", "lesson_completed",
                         "mastery_score"],
    "assets": {
        "audio_ext": "ogg", "img_ext": "webp",
        "audio": {},                      # id -> path of every clip that ships (filled below from assets/voiceover)
        "audio_text": dict(sorted(AUDIO_TEXT.items())),
        "image": {k: f"assets/{k}.webp" for k in IMAGES},
    },
    "slides": slides,
}


# ------------------------------------------------------------------------------------ guards
def fail(msg):
    print("BUILD FAILED:", msg)
    sys.exit(1)


def ids_in(obj):
    if isinstance(obj, str):
        yield obj
    elif isinstance(obj, list):
        for x in obj:
            yield from ids_in(x)
    elif isinstance(obj, dict):
        for x in obj.values():
            yield from ids_in(x)


def guard_vo_ids():
    for s in slides:
        for i in ids_in(s.get("audio", {})):
            if i not in AUDIO_TEXT:
                fail(f"[guard_vo_ids] {s['id']} references {i} which has no text")


def guard_no_roman():
    for i, t in AUDIO_TEXT.items():
        if re.search(r"[A-Za-z]", t):
            fail(f"[guard_no_roman] {i} still contains Latin script: {t}")


def guard_prompts():
    for s in slides:
        if not s["prompt_hi"].strip():
            fail(f"[guard_prompts] {s['id']} has an empty on-screen prompt")


def guard_images():
    for k in IMAGES:
        if not os.path.exists(os.path.join(BUILD, "assets", k + ".webp")):
            fail(f"[guard_images] missing assets/{k}.webp (run 1_SPEC/cut_characters.py)")


def _numbers_in(obj):
    if isinstance(obj, bool):
        return
    if isinstance(obj, int):
        yield obj
    elif isinstance(obj, list):
        for x in obj:
            yield from _numbers_in(x)
    elif isinstance(obj, dict):
        for k, x in obj.items():
            if k not in ("idle_ms",):
                yield from _numbers_in(x)


def guard_numbers():
    for s in slides:
        d = s["data"]
        if s["type"] == "CMP_TAP_BIGGER" and not (len(d["cards"]) == 2 and d["cards"][0] != d["cards"][1]):
            fail(f"[guard_numbers] {s['id']} needs two different numbers")
        if s["type"] == "CMP_REF_PICK":
            ok = [n for n in d["options"] if (n < d["ref"] if d["relation"] == "less" else n > d["ref"])]
            if ok != [d["answer"]]:
                fail(f"[guard_numbers] {s['id']} must have exactly one right option, got {ok}")
        if s["type"] == "CMP_SORT" and d["pivot"] in d["items"]:
            fail(f"[guard_numbers] {s['id']} sorts the pivot itself")
        if s["type"] == "SPACE_RACE":
            for a, b in d["blockers"]:
                if a == b or not (1 <= a <= 99 and 1 <= b <= 99):
                    fail(f"[guard_numbers] bad blocker {a},{b}")
            # SME round 4: the race uses fresh numbers - none seen earlier in the lesson, none repeated in the race
            race = [n for pair in d["blockers"] for n in pair]
            if len(set(race)) != len(race):
                fail(f"[guard_numbers] a number repeats inside the race: {race}")
            seen = set(card["landing_hero"]["left"].values()) | set(card["landing_hero"]["right"].values())
            for t in slides:
                if t is s:
                    break
                seen |= set(n for n in _numbers_in(t["data"]) if isinstance(n, int))
            old = sorted(set(race) & seen)
            if old:
                fail(f"[guard_numbers] the race reuses numbers from earlier screens: {old}")


def guard_phase_order():
    order = {"tutorial": 0, "guided": 1, "practice": 2}
    last = -1
    for s in slides:
        if order[s["phase"]] < last:
            fail(f"[guard_phase_order] {s['id']} goes back to {s['phase']}")
        last = order[s["phase"]]
    if slides[-1]["type"] != "CELEBRATION":
        fail("[guard_phase_order] last slide must be CELEBRATION")


for g in (guard_vo_ids, guard_no_roman, guard_prompts, guard_images, guard_numbers, guard_phase_order):
    g()

# ------------------------------------------------------------------- stale-audio pruning
# A clip whose TEXT changed must be re-recorded: delete it so gen_tts.py (which skips existing ids) redoes it.
card_path = os.path.join(BUILD, "card.json")
audio_dir = os.path.join(BUILD, "assets", "voiceover")
try:
    prev = json.load(open(card_path, encoding="utf-8")).get("assets", {}).get("audio_text", {})
except Exception:
    prev = {}
pruned = []
for i, t in prev.items():
    if AUDIO_TEXT.get(i) != t:
        for ext in ("ogg", "mp3", "wav"):
            p = os.path.join(audio_dir, f"{i}.{ext}")
            if os.path.exists(p):
                os.remove(p)
                pruned.append(os.path.basename(p))

# -------------------------------------------------------------------------------- write
# every clip that ships is listed by id -> path (the engine reads the transition lines' .wav paths from here)
for f in sorted(os.listdir(audio_dir)):
    i, ext = os.path.splitext(f)
    if i in AUDIO_TEXT and ext in (".ogg", ".mp3", ".wav"):
        card["assets"]["audio"][i] = f"assets/voiceover/{f}"
# when each word starts in each recorded clip (1_SPEC/gen_vo_edge.py) - only for clips whose text is still current
times = {}
for times_path in (os.path.join(ROOT, "1_SPEC", "vo_word_times.json"), os.path.join(ROOT, "6_GAME_SPACE_RACE", "vo_word_times.json")):
    if os.path.exists(times_path):
        times.update(json.load(open(times_path, encoding="utf-8")))
card["assets"]["vo_words"] = {i: {"ms": t["ms"], "w": [[w[0], w[1]] for w in t["words"]]}
                              for i, t in sorted(times.items())
                              if i in card["assets"]["audio"] and t.get("text") == AUDIO_TEXT.get(i)}
js = json.dumps(card, ensure_ascii=False, indent=2)
if "</script" in js.lower():
    fail("[guard_template] card text contains a closing script tag")
open(card_path, "w", encoding="utf-8").write(js + "\n")

have = card["assets"]["audio"]
print(f"card {SKILL}: {len(slides)} slides {phase_counts} · {len(AUDIO_TEXT)} VO lines "
      f"({len(have)} recorded, {len(card['assets']['vo_words'])} with word timings"
      f"{'; missing: ' + ', '.join(sorted(set(AUDIO_TEXT) - set(have))) if len(have) < len(AUDIO_TEXT) else ''}) · pruned {pruned or 'none'}")
import subprocess
# the VO manifest (VO_MANIFEST.json + 1_SPEC/VO_RECORDING_LIST.md): every line, where / when it plays, its clip
r = subprocess.run([sys.executable, "-I", os.path.join(ROOT, "1_SPEC", "make_vo_manifest.py")])
if r.returncode:
    sys.exit(r.returncode)
gi = next((k for k, s in enumerate(slides) if s["type"] == "SPACE_RACE"), None)
if gi is not None:
    print(f"the Space Race is slide {gi}: open 3_CURRENT_BUILD/index.html?slide={gi} to go straight to it")
r = subprocess.run([sys.executable, "-I", os.path.join(ROOT, "4_ENGINE", "inject_cmp.py")])
sys.exit(r.returncode)
