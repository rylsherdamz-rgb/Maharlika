#!/usr/bin/env python3
"""MAHARLIKA sound generator.

Every sound effect and both music loops are synthesized here from scratch
(no samples, standard library only) and written as 16-bit mono WAV.

    python3 tools/generate_sounds.py

The palette leans on the islands' own instruments: the agung (a deep
bossed gong, inharmonic and slow to fade), the kulintang (a row of small
gong-chimes playing a pentatonic tune) and the dabakan (a goblet drum).

Outputs:
    assets/sounds/sfx_*.wav     one per engine sound event (see SoundId in engine.ts)
    assets/sounds/music_*.wav   seamless loops: the islands and the Bakunawa
    src/sounds.ts               typed require() registry
"""
import math
import os
import random
import struct
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "sounds")
RATE = 22050
rnd = random.Random(7)


# ---------------------------------------------------------------- building blocks
def silence(sec):
    return [0.0] * int(sec * RATE)


def mix(dst, src, at=0.0, gain=1.0):
    """Add `src` into `dst` starting at `at` seconds, growing `dst` if needed."""
    i0 = int(at * RATE)
    if len(dst) < i0 + len(src):
        dst.extend([0.0] * (i0 + len(src) - len(dst)))
    for i, v in enumerate(src):
        dst[i0 + i] += v * gain
    return dst


def env(n, attack=0.005, curve=4.0):
    """Exponential decay envelope with a short linear attack."""
    a = max(1, int(attack * RATE))
    out = []
    for i in range(n):
        if i < a:
            out.append(i / a)
        else:
            t = (i - a) / max(1, n - a)
            out.append(math.exp(-curve * t) * (1 - t) ** 0.5)
    return out


def tone(freq, sec, kind="sine", f_end=None, vib=0.0, vib_rate=6.0):
    """An oscillator, optionally sliding to `f_end` and with vibrato."""
    n = int(sec * RATE)
    out, ph = [], 0.0
    for i in range(n):
        f = freq + ((f_end or freq) - freq) * i / n
        f *= 1 + vib * math.sin(2 * math.pi * vib_rate * i / RATE)
        ph += f / RATE
        p = ph % 1.0
        if kind == "sine":
            v = math.sin(2 * math.pi * p)
        elif kind == "square":
            v = 1.0 if p < 0.5 else -1.0
        elif kind == "saw":
            v = 2 * p - 1
        else:  # triangle
            v = 4 * abs(p - 0.5) - 1
        out.append(v)
    return out


def noise(sec):
    return [rnd.uniform(-1, 1) for _ in range(int(sec * RATE))]


def lowpass(x, cutoff, cutoff_end=None):
    """One-pole lowpass; the cutoff can sweep."""
    out, y = [], 0.0
    n = len(x)
    for i, v in enumerate(x):
        c = cutoff + ((cutoff_end or cutoff) - cutoff) * i / max(1, n)
        a = 1 - math.exp(-2 * math.pi * c / RATE)
        y += a * (v - y)
        out.append(y)
    return out


def highpass(x, cutoff):
    return [a - b for a, b in zip(x, lowpass(x, cutoff))]


def shaped(x, e):
    return [a * b for a, b in zip(x, e)]


def shape(x, attack=0.005, curve=4.0):
    return shaped(x, env(len(x), attack, curve))


def arch(n):
    """A swell: silent, loud in the middle, silent."""
    return [math.sin(math.pi * i / n) for i in range(n)]


def pluck(freq, sec, bright=0.5):
    """Karplus-Strong string: the bowstring."""
    period = max(2, int(RATE / freq))
    buf = [rnd.uniform(-1, 1) for _ in range(period)]
    out = []
    for i in range(int(sec * RATE)):
        v = buf[i % period]
        buf[i % period] = (v * bright + buf[(i + 1) % period] * (1 - bright)) * 0.996
        out.append(v)
    return out


def gong(freq, sec, bend=0.985, partials=((1, 1.0), (2.02, 0.35), (2.76, 0.4), (4.07, 0.18), (5.4, 0.1))):
    """Agung / kulintang: inharmonic partials, a slight downward bend, a long ring."""
    out = silence(sec)
    for mult, amp in partials:
        p = tone(freq * mult, sec, "sine", f_end=freq * mult * bend)
        e = env(len(p), 0.004, 2.5 + mult * 0.9)
        for i in range(len(out)):
            out[i] += p[i] * e[i] * amp
    # the hum of the raised boss, slightly detuned so it beats
    hum = tone(freq * 1.006, sec)
    he = env(len(hum), 0.02, 2.0)
    for i in range(len(out)):
        out[i] += hum[i] * he[i] * 0.25
    return out


def chime(freq, sec=0.35):
    """A small kulintang gong: bright and short."""
    return gong(freq, sec, bend=0.995, partials=((1, 1.0), (2.4, 0.3), (3.9, 0.12)))


def drum(freq, sec, snap=0.3):
    """Dabakan: a pitched thump with a skin slap."""
    body = shape(tone(freq * 1.6, sec, "sine", f_end=freq), 0.001, 6)
    return mix(body, shape(lowpass(noise(sec * 0.4), 3000), 0.001, 9), 0, snap)


def normalize(x, peak):
    m = max(1e-9, max(abs(v) for v in x))
    return [v * peak / m for v in x]


def fade_tail(x, sec=0.01):
    n = min(len(x), int(sec * RATE))
    for i in range(n):
        x[-1 - i] *= i / n
    return x


def write(name, x, peak=0.85, tail=True):
    os.makedirs(OUT, exist_ok=True)
    x = normalize(x, peak)
    if tail:
        x = fade_tail(x)
    with wave.open(os.path.join(OUT, name + ".wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, v)) * 32767)) for v in x))


def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


# ---------------------------------------------------------------- effects
def sfx():
    s = {}
    # the heroes' weapons
    s["slash"] = shape(lowpass(highpass(noise(0.14), 900), 6000, 1500), 0.004, 5)
    s["bow"] = mix(shape(pluck(196, 0.22, 0.6), 0.001, 5), shape(lowpass(noise(0.08), 4000), 0.002, 6), 0, 0.3)
    s["orb"] = shape(tone(620, 0.16, "sine", f_end=1240, vib=0.02), 0.01, 4)
    s["dart"] = shape(lowpass(noise(0.07), 2500, 800), 0.002, 6)
    # impacts
    s["hit"] = mix(shape(tone(190, 0.07, "square", f_end=80), 0.001, 6), shape(noise(0.03), 0.001, 8), 0, 0.4)
    s["kill"] = mix(shape(lowpass(noise(0.25), 3000, 400), 0.002, 4), shape(tone(400, 0.2, "square", f_end=90), 0.002, 5), 0, 0.35)
    s["hurt"] = mix(shape(tone(300, 0.22, "square", f_end=110), 0.002, 4), shape(lowpass(noise(0.1), 2000), 0.001, 6), 0, 0.5)
    s["dodge"] = shaped(lowpass(noise(0.2), 600, 3500), arch(int(0.2 * RATE)))
    # rewards
    s["coin"] = mix(shape(tone(988, 0.08, "triangle"), 0.002, 5), shape(tone(1319, 0.14, "triangle"), 0.002, 4), 0.05)
    s["light"] = chime(1568, 0.22)
    heal = silence(0.05)
    for k, n in enumerate((72, 76, 79)):
        mix(heal, shape(tone(midi(n), 0.18), 0.01, 3), k * 0.07, 0.7)
    s["heal"] = heal
    skill = silence(0.05)
    for k, n in enumerate((67, 69, 72, 74, 76, 79)):
        mix(skill, chime(midi(n), 0.4), k * 0.05, 0.6)
    s["skill"] = mix(skill, shape(lowpass(noise(0.5), 500, 4000), 0.05, 3), 0, 0.25)
    boon = gong(midi(55), 1.4, bend=0.995)
    for k, n in enumerate((67, 71, 74, 79)):
        mix(boon, chime(midi(n), 0.9), 0.08 + k * 0.09, 0.35)
    s["boon"] = boon
    s["sail"] = mix(shaped(lowpass(noise(1.1), 400, 900), arch(int(1.1 * RATE))), shape(tone(midi(43), 0.9, "saw"), 0.15, 2.5), 0.1, 0.12)
    # the Bakunawa
    growl = tone(78, 0.95, "saw", f_end=52, vib=0.08, vib_rate=23)
    rough = lowpass(noise(0.95), 60)
    roar = lowpass([g * (0.6 + 4 * r) for g, r in zip(growl, rough)], 900, 400)
    s["roar"] = mix(shape(roar, 0.08, 2.5), shape(lowpass(noise(0.95), 1600, 300), 0.1, 3), 0, 0.4)
    s["splash"] = mix(shape(lowpass(noise(0.45), 4500, 700), 0.003, 4), shape(highpass(noise(0.3), 3000), 0.01, 6), 0.03, 0.3)
    s["burst"] = mix(shape(tone(110, 0.32, "sine", f_end=45), 0.002, 4), shape(lowpass(noise(0.3), 1800, 200), 0.002, 5), 0, 0.6)
    s["shot"] = shape(tone(520, 0.07, "square", f_end=300), 0.002, 6)
    s["bite"] = mix(shape(highpass(noise(0.05), 2000), 0.001, 8), shape(tone(140, 0.18, "square", f_end=60), 0.002, 5), 0.01, 0.6)
    s["slam"] = mix(shape(tone(70, 0.5, "sine", f_end=35), 0.002, 3.5), shape(lowpass(noise(0.45), 1200, 120), 0.002, 4), 0, 0.8)
    n = int(1.0 * RATE)
    s["wave"] = shaped(lowpass(noise(1.0), 300, 2600), [min(1.0, 2.2 * math.sin(math.pi * i / n)) * (i / n) ** 0.4 for i in range(n)])
    s["summon"] = shape(tone(880, 0.6, "sine", f_end=330, vib=0.05, vib_rate=9), 0.05, 2.5)
    s["gong"] = gong(midi(45), 1.6)
    stun = gong(midi(40), 1.8)
    for k in range(3):
        mix(stun, gong(midi(45 + k * 7), 1.4), 0.04 * k, 0.5)
    s["stun"] = stun
    fall = shape(lowpass(tone(90, 2.0, "saw", f_end=30, vib=0.1, vib_rate=17), 700, 150), 0.05, 2)
    for k, n in enumerate((40, 47, 52, 55)):
        mix(fall, gong(midi(n), 2.2), 0.6 + k * 0.12, 0.45)
    s["defeat"] = fall
    # endings
    win = gong(midi(43), 2.0)
    for k, n in enumerate((67, 69, 72, 74, 76, 79, 84)):
        mix(win, chime(midi(n), 0.6), 0.1 + k * 0.11, 0.6)
    s["victory"] = win
    lose = silence(0.1)
    for k, n in enumerate((64, 62, 59, 55)):
        mix(lose, shape(tone(midi(n), 0.45, "triangle"), 0.01, 3), k * 0.22, 0.6)
    s["lose"] = mix(lose, gong(midi(36), 1.8), 0.6, 0.6)
    return s


def later_sfx():
    s = {}
    # a black-powder shot: the crack of the charge over a low thump, and a hiss of smoke after
    crack = shape(highpass(noise(0.09), 1800), 0.0005, 7)
    s["gun"] = mix(mix(shape(lowpass(noise(0.3), 4200, 260), 0.001, 4.5), crack, 0, 0.8),
                   shape(tone(92, 0.24, "sine", f_end=38), 0.001, 4), 0, 0.9)
    # interface: a soft wooden tick for cards and tabs, and a page turning for the story panels
    s["tap"] = mix(shape(tone(1180, 0.04, "triangle", f_end=900), 0.001, 7), shape(highpass(noise(0.02), 3000), 0.001, 9), 0, 0.25)
    s["page"] = mix(shaped(highpass(lowpass(noise(0.32), 5000, 1500), 600), arch(int(0.32 * RATE))), chime(midi(79), 0.3), 0.12, 0.25)
    # a banga breaking: a dull knock, then clay shards scattering
    shards = silence(0.02)
    for k in range(6):
        mix(shards, shape(highpass(noise(0.03), 2500 + 400 * k), 0.001, 8), 0.02 + 0.035 * k, 0.5 - 0.06 * k)
    s["shatter"] = mix(shape(tone(150, 0.12, "sine", f_end=70), 0.001, 5), shards, 0, 0.8)
    # a bisa of kidlat leaping: a bright crackle that bends down
    s["zap"] = mix(shape(tone(1600, 0.18, "square", f_end=300, vib=0.2, vib_rate=60), 0.001, 5), shape(highpass(noise(0.12), 4000), 0.001, 6), 0, 0.5)
    # the wakwak's cry: two hoarse falling notes, "wak... wak"
    cry = silence(0.05)
    for k in range(2):
        mix(cry, shape(lowpass(tone(560 - k * 60, 0.16, "saw", f_end=380 - k * 40, vib=0.04, vib_rate=30), 2200), 0.01, 4), 0.02 + k * 0.24, 0.6)
    s["cry"] = cry
    # an island's name landing: a low drum under a gong's shimmer
    s["title"] = mix(drum(midi(36), 0.5, 0.2), gong(midi(55), 1.2, bend=0.995), 0.02, 0.35)
    # rare loot: a rising run of chimes
    rare = silence(0.05)
    for k, n in enumerate((72, 76, 79, 84, 88)):
        mix(rare, chime(midi(n), 0.5), k * 0.06, 0.55)
    s["rare"] = rare
    return s


# ---------------------------------------------------------------- music
def wrap(x, length):
    """Fold anything that rings past the loop point back onto the start, so the loop is seamless."""
    out = (x + [0.0] * length)[:length]
    for i in range(length, len(x)):
        out[i % length] += x[i]
    return out


def music_islands():
    """Kulintang over agung and dabakan: a bright pentatonic island tune."""
    bpm, bars = 104, 4
    beat = 60.0 / bpm
    out = silence(0)
    scale = [62, 64, 67, 69, 71, 74, 76, 79]  # D pentatonic over two octaves
    tune = [0, 2, 4, 2, 5, 4, 2, 1, 0, 2, 4, 5, 7, 5, 4, 2,
            3, 4, 2, 1, 0, 1, 2, 4, 5, 4, 2, 4, 1, 2, 0, -1]
    for i, deg in enumerate(tune):  # kulintang, eighth notes
        if deg < 0:
            continue
        mix(out, chime(midi(scale[deg]), 0.5), i * beat / 2, 0.32)
        if i % 4 == 3:  # the answering grace note
            mix(out, chime(midi(scale[min(7, deg + 2)]), 0.3), (i + 0.5) * beat / 2, 0.14)
    for b in range(bars):  # agung on the downbeat, a lighter one on 3, the dabakan between
        t0 = b * 4 * beat
        mix(out, gong(midi(38), 2.4), t0, 0.5)
        mix(out, gong(midi(45), 1.2), t0 + 2 * beat, 0.22)
        for k, (hit, g) in enumerate(((0, 1.0), (1.5, 0.6), (2, 0.8), (3, 0.6), (3.5, 0.5))):
            mix(out, drum(110 if k % 2 == 0 else 160, 0.25), t0 + hit * beat, 0.28 * g)
    return wrap(out, int(bars * 4 * beat * RATE))


def music_bakunawa():
    """The shore of Albay: fast agung, war drums, a dark kulintang riff."""
    bpm, bars = 138, 8
    beat = 60.0 / bpm
    out = silence(0)
    scale = [50, 51, 55, 57, 58, 62, 63, 67]  # a dark, pelog-like row
    riff = [0, 0, 2, 1, 0, 3, 2, 1, 0, 0, 2, 4, 3, 2, 1, 2]
    for b in range(bars):
        t0 = b * 4 * beat
        lift = 2 if b in (4, 5) else 0
        for i, deg in enumerate(riff):
            mix(out, chime(midi(scale[min(7, deg + lift)] + 12), 0.28), t0 + i * beat / 4, 0.32 if i % 4 == 0 else 0.22)
        for k in range(4):  # agung on every beat, the low one on 1 and 3
            mix(out, gong(midi(31 if k % 2 == 0 else 38), 1.6), t0 + k * beat, 0.42 if k % 2 == 0 else 0.25)
        for hit in (0, 0.75, 1.5, 2, 2.5, 3, 3.25, 3.5, 3.75):
            mix(out, drum(90 if hit % 1 == 0 else 140, 0.2, 0.5), t0 + hit * beat, 0.3)
        if b % 2 == 1:  # the serpent breathes under the music
            mix(out, lowpass(shape(tone(55, 4 * beat, "saw", vib=0.05, vib_rate=5), 0.4, 1.5), 300), t0, 0.12)
    return wrap(out, int(bars * 4 * beat * RATE))


def gangsa(freq, sec):
    """A flat gong of the Cordillera: brighter and more clangorous than a bossed agung, quick to fade."""
    return gong(freq, sec, bend=0.999, partials=((1, 1.0), (2.37, 0.55), (3.91, 0.35), (5.6, 0.18), (7.3, 0.08)))


def music_apayao():
    """The river country of the north: gangsa interlocking over a bamboo pulse and the river.

    Several flat gongs each strike their own short pattern, and only together do they make the tune
    (the way a gangsa ensemble plays). Slower and lower than the island music, in a minor row: the
    gate is somewhere upriver.
    """
    bpm, bars = 92, 4
    beat = 60.0 / bpm
    out = silence(0)
    row = [57, 60, 62, 64, 67, 69, 72]  # A minor pentatonic
    voices = [  # (row index, the sixteenth-note steps in a bar where this gong strikes)
        (0, (0, 6, 10)),
        (2, (2, 8, 14)),
        (3, (4, 12)),
        (4, (3, 7, 11, 15)),
        (5, (1, 9)),
    ]
    for b in range(bars):
        t0 = b * 4 * beat
        lift = 1 if b == 2 else 0  # the third bar climbs, and falls back
        for deg, steps in voices:
            for st in steps:
                mix(out, gangsa(midi(row[min(6, deg + lift)]), 0.7), t0 + st * beat / 4, 0.2)
        mix(out, gong(midi(33), 2.6), t0, 0.38)  # one deep gong to mark the bar
        for hit in (0, 1, 1.5, 2, 3, 3.5):  # the bamboo tube: a hollow knock
            mix(out, shape(lowpass(tone(240 if hit % 1 == 0 else 320, 0.09, "triangle", f_end=180), 1200), 0.001, 6), t0 + hit * beat, 0.22)
    n = len(out)
    river = lowpass(noise(n / RATE), 500)
    mix(out, [v * (0.6 + 0.4 * math.sin(2 * math.pi * i / n)) for i, v in enumerate(river)], 0, 0.05)
    return wrap(out, int(bars * 4 * beat * RATE))


def music_omen():
    """What the crew glimpses in the dark: a low drone, a slow gong like a heartbeat, and a few chimes
    from a row that never resolves. Under the end-of-chapter scenes about Sitan and his servants."""
    bpm, bars = 60, 4
    beat = 60.0 / bpm
    length = int(bars * 4 * beat * RATE)
    out = silence(0)
    drone = lowpass(tone(midi(33), bars * 4 * beat + 2, "saw", vib=0.03, vib_rate=0.3), 380)
    mix(out, shaped(drone, [min(1.0, i / (RATE * 2)) for i in range(len(drone))]), 0, 0.16)
    row = [57, 58, 62, 63, 66]  # a Phrygian, half-step row: it never comes to rest
    notes = [(0.5, 4), (3.0, 1), (6.5, 3), (9.0, 0), (11.5, 2), (14.0, 1)]
    for at, deg in notes:
        mix(out, chime(midi(row[deg]), 1.6), at * beat, 0.22)
    for b in range(bars):  # the heartbeat: a low gong, then a softer one close behind
        t0 = b * 4 * beat
        mix(out, gong(midi(31), 2.2), t0, 0.42)
        mix(out, gong(midi(31), 1.4), t0 + 0.35 * beat, 0.22)
    return wrap(out, length)


def write_registry(names):
    out = ["// AUTO-GENERATED by tools/generate_sounds.py - do not edit.", "", "export const SOUNDS = {"]
    for name in sorted(names):
        out.append(f"  {name}: require('../assets/sounds/{name}.wav'),")
    out += ["} as const;", "", "export type SoundKey = keyof typeof SOUNDS;", ""]
    with open(os.path.join(ROOT, "src", "sounds.ts"), "w") as fh:
        fh.write("\n".join(out))


def main():
    names = []
    for name, x in sfx().items():
        write("sfx_" + name, x)
        names.append("sfx_" + name)
    # loops must not be faded at the seam
    write("music_islands", music_islands(), 0.6, tail=False)
    write("music_bakunawa", music_bakunawa(), 0.6, tail=False)
    names += ["music_islands", "music_bakunawa"]
    # added later: made after everything else so the shared noise stream stays the same for the rest
    for name, x in later_sfx().items():
        write("sfx_" + name, x)
        names.append("sfx_" + name)
    write("music_apayao", music_apayao(), 0.6, tail=False)
    names.append("music_apayao")
    write("music_omen", music_omen(), 0.55, tail=False)
    names.append("music_omen")
    write_registry(names)
    print(f"generated {len(names)} sounds")


if __name__ == "__main__":
    main()
