# Game Design Document

Working title: **Batallas de la historia dominicana** · Status: playable prototype, one battle · Updated: 2026-12-25

This file records what the game is and why. Exact numbers live in `js/engine.js`; if they disagree, the code is right
and this file needs an update. Historical claims live in `docs/`.

## 1. Vision

A turn-based tactics game about Dominican historical battles, where players learn the history by using it to win.

**Pillars**

1. **History is the mechanic.** What decided the real battle should decide the game. If a fact can be played, don't just tell it.
2. **Accurate and honest.** Every claim has a source and a status. We say when something is disputed.
3. **Proud, not sanitized.** Told from the Dominican side, in plain words.
4. **Easy to pick up.** Opens in a phone browser, nothing to install, one battle in one sitting.

**Audience (assumption, to test):** Dominicans at home and abroad who like casual games; later, students and teachers.

## 2. Decisions

| Decision | Why |
|---|---|
| Turn-based tactics, in the style of Advance Wars | Terrain and position teach how battles were won; needs far less art than a Metal Slug-style shooter and less engineering than an RTS |
| Browser game, plain JavaScript, no dependencies | Shareable by link, runs on phones |
| Spanish first | It is the players' history and language |
| Portrait map, 9 x 12 | Squares large enough to tap on a phone |
| No randomness in combat | The forecast is exact, so a loss is a lesson and not bad luck |
| Santiago as the first battle | Natural defense map with distinct units and two flanks |

## 3. Tone and history rules

- Name the opponent plainly: the Haitian army, the Haitian occupation. No euphemisms.
- The opponent is competent. Beating a serious army means more.
- Include the awkward facts on the Dominican side too.
- Characters may be partisan. The narrator sticks to facts.
- Test for every line: "Is it true, or would this person have said it?"
- Invented dialogue is never presented as a quote.
- Each card is marked **Documentado**, **En debate** or **Tradición**, and must have an entry in the battle's fact file.
- A historian reviews the content before any wide public release.

## 4. Core loop

1. Read the map and the incoming attack.
2. Act with any units you choose: each may move, attack, or both, once per turn. Using them all is optional.
3. End the turn; the opponent moves and attacks.
4. A first-time event opens a short history card.
5. Survive to the end, make a closing choice, and compare the result with what really happened.

## 5. Rules

**Combat.** Damage depends on unit type, remaining strength (out of 10) and the defender's terrain. Adjacent survivors
strike back, except against a charge; artillery never strikes back. Dominican units on a fort or in the city recover 1 strength per turn.

| Unit | Move | Range | Attack | Special |
|---|---|---|---|---|
| Infantería | 3 | 1 | 5 | |
| Granaderos | 3 | 1 | 6 | Haitian side only for now |
| Caballería | 5 | 1 | 6 | Weaker against andulleros |
| Andulleros | 4 | 1 | 5 | Charge: attacking after advancing 2+ squares gives +4 and no return strike |
| Artillería | 1 | 3 | 6 | Cannot move and fire. Within 2 squares: grapeshot, +2 and 3 damage to enemies next to the target |

| Terrain | Move cost | Defense |
|---|---|---|
| Sabana, camino | 1 | 0 |
| Monte | 2 | 1 |
| Foso, cementerio, ciudad | 1 | 2 |
| Fuerte | 1 | 3 |
| Río | 3 | -2 (takes more damage) |

**Opponent AI.** Enters the city if it can; otherwise makes the best attack in reach; otherwise advances on the city.

## 6. Battle 1: Santiago, March 30, 1844 (built)

- **Length:** 10 turns of 30 minutes, noon to 5:00 p.m.
- **Win:** hold until 5:00 p.m., or defeat every unit after the last wave arrives.
- **Lose:** a Haitian unit enters the city, or they hold two forts at once.
- **Waves:** turns 1, 3 and 6 on the left; turns 4 and 7 on the right.
- **What it teaches:** why closed columns failed against grapeshot, and how the two flanks were held.
- **Ending:** Pierrot asks for a truce, and the player chooses whether to show him the forged leaflet.
- **Facts, conflicts and invented parts:** `docs/santiago-1844-fuentes.md`

**Balance (automated players, `node tests/sim.js`):** careful 84.5% wins, reckless 70%, doing nothing always loses.

## 7. Art and sound

Current art is placeholder pixel art drawn in code; sounds are synthesized. Uniforms and colors are **not researched**.
Target style, and who makes the final art, are undecided.

## 8. Playtest log

| Date | Who | Finding | Change |
|---|---|---|---|
| 2026-12-25 | Creator | Fun, difficulty feels right, won. Unclear at first how unit turns worked | Intro rule, arrows on units that can act, count on the end-turn button |

**Next: 3-5 friends who have not seen it.** Watch or ask:

1. Where did you get stuck in the first two turns?
2. Did the cards add to the battle or interrupt it?
3. What do you remember about the battle? (Ask the next day.)
4. Would you play another one?

## 9. Roadmap (proposed, not committed)

1. Friends' playtest, then fix what confuses people.
2. **El Memiso (1844):** small map, using height and boulders. Research first; the boulder story is not yet sourced.
3. Later candidates: Beler, Las Carreras, Santomé, then the Restoration War against Spain.

Each new battle needs a fact file before any map or card, and one mechanic of its own.

## 10. Open questions

- Final title.
- Where to host it.
- Free, funded or paid?
- Do battles link into a campaign with units or story carried over?
- English version for the diaspora?
- Which historian can review it?

## 11. Risks

| Risk | Response |
|---|---|
| Wrong or one-sided history | Fact files, visible status on cards, historian review, original documents |
| Art cost | Reuse tiles and units across battles; settle the style after playtests |
| Too many battles too soon | One battle at a time, each playtested |
| Cards feel like homework | Keep them short, tied to events, and test it |
