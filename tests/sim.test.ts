// bun run test : comprueba reglas y equilibrio con jugadores automáticos.
import { expect, test } from 'bun:test';
import * as E from '../src/engine';

type Mode = 'passive' | 'reckless' | 'skilled' | 'sinMetralla';

function bot(s: E.State, rnd: () => number, skill: number, metralla = true): void {
  for (;;) {
    let best: { v: number; u: E.Unit; t: E.Step; d: E.Unit } | null = null;
    for (const u of s.units.filter(o => o.side === 'dr' && !o.done))
      for (const t of E.reachable(s, u)) for (const d of E.targets(s, u, t)) {
        const f = E.forecast(s, u, t, d);
        if (f.grape && !metralla) continue;
        const v = f.dmg + f.splash.reduce((a, b) => a + b.dmg, 0) + (f.dmg >= d.hp ? 4 : 0) - f.counter * skill
          + E.terr(t.x, t.y).def * skill - Math.max(0, 8 - t.y) * skill * 0.7 + rnd() * 2;
        if (!best || v > best.v) best = { v, u, t, d };
      }
    if (!best || best.v < 1 || s.over) return;
    E.act(s, best.u.id, best.t, best.d.id);
  }
}
function play(mode: Mode, seed: number): { s: E.State; over: E.Outcome } {
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const s = E.create(); let guard = 0;
  while (!s.over && guard++ < 50) {
    if (mode === 'skilled') bot(s, rnd, 1); else if (mode === 'reckless') bot(s, rnd, 0); else if (mode === 'sinMetralla') bot(s, rnd, 1, false);
    E.startEnemy(s); while (E.enemyStep(s));
    const seen = new Set(s.units.map(u => u.x + ',' + u.y));
    if (seen.size !== s.units.length) throw new Error('dos unidades en una casilla');
    if (!s.units.every(u => u.hp > 0 && u.hp <= 10)) throw new Error('fuerza fuera de 1 a 10');
    E.nextTurn(s);
  }
  if (!s.over) throw new Error('la partida no termina');
  return { s, over: s.over };
}
// Santiago es la batalla para aprender: jugar debe bastar casi siempre, pero no hacer nada no debe ganar.
const CASOS: readonly { mode: Mode; n: number; min: number; max: number }[] = [
  { mode: 'passive', n: 1, min: 0, max: 0 },
  { mode: 'reckless', n: 200, min: 75, max: 95 },
  { mode: 'skilled', n: 200, min: 90, max: 100 },
  // Juega con cuidado, pero nunca dispara de cerca: la metralla tiene que decidir la batalla.
  { mode: 'sinMetralla', n: 200, min: 0, max: 45 },
];
for (const { mode, n, min, max } of CASOS) test(`equilibrio: ${mode}`, () => {
  const g = Array.from({ length: n }, (_, i) => play(mode, (i + 1) * 7919));
  const avg = (f: (s: E.State) => number) => (g.reduce((a, { s }) => a + f(s), 0) / n).toFixed(1);
  const pct = 100 * g.filter(p => p.over.win).length / n;
  console.log(mode.padEnd(9), 'victorias', pct + '%', 'perdidas', avg(s => s.lost), 'rechazadas', avg(s => s.killed), 'turno final', avg(s => s.turn),
    'sin perder unidades', g.filter(p => p.over.win && !p.s.lost).length);
  expect(pct).toBeGreaterThanOrEqual(min);
  expect(pct).toBeLessThanOrEqual(max);
}, 30_000);
