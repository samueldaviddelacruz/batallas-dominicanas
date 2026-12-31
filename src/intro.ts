/* La intro del juego: ocho pinturas al óleo que se mueven por capas, con narrador. No sabe nada de las reglas ni de los menús.
   Guion y fuentes: docs/intro-guion.md. Tiempos y textos: intro-guion.ts. */
import { C, D, DURA, E, ESCENAS, F, FINAL, M, MUSICA, T, V, entre, escenaEn, lineaEn, mezcla } from './intro-guion';
import type { Pintura } from './intro-guion';
import { ALTO, ANCHO, crearPintor } from './intro-pintor';
import type { Pintor, Vista } from './intro-pintor';
import { bajaSonidos, nivel, suenaIntro } from './intro-sonido';
import type { SonidosIntro } from './intro-sonido';
import type { Volumen } from './sonido';

const RUTA = 'pruebas/arte/intro-1/', VERSION = 1; // súbela al cambiar una pintura
export interface PartesIntro { readonly casa: HTMLElement; readonly chispas: HTMLCanvasElement; readonly letra: HTMLElement; readonly saltar: HTMLButtonElement }

/* ---------- Pinturas ---------- */
const fotos = new Map<Pintura, Promise<HTMLImageElement | null>>();
/** Baja una pintura; si falla la pide otra vez, y si no hay manera devuelve null: esa escena queda a oscuras, con su voz. */
function foto(n: Pintura): Promise<HTMLImageElement | null> {
  let p = fotos.get(n);
  if (!p) {
    p = (async () => {
      for (let i = 0; i < 4; i++) {
        const img = new Image(); img.src = `${RUTA}${n}?v=${VERSION}${i ? `&otra=${i}` : ''}`;
        try { await img.decode(); return img; } catch { await new Promise(r => setTimeout(r, 400 * (i + 1))); }
      }
      return null;
    })();
    fotos.set(n, p);
  }
  return p;
}
let sonidos: SonidosIntro | null = null;
/** Adelanta lo que hace falta para empezar, mientras se espera el primer toque. */
export function preparaIntro(vol: Readonly<Volumen>): void {
  ESCENAS[0].pinturas.forEach(n => void foto(n));
  if (!vol.mudo) sonidos ??= bajaSonidos();
}

/* ---------- Escenas ---------- */
/** Dibuja el segundo `t` de la intro. Todo se calcula del tiempo, sin memoria: se puede parar o saltar a cualquier instante. */
function crearCuadros(p: Pintor, lienzo: HTMLCanvasElement, { casa, chispas, letra }: PartesIntro, g: CanvasRenderingContext2D, calmo: boolean): (t: number) => void {
  const { pinta } = p;
  /** La cámara nunca enseña el borde del cuadro. */
  function camara(cx: number, cy: number, zoom: number): Vista {
    const s = lienzo.width / lienzo.height, i = ANCHO / ALTO, w = Math.min(1, s / i) / zoom, h = Math.min(1, i / s) / zoom, m = 0.008;
    const c = (v: number, l: number): number => l >= 1 - 2 * m ? 0.5 : Math.min(1 - l / 2 - m, Math.max(l / 2 + m, v));
    return { x: c(cx, w), y: c(cy, h), w, h };
  }
  const azar = (n: number): number => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  /** Chispas: trazos cortos, como los que ya tiene el cuadro. `de`: de dónde salen (x, y, ancho, cuánto suben). */
  function saltan(t: number, cam: Vista, alfa: number, n: number, de: readonly (readonly [number, number, number, number])[]): void {
    for (let i = 0; i < n; i++) {
      const vida = 1.6 + azar(i) * 2.4, k = ((t + azar(i + 50) * vida) % vida) / vida, ronda = Math.floor((t + azar(i + 50) * vida) / vida), a = azar(i * 7 + ronda * 13);
      const [ox, oy, ancho, sube] = de[i % de.length] ?? [0, 0, 0, 0], x = ox + (a - 0.5) * ancho + Math.sin(k * 5 + i) * 0.012 + k * 0.02, y = oy - k * sube * (0.6 + azar(i + 9) * 0.7);
      const px = ((x - cam.x) / cam.w + 0.5) * chispas.width, py = ((y - cam.y) / cam.h + 0.5) * chispas.height, r = (0.0010 + azar(i + 3) * 0.0013) * chispas.height / Math.min(cam.h, 1);
      const luz = alfa * Math.sin(Math.PI * Math.min(1, k * 1.15)) * (0.55 + 0.45 * Math.sin(t * 19 + i * 5)); if (luz < 0.02) continue;
      const v = Math.cos(k * 5 + i) * 0.5 + 0.35, l = r * (2.2 + azar(i + 21) * 3);
      g.globalAlpha = Math.min(1, luz); g.strokeStyle = a > 0.6 ? '#ffc26a' : '#f4702c'; g.lineCap = 'round'; g.lineWidth = r * 0.75;
      g.beginPath(); g.moveTo(px, py); g.lineTo(px - l * v, py + l); g.stroke();
    }
    g.globalAlpha = 1;
  }
  /** Antes del amanecer: el mismo valle del final, sin nadie. */
  function escena1(t: number): void {
    const k = calmo ? 0.5 : t / 10, alto = lienzo.width < lienzo.height;
    pinta('valle-solo.webp', 'valle-mapa.png', camara(alto ? 0.44 : 0.47, 0.56, mezcla(1.10, 1.24, k)), { desl: [0, mezcla(-0.010, 0.012, k)], t: calmo ? 0 : t, alfa: entre(t, [0.3, 3]) * (1 - entre(t, [8.7, 9.9])), cara: 2, sol: 0, sube: -1, niebla: mezcla(1.5, 0.95, k) });
  }
  /** Una cámara que pasa por estos puntos. */
  function recorre(t: number, ...pts: (readonly [segundo: number, x: number, y: number, zoom: number])[]): Vista {
    const i = Math.max(0, Math.min(pts.length - 2, pts.findLastIndex(p => t > p[0]))), a = pts[i], b = pts[i + 1]; if (!a || !b) return camara(0.5, 0.5, 1);
    const k = entre(t, [a[0], b[0]]); return camara(mezcla(a[1], b[1], k), mezcla(a[2], b[2], k), mezcla(a[3], b[3], k));
  }
  /** 1822: la calle, ella cuando llega la libertad, y él cuando el ejército se queda. */
  function escena2(t: number): void {
    if (t > D.fin) return;
    const alto = lienzo.width < lienzo.height, q = calmo ? 0.5 : t / D.fin;
    const cam = calmo ? camara(alto ? 0.4 : 0.5, 0.52, 1.06) : alto
      ? recorre(t, [0, 0.45, 0.45, 1.1], [3.4, 0.43, 0.48, 1.14], [6.6, 0.262, 0.55, 1.2], [10.6, 0.262, 0.55, 1.28], [13.6, 0.70, 0.5, 1.16], [D.fin, 0.70, 0.47, 1.28])
      : recorre(t, [0, 0.5, 0.48, 1.06], [4.2, 0.48, 0.5, 1.1], [8.2, 0.36, 0.56, 1.42], [10.8, 0.36, 0.55, 1.46], [14, 0.63, 0.46, 1.34], [D.fin, 0.655, 0.44, 1.46]);
    pinta('1822.webp', '1822-mapa.png', cam, { desl: [mezcla(-0.014, 0.014, q), mezcla(0.004, -0.004, q)], t: calmo ? 0 : t, alfa: entre(t, [0.2, 2]) * (1 - entre(t, [D.fin - 1.3, D.fin - 0.1])), cara: 5, sol: calmo ? 0.8 : 1 - entre(t, D.ocaso), sube: q, destello: entre(t, [10.4, 12.2]) * (1 - entre(t, [18, 21])) });
  }
  /** La loma: el polvo del ejército tapa el sol. Se corta a negro antes del cañonazo. */
  function escena5(t: number): void {
    if (t > M.corte) return;
    const alto = lienzo.width < lienzo.height, sube = calmo ? 0.4 : entre(t, M.crece), q = t / M.corte;
    const cam = calmo ? camara(alto ? 0.62 : 0.5, 0.52, 1.05) : alto
      ? recorre(t, [0, 0.60, 0.72, 1.45], [4.4, 0.50, 0.5, 1.04], [7.6, 0.44, 0.49, 1.05], [10, 0.23, 0.66, 1.3], [11.4, 0.24, 0.67, 1.32], [14.4, 0.835, 0.66, 1.4], [M.corte, 0.84, 0.68, 1.55])
      : recorre(t, [0, 0.55, 0.74, 1.7], [4.4, 0.5, 0.5, 1.05], [7.6, 0.49, 0.49, 1.08], [10, 0.30, 0.68, 1.5], [11.4, 0.30, 0.69, 1.52], [14.6, 0.76, 0.68, 1.6], [M.corte, 0.79, 0.70, 1.78]);
    pinta('loma.webp', 'loma-mapa.png', cam, { desl: [mezcla(-0.007, 0.006, q), mezcla(0.008, -0.003, entre(t, [0, 6]))], t: calmo ? 0 : t, alfa: entre(t, [0.2, 2.2]), cara: 6, tela: 'loma-polvo.webp', sube, prende: entre(t, [12, M.corte]) });
  }
  /** El camino: la cámara no se mueve. Pasa una tormenta, y al volver la luz hay más cruces. */
  function escena6(t: number): void {
    if (t > C.fin) return;
    const alto = lienzo.width < lienzo.height, [a, b] = C.pasa, sube = Math.max(...C.pasa.map(m => 1 - entre(Math.abs(t - m), [0.12, C.ancho]))), dos = t < b;
    // En un teléfono no cabe el campo entero: después de la última tormenta la cámara lo recorre.
    const cam = alto ? (calmo ? camara(0.22, 0.5, 1) : recorre(t, [0, 0.17, 0.5, 1], [b - 0.2, 0.17, 0.5, 1], [b + 0.2, 0.36, 0.5, 1], [11.8, 0.37, 0.5, 1], [16.4, 0.86, 0.5, 1], [C.fin, 0.86, 0.5, 1])) : camara(0.5, 0.52, 1.02);
    pinta(dos ? 'camino-1.webp' : 'camino-2.webp', null, cam, { desl: [0, 0], t: calmo ? 0 : t, alfa: entre(t, [0, 2.2]) * (1 - entre(t, [C.fin - 1.6, C.fin - 0.1])), cara: 7, tela: dos ? 'camino-2.webp' : 'camino-3.webp', prende: entre(t, [(dos ? a : b) - 0.12, (dos ? a : b) + 0.12]), sube, sol: entre(t, C.claro) });
  }
  /** 1861: un general firma. Baja nuestra bandera; la pluma se detiene; sube la de España. */
  function escena7(t: number): void {
    if (t > E.fin) return;
    const alto = lienzo.width < lienzo.height, z = alto ? [1.75, 1.12, 1.2] as const : [2.2, 1.55, 1.75] as const, y = alto ? 0.8 : 0.82, mano = alto ? 0.75 : 0.745;
    const cam = calmo ? camara(0.45, 0.45, 1.05) : recorre(t, [0, mano, y, z[0] * 1.08], [3.4, mano, y, z[0]], [6.4, 0.44, 0.38, z[1]], [10.6, 0.44, 0.44, z[2]], [12.3, mano, y, z[0]], [14, mano, y, z[0] * 1.03], [15.8, 0.44, 0.46, z[1]], [E.fin, 0.44, 0.34, z[2]]);
    const cual = t < 12.4 ? 0 : t >= E.sube ? 1 : -1;
    pinta('firma.webp', 'firma-mapa.png', cam, { desl: calmo ? [0, 0] : [mezcla(-0.008, 0.008, t / E.fin), 0.003], t: calmo ? 0 : t, alfa: entre(t, [0.1, 1.6]) * (1 - entre(t, [E.fin - 1.3, E.fin - 0.1])), cara: 8, tela: 'banderas-1861.webp',
      prende: cual, destello: cual ? t - E.sube : Math.max(0, t - E.baja), todos: t < E.callan ? entre(t, [0.4, 1]) * (1 - entre(t, [E.callan - 0.25, E.callan])) : 0, niebla: Math.min(1, t / E.callan), sol: 1 - 0.8 * entre(t, [10, 20]) });
  }
  /** El juramento: se prende una vela, se ven los nueve, y alguien la apaga. */
  function escena3(t: number): void {
    if (t > 14.6) return;
    const k = calmo ? 0.6 : entre(t, [0, V.apaga]), alto = lienzo.width < lienzo.height, viva = t < V.apaga ? entre(t, V.prende) : Math.max(0, 1 - (t - V.apaga) / 0.22);
    // En un teléfono la cámara mira primero a los de la izquierda, luego a los de la derecha, y termina en Duarte.
    const x = !alto ? mezcla(0.5, 0.49, k) : calmo ? 0.49 : mezcla(mezcla(0.27, 0.68, entre(t, [1.5, 7.2])), 0.485, entre(t, [7.2, 10.5]));
    pinta('juramento.webp', 'juramento-mapa.png', camara(x, mezcla(0.52, 0.535, k), alto ? mezcla(1.08, 1.32, k) : mezcla(1.02, 1.36, k)), { desl: [mezcla(-0.012, 0.012, k), mezcla(0.008, -0.010, k)], t: calmo ? 0 : t, alfa: 1, cara: 4, prende: viva, destello: t > V.apaga ? Math.exp(-(t - V.apaga) * 2.6) : 0 });
  }
  /** El amanecer: las manos, la bandera que sube y el valle entero, que se vuelve portada. */
  function escena8(t: number): void {
    const r = calmo ? 0 : t, alto = lienzo.width < lienzo.height;
    if (t < F.valle + 1.6) {
      const k = calmo ? 0.5 : t / (F.valle + 1.6);
      pinta('manos.webp', 'manos-mapa.png', camara(alto ? 0.665 : 0.54, mezcla(0.56, 0.44, k), mezcla(1.20, 1.08, k)), { desl: [mezcla(-0.010, 0.010, k), mezcla(0.016, -0.012, k)], t: r, alfa: entre(t, [0.2, 2.2]), cara: 3, sol: entre(t, [0.5, 7]) });
    }
    if (t > F.valle) {
      const a = calmo ? 1 : entre(t, F.abre), sube = calmo ? 1 : entre(t, F.sube), px = entre(t, F.pixel);
      const cam = camara(mezcla(alto ? 0.25 : 0.29, alto ? 0.355 : 0.5, a), mezcla(0.66, 0.5, a), mezcla(alto ? 1.75 : 2.2, 1.02, a));
      pinta('valle.webp', 'valle-mapa.png', cam, { tela: 'bandera.webp', desl: [mezcla(-0.006, 0.008, a), 0], t: r, alfa: entre(t, [F.valle, F.valle + 1.6]), cara: 2, sol: mezcla(0.42, 1, entre(t, [F.valle, 17])), sube, niebla: mezcla(0.75, 0.28, a), bloque: px > 0 ? mezcla(420, 110, px) : 0 });
    }
    casa.style.opacity = String(1 - entre(t, F.portada));
  }
  function escena4(t: number): void {
    if (t > T.fin) return;
    const W = lienzo.width, H = lienzo.height, reloj = calmo ? 0 : t, final = 1 - entre(t, [T.apaga, T.fin - 0.3]), alto = W / H < 1;
    if (t > T.tiro && t < T.caras + 1.3) {
      const k = calmo ? 0.5 : (t - T.tiro) / (T.caras + 1.3 - T.tiro), cam = camara(mezcla(alto ? 0.44 : 0.48, 0.53, k), mezcla(0.5, 0.58, k), mezcla(1.02, 1.36, k)), prende = entre(t, [T.prende, T.prende + 2.4]);
      pinta('puerta.webp', 'puerta-mapa.png', cam, { desl: [mezcla(-0.014, 0.014, k), mezcla(0.004, -0.010, k)], t: reloj, alfa: 1, prende, destello: calmo ? 0 : 0.75 * Math.exp(-(t - T.tiro) * 5) });
      saltan(reloj, cam, prende * (1 - entre(t, [T.caras, T.caras + 1])), 70, [[0.529, 0.52, 0.03, 0.30], [0.36, 0.56, 0.10, 0.26], [0.25, 0.58, 0.04, 0.22], [0.67, 0.58, 0.05, 0.22]]);
    }
    if (t > T.caras) {
      const k = (t - T.caras) / (T.fin - T.caras), b = entre(t, T.barre), ax = mezcla(-0.12, 0.86, b), todos = entre(t, [T.barre[1] - 1, T.barre[1] + 1.6]);
      // En vertical no caben todos: la cámara camina con la antorcha y al final queda en los del centro.
      const cx = alto ? mezcla(Math.max(0.16, ax + 0.03), 0.70, entre(t, [T.barre[1], T.apaga])) : mezcla(0.49, 0.47, k), cam = camara(cx, 0.46, mezcla(1.03, 1.07, calmo ? 0 : k));
      const alfa = entre(t, [T.caras, T.caras + 1.3]);
      pinta('caras.webp', 'caras-mapa.png', cam, { desl: calmo ? [0, 0] : [mezcla(-0.013, 0.013, k), 0.003 * Math.sin(k * 5)], t: reloj, alfa, cara: 1, ant: [ax, 0.50 + 0.03 * Math.sin(t * 1.3)], todos });
      saltan(reloj + 40, cam, alfa * 0.9 * final, 34, [[Math.min(0.9, Math.max(0.05, ax)), 1.02, 0.5, 0.7], [0.5, 1.04, 1.1, 0.7]]);
      if (final < 1) { g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(0,0,0,${1 - final})`; g.fillRect(0, 0, W, H); }
    }
  }

  const escenas = [escena1, escena2, escena3, escena4, escena5, escena6, escena7, escena8];
  return t => {
    // En pantallas casi cuadradas, franjas de cine: así no se corta a nadie. Y nunca más píxeles de los que tiene la pintura.
    const s = innerWidth / innerHeight, hueco = s >= 1 && s < 1.7 ? innerWidth / 1.75 : innerHeight, d = Math.min(devicePixelRatio, 2, Math.max(1, ANCHO / innerWidth), 1.6 * ALTO / hueco);
    const W = Math.round(innerWidth * d), H = Math.round(hueco * d);
    if (lienzo.width !== W || lienzo.height !== H) for (const c of [lienzo, chispas]) { c.width = W; c.height = H; c.style.height = `${hueco}px`; c.style.top = `${(innerHeight - hueco) / 2}px`; }
    p.limpia(W, H); g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    const n = escenaEn(t); escenas[n]?.(t - (ESCENAS[n]?.en ?? 0));
    const l = lineaEn(t);
    if (l && letra.textContent !== l.texto) letra.textContent = l.texto;
    letra.style.opacity = String(l ? entre(t, [l.desde, l.desde + 0.8]) * (1 - entre(t, [l.hasta - 0.6, l.hasta])) : 0);
  };
}

/* ---------- Función ---------- */
interface Pase { cuadro(t: number): void; /** ¿están puestas las pinturas de esta escena? */ puesta(n: number): boolean; /** pone las de esta escena y suelta las que ya pasaron */ pon(n: number): void; readonly perdido: () => boolean; cierra(): void }
function monta(partes: PartesIntro, calmo: boolean): Pase | null {
  const lienzo = document.createElement('canvas'), g = partes.chispas.getContext('2d'), p = g && crearPintor(lienzo);
  if (!g || !p) return null;
  lienzo.setAttribute('aria-hidden', 'true'); partes.casa.prepend(lienzo);
  const cuadro = crearCuadros(p, lienzo, partes, g, calmo), sinEllas = new Set<Pintura>(), pedidas = new Set<number>(); let cerrado = false, perdido = false;
  lienzo.addEventListener('webglcontextlost', () => { perdido = true; });
  const de = (n: number): readonly Pintura[] => ESCENAS[n]?.pinturas ?? [];
  return {
    cuadro, perdido: () => perdido,
    puesta: n => de(n).every(x => p.tiene(x) || sinEllas.has(x)),
    pon(n) {
      if (pedidas.has(n)) return; pedidas.add(n);
      p.deja(new Set([...de(n - 1), ...de(n)]));
      de(n).forEach(x => void foto(x)); // se bajan a la vez
      void (async () => { for (const x of de(n)) { // y se cuelgan de una en una, para que la imagen no dé tirones
        const img = await foto(x); if (cerrado) return;
        if (img) p.cuelga(x, img); else sinEllas.add(x);
        await new Promise(r => setTimeout(r, 120));
      } })();
    },
    cierra() { cerrado = true; lienzo.remove(); p.cierra(); },
  };
}

/** Pasa la intro. Termina cuando acaba o cuando tocan «Saltar»; `alAbrir` avisa que ya se empieza a ver la portada debajo, y cuántos segundos de música van.
    Hay que llamarla dentro de un toque: si no, el navegador no la deja sonar. */
export async function verIntro(partes: PartesIntro, vol: Readonly<Volumen>, calmo: boolean, alAbrir: (musica: number) => void, desde = 0): Promise<void> {
  const { casa, letra, saltar } = partes, pase = monta(partes, calmo);
  if (!pase) return alAbrir(0); // sin WebGL no hay intro
  let ac: AudioContext | null = null, ya = 0, acaba = false, abierta = false;
  if (!vol.mudo) try { ac = new AudioContext(); void ac.resume().catch(() => {}); } catch { ac = null; }
  const callar = (): void => { const a = ac; ac = null; if (a) void a.close().catch(() => {}); };
  const deja = (): void => { acaba = true; }, tecla = (e: KeyboardEvent): void => { if (e.key === 'Escape') deja(); };
  const oculta = (): void => { if (ac) void (document.hidden || espera ? ac.suspend() : ac.resume()).catch(() => {}); };
  let espera = false; // se para el reloj, y con él el sonido, hasta que lleguen las pinturas
  letra.textContent = ''; letra.style.opacity = '0'; casa.style.opacity = '1'; casa.classList.remove('sale'); casa.hidden = false;
  saltar.onclick = deja; document.addEventListener('keydown', tecla); document.addEventListener('visibilitychange', oculta); saltar.focus({ preventScroll: true });
  const primera = escenaEn(desde); pase.pon(primera);
  let sonando = !ac;
  if (ac) {
    const a = ac; sonidos ??= bajaSonidos();
    suenaIntro(a, nivel(vol), sonidos, desde).then(x => { ya = x; }).catch(callar).finally(() => { sonando = true; }); // sin sonido, se ve igual con sus letras
  }
  try {
    await new Promise<void>(listo => {
      let t = desde, antes = performance.now(), parado = 0, cargando = 0, empezo = false;
      const paso = (ms: number): void => {
        if (acaba || pase.perdido()) return listo();
        requestAnimationFrame(paso);
        const dt = Math.min(0.1, Math.max(0, (ms - antes) / 1000)); antes = ms;
        if (!empezo) empezo = sonando && pase.puesta(primera);
        if (empezo && !espera) {
          if (ac) {
            const a = Math.max(desde, ac.currentTime - ya); parado = a > t ? 0 : parado + dt; t = Math.max(t, a);
            if (parado > 2) callar(); // el sonido no arranca: se sigue sin él
          } else t += dt;
        }
        const n = escenaEn(t), falta = !empezo || !pase.puesta(n);
        pase.pon(n);
        if (empezo && falta !== espera) { espera = falta; oculta(); }
        cargando = falta ? cargando + dt : 0;
        if (falta) { pase.cuadro(-1); if (cargando > 0.7) { letra.textContent = 'Cargando…'; letra.style.opacity = '0.8'; } return; }
        if (t - (ESCENAS[n]?.en ?? 0) > 1) { pase.pon(n + 1); ESCENAS[n + 2]?.pinturas.forEach(x => void foto(x)); }
        if (!abierta && t > FINAL + F.portada[0]) { abierta = true; casa.classList.add('sale'); alAbrir(ac ? t - (MUSICA[0]?.[0] ?? 0) : 0); }
        if (t >= DURA) return deja();
        pase.cuadro(t);
      };
      requestAnimationFrame(paso);
    });
  } finally {
    document.removeEventListener('keydown', tecla); document.removeEventListener('visibilitychange', oculta);
    callar(); casa.hidden = true; pase.cierra(); fotos.clear(); sonidos = null;
    if (!abierta) alAbrir(0);
  }
}
/** Para revisar un instante: lo dibuja y lo deja quieto. */
export async function paraIntro(partes: PartesIntro, t: number, calmo = false): Promise<void> {
  const pase = monta(partes, calmo); if (!pase) return;
  partes.casa.hidden = false; const n = escenaEn(t); pase.pon(n);
  while (!pase.puesta(n)) await new Promise(r => setTimeout(r, 50));
  pase.cuadro(t);
}
