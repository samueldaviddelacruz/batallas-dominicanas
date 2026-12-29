# Tirador (Dominican musket man): art brief

For the art test on `pruebas/ladera.html`. Not in the game yet. Style reference: the approved andullero (`arte-andullero.md`).

He is drawn as one of the young men of the battalion "La Flor", from the town of Santiago. The andullero is the countryman; the tirador is the townsman.

## What the sources support

| Detail | Evidence | How sure |
|---|---|---|
| Dominicans fired muskets at Santiago | Imbert's report, quoted in Beras, Clío 118-119 (1962): attackers died at the foot of the right-hand battery, "muertos por nuestros fusileros" | Good |
| La Flor was made up of the young men of Santiago, under Ángel Reyes, posted at Fuerte Dios | Beras, pp. 54-55. Tejada also says it was formed by Santiago's youth (Diario Libre, 30-3-2019) | Good for who they were. That they were the musket men is our deduction from their post |
| Muskets were scarce | Saint-Denys, 13-5-1844: "las armas de fuego son muy escasas". Madiou: the Junta requisitioned muskets, even from private owners. Both in Beras | Good for the country; not about Santiago in particular |
| Many firearms were in poor repair | Saint-Denys, 17-4-1844, on the arsenal in Santo Domingo City, in Beras | Good, another city |
| No uniform | Porter saw seven guards "sin uniformes" in Santiago in 1846 (diary, cited by P. J. Taveras, Acento, 11-5-2022) | Two years later, other men |
| Straw hats of two classes: cheap wide "pavas" and fine "jipijapas", about ten times dearer | A shop inventory of 1854, in W. Cordero, "Sol y sombra", Estudios Sociales 145 (2008), pp. 46-47 | Good that both were sold, 10 years later. Shop of J. A. Billini, town not stated |

**We found no description of what La Flor wore, nor of its muskets.** His clothes are a reasoned guess, and the game must say so.

**Our own choices, no source:** waistcoat, long trousers, shoes, narrow-brimmed hat with a ribbon, colors, cartridge pouch, age and face. They tell him apart from the andullero (wide hat, barefoot, short trousers) and from the Haitian infantryman (blue coat, tall black cap).

**Leave out:** any uniform, crossed white belts, bayonet, flags, crosses, tricolor badges, boots.

**Naming:** the hillside says "Tiradores"; the game says "Infantería" and names La Flor. Imbert's own word is "fusileros". Decide before he goes into the real game.

## Version 1 (2026-12-29)

- Files: `pruebas/arte/tirador-1/`, same layout as the andullero.
- PixelLab id `3a6d1601-2ccd-41aa-90bc-4d93a07bb7a4`: v3, 64 x 64, low top-down, 2 generations. No corrections by hand.
- Matches the brief: narrow-brimmed hat, waistcoat, long trousers, shoes, musket without a bayonet, dark eyes. He holds the musket the same way in the front and back views.
- **Approved by the creator on 2026-12-29.**

Description used:

```
Young Dominican townsman volunteer with a musket, Santiago, Caribbean, 1844. Slim man in his early twenties, brown skin, dark brown eyes, short black curly hair, clean-shaven. Small cream straw hat with a narrow brim and a black ribbon band. White cotton shirt with long sleeves, buttoned rust-brown waistcoat, long light grey linen trousers down to the ankles, plain black low shoes. One brown leather strap across the chest with a small leather cartridge pouch at the hip. Holding a long wooden flintlock musket with both hands, diagonally across his chest, muzzle pointing up. Alert, determined, standing upright. Full body, single character, clear silhouette, dark outline, limited warm earthy palette, light from the upper left.
```

## Animations (2026-12-29)

- `moviendo.png`: 84 x 84 frames, directions in the order south-east, south-west, north-west, north-east. Rows 1-4 walk (8 frames), rows 5-8 musket shot (9), rows 9-12 fall (9), row 13 victory (9), south-east only. `animaciones.gif` is a preview.
- PixelLab, `pixminimax`, 1 generation per direction: 11 in total, none repeated. The prompts learned from the infantryman worked the first time ("stock pressed into the front of his shoulder, his cheek rests on the stock", "seen from behind the whole time", "collapses").
- The shots to the right (south-east and north-east) are the left ones mirrored, so he fires left-handed there. Same as the infantryman.
- By hand: the musket tip in one frame of the south-west walk. PixelLab's copy does not have this fix.
- The shot leaves the muzzle on frame 6, 6, 4, 4 (same order of directions).
- Not made: reloading, idle breathing.
