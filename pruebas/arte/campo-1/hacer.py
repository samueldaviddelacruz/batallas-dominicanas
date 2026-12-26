"""Dibuja el suelo y arregla las plantas de la prueba. Uso: python3 hacer.py (en esta carpeta)."""
import math, os, random
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))

# ---------- Plantas: salen de pixellab-original.png ----------
i = Image.open(os.path.join(AQUI, 'pixellab-original.png')).convert('RGBA')
NEGRO = (0, 0, 0, 255)
palma = i.crop((17, 20, 100, 136)); X, Y = 17, 20
def pon(x, y, c):
    if 0 <= x - X < palma.width and 0 <= y - Y < palma.height: palma.putpixel((x - X, y - Y), c)
# Fuera los cocos: la palma real no los lleva.
for y in range(58, 73):
    for x in range(53 if y < 64 else 50, 65 if y < 64 else 68): pon(x, y, (0, 0, 0, 0))
# Capitel verde y liso entre el tronco y las pencas.
for y in range(55, 77):
    a, b = (56, 61) if y < 63 or y > 74 else (55, 62)
    for x in range(a, b + 1):
        k = (x - a) / (b - a)
        pon(x, y, (151, 194, 57, 255) if .1 < k < .35 else (109, 166, 54, 255) if k < .7 else (68, 125, 56, 255))
    pon(a - 1, y, NEGRO); pon(b + 1, y, NEGRO)
for x in range(55, 63): pon(x, 76, (43, 78, 59, 255))
# Cogollo: la penca nueva, cerrada, que apunta al cielo.
for y in range(22, 50):
    n = 0 if y < 27 else 1
    for x in range(58 - n, 59 + n): pon(x, y, (151, 194, 57, 255) if x < 58 or n == 0 else (93, 154, 54, 255))
    pon(57 - n, y, NEGRO); pon(59 + n, y, NEGRO)
pon(58, 21, NEGRO)
# Tronco más liso: los anillos quedan apenas marcados.
liso = {(111, 108, 118, 255): (158, 155, 152, 255), (126, 123, 131, 255): (170, 167, 162, 255), (90, 86, 96, 255): (134, 130, 134, 255), (68, 63, 78, 255): (120, 116, 122, 255)}
for y in range(78 - Y, palma.height):
    for x in range(palma.width):
        c = palma.getpixel((x, y)); palma.putpixel((x, y), liso.get(c, c))
arbol = i.crop((106, 20, 198, 136))
corto = Image.new('RGBA', (92, 102)); corto.paste(arbol.crop((0, 0, 92, 78)), (0, 0)); corto.paste(arbol.crop((0, 92, 92, 116)), (0, 78))
def suelta(img): # la sombra gris pasa a ser transparente
    for y in range(img.height):
        for x in range(img.width):
            if img.getpixel((x, y)) == (132, 115, 112, 255): img.putpixel((x, y), (20, 30, 20, 80))
    return img
def apaga(img): # hierba seca menos chillona
    for y in range(img.height):
        for x in range(img.width):
            c = img.getpixel((x, y))
            if c[3] == 255 and sum(c[:3]) > 90: img.putpixel((x, y), tuple(round(a * .68 + b * .32) for a, b in zip(c[:3], (134, 150, 74))) + (255,))
    return img
piezas = [(palma, 41, 14), (corto, 45, 24), (suelta(i.crop((200, 94, 248, 137))), 24, 0), (apaga(suelta(i.crop((263, 90, 300, 137)))), 18, 0)]
hoja = Image.new('RGBA', (270, 124)); x0 = 0
for img, eje, sombra in piezas:
    capa = Image.new('RGBA', (img.width, 124)); base = 117
    for y in range(124):
        for x in range(img.width):
            if sombra and ((x - eje) / sombra) ** 2 + ((y - base) / (sombra * .28)) ** 2 < 1: capa.putpixel((x, y), (20, 30, 20, 80))
    capa.alpha_composite(img, (0, 118 - img.getbbox()[3])); hoja.paste(capa, (x0, 0)); print('planta', x0, img.width, eje); x0 += img.width + 2
hoja.save(os.path.join(AQUI, 'plantas.png'))

# ---------- Suelo: casillas de 64x32 ----------
rnd = random.Random(1844)
red = [[rnd.random() for _ in range(16)] for _ in range(16)]
def ruido(u, v, f): # se repite cada 4 casillas; f = 1, 2 o 4 celdas por casilla
    n = 4 * f; a, b = u * f, v * f; i, j = math.floor(a), math.floor(b); s = lambda t: t * t * (3 - 2 * t); p, q = s(a - i), s(b - j)
    r = lambda k, l: red[k % n][l % n]
    return (r(i, j) * (1 - p) + r(i + 1, j) * p) * (1 - q) + (r(i, j + 1) * (1 - p) + r(i + 1, j + 1) * p) * q
HIERBA = [(118, 152, 66), (134, 168, 74), (148, 181, 84)]; BRIZNA = [(93, 128, 56), (168, 198, 98)]; SECA = (196, 181, 104)
TIERRA = [(178, 144, 90), (194, 160, 102), (207, 175, 117)]; ORILLA = (147, 113, 70)
def rombo(px, py, borde=1.045): return abs(px + .5 - 32) / 32 + abs(py + .5 - 16) / 16 <= borde
def uv(px, py): a, b = (px + .5 - 32) / 32, (py + .5) / 16; return (a + b) / 2, (b - a) / 2
def verde(i, j, u, v):
    n = ruido(i + u, j + v, 1) * .65 + ruido(i + u, j + v, 4) * .35
    return HIERBA[0 if n < .36 else 2 if n > .64 else 1]
def dentro(px, py): return abs(px - 31.5) / 32 + abs(py - 15.5) / 16 < .8
def matas(t, r, n, sirve):
    for _ in range(n):
        for _ in range(40):
            x, y = r.randrange(6, 56), r.randrange(4, 28)
            if dentro(x, y) and dentro(x + 4, y) and sirve(x + 2, y): break
        else: continue
        c = SECA if r.random() < .16 else BRIZNA[1]
        for dx, dy, k in [(0, -1, 0), (1, 0, 0), (2, -2, 1), (2, -1, 1), (2, 0, 0), (3, 0, 0), (4, -1, 0)][:r.choice((5, 7))]: t.putpixel((x + dx, y + dy), c if k else BRIZNA[0])
def casilla(i, j, mascara=None, semilla=0):
    r = random.Random(f'{i},{j},{mascara},{semilla}'); t = Image.new('RGBA', (64, 32)); pasto = set()
    ondas = [(r.uniform(.03, .09), r.choice((2, 3)), r.uniform(0, 6)) for _ in range(4)]
    for py in range(32):
        for px in range(64):
            if not rombo(px, py): continue
            u, v = uv(px, py); c = verde(i, j, u, v); d = 9
            if mascara is not None:
                for k, (e, l) in enumerate([(v, u), (1 - u, v), (1 - v, u), (u, v)]):
                    if mascara >> k & 1: a, f, h = ondas[k]; d = min(d, e - .13 - a * math.sin(math.pi * max(0, min(1, l))) * (1 + math.sin(l * f * 6 + h)) / 1.2 - r.uniform(0, .025))
                if d > 0:
                    n = ruido(i + u, j + v, 2) * .6 + ruido(i + u, j + v, 4) * .4
                    c = ORILLA if d < .035 else TIERRA[0 if n < .33 else 2 if n > .66 else 1]
                else: pasto.add((px, py))
            t.putpixel((px, py), c + (255,))
    if mascara is None: matas(t, r, 8, lambda x, y: True)
    else:
        matas(t, r, 3, lambda x, y: all((x + k, y - l) in pasto for k in (-2, 2) for l in (0, 2)))
        for _ in range(4): # piedritas
            x, y = r.randrange(16, 46), r.randrange(9, 22)
            if all((x + k, y + l) not in pasto for k in range(3) for l in range(2)): t.putpixel((x, y), (226, 204, 156, 255)); t.putpixel((x + 1, y), (214, 188, 138, 255)); t.putpixel((x, y + 1), ORILLA + (255,)); t.putpixel((x + 1, y + 1), ORILLA + (255,))
    return t
# Filas 0-3: hierba. Filas 4-7: camino; la columna dice qué lados dan a la hierba (1 norte, 2 este, 4 sur, 8 oeste).
suelo = Image.new('RGBA', (64 * 16, 32 * 8 + 104 * 2))
for f in range(4):
    for c in range(4):
        for k in range(4): suelo.paste(casilla(c, f, semilla=k), ((c + 4 * k) * 64, f * 32))
    for m in range(16): suelo.paste(casilla(f, f, m, f), (m * 64, (4 + f) * 32))
# Paredes: 32 de ancho, 24 px por nivel. Fila 0 mira al suroeste (con luz), fila 1 al sureste. Columnas 0-7 con hierba, 8-15 de camino.
ESTRATOS = [(0, 5, (112, 77, 48)), (5, 13, (150, 107, 68)), (13, 15, (120, 83, 52)), (15, 24, (138, 97, 61))]
for lado in (0, 1):
    for k in range(16):
        r = random.Random(f'pared{lado}{k}'); luz = 1 if lado == 0 else .7; p = Image.new('RGBA', (32, 104))
        onda = [round(math.sin(x / 5 + k) * .9) for x in range(32)]
        piedras = [(r.randrange(3, 27), r.randrange(12, 82), r.choice((2, 3))) for _ in range(6)]
        for x in range(32):
            alto = x // 2 if lado == 0 else 15 - x // 2
            for t in range(86):
                q = (t + onda[x]) % 24 if t > 4 else 2; c = next(e[2] for e in ESTRATOS if e[0] <= q < e[1])
                if t >= 24 and q < 5: c = (124, 86, 54)
                if r.random() < .05: c = (164, 120, 78)
                elif r.random() < .05: c = (108, 74, 46)
                for a, b, n in piedras:
                    d = ((x - a) / (n + .6)) ** 2 + ((t - b) / n) ** 2
                    if d < 1: c = (178, 164, 142) if t < b else (142, 128, 110)
                    elif d < 1.9 and t > b: c = (92, 63, 40)
                p.putpixel((x, alto + t), tuple(round(z * luz) for z in c) + (255,))
        if k < 8: # la hierba cuelga por el borde
            x = 0
            while x < 32:
                largo, ancho = r.choice((1, 2, 2, 3, 4, 6)), r.choice((1, 1, 2, 3))
                for a in range(x, min(32, x + ancho)):
                    alto = a // 2 if lado == 0 else 15 - a // 2
                    for t in range(largo): p.putpixel((a, alto + t), tuple(round(z * (1 if lado == 0 else .84)) for z in (HIERBA[1] if t < largo - 1 else BRIZNA[0])) + (255,))
                x += ancho
        suelo.paste(p, (k * 32, 256 + lado * 104))
suelo.save(os.path.join(AQUI, 'suelo.png'))
