# Batallas de la historia dominicana: prototipo

Táctica por turnos en el navegador. Primer escenario: Santiago, 30 de marzo de 1844.

- **Jugar:** abre `index.html`. No hay que instalar nada.
- **Desarrollo:** necesita [bun](https://bun.com) 1.5 o más nuevo; la primera vez, `bun install`
- **Pruebas:** `bun run test` revisa los tipos, las reglas y el equilibrio, y las etiquetas históricas
- **Después de cambiar `src/`:** `bun run build` genera los archivos de `js/`; no se editan a mano
- **Publicación:** cada push a `main` se publica solo si las pruebas pasan
- **Reglas:** `src/engine.ts` (TypeScript, sin interfaz) · **Fichas y relato:** `src/datos.ts` · **Interfaz:** `src/ui.ts` · **Dibujos:** `src/sprites.ts`
- **Mapa de batallas:** datos en `src/misiones.ts`, pantalla en `src/mapa.ts`, fuentes en `docs/mapa.md`, dibujo en `pruebas/arte/mapa-1/hacer.py`
- **Diseño:** `GDD.md` (en inglés)
- **Historia:** `docs/santiago-1844-fuentes.md`. Ninguna ficha entra al juego sin estar ahí, con su estado.
