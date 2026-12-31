# The Dominican flag in March 1844

Researched on 2026-12-31, for the title screen and later battles.

**Use for 1844 battles before November: two horizontal bands, blue above and red below, with a white cross to the edges.** Not today's alternating blocks.

## What the sources say

| Point | Source | How good |
|---|---|---|
| "Two horizontal bands, blue and red", cut by a white cross | French consul (Saint-Denys) to minister Guizot, quoted by Orlando Inoa, *Biografía de Juan Pablo Duarte*, in [Diario Libre](https://www.diariolibre.com/especiales/la-bandera-dominicana-sueno-acariciado-por-juan-pablo-duarte-EY9111024). A [2013 blog](https://desdelavegardubsolis.blogspot.com/2013/04/historia-de-la-bandera-nacional.html) dates the letter 7 July 1844 | Best evidence: he was there. We read it second hand, and the date comes from one blog |
| In May 1844 two Dominican corsairs flew the Haitian flag crossed by a white cross | Céligny Ardouin, in Madiou, *Histoire d'Haïti*, quoted by Inoa in the same article | Good: independent, from the other side. Second hand |
| There were two versions: first the Haitian one with a white cross, later the one with opposed colors | Several historians, among them Rodríguez Demorizi, according to Estrella Gómez, [Clío 204 (2022)](https://catalogo.academiadominicanahistoria.org.do/opac-tmpl/files/clio/Clio-2022-204-131-160.pdf), p. 135 | Good. He says the change came "some years later", not in 1844 |
| Constitution of 6 November 1844, art. 194: blue and "rosado" in "cuarteles esquinados", white cross half as wide as a color, touching the four edges; the war flag adds the arms | Text in Clío 204, p. 136 | Good. "Rosado" became "rojo" in 1854 |
| First flag in the Cibao: La Vega, 4 March 1844, sewn by the Villa del Orbe sisters | Diario Libre; [Mi País](https://mipais.jmarcano.com/dominicana/simbolos/bandera/) | Repeated often; no document cited |

## The coat of arms

- First described in art. 195 of the Constitution of 6 November 1844: a cross, the open Gospels, a trophy of arms and "el emblema de la libertad", with the ribbon "Dios, Patria y Libertad. República Dominicana". No shield shape (Clío 204, p. 137).
- The shield shape comes from banknotes printed in 1848; there were more than thirty versions before it was regulated (pp. 136 and following).
- Santana's official letterhead had arms close to Haiti's; the article does not date it in what we read. So a March flag has the cross only, and from November the war flag also carries the arms.

## Disputed

- **When the blocks began to alternate.** Most articles say November 1844. The text says "esquinados"; "alternados" first appears in 1908 (Clío 204, p. 146). Mi País cites an alternating drawing of 1849 by the British consul Schomburgk.
- **The Trinitarian oath** of 1838 speaks of "cuartos encarnados i azules" (Clío 204, pp. 134-135, from Félix María Ruiz's later account). Some may read it as alternating from the start.
- **Origin.** A Haitian flag with a cross added (Inoa, Rufino Martínez), or Duarte's own design. They can both be true: the design may be his and the first cloth Haitian.

## Not found

- Any source for a flag over the forts of Santiago on 30 March 1844. La Vega, close by, had one since 4 March, so it is likely, not documented.
- A surviving flag from 1844, its exact blue and red, or the proportions before November. We use the cross width of the November text and a 2:3 cloth.

None of the ten PDFs we had describes it. One, *Marina de guerra dominicana*, is scanned without text and was not searched.

## Pending

- Read the consul's letter in a published edition, and Rodríguez Demorizi on the flag.
- Players may think the flag is a mistake: the card "¿Por qué la bandera es distinta?" opens by tapping it on the title screen.
- Later battles (1845 on) need their own check.

## The title screen's drawing

`pruebas/arte/portada-1/`: PixelLab, `create_image_pixen` for both landscapes, then `edit_image` to turn the stone wall into packed earth held by sticks, like the forts in the battle (`arte-edificios.md`), and `edit_image_pixen` for the floor. `hacer.py` joins the pieces from `original/`. The flag is drawn in code (`src/portada.ts`). The mountains, the river's course and the cannon's place are invented.
