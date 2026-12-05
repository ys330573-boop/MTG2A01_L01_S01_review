"""Record this lesson's voice-over with Microsoft's Hindi neural voice (edge-tts), with WORD TIMINGS.

    python -I 1_SPEC/gen_vo_edge.py [--force] [--voice hi-IN-SwaraNeural] [--rate -8%]
    then: python -I 1_SPEC/build_skill_MTG2A01_L01_S01.py

For every line in 3_CURRENT_BUILD/card.json (assets.audio_text) that has no clip yet:
  - synthesises it (edge-tts sends the line's TEXT to Microsoft's speech service - nothing else),
  - converts it to Ogg/Opus mono (the reference shell's format) -> 3_CURRENT_BUILD/assets/voiceover/<id>.ogg,
  - stores when each word starts -> 1_SPEC/vo_word_times.json (the game's vo_game_* lines: 6_GAME_SPACE_RACE/vo_word_times.json). The builder copies those timings into the card
    (assets.vo_words) and the screens fire every PPT trigger on its WORD ("reveal 34" on «चौंतीस»).
The three phase-transition lines (vo_pt_*) are the reference build's own lip-synced recordings: never replaced.
--force re-records lines that already have a clip (except vo_pt_* and the recorded clips brought in by
1_SPEC/import_vo_recordings.py - those are only replaced when their text changes). Needs ffmpeg on PATH (or FFMPEG=<path>).
"""
import sys as _sys
_sys.stdout.reconfigure(encoding="utf-8", errors="replace")
import asyncio, json, os, shutil, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARD = os.path.join(ROOT, "3_CURRENT_BUILD", "card.json")
VO_DIR = os.path.join(ROOT, "3_CURRENT_BUILD", "assets", "voiceover")
TIMES = os.path.join(ROOT, "1_SPEC", "vo_word_times.json")
GAME_TIMES = os.path.join(ROOT, "6_GAME_SPACE_RACE", "vo_word_times.json")   # the game's lines (vo_game_*) - kept apart
is_game = lambda i: i.startswith("vo_game_")
args = sys.argv[1:]
FORCE = "--force" in args
VOICE = args[args.index("--voice") + 1] if "--voice" in args else "hi-IN-SwaraNeural"
RATE = args[args.index("--rate") + 1] if "--rate" in args else "-8%"
FFMPEG = os.environ.get("FFMPEG") or shutil.which("ffmpeg")
if not FFMPEG:
    sys.exit("ffmpeg not found (put it on PATH or set FFMPEG=<path to ffmpeg.exe>)")
FFPROBE = os.path.join(os.path.dirname(FFMPEG), "ffprobe" + (".exe" if FFMPEG.lower().endswith(".exe") else ""))

import edge_tts

text = json.load(open(CARD, encoding="utf-8"))["assets"]["audio_text"]
times = {}
for _p in (TIMES, GAME_TIMES):
    if os.path.exists(_p):
        times.update(json.load(open(_p, encoding="utf-8")))
os.makedirs(VO_DIR, exist_ok=True)


def has_clip(i):
    return any(os.path.exists(os.path.join(VO_DIR, i + e)) for e in (".ogg", ".wav", ".mp3"))


# a recorded clip (1_SPEC/import_vo_recordings.py, "source": "recording") whose text is current is never replaced, not even by --force
recorded = lambda i: times.get(i, {}).get("source") == "recording" and times[i].get("text") == text[i] and has_clip(i)
todo = [i for i in sorted(text) if not i.startswith("vo_pt_") and not recorded(i)
        and (FORCE or not has_clip(i) or times.get(i, {}).get("text") != text[i])]
print(f"{len(text)} lines · {len(todo)} to record · voice {VOICE} · rate {RATE}")


def duration_ms(path):
    out = subprocess.run([FFPROBE, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                         capture_output=True, text=True).stdout.strip()
    return round(float(out) * 1000) if out else None


async def one(i, sem):
    async with sem:
        for attempt in range(3):
            try:
                c = edge_tts.Communicate(text[i], VOICE, rate=RATE, boundary="WordBoundary")
                audio, words = bytearray(), []
                async for ch in c.stream():
                    if ch["type"] == "audio":
                        audio += ch["data"]
                    elif ch["type"] == "WordBoundary":
                        words.append([round(ch["offset"] / 10000), ch["text"]])
                if not audio:
                    raise RuntimeError("no audio returned")
                break
            except Exception as e:
                if attempt == 2:
                    print(f"  FAILED {i}: {e}")
                    return False
                await asyncio.sleep(1.5 * (attempt + 1))
        with tempfile.TemporaryDirectory() as td:
            mp3 = os.path.join(td, "a.mp3")
            open(mp3, "wb").write(audio)
            out = os.path.join(VO_DIR, i + ".ogg")
            r = subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", mp3, "-ac", "1", "-ar", "48000",
                                "-c:a", "libopus", "-b:a", "40k", out], capture_output=True, text=True)
            if r.returncode != 0:
                print(f"  FAILED {i}: ffmpeg {r.stderr.strip()[:200]}")
                return False
        ms = duration_ms(out) or (words[-1][0] + 600 if words else 1500)
        times[i] = {"text": text[i], "voice": VOICE, "rate": RATE, "ms": ms, "words": words}
        print(f"  {i}  {ms/1000:.2f}s  {len(words)} words")
        return True


async def main():
    sem = asyncio.Semaphore(4)
    res = await asyncio.gather(*(one(i, sem) for i in todo))
    lesson = {k: v for k, v in sorted(times.items()) if not is_game(k)}
    game = {k: v for k, v in sorted(times.items()) if is_game(k)}
    json.dump(lesson, open(TIMES, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(game, open(GAME_TIMES, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"recorded {sum(res)}/{len(todo)} · timings in 1_SPEC/vo_word_times.json (game: 6_GAME_SPACE_RACE/vo_word_times.json)")
    if not all(res):
        sys.exit(1)

asyncio.run(main())
