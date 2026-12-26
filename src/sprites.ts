/* Arte provisional dibujado por código (16x16). Uniformes sin verificar. */
import type { Side, Tile, UnitType } from './engine';
import type { VozId } from './datos';

type Pincel = (color: string, x: number, y: number, w: number, h: number) => void;
interface Ropa { readonly coat: string; readonly trim: string; readonly pants: string; readonly hat: string; readonly skin: string; readonly beard?: string; readonly flag?: true }
/** Quien puede aparecer de pie en el mapa durante una escena. */
export type Figura = 'tono' | 'imbert' | 'enviado' | 'nuestro';

const cache = new Map<string, HTMLCanvasElement>();
/* Dibuja una sola vez cada imagen de 16x16 y la guarda. */
function guardada(clave: string, pinta: (r: Pincel) => void): HTMLCanvasElement {
  const ya = cache.get(clave);
  if (ya) return ya;
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d');
  if (!g) throw new Error('el navegador no puede dibujar en canvas');
  pinta((color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); });
  cache.set(clave, c);
  return c;
}
const P: Readonly<Record<Side, Ropa>> = {
  dr: { coat: '#f3ead2', trim: '#c8202f', pants: '#8a6a45', hat: '#e2b84f', skin: '#8f5a3a' },
  ht: { coat: '#28418f', trim: '#e04848', pants: '#d8d8d0', hat: '#1b2348', skin: '#5b3826' },
};
// Personajes de las escenas. No conocemos el aspecto real de López ni el uniforme de nadie.
const GENTE: Readonly<Record<Figura | VozId, Ropa>> = {
  tono: { coat: '#f3ead2', trim: '#7a5230', pants: '#5d6f7d', hat: '#2a1a12', skin: '#8f5a3a' },
  viejo: { coat: '#dfe3dc', trim: '#7a5230', pants: '#4b4b46', hat: '#e2b84f', skin: '#8f5a3a', beard: '#eef0ee' },
  lopez: { coat: '#f3ead2', trim: '#c8202f', pants: '#8a6a45', hat: '#8a6a30', skin: '#b07a52' },
  imbert: { coat: '#2f4a73', trim: '#c8202f', pants: '#e8e2d0', hat: '#1b2348', skin: '#d3a07a' },
  enviado: { coat: '#28418f', trim: '#e04848', pants: '#d8d8d0', hat: '#1b2348', skin: '#5b3826', flag: true },
  nuestro: { coat: '#f3ead2', trim: '#c8202f', pants: '#8a6a45', hat: '#e2b84f', skin: '#8f5a3a' },
};
function man(pinta: Pincel, p: Ropa, x: number, y: number, tall = false): void {
  const r: Pincel = (c, a, b, w, h) => pinta(c, x + a, y + b, w, h);
  r(p.skin, 1, 2, 3, 2); r(p.hat, 0, 1, 5, 1); r(p.hat, 1, tall ? -1 : 0, 3, tall ? 2 : 1);
  if (tall) r(p.trim, 2, -2, 1, 1);
  r(p.coat, 0, 4, 5, 3); r(p.trim, 0, 6, 5, 1); r(p.pants, 1, 7, 1, 3); r(p.pants, 3, 7, 1, 3);
}
const sombra = (r: Pincel) => r('rgba(0,0,0,.28)', 2, 14, 12, 1);

export const figura = (k: Figura): HTMLCanvasElement => guardada('G' + k, r => {
  const p = GENTE[k];
  sombra(r); man(r, p, 5, 4);
  if (p.flag) { r('#6d4524', 11, 1, 1, 12); r('#fff', 12, 1, 4, 4); }
});

export const sprite = (type: UnitType, side: Side): HTMLCanvasElement => guardada(type + side, r => {
  const p = P[side];
  sombra(r);
  if (type === 'inf' || type === 'gren') {
    const t = type === 'gren';
    man(r, p, 2, 4, t); man(r, p, 8, 4, t);
    r('#3a2a1c', 7, 3, 1, 9); r('#cfd4d8', 7, 1, 1, 2); r('#3a2a1c', 13, 3, 1, 9); r('#cfd4d8', 13, 1, 1, 2);
  } else if (type === 'and') {
    man(r, p, 2, 4); man(r, p, 8, 4);
    r('#7a5230', 7, 1, 1, 12); r('#e9eef0', 7, 0, 1, 3); r('#7a5230', 13, 1, 1, 12); r('#e9eef0', 13, 0, 1, 3);
    r(p.trim, 6, 3, 1, 1); r(p.trim, 12, 3, 1, 1);
  } else if (type === 'cav') {
    r('#6b4226', 3, 8, 9, 4); r('#6b4226', 11, 5, 2, 4); r('#6b4226', 12, 5, 3, 2); r('#2c1a10', 2, 8, 1, 4);
    r('#4d2e1a', 4, 12, 1, 3); r('#4d2e1a', 10, 12, 1, 3);
    r(p.coat, 6, 4, 4, 4); r(p.trim, 6, 7, 4, 1); r(p.skin, 7, 2, 3, 2); r(p.hat, 6, 1, 5, 1); r(p.hat, 7, 0, 3, 1);
    r('#e9eef0', 11, 1, 1, 4);
  } else {
    r('#2b2d31', 5, 3, 3, 8); r('#4a4d54', 5, 3, 1, 8); r('#17181b', 4, 2, 5, 1);
    r('#6d4524', 3, 9, 7, 3); r('#3c2412', 1, 8, 2, 6); r('#3c2412', 10, 8, 2, 6);
    r('#a5774a', 1, 10, 2, 1); r('#a5774a', 10, 10, 2, 1);
    r(p.skin, 13, 5, 2, 2); r(p.hat, 12, 4, 4, 1); r(p.coat, 12, 7, 3, 3); r(p.pants, 13, 10, 1, 4);
  }
});

export const retrato = (k: VozId): HTMLCanvasElement => guardada('R' + k, r => {
  const p = GENTE[k];
  r('#8fae55', 0, 0, 16, 16); r('#b9cfd6', 0, 0, 16, 8);
  r(p.coat, 2, 12, 12, 4); r(p.trim, 7, 12, 2, 4);
  r(p.skin, 6, 10, 4, 3); r(p.skin, 4, 4, 8, 7);
  r(p.hat, 4, 2, 8, 3); if (k !== 'tono') r(p.hat, /imbert|enviado/.test(k) ? 3 : 1, 4, /imbert|enviado/.test(k) ? 10 : 14, 1);
  r('#1b1512', 6, 6, 1, 1); r('#1b1512', 9, 6, 1, 1);
  if (p.beard) { r(p.beard, 4, 8, 8, 3); r(p.beard, 5, 11, 6, 1); }
  r('#5a2f22', 6, 9, 4, 1);
});

const COL: Readonly<Record<Tile, string>> = { '.': '#8fae55', r: '#c8a76a', w: '#7f9f4b', '~': '#3f86a8', t: '#7c5b3a', F: '#a99b84', C: '#c9b48e', c: '#879a5b' };
export const suelo = (ch: Tile, x: number, y: number): HTMLCanvasElement => guardada('T' + ch + x + '_' + y, r => {
  let n = (x * 73 + y * 151 + 7) % 9973; const rnd = (m: number): number => (n = (n * 137 + 41) % 9973) % m;
  r(COL[ch], 0, 0, 16, 16);
  const speck = (col: string, q: number): void => { for (let i = 0; i < q; i++) r(col, rnd(15), rnd(15), 1 + rnd(2), 1); };
  if (ch === '.') { speck('#7f9f4b', 7); speck('#a3c066', 4); }
  if (ch === 'r') { speck('#b5935a', 7); speck('#d9bd84', 4); }
  if (ch === '~') { speck('#67a9c4', 7); speck('#2f6f90', 5); }
  if (ch === 'w') ([[1, 3], [8, 1], [5, 8], [11, 9]] as const).forEach(([a, b]) => { r('#5a3a20', a + 2, b + 4, 1, 3); r('#2f6334', a, b, 5, 4); r('#478546', a + 1, b, 3, 2); });
  if (ch === 't') { r('#a37b50', 0, 0, 16, 4); r('#4f3822', 0, 5, 16, 7); for (let i = 0; i < 16; i += 4) r('#c39a67', i, 2, 2, 5); }
  if (ch === 'F') { r('#d1c5ad', 0, 0, 16, 3); for (let i = 0; i < 16; i += 5) r('#857864', i + 3, 0, 2, 3); r('#857864', 0, 14, 16, 2); r('#bdb09a', 2, 5, 12, 8); }
  if (ch === 'C') { r('#e6d3ad', 2, 6, 12, 8); r('#b4472f', 1, 3, 14, 4); r('#8f3422', 1, 6, 14, 1); r('#5c3b22', 7, 9, 3, 5); r('#4d7b8c', 3, 9, 2, 2); r('#4d7b8c', 11, 9, 2, 2); }
  if (ch === 'c') ([[3, 3], [10, 2], [6, 9], [12, 10]] as const).forEach(([a, b]) => { r('#d9d9cf', a, b, 1, 5); r('#d9d9cf', a - 1, b + 1, 3, 1); });
});
