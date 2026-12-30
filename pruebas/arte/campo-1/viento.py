"""Mece las plantas de plantas.png con el viento: viento.png, 12 cuadros que se repiten, uno por fila. Uso: python3 viento.py (después de hacer.py)."""
import math, os
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); N = 12
p = Image.open(os.path.join(AQUI, 'plantas.png')).convert('RGBA'); H = 124
# Izquierda, ancho, eje, altura (y) por debajo de la cual nada se mueve, cuánto se ladea la copa y cuánto suben y bajan las puntas.
PLANTAS = [(0, 83, 41, 100, 1.6, 2.3), (85, 92, 45, 84, 1.5, 1.1), (179, 48, 24, 112, 1.6, .8), (229, 37, 18, 113, 2.6, .6)]
def sombra(c): return 0 < c[3] < 255
o = Image.new('RGBA', (p.width, H * N))
for f in range(N):
    t = 2 * math.pi * f / N
    for x0, w, eje, pie, ladeo, punta in PLANTAS:
        cima = next(y for y in range(H) if any(p.getpixel((x0 + x, y))[3] for x in range(w)))
        capa = Image.new('RGBA', (w, H))
        for y in range(H):
            for x in range(w):
                c = p.getpixel((x0 + x, y))
                if sombra(c): capa.putpixel((x, y), c)
        for y in range(H):
            k = max(0, (pie - y) / (pie - cima)) ** 1.5
            for x in range(w):
                # Las puntas van con retraso: la onda llega después a lo que está lejos del tronco.
                lejos = min(1, abs(x - eje) / (w / 2)); s = math.sin(t - lejos * 1.3)
                dx = round(ladeo * k * (.55 + .45 * lejos) * math.sin(t - y * .012)); dy = round(punta * lejos ** 1.5 * min(1, k * 2.2) * s * (1 if x > eje else -.8))
                a, b = x - dx, y - dy
                if 0 <= a < w and 0 <= b < H:
                    c = p.getpixel((x0 + a, b))
                    if c[3] == 255: capa.putpixel((x, y), c)
        o.paste(capa, (x0, f * H))
o.save(os.path.join(AQUI, 'viento.png')); print(o.size)
