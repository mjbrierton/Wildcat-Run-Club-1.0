import numpy as np, wave
from pathlib import Path

OUT = Path(__file__).resolve().parent / 'out'
OUT.mkdir(exist_ok=True)

SR = 44100
BPM = 128
BEAT = 60 / BPM
BARS = 64  # ~120s
N = int(SR * BEAT * 4 * BARS)
rng = np.random.default_rng(7)


def t_(d):
    return np.arange(int(SR * d)) / SR


def add(buf, start, sig, gain=1.0):
    i = int(start * SR)
    e = min(len(buf), i + len(sig))
    if i < len(buf):
        buf[i:e] += sig[:e - i] * gain


def kick():
    t = t_(.35)
    f = 50 + 110 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)


def clap():
    t = t_(.22)
    n = rng.standard_normal(len(t))
    n = n - np.convolve(n, np.ones(8) / 8, mode="same")
    return n * np.exp(-t * 22) * .55


def hat(open_=False):
    t = t_(.25 if open_ else .06)
    n = rng.standard_normal(len(t))
    n = n - np.convolve(n, np.ones(4) / 4, mode="same")
    return n * np.exp(-t * (14 if open_ else 70)) * .3


def note(freq, d, kind="saw", vib=0):
    t = t_(d)
    ph = 2 * np.pi * freq * t + vib * np.sin(2 * np.pi * 5 * t)
    if kind == "saw":
        sig = sum(np.sin(ph * k) / k for k in range(1, 7)) * .6
    elif kind == "pluck":
        sig = (np.sin(ph) + .4 * np.sin(2 * ph) + .25 * np.sin(3 * ph))
    else:
        sig = np.sin(ph) + .3 * np.sin(2 * ph)
    env = np.minimum(1, t / .005) * np.exp(-t * (6 if kind == "pluck" else 2.2))
    return sig * env


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


# A minor driving progression: Am F C G, one chord per bar
roots = [57, 53, 60, 55]
chords = [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7]]
chords[0] = [0, 3, 7]
chords[1] = [0, 4, 7]

drums = np.zeros(N)
bass = np.zeros(N)
lead = np.zeros(N)
pad = np.zeros(N)
fx = np.zeros(N)

K, C, H, HO = kick(), clap(), hat(), hat(True)
arp_pat = [0, 7, 12, 7, 15, 12, 7, 12]
for bar in range(BARS):
    b0 = bar * 4 * BEAT
    root = roots[bar % 4]
    ch = chords[bar % 4]
    section = bar // 8  # 8-bar phrases
    intro = bar < 4
    drop = section in (1, 2, 3, 5, 6) or bar >= 32
    breakdown = bar in range(24, 28) or bar in range(56, 60)
    for beat in range(4):
        tb = b0 + beat * BEAT
        if not breakdown and not (bar < 2 and beat % 2):
            add(drums, tb, K, 1.0)
        if beat in (1, 3) and bar >= 2 and not breakdown:
            add(drums, tb, C, 1.0)
        if bar >= 2:
            add(drums, tb + BEAT / 2, HO if not breakdown else H, .8)
            if drop:
                add(drums, tb + BEAT / 4, H, .5)
                add(drums, tb + 3 * BEAT / 4, H, .5)
    # offbeat bass
    if bar >= 2 and not breakdown:
        for beat in range(4):
            add(bass, b0 + beat * BEAT + BEAT / 2, note(hz(root - 12), BEAT * .45, "sub"), .9)
    # pad
    for iv in ch:
        add(pad, b0, note(hz(root + iv), BEAT * 4, "saw", .3) * np.minimum(1, t_(BEAT * 4) / .4), .06)
    # arp lead
    if bar >= 4 and not (bar < 8 and False):
        for step in range(16):
            tb = b0 + step * BEAT / 4
            m = root + 12 + arp_pat[step % 8] + (12 if (drop and step % 8 == 4) else 0)
            add(lead, tb, note(hz(m), BEAT / 4 * 1.8, "pluck"), .22 if not breakdown else .14)
    # riser into drops
    if bar in (7, 23, 31, 55):
        t = t_(4 * BEAT)
        r = rng.standard_normal(len(t)) * (t / t[-1]) ** 2 * .35
        add(fx, b0, r)

mix = drums * .9 + bass * .55 + lead + pad * 1.0 + fx
# sidechain pump on kick
env = np.ones(N)
for bar in range(2, BARS):
    for beat in range(4):
        i = int((bar * 4 + beat) * BEAT * SR)
        d = int(.2 * SR)
        seg = np.linspace(.35, 1, d) ** 1.5
        e = min(N, i + d)
        env[i:e] = np.minimum(env[i:e], seg[:e - i])
mix = drums * .95 + (bass * .55 + lead + pad + fx * .6) * env
mix /= np.max(np.abs(mix)) * 1.08
mix = np.tanh(mix * 1.6) * .7
fade = int(3 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)
pcm = (np.stack([mix, np.roll(mix, 220)], 1) * 32767).astype("<i2")
with wave.open(str(OUT / "music.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print("music ok", N / SR)
