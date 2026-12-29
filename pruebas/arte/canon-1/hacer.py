"""Junta el cañón, el artillero y Toño en tira.png (8 vistas de 124 x 104). Uso: python3 pruebas/arte/canon-1/hacer.py"""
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
