# Art notes: the Yaque and the ditches

Used in the diagonal view of `pruebas/ladera.html`. Where they run on that map is invented.

## What the sources say

| Point | Source | How good |
|---|---|---|
| The ford near Santiago was very fast, full of rocks and deeper than a horse's girth | Mackenzie, *Notes on Haiti* (1830), vol. I, p. 209 | Good: he crossed it, in the 1820s |
| Above and around Santiago the river is swift, with shoals and a bed of gravel and boulders | Courtney, *The Gold Fields of St. Domingo* (1860), p. 50 | Good |
| One Haitian column crossed the Yaque at a ford called Paso Real, on the Otra Banda road | Beras, Clío 118-119 (1962) | One source |
| The river was running high that day, and Haitian soldiers drowned, knocked over by their own cavalry | Llenas, quoted by Beras | One source, and Llenas wrote later. The game already tells it on a card marked "una sola fuente" |
| Ditches and trenches were dug before the battle | Beras; [EC] in `santiago-1844-fuentes.md` | Good |

**Not found:** how deep or wide the ditches were, or exactly where they ran.

## What we drew

- **River:** greenish and a little muddy, with rocks and long streaks along the current. The color is our choice; no source gives it.
- **Ford:** a gravel strip where the road crosses, shallower than the rest.
- **Ditch:** bare earth below ground level. The bank in front covers the legs of whoever stands inside.

`pruebas/arte/agua-1/hacer.py` draws everything; PixelLab was not used. The river has 16 frames that repeat.

## On the hillside

- Test rules: entering the river costs 3 (the same as in the real game), the ford 2, a ditch 1. The cannon can only cross at the ford.
- Units sink into the water and show ripples instead of a shadow. Someone who falls in the river stays half under water.
- The water stops moving for people who ask their device for less motion, and when the river is out of view.
- Ditches give no protection here yet, because the hillside has no strength or damage. In the real game they give +2.
