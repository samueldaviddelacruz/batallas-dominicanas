// pruebas/ladera.html todavía es JavaScript y usa estos dibujos desde window.
import { sprite, suelo } from './sprites';

Object.assign(window, { sprite, tile: suelo });
