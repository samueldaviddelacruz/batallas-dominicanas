/* Generado desde src/ con `bun run build`. No lo edites a mano. */
(() => {

  // src/engine.ts
  var W = 9;
  var H = 12;
  var MAX_TURN = 10;
  var MAP = [
    "~~.r...r.",
    "~~.r.w.r.",
    "~..r...rw",
    "~w.r.w.r.",
    "~..r...r.",
    "~c.r...r.",
    "~c.r...r.",
    "~tFtFtFt.",
    "~..r.r.r.",
    "~..rrrr.w",
    "~..CCC...",
    "~..CCC..."
  ];
  var TERRAIN = {
    ".": { name: "Sabana", cost: 1, def: 0 },
    "r": { name: "Camino", cost: 1, def: 0 },
    "w": { name: "Monte", cost: 2, def: 1 },
    "~": { name: "Río Yaque del Norte", cost: 3, def: -2 },
    "t": { name: "Foso", cost: 1, def: 2 },
    "F": { name: "Fuerte", cost: 1, def: 3 },
    "C": { name: "Santiago", cost: 1, def: 2 },
    "c": { name: "Cementerio viejo", cost: 1, def: 2 }
  };
  var FORTS = { "2,7": "Libertad", "4,7": "Patria", "6,7": "Dios" };
  var TYPES = {
    inf: { name: "Infantería", atk: 5, move: 3, range: 1 },
    gren: { name: "Granaderos", atk: 6, move: 3, range: 1 },
    cav: { name: "Caballería", atk: 6, move: 5, range: 1 },
    and: { name: "Andulleros", atk: 5, move: 4, range: 1 },
    art: { name: "Artillería", atk: 6, move: 1, range: 3 }
  };
  var DR = [
    ["art", 2, 7, "Libertad · cañón de a dos", -1],
    ["art", 4, 7, "Cañón de Patria"],
    ["art", 6, 7, "López · cañón de a ocho", 1],
    ["and", 1, 6, "Valerio · Sabana Iglesia"],
    ["inf", 3, 7, "Tropas de La Vega"],
    ["inf", 7, 7, "Batallón La Flor"],
    ["inf", 5, 7, "Pelletier"],
    ["inf", 4, 8, "Michel · reserva"],
    ["inf", 4, 10, "Salcedo · San Luis"]
  ];
  var WAVES = {
    1: { side: "izquierdo", units: [["cav", 3, 1], ["cav", 2, 1], ["inf", 3, 0], ["inf", 2, 0]] },
    3: { side: "izquierdo", units: [["inf", 3, 1], ["inf", 3, 0], ["gren", 2, 1]] },
    4: { side: "izquierdo", units: [["gren", 3, 1], ["inf", 3, 0], ["inf", 2, 1]] },
    6: { side: "derecho", join: true, units: [["inf", 7, 1], ["inf", 7, 0], ["gren", 6, 0]] },
    7: { side: "derecho", units: [["gren", 7, 1], ["gren", 6, 1], ["inf", 7, 0], ["inf", 6, 0], ["inf", 8, 0], ["gren", 8, 1]] }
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
        if (u.side === "ht" && u.x <= 4)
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
  function reachable(s, u) {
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
    return [...best.values()].filter((t) => {
      const o = unitAt(s, t.x, t.y);
      return !o || o.id === u.id;
    });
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
    const dmg = Math.min(d.hp, hit(a, a.hp, d, d, (st.charge ? 4 : 0) + (st.grape ? 2 : 0)));
    const left = d.hp - dmg;
    let counter = 0;
    if (left > 0 && r === 1 && !st.charge && d.type !== "art")
      counter = Math.min(a.hp, Math.max(1, Math.round(hit(d, left, a, from) * 0.7)));
    const splash = st.grape ? s.units.filter((o) => o.side === d.side && o.id !== d.id && dist(o, d) === 1).map((o) => ({ id: o.id, dmg: Math.min(o.hp, 3) })) : [];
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
      if (u.x >= 5)
        u.joining = false;
      else {
        const d = (t) => Math.abs(t.x - 6) + Math.max(0, t.y - 4);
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
  var FICHAS = {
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
      ["tono", "Ya no empujan por la izquierda. ¿Se van?"],
      ["lopez", "No. Se están juntando. Mira a la derecha.", "columnas"],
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

  // src/sprites.ts
  var cache = new Map;
  function guardada(clave, pinta) {
    const ya = cache.get(clave);
    if (ya)
      return ya;
    const c = document.createElement("canvas");
    c.width = c.height = 16;
    const g = c.getContext("2d");
    if (!g)
      throw new Error("el navegador no puede dibujar en canvas");
    pinta((color, x, y, w, h) => {
      g.fillStyle = color;
      g.fillRect(x, y, w, h);
    });
    cache.set(clave, c);
    return c;
  }
  var P = {
    dr: { coat: "#f3ead2", trim: "#c8202f", pants: "#8a6a45", hat: "#e2b84f", skin: "#8f5a3a" },
    ht: { coat: "#28418f", trim: "#e04848", pants: "#d8d8d0", hat: "#1b2348", skin: "#5b3826" }
  };
  var GENTE = {
    tono: { coat: "#f3ead2", trim: "#7a5230", pants: "#5d6f7d", hat: "#2a1a12", skin: "#8f5a3a" },
    viejo: { coat: "#dfe3dc", trim: "#7a5230", pants: "#4b4b46", hat: "#e2b84f", skin: "#8f5a3a", beard: "#eef0ee" },
    lopez: { coat: "#f3ead2", trim: "#c8202f", pants: "#8a6a45", hat: "#8a6a30", skin: "#b07a52" },
    imbert: { coat: "#2f4a73", trim: "#c8202f", pants: "#e8e2d0", hat: "#1b2348", skin: "#d3a07a" },
    enviado: { coat: "#28418f", trim: "#e04848", pants: "#d8d8d0", hat: "#1b2348", skin: "#5b3826", flag: true },
    nuestro: { coat: "#f3ead2", trim: "#c8202f", pants: "#8a6a45", hat: "#e2b84f", skin: "#8f5a3a" }
  };
  function man(pinta, p, x, y, tall = false) {
    const r = (c, a, b, w, h) => pinta(c, x + a, y + b, w, h);
    r(p.skin, 1, 2, 3, 2);
    r(p.hat, 0, 1, 5, 1);
    r(p.hat, 1, tall ? -1 : 0, 3, tall ? 2 : 1);
    if (tall)
      r(p.trim, 2, -2, 1, 1);
    r(p.coat, 0, 4, 5, 3);
    r(p.trim, 0, 6, 5, 1);
    r(p.pants, 1, 7, 1, 3);
    r(p.pants, 3, 7, 1, 3);
  }
  var sombra = (r) => r("rgba(0,0,0,.28)", 2, 14, 12, 1);
  var figura = (k) => guardada("G" + k, (r) => {
    const p = GENTE[k];
    sombra(r);
    man(r, p, 5, 4);
    if (p.flag) {
      r("#6d4524", 11, 1, 1, 12);
      r("#fff", 12, 1, 4, 4);
    }
  });
  var sprite = (type, side) => guardada(type + side, (r) => {
    const p = P[side];
    sombra(r);
    if (type === "inf" || type === "gren") {
      const t = type === "gren";
      man(r, p, 2, 4, t);
      man(r, p, 8, 4, t);
      r("#3a2a1c", 7, 3, 1, 9);
      r("#cfd4d8", 7, 1, 1, 2);
      r("#3a2a1c", 13, 3, 1, 9);
      r("#cfd4d8", 13, 1, 1, 2);
    } else if (type === "and") {
      man(r, p, 2, 4);
      man(r, p, 8, 4);
      r("#7a5230", 7, 1, 1, 12);
      r("#e9eef0", 7, 0, 1, 3);
      r("#7a5230", 13, 1, 1, 12);
      r("#e9eef0", 13, 0, 1, 3);
      r(p.trim, 6, 3, 1, 1);
      r(p.trim, 12, 3, 1, 1);
    } else if (type === "cav") {
      r("#6b4226", 3, 8, 9, 4);
      r("#6b4226", 11, 5, 2, 4);
      r("#6b4226", 12, 5, 3, 2);
      r("#2c1a10", 2, 8, 1, 4);
      r("#4d2e1a", 4, 12, 1, 3);
      r("#4d2e1a", 10, 12, 1, 3);
      r(p.coat, 6, 4, 4, 4);
      r(p.trim, 6, 7, 4, 1);
      r(p.skin, 7, 2, 3, 2);
      r(p.hat, 6, 1, 5, 1);
      r(p.hat, 7, 0, 3, 1);
      r("#e9eef0", 11, 1, 1, 4);
    } else {
      r("#2b2d31", 5, 3, 3, 8);
      r("#4a4d54", 5, 3, 1, 8);
      r("#17181b", 4, 2, 5, 1);
      r("#6d4524", 3, 9, 7, 3);
      r("#3c2412", 1, 8, 2, 6);
      r("#3c2412", 10, 8, 2, 6);
      r("#a5774a", 1, 10, 2, 1);
      r("#a5774a", 10, 10, 2, 1);
      r(p.skin, 13, 5, 2, 2);
      r(p.hat, 12, 4, 4, 1);
      r(p.coat, 12, 7, 3, 3);
      r(p.pants, 13, 10, 1, 4);
    }
  });
  var retrato = (k) => guardada("R" + k, (r) => {
    const p = GENTE[k];
    r("#8fae55", 0, 0, 16, 16);
    r("#b9cfd6", 0, 0, 16, 8);
    r(p.coat, 2, 12, 12, 4);
    r(p.trim, 7, 12, 2, 4);
    r(p.skin, 6, 10, 4, 3);
    r(p.skin, 4, 4, 8, 7);
    r(p.hat, 4, 2, 8, 3);
    if (k !== "tono")
      r(p.hat, /imbert|enviado/.test(k) ? 3 : 1, 4, /imbert|enviado/.test(k) ? 10 : 14, 1);
    r("#1b1512", 6, 6, 1, 1);
    r("#1b1512", 9, 6, 1, 1);
    if (p.beard) {
      r(p.beard, 4, 8, 8, 3);
      r(p.beard, 5, 11, 6, 1);
    }
    r("#5a2f22", 6, 9, 4, 1);
  });
  var COL = { ".": "#8fae55", r: "#c8a76a", w: "#7f9f4b", "~": "#3f86a8", t: "#7c5b3a", F: "#a99b84", C: "#c9b48e", c: "#879a5b" };
  var suelo = (ch, x, y) => guardada("T" + ch + x + "_" + y, (r) => {
    let n = (x * 73 + y * 151 + 7) % 9973;
    const rnd = (m) => (n = (n * 137 + 41) % 9973) % m;
    r(COL[ch], 0, 0, 16, 16);
    const speck = (col, q) => {
      for (let i = 0;i < q; i++)
        r(col, rnd(15), rnd(15), 1 + rnd(2), 1);
    };
    if (ch === ".") {
      speck("#7f9f4b", 7);
      speck("#a3c066", 4);
    }
    if (ch === "r") {
      speck("#b5935a", 7);
      speck("#d9bd84", 4);
    }
    if (ch === "~") {
      speck("#67a9c4", 7);
      speck("#2f6f90", 5);
    }
    if (ch === "w")
      [[1, 3], [8, 1], [5, 8], [11, 9]].forEach(([a, b]) => {
        r("#5a3a20", a + 2, b + 4, 1, 3);
        r("#2f6334", a, b, 5, 4);
        r("#478546", a + 1, b, 3, 2);
      });
    if (ch === "t") {
      r("#a37b50", 0, 0, 16, 4);
      r("#4f3822", 0, 5, 16, 7);
      for (let i = 0;i < 16; i += 4)
        r("#c39a67", i, 2, 2, 5);
    }
    if (ch === "F") {
      r("#d1c5ad", 0, 0, 16, 3);
      for (let i = 0;i < 16; i += 5)
        r("#857864", i + 3, 0, 2, 3);
      r("#857864", 0, 14, 16, 2);
      r("#bdb09a", 2, 5, 12, 8);
    }
    if (ch === "C") {
      r("#e6d3ad", 2, 6, 12, 8);
      r("#b4472f", 1, 3, 14, 4);
      r("#8f3422", 1, 6, 14, 1);
      r("#5c3b22", 7, 9, 3, 5);
      r("#4d7b8c", 3, 9, 2, 2);
      r("#4d7b8c", 11, 9, 2, 2);
    }
    if (ch === "c")
      [[3, 3], [10, 2], [6, 9], [12, 10]].forEach(([a, b]) => {
        r("#d9d9cf", a, b, 1, 5);
        r("#d9d9cf", a - 1, b + 1, 3, 1);
      });
  });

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
    voz: HTMLElement,
    nota: HTMLElement,
    texto: HTMLElement,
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
  var cv = $("board");
  var vista = $("vista");
  var g = lienzo(cv);
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var s = create();
  var cell = 40;
  var estado = { fase: "ocupado" };
  var ocupado = () => estado.fase === "ocupado" || estado.fase === "leyendo";
  function plan() {
    const e = estado.fase === "leyendo" ? estado.vuelve : estado;
    return e.fase === "espera" || e.fase === "ocupado" ? null : e;
  }
  var destino = (p) => p.fase === "unidad" ? null : p.to;
  var seMueve = (p) => {
    const to = destino(p);
    return !!to && (to.x !== p.u.x || to.y !== p.u.y);
  };
  var pos = new Map;
  var ghosts = new Map;
  var fx = [];
  var shake = 0;
  var muted = false;
  var ac = null;
  var seen = new Set;
  var unread = new Set;
  var wide = matchMedia("(min-width: 800px)");
  var cuenta = { metralla: 0, carga: 0 };
  var shown = -1;
  var dicho = new Set;
  var actores = [];
  var habla = null;
  var hablando = null;
  var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  var claves = (o) => Object.keys(o);
  var casilla = (k) => {
    const [x = 0, y = 0] = k.split(",").map(Number);
    return { x, y };
  };
  function sound(kind) {
    if (muted)
      return;
    try {
      ac = ac || new AudioContext;
      if (ac.state === "suspended")
        ac.resume();
      const len = kind === "art" ? 0.55 : kind === "charge" ? 0.3 : 0.14;
      const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0;i < d.length; i++)
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      const n = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
      n.buffer = b;
      f.type = "lowpass";
      f.frequency.value = kind === "art" ? 320 : kind === "charge" ? 900 : 2200;
      v.gain.value = kind === "art" ? 0.9 : 0.3;
      n.connect(f).connect(v).connect(ac.destination);
      n.start();
    } catch {}
  }
  function resize() {
    const w = $("wrap").clientWidth - 8, h = $("wrap").clientHeight - 8, r = window.devicePixelRatio || 1;
    const fit = Math.floor(Math.min(w / W, h / H)), medio = (vista.scrollTop + vista.clientHeight / 2) / cell;
    cell = fit >= 32 ? fit : Math.max(fit, Math.min(44, Math.floor(w / W)));
    cv.style.width = cell * W + "px";
    cv.style.height = cell * H + "px";
    cv.width = Math.round(cell * W * r);
    cv.height = Math.round(cell * H * r);
    vista.scrollTop = medio * cell - vista.clientHeight / 2;
    bordes();
    draw();
  }
  var largo = () => vista.scrollHeight - vista.clientHeight > 1;
  function bordes() {
    const t = vista.scrollTop, max = vista.scrollHeight - vista.clientHeight;
    $("wrap").classList.toggle("arriba", t > 2);
    $("wrap").classList.toggle("abajo", t < max - 2);
  }
  async function mirar(...filas) {
    if (!largo() || !filas.length)
      return;
    const caja = vista.getBoundingClientRect(), tapa = $("escena").hidden || wide.matches ? caja.bottom : $("escena").getBoundingClientRect().top;
    const alto = Math.min(caja.bottom, tapa) - caja.top, ult = filas[filas.length - 1] ?? 0;
    let lo = Math.min(...filas) - 0.3, hi = Math.max(...filas) + 1.3;
    if ((hi - lo) * cell > alto) {
      if (ult === Math.min(...filas))
        hi = lo + alto / cell;
      else
        lo = hi - alto / cell;
    }
    const de = vista.scrollTop;
    let a = Math.max(de, hi * cell - alto);
    a = Math.min(a, lo * cell);
    a = Math.max(0, Math.min(vista.scrollHeight - vista.clientHeight, a));
    if (Math.abs(a - de) > 2)
      await anim(280, (k) => {
        vista.scrollTop = de + (a - de) * k * (2 - k);
      });
  }
  var linea = () => mirar(...s.units.filter((u) => u.side === "dr" && u.y < 9).map((u) => u.y).sort((a, b) => b - a));
  function label(t, x, y, size, col = "#fff") {
    g.font = `700 ${size}px "Avenir Next","Segoe UI",sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineWidth = 3;
    g.strokeStyle = "rgba(20,28,24,.9)";
    g.strokeText(String(t), x, y);
    g.fillStyle = col;
    g.fillText(String(t), x, y);
  }
  function drawUnit(u, p, dim) {
    const x = p.x * cell, y = p.y * cell, pad = cell * 0.04;
    g.globalAlpha = dim ? 0.55 : 1;
    g.drawImage(sprite(u.type, u.side), x + pad, y - pad, cell - 2 * pad, cell - 2 * pad);
    g.globalAlpha = 1;
    if (u.side === "dr" && !u.done && !ocupado()) {
      const m = x + cell / 2, w = cell * 0.13;
      g.beginPath();
      g.moveTo(m - w, y - w * 0.6);
      g.lineTo(m + w, y - w * 0.6);
      g.lineTo(m, y + w * 0.7);
      g.closePath();
      g.lineWidth = 3;
      g.strokeStyle = "#1b211e";
      g.stroke();
      g.fillStyle = "#f5d547";
      g.fill();
    }
    const bw = cell * 0.8, bx = x + cell * 0.1, by = y + cell - 6;
    g.fillStyle = "#1b211e";
    g.fillRect(bx - 1, by - 1, bw + 2, 5);
    g.fillStyle = u.side === "dr" ? "#f5d547" : "#ff6b5e";
    g.fillRect(bx, by, bw * Math.max(0, u.hp) / 10, 3);
    if (u.hp < 10)
      label(u.hp, x + cell * 0.84, y + cell * 0.7, Math.max(11, cell * 0.26));
  }
  function draw() {
    const r = cv.width / (cell * W);
    g.setTransform(r, 0, 0, r, 0, 0);
    g.imageSmoothingEnabled = false;
    if (shake)
      g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    for (let y = 0;y < H; y++)
      for (let x = 0;x < W; x++)
        g.drawImage(suelo(tile(x, y), x, y), x * cell, y * cell, cell + 0.5, cell + 0.5);
    const p = plan();
    if (p) {
      const { u, reach } = p, to = destino(p), gun = u.type === "art", z = zones(p);
      zone(z.fire, "rgba(214,30,44,.30)", "#c01626");
      if (gun)
        zone(z.grape, "rgba(214,30,44,.30)", "#ffe08a");
      reach.forEach((t) => {
        const m = gun ? cell * 0.3 : 1;
        g.fillStyle = gun ? "rgba(255,255,255,.75)" : "rgba(255,255,255,.34)";
        if (!gun || t.x !== u.x || t.y !== u.y)
          g.fillRect(t.x * cell + m, t.y * cell + m, cell - 2 * m, cell - 2 * m);
      });
      box(u.x, u.y, "#fff");
      if (to && seMueve(p))
        box(to.x, to.y, "#f5d547");
      const foe = p.fase === "blanco" ? p.foe : null;
      hittable(p).forEach((d) => box(d.x, d.y, d === foe ? "#fff" : "#e0202e", d === foe ? 4 : 3));
    }
    s.units.concat([...ghosts.values()].sort((a, b) => a.id - b.id)).sort((a, b) => a.y - b.y).forEach((o) => {
      const pv = p && p.u === o && !ocupado() ? destino(p) : null;
      drawUnit(o, pos.get(o.id) || pv || o, o.side === "dr" && o.done && !ocupado());
    });
    actores.forEach((a) => g.drawImage(figura(a.k), a.x * cell, a.y * cell, cell, cell));
    if (habla) {
      const h = habla(), x = (h.x + 0.5) * cell, y = h.y * cell - 2, w = cell * 0.26;
      g.fillStyle = "#1b211e";
      g.fillRect(x - w - 2, y - w - 2, 2 * w + 4, w + 4);
      g.fillStyle = "#fff";
      g.fillRect(x - w, y - w, 2 * w, w);
      g.fillStyle = "#1b211e";
      [-0.5, 0, 0.5].forEach((d) => g.fillRect(x + d * w - 1.5, y - w / 2 - 1.5, 3, 3));
    }
    colocar();
    const lost = tomados();
    for (const k in FORTS) {
      const { x, y } = casilla(k), t = lost.includes(k);
      if (t)
        box(x, y, "#e0202e", 4);
      label((t ? "✕ " : "") + fuerte(k), (x + 0.5) * cell, (y + 1) * cell + 6, Math.max(10, cell * 0.21), t ? "#ff9a90" : "#ffe9a8");
    }
    label("SANTIAGO", 4.5 * cell, 11.85 * cell, Math.max(11, cell * 0.25), "#ffe9a8");
    label("↑ Oeste", 8.2 * cell, 11.6 * cell, Math.max(10, cell * 0.22));
    fx.forEach((f) => {
      if (f.text !== undefined)
        label(f.text, (f.x + 0.5) * cell, (f.y + 0.4 - f.a * 0.5) * cell, Math.max(15, cell * 0.42), f.col);
      else {
        g.globalAlpha = 1 - f.a;
        g.fillStyle = f.col;
        g.beginPath();
        g.arc((f.x + 0.5) * cell, (f.y + 0.5) * cell, cell * (0.15 + f.a * f.size), 0, 7);
        g.fill();
        g.globalAlpha = 1;
      }
    });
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
  function zone(set, fill, line) {
    g.lineWidth = 2;
    g.strokeStyle = line;
    set.forEach((k) => {
      const { x, y } = casilla(k), X = x * cell, Y = y * cell;
      g.fillStyle = fill;
      g.fillRect(X, Y, cell, cell);
      [[0, -1, X, Y, X + cell, Y], [0, 1, X, Y + cell, X + cell, Y + cell], [-1, 0, X, Y, X, Y + cell], [1, 0, X + cell, Y, X + cell, Y + cell]].forEach(([dx, dy, a, b, c, d]) => {
        if (set.has(x + dx + "," + (y + dy)))
          return;
        g.beginPath();
        g.moveTo(a, b);
        g.lineTo(c, d);
        g.stroke();
      });
    });
  }
  function box(x, y, col, w = 3) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.strokeRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4);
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
        draw();
        res();
      };
      const step = (t) => {
        if (over)
          return;
        const k = Math.min(1, (t - t0) / dur);
        fn(Math.max(0, k));
        draw();
        if (k < 1)
          requestAnimationFrame(step);
        else
          finish();
      };
      requestAnimationFrame(step);
      setTimeout(finish, dur + 250);
    });
  }
  async function perform(fn) {
    const before = new Map(s.units.map((u) => [u.id, { ...u }]));
    const ev = fn() ?? [];
    let bolted = false;
    const real = s.units.map((u) => [u, u.hp]);
    real.forEach(([u]) => {
      const b = before.get(u.id);
      if (b)
        u.hp = b.hp;
    });
    for (const [id, u] of before) {
      if (!byId(s, id))
        ghosts.set(id, u);
      pos.set(id, { x: u.x, y: u.y });
    }
    for (const e of ev) {
      if (e.t === "move") {
        const [desde, ...resto] = e.path;
        if (!desde)
          continue;
        await mirar(desde.y, (resto[resto.length - 1] ?? desde).y);
        let a = desde;
        for (const b of resto) {
          const de = a;
          await anim(95, (k) => {
            pos.set(e.id, { x: de.x + (b.x - de.x) * k, y: de.y + (b.y - de.y) * k });
          });
          a = b;
        }
      } else if (e.t === "attack") {
        await mirar(e.from.y, e.to.y);
        sound(e.type === "art" ? "art" : e.charge ? "charge" : "shot");
        const puff = { x: e.from.x, y: e.from.y, a: 0, size: e.type === "art" ? 0.8 : 0.4, col: "#f2efe6" };
        fx.push(puff);
        if (e.charge)
          banner("¡A la carga!", 500);
        const dx = e.to.x - e.from.x, dy = e.to.y - e.from.y, lunge = e.type === "art" ? -0.08 : 0.28;
        await anim(e.type === "art" ? 260 : 190, (k) => {
          puff.a = k;
          const w = Math.sin(k * Math.PI) * lunge;
          pos.set(e.id, { x: e.from.x + dx * w, y: e.from.y + dy * w });
          shake = e.type === "art" && !calm ? 6 * (1 - k) : 0;
        });
        shake = 0;
        fx = fx.filter((f) => f !== puff);
        if (e.side === "dr" && e.grape)
          cuenta.metralla++;
        if (e.side === "dr" && e.charge)
          cuenta.carga++;
        if (e.side === "dr" && e.grape && e.splash) {
          card("metralla");
          if (!ev.some((o) => o.t === "flee"))
            dice("metralla");
        }
        if (e.charge) {
          card("andulleros");
          dice("carga");
        }
      } else if (e.t === "flee") {
        if (!bolted) {
          bolted = true;
          await mirar(e.from.y);
          banner("¡La caballería huye!", 900);
          card("caballeria");
          dice("huida", true);
        }
        await anim(420, (k) => {
          pos.set(e.id, { x: e.from.x, y: e.from.y + (e.to.y - e.from.y) * k * k });
        });
        ghosts.delete(e.id);
      } else if (e.t === "hit") {
        const u = byId(s, e.id) || ghosts.get(e.id);
        if (u)
          u.hp = Math.max(0, u.hp - e.n);
        const f = { x: e.x, y: e.y, a: 0, text: "-" + e.n, col: e.side === "dr" ? "#ffd0c8" : "#fff2a8" };
        fx.push(f);
        anim(420, (k) => {
          f.a = k;
        }).then(() => {
          fx = fx.filter((o) => o !== f);
          draw();
        });
        await sleep(calm ? 60 : 150);
        if (e.dead)
          ghosts.delete(e.id);
        if (e.river && e.side === "ht")
          card("rio");
      }
    }
    real.forEach(([u, hp]) => {
      u.hp = hp;
    });
    pos.clear();
    ghosts.clear();
    draw();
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
    const p = pos.get(u.id) || u, W = $("wrap").clientWidth, top = cv.offsetTop - vista.scrollTop, h = el.offsetHeight;
    el.style.left = Math.max(4, Math.min(W - el.offsetWidth - 4, cv.offsetLeft + (p.x + 0.5) * cell - el.offsetWidth / 2)) + "px";
    const y = p.y < 9 ? top + (p.y + 1) * cell + 16 : top + p.y * cell - h - 8;
    el.style.top = Math.max(4, Math.min($("wrap").clientHeight - h - 4, y)) + "px";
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
  async function escena(k, tropas) {
    if (dicho.has(k))
      return;
    const inicio = k === "inicio", final = k === "tregua";
    if (!final)
      dicho.add(k);
    const libre = ([x, y]) => !unitAt(s, x, y), c = canon();
    const lados = c ? [[c.x, c.y + 1], [c.x - 1, c.y + 1], [c.x + 1, c.y + 1], [c.x, c.y + 2]] : [];
    const [tx, ty] = lados.concat([[5, 9], [6, 9], [5, 8], [3, 9]]).find((p) => p[1] < H && libre(p)) ?? [5, 9];
    const propia = (x, y) => unitAt(s, x, y)?.side === "dr";
    const [mx, my] = [[3, 4], [3, 3], [3, 5], [6, 4], [6, 3], [3, 2]].find(([x, y]) => !propia(x, y) && !propia(x + 1, y)) ?? [3, 4];
    const gente = {
      tono: { k: "tono", x: inicio ? 4 : tx, y: inicio ? 9 : ty },
      imbert: { k: "imbert", x: 3, y: 9 },
      enviado: { k: "enviado", x: mx, y: -1 },
      nuestro: { k: "nuestro", x: mx + 1, y: 9 }
    };
    const { tono, enviado, nuestro } = gente;
    actores = inicio ? [gente.imbert, tono] : final ? [tono, enviado] : [tono];
    const fila = tropas.map((u) => {
      const p = { x: u.x, y: final ? u.y : u.y - 5 };
      pos.set(u.id, p);
      return { u, p };
    });
    let viva = true, eleccion;
    let seguir = () => {};
    const va = (o, x, y, ms) => {
      const a = { x: o.x, y: o.y }, yo = o.orden = {};
      return anim(ms, (q) => {
        if (viva && o.orden === yo) {
          o.x = a.x + (x - a.x) * q;
          o.y = a.y + (y - a.y) * q;
        }
      });
    };
    const mueve = {
      columnas: () => fila.forEach(({ u, p }) => void va(p, u.x, u.y, 1800)),
      corre: () => void va(tono, tx, 9, 130 * Math.abs(tx - 4)).then(() => va(tono, tx, ty, 130 * Math.abs(ty - 9))),
      retirada: () => fila.forEach(({ p }, i) => void va(p, 1 + i % 8, Math.floor(i / 8), 1800)),
      enviado: () => void va(enviado, mx, my, 1600),
      encuentro: () => {
        va(enviado, mx, my, 300);
        actores.push(nuestro);
        va(nuestro, mx + 1, my, 1400);
      },
      regreso: () => {
        va(enviado, mx, -1, 1600);
        va(nuestro, mx + 1, 9, 1600);
      },
      marcha: () => fila.forEach(({ p }) => void va(p, p.x, -3, 1800))
    };
    const el = $("escena");
    el.style.minHeight = wide.matches ? "" : $("panel").offsetHeight + "px";
    el.hidden = false;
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
      lienzo($("cara")).drawImage(retrato(v), 0, 0);
      $("voz").textContent = VOCES[v].name;
      $("nota").textContent = VOCES[v].nota;
      $("texto").textContent = texto;
      const quien = v === "lopez" ? c : actores.find((a) => a.k === v);
      habla = quien ? () => quien : null;
      const siguiente = boton("Seguir", "seguir", true);
      $("avanza").replaceChildren(...opciones ? opciones.map(([t, id], i) => boton(t, id, !i)) : [boton("Saltar", "saltar"), siguiente]);
      const sigue = new Promise((r) => {
        seguir = r;
      });
      el.onclick = opciones ? null : () => seguir("seguir");
      el.onkeydown = opciones ? null : (e) => {
        if (e.key === "Escape")
          seguir("saltar");
      };
      const filas = tropas.map((u) => u.y).sort((a, b) => b - a);
      const focos = { columnas: filas, marcha: [0], retirada: [3, 0], enviado: [my], encuentro: [my], regreso: [my] };
      const foco = m && focos[m] || (quien ? [quien.y] : inicio ? [9] : []);
      mirar(...foco);
      if (m)
        mueve[m]();
      else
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
    el.hidden = true;
    actores = [];
    habla = null;
    pos.clear();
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
    const info = plan() ? undefined : $("info").innerHTML;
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
  var TIPS = {
    inf: "Dispara a la casilla de al lado. Resiste mejor en fosos y fuertes.",
    gren: "Infantería de choque. Pega más fuerte.",
    cav: "Rápida. Pierde fuerza contra las lanzas.",
    and: "Si avanzan 2 casillas o más antes de atacar, cargan: más daño y sin respuesta.",
    art: "Alcance 3. El primer cañonazo espanta a la caballería. A 2 casillas o menos usa metralla, que también hiere a los enemigos pegados al blanco. No mueve y dispara en el mismo turno."
  };
  var cura = (x, y) => "FC".includes(tile(x, y));
  function describe(u, mio) {
    const gun = u.type === "art", gone = gun && !!mio && seMueve(mio);
    const key = !mio ? "" : `<p class="clave"><i class="mv"></i>Mover ${gone ? "Si se mueve, no dispara." : `<i class="at"></i>${gun ? "Bala" : "Atacar"}${gun ? ' <i class="gr"></i>Metralla' : ""}`}</p>`;
    const t = terr(u.x, u.y);
    const q = pregunta(u);
    return `<p class="quien"><b>${u.name}</b>${q ? `<button class="porque" data-k="${q[0]}">${q[1]}</button>` : ""}</p>${key}<p>${TYPES[u.type].name}, fuerza ${u.hp}/10. ${t.name}${t.def > 0 ? `: defensa +${t.def}` : t.def < 0 ? ": recibe más daño" : ""}.${u.side === "dr" && cura(u.x, u.y) ? " Aquí recupera 1 de fuerza por turno." : ""}</p><p>${TIPS[u.type]}</p>`;
  }
  function panel(html) {
    const p = plan(), left = s.units.filter((o) => o.side === "dr" && !o.done).length;
    $("clock").textContent = `${clock(s.turn)} · ${s.turn}/${MAX_TURN}`;
    $("attack").hidden = p?.fase !== "blanco";
    $("wait").hidden = p?.fase !== "destino";
    $("wait").textContent = p && seMueve(p) ? "Mover aquí" : "Esperar";
    $("cancel").hidden = !p;
    $("end").hidden = !!p;
    $("undo").hidden = !s.moves.length || estado.fase !== "espera" && estado.fase !== "unidad";
    $("end").disabled = $("cards").disabled = ocupado();
    $("end").className = left ? "" : "main";
    $("end").textContent = left && !ocupado() ? `Terminar turno (${left} sin actuar)` : "Terminar turno";
    if (html)
      $("info").innerHTML = html;
    else if (p?.fase === "blanco") {
      const { u, foe: d } = p, f = forecast(s, u, p.to, d);
      $("info").innerHTML = `<p><b>${u.name} contra ${d.name}</b></p><p>Haces ${f.dmg} de daño${f.dmg >= d.hp ? " y rompes la unidad" : ""}. ${f.counter ? `Recibes ${f.counter}.` : "No hay respuesta."}</p>` + (f.charge ? "<p>Carga de los andulleros.</p>" : "") + (f.grape ? `<p>Metralla${f.splash.length ? `: también hiere a ${f.splash.length} más` : ""}.</p>` : "");
    } else if (p)
      $("info").innerHTML = describe(p.u, p);
    else if (ocupado())
      $("info").innerHTML = "<p>Turno haitiano…</p>";
    else
      $("info").innerHTML = `<p><b>Tu turno.</b> Resiste hasta las 5:00 p. m.</p><p>${left ? `Toca una unidad con flecha amarilla (${left} por actuar).` : "Todas tus unidades actuaron. Termina el turno."}</p><p>Pierdes si entran en Santiago o toman dos fuertes.</p><p class="${tomados().length ? "peligro" : ""}">Fuertes tomados: ${tomados().length} de 2</p>`;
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
  cv.addEventListener("click", (e) => {
    if (ocupado())
      return;
    const b = cv.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / cell), y = Math.floor((e.clientY - b.top) / cell);
    if (x < 0 || y < 0 || x >= W || y >= H)
      return;
    const o = unitAt(s, x, y), p = plan();
    if (p && o && o.side === "ht") {
      if (p.fase === "blanco" && p.foe === o)
        return void commit();
      const { u, reach } = p, to = destino(p), t = to && targets(s, u, to).includes(o) ? to : bestTile(p, o);
      if (t) {
        estado = { fase: "blanco", u, reach, to: { x: t.x, y: t.y }, foe: o };
        return panel();
      }
      estado = { fase: "unidad", u, reach };
      return panel(describe(o) + "<p>Fuera de alcance.</p>");
    }
    if (o && o.side === "dr" && o !== p?.u) {
      if (o.done) {
        espera();
        return panel(describe(o) + "<p>Ya actuó en este turno.</p>");
      }
      select(o);
      return panel();
    }
    if (p && p.reach.some((t) => t.x === x && t.y === y)) {
      if (p.fase === "destino" && p.to.x === x && p.to.y === y)
        return void commit();
      estado = { fase: "destino", u: p.u, reach: p.reach, to: { x, y } };
      return panel();
    }
    espera();
    const t = terr(x, y), ch = tile(x, y);
    panel(o ? describe(o) : `<p><b>${t.name}</b></p><p>Cuesta ${t.cost} de movimiento. ${t.def > 0 ? `Defensa +${t.def}.` : t.def < 0 ? "Quien lo cruza recibe más daño." : "Sin protección."}${cura(x, y) ? " Tus unidades recuperan 1 de fuerza por turno." : ""}</p>${ch === "C" ? "<p>Si entra una unidad haitiana, pierdes.</p>" : ch === "F" ? "<p>Si los haitianos toman dos fuertes, pierdes.</p>" : ""}`);
  });
  vista.addEventListener("scroll", () => {
    bordes();
    colocar();
  }, { passive: true });
  $("attack").onclick = $("wait").onclick = () => void commit();
  var cancelar = () => {
    if (!ocupado()) {
      espera();
      panel();
    }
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
  $("mute").onclick = () => {
    muted = !muted;
    $("mute").textContent = muted ? "Sin sonido" : "Sonido";
    $("mute").setAttribute("aria-pressed", String(muted));
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && plan())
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
    await banner("Turno haitiano", 600);
    startEnemy(s);
    while (!terminada() && s.units.some((u) => u.side === "ht" && !u.done)) {
      const antes = tomados(), hubo = canon();
      await perform(() => enemyStep(s));
      const cayo = tomados().find((k) => !antes.includes(k));
      if (cayo && !terminada())
        await banner(`¡Tomaron el fuerte ${fuerte(cayo)}! Si toman otro, pierdes`, 1500);
      if (hubo && !canon())
        dice("canon", true);
      else if (cayo)
        dice("fuerte", true);
      await sleep(60);
    }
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
      await mirar(...haitianas().filter((u) => !ya.has(u.id)).map((u) => u.y));
    await banner(w ? w.join ? "Se juntan y atacan por la derecha" : `Otro ataque por la ${w.side.replace(/o$/, "a")}` : clock(s.turn), w ? 1300 : 700);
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
      await ask(`<h2>Santiago ha caído</h2><p>${over.why === "ciudad" ? "Una unidad haitiana entró en la ciudad." : "El ejército haitiano tomó dos fuertes."} No fue lo que pasó en 1844: la línea aguantó.</p><p><b>Consejo:</b> deja los cañones en los fuertes, espera a que las columnas se acerquen a 2 casillas y guarda la reserva para tapar huecos.</p>${comparar(over)}${despues()}${pendientes()}`, "Volver a intentar");
      return start(false);
    }
    if (over.why === "tiempo")
      $("clock").textContent = "5:00 p. m.";
    const c = await escena("tregua", haitianas());
    s.units = s.units.filter((u) => u.side === "dr");
    draw();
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
    fx = [];
    estado = { fase: "ocupado" };
    panel("<p>…</p>");
    if (first)
      await escena("inicio", haitianas());
    if (first)
      await ask(`<h2>Santiago, 30 de marzo de 1844</h2>
    <p>Defiende la ciudad del ejército haitiano. José María Imbert está al mando; tú das sus órdenes.</p>
    <ul><li>En cada turno, cada unidad puede actuar una vez: moverse, atacar o ambas cosas. No tienes que usarlas todas.</li><li>Resiste hasta las 5:00 p. m. (10 turnos).</li><li>Pierdes si el enemigo entra en Santiago o toma dos fuertes.</li><li>Los cañones hieren a varias unidades si vienen pegadas.</li>${largo() ? "<li>Arrastra el mapa para ver el resto.</li>" : ""}</ul>
    <p class="src">Basado en trabajos de historiadores y en prensa; ningún historiador ha revisado aún el juego. Toño es un personaje inventado, y los diálogos son recreados. Mapa esquemático y arte provisional.</p>`, "A las armas");
    await mirar(...s.units.filter((u) => u.side === "ht").map((u) => u.y));
    await banner("12:00. Atacan por la izquierda", 1200);
    await linea();
    card("izquierda");
    espera();
    panel();
  }
  new ResizeObserver(resize).observe($("wrap"));
  resize();
  start(true);
  window.__game = { get s() {
    return s;
  }, get busy() {
    return ocupado();
  } };
})();
