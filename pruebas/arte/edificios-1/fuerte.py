"""Arma el fuerte del juego para casillas de 96 x 48, con las texturas del que está en edificios.png. Uso: python3 fuerte.py
Sale fuerte-96.png: las murallas del fondo, las de delante y, aparte, la de delante a la izquierda de la salida. El suelo son casillas de camino."""
import os, random
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); T = 96; M, Q = T // 2, T // 4; ALTO = 23; W, H = T * 3, M * 3 + ALTO + 3
viejo = Image.open(os.path.join(AQUI, 'edificios.png')).convert('RGBA').crop((1248, 0, 1446, 112)); rnd = random.Random(1844)
def suroeste(k, h): x = 29 + k % 62; return viejo.getpixel((x, round(14 + ((x - 99) / 32 + 5.64) * 16) - h)) # cara de estacas, h píxeles sobre el suelo
def sureste(k, h): x = 148 + k % 28; return viejo.getpixel((x, round(14 + (5.64 - (x - 99) / 32) * 16) - h))
def P(u, v): return T * 1.5 + (u - v) * M, ALTO + 2 + (u + v) * Q
TIERRA, CLARA, HONDA = (160, 128, 88, 255), (190, 152, 104, 255), (146, 114, 76, 255)
def muro(o, u0, u1, v0, v1, luz=1):
    for y in range(H):
        for x in range(W):
            for h in (ALTO, None): # primero la tapa, luego las dos caras
                if h is not None:
                    a, b = (x + .5 - T * 1.5) / M, (y + .5 + h - ALTO - 2) / Q; u, v = (a + b) / 2, (b - a) / 2
                    if u0 <= u < u1 and v0 <= v < v1:
                        r = random.Random(f'{x // 3},{y // 2}').random(); o.putpixel((x, y), CLARA if r < .05 else HONDA if r > .93 else TIERRA); break
                else:
                    u = (x + .5 - T * 1.5) / M + v1; z = ALTO + 2 + (u + v1) * Q - y - .5
                    if u0 <= u < u1 and 0 <= z < ALTO: c = suroeste(x, int(z)); o.putpixel((x, y), tuple(round(k * luz) for k in c[:3]) + (255,)); break
                    v = u1 - (x + .5 - T * 1.5) / M; z = ALTO + 2 + (u1 + v) * Q - y - .5
                    if v0 <= v < v1 and 0 <= z < ALTO: c = sureste(x, int(z)); o.putpixel((x, y), tuple(round(k * luz) for k in c[:3]) + (255,))
def contorno(o):
    a = o.copy()
    for y in range(H):
        for x in range(W):
            if a.getpixel((x, y))[3] and any(not (0 <= x + i < W and 0 <= y + j < H) or not a.getpixel((x + i, y + j))[3] for i, j in ((1, 0), (-1, 0), (0, -1), (0, 1))): o.putpixel((x, y), (20, 12, 8, 255))
    return o
E0, E1, G = .14, 2.86, .32; hoja = Image.new('RGBA', (W * 3, H)) # borde y grueso; las entradas, de 1.06 a 1.94
for n, muros in enumerate([
    [(E0, E0 + G, E0, 1.06, .85), (E0, E1, E0, E0 + G, .85), (E0, E0 + G, 1.94, E1, .85)],
    [(E1 - G, E1, E0, 1.06, 1), (E0, E1, E1 - G, E1, 1)],
    [(E1 - G, E1, 1.94, E1, 1)]]):
    o = Image.new('RGBA', (W, H))
    for m in muros: muro(o, *m)
    hoja.paste(contorno(o), (W * n, 0))
hoja.save(os.path.join(AQUI, 'fuerte-96.png')); print(hoja.size, 'pie', P(3, 3))
