"""Synthesizes an original arena-intro style track (cinematic build, then alt-rock drop) to out/music.wav."""
import numpy as np, wave
from pathlib import Path

OUT = Path(__file__).resolve().parent / 'out'
OUT.mkdir(exist_ok=True)

SR = 44100
BPM = 140
BEAT = 60 / BPM
BARS = 88  # ~151s
N = int(SR * BEAT * 4 * BARS)
rng = np.random.default_rng(11)


def t_(d):
    return np.arange(int(SR * d)) / SR


def add(buf, start, sig, gain=1.0):
    i = int(start * SR)
    e = min(len(buf), i + len(sig))
    if 0 <= i < len(buf):
        buf[i:e] += sig[:e - i] * gain


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def kick():
    t = t_(.3)
    f = 55 + 120 * np.exp(-t * 35)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11)
            + .25 * rng.standard_normal(len(t)) * np.exp(-t * 80))


def snare():
    t = t_(.28)
    n = rng.standard_normal(len(t))
    body = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 28)
    return (n * np.exp(-t * 16) * .7 + body * .8)


def hat(open_=False):
    t = t_(.22 if open_ else .05)
    n = rng.standard_normal(len(t))
    n = n - np.convolve(n, np.ones(4) / 4, mode="same")
    return n * np.exp(-t * (12 if open_ else 80)) * .3


def crash():
    t = t_(1.8)
    n = rng.standard_normal(len(t))
    n = n - np.convolve(n, np.ones(3) / 3, mode="same")
    return n * np.exp(-t * 2.2) * .35


def tom(f):
    t = t_(.35)
    return np.sin(2 * np.pi * f * np.exp(-t * 3) * t) * np.exp(-t * 9) * .9


def guitar(freqs, d, muted=False):
    """Distorted power chord: detuned saws, low-passed, soft-clipped."""
    t = t_(d)
    sig = np.zeros(len(t))
    for f in freqs:
        for det in (-.004, 0, .004):
            ph = (f * (1 + det) * t) % 1
            sig += (2 * ph - 1)
    sig /= len(freqs) * 3
    k = 6 if muted else 3
    sig = np.convolve(sig, np.ones(k) / k, mode="same")
    env = np.minimum(1, t / .004) * (np.exp(-t * 26) if muted else np.exp(-t * 1.1))
    return np.tanh(sig * 7) * env * .5


def bass_note(f, d):
    t = t_(d)
    sig = np.sin(2 * np.pi * f * t) + .5 * np.tanh(3 * np.sin(2 * np.pi * f * t * 2))
    return sig * np.minimum(1, t / .004) * np.exp(-t * 3.5)


def lead_note(f, d):
    """Distorted lead guitar with a little pitch bend and vibrato."""
    t = t_(d)
    bend = 1 - .03 * np.exp(-t * 18)
    vib = np.sin(2 * np.pi * 5.5 * t) * .004 * np.minimum(1, t / .3)
    ph = np.cumsum(f * bend * (1 + vib)) / SR
    sig = (2 * (ph % 1) - 1) + .5 * (2 * ((2 * ph) % 1) - 1)
    sig = np.convolve(sig, np.ones(4) / 4, mode="same")
    return np.tanh(sig * 5) * np.minimum(1, t / .006) * np.exp(-t * 1.6) * .42


def arp_note(f, d):
    t = t_(d)
    sig = np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)
    return sig * np.minimum(1, t / .003) * np.exp(-t * 7) * .3


def drone(f, d):
    t = t_(d)
    sig = sum(np.sin(2 * np.pi * f * k * t) / k for k in (1, 2, 3, 4)) + .6 * np.sin(2 * np.pi * f * 1.005 * t)
    return np.tanh(sig * 1.2) * np.minimum(1, t / .5) * np.minimum(1, (d - t) / .3) * .35


def swell(f, d):
    t = t_(d)
    sig = np.sin(2 * np.pi * f * t) + np.sin(2 * np.pi * f * 1.01 * t) + .5 * np.sin(2 * np.pi * f * 2 * t)
    return sig * (t / d) ** 2 * .5


# Am  F  C  G  (power chord roots as MIDI)
roots = [45, 48, 50, 45]  # A5 C5 D5 A5: classic hard-rock I-bIII-IV
K, S, H, HO, CR = kick(), snare(), hat(), hat(True), crash()
pad = np.zeros(N); drums = np.zeros(N); bass = np.zeros(N); gtr = np.zeros(N); lead = np.zeros(N); arp = np.zeros(N)

# section map by bar: intro / verse / pre / chorus / break / verse / chorus / final chorus / outro
def section(b):
    if b < 7: return "intro"
    if b < 23: return "verse"
    if b < 31: return "chorus"
    if b < 39: return "break"
    if b < 47: return "verse"
    if b < 79: return "chorus"
    return "outro"

lead_riff = [24, 27, 24, 22, 19, 22, 24, 19]  # A minor pentatonic lick  # semitones above root, eighths
for bar in range(BARS):
    b0 = bar * 4 * BEAT
    sec = section(bar)
    root = roots[bar % 4]
    pc = [hz(root), hz(root + 7), hz(root + 12)]
    first = ((bar - 7) % 8 == 0)
    if first and bar > 0:
        add(drums, b0, CR, 1.0)
    # drums
    if sec != "intro":
        for beat in range(4):
            tb = b0 + beat * BEAT
            if sec == "break" and bar < 38:
                if beat == 0: add(drums, tb, K, 1.0)
                continue
            if beat in (0, 2) or (sec == "chorus" and beat == 3 and bar % 2):
                add(drums, tb, K, 1.0)
            if beat in (1, 3):
                add(drums, tb, S, 1.0)
            for h in (0, .5):
                add(drums, tb + h * BEAT, HO if (sec == "chorus" and h == 0) else H, .8 if h == 0 else .55)
        if sec == "chorus" and bar % 4 == 3:
            add(drums, b0 + 3.5 * BEAT, K, .9)
    if bar in (6, 22, 30, 38, 46, 62, 78):  # fill
        for i, f in enumerate((220, 180, 140, 100)):
            add(drums, b0 + (3 + i * .25) * BEAT, tom(f), .9)
    # guitars
    if sec in ("verse", "break") and not (sec == "break" and bar < 38):
        for e in range(8):
            if e in (0, 3, 6):  # ringing riff hits
                add(gtr, b0 + e * BEAT / 2, guitar(pc, BEAT * (.9 if e == 0 else .5)), 1.0)
            else:
                add(gtr, b0 + e * BEAT / 2, guitar(pc[:2], BEAT * .5, muted=True), .85)
    elif sec == "chorus":
        add(gtr, b0, guitar(pc, BEAT * 1.9), 1.1)
        add(gtr, b0 + 2 * BEAT, guitar(pc, BEAT * 1.2), 1.0)
        add(gtr, b0 + 3.25 * BEAT, guitar(pc, BEAT * .4), .9)
        add(gtr, b0 + 3.5 * BEAT, guitar(pc, BEAT * .45), 1.0)
        add(gtr, b0, guitar([hz(root + 12), hz(root + 19)], BEAT * 4), .35)
    elif sec == "outro":
        add(gtr, b0, guitar(pc, BEAT * 4), .7)
    # bass
    if sec != "intro":
        steps = 4 if sec == "break" and bar < 38 else 8
        for e in range(steps):
            add(bass, b0 + e * BEAT * (4 / steps) / 1, bass_note(hz(root - 12), BEAT * .45 * 4 / steps), .9)
    if sec == "intro":
        # slow heartbeat, low drone, rising swell, tension arp
        for hb in (0, 1.25):
            add(drums, b0 + hb * BEAT * 2, K, .55 + .06 * bar)
            add(drums, b0 + hb * BEAT * 2 + .22, K, .35 + .05 * bar)
        add(pad, b0, drone(hz(root - 12), BEAT * 4), .7)
        add(pad, b0, drone(hz(root), BEAT * 4), .35)
        if bar >= 3:
            add(pad, b0, swell(hz(root + 12), BEAT * 4), .12 + .05 * (bar - 3))
    # clean arpeggio in intro / break / outro
    if (sec == "intro" and bar >= 2) or sec == "outro" or (sec == "break" and bar < 38):
        for s in range(8):
            m = root + 12 + [0, 7, 12, 7, 15, 12, 7, 12][s]
            add(arp, b0 + s * BEAT / 2, arp_note(hz(m), BEAT * .6), 1.0)
    # lead riff in chorus and second verse
    if sec == "chorus" or (sec == "verse" and bar >= 40):
        for e in range(8):
            if sec == "verse" and e % 2: continue
            add(lead, b0 + e * BEAT / 2, lead_note(hz(root + lead_riff[e] - 12), BEAT * .9), 1.0 if sec == "chorus" else .6)

mix = drums * .8 + bass * .45 + gtr * .85 + lead * .8 + arp * .7 + pad
mix = mix / (np.max(np.abs(mix)) * 1.05)
mix = np.tanh(mix * 1.4) * .75
fade = int(3 * SR)
mix[-fade:] *= np.linspace(1, 0, fade)
pcm = (np.stack([mix, np.roll(mix, 160)], 1) * 32767).astype("<i2")
with wave.open(str(OUT / "music.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print("music ok", N / SR)
