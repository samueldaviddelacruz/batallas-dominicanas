// El menú promete lo mismo que cumple el combate.
import { expect, test } from 'bun:test';
import * as E from '../src/engine';
import { alcanza, hueco, ordenesDe } from '../src/ordenes';

const de = (s: E.State, tipo: E.UnitType): E.Unit => s.units.find(u => u.side === 'dr' && u.type === tipo)!;
test('en el cañón, metralla y bala se reparten los blancos según la distancia', () => {
  const s = E.create(), c = de(s, 'art'), e = s.units.find(u => u.side === 'ht')!, r = E.reachable(s, c);
  const hay = (): (string | boolean)[] => ordenesDe(s, c, r).filter(o => o.hay).map(o => o.id);
  expect(ordenesDe(s, c, r).map(o => o.id)).toEqual(['mover', 'metralla', 'bala']);
  expect(hay()).toEqual(['mover']);
  e.x = c.x; e.y = c.y - 3; expect(hay()).toEqual(['mover', 'bala']);
  e.y = c.y - 2; expect(hay()).toEqual(['mover', 'metralla']);
  expect(alcanza(s, c, r, 'metralla')).toEqual([e]);
});
test('atacar cuenta a quien se alcanza después de moverse', () => {
  const s = E.create(), a = de(s, 'and'), e = s.units.find(u => u.side === 'ht')!;
  e.x = a.x; e.y = a.y - 3;
  expect(alcanza(s, a, E.reachable(s, a), 'atacar')).toContain(e);
  expect(ordenesDe(s, a, E.reachable(s, a)).map(o => o.id)).toEqual(['mover', 'atacar']);
});
test('el menú cabe en pantalla y no tapa a la unidad ni a sus blancos', () => {
  const dentro = { x: 4, y: 56, w: 367, h: 330 }, menu = { w: 170, h: 184 }, yo = { x: 170, y: 180, w: 40, h: 70 }, e = { x: 240, y: 230, w: 40, h: 70 };
  const p = hueco(dentro, menu, yo, [e]), libre = (o: typeof yo): boolean => p.x + menu.w <= o.x || p.x >= o.x + o.w || p.y + menu.h <= o.y || p.y >= o.y + o.h;
  expect(p.x).toBeGreaterThanOrEqual(4); expect(p.y).toBeGreaterThanOrEqual(56);
  expect(p.y + menu.h).toBeLessThanOrEqual(386);
  expect(libre(e)).toBe(true);
});
