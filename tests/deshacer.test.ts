// Deshacer: devuelve la partida exactamente a como estaba, y nunca borra un ataque.
import { expect, test } from 'bun:test';
import * as E from '../src/engine';

const unidad = (s: E.State, x: number, y: number): E.Unit => {
  const u = E.unitAt(s, x, y);
  if (!u) throw new Error(`no hay unidad en ${x},${y}`);
  return u;
};

test('deshacer un movimiento o una espera deja todo igual', () => {
  const s = E.create(), antes = structuredClone(s), michel = unidad(s, 6, 10);
  E.act(s, michel.id, { x: 7, y: 10 });
  expect(michel).toMatchObject({ x: 7, y: 10, done: true });
  expect(E.undo(s)).toEqual([{ t: 'move', id: michel.id, path: [{ x: 7, y: 10 }, { x: 6, y: 10 }] }]);
  expect(s).toEqual(antes);
  E.act(s, michel.id, { x: 6, y: 10 });
  expect(michel.done).toBe(true);
  expect(E.undo(s)).toEqual([]);
  expect(s).toEqual(antes);
  expect(E.undo(s)).toEqual([]);
  expect(s).toEqual(antes);
});

test('varios movimientos se deshacen en orden inverso, aunque una unidad ocupe el lugar de otra', () => {
  const s = E.create(), antes = structuredClone(s), michel = unidad(s, 6, 10), salcedo = unidad(s, 6, 12);
  E.act(s, michel.id, { x: 7, y: 10 });
  E.act(s, salcedo.id, { x: 6, y: 10 });
  expect(s.moves).toHaveLength(2);
  E.undo(s);
  expect(salcedo).toMatchObject({ x: 6, y: 12, done: false });
  expect(michel).toMatchObject({ x: 7, y: 10, done: true });
  E.undo(s);
  expect(s).toEqual(antes);
});

test('un ataque hace definitivo lo anterior; lo que se mueva después sí se deshace', () => {
  const s = E.create(), michel = unidad(s, 6, 10), salcedo = unidad(s, 6, 12), canon = unidad(s, 2, 8);
  const enemigo = unidad(s, 3, 1);
  enemigo.x = 2; enemigo.y = 6;
  E.act(s, michel.id, { x: 7, y: 10 });
  expect(E.act(s, canon.id, canon, enemigo.id).some(e => e.t === 'attack')).toBe(true);
  const golpe = structuredClone(s);
  expect(E.undo(s)).toEqual([]);
  expect(s).toEqual(golpe);
  E.act(s, salcedo.id, { x: 6, y: 11 });
  E.undo(s);
  expect(s).toEqual(golpe);
});

test('terminar el turno hace definitivos los movimientos', () => {
  const s = E.create(), michel = unidad(s, 6, 10);
  E.act(s, michel.id, { x: 7, y: 10 });
  E.startEnemy(s);
  while (E.enemyStep(s));
  E.nextTurn(s);
  expect(s.moves).toEqual([]);
  expect(E.undo(s)).toEqual([]);
});

test('la muralla no se pisa, y a un fuerte se entra por delante y por detrás', () => {
  const s = E.create(), michel = unidad(s, 6, 10);
  s.units = [michel];
  for (const y of [10, 6]) {
    michel.y = y;
    const pasos = E.reachable(s, michel);
    expect(pasos.some(t => t.x === 6 && t.y === 8)).toBe(true);
    expect(pasos.some(t => E.tile(t.x, t.y) === '#')).toBe(false);
  }
});
