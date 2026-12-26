// Entrada para el navegador: js/ui.js lee las fichas y el relato desde window.
import * as datos from './datos';

declare global {
  interface Window {
    FICHAS: typeof datos.FICHAS;
    REAL: typeof datos.REAL;
    VOCES: typeof datos.VOCES;
    ESCENAS: typeof datos.ESCENAS;
    FRASES: typeof datos.FRASES;
    TAGS: typeof datos.TAGS;
  }
}
Object.assign(window, datos);
