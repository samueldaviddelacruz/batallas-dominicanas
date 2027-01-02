// bun run test : el mapa de batallas dice lo mismo que docs/mapa.md, y lo que recuerda el navegador se lee con cuidado.
import { expect, test } from 'bun:test';
import { TAGS } from '../src/datos';
import { BATALLAS, IDS_BATALLA, MAPA, enMapa, leeGanadas, type Batalla } from '../src/misiones';

const raiz = `${import.meta.dir}/..`;

test('cada batalla coincide con su fila de docs/mapa.md', async () => {
  const doc = await Bun.file(`${raiz}/docs/mapa.md`).text();
  const filas = [...doc.matchAll(/^\| `(\w+)` \| ([^|]+) \| ([^|]+) \|/gm)].map(m => m.slice(1, 4).map(t => t.trim()));
  expect(filas).toEqual(IDS_BATALLA.map(k => [k, BATALLAS[k].fecha, TAGS[BATALLAS[k].tag]]));
});

test('cada batalla cae dentro del mapa y tiene su pieza', async () => {
  for (const k of IDS_BATALLA) {
    const b: Batalla = BATALLAS[k];
    for (const c of [b.sitio, b.pieza ?? b.sitio]) {
      const { x, y } = enMapa(c);
      expect(x > 0 && x < MAPA.w && y > 0 && y < MAPA.h, `fuera del mapa: ${k}`).toBe(true);
    }
    expect(await Bun.file(`${raiz}/pruebas/arte/mapa-1/pieza-${k}.png`).exists(), `falta la pieza: ${k}`).toBe(true);
  }
  for (const f of ['mapa.webp', 'bandera.png']) expect(await Bun.file(`${raiz}/pruebas/arte/mapa-1/${f}`).exists(), f).toBe(true);
});

test('el dibujo y el juego usan el mismo encuadre', async () => {
  const py = await Bun.file(`${raiz}/pruebas/arte/mapa-1/hacer.py`).text();
  expect(py).toContain(`LON0, LAT1, PX = ${MAPA.lon}, ${MAPA.lat}, ${MAPA.porGrado} `);
});

test('las batallas ganadas: lo que no se entiende se descarta', () => {
  for (const malo of [null, '', 'x', '{}', 'null', '3', '["azua","nada",7]']) expect([...leeGanadas(malo)], String(malo)).toEqual([]);
  expect([...leeGanadas('["santiago","azua","santiago"]')]).toEqual(['santiago']);
});
