/* Fichas históricas y relato. La etiqueta de una ficha es la de su afirmación más débil.
   Debe coincidir con la tabla de docs/santiago-1844-fuentes.md (lo comprueba tests/fichas.test.ts).
   Los tipos impiden nombrar una ficha, voz, escena o movimiento que no existe. */
export const TAGS = { doc: 'Documentado', una: 'Una sola fuente', deb: 'En debate', tra: 'Tradición' } as const;
export type Tag = keyof typeof TAGS;

/** Con enlace, o solo el texto si es un documento consultado en PDF. */
export type Fuente = readonly [texto: string, enlace?: `https://${string}`];
export interface Ficha {
  readonly tag: Tag;
  readonly title: string;
  readonly text: string;
  /** Ninguna ficha puede quedarse sin fuente. */
  readonly src: readonly [Fuente, ...Fuente[]];
}

const WP: Fuente = ['Wikipedia: Battle of Santiago', 'https://en.wikipedia.org/wiki/Battle_of_Santiago_(1844)'];
const EC: Fuente = ['El Caribe (2026)', 'https://www.elcaribe.com.do/gente/cultura/zona-retro/santiago-en-armas-la-gesta-que-sostuvo-la-independencia-dominicana/'];
const DL: Fuente = ['Diario Libre (2019)', 'https://www.diariolibre.com/actualidad/la-batalla-del-30-de-marzo-triunfo-que-afianzo-la-independencia-LD12448074'];
const LC: Fuente = ['Diario Libre (2009)', 'https://www.diariolibre.com/opinion/lecturas/la-cada-de-hrard-GBDL187809'];
const AC: Fuente = ['Acento (2026)', 'https://acento.com.do/actualidad/conocias-esto-sobre-la-batalla-del-30-de-marzo-9650217.html'];
// Sin enlace: documentos consultados en PDF. Cada texto debe aparecer en el archivo de fuentes.
const BE = (p: string): Fuente => ['Beras, Clío 118-119 (1962), ' + p];
const CA: Fuente = ['Cassá, Historia de la República Dominicana (2009), p. 124'];
const DO: Fuente = ['Diario Libre (2017)', 'https://www.diariolibre.com/especiales/la-dominacion-haitiana-sacudio-a-la-poblacion-de-la-epoca-DX6154713'];
const WO: Fuente = ['Wikipedia: Ocupación haitiana', 'https://es.wikipedia.org/wiki/Ocupaci%C3%B3n_haitiana_de_Santo_Domingo'];
const BA: Fuente = ['Diario Libre (2018)', 'https://www.diariolibre.com/especiales/la-bandera-dominicana-sueno-acariciado-por-juan-pablo-duarte-EY9111024'];
const ES: Fuente = ['Estrella Gómez, Clío 204 (2022), pp. 134-146', 'https://catalogo.academiadominicanahistoria.org.do/opac-tmpl/files/clio/Clio-2022-204-131-160.pdf'];
export const FICHAS = {
  bandera: { tag: 'deb', title: '¿Por qué la bandera es distinta?', text: 'En 1844, el cónsul francés describió la bandera dominicana con dos bandas horizontales, azul y roja, cortadas por una cruz blanca. Varios historiadores dicen que esa fue la primera versión, y que los colores se alternaron después. No hay acuerdo sobre la fecha: muchos la ponen en la Constitución de noviembre de 1844, y otros, años más tarde. No lleva escudo: en lo que leímos, las armas de la República se describen por primera vez en esa Constitución. No encontramos ningún documento que diga si había una bandera en los fuertes de Santiago.', src: [BA, ES] },
  ocupacion: { tag: 'doc', title: '22 años de ocupación haitiana', text: 'El presidente haitiano Jean-Pierre Boyer entró en Santo Domingo el 9 de febrero de 1822. Su gobierno abolió la esclavitud, y al principio tuvo apoyo entre la gente común. También despojó de tierras y bienes a propietarios y a la Iglesia, y la universidad cerró. La ocupación terminó con la independencia, el 27 de febrero de 1844.', src: [DO, WO] },
  izquierda: { tag: 'doc', title: 'El primer golpe, por la izquierda', text: 'Según el parte de Imbert, el combate empezó a las doce. La primera columna haitiana, con la caballería delante, fue hacia la izquierda, el punto más débil de la defensa. El comandante Achille Michel corrió a reforzarla con la mitad de los hombres del centro.', src: [BE('p. 55'), WP] },
  metralla: { tag: 'doc', title: 'Metralla contra columnas cerradas', text: 'Los artilleros dejaron avanzar de frente a la columna cerrada y dispararon metralla contra ella. El parte de Imbert dice que el cañón de la derecha abrió en el centro «un claro espantoso». Para el historiador Elpidio Beras, la metralla decidió la batalla.', src: [BE('pp. 56 y 63'), EC] },
  andulleros: { tag: 'deb', title: 'La carga de los andulleros', text: 'Imbert cuenta que en el primer choque hubo haitianos muertos «por nuestras lanzas y machetes», pero en lo que leímos de su parte no nombra a Valerio. Alejandro Llenas sí lo pone al frente. Beras une los relatos: la carga existió y abrió el combate, pero no lo decidió. El historiador García no la menciona.', src: [BE('pp. 56-63'), EC] },
  caballeria: { tag: 'doc', title: 'La caballería huye', text: 'Cuando los cañones dominicanos abrieron fuego, la caballería haitiana huyó. El parte de Imbert dice que «no apareció más en toda la acción».', src: [BE('p. 56'), EC] },
  rio: { tag: 'una', title: 'El Yaque crecido', text: 'Según Alejandro Llenas, muchos soldados haitianos se ahogaron al vadear el Yaque, que estaba crecido, atropellados por su propia caballería. Los demás autores que leímos toman el dato de él.', src: [BE('p. 62'), EC] },
  derecha: { tag: 'doc', title: 'Todos contra la derecha', text: 'Tras fracasar por la izquierda, la primera columna se juntó con la otra y atacaron la derecha, donde estaba el fuerte Dios. Imbert cuenta que se presentaron varias veces en buen orden, y que una docena llegó a morir al pie de la batería.', src: [BE('p. 56'), WP] },
  fuerza: { tag: 'deb', title: '¿Cuántos eran?', text: 'Las estimaciones del ejército de Pierrot van de 8,000 a 15,000 hombres. Imbert vio dos columnas de cerca de 2,000 cada una. De los dominicanos no hay cifra segura: el artillero José María López calculó que los haitianos eran cuatro por cada uno.', src: [BE('pp. 55 y 66'), WP] },
  tregua: { tag: 'doc', title: 'Pierrot pide tregua', text: 'A las cinco de la tarde cesaron los ataques. Los haitianos mandaron un parlamentario, y el dominicano salió a su encuentro en medio de la sabana, a igual distancia de los dos ejércitos. Después Pierrot se retiró hacia Haití.', src: [BE('p. 56'), DL, LC] },
  hoja: { tag: 'tra', title: 'La hoja falsa', text: 'Se cuenta que, durante la tregua, los dominicanos mostraron a Pierrot una hoja falsa: decía que el presidente Hérard estaba entre los oficiales heridos o muertos en Azua. Pierrot levantó el campo esa misma noche. El artículo que lo cuenta no cita su fuente.', src: [LC] },
  bajas: { tag: 'deb', title: '¿Ni un solo dominicano?', text: 'Imbert informó de no menos de 600 muertos haitianos y ninguna baja propia. El cónsul francés habló de 715 muertos haitianos y un dominicano. Una carta desde Cabo Haitiano calculó las pérdidas haitianas en 200. Los dominicanos peleaban tras trincheras y, según un autor, los haitianos no pudieron usar sus cañones.', src: [BE('pp. 63-65')] },
  herard: { tag: 'doc', title: 'La derrota llegó hasta Puerto Príncipe', text: 'Después de la derrota, Pierrot desconoció la autoridad del presidente Hérard, que fue derrocado y sustituido por el general Guerrier. Según el historiador Roberto Cassá, la crisis en Haití ayudó a consolidar la independencia dominicana.', src: [CA, LC, EC] },
  juana: { tag: 'tra', title: 'Juana Saltitopa, «La Coronela»', text: 'La tradición recuerda a Juana Saltitopa entre quienes participaron en la defensa de Santiago. La fuente que leímos lo afirma sin citar documentos.', src: [AC] },
} satisfies Record<string, Ficha>;
export type FichaId = keyof typeof FICHAS;

// Comparación final. Cada línea resume su ficha y hereda su etiqueta: no puede afirmar nada que la ficha no diga.
export const REAL = {
  tregua: { title: 'El final', text: 'Los ataques cesaron a las cinco y Pierrot se retiró hacia Haití.' },
  bajas: { title: 'Las bajas', text: 'Imbert informó de no menos de 600 muertos haitianos y ningún dominicano. Otras fuentes dan cifras distintas.' },
  metralla: { title: 'La metralla', text: 'Abrió «un claro espantoso» en la columna haitiana. Para Beras, decidió la batalla.' },
  caballeria: { title: 'La caballería', text: 'Huyó cuando los cañones abrieron fuego y no volvió a aparecer.' },
  andulleros: { title: 'Los andulleros', text: 'Según Beras, su carga abrió el combate, pero no lo decidió.' },
} satisfies Partial<Record<FichaId, { readonly title: string; readonly text: string }>>;

/* Relato. Toño es inventado y es quien opina. Las figuras reales solo hablan en escenas, con la nota de que
   sus palabras son recreadas. Nada de esto es cita: las citas van en las fichas, con su fuente. */
/** Una figura real siempre lleva la nota de que sus palabras son recreadas. */
export type Voz =
  | { readonly name: string; readonly nota: 'Personaje inventado'; readonly real?: never }
  | { readonly name: string; readonly nota: 'Diálogo recreado'; readonly real: true };
export const VOCES = {
  viejo: { name: 'Toño, muchos años después', nota: 'Personaje inventado' },
  tono: { name: 'Toño, ayudante de artillero', nota: 'Personaje inventado' },
  lopez: { name: 'José María López, artillero', nota: 'Diálogo recreado', real: true },
  imbert: { name: 'José María Imbert, al mando', nota: 'Diálogo recreado', real: true },
  enviado: { name: 'Parlamentario haitiano', nota: 'Diálogo recreado', real: true },
} satisfies Record<string, Voz>;
export type VozId = keyof typeof VOCES;

/** Las escenas que abre el juego y las que solo se alcanzan al elegir una opción. */
export type EscenaInicial = 'inicio' | 'giro' | 'tregua';
export type Ramal = 'hoja' | 'sinhoja';
/** Movimientos en el mapa; los anima la interfaz. */
export type Movimiento = 'columnas' | 'corre' | 'retirada' | 'enviado' | 'encuentro' | 'regreso' | 'marcha';
export type Opcion = readonly [texto: string, lleva: Ramal];
/** Una línea mueve algo en el mapa o pide elegir, no las dos cosas. */
export type Linea =
  | readonly [voz: VozId, texto: string, mueve?: Movimiento]
  | readonly [voz: VozId, texto: string, mueve: null, opciones: readonly [Opcion, ...Opcion[]]];
export const ESCENAS: Readonly<Record<EscenaInicial | Ramal, readonly Linea[]>> = {
  inicio: [
    ['viejo', 'Haití mandó en esta tierra 22 años. Yo nací en ese tiempo. Nuestra República tenía apenas un mes, y ya venían a quitárnosla.'],
    ['viejo', 'Llegaron por el oeste, en columnas, con el general Pierrot al frente. Yo nunca había visto tanta gente junta.', 'columnas'],
    ['imbert', 'Detrás de esta línea está Santiago. De aquí no pasan.'],
    ['tono', '¡Aquí está la pólvora! ¿Disparamos ya?', 'corre'],
    ['lopez', 'Todavía no. Déjalos venir. De cerca, la metralla no perdona.'],
  ],
  giro: [
    ['tono', 'Ya no empujan por el lado del río. ¿Se van?'],
    ['lopez', 'No. Se están juntando. Mira a nuestra derecha, lejos del río.', 'columnas'],
    ['viejo', 'Entonces lo entendí: ahora venían todos contra nosotros.'],
  ],
  tregua: [
    ['viejo', 'De pronto dejaron de atacar. Tardé un rato en creerlo.', 'retirada'],
    ['tono', 'Viene un hombre solo. ¡No disparen!', 'enviado'],
    ['enviado', 'El general Pierrot pide una tregua.', 'encuentro'],
    ['viejo', 'Se cuenta que los nuestros llevaban una hoja falsa: Hérard, el presidente de Haití, muerto o herido en Azua. ¿Qué harías tú?', null, [['Mostrar la hoja', 'hoja'], ['No mostrarla', 'sinhoja']]],
  ],
  hoja: [
    ['enviado', '¿El presidente Hérard? El general tiene que ver esto ahora mismo.', 'regreso'],
    ['viejo', 'El parte de Imbert dice que no murió ninguno de los nuestros. Yo solo sé lo que vi.', 'marcha'],
  ],
  sinhoja: [
    ['viejo', 'El hombre volvió con los suyos, y todos se fueron hacia Haití.', 'regreso'],
    ['viejo', 'El parte de Imbert dice que no murió ninguno de los nuestros. Yo solo sé lo que vi.', 'marcha'],
  ],
};

// Frases sueltas de Toño durante la batalla. No detienen el juego y salen una sola vez; «cerca», una por batalla.
export const FRASES = {
  huida: '¡Los caballos se van! ¡Miren cómo corren!',
  cerca: '¡Ya están cerca! ¡Ahora sí, metralla!',
  metralla: 'Se abrió un hueco en la columna… y siguen avanzando.',
  carga: '¡Ahí va la gente de Sabana Iglesia, a machete limpio!',
  fuerte: '¡Nos tomaron un fuerte! ¡Hay que sacarlos de ahí!',
  canon: '¡Perdimos el cañón! ¡Denme un machete!',
  final: '¡No aflojen ahora! ¡Aguanten!',
} satisfies Record<string, string>;
export type FraseId = keyof typeof FRASES;
