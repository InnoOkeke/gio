# Adventure scene, player, art, narration, map description and sound cues (FEAT-3)

Reviewed commit `fec11a9` (the only commit after FEAT-2 `9e63bd2`) on `gio-adventure-logic`, against design section 11 FEAT-3 and sections 3 to 8. FEAT-3 adds components and pure helpers under `src/ui/adventure/` (scene, player, actions, scene-state, describe, cues, tile and creature art) plus four test files and a one-line `vitest.config.ts` change (automatic JSX runtime). Nothing is imported by a page or route yet, so the build has no adventure chunk until FEAT-4. The scope matches the design, and the checklist items all hold. The findings below are small and none blocks FEAT-4.

Watch for: a cage tile with no `friend` on the level is invisible (possible); `describeScene` can print "Flag ." when a level has goals in more than three places (confirmed by reading, unreachable with current levels).

**Verdict**: APPROVED

## High-level view

The player is a clock-free state machine. `buildActions` folds the flat `AdvEvent` trace into actions, `AdventurePlayer.advance(seconds)` walks them, and `sceneAt` rebuilds the whole scene from the trace for every frame. Step, Finish, Reset and seek therefore cannot drift, and the timing is testable without a browser. `runOnFrames` is the only part that touches `requestAnimationFrame`, and it caps a frame at 0.25 s.

The scene is one SVG per map with shared `<symbol>` tiles reused through `<use>`, Gio as the existing `TurtleSprite` in a CSS-transformed layer, and a `role="img"` label built by `describeScene`. Shapes carry meaning (waves, bars, padlock, diamond), not colour alone, as section 8.5 asks. Reduced motion is honoured in the player (`tween` false), and sound goes through the existing `sound` engine, so the toggle silences it.

The checklist is satisfied. Adventure words stay out of the global vocabulary, the `gio.adventure` keys are on `/privacy`, and nothing from FEAT-4 to FEAT-8 is present.

<details>
<summary>Issues (3)</summary>

1. **Cage without friend is invisible (possible)** — `AdventureScene` draws the bars only inside `CagedFriend`, which needs `level.friend`. `tileFor` has no `F` case and `validateLevel` does not require `friend` when the map has an `F`, so such a level shows plain ground while `describeScene` says "Caged friend". Either draw the bars for every `F` (critter art when no friend) or have `validateLevel` require `friend`. This is not hit by the Maze data, where maze-05 sets `friend`.
2. **"Flag ." with many places (confirmed, unreachable today)** — `placesOf` returns `''` when a thing sits in more than three distinct places. `Flag ${placesOf(...)}.` and `Gate ${...}.` then print with no place, unlike `thing()`, which drops it. Use the same guard, for example "Flag in several places". No current level has this.
3. **Privacy key test is a source-text check (informational)** — the privacy assertion in `tests/adventure-state.test.ts` reads `Privacy.tsx` and matches strings. It does cover both keys, and design section 9 asks for the existing Privacy test to be extended. A render check can come in FEAT-4 when the page tests are touched. No action needed now.

</details>

<details>
<summary>Details</summary>

### Checklist against the request

The four test files named in the request exist and are substantial. `tests/adventure.test.ts` and `tests/adventure-state.test.ts` come from FEAT-1 and FEAT-2. FEAT-3 adds `tests/adventure-player.test.ts` (timing at all three speeds, carry-over, pause, step, finish, seek, reset, replay, narration, moods, `runOnFrames`, cues), `tests/adventure-describe.test.ts` (whereWords, the design's exact `describeScene` sentence for maze-01, row table, narration of every Maze reference) and `tests/adventure-scene.test.ts` (aria-label, no canvas, `<use>` reuse, every level in every realm palette, unique symbol ids, boss mood). A grep of the whole branch diff for `vi.mock`, `vi.fn`, `vi.spyOn`, `TODO`, `FIXME`, `stub`, `placeholder` and `mock` found nothing. The tests use real levels and the real engine through `tests/helpers/adventure-lab.ts`.

Only `levels/index.ts` and `levels/maze.ts` exist, with no Woods, River, Swamp, Cave, Hills or Castle data. There is no `Adventure.tsx`, `AdventureLevel.tsx`, `adventure.css`, route, Studio "Play" button, `adventure-shots` script or `Little` block change. `src/ui/adventure/` has no importer outside itself, which matches the commit message's "no adventure chunk until FEAT-4".

`ADVENTURE_WORDS` is referenced only inside `src/logo/adventure/`. A grep for `'SWIM'`, `'REST'`, `'AHEAD'` and `'GEMS'` in the rest of `src` found nothing. The parser takes the words through the optional `words` argument, as design 4.2 says, so the global `PRIMITIVES` is untouched.

`Privacy.tsx` has a "Gio's Adventure" section that names `gio.adventure` and `gio.adventure.code`, says neither is sent and neither changes quest progress. This arrived in FEAT-2 and is still in place.

### Recorded results

The commit message records lint, typecheck and build at exit 0, `npm test` at 1801 passing in 43 files (1743 old plus 58 new), a 570 kB main chunk, and 16 precache entries at 1,546,325 B raw (816,969 B gzip). The raw precache is 2,733 B above the design's 1,543,592 B baseline, well within the 15 percent budget. The suites were not re-run, as instructed. The counts are consistent with FEAT-2's recorded 1743 in 40 files plus three new test files (58 tests).

### Player and trace folding

`buildActions` gathers pending non-terminal events (gem, beat, hit, bump) with the terminal event (step, swim, jump, turn, free, rest, lose, win), so every action owns a contiguous event range. A test asserts the ranges cover the trace with no gaps. A trailing group of non-terminal events becomes a synthetic `rest` action so nothing is dropped. Runs of plain steps on one line and one heading are narrated as one sentence ("Gio walks 3 steps"), and any run containing a gem or power-up is split so the extra is said with its step. Finish narrates and sounds only the last action, which avoids a burst of audio.

### Scene rendering

The scene sizes itself by `aspectRatio: cols / rows` inside a `maxHeight: 100%` box, so non-square maps are letterboxed as design 8.6 requires, and a test covers a 3 by 7 map. Grumbles move with a CSS `transform` in pixels on SVG groups, which is in user units and scales with the `viewBox`. Gio's layer is positioned in percent of the scene, so it follows resizes without a re-render.

### Cage tile and description edge cases

The cage drawing is tied to `level.friend` (issue 1), and `placesOf` hands back an empty string for more than three places (issue 2). Both sit in code the Maze levels never reach, so they cost nothing today. They will matter when FEAT-7 and FEAT-8 author boss and cave maps with several goals or an unnamed cage.

</details>

<details>
<summary>File map</summary>

Diff: `git -C  diff master...HEAD` (FEAT-3 alone: `git show fec11a9`).

- `src/ui/adventure/AdventurePlayer.ts`: action-by-action player, speeds, `runOnFrames`
- `src/ui/adventure/AdventureScene.tsx`: SVG scene with Gio layer and aria-label
- `src/ui/adventure/actions.ts`: trace to actions, narration text, cue and mood per action
- `src/ui/adventure/scene-state.ts`: pure `sceneAt` / `initialScene`
- `src/ui/adventure/describe.ts`: scene sentence, row table
- `src/ui/adventure/cues.ts`: nine sound cues as tone lists
- `src/ui/adventure/art/tiles.tsx`, `art/creatures.tsx`: tile symbols, realm palettes, Grumble, critter, boss
- `tests/adventure-player.test.ts`, `adventure-describe.test.ts`, `adventure-scene.test.ts`, `tests/helpers/adventure-lab.ts`: new tests and helper
- `vitest.config.ts`: automatic JSX runtime for component tests

</details>
