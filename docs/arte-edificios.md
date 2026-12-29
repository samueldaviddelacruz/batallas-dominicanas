# Art notes: Santiago's buildings

Look approved by the creator on 2026-12-29. Used in the diagonal view of `pruebas/ladera.html`; the real game does not use it yet. For the forts, the city and the old cemetery of the Santiago battle.

## What the sources say

| Point | Source | How good |
|---|---|---|
| The earthquake of 7 May 1842 destroyed Santiago, less than two years before the battle | Porter's 1846 diary, p. 207 of the 1978 edition, as quoted by the [IDG](https://www.idg.org.do/capsulas/marzo2026/marzo202621.htm); [Archivo Histórico de Santiago](https://archivohistorico.santiagodominicana.com/body_terremoto_7_de_mayo.html); Schoenrich | Good. We have not read the diary itself |
| Porter also described straight paved streets with stone warehouses and houses, and a church and government building by the plaza that no longer existed | Porter, p. 204, as told by [Chinchilina, part 15](https://chinchilina.blogspot.com/2022/05/interes-de-una-mision-secreta-15.html) | Second hand. Fits a town partly rebuilt or repaired |
| The main church fell in 1842; rebuilding began in 1851 | [Rojas](http://ciudadsantiagord.blogspot.com/2008/07/catedral-santiago-apostol.html), who gives no source | Fair. That it was still a ruin in 1844 is our deduction |
| Before the earthquake: some stone houses, most of brick and wood; "one or two slight forts" | Mackenzie, *Notes on Haiti* (1830), vol. I, pp. 211-212 | Good, but from the 1820s |
| Lumber was scarce; people of smaller means roofed with brick material or palm leaf | Courtney, *The Gold Fields of St. Domingo* (1860), pp. 102-103 | Good, but 16 years later |
| Stone in the centre; frame houses and palm-thatched houses at the edges | Hazard, *Santo Domingo, Past and Present* (1873), p. 324 | Good, but after the 1863 fire |
| Houses of palm boards with palm-leaf roofs | Mackenzie, vol. I, pp. 203-204, at Mao | Good for the region |
| Three forts, each with a gun, on the edge of the upper terrace; Dios on the steepest hill | Beras, Clío 118-119 (1962), pp. 53-54 | Good |
| Ditches and trenches dug for the battle | Beras; [EC] in `santiago-1844-fuentes.md` | Good |
| The old cemetery stood on the savanna west of Libertad and had walls | Beras, p. 54; the walls appear in Beras's own reconstruction of the charge | Place: one source. Walls: his supposition |

**Not found:** any description of what the forts were made of, a picture of Santiago in 1844, or how much had been rebuilt by then.

## What we drew, and what is our choice

- **Bohío:** palm boards, palm roof, no glass. For the edges of the city, which is what the attackers would see first.
- **Town house:** whitewashed brick and clay tile, for the centre. Use few of them.
- **Ruined church:** stands for the damage of 1842. The shape is invented; it is not a portrait of the real church.
- **Fort:** a low earth bank held by sticks and stakes. Earth is our reasoning from "slight forts", the ditches and the short time to prepare. One drawing for all three. The cannon fits inside.
- **Cemetery:** low whitewashed wall and plain wooden crosses.

## How it was made

PixelLab, `create_image_pixen`, 9 generations. The originals are in `pruebas/arte/edificios-1/original/`; `hacer.py` builds `edificios.png`: it removes the slabs and the pavement, turns the fort to face southeast, opens a gate in the cemetery wall, and cuts out the front walls. `vista.png` is the first look, beside the units.

Rejected: a hut with a glass window, a church with Roman columns, graves that looked full of water, and a fort with a cannon barrel stuck to it.

## On the hillside

- The map grew from 8x9 to 12x13 squares: town on the terrace, fort at its edge, cemetery on lower ground. The order follows Beras; distances and houses are invented.
- Houses are closed. In the fort and the cemetery a unit can stand only in the centre and in the opening. The front wall is drawn over whoever is inside.
- A house turns see-through when it would hide a unit or a square the chosen unit can walk to.
- The cannon's test range went from 2 to 3 squares, the same as in the real game, because it now sits behind a wall.

## Pending

- Ditches and the river are ground, not buildings: still to draw.
- Fort and cemetery take 3x3 squares here and one square each in the real game, so that map has to grow or they need smaller versions.
- The fort only faces southeast. Real Santiago has three forts, facing west.
