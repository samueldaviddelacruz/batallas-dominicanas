/* Interfaz: dibujo, toques, animaciones y escenas. Las reglas están en engine.ts; los textos, en datos.ts. */
import * as E from './engine';
import type { GameEvent, HaitianUnit, Outcome, Pos, State, Step, Tile, Unit, UnitType } from './engine';
import { ESCENAS, FICHAS, FRASES, REAL, TAGS, VOCES } from './datos';
import type { EscenaInicial, Ficha, FichaId, FraseId, Linea, Movimiento, Ramal } from './datos';
import { figura, retrato, sprite, suelo } from './sprites';
import type { Figura } from './sprites';

// Todo id de index.html que usa el juego, con su clase. Un id mal escrito no compila.
const IDS = {
  board: HTMLCanvasElement, cara: HTMLCanvasElement, dlg: HTMLDialogElement,
  cards: HTMLButtonElement, mute: HTMLButtonElement, leer: HTMLButtonElement, antes: HTMLButtonElement, luego: HTMLButtonElement,
  attack: HTMLButtonElement, wait: HTMLButtonElement, cancel: HTMLButtonElement, undo: HTMLButtonElement, end: HTMLButtonElement,
  clock: HTMLElement, wrap: HTMLElement, vista: HTMLElement, banner: HTMLElement, globo: HTMLElement, panel: HTMLElement, info: HTMLElement,
  completa: HTMLElement, paso: HTMLElement, cual: HTMLElement, escena: HTMLElement, voz: HTMLElement, nota: HTMLElement, texto: HTMLElement,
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

interface Punto { x: number; y: number }
interface Actor extends Punto { readonly k: Figura; orden?: object }
type Efecto = Punto & { a: number; readonly col: string } & ({ readonly text: string } | { readonly text?: never; readonly size: number });
type Zonas = { readonly fire: Set<string>; readonly grape: Set<string> };

const cv = $('board'), vista = $('vista'), g = lienzo(cv);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* En qué está la pantalla. Cada fase lleva solo lo suyo: no hay blanco sin destino, ni destino sin unidad. */
interface Elegida { readonly u: Unit; readonly reach: readonly Step[] }
type Turno =
  | { readonly fase: 'espera' }
  | { readonly fase: 'unidad' } & Elegida
  | { readonly fase: 'destino'; readonly to: Pos } & Elegida
  | { readonly fase: 'blanco'; readonly to: Pos; readonly foe: Unit } & Elegida;
type Estado =
  | Turno
  | { readonly fase: 'ocupado' } // animaciones, escenas, turno haitiano o final
  | { readonly fase: 'leyendo'; readonly vuelve: Turno }; // un diálogo abierto; al cerrarlo, todo sigue como estaba
let s = E.create(), cell = 40, estado: Estado = { fase: 'ocupado' };
const ocupado = (): boolean => estado.fase === 'ocupado' || estado.fase === 'leyendo';
/** La unidad elegida y su plan, si hay. Se conserva mientras se lee. */
function plan(): Exclude<Turno, { fase: 'espera' }> | null {
  const e = estado.fase === 'leyendo' ? estado.vuelve : estado;
  return e.fase === 'espera' || e.fase === 'ocupado' ? null : e;
}
type Plan = NonNullable<ReturnType<typeof plan>>;
const destino = (p: Plan): Pos | null => p.fase === 'unidad' ? null : p.to;
const seMueve = (p: Plan): boolean => { const to = destino(p); return !!to && (to.x !== p.u.x || to.y !== p.u.y); };
const pos = new Map<number, Punto>(), ghosts = new Map<number, Unit>();
let fx: Efecto[] = [], shake = 0, muted = false, ac: AudioContext | null = null;
const seen = new Set<FichaId>(), unread = new Set<FichaId>();
const wide = matchMedia('(min-width: 800px)');
let cuenta = { metralla: 0, carga: 0 }; // para comparar con la batalla real
let shown = -1; // ficha visible en el panel lateral
const dicho = new Set<EscenaInicial | FraseId>(); // escenas y frases ya vistas: no se repiten al reintentar
let actores: Actor[] = [], habla: (() => Pos) | null = null, hablando: object | null = null;
const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
const claves = <K extends string>(o: Partial<Record<K, unknown>>) => Object.keys(o) as K[];
const casilla = (k: string): Pos => { const [x = 0, y = 0] = k.split(',').map(Number); return { x, y }; };

/* ---------- Sonido ---------- */
function sound(kind: 'art' | 'charge' | 'shot'): void {
  if (muted) return;
  try {
    ac = ac || new AudioContext();
    if (ac.state === 'suspended') void ac.resume();
    const len = kind === 'art' ? 0.55 : kind === 'charge' ? 0.3 : 0.14;
    const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
    n.buffer = b; f.type = 'lowpass'; f.frequency.value = kind === 'art' ? 320 : kind === 'charge' ? 900 : 2200; v.gain.value = kind === 'art' ? 0.9 : 0.3;
    n.connect(f).connect(v).connect(ac.destination); n.start();
  } catch { /* sin audio */ }
}

/* ---------- Dibujo ---------- */
function resize() {
  const w = $('wrap').clientWidth - 8, h = $('wrap').clientHeight - 8, r = window.devicePixelRatio || 1;
  const fit = Math.floor(Math.min(w / E.W, h / E.H)), medio = (vista.scrollTop + vista.clientHeight / 2) / cell;
  // Si el mapa entero dejaría casillas muy pequeñas para el dedo, llena el ancho y se arrastra.
  cell = fit >= 32 ? fit : Math.max(fit, Math.min(44, Math.floor(w / E.W)));
  cv.style.width = cell * E.W + 'px'; cv.style.height = cell * E.H + 'px';
  cv.width = Math.round(cell * E.W * r); cv.height = Math.round(cell * E.H * r);
  vista.scrollTop = medio * cell - vista.clientHeight / 2;
  bordes(); draw();
}
const largo = () => vista.scrollHeight - vista.clientHeight > 1; // el mapa no cabe entero
function bordes() {
  const t = vista.scrollTop, max = vista.scrollHeight - vista.clientHeight;
  $('wrap').classList.toggle('arriba', t > 2); $('wrap').classList.toggle('abajo', t < max - 2);
}
/* Mueve el mapa lo justo para que se vean estas filas. Si no caben todas, manda la última, con las demás que quepan. */
async function mirar(...filas: number[]): Promise<void> {
  if (!largo() || !filas.length) return;
  const caja = vista.getBoundingClientRect(), tapa = $('escena').hidden || wide.matches ? caja.bottom : $('escena').getBoundingClientRect().top;
  const alto = Math.min(caja.bottom, tapa) - caja.top, ult = filas[filas.length - 1] ?? 0;
  let lo = Math.min(...filas) - 0.3, hi = Math.max(...filas) + 1.3;
  if ((hi - lo) * cell > alto) { if (ult === Math.min(...filas)) hi = lo + alto / cell; else lo = hi - alto / cell; }
  const de = vista.scrollTop;
  let a = Math.max(de, hi * cell - alto); a = Math.min(a, lo * cell);
  a = Math.max(0, Math.min(vista.scrollHeight - vista.clientHeight, a));
  if (Math.abs(a - de) > 2) await anim(280, k => { vista.scrollTop = de + (a - de) * k * (2 - k); });
}
// La línea, sin la reserva de la ciudad, para que también se vea a quien se acerca.
const linea = () => mirar(...s.units.filter(u => u.side === 'dr' && u.y < 9).map(u => u.y).sort((a, b) => b - a));
function label(t: string | number, x: number, y: number, size: number, col = '#fff'): void {
  g.font = `700 ${size}px "Avenir Next","Segoe UI",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 3; g.strokeStyle = 'rgba(20,28,24,.9)'; g.strokeText(String(t), x, y); g.fillStyle = col; g.fillText(String(t), x, y);
}
function drawUnit(u: Unit, p: Pos, dim: boolean): void {
  const x = p.x * cell, y = p.y * cell, pad = cell * 0.04;
  g.globalAlpha = dim ? 0.55 : 1;
  g.drawImage(sprite(u.type, u.side), x + pad, y - pad, cell - 2 * pad, cell - 2 * pad);
  g.globalAlpha = 1;
  if (u.side === 'dr' && !u.done && !ocupado()) {
    const m = x + cell / 2, w = cell * 0.13;
    g.beginPath(); g.moveTo(m - w, y - w * 0.6); g.lineTo(m + w, y - w * 0.6); g.lineTo(m, y + w * 0.7); g.closePath();
    g.lineWidth = 3; g.strokeStyle = '#1b211e'; g.stroke(); g.fillStyle = '#f5d547'; g.fill();
  }
  const bw = cell * 0.8, bx = x + cell * 0.1, by = y + cell - 6;
  g.fillStyle = '#1b211e'; g.fillRect(bx - 1, by - 1, bw + 2, 5);
  g.fillStyle = u.side === 'dr' ? '#f5d547' : '#ff6b5e'; g.fillRect(bx, by, bw * Math.max(0, u.hp) / 10, 3);
  if (u.hp < 10) label(u.hp, x + cell * 0.84, y + cell * 0.7, Math.max(11, cell * 0.26));
}
function draw() {
  const r = cv.width / (cell * E.W);
  g.setTransform(r, 0, 0, r, 0, 0); g.imageSmoothingEnabled = false;
  if (shake) g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  for (let y = 0; y < E.H; y++) for (let x = 0; x < E.W; x++) g.drawImage(suelo(E.tile(x, y), x, y), x * cell, y * cell, cell + 0.5, cell + 0.5);
  const p = plan();
  if (p) {
    const { u, reach } = p, to = destino(p), gun = u.type === 'art', z = zones(p);
    zone(z.fire, 'rgba(214,30,44,.30)', '#c01626');
    if (gun) zone(z.grape, 'rgba(214,30,44,.30)', '#ffe08a');
    reach.forEach(t => {
      const m = gun ? cell * 0.3 : 1; // en los cañones, marca pequeña para no tapar el alcance
      g.fillStyle = gun ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.34)';
      if (!gun || t.x !== u.x || t.y !== u.y) g.fillRect(t.x * cell + m, t.y * cell + m, cell - 2 * m, cell - 2 * m);
    });
    box(u.x, u.y, '#fff');
    if (to && seMueve(p)) box(to.x, to.y, '#f5d547');
    const foe = p.fase === 'blanco' ? p.foe : null;
    hittable(p).forEach(d => box(d.x, d.y, d === foe ? '#fff' : '#e0202e', d === foe ? 4 : 3));
  }
  s.units.concat([...ghosts.values()].sort((a, b) => a.id - b.id)).sort((a, b) => a.y - b.y).forEach(o => {
    const pv = p && p.u === o && !ocupado() ? destino(p) : null;
    drawUnit(o, pos.get(o.id) || pv || o, o.side === 'dr' && o.done && !ocupado());
  });
  actores.forEach(a => g.drawImage(figura(a.k), a.x * cell, a.y * cell, cell, cell));
  if (habla) {
    const h = habla(), x = (h.x + 0.5) * cell, y = h.y * cell - 2, w = cell * 0.26;
    g.fillStyle = '#1b211e'; g.fillRect(x - w - 2, y - w - 2, 2 * w + 4, w + 4);
    g.fillStyle = '#fff'; g.fillRect(x - w, y - w, 2 * w, w);
    g.fillStyle = '#1b211e'; [-0.5, 0, 0.5].forEach(d => g.fillRect(x + d * w - 1.5, y - w / 2 - 1.5, 3, 3));
  }
  colocar();
  const lost = tomados();
  for (const k in E.FORTS) {
    const { x, y } = casilla(k), t = lost.includes(k);
    if (t) box(x, y, '#e0202e', 4);
    label((t ? '✕ ' : '') + fuerte(k), (x + 0.5) * cell, (y + 1) * cell + 6, Math.max(10, cell * 0.21), t ? '#ff9a90' : '#ffe9a8');
  }
  label('SANTIAGO', 4.5 * cell, 11.85 * cell, Math.max(11, cell * 0.25), '#ffe9a8');
  label('↑ Oeste', 8.2 * cell, 11.6 * cell, Math.max(10, cell * 0.22));
  fx.forEach(f => {
    if (f.text !== undefined) label(f.text, (f.x + 0.5) * cell, (f.y + 0.4 - f.a * 0.5) * cell, Math.max(15, cell * 0.42), f.col);
    else { g.globalAlpha = 1 - f.a; g.fillStyle = f.col; g.beginPath(); g.arc((f.x + 0.5) * cell, (f.y + 0.5) * cell, cell * (0.15 + f.a * f.size), 0, 7); g.fill(); g.globalAlpha = 1; }
  });
}
const fuerte = (k: string): string => E.FORTS[k] ?? k;
// Fuertes con una unidad haitiana encima; durante la animación, solo cuando ya llegó.
const tomados = () => Object.keys(E.FORTS).filter(k => s.units.some(u => {
  const p = pos.get(u.id) || u;
  return u.side === 'ht' && u.x + ',' + u.y === k && Math.abs(p.x - u.x) + Math.abs(p.y - u.y) < 0.3;
}));
/* Casillas que la unidad puede atacar este turno (y, si es cañón, las de metralla). */
function zones(p: Plan): Zonas {
  const { u, reach } = p, to = destino(p);
  const range = E.TYPES[u.type].range, fire = new Set<string>(), grape = new Set<string>();
  const from: readonly Pos[] = u.type === 'art' ? (seMueve(p) ? [] : [u]) : to ? [to] : reach;
  for (let y = 0; y < E.H; y++) for (let x = 0; x < E.W; x++) {
    const d = Math.min(99, ...from.map(t => E.dist(t, { x, y })));
    if (d < 1 && (u.type === 'art' || to)) continue;
    if (d <= range) fire.add(x + ',' + y);
    if (u.type === 'art' && d <= 2) grape.add(x + ',' + y);
  }
  if (u.type !== 'art' && !to) reach.forEach(t => fire.delete(t.x + ',' + t.y));
  return { fire, grape };
}
function zone(set: Set<string>, fill: string, line: string): void {
  g.lineWidth = 2; g.strokeStyle = line;
  set.forEach(k => {
    const { x, y } = casilla(k), X = x * cell, Y = y * cell;
    g.fillStyle = fill; g.fillRect(X, Y, cell, cell);
    // Solo el borde exterior: se distingue también sin depender del color.
    ([[0, -1, X, Y, X + cell, Y], [0, 1, X, Y + cell, X + cell, Y + cell], [-1, 0, X, Y, X, Y + cell], [1, 0, X + cell, Y, X + cell, Y + cell]] as const).forEach(([dx, dy, a, b, c, d]) => {
      if (set.has((x + dx) + ',' + (y + dy))) return;
      g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke();
    });
  });
}
function box(x: number, y: number, col: string, w = 3): void { g.strokeStyle = col; g.lineWidth = w; g.strokeRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4); }
function anim(ms: number, fn: (k: number) => void): Promise<void> {
  return new Promise<void>(res => {
    const t0 = performance.now(), dur = calm ? Math.min(ms, 80) : ms;
    let over = false;
    const finish = () => { if (over) return; over = true; fn(1); draw(); res(); };
    const step = (t: number) => { if (over) return; const k = Math.min(1, (t - t0) / dur); fn(Math.max(0, k)); draw(); if (k < 1) requestAnimationFrame(step); else finish(); };
    requestAnimationFrame(step);
    setTimeout(finish, dur + 250); // por si la pestaña está oculta
  });
}

/* ---------- Reproducir sucesos ---------- */
async function perform(fn: () => GameEvent[] | null): Promise<void> {
  const before = new Map(s.units.map(u => [u.id, { ...u }]));
  const ev = fn() ?? [];
  let bolted = false;
  // El motor ya aplicó el resultado; aquí se muestra paso a paso.
  const real = s.units.map(u => [u, u.hp] as const);
  real.forEach(([u]) => { const b = before.get(u.id); if (b) u.hp = b.hp; });
  for (const [id, u] of before) {
    if (!E.byId(s, id)) ghosts.set(id, u);
    pos.set(id, { x: u.x, y: u.y });
  }
  for (const e of ev) {
    if (e.t === 'move') {
      const [desde, ...resto] = e.path;
      if (!desde) continue;
      await mirar(desde.y, (resto[resto.length - 1] ?? desde).y);
      let a = desde;
      for (const b of resto) {
        const de = a;
        await anim(95, k => { pos.set(e.id, { x: de.x + (b.x - de.x) * k, y: de.y + (b.y - de.y) * k }); });
        a = b;
      }
    } else if (e.t === 'attack') {
      await mirar(e.from.y, e.to.y);
      sound(e.type === 'art' ? 'art' : e.charge ? 'charge' : 'shot');
      const puff: Efecto = { x: e.from.x, y: e.from.y, a: 0, size: e.type === 'art' ? 0.8 : 0.4, col: '#f2efe6' }; fx.push(puff);
      if (e.charge) void banner('¡A la carga!', 500);
      const dx = e.to.x - e.from.x, dy = e.to.y - e.from.y, lunge = e.type === 'art' ? -0.08 : 0.28;
      await anim(e.type === 'art' ? 260 : 190, k => {
        puff.a = k; const w = Math.sin(k * Math.PI) * lunge;
        pos.set(e.id, { x: e.from.x + dx * w, y: e.from.y + dy * w });
        shake = e.type === 'art' && !calm ? 6 * (1 - k) : 0;
      });
      shake = 0; fx = fx.filter(f => f !== puff);
      if (e.side === 'dr' && e.grape) cuenta.metralla++;
      if (e.side === 'dr' && e.charge) cuenta.carga++;
      if (e.side === 'dr' && e.grape && e.splash) { card('metralla'); if (!ev.some(o => o.t === 'flee')) dice('metralla'); }
      if (e.charge) { card('andulleros'); dice('carga'); }
    } else if (e.t === 'flee') {
      if (!bolted) { bolted = true; await mirar(e.from.y); void banner('¡La caballería huye!', 900); card('caballeria'); dice('huida', true); }
      await anim(420, k => { pos.set(e.id, { x: e.from.x, y: e.from.y + (e.to.y - e.from.y) * k * k }); });
      ghosts.delete(e.id);
    } else if (e.t === 'hit') {
      const u = E.byId(s, e.id) || ghosts.get(e.id);
      if (u) u.hp = Math.max(0, u.hp - e.n);
      const f: Efecto = { x: e.x, y: e.y, a: 0, text: '-' + e.n, col: e.side === 'dr' ? '#ffd0c8' : '#fff2a8' }; fx.push(f);
      void anim(420, k => { f.a = k; }).then(() => { fx = fx.filter(o => o !== f); draw(); });
      await sleep(calm ? 60 : 150);
      if (e.dead) ghosts.delete(e.id);
      if (e.river && e.side === 'ht') card('rio');
    }
  }
  real.forEach(([u, hp]) => { u.hp = hp; });
  pos.clear(); ghosts.clear(); draw();
}
function banner(t: string, ms: number): Promise<void> {
  $('banner').textContent = t; $('banner').classList.add('on');
  return sleep(ms).then(() => $('banner').classList.remove('on'));
}

/* ---------- Relato ---------- */
const haitianas = (): HaitianUnit[] => s.units.filter(u => u.side === 'ht');
const terminada = () => s.over;
const canon = () => s.units.find(u => /^López/.test(u.name));
// Toño habla desde el cañón de López; si se pierde, desde la unidad más cercana a la ciudad.
const lugar = () => canon() || s.units.filter(u => u.side === 'dr').sort((a, b) => b.y - a.y)[0];
function colocar(): void {
  const el = $('globo'), u = el.hidden ? undefined : lugar();
  if (!u) return;
  const p = pos.get(u.id) || u, W = $('wrap').clientWidth, top = cv.offsetTop - vista.scrollTop, h = el.offsetHeight;
  el.style.left = Math.max(4, Math.min(W - el.offsetWidth - 4, cv.offsetLeft + (p.x + 0.5) * cell - el.offsetWidth / 2)) + 'px';
  // Debajo de la unidad, para no tapar a los que atacan.
  const y = p.y < 9 ? top + (p.y + 1) * cell + 16 : top + p.y * cell - h - 8;
  el.style.top = Math.max(4, Math.min($('wrap').clientHeight - h - 4, y)) + 'px';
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
type Respuesta = 'seguir' | 'saltar' | Ramal;
type Actor0 = Punto & { orden?: object };
/* Escena sobre el mapa. `tropas`: las unidades haitianas que llegan (o, en la tregua, las que se retiran).
   Devuelve la opción elegida, si la escena tiene una y no se saltó. */
async function escena(k: EscenaInicial, tropas: HaitianUnit[]): Promise<Ramal | undefined> {
  if (dicho.has(k)) return;
  const inicio = k === 'inicio', final = k === 'tregua';
  if (!final) dicho.add(k); // el final siempre se repite: tiene una decisión
  const libre = ([x, y]: Par) => !E.unitAt(s, x, y), c = canon();
  type Par = readonly [number, number];
  const lados: Par[] = c ? [[c.x, c.y + 1], [c.x - 1, c.y + 1], [c.x + 1, c.y + 1], [c.x, c.y + 2]] : [];
  const [tx, ty] = lados.concat([[5, 9], [6, 9], [5, 8], [3, 9]]).find(p => p[1] < E.H && libre(p)) ?? [5, 9];
  // En medio de la sabana, donde no haya una unidad dominicana.
  const propia = (x: number, y: number): boolean => E.unitAt(s, x, y)?.side === 'dr';
  const [mx, my] = ([[3, 4], [3, 3], [3, 5], [6, 4], [6, 3], [3, 2]] as const).find(([x, y]) => !propia(x, y) && !propia(x + 1, y)) ?? [3, 4];
  const gente: Record<Figura, Actor> = {
    tono: { k: 'tono', x: inicio ? 4 : tx, y: inicio ? 9 : ty }, imbert: { k: 'imbert', x: 3, y: 9 },
    enviado: { k: 'enviado', x: mx, y: -1 }, nuestro: { k: 'nuestro', x: mx + 1, y: 9 },
  };
  const { tono, enviado, nuestro } = gente;
  actores = inicio ? [gente.imbert, tono] : final ? [tono, enviado] : [tono];
  const fila = tropas.map(u => { const p: Actor0 = { x: u.x, y: final ? u.y : u.y - 5 }; pos.set(u.id, p); return { u, p }; });
  let viva = true, eleccion: Ramal | undefined;
  let seguir: (r: Respuesta) => void = () => {};
  // Una orden nueva sobre la misma figura anula la anterior.
  const va = (o: Actor0, x: number, y: number, ms: number): Promise<void> => {
    const a = { x: o.x, y: o.y }, yo = o.orden = {};
    return anim(ms, q => { if (viva && o.orden === yo) { o.x = a.x + (x - a.x) * q; o.y = a.y + (y - a.y) * q; } });
  };
  const mueve: Record<Movimiento, () => void> = {
    columnas: () => fila.forEach(({ u, p }) => void va(p, u.x, u.y, 1800)),
    corre: () => void va(tono, tx, 9, 130 * Math.abs(tx - 4)).then(() => va(tono, tx, ty, 130 * Math.abs(ty - 9))),
    retirada: () => fila.forEach(({ p }, i) => void va(p, 1 + i % 8, Math.floor(i / 8), 1800)),
    enviado: () => void va(enviado, mx, my, 1600),
    encuentro: () => { void va(enviado, mx, my, 300); actores.push(nuestro); void va(nuestro, mx + 1, my, 1400); },
    regreso: () => { void va(enviado, mx, -1, 1600); void va(nuestro, mx + 1, 9, 1600); },
    marcha: () => fila.forEach(({ p }) => void va(p, p.x, -3, 1800)),
  };
  const el = $('escena');
  el.style.minHeight = wide.matches ? '' : $('panel').offsetHeight + 'px';
  el.hidden = false;
  const boton = (t: string, v: Respuesta, main = false): HTMLButtonElement => {
    const o = document.createElement('button'); o.textContent = t; if (main) o.className = 'main';
    o.onclick = e => { e.stopPropagation(); seguir(v); }; return o;
  };
  const lineas: Linea[] = [...ESCENAS[k]];
  for (let l = lineas.shift(); l; l = lineas.shift()) {
    const [, texto, m, opciones] = l;
    let [v] = l;
    if (v === 'lopez' && !c) v = 'imbert'; // su cañón ya cayó
    lienzo($('cara')).drawImage(retrato(v), 0, 0);
    $('voz').textContent = VOCES[v].name; $('nota').textContent = VOCES[v].nota; $('texto').textContent = texto;
    const quien = v === 'lopez' ? c : actores.find(a => a.k === v);
    habla = quien ? () => quien : null;
    const siguiente = boton('Seguir', 'seguir', true);
    $('avanza').replaceChildren(...(opciones ? opciones.map(([t, id], i) => boton(t, id, !i)) : [boton('Saltar', 'saltar'), siguiente]));
    const sigue = new Promise<Respuesta>(r => { seguir = r; });
    el.onclick = opciones ? null : () => seguir('seguir');
    el.onkeydown = opciones ? null : e => { if (e.key === 'Escape') seguir('saltar'); };
    const filas = tropas.map(u => u.y).sort((a, b) => b - a);
    const focos: Partial<Record<Movimiento, number[]>> = { columnas: filas, marcha: [0], retirada: [3, 0], enviado: [my], encuentro: [my], regreso: [my] };
    const foco = (m && focos[m]) || (quien ? [quien.y] : inicio ? [9] : []);
    void mirar(...foco);
    if (m) mueve[m](); else draw();
    (opciones ? el : siguiente).focus({ preventScroll: true });
    const r = await sigue;
    if (r === 'saltar') break;
    if (r !== 'seguir') { eleccion = r; lineas.push(...ESCENAS[r]); }
  }
  viva = false; el.hidden = true; actores = []; habla = null; pos.clear(); draw();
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
function ask(html: string, boton: string): Promise<void> {
  return new Promise<void>(res => {
    const d = $('dlg'), b = document.createElement('button');
    $('dlgbody').innerHTML = html; $('dlgbtns').innerHTML = '';
    const done = () => { d.oncancel = null; d.close(); res(); };
    b.textContent = boton; b.className = 'main'; b.onclick = done; $('dlgbtns').append(b);
    d.oncancel = e => { e.preventDefault(); done(); };
    d.showModal();
    if (d.querySelector('summary')) d.focus(); // que el primer título no parezca elegido
    d.scrollTop = 0;
  });
}
// La historia no detiene la batalla: en pantallas anchas se lee al lado; en el móvil, al tocar el aviso.
function card(k: FichaId): void {
  if (seen.has(k)) return;
  seen.add(k); unread.add(k); shown = seen.size - 1;
  fichas();
}
function fichas() {
  const list = [...seen], k = list[shown];
  if (k && wide.matches) unread.delete(k);
  $('completa').innerHTML = k ? fichaHTML(k) : '<p>Aquí aparecerá la historia de lo que ocurre en la batalla.</p>';
  $('cual').textContent = k ? `${shown + 1} de ${list.length}` : '';
  $('paso').hidden = list.length < 2;
  $('antes').disabled = shown <= 0; $('luego').disabled = shown >= list.length - 1;
  // Sin nada pendiente, el aviso conserva la última ficha: así no desaparece al leerla o al cambiar el ancho.
  const last = [...unread].pop() || k;
  $('leer').innerHTML = last ? `<span>${FICHAS[last].title}</span><b>${unread.size ? 'Leer' : 'Ver'}${unread.size > 1 ? ` (${unread.size})` : ''}</b>` : '<span>Las fichas de historia aparecen aquí</span>';
  $('leer').className = unread.size ? 'nueva' : '';
  $('leer').disabled = ocupado() || !last;
}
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
  const actual = [...seen][shown];
  if (ocupado() || !actual) return;
  const ks = unread.size ? [...unread].reverse() : [actual];
  unread.clear();
  await leyendo(lista(ks), 'Volver a la batalla');
}
// Una pregunta por unidad, solo si alguna ficha la responde.
function pregunta(u: Unit): readonly [FichaId, string] | null {
  if (u.type === 'art') return ['metralla', '¿Por qué metralla?'];
  if (u.type === 'and') return ['andulleros', '¿Qué se sabe?'];
  if (u.type === 'cav') return ['caballeria', '¿Qué les pasó?'];
  if (u.side === 'ht') return ['fuerza', '¿Cuántos eran?'];
  if (/Michel/.test(u.name)) return ['izquierda', '¿Qué hizo?'];
  return null;
}
async function porque(k: FichaId): Promise<void> {
  if (ocupado()) return;
  const info = plan() ? undefined : $('info').innerHTML;
  seen.add(k); unread.delete(k); shown = [...seen].indexOf(k);
  if (wide.matches) { fichas(); $('completa').scrollTop = 0; return; }
  await leyendo(fichaHTML(k), 'Volver a la batalla', info);
}
const AVISO = '<p class="src ficha">Cada ficha indica sus fuentes. Un historiador aún no ha revisado el juego. ¿Viste un error? <a href="https://github.com/samueldaviddelacruz/batallas-dominicanas/issues" target="_blank" rel="noopener">Avísanos</a>.</p>';
async function archive() {
  if (ocupado()) return;
  unread.clear();
  const list = [...seen];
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
const espera = (): void => { estado = { fase: 'espera' }; };
const select = (u: Unit): void => { estado = { fase: 'unidad', u, reach: E.reachable(s, u) }; };
const TIPS: Readonly<Record<UnitType, string>> = {
  inf: 'Dispara a la casilla de al lado. Resiste mejor en fosos y fuertes.',
  gren: 'Infantería de choque. Pega más fuerte.',
  cav: 'Rápida. Pierde fuerza contra las lanzas.',
  and: 'Si avanzan 2 casillas o más antes de atacar, cargan: más daño y sin respuesta.',
  art: 'Alcance 3. El primer cañonazo espanta a la caballería. A 2 casillas o menos usa metralla, que también hiere a los enemigos pegados al blanco. No mueve y dispara en el mismo turno.',
};
const cura = (x: number, y: number): boolean => 'FC'.includes(E.tile(x, y));
/* Con `mio`, el plan del jugador para esta unidad: añade qué significa cada color del mapa. */
function describe(u: Unit, mio?: Plan): string {
  const gun = u.type === 'art', gone = gun && !!mio && seMueve(mio);
  const key = !mio ? '' : `<p class="clave"><i class="mv"></i>Mover ${gone ? 'Si se mueve, no dispara.' : `<i class="at"></i>${gun ? 'Bala' : 'Atacar'}${gun ? ' <i class="gr"></i>Metralla' : ''}`}</p>`;
  const t = E.terr(u.x, u.y);
  const q = pregunta(u);
  return `<p class="quien"><b>${u.name}</b>${q ? `<button class="porque" data-k="${q[0]}">${q[1]}</button>` : ''}</p>${key}<p>${E.TYPES[u.type].name}, fuerza ${u.hp}/10. ${t.name}${t.def > 0 ? `: defensa +${t.def}` : t.def < 0 ? ': recibe más daño' : ''}.${u.side === 'dr' && cura(u.x, u.y) ? ' Aquí recupera 1 de fuerza por turno.' : ''}</p><p>${TIPS[u.type]}</p>`;
}
function panel(html?: string): void {
  const p = plan(), left = s.units.filter(o => o.side === 'dr' && !o.done).length;
  $('clock').textContent = `${E.clock(s.turn)} · ${s.turn}/${E.MAX_TURN}`;
  $('attack').hidden = p?.fase !== 'blanco'; $('wait').hidden = p?.fase !== 'destino'; $('wait').textContent = p && seMueve(p) ? 'Mover aquí' : 'Esperar'; $('cancel').hidden = !p; $('end').hidden = !!p;
  $('undo').hidden = !s.moves.length || (estado.fase !== 'espera' && estado.fase !== 'unidad');
  $('end').disabled = $('cards').disabled = ocupado(); $('end').className = left ? '' : 'main'; $('end').textContent = left && !ocupado() ? `Terminar turno (${left} sin actuar)` : 'Terminar turno';
  if (html) $('info').innerHTML = html;
  else if (p?.fase === 'blanco') {
    const { u, foe: d } = p, f = E.forecast(s, u, p.to, d);
    $('info').innerHTML = `<p><b>${u.name} contra ${d.name}</b></p><p>Haces ${f.dmg} de daño${f.dmg >= d.hp ? ' y rompes la unidad' : ''}. ${f.counter ? `Recibes ${f.counter}.` : 'No hay respuesta.'}</p>` +
      (f.charge ? '<p>Carga de los andulleros.</p>' : '') + (f.grape ? `<p>Metralla${f.splash.length ? `: también hiere a ${f.splash.length} más` : ''}.</p>` : '');
  } else if (p) $('info').innerHTML = describe(p.u, p);
  else if (ocupado()) $('info').innerHTML = '<p>Turno haitiano…</p>';
  else $('info').innerHTML = `<p><b>Tu turno.</b> Resiste hasta las 5:00 p. m.</p><p>${left ? `Toca una unidad con flecha amarilla (${left} por actuar).` : 'Todas tus unidades actuaron. Termina el turno.'}</p><p>Pierdes si entran en Santiago o toman dos fuertes.</p><p class="${tomados().length ? 'peligro' : ''}">Fuertes tomados: ${tomados().length} de 2</p>`;
  fichas(); draw();
}
async function commit() {
  if (estado.fase !== 'destino' && estado.fase !== 'blanco') return;
  const { u, to } = estado, foe = estado.fase === 'blanco' ? estado.foe.id : null;
  estado = { fase: 'ocupado' }; panel('<p>…</p>');
  await perform(() => E.act(s, u.id, to, foe));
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
}
cv.addEventListener('click', e => {
  if (ocupado()) return;
  const b = cv.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / cell), y = Math.floor((e.clientY - b.top) / cell);
  if (x < 0 || y < 0 || x >= E.W || y >= E.H) return;
  const o = E.unitAt(s, x, y), p = plan();
  if (p && o && o.side === 'ht') {
    if (p.fase === 'blanco' && p.foe === o) return void commit();
    const { u, reach } = p, to = destino(p), t = to && E.targets(s, u, to).includes(o) ? to : bestTile(p, o);
    if (t) { estado = { fase: 'blanco', u, reach, to: { x: t.x, y: t.y }, foe: o }; return panel(); }
    estado = { fase: 'unidad', u, reach };
    return panel(describe(o) + '<p>Fuera de alcance.</p>');
  }
  if (o && o.side === 'dr' && o !== p?.u) {
    if (o.done) { espera(); return panel(describe(o) + '<p>Ya actuó en este turno.</p>'); }
    select(o); return panel();
  }
  if (p && p.reach.some(t => t.x === x && t.y === y)) {
    if (p.fase === 'destino' && p.to.x === x && p.to.y === y) return void commit();
    estado = { fase: 'destino', u: p.u, reach: p.reach, to: { x, y } }; return panel();
  }
  espera();
  const t = E.terr(x, y), ch: Tile = E.tile(x, y);
  panel(o ? describe(o) : `<p><b>${t.name}</b></p><p>Cuesta ${t.cost} de movimiento. ${t.def > 0 ? `Defensa +${t.def}.` : t.def < 0 ? 'Quien lo cruza recibe más daño.' : 'Sin protección.'}${cura(x, y) ? ' Tus unidades recuperan 1 de fuerza por turno.' : ''}</p>${ch === 'C' ? '<p>Si entra una unidad haitiana, pierdes.</p>' : ch === 'F' ? '<p>Si los haitianos toman dos fuertes, pierdes.</p>' : ''}`);
});
vista.addEventListener('scroll', () => { bordes(); colocar(); }, { passive: true });
$('attack').onclick = $('wait').onclick = () => void commit();
const cancelar = () => { if (!ocupado()) { espera(); panel(); } };
$('cancel').onclick = cancelar;
$('undo').onclick = () => void deshacer();
$('info').onclick = e => {
  const b = e.target instanceof Element ? e.target.closest<HTMLElement>('.porque') : null, k = claves(FICHAS).find(f => f === b?.dataset.k);
  if (k) void porque(k);
};
$('cards').onclick = () => void archive(); $('leer').onclick = () => void read();
$('antes').onclick = () => { shown--; fichas(); }; $('luego').onclick = () => { shown++; fichas(); };
wide.addEventListener('change', fichas);
$('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? 'Sin sonido' : 'Sonido'; $('mute').setAttribute('aria-pressed', String(muted)); };
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && plan()) cancelar();
  if (e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey) && !e.shiftKey) { e.preventDefault(); void deshacer(); }
});

$('end').onclick = () => void terminar();
async function terminar(): Promise<void> {
  if (ocupado()) return;
  estado = { fase: 'ocupado' }; panel();
  await banner('Turno haitiano', 600);
  E.startEnemy(s);
  while (!terminada() && s.units.some(u => u.side === 'ht' && !u.done)) {
    const antes = tomados(), hubo = canon();
    await perform(() => E.enemyStep(s));
    const cayo = tomados().find(k => !antes.includes(k));
    if (cayo && !terminada()) await banner(`¡Tomaron el fuerte ${fuerte(cayo)}! Si toman otro, pierdes`, 1500);
    if (hubo && !canon()) dice('canon', true); else if (cayo) dice('fuerte', true);
    await sleep(60);
  }
  if (terminada()) return finish();
  const ya = new Set(s.units.map(u => u.id)), w = E.nextTurn(s);
  if (terminada()) return finish();
  panel('<p>…</p>');
  if (w && w.join) await escena('giro', haitianas().filter(u => !ya.has(u.id)));
  draw();
  if (w) await mirar(...haitianas().filter(u => !ya.has(u.id)).map(u => u.y));
  await banner(w ? (w.join ? 'Se juntan y atacan por la derecha' : `Otro ataque por la ${w.side.replace(/o$/, 'a')}`) : E.clock(s.turn), w ? 1300 : 700);
  await linea();
  if (w && w.side === 'derecho') card('derecha');
  const porTurno: Readonly<Record<number, FichaId>> = { 3: 'ocupacion', 5: 'fuerza', 8: 'rio' };
  const nueva = porTurno[s.turn];
  if (nueva) card(nueva);
  if (s.turn === E.MAX_TURN) dice('final', true);
  espera(); panel();
}

/* ---------- Inicio y final ---------- */
// Quien pierde también ve lo que pasó.
const despues = () => `<h2 class="ficha">Lo que pasó en 1844</h2><p class="src">Toca un título para leer más.</p>${titulos(DESPUES)}`;
const pendientes = () => { const ks = [...unread]; unread.clear(); return ks.length ? `<h2 class="ficha">Lo que no leíste durante la batalla</h2>${titulos(ks)}` : ''; };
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
  DESPUES.forEach(k => seen.add(k));
  estado = { fase: 'ocupado' }; panel('<p>La batalla terminó.</p>');
  if (!over.win) {
    await ask(`<h2>Santiago ha caído</h2><p>${over.why === 'ciudad' ? 'Una unidad haitiana entró en la ciudad.' : 'El ejército haitiano tomó dos fuertes.'} No fue lo que pasó en 1844: la línea aguantó.</p><p><b>Consejo:</b> deja los cañones en los fuertes, espera a que las columnas se acerquen a 2 casillas y guarda la reserva para tapar huecos.</p>${comparar(over)}${despues()}${pendientes()}`, 'Volver a intentar');
    return start(false);
  }
  if (over.why === 'tiempo') $('clock').textContent = '5:00 p. m.';
  const c = await escena('tregua', haitianas());
  s.units = s.units.filter(u => u.side === 'dr'); draw();
  const nota = c === 'hoja' ? '<p>Mostraste la hoja falsa. Es lo que se cuenta que hicieron en 1844.</p>' : c === 'sinhoja' ? '<p>No mostraste la hoja falsa. Se cuenta que en 1844 sí lo hicieron.</p>' : '';
  const rank = !s.lost ? 'Ni una sola unidad perdida, como en el parte de Imbert.' : s.lost <= 3 ? 'Una defensa firme.' : 'Ganaste, pero a un precio alto.';
  await ask(`<h2>¡Santiago resiste!</h2><p><b>${rank}</b></p>${nota}${comparar(over)}${despues()}${pendientes()}`, 'Jugar otra vez');
  void start(false);
}
async function start(first: boolean): Promise<void> {
  s = E.create(); cuenta = { metralla: 0, carga: 0 }; pos.clear(); ghosts.clear(); fx = []; estado = { fase: 'ocupado' }; panel('<p>…</p>');
  if (first) await escena('inicio', haitianas());
  if (first) await ask(`<h2>Santiago, 30 de marzo de 1844</h2>
    <p>Defiende la ciudad del ejército haitiano. José María Imbert está al mando; tú das sus órdenes.</p>
    <ul><li>En cada turno, cada unidad puede actuar una vez: moverse, atacar o ambas cosas. No tienes que usarlas todas.</li><li>Resiste hasta las 5:00 p. m. (10 turnos).</li><li>Pierdes si el enemigo entra en Santiago o toma dos fuertes.</li><li>Los cañones hieren a varias unidades si vienen pegadas.</li>${largo() ? '<li>Arrastra el mapa para ver el resto.</li>' : ''}</ul>
    <p class="src">Basado en trabajos de historiadores y en prensa; ningún historiador ha revisado aún el juego. Toño es un personaje inventado, y los diálogos son recreados. Mapa esquemático y arte provisional.</p>`, 'A las armas');
  await mirar(...s.units.filter(u => u.side === 'ht').map(u => u.y));
  await banner('12:00. Atacan por la izquierda', 1200);
  await linea();
  card('izquierda');
  espera(); panel();
}
new ResizeObserver(resize).observe($('wrap'));
resize(); void start(true);
declare global { interface Window { __game: { readonly s: State; readonly busy: boolean } } }
window.__game = { get s() { return s; }, get busy() { return ocupado(); } };
