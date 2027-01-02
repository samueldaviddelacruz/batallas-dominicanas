/* El campo de batalla, visto en diagonal o desde arriba. Dibuja lo que recibe y dice qué se tocó; no sabe de turnos, reglas ni relato.
   Hacia fuera todo va en casillas de las reglas (oeste arriba). Por dentro el mapa está girado: el oeste queda abajo a la derecha,
   para que la ciudad quede al fondo y los fuertes miren de frente a quien ataca.
   X crece hacia abajo a la derecha (oeste); Y, hacia abajo a la izquierda (norte). */
import * as E from './engine';
import type { Pos, Unit } from './engine';
import { encima as porEncima, lado, persona } from './animar';
import type { Pose } from './animar';
import type { VozId } from './datos';

export interface Punto { x: number; y: number }
export interface Pieza {
  readonly u: Unit;
  /** Dónde está ahora; puede ir a medio camino entre dos casillas. */
  readonly p: Pos;
  readonly fuerza: number;
  readonly tenue: boolean;
  /** Aún puede actuar: lleva una flecha encima. */
  readonly lista: boolean;
  /** Enseña la barra aunque esté entera: elegida, mirada o al alcance. */
  readonly barra?: boolean;
  /** Se aclara: está bajo el ratón y un clic la elegiría como blanco. */
  readonly brilla?: boolean;
  /** Hacia dónde mira, si no es hacia el enemigo. */
  readonly rumbo?: Pos | undefined;
  /** Qué cuadro de sus movimientos se ve; sin esto, está de pie. */
  readonly gesto?: Gesto | undefined;
  /** Cayó: queda en el suelo, debajo de los demás. */
  readonly caida: boolean;
}
/** `sacude`: cuánto se corre de lado, en píxeles del dibujo. `alfa`: de 0 (ya no se ve) a 1. */
export interface Gesto { readonly pose: Pose; readonly sacude: number; readonly alfa: number }
/** Quien puede aparecer de pie en el mapa durante una escena. */
export type Figura = 'tono' | 'enviado' | 'nuestro' | 'imbert';
export interface Actor extends Punto {
  readonly k: Figura;
  /** Hacia dónde mira. */
  rumbo: Pos;
  /** Cuántas casillas lleva caminadas; sin esto, está de pie. */
  d?: number | undefined;
  /** De 0 a 1: cuánto le falta para estar en su puesto junto al cañón de su casilla. */
  puesto?: number;
}
/** Quién habla: un punto del mapa, alguien de la escena o uno de los dos hombres del cañón que está ahí. */
export type Habla = Pos & ({ readonly puesto?: number; readonly canon?: never } | { readonly canon: keyof typeof PUESTOS; readonly puesto?: never });
/** Dónde pisan los dos hombres del cañón cuando mira al enemigo, en píxeles del dibujo (canon-1/hacer.py). */
const PUESTOS = { lopez: [-29, -2], tono: [20, -9] } as const;
export interface Marco { readonly p: Pos; readonly col: string; readonly ancho: number }
export interface Marcas {
  readonly fuego: ReadonlySet<E.Clave>;
  readonly metralla: ReadonlySet<E.Clave>;
  readonly pasos: readonly Pos[];
  /** La casilla bajo el ratón, si un clic haría algo en ella. */
  readonly apuntada?: Pos;
  /** En los cañones, la marca de mover es pequeña para no tapar el alcance. */
  readonly pequenas: boolean;
  readonly marcos: readonly Marco[];
  /** Enemigos a los que se puede atacar: en diagonal llevan una mira encima, que también se toca. */
  readonly blancos: readonly { readonly u: Unit; readonly elegido: boolean }[];
}
/** Dónde está la cámara: ancho de casilla y punto del mapa (0 a 1) que queda en el centro. */
export interface Toma { readonly tw: number; readonly cx: number; readonly cy: number }
export type Efecto = Punto & { a: number; readonly col: string } & ({ readonly text: string } | { readonly text?: never; readonly size: number });
/** Quién sale en una escena. */
export interface Reparto {
  readonly actores: readonly Actor[];
  /** López atiende solo su cañón: su ayudante anda por la escena. */
  readonly solo: boolean;
}
export interface Cuadro {
  readonly piezas: readonly Pieza[];
  readonly marcas: Marcas | null;
  /** La escena que se está viendo, si hay. Mientras dura no se ve la fuerza de las unidades. */
  readonly escena: Reparto | null;
  readonly efectos: readonly Efecto[];
  readonly fuertes: readonly { readonly p: Pos; readonly nombre: string; readonly tomado: boolean }[];
  readonly temblor: number;
}
type Par = readonly [number, number];
type Esquinas = readonly [n: Par, e: Par, s: Par, o: Par];

/* ---------- El terreno, girado ---------- */
const PUEBLO = 3; // columnas de adorno detrás de la ciudad: nadie las pisa
const VW = E.H + PUEBLO, VH = E.W;
const gira = (p: Pos): Punto => ({ x: PUEBLO + E.H - 1 - p.y, y: p.x });
type Suelo = '.' | 'r' | 'w' | 't' | '~' | 'c' | 'fuerte';
function tipo(X: number, Y: number): Suelo | null {
  if (X < 0 || Y < 0 || X >= VW || Y >= VH) return null;
  if (X < PUEBLO) return Y === 0 ? '~' : Y === E.CENTRO ? 'r' : '.';
  const c = E.tile(Y, PUEBLO + E.H - 1 - X);
  return c === 'C' ? 'r' : c === '#' || c === 'F' ? 'fuerte' : c;
}
const FUERTES: readonly Punto[] = E.FORTS.map(f => { const c = gira(f); return { x: c.x - 1, y: c.y - 1 }; });
const enFuerte = (X: number, Y: number): Punto | undefined => FUERTES.find(f => X >= f.x && X < f.x + 3 && Y >= f.y && Y < f.y + 3);
interface Casilla { readonly x: number; readonly y: number; readonly t: Suelo }
const CASILLAS: readonly Casilla[] = Array.from({ length: VW * VH }, (_, i) => ({ x: i % VW, y: Math.floor(i / VW) }))
  .flatMap(({ x, y }) => { const t = enFuerte(x, y) ? 'fuerte' : tipo(x, y); return t ? [{ x, y, t }] : []; })
  .sort((a, b) => a.x + a.y - b.x - b.y || a.x - b.x);
const RIO = CASILLAS.filter(c => c.t === '~'), TIERRA = CASILLAS.filter(c => c.t !== '~');
// El foso y el río quedan por debajo del terreno.
const HONDO: Partial<Record<Suelo, number>> = { t: 0.75, '~': 0.35 };
const nivel = (X: number, Y: number): number => { const t = tipo(X, Y); return t === null ? -0.5 : -(HONDO[t] ?? 0); };

/* ---------- Imágenes ---------- */
const VERSION = 1; // súbela al cambiar una imagen
const HOJAS = {
  suelo: 'campo-1/suelo-96', plantas: 'campo-1/plantas', agua: 'agua-1/agua-96', edificios: 'edificios-1/edificios', fuerte: 'edificios-1/fuerte-96',
  and: 'andullero-1/reposo', tir: 'tirador-1/reposo', inf: 'infante-1/reposo', gren: 'granadero-1/reposo', cav: 'caballeria-1/reposo',
  lopez: 'canon-1/reposo', art: 'canon-1/reposo-2', // Toño solo está con López
  solo: 'canon-1/reposo-solo', gente: 'gente-1/gente', caras: 'gente-1/caras',
} as const;
/* Los movimientos pesan más: llegan mientras se lee el comienzo. Hasta entonces se usa la figura de pie. */
const MOVIDAS = {
  'and+': 'andullero-1/moviendo', 'tir+': 'tirador-1/moviendo', 'inf+': 'infante-1/moviendo', 'gren+': 'granadero-1/moviendo', 'cav+': 'caballeria-1/moviendo',
  'lopez+': 'canon-1/moviendo', 'art+': 'canon-1/moviendo-2',
} as const;
type Quieta = keyof typeof HOJAS;
type Movida = keyof typeof MOVIDAS;
type Hoja = Quieta | Movida;
const ruta = (h: Hoja): string => h in MOVIDAS ? MOVIDAS[h as Movida] : HOJAS[h as Quieta];
const imagenes = new Map<Hoja, HTMLImageElement>();
async function traer(h: Hoja): Promise<void> {
  for (let intento = 0; ; intento++) {
    try {
      const i = new Image();
      // No con decode(): en una pestaña que no se ve, se queda esperando.
      const carga = new Promise((bien, mal) => { i.onload = bien; i.onerror = () => mal(new Error('sin imagen')); });
      i.src = `pruebas/arte/${ruta(h)}.png?v=${VERSION}${intento ? '&otra=' + intento : ''}`;
      await carga;
      imagenes.set(h, i);
      return;
    } catch (e) {
      if (intento >= 4) throw new Error(`no se pudo cargar ${ruta(h)}.png`, { cause: e });
      await new Promise(r => setTimeout(r, 400 * (intento + 1)));
    }
  }
}
function img(h: Hoja): HTMLImageElement {
  const i = imagenes.get(h);
  if (!i) throw new Error(`falta la imagen ${h}`);
  return i;
}
/* Ancho de casilla en el dibujo. Un hombre ocupa 30 de estos 96 píxeles: el hueco alrededor es lo que deja verlos uno por uno en un montón,
   como en Tactics Ogre. Con 64 se tapaban. */
const T = 96, M = T / 2, Q = T / 4;
/* Rótulos en pixel art, con los colores del papel y la tinta. Los colores de la fuerza son los del panel. */
const TINTA = '#2e1c10';
const FUERZA = { dr: ['#6fbf72', '#2f8a4b', '#1f6037'], ht: ['#e2705a', '#b8342e', '#7d1f20'] } as const; // claro, medio y oscuro
const FLECHA = ['.##########.', '#hhhhhhhhho#', '#hooooooood#', '#hooooooood#', '.#hooooood#.', '..#hooood#..', '...#hood#...', '....#hd#....', '.....##.....'] as const;
const ORO: Readonly<Record<string, string>> = { '#': TINTA, h: '#ffe680', o: '#f7c52e', d: '#b97a1e' };
/* Cuadros de cada hoja: tamaño, píxeles que sobran bajo los pies, y lo que ocupa el cuerpo desde los pies (medio ancho, alto y cuánto baja). */
interface Molde { readonly w: number; readonly h: number; readonly sobra: number; readonly medio: number; readonly alto: number; readonly baja: number }
const HOMBRE: Molde = { w: 84, h: 84, sobra: 12, medio: 15, alto: 60, baja: 0 };
const CANON: Molde = { w: 176, h: 136, sobra: 38, medio: 28, alto: 76, baja: 20 };
const JINETE: Molde = { w: 85, h: 85, sobra: 5, medio: 20, alto: 80, baja: 5 };
/** Primera fila de cada quien en la hoja de gente, y su orden en la de caras. */
const FILAS: Readonly<Record<Figura, number>> = { tono: 0, enviado: 8, nuestro: 16, imbert: 24 };
const PERSONA = { n: 92, sobra: 16 };
const CARAS: Readonly<Record<VozId, number>> = { viejo: 0, tono: 1, lopez: 2, imbert: 3, enviado: 4 };
const molde = (u: Unit): Molde => u.type === 'art' ? CANON : u.type === 'cav' ? JINETE : HOMBRE;
const hojaDe = (u: Unit): 'lopez' | 'art' | 'tir' | 'inf' | 'and' | 'gren' | 'cav' => u.type === 'art' ? (u.quien === 'lopez' ? 'lopez' : 'art') : u.type === 'inf' ? (u.side === 'dr' ? 'tir' : 'inf') : u.type;

/* Edificios de arte/edificios-1/hacer.py: recorte en la hoja y punto que cae en la esquina sur de la casa. Van en medio de su solar. */
interface Casa { readonly x: number; readonly y: number; readonly lado: number; readonly img: readonly [x: number, w: number, h: number]; readonly pie: Par }
const CASAS: readonly Casa[] = [
  { x: 0, y: 1, lado: 3, img: [312, 190, 180], pie: [96, 178] },
  { x: 1, y: 7, lado: 2, img: [157, 153, 129], pie: [80, 128] },
  { x: 1, y: 10, lado: 2, img: [0, 155, 145], pie: [76, 141] },
];
/* Capas de edificios-1/fuerte.py, una al lado de la otra: el fondo, lo de delante y el trozo a la izquierda de la salida. */
const FUERTE = { fondo: 0, delante: 1, salida: 2, w: 288, h: 170, pie: [144, 169] as const };
const CRUZ = { x: 1448, w: 17, h: 22 };
const PLANTAS = { palma: [0, 83, 41], arbol: [85, 92, 45], arbusto: [179, 48, 24], hierba: [229, 37, 18] } as const; // izquierda, ancho y eje; 124 px de alto, pie en el 118
type Planta = keyof typeof PLANTAS;
/* Viento: la planta se ladea entera, más cuanto más alto, en pasos de un píxel de la pantalla: así se mece sin saltos.
   Pie (de ahí para abajo no se mueve), cima, cuánto se ladea la copa en píxeles del dibujo y cuánto tarda en ir y volver. */
const VIENTO: Readonly<Record<Planta, readonly [number, number, number, number]>> = { palma: [100, 4, 2.4, 4200], arbol: [88, 20, 1.8, 4800], arbusto: [113, 79, 1.5, 3400], hierba: [113, 76, 2.4, 3000] };
/** Cuánto se ladea cada fila del dibujo, de 0 a 1 o un poco más. Se calcula una vez: hace falta para cada planta en cada cuadro. */
const dobla = (k: Planta): readonly number[] => { const [base, cima] = VIENTO[k]; return Array.from({ length: 124 }, (_, f) => Math.max(0, (base - f) / (base - cima)) ** 1.5); };
const DOBLA: Readonly<Record<Planta, readonly number[]>> = { palma: dobla('palma'), arbol: dobla('arbol'), arbusto: dobla('arbusto'), hierba: dobla('hierba') };
interface Mata { readonly k: Planta; readonly x: number; readonly y: number }
const MATAS: readonly Mata[] = [
  // Árboles solo donde nace el ataque y en los bordes; donde se pelea, monte bajo, que no esconde a nadie.
  ...CASILLAS.filter(c => c.t === 'w').flatMap(({ x, y }, i): Mata[] => x >= VW - 2 || y === VH - 1
    ? [{ k: i % 2 ? 'palma' : 'arbol', x: x + 0.38, y: y + 0.38 }, { k: 'arbusto', x: x + 0.45, y: y + 0.85 }]
    : [{ k: 'arbusto', x: x + 0.3, y: y + 0.4 }, { k: 'hierba', x: x + 0.85, y: y + 0.35 }, { k: 'arbusto', x: x + 0.6, y: y + 0.9 }]),
  ...CASILLAS.filter(c => c.t === '.' && c.x >= PUEBLO && (c.x * 5 + c.y * 11) % 19 === 3).map(({ x, y }): Mata => ({ k: 'hierba', x: x + 0.7, y: y + 0.3 })),
  { k: 'arbol', x: 0.4, y: 9.5 }, { k: 'palma', x: 0.4, y: 5.4 }, { k: 'arbusto', x: 2.6, y: 9.6 }, { k: 'arbusto', x: 0.6, y: 12.5 },
];
const SOMBRA = [6, 9, 11, 11, 9, 6]; // la de un hombre: medio ancho de cada fila
const TUMBAS: readonly Par[] = [[0.2, 0.25], [0.6, 0.15], [0.15, 0.7], [0.85, 0.85]]; // las del cementerio viejo, dentro de cada casilla

/* ---------- El campo ---------- */
function lienzoNuevo(): CanvasRenderingContext2D {
  const g = document.createElement('canvas').getContext('2d');
  if (!g) throw new Error('el navegador no puede dibujar en canvas');
  return g;
}
export interface Campo {
  /** Se cumple cuando están todas las imágenes; falla si alguna no llega. */
  readonly listo: Promise<void>;
  pinta(c: Cuadro): void;
  /** Cuánto habría que mover la cámara, en píxeles, para que se vean estos puntos. Si no caben, manda el último. `libre`: alto sin tapar. */
  falta(ps: readonly Pos[], libre: number): Par;
  mueve(dx: number, dy: number): void;
  /** Vuelve a medir el sitio que tiene; hace falta al quitar o poner el panel. */
  mide(): void;
  toma(): Toma;
  /** `vuela`: a medio camino entre dos tomas, las figuras crecen poco a poco en vez de a saltos. */
  pon(t: Toma, vuela?: boolean): void;
  /** La toma que centra estos puntos a esa altura de la pantalla (0 arriba, 1 abajo), acercada `zoom` veces desde `base`. */
  encuadre(ps: readonly Habla[], base: number, zoom: number, alto: number): { readonly toma: Toma; readonly caben: boolean };
  /** La coronilla y los pies de quien habla, en píxeles del tablero. */
  boca(h: Habla): { readonly x: number; readonly arriba: number; readonly abajo: number };
  /** Dibuja de medio cuerpo a una unidad: las nuestras miran a la derecha y las haitianas a la izquierda. */
  busto(g: CanvasRenderingContext2D, u: Unit): void;
  /** Dibuja el retrato de quien habla. */
  retrato(g: CanvasRenderingContext2D, k: VozId): void;
  /** Lo que tocaría un clic donde está el ratón. Nada si no está en el mapa, si arrastra o si se juega con el dedo. */
  bajoRaton(): Toque | null;
  /** Centro, coronilla y pies de lo que hay en un punto, en píxeles del tablero. */
  sitio(p: Pos, u?: Unit): { readonly x: number; readonly arriba: number; readonly abajo: number };
}
/** La unidad cuya figura está en un punto, si hay, y la casilla del suelo, si es del mapa.
    `justo`: el punto cae en el dibujo de la figura, no en el hueco de al lado. */
export interface Toque { readonly u: Unit | null; readonly casilla: Pos | null; readonly justo: boolean }
interface Opciones {
  readonly quieto: boolean;
  /** Empezar con la vista desde arriba. */
  readonly plano: boolean;
  readonly alCambiarVista: (plano: boolean) => void;
  readonly botones: { readonly todo: HTMLButtonElement; readonly menos: HTMLButtonElement; readonly mas: HTMLButtonElement; readonly vista: HTMLButtonElement };
  /** Hay que volver a dibujar: cambió la cámara o se movió el agua, el viento o quien respira. */
  readonly repinta: () => void;
  /** Se tocó el tablero. */
  readonly toque: (t: Toque) => void;
  /** Dónde se centra la vista al abrir, si el mapa no cabe entero. */
  readonly inicio: () => readonly Pos[];
}

export function crearCampo(cv: HTMLCanvasElement, pantalla: CanvasRenderingContext2D, caja: HTMLElement, op: Opciones): Campo {
  let g = pantalla; // dónde se está dibujando: la pantalla o, por un momento, la imagen guardada del suelo
  /* Cámara: z = 1 muestra todo el mapa; cx, cy = punto del mapa (0 a 1) que queda en el centro. */
  const COMODA = 56, CERCA = 72, MAXIMO = 200, AIRE = 28, BOTONES = 60; // ancho de casilla que ya se toca bien, el de abrir si no se llega, el máximo, y margen al arrastrar
  let z = 1, cx = 0.5, cy = 0.5, vw = 0, vh = 0, mw = 1, mh = 1, justo = 1, tw = 64, th = 32, lift = 24, ox = 0, oy = 0;
  let plano = op.plano; // desde arriba: cada casilla es un cuadrado de lado tw, el oeste a la derecha y nadie tapa a nadie
  let vida = 0, ultimas: readonly Pieza[] = [], miras: readonly { readonly u: Unit; readonly x: number; readonly y: number }[] = [], cargado = false, solo = false, vuela = false;
  const dpr = (): number => window.devicePixelRatio || 1;
  const px = (n: number): number => Math.round(n * dpr()) / dpr();
  /** Tamaño en pantalla de un píxel de las figuras: un número entero de píxeles, o de medios en pantallas finas, si cabe. */
  const escala = (): number => { const r = dpr(), e = tw * r / (plano ? 74 : T), n = r >= 2 ? 2 : 1; return (e >= 1 && !vuela ? Math.round(e * n) / n : e) / r; };

  function camara(): void {
    justo = plano ? Math.min(vw / E.H, (vh - BOTONES) / VH) : Math.min(vw / ((VW + VH) / 2), vh / ((VW + VH) / 4 + 2));
    z = Math.max(1, Math.min(z, Math.max(1, MAXIMO / justo)));
    tw = justo * z; th = tw / 2; lift = plano ? 0 : tw / 4;
    const alto = plano ? BOTONES : th * 2.6; // sitio para los botones, o para la iglesia y las copas
    mw = plano ? E.H * tw : (VW + VH) * tw / 2; mh = plano ? VH * tw + alto : (VW + VH) * th / 2 + alto + th * 0.6;
    const lim = (c: number, m: number, v: number): number => { const a = (v / 2 - AIRE) / m; return m <= v ? 0.5 : Math.max(a, Math.min(1 - a, c)); };
    cx = lim(cx, mw, vw); cy = lim(cy, mh, vh);
    ox = Math.round(vw / 2 - cx * mw + (plano ? -PUEBLO * tw : VH * tw / 2)); oy = Math.round(vh / 2 - cy * mh + alto);
  }
  // Acerca o aleja sin mover el punto que está bajo los dedos o el cursor.
  function zoom(n: number, X = vw / 2, Y = vh / 2): void {
    const a = cx + (X - vw / 2) / mw, b = cy + (Y - vh / 2) / mh;
    z = n; camara(); cx = a - (X - vw / 2) / mw; cy = b - (Y - vh / 2) / mh; camara(); botones(); op.repinta();
  }
  function mueve(dx: number, dy: number): void { cx -= dx / mw; cy -= dy / mh; camara(); op.repinta(); }
  function botones(): void {
    op.botones.menos.disabled = op.botones.todo.disabled = z <= 1.001;
    op.botones.mas.disabled = tw >= MAXIMO - 0.5;
    op.botones.vista.innerHTML = plano ? '<i class="ico diagonal"></i><span>Diagonal</span>' : '<i class="ico arriba"></i><span>Desde arriba</span>';
  }
  const comoda = (): number => plano ? 40 : COMODA, cerca = (): number => plano ? 46 : CERCA;
  /** Cambia de vista sin perder de vista el mismo punto del mapa. */
  function cambia(): void {
    const [a, b] = casillaEn(vw / 2, vh / 2);
    plano = !plano; z = 1; camara(); if (justo < comoda()) z = cerca() / justo;
    cx = cy = 0.5; camara();
    const [x, y] = punto(a, b); cx += (x - vw / 2) / mw; cy += (y - vh / 2) / mh; camara();
    botones(); op.alCambiarVista(plano); op.repinta();
  }
  let abierto = false;
  function mide(): void {
    const r = dpr(); vw = caja.clientWidth; vh = caja.clientHeight;
    cv.style.width = vw + 'px'; cv.style.height = vh + 'px'; cv.width = Math.round(vw * r); cv.height = Math.round(vh * r);
    if (!vw || !vh) return;
    const antes = z > 1.001 ? tw : 0; camara();
    if (abierto && antes) { z = antes / justo; camara(); } // que girar el teléfono no cambie el tamaño de la gente
    if (!abierto) {
      abierto = true; z = justo >= comoda() ? 1 : cerca() / justo; cx = cy = 0.5; camara();
      const ps = op.inicio().map(p => pie(gira(p))), n = ps.length || 1;
      if (ps.length) { cx += (ps.reduce((a, p) => a + p[0], 0) / n - vw / 2) / mw; cy += (ps.reduce((a, p) => a + p[1], 0) / n - vh / 2) / mh; camara(); }
    }
    botones(); op.repinta();
  }

  /* Un punto del suelo, en casillas giradas desde la esquina norte, a una altura. */
  const punto = (X: number, Y: number, h = 0): Par => plano ? [ox + X * tw, oy + Y * tw] : [ox + (X - Y) * tw / 2, oy + (X + Y) * th / 2 - h * lift];
  /** Lo contrario: qué punto del suelo hay en un sitio de la pantalla. */
  function casillaEn(x: number, y: number): Par {
    if (plano) return [(x - ox) / tw, (y - oy) / tw];
    const a = (x - ox) / (tw / 2), b = (y - oy) / (th / 2); return [(a + b) / 2, (b - a) / 2];
  }
  const cara = (X: number, Y: number, h: number): Esquinas => [punto(X, Y, h), punto(X + 1, Y, h), punto(X + 1, Y + 1, h), punto(X, Y + 1, h)];
  /** Altura del suelo en un punto: entre dos casillas, va de una a otra. */
  function suelo(p: Pos): number {
    const x0 = Math.floor(p.x), y0 = Math.floor(p.y), a = p.x - x0, b = p.y - y0, n = (x: number, y: number): number => tipo(x, y) === null ? 0 : nivel(x, y);
    return (n(x0, y0) * (1 - a) + (a ? n(x0 + 1, y0) * a : 0)) * (1 - b) + (b ? (n(x0, y0 + 1) * (1 - a) + (a ? n(x0 + 1, y0 + 1) * a : 0)) * b : 0);
  }
  /** Donde pisa quien está en el centro de una casilla girada. */
  const pie = (q: Pos, u?: Unit): Par => {
    if (plano) { const [x, y] = punto(q.x + 0.5, q.y + 0.86); return [x, y - (u?.type === 'art' ? 18 * escala() : 0)]; }
    const [x, y] = punto(q.x + 0.5, q.y + 0.5, suelo(q)); return [x, y + th * 0.18]; };

  const traza = (pts: readonly Par[]): void => { g.beginPath(); pts.forEach((p, i) => { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); };
  const linea = (p: Par, q: Par, col: string, n: number): void => { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.strokeStyle = col; g.lineWidth = n; g.stroke(); };
  /* Vecinas de una casilla, con el lado que comparten. */
  const lados = ([n, e, s, o]: Esquinas): readonly (readonly [dx: number, dy: number, p: Par, q: Par])[] => [[0, -1, n, e], [1, 0, e, s], [0, 1, s, o], [-1, 0, o, n]];
  /** Los nombres van con letra de pluma; los números, con letra clara. */
  function texto(t: string | number, x: number, y: number, n: number, col = '#fff', donde: CanvasTextAlign = 'center'): void {
    g.font = `700 ${n * 1.3}px Charm,Georgia,serif`; g.textAlign = donde; g.textBaseline = 'middle';
    g.lineWidth = 3; g.lineJoin = 'round'; g.strokeStyle = 'rgba(20,28,24,.9)'; g.strokeText(String(t), x, y); g.fillStyle = col; g.fillText(String(t), x, y);
  }

  /* ---------- Suelo ---------- */
  /** Hoja, columna y fila del dibujo de una casilla. */
  function dibujo({ x, y, t }: Casilla): readonly [Hoja, number, number] {
    if (t === 't') return ['agua', (x + y) % 4, 4];
    if (t === '~') return ['agua', Math.floor(vida / 170) % 16, x % 2 + 2 * (y % 2)];
    if (t === 'r' || t === 'fuerte') {
      const pasto = (a: number, b: number): boolean => { const v = tipo(a, b); return v !== null && v !== 'r' && v !== 'fuerte'; };
      return ['suelo', (pasto(x, y - 1) ? 1 : 0) + (pasto(x + 1, y) ? 2 : 0) + (pasto(x, y + 1) ? 4 : 0) + (pasto(x - 1, y) ? 8 : 0), 4 + (x + y * 3) % 4];
    }
    return ['suelo', x % 4 + 4 * ((x * 7 + y * 3) % 4), y % 4];
  }
  function piso(q: Casilla): void {
    const { x, y, t } = q, s = tw / T, pts = cara(x, y, nivel(x, y)), [n, e, , o] = pts, [de, i, j] = dibujo(q);
    traza(pts); g.fillStyle = t === 't' ? '#805b39' : t === '~' ? '#447870' : t === 'r' || t === 'fuerte' ? '#c2a066' : '#86a84a'; g.fill();
    g.drawImage(img(de), i * T, j * M, T, M, o[0], n[1], tw, th);
    if (t !== '~') return;
    // Espuma donde el agua toca la orilla de atrás.
    if (tipo(x, y - 1) !== null && tipo(x, y - 1) !== '~') linea([n[0], n[1] + s], [e[0], e[1] + s], 'rgba(208,224,204,.75)', 2 * s);
    if (tipo(x - 1, y) !== null && tipo(x - 1, y) !== '~') linea([n[0], n[1] + s], [o[0], o[1] + s], 'rgba(208,224,204,.75)', 2 * s);
  }
  /* La misma casilla, vista desde arriba: el dibujo en rombo se estira hasta hacerlo cuadrado. */
  function cuadro(q: Casilla): void {
    const { x, y, t } = q, [a, b] = punto(x, y), n = tw, muro = E.tile(y, PUEBLO + E.H - 1 - x) === '#';
    if (a > vw || b > vh || a + n < 0 || b + n < 0) return;
    const x0 = px(a), y0 = px(b), w = px(a + n) - x0, h = px(b + n) - y0;
    if (muro) { // parapeto de tierra con estacas
      g.fillStyle = '#5a3a22'; g.fillRect(x0, y0, w, h);
      g.fillStyle = '#a5835a'; g.fillRect(x0, y0, w, h * 0.72);
      g.fillStyle = '#7d5d3b'; for (let i = 0; i < 6; i++) g.fillRect(x0 + (i + 0.15) * w / 6, y0 + h * 0.74, w / 9, h * 0.24);
      return;
    }
    g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    g.fillStyle = t === 't' ? '#805b39' : t === '~' ? '#447870' : t === 'r' || t === 'fuerte' ? '#c2a066' : '#86a84a'; g.fillRect(x0, y0, w, h);
    g.transform(n / T, -n / T, n / M, n / M, a - n / 2, b + n / 2);
    const [de, i, j] = dibujo(q); g.drawImage(img(de), i * T, j * M, T, M, 0, 0, T, M); g.restore();
    if (t === 't') { g.strokeStyle = 'rgba(20,16,10,.65)'; g.lineWidth = Math.max(2, n * 0.07); g.strokeRect(x0 + n * 0.05, y0 + n * 0.05, w - n * 0.1, h - n * 0.1); }
    g.strokeStyle = 'rgba(30,40,20,.16)'; g.lineWidth = 1; g.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
  }
  // Cortes del terreno que se ven: los que miran al sur y al este, y el borde del mapa.
  function paredes({ x, y, t }: Casilla): void {
    const h = nivel(x, y), [, e, s, o] = cara(x, y, h), k = tw / T, col = ('.wc'.includes(t) ? 0 : 8) + (x * 3 + y * 5) % 8;
    ([[nivel(x, y + 1), o, s, 0], [nivel(x + 1, y), s, e, 1]] as const).forEach(([v, p, q, tono]) => {
      const n = (h - v) * lift; if (n <= 0) return;
      g.save(); traza([p, q, [q[0], q[1] + n], [p[0], p[1] + n]]); g.clip();
      g.drawImage(img('suelo'), col * M, M * 8 + tono * (Q + 88), M, Q + 88, p[0], Math.min(p[1], q[1]), M * k, (Q + 88) * k); g.restore();
    });
  }
  // Borde claro donde el terreno cae y sombra al pie de lo más alto.
  function cantos({ x, y, t }: Casilla): void {
    if (t === '~') return;
    const h = nivel(x, y);
    lados(cara(x, y, h)).forEach(([dx, dy, p, q]) => {
      const v = nivel(x + dx, y + dy); if (tipo(x + dx, y + dy) === null || v === h) return;
      linea(p, q, v < h ? 'rgba(255,246,205,.45)' : 'rgba(20,28,20,.45)', v < h ? 1.5 : 3);
    });
  }
  function casa({ x, y, lado: n, img: [de, w, h], pie: [a, b] }: Casa): void {
    const s = escala(), [X, Y] = punto(x + n / 2, y + n / 2); // las casas se dibujaron para casillas de 64
    g.drawImage(img('edificios'), de, 0, w, h, px(X - a * s), px(Y + (n * 16 - b) * s), w * s, h * s);
  }
  function fuerte(f: Punto, capa: number): void {
    const { w, h, pie: [a, b] } = FUERTE, s = tw / T, [X, Y] = punto(f.x + 3, f.y + 3);
    g.drawImage(img('fuerte'), capa * w, 0, w, h, px(X - a * s), px(Y - b * s), w * s, h * s);
  }

  function casillas(cuales: readonly Casilla[]): void {
    for (const q of cuales) {
      if (plano) { if (q.x >= PUEBLO) cuadro(q); continue; }
      const [a, , b] = cara(q.x, q.y, 0);
      if (a[0] < -tw || a[0] > vw + tw || b[1] < -th || a[1] > vh + th * 2) continue;
      piso(q); paredes(q); cantos(q);
    }
  }
  /* Solo el río se mueve. Lo demás se guarda como una imagen y vale hasta que se mueva la cámara;
     mientras se mueve se dibuja directamente, porque guardarlo en cada cuadro costaría más. */
  const capa = lienzoNuevo();
  let encuadreVisto = '', encuadreGuardado = '';
  function terreno(): void {
    const r = dpr(), ahora = [tw, ox, oy, cv.width, cv.height, r, plano].join(), quieta = ahora === encuadreVisto;
    encuadreVisto = ahora;
    casillas(RIO);
    if (!quieta) return casillas(TIERRA);
    if (encuadreGuardado !== ahora) {
      capa.canvas.width = cv.width; capa.canvas.height = cv.height; // cambiar el tamaño también la borra
      capa.setTransform(r, 0, 0, r, 0, 0); capa.imageSmoothingEnabled = false; capa.lineJoin = 'round'; // como queda la pantalla después de los letreros
      g = capa; try { casillas(TIERRA); } finally { g = pantalla; }
      encuadreGuardado = ahora;
    }
    g.drawImage(capa.canvas, 0, 0, cv.width / r, cv.height / r);
  }

  /* ---------- Marcas sobre el suelo ---------- */
  function marcar({ fuego, metralla, pasos, apuntada, pequenas, marcos }: Marcas): void {
    const casilla = (p: Pos): Esquinas => { const q = gira(p); return cara(q.x, q.y, nivel(q.x, q.y)); };
    const zona = (set: ReadonlySet<E.Clave>, relleno: string, borde: string): void => {
      const mias = new Set([...set].map(k => { const q = gira(E.deClave(k)); return E.clave(q.x, q.y); }));
      mias.forEach(k => {
        const { x, y } = E.deClave(k), pts = cara(x, y, nivel(x, y));
        traza(pts); g.fillStyle = relleno; g.fill();
        // Solo el borde exterior: se distingue también sin depender del color.
        lados(pts).forEach(([dx, dy, p, q]) => { if (!mias.has(E.clave(x + dx, y + dy))) linea(p, q, borde, 2); });
      });
    };
    zona(fuego, 'rgba(214,30,44,.34)', '#c01626');
    zona(metralla, 'rgba(214,30,44,.34)', '#ffe08a');
    pasos.forEach(p => {
      const pts = casilla(p), [n, , s] = pts, m: Par = [(n[0] + s[0]) / 2, (n[1] + s[1]) / 2], k = pequenas ? 0.4 : 0.96;
      traza(pts.map(q => [m[0] + (q[0] - m[0]) * k, m[1] + (q[1] - m[1]) * k] as const));
      g.fillStyle = pequenas ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.4)'; g.fill();
      if (!pequenas) { g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1; g.stroke(); }
    });
    const marco = ({ p, col, ancho }: Marco): void => { traza(casilla(p)); g.strokeStyle = 'rgba(20,28,24,.55)'; g.lineWidth = ancho + 2; g.stroke(); g.strokeStyle = col; g.lineWidth = ancho; g.stroke(); };
    marcos.forEach(marco);
    if (apuntada) { traza(casilla(apuntada)); g.fillStyle = 'rgba(255,255,255,.4)'; g.fill(); marco({ p: apuntada, col: '#1c4a86', ancho: 3 }); }
  }

  /* ---------- Plantas ---------- */
  // Se ve tenue si taparía a una unidad o una casilla marcada.
  function tapa({ k, x, y }: Mata, X: number, Y: number, piezas: readonly Pieza[], marcadas: readonly Pos[]): boolean {
    if (plano) return false;
    const [, w, eje] = PLANTAS[k], s = escala(), bajo = k === 'arbusto' || k === 'hierba';
    const a = X - (eje - 8) * s, b = X + (w - eje - 8) * s, c = Y - (bajo ? 34 : 112) * s, d = Y - (bajo ? 2 : 14) * s;
    const detras = (q: Pos): boolean => q.x + q.y + 1 < x + y + 0.35;
    return piezas.some(o => { const q = gira(o.p); if (!detras(q)) return false; const [l, t, r, m] = silueta(o); return l < b && r > a && t < d && m > c; })
      || marcadas.some(p => { const q = gira(p), [l, t] = pie(q); return detras(q) && l > a && l < b && t > c && t < d; });
  }
  function mata(m: Mata, piezas: readonly Pieza[], marcadas: readonly Pos[]): void {
    const { k, x, y } = m, [a, w, eje] = PLANTAS[k], s = escala(), [X, Y] = punto(x, y), [, , ladeo, dura] = VIENTO[k];
    if (X < -99 * s || X > vw + 99 * s || Y < 0 || Y > vh + 130 * s) return;
    const t = vida / dura * 2 * Math.PI - x * 0.8 - y * 0.3, soplo = op.quieto ? 0 : ladeo * (0.25 + 0.55 * Math.sin(t) + 0.2 * Math.sin(t * 1.7 + x));
    const izq = px(X - eje * s), arriba = Y - 118 * s, r = dpr(), curva = DOBLA[k], corre = (f: number): number => Math.round(soplo * (curva[f] ?? 0) * s * r) / r;
    if (tapa(m, X, Y, piezas, marcadas)) g.globalAlpha = 0.38;
    // Las filas que se corren lo mismo van juntas, en una sola franja.
    for (let i = 0, j = 0; i < 124; i = j) {
      const d = corre(i); for (j = i + 1; j < 124 && corre(j) === d;) j++;
      const y0 = px(arriba + i * s), y1 = px(arriba + j * s); if (y1 > y0) g.drawImage(img('plantas'), a, i, w, j - i, izq + d, y0, w * s, y1 - y0);
    }
    g.globalAlpha = 1;
  }
  function cruz(X: number, Y: number): void {
    const s = escala(); g.drawImage(img('edificios'), CRUZ.x, 0, CRUZ.w, CRUZ.h, px(X - CRUZ.w / 2 * s), px(Y - (CRUZ.h - 2) * s), CRUZ.w * s, CRUZ.h * s);
  }

  /* ---------- Unidades ---------- */
  /** Lo que ocupa el cuerpo: izquierda, arriba, derecha y abajo. */
  function silueta({ u, p }: Pieza): readonly [number, number, number, number] {
    const m = molde(u), s = escala(), [x, y] = pie(gira(p), u);
    return [x - m.medio * s, y - m.alto * s, x + m.medio * s, y + m.baja * s];
  }
  /* Cada hombre respira a su ritmo; el caballo mueve la cola, vuelve y descansa. */
  function respira(u: Unit): number {
    if (op.quieto) return 0;
    const t = vida + u.id * 1130;
    if (u.type !== 'cav') return Math.floor(t / (300 + u.id % 3 * 40)) % 8;
    const k = Math.floor(t / 170) % 24; return k < 8 ? k : k < 15 ? 14 - k : 0;
  }
  /** Fuera del mapa, quien llega o se va aparece poco a poco. */
  const visible = (q: Pos): number => Math.max(0, Math.min(1, 1 - (q.x - (VW - 1)) / 1.5));
  /** Hoja, fila y columna que toca dibujar ahora. */
  function cuadroDe({ u, rumbo, gesto }: Pieza): readonly [HTMLImageElement, Pose] {
    const movida = gesto && imagenes.get(`${hojaDe(u)}+`);
    if (solo && !gesto && hojaDe(u) === 'lopez') return [img('solo'), { fila: 0, col: respira(u) }];
    return movida ? [movida, gesto.pose] : [img(hojaDe(u)), { fila: lado(u, rumbo), col: respira(u) }];
  }
  /** En el foso, la orilla de delante le tapa las piernas. */
  function orilla(q: Pos): void {
    if (plano) return;
    const [, e, sur, o] = cara(Math.round(q.x), Math.round(q.y), 0), lejos = 200 * escala();
    traza([[o[0] - lejos, o[1] - lejos * 2], [o[0] - lejos, o[1]], o, sur, e, [e[0] + lejos, e[1]], [e[0] + lejos, e[1] - lejos * 2]]); g.clip();
  }
  function sombra(X: number, Y: number, filas: readonly number[], sube: number): void {
    const s = escala(); g.fillStyle = 'rgba(20,30,16,.30)'; filas.forEach((a, i) => g.fillRect(Math.round(X) - a * s, Math.round(Y) + (i - sube) * s, 2 * a * s, s));
  }
  function pieza(o: Pieza): void {
    const { u, p, tenue, gesto } = o, [hoja, { fila, col }] = cuadroDe(o);
    const q = gira(p), m = molde(u), s = escala(), [X0, Y] = pie(q, u), X = X0 + (gesto?.sacude ?? 0) * s, t = tipo(Math.round(q.x), Math.round(q.y)), v = visible(q);
    if (!v) return;
    g.save(); g.globalAlpha = v * (!tenue ? 1 : u.side === 'dr' ? 0.5 : 0.72) * (gesto?.alfa ?? 1);
    const agua = t === '~', x0 = Math.round(X - m.w * s / 2), y0 = Math.round(Y - (m.h - m.sobra) * s), hondo = agua ? 15 : 0;
    if (t === 't') orilla(q);
    if (!agua && u.type === 'cav') sombra(X, Y, [9, 14, 17, 19, 20, 20, 19, 17, 14, 9], 9);
    else if (!agua && u.type !== 'art') sombra(X, Y, SOMBRA, 4);
    const h = hondo ? m.h - m.sobra - hondo : m.h;
    const figura = (): void => g.drawImage(hoja, col * m.w, fila * m.h, m.w, h, x0, y0 + hondo * s, m.w * s, h * s);
    figura();
    if (o.brilla) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.45; figura(); g.restore(); }
    if (agua) { // ondas alrededor de las piernas, en vez de sombra
      const n = (u.type === 'cav' ? 22 : 13) + Math.floor(vida / 680) % 2, x = Math.round(X), y = Math.round(Y); g.fillStyle = 'rgba(208,224,204,.85)';
      ([[-n, 0, 4], [n - 4, 0, 4], [-n + 3, 2, 6], [n - 9, 2, 6], [-n + 9, 3, 2 * n - 18]] as const).forEach(([a, b, c]) => g.fillRect(x + a * s, y + b * s, c * s, s));
    }
    g.restore();
  }
  function humo(o: Pieza): void {
    const e = o.gesto && porEncima(o.u, o.gesto.pose), hoja = imagenes.get(`${hojaDe(o.u)}+`); if (!e || !hoja) return;
    const m = molde(o.u), s = escala(), [X, Y] = pie(gira(o.p), o.u);
    g.drawImage(hoja, e.col * m.w, e.fila * m.h, m.w, m.h, Math.round(X - m.w * s / 2), Math.round(Y - (m.h - m.sobra) * s), m.w * s, m.h * s);
  }
  /** Lado de un píxel de los rótulos: del tamaño de los dibujos, pero nunca tan pequeño que no se lea. */
  const pixel = (): number => { const r = dpr(); return Math.max(Math.round(r), Math.round(escala() * r * 1.4)) / r; };
  let hecha: CanvasRenderingContext2D | null = null;
  /** La flecha, pintada una sola vez a un píxel por punto. */
  function flecha(): CanvasRenderingContext2D {
    if (hecha) return hecha;
    const f = lienzoNuevo(); f.canvas.width = FLECHA[0].length; f.canvas.height = FLECHA.length;
    FLECHA.forEach((fila, j) => [...fila].forEach((c, i) => { const col = ORO[c]; if (col) { f.fillStyle = col; f.fillRect(i, j, 1, 1); } }));
    return hecha = f;
  }
  // Fuerza y flecha van por encima de todo: nunca las tapa otra figura.
  function rotulo({ u, p, fuerza, lista, caida, barra }: Pieza): void {
    const q = gira(p), v = visible(q); if (!v || caida) return;
    const [X, Y] = pie(q, u), s = escala(), n = pixel(), x = px(X - 11 * n), con = barra || fuerza < 10;
    // Sobre la cabeza: a los pies taparía la cara del que está delante y parecería suya.
    const y = px(Y - (molde(u).alto + 1) * s - 7 * n);
    g.globalAlpha = v;
    // Una barra sin que la elijan quiere decir que está herida.
    if (con) {
      const raya = (col: string, a: number, b: number, w: number, h: number): void => { g.fillStyle = col; g.fillRect(x + a * n, y + b * n, w * n, h * n); };
      raya(TINTA, 1, 0, 20, 7); raya(TINTA, 0, 1, 22, 5); raya('#efe0b8', 1, 1, 20, 5); raya('#cdb98a', 1, 5, 20, 1);
      const [claro, medio, oscuro] = FUERZA[u.side], va = 2 * Math.max(0, Math.ceil(fuerza));
      raya(medio, 1, 1, va, 5); raya(claro, 1, 1, va, 1); raya(oscuro, 1, 5, va, 1);
      if (va && va < 20) raya(TINTA, 1 + va, 1, 1, 5);
    }
    if (fuerza < 10) texto(fuerza, x + 23 * n, y + 3.5 * n, Math.max(12, 13 * s), '#fff3d6', 'left');
    if (lista) {
      // Sube y baja un píxel, sin prisa.
      const sube = op.quieto ? 0 : Math.floor(vida / 500) % 2, izq = px(X - 6 * n), arriba = px((con ? y : Y - (molde(u).alto + 3) * s) - (10 + sube) * n);
      const { canvas: f } = flecha(); g.drawImage(f, izq, arriba, f.width * n, f.height * n);
    }
    g.globalAlpha = 1;
  }
  const centroMira = (u: Unit): Par => { const [x, y] = pie(gira(u), u); return [x, y - (u.type === 'cav' ? 40 : 30) * escala()]; };
  function mira(u: Unit, elegido: boolean): void {
    const [x, y] = centroMira(u), n = Math.max(10, Math.min(18, tw * 0.16));
    const trazo = (col: string, ancho: number): void => {
      g.strokeStyle = col; g.lineWidth = ancho; g.beginPath(); g.arc(x, y, n, 0, 7); g.stroke();
      ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).forEach(([a, b]) => linea([x + a * n * 0.45, y + b * n * 0.45], [x + a * n * 1.35, y + b * n * 1.35], col, ancho));
    };
    g.fillStyle = 'rgba(224,32,46,.6)'; g.beginPath(); g.arc(x, y, n, 0, 7); if (elegido) g.fill();
    trazo('#1b211e', 4); trazo(elegido ? '#fff' : '#ff3b46', 2);
  }
  /** Donde pisa alguien de una escena, que puede ir camino de su puesto junto al cañón o estar en él. */
  function pisa({ puesto = 0, canon, ...p }: Habla): Par {
    const [x, y] = pie(gira(p)), s = escala(), [a, b] = PUESTOS[canon ?? 'tono'], k = canon ? 1 : puesto;
    return [x + a * s * k, y + (b - (plano ? 18 : 0)) * s * k];
  }
  function actor(a: Actor): void {
    const q = gira(a), s = escala(), [X, Y] = pisa(a), { n, sobra } = PERSONA;
    const { fila, col } = persona(a.rumbo, a.d, op.quieto ? 0 : Math.floor(vida / 320 + FILAS[a.k] * 0.4));
    g.save(); g.globalAlpha = visible(q);
    if (tipo(Math.round(q.x), Math.round(q.y)) === 't') orilla(q);
    sombra(X, Y, SOMBRA, 4);
    g.drawImage(img('gente'), col * n, (FILAS[a.k] + fila) * n, n, n, Math.round(X - n / 2 * s), Math.round(Y - (n - sobra) * s), n * s, n * s);
    g.restore();
  }
  function retrato(g: CanvasRenderingContext2D, k: VozId): void {
    g.clearRect(0, 0, 64, 64); if (cargado) g.drawImage(img('caras'), CARAS[k] * 64, 0, 64, 64, 0, 0, 64, 64);
  }

  function busto(g: CanvasRenderingContext2D, u: Unit): void {
    const n = g.canvas.width; g.imageSmoothingEnabled = false; g.clearRect(0, 0, n, n); if (!cargado) return;
    const h = hojaDe(u); if (h === 'lopez') return void g.drawImage(img('caras'), CARAS.lopez * 64, 0, 64, 64, 0, 0, n, n);
    const m = molde(u), art = u.type === 'art', cav = u.type === 'cav', lado = cav ? 48 : 36; // en el cañón, el artillero; a caballo cabe también la cabeza del animal
    const x = m.w / 2 + (art ? PUESTOS.lopez[0] : 0) - lado / 2, y = m.h - m.sobra - (cav ? m.alto : 63) + (art ? PUESTOS.lopez[1] : 0);
    g.drawImage(img(h), x, (u.side === 'dr' ? 0 : 1) * m.h + y, lado, lado, 0, 0, n, n);
  }

  /* ---------- Todo junto ---------- */
  function pinta(c: Cuadro): void {
    const actores = c.escena?.actores ?? [];
    ultimas = c.piezas; solo = !!c.escena?.solo;
    miras = (!plano && c.marcas?.blancos || []).map(({ u }) => { const [x, y] = centroMira(u); return { u, x, y }; });
    const r = dpr();
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, vw, vh); g.imageSmoothingEnabled = false;
    if (!cargado) return texto('Cargando…', vw / 2, vh / 2, 18);
    if (c.temblor) g.translate((Math.random() - 0.5) * c.temblor, (Math.random() - 0.5) * c.temblor);
    // 1. El suelo, de atrás hacia delante.
    terreno();
    // 2. Las marcas de la unidad elegida.
    if (c.marcas) marcar(c.marcas);
    // 3. Lo que está de pie, por orden de lejanía: la suma de sus coordenadas.
    const cosas: { readonly d: number; readonly x: number; readonly f: () => void }[] = [];
    const pon = (d: number, x: number, f: () => void): void => { cosas.push({ d, x, f }); };
    if (!plano) CASAS.forEach(h => pon(-9 + h.x + h.y, h.x, () => casa(h)));
    if (!plano) FUERTES.forEach(f => {
      const d = f.x + f.y;
      pon(d + 1.5, f.x, () => fuerte(f, FUERTE.fondo));
      // Lo de delante va en dos trozos, porque quien está en la entrada queda detrás de uno y delante del otro.
      pon(d + 2.5, f.x, () => fuerte(f, FUERTE.delante));
      pon(d + 3.5, f.x, () => fuerte(f, FUERTE.salida));
    });
    const marcadas = [...(c.marcas ? c.marcas.pasos : []), ...actores];
    if (plano) CASILLAS.filter(q => q.t === 'w').forEach(q => pon(-9 + q.y, q.x, () => mata({ k: 'arbusto', x: q.x + 0.5, y: q.y + 0.85 }, c.piezas, marcadas)));
    else MATAS.forEach(m => pon(m.x < PUEBLO ? -8 + m.x + m.y : m.x + m.y - 1, m.x, () => mata(m, c.piezas, marcadas)));
    CASILLAS.filter(q => q.t === 'c').forEach(q => TUMBAS.forEach(([a, b]) => pon(plano ? -9 : q.x + q.y + a + b - 1, q.x, () => { const [X, Y] = punto(q.x + a, q.y + b); cruz(X, Y); })));
    const hondura = (q: Pos): number => {
      if (plano) return q.y; // en la entrada de atrás, delante de la muralla del fondo
      const f = enFuerte(Math.round(q.x), Math.round(q.y)); return q.x + q.y + (f && q.x < f.x + 1 ? 0.6 : 0);
    };
    c.piezas.forEach(o => { const q = gira(o.p); pon(hondura(q) - (o.caida ? 0.4 : 0), q.x, () => pieza(o)); });
    actores.forEach(a => { const q = gira(a); pon(hondura(q) + (a.puesto ? -0.1 : 0.1), q.x, () => actor(a)); }); // su puesto queda detrás del cañón
    // Los nombres van como pintados en el suelo: delante de su fuerte y detrás de quien esté de pie.
    const s = tw / (plano ? 64 : T), letra = Math.max(11, Math.min(18, 13 * tw / 64));
    c.fuertes.forEach(({ p, nombre, tomado }) => {
      const q = gira(p), [X, Y] = plano ? punto(q.x + 0.5, q.y + 1.42) : punto(q.x + 2, q.y + 2);
      pon(plano ? -0.5 : q.x + q.y + 1.9, q.x, () => texto((tomado ? '✕ ' : '') + nombre, X, Y - 9 * s, letra, tomado ? '#ff9a90' : '#ffe9a8'));
    });
    const [sx, sy] = plano ? punto(PUEBLO + 1.4, E.CENTRO + 0.5) : punto(PUEBLO, E.CENTRO - 0.9);
    pon(-0.5, 0, () => texto('SANTIAGO', sx, sy, letra * 1.15, '#ffe9a8'));
    cosas.sort((a, b) => a.d - b.d || a.x - b.x).forEach(o => o.f());
    c.piezas.forEach(humo);
    // 4. Letreros.
    c.fuertes.forEach(({ p, tomado }) => {
      const q = gira(p);
      if (tomado) { traza(cara(q.x - 1, q.y - 1, 0).map((_, i) => punto(q.x + (i === 1 || i === 2 ? 2 : -1), q.y + (i >= 2 ? 2 : -1)))); g.strokeStyle = '#e0202e'; g.lineWidth = 4; g.stroke(); }
    });
    const [wx, wy] = plano ? punto(VW - 0.75, VH - 0.25) : punto(VW + 0.7, VH / 2 + 0.5); texto(plano ? 'Oeste →' : 'Oeste ↘', wx, wy, letra);
    if (!c.escena) c.piezas.forEach(rotulo);
    if (!plano) c.marcas?.blancos.forEach(b => mira(b.u, b.elegido));
    c.efectos.forEach(f => {
      const [X, Y] = pie(gira(f));
      if (f.text !== undefined) texto(f.text, X, Y - (30 + 30 * f.a) * s, Math.max(17, 22 * s), f.col);
      else { g.globalAlpha = 1 - f.a; g.fillStyle = f.col; g.beginPath(); g.arc(X, Y - 26 * s, tw * (0.12 + f.a * f.size * 0.7), 0, 7); g.fill(); g.globalAlpha = 1; }
    });
  }
  function sitio(p: Pos, u?: Unit): { x: number; arriba: number; abajo: number } {
    const [x, y] = pie(gira(p), u), s = escala(); return { x, arriba: y - (u ? molde(u).alto : 60) * s, abajo: y + 14 * s };
  }
  const toma = (): Toma => ({ tw, cx, cy });
  function pon(t: Toma, volando = false): void { vuela = volando; z = t.tw / justo; cx = t.cx; cy = t.cy; camara(); botones(); op.repinta(); }
  function encuadre(ps: readonly Habla[], base: number, zoom: number, alto: number): { toma: Toma; caben: boolean } {
    const antes = toma(), r = dpr(), paso = (plano ? 74 : T) / r / (r >= 2 ? 2 : 1); // anchos en los que las figuras caen en píxeles justos
    const n = Math.max(justo, Math.min(MAXIMO, zoom === 1 ? base : Math.max(paso, Math.round(base * zoom / paso) * paso)));
    z = n / justo; cx = cy = 0.5; camara();
    const xs = ps.map(p => pisa(p)[0]), ys = ps.map(p => pisa(p)[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys);
    cx += ((a + b) / 2 - vw / 2) / mw; cy += ((c + d) / 2 - vh * alto) / mh; camara();
    const res = { toma: toma(), caben: b - a < vw - tw && d - c < vh * 0.6 };
    z = antes.tw / justo; cx = antes.cx; cy = antes.cy; camara();
    return res;
  }
  function boca(h: Habla): { x: number; arriba: number; abajo: number } { const [x, y] = pisa(h), s = escala(); return { x, arriba: y - 60 * s, abajo: y + 10 * s }; }
  function falta(ps: readonly Pos[], libre: number): Par {
    const ult = ps[ps.length - 1]; if (!ult || !vw) return [0, 0];
    const eje = (n: (p: Pos) => number, v: number, a: number, b: number): number => {
      const xs = ps.map(n); let lo = Math.min(...xs) - a, hi = Math.max(...xs) + b;
      if (hi - lo > v) { const c = n(ult); lo = c - Math.min(a, v / 2); hi = c + Math.min(b, v / 2); }
      return lo < 0 ? -lo : hi > v ? v - hi : 0;
    };
    const alto = Math.min(vh, libre);
    const dx = eje(p => pie(gira(p))[0], vw, tw * 0.7, tw * 0.7), dy = eje(p => pie(gira(p))[1], alto, tw * 1.1, tw * 0.45);
    // Solo lo que la cámara puede moverse sin salirse del mapa.
    const x = cx, y = cy; cx -= dx / mw; cy -= dy / mh; camara();
    const r: Par = [(x - cx) * mw, (y - cy) * mh]; cx = x; cy = y; camara();
    return r;
  }

  /* ---------- Toques ---------- */
  const lupa = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  /** Si en ese punto hay dibujo de la figura, y no solo hueco alrededor. */
  function pintado({ u, p, rumbo }: Pieza, X: number, Y: number): boolean {
    const m = molde(u), s = escala(), [x, y] = pie(gira(p), u), a = Math.floor((X - x) / s + m.w / 2), b = Math.floor((Y - y) / s + m.h - m.sobra);
    if (!lupa || !cargado || a < 0 || b < 0 || a >= m.w || b >= m.h) return false;
    lupa.clearRect(0, 0, 1, 1); lupa.drawImage(img(hojaDe(u)), respira(u) * m.w + a, lado(u, rumbo) * m.h + b, 1, 1, 0, 0, 1, 1);
    return (lupa.getImageData(0, 0, 1, 1).data[3] ?? 0) > 0;
  }
  /** Lo que se tocaría en ese punto. */
  function queHay(X: number, Y: number): Toque {
    const [a, b] = casillaEn(X, Y), x = Math.floor(a), y = Math.floor(b);
    const dentro = x >= PUEBLO && x < VW && y >= 0 && y < VH, casilla = dentro ? { x: y, y: PUEBLO + E.H - 1 - x } : null;
    // Primero las miras: van encima de todo y nunca se tapan entre sí.
    const [blanco] = miras.map(m => ({ u: m.u, d: Math.hypot(m.x - X, m.y - Y) })).filter(m => m.d < Math.min(22, tw * 0.27)).sort((m, n) => m.d - n.d);
    if (blanco) return { u: blanco.u, casilla: null, justo: true };
    // Desde arriba, cada casilla es de quien está en ella.
    if (plano) {
      const o = ultimas.find(({ p, caida }) => !caida && casilla && p.x === casilla.x && p.y === casilla.y);
      return { u: o ? o.u : null, casilla, justo: true };
    }
    // De delante hacia atrás: gana lo que se ve encima. Si el dedo cae en un hueco, vale la figura más cercana al frente.
    const orden = ultimas.filter(o => !o.caida).map(o => ({ o, q: gira(o.p) })).sort((m, n) => n.q.x + n.q.y - m.q.x - m.q.y || n.q.x - m.q.x);
    const encima = orden.find(({ o }) => pintado(o, X, Y)), quien = encima ?? orden.find(({ o }) => { const [l, t, r, m] = silueta(o); return X > l && X < r && Y > t && Y < m; });
    return { u: quien ? quien.o.u : null, casilla, justo: !!encima };
  }
  // Un dedo toca o arrastra; dos dedos acercan. Un toque que se mueve menos de 8 px sigue siendo un toque.
  const dedos = new Map<number, Par>(); let inicio: Par = [0, 0], arrastra = false;
  let raton: Par | null = null; // con el dedo no hay nada que resaltar antes de tocar
  const donde = (e: MouseEvent): Par => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const par = (): { x: number; y: number; d: number } => {
    const [a = inicio, b = inicio] = [...dedos.values()];
    return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])) };
  };
  cv.addEventListener('pointerdown', e => {
    if (e.button) return;
    try { cv.setPointerCapture(e.pointerId); } catch { /* puntero simulado */ }
    dedos.set(e.pointerId, donde(e));
    if (dedos.size === 1) { inicio = donde(e); arrastra = false; } else arrastra = true;
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { raton = donde(e); op.repinta(); }
    const v = dedos.get(e.pointerId); if (!v) return;
    const p = donde(e);
    if (dedos.size === 2) {
      const a = par(); dedos.set(e.pointerId, p); const b = par();
      mueve(b.x - a.x, b.y - a.y); return zoom(z * b.d / a.d, b.x, b.y);
    }
    if (!arrastra && Math.hypot(p[0] - inicio[0], p[1] - inicio[1]) < 8) return;
    arrastra = true; dedos.set(e.pointerId, p); if (dedos.size === 1) mueve(p[0] - v[0], p[1] - v[1]);
  });
  cv.addEventListener('pointerup', e => { if (dedos.delete(e.pointerId) && !dedos.size) { if (!arrastra) op.toque(queHay(...inicio)); arrastra = false; } });
  cv.addEventListener('pointercancel', e => { dedos.delete(e.pointerId); arrastra = dedos.size > 0; });
  cv.addEventListener('pointerleave', () => { if (raton) { raton = null; op.repinta(); } });
  cv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = donde(e); zoom(z * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.006), x, y); }, { passive: false });
  op.botones.mas.onclick = () => zoom(z * 1.3); op.botones.menos.onclick = () => zoom(z / 1.3); op.botones.todo.onclick = () => zoom(1); op.botones.vista.onclick = cambia;
  new ResizeObserver(mide).observe(caja);
  mide();

  // El reloj de lo que se mueve solo: el río, el viento y la respiración. Se para con la página oculta o si se pide menos movimiento.
  let ultimo = performance.now();
  if (!op.quieto) setInterval(() => {
    const t = performance.now(), dt = t - ultimo; ultimo = t; if (document.hidden || !cargado) return;
    vida += dt; op.repinta();
  }, 85);
  const claves = Object.keys(HOJAS) as Quieta[], movidas = Object.keys(MOVIDAS) as Movida[];
  const listo = Promise.all(claves.map(traer)).then(() => { cargado = true; op.repinta(); movidas.forEach(h => void traer(h).catch(() => { /* sin movimientos, se juega igual */ })); });
  const bajoRaton = (): Toque | null => raton && !arrastra ? queHay(...raton) : null;
  return { listo, pinta, bajoRaton, falta, mueve, retrato, busto, sitio, mide, toma, pon, encuadre, boca };
}
