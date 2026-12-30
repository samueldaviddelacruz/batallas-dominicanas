# Plan: the new art in the real Santiago battle

Status: approved by the creator on 2026-12-29. Steps 1 to 5 are done and published on 2026-12-30.

## What the mock-ups showed

- **Turn the view, not the rules.** In the rules the Haitians come from the top (west). Drawn diagonally with west at the lower right, the town sits at the upper left, the Yaque runs along the upper right edge, and the forts we already drew face the enemy. No west-facing forts needed.
- **Today's 9x12 map is too tight.** Cannons and infantry stand side by side, and the drawings cover each other.
- **A 13x14 map works.** Forts of 3x3 with a ditch beside each one. Every unit can be seen.
- **The wide map is too easy as it stands.** Same units, waves and damage, automatic players, 200 games each:

| Player | Wins today | Wins on the wide map |
|---|---|---|
| Does nothing | 0% | 0% |
| Reckless | 73% | 90% |
| Careful | 88.5% | 100% |

## Decisions

1. Map: **13x14, forts of 3x3**, instead of keeping 9x12 and shrinking the art.
2. Engine: **keep our own drawing code**, instead of moving to Phaser now. The earlier plan was Phaser at this point. Since then the hillside solved camera, zoom, drawing order and animation in about 580 lines, at about 2 ms per drawing. Look at Phaser again if sound, video or cutscenes ask for it.

## Steps

The live game does not change until step 5.

1. **Map and balance.** New map in `src/engine.ts`: walls, fort openings, ditches, waves and the point where the two columns join. **Done.** The creator wants an easy first battle, so the target changed: careful 94.5%, reckless 90%, doing nothing loses. The creator also asked for grapeshot to matter as much as before, because it decided the real battle: solid shot is weaker, grapeshot stronger, and the columns of turns 3, 4 and 6 are denser (7 more units than the old map in all). The test limits moved to match.
2. **The battlefield, drawn.** Turn the hillside code into typed files in `src/`: ground, river, buildings, plants, camera, zoom, taps. Units stand and breathe. **Done.** `src/campo.ts` draws and reports taps; it knows nothing of turns or story. `src/ui.ts` tells it what to show. A drawing takes about 2 ms (95% under 5 ms) with 29 units on the map.
3. **Moves and fights.** Connect the rules to the animations: walking, shots, machete charge, sabre, grapeshot, hits, falls, cavalry fleeing west. Strength bars and damage numbers. **Done.** `src/animar.ts` holds the frames and timings (a test checks that every frame exists in its sheet); `perform` in `src/ui.ts` plays the events.
   - Pace: Haitian units that only walk advance together, and the end of a movement (reloading, falling, staggering) plays while the next unit acts. A Haitian turn takes 4 to 9 seconds, with up to 22 units.
   - Whoever strikes back now visibly shoots or cuts. The fallen lie for a moment and fade. The winners celebrate at the end.
   - The other two cannons have moving frames too (`canon-1/moviendo-2.png`), made by `mover.py`.
   - With reduced motion, only the key frame of each movement shows.
4. **Story and controls.** Toño's lines, the opening and truce scenes, history cards, attack range, undo, camera following the enemy turn, fort and compass labels. **Done.**
   - New figures and portraits for Imbert, both envoys, López and Toño, young and old (`docs/arte-gente.md`). Everyone in a scene now walks and breathes.
   - Toño runs in from the town, enters the fort from behind and takes his post by López's cannon; until then López is drawn alone, so there are never two Toños. If that cannon has fallen, Toño stays on foot.
   - The envoys meet face to face in the savanna and walk back.
   - Choosing a unit moves the map just enough to show it, its range towards the enemy and whoever it can attack.
   - Cards, attack range and undo checked in both views at phone size.
5. **Try it, then publish.** Phone and desktop, a full battle won and one lost, reduced motion. Then it replaces the current game. **Done**, at phone sizes emulated on a computer; not yet on a real phone.

## Details to solve on the way

- Solved in step 2: rear opening in the forts; cemetery as loose crosses; the other two cannons have their own crew (same drawing, other clothes); houses beyond the edge; low scrub instead of trees where units fight; taps follow the drawn figure, so units can be picked in a crowd.
- Added after the creator could not pick targets in a crowd: a second view, from above, one square per unit (button "Desde arriba"; the game remembers the choice), and in the diagonal view a crosshair on every enemy in reach, drawn on top and tapped first. Enemies out of reach fade while a unit is selected.
- "Left" and "right" are the Dominicans' own, as in Imbert's report. On screen their left is now on the right, by the river, so banners say "nuestra izquierda, junto al río". In the scenes, Toño and López now name the river too. The cards keep Imbert's words.

## Left for later

- Height in the rules (own card). The first version is flat, so the battle changes only once.
- El Memiso, slides before and after the battle, playtest with friends. The playtest fits best after step 5.

## Wider squares (2026-12-29)

Crowds were hard to read because the figures were too big for their squares, not because of the view. In Tactics Ogre, the square is about three times as wide as a man; ours was about two.

| | Square, in drawing pixels | Of a man with another right in front, you still see |
|---|---|---|
| Before | 64 x 32 | about half (32 of 60 pixels) |
| Now | 96 x 48 | about four fifths (48 of 60 pixels) |

- Same figures, new ground: `suelo-96.png` and `agua-96.png` (`python3 hacer.py 96` in `campo-1` and `agua-1`) and `fuerte-96.png` (`fuerte.py` in `edificios-1`), with the same wall height and textures. The hillside test page keeps the 64 versions.
- Houses keep their size and stand in the middle of a bigger plot.
- The cost: less of the map fits at the same figure size, so figures are drawn smaller. On a phone, each turn opens on the unit with the enemy nearest, its neighbours if they fit, and that enemy.
- The view from above stays as an option.
- Rules, distances and balance did not change.
- With the phone on its side, the panel now goes beside the map instead of below it, where it left the map as a thin strip.
