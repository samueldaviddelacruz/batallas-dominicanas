// bun run build : genera los archivos de js/ que salen de src/. No los edites a mano.
export const SALIDAS = {
  'js/engine.js': 'src/navegador.ts',
  'js/datos.js': 'src/navegador-datos.ts',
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
if (import.meta.main) for (const s of salidas) await Bun.write(`${import.meta.dir}/${s}`, await construir(s));
