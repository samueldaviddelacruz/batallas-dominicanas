import { expect, test } from 'bun:test';
import { CAPAS, EFECTOS, OTRAS, leeVolumen } from '../src/sonido';

test('cada música y efecto tiene su archivo', async () => {
  for (const n of [...CAPAS, ...EFECTOS, ...OTRAS]) expect(await Bun.file(`${import.meta.dir}/../sonido/${n}.mp3`).exists()).toBe(true);
});
test('el volumen guardado se recuerda, y si está dañado vale el de siempre', () => {
  const normal = { musica: 30, efectos: 40, mudo: false };
  for (const t of [null, '', 'x', '3', 'null', '{"musica":900,"efectos":"a","mudo":1}']) expect(leeVolumen(t)).toEqual(normal);
  expect(leeVolumen('{"musica":0,"efectos":30,"mudo":true}')).toEqual({ musica: 0, efectos: 30, mudo: true });
});
