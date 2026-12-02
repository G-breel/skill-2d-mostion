# Score for "Menara yang Diselamatkan dengan Lubang" (Pisa 1990).
# A deadpan documentary-comic bed: D minor, pizzicato strings, an annoyed tuba for the mayor,
# a glock for the clever idea, a timpani thud for Pavia. All synthesized here.
#   python score_pisa.py <voice.wav> <words.json> <out_dir>
import json
import os
import sys

import numpy as np
from scipy.ndimage import maximum_filter1d

from dsp import (SR, TAU, ns, dbg, rng, lp, hp, bp, smooth_noise, phase, place, pan, st,
                 integrated, true_peak, read_wav, write_wav, curve, make_ir, convolve_st)
from instruments import m2f, pluck, pad, vibes, glock, brass, timpani, cymbal, snare, brush, triangle
from sfx_gen import whoosh, clink, rattle, timber_tear, door_yank, babble, bubbles, creak, column_stomp, breeze

FPS, TOTAL = 30, 1975
DUR = TOTAL / FPS
r = rng(1990)
M = np.zeros((2, ns(DUR)))
S = np.zeros((2, ns(DUR)))
NOISE = r.standard_normal(ns(DUR))


def note(x, t, g=1.0, p=0.0):
    x = np.asarray(x, float)
    place(M, x if x.ndim == 2 else pan(x, p), t, g)


def sfx(x, t, g=1.0, p=0.0):
    x = np.asarray(x, float)
    place(S, x if x.ndim == 2 else pan(x, p), t, g)


def chord(ms, t, dur, vel=0.2, att=0.6, p=0.0):
    note(pad([m2f(m) for m in ms], dur, vel, r, att=att, rel=1.0), t, 1.0, p)


def clock(t, vel=0.16, f=2100):
    note(triangle(vel, r, dur=0.10, f=f), t, 1.0, 0.25)


# ---------- little foley synths ----------
def drill(dur):
    n = ns(dur)
    t = np.arange(n) / SR
    saw = 2 * ((55 * t) % 1) - 1
    body = lp(saw, 320) * 0.45
    whine = np.sin(TAU * 478 * t + 2.2 * smooth_noise(n, r, 2.0)) * 0.10
    nz = bp(r.standard_normal(n), 500, 2800) * 0.16
    am = 0.55 + 0.45 * np.sin(TAU * 11.0 * t) ** 2
    env = np.minimum(1, t / 0.2) * np.minimum(1, (dur - t) / 0.35)
    return (body + whine + nz) * am * env


def hiss(dur):
    n = ns(dur)
    t = np.arange(n) / SR
    x = bp(r.standard_normal(n), 1600, 6500)
    return x * np.minimum(1, t / 0.25) * np.exp(-t / 1.4)


def rumble(dur):
    n = ns(dur)
    t = np.arange(n) / SR
    x = lp(r.standard_normal(n), 85, 2) + 0.4 * lp(r.standard_normal(n), 45, 2)
    return x * np.minimum(1, t / 0.1) * np.exp(-t / 1.2)


# ================================================================ A. hook 0 - 7.5
chord([38], 0.0, 8.2, vel=0.17, att=1.4)
chord([26], 0.0, 8.2, vel=0.10, att=2.0)
for i, (m, t) in enumerate([(50, 0.55), (57, 1.35), (53, 2.15), (52, 2.95),
                            (50, 3.9), (53, 4.7), (57, 5.5), (55, 6.3)]):
    note(pluck(m2f(m), 0.42, r, dur=1.0, bright=0.55), t, 1.0, -0.25 + 0.5 * (i % 2))
for k in range(6):
    clock(1.15 + k * 1.1, 0.12)
sfx(drill(4.1), 0.15, 0.55, -0.15)
sfx(rattle(1.3, r), 3.2, 0.16)
note(glock(m2f(86), 0.30, r), 6.85, 1.0, 0.3)

# ================================================================ B. Pavia falls 7.5 - 10.9
note(timpani(m2f(38), 0.95, r), 7.52, 1.0)
note(cymbal(0.7, r, dur=2.6), 7.52, 0.55, -0.2)
note(brass(m2f(34), 1.9, 0.85, r, kind="tuba", fall=-16), 7.55, 0.85)
chord([38, 41], 7.55, 2.4, vel=0.26, att=0.12)
sfx(rumble(3.4), 7.5, 0.9)
sfx(timber_tear(r, 1.1), 8.6, 0.5, 0.2)
_stomp, _pre = column_stomp(r)
sfx(_stomp, 9.05 - _pre, 0.45)
# deadpan silence after the crash

# ================================================================ C. panic / mayor 10.9 - 14.6
for i in range(16):
    m = [50, 53, 57, 53][i % 4]
    note(pluck(m2f(m), 0.34 + (0.1 if i % 4 == 0 else 0), r, dur=0.28, bright=0.7), 10.95 + i * 0.155, 0.9, -0.35 + 0.7 * (i % 2))
note(brass(m2f(45), 0.34, 0.75, r, kind="stab", fall=-9), 12.25, 1.0, -0.1)
note(brass(m2f(46), 0.30, 0.75, r, kind="stab", fall=-7), 12.85, 1.0, -0.1)
note(brass(m2f(45), 0.55, 0.85, r, kind="stab", fall=-14), 13.42, 1.0, -0.1)
note(snare(0.4, r, dur=0.5, buzz=True), 13.05, 0.6)
sfx(door_yank(r, 1.0), 10.95, 0.5, 0.3)
sfx(babble(2.7, r, 180.0, 1.0, rate=4.0), 11.15, 0.30, 0.0)

# ================================================================ D. the model / 14 experts 14.7 - 22.4
chord([50, 53, 57], 14.75, 7.2, vel=0.16, att=1.2)
for k in range(6):
    clock(15.0 + k * 0.62, 0.10)
# committee: four dry plucks, repeated - the sound of a meeting that will not end
for rep in range(3):
    for i, m in enumerate([62, 65, 69, 74]):
        note(pluck(m2f(m), 0.36, r, dur=0.5, bright=0.45), 18.0 + rep * 1.25 + i * 0.24, 0.8, -0.4 + i * 0.12)
clock(21.1, 0.12)
clock(21.7, 0.12)
note(pluck(m2f(38), 0.5, r, dur=1.2, bright=0.4), 21.95, 0.9)
note(glock(m2f(86), 0.32, r), 22.15, 1.0, 0.35)

# ================================================================ E. two failures 22.5 - 33.2
sfx(hiss(2.6), 22.55, 0.55, 0.2)
for i, m in enumerate([45, 44, 43]):
    note(brass(m2f(m), 0.34, 0.55, r, kind="horn", fall=-8), 23.0 + i * 0.55, 0.8, -0.15)
note(pluck(m2f(26), 0.5, r, dur=1.6, bright=0.3), 25.0, 0.9)
clock(26.6, 0.2, 900)
# lead: heavy, then a deadpan walking bass that admits it worked
note(brass(m2f(38), 1.1, 0.6, r, kind="tuba", fall=-4), 27.15, 0.8)
for i, m in enumerate([38, 45, 41, 43, 38, 45, 41, 43]):
    note(pluck(m2f(m), 0.45, r, dur=0.6, bright=0.35), 27.4 + i * 0.52, 0.85, 0.0)
for t in (27.08, 27.26, 27.5):
    sfx(clink(r, f0=310.0, dur=0.16), t, 0.35, -0.25)
note(timpani(m2f(38), 0.7, r), 30.15, 0.9)
chord([38, 45], 30.15, 2.6, vel=0.24, att=0.1)
note(brass(m2f(34), 1.2, 0.55, r, kind="tuba", fall=-6), 30.2, 0.7)
note(cymbal(0.35, r, dur=1.8), 31.9, 0.4)

# ================================================================ F. practice on nothing 33.3 - 42.8
for i, m in enumerate([38, 41, 40, 38, 36, 38]):
    note(pluck(m2f(m), 0.42, r, dur=0.7, bright=0.4), 33.45 + i * 0.62, 0.8, -0.2 + 0.4 * (i % 2))
sfx(drill(4.6), 35.98, 0.42, 0.25)
for i in range(10):
    note(pluck(m2f([62, 65, 62, 69][i % 4]), 0.28, r, dur=0.3, bright=0.6), 36.4 + i * 0.4, 0.55, 0.3)
sfx(creak(0.9, r, 90, 140), 39.6, 0.5, 0.1)
note(timpani(m2f(33), 0.5, r), 40.55, 0.7)
for i, t in enumerate([41.35, 41.95, 42.55]):
    clock(t, 0.14, 1800 - i * 200)

# ================================================================ G. the trick 42.9 - 52.4
for i, m in enumerate([74, 77, 81, 86]):
    note(glock(m2f(m), 0.34, r, dur=1.6), 42.95 + i * 0.075, 0.9, -0.3 + i * 0.2)
for i, m in enumerate([38, 45, 36, 43, 38, 45, 36, 43, 38, 45, 36, 43, 41, 43, 45, 45]):
    note(pluck(m2f(m), 0.44, r, dur=0.5, bright=0.45), 44.62 + i * 0.47, 0.85, 0.0)
for i in range(8):
    note(brush(0.18, r, swish=(i % 2 == 0)), 44.85 + i * 0.94, 0.5, 0.3)
mel = [(74, 0.0), (77, 0.47), (76, 0.94), (72, 1.41), (74, 1.88), (69, 2.35), (72, 2.82), (74, 3.29)]
for m, dt in mel:
    note(vibes(m2f(m), 0.38, r, dur=1.0), 45.3 + dt, 0.85, 0.15)
for t in (47.85, 48.95, 50.05):
    sfx(bubbles(0.55, r, 9.0, 240, 900, (0.02, 0.05)), t, 0.55, 0.0)
note(cymbal(0.35, r, dur=2.2), 51.2, 0.35, -0.3)

# ================================================================ H. payoff 52.5 - 62.0
chord([53, 57, 60, 65], 52.55, 4.6, vel=0.26, att=0.35)
note(timpani(m2f(41), 0.65, r), 52.55, 0.8)
for i, m in enumerate([69, 72, 74, 77, 76, 74, 72, 69]):
    note(vibes(m2f(m), 0.34, r, dur=1.1), 52.9 + i * 0.55, 0.85, -0.2 + 0.35 * (i % 2))
for i, m in enumerate([41, 45, 48, 45]):
    note(pluck(m2f(m), 0.4, r, dur=0.7, bright=0.4), 53.0 + i * 0.55, 0.7)
# "masih miring empat derajat": the room goes quiet for one dry pluck
note(pluck(m2f(38), 0.5, r, dur=1.4, bright=0.35), 57.12, 0.9)
note(glock(m2f(88), 0.30, r), 58.4, 1.0, 0.3)
chord([53, 57, 60], 58.45, 3.4, vel=0.2, att=0.5)
for i, m in enumerate([72, 74, 77]):
    note(vibes(m2f(m), 0.26, r, dur=1.2), 58.9 + i * 0.6, 0.7, 0.2)

# ================================================================ I. deadpan 62.1 - end
note(pluck(m2f(38), 0.5, r, dur=1.6, bright=0.3), 62.15, 0.95)
note(pluck(m2f(45), 0.38, r, dur=1.4, bright=0.3), 62.3, 0.7, -0.15)
chord([50, 55, 57], 62.5, 2.9, vel=0.17, att=0.4)
sfx(breeze(2.8, r, 0.5), 62.6, 0.22, 0.0)

# overlap whooshes for the paper cards and the wide beats
for t in (4.45, 14.65, 33.2, 41.2, 42.8, 52.45):
    sfx(whoosh(0.32, r, peak=0.25, f_lo=500, f_hi=2600, tail=0.18), t, 0.32, -0.1)


# ================================================================ mix
def duck(spans, depth=-6.5, pre=0.10, post=0.14, att=0.05, rel=0.40):
    n = M.shape[1]
    g = np.ones(n)
    for a, b in spans:
        i0 = max(0, ns(a - pre)); i1 = min(n, ns(b + post))
        g[i0:i1] = np.minimum(g[i0:i1], dbg(depth))
    # smooth: fast attack into the dip, slow release out of it
    out = np.empty_like(g)
    down = np.exp(-1 / (SR * att)); up = np.exp(-1 / (SR * rel))
    v = 1.0
    for i in range(n):
        target = g[i]
        coef = down if target < v else up
        v = target + coef * (v - target)
        out[i] = v
    return out


def limiter(x, ceil_db=-1.0, look=0.004, rel=0.09):
    L = ns(look)
    need = (np.abs(x).max(axis=0) / dbg(ceil_db)).clip(1.0, None)   # only ever pull down, never boost
    need = maximum_filter1d(need, size=2 * L + 1)
    g = 1 / need
    a = np.exp(-1 / (SR * rel))
    sm = np.empty_like(g)
    v = 1.0
    for i in range(len(g)):
        v = g[i] if g[i] < v else a * v + (1 - a) * g[i]
        sm[i] = v
    return np.roll(np.roll(x, L, axis=1) * sm[None, :], -L, axis=1)


def main():
    voice_p, words_p, out = sys.argv[1:4]
    os.makedirs(out, exist_ok=True)
    n = ns(DUR)
    v, vsr = read_wav(voice_p)
    assert vsr == SR, vsr
    v = st(v.mean(axis=0) if v.ndim == 2 else v)[:, :n]
    v = np.pad(v, ((0, 0), (0, n - v.shape[1])))
    words = json.load(open(words_p, encoding="utf-8"))
    spans = [(w["s"], w["e"]) for w in words]

    m = M[:, :n].copy()
    s = S[:, :n].copy()
    # a little room so the synthesized score sits in the same space as the voice
    ir = make_ir(1.1, 7, hf=0.6)
    m = 0.82 * m + 0.30 * convolve_st(m, ir)
    v *= dbg(-16 - integrated(v))
    m *= dbg(-21 - integrated(m))
    s *= dbg(-26 - integrated(s))
    m *= duck(spans, depth=-5.5)[None, :]
    mix = v + m + s
    mix *= dbg(-15 - integrated(mix))
    mix = limiter(mix, -1.4)
    fade = np.ones(n)
    fade[-ns(0.5):] = np.linspace(1, 0, ns(0.5))
    mix *= fade[None, :]

    write_wav(os.path.join(out, "music.wav"), m)
    write_wav(os.path.join(out, "sfx.wav"), s)
    write_wav(os.path.join(out, "mix.wav"), mix)
    print(f"mix {integrated(mix):.1f} LUFS, peak {true_peak(mix):.1f} dBTP, {mix.shape[1] / SR:.2f} s")
    print(f"music {integrated(m):.1f} LUFS, sfx {integrated(s):.1f} LUFS, voice {integrated(v):.1f} LUFS")


if __name__ == "__main__":
    main()
