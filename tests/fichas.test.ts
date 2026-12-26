// bun run test : las etiquetas del juego deben coincidir con la tabla de fuentes.
import { expect, test } from 'bun:test';

// Forma mínima de js/datos.js, que todavía es JavaScript.
type Opcion = readonly [texto: string, escena: string];
type Linea = readonly [voz: string, texto: string, mueve?: string | null, opciones?: readonly Opcion[]];
interface Datos {
  TAGS: Record<string, string>;
  FICHAS: Record<string, { tag: string; src: readonly (readonly [texto: string, enlace?: string])[] }>;
  REAL: Record<string, unknown>;
  VOCES: Record<string, { name: string; nota: string; real?: boolean }>;
  ESCENAS: Record<string, readonly Linea[]>;
  FRASES: Record<string, string>;
}
const leer = (f: string) => Bun.file(`${import.meta.dir}/../${f}`).text();
const w = {} as Datos;
new Function('window', await leer('js/datos.js'))(w);
const doc = await leer('docs/santiago-1844-fuentes.md'), ui = await leer('js/ui.js');

test('cada ficha coincide con la tabla de fuentes', () => {
  const rows = new Map([...doc.matchAll(/^\| `(\w+)` \| ([^|]+) \|/gm)].map(m => [m[1] ?? '', (m[2] ?? '').trim()]));
  expect(Object.keys(w.FICHAS).length).toBeGreaterThan(0);
  expect([...rows.keys()].sort(), 'faltan o sobran fichas en la tabla').toEqual(Object.keys(w.FICHAS).sort());
  for (const [k, f] of Object.entries(w.FICHAS)) {
    expect(w.TAGS[f.tag], `etiqueta distinta: ${k}`).toBe(rows.get(k));
    expect(f.src.length > 0 && f.src.every(a => doc.includes(a[1] || a[0].replace(/, pp?\. .*/, ''))), `fuente que no está en el archivo: ${k}`).toBe(true);
    expect(ui.includes(`'${k}'`), `ficha que nunca aparece: ${k}`).toBe(true);
  }
  for (const k of Object.keys(w.REAL)) expect(w.FICHAS[k], `comparación sin ficha: ${k}`).toBeDefined();
  console.log(rows.size, 'fichas coinciden con las fuentes');
});

test('toda voz declara qué es', () => {
  // Una figura real nunca habla sin la nota, ni en las frases sueltas.
  for (const v of Object.values(w.VOCES)) expect(v.nota, v.name).toBe(v.real ? 'Diálogo recreado' : 'Personaje inventado');
});

test('escenas y frases válidas y usadas', () => {
  for (const [k, e] of Object.entries(w.ESCENAS)) {
    const opcion = Object.values(w.ESCENAS).some(o => o.some(l => (l[3] ?? []).some(p => p[1] === k)));
    expect(opcion || ui.includes(`escena('${k}'`), `escena que nunca aparece: ${k}`).toBe(true);
    for (const [v, t, , ops] of e) {
      expect((ops ?? []).every(p => w.ESCENAS[p[1]]), `opción sin escena en ${k}`).toBe(true);
      expect(w.VOCES[v] && t.length <= 140 && !/[«»]/.test(t), `línea inválida en ${k}: ${t}`).toBe(true);
    }
  }
  for (const k of Object.keys(w.FRASES)) expect(ui.includes(`dice('${k}'`), `frase que nunca aparece: ${k}`).toBe(true);
});
