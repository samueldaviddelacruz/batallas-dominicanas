"""Compone y toca las muestras de música y efectos, sin grabaciones: todo sale de este archivo.
Uso: python3 hacer.py   (necesita numpy y ffmpeg; deja los .mp3 en sonido/, de donde los toma el juego)"""
import os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
SALE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'sonido'); R = 44100
rng = lambda s: np.random.default_rng(s)
NOTAS = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def hz(n):
    """'C#5' -> frecuencia"""
    return 440 * 2 ** ((NOTAS[n[0]] + ('#' in n) - ('b' in n[1:]) + 12 * (int(n[-1]) - 4) - 9) / 12)
def banda(x, lo=0, hi=22050, suave=.25):
    """Filtro: deja pasar de lo a hi, con bordes suaves."""
    n = len(x); f = np.fft.rfftfreq(2 * n, 1 / R); g = np.ones_like(f)
    if lo: g *= 1 / (1 + (lo / np.maximum(f, 1)) ** (1 / suave))
    if hi < 22050: g *= 1 / (1 + (f / hi) ** (1 / suave))
    return np.fft.irfft(np.fft.rfft(x, 2 * n) * g)[:n]
def env(n, a, d):
    t = np.arange(n) / R; return np.minimum(1, t / a) * np.exp(-t / d)
def sala(x, seg=1.4, mezcla=.2, brillo=4500, s=1):
    """Eco de un sitio abierto, distinto en cada oído. x: (n, 2)"""
    m = int(seg * R); n = len(x) + m; o = np.zeros((n, 2)); o[:len(x)] = x
    for k in (0, 1):
        h = banda(rng(s + k).normal(size=m), 150, brillo) * np.exp(-np.arange(m) / R / (seg / 5)); h /= np.sqrt((h ** 2).sum())
        N = 2 ** int(np.ceil(np.log2(n + m))); o[:, k] += mezcla * np.fft.irfft(np.fft.rfft(x[:, k], N) * np.fft.rfft(h, N))[:n]
    return o

# ---------- Instrumentos ----------
def guitarra(f, dur=2.2, s=0, dulce=.5):
    N = int(R / f); p = rng(s + int(f)).uniform(-1, 1, N)
    for _ in range(int(2 + dulce * 6)): p = .5 * (p + np.roll(p, 1))
    p -= p.mean(); p /= abs(p).max() + 1e-9; k = int(dur * f) + 2; o = np.empty((k, N)); caida = .5 ** (1 / (f * .55))
    for i in range(k): o[i] = p; p = caida * (.5 * p + .25 * np.roll(p, 1) + .25 * np.roll(p, -1))
    y = o.ravel(); x = np.arange(int(dur * R)) * (f * N / R)
    y = np.interp(x, np.arange(len(y)), y); y[-2000:] *= np.linspace(1, 0, 2000); y[:130] *= np.linspace(0, 1, 130); return y
def pifano(f, dur, s=0):
    n = int((dur + .08) * R); t = np.arange(n) / R; vib = 1 + .004 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - .18) / .3, 0, 1)
    fase = 2 * np.pi * np.cumsum(f * vib) / R
    y = np.sin(fase) + .28 * np.sin(2 * fase) + .10 * np.sin(3 * fase) + .03 * np.sin(4 * fase)
    y += .10 * banda(rng(s + int(f)).normal(size=n), f * .8, f * 3)
    return y * np.minimum(1, t / .035) * np.clip((dur + .08 - t) / .09, 0, 1)
def clarin(f, dur):
    n = int((dur + .1) * R); t = np.arange(n) / R; fase = 2 * np.pi * f * t + .02 * np.sin(2 * np.pi * 5 * t); y = np.zeros(n)
    for k in range(1, 11): y += np.sin(k * fase) / k ** .9 * np.minimum(1, t / (.02 + .012 * k)) * np.exp(-max(0, k * f - 2200) / 1600)
    return y * np.clip((dur + .1 - t) / .1, 0, 1) * (.8 + .2 * np.exp(-t * 6))
def cuerdas(f, dur, a=.35, brillo=1400):
    n = int((dur + .5) * R); t = np.arange(n) / R; y = np.zeros(n)
    for d in (-.0035, 0, .0041):
        fase = 2 * np.pi * f * (1 + d) * t + d * 900
        for k in range(1, int(min(16, 5000 / f)) + 1): y += np.sin(k * fase) / k
    return banda(y, 60, brillo) * np.minimum(1, t / a) * np.clip((dur + .5 - t) / .5, 0, 1) / 3
def caja(fuerza=1., s=0):
    n = int(.24 * R); t = np.arange(n) / R
    piel = np.sin(2 * np.pi * (185 * t - 40 * t * t)) * np.exp(-t / .055); bordon = banda(rng(s).normal(size=n), 900, 5200) * np.exp(-t / (.045 + .03 * fuerza))
    return fuerza * (.75 * piel + .42 * bordon) * np.minimum(1, t / .001)
def bombo(fuerza=1., f=62):
    n = int(.7 * R); t = np.arange(n) / R
    return fuerza * (np.sin(2 * np.pi * (f * t + 1.6 * (1 - np.exp(-t / .03)))) * np.exp(-t / .2) + .12 * banda(rng(3).normal(size=n), 200, 1500) * np.exp(-t / .012))
def guira(dur=.09, fuerza=1., s=0):
    n = int(dur * R); t = np.arange(n) / R
    return fuerza * banda(rng(s).normal(size=n), 3200, 8500) * (.4 + .6 * (np.sin(2 * np.pi * 95 * t) > 0)) * np.sin(np.pi * t / dur) ** .6

class Pista:
    def __init__(o, seg, cola=4): o.n = int(seg * R); o.b = np.zeros((o.n + int(cola * R), 2))
    def pon(o, y, t, vol=1., lado=0.):
        i = max(0, int(t * R)); y = y[:len(o.b) - i]; a = (lado + 1) * np.pi / 4
        o.b[i:i + len(y), 0] += y * vol * np.cos(a); o.b[i:i + len(y), 1] += y * vol * np.sin(a)
    def vuelta(o, **k):
        """La cola del final suena sobre el principio: así se repite sin corte."""
        x = sala(o.b, **k); r = x[:o.n].copy(); c = x[o.n:]
        for i in range(0, len(c), o.n): r[:len(c[i:i + o.n])] += c[i:i + o.n]
        return r
# La música larga va a 24 kHz: pesa menos y ocupa la mitad de memoria en el teléfono.
PESO = {'batalla-1-calma': ('-ar', '24000', '-b:a', '64k'), 'batalla-2-marcha': ('-ar', '24000', '-ac', '1', '-b:a', '40k'), 'batalla-3-combate': ('-ar', '24000', '-b:a', '56k'),
        'recuerdo': ('-ar', '24000', '-b:a', '64k'), 'campo': ('-ar', '24000', '-b:a', '48k')}
def guarda(nombre, x, tope=.7):
    if x.ndim == 1: x = np.stack([x, x], 1)
    if tope: x = x * tope / abs(x).max()
    raw = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(R), '-ac', '2', '-i', '-', *PESO.get(nombre, ('-b:a', '96k')), os.path.join(SALE, nombre + '.mp3')], input=raw, check=True)
    return f'{nombre}: {len(x) / R:.2f} s, pico {abs(x).max():.2f}, media {np.sqrt((x ** 2).mean()):.3f}'

# ---------- «La línea»: la batalla. Re menor, 64 compases (casi 3 minutos) en tres capas que suenan a la vez ----------
BPM = 88; P = 60 / BPM; C4 = 4 * P; COMPASES = 64; LARGO = COMPASES * C4
AC = {'Dm': ('D2', 'A2 D3 F3 A3'), 'C': ('C2', 'G2 C3 E3 G3'), 'Bb': ('Bb1', 'F2 Bb2 D3 F3'), 'F': ('F2', 'A2 C3 F3 A3'), 'Gm': ('G2', 'Bb2 D3 G3 Bb3'), 'A': ('A1', 'E2 A2 C#3 E3')}
ARMONIA = 'Dm Dm C Dm Bb F Gm A  F C Gm Dm Bb F Gm A  Dm Gm C F Bb Gm A A  Dm C Bb F Gm A Dm Dm  '\
           'F C Dm Bb Gm F A Dm  Gm Dm Bb F Gm Dm A A  F C Gm Dm Bb F Gm A  Dm C Bb F Gm A Dm Dm'.split()
def canto(txt):
    """'A4:1.5 -:1' -> [(nota, tiempos)]"""
    return [(a, float(b)) for a, b in (x.split(':') for x in txt.split())]
TEMA_A = canto('A4:1.5 D5:.5 F5:1 E5:.5 D5:.5  A5:2 G5:.5 F5:.5 E5:.5 D5:.5  E5:1.5 G5:.5 E5:1 C5:1  D5:3 -:1  D5:1.5 F5:.5 Bb5:1 A5:.5 G5:.5  A5:2 F5:1 C5:1  D5:1 G5:1 F5:.5 E5:.5 D5:1  E5:2 C#5:1 -:1')
TEMA_B = canto('C5:1 F5:1 A5:1.5 G5:.5  G5:2 E5:1 C5:1  D5:1 G5:1 Bb5:1.5 A5:.5  A5:3 -:1  F5:1 Bb5:1 D6:1.5 C6:.5  C6:1 A5:1 F5:2  G5:1 F5:.5 E5:.5 D5:1 Bb4:1  A4:1 C#5:1 E5:2')
TEMA_C = canto('A4:1.5 D5:.5 F5:1 E5:.5 D5:.5  G5:2 E5:1 C5:1  D5:1.5 F5:.5 Bb5:1 A5:.5 G5:.5  A5:2 F5:1 C5:1  D5:1 G5:1 F5:.5 E5:.5 D5:1  E5:1.5 F5:.5 E5:1 C#5:1  D5:4  -:4')
TEMA_D = canto('A5:1.5 G5:.5 F5:1 C5:1  E5:1.5 F5:.5 G5:2  F5:1 E5:.5 D5:.5 A5:2  D5:3 -:1  Bb5:1.5 A5:.5 G5:1 D5:1  A5:1 F5:1 C5:2  E5:1 C#5:1 A4:1 E5:1  D5:3 -:1')
def octava(n, k): return n[:-1] + str(int(n[-1]) + k)

def calma():
    p = Pista(LARGO); r = rng(1)
    for c, a in enumerate(ARMONIA):
        t0 = c * C4; bajo, v = AC[a]; v = v.split()
        for b, f in ((0, .5), (1.5, .32), (3, .4)): p.pon(guitarra(hz(bajo), 2.4, 1, .8), t0 + b * P, f, -.15)       # bajo 3-3-2
        for k, (b, i) in enumerate(((.5, 0), (1, 1), (2, 2), (2.5, 1), (3.5, 3))): p.pon(guitarra(hz(octava(v[i], 1)), 1.8, 2), t0 + b * P + r.uniform(0, .012), r.uniform(.15, .21), .25)
        if c % 4 == 3 or 8 <= c < 16 or 32 <= c < 40:
            for b, f in ((0, 1), (1, .5), (1.5, .8), (2.5, .5), (3, .8)): p.pon(guira(.1, f, c), t0 + b * P, .035, .5)       # cinquillo
        for n in (v[0], v[2]): p.pon(cuerdas(hz(n), C4, .7, 700), t0, .045, -.35)
    t = 8 * C4                                                              # la melodía asoma a ratos y se calla
    for n, d in TEMA_B[:15]:
        if n != '-': p.pon(guitarra(hz(octava(n, -1)), 2, 5, .6), t, .30, .1)
        t += d * P
    for c in (28, 60):
        t = c * C4
        for n, d in canto('D5:1 G5:1 F5:.5 E5:.5 D5:1  E5:1.5 F5:.5 E5:1 C#5:1  D5:4'): p.pon(guitarra(hz(octava(n, -1)), 2.4, 5, .6), t, .28, .1); t += d * P
    t = 36 * C4
    for n, d in TEMA_D[16:]:
        if n != '-': p.pon(guitarra(hz(octava(n, -1)), 2.2, 5, .6), t, .28, .1)
        t += d * P
    return p.vuelta(seg=1.8, mezcla=.22)
def marcha():
    p = Pista(LARGO); r = rng(2)
    golpes = ((0, .9), (.75, .3), (1, .55), (1.5, .35), (1.75, .35), (2, .8), (2.75, .3), (3, .55), (3.5, .4))
    for c, a in enumerate(ARMONIA):
        t0 = c * C4; bajo, v = AC[a]
        for b, f in golpes: p.pon(caja(f * r.uniform(.85, 1.1), c * 9 + int(b * 4)), t0 + b * P, .22, .15)
        if c % 8 == 7:                                                      # redoble que anuncia la vuelta
            for k in range(16): p.pon(caja(.18 + .03 * k, 500 + k), t0 + 2 * P + k * P / 8, .2, .15)
        for b, f in ((0, 1), (1.5, .55), (2, .6), (3, .75)): p.pon(bombo(f), t0 + b * P, .34)
        for k in range(8): p.pon(cuerdas(hz(octava(bajo, 1)), P * .3, .02, 900), t0 + k * P / 2, .15 if k in (0, 3, 6) else .085, -.3)
    return p.vuelta(seg=1.3, mezcla=.18, s=5)
def combate():
    p = Pista(LARGO)
    for ini, tema in ((0, TEMA_A), (8, TEMA_B), (24, TEMA_C), (32, TEMA_D), (48, TEMA_B), (56, TEMA_C)):
        t = ini * C4
        for i, (n, d) in enumerate(tema):
            if n != '-': p.pon(pifano(hz(n), d * P * .92, i), t, .16, .3); p.pon(cuerdas(hz(octava(n, -1)), d * P * .9, .06, 2200), t, .07, -.4)
            t += d * P
    for c in (*range(16, 24), *range(40, 48)):                                                 # el pífano descansa y contesta el clarín, solo con re y la
        t0 = c * C4
        if (c < 24 and c % 2 == 0) or c in (41, 45):
            for n, b, d in (('A4', 0, .5), ('A4', .5, .25), ('A4', .75, .25), ('D5', 1, 1.6)): p.pon(clarin(hz(n), d * P * .9), t0 + b * P, .065, .45)
        for n in AC[ARMONIA[c]][1].split()[1:]: p.pon(cuerdas(hz(octava(n, 1)), C4 * .95, .25, 1900), t0, .055, -.4)
    for c in range(0, COMPASES, 4): p.pon(bombo(1, 48), c * C4, .5)
    return p.vuelta(seg=1.8, mezcla=.24, s=9)

# ---------- «Toño recuerda»: las escenas. Guitarra sola, en 6/8 ----------
def recuerdo():
    E8 = .27; p = Pista(24 * 6 * E8); r = rng(4)
    ar = 'Dm C Bb A Dm F Gm A  F C Dm Bb Gm Dm A A  Dm C Bb F Gm A Dm Dm'.split()
    mel = canto('F4:3 E4:2 D4:1  E4:4 C4:2  D4:3 F4:2 Bb4:1  A4:6  A4:3 D5:2 A4:1  C5:3 A4:3  Bb4:2 A4:1 G4:3  A4:4 -:2 '
                'C5:3 A4:2 C5:1  Bb4:2 G4:1 E4:3  F4:3 A4:3  D5:4 -:2  Bb4:3 G4:2 Bb4:1  A4:3 F4:3  E4:3 C#4:3  E4:4 -:2 '
                'F4:3 E4:2 D4:1  E4:4 C4:2  D4:3 F4:2 Bb4:1  A4:4 F4:2  G4:2 F4:1 E4:2 D4:1  E4:3 C#4:3  D4:6  -:6')
    for c, a in enumerate(ar):
        bajo, v = AC[a]; v = v.split(); t0 = c * 6 * E8
        p.pon(guitarra(hz(bajo), 3, 1, .9), t0, .42, -.1)
        for k, i in enumerate((1, 2, 3, 2, 1)): p.pon(guitarra(hz(v[i]), 2, 2, .8), t0 + (k + 1) * E8 + r.uniform(0, .018), r.uniform(.12, .17), -.25)
    t = 0
    for n, d in mel:
        if n != '-': p.pon(guitarra(hz(n), 2.8, 7, .55), t + r.uniform(0, .015), .4, .2)
        t += d * E8
    return p.vuelta(seg=2.2, mezcla=.26, s=13)
def victoria():
    p = Pista(6.5, 2); b = .36
    for k in range(12): p.pon(caja(.25 + .05 * k, k), k * b / 6, .3)
    t = 2 * b
    for n, d in canto('A4:.5 A4:.5 D5:1 D5:.5 F#5:.5 A5:2 F#5:.5 A5:.5 D6:4'):
        p.pon(pifano(hz(n), d * b * .95), t, .14, .3)
        p.pon(clarin(hz(octava(n, -1) if n[-1] > '4' else n), d * b * .92), t, .10, -.2); p.pon(caja(.8), t, .22); t += d * b
    for n in 'D2 A2 D3 F#3 A3'.split(): p.pon(cuerdas(hz(octava(n, 1)), 1.9, .1, 2000), t - 4 * b, .09)
    p.pon(bombo(1, 50), t - 4 * b, .7); return sala(p.b, 1.8, .25)[:int(6.5 * R)]
def derrota():
    p = Pista(8, 2)
    for k in range(4): p.pon(bombo(.9, 48), k * 1.4, .6); p.pon(caja(.3, k), k * 1.4 + .7, .16)
    t = .35
    for n, d in canto('A4:.7 F4:.7 E4:.7 D4:1.4 C4:.7 Bb3:.7 A3:2.2'): p.pon(cuerdas(hz(n), d, .15, 1500), t, .16); p.pon(guitarra(hz(n), 2.5, 3), t, .25); t += d
    return sala(p.b, 2.2, .3)[:int(8 * R)]

# ---------- Efectos ----------
def fin(y, seg, eco=1.2, m=.3, s=21): x = sala(np.stack([y, y], 1), eco, m, 3500, s)[:int(seg * R)]; x[-3000:] *= np.linspace(1, 0, 3000)[:, None]; return x
def ruido(seg, lo, hi, s): return banda(rng(s).normal(size=int(seg * R)), lo, hi)
def canon():
    n = int(2 * R); t = np.arange(n) / R
    y = 1.6 * np.sin(2 * np.pi * (38 * t + 3.2 * (1 - np.exp(-t / .045)))) * np.exp(-t / .32)
    y += .55 * ruido(2, 60, 900, 1) / .2 * np.exp(-t / .16) * .3 + .5 * ruido(2, 700, 6000, 2) * np.exp(-t / .02) + .5 * ruido(2, 30, 160, 3) / .09 * np.exp(-t / .7) * .12
    return fin(np.tanh(1.5 * y), 2.8, 2.2, .45)
def metralla():
    x = canon(); r = rng(8)
    for k in range(34):
        i = int((.14 + abs(r.normal()) * .22) * R); g = ruido(.05, 1500, 7000, 40 + k) * np.exp(-np.arange(int(.05 * R)) / R / .009) * r.uniform(.1, .4); q = r.integers(0, 2); x[i:i + len(g), q] += g; x[i:i + len(g), 1 - q] += g * .4
    return x
def fusil():
    n = int(.6 * R); t = np.arange(n) / R; y = np.zeros(n)
    y += 1.0 * ruido(.6, 500, 7500, 5) * np.exp(-t / .016) + .9 * ruido(.6, 150, 1400, 6) / .3 * np.exp(-t / .07) * .5 + .7 * np.sin(2 * np.pi * (90 * t + 2 * (1 - np.exp(-t / .012)))) * np.exp(-t / .05)
    pre = np.zeros(int(.05 * R)); pre[:400] = .25 * rng(7).normal(size=400) * np.exp(-np.arange(400) / 90)    # el golpe de la piedra, y luego el tiro
    return fin(np.tanh(1.3 * np.concatenate([pre, y])), 1.3, 1.5, .35)
def tajo(r, lanza=False):
    """Un golpe de machete o de lanza: el aire, el corte seco y el cuerpo o la madera. Sin tonos de metal: sonaban a yunque."""
    n = int(.55 * R); t = np.arange(n) / R; s = int(r.integers(1e6)); g = .15; q = np.maximum(t - g, 0); ya = t >= g; k = r.uniform(.85, 1.2)
    y = np.zeros(n)
    for f, c in ((700, .05), (1300, .085), (2300, .115)):                                                  # el aire: sube de tono al acercarse
        y += .5 * ruido(.55, f * k * .7, f * k * 1.4, s + f) / .1 * .11 * np.exp(-((t - c) / .03) ** 2)
    y += ya * 1.3 * ruido(.55, 60, 420 * k, s + 1) / .1 * .13 * np.minimum(1, q / .003) * np.exp(-q / .035)   # el cuerpo
    y += ya * 1.1 * ruido(.55, 1200, 5200, s + 2) * np.exp(-q / (.007 if lanza else .014))                  # el corte
    if lanza:
        for f, a in ((410, 1), (980, .7), (1650, .4)): y += ya * a * ruido(.55, f * k * .88, f * k * 1.12, s + f) / .03 * .05 * np.exp(-q / .02)   # el asta
    else:
        y += .28 * ruido(.55, 3000, 7500, s + 3) * np.exp(-((q - .05) / .03) ** 2) * ya                    # la hoja que sale, un roce
    return y
def choque(): return fin(tajo(rng(50)), .8, .5, .12)
def casco(r, duro):
    """Una pisada: golpe sordo sin nota, tierra que salta y, si el suelo es duro, el «cloc» hueco del casco."""
    n = int(.2 * R); t = np.arange(n) / R; s = int(r.integers(1e6)); k = r.uniform(.8, 1.25)
    y = 1.5 * ruido(.2, 45, 190 * k, s) / .1 * .16 * np.minimum(1, t / .004) * np.exp(-t / .022)          # el peso, con ruido: un tono puro suena a tambor
    y += .9 * ruido(.2, 350, 2600 * k, s + 1) * np.minimum(1, t / .002) * np.exp(-t / .013)                # el casco contra la tierra
    grano = (r.random(n) < .012) * r.uniform(-1, 1, n)                                                      # terrones que caen después
    y += 2.2 * banda(grano, 900, 6000) * np.exp(-((t - .06) / .045) ** 2)
    if duro:
        for f, a in ((760, 1), (1180, .7), (1730, .35)): y += duro * a * ruido(.2, f * k * .93, f * k * 1.07, s + int(f)) / .02 * .035 * np.exp(-t / .016)
    return y
def caballos(cuantos, duro=0., arreos=0., bufido=False, seg=3.2, s=30):
    """Varios caballos a galope tendido, cada uno a su paso; se acercan, pasan de izquierda a derecha y se alejan."""
    p = Pista(seg, .4); r = rng(s); cerca = lambda t: np.exp(-((t - seg * .5) / (seg * .3)) ** 2)
    for c in range(cuantos):
        zancada = r.uniform(.40, .47); t = -r.uniform(0, zancada); peso = r.uniform(.6, 1)
        while t < seg:
            for d, v in ((0, .7), (.105, .85), (.135, .6), (.235, 1)):                                      # cuatro patas y un hueco: la zancada del galope
                q = t + d * zancada / .43 + r.normal() * .009
                if 0 < q < seg - .1: p.pon(casco(r, duro), q, peso * v * r.uniform(.7, 1.15) * (.15 + cerca(q)), np.clip((q - seg / 2) / seg * 1.7 + r.uniform(-.2, .2), -1, 1))
            if arreos and 0 < t < seg - .3:                                                                 # hebillas y bocado
                for _ in range(3):
                    m = int(.09 * R); u = np.arange(m) / R; f = r.uniform(4200, 7800); p.pon((np.sin(2 * np.pi * f * u) + .6 * np.sin(2 * np.pi * f * 1.47 * u)) * np.exp(-u / .014), t + r.uniform(.1, .28), arreos * r.uniform(.3, 1) * cerca(t), r.uniform(-.4, .4))
            t += zancada * r.uniform(.97, 1.03)
    if bufido:
        m = int(.62 * R); u = np.arange(m) / R; aire = sum(a * ruido(.62, f * .75, f * 1.3, 90 + k) for k, (f, a) in enumerate(((480, 1.6), (1250, 1), (2700, .6))))
        p.pon(aire * (.55 + .45 * np.sin(2 * np.pi * (27 * u - 9 * u * u))) * np.minimum(1, u / .03) * np.exp(-u / .2), seg * .56, .9, .15)
    x = sala(p.b, .5, .1, 3000)[:int(seg * R)]; x[-6000:] *= np.linspace(1, 0, 6000)[:, None]; return x
def galope(): return caballos(1, duro=.4, arreos=.045, bufido=True, seg=2.4, s=34)
def paso():
    """Una pisada de un hombre: talón, planta y tierra. El juego la toca cuando el pie llega al suelo."""
    p = Pista(.3, .2)
    p.pon(1.3 * ruido(.12, 50, 260, 0) / .1 * .1 * env(int(.12 * R), .003, .02), 0)
    p.pon(ruido(.16, 700, 3800, 20) * env(int(.16 * R), .012, .028), .03, .5)
    x = sala(p.b, .3, .08)[:int(.3 * R)]; x[-3000:] *= np.linspace(1, 0, 3000)[:, None]; return x
def papel():
    n = int(.3 * R); t = np.arange(n) / R; g = np.interp(t, np.linspace(0, .3, 26), rng(12).uniform(.05, 1, 26)); return fin(ruido(.3, 1400, 7000, 13) * g * np.sin(np.pi * t / .3) ** 1.2, .35, .3, .05)
def toque():
    n = int(.12 * R); t = np.arange(n) / R; return fin((np.sin(2 * np.pi * 420 * t) + .4 * np.sin(2 * np.pi * 1130 * t)) * np.exp(-t / .018), .2, .3, .08)
def campo():
    """Brisa, el río y unos pájaros. Se repite cada 24 s."""
    seg = 24; n = seg * R; t = np.arange(n) / R; x = np.zeros((n, 2)); r = rng(15)
    for k in (0, 1):
        def ciclo(lo, hi, s):
            f = np.fft.rfft(rng(s + k).normal(size=n)); q = np.fft.rfftfreq(n, 1 / R); return np.fft.irfft(f * (q > lo) * np.exp(-q / hi), n)
        x[:, k] += .5 * ciclo(90, 450, 60) / .1 * .12 * (1 + .6 * np.sin(2 * np.pi * t / 12 + k)) + .5 * ciclo(500, 1500, 70) / .15 * .05 * (1 + .3 * np.sin(2 * np.pi * t / 8))
    p = Pista(seg, 1)
    for t0, f, lado in ((2.1, 3100, -.6), (2.6, 3300, -.6), (8.4, 2500, .7), (14.2, 3500, .2), (14.5, 3400, .2), (14.8, 3600, .2), (19.7, 2700, -.4)):
        for j in range(r.integers(2, 5)):
            m = int(.09 * R); u = np.arange(m) / R; p.pon(np.sin(2 * np.pi * (f * u + 3500 * u * u * (1 if j % 2 else -1))) * np.sin(np.pi * u / .09) ** 2, t0 + j * .13, .05, lado)
    return x + sala(p.b, 1.2, .5)[:n]

BATALLA = {'batalla-1-calma': calma, 'batalla-2-marcha': marcha, 'batalla-3-combate': combate}
RESTO = {f.__name__: f for f in (recuerdo, victoria, derrota, canon, metralla, fusil, choque, galope, paso, papel, toque, campo)}
def toca(n): return n, {**BATALLA, **RESTO}[n]()
topes = dict(recuerdo=.55, campo=.25, papel=.35, toque=.3, paso=.4, galope=.6, canon=.9, metralla=.9, fusil=.75, choque=.65)
if __name__ == '__main__':
    if sys.argv[1:]:                                                        # solo estos: python3 hacer.py canon fusil
        for n in sys.argv[1:]: print(guarda(n, RESTO[n](), topes.get(n, .7)))
        sys.exit()
    with ProcessPoolExecutor(4) as e: hechas = dict(e.map(toca, [*BATALLA, *RESTO]))
    k = .8 / abs(sum(hechas[n] for n in BATALLA)).max()                     # las tres capas juntas no se pasan del tope
    for n in BATALLA: print(guarda(n, hechas[n] * k, 0))
    for n in RESTO: print(guarda(n, hechas[n], topes.get(n, .7)))
