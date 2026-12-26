// Entrada para el navegador: js/ui.js usa las reglas como window.Engine.
import * as Engine from './engine';

declare global {
  interface Window { Engine: typeof Engine }
}
window.Engine = Engine;
