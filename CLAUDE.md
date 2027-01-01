# Working on Batallas Dominicanas

A browser tactics game about Dominican historical battles. The game, code names and comments are in Spanish; this file
and `GDD.md` are in English. `README.md` says where things are; `GDD.md` says what the game is and why.

## Commands

- `bun run check`: types. Checks everything, then `src/` again without Bun or Node types.
- `bun run test`: rules, balance, history labels, and whether `js/` is up to date.
- `bun run build`: run it after changing `src/`, `style.css` or `index.html`. Never edit `js/` by hand.

Pushing to `main` publishes the game. Commit or push only when asked.

## Code practices

Defaults, not laws. If one clashes with the style already here, follow the code and say so.

### Make illegal states unrepresentable

- If two values must agree, make them one value. Use a union with one case per real situation, each carrying only its
  own data. Examples: `Turno` and `reparto` in `src/ui.ts`, `Forecast` and `Outcome` in `src/engine.ts`.
- A group that exists or not as a whole is one object or `null`, not several nullable variables.
- When one case excludes a field, say so with `?: never`. Example: `Habla` in `src/campo.ts`.
- Add each new impossible case to `tests/imposible.test.ts` with `@ts-expect-error`.
- When a rule changes, change the type first and let the compiler list what to fix.

### Let the compiler find what is missing

- End a chain over a union with `satisfies never`, so a new case does not compile until it is handled.
- Use `Record<Union, …>` for data every member needs (portraits, texts, sheets), not a list or an optional lookup.
- What types cannot prove (a fort's name sits on a fort tile) gets a test. Example: `tests/mapa.test.ts`.

### Be precise

- Find things by a fixed identity, never by displayed text: `u.quien === 'lopez'`, not the unit's name.
- No loose strings: use literal unions, `keyof typeof`, or a template type such as `Clave` for map squares.
- Use `null` for "none", not `-1`, `0` or `''`. Add an optional property only when "missing" has a clear meaning.
- No `any`. Use `unknown` for outside data and validate it once, where it enters. Example: `leeVolumen` in `src/sonido.ts`.
- Prefer annotations and `satisfies` to `as`. If an assertion is unavoidable, hide it inside a well-typed function.
- No `enum`, `namespace` or constructor parameter properties (`erasableSyntaxOnly` is on). Keep every strict option on.

### One place for each thing

- Each rule and number lives once, in `src/engine.ts`; the interface asks for it. Example: `conMetralla`.
  Exception: some texts say "2 casillas" by hand, so change them with `METRALLA.alcance`.
- `src/engine.ts` knows nothing of the screen; `src/campo.ts` draws and knows nothing of turns or rules.
- Comments explain why, or give a unit or a limit. They do not repeat the type.

### Know when to stop

- Do not wrap every number and name in its own type, or write clever types that are harder to read than the bug they stop.
- Report only real problems, and prove them: make the mistake on purpose and see whether anything catches it.

## Before calling a refactor done

1. `check` and `test` pass, and the win rates printed by `tests/sim.test.ts` have not moved.
2. If `src/engine.ts` changed, play the old and new rules side by side and compare the results.
3. Play it in a browser: a full battle, plus whatever part of the screen was touched, on a phone size if layout changed.

## History

No claim enters the game without a source and a status in `docs/`. See section 3 of `GDD.md` for tone.
This repo is public: no private messages, friends' names or personal details.

## Where the practices come from

Chosen for this game from *Effective TypeScript*, 2nd ed. (Dan Vanderkam), and
[Making illegal states unrepresentable](https://fsharpforfunandprofit.com/posts/designing-with-types-making-illegal-states-unrepresentable/) (Scott Wlaschin).
