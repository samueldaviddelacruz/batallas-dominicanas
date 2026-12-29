# Haitian cavalry: art brief

Researched 2026-12-29. One mounted dragoon stands for the unit. He should be told apart from the blue infantry at a glance.

## Who they were

At Santiago, Imbert's report says the first Haitian column came preceded by cavalry, and that when the guns opened fire "su caballería fugó y no apareció más en toda la acción". The game already follows this.

**We found no source that names the cavalry unit or describes its dress.** There are two candidates: line dragoons, or mounted National Guard. Every commune had to have at least one National Guard cavalry company (law of May 8, 1826, art. 5). We drew the National Guard horseman, because his uniform is the best documented and the closest in date. It is a reasoned guess.

## What the sources support

| Detail | Evidence | How sure |
|---|---|---|
| **Green short coat, red collar and cuffs, yellow ball buttons** | Decree of May 29, 1843, art. 55, for National Guard cavalry. The law of May 8, 1826 says the same | **Very good for the rule**, ten months before the battle |
| **Leather helmet with brass strips and a black caterpillar crest** | Same two laws | Very good for the rule |
| Plume in the national colors (blue and red) | Same two laws | Very good for the rule. **Ours has none**, see below |
| **Cavalry saber**, saddle pistols, cartridge box | Decree of 1843, art. 55 | Very good for the rule |
| Green trousers with red piping | Same two laws | Rule only. Candler saw white ones |
| **White trousers**, dark military coats, "not a precise uniform" | John Candler, at a militia review in Cap-Haïtien, about 1841: some 2,000 on foot and 300 on horseback | **Good: an eyewitness in the north**, about three years before |
| Bright saddlecloths; pistol cases on the saddle | Candler, same review. The bright cloths are on the officers' horses; yellow and puce ones on young civilians' ponies | Good that they were common there, not that soldiers had them |
| Heavy brass helmets, or tall dolmans "à la prussienne", with long colored cloth tails | Schoelcher, on the army's cavalry, from his visit of 1841. Hostile to these uniforms | Good, but the capital |
| Line dragoons: green dolman, red collar, white piping, white buttons, leather shako with green plume | Law of January 14, 1808, as corrected on February 8 | Rule only, 36 years earlier |
| Few of them really had horses | Mackenzie, visit of 1826-27: the two line dragoon regiments were on foot | Good, but 17 years earlier |

So a green coat is right for either candidate. Only the helmet or shako would change.

## Proposal

Green coat, red collar and cuffs, black helmet with brass and black crest, white trousers, saber in the right hand, one white crossbelt for the cartridge box, dark red saddlecloth.

**Our own choices, no source:** the small brown horse with black mane; the color of the saddlecloth and its yellow border; black boots; the red on the shoulders (PixelLab added it); one white crossbelt.

**Left out:** the blue and red plume (in the first try it changed sides from view to view; it can be added by hand), the saddle pistols, the horsehair or cloth tail, lances, rags, and comic or savage poses.

## Sources read

- *Recueil général des lois et actes du gouvernement d'Haïti* (Linstant Pradine), Internet Archive: vol. I, pp. 382-383 and 391-392 (1808); vol. IV, pp. 408-409 (law of May 1, 1826) and 451-452 (law no. 1032, May 8, 1826); vol. VII, p. 338 (decree of May 29, 1843, art. 55).
- John Candler, *Brief Notices of Hayti* (1842), pp. 19-20.
- Victor Schoelcher, *Colonies étrangères et Haïti*, vol. II (1843), p. 249.
- Charles Mackenzie, *Notes on Haiti*, vol. II, pp. 200-201.
- Imbert's report: see `santiago-1844-fuentes.md`.
- Not found: a period picture of Haitian dragoons, or a source on the size and color of the horses.

## Version 1 (2026-12-29)

- Files: `pruebas/arte/caballeria-1/`: eight views of 85 x 85 px and `tira.png`, in the order south, south-east, east, north-east, north, north-west, west, south-west.
- PixelLab object `765a0883-206c-42d9-a6d1-30998f9b8a3a`: `create_8_direction_object`, size 84, low top-down, 10 generations. No hand corrections.
- Three other tries were dropped (35 generations): `0dfb3923-e125-4362-9d9a-932d37d1beb8` (saber missing in three views), `eb404b18-2f2a-4c33-8436-264cc7f247f9` (too large), `c12bb08c-7190-485c-ae88-201d462cf783` (saber across the face, missing in one view).
- **Approved by the creator, 2026-12-29.**

## Animations (2026-12-29)

- `moviendo.png`: 85 x 85 frames, directions in the order south-east, south-west, north-west, north-east. Rows 1-4 trot, 5-8 saber (9 frames), 9-12 fall (9), 13 victory (9, south-west only), 14-17 gallop. Trot loops have 6, 8, 8, 8 frames; gallop loops 6, 6, 7, 7. `animaciones.gif` is a preview.
- Built by `mover.py` from the PixelLab download. It also removes stray specks, a dust puff and some blood that appeared in a single fall.
- PixelLab, `pixminimax`, 1 generation per direction: 28 in total, 17 used.
- Being hit is the start of the fall, played back and forth. In the fall the horse stays standing next to its rider.
- What fixed the takes: for the saber, "the whole blade stays visible"; for the fall, "toward the viewer, on the near side"; for the loops, "two full strides".
- The saber lands on frame 4, 5, 5, 5 (same order of directions).
- **Flight:** when the cannon fires, he gallops to the east edge and leaves the map, as in Imbert's report. On the hillside he comes back after a moment, so it can be tried again. In the real game he must not return.
- On the hillside he rides 6 squares (men 4) and only strikes the next square. Both numbers are for testing.
- Units of both sides can be selected, moved and used to attack on the hillside, to test them.
