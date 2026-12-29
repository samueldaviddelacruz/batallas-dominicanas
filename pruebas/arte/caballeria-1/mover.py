"""Arma moviendo.png (cuadros de 85 px, 9 columnas) con las animaciones del dragón. Uso: python3 -I mover.py objeto.zip
Filas: 0 trote, 4 sablazo, 8 caída, 12 victoria (suroeste), 13 galope. Cada grupo: sureste, suroeste, noroeste, noreste."""
import io, os, sys, zipfile
from PIL import Image
N = 85
z = zipfile.ZipFile(sys.argv[1]); nombres = sorted(z.namelist())
A = ['south-east', 'south-west', 'north-west', 'north-east']

def limpiar(im, donde):
    """Quita lo que está suelto y no es arma ni jinete: sangre, polvo y motas."""
    p = im.load(); visto = set(); grupos = []
    for y in range(N):
        for x in range(N):
            if (x, y) in visto or not p[x, y][3]: continue
            pila = [(x, y)]; visto.add((x, y)); g = []
            while pila:
                a, b = pila.pop(); g.append((a, b))
                for c in range(a - 1, a + 2):
                    for d in range(b - 1, b + 2):
                        if 0 <= c < N and 0 <= d < N and (c, d) not in visto and p[c, d][3]: visto.add((c, d)); pila.append((c, d))
            grupos.append(g)
    grupos.sort(key=len, reverse=True)
    for g in grupos[1:]:
        gris = sum(1 for q in g if max(p[q][:3]) - min(p[q][:3]) < 30 and max(p[q][:3]) > 80)
        if gris > len(g) * 0.3 and len(g) > 12: print('se queda', donde, len(g)); continue  # un trozo de sable
        print('se quita', donde, len(g))
        for q in g: p[q] = (0, 0, 0, 0)
    return im

def clip(texto, d, cols=range(9)):
    f = [n for n in nombres if n.startswith('animations/' + texto) and f'/{d}/' in n and n.endswith('.png')]
    assert len(f) == 9, (texto, d, len(f))
    return [limpiar(Image.open(io.BytesIO(z.read(f[c]))).convert('RGBA'), (texto[:24], d, c)) for c in cols]

TROTE, GALOPE = 'The_horse_trots_in_place_a_steady_looping_trot_l', 'The_frightened_horse_gallops'
SABLE, CAIDA, CAIDA_B = 'The_rider_raises_his_curved_sabre_above', 'The_rider_is_hit', 'The_rider_jerks_back'
DETRAS = 'Seen_from_behind_the_whole_time._The_'
filas = [
    clip(TROTE, A[0], range(2, 8)), clip(TROTE, A[1], range(8)), clip(TROTE, A[2], range(8)), clip(DETRAS + 'horse_trots', A[3], range(8)),
    clip(SABLE, A[0]), clip('The_rider_raises_his_curved_sabre_high', A[1], [0, 1, 2, 3, 4, 5, 5, 7, 8]), clip(DETRAS + 'rider_raises', A[2]), clip(SABLE, A[3]),
    clip(CAIDA_B, A[0]), clip(CAIDA, A[1]), clip(CAIDA_B, A[2]), clip(CAIDA, A[3]),
    clip('The_proud_horse', A[1]),
    clip(GALOPE, A[0], range(2, 8)), clip(GALOPE, A[1], range(2, 8)), clip(GALOPE, A[2], range(1, 8)), clip(DETRAS + 'horse_gallops', A[3], range(1, 8)),
]
# Pegado al dibujo: la sangre de la caída al noreste (las demás no tienen) y una nube de polvo en el galope.
for c, tope in ((1, 36), (2, 28), (3, 28)):
    p = filas[11][c].load()
    for y in range(25, 48):
        for x in range(tope):
            a = p[x, y]
            if a[3] and a[0] > 80 and a[1] < 60 and a[2] < 70: p[x, y] = (0, 0, 0, 0)
    limpiar(filas[11][c], ('sangre', c))
p = filas[16][1].load()
for y in range(72, N):
    for x in range(28, 46): p[x, y] = (0, 0, 0, 0)
o = Image.new('RGBA', (N * 9, N * len(filas)))
for r, f in enumerate(filas):
    for c, i in enumerate(f): o.paste(i, (c * N, r * N))
o.save(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'moviendo.png'))
