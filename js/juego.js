/* Generado desde src/ con `bun run build`. No lo edites a mano. */
(() => {

  // src/engine.ts
  var W = 13;
  var H = 14;
  var MAX_TURN = 10;
  var MAP = [
    "~.r...r...r..",
    "~.r.w.r.w.r..",
    "~.r...r...r.w",
    "~wr...r.w.r..",
    "~cr.w.r...r..",
    "~cr...r...r..",
    "~.r...r...r..",
    "~#r#.#r#.#r#.",
    "~#F#t#F#t#F#t",
    "~#r#.#r#.#r#.",
    "~.r...r...r..",
    "~.rrrrrrrrr.w",
    "~....CCC.....",
    "~....CCC....."
  ];
  var TERRAIN = {
    ".": { name: "Sabana", cost: 1, def: 0 },
    "r": { name: "Camino", cost: 1, def: 0 },
    "w": { name: "Monte", cost: 2, def: 1 },
    "~": { name: "Río Yaque del Norte", cost: 3, def: -2 },
    "t": { name: "Foso", cost: 1, def: 2 },
    "F": { name: "Fuerte", cost: 1, def: 3 },
    "#": { name: "Muralla", cost: Infinity, def: 0 },
    "C": { name: "Santiago", cost: 1, def: 2 },
    "c": { name: "Cementerio viejo", cost: 1, def: 2 }
  };
  var CENTRO = 6;
  var FORTS = [{ x: 2, y: 8, name: "Libertad" }, { x: 6, y: 8, name: "Patria" }, { x: 10, y: 8, name: "Dios" }];
  var TYPES = {
    inf: { name: "Infantería", atk: 5, move: 3, range: 1 },
    gren: { name: "Granaderos", atk: 6, move: 3, range: 1 },
    cav: { name: "Caballería", atk: 6, move: 5, range: 1 },
    and: { name: "Andulleros", atk: 5, move: 4, range: 1 },
    art: { name: "Artillería", atk: 4, move: 1, range: 3 }
  };
  var METRALLA = { alcance: 2, golpe: 5, alrededor: 4 };
  var DR = [
    ["art", 2, 8, "Libertad · cañón de a dos", -1],
    ["art", 6, 8, "Cañón de Patria"],
    ["art", 10, 8, "López · cañón de a ocho", 1, "lopez"],
    ["and", 1, 6, "Valerio · Sabana Iglesia"],
    ["inf", 4, 8, "Tropas de La Vega"],
    ["inf", 12, 8, "Batallón La Flor"],
    ["inf", 8, 8, "Pelletier"],
    ["inf", 6, 10, "Michel · reserva", 0, "michel"],
    ["inf", 6, 12, "Salcedo · San Luis"]
  ];
  var WAVES = {
    1: { side: "izquierdo", units: [["cav", 3, 1], ["cav", 2, 1], ["inf", 3, 0], ["inf", 2, 0]] },
    3: { side: "izquierdo", units: [["inf", 3, 1], ["inf", 3, 0], ["gren", 2, 1], ["inf", 2, 0], ["inf", 4, 0]] },
    4: { side: "izquierdo", units: [["gren", 3, 1], ["inf", 3, 0], ["inf", 2, 1], ["inf", 2, 0], ["gren", 4, 0], ["inf", 5, 0]] },
    6: { side: "derecho", join: true, units: [["inf", 10, 1], ["inf", 10, 0], ["gren", 9, 0], ["gren", 9, 1], ["inf", 11, 1]] },
    7: { side: "derecho", units: [["gren", 10, 1], ["gren", 9, 1], ["inf", 10, 0], ["inf", 9, 0], ["inf", 11, 0], ["gren", 11, 1]] }
  };
  var LAST_WAVE = Math.max(...Object.keys(WAVES).map(Number));
  var clave = (x, y) => `${x},${y}`;
  var deClave = (k) => {
    const [x = 0, y = 0] = k.split(",").map(Number);
    return { x, y };
  };
  var isTile = (c) => c in TERRAIN;
  var GRID = MAP.map((row, y) => {
    const tiles = [...row].filter(isTile);
    if (tiles.length !== W || row.length !== W)
      throw new Error(`fila ${y} del mapa inválida: ${row}`);
    return tiles;
  });
  if (GRID.length !== H)
    throw new Error(`el mapa debe tener ${H} filas`);
  function tile(x, y) {
    const c = GRID[y]?.[x];
    if (!c)
      throw new Error(`casilla fuera del mapa: ${x},${y}`);
    return c;
  }
  function first(list) {
    const [a] = list;
    if (a === undefined)
      throw new Error("lista vacía");
    return a;
  }
  var terr = (x, y) => TERRAIN[tile(x, y)];
  var unitAt = (s, x, y) => s.units.find((u) => u.x === x && u.y === y);
  var byId = (s, id) => s.units.find((u) => u.id === id);
  var dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  var N = [[0, 1], [1, 0], [-1, 0], [0, -1]];
  var inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  function add(s, side, [type, x, y, name, bonus, quien]) {
    if (unitAt(s, x, y)) {
      const free = [];
      for (let yy = 0;yy < 3; yy++)
        for (let xx = 1;xx < W; xx++)
          if (!unitAt(s, xx, yy))
            free.push({ x: xx, y: yy });
      if (!free.length)
        return;
      free.sort((a, b) => dist(a, { x, y }) - dist(b, { x, y }));
      ({ x, y } = first(free));
    }
    s.units.push({ id: s.nextId++, side, type, x, y, hp: 10, done: false, name: name || TYPES[type].name, bonus: bonus || 0, quien: quien ?? null });
  }
  function create() {
    const s = { turn: 1, units: [], nextId: 1, over: null, lost: 0, killed: 0, fled: 0, guns: false, moves: [] };
    DR.forEach((d) => add(s, "dr", d));
    spawn(s);
    return s;
  }
  function spawn(s) {
    const w = WAVES[s.turn];
    if (w && w.join)
      s.units.forEach((u) => {
        if (u.side === "ht" && u.x < CENTRO)
          u.joining = true;
      });
    if (w)
      w.units.forEach((u) => add(s, "ht", u));
    return w || null;
  }
  function clock(turn) {
    const m = 12 * 60 + (turn - 1) * 30, h = Math.floor(m / 60);
    return (h > 12 ? h - 12 : h) + ":" + String(m % 60).padStart(2, "0") + " p. m.";
  }
  function recorre(s, u) {
    const start = { x: u.x, y: u.y, cost: 0, prev: null };
    const best = new Map([[clave(u.x, u.y), start]]);
    const q = [start];
    for (let c = q.shift();c; c = q.sort((a, b) => a.cost - b.cost).shift()) {
      for (const [dx, dy] of N) {
        const x = c.x + dx, y = c.y + dy;
        if (!inside(x, y))
          continue;
        const o = unitAt(s, x, y);
        if (o && o.side !== u.side)
          continue;
        const cost = c.cost + terr(x, y).cost, k = clave(x, y), old = best.get(k);
        if (cost > TYPES[u.type].move || old && old.cost <= cost)
          continue;
        const step = { x, y, cost, prev: c };
        best.set(k, step);
        q.push(step);
      }
    }
    return [...best.values()];
  }
  var reachable = (s, u) => recorre(s, u).filter((t) => {
    const o = unitAt(s, t.x, t.y);
    return !o || o.id === u.id;
  });
  var cruza = (u) => u.side === "ht" && !!u.joining && u.x < 8;
  function amenaza(s, u) {
    const pasos = recorre(s, u), fuego = new Set, blancos = new Set;
    if (!cruza(u))
      for (const t of pasos) {
        targets(s, u, t).forEach((d) => blancos.add(d));
        if (canHit(u, t, t)) {
          for (let y = 0;y < H; y++)
            for (let x = 0;x < W; x++)
              if (tile(x, y) !== "#" && dist(t, { x, y }) <= TYPES[u.type].range)
                fuego.add(clave(x, y));
        }
      }
    return { pasos, fuego, blancos: [...blancos] };
  }
  function canHit(u, from, d) {
    if (u.type === "art" && (from.x !== u.x || from.y !== u.y))
      return false;
    return dist(from, d) <= TYPES[u.type].range;
  }
  var targets = (s, u, from) => s.units.filter((d) => d.side !== u.side && canHit(u, from, d));
  function hit(a, hp, d, dPos, extra = 0) {
    const t = terr(dPos.x, dPos.y);
    let base = TYPES[a.type].atk + a.bonus + extra;
    if (a.type === "cav" && d.type === "and")
      base -= 2;
    return Math.max(1, Math.round(base * (0.4 + 0.06 * hp) * (1 - 0.12 * t.def)));
  }
  var conMetralla = (a, from, d) => a.type === "art" && dist(from, d) <= METRALLA.alcance;
  function style(a, from, d) {
    if (a.type === "and" && dist(a, from) >= 2)
      return { charge: true, grape: false };
    if (conMetralla(a, from, d))
      return { charge: false, grape: true };
    return { charge: false, grape: false };
  }
  function aTiroDeMetralla(s) {
    const [mejor] = s.units.filter((u) => u.side === "dr" && u.type === "art" && !u.done).map((canon) => ({ canon, cerca: targets(s, canon, canon).filter((d) => style(canon, canon, d).grape).sort((a, b) => dist(a, canon) - dist(b, canon)) })).sort((a, b) => b.cerca.length - a.cerca.length);
    const blanco = mejor?.cerca[0];
    return mejor && blanco ? { canon: mejor.canon, blanco } : null;
  }
  function forecast(s, a, from, d) {
    const r = dist(from, d), st = style(a, from, d);
    const dmg = Math.min(d.hp, hit(a, a.hp, d, d, (st.charge ? 4 : 0) + (st.grape ? METRALLA.golpe : 0)));
    const left = d.hp - dmg;
    if (st.charge)
      return { dmg, ...st, counter: 0, splash: [] };
    const counter = left > 0 && r === 1 && d.type !== "art" ? Math.min(a.hp, Math.max(1, Math.round(hit(d, left, a, from) * 0.7))) : 0;
    if (!st.grape)
      return { dmg, ...st, counter, splash: [] };
    return { dmg, ...st, counter, splash: s.units.filter((o) => o.side === d.side && o.id !== d.id && dist(o, d) === 1).map((o) => ({ id: o.id, dmg: Math.min(o.hp, METRALLA.alrededor) })) };
  }
  function hurt(s, u, n, ev) {
    u.hp -= n;
    ev.push({ t: "hit", id: u.id, x: u.x, y: u.y, n, dead: u.hp <= 0, river: tile(u.x, u.y) === "~", side: u.side });
    if (u.hp <= 0) {
      s.units = s.units.filter((o) => o !== u);
      if (u.side === "dr")
        s.lost++;
      else
        s.killed++;
    }
  }
  function act(s, id, to, targetId) {
    const u = byId(s, id), ev = [];
    if (!u || u.done || s.over)
      return ev;
    const dest = reachable(s, u).find((t) => t.x === to.x && t.y === to.y);
    if (!dest)
      return ev;
    const d = targetId ? byId(s, targetId) : null;
    if (targetId && (!d || d.side === u.side || !canHit(u, to, d)))
      return ev;
    const attack = d ? { d, f: forecast(s, u, to, d), st: style(u, to, d) } : null;
    if (attack)
      s.moves = [];
    else if (u.side === "dr")
      s.moves.push({ id, from: { x: u.x, y: u.y } });
    if (dest.prev) {
      const path = [];
      for (let c = dest;c; c = c.prev)
        path.unshift({ x: c.x, y: c.y });
      ev.push({ t: "move", id, path });
      u.x = to.x;
      u.y = to.y;
    }
    if (attack) {
      const { d, f, st } = attack;
      ev.push({ t: "attack", id, type: u.type, side: u.side, from: { x: u.x, y: u.y }, to: { x: d.x, y: d.y }, ...st, splash: f.splash.length });
      hurt(s, d, f.dmg, ev);
      f.splash.forEach((p) => {
        const o = byId(s, p.id);
        if (o)
          hurt(s, o, p.dmg, ev);
      });
      if (f.counter)
        hurt(s, u, f.counter, ev);
      if (u.type === "art" && !s.guns) {
        s.guns = true;
        s.units.filter((o) => o.type === "cav" && o.side === "ht").forEach((o) => {
          ev.push({ t: "flee", id: o.id, from: { x: o.x, y: o.y }, to: { x: o.x, y: -1 } });
          s.units = s.units.filter((k) => k !== o);
          s.fled++;
        });
      }
    }
    u.done = true;
    check(s);
    return ev;
  }
  function undo(s) {
    const m = s.over ? undefined : s.moves.pop(), u = m && byId(s, m.id);
    if (!m || !u)
      return [];
    const now = { x: u.x, y: u.y };
    u.x = m.from.x;
    u.y = m.from.y;
    u.done = false;
    return dist(now, m.from) ? [{ t: "move", id: u.id, path: [now, m.from] }] : [];
  }
  function check(s) {
    if (s.over)
      return;
    const ht = s.units.filter((u) => u.side === "ht");
    if (ht.some((u) => tile(u.x, u.y) === "C"))
      s.over = { win: false, why: "ciudad" };
    else if (ht.filter((u) => tile(u.x, u.y) === "F").length >= 2)
      s.over = { win: false, why: "fuertes" };
    else if (!ht.length && s.turn >= LAST_WAVE)
      s.over = { win: true, why: "rechazo" };
  }
  function goalMap(s, u) {
    const d = new Map, q = [];
    const cost = (p) => d.get(clave(p.x, p.y)) ?? Infinity;
    for (let y = 0;y < H; y++)
      for (let x = 0;x < W; x++)
        if (tile(x, y) === "C") {
          d.set(clave(x, y), 0);
          q.push({ x, y, c: 0 });
        }
    for (let c = q.shift();c; c = q.sort((a, b) => a.c - b.c).shift()) {
      if (c.c > cost(c))
        continue;
      const o = unitAt(s, c.x, c.y);
      const step = c.c + terr(c.x, c.y).cost + (o && o.side !== u.side ? 4 : 0);
      for (const [dx, dy] of N) {
        const x = c.x + dx, y = c.y + dy;
        if (inside(x, y) && cost({ x, y }) > step) {
          d.set(clave(x, y), step);
          q.push({ x, y, c: step });
        }
      }
    }
    return cost;
  }
  function enemyStep(s) {
    if (s.over)
      return null;
    const u = s.units.filter((o) => o.side === "ht" && !o.done).sort((a, b) => b.y - a.y || a.id - b.id)[0];
    if (!u)
      return null;
    const tiles = reachable(s, u);
    if (u.joining) {
      if (!cruza(u))
        u.joining = false;
      else {
        const d = (t) => Math.abs(t.x - 10) + Math.max(0, t.y - 4);
        return act(s, u.id, first(tiles.slice().sort((a, b) => d(a) - d(b) || a.cost - b.cost)));
      }
    }
    const city = tiles.find((t) => tile(t.x, t.y) === "C");
    if (city)
      return act(s, u.id, city);
    let best = null;
    for (const t of tiles)
      for (const d of targets(s, u, t)) {
        const f = forecast(s, u, t, d);
        const v = f.dmg + (f.dmg >= d.hp ? 6 : 0) - f.counter * 0.5 + terr(t.x, t.y).def * 0.6 + (d.type === "art" ? 1.5 : 0);
        if (!best || v > best.v)
          best = { v, t, d };
      }
    if (best)
      return act(s, u.id, best.t, best.d.id);
    const g = goalMap(s, u);
    tiles.sort((a, b) => g(a) - g(b) || a.cost - b.cost);
    return act(s, u.id, first(tiles));
  }
  function startEnemy(s) {
    s.moves = [];
    s.units.forEach((u) => {
      if (u.side === "ht")
        u.done = false;
    });
  }
  function nextTurn(s) {
    if (s.over)
      return null;
    if (s.turn >= MAX_TURN) {
      s.over = { win: true, why: "tiempo" };
      return null;
    }
    s.turn++;
    s.units.forEach((u) => {
      u.done = false;
      if (u.side === "dr" && "FC".includes(tile(u.x, u.y)))
        u.hp = Math.min(10, u.hp + 1);
    });
    return spawn(s);
  }

  // src/datos.ts
  var TAGS = { doc: "Documentado", una: "Una sola fuente", deb: "En debate", tra: "Tradición" };
  var WP = ["Wikipedia: Battle of Santiago", "https://en.wikipedia.org/wiki/Battle_of_Santiago_(1844)"];
  var EC = ["El Caribe (2026)", "https://www.elcaribe.com.do/gente/cultura/zona-retro/santiago-en-armas-la-gesta-que-sostuvo-la-independencia-dominicana/"];
  var DL = ["Diario Libre (2019)", "https://www.diariolibre.com/actualidad/la-batalla-del-30-de-marzo-triunfo-que-afianzo-la-independencia-LD12448074"];
  var LC = ["Diario Libre (2009)", "https://www.diariolibre.com/opinion/lecturas/la-cada-de-hrard-GBDL187809"];
  var AC = ["Acento (2026)", "https://acento.com.do/actualidad/conocias-esto-sobre-la-batalla-del-30-de-marzo-9650217.html"];
  var BE = (p) => ["Beras, Clío 118-119 (1962), " + p];
  var CA = ["Cassá, Historia de la República Dominicana (2009), p. 124"];
  var DO = ["Diario Libre (2017)", "https://www.diariolibre.com/especiales/la-dominacion-haitiana-sacudio-a-la-poblacion-de-la-epoca-DX6154713"];
  var WO = ["Wikipedia: Ocupación haitiana", "https://es.wikipedia.org/wiki/Ocupaci%C3%B3n_haitiana_de_Santo_Domingo"];
  var BA = ["Diario Libre (2018)", "https://www.diariolibre.com/especiales/la-bandera-dominicana-sueno-acariciado-por-juan-pablo-duarte-EY9111024"];
  var ES = ["Estrella Gómez, Clío 204 (2022), pp. 134-146", "https://catalogo.academiadominicanahistoria.org.do/opac-tmpl/files/clio/Clio-2022-204-131-160.pdf"];
  var FICHAS = {
    bandera: { tag: "deb", title: "¿Por qué la bandera es distinta?", text: "En 1844, el cónsul francés describió la bandera dominicana con dos bandas horizontales, azul y roja, cortadas por una cruz blanca. Varios historiadores dicen que esa fue la primera versión, y que los colores se alternaron después. No hay acuerdo sobre la fecha: muchos la ponen en la Constitución de noviembre de 1844, y otros, años más tarde. No lleva escudo: en lo que leímos, las armas de la República se describen por primera vez en esa Constitución. No encontramos ningún documento que diga si había una bandera en los fuertes de Santiago.", src: [BA, ES] },
    ocupacion: { tag: "doc", title: "22 años de ocupación haitiana", text: "El presidente haitiano Jean-Pierre Boyer entró en Santo Domingo el 9 de febrero de 1822. Su gobierno abolió la esclavitud, y al principio tuvo apoyo entre la gente común. También despojó de tierras y bienes a propietarios y a la Iglesia, y la universidad cerró. La ocupación terminó con la independencia, el 27 de febrero de 1844.", src: [DO, WO] },
    izquierda: { tag: "doc", title: "El primer golpe, por la izquierda", text: "Según el parte de Imbert, el combate empezó a las doce. La primera columna haitiana, con la caballería delante, fue hacia la izquierda, el punto más débil de la defensa. El comandante Achille Michel corrió a reforzarla con la mitad de los hombres del centro.", src: [BE("p. 55"), WP] },
    metralla: { tag: "doc", title: "Metralla contra columnas cerradas", text: "Los artilleros dejaron avanzar de frente a la columna cerrada y dispararon metralla contra ella. El parte de Imbert dice que el cañón de la derecha abrió en el centro «un claro espantoso». Para el historiador Elpidio Beras, la metralla decidió la batalla.", src: [BE("pp. 56 y 63"), EC] },
    andulleros: { tag: "deb", title: "La carga de los andulleros", text: "Imbert cuenta que en el primer choque hubo haitianos muertos «por nuestras lanzas y machetes», pero en lo que leímos de su parte no nombra a Valerio. Alejandro Llenas sí lo pone al frente. Beras une los relatos: la carga existió y abrió el combate, pero no lo decidió. El historiador García no la menciona.", src: [BE("pp. 56-63"), EC] },
    caballeria: { tag: "doc", title: "La caballería huye", text: "Cuando los cañones dominicanos abrieron fuego, la caballería haitiana huyó. El parte de Imbert dice que «no apareció más en toda la acción».", src: [BE("p. 56"), EC] },
    rio: { tag: "una", title: "El Yaque crecido", text: "Según Alejandro Llenas, muchos soldados haitianos se ahogaron al vadear el Yaque, que estaba crecido, atropellados por su propia caballería. Los demás autores que leímos toman el dato de él.", src: [BE("p. 62"), EC] },
    derecha: { tag: "doc", title: "Todos contra la derecha", text: "Tras fracasar por la izquierda, la primera columna se juntó con la otra y atacaron la derecha, donde estaba el fuerte Dios. Imbert cuenta que se presentaron varias veces en buen orden, y que una docena llegó a morir al pie de la batería.", src: [BE("p. 56"), WP] },
    fuerza: { tag: "deb", title: "¿Cuántos eran?", text: "Las estimaciones del ejército de Pierrot van de 8,000 a 15,000 hombres. Imbert vio dos columnas de cerca de 2,000 cada una. De los dominicanos no hay cifra segura: el artillero José María López calculó que los haitianos eran cuatro por cada uno.", src: [BE("pp. 55 y 66"), WP] },
    tregua: { tag: "doc", title: "Pierrot pide tregua", text: "A las cinco de la tarde cesaron los ataques. Los haitianos mandaron un parlamentario, y el dominicano salió a su encuentro en medio de la sabana, a igual distancia de los dos ejércitos. Después Pierrot se retiró hacia Haití.", src: [BE("p. 56"), DL, LC] },
    hoja: { tag: "tra", title: "La hoja falsa", text: "Se cuenta que, durante la tregua, los dominicanos mostraron a Pierrot una hoja falsa: decía que el presidente Hérard estaba entre los oficiales heridos o muertos en Azua. Pierrot levantó el campo esa misma noche. El artículo que lo cuenta no cita su fuente.", src: [LC] },
    bajas: { tag: "deb", title: "¿Ni un solo dominicano?", text: "Imbert informó de no menos de 600 muertos haitianos y ninguna baja propia. El cónsul francés habló de 715 muertos haitianos y un dominicano. Una carta desde Cabo Haitiano calculó las pérdidas haitianas en 200. Los dominicanos peleaban tras trincheras y, según un autor, los haitianos no pudieron usar sus cañones.", src: [BE("pp. 63-65")] },
    herard: { tag: "doc", title: "La derrota llegó hasta Puerto Príncipe", text: "Después de la derrota, Pierrot desconoció la autoridad del presidente Hérard, que fue derrocado y sustituido por el general Guerrier. Según el historiador Roberto Cassá, la crisis en Haití ayudó a consolidar la independencia dominicana.", src: [CA, LC, EC] },
    juana: { tag: "tra", title: "Juana Saltitopa, «La Coronela»", text: "La tradición recuerda a Juana Saltitopa entre quienes participaron en la defensa de Santiago. La fuente que leímos lo afirma sin citar documentos.", src: [AC] }
  };
  var REAL = {
    tregua: { title: "El final", text: "Los ataques cesaron a las cinco y Pierrot se retiró hacia Haití." },
    bajas: { title: "Las bajas", text: "Imbert informó de no menos de 600 muertos haitianos y ningún dominicano. Otras fuentes dan cifras distintas." },
    metralla: { title: "La metralla", text: "Abrió «un claro espantoso» en la columna haitiana. Para Beras, decidió la batalla." },
    caballeria: { title: "La caballería", text: "Huyó cuando los cañones abrieron fuego y no volvió a aparecer." },
    andulleros: { title: "Los andulleros", text: "Según Beras, su carga abrió el combate, pero no lo decidió." }
  };
  var VOCES = {
    viejo: { name: "Toño, muchos años después", nota: "Personaje inventado" },
    tono: { name: "Toño, ayudante de artillero", nota: "Personaje inventado" },
    lopez: { name: "José María López, artillero", nota: "Diálogo recreado", real: true },
    imbert: { name: "José María Imbert, al mando", nota: "Diálogo recreado", real: true },
    enviado: { name: "Parlamentario haitiano", nota: "Diálogo recreado", real: true }
  };
  var ESCENAS = {
    inicio: [
      ["viejo", "Haití mandó en esta tierra 22 años. Yo nací en ese tiempo. Nuestra República tenía apenas un mes, y ya venían a quitárnosla."],
      ["viejo", "Llegaron por el oeste, en columnas, con el general Pierrot al frente. Yo nunca había visto tanta gente junta.", "columnas"],
      ["imbert", "Detrás de esta línea está Santiago. De aquí no pasan."],
      ["tono", "¡Aquí está la pólvora! ¿Disparamos ya?", "corre"],
      ["lopez", "Todavía no. Déjalos venir. De cerca, la metralla no perdona."]
    ],
    giro: [
      ["tono", "Ya no empujan por el lado del río. ¿Se van?"],
      ["lopez", "No. Se están juntando. Mira a nuestra derecha, lejos del río.", "columnas"],
      ["viejo", "Entonces lo entendí: ahora venían todos contra nosotros."]
    ],
    tregua: [
      ["viejo", "De pronto dejaron de atacar. Tardé un rato en creerlo.", "retirada"],
      ["tono", "Viene un hombre solo. ¡No disparen!", "enviado"],
      ["enviado", "El general Pierrot pide una tregua.", "encuentro"],
      ["viejo", "Se cuenta que los nuestros llevaban una hoja falsa: Hérard, el presidente de Haití, muerto o herido en Azua. ¿Qué harías tú?", null, [["Mostrar la hoja", "hoja"], ["No mostrarla", "sinhoja"]]]
    ],
    hoja: [
      ["enviado", "¿El presidente Hérard? El general tiene que ver esto ahora mismo.", "regreso"],
      ["viejo", "El parte de Imbert dice que no murió ninguno de los nuestros. Yo solo sé lo que vi.", "marcha"]
    ],
    sinhoja: [
      ["viejo", "El hombre volvió con los suyos, y todos se fueron hacia Haití.", "regreso"],
      ["viejo", "El parte de Imbert dice que no murió ninguno de los nuestros. Yo solo sé lo que vi.", "marcha"]
    ]
  };
  var FRASES = {
    huida: "¡Los caballos se van! ¡Miren cómo corren!",
    cerca: "¡Ya están cerca! ¡Ahora sí, metralla!",
    metralla: "Se abrió un hueco en la columna… y siguen avanzando.",
    carga: "¡Ahí va la gente de Sabana Iglesia, a machete limpio!",
    fuerte: "¡Nos tomaron un fuerte! ¡Hay que sacarlos de ahí!",
    canon: "¡Perdimos el cañón! ¡Denme un machete!",
    final: "¡No aflojen ahora! ¡Aguanten!"
  };

  // src/animar.ts
  var clase = (u) => u.type === "inf" && u.side === "dr" ? "tir" : u.type;
  function lado(u, rumbo) {
    return !rumbo || !rumbo.x && !rumbo.y ? u.side === "dr" ? 0 : 2 : hacia(rumbo);
  }
  function hacia(rumbo) {
    return Math.abs(rumbo.y) >= Math.abs(rumbo.x) ? rumbo.y < 0 ? 0 : 2 : rumbo.x > 0 ? 1 : 3;
  }
  var CAMINA = 0;
  var ATACA = 4;
  var CAE = 8;
  var CELEBRA = 12;
  var GALOPE = 13;
  var CORTO = 15;
  var TROTE = [6, 8, 8, 8];
  var VUELTA_GALOPE = [6, 6, 7, 7];
  var FILO = [70, 80, 80, 90, 130, 80, 130, 100, 80];
  var TIRO = [100, 120, 160, 160, 120, 120, 120, 120, 100];
  var CANONAZO = [120, 90, 110, 160, 150, 90, 100, 130, 150, 130, 130, 120, 160, 80, 220, 110, 160, 220, 110, 130, 140, 140, 160];
  var TOCA = {
    and: [5, 5, 3, 5],
    cav: [3, 4, 4, 4],
    inf: [5, 5, 3, 3],
    tir: [5, 5, 3, 3],
    gren: [4, 5, 3, 3],
    art: [5, 5, 5, 5]
  };
  var serie = (ms) => ms.map((_, i) => i);
  function paso(u, rumbo, d, huye = false) {
    const l = lado(u, rumbo);
    if (u.type !== "cav")
      return { fila: CAMINA + l, col: Math.floor(d * 6) % 8 };
    return huye ? { fila: GALOPE + l, col: Math.floor(d * 4) % (VUELTA_GALOPE[l] ?? 6) } : { fila: CAMINA + l, col: Math.floor(d * 5) % (TROTE[l] ?? 8) };
  }
  var pisadas = (d) => Math.floor(d * 6 / 4 + 0.5);
  var persona = (rumbo, d, quieto) => ({ fila: (d === undefined ? 0 : 4) + hacia(rumbo), col: (d === undefined ? quieto : Math.floor(d * 6)) % 8 });
  function ataque(u, rumbo, corto = false) {
    const l = lado(u, rumbo), c = clase(u), todo = c === "art" ? CANONAZO : c === "and" || c === "cav" ? FILO : TIRO, ms = corto && c === "art" ? todo.slice(0, 9) : todo;
    return { fila: ATACA + l, cols: serie(ms), ms, toca: TOCA[c][l] };
  }
  var finCorto = (u, rumbo) => ({ fila: CORTO + lado(u, rumbo), cols: [0, 1, 2, 3, 4], ms: [140, 130, 130, 130, 160], toca: 0 });
  function herida(u, rumbo) {
    const l = lado(u, rumbo), mas = u.type === "and" && l === 1 ? 1 : 0;
    return { fila: CAE + l, cols: [1, 2, 2, 2, 2, 1].map((c) => c + mas), ms: [90, 120, 90, 90, 120, 90], toca: 1 };
  }
  var SACUDE = [0, 0, 4, -3, 2, 0];
  function caida(u, rumbo) {
    const ms = [80, 110, 120, 120, 120, 130, 120, 100, 500];
    return { fila: CAE + lado(u, rumbo), cols: serie(ms), ms, toca: 8 };
  }
  function victoria() {
    const cols = [0, 1, 2, 3, 4, 5, 6, 7, 8, 4, 5, 6, 7, 8];
    return { fila: CELEBRA, cols, ms: cols.map((c) => [100, 80, 90, 110, 220, 120, 110, 120, 260][c] ?? 100), toca: 4 };
  }
  function encima(u, { fila, col }) {
    if (u.type !== "art")
      return null;
    if (fila === ATACA || fila === ATACA + 1)
      return { fila: fila + 9, col };
    return fila === CORTO || fila === CORTO + 1 ? { fila, col: col + 5 } : null;
  }

  // src/campo.ts
  var PUESTOS = { lopez: [-29, -2], tono: [20, -9] };
  var PUEBLO = 3;
  var VW = H + PUEBLO;
  var VH = W;
  var gira = (p) => ({ x: PUEBLO + H - 1 - p.y, y: p.x });
  function tipo(X, Y) {
    if (X < 0 || Y < 0 || X >= VW || Y >= VH)
      return null;
    if (X < PUEBLO)
      return Y === 0 ? "~" : Y === CENTRO ? "r" : ".";
    const c = tile(Y, PUEBLO + H - 1 - X);
    return c === "C" ? "r" : c === "#" || c === "F" ? "fuerte" : c;
  }
  var FUERTES = FORTS.map((f) => {
    const c = gira(f);
    return { x: c.x - 1, y: c.y - 1 };
  });
  var enFuerte = (X, Y) => FUERTES.find((f) => X >= f.x && X < f.x + 3 && Y >= f.y && Y < f.y + 3);
  var CASILLAS = Array.from({ length: VW * VH }, (_, i) => ({ x: i % VW, y: Math.floor(i / VW) })).flatMap(({ x, y }) => {
    const t = enFuerte(x, y) ? "fuerte" : tipo(x, y);
    return t ? [{ x, y, t }] : [];
  }).sort((a, b) => a.x + a.y - b.x - b.y || a.x - b.x);
  var RIO = CASILLAS.filter((c) => c.t === "~");
  var TIERRA = CASILLAS.filter((c) => c.t !== "~");
  var HONDO = { t: 0.75, "~": 0.35 };
  var nivel = (X, Y) => {
    const t = tipo(X, Y);
    return t === null ? -0.5 : -(HONDO[t] ?? 0);
  };
  var VERSION = 1;
  var HOJAS = {
    suelo: "campo-1/suelo-96",
    plantas: "campo-1/plantas",
    agua: "agua-1/agua-96",
    edificios: "edificios-1/edificios",
    fuerte: "edificios-1/fuerte-96",
    and: "andullero-1/reposo",
    tir: "tirador-1/reposo",
    inf: "infante-1/reposo",
    gren: "granadero-1/reposo",
    cav: "caballeria-1/reposo",
    lopez: "canon-1/reposo",
    art: "canon-1/reposo-2",
    solo: "canon-1/reposo-solo",
    gente: "gente-1/gente",
    caras: "gente-1/caras"
  };
  var MOVIDAS = {
    "and+": "andullero-1/moviendo",
    "tir+": "tirador-1/moviendo",
    "inf+": "infante-1/moviendo",
    "gren+": "granadero-1/moviendo",
    "cav+": "caballeria-1/moviendo",
    "lopez+": "canon-1/moviendo",
    "art+": "canon-1/moviendo-2"
  };
  var ruta = (h) => h in MOVIDAS ? MOVIDAS[h] : HOJAS[h];
  var imagenes = new Map;
  async function traer(h) {
    for (let intento = 0;; intento++) {
      try {
        const i = new Image;
        const carga = new Promise((bien, mal) => {
          i.onload = bien;
          i.onerror = () => mal(new Error("sin imagen"));
        });
        i.src = `pruebas/arte/${ruta(h)}.png?v=${VERSION}${intento ? "&otra=" + intento : ""}`;
        await carga;
        imagenes.set(h, i);
        return;
      } catch (e) {
        if (intento >= 4)
          throw new Error(`no se pudo cargar ${ruta(h)}.png`, { cause: e });
        await new Promise((r) => setTimeout(r, 400 * (intento + 1)));
      }
    }
  }
  function img(h) {
    const i = imagenes.get(h);
    if (!i)
      throw new Error(`falta la imagen ${h}`);
    return i;
  }
  var T = 96;
  var M = T / 2;
  var Q = T / 4;
  var TINTA = "#2e1c10";
  var FUERZA = { dr: ["#6fbf72", "#2f8a4b", "#1f6037"], ht: ["#e2705a", "#b8342e", "#7d1f20"] };
  var FLECHA = [".##########.", "#hhhhhhhhho#", "#hooooooood#", "#hooooooood#", ".#hooooood#.", "..#hooood#..", "...#hood#...", "....#hd#....", ".....##....."];
  var ORO = { "#": TINTA, h: "#ffe680", o: "#f7c52e", d: "#b97a1e" };
  var HOMBRE = { w: 84, h: 84, sobra: 12, medio: 15, alto: 60, baja: 0 };
  var CANON = { w: 176, h: 136, sobra: 38, medio: 28, alto: 76, baja: 20 };
  var JINETE = { w: 85, h: 85, sobra: 5, medio: 20, alto: 80, baja: 5 };
  var FILAS = { tono: 0, enviado: 8, nuestro: 16, imbert: 24 };
  var PERSONA = { n: 92, sobra: 16 };
  var CARAS = { viejo: 0, tono: 1, lopez: 2, imbert: 3, enviado: 4 };
  var molde = (u) => u.type === "art" ? CANON : u.type === "cav" ? JINETE : HOMBRE;
  var hojaDe = (u) => u.type === "art" ? u.quien === "lopez" ? "lopez" : "art" : u.type === "inf" ? u.side === "dr" ? "tir" : "inf" : u.type;
  var CASAS = [
    { x: 0, y: 1, lado: 3, img: [312, 190, 180], pie: [96, 178] },
    { x: 1, y: 7, lado: 2, img: [157, 153, 129], pie: [80, 128] },
    { x: 1, y: 10, lado: 2, img: [0, 155, 145], pie: [76, 141] }
  ];
  var FUERTE = { fondo: 0, delante: 1, salida: 2, w: 288, h: 170, pie: [144, 169] };
  var CRUZ = { x: 1448, w: 17, h: 22 };
  var PLANTAS = { palma: [0, 83, 41], arbol: [85, 92, 45], arbusto: [179, 48, 24], hierba: [229, 37, 18] };
  var VIENTO = { palma: [100, 4, 2.4, 4200], arbol: [88, 20, 1.8, 4800], arbusto: [113, 79, 1.5, 3400], hierba: [113, 76, 2.4, 3000] };
  var dobla = (k) => {
    const [base, cima] = VIENTO[k];
    return Array.from({ length: 124 }, (_, f) => Math.max(0, (base - f) / (base - cima)) ** 1.5);
  };
  var DOBLA = { palma: dobla("palma"), arbol: dobla("arbol"), arbusto: dobla("arbusto"), hierba: dobla("hierba") };
  var MATAS = [
    ...CASILLAS.filter((c) => c.t === "w").flatMap(({ x, y }, i) => x >= VW - 2 || y === VH - 1 ? [{ k: i % 2 ? "palma" : "arbol", x: x + 0.38, y: y + 0.38 }, { k: "arbusto", x: x + 0.45, y: y + 0.85 }] : [{ k: "arbusto", x: x + 0.3, y: y + 0.4 }, { k: "hierba", x: x + 0.85, y: y + 0.35 }, { k: "arbusto", x: x + 0.6, y: y + 0.9 }]),
    ...CASILLAS.filter((c) => c.t === "." && c.x >= PUEBLO && (c.x * 5 + c.y * 11) % 19 === 3).map(({ x, y }) => ({ k: "hierba", x: x + 0.7, y: y + 0.3 })),
    { k: "arbol", x: 0.4, y: 9.5 },
    { k: "palma", x: 0.4, y: 5.4 },
    { k: "arbusto", x: 2.6, y: 9.6 },
    { k: "arbusto", x: 0.6, y: 12.5 }
  ];
  var SOMBRA = [6, 9, 11, 11, 9, 6];
  var TUMBAS = [[0.2, 0.25], [0.6, 0.15], [0.15, 0.7], [0.85, 0.85]];
  function lienzoNuevo() {
    const g = document.createElement("canvas").getContext("2d");
    if (!g)
      throw new Error("el navegador no puede dibujar en canvas");
    return g;
  }
  function crearCampo(cv, pantalla, caja, op) {
    let g = pantalla;
    const COMODA = 56, CERCA = 72, MAXIMO = 200, AIRE = 28, BOTONES = 60;
    let z = 1, cx = 0.5, cy = 0.5, vw = 0, vh = 0, mw = 1, mh = 1, justo = 1, tw = 64, th = 32, lift = 24, ox = 0, oy = 0;
    let plano = op.plano;
    let vida = 0, ultimas = [], miras = [], cargado = false, solo = false, vuela = false;
    const dpr = () => window.devicePixelRatio || 1;
    const px = (n) => Math.round(n * dpr()) / dpr();
    const escala = () => {
      const r = dpr(), e = tw * r / (plano ? 74 : T), n = r >= 2 ? 2 : 1;
      return (e >= 1 && !vuela ? Math.round(e * n) / n : e) / r;
    };
    function camara() {
      justo = plano ? Math.min(vw / H, (vh - BOTONES) / VH) : Math.min(vw / ((VW + VH) / 2), vh / ((VW + VH) / 4 + 2));
      z = Math.max(1, Math.min(z, Math.max(1, MAXIMO / justo)));
      tw = justo * z;
      th = tw / 2;
      lift = plano ? 0 : tw / 4;
      const alto = plano ? BOTONES : th * 2.6;
      mw = plano ? H * tw : (VW + VH) * tw / 2;
      mh = plano ? VH * tw + alto : (VW + VH) * th / 2 + alto + th * 0.6;
      const lim = (c, m, v) => {
        const a = (v / 2 - AIRE) / m;
        return m <= v ? 0.5 : Math.max(a, Math.min(1 - a, c));
      };
      cx = lim(cx, mw, vw);
      cy = lim(cy, mh, vh);
      ox = Math.round(vw / 2 - cx * mw + (plano ? -PUEBLO * tw : VH * tw / 2));
      oy = Math.round(vh / 2 - cy * mh + alto);
    }
    function zoom(n, X = vw / 2, Y = vh / 2) {
      const a = cx + (X - vw / 2) / mw, b = cy + (Y - vh / 2) / mh;
      z = n;
      camara();
      cx = a - (X - vw / 2) / mw;
      cy = b - (Y - vh / 2) / mh;
      camara();
      botones();
      op.repinta();
    }
    function mueve(dx, dy) {
      cx -= dx / mw;
      cy -= dy / mh;
      camara();
      op.repinta();
    }
    function botones() {
      op.botones.menos.disabled = op.botones.todo.disabled = z <= 1.001;
      op.botones.mas.disabled = tw >= MAXIMO - 0.5;
      op.botones.vista.innerHTML = plano ? '<i class="ico diagonal"></i><span>Diagonal</span>' : '<i class="ico arriba"></i><span>Desde arriba</span>';
    }
    const comoda = () => plano ? 40 : COMODA, cerca = () => plano ? 46 : CERCA;
    function cambia() {
      const [a, b] = casillaEn(vw / 2, vh / 2);
      plano = !plano;
      z = 1;
      camara();
      if (justo < comoda())
        z = cerca() / justo;
      cx = cy = 0.5;
      camara();
      const [x, y] = punto(a, b);
      cx += (x - vw / 2) / mw;
      cy += (y - vh / 2) / mh;
      camara();
      botones();
      op.alCambiarVista(plano);
      op.repinta();
    }
    let abierto = false;
    function mide() {
      const r = dpr();
      vw = caja.clientWidth;
      vh = caja.clientHeight;
      cv.style.width = vw + "px";
      cv.style.height = vh + "px";
      cv.width = Math.round(vw * r);
      cv.height = Math.round(vh * r);
      if (!vw || !vh)
        return;
      const antes = z > 1.001 ? tw : 0;
      camara();
      if (abierto && antes) {
        z = antes / justo;
        camara();
      }
      if (!abierto) {
        abierto = true;
        z = justo >= comoda() ? 1 : cerca() / justo;
        cx = cy = 0.5;
        camara();
        const ps = op.inicio().map((p) => pie(gira(p))), n = ps.length || 1;
        if (ps.length) {
          cx += (ps.reduce((a, p) => a + p[0], 0) / n - vw / 2) / mw;
          cy += (ps.reduce((a, p) => a + p[1], 0) / n - vh / 2) / mh;
          camara();
        }
      }
      botones();
      op.repinta();
    }
    const punto = (X, Y, h = 0) => plano ? [ox + X * tw, oy + Y * tw] : [ox + (X - Y) * tw / 2, oy + (X + Y) * th / 2 - h * lift];
    function casillaEn(x, y) {
      if (plano)
        return [(x - ox) / tw, (y - oy) / tw];
      const a = (x - ox) / (tw / 2), b = (y - oy) / (th / 2);
      return [(a + b) / 2, (b - a) / 2];
    }
    const cara = (X, Y, h) => [punto(X, Y, h), punto(X + 1, Y, h), punto(X + 1, Y + 1, h), punto(X, Y + 1, h)];
    function suelo(p) {
      const x0 = Math.floor(p.x), y0 = Math.floor(p.y), a = p.x - x0, b = p.y - y0, n = (x, y) => tipo(x, y) === null ? 0 : nivel(x, y);
      return (n(x0, y0) * (1 - a) + (a ? n(x0 + 1, y0) * a : 0)) * (1 - b) + (b ? (n(x0, y0 + 1) * (1 - a) + (a ? n(x0 + 1, y0 + 1) * a : 0)) * b : 0);
    }
    const pie = (q, u) => {
      if (plano) {
        const [x, y] = punto(q.x + 0.5, q.y + 0.86);
        return [x, y - (u?.type === "art" ? 18 * escala() : 0)];
      }
      const [x, y] = punto(q.x + 0.5, q.y + 0.5, suelo(q));
      return [x, y + th * 0.18];
    };
    const traza = (pts) => {
      g.beginPath();
      pts.forEach((p, i) => {
        if (i)
          g.lineTo(p[0], p[1]);
        else
          g.moveTo(p[0], p[1]);
      });
      g.closePath();
    };
    const linea = (p, q, col, n) => {
      g.beginPath();
      g.moveTo(p[0], p[1]);
      g.lineTo(q[0], q[1]);
      g.strokeStyle = col;
      g.lineWidth = n;
      g.stroke();
    };
    const lados = ([n, e, s, o]) => [[0, -1, n, e], [1, 0, e, s], [0, 1, s, o], [-1, 0, o, n]];
    function texto(t, x, y, n, col = "#fff", donde = "center") {
      g.font = `700 ${n * 1.3}px Charm,Georgia,serif`;
      g.textAlign = donde;
      g.textBaseline = "middle";
      g.lineWidth = 3;
      g.lineJoin = "round";
      g.strokeStyle = "rgba(20,28,24,.9)";
      g.strokeText(String(t), x, y);
      g.fillStyle = col;
      g.fillText(String(t), x, y);
    }
    function dibujo({ x, y, t }) {
      if (t === "t")
        return ["agua", (x + y) % 4, 4];
      if (t === "~")
        return ["agua", Math.floor(vida / 170) % 16, x % 2 + 2 * (y % 2)];
      if (t === "r" || t === "fuerte") {
        const pasto = (a, b) => {
          const v = tipo(a, b);
          return v !== null && v !== "r" && v !== "fuerte";
        };
        return ["suelo", (pasto(x, y - 1) ? 1 : 0) + (pasto(x + 1, y) ? 2 : 0) + (pasto(x, y + 1) ? 4 : 0) + (pasto(x - 1, y) ? 8 : 0), 4 + (x + y * 3) % 4];
      }
      return ["suelo", x % 4 + 4 * ((x * 7 + y * 3) % 4), y % 4];
    }
    function piso(q) {
      const { x, y, t } = q, s = tw / T, pts = cara(x, y, nivel(x, y)), [n, e, , o] = pts, [de, i, j] = dibujo(q);
      traza(pts);
      g.fillStyle = t === "t" ? "#805b39" : t === "~" ? "#447870" : t === "r" || t === "fuerte" ? "#c2a066" : "#86a84a";
      g.fill();
      g.drawImage(img(de), i * T, j * M, T, M, o[0], n[1], tw, th);
      if (t !== "~")
        return;
      if (tipo(x, y - 1) !== null && tipo(x, y - 1) !== "~")
        linea([n[0], n[1] + s], [e[0], e[1] + s], "rgba(208,224,204,.75)", 2 * s);
      if (tipo(x - 1, y) !== null && tipo(x - 1, y) !== "~")
        linea([n[0], n[1] + s], [o[0], o[1] + s], "rgba(208,224,204,.75)", 2 * s);
    }
    function cuadro(q) {
      const { x, y, t } = q, [a, b] = punto(x, y), n = tw, muro = tile(y, PUEBLO + H - 1 - x) === "#";
      if (a > vw || b > vh || a + n < 0 || b + n < 0)
        return;
      const x0 = px(a), y0 = px(b), w = px(a + n) - x0, h = px(b + n) - y0;
      if (muro) {
        g.fillStyle = "#5a3a22";
        g.fillRect(x0, y0, w, h);
        g.fillStyle = "#a5835a";
        g.fillRect(x0, y0, w, h * 0.72);
        g.fillStyle = "#7d5d3b";
        for (let i = 0;i < 6; i++)
          g.fillRect(x0 + (i + 0.15) * w / 6, y0 + h * 0.74, w / 9, h * 0.24);
        return;
      }
      g.save();
      g.beginPath();
      g.rect(x0, y0, w, h);
      g.clip();
      g.fillStyle = t === "t" ? "#805b39" : t === "~" ? "#447870" : t === "r" || t === "fuerte" ? "#c2a066" : "#86a84a";
      g.fillRect(x0, y0, w, h);
      g.transform(n / T, -n / T, n / M, n / M, a - n / 2, b + n / 2);
      const [de, i, j] = dibujo(q);
      g.drawImage(img(de), i * T, j * M, T, M, 0, 0, T, M);
      g.restore();
      if (t === "t") {
        g.strokeStyle = "rgba(20,16,10,.65)";
        g.lineWidth = Math.max(2, n * 0.07);
        g.strokeRect(x0 + n * 0.05, y0 + n * 0.05, w - n * 0.1, h - n * 0.1);
      }
      g.strokeStyle = "rgba(30,40,20,.16)";
      g.lineWidth = 1;
      g.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
    }
    function paredes({ x, y, t }) {
      const h = nivel(x, y), [, e, s, o] = cara(x, y, h), k = tw / T, col = (".wc".includes(t) ? 0 : 8) + (x * 3 + y * 5) % 8;
      [[nivel(x, y + 1), o, s, 0], [nivel(x + 1, y), s, e, 1]].forEach(([v, p, q, tono]) => {
        const n = (h - v) * lift;
        if (n <= 0)
          return;
        g.save();
        traza([p, q, [q[0], q[1] + n], [p[0], p[1] + n]]);
        g.clip();
        g.drawImage(img("suelo"), col * M, M * 8 + tono * (Q + 88), M, Q + 88, p[0], Math.min(p[1], q[1]), M * k, (Q + 88) * k);
        g.restore();
      });
    }
    function cantos({ x, y, t }) {
      if (t === "~")
        return;
      const h = nivel(x, y);
      lados(cara(x, y, h)).forEach(([dx, dy, p, q]) => {
        const v = nivel(x + dx, y + dy);
        if (tipo(x + dx, y + dy) === null || v === h)
          return;
        linea(p, q, v < h ? "rgba(255,246,205,.45)" : "rgba(20,28,20,.45)", v < h ? 1.5 : 3);
      });
    }
    function casa({ x, y, lado: n, img: [de, w, h], pie: [a, b] }) {
      const s = escala(), [X, Y] = punto(x + n / 2, y + n / 2);
      g.drawImage(img("edificios"), de, 0, w, h, px(X - a * s), px(Y + (n * 16 - b) * s), w * s, h * s);
    }
    function fuerte(f, capa) {
      const { w, h, pie: [a, b] } = FUERTE, s = tw / T, [X, Y] = punto(f.x + 3, f.y + 3);
      g.drawImage(img("fuerte"), capa * w, 0, w, h, px(X - a * s), px(Y - b * s), w * s, h * s);
    }
    function casillas(cuales) {
      for (const q of cuales) {
        if (plano) {
          if (q.x >= PUEBLO)
            cuadro(q);
          continue;
        }
        const [a, , b] = cara(q.x, q.y, 0);
        if (a[0] < -tw || a[0] > vw + tw || b[1] < -th || a[1] > vh + th * 2)
          continue;
        piso(q);
        paredes(q);
        cantos(q);
      }
    }
    const capa = lienzoNuevo();
    let encuadreVisto = "", encuadreGuardado = "";
    function terreno() {
      const r = dpr(), ahora = [tw, ox, oy, cv.width, cv.height, r, plano].join(), quieta = ahora === encuadreVisto;
      encuadreVisto = ahora;
      casillas(RIO);
      if (!quieta)
        return casillas(TIERRA);
      if (encuadreGuardado !== ahora) {
        capa.canvas.width = cv.width;
        capa.canvas.height = cv.height;
        capa.setTransform(r, 0, 0, r, 0, 0);
        capa.imageSmoothingEnabled = false;
        capa.lineJoin = "round";
        g = capa;
        try {
          casillas(TIERRA);
        } finally {
          g = pantalla;
        }
        encuadreGuardado = ahora;
      }
      g.drawImage(capa.canvas, 0, 0, cv.width / r, cv.height / r);
    }
    function marcar({ fuego, metralla, pasos, apuntada, pequenas, marcos }) {
      const casilla = (p) => {
        const q = gira(p);
        return cara(q.x, q.y, nivel(q.x, q.y));
      };
      const zona = (set, relleno, borde) => {
        const mias = new Set([...set].map((k) => {
          const q = gira(deClave(k));
          return clave(q.x, q.y);
        }));
        mias.forEach((k) => {
          const { x, y } = deClave(k), pts = cara(x, y, nivel(x, y));
          traza(pts);
          g.fillStyle = relleno;
          g.fill();
          lados(pts).forEach(([dx, dy, p, q]) => {
            if (!mias.has(clave(x + dx, y + dy)))
              linea(p, q, borde, 2);
          });
        });
      };
      zona(fuego, "rgba(214,30,44,.34)", "#c01626");
      zona(metralla, "rgba(214,30,44,.34)", "#ffe08a");
      pasos.forEach((p) => {
        const pts = casilla(p), [n, , s] = pts, m = [(n[0] + s[0]) / 2, (n[1] + s[1]) / 2], k = pequenas ? 0.4 : 0.96;
        traza(pts.map((q) => [m[0] + (q[0] - m[0]) * k, m[1] + (q[1] - m[1]) * k]));
        g.fillStyle = pequenas ? "rgba(255,255,255,.75)" : "rgba(255,255,255,.4)";
        g.fill();
        if (!pequenas) {
          g.strokeStyle = "rgba(255,255,255,.75)";
          g.lineWidth = 1;
          g.stroke();
        }
      });
      const marco = ({ p, col, ancho }) => {
        traza(casilla(p));
        g.strokeStyle = "rgba(20,28,24,.55)";
        g.lineWidth = ancho + 2;
        g.stroke();
        g.strokeStyle = col;
        g.lineWidth = ancho;
        g.stroke();
      };
      marcos.forEach(marco);
      if (apuntada) {
        traza(casilla(apuntada));
        g.fillStyle = "rgba(255,255,255,.4)";
        g.fill();
        marco({ p: apuntada, col: "#1c4a86", ancho: 3 });
      }
    }
    function tapa({ k, x, y }, X, Y, piezas, marcadas) {
      if (plano)
        return false;
      const [, w, eje] = PLANTAS[k], s = escala(), bajo = k === "arbusto" || k === "hierba";
      const a = X - (eje - 8) * s, b = X + (w - eje - 8) * s, c = Y - (bajo ? 34 : 112) * s, d = Y - (bajo ? 2 : 14) * s;
      const detras = (q) => q.x + q.y + 1 < x + y + 0.35;
      return piezas.some((o) => {
        const q = gira(o.p);
        if (!detras(q))
          return false;
        const [l, t, r, m] = silueta(o);
        return l < b && r > a && t < d && m > c;
      }) || marcadas.some((p) => {
        const q = gira(p), [l, t] = pie(q);
        return detras(q) && l > a && l < b && t > c && t < d;
      });
    }
    function mata(m, piezas, marcadas) {
      const { k, x, y } = m, [a, w, eje] = PLANTAS[k], s = escala(), [X, Y] = punto(x, y), [, , ladeo, dura] = VIENTO[k];
      if (X < -99 * s || X > vw + 99 * s || Y < 0 || Y > vh + 130 * s)
        return;
      const t = vida / dura * 2 * Math.PI - x * 0.8 - y * 0.3, soplo = op.quieto ? 0 : ladeo * (0.25 + 0.55 * Math.sin(t) + 0.2 * Math.sin(t * 1.7 + x));
      const izq = px(X - eje * s), arriba = Y - 118 * s, r = dpr(), curva = DOBLA[k], corre = (f) => Math.round(soplo * (curva[f] ?? 0) * s * r) / r;
      if (tapa(m, X, Y, piezas, marcadas))
        g.globalAlpha = 0.38;
      for (let i = 0, j = 0;i < 124; i = j) {
        const d = corre(i);
        for (j = i + 1;j < 124 && corre(j) === d; )
          j++;
        const y0 = px(arriba + i * s), y1 = px(arriba + j * s);
        if (y1 > y0)
          g.drawImage(img("plantas"), a, i, w, j - i, izq + d, y0, w * s, y1 - y0);
      }
      g.globalAlpha = 1;
    }
    function cruz(X, Y) {
      const s = escala();
      g.drawImage(img("edificios"), CRUZ.x, 0, CRUZ.w, CRUZ.h, px(X - CRUZ.w / 2 * s), px(Y - (CRUZ.h - 2) * s), CRUZ.w * s, CRUZ.h * s);
    }
    function silueta({ u, p }) {
      const m = molde(u), s = escala(), [x, y] = pie(gira(p), u);
      return [x - m.medio * s, y - m.alto * s, x + m.medio * s, y + m.baja * s];
    }
    function respira(u) {
      if (op.quieto)
        return 0;
      const t = vida + u.id * 1130;
      if (u.type !== "cav")
        return Math.floor(t / (300 + u.id % 3 * 40)) % 8;
      const k = Math.floor(t / 170) % 24;
      return k < 8 ? k : k < 15 ? 14 - k : 0;
    }
    const visible = (q) => Math.max(0, Math.min(1, 1 - (q.x - (VW - 1)) / 1.5));
    function cuadroDe({ u, rumbo, gesto }) {
      const movida = gesto && imagenes.get(`${hojaDe(u)}+`);
      if (solo && !gesto && hojaDe(u) === "lopez")
        return [img("solo"), { fila: 0, col: respira(u) }];
      return movida ? [movida, gesto.pose] : [img(hojaDe(u)), { fila: lado(u, rumbo), col: respira(u) }];
    }
    function orilla(q) {
      if (plano)
        return;
      const [, e, sur, o] = cara(Math.round(q.x), Math.round(q.y), 0), lejos = 200 * escala();
      traza([[o[0] - lejos, o[1] - lejos * 2], [o[0] - lejos, o[1]], o, sur, e, [e[0] + lejos, e[1]], [e[0] + lejos, e[1] - lejos * 2]]);
      g.clip();
    }
    function sombra(X, Y, filas, sube) {
      const s = escala();
      g.fillStyle = "rgba(20,30,16,.30)";
      filas.forEach((a, i) => g.fillRect(Math.round(X) - a * s, Math.round(Y) + (i - sube) * s, 2 * a * s, s));
    }
    function pieza(o) {
      const { u, p, tenue, gesto } = o, [hoja, { fila, col }] = cuadroDe(o);
      const q = gira(p), m = molde(u), s = escala(), [X0, Y] = pie(q, u), X = X0 + (gesto?.sacude ?? 0) * s, t = tipo(Math.round(q.x), Math.round(q.y)), v = visible(q);
      if (!v)
        return;
      g.save();
      g.globalAlpha = v * (!tenue ? 1 : u.side === "dr" ? 0.5 : 0.72) * (gesto?.alfa ?? 1);
      const agua = t === "~", x0 = Math.round(X - m.w * s / 2), y0 = Math.round(Y - (m.h - m.sobra) * s), hondo = agua ? 15 : 0;
      if (t === "t")
        orilla(q);
      if (!agua && u.type === "cav")
        sombra(X, Y, [9, 14, 17, 19, 20, 20, 19, 17, 14, 9], 9);
      else if (!agua && u.type !== "art")
        sombra(X, Y, SOMBRA, 4);
      const h = hondo ? m.h - m.sobra - hondo : m.h;
      const figura = () => g.drawImage(hoja, col * m.w, fila * m.h, m.w, h, x0, y0 + hondo * s, m.w * s, h * s);
      figura();
      if (o.brilla) {
        g.save();
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = 0.45;
        figura();
        g.restore();
      }
      if (agua) {
        const n = (u.type === "cav" ? 22 : 13) + Math.floor(vida / 680) % 2, x = Math.round(X), y = Math.round(Y);
        g.fillStyle = "rgba(208,224,204,.85)";
        [[-n, 0, 4], [n - 4, 0, 4], [-n + 3, 2, 6], [n - 9, 2, 6], [-n + 9, 3, 2 * n - 18]].forEach(([a, b, c]) => g.fillRect(x + a * s, y + b * s, c * s, s));
      }
      g.restore();
    }
    function humo(o) {
      const e = o.gesto && encima(o.u, o.gesto.pose), hoja = imagenes.get(`${hojaDe(o.u)}+`);
      if (!e || !hoja)
        return;
      const m = molde(o.u), s = escala(), [X, Y] = pie(gira(o.p), o.u);
      g.drawImage(hoja, e.col * m.w, e.fila * m.h, m.w, m.h, Math.round(X - m.w * s / 2), Math.round(Y - (m.h - m.sobra) * s), m.w * s, m.h * s);
    }
    const pixel = () => {
      const r = dpr();
      return Math.max(Math.round(r), Math.round(escala() * r * 1.4)) / r;
    };
    let hecha = null;
    function flecha() {
      if (hecha)
        return hecha;
      const f = lienzoNuevo();
      f.canvas.width = FLECHA[0].length;
      f.canvas.height = FLECHA.length;
      FLECHA.forEach((fila, j) => [...fila].forEach((c, i) => {
        const col = ORO[c];
        if (col) {
          f.fillStyle = col;
          f.fillRect(i, j, 1, 1);
        }
      }));
      return hecha = f;
    }
    function rotulo({ u, p, fuerza, lista, caida, barra }) {
      const q = gira(p), v = visible(q);
      if (!v || caida)
        return;
      const [X, Y] = pie(q, u), s = escala(), n = pixel(), x = px(X - 11 * n), con = barra || fuerza < 10;
      const y = px(Y - (molde(u).alto + 1) * s - 7 * n);
      g.globalAlpha = v;
      if (con) {
        const raya = (col, a, b, w, h) => {
          g.fillStyle = col;
          g.fillRect(x + a * n, y + b * n, w * n, h * n);
        };
        raya(TINTA, 1, 0, 20, 7);
        raya(TINTA, 0, 1, 22, 5);
        raya("#efe0b8", 1, 1, 20, 5);
        raya("#cdb98a", 1, 5, 20, 1);
        const [claro, medio, oscuro] = FUERZA[u.side], va = 2 * Math.max(0, Math.ceil(fuerza));
        raya(medio, 1, 1, va, 5);
        raya(claro, 1, 1, va, 1);
        raya(oscuro, 1, 5, va, 1);
        if (va && va < 20)
          raya(TINTA, 1 + va, 1, 1, 5);
      }
      if (fuerza < 10)
        texto(fuerza, x + 23 * n, y + 3.5 * n, Math.max(12, 13 * s), "#fff3d6", "left");
      if (lista) {
        const sube = op.quieto ? 0 : Math.floor(vida / 500) % 2, izq = px(X - 6 * n), arriba = px((con ? y : Y - (molde(u).alto + 3) * s) - (10 + sube) * n);
        const { canvas: f } = flecha();
        g.drawImage(f, izq, arriba, f.width * n, f.height * n);
      }
      g.globalAlpha = 1;
    }
    const centroMira = (u) => {
      const [x, y] = pie(gira(u), u);
      return [x, y - (u.type === "cav" ? 40 : 30) * escala()];
    };
    function mira(u, elegido) {
      const [x, y] = centroMira(u), n = Math.max(10, Math.min(18, tw * 0.16));
      const trazo = (col, ancho) => {
        g.strokeStyle = col;
        g.lineWidth = ancho;
        g.beginPath();
        g.arc(x, y, n, 0, 7);
        g.stroke();
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => linea([x + a * n * 0.45, y + b * n * 0.45], [x + a * n * 1.35, y + b * n * 1.35], col, ancho));
      };
      g.fillStyle = "rgba(224,32,46,.6)";
      g.beginPath();
      g.arc(x, y, n, 0, 7);
      if (elegido)
        g.fill();
      trazo("#1b211e", 4);
      trazo(elegido ? "#fff" : "#ff3b46", 2);
    }
    function pisa({ puesto = 0, canon, ...p }) {
      const [x, y] = pie(gira(p)), s = escala(), [a, b] = PUESTOS[canon ?? "tono"], k = canon ? 1 : puesto;
      return [x + a * s * k, y + (b - (plano ? 18 : 0)) * s * k];
    }
    function actor(a) {
      const q = gira(a), s = escala(), [X, Y] = pisa(a), { n, sobra } = PERSONA;
      const { fila, col } = persona(a.rumbo, a.d, op.quieto ? 0 : Math.floor(vida / 320 + FILAS[a.k] * 0.4));
      g.save();
      g.globalAlpha = visible(q);
      if (tipo(Math.round(q.x), Math.round(q.y)) === "t")
        orilla(q);
      sombra(X, Y, SOMBRA, 4);
      g.drawImage(img("gente"), col * n, (FILAS[a.k] + fila) * n, n, n, Math.round(X - n / 2 * s), Math.round(Y - (n - sobra) * s), n * s, n * s);
      g.restore();
    }
    function retrato(g, k) {
      g.clearRect(0, 0, 64, 64);
      if (cargado)
        g.drawImage(img("caras"), CARAS[k] * 64, 0, 64, 64, 0, 0, 64, 64);
    }
    function busto(g, u) {
      const n = g.canvas.width;
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, n, n);
      if (!cargado)
        return;
      const h = hojaDe(u);
      if (h === "lopez")
        return void g.drawImage(img("caras"), CARAS.lopez * 64, 0, 64, 64, 0, 0, n, n);
      const m = molde(u), art = u.type === "art", cav = u.type === "cav", lado = cav ? 48 : 36;
      const x = m.w / 2 + (art ? PUESTOS.lopez[0] : 0) - lado / 2, y = m.h - m.sobra - (cav ? m.alto : 63) + (art ? PUESTOS.lopez[1] : 0);
      g.drawImage(img(h), x, (u.side === "dr" ? 0 : 1) * m.h + y, lado, lado, 0, 0, n, n);
    }
    function pinta(c) {
      const actores = c.escena?.actores ?? [];
      ultimas = c.piezas;
      solo = !!c.escena?.solo;
      miras = (!plano && c.marcas?.blancos || []).map(({ u }) => {
        const [x, y] = centroMira(u);
        return { u, x, y };
      });
      const r = dpr();
      g.setTransform(r, 0, 0, r, 0, 0);
      g.clearRect(0, 0, vw, vh);
      g.imageSmoothingEnabled = false;
      if (!cargado)
        return texto("Cargando…", vw / 2, vh / 2, 18);
      if (c.temblor)
        g.translate((Math.random() - 0.5) * c.temblor, (Math.random() - 0.5) * c.temblor);
      terreno();
      if (c.marcas)
        marcar(c.marcas);
      const cosas = [];
      const pon = (d, x, f) => {
        cosas.push({ d, x, f });
      };
      if (!plano)
        CASAS.forEach((h) => pon(-9 + h.x + h.y, h.x, () => casa(h)));
      if (!plano)
        FUERTES.forEach((f) => {
          const d = f.x + f.y;
          pon(d + 1.5, f.x, () => fuerte(f, FUERTE.fondo));
          pon(d + 2.5, f.x, () => fuerte(f, FUERTE.delante));
          pon(d + 3.5, f.x, () => fuerte(f, FUERTE.salida));
        });
      const marcadas = [...c.marcas ? c.marcas.pasos : [], ...actores];
      if (plano)
        CASILLAS.filter((q) => q.t === "w").forEach((q) => pon(-9 + q.y, q.x, () => mata({ k: "arbusto", x: q.x + 0.5, y: q.y + 0.85 }, c.piezas, marcadas)));
      else
        MATAS.forEach((m) => pon(m.x < PUEBLO ? -8 + m.x + m.y : m.x + m.y - 1, m.x, () => mata(m, c.piezas, marcadas)));
      CASILLAS.filter((q) => q.t === "c").forEach((q) => TUMBAS.forEach(([a, b]) => pon(plano ? -9 : q.x + q.y + a + b - 1, q.x, () => {
        const [X, Y] = punto(q.x + a, q.y + b);
        cruz(X, Y);
      })));
      const hondura = (q) => {
        if (plano)
          return q.y;
        const f = enFuerte(Math.round(q.x), Math.round(q.y));
        return q.x + q.y + (f && q.x < f.x + 1 ? 0.6 : 0);
      };
      c.piezas.forEach((o) => {
        const q = gira(o.p);
        pon(hondura(q) - (o.caida ? 0.4 : 0), q.x, () => pieza(o));
      });
      actores.forEach((a) => {
        const q = gira(a);
        pon(hondura(q) + (a.puesto ? -0.1 : 0.1), q.x, () => actor(a));
      });
      const s = tw / (plano ? 64 : T), letra = Math.max(11, Math.min(18, 13 * tw / 64));
      c.fuertes.forEach(({ p, nombre, tomado }) => {
        const q = gira(p), [X, Y] = plano ? punto(q.x + 0.5, q.y + 1.42) : punto(q.x + 2, q.y + 2);
        pon(plano ? -0.5 : q.x + q.y + 1.9, q.x, () => texto((tomado ? "✕ " : "") + nombre, X, Y - 9 * s, letra, tomado ? "#ff9a90" : "#ffe9a8"));
      });
      const [sx, sy] = plano ? punto(PUEBLO + 1.4, CENTRO + 0.5) : punto(PUEBLO, CENTRO - 0.9);
      pon(-0.5, 0, () => texto("SANTIAGO", sx, sy, letra * 1.15, "#ffe9a8"));
      cosas.sort((a, b) => a.d - b.d || a.x - b.x).forEach((o) => o.f());
      c.piezas.forEach(humo);
      c.fuertes.forEach(({ p, tomado }) => {
        const q = gira(p);
        if (tomado) {
          traza(cara(q.x - 1, q.y - 1, 0).map((_, i) => punto(q.x + (i === 1 || i === 2 ? 2 : -1), q.y + (i >= 2 ? 2 : -1))));
          g.strokeStyle = "#e0202e";
          g.lineWidth = 4;
          g.stroke();
        }
      });
      const [wx, wy] = plano ? punto(VW - 0.75, VH - 0.25) : punto(VW + 0.7, VH / 2 + 0.5);
      texto(plano ? "Oeste →" : "Oeste ↘", wx, wy, letra);
      if (!c.escena)
        c.piezas.forEach(rotulo);
      if (!plano)
        c.marcas?.blancos.forEach((b) => mira(b.u, b.elegido));
      c.efectos.forEach((f) => {
        const [X, Y] = pie(gira(f));
        if (f.text !== undefined)
          texto(f.text, X, Y - (30 + 30 * f.a) * s, Math.max(17, 22 * s), f.col);
        else {
          g.globalAlpha = 1 - f.a;
          g.fillStyle = f.col;
          g.beginPath();
          g.arc(X, Y - 26 * s, tw * (0.12 + f.a * f.size * 0.7), 0, 7);
          g.fill();
          g.globalAlpha = 1;
        }
      });
    }
    function sitio(p, u) {
      const [x, y] = pie(gira(p), u), s = escala();
      return { x, arriba: y - (u ? molde(u).alto : 60) * s, abajo: y + 14 * s };
    }
    const toma = () => ({ tw, cx, cy });
    function pon(t, volando = false) {
      vuela = volando;
      z = t.tw / justo;
      cx = t.cx;
      cy = t.cy;
      camara();
      botones();
      op.repinta();
    }
    function encuadre(ps, base, zoom, alto) {
      const antes = toma(), r = dpr(), paso = (plano ? 74 : T) / r / (r >= 2 ? 2 : 1);
      const n = Math.max(justo, Math.min(MAXIMO, zoom === 1 ? base : Math.max(paso, Math.round(base * zoom / paso) * paso)));
      z = n / justo;
      cx = cy = 0.5;
      camara();
      const xs = ps.map((p) => pisa(p)[0]), ys = ps.map((p) => pisa(p)[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys);
      cx += ((a + b) / 2 - vw / 2) / mw;
      cy += ((c + d) / 2 - vh * alto) / mh;
      camara();
      const res = { toma: toma(), caben: b - a < vw - tw && d - c < vh * 0.6 };
      z = antes.tw / justo;
      cx = antes.cx;
      cy = antes.cy;
      camara();
      return res;
    }
    function boca(h) {
      const [x, y] = pisa(h), s = escala();
      return { x, arriba: y - 60 * s, abajo: y + 10 * s };
    }
    function falta(ps, libre) {
      const ult = ps[ps.length - 1];
      if (!ult || !vw)
        return [0, 0];
      const eje = (n, v, a, b) => {
        const xs = ps.map(n);
        let lo = Math.min(...xs) - a, hi = Math.max(...xs) + b;
        if (hi - lo > v) {
          const c = n(ult);
          lo = c - Math.min(a, v / 2);
          hi = c + Math.min(b, v / 2);
        }
        return lo < 0 ? -lo : hi > v ? v - hi : 0;
      };
      const alto = Math.min(vh, libre);
      const dx = eje((p) => pie(gira(p))[0], vw, tw * 0.7, tw * 0.7), dy = eje((p) => pie(gira(p))[1], alto, tw * 1.1, tw * 0.45);
      const x = cx, y = cy;
      cx -= dx / mw;
      cy -= dy / mh;
      camara();
      const r = [(x - cx) * mw, (y - cy) * mh];
      cx = x;
      cy = y;
      camara();
      return r;
    }
    const lupa = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    function pintado({ u, p, rumbo }, X, Y) {
      const m = molde(u), s = escala(), [x, y] = pie(gira(p), u), a = Math.floor((X - x) / s + m.w / 2), b = Math.floor((Y - y) / s + m.h - m.sobra);
      if (!lupa || !cargado || a < 0 || b < 0 || a >= m.w || b >= m.h)
        return false;
      lupa.clearRect(0, 0, 1, 1);
      lupa.drawImage(img(hojaDe(u)), respira(u) * m.w + a, lado(u, rumbo) * m.h + b, 1, 1, 0, 0, 1, 1);
      return (lupa.getImageData(0, 0, 1, 1).data[3] ?? 0) > 0;
    }
    function queHay(X, Y) {
      const [a, b] = casillaEn(X, Y), x = Math.floor(a), y = Math.floor(b);
      const dentro = x >= PUEBLO && x < VW && y >= 0 && y < VH, casilla = dentro ? { x: y, y: PUEBLO + H - 1 - x } : null;
      const [blanco] = miras.map((m) => ({ u: m.u, d: Math.hypot(m.x - X, m.y - Y) })).filter((m) => m.d < Math.min(22, tw * 0.27)).sort((m, n) => m.d - n.d);
      if (blanco)
        return { u: blanco.u, casilla: null, justo: true };
      if (plano) {
        const o = ultimas.find(({ p, caida }) => !caida && casilla && p.x === casilla.x && p.y === casilla.y);
        return { u: o ? o.u : null, casilla, justo: true };
      }
      const orden = ultimas.filter((o) => !o.caida).map((o) => ({ o, q: gira(o.p) })).sort((m, n) => n.q.x + n.q.y - m.q.x - m.q.y || n.q.x - m.q.x);
      const encima = orden.find(({ o }) => pintado(o, X, Y)), quien = encima ?? orden.find(({ o }) => {
        const [l, t, r, m] = silueta(o);
        return X > l && X < r && Y > t && Y < m;
      });
      return { u: quien ? quien.o.u : null, casilla, justo: !!encima };
    }
    const dedos = new Map;
    let inicio = [0, 0], arrastra = false;
    let raton = null;
    const donde = (e) => {
      const b = cv.getBoundingClientRect();
      return [e.clientX - b.left, e.clientY - b.top];
    };
    const par = () => {
      const [a = inicio, b = inicio] = [...dedos.values()];
      return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1])) };
    };
    cv.addEventListener("pointerdown", (e) => {
      if (e.button)
        return;
      try {
        cv.setPointerCapture(e.pointerId);
      } catch {}
      dedos.set(e.pointerId, donde(e));
      if (dedos.size === 1) {
        inicio = donde(e);
        arrastra = false;
      } else
        arrastra = true;
    });
    cv.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse") {
        raton = donde(e);
        op.repinta();
      }
      const v = dedos.get(e.pointerId);
      if (!v)
        return;
      const p = donde(e);
      if (dedos.size === 2) {
        const a = par();
        dedos.set(e.pointerId, p);
        const b = par();
        mueve(b.x - a.x, b.y - a.y);
        return zoom(z * b.d / a.d, b.x, b.y);
      }
      if (!arrastra && Math.hypot(p[0] - inicio[0], p[1] - inicio[1]) < 8)
        return;
      arrastra = true;
      dedos.set(e.pointerId, p);
      if (dedos.size === 1)
        mueve(p[0] - v[0], p[1] - v[1]);
    });
    cv.addEventListener("pointerup", (e) => {
      if (dedos.delete(e.pointerId) && !dedos.size) {
        if (!arrastra)
          op.toque(queHay(...inicio));
        arrastra = false;
      }
    });
    cv.addEventListener("pointercancel", (e) => {
      dedos.delete(e.pointerId);
      arrastra = dedos.size > 0;
    });
    cv.addEventListener("pointerleave", () => {
      if (raton) {
        raton = null;
        op.repinta();
      }
    });
    cv.addEventListener("wheel", (e) => {
      e.preventDefault();
      const [x, y] = donde(e);
      zoom(z * Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.006), x, y);
    }, { passive: false });
    op.botones.mas.onclick = () => zoom(z * 1.3);
    op.botones.menos.onclick = () => zoom(z / 1.3);
    op.botones.todo.onclick = () => zoom(1);
    op.botones.vista.onclick = cambia;
    new ResizeObserver(mide).observe(caja);
    mide();
    let ultimo = performance.now();
    if (!op.quieto)
      setInterval(() => {
        const t = performance.now(), dt = t - ultimo;
        ultimo = t;
        if (document.hidden || !cargado)
          return;
        vida += dt;
        op.repinta();
      }, 85);
    const claves = Object.keys(HOJAS), movidas = Object.keys(MOVIDAS);
    const listo = Promise.all(claves.map(traer)).then(() => {
      cargado = true;
      op.repinta();
      movidas.forEach((h) => void traer(h).catch(() => {}));
    });
    const bajoRaton = () => raton && !arrastra ? queHay(...raton) : null;
    return { listo, pinta, bajoRaton, falta, mueve, retrato, busto, sitio, mide, toma, pon, encuadre, boca };
  }

  // src/sonido.ts
  var CAPAS = ["batalla-1-calma", "batalla-2-marcha", "batalla-3-combate"];
  var EFECTOS = ["canon", "metralla", "fusil", "choque", "galope", "paso", "papel", "toque"];
  var NIVEL = { nada: 0, recuerdo: 0, calma: 1, marcha: 2, combate: 3 };
  var LARGO = 64 * 4 * 60 / 88;
  var CAMPO = 24;
  var RECUERDO = 24 * 6 * 0.27;
  function bucle(s, b, vuelta, desde) {
    const extra = b.duration - vuelta > 0.04 ? 1105 / 24000 : 0;
    s.loop = true;
    s.loopStart = extra;
    s.loopEnd = extra + vuelta;
    return extra + desde % vuelta;
  }
  var ANTES = { choque: 0.15, fusil: 0.05 };
  var DE_FABRICA = { musica: 40, efectos: 50, mudo: false };
  function leeVolumen(txt) {
    let o;
    try {
      o = JSON.parse(txt ?? "");
    } catch {
      o = null;
    }
    const v = o && typeof o === "object" ? o : {};
    const n = (x, d) => typeof x === "number" && x >= 0 && x <= 100 ? x : d;
    return { musica: n(v["musica"], DE_FABRICA.musica), efectos: n(v["efectos"], DE_FABRICA.efectos), mudo: v["mudo"] === true };
  }
  var curva = (n) => (n / 100) ** 2;
  function crearSonido(vol) {
    let mesa = null, quiere = "nada", cero = 0, capas = null, suelta = null, ambiente = null, conCampo = false;
    const bytes = new Map, listos = new Map;
    const baja = (n) => {
      let p = bytes.get(n);
      if (!p) {
        p = fetch(`sonido/${n}.mp3`).then((r) => {
          if (!r.ok)
            throw new Error(`${n}: ${r.status}`);
          return r.arrayBuffer();
        });
        p.catch(() => bytes.delete(n));
        bytes.set(n, p);
      }
      return p;
    };
    const trae = (n, ac) => {
      let p = listos.get(n);
      if (!p) {
        const larga = CAPAS.includes(n) || n === "recuerdo" || n === "campo";
        p = baja(n).then(async (b) => {
          bytes.delete(n);
          if (!larga)
            return ac.decodeAudioData(b);
          let lector = ac;
          try {
            lector = new OfflineAudioContext(1, 1, 24000);
          } catch {}
          return lector.decodeAudioData(b);
        });
        p.catch(() => listos.delete(n));
        listos.set(n, p);
      }
      return p;
    };
    const callado = () => vol.mudo || document.hidden;
    const suave = (g, a, seg) => {
      if (mesa)
        g.setTargetAtTime(a, mesa.ac.currentTime, seg);
    };
    const nivelar = () => {
      if (!mesa)
        return;
      suave(mesa.musica.gain, vol.mudo ? 0 : curva(vol.musica), 0.05);
      suave(mesa.efectos.gain, vol.mudo ? 0 : curva(vol.efectos), 0.05);
      suave(mesa.campo.gain, vol.mudo ? 0 : curva(vol.efectos) * 0.6, 0.05);
    };
    const lanza = (b, a, ac, o = {}) => {
      const s = ac.createBufferSource(), v = ac.createGain();
      s.buffer = b;
      v.gain.value = o.g ?? 1;
      s.playbackRate.value = o.ritmo ?? 1;
      let de = o.desde ?? 0;
      if (o.vuelta)
        de = bucle(s, b, o.vuelta, de);
      s.connect(v).connect(a);
      s.start(o.t ?? 0, de);
      return { s, v };
    };
    const apaga = (x, seg) => {
      if (!x || !mesa)
        return;
      const t = mesa.ac.currentTime;
      x.v.gain.cancelScheduledValues(t);
      x.v.gain.setTargetAtTime(0, t, seg / 3);
      x.s.stop(t + seg * 2);
    };
    const mezcla = () => {
      const n = NIVEL[quiere];
      capas?.voces.forEach((x, i) => {
        if (x)
          suave(x.v.gain, i < n ? i === 0 && n === 3 ? 0.75 : 1 : 0, 0.5);
      });
    };
    const sinCapas = () => {
      capas?.voces.forEach((x) => apaga(x, 1));
      capas = null;
    };
    const ponte = () => {
      const m = mesa;
      if (!m || vol.mudo || m.ac.state !== "running")
        return;
      const { ac } = m;
      if (conCampo && !ambiente)
        trae("campo", ac).then((b) => {
          if (conCampo && !ambiente) {
            ambiente = lanza(b, m.campo, ac, { vuelta: CAMPO, g: 0 });
            suave(ambiente.v.gain, 1, 1);
          }
        }).catch(() => {});
      if (NIVEL[quiere] && !capas) {
        apaga(suelta, 1);
        suelta = null;
        const c = capas = { t0: -1, voces: CAPAS.map(() => null) };
        const entra = async (i) => {
          const n = CAPAS[i];
          if (!n)
            return;
          const b = await trae(n, ac);
          if (capas !== c)
            return;
          const t = ac.currentTime + 0.08;
          if (c.t0 < 0)
            c.t0 = t;
          c.voces[i] = lanza(b, m.aparta, ac, { vuelta: LARGO, t, desde: t - c.t0, g: 0 });
          mezcla();
        };
        entra(0).then(() => entra(1)).then(() => entra(2)).catch(() => {
          if (capas === c && c.t0 < 0)
            capas = null;
        });
      } else if (!NIVEL[quiere]) {
        sinCapas();
        if (quiere === "recuerdo" && !suelta)
          trae("recuerdo", ac).then((b) => {
            if (quiere === "recuerdo" && !suelta)
              suelta = lanza(b, m.aparta, ac, { vuelta: RECUERDO, t: ac.currentTime + 0.05, desde: cero ? (performance.now() - cero) / 1000 + 0.05 : 0, g: 1.2 });
          }).catch(() => {});
        if (quiere === "nada") {
          apaga(suelta, 1);
          suelta = null;
        }
      }
      mezcla();
    };
    const despierta = () => {
      if (callado())
        return;
      try {
        if (!mesa) {
          const ac = new AudioContext, c = ac.createDynamicsCompressor(), g = (a) => {
            const o = ac.createGain();
            o.connect(a);
            return o;
          };
          c.threshold.value = -10;
          c.connect(ac.destination);
          const musica = g(c);
          mesa = { ac, musica, aparta: g(musica), efectos: g(c), campo: g(c) };
          musica.gain.value = curva(vol.musica);
          mesa.efectos.gain.value = curva(vol.efectos);
          mesa.campo.gain.value = curva(vol.efectos) * 0.6;
          EFECTOS.forEach((n) => void trae(n, ac).catch(() => {}));
          ac.onstatechange = () => {
            if (ac.state === "running")
              ponte();
          };
        }
        if (mesa.ac.state !== "running")
          mesa.ac.resume().catch(() => {});
        else
          ponte();
      } catch {}
    };
    const escucha = () => {
      for (const e of ["pointerup", "keydown", "click"])
        document.addEventListener(e, despierta, true);
    };
    document.addEventListener("visibilitychange", () => {
      if (!mesa)
        return;
      if (document.hidden)
        mesa.ac.suspend().catch(() => {});
      else if (!vol.mudo)
        mesa.ac.resume().catch(() => {});
    });
    escucha();
    function suena(n, { en = 0, fuerza = 1, desde = 0, ritmo = 0.96 + Math.random() * 0.08 } = {}) {
      const m = mesa;
      if (!m || callado() || !vol.efectos || m.ac.state !== "running")
        return () => {};
      const { ac } = m, golpe = ac.currentTime + en;
      let voz = null, cortado = false;
      trae(n, ac).then((b) => {
        const t = golpe - (ANTES[n] ?? 0), tarde = Math.max(0, ac.currentTime - t);
        if (cortado || tarde > 0.4)
          return;
        voz = lanza(b, m.efectos, ac, { t: Math.max(ac.currentTime, t), desde: desde + tarde, g: fuerza, ritmo });
        if (n === "canon" || n === "metralla") {
          const g = m.aparta.gain;
          g.cancelScheduledValues(golpe);
          g.setTargetAtTime(0.45, golpe, 0.03);
          g.setTargetAtTime(1, golpe + 0.7, 0.4);
        }
      }).catch(() => {});
      return (seg = 0.25) => {
        cortado = true;
        apaga(voz, seg);
      };
    }
    let ultimo = 0;
    function pisa(fuerza = 1) {
      const t = performance.now();
      if (t - ultimo < 85)
        return;
      ultimo = t;
      suena("paso", { fuerza, ritmo: 0.9 + Math.random() * 0.2 });
    }
    function musica(q, va = 0) {
      quiere = q;
      cero = va ? performance.now() - va * 1000 : 0;
      ponte();
    }
    function campo(si) {
      conCampo = si;
      if (!si) {
        apaga(ambiente, 1);
        ambiente = null;
      }
      ponte();
    }
    function remate(n) {
      quiere = "nada";
      ponte();
      const m = mesa;
      if (!m || callado() || m.ac.state !== "running")
        return;
      trae(n, m.ac).then((b) => {
        if (quiere === "nada")
          suelta = lanza(b, m.aparta, m.ac, { t: m.ac.currentTime + 0.25, g: 1.2 });
      }).catch(() => {});
    }
    function ajusta(v) {
      Object.assign(vol, v);
      if (!vol.mudo)
        despierta();
      nivelar();
      ponte();
    }
    function prepara() {
      if (!vol.mudo) {
        for (const n of [...EFECTOS, "recuerdo", CAPAS[0]])
          if (!listos.has(n))
            baja(n).catch(() => {});
      }
    }
    const mira = () => ({ quiere, estado: mesa?.ac.state, capas: capas?.voces.map((x) => x && +x.v.gain.value.toFixed(2)), suelta: !!suelta, campo: !!ambiente, volumen: mesa && +mesa.musica.gain.value.toFixed(3) });
    return { suena, pisa, musica, campo, remate, ajusta, prepara, vol, mira };
  }

  // src/portada.ts
  var RUTA = "pruebas/arte/portada-1/";
  var VERSION2 = 1;
  var VISTAS = {
    ancha: { rio: [270, 205, 350, 95], asta: [436, 318, 168] },
    alta: { rio: [130, 333, 230, 82], asta: [92, 474, 338] }
  };
  var W2 = 60;
  var H2 = 40;
  var CRUZ2 = 8;
  function enPantalla(c, img, hueco) {
    const k = Math.max(hueco.width / img.width, hueco.height / img.height);
    return { x: (hueco.width - img.width * k) / 2 + c.x * k, y: hueco.height - (img.height - c.y) * k, w: c.w * k, h: c.h * k };
  }
  function crearPortada(lienzo, g, quieto, alPoner) {
    const alta = matchMedia("(max-aspect-ratio:9/10)");
    let img = null, brillos = [], t = 0, tapada = false, cual = "ancha";
    const caja = (col, x, y, w, h) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
    function bandera() {
      const [x, pie, punta] = VISTAS[cual].asta;
      caja("#2b1712", x - 2, punta - 3, 4, pie - punta + 3);
      caja("#8a5a34", x - 1, punta - 2, 2, pie - punta + 2);
      caja("#2b1712", x - 3, punta - 8, 6, 6);
      caja("#d9a441", x - 2, punta - 7, 4, 4);
      caja("#ffe08a", x - 1, punta - 7, 2, 1);
      [[4, -5], [7, -4], [9, -3], [11, -2], [12, -1], [13, 0], [13, 1]].forEach(([a = 0, b = 0]) => {
        caja("#3a1c17", x - a - 1, pie + b, a * 2 + 2, 1);
        caja(b < -3 ? "#b4683c" : "#8a4a2e", x - a, pie + b, a * 2, 1);
      });
      for (const [a, b, w, h] of [[-12, -3, 8, 6], [4, -3, 9, 6], [-4, -1, 8, 5]]) {
        caja("#16121a", x + a + 1, pie + b, w - 2, h);
        caja("#16121a", x + a, pie + b + 1, w, h - 2);
        caja("#5d5350", x + a + 1, pie + b + 1, w - 2, h - 2);
        caja("#a08a6c", x + a + 1, pie + b + 1, w - 2, 1);
      }
      const onda = (i) => Math.sin(i / 8 - t / 3.2) * 3.2 * Math.min(1, i / 22);
      for (let i = -1;i <= W2; i++) {
        const y = punta + Math.round(onda(i)), px = x + 2 + i, luz = onda(i + 2) - onda(i - 2);
        caja("#2b1712", px, y - 1, 1, H2 + 2);
        if (i < 0 || i === W2)
          continue;
        const [azul, rojo, blanco] = luz > 0.9 ? ["#3f68b8", "#dd4a42", "#fffdf2"] : luz < -0.9 ? ["#1c3a78", "#8f2027", "#cfc0a8"] : ["#28509e", "#c22f30", "#f3ead4"];
        caja(blanco, px, y, 1, H2);
        if (i >= (W2 - CRUZ2) / 2 && i < (W2 + CRUZ2) / 2)
          continue;
        caja(azul, px, y, 1, (H2 - CRUZ2) / 2);
        caja(rojo, px, y + (H2 + CRUZ2) / 2, 1, (H2 - CRUZ2) / 2);
      }
      for (const a of [2, H2 - 5]) {
        caja("#2b1712", x - 3, punta + a - 1, 7, 4);
        caja("#e6cf9a", x - 2, punta + a, 5, 2);
      }
    }
    function pinta() {
      if (!img)
        return;
      g.drawImage(img, 0, 0);
      if (quieto)
        return bandera();
      for (const [x, y, f] of brillos) {
        const n = (t + f) % 40;
        if (n < 4)
          caja("#fffbe6", x - 1, y, 3, 1);
        else if (n > 20 && n < 30)
          caja("#8fb9c4", x, y, 1, 1);
      }
      bandera();
      [[0, 0], [11, 6], [-12, 7], [23, 13]].forEach(([a = 0, b = 0], i) => {
        const x = (t * 0.8 + a + lienzo.width * 0.1) % (lienzo.width + 60) - 30 | 0, y = lienzo.height * 0.33 + b + Math.sin(t / 14 + i) * 2 | 0, alas = (t + i * 2) % 8 < 4 ? -1 : 1;
        for (let u = -3;u <= 3; u++)
          caja("#5a3148", x + u, y + (Math.abs(u) > 1 ? alas : 0), 1, 1);
      });
    }
    function coloca() {
      if (!img || !lienzo.clientWidth)
        return;
      const [x, , punta] = VISTAS[cual].asta;
      alPoner(enPantalla({ x: x - 4, y: punta - 9, w: W2 + 10, h: H2 + 16 }, img, { width: lienzo.clientWidth, height: lienzo.clientHeight }));
    }
    async function carga() {
      const k = alta.matches ? "alta" : "ancha", i = new Image;
      i.src = `${RUTA}${k}.png?v=${VERSION2}`;
      try {
        await i.decode();
      } catch {
        return;
      }
      if (k !== (alta.matches ? "alta" : "ancha"))
        return;
      cual = k;
      lienzo.width = i.width;
      lienzo.height = i.height;
      g.drawImage(i, 0, 0);
      const [x, y, w, h] = VISTAS[k].rio, d = g.getImageData(x, y, w, h).data;
      brillos = [];
      for (let p = 0;p < w * h; p++)
        if ((d[p * 4] ?? 0) > 215 && (d[p * 4 + 1] ?? 0) > 200 && (d[p * 4 + 2] ?? 0) > 150)
          brillos.push([x + p % w, y + (p / w | 0), Math.random() * 40 | 0]);
      img = i;
      pinta();
      coloca();
    }
    if (!quieto)
      setInterval(() => {
        if (!document.hidden && !tapada) {
          t++;
          pinta();
        }
      }, 100);
    new ResizeObserver(coloca).observe(lienzo);
    alta.addEventListener("change", carga);
    carga();
    return {
      tapa(si) {
        tapada = si;
      }
    };
  }

  // src/misiones.ts
  var BATALLAS = {
    azua: {
      lista: false,
      nombre: "Azua",
      fecha: "19 de marzo de 1844",
      tag: "doc",
      sitio: [-70.73, 18.45],
      pieza: [-70.9, 18.05],
      ancho: 5.8,
      texto: "Las tropas de Pedro Santana rechazaron a la columna haitiana del sur. Esa misma noche dejaron la ciudad y se retiraron hacia Baní."
    },
    santiago: {
      lista: true,
      nombre: "Santiago",
      fecha: "30 de marzo de 1844",
      tag: "doc",
      sitio: [-70.7, 19.45],
      ancho: 11.5,
      texto: "La columna haitiana del norte llega a la ciudad. Resiste hasta las cinco de la tarde."
    },
    memiso: {
      lista: false,
      nombre: "El Memiso",
      fecha: "Fines de abril de 1844",
      tag: "deb",
      sitio: [-70.57, 18.51],
      pieza: [-70.54, 18.69],
      ancho: 5,
      arriba: true,
      texto: "Los haitianos subieron hacia El Maniel, hoy San José de Ocoa. Las tropas de Antonio Duvergé los rechazaron a pedradas desde las alturas. El día se discute: suele decirse que fue el 13."
    },
    carreras: {
      lista: false,
      nombre: "Las Carreras",
      fecha: "21 de abril de 1849",
      tag: "doc",
      sitio: [-70.53, 18.35],
      pieza: [-70.22, 17.96],
      ancho: 3.3,
      texto: "Haití volvió a invadir con Soulouque. Las tropas de Pedro Santana lo enfrentaron junto al río Ocoa."
    },
    santome: {
      lista: false,
      nombre: "Santomé",
      fecha: "22 de diciembre de 1855",
      tag: "doc",
      sitio: [-71.27, 18.81],
      ancho: 3.8,
      texto: "José María Cabral venció a las tropas de Soulouque en la sabana de Santomé, al oeste de San Juan."
    }
  };
  var IDS_BATALLA = Object.keys(BATALLAS);
  var esJugable = (id) => IDS_BATALLA.some((k) => k === id && BATALLAS[k].lista);
  var MAPA = { w: 1200, h: 900, lon: -72.32, lat: 20.22, porGrado: 310, estrecha: 0.946 };
  var enMapa = ([lon, lat]) => ({ x: (lon - MAPA.lon) * MAPA.porGrado * MAPA.estrecha, y: (MAPA.lat - lat) * MAPA.porGrado });
  function leeGanadas(txt) {
    let v;
    try {
      v = JSON.parse(txt ?? "[]");
    } catch {
      v = [];
    }
    return new Set(Array.isArray(v) ? v.filter(esJugable) : []);
  }

  // src/mapa.ts
  var RUTA2 = "pruebas/arte/mapa-1/";
  var VERSION3 = 1;
  var imagen = (n) => `${RUTA2}${n}?v=${VERSION3}`;
  var PUNTOS = 110;
  function pluma() {
    const fuera = [], dentro = [];
    for (let i = 0;i <= PUNTOS; i++) {
      const t = i / PUNTOS, a = -2.25 + t * Math.PI * 2 * 1.13, r = 1 - 0.075 * t + 0.018 * Math.sin(a * 3 + 1) + 0.008 * Math.sin(a * 7);
      const x = 135 + 118 * r * Math.cos(a), y = 90 + 74 * r * Math.sin(a) + 3 * Math.cos(a);
      const grueso = (1.5 + 2.3 * Math.max(0, Math.sin(a + 0.9)) + 0.5 * Math.sin(i * 1.7) * Math.sin(i * 0.6)) * Math.min(1, t * 14 + 0.35, (1 - t) * 9 + 0.12);
      const nx = Math.cos(a) * grueso, ny = Math.sin(a) * grueso;
      fuera.push(`${(x + nx).toFixed(1)} ${(y + ny).toFixed(1)}`);
      dentro.push(`${(x - nx).toFixed(1)} ${(y - ny).toFixed(1)}`);
    }
    return (n) => `M${fuera.slice(0, n + 1).join("L")}L${dentro.slice(0, n + 1).reverse().join("L")}Z`;
  }
  function guia({ sitio, pieza }) {
    if (!pieza)
      return "";
    const a = enMapa(sitio), b = enMapa(pieza), largo = Math.hypot(b.x - a.x, b.y - a.y), k = Math.max(0, largo - 38) / largo;
    return `<path d="M${a.x} ${a.y}Q${(a.x + b.x) / 2 + 8} ${(a.y + b.y) / 2} ${a.x + (b.x - a.x) * k} ${a.y + (b.y - a.y) * k}"/><circle cx="${a.x}" cy="${a.y}" r="5"/>`;
  }
  function crearMapa({ mapa, hoja }, quieto, juega) {
    const trazo = pluma(), botones = new Map, filas = new Map;
    const lista = document.createElement("ul"), detalle = document.createElement("div"), jugar = document.createElement("button");
    detalle.setAttribute("aria-live", "polite");
    jugar.className = "main";
    let ganadas = new Set, elegida = "santiago", vez = 0;
    const gano = (id) => esJugable(id) && ganadas.has(id);
    function monta() {
      mapa.style.backgroundImage = `url(${imagen("mapa.webp")})`;
      mapa.insertAdjacentHTML("afterbegin", `<svg class="guias" viewBox="0 0 ${MAPA.w} ${MAPA.h}" aria-hidden="true">${IDS_BATALLA.map((k) => guia(BATALLAS[k])).join("")}</svg>`);
      for (const id of IDS_BATALLA) {
        const d = BATALLAS[id], p = enMapa(d.pieza ?? d.sitio), b = document.createElement("button");
        b.className = `pieza${d.lista ? "" : " falta"}${d.arriba ? " arriba" : ""}`;
        b.style.cssText = `left:${p.x / MAPA.w * 100}%;top:${p.y / MAPA.h * 100}%;--ancho:${d.ancho}`;
        b.innerHTML = `<i><img src="${imagen(`pieza-${id}.png`)}" alt=""><img class="ganada" src="${imagen("bandera.png")}" alt="" hidden></i><span>${d.nombre}</span>`;
        b.onclick = () => elige(id);
        mapa.append(b);
        botones.set(id, b);
      }
    }
    function circula(b) {
      mapa.querySelector(".tinta")?.remove();
      b.insertAdjacentHTML("afterbegin", `<svg class="tinta" viewBox="0 0 270 180" aria-hidden="true"><path d="${trazo(quieto ? PUNTOS : 1)}"/></svg>`);
      const linea = b.querySelector(".tinta path"), esta = ++vez, t0 = performance.now();
      if (quieto || !linea)
        return;
      requestAnimationFrame(function paso(t) {
        if (esta !== vez)
          return;
        const v = Math.min(1, Math.max(0, (t - t0) / 650));
        linea.setAttribute("d", trazo(1 + Math.round((PUNTOS - 1) * v * v * (3 - 2 * v))));
        if (v < 1)
          requestAnimationFrame(paso);
      });
    }
    function montaLista() {
      for (const id of IDS_BATALLA) {
        const d = BATALLAS[id], li = document.createElement("li"), b = document.createElement("button");
        b.innerHTML = `<b>${d.nombre}</b><span>${d.fecha}</span>${d.lista ? `<img class="ganada" src="${imagen("bandera.png")}" alt="Ganada" hidden>` : "<i>Muy pronto</i>"}`;
        b.onclick = () => elige(id);
        li.onpointerenter = li.onpointerleave = (e) => {
          botones.get(id)?.classList.toggle("mira", e.type === "pointerenter" && e.pointerType === "mouse");
        };
        li.append(b);
        lista.append(li);
        filas.set(id, li);
      }
      hoja.append(lista, jugar);
    }
    function elige(id) {
      elegida = id;
      const d = BATALLAS[id], b = botones.get(id);
      for (const grupo of [botones, filas])
        for (const [k, e] of grupo) {
          e.classList.toggle("elegida", k === id);
          (e instanceof HTMLButtonElement ? e : e.querySelector("button"))?.setAttribute("aria-pressed", String(k === id));
        }
      if (b)
        circula(b);
      detalle.innerHTML = `<p>${d.texto}</p><p><i class="tag ${d.tag}">${TAGS[d.tag]}</i></p>`;
      filas.get(id)?.append(detalle);
      jugar.hidden = !esJugable(id);
      if (!esJugable(id))
        return;
      jugar.textContent = gano(id) ? "Jugar otra vez" : "Jugar";
      jugar.onclick = () => juega(id);
    }
    return {
      abre(g) {
        if (!botones.size) {
          monta();
          montaLista();
        }
        ganadas = g;
        for (const grupo of [botones, filas])
          for (const [k, e] of grupo) {
            const f = e.querySelector(".ganada");
            if (f)
              f.hidden = !gano(k);
          }
        for (const [k, b] of botones)
          b.setAttribute("aria-label", `${BATALLAS[k].nombre}, ${BATALLAS[k].fecha}${gano(k) ? ", ganada" : BATALLAS[k].lista ? "" : ", muy pronto"}`);
        elige(elegida);
        (jugar.hidden ? botones.get(elegida) : jugar)?.focus({ preventScroll: true });
      }
    };
  }

  // src/intro-guion.ts
  var DIA = 9.8;
  var D = { ocaso: [15, 21.6], fin: 22.6 };
  var JURA = DIA + 22.8;
  var V = { prende: [0.6, 4.2], apaga: 13 };
  var NOCHE = JURA + 13.4;
  var T2 = { tiro: 1.6, prende: 2.3, caras: 9.2, barre: [10.2, 17.2], apaga: 22.2, fin: 24 };
  var LOMA = NOCHE + 24.2;
  var M2 = { crece: [2.4, 13.5], corte: 16.6 };
  var CAMINO = LOMA + 18.2;
  var C = { pasa: [5.6, 9.2], ancho: 1.25, claro: [14.4, 18], fin: 21 };
  var FIRMA = CAMINO + 21.4;
  var E = { baja: 4.4, callan: 13.4, sube: 14.9, fin: 22.8 };
  var FINAL = FIRMA + 23.2;
  var F = { valle: 8, sube: [9.4, 15.6], abre: [10.5, 19], pixel: [20.6, 23.4], portada: [22.6, 24.2], fin: 24.4 };
  var DURA = FINAL + F.fin;
  var ESCENAS2 = [
    { en: 0, pinturas: ["valle-solo.webp", "valle-mapa.png"] },
    { en: DIA, pinturas: ["1822.webp", "1822-mapa.png"] },
    { en: JURA, pinturas: ["juramento.webp", "juramento-mapa.png"] },
    { en: NOCHE, pinturas: ["puerta.webp", "puerta-mapa.png", "caras.webp", "caras-mapa.png"] },
    { en: LOMA, pinturas: ["loma.webp", "loma-mapa.png", "loma-polvo.webp"] },
    { en: CAMINO, pinturas: ["camino-1.webp", "camino-2.webp", "camino-3.webp"] },
    { en: FIRMA, pinturas: ["firma.webp", "firma-mapa.png", "banderas-1861.webp"] },
    { en: FINAL, pinturas: ["manos.webp", "manos-mapa.png", "valle.webp", "valle-mapa.png", "bandera.webp"] }
  ];
  var escenaEn = (t) => Math.max(0, ESCENAS2.findLastIndex((e) => t >= e.en));
  var GUION = [
    [2, "Nos dijeron que éramos pocos. Que éramos pobres.", [0, 4.4]],
    [6.3, "Y era verdad.", [5.35, 6.55]],
    [DIA + 0.8, "En 1822 entró el ejército de Haití.", [7.05, 11.25]],
    [DIA + 4.7, "Rompió las cadenas de los esclavos,", [11.85, 14.52]],
    [DIA + 7.8, "y muchos lo recibimos con esperanza.", [14.97, 18.1]],
    [DIA + 11.8, "Pero se quedó.", [19.12, 20.15]],
    [DIA + 14.2, "Tomó tierras, cerró la universidad,", [20.88, 23.98]],
    [DIA + 17.7, "y mandó en nuestra casa veintidós años.", [24.24, 27.42]],
    [JURA + 2.2, "Entonces unos muchachos se juntaron en secreto", [28.04, 31.43]],
    [JURA + 5.9, "y juraron darle un nombre a esta tierra:", [31.62, 34.58]],
    [JURA + 9.3, "República Dominicana.", [35.27, 37.3]],
    [NOCHE + 16.2, "Y una noche de febrero dejamos de pedir permiso.", [37.89, 41.4]],
    [LOMA + 1.8, "Sabíamos que iban a volver.", [41.93, 43.72]],
    [LOMA + 6.4, "Salimos a esperarlos con lanzas,", [44.28, 46.83]],
    [LOMA + 9.5, "con machetes", [46.85, 47.86]],
    [LOMA + 12, "y con los cañones que había.", [47.87, 49.78]],
    [CAMINO + 2.4, "Volvieron una vez,", [50.39, 51.8]],
    [CAMINO + 6.2, "y otra,", [52.08, 52.86]],
    [CAMINO + 9.8, "y otra.", [52.87, 53.86]],
    [CAMINO + 12.6, "Doce años.", [54.55, 56.05]],
    [CAMINO + 16, "Y aquí seguíamos.", [56.88, 58.4]],
    [FIRMA + 1.8, "Después, uno de los nuestros", [58.93, 61.38]],
    [FIRMA + 5.8, "nos entregó a España.", [61.39, 62.9]],
    [FIRMA + 17.2, "Y tuvimos que empezar de nuevo.", [65.06, 67.25]],
    [FINAL + 2, "Esta patria no nos la regaló nadie.", [68.2, 71.3]],
    [FINAL + 9.2, "La ganamos.", [72.09, 73.28]],
    [FINAL + 12.6, "Y la volvimos a ganar.", [73.65, 75.35]],
    [FINAL + 17.2, "Estas son las batallas.", [76.41, 78.5]]
  ];
  var ANTES2 = 0.25;
  var DESPUES = 0.4;
  var LINEAS = (() => {
    let libre = 0;
    return GUION.map(([en, texto, voz]) => {
      const desde = Math.max(en, libre), habla = desde + ANTES2, hasta = habla + voz[1] - voz[0] + DESPUES;
      libre = hasta;
      return { texto, desde, hasta, voz, habla };
    });
  })();
  var lineaEn = (t) => LINEAS.find((l) => t >= l.desde && t < l.hasta);
  var MUSICA = [
    [1, 0],
    [5, 0.14],
    [DIA, 0.16],
    [DIA + 7.5, 0.3],
    [DIA + 10.8, 0.34],
    [DIA + 14, 0.18],
    [JURA + 4, 0.17],
    [JURA + 9, 0.24],
    [JURA + V.apaga - 0.1, 0.24],
    [JURA + V.apaga + 0.4, 0.1],
    [NOCHE + T2.caras, 0.14],
    [NOCHE + T2.caras + 3, 0.32],
    [NOCHE + T2.apaga, 0.32],
    [LOMA, 0.18],
    [LOMA + 6, 0.18],
    [LOMA + 9, 0],
    [LOMA + M2.corte - 0.06, 0],
    [LOMA + M2.corte, 0.07],
    [CAMINO + 3, 0.12],
    [CAMINO + 14.6, 0.12],
    [CAMINO + 17.5, 0.22],
    [CAMINO + C.fin, 0.18],
    [FIRMA + 3.4, 0.18],
    [FIRMA + 6.5, 0.26],
    [FIRMA + E.callan - 0.1, 0.26],
    [FIRMA + E.callan, 0.06],
    [FIRMA + E.sube, 0.06],
    [FIRMA + E.fin, 0.18],
    [FINAL + 2.5, 0.34],
    [FINAL + F.sube[0], 0.42],
    [FINAL + 15, 0.62],
    [FINAL + F.portada[0], 0.55],
    [FINAL + F.fin, 0]
  ];
  var MARCHA = [[LOMA + 6, 0], [LOMA + 9, 0.38], [LOMA + 15, 0.62], [LOMA + M2.corte - 0.06, 0.62], [LOMA + M2.corte, 0]];
  var entre = (t, [a, b]) => {
    const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
  var mezcla = (a, b, k) => a + (b - a) * k;

  // src/intro-pintor.ts
  var ANCHO = 1456;
  var ALTO = 816;
  var VS = "attribute vec2 a;varying vec2 p;void main(){p=vec2(a.x+1.,1.-a.y)*.5;gl_Position=vec4(a,0.,1.);}";
  var FS = `precision highp float;varying vec2 p;
uniform sampler2D foto,mapa,tela;uniform vec2 centro,ve,desl,ant;uniform float t,alfa,cara,prende,destello,todos,sol,niebla,sube,bloque;
float az(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}
float ru(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(az(i),az(i+vec2(1,0)),f.x),mix(az(i+vec2(0,1)),az(i+1.),f.x),f.y);}
float cerca(vec2 u,vec2 c,float r){vec2 d=(u-c)*vec2(1456./816.,1.);return exp(-dot(d,d)/(r*r));}
float tit(float k){return .82+.36*ru(vec2(t*5.+k*17.,k))-.18*ru(vec2(t*13.,k*9.));}
// Bandera de marzo de 1844 (docs/bandera-1844.md): tela movida en Blender (bandera.py), 197 cuadros en una rejilla de 14 x 15, a 12 por segundo.
vec4 trozo(vec2 l,float n){return texture2D(tela,(vec2(mod(n,14.),floor(n/14.))+clamp(l,.004,.996))/vec2(14.,15.));}
vec4 bandera(vec2 q){
  float y0=mix(575.,372.,sube),px=q.y<520.?mix(379.,376.,(q.y-365.)/155.):mix(376.,365.,(q.y-520.)/94.);
  vec2 l=vec2((q.x-px)/50.+1.85,(q.y-y0)/50.+.2)/2.;
  if(l.x<0.||l.x>1.||l.y<0.||l.y>1.)return vec4(0.);
  float n=clamp((t-8.)*12.,0.,195.9);return mix(trozo(l,floor(n)),trozo(l,floor(n)+1.),fract(n)); // color ya multiplicado por alfa
}
void main(){
  vec2 pp=p;if(bloque>0.){vec2 n=vec2(bloque*ve.x/ve.y*1456./816.,bloque);pp=(floor(p*n)+.5)/n;} // el cuadro se vuelve píxeles
  vec2 u0=centro+(pp-.5)*ve,u=u0;
  for(int i=0;i<3;i++)u=u0-(texture2D(mapa,u).r-.35)*desl;
  u=clamp(u,.002,.998);
  if(cara<.5){ // las llamas se retuercen
    float f=cerca(u,vec2(.529,.53),.045)+cerca(u,vec2(.254,.585),.03);
    u.x+=f*(ru(vec2(u.y*38.+t*5.,t*1.5))-.5)*.014;u.y+=f*(ru(vec2(u.x*50.,t*6.))-.5)*.010;
  }
  vec2 quieto=u;
  if(cara>5.5&&cara<6.5){ // la gente respira y las lanzas se mecen
    u.x+=.0022*sin(t*.95+u.x*8.)*smoothstep(.80,.25,u.y);u.y+=.0012*sin(t*1.3+u.x*11.)*smoothstep(.5,.8,texture2D(mapa,u).r);
  }else if(cara>7.5){ // la mano escribe
    float m=texture2D(mapa,u).b,s8=smoothstep(-.4,.3,sin(t*1.7))*todos;
    u-=m*vec2(.0024*sin(t*13.)*s8+.0012*sin(t*21.+1.)*s8+mix(-.003,.004,niebla),.0026*sin(t*17.+.6)*s8);
  }else if(cara>4.5&&cara<5.5){ // la columna marcha: cada fila sube y baja con el tambor, y todas vienen hacia acá
    float m=texture2D(mapa,u).b,lejos=smoothstep(.30,.78,u.y),paso=t*5.236; // 100 pasos por minuto
    u=mix(u,vec2(.512,.33)+(u-vec2(.512,.33))/(1.+.10*sube),m);
    float fila=floor(u.y*9.)*.5;
    u.y+=m*lejos*.0085*abs(sin(paso+fila));u.x+=m*lejos*.0030*sin(paso+fila);
  }else if(cara>3.5){ // la llama tiembla, y con ella las sombras de la pared
    float f=cerca(u,vec2(.514,.662),.03);u.x+=f*(ru(vec2(u.y*30.+t*4.,t*1.3))-.5)*.010;
    float pared=smoothstep(.24,.16,texture2D(mapa,u).r)*smoothstep(.52,.30,u.y);
    u+=pared*(u-vec2(.514,.662))*((ru(vec2(t*2.2,1.))-.5)*.030+(ru(vec2(t*6.,5.))-.5)*.010);
  }
  vec3 c=texture2D(foto,u).rgb;float zona=texture2D(mapa,u).g;
  if(cara<.5){
    float l=cerca(u,vec2(.529,.56),.30)*tit(1.)+cerca(u,vec2(.355,.57),.20)*tit(2.)+cerca(u,vec2(.25,.60),.16)*tit(3.)+cerca(u,vec2(.675,.60),.16)*tit(4.)+cerca(u,vec2(.80,.60),.17)*tit(5.);
    float fuerte=dot(c,vec3(.3,.6,.1));c*=mix(.10,.42+l*mix(1.05,.45,smoothstep(.25,.75,fuerte)),prende);
    float h=ru(u*vec2(5.,7.)+vec2(t*.16,t*.32))*ru(u*vec2(11.,13.)+vec2(-t*.2,t*.5));
    c+=vec3(.34,.16,.05)*h*l*prende*.42*smoothstep(.78,.45,u.y);
    c+=texture2D(foto,u).rgb*vec3(1.5,1.65,2.)*destello+vec3(.05,.06,.09)*destello*(1.-u.y);
  }else if(cara>7.5){ // la firma, 1861: baja la nuestra y sube la de España. destello = segundos de la bandera; prende = cuál (-1, ninguna)
    vec2 q=u*vec2(1456.,816.);float ventana=step(478.,q.x)*step(q.x,786.)*step(76.,q.y)*step(q.y,566.);
    if(prende>-.5&&ventana>.5){
      float viaje=prende<.5?smoothstep(.4,8.,destello):1.-smoothstep(.3,5.7,destello),y0=mix(90.,412.,viaje);
      vec2 l=vec2((q.x-568.)/62.+.15,(q.y-y0)/62.+.2)/2.;
      if(l.x>0.&&l.x<1.&&l.y>0.&&l.y<1.){
        float n=clamp(destello*12.,0.,96.9),b8=prende*98.;vec4 b=mix(trozo(l,b8+floor(n)),trozo(l,b8+floor(n)+1.),fract(n));
        vec3 pb=mix(b.rgb,vec3(dot(b.rgb,vec3(.3,.6,.1))),.20)*vec3(.98,.88,.78)+vec3(.022,.021,.024)*b.a; // el aire de la plaza
        c=c*(1.-b.a)+pb;
      }
    }
    float polvo8=ru(u*vec2(34.,26.)+vec2(t*.22,-t*.13))*ru(u*vec2(71.,52.)-vec2(t*.15,t*.21));
    float rayo=smoothstep(.10,0.,abs(u.y-.34-(u.x-.30)*.95)-.06)*smoothstep(.30,.42,u.x)*smoothstep(.90,.55,u.x)*(1.-ventana);
    c+=vec3(.34,.22,.11)*rayo*(.10+.55*pow(polvo8,2.))*sol;
    c*=mix(mix(vec3(.34,.36,.44),vec3(1.12),sol),mix(vec3(.72,.70,.72),vec3(1.08),sol),ventana);
  }else if(cara>6.5){ // el camino: la misma vista con más cruces cada vez; sube = la tormenta que pasa
    c=mix(c,texture2D(tela,u).rgb,prende);
    vec2 v=(u-vec2(.598,.18))*vec2(1.784,1.);float lum=dot(c,vec3(.3,.6,.1));
    float an7=atan(v.x,max(v.y,.001)),haz=ru(vec2(an7*7.+3.,t*.10))*ru(vec2(an7*15.-t*.07,4.));
    c+=vec3(.95,.68,.36)*haz*exp(-length(v)*2.6)*smoothstep(.02,.16,v.y)*(.10+.42*sol);
    float charco=smoothstep(.60,.70,u.y)*smoothstep(.40,.62,lum)*smoothstep(.36,.46,u.x)*smoothstep(.84,.74,u.x);
    c*=1.+charco*(ru(u*vec2(150.,60.)+vec2(0.,t*2.4))-.5)*1.1;
    vec3 gris=vec3(dot(c,vec3(.3,.6,.1)))*vec3(.80,.92,1.10);
    c=mix(c,gris,.22*(1.-sol)+.45*sube)*mix(mix(.80,1.10,sol),.13,sube);
    float ll=0.;
    for(int i=0;i<3;i++){float k=float(i),n7=mix(95.,230.,k*.5);vec2 g7=vec2((u.x*1.784+u.y*.10)*n7,0.);float col=floor(g7.x),az7=az(vec2(col,k*7.+1.)),fy=fract(u.y*(1.6+k*.7)-t*(2.6-k*.45)+az7*9.);
      ll+=smoothstep(.5,.15,abs(fract(g7.x)-.5))*smoothstep(0.,.10,fy)*smoothstep(.20,.10,fy)*step(.45,az(vec2(col,k+20.)))*(1.-k*.25);}
    c+=vec3(.42,.46,.50)*ll*(.11*(1.-sol*.75)+.20*sube)*mix(1.25,.65,smoothstep(.2,.8,u.x));
  }else if(cara>5.5){ // la loma: el polvo crece por detrás y se come el sol
    vec2 m=texture2D(mapa,u).rg;
    // La nube del cuadro avanza hacia la izquierda y sube; el cielo de atrás se queda quieto
    float an=.56+.24*sube,al=1.+.42*sube;
    vec2 s=vec2(1.-(1.-u.x)*.56/an,.497-max(0.,.497-u.y)/al);
    float rev=smoothstep(.36,.60,s.x)*smoothstep(.497,.42,s.y);
    s+=rev*.013*vec2(ru(s*vec2(9.,11.)+vec2(t*.16,t*.10))-.5,ru(s*vec2(10.,9.)+vec2(5.-t*.12,t*.20))-.5);
    float bor=ru(vec2(s.x*9.+t*.10,s.y*13.+t*.16))*.6+ru(vec2(s.x*24.,s.y*30.+t*.2))*.4;
    float hay=smoothstep(.41,.50,s.x+(bor-.5)*.13)*smoothstep(0.,.10,sube)*smoothstep(.503,.494,u.y);
    vec3 polvo=texture2D(tela,s).rgb*mix(1.,1.18,sube)+vec3(.07,.032,.010)*sube*rev*ru(s*vec2(7.,8.)+t*.08);
    vec3 cielo=mix(c*mix(1.,.80,sube),polvo,hay);
    float luzloma=mix(1.05,.86,sube*sube);vec3 frente=c*mix(vec3(1.),vec3(1.,.90,.80),sube)*luzloma;
    float llano=smoothstep(.49,.53,u.y)*smoothstep(.74,.52,u.y)*(1.-smoothstep(.16,.34,m.r)); // el polvo baja al llano
    float h6=ru(vec2(u.x*6.+t*.12,u.y*16.))*.6+ru(vec2(u.x*15.+t*.2,u.y*30.-t*.1))*.4;
    frente=mix(frente,vec3(.30,.18,.10),clamp(llano*h6*sube*.95,0.,.65));
    c=mix(cielo,frente,m.g);
    vec2 k6=(u-vec2(.8716,.773))*vec2(1456./816.,1.);float viva=.75+.5*ru(vec2(t*3.,2.)); // la mecha y su humo
    c+=vec3(1.,.42,.10)*exp(-dot(k6,k6)/.000022)*viva*(.7+1.3*prende)+vec3(.50,.20,.05)*exp(-dot(k6,k6)/.0022)*viva*(.12+.55*prende);
    float sy=-k6.y,sx=k6.x-.018*sin(sy*26.-t*1.7)*smoothstep(0.,.12,sy);
    c+=vec3(.34,.33,.32)*smoothstep(0.,.02,sy)*smoothstep(.20,.04,sy)*exp(-sx*sx/(.00003+sy*sy*.030))*ru(vec2(sx*60.,sy*24.-t*1.9))*.55*luzloma;
  }else if(cara>4.5){ // 1822
    vec3 m=texture2D(mapa,u).rgb;float gente=smoothstep(.45,.75,m.r);
    float brillo=dot(c,vec3(.3,.6,.1));
    vec3 L=vec3(.3,.6,.1);float fino=brillo-.5*(dot(texture2D(foto,u+vec2(.0028,0.)).rgb,L)+dot(texture2D(foto,u-vec2(.0028,0.)).rgb,L));
    c+=vec3(1.,.86,.62)*m.b*smoothstep(.54,.44,u.y)*smoothstep(.015,.07,fino)*smoothstep(.62,.88,ru(vec2(u.x*60.-t*1.3,u.y*3.+t*.4)))*smoothstep(.505,.470,u.x)*.34*sol; // el sol en el filo de las bayonetas
    float polvo=(ru(vec2(u.x*5.-t*.10,u.y*6.+t*.05))*.6+ru(vec2(u.x*13.+t*.16,u.y*15.+t*.09))*.4)*smoothstep(.22,.45,u.y)*smoothstep(.88,.60,u.y)*(1.-smoothstep(.12,.36,m.r));
    c+=vec3(.42,.31,.18)*polvo*.36*mix(.25,1.,sol);
    float w=(u.x+u.y*.22)*7.5-t*1.15,n=floor(w),q=fract(w)-.5+(az(vec2(n,3.))-.5)*.5; // sombras de bayonetas sobre las caras
    float raya=smoothstep(.115,.055,abs(q))*step(.22,az(vec2(n,8.)));c*=1.-raya*gente*destello*.62;
    float luzdia=smoothstep(-.22,.22,sol*1.45-.24-u.y+.10*(u.x-.5)); // la sombra sube desde la calle
    c=mix(c*vec3(.16,.17,.22),c*(1.04+.05*ru(vec2(t*.6,2.))),luzdia);
  }else if(cara>3.5){ // el juramento: una sola vela
    vec2 vela=vec2(.514,.662);float tv=.90+.20*ru(vec2(t*2.2,1.))-.12*ru(vec2(t*9.,4.)),d=length((u-vela)*vec2(1456./816.,1.));
    float l=smoothstep(prende*1.55,prende*.25,d)*smoothstep(0.,.12,prende);
    c=c*l*tv*mix(1.18,1.08,smoothstep(.0,.6,d))+c*c*vec3(.28,.14,.04)*l;
    c+=vec3(.26,.13,.04)*exp(-d*d/.012)*l*tv;
    c+=vec3(1.,.30,.05)*exp(-d*d/.000012)*destello; // la mecha, un momento después de apagarse
  }else if(cara>2.5){ // las manos
    float g0=cerca(u,vec2(.41,.26),.42)*(.92+.10*ru(vec2(t*.5,3.)));
    c*=.62+.75*mix(.35,1.,sol)*g0+.30*sol;c+=vec3(.30,.17,.05)*g0*.22*sol;
  }else if(cara>1.5){ // el valle
    vec2 q=u*vec2(1456.,816.);
    float cielo=smoothstep(.36,.20,u.y);c=mix(c,texture2D(foto,u+vec2(t*.0009,0.)).rgb,cielo*.999);
    float astro=cerca(u,vec2(.598,.33),.30),l0=dot(c,vec3(.3,.6,.1));
    float agua=smoothstep(.62,.66,u.y)*smoothstep(.42,.46,u.x)*smoothstep(.69,.66,u.x)*smoothstep(.30,.60,l0);
    vec3 noche=pow(vec3(l0)*.55+c*.45,vec3(1.25))*vec3(.30,.41,.68)*(1.-.72*astro)*mix(1.,.55,cielo);
    vec3 dia=c*(.72+.42*sol)+vec3(.42,.22,.07)*astro*.30*sol*(.94+.10*ru(vec2(t*.7,1.)));
    float rayo=clamp(sol*1.7-length((u-vec2(.598,.32))*vec2(1.4,1.))*.75,0.,1.);c=mix(noche,dia,rayo); // la luz sale del sol y avanza por el valle
    c+=vec3(1.,.72,.36)*agua*pow(ru(vec2(u.x*150.,u.y*330.-t*1.6)+t*.8),5.)*rayo*.9;
    float h=ru(vec2(u.x*3.5-t*.05,u.y*9.+t*.02))*.65+ru(vec2(u.x*8.+t*.07,u.y*20.))*.35,b0=smoothstep(.44,.60,u.y)*smoothstep(1.02,.74,u.y);
    c=mix(c,mix(vec3(.09,.12,.19),vec3(.62,.46,.30),rayo),clamp(b0*h*niebla,0.,.8));
    if(sube<0.){float w=cerca(u,vec2(.383,.845),.008),w2=cerca(u,vec2(.383,.845),.055);c+=(vec3(1.,.62,.22)*w*1.5+vec3(.55,.26,.06)*w2*.55)*tit(6.);} // una casa despierta
    else{vec4 b=bandera(q);vec3 k=b.rgb*(.90+.20*ru(q*vec2(.9,2.2)));k=mix(vec3(dot(k,vec3(.3,.6,.1))),k,mix(.62,.86,rayo)); // en la sombra, menos color
      k=k*mix(vec3(.40,.45,.60),vec3(1.10,1.,.86),smoothstep(.1,.9,rayo))+vec3(.075,.055,.036)*b.a*rayo;c=c*(1.-b.a)+k;}
  }else{
    float d=cerca(u,ant,.36),ya=smoothstep(.05,-.30,u.x-ant.x)*.62; // la luz que ya pasó no se pierde del todo
    float l=max(d,ya)*tit(1.);l=mix(l,max(l,.86*tit(1.)),todos);
    float falta=1.-smoothstep(.06,.30,zona); // a las zonas oscuras, más luz: que todas las caras se vean
    vec3 alza=pow(c,vec3(.88))*mix(1.,1.85,falta);
    c=c*vec3(.13,.15,.20)+alza*vec3(1.08,.98,.86)*l;
    c+=vec3(.10,.045,.012)*d*.35;
  }
  vec2 o=p-.5;c*=1.-dot(o,o)*.75;
  gl_FragColor=vec4(c*alfa,alfa);
}`;
  var NUMEROS = ["t", "alfa", "cara", "prende", "destello", "todos", "sol", "niebla", "sube", "bloque"];
  function crearPintor(lienzo) {
    const gl = lienzo.getContext("webgl", { alpha: false, antialias: false, depth: false });
    if (!gl)
      return null;
    const prog = gl.createProgram();
    for (const [tipo, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(tipo);
      if (!s)
        return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn("intro:", gl.getShaderInfoLog(s));
        return null;
      }
      gl.attachShader(prog, s);
    }
    gl.bindAttribLocation(prog, 0, "a");
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const sitio = (n) => gl.getUniformLocation(prog, n);
    const numeros = NUMEROS.map((n) => [n, sitio(n)]), [centro, ve, desl, ant] = [sitio("centro"), sitio("ve"), sitio("desl"), sitio("ant")];
    ["foto", "mapa", "tela"].forEach((n, i) => gl.uniform1i(sitio(n), i));
    const telas = new Map;
    const sube = (que) => {
      const x = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, x);
      if (que)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, que);
      else
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      return x;
    };
    const nada = sube(null);
    return {
      tiene: (n) => telas.has(n),
      cuelga(n, img) {
        if (!telas.has(n))
          telas.set(n, sube(img));
      },
      deja(estas) {
        for (const [n, x] of telas)
          if (!estas.has(n)) {
            gl.deleteTexture(x);
            telas.delete(n);
          }
      },
      limpia(w, h) {
        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
      },
      pinta(foto, mapa, v, o) {
        [foto, mapa, o.tela].forEach((n, i) => {
          gl.activeTexture(gl.TEXTURE0 + i);
          gl.bindTexture(gl.TEXTURE_2D, (n && telas.get(n)) ?? nada);
        });
        gl.uniform2f(centro, v.x, v.y);
        gl.uniform2f(ve, v.w, v.h);
        gl.uniform2f(desl, ...o.desl);
        gl.uniform2f(ant, ...o.ant ?? [0, 0]);
        for (const [n, s] of numeros)
          gl.uniform1f(s, o[n] ?? 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      cierra() {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    };
  }

  // src/intro-sonido.ts
  var ARCHIVOS = { voz: "pruebas/arte/intro-1/voz/narrador", campo: "sonido/campo", recuerdo: "sonido/recuerdo", fusil: "sonido/fusil", marcha: "sonido/batalla-2-marcha" };
  function bajaSonidos() {
    const baja = async (n) => {
      for (let i = 0;; i++)
        try {
          const r = await fetch(`${n}.mp3`);
          if (!r.ok)
            throw new Error(`${n}: ${r.status}`);
          return await r.arrayBuffer();
        } catch (e) {
          if (i > 2)
            throw e;
          await new Promise((s) => setTimeout(s, 400 * (i + 1)));
        }
    };
    const de = (n) => {
      const p = baja(ARCHIVOS[n]);
      p.catch(() => {});
      return p;
    };
    return { voz: de("voz"), campo: de("campo"), recuerdo: de("recuerdo"), fusil: de("fusil"), marcha: de("marcha") };
  }
  function nivel2(v) {
    const k = (n, normal) => Math.min(1.5, (n / normal) ** 2), musica = v.mudo ? 0 : k(v.musica, DE_FABRICA.musica), efectos = v.mudo ? 0 : k(v.efectos, DE_FABRICA.efectos);
    return { musica, efectos, voz: Math.min(1.2, Math.max(musica, efectos)) };
  }
  async function suenaIntro(ac, vol, bytes, desde) {
    const g = (v, a) => {
      const o = ac.createGain();
      o.gain.value = v;
      o.connect(a);
      return o;
    };
    const tope = ac.createDynamicsCompressor();
    tope.threshold.value = -4;
    tope.ratio.value = 12;
    tope.knee.value = 2;
    tope.connect(ac.destination);
    const aparta = g(1, tope), A = { musica: g(vol.musica, aparta), efectos: g(vol.efectos, aparta) }, sale = g(vol.voz, tope);
    const abre = async (b, larga) => {
      let lector = ac;
      if (larga)
        try {
          lector = new OfflineAudioContext(1, 1, 24000);
        } catch {}
      return lector.decodeAudioData(await b);
    };
    const tiro = abre(bytes.fusil, false), musica = abre(bytes.recuerdo, true), campo = abre(bytes.campo, true), marcha = abre(bytes.marcha, true), voz = await abre(bytes.voz, false);
    const cola = [];
    let ya = 0;
    const con = (b, f) => {
      cola.push(() => {
        const va = (x) => {
          if (ac.state !== "closed")
            f(x, Math.max(desde, ac.currentTime - ya));
        };
        if (b instanceof Promise)
          b.then(va).catch(() => {});
        else
          va(b);
      });
    };
    const pon = (b, a, v, ritmo = 1) => con(b, (x, ahora) => {
      if (a < ahora - 0.3)
        return;
      const s = ac.createBufferSource();
      s.buffer = x;
      s.playbackRate.value = ritmo;
      s.connect(g(v, A.efectos));
      s.start(Math.max(ac.currentTime, ya + a));
    });
    const pista = (b, sale, ...pts) => con(b, (x, ahora) => {
      const ini = pts[0]?.[0] ?? 0, fin = pts.at(-1)?.[0] ?? 0;
      if (fin <= ahora)
        return;
      const s = ac.createBufferSource(), k = g(0, sale);
      s.buffer = x;
      s.loop = true;
      s.connect(k);
      const de = b === musica ? bucle(s, x, RECUERDO, Math.max(0, ahora - ini)) : 0;
      k.gain.setValueAtTime(0, ac.currentTime);
      for (const [a, v] of pts)
        if (a > ahora)
          k.gain.linearRampToValueAtTime(v, ya + a);
        else
          k.gain.setValueAtTime(v, ac.currentTime);
      s.start(Math.max(ac.currentTime, ya + ini), de);
      s.stop(ya + fin + 0.1);
    });
    LINEAS.forEach(({ voz: [x, y], habla }, i) => con(voz, (b) => {
      if (habla < desde)
        return;
      const dura = y - x, s = ac.createBufferSource(), k = g(0, sale), sig = LINEAS[i + 1], en = ya + habla;
      s.buffer = b;
      s.connect(k);
      k.gain.setValueAtTime(0, en);
      k.gain.linearRampToValueAtTime(1.15, en + 0.025);
      k.gain.setValueAtTime(1.15, en + dura - 0.04);
      k.gain.linearRampToValueAtTime(0, en + dura);
      s.start(en, x, dura);
      aparta.gain.setTargetAtTime(0.5, Math.max(ac.currentTime, en - 0.35), 0.13);
      if (!sig || sig.habla - habla - dura > 1.3)
        aparta.gain.setTargetAtTime(1, en + dura + 0.1, 0.35);
    }));
    pista(musica, A.musica, ...MUSICA);
    pista(marcha, A.musica, ...MARCHA);
    if (desde < NOCHE + T2.tiro)
      for (const [e, v, r] of [[-0.07, 1, 0.72], [0.34, 0.3, 0.6], [0.71, 0.14, 0.6], [1.15, 0.06, 0.6]])
        pon(tiro, NOCHE + T2.tiro + e, v, r);
    const compas = 60 / 100, tam = ac.createBuffer(1, ac.sampleRate * compas * 4 | 0, ac.sampleRate), z = tam.getChannelData(0);
    const golpe = (a, f, cuero, bordon) => {
      let lp = 0, fase = 0;
      for (let i = 0, j = a * compas * ac.sampleRate | 0;i < ac.sampleRate * 0.34 && j + i < z.length; i++) {
        const s = i / ac.sampleRate, u = Math.random() * 2 - 1;
        lp += (u - lp) * 0.07;
        fase += 2 * Math.PI * (62 + 70 * Math.exp(-s * 34)) / ac.sampleRate;
        z[j + i] = (z[j + i] ?? 0) + f * (cuero * (Math.sin(fase) * 0.55 + lp * 1.6) * Math.exp(-s * 13) + bordon * (u - lp) * 0.22 * Math.exp(-s * 26));
      }
    };
    for (const [a, f, c, b] of [[0, 1, 1, 0.5], [1, 0.62, 0.8, 0.5], [2, 0.85, 1, 0.5], [2.5, 0.3, 0.2, 1], [2.75, 0.36, 0.2, 1], [3, 0.7, 0.8, 0.9], [3.5, 0.3, 0.2, 1]])
      golpe(a, f, c, b);
    pista(tam, A.efectos, [DIA + 0.3, 0], [DIA + 4, 0.35], [DIA + 11, 0.62], [DIA + 14, 0.8], [DIA + 19, 0.5], [DIA + D.fin, 0]);
    const nv = ac.sampleRate * 8, viento = ac.createBuffer(1, nv, ac.sampleRate), v = viento.getChannelData(0);
    let va = 0, vb = 0;
    for (let i = 0;i < nv; i++) {
      const s = i / nv * 2 * Math.PI, k = 0.02 + 0.018 * (Math.sin(s * 2) * 0.6 + Math.sin(s * 5 + 1) * 0.4);
      va += (Math.random() * 2 - 1 - va) * k;
      vb += (va - vb) * 0.25;
      v[i] = vb * (1.5 + Math.sin(s * 3)) * 1.6;
    }
    const antes = LOMA + M2.corte - 0.06, corte = [LOMA + M2.corte, 0];
    pista(viento, A.efectos, [LOMA, 0], [LOMA + 2, 0.7], [LOMA + 9, 0.5], [antes, 0.5], corte);
    pista(tam, A.efectos, [LOMA + 2.4, 0], [LOMA + 6, 0.4], [LOMA + 7.6, 0.1], [LOMA + 8.4, 0]);
    const nl = ac.sampleRate * 5, lluvia = ac.createBuffer(1, nl, ac.sampleRate), ag = lluvia.getChannelData(0);
    let l1 = 0, l2 = 0;
    for (let i = 0;i < nl; i++) {
      const u = Math.random() * 2 - 1;
      l1 += (u - l1) * 0.35;
      l2 += (l1 - l2) * 0.06;
      ag[i] = (l1 - l2) * 0.16;
    }
    for (let q = 0;q < 420; q++) {
      const a = Math.random() * (nl - 400) | 0, f = 0.03 + Math.random() ** 4 * 0.22;
      let lp = 0;
      for (let i = 0;i < 300; i++) {
        lp += (Math.random() * 2 - 1 - lp) * 0.3;
        ag[a + i] = (ag[a + i] ?? 0) + lp * f * Math.exp(-i / 45);
      }
    }
    const paso6 = C.pasa.flatMap((m) => [[CAMINO + m - C.ancho, 0.32], [CAMINO + m, 0.95], [CAMINO + m + C.ancho, 0.32]]);
    pista(lluvia, A.efectos, [CAMINO, 0], [CAMINO + 2, 0.32], ...paso6, [CAMINO + 14, 0.26], [CAMINO + 18, 0.08], [CAMINO + C.fin, 0]);
    pista(viento, A.efectos, [CAMINO, 0], [CAMINO + 2.5, 0.45], ...paso6.map(([a, k]) => [a, k > 0.9 ? 1 : 0.45]), [CAMINO + 14, 0.4], [CAMINO + C.fin, 0]);
    const pluma = ac.createBuffer(1, ac.sampleRate * E.callan | 0, ac.sampleRate), pl = pluma.getChannelData(0);
    let p1 = 0, p2 = 0;
    for (let i = 0;i < pl.length; i++) {
      const s = i / ac.sampleRate, u = Math.random() * 2 - 1, trazo = Math.max(0, Math.sin(s * 1.7) + 0.4) * Math.abs(Math.sin(s * 13)) ** 1.5 * (0.6 + 0.4 * Math.sin(s * 4.1));
      p1 += (u - p1) * 0.45;
      p2 += (p1 - p2) * 0.18;
      pl[i] = (p1 - p2) * trazo * 0.32 * Math.min(1, s) * Math.min(1, (E.callan - s) * 8);
    }
    if (desde < FIRMA)
      pon(pluma, FIRMA, 0.7);
    pista(viento, A.efectos, [FIRMA + 4, 0], [FIRMA + 6.5, 0.25], [FIRMA + 11, 0.1], [FIRMA + 16, 0.3], [FIRMA + E.fin, 0]);
    pista(tam, A.efectos, [FIRMA + E.sube, 0], [FIRMA + E.sube + 2.5, 0.42], [FIRMA + E.fin - 1.2, 0.42], [FIRMA + E.fin, 0]);
    const soplo = ac.createBuffer(1, ac.sampleRate * 0.5 | 0, ac.sampleRate), y = soplo.getChannelData(0);
    let aire = 0;
    for (let i = 0;i < y.length; i++) {
      const k = i / y.length;
      aire += (Math.random() * 2 - 1 - aire) * 0.22;
      y[i] = aire * Math.sin(Math.PI * Math.min(1, k * 2.4 + 0.02)) ** 2 * (k < 0.4 ? 1 : 0) * 0.8;
    }
    if (desde < JURA + V.apaga)
      pon(soplo, JURA + V.apaga - 0.12, 0.5);
    const n = ac.sampleRate * 6, fuego = ac.createBuffer(1, n, ac.sampleRate), x = fuego.getChannelData(0);
    let bajo = 0;
    for (let i = 0;i < n; i++) {
      bajo += (Math.random() * 2 - 1 - bajo) * 0.03;
      x[i] = bajo * 0.35;
    }
    for (let c = 0;c < 46; c++) {
      const a = Math.random() * (n - 900) | 0, f = 0.08 + Math.random() ** 3 * 0.5;
      for (let i = 0;i < 700; i++)
        x[a + i] = (x[a + i] ?? 0) + (Math.random() * 2 - 1) * f * Math.exp(-i / 70);
    }
    pista(campo, A.efectos, [0, 0], [2.5, 0.45], [8.4, 0.4], [9.8, 0]);
    pista(fuego, A.efectos, [NOCHE + T2.prende, 0], [NOCHE + T2.prende + 2, 0.55], [NOCHE + T2.apaga, 0.55], [NOCHE + T2.fin, 0]);
    pista(campo, A.efectos, [FINAL + F.valle, 0], [FINAL + 13, 0.4], [FINAL + F.portada[0], 0.3], [FINAL + F.fin, 0]);
    ya = ac.currentTime + 0.2 - desde;
    cola.forEach((f) => f());
    return ya;
  }

  // src/intro.ts
  var RUTA3 = "pruebas/arte/intro-1/";
  var VERSION4 = 1;
  var fotos = new Map;
  function foto(n) {
    let p = fotos.get(n);
    if (!p) {
      p = (async () => {
        for (let i = 0;i < 4; i++) {
          const img = new Image;
          img.src = `${RUTA3}${n}?v=${VERSION4}${i ? `&otra=${i}` : ""}`;
          try {
            await img.decode();
            return img;
          } catch {
            await new Promise((r) => setTimeout(r, 400 * (i + 1)));
          }
        }
        return null;
      })();
      fotos.set(n, p);
    }
    return p;
  }
  var sonidos = null;
  function preparaIntro(vol) {
    ESCENAS2[0].pinturas.forEach((n) => void foto(n));
    if (!vol.mudo)
      sonidos ??= bajaSonidos();
  }
  function crearCuadros(p, lienzo, { casa, chispas, letra }, g, calmo) {
    const { pinta } = p;
    function camara(cx, cy, zoom) {
      const s = lienzo.width / lienzo.height, i = ANCHO / ALTO, w = Math.min(1, s / i) / zoom, h = Math.min(1, i / s) / zoom, m = 0.008;
      const c = (v, l) => l >= 1 - 2 * m ? 0.5 : Math.min(1 - l / 2 - m, Math.max(l / 2 + m, v));
      return { x: c(cx, w), y: c(cy, h), w, h };
    }
    const azar = (n) => {
      const x = Math.sin(n * 127.1) * 43758.5453;
      return x - Math.floor(x);
    };
    function saltan(t, cam, alfa, n, de) {
      for (let i = 0;i < n; i++) {
        const vida = 1.6 + azar(i) * 2.4, k = (t + azar(i + 50) * vida) % vida / vida, ronda = Math.floor((t + azar(i + 50) * vida) / vida), a = azar(i * 7 + ronda * 13);
        const [ox, oy, ancho, sube] = de[i % de.length] ?? [0, 0, 0, 0], x = ox + (a - 0.5) * ancho + Math.sin(k * 5 + i) * 0.012 + k * 0.02, y = oy - k * sube * (0.6 + azar(i + 9) * 0.7);
        const px = ((x - cam.x) / cam.w + 0.5) * chispas.width, py = ((y - cam.y) / cam.h + 0.5) * chispas.height, r = (0.001 + azar(i + 3) * 0.0013) * chispas.height / Math.min(cam.h, 1);
        const luz = alfa * Math.sin(Math.PI * Math.min(1, k * 1.15)) * (0.55 + 0.45 * Math.sin(t * 19 + i * 5));
        if (luz < 0.02)
          continue;
        const v = Math.cos(k * 5 + i) * 0.5 + 0.35, l = r * (2.2 + azar(i + 21) * 3);
        g.globalAlpha = Math.min(1, luz);
        g.strokeStyle = a > 0.6 ? "#ffc26a" : "#f4702c";
        g.lineCap = "round";
        g.lineWidth = r * 0.75;
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px - l * v, py + l);
        g.stroke();
      }
      g.globalAlpha = 1;
    }
    function escena1(t) {
      const k = calmo ? 0.5 : t / 10, alto = lienzo.width < lienzo.height;
      pinta("valle-solo.webp", "valle-mapa.png", camara(alto ? 0.44 : 0.47, 0.56, mezcla(1.1, 1.24, k)), { desl: [0, mezcla(-0.01, 0.012, k)], t: calmo ? 0 : t, alfa: entre(t, [0.3, 3]) * (1 - entre(t, [8.7, 9.9])), cara: 2, sol: 0, sube: -1, niebla: mezcla(1.5, 0.95, k) });
    }
    function recorre(t, ...pts) {
      const i = Math.max(0, Math.min(pts.length - 2, pts.findLastIndex((p) => t > p[0]))), a = pts[i], b = pts[i + 1];
      if (!a || !b)
        return camara(0.5, 0.5, 1);
      const k = entre(t, [a[0], b[0]]);
      return camara(mezcla(a[1], b[1], k), mezcla(a[2], b[2], k), mezcla(a[3], b[3], k));
    }
    function escena2(t) {
      if (t > D.fin)
        return;
      const alto = lienzo.width < lienzo.height, q = calmo ? 0.5 : t / D.fin;
      const cam = calmo ? camara(alto ? 0.4 : 0.5, 0.52, 1.06) : alto ? recorre(t, [0, 0.45, 0.45, 1.1], [3.4, 0.43, 0.48, 1.14], [6.6, 0.262, 0.55, 1.2], [10.6, 0.262, 0.55, 1.28], [13.6, 0.7, 0.5, 1.16], [D.fin, 0.7, 0.47, 1.28]) : recorre(t, [0, 0.5, 0.48, 1.06], [4.2, 0.48, 0.5, 1.1], [8.2, 0.36, 0.56, 1.42], [10.8, 0.36, 0.55, 1.46], [14, 0.63, 0.46, 1.34], [D.fin, 0.655, 0.44, 1.46]);
      pinta("1822.webp", "1822-mapa.png", cam, { desl: [mezcla(-0.014, 0.014, q), mezcla(0.004, -0.004, q)], t: calmo ? 0 : t, alfa: entre(t, [0.2, 2]) * (1 - entre(t, [D.fin - 1.3, D.fin - 0.1])), cara: 5, sol: calmo ? 0.8 : 1 - entre(t, D.ocaso), sube: q, destello: entre(t, [10.4, 12.2]) * (1 - entre(t, [18, 21])) });
    }
    function escena5(t) {
      if (t > M2.corte)
        return;
      const alto = lienzo.width < lienzo.height, sube = calmo ? 0.4 : entre(t, M2.crece), q = t / M2.corte;
      const cam = calmo ? camara(alto ? 0.62 : 0.5, 0.52, 1.05) : alto ? recorre(t, [0, 0.6, 0.72, 1.45], [4.4, 0.5, 0.5, 1.04], [7.6, 0.44, 0.49, 1.05], [10, 0.23, 0.66, 1.3], [11.4, 0.24, 0.67, 1.32], [14.4, 0.835, 0.66, 1.4], [M2.corte, 0.84, 0.68, 1.55]) : recorre(t, [0, 0.55, 0.74, 1.7], [4.4, 0.5, 0.5, 1.05], [7.6, 0.49, 0.49, 1.08], [10, 0.3, 0.68, 1.5], [11.4, 0.3, 0.69, 1.52], [14.6, 0.76, 0.68, 1.6], [M2.corte, 0.79, 0.7, 1.78]);
      pinta("loma.webp", "loma-mapa.png", cam, { desl: [mezcla(-0.007, 0.006, q), mezcla(0.008, -0.003, entre(t, [0, 6]))], t: calmo ? 0 : t, alfa: entre(t, [0.2, 2.2]), cara: 6, tela: "loma-polvo.webp", sube, prende: entre(t, [12, M2.corte]) });
    }
    function escena6(t) {
      if (t > C.fin)
        return;
      const alto = lienzo.width < lienzo.height, [a, b] = C.pasa, sube = Math.max(...C.pasa.map((m) => 1 - entre(Math.abs(t - m), [0.12, C.ancho]))), dos = t < b;
      const cam = alto ? calmo ? camara(0.22, 0.5, 1) : recorre(t, [0, 0.17, 0.5, 1], [b - 0.2, 0.17, 0.5, 1], [b + 0.2, 0.36, 0.5, 1], [11.8, 0.37, 0.5, 1], [16.4, 0.86, 0.5, 1], [C.fin, 0.86, 0.5, 1]) : camara(0.5, 0.52, 1.02);
      pinta(dos ? "camino-1.webp" : "camino-2.webp", null, cam, { desl: [0, 0], t: calmo ? 0 : t, alfa: entre(t, [0, 2.2]) * (1 - entre(t, [C.fin - 1.6, C.fin - 0.1])), cara: 7, tela: dos ? "camino-2.webp" : "camino-3.webp", prende: entre(t, [(dos ? a : b) - 0.12, (dos ? a : b) + 0.12]), sube, sol: entre(t, C.claro) });
    }
    function escena7(t) {
      if (t > E.fin)
        return;
      const alto = lienzo.width < lienzo.height, z = alto ? [1.75, 1.12, 1.2] : [2.2, 1.55, 1.75], y = alto ? 0.8 : 0.82, mano = alto ? 0.75 : 0.745;
      const cam = calmo ? camara(0.45, 0.45, 1.05) : recorre(t, [0, mano, y, z[0] * 1.08], [3.4, mano, y, z[0]], [6.4, 0.44, 0.38, z[1]], [10.6, 0.44, 0.44, z[2]], [12.3, mano, y, z[0]], [14, mano, y, z[0] * 1.03], [15.8, 0.44, 0.46, z[1]], [E.fin, 0.44, 0.34, z[2]]);
      const cual = t < 12.4 ? 0 : t >= E.sube ? 1 : -1;
      pinta("firma.webp", "firma-mapa.png", cam, {
        desl: calmo ? [0, 0] : [mezcla(-0.008, 0.008, t / E.fin), 0.003],
        t: calmo ? 0 : t,
        alfa: entre(t, [0.1, 1.6]) * (1 - entre(t, [E.fin - 1.3, E.fin - 0.1])),
        cara: 8,
        tela: "banderas-1861.webp",
        prende: cual,
        destello: cual ? t - E.sube : Math.max(0, t - E.baja),
        todos: t < E.callan ? entre(t, [0.4, 1]) * (1 - entre(t, [E.callan - 0.25, E.callan])) : 0,
        niebla: Math.min(1, t / E.callan),
        sol: 1 - 0.8 * entre(t, [10, 20])
      });
    }
    function escena3(t) {
      if (t > 14.6)
        return;
      const k = calmo ? 0.6 : entre(t, [0, V.apaga]), alto = lienzo.width < lienzo.height, viva = t < V.apaga ? entre(t, V.prende) : Math.max(0, 1 - (t - V.apaga) / 0.22);
      const x = !alto ? mezcla(0.5, 0.49, k) : calmo ? 0.49 : mezcla(mezcla(0.27, 0.68, entre(t, [1.5, 7.2])), 0.485, entre(t, [7.2, 10.5]));
      pinta("juramento.webp", "juramento-mapa.png", camara(x, mezcla(0.52, 0.535, k), alto ? mezcla(1.08, 1.32, k) : mezcla(1.02, 1.36, k)), { desl: [mezcla(-0.012, 0.012, k), mezcla(0.008, -0.01, k)], t: calmo ? 0 : t, alfa: 1, cara: 4, prende: viva, destello: t > V.apaga ? Math.exp(-(t - V.apaga) * 2.6) : 0 });
    }
    function escena8(t) {
      const r = calmo ? 0 : t, alto = lienzo.width < lienzo.height;
      if (t < F.valle + 1.6) {
        const k = calmo ? 0.5 : t / (F.valle + 1.6);
        pinta("manos.webp", "manos-mapa.png", camara(alto ? 0.665 : 0.54, mezcla(0.56, 0.44, k), mezcla(1.2, 1.08, k)), { desl: [mezcla(-0.01, 0.01, k), mezcla(0.016, -0.012, k)], t: r, alfa: entre(t, [0.2, 2.2]), cara: 3, sol: entre(t, [0.5, 7]) });
      }
      if (t > F.valle) {
        const a = calmo ? 1 : entre(t, F.abre), sube = calmo ? 1 : entre(t, F.sube), px = entre(t, F.pixel);
        const cam = camara(mezcla(alto ? 0.25 : 0.29, alto ? 0.355 : 0.5, a), mezcla(0.66, 0.5, a), mezcla(alto ? 1.75 : 2.2, 1.02, a));
        pinta("valle.webp", "valle-mapa.png", cam, { tela: "bandera.webp", desl: [mezcla(-0.006, 0.008, a), 0], t: r, alfa: entre(t, [F.valle, F.valle + 1.6]), cara: 2, sol: mezcla(0.42, 1, entre(t, [F.valle, 17])), sube, niebla: mezcla(0.75, 0.28, a), bloque: px > 0 ? mezcla(420, 110, px) : 0 });
      }
      casa.style.opacity = String(1 - entre(t, F.portada));
    }
    function escena4(t) {
      if (t > T2.fin)
        return;
      const { width: W, height: H } = lienzo, reloj = calmo ? 0 : t, final = 1 - entre(t, [T2.apaga, T2.fin - 0.3]), alto = W / H < 1;
      if (t > T2.tiro && t < T2.caras + 1.3) {
        const k = calmo ? 0.5 : (t - T2.tiro) / (T2.caras + 1.3 - T2.tiro), cam = camara(mezcla(alto ? 0.44 : 0.48, 0.53, k), mezcla(0.5, 0.58, k), mezcla(1.02, 1.36, k)), prende = entre(t, [T2.prende, T2.prende + 2.4]);
        pinta("puerta.webp", "puerta-mapa.png", cam, { desl: [mezcla(-0.014, 0.014, k), mezcla(0.004, -0.01, k)], t: reloj, alfa: 1, prende, destello: calmo ? 0 : 0.75 * Math.exp(-(t - T2.tiro) * 5) });
        saltan(reloj, cam, prende * (1 - entre(t, [T2.caras, T2.caras + 1])), 70, [[0.529, 0.52, 0.03, 0.3], [0.36, 0.56, 0.1, 0.26], [0.25, 0.58, 0.04, 0.22], [0.67, 0.58, 0.05, 0.22]]);
      }
      if (t > T2.caras) {
        const k = (t - T2.caras) / (T2.fin - T2.caras), b = entre(t, T2.barre), ax = mezcla(-0.12, 0.86, b), todos = entre(t, [T2.barre[1] - 1, T2.barre[1] + 1.6]);
        const cx = alto ? mezcla(Math.max(0.16, ax + 0.03), 0.7, entre(t, [T2.barre[1], T2.apaga])) : mezcla(0.49, 0.47, k), cam = camara(cx, 0.46, mezcla(1.03, 1.07, calmo ? 0 : k));
        const alfa = entre(t, [T2.caras, T2.caras + 1.3]);
        pinta("caras.webp", "caras-mapa.png", cam, { desl: calmo ? [0, 0] : [mezcla(-0.013, 0.013, k), 0.003 * Math.sin(k * 5)], t: reloj, alfa, cara: 1, ant: [ax, 0.5 + 0.03 * Math.sin(t * 1.3)], todos });
        saltan(reloj + 40, cam, alfa * 0.9 * final, 34, [[Math.min(0.9, Math.max(0.05, ax)), 1.02, 0.5, 0.7], [0.5, 1.04, 1.1, 0.7]]);
        if (final < 1) {
          g.globalCompositeOperation = "source-over";
          g.fillStyle = `rgba(0,0,0,${1 - final})`;
          g.fillRect(0, 0, W, H);
        }
      }
    }
    const escenas = [escena1, escena2, escena3, escena4, escena5, escena6, escena7, escena8];
    return (t) => {
      const s = innerWidth / innerHeight, hueco = s >= 1 && s < 1.7 ? innerWidth / 1.75 : innerHeight, d = Math.min(devicePixelRatio, 2, Math.max(1, ANCHO / innerWidth), 1.6 * ALTO / hueco);
      const W = Math.round(innerWidth * d), H = Math.round(hueco * d);
      if (lienzo.width !== W || lienzo.height !== H)
        for (const c of [lienzo, chispas]) {
          c.width = W;
          c.height = H;
          c.style.height = `${hueco}px`;
          c.style.top = `${(innerHeight - hueco) / 2}px`;
        }
      p.limpia(W, H);
      g.clearRect(0, 0, W, H);
      g.globalCompositeOperation = "lighter";
      const n = escenaEn(t);
      escenas[n]?.(t - (ESCENAS2[n]?.en ?? 0));
      const l = lineaEn(t);
      if (l && letra.textContent !== l.texto)
        letra.textContent = l.texto;
      letra.style.opacity = String(l ? entre(t, [l.desde, l.desde + 0.8]) * (1 - entre(t, [l.hasta - 0.6, l.hasta])) : 0);
    };
  }
  function monta(partes, calmo) {
    const lienzo = document.createElement("canvas"), g = partes.chispas.getContext("2d"), p = g && crearPintor(lienzo);
    if (!g || !p)
      return null;
    lienzo.setAttribute("aria-hidden", "true");
    partes.casa.prepend(lienzo);
    const cuadro = crearCuadros(p, lienzo, partes, g, calmo), sinEllas = new Set, pedidas = new Set;
    let cerrado = false, perdido = false;
    lienzo.addEventListener("webglcontextlost", () => {
      perdido = true;
    });
    const de = (n) => ESCENAS2[n]?.pinturas ?? [];
    return {
      cuadro,
      perdido: () => perdido,
      puesta: (n) => de(n).every((x) => p.tiene(x) || sinEllas.has(x)),
      pon(n) {
        if (pedidas.has(n))
          return;
        pedidas.add(n);
        p.deja(new Set([...de(n - 1), ...de(n)]));
        de(n).forEach((x) => void foto(x));
        (async () => {
          for (const x of de(n)) {
            const img = await foto(x);
            if (cerrado)
              return;
            if (img)
              p.cuelga(x, img);
            else
              sinEllas.add(x);
            await new Promise((r) => setTimeout(r, 120));
          }
        })();
      },
      cierra() {
        cerrado = true;
        lienzo.remove();
        p.cierra();
      }
    };
  }
  async function verIntro(partes, vol, calmo, alAbrir, desde = 0) {
    const { casa, letra, saltar } = partes, pase = monta(partes, calmo);
    if (!pase)
      return alAbrir(0);
    let ac = null, ya = 0, acaba = false, abierta = false;
    if (!vol.mudo)
      try {
        ac = new AudioContext;
        ac.resume().catch(() => {});
      } catch {
        ac = null;
      }
    const callar = () => {
      const a = ac;
      ac = null;
      if (a)
        a.close().catch(() => {});
    };
    const deja = () => {
      acaba = true;
    }, tecla = (e) => {
      if (e.key === "Escape")
        deja();
    };
    const oculta = () => {
      if (ac)
        (document.hidden || espera ? ac.suspend() : ac.resume()).catch(() => {});
    };
    let espera = false;
    letra.textContent = "";
    letra.style.opacity = "0";
    casa.style.opacity = "1";
    casa.classList.remove("sale");
    casa.hidden = false;
    saltar.onclick = deja;
    document.addEventListener("keydown", tecla);
    document.addEventListener("visibilitychange", oculta);
    saltar.focus({ preventScroll: true });
    const primera = escenaEn(desde);
    pase.pon(primera);
    let sonando = !ac;
    if (ac) {
      const a = ac;
      sonidos ??= bajaSonidos();
      suenaIntro(a, nivel2(vol), sonidos, desde).then((x) => {
        ya = x;
      }).catch(callar).finally(() => {
        sonando = true;
      });
    }
    try {
      await new Promise((listo) => {
        let t = desde, antes = performance.now(), parado = 0, cargando = 0, empezo = false;
        const paso = (ms) => {
          if (acaba || pase.perdido())
            return listo();
          requestAnimationFrame(paso);
          const dt = Math.min(0.1, Math.max(0, (ms - antes) / 1000));
          antes = ms;
          if (!empezo)
            empezo = sonando && pase.puesta(primera);
          if (empezo && !espera) {
            if (ac) {
              const a = Math.max(desde, ac.currentTime - ya);
              parado = a > t ? 0 : parado + dt;
              t = Math.max(t, a);
              if (parado > 2)
                callar();
            } else
              t += dt;
          }
          const n = escenaEn(t), falta = !empezo || !pase.puesta(n);
          pase.pon(n);
          if (empezo && falta !== espera) {
            espera = falta;
            oculta();
          }
          cargando = falta ? cargando + dt : 0;
          if (falta) {
            pase.cuadro(-1);
            if (cargando > 0.7) {
              letra.textContent = "Cargando…";
              letra.style.opacity = "0.8";
            }
            return;
          }
          if (t - (ESCENAS2[n]?.en ?? 0) > 1) {
            pase.pon(n + 1);
            ESCENAS2[n + 2]?.pinturas.forEach((x) => void foto(x));
          }
          if (!abierta && t > FINAL + F.portada[0]) {
            abierta = true;
            casa.classList.add("sale");
            alAbrir(ac ? t - (MUSICA[0]?.[0] ?? 0) : 0);
          }
          if (t >= DURA)
            return deja();
          pase.cuadro(t);
        };
        requestAnimationFrame(paso);
      });
    } finally {
      document.removeEventListener("keydown", tecla);
      document.removeEventListener("visibilitychange", oculta);
      callar();
      casa.hidden = true;
      pase.cierra();
      fotos.clear();
      sonidos = null;
      if (!abierta)
        alAbrir(0);
    }
  }
  async function paraIntro(partes, t, calmo = false) {
    const pase = monta(partes, calmo);
    if (!pase)
      return;
    partes.casa.hidden = false;
    const n = escenaEn(t);
    pase.pon(n);
    while (!pase.puesta(n))
      await new Promise((r) => setTimeout(r, 50));
    pase.cuadro(t);
  }

  // src/ordenes.ts
  var NOMBRES = { mover: "Mover", atacar: "Atacar", metralla: "Metralla", bala: "Bala" };
  var nombreDe = (o) => NOMBRES[o];
  var PASO = {
    mover: ["Toca una casilla clara.", "No tiene adónde ir."],
    atacar: ["Toca un enemigo marcado.", "No alcanza a nadie este turno."],
    metralla: ["Toca un enemigo marcado.", "Nadie a 2 casillas. Déjalos venir."],
    bala: ["Toca un enemigo marcado.", "Nadie a 3 casillas."]
  };
  function alcanza(s, u, reach, o) {
    if (o === "mover")
      return [];
    if (o === "atacar")
      return s.units.filter((d) => d.side !== u.side && reach.some((t) => targets(s, u, t).includes(d)));
    return targets(s, u, u).filter((d) => forecast(s, u, u, d).grape === (o === "metralla"));
  }
  function ordenesDe(s, u, reach) {
    const gun = u.type === "art", libre = reach.some((t) => t.x !== u.x || t.y !== u.y);
    const op = (id, si, no, hay = alcanza(s, u, reach, id).length > 0) => ({ id, nombre: NOMBRES[id], nota: hay ? si : no, hay });
    return [
      op("mover", gun ? "Y no dispara" : "", "Sin espacio", libre),
      ...gun ? [op("metralla", "2 casillas, mucho daño", "Nadie a 2 casillas"), op("bala", "3 casillas, poco daño", "Nadie a 3 casillas")] : [op("atacar", "", "Nadie a tiro")]
    ];
  }
  var cruce = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  function hueco(dentro, menu, unidad, enemigos, casillas = []) {
    const { w, h } = menu, aire = 8, cx = unidad.x + unidad.w / 2, cy = unidad.y + unidad.h / 2;
    const xs = [unidad.x - w - aire, unidad.x + unidad.w + aire, cx - w / 2], ys = [cy - h / 2, unidad.y - h - aire, unidad.y + unidad.h + aire, unidad.y, unidad.y + unidad.h - h];
    let mejor = { v: Infinity, x: 0, y: 0 };
    for (const x0 of xs)
      for (const y0 of ys) {
        const x = Math.max(dentro.x, Math.min(dentro.x + dentro.w - w, x0)), y = Math.max(dentro.y, Math.min(dentro.y + dentro.h - h, y0)), c = { x, y, w, h };
        const v = cruce(c, unidad) * 3 + enemigos.reduce((n, e) => n + cruce(c, e), 0) + casillas.reduce((n, e) => n + cruce(c, e), 0) * 0.3 + Math.hypot(x + w / 2 - cx, y + h / 2 - cy);
        if (v < mejor.v)
          mejor = { v, x, y };
      }
    return { x: mejor.x, y: mejor.y };
  }

  // src/ui.ts
  var IDS = {
    board: HTMLCanvasElement,
    cara: HTMLCanvasElement,
    dlg: HTMLDialogElement,
    cards: HTMLButtonElement,
    mute: HTMLButtonElement,
    leer: HTMLButtonElement,
    antes: HTMLButtonElement,
    luego: HTMLButtonElement,
    attack: HTMLButtonElement,
    wait: HTMLButtonElement,
    cancel: HTMLButtonElement,
    undo: HTMLButtonElement,
    end: HTMLButtonElement,
    todo: HTMLButtonElement,
    menos: HTMLButtonElement,
    mas: HTMLButtonElement,
    vistas: HTMLButtonElement,
    pista: HTMLButtonElement,
    saltar: HTMLButtonElement,
    clock: HTMLElement,
    wrap: HTMLElement,
    vista: HTMLElement,
    banner: HTMLElement,
    globo: HTMLElement,
    ordenes: HTMLElement,
    zoom: HTMLElement,
    panel: HTMLElement,
    info: HTMLElement,
    ficha: HTMLElement,
    completa: HTMLElement,
    paso: HTMLElement,
    cual: HTMLElement,
    escena: HTMLElement,
    bocadillo: HTMLElement,
    pico: HTMLElement,
    voz: HTMLElement,
    nota: HTMLElement,
    texto: HTMLElement,
    volumen: HTMLElement,
    volmus: HTMLInputElement,
    volefe: HTMLInputElement,
    callar: HTMLButtonElement,
    portada: HTMLElement,
    cielo: HTMLCanvasElement,
    titulo: HTMLElement,
    toca: HTMLButtonElement,
    jugar: HTMLButtonElement,
    opciones: HTMLButtonElement,
    banderin: HTMLButtonElement,
    intro: HTMLElement,
    lumbre: HTMLCanvasElement,
    subtitulo: HTMLElement,
    saltaintro: HTMLButtonElement,
    verintro: HTMLButtonElement,
    misiones: HTMLElement,
    mapa: HTMLElement,
    mision: HTMLElement,
    altitulo: HTMLButtonElement,
    avanza: HTMLElement,
    dlgbody: HTMLElement,
    dlgbtns: HTMLElement
  };
  function $(id) {
    const el = document.getElementById(id);
    if (!(el instanceof IDS[id]))
      throw new Error(`falta #${id} en index.html`);
    return el;
  }
  function lienzo(c) {
    const g = c.getContext("2d");
    if (!g)
      throw new Error("el navegador no puede dibujar en canvas");
    return g;
  }
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var s = create();
  var estado = { fase: "ocupado" };
  var ocupado = () => estado.fase === "ocupado" || estado.fase === "leyendo";
  function plan() {
    const e = estado.fase === "leyendo" ? estado.vuelve : estado;
    return e.fase === "espera" || e.fase === "enemigo" || e.fase === "ocupado" ? null : e;
  }
  function mirado() {
    const e = estado.fase === "leyendo" ? estado.vuelve : estado;
    return e.fase === "enemigo" ? e : null;
  }
  var destino = (p) => p.fase === "unidad" ? null : p.to;
  var seMueve = (p) => {
    const to = destino(p);
    return !!to && (to.x !== p.u.x || to.y !== p.u.y);
  };
  var pos = new Map;
  var ghosts = new Map;
  var rumbo = new Map;
  var gestos = new Map;
  var fx = [];
  var shake = 0;
  var abiertas = new Map;
  var wide = matchMedia("(min-width: 800px) and (min-height: 501px)");
  var cuenta = { metralla: 0, carga: 0 };
  var senal = null;
  var asoma = null;
  var apunte = null;
  var visible = null;
  var dicho = new Set;
  var reparto = null;
  var hablando = null;
  var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  var claves = (o) => Object.keys(o);
  var clave2 = (p) => clave(p.x, p.y);
  var son = crearSonido(leeVolumen(guardado("volumen")));
  var musicaDeTurno = () => son.musica(s.turn >= MAX_TURN - 1 || tomados().length ? "marcha" : "calma");
  document.addEventListener("click", (e) => {
    const o = e.target instanceof Element ? e.target : null, b = o?.closest("button");
    if (o?.closest("#cards,#banderin,.pieza,#mision li,#leer,#antes,#luego,.porque,#dlgbtns,#escena,summary"))
      son.suena("papel");
    else if (b)
      son.suena("toque");
    if (e.detail > 0 && b?.closest("header,#wrap,#panel"))
      b.blur();
  }, true);
  var DETRAS = 9;
  var enLinea = () => s.units.filter((u) => u.side === "dr" && u.y <= DETRAS);
  function guardado(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  }
  function guarda(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {}
  }
  var pedido = false;
  function repinta() {
    if (pedido)
      return;
    pedido = true;
    requestAnimationFrame(() => {
      pedido = false;
      draw();
    });
  }
  var campo = crearCampo($("board"), lienzo($("board")), $("vista"), {
    quieto: calm,
    botones: { todo: $("todo"), menos: $("menos"), mas: $("mas"), vista: $("vistas") },
    repinta,
    plano: guardado("vista") === "arriba",
    alCambiarVista: (p) => {
      guarda("vista", p ? "arriba" : "diagonal");
      quitaPista();
      sigueElegida();
    },
    toque: tocar,
    inicio: enLinea
  });
  function sigueElegida() {
    const p = plan();
    if (p && !ocupado())
      requestAnimationFrame(() => void mirar(...hittable(p), p.u));
  }
  function sugiereVista() {
    if (wide.matches || guardado("vista") || guardado("pista"))
      return;
    $("pista").hidden = false;
    $("vistas").classList.add("brilla");
  }
  function quitaPista() {
    if ($("pista").hidden)
      return;
    $("pista").hidden = true;
    $("vistas").classList.remove("brilla");
    guarda("pista", "vista");
  }
  $("pista").onclick = () => $("vistas").click();
  async function mirar(...ps) {
    const [dx, dy] = campo.falta(ps, $("vista").clientHeight);
    if (Math.hypot(dx, dy) < 3)
      return;
    let hecho = 0;
    await anim(280, (k) => {
      const q = k * (2 - k);
      campo.mueve(dx * (q - hecho), dy * (q - hecho));
      hecho = q;
    });
  }
  function linea() {
    const [cerca] = enLinea().flatMap((u) => haitianas().map((e) => ({ u, e, d: dist(u, e) }))).sort((a, b) => a.d - b.d);
    if (!cerca || wide.matches)
      return mirar(...cerca ? [cerca.e] : [], ...enLinea());
    const vecinas = enLinea().filter((u) => u !== cerca.u).sort((a, b) => dist(a, cerca.u) - dist(b, cerca.u)).slice(0, 3);
    return mirar(cerca.e, ...vecinas, cerca.u);
  }
  var ordenVista = (p) => p.fase === "unidad" ? asoma ?? p.orden : null;
  function marcasDeOrden({ u, reach }, o) {
    const z = zones({ fase: "unidad", orden: o, u, reach }), blancos = alcanza(s, u, reach, o);
    return {
      fuego: o === "atacar" ? new Set([...z.fire, ...reach.map(clave2)]) : new Set(o === "bala" ? [...z.fire].filter((k) => !z.grape.has(k)) : []),
      metralla: o === "metralla" ? z.grape : new Set,
      pequenas: false,
      pasos: o === "mover" ? reach.filter((t) => t.x !== u.x || t.y !== u.y) : [],
      blancos: blancos.map((u) => ({ u, elegido: false })),
      marcos: [{ p: u, col: "#fff", ancho: 3 }, ...blancos.map((d) => ({ p: d, col: "#e0202e", ancho: 3 }))]
    };
  }
  function marcas(p) {
    const o = ordenVista(p);
    if (o)
      return marcasDeOrden(p, o);
    const { u, reach } = p, to = destino(p), gun = u.type === "art", z = zones(p), foe = p.fase === "blanco" ? p.foe : null;
    return {
      fuego: z.fire,
      metralla: z.grape,
      pequenas: gun,
      blancos: hittable(p).map((u) => ({ u, elegido: u === foe })),
      pasos: reach.filter((t) => !gun || t.x !== u.x || t.y !== u.y),
      marcos: [
        { p: u, col: "#fff", ancho: 3 },
        ...to && seMueve(p) ? [{ p: to, col: "#f5d547", ancho: 3 }] : [],
        ...hittable(p).map((d) => ({ p: d, col: d === foe ? "#fff" : "#e0202e", ancho: d === foe ? 4 : 3 }))
      ]
    };
  }
  function marcasDe(u) {
    const { pasos, fuego, blancos } = amenaza(s, u), pisa = new Set(pasos.map(clave2));
    return {
      fuego: new Set([...fuego].filter((k) => !pisa.has(k))),
      metralla: new Set,
      pequenas: false,
      blancos: [],
      pasos,
      marcos: [{ p: u, col: "#fff", ancho: 3 }, ...blancos.map((d) => ({ p: d, col: "#e0202e", ancho: 3 }))]
    };
  }
  function marcasDeSenal() {
    const u = senal && senal.turno === s.turn && !cuenta.metralla && !ocupado() ? byId(s, senal.id) : undefined;
    if (!u || u.done)
      return null;
    return { fuego: new Set, metralla: zones({ fase: "unidad", orden: null, u, reach: [] }).grape, pequenas: true, blancos: [], pasos: [], marcos: [{ p: u, col: "#f5d547", ancho: 4 }] };
  }
  function marcasDeApunte(p) {
    if (!apunte)
      return {};
    const { to } = apunte;
    if (apunte.hace === "ir")
      return { apuntada: to };
    const aqui = destino(p) ?? p.u;
    return { apuntada: apunte.foe, ...clave2(aqui) === clave2(to) ? {} : { marcos: [...marcas(p).marcos, { p: to, col: "#f5d547", ancho: 3 }] } };
  }
  function draw() {
    const antes = apunte;
    apunte = queHaria();
    const pelea = apunte?.hace === "atacar" ? apunte : null, era = antes?.hace === "atacar" ? antes : null;
    if (pelea?.foe !== era?.foe || pelea && era && clave2(pelea.to) !== clave2(era.to))
      informa();
    const m = mirado(), p = plan(), lost = tomados(), vista = p && ordenVista(p), aTiro = p && (vista ? alcanza(s, p.u, p.reach, vista) : hittable(p));
    campo.pinta({
      piezas: [...s.units, ...ghosts.values()].map((u) => ({
        u,
        fuerza: u.hp,
        rumbo: rumbo.get(u.id),
        gesto: gestos.get(u.id),
        caida: ghosts.has(u.id) && u.hp <= 0,
        p: pos.get(u.id) ?? (p && p.u === u && !ocupado() ? destino(p) : null) ?? u,
        tenue: !ocupado() && !gestos.has(u.id) && (u.side === "dr" ? u.done : !!aTiro && !aTiro.includes(u)),
        lista: u.side === "dr" && !u.done && !ocupado(),
        barra: u === p?.u || u === m?.foe || !!aTiro && aTiro.includes(u),
        brilla: u === pelea?.foe
      })),
      marcas: p ? { ...marcas(p), ...marcasDeApunte(p) } : m ? marcasDe(m.foe) : marcasDeSenal(),
      escena: reparto,
      efectos: fx,
      temblor: shake,
      fuertes: FORTS.map((f) => ({ p: f, nombre: f.name, tomado: lost.includes(f) }))
    });
    colocar();
    bocadillo();
    ponMenu();
  }
  var tomados = () => FORTS.filter((f) => s.units.some((u) => {
    const p = pos.get(u.id) || u;
    return u.side === "ht" && u.x === f.x && u.y === f.y && Math.abs(p.x - u.x) + Math.abs(p.y - u.y) < 0.3;
  }));
  function zones(p) {
    const { u, reach } = p, to = destino(p);
    const range = TYPES[u.type].range, fire = new Set, grape = new Set;
    const from = u.type === "art" ? seMueve(p) ? [] : [u] : to ? [to] : reach;
    for (let y = 0;y < H; y++)
      for (let x = 0;x < W; x++) {
        const d = Math.min(99, ...from.map((t) => dist(t, { x, y })));
        if (d < 1 && (u.type === "art" || to))
          continue;
        if (d <= range)
          fire.add(clave(x, y));
        if (from.some((t) => conMetralla(u, t, { x, y })))
          grape.add(clave(x, y));
      }
    if (u.type !== "art" && !to)
      reach.forEach((t) => fire.delete(clave2(t)));
    return { fire, grape };
  }
  function anim(ms, fn) {
    return new Promise((res) => {
      const t0 = performance.now(), dur = calm ? Math.min(ms, 80) : ms;
      let over = false;
      const finish = () => {
        if (over)
          return;
        over = true;
        fn(1);
        repinta();
        res();
      };
      const step = (t) => {
        if (over)
          return;
        const k = Math.min(1, (t - t0) / dur);
        fn(Math.max(0, k));
        repinta();
        if (k < 1)
          requestAnimationFrame(step);
        else
          finish();
      };
      requestAnimationFrame(step);
      setTimeout(finish, dur + 250);
    });
  }
  var ordenes = new Map;
  var marchas = new Set;
  var ritmo = 1;
  function orden(id) {
    const yo = {};
    ordenes.set(id, yo);
    return () => ordenes.get(id) === yo;
  }
  function aparte(p) {
    marchas.add(p);
    p.finally(() => marchas.delete(p));
  }
  async function calma() {
    while (marchas.size)
      await Promise.all(marchas);
  }
  async function pasar(id, c, aviso = () => {}, sacude = []) {
    const mia = orden(id);
    for (let i = calm ? c.toca : 0;i < c.cols.length; i++) {
      if (!mia()) {
        if (i <= c.toca)
          aviso();
        return false;
      }
      gestos.set(id, { pose: { fila: c.fila, col: c.cols[i] ?? 0 }, sacude: sacude[i] ?? 0, alfa: 1 });
      repinta();
      if (i === c.toca)
        aviso();
      await sleep(calm ? 260 : (c.ms[i] ?? 100) * ritmo);
      if (calm)
        break;
    }
    if (!mia())
      return false;
    gestos.delete(id);
    repinta();
    return true;
  }
  async function caminar(u, ruta, porCasilla, huye = false) {
    const mia = orden(u.id), n = ruta.length - 1, [desde] = ruta;
    if (!desde || n < 1)
      return;
    pos.set(u.id, { x: desde.x, y: desde.y });
    const para = u.type === "cav" ? son.suena("galope", { desde: 0.8 }) : null;
    let pie = 0;
    await anim(porCasilla * n, (k) => {
      if (!mia())
        return;
      const d = k * n, i = Math.min(n - 1, Math.floor(d)), a = ruta[i] ?? desde, b = ruta[i + 1] ?? a, t = d - i, r = { x: Math.sign(b.x - a.x), y: Math.sign(b.y - a.y) };
      rumbo.set(u.id, r);
      pos.set(u.id, { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
      gestos.set(u.id, { pose: paso(u, r, d, huye), sacude: 0, alfa: 1 });
      if (!para && pisadas(d) > pie) {
        pie = pisadas(d);
        son.pisa(u.side === "ht" ? 0.6 : 1);
      }
    });
    para?.(0.5);
    if (mia())
      gestos.delete(u.id);
  }
  async function caer(u) {
    const c = caida(u, rumbo.get(u.id)), fila = c.fila, col = c.cols[c.cols.length - 1] ?? 8;
    if (await pasar(u.id, c)) {
      const mia = orden(u.id);
      await anim(450, (k) => {
        if (mia())
          gestos.set(u.id, { pose: { fila, col }, sacude: 0, alfa: 1 - k });
      });
      if (!mia())
        return;
    }
    ghosts.delete(u.id);
    gestos.delete(u.id);
    pos.delete(u.id);
    repinta();
  }
  function atacar(u, a, metralla = false) {
    const p = pos.get(u.id) ?? u, r = { x: a.x - p.x, y: a.y - p.y };
    rumbo.set(u.id, r);
    const recto = Math.abs(r.y) >= Math.abs(r.x), corto = u.type === "art" && !!unitAt(s, u.x + (recto ? 0 : Math.sign(r.x)), u.y + (recto ? Math.sign(r.y) : 0));
    return new Promise((toca) => {
      const c = ataque(u, r, corto), filo = u.type === "and" || u.type === "cav";
      if (filo)
        son.suena("choque", { en: calm ? 0 : c.ms.slice(0, c.toca).reduce((t, m) => t + m, 0) * ritmo / 1000 });
      pasar(u.id, c, () => {
        if (!filo)
          son.suena(u.type !== "art" ? "fusil" : metralla ? "metralla" : "canon");
        if (u.type === "art" && !calm)
          anim(260, (k) => {
            shake = 6 * (1 - k);
          });
        toca();
      }).then((entero) => {
        if (entero && corto && !calm)
          pasar(u.id, finCorto(u, r));
      });
    });
  }
  async function celebrar(us) {
    us.forEach((u) => rumbo.delete(u.id));
    await Promise.all(us.map(async (u, i) => {
      await sleep(i % 4 * 110);
      await pasar(u.id, victoria());
    }));
  }
  var alReves = (r) => r && { x: -r.x, y: -r.y };
  async function perform(fn) {
    const before = new Map(s.units.map((u) => [u.id, { ...u }]));
    const ev = fn() ?? [];
    const real = s.units.map((u) => [u, u.hp]);
    real.forEach(([u]) => {
      const b = before.get(u.id);
      if (b)
        u.hp = b.hp;
    });
    for (const [id, u] of before)
      if (!byId(s, id)) {
        ghosts.set(id, u);
        pos.set(id, { x: u.x, y: u.y });
      }
    for (const e of ev)
      if (e.t === "move" && e.path[0])
        pos.set(e.id, { ...e.path[0] });
    const quien = (id) => byId(s, id) ?? ghosts.get(id);
    const ataque = ev.find((e) => e.t === "attack"), huyen = ev.filter((e) => e.t === "flee");
    let golpes = 0;
    for (const e of ev) {
      if (e.t === "move") {
        const u = quien(e.id), desde = e.path[0], fin = e.path[e.path.length - 1];
        if (!u || !desde || !fin)
          continue;
        await mirar(desde, fin);
        const va = caminar(u, e.path, u.side === "ht" ? u.type === "cav" ? 130 : 170 : u.type === "art" ? 420 : 230).then(() => {
          if (ghosts.has(u.id))
            return;
          pos.delete(u.id);
          if (!ataque)
            rumbo.delete(u.id);
          repinta();
        });
        if (u.side === "ht" && !ataque && !"FC".includes(tile(fin.x, fin.y))) {
          aparte(va);
          await sleep(110);
        } else
          await va;
      } else if (e.t === "attack") {
        const u = quien(e.id);
        await mirar(e.from, e.to);
        if (e.charge)
          banner("¡A la carga!", 500);
        if (e.side === "ht")
          son.musica("combate");
        if (u)
          await atacar(u, e.to, e.grape);
        if (e.side === "dr" && e.grape)
          cuenta.metralla++;
        if (e.side === "dr" && e.charge)
          cuenta.carga++;
        if (e.side === "dr" && e.grape && e.splash) {
          card("metralla");
          if (!huyen.length)
            dice("metralla");
        }
        if (e.charge) {
          card("andulleros");
          dice("carga");
        }
      } else if (e.t === "hit") {
        const u = quien(e.id);
        if (!u)
          continue;
        if (ataque && e.id === ataque.id) {
          const d = [...before.values()].map((b) => quien(b.id)).find((o) => o?.x === ataque.to.x && o.y === ataque.to.y && o.side !== ataque.side);
          await sleep(calm ? 60 : 330 * ritmo);
          if (d)
            await atacar(d, ataque.from, conMetralla(d, d, ataque.from));
        } else if (golpes++ === 0 || !rumbo.has(e.id))
          rumbo.set(e.id, alReves(ataque && rumbo.get(ataque.id)) ?? { x: 0, y: 0 });
        u.hp = Math.max(0, u.hp - e.n);
        const f = { x: e.x, y: e.y, a: 0, text: "-" + e.n, col: e.side === "dr" ? "#ffd0c8" : "#fff2a8" };
        fx.push(f);
        anim(700, (k) => {
          f.a = k;
        }).then(() => {
          fx = fx.filter((o) => o !== f);
          repinta();
        });
        if (e.dead)
          aparte(caer(u));
        else
          pasar(u.id, herida(u, rumbo.get(u.id)), undefined, u.type === "art" ? [] : SACUDE);
        if (e.river && e.side === "ht")
          card("rio");
        await sleep(calm ? 40 : 40 * ritmo);
      } else if (e.t !== "flee")
        ;
    }
    if (huyen.length) {
      await sleep(calm ? 0 : 350);
      await mirar(...huyen.map((e) => e.from));
      banner("¡La caballería huye!", 900);
      card("caballeria");
      dice("huida", true);
      await Promise.all(huyen.map(async (e) => {
        const u = quien(e.id);
        if (!u)
          return;
        const ruta = [];
        for (let y = e.from.y;y >= e.to.y - 1; y--)
          ruta.push({ x: e.from.x, y });
        await caminar(u, ruta, 190, true);
        ghosts.delete(u.id);
        pos.delete(u.id);
        gestos.delete(u.id);
      }));
    }
    if (golpes)
      await sleep(calm ? 60 : 320 * ritmo);
    real.forEach(([u, hp]) => {
      u.hp = hp;
    });
    repinta();
  }
  function banner(t, ms) {
    $("banner").textContent = t;
    $("banner").classList.add("on");
    return sleep(ms).then(() => $("banner").classList.remove("on"));
  }
  var haitianas = () => s.units.filter((u) => u.side === "ht");
  var terminada = () => s.over;
  var canon = () => s.units.find((u) => u.quien === "lopez");
  var lugar = () => canon() || s.units.filter((u) => u.side === "dr").sort((a, b) => b.y - a.y)[0];
  function colocar() {
    const el = $("globo"), u = el.hidden ? undefined : lugar();
    if (!u)
      return;
    const p = pos.get(u.id) || u, q = campo.sitio(p, u), h = el.offsetHeight, v = $("vista"), W = $("wrap").clientWidth;
    const x = v.offsetLeft + q.x, izq = Math.max(4, Math.min(W - el.offsetWidth - 4, x - el.offsetWidth / 2));
    el.style.left = izq + "px";
    el.style.setProperty("--pico", Math.max(14, Math.min(el.offsetWidth - 26, x - izq)) + "px");
    el.style.top = Math.max(4, Math.min($("wrap").clientHeight - h - 4, v.offsetTop + q.arriba - h - 20)) + "px";
  }
  function dice(k, urgente = false) {
    if (dicho.has(k) || s.over || !lugar() || hablando && !urgente)
      return;
    dicho.add(k);
    const b = s, el = $("globo"), t = FRASES[k], yo = hablando = {};
    el.innerHTML = `<b>Toño</b>${t}`;
    el.hidden = false;
    colocar();
    (async () => {
      for (let i = 0;i < 1800 + t.length * 45 && hablando === yo && s === b && !s.over && $("escena").hidden; i += 100)
        await sleep(100);
      if (hablando === yo) {
        hablando = null;
        el.hidden = true;
      }
    })();
  }
  function bocadillo() {
    const el = $("bocadillo");
    if (!reparto)
      return;
    const h = reparto.habla?.(), W = $("escena").clientWidth, H = $("escena").clientHeight, { offsetWidth: w, offsetHeight: a } = el, borde = 10;
    const q = h && campo.boca(h), dentro = !!q && q.x > 0 && q.x < W && q.abajo > 0 && q.arriba < H;
    el.classList.toggle("leyenda", !q);
    el.classList.toggle("lejos", !!q && !dentro);
    if (!q || !dentro) {
      el.style.left = Math.round((W - w) / 2) + "px";
      el.style.top = H - a - 14 + "px";
      return;
    }
    const debajo = q.arriba - a - 18 < 4 && q.abajo + a + 18 < H, y = Math.max(8, Math.min(H - a - 14, debajo ? q.abajo + 18 : q.arriba - a - 18));
    const tope = W - w - (y < 60 && W > w + 120 ? 105 : borde);
    const x = Math.max(borde, Math.min(tope, q.x - w * 0.42));
    el.classList.toggle("debajo", debajo);
    el.style.left = Math.round(x) + "px";
    el.style.top = Math.round(y) + "px";
    $("pico").style.left = Math.round(Math.max(26, Math.min(w - 40, q.x - x))) + "px";
  }
  async function escena(k, tropas) {
    if (dicho.has(k))
      return;
    const OESTE = { x: 0, y: -1 }, ESTE = { x: 0, y: 1 };
    const CALLE = 11;
    const inicio = k === "inicio", final = k === "tregua";
    son.musica(k === "giro" ? "marcha" : "recuerdo");
    if (!final)
      dicho.add(k);
    const libre = ([x, y]) => !unitAt(s, x, y) && tile(x, y) !== "#", c = canon();
    const lados = c ? [[c.x, c.y + 1], [c.x - 1, c.y + 1], [c.x + 1, c.y + 1], [c.x, c.y + 2]] : [];
    const [tx, ty] = lados.concat([[7, 10], [8, 10], [7, 11], [5, 10]]).find((p) => p[1] < H && libre(p)) ?? [7, 10];
    const propia = (x, y) => unitAt(s, x, y)?.side === "dr";
    const [mx, my] = [[7, 4], [7, 3], [7, 5], [3, 4], [3, 3], [7, 2]].find(([x, y]) => !propia(x, y) && !propia(x + 1, y)) ?? [7, 4];
    const gente = {
      tono: { k: "tono", x: inicio ? CENTRO : tx, y: inicio ? CALLE : ty, rumbo: OESTE },
      imbert: { k: "imbert", x: 3, y: CALLE, rumbo: OESTE },
      enviado: { k: "enviado", x: mx, y: -1, rumbo: ESTE },
      nuestro: { k: "nuestro", x: mx + 1, y: DETRAS + 1, rumbo: OESTE }
    };
    const { tono, enviado, nuestro } = gente;
    const primeros = [...inicio ? [gente.imbert] : [], ...inicio || !c ? [tono] : [], ...final ? [enviado] : []];
    reparto = { actores: primeros, solo: inicio, habla: null };
    const mueveReparto = (r) => {
      if (reparto)
        reparto = { ...reparto, ...r };
    };
    const enEscena = (v) => reparto?.actores.find((a) => a.k === v);
    if (c)
      rumbo.delete(c.id);
    const fila = tropas.map((u) => {
      const p = { x: u.x, y: final ? u.y : u.y - 5 };
      pos.set(u.id, p);
      return { u, p };
    });
    let viva = true, eleccion;
    let seguir = () => {};
    const pasos = new Map;
    const va = (o, x, y, ms, da) => {
      const a = { x: o.x, y: o.y }, yo = {}, r = { x: x - a.x, y: y - a.y }, largo = Math.hypot(r.x, r.y);
      pasos.set(o, yo);
      return anim(ms, (q) => {
        if (viva && pasos.get(o) === yo) {
          o.x = a.x + (x - a.x) * q;
          o.y = a.y + (y - a.y) * q;
          da(r, q < 1 && largo ? q * largo : undefined);
        }
      });
    };
    const marcha = (u, p, x, y) => void va(p, x, y, 1800, (r, d) => {
      if (d === undefined) {
        gestos.delete(u.id);
        rumbo.delete(u.id);
      } else {
        rumbo.set(u.id, r);
        gestos.set(u.id, { pose: paso(u, r, d), sacude: 0, alfa: 1 });
        son.pisa(0.5);
      }
    });
    const anda = (o, x, y, porCasilla) => {
      const n = Math.hypot(x - o.x, y - o.y);
      let pie = 0;
      return n ? va(o, x, y, n * porCasilla, (r, d) => {
        o.rumbo = r;
        o.d = d;
        if (d !== undefined && pisadas(d) > pie) {
          pie = pisadas(d);
          son.pisa();
        }
      }) : Promise.resolve();
    };
    const llegaTono = async () => {
      await anda(tono, tx, CALLE, 210);
      await anda(tono, tx, ty, 210);
      if (!c || !viva)
        return void (tono.rumbo = OESTE);
      await va(tono, c.x, c.y, 420, (r, d) => {
        tono.rumbo = r;
        tono.d = d;
        tono.puesto = d === undefined ? 1 : Math.hypot(tono.x - tx, tono.y - ty) / Math.hypot(c.x - tx, c.y - ty);
      });
      if (viva && reparto) {
        mueveReparto({ actores: reparto.actores.filter((a) => a !== tono), solo: false });
        repinta();
      }
    };
    const mueve = {
      columnas: () => fila.forEach(({ u, p }) => marcha(u, p, u.x, u.y)),
      corre: () => void llegaTono(),
      retirada: () => fila.forEach(({ u, p }, i) => marcha(u, p, 1 + i % (W - 1), Math.floor(i / (W - 1)))),
      enviado: () => void anda(enviado, mx, my, 320),
      encuentro: () => {
        anda(enviado, mx, my, 100).then(() => {
          enviado.rumbo = { x: 1, y: 0 };
          repinta();
        });
        mueveReparto({ actores: [...primeros, nuestro] });
        anda(nuestro, mx + 1, my, 300).then(() => {
          if (nuestro.y === my)
            nuestro.rumbo = { x: -1, y: 0 };
          repinta();
        });
      },
      regreso: () => {
        anda(enviado, mx, -1, 320);
        anda(nuestro, mx + 1, DETRAS + 1, 300).then(() => {
          nuestro.rumbo = OESTE;
          repinta();
        });
      },
      marcha: () => fila.forEach(({ u, p }) => marcha(u, p, p.x, -3))
    };
    const el = $("escena");
    const antes = campo.toma();
    document.body.classList.add("cine");
    el.hidden = false;
    campo.mide();
    const base = campo.toma().tw;
    let toma = null;
    const vuela = (a, sigue) => {
      const yo = toma = {}, de = campo.toma();
      anim(750, (k) => {
        if (toma !== yo)
          return;
        const t = a(), q = k * k * (3 - 2 * k), m = (x, y) => x + (y - x) * q;
        campo.pon({ tw: m(de.tw, t.tw), cx: m(de.cx, t.cx), cy: m(de.cy, t.cy) }, k < 1);
      }).then(async () => {
        while (viva && toma === yo && sigue()) {
          await new Promise(requestAnimationFrame);
          if (viva && toma === yo)
            campo.pon(a());
        }
      });
    };
    $("saltar").onclick = (e) => {
      e.stopPropagation();
      seguir("saltar");
    };
    const boton = (t, v, main = false) => {
      const o = document.createElement("button");
      o.textContent = t;
      if (main)
        o.className = "main";
      o.onclick = (e) => {
        e.stopPropagation();
        seguir(v);
      };
      return o;
    };
    const lineas = [...ESCENAS[k]];
    for (let l = lineas.shift();l; l = lineas.shift()) {
      const [, texto, m, opciones] = l;
      let [v] = l;
      if (v === "lopez" && !c)
        v = "imbert";
      campo.retrato(lienzo($("cara")), v);
      $("voz").textContent = VOCES[v].name;
      $("nota").textContent = VOCES[v].nota;
      $("texto").textContent = texto;
      const donde = () => enEscena(v) ?? (c && (v === "lopez" || v === "tono") ? { x: c.x, y: c.y, canon: v } : null), quien = donde();
      mueveReparto({ habla: quien ? () => donde() ?? quien : null });
      const siguiente = boton("Seguir", "seguir", true);
      siguiente.className = "sigue";
      $("avanza").replaceChildren(...opciones ? opciones.map(([t, id], i) => boton(t, id, !i)) : [siguiente]);
      $("saltar").hidden = !!opciones;
      $("bocadillo").classList.toggle("elige", !!opciones);
      const sigue = new Promise((r) => {
        seguir = r;
      });
      el.onclick = opciones ? null : () => seguir("seguir");
      el.onkeydown = opciones ? null : (e) => {
        if (e.key === "Escape")
          seguir("saltar");
      };
      const medio = [{ x: mx, y: my }];
      const focos = { columnas: tropas, marcha: [{ x: CENTRO, y: 0 }], retirada: [{ x: CENTRO, y: 3 }, { x: CENTRO, y: 0 }], enviado: medio, encuentro: medio, regreso: medio };
      const suyo = !m || m === "corre" || m === "encuentro" || m === "regreso", foco = m && focos[m] || [{ x: CENTRO, y: inicio ? CALLE : 5 }];
      if (m)
        mueve[m]();
      if (quien && suyo)
        vuela(() => campo.encuadre([donde() ?? quien], base, 1.4, 0.66).toma, () => enEscena(v)?.d !== undefined);
      else
        vuela(() => {
          const j = campo.encuadre([...foco, ...quien ? [quien] : []], base, 1, 0.5);
          return j.caben ? j.toma : campo.encuadre(foco, base, 1, 0.42).toma;
        }, () => false);
      draw();
      (opciones ? el : siguiente).focus({ preventScroll: true });
      const r = await sigue;
      if (r === "saltar")
        break;
      if (r !== "seguir") {
        eleccion = r;
        lineas.push(...ESCENAS[r]);
      }
    }
    viva = false;
    toma = null;
    el.hidden = true;
    document.body.classList.remove("cine");
    campo.mide();
    campo.pon(antes);
    reparto = null;
    pos.clear();
    tropas.forEach((u) => {
      gestos.delete(u.id);
      rumbo.delete(u.id);
    });
    draw();
    return eleccion;
  }
  var etiqueta = (f) => `<span class="tag ${f.tag}">${TAGS[f.tag]}</span>`;
  var fichaHTML = (k) => `<h3>${FICHAS[k].title}</h3>${etiqueta(FICHAS[k])}${cuerpo(k)}`;
  function cuerpo(k) {
    const f = FICHAS[k];
    return `<p>${f.text}</p><p class="src">Fuentes: ${f.src.map((a) => a[1] ? `<a href="${a[1]}" target="_blank" rel="noopener">${a[0]}</a>` : a[0]).join(", ")}</p>`;
  }
  function ask(html, boton, otro) {
    return new Promise((res) => {
      const d = $("dlg");
      $("dlgbody").innerHTML = html;
      $("dlgbtns").innerHTML = "";
      const done = (fueOtro) => {
        d.oncancel = null;
        d.close();
        res(fueOtro);
      };
      const pon = (texto, esOtro) => {
        const b = document.createElement("button");
        b.textContent = texto;
        if (!esOtro)
          b.className = "main";
        b.onclick = () => done(esOtro);
        $("dlgbtns").append(b);
      };
      pon(boton, false);
      if (otro)
        pon(otro, true);
      d.oncancel = (e) => {
        e.preventDefault();
        done(false);
      };
      d.showModal();
      if (d.querySelector("summary"))
        d.focus();
      d.scrollTop = 0;
    });
  }
  var lee = (k) => {
    abiertas.set(k, "leida");
  };
  var nuevas = () => [...abiertas].flatMap(([k, v]) => v === "nueva" ? [k] : []);
  function card(k) {
    if (abiertas.has(k))
      return;
    abiertas.set(k, "nueva");
    visible = k;
    fichas();
  }
  function fichas() {
    const list = [...abiertas.keys()], k = visible, i = k ? list.indexOf(k) : -1;
    if (k && wide.matches)
      lee(k);
    const faltan = nuevas();
    $("completa").innerHTML = k ? fichaHTML(k) : "<p>Aquí aparecerá la historia de lo que ocurre en la batalla.</p>";
    $("cual").textContent = k ? `${i + 1} de ${list.length}` : "";
    $("paso").hidden = list.length < 2;
    $("antes").disabled = i <= 0;
    $("luego").disabled = i >= list.length - 1;
    const last = faltan.at(-1) ?? k;
    $("leer").innerHTML = last ? `<span>${FICHAS[last].title}</span><b>${faltan.length ? "Leer" : "Ver"}${faltan.length > 1 ? ` (${faltan.length})` : ""}</b>` : "<span>Las fichas de historia aparecen aquí</span>";
    $("leer").className = faltan.length ? "nueva" : "";
    $("leer").disabled = ocupado() || !last;
  }
  var pasa = (n) => {
    const l = [...abiertas.keys()];
    if (visible)
      visible = l[l.indexOf(visible) + n] ?? visible;
    fichas();
  };
  var lista = (ks) => ks.map((k) => `<div class="ficha">${fichaHTML(k)}</div>`).join("");
  var titulos = (ks) => ks.map((k) => `<details class="plegada"><summary><span>${FICHAS[k].title}</span>${etiqueta(FICHAS[k])}</summary>${cuerpo(k)}</details>`).join("");
  async function leyendo(html, boton, info) {
    if (estado.fase === "ocupado" || estado.fase === "leyendo")
      return;
    const vuelve = estado;
    estado = { fase: "leyendo", vuelve };
    await ask(html, boton);
    estado = vuelve;
    panel(info);
  }
  async function read() {
    if (ocupado() || !visible)
      return;
    const faltan = nuevas(), ks = faltan.length ? faltan.reverse() : [visible];
    ks.forEach(lee);
    await leyendo(lista(ks), "Volver a la batalla");
  }
  function pregunta(u) {
    if (u.type === "art")
      return ["metralla", "¿Por qué metralla?"];
    if (u.type === "and")
      return ["andulleros", "¿Qué se sabe?"];
    if (u.type === "cav")
      return ["caballeria", "¿Qué les pasó?"];
    if (u.side === "ht")
      return ["fuerza", "¿Cuántos eran?"];
    if (u.quien === "michel")
      return ["izquierda", "¿Qué hizo?"];
    return null;
  }
  async function porque(k) {
    if (ocupado())
      return;
    const info = plan() || mirado() ? undefined : $("info").innerHTML;
    lee(k);
    visible = k;
    if (wide.matches) {
      fichas();
      $("completa").scrollTop = 0;
      return;
    }
    await leyendo(fichaHTML(k), "Volver a la batalla", info);
  }
  var AVISO = '<p class="src ficha">Cada ficha indica sus fuentes. Un historiador aún no ha revisado el juego. ¿Viste un error? <a href="https://github.com/samueldaviddelacruz/batallas-dominicanas/issues" target="_blank" rel="noopener">Avísanos</a>.</p>';
  async function archive() {
    if (ocupado())
      return;
    nuevas().forEach(lee);
    const list = [...abiertas.keys()];
    await leyendo("<h2>Fichas históricas</h2>" + (list.length ? list.map((k) => `<div class="ficha">${fichaHTML(k)}</div>`).join("") : "<p>Las fichas se abren cuando ocurre algo en la batalla.</p>") + AVISO, "Cerrar");
  }
  function hittable(p) {
    const { u, reach } = p, to = destino(p);
    if (to)
      return targets(s, u, to);
    const m = new Map;
    reach.forEach((t) => targets(s, u, t).forEach((d) => m.set(d.id, d)));
    return [...m.values()];
  }
  function bestTile({ u, reach }, d) {
    let best = null;
    for (const t of reach) {
      if (!targets(s, u, t).includes(d))
        continue;
      const f = forecast(s, u, t, d), v = f.dmg * 1.5 - f.counter + terr(t.x, t.y).def * 0.6 - t.cost * 0.05;
      if (!best || v > best.v)
        best = { v, t };
    }
    return best && best.t;
  }
  function menu() {
    const el = $("ordenes"), p = estado.fase === "unidad" ? estado : null;
    asoma = null;
    el.hidden = !p;
    $("globo").classList.remove("tapado");
    $("ficha").classList.toggle("ordena", !!p && !wide.matches);
    if (!p)
      return;
    const casa = $(wide.matches ? "wrap" : "ficha");
    if (el.parentElement !== casa) {
      casa.append(el);
      el.removeAttribute("style");
      el.classList.remove("lejos");
    }
    el.innerHTML = p.orden && wide.matches ? `<button data-o="" aria-label="${nombreDe(p.orden)}: volver a las órdenes" title="Volver a las órdenes"><i class="ico volver"></i><span>Volver</span></button>` : ordenesDe(s, p.u, p.reach).map((o) => `<button data-o="${o.id === p.orden ? "" : o.id}" class="${o.hay ? "" : "nadie"}"${wide.matches ? "" : ` aria-pressed="${o.id === p.orden}"`}>${o.nombre}${o.nota ? `<small>${o.nota}</small>` : ""}</button>`).join("") + '<button data-o="esperar">Esperar</button>';
    ponMenu();
  }
  var caja = (u, p = u) => {
    const q = campo.sitio(p, u), h = q.abajo - q.arriba, w = h * 0.6, v = $("vista");
    return { x: v.offsetLeft + q.x - w / 2, y: v.offsetTop + q.arriba, w, h };
  };
  function ponMenu() {
    const el = $("ordenes");
    if (el.hidden || estado.fase !== "unidad" || !wide.matches)
      return;
    const { u, reach, orden } = estado, W = $("wrap").clientWidth, H = $("wrap").clientHeight, yo = caja(u), cx = yo.x + yo.w / 2, cy = yo.y + yo.h / 2;
    el.classList.toggle("lejos", cx < 0 || cx > W || cy < 0 || cy > H);
    const arriba = $("pista").hidden ? $("zoom") : $("pista"), techo = arriba.offsetTop + arriba.offsetHeight + 4;
    const blancos = (orden ? alcanza(s, u, reach, orden) : hittable({ ...estado })).map((d) => caja(d));
    if (u.type === "art")
      reach.forEach((t) => {
        if (t.x !== u.x || t.y !== u.y)
          blancos.push(caja(u, t));
      });
    const casillas = orden && orden !== "mover" ? [] : reach.map((t) => caja(u, t));
    const { x, y } = hueco({ x: 4, y: techo, w: W - 8, h: H - techo - 4 }, { w: el.offsetWidth, h: el.offsetHeight }, yo, blancos, casillas);
    el.style.left = Math.round(x) + "px";
    el.style.top = Math.round(y) + "px";
    const g = $("globo");
    g.classList.toggle("tapado", !g.hidden && g.offsetLeft < x + el.offsetWidth && g.offsetLeft + g.offsetWidth > x && g.offsetTop < y + el.offsetHeight && g.offsetTop + g.offsetHeight > y);
  }
  var ordenDe = (t) => t instanceof Element ? t.closest("#ordenes button")?.dataset.o : undefined;
  var esOrden = (o) => !!o && o in PASO;
  var mira = (o) => {
    if (asoma !== o) {
      asoma = o;
      repinta();
    }
  };
  $("ordenes").addEventListener("pointerover", (e) => {
    const o = ordenDe(e.target);
    if (e.pointerType === "mouse")
      mira(esOrden(o) ? o : null);
  });
  $("ordenes").addEventListener("pointerleave", () => mira(null));
  $("ordenes").addEventListener("focusin", (e) => {
    const o = ordenDe(e.target);
    if (e.target instanceof Element && e.target.matches(":focus-visible"))
      mira(esOrden(o) ? o : null);
  });
  $("ordenes").addEventListener("focusout", () => mira(null));
  $("ordenes").onclick = (e) => {
    const o = ordenDe(e.target);
    if (o === undefined || estado.fase !== "unidad")
      return;
    if (o === "esperar") {
      const { u, reach } = estado;
      estado = { fase: "destino", u, reach, to: { x: u.x, y: u.y } };
      return void commit();
    }
    estado = { ...estado, orden: esOrden(o) ? o : null };
    panel();
  };
  var espera = () => {
    estado = { fase: "espera" };
  };
  var select = (u) => {
    estado = { fase: "unidad", orden: null, u, reach: reachable(s, u) };
  };
  var mirarEnemigo = (foe, mia) => {
    estado = { fase: "enemigo", foe, mia };
    panel();
    const { pasos, blancos } = amenaza(s, foe);
    mirar(...blancos, { x: foe.x, y: Math.max(...pasos.map((t) => t.y)) }, foe);
  };
  var TIPS = {
    inf: "Dispara a la casilla de al lado. Resiste mejor en fosos y fuertes.",
    gren: "Infantería de choque. Pega más fuerte.",
    cav: "Rápida. Pierde fuerza contra las lanzas.",
    and: "Si avanzan 2 casillas o más antes de atacar, cargan: más daño y sin respuesta.",
    art: "Alcance 3. El primer cañonazo espanta a la caballería. De lejos la bala hace poco daño. A 2 casillas o menos usa metralla: mucho más daño, también a los enemigos pegados al blanco. No mueve y dispara en el mismo turno."
  };
  var cura = (x, y) => "FC".includes(tile(x, y));
  var rayas = (u, pierde = 0) => `<span class="fuerza" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i class="${i < u.hp - pierde ? "va" : i < u.hp ? "cae" : ""}"></i>`).join("")}</span>`;
  var cara = (u) => `<canvas class="busto ${u.side}" width="72" height="72" data-u="${u.id}" aria-hidden="true"></canvas>`;
  function duelo(a, d, dmg, counter) {
    const lado = (u, n) => `<div class="rival ${u.side}"><b>${u.name.split(" · ")[0]}</b>${cara(u)}<div><span class="queda">${u.hp}${n ? ` → <strong>${u.hp - n}</strong>` : ""}</span>${rayas(u, n)}</div></div>`;
    return `<div class="duelo">${lado(a, counter)}<i class="contra">contra</i>${lado(d, dmg)}</div>`;
  }
  function describe(u, mio) {
    const paso = mio?.fase === "unidad" && mio.orden ? PASO[mio.orden][(mio.orden === "mover" ? mio.reach.length > 1 : alcanza(s, u, mio.reach, mio.orden).length) ? 0 : 1] : "";
    const [nombre, clase] = u.name.split(" · ");
    const gun = u.type === "art", gone = gun && !!mio && seMueve(mio);
    const key = !mio ? u.side === "dr" && u.done ? '<p class="clave"><b>Ya actuó en este turno.</b></p>' : "" : paso ? `<p class="clave"><b>${paso}</b></p>` : `<p class="clave"><i class="mv"></i>Mover ${gone ? "Si se mueve, no dispara." : `<i class="at"></i>${gun ? "Bala" : "Atacar"}${gun ? ' <i class="gr"></i>Metralla' : ""}`}</p>`;
    const t = terr(u.x, u.y);
    const q = pregunta(u);
    const amenaza = u.side !== "ht" ? "" : `<p class="clave"><i class="mv"></i>Puede moverse${cruza(u) ? "" : ' <i class="at"></i>Puede atacar'}</p><p>${cruza(u) ? "Va a juntarse con la otra columna: en su próximo turno no ataca." : "En su próximo turno puede atacar a quien esté en cualquier casilla marcada."}</p>`;
    return `<div class="carta">${cara(u)}<div><p class="quien"><b>${nombre}</b>${q ? `<button class="porque" data-k="${q[0]}">${q[1]}</button>` : ""}</p><p class="tipo">${!clase ? TYPES[u.type].name : gun ? "C" + clase.slice(1) : `${TYPES[u.type].name} · ${clase}`}, fuerza ${u.hp}/10</p>${rayas(u)}</div></div>${key}${amenaza}<p>${t.name}${t.def > 0 ? `: defensa +${t.def}` : t.def < 0 ? ": recibe más daño" : ""}.${u.side === "dr" && cura(u.x, u.y) ? " Aquí recupera 1 de fuerza por turno." : ""}</p><p>${TIPS[u.type]}</p>`;
  }
  function panel(html) {
    const p = plan(), m = mirado(), left = s.units.filter((o) => o.side === "dr" && !o.done).length;
    $("clock").textContent = `${clock(s.turn)} · ${s.turn}/${MAX_TURN}`;
    $("attack").hidden = p?.fase !== "blanco";
    $("wait").hidden = p?.fase !== "destino";
    $("wait").textContent = p && seMueve(p) ? "Mover aquí" : "Esperar";
    $("cancel").hidden = !p && !m;
    $("cancel").textContent = !m ? "Cancelar" : m.mia ? "Volver a tu unidad" : "Cerrar";
    $("end").hidden = !!p || !!m;
    $("undo").hidden = !s.moves.length || estado.fase !== "espera" && estado.fase !== "unidad";
    $("end").disabled = $("cards").disabled = ocupado();
    $("end").className = left ? "" : "main";
    $("end").textContent = left && !ocupado() ? `Terminar turno (${left} sin actuar)` : "Terminar turno";
    apunte = queHaria();
    informa(html);
    menu();
    fichas();
    draw();
  }
  function informa(html) {
    const p = plan(), m = mirado(), left = s.units.filter((o) => o.side === "dr" && !o.done).length;
    const pelea = apunte?.hace === "atacar" ? apunte : p?.fase === "blanco" ? p : null;
    if (html)
      $("info").innerHTML = html;
    else if (p && pelea) {
      const { u } = p, { foe: d, to } = pelea, f = forecast(s, u, to, d);
      $("info").innerHTML = (pelea === apunte ? '<p class="clave"><b>Haz clic para elegir este ataque.</b></p>' : "") + duelo(u, d, f.dmg, f.counter) + `<p>Haces ${f.dmg} de daño${f.dmg >= d.hp ? " y rompes la unidad" : ""}. ${f.counter ? `Recibes ${f.counter}.` : "No hay respuesta."}</p>` + (f.charge ? "<p>Carga de los andulleros.</p>" : "") + (f.grape ? `<p>Metralla${f.splash.length ? `: también hiere a ${f.splash.length} más` : ""}.</p>` : u.type === "art" ? "<p>Bala: de lejos hace poco daño.</p>" : "");
    } else if (p)
      $("info").innerHTML = describe(p.u, p);
    else if (m)
      $("info").innerHTML = (m.mia ? "<p>Fuera del alcance de tu unidad.</p>" : "") + describe(m.foe);
    else if (ocupado())
      $("info").innerHTML = "<p>Turno haitiano…</p>";
    else
      $("info").innerHTML = `<p><b>Tu turno.</b> Resiste hasta las 5:00 p. m.</p><p>${left ? `Toca una unidad con flecha amarilla (${left} por actuar).` : "Todas tus unidades actuaron. Termina el turno."}</p><p>Pierdes si entran en Santiago o toman dos fuertes.</p><p class="${tomados().length ? "peligro" : ""}">Fuertes tomados: ${tomados().length} de 2</p>`;
    $("info").querySelectorAll("canvas[data-u]").forEach((c) => {
      const u = byId(s, Number(c.dataset.u));
      if (u)
        campo.busto(lienzo(c), u);
    });
  }
  async function commit() {
    if (estado.fase !== "destino" && estado.fase !== "blanco")
      return;
    const { u, to } = estado, foe = estado.fase === "blanco" ? estado.foe.id : null;
    estado = { fase: "ocupado" };
    panel("<p>…</p>");
    await perform(() => act(s, u.id, to, foe));
    if (terminada())
      await calma();
    if (terminada())
      return finish();
    espera();
    panel();
  }
  async function deshacer() {
    const id = s.moves[s.moves.length - 1]?.id;
    if (id === undefined || estado.fase !== "espera" && estado.fase !== "unidad")
      return;
    estado = { fase: "ocupado" };
    panel("<p>…</p>");
    await perform(() => undo(s));
    const u = byId(s, id);
    if (u)
      select(u);
    else
      espera();
    panel();
    if (u)
      mirar(u);
  }
  function senala(p, { u, casilla, justo }) {
    if (!u || !justo && p && casilla && p.reach.some((t) => t.x === casilla.x && t.y === casilla.y))
      return casilla;
    return p?.u === u ? destino(p) ?? u : u;
  }
  function desdeDonde(p, foe) {
    const to = destino(p);
    return to && targets(s, p.u, to).includes(foe) ? to : bestTile(p, foe);
  }
  function queHaria() {
    const p = ocupado() ? null : plan(), t = p && campo.bajoRaton(), c = t && senala(p, t);
    if (!c)
      return null;
    const o = unitAt(s, c.x, c.y), orden = ordenVista(p), to = destino(p);
    if (o?.side === "ht") {
      const desde = p.fase === "blanco" && p.foe === o ? null : desdeDonde(p, o);
      return desde && { hace: "atacar", to: { x: desde.x, y: desde.y }, foe: o };
    }
    if (o || orden && orden !== "mover" || to && clave2(to) === clave2(c))
      return null;
    return p.reach.some((r) => clave2(r) === clave2(c)) ? { hace: "ir", to: { x: c.x, y: c.y } } : null;
  }
  function elige({ u, reach }, a) {
    estado = a.hace === "ir" ? { fase: "destino", u, reach, to: a.to } : { fase: "blanco", u, reach, to: a.to, foe: a.foe };
    panel();
  }
  function tocar(toque) {
    if (ocupado())
      return;
    const p = plan(), c = senala(p, toque);
    if (!c)
      return;
    son.suena("toque", { fuerza: 0.7 });
    const { x, y } = c, o = unitAt(s, x, y);
    if (p?.fase === "unidad" && p.orden && o === p.u) {
      estado = { ...p, orden: null };
      return panel();
    }
    if (p && o && o.side === "ht") {
      if (p.fase === "blanco" && p.foe === o)
        return void commit();
      const to = desdeDonde(p, o);
      return to ? elige(p, { hace: "atacar", to: { x: to.x, y: to.y }, foe: o }) : mirarEnemigo(o, p.u);
    }
    if (o && o.side === "dr" && o !== p?.u) {
      if (o.done) {
        espera();
        return panel(describe(o));
      }
      select(o);
      sugiereVista();
      panel();
      const q = plan();
      if (q)
        mirar(...hittable(q), { x: o.x, y: Math.max(0, o.y - TYPES[o.type].range) }, o);
      return;
    }
    if (p && p.reach.some((t) => t.x === x && t.y === y)) {
      if (p.fase === "destino" && p.to.x === x && p.to.y === y)
        return void commit();
      return elige(p, { hace: "ir", to: { x, y } });
    }
    if (o?.side === "ht")
      return mirado()?.foe === o ? cancelar() : mirarEnemigo(o, mirado()?.mia ?? null);
    espera();
    const t = terr(x, y), ch = tile(x, y);
    panel(o ? describe(o) : `<p><b>${t.name}</b></p><p>${ch === "#" ? "Nadie puede pasar por aquí. A los fuertes se entra por delante o por detrás." : `Cuesta ${t.cost} de movimiento.`} ${t.def > 0 ? `Defensa +${t.def}.` : t.def < 0 ? "Quien lo cruza recibe más daño." : ch === "#" ? "" : "Sin protección."}${cura(x, y) ? " Tus unidades recuperan 1 de fuerza por turno." : ""}</p>${ch === "C" ? "<p>Si entra una unidad haitiana, pierdes.</p>" : ch === "F" ? "<p>Si los haitianos toman dos fuertes, pierdes.</p>" : ""}`);
  }
  $("attack").onclick = $("wait").onclick = () => void commit();
  var cancelar = () => {
    if (ocupado())
      return;
    const mia = mirado()?.mia;
    if (mia)
      select(mia);
    else
      espera();
    panel();
  };
  $("cancel").onclick = cancelar;
  $("undo").onclick = () => void deshacer();
  $("info").onclick = (e) => {
    const b = e.target instanceof Element ? e.target.closest(".porque") : null, k = claves(FICHAS).find((f) => f === b?.dataset.k);
    if (k)
      porque(k);
  };
  $("cards").onclick = () => void archive();
  $("leer").onclick = () => void read();
  $("antes").onclick = () => pasa(-1);
  $("luego").onclick = () => pasa(1);
  wide.addEventListener("change", () => {
    menu();
    fichas();
  });
  function volumen() {
    const { musica, efectos, mudo } = son.vol;
    $("mute").innerHTML = mudo ? '<i class="ico mudo"></i><span>Sin sonido</span>' : '<i class="ico sonido"></i><span>Sonido</span>';
    $("volmus").value = String(musica);
    $("volefe").value = String(efectos);
    $("volmus").disabled = $("volefe").disabled = mudo;
    $("callar").textContent = mudo ? "Activar el sonido" : "Quitar el sonido";
  }
  var cambia = (v) => {
    son.ajusta(v);
    guarda("volumen", JSON.stringify(son.vol));
    volumen();
  };
  var abreVolumen = (si) => {
    $("volumen").hidden = !si;
    $("mute").setAttribute("aria-expanded", String(si));
  };
  volumen();
  $("mute").onclick = () => abreVolumen($("volumen").hidden !== false);
  $("volmus").oninput = () => cambia({ musica: Number($("volmus").value) });
  $("volefe").oninput = () => cambia({ efectos: Number($("volefe").value) });
  $("volefe").onchange = () => {
    son.suena("fusil");
  };
  $("callar").onclick = () => cambia({ mudo: !son.vol.mudo });
  document.addEventListener("pointerdown", (e) => {
    if (e.target instanceof Element && !e.target.closest("#volumen,#mute,#dlg"))
      abreVolumen(false);
  });
  function confirma(e) {
    if (e.target instanceof Element && e.target.closest("button,a,input"))
      return;
    const p = plan();
    if (!p || e.repeat)
      return;
    if (apunte) {
      son.suena("toque", { fuerza: 0.7 });
      elige(p, apunte);
    } else
      commit();
  }
  document.addEventListener("keydown", (e) => {
    if (!$("misiones").hidden && !$("dlg").open && e.key === "Escape")
      return aPortada();
    if ($("dlg").open || !$("portada").hidden || !$("misiones").hidden)
      return;
    if (e.key === "Escape" && !$("volumen").hidden) {
      abreVolumen(false);
      $("mute").focus();
      return;
    }
    if (e.key === "Escape" && (plan() || mirado()))
      cancelar();
    if (e.key === "Enter" && !ocupado())
      confirma(e);
    if (e.key.toLowerCase() === "z" && (e.ctrlKey || e.metaKey) && !e.shiftKey) {
      e.preventDefault();
      deshacer();
    }
  });
  $("end").onclick = () => void terminar();
  async function terminar() {
    if (ocupado())
      return;
    quitaPista();
    estado = { fase: "ocupado" };
    panel();
    son.musica("marcha");
    await banner("Turno haitiano", 600);
    startEnemy(s);
    while (!terminada() && s.units.some((u) => u.side === "ht" && !u.done)) {
      const antes = tomados(), hubo = canon();
      ritmo = 0.65;
      await perform(() => enemyStep(s));
      ritmo = 1;
      const cayo = tomados().find((f) => !antes.includes(f));
      if (cayo && !terminada())
        await banner(`¡Tomaron el fuerte ${cayo.name}! Si toman otro, pierdes`, 1500);
      if (hubo && !canon())
        dice("canon", true);
      else if (cayo)
        dice("fuerte", true);
    }
    await calma();
    if (terminada())
      return finish();
    const ya = new Set(s.units.map((u) => u.id)), w = nextTurn(s);
    if (terminada())
      return finish();
    panel("<p>…</p>");
    if (w && w.join)
      await escena("giro", haitianas().filter((u) => !ya.has(u.id)));
    draw();
    if (w)
      await mirar(...haitianas().filter((u) => !ya.has(u.id)));
    await banner(w ? w.join ? "Se juntan y atacan por nuestra derecha" : w.side === "izquierdo" ? "Otro ataque por nuestra izquierda, junto al río" : "Otro ataque por nuestra derecha" : clock(s.turn), w ? 1300 : 700);
    musicaDeTurno();
    await linea();
    if (w && w.side === "derecho")
      card("derecha");
    const porTurno = { 3: "ocupacion", 5: "fuerza", 8: "rio" };
    const nueva = porTurno[s.turn];
    if (nueva)
      card(nueva);
    const tiro = cuenta.metralla || dicho.has("cerca") ? null : aTiroDeMetralla(s);
    if (s.turn === MAX_TURN)
      dice("final", true);
    else if (tiro) {
      await mirar(tiro.blanco, tiro.canon);
      senal = { id: tiro.canon.id, turno: s.turn };
      dice("cerca", true);
    }
    espera();
    panel();
  }
  var despues = () => `<h2 class="ficha">Lo que pasó en 1844</h2><p class="src">Toca un título para leer más.</p>${titulos(DESPUES2)}`;
  var pendientes = () => {
    const ks = nuevas();
    ks.forEach(lee);
    return ks.length ? `<h2 class="ficha">Lo que no leíste durante la batalla</h2>${titulos(ks)}` : "";
  };
  function comparar(over) {
    const n = (c, uno, varios) => c === 1 ? `1 ${uno}` : `${c} ${varios}`;
    const tuya = {
      tregua: !over.win ? `Santiago cayó a ${/^1:/.test(clock(s.turn)) ? "la" : "las"} ${clock(s.turn)}` : over.why === "tiempo" ? "Resististe hasta las 5:00 p. m." : "Rechazaste todos los ataques antes de las 5:00 p. m.",
      bajas: `${s.lost ? `Perdiste ${n(s.lost, "unidad", "unidades")}` : "No perdiste ninguna unidad"} y ${s.killed ? `derrotaste ${n(s.killed, "unidad haitiana", "unidades haitianas")}` : "no derrotaste ninguna"}.`,
      metralla: cuenta.metralla ? `La disparaste ${n(cuenta.metralla, "vez", "veces")}.` : "No la usaste.",
      caballeria: s.fled ? `${n(s.fled, "unidad huyó", "unidades huyeron")} al primer cañonazo.` : "No llegó a huir.",
      andulleros: cuenta.carga ? `Cargaron ${n(cuenta.carga, "vez", "veces")}.` : "No cargaron."
    };
    return `<h2 class="ficha">Tu batalla y la real</h2>${claves(REAL).map((k) => {
      const r = REAL[k], t = FICHAS[k].tag;
      return `<div class="real"><h3>${r.title}</h3><p><b>Tú</b>${tuya[k]}</p><p><b>1844</b><span>${r.text} <i class="tag ${t}">${TAGS[t]}</i></span></p></div>`;
    }).join("")}<p class="src">Una unidad del juego no equivale a una cantidad exacta de hombres. Las fuentes están en las fichas.</p>`;
  }
  var DESPUES2 = ["tregua", "hoja", "bajas", "herard", "juana"];
  async function finish() {
    const over = s.over;
    if (!over)
      return;
    DESPUES2.forEach((k) => {
      if (!abiertas.has(k))
        lee(k);
    });
    estado = { fase: "ocupado" };
    panel("<p>La batalla terminó.</p>");
    if (!over.win) {
      son.remate("derrota");
      await celebrar(haitianas());
      const alMapa = await ask(`<h2>Santiago ha caído</h2><p>${over.why === "ciudad" ? "Una unidad haitiana entró en la ciudad." : "El ejército haitiano tomó dos fuertes."} No fue lo que pasó en 1844: la línea aguantó.</p><p><b>Consejo:</b> deja los cañones en los fuertes, espera a que las columnas se acerquen a 2 casillas y guarda la reserva para tapar huecos.</p>${comparar(over)}${despues()}${pendientes()}`, "Volver a intentar", "Ver el mapa");
      return alMapa ? aMapa() : start(false);
    }
    gana("santiago");
    if (over.why === "tiempo")
      $("clock").textContent = "5:00 p. m.";
    const c = await escena("tregua", haitianas());
    s.units = s.units.filter((u) => u.side === "dr");
    draw();
    await linea();
    son.remate("victoria");
    await celebrar(s.units);
    const nota = c === "hoja" ? "<p>Mostraste la hoja falsa. Es lo que se cuenta que hicieron en 1844.</p>" : c === "sinhoja" ? "<p>No mostraste la hoja falsa. Se cuenta que en 1844 sí lo hicieron.</p>" : "";
    const rank = !s.lost ? "Ni una sola unidad perdida, como en el parte de Imbert." : s.lost <= 3 ? "Una defensa firme." : "Ganaste, pero a un precio alto.";
    await ask(`<h2>¡Santiago resiste!</h2><p><b>${rank}</b></p>${nota}${comparar(over)}${despues()}${pendientes()}`, "Ver el mapa");
    aMapa();
  }
  async function start(first) {
    s = create();
    cuenta = { metralla: 0, carga: 0 };
    senal = null;
    dicho.delete("cerca");
    pos.clear();
    ghosts.clear();
    rumbo.clear();
    gestos.clear();
    ordenes.clear();
    fx = [];
    estado = { fase: "ocupado" };
    panel("<p>…</p>");
    if (first) {
      try {
        await campo.listo;
      } catch {
        await ask("<h2>No se pudo cargar el mapa</h2><p>Revisa tu conexión e inténtalo otra vez.</p>", "Volver a cargar");
        return location.reload();
      }
      await escena("inicio", haitianas());
    }
    if (first)
      await ask(`<h2>Santiago, 30 de marzo de 1844</h2>
    <p>Defiende la ciudad del ejército haitiano. José María Imbert está al mando; tú das sus órdenes.</p>
    <ul><li>En cada turno, cada unidad puede actuar una vez: moverse, atacar o ambas cosas. No tienes que usarlas todas.</li><li>Resiste hasta las 5:00 p. m. (10 turnos).</li><li>Pierdes si el enemigo entra en Santiago o toma dos fuertes.</li><li>Los cañones pegan mucho más fuerte a 2 casillas o menos: es la metralla. También hiere a los enemigos pegados al blanco.</li><li>Arrastra el mapa para recorrerlo. Acércalo o aléjalo con dos dedos, la rueda del ratón o los botones. Si se juntan muchos soldados, toca «Desde arriba».</li></ul>
    <p class="src">Basado en trabajos de historiadores y en prensa; ningún historiador ha revisado aún el juego. Toño es un personaje inventado, y los diálogos son recreados. El mapa es esquemático, y los rostros y la ropa son una aproximación.</p>`, "A las armas");
    son.campo(true);
    musicaDeTurno();
    await mirar(...haitianas());
    await banner("12:00. Atacan por nuestra izquierda, junto al río", 1200);
    await linea();
    card("izquierda");
    espera();
    panel();
  }
  function muestra(p) {
    $("portada").hidden = p !== "portada";
    $("misiones").hidden = p !== "misiones";
    document.querySelectorAll("header,main").forEach((e) => e.toggleAttribute("inert", p !== "batalla"));
    paisaje.tapa(p !== "portada");
    if (p !== "batalla") {
      son.campo(false);
      son.musica("recuerdo");
    }
  }
  var ganadas = leeGanadas(guardado("ganadas"));
  function gana(b) {
    ganadas.add(b);
    guarda("ganadas", JSON.stringify([...ganadas]));
  }
  var empezada = false;
  var EMPIEZA = {
    santiago: () => {
      const primera = !empezada;
      empezada = true;
      return start(primera);
    }
  };
  var mapa = crearMapa({ mapa: $("mapa"), hoja: $("mision") }, calm, (b) => {
    muestra("batalla");
    EMPIEZA[b]();
  });
  function aMapa() {
    muestra("misiones");
    mapa.abre(ganadas);
  }
  function aPortada() {
    muestra("portada");
    $("jugar").focus({ preventScroll: true });
  }
  $("altitulo").onclick = aPortada;
  var paisaje = crearPortada($("cielo"), lienzo($("cielo")), calm, (c) => {
    $("banderin").style.cssText = `left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px`;
  });
  var pulsa = (b) => new Promise((r) => {
    b.addEventListener("click", () => r(), { once: true });
  });
  async function opciones() {
    const v = $("volumen"), casa = v.parentElement, cierre = ask("<h2>Opciones</h2>", "Cerrar");
    $("dlgbody").append(v);
    v.hidden = false;
    await cierre;
    v.hidden = true;
    casa?.append(v);
  }
  var PARTES = { casa: $("intro"), chispas: $("lumbre"), letra: $("subtitulo"), saltar: $("saltaintro") };
  async function portada() {
    const b = $("banderin");
    $("opciones").onclick = () => void opciones();
    b.onclick = () => void ask(fichaHTML("bandera"), "Cerrar");
    const titulo = (si, va = 0) => {
      $("titulo").hidden = b.hidden = !si;
      son.musica(si ? "recuerdo" : "nada", va);
    };
    const intro = async (desde = 0) => {
      titulo(false);
      paisaje.tapa(true);
      await verIntro(PARTES, son.vol, calm, (va) => {
        paisaje.tapa(false);
        titulo(true, va);
      }, desde);
      guarda("intro", "vista");
    };
    const pide = new URLSearchParams(location.search).get("intro"), toca = pide !== null || !guardado("intro");
    if (toca) {
      preparaIntro(son.vol);
      $("toca").classList.add("negro");
    }
    await pulsa($("toca"));
    $("toca").hidden = true;
    if (toca)
      await intro(Number(pide) || 0);
    else
      titulo(true);
    $("jugar").focus({ preventScroll: true });
    son.prepara();
    $("jugar").onclick = aMapa;
    $("verintro").onclick = () => void intro().then(() => $("verintro").focus({ preventScroll: true }));
  }
  portada();
  window.__game = { get s() {
    return s;
  }, get busy() {
    return ocupado();
  }, sitio: campo.sitio, son, intro: (t) => paraIntro(PARTES, t) };
})();
