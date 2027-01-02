/* Las batallas del mapa: cuáles hay, cuándo y dónde fueron, y cuáles se pueden jugar.
   Cada fecha, sitio y texto sale de docs/mapa.md (lo comprueba tests/misiones.test.ts). */
import type { Tag } from './datos';

/** Grados: longitud oeste y latitud norte. */
type Coord = readonly [lon: number, lat: number];
export interface Batalla {
  readonly lista: boolean;
  readonly nombre: string;
  readonly fecha: string;
  readonly texto: string;
  readonly tag: Tag;
  readonly sitio: Coord;
  /** Dónde se dibuja, si en su sitio no cabe: una línea de puntos la une con él. */
  readonly pieza?: Coord;
  /** Ancho de la pieza sin elegir, en centésimas del ancho del mapa. */
  readonly ancho: number;
  /** El nombre va encima, para no tapar a sus vecinas. */
  readonly arriba?: true;
}
/** En el orden en que ocurrieron. */
export const BATALLAS = {
  azua: { lista: false, nombre: 'Azua', fecha: '19 de marzo de 1844', tag: 'doc', sitio: [-70.73, 18.45], pieza: [-70.90, 18.05], ancho: 5.8,
    texto: 'Las tropas de Pedro Santana rechazaron a la columna haitiana del sur. Esa misma noche dejaron la ciudad y se retiraron hacia Baní.' },
  santiago: { lista: true, nombre: 'Santiago', fecha: '30 de marzo de 1844', tag: 'doc', sitio: [-70.70, 19.45], ancho: 11.5,
    texto: 'La columna haitiana del norte llega a la ciudad. Resiste hasta las cinco de la tarde.' },
  memiso: { lista: false, nombre: 'El Memiso', fecha: 'Fines de abril de 1844', tag: 'deb', sitio: [-70.57, 18.51], pieza: [-70.54, 18.69], ancho: 5, arriba: true,
    texto: 'Los haitianos subieron hacia El Maniel, hoy San José de Ocoa. Las tropas de Antonio Duvergé los rechazaron a pedradas desde las alturas. El día se discute: suele decirse que fue el 13.' },
  carreras: { lista: false, nombre: 'Las Carreras', fecha: '21 de abril de 1849', tag: 'doc', sitio: [-70.53, 18.35], pieza: [-70.22, 17.96], ancho: 3.3,
    texto: 'Haití volvió a invadir con Soulouque. Las tropas de Pedro Santana lo enfrentaron junto al río Ocoa.' },
  santome: { lista: false, nombre: 'Santomé', fecha: '22 de diciembre de 1855', tag: 'doc', sitio: [-71.27, 18.81], ancho: 3.8,
    texto: 'José María Cabral venció a las tropas de Soulouque en la sabana de Santomé, al oeste de San Juan.' },
} as const satisfies Record<string, Batalla>;
export type BatallaId = keyof typeof BATALLAS;
/** Las que se pueden jugar: al poner `lista: true`, no compila hasta que alguien sepa empezarla. */
export type Jugable = { [K in BatallaId]: (typeof BATALLAS)[K]['lista'] extends true ? K : never }[BatallaId];
export const IDS_BATALLA = Object.keys(BATALLAS) as readonly BatallaId[];
export const esJugable = (id: unknown): id is Jugable => IDS_BATALLA.some(k => k === id && BATALLAS[k].lista);

/** El encuadre de mapa.webp, en píxeles y grados: el mismo de pruebas/arte/mapa-1/hacer.py. */
export const MAPA = { w: 1200, h: 900, lon: -72.32, lat: 20.22, porGrado: 310, estrecha: 0.946 } as const;
export const enMapa = ([lon, lat]: Coord): { readonly x: number; readonly y: number } =>
  ({ x: (lon - MAPA.lon) * MAPA.porGrado * MAPA.estrecha, y: (MAPA.lat - lat) * MAPA.porGrado });

/** Las batallas ganadas, guardadas en el navegador. Lo que no se entienda se descarta. */
export function leeGanadas(txt: string | null): Set<Jugable> {
  let v: unknown;
  try { v = JSON.parse(txt ?? '[]'); } catch { v = []; }
  return new Set(Array.isArray(v) ? v.filter(esJugable) : []);
}
