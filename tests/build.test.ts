// Los archivos de js/ que salen de src/ se publican tal cual: deben estar al día.
import { expect, test } from 'bun:test';
import { construir, pagina, salidas } from '../build';

for (const s of salidas) test(`${s} está al día (si falla: bun run build)`, async () => {
  expect(await Bun.file(`${import.meta.dir}/../${s}`).text()).toBe(await construir(s));
});

test('index.html pide la versión actual de cada archivo (si falla: bun run build)', async () => {
  expect(await Bun.file(`${import.meta.dir}/../index.html`).text()).toBe(await pagina());
});
