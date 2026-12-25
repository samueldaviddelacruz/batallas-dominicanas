/* Fichas históricas. Cada afirmación debe estar en docs/santiago-1844-fuentes.md */
(function () {
  const WP = ['Wikipedia: Battle of Santiago', 'https://en.wikipedia.org/wiki/Battle_of_Santiago_(1844)'];
  const EC = ['El Caribe (2026)', 'https://www.elcaribe.com.do/gente/cultura/zona-retro/santiago-en-armas-la-gesta-que-sostuvo-la-independencia-dominicana/'];
  const DL = ['Diario Libre (2019)', 'https://www.diariolibre.com/actualidad/la-batalla-del-30-de-marzo-triunfo-que-afianzo-la-independencia-LD12448074'];
  const LC = ['Diario Libre (2009)', 'https://www.diariolibre.com/opinion/lecturas/la-cada-de-hrard-GBDL187809'];
  const AC = ['Acento (2026)', 'https://acento.com.do/actualidad/conocias-esto-sobre-la-batalla-del-30-de-marzo-9650217.html'];
  window.FICHAS = {
    izquierda: { tag: 'doc', title: 'El primer golpe, por la izquierda', text: 'El combate empezó hacia el mediodía por el flanco izquierdo dominicano, defendido desde el fuerte Libertad. El comandante Achille Michel llevó parte de las fuerzas del centro para reforzarlo.', src: [DL, WP] },
    metralla: { tag: 'doc', title: 'Metralla contra columnas cerradas', text: 'La infantería haitiana avanzó en formación cerrada. De cerca, los cañones dominicanos dispararon metralla contra esa masa de hombres. El parte de Imbert le atribuye buena parte de las bajas haitianas.', src: [EC, WP] },
    andulleros: { tag: 'deb', title: 'La carga de los andulleros', text: 'Fernando Valerio y la gente de Sabana Iglesia defendían el cementerio viejo. El Caribe cuenta que rechazaron con lanzas a la derecha haitiana. La imagen más popular es la carga a machete, y otras fuentes sitúan allí a Valerio sin describir la carga.', src: [EC, WP] },
    rio: { tag: 'deb', title: 'El Yaque crecido', text: 'Según Alejandro Llenas, citado por El Caribe, muchos soldados haitianos se ahogaron al intentar cruzar el Yaque crecido, atropellados por su propia caballería. Solo encontramos este dato en una fuente.', src: [EC] },
    derecha: { tag: 'doc', title: 'El ataque por la derecha', text: 'La segunda columna haitiana atacó el flanco derecho. Allí la artillería dominicana hizo su mayor daño. Diario Libre habla de cinco ataques en total sobre los dos flancos.', src: [WP, DL] },
    fuerza: { tag: 'deb', title: '¿Cuántos eran?', text: 'Se suele decir que Pierrot traía 10,000 hombres. Las estimaciones van de 8,000 a 15,000, y quizá solo unos 4,000 llegaron a combatir. Tampoco se sabe con certeza cuántos dominicanos había: una carta de 1881 dice que los haitianos eran cuatro por cada uno.', src: [WP] },
    tregua: { tag: 'doc', title: 'Pierrot pide tregua', text: 'Tras unas cinco horas de combate, los haitianos pidieron una tregua para recoger a sus muertos y heridos. Después se retiraron hacia Haití.', src: [DL, LC] },
    hoja: { tag: 'tra', title: 'La hoja falsa', text: 'Se cuenta que, durante la tregua, los dominicanos mostraron a Pierrot una hoja falsa: decía que el presidente Hérard había caído en Azua. Era mentira, pero Pierrot levantó el campo esa noche. El artículo que lo cuenta no cita su fuente.', src: [LC] },
    bajas: { tag: 'deb', title: '¿Ni un solo dominicano?', text: 'El parte de Imbert habla de no menos de 600 muertos haitianos y ninguna baja dominicana. Es el informe del bando vencedor. No encontramos un recuento haitiano para compararlo.', src: [EC, DL] },
    herard: { tag: 'doc', title: 'La derrota llegó hasta Puerto Príncipe', text: 'Al volver al norte de Haití, Pierrot y sus oficiales se rebelaron contra el presidente Hérard, a quien culparon del fracaso. El 3 de mayo de 1844 Hérard había caído.', src: [LC] },
    juana: { tag: 'tra', title: 'Juana Saltitopa, «La Coronela»', text: 'La tradición recuerda a Juana Saltitopa entre quienes participaron en la defensa de Santiago. La fuente que leímos lo afirma sin citar documentos.', src: [AC] },
  };
  window.TAGS = { doc: 'Documentado', deb: 'En debate', tra: 'Tradición' };
})();
