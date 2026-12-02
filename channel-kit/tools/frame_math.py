#!/usr/bin/env python3
"""Portrait camera maths for the channel kit.

Why this exists: in a 9:16 frame the horizontal view is only 56 % of the vertical one. A vfov that
looks reasonable on paper (26 deg) gives a ~15 deg horizontal view and puts the camera inside the
building. This prints the distance that actually frames a subject, and can verify an existing camera.

Examples
  python frame_math.py --subject 2.16 --fov 32 --fill 0.55
  python frame_math.py --subject 10.4 --fov 44 --fill 0.7
  python frame_math.py --subject 2.5 --fov 40 --fill 0.82 --mode width
  python frame_math.py --verify 6.0,1.65,-0.2,2.35,1.25,-4.3 --subject 2.16 --fov 42
  python frame_math.py --table
"""
import argparse
import math

ASPECT = 9.0 / 16.0


def vis_at(distance, fov):
    h = 2.0 * distance * math.tan(math.radians(fov) / 2.0)
    return h, h * ASPECT


def dist_height(height, fov, fill):
    return (height / fill) / (2.0 * math.tan(math.radians(fov) / 2.0))


def dist_width(width, fov, fill):
    return dist_height(width / ASPECT, fov, fill)


def fmt(v):
    return f"{v:.2f}"


def main():
    ap = argparse.ArgumentParser(description="portrait framing maths")
    ap.add_argument("--subject", type=float, help="real size of the subject in metres")
    ap.add_argument("--fov", type=float, default=42.0, help="vertical fov in degrees (default 42)")
    ap.add_argument("--fill", type=float, default=0.7, help="fraction of the frame the subject should fill (default 0.7)")
    ap.add_argument("--mode", choices=["height", "width"], default="height")
    ap.add_argument("--verify", help="camx,camy,camz,tx,ty,tz - check an existing camera")
    ap.add_argument("--table", action="store_true", help="print the reference distances")
    a = ap.parse_args()

    if a.table:
        rows = [
            ("karakter MS", 2.16, "height", 0.55, 32),
            ("karakter dekat", 2.16, "height", 0.65, 34),
            ("prop rig/penggaris", 2.6, "height", 0.55, 42),
            ("kaki menara + prop", 4.2, "width", 0.80, 42),
            ("gerbang + turis", 5.5, "height", 0.72, 42),
            ("kartu di easel", 2.5, "width", 0.82, 40),
            ("menara utuh", 10.4, "height", 0.70, 44),
            ("menara utuh longgar", 10.4, "height", 0.55, 44),
        ]
        print(f"{'shot':22} {'size m':>7} {'mode':>7} {'fill':>5} {'vfov':>5} {'distance':>9}")
        for name, size, mode, fill, fov in rows:
            d = dist_height(size, fov, fill) if mode == "height" else dist_width(size, fov, fill)
            print(f"{name:22} {size:7.2f} {mode:>7} {fill:5.2f} {fov:5.0f} {fmt(d):>8} m")

    if a.subject is None and not a.verify:
        return

    if a.verify:
        try:
            cam = [float(x) for x in a.verify.split(",")]
            assert len(cam) == 6
        except Exception:
            ap.error("--verify needs 6 numbers: camx,camy,camz,tx,ty,tz")
        d = math.dist(cam[:3], cam[3:])
        h, w = vis_at(d, a.fov)
        print(f"distance {fmt(d)} m, vfov {a.fov:g} -> visible {fmt(h)} m x {fmt(w)} m")
        if a.subject:
            fill = a.subject / (h if a.mode == "height" else w)
            status = "OK" if 0.5 <= fill <= 0.9 else "TOO SMALL" if fill < 0.5 else "CROPPED"
            print(f"subject {a.subject:g} m fills {fill * 100:.0f} % of {'height' if a.mode == 'height' else 'width'} -> {status}")

    if a.subject:
        d = dist_height(a.subject, a.fov, a.fill) if a.mode == "height" else dist_width(a.subject, a.fov, a.fill)
        h, w = vis_at(d, a.fov)
        print(f"put the camera {fmt(d)} m from the subject "
              f"(subject {a.subject:g} m, {a.mode}, fill {a.fill:.0%}, vfov {a.fov:g})")
        print(f"visible at that distance: {fmt(h)} m tall x {fmt(w)} m wide")


if __name__ == "__main__":
    main()
