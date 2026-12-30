# Art notes: ground and trees

Used only in the diagonal view of `pruebas/ladera.html`. The hillside is invented; it is not a map of Santiago.

## What the sources say

Charles Mackenzie, *Notes on Haiti* (1830), vol. I, rode to Santiago in the 1820s, in the dry season:

- pp. 202-203: uncultivated savannas edged with trees; a small savanna surrounded by wood at Escalante.
- pp. 203-204: seats cut from the trunk of the "cabbage-tree", and at Mao a house built of its boards and thatched with its leaves.
- pp. 207-208: he slept in a forest not far from the Yaque, near Santiago.

"Cabbage-tree" or "cabbage palm" was the English name for palms such as the royal palm. That he meant the royal palm is our reading; he does not give a scientific name for the ones at Mao.

**Not found:** a description of the plants on the battlefield on 30 March 1844. Where each tree stands is our choice.

## How it was made

- `pruebas/arte/campo-1/pixellab-original.png`: palm, shade tree, bush and dry grass from one PixelLab image (1 generation).
- `pruebas/arte/campo-1/hacer.py` turns it into `plantas.png` and draws `suelo.png` from scratch. `viento.py` then makes `viento.png`, the plants swaying, which is what the page uses. Run both again after changing it, then raise the `?v=` number in `pruebas/ladera.js`.
- PixelLab drew a coconut palm. The script removes the coconuts, adds the green crownshaft and the closed new leaf, and smooths the trunk.
- Two PixelLab attempts at the ground were discarded (2 generations): one looked like broken paving, the other had brick-like sides.
- Trees and plants turn see-through when they would cover a unit or a square the chosen unit can walk to.

## Pending

- Coconut palms are welcome too: the user points out how common coconut is in the country. The original palm, coconuts included, is kept in `pixellab-original.png`. Not checked: how common they were inland, around Santiago, in 1844.
- The shade tree is generic, not a named Dominican species.
- The front view keeps the old ground and trees.
