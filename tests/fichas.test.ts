// bun run test : las etiquetas del juego deben coincidir con la tabla de fuentes.
// Los nombres de fichas, voces y escenas, y la nota de cada voz, ya los garantizan los tipos de src/datos.ts.
import { expect, test } from 'bun:test';
import { ESCENAS, FICHAS, FRASES, TAGS, type Ficha } from '../src/datos';

const leer = (f: string) => Bun.file(`${import.meta.dir}/../${f}`).text();
const doc = await leer('docs/santiago-1844-fuentes.md'), ui = await leer('js/ui.js');
const fichas: [string, Ficha][] = Object.entries(FICHAS);

test('cada ficha coincide con la tabla de fuentes', () => {
  const rows = new Map([...doc.matchAll(/^\| `(\w+)` \| ([^|]+) \|/gm)].map(m => [m[1] ?? '', (m[2] ?? '').trim()]));
  expect([...rows.keys()].sort(), 'faltan o sobran fichas en la tabla').toEqual(Object.keys(FICHAS).sort());
  for (const [k, f] of fichas) {
    expect(rows.get(k), `etiqueta distinta: ${k}`).toBe(TAGS[f.tag]);
    for (const [texto, enlace] of f.src)
      expect(doc.includes(enlace ?? texto.replace(/, pp?\. .*/, '')), `fuente que no está en el archivo: ${k}, ${texto}`).toBe(true);
  }
  console.log(rows.size, 'fichas coinciden con las fuentes');
});

test('líneas cortas y sin comillas de cita', () => {
  for (const [k, e] of Object.entries(ESCENAS)) for (const [, t] of e)
    expect(t.length > 0 && t.length <= 140 && !/[«»]/.test(t), `línea inválida en ${k}: ${t}`).toBe(true);
});

// js/ui.js todavía es JavaScript: sus nombres se comparan aquí, en los dos sentidos.
test('la interfaz usa todo lo que existe, y nada que no exista', () => {
  for (const [k] of fichas) expect(ui.includes(`'${k}'`), `ficha que nunca aparece: ${k}`).toBe(true);
  for (const k of Object.keys(FRASES)) expect(ui.includes(`dice('${k}'`), `frase que nunca aparece: ${k}`).toBe(true);
  const ramales = new Set<string>(Object.values(ESCENAS).flat().flatMap(l => (l[3] ?? []).map(o => o[1])));
  for (const k of Object.keys(ESCENAS)) expect(ramales.has(k) || ui.includes(`escena('${k}'`), `escena que nunca aparece: ${k}`).toBe(true);
  const llamadas = { card: FICHAS, dice: FRASES, escena: ESCENAS };
  for (const [fn, lista] of Object.entries(llamadas)) {
    const usados = [...ui.matchAll(new RegExp(`\\b${fn}\\('(\\w+)'`, 'g'))].map(m => m[1] ?? '');
    expect(usados.length).toBeGreaterThan(0);
    for (const k of usados) expect(k in lista, `la interfaz pide algo que no existe: ${fn}('${k}')`).toBe(true);
  }
});
