# Haitian grenadier: art brief

Researched 2026-12-29. He should look like a brother of the infantryman (`arte-infante-haitiano.md`), and be told apart at a glance.

## Who they were

Grenadiers were not separate regiments. By the law of May 1, 1826, every line battalion had six companies: one of grenadiers (80 men, the largest), four of fusiliers and one of chasseurs. So any Haitian line regiment at Santiago should have had them.

One article puts them in the campaign: Lenin Ramos, *El Caribe*, March 28, 2026, says Dominican troops at Escalante exchanged fire with Haitian grenadiers. It cites no source for that line. Our Dominican sources do not mention grenadiers by name.

## What the sources support

| Detail | Evidence | How sure |
|---|---|---|
| **Red wool epaulettes and red wool pompom** | Law of January 14, 1808, art. 8: grenadiers wear them; fusiliers have no epaulettes and a two-color pompom | Very good for the rule, 36 years earlier. We found no later rule that changes it |
| The same red wool epaulettes, cords and pompom were still in use as a style | Decree of May 29, 1843, art. 53. It is for the **National Guard**, all of its infantry, not the regular army | Good, ten months before the battle |
| **Musket, bayonet and short sword** (*briquet*) | Law of 1808, table of arms: the sword is for grenadiers, gunners and chasseurs. Fusiliers have none | Very good for the rule |
| Blue coat, red collar | Law of 1808 as corrected on February 8, 1808; National Guard decree of 1843 | Very good |
| Red or blue cuffs | The sources differ: blue with red edging in 1808, "red facings" in Franklin (1828), red in the 1843 National Guard decree. We keep red, as on the infantryman | Open |
| Wide lapels and cuffs, shako loaded with cords and trimmings | Schoelcher, *Colonies étrangères et Haïti*, vol. II (1843), army section, from his visit of 1841. He says they copied the uniforms of the French expedition | **Best witness: he saw them three years before** |
| Black gaiters | 1808 table; Franklin | Rule only |
| Trousers of many colors, torn coats, some men barefoot or in mended slippers | Schoelcher, at reviews in Port-au-Prince. He remembers a grenadier whose trousers had one leg | Good, but not the north |
| From 1836 the state stopped giving out shirts and trousers, and paid two gourdes instead | Boyer's circular of February 16, 1836 | Very good. Explains the mixed trousers |

**We found no description of the grenadiers who attacked Santiago.** This is the regulation plus what a visitor saw in the capital.

**Mind the witness.** Schoelcher was an abolitionist and friendly to Haiti. He was ashamed to report the poor state of the army and blamed Boyer, not the soldiers.

## Proposal

Same as the infantryman: blue coat, red collar and cuffs, black shako with brass plate, white trousers, crossed belts, barefoot. Then add:

1. Red wool epaulettes. The main sign, visible from every side.
2. Red wool pompom on the shako.
3. Red cords on the shako.
4. Short sword at the left hip.

**Our own choices, no source:** red for the shako cords of the regular army, taller and broader body, moustache, white trousers and bare feet to match the infantryman.

**Leave out:** the tall bearskin cap. It is what people expect of a grenadier, but no source we read gives it to Haitian line troops of this time. Also gold epaulettes and tall plumes (officers), rags, and comic or savage poses.

## For the infantryman

The 1808 law gives fusiliers a pompom in the two national colors, blue and red. Ours has none. Optional.

## Sources read

- *Recueil général des lois et actes du gouvernement d'Haïti* (Linstant Pradine), Internet Archive: vol. I, pp. 382-384 (law no. 136, 1808) and 391-392 (its correction, no. 147); vol. IV, pp. 408-410 (law no. 1029, 1826); vol. VI, p. 291 (circular no. 1390, 1836); vol. VII, pp. 329-338 (decree of May 29, 1843).
- Victor Schoelcher, *Colonies étrangères et Haïti*, vol. II, 1843, about pp. 247-249.
- The older kingdom in the north also gave its guard grenadiers red epaulettes and red pompoms (Prévost, 1811, read only in a translation on a miniatures forum).
- Not read: René Chartrand, "Illustrations of the Haitian Army in the 1820s", *Military Collector & Historian* 53-4 (2001), five pages with pictures. The best next step if we ever want more. Also Madiou's volume for 1843-46.

## Version 1 (2026-12-29)

- Files: `pruebas/arte/granadero-1/`, same layout as the infantryman.
- PixelLab id `55334d07-aeab-46c6-b889-d14ac9e7febb`: v3, 64 x 64, low top-down, 2 generations. A first try (`236b16ac-879a-4d3b-9312-2d72367eac4a`) was dropped: it drew the brass plate on the back of the shako too.
- **Corrected by hand:** the sword looked bare, now it is in a brown leather scabbard; yellow cuff stripes and a gold edge on the epaulettes, now red; one eye was grey. PixelLab's own copy was updated too.
- The musket is in his right hand; the infantryman holds his in the left. Both are PixelLab's choice.
- Known flaw: the west side view has no musket. The diagonal map does not use that view.
- **Approved by the creator, 2026-12-29.**

## Animations (2026-12-29)

- `moviendo.png`: 84 x 84 frames, directions in the order south-east, south-west, north-west, north-east. Rows 1-4 walk (8 frames), rows 5-8 musket shot (9), rows 9-12 fall (9), row 13 victory (9), south-west only. `animaciones.gif` is a preview.
- PixelLab, `pixminimax`, 1 generation per direction: 21 in total, 13 used. The eight others were extra tries at the shots and the victory.
- Shots: the first south-east one had the stock over his shoulder. What fixed it: "Behind his head and behind his back there is only empty space". Takes used: `Tiro SE b`, `Tiro SO c`, `Tiro NO c`, `Tiro NE b`.
- The shots to the right are drawn as such, not mirrored, so the sword stays on his left hip.
- Victory: he raises his fist. When he raised the musket, its tip was cut off (`Victoria SO`, not used).
- By hand: in the north-west shot, a piece of the stock showed at his waist, now it is a black cartridge box; two frames with half a musket were replaced by the standing one. PixelLab's copy does not have these fixes.
- The shot leaves the muzzle on frame 5, 6, 4, 4 (same order of directions).
- Not made: reloading, idle breathing.
