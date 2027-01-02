# Game Design Document

Working title: **Batallas Dominicanas** · Status: playable and public, one battle of five on the map · Updated: 2027-01-02

This file records what the game is and why. Exact numbers live in `src/engine.ts`; if they disagree, the code is right
and this file needs an update. Historical claims live in `docs/`.

## 1. Vision

A turn-based tactics game about Dominican historical battles, where players learn the history by using it to win.

**Pillars**

1. **History is the mechanic.** What decided the real battle should decide the game. If a fact can be played, don't just tell it.
2. **Accurate and honest.** Every claim has a source and a status. We say when something is disputed.
3. **Proud, not sanitized.** Told from the Dominican side, in plain words.
4. **Easy to pick up.** Opens in a phone browser, nothing to install, one battle in one sitting.

**Not now:** campaign, multiplayer, accounts, level editor, native apps, English version. Revisit after battle 2.

**Session length (target, unmeasured):** 15-20 minutes for a first win.

**Audience (assumption, to test):** Dominicans at home and abroad who like casual games; later, students and teachers.

## 2. Decisions

| Decision | Why | What we give up |
|---|---|---|
| Turn-based tactics, in the style of Advance Wars | Terrain and position teach how battles were won; should need far less art than a Metal Slug-style shooter and less engineering than an RTS (judgment, not costed) | Slower start, rules to learn, less instant thrill |
| Browser game. The source is strict TypeScript, built with bun into plain JavaScript; no libraries in the page | Shareable by link, runs on phones; the compiler catches mistakes before a second battle multiplies them | App store presence, engine tooling |
| Made for Dominicans; no store release planned (creator) | The point is that people here know this history | Reach and income |
| Spanish first | It is the players' history and language | Diaspora players who read only English |
| Santiago's map is 13 x 14, with forts of 3 x 3 | Room for the diagonal art: on the first map, 9 x 12, the drawings would cover each other | On a phone the whole map does not fit at a comfortable size: the player drags and zooms |
| Two views of the same battle: diagonal, and from above with one square per unit | The diagonal looks best, but in a crowd soldiers cover each other and targets are hard to pick | Every new drawing and animation has to work in both |
| No randomness in combat | The forecast is exact, so losses come from choices, not dice | The same moves always give the same battle, which limits replay |
| Santiago as the first battle | Natural defense map with distinct units and two flanks | Defense only; says nothing yet about attacking |
| Santiago is the battle to learn on, the first of a series (creator, 2026-12-29) | New players should finish it and want the next one | Harder ideas wait for later battles |
| Hosted on GitHub Pages, published by `.github/workflows/publicar.yml` | Free, updates on push to `main` if types and tests pass: https://samueldaviddelacruz.github.io/batallas-dominicanas/ | Repo must be public; a push that fails the checks leaves the last good version live |
| History cards never interrupt the battle | The creator found popups broke the flow | Cards are easier to ignore; the playtest must check whether people read them |
| A selected unit shows its move and attack range; cannons also show grapeshot range | Players could not tell how far a cannon fires | Busier map while a unit is selected |
| A menu of orders for the selected unit: Mover, Atacar (cannons: Metralla and Bala) and Esperar. Hovering or tapping an order shows only its range; one with nobody in reach is gray and says why. Tapping the map directly still works | Players did not know what a unit could do; the map's colors had to be guessed | Bala is not offered up close because it would always be worse |
| The menu never covers squares the unit can reach: beside the unit on wide screens, a row in the panel on phones | On a phone, the first version hid the squares players wanted to tap | Less room for text in the phone panel |
| With a mouse, the square or enemy under the pointer is highlighted and the panel shows how the attack would end. Enter picks it, and Enter again confirms. Inspired by Final Fantasy Tactics | Seeing the result before choosing is what makes an exact forecast useful | Phones have no hover: they see it after the first tap |
| Each kind of unit is a class that plays differently, and a battle only uses the classes its sources support (creator, 2026-12-26) | Classes are a big part of what the creator loved in Final Fantasy Tactics Advance; here they also teach who fought and how | A battle cannot borrow a fun unit that was not there. Recruiting soldiers and keeping them between battles is a possible extra, after battle 2 |
| On phones, the first unit you select brings a one-time hint for the top view; the battle still starts in the diagonal view | The top view is much easier to tap, and not even the author had noticed it; the diagonal view makes the better first impression | One more hint. If players still miss it, start phones in the top view |
| The grapeshot rule is on the start card, and Toño calls it out, with the cannon marked, the first time enemies start the player's turn within its reach (once per battle, not if already used) | A player lost because they noticed the rule too late; a rule that decides the battle must be taught before it matters | One interruption per battle, also for players who know it |
| History answers a question the player already has: a button on some units ("¿Por qué metralla?"), and "Tu batalla y la real" on the final screen | Curiosity at the moment of play should teach better than text nobody asked for (idea to test) | More text to source and maintain; a longer final screen, so its cards start closed |
| The turn panel always shows how to lose and how many forts have fallen | After several games, the creator still had to ask what makes you lose | Less room in the panel on small phones |
| The story is told on the battle map, through Toño, an invented gunner's helper: short scenes at natural breaks, and one-line bubbles that never stop play. Modeled on Final Fantasy Tactics | Players may care more about a person than about facts; replaces most of the intro text (idea to test) | A second voice next to the cards; lines to write for every battle |
| Every battle has its own witness, and Toño belongs to Santiago. An unnamed "nosotros" voice tells the game's intro (creator, 2026-12-31) | One gunner's helper cannot have been at every battle; "we" can speak for all of them | Players meet someone new each time, so no character grows across battles |
| Battles are chosen on a map of the country, linked to a list. Those not built yet show their date and a short text, marked "Muy pronto" (creator, 2027-01-02) | The war happened all over the country; the map shows it at a glance and gives players somewhere to go after winning | Four promises on screen. The border drawn is today's, and says so |
| Tapping a Haitian unit shows where it can move and attack next turn, without controlling it | A playtester asked for it: it feeds the strategy | Fewer surprises; the player still has to guess what the unit will choose |
| A strength bar shows only on units that are hurt, selected or in reach, and sits above the head | Full bars said nothing and hid the figures when zoomed out; at the feet, a bar covered the face of the soldier in front and looked like his; inspired by Final Fantasy Tactics Advance | Uniforms tell the sides apart first; the bars match the panel (green for Dominicans, red for Haitians) |
| Upcoming waves are hidden | Not a deliberate choice yet; see open questions | Players can be surprised |

**What would reopen the genre choice:** if most playtesters quit before turn 5, or would not play a second battle.

## 3. Tone and history rules

- Name the opponent plainly: the Haitian army, the Haitian occupation. No euphemisms.
- The opponent is competent. Beating a serious army means more.
- Include the awkward facts on the Dominican side too.
- Characters may be partisan. The narrator sticks to facts.
- Test for every line: "Is it true, or would this person have said it?"
- Invented dialogue is never presented as a quote.
- Toño is invented and labeled so. He may be afraid, proud or wrong. Real people speak only in scenes, labeled "Diálogo recreado", never in bubbles.
- Scenes: about five lines, 140 characters each, always skippable, not repeated on a retry. The ending does repeat, because it has a choice. `bun run test` checks labels and length.
- Every card has a row in the battle's fact file. `bun run test` fails if the badges differ. The battles on the map follow the same rule (`docs/mapa.md`).
- A card's badge is the status of its **weakest** claim:

| Badge | Meaning |
|---|---|
| Documentado | At least two independent sources agree, or a document from the time, quoted word for word, reports what its author saw. One side's casualty figures do not count. Wikipedia in two languages counts as one |
| Una sola fuente | Found in only one source, even a good one |
| En debate | Sources conflict, or a figure comes only from one side |
| Tradición | Often repeated, but the source we read does not say where it comes from |

**Review gate.** Sharing the link with friends is fine while the "not reviewed" notice stays in the game. Posting it on social
media, or sending it to schools or press, waits for a historian's review. The link is public, so friends can forward it.

**When a claim is wrong.** Reports come in through the link in *Fichas* (GitHub issues) or directly. The owner decides. Card,
fact file and badge change in the same commit. If a claim loses its only source, the card comes out.

## 4. Core loop

1. Choose a battle on the map of the country. Watch its opening scene (or skip it), then read the field and the incoming attack.
2. Act with any units you choose: each may move, attack, or both, once per turn. Using them all is optional.
   *Deshacer* takes back moves one at a time, newest first. An attack or the end of the turn makes earlier moves final.
3. End the turn; the opponent moves and attacks.
4. A first-time event adds a short history card without stopping play: in the side panel on wide screens, behind a tappable strip on phones. Cards left unread on a phone appear on the final screen, where every card is a title that opens on tap.
5. Some units offer an optional history question when selected. Its answer carries the badge of the matching card.
6. Win or lose, compare your battle with the real one and see what really happened. Winners also make a closing choice, and their battle gets a flag on the map of the country, which the browser remembers.

## 5. Rules

**Combat.** Damage depends on unit type, remaining strength (out of 10) and the defender's terrain. Adjacent survivors
strike back, except against a charge; artillery never strikes back. Dominican units on a fort or in the city recover 1 strength per turn;
the game says so when one is selected there.

| Unit | Move | Range | Attack | Special |
|---|---|---|---|---|
| Infantería | 3 | 1 | 5 | |
| Granaderos | 3 | 1 | 6 | Haitian side only for now |
| Caballería | 5 | 1 | 6 | Weaker against andulleros |
| Andulleros | 4 | 1 | 5 | Charge: attacking after advancing 2+ squares gives +4 and no return strike |
| Artillería | 1 | 3 | 4 | Cannot move and fire. Within 2 squares: grapeshot, +5 and 4 damage to enemies next to the target |

| Terrain | Move cost | Defense |
|---|---|---|
| Sabana, camino | 1 | 0 |
| Monte | 2 | 1 |
| Foso, cementerio, ciudad | 1 | 2 |
| Fuerte | 1 | 3 |
| Río | 3 | -2 (takes more damage) |
| Muralla | cannot be entered | - |

A fort is a ring of walls with the cannon in the centre, an opening at the front and another at the back. Cannons fire over the walls.

The two-fort loss is checked after every action, not only at the end of a turn. Cavalry's weakness applies when it attacks andulleros.
The damage formula is `hit()` in `src/engine.ts`.

**Opponent AI.** Cavalry leaves the map at the first Dominican cannon shot. From turn 6, units on the left march to the right before attacking again. Enters the city if it can; otherwise makes the best attack in reach; otherwise advances on the city.

## 6. Battle 1: Santiago, March 30, 1844 (built)

- **Length:** 10 turns of 30 minutes, noon to 5:00 p.m.
- **Win:** hold until 5:00 p.m., or defeat every unit after the last wave arrives.
- **Lose:** a Haitian unit enters the city, or they hold two forts at once. The turn panel shows both rules and the count; a captured fort gets a red outline, an ✕ and a warning.
- **Waves (following Imbert's report):** turns 1, 3 and 4 on the left. On turn 6 the survivors there break off to join a new attack on the right; the main assault on the right comes on turn 7.
- **What it teaches:** why closed columns failed against grapeshot, and how the defense held first the left, then the right.
- **Scenes:** opening (Toño, Imbert, López), the shift to the right on turn 6, and the truce. Toño also comments on seven moments of the battle.
- **Ending:** the envoys meet in the middle of the savanna, and the player chooses whether to show the forged leaflet. The final screen says which choice matches the tradition. The choice is flavor: both options lead to the same retreat.
- **Facts, conflicts and invented parts:** `docs/santiago-1844-fuentes.md`

**How much of the history is actually played**

| Fact | In the game | Notes |
|---|---|---|
| Grapeshot against closed columns | Mechanic | Decides the battle: without the rule, careful bots fall from 94.5% to 13% wins. A careful bot that never fires up close wins 34%; the test fails above 45%, so the lesson cannot fade unnoticed |
| Three attacks on the left, then all on the right, noon to five | Mechanic | Waves and clock, from Imbert's report |
| Andulleros' charge | Mechanic | Helps without deciding: careful bots win 88% without it instead of 94.5%. Beras (1962) reads the real charge the same way |
| Drownings in the Yaque | Card only | Opponents avoid the river |
| Cavalry fled when the guns opened fire | Mechanic | The player's first cannon shot drives off all remaining cavalry |
| Biggest gun at fort Dios, smallest at Libertad | Mechanic | +1 and -1 attack |

**Difficulty target:** a battle to learn on. Most first-time players should win, but doing nothing must lose.

**Balance (`bun run test`):** careful bot 94.5% wins, reckless 90%, doing nothing always loses. The test fails outside 90-100%
and 75-95%. Both bots only act when they can attack; they never plug gaps or retreat, lose more than 4 units on average, and never won
without losing any. These numbers catch big changes; they do not show how people do.

## 7. Art and sound

Four looks, each with its own job:

| Where | Look | Made with | Notes |
|---|---|---|---|
| Battle | Pixel art from a diagonal, plus a view from above | PixelLab and our own scripts; drawn by `src/campo.ts` | `docs/plan-arte-en-el-juego.md`, `docs/arte-*.md` |
| Game intro | Oil paintings in the style of the period, moved in layers | AI image tools and our own scripts | `docs/intro-guion.md` |
| Panels, cards and bubbles | Worn paper and pen lettering | Our own scripts | `docs/arte-papeles.md` |
| Map of battles | Ink on old paper, with small pixel art pieces | Our own script | `docs/mapa.md` |

**How a new unit gets made:** research brief in `docs/` first (what we know, what we do not, what we guess), then one approved
figure, then its views and animations. The guesses stay written down, so a historian can correct them.

**Built for Santiago:** infantry, grenadiers, cavalry, andulleros and cannon crews, animated; forts, houses, ruined church, cemetery,
river, ditches and plants; figures and portraits for the people in the scenes.

**Sound** (`docs/sonido.md`): synthesized by our own scripts. Eight effects, the sound of the field, one battle piece in three layers that
follow the turns, a guitar piece for the title and map, and two endings. Sound follows what is on screen: one figure sounds like one person.

**Accessibility:** the title, the map of battles and the dialogs work with a keyboard. The battlefield needs touch or a mouse to
choose units, and does not work with a screen reader; accepted for now. Movement is reduced if the device asks for it.

## 8. Playtest log

| Date | Who | Finding | Change |
|---|---|---|---|
| 2027-01-02 | Creator | Also wanted to pick battles from a list, not only on the map | List beside the map, each one moving the other |
| 2027-01-01 | Creator | "Mover" with a cross was a confusing way to go back | Back arrow and "Volver" |
| 2027-01-01 | Players | On a phone, the orders covered squares they wanted to tap; units that had already acted were hard to tell | Orders moved into the panel; units that acted are more faded, and say so when tapped |
| 2026-12-31 | Player | Lost after noticing the grapeshot rule too late | The start card states it and Toño calls it out |
| 2026-12-31 | Player | Found it hard because little is explained | Menu of orders with ranges |
| 2026-12-31 | Players | Several liked the intro | None |
| 2026-12-31 | Creator | Had not noticed the view from above, which makes tapping on a phone much easier | One-time hint on phones |
| 2026-12-31 | Creator | Strength bars looked like they belonged to the soldier in front | Bars above the head, only when they matter |
| 2026-12-30 | Player | Wanted to know where an enemy can move and attack | Tapping a Haitian unit shows it |
| 2026-12-29 | Creator | Could not pick targets in a crowd | View from above, wider squares, crosshairs on enemies in reach |
| 2026-12-29 | Creator | Moved a unit to the wrong square by mistake, on a computer | *Deshacer* button; watch for misclicks in the friends' playtest |
| 2026-12-26 | Creator | Played with Toño's scenes: good, but his last line gave away that the battle was almost over | Line no longer mentions the time |
| 2026-12-26 | Creator | Did not know what makes you lose | Losing rules and fort count in the turn panel, captured forts marked, healing explained |
| 2026-12-25 | Creator | Reworked battle: cavalry flight and the shift to the right were clear; won with one unit left | None; watch whether others find the end too tight |
| 2026-12-25 | Creator | Card popups interrupt the flow | Side panel and phone strip |
| 2026-12-25 | Creator | Card strip went blank after resizing the window | Strip always keeps the latest card |
| 2026-12-25 | Creator | No way to see how far a unit can attack | Range shown on the map |
| 2026-12-25 | (sources) | Imbert's report contradicted our attack order, cavalry and cannon name | Battle reworked to follow it; difficulty kept close to the version the creator liked |
| 2026-12-25 | Creator | Fun, difficulty feels right, won. Unclear at first how unit turns worked | Intro rule, arrows on units that can act, count on the end-turn button |

The comments from players so far came from casual chats. They do not answer the questions below.

**Next: 5 friends who have not seen it.** Do not explain the rules.

- **Before:** What do you know about the battle of March 30?
- **Right after:** Where did you get stuck? What makes you lose? Did you open any history cards or unit questions during the battle, and why or why not? Who is Toño? Did you skip his scenes? Would you play another one?
- **Next day:** Why did the Haitian attack fail? What else do you remember, and did you know it before?
- **Write down:** phone, minutes played, won or lost, turn reached, tries.

**Bar for moving on (proposed):** 3 of 5 explain the cannon fire into packed columns unprompted and did not know it before, and
3 of 5 would play another battle. If not, rework Santiago before starting battle 2.

## 9. Roadmap (proposed, not committed)

The map of battles came first, before El Memiso, so that Santiago stops looking like the whole game.

1. Friends' playtest, then fix what confuses people.
2. **El Memiso, research:** García and the French consul both mention stones (Beras 1962, p. 49; the consul as hearsay). The day, the terrain and the troops still need sources. Decide whether it plays as defense or ambush.
3. **Move battles into data files.** The list of battles already is one (`src/misiones.ts`), but the rules in `src/engine.ts` are still Santiago's. A battle file needs: map and terrain, sides, units, waves, win and
   lose rules, opponent's goal (now always the city), clock, cards and their triggers, intro and ending. Santiago must play the same after.
4. **El Memiso, build:** needs height, which the rules do not have yet, and boulders.
5. Later: Azua, Las Carreras and Santomé are already on the map. Other candidates: Tortuguero (naval; we have Cambiaso's ship's log), Beler, then the Restoration War against Spain.

Each new battle needs a fact file before its battlefield or its cards, and one mechanic of its own.

### Screens around the battles (creator's plan, 2026-12-31)

First tap → game intro → title → missions → mission intro → battle → "Tu batalla y la real" → back to missions. Options open from the title. Built: everything on this line, with one battle to play.

| Screen | Idea |
|---|---|
| First tap | Browsers block sound until the player touches the page |
| Game intro | Built: plays after the first tap of a new player, about 2.5 minutes. Eight period-style oil paintings moved in layers, narrated by an unnamed "nosotros" voice (`docs/intro-guion.md`). Can be skipped at any moment and replayed from the title. Each battle then has its own witness |
| Title | Built: name, moving landscape, music, play, options; tapping the flag explains why it differs from today's |
| Options | Built: volume. Missing: text size, less movement, erase progress, credits and sources |
| Missions | Built: a map of the country with a list beside it, in order of real dates; on phones, the map and one card. Later, with more battles: group them by campaign |
| Mission intro | Who is coming and why the place matters, then the scene on the field. Built for Santiago. Idea: a few illustrated slides before and after, in the intro's oil style |
| Gallery (later) | The flag and the coat of arms, 1844 beside today, unlocked by winning battles. Later battles may need a different flag (`docs/bandera-1844.md`) |

## 10. Open questions

- Final title. **Batallas Dominicanas** for now (creator, 2026-12-31).
- Should the river be playable, or stay as a card?
- Should players see the next wave in advance?
- Should weakened Haitian units retreat? With careful play, the truce now comes with 10 to 12 Haitian units still on the field (automatic players, 200 games).
- Should the truce include a real decision, clearly labeled as a "what if"?
- Do battles link into a campaign, with a short story between them or soldiers the player keeps? Needs a second battle first.
- Should players be able to leave a battle halfway and go back to the map? Today they have to finish it or reload the page.
- Which historian can review it?

## 11. Risks

| Risk | Response |
|---|---|
| Wrong or one-sided history | Fact files, badges checked by a test, correction process, historian review, original documents |
| Art cost | The way to make a unit is known. The slow part is researching each new uniform; reuse ground and units across battles |
| Players have fun but learn nothing | Playtest bar in section 8 |
| Too many battles too soon | One battle at a time, each playtested |
| Cards feel like homework, or nobody opens them | Keep them short, tied to events, never blocking; ask playtesters whether they read them |
