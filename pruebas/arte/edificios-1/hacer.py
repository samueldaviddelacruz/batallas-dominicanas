"""Recorta los edificios de original/ y los junta en edificios.png. Uso: python3 hacer.py
Fuerte y cementerio llevan aparte lo que queda delante de quien está dentro: se dibuja encima de la unidad."""
import os, random
from PIL import Image, ImageDraw
AQUI = os.path.dirname(os.path.abspath(__file__)); NADA = (0, 0, 0, 0); NEGRO = (0, 0, 0, 255)
def abre(n):
    i = Image.open(os.path.join(AQUI, 'original', n + '.png')).convert('RGBA'); return i.crop(i.getbbox())
def corta(i, borde): # quita lo que queda por debajo de borde(x)
    for x in range(i.width):
        for y in range(max(0, int(borde(x)) + 1), i.height): i.putpixel((x, y), NADA)
    return i.crop(i.getbbox())
def delante(i, *zonas):
    m = Image.new('L', i.size); d = ImageDraw.Draw(m)
    for z in zonas: d.polygon(z, fill=255)
    f = Image.new('RGBA', i.size); f.paste(i, (0, 0), m); return f

bohio, iglesia = abre('bohio'), abre('iglesia')
# Casa: sin la acera, para que quepa en 2 x 2 casillas.
casa = abre('casa')
casa = corta(casa, lambda x: 44 if x < 14 else 95.5 + (x - 15) / 2 if x <= 80 else 128 - (x - 80) * .47 if x <= 153 else 48)
# Fuerte: sin losa y volteado, con la salida del cañón hacia el sureste.
fuerte = corta(abre('fuerte'), lambda x: 62 + min(x, 197 - x) // 2).transpose(Image.FLIP_LEFT_RIGHT)
for x in [*range(0, 17), *range(182, 198)]: # sin la raya negra al borde de la tierra pisada
    for y in range(112):
        if sum(fuerte.getpixel((x, y))[:3]) < 90: fuerte.putpixel((x, y), NADA)
f_del = delante(fuerte, [(17, 64), (17, 41), (24, 40), (44, 41), (51, 44), (62, 50), (99, 68), (116, 60), (128, 67), (131, 90), (99, 106)],
                [(133, 50), (153, 41), (173, 40), (180, 42), (181, 62), (147, 80), (137, 76), (137, 58)])
# Cementerio: sin losa, con una entrada en la pared del sureste.
cem = corta(abre('cementerio'), lambda x: 58 + min(x, 169 - x) // 2); r = random.Random(1844)
def tierra(x, y): cem.putpixel((x, y), r.choice([(168, 130, 48, 255)] * 5 + [(150, 116, 42, 255), (184, 142, 56, 255)]))
for x in range(113, 141): # sale la cruz que estorbaba
    for y in range(32, 63):
        if y > 50 - (143 - x) / 2 + 1.5 and y < 80 - (x - 84) / 2 - 1.5: tierra(x, y)
        elif y >= 32 and 120 <= x <= 136 and y <= 50 - (143 - x) / 2 + 1.5: cem.putpixel((x, y), (164, 163, 163, 255))
for x in range(116, 137):
    for y in range(int(79 - (x - 84) / 2) - 1, int(100 - (x - 84) / 2) + 1): tierra(x, y)
d = ImageDraw.Draw(cem) # el canto de la pared, a la derecha de la entrada
d.polygon([(131, 55), (137, 52), (137, 58)], fill=(236, 238, 226, 255)); d.line([(131, 55), (137, 52)], fill=NEGRO)
d.polygon([(131, 55), (137, 58), (137, 74), (131, 71)], fill=(176, 176, 172, 255), outline=NEGRO)
for x in range(110, 116): # y a la izquierda, la pared termina en el mismo ángulo
    for y in range(int(79 - (x - 84) / 2) - 1, int(69.5 - (115 - x) / 2)): tierra(x, y)
d.line([(109, 66), (115, 69), (115, 85)], fill=NEGRO)
c_del = delante(cem, [(0, 42), (12, 42), (84, 79), (109, 66), (115, 69), (115, 85), (84, 101), (0, 60)], [(131, 55), (155, 43), (169, 42), (169, 60), (137, 75), (131, 71)])
for x0, y0, x1, y1 in [(75, 57, 92, 79), (97, 45, 115, 67)]: # las dos cruces de delante, sin el suelo
    for x in range(x0, x1):
        for y in range(y0, y1):
            a, b, c, _ = p = cem.getpixel((x, y))
            if not (a - b < 52 and b - c > 45 and a > 90): c_del.putpixel((x, y), p)

hoja = Image.new('RGBA', (1400, 182)); x0 = 0
for n, i in [('bohio', bohio), ('casa', casa), ('iglesia', iglesia), ('fuerte', fuerte), ('fuerte, delante', f_del), ('cementerio', cem), ('cementerio, delante', c_del)]:
    print(n, x0, i.size); hoja.paste(i, (x0, 0)); x0 += i.width + 2
hoja = hoja.crop((0, 0, x0, 182)); hoja.save(os.path.join(AQUI, 'edificios.png')); print(hoja.size)
