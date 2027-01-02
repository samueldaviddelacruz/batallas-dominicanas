"""Arma iconos.png: 9 iconos de 32 x 32 en fila: acercar, alejar, ver todo, desde arriba, diagonal, fichas, sonido, sin sonido, volver.
La lupa, el mapa, los papeles y la corneta son de PixelLab; los signos, los dos tableros y la flecha se dibujan aquí. Uso: python3 hacer.py"""
import os
from PIL import Image, ImageDraw
AQUI = os.path.dirname(os.path.abspath(__file__))
abre = lambda n: Image.open(os.path.join(AQUI, n + '.png')).convert('RGBA')
NEGRO, TINTA, ROJO = '#000000', '#7a1c26', '#c8202f'
VERDE, CLARO, CAMINO, TIERRA = '#8fae55', '#a3c066', '#c8a76a', '#7c5b3a'

def lupa(mas):
    i = abre('lupa'); d = ImageDraw.Draw(i)
    d.rectangle((8, 11, 15, 12), fill=TINTA)
    if mas: d.rectangle((11, 8, 12, 15), fill=TINTA)
    return i
def color(x, y): return CAMINO if x == 1 else CLARO if (x + y) % 2 else VERDE
def arriba():
    i = Image.new('RGBA', (32, 32)); d = ImageDraw.Draw(i); d.rectangle((2, 2, 29, 29), fill=NEGRO)
    for x in range(3):
        for y in range(3): d.rectangle((4 + x * 8 + x // 3, 4 + y * 8, 11 + x * 8 - (x < 2), 11 + y * 8 - (y < 2)), fill=color(x, y))
    return i
def diagonal():
    # tres por tres rombos de 10 x 5 con el canto de tierra
    i = Image.new('RGBA', (32, 32)); p = i.load(); c = lambda h: tuple(int(h[k:k + 2], 16) for k in (1, 3, 5)) + (255,)
    for X in range(32):
        for Y in range(32):
            a, b = (X + .5 - 16) / 5, (Y + .5 - 6) / 2.5
            u, v = (b + a) / 2, (b - a) / 2
            if 0 <= u < 3 and 0 <= v < 3: p[X, Y] = c(color(int(u), int(v)))
    for X in range(32):
        ys = [Y for Y in range(32) if p[X, Y][3]]
        if ys:
            for k in range(1, 5): p[X, max(ys) + k] = c(TIERRA)
    lleno = {(x, y) for x in range(32) for y in range(32) if p[x, y][3]}
    for x, y in lleno:
        for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if q not in lleno and 0 <= q[0] < 32 and 0 <= q[1] < 32: p[q] = (0, 0, 0, 255)
    return i
def mudo():
    i = abre('corneta'); g = i.convert('LA').convert('RGBA'); g = Image.blend(i, g, .75); g.putalpha(i.getchannel('A')); d = ImageDraw.Draw(g)
    for k in range(26):
        d.rectangle((2 + k, 2 + k, 6 + k, 3 + k), fill=NEGRO)
    for k in range(26):
        d.rectangle((3 + k, 2 + k, 5 + k, 3 + k), fill=ROJO)
    return g
def volver():
    # flecha que da la vuelta hacia la izquierda, con borde negro y una luz arriba
    i = Image.new('RGBA', (32, 32)); p = i.load()
    def dentro(x, y):
        punta = 3 <= x <= 12 and abs(y + .5 - 11.5) <= x - 2.5
        recta = 12 < x <= 19 and (9 <= y <= 13 or 21 <= y <= 25)
        vuelta = x > 19 and 3.5 ** 2 <= (x - 19.5) ** 2 + (y + .5 - 17.5) ** 2 <= 8.3 ** 2
        return punta or recta or vuelta
    lleno = {(x, y) for x in range(32) for y in range(32) if dentro(x, y)}
    for x, y in lleno:
        for q in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if q not in lleno: p[q] = (0, 0, 0, 255)
    for x, y in lleno: p[x, y] = (200, 32, 47, 255) if (x, y - 1) not in lleno or (x, y - 2) not in lleno else (122, 28, 38, 255)
    return i
o = Image.new('RGBA', (32 * 9, 32))
for k, i in enumerate((lupa(True), lupa(False), abre('mapa'), arriba(), diagonal(), abre('fichas'), abre('corneta'), mudo(), volver())): o.alpha_composite(i, (k * 32, 0))
o.save(os.path.join(AQUI, 'iconos.png'))
