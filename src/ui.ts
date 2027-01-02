/* Interfaz: dibujo, toques, animaciones y escenas. Las reglas están en engine.ts; los textos, en datos.ts. */
import * as E from './engine';
import type { GameEvent, HaitianUnit, Outcome, Pos, State, Step, Tile, Unit, UnitType } from './engine';
import { ESCENAS, FICHAS, FRASES, REAL, TAGS, VOCES } from './datos';
import type { EscenaInicial, Ficha, FichaId, FraseId, Linea, Movimiento, Ramal, VozId } from './datos';
import { crearCampo } from './campo';
import type { Actor, Efecto, Figura, Gesto, Habla, Marcas, Punto, Reparto, Toma, Toque } from './campo';
import { crearSonido, leeVolumen } from './sonido';
import { crearPortada } from './portada';
import { crearMapa } from './mapa';
import { leeGanadas } from './misiones';
import type { Jugable } from './misiones';
import { paraIntro, preparaIntro, verIntro } from './intro';
import { PASO, alcanza, hueco, nombreDe, ordenesDe } from './ordenes';
import type { Caja, Orden } from './ordenes';
import * as A from './animar';
import type { Clip } from './animar';

// Todo id de index.html que usa el juego, con su clase. Un id mal escrito no compila.
const IDS = {
  board: HTMLCanvasElement, cara: HTMLCanvasElement, dlg: HTMLDialogElement,
  cards: HTMLButtonElement, mute: HTMLButtonElement, leer: HTMLButtonElement, antes: HTMLButtonElement, luego: HTMLButtonElement,
  attack: HTMLButtonElement, wait: HTMLButtonElement, cancel: HTMLButtonElement, undo: HTMLButtonElement, end: HTMLButtonElement,
  todo: HTMLButtonElement, menos: HTMLButtonElement, mas: HTMLButtonElement, vistas: HTMLButtonElement, pista: HTMLButtonElement, saltar: HTMLButtonElement,
  clock: HTMLElement, wrap: HTMLElement, vista: HTMLElement, banner: HTMLElement, globo: HTMLElement, ordenes: HTMLElement, zoom: HTMLElement, panel: HTMLElement, info: HTMLElement,
  ficha: HTMLElement, completa: HTMLElement, paso: HTMLElement, cual: HTMLElement, escena: HTMLElement, bocadillo: HTMLElement, pico: HTMLElement, voz: HTMLElement, nota: HTMLElement, texto: HTMLElement,
  volumen: HTMLElement, volmus: HTMLInputElement, volefe: HTMLInputElement, callar: HTMLButtonElement,
  portada: HTMLElement, cielo: HTMLCanvasElement, titulo: HTMLElement, toca: HTMLButtonElement, jugar: HTMLButtonElement, opciones: HTMLButtonElement, banderin: HTMLButtonElement,
  intro: HTMLElement, lumbre: HTMLCanvasElement, subtitulo: HTMLElement, saltaintro: HTMLButtonElement, verintro: HTMLButtonElement,
  misiones: HTMLElement, mapa: HTMLElement, mision: HTMLElement, altitulo: HTMLButtonElement,
  avanza: HTMLElement, dlgbody: HTMLElement, dlgbtns: HTMLElement,
} as const;
function $<K extends keyof typeof IDS>(id: K): InstanceType<(typeof IDS)[K]> {
  const el = document.getElementById(id);
  if (!(el instanceof IDS[id])) throw new Error(`falta #${id} en index.html`);
  return el as InstanceType<(typeof IDS)[K]>;
}
function lienzo(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const g = c.getContext('2d');
  if (!g) throw new Error('el navegador no puede dibujar en canvas');
  return g;
}

type Zonas = { readonly fire: Set<E.Clave>; readonly grape: Set<E.Clave> };

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* En qué está la pantalla. Cada fase lleva solo lo suyo: no hay blanco sin destino, ni destino sin unidad. */
interface Elegida { readonly u: Unit; readonly reach: readonly Step[] }
/** Unidad elegida, aún sin destino. `orden`: la que se tocó en su menú; sin ella, el menú está abierto. */
type ConMenu = { readonly fase: 'unidad'; readonly orden: Orden | null } & Elegida;
type Turno =
  | { readonly fase: 'espera' }
  | { readonly fase: 'enemigo'; readonly foe: Unit; readonly mia: Unit | null } // mirando a un enemigo; `mia` es la unidad que estaba elegida
  | ConMenu
  | { readonly fase: 'destino'; readonly to: Pos } & Elegida
  | { readonly fase: 'blanco'; readonly to: Pos; readonly foe: Unit } & Elegida;
type Estado =
  | Turno
  | { readonly fase: 'ocupado' } // animaciones, escenas, turno haitiano o final
  | { readonly fase: 'leyendo'; readonly vuelve: Turno }; // un diálogo abierto; al cerrarlo, todo sigue como estaba
let s = E.create(), estado: Estado = { fase: 'ocupado' };
const ocupado = (): boolean => estado.fase === 'ocupado' || estado.fase === 'leyendo';
/** La unidad elegida y su plan, si hay. Se conserva mientras se lee. */
function plan(): Exclude<Turno, { fase: 'espera' | 'enemigo' }> | null {
  const e = estado.fase === 'leyendo' ? estado.vuelve : estado;
  return e.fase === 'espera' || e.fase === 'enemigo' || e.fase === 'ocupado' ? null : e;
}
/** El enemigo que se está mirando, si hay. */
function mirado(): Extract<Turno, { fase: 'enemigo' }> | null {
  const e = estado.fase === 'leyendo' ? estado.vuelve : estado;
  return e.fase === 'enemigo' ? e : null;
}
type Plan = NonNullable<ReturnType<typeof plan>>;
const destino = (p: Plan): Pos | null => p.fase === 'unidad' ? null : p.to;
const seMueve = (p: Plan): boolean => { const to = destino(p); return !!to && (to.x !== p.u.x || to.y !== p.u.y); };
const pos = new Map<number, Punto>(), ghosts = new Map<number, Unit>(), rumbo = new Map<number, Pos>(), gestos = new Map<number, Gesto>();
// ghosts: quienes caen o huyen, que ya no están en las reglas. rumbo: hacia dónde mira cada quien; sin él, hacia el enemigo.
let fx: Efecto[] = [], shake = 0;
const abiertas = new Map<FichaId, 'nueva' | 'leida'>(); // en el orden en que salieron
const wide = matchMedia('(min-width: 800px) and (min-height: 501px)');
let cuenta = { metralla: 0, carga: 0 }; // para comparar con la batalla real
let senal: { readonly id: number; readonly turno: number } | null = null; // el cañón que Toño señala, hasta que dispare o acabe el turno
let asoma: Orden | null = null; // orden del menú que solo se está mirando
/** Lo que haría un clic donde está el ratón: ir a una casilla o elegir un ataque desde `to`. */
type Apunte = { readonly hace: 'ir'; readonly to: Pos } | { readonly hace: 'atacar'; readonly to: Pos; readonly foe: Unit };
let apunte: Apunte | null = null;
let visible: FichaId | null = null; // ficha en el panel lateral
const dicho = new Set<EscenaInicial | FraseId>(); // escenas y frases ya vistas: no se repiten al reintentar
/** La escena en curso, o nada: fuera de una escena no hay actores ni quien hable. */
let reparto: (Reparto & { readonly habla: (() => Habla | null) | null }) | null = null;
let hablando: object | null = null; // lo que Toño dice durante la batalla
const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const claves = <K extends string>(o: Partial<Record<K, unknown>>) => Object.keys(o) as K[];
const clave = (p: Pos): E.Clave => E.clave(p.x, p.y);

/* ---------- Sonido ---------- */
const son = crearSonido(leeVolumen(guardado('volumen')));
/** En tu turno la música descansa, salvo que quede poco o ya hayan tomado un fuerte. */
const musicaDeTurno = (): void => son.musica(s.turn >= E.MAX_TURN - 1 || tomados().length ? 'marcha' : 'calma');
/* Los botones suenan a botón; lo que se lee, a papel. */
document.addEventListener('click', e => {
  const o = e.target instanceof Element ? e.target : null, b = o?.closest('button');
  if (o?.closest('#cards,#banderin,.pieza,#mision li,#leer,#antes,#luego,.porque,#dlgbtns,#escena,summary')) son.suena('papel'); else if (b) son.suena('toque');
  // Pulsado con el ratón (detail > 0), el botón no se queda con el teclado: si no, Enter lo repetiría en vez de confirmar el plan.
  if (e.detail > 0 && b?.closest('header,#wrap,#panel')) b.blur();
}, true); // antes que nadie: los botones de las escenas detienen el toque

/* ---------- Dibujo ---------- */
const DETRAS = 9; // última fila de los fuertes
const enLinea = (): Unit[] => s.units.filter(u => u.side === 'dr' && u.y <= DETRAS);
// El navegador puede negar el almacenamiento: entonces la preferencia dura lo que la página.
function guardado(k: string): string | null { try { return localStorage.getItem(k); } catch { return null; } }
function guarda(k: string, v: string): void { try { localStorage.setItem(k, v); } catch { /* sin guardar */ } }
let pedido = false;
// Varias peticiones seguidas se dibujan una sola vez.
function repinta(): void {
  if (pedido) return;
  pedido = true; requestAnimationFrame(() => { pedido = false; draw(); });
}
const campo = crearCampo($('board'), lienzo($('board')), $('vista'), {
  quieto: calm, botones: { todo: $('todo'), menos: $('menos'), mas: $('mas'), vista: $('vistas') }, repinta,
  plano: guardado('vista') === 'arriba', alCambiarVista: p => { guarda('vista', p ? 'arriba' : 'diagonal'); quitaPista(); sigueElegida(); }, toque: tocar, inicio: enLinea,
});
/** Al cambiar de vista, la unidad elegida sigue en pantalla, con los enemigos que puede atacar. */
function sigueElegida(): void {
  const p = plan(); if (p && !ocupado()) requestAnimationFrame(() => void mirar(...hittable(p), p.u));
}
/* En el teléfono, la vista desde arriba es más fácil de tocar. Se sugiere una sola vez, a quien nunca ha cambiado de vista. */
function sugiereVista(): void {
  if (wide.matches || guardado('vista') || guardado('pista')) return;
  $('pista').hidden = false; $('vistas').classList.add('brilla');
}
function quitaPista(): void {
  if ($('pista').hidden) return;
  $('pista').hidden = true; $('vistas').classList.remove('brilla'); guarda('pista', 'vista');
}
$('pista').onclick = () => $('vistas').click();
/* Mueve la cámara lo justo para que se vean estos puntos. Si no caben todos, manda el último. */
async function mirar(...ps: Pos[]): Promise<void> {
  const [dx, dy] = campo.falta(ps, $('vista').clientHeight);
  if (Math.hypot(dx, dy) < 3) return;
  let hecho = 0;
  await anim(280, k => { const q = k * (2 - k); campo.mueve(dx * (q - hecho), dy * (q - hecho)); hecho = q; });
}
// Al empezar el turno del jugador: la línea entera o, en el móvil, la unidad que tiene al enemigo más cerca, con las de al lado.
function linea(): Promise<void> {
  const [cerca] = enLinea().flatMap(u => haitianas().map(e => ({ u, e, d: E.dist(u, e) }))).sort((a, b) => a.d - b.d);
  if (!cerca || wide.matches) return mirar(...(cerca ? [cerca.e] : []), ...enLinea());
  const vecinas = enLinea().filter(u => u !== cerca.u).sort((a, b) => E.dist(a, cerca.u) - E.dist(b, cerca.u)).slice(0, 3);
  return mirar(cerca.e, ...vecinas, cerca.u);
}
/** La orden cuyo alcance se enseña. Solo cuenta mientras no haya destino ni blanco. */
const ordenVista = (p: Plan): Orden | null => p.fase === 'unidad' ? asoma ?? p.orden : null;
function marcasDeOrden({ u, reach }: Plan, o: Orden): Marcas {
  const z = zones({ fase: 'unidad', orden: o, u, reach }), blancos = alcanza(s, u, reach, o);
  return {
    fuego: o === 'atacar' ? new Set([...z.fire, ...reach.map(clave)]) : new Set(o === 'bala' ? [...z.fire].filter(k => !z.grape.has(k)) : []),
    metralla: o === 'metralla' ? z.grape : new Set(), pequenas: false,
    pasos: o === 'mover' ? reach.filter(t => t.x !== u.x || t.y !== u.y) : [],
    blancos: blancos.map(u => ({ u, elegido: false })),
    marcos: [{ p: u, col: '#fff', ancho: 3 }, ...blancos.map(d => ({ p: d, col: '#e0202e', ancho: 3 }))],
  };
}
function marcas(p: Plan): Marcas {
  const o = ordenVista(p);
  if (o) return marcasDeOrden(p, o);
  const { u, reach } = p, to = destino(p), gun = u.type === 'art', z = zones(p), foe = p.fase === 'blanco' ? p.foe : null;
  return {
    fuego: z.fire, metralla: z.grape, pequenas: gun,
    blancos: hittable(p).map(u => ({ u, elegido: u === foe })),
    pasos: reach.filter(t => !gun || t.x !== u.x || t.y !== u.y),
    marcos: [
      { p: u, col: '#fff', ancho: 3 },
      ...(to && seMueve(p) ? [{ p: to, col: '#f5d547', ancho: 3 }] : []),
      ...hittable(p).map(d => ({ p: d, col: d === foe ? '#fff' : '#e0202e', ancho: d === foe ? 4 : 3 })),
    ],
  };
}
/** Hasta dónde llega un enemigo. Sin miras: esas son para atacar. */
function marcasDe(u: Unit): Marcas {
  const { pasos, fuego, blancos } = E.amenaza(s, u), pisa = new Set(pasos.map(clave));
  return {
    fuego: new Set([...fuego].filter(k => !pisa.has(k))), metralla: new Set(), pequenas: false, blancos: [], pasos,
    marcos: [{ p: u, col: '#fff', ancho: 3 }, ...blancos.map(d => ({ p: d, col: '#e0202e', ancho: 3 }))],
  };
}
/** El cañón que Toño señala y hasta dónde llega su metralla. */
function marcasDeSenal(): Marcas | null {
  const u = senal && senal.turno === s.turn && !cuenta.metralla && !ocupado() ? E.byId(s, senal.id) : undefined;
  if (!u || u.done) return null;
  return { fuego: new Set(), metralla: zones({ fase: 'unidad', orden: null, u, reach: [] }).grape, pequenas: true, blancos: [], pasos: [], marcos: [{ p: u, col: '#f5d547', ancho: 4 }] };
}
/** Lo que está bajo el ratón y, si es un ataque, desde dónde saldría. */
function marcasDeApunte(p: Plan): Partial<Marcas> {
  if (!apunte) return {};
  const { to } = apunte;
  if (apunte.hace === 'ir') return { apuntada: to };
  const aqui = destino(p) ?? p.u;
  return { apuntada: apunte.foe, ...(clave(aqui) === clave(to) ? {} : { marcos: [...marcas(p).marcos, { p: to, col: '#f5d547', ancho: 3 }] }) };
}
function draw(): void {
  const antes = apunte; apunte = queHaria();
  const pelea = apunte?.hace === 'atacar' ? apunte : null, era = antes?.hace === 'atacar' ? antes : null;
  if (pelea?.foe !== era?.foe || pelea && era && clave(pelea.to) !== clave(era.to)) informa(); // el panel dice lo mismo que se resalta
  const m = mirado(), p = plan(), lost = tomados(), vista = p && ordenVista(p), aTiro = p && (vista ? alcanza(s, p.u, p.reach, vista) : hittable(p));
  campo.pinta({
    piezas: [...s.units, ...ghosts.values()].map(u => ({
      u, fuerza: u.hp, rumbo: rumbo.get(u.id), gesto: gestos.get(u.id), caida: ghosts.has(u.id) && u.hp <= 0,
      p: pos.get(u.id) ?? (p && p.u === u && !ocupado() ? destino(p) : null) ?? u,
      // Con una unidad elegida, se apagan los enemigos que no puede atacar.
      tenue: !ocupado() && !gestos.has(u.id) && (u.side === 'dr' ? u.done : !!aTiro && !aTiro.includes(u)), lista: u.side === 'dr' && !u.done && !ocupado(),
      barra: u === p?.u || u === m?.foe || !!aTiro && aTiro.includes(u), brilla: u === pelea?.foe,
    })),
    marcas: p ? { ...marcas(p), ...marcasDeApunte(p) } : m ? marcasDe(m.foe) : marcasDeSenal(), escena: reparto, efectos: fx, temblor: shake,
    fuertes: E.FORTS.map(f => ({ p: f, nombre: f.name, tomado: lost.includes(f) })),
  });
  colocar(); bocadillo(); ponMenu();
}
// Fuertes con una unidad haitiana encima; durante la animación, solo cuando ya llegó.
const tomados = () => E.FORTS.filter(f => s.units.some(u => {
  const p = pos.get(u.id) || u;
  return u.side === 'ht' && u.x === f.x && u.y === f.y && Math.abs(p.x - u.x) + Math.abs(p.y - u.y) < 0.3;
}));
/* Casillas que la unidad puede atacar este turno (y, si es cañón, las de metralla). */
function zones(p: Plan): Zonas {
  const { u, reach } = p, to = destino(p);
  const range = E.TYPES[u.type].range, fire = new Set<E.Clave>(), grape = new Set<E.Clave>();
  const from: readonly Pos[] = u.type === 'art' ? (seMueve(p) ? [] : [u]) : to ? [to] : reach;
  for (let y = 0; y < E.H; y++) for (let x = 0; x < E.W; x++) {
    const d = Math.min(99, ...from.map(t => E.dist(t, { x, y })));
    if (d < 1 && (u.type === 'art' || to)) continue;
    if (d <= range) fire.add(E.clave(x, y));
    if (from.some(t => E.conMetralla(u, t, { x, y }))) grape.add(E.clave(x, y));
  }
  if (u.type !== 'art' && !to) reach.forEach(t => fire.delete(clave(t)));
  return { fire, grape };
}
function anim(ms: number, fn: (k: number) => void): Promise<void> {
  return new Promise<void>(res => {
    const t0 = performance.now(), dur = calm ? Math.min(ms, 80) : ms;
    let over = false;
    const finish = () => { if (over) return; over = true; fn(1); repinta(); res(); };
    const step = (t: number) => { if (over) return; const k = Math.min(1, (t - t0) / dur); fn(Math.max(0, k)); repinta(); if (k < 1) requestAnimationFrame(step); else finish(); };
    requestAnimationFrame(step);
    setTimeout(finish, dur + 250); // por si la pestaña está oculta
  });
}

/* ---------- Reproducir sucesos ---------- */
/* Lo que cada unidad está haciendo ahora. Una orden nueva sobre la misma unidad corta la anterior. */
const ordenes = new Map<number, object>(), marchas = new Set<Promise<void>>();
let ritmo = 1; // el turno haitiano, con muchas unidades, va más rápido
function orden(id: number): () => boolean {
  const yo = {}; ordenes.set(id, yo);
  return () => ordenes.get(id) === yo;
}
/** Lo que sigue solo mientras la batalla continúa. `calma` espera a que termine. */
function aparte(p: Promise<void>): void { marchas.add(p); void p.finally(() => marchas.delete(p)); }
async function calma(): Promise<void> { while (marchas.size) await Promise.all(marchas); }
/* Pasa los cuadros de un movimiento. `aviso` suena cuando sale el tiro o llega el golpe. */
async function pasar(id: number, c: Clip, aviso: () => void = () => {}, sacude: readonly number[] = []): Promise<boolean> {
  const mia = orden(id);
  for (let i = calm ? c.toca : 0; i < c.cols.length; i++) {
    if (!mia()) { if (i <= c.toca) aviso(); return false; }
    gestos.set(id, { pose: { fila: c.fila, col: c.cols[i] ?? 0 }, sacude: sacude[i] ?? 0, alfa: 1 }); repinta();
    if (i === c.toca) aviso();
    await sleep(calm ? 260 : (c.ms[i] ?? 100) * ritmo);
    if (calm) break;
  }
  if (!mia()) return false;
  gestos.delete(id); repinta();
  return true;
}
/* Camina por una ruta sin pararse en cada casilla. */
async function caminar(u: Unit, ruta: readonly Pos[], porCasilla: number, huye = false): Promise<void> {
  const mia = orden(u.id), n = ruta.length - 1, [desde] = ruta; if (!desde || n < 1) return;
  pos.set(u.id, { x: desde.x, y: desde.y });
  // El caballo suena mientras galopa; a pie, cada vez que un pie llega al suelo.
  const para = u.type === 'cav' ? son.suena('galope', { desde: 0.8 }) : null; let pie = 0;
  await anim(porCasilla * n, k => {
    if (!mia()) return;
    const d = k * n, i = Math.min(n - 1, Math.floor(d)), a = ruta[i] ?? desde, b = ruta[i + 1] ?? a, t = d - i, r = { x: Math.sign(b.x - a.x), y: Math.sign(b.y - a.y) };
    rumbo.set(u.id, r); pos.set(u.id, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    gestos.set(u.id, { pose: A.paso(u, r, d, huye), sacude: 0, alfa: 1 });
    if (!para && A.pisadas(d) > pie) { pie = A.pisadas(d); son.pisa(u.side === 'ht' ? 0.6 : 1); }
  });
  para?.(0.5);
  if (mia()) gestos.delete(u.id);
}
async function caer(u: Unit): Promise<void> {
  const c = A.caida(u, rumbo.get(u.id)), fila = c.fila, col = c.cols[c.cols.length - 1] ?? 8;
  if (await pasar(u.id, c)) {
    const mia = orden(u.id);
    await anim(450, k => { if (mia()) gestos.set(u.id, { pose: { fila, col }, sacude: 0, alfa: 1 - k }); });
    if (!mia()) return;
  }
  ghosts.delete(u.id); gestos.delete(u.id); pos.delete(u.id); repinta();
}
/** La unidad ataca. Se cumple cuando sale el tiro o llega el golpe; el resto del movimiento sigue solo. */
function atacar(u: Unit, a: Pos, metralla = false): Promise<void> {
  const p = pos.get(u.id) ?? u, r = { x: a.x - p.x, y: a.y - p.y }; rumbo.set(u.id, r);
  const recto = Math.abs(r.y) >= Math.abs(r.x), corto = u.type === 'art' && !!E.unitAt(s, u.x + (recto ? 0 : Math.sign(r.x)), u.y + (recto ? Math.sign(r.y) : 0));
  return new Promise<void>(toca => {
    const c = A.ataque(u, r, corto), filo = u.type === 'and' || u.type === 'cav';
    if (filo) son.suena('choque', { en: calm ? 0 : c.ms.slice(0, c.toca).reduce((t, m) => t + m, 0) * ritmo / 1000 }); // empieza con el brazo y golpea con el filo
    void pasar(u.id, c, () => {
      if (!filo) son.suena(u.type !== 'art' ? 'fusil' : metralla ? 'metralla' : 'canon');
      if (u.type === 'art' && !calm) void anim(260, k => { shake = 6 * (1 - k); });
      toca();
    }).then(entero => { if (entero && corto && !calm) void pasar(u.id, A.finCorto(u, r)); });
  });
}
async function celebrar(us: readonly Unit[]): Promise<void> {
  us.forEach(u => rumbo.delete(u.id));
  await Promise.all(us.map(async (u, i) => { await sleep(i % 4 * 110); await pasar(u.id, A.victoria()); }));
}
const alReves = (r: Pos | undefined): Pos | undefined => r && { x: -r.x, y: -r.y };
async function perform(fn: () => GameEvent[] | null): Promise<void> {
  const before = new Map(s.units.map(u => [u.id, { ...u }]));
  const ev = fn() ?? [];
  // El motor ya aplicó el resultado; aquí se muestra paso a paso.
  const real = s.units.map(u => [u, u.hp] as const);
  real.forEach(([u]) => { const b = before.get(u.id); if (b) u.hp = b.hp; });
  for (const [id, u] of before) if (!E.byId(s, id)) { ghosts.set(id, u); pos.set(id, { x: u.x, y: u.y }); }
  for (const e of ev) if (e.t === 'move' && e.path[0]) pos.set(e.id, { ...e.path[0] });
  const quien = (id: number): Unit | undefined => E.byId(s, id) ?? ghosts.get(id);
  const ataque = ev.find(e => e.t === 'attack'), huyen = ev.filter(e => e.t === 'flee');
  let golpes = 0;
  for (const e of ev) {
    if (e.t === 'move') {
      const u = quien(e.id), desde = e.path[0], fin = e.path[e.path.length - 1];
      if (!u || !desde || !fin) continue;
      await mirar(desde, fin);
      const va = caminar(u, e.path, u.side === 'ht' ? (u.type === 'cav' ? 130 : 170) : u.type === 'art' ? 420 : 230).then(() => {
        if (ghosts.has(u.id)) return;
        pos.delete(u.id); if (!ataque) rumbo.delete(u.id); repinta();
      });
      // La columna avanza junta: quien solo camina no hace esperar al siguiente. Si toma un fuerte o entra en la ciudad, sí se espera.
      if (u.side === 'ht' && !ataque && !'FC'.includes(E.tile(fin.x, fin.y))) { aparte(va); await sleep(110); } else await va;
    } else if (e.t === 'attack') {
      const u = quien(e.id);
      await mirar(e.from, e.to);
      if (e.charge) void banner('¡A la carga!', 500);
      if (e.side === 'ht') son.musica('combate');
      if (u) await atacar(u, e.to, e.grape);
      if (e.side === 'dr' && e.grape) cuenta.metralla++;
      if (e.side === 'dr' && e.charge) cuenta.carga++;
      if (e.side === 'dr' && e.grape && e.splash) { card('metralla'); if (!huyen.length) dice('metralla'); }
      if (e.charge) { card('andulleros'); dice('carga'); }
    } else if (e.t === 'hit') {
      const u = quien(e.id); if (!u) continue;
      if (ataque && e.id === ataque.id) { // le responden: primero se repone el golpeado, y luego se ve su ataque
        const d = [...before.values()].map(b => quien(b.id)).find(o => o?.x === ataque.to.x && o.y === ataque.to.y && o.side !== ataque.side);
        await sleep(calm ? 60 : 330 * ritmo);
        if (d) await atacar(d, ataque.from, E.conMetralla(d, d, ataque.from));
      } else if (golpes++ === 0 || !rumbo.has(e.id)) rumbo.set(e.id, alReves(ataque && rumbo.get(ataque.id)) ?? { x: 0, y: 0 });
      u.hp = Math.max(0, u.hp - e.n);
      const f: Efecto = { x: e.x, y: e.y, a: 0, text: '-' + e.n, col: e.side === 'dr' ? '#ffd0c8' : '#fff2a8' }; fx.push(f);
      void anim(700, k => { f.a = k; }).then(() => { fx = fx.filter(o => o !== f); repinta(); });
      if (e.dead) aparte(caer(u)); else void pasar(u.id, A.herida(u, rumbo.get(u.id)), undefined, u.type === 'art' ? [] : A.SACUDE);
      if (e.river && e.side === 'ht') card('rio');
      await sleep(calm ? 40 : 40 * ritmo);
    } else if (e.t !== 'flee') e satisfies never; // la huida se ve al final; un suceso nuevo que nadie muestre no compila
  }
  if (huyen.length) {
    await sleep(calm ? 0 : 350);
    await mirar(...huyen.map(e => e.from));
    void banner('¡La caballería huye!', 900); card('caballeria'); dice('huida', true);
    await Promise.all(huyen.map(async e => {
      const u = quien(e.id); if (!u) return;
      const ruta: Pos[] = []; for (let y = e.from.y; y >= e.to.y - 1; y--) ruta.push({ x: e.from.x, y });
      await caminar(u, ruta, 190, true);
      ghosts.delete(u.id); pos.delete(u.id); gestos.delete(u.id);
    }));
  }
  if (golpes) await sleep(calm ? 60 : 320 * ritmo);
  real.forEach(([u, hp]) => { u.hp = hp; });
  repinta();
}
function banner(t: string, ms: number): Promise<void> {
  $('banner').textContent = t; $('banner').classList.add('on');
  return sleep(ms).then(() => $('banner').classList.remove('on'));
}

/* ---------- Relato ---------- */
const haitianas = (): HaitianUnit[] => s.units.filter(u => u.side === 'ht');
const terminada = () => s.over;
const canon = () => s.units.find(u => u.quien === 'lopez');
// Toño habla desde el cañón de López; si se pierde, desde la unidad más cercana a la ciudad.
const lugar = () => canon() || s.units.filter(u => u.side === 'dr').sort((a, b) => b.y - a.y)[0];
function colocar(): void {
  const el = $('globo'), u = el.hidden ? undefined : lugar();
  if (!u) return;
  const p = pos.get(u.id) || u, q = campo.sitio(p, u), h = el.offsetHeight, v = $('vista'), W = $('wrap').clientWidth;
  const x = v.offsetLeft + q.x, izq = Math.max(4, Math.min(W - el.offsetWidth - 4, x - el.offsetWidth / 2));
  el.style.left = izq + 'px'; el.style.setProperty('--pico', Math.max(14, Math.min(el.offsetWidth - 26, x - izq)) + 'px');
  // Detrás de la unidad, hacia la ciudad: los que atacan vienen por delante, desde abajo.
  el.style.top = Math.max(4, Math.min($('wrap').clientHeight - h - 4, v.offsetTop + q.arriba - h - 20)) + 'px';
}
// Una frase solo vale en su momento. Si Toño ya habla, lo urgente lo interrumpe y lo demás espera a repetirse.
function dice(k: FraseId, urgente = false): void {
  if (dicho.has(k) || s.over || !lugar() || (hablando && !urgente)) return;
  dicho.add(k);
  const b = s, el = $('globo'), t = FRASES[k], yo = hablando = {};
  el.innerHTML = `<b>Toño</b>${t}`; el.hidden = false; colocar();
  void (async () => {
    for (let i = 0; i < 1800 + t.length * 45 && hablando === yo && s === b && !s.over && $('escena').hidden; i += 100) await sleep(100);
    if (hablando === yo) { hablando = null; el.hidden = true; }
  })();
}
/** El bocadillo sigue a quien habla: encima de su cabeza o, si no cabe, a sus pies. Si no está a la vista, va abajo. */
function bocadillo(): void {
  const el = $('bocadillo'); if (!reparto) return;
  const h = reparto.habla?.(), W = $('escena').clientWidth, H = $('escena').clientHeight, w = el.offsetWidth, a = el.offsetHeight, borde = 10;
  const q = h && campo.boca(h), dentro = !!q && q.x > 0 && q.x < W && q.abajo > 0 && q.arriba < H;
  el.classList.toggle('leyenda', !q); el.classList.toggle('lejos', !!q && !dentro);
  if (!q || !dentro) { el.style.left = Math.round((W - w) / 2) + 'px'; el.style.top = H - a - 14 + 'px'; return; }
  const debajo = q.arriba - a - 18 < 4 && q.abajo + a + 18 < H, y = Math.max(8, Math.min(H - a - 14, debajo ? q.abajo + 18 : q.arriba - a - 18));
  const tope = W - w - (y < 60 && W > w + 120 ? 105 : borde); // que no tape «Saltar»
  const x = Math.max(borde, Math.min(tope, q.x - w * 0.42));
  el.classList.toggle('debajo', debajo); el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px';
  $('pico').style.left = Math.round(Math.max(26, Math.min(w - 40, q.x - x))) + 'px';
}
type Respuesta = 'seguir' | 'saltar' | Ramal;
/* Escena sobre el mapa. `tropas`: las unidades haitianas que llegan (o, en la tregua, las que se retiran).
   Devuelve la opción elegida, si la escena tiene una y no se saltó. */
async function escena(k: EscenaInicial, tropas: HaitianUnit[]): Promise<Ramal | undefined> {
  if (dicho.has(k)) return;
  const OESTE = { x: 0, y: -1 }, ESTE = { x: 0, y: 1 };
  const CALLE = 11; // el camino que une los fuertes por detrás
  const inicio = k === 'inicio', final = k === 'tregua';
  son.musica(k === 'giro' ? 'marcha' : 'recuerdo');
  if (!final) dicho.add(k); // el final siempre se repite: tiene una decisión
  const libre = ([x, y]: Par) => !E.unitAt(s, x, y) && E.tile(x, y) !== '#', c = canon();
  type Par = readonly [number, number];
  const lados: Par[] = c ? [[c.x, c.y + 1], [c.x - 1, c.y + 1], [c.x + 1, c.y + 1], [c.x, c.y + 2]] : [];
  const [tx, ty] = lados.concat([[7, 10], [8, 10], [7, 11], [5, 10]]).find(p => p[1] < E.H && libre(p)) ?? [7, 10];
  // En medio de la sabana, donde no haya una unidad dominicana.
  const propia = (x: number, y: number): boolean => E.unitAt(s, x, y)?.side === 'dr';
  const [mx, my] = ([[7, 4], [7, 3], [7, 5], [3, 4], [3, 3], [7, 2]] as const).find(([x, y]) => !propia(x, y) && !propia(x + 1, y)) ?? [7, 4];
  const gente: Record<Figura, Actor> = {
    tono: { k: 'tono', x: inicio ? E.CENTRO : tx, y: inicio ? CALLE : ty, rumbo: OESTE }, imbert: { k: 'imbert', x: 3, y: CALLE, rumbo: OESTE },
    enviado: { k: 'enviado', x: mx, y: -1, rumbo: ESTE }, nuestro: { k: 'nuestro', x: mx + 1, y: DETRAS + 1, rumbo: OESTE },
  };
  const { tono, enviado, nuestro } = gente;
  // Toño está dibujado junto al cañón de López. Solo anda aparte al llegar corriendo, o si ese cañón ya cayó.
  const primeros = [...(inicio ? [gente.imbert] : []), ...(inicio || !c ? [tono] : []), ...(final ? [enviado] : [])];
  reparto = { actores: primeros, solo: inicio, habla: null };
  const mueveReparto = (r: Partial<NonNullable<typeof reparto>>): void => { if (reparto) reparto = { ...reparto, ...r }; };
  const enEscena = (v: VozId): Actor | undefined => reparto?.actores.find(a => a.k === v);
  if (c) rumbo.delete(c.id);
  const fila = tropas.map(u => { const p: Punto = { x: u.x, y: final ? u.y : u.y - 5 }; pos.set(u.id, p); return { u, p }; });
  let viva = true, eleccion: Ramal | undefined;
  let seguir: (r: Respuesta) => void = () => {};
  // Una orden nueva sobre la misma figura anula la anterior.
  const pasos = new Map<Punto, object>();
  const va = (o: Punto, x: number, y: number, ms: number, da: (r: Pos, d: number | undefined) => void): Promise<void> => {
    const a = { x: o.x, y: o.y }, yo = {}, r = { x: x - a.x, y: y - a.y }, largo = Math.hypot(r.x, r.y); pasos.set(o, yo);
    return anim(ms, q => { if (viva && pasos.get(o) === yo) { o.x = a.x + (x - a.x) * q; o.y = a.y + (y - a.y) * q; da(r, q < 1 && largo ? q * largo : undefined); } });
  };
  const marcha = (u: Unit, p: Punto, x: number, y: number): void => void va(p, x, y, 1800, (r, d) => {
    if (d === undefined) { gestos.delete(u.id); rumbo.delete(u.id); } else { rumbo.set(u.id, r); gestos.set(u.id, { pose: A.paso(u, r, d), sacude: 0, alfa: 1 }); son.pisa(0.5); }
  });
  const anda = (o: Actor, x: number, y: number, porCasilla: number): Promise<void> => {
    const n = Math.hypot(x - o.x, y - o.y);
    let pie = 0;
    return n ? va(o, x, y, n * porCasilla, (r, d) => { o.rumbo = r; o.d = d; if (d !== undefined && A.pisadas(d) > pie) { pie = A.pisadas(d); son.pisa(); } }) : Promise.resolve();
  };
  /** Toño corre por la calle, entra al fuerte por detrás y ocupa su puesto junto al cañón. */
  const llegaTono = async (): Promise<void> => {
    await anda(tono, tx, CALLE, 210); await anda(tono, tx, ty, 210);
    if (!c || !viva) return void (tono.rumbo = OESTE);
    await va(tono, c.x, c.y, 420, (r, d) => { tono.rumbo = r; tono.d = d; tono.puesto = d === undefined ? 1 : Math.hypot(tono.x - tx, tono.y - ty) / Math.hypot(c.x - tx, c.y - ty); });
    if (viva && reparto) { mueveReparto({ actores: reparto.actores.filter(a => a !== tono), solo: false }); repinta(); }
  };
  const mueve: Record<Movimiento, () => void> = {
    columnas: () => fila.forEach(({ u, p }) => marcha(u, p, u.x, u.y)),
    corre: () => void llegaTono(),
    retirada: () => fila.forEach(({ u, p }, i) => marcha(u, p, 1 + i % (E.W - 1), Math.floor(i / (E.W - 1)))),
    enviado: () => void anda(enviado, mx, my, 320),
    encuentro: () => { // al llegar, se miran de frente
      void anda(enviado, mx, my, 100).then(() => { enviado.rumbo = { x: 1, y: 0 }; repinta(); });
      mueveReparto({ actores: [...primeros, nuestro] }); void anda(nuestro, mx + 1, my, 300).then(() => { if (nuestro.y === my) nuestro.rumbo = { x: -1, y: 0 }; repinta(); });
    },
    regreso: () => { void anda(enviado, mx, -1, 320); void anda(nuestro, mx + 1, DETRAS + 1, 300).then(() => { nuestro.rumbo = OESTE; repinta(); }); },
    marcha: () => fila.forEach(({ u, p }) => marcha(u, p, p.x, -3)),
  };
  const el = $('escena');
  // El panel se quita y el mapa ocupa toda la pantalla; al terminar, todo vuelve a su sitio.
  const antes = campo.toma(); document.body.classList.add('cine'); el.hidden = false; campo.mide();
  const base = campo.toma().tw; let toma: object | null = null;
  const vuela = (a: () => Toma, sigue: () => boolean): void => {
    const yo = toma = {}, de = campo.toma();
    void anim(750, k => {
      if (toma !== yo) return;
      const t = a(), q = k * k * (3 - 2 * k), m = (x: number, y: number): number => x + (y - x) * q;
      campo.pon({ tw: m(de.tw, t.tw), cx: m(de.cx, t.cx), cy: m(de.cy, t.cy) }, k < 1);
    }).then(async () => { while (viva && toma === yo && sigue()) { await new Promise(requestAnimationFrame); if (viva && toma === yo) campo.pon(a()); } });
  };
  $('saltar').onclick = e => { e.stopPropagation(); seguir('saltar'); };
  const boton = (t: string, v: Respuesta, main = false): HTMLButtonElement => {
    const o = document.createElement('button'); o.textContent = t; if (main) o.className = 'main';
    o.onclick = e => { e.stopPropagation(); seguir(v); }; return o;
  };
  const lineas: Linea[] = [...ESCENAS[k]];
  for (let l = lineas.shift(); l; l = lineas.shift()) {
    const [, texto, m, opciones] = l;
    let [v] = l;
    if (v === 'lopez' && !c) v = 'imbert'; // su cañón ya cayó
    campo.retrato(lienzo($('cara')), v);
    $('voz').textContent = VOCES[v].name; $('nota').textContent = VOCES[v].nota; $('texto').textContent = texto;
    const donde = (): Habla | null => enEscena(v) ?? (c && (v === 'lopez' || v === 'tono') ? { x: c.x, y: c.y, canon: v } : null), quien = donde();
    mueveReparto({ habla: quien ? () => donde() ?? quien : null }); // Toño puede llegar a su puesto mientras habla
    const siguiente = boton('Seguir', 'seguir', true); siguiente.className = 'sigue';
    $('avanza').replaceChildren(...(opciones ? opciones.map(([t, id], i) => boton(t, id, !i)) : [siguiente]));
    $('saltar').hidden = !!opciones; $('bocadillo').classList.toggle('elige', !!opciones);
    const sigue = new Promise<Respuesta>(r => { seguir = r; });
    el.onclick = opciones ? null : () => seguir('seguir');
    el.onkeydown = opciones ? null : e => { if (e.key === 'Escape') seguir('saltar'); };
    const medio: Pos[] = [{ x: mx, y: my }];
    const focos: Partial<Record<Movimiento, readonly Pos[]>> = { columnas: tropas, marcha: [{ x: E.CENTRO, y: 0 }], retirada: [{ x: E.CENTRO, y: 3 }, { x: E.CENTRO, y: 0 }], enviado: medio, encuentro: medio, regreso: medio };
    // La cámara se acerca a quien habla, y lo sigue si camina. Si pasa algo en otra parte, se abre para que se vea.
    const suyo = !m || m === 'corre' || m === 'encuentro' || m === 'regreso', foco = (m && focos[m]) || [{ x: E.CENTRO, y: inicio ? CALLE : 5 }];
    if (m) mueve[m]();
    if (quien && suyo) vuela(() => campo.encuadre([donde() ?? quien], base, 1.4, 0.66).toma, () => enEscena(v)?.d !== undefined);
    else vuela(() => { const j = campo.encuadre([...foco, ...(quien ? [quien] : [])], base, 1, 0.5); return j.caben ? j.toma : campo.encuadre(foco, base, 1, 0.42).toma; }, () => false);
    draw();
    (opciones ? el : siguiente).focus({ preventScroll: true });
    const r = await sigue;
    if (r === 'saltar') break;
    if (r !== 'seguir') { eleccion = r; lineas.push(...ESCENAS[r]); }
  }
  viva = false; toma = null; el.hidden = true; document.body.classList.remove('cine'); campo.mide(); campo.pon(antes); reparto = null; pos.clear(); tropas.forEach(u => { gestos.delete(u.id); rumbo.delete(u.id); }); draw();
  return eleccion;
}

/* ---------- Fichas y diálogos ---------- */
const etiqueta = (f: Ficha) => `<span class="tag ${f.tag}">${TAGS[f.tag]}</span>`;
const fichaHTML = (k: FichaId) => `<h3>${FICHAS[k].title}</h3>${etiqueta(FICHAS[k])}${cuerpo(k)}`;
function cuerpo(k: FichaId): string {
  const f: Ficha = FICHAS[k];
  return `<p>${f.text}</p><p class="src">Fuentes: ${f.src.map(a => a[1] ? `<a href="${a[1]}" target="_blank" rel="noopener">${a[0]}</a>` : a[0]).join(', ')}</p>`;
}
/* Diálogo con un solo botón; Escape hace lo mismo que tocarlo. */
/** Con `otro` hay dos botones, y dice si se tocó ese. */
function ask(html: string, boton: string, otro?: string): Promise<boolean> {
  return new Promise<boolean>(res => {
    const d = $('dlg');
    $('dlgbody').innerHTML = html; $('dlgbtns').innerHTML = '';
    const done = (fueOtro: boolean) => { d.oncancel = null; d.close(); res(fueOtro); };
    const pon = (texto: string, esOtro: boolean) => { const b = document.createElement('button'); b.textContent = texto; if (!esOtro) b.className = 'main'; b.onclick = () => done(esOtro); $('dlgbtns').append(b); };
    pon(boton, false); if (otro) pon(otro, true);
    d.oncancel = e => { e.preventDefault(); done(false); };
    d.showModal();
    if (d.querySelector('summary')) d.focus(); // que el primer título no parezca elegido
    d.scrollTop = 0;
  });
}
const lee = (k: FichaId): void => { abiertas.set(k, 'leida'); };
const nuevas = (): FichaId[] => [...abiertas].flatMap(([k, v]) => v === 'nueva' ? [k] : []);
// La historia no detiene la batalla: en pantallas anchas se lee al lado; en el móvil, al tocar el aviso.
function card(k: FichaId): void {
  if (abiertas.has(k)) return;
  abiertas.set(k, 'nueva'); visible = k;
  fichas();
}
function fichas() {
  const list = [...abiertas.keys()], k = visible, i = k ? list.indexOf(k) : -1;
  if (k && wide.matches) lee(k);
  const faltan = nuevas();
  $('completa').innerHTML = k ? fichaHTML(k) : '<p>Aquí aparecerá la historia de lo que ocurre en la batalla.</p>';
  $('cual').textContent = k ? `${i + 1} de ${list.length}` : '';
  $('paso').hidden = list.length < 2;
  $('antes').disabled = i <= 0; $('luego').disabled = i >= list.length - 1;
  // Sin nada pendiente, el aviso conserva la última ficha: así no desaparece al leerla o al cambiar el ancho.
  const last = faltan.at(-1) ?? k;
  $('leer').innerHTML = last ? `<span>${FICHAS[last].title}</span><b>${faltan.length ? 'Leer' : 'Ver'}${faltan.length > 1 ? ` (${faltan.length})` : ''}</b>` : '<span>Las fichas de historia aparecen aquí</span>';
  $('leer').className = faltan.length ? 'nueva' : '';
  $('leer').disabled = ocupado() || !last;
}
const pasa = (n: 1 | -1): void => { const l = [...abiertas.keys()]; if (visible) visible = l[l.indexOf(visible) + n] ?? visible; fichas(); };
const lista = (ks: FichaId[]) => ks.map(k => `<div class="ficha">${fichaHTML(k)}</div>`).join('');
// En la pantalla final solo se ven los títulos: se abre la ficha que interese.
const titulos = (ks: FichaId[]) => ks.map(k => `<details class="plegada"><summary><span>${FICHAS[k].title}</span>${etiqueta(FICHAS[k])}</summary>${cuerpo(k)}</details>`).join('');
/* Abre un diálogo sobre el turno del jugador y luego lo deja como estaba. */
async function leyendo(html: string, boton: string, info?: string): Promise<void> {
  if (estado.fase === 'ocupado' || estado.fase === 'leyendo') return;
  const vuelve = estado;
  estado = { fase: 'leyendo', vuelve };
  await ask(html, boton);
  estado = vuelve; panel(info);
}
async function read() {
  if (ocupado() || !visible) return;
  const faltan = nuevas(), ks = faltan.length ? faltan.reverse() : [visible];
  ks.forEach(lee);
  await leyendo(lista(ks), 'Volver a la batalla');
}
// Una pregunta por unidad, solo si alguna ficha la responde.
function pregunta(u: Unit): readonly [FichaId, string] | null {
  if (u.type === 'art') return ['metralla', '¿Por qué metralla?'];
  if (u.type === 'and') return ['andulleros', '¿Qué se sabe?'];
  if (u.type === 'cav') return ['caballeria', '¿Qué les pasó?'];
  if (u.side === 'ht') return ['fuerza', '¿Cuántos eran?'];
  if (u.quien === 'michel') return ['izquierda', '¿Qué hizo?'];
  return null;
}
async function porque(k: FichaId): Promise<void> {
  if (ocupado()) return;
  const info = plan() || mirado() ? undefined : $('info').innerHTML;
  lee(k); visible = k;
  if (wide.matches) { fichas(); $('completa').scrollTop = 0; return; }
  await leyendo(fichaHTML(k), 'Volver a la batalla', info);
}
const AVISO = '<p class="src ficha">Cada ficha indica sus fuentes. Un historiador aún no ha revisado el juego. ¿Viste un error? <a href="https://github.com/samueldaviddelacruz/batallas-dominicanas/issues" target="_blank" rel="noopener">Avísanos</a>.</p>';
async function archive() {
  if (ocupado()) return;
  nuevas().forEach(lee);
  const list = [...abiertas.keys()];
  await leyendo('<h2>Fichas históricas</h2>' + (list.length ? list.map(k => `<div class="ficha">${fichaHTML(k)}</div>`).join('') : '<p>Las fichas se abren cuando ocurre algo en la batalla.</p>') + AVISO, 'Cerrar');
}

/* ---------- Turno del jugador ---------- */
function hittable(p: Plan): Unit[] {
  const { u, reach } = p, to = destino(p);
  if (to) return E.targets(s, u, to);
  const m = new Map<number, Unit>(); reach.forEach(t => E.targets(s, u, t).forEach(d => m.set(d.id, d)));
  return [...m.values()];
}
function bestTile({ u, reach }: Plan, d: Unit): Step | null {
  let best: { v: number; t: Step } | null = null;
  for (const t of reach) {
    if (!E.targets(s, u, t).includes(d)) continue;
    const f = E.forecast(s, u, t, d), v = f.dmg * 1.5 - f.counter + E.terr(t.x, t.y).def * 0.6 - t.cost * 0.05;
    if (!best || v > best.v) best = { v, t };
  }
  return best && best.t;
}
/* El menú de la unidad elegida. En pantallas anchas va junto a ella y, al tocar una orden, se encoge a un botón para volver.
   En el teléfono taparía las casillas: va en el panel, en el sitio del aviso de fichas, para que el mapa no cambie de tamaño. */
function menu(): void {
  const el = $('ordenes'), p = estado.fase === 'unidad' ? estado : null;
  asoma = null; el.hidden = !p; $('globo').classList.remove('tapado');
  $('ficha').classList.toggle('ordena', !!p && !wide.matches);
  if (!p) return;
  const casa = $(wide.matches ? 'wrap' : 'ficha');
  if (el.parentElement !== casa) { casa.append(el); el.removeAttribute('style'); el.classList.remove('lejos'); }
  // En el panel quedan todas a la vista; tocar la elegida la suelta.
  el.innerHTML = p.orden && wide.matches ? `<button data-o="" aria-label="${nombreDe(p.orden)}: volver a las órdenes" title="Volver a las órdenes"><i class="ico volver"></i><span>Volver</span></button>`
    : ordenesDe(s, p.u, p.reach).map(o => `<button data-o="${o.id === p.orden ? '' : o.id}" class="${o.hay ? '' : 'nadie'}"${wide.matches ? '' : ` aria-pressed="${o.id === p.orden}"`}>${o.nombre}${o.nota ? `<small>${o.nota}</small>` : ''}</button>`).join('') + '<button data-o="esperar">Esperar</button>';
  ponMenu();
}
const caja = (u: Unit, p: Pos = u): Caja => { const q = campo.sitio(p, u), h = q.abajo - q.arriba, w = h * 0.6, v = $('vista'); return { x: v.offsetLeft + q.x - w / 2, y: v.offsetTop + q.arriba, w, h }; };
function ponMenu(): void {
  const el = $('ordenes'); if (el.hidden || estado.fase !== 'unidad' || !wide.matches) return;
  const { u, reach, orden } = estado, W = $('wrap').clientWidth, H = $('wrap').clientHeight, yo = caja(u), cx = yo.x + yo.w / 2, cy = yo.y + yo.h / 2;
  el.classList.toggle('lejos', cx < 0 || cx > W || cy < 0 || cy > H); // al arrastrar el mapa, la unidad puede quedar fuera
  const arriba = $('pista').hidden ? $('zoom') : $('pista'), techo = arriba.offsetTop + arriba.offsetHeight + 4;
  const blancos = (orden ? alcanza(s, u, reach, orden) : hittable({ ...estado })).map(d => caja(d));
  // El cañón tiene una o dos casillas adonde ir: que tampoco queden debajo.
  if (u.type === 'art') reach.forEach(t => { if (t.x !== u.x || t.y !== u.y) blancos.push(caja(u, t)); });
  const casillas = orden && orden !== 'mover' ? [] : reach.map(t => caja(u, t));
  const { x, y } = hueco({ x: 4, y: techo, w: W - 8, h: H - techo - 4 }, { w: el.offsetWidth, h: el.offsetHeight }, yo, blancos, casillas);
  el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px';
  // En pantallas pequeñas pueden coincidir con lo que dice Toño: manda el menú.
  const g = $('globo'); g.classList.toggle('tapado', !g.hidden && g.offsetLeft < x + el.offsetWidth && g.offsetLeft + g.offsetWidth > x && g.offsetTop < y + el.offsetHeight && g.offsetTop + g.offsetHeight > y);
}
const ordenDe = (t: EventTarget | null): string | undefined => t instanceof Element ? t.closest<HTMLElement>('#ordenes button')?.dataset.o : undefined;
const esOrden = (o: string | undefined): o is Orden => !!o && o in PASO;
const mira = (o: Orden | null): void => { if (asoma !== o) { asoma = o; repinta(); } };
// Con ratón, pasar por encima enseña el alcance; con el dedo no hay encima, así que lo enseña el toque.
$('ordenes').addEventListener('pointerover', e => { const o = ordenDe(e.target); if (e.pointerType === 'mouse') mira(esOrden(o) ? o : null); });
$('ordenes').addEventListener('pointerleave', () => mira(null));
$('ordenes').addEventListener('focusin', e => { const o = ordenDe(e.target); if (e.target instanceof Element && e.target.matches(':focus-visible')) mira(esOrden(o) ? o : null); });
$('ordenes').addEventListener('focusout', () => mira(null));
$('ordenes').onclick = e => {
  const o = ordenDe(e.target);
  if (o === undefined || estado.fase !== 'unidad') return;
  if (o === 'esperar') { const { u, reach } = estado; estado = { fase: 'destino', u, reach, to: { x: u.x, y: u.y } }; return void commit(); }
  estado = { ...estado, orden: esOrden(o) ? o : null }; panel();
};
const espera = (): void => { estado = { fase: 'espera' }; };
const select = (u: Unit): void => { estado = { fase: 'unidad', orden: null, u, reach: E.reachable(s, u) }; };
const mirarEnemigo = (foe: Unit, mia: Unit | null): void => {
  estado = { fase: 'enemigo', foe, mia }; panel();
  // Que se vean él, hasta dónde baja y a quién amenaza.
  const { pasos, blancos } = E.amenaza(s, foe);
  void mirar(...blancos, { x: foe.x, y: Math.max(...pasos.map(t => t.y)) }, foe);
};
const TIPS: Readonly<Record<UnitType, string>> = {
  inf: 'Dispara a la casilla de al lado. Resiste mejor en fosos y fuertes.',
  gren: 'Infantería de choque. Pega más fuerte.',
  cav: 'Rápida. Pierde fuerza contra las lanzas.',
  and: 'Si avanzan 2 casillas o más antes de atacar, cargan: más daño y sin respuesta.',
  art: 'Alcance 3. El primer cañonazo espanta a la caballería. De lejos la bala hace poco daño. A 2 casillas o menos usa metralla: mucho más daño, también a los enemigos pegados al blanco. No mueve y dispara en el mismo turno.',
};
const cura = (x: number, y: number): boolean => 'FC'.includes(E.tile(x, y));
/* Con `mio`, el plan del jugador para esta unidad: añade qué significa cada color del mapa. */
/** Diez rayas de fuerza; las últimas `pierde` son las que caerían con este ataque. */
const rayas = (u: Unit, pierde = 0): string => `<span class="fuerza" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i class="${i < u.hp - pierde ? 'va' : i < u.hp ? 'cae' : ''}"></i>`).join('')}</span>`;
const cara = (u: Unit): string => `<canvas class="busto ${u.side}" width="72" height="72" data-u="${u.id}" aria-hidden="true"></canvas>`;
/** Cara a cara antes de atacar: lo que perdería cada uno. */
function duelo(a: Unit, d: Unit, dmg: number, counter: number): string {
  const lado = (u: Unit, n: number): string => `<div class="rival ${u.side}"><b>${u.name.split(' · ')[0]}</b>${cara(u)}<div><span class="queda">${u.hp}${n ? ` → <strong>${u.hp - n}</strong>` : ''}</span>${rayas(u, n)}</div></div>`;
  return `<div class="duelo">${lado(a, counter)}<i class="contra">contra</i>${lado(d, dmg)}</div>`;
}
function describe(u: Unit, mio?: Plan): string {
  const paso = mio?.fase === 'unidad' && mio.orden ? PASO[mio.orden][(mio.orden === 'mover' ? mio.reach.length > 1 : alcanza(s, u, mio.reach, mio.orden).length) ? 0 : 1] : '';
  const [nombre, clase] = u.name.split(' · '); // «Libertad · cañón de a dos»
  const gun = u.type === 'art', gone = gun && !!mio && seMueve(mio);
  const key = !mio ? (u.side === 'dr' && u.done ? '<p class="clave"><b>Ya actuó en este turno.</b></p>' : '') : paso ? `<p class="clave"><b>${paso}</b></p>` : `<p class="clave"><i class="mv"></i>Mover ${gone ? 'Si se mueve, no dispara.' : `<i class="at"></i>${gun ? 'Bala' : 'Atacar'}${gun ? ' <i class="gr"></i>Metralla' : ''}`}</p>`;
  const t = E.terr(u.x, u.y);
  const q = pregunta(u);
  const amenaza = u.side !== 'ht' ? '' : `<p class="clave"><i class="mv"></i>Puede moverse${E.cruza(u) ? '' : ' <i class="at"></i>Puede atacar'}</p><p>${E.cruza(u) ? 'Va a juntarse con la otra columna: en su próximo turno no ataca.' : 'En su próximo turno puede atacar a quien esté en cualquier casilla marcada.'}</p>`;
  return `<div class="carta">${cara(u)}<div><p class="quien"><b>${nombre}</b>${q ? `<button class="porque" data-k="${q[0]}">${q[1]}</button>` : ''}</p><p class="tipo">${!clase ? E.TYPES[u.type].name : gun ? 'C' + clase.slice(1) : `${E.TYPES[u.type].name} · ${clase}`}, fuerza ${u.hp}/10</p>${rayas(u)}</div></div>${key}${amenaza}<p>${t.name}${t.def > 0 ? `: defensa +${t.def}` : t.def < 0 ? ': recibe más daño' : ''}.${u.side === 'dr' && cura(u.x, u.y) ? ' Aquí recupera 1 de fuerza por turno.' : ''}</p><p>${TIPS[u.type]}</p>`;
}
function panel(html?: string): void {
  const p = plan(), m = mirado(), left = s.units.filter(o => o.side === 'dr' && !o.done).length;
  $('clock').textContent = `${E.clock(s.turn)} · ${s.turn}/${E.MAX_TURN}`;
  $('attack').hidden = p?.fase !== 'blanco'; $('wait').hidden = p?.fase !== 'destino'; $('wait').textContent = p && seMueve(p) ? 'Mover aquí' : 'Esperar'; $('cancel').hidden = !p && !m; $('cancel').textContent = !m ? 'Cancelar' : m.mia ? 'Volver a tu unidad' : 'Cerrar'; $('end').hidden = !!p || !!m;
  $('undo').hidden = !s.moves.length || (estado.fase !== 'espera' && estado.fase !== 'unidad');
  $('end').disabled = $('cards').disabled = ocupado(); $('end').className = left ? '' : 'main'; $('end').textContent = left && !ocupado() ? `Terminar turno (${left} sin actuar)` : 'Terminar turno';
  apunte = queHaria(); informa(html);
  menu(); fichas(); draw();
}
function informa(html?: string): void {
  const p = plan(), m = mirado(), left = s.units.filter(o => o.side === 'dr' && !o.done).length;
  const pelea = apunte?.hace === 'atacar' ? apunte : p?.fase === 'blanco' ? p : null;
  if (html) $('info').innerHTML = html;
  else if (p && pelea) {
    const { u } = p, { foe: d, to } = pelea, f = E.forecast(s, u, to, d);
    $('info').innerHTML = (pelea === apunte ? '<p class="clave"><b>Haz clic para elegir este ataque.</b></p>' : '') + duelo(u, d, f.dmg, f.counter) + `<p>Haces ${f.dmg} de daño${f.dmg >= d.hp ? ' y rompes la unidad' : ''}. ${f.counter ? `Recibes ${f.counter}.` : 'No hay respuesta.'}</p>` +
      (f.charge ? '<p>Carga de los andulleros.</p>' : '') + (f.grape ? `<p>Metralla${f.splash.length ? `: también hiere a ${f.splash.length} más` : ''}.</p>` : u.type === 'art' ? '<p>Bala: de lejos hace poco daño.</p>' : '');
  } else if (p) $('info').innerHTML = describe(p.u, p);
  else if (m) $('info').innerHTML = (m.mia ? '<p>Fuera del alcance de tu unidad.</p>' : '') + describe(m.foe);
  else if (ocupado()) $('info').innerHTML = '<p>Turno haitiano…</p>';
  else $('info').innerHTML = `<p><b>Tu turno.</b> Resiste hasta las 5:00 p. m.</p><p>${left ? `Toca una unidad con flecha amarilla (${left} por actuar).` : 'Todas tus unidades actuaron. Termina el turno.'}</p><p>Pierdes si entran en Santiago o toman dos fuertes.</p><p class="${tomados().length ? 'peligro' : ''}">Fuertes tomados: ${tomados().length} de 2</p>`;
  $('info').querySelectorAll<HTMLCanvasElement>('canvas[data-u]').forEach(c => { const u = E.byId(s, Number(c.dataset.u)); if (u) campo.busto(lienzo(c), u); });
}
async function commit() {
  if (estado.fase !== 'destino' && estado.fase !== 'blanco') return;
  const { u, to } = estado, foe = estado.fase === 'blanco' ? estado.foe.id : null;
  estado = { fase: 'ocupado' }; panel('<p>…</p>');
  await perform(() => E.act(s, u.id, to, foe));
  if (terminada()) await calma();
  if (terminada()) return finish();
  espera(); panel();
}
/* Devuelve la última unidad que se movió y la deja elegida, para corregir enseguida. */
async function deshacer(): Promise<void> {
  const id = s.moves[s.moves.length - 1]?.id;
  if (id === undefined || (estado.fase !== 'espera' && estado.fase !== 'unidad')) return;
  estado = { fase: 'ocupado' }; panel('<p>…</p>');
  await perform(() => E.undo(s));
  const u = E.byId(s, id);
  if (u) select(u); else espera();
  panel();
  if (u) void mirar(u);
}
/** La casilla que vale en un toque: la de la figura que está ahí y, si no hay, la del suelo. */
function senala(p: Plan | null, { u, casilla, justo }: Toque): Pos | null {
  // Junto a una figura, pero no encima, manda la casilla a la que se puede ir.
  if (!u || !justo && p && casilla && p.reach.some(t => t.x === casilla.x && t.y === casilla.y)) return casilla;
  return p?.u === u ? destino(p) ?? u : u;
}
/** Desde dónde atacaría la unidad elegida a ese enemigo, si lo alcanza. */
function desdeDonde(p: Plan, foe: Unit): Pos | null {
  const to = destino(p);
  return to && E.targets(s, p.u, to).includes(foe) ? to : bestTile(p, foe);
}
function queHaria(): Apunte | null {
  const p = ocupado() ? null : plan(), t = p && campo.bajoRaton(), c = t && senala(p, t); if (!c) return null;
  const o = E.unitAt(s, c.x, c.y), orden = ordenVista(p), to = destino(p);
  if (o?.side === 'ht') {
    const desde = p.fase === 'blanco' && p.foe === o ? null : desdeDonde(p, o); // el que ya está elegido no se vuelve a ofrecer
    return desde && { hace: 'atacar', to: { x: desde.x, y: desde.y }, foe: o };
  }
  // Con otra orden, las casillas adonde ir no están marcadas.
  if (o || orden && orden !== 'mover' || to && clave(to) === clave(c)) return null;
  return p.reach.some(r => clave(r) === clave(c)) ? { hace: 'ir', to: { x: c.x, y: c.y } } : null;
}
function elige({ u, reach }: Plan, a: Apunte): void {
  estado = a.hace === 'ir' ? { fase: 'destino', u, reach, to: a.to } : { fase: 'blanco', u, reach, to: a.to, foe: a.foe };
  panel();
}
/* Un toque en el mapa. */
function tocar(toque: Toque): void {
  if (ocupado()) return;
  const p = plan(), c = senala(p, toque);
  if (!c) return;
  son.suena('toque', { fuerza: 0.7 });
  const { x, y } = c, o = E.unitAt(s, x, y);
  if (p?.fase === 'unidad' && p.orden && o === p.u) { estado = { ...p, orden: null }; return panel(); } // tocar la unidad devuelve el menú
  if (p && o && o.side === 'ht') {
    if (p.fase === 'blanco' && p.foe === o) return void commit();
    const to = desdeDonde(p, o);
    return to ? elige(p, { hace: 'atacar', to: { x: to.x, y: to.y }, foe: o }) : mirarEnemigo(o, p.u);
  }
  if (o && o.side === 'dr' && o !== p?.u) {
    if (o.done) { espera(); return panel(describe(o)); }
    select(o); sugiereVista(); panel();
    // Que se vean la unidad, hasta dónde llega hacia el enemigo y a quién puede atacar.
    const q = plan(); if (q) void mirar(...hittable(q), { x: o.x, y: Math.max(0, o.y - E.TYPES[o.type].range) }, o);
    return;
  }
  if (p && p.reach.some(t => t.x === x && t.y === y)) {
    if (p.fase === 'destino' && p.to.x === x && p.to.y === y) return void commit();
    return elige(p, { hace: 'ir', to: { x, y } });
  }
  if (o?.side === 'ht') return mirado()?.foe === o ? cancelar() : mirarEnemigo(o, mirado()?.mia ?? null);
  espera();
  const t = E.terr(x, y), ch: Tile = E.tile(x, y);
  panel(o ? describe(o) : `<p><b>${t.name}</b></p><p>${ch === '#' ? 'Nadie puede pasar por aquí. A los fuertes se entra por delante o por detrás.' : `Cuesta ${t.cost} de movimiento.`} ${t.def > 0 ? `Defensa +${t.def}.` : t.def < 0 ? 'Quien lo cruza recibe más daño.' : ch === '#' ? '' : 'Sin protección.'}${cura(x, y) ? ' Tus unidades recuperan 1 de fuerza por turno.' : ''}</p>${ch === 'C' ? '<p>Si entra una unidad haitiana, pierdes.</p>' : ch === 'F' ? '<p>Si los haitianos toman dos fuertes, pierdes.</p>' : ''}`);
}
$('attack').onclick = $('wait').onclick = () => void commit();
const cancelar = () => { if (ocupado()) return; const mia = mirado()?.mia; if (mia) select(mia); else espera(); panel(); };
$('cancel').onclick = cancelar;
$('undo').onclick = () => void deshacer();
$('info').onclick = e => {
  const b = e.target instanceof Element ? e.target.closest<HTMLElement>('.porque') : null, k = claves(FICHAS).find(f => f === b?.dataset.k);
  if (k) void porque(k);
};
$('cards').onclick = () => void archive(); $('leer').onclick = () => void read();
$('antes').onclick = () => pasa(-1); $('luego').onclick = () => pasa(1);
wide.addEventListener('change', () => { menu(); fichas(); });
/* Volumen: se abre sin detener la batalla y se recuerda. */
function volumen(): void {
  const { musica, efectos, mudo } = son.vol;
  $('mute').innerHTML = mudo ? '<i class="ico mudo"></i><span>Sin sonido</span>' : '<i class="ico sonido"></i><span>Sonido</span>';
  $('volmus').value = String(musica); $('volefe').value = String(efectos); $('volmus').disabled = $('volefe').disabled = mudo;
  $('callar').textContent = mudo ? 'Activar el sonido' : 'Quitar el sonido';
}
const cambia = (v: Parameters<typeof son.ajusta>[0]): void => { son.ajusta(v); guarda('volumen', JSON.stringify(son.vol)); volumen(); };
const abreVolumen = (si: boolean): void => { $('volumen').hidden = !si; $('mute').setAttribute('aria-expanded', String(si)); };
volumen();
$('mute').onclick = () => abreVolumen($('volumen').hidden !== false);
$('volmus').oninput = () => cambia({ musica: Number($('volmus').value) });
$('volefe').oninput = () => cambia({ efectos: Number($('volefe').value) });
$('volefe').onchange = () => { son.suena('fusil'); }; // para oír cómo queda
$('callar').onclick = () => cambia({ mudo: !son.vol.mudo });
document.addEventListener('pointerdown', e => { if (e.target instanceof Element && !e.target.closest('#volumen,#mute,#dlg')) abreVolumen(false); });
/** Enter hace lo que se ve resaltado y, si no hay nada bajo el ratón, confirma el plan. */
function confirma(e: KeyboardEvent): void {
  if (e.target instanceof Element && e.target.closest('button,a,input')) return; // quien llega a un botón con el teclado, lo pulsa
  const p = plan(); if (!p || e.repeat) return;
  if (apunte) { son.suena('toque', { fuerza: 0.7 }); elige(p, apunte); } else void commit();
}
document.addEventListener('keydown', e => {
  if (!$('misiones').hidden && !$('dlg').open && e.key === 'Escape') return aPortada();
  if ($('dlg').open || !$('portada').hidden || !$('misiones').hidden) return;
  if (e.key === 'Escape' && !$('volumen').hidden) { abreVolumen(false); $('mute').focus(); return; }
  if (e.key === 'Escape' && (plan() || mirado())) cancelar();
  if (e.key === 'Enter' && !ocupado()) confirma(e);
  if (e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey) && !e.shiftKey) { e.preventDefault(); void deshacer(); }
});

$('end').onclick = () => void terminar();
async function terminar(): Promise<void> {
  if (ocupado()) return;
  quitaPista();
  estado = { fase: 'ocupado' }; panel();
  son.musica('marcha');
  await banner('Turno haitiano', 600);
  E.startEnemy(s);
  while (!terminada() && s.units.some(u => u.side === 'ht' && !u.done)) {
    const antes = tomados(), hubo = canon();
    ritmo = 0.65; await perform(() => E.enemyStep(s)); ritmo = 1;
    const cayo = tomados().find(f => !antes.includes(f));
    if (cayo && !terminada()) await banner(`¡Tomaron el fuerte ${cayo.name}! Si toman otro, pierdes`, 1500);
    if (hubo && !canon()) dice('canon', true); else if (cayo) dice('fuerte', true);
  }
  await calma();
  if (terminada()) return finish();
  const ya = new Set(s.units.map(u => u.id)), w = E.nextTurn(s);
  if (terminada()) return finish();
  panel('<p>…</p>');
  if (w && w.join) await escena('giro', haitianas().filter(u => !ya.has(u.id)));
  draw();
  if (w) await mirar(...haitianas().filter(u => !ya.has(u.id)));
  await banner(w ? (w.join ? 'Se juntan y atacan por nuestra derecha' : w.side === 'izquierdo' ? 'Otro ataque por nuestra izquierda, junto al río' : 'Otro ataque por nuestra derecha') : E.clock(s.turn), w ? 1300 : 700);
  musicaDeTurno();
  await linea();
  if (w && w.side === 'derecho') card('derecha');
  const porTurno: Readonly<Record<number, FichaId>> = { 3: 'ocupacion', 5: 'fuerza', 8: 'rio' };
  const nueva = porTurno[s.turn];
  if (nueva) card(nueva);
  const tiro = cuenta.metralla || dicho.has('cerca') ? null : E.aTiroDeMetralla(s);
  if (s.turn === E.MAX_TURN) dice('final', true);
  else if (tiro) { // la primera vez que los tiene a tiro: es la regla que decide la batalla
    await mirar(tiro.blanco, tiro.canon);
    senal = { id: tiro.canon.id, turno: s.turn }; dice('cerca', true);
  }
  espera(); panel();
}

/* ---------- Inicio y final ---------- */
// Quien pierde también ve lo que pasó.
const despues = () => `<h2 class="ficha">Lo que pasó en 1844</h2><p class="src">Toca un título para leer más.</p>${titulos(DESPUES)}`;
const pendientes = () => { const ks = nuevas(); ks.forEach(lee); return ks.length ? `<h2 class="ficha">Lo que no leíste durante la batalla</h2>${titulos(ks)}` : ''; };
function comparar(over: Outcome): string {
  const n = (c: number, uno: string, varios: string) => c === 1 ? `1 ${uno}` : `${c} ${varios}`;
  const tuya: Record<keyof typeof REAL, string> = {
    tregua: !over.win ? `Santiago cayó a ${/^1:/.test(E.clock(s.turn)) ? 'la' : 'las'} ${E.clock(s.turn)}` : over.why === 'tiempo' ? 'Resististe hasta las 5:00 p. m.' : 'Rechazaste todos los ataques antes de las 5:00 p. m.',
    bajas: `${s.lost ? `Perdiste ${n(s.lost, 'unidad', 'unidades')}` : 'No perdiste ninguna unidad'} y ${s.killed ? `derrotaste ${n(s.killed, 'unidad haitiana', 'unidades haitianas')}` : 'no derrotaste ninguna'}.`,
    metralla: cuenta.metralla ? `La disparaste ${n(cuenta.metralla, 'vez', 'veces')}.` : 'No la usaste.',
    caballeria: s.fled ? `${n(s.fled, 'unidad huyó', 'unidades huyeron')} al primer cañonazo.` : 'No llegó a huir.',
    andulleros: cuenta.carga ? `Cargaron ${n(cuenta.carga, 'vez', 'veces')}.` : 'No cargaron.',
  };
  return `<h2 class="ficha">Tu batalla y la real</h2>${claves(REAL).map(k => {
    const r = REAL[k], t = FICHAS[k].tag;
    return `<div class="real"><h3>${r.title}</h3><p><b>Tú</b>${tuya[k]}</p><p><b>1844</b><span>${r.text} <i class="tag ${t}">${TAGS[t]}</i></span></p></div>`;
  }).join('')}<p class="src">Una unidad del juego no equivale a una cantidad exacta de hombres. Las fuentes están en las fichas.</p>`;
}
const DESPUES: FichaId[] = ['tregua', 'hoja', 'bajas', 'herard', 'juana'];
async function finish(): Promise<void> {
  const over = s.over;
  if (!over) return;
  DESPUES.forEach(k => { if (!abiertas.has(k)) lee(k); });
  estado = { fase: 'ocupado' }; panel('<p>La batalla terminó.</p>');
  if (!over.win) {
    son.remate('derrota');
    await celebrar(haitianas());
    const alMapa = await ask(`<h2>Santiago ha caído</h2><p>${over.why === 'ciudad' ? 'Una unidad haitiana entró en la ciudad.' : 'El ejército haitiano tomó dos fuertes.'} No fue lo que pasó en 1844: la línea aguantó.</p><p><b>Consejo:</b> deja los cañones en los fuertes, espera a que las columnas se acerquen a 2 casillas y guarda la reserva para tapar huecos.</p>${comparar(over)}${despues()}${pendientes()}`, 'Volver a intentar', 'Ver el mapa');
    return alMapa ? aMapa() : start(false);
  }
  gana('santiago');
  if (over.why === 'tiempo') $('clock').textContent = '5:00 p. m.';
  const c = await escena('tregua', haitianas());
  s.units = s.units.filter(u => u.side === 'dr'); draw();
  await linea(); son.remate('victoria'); await celebrar(s.units);
  const nota = c === 'hoja' ? '<p>Mostraste la hoja falsa. Es lo que se cuenta que hicieron en 1844.</p>' : c === 'sinhoja' ? '<p>No mostraste la hoja falsa. Se cuenta que en 1844 sí lo hicieron.</p>' : '';
  const rank = !s.lost ? 'Ni una sola unidad perdida, como en el parte de Imbert.' : s.lost <= 3 ? 'Una defensa firme.' : 'Ganaste, pero a un precio alto.';
  await ask(`<h2>¡Santiago resiste!</h2><p><b>${rank}</b></p>${nota}${comparar(over)}${despues()}${pendientes()}`, 'Ver el mapa');
  aMapa();
}
async function start(first: boolean): Promise<void> {
  s = E.create(); cuenta = { metralla: 0, carga: 0 }; senal = null; dicho.delete('cerca'); pos.clear(); ghosts.clear(); rumbo.clear(); gestos.clear(); ordenes.clear(); fx = []; estado = { fase: 'ocupado' }; panel('<p>…</p>');
  if (first) {
    try { await campo.listo; } catch {
      await ask('<h2>No se pudo cargar el mapa</h2><p>Revisa tu conexión e inténtalo otra vez.</p>', 'Volver a cargar');
      return location.reload();
    }
    await escena('inicio', haitianas());
  }
  if (first) await ask(`<h2>Santiago, 30 de marzo de 1844</h2>
    <p>Defiende la ciudad del ejército haitiano. José María Imbert está al mando; tú das sus órdenes.</p>
    <ul><li>En cada turno, cada unidad puede actuar una vez: moverse, atacar o ambas cosas. No tienes que usarlas todas.</li><li>Resiste hasta las 5:00 p. m. (10 turnos).</li><li>Pierdes si el enemigo entra en Santiago o toma dos fuertes.</li><li>Los cañones pegan mucho más fuerte a 2 casillas o menos: es la metralla. También hiere a los enemigos pegados al blanco.</li><li>Arrastra el mapa para recorrerlo. Acércalo o aléjalo con dos dedos, la rueda del ratón o los botones. Si se juntan muchos soldados, toca «Desde arriba».</li></ul>
    <p class="src">Basado en trabajos de historiadores y en prensa; ningún historiador ha revisado aún el juego. Toño es un personaje inventado, y los diálogos son recreados. El mapa es esquemático, y los rostros y la ropa son una aproximación.</p>`, 'A las armas');
  son.campo(true); musicaDeTurno();
  await mirar(...haitianas());
  await banner('12:00. Atacan por nuestra izquierda, junto al río', 1200);
  await linea();
  card('izquierda');
  espera(); panel();
}
/* ---------- Portada, mapa y batalla: solo una a la vez ---------- */
type Pantalla = 'portada' | 'misiones' | 'batalla';
function muestra(p: Pantalla): void {
  $('portada').hidden = p !== 'portada'; $('misiones').hidden = p !== 'misiones';
  document.querySelectorAll('header,main').forEach(e => e.toggleAttribute('inert', p !== 'batalla'));
  paisaje.tapa(p !== 'portada');
  if (p !== 'batalla') { son.campo(false); son.musica('recuerdo'); }
}
const ganadas = leeGanadas(guardado('ganadas'));
function gana(b: Jugable): void { ganadas.add(b); guarda('ganadas', JSON.stringify([...ganadas])); }
let empezada = false; // la escena inicial y las reglas salen una vez por visita
const EMPIEZA: Readonly<Record<Jugable, () => Promise<void>>> = {
  santiago: () => { const primera = !empezada; empezada = true; return start(primera); },
};
const mapa = crearMapa({ mapa: $('mapa'), hoja: $('mision') }, calm, b => { muestra('batalla'); void EMPIEZA[b](); });
function aMapa(): void { muestra('misiones'); mapa.abre(ganadas); }
function aPortada(): void { muestra('portada'); $('jugar').focus({ preventScroll: true }); }
$('altitulo').onclick = aPortada;
const paisaje = crearPortada($('cielo'), lienzo($('cielo')), calm, c => { $('banderin').style.cssText = `left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px`; });

const pulsa = (b: HTMLButtonElement): Promise<void> => new Promise(r => { b.addEventListener('click', () => r(), { once: true }); });
/** Los mismos controles de volumen de la batalla, prestados al diálogo mientras está abierto. */
async function opciones(): Promise<void> {
  const v = $('volumen'), casa = v.parentElement, cierre = ask('<h2>Opciones</h2>', 'Cerrar');
  $('dlgbody').append(v); v.hidden = false;
  await cierre;
  v.hidden = true; casa?.append(v);
}
const PARTES = { casa: $('intro'), chispas: $('lumbre'), letra: $('subtitulo'), saltar: $('saltaintro') };
async function portada(): Promise<void> {
  const b = $('banderin');
  $('opciones').onclick = () => void opciones();
  b.onclick = () => void ask(fichaHTML('bandera'), 'Cerrar');
  const titulo = (si: boolean, va = 0): void => { $('titulo').hidden = b.hidden = !si; son.musica(si ? 'recuerdo' : 'nada', va); };
  const intro = async (desde = 0): Promise<void> => {
    titulo(false); paisaje.tapa(true);
    await verIntro(PARTES, son.vol, calm, va => { paisaje.tapa(false); titulo(true, va); }, desde);
    guarda('intro', 'vista');
  };
  // La primera vez se ve la intro. Con ?intro=32 en la dirección se ve siempre, desde ese segundo: sirve para revisarla.
  const pide = new URLSearchParams(location.search).get('intro'), toca = pide !== null || !guardado('intro');
  if (toca) { preparaIntro(son.vol); $('toca').classList.add('negro'); } // la intro sale de lo negro; los píxeles se ven al final
  await pulsa($('toca')); // los navegadores no dejan sonar nada antes del primer toque
  $('toca').hidden = true;
  if (toca) await intro(Number(pide) || 0); else titulo(true);
  $('jugar').focus({ preventScroll: true }); son.prepara();
  $('jugar').onclick = aMapa;
  $('verintro').onclick = () => void intro().then(() => $('verintro').focus({ preventScroll: true }));
}
void portada();
declare global { interface Window { __game: { readonly s: State; readonly busy: boolean; readonly sitio: typeof campo.sitio; readonly son: typeof son; readonly intro: (t: number) => Promise<void> } } }
window.__game = { get s() { return s; }, get busy() { return ocupado(); }, sitio: campo.sitio, son, intro: t => paraIntro(PARTES, t) };
