// node tests/sim.js : comprueba reglas y equilibrio con jugadores automáticos.
const E = require('../js/engine.js'), assert = require('assert');
function bot(s, rnd, skill) {
  for (;;) {
    let best = null;
    for (const u of s.units.filter(o => o.side === 'dr' && !o.done))
      for (const t of E.reachable(s, u)) for (const d of E.targets(s, u, t)) {
        const f = E.forecast(s, u, t, d);
        const v = f.dmg + f.splash.reduce((a, b) => a + b.dmg, 0) + (f.dmg >= d.hp ? 4 : 0) - f.counter * skill
          + E.terr(t.x, t.y).def * skill - Math.max(0, 7 - t.y) * skill * 0.7 + rnd() * 2;
        if (!best || v > best.v) best = { v, u, t, d };
      }
    if (!best || best.v < 1 || s.over) return;
    E.act(s, best.u.id, best.t, best.d.id);
  }
}
function play(mode, seed) {
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const s = E.create(); let guard = 0;
  while (!s.over && guard++ < 50) {
    if (mode === 'skilled') bot(s, rnd, 1); else if (mode === 'reckless') bot(s, rnd, 0);
    E.startEnemy(s); while (E.enemyStep(s));
    const seen = new Set(s.units.map(u => u.x + ',' + u.y));
    assert.equal(seen.size, s.units.length, 'dos unidades en una casilla');
    assert(s.units.every(u => u.hp > 0 && u.hp <= 10));
    E.nextTurn(s);
  }
  assert(s.over, 'la partida no termina');
  return s;
}
for (const mode of ['passive', 'reckless', 'skilled']) {
  const n = mode === 'passive' ? 1 : 200, g = [];
  for (let i = 1; i <= n; i++) g.push(play(mode, i * 7919));
  const w = g.filter(s => s.over.win), avg = f => (g.reduce((a, s) => a + f(s), 0) / n).toFixed(1);
  console.log(mode.padEnd(9), 'victorias', (100 * w.length / n) + '%', 'perdidas', avg(s => s.lost), 'rechazadas', avg(s => s.killed), 'turno final', avg(s => s.turn), 'sin perder unidades', g.filter(s => s.over.win && !s.lost).length);
  // Márgenes amplios: avisan si un cambio altera mucho la dificultad.
  const pct = 100 * w.length / n, band = { reckless: [50, 85], skilled: [70, 95] }[mode];
  if (band) assert(pct >= band[0] && pct <= band[1], `${mode}: ${pct}% fuera de ${band}`);
  if (mode === 'passive') assert(!w.length, 'no hacer nada no debe ganar');
}
