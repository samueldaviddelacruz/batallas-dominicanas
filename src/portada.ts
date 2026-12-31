/* Portada: el paisaje que se mueve detrás del título. No sabe nada de las reglas ni de los menús. */
const RUTA = 'pruebas/arte/portada-1/', VERSION = 1; // súbela al cambiar una imagen
/** `rio`: dónde buscar los brillos del agua (x, y, ancho, alto). `asta`: x, pie y punta. */
const VISTAS = {
  ancha: { rio: [270, 205, 350, 95], asta: [436, 318, 168] },
  alta: { rio: [130, 333, 230, 82], asta: [92, 474, 338] },
} as const;
const W = 60, H = 40, CRUZ = 8; // el paño: 2 de alto por 3 de largo

export interface Caja { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
/** Dónde cae en pantalla un recorte de la imagen, que llena el hueco apoyada abajo y centrada. */
export function enPantalla(c: Caja, img: { width: number; height: number }, hueco: { width: number; height: number }): Caja {
  const k = Math.max(hueco.width / img.width, hueco.height / img.height);
  return { x: (hueco.width - img.width * k) / 2 + c.x * k, y: hueco.height - (img.height - c.y) * k, w: c.w * k, h: c.h * k };
}

/** `alPoner` avisa dónde quedó la bandera, para poner encima su botón. */
export function crearPortada(lienzo: HTMLCanvasElement, g: CanvasRenderingContext2D, quieto: boolean, alPoner: (bandera: Caja) => void) {
  const alta = matchMedia('(max-aspect-ratio:9/10)');
  let img: HTMLImageElement | null = null, brillos: [x: number, y: number, fase: number][] = [], t = 0, tapada = false, cual: keyof typeof VISTAS = 'ancha';
  const caja = (col: string, x: number, y: number, w: number, h: number): void => { g.fillStyle = col; g.fillRect(x, y, w, h); };

  /** Bandera de marzo de 1844: azul arriba, rojo abajo y cruz blanca (docs/bandera-1844.md). */
  function bandera(): void {
    const [x, pie, punta] = VISTAS[cual].asta;
    caja('#2b1712', x - 2, punta - 3, 4, pie - punta + 3); caja('#8a5a34', x - 1, punta - 2, 2, pie - punta + 2);
    caja('#2b1712', x - 3, punta - 8, 6, 6); caja('#d9a441', x - 2, punta - 7, 4, 4); caja('#ffe08a', x - 1, punta - 7, 2, 1);
    // El pie va clavado en un montón de tierra, con unas piedras.
    [[4, -5], [7, -4], [9, -3], [11, -2], [12, -1], [13, 0], [13, 1]].forEach(([a = 0, b = 0]) => { caja('#3a1c17', x - a - 1, pie + b, a * 2 + 2, 1); caja(b < -3 ? '#b4683c' : '#8a4a2e', x - a, pie + b, a * 2, 1); });
    for (const [a, b, w, h] of [[-12, -3, 8, 6], [4, -3, 9, 6], [-4, -1, 8, 5]] as const) {
      caja('#16121a', x + a + 1, pie + b, w - 2, h); caja('#16121a', x + a, pie + b + 1, w, h - 2);
      caja('#5d5350', x + a + 1, pie + b + 1, w - 2, h - 2); caja('#a08a6c', x + a + 1, pie + b + 1, w - 2, 1);
    }
    const onda = (i: number): number => Math.sin(i / 8 - t / 3.2) * 3.2 * Math.min(1, i / 22);
    for (let i = -1; i <= W; i++) {
      const y = punta + Math.round(onda(i)), px = x + 2 + i, luz = onda(i + 2) - onda(i - 2);
      caja('#2b1712', px, y - 1, 1, H + 2);
      if (i < 0 || i === W) continue;
      const [azul, rojo, blanco] = luz > 0.9 ? ['#3f68b8', '#dd4a42', '#fffdf2'] as const : luz < -0.9 ? ['#1c3a78', '#8f2027', '#cfc0a8'] as const : ['#28509e', '#c22f30', '#f3ead4'] as const;
      caja(blanco, px, y, 1, H);
      if (i >= (W - CRUZ) / 2 && i < (W + CRUZ) / 2) continue;
      caja(azul, px, y, 1, (H - CRUZ) / 2); caja(rojo, px, y + (H + CRUZ) / 2, 1, (H - CRUZ) / 2);
    }
    for (const a of [2, H - 5]) { caja('#2b1712', x - 3, punta + a - 1, 7, 4); caja('#e6cf9a', x - 2, punta + a, 5, 2); } // las cuerdas
  }
  function pinta(): void {
    if (!img) return;
    g.drawImage(img, 0, 0);
    if (quieto) return bandera();
    for (const [x, y, f] of brillos) {
      const n = (t + f) % 40;
      if (n < 4) caja('#fffbe6', x - 1, y, 3, 1); else if (n > 20 && n < 30) caja('#8fb9c4', x, y, 1, 1);
    }
    bandera();
    [[0, 0], [11, 6], [-12, 7], [23, 13]].forEach(([a = 0, b = 0], i) => { // los pájaros
      const x = ((t * 0.8 + a + lienzo.width * 0.1) % (lienzo.width + 60) - 30) | 0, y = lienzo.height * 0.33 + b + Math.sin(t / 14 + i) * 2 | 0, alas = (t + i * 2) % 8 < 4 ? -1 : 1;
      for (let u = -3; u <= 3; u++) caja('#5a3148', x + u, y + (Math.abs(u) > 1 ? alas : 0), 1, 1);
    });
  }
  function coloca(): void {
    if (!img) return;
    const [x, , punta] = VISTAS[cual].asta;
    alPoner(enPantalla({ x: x - 4, y: punta - 9, w: W + 10, h: H + 16 }, img, { width: lienzo.clientWidth, height: lienzo.clientHeight }));
  }
  /** Sin la imagen, queda el color de fondo: el menú sirve igual. */
  async function carga(): Promise<void> {
    const k = alta.matches ? 'alta' : 'ancha', i = new Image();
    i.src = `${RUTA}${k}.png?v=${VERSION}`;
    try { await i.decode(); } catch { return; }
    if (k !== (alta.matches ? 'alta' : 'ancha')) return; // giraron el teléfono mientras tanto
    cual = k; lienzo.width = i.width; lienzo.height = i.height; g.drawImage(i, 0, 0);
    const [x, y, w, h] = VISTAS[k].rio, d = g.getImageData(x, y, w, h).data; brillos = [];
    // Los píxeles claros del agua son los que centellean.
    for (let p = 0; p < w * h; p++) if ((d[p * 4] ?? 0) > 215 && (d[p * 4 + 1] ?? 0) > 200 && (d[p * 4 + 2] ?? 0) > 150) brillos.push([x + p % w, y + (p / w | 0), Math.random() * 40 | 0]);
    img = i; pinta(); coloca();
  }
  const reloj = quieto ? 0 : setInterval(() => { if (!document.hidden && !tapada) { t++; pinta(); } }, 100);
  const mide = new ResizeObserver(coloca); mide.observe(lienzo);
  alta.addEventListener('change', carga); void carga();
  return {
    /** Mientras la tapa la intro no se mueve. */
    tapa(si: boolean): void { tapada = si; },
    /** Al empezar a jugar ya no hace falta: se para todo. */
    cierra(): void { clearInterval(reloj); mide.disconnect(); alta.removeEventListener('change', carga); img = null; },
  };
}
