#!/usr/bin/env python3
"""Check a short against the channel contract.

  python kit_check.py C:\\shorts\\pisa --slug pisa-1990
  python kit_check.py C:\\shorts\\pisa --slug pisa-1990 --final out/pisa-1990.mp4

Every check prints PASS / FAIL / SKIP and the number it measured. Exit code 1 if anything failed.
No third-party packages; ffprobe/ffmpeg are used when present.
"""
import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

OK, FAIL, SKIP = "PASS", "FAIL", "SKIP"
rows = []


def add(check, status, evidence):
    rows.append((check, status, evidence))


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")


def have(tool):
    return shutil.which(tool) is not None


def probe_duration(path):
    if not have("ffprobe"):
        return None
    r = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)])
    try:
        return float(r.stdout.strip())
    except ValueError:
        return None


def probe_video(path):
    if not have("ffprobe"):
        return None
    r = run(["ffprobe", "-v", "error", "-select_streams", "v:0",
             "-show_entries", "stream=width,height,r_frame_rate", "-of", "json", str(path)])
    try:
        s = json.loads(r.stdout)["streams"][0]
        num, den = s["r_frame_rate"].split("/")
        return int(s["width"]), int(s["height"]), float(num) / float(den)
    except Exception:
        return None


def loudness(path):
    if not have("ffmpeg"):
        return None
    r = run(["ffmpeg", "-nostats", "-i", str(path), "-filter_complex", "ebur128=peak=true", "-f", "null", "-"])
    out = (r.stderr or "") + (r.stdout or "")
    i = re.findall(r"I:\s+(-?\d+\.\d+)\s+LUFS", out)
    p = re.findall(r"Peak:\s+(-?\d+\.\d+)\s+dBFS", out)
    if not i:
        return None
    return float(i[-1]), float(p[-1]) if p else None


def table_rows(md):
    rows_out = []
    for line in md.splitlines():
        line = line.strip()
        if not line.startswith("|"):
            continue
        cells = [c.strip() for c in line.strip("|").split("|")]
        if len(cells) >= 4 and cells[0].isdigit():
            rows_out.append(cells)
    return rows_out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("project")
    ap.add_argument("--slug", required=True)
    ap.add_argument("--final", help="path to the delivered mp4")
    a = ap.parse_args()
    root = Path(a.project)
    st = root / "stories" / a.slug

    # ---------- files ----------
    needed = {
        "sources": st / "sources.md",
        "script": st / "SCRIPT.md",
        "voice": st / "voice" / "voice.wav",
        "words": st / "voice" / "words.json",
        "beats": root / "src" / "videos" / a.slug / "beats.json",
    }
    missing = [k for k, p in needed.items() if not p.exists()]
    add("berkas wajib", FAIL if missing else OK, "hilang: " + ", ".join(missing) if missing else "sources, script, voice, words, beats ada")
    if missing:
        report()
        return 1

    # ---------- script ----------
    script = needed["script"].read_text(encoding="utf-8", errors="replace")
    body = script.split("---", 2)[-1] if script.startswith("---") else script
    srows = table_rows(body)
    add("jumlah baris narasi", OK if 18 <= len(srows) <= 20 else FAIL, f"{len(srows)} baris (target 19)")

    narr = [r[2] for r in srows]
    words = sum(len(n.split()) for n in narr)
    add("total kata", OK if 190 <= words <= 240 else FAIL, f"{words} kata (190-240)")

    per = [len(n.split()) for n in narr]
    if per:
        # punch lines are allowed to be short; the ceiling catches rows that should have been split
        add("kata per baris", OK if min(per) >= 3 and max(per) <= 18 else FAIL,
            f"min {min(per)}, max {max(per)} (5-16 ideal, 3-18 diterima)")

    digits = [(r[0], r[2]) for r in srows if re.search(r"\d", r[2])]
    add("tanpa digit di narasi", OK if not digits else FAIL,
        "semua angka ditulis penuh" if not digits else f"baris {', '.join(d[0] for d in digits)}")

    excl = sum(n.count("!") + n.count("?") for n in narr)
    add("tanpa tanda seru/tanya", OK if excl == 0 else FAIL, f"{excl} ditemukan")

    jargon = ["underexcavation", "konsolidasi", "konsolidasian", "subsiden", "inklinasi"]
    hit = [j for j in jargon if any(j in n.lower() for n in narr)]
    add("tanpa jargon", OK if not hit else FAIL, ", ".join(hit) if hit else "bersih")

    src_md = needed["sources"].read_text(encoding="utf-8", errors="replace")
    nsrc = len(table_rows(src_md))
    add("sumber", OK if nsrc >= 12 else FAIL, f"{nsrc} baris klaim (min 12)")

    # ---------- voice ----------
    vdur = probe_duration(needed["voice"])
    if vdur is None:
        add("durasi VO", SKIP, "ffprobe tidak ada / file tidak terbaca")
        vdur = 0.0
    else:
        add("durasi VO", OK if 55 <= vdur <= 70 else FAIL, f"{vdur:.2f} s (55-70)")

    words_json = json.loads(needed["words"].read_text(encoding="utf-8"))
    wcount = len(words_json)
    wend = max((w.get("e", 0) for w in words_json), default=0.0)
    add("kata di words.json", OK if 180 <= wcount <= 260 else FAIL, f"{wcount} kata")
    if vdur:
        wps = wcount / vdur
        add("laju bicara", OK if 2.8 <= wps <= 3.8 else FAIL, f"{wps:.2f} kata/detik (2.8-3.8)")
        add("akhir kata = akhir audio", OK if abs(wend - vdur) <= 0.6 else FAIL, f"kata {wend:.2f} s vs audio {vdur:.2f} s")

    # ---------- beats ----------
    beats = json.loads(needed["beats"].read_text(encoding="utf-8"))
    add("jumlah beat", OK if 17 <= len(beats) <= 21 else FAIL, f"{len(beats)} beat")
    mono = all(beats[i]["f1"] <= beats[i + 1]["f0"] + 1 for i in range(len(beats) - 1)) if len(beats) > 1 else False
    add("beat berurutan", OK if mono else FAIL, "f1 <= f0 berikutnya" if mono else "ada beat tumpang tindih")
    if vdur:
        expect = vdur * 30
        last = beats[-1]["f1"]
        add("beat = durasi VO", OK if abs(last - expect) <= expect * 0.04 else FAIL, f"frame terakhir {last} vs {expect:.0f}")

    # ---------- mix ----------
    mix = root / "out" / "audio" / "mix.wav"
    if mix.exists():
        l = loudness(mix)
        if l is None:
            add("loudness mix", SKIP, "ffmpeg tidak ada")
        else:
            lufs, peak = l
            add("loudness mix", OK if -16 <= lufs <= -14 else FAIL, f"{lufs:.1f} LUFS (-15 +/- 1)")
            if peak is not None:
                add("true peak", OK if peak <= -1.0 else FAIL, f"{peak:.1f} dBTP (<= -1.0)")
    else:
        add("loudness mix", SKIP, "out/audio/mix.wav belum ada")

    # ---------- fx gate ----------
    gates = list((root / "out").glob("**/fx_gate.md"))
    if gates:
        green = any("ALL GREEN" in g.read_text(encoding="utf-8", errors="replace") for g in gates)
        add("FX gate", OK if green else FAIL, "ALL GREEN" if green else f"{gates[0]} belum hijau")
    else:
        add("FX gate", SKIP, "belum dijalankan")

    # ---------- final ----------
    if a.final:
        fp = Path(a.final)
        if not fp.exists():
            add("file final", FAIL, f"tidak ada: {fp}")
        else:
            v = probe_video(fp)
            if v is None:
                add("spesifikasi final", SKIP, "ffprobe tidak ada")
            else:
                w, h, fps = v
                add("resolusi final", OK if (w, h) == (1440, 2560) else FAIL, f"{w}x{h} (1440x2560)")
                add("fps final", OK if abs(fps - 30) < 0.01 else FAIL, f"{fps:g}")
                fd = probe_duration(fp)
                if fd and vdur:
                    add("durasi final", OK if abs(fd - vdur) <= 0.3 else FAIL, f"{fd:.2f} s vs VO {vdur:.2f} s")
            checks = list(root.joinpath("out").glob("*_fxcheck.md"))
            if checks:
                green = any("ALL GREEN" in c.read_text(encoding="utf-8", errors="replace") for c in checks)
                add("fxcheck final", OK if green else FAIL, "ALL GREEN" if green else "belum hijau")
    report()
    return 0 if all(s != FAIL for _, s, _ in rows) else 1


def report():
    print(f"{'check':28} {'status':6} evidence")
    print("-" * 78)
    for c, s, e in rows:
        print(f"{c:28} {s:6} {e}")
    fails = sum(1 for _, s, _ in rows if s == FAIL)
    print("-" * 78)
    print(f"{len(rows)} cek, {fails} gagal")
    print("SIAP" if fails == 0 else "BELUM SIAP: perbaiki yang FAIL dulu")


if __name__ == "__main__":
    sys.exit(main())
