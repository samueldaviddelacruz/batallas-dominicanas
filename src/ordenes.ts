/* El menú de una unidad: qué puede hacer, qué enemigos alcanza con cada orden y dónde cabe sin taparlos. */
import * as E from './engine';
import type { Pos, State, Unit } from './engine';

export type Orden = 'mover' | 'atacar' | 'metralla' | 'bala';
export interface Opcion { readonly id: Orden; readonly nombre: string; readonly nota: string; readonly hay: boolean }

const NOMBRES: Readonly<Record<Orden, string>> = { mover: 'Mover', atacar: 'Atacar', metralla: 'Metralla', bala: 'Bala' };
export const nombreDe = (o: Orden): string => NOMBRES[o];
/** Qué hacer después de elegir una orden. */
export const PASO: Readonly<Record<Orden, readonly [hay: string, nadie: string]>> = {
  mover: ['Toca una casilla clara.', 'No tiene adónde ir.'],
  atacar: ['Toca un enemigo marcado.', 'No alcanza a nadie este turno.'],
  metralla: ['Toca un enemigo marcado.', 'Nadie a 2 casillas. Déjalos venir.'],
  bala: ['Toca un enemigo marcado.', 'Nadie a 3 casillas.'],
};

/** Los enemigos que alcanza con esa orden. En el cañón decide la distancia, con la misma regla del combate. */
export function alcanza(s: State, u: Unit, reach: readonly Pos[], o: Orden): Unit[] {
  if (o === 'mover') return [];
  if (o === 'atacar') return s.units.filter(d => d.side !== u.side && reach.some(t => E.targets(s, u, t).includes(d)));
  return E.targets(s, u, u).filter(d => E.forecast(s, u, u, d).grape === (o === 'metralla'));
}
export function ordenesDe(s: State, u: Unit, reach: readonly Pos[]): Opcion[] {
  const gun = u.type === 'art', libre = reach.some(t => t.x !== u.x || t.y !== u.y);
  const op = (id: Orden, si: string, no: string, hay = alcanza(s, u, reach, id).length > 0): Opcion => ({ id, nombre: NOMBRES[id], nota: hay ? si : no, hay });
  return [
    op('mover', gun ? 'Y no dispara' : '', 'Sin espacio', libre),
    ...(gun ? [op('metralla', '2 casillas, mucho daño', 'Nadie a 2 casillas'), op('bala', '3 casillas, poco daño', 'Nadie a 3 casillas')] : [op('atacar', '', 'Nadie a tiro')]),
  ];
}

/* ---------- Dónde va ---------- */
export interface Caja { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
const cruce = (a: Caja, b: Caja): number => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
/** El hueco junto a `unidad` que menos tapa: ni a ella, ni a los enemigos que puede atacar y, si se puede, tampoco las casillas adonde puede ir. */
export function hueco(dentro: Caja, menu: { readonly w: number; readonly h: number }, unidad: Caja, enemigos: readonly Caja[], casillas: readonly Caja[] = []): Pos {
  const { w, h } = menu, aire = 8, cx = unidad.x + unidad.w / 2, cy = unidad.y + unidad.h / 2;
  const xs = [unidad.x - w - aire, unidad.x + unidad.w + aire, cx - w / 2], ys = [cy - h / 2, unidad.y - h - aire, unidad.y + unidad.h + aire, unidad.y, unidad.y + unidad.h - h];
  let mejor = { v: Infinity, x: 0, y: 0 };
  for (const x0 of xs) for (const y0 of ys) {
    const x = Math.max(dentro.x, Math.min(dentro.x + dentro.w - w, x0)), y = Math.max(dentro.y, Math.min(dentro.y + dentro.h - h, y0)), c = { x, y, w, h };
    const v = cruce(c, unidad) * 3 + enemigos.reduce((n, e) => n + cruce(c, e), 0) + casillas.reduce((n, e) => n + cruce(c, e), 0) * 0.3 + Math.hypot(x + w / 2 - cx, y + h / 2 - cy);
    if (v < mejor.v) mejor = { v, x, y };
  }
  return { x: mejor.x, y: mejor.y };
}
