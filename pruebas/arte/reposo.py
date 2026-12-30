"""Arma el reposo de cada unidad en su reposo.png: 8 cuadros por fila; filas sureste, suroeste, noroeste, noreste.
Uso: python3 -I reposo.py CARPETA, con and, inf, gren, tir, art, tono y cav (.zip) bajados de PixelLab."""
import io, os, sys, zipfile
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(AQUI, 'canon-1'))
from hacer import SITIO, otra  # noqa: E402
from mover import brasa  # noqa: E402
LADOS = ['south-east', 'south-west', 'north-west', 'north-east']; Z = sys.argv[1]
def clip(archivo, d, nombre='Reposo'):
    with zipfile.ZipFile(os.path.join(Z, archivo + '.zip')) as z:
        f = [n for n in sorted(z.namelist()) if f'animations/{nombre}' in n and f'/{d}/' in n and n.endswith('.png')]
        assert len(f) in (8, 9), (archivo, d, len(f)); return [Image.open(io.BytesIO(z.read(n))).convert('RGBA') for n in f[:8]]
def fija(carpeta, d): return Image.open(os.path.join(AQUI, carpeta, d + '.png')).convert('RGBA')
def celda(im, n): # al centro, en un cuadro de n
    m = (im.width - n) // 2; o = im.crop((m, m, m + n, m + n)); assert sum(1 for a in im.getchannel('A').getdata() if a) == sum(1 for a in o.getchannel('A').getdata() if a); return o
def guarda(carpeta, filas, nombre='reposo.png'):
    w, h = filas[0][0].size; o = Image.new('RGBA', (w * 8, h * len(filas)))
    for r, f in enumerate(filas):
        for c, i in enumerate(f): o.paste(i, (c * w, r * h))
    o.save(os.path.join(AQUI, carpeta, nombre))
for n, carpeta in (('and', 'andullero-1'), ('inf', 'infante-1'), ('gren', 'granadero-1'), ('tir', 'tirador-1')):
    guarda(carpeta, [[celda(i, 84) for i in clip(n, d)] for d in LADOS])
guarda('caballeria-1', [clip('cav', d, 'The_horse_stands_still') for d in LADOS])
# Cañón: solo respiran los hombres, cada uno a su ritmo. Mismos cuadros de 176 x 136 y mismos puestos que mover.py.
W, H, CX, CY = 176, 136, 88, 92; filas, filas2, solo = [], [], []
for d in LADOS:
    pa, pt, pc = SITIO[d]; a, t, fila = [brasa(i, n) for n, i in enumerate(clip('art', d))], clip('tono', d), []
    fila2 = []
    if d == 'south-west': t[2] = t[1]  # en ese cuadro el sombrero sale roto
    if d == 'south-east': t[5] = t[4]  # y en este, la esponja
    for k in range(8):
        piezas = [(0, fija('canon-1', d), -pc[0], -pc[1])]
        for (x, y), n, im, medio in ((pa, 'artillero-1', a[k], 32), (pt, 'tono-1', t[(k + 3) % 8], 30)):
            s = fija(n, d); m = (im.width - s.width) // 2; piezas.append((y, im, x - medio - m, y - (s.getbbox()[3] - 2) + 1 - m))
        if d == 'south-east':  # López solo, mientras Toño aún no llega
            o = Image.new('RGBA', (W, H))
            for _, im, x, y in sorted(piezas[:2], key=lambda p: p[0]): o.alpha_composite(im, (CX + x, CY + y))
            solo.append(o)
        for destino, viste in ((fila, lambda im, q: im), (fila2, lambda im, q: otra(im, q) if q else im)):
            o = Image.new('RGBA', (W, H))
            for _, im, x, y in sorted(piezas, key=lambda p: p[0]):
                o.alpha_composite(viste(im, 'arti' if im is a[k] else 'tono' if im is t[(k + 3) % 8] else None), (CX + x, CY + y))
            destino.append(o)
    filas.append(fila); filas2.append(fila2)
guarda('canon-1', filas)
guarda('canon-1', filas2, 'reposo-2.png')  # la escuadra de los otros dos cañones
guarda('canon-1', [solo], 'reposo-solo.png')
