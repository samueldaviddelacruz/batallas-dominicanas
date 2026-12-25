/* Fichas históricas. La etiqueta es la de su afirmación más débil.
   Debe coincidir con la tabla de docs/santiago-1844-fuentes.md (lo comprueba tests/fichas.js). */
(function () {
  const WP = ['Wikipedia: Battle of Santiago', 'https://en.wikipedia.org/wiki/Battle_of_Santiago_(1844)'];
  const EC = ['El Caribe (2026)', 'https://www.elcaribe.com.do/gente/cultura/zona-retro/santiago-en-armas-la-gesta-que-sostuvo-la-independencia-dominicana/'];
  const DL = ['Diario Libre (2019)', 'https://www.diariolibre.com/actualidad/la-batalla-del-30-de-marzo-triunfo-que-afianzo-la-independencia-LD12448074'];
  const LC = ['Diario Libre (2009)', 'https://www.diariolibre.com/opinion/lecturas/la-cada-de-hrard-GBDL187809'];
  const AC = ['Acento (2026)', 'https://acento.com.do/actualidad/conocias-esto-sobre-la-batalla-del-30-de-marzo-9650217.html'];
  const DO = ['Diario Libre (2017)', 'https://www.diariolibre.com/especiales/la-dominacion-haitiana-sacudio-a-la-poblacion-de-la-epoca-DX6154713'];
  const WO = ['Wikipedia: Ocupación haitiana', 'https://es.wikipedia.org/wiki/Ocupaci%C3%B3n_haitiana_de_Santo_Domingo'];
  const ED = ['El Día (2016)', 'https://eldia.com.do/la-batalla-del-30-de-marzo-una-victoria-que-conjuro-la-amenaza-haitiana/'];
  window.FICHAS = {
    ocupacion: { tag: 'doc', title: '22 años de ocupación haitiana', text: 'El presidente haitiano Jean-Pierre Boyer entró en Santo Domingo el 9 de febrero de 1822. Su gobierno abolió la esclavitud, y al principio tuvo apoyo entre la gente común. También despojó de tierras y bienes a propietarios y a la Iglesia, y la universidad cerró. La ocupación terminó con la independencia, el 27 de febrero de 1844.', src: [DO, WO] },
    izquierda: { tag: 'una', title: 'El primer golpe, por la izquierda', text: 'El combate empezó por el flanco izquierdo dominicano. Diario Libre lo sitúa hacia el mediodía, en el fuerte Libertad. Según Wikipedia, el comandante Achille Michel llevó allí parte de las fuerzas del centro.', src: [DL, WP] },
    metralla: { tag: 'doc', title: 'Metralla contra columnas cerradas', text: 'La infantería haitiana avanzó en formación cerrada y los cañones dominicanos dispararon metralla contra esa masa de hombres. El parte de Imbert, citado por El Caribe, dice que la artillería causó muchas bajas.', src: [EC, WP] },
    andulleros: { tag: 'deb', title: 'La carga de los andulleros', text: 'Fernando Valerio y la gente de Sabana Iglesia defendían el cementerio viejo. El Caribe cuenta que rechazaron con lanzas a la derecha haitiana. La imagen más popular es la carga a machete, y otras fuentes sitúan allí a Valerio sin describir la carga.', src: [EC, WP] },
    rio: { tag: 'una', title: 'El Yaque crecido', text: 'Según Alejandro Llenas, citado por El Caribe, muchos soldados haitianos se ahogaron al intentar cruzar el Yaque crecido, atropellados por su propia caballería.', src: [EC] },
    derecha: { tag: 'doc', title: 'El ataque por la derecha', text: 'Los haitianos también atacaron en columna el flanco derecho. Allí la artillería dominicana causó muchas bajas, sobre todo en la cabeza de la columna.', src: [EC, WP] },
    fuerza: { tag: 'deb', title: '¿Cuántos eran?', text: 'Se suele decir que Pierrot traía 10,000 hombres. Las estimaciones van de 8,000 a 15,000, y quizá solo unos 4,000 llegaron a combatir. Tampoco se sabe con certeza cuántos dominicanos había: una carta de 1881 dice que los haitianos eran cuatro por cada uno.', src: [WP] },
    tregua: { tag: 'deb', title: 'Pierrot pide tregua', text: 'Los haitianos pidieron una tregua para recoger a sus muertos y heridos, y después se retiraron hacia Haití. No está claro cuánto duró el combate: Diario Libre habla de unas cinco horas y El Día, de dos. El juego usa cinco.', src: [DL, LC, ED] },
    hoja: { tag: 'tra', title: 'La hoja falsa', text: 'Se cuenta que, durante la tregua, los dominicanos mostraron a Pierrot una hoja falsa: decía que el presidente Hérard estaba entre los oficiales heridos o muertos en Azua. Pierrot levantó el campo esa misma noche. El artículo que lo cuenta no cita su fuente.', src: [LC] },
    bajas: { tag: 'deb', title: '¿Ni un solo dominicano?', text: 'El parte de Imbert habla de no menos de 600 muertos haitianos y ningún dominicano muerto ni herido. Es el informe del bando vencedor. Wikipedia anota un herido. No encontramos un recuento haitiano para compararlo.', src: [EC, DL, WP] },
    herard: { tag: 'una', title: 'La derrota llegó hasta Puerto Príncipe', text: 'Según Diario Libre, Pierrot volvió al norte de Haití y se rebeló con sus oficiales contra el presidente Hérard, a quien culpaban de la derrota. Hérard fue derrocado el 3 de mayo de 1844. El Caribe también cuenta su caída, pero destaca el papel del general Guerrier.', src: [LC, EC] },
    juana: { tag: 'tra', title: 'Juana Saltitopa, «La Coronela»', text: 'La tradición recuerda a Juana Saltitopa entre quienes participaron en la defensa de Santiago. La fuente que leímos lo afirma sin citar documentos.', src: [AC] },
  };
  window.TAGS = { doc: 'Documentado', una: 'Una sola fuente', deb: 'En debate', tra: 'Tradición' };
})();
