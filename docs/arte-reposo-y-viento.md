# Art notes: resting units and wind

Idea from the creator (2026-12-29): once the river moved, everything else looked frozen. Used in the diagonal view of `pruebas/ladera.html`.

## Units at rest

- `reposo.png` in each unit's folder: 8 frames per side, rows south-east, south-west, north-west, north-east. Built by `pruebas/arte/reposo.py` from the PixelLab downloads.
- Men: PixelLab's ready-made "idle breathing" motion (`template_action`). It keeps feet and weapons still, with no prompt to write. 1 generation per side.
- Cavalry: `animate_object` in `pixminimax` mode, asking for a tail swish and a slight dip of the head. The clip does not end where it starts, so the page plays it forward, then backward, then lets the horse rest.
- 28 generations in total, none repeated.
- Cleaned up in the script: Toño's hat broke in one frame and his sponge in another (the frame before is used), and the gunner's match flared like a torch (same fix as in `canon-1/mover.py`).
- Each unit breathes at its own pace, so they never move in step.

## Wind

- `pruebas/arte/campo-1/viento.py` bends the drawings in `plantas.png` into 12 looping frames. No generations used.
- Trunks stay still at the foot; tips move most and a little later. The gust crosses the map instead of moving every plant at once.

## Both

- They stop for people who ask their device for less motion, and while the page is hidden.
- The map is redrawn about 6 times a second even when nobody acts: about 2 ms each on the computer. Battery use on a real phone has not been measured.
- The front view stays still.
