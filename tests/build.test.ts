// js/engine.js se publica tal cual: debe corresponder a src/.
import { expect, test } from 'bun:test';
import { construir } from '../build';

test('js/engine.js está al día (si falla: bun run build)', async () => {
  expect(await Bun.file(`${import.meta.dir}/../js/engine.js`).text()).toBe(await construir());
});
