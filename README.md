# Batallas de la historia dominicana: prototipo

Táctica por turnos en el navegador. Primer escenario: Santiago, 30 de marzo de 1844.

- **Jugar:** abre `index.html`. No hay que instalar nada.
- **Pruebas:** `node tests/sim.js` (reglas y equilibrio) · `node tests/fichas.js` (etiquetas históricas)
- **Reglas:** `js/engine.js` (sin interfaz) · **Fichas:** `js/datos.js` · **Interfaz:** `js/ui.js`
- **Diseño:** `GDD.md` (en inglés)
- **Historia:** `docs/santiago-1844-fuentes.md`. Ninguna ficha entra al juego sin estar ahí, con su estado.
