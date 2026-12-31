"""Une los trozos de original/ y escribe ancha.png y alta.png. Uso: python3 hacer.py"""
from pathlib import Path
import numpy as np
from PIL import Image
AQUI = Path(__file__).parent; O = AQUI / 'original'
lee = lambda n: np.asarray(Image.open(O / f'{n}.png').convert('RGB')).astype(int)

def costura(a, b):
    """Por cada fila, la columna donde pasar de `a` a `b` se nota menos."""
    e = np.abs(a - b).sum(2).astype(float); c = e.copy()
    for y in range(1, len(c)):
        p = np.pad(c[y - 1], 1, constant_values=1e9); c[y] += np.minimum(np.minimum(p[:-2], p[1:-1]), p[2:])
    x = int(c[-1].argmin()); r = [x]
    for y in range(len(c) - 2, -1, -1):
        d = max(0, x - 1); x = d + int(c[y, d:x + 2].argmin()); r.append(x)
    return r[::-1]

def baja(todo, trozo, y0, x0=0):
    """Pega un trozo; arriba busca la línea donde menos se nota."""
    h, w = trozo.shape[:2]; viejo = todo[y0:y0 + h, x0:x0 + w]; n = 40
    for x, y in enumerate(costura(viejo[:n].transpose(1, 0, 2), trozo[:n].transpose(1, 0, 2))): viejo[y:, x] = trozo[y:, x]

izq, der = lee('tierra-izq'), lee('tierra-der')
junta = np.concatenate([izq, der[:, 128:]], 1)
for y, x in enumerate(costura(izq[:, 384:], der[:, :128])): junta[y, 384 + x:512] = der[y, x:128]
# El suelo de tierra, sin tocar lo demás: menos naranja y con la sombra del muro.
s, v = lee('suelo'), junta[92:192, :164]; yy, xx = np.mgrid[:100, :164]
m = (np.abs(s - v).sum(2) > 24) & (yy > 19) & (xx < 88)
sombra = yy < 40 + xx * 0.3 + np.where(xx % 14 < 7, 3, 0)
s = s * [0.9, 1.08, 1.02]; s[sombra] *= [0.55, 0.52, 0.62]
v[m] = s[m].clip(0, 255)
ancha = lee('ancha-piedra'); baja(ancha, junta, 208)
alta = lee('alta-piedra'); baja(alta, lee('tierra-alta'), 400)
for n, a in (('ancha', ancha), ('alta', alta)): Image.fromarray(a.astype('uint8')).save(AQUI / f'{n}.png', optimize=True)
