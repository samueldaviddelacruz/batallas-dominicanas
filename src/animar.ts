/* Qué cuadros tiene cada movimiento y cuánto dura cada uno. Solo datos y cuentas: no dibuja ni espera.
   Las hojas moviendo.png llevan los lados en filas seguidas: sureste, suroeste, noroeste, noreste. */
import type { Pos, Unit } from './engine';

/** Un cuadro de la hoja de movimientos. */
export interface Pose { readonly fila: number; readonly col: number }
export interface Clip {
  readonly fila: number;
  readonly cols: readonly number[];
  /** Milisegundos de cada cuadro. */
  readonly ms: readonly number[];
  /** Índice en que sale el tiro o llega el golpe. */
  readonly toca: number;
}
type Lado = 0 | 1 | 2 | 3;
type Clase = 'and' | 'tir' | 'inf' | 'gren' | 'cav' | 'art';
export const clase = (u: Unit): Clase => u.type === 'inf' && u.side === 'dr' ? 'tir' : u.type;
/** Hacia qué lado de la pantalla queda un rumbo del mapa. Sin rumbo, cada bando mira al otro. */
export function lado(u: Unit, rumbo?: Pos): Lado {
  return !rumbo || (!rumbo.x && !rumbo.y) ? (u.side === 'dr' ? 0 : 2) : hacia(rumbo);
}
export function hacia(rumbo: Pos): Lado {
  return Math.abs(rumbo.y) >= Math.abs(rumbo.x) ? (rumbo.y < 0 ? 0 : 2) : rumbo.x > 0 ? 1 : 3;
}
const CAMINA = 0, ATACA = 4, CAE = 8, CELEBRA = 12, GALOPE = 13, CORTO = 15; // filas (GALOPE, solo caballería; CORTO, solo cañón)
const TROTE = [6, 8, 8, 8], VUELTA_GALOPE = [6, 6, 7, 7]; // cuadros por vuelta, según el lado
const FILO = [70, 80, 80, 90, 130, 80, 130, 100, 80], TIRO = [100, 120, 160, 160, 120, 120, 120, 120, 100];
const CANONAZO = [120, 90, 110, 160, 150, 90, 100, 130, 150, 130, 130, 120, 160, 80, 220, 110, 160, 220, 110, 130, 140, 140, 160];
const TOCA: Readonly<Record<Clase, readonly [number, number, number, number]>> = {
  and: [5, 5, 3, 5], cav: [3, 4, 4, 4], inf: [5, 5, 3, 3], tir: [5, 5, 3, 3], gren: [4, 5, 3, 3], art: [5, 5, 5, 5],
};
const serie = (ms: readonly number[]): number[] => ms.map((_, i) => i);

/** Las piernas avanzan con la distancia, en casillas, no con el reloj. */
export function paso(u: Unit, rumbo: Pos | undefined, d: number, huye = false): Pose {
  const l = lado(u, rumbo);
  if (u.type !== 'cav') return { fila: CAMINA + l, col: Math.floor(d * 6) % 8 };
  return huye ? { fila: GALOPE + l, col: Math.floor(d * 4) % (VUELTA_GALOPE[l] ?? 6) } : { fila: CAMINA + l, col: Math.floor(d * 5) % (TROTE[l] ?? 8) };
}
/** Cuántas veces un pie ha llegado al suelo en `d` casillas: dos por cada vuelta de ocho cuadros. */
export const pisadas = (d: number): number => Math.floor(d * 6 / 4 + 0.5);
/** Alguien de las escenas, que no es una unidad. Primero van sus cuatro filas de pie. Sin `d`, no camina. */
export const persona = (rumbo: Pos, d: number | undefined, quieto: number): Pose => ({ fila: (d === undefined ? 0 : 4) + hacia(rumbo), col: (d === undefined ? quieto : Math.floor(d * 6)) % 8 });
/** `corto`: hay alguien justo delante del cañón, y el ayudante no sale a limpiarlo. */
export function ataque(u: Unit, rumbo: Pos, corto = false): Clip {
  const l = lado(u, rumbo), c = clase(u), todo = c === 'art' ? CANONAZO : c === 'and' || c === 'cav' ? FILO : TIRO, ms = corto && c === 'art' ? todo.slice(0, 9) : todo;
  return { fila: ATACA + l, cols: serie(ms), ms, toca: TOCA[c][l] };
}
export const finCorto = (u: Unit, rumbo: Pos): Clip => ({ fila: CORTO + lado(u, rumbo), cols: [0, 1, 2, 3, 4], ms: [140, 130, 130, 130, 160], toca: 0 });
/** El tambaleo con que empieza la caída, y vuelve a pararse. */
export function herida(u: Unit, rumbo?: Pos): Clip {
  const l = lado(u, rumbo), mas = u.type === 'and' && l === 1 ? 1 : 0;
  return { fila: CAE + l, cols: [1, 2, 2, 2, 2, 1].map(c => c + mas), ms: [90, 120, 90, 90, 120, 90], toca: 1 };
}
/** Cuánto se sacude el cuerpo en cada cuadro de `herida`, en píxeles del dibujo. */
export const SACUDE = [0, 0, 4, -3, 2, 0] as const;
export function caida(u: Unit, rumbo?: Pos): Clip {
  const ms = [80, 110, 120, 120, 120, 130, 120, 100, 500];
  return { fila: CAE + lado(u, rumbo), cols: serie(ms), ms, toca: 8 };
}
export function victoria(): Clip {
  const cols = [0, 1, 2, 3, 4, 5, 6, 7, 8, 4, 5, 6, 7, 8]; // el segundo grito empieza con el brazo ya arriba
  return { fila: CELEBRA, cols, ms: cols.map(c => [100, 80, 90, 110, 220, 120, 110, 120, 260][c] ?? 100), toca: 4 };
}
/** Lo que va por encima de las casillas de delante: el humo, y el ayudante ante la boca del cañón. */
export function encima(u: Unit, { fila, col }: Pose): Pose | null {
  if (u.type !== 'art') return null;
  if (fila === ATACA || fila === ATACA + 1) return { fila: fila + 9, col };
  return fila === CORTO || fila === CORTO + 1 ? { fila, col: col + 5 } : null;
}
