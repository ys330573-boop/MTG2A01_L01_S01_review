"""VO manifest: every voice-over this lesson plays, in the order a child hears it - one row per time it plays.

    python -I 1_SPEC/make_vo_manifest.py          (the builder runs it after writing card.json)

Same format as the team's other handoffs (HI02H02_L01_S01's VO_MANIFEST.csv / .json):
    #, Section, Screen, When it plays, VO ID, File, Speaker, Hindi script, Duration (s), Highlight cues, Note
Writes, at the handoff root:
    VO_MANIFEST.csv    UTF-8 with BOM (opens in Excel with the Hindi intact)
    VO_MANIFEST.json   {skill_code, title, total_clips, total_rows, total_seconds, clips: [rows],
                        audio_files_not_used_by_the_game}
    VO_Manifest_<skill>.xlsx  the recording list as the team's workbook (HI03H11_L01_S01's VO_Manifest): one row per clip -
                              S.No · Audio ID · Hindi script (spoken exactly) · Plays on · Duration (s)
and 1_SPEC/VO_RECORDING_LIST.md (the same rows as a table).

The highlight times are computed from each clip's recorded word timings, exactly as the lesson fires them
(cmp_modules.js cmpCueMs / cmpWordMs): a cue on a phrase fires on the word it starts in; {w: k} is the k-th word
(counted from `after` when given); 0 = as the line starts. Keep CUES below in step with the modules' cues.
"""
import sys as _sys
_sys.stdout.reconfigure(encoding="utf-8", errors="replace")
import csv, io, json, os, re, sys, wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUILD = os.path.join(ROOT, "3_CURRENT_BUILD")
SPEAKER = "Swiftee"

# lines the SME did not write: drafted in the SME's own pattern, awaiting the SME's confirmation
DRAFTED = {"vo_g02_correct", "vo_g04_correct", "vo_g04_wa2", "vo_g06_correct", "vo_g06_wa2",
           "vo_put_27_50", "vo_put_38_50", "vo_put_55_50", "vo_put_61_50", "vo_put_72_50"}
SECTION = {"tutorial": "Teaching", "guided": "Guided practice", "practice": "Independent practice"}
FIELDS = ["#", "Section", "Screen", "When it plays", "VO ID", "File", "Speaker", "Hindi script", "Duration (s)",
          "Highlight cues", "Note"]
IDLE = "again from the speaker button and after 13 s idle"


# ------------------------------------------------------------------------------------------------ timing
def toks(text):
    return [t for t in (re.sub(r"[!,।?.]", "", x) for x in re.split(r"[\s—]+", text)) if t]


def cue_s(text, words, at):
    """seconds into the clip at which a cue fires (None = cannot be placed)"""
    if at == 0:
        return 0.0
    if isinstance(at, (int, float)) and not isinstance(at, bool):
        return None
    if isinstance(at, dict):
        k = at.get("w", 0)
        if at.get("after"):
            t = toks(text)
            if at["after"] in t:
                k += t.index(at["after"])
        return words[k][0] / 1000 if words and k < len(words) else None
    ci = text.find(at)
    if ci < 0:
        return None
    pos = 0
    for ms, w in (words or []):
        k = text.find(w, pos)
        if k < 0:
            continue
        if k + len(w) > ci:
            return ms / 1000
        pos = k + len(w)
    return None


def fmt_s(x):
    return f"{x:.2f}".rstrip("0").rstrip(".") if x else "0"


# ------------------------------------------------------------------------------------------------ cues
def cues_for(s, role, sub):
    """[(at, what lights up)] for slide s, audio role (and sub-key), mirroring cmp_modules.js"""
    t, d = s["type"], s.get("data", {})
    if t == "CMP_TRAYS_INTRO" and role == "steps":
        L, R = d["left"]["n"], d["right"]["n"]
        kid = lambda n, who: [(0, f"{who}'s blocks move into the दहाई / इकाई columns"),
                              ({"w": 2}, f"{who}'s face pops away and the number box takes its place"),
                              ({"w": 3}, f"{n // 10} appears in the box, the rods glow"),
                              ({"w": 6}, f"{n % 10} appears, the cubes glow"),
                              ({"w": 9}, f"{n} glows")]
        return [[({"w": 0}, "Aaru's face glows"), ({"w": 2}, "Pari's face glows")],
                [("किसके", "Aaru's blocks glow"), ("ज़्यादा", "Pari's blocks glow")],
                [("एक दहाई", "the first rod glows (its ten cubes are then counted 1-10)")],
                kid(L, "Aaru"), kid(R, "Pari")][sub]
    if t == "CMP_TENS_FIRST" and role == "steps":
        L, R = d["left"]["n"], d["right"]["n"]
        big, small = max(L, R), min(L, R)
        return [[("दोनों", f"{L} and {R} glow")],
                [(0, "the इकाई columns dim"), ("दहाइयाँ", "both दहाई columns glow")],
                [({"w": 0}, f"{big}'s {big // 10} rods glow"), ({"w": 2}, f"{small}'s {small // 10} rods glow"),
                 ("ज़्यादा", "the extra rod glows")],
                [(0, "the इकाई columns come back"), ({"w": 2}, f"{L} glows"), ({"w": 4}, f"{R} glows")]][sub]
    if t == "CMP_ONES_NEXT" and role == "steps":
        L, R = d["left"]["n"], d["right"]["n"]
        big, small = max(L, R), min(L, R)
        return [[({"w": 2}, f"{L} glows"), ({"w": 4}, f"{R} glows")],
                [("तीन-तीन", "all the rods glow")],
                [("दहाइयाँ", "all the rods glow"), ("इकाइयाँ", "the दहाई columns dim, both इकाई columns glow")],
                [({"w": 0}, f"{small}'s {small % 10} cubes glow"), ({"w": 2}, f"{big}'s {big % 10} cubes glow"),
                 ("कम", f"{small}'s cubes glow again")],
                [(0, "the dimmed columns come back"), ({"w": 2}, f"{L} glows"), ({"w": 4}, f"{R} glows")]][sub]
    if role == "trace":
        return [("चिह्न", f"the dotted {d['symbol']} appears between the cards")]
    if role == "trace_correct":
        big = max(d["left"]["n"], d["right"]["n"])
        return [("मुँह", "the sign's open side glows"), ("बड़ी संख्या", f"{big} glows")]
    if role == "read":
        return [({"w": 2, "after": "पढ़ेंगे"}, f"{d['left']['n']} glows"), ({"w": 4, "after": "पढ़ेंगे"}, f"{d['right']['n']} glows"),
                ({"w": 5, "after": "पढ़ेंगे"}, "the sign glows")]
    if t == "CMP_TAP_BIGGER" and role == "ladder":
        right = min(d["cards"]) if d["want"] == "small" else max(d["cards"])
        wrong = [c for c in d["cards"] if c != right][0]
        show = d["ladder"][sub]
        if show == "tens_cols":
            return [("दहाइयाँ", "both दहाई columns glow")]
        if show == "open_tens_cols":
            return [(0, "the number cards open into place-value tables"), ("दहाइयाँ", "both दहाई columns glow")]
        if show == "open_tens_then_ones":
            return [(0, "the number cards open into place-value tables"), ("दहाइयाँ", "both दहाई columns glow"),
                    ("अब इकाइयाँ", "both इकाई columns glow")]
        col = "दहाई" if show == "explain_tens" else "इकाई"
        return [({"w": 0}, f"{right} glows"), ({"w": 2}, f"{right}'s {col} column glows"),
                ({"w": 6}, f"{wrong} glows"), ({"w": 8}, f"{wrong}'s {col} column glows"),
                ({"w": 1, "after": "इसलिए"}, f"{right} glows"), ({"w": 2, "after": "इसलिए"}, f"{wrong} glows")]
    if t == "CMP_SYMBOL_FILL":
        a, b = d["left"], d["right"]
        if role == "prompt":
            return [("चुनिए", "the < and > cards pop in")]
        if role == "correct":
            return [({"w": 1}, f"{a} glows"), ({"w": 2}, f"{b} glows"), ({"w": 3}, "the sign in the box glows")]
        if role == "wa1":
            return [(0, "the tens digits of both numbers glow"), ("मुँह", "the open sides of both sign cards glow equally")]
        if role == "wa2":
            return [(0, "the tens digits of both numbers glow"), ({"w": 0}, f"{a} glows"), ({"w": 1}, f"{b} glows"),
                    ("मुँह", "the right sign's open side glows"), ({"w": 1, "after": "मुँह"}, f"{max(a, b)} glows")]
    if t == "CMP_REF_PICK":
        ref = d["ref"]
        if role == "wa1":
            return [(0, f"the tens digits of all the options and of {ref} glow")]
        if role == "wa2":
            return [(0, f"the tens digits of all the options and of {ref} glow"), ({"w": 2}, f"{ref}'s tens digit glows"),
                    ("किस संख्या", "all the tens digits glow again")]
        if role == "wa3":
            o = d["wa3_order"]
            return [(0, f"the tens digits of {ref} and {d['answer']} glow"), ({"w": 0}, f"{o[0]} glows"),
                    ({"w": 1, "after": "इसलिए"}, f"{o[1]} glows"), ({"w": 2, "after": "इसलिए"}, f"{o[2]} glows")]
    if t == "CMP_TRUE_STATEMENT":
        a, b = d["a"], d["b"]
        if role == "correct":
            return [({"w": 1}, f"{a} glows"), ({"w": 2}, f"{b} glows"), ({"w": 3}, "the sign glows")]
        if role == "wa1":
            return [(0, "the tens digits of the numbers glow"), ("मुँह", "the open sides of both cards' signs glow equally")]
        if role == "wa2":
            return [({"w": 0}, f"{a} glows (on the right card)"), ({"w": 1}, f"{b} glows"),
                    ("मुँह", "the right card's open side glows"), ({"w": 1, "after": "मुँह"}, f"{max(a, b)} glows")]
    if t == "CMP_SORT":
        lab = d["labels"]
        if role == "prompt":
            return [("देखिए", "the six number cards pop in one by one"), (d["cue_small"], f"the «{lab['small']}» box glows"),
                    (d["cue_big"], f"the «{lab['big']}» box glows")]
        if role == "wa2":
            return [("यह संख्या", "the card glows")]
        if role == "reveal":
            return [({"w": 0}, f"{sub} glows"), ("इस डिब्बे", "its box glows")]
    return []


# ------------------------------------------------------------------------------------------------ when / screen
def when(s, role, sub, prev_id):
    t, d = s["type"], s.get("data", {})
    if role == "steps":
        n = len(s["audio"]["steps"])
        w = f"Teaching line {sub + 1} of {n} - " + ("plays when the screen opens" if sub == 0 else "plays right after the line before")
        if sub == n - 1 and t in ("CMP_TRAYS_INTRO", "CMP_ONES_NEXT"):
            w += "; then the next screen follows by itself (no Next)"
        if sub == n - 1 and t == "CMP_TENS_FIRST":
            w += "; the tracing step follows"
        return w
    if role == "trace":
        return ("Tracing instruction - " + ("after the comparison lines" if t == "CMP_TENS_FIRST" else "plays when the screen opens")
                + "; when it ends the hand traces the dotted sign (again after a wrong trace and after 13 s idle); "
                "again from the speaker button")
    if role == "trace_correct":
        return "After a correct trace"
    if role == "read":
        return "0.5 s after the praise - the comparison is read; then Next"
    if role == "prompt":
        if t == "CELEBRATION":
            return "End screen - with the celebration"
        extra = {"CMP_TAP_BIGGER": "the cards can be tapped after it",
                 "CMP_SYMBOL_FILL": "the sign cards pop in on «चुनिए»",
                 "CMP_REF_PICK": "the three cards pop in after it",
                 "CMP_TRUE_STATEMENT": "the two cards can be tapped after it",
                 "CMP_SORT": "the cards can be dragged after it"}.get(t, "")
        return f"Question - plays when the screen opens; {extra}; {IDLE}"
    if t == "CMP_TAP_BIGGER" and role == "ladder":
        if sub == 0:
            return "1st wrong tap" + (" - the number cards open into place-value tables" if d.get("style") == "digits" else "")
        return "2nd wrong tap - when it ends, the wrong card is disabled and the hand points at the right one"
    if role in ("wa1", "wa2", "wa3"):
        n = int(role[2])
        thing = {"CMP_SYMBOL_FILL": "sign", "CMP_REF_PICK": "tap", "CMP_TRUE_STATEMENT": "card", "CMP_SORT": "drop of a card"}.get(t, "attempt")
        w = f"{['1st', '2nd', '3rd'][n - 1]} wrong {thing}"
        if t == "CMP_SYMBOL_FILL" and n == 2:
            w += " - when it ends, the wrong sign is disabled and the hand points at the right one"
        if t == "CMP_REF_PICK" and n == 3:
            w += " - when it ends, the hand points at the right card"
        if t == "CMP_TRUE_STATEMENT" and n == 2:
            w += " - when it ends, the hand points at the right card"
        if t == "CMP_SORT":
            w = w.replace("drop of a card", "drop") + " (counted for each card)"
        return w
    if role == "reveal":
        return (f"3rd wrong drop of {sub} - when it ends, the hand shows dragging {sub} into its box "
                "(repeats until the child picks the card up)")
    if role == "correct":
        return {"CMP_TAP_BIGGER": "Right tap - then Next",
                "CMP_SYMBOL_FILL": "Right sign - it moves into the box and the other sign leaves the screen; then Next",
                "CMP_REF_PICK": "Right card - it flies into the gap, the other cards leave and the sentence grows; then Next",
                "CMP_TRUE_STATEMENT": "Right card - then Next",
                "CMP_SORT": "Each card dropped in its right box"}.get(t, "Right answer")
    if role == "all_done":
        return "After the last card is sorted (after the praise) - then Next"
    if role == "start":
        return "When the intro ends (straight after the lesson's transition - no racer picker), as the race begins"
    if role == "finish":
        return "The racer docks at the space station - then the end screen"
    return role


def screen(s):
    t = s["type"]
    desc = {"CMP_TRAYS_INTRO": "Aaru & Pari's blocks", "CMP_TENS_FIRST": "tens first + tracing >",
            "CMP_ONES_NEXT": "tens equal, then ones", "CMP_TRACE": "tracing <", "CMP_TAP_BIGGER": "tap a card",
            "CMP_SYMBOL_FILL": "choose the sign", "CMP_REF_PICK": "pick the number", "CMP_TRUE_STATEMENT": "true comparison",
            "CMP_SORT": "sort into boxes", "SPACE_RACE": "space race game"}.get(t)
    if t == "CELEBRATION":
        return "Celebration"
    if t == "SPACE_RACE":
        return f"GAME - {desc}"
    return f"{s['id']} - {s['prompt_hi']} ({desc})"


# ------------------------------------------------------------------------------------------------ clips
def clip_ms(path):
    if path.endswith(".wav"):
        with wave.open(path) as w:
            return round(w.getnframes() * 1000 / w.getframerate())
    b = open(path, "rb").read()             # Ogg/Opus: the last page's granule position (48 kHz) minus the pre-skip
    i = b.rfind(b"OggS")
    gran = int.from_bytes(b[i + 6:i + 14], "little")
    h = b.find(b"OpusHead")
    pre = int.from_bytes(b[h + 10:h + 12], "little") if h >= 0 else 0
    return round((gran - pre) / 48)


ROLE_ORDER = {"CMP_TAP_BIGGER": ["prompt", "ladder", "correct"],
              "CMP_SYMBOL_FILL": ["prompt", "wa1", "wa2", "correct"],
              "CMP_REF_PICK": ["prompt", "wa1", "wa2", "wa3", "correct"],
              "CMP_TRUE_STATEMENT": ["prompt", "wa1", "wa2", "correct"],
              "CMP_SORT": ["prompt", "wa1", "wa2", "reveal", "correct", "all_done"],
              "SPACE_RACE": ["start", "finish"]}
DEFAULT_ORDER = ["steps", "trace", "trace_correct", "read", "prompt", "correct"]


def write_xlsx(card, plays_on, text, lens, shipped):
    """the team's VO workbook (as VO_Manifest_HI03H11_L01_S01.xlsx): one sheet «Recording list», one row per clip in the
    order it is first heard - S.No · Audio ID · Hindi script (spoken exactly) · Plays on · Duration (s)"""
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
    wb = Workbook()
    ws = wb.active
    ws.title = "Recording list"
    side = Side(style="thin", color="B7C4D6")
    box = Border(left=side, right=side, top=side, bottom=side)
    head_font, body_font, hindi_font = Font(name="Arial", size=11, bold=True, color="FFFFFF"), Font(name="Arial", size=10), Font(name="Nirmala UI", size=11)
    head_fill, band_fill = PatternFill("solid", fgColor="1F4E79"), PatternFill("solid", fgColor="EEF3FA")
    heads = ["S.No", "Audio ID", "Hindi script (spoken exactly)", "Plays on", "Duration (s)"]
    for c, h in enumerate(heads, 1):
        cell = ws.cell(1, c, h)
        cell.font, cell.fill, cell.border = head_font, head_fill, box
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    for n, i in enumerate(plays_on, 1):
        vals = [n, i, text[i], ", ".join(plays_on[i]), round(lens[i] / 1000, 2) if i in lens else None]
        for c, v in enumerate(vals, 1):
            cell = ws.cell(n + 1, c, v)
            cell.border = box
            cell.font = hindi_font if c == 3 else body_font
            cell.alignment = Alignment(horizontal="center" if c in (1, 5) else "left", vertical="center",
                                       wrap_text=True if c in (3, 4) else None)
            if c == 5:
                cell.number_format = "0.00"
            if n % 2 == 0:
                cell.fill = band_fill
    for col, w in zip("ABCDE", (7, 30, 70, 34, 13)):
        ws.column_dimensions[col].width = w
    ws.row_dimensions[1].height = 24
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:E{len(plays_on) + 1}"
    import datetime                       # a fixed stamp: the file changes only when its content does (no churn per build)
    wb.properties.created = wb.properties.modified = datetime.datetime(2026, 12, 4)
    out = os.path.join(ROOT, f"VO_Manifest_{card['skill_code']}.xlsx")
    buf = io.BytesIO()
    wb.save(buf)
    import zipfile                        # the zip's own entry times too, so an unchanged list gives a byte-identical file
    src, dst = zipfile.ZipFile(io.BytesIO(buf.getvalue())), io.BytesIO()
    with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED) as z:
        for info in src.infolist():
            fixed = zipfile.ZipInfo(info.filename, date_time=(2026, 12, 4, 0, 0, 0))
            fixed.compress_type = zipfile.ZIP_DEFLATED
            data = src.read(info.filename)
            if info.filename == "docProps/core.xml":     # openpyxl stamps «modified» with the save time whatever is set
                data = re.sub(rb"(<dcterms:modified[^>]*>)[^<]*", rb"\g<1>2026-12-04T00:00:00Z", data)
            z.writestr(fixed, data)
    open(out, "wb").write(dst.getvalue())


def main():
    card = json.load(open(os.path.join(BUILD, "card.json"), encoding="utf-8"))
    A = card["assets"]
    text, shipped, words = A["audio_text"], A.get("audio", {}), A.get("vo_words", {})
    shell = open(os.path.join(ROOT, "4_ENGINE", "_baseline", "index.html"), encoding="utf-8").read()
    gate_at = {k: int(v) for k, v in re.findall(r"(\w+):\s*(\d+)", re.search(r"PHASE_GATE_TITLE_AT = \{([^}]*)\}", shell).group(1))}
    gate_title = dict(re.findall(r'(\w+):"([^"]+)"', re.search(r"PHASE_GATE_TITLE = \{(.*?)\};", shell, re.S).group(1)))

    rows, lens, problems = [], {}, []
    plays_on = {}                     # clip id -> the pages it plays on, in first-heard order (for the workbook)
    # where each clip comes from: a recording (1_SPEC/import_vo_recordings.py) or Microsoft's voice (gen_vo_edge.py)
    src = {}
    for p in (os.path.join(ROOT, "1_SPEC", "vo_word_times.json"), os.path.join(ROOT, "6_GAME_SPACE_RACE", "vo_word_times.json")):
        if os.path.exists(p):
            src.update({k: v.get("source", "tts") for k, v in json.load(open(p, encoding="utf-8")).items()})
    recorded_any = "recording" in src.values()

    def add(section, scr, whn, i, cues=(), note="", page=""):
        if page and page not in plays_on.setdefault(i, []):
            plays_on[i].append(page)
        if i not in text:
            sys.exit(f"[vo_manifest] {scr} uses {i}, which has no text")
        f = shipped.get(i) or f"assets/voiceover/{i}.ogg"
        full = os.path.join(BUILD, f)
        if os.path.exists(full):
            lens[i] = clip_ms(full)
        else:
            problems.append(f"{i}: no recording")
        w = (words.get(i) or {}).get("w")
        parts = []
        for at, what in cues:
            sec = cue_s(text[i], w, at)
            if sec is None:
                problems.append(f"{i}: cue {at!r} cannot be placed")
                continue
            word = "" if at == 0 else f" on «{at if isinstance(at, str) else next(x[1] for x in w if x[0] / 1000 == sec)}»"
            parts.append(f"{what}{word} @ {fmt_s(sec)}s" if at != 0 else f"{what} - from the start")
        tts_note = ("Still Microsoft's synthetic voice - not in the recorded batch; record it in the same voice"
                    if recorded_any and src.get(i) != "recording" and not i.startswith("vo_pt_") else "")
        notes = [n for n in (note, "Drafted in the SME's pattern - awaiting the SME's confirmation" if i in DRAFTED else "",
                             tts_note) if n]
        rows.append({"#": len(rows) + 1, "Section": section, "Screen": scr, "When it plays": whn, "VO ID": i, "File": f,
                     "Speaker": SPEAKER, "Hindi script": text[i],
                     "Duration (s)": round(lens.get(i, 0) / 1000, 2) or "", "Highlight cues": "; ".join(parts),
                     "Note": "; ".join(notes)})

    hero = card.get("landing_hero", {})
    add("Title screen", "Title (cover)", "Greeting - plays when the title screen opens; the Play button appears after it",
        "vo_landing", [(hero.get("symbol_cue", "सही चिह्न"), f"the {hero.get('symbol', '<')} appears between "
                       f"{hero.get('left', {}).get('n')} and {hero.get('right', {}).get('n')}")],
        "The user's greeting", page="Start screen")
    prev, seen, gates = "Play", set(), 0
    for idx, s in enumerate(card["slides"]):
        ph = s["phase"]
        gb = s.get("gate_before")          # a screen that opens with a transition of its own (P04, user 2026-12-05)
        if gb and f"vo_pt_{gb}" in text:
            gates += 1; cap = gate_title.get(gb, "")
            add("Transition", f"{SECTION[ph]} transition (before {s['id']})", f"Swiftee transition screen, after {prev}'s Next",
                f"vo_pt_{gb}", note="The reference shell's own lip-synced recording - the same transition again",
                page=f"Transition {len(seen) + gates} (before page {idx + 1})")
            if cap and gb in gate_at:
                rows[-1]["Highlight cues"] = f'on-screen "{cap}" @ {fmt_s(gate_at[gb] / 1000)}s'
        if ph not in seen and f"vo_pt_{ph}" in text:
            seen.add(ph)
            cap = gate_title.get(ph, "")
            add("Transition", f"{SECTION[ph]} transition",
                "Swiftee transition screen, right after Play" if prev == "Play" else f"Swiftee transition screen, after {prev}'s Next",
                f"vo_pt_{ph}", note="The reference shell's own lip-synced recording",
                page=f"Transition {len(seen) + gates} (before page {idx + 1})")
            if cap and ph in gate_at:
                rows[-1]["Highlight cues"] = f'on-screen "{cap}" @ {fmt_s(gate_at[ph] / 1000)}s'
        sec = "Game" if s["type"] == "SPACE_RACE" else "End screen" if s["type"] == "CELEBRATION" else SECTION[ph]
        audio = s.get("audio", {})
        for role in ROLE_ORDER.get(s["type"], DEFAULT_ORDER):
            v = audio.get(role)
            if v is None:
                continue
            items = list(enumerate(v)) if isinstance(v, list) else list(v.items()) if isinstance(v, dict) else [(None, v)]
            for sub, i in items:
                cue_list = cues_for(s, role, sub)
                add(sec, screen(s), when(s, role, sub, prev), i, cue_list, page=f"Page {idx + 1} ({s['id']})")
        prev = s["id"]

    # every clip in the voiceover folder that no row plays (and the shell itself doesn't use)
    vo_dir = os.path.join(BUILD, "assets", "voiceover")
    used = {os.path.basename(r["File"]) for r in rows}
    unused = sorted(f for f in os.listdir(vo_dir) if f not in used and f not in shell)

    if problems:
        sys.exit("[vo_manifest] " + " | ".join(problems))

    # CSV: UTF-8 with BOM, LF line ends (as the reference)
    buf = io.StringIO()
    wr = csv.DictWriter(buf, fieldnames=FIELDS, lineterminator="\n")
    wr.writeheader()
    wr.writerows(rows)
    open(os.path.join(ROOT, "VO_MANIFEST.csv"), "w", encoding="utf-8-sig", newline="").write(buf.getvalue())

    total = round(sum(lens.values()) / 1000, 1)
    man = {"skill_code": card["skill_code"], "title": card["title"]["hi"], "total_clips": len(lens), "total_rows": len(rows),
           "total_seconds": total, "clips": rows, "audio_files_not_used_by_the_game": unused}
    open(os.path.join(ROOT, "VO_MANIFEST.json"), "w", encoding="utf-8", newline="\n").write(
        json.dumps(man, ensure_ascii=False, indent=1) + "\n")

    write_xlsx(card, plays_on, text, lens, shipped)

    rec = sorted(i for i in lens if src.get(i) == "recording")
    tts = sorted(i for i in lens if i not in rec and not i.startswith("vo_pt_"))
    voice = (f"{len(rec)} recorded clips (`1_SPEC/import_vo_recordings.py`)"
             + (f"; Microsoft `hi-IN-SwaraNeural` (`1_SPEC/gen_vo_edge.py`) for {', '.join(f'`{i}`' for i in tts)}" if tts else "")
             + "; the three transition clips are the reference shell's own (lip-synced). All Ogg/Opus except those .wav.")
    md = [f"# VO list — {card['skill_code']} · {card['title']['hi']}", "",
          "Generated with `VO_MANIFEST.csv` / `.json` by `1_SPEC/make_vo_manifest.py` on every build. Don't edit by hand.", "",
          f"**{len(lens)} clips, played in {len(rows)} places · {total} s of voice.** Voice: {voice}",
          "Lines drafted in the SME's pattern, still awaiting the SME's confirmation, are marked ✎.", "",
          "| # | screen | when it plays | VO ID | line | s | highlight cues |", "|---|---|---|---|---|---|---|"]
    for r in rows:
        mark = " ✎" if r["VO ID"] in DRAFTED else ""
        md.append(f"| {r['#']} | {r['Screen']} | {r['When it plays']} | `{r['VO ID']}`{mark} | {r['Hindi script']} | "
                  f"{r['Duration (s)']} | {r['Highlight cues']} |")
    open(os.path.join(ROOT, "1_SPEC", "VO_RECORDING_LIST.md"), "w", encoding="utf-8", newline="\n").write("\n".join(md) + "\n")
    print(f"VO manifest: {len(lens)} clips in {len(rows)} rows, {total} s -> VO_MANIFEST.csv / .json / "
          f"VO_Manifest_{card['skill_code']}.xlsx")


if __name__ == "__main__":
    main()
