/* Reglas del juego. Sin DOM: las usan la interfaz (src/ui.ts) y las pruebas.
   Los tipos describen solo situaciones posibles: una que no debe existir no compila. */
export type Side = 'dr' | 'ht';
export type UnitType = 'inf' | 'gren' | 'cav' | 'and' | 'art';
export type Tile = '.' | 'r' | 'w' | '~' | 't' | 'F' | '#' | 'C' | 'c';
export interface Pos { readonly x: number; readonly y: number }

/** Unidades con un papel propio en el relato. Se buscan por esto y nunca por su nombre, que es solo un texto. */
export type Quien = 'lopez' | 'michel';
interface UnitBase {
  readonly id: number;
  readonly type: UnitType;
  readonly name: string;
  readonly bonus: number;
  readonly quien: Quien | null;
  x: number;
  y: number;
  hp: number;
  done: boolean;
}
export interface DominicanUnit extends UnitBase { readonly side: 'dr' }
/** `joining`: la unidad cruza hacia la derecha para juntarse con la otra columna. */
export interface HaitianUnit extends UnitBase { readonly side: 'ht'; joining?: boolean }
export type Unit = DominicanUnit | HaitianUnit;

/** Cada final tiene solo sus causas: no se puede ganar porque cayó la ciudad. */
export type Outcome =
  | { readonly win: true; readonly why: 'rechazo' | 'tiempo' }
  | { readonly win: false; readonly why: 'ciudad' | 'fuertes' };

export interface State {
  turn: number;
  units: Unit[];
  nextId: number;
  over: Outcome | null;
  lost: number;
  killed: number;
  fled: number;
  /** Los cañones dominicanos ya dispararon. */
  guns: boolean;
  /** Movimientos dominicanos que aún se pueden deshacer, del más viejo al más nuevo. Un ataque o el fin del turno los hace definitivos. */
  moves: { readonly id: number; readonly from: Pos }[];
}

/** Un ataque es normal, una carga o metralla; nunca carga y metralla a la vez. */
export type Style =
  | { readonly charge: false; readonly grape: false }
  | { readonly charge: true; readonly grape: false }
  | { readonly charge: false; readonly grape: true };
/** A una carga nadie responde, y solo la metralla hiere alrededor. */
export type Forecast = { readonly dmg: number } & (
  | { readonly charge: false; readonly grape: false; readonly counter: number; readonly splash: readonly [] }
  | { readonly charge: true; readonly grape: false; readonly counter: 0; readonly splash: readonly [] }
  | { readonly charge: false; readonly grape: true; readonly counter: number; readonly splash: readonly { readonly id: number; readonly dmg: number }[] });

export type MoveEvent = { readonly t: 'move'; readonly id: number; readonly path: readonly Pos[] };
export type AttackEvent = Style & {
  readonly t: 'attack'; readonly id: number; readonly type: UnitType; readonly side: Side;
  readonly from: Pos; readonly to: Pos; readonly splash: number;
};
export type HitEvent = {
  readonly t: 'hit'; readonly id: number; readonly x: number; readonly y: number;
  readonly n: number; readonly dead: boolean; readonly river: boolean; readonly side: Side;
};
export type FleeEvent = { readonly t: 'flee'; readonly id: number; readonly from: Pos; readonly to: Pos };
export type GameEvent = MoveEvent | AttackEvent | HitEvent | FleeEvent;

/** Casilla alcanzable, con lo que cuesta llegar y por dónde se llega. */
export interface Step extends Pos { readonly cost: number; readonly prev: Step | null }

type Placement = readonly [type: UnitType, x: number, y: number, name?: string, bonus?: number, quien?: Quien];
export interface Wave {
  readonly side: 'izquierdo' | 'derecho';
  readonly join?: true;
  readonly units: readonly Placement[];
}

export const W = 13, H = 14, MAX_TURN = 10;
// Oeste arriba en estas filas. En pantalla el mapa va girado (campo.ts).
// Cada fuerte ocupa 3x3: murallas alrededor, el cañón en el centro y una entrada al frente y otra atrás.
export const MAP: readonly string[] = [
  '~.r...r...r..',
  '~.r.w.r.w.r..',
  '~.r...r...r.w',
  '~wr...r.w.r..',
  '~cr.w.r...r..',
  '~cr...r...r..',
  '~.r...r...r..',
  '~#r#.#r#.#r#.',
  '~#F#t#F#t#F#t',
  '~#r#.#r#.#r#.',
  '~.r...r...r..',
  '~.rrrrrrrrr.w',
  '~....CCC.....',
  '~....CCC.....',
];
export const TERRAIN: Readonly<Record<Tile, { readonly name: string; readonly cost: number; readonly def: number }>> = {
  '.': { name: 'Sabana', cost: 1, def: 0 },
  'r': { name: 'Camino', cost: 1, def: 0 },
  'w': { name: 'Monte', cost: 2, def: 1 },
  '~': { name: 'Río Yaque del Norte', cost: 3, def: -2 },
  't': { name: 'Foso', cost: 1, def: 2 },
  'F': { name: 'Fuerte', cost: 1, def: 3 },
  '#': { name: 'Muralla', cost: Infinity, def: 0 },
  'C': { name: 'Santiago', cost: 1, def: 2 },
  'c': { name: 'Cementerio viejo', cost: 1, def: 2 },
};
/** Columna del centro: la del fuerte Patria y la ciudad. */
export const CENTRO = 6;
export interface Fuerte extends Pos { readonly name: string }
export const FORTS: readonly Fuerte[] = [{ x: 2, y: 8, name: 'Libertad' }, { x: 6, y: 8, name: 'Patria' }, { x: 10, y: 8, name: 'Dios' }];
export const TYPES: Readonly<Record<UnitType, { readonly name: string; readonly atk: number; readonly move: number; readonly range: number }>> = {
  inf: { name: 'Infantería', atk: 5, move: 3, range: 1 },
  gren: { name: 'Granaderos', atk: 6, move: 3, range: 1 },
  cav: { name: 'Caballería', atk: 6, move: 5, range: 1 },
  and: { name: 'Andulleros', atk: 5, move: 4, range: 1 },
  art: { name: 'Artillería', atk: 4, move: 1, range: 3 },
};
/** De cerca, el cañón pega mucho más y hiere también a los que van pegados al blanco. Decide la batalla, como en 1844 según Beras: lo vigila tests/sim.test.ts.
    Si cambia `alcance`, cambia también los textos que dicen «2 casillas» (ui.ts y ordenes.ts). */
const METRALLA = { alcance: 2, golpe: 5, alrededor: 4 } as const;
const DR: readonly Placement[] = [
  ['art', 2, 8, 'Libertad · cañón de a dos', -1], ['art', 6, 8, 'Cañón de Patria'], ['art', 10, 8, 'López · cañón de a ocho', 1, 'lopez'],
  ['and', 1, 6, 'Valerio · Sabana Iglesia'], ['inf', 4, 8, 'Tropas de La Vega'],
  ['inf', 12, 8, 'Batallón La Flor'], ['inf', 8, 8, 'Pelletier'],
  ['inf', 6, 10, 'Michel · reserva', 0, 'michel'], ['inf', 6, 12, 'Salcedo · San Luis'],
];
// Parte de Imbert: tres ataques por la izquierda; luego se juntan y atacan la derecha.
export const WAVES: Readonly<Record<number, Wave>> = {
  1: { side: 'izquierdo', units: [['cav', 3, 1], ['cav', 2, 1], ['inf', 3, 0], ['inf', 2, 0]] },
  3: { side: 'izquierdo', units: [['inf', 3, 1], ['inf', 3, 0], ['gren', 2, 1], ['inf', 2, 0], ['inf', 4, 0]] },
  4: { side: 'izquierdo', units: [['gren', 3, 1], ['inf', 3, 0], ['inf', 2, 1], ['inf', 2, 0], ['gren', 4, 0], ['inf', 5, 0]] },
  6: { side: 'derecho', join: true, units: [['inf', 10, 1], ['inf', 10, 0], ['gren', 9, 0], ['gren', 9, 1], ['inf', 11, 1]] },
  7: { side: 'derecho', units: [['gren', 10, 1], ['gren', 9, 1], ['inf', 10, 0], ['inf', 9, 0], ['inf', 11, 0], ['gren', 11, 1]] },
};
const LAST_WAVE = Math.max(...Object.keys(WAVES).map(Number));
/** Una casilla como texto, para guardarla en un Set o un Map. Solo se hace y se lee aquí. */
export type Clave = `${number},${number}`;
export const clave = (x: number, y: number): Clave => `${x},${y}`;
export const deClave = (k: Clave): Pos => { const [x = 0, y = 0] = k.split(',').map(Number); return { x, y }; };

const isTile = (c: string): c is Tile => c in TERRAIN;
// El mapa se revisa una vez al cargar; después, toda casilla de dentro es válida.
const GRID: readonly (readonly Tile[])[] = MAP.map((row, y) => {
  const tiles = [...row].filter(isTile);
  if (tiles.length !== W || row.length !== W) throw new Error(`fila ${y} del mapa inválida: ${row}`);
  return tiles;
});
if (GRID.length !== H) throw new Error(`el mapa debe tener ${H} filas`);
export function tile(x: number, y: number): Tile {
  const c = GRID[y]?.[x];
  if (!c) throw new Error(`casilla fuera del mapa: ${x},${y}`);
  return c;
}
function first<T>(list: readonly T[]): T {
  const [a] = list;
  if (a === undefined) throw new Error('lista vacía');
  return a;
}

export const terr = (x: number, y: number) => TERRAIN[tile(x, y)];
export const unitAt = (s: State, x: number, y: number): Unit | undefined => s.units.find(u => u.x === x && u.y === y);
export const byId = (s: State, id: number): Unit | undefined => s.units.find(u => u.id === id);
export const dist = (a: Pos, b: Pos): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const N: readonly (readonly [number, number])[] = [[0, 1], [1, 0], [-1, 0], [0, -1]];
const inside = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < W && y < H;

function add(s: State, side: Side, [type, x, y, name, bonus, quien]: Placement): void {
  if (unitAt(s, x, y)) {
    const free: Pos[] = [];
    for (let yy = 0; yy < 3; yy++) for (let xx = 1; xx < W; xx++) if (!unitAt(s, xx, yy)) free.push({ x: xx, y: yy });
    if (!free.length) return;
    free.sort((a, b) => dist(a, { x, y }) - dist(b, { x, y }));
    ({ x, y } = first(free));
  }
  s.units.push({ id: s.nextId++, side, type, x, y, hp: 10, done: false, name: name || TYPES[type].name, bonus: bonus || 0, quien: quien ?? null });
}
export function create(): State {
  const s: State = { turn: 1, units: [], nextId: 1, over: null, lost: 0, killed: 0, fled: 0, guns: false, moves: [] };
  DR.forEach(d => add(s, 'dr', d));
  spawn(s);
  return s;
}
function spawn(s: State): Wave | null {
  const w = WAVES[s.turn];
  if (w && w.join) s.units.forEach(u => { if (u.side === 'ht' && u.x < CENTRO) u.joining = true; });
  if (w) w.units.forEach(u => add(s, 'ht', u));
  return w || null;
}
export function clock(turn: number): string {
  const m = 12 * 60 + (turn - 1) * 30, h = Math.floor(m / 60);
  return (h > 12 ? h - 12 : h) + ':' + String(m % 60).padStart(2, '0') + ' p. m.';
}
/** Todo lo que alcanza a recorrer, también las casillas de los suyos, donde puede pasar pero no quedarse. */
function recorre(s: State, u: Unit): Step[] {
  const start: Step = { x: u.x, y: u.y, cost: 0, prev: null };
  const best = new Map<Clave, Step>([[clave(u.x, u.y), start]]);
  const q = [start];
  for (let c = q.shift(); c; c = q.sort((a, b) => a.cost - b.cost).shift()) {
    for (const [dx, dy] of N) {
      const x = c.x + dx, y = c.y + dy;
      if (!inside(x, y)) continue;
      const o = unitAt(s, x, y);
      if (o && o.side !== u.side) continue;
      const cost = c.cost + terr(x, y).cost, k = clave(x, y), old = best.get(k);
      if (cost > TYPES[u.type].move || (old && old.cost <= cost)) continue;
      const step: Step = { x, y, cost, prev: c };
      best.set(k, step);
      q.push(step);
    }
  }
  return [...best.values()];
}
export const reachable = (s: State, u: Unit): Step[] => recorre(s, u).filter(t => { const o = unitAt(s, t.x, t.y); return !o || o.id === u.id; });
/** Va camino de la otra columna: se mueve, pero no ataca. */
export const cruza = (u: Unit): boolean => u.side === 'ht' && !!u.joining && u.x < 8;
/** Lo que un enemigo puede hacer en su próximo turno. Cuenta las casillas de los suyos, que quizá se muevan antes que él. */
export function amenaza(s: State, u: Unit): { readonly pasos: readonly Step[]; readonly fuego: ReadonlySet<Clave>; readonly blancos: readonly Unit[] } {
  const pasos = recorre(s, u), fuego = new Set<Clave>(), blancos = new Set<Unit>();
  if (!cruza(u)) for (const t of pasos) {
    targets(s, u, t).forEach(d => blancos.add(d));
    if (canHit(u, t, t)) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      if (tile(x, y) !== '#' && dist(t, { x, y }) <= TYPES[u.type].range) fuego.add(clave(x, y));
  }
  return { pasos, fuego, blancos: [...blancos] };
}
function canHit(u: Unit, from: Pos, d: Pos): boolean {
  if (u.type === 'art' && (from.x !== u.x || from.y !== u.y)) return false;
  return dist(from, d) <= TYPES[u.type].range;
}
export const targets = (s: State, u: Unit, from: Pos): Unit[] => s.units.filter(d => d.side !== u.side && canHit(u, from, d));

function hit(a: Unit, hp: number, d: Unit, dPos: Pos, extra = 0): number {
  const t = terr(dPos.x, dPos.y);
  let base = TYPES[a.type].atk + a.bonus + extra;
  if (a.type === 'cav' && d.type === 'and') base -= 2;
  return Math.max(1, Math.round(base * (0.4 + 0.06 * hp) * (1 - 0.12 * t.def)));
}
/** De `from` a `d`, este cañón dispara metralla y no bala. */
export const conMetralla = (a: Unit, from: Pos, d: Pos): boolean => a.type === 'art' && dist(from, d) <= METRALLA.alcance;
function style(a: Unit, from: Pos, d: Unit): Style {
  if (a.type === 'and' && dist(a, from) >= 2) return { charge: true, grape: false };
  if (conMetralla(a, from, d)) return { charge: false, grape: true };
  return { charge: false, grape: false };
}
/** El cañón que puede disparar metralla ahora a más enemigos, y el que tiene más cerca. */
export function aTiroDeMetralla(s: State): { readonly canon: Unit; readonly blanco: Unit } | null {
  const [mejor] = s.units.filter(u => u.side === 'dr' && u.type === 'art' && !u.done)
    .map(canon => ({ canon, cerca: targets(s, canon, canon).filter(d => style(canon, canon, d).grape).sort((a, b) => dist(a, canon) - dist(b, canon)) }))
    .sort((a, b) => b.cerca.length - a.cerca.length);
  const blanco = mejor?.cerca[0];
  return mejor && blanco ? { canon: mejor.canon, blanco } : null;
}
export function forecast(s: State, a: Unit, from: Pos, d: Unit): Forecast {
  const r = dist(from, d), st = style(a, from, d);
  const dmg = Math.min(d.hp, hit(a, a.hp, d, d, (st.charge ? 4 : 0) + (st.grape ? METRALLA.golpe : 0)));
  const left = d.hp - dmg;
  if (st.charge) return { dmg, ...st, counter: 0, splash: [] };
  const counter = left > 0 && r === 1 && d.type !== 'art' ? Math.min(a.hp, Math.max(1, Math.round(hit(d, left, a, from) * 0.7))) : 0;
  if (!st.grape) return { dmg, ...st, counter, splash: [] };
  return { dmg, ...st, counter, splash: s.units.filter(o => o.side === d.side && o.id !== d.id && dist(o, d) === 1).map(o => ({ id: o.id, dmg: Math.min(o.hp, METRALLA.alrededor) })) };
}
function hurt(s: State, u: Unit, n: number, ev: GameEvent[]): void {
  u.hp -= n;
  ev.push({ t: 'hit', id: u.id, x: u.x, y: u.y, n, dead: u.hp <= 0, river: tile(u.x, u.y) === '~', side: u.side });
  if (u.hp <= 0) {
    s.units = s.units.filter(o => o !== u);
    if (u.side === 'dr') s.lost++; else s.killed++;
  }
}
/* Mueve la unidad y, si hay blanco, ataca. Devuelve los sucesos para animarlos. */
export function act(s: State, id: number, to: Pos, targetId?: number | null): GameEvent[] {
  const u = byId(s, id), ev: GameEvent[] = [];
  if (!u || u.done || s.over) return ev;
  const dest = reachable(s, u).find(t => t.x === to.x && t.y === to.y);
  if (!dest) return ev;
  const d = targetId ? byId(s, targetId) : null;
  if (targetId && (!d || d.side === u.side || !canHit(u, to, d))) return ev;
  // Se calcula antes de mover: la carga depende de lo avanzado.
  const attack = d ? { d, f: forecast(s, u, to, d), st: style(u, to, d) } : null;
  if (attack) s.moves = [];
  else if (u.side === 'dr') s.moves.push({ id, from: { x: u.x, y: u.y } });
  if (dest.prev) {
    const path: Pos[] = [];
    for (let c: Step | null = dest; c; c = c.prev) path.unshift({ x: c.x, y: c.y });
    ev.push({ t: 'move', id, path });
    u.x = to.x; u.y = to.y;
  }
  if (attack) {
    const { d, f, st } = attack;
    ev.push({ t: 'attack', id, type: u.type, side: u.side, from: { x: u.x, y: u.y }, to: { x: d.x, y: d.y }, ...st, splash: f.splash.length });
    hurt(s, d, f.dmg, ev);
    f.splash.forEach(p => { const o = byId(s, p.id); if (o) hurt(s, o, p.dmg, ev); });
    if (f.counter) hurt(s, u, f.counter, ev);
    // Al abrir fuego los cañones, la caballería haitiana huye y no vuelve.
    if (u.type === 'art' && !s.guns) {
      s.guns = true;
      s.units.filter(o => o.type === 'cav' && o.side === 'ht').forEach(o => {
        ev.push({ t: 'flee', id: o.id, from: { x: o.x, y: o.y }, to: { x: o.x, y: -1 } });
        s.units = s.units.filter(k => k !== o);
        s.fled++;
      });
    }
  }
  u.done = true;
  check(s);
  return ev;
}
/* Deshace el último movimiento (o espera). Se deshacen en orden inverso, así que la casilla de origen siempre está libre. */
export function undo(s: State): GameEvent[] {
  const m = s.over ? undefined : s.moves.pop(), u = m && byId(s, m.id);
  if (!m || !u) return [];
  const now = { x: u.x, y: u.y };
  u.x = m.from.x; u.y = m.from.y; u.done = false;
  return dist(now, m.from) ? [{ t: 'move', id: u.id, path: [now, m.from] }] : [];
}
function check(s: State): void {
  if (s.over) return;
  const ht = s.units.filter(u => u.side === 'ht');
  if (ht.some(u => tile(u.x, u.y) === 'C')) s.over = { win: false, why: 'ciudad' };
  else if (ht.filter(u => tile(u.x, u.y) === 'F').length >= 2) s.over = { win: false, why: 'fuertes' };
  else if (!ht.length && s.turn >= LAST_WAVE) s.over = { win: true, why: 'rechazo' };
}
/* Costo de llegar a la ciudad desde cada casilla. */
function goalMap(s: State, u: Unit): (p: Pos) => number {
  const d = new Map<Clave, number>(), q: { x: number; y: number; c: number }[] = [];
  const cost = (p: Pos): number => d.get(clave(p.x, p.y)) ?? Infinity;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (tile(x, y) === 'C') { d.set(clave(x, y), 0); q.push({ x, y, c: 0 }); }
  for (let c = q.shift(); c; c = q.sort((a, b) => a.c - b.c).shift()) {
    if (c.c > cost(c)) continue;
    const o = unitAt(s, c.x, c.y);
    const step = c.c + terr(c.x, c.y).cost + (o && o.side !== u.side ? 4 : 0);
    for (const [dx, dy] of N) {
      const x = c.x + dx, y = c.y + dy;
      if (inside(x, y) && cost({ x, y }) > step) { d.set(clave(x, y), step); q.push({ x, y, c: step }); }
    }
  }
  return cost;
}
export function enemyStep(s: State): GameEvent[] | null {
  if (s.over) return null;
  const u = s.units.filter((o): o is HaitianUnit => o.side === 'ht' && !o.done).sort((a, b) => b.y - a.y || a.id - b.id)[0];
  if (!u) return null;
  const tiles = reachable(s, u);
  if (u.joining) {
    if (!cruza(u)) u.joining = false;
    else {
      const d = (t: Pos) => Math.abs(t.x - 10) + Math.max(0, t.y - 4);
      return act(s, u.id, first(tiles.slice().sort((a, b) => d(a) - d(b) || a.cost - b.cost)));
    }
  }
  const city = tiles.find(t => tile(t.x, t.y) === 'C');
  if (city) return act(s, u.id, city);
  let best: { v: number; t: Step; d: Unit } | null = null;
  for (const t of tiles) for (const d of targets(s, u, t)) {
    const f = forecast(s, u, t, d);
    const v = f.dmg + (f.dmg >= d.hp ? 6 : 0) - f.counter * 0.5 + terr(t.x, t.y).def * 0.6 + (d.type === 'art' ? 1.5 : 0);
    if (!best || v > best.v) best = { v, t, d };
  }
  if (best) return act(s, u.id, best.t, best.d.id);
  const g = goalMap(s, u);
  tiles.sort((a, b) => g(a) - g(b) || a.cost - b.cost);
  return act(s, u.id, first(tiles));
}
export function startEnemy(s: State): void { s.moves = []; s.units.forEach(u => { if (u.side === 'ht') u.done = false; }); }
export function nextTurn(s: State): Wave | null {
  if (s.over) return null;
  if (s.turn >= MAX_TURN) { s.over = { win: true, why: 'tiempo' }; return null; }
  s.turn++;
  s.units.forEach(u => {
    u.done = false;
    if (u.side === 'dr' && 'FC'.includes(tile(u.x, u.y))) u.hp = Math.min(10, u.hp + 1);
  });
  return spawn(s);
}
