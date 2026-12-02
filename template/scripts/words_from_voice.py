# usage: python scripts/words_from_voice.py <voice.wav> <SCRIPT.md> <out words.json> [language=id]
# Word timings for the voice-over: faster-whisper (word timestamps) gives the times, then every word of
# the narration column in SCRIPT.md (or VOICEOVER lines) is aligned to the recognised words (difflib),
# so words.json always carries the script's own spelling.
# Output: [{"w": word, "s": start_s, "e": end_s, "beat": n}], plus <out>_raw.json with the untouched recognition.
import difflib, json, os, re, sys

if os.environ.get("HF_CACHE_DIR"):
    os.environ.setdefault("HF_HOME", os.environ["HF_CACHE_DIR"])
from faster_whisper import WhisperModel

wav, script, out = sys.argv[1:4]
lang = sys.argv[4] if len(sys.argv) > 4 else "id"
norm = lambda w: re.sub(r"[^0-9a-z]", "", w.lower())

# Support both table format (| # | Beat | Narasi | Gambar |) and Bxx lines (B01 | narration text)
words = []
for line in open(script, encoding="utf-8"):
    m = re.match(r"^\| (\d+) \|[^|]*\|([^|]*)\|", line)
    if m:
        words += [{"w": w, "beat": int(m.group(1))} for w in m.group(2).split()]
        continue
    m2 = re.match(r"^B(\d+)\s*\|\s*(.+)$", line.strip())
    if m2:
        words += [{"w": w, "beat": int(m2.group(1))} for w in m2.group(2).split()]

if not words:
    sys.exit(f"words_from_voice.py: no narration rows found in {script}")

def load_16k(path):
    """Decode any input to a mono 16 kHz float32 array with ffmpeg.

    Avoids faster-whisper's PyAV path: av >= 14 dropped the `metadata_errors`
    kwarg it still passes (TypeError on open), and older av has no wheel for
    Python 3.14. ffmpeg is already a hard dependency of the project.
    """
    import subprocess
    import tempfile
    import wave

    import numpy as np

    tmp = tempfile.NamedTemporaryFile(suffix=".wav", delete=False)
    tmp.close()
    try:
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", path, "-ac", "1", "-ar", "16000",
             "-c:a", "pcm_s16le", tmp.name],
            check=True,
        )
        with wave.open(tmp.name, "rb") as w:
            pcm = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16)
    finally:
        os.unlink(tmp.name)
    return pcm.astype(np.float32) / 32768.0


model = WhisperModel("small", device="cpu", compute_type="int8")
segs, _ = model.transcribe(load_16k(wav), language=lang, word_timestamps=True, vad_filter=True, condition_on_previous_text=False)
rec = [{"w": x.word.strip(), "s": round(x.start, 3), "e": round(x.end, 3)} for s in segs for x in s.words]
json.dump(rec, open(out.replace(".json", "_raw.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

sm = difflib.SequenceMatcher(a=[norm(w["w"]) for w in words], b=[norm(r["w"]) for r in rec], autojunk=False)
for i, j, n in sm.get_matching_blocks():
    for k in range(n):
        words[i + k].update(s=rec[j + k]["s"], e=rec[j + k]["e"])
hit = sum("s" in w for w in words)
# interpolate the gaps evenly between the neighbouring aligned words
i = 0
while i < len(words):
    if "s" in words[i]:
        i += 1
        continue
    j = i
    while j < len(words) and "s" not in words[j]:
        j += 1
    t0 = words[i - 1]["e"] if i else 0.0
    t1 = words[j]["s"] if j < len(words) else (rec[-1]["e"] if rec else t0 + 0.5 * (j - i))
    step = (t1 - t0) / (j - i)
    for k in range(i, j):
        words[k].update(s=round(t0 + (k - i) * step, 3), e=round(t0 + (k - i + 1) * step, 3), guess=True)
    i = j
json.dump(words, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{len(words)} script words, {hit} aligned, {len(words) - hit} interpolated; recognised {len(rec)}; "
      f"speech {words[0]['s']:.2f}-{words[-1]['e']:.2f} s")
for b in sorted({w["beat"] for w in words}):
    ws = [w for w in words if w["beat"] == b]
    print(f"beat {b}: {ws[0]['s']:6.2f}-{ws[-1]['e']:6.2f}  {' '.join(w['w'] for w in ws[:5])} ...")
