# Art brief: paper, print and ink

Made on 2026-12-30 for the panels, buttons, speech bubbles and history cards. The worn edges are drawn by `pruebas/arte/papeles.py`, which writes them into `style.css` (run it with the path to `style.css`).

## What the sources say

| Point | Source | Strength |
|---|---|---|
| Handwritten copies of an independence manifesto circulated in 1844. Manuel Dolores Galván is named as the copyist | [Clío 116 (1960), pp. 54-107](https://catalogo.academiadominicanahistoria.org.do/opac-tmpl/files/ppcodice/CLIO-1960-116-054-107.pdf) | **Read only as search excerpts**, the file did not open. The excerpts disagree on how many copies there were and on which manifesto it was (16 January or another) |
| No book was printed in the country between 1820 and 1866 | [M. Serrata, Cervantes Virtual](https://cervantesvirtual.com/portales/editores_editoriales_iberoamericanos/edicion_en_republica_dominicana/) | One essay. It speaks of books, not loose sheets |
| Imbert signed a proclamation in Moca on 5 March 1844 | Clío 186, p. 123 of the PDF, citing Rodríguez Demorizi | Good. It does not say if it was handwritten or printed |

To read next: Emilio Rodríguez Demorizi, *La imprenta y los primeros periódicos de Santo Domingo*.

## Our own choices, no Dominican source

- Uneven, worn paper edges with a darker rim, ink-stamp labels, wax red on the main buttons, large first letter and double rules on the cards. They follow the general look of letters and printed sheets of the time.
- No scrolls: letters and orders were on flat or folded sheets.
- The history cards look printed, but they are ours. They must never look like a real document of 1844.
- Lettering: everyday writing was cursive, but real cursive is hard to read on a phone. Middle ground: [Charm](https://fonts.google.com/specimen/Charm), a pen-like font with separate letters (files and open license in `letras/`), for all the text. We first kept rules and history texts in plain type, but the mix looked wrong. Only the strength numbers on the map stay plain, because they are tiny, and the ink stamps use a printed letter.

## Button icons

Added on 2026-12-30: `pruebas/arte/iconos-1/`, assembled by `hacer.py`. The magnifying glass, map, papers and bugle come from PixelLab (create_image_pixen, 32 x 32). The plus and minus signs, the red bar and the two small boards are drawn by the script.
