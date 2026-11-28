# Design: Gio's Adventure, a game you play with code

Read-only design investigation for ROADMAP "Fun features" item 9 (item 4, Maze mode, is merged in as the first world). Nothing in the repo was changed. Repo state read: `main` at `bac235b` (1666 tests in 38 files per the last commit message) and the `responsive-layouts` worktree at `` (HEAD `e89f3a2` plus uncommitted edits to `Studio.tsx`, `BlocksEditor.tsx`, `LogoEditor.tsx`, `CommandShelf.tsx`, new `block-tree.ts`, `key-row.ts`, `CommandKeyRow.tsx`).

Hackathon compliance check at session start: `.kiro/` exists and is not in `.gitignore`, `LICENSE` exists, `README.md` names the Resurrection category, `.env` is ignored. No failures.

---

## 1. Summary answer

**Build Gio's Adventure as a separate, turn-based puzzle game on a grid that runs real Logo through the existing interpreter.** The child writes a plan (blocks for Little Turtles, typed Logo for Turtle Coders), presses Go, and Gio carries it out one cell at a time on a small map. The game is won by what happens in the world (reach the flag, collect gems, free a caged friend), not by matching a drawing.

Ten decisions carry the design.

1. **One engine, no new language.** `FD`, `BK`, `RT`, `LT`, `REPEAT`, `IF`, `IFELSE`, `MAKE`, `TO` and `STOP` keep their meaning. A grid cell is **50 turtle units**. `FD 100` is two steps. Turns are multiples of 90. This keeps the "faithful to Logo" principle and makes everything learned transfer to Studio.
2. **Seven new words, only inside the adventure.** Commands `SWIM`, `JUMP`, `FREE`, `REST`. Reporters `AHEAD`, `HERE`, `GEMS`. They are registered through a new optional parser argument, not added to the global `PRIMITIVES`. In Studio, saved programs, the Python/JS translator, the AI prompt and syntax highlighting see no change, and a child's own `TO JUMP` keeps working everywhere.
3. **Sensing returns a word, not a yes/no.** `IF AHEAD = "water [SWIM]` works with the existing `=` operator and needs no `NOT`, `AND` or `OR`. `<>` already exists for "is not".
4. **Deterministic by construction.** No `RANDOM`, no real time. Enemies and fire follow fixed routes that depend only on the beat count. A level result is a pure function of `(level, code)`, so tests can prove it.
5. **Scoring is three stars.** One star for finishing. Two for finishing with every gem. Three for every gem **and** at most `par` commands, counted with the existing `commandCount`. Hints never change stars.
6. **Progress is separate.** New key `gio.adventure`, new pure module, never importing `path/state.ts`. It cannot touch `gio.progress`, `gio.path` or any stage, review or skill-check record. Friends and stickers go through the existing `applyEvent` in `rewards.ts`, which is already idempotent, so nothing is double counted.
7. **A trapped friend is the existing garden friend for the idea the level teaches.** Freeing Olly in the woods uses `REPEAT`, so the existing unlock rule (`FEATURE_FRIEND`) grants Olly. No new friends are invented, and friends are filtered by age mode as in `FRIENDS[].modes`.
8. **Seven worlds, 44 coder levels and 36 little levels** (full table in section 5). The Maze world ships first with 8 coder and 6 little levels.
9. **Reached by a new `/adventure` route** (lazy chunk, precached automatically) and a "Play" button in the Studio header. The server's `spaFallback` already serves `index.html` for any extension-less path, so no server change is needed.
10. **Eight ordered FEATs** (section 11). The first three need nothing from the responsive branch. The Little blocks FEAT and the device-check FEAT must wait for that branch to merge, because they edit `BlocksEditor.tsx` and use its helpers.

Biggest risks: scope of hand-authored levels (80 levels, each needing a winning and a failing reference program), merge conflicts with the responsive branch, and friction from "steps of 50". Mitigations are in section 12.

---

## 2. Evidence from the code

### 2.1 Interpreter and language (`src/logo/`)

- `interpreter.ts`: `class Interpreter` is a pure program-to-events machine. State is `TurtleState {x,y,heading,penDown,color,size,visible}`; heading 0 is up, clockwise; `move()` uses `sin/cos`. `RunOptions` has `limits` and `random` only, so a world model needs a new optional field. `execCommand` has a `default:` that throws "I don't know how to X yet", and `evalReporter` has the same, which are the two natural hook points. `GameOverSignal` and `StopSignal` already show how to end a run from inside nested calls. `runSession`/`press` keep the interpreter alive for `WHEN` handlers.
- `primitives.ts`: `SPECS` is the single registry (name, aliases, arity, kind, help). `GAME_KEYS`, `TICK_MS = 100`. Words already used and therefore **not available** as new names: `FORWARD BACK RIGHT LEFT PENUP PENDOWN HOME CLEARSCREEN CLEAN SETPENCOLOR SETPENSIZE SETBACKGROUND SETHEADING SETXY SETX SETY ARC CIRCLE HIDETURTLE SHOWTURTLE PRINT DOT SHOW GAMEOVER PLAY SETTEMPO WAIT FRAME RANDOM REPCOUNT SQRT SIN COS HEADING XCOR YCOR DISTANCE SENTENCE` plus `TO END REPEAT IF IFELSE MAKE STOP WHEN`. `SWIM JUMP FREE REST AHEAD HERE GEMS` are all free.
- `parser.ts`: `lookupPrimitive` is called in four places (`parseProcedure` name check, `parseStatement`, `parsePrimary` for reporters, `unknownWord` via `allPrimitiveNames`). `LATE_WORDS` (`PLAY SETTEMPO WAIT FRAME`) is the existing pattern for "a program that teaches its own `TO FRAME` keeps meaning its own FRAME". Reporter arguments are parsed with `parseAdditive`, so a zero-arity reporter such as `AHEAD` followed by `= "water` parses as a comparison. `IF` requires a boolean (`interpreter.ts` case `'if'`). `evalBinary` for `=` and `<>` compares non-numbers case-insensitively through `formatValue(...).toUpperCase()`, so `AHEAD = "rock` works as is.
- `lexer.ts`: `WORD_CHAR` allows `?`, so Logo-style `PATH?` names would lex. They are not used here (see 4.2). Quoted words are upper-cased in `text` and kept in `raw`.
- `blocks.ts`: `Block` union has no `if`, `swim` or any sensing block. `toBlocks` returns `{ok:false, reason}` for `IF`, `MAKE`, `TO`, `WHEN`. `blocksToLogo` has an exhaustive `switch`, so every new block kind must be added there. `BLOCK_COMMANDS_HELP` is the AI's Little vocabulary.
- `quests.ts`: `checkQuest` compares drawings (`sameDrawing` in `compare.ts`), props with `CHECK_SEEDS`, `commandCount(program)` (REPEAT bodies counted once, procedure bodies counted), `features(program)` (`REPEAT TO INPUT MAKE IF RECURSION CIRCLE WHEN NEST`), `needs.hidden calls`. This is the closest precedent: hidden calls prove a parameter is used; adventure **variants** (4.6) prove `IF` is needed.
- `stages/little.ts`: Little Turtles quests only use block-expressible Logo on a stepper grid (forward in 10s up to 300, turns in 15s). `tests/solutions/*.ts` hold reference solutions and `CODER_B_NAIVE` holds naive answers that must fail (`tests/stages.test.ts`). The adventure reuses that exact pattern.
- `seeded.ts`: `mulberry32`, `CHECK_SEEDS`. The adventure does not need them because it forbids `RANDOM`.

### 2.2 UI

- `src/ui/App.tsx`: routes `/`, `/p/:slug`, `/certificate`, `/privacy`, `*`. `StudioGate` shows `ModePicker` until a mode is chosen. `mode.tsx`: `AgeMode = 'little' | 'coder'`, key `gio.mode`.
- `pages/Studio.tsx` (about 1260 lines): owns the editor, `Stage`, `GamePad`, quests, rewards. `start()`/`press()` from `logo/index.ts`, `TICK_MS` interval, `friendQueue` plus `FriendDialog` for new friends, `useRewards().record(event)`. Existing lazy imports: `lazy(() => import('../editor/PythonEditor'))`, `ReplayDialog`. Header button "Adventure map" (`aria-label` "Adventure map, N of M islands sailed") opens the **quest** map. This name will collide with "Gio's Adventure" (section 12, risk 4).
- `runtime/player.ts`: `Player` plays `TurtleEvent[]` on a canvas with `WORLD_HALF = 300` (world is 600 by 600, y up), `Speed` `turtle|rabbit|rocket`, `step/pause/finish`, `onLine` for highlighting. Adventure needs its own small player (no canvas) but reuses `Speed` and the callback style.
- `components/Stage.tsx`, `TurtleSprite.tsx` (Gio with shell stickers and mood), `GamePad.tsx` (56 px buttons), `GioMark.tsx`, `IslandArt.tsx` (scenes drawn in a 240 by 170 box, INK `#17261f` strokes at 0.35 opacity and width 1.2, rounded joins, `isle-ripple` water animation), `components/gio/FriendArt` (`FRIEND_ART`), `GardenArt`, `StickerArt`.
- `gio/catalog.ts`: nine friends. `modes`: `olly dot chip puff` are for both modes; `nutmeg hoot bree spindle hop` are `CODER` only. `gio/rewards.ts`: `RewardEvent` (`run-ok`, `quest-done`, `bug-fixed`, `logo-master`), `FEATURE_FRIEND` (REPEAT→olly, CIRCLE→puff, MAKE→nutmeg, IF→hoot, TO→bree, RECURSION→spindle, WHEN→hop), `applyEvent` ("Safe to apply twice: the second time earns nothing"), `withDay` adds one learning day per date.
- `path/state.ts`: `PathState` (quest stars gold/silver, sailed islands, reviews, tested, master). `parsePath` **drops unknown keys**, so adventure data stored inside `gio.path` would be lost. It must live in its own key. `path/worlds.ts` already exports a type named `World` (groups of coder stages). The adventure must not reuse that name in code (use `Realm`).
- Storage keys in use: `gio.mode gio.progress gio.path gio.rewards gio.certificate gio.firstWin gio.python gio.pythonReady gio.pwa gio.editKeys gio.draft gio.unsaved`. The Privacy page (`pages/Privacy.tsx`) lists them; a test already checks that.
- Offline: `vite.config.ts` plugin `gioServiceWorker` + `scripts/lib/sw-build.ts` precache **every** `assets/*.js|css` file plus public files, so a lazy chunk is cached with no extra work. `offline/cache-rules.ts` `route()` treats any extension-less navigation as `shell`. `src/api/middleware/static.ts` `spaFallback` serves `index.html` for any extension-less path outside `/assets /py /api`. Current offline budget: 16 files, 1,543,592 B raw, 816,168 B gzip, plus 15 percent. `check:offline` (`scripts/offline-check.ts`) opens `/privacy`, `/certificate` offline.
- Themes: `project-overview` lists four themes, but `styles.css` defines one light palette (`--green --sun --sky --grape --berry --coral`, Nunito, 28/20/14/10 px radii). No theme switch exists in `src/ui`. The adventure follows the existing single palette.

### 2.3 Responsive branch (`resurrection-responsive`)

- `src/ui/responsive/window-class.ts`: `WidthClass` `compact (<600) | medium (600-839) | expanded (840-1199) | large (>=1200)`; `layoutFor(w,h)` returns `'split'` when `w >= 840 && w > h` or when `isShortLandscape` (`w >= 600 && h <= 500`), otherwise `'stack'`. `isLitePerf` (saveData, 4 or fewer cores, 2 GB or less) selects a lighter look.
- `useWindowClass()` writes `data-width`, `data-layout`, `data-pointer`, `data-perf` on `<html>`. CSS switches on those, so one DOM tree serves every size. Call it once in `App`.
- `styles.css` tokens: `--safe-top/right/bottom/left` (env safe-area), `--touch: 44px` (48 px under coarse pointer), `--touch-lg: 56px`.
- `responsive/studio.css`: variables `--hdr`, `--controls-h`, `--dock-h`, `--pad-bottom`; classes `.studio-stage-pane`, `.action-dock`, `.dock-run`, `.bottom-sheet`, `.ask-fold`, `.gamepad`, focus mode `data-focus`. `components/ActionDock`, `haptics` (`haptic()`), `fullscreen.ts`, `zoom.ts`, `useKeyboardInset`, `CommandKeyRow` with `editor/key-row.ts` (`KEY_ROW`, `wordSnippet`).
- `scripts/lib/devices.ts`: `DEVICES` = Small Android 360x800, iPhone 14 390x844 (with notch insets), iPad mini 744x1133, iPad 820x1180, iPad Pro 1024x1366, Android tablet 800x1280, Desktop 1440x900; each portrait and landscape; `TOUCH_ALLOWLIST` (fewer than six entries). `scripts/lib/cdp.ts` launches headless Edge or Chrome over CDP. `scripts/device-checks.ts` assertions: `a` no horizontal overflow, `b-touch`, `c-text`, `d-safe-area`, `e-stage`, `f-dialog`, `g-calm`. `npm run check:devices` runs them over `scripts/lib/screens.ts`.
- `editor/block-tree.ts` (uncommitted): `getAt`, `update`, `insertInto`, `lineMap` treat **only `repeat`** as a block with a `body`. Any block with children needs those four functions generalised (section 8.3).

---

## 3. Game concept

### 3.1 What it is

A level is a small map (3 to 9 cells each way). Gio stands on a start cell facing a direction. The child builds a plan from the commands the level offers. **Go** runs the plan from start to end. Gio walks it step by step with the highlighted line moving in the editor. If the objective is met, the level is won. If not, Gio explains what went wrong ("Oof, a rock! Line 4") and the child edits and tries again. There are no lives, no timers and no penalty for trying.

### 3.2 How it differs from free drawing and quests

| | Free drawing (Studio) | Quests and stages | Gio's Adventure |
|---|---|---|---|
| Goal | Anything the child imagines | Make a drawing that matches a target | Change the world: reach, collect, free |
| Checked by | Not checked | `sameDrawing` against a target, plus `needs` | Simulated outcome of the plan |
| Many right answers | Yes | Shape must match | Yes, any plan that wins; stars rank by gems and command count |
| Output | Lines on a canvas | Lines on a canvas | A moving character in a scene |
| Progress | Rewards for running | Stars gold/silver, islands, reviews, skill checks | Own stars and worlds; shares only the idempotent friend and day rewards |
| Reading the world | Never | Never | Yes: `AHEAD`, `HERE`, `GEMS` |
| Debugging | Optional | "Bug hunt" quests | Every failed run shows where the plan broke |

It also differs from the existing `WHEN` games (real-time, key and tick driven, free of rules). The adventure is planning first, then watching, and every outcome is repeatable. A live arcade mode is left for later (section 13).

### 3.3 Core loop

1. Open a level. Read the goal chip ("Get Gio to the flag. Gems 0 of 3").
2. Build a plan.
3. Go (or Step through one command at a time).
4. Win: stars, a short celebration, optional friend freed, "Next level". Lose: a one-line reason, the line highlighted, "Try again" (the plan stays as typed).
5. After two failed runs in a row, Gio offers the first hint without being asked.

---

## 4. Rules and data model

### 4.1 Grid versus turtle coordinates

- A level has `W` columns and `H` rows. Cell `(col,row)` has `row 0` at the top (as written in the ASCII map).
- `CELL = 50`. The scene is centred on the turtle origin: the centre of cell `(c,r)` is `x = (c - (W-1)/2) * 50`, `y = ((H-1)/2 - r) * 50`. The maximum 9 by 9 map spans 450 units, which sits inside `WORLD_HALF = 300` (the 600 by 600 world), so `XCOR`/`YCOR` keep meaning the same thing as in Studio. Even-sized maps put cell centres on multiples of 25, which is fine because positions are computed, not typed.
- Headings use the turtle's: `N = 0`, `E = 90`, `S = 180`, `W = 270`. `start.dir` is one of `N E S W`.
- `FD n` and `BK n` need `n` to be a multiple of 50. `RT n` and `LT n` need `n` to be a multiple of 90. Otherwise the plan stops at that line with a kind message ("Gio walks in steps of 50. Try FD 50." and "Gio turns in quarter turns. Try RT 90."). Reason: a grid world with free angles needs continuous collision with float rounding. Locking to the grid keeps every check exact and matches what children see.
- The scene draws small ruler ticks (50, 100, 150) along two edges (can be hidden) so "FD 100 means two steps" is visible.
- `FD 150` is three beats. Each cell step is checked on its own (rocks, water, gems, enemies, edge), so walking through a gem collects it.

Rejected alternative: a new `STEP n` or `WALK n` verb counting cells. It forks the vocabulary, the Little block would print a different Logo number than the child sees, and it teaches nothing that transfers to the Studio.

### 4.2 New words (registered only for the adventure)

| Word | Kind | Meaning | Beats |
|---|---|---|---|
| `SWIM` | command | Step one cell forward into water. Error if the cell ahead is not water. | 1 |
| `JUMP` | command | Hop two cells forward over whatever is in the middle. Needs boots. Landing cell must be clear. | 1 |
| `FREE` | command | Open the cage in front. Error if there is no cage ahead. | 1 |
| `REST` | command | Stand still for one beat. | 1 |
| `AHEAD` | reporter, 0 inputs | A word for what Gio would find on the next beat in the cell in front. | 0 |
| `HERE` | reporter, 0 inputs | `"clear`, `"water` (Gio is swimming) or `"goal`. | 0 |
| `GEMS` | reporter, 0 inputs | How many gems Gio has collected. | 0 |

`AHEAD` words, with priority when a cell holds several things: `enemy`, `fire`, `friend` (a cage), `gate`, `rock` (rocks, trees, cave and castle walls), `water`, `edge` (outside the map), `goal`, `gem`, `clear`. Walking, `FREE` and `SWIM` take one beat each. **A turn takes no beat.** `AHEAD` describes the cell as it will be when Gio arrives, one beat later, so a child can write `IF AHEAD = "fire [REST]`.

Existing words that stay useful: `HEADING`, `XCOR`, `YCOR`, `REPCOUNT`, `MAKE`, arithmetic, `STOP`, procedures.

Name safety:

- **No clash with the language.** None of the seven names exists in `SPECS`, `SPECIAL_FORMS`, or `GAME_KEYS`.
- **No clash with saved programs.** The words are not in the global `PRIMITIVES`. A new optional argument `parse(source, { words })` adds a lookup map consulted before `lookupPrimitive`. Outside the adventure the parser behaves byte for byte as today, so a saved `TO JUMP … END` still works in Studio, and `SWIM` there stays an unknown word.
- **Inside the adventure, a child's own procedure wins**, using the same `LATE_WORDS` rule (`parseProcedure` allows the name, `parseStatement` prefers the user's arity). A gentle note under the editor says "Your JUMP replaces Gio's JUMP".
- **Not in the Python/JS translator, AI prompt or tutor.** `translate.ts` keeps its fixed word list; the adventure hides the Python tab. The AI is not called in v1 (section 9).

Static checks added at parse time through the same `words` argument:

- `allow`: any primitive not in the level's `allow` list is an error at that line: "SETXY isn't part of this adventure. Gio walks with FD and turns with RT." (`WHEN`, `RANDOM`, `SETXY`, pen and colour commands, `PLAY`, `WAIT`, `FRAME`, `DOT`, `SHOW` are off.)
- Sensing typos: for `AHEAD = "rok`, an error with `suggest()` ("AHEAD can see clear, rock, water, gem, … Did you mean "rock?").

### 4.3 Interpreter hook (the only change to `interpreter.ts`)

```ts
// src/logo/interpreter.ts (additions)
export interface WorldHost {
  /** FORWARD, BACK, RIGHT, LEFT and the adventure commands. Returns the new pose. Throws LogoError for a bad input or a lost attempt. */
  command(name: string, arg: number | null, line: number): { x: number; y: number; heading: number };
  reporter(name: string): Value;
  /** True once the level is won or lost. The interpreter stops cleanly. */
  readonly finished: boolean;
}
export interface RunOptions { limits?: Partial<RunLimits>; random?: () => number; world?: WorldHost }
```

- If `options.world` is undefined, no code path changes. All 1666 existing tests are the regression net.
- With a host: `FORWARD BACK RIGHT LEFT` and the four commands call `host.command`. The interpreter copies the returned pose to `this.state` and emits the usual `move`/`turn` events (so line highlighting and any existing consumer still work), then throws a `LevelEndSignal` (same shape as `GameOverSignal`) when `host.finished`.
- `evalReporter` default calls `host.reporter(name)` for `AHEAD HERE GEMS`.
- Adventure limits: `maxOps 20_000`, `maxEvents 5_000`, plus `maxBeats 400` inside the host ("Gio got tired. Is a REPEAT going round forever?").

### 4.4 Level data format

Pure TypeScript data in `src/logo/adventure/levels/*.ts`, no React, so tests and any future server can import it. Solutions stay in `tests/solutions/adventure.ts` (the repo's existing pattern: solutions are never shipped to the browser).

```ts
export type Dir = 'N' | 'E' | 'S' | 'W';
export type AgeModeId = 'little' | 'coder';
export type RealmId = 'maze' | 'woods' | 'river' | 'swamp' | 'cave' | 'hills' | 'castle';
export type AdventureConcept = 'sequence' | 'turns' | 'debugging' | 'repeat' | 'nested' | 'decisions'
  | 'timing' | 'procedures' | 'variables' | 'recursion' | 'combine';

export interface Level {
  /** `maze-03`. Lower case, digits and dashes only (no dot, so it is never read as a file). */
  id: string;
  realm: RealmId;
  /** Position inside its realm, from 1. Order inside a realm is unlock order. */
  n: number;
  kind: 'play' | 'fix' | 'boss';
  modes: AgeModeId[];
  title: string;
  concept: AdventureConcept;
  /** One or two short lines for the intro card. Read aloud when read-aloud is on. */
  story: string;
  /** The goal chip, in kid words. */
  goal: string;
  /** Rows from top to bottom, one character per cell. All rows the same length. */
  map: string[];
  /** Other maps for the same level. The plan must win on all of them (see 4.6). Same size, same start. */
  variants?: string[][];
  start: { col: number; row: number; dir: Dir };
  /** Words allowed in the plan, canonical names. Everything not listed gives a friendly error. */
  allow: Record<AgeModeId, string[]>;
  /** Moving things. Their position depends only on the beat number (4.5). */
  enemies?: { id: string; route: [number, number][] }[];
  fires?: { id: string; cells: [number, number][]; period: number; on: number[] }[];
  /** Fixed number the plan must not exceed when it is run (safety net against huge programs). */
  maxCommands?: number;
  /** Fewest commands that still collect every gem, per mode, counted by commandCount(). */
  par: Partial<Record<AgeModeId, number>>;
  /** For `fix` levels: code to start from, per mode. */
  starter?: Partial<Record<AgeModeId, string>>;
  /** Boss: name and art id, shown big. Mechanics are the same as any level. */
  boss?: { name: string; art: string };
  /** The trapped friend's art, if the map has an `F`. Granted through rewards only when its feature was used (section 7.2). */
  friend?: { art: 'olly' | 'dot' | 'hoot' | 'bree' | 'nutmeg' | 'spindle' | 'critter'; feature?: 'REPEAT' | 'IF' | 'TO' | 'MAKE' | 'RECURSION' | 'bug-fixed' };
  /** Offline hint ladder, no AI. `reveal` is the first part of a plan, shown as blocks or code. */
  hints: { text: string; reveal?: Partial<Record<AgeModeId, string>> }[];
}
```

Map legend (one character per cell):

| Char | Meaning | Char | Meaning |
|---|---|---|---|
| `.` | ground | `S` | start cell (also given in `start`, which supplies direction) |
| `#` | solid (rock, tree, cave wall, castle wall by realm) | `G` | goal flag |
| `~` | water | `F` | caged friend (solid until `FREE`) |
| `=` | bridge, drawn over water, walkable, senses as `clear` | `D` | gate, solid until every gem is collected (boss levels) |
| `g` | gem | `j` | boots power-up (enables `JUMP`) |
| `o` | shield power-up | | |

Realm skins decide only what `#` looks like. Maps stay ASCII so a level can be read and reviewed in a diff.

**Example, three Maze levels (verified by hand against the rules).**

```ts
{ id: 'maze-01', realm: 'maze', n: 1, kind: 'play', modes: ['little', 'coder'], title: 'A straight path',
  concept: 'sequence', story: 'Gio wants to reach the flag.', goal: 'Walk Gio to the flag. Pick up the gem on the way.',
  map: ['..G..', '.....', '..g..', '.....', '..S..'], start: { col: 2, row: 4, dir: 'N' },
  allow: { little: ['FORWARD'], coder: ['FORWARD', 'BACK', 'RIGHT', 'LEFT'] }, par: { little: 1, coder: 1 },
  hints: [{ text: 'Each step is 50. How many steps to the flag?' }, { text: 'Four steps is 200.', reveal: { little: 'FD 200', coder: 'FD 200' } }] }
// reference: FD 200            naive: FD 100 (ends on the gem, stops short, "unfinished")

{ id: 'maze-02', realm: 'maze', n: 2, … title: 'The corner', concept: 'turns',
  map: ['.....', '.....', '..g.G', '.....', 'S....'], start: { col: 0, row: 4, dir: 'N' }, par: { little: 3, coder: 3 } }
// reference: FD 100  RT 90  FD 200        naive: FD 100  LT 90  FD 200 (turns west, walks off the edge: lost, "edge")

{ id: 'maze-03', realm: 'maze', n: 3, … title: 'Zig-zag', concept: 'turns',
  map: ['G....', '.####', '....g', '####.', 'S....'], start: { col: 0, row: 4, dir: 'E' }, par: { little: 8, coder: 8 } }
// reference: FD 200  LT 90  FD 100  LT 90  FD 200  RT 90  FD 100        naive: FD 200  LT 90  FD 200 (hits the rock at column 4, row 1: lost, "rock")
```

`maze-05` is a `fix` level (hand checked): map `['.....', '.....', '....F', 'g....', 'S....']`, start `(0,4)` facing `N`, cage at column 4, row 2, gem at `(0,3)`. The `starter` is `FD 100 LT 90 FD 150 FREE`, which turns west and walks off the edge (lost, `edge`). The reference is `FD 100 RT 90 FD 150 FREE` (4 commands = par): up two cells collecting the gem, east three cells, then `FREE` the cage ahead at `(4,2)`. It introduces `FREE`, and the caged friend is Dot, granted through the existing `bug-fixed` reward event only if the code differs from the starter.

### 4.5 Obstacles, collectibles, enemies, power-ups, friends, bosses

All of these are deterministic functions of the **beat number** `b` (starts at 0, +1 after each walking step, `SWIM`, `JUMP`, `FREE`, `REST`).

- **Rocks, trees, walls (`#`).** Entering one ends the attempt: "Oof, a rock!". Loss reason `rock`.
- **Water (`~`).** `FD` into water ends the attempt (reason `water`: "Gio can't walk on water. Try SWIM."). `SWIM` into water is fine. `SWIM` onto land ends the attempt (reason `dry`). From a water cell, `FD` onto land is fine.
- **Edge.** Leaving the map ends the attempt (reason `edge`).
- **Gems (`g`).** Picked up automatically when Gio enters the cell, including when passing through during a longer `FD`. `GEMS` reads the count.
- **Goal (`G`).** The level is won when Gio enters it and every required objective is met (all friends freed; on boss levels every gem as well). Winning stops the plan at once. If the plan ends elsewhere the result is `unfinished` ("Gio stopped before the flag"), which is not a loss.
- **Trapped friends (`F`).** A solid cage. `FREE` while facing it removes the cage. If the level has no `G`, freeing the last friend wins.
- **Moving enemies (`enemies[]`, "Grumbles").** `route` is a list of cells. At beat `b` the enemy stands on `route[b % route.length]`. Gio is hit when, after a beat, they share a cell, or when they swapped cells during that beat. A hit ends the attempt (reason `enemy`) unless a shield absorbs it. Routes may be a loop or go there and back (write both directions into the list). No randomness, no chasing.
- **Fire cells (`fires[]`).** `cells` are lit when `b % period` is in `on`. Entering a lit cell on the arrival beat ends the attempt (reason `fire`). `AHEAD = "fire` is true when the cell will be lit on arrival.
- **Power-ups.** `j` boots: from then on `JUMP` is legal for the rest of the level. `o` shield: absorbs one enemy or fire hit, then pops (Gio is safe for that beat and the next). Walking onto the cell collects it.
- **Gate (`D`).** Opens when every gem is collected. Walking into it while closed loses (reason `gate`).
- **Boss levels.** A boss level has `kind: 'boss'`, a large boss picture beside the map, and uses the same pieces: a gate guarding the goal, enemy routes and fire rhythms, all gems required, and the realm's friend in a cage near the end. The boss picture changes from cross to sleepy as the gem counter rises (art only). Win and fail checks use the same engine, so there is no special-case code to test.

### 4.6 Variants (why `IF` is really needed)

If a level has `variants`, the child's plan is run on the main map **and** on every variant. The plan must win on all of them. After a win on the first map Gio says "Now try your plan in two other rivers" and the other maps play quickly in a thumbnail row. A plan that hard-codes one river crossing fails the others. This is the adventure's equivalent of the quests' hidden calls, and it makes `IF`, `IFELSE` and loops meaningful instead of optional. Gems and stars count on every variant: all gems on all maps for two stars.

Example `river-02` (3 wide by 7 tall, start `(1,6)` facing `N`, flag at `(1,0)`, one gem at `(1,1)`, `SWIM` and sensing offered):

```
map:      ['.G.', '.g.', '...', '.~.', '...', '...', '.S.']    water at row 3
variants: [['.G.', '.g.', '.~.', '...', '...', '...', '.S.'],   water at row 2
           ['.G.', '.g.', '...', '...', '.~.', '.~.', '.S.']]  water at rows 4 and 5 (a wide river)
reference (coder):  REPEAT 6 [IFELSE AHEAD = "water [SWIM] [FD 50]]     4 commands = par
naive (fails on the variants):  FD 100 SWIM FD 150        (wins the main map; on the first variant SWIM runs on dry land: lost, `dry`)
```

Hand check of the reference on the third map (water at rows 4 and 5): start `(1,6)` facing `N`. Iteration 1 sees water ahead at row 5, so `SWIM` to `(1,5)`. Iteration 2 sees water at row 4, `SWIM` to `(1,4)`. Iterations 3 to 6 see clear ground and `FD 50` to rows 3, 2, 1 (gem) and 0 (flag). The flag is reached on iteration 6, so six iterations are exactly enough.

### 4.7 Result object (pure function)

```ts
export type LoseReason = 'rock' | 'water' | 'dry' | 'edge' | 'enemy' | 'fire' | 'gate' | 'cage' | 'nothing-to-free'
  | 'no-boots' | 'bad-landing' | 'tired' | 'bad-step' | 'bad-turn';
export interface LevelOutcome {
  status: 'won' | 'lost' | 'unfinished' | 'error';
  reason: LoseReason | null;
  message: string;              // kid-friendly, one sentence
  line: number | null;          // where it happened
  beats: number; gems: number; gemsTotal: number; friendsFreed: number;
  commands: number;             // commandCount(program)
  stars: 0 | 1 | 2 | 3;
  trace: AdvEvent[];            // for the renderer; per variant
  variants: LevelOutcome[];     // when the level has them
}
export function playLevel(level: Level, mode: AgeModeId, code: string): LevelOutcome;
export function checkAdventure(level: Level, mode: AgeModeId, code: string): CheckResult; // parse only, with words and allow
```

`AdvEvent` carries `{ type: 'step' | 'turn' | 'bump' | 'swim' | 'jump' | 'gem' | 'free' | 'power' | 'beat' | 'hit' | 'win' | 'lose', line, beat, pose, … }`. A `beat` event lists every enemy position and lit fire cell for that beat, so the renderer is stateless and can seek (Step, Finish, Reset).

### 4.8 Where the code lives

```
src/logo/adventure/
  words.ts       ADVENTURE_WORDS: PrimitiveSpec[]; sensing vocabulary
  level.ts       Level types, legend parsing, grid <-> turtle coordinates, validateLevel()
  world.ts       class AdventureWorld implements WorldHost (the simulation)
  play.ts        playLevel(), checkAdventure(), scoring
  levels/        maze.ts woods.ts river.ts swamp.ts cave.ts hills.ts castle.ts, index.ts
src/ui/adventure/   state.ts, useAdventure.ts, AdventureScene.tsx, AdventurePlayer.ts, art/ …
src/ui/pages/Adventure.tsx (world map), AdventureLevel.tsx (play screen)
tests/adventure*.test.ts, tests/solutions/adventure.ts
```

Code uses `Realm` for the groups, because `path/worlds.ts` already exports `World`.

---

## 5. Worlds and levels

Kid-facing name: **worlds**. Seven worlds, played in order, each ending in a boss. Little Turtles skip the coder-only world. A level's `modes` says who sees it; levels shared by both modes use the same map with a per-mode `allow` and `par`. `par` for later worlds is **set when the level is authored as the `commandCount` of its reference solution**, and a test enforces equality.

Unlock rule: within a world, level `n+1` opens after level `n` is won (any stars). The first level of a world opens when the previous world's boss is won. World 1 is always open. Rationale: it is a game, not a curriculum gate, and every level can be replayed for more stars. No skill-check skipping, because there is no mastery record to protect.

### 5.1 World 1: Maze Meadow (sequence, turns, debugging). Ships first. Maze mode.

Vocabulary: `FD BK RT LT`, `FREE` from level 5. Little blocks: Forward (step 50), Back, Turn right 90, Turn left 90, Free friend.

| # | Title | Modes | Idea | Map notes |
|---|---|---|---|---|
| 1 | A straight path | both | one command, count steps | 5x5, gem on the path |
| 2 | The corner | both | turn right, then walk | 5x5 |
| 3 | Zig-zag | both | order of commands | 5x5, rock walls |
| 4 | Gem trail | both | plan a route past 3 gems | 6x6 |
| 5 | Fix the path | both | debugging: starter has a wrong turn; Dot is caged and `FREE` is new | 5x5, `fix` |
| 6 | Rock garden | both | go around obstacles; `BK` appears | 6x6 |
| 7 | Dead end | coder | backtrack, plan from the goal | 7x7 |
| 8 | **Hedge Maze** (boss) | coder | a long maze with the gate and three gems | 9x9, `boss` |

Little Turtles get 1 to 6, with level 6 as a shortened boss ("Little Hedge"). Coder gets all eight. `REPEAT` is deliberately not offered here: a straight run is one `FD n`, so loops would not pay until World 2 (section 5.2).

### 5.2 World 2: Whispering Woods (REPEAT, nested REPEAT)

Why loops pay: a straight run is already one `FD 250`, so loops are only worth it where a pattern repeats with turns in it. Maps are staircases, ring paths with gems on every corner, and snake paths.

| # | Title | Modes | Idea | Reference sketch |
|---|---|---|---|---|
| 1 | Stairs | both | `REPEAT 4 [FD 50 RT 90 FD 50 LT 90]` | 3 commands + loop body |
| 2 | Stepping stones | both | one pattern, more times | |
| 3 | Round the pond | both | `REPEAT 4 [FD 100 RT 90]` around a pond with a gem at each corner | |
| 4 | Snake | coder | nested: `REPEAT 3 [REPEAT 2 […] …]` | |
| 4 | Little snake | little | repeat with 2 commands | |
| 5 | Olly in the cage | both | `FREE` after a loop, Olly is granted | `friend: olly` |
| 6 | **Big Stump** (boss) | both | stair route past one patrolling Grumble | `boss`, `enemies` |

### 5.3 World 3: Rolling River (decisions: `IF`, `IFELSE`, `AHEAD`, `SWIM`)

| # | Title | Modes | Idea |
|---|---|---|---|
| 1 | Swim! | both | one river, `SWIM` is new, plain plan |
| 2 | Which way is the river? | both | `IFELSE AHEAD = "water [SWIM] [FD 50]` in a `REPEAT`, **with variants** (4.6) |
| 3 | Two rivers | both | variants with a gap in the middle |
| 4 | Stones and water | both | `IF AHEAD = "rock [RT 90]`, turning around rocks |
| 5 | Hoot's tree | coder | `IF` plus `FREE`, Hoot granted |
| 5 | Little tree | little | a critter (not a garden friend; Hoot is coder only) |
| 6 | **River Troll** (boss) | both | water, one patrolling enemy, a gate |

Little Turtles use an **If block** from level 2 (see 8.3): "If ahead is [water] then [ blocks ]", with a "not" switch.

### 5.4 World 4: Sleepy Swamp (timing: `REST`, moving enemies, fire)

| # | Title | Modes | Idea |
|---|---|---|---|
| 1 | Wait for it | both | `REST` is new; one fire cell with a 4-beat rhythm |
| 2 | Slow Grumble | both | pass an enemy that walks a loop |
| 3 | Fire stones | both | `IF AHEAD = "fire [REST]` |
| 4 | Two lanes | both | enemy plus fire, `REPEAT` the pattern |
| 5 | Shield! | both | `o` shield power-up; take a hit on purpose |
| 6 | **Swamp Queen** (boss) | both | fire rhythm, two enemies, gate |

### 5.5 World 5: Crystal Cave (procedures for coders, combined loops for Little)

| # | Title | Modes | Idea |
|---|---|---|---|
| 1 | Boots | both | `j` boots and `JUMP` over a rock |
| 2 | Hop hop | both | `REPEAT n [JUMP]` over a row of rocks |
| 3 | A new command | coder | `TO HOPSTEP … END`, reuse it |
| 3 | Pattern in a pattern | little | nested `REPEAT` |
| 4 | Commands with inputs | coder | `TO CLIMB :n`, `CLIMB 3` and `CLIMB 5` on two maps (variants) |
| 4 | Cave crawl | little | repeat plus If block |
| 5 | Bree's workshop | coder | procedures calling procedures, Bree granted |
| 5 | Crystal corner | little | a critter freed |
| 6 | **Crystal Golem** (boss) | both | everything so far |

### 5.6 World 6: Number Hills (variables), Turtle Coders only

| # | Title | Idea |
|---|---|---|
| 1 | Count the steps | `MAKE "n 2`, `FD :n * 50` |
| 2 | Growing steps | spiral up a hill: `MAKE "n 1 REPEAT 4 [FD :n * 50 RT 90 MAKE "n :n + 1]` |
| 3 | Count the gems | `IF GEMS = 3 [...]` |
| 4 | Two hills | variants with a different length, one plan |
| 5 | Nutmeg's acorns | Nutmeg granted |
| 6 | **Hill Giant** (boss) | |

### 5.7 World 7: Gio's Castle (everything; recursion for coders)

| # | Title | Modes | Idea |
|---|---|---|---|
| 1 | Gate keeper | both | gems open the gate |
| 2 | The long hall | both | patrol, fire and water together |
| 3 | Spiral stairs | coder | `TO CLIMB :n  IF :n = 0 [STOP]  FD 50 RT 90  CLIMB :n - 1  END` |
| 3 | Tower stairs | little | nested `REPEAT` |
| 4 | Mirror rooms | both | variants, one plan solves mirrored maps |
| 5 | Spindle's web | coder | recursion, Spindle granted |
| 5 | Little web | little | a critter |
| 6 | **Grumble King** (final boss) | both | pattern boss with every piece |

Totals: coder = 8 + 6 + 6 + 6 + 6 + 6 + 6 = **44** levels. Little = 6 + 6 + 6 + 6 + 6 + 0 + 6 = **36** levels (80 mode-levels, fewer maps, because shared levels use one map). A fresh release can ship Maze alone (8 and 6) and add the other worlds in waves (section 11).

---

## 6. Scoring, stars and progress

### 6.1 Stars

| Stars | Rule |
|---|---|
| 1 | The objective is met (reach the flag with every required friend freed). On levels with variants it must be met on every variant. |
| 2 | Also every gem collected on every map. |
| 3 | Also the plan has at most `par[mode]` commands, counted by `commandCount(program)`: a `REPEAT` and each command inside it count once, procedure bodies are counted, blank lines and comments do not. |

Every level has at least one gem on the winning route (a test enforces it), so star 2 always asks for more than finishing. `par` is the commands of the reference solution, which collects every gem. Little blocks are counted after `blocksToLogo`, so a block equals one command.

Hints do not change stars. Reasoning: stages already record "helped" versus "clean" for mastery; the adventure is a game, and punishing help would push children to guess without asking.

### 6.2 Stored state (`gio.adventure`)

```ts
export interface AdventureState {
  v: 1;
  /** key `${mode}:${levelId}` */
  levels: Record<string, { stars: 1 | 2 | 3; best: number; d: string }>;
  /** realm ids whose intro was shown */
  intros: string[];
  /** boss ids beaten, key `${mode}:${levelId}`, so unlocking never goes backwards */
  bosses: string[];
  /** critters freed, count only */
  critters: number;
}
```

- Pure module `src/ui/adventure/state.ts` with `emptyAdventure`, `parseAdventure` (drops unknown ids, bad dates, wrong types, never throws, like `parsePath`), `recordLevel(state, mode, levelId, outcome, today)`, `levelStatus`, `realmStatus`, `totalStars`. Stars never go down. `best` only decreases. It imports `Level` data and `isDateKey` only. It does **not** import `path/state.ts`, `progress.ts` or `QUESTS`.
- `src/ui/adventure/useAdventure.ts` reads and writes the key with the same try/catch pattern as `progress.ts` (`writeKey`), so private browsing never breaks the game.
- The kid's last plan per level is kept in `gio.adventure.code` (`{ [mode:levelId]: string }`, each at most 4,000 characters, at most 100 entries, oldest removed first), so reopening a level resumes the work. A failed write is ignored.

### 6.3 No double counting with stages

- The adventure never writes `gio.progress` or `gio.path`. No stage star, island, review date, skill check, or Logo Master record can change. A test runs a full playthrough against a fake `localStorage` and asserts both keys are byte-identical before and after.
- It writes `gio.rewards` only through `applyEvent`, with a new additive event `{ kind: 'adventure-level', levelId, mode, features, fixedBug }`. `applyEvent` already adds friends and stickers as sets and one learning day per date, so winning the same level twice, or earning Olly in the woods after earning him in a quest, grants nothing new.
- The garden "learning days" dot lights for an adventure win, because playing is learning. It is the same dot as for a run in Studio; no second counter.

---

## 7. Rewards, garden and friends

### 7.1 Friends

`adventure-level` computes friends by `FEATURE_FRIEND` from the features the **winning plan used** (`features(program)` already detects `REPEAT`, `IF`, `MAKE`, `TO`, `RECURSION`), restricted to friends whose `modes` include the current mode. Rescue story:

| Realm level | Cage holds | Granted when the plan used | Modes |
|---|---|---|---|
| Maze 5 | Dot | the code was changed from the starter (`bug-fixed`) | both |
| Woods 5 | Olly | `REPEAT` | both |
| River 5 | Hoot | `IF` | coder (little frees a critter) |
| Cave 5 | Bree | `TO` | coder (little frees a critter) |
| Hills 5 | Nutmeg | `MAKE` | coder |
| Castle 5 | Spindle | `RECURSION` | coder |

Hop (`WHEN`), Chip (colours) and Puff (circles) stay earned in Studio; the adventure has no pen or events. If a child already owns the friend, the cage opens and the friend cheers ("You already know Olly!") with no dialog. If a plan wins without the feature (it is possible to reach a cage with a plain walk), the cage still opens in the story but no friend is added. The next attempt with `REPEAT` grants it. The level designs make the feature the cheapest way to hit 3 stars.

### 7.2 Stickers

Add one sticker `adventurer` ("Adventurer", hint "Win a level in Gio's Adventure") for the first win. Requires a `StickerId` entry in `catalog.ts`, art in `StickerArt`, and no other rewards code (`parseRewards` already filters by `STICKER_IDS`). Per-world stamps and star totals live in `gio.adventure` and are shown on the adventure map, not on Gio's shell, to keep the seven shell slots for learning badges.

### 7.3 Garden

No change to the garden screens. New friends use the existing `FriendDialog` queue the way `Studio` does (`friendQueue`). Critters freed are only a counter on the map ("Friends rescued: 5").

---

## 8. UI

### 8.1 Entry and routes

- `App.tsx` adds `<Route path="/adventure" …>` and `<Route path="/adventure/:levelId" …>` behind the same mode gate as `StudioGate` (mode picker if none chosen). Both pages are `lazy()` so the adventure engine, art and levels are in their own `assets/adventure-[hash].js` chunk; the Studio main chunk is untouched (budget 720 kB noted in commit `1996947`).
- Studio header gets a "Play" button (gamepad icon, `aria-label="Play Gio's Adventure"`) next to the existing "Adventure map" button. Back from the adventure goes to `/`.
- The quest sheet title is "Adventure map". To prevent confusion, rename that button and sheet label to **"Quest map"** in the same FEAT that adds the entry (aria-labels, `AdventureMap` copy; the component file name can stay). This is a copy change only; if the owner objects, keep "Adventure map" and call the new button "Gio's Adventure".
- Level URLs use the id only (`/adventure/maze-03`). The mode comes from `gio.mode`. A level not offered to the current mode shows "This level is for Turtle Coders" with a link back.
- Docs and tests to update: `deploy/README.md` route list, `tests/static-headers.test.ts` (add `/adventure`, `/adventure/maze-01`), `tests/offline-cache-rules.test.ts` (shell cases), `scripts/offline-check.ts` (open `/adventure` and a level offline).

### 8.2 Screens

1. **World map (`/adventure`)**: a winding trail through the seven worlds drawn with the island-map style, a locked world shown with a padlock and text "Win Maze Meadow's boss to open". Total stars (for example "12 of 132"). A big **Continue** button goes to the next unwon level. Tapping a world opens a bottom sheet (full screen on compact) with its levels as large tiles: number, title, stars, lock.
2. **Play screen (`/adventure/:levelId`)**: header (back, title, stars so far), **scene**, **goal chip** and gem counter, the **plan** (blocks or code), an **action dock** (Go, Step, Reset, Speed, Hint), and a **result card**.
3. **Intro card** the first time a world is entered: story line, picture of the world's friend, "Let's go". Skippable.
4. **Result card**: win shows stars (with the rule for the next star in words: "Collect the last gem for a second star"), "Next level", "Try for 3 stars" (keeps the plan). Lose shows one sentence, the line highlighted, Gio's "oops" mood, "Try again".

### 8.3 Editors

- **Turtle Coders**: the existing CodeMirror `LogoEditor`. For the adventure it gets its own highlighting extension built from `ADVENTURE_WORDS` (the global `logo-language.ts` word list stays unchanged), and the command key row (`key-row.ts`, from the responsive branch) is given an adventure row: `FD 50`, `RT 90`, `LT 90`, `REPEAT`, `IF`, `AHEAD`, `"water`, `"rock`, `SWIM`, `FREE`, `[`, `]`, `Go`. Only the words the level allows are shown.
- **Little Turtles**: `BlocksEditor` with a palette variant. New block kinds in `src/logo/blocks.ts`:
  `{kind:'swim'} | {kind:'jump'} | {kind:'free'} | {kind:'rest'} | {kind:'if'; sense:'AHEAD'|'HERE'; is:string; not:boolean; body: Block[]}`.
  The `if` block has a single body (no else) with a **not** switch, which produces `IF AHEAD <> "water [...]`. A single body keeps the tree shape the same as `repeat`, so `block-tree.ts` needs one small generalisation (a `hasBody(b)` helper used by `getAt`, `update`, `insertInto`, `lineMap`) instead of a two-branch tree. `blocksToLogo` and `toBlocks` get matching cases (`toBlocks` recognises `IF AHEAD = "w […]` and `IF AHEAD <> "w […]`; `IFELSE` is reported as "not in blocks"). `BLOCK_COMMANDS_HELP` is untouched (no AI for adventure in v1).
  Forward block in the adventure palette: step 50, 50 to 400, default 50. Turn blocks: 90 only (the stepper is replaced by a right and a left block, no number). The number shown on a block is the Logo number (`Forward 100` is two steps), so "Show Logo under the blocks" always matches. A one-line label under the scene says "1 step = 50".
  Palette variant is a prop (`palette?: PaletteConfig`) on `BlocksEditor`, default equal to today's.
- Python, Explain, Ask the turtle and the tutor are hidden in the adventure.

### 8.4 Hints (offline, no AI)

Three steps, one at a time: (1) a nudge in words (`hints[0].text`), (2) the path hint (a dotted trail over the first third of the route, drawn from data), (3) `reveal`, the first part of a plan shown as blocks or code that the child can insert. All three come from level data, so hints work offline and can never run code. After two failures in a row Gio asks "Want a hint?" once.

### 8.5 Art direction

Consistent with the garden and island scenes (`IslandArt.tsx`, `GardenArt`, `FriendArt`):

- Rounded, flat shapes with the INK `#17261f` outline at 35 percent opacity and width 1.2 in a 50 by 50 tile, round joins, no gradients heavier than one soft highlight, soft hill-and-sky palette.
- One SVG scene per level: a `viewBox` of `W*50` by `H*50`, tiles as `<symbol>` definitions reused with `<use>` (a 9 by 9 map is 81 `<use>` elements, light enough for cheap tablets). Gio is the existing `TurtleSprite`, positioned by percentage and moved with a CSS transform transition, so it matches the studio and the shell stickers show.
- Realm palettes from existing tokens: Meadow `--green`/`--green-soft`/`--sun`, Woods deep green with bark brown `#8a5a2b`, River `--sky`/`--sky-soft` with the existing `isle-ripple` ripple, Swamp teal `#0f8fa6` with violet haze, Cave `--grape` with slate, Hills `--sun` and orange `#f97316`, Castle warm stone with `--coral` banners.
- Tiles are told apart by **shape and pattern**, not colour alone: water has wave lines, rocks have a chunky outline and a highlight, gems are diamonds with a sparkle, fire is a flame, cages have bars, the gate has a padlock.
- Grumbles (enemies) are round and grumpy-faced, never scary: big eyes, eyebrows, no weapons. Bosses are the same family at 2x2 or 3x3 size, turning from cross to sleepy as gems are collected.
- Caged friends use `FRIEND_ART` inside a cage, so a child sees who they are freeing.
- Gio's moods (`GioMood`: idle, happy, curious, thinking, cheer, calm) map to events: gem = happy, bump = curious, win = cheer, thinking while a plan runs.
- Sound through the existing `runtime/sound.ts` and `SoundToggle`: a soft step tick, gem chime, bump thud, win jingle. Off when sound is off.
- Themes: the app has one palette (section 2.2), so there are no theme variants to build now. Art uses CSS variables so a later theme switch works.

### 8.6 Layout per window class (builds on `useWindowClass`, `--touch`, `--touch-lg`, safe-area variables)

The adventure uses one DOM tree and switches by the `data-width` and `data-layout` attributes the responsive branch already sets, with a new `adventure.css` that reuses the `--hdr`, `--dock-h`, `--pad-bottom` convention of `studio.css` and the existing `ActionDock` and bottom-sheet components.

| Class | Typical device | Layout |
|---|---|---|
| `compact`, `stack` | 360x800 and 390x844 phones, portrait | Header 56 px. **Scene on top** at full width minus 16 px padding, height capped at 46 percent of the viewport. Goal chip and gem counter overlay the scene top. Plan below (blocks palette as a two-column grid of 56 px tiles, or the code editor with the key row above the keyboard). **Action dock fixed at the bottom** (Go, Step, Reset, Hint), 76 px plus `--safe-bottom`. World map and level list are full-screen bottom sheets. One-handed reach: Go is the largest button, bottom right. |
| `medium`, `stack` | iPad mini and Android tablet portrait (744x1133, 800x1280), Split View | Scene up to 560 px square centred, the plan below in two columns (palette left, program right), dock under it. The result card is a centred sheet. |
| `expanded` or `large`, `split` | iPad and iPad Pro landscape (1180x820, 1366x1024), desktop | **Code left (about 40 percent), scene right**, scene as large as the pane allows (square), goal and stars above it, dock under the scene. World map shows the trail on the left and the level tiles on the right, side by side. |
| short landscape (`isShortLandscape`) | phone sideways, 844x390 | `split`: scene left at `100dvh - header`, plan right with a horizontally wrapping palette (no horizontal scrolling), dock as a vertical rail on the right edge. The hint and result open as sheets, not inline. |

Shared rules: nothing needs hover; every target is at least `--touch` (48 px coarse) and Go and block tiles use `--touch-lg` (56 px); `haptic()` on snap, gem and win; the scene may go full screen with the existing `fullscreen.ts` ("watch mode"); `env(safe-area-inset-*)` respected; non-square maps (for example 3 by 7) are letterboxed inside the square scene area; the keyboard never covers the editor (`useKeyboardInset`). Pinch-zoom is not offered (maps are at most 9 by 9). Lite performance mode (`data-perf="lite"`) drops shadows, ripples and confetti, keeping movement and colour.

### 8.7 Accessibility

- The scene is `role="img"` with an `aria-label` built from the data: "Map 5 by 5. Gio at the bottom, facing up. Flag at the top. 1 gem. No rocks." A **Describe the map** button reads it row by row aloud with `speech.ts` and shows it as a text table for screen readers (`<table>` visually hidden or shown on request).
- During a run, an `aria-live="polite"` region narrates short lines ("Gio walks 2 steps", "Gio picks up a gem", "Oof, a rock").
- Gio's result and hints are text first, then spoken when read-aloud is on (the existing `useReadAloud`).
- Colour is never the only signal (shapes, patterns and the gem counter in numbers). Contrast follows the existing tokens (ink `#17261f` on `#f5f2ea`). Text is at least 16 px (`c-text` assertion).
- No time pressure, no flashing, no auto-advance. `prefers-reduced-motion` turns tweening off: Gio jumps cell to cell with a short highlight and the confetti is skipped.
- Full keyboard use: Tab order header, scene, plan, dock; `Enter` or `Ctrl+Enter` runs, `Escape` resets, arrow keys move between blocks in the palette; focus moves to the result card after a run and back to the plan on "Try again".
- Voice: the existing `voice-commands.ts` can be given the adventure words in a later pass (open question, section 13).

---

## 9. Offline and privacy

### Offline

- All levels, art and the engine are static code in the lazy adventure chunk. `scripts/lib/sw-build.ts` adds every `assets/*.js|css`, so the chunk is precached with no extra rule. `route()` returns `shell` for `/adventure` and `/adventure/:id` navigation.
- Size estimate: engine 25 KB, art 20 KB, 80 levels at 500 B is 40 KB, UI 30 KB: about 115 KB raw, 35 to 40 KB gzip. The current precache is 1,543,592 B raw with a budget of 15 percent (about 231 KB headroom), so it fits. `check:offline` stays the measurement and must be extended to open `/adventure` and a level with the network off.
- Nothing in the adventure calls `/api`. No AI, no saving to the server, no share link. So the whole feature works with no connection.
- If a service worker update arrives while a child is mid-level, the existing update banner and "never evict unsaved edits" rules apply; the draft plan is stored per level so nothing is lost.

### Privacy

- Progress is `localStorage` only (`gio.adventure`, `gio.adventure.code`). No account, no network call, no analytics. The Privacy page (`pages/Privacy.tsx`) gets a paragraph listing both keys and what they hold (stars, dates, the last plan per level), matching how `gio.path` and `gio.rewards` are described, and the existing Privacy test is extended to require them.
- `creativity-shots.ts` already asserts "no request left the app origin" on `/privacy`. A matching assertion runs through a full level on `/adventure`.

---

## 10. Determinism and test plan

All of this runs in `vitest` (`npm test`), with no browser.

**Per level, per mode the level lists, per variant (`tests/adventure.test.ts` with `tests/solutions/adventure.ts`):**

1. **Well-formed.** All rows equal length; exactly one `S` and it equals `start`; at least one gem; `G` or `F` present; ids unique, lower case, no dot; every character in the legend; variants have the same size and `start`; `allow` words exist in `ADVENTURE_WORDS` or `PRIMITIVES`; hints have 2 or 3 steps and `reveal` code parses and is a prefix of the reference by command.
2. **Reference wins.** `playLevel(level, mode, REFERENCE[id][mode])` returns `won`, `stars === 3`, `commands === par[mode]`, `gems === gemsTotal` on every map.
3. **Naive fails.** `NAIVE[id]` returns a status other than `won` (`lost` or `unfinished`) and the reason matches the one written beside it. Examples: stop short, wrong turn, hard-coded river.
4. **Wasteful wins but gets fewer stars.** Where a level has a `WASTEFUL[id]` answer (a loop-free version of a loop level), it wins with `stars === 2`. This proves star 3 is about the plan.
5. **Little references are blocks.** `toBlocks(parse(ref))` is `ok`, and `blocksToLogo` of the result plays to the same trace.
6. **Determinism.** Running the same plan twice gives deep-equal traces (`JSON.stringify`). Fuzz: random plans from the allowed words, run twice, equal. `RANDOM` in a plan is rejected.
7. **Solvable by search.** A small breadth-first search over `(cell, dir, beat % lcm(periods), gems, powerups)` with the real rules finds a path for every map and variant. This guards enemy routes and fire cycles against unwinnable data, independent of the hand-written reference.
8. **Termination.** A `REPEAT 1000 [REST]` plan ends as `lost/tired` within the beat limit and within `maxOps`.

**Engine and language:**

- Isolation: `parse('SWIM')` fails with the usual "don't know how to SWIM" message; `parse('TO JUMP FD 10 END JUMP')` is unchanged; `parse(code, { words })` accepts the seven words; a child's own `TO JUMP` wins inside the adventure.
- `AHEAD` priority order and arrival-time semantics for fire and enemies; swapping places counts as a hit; shield absorbs once; boots and `JUMP` rules; gate opens at the last gem; `FD 30` and `RT 45` messages.
- `FD`'s sweeping collects gems and stops at the first obstacle with the correct `line`.
- All 1666 existing tests still pass unchanged (the hook is inert without a host).

**State and rewards (`tests/adventure-state.test.ts`):** `parseAdventure` drops unknown ids and bad dates; stars never fall; `best` never rises; unlock order; boss unlocks the next world; the replay of a won level changes nothing but `best`/stars upward; **`gio.progress` and `gio.path` are byte-identical after a playthrough**; `applyEvent` twice grants nothing new; friends are filtered by mode.

**UI (`tests/adventure-ui.test.ts`, react-dom/server like `stage-ui.test.ts`):** the scene's `aria-label` text; no `<canvas>` for the scene; the Little palette shows only allowed blocks.

**Headless Edge on the device list (`scripts/adventure-shots.ts`, `npm run check:adventure`):** uses `scripts/lib/cdp.ts` and `scripts/lib/devices.ts` from the responsive branch. For every device in `DEVICES` and every listed orientation it opens: world map, a Maze level (before Go), the same level after a win (result card), a Woods level mid-run, a River level with variants, a boss level, and the Little version of a level, in `little` and `coder` modes. It saves PNGs to `tmp/adventure-shots/` and runs the standing assertions `a` to `g` from `device-checks.ts` on each, plus adventure-specific ones: the scene is fully inside the viewport and is at least 280 px wide on phones; no cell is smaller than 28 px on a 9 by 9 map at 360 px; Go is reachable with the thumb zone (bottom 40 percent); the plan is not covered by the keyboard. Also adds the adventure URLs to `scripts/lib/screens.ts` so `check:devices` covers them. Never started on port 3001; the existing scripts pick their own ports (3301 to 3501 in recent commits).

**Offline (`npm run check:offline`):** extended to open `/adventure` and `/adventure/maze-01`, press Go with the network off, and win.

---

## 11. Ordered FEATs

Each FEAT leaves `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` green. FEATs 1 to 4 do not touch files the responsive branch is editing.

### FEAT-1: Engine, words and the Maze world data (logic only, no UI)

- Add `src/logo/adventure/` (words, level types and legend, `AdventureWorld`, `playLevel`, `checkAdventure`, `validateLevel`, `levels/maze.ts` with the eight Maze levels).
- Edit `parser.ts` (optional `{ words, allow }` argument threaded through `parse`, `check`, `collectSignatures` unchanged; four lookups go through one `lookup()`), `interpreter.ts` (`WorldHost`, `RunOptions.world`, hook in `execCommand` and `evalReporter`, `LevelEndSignal`), `index.ts` (exports).
- Add `tests/adventure.test.ts`, `tests/solutions/adventure.ts` (Maze references, naives, wasteful), plus BFS solver helper in `tests/helpers/`.
- Verify: `npm run typecheck && npm run lint && npm test` (1666 old tests still pass, new adventure tests pass: every Maze level reference wins with 3 stars and `par` commands, every naive fails, determinism and isolation tests pass).

### FEAT-2: Progress state, rewards and privacy

- Add `src/ui/adventure/state.ts`, `useAdventure.ts`; edit `gio/rewards.ts` (`adventure-level` event), `gio/catalog.ts` (`adventurer` sticker), `components/gio/StickerArt.tsx`, `pages/Privacy.tsx`.
- Tests: `tests/adventure-state.test.ts`, extend `tests/rewards.test.ts` and the Privacy listing test.
- Verify: `npm test` passes; the byte-identity test for `gio.progress` and `gio.path` passes; `npm run typecheck`.

### FEAT-3: Scene, player and sound (components only)

- Add `AdventureScene.tsx`, `AdventurePlayer.ts` (consumes `AdvEvent[]`, `Speed`, `step/pause/finish/seek`), tile and character art, `aria` text builder, narration; a dev-only harness route is not needed because the screenshot script (FEAT-6) loads real pages. Unit-test the player timing and the description text.
- Verify: `npm test` (player and description tests), `npm run build` (check the adventure chunk is separate and the main chunk is within budget).

### FEAT-4: Pages, routes and Turtle Coders play (the first playable build)

- Add `pages/Adventure.tsx`, `pages/AdventureLevel.tsx`, `adventure.css` (using the responsive helpers only after the branch has merged; before that, plain CSS with the same variable names), route entries in `App.tsx`, Studio header "Play" button, quest map rename copy, highlighting extension, Coder key row, result card, intro card, hints.
- Update `deploy/README.md`, `tests/static-headers.test.ts`, `tests/offline-cache-rules.test.ts`, `scripts/offline-check.ts`.
- Verify: `npm test`, `npm run build`, `npm run check:offline` (opens and wins `/adventure/maze-01` offline, offline budget still within 15 percent), `npm run check:shots`.
- Merge note: this FEAT edits `Studio.tsx` (one button and one import) and `App.tsx`. Do it after the responsive branch merges, or rebase it on `responsive-layouts` first.

### FEAT-5: Little Turtles blocks (after the responsive branch merges)

- Edit `logo/blocks.ts` (new kinds, `blocksToLogo`, `toBlocks`), `editor/block-tree.ts` (`hasBody`), `editor/BlocksEditor.tsx` (`palette` prop and the adventure palette), `tests/block-tree.test.ts`, `tests/logo.test.ts` (or a blocks test).
- Verify: `npm test` including the round-trip test for every Little reference solution; Studio's blocks palette unchanged (existing tests).

### FEAT-6: Responsive layouts, accessibility and device checks (after the responsive branch merges)

- Finish `adventure.css` for the four layout classes, `ActionDock`, bottom sheets, safe areas, haptics, fullscreen watch mode, reduced motion and lite mode; add `scripts/adventure-shots.ts` and `npm run check:adventure`; add the adventure screens to `scripts/lib/screens.ts`.
- Verify: `npm run check:adventure` (screenshots for every device in `DEVICES`, portrait and landscape, both modes, assertions `a` to `g` pass), `npm run check:devices`, `npm run check:shots`, `npm test`.

### FEAT-7: Content wave A: Whispering Woods and Rolling River

- Add `levels/woods.ts`, `levels/river.ts` (with variants), their reference, naive and wasteful solutions, the Olly and Hoot rescue stories; hand-made art for water, bridge, cage.
- Verify: `npm test` (all new levels pass checks 1 to 8, Olly granted only with `REPEAT` and Hoot only with `IF` in coder mode), `npm run check:adventure`.

### FEAT-8: Content wave B and finish: Swamp, Cave, Hills, Castle, bosses, docs

- Add the remaining realms, enemy and fire art, boss pictures, Bree, Nutmeg and Spindle stories, `scripts/adventure-report.ts` writing `docs/ADVENTURE.md` (like `STAGES.md`), update `docs/ROADMAP.md` (item 9 done, build order), `README.md`.
- Verify: `npm run typecheck && npm run lint && npm test && npm run build && npm run check:adventure && npm run check:offline`; `docs/ADVENTURE.md` regenerates with no diff.

FEAT-1 to FEAT-4 are an ordered chain. FEAT-5 and FEAT-6 depend on the responsive merge and on FEAT-4. FEAT-7 and FEAT-8 depend on FEAT-6 and are independent of each other in content, but they edit the same `levels/index.ts`, so run them in order.

---

## 12. Risks and recommended answers

| # | Risk | Likelihood | Recommended handling |
|---|---|---|---|
| 1 | Merge conflicts with `responsive-layouts` (`Studio.tsx`, `BlocksEditor.tsx`, `styles.css`, `block-tree.ts` are being edited and uncommitted) | High | FEAT-1, 2, 3 touch none of these. FEAT-4's Studio edit is one button. FEAT-5 and FEAT-6 start only after that branch merges. |
| 2 | 80 hand-written levels are slow to author and easy to get wrong | High | Data-only format, ASCII maps, mandatory reference, naive and BFS checks make mistakes fail in CI. Ship Maze alone first (FEAT-1 to 4). Waves A and B add levels without new engine code. |
| 3 | Children dislike "steps of 50" and quarter turns | Medium | Friendly errors; one step = 50 ruler on the scene; blocks default to 50 and 90; the first levels use only `FD n` and `RT 90`. If testing shows a problem, a later `STEP` alias for `FD 50` can be added without breaking anything. |
| 4 | Name clash: "Adventure map" (quests) versus "Gio's Adventure" | High | Rename the quest button and sheet to "Quest map" (copy only). Fall back to calling the new feature "Gio's Adventure" and the entry button "Play". Code uses `Realm`, not `World`, because `path/worlds.ts` already exports `World`. |
| 5 | The interpreter change breaks Studio | Low | The hook is inert without `world`; 1666 existing tests are the net; new isolation tests prove Studio's parser is unchanged. |
| 6 | Scene is too small on a 360 px phone with a 9 by 9 map | Medium | Maze Meadow levels are 5 to 7 cells wide; 9 by 9 only for the boss, with a minimum cell size assertion (28 px) in the device check, and a "watch mode" full-screen scene. |
| 7 | Performance on low-cost Android tablets | Medium | One SVG, `<use>` tiles, one transformed Gio element, no filters, `data-perf="lite"` removes ripples, shadows and confetti. Measured by the device script on the Android tablet profile. |
| 8 | Offline budget | Low | Estimated 115 KB raw against 231 KB headroom; `check:offline` fails the build if exceeded. |
| 9 | Friends feel handed out without learning | Low | Granted only when the winning plan used the feature (same rule as Studio), filtered by mode, idempotent. |
| 10 | A child's `TO JUMP` confuses the world | Low | Their procedure wins, with a one-line note under the editor. |
| 11 | Plans that loop forever freeze the tab | Low | `maxOps 20_000`, `maxBeats 400`, existing `maxEvents` cap, and the run is synchronous and pure. |
| 12 | Safety principle (AI output never executed as JavaScript) | None | The adventure runs only GIO's interpreter; there is no AI in v1; hints are authored data. |

---

## 13. Open questions with recommended answers

| Question | Recommendation and reasoning |
|---|---|
| Target ages (`project-overview` says undecided) | Keep the two existing modes: Little Turtles under 8 (blocks) and Turtle Coders 8 to 12 (code). The level data takes the mode from `gio.mode`, so nothing else needs deciding. |
| Add `NOT`, `AND`, `OR`, `WHILE`/`UNTIL` to Logo? | No. The word-valued `AHEAD` with `=` and `<>` covers the levels. A loop-until word would help in the river levels, but adding it changes the language for all of Studio. Revisit after children have played. |
| Real-time arcade world using `WHEN` keys | Defer. It would break determinism and the checkable results. A later "Hop's Arcade" could reuse the scene with its own rules. |
| AI helper in the adventure ("write the plan from English") | Defer. It needs the internet, and offline play is a requirement. If added, the server must validate with `checkAdventure` and show the code for the child to read and edit, as in the other AI features. |
| Kids building their own levels, sharing levels | Defer to a later release. The ASCII map format makes it easy: a level editor and a share link carrying the map in the URL need no server. |
| Daily Turtle Puzzle (item 1) | Reuse the engine: the daily puzzle can be a generated or curated `Level`, with the same stars and share text. Plan it after FEAT-8. |
| Seasonal events (item 3, "ghost-catching games") | The `realm` skin and `enemies` already support it. Add a realm skin per event. |
| Python tab for adventure plans | No. The translator does not know the words, and Python adds a network need. |
| Voice control (`voice-commands.ts`) | Add `forward`, `turn right`, `swim`, `free` in a later pass; no design change needed. |
| Languages | English only now. All text lives in the level data and one copy file, so Phase 3 languages can translate it. |
| Hackathon demo | The Classic Mac look in the steering file is not in the current UI (single palette). The adventure follows the current palette. If a theme system is built later, scene art already uses CSS variables. |

---

## 14. Conclusion

The adventure fits the codebase with small, local changes: one optional field on `RunOptions`, one optional argument on `parse`, and a new `src/logo/adventure/` folder. Everything else is new files in a lazy chunk. Because levels are pure data and outcomes are pure functions, "every level has a winning reference and a failing naive plan" is an ordinary vitest suite, and the same suite catches unwinnable enemy timings. The two things most likely to cause trouble are not technical: the volume of level content, and the overlap with the responsive branch. The ordering in section 11 avoids the second and stages the first.
