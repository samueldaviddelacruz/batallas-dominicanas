// Lo que se enseña al tocar un enemigo tiene que cumplirse: nunca ataca ni llega fuera de lo marcado.
import { expect, test } from 'bun:test';
import * as E from '../src/engine';

test('ningún haitiano se mueve ni ataca fuera de lo que se enseñó', () => {
  let ataques = 0, r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 40; n++) {
    const s = E.create();
    while (!s.over) {
      for (const u of s.units.filter(o => o.side === 'dr')) { // movimientos al azar, y a veces ataca
        const pasos = E.reachable(s, u), t = pasos[Math.floor(rnd() * pasos.length)], d = t && E.targets(s, u, t)[0];
        if (t) E.act(s, u.id, t, d?.id);
      }
      if (s.over) break;
      const antes = structuredClone(s), visto = new Map(s.units.filter(u => u.side === 'ht').map(u => [u.id, E.amenaza(s, u)]));
      E.startEnemy(s);
      for (let ev = E.enemyStep(s), cayo = false; ev; ev = E.enemyStep(s)) {
        // Si cae una unidad nuestra se abre un hueco que nadie podía prever.
        for (const e of ev) {
          if (cayo) break;
          if (e.t === 'move') { const fin = e.path[e.path.length - 1]; expect(visto.get(e.id)?.pasos.some(p => p.x === fin?.x && p.y === fin?.y)).toBe(true); }
          if (e.t === 'attack') {
            ataques++;
            expect(visto.get(e.id)?.fuego.has(E.clave(e.to.x, e.to.y))).toBe(true);
            expect(visto.get(e.id)?.blancos.map(b => b.id)).toContain(E.unitAt(antes, e.to.x, e.to.y)?.id ?? -1);
          }
        }
        if (ev.some(e => e.t === 'hit' && e.dead && e.side === 'dr')) cayo = true;
      }
      E.nextTurn(s);
    }
  }
  expect(ataques).toBeGreaterThan(100);
});

test('quien cruza a la otra columna enseña su camino, pero ningún ataque', () => {
  const s = E.create(), u = s.units.find((o): o is E.HaitianUnit => o.side === 'ht');
  if (!u) throw new Error('falta la primera oleada');
  expect(E.amenaza(s, u).fuego.size).toBeGreaterThan(0);
  u.joining = true;
  expect(E.amenaza(s, u)).toMatchObject({ blancos: [] });
  expect(E.amenaza(s, u).fuego.size).toBe(0);
  expect(E.amenaza(s, u).pasos.length).toBeGreaterThan(1);
});
