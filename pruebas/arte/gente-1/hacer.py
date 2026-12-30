"""Arma la gente de las escenas: gente.png (cuadros de 92 x 92, 8 por fila) y caras.png (retratos de 64 x 64).
Filas: de pie sureste, suroeste, noroeste, noreste, y caminando igual; Toño, parlamentario haitiano, el nuestro, e Imbert (solo de pie, sureste).
Uso: python3 -I hacer.py CARPETA, con tono, env, nue e imb (.zip) bajados de PixelLab."""
import io, os, sys, zipfile
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); Z = sys.argv[1]; N = 92
LADOS = ['south-east', 'south-west', 'north-west', 'north-east']
def clip(quien, nombre, d):
    with zipfile.ZipFile(os.path.join(Z, quien + '.zip')) as z:
        f = [n for n in sorted(z.namelist()) if f'animations/{nombre}' in n and f'/{d}/' in n and n.endswith('.png')]
        assert len(f) == 8, (quien, nombre, d, len(f)); return [Image.open(io.BytesIO(z.read(n))).convert('RGBA') for n in f]
filas = [(q, n, d) for q in ('tono', 'env', 'nue') for n in ('Reposo', 'Caminar') for d in LADOS] + [('imb', 'Reposo', 'south-east')]
o = Image.new('RGBA', (N * 8, N * len(filas)))
for r, (q, n, d) in enumerate(filas):
    c = clip(q, n, d)
    if (q, n) == ('tono', 'Reposo'): # los mismos dos cuadros rotos que repara reposo.py
        if d == 'south-west': c[2] = c[1]
        if d == 'south-east': c[5] = c[4]
    for k, i in enumerate(c):
        o.alpha_composite(i, (k * N + (N - i.width) // 2, r * N + (N - i.height) // 2 + (2 if q == 'tono' else 0))) # Toño es más bajo: que pise donde los demás
o.save(os.path.join(AQUI, 'gente.png'))
caras = Image.new('RGBA', (64 * 5, 64))
for k, n in enumerate(('viejo', 'tono', 'lopez', 'imbert', 'enviado')):
    i = Image.open(os.path.join(AQUI, 'caras', n + '.png')).convert('RGBA').crop((0, 0, 64, 61)); i = i.crop((0, 0, 64, i.getbbox()[3]))
    caras.alpha_composite(i, (k * 64, 64 - i.height))
caras.save(os.path.join(AQUI, 'caras.png'))
