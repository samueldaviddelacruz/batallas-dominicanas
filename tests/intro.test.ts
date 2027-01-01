import { expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { DURA, ESCENAS, LINEAS, MARCHA, MUSICA, escenaEn, lineaEn } from '../src/intro-guion';
import { nivel } from '../src/intro-sonido';
import { DE_FABRICA } from '../src/sonido';
const raiz = `${import.meta.dir}/../`;

test('cada línea de la intro cabe en su escena y no pisa a la siguiente', () => {
  expect(LINEAS.length).toBe(28);
  LINEAS.forEach((l, i) => {
    expect(l.hasta).toBeGreaterThan(l.habla + l.voz[1] - l.voz[0]); // la letra no se va antes que la voz
    expect(escenaEn(l.hasta)).toBe(escenaEn(l.desde));
    const sig = LINEAS[i + 1]; if (!sig) return expect(l.hasta).toBeLessThan(DURA);
    expect(sig.desde).toBeGreaterThanOrEqual(l.hasta); expect(sig.voz[0]).toBeGreaterThanOrEqual(l.voz[1]);
  });
  expect(lineaEn(3)?.texto).toBe('Nos dijeron que éramos pocos. Que éramos pobres.');
  expect(lineaEn(0)).toBeUndefined();
});
test('las escenas van en orden y sus archivos existen', () => {
  ESCENAS.forEach((e, i) => { expect(escenaEn(e.en)).toBe(i); for (const p of e.pinturas) expect(existsSync(`${raiz}pruebas/arte/intro-1/${p}`)).toBe(true); });
  for (const s of ['pruebas/arte/intro-1/voz/narrador', 'sonido/campo', 'sonido/recuerdo', 'sonido/fusil', 'sonido/batalla-2-marcha']) expect(existsSync(`${raiz}${s}.mp3`)).toBe(true);
});
test('la música no se corta entre escenas', () => {
  const en = (p: typeof MUSICA, t: number): number => { const i = p.findLastIndex(x => x[0] <= t), a = p[i], b = p[i + 1]; return a && b ? a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]) : 0; };
  for (const p of [MUSICA, MARCHA]) p.forEach((x, i) => { if (i) expect(x[0]).toBeGreaterThan(p[i - 1]?.[0] ?? 0); });
  for (let t = 3; t < DURA - 0.5; t += 0.05) expect(en(MUSICA, t) + en(MARCHA, t)).toBeGreaterThan(0.05);
});
test('la intro sigue el volumen del juego', () => {
  expect(nivel(DE_FABRICA)).toEqual({ musica: 1, efectos: 1, voz: 1 });
  expect(nivel({ ...DE_FABRICA, musica: 0 })).toEqual({ musica: 0, efectos: 1, voz: 1 }); // sin música, la voz se oye
  expect(nivel({ musica: 80, efectos: 90, mudo: true })).toEqual({ musica: 0, efectos: 0, voz: 0 });
});
