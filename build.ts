// bun run build : genera js/engine.js a partir de src/. No edites js/engine.js a mano.
const SALIDA = `${import.meta.dir}/js/engine.js`;

export async function construir(): Promise<string> {
  const r = await Bun.build({
    entrypoints: [`${import.meta.dir}/src/navegador.ts`],
    target: 'browser',
    format: 'iife',
    banner: '/* Generado desde src/ con `bun run build`. No lo edites a mano. */',
  });
  const [js] = r.outputs;
  if (!js) throw new Error('la construcción no produjo ningún archivo');
  return js.text();
}

if (import.meta.main) await Bun.write(SALIDA, await construir());
