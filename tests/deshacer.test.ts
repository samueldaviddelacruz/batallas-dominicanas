// Deshacer: devuelve la partida exactamente a como estaba, y nunca borra un ataque.
import { expect, test } from 'bun:test';
import * as E from '../src/engine';

const unidad = (s: E.State, x: number, y: number): E.Unit => {
  const u = E.unitAt(s, x, y);
  if (!u) throw new Error(`no hay unidad en ${x},${y}`);
  return u;
};

test('deshacer un movimiento o una espera deja todo igual', () => {
  const s = E.create(), antes = structuredClone(s), michel = unidad(s, 4, 8);
  E.act(s, michel.id, { x: 5, y: 8 });
  expect(michel).toMatchObject({ x: 5, y: 8, done: true });
  expect(E.undo(s)).toEqual([{ t: 'move', id: michel.id, path: [{ x: 5, y: 8 }, { x: 4, y: 8 }] }]);
  expect(s).toEqual(antes);
  E.act(s, michel.id, { x: 4, y: 8 });
  expect(michel.done).toBe(true);
  expect(E.undo(s)).toEqual([]);
  expect(s).toEqual(antes);
  expect(E.undo(s)).toEqual([]);
  expect(s).toEqual(antes);
});

test('varios movimientos se deshacen en orden inverso, aunque una unidad ocupe el lugar de otra', () => {
  const s = E.create(), antes = structuredClone(s), michel = unidad(s, 4, 8), salcedo = unidad(s, 4, 10);
  E.act(s, michel.id, { x: 5, y: 8 });
  E.act(s, salcedo.id, { x: 4, y: 8 });
  expect(s.moves).toHaveLength(2);
  E.undo(s);
  expect(salcedo).toMatchObject({ x: 4, y: 10, done: false });
  expect(michel).toMatchObject({ x: 5, y: 8, done: true });
  E.undo(s);
  expect(s).toEqual(antes);
});

test('un ataque hace definitivo lo anterior; lo que se mueva después sí se deshace', () => {
  const s = E.create(), michel = unidad(s, 4, 8), salcedo = unidad(s, 4, 10), canon = unidad(s, 2, 7);
  const enemigo = unidad(s, 3, 1);
  enemigo.x = 2; enemigo.y = 5;
  E.act(s, michel.id, { x: 5, y: 8 });
  expect(E.act(s, canon.id, canon, enemigo.id).some(e => e.t === 'attack')).toBe(true);
  const golpe = structuredClone(s);
  expect(E.undo(s)).toEqual([]);
  expect(s).toEqual(golpe);
  E.act(s, salcedo.id, { x: 4, y: 9 });
  E.undo(s);
  expect(s).toEqual(golpe);
});

test('terminar el turno hace definitivos los movimientos', () => {
  const s = E.create(), michel = unidad(s, 4, 8);
  E.act(s, michel.id, { x: 5, y: 8 });
  E.startEnemy(s);
  while (E.enemyStep(s));
  E.nextTurn(s);
  expect(s.moves).toEqual([]);
  expect(E.undo(s)).toEqual([]);
});
