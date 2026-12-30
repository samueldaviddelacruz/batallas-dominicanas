"""Junta los movimientos del cañón, el artillero y Toño en moviendo.png (cuadros de 176 x 136).
moviendo-2.png es lo mismo con la otra escuadra, para los cañones que no son el de López.

Uso: python3 -I mover.py CARPETA, donde CARPETA tiene canon.zip, art.zip y tono.zip, bajados de PixelLab.
Filas, en orden sureste, suroeste, noroeste, noreste: 0 caminar (8), 4 disparo (23), 8 caída (9); 12 victoria (9, solo sureste);
13 y 14, lo que va por encima de las casillas de delante en los disparos al sureste y al suroeste: el humo y Toño ante la boca;
15 a 18, final corto del disparo si hay alguien justo delante: columnas 0 a 4 la escuadra, 5 a 9 su humo (solo sureste y suroeste).
"""
import io
import math
import random
import sys
import zipfile
from pathlib import Path
from PIL import Image

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
from hacer import ARTE, SITIO, otra  # noqa: E402

LADOS = ['south-east', 'south-west', 'north-west', 'north-east']
W, H, CX, CY = 176, 136, 88, 92  # CX, CY: centro de la casilla
HACIA = {'south-east': (1, .5), 'south-west': (-1, .5), 'north-west': (-1, -.5), 'north-east': (1, -.5)}
BOCA = {'south-east': (73, 45), 'south-west': (12, 45), 'north-west': (18, 18), 'north-east': (67, 18)}  # en la imagen del cañón
OIDO = {'south-east': (35, 29), 'south-west': (50, 29), 'north-west': (49, 33), 'north-east': (38, 33)}  # donde prende la mecha
OPUESTO = {'south-east': 'north-west', 'south-west': 'north-east', 'north-west': 'south-east', 'north-east': 'south-west'}
# Disparo, cuadro a cuadro: artillero, Toño, retroceso en píxeles. Toño está en su puesto (None), va hacia la boca o vuelve
# ('va' o 'viene', parte del camino) o limpia (movimiento y cuadro), sin mover los pies.
DISPARO = [(0, None, 0), (1, None, 0), (2, None, 0), (3, None, 0), (4, None, 0), (5, None, 5), (6, None, 11), (6, None, 14), (7, None, 14),
           (0, ('va', .4), 14), (0, ('va', .85), 14), (0, ('Cargar', 2), 14),
           (0, ('Empujar', 2), 14), (0, ('Empujar', 4), 14), (0, ('Empujar', 5), 14), (0, ('Empujar', 7), 14),
           (0, ('Empujar', 2), 14), (0, ('Empujar', 5), 14), (0, ('Empujar', 7), 14), (0, ('Cargar', 7), 14),
           (0, ('viene', .7), 10), (0, ('viene', .3), 5), (0, None, 0)]
CORTO = (12, 9, 6, 3, 0)  # retroceso en el final corto: Toño no sale de su puesto
HONDO = 11  # píxeles que entra la esponja: más, y también entrarían las manos
FUEGO = 5  # cuadro en que sale el tiro


def clips(archivo):
    g = {}
    with zipfile.ZipFile(archivo) as z:
        for n in sorted(z.namelist()):
            if '/animations/' in '/' + n and n.endswith('.png'):
                p = n.split('/')
                g.setdefault((p[-3], p[-2]), []).append(Image.open(io.BytesIO(z.read(n))).convert('RGBA'))
    return g


def es_fuego(p):
    r, v, b, a = p
    return a and r >= 205 and (r - b > 185 or v > 235 and b < 120)


def brasa(im, n):
    """PixelLab enciende la mecha como una antorcha: queda una brasa con un hilo de humo."""
    im = im.copy()
    P = im.load()
    quita = [(x, y) for y in range(im.height) for x in range(im.width) if es_fuego(P[x, y])]
    if not quita:
        return im
    for q in quita:
        P[q] = (0, 0, 0, 0)
    # Chispas y motas sueltas: grupos de hasta 6 píxeles separados de la figura.
    vistos = set()
    for y in range(im.height):
        for x in range(im.width):
            if not P[x, y][3] or (x, y) in vistos:
                continue
            grupo, cola = [], [(x, y)]
            vistos.add((x, y))
            while cola:
                c = cola.pop()
                grupo.append(c)
                for i in (-1, 0, 1):
                    for j in (-1, 0, 1):
                        o = (c[0] + i, c[1] + j)
                        if 0 <= o[0] < im.width and 0 <= o[1] < im.height and o not in vistos and P[o][3]:
                            vistos.add(o)
                            cola.append(o)
            if len(grupo) <= 6:
                for c in grupo:
                    P[c] = (0, 0, 0, 0)
    vecinos = [(x, y) for x, y in quita if any(0 <= x + i < im.width and 0 <= y + j < im.height and P[x + i, y + j][3] for i, j in ((0, 1), (1, 0), (-1, 0), (0, -1)))]
    if not vecinos:
        return im
    mx, my = (sum(c[i] for c in vecinos) / len(vecinos) for i in (0, 1))
    x, y = min(vecinos, key=lambda c: (c[0] - mx) ** 2 + (c[1] - my) ** 2)
    P[x, y] = (226, 62, 22, 255)
    if y and not P[x, y - 1][3]:
        P[x, y - 1] = (255, 150, 60, 255)
    for i, j in ((n % 2, -4), (1 - n % 2, -6), (n % 3 - 1, -8)):
        if 0 <= x + i < im.width and y + j >= 0 and not P[x + i, y + j][3]:
            P[x + i, y + j] = (214, 214, 206, 255)
    return im


def humo(o, d, k, golpe):
    """k: cuadros desde el tiro. Fogonazo y humo de pólvora en píxeles enteros, sin suavizar."""
    P = o.load()
    fx, fy = HACIA[d]
    gx, gy = CX + BOCA[d][0] - SITIO[d][2][0] - round(fx * golpe), CY + BOCA[d][1] - SITIO[d][2][1] - round(fy * golpe)

    def bola(x, y, r, tonos, hueco=0.0, azar=None):
        for b in range(math.floor(y - r), math.ceil(y + r) + 1):
            for a in range(math.floor(x - r), math.ceil(x + r) + 1):
                q = ((a - x) ** 2 + (b - y) ** 2) ** .5 / max(r, .1)
                if q > 1 or not (0 <= a < W and 0 <= b < H) or azar and azar.random() < hueco * (.5 + q):
                    continue
                luz = (a - x) * -.4 + (b - y) * -.9  # luz desde arriba a la izquierda
                P[a, b] = (*tonos[0 if luz > r * .25 else 1 if luz > -r * .45 else 2], 255)

    azar = random.Random(7)
    if k >= 0:
        crece = [5, 8, 10, 11, 11, 11, 10, 9, 8][min(k, 8)]
        hueco = [0, 0, 0, .1, .28, .46, .62, .77, .9][min(k, 8)]
        lejos, ancho = [10, 20, 25, 28, 30, 32, 33, 34, 35][min(k, 8)], [2, 5, 7, 8, 9, 10, 11, 12, 12][min(k, 8)]
        nube = []
        for n in range(18):
            t, u, v, r = (n + azar.random()) / 18, azar.uniform(-1, 1), azar.uniform(-1, 1), azar.uniform(.65, 1.1)
            x = gx + fx * (4 + lejos * t) + u * ancho * (.3 + t)
            y = gy + fy * (4 + lejos * t) + v * ancho * .7 * (.3 + t) - k * (1.2 + 2 * t)
            nube.append((y, x, crece * r * (.6 + .4 * t)))
        for y, x, r in sorted(nube, reverse=True):
            bola(x, y, r, [(240, 238, 228), (212, 210, 202), (174, 172, 168)], hueco, azar)
    if k in (0, 1):  # la llama sale por la boca
        for t, r, c in (((.0, 5, (255, 150, 40)), (.35, 6, (255, 176, 50)), (.7, 5, (255, 140, 40)), (1, 3, (236, 92, 30)), (.1, 3, (255, 246, 190)), (.4, 4, (255, 240, 160)), (.7, 2, (255, 226, 120))) if not k else ((.1, 3, (255, 176, 60)), (.4, 2, (255, 140, 40)))):
            bola(gx + fx * 24 * t, gy + fy * 24 * t, r, [c] * 3)


def chispa(o, d, golpe, fuerte):
    fx, fy = HACIA[d]
    x, y = CX + OIDO[d][0] - SITIO[d][2][0] - round(fx * golpe), CY + OIDO[d][1] - SITIO[d][2][1] - round(fy * golpe)
    P = o.load()
    for i, j, c in (((0, 0, (255, 240, 160)), (0, -1, (255, 176, 50)), (1, -2, (214, 214, 206)), (-1, -3, (214, 214, 206))) if not fuerte else
                    tuple((i, -j, (255, 240, 160) if j < 5 else (255, 150, 40) if j < 8 else (222, 222, 214)) for j in range(12) for i in ((0, 1) if j % 3 else (-1, 0, 1)))):
        P[x + i, y + j] = (*c, 255)


def main(carpeta, salida, viste=lambda im, quien: im):
    carpeta = Path(carpeta)
    a, t, c = (clips(carpeta / f'{n}.zip') for n in ('art', 'tono', 'canon'))
    a = {k: [viste(brasa(im, n), 'arti') for n, im in enumerate(v)] for k, v in a.items()}
    t = {('Empujar' if k[0].startswith('Empujar') else k[0], k[1]): [viste(im, 'tono') for im in v] for k, v in t.items()}
    rueda = {k[1]: v for k, v in c.items()}
    fijo = {(n, d): Image.open(ARTE / n / f'{d}.png').convert('RGBA') for n in ('canon-1', 'artillero-1', 'tono-1') for d in LADOS}

    def limpieza(d, que, golpe):
        """Toño ante la boca del cañón, de cara a él. Devuelve su cuadro y dónde pisa."""
        fx, fy = HACIA[d]
        mx, my = BOCA[d][0] - SITIO[d][2][0] - round(fx * golpe), BOCA[d][1] - SITIO[d][2][1] - round(fy * golpe)
        o = OPUESTO[d]

        def pies(im):
            s = fijo['tono-1', o]
            return im.width // 2, s.getbbox()[3] - 2 + (im.height - s.height) // 2

        # Los pies quedan donde el empujón mete la esponja justo hasta HONDO.
        largo = t['Empujar', o][5]
        b, (px, py) = largo.getbbox(), pies(largo)
        punta = b[0] if fx > 0 else b[2] - 1
        ys = [y for y in range(largo.height) if largo.getpixel((punta + round(fx * 4), y))[3]]
        x1, y1 = round(mx - fx * HONDO - (punta - px)), round(my - fy * .8 * HONDO - (sum(ys) / len(ys) - py))
        if que[0] in ('va', 'viene'):
            x0, y0 = SITIO[d][1]
            im = t['Caminar', d if que[0] == 'va' else o][3 if que[1] < .5 else 6]
            return im, round(x0 + (x1 - x0) * que[1]), round(y0 + (y1 - y0) * que[1])
        im, x, y = t[que[0], o][que[1]], x1, y1
        if que[0] == 'Empujar':  # lo que ya entró en el cañón no se ve
            im = im.copy()
            px, py = pies(im)
            for b in range(im.height):
                for a in range(im.width):
                    if (x + a - px - mx) * fx < 0 and abs(y + b - py - my) < 13:
                        im.putpixel((a, b), (0, 0, 0, 0))
        return im, x, y

    def junta(d, artillero, tono, canon=None, golpe=0, efecto=None, encima=None, delante=None):
        pa, pt, pc = SITIO[d]
        fx, fy = HACIA[d]
        pa = pa[0] - round(fx * golpe * .4), pa[1] - min(0, round(fy * golpe * .4))  # el artillero se aparta del retroceso
        g = fijo['canon-1', d]
        gx, gy = -pc[0] - round(fx * golpe), -pc[1] - round(fy * golpe)
        if canon:  # los cuadros de rodar bailan uno o dos píxeles: se alinean con la vista fija
            b, e = g.getbbox(), canon.getbbox()
            gx, gy, g = gx + b[0] - e[0], gy + b[3] - e[3], canon
        piezas = [(0, g, gx, gy)]
        if isinstance(tono, tuple):
            im, x, y = limpieza(d, tono, golpe)
            s = fijo['tono-1', d]
            q = (min(y, -1) if fy < 0 else y, im, x - im.width // 2, y - (fijo['tono-1', OPUESTO[d]].getbbox()[3] - 2) - (im.height - s.height) // 2)
            if delante is not None and y > 0:
                b = im.getbbox()
                delante.alpha_composite(im.crop(b), (CX + q[2] + b[0], CY + q[3] + b[1]))
            else:
                piezas.append(q)
            tono = None
        for (x, y), n, im, medio in ((pa, 'artillero-1', artillero, 32), (pt, 'tono-1', tono, 30)):
            if im is None:
                continue
            s = fijo[n, d]
            m = (im.width - s.width) // 2
            piezas.append((y, im, x - medio - m, y - (s.getbbox()[3] - 2) + 1 - m))
        o = Image.new('RGBA', (W, H))
        if efecto and fy < 0:
            efecto(o)  # hacia el fondo, el humo queda detrás de todos
        for _, im, x, y in sorted(piezas, key=lambda p: p[0]):
            b = im.getbbox()
            assert CX + x + b[0] >= 0 and CY + y + b[1] >= 0 and CX + x + b[2] <= W and CY + y + b[3] <= H, d
            o.alpha_composite(im, (CX + x, CY + y)) if CX + x >= 0 and CY + y >= 0 else o.alpha_composite(im.crop(b), (CX + x + b[0], CY + y + b[1]))
        if encima:
            encima(o)
        return o

    filas = [[junta(d, a['Caminar', d][k], t['Caminar', d][k], rueda[d][k % 4]) for k in range(8)] for d in LADOS]
    aparte = {d: [Image.new('RGBA', (W, H)) for _ in DISPARO] for d in LADOS[:2]}
    for d in LADOS:
        fila = []
        for k, (ka, kt, r) in enumerate(DISPARO):
            humea = (lambda o, k=k, r=r: humo(o, d, k - FUEGO, r)) if FUEGO <= k < FUEGO + 9 else None
            prende = (lambda o, k=k, r=r: chispa(o, d, r, k == FUEGO)) if k in (FUEGO - 1, FUEGO) else None
            fila.append(junta(d, a['Fuego', d][ka], kt or t['Cargar', d][0], None, r, humea, prende, aparte[d][k] if d in aparte else None))
        filas.append(fila)
    filas += [[junta(d, a['Caida', d][k], t['Caida', d][k]) for k in range(9)] for d in LADOS]
    for d in aparte:
        for k in range(FUEGO, FUEGO + 9):
            humo(aparte[d][k], d, k - FUEGO, DISPARO[k][2])
    filas.append([junta(LADOS[0], a['Victoria', LADOS[0]][k], t['Victoria', LADOS[0]][k]) for k in range(9)])
    filas += aparte.values()
    for d in LADOS:
        fila, nubes = [], []
        for k, r in enumerate(CORTO):
            humea = lambda o, k=k, r=r: humo(o, d, k + 4, r)
            fila.append(junta(d, a['Fuego', d][0], t['Cargar', d][0], None, r, humea))
            nubes.append(Image.new('RGBA', (W, H)))
            if d in aparte:
                humea(nubes[-1])
        filas.append(fila + nubes)
    hoja = Image.new('RGBA', (W * len(DISPARO), H * len(filas)))
    for r, fila in enumerate(filas):
        for k, im in enumerate(fila):
            hoja.paste(im, (k * W, r * H))
    hoja.save(AQUI / salida, optimize=True)


if __name__ == '__main__':
    main(sys.argv[1], 'moviendo.png')
    main(sys.argv[1], 'moviendo-2.png', otra)
