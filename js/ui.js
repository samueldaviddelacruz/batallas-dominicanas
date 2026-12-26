(function () {
  'use strict';
  const E = window.Engine, $ = id => document.getElementById(id);
  const cv = $('board'), vista = $('vista'), g = cv.getContext('2d');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let s = E.create(), cell = 40, busy = true, sel = null, to = null, foe = null, reach = [];
  let pos = {}, ghosts = {}, fx = [], shake = 0, muted = false, ac = null;
  const seen = new Set(), unread = new Set();
  const wide = matchMedia('(min-width: 800px)');
  let cuenta = { metralla: 0, carga: 0 }; // para comparar con la batalla real
  let shown = -1; // ficha visible en el panel lateral
  const dicho = new Set(); // escenas y frases ya vistas: no se repiten al reintentar
  let actores = [], habla = null, hablando = null;
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- Sonido ---------- */
  function sound(kind) {
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const len = kind === 'art' ? 0.55 : kind === 'charge' ? 0.3 : 0.14;
      const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      const n = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
      n.buffer = b; f.type = 'lowpass'; f.frequency.value = kind === 'art' ? 320 : kind === 'charge' ? 900 : 2200; v.gain.value = kind === 'art' ? 0.9 : 0.3;
      n.connect(f).connect(v).connect(ac.destination); n.start();
    } catch (e) { /* sin audio */ }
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
  async function mirar(...filas) {
    if (!largo() || !filas.length) return;
    const caja = vista.getBoundingClientRect(), tapa = $('escena').hidden || wide.matches ? caja.bottom : $('escena').getBoundingClientRect().top;
    const alto = Math.min(caja.bottom, tapa) - caja.top, ult = filas[filas.length - 1];
    let lo = Math.min(...filas) - 0.3, hi = Math.max(...filas) + 1.3;
    if ((hi - lo) * cell > alto) { if (ult === Math.min(...filas)) hi = lo + alto / cell; else lo = hi - alto / cell; }
    const de = vista.scrollTop;
    let a = Math.max(de, hi * cell - alto); a = Math.min(a, lo * cell);
    a = Math.max(0, Math.min(vista.scrollHeight - vista.clientHeight, a));
    if (Math.abs(a - de) > 2) await anim(280, k => { vista.scrollTop = de + (a - de) * k * (2 - k); });
  }
  // La línea, sin la reserva de la ciudad, para que también se vea a quien se acerca.
  const linea = () => mirar(...s.units.filter(u => u.side === 'dr' && u.y < 9).map(u => u.y).sort((a, b) => b - a));
  function label(t, x, y, size, col) {
    g.font = `700 ${size}px "Avenir Next","Segoe UI",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 3; g.strokeStyle = 'rgba(20,28,24,.9)'; g.strokeText(t, x, y); g.fillStyle = col || '#fff'; g.fillText(t, x, y);
  }
  function drawUnit(u, p, dim) {
    const x = p.x * cell, y = p.y * cell, pad = cell * 0.04;
    g.globalAlpha = dim ? 0.55 : 1;
    g.drawImage(window.sprite(u.type, u.side), x + pad, y - pad, cell - 2 * pad, cell - 2 * pad);
    g.globalAlpha = 1;
    if (u.side === 'dr' && !u.done && !busy) {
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
    for (let y = 0; y < E.H; y++) for (let x = 0; x < E.W; x++) g.drawImage(window.tile(E.MAP[y][x], x, y), x * cell, y * cell, cell + 0.5, cell + 0.5);
    const u = sel && E.byId(s, sel);
    if (u) {
      const gun = u.type === 'art', z = zones(u);
      zone(z.fire, 'rgba(214,30,44,.30)', '#c01626');
      if (gun) zone(z.grape, 'rgba(214,30,44,.30)', '#ffe08a');
      reach.forEach(t => {
        const m = gun ? cell * 0.3 : 1; // en los cañones, marca pequeña para no tapar el alcance
        g.fillStyle = gun ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.34)';
        if (!gun || t.x !== u.x || t.y !== u.y) g.fillRect(t.x * cell + m, t.y * cell + m, cell - 2 * m, cell - 2 * m);
      });
      box(u.x, u.y, '#fff');
      if (to && (to.x !== u.x || to.y !== u.y)) box(to.x, to.y, '#f5d547');
      hittable(u).forEach(d => box(d.x, d.y, d.id === foe ? '#fff' : '#e0202e', d.id === foe ? 4 : 3));
    }
    s.units.concat(Object.values(ghosts)).sort((a, b) => a.y - b.y).forEach(o => {
      const pv = o.id === sel && to && !busy ? to : null;
      drawUnit(o, pos[o.id] || pv || o, o.side === 'dr' && o.done && !busy);
    });
    actores.forEach(a => g.drawImage(window.sprite(a.k, 'dr'), a.x * cell, a.y * cell, cell, cell));
    if (habla) {
      const h = habla(), x = (h.x + 0.5) * cell, y = h.y * cell - 2, w = cell * 0.26;
      g.fillStyle = '#1b211e'; g.fillRect(x - w - 2, y - w - 2, 2 * w + 4, w + 4);
      g.fillStyle = '#fff'; g.fillRect(x - w, y - w, 2 * w, w);
      g.fillStyle = '#1b211e'; [-0.5, 0, 0.5].forEach(d => g.fillRect(x + d * w - 1.5, y - w / 2 - 1.5, 3, 3));
    }
    colocar();
    const lost = tomados();
    for (const k in E.FORTS) {
      const [x, y] = k.split(',').map(Number), t = lost.includes(k);
      if (t) box(x, y, '#e0202e', 4);
      label((t ? '✕ ' : '') + E.FORTS[k], (x + 0.5) * cell, (y + 1) * cell + 6, Math.max(10, cell * 0.21), t ? '#ff9a90' : '#ffe9a8');
    }
    label('SANTIAGO', 4.5 * cell, 11.85 * cell, Math.max(11, cell * 0.25), '#ffe9a8');
    label('↑ Oeste', 8.2 * cell, 11.6 * cell, Math.max(10, cell * 0.22));
    fx.forEach(f => {
      if (f.text) label(f.text, (f.x + 0.5) * cell, (f.y + 0.4 - f.a * 0.5) * cell, Math.max(15, cell * 0.42), f.col);
      else { g.globalAlpha = 1 - f.a; g.fillStyle = f.col; g.beginPath(); g.arc((f.x + 0.5) * cell, (f.y + 0.5) * cell, cell * (0.15 + f.a * f.size), 0, 7); g.fill(); g.globalAlpha = 1; }
    });
  }
  // Fuertes con una unidad haitiana encima; durante la animación, solo cuando ya llegó.
  const tomados = () => Object.keys(E.FORTS).filter(k => s.units.some(u => {
    const p = pos[u.id] || u;
    return u.side === 'ht' && u.x + ',' + u.y === k && Math.abs(p.x - u.x) + Math.abs(p.y - u.y) < 0.3;
  }));
  /* Casillas que la unidad puede atacar este turno (y, si es cañón, las de metralla). */
  function zones(u) {
    const range = E.TYPES[u.type].range, fire = new Set(), grape = new Set();
    const moved = to && (to.x !== u.x || to.y !== u.y);
    const from = u.type === 'art' ? (moved ? [] : [u]) : to ? [to] : reach;
    for (let y = 0; y < E.H; y++) for (let x = 0; x < E.W; x++) {
      const d = Math.min(99, ...from.map(t => E.dist(t, { x, y })));
      if (d < 1 && (u.type === 'art' || to)) continue;
      if (d <= range) fire.add(x + ',' + y);
      if (u.type === 'art' && d <= 2) grape.add(x + ',' + y);
    }
    if (u.type !== 'art' && !to) reach.forEach(t => fire.delete(t.x + ',' + t.y));
    return { fire, grape };
  }
  function zone(set, fill, line) {
    g.lineWidth = 2; g.strokeStyle = line;
    set.forEach(k => {
      const [x, y] = k.split(',').map(Number), X = x * cell, Y = y * cell;
      g.fillStyle = fill; g.fillRect(X, Y, cell, cell);
      // Solo el borde exterior: se distingue también sin depender del color.
      [[0, -1, X, Y, X + cell, Y], [0, 1, X, Y + cell, X + cell, Y + cell], [-1, 0, X, Y, X, Y + cell], [1, 0, X + cell, Y, X + cell, Y + cell]].forEach(([dx, dy, a, b, c, d]) => {
        if (set.has((x + dx) + ',' + (y + dy))) return;
        g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke();
      });
    });
  }
  function box(x, y, col, w) { g.strokeStyle = col; g.lineWidth = w || 3; g.strokeRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4); }
  function anim(ms, fn) {
    return new Promise(res => {
      const t0 = performance.now(), dur = calm ? Math.min(ms, 80) : ms;
      let over = false;
      const finish = () => { if (over) return; over = true; fn(1); draw(); res(); };
      const step = t => { if (over) return; const k = Math.min(1, (t - t0) / dur); fn(Math.max(0, k)); draw(); k < 1 ? requestAnimationFrame(step) : finish(); };
      requestAnimationFrame(step);
      setTimeout(finish, dur + 250); // por si la pestaña está oculta
    });
  }

  /* ---------- Reproducir sucesos ---------- */
  async function perform(fn) {
    const before = {};
    s.units.forEach(u => { before[u.id] = Object.assign({}, u); });
    const ev = fn() || [];
    let bolted = false;
    // El motor ya aplicó el resultado; aquí se muestra paso a paso.
    const real = s.units.map(u => [u, u.hp]);
    real.forEach(([u]) => { if (before[u.id]) u.hp = before[u.id].hp; });
    for (const id in before) if (!E.byId(s, +id)) ghosts[id] = before[id];
    for (const u of Object.values(before)) pos[u.id] = { x: u.x, y: u.y };
    for (const e of ev) {
      if (e.t === 'move') {
        await mirar(e.path[0].y, e.path[e.path.length - 1].y);
        for (let i = 1; i < e.path.length; i++) {
          const a = e.path[i - 1], b = e.path[i];
          await anim(95, k => { pos[e.id] = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; });
        }
      } else if (e.t === 'attack') {
        await mirar(e.from.y, e.to.y);
        sound(e.type === 'art' ? 'art' : e.charge ? 'charge' : 'shot');
        const puff = { x: e.from.x, y: e.from.y, a: 0, size: e.type === 'art' ? 0.8 : 0.4, col: '#f2efe6' }; fx.push(puff);
        if (e.charge) banner('¡A la carga!', 500);
        const dx = e.to.x - e.from.x, dy = e.to.y - e.from.y, lunge = e.type === 'art' ? -0.08 : 0.28;
        await anim(e.type === 'art' ? 260 : 190, k => {
          puff.a = k; const w = Math.sin(k * Math.PI) * lunge;
          pos[e.id] = { x: e.from.x + dx * w, y: e.from.y + dy * w };
          shake = e.type === 'art' && !calm ? 6 * (1 - k) : 0;
        });
        shake = 0; fx = fx.filter(f => f !== puff);
        if (e.side === 'dr' && e.grape) cuenta.metralla++;
        if (e.side === 'dr' && e.charge) cuenta.carga++;
        if (e.side === 'dr' && e.grape && e.splash) { card('metralla'); if (!ev.some(o => o.t === 'flee')) dice('metralla'); }
        if (e.charge) { card('andulleros'); dice('carga'); }
      } else if (e.t === 'flee') {
        if (!bolted) { bolted = true; await mirar(e.from.y); banner('¡La caballería huye!', 900); card('caballeria'); dice('huida', true); }
        await anim(420, k => { pos[e.id] = { x: e.from.x, y: e.from.y + (e.to.y - e.from.y) * k * k }; });
        delete ghosts[e.id];
      } else if (e.t === 'hit') {
        const u = E.byId(s, e.id) || ghosts[e.id];
        if (u) u.hp = Math.max(0, u.hp - e.n);
        const f = { x: e.x, y: e.y, a: 0, text: '-' + e.n, col: e.side === 'dr' ? '#ffd0c8' : '#fff2a8' }; fx.push(f);
        anim(420, k => { f.a = k; }).then(() => { fx = fx.filter(o => o !== f); draw(); });
        await sleep(calm ? 60 : 150);
        if (e.dead) delete ghosts[e.id];
        if (e.river && e.side === 'ht') card('rio');
      }
    }
    real.forEach(([u, hp]) => { u.hp = hp; });
    pos = {}; ghosts = {}; draw();
    return ev;
  }
  function banner(t, ms) {
    $('banner').textContent = t; $('banner').classList.add('on');
    return sleep(ms).then(() => $('banner').classList.remove('on'));
  }

  /* ---------- Relato ---------- */
  const canon = () => s.units.find(u => /^López/.test(u.name));
  // Toño habla desde el cañón de López; si se pierde, desde la unidad más cercana a la ciudad.
  const lugar = () => canon() || s.units.filter(u => u.side === 'dr').sort((a, b) => b.y - a.y)[0];
  function colocar() {
    const el = $('globo'), u = !el.hidden && lugar();
    if (!u) return;
    const p = pos[u.id] || u, W = $('wrap').clientWidth, top = cv.offsetTop - vista.scrollTop, h = el.offsetHeight;
    el.style.left = Math.max(4, Math.min(W - el.offsetWidth - 4, cv.offsetLeft + (p.x + 0.5) * cell - el.offsetWidth / 2)) + 'px';
    // Debajo de la unidad, para no tapar a los que atacan.
    const y = p.y < 9 ? top + (p.y + 1) * cell + 16 : top + p.y * cell - h - 8;
    el.style.top = Math.max(4, Math.min($('wrap').clientHeight - h - 4, y)) + 'px';
  }
  // Una frase solo vale en su momento. Si Toño ya habla, lo urgente lo interrumpe y lo demás espera a repetirse.
  function dice(k, urgente) {
    if (dicho.has(k) || s.over || !lugar() || (hablando && !urgente)) return;
    dicho.add(k);
    const b = s, el = $('globo'), t = window.FRASES[k], yo = hablando = {};
    el.innerHTML = `<b>Toño</b>${t}`; el.hidden = false; colocar();
    (async () => {
      for (let i = 0; i < 1800 + t.length * 45 && hablando === yo && s === b && !s.over && $('escena').hidden; i += 100) await sleep(100);
      if (hablando === yo) { hablando = null; el.hidden = true; }
    })();
  }
  /* Escena sobre el mapa. `tropas`: las unidades haitianas que llegan (o, en la tregua, las que se retiran).
     Devuelve la opción elegida, si la escena tiene una y no se saltó. */
  async function escena(k, tropas) {
    if (dicho.has(k)) return;
    const inicio = k === 'inicio', final = k === 'tregua';
    if (!final) dicho.add(k); // el final siempre se repite: tiene una decisión
    const libre = ([x, y]) => !E.unitAt(s, x, y), c = canon();
    const lados = c ? [[c.x, c.y + 1], [c.x - 1, c.y + 1], [c.x + 1, c.y + 1], [c.x, c.y + 2]] : [];
    const [tx, ty] = lados.concat([[5, 9], [6, 9], [5, 8], [3, 9]]).find(([x, y]) => y < E.H && libre([x, y])) || [5, 9];
    // En medio de la sabana, donde no haya una unidad dominicana.
    const propia = (x, y) => { const u = E.unitAt(s, x, y); return u && u.side === 'dr'; };
    const [mx, my] = [[3, 4], [3, 3], [3, 5], [6, 4], [6, 3], [3, 2]].find(([x, y]) => !propia(x, y) && !propia(x + 1, y)) || [3, 4];
    const gente = {
      tono: { k: 'tono', x: inicio ? 4 : tx, y: inicio ? 9 : ty }, imbert: { k: 'imbert', x: 3, y: 9 },
      enviado: { k: 'enviado', x: mx, y: -1 }, nuestro: { k: 'nuestro', x: mx + 1, y: 9 },
    };
    const { tono, enviado, nuestro } = gente;
    actores = inicio ? [gente.imbert, tono] : final ? [tono, enviado] : [tono];
    tropas.forEach(u => { pos[u.id] = { x: u.x, y: final ? u.y : u.y - 5 }; });
    let viva = true, seguir, eleccion;
    // Una orden nueva sobre la misma figura anula la anterior.
    const va = (o, x, y, ms) => {
      const a = { x: o.x, y: o.y }, yo = o.orden = {};
      return anim(ms, q => { if (viva && o.orden === yo) { o.x = a.x + (x - a.x) * q; o.y = a.y + (y - a.y) * q; } });
    };
    const mueve = {
      columnas: () => tropas.forEach(u => va(pos[u.id], u.x, u.y, 1800)),
      corre: async () => { await va(tono, tx, 9, 130 * Math.abs(tx - 4)); await va(tono, tx, ty, 130 * Math.abs(ty - 9)); },
      retirada: () => tropas.forEach((u, i) => va(pos[u.id], 1 + i % 8, Math.floor(i / 8), 1800)),
      enviado: () => va(enviado, mx, my, 1600),
      encuentro: () => { va(enviado, mx, my, 300); actores.push(nuestro); va(nuestro, mx + 1, my, 1400); },
      regreso: () => { va(enviado, mx, -1, 1600); va(nuestro, mx + 1, 9, 1600); },
      marcha: () => tropas.forEach(u => va(pos[u.id], pos[u.id].x, -3, 1800)),
    };
    const el = $('escena');
    el.style.minHeight = wide.matches ? '' : $('panel').offsetHeight + 'px';
    el.hidden = false;
    const boton = (t, v, main) => {
      const o = document.createElement('button'); o.textContent = t; if (main) o.className = 'main';
      o.onclick = e => { e.stopPropagation(); seguir(v); }; return o;
    };
    const lineas = window.ESCENAS[k].slice();
    while (lineas.length) {
      let [v, texto, m, opciones] = lineas.shift();
      if (v === 'lopez' && !c) v = 'imbert'; // su cañón ya cayó
      $('cara').getContext('2d').drawImage(window.retrato(v), 0, 0);
      $('voz').textContent = window.VOCES[v].name; $('nota').textContent = window.VOCES[v].nota; $('texto').textContent = texto;
      const quien = v === 'lopez' ? c : actores.find(a => a.k === v);
      habla = quien ? () => quien : null;
      const bs = opciones ? opciones.map(([t, id], i) => boton(t, id, !i)) : [boton('Saltar', 'saltar'), boton('Seguir', 'seguir', true)];
      $('avanza').replaceChildren(...bs);
      const sigue = new Promise(r => { seguir = r; });
      el.onclick = opciones ? null : () => seguir('seguir');
      el.onkeydown = opciones ? null : e => { if (e.key === 'Escape') seguir('saltar'); };
      const filas = tropas.map(u => u.y).sort((a, b) => b - a);
      const foco = { columnas: filas, marcha: [0], retirada: [3, 0], enviado: [my], encuentro: [my], regreso: [my] }[m] || (quien ? [quien.y] : inicio ? [9] : []);
      mirar(...foco);
      if (m) mueve[m](); else draw();
      (opciones ? el : bs[1]).focus({ preventScroll: true });
      const r = await sigue;
      if (r === 'saltar') break;
      if (opciones) { eleccion = r; lineas.push(...window.ESCENAS[r]); }
    }
    viva = false; el.hidden = true; actores = []; habla = null; pos = {}; draw();
    return eleccion;
  }

  /* ---------- Fichas y diálogos ---------- */
  const etiqueta = f => `<span class="tag ${f.tag}">${window.TAGS[f.tag]}</span>`;
  const fichaHTML = k => `<h3>${window.FICHAS[k].title}</h3>${etiqueta(window.FICHAS[k])}${cuerpo(k)}`;
  function cuerpo(k) {
    const f = window.FICHAS[k];
    return `<p>${f.text}</p><p class="src">Fuentes: ${f.src.map(a => a[1] ? `<a href="${a[1]}" target="_blank" rel="noopener">${a[0]}</a>` : a[0]).join(', ')}</p>`;
  }
  function ask(html, btns) {
    return new Promise(res => {
      const d = $('dlg'), last = btns[btns.length - 1][1];
      $('dlgbody').innerHTML = html; $('dlgbtns').innerHTML = '';
      const done = v => { d.oncancel = null; d.close(); res(v); };
      btns.forEach(([t, v], i) => {
        const b = document.createElement('button'); b.textContent = t; if (!i) b.className = 'main';
        b.onclick = () => done(v); $('dlgbtns').append(b);
      });
      d.oncancel = e => { e.preventDefault(); done(last); };
      d.showModal();
      if (d.querySelector('summary')) d.focus(); // que el primer título no parezca elegido
      d.scrollTop = 0;
    });
  }
  // La historia no detiene la batalla: en pantallas anchas se lee al lado; en el móvil, al tocar el aviso.
  function card(k) {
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
    $('leer').innerHTML = last ? `<span>${window.FICHAS[last].title}</span><b>${unread.size ? 'Leer' : 'Ver'}${unread.size > 1 ? ` (${unread.size})` : ''}</b>` : '<span>Las fichas de historia aparecen aquí</span>';
    $('leer').className = unread.size ? 'nueva' : '';
    $('leer').disabled = busy || !last;
  }
  const lista = ks => ks.map(k => `<div class="ficha">${fichaHTML(k)}</div>`).join('');
  // En la pantalla final solo se ven los títulos: se abre la ficha que interese.
  const titulos = ks => ks.map(k => `<details class="plegada"><summary><span>${window.FICHAS[k].title}</span>${etiqueta(window.FICHAS[k])}</summary>${cuerpo(k)}</details>`).join('');
  async function read() {
    if (busy || shown < 0) return;
    const ks = unread.size ? [...unread].reverse() : [[...seen][shown]];
    busy = true; unread.clear();
    await ask(lista(ks), [['Volver a la batalla', 1]]);
    busy = false; panel();
  }
  // Una pregunta por unidad, solo si alguna ficha la responde.
  function pregunta(u) {
    if (u.type === 'art') return ['metralla', '¿Por qué metralla?'];
    if (u.type === 'and') return ['andulleros', '¿Qué se sabe?'];
    if (u.type === 'cav') return ['caballeria', '¿Qué les pasó?'];
    if (u.side === 'ht') return ['fuerza', '¿Cuántos eran?'];
    if (/Michel/.test(u.name)) return ['izquierda', '¿Qué hizo?'];
    return null;
  }
  async function porque(k) {
    if (busy) return;
    const html = sel ? null : $('info').innerHTML;
    seen.add(k); unread.delete(k); shown = [...seen].indexOf(k);
    if (wide.matches) { fichas(); $('completa').scrollTop = 0; return; }
    busy = true;
    await ask(fichaHTML(k), [['Volver a la batalla', 1]]);
    busy = false; panel(html);
  }
  const AVISO = '<p class="src ficha">Cada ficha indica sus fuentes. Un historiador aún no ha revisado el juego. ¿Viste un error? <a href="https://github.com/samueldaviddelacruz/batallas-dominicanas/issues" target="_blank" rel="noopener">Avísanos</a>.</p>';
  async function archive() {
    if (busy) return;
    busy = true; unread.clear();
    const list = [...seen];
    await ask('<h2>Fichas históricas</h2>' + (list.length ? list.map(k => `<div class="ficha">${fichaHTML(k)}</div>`).join('') : '<p>Las fichas se abren cuando ocurre algo en la batalla.</p>') + AVISO, [['Cerrar', 1]]);
    busy = false; panel();
  }

  /* ---------- Turno del jugador ---------- */
  function hittable(u) {
    if (to) return E.targets(s, u, to);
    const m = new Map(); reach.forEach(t => E.targets(s, u, t).forEach(d => m.set(d.id, d)));
    return [...m.values()];
  }
  function bestTile(u, d) {
    let best = null;
    reach.forEach(t => {
      if (!E.targets(s, u, t).includes(d)) return;
      const f = E.forecast(s, u, t, d), v = f.dmg * 1.5 - f.counter + E.terr(t.x, t.y).def * 0.6 - t.cost * 0.05;
      if (!best || v > best.v) best = { v, t };
    });
    return best && best.t;
  }
  function clear() { sel = to = foe = null; reach = []; }
  function select(u) { clear(); sel = u.id; reach = E.reachable(s, u); }
  const TIPS = {
    inf: 'Dispara a la casilla de al lado. Resiste mejor en fosos y fuertes.',
    gren: 'Infantería de choque. Pega más fuerte.',
    cav: 'Rápida. Pierde fuerza contra las lanzas.',
    and: 'Si avanzan 2 casillas o más antes de atacar, cargan: más daño y sin respuesta.',
    art: 'Alcance 3. El primer cañonazo espanta a la caballería. A 2 casillas o menos usa metralla, que también hiere a los enemigos pegados al blanco. No mueve y dispara en el mismo turno.',
  };
  const cura = (x, y) => 'FC'.includes(E.MAP[y][x]);
  function describe(u, mine) {
    const gun = u.type === 'art', gone = gun && to && (to.x !== u.x || to.y !== u.y);
    const key = !mine ? '' : `<p class="clave"><i class="mv"></i>Mover ${gone ? 'Si se mueve, no dispara.' : `<i class="at"></i>${gun ? 'Bala' : 'Atacar'}${gun ? ' <i class="gr"></i>Metralla' : ''}`}</p>`;
    const t = E.terr(u.x, u.y);
    const q = pregunta(u);
    return `<p class="quien"><b>${u.name}</b>${q ? `<button class="porque" data-k="${q[0]}">${q[1]}</button>` : ''}</p>${key}<p>${E.TYPES[u.type].name}, fuerza ${u.hp}/10. ${t.name}${t.def > 0 ? `: defensa +${t.def}` : t.def < 0 ? ': recibe más daño' : ''}.${u.side === 'dr' && cura(u.x, u.y) ? ' Aquí recupera 1 de fuerza por turno.' : ''}</p><p>${TIPS[u.type]}</p>`;
  }
  function panel(html) {
    const u = sel && E.byId(s, sel), d = foe && E.byId(s, foe), left = s.units.filter(o => o.side === 'dr' && !o.done).length;
    $('clock').textContent = `${E.clock(s.turn)} · ${s.turn}/${E.MAX_TURN}`;
    $('attack').hidden = !d; $('wait').hidden = !(u && to && !d); $('wait').textContent = u && to && (to.x !== u.x || to.y !== u.y) ? 'Mover aquí' : 'Esperar'; $('cancel').hidden = !u; $('end').hidden = !!u;
    $('end').disabled = $('cards').disabled = busy; $('end').className = left ? '' : 'main'; $('end').textContent = left && !busy ? `Terminar turno (${left} sin actuar)` : 'Terminar turno';
    if (html) $('info').innerHTML = html;
    else if (u && d) {
      const f = E.forecast(s, u, to || u, d);
      $('info').innerHTML = `<p><b>${u.name} contra ${d.name}</b></p><p>Haces ${f.dmg} de daño${f.dmg >= d.hp ? ' y rompes la unidad' : ''}. ${f.counter ? `Recibes ${f.counter}.` : 'No hay respuesta.'}</p>` +
        (f.charge ? '<p>Carga de los andulleros.</p>' : '') + (f.grape ? `<p>Metralla${f.splash.length ? `: también hiere a ${f.splash.length} más` : ''}.</p>` : '');
    } else if (u) $('info').innerHTML = describe(u, true);
    else if (busy) $('info').innerHTML = '<p>Turno haitiano…</p>';
    else $('info').innerHTML = `<p><b>Tu turno.</b> Resiste hasta las 5:00 p. m.</p><p>${left ? `Toca una unidad con flecha amarilla (${left} por actuar).` : 'Todas tus unidades actuaron. Termina el turno.'}</p><p>Pierdes si entran en Santiago o toman dos fuertes.</p><p class="${tomados().length ? 'peligro' : ''}">Fuertes tomados: ${tomados().length} de 2</p>`;
    fichas(); draw();
  }
  async function commit() {
    const u = sel && E.byId(s, sel); if (!u || busy) return;
    const dest = to || { x: u.x, y: u.y }, id = u.id, f = foe;
    clear(); busy = true; panel('<p>…</p>');
    await perform(() => E.act(s, id, dest, f));
    busy = false;
    if (s.over) return finish();
    panel();
  }
  cv.addEventListener('click', e => {
    if (busy) return;
    const b = cv.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / cell), y = Math.floor((e.clientY - b.top) / cell);
    if (x < 0 || y < 0 || x >= E.W || y >= E.H) return;
    const o = E.unitAt(s, x, y), u = sel && E.byId(s, sel);
    if (u && o && o.side === 'ht') {
      if (foe === o.id) return commit();
      if (to && !E.targets(s, u, to).includes(o)) to = null;
      const t = to || bestTile(u, o);
      if (t) { to = { x: t.x, y: t.y }; foe = o.id; return panel(); }
      return panel(describe(o) + '<p>Fuera de alcance.</p>');
    }
    if (o && o.side === 'dr' && o.id !== sel) {
      if (o.done) { clear(); return panel(describe(o) + '<p>Ya actuó en este turno.</p>'); }
      select(o); return panel();
    }
    if (u && reach.some(t => t.x === x && t.y === y)) {
      if (to && to.x === x && to.y === y && !foe) return commit();
      to = { x, y }; foe = null; return panel();
    }
    clear();
    const t = E.terr(x, y);
    panel(o ? describe(o) : `<p><b>${t.name}</b></p><p>Cuesta ${t.cost} de movimiento. ${t.def > 0 ? `Defensa +${t.def}.` : t.def < 0 ? 'Quien lo cruza recibe más daño.' : 'Sin protección.'}${cura(x, y) ? ' Tus unidades recuperan 1 de fuerza por turno.' : ''}</p>${E.MAP[y][x] === 'C' ? '<p>Si entra una unidad haitiana, pierdes.</p>' : E.MAP[y][x] === 'F' ? '<p>Si los haitianos toman dos fuertes, pierdes.</p>' : ''}`);
  });
  vista.addEventListener('scroll', () => { bordes(); colocar(); }, { passive: true });
  $('attack').onclick = commit; $('wait').onclick = commit;
  $('cancel').onclick = () => { clear(); panel(); };
  $('info').onclick = e => { const b = e.target.closest('.porque'); if (b) porque(b.dataset.k); };
  $('cards').onclick = archive; $('leer').onclick = read;
  $('antes').onclick = () => { shown--; fichas(); }; $('luego').onclick = () => { shown++; fichas(); };
  wide.addEventListener('change', fichas);
  $('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? 'Sin sonido' : 'Sonido'; $('mute').setAttribute('aria-pressed', muted); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && sel && !busy) { clear(); panel(); } });

  $('end').onclick = async () => {
    if (busy) return;
    clear(); busy = true; panel();
    await banner('Turno haitiano', 600);
    E.startEnemy(s);
    while (!s.over && s.units.some(u => u.side === 'ht' && !u.done)) {
      const antes = tomados(), hubo = canon();
      await perform(() => E.enemyStep(s));
      const cayo = tomados().find(k => !antes.includes(k));
      if (cayo && !s.over) await banner(`¡Tomaron el fuerte ${E.FORTS[cayo]}! Si toman otro, pierdes`, 1500);
      if (hubo && !canon()) dice('canon', true); else if (cayo) dice('fuerte', true);
      await sleep(60);
    }
    if (s.over) return finish();
    const ya = new Set(s.units.map(u => u.id)), w = E.nextTurn(s);
    if (s.over) return finish();
    panel('<p>…</p>');
    if (w && w.join) await escena('giro', s.units.filter(u => !ya.has(u.id)));
    draw();
    if (w) await mirar(...s.units.filter(u => !ya.has(u.id)).map(u => u.y));
    await banner(w ? (w.join ? 'Se juntan y atacan por la derecha' : `Otro ataque por la ${w.side.replace(/o$/, 'a')}`) : E.clock(s.turn), w ? 1300 : 700);
    await linea();
    if (w && w.side === 'derecho') card('derecha');
    const porTurno = { 3: 'ocupacion', 5: 'fuerza', 8: 'rio' }[s.turn];
    if (porTurno) card(porTurno);
    if (s.turn === E.MAX_TURN) dice('final', true);
    busy = false; panel();
  };

  /* ---------- Inicio y final ---------- */
  // Quien pierde también ve lo que pasó.
  const despues = () => `<h2 class="ficha">Lo que pasó en 1844</h2><p class="src">Toca un título para leer más.</p>${titulos(['tregua', 'hoja', 'bajas', 'herard', 'juana'])}`;
  const pendientes = () => { const ks = [...unread]; unread.clear(); return ks.length ? `<h2 class="ficha">Lo que no leíste durante la batalla</h2>${titulos(ks)}` : ''; };
  function comparar() {
    const n = (c, uno, varios) => c === 1 ? `1 ${uno}` : `${c} ${varios}`;
    const tuya = {
      tregua: !s.over.win ? `Santiago cayó a ${/^1:/.test(E.clock(s.turn)) ? 'la' : 'las'} ${E.clock(s.turn)}` : s.over.why === 'tiempo' ? 'Resististe hasta las 5:00 p. m.' : 'Rechazaste todos los ataques antes de las 5:00 p. m.',
      bajas: `${s.lost ? `Perdiste ${n(s.lost, 'unidad', 'unidades')}` : 'No perdiste ninguna unidad'} y ${s.killed ? `derrotaste ${n(s.killed, 'unidad haitiana', 'unidades haitianas')}` : 'no derrotaste ninguna'}.`,
      metralla: cuenta.metralla ? `La disparaste ${n(cuenta.metralla, 'vez', 'veces')}.` : 'No la usaste.',
      caballeria: s.fled ? `${n(s.fled, 'unidad huyó', 'unidades huyeron')} al primer cañonazo.` : 'No llegó a huir.',
      andulleros: cuenta.carga ? `Cargaron ${n(cuenta.carga, 'vez', 'veces')}.` : 'No cargaron.',
    };
    return `<h2 class="ficha">Tu batalla y la real</h2>${Object.entries(window.REAL).map(([k, r]) => {
      const t = window.FICHAS[k].tag;
      return `<div class="real"><h3>${r.title}</h3><p><b>Tú</b>${tuya[k]}</p><p><b>1844</b><span>${r.text} <i class="tag ${t}">${window.TAGS[t]}</i></span></p></div>`;
    }).join('')}<p class="src">Una unidad del juego no equivale a una cantidad exacta de hombres. Las fuentes están en las fichas.</p>`;
  }
  async function finish() {
    ['tregua', 'hoja', 'bajas', 'herard', 'juana'].forEach(k => seen.add(k));
    busy = true; clear(); panel('<p>La batalla terminó.</p>');
    if (!s.over.win) {
      await ask(`<h2>Santiago ha caído</h2><p>${s.over.why === 'ciudad' ? 'Una unidad haitiana entró en la ciudad.' : 'El ejército haitiano tomó dos fuertes.'} No fue lo que pasó en 1844: la línea aguantó.</p><p><b>Consejo:</b> deja los cañones en los fuertes, espera a que las columnas se acerquen a 2 casillas y guarda la reserva para tapar huecos.</p>${comparar()}${despues()}${pendientes()}`, [['Volver a intentar', 1]]);
      return start(false);
    }
    if (s.over.why === 'tiempo') $('clock').textContent = '5:00 p. m.';
    const c = await escena('tregua', s.units.filter(u => u.side === 'ht'));
    s.units = s.units.filter(u => u.side === 'dr'); draw();
    const nota = c === 'hoja' ? '<p>Mostraste la hoja falsa. Es lo que se cuenta que hicieron en 1844.</p>' : c === 'sinhoja' ? '<p>No mostraste la hoja falsa. Se cuenta que en 1844 sí lo hicieron.</p>' : '';
    const rank = !s.lost ? 'Ni una sola unidad perdida, como en el parte de Imbert.' : s.lost <= 3 ? 'Una defensa firme.' : 'Ganaste, pero a un precio alto.';
    await ask(`<h2>¡Santiago resiste!</h2><p><b>${rank}</b></p>${nota}${comparar()}${despues()}${pendientes()}`, [['Jugar otra vez', 1]]);
    start(false);
  }
  async function start(first) {
    s = E.create(); cuenta = { metralla: 0, carga: 0 }; clear(); pos = {}; ghosts = {}; fx = []; busy = true; panel('<p>…</p>');
    if (first) await escena('inicio', s.units.filter(u => u.side === 'ht'));
    if (first) await ask(`<h2>Santiago, 30 de marzo de 1844</h2>
      <p>Defiende la ciudad del ejército haitiano. José María Imbert está al mando; tú das sus órdenes.</p>
      <ul><li>En cada turno, cada unidad puede actuar una vez: moverse, atacar o ambas cosas. No tienes que usarlas todas.</li><li>Resiste hasta las 5:00 p. m. (10 turnos).</li><li>Pierdes si el enemigo entra en Santiago o toma dos fuertes.</li><li>Los cañones hieren a varias unidades si vienen pegadas.</li>${largo() ? '<li>Arrastra el mapa para ver el resto.</li>' : ''}</ul>
      <p class="src">Basado en trabajos de historiadores y en prensa; ningún historiador ha revisado aún el juego. Toño es un personaje inventado, y los diálogos son recreados. Mapa esquemático y arte provisional.</p>`, [['A las armas', 1]]);
    await mirar(...s.units.filter(u => u.side === 'ht').map(u => u.y));
    await banner('12:00. Atacan por la izquierda', 1200);
    await linea();
    card('izquierda');
    busy = false; panel();
  }
  new ResizeObserver(resize).observe($('wrap'));
  resize(); start(true);
  window.__game = { get s() { return s; }, get busy() { return busy; } };
})();
