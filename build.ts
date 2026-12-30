// bun run build : genera los archivos de js/ que salen de src/ (no los edites a mano) y pone sus huellas en index.html.
export const SALIDAS = {
  'js/juego.js': 'src/ui.ts',
  'js/sprites.js': 'src/navegador-sprites.ts',
} as const;

export async function construir(salida: keyof typeof SALIDAS): Promise<string> {
  const r = await Bun.build({
    entrypoints: [`${import.meta.dir}/${SALIDAS[salida]}`],
    target: 'browser',
    format: 'iife',
    banner: '/* Generado desde src/ con `bun run build`. No lo edites a mano. */',
  });
  const [js] = r.outputs;
  if (!js) throw new Error(`la construcción no produjo ${salida}`);
  return js.text();
}

export const salidas = Object.keys(SALIDAS) as (keyof typeof SALIDAS)[];

/** index.html con la huella de cada archivo en su dirección: si uno cambia, el navegador no usa la copia vieja que tenía guardada. */
export async function pagina(): Promise<string> {
  let html = await Bun.file(`${import.meta.dir}/index.html`).text();
  for (const f of ['style.css', 'js/juego.js']) {
    const huella = Bun.hash(await Bun.file(`${import.meta.dir}/${f}`).text()).toString(36).slice(0, 8);
    const partes = html.split(new RegExp(`"${f.replace('.', '\\.')}(?:\\?v=\\w+)?"`));
    if (partes.length !== 2) throw new Error(`index.html debe usar ${f} una vez`);
    html = partes.join(`"${f}?v=${huella}"`);
  }
  return html;
}

if (import.meta.main) {
  for (const s of salidas) await Bun.write(`${import.meta.dir}/${s}`, await construir(s));
  await Bun.write(`${import.meta.dir}/index.html`, await pagina());
}
