# Adventure engine, seven adventure-only words and the eight Maze levels (FEAT-1)

Adds `src/logo/adventure/` (words, level types, `AdventureWorld`, `playLevel`, `checkAdventure`, eight Maze levels). Adds an optional `{ words, allow }` argument to `parse` and an optional `WorldHost` to `run`. Without those arguments the language behaves as before. The coder's commit message records typecheck, lint and 1704 passing tests (1666 old plus 38 new). I did not re-run the suites, as instructed. The change matches design section 11 FEAT-1 and sections 3-8 as far as FEAT-1 reaches. The only differences are small and are listed below.

Watch for: the `allow` error message lists canonical names (`FORWARD`) where a child types `FD` (likely, minor). Nothing blocks.

**Verdict**: APPROVED

## High-level view

The seven words live in a private lookup map passed to the parser for one parse. They are not in `PRIMITIVES`. Studio, saved programs and the translator never see them. A child's own `TO JUMP` wins inside the adventure because the words are treated like `LATE_WORDS`.

The interpreter change is one optional `world` host. `FORWARD BACK RIGHT LEFT` and any other command go to the host only when it is present. The host returns a grid-snapped pose. A win ends the plan with a `LevelEndSignal`, and a loss is a `LogoError`.

All rules (beats, enemies, fire, shields, boots, gates, cages) are pure functions of the beat number. There is no randomness and no clock. Every Maze level has a reference, a naive plan, a wasteful plan and a breadth-first solvability check in the tests.

FEAT-1 contains no progress storage, no UI and no AI. `gio.adventure` and the `/privacy` entry belong to FEAT-2 and are correctly absent.

<details>
<summary>Issues (3)</summary>

1. **Allow-list message uses canonical names (likely, minor)** — `gate()` in `parser.ts` prints `FORWARD, RIGHT, ...` while kids type `FD`, `RT`. Print the short alias, or follow the design's "isn't part of this adventure. Gio walks with FD and turns with RT." wording, in FEAT-3/4 when the message is shown.
2. **Design par for maze-03 is 8, code says 7 (confirmed, informational)** — the reference plan in the design has 7 commands, so the code is right and the design example miscounted. Correct the design text.
3. **Plan-time words gated on the canonical name only (possible)** — if a later level lists an alias in `allow`, `gate()` will reject it. `validateLevel` should be checked for canonical names when worlds 2-7 are added in FEAT-7/8.

</details>

<details>
<summary>Details</summary>

## Name isolation and a child's own TO

`parse(source, { words })` consults the adventure map first and falls back to `lookupPrimitive`. `isLate()` treats every adventure word like a `LATE_WORDS` entry, so `parseProcedure` accepts `TO JUMP` and `parseStatement` and `parseExpression` prefer the child's arity when one exists. This is the design's rule. The tests cover the three cases that matter. `SWIM` is unknown in plain `parse`. A saved `TO JUMP FD 10 END JUMP` is unchanged in Studio. Inside the adventure the child's `JUMP` wins. A further test checks that none of the seven words is in the global `PRIMITIVES`. `ADVENTURE_WORDS` is not referenced from `primitives.ts`, `translate.ts` or the highlighter, so the Python tab, AI prompt and tutor cannot see it.

## Interpreter hook

Every changed line in `interpreter.ts` is guarded by `this.world` or sits in the `default` branch that used to throw "don't know how to". With no host the result is byte for byte the old behaviour, and the 1666 old tests are the regression net. With a host, the returned pose is copied to the turtle state and the usual `move`/`turn` events are emitted, so line highlighting still works. A loss raised as a `LogoError` is wrapped in `LogoRunError` by the existing path, and `playLevel` turns it into the outcome. Procedures and loops stop at once on a win through `LevelEndSignal`, which is tested. Limits are `maxOps 20_000` and `maxEvents 5_000`, plus `MAX_BEATS` in the world, as in design 4.3.

## Rules in AdventureWorld

Movement is checked one cell at a time, so a gem is picked up on the way through and a rock stops `FD 150` at the first rock. A turn takes no beat. Enemy hits count a shared cell or a swap. The shield absorbs one hit and gives one safe beat. `AHEAD` follows the design's priority order and looks at the cell as it will be one beat later. A win is checked after the beat advances, so a hit on the goal cell is not a win. This matches 4.5. `clone()` and `key()` are used by the solver and are cheap and deterministic.

## Maze levels, solutions and stars

All eight levels are plain data with `allow` lists that leave out `REPEAT`, `IF` and `TO`, as section 5.1 asks. Each has a reference that wins with 3 stars at exactly `par`, a naive plan that fails with the stated reason (stop short, wrong turn, rock, edge), and a wasteful plan that wins with exactly 2 stars. Four levels also have a plan that skips a gem and gets 1 star. The tests run a breadth-first search over the real `AdventureWorld` for every map and check par is reachable. They also run 300 random plans per level twice and compare traces, reject `RANDOM`, and check that an endless plan ends as `tired`. The fix level `maze-05` starts from a losing plan and the reveal hints are prefixes of the references. Solutions are kept under `tests/`, so they are not shipped to the browser.

## Checks for no mocks, no stubs, no JavaScript, no AI

A scan of added lines for TODO, FIXME, stub, placeholder, mock, `eval`, `new Function`, Bedrock, OpenAI and storage finds only the comment "no AI" in the `Level` type. Plans are parsed by GIO's own parser and run by GIO's own interpreter. No AI output is executed and nothing calls a model.

</details>

<details>
<summary>File map</summary>

Full diff: `git -C  diff master...HEAD`

- `src/logo/adventure/words.ts`: seven words, `AHEAD`/`HERE` vocabularies.
- `src/logo/adventure/level.ts`: `Level` types, legend, grid-to-turtle coordinates, `validateLevel`.
- `src/logo/adventure/world.ts`: `AdventureWorld` simulation.
- `src/logo/adventure/play.ts`: `playLevel`, `checkAdventure`, stars, sensing typo check.
- `src/logo/adventure/levels/maze.ts`, `levels/index.ts`, `index.ts`: Maze data and exports.
- `src/logo/parser.ts`: `ParseOptions`, `lookup()`, `isLate()`, `gate()`.
- `src/logo/interpreter.ts`: `WorldHost`, `LevelEndSignal`, hooks.
- `src/logo/index.ts`: type exports.
- `tests/adventure.test.ts`, `tests/solutions/adventure.ts`, `tests/helpers/adventure-solver.ts`: 38 new tests, references, naives, solver.

</details>
