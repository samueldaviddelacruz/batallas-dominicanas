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
  var FORTS = { "2,8": "Libertad", "6,8": "Patria", "10,8": "Dios" };
  var TYPES = {
    inf: { name: "Infantería", atk: 5, move: 3, range: 1 },
    gren: { name: "Granaderos", atk: 6, move: 3, range: 1 },
    cav: { name: "Caballería", atk: 6, move: 5, range: 1 },
    and: { name: "Andulleros", atk: 5, move: 4, range: 1 },
    art: { name: "Artillería", atk: 4, move: 1, range: 3 }
  };
  var METRALLA = { golpe: 5, alrededor: 4 };
  var DR = [
    ["art", 2, 8, "Libertad · cañón de a dos", -1],
    ["art", 6, 8, "Cañón de Patria"],
    ["art", 10, 8, "López · cañón de a ocho", 1],
    ["and", 1, 6, "Valerio · Sabana Iglesia"],
    ["inf", 4, 8, "Tropas de La Vega"],
    ["inf", 12, 8, "Batallón La Flor"],
    ["inf", 8, 8, "Pelletier"],
    ["inf", 6, 10, "Michel · reserva"],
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
  var key = (x, y) => x + "," + y;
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
  function add(s, side, [type, x, y, name, bonus]) {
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
    s.units.push({ id: s.nextId++, side, type, x, y, hp: 10, done: false, name: name || TYPES[type].name, bonus: bonus || 0 });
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
    const best = new Map([[key(u.x, u.y), start]]);
    const q = [start];
    for (let c = q.shift();c; c = q.sort((a, b) => a.cost - b.cost).shift()) {
      for (const [dx, dy] of N) {
        const x = c.x + dx, y = c.y + dy;
        if (!inside(x, y))
          continue;
        const o = unitAt(s, x, y);
        if (o && o.side !== u.side)
          continue;
        const cost = c.cost + terr(x, y).cost, k = key(x, y), old = best.get(k);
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
                fuego.add(key(x, y));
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
  function style(a, from, d) {
    if (a.type === "and" && dist(a, from) >= 2)
      return { charge: true, grape: false };
    if (a.type === "art" && dist(from, d) <= 2)
      return { charge: false, grape: true };
    return { charge: false, grape: false };
  }
  function forecast(s, a, from, d) {
    const r = dist(from, d), st = style(a, from, d);
    const dmg = Math.min(d.hp, hit(a, a.hp, d, d, (st.charge ? 4 : 0) + (st.grape ? METRALLA.golpe : 0)));
    const left = d.hp - dmg;
    let counter = 0;
    if (left > 0 && r === 1 && !st.charge && d.type !== "art")
      counter = Math.min(a.hp, Math.max(1, Math.round(hit(d, left, a, from) * 0.7)));
    const splash = st.grape ? s.units.filter((o) => o.side === d.side && o.id !== d.id && dist(o, d) === 1).map((o) => ({ id: o.id, dmg: Math.min(o.hp, METRALLA.alrededor) })) : [];
    return { dmg, counter, ...st, splash };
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
    const cost = (p) => d.get(key(p.x, p.y)) ?? Infinity;
    for (let y = 0;y < H; y++)
      for (let x = 0;x < W; x++)
        if (tile(x, y) === "C") {
          d.set(key(x, y), 0);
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
          d.set(key(x, y), step);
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
  var clave = (x, y) => x + "," + y;
  function tipo(X, Y) {
    if (X < 0 || Y < 0 || X >= VW || Y >= VH)
      return null;
    if (X < PUEBLO)
      return Y === 0 ? "~" : Y === CENTRO ? "r" : ".";
    const c = tile(Y, PUEBLO + H - 1 - X);
    return c === "C" ? "r" : c === "#" || c === "F" ? "fuerte" : c;
  }
  var FUERTES = Object.keys(FORTS).map((k) => {
    const [x = 0, y = 0] = k.split(",").map(Number), c = gira({ x, y });
    return { x: c.x - 1, y: c.y - 1 };
  });
  var enFuerte = (X, Y) => FUERTES.find((f) => X >= f.x && X < f.x + 3 && Y >= f.y && Y < f.y + 3);
  var CASILLAS = Array.from({ length: VW * VH }, (_, i) => ({ x: i % VW, y: Math.floor(i / VW) })).flatMap(({ x, y }) => {
    const t = enFuerte(x, y) ? "fuerte" : tipo(x, y);
    return t ? [{ x, y, t }] : [];
  }).sort((a, b) => a.x + a.y - b.x - b.y || a.x - b.x);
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
  var CARAS = ["viejo", "tono", "lopez", "imbert", "enviado"];
  var molde = (u) => u.type === "art" ? CANON : u.type === "cav" ? JINETE : HOMBRE;
  var hojaDe = (u) => u.type === "art" ? /^López/.test(u.name) ? "lopez" : "art" : u.type === "inf" ? u.side === "dr" ? "tir" : "inf" : u.type;
  var CASAS = [
    { x: 0, y: 1, lado: 3, img: [312, 190, 180], pie: [96, 178] },
    { x: 1, y: 7, lado: 2, img: [157, 153, 129], pie: [80, 128] },
    { x: 1, y: 10, lado: 2, img: [0, 155, 145], pie: [76, 141] }
  ];
  var FUERTE = { fondo: 0, delante: 1, salida: 2, w: 288, h: 170, pie: [144, 169] };
  var CRUZ = { x: 1448, w: 17, h: 22 };
  var PLANTAS = { palma: [0, 83, 41], arbol: [85, 92, 45], arbusto: [179, 48, 24], hierba: [229, 37, 18] };
  var VIENTO = { palma: [100, 4, 2.4, 4200], arbol: [88, 20, 1.8, 4800], arbusto: [113, 79, 1.5, 3400], hierba: [113, 76, 2.4, 3000] };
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
  function crearCampo(cv, g, caja, op) {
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
    function marcar({ fuego, metralla, pasos, pequenas, marcos }) {
      const casilla = (p) => {
        const q = gira(p);
        return cara(q.x, q.y, nivel(q.x, q.y));
      };
      const zona = (set, relleno, borde) => {
        const mias = new Set([...set].map((k) => {
          const [x = 0, y = 0] = k.split(",").map(Number), q = gira({ x, y });
          return clave(q.x, q.y);
        }));
        mias.forEach((k) => {
          const [x = 0, y = 0] = k.split(",").map(Number), pts = cara(x, y, nivel(x, y));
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
      marcos.forEach(({ p, col, ancho }) => {
        traza(casilla(p));
        g.strokeStyle = "rgba(20,28,24,.55)";
        g.lineWidth = ancho + 2;
        g.stroke();
        g.strokeStyle = col;
        g.lineWidth = ancho;
        g.stroke();
      });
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
      const { k, x, y } = m, [a, w, eje] = PLANTAS[k], s = escala(), [X, Y] = punto(x, y), [base, cima, ladeo, dura] = VIENTO[k];
      if (X < -99 * s || X > vw + 99 * s || Y < 0 || Y > vh + 130 * s)
        return;
      const t = vida / dura * 2 * Math.PI - x * 0.8 - y * 0.3, soplo = op.quieto ? 0 : ladeo * (0.25 + 0.55 * Math.sin(t) + 0.2 * Math.sin(t * 1.7 + x));
      const izq = px(X - eje * s), arriba = Y - 118 * s, corre = (f) => px(soplo * Math.max(0, (base - f) / (base - cima)) ** 1.5 * s);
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
      g.globalAlpha = v * (tenue ? 0.72 : 1) * (gesto?.alfa ?? 1);
      const agua = t === "~", x0 = Math.round(X - m.w * s / 2), y0 = Math.round(Y - (m.h - m.sobra) * s), hondo = agua ? 15 : 0;
      if (t === "t")
        orilla(q);
      if (!agua && u.type === "cav")
        sombra(X, Y, [9, 14, 17, 19, 20, 20, 19, 17, 14, 9], 9);
      else if (!agua && u.type !== "art")
        sombra(X, Y, SOMBRA, 4);
      const h = hondo ? m.h - m.sobra - hondo : m.h;
      g.drawImage(hoja, col * m.w, fila * m.h, m.w, h, x0, y0 + hondo * s, m.w * s, h * s);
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
        FLECHA.forEach((fila, j) => [...fila].forEach((c, i) => {
          const col = ORO[c];
          if (col) {
            g.fillStyle = col;
            g.fillRect(izq + i * n, arriba + j * n, n, n);
          }
        }));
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
        g.drawImage(img("caras"), CARAS.indexOf(k) * 64, 0, 64, 64, 0, 0, 64, 64);
    }
    function busto(g, u) {
      const n = g.canvas.width;
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, n, n);
      if (!cargado)
        return;
      const h = hojaDe(u);
      if (h === "lopez")
        return void g.drawImage(img("caras"), CARAS.indexOf("lopez") * 64, 0, 64, 64, 0, 0, n, n);
      const m = molde(u), art = u.type === "art", cav = u.type === "cav", lado = cav ? 48 : 36;
      const x = m.w / 2 + (art ? PUESTOS.lopez[0] : 0) - lado / 2, y = m.h - m.sobra - (cav ? m.alto : 63) + (art ? PUESTOS.lopez[1] : 0);
      g.drawImage(img(h), x, (u.side === "dr" ? 0 : 1) * m.h + y, lado, lado, 0, 0, n, n);
    }
    function pinta(c) {
      ultimas = c.piezas;
      solo = c.solo;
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
      if (plano)
        for (const q of CASILLAS) {
          if (q.x >= PUEBLO)
            cuadro(q);
        }
      else
        for (const q of CASILLAS) {
          const [a, , b] = cara(q.x, q.y, 0);
          if (a[0] < -tw || a[0] > vw + tw || b[1] < -th || a[1] > vh + th * 2)
            continue;
          piso(q);
          paredes(q);
          cantos(q);
        }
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
      const marcadas = [...c.marcas ? c.marcas.pasos : [], ...c.actores];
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
      c.actores.forEach((a) => {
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
      if (!c.cine)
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
    function toca(X, Y) {
      const [a, b] = casillaEn(X, Y), x = Math.floor(a), y = Math.floor(b);
      const dentro = x >= PUEBLO && x < VW && y >= 0 && y < VH, casilla = dentro ? { x: y, y: PUEBLO + H - 1 - x } : null;
      const [blanco] = miras.map((m) => ({ u: m.u, d: Math.hypot(m.x - X, m.y - Y) })).filter((m) => m.d < Math.min(22, tw * 0.27)).sort((m, n) => m.d - n.d);
      if (blanco)
        return op.toque(blanco.u, null, true);
      if (plano) {
        const o = ultimas.find(({ p, caida }) => !caida && casilla && p.x === casilla.x && p.y === casilla.y);
        return op.toque(o ? o.u : null, casilla, true);
      }
      const orden = ultimas.filter((o) => !o.caida).map((o) => ({ o, q: gira(o.p) })).sort((m, n) => n.q.x + n.q.y - m.q.x - m.q.y || n.q.x - m.q.x);
      const encima = orden.find(({ o }) => pintado(o, X, Y)), quien = encima ?? orden.find(({ o }) => {
        const [l, t, r, m] = silueta(o);
        return X > l && X < r && Y > t && Y < m;
      });
      op.toque(quien ? quien.o.u : null, casilla, !!encima);
    }
    const dedos = new Map;
    let inicio = [0, 0], arrastra = false;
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
      if (dedos.delete(e.pointerId) && !dedos.size && !arrastra)
        toca(...inicio);
    });
    cv.addEventListener("pointercancel", (e) => {
      dedos.delete(e.pointerId);
      arrastra = true;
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
    return { listo, pinta, falta, mueve, retrato, busto, sitio, mide, toma, pon, encuadre, boca };
  }

  // src/sonido.ts
  var CAPAS = ["batalla-1-calma", "batalla-2-marcha", "batalla-3-combate"];
  var EFECTOS = ["canon", "metralla", "fusil", "choque", "galope", "paso", "papel", "toque"];
  var NIVEL = { nada: 0, recuerdo: 0, calma: 1, marcha: 2, combate: 3 };
  var LARGO = 64 * 4 * 60 / 88;
  var RECUERDO = 24 * 6 * 0.27;
  var CAMPO = 24;
  var ANTES = { choque: 0.15, fusil: 0.05 };
  var LEJOS = { musica: 30, efectos: 40, mudo: false };
  function leeVolumen(txt) {
    let o;
    try {
      o = JSON.parse(txt ?? "");
    } catch {
      o = null;
    }
    const v = o && typeof o === "object" ? o : {};
    const n = (x, d) => typeof x === "number" && x >= 0 && x <= 100 ? x : d;
    return { musica: n(v["musica"], LEJOS.musica), efectos: n(v["efectos"], LEJOS.efectos), mudo: v["mudo"] === true };
  }
  var curva = (n) => (n / 100) ** 2;
  function crearSonido(vol) {
    let mesa = null, quiere = "nada", capas = null, suelta = null, ambiente = null, conCampo = false;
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
      if (o.vuelta) {
        const extra = b.duration - o.vuelta > 0.04 ? 1105 / 24000 : 0;
        s.loop = true;
        s.loopStart = extra;
        s.loopEnd = extra + o.vuelta;
        de = extra + de % o.vuelta;
      }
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
              suelta = lanza(b, m.aparta, ac, { vuelta: RECUERDO, t: ac.currentTime + 0.05, g: 1.2 });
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
    function musica(q) {
      quiere = q;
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
    let img = null, brillos = [], t = 0, cual = "ancha";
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
      if (!img)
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
    const reloj = quieto ? 0 : setInterval(() => {
      if (!document.hidden) {
        t++;
        pinta();
      }
    }, 100);
    const mide = new ResizeObserver(coloca);
    mide.observe(lienzo);
    alta.addEventListener("change", carga);
    carga();
    return { cierra() {
      clearInterval(reloj);
      mide.disconnect();
      alta.removeEventListener("change", carga);
      img = null;
    } };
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
    saltar: HTMLButtonElement,
    clock: HTMLElement,
    wrap: HTMLElement,
    vista: HTMLElement,
    banner: HTMLElement,
    globo: HTMLElement,
    panel: HTMLElement,
    info: HTMLElement,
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
  var seen = new Set;
  var unread = new Set;
  var wide = matchMedia("(min-width: 800px) and (min-height: 501px)");
  var cuenta = { metralla: 0, carga: 0 };
  var shown = -1;
  var dicho = new Set;
  var actores = [];
  var solo = false;
  var habla = null;
  var hablando = null;
  var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  var claves = (o) => Object.keys(o);
  var casilla = (k) => {
    const [x = 0, y = 0] = k.split(",").map(Number);
    return { x, y };
  };
  var son = crearSonido(leeVolumen(guardado("volumen")));
  var musicaDeTurno = () => son.musica(s.turn >= MAX_TURN - 1 || tomados().length ? "marcha" : "calma");
  document.addEventListener("click", (e) => {
    const o = e.target instanceof Element ? e.target : null, b = o?.closest("button");
    if (o?.closest("#cards,#banderin,#leer,#antes,#luego,.porque,#dlgbtns,#escena,summary"))
      son.suena("papel");
    else if (b)
      son.suena("toque");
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
    alCambiarVista: (p) => guarda("vista", p ? "arriba" : "diagonal"),
    toque: tocar,
    inicio: enLinea
  });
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
  function marcas(p) {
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
    const { pasos, fuego, blancos } = amenaza(s, u), pisa = new Set(pasos.map((t) => t.x + "," + t.y));
    return {
      fuego: new Set([...fuego].filter((k) => !pisa.has(k))),
      metralla: new Set,
      pequenas: false,
      blancos: [],
      pasos,
      marcos: [{ p: u, col: "#fff", ancho: 3 }, ...blancos.map((d) => ({ p: d, col: "#e0202e", ancho: 3 }))]
    };
  }
  function draw() {
    const m = mirado(), p = plan(), lost = tomados(), alcanza = p && hittable(p);
    campo.pinta({
      piezas: [...s.units, ...ghosts.values()].map((u) => ({
        u,
        fuerza: u.hp,
        rumbo: rumbo.get(u.id),
        gesto: gestos.get(u.id),
        caida: ghosts.has(u.id) && u.hp <= 0,
        p: pos.get(u.id) ?? (p && p.u === u && !ocupado() ? destino(p) : null) ?? u,
        tenue: !ocupado() && !gestos.has(u.id) && (u.side === "dr" ? u.done : !!alcanza && !alcanza.includes(u)),
        lista: u.side === "dr" && !u.done && !ocupado(),
        barra: u === p?.u || u === m?.foe || !!alcanza && alcanza.includes(u)
      })),
      marcas: p ? marcas(p) : m && marcasDe(m.foe),
      actores,
      solo,
      cine: !$("escena").hidden,
      efectos: fx,
      temblor: shake,
      fuertes: Object.keys(FORTS).map((k) => ({ p: casilla(k), nombre: fuerte(k), tomado: lost.includes(k) }))
    });
    colocar();
    bocadillo();
  }
  var fuerte = (k) => FORTS[k] ?? k;
  var tomados = () => Object.keys(FORTS).filter((k) => s.units.some((u) => {
    const p = pos.get(u.id) || u;
    return u.side === "ht" && u.x + "," + u.y === k && Math.abs(p.x - u.x) + Math.abs(p.y - u.y) < 0.3;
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
          fire.add(x + "," + y);
        if (u.type === "art" && d <= 2)
          grape.add(x + "," + y);
      }
    if (u.type !== "art" && !to)
      reach.forEach((t) => fire.delete(t.x + "," + t.y));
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
            await atacar(d, ataque.from, d.type === "art" && dist(d, ataque.from) <= 2);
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
      }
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
  var canon = () => s.units.find((u) => /^López/.test(u.name));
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
    if ($("escena").hidden)
      return;
    const h = habla && habla(), W = $("escena").clientWidth, H = $("escena").clientHeight, { offsetWidth: w, offsetHeight: a } = el, borde = 10;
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
    actores = [...inicio ? [gente.imbert] : [], ...inicio || !c ? [tono] : [], ...final ? [enviado] : []];
    solo = inicio;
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
      if (viva) {
        actores = actores.filter((a) => a !== tono);
        solo = false;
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
        actores.push(nuestro);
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
      const donde = () => actores.find((a) => a.k === v) ?? (c && (v === "lopez" || v === "tono") ? { x: c.x, y: c.y, canon: v } : null), quien = donde();
      habla = quien ? () => donde() ?? quien : null;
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
        vuela(() => campo.encuadre([donde() ?? quien], base, 1.4, 0.66).toma, () => actores.some((a) => a.k === v && a.d !== undefined));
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
    actores = [];
    solo = false;
    habla = null;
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
  function ask(html, boton) {
    return new Promise((res) => {
      const d = $("dlg"), b = document.createElement("button");
      $("dlgbody").innerHTML = html;
      $("dlgbtns").innerHTML = "";
      const done = () => {
        d.oncancel = null;
        d.close();
        res();
      };
      b.textContent = boton;
      b.className = "main";
      b.onclick = done;
      $("dlgbtns").append(b);
      d.oncancel = (e) => {
        e.preventDefault();
        done();
      };
      d.showModal();
      if (d.querySelector("summary"))
        d.focus();
      d.scrollTop = 0;
    });
  }
  function card(k) {
    if (seen.has(k))
      return;
    seen.add(k);
    unread.add(k);
    shown = seen.size - 1;
    fichas();
  }
  function fichas() {
    const list = [...seen], k = list[shown];
    if (k && wide.matches)
      unread.delete(k);
    $("completa").innerHTML = k ? fichaHTML(k) : "<p>Aquí aparecerá la historia de lo que ocurre en la batalla.</p>";
    $("cual").textContent = k ? `${shown + 1} de ${list.length}` : "";
    $("paso").hidden = list.length < 2;
    $("antes").disabled = shown <= 0;
    $("luego").disabled = shown >= list.length - 1;
    const last = [...unread].pop() || k;
    $("leer").innerHTML = last ? `<span>${FICHAS[last].title}</span><b>${unread.size ? "Leer" : "Ver"}${unread.size > 1 ? ` (${unread.size})` : ""}</b>` : "<span>Las fichas de historia aparecen aquí</span>";
    $("leer").className = unread.size ? "nueva" : "";
    $("leer").disabled = ocupado() || !last;
  }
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
    const actual = [...seen][shown];
    if (ocupado() || !actual)
      return;
    const ks = unread.size ? [...unread].reverse() : [actual];
    unread.clear();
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
    if (/Michel/.test(u.name))
      return ["izquierda", "¿Qué hizo?"];
    return null;
  }
  async function porque(k) {
    if (ocupado())
      return;
    const info = plan() || mirado() ? undefined : $("info").innerHTML;
    seen.add(k);
    unread.delete(k);
    shown = [...seen].indexOf(k);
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
    unread.clear();
    const list = [...seen];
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
  var espera = () => {
    estado = { fase: "espera" };
  };
  var select = (u) => {
    estado = { fase: "unidad", u, reach: reachable(s, u) };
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
    const [nombre, clase] = u.name.split(" · ");
    const gun = u.type === "art", gone = gun && !!mio && seMueve(mio);
    const key = !mio ? "" : `<p class="clave"><i class="mv"></i>Mover ${gone ? "Si se mueve, no dispara." : `<i class="at"></i>${gun ? "Bala" : "Atacar"}${gun ? ' <i class="gr"></i>Metralla' : ""}`}</p>`;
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
    if (html)
      $("info").innerHTML = html;
    else if (p?.fase === "blanco") {
      const { u, foe: d } = p, f = forecast(s, u, p.to, d);
      $("info").innerHTML = duelo(u, d, f.dmg, f.counter) + `<p>Haces ${f.dmg} de daño${f.dmg >= d.hp ? " y rompes la unidad" : ""}. ${f.counter ? `Recibes ${f.counter}.` : "No hay respuesta."}</p>` + (f.charge ? "<p>Carga de los andulleros.</p>" : "") + (f.grape ? `<p>Metralla${f.splash.length ? `: también hiere a ${f.splash.length} más` : ""}.</p>` : "");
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
    fichas();
    draw();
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
  }
  function tocar(figura, suelo, justo) {
    if (ocupado())
      return;
    const p = plan();
    if (!justo && p && suelo && p.reach.some((t) => t.x === suelo.x && t.y === suelo.y))
      figura = null;
    const c = figura ? p && p.u === figura ? destino(p) ?? figura : figura : suelo;
    if (!c)
      return;
    son.suena("toque", { fuerza: 0.7 });
    const { x, y } = c, o = unitAt(s, x, y);
    if (p && o && o.side === "ht") {
      if (p.fase === "blanco" && p.foe === o)
        return void commit();
      const { u, reach } = p, to = destino(p), t = to && targets(s, u, to).includes(o) ? to : bestTile(p, o);
      if (t) {
        estado = { fase: "blanco", u, reach, to: { x: t.x, y: t.y }, foe: o };
        return panel();
      }
      return mirarEnemigo(o, u);
    }
    if (o && o.side === "dr" && o !== p?.u) {
      if (o.done) {
        espera();
        return panel(describe(o) + "<p>Ya actuó en este turno.</p>");
      }
      select(o);
      panel();
      const q = plan();
      if (q)
        mirar(...hittable(q), { x: o.x, y: Math.max(0, o.y - TYPES[o.type].range) }, o);
      return;
    }
    if (p && p.reach.some((t) => t.x === x && t.y === y)) {
      if (p.fase === "destino" && p.to.x === x && p.to.y === y)
        return void commit();
      estado = { fase: "destino", u: p.u, reach: p.reach, to: { x, y } };
      return panel();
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
  $("antes").onclick = () => {
    shown--;
    fichas();
  };
  $("luego").onclick = () => {
    shown++;
    fichas();
  };
  wide.addEventListener("change", fichas);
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
  document.addEventListener("keydown", (e) => {
    if ($("dlg").open || !$("portada").hidden)
      return;
    if (e.key === "Escape" && !$("volumen").hidden) {
      abreVolumen(false);
      $("mute").focus();
      return;
    }
    if (e.key === "Escape" && (plan() || mirado()))
      cancelar();
    if (e.key.toLowerCase() === "z" && (e.ctrlKey || e.metaKey) && !e.shiftKey) {
      e.preventDefault();
      deshacer();
    }
  });
  $("end").onclick = () => void terminar();
  async function terminar() {
    if (ocupado())
      return;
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
      const cayo = tomados().find((k) => !antes.includes(k));
      if (cayo && !terminada())
        await banner(`¡Tomaron el fuerte ${fuerte(cayo)}! Si toman otro, pierdes`, 1500);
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
    if (s.turn === MAX_TURN)
      dice("final", true);
    espera();
    panel();
  }
  var despues = () => `<h2 class="ficha">Lo que pasó en 1844</h2><p class="src">Toca un título para leer más.</p>${titulos(DESPUES)}`;
  var pendientes = () => {
    const ks = [...unread];
    unread.clear();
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
  var DESPUES = ["tregua", "hoja", "bajas", "herard", "juana"];
  async function finish() {
    const over = s.over;
    if (!over)
      return;
    DESPUES.forEach((k) => seen.add(k));
    estado = { fase: "ocupado" };
    panel("<p>La batalla terminó.</p>");
    if (!over.win) {
      son.remate("derrota");
      await celebrar(haitianas());
      await ask(`<h2>Santiago ha caído</h2><p>${over.why === "ciudad" ? "Una unidad haitiana entró en la ciudad." : "El ejército haitiano tomó dos fuertes."} No fue lo que pasó en 1844: la línea aguantó.</p><p><b>Consejo:</b> deja los cañones en los fuertes, espera a que las columnas se acerquen a 2 casillas y guarda la reserva para tapar huecos.</p>${comparar(over)}${despues()}${pendientes()}`, "Volver a intentar");
      return start(false);
    }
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
    await ask(`<h2>¡Santiago resiste!</h2><p><b>${rank}</b></p>${nota}${comparar(over)}${despues()}${pendientes()}`, "Jugar otra vez");
    start(false);
  }
  async function start(first) {
    s = create();
    cuenta = { metralla: 0, carga: 0 };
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
    <ul><li>En cada turno, cada unidad puede actuar una vez: moverse, atacar o ambas cosas. No tienes que usarlas todas.</li><li>Resiste hasta las 5:00 p. m. (10 turnos).</li><li>Pierdes si el enemigo entra en Santiago o toma dos fuertes.</li><li>Los cañones hieren a varias unidades si vienen pegadas.</li><li>Arrastra el mapa para recorrerlo. Acércalo o aléjalo con dos dedos, la rueda del ratón o los botones. Si se juntan muchos soldados, toca «Desde arriba».</li></ul>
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
  async function portada() {
    const deBatalla = document.querySelectorAll("header,main"), b = $("banderin");
    const paisaje = crearPortada($("cielo"), lienzo($("cielo")), calm, (c) => {
      b.style.cssText = `left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px`;
    });
    $("opciones").onclick = () => void opciones();
    b.onclick = () => void ask(fichaHTML("bandera"), "Cerrar");
    await pulsa($("toca"));
    $("toca").hidden = true;
    $("titulo").hidden = b.hidden = false;
    $("jugar").focus({ preventScroll: true });
    son.musica("recuerdo");
    son.prepara();
    await pulsa($("jugar"));
    paisaje.cierra();
    $("portada").hidden = true;
    deBatalla.forEach((e) => e.removeAttribute("inert"));
    return start(true);
  }
  portada();
  window.__game = { get s() {
    return s;
  }, get busy() {
    return ocupado();
  }, sitio: campo.sitio, son };
})();
