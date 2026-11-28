# Adventure progress state, rewards event and privacy listing (FEAT-2)

FEAT-2 (commit 9e63bd2, on top of FEAT-1 commit 4369563) adds `gio.adventure` progress state as a pure module plus a thin storage hook, a new `adventure-level` reward event, an `adventurer` sticker with art, and a Privacy section. It matches design section 6 and 7 and the FEAT-2 scope in section 11. It adds no mocks, stubs or placeholders. The adventure never writes `gio.progress` or `gio.path`, and the isolation test checks that.

Watch for: the Privacy text does not say that winning a level also writes `gio.rewards` (confirmed, minor). The coder's recorded results do not include `npm run build` (confirmed, minor).

**Verdict**: APPROVED

## High-level view

Progress lives in `src/ui/adventure/state.ts`, which has no React and no storage. It parses defensively, never lets stars or `best` go backwards, and opens each level after the one before it is won. A realm opens when the previous realm's gate level is won, where the gate is the boss or, for a mode with no boss, its last level. That is how Little Turtles unlock past Maze with maze-06.

`useAdventure.ts` reads and writes `gio.adventure` and `gio.adventure.code` with try/catch around storage. It hands back a reward event for the caller to pass to `useRewards`, so the adventure never writes `gio.rewards` itself. The event reuses `friendsFromSignals`, filtered by mode, so Hoot and Bree never reach Little Turtles. Dot comes from a changed starter on a `fix` level. Repeat wins add nothing new because `applyEvent` already grants friends and stickers as sets.

FEAT-1 content (checked because the brief asked): all eight Maze levels have a reference, a naive plan with a stated failure, a wasteful plan (2 stars) and, where a gem can be skipped, a 1-star plan. The adventure words stay out of the global `PRIMITIVES` and are only reachable through `parse(source, { words })`. The recorded suite results add up: 1666 + 38 = 1704 after FEAT-1, and 1704 + 39 = 1743 after FEAT-2.

<details>
<summary>Issues (3)</summary>

1. **Privacy omits `gio.rewards` writes** (confirmed, minor) — the new section says the adventure keeps its own record, but a win also adds a friend, a sticker and a learning day to `gio.rewards`. Add one sentence, or point at the existing garden text.
2. **Build not recorded** (confirmed, minor) — design section 11 says each FEAT leaves `npm run build` green. Neither commit message records a build result. Run it before merging FEAT-3.
3. **`useAdventure` has no direct test** (likely, minor) — the storage helpers and the full playthrough use a fake store, but the React hook's `finish` and `rememberPlan` wiring is only covered through those helpers. Cover it when FEAT-4 adds a page that uses it.

</details>

<details>
<summary>Details</summary>

### Progress state and unlock rules

`recordLevel` is idempotent. A second call with the same outcome changes nothing, and the test "is safe to apply twice" checks this. Stars take the maximum, `best` the minimum, and the date moves only when stars rise, as design 6.2 says. `opensRealm` fires once, using the previous `bosses` list, so replaying a boss does not re-announce the next realm. `parseAdventure` drops unknown level keys, bad dates, wrong types and non-integer counts, and the tests cover garbage storage and throwing storage.

Saved plans keep insertion order, which survives JSON round-trips because the keys are not integer-like. Plans over 4,000 characters are not stored, and the oldest are dropped past 100. This matches design 6.2.

One small oddity: `parseAdventure` rejects `best > MAX_CODE_CHARS` (4000). That reuses an unrelated constant as a command-count ceiling. It is harmless.

### Reward event and friends

`rewardFor` grants a caged friend only when the winning plan used the level's feature, and only when a friend was freed. It re-parses the code with `checkAdventure` to read features. `fixedBug` is true only for a `fix` level whose normalised code differs from the starter. The normalisation uppercases and collapses whitespace, so a pure formatting change does not count. A win already implies the bug is fixed, so no false grant is possible.

Mode filtering is done in `applyEvent` through `friendById(id).modes`. Tests cover Little with `IF` giving nothing, Little with `REPEAT` giving Olly, repeated wins giving nothing, and a friend already earned from a quest giving nothing. The `adventurer` sticker is granted on any win and lands in `shell[0]` like other stickers. Design 7.2 asks for exactly this.

### Privacy listing

The Privacy section names both `gio.adventure` and `gio.adventure.code`, says neither is sent to GIO, and says neither changes quest progress. The test is a source-text check, not a render, which is enough for a listing. The text is accurate for those two keys. It leaves out that a win also records through `gio.rewards`, which is a separate, already-documented key (Privacy line 44 mentions it only for the golden shell).

### FEAT-1 checks requested in the brief

No `TODO`, `FIXME`, placeholder, stub or mock markers appear under `src/logo/adventure`, `src/ui/adventure` or in the adventure tests. Tests run the real parser, interpreter and `AdventureWorld`, and the BFS helper solves each map on its own.

Every Maze level appears in `ADVENTURE_REFERENCE`, `ADVENTURE_NAIVE` and `ADVENTURE_WASTEFUL`. The test suite asserts that each reference wins with 3 stars, collects every gem and uses exactly `par` commands. It also asserts that each naive plan has the recorded status and reason: edge, rock, or unfinished. I traced maze-07's reference by hand (FD 150, RT 90, FD 200 to the gem, BK 200, LT 90, FD 150 to the flag) and it holds. Determinism is covered by a same-trace test and 300 random plans per level. Maze-03's `par` is 7, where the design sketch said 8. The design says par is the reference's `commandCount`, and its own listed reference has 7 commands, so 7 is right.

The words are registered through `ADVENTURE_WORDS` and `ADVENTURE_LOOKUP` only, never in `PRIMITIVES`. The parser consults them only when `options.words` is passed. The isolation tests assert that none of the seven is global, that Studio rejects `SWIM`, and that a saved `TO JUMP` still works in Studio.

Maze-06 is the Little Turtles' last level and plays as a gate, but it has `kind: 'play'` and no `boss` field, where design 5.1 calls it a shortened "Little Hedge" boss. The state module copes through its "last level" fallback. FEAT-4 may want to mark it for the UI.

### Test coverage

Covered: parsing garbage, recording, unlock order on the real Maze levels and on synthetic multi-realm levels, plan caps, reward grants through `applyEvent`, byte-identical `gio.progress` and `gio.path` after a full playthrough, and an import check that the state module does not pull in the quest path.

Not tested: the `useAdventure` React hook itself, and a rendered Privacy page.

</details>

## Files

<details>
<summary>File map</summary>

FEAT-2 (9e63bd2):

- `src/ui/adventure/state.ts`: pure progress, unlock, record, reward and saved-plan logic
- `src/ui/adventure/useAdventure.ts`: storage hook and `gio.adventure` and `gio.adventure.code` keys
- `src/ui/gio/rewards.ts`: `adventure-level` event
- `src/ui/gio/catalog.ts`: `adventurer` sticker
- `src/ui/components/gio/StickerArt.tsx`: sticker art
- `src/ui/pages/Privacy.tsx`: adventure storage section
- `tests/adventure-state.test.ts`: state, unlock, rewards, isolation and privacy tests
- `tests/rewards.test.ts`: event tests and sticker count

FEAT-1 (4369563), checked for the extra requirements: `src/logo/adventure/*`, `src/logo/parser.ts`, `src/logo/interpreter.ts`, `src/logo/index.ts`, `tests/adventure.test.ts`, `tests/solutions/adventure.ts`, `tests/helpers/adventure-solver.ts`.

Full diff: `git -C  diff master...HEAD`

</details>
