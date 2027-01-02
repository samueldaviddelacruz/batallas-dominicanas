"""Mapa de batallas: mapa.webp (tinta sobre papel, con adornos de píxel) y una pieza por batalla.
La costa, los ríos y la frontera están puestos a ojo sobre un mapa moderno; los montes son aproximados (docs/mapa.md).
Uso: python3 hacer.py   (siempre da el mismo resultado)"""
import math, random
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

AQUI = Path(__file__).parent
W, H = 1200, 900
LON0, LAT1, PX = -72.32, 20.22, 310            # las mismas de MAPA en src/misiones.ts
def P(lon, lat): return (lon - LON0) * PX * .946, (LAT1 - lat) * PX

COSTA = [(-71.759,19.71),(-71.744,19.73),(-71.774,19.764),(-71.759,19.793),(-71.714,19.83),(-71.66,19.845),(-71.654,19.893),(-71.564,19.911),(-71.474,19.902),(-71.385,19.868),
 (-71.31,19.85),(-71.235,19.836),(-71.175,19.865),(-71.094,19.873),(-71.076,19.908),(-71.016,19.931),(-70.936,19.911),(-70.846,19.911),(-70.777,19.85),(-70.681,19.801),
 (-70.606,19.767),(-70.531,19.767),(-70.486,19.787),(-70.436,19.776),(-70.388,19.721),(-70.337,19.672),(-70.262,19.643),(-70.142,19.623),(-70.088,19.643),
 (-70.067,19.672),(-69.992,19.687),(-69.918,19.666),(-69.891,19.615),(-69.888,19.528),(-69.867,19.442),(-69.828,19.37),(-69.753,19.284),(-69.663,19.293),
 (-69.573,19.316),(-69.469,19.321),(-69.379,19.299),(-69.319,19.284),(-69.289,19.327),(-69.223,19.359),(-69.22,19.327),(-69.25,19.293),(-69.154,19.299),(-69.169,19.247),
 (-69.214,19.184),(-69.334,19.198),(-69.454,19.189),(-69.558,19.212),(-69.627,19.218),(-69.639,19.155),(-69.639,19.097),(-69.573,19.086),(-69.469,19.094),
 (-69.379,19.063),(-69.244,19.025),(-69.139,19.011),(-69.034,18.977),(-68.945,19.017),(-68.84,18.982),(-68.78,18.968),(-68.645,18.853),(-68.525,18.752),(-68.391,18.666),
 (-68.325,18.603),(-68.352,18.522),(-68.43,18.436),(-68.451,18.341),(-68.496,18.33),(-68.6,18.359),(-68.63,18.293),(-68.642,18.201),(-68.75,18.201),(-68.795,18.278),
 (-68.84,18.364),(-68.891,18.393),(-68.96,18.407),(-69.094,18.393),(-69.214,18.43),(-69.319,18.436),(-69.454,18.413),(-69.528,18.399),(-69.627,18.402),(-69.678,18.436),
 (-69.813,18.456),(-69.888,18.462),(-70.007,18.416),(-70.046,18.344),(-70.142,18.226),(-70.262,18.221),(-70.412,18.201),(-70.51,18.183),(-70.561,18.198),
 (-70.531,18.252),(-70.588,18.264),(-70.576,18.35),(-70.591,18.393),(-70.666,18.422),(-70.711,18.407),(-70.711,18.35),(-70.816,18.33),(-70.906,18.264),(-70.959,18.244),
 (-70.98,18.293),(-71.04,18.304),(-71.1,18.27),(-71.1,18.221),(-71.058,18.163),(-71.076,18.091),(-71.16,17.976),(-71.28,17.838),(-71.34,17.718),(-71.424,17.594),
 (-71.474,17.675),(-71.564,17.746),(-71.684,17.752),(-71.639,17.81),(-71.669,17.904),(-71.675,17.962),(-71.738,18.014),
 (-71.90,18.15),(-72.06,18.23),(-72.30,18.20),(-72.53,18.22),(-72.9,18.15),(-72.9,18.45),(-72.65,18.53),(-72.35,18.55),(-72.30,18.65),(-72.52,18.78),(-72.9,18.95),
 (-72.9,19.85),(-72.55,19.84),(-72.40,19.84),(-72.28,19.77),(-72.18,19.77),(-72.02,19.71),(-71.90,19.73),(-71.85,19.69),(-71.80,19.73)]
ISLAS = [[(-68.786,18.178),(-68.75,18.183),(-68.66,18.157),(-68.585,18.143),(-68.57,18.097),(-68.675,18.106),(-68.765,18.143)],[(-71.549,17.574),(-71.513,17.603),
 (-71.474,17.568),(-71.513,17.531),(-71.555,17.531)]]
LAGO = [(-71.729,18.551),(-71.654,18.543),(-71.534,18.488),(-71.501,18.459),(-71.513,18.419),(-71.609,18.399),(-71.714,18.451),(-71.819,18.499),(-71.825,18.522),
 (-71.741,18.502)]
RIOS = [[(-70.651,19.169),(-70.681,19.255),(-70.72,19.284),(-70.717,19.442),(-70.771,19.505),(-70.891,19.551),(-71.01,19.586),(-71.16,19.629),(-71.34,19.666),(-71.489,19.758),
 (-71.609,19.816),(-71.693,19.839)],[(-70.72,18.939),(-70.591,18.882),(-70.486,18.873),(-70.412,18.954),(-70.292,18.939),(-70.202,19.04),(-70.112,19.14),
 (-69.933,19.14),(-69.813,19.169),(-69.639,19.158)],[(-71.055,18.968),(-71.016,18.896),(-71.055,18.752),(-70.995,18.58),(-71.025,18.494),(-71.13,18.422),
 (-71.175,18.321),(-71.1,18.275)],[(-71.295,18.982),(-71.25,18.824),(-71.13,18.724),(-71.055,18.666)],[(-70.202,18.81),(-69.977,18.844),(-69.918,18.701),
 (-69.813,18.637),(-69.813,18.537),(-69.885,18.462)]]
# La frontera de hoy, a ojo sobre un mapa moderno. En 1844 estaba en disputa: el mapa lo dice.
FRONTERA = [(-71.759,19.71),(-71.744,19.638),(-71.699,19.534),(-71.687,19.448),(-71.705,19.37),(-71.795,19.327),(-71.735,19.264),(-71.63,19.224),(-71.633,19.155),(-71.714,19.063),
 (-71.804,19.005),(-71.885,18.948),(-71.789,18.942),(-71.735,18.89),(-71.729,18.796),(-71.753,18.709),(-71.813,18.629),(-71.923,18.643),(-72.004,18.623),
 (-71.894,18.508),(-71.909,18.451),(-71.804,18.384),(-71.699,18.33),(-71.783,18.172),(-71.738,18.077),(-71.738,18.014)]
# Sierras: (lon, lat, lon, lat, alto, ancho)
SIERRAS = [(-71.30,19.74,-70.85,19.66,.50,.10),(-70.85,19.66,-70.35,19.50,.5,.10),(-71.60,19.25,-71.10,19.12,.8,.19),(-71.10,19.12,-70.75,18.95,1,.22),(-70.75,18.95,-70.45,18.68,.85,.17),
 (-71.75,18.72,-71.25,18.62,.6,.07),(-71.65,18.28,-71.25,18.18,.65,.09),(-69.95,18.90,-69.15,18.88,.35,.08),(-69.50,19.27,-69.28,19.27,.25,.03),
 (-72.3,19.50,-71.75,19.22,.5,.13),(-72.35,18.95,-71.9,18.85,.5,.09),(-72.3,18.38,-71.85,18.33,.6,.08)]

def quebrada(pts, r, cerrada=True, veces=3, amp=.11):
    """Añade recodos entre los puntos, para que la costa no parezca recortada con tijeras."""
    for _ in range(veces):
        out = []
        for i in range(len(pts) - (not cerrada)):
            (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % len(pts)]
            d = r.gauss(0, amp)
            out += [(x0, y0), ((x0 + x1) / 2 - (y1 - y0) * d, (y0 + y1) / 2 + (x1 - x0) * d)]
        pts = out + ([] if cerrada else [pts[-1]])
    return pts
def base():
    r = random.Random(1844)
    tierra = [quebrada([P(*p) for p in c], r) for c in [COSTA] + ISLAS]
    return tierra, quebrada([P(*p) for p in LAGO], r), [quebrada([P(*p) for p in c], r, False, 3, .13) for c in RIOS]
TIERRA, AGUA, RIO = base()
RAYA = quebrada([P(*p) for p in FRONTERA], random.Random(9), False, 2, .07)

def mascara(w, h):
    k = 2; m = Image.new('L', (w * k, h * k)); d = ImageDraw.Draw(m); e = w * k / W
    for t in TIERRA: d.polygon([(x * e, y * e) for x, y in t], fill=255)
    d.polygon([(x * e, y * e) for x, y in AGUA], fill=0)
    return np.asarray(m.resize((w, h), Image.BOX)) / 255
def lejos(w, h):
    """Distancia a la costa, en píxeles de 1200×900."""
    if w > 600: return np.asarray(Image.fromarray(lejos(w // 2, h // 2).astype('f4')).resize((w, h), Image.BICUBIC))
    a, b = [], []
    for t in TIERRA + [AGUA]:
        t = np.array(t); a.append(t); b.append(np.roll(t, -1, 0))
    a, b = np.concatenate(a), np.concatenate(b); e = W / w
    X, Y = np.meshgrid((np.arange(w) + .5) * e, (np.arange(h) + .5) * e); d = np.full((h, w), 1e9)
    for (ax, ay), (bx, by) in zip(a, b):
        vx, vy = bx - ax, by - ay; t = np.clip(((X - ax) * vx + (Y - ay) * vy) / (vx * vx + vy * vy + 1e-9), 0, 1)
        d = np.minimum(d, (X - ax - t * vx) ** 2 + (Y - ay - t * vy) ** 2)
    return np.sqrt(d)
def ruido(w, h, celda, rng):
    g = rng.random((int(h / celda) + 3, int(w / celda) + 3)).astype('f4')
    i = Image.fromarray(g).resize((int(g.shape[1] * celda), int(g.shape[0] * celda)), Image.BICUBIC)
    return np.asarray(i)[:h, :w]
def mezcla(a, b, t): return a + (b - a) * t[..., None]
def col(s): return np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], float)

def cerros(r, paso, minimo=0):
    """Puntos donde dibujar un cerro, de atrás hacia delante."""
    out = []
    for lo0, la0, lo1, la1, alto, ancho in SIERRAS:
        n = max(3, int(math.hypot(lo1 - lo0, la1 - la0) * ancho * 1000 / paso))
        for _ in range(n * 6):
            t = r.random(); x, y = P(lo0 + (lo1 - lo0) * t, la0 + (la1 - la0) * t + r.uniform(-1, 1) * ancho * .75)
            if all(abs(x - a) > paso * .95 or abs(y - b) > paso * .55 for a, b, _ in out): out.append((x, y, alto * r.uniform(.8, 1.15)))
    return sorted(out, key=lambda c: c[1])

def papel():
    rng, r = np.random.default_rng(3), random.Random(3); m, d = mascara(W, H), lejos(W, H)
    mancha = .5 * ruido(W, H, 260, rng) + .3 * ruido(W, H, 90, rng) + .2 * ruido(W, H, 9, rng)
    a = mezcla(np.broadcast_to(col('#d9c08a'), (H, W, 3)), col('#f0dfb4'), mancha)
    a = mezcla(a, col('#f8ecca'), m * .6)                                       # la tierra, más clara
    o = Image.new('L', (W, H), 0); ImageDraw.Draw(o).polygon([(-50, -50), (RAYA[0][0], -50)] + RAYA + [(RAYA[-1][0], H + 50), (-50, H + 50)], fill=255)
    a = mezcla(a, col('#c3a56c'), m * np.asarray(o) / 255 * .5)                 # al otro lado de la frontera, un tono más oscuro
    a = mezcla(a, col('#4b7296'), (1 - m) * np.exp(-d / 26) * .5)               # aguada azul en la orilla
    for k, dd in enumerate((7, 15, 25, 37)):                                   # rayas del mar, como en los grabados
        a = mezcla(a, col('#5b3d22'), (1 - m) * np.clip(1.1 - abs(d + 2.5 * ruido(W, H, 30, rng) - dd), 0, 1) * (.5 - k * .1))
    S = 2; i = Image.fromarray(np.clip(a, 0, 255).astype('uint8')).resize((W * S, H * S), Image.BICUBIC); g = ImageDraw.Draw(i)
    tinta = (74, 48, 26)
    def linea(p, ancho, c=tinta): g.line([(x * S, y * S) for x, y in p], fill=c, width=round(ancho * S), joint='curve')
    for c in RIO: linea(c, 1.7, (78, 112, 146))
    for x, y, alto in cerros(r, 31):
        h, w = 15 + 21 * alto, 15 + 9 * alto; cima = x + r.uniform(-2, 2)
        izq = [(x - w, y), (x - w * .55, y - h * .42), (x - w * .25, y - h * .78), (cima, y - h)]
        der = [(cima, y - h), (x + w * .3, y - h * .68), (x + w * .6, y - h * .3), (x + w, y)]
        g.polygon([(p * S, q * S) for p, q in izq + der[1:]], fill=(240, 224, 184)); linea(izq, 1.3); linea(der, 1.9)
        for k in range(5):                                                     # sombra a la derecha, a rayas
            t = .12 + k * .17; sx = cima + (x + w - cima) * t; sy = y - h * (1 - t) ** 1.05
            linea([(sx, sy), (sx - w * .2, min(y, sy + h * (.5 - t * .25)))], .9)
    for t in TIERRA + [AGUA]: linea(t + t[:2], 2.4)
    lleva = 0.                                                      # la frontera: raya y punto
    for (x0, y0), (x1, y1) in zip(RAYA, RAYA[1:]):
        l = math.hypot(x1 - x0, y1 - y0); n = max(1, round(l))
        for k in range(n):
            v = (lleva + l * k / n) % 26; q = (x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n)
            if v < 14 or 18.5 < v < 21.5: g.ellipse([(q[0] - 1.9) * S, (q[1] - 1.9) * S, (q[0] + 1.9) * S, (q[1] + 1.9) * S], fill=(92, 38, 24))
        lleva += l
    cx, cy = P(-68.72, 19.78); R = 62                                          # rosa de los vientos
    for k in range(16):
        an, l = k * math.pi / 8 - math.pi / 2, R * (1 if k % 4 == 0 else .66 if k % 2 == 0 else .4); q = R * .13
        pun = (cx + math.cos(an) * l, cy + math.sin(an) * l)
        for lado, c in ((-1, (161, 31, 44) if k == 0 else tinta), (1, (246, 234, 204))):
            b = (cx + math.cos(an + lado * .39) * q * 1.5, cy + math.sin(an + lado * .39) * q * 1.5)
            g.polygon([(u * S, v * S) for u, v in ((cx, cy), b, pun)], fill=c, outline=tinta)
    g.ellipse([(cx - R * .5) * S, (cy - R * .5) * S, (cx + R * .5) * S, (cy + R * .5) * S], outline=tinta, width=2)
    a = np.asarray(i.resize((W, H), Image.LANCZOS)).astype(float)
    X, Y = np.meshgrid(np.linspace(-1, 1, W), np.linspace(-1, 1, H))
    a = mezcla(a, col('#7a5326'), np.clip((np.maximum(abs(X), abs(Y)) - .78) / .22, 0, 1) ** 2 * (.35 + .4 * ruido(W, H, 70, rng)))
    for x in (W // 3, 2 * W // 3): a[:, x - 3:x] *= .93; a[:, x:x + 3] = a[:, x:x + 3] * .8 + 51     # dobleces
    for y in (H // 2,): a[y - 3:y] *= .93; a[y:y + 3] = a[y:y + 3] * .8 + 51
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8')).convert('RGBA')

def pieza(img, caja=None, k=1.):
    """Una figura del juego, recortada y a la escala del mapa, con el borde duro del píxel."""
    i = Image.open(AQUI.parent / img).convert('RGBA'); i = i.crop(caja) if caja else i; i = i.crop(i.getbbox())
    if k != 1:
        i = i.resize((round(i.width * k), round(i.height * k)), Image.LANCZOS)
        i.putalpha(i.getchannel('A').point(lambda v: 255 if v > 120 else 0))
    return i
def mapa():
    """El papel con figuras de la batalla encima, como piezas puestas sobre el mapa."""
    i = papel(); r = random.Random(11); m, d = mascara(W, H), lejos(W, H)
    sombra = Image.new('L', (W, H), 0); g = ImageDraw.Draw(sombra); cosas = []
    def pon(p, x, y, sw=.42):
        g.ellipse([x - p.width * sw, y - p.width * .09, x + p.width * (sw + .1), y + p.width * .09], fill=130); cosas.append((y, x, p))
    E = 'edificios-1/edificios.png'; PL = 'campo-1/plantas.png'
    palma, arbol, mata = pieza(PL, (0, 0, 84, 124), .34), pieza(PL, (84, 0, 178, 124), .34), pieza(PL, (178, 0, 228, 124), .34)
    libres = [(*P(-70.70, 19.45), 125, 95), (*P(-69.90, 18.52), 95, 60), (*P(-69.12, 18.70), 165, 60), (*P(-72.08, 19.06), 80, 30)] + [(*P(*c), 66, 72) for c in ((-71.27, 18.81), (-70.60, 18.63), (-70.73, 18.45), (-70.53, 18.35))]
    monte = [(x, y, 24, 30) for x, y, _ in cerros(random.Random(3), 31)]; puestas = []
    for _ in range(6000):
        x, y = r.uniform(10, W - 10), r.uniform(40, H - 10)
        if m[int(y), int(x)] < .9 or d[int(y), int(x)] < 20: continue
        if any(abs(x - a) < u and abs(y - 15 - b) < v for a, b, u, v in libres + monte) or any(math.hypot(x - a, (y - b) * 1.4) < 84 for a, b in puestas): continue
        puestas.append((x, y)); pon(r.choice((palma, palma, arbol, mata)), x, y)
        if len(puestas) == 18: break
    cx, cy = P(-69.90, 18.52); pon(pieza(E, (155, 0, 312, 182), .3), cx - 18, cy + 4, .4); pon(pieza(E, (0, 0, 155, 182), .26), cx + 23, cy - 2, .4); pon(palma, cx + 46, cy + 1)
    i.paste(Image.new('RGBA', (W, H), (58, 36, 16, 255)), (0, 0), sombra.filter(ImageFilter.GaussianBlur(3)))
    for y, x, p in sorted(cosas, key=lambda c: c[0]): i.alpha_composite(p, (round(x - p.width / 2), round(y - p.height)))
    i.convert('RGB').save(AQUI / 'mapa.webp', quality=92)

def piedras():
    """Un montón de rocas, dibujado aquí: todavía no hay ninguna en el juego."""
    k = 4; i = Image.new('RGBA', (25, 20), (0, 0, 0, 0)); g = ImageDraw.Draw(i)
    for x, y, a, b in ((7, 13, 6, 5), (18, 13, 6, 5), (12, 7, 6, 5), (13, 15, 5, 4)):
        g.ellipse([x - a, y - b, x + a, y + b], fill='#8d8678', outline='#2b241c'); g.ellipse([x - a + 2, y - b + 1, x + 1, y - 1], fill='#b9b19f')
    return i.resize((25 * k // 2, 20 * k // 2), Image.NEAREST)
def piezas():
    """Las piezas de cada batalla: en color y, para las que faltan, solo en tinta."""
    S = lambda n, k=1.: pieza(n + '/south-west.png', None, k)
    f = pieza('edificios-1/edificios.png', (503, 0, 702, 182), .84); c = S('canon-1', .9); a, t = S('andullero-1'), S('tirador-1')
    w = Image.new('RGBA', (236, 112), (0, 0, 0, 0)); d = Image.new('L', w.size, 0); ImageDraw.Draw(d).ellipse([18, 82, 218, 108], fill=120)
    w.paste(Image.new('RGBA', w.size, (58, 36, 16, 255)), (0, 0), d.filter(ImageFilter.GaussianBlur(4)))
    for p, x, y in ((f, 118, 100), (c, 118, 74), (a, 30, 106), (t, 206, 104)): w.alpha_composite(p, (round(x - p.width / 2), y - p.height))
    w.save(AQUI / 'pieza-santiago.png', optimize=True)
    for n, p in (('azua', S('canon-1')), ('memiso', piedras()), ('carreras', t), ('santome', a)):
        v = np.asarray(p).astype(float); g = v[..., :3] @ [.3, .59, .11] / 255
        b = np.dstack([mezcla(np.broadcast_to(col('#4a301a'), v.shape[:2] + (3,)), col('#f0dfb4'), np.clip((g - .1) * 1.5, 0, 1)), v[..., 3]])
        Image.fromarray(b.astype('uint8')).save(AQUI / f'pieza-{n}.png', optimize=True)
    # Para la batalla ganada: la bandera de marzo de 1844 (docs/bandera-1844.md).
    i = Image.new('RGBA', (24, 30), (0, 0, 0, 0)); g = ImageDraw.Draw(i)
    g.rectangle((1, 1, 3, 29), fill='#2b1712'); g.line((2, 2, 2, 28), fill='#8a5a34'); g.rectangle((1, 0, 3, 2), fill='#d9a441')
    for x in range(18):
        y = 3 + (x > 4) + (x > 9) - (x > 14)
        g.line((4 + x, y - 1, 4 + x, y + 12), fill='#2b1712')
        if x == 17: continue
        g.line((4 + x, y, 4 + x, y + 11), fill='#f3ead4')
        if x not in (7, 8, 9): g.line((4 + x, y, 4 + x, y + 4), fill='#28509e'); g.line((4 + x, y + 7, 4 + x, y + 11), fill='#c22f30')
    i.resize((48, 60), Image.NEAREST).save(AQUI / 'bandera.png', optimize=True)

if __name__ == '__main__':
    mapa(); piezas()
