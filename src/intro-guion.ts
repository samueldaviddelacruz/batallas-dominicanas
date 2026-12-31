/* La intro en el papel: cuándo empieza cada escena, qué pinturas usa y qué dice la voz. Tiempos en segundos. Ver docs/intro-guion.md. */
export type Tramo = readonly [desde: number, hasta: number];
export const DIA = 9.8, D = { ocaso: [15, 21.6] as Tramo, fin: 22.6 }; // 1822
export const JURA = DIA + 22.8, V = { prende: [0.6, 4.2] as Tramo, apaga: 13.0 }; // la vela del juramento
export const NOCHE = JURA + 13.4, T = { tiro: 1.6, prende: 2.3, caras: 9.2, barre: [10.2, 17.2] as Tramo, apaga: 22.2, fin: 24 };
export const LOMA = NOCHE + 24.2, M = { crece: [2.4, 13.5] as Tramo, corte: 16.6 };
export const CAMINO = LOMA + 18.2, C = { pasa: [5.6, 9.2] as const, ancho: 1.25, claro: [14.4, 18] as Tramo, fin: 21 };
export const FIRMA = CAMINO + 21.4, E = { baja: 4.4, callan: 13.4, sube: 14.9, fin: 22.8 }; // 1861
export const FINAL = FIRMA + 23.2, F = { valle: 8, sube: [9.4, 15.6] as Tramo, abre: [10.5, 19] as Tramo, pixel: [20.6, 23.4] as Tramo, portada: [22.6, 24.2] as Tramo, fin: 24.4 };
export const DURA = FINAL + F.fin;

/** Cada escena pide solo sus pinturas: se bajan en orden y se sueltan al pasar a la siguiente. */
export const ESCENAS = [
  { en: 0, pinturas: ['valle-solo.webp', 'valle-mapa.png'] },
  { en: DIA, pinturas: ['1822.webp', '1822-mapa.png'] },
  { en: JURA, pinturas: ['juramento.webp', 'juramento-mapa.png'] },
  { en: NOCHE, pinturas: ['puerta.webp', 'puerta-mapa.png', 'caras.webp', 'caras-mapa.png'] },
  { en: LOMA, pinturas: ['loma.webp', 'loma-mapa.png', 'loma-polvo.webp'] },
  { en: CAMINO, pinturas: ['camino-1.webp', 'camino-2.webp', 'camino-3.webp'] },
  { en: FIRMA, pinturas: ['firma.webp', 'firma-mapa.png', 'banderas-1861.webp'] },
  { en: FINAL, pinturas: ['manos.webp', 'manos-mapa.png', 'valle.webp', 'valle-mapa.png', 'bandera.webp'] },
] as const;
export type Pintura = (typeof ESCENAS)[number]['pinturas'][number];
export const escenaEn = (t: number): number => Math.max(0, ESCENAS.findLastIndex(e => t >= e.en));

/** Cuándo se dice, qué se dice y dónde está en voz/narrador.mp3. */
const GUION: readonly (readonly [en: number, texto: string, voz: Tramo])[] = [
  [2, 'Nos dijeron que éramos pocos. Que éramos pobres.', [0, 4.4]],
  [6.3, 'Y era verdad.', [5.35, 6.55]],
  [DIA + 0.8, 'En 1822 entró el ejército de Haití.', [7.05, 11.25]],
  [DIA + 4.7, 'Rompió las cadenas de los esclavos,', [11.85, 14.52]],
  [DIA + 7.8, 'y muchos lo recibimos con esperanza.', [14.97, 18.1]],
  [DIA + 11.8, 'Pero se quedó.', [19.12, 20.15]],
  [DIA + 14.2, 'Tomó tierras, cerró la universidad,', [20.88, 23.98]],
  [DIA + 17.7, 'y mandó en nuestra casa veintidós años.', [24.24, 27.42]],
  [JURA + 2.2, 'Entonces unos muchachos se juntaron en secreto', [28.04, 31.43]],
  [JURA + 5.9, 'y juraron darle un nombre a esta tierra:', [31.62, 34.58]],
  [JURA + 9.3, 'República Dominicana.', [35.27, 37.3]],
  [NOCHE + 16.2, 'Y una noche de febrero dejamos de pedir permiso.', [37.89, 41.4]],
  [LOMA + 1.8, 'Sabíamos que iban a volver.', [41.93, 43.72]],
  [LOMA + 6.4, 'Salimos a esperarlos con lanzas,', [44.28, 46.83]],
  [LOMA + 9.5, 'con machetes', [46.85, 47.86]],
  [LOMA + 12, 'y con los cañones que había.', [47.87, 49.78]],
  [CAMINO + 2.4, 'Volvieron una vez,', [50.39, 51.8]],
  [CAMINO + 6.2, 'y otra,', [52.08, 52.86]],
  [CAMINO + 9.8, 'y otra.', [52.87, 53.86]],
  [CAMINO + 12.6, 'Doce años.', [54.55, 56.05]],
  [CAMINO + 16, 'Y aquí seguíamos.', [56.88, 58.4]],
  [FIRMA + 1.8, 'Después, uno de los nuestros', [58.93, 61.38]],
  [FIRMA + 5.8, 'nos entregó a España.', [61.39, 62.9]],
  [FIRMA + 17.2, 'Y tuvimos que empezar de nuevo.', [65.06, 67.25]],
  [FINAL + 2, 'Esta patria no nos la regaló nadie.', [68.2, 71.3]],
  [FINAL + 9.2, 'La ganamos.', [72.09, 73.28]],
  [FINAL + 12.6, 'Y la volvimos a ganar.', [73.65, 75.35]],
  [FINAL + 17.2, 'Estas son las batallas.', [76.41, 78.5]],
];
const ANTES = 0.25, DESPUES = 0.4; // la letra se asoma un poco antes que la voz y se va un poco después
export interface Linea { readonly texto: string; readonly desde: number; readonly hasta: number; readonly voz: Tramo; /** cuándo empieza la voz */ readonly habla: number }
/** La letra dura lo que dura la voz; si una línea se alarga, la siguiente espera. */
export const LINEAS: readonly Linea[] = (() => {
  let libre = 0;
  return GUION.map(([en, texto, voz]) => {
    const desde = Math.max(en, libre), habla = desde + ANTES, hasta = habla + voz[1] - voz[0] + DESPUES;
    libre = hasta; return { texto, desde, hasta, voz, habla };
  });
})();
export const lineaEn = (t: number): Linea | undefined => LINEAS.find(l => t >= l.desde && t < l.hasta);
/** Volumen de la música: [segundo, volumen]. Es una sola pieza de principio a fin: sube, baja y casi calla, pero no se corta entre escenas. */
export const MUSICA: readonly Tramo[] = [
  [1, 0], [5, 0.14], [DIA, 0.16], [DIA + 7.5, 0.3], [DIA + 10.8, 0.34], [DIA + 14, 0.18],
  [JURA + 4, 0.17], [JURA + 9, 0.24], [JURA + V.apaga - 0.1, 0.24], [JURA + V.apaga + 0.4, 0.1], // se apaga la vela
  [NOCHE + T.caras, 0.14], [NOCHE + T.caras + 3, 0.32], [NOCHE + T.apaga, 0.32], [LOMA, 0.18],
  [LOMA + 6, 0.18], [LOMA + 9, 0], [LOMA + M.corte - 0.06, 0], [LOMA + M.corte, 0.07], // aquí le deja el sitio a la marcha
  [CAMINO + 3, 0.12], [CAMINO + 14.6, 0.12], [CAMINO + 17.5, 0.22], [CAMINO + C.fin, 0.18],
  [FIRMA + 3.4, 0.18], [FIRMA + 6.5, 0.26], [FIRMA + E.callan - 0.1, 0.26], [FIRMA + E.callan, 0.06], [FIRMA + E.sube, 0.06], [FIRMA + E.fin, 0.18], // la pluma se detiene
  [FINAL + 2.5, 0.34], [FINAL + F.sube[0], 0.42], [FINAL + 15, 0.62], [FINAL + F.portada[0], 0.55], [FINAL + F.fin, 0],
];
/** En la loma manda la marcha de batalla, hasta que todo se corta de golpe. */
export const MARCHA: readonly Tramo[] = [[LOMA + 6, 0], [LOMA + 9, 0.38], [LOMA + 15, 0.62], [LOMA + M.corte - 0.06, 0.62], [LOMA + M.corte, 0]];
/** De 0 a 1 entre `a` y `b`, saliendo y llegando despacio. */
export const entre = (t: number, [a, b]: Tramo): number => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
export const mezcla = (a: number, b: number, k: number): number => a + (b - a) * k;
