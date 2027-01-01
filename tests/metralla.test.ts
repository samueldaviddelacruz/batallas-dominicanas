import { expect, test } from 'bun:test';
import * as E from '../src/engine';

const canon = (s: E.State): E.Unit => s.units.find(u => u.type === 'art' && u.side === 'dr')!;
const acerca = (s: E.State, d: number): E.Unit => { const c = canon(s), e = s.units.find(u => u.side === 'ht')!; e.x = c.x; e.y = c.y - d; return e; };

test('Toño avisa de la metralla solo con enemigos a 2 casillas o menos', () => {
  const s = E.create();
  expect(E.aTiroDeMetralla(s)).toBeNull();
  const e = acerca(s, 3);
  expect(E.aTiroDeMetralla(s)).toBeNull();
  e.y++;
  expect(E.aTiroDeMetralla(s)).toEqual({ canon: canon(s), blanco: e });
  expect(E.forecast(s, canon(s), canon(s), e).grape).toBe(true);
});

test('no señala un cañón que ya actuó', () => {
  const s = E.create();
  acerca(s, 2); canon(s).done = true;
  expect(E.aTiroDeMetralla(s)).toBeNull();
});
