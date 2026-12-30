"""Dibuja el río (16 cuadros que se repiten), el vado y el fondo del foso. Uso: python3 hacer.py [ANCHO], 64 o 96"""
import math, os, random, sys
T = int(sys.argv[1]) if len(sys.argv) > 1 else 64; M, Q = T // 2, T // 4
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); rnd = random.Random(1844); CUADROS = 16
def malla(n, m): return [[rnd.random() for _ in range(n)] for _ in range(m)]
def ruido(red, a, b): # se repite al llegar al borde de la malla
    m, n = len(red), len(red[0]); i, j = math.floor(a), math.floor(b); s = lambda t: t * t * (3 - 2 * t); p, q = s(a - i), s(b - j)
    r = lambda k, l: red[l % m][k % n]
    return (r(i, j) * (1 - p) + r(i + 1, j) * p) * (1 - q) + (r(i, j + 1) * (1 - p) + r(i + 1, j + 1) * p) * q
def rombo(px, py): return abs(px + .5 - M) / M + abs(py + .5 - Q) / Q <= 1.045
def uv(px, py): a, b = (px + .5 - M) / M, (py + .5) / Q; return (a + b) / 2, (b - a) / 2
HONDA, AGUA, CLARA, BRILLO, ESPUMA = (56, 104, 100), (68, 120, 112), (84, 137, 124), (124, 170, 148), (208, 224, 204)
LARGA, FINA = malla(2, 16), malla(6, 36) # vetas estiradas en el sentido de la corriente (x)
ROCAS = [(.62, .35, 5), (1.45, 1.55, 6), (1.72, 1.3, 3)] # en las 2 x 2 casillas que se repiten: dónde y tamaño
def agua(i, j, f):
    t = Image.new('RGBA', (T, M)); d = f * 2 / CUADROS
    for py in range(M):
        for px in range(T):
            if not rombo(px, py): continue
            u, v = uv(px, py); U, V = i + u, j + v; onda = .035 * math.sin(math.pi * V * 2 + math.pi * (U - d))
            a = ruido(LARGA, (U - d) * 1, (V + onda) * 8); b = ruido(FINA, (U - d) * 3, (V + onda) * 18); n = a * .5 + b * .5
            t.putpixel((px, py), (HONDA if n < .36 else AGUA if n < .56 else CLARA if n < .73 else BRILLO if n < .83 else ESPUMA) + (255,))
    for U, V, r in ROCAS: # piedras quietas, con espuma que cambia a su alrededor
        x, y = round(M + (U - i - V + j) * M), round((U - i + V - j) * Q)
        if not (0 <= U - i < 1 and 0 <= V - j < 1): continue
        for py in range(y - r - 2, y + r + 2):
            for px in range(x - r - 5, x + r + 9):
                if not (0 <= px < T and 0 <= py < M and rombo(px, py)): continue
                e = ((px - x) / r) ** 2 + ((py - y) / (r * .72)) ** 2
                if e < 1 and py < y + r * .5: c = (170, 166, 150) if px - x + (py - y) * 2 < -r * .4 else (128, 124, 114) if py < y + r * .15 else (88, 86, 84)
                elif e < 1.7 and py >= y - r * .3 and (px + py + f // 2) % 5: c = ESPUMA
                elif py in (y, y + 2) and x + r < px < x + r + 4 + (f // 2 + py) % 4: c = BRILLO # estela, río abajo
                else: continue
                t.putpixel((px, py), c + (255,))
    return t
hoja = Image.new('RGBA', (T * 16, M * 5))
for f in range(CUADROS):
    for j in (0, 1):
        for i in (0, 1): hoja.paste(agua(i, j, f), (f * T, (i + 2 * j) * M))
# Fila 4: 0-3 fondo del foso, 4-7 cascajo del vado (se pone encima del agua).
TIERRA = [(112, 78, 48), (128, 91, 57), (143, 104, 67)]; MANCHA = malla(16, 16)
for k in range(4):
    r = random.Random(f'foso{k}'); t = Image.new('RGBA', (T, M)); v2 = Image.new('RGBA', (T, M))
    for py in range(M):
        for px in range(T):
            if not rombo(px, py): continue
            u, v = uv(px, py); n = ruido(MANCHA, (k + u) * 4, v * 4)
            t.putpixel((px, py), TIERRA[0 if n < .36 else 2 if n > .66 else 1] + (255,))
            if n + r.uniform(-.12, .12) > .5: v2.putpixel((px, py), (188, 168, 122, 96))
    for img, col in ((t, [(164, 124, 82), (92, 62, 38)]), (v2, [(196, 186, 160), (112, 110, 98)])):
        for _ in range(9 * T * T // 4096):
            x, y = r.randrange(14, T - 16), r.randrange(6, M - 7)
            if abs(x - M) / M + abs(y - Q) / Q < .8:
                for a in range(r.choice((2, 3))): img.putpixel((x + a, y), col[0] + (255,)); img.putpixel((x + a, y + 1), col[1] + (255,))
    hoja.paste(t, (k * T, M * 4)); hoja.paste(v2, ((4 + k) * T, M * 4))
hoja.save(os.path.join(AQUI, 'agua.png' if T == 64 else f'agua-{T}.png')); print(hoja.size)
