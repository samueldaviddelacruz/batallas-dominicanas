/* El sonido de la intro: la voz, la música del juego y ruidos hechos aquí mismo. Todo se programa de una vez sobre el reloj del audio. */
import { C, CAMINO, D, DIA, E, F, FINAL, FIRMA, JURA, LINEAS, LOMA, M, MARCHA, MUSICA, NOCHE, T, V } from './intro-guion';
import { DE_FABRICA, RECUERDO, bucle } from './sonido';
import type { Volumen } from './sonido';
type Punto = readonly [segundo: number, volumen: number];
const ARCHIVOS = { voz: 'pruebas/arte/intro-1/voz/narrador', campo: 'sonido/campo', recuerdo: 'sonido/recuerdo', fusil: 'sonido/fusil', marcha: 'sonido/batalla-2-marcha' } as const;
export type SonidosIntro = Readonly<Record<keyof typeof ARCHIVOS, Promise<ArrayBuffer>>>;
export function bajaSonidos(): SonidosIntro {
  const baja = async (n: string): Promise<ArrayBuffer> => {
    for (let i = 0; ; i++) try {
      const r = await fetch(`${n}.mp3`); if (!r.ok) throw new Error(`${n}: ${r.status}`); return await r.arrayBuffer();
    } catch (e) { if (i > 2) throw e; await new Promise(s => setTimeout(s, 400 * (i + 1))); }
  };
  const de = (n: keyof typeof ARCHIVOS): Promise<ArrayBuffer> => { const p = baja(ARCHIVOS[n]); p.catch(() => {}); return p; };
  return { voz: de('voz'), campo: de('campo'), recuerdo: de('recuerdo'), fusil: de('fusil'), marcha: de('marcha') };
}
export interface Nivel { readonly musica: number; readonly efectos: number; readonly voz: number }
/** La mezcla se hizo para el volumen con que viene el juego: ahí todo vale 1. La voz solo calla si se quitan los dos. */
export function nivel(v: Readonly<Volumen>): Nivel {
  const k = (n: number, normal: number): number => Math.min(1.5, (n / normal) ** 2), musica = v.mudo ? 0 : k(v.musica, DE_FABRICA.musica), efectos = v.mudo ? 0 : k(v.efectos, DE_FABRICA.efectos);
  return { musica, efectos, voz: Math.min(1.2, Math.max(musica, efectos)) };
}

/** Programa todo desde el segundo `desde`. Devuelve en qué momento del reloj cae el segundo 0. Solo espera por la voz; lo demás entra cuando llega. */
export async function suenaIntro(ac: AudioContext, vol: Nivel, bytes: SonidosIntro, desde: number): Promise<number> {
  const g = (v: number, a: AudioNode): GainNode => { const o = ac.createGain(); o.gain.value = v; o.connect(a); return o; };
  const tope = ac.createDynamicsCompressor(); tope.threshold.value = -4; tope.ratio.value = 12; tope.knee.value = 2; tope.connect(ac.destination);
  const aparta = g(1, tope), A = { musica: g(vol.musica, aparta), efectos: g(vol.efectos, aparta) }, sale = g(vol.voz, tope); // `aparta`: todo menos la voz
  // La música está grabada a 24 kHz: abierta así ocupa la mitad de memoria.
  const abre = async (b: Promise<ArrayBuffer>, larga: boolean): Promise<AudioBuffer> => {
    let lector: BaseAudioContext = ac; if (larga) try { lector = new OfflineAudioContext(1, 1, 24000); } catch { /* navegador viejo */ }
    return lector.decodeAudioData(await b);
  };
  const tiro = abre(bytes.fusil, false), musica = abre(bytes.recuerdo, true), campo = abre(bytes.campo, true), marcha = abre(bytes.marcha, true), voz = await abre(bytes.voz, false);
  type Son = AudioBuffer | Promise<AudioBuffer>;
  const cola: (() => void)[] = []; let ya = 0;
  const con = (b: Son, f: (b: AudioBuffer, ahora: number) => void): void => { cola.push(() => {
    const va = (x: AudioBuffer): void => { if (ac.state !== 'closed') f(x, Math.max(desde, ac.currentTime - ya)); };
    if (b instanceof Promise) b.then(va).catch(() => {}); else va(b); // un sonido que no llega se calla; lo demás sigue
  }); };
  const pon = (b: Son, a: number, v: number, ritmo = 1): void => con(b, (x, ahora) => {
    if (a < ahora - 0.3) return;
    const s = ac.createBufferSource(); s.buffer = x; s.playbackRate.value = ritmo; s.connect(g(v, A.efectos)); s.start(Math.max(ac.currentTime, ya + a));
  });
  /** Una pista que se repite y sigue estos puntos de volumen. */
  const pista = (b: Son, sale: GainNode, ...pts: Punto[]): void => con(b, (x, ahora) => {
    const ini = pts[0]?.[0] ?? 0, fin = pts.at(-1)?.[0] ?? 0; if (fin <= ahora) return;
    const s = ac.createBufferSource(), k = g(0, sale); s.buffer = x; s.loop = true; s.connect(k); const de = b === musica ? bucle(s, x, RECUERDO, Math.max(0, ahora - ini)) : 0; k.gain.setValueAtTime(0, ac.currentTime);
    for (const [a, v] of pts) if (a > ahora) k.gain.linearRampToValueAtTime(v, ya + a); else k.gain.setValueAtTime(v, ac.currentTime);
    s.start(Math.max(ac.currentTime, ya + ini), de); s.stop(ya + fin + 0.1);
  });
  // La voz; mientras habla, lo demás se aparta.
  LINEAS.forEach(({ voz: [x, y], habla }, i) => con(voz, b => {
    if (habla < desde) return;
    const dura = y - x, s = ac.createBufferSource(), k = g(0, sale), sig = LINEAS[i + 1], en = ya + habla; s.buffer = b; s.connect(k);
    k.gain.setValueAtTime(0, en); k.gain.linearRampToValueAtTime(1.15, en + 0.025); k.gain.setValueAtTime(1.15, en + dura - 0.04); k.gain.linearRampToValueAtTime(0, en + dura);
    s.start(en, x, dura);
    aparta.gain.setTargetAtTime(0.5, Math.max(ac.currentTime, en - 0.35), 0.13);
    if (!sig || sig.habla - habla - dura > 1.3) aparta.gain.setTargetAtTime(1, en + dura + 0.1, 0.35);
  }));
  pista(musica, A.musica, ...MUSICA); pista(marcha, A.musica, ...MARCHA);
  // El tiro, más grave y lejano que un fusil, y su eco en las murallas.
  if (desde < NOCHE + T.tiro) for (const [e, v, r] of [[-0.07, 1, 0.72], [0.34, 0.3, 0.6], [0.71, 0.14, 0.6], [1.15, 0.06, 0.6]] as const) pon(tiro, NOCHE + T.tiro + e, v, r);
  // Un tambor de marcha, a 100 pasos por minuto: golpe sordo de cuero y repique. Sin tonos puros.
  const compas = 60 / 100, tam = ac.createBuffer(1, ac.sampleRate * compas * 4 | 0, ac.sampleRate), z = tam.getChannelData(0);
  const golpe = (a: number, f: number, cuero: number, bordon: number): void => { let lp = 0, fase = 0; for (let i = 0, j = a * compas * ac.sampleRate | 0; i < ac.sampleRate * 0.34 && j + i < z.length; i++) { const s = i / ac.sampleRate, u = Math.random() * 2 - 1; lp += (u - lp) * 0.07; fase += 2 * Math.PI * (62 + 70 * Math.exp(-s * 34)) / ac.sampleRate; z[j + i] = (z[j + i] ?? 0) + f * (cuero * (Math.sin(fase) * 0.55 + lp * 1.6) * Math.exp(-s * 13) + bordon * (u - lp) * 0.22 * Math.exp(-s * 26)); } };
  for (const [a, f, c, b] of [[0, 1, 1, 0.5], [1, 0.62, 0.8, 0.5], [2, 0.85, 1, 0.5], [2.5, 0.3, 0.2, 1], [2.75, 0.36, 0.2, 1], [3, 0.7, 0.8, 0.9], [3.5, 0.3, 0.2, 1]] as const) golpe(a, f, c, b);
  pista(tam, A.efectos, [DIA + 0.3, 0], [DIA + 4, 0.35], [DIA + 11, 0.62], [DIA + 14, 0.8], [DIA + 19, 0.5], [DIA + D.fin, 0]);
  // La loma: viento, el tambor de 1822 otra vez, y toda la música. Todo se corta de golpe.
  const nv = ac.sampleRate * 8, viento = ac.createBuffer(1, nv, ac.sampleRate), v = viento.getChannelData(0); let va = 0, vb = 0;
  for (let i = 0; i < nv; i++) { const s = i / nv * 2 * Math.PI, k = 0.02 + 0.018 * (Math.sin(s * 2) * 0.6 + Math.sin(s * 5 + 1) * 0.4); va += (Math.random() * 2 - 1 - va) * k; vb += (va - vb) * 0.25; v[i] = vb * (1.5 + Math.sin(s * 3)) * 1.6; }
  const antes = LOMA + M.corte - 0.06, corte: Punto = [LOMA + M.corte, 0];
  pista(viento, A.efectos, [LOMA, 0], [LOMA + 2, 0.7], [LOMA + 9, 0.5], [antes, 0.5], corte);
  pista(tam, A.efectos, [LOMA + 2.4, 0], [LOMA + 6, 0.4], [LOMA + 7.6, 0.1], [LOMA + 8.4, 0]);
  // El camino: solo lluvia y viento; la música vuelve, muy bajita, cuando aclara.
  const nl = ac.sampleRate * 5, lluvia = ac.createBuffer(1, nl, ac.sampleRate), ag = lluvia.getChannelData(0); let l1 = 0, l2 = 0;
  for (let i = 0; i < nl; i++) { const u = Math.random() * 2 - 1; l1 += (u - l1) * 0.35; l2 += (l1 - l2) * 0.06; ag[i] = (l1 - l2) * 0.16; }
  for (let q = 0; q < 420; q++) { const a = Math.random() * (nl - 400) | 0, f = 0.03 + Math.random() ** 4 * 0.22; let lp = 0; for (let i = 0; i < 300; i++) { lp += (Math.random() * 2 - 1 - lp) * 0.3; ag[a + i] = (ag[a + i] ?? 0) + lp * f * Math.exp(-i / 45); } }
  const paso6 = C.pasa.flatMap((m): Punto[] => [[CAMINO + m - C.ancho, 0.32], [CAMINO + m, 0.95], [CAMINO + m + C.ancho, 0.32]]);
  pista(lluvia, A.efectos, [CAMINO, 0], [CAMINO + 2, 0.32], ...paso6, [CAMINO + 14, 0.26], [CAMINO + 18, 0.08], [CAMINO + C.fin, 0]);
  pista(viento, A.efectos, [CAMINO, 0], [CAMINO + 2.5, 0.45], ...paso6.map(([a, k]): Punto => [a, k > 0.9 ? 1 : 0.45]), [CAMINO + 14, 0.4], [CAMINO + C.fin, 0]);
  // La firma: la pluma raspa y la música se corta con ella. Después, el tambor de 1822 otra vez.
  const pluma = ac.createBuffer(1, ac.sampleRate * E.callan | 0, ac.sampleRate), pl = pluma.getChannelData(0); let p1 = 0, p2 = 0;
  for (let i = 0; i < pl.length; i++) {
    const s = i / ac.sampleRate, u = Math.random() * 2 - 1, trazo = Math.max(0, Math.sin(s * 1.7) + 0.4) * Math.abs(Math.sin(s * 13)) ** 1.5 * (0.6 + 0.4 * Math.sin(s * 4.1));
    p1 += (u - p1) * 0.45; p2 += (p1 - p2) * 0.18; pl[i] = (p1 - p2) * trazo * 0.32 * Math.min(1, s) * Math.min(1, (E.callan - s) * 8);
  }
  if (desde < FIRMA) pon(pluma, FIRMA, 0.7);
  pista(viento, A.efectos, [FIRMA + 4, 0], [FIRMA + 6.5, 0.25], [FIRMA + 11, 0.1], [FIRMA + 16, 0.3], [FIRMA + E.fin, 0]);
  pista(tam, A.efectos, [FIRMA + E.sube, 0], [FIRMA + E.sube + 2.5, 0.42], [FIRMA + E.fin - 1.2, 0.42], [FIRMA + E.fin, 0]);
  // Un soplo apaga la vela.
  const soplo = ac.createBuffer(1, ac.sampleRate * 0.5 | 0, ac.sampleRate), y = soplo.getChannelData(0); let aire = 0;
  for (let i = 0; i < y.length; i++) { const k = i / y.length; aire += (Math.random() * 2 - 1 - aire) * 0.22; y[i] = aire * Math.sin(Math.PI * Math.min(1, k * 2.4 + 0.02)) ** 2 * (k < 0.4 ? 1 : 0) * 0.8; }
  if (desde < JURA + V.apaga) pon(soplo, JURA + V.apaga - 0.12, 0.5);
  // El fuego: un soplo grave y crujidos.
  const n = ac.sampleRate * 6, fuego = ac.createBuffer(1, n, ac.sampleRate), x = fuego.getChannelData(0); let bajo = 0;
  for (let i = 0; i < n; i++) { bajo += (Math.random() * 2 - 1 - bajo) * 0.03; x[i] = bajo * 0.35; }
  for (let c = 0; c < 46; c++) { const a = Math.random() * (n - 900) | 0, f = 0.08 + Math.random() ** 3 * 0.5; for (let i = 0; i < 700; i++) x[a + i] = (x[a + i] ?? 0) + (Math.random() * 2 - 1) * f * Math.exp(-i / 70); }
  pista(campo, A.efectos, [0, 0], [2.5, 0.45], [8.4, 0.4], [9.8, 0]);
  pista(fuego, A.efectos, [NOCHE + T.prende, 0], [NOCHE + T.prende + 2, 0.55], [NOCHE + T.apaga, 0.55], [NOCHE + T.fin, 0]);
  pista(campo, A.efectos, [FINAL + F.valle, 0], [FINAL + 13, 0.4], [FINAL + F.portada[0], 0.3], [FINAL + F.fin, 0]);
  // Fabricar los ruidos tarda un poco: el reloj empieza cuando ya está todo.
  ya = ac.currentTime + 0.2 - desde; cola.forEach(f => f());
  return ya;
}
