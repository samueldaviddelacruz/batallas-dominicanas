# Cannon and gunners: art brief

Researched 2026-12-29. For the hillside (`pruebas/ladera.html`). Style reference: the approved andullero (`arte-andullero.md`). **Proposal approved by the creator, 2026-12-29. Version 1 is approved, animated and on the hillside.**

This is the Dominican cannon at Santiago, 30 March 1844. No Haitian cannon is needed for this battle (see below).

## What the sources support

| Detail | Evidence | How sure |
|---|---|---|
| Three guns, one in each fort | Beras, Clío 118-119 (1962), p. 54: "sendas piezas de artillería". César Franco B. also says three | Good |
| The biggest was an 8-pounder at Dios ("de a ocho"); Libertad had a 2-pounder ("de a dos"). Patria's size is not given | Beras, pp. 54 and 61 | One source |
| José María López commanded the artillery and served the biggest gun himself | Beras, p. 54 | Good |
| José Gómez, born in Santiago in 1809, worked a gun at Patria under Lorenzo Mieses, and was promoted to captain for it | Biographical article, Clío 190 (2015), pp. 29-60 | One source |
| They fired grapeshot (*metralla*) into the closed columns | Imbert's report, in Beras, p. 56 | Good |
| Two of the three were "excelentes cañones de bronce" | César Franco B., director of the Archivo Histórico de Santiago, in an article copied on two blogs. He does not say where he got it | One modern source |
| Old iron guns, dug up and ruined by rust, on fixed X-shaped supports, stuffed with stones and scrap, aimed by an unnamed Swiss ex-gunner | Gustave d'Alaux, *Revue des Deux Mondes*, vol. 10 (1851), about p. 464 | **Disputed**, see below |
| The Haitians did not use artillery in the attack | Beras, p. 65, citing Torrente through Vergés Vidal: the balls they brought did not fit their guns | One source |

**We found no description of the carriages, the size of the crews, or what the gunners wore.** Those are reasoned guesses and the game must say so.

### The story of the rusty guns

D'Alaux wrote seven years after the battle and does not say who told him. He writes that the best of the guns was bound to burst at the second or third shot, and that the Swiss aimed so well he could name his target beforehand.

Reasons for doubt: he mentions neither López nor any Dominican gunner and gives the credit to "European colonists"; his battlefield is a thorny wood with three narrow paths, while Beras describes an open plain. Franco repeats the story with an "if it is true".

It does not fit well with two good bronze guns, though both could be partly right: Franco treats the rusty guns as extra to the three.

**Use:** not as the look of the gun. It would make a good history card, labeled "En debate".

## Guns of the time

- Field guns had two-wheeled wooden carriages with iron fittings. Spanish 4-pounders on carriages of this kind stood in the earthworks at St. Augustine, Florida, in the 1700s (Manucy, *Artillery Through the Ages*, US National Park Service, 1949; its figure 33 shows a Spanish 4-pounder carriage of about 1788).
- Spanish carriages were painted blue-grey that faded to light grey, with black ironwork. Hobby site (littlewars.se): weak, and about Spain's own army.
- An 8-pounder's bronze barrel was about 2 m long (French Gribeauval model, Wikipedia). López's gun may have been another model.
- "Guns could be served with as few as three men" (Manucy). Full crews were larger.
- Tools: sponge and rammer, often on the two ends of one staff; a bucket of water; and a linstock, a forked stick holding a burning cord, to fire.

## Proposal

**The gun:** bronze barrel gone dull brown-gold, on a two-wheeled carriage of worn, unpainted wood with black iron fittings. Bronze follows Franco; bare wood is our choice, since the paint is poorly sourced. One drawing serves all three forts. It has to be smaller than life: a real one would be longer than a map square.

**The crew, two men** (our choice, so they can be read at this size; the real crew was surely larger):

1. **The gunner**, about 40, holding the linstock. A townsman: white shirt with rolled sleeves, dark waistcoat, long trousers, shoes, a kerchief on his head instead of a hat, to tell him apart from the tirador. He stands for López, Mieses and Gómez without being a portrait: we found no picture of them.
2. **The helper**, about 17, with the sponge: straw hat, loose shirt, short trousers, barefoot. **He is Toño**, the game's invented narrator, who is already López's helper in the story (approved).

**Leave out:** uniforms, crossed belts, tall caps, flags, naval carriages with four small wheels, piles of perfect cannonballs, friction primers with a cord (too modern to assume here).

**Animations:** the gun and the two men are drawn separately and put together on the map, so the men can fall or cheer while the gun stays.

- Firing: the helper rams, steps aside, the gunner lowers the linstock, then flash, a big cloud of smoke, and the gun rolls back.
- Moving: both push the wheels. In the game the cannon can move but not fire in the same turn.
- Hit, fall and victory for the two men.

## Version 1 (2026-12-29)

- Files: `pruebas/arte/canon-1/` (the gun), `artillero-1/` and `tono-1/`, 8 views each. `canon-1/hacer.py` puts them together in `canon-1/tira.png`, which is what the hillside shows.
- PixelLab, low top-down: gun `db090bf3-4aae-4343-99be-6bb0bdf9b41d` (84 px, 10 generations), gunner `f75a900c-0084-40ee-94e5-f91ac74d4324` (v3, 64 px, 2), Toño `6037c71e-4f25-49dc-ae7c-0ce51abec51e` (v3, 60 px, 2). Two other Toños were dropped, 2 generations each: `c053176d-9f34-4a91-a29d-06514d339fc1` looked about ten years old, `80b818da-40b3-4477-8f16-adcb5725403b` had an older face and a small round sponge.
- **Corrected by hand:** the gunner's stick burned like a torch; now it has an ember and a thread of smoke. PixelLab's copy is corrected too.
- Known flaws: Toño has no sponge in the west view, which the diagonal map does not use. The group is wider than its square, so it can partly cover a unit right behind it.

## Animations (2026-12-29)

- `canon-1/moviendo.png`: 176 x 136 px frames, 23 columns, 19 rows. Built by `canon-1/mover.py` from the three PixelLab downloads; its header explains the rows.
- PixelLab, `pixminimax`, 1 generation per direction, 34 in all. Gunner: walk, lower the match (`Fuego`), fall, victory. Toño: walk, lower the sponge (`Cargar`), push it (`Empujar`, made from the third frame of `Cargar`), fall, victory. Gun: wheels turning, 4 frames. Victory is only toward the south-east.
- **Made by the script, not PixelLab:** the kick (14 px, with the men then rolling the gun back), the flash, the powder smoke and the spark at the touch-hole. In shots toward the viewer, the smoke and Toño at the muzzle have their own rows because they go over the squares in front.
- **Corrected by the script:** PixelLab lit the match like a torch again while firing; every flame becomes an ember.
- One shot takes about 3 seconds: match down, flash, kick, smoke; Toño walks to the muzzle, pushes the sponge down the barrel twice and walks back while the gun rolls forward. In the first try he moved the sponge beside the barrel, and the creator noticed it did not look like cleaning. In the second his whole body slid back and forth; now his feet stay planted and his arms push.
- **Simplified:** only the sponging is shown, not the powder and ball. Toño steps partly onto the square in front, so if anyone stands there he stays at his post and the men only roll the gun back.
- When the unit falls, both men fall and the gun stays. Toño is also the narrator, so the real game must decide what happens to him when the cannon is lost.

## Haitian gunners, for later battles

Not needed at Santiago, but the Haitian army did bring guns to Las Carreras in 1849 (Clío 88, 1950, pp. 120-140).

- Law of 8 February 1808: blue coat, blue collar, cuffs and lapels, all edged in red, red lining, yellow buttons. Pompom: red and flat (law of 14 January 1808, art. 8).
- National Guard artillery, law of 1826, art. 9: long blue coat, red collar and cuffs, blue trousers, black gaiters, shako.

## Not found

- Imbert's full report and the letters of López and Curiel (Rodríguez Demorizi, *Guerra Domínico-Haitiana*, 1944 and 1957).
- Alejandro Llenas, "Combate del 30 de Marzo de 1844" (1875). A copy is at diariodominicano.com/?p=54328, but the page would not open today.
- Any of the three guns surviving in a museum.

## Sources

- F. E. Beras, "Las Batallas de Marzo", Clío 118-119 (1962). PDF in the creator's folder.
- "Soldados de la Independencia, Generales de la Restauración", Clío 190 (2015). PDF in the creator's folder.
- César Franco B.: https://saberespermanentes.blogspot.com/2008/03/la-batalla-de-30-de-marzo.html
- G. d'Alaux, "L'Empereur Soulouque et son empire", part VI: https://fr.wikisource.org/wiki/L%E2%80%99Empereur_Soulouque_et_son_empire/06
- A. Manucy, *Artillery Through the Ages*: https://www.gutenberg.org/ebooks/20483
- Spanish artillery colors: https://littlewars.se/spanish/artillery.html
- Gribeauval 8-pounder: https://en.wikipedia.org/wiki/Canon_de_8_Gribeauval
- *Recueil général des lois et actes du gouvernement d'Haïti*, the volumes for 1808 (pp. 382-383) and 1826 (p. 452).
