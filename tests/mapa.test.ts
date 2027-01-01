// Lo que los tipos no pueden comprobar del mapa y de las unidades con papel propio.
import { expect, test } from 'bun:test';
import * as E from '../src/engine';

test('cada fuerte con nombre está en su casilla, y no sobra ninguno', () => {
  const enMapa = E.MAP.flatMap((fila, y) => [...fila].flatMap((c, x) => c === 'F' ? [E.clave(x, y)] : []));
  expect(E.FORTS.map(f => E.clave(f.x, f.y)).sort()).toEqual(enMapa.sort());
});

test('López y Michel están una sola vez: uno en un cañón, el otro a pie', () => {
  const con = (q: E.Quien) => E.create().units.filter(u => u.quien === q).map(u => u.side + ' ' + u.type);
  expect(con('lopez')).toEqual(['dr art']); expect(con('michel')).toEqual(['dr inf']);
});
