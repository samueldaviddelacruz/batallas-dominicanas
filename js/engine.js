/* Reglas del juego. Sin DOM: lo usan el navegador y las pruebas en Node. */
(function (root) {
  'use strict';
  const W = 9, H = 12, MAX_TURN = 10;
  // Oeste arriba: el flanco izquierdo dominicano queda a la izquierda de la pantalla.
  const MAP = [
    '~~.r...r.',
    '~~.r.w.r.',
    '~..r...rw',
    '~w.r.w.r.',
    '~..r...r.',
    '~c.r...r.',
    '~c.r...r.',
    '~tFtFtFt.',
    '~..r.r.r.',
    '~..rrrr.w',
    '~..CCC...',
    '~..CCC...',
  ];
  const TERRAIN = {
    '.': { name: 'Sabana', cost: 1, def: 0 },
    'r': { name: 'Camino', cost: 1, def: 0 },
    'w': { name: 'Monte', cost: 2, def: 1 },
    '~': { name: 'Río Yaque', cost: 3, def: -2 },
    't': { name: 'Foso', cost: 1, def: 2 },
    'F': { name: 'Fuerte', cost: 1, def: 3 },
    'C': { name: 'Santiago', cost: 1, def: 2 },
    'c': { name: 'Cementerio viejo', cost: 1, def: 2 },
  };
  const FORTS = { '2,7': 'Libertad', '4,7': 'Patria', '6,7': 'Dios' };
  const TYPES = {
    inf: { name: 'Infantería', atk: 5, move: 3, range: 1 },
    gren: { name: 'Granaderos', atk: 6, move: 3, range: 1 },
    cav: { name: 'Caballería', atk: 6, move: 5, range: 1 },
    and: { name: 'Andulleros', atk: 5, move: 4, range: 1 },
    art: { name: 'Artillería', atk: 6, move: 1, range: 3 },
  };
  const DR = [
    ['art', 2, 7, 'Libertad · cañón de a dos', -1], ['art', 4, 7, 'Cañón de Patria'], ['art', 6, 7, 'López · cañón de a ocho', 1],
    ['and', 1, 6, 'Valerio · Sabana Iglesia'], ['inf', 3, 7, 'Tropas de La Vega'],
    ['inf', 7, 7, 'Batallón La Flor'], ['inf', 5, 7, 'Pelletier'],
    ['inf', 4, 8, 'Michel · reserva'], ['inf', 4, 10, 'Salcedo · San Luis'],
  ];
  // Parte de Imbert: tres ataques por la izquierda; luego se juntan y atacan la derecha.
  const WAVES = {
    1: { side: 'izquierdo', units: [['cav', 3, 1], ['cav', 2, 1], ['inf', 3, 0], ['inf', 2, 0]] },
    3: { side: 'izquierdo', units: [['inf', 3, 1], ['inf', 3, 0], ['gren', 2, 1]] },
    4: { side: 'izquierdo', units: [['gren', 3, 1], ['inf', 3, 0], ['inf', 2, 1]] },
    6: { side: 'derecho', join: true, units: [['inf', 7, 1], ['inf', 7, 0], ['gren', 6, 0]] },
    7: { side: 'derecho', units: [['gren', 7, 1], ['gren', 6, 1], ['inf', 7, 0], ['inf', 6, 0], ['inf', 8, 0], ['gren', 8, 1]] },
  };
  const LAST_WAVE = Math.max(...Object.keys(WAVES).map(Number));
  const key = (x, y) => x + ',' + y;
  const terr = (x, y) => TERRAIN[MAP[y][x]];
  const unitAt = (s, x, y) => s.units.find(u => u.x === x && u.y === y);
  const byId = (s, id) => s.units.find(u => u.id === id);
  const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const N = [[0, 1], [1, 0], [-1, 0], [0, -1]];
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

  function add(s, side, type, x, y, name, bonus) {
    if (unitAt(s, x, y)) {
      const free = [];
      for (let yy = 0; yy < 3; yy++) for (let xx = 1; xx < W; xx++) if (!unitAt(s, xx, yy)) free.push({ x: xx, y: yy });
      if (!free.length) return;
      free.sort((a, b) => dist(a, { x, y }) - dist(b, { x, y }));
      x = free[0].x; y = free[0].y;
    }
    s.units.push({ id: s.nextId++, side, type, x, y, hp: 10, done: false, name: name || TYPES[type].name, bonus: bonus || 0 });
  }
  function create() {
    const s = { turn: 1, units: [], nextId: 1, over: null, lost: 0, killed: 0, fled: 0, guns: false };
    DR.forEach(d => add(s, 'dr', ...d));
    spawn(s);
    return s;
  }
  function spawn(s) {
    const w = WAVES[s.turn];
    if (w && w.join) s.units.forEach(u => { if (u.side === 'ht' && u.x <= 4) u.joining = true; });
    if (w) w.units.forEach(u => add(s, 'ht', ...u));
    return w || null;
  }
  function clock(turn) {
    const m = 12 * 60 + (turn - 1) * 30, h = Math.floor(m / 60);
    return (h > 12 ? h - 12 : h) + ':' + String(m % 60).padStart(2, '0') + ' p. m.';
  }
  function reachable(s, u) {
    const best = { [key(u.x, u.y)]: { x: u.x, y: u.y, cost: 0, prev: null } };
    const q = [best[key(u.x, u.y)]];
    while (q.length) {
      q.sort((a, b) => a.cost - b.cost);
      const c = q.shift();
      for (const [dx, dy] of N) {
        const x = c.x + dx, y = c.y + dy;
        if (!inside(x, y)) continue;
        const o = unitAt(s, x, y);
        if (o && o.side !== u.side) continue;
        const cost = c.cost + terr(x, y).cost, k = key(x, y);
        if (cost > TYPES[u.type].move || (best[k] && best[k].cost <= cost)) continue;
        best[k] = { x, y, cost, prev: c };
        q.push(best[k]);
      }
    }
    return Object.values(best).filter(t => { const o = unitAt(s, t.x, t.y); return !o || o.id === u.id; });
  }
  function canHit(u, from, d) {
    if (u.type === 'art' && (from.x !== u.x || from.y !== u.y)) return false;
    return dist(from, d) <= TYPES[u.type].range;
  }
  const targets = (s, u, from) => s.units.filter(d => d.side !== u.side && canHit(u, from, d));

  function hit(a, hp, d, dPos, extra) {
    const t = terr(dPos.x, dPos.y);
    let base = TYPES[a.type].atk + a.bonus + (extra || 0);
    if (a.type === 'cav' && d.type === 'and') base -= 2;
    return Math.max(1, Math.round(base * (0.4 + 0.06 * hp) * (1 - 0.12 * t.def)));
  }
  function forecast(s, a, from, d) {
    const steps = dist(a, from), r = dist(from, d);
    const charge = a.type === 'and' && steps >= 2;
    const grape = a.type === 'art' && r <= 2;
    const dmg = Math.min(d.hp, hit(a, a.hp, d, d, (charge ? 4 : 0) + (grape ? 2 : 0)));
    const left = d.hp - dmg;
    let counter = 0;
    if (left > 0 && r === 1 && !charge && d.type !== 'art') counter = Math.min(a.hp, Math.max(1, Math.round(hit(d, left, a, from) * 0.7)));
    const splash = grape ? s.units.filter(o => o.side === d.side && o.id !== d.id && dist(o, d) === 1).map(o => ({ id: o.id, dmg: Math.min(o.hp, 3) })) : [];
    return { dmg, counter, charge, grape, splash };
  }
  function hurt(s, u, n, ev) {
    u.hp -= n;
    ev.push({ t: 'hit', id: u.id, x: u.x, y: u.y, n, dead: u.hp <= 0, river: MAP[u.y][u.x] === '~', side: u.side });
    if (u.hp <= 0) {
      s.units = s.units.filter(o => o !== u);
      if (u.side === 'dr') s.lost++; else s.killed++;
    }
  }
  /* Mueve la unidad y, si hay blanco, ataca. Devuelve los sucesos para animarlos. */
  function act(s, id, to, targetId) {
    const u = byId(s, id), ev = [];
    if (!u || u.done || s.over) return ev;
    const tile = reachable(s, u).find(t => t.x === to.x && t.y === to.y);
    if (!tile) return ev;
    const d = targetId ? byId(s, targetId) : null;
    if (targetId && (!d || d.side === u.side || !canHit(u, to, d))) return ev;
    const f = d ? forecast(s, u, to, d) : null;
    if (tile.prev) {
      const path = [];
      for (let c = tile; c; c = c.prev) path.unshift({ x: c.x, y: c.y });
      ev.push({ t: 'move', id, path });
      u.x = to.x; u.y = to.y;
    }
    if (d) {
      ev.push({ t: 'attack', id, type: u.type, side: u.side, from: { x: u.x, y: u.y }, to: { x: d.x, y: d.y }, charge: f.charge, grape: f.grape, splash: f.splash.length });
      hurt(s, d, f.dmg, ev);
      f.splash.forEach(p => { const o = byId(s, p.id); if (o) hurt(s, o, p.dmg, ev); });
      if (f.counter) hurt(s, u, f.counter, ev);
      // Al abrir fuego los cañones, la caballería haitiana huye y no vuelve.
      if (u.type === 'art' && !s.guns) {
        s.guns = true;
        s.units.filter(o => o.type === 'cav' && o.side === 'ht').forEach(o => {
          ev.push({ t: 'flee', id: o.id, from: { x: o.x, y: o.y }, to: { x: o.x, y: -1 } });
          s.units = s.units.filter(k => k !== o);
          s.fled++;
        });
      }
    }
    u.done = true;
    check(s);
    return ev;
  }
  function check(s) {
    if (s.over) return;
    const ht = s.units.filter(u => u.side === 'ht');
    if (ht.some(u => MAP[u.y][u.x] === 'C')) s.over = { win: false, why: 'ciudad' };
    else if (ht.filter(u => MAP[u.y][u.x] === 'F').length >= 2) s.over = { win: false, why: 'fuertes' };
    else if (!ht.length && s.turn >= LAST_WAVE) s.over = { win: true, why: 'rechazo' };
  }
  function goalMap(s, u) {
    const d = {}, q = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (MAP[y][x] === 'C') { d[key(x, y)] = 0; q.push({ x, y, c: 0 }); }
    while (q.length) {
      q.sort((a, b) => a.c - b.c);
      const c = q.shift();
      if (c.c > d[key(c.x, c.y)]) continue;
      const o = unitAt(s, c.x, c.y);
      const step = c.c + terr(c.x, c.y).cost + (o && o.side !== u.side ? 4 : 0);
      for (const [dx, dy] of N) {
        const x = c.x + dx, y = c.y + dy, k = key(x, y);
        if (inside(x, y) && !(d[k] <= step)) { d[k] = step; q.push({ x, y, c: step }); }
      }
    }
    return d;
  }
  function enemyStep(s) {
    if (s.over) return null;
    const u = s.units.filter(o => o.side === 'ht' && !o.done).sort((a, b) => b.y - a.y || a.id - b.id)[0];
    if (!u) return null;
    const tiles = reachable(s, u);
    if (u.joining) {
      if (u.x >= 5) u.joining = false;
      else {
        const d = t => Math.abs(t.x - 6) + Math.max(0, t.y - 4);
        return act(s, u.id, tiles.slice().sort((a, b) => d(a) - d(b) || a.cost - b.cost)[0]);
      }
    }
    const city = tiles.find(t => MAP[t.y][t.x] === 'C');
    if (city) return act(s, u.id, city);
    let best = null;
    for (const t of tiles) for (const d of targets(s, u, t)) {
      const f = forecast(s, u, t, d);
      const v = f.dmg + (f.dmg >= d.hp ? 6 : 0) - f.counter * 0.5 + terr(t.x, t.y).def * 0.6 + (d.type === 'art' ? 1.5 : 0);
      if (!best || v > best.v) best = { v, t, d };
    }
    if (best) return act(s, u.id, best.t, best.d.id);
    const g = goalMap(s, u);
    tiles.sort((a, b) => g[key(a.x, a.y)] - g[key(b.x, b.y)] || a.cost - b.cost);
    return act(s, u.id, tiles[0]);
  }
  function startEnemy(s) { s.units.forEach(u => { if (u.side === 'ht') u.done = false; }); }
  function nextTurn(s) {
    if (s.over) return null;
    if (s.turn >= MAX_TURN) { s.over = { win: true, why: 'tiempo' }; return null; }
    s.turn++;
    s.units.forEach(u => {
      u.done = false;
      if (u.side === 'dr' && 'FC'.includes(MAP[u.y][u.x])) u.hp = Math.min(10, u.hp + 1);
    });
    return spawn(s);
  }
  root.Engine = { W, H, MAX_TURN, MAP, TERRAIN, FORTS, TYPES, WAVES, create, clock, reachable, targets, forecast, act, enemyStep, startEnemy, nextTurn, unitAt, byId, dist, terr };
  if (typeof module !== 'undefined') module.exports = root.Engine;
})(typeof window !== 'undefined' ? window : globalThis);
