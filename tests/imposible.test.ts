// Situaciones que no deben poder escribirse. Las comprueba el revisor de tipos: si una llega a compilar, su @ts-expect-error falla.
import { expect, test } from 'bun:test';
import type { Habla } from '../src/campo';
import * as E from '../src/engine';
import type { Jugable } from '../src/misiones';

export const imposibles = (): readonly unknown[] => [
  // @ts-expect-error A una carga nadie responde.
  { dmg: 5, charge: true, grape: false, counter: 2, splash: [] } satisfies E.Forecast,
  // @ts-expect-error Solo la metralla hiere alrededor.
  { dmg: 5, charge: false, grape: false, counter: 0, splash: [{ id: 1, dmg: 4 }] } satisfies E.Forecast,
  // @ts-expect-error Carga y metralla no van juntas.
  { dmg: 5, charge: true, grape: true, counter: 0, splash: [] } satisfies E.Forecast,
  // @ts-expect-error No se gana porque cayó la ciudad.
  { win: true, why: 'ciudad' } satisfies E.Outcome,
  // @ts-expect-error Quien ya está en el cañón no va de camino a él.
  { x: 1, y: 1, canon: 'tono', puesto: 0.5 } satisfies Habla,
  // @ts-expect-error No se juega (ni se gana) una batalla que aún no está lista.
  'azua' satisfies Jugable,
];

test('los andulleros que cargan no reciben respuesta', () => {
  const s = E.create(), a = s.units.find(u => u.type === 'and')!, e = s.units.find(u => u.side === 'ht' && u.type === 'inf')!;
  e.x = a.x; e.y = a.y - 3;
  expect(E.forecast(s, a, { x: a.x, y: a.y - 2 }, e)).toMatchObject({ charge: true, counter: 0, splash: [] });
  expect(E.forecast(s, a, { x: a.x, y: a.y - 2 }, e).dmg).toBeLessThan(e.hp); // y eso que sigue en pie
});
