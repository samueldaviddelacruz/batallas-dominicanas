"""Junta los cuadros de bandera.py en una sola imagen. Uso: python3 rejilla.py carpeta, o python3 rejilla.py nuestra espana (banderas-1861.webp, volteadas: el asta queda a la izquierda)"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
C = 192; o = Image.new('RGBA', (14 * C, 15 * C))
for i, f in enumerate([f for c in sys.argv[1:] for f in sorted(Path(c).glob('*.png'))]):
    a = np.asarray(Image.open(f).convert('RGBA')).astype(float); a[..., :3] *= a[..., 3:] / 255   # premultiplicado: sin halo en el borde
    o.paste(Image.fromarray((a[:, ::-1] if len(sys.argv) > 2 else a).astype('uint8')).resize((C, C), Image.LANCZOS), (i % 14 * C, i // 14 * C))
o.save(Path(__file__).parent / ('banderas-1861.webp' if len(sys.argv) > 2 else 'bandera.webp'), quality=86, method=6, exact=True)
