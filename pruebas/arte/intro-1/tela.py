"""Tiñe un lienzo pintado con los colores de marzo de 1844 (docs/bandera-1844.md): azul sobre rojo y cruz blanca.
Uso: python3 tela.py original/lienzo.webp salida.png [1861 | espana]
1861: colores alternados, azul arriba junto al asta. espana: la de guerra desde 1843. Las dos con el asta a la derecha: la escena 7 las voltea.
El tejido es del lienzo; las pinceladas, del cielo de la pintura del valle, para que parezcan del mismo pintor."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
A = Path(__file__).parent; W, H = 912, 600
im = Image.open(sys.argv[1])
im = im.convert('RGB').resize((W, H), Image.LANCZOS); a = np.asarray(im).astype(float) / 255
luz = a @ [.3, .6, .1]; base = np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(60))).astype(float) / 255
rel = np.clip(1 + (luz / base - 1) * 1.7, .45, 1.5) * (.8 + .2 * base / base.mean())  # pinceladas, sin la luz general
p = Image.open(A / 'original/valle.webp').convert('L').crop((0, 0, 380, 190)).resize((W, H), Image.LANCZOS)
pincel = np.asarray(p).astype(float) / np.asarray(p.filter(ImageFilter.GaussianBlur(40))).astype(float)
rel = rel * np.clip(1 + (pincel - 1) * 1.3, .6, 1.4)
rng = np.random.default_rng(1844)
def onda(n, amp):  # un borde cosido a mano no es una regla
    return np.interp(np.arange(n), np.linspace(0, n, 14), rng.normal(0, amp, 14))
y, x = np.mgrid[0:H, 0:W].astype(float)
dx = np.abs(x - W / 2 + onda(H, 2.5)[:, None]) - W * .072; dy = np.abs(y - H / 2 + onda(W, 2.5)[None]) - H * .105
fuera = np.minimum(dx, dy); k = np.clip(fuera / 2.5 + .5 + (rel - 1) * 1.2, 0, 1)[..., None]
azul, rojo, blanco = np.array([.10, .165, .31]), np.array([.46, .10, .075]), np.array([.80, .73, .59])
modo = sys.argv[3] if len(sys.argv) > 3 else '1844'
arriba = (y < H / 2) if modo != '1861' else (y < H / 2) == (x > W / 2)
c = np.where(arriba[..., None], azul, rojo) * k + blanco * (1 - k)
if modo == 'espana':
    amarillo = np.array([.80, .53, .11]); borde = np.abs(y - H / 2 + onda(W, 2.5)[None]) - H / 4; fuera = borde
    k = np.clip(borde / 2.5 + .5, 0, 1)[..., None]; c = np.array([.50, .075, .06]) * k + amarillo * (1 - k)
    e = Image.new('RGB', (W, H)); m = Image.new('L', (W, H), 0); cx, cy = W * 2 // 3, H // 2 + 22   # Castilla y León, con corona
    for z, col in ((e, True), (m, False)):
        d = ImageDraw.Draw(z); q = lambda v: v if col else 255
        d.ellipse((cx - 66, cy - 82, cx + 66, cy + 88), fill=q((190, 140, 40))); d.ellipse((cx - 58, cy - 74, cx + 58, cy + 80), fill=q((214, 205, 180)))
        d.pieslice((cx - 58, cy - 74, cx + 58, cy + 80), -90, 90, fill=q((128, 22, 18)))
        d.rectangle((cx + 12, cy - 16, cx + 44, cy + 30), fill=q((205, 150, 40)))
        for i in (12, 24, 36): d.rectangle((cx + i, cy - 32, cx + i + 8, cy - 14), fill=q((205, 150, 40)))
        d.polygon([(cx - 46, cy + 26), (cx - 40, cy - 24), (cx - 18, cy - 34), (cx - 12, cy - 6), (cx - 14, cy + 34), (cx - 26, cy + 10)], fill=q((120, 30, 50)))
        d.polygon([(cx - 50, cy - 84), (cx - 62, cy - 124), (cx - 30, cy - 112), (cx, cy - 142), (cx + 30, cy - 112), (cx + 62, cy - 124), (cx + 50, cy - 84)], fill=q((196, 138, 36)))
    m = np.asarray(m.filter(ImageFilter.GaussianBlur(1.5))).astype(float)[..., None] / 255; c = c * (1 - m) + np.asarray(e).astype(float) / 255 * m
mancha = np.asarray(Image.fromarray((rng.random((9, 13)) * 255).astype('uint8')).resize((W, H), Image.BICUBIC)).astype(float) / 255
c = c * (.82 + .3 * mancha)[..., None] * rel[..., None]
c = c + (a - luz[..., None]) * .25  # algo del color del lienzo se cuela
c *= 1 - .28 * np.exp(-(fuera / 2.2) ** 2)[..., None]  # la costura
orilla = np.minimum.reduce([x, W - 1 - x, y, H - 1 - y]); c *= (.72 + .28 * np.clip(orilla / 9, 0, 1))[..., None]
Image.fromarray((c.clip(0, 1) * 255).astype('uint8')).save(sys.argv[2])
