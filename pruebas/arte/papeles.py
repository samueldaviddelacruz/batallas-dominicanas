"""Dibuja los bordes gastados de los papeles y los escribe en style.css, entre las marcas «papeles».
Uso: python3 papeles.py RUTA/style.css   (siempre da el mismo resultado)"""
import random, re, sys
from urllib.parse import quote

def borde(w, h, paso, hondo, esquina, semilla):
    """Contorno irregular de una hoja. Cada lado empieza y acaba a la misma altura para poder repetirse."""
    r = random.Random(semilla)
    def lado(largo):
        p, x, y = [], esquina, hondo * .4
        p.append((x, y))
        while x < largo - esquina - paso * 1.6:
            x += r.uniform(.5, 1.5) * paso
            y = min(hondo, max(.7, y + r.uniform(-.55, .55) * hondo))
            if r.random() < .07: y = hondo          # una mella
            p.append((x, y))
        p.append((largo - esquina, hondo * .4))
        return p
    def punta():                                    # esquina roma y desigual
        a, b = r.uniform(.2, .45) * esquina, r.uniform(.2, .45) * esquina
        return a, b
    a, d, b, i = lado(w), lado(h), lado(w), lado(h)
    pts = []
    m, n = punta(); pts += a + [(w - m, hondo * .7), (w - hondo * .7, n)]
    m, n = punta(); pts += [(w - y, x) for x, y in d] + [(w - hondo * .7, h - m), (w - n, h - hondo * .7)]
    m, n = punta(); pts += [(w - x, h - y) for x, y in b] + [(m, h - hondo * .7), (hondo * .7, h - n)]
    m, n = punta(); pts += [(y, h - x) for x, y in i] + [(hondo * .7, m), (n, hondo * .7)]
    return 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + 'Z'

def svg(w, h, d, fondo, raya, extra=''):
    s = f"<svg xmlns='http://www.w3.org/2000/svg' width='{w}' height='{h}' viewBox='0 0 {w} {h}'><path d='{d}' fill='{fondo}' stroke='{raya}' stroke-width='1.2' stroke-linejoin='round'/>{extra}</svg>"
    return 'url("data:image/svg+xml,' + quote(s, safe=" ='/:-.,()") + '")'

hoja = borde(300, 300, 9, 6, 30, 1844)
tira = borde(150, 60, 8, 2.6, 9, 30)
def viejo(claro):   # el centro más claro: el borde queda tostado por los años
    return f"<filter id='b' x='-20%' y='-20%' width='140%' height='140%'><feGaussianBlur stdDeviation='5'/></filter><rect x='15' y='15' width='270' height='270' fill='{claro}' filter='url(#b)'/>"
v = {
    'hoja': svg(300, 300, hoja, '#e3d0a2', '#5b3d22', viejo('#f6edd6')),
    'hoja-vieja': svg(300, 300, hoja, '#cfb57c', '#5b3d22', viejo('#e9d8ad')),
    'tira': svg(150, 60, tira, '#f8eed6', '#5b3d22'),
    'tira-azul': svg(150, 60, tira, '#fff6e0', '#173f73'),
    'lacre': svg(150, 60, tira, '#a11f2c', '#5a0a13'),
}
css = '/* papeles: lo escribe papeles.py */\n:root{' + ';\n  '.join(f'--{k}:{u}' for k, u in v.items()) + '}\n/* fin papeles */'
p = sys.argv[1]; s = open(p).read()
s, n = re.subn(r'/\* papeles: .*?/\* fin papeles \*/', lambda _: css, s, flags=re.S)
if not n: s = s.replace('html,body{height', css + '\nhtml,body{height', 1)
open(p, 'w').write(s)
