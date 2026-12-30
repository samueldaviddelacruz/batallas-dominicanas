"""Junta el cañón, el artillero y Toño en tira.png (8 vistas de 124 x 104). Uso: python3 pruebas/arte/canon-1/hacer.py"""
import colorsys
from pathlib import Path
from PIL import Image

ARTE = Path(__file__).parent.parent
VISTAS = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west']
W, H, CX, CY = 124, 104, 62, 78  # CX, CY: centro de la casilla
# Por vista: pies del artillero y de Toño, contados desde el centro de la casilla, y punto del cañón que va en ese centro.
SITIO = {
    'south': ((-34, -6), (33, -4), (42, 60)), 'north': ((33, -6), (-33, -4), (42, 62)),
    'east': ((-28, -14), (12, -20), (43, 58)), 'west': ((28, -14), (-12, -20), (43, 58)),
    'south-east': ((-29, 1), (20, -6), (42, 60)), 'south-west': ((29, 1), (-20, -6), (43, 60)),
    'north-east': ((-34, -3), (-6, -16), (40, 62)), 'north-west': ((34, -3), (6, -16), (45, 62)),
}


def otra(im, quien):
    """Los mismos dibujos con otra ropa, para los cañones que no son el de López: Toño solo hay uno."""
    im = im.copy(); P = im.load(); tela = {}
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = P[x, y]
            if not a: continue
            h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255); h *= 360
            if quien == 'tono':
                if 33 <= h <= 46 and l > .38 and (s < .5 or l > .75): tela[x, y] = l
            elif (h < 8 or h > 335) and s > .35 and r > 80: # pañuelo rojo: ahora ocre
                P[x, y] = tuple(min(255, round(v * (.3 + 1.6 * l))) for v in (214, 164, 72)) + (a,)
    # Manchas de color crudo: la mayor de las claras es la camisa; la esponja es otra, y el pantalón es más oscuro.
    manchas, faltan = [], set(tela)
    while faltan:
        cola = [faltan.pop()]; m = []
        while cola:
            c = cola.pop(); m.append(c)
            for o in [(c[0] + i, c[1] + j) for i in (-1, 0, 1) for j in (-1, 0, 1)]:
                if o in faltan: faltan.remove(o); cola.append(o)
        if sum(sum(P[c][:3]) for c in m) / len(m) / 3 > 160: manchas.append(m)
    if manchas:
        camisa = max(manchas, key=len); xs, ys = zip(*camisa)
        for m in manchas: # y las mangas sueltas, pegadas a ella
            if m is camisa or len(m) < 35 and all(min(xs) - 4 <= x <= max(xs) + 8 and min(ys) - 2 <= y <= max(ys) + 4 for x, y in m):
                for c in m: P[c] = tuple(round(v * (.35 + .7 * tela[c])) for v in (118, 146, 178)) + (255,)
    return im


def vista(d):
    def abre(c): return Image.open(ARTE / c / f'{d}.png').convert('RGBA')
    a, t, c = SITIO[d]
    piezas = [(0, abre('canon-1'), -c[0], -c[1])]
    for (x, y), carpeta, medio in ((a, 'artillero-1', 32), (t, 'tono-1', 30)):
        im = abre(carpeta)
        piezas.append((y, im, x - medio, y - (im.getbbox()[3] - 2) + 1))
    o = Image.new('RGBA', (W, H))
    for _, im, x, y in sorted(piezas, key=lambda p: p[0]):  # primero lo más lejano
        o.alpha_composite(im, (CX + x, CY + y))
    return o


if __name__ == '__main__':
    tira = Image.new('RGBA', (W * 8, H))
    for k, d in enumerate(VISTAS):
        tira.paste(vista(d), (k * W, 0))
    tira.save(ARTE / 'canon-1' / 'tira.png')
