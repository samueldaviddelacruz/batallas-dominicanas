// Cada cuadro que pide el juego existe en su hoja y tiene dibujo del tamaño esperado.
import { expect, test } from 'bun:test';
import * as A from '../src/animar';
import { create, WAVES } from '../src/engine';
import type { Pos, Unit } from '../src/engine';

const HOJA = { and: 'andullero-1', tir: 'tirador-1', inf: 'infante-1', gren: 'granadero-1', cav: 'caballeria-1', art: 'canon-1' } as const;
const CELDA = { and: [84, 84], tir: [84, 84], inf: [84, 84], gren: [84, 84], cav: [85, 85], art: [176, 136] } as const;
const LADOS: Pos[] = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];

test('ningún cuadro se sale de su hoja', async () => {
  const s = create(), base = s.units.find(u => u.side === 'ht');
  if (!base) throw new Error('faltan haitianos');
  const todas: Unit[] = [...s.units, { ...base, type: 'gren' }];
  expect(Object.keys(WAVES).length).toBeGreaterThan(0);
  for (const u of todas) {
    const c = A.clase(u);
    for (const hoja of c === 'art' ? ['moviendo', 'moviendo-2'] : ['moviendo']) {
      const v = new DataView(await Bun.file(`${import.meta.dir}/../pruebas/arte/${HOJA[c]}/${hoja}.png`).arrayBuffer());
      const cols = v.getUint32(16) / CELDA[c][0], filas = v.getUint32(20) / CELDA[c][1];
      const cabe = (p: A.Pose): void => { expect(p.col).toBeWithin(0, cols); expect(p.fila).toBeWithin(0, filas); };
      for (const r of LADOS) {
        const clips = [A.ataque(u, r), A.ataque(u, r, true), A.herida(u, r), A.caida(u, r), A.victoria(), ...(c === 'art' ? [A.finCorto(u, r)] : [])];
        for (const k of clips) {
          expect(k.cols.length).toBe(k.ms.length); expect(k.toca).toBeWithin(0, k.cols.length);
          for (const col of k.cols) { cabe({ fila: k.fila, col }); const e = A.encima(u, { fila: k.fila, col }); if (e) cabe(e); }
        }
        for (let d = 0; d < 6; d += 0.1) { cabe(A.paso(u, r, d)); if (c === 'cav') cabe(A.paso(u, r, d, true)); }
      }
    }
  }
});
