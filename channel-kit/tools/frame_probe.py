#!/usr/bin/env python3
"""Catch black / empty frames before they reach the final cut.

  python frame_probe.py still.png
  python frame_probe.py draft.mp4 --samples 12
  python frame_probe.py out/sheet  (a folder of pngs)

Reports mean luminance, share of near-black pixels, flatness, and a verdict per frame.
Exit code 1 if any sampled frame is black or flat.

Needs Pillow (already used by the sheet scripts). ffmpeg for video sampling.
"""
import argparse
import subprocess
import sys
import tempfile
from pathlib import Path

try:
    from PIL import Image, ImageStat
except ImportError:
    print("butuh Pillow: pip install pillow")
    sys.exit(2)

BLACK_LEVEL = 10       # 0-255, pixel counted as black
BLACK_FAIL = 0.40      # 40 % of the frame black = failed render
FLAT_STD = 6.0         # almost no variation = empty frame


def probe(path):
    im = Image.open(path).convert("L")
    hist = im.histogram()
    total = sum(hist) or 1
    black = sum(hist[:BLACK_LEVEL]) / total
    white = sum(hist[245:]) / total
    mean = ImageStat.Stat(im).mean[0]
    std = ImageStat.Stat(im).stddev[0]
    if black >= BLACK_FAIL:
        verdict = "HITAM"
    elif std < FLAT_STD:
        verdict = "KOSONG"
    elif mean < 18:
        verdict = "GELAP"
    else:
        verdict = "OK"
    return mean, black, white, std, verdict


def video_frames(path, samples):
    tmp = Path(tempfile.mkdtemp(prefix="probe_"))
    dur = float(subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        capture_output=True, text=True).stdout.strip())
    out = []
    for i in range(samples):
        t = dur * (i + 0.5) / samples
        f = tmp / f"f{i:02d}.png"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.2f}", "-i", str(path),
                        "-frames:v", "1", str(f)], check=False)
        if f.exists():
            out.append((t, f))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("target")
    ap.add_argument("--samples", type=int, default=8)
    a = ap.parse_args()
    p = Path(a.target)
    items = []
    if p.is_dir():
        items = [(None, f) for f in sorted(p.glob("*.png"))]
    elif p.suffix.lower() in (".mp4", ".mov", ".webm", ".mkv"):
        items = video_frames(p, a.samples)
    else:
        items = [(None, p)]

    print(f"{'frame':14} {'mean':>6} {'black%':>7} {'white%':>7} {'std':>6}  verdict")
    print("-" * 58)
    bad = 0
    for t, f in items:
        mean, black, white, std, verdict = probe(f)
        name = f"{t:5.1f}s" if t is not None else f.name
        if verdict != "OK":
            bad += 1
        print(f"{name:14} {mean:6.1f} {black * 100:6.1f}% {white * 100:6.1f}% {std:6.1f}  {verdict}")
    print("-" * 58)
    print(f"{len(items)} frame, {bad} bermasalah")
    if bad:
        print("Jangan render final. Baca spec/render.md bagian 'Render hitam / kotak hitam'.")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
