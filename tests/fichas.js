// node tests/fichas.js : las etiquetas del juego deben coincidir con la tabla de fuentes.
const fs = require('fs'), path = require('path'), assert = require('assert');
const root = path.join(__dirname, '..'), w = {};
new Function('window', fs.readFileSync(path.join(root, 'js/datos.js'), 'utf8'))(w);
const doc = fs.readFileSync(path.join(root, 'docs/santiago-1844-fuentes.md'), 'utf8');
const ui = fs.readFileSync(path.join(root, 'js/ui.js'), 'utf8');
const rows = Object.fromEntries([...doc.matchAll(/^\| `(\w+)` \| ([^|]+) \|/gm)].map(m => [m[1], m[2].trim()]));
assert.deepEqual(Object.keys(rows).sort(), Object.keys(w.FICHAS).sort(), 'faltan o sobran fichas en la tabla');
for (const [k, f] of Object.entries(w.FICHAS)) {
  assert.equal(w.TAGS[f.tag], rows[k], `etiqueta distinta: ${k}`);
  assert(f.src.length && f.src.every(a => a && doc.includes(a[1] || a[0].replace(/, pp?\. .*/, ''))), `fuente que no está en el archivo: ${k}`);
  assert(ui.includes(`'${k}'`), `ficha que nunca aparece: ${k}`);
}
for (const k of Object.keys(w.REAL)) assert(w.FICHAS[k], `comparación sin ficha: ${k}`);
console.log(Object.keys(rows).length, 'fichas coinciden con las fuentes');
