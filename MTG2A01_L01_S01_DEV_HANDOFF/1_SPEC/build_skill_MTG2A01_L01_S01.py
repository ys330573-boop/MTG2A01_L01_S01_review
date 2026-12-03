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
vo("vo_landing", "नमस्ते, दोस्त! मैं हूँ स्विफ्टी। आज हम जानेंगे कि कौन-सी संख्या बड़ी है, कौन-सी छोटी है या दोनों बराबर हैं। साथ ही, हम इनके लिए सही चिह्न लगाना भी सीखेंगे। चलिए शुरू करें!")
# the three transition lines are the reference build's own recordings (lip-synced to its peeking clips)
vo("vo_pt_tutorial", "ध्यान से देखिए और मेरे साथ जानिए। चलिए, शुरू करें!")
vo("vo_pt_guided", "बहुत बढ़िया! चलिए, साथ में करें!")
vo("vo_pt_practice", "वाह! अब आपकी बारी!")

slides = []

# ================================================================ TUTORIAL (deck slides 4-8)
slides.append({
    "id": "T01", "phase": "tutorial", "eis": "enactive", "type": "CMP_TRAYS_INTRO",
    "prompt_hi": "किसके पास ज़्यादा ब्लॉक्स हैं?",
    "audio": {"steps": [
        vo("vo_t01_1", "आरू और परी ब्लॉक्स से घर बना रहे हैं।"),
        vo("vo_t01_2", "आइए देखें—किसके पास ज़्यादा ब्लॉक्स हैं!"),
        vo("vo_t01_3", "एक पट्टी में दस ब्लॉक्स हैं। यानी एक दहाई।"),
        vo("vo_t01_4", "आरू के पास तीन दहाई और चार इकाई—चौंतीस ब्लॉक्स हैं।"),
        vo("vo_t01_5", "परी के पास दो दहाई और छह इकाई—छब्बीस ब्लॉक्स हैं।"),
    ]},
    "data": {"left": {"n": 34, "name": "आरू", "kid": "ch_aaru_point"},
             "right": {"n": 26, "name": "परी", "kid": "ch_pari_point"}},
})
slides.append({
    "id": "T02", "phase": "tutorial", "eis": "iconic", "type": "CMP_TENS_FIRST",
    "prompt_hi": "पहले दहाई देखिए",
    "audio": {
        "steps": [
            vo("vo_t02_1", "पहले दहाई देखिए।"),
            vo("vo_t02_2", "तीन दहाई, दो दहाई से ज़्यादा हैं।"),
            vo("vo_t02_3", "इसलिए चौंतीस, छब्बीस से बड़ा है।"),
            vo("vo_t02_4", "अब बड़ी संख्या पर टैप कीजिए।"),
        ],
        "wrong": vo("vo_t02_wrong", "दहाई देखिए। फिर से चुनिए।"),
        "idle": vo("vo_t02_idle", "बड़ी संख्या पर टैप कीजिए।"),
    },
    "data": {"left": 34, "right": 26, "tap_prompt_hi": "बड़ी संख्या पर टैप कीजिए।", "idle_ms": 10000,
             "signal_name": "tutorial_tap_first_try"},
})
slides.append({
    "id": "T03", "phase": "tutorial", "eis": "iconic", "type": "CMP_ONES_NEXT",
    "prompt_hi": "पहले दहाई देखिए",
    "audio": {"steps": [
        vo("vo_t03_1", "अब चौंतीस और अड़तीस को देखिए।"),
        vo("vo_t03_2", "दोनों में तीन-तीन दहाई हैं।"),
        vo("vo_t03_3", "दहाई बराबर हैं, तो इकाई देखिए।"),
        vo("vo_t03_4", "आठ इकाई, चार इकाई से ज़्यादा हैं।"),
        vo("vo_t03_5", "इसलिए अड़तीस, चौंतीस से बड़ा है।"),
    ]},
    "data": {"left": 34, "right": 38, "title_after_hi": "दहाई बराबर, अब इकाई देखिए"},
})
slides.append({
    "id": "T04", "phase": "tutorial", "eis": "symbolic", "type": "CMP_SYMBOL_INTRO",
    "prompt_hi": "",
    "audio": {"steps": [
        vo("vo_t04_1", "अड़तीस, चौंतीस से बड़ा है।"),
        vo("vo_t04_2", "इसे लिखने के लिए यह चिह्न लगाते हैं।"),
        vo("vo_t04_3", "चिह्न का खुला हिस्सा बड़ी संख्या की ओर है।"),
        vo("vo_t04_4", "इसे हम पढ़ते हैं—अड़तीस, चौंतीस से बड़ा है।"),
    ]},
    "data": {"from_left": 34, "from_right": 38, "big": 38, "small": 34, "symbol": ">"},
})
slides.append({
    "id": "T05", "phase": "tutorial", "eis": "enactive", "type": "CMP_HOUSES",
    "prompt_hi": "",
    "audio": {"steps": [
        vo("vo_t05_1", "परी के पास आरू से अधिक ब्लॉक्स हैं।"),
        vo("vo_t05_2", "अब दोनों अपने-अपने ब्लॉक्स से घर बनाएँगे।"),
        vo("vo_t05_3", "आइए, अब कुछ और संख्याओं की तुलना करें!"),
    ]},
    "data": {"left": {"n": 34, "name": "आरू", "kid": "ch_aaru_point"},
             "right": {"n": 38, "name": "परी", "kid": "ch_pari_point"},
             "scene_image": "sc_build_houses"},
})

# ================================================================ GUIDED (deck slides 9-14)
TAP_PROMPT = "बड़ी संख्या पर टैप कीजिए।"
slides.append({
    "id": "G01", "phase": "guided", "eis": "iconic", "type": "CMP_TAP_BIGGER",
    "prompt_hi": TAP_PROMPT,
    "audio": {
        "prompt": vo("vo_tap_prompt", TAP_PROMPT),
        "correct": vo("vo_g01_correct", "शाबाश! बयालीस बड़ी संख्या है।"),
        "correct_explain": vo("vo_g01_correct_x", "शाबाश! चार दहाई, तीन दहाई से ज़्यादा हैं। इसलिए बयालीस बड़ा है।"),
        "ladder": [
            vo("vo_g01_wa1", "दहाई की पट्टियाँ देखिए। किसमें ज़्यादा दहाई हैं?"),
            vo("vo_g01_wa2", "चार दहाई, तीन दहाई से ज़्यादा हैं। बयालीस बड़ी संख्या है। उस पर टैप कीजिए।"),
        ],
    },
    # ladder rungs: what each wrong attempt SHOWS (the VO above says it)
    "data": {"cards": [42, 35], "style": "blocks", "ladder": ["hl_tens_fade_ones", "show_tens_outline"],
             "signal_name": "compare_tap_first_try"},
})
slides.append({
    "id": "G02", "phase": "guided", "eis": "symbolic", "type": "CMP_TAP_BIGGER",
    "prompt_hi": TAP_PROMPT,
    "audio": {
        "prompt": "vo_tap_prompt",
        "correct": vo("vo_g02_correct", "शाबाश! बावन बड़ी संख्या है।"),
        "ladder": [
            vo("vo_g02_wa1", "एक बार फिर देखिए। बड़ी संख्या चुनिए।"),
            vo("vo_g02_wa2", "पहले दहाई देखिए। किसमें ज़्यादा दहाई हैं?"),
            vo("vo_g02_wa3", "पाँच दहाई, तीन दहाई से ज़्यादा हैं। बावन बड़ी संख्या है। उस पर टैप कीजिए।"),
        ],
    },
    "data": {"cards": [38, 52], "style": "digits", "ladder": ["none", "hl_tens_digits", "show_tens_outline"],
             "signal_name": "compare_tap_first_try"},
})
slides.append({
    "id": "G03", "phase": "guided", "eis": "symbolic", "type": "CMP_TAP_BIGGER",
    "prompt_hi": TAP_PROMPT,
    "audio": {
        "prompt": "vo_tap_prompt",
        "correct": vo("vo_g03_correct", "शाबाश! चौंसठ बड़ी संख्या है।"),
        # speaker note on deck slide 11: "first wrong attempt mein second wrong attempt ka hint aana hai. remove WA3"
        "ladder": [
            vo("vo_g03_wa1", "दोनों में छह दहाई हैं। अब इकाई देखकर चुनिए।"),
            vo("vo_g03_wa2", "चार इकाई, एक इकाई से ज़्यादा हैं। चौंसठ बड़ी संख्या है। उस पर टैप कीजिए।"),
        ],
    },
    "data": {"cards": [64, 61], "style": "digits", "ladder": ["hl_tens_then_ones", "show_ones_outline"],
             "ghost_hand_first_idle": True, "signal_name": "compare_tap_first_try"},
})

SYM_PROMPT = "सही चिह्न चुनिए।"
vo("vo_sym_prompt", SYM_PROMPT)
vo("vo_sym_wa1", "चिह्न का मुँह बड़ी संख्या की ओर खुलता है। अब फिर से चुनिए।")
vo("vo_sym_return", "अब सही चिह्न चुनिए।")
vo("vo_sym_hint_tens", "दोनों की दहाई देखिए। दहाई की तुलना करके बड़ी संख्या पहचानिए।")


def symbol_slide(sid, phase, a, b, correct, correct_text, hint_id, hint_text, reveal_text, hint_steps):
    sym = ">" if a > b else "<"
    assert sym == correct, (sid, a, b, correct)
    return {
        "id": sid, "phase": phase, "eis": "symbolic", "type": "CMP_SYMBOL_FILL",
        "prompt_hi": SYM_PROMPT,
        "audio": {
            "prompt": "vo_sym_prompt",
            "correct": vo(f"vo_{sid.lower()}_correct", correct_text),
            "wa1": "vo_sym_wa1",
            "hint": vo(hint_id, hint_text) if hint_text else hint_id,
            "return": "vo_sym_return",
            "reveal": vo(f"vo_{sid.lower()}_reveal", reveal_text),
        },
        "data": {"left": a, "right": b, "correct": correct, "hint_steps": hint_steps,
                 "signal_name": "symbol_fill_first_try"},
    }


slides.append(symbol_slide(
    "G05", "guided", 76, 67, ">",
    "शाबाश! छिहत्तर, सड़सठ से बड़ी संख्या है।",
    "vo_sym_hint_tens", None,
    "छिहत्तर, सड़सठ से बड़ी है। इसलिए यह चिह्न आएगा।",
    ["tens"]))
slides.append(symbol_slide(
    "G06", "guided", 29, 41, "<",
    "शाबाश! उनतीस, इकतालीस से छोटी संख्या है।",
    "vo_sym_hint_tens", None,
    "उनतीस, इकतालीस से छोटा है। इसलिए यह चिह्न आएगा।",
    ["tens"]))

# (checklist: easier to harder) G04 - the tens are equal, so the ones decide - comes AFTER G05 / G06 (different tens)
slides.append(symbol_slide(
    "G04", "guided", 64, 61, ">",
    "शाबाश! चौंसठ, इकसठ से बड़ी संख्या है।",
    "vo_g04_hint", "दोनों की दहाई देखिए। दहाई बराबर हैं। अब इकाई देखकर बड़ी संख्या पहचानिए।",
    "चौंसठ, इकसठ से बड़ी संख्या है। इसलिए यह चिह्न आएगा।",
    ["tens", "ones"]))
slides[-1]["audio"]["correct_explain"] = vo(
    "vo_g04_correct_x", "शाबाश! दोनों में छह दहाई हैं। चार इकाई, एक इकाई से ज़्यादा हैं। इसलिए चौंसठ, इकसठ से बड़ा है।")

# ================================================================ PRACTICE (deck slides 15-22)
slides.append({
    "id": "P01", "phase": "practice", "eis": "symbolic", "type": "CMP_REF_PICK",
    "prompt_hi": "कौन-सी संख्या 41 से छोटी है?",
    "audio": {
        "prompt": vo("vo_p01_prompt", "कौन-सी संख्या इकतालीस से छोटी है?"),
        "correct": vo("vo_p01_correct", "शाबाश! उनतालीस, इकतालीस से छोटी है।"),
        "wa1": vo("vo_p01_wa1", "एक बार फिर देखिए।"),
        "hint": vo("vo_p01_hint", "इकतालीस में चार दहाई और एक इकाई है। इससे छोटी संख्या देखकर चुनिए।"),
        "return": vo("vo_p01_return", "अब इकतालीस से छोटी संख्या चुनिए।"),
        "reveal": vo("vo_p01_reveal", "उनतालीस, इकतालीस से छोटी है।"),
    },
    "data": {"ref": 41, "relation": "less", "options": [43, 39, 50], "answer": 39,
             "cue_tens": "चार दहाई", "cue_ones": "एक इकाई", "mastery": True,
             "signal_name": "story_question_first_try"},
})
slides.append({
    "id": "P02", "phase": "practice", "eis": "symbolic", "type": "CMP_REF_PICK",
    "prompt_hi": "49 किस संख्या से छोटी है? उस संख्या पर टैप कीजिए।",
    "audio": {
        "prompt": vo("vo_p02_prompt", "उनचास किस संख्या से छोटी है? उस संख्या पर टैप कीजिए।"),
        "correct": vo("vo_p02_correct", "शाबाश! इक्यावन, उनचास से बड़ी संख्या है।"),
        "correct_explain": vo("vo_p02_correct_x", "शाबाश! पाँच दहाई, चार दहाई से ज़्यादा हैं। इसलिए इक्यावन, उनचास से बड़ा है।"),
        "wa1": vo("vo_try_again", "फिर से कोशिश कीजिए।"),
        "hint": vo("vo_p02_hint", "उनचास में चार दहाई और नौ इकाई हैं। इससे बड़ी संख्या देखकर चुनिए।"),
        "return": vo("vo_p02_return", "अब उनचास से बड़ी संख्या चुनिए।"),
        "reveal": vo("vo_p02_reveal", "इक्यावन, उनचास से बड़ी है।"),
    },
    "data": {"ref": 49, "relation": "greater", "options": [47, 39, 51], "answer": 51,
             "cue_tens": "चार दहाई", "cue_ones": "नौ इकाई", "mastery": True,
             "signal_name": "story_question_first_try"},
})
slides.append({
    "id": "P03", "phase": "practice", "eis": "symbolic", "type": "CMP_TRUE_STATEMENT",
    "prompt_hi": "किस संख्या वाक्य में तुलना सही है? बाएँ से दाएँ पढ़िए और सही कार्ड पर टैप कीजिए।",
    "audio": {
        "prompt": vo("vo_p03_prompt", "किस संख्या वाक्य में तुलना सही है? बाएँ से दाएँ पढ़िए और सही कार्ड पर टैप कीजिए।"),
        "correct": vo("vo_p03_correct", "शाबाश! पैंतालीस, चौवन से छोटा है।"),
        "wa1": vo("vo_p03_wa1", "चिह्न का मुँह बड़ी संख्या की ओर खुलता है। ध्यान से देखकर सही कार्ड चुनिए।"),
        "reveal": vo("vo_p03_reveal", "चार दहाई, पाँच दहाई से कम हैं। इसलिए पैंतालीस, चौवन से छोटा है।"),
    },
    "data": {"a": 45, "b": 54, "cards": ["<", ">"], "correct": "<", "mastery": True,
             "signal_name": "true_statement_first_try"},
})


def sort_slide(sid, pivot, items):
    w = HI[pivot]
    a = {
        "prompt": vo(f"vo_{sid.lower()}_prompt", f"हर संख्या को खींचकर सही डिब्बे में रखिए—{w} से बड़ी या {w} से छोटी।"),
        "correct": vo("vo_sort_correct", "शाबाश! सही जगह रखा।"),
        "wa1": "vo_try_again",
        "hint": vo(f"vo_{sid.lower()}_hint", f"ध्यान से देखिए। यह संख्या {pivot} से बड़ी है या छोटी?"),
        "hint_equal_tens": vo("vo_sort_hint_eq", "दहाई बराबर हैं। अब इकाई देखकर तुलना कीजिए।"),
        "all_done": vo("vo_sort_all_done", "शाबाश! आपने सभी संख्याएँ सही जगह रखीं।"),
        "explain": {}, "reveal": {},
    }
    for n in items:
        rel = "बड़ा" if n > pivot else "छोटा"
        a["explain"][str(n)] = vo(f"vo_cmp_{n}_{pivot}", f"शाबाश! {HI[n]}, {w} से {rel} है।")
        a["reveal"][str(n)] = vo(f"vo_put_{n}_{pivot}", f"{HI[n]}, {w} से {rel} है। इसे इस डिब्बे में रखिए।")
    return {
        "id": sid, "phase": "practice", "eis": "symbolic", "type": "CMP_SORT",
        "prompt_hi": f"हर संख्या को खींचकर सही डिब्बे में रखिए — {pivot} से बड़ी या {pivot} से छोटी।",
        "audio": a,
        "data": {"pivot": pivot, "items": items, "labels": [f"{pivot} से बड़ी", f"{pivot} से छोटी"],
                 "cue_big": f"{w} से बड़ी", "cue_small": f"{w} से छोटी",
                 "correct_vo": "short", "mastery": True, "signal_name": "gender_sort_correct"},
    }


slides.append(sort_slide("P04", 50, [49, 38, 72, 27, 61, 55]))
slides.append(sort_slide("P05", 30, [28, 31, 13, 92, 19, 40]))

slides.append({
    "id": "GAME", "phase": "practice", "eis": "symbolic", "type": "SPACE_RACE",
    "prompt_hi": "अपने साथी को चुनिए।",
    "audio": {
        "choose": vo("vo_game_choose", "अपने साथी को चुनिए।"),
        "start": vo("vo_game_start", "अंतरिक्ष स्टेशन तक पहुँचिए! सही चिह्न चुनकर रास्ता खोलिए।"),
        "finish": vo("vo_game_finish", "वाह! आप अंतरिक्ष स्टेशन पहुँच गए!"),
    },
    "data": {
        "blockers": [[24, 42], [64, 61], [76, 67], [29, 41], [58, 53]],
        "creatures": [{"id": "dino", "name": "डिनो"}, {"id": "alien", "name": "एलियन"}, {"id": "dragon", "name": "ड्रैगन"}],
        "signal_name": "space_race_completed",
    },
})

slides.append({
    "id": "CEL", "phase": "practice", "eis": "symbolic", "type": "CELEBRATION",
    "prompt_hi": "शाबाश! आपने संख्याओं की तुलना करना सीख लिया!",
    "audio": {"prompt": vo("vo_well_done", "शाबाश! आपने संख्याओं की तुलना करना सीख लिया! पहले दहाई, फिर इकाई — और मुँह हमेशा बड़ी संख्या की ओर।")},
    "data": {"end_subtitle": "पहले दहाई, फिर इकाई!"},
})

# ------------------------------------------------------------------------------------ card
IMAGES = ["ch_aaru_point", "ch_pari_point", "ch_aaru_peek", "ch_pari_peek", "sc_build_houses"]
phase_counts = {}
for s in slides:
    phase_counts[s["phase"]] = phase_counts.get(s["phase"], 0) + 1

card = {
    "version": "0.3",
    "skill_code": SKILL, "lo_code": "MTG2A01_L01", "grade": "G2", "attribute": "A01",
    "skill_type": "CORE", "part_label": "", "theme": "toybox",
    # the landing picture: Aaru and Pari come in from both sides with their trays (34 / 26) - cmp_modules.js cmpLanding
    "landing_hero": {"kind": "cmp_story", "title_first": True,
                     "left": {"n": 34, "kid": "ch_aaru_point"}, "right": {"n": 26, "kid": "ch_pari_point"}},
    "title": {"hi": "बड़ी, छोटी या बराबर", "en": "Comparing groups and numbers (1-99) using < and >"},
    "subtitle_hi": "संख्याओं की तुलना — से बड़ा, से छोटा",
    "skill_description_hi": "दहाई और इकाई देखकर 1 से 99 तक की संख्याओं की तुलना करना और चिह्न लगाना सीखिए।",
    "number_set": list(range(1, 100)),
    "phase_distribution": phase_counts,
    "scaffold_rules": {"nudge_timeout_ms": {"tutorial": 13000, "guided": 13000, "practice": 13000}, "max_attempts": 3},   # checklist: nudges after 12-14 s
    "signals_expected": ["slide_entered", "slide_completed", "tutorial_tap_first_try", "compare_tap_first_try",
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
        if s["type"] not in ("CMP_SYMBOL_INTRO", "CMP_HOUSES") and not s["prompt_hi"].strip():
            fail(f"[guard_prompts] {s['id']} has an empty on-screen prompt")


def guard_images():
    for k in IMAGES:
        if not os.path.exists(os.path.join(BUILD, "assets", k + ".webp")):
            fail(f"[guard_images] missing assets/{k}.webp (run 1_SPEC/cut_characters.py)")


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
times_path = os.path.join(ROOT, "1_SPEC", "vo_word_times.json")
times = json.load(open(times_path, encoding="utf-8")) if os.path.exists(times_path) else {}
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
r = subprocess.run([sys.executable, "-I", os.path.join(ROOT, "4_ENGINE", "inject_cmp.py")])
sys.exit(r.returncode)
