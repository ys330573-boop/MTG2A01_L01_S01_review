"""Bring a batch of recorded voice-overs (<id>.wav, one per VO id) into the lesson, with WORD TIMINGS from the voice.

    python -I 1_SPEC/import_vo_recordings.py "<folder with vo_*.wav>" [--replace-transitions]
    then: python -I 1_SPEC/build_skill_MTG2A01_L01_S01.py

For every clip whose id is a line of the lesson (3_CURRENT_BUILD/card.json assets.audio_text):
  1. checks the clip says its line: faster-whisper (large-v3, Hindi, no prompt - the transcript comes from the audio
     alone) is lined up word by word against the script; a missing, extra or different word STOPS the import
     (nothing is written) and is listed. Transcripts are cached in 1_SPEC/vo_recordings_asr.json (by file hash).
  2. converts it to Ogg/Opus mono 48 kHz 40 kb/s (every lesson clip's format) -> 3_CURRENT_BUILD/assets/voiceover/<id>.ogg
  3. stores when each SCRIPT word starts in the recording -> 1_SPEC/vo_word_times.json: Meta's MMS forced aligner
     (torchaudio MMS_FA) places the script on the voice letter by letter, then each mark is pulled to its sound's onset
     (vo_game_*: 6_GAME_SPACE_RACE/vo_word_times.json), marked "source": "recording" so gen_vo_edge.py never replaces it.
     The word list is the script's own split (cmpToks in cmp_modules.js), so every {w: k} cue keeps its word.
The three phase-transition clips (vo_pt_*) are skipped unless --replace-transitions: Swiftee's beak in
assets/gif/peeking_*.webp is cut to the syllables of the clips that ship now - a new take would not match it.
Needs ffmpeg on PATH (or FFMPEG=<path>), faster-whisper (large-v3 in the Hugging Face cache) and torch + torchaudio
(CPU wheels: pip install torch torchaudio --index-url https://download.pytorch.org/whl/cpu; the aligner model, 1.2 GB,
downloads to the torch cache on first use).
"""
import sys as _sys
_sys.stdout.reconfigure(encoding="utf-8", errors="replace")
import difflib, hashlib, json, os, re, shutil, subprocess, sys
from math import gcd

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARD = os.path.join(ROOT, "3_CURRENT_BUILD", "card.json")
VO_DIR = os.path.join(ROOT, "3_CURRENT_BUILD", "assets", "voiceover")
TIMES = os.path.join(ROOT, "1_SPEC", "vo_word_times.json")
GAME_TIMES = os.path.join(ROOT, "6_GAME_SPACE_RACE", "vo_word_times.json")
ASR_CACHE = os.path.join(ROOT, "1_SPEC", "vo_recordings_asr.json")
SPEC = os.path.join(ROOT, "1_SPEC", "build_skill_MTG2A01_L01_S01.py")
is_game = lambda i: i.startswith("vo_game_")

args = sys.argv[1:]
if not args or args[0].startswith("--"):
    sys.exit(__doc__)
SRC = args[0]
REPLACE_PT = "--replace-transitions" in args
FFMPEG = os.environ.get("FFMPEG") or shutil.which("ffmpeg")
if not FFMPEG:
    sys.exit("ffmpeg not found (put it on PATH or set FFMPEG=<path to ffmpeg.exe>)")
FFPROBE = os.path.join(os.path.dirname(FFMPEG), "ffprobe" + (".exe" if FFMPEG.lower().endswith(".exe") else ""))

# the Hindi number words 0-99, from the builder (whisper writes a spoken number as digits: "42" -> «बयालीस»)
_m = re.search(r'HI = \((.*?)\)\.split\(\)', open(SPEC, encoding="utf-8").read(), re.S)
HI = " ".join(re.findall(r'"([^"]*)"', _m.group(1))).split()
assert len(HI) == 100, len(HI)

text = json.load(open(CARD, encoding="utf-8"))["assets"]["audio_text"]
clips = {f[:-4]: os.path.join(SRC, f) for f in sorted(os.listdir(SRC)) if f.lower().endswith(".wav")}
unknown = sorted(set(clips) - set(text))
skipped = sorted(i for i in clips if i.startswith("vo_pt_") and not REPLACE_PT)
todo = [i for i in clips if i in text and i not in skipped]
print(f"{len(clips)} clips in the folder · {len(todo)} to import · kept as they are: {', '.join(skipped) or 'none'}"
      f"{' · not lines of this lesson: ' + ', '.join(unknown) if unknown else ''}")
print(f"lines with no clip in the folder: {', '.join(sorted(set(text) - set(clips))) or 'none'}")


# ------------------------------------------------------------------------------------------------ transcripts
def sha(p):
    return hashlib.sha1(open(p, "rb").read()).hexdigest()


cache = json.load(open(ASR_CACHE, encoding="utf-8")) if os.path.exists(ASR_CACHE) else {}
need = [i for i in todo if cache.get(i, {}).get("sha1") != sha(clips[i])]
if need:
    import numpy as np
    from scipy.io import wavfile
    from scipy.signal import resample_poly
    from faster_whisper import WhisperModel
    model = WhisperModel("large-v3", device="cpu", compute_type="int8", cpu_threads=os.cpu_count() or 4)

    def load16k(p):
        sr, a = wavfile.read(p)
        a = (a.astype(np.float32) / 32768.0) if a.dtype == np.int16 else a.astype(np.float32)
        if a.ndim > 1:
            a = a.mean(1)
        g = gcd(sr, 16000)
        return resample_poly(a, 16000 // g, sr // g).astype(np.float32)

    for n, i in enumerate(need, 1):
        segs, _ = model.transcribe(load16k(clips[i]), language="hi", word_timestamps=True, beam_size=5,
                                   condition_on_previous_text=False)
        words = [[round(w.start * 1000), round(w.end * 1000), w.word.strip(), round(w.probability, 3)]
                 for s in segs for w in s.words]
        cache[i] = {"sha1": sha(clips[i]), "text": " ".join(w[2] for w in words), "words": words}
        print(f"  heard {n}/{len(need)} {i}: {cache[i]['text']}", flush=True)
        json.dump(dict(sorted(cache.items())), open(ASR_CACHE, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


# ------------------------------------------------------------------------------------------------ alignment
def toks(t):   # = cmpToks() in cmp_modules.js: the words as the screens count them
    return [w for w in (re.sub(r"[!,।?.]", "", x) for x in re.split(r"[\s—]+", t)) if w]


def norm(w):
    """spelling-blind Hindi: whisper writes «दहाईया» for «दहाइयाँ», «चिन्ह» for «चिह्न», «डिबे» for «डिब्बे»"""
    w = re.sub(r"[!,।?.\"'“”:;]", "", w).replace("-", "")
    if re.fullmatch(r"\d+", w):
        return norm(HI[int(w)]) if int(w) < 100 else w
    w = re.sub("[़ँं्ः]", "", w)                 # nukta, chandrabindu, anusvara, virama, visarga
    for a, b in (("ी", "ि"), ("ू", "ु"), ("ई", "इ"), ("ऊ", "उ"), ("ै", "े"), ("ौ", "ो"), ("ह", ""), ("य", "")):
        w = w.replace(a, b)
    # aspiration-blind, and the flap ड़ heard as र: whisper writes «सरसट» for «सड़सठ» even from a clip known to say it
    # right (control test 2026-12-05: the Microsoft clip came out «सड़ सड़»; offered the word, whisper keeps «सड़सठ» in
    # the new take with the same confidence as in that clip)
    w = w.translate(str.maketrans("ठथढधभघछझखफड", "टतडदबगचजकपर"))
    return re.sub(r"(.)\1", r"\1", w)


def sim(a, b):
    return difflib.SequenceMatcher(None, a, b).ratio() if a and b else 0.0


def align(script, heard):
    """script tokens x heard words: 1-1, 1-2 (one script word heard as two: «खींचकर» = «खीच कर»), 2-1 (two script
    words heard as one: «इनमें» ...), or a gap. Returns [(script index list, heard index list, similarity)]."""
    S, H = [norm(t) for t in script], [norm(w[2]) for w in heard]
    INF = 1e9
    n, m = len(S), len(H)
    D = [[INF] * (m + 1) for _ in range(n + 1)]
    B = [[None] * (m + 1) for _ in range(n + 1)]
    D[0][0] = 0
    GAP = .9
    for i in range(n + 1):
        for j in range(m + 1):
            if D[i][j] >= INF:
                continue
            steps = []
            if i < n and j < m:
                steps.append((1, 1, 1 - sim(S[i], H[j])))
            if i < n and j + 1 < m:
                steps.append((1, 2, 1.05 - sim(S[i], H[j] + H[j + 1])))
            if i + 1 < n and j < m:
                steps.append((2, 1, 1.05 - sim(S[i] + S[i + 1], H[j])))
            if i < n:
                steps.append((1, 0, GAP))
            if j < m:
                steps.append((0, 1, GAP))
            for di, dj, c in steps:
                if D[i][j] + c < D[i + di][j + dj]:
                    D[i + di][j + dj] = D[i][j] + c
                    B[i + di][j + dj] = (i, j, di, dj)
    out, i, j = [], n, m
    while (i, j) != (0, 0):
        pi, pj, di, dj = B[i][j]
        si, hj = list(range(pi, pi + di)), list(range(pj, pj + dj))
        s = sim("".join(S[k] for k in si), "".join(H[k] for k in hj)) if si and hj else 0.0
        out.append((si, hj, s))
        i, j = pi, pj
    return out[::-1]


def duration_ms(p):
    o = subprocess.run([FFPROBE, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p],
                       capture_output=True, text=True).stdout.strip()
    return round(float(o) * 1000)


def load_wav(p):
    import numpy as np
    from scipy.io import wavfile
    sr, a = wavfile.read(p)
    a = (a.astype(np.float32) / 32768.0) if a.dtype == np.int16 else a.astype(np.float32)
    return sr, (a.mean(1) if a.ndim > 1 else a)


def envelope(p):
    """loudness every 10 ms (RMS), and the level that counts as voice: 4 % of the clip's loud parts"""
    import numpy as np
    sr, a = load_wav(p)
    hop = sr // 100
    env = np.array([np.sqrt((a[k:k + hop] ** 2).mean()) for k in range(0, len(a) - hop + 1, hop)])
    return env, .04 * float(np.percentile(env, 99))


# ---- word timings: Meta's MMS forced aligner (torchaudio MMS_FA) lines the SCRIPT up with the voice, letter by letter,
#      in 20 ms steps. (Whisper's own word times were 100-500 ms off inside running speech - it is only the checker.)
#      MMS reads romanised text: a plain Devanagari -> Latin spelling (uroman-like; long vowels written short).
_V = dict(zip("अआइईउऊएओऋ", "a a i i u u e o ri".split())); _V.update({"ऐ": "ai", "औ": "au"})
_M = dict(zip("ािीुूेोृॉ", "a i i u u e o ri o".split())); _M.update({"ै": "ai", "ौ": "au"})
_C = dict(zip("कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह",
              "k kh g gh n ch chh j jh n t th d dh n t th d dh n p ph b bh m y r l v sh sh s h".split()))
_NUK = {"ड": "r", "ढ": "rh", "ज": "z", "फ": "f", "क": "q", "ख": "kh", "ग": "gh"}


def roman(w):
    out, i, n = [], 0, len(w)
    while i < n:
        ch = w[i]
        if ch in _C:
            c = _C[ch]
            if i + 1 < n and w[i + 1] == "़":
                c, i = _NUK.get(ch, c), i + 1
            nxt = w[i + 1] if i + 1 < n else ""
            if nxt in _M:
                out.append(c + _M[nxt]); i += 2; continue
            if nxt == "्":
                out.append(c); i += 2; continue
            out.append(c + ("a" if i + 1 < n else ""))          # the inherent «a», silent at the end of a word
        elif ch in _V:
            out.append(_V[ch])
        elif ch in "ंँ":
            out.append("n")
        elif ch == "ः":
            out.append("h")
        i += 1
    r = re.sub(r"[^a-z]", "", "".join(out))
    if not r:
        sys.exit(f"cannot romanise «{w}» for the aligner")
    return r


_mms = None


def mms_spans(p, words):
    """[(start ms, end ms, score)] of each script word in the clip"""
    global _mms
    import numpy as np, torch, torchaudio
    from scipy.signal import resample_poly
    if _mms is None:
        b = torchaudio.pipelines.MMS_FA
        _mms = (b.get_model(with_star=False), b.get_dict(star=None))
    model, D = _mms
    sr, a = load_wav(p)
    g = gcd(sr, 16000)
    wav = torch.from_numpy(resample_poly(a, 16000 // g, sr // g).astype(np.float32))[None]
    with torch.inference_mode():
        em, _ = model(wav)
    rom = [roman(w) for w in words]
    al, sc = torchaudio.functional.forced_align(em, torch.tensor([[D[c] for r in rom for c in r]], dtype=torch.int32), blank=0)
    spans = torchaudio.functional.merge_tokens(al[0], sc[0].exp())
    ms = wav.shape[1] / em.shape[1] / 16000 * 1000
    out, k = [], 0
    for r in rom:
        sp = spans[k:k + len(r)]
        k += len(r)
        out.append((round(sp[0].start * ms), round(sp[-1].end * ms), float(sum(s.score for s in sp) / len(sp))))
    return out


LEAD = 20              # ms: a mark sits this much before the sound, so the glow and the word arrive together


def onset(starts, env, thr):
    """CTC marks a word a little after its sound begins: pull each mark back to the onset when the voice starts
    within 100 ms before it (never across the word before)"""
    out = []
    for k, s in enumerate(starts):
        prev, f = (out[k - 1] + 40 if k else 0), s // 10
        for j in range(min(f, len(env)) - 1, max(f - 11, prev // 10) - 1, -1):
            if env[j] < thr:
                s = (j + 1) * 10 - LEAD
                break
        out.append(max(s, prev))
    return out


OK_SIM = .6            # below this a word is "different" (spelling noise from whisper scores .7-1)
result, problems, soft, weak = {}, [], [], []
for i in todo:
    script, heard = toks(text[i]), cache[i]["words"]
    bad = []
    for si, hj, s in align(script, heard):
        if not si:
            bad.append(f"extra word heard: «{' '.join(heard[k][2] for k in hj)}»")
        elif not hj:
            bad.append(f"«{' '.join(script[k] for k in si)}» not heard")
        elif s < OK_SIM:
            bad.append(f"«{' '.join(script[k] for k in si)}» heard as «{' '.join(heard[k][2] for k in hj)}» ({s:.2f})")
        elif s < .85:
            soft.append(f"{i}: «{' '.join(script[k] for k in si)}» heard as «{' '.join(heard[k][2] for k in hj)}» ({s:.2f})")
    if bad:
        problems.append((i, cache[i]["text"], bad))
        continue
    spans = mms_spans(clips[i], script)
    weak += [f"{i}: «{w}» ({sc:.2f})" for w, (_, _, sc) in zip(script, spans) if sc < .3]
    starts = onset([s for s, _, _ in spans], *envelope(clips[i]))
    result[i] = [[s, w] for s, w in zip(starts, script)]

if weak:
    print(f"\nwords the aligner placed with low confidence ({len(weak)}) - listen to these:\n  " + "\n  ".join(weak))
if soft:
    print(f"\nwords whisper spelled differently, accepted as the same word ({len(soft)}):\n  " + "\n  ".join(soft))
if problems:
    print(f"\nSTOPPED - {len(problems)} clip(s) do not say their line (nothing was written):")
    for i, heard, bad in problems:
        print(f"  {i}\n    script: {text[i]}\n    heard:  {heard}\n    " + "\n    ".join(bad))
    sys.exit(1)

# ------------------------------------------------------------------------------------------------ write
times = {}
for p in (TIMES, GAME_TIMES):
    if os.path.exists(p):
        times.update(json.load(open(p, encoding="utf-8")))
for i in todo:
    out = os.path.join(VO_DIR, i + ".ogg")
    r = subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", clips[i], "-ac", "1", "-ar", "48000",
                        "-c:a", "libopus", "-b:a", "40k", "-map_metadata", "-1", out], capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"ffmpeg failed on {i}: {r.stderr.strip()[:300]}")
    for ext in (".wav", ".mp3"):                     # one clip per id
        if os.path.exists(os.path.join(VO_DIR, i + ext)):
            os.remove(os.path.join(VO_DIR, i + ext))
    times[i] = {"text": text[i], "source": "recording", "file": os.path.basename(clips[i]), "ms": duration_ms(out),
                "words": result[i]}
json.dump({k: v for k, v in sorted(times.items()) if not is_game(k)}, open(TIMES, "w", encoding="utf-8"),
          ensure_ascii=False, indent=1)
json.dump({k: v for k, v in sorted(times.items()) if is_game(k)}, open(GAME_TIMES, "w", encoding="utf-8"),
          ensure_ascii=False, indent=1)
print(f"\nimported {len(todo)} clips (each says its line) -> assets/voiceover/*.ogg · word timings from the voice in "
      f"1_SPEC/vo_word_times.json (game: 6_GAME_SPACE_RACE/vo_word_times.json). Now run the builder.")
