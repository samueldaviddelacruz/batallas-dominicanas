/* El mapa del país, donde se elige la batalla. No sabe nada de las reglas ni de lo que pasa al jugar. */
import { TAGS } from './datos';
import { BATALLAS, IDS_BATALLA, MAPA, enMapa, esJugable } from './misiones';
import type { Batalla, BatallaId, Jugable } from './misiones';

const RUTA = 'pruebas/arte/mapa-1/', VERSION = 1; // súbela al cambiar una imagen
const imagen = (n: string): string => `${RUTA}${n}?v=${VERSION}`;
const PUNTOS = 110;

/** Un círculo a pluma: da algo más de una vuelta, no cierra justo y aprieta más al bajar. Devuelve el trazo hasta el punto `n`. */
function pluma(): (n: number) => string {
  const fuera: string[] = [], dentro: string[] = [];
  for (let i = 0; i <= PUNTOS; i++) {
    const t = i / PUNTOS, a = -2.25 + t * Math.PI * 2 * 1.13, r = 1 - .075 * t + .018 * Math.sin(a * 3 + 1) + .008 * Math.sin(a * 7);
    const x = 135 + 118 * r * Math.cos(a), y = 90 + 74 * r * Math.sin(a) + 3 * Math.cos(a);
    const grueso = (1.5 + 2.3 * Math.max(0, Math.sin(a + .9)) + .5 * Math.sin(i * 1.7) * Math.sin(i * .6)) * Math.min(1, t * 14 + .35, (1 - t) * 9 + .12);
    const nx = Math.cos(a) * grueso, ny = Math.sin(a) * grueso;
    fuera.push(`${(x + nx).toFixed(1)} ${(y + ny).toFixed(1)}`); dentro.push(`${(x - nx).toFixed(1)} ${(y - ny).toFixed(1)}`);
  }
  return n => `M${fuera.slice(0, n + 1).join('L')}L${dentro.slice(0, n + 1).reverse().join('L')}Z`;
}

/** De la pieza apartada a su sitio, sin llegar a tocar la pieza. */
function guia({ sitio, pieza }: Batalla): string {
  if (!pieza) return '';
  const a = enMapa(sitio), b = enMapa(pieza), largo = Math.hypot(b.x - a.x, b.y - a.y), k = Math.max(0, largo - 38) / largo;
  return `<path d="M${a.x} ${a.y}Q${(a.x + b.x) / 2 + 8} ${(a.y + b.y) / 2} ${a.x + (b.x - a.x) * k} ${a.y + (b.y - a.y) * k}"/><circle cx="${a.x}" cy="${a.y}" r="5"/>`;
}

export interface PartesMapa { readonly mapa: HTMLElement; readonly hoja: HTMLElement }
export function crearMapa({ mapa, hoja }: PartesMapa, quieto: boolean, juega: (b: Jugable) => void) {
  const trazo = pluma(), botones = new Map<BatallaId, HTMLButtonElement>(), filas = new Map<BatallaId, HTMLLIElement>();
  const lista = document.createElement('ul'), detalle = document.createElement('div'), jugar = document.createElement('button');
  detalle.setAttribute('aria-live', 'polite'); jugar.className = 'main';
  let ganadas: ReadonlySet<Jugable> = new Set(), elegida: BatallaId = 'santiago', vez = 0;
  const gano = (id: BatallaId): boolean => esJugable(id) && ganadas.has(id);

  function monta(): void {
    mapa.style.backgroundImage = `url(${imagen('mapa.webp')})`;
    mapa.insertAdjacentHTML('afterbegin', `<svg class="guias" viewBox="0 0 ${MAPA.w} ${MAPA.h}" aria-hidden="true">${IDS_BATALLA.map(k => guia(BATALLAS[k])).join('')}</svg>`);
    for (const id of IDS_BATALLA) {
      const d: Batalla = BATALLAS[id], p = enMapa(d.pieza ?? d.sitio), b = document.createElement('button');
      b.className = `pieza${d.lista ? '' : ' falta'}${d.arriba ? ' arriba' : ''}`;
      b.style.cssText = `left:${p.x / MAPA.w * 100}%;top:${p.y / MAPA.h * 100}%;--ancho:${d.ancho}`;
      b.innerHTML = `<i><img src="${imagen(`pieza-${id}.png`)}" alt=""><img class="ganada" src="${imagen('bandera.png')}" alt="" hidden></i><span>${d.nombre}</span>`;
      b.onclick = () => elige(id);
      mapa.append(b); botones.set(id, b);
    }
  }
  function circula(b: HTMLElement): void {
    mapa.querySelector('.tinta')?.remove();
    b.insertAdjacentHTML('afterbegin', `<svg class="tinta" viewBox="0 0 270 180" aria-hidden="true"><path d="${trazo(quieto ? PUNTOS : 1)}"/></svg>`);
    const linea = b.querySelector('.tinta path'), esta = ++vez, t0 = performance.now();
    if (quieto || !linea) return;
    requestAnimationFrame(function paso(t) {
      if (esta !== vez) return; // ya se eligió otra
      const v = Math.min(1, Math.max(0, (t - t0) / 650));
      linea.setAttribute('d', trazo(1 + Math.round((PUNTOS - 1) * v * v * (3 - 2 * v))));
      if (v < 1) requestAnimationFrame(paso);
    });
  }
  /** La lista y el mapa son dos maneras de elegir lo mismo: cada fila mueve su pieza, y al revés. */
  function montaLista(): void {
    for (const id of IDS_BATALLA) {
      const d = BATALLAS[id], li = document.createElement('li'), b = document.createElement('button');
      b.innerHTML = `<b>${d.nombre}</b><span>${d.fecha}</span>${d.lista ? `<img class="ganada" src="${imagen('bandera.png')}" alt="Ganada" hidden>` : '<i>Muy pronto</i>'}`;
      b.onclick = () => elige(id);
      li.onpointerenter = li.onpointerleave = e => { botones.get(id)?.classList.toggle('mira', e.type === 'pointerenter' && e.pointerType === 'mouse'); };
      li.append(b); lista.append(li); filas.set(id, li);
    }
    hoja.append(lista, jugar);
  }
  function elige(id: BatallaId): void {
    elegida = id;
    const d = BATALLAS[id], b = botones.get(id);
    for (const grupo of [botones, filas]) for (const [k, e] of grupo) {
      e.classList.toggle('elegida', k === id);
      (e instanceof HTMLButtonElement ? e : e.querySelector('button'))?.setAttribute('aria-pressed', String(k === id));
    }
    if (b) circula(b);
    detalle.innerHTML = `<p>${d.texto}</p><p><i class="tag ${d.tag}">${TAGS[d.tag]}</i></p>`;
    filas.get(id)?.append(detalle);
    jugar.hidden = !esJugable(id);
    if (!esJugable(id)) return;
    jugar.textContent = gano(id) ? 'Jugar otra vez' : 'Jugar'; jugar.onclick = () => juega(id);
  }
  return {
    /** Se llama al mostrarlo. Hasta la primera vez no se baja ninguna imagen. */
    abre(g: ReadonlySet<Jugable>): void {
      if (!botones.size) { monta(); montaLista(); }
      ganadas = g;
      for (const grupo of [botones, filas]) for (const [k, e] of grupo) { const f = e.querySelector<HTMLElement>('.ganada'); if (f) f.hidden = !gano(k); }
      for (const [k, b] of botones) b.setAttribute('aria-label', `${BATALLAS[k].nombre}, ${BATALLAS[k].fecha}${gano(k) ? ', ganada' : BATALLAS[k].lista ? '' : ', muy pronto'}`);
      elige(elegida);
      (jugar.hidden ? botones.get(elegida) : jugar)?.focus({ preventScroll: true });
    },
  };
}
