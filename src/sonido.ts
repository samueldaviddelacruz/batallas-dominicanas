/* Sonido: música por capas, efectos y volumen. No sabe nada de las reglas. Las piezas salen de pruebas/sonido/hacer.py. */
export const CAPAS = ['batalla-1-calma', 'batalla-2-marcha', 'batalla-3-combate'] as const;
export const EFECTOS = ['canon', 'metralla', 'fusil', 'choque', 'galope', 'paso', 'papel', 'toque'] as const;
export const OTRAS = ['recuerdo', 'victoria', 'derrota', 'campo'] as const;
export type NombreEfecto = (typeof EFECTOS)[number];
type Archivo = (typeof CAPAS)[number] | NombreEfecto | (typeof OTRAS)[number];
/** `calma`, `marcha` y `combate` son la misma pieza, con una, dos o tres capas. */
export type Musica = 'nada' | 'recuerdo' | 'calma' | 'marcha' | 'combate';
const NIVEL: Readonly<Record<Musica, number>> = { nada: 0, recuerdo: 0, calma: 1, marcha: 2, combate: 3 };
const LARGO = 64 * 4 * 60 / 88, CAMPO = 24; // segundos exactos de cada vuelta
export const RECUERDO = 24 * 6 * 0.27;
/** Hace que `s` dé vueltas exactas y devuelve por dónde empezar. Algunos navegadores dejan el silencio que el mp3 añade al principio. */
export function bucle(s: AudioBufferSourceNode, b: AudioBuffer, vuelta: number, desde: number): number {
  const extra = b.duration - vuelta > 0.04 ? 1105 / 24000 : 0;
  s.loop = true; s.loopStart = extra; s.loopEnd = extra + vuelta; return extra + desde % vuelta;
}
/** Lo que tarda cada efecto en llegar a su golpe: el machete primero corta el aire. */
const ANTES: Partial<Record<NombreEfecto, number>> = { choque: 0.15, fusil: 0.05 };

export interface Volumen { musica: number; efectos: number; mudo: boolean }
/** El volumen con que viene el juego. */
export const DE_FABRICA = { musica: 40, efectos: 50, mudo: false } as const;
/** Lee lo guardado; si falta o está dañado, vale lo de siempre. */
export function leeVolumen(txt: string | null): Volumen {
  let o: unknown; try { o = JSON.parse(txt ?? ''); } catch { o = null; }
  const v = (o && typeof o === 'object' ? o : {}) as Record<string, unknown>;
  const n = (x: unknown, d: number): number => typeof x === 'number' && x >= 0 && x <= 100 ? x : d;
  return { musica: n(v['musica'], DE_FABRICA.musica), efectos: n(v['efectos'], DE_FABRICA.efectos), mudo: v['mudo'] === true };
}
const curva = (n: number): number => (n / 100) ** 2; // el oído no es lineal

interface Voz { readonly s: AudioBufferSourceNode; readonly v: GainNode }
interface Mesa { readonly ac: AudioContext; readonly musica: GainNode; readonly aparta: GainNode; readonly efectos: GainNode; readonly campo: GainNode }

export function crearSonido(vol: Volumen) {
  let mesa: Mesa | null = null, quiere: Musica = 'nada', cero = 0, capas: { t0: number; voces: (Voz | null)[] } | null = null, suelta: Voz | null = null, ambiente: Voz | null = null, conCampo = false;
  const bytes = new Map<Archivo, Promise<ArrayBuffer>>(), listos = new Map<Archivo, Promise<AudioBuffer>>();
  const baja = (n: Archivo): Promise<ArrayBuffer> => {
    let p = bytes.get(n);
    if (!p) {
      p = fetch(`sonido/${n}.mp3`).then(r => { if (!r.ok) throw new Error(`${n}: ${r.status}`); return r.arrayBuffer(); });
      p.catch(() => bytes.delete(n)); bytes.set(n, p); // sin conexión se juega en silencio, y se vuelve a pedir después
    }
    return p;
  };
  /** La música se abre a 24 kHz, como está grabada: así ocupa la mitad de memoria. */
  const trae = (n: Archivo, ac: AudioContext): Promise<AudioBuffer> => {
    let p = listos.get(n);
    if (!p) {
      const larga = (CAPAS as readonly string[]).includes(n) || n === 'recuerdo' || n === 'campo';
      p = baja(n).then(async b => {
        bytes.delete(n);
        if (!larga) return ac.decodeAudioData(b);
        let lector: BaseAudioContext = ac; try { lector = new OfflineAudioContext(1, 1, 24000); } catch { /* navegador viejo */ }
        return lector.decodeAudioData(b);
      });
      p.catch(() => listos.delete(n)); listos.set(n, p);
    }
    return p;
  };
  const callado = (): boolean => vol.mudo || document.hidden;
  const suave = (g: AudioParam, a: number, seg: number): void => { if (mesa) g.setTargetAtTime(a, mesa.ac.currentTime, seg); };
  const nivelar = (): void => {
    if (!mesa) return;
    suave(mesa.musica.gain, vol.mudo ? 0 : curva(vol.musica), 0.05); suave(mesa.efectos.gain, vol.mudo ? 0 : curva(vol.efectos), 0.05);
    suave(mesa.campo.gain, vol.mudo ? 0 : curva(vol.efectos) * 0.6, 0.05);
  };
  const lanza = (b: AudioBuffer, a: AudioNode, ac: AudioContext, o: { vuelta?: number; t?: number; desde?: number; g?: number; ritmo?: number } = {}): Voz => {
    const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = b; v.gain.value = o.g ?? 1; s.playbackRate.value = o.ritmo ?? 1;
    let de = o.desde ?? 0;
    if (o.vuelta) de = bucle(s, b, o.vuelta, de);
    s.connect(v).connect(a); s.start(o.t ?? 0, de);
    return { s, v };
  };
  const apaga = (x: Voz | null, seg: number): void => {
    if (!x || !mesa) return;
    const t = mesa.ac.currentTime; x.v.gain.cancelScheduledValues(t); x.v.gain.setTargetAtTime(0, t, seg / 3); x.s.stop(t + seg * 2);
  };
  const mezcla = (): void => {
    const n = NIVEL[quiere];
    capas?.voces.forEach((x, i) => { if (x) suave(x.v.gain, i < n ? (i === 0 && n === 3 ? 0.75 : 1) : 0, 0.5); });
  };
  const sinCapas = (): void => { capas?.voces.forEach(x => apaga(x, 1)); capas = null; };
  /** Pone lo que toca ahora. Se puede llamar cuantas veces haga falta. */
  const ponte = (): void => {
    const m = mesa; if (!m || vol.mudo || m.ac.state !== 'running') return;
    const { ac } = m;
    if (conCampo && !ambiente) void trae('campo', ac).then(b => { if (conCampo && !ambiente) { ambiente = lanza(b, m.campo, ac, { vuelta: CAMPO, g: 0 }); suave(ambiente.v.gain, 1, 1); } }).catch(() => {});
    if (NIVEL[quiere] && !capas) {
      apaga(suelta, 1); suelta = null;
      const c = capas = { t0: -1, voces: CAPAS.map((): Voz | null => null) };
      // La guitarra entra en cuanto está; las otras capas se suman donde va la pieza.
      const entra = async (i: number): Promise<void> => {
        const n = CAPAS[i]; if (!n) return;
        const b = await trae(n, ac); if (capas !== c) return;
        const t = ac.currentTime + 0.08; if (c.t0 < 0) c.t0 = t;
        c.voces[i] = lanza(b, m.aparta, ac, { vuelta: LARGO, t, desde: t - c.t0, g: 0 }); mezcla();
      };
      void entra(0).then(() => entra(1)).then(() => entra(2)).catch(() => { if (capas === c && c.t0 < 0) capas = null; });
    } else if (!NIVEL[quiere]) {
      sinCapas();
      if (quiere === 'recuerdo' && !suelta) void trae('recuerdo', ac).then(b => { if (quiere === 'recuerdo' && !suelta) suelta = lanza(b, m.aparta, ac, { vuelta: RECUERDO, t: ac.currentTime + 0.05, desde: cero ? (performance.now() - cero) / 1000 + 0.05 : 0, g: 1.2 }); }).catch(() => {});
      if (quiere === 'nada') { apaga(suelta, 1); suelta = null; }
    }
    mezcla();
  };
  /** Los navegadores solo dejan sonar después de un toque: se llama en cada uno. */
  const despierta = (): void => {
    if (callado()) return;
    try {
      if (!mesa) {
        const ac = new AudioContext(), c = ac.createDynamicsCompressor(), g = (a: AudioNode): GainNode => { const o = ac.createGain(); o.connect(a); return o; };
        c.threshold.value = -10; c.connect(ac.destination);
        const musica = g(c); mesa = { ac, musica, aparta: g(musica), efectos: g(c), campo: g(c) };
        musica.gain.value = curva(vol.musica); mesa.efectos.gain.value = curva(vol.efectos); mesa.campo.gain.value = curva(vol.efectos) * 0.6;
        EFECTOS.forEach(n => void trae(n, ac).catch(() => {}));
        ac.onstatechange = () => { if (ac.state === 'running') ponte(); };
      }
      if (mesa.ac.state !== 'running') void mesa.ac.resume().catch(() => {}); else ponte();
    } catch { /* sin audio, se juega igual */ }
  };
  const escucha = (): void => { for (const e of ['pointerup', 'keydown', 'click'] as const) document.addEventListener(e, despierta, true); };
  document.addEventListener('visibilitychange', () => { // en otra pestaña o con el teléfono bloqueado, silencio
    if (!mesa) return;
    if (document.hidden) void mesa.ac.suspend().catch(() => {}); else if (!vol.mudo) void mesa.ac.resume().catch(() => {});
  });
  escucha();

  /** Toca un efecto. `en`: segundos que faltan para el golpe. Devuelve cómo apagarlo antes de que acabe. */
  function suena(n: NombreEfecto, { en = 0, fuerza = 1, desde = 0, ritmo = 0.96 + Math.random() * 0.08 }: { en?: number; fuerza?: number; desde?: number; ritmo?: number } = {}): (seg?: number) => void {
    const m = mesa; if (!m || callado() || !vol.efectos || m.ac.state !== 'running') return () => {};
    const { ac } = m, golpe = ac.currentTime + en; let voz: Voz | null = null, cortado = false;
    void trae(n, ac).then(b => {
      const t = golpe - (ANTES[n] ?? 0), tarde = Math.max(0, ac.currentTime - t);
      if (cortado || tarde > 0.4) return; // si aún no había llegado, ya no viene a cuento
      voz = lanza(b, m.efectos, ac, { t: Math.max(ac.currentTime, t), desde: desde + tarde, g: fuerza, ritmo });
      if (n === 'canon' || n === 'metralla') { // la música se aparta del cañonazo
        const g = m.aparta.gain; g.cancelScheduledValues(golpe); g.setTargetAtTime(0.45, golpe, 0.03); g.setTargetAtTime(1, golpe + 0.7, 0.4);
      }
    }).catch(() => {});
    return (seg = 0.25) => { cortado = true; apaga(voz, seg); };
  }
  let ultimo = 0;
  /** Una pisada cuando el pie toca el suelo. Si caminan muchos, no se amontonan. */
  function pisa(fuerza = 1): void {
    const t = performance.now(); if (t - ultimo < 85) return;
    ultimo = t; suena('paso', { fuerza, ritmo: 0.9 + Math.random() * 0.2 });
  }
  /** `va`: segundos de la pieza que ya sonaron en la intro, para seguirla sin que se note el cambio. */
  function musica(q: Musica, va = 0): void { quiere = q; cero = va ? performance.now() - va * 1000 : 0; ponte(); }
  /** El campo: brisa, río y pájaros. */
  function campo(si: boolean): void { conCampo = si; if (!si) { apaga(ambiente, 1); ambiente = null; } ponte(); }
  /** Victoria o derrota: suena una vez y calla lo demás. */
  function remate(n: 'victoria' | 'derrota'): void {
    quiere = 'nada'; ponte();
    const m = mesa; if (!m || callado() || m.ac.state !== 'running') return;
    void trae(n, m.ac).then(b => { if (quiere === 'nada') suelta = lanza(b, m.aparta, m.ac, { t: m.ac.currentTime + 0.25, g: 1.2 }); }).catch(() => {});
  }
  function ajusta(v: Partial<Volumen>): void { Object.assign(vol, v); if (!vol.mudo) despierta(); nivelar(); ponte(); }
  /** Baja lo primero que se va a oír mientras se lee la introducción. */
  function prepara(): void { if (!vol.mudo) for (const n of [...EFECTOS, 'recuerdo', CAPAS[0]] as const) if (!listos.has(n)) baja(n).catch(() => {}); }
  const mira = () => ({ quiere, estado: mesa?.ac.state, capas: capas?.voces.map(x => x && +x.v.gain.value.toFixed(2)), suelta: !!suelta, campo: !!ambiente, volumen: mesa && +mesa.musica.gain.value.toFixed(3) });
  return { suena, pisa, musica, campo, remate, ajusta, prepara, vol: vol as Readonly<Volumen>, mira };
}
