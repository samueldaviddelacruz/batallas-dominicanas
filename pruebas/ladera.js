/* Prueba visual, aparte del juego: el mismo terreno con altura en dos vistas. Mapa y reglas son inventados. */
(function () {
  'use strict';
  // La ciudad arriba, el fuerte al borde de la terraza y el cementerio en la sabana, como los describe Beras; las distancias y las casas son inventadas.
  const ALT = ['333333332211', '333333332210', '333333332110', '333333321100', '333333221100', '333333211000', '333333110000', '333332000001', '332211000012', '211110000012', '111110000011', '111110000000', '000000000000', '000000000000', '000000000000'].map(r => [...r].map(Number));
  // . hierba, r camino, w monte, t foso, ~ río, v vado
  const SUELO = ['...r..t.....', '...r..t..w..', '...r..t....w', '..rrrrrrr...', '..r.....rr..', '..r......r..', '..r......r.w', '..r....t.r..', '..rrr.ttrr..', '....rr..r..w', 'w....rrrr...', '......r..~~~', '~~~~~~v~~~~~', '~~~~~~v~~...', '.w....r.....'];
  const W = 12, H = 15, MAXH = 3, MOVER = 4;
  /* Edificios de arte/edificios-1/hacer.py: esquina norte, lados, recorte en la hoja y punto que cae en la esquina sur.
     En los huecos (fuerte y cementerio) solo se pisan el centro y la entrada, al este; "delante" es lo que tapa a quien está dentro. */
  const BOHIO = { a: 2, b: 2, img: [0, 155, 145], pie: [76, 141] };
  const EDIFICIOS = [
    { x: 0, y: 0, a: 3, b: 3, img: [312, 190, 180], pie: [96, 178] }, { x: 4, y: 1, a: 2, b: 2, img: [157, 153, 129], pie: [80, 128] }, { x: 0, y: 4, ...BOHIO }, { x: 0, y: 7, ...BOHIO },
    { x: 3, y: 4, a: 3, b: 3, img: [504, 198, 112], pie: [99, 110], delante: 704, casilla: 'F' }, { x: 1, y: 9, a: 3, b: 3, img: [904, 170, 101], pie: [84, 106], delante: 1076, casilla: 'c' },
  ];
  const edificio = new Map(); EDIFICIOS.forEach(e => { for (let y = 0; y < e.b; y++) for (let x = 0; x < e.a; x++) edificio.set((e.x + x) + ',' + (e.y + y), e); });
  const cerrado = (x, y) => { const e = edificio.get(x + ',' + y); return !!e && !(e.delante && y === e.y + 1 && x > e.x); };
  const $ = id => document.getElementById(id), cv = $('board'), g = cv.getContext('2d');
  const units = [
    { type: 'inf', side: 'dr', x: 6, y: 4, name: 'Tiradores' }, { type: 'and', side: 'dr', x: 2, y: 10, name: 'Andulleros' },
    { type: 'art', side: 'dr', x: 4, y: 5, name: 'Cañón' },
    { type: 'inf', side: 'ht', x: 8, y: 5, name: 'Infantería haitiana' }, { type: 'gren', side: 'ht', x: 9, y: 4, name: 'Granaderos haitianos' },
    { type: 'inf', side: 'ht', x: 6, y: 12, name: 'Infantería haitiana' }, { type: 'cav', side: 'ht', x: 10, y: 3, name: 'Caballería haitiana' },
  ];
  let vida = 0, corriente = 0, vista = 'diagonal', numeros = false, sel = null, reach = new Map(), tw, th, lift, ox, oy;
  const alt = (x, y) => ALT[y] && ALT[y][x] !== undefined ? ALT[y][x] : -1;
  // Lo que se ve: el foso y el río quedan por debajo del terreno, aunque para las reglas estén a la misma altura.
  const HUNDIDO = { t: 0.75, '~': 0.35, v: 0.35 }, agua = (x, y) => SUELO[y] !== undefined && (SUELO[y][x] === '~' || SUELO[y][x] === 'v');
  const nivel = (x, y) => alt(x, y) < 0 ? -9 : alt(x, y) - (vista === 'diagonal' && HUNDIDO[SUELO[y][x]] || 0);
  const at = (x, y) => units.find(u => u.x === x && u.y === y);
  const casillas = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) casillas.push({ x, y });
  const orden = () => vista === 'frente' ? casillas : [...casillas].sort((a, b) => a.x + a.y - b.x - b.y || a.x - b.x);

  /* ---------- Proyección ---------- */
  /* Cámara: z = 1 muestra todo el mapa; cx, cy = punto del mapa (0 a 1) que queda en el centro. */
  const CERCA = 76, MAXIMO = 150, AIRE = 28; // ancho de casilla al abrir en un móvil, ancho máximo y margen al arrastrar
  let z = 1, cx = 0.5, cy = 0.5, vw = 0, vh = 0, mw = 0, mh = 0, justo = 1;
  function camara() {
    const f = vista === 'frente';
    justo = f ? Math.min(vw / W, vh / (H + MAXH * 0.42 + 0.6)) : Math.min(vw / ((W + H) / 2), vh / ((W + H) / 4 + 2));
    z = Math.max(1, Math.min(z, Math.max(1, MAXIMO / justo)));
    tw = justo * z; th = f ? tw : tw / 2; lift = f ? tw * 0.42 : th * 0.75;
    const alto = MAXH * lift + (f ? th * 0.25 : th); // espacio sobre la primera fila
    mw = f ? tw * W : (W + H) * tw / 2; mh = f ? th * H + alto + th * 0.35 : (W + H) * th / 2 + alto + th * 0.5;
    const lim = (c, m, v) => { const a = (v / 2 - AIRE) / m; return m <= v ? 0.5 : Math.max(a, Math.min(1 - a, c)); };
    cx = lim(cx, mw, vw); cy = lim(cy, mh, vh);
    ox = Math.round(vw / 2 - cx * mw + (f ? 0 : H * tw / 2)); oy = Math.round(vh / 2 - cy * mh + alto);
  }
  // Acerca o aleja sin mover el punto que está bajo los dedos o el cursor.
  function zoom(n, X = vw / 2, Y = vh / 2) {
    const a = cx + (X - vw / 2) / mw, b = cy + (Y - vh / 2) / mh;
    z = n; camara(); cx = a - (X - vw / 2) / mw; cy = b - (Y - vh / 2) / mh; camara(); draw(); botonesZoom();
  }
  function mover(dx, dy) { cx -= dx / mw; cy -= dy / mh; camara(); draw(); }
  const medio = (x, y) => { const [a, , c] = cara(x, y); return [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; };
  // Lo mínimo para que la unidad y sus blancos queden a la vista.
  function mostrar(u) {
    const ps = [u, ...units.filter(e => e.side !== u.side && puedeTirar(u, e.x, e.y))].map(o => medio(o.x, o.y));
    const falta = (vs, v, m) => { const a = Math.min(...vs) - m, b = Math.max(...vs) + m; return a < 0 ? -a : b > v ? v - b : 0; };
    deslizar(falta(ps.map(q => q[0]), vw, tw * 0.6), falta(ps.map(q => q[1]), vh, tw * 0.7));
  }
  let viaje = 0;
  function deslizar(dx, dy) {
    const id = ++viaje; if (!dx && !dy) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return mover(dx, dy);
    let hecho = 0; const t0 = performance.now();
    const paso = () => {
      if (id !== viaje) return;
      const k = Math.min(1, (performance.now() - t0) / 220), e = k * (2 - k);
      mover(dx * (e - hecho), dy * (e - hecho)); hecho = e;
      if (k < 1) setTimeout(paso, 16);
    };
    paso();
  }
  // Esquinas de la cara superior: norte, este, sur, oeste (o las cuatro esquinas del cuadrado).
  function cara(x, y, h = nivel(x, y)) {
    const p = (a, b) => vista === 'frente' ? [ox + a * tw, oy + b * th - h * lift] : [ox + (a - b) * tw / 2, oy + (a + b) * th / 2 - h * lift];
    return [p(x, y), p(x + 1, y), p(x + 1, y + 1), p(x, y + 1)];
  }
  // Paredes visibles: hacia el sur y, en diagonal, también hacia el este.
  function paredes(x, y) {
    const [, b, c, d] = cara(x, y), out = [], h = nivel(x, y);
    const cae = (v, p, q, tono) => { const n = (h - v) * lift; if (n > 0) out.push({ pts: [p, q, [q[0], q[1] + n], [p[0], p[1] + n]], tono }); };
    const base = v => v === -9 ? -0.5 : v;
    cae(base(nivel(x, y + 1)), d, c, 0);
    if (vista === 'diagonal') cae(base(nivel(x + 1, y)), c, b, 1);
    return out;
  }
  function figura(x, y) {
    const [a, , c] = cara(x, y), n = vista === 'frente' ? tw * 0.94 : tw * 0.86;
    return vista === 'frente' ? [a[0] + (tw - n) / 2, a[1] - tw * 0.06, n] : [a[0] - n / 2, (a[1] + c[1]) / 2 - n * 0.84, n];
  }
  /* Imágenes de prueba para el andullero: se eligen en la página y no salen del navegador. */
  const pruebas = []; let cual = 0;
  // Ocho vistas del andullero hechas con PixelLab. Todas comparten recorte, para que no salte al girar.
  const VISTAS = ['south', 'south-east', 'east', 'north-east', 'north', 'north-west', 'west', 'south-west'], girado = {}, infante = {}, granadero = {}, tirador = {}; // infante: línea haitiana; tirador: línea dominicana
  function traer(archivo, lista, n = 4) {
    const i = new Image();
    i.onload = () => { lista(i); draw(); };
    i.onerror = () => { if (n) setTimeout(traer, 400, archivo, lista, n - 1); };
    i.src = `arte/${archivo}?v=22${n < 4 ? '&otra=' + n : ''}`;
  }
  [['andullero-1', girado], ['infante-1', infante], ['granadero-1', granadero], ['tirador-1', tirador]].forEach(([carpeta, vistas]) => traer(carpeta + '/tira.png', i => VISTAS.forEach((v, k) => { vistas[v] = { img: i, borde: [k * 64, 2, 64, 60] }; })));
  /* Movimiento: cuadros de 84 px. Cada grupo de 4 filas va en orden sureste, suroeste, noroeste, noreste.
     Andullero: 0 caminar, 4 machetazo, 8 caída, 12 victoria (solo sureste). Infante: 0 caminar, 4 disparo, 8 caída, 12 victoria (solo suroeste). Tirador: igual, con la victoria al sureste. Granadero: como el infante.
     Cañón: cuadros de 176 x 136 px, 0 caminar, 4 disparo (23 cuadros), 8 caída, 12 victoria (sureste), 13 y 14 humo y Toño ante la boca, hacia el sureste y el suroeste, 15 final corto si hay alguien delante (su humo, 5 columnas después). Sale de arte/canon-1/mover.py.
     Caballería: cuadros de 85 px, 0 trote, 4 sablazo, 8 caída, 12 victoria (suroeste), 13 galope. Sale de arte/caballeria-1/mover.py. */
  const hojas = {}; let ocupado = false;
  traer('andullero-1/moviendo.png', i => { hojas.and = i; }); traer('infante-1/moviendo.png', i => { hojas.inf = i; }); traer('tirador-1/moviendo.png', i => { hojas.tir = i; }); traer('granadero-1/moviendo.png', i => { hojas.gren = i; }); traer('canon-1/moviendo.png', i => { hojas.art = i; }); traer('caballeria-1/moviendo.png', i => { hojas.cav = i; });
  /* Reposo: 8 cuadros por lado, de arte/reposo.py. Cada hombre respira a su ritmo; el caballo mueve la cola, vuelve y descansa. Solo en diagonal. */
  const reposo = {}; Object.entries({ and: 'andullero', inf: 'infante', tir: 'tirador', gren: 'granadero', art: 'canon', cav: 'caballeria' }).forEach(([c, n]) => traer(n + '-1/reposo.png', i => { reposo[c] = i; }));
  function respira(u) {
    if (quieto()) return 0;
    const i = units.indexOf(u), t = vida + i * 1130;
    if (u.type !== 'cav') return Math.floor(t / (300 + i % 3 * 40)) % 8;
    const k = Math.floor(t / 170) % 24; return k < 8 ? k : k < 15 ? 14 - k : 0;
  }
  /* Campo: suelo.png y plantas.png salen de arte/campo-1/hacer.py. Solo se usan en diagonal. */
  traer('campo-1/suelo.png', i => { hojas.suelo = i; }); traer('campo-1/plantas.png', i => { hojas.plantas = i; }); traer('agua-1/agua.png', i => { hojas.agua = i; }); traer('edificios-1/edificios.png', i => { hojas.edificios = i; });
  const PLANTAS = { palma: [0, 83, 41], arbol: [85, 92, 45], arbusto: [179, 48, 24], hierba: [229, 37, 18] }; // izquierda, ancho y eje; 124 px de alto, pie en el 118
  const campo = () => vista === 'diagonal' && hojas.suelo && hojas.plantas && hojas.agua;
  const escala = alto => { const r = window.devicePixelRatio || 1, e = tw * r / alto; return (e >= 1 ? Math.round(e) : e) / r; };
  const clase = u => u.type === 'inf' && u.side === 'dr' ? 'tir' : u.type;
  const cuadro = (u, fila, col) => u.type === 'art' ? { img: hojas.art, borde: [col * 176, fila * 136, 176, 136], alto: 60, sobra: 38 } : u.type === 'cav' ? { img: hojas.cav, borde: [col * 85, fila * 85, 85, 85], alto: 60, sobra: 5 } : ({ img: hojas[clase(u)], borde: [col * 84, fila * 84, 84, 84], alto: 60, sobra: 12 });
  const GOLPE = [70, 80, 80, 90, 130, 80, 130, 100, 80], TIRO = [100, 120, 160, 160, 120, 120, 120, 120, 100], CANONAZO = [120, 90, 110, 160, 150, 90, 100, 130, 150, 130, 130, 120, 160, 80, 220, 110, 160, 220, 110, 130, 140, 140, 160], CAIDA = [80, 110, 120, 120, 120, 130, 120, 100, 1400], GRITO = [100, 80, 90, 110, 220, 120, 110, 120, 260];
  const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const espera = ms => new Promise(ok => setTimeout(ok, ms));
  // En diagonal, avanzar en x es bajar a la derecha; de frente, es ir al este.
  // Cañón con sus dos artilleros: 8 vistas de 124 x 104 px. El centro de la casilla está a 78 px de alto.
  const canon = {}; traer('canon-1/tira.png', i => VISTAS.forEach((v, k) => { canon[v] = { img: i, borde: [k * 124, 0, 124, 104], alto: 60, sobra: 20 }; }));
  // Dragón haitiano: 8 vistas de 85 px. VUELTA: cuántos cuadros tiene el trote y el galope hacia cada lado.
  const VUELTA = { trote: [6, 8, 8, 8], galope: [6, 6, 7, 7] };
  const dragon = {}; traer('caballeria-1/tira.png', i => VISTAS.forEach((v, k) => { dragon[v] = { img: i, borde: [k * 85, 0, 85, 85], alto: 60, sobra: 5 }; }));
  const lado = u => { const [dx, dy] = u.d || [1, 0]; return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3); };
  // Cuánto se aparta la unidad del centro de su casilla mientras camina o recibe un golpe.
  function aparte(u) {
    if (u.sale) return [u.sale * tw / 2, u.sale * th / 2]; // huye fuera del mapa, hacia el este
    if (!u.paso) return [u.sacude || 0, 0];
    const { de, a, k, z } = u.paso, piso = o => { const [x, y] = medio(o.x, o.y); return [x, y + nivel(o.x, o.y) * lift]; }, [p, q] = [de, a].map(piso), m = medio(u.x, u.y);
    return [p[0] + (q[0] - p[0]) * k - m[0], p[1] + (q[1] - p[1]) * k - z * lift - m[1]];
  }
  /* Cambiar de altura. Cada tramo: [ms, avance al empezar y al terminar, qué hace]. El borde entre las dos casillas está en 0,5. */
  const SUBIR = [[130, 0, 0.3, 'anda'], [110, 0.3, 0.3, 'toma'], [230, 0.3, 0.66, 'salta'], [140, 0.66, 0.66, 'cae'], [140, 0.66, 1, 'anda']];
  const BAJAR = [[175, 0, 0.42, 'anda'], [80, 0.42, 0.42, 'toma'], [210, 0.42, 0.72, 'salta'], [180, 0.72, 0.72, 'cae'], [120, 0.72, 1, 'anda']];
  const AIRE_COL = { and: [4, 6, 0, 4], inf: [4, 7, 7, 4], tir: [6, 4, 2, 0], gren: [3, 0, 3, 3], cav: [2, 4, 5, 6] }; // el cuadro de caminar con las piernas más abiertas, según el lado
  // Dónde va la unidad a los "ms" de empezar el paso: avance k, altura z, píxeles que se agacha y si está en el aire.
  function momento(u, de, a, ms) {
    if (u.type === 'cav') ms *= u.huye ? 2.1 : 1.4; // a caballo se va más rápido
    const h0 = nivel(de.x, de.y), h1 = nivel(a.x, a.y), sube = h1 - h0;
    if (!sube) { const k = Math.min(1, ms / 420); return { k, z: h0, baja: 0, que: 'anda', fin: k === 1 }; }
    if (u.type === 'art' || Math.abs(sube) < 0.7) { const k = Math.min(1, ms / (u.type === 'art' ? 700 : 480)), e = Math.max(0, Math.min(1, (k - 0.25) / 0.5)); return { k, z: h0 + sube * e * e * (3 - 2 * e), baja: 0, que: 'anda', fin: k === 1 }; } // el cañón rueda, no salta; al río se entra andando
    for (const [dura, k0, k1, que] of sube > 0 ? SUBIR : BAJAR) {
      if (ms >= dura) { ms -= dura; continue; }
      const t = ms / dura, aire = que === 'salta';
      // Al subir pasa primero por encima del borde y después avanza; al bajar se deja caer.
      const z = aire ? (sube > 0 ? h0 + sube * (3.85 * t - 2.85 * t * t) : h0 - sube * (0.6 * t - 1.6 * t * t)) : k0 < 0.5 ? h0 : h1;
      const baja = que === 'toma' ? (sube > 0 ? 6 : 3) * Math.sin(Math.PI / 2 * t) : que === 'cae' ? (sube > 0 ? 4 : 7) * Math.sin(Math.PI * (0.2 + 0.8 * t)) : 0;
      return { k: k0 + (k1 - k0) * (aire && sube > 0 ? t ** 1.5 : t), z, baja: Math.round(baja), que, fin: false };
    }
    return { k: 1, z: h1, baja: 0, que: 'anda', fin: true };
  }
  function mirando(u) {
    const a = lado(u);
    if (u.cuadro && hojas[clase(u)]) return cuadro(u, ...u.cuadro);
    if (reposo[clase(u)] && vista !== 'frente') return { ...cuadro(u, a, respira(u)), img: reposo[clase(u)] };
    if (u.type === 'gren' && hojas.gren && vista !== 'frente') return cuadro(u, 8 + a, 0); // de pie, con sitio para el pompón
    return (u.type === 'and' ? girado : u.type === 'art' ? canon : u.type === 'cav' ? dragon : u.side === 'dr' ? tirador : u.type === 'gren' ? granadero : infante)[(vista === 'frente' ? ['east', 'south', 'west', 'north'] : ['south-east', 'south-west', 'north-west', 'north-east'])[a]];
  }
  const imagen = u => u.type === 'and' ? pruebas[cual] || mirando(u) : mirando(u);
  // Los haitianos miran al dominicano más cercano.
  function encarar() {
    const lejos = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    units.filter(u => u.side === 'ht').forEach(e => { const c = units.filter(u => u.side === 'dr').sort((a, b) => lejos(a, e) - lejos(b, e))[0]; e.d = [c.x - e.x, c.y - e.y]; });
  }
  // Dónde se dibuja una unidad. La imagen se recorta a lo visible, apoya los pies en la casilla y usa píxeles enteros.
  function caja(u) {
    const f = imagen(u), [ax, ay] = aparte(u); if (!f) { const [x, y, n] = figura(u.x, u.y); return [x + ax, y + ay, n, n]; }
    const [, , w, h] = f.borde, s = escala(f.alto || h);
    const [px, py] = medio(u.x, u.y);
    return [Math.round(px + ax - w * s / 2), Math.round(py + ay + th * 0.18 - (h - (f.sobra || 0)) * s), w * s, h * s];
  }
  // Lo que ocupa el cuerpo dentro de su imagen: izquierda, arriba, derecha y abajo. El resto es aire y no debe tapar al vecino.
  function silueta(u) {
    const [x, y, n, alto] = caja(u), f = imagen(u); if (!f || pruebas.includes(f)) return [x + n * 0.1, y, x + n * 0.9, y + alto];
    const s = alto / f.borde[3], [m, sube, baja] = { art: [28, 84, 20], cav: [20, 80, 5] }[u.type] || [15, 60, 0], pie = y + alto - (f.sobra || 0) * s;
    return [x + n / 2 - m * s, pie - sube * s, x + n / 2 + m * s, pie + baja * s];
  }
  async function cargar(archivos) {
    const avisos = [], antes = pruebas.length;
    for (const a of archivos) {
      try {
        const img = await createImageBitmap(a), c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
        const k = c.getContext('2d'); k.drawImage(img, 0, 0);
        const d = k.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
        for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        if (x1 < 0) { avisos.push(`${a.name}: está vacía.`); continue; }
        const esquinas = [0, c.width - 1, (c.height - 1) * c.width, c.width * c.height - 1];
        if (esquinas.every(i => d[i * 4 + 3] > 20)) avisos.push(`${a.name}: tiene fondo. Pídela con fondo transparente.`);
        pruebas.push({ img, borde: [x0, y0, x1 - x0 + 1, y1 - y0 + 1], name: a.name });
      } catch (_) { avisos.push(`${a.name}: no se pudo abrir.`); }
    }
    if (pruebas.length > antes) cual = antes;
    verPrueba(avisos);
  }
  function verPrueba(avisos = []) {
    const f = pruebas[cual], u = units.find(o => o.type === 'and');
    $('otra').hidden = pruebas.length < 2; $('otra').textContent = `Siguiente (${cual + 1} de ${pruebas.length})`;
    draw(); if (f) mostrar(u);
    const lineas = f ? [`Andullero: ${f.name}`, `Figura de ${f.borde[2]} × ${f.borde[3]} píxeles.`] : [];
    $('info').replaceChildren(...[...lineas, ...avisos].map((t, i) => { const p = document.createElement('p'); p.textContent = t; if (!i && f) p.style.fontWeight = 700; if (i >= lineas.length) p.className = 'peligro'; return p; }));
  }
  const traza = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };

  /* ---------- Reglas mínimas, solo para probar ---------- */
  // El andullero pelea a machete: solo alcanza la casilla de al lado, y no a través de un barranco.
  const cuerpo = u => u.type === 'and' || u.type === 'cav'; // machete o sable
  const puedeTirar = (u, x, y) => cuerpo(u) ? Math.abs(u.x - x) + Math.abs(u.y - y) === 1 && Math.abs(alt(u.x, u.y) - alt(x, y)) <= 1 : Math.abs(u.x - x) + Math.abs(u.y - y) <= (u.type === 'art' ? 3 : 2) + (alt(u.x, u.y) - alt(x, y) >= 2 ? 1 : 0);
  const desde = new Map(); // de qué casilla se llega a cada una
  function alcanzables(u, pasos = u.type === 'cav' ? 6 : MOVER) {
    desde.clear();
    const m = new Map([[u.x + ',' + u.y, 0]]), q = [[u.x, u.y]];
    while (q.length) {
      const [x, y] = q.shift(), c = m.get(x + ',' + y);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        const a = x + dx, b = y + dy, sube = alt(a, b) - alt(x, y), k = a + ',' + b;
        if (alt(a, b) < 0 || Math.abs(sube) > 1 || at(a, b) || cerrado(a, b) || u.type === 'art' && SUELO[b][a] === '~') return; // el cañón solo cruza por el vado
        const n = c + 1 + Math.max(0, sube) + ({ w: 1, v: 1, '~': 2 }[SUELO[b][a]] || 0);
        if (n <= pasos && n < (m.has(k) ? m.get(k) : 99)) { m.set(k, n); desde.set(k, { x, y }); q.push([a, b]); }
      });
    }
    m.delete(u.x + ',' + u.y);
    return m;
  }

  const andando = (u, k) => u.type === 'cav' ? [(u.huye ? 13 : 0) + lado(u), Math.floor(k * (u.huye ? 4 : 5)) % VUELTA[u.huye ? 'galope' : 'trote'][lado(u)]] : [lado(u), Math.floor(k * 6) % 8];
  async function caminar(u, t) { // quien llama libera el tablero
    const ruta = []; for (let c = { x: t.x, y: t.y }; c.x !== u.x || c.y !== u.y; c = desde.get(c.x + ',' + c.y)) ruta.unshift(c);
    ocupado = true; reach = new Map(); const sitio = c => orden().findIndex(o => o.x === c.x && o.y === c.y);
    let de = { x: u.x, y: u.y }, hechas = 0;
    for (const a of ruta) {
      u.d = [a.x - de.x, a.y - de.y];
      const [atras, delante] = sitio(de) < sitio(a) ? [de, a] : [a, de];
      for (let ini = performance.now(), fin = quieto(); !fin;) {
        const m = momento(u, de, a, performance.now() - ini); fin = m.fin;
        // Se dibuja con la casilla de delante, para que el suelo no le tape los pies, salvo si esa es más alta y la unidad sigue abajo.
        const c = m.z < nivel(delante.x, delante.y) - 0.01 ? atras : delante;
        u.x = c.x; u.y = c.y; u.paso = { de, a, ...m };
        // Las piernas avanzan con la distancia, no con el reloj: si se detiene en el borde, dejan de caminar.
        u.cuadro = m.que === 'anda' ? andando(u, hechas + m.k) : m.que === 'salta' ? [lado(u), (AIRE_COL[clase(u)] || [0, 0, 0, 0])[lado(u)]] : [8 + lado(u), 0];
        draw(); await espera(16);
      }
      u.x = a.x; u.y = a.y; de = a; hechas++;
    }
    u.paso = u.cuadro = null; encarar();
  }
  // Pasa los cuadros de una fila. Al llegar al cuadro "toca", avisa: ahí llega el golpe o la bala.
  async function pasar(u, fila, tiempos, toca = 8, aviso = () => {}, desde0 = 0) {
    if (quieto()) { u.cuadro = [fila, toca]; aviso(); draw(); await espera(700); } else for (let i = desde0; i < tiempos.length; i++) {
      u.cuadro = [fila, i]; if (i === toca) aviso(); draw(); await espera(tiempos[i]);
    }
    u.cuadro = null;
  }
  // Recibir un golpe: el tambaleo con que empieza la caída, y vuelve a pararse.
  async function herir(u) {
    const mas = u.type === 'and' && lado(u) === 1 ? 1 : 0, empuje = [0, 0, 5, -4, 2, 0], ms = [90, 120, 90, 90, 120, 90];
    for (const [i, c] of (quieto() ? [2] : [1, 2, 2, 2, 2, 1]).entries()) { u.cuadro = [8 + lado(u), c + mas]; u.sacude = quieto() || u.type === 'art' ? 0 : empuje[i] * tw / 76; draw(); await espera(quieto() ? 500 : ms[i]); }
    u.cuadro = null; u.sacude = 0; draw();
  }
  // En esta prueba, quien cae vuelve a levantarse.
  const caer = u => pasar(u, 8 + lado(u), CAIDA);
  async function machetazo(u, e) { // el primer golpe hiere, el segundo tumba
    if (e) { u.d = [e.x - u.x, e.y - u.y]; e.d = [-u.d[0], -u.d[1]]; }
    let cae; await pasar(u, 4 + lado(u), GOLPE, u.type === 'cav' ? [3, 4, 4, 4][lado(u)] : lado(u) === 2 ? 3 : 5, () => { if (e) { e.herido = !e.herido; cae = e.herido ? herir(e) : caer(e); } }); await cae;
  }
  const FOGONAZO = { inf: [5, 5, 3, 3], tir: [5, 5, 3, 3], gren: [4, 5, 3, 3], art: [5, 5, 5, 5] }; // cuadro en que sale el tiro, según el lado
  async function disparo(u, e, efecto = () => {}) {
    if (e) { u.d = [e.x - u.x, e.y - u.y]; mostrar(u); }
    // Con alguien en la casilla de delante, Toño no sale a limpiar el cañón.
    const [ax, ay] = [[1, 0], [0, 1], [-1, 0], [0, -1]][lado(u)], cerca = u.type === 'art' && at(u.x + ax, u.y + ay);
    let golpe, huida = []; await pasar(u, 4 + lado(u), u.type === 'art' ? CANONAZO.slice(0, cerca ? 9 : 23) : TIRO, FOGONAZO[clase(u)][lado(u)], () => { golpe = Promise.resolve(efecto()); if (u.type === 'art') huida = units.filter(o => o.type === 'cav').map(o => golpe.then(() => huir(o))); });
    if (cerca && !quieto()) await pasar(u, 15 + lado(u), [140, 130, 130, 130, 160]);
    await golpe; await Promise.all(huida);
  }
  /* La caballería huye al oír el cañón, como en la batalla. Sale por el este; en esta prueba vuelve después a su sitio. */
  async function huir(c) {
    const antes = { x: c.x, y: c.y }; c.huye = true; c.herido = false;
    const salidas = [...alcanzables(c, 99)].map(([k, n]) => { const [x, y] = k.split(',').map(Number); return { x, y, n }; }).filter(o => o.x === W - 1).sort((a, b) => a.n - b.n);
    mostrar({ ...c, ...(c.x === W - 1 ? {} : salidas[0]) }); await espera(quieto() ? 0 : 320); // la cámara llega antes que él
    if (!quieto()) {
      if (c.x !== W - 1 && salidas[0]) await caminar(c, salidas[0]);
      c.d = [1, 0];
      for (let k = 0, t0 = performance.now(); k < 1.6; k = (performance.now() - t0) / 200) { c.sale = k; c.cuadro = andando(c, k); draw(); await espera(16); }
    }
    c.sale = 0; c.cuadro = null; c.huye = false; c.fuera = true; c.x = c.y = -99; draw(); await espera(1500);
    Object.assign(c, antes, { fuera: false }); encarar(); draw();
  }
  const atacar = (u, e) => cuerpo(u) ? machetazo(u, e) : disparo(u, e, () => { if (e) { e.herido = !e.herido; return e.herido ? herir(e) : caer(e); } });
  async function victoria(u, veces = 3) { u.d = u.side === 'dr' ? [1, 0] : [0, 1]; for (let i = 0; i < veces; i++) { await pasar(u, 12, GRITO, 4, undefined, i ? (u.type === 'art' ? 4 : 3) : 0); if (quieto()) break; } }
  function enemigoCerca(u) {
    const lejos = c => Math.abs(c.x - u.x) + Math.abs(c.y - u.y);
    return units.filter(o => o.side !== u.side).sort((a, b) => lejos(a) - lejos(b))[0];
  }
  // Cae la unidad y el enemigo más cercano lo celebra.
  async function derrota(u) { await pasar(u, 8 + lado(u), CAIDA.slice(0, 8)); u.cuadro = [8 + lado(u), 8]; const e = enemigoCerca(u); mostrar(e); await victoria(e, 2); encarar(); }
  // El haitiano más cercano avanza hasta tener tiro, sin pegarse, y dispara. Si el elegido es haitiano, actúa él.
  async function turnoEnemigo(o) {
    const cerca = enemigoCerca(o), [e, u] = o.side === 'ht' ? [o, cerca] : [cerca, o], lejos = c => Math.abs(c.x - u.x) + Math.abs(c.y - u.y);
    mostrar(e); await espera(quieto() ? 0 : 260);
    if (!puedeTirar(e, u.x, u.y)) {
      const pasos = [...alcanzables(e)].map(([k, n]) => { const [x, y] = k.split(',').map(Number), c = { ...e, x, y }; return { x, y, n, tiro: puedeTirar(c, u.x, u.y) && (cuerpo(e) || lejos(c) > 1), d: lejos(c) }; });
      const a = pasos.sort((p, q) => q.tiro - p.tiro || (p.tiro ? p.n - q.n : p.d - q.d || p.n - q.n))[0];
      if (a) await caminar(e, a);
    }
    if (!puedeTirar(e, u.x, u.y)) return;
    if (e.type === 'cav') return machetazo(e, u);
    await disparo(e, u, () => herir(u));
  }
  // Una acción a la vez. Al terminar se recalcula lo que puede hacer la unidad elegida.
  async function hacer(accion, u) {
    if (ocupado) return;
    ocupado = true; sel = units.indexOf(u) + 1; reach = new Map(); mostrar(u); draw();
    try { await accion(); } finally { units.forEach(o => { o.cuadro = o.paso = null; o.sacude = o.sale = 0; }); ocupado = false; elegir(u); }
  }

  /* ---------- Dibujo ---------- */
  function arbol(x, y) {
    const [a, , c] = cara(x, y), cx = vista === 'frente' ? a[0] + tw / 2 : a[0], cy = (a[1] + c[1]) / 2, p = tw / 16;
    const r = (col, m, n, w, h) => { g.fillStyle = col; g.fillRect(cx + m * p, cy + n * p, w * p, h * p); };
    [[-5, -1], [1, 2]].forEach(([m, n]) => { r('rgba(0,0,0,.25)', m - 1, n + 1, 7, 1.5); r('#5a3a20', m + 2, n - 3, 1.5, 5); r('#2f6334', m - 1, n - 9, 7, 6); r('#478546', m, n - 10, 4, 3); });
  }
  /* Suelo y plantas dibujados, en píxeles del mismo tamaño que las figuras. */
  function piso(x, y, pts) {
    const ch = SUELO[y][x], f = Math.floor(corriente);
    if (HUNDIDO[ch]) {
      const s = tw / 64, pon = (a, b) => g.drawImage(hojas.agua, a * 64, b * 32, 64, 32, pts[3][0], pts[0][1], 64 * s, 32 * s);
      traza(pts); g.fillStyle = ch === 't' ? '#805b39' : '#447870'; g.fill();
      if (ch === 't') return pon((x + y) % 4, 4);
      pon(f, x % 2 + 2 * (y % 2)); if (ch === 'v') pon(4 + y % 4, 4);
      // Espuma donde el agua toca la orilla de atrás.
      const [a, b, , d] = pts; g.strokeStyle = 'rgba(208,224,204,.75)'; g.lineWidth = 2 * s;
      [[0, -1, a, b], [-1, 0, a, d]].forEach(([p, q, m, n]) => { if (SUELO[y + q] && SUELO[y + q][x + p] && !agua(x + p, y + q)) { g.beginPath(); g.moveTo(m[0], m[1] + s); g.lineTo(n[0], n[1] + s); g.stroke(); } });
      return;
    }
    const s = tw / 64, pasto = (a, b) => SUELO[b] && SUELO[b][a] && !'rv'.includes(SUELO[b][a]), camino = SUELO[y][x] === 'r';
    traza(pts); g.fillStyle = camino ? '#c2a066' : '#86a84a'; g.fill();
    const col = camino ? [[0, -1], [1, 0], [0, 1], [-1, 0]].reduce((n, [a, b], i) => n + (pasto(x + a, y + b) ? 1 << i : 0), 0) : x % 4 + 4 * ((x * 7 + y * 3) % 4);
    g.drawImage(hojas.suelo, col * 64, (camino ? 4 : 0) * 32 + (camino ? (x + y * 3) % 4 : y % 4) * 32, 64, 32, pts[3][0], pts[0][1], 64 * s, 32 * s);
  }
  function pared(x, y, w) {
    const s = tw / 64, col = ('.w'.includes(SUELO[y][x]) ? 0 : 8) + (x * 3 + y * 5) % 8;
    g.save(); traza(w.pts); g.clip(); g.drawImage(hojas.suelo, col * 32, 256 + w.tono * 104, 32, 104, w.pts[0][0], Math.min(w.pts[0][1], w.pts[1][1]), 32 * s, 104 * s); g.restore();
  }
  /* Viento: la planta se ladea entera, más cuanto más alto, en pasos de un píxel de la pantalla y no del dibujo: así se mece sin saltos.
     Pie (de ahí para abajo no se mueve), cima, cuánto se ladea la copa en píxeles del dibujo y cuánto tarda en ir y volver. */
  const VIENTO = { palma: [100, 4, 2.4, 4200], arbol: [88, 20, 1.8, 4800], arbusto: [113, 79, 1.5, 3400], hierba: [113, 76, 2.4, 3000] };
  function planta(cual, X, Y, tenue, x, y) {
    const [a, w, eje] = PLANTAS[cual], s = escala(60), r = window.devicePixelRatio || 1, px = n => Math.round(n * r) / r;
    const [pie, cima, ladeo, dura] = VIENTO[cual], t = vida / dura * 2 * Math.PI - x * 0.8 - y * 0.3, soplo = quieto() ? 0 : ladeo * (0.25 + 0.55 * Math.sin(t) + 0.2 * Math.sin(t * 1.7 + x));
    const izq = px(X - eje * s), arriba = Y - 118 * s, corre = fila => px(soplo * Math.max(0, (pie - fila) / (pie - cima)) ** 1.5 * s);
    if (tenue) g.globalAlpha = 0.38;
    // Las filas que se corren lo mismo van juntas, en una sola franja.
    for (let i = 0, j; i < 124; i = j) {
      const d = corre(i); for (j = i + 1; j < 124 && corre(j) === d;) j++;
      const y0 = px(arriba + i * s), y1 = px(arriba + j * s); if (y1 > y0) g.drawImage(hojas.plantas, a, i, w, j - i, izq + d, y0, w * s, y1 - y0);
    }
    g.globalAlpha = 1;
  }
  const bosque = casillas.filter(c => SUELO[c.y][c.x] === 'w');
  // El árbol se ve tenue si taparía a una unidad o una casilla a la que se puede ir.
  function tapa(x, y, cual, X, Y) {
    const [, w, eje] = PLANTAS[cual], s = escala(60), bajo = cual === 'arbusto' || cual === 'hierba', a = X - (eje - 8) * s, b = X + (w - eje - 8) * s, c = Y - (bajo ? 34 : 112) * s, d = Y - (bajo ? 2 : 14) * s;
    const pisa = (l, t, r, m) => l < b && r > a && t < d && m > c;
    if (units.some(u => u.x + u.y < x + y && pisa(...silueta(u)))) return true;
    return [...reach.keys()].some(k => { const [p, q] = k.split(',').map(Number), [l, t] = medio(p, q); return p + q < x + y && pisa(l, t, l, t); });
  }
  function plantas(x, y) {
    const [X, Y] = medio(x, y), k = bosque.findIndex(c => c.x === x && c.y === y);
    if (k >= 0) {
      const cual = k % 2 ? 'arbol' : 'palma', ty = Y - th * 0.12, tx = X + tw * 0.06, pon = (p, a, b) => planta(p, a, b, tapa(x, y, p, a, b), x, y);
      pon(cual, tx, ty); pon('arbusto', X - tw * 0.2, Y + th * 0.1);
    } else if (SUELO[y][x] === '.' && (x * 5 + y * 11) % 17 === 3) planta('hierba', X + tw * 0.18, Y - th * 0.02, tapa(x, y, 'hierba', X + tw * 0.18, Y - th * 0.02), x, y);
  }
  // Con la esquina sur de su terreno en su sitio. "franja" limita el dibujo a unas columnas.
  function construir(e, desde, franja) {
    const s = tw / 64, r = window.devicePixelRatio || 1, [, , [X, Y]] = cara(e.x + e.a - 1, e.y + e.b - 1), [, w, h] = e.img, px = n => Math.round(n * r) / r;
    g.save(); if (franja) { const [p, q] = franja.map(px); g.beginPath(); g.rect(p, 0, q - p, vh); g.clip(); }
    if (!e.delante && detras(e)) g.globalAlpha = 0.45;
    g.drawImage(hojas.edificios, desde, 0, w, h, px(X - e.pie[0] * s), px(Y - e.pie[1] * s), w * s, h * s); g.restore();
  }
  // Una casa se ve tenue si taparía a una unidad o una casilla a la que se puede ir.
  function detras(e) {
    const s = tw / 64, [, , [X, Y]] = cara(e.x + e.a - 1, e.y + e.b - 1), l = X - (e.pie[0] - 12) * s, d = l + (e.img[1] - 24) * s, t = Y - (e.pie[1] - 12) * s;
    const cubre = (x, y) => { const [p, q] = medio(x, y); return x < e.x + e.a && y < e.y + e.b && p > l && p < d && q > t; };
    return units.some(u => !u.fuera && cubre(u.x, u.y)) || [...reach.keys()].some(k => cubre(...k.split(',').map(Number)));
  }
  // Una casa se dibuja por franjas, cada una con la casilla que tiene debajo, para que las unidades de al lado queden bien delante o detrás.
  function casa(e, x, y) {
    const X = cara(x, y)[0][0], x1 = e.x + e.a - 1, y1 = e.y + e.b - 1;
    if (y === y1) construir(e, e.img[0], [x === e.x ? X - tw * 2 : X - tw / 2, X]);
    if (x === x1) construir(e, e.img[0], [X, y === e.y ? X + tw * 2 : X + tw / 2]);
  }
  function texto(t, x, y, n, col) {
    g.font = `700 ${n}px "Avenir Next","Segoe UI",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 3; g.strokeStyle = 'rgba(20,28,24,.9)'; g.strokeText(t, x, y); g.fillStyle = col; g.fillText(t, x, y);
  }
  // Cuánto de la figura queda bajo el agua, en píxeles de la figura. Entra y sale poco a poco.
  function mojado(u) {
    if (vista !== 'diagonal' || u.sale) return 0;
    const de = c => ({ '~': 15, v: 7 })[(SUELO[c.y] || '')[c.x]] || 0;
    if (!u.paso) return de(u);
    const k = Math.max(0, Math.min(1, (u.paso.k - 0.3) / 0.4)); return Math.round(de(u.paso.de) * (1 - k) + de(u.paso.a) * k);
  }
  function unidad(u) {
    if (u.fuera) return;
    const f = imagen(u), [x, y, n, alto] = caja(u), baja = u.paso ? u.paso.baja : 0;
    if (!f) { const m = baja * n / 60; return g.drawImage(window.sprite(u.type, u.side), x, y + m, n, n - m); }
    const [a, b, w, h] = f.borde, s = alto / h, hondo = mojado(u);
    if (hondo) { const v = h - (f.sobra || 0) - hondo; return g.drawImage(f.img, a, b, w, v, x, y + hondo * s, n, v * s); }
    if (!baja) return g.drawImage(f.img, a, b, w, h, x, y, n, alto);
    // Agacharse: el cuerpo baja unos píxeles sobre las piernas y los pies no se mueven.
    const muslo = h - (f.sobra || 0) - 20, hy = Math.round(muslo * s), by = Math.round(baja * s);
    g.drawImage(f.img, a, b + muslo, w, h - muslo, x, y + hy, n, alto - hy);
    g.drawImage(f.img, a, b, w, muslo + 1, x, y + by, n, (muslo + 1) * s);
  }
  // En el agua, en vez de sombra, ondas alrededor de las piernas.
  function ondas(u) {
    const [X0, Y0] = medio(u.x, u.y), [ax, ay] = aparte(u), s = escala(60), m = (u.type === 'cav' ? 22 : u.type === 'art' ? 40 : 13) + Math.floor(corriente / 4) % 2, X = Math.round(X0 + ax), Y = Math.round(Y0 + ay + th * 0.18);
    g.fillStyle = 'rgba(208,224,204,.85)';
    for (const [dx, dy, n] of [[-m, 0, 4], [m - 4, 0, 4], [-m + 3, 2, 6], [m - 9, 2, 6], [-m + 9, 3, 2 * m - 18]]) g.fillRect(X + dx * s, Y + dy * s, n * s, s);
  }
  // Sombra a los pies. En un salto se queda en el suelo: así se nota que la unidad está en el aire.
  function sombra(u) {
    if (!imagen(u) || u.sale || pruebas[cual] && u.type === 'and') return;
    let [X, Y] = medio(u.x, u.y);
    if (u.paso) {
      const { de, a, k, z } = u.paso, suelo = k < 0.5 ? de : a, h = nivel(suelo.x, suelo.y);
      if (h < nivel(u.x, u.y)) return; // el suelo que pisa queda detrás de la loma
      const [ax, ay] = aparte(u); X += ax; Y += ay + (z - h) * lift;
    } else X += u.sacude || 0;
    const s = escala(60); Y += th * 0.18 - 4 * s; g.fillStyle = 'rgba(20,30,16,.30)';
    const f = u.type === 'cav' ? [9, 14, 17, 19, 20, 20, 19, 17, 14, 9] : [6, 9, 11, 11, 9, 6]; if (u.type === 'cav') Y -= 5 * s; // el caballo hace más sombra
    f.forEach((m, i) => g.fillRect(Math.round(X - m * s), Math.round(Y) + i * s, 2 * m * s, s));
  }
  function draw() {
    const r = window.devicePixelRatio || 1, base = () => g.setTransform(r, 0, 0, r, 0, 0);
    base(); g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = false;
    const tinte = (pts, h) => { traza(pts); g.fillStyle = ['rgba(20,40,30,.20)', 'rgba(20,40,30,.06)', 'rgba(255,250,210,.10)', 'rgba(255,250,210,.24)'][h]; g.fill(); };
    orden().forEach(({ x, y }) => {
      const e = edificio.get(x + ',' + y), hueco = e && e.delante && campo() && hojas.edificios;
      const pts = cara(x, y), h = alt(x, y), k = x + ',' + y, u = at(x, y), ch = e ? e.casilla || 'C' : SUELO[y][x] === 'v' ? '~' : SUELO[y][x];
      // El suelo de un fuerte o cementerio va todo de una vez, y encima sus muros de atrás. Toca en esta casilla: ya está dibujado el terreno de detrás, y falta quien está en el centro.
      if (hueco && x === e.x && y === e.y + 2) { casillas.forEach(c => { if (edificio.get(c.x + ',' + c.y) === e) { const p = cara(c.x, c.y); piso(c.x, c.y, p); tinte(p, h); } }); construir(e, e.img[0]); }
      paredes(x, y).forEach(w => {
        if (campo()) return pared(x, y, w);
        traza(w.pts); g.fillStyle = w.tono ? '#6b4a30' : '#87603f'; g.fill();
        g.save(); g.clip(); g.fillStyle = w.tono ? '#5a3d27' : '#735034';
        const [p, q, , s] = w.pts, alto = s[1] - p[1];
        for (let i = 0.35; i * lift < alto; i += 0.5) { traza([[p[0], p[1] + i * lift], [q[0], q[1] + i * lift], [q[0], q[1] + (i + 0.13) * lift], [p[0], p[1] + (i + 0.13) * lift]]); g.fill(); }
        g.restore();
      });
      const t = window.tile(ch === 'w' ? '.' : ch, x, y);
      if (campo()) { if (!hueco) piso(x, y, pts); } else if (vista === 'frente') g.drawImage(t, pts[0][0], pts[0][1], tw + 0.5, th + 0.5);
      else { g.transform(tw / 32, th / 32, -tw / 32, th / 32, pts[0][0], pts[0][1]); g.drawImage(t, 0, 0, 16.4, 16.4); base(); }
      if (!hueco && !(campo() && HUNDIDO[ch])) tinte(pts, h);
      // Borde claro donde el terreno cae y sombra al pie de lo más alto.
      const [a, b, c, d] = pts, linea = (p, q, col, n) => { g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.strokeStyle = col; g.lineWidth = n; g.stroke(); };
      [[0, -1, a, b], [1, 0, b, c], [0, 1, c, d], [-1, 0, d, a]].forEach(([dx, dy, p, q]) => {
        const v = nivel(x + dx, y + dy), h = nivel(x, y); if (v === -9 || v === h || agua(x, y) || hueco && dx + dy < 0) return; // en un hueco, el borde de atrás lo tapa el muro
        linea(p, q, v < h ? `rgba(255,246,205,${campo() ? 0.45 : 0.75})` : 'rgba(20,28,20,.45)', v < h ? 1.5 : 3);
      });
      if (sel) {
        const S = units[sel - 1];
        if (reach.has(k)) { traza(pts); g.fillStyle = 'rgba(255,255,255,.42)'; g.fill(); g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.8)'; g.stroke(); }
        if (u && u.side !== S.side && puedeTirar(S, x, y)) { traza(pts); g.fillStyle = 'rgba(214,30,44,.5)'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#e0202e'; g.stroke(); }
        if (u === S) { traza(pts); g.lineWidth = 3; g.strokeStyle = '#f5d547'; g.stroke(); }
      }
      if (campo()) { if (!e) plantas(x, y); else if (!hueco && hojas.edificios) casa(e, x, y); } else if (ch === 'w') arbol(x, y);
      if (u) { const m = mojado(u); if (!m) sombra(u); if (u.sale) g.globalAlpha = Math.max(0, 1 - u.sale / 1.6); unidad(u); g.globalAlpha = 1; if (m && !u.fuera) ondas(u); }
      if (hueco && x === e.x + 1 && y === e.y + 1) construir(e, e.delante);
    });
    // El humo del cañón, y Toño cuando lo limpia, van por encima de lo que tienen delante.
    units.filter(u => u.type === 'art' && u.cuadro && hojas.art && [4, 5, 15, 16].includes(u.cuadro[0])).forEach(u => { const [n, k] = u.cuadro, f = n < 6 ? cuadro(u, n + 9, k) : cuadro(u, n, k + 5); g.drawImage(f.img, ...f.borde, ...caja(u)); });
    // Lo que tapa una loma se ve tenue, para no perder unidades.
    g.globalAlpha = 0.35; units.forEach(u => { if (!u.sale) unidad(u); }); g.globalAlpha = 1;
    if (numeros) casillas.forEach(({ x, y }) => { const [a, , c, d] = cara(x, y); vista === 'frente' ? texto(alt(x, y), a[0] + tw * 0.16, a[1] + th * 0.2, Math.max(10, tw * 0.24), '#ffe9a8') : texto(alt(x, y), a[0], c[1] - th * 0.3, Math.max(9, tw * 0.22), '#ffe9a8'); });
  }
  // El reloj de lo que se mueve solo: el río (16 cuadros), el viento y la respiración. Se para con la página oculta o si se pide menos movimiento.
  let ultimo = performance.now();
  setInterval(() => {
    const t = performance.now(), dt = t - ultimo; ultimo = t; if (quieto() || document.hidden || !campo()) return;
    vida += dt; corriente = vida / 170 % 16; draw();
  }, 85);
  let abierto = false;
  function resize() {
    const r = window.devicePixelRatio || 1; vw = $('wrap').clientWidth; vh = $('wrap').clientHeight;
    cv.style.width = vw + 'px'; cv.style.height = vh + 'px'; cv.width = Math.round(vw * r); cv.height = Math.round(vh * r);
    camara(); if (!abierto && vw) { abierto = true; cerca(); }
    draw(); botonesZoom();
  }
  // Al abrir: si el mapa entero deja casillas pequeñas, empieza de cerca y sobre las unidades propias.
  function cerca() {
    z = Math.max(1, CERCA / justo); cx = cy = 0.5; camara();
    const ps = units.filter(u => u.side === 'dr').map(u => medio(u.x, u.y)), m = i => ps.reduce((n, q) => n + q[i], 0) / ps.length;
    cx += (m(0) - vw / 2) / mw; cy += (m(1) - vh / 2) / mh; camara();
  }

  /* ---------- Toques ---------- */
  function dentro(pts, X, Y) {
    let ok = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [a, b] = pts[i], [c, d] = pts[j];
      if (b > Y !== d > Y && X < (c - a) * (Y - b) / (d - b) + a) ok = !ok;
    }
    return ok;
  }
  // De delante hacia atrás: gana lo que se ve encima. Tocar una pared cuenta como tocar su casilla.
  // En el foso cuenta toda la boca, no solo el trozo de fondo que se ve.
  const suelo = (X, Y) => orden().slice().reverse().find(({ x, y }) => dentro(cara(x, y, alt(x, y)), X, Y) || paredes(x, y).some(p => dentro(p.pts, X, Y)));
  const quien = (X, Y) => orden().slice().reverse().map(t => at(t.x, t.y)).find(u => { if (!u) return false; const [a, b, c, d] = silueta(u); return X > a && X < c && Y > b && Y < d; });
  const lugar = u => ({ t: ' · en el foso', '~': ' · en el río', v: ' · en el vado' })[SUELO[u.y][u.x]] || '';
  function info() {
    const u = sel && units[sel - 1];
    if (!u) { $('info').innerHTML = '<p><b>Toca una unidad</b>, dominicana o haitiana, para moverla o atacar.</p><p>Arrastra para mover el mapa. Acerca con dos dedos, con la rueda o con los botones.</p>'; return; }
    const h = alt(u.x, u.y), n = units.filter(e => e.side !== u.side && puedeTirar(u, e.x, e.y)).length;
    if (cuerpo(u)) { $('info').innerHTML = `<p><b>${u.name}</b> · altura ${h}${lugar(u)}</p><p>${n ? `Toca al enemigo en rojo para darle un ${u.type === 'cav' ? 'sablazo' : 'machetazo'}.` : 'Toca una casilla blanca para avanzar. Para atacar hay que llegar junto al enemigo.'}</p>`; return; }
    $('info').innerHTML = `<p><b>${u.name}</b> · altura ${h}${lugar(u)}</p><p>${n ? `Tiene ${n} ${n === 1 ? 'enemigo' : 'enemigos'} a tiro (en rojo). Toca uno para dispararle.` : 'Nadie a tiro desde aquí.'} Blanco: a dónde puede ir.</p><p class="src">Idea en prueba: tira una casilla más lejos si está 2 niveles por encima. Subir cuesta más y no se trepan barrancos.</p>`;
  }
  // Los botones usan la unidad elegida; si no hay, el andullero.
  const nuestro = units.find(o => o.type === 'and'), quienActua = () => sel ? units[sel - 1] : nuestro;
  Object.entries({ golpe: atacar, victoria, caida: derrota, enemigo: turnoEnemigo }).forEach(([id, f]) => { $(id).onclick = () => { const u = quienActua(); hacer(() => f(u), u); }; });
  function elegir(u) { sel = u ? units.indexOf(u) + 1 : null; reach = u ? alcanzables(u) : new Map(); info(); draw(); if (u) mostrar(u); }
  function tocar(X, Y) {
    if (ocupado) return;
    const t = suelo(X, Y), u = sel && units[sel - 1], q = quien(X, Y) || (t && at(t.x, t.y));
    if (u && q && q.side !== u.side && puedeTirar(u, q.x, q.y)) return hacer(() => atacar(u, q), u);
    if (u && t && reach.has(t.x + ',' + t.y)) return hacer(() => caminar(u, t), u);
    elegir(q && q !== u ? q : null);
  }
  // Un dedo toca o arrastra; dos dedos acercan. Un toque que se mueve menos de 8 px sigue siendo un toque.
  const dedos = new Map(); let inicio = null, arrastra = false;
  const punto = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const par = () => { const [a, b] = [...dedos.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])) }; };
  cv.onpointerdown = e => {
    if (e.button) return;
    viaje++; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* puntero simulado */ }
    dedos.set(e.pointerId, punto(e));
    if (dedos.size === 1) { inicio = punto(e); arrastra = false; } else arrastra = true;
  };
  cv.onpointermove = e => {
    if (!dedos.has(e.pointerId)) return;
    const p = punto(e), v = dedos.get(e.pointerId);
    if (dedos.size === 2) {
      const a = par(); dedos.set(e.pointerId, p); const b = par();
      mover(b.x - a.x, b.y - a.y); return zoom(z * b.d / a.d, b.x, b.y);
    }
    if (!arrastra && Math.hypot(p[0] - inicio[0], p[1] - inicio[1]) < 8) return;
    arrastra = true; dedos.set(e.pointerId, p); if (dedos.size === 1) mover(p[0] - v[0], p[1] - v[1]);
  };
  cv.onpointerup = e => { if (dedos.delete(e.pointerId) && !dedos.size && !arrastra) tocar(...inicio); };
  cv.onpointercancel = e => { dedos.delete(e.pointerId); arrastra = true; };
  cv.addEventListener('wheel', e => { e.preventDefault(); viaje++; zoom(z * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.006), ...punto(e)); }, { passive: false });
  function botonesZoom() { $('menos').disabled = $('todo').disabled = z <= 1.001; $('mas').disabled = tw >= MAXIMO - 0.5; }
  $('mas').onclick = () => { viaje++; zoom(z * 1.3); }; $('menos').onclick = () => { viaje++; zoom(z / 1.3); }; $('todo').onclick = () => { viaje++; zoom(1); };
  const botones = [...document.querySelectorAll('[data-v]')];
  const ver = v => { vista = v; botones.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); abierto = false; resize(); };
  botones.forEach(b => { b.onclick = () => ver(b.dataset.v); });
  $('num').onclick = () => { numeros = !numeros; $('num').setAttribute('aria-pressed', numeros); draw(); };
  $('elige').onclick = () => $('archivo').click();
  $('archivo').onchange = e => { cargar([...e.target.files]); e.target.value = ''; };
  $('otra').onclick = () => { cual = (cual + 1) % pruebas.length; verPrueba(); };
  addEventListener('dragover', e => e.preventDefault());
  addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) cargar([...e.dataTransfer.files]); });
  new ResizeObserver(resize).observe($('wrap'));
  encarar(); ver('diagonal'); info();
  window.__ladera = { medio, get ocupado() { return ocupado; }, units, casillas, cara, suelo, tocar, get sel() { return sel; }, get reach() { return reach; }, get size() { return [tw, th]; }, get cam() { return { z, cx, cy, vw, vh, mw, mh }; } };
})();
