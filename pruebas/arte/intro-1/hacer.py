"""Mapas para mover las pinturas: rojo = cercanía, verde = luz general de la zona, azul = lo que marcha (solo en 1822). Uso: python3 hacer.py"""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter
A = Path(__file__).parent
def mapa(nombre, formas, borroso, marcha=()):
    im = Image.open(A / f'{nombre}.webp').convert('RGB'); print(nombre, im.size)
    assert im.size == (1456, 816), 'las formas están medidas en 1456x816'
    z = Image.new('L', im.size, 0); d = ImageDraw.Draw(z)
    for cerca, tipo, *p in formas: getattr(d, tipo)(p[0] if len(p) == 1 else p, fill=int(cerca * 255))
    az = Image.new('L', im.size, 0)
    if marcha: ImageDraw.Draw(az).polygon(marcha, fill=255)
    luz = im.convert('L').filter(ImageFilter.GaussianBlur(45))
    Image.merge('RGB', (z.filter(ImageFilter.GaussianBlur(borroso)), luz, az.filter(ImageFilter.GaussianBlur(9)))).resize((728, 408)).save(A / f'{nombre}-mapa.png', optimize=True)
mapa('caras', [
    (.5, 'ellipse', (350, 280, 660, 620)), (.5, 'polygon', [(300, 560), (640, 560), (700, 816), (260, 816)]),
    (.55, 'ellipse', (670, 200, 930, 600)), (.55, 'polygon', [(640, 600), (980, 570), (1000, 816), (560, 816)]),
    (.6, 'ellipse', (60, 130, 350, 540)), (.6, 'polygon', [(0, 540), (330, 510), (370, 816), (0, 816)]),
    (.78, 'ellipse', (770, 10, 1250, 560)), (.78, 'polygon', [(1040, 500), (1230, 500), (1230, 816), (880, 816)]),
    (1, 'ellipse', (1130, 90, 1500, 570)), (1, 'polygon', [(1080, 590), (1456, 400), (1456, 816), (1050, 816)]),
], 14)
mapa('puerta', [
    (.2, 'rectangle', (460, 180, 1020, 480)), (.2, 'rectangle', (0, 440, 1456, 520)),
    (.45, 'rectangle', (180, 490, 1220, 700)), (.45, 'polygon', [(0, 640), (1456, 640), (1456, 816), (0, 816)]),
    (.55, 'ellipse', (450, 340, 590, 720)), (.55, 'ellipse', (590, 440, 900, 720)),
    (.7, 'polygon', [(1100, 430), (1300, 430), (1310, 700), (1110, 680)]), (.8, 'rectangle', (0, 380, 160, 816)), (.8, 'rectangle', (1330, 380, 1456, 816)),
    (1, 'polygon', [(90, 816), (120, 580), (300, 550), (420, 575), (500, 740), (520, 816)]), (1, 'polygon', [(970, 816), (1070, 590), (1220, 565), (1300, 816)]),
], 16)
mapa('manos', [
    (.12, 'rectangle', (0, 350, 1456, 816)), (.4, 'polygon', [(0, 230), (370, 230), (380, 480), (640, 520), (640, 816), (0, 816)]),
    (1, 'polygon', [(910, 0), (1035, 0), (1110, 380), (1140, 816), (980, 816), (940, 380)]), (1, 'polygon', [(880, 140), (1170, 140), (1220, 320), (1456, 500), (1456, 816), (640, 816), (880, 440)]),
], 12)

# El valle sin el paño blanco (la bandera la dibuja el código) y, para la escena 1, sin nadie.
import numpy as np
v = np.asarray(Image.open(A / 'original/valle.webp').convert('RGB')).astype(float)
def tapa(a, x0, x1, y0, y1):
    """Rellena de lado a lado, con la textura de lo que hay a la izquierda."""
    n = x1 - x0; k = np.linspace(0, 1, n)[None, :, None]
    izq, der = a[y0:y1, x0 - 6:x0].mean(1, keepdims=True), a[y0:y1, x1:x1 + 6].mean(1, keepdims=True)
    vecino = a[y0:y1, x0 - n:x0]; grano = vecino - np.asarray(Image.fromarray(vecino.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(5))).astype(float)
    a[y0:y1, x0:x1] = izq * (1 - k) + der * k + grano
def guarda(a, n): Image.fromarray(a.clip(0, 255).astype('uint8')).save(A / f'{n}.webp', quality=90, method=6)
solo = v.copy(); tapa(solo, 332, 388, 358, 620)
parche = Image.fromarray(v[640:816, 955:1135].astype('uint8')); m = Image.new('L', parche.size, 0); ImageDraw.Draw(m).ellipse((8, 8, 172, 168), fill=255)
s = Image.fromarray(solo.clip(0, 255).astype('uint8')); s.paste(parche, (278, 600), m.filter(ImageFilter.GaussianBlur(9))); guarda(np.asarray(s).astype(float), 'valle-solo')
tapa(v, 332, 388, 392, 476)
im = Image.fromarray(v.clip(0, 255).astype('uint8')); ImageDraw.Draw(im).line([(378.5, 390), (375.5, 478)], fill=(34, 26, 18), width=3); im.save(A / 'valle.webp', quality=90, method=6)
mapa('valle', [
    (.12, 'polygon', [(0, 270), (480, 290), (850, 340), (1456, 270), (1456, 816), (0, 816)]), (.28, 'polygon', [(0, 330), (420, 390), (800, 500), (1100, 400), (1456, 350), (1456, 816), (0, 816)]),
    (.45, 'rectangle', (0, 600, 1456, 816)), (.8, 'polygon', [(0, 480), (250, 470), (300, 600), (450, 610), (480, 816), (0, 816)]), (.8, 'rectangle', (350, 350, 390, 640)),
    (1, 'polygon', [(860, 760), (1040, 660), (1050, 460), (1140, 460), (1240, 540), (1220, 400), (1456, 400), (1456, 816), (860, 816)]),
], 16)

# El juramento: al rubio se le apagan solo los reflejos del pelo, que por debajo ya era oscuro.
j = np.asarray(Image.open(A / 'original/juramento.webp').convert('RGB')).astype(float)
m = Image.new('L', (1456 * 4, 816 * 4), 0); contorno = [(75, 600), (118, 310), (225, 200), (400, 98), (560, 80), (700, 118), (850, 205), (950, 375), (1005, 520), (1000, 580), (900, 650), (820, 800), (760, 820), (690, 800), (750, 700), (770, 650), (700, 640), (640, 560), (560, 520), (515, 530), (530, 600), (580, 700), (590, 760), (540, 775), (480, 700), (440, 640), (380, 630), (330, 545), (270, 475), (240, 450), (215, 520), (215, 640), (130, 605)]
ImageDraw.Draw(m).polygon([((950 + x / 6) * 4, (180 + y / 6) * 4) for x, y in contorno], fill=255)
k = np.asarray(m.resize((1456, 816), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))).astype(float)[..., None] / 255; l = (j @ [.3, .6, .1])[..., None]
guarda(j * (1 - k) + l / (1 + l / 48) * np.array([1.32, .88, .62]) * k, 'juramento')
mapa('juramento', [
    (.15, 'rectangle', (0, 0, 1456, 816)), (.42, 'polygon', [(590, 800), (590, 440), (640, 290), (750, 290), (830, 440), (840, 290), (950, 280), (1000, 420), (1000, 800)]), (.42, 'polygon', [(470, 800), (480, 330), (590, 330), (600, 800)]),
    (.55, 'polygon', [(1040, 0), (1200, 0), (1456, 150), (1456, 500), (1130, 300)]), (.7, 'polygon', [(0, 540), (330, 290), (370, 210), (490, 220), (490, 340), (330, 816), (0, 816)]), (.7, 'polygon', [(970, 200), (1110, 200), (1456, 420), (1456, 816), (1100, 816), (1000, 330)]),
    (.3, 'polygon', [(228, 40), (330, 40), (400, 170), (400, 215), (330, 310), (228, 310)]), (.62, 'rectangle', (480, 640, 1100, 816)), (.95, 'polygon', [(110, 816), (190, 500), (360, 340), (490, 350), (490, 520), (690, 690), (690, 730), (520, 740), (330, 816)]), (.95, 'polygon', [(990, 320), (1130, 320), (1340, 560), (1456, 816), (1150, 816), (1070, 620), (790, 730), (780, 680), (1050, 540)]),
], 10)

# 1822: sin la firma inventada de la esquina.
f = np.asarray(Image.open(A / 'original/1822.webp').convert('RGB')).astype(float)
z = Image.new('L', (1456, 816), 0); ImageDraw.Draw(z).rectangle((0, 768, 74, 800), fill=255); z = np.asarray(z.filter(ImageFilter.GaussianBlur(3))).astype(float)[..., None] / 255
guarda(f * (1 - z) + np.roll(f, 62, axis=0) * z, '1822')
mapa('1822', [
    (.10, 'rectangle', (0, 0, 1456, 816)), (.16, 'polygon', [(500, 816), (500, 330), (760, 250), (760, 816)]), (.3, 'polygon', [(0, 816), (0, 440), (230, 420), (320, 560), (320, 816)]),
    (.34, 'polygon', [(690, 816), (720, 460), (830, 400), (900, 480), (900, 816)]), (.5, 'polygon', [(0, 816), (0, 390), (70, 390), (90, 520), (190, 590), (260, 816)]),
    (.82, 'polygon', [(90, 816), (170, 660), (300, 575), (250, 420), (270, 300), (370, 258), (470, 310), (490, 440), (465, 580), (590, 650), (665, 816)]),
    (1, 'polygon', [(770, 816), (775, 590), (950, 470), (900, 370), (885, 240), (970, 150), (1100, 145), (1165, 280), (1165, 420), (1330, 510), (1420, 600), (1456, 740), (1456, 816)]), (.7, 'polygon', [(1390, 300), (1456, 260), (1456, 520), (1390, 450)]),
], 9, [(505, 630), (500, 330), (640, 270), (755, 245), (765, 440), (715, 610)])

# La loma: el polvo entra por detrás de las lanzas. En el mapa, verde = lo que queda delante del polvo.
im = Image.open(A / 'loma.webp').convert('RGB'); T = im.size
def zona(*ps):
    z = Image.new('L', T, 0)
    for p in ps: ImageDraw.Draw(z).polygon(p, fill=255)
    return z
sin = im.filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.MinFilter(17))            # un cierre borra lo oscuro y fino
a, b = np.asarray(im).astype(float) @ [.3, .6, .1], np.asarray(sin).astype(float) @ [.3, .6, .1]
lanza = np.clip(((b - a) / (b + 12) - .14) / .16, 0, 1)
donde = zona([(330, 280), (640, 325), (965, 325), (965, 540), (330, 560)], [(1192, 200), (1222, 200), (1125, 700), (1075, 700)], [(482, 240), (510, 240), (505, 650), (472, 650)], [(335, 120), (355, 120), (300, 560), (262, 560)])
lanza = Image.fromarray((lanza * np.asarray(donde)).astype('uint8')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.8))
suelo = zona([(0, 230), (60, 205), (190, 200), (255, 290), (360, 320), (375, 370), (480, 385), (505, 400), (600, 402), (690, 432), (1000, 418), (1456, 428), (1456, 816), (0, 816)]).filter(ImageFilter.GaussianBlur(2.5))
tapado = np.maximum(np.asarray(lanza), np.asarray(suelo))
# loma-polvo.webp es la nube sin lanzas: cada fila se completa con la pintura de los dos lados.
hueco = np.asarray(Image.fromarray(np.maximum(np.asarray(lanza), np.asarray(zona([(1186, 200), (1228, 200), (1168, 440), (1126, 440)])))).filter(ImageFilter.MaxFilter(9))) > 40
o = np.asarray(im).astype(float); lleno = o.copy(); xs = np.arange(T[0])
for y in range(180, 418):
    h = hueco[y]
    if h.any():
        for n in range(3): lleno[y, h, n] = np.interp(xs[h], xs[~h], np.convolve(np.pad(o[y, :, n], 3, mode='edge'), np.ones(7) / 7, 'valid')[~h])
trama = o - np.asarray(im.filter(ImageFilter.GaussianBlur(5))).astype(float); trama = np.roll(trama, 115, axis=0); trama[:, 1100:] = np.roll(o - np.asarray(im.filter(ImageFilter.GaussianBlur(5))).astype(float), 75, axis=1)[:, 1100:]
suave = np.asarray(Image.fromarray(np.clip(lleno, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(2.5))).astype(float)
k = np.asarray(Image.fromarray((hueco * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(2))).astype(float)[..., None] / 255
guarda(lleno * (1 - k) + (suave + np.clip(trama, -7, 7)) * k, 'loma-polvo')
z = Image.new('L', T, 10); d = ImageDraw.Draw(z)
for cerca, p in [(.12, [(0, 200), (255, 220), (380, 380), (700, 430), (1456, 425), (1456, 816), (0, 816)]), (.4, [(200, 816), (200, 540), (480, 500), (830, 520), (900, 560), (900, 816)]), (.5, [(1050, 610), (1240, 600), (1280, 650), (1320, 610), (1400, 660), (1420, 816), (1050, 816)]),
                 (.7, [(150, 816), (180, 580), (240, 460), (300, 460), (480, 490), (480, 816)]), (.85, [(440, 816), (470, 690), (590, 580), (580, 500), (640, 440), (770, 490), (700, 560), (720, 816)]),
                 (1, [(0, 816), (0, 450), (30, 520), (90, 405), (150, 400), (260, 500), (210, 560), (215, 640), (290, 630), (200, 816)]), (1, [(690, 816), (870, 650), (900, 610), (830, 550), (910, 500), (940, 430), (1000, 430), (1040, 510), (1125, 550), (1050, 610), (1010, 650), (1140, 816)])]: d.polygon(p, fill=int(cerca * 255))
Image.merge('RGB', (z.filter(ImageFilter.GaussianBlur(9)), Image.fromarray(tapado), Image.new('L', T))).save(A / 'loma-mapa.png', optimize=True); print('loma', T)

# El camino: la primera pintura es la base de las tres, y así solo cambian las cruces. original/camino-3.webp no se usa: a la derecha parecían barricadas.
P = [Image.open(A / 'original' / f'camino-{n}.webp').convert('RGB') for n in (1, 2)]; uno, dos = (np.asarray(p).astype(float) for p in P)
uno[782:808, 1340:1456] = uno[782:808, 1224:1340][:, ::-1]                                # firma inventada por el generador
r_ = (slice(570, 640), slice(300, 700)); dos = np.stack([np.polyval(np.polyfit(dos[r_][..., n].ravel(), uno[r_][..., n].ravel(), 1), dos[..., n]) for n in range(3)], -1).clip(0, 255)
def suave(z, r): return np.asarray(z.filter(ImageFilter.GaussianBlur(r))).astype(float)[..., None] / 255
def pon_fila(hasta):
    z = ImageChops.darker(zona([(322, 450), (352, 432), (360, 391), (378, 391), (390, 436), (446, 409), (468, 409), (478, 430), (508, 430), (530, 458), (556, 460), (612, 474), (725, 487), (725, 575), (322, 575), (330, 520)]), zona([(0, 0), (hasta, 0), (hasta, 816), (0, 816)])); k = suave(z, 3); return uno * (1 - k) + dos * k
CRUCES = [((125, 356, 123, 543), (64, 400, 181, 432), 17), ((218, 305, 236, 551), (159, 370, 271, 389), 17), ((325, 348, 292, 552), (264, 429, 354, 418), 16), ((367, 398, 347, 550), (325, 466, 391, 449), 14), ((459, 414, 448, 546), (431, 467, 468, 454), 12)]
def recorta(n):
    poste, brazo, ancho = CRUCES[n]; z = Image.new('L', T, 0); d = ImageDraw.Draw(z)
    d.line(poste, fill=255, width=ancho); d.line(brazo, fill=255, width=ancho - 1)
    t = (brazo[1] + brazo[3]) / 2; q = (t - poste[1]) / (poste[3] - poste[1]); cx = poste[0] + (poste[2] - poste[0]) * q; d.ellipse((cx - ancho * .85, t - ancho * .85, cx + ancho * .85, t + ancho * .85), fill=255)
    im = Image.fromarray(dos.astype('uint8')).convert('RGBA'); im.putalpha(z.filter(ImageFilter.GaussianBlur(1)))
    return im.crop((min(brazo[0], poste[0], poste[2]) - 12, poste[1] - 10, max(brazo[2], poste[0], poste[2]) + 12, poste[3])), poste[3] - poste[1]
def siembra(base, lista):
    lienzo = Image.fromarray(base.clip(0, 255).astype('uint8')); az = np.random.default_rng(4)
    for x, y, n, alto, giro, vuelta in sorted(lista, key=lambda c: c[1]):
        c, h = recorta(n); e = alto / h
        if vuelta: c = c.transpose(Image.FLIP_LEFT_RIGHT)
        c = c.resize((max(3, round(c.width * e)), max(3, round(c.height * e))), Image.LANCZOS).rotate(giro, Image.BICUBIC, expand=True)
        s = Image.new('L', T, 0); ImageDraw.Draw(s).ellipse((x - alto * .30, y - alto * .035, x + alto * .16, y + alto * .035), fill=150)
        lienzo.paste((22, 12, 6), (0, 0), s.filter(ImageFilter.GaussianBlur(max(1, alto * .025))))
        q = np.asarray(c).astype(float); lejos = float(np.clip((640 - y) / 130, 0, 1))
        q[..., :3] = q[..., :3] * (.92 + .05 * lejos) * (1 - .22 * lejos) + np.array([104, 62, 28]) * .22 * lejos
        for col in range(q.shape[1]):                                                   # la hierba tapa el pie, desigual
            pie = int(alto * (.03 + .06 * az.random())); q[q.shape[0] - pie:, col, 3] = 0
        c = Image.fromarray(q.clip(0, 255).astype('uint8'), 'RGBA'); lienzo.paste(c, (round(x - c.width / 2), round(y - c.height + alto * .05)), c)
    return np.asarray(lienzo).astype(float)
CAMPO = [(1345, 700, 1, 225, -4, True), (1192, 652, 2, 172, 3, True), (1424, 640, 0, 160, 5, False), (1290, 612, 3, 130, -6, True), (1112, 604, 4, 120, 4, False), (1392, 588, 4, 104, -3, True), (1206, 583, 0, 96, -5, True),
         (1046, 577, 1, 92, 3, False), (1325, 566, 2, 78, 6, False), (1140, 561, 3, 72, -4, False), (1432, 560, 1, 72, 2, True), (1002, 553, 4, 62, -5, True), (1250, 550, 1, 60, 4, False), (1078, 545, 2, 52, 0, True), (1375, 544, 4, 50, -4, False), (1180, 539, 0, 44, 3, False), (1300, 537, 3, 42, 6, True), (1020, 536, 1, 40, -3, True), (1112, 531, 4, 34, 4, False), (1235, 530, 2, 33, -6, False), (980, 529, 3, 31, 2, True), (1345, 529, 1, 31, 3, True)]
guarda(uno, 'camino-1'); guarda(pon_fila(511), 'camino-2'); guarda(siembra(pon_fila(725), CAMPO), 'camino-3')

# La firma, 1861: fuera el teléfono que inventó el generador (lo tapan los libros del otro mueble) y el trapo del asta.
f = Image.open(A / 'original/firma.webp').convert('RGB'); a = np.asarray(f).astype(float)
def pega(a, trozo, x, y, forma, borde):
    h, w = trozo.shape[:2]; k = Image.new('L', (w, h), 0); ImageDraw.Draw(k).polygon(forma, fill=255); k = np.asarray(k.filter(ImageFilter.GaussianBlur(borde))).astype(float)[..., None] / 255
    a[y:y + h, x:x + w] = a[y:y + h, x:x + w] * (1 - k) + trozo * k
cielo_ = a[77:127, 640:690].copy(); cielo_ += a[122:128, 575:620].mean((0, 1)) - a[122:128, 640:690].mean((0, 1)); pega(a, cielo_, 570, 77, [(1, 0), (44, 0), (44, 44), (1, 44)], 1.5)
fondo = a[545:575, 172:196][:, ::-1].copy()
mueble = np.asarray(f.crop((36, 594, 120, 606)).resize((130, 34), Image.LANCZOS)).astype(float); pega(a, mueble, 36, 570, [(2, 6), (126, 6), (126, 30), (2, 30)], 2)
libros = np.asarray(f.crop((862, 454, 1034, 526)).resize((132, 60), Image.LANCZOS)).astype(float) * 1.05; pega(a, libros, 26, 529, [(6, 32), (24, 26), (24, 5), (118, 5), (123, 22), (118, 28), (130, 36), (112, 40), (104, 55), (8, 52)], 1.2)
guarda(a, 'firma')
mapa('firma', [(.35, 'rectangle', (0, 0, 1456, 816)), (.05, 'rectangle', (478, 74, 788, 566)), (.6, 'polygon', [(0, 816), (0, 730), (160, 640), (1240, 640), (1290, 816)]), (.95, 'polygon', [(1030, 720), (1030, 640), (1070, 585), (1110, 630), (1330, 590), (1456, 480), (1456, 816), (1240, 700)])], 10,
     marcha=[(1034, 640), (1068, 588), (1094, 588), (1096, 632), (1215, 622), (1215, 694), (1120, 698), (1050, 706), (1034, 672)])
