import { expect, test } from 'bun:test';
import { enPantalla } from '../src/portada';

test('la imagen de la portada llena la pantalla, apoyada abajo y centrada', () => {
  const img = { width: 640, height: 400 }, toda = { x: 0, y: 0, w: 640, h: 400 };
  expect(enPantalla(toda, img, { width: 1280, height: 800 })).toEqual({ x: 0, y: 0, w: 1280, h: 800 });
  expect(enPantalla(toda, img, { width: 1280, height: 400 })).toEqual({ x: 0, y: -400, w: 1280, h: 800 }); // sobra cielo
  expect(enPantalla(toda, img, { width: 640, height: 800 })).toEqual({ x: -320, y: 0, w: 1280, h: 800 }); // sobran los lados
});
test('las dos vistas de la portada existen y miden lo que espera el juego', async () => {
  for (const [n, w, h] of [['ancha', 640, 400], ['alta', 360, 640]] as const) {
    const b = new DataView(await Bun.file(`${import.meta.dir}/../pruebas/arte/portada-1/${n}.png`).arrayBuffer());
    expect([b.getUint32(16), b.getUint32(20)]).toEqual([w, h]); // el tamaño va al principio de todo PNG
  }
});
