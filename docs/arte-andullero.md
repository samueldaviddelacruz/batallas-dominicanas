# Andullero: art brief

For the art test on `pruebas/ladera.html`. Not in the game yet.

## What the sources support

| Detail | Evidence | How sure |
|---|---|---|
| Lances and machetes | Imbert's report, quoted in Beras, Clío 118-119 (1962), pp. 59-63 | Good for the weapons. The report, in what we read, does not name Valerio's men |
| Some may have had muskets | Beras deduces a mixed force from the musket fire | A deduction |
| On foot or on horseback | Beras leans toward mounted lancers, then admits they may all have been infantry (note 18) | Open question |
| No uniform | Porter saw guards "sin uniformes" in Santiago in 1846 (diary, cited by P. J. Taveras, Acento, 11-5-2022) | Two years later, other men |
| Barefoot, shirt, short trousers | Hazard, 1871, men on the road from Guayubín to Puerto Plata; p. 389, quoted by M. D. Mena, Clío 202 (2021), p. 220 | Right region, 27 years later, civilians |
| Broad-brimmed hat | Hazard, about 1871, horsemen in Santo Domingo City (Harper's, April 1873) | Wrong city, 27 years later |

**We found no description of what the andulleros wore on March 30, 1844.** His clothes are a reasoned guess, and the game must say so.

**Our own choices, no source:** palm-leaf hat, undyed cotton, rope or leather belt, colors, age and face.

**Leave out:** boots, military coat, cap, flags, crosses, any red-and-blue uniform, and tobacco in his hands.

## PixelLab settings

Names on the site may differ.

- Tool: create a character. Start with the standard mode, not Pro.
- Size: 64 x 64. Transparent background.
- View: low top-down or isometric. Facing: south-east (toward the bottom right).
- One image first. Ask for 8 directions and walking only after choosing him.

## Description to paste

```
Dominican tobacco farmer turned volunteer fighter, 1844, Caribbean countryside. Lean, strong adult man with brown skin and dark brown eyes. Wide-brimmed woven palm-leaf hat. Loose off-white cotton shirt with rolled-up sleeves. Plain brown short trousers ending below the knee. Barefoot. Simple rope belt. Holding a long straight machete in his right hand, low and ready. Determined, alert stance. Full body, single character, clear silhouette, dark outline, limited warm earthy palette, light from the upper left, transparent background.
```

If there is a box for things to avoid:

```
boots, shoes, military uniform, coat, cap, armor, gun, cape, pirate, samurai sword, text, background, multiple people
```

## Choosing

Make 3 or 4. Test each one on the hillside and ask:

1. At phone size, can you tell he is a countryman with a machete?
2. Are the hat and the machete clear from the outline alone?
3. Is he barefoot and without a uniform?
4. Does he look brave and real, not like a cartoon or a joke?

Next, once he is approved: the same man with a lance, then the Haitian infantryman, using this image as the style reference.

## Version 1 (2026-12-26)

- Files: `pruebas/arte/andullero-1/` (eight directions; `tira.png` is the strip the page loads and must be rebuilt after editing a view; `todas.png` is a preview).
- Made with PixelLab from the description above, slightly shortened: v3 mode, 64 x 64, low top-down, 2 generations. PixelLab id `d459c26b-e36c-4817-b5af-738ebb95d800`.
- Matches the brief: barefoot, no uniform, straw hat, shirt, short trousers, machete in the right hand in every view.
- Eyes recolored by hand from blue to dark brown, here and in PixelLab's own copy. Add "dark brown eyes" to future descriptions.
- **Approved by the creator on 2026-12-26.** He is the style reference for the next characters.

## Animations (2026-12-26)

- `moviendo.png`: 84 x 84 frames. Rows 1-4 walk (8 frames), rows 5-8 machete strike (9 frames), each in the order south-east, south-west, north-west, north-east. The four directions the diagonal map uses.
- PixelLab, `pixminimax` mode, 1 generation per direction: 10 in total, including two strikes made again.
- **Say which way each strike goes.** With one shared description, the south-west strike hit the wrong side and the north-east one turned its back on the enemy. `direction_prompts` fixed both.
- The north-west strike bends the blade in two fast frames.
- Rows 9-12, fall (9 frames, same order of directions). Row 13, victory, south-east only: he turns to the player to celebrate. 7 more generations, one of them (a south-west victory) not used: the machete changed hands.
- No blood. PixelLab added a red splash to one frame of the south-east fall when the description said "is hit"; it was painted out by hand and is still in PixelLab's copy. Say "collapses" instead.
- Getting hit: no frames of its own. The page plays frames 2-3 of the fall (3-4 facing south-west) and returns to standing.
- Idle breathing: see `arte-reposo-y-viento.md`.
