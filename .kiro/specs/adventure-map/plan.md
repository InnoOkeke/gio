# Implementation Plan: Adventure map (ROADMAP B)

Worktree `.worktrees\adventure-map`, branch `feat/adventure-map`, base `651437e`. Baseline verified by the planner: `npx vitest run` gives 215 passed (9 files). Work is split into three sequential FEATs (artifacts beside this file): FEAT-001 curriculum and path logic, FEAT-002 map UI and Studio integration, FEAT-003 screenshots, visual polish and docs.

## Decisions (binding for the coder)

### 1. Islands, one per concept, and how existing quests map

An island is a `Concept` for one audience. Island key = `${audience}:${concept}` (for example `coder:loops`). One island per concept keeps the existing badge, concept sticker, friend and garden tree aligned with the island: **island sailed = the existing concept badge**. Names are shared across modes (a child who switches mode sees the same world with different content). Resident friend = an existing friend (art from `FRIEND_ART`), not new art.

| Mode | Order | Island (concept) | Resident | Existing quests that move in |
|---|---|---|---|---|
| little | 1 | Shape Shore (moves) | Puff | l-walk, l-corner, l-square, l-circle |
| little | 2 | Loop Lagoon (loops) | Olly | l-repeat-square, l-triangle, l-stairs |
| little | 3 | Colour Cove (colours) | Chip | l-colours |
| coder | 1 | Shape Shore (moves) | Puff | c-line, c-square |
| coder | 2 | Loop Lagoon (loops) | Olly | c-repeat, c-star |
| coder | 3 | Bug Burrow (debugging) | Dot | c-bug-square, c-bug-triangle |
| coder | 4 | Function Falls (functions) | Bree | c-function |
| coder | 5 | Variable Valley (variables) | Nutmeg | c-shape |
| coder | 6 | Decision Dunes (decisions) | Hoot | c-dashes |
| coder | 7 | Event Forest (events) | Hop | c-game, c-sketch |
| coder | 8 | Recursion Ridge (recursion) | Spindle | c-spiral |

Reasoning: Little has three islands because blocks have no variables, functions, decisions or events; inventing blocks is out of scope. The coder order follows the existing difficulty order in `QUESTS` (loops before debugging before functions before variables) and the roadmap's examples (Variable Valley, then Event Forest, then Recursion Ridge). All 20 existing quest ids, titles, goals and targets stay unchanged, so stored progress keeps meaning.

### 2. Units, and the new quest content

Each island has **2 units of 3 quests** (about ten minutes at three to four minutes a quest). Each unit goes teach, twist, own. Totals: little 3 islands x 6 = 18 quests (8 existing, 10 new); coder 8 x 6 = 48 (12 existing, 36 new); 66 quests overall. Every new quest is checked by the existing `checkQuest` (target + `sameDrawing` in `src/logo/compare.ts`, plus `needs`); no checker change. Quest text (title, goal, hint) follows the kid-language style of the existing ones. Targets below are the authoring spec; if a test shows a drawing is ambiguous or unreachable, change numbers but keep the idea. `A | B | C` is a unit.

Little rules (a test enforces them): every number must be reachable with the block steppers (`src/ui/editor/BlocksEditor.tsx`: forward/back multiples of 10 up to 300, turns multiples of 15, circle multiples of 10 from 10 to 150, repeat 1 to 36), the target and the reference solution must convert with `toBlocks`, and `allowMirror: true` on shapes.

Little Turtles (new quests marked N):
- Shape Shore: `l-walk | l-corner | l-zigzag`(N, `FD 60 RT 120 FD 60 LT 120 FD 60`) and `l-square | l-rectangle`(N, `FD 150 RT 90 FD 70 RT 90 FD 150 RT 90 FD 70`) `| l-circle`.
- Loop Lagoon: `l-repeat-square | l-triangle | l-hexagon`(N, `REPEAT 6 [FD 60 RT 60]`, uses REPEAT) and `l-stairs | l-flower-ring`(N, `REPEAT 6 [CIRCLE 40 RT 60]`, uses REPEAT and CIRCLE) `| l-octagon`(N, `REPEAT 8 [FD 50 RT 45]`, uses REPEAT).
- Colour Cove: `l-colours | l-rainbow-triangle`(N, `REPEAT 3 [FD 120 RT 120]`, minColours 3) `| l-rainbow-box`(N, `REPEAT 4 [FD 80 RT 90]`, minColours 4) and `l-colour-rings`(N, `CIRCLE 30 CIRCLE 60`, uses CIRCLE, minColours 2) `| l-sunshine`(N, `CIRCLE 30 REPEAT 8 [FD 60 BK 60 RT 45]`, minColours 2) `| l-snowman`(N, `CIRCLE 40 PU FD 70 PD CIRCLE 30 PU FD 50 PD CIRCLE 20`, uses CIRCLE, minColours 2).

Turtle Coders (all new quests use `allowMirror: true` unless they have `presses`; `maxCommands` counts statements as `commandCount` does):
- Shape Shore: `c-line | c-ell`(N, `FD 100 RT 90 FD 60`) `| c-square` and `c-rectangle`(N, `FD 150 RT 90 FD 60 RT 90 FD 150 RT 90 FD 60`) `| c-triangle`(N, `FD 100 RT 120 FD 100 RT 120 FD 100`) `| c-circle`(N, `CIRCLE 60`, uses CIRCLE; this also makes Puff reachable in coder mode).
- Loop Lagoon: `c-repeat | c-loop-triangle`(N, `REPEAT 3 [FD 100 RT 120]`, uses REPEAT, maxCommands 3) `| c-loop-hexagon`(N, `REPEAT 6 [FD 60 RT 60]`, REPEAT, max 3) and `c-star | c-loop-spin`(N, `REPEAT 12 [REPEAT 4 [FD 60 RT 90] RT 30]`, REPEAT, max 5) `| c-loop-sun`(N, `REPEAT 24 [FD 80 BK 80 RT 15]`, REPEAT, max 4).
- Bug Burrow (each new one has a `starter` that fails): `c-bug-square | c-bug-triangle | c-bug-star`(N, starter `REPEAT 5 [FD 150 RT 72]`, target `REPEAT 5 [FD 150 RT 144]`) and `c-bug-hexagon`(N, starter `REPEAT 5 [FD 60 RT 60]`, target `REPEAT 6 [FD 60 RT 60]`) `| c-bug-typo`(N, starter `REPEAT 4 [FD 100 RIGT 90]`, target the square) `| c-bug-missing-end`(N, starter `TO TRI` newline `REPEAT 3 [FD 80 RT 120]` newline `TRI` with no END, target `REPEAT 3 [FD 80 RT 120]`; if the parser does not reject a missing END, use an unclosed bracket `REPEAT 4 [FD 100 RT 90` instead).
- Function Falls: `c-box-command`(N, teach `BOX`, target `REPEAT 4 [FD 80 RT 90]`, uses TO) `| c-triangle-command`(N, target `REPEAT 3 [FD 100 RT 120]`, TO) `| c-function` and `c-house`(N, square plus roof: `REPEAT 4 [FD 100 RT 90] FD 100 RT 90 REPEAT 3 [FD 100 LT 120]`, TO) `| c-three-squares`(N, squares 40, 80, 120 from one corner, uses TO and INPUT) `| c-square-ring`(N, `REPEAT 12 [REPEAT 4 [FD 50 RT 90] RT 30]`, uses TO and REPEAT).
- Variable Valley: `c-make-size`(N, `MAKE "size 80`, target `REPEAT 4 [FD 80 RT 90]`, uses MAKE) `| c-make-double`(N, squares 40 then 80 with `MAKE`, uses MAKE) `| c-shape` and `c-make-growing`(N, squares 20, 40, 60, 80, 100 from one corner, uses MAKE and REPEAT) `| c-make-steps`(N, four stairs of step 20, 30, 40, 50: `FD s RT 90 FD s LT 90`, uses MAKE and REPEAT) `| c-two-inputs`(N, `REPEAT 6 [FD 50 RT 60] REPEAT 8 [FD 40 RT 45]` from a `TO` with two inputs, uses TO and INPUT).
- Decision Dunes (all use IF; there is no MOD or AND, so conditions use `REPCOUNT` and comparisons): `c-half-and-half`(N, `REPEAT 6 [IFELSE REPCOUNT < 4 [FD 100] [FD 50] RT 60]`) `| c-gap-square`(N, `REPEAT 4 [IFELSE REPCOUNT = 2 [PU] [PD] FD 100 RT 90]`) `| c-bend`(N, `REPEAT 8 [FD 30 IFELSE REPCOUNT < 5 [RT 30] [LT 60]]`) and `c-dashes | c-turn-choice`(N, `REPEAT 12 [IFELSE REPCOUNT < 7 [FD 40 RT 90] [FD 20 LT 90]]`) `| c-half-hexagon`(N, `REPEAT 6 [IFELSE REPCOUNT < 4 [PD] [PU] FD 60 RT 60]`).
- Event Forest (uses WHEN, with `presses`; keys are UP DOWN LEFT RIGHT SPACE TICK): `c-one-key`(N, `WHEN "up [FD 30]`, presses UP UP UP) `| c-game | c-space-square`(N, `WHEN "space [REPEAT 4 [FD 50 RT 90] RT 30]`, presses SPACE x3) and `c-stamp`(N, `WHEN "up [FD 20]` plus `WHEN "space [CIRCLE 10]`, presses UP UP SPACE UP SPACE) `| c-ticker`(N, `WHEN "tick [FD 10]` plus `WHEN "right [RT 90]`, presses TICK TICK TICK RIGHT TICK TICK) `| c-sketch`.
- Recursion Ridge (all need RECURSION): `c-rec-stairs`(N, `REPEAT 4 [FD 20 RT 90 FD 20 LT 90]`) `| c-rec-rays`(N, `REPEAT 8 [FD 50 BK 50 RT 45]`) `| c-spiral` and `c-rec-triangle-spiral`(N, `MAKE "n 10 REPEAT 15 [FD :n RT 120 MAKE "n :n + 10]`) `| c-rec-nested`(N, five squares 100, 80, 60, 40, 20 from one corner) `| c-rec-pentagon-spiral`(N, `MAKE "n 10 REPEAT 15 [FD :n RT 72 MAKE "n :n + 10]`).

Where the content lives: new quests in `src/logo/quest-bank.ts` (`NEW_QUESTS`, type-only import of `Quest`), appended into `QUESTS` in `src/logo/quests.ts` so existing imports keep working. The island and unit layout (quest ids per unit, names, taglines, resident friend) is data in `src/ui/path/islands.ts`.

### 3. "Without hints", and the shared signal with Phase 2

Today help in a quest comes from three places in `Studio.tsx`: the QuestCard Hint button (`onHint`, about line 777), the spoken or typed `hint` command (about line 531), and the AI "Explain my code" / `explain` command (about lines 512 and 579) which can describe the answer. These count as help. These do not: the faint goal drawing on the stage (it is the goal), the checker's feedback after a run, Step, read-aloud, running again, and a debugging quest's starter code. Help counts only while the quest is not yet solved, and resets when a quest is started.

Shared signal, new file `src/ui/path/help.ts`:

```ts
export type HelpSource = 'hint' | 'explain' | 'tutor';
export interface HelpTracker { note(source: HelpSource): void; used(): boolean; reset(): void }
export function createHelpTracker(): HelpTracker           // pure, tested
export function useQuestHelp(): HelpTracker                // stable object held in a ref, no re-render
```
Studio holds one tracker, `reset()` in `startQuest`, `note()` at the three sites, and passes `used()` into `progress.complete(id, helped)`. **Integration point for Phase 2:** the tutor hint ladder must call `help.note('tutor')` from each rung that tells the child more than the goal already shows. A rung that only re-states the goal or asks the child to re-read may skip the call; that choice stays with Phase 2. If Phase 2 lands first, the merge step wires `note('tutor')` into its ladder; if this lands first, Phase 2 imports `useQuestHelp`. A doc comment in `help.ts` states this contract.

Stars (kid wording, never punishing): a quest solved with no help earns a **gold star**; solved after help, a **silver star**. A silver quest can be replayed and upgraded to gold at any time; gold is never downgraded. The QuestCard tells the child when they use a hint: "Hint used. This one will be a silver star. You can try it again later for gold."

### 4. Mastery, unlock order and spaced review

- **Unit mastered** = at least 2 *different* quests in the unit have a gold star. The third quest is a bonus that stays open. If a child has used hints on all quests, retrying a silver one is the way forward (no extra content needed).
- **Island sailed** = every unit mastered. Sailing is stored with its date and never undone. This is when `progress.complete` reports `newBadge` (the existing concept badge) so `rewards.record({kind:'quest-done', newBadge})` grants the concept sticker and tree exactly as today.
- **Unlock order.** Quest: open if the quests before it in its unit are all cleared (silver or gold), or it is cleared itself. Unit 2: opens when unit 1 is mastered. Island: opens when the previous island (same mode) is sailed. First island always open. Never lock what a child already did: any island, unit or quest that contains a cleared quest stays open (this is the reading that keeps old and out-of-order progress working). Locked islands show a gentle "Sail Loop Lagoon first" sheet with a button that goes there; no dead ends.
- **Next stop** (the one "Go!" button on the map and the QuestCard's "Next quest"): first open uncleared quest in the earliest unmastered unit of the earliest unsailed open island. If a unit has all quests cleared but fewer than two gold, the next stop is its first silver quest ("Try it again on your own"). When everything is sailed, the next stop is a due review, else the first uncleared bonus quest, else a "you sailed every island" message with the garden button.
- **Spaced review.** When an island is first sailed on date D, its review is due on D + 2 days. Intervals by successful review: 2, 7, 21, then 60 days (repeats at 60). A review is a short visit of **2 quests**: the two cleared quests of that island with the oldest last-done date (ties by island order), excluding ones used in the last review when enough others exist. Both solved gold: box + 1 and next due = today + interval. Any help: box unchanged, due = today + 2. Boxes never go down and nothing is ever locked or lost by a late review, in line with the calm weekly streak. At most one review is offered at a time (the most overdue) and at most one review is completed per calendar day. Reviews are optional: a quiet ribbon on the map ("Loop Lagoon misses you. A 3 minute visit?") and a small sun dot on the header button, no counts, no red. A finished review counts as a learning day through the existing `record` call. Dates reuse the helpers in `src/ui/gio/rewards.ts` (`localDateKey`, plus `addDays` and `dayDiff`, which this plan exports; no second date implementation). A clock set backwards simply makes a review not yet due.

### 5. How the map relates to the garden and friends

The map is the world outside; the garden is Gio's home, and both read the same state. Nothing is stored twice.
- Same visual language: the map reuses the garden's sky and hills palette (`#9fdcf7` to `#e6f7fd`, greens, sun) and the same `Flower` and `Tree` art, extracted from `GardenScene.tsx` into `src/ui/components/gio/GardenArt.tsx` and imported by both.
- Resident friends: each island shows its friend with `FriendPicture`. Not yet met (not in `rewards.friends`): a soft silhouette with a sleeping pose and an a11y label "Olly lives here. Meet him by using REPEAT"; met: full colour with the friend's gentle idle animation already in `FriendArt`. The map never grants friends; `rewards.ts` still does.
- A sailed island gets its tree and the concept sticker (the existing sticker art, `StickerPicture`) on the island; the same tree appears in the garden (`badges.earned`). Each cleared quest keeps growing a garden flower. The garden's flower layout is changed to three staggered rows when there are more than 24 quests so 48 flowers do not overlap.
- Gio (`TurtleSprite`, mood from `GioMood`) stands on the current island and hops to the next one when it opens; the mastery moment uses mood `cheer`. A "Gio's garden" button in the map header opens the existing `GardenSheet` (props unchanged).
- Weekly streak: unchanged. Completing a quest or a review already adds a learning day through `record`.

### 6. Migration of existing progress

`gio.progress` (JSON array of cleared quest ids) stays the single source of "cleared" and keeps its format, so rollbacks, `scripts/gio-shots.ts` seeds and Phase 2 stay valid. `gio.rewards` is untouched. New key `gio.path` (v1) holds only what is new:

```ts
interface PathState { v: 1; quests: Record<string, { s: 'clean' | 'helped'; d: string }>; sailed: Record<string, string>; kept: string[]; reviews: Record<string, { box: number; due: string; last: string[] }>; reviewedOn: string | null }
```
(`clean` is the data name for a gold star, `helped` for silver.)
- `parsePath(raw)` never throws and drops unknown ids and bad dates, like `parseRewards`.
- `migrate(clearedIds, raw, today)`: every id in `gio.progress` with no record is treated as `clean` with `d = today` (they did it before hints were tracked; no one is penalised). An island with any cleared quest is open. **Badges never disappear:** at first load, for each `audience:concept` where every one of the 20 original quest ids (a constant `LEGACY_QUEST_IDS` in `src/ui/path/legacy.ts`) of that concept and audience is cleared, the key goes into `kept`; a badge counts as earned when `kept` includes it or the island is sailed. Islands that are already sailed by the new rule at migration time get `sailed[key] = today` and a first review at today + 2 (no instant nagging). Existing `rewards.stickers`, `friends` and `days` are never recomputed.
- Writes: `complete` appends to `gio.progress` as it does now and writes `gio.path`. Storage errors stay in memory for the visit, as today.
- `useProgress(audience)` in `src/ui/progress.ts` keeps `completed`, `quests`, `badges`, `complete`; `complete` becomes `complete(id, helped)` returning `{ newBadge, star, unitMastered, islandSailed, opened }`; it gains `path` view helpers. `Badge` keeps its shape (`done`, `total` count cleared quests in the island).
- `/privacy` (`src/ui/pages/Privacy.tsx` line 42) is updated to name the new data: which quests got a gold or silver star, which islands are sailed, and the calendar dates used to plan reviews; all in the browser only, never sent.

## Ordered work

- [ ] 1. **Content and path logic (FEAT-001).** Create `src/logo/quest-bank.ts` with the 46 new quests exactly as specified above and append them to `QUESTS` in `src/logo/quests.ts`. Create `src/ui/path/islands.ts` (islands, units, residents), `src/ui/path/legacy.ts`, `src/ui/path/state.ts` (pure: `parsePath`, `migrate`, `recordQuest`, `questState`, `unitState`, `islandState`, `nextStop`, `reviewDue`, `reviewPlan`, `finishReview`), `src/ui/path/help.ts`. Export `addDays` and `dayDiff` in `src/ui/gio/rewards.ts`. Update the concept sticker hint strings in `src/ui/gio/catalog.ts` (`CONCEPT_HINT`) to say how to sail the island. Rewrite `useProgress` in `src/ui/progress.ts` on top of the pure state. Make the minimum edits in `src/ui/pages/Studio.tsx` so it still builds and behaves: a help tracker with `note` at the hint button, spoken hint and explain sites, `reset` in `startQuest`, `progress.complete(q.id, help.used())`, and `nextQuest` using `progress.nextStop`. The old `QuestMap` list still opens at this point.
  Files: `src/logo/quest-bank.ts`, `src/logo/quests.ts`, `src/ui/path/*.ts`, `src/ui/progress.ts`, `src/ui/gio/rewards.ts`, `src/ui/gio/catalog.ts`, `src/ui/pages/Studio.tsx`, `tests/quests.test.ts`, `tests/path.test.ts`.
  Verify: `npm run typecheck`, `npm run lint`, `npm test` (215 existing plus new tests all pass).

- [ ] 2. **Map UI and Studio integration (FEAT-002).** Build `AdventureMap` (full-screen sheet on phones, wide centred sheet on tablet and desktop, winding trail of islands, Gio on the current island, "Go!" button, review ribbon, garden button), `IslandSheet` (units, quest tiles with empty, silver, gold, lock and bonus states, "2 gold stars to master" pips), `IslandArt` (per-island scene in the concept colour plus resident), `MasteryMoment` overlay (unit mastered, island sailed, review done; Gio cheer, friend art, "next island opens"), copy in `src/ui/path/lines.ts` (plain text, no emoji, read aloud once), `MapIcon` in `icons.tsx`, new CSS in `src/ui/styles.css` using the existing tokens and the global reduced-motion rule. Replace `QuestMap` in Studio with the map; the header button shows islands sailed (for example `2/8`) and a small sun dot when a review is waiting. `QuestCard` shows island, unit and quest position, a review banner ("Review 1 of 2") and the star result. Extract `Flower` and `Tree` into `components/gio/GardenArt.tsx` and change the garden flower rows. Review flow in Studio: `startReview(islandKey)` plays the two chosen quests, then `finishReview`. Show `MasteryMoment` only after the friend dialog queue is empty. Update `Privacy.tsx`, `README.md` and `docs/ROADMAP.md` (item B marked Built). Update the Quests-button flow in `scripts/gio-shots.ts` (it clicks `Quests` then `Loop it`).
  Files: `src/ui/components/{AdventureMap,IslandSheet,IslandArt,MasteryMoment,Quests,GardenScene,icons}.tsx`, `src/ui/components/gio/GardenArt.tsx`, `src/ui/path/lines.ts`, `src/ui/pages/{Studio,Privacy}.tsx`, `src/ui/styles.css`, `scripts/gio-shots.ts`, `README.md`, `docs/ROADMAP.md`.
  Verify: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` all pass.

- [ ] 3. **Screenshots, polish and final checks (FEAT-003).** Add `scripts/map-shots.ts` and `npm run check:map-shots` (own CDP helper, built like `scripts/gio-shots.ts`, so Phase 2's edits to that file do not conflict). Run `npm run build`, start the server with `PORT=3201` (`npm start`; the UI needs no Bedrock variables), and capture both modes at phone 390x844, tablet 820x1180 and desktop 1440x1000 into `.agents\tasks\adventure-map\shots\`: map for a new child, map mid-journey with a locked island and a waiting review, an island sheet, a quest in a unit (QuestCard with stars), a unit mastery moment, an island-sailed moment, and a review in play. Seed `gio.mode`, `gio.progress` and `gio.path` like a returning child (dates computed from today); reach the mastery and review moments by really solving quests in the page. Look at every image and fix spacing, contrast, tap size, overflow and animation issues until each looks right. Stop the server, delete temporary `.ps1` files. Then run the full check set once more.
  Files: `scripts/map-shots.ts`, `package.json`, plus UI fixes found in review.
  Verify: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run check:python` all pass; `npm run check:map-shots` exits 0 and writes the pictures.

## Test plan (new tests, all in the node environment, no DOM)

`tests/quests.test.ts` (extend): a reference solution for each of the 66 quests passes `checkQuest`; a solution table covers every id (fails the build when a quest has none); empty code fails every quest; every starter fails; every target runs; the 4 friend-unlocking features are reachable by solutions; every Little target and solution converts with `toBlocks` and sits on the block steppers' grid; the solution of a `RECURSION` quest fails with the target code (needs the feature); coder quest counts are 48 and little 18, ids are unique.

`tests/path.test.ts` (new): content integrity (every quest in exactly one unit, units of 3, islands in the specified order, resident friend exists); mastery (two different gold quests master a unit, silver and the same quest twice do not, retry upgrades silver to gold, gold never downgrades, island sailed once all units mastered and never undone); unlock order (quest, unit, island, the touched-stays-open rule, locked island with the previous one unsailed); next stop in each case above; review scheduling (due at sailing + 2, interval ladder 2/7/21/60, help keeps the box and sets +2, never goes down, picks the two oldest quests, skips the last review's quests, one review per day, most overdue first, backwards clock not due); migration (legacy ids become gold with today's date; `kept` computed with the old all-quests rule for each audience; existing sailed islands get a review at +2; `parsePath` survives junk, wrong types, unknown ids; `gio.progress` ids never removed; `rewards` unchanged by migration); help tracker (note, used, reset, no effect after a quest is solved is handled by the caller test via `recordQuest`).

## Risks to check while building

- Phase 2 edits `Studio.tsx` (hint ladder, first win) and maybe `Privacy.tsx`; keep Studio edits small and named (`help`, `startReview`, `masteryMoment`) so the merge step can integrate. `GardenSheet.tsx` is not touched.
- `GardenScene` flower positions depend on `quests.length`; the layout change is covered by screenshots.
- `scripts/gio-shots.ts` flow `Quests` then `Loop it` must be rewritten for the map or `npm run check:shots` breaks.
- localStorage is not available in the vitest node environment, so all logic is in pure modules and the hook stays thin.

## Digest

| File | Block to change | Covered by | Verified |
|---|---|---|---|
| `src/logo/quests.ts` | `QUESTS` array (lines 47-70) becomes base + `NEW_QUESTS`; `Quest`, `Concept`, `Feature`, `checkQuest` (line ~137) unchanged | `tests/quests.test.ts` | read; `checkQuest` compares target with `sameDrawing`, then `needs.uses`, `maxCommands`, `minColours` |
| `src/logo/compare.ts` | none | `tests/quests.test.ts` drawing comparison block | read |
| `src/ui/progress.ts` | `useProgress` (all of it), `Badge`; keys `gio.progress` | `tests/path.test.ts` | read; completed list is the stored array of ids |
| `src/ui/gio/rewards.ts` | export `addDays` (line ~60) and `dayDiff` (line ~70); `applyEvent`, `backfillFromProgress` unchanged | `tests/rewards.test.ts` (exists) | read |
| `src/ui/gio/catalog.ts` | `CONCEPT_HINT` strings (line ~52) | `tests/rewards.test.ts` (checks only non-empty hints) | read |
| `src/ui/rewards.ts` | none (hook reads `gio.progress` for first-time backfill) | n/a | read |
| `src/ui/pages/Studio.tsx` | `startQuest` (337), `nextQuest` (358), `checkActiveQuest` (383-411, `progress.complete` at 397), hint sites 531 and 777, `explain` (579) and its `doCommand` case (512), header Quests button (756), `QuestMap` render (866), `QuestCard` render (777) | screenshots | read; no DOM test exists for Studio |
| `src/ui/components/Quests.tsx` | `QuestMap` replaced by the map; `QuestCard` (props at line ~108) gains context props | screenshots | read |
| `src/ui/components/GardenScene.tsx` | `Flower`, `Tree` move to `gio/GardenArt.tsx`; `flowerAt` layout (line ~74) | screenshots | read; props `quests, completed, badges, friends` |
| `src/ui/pages/Privacy.tsx` | paragraph at line 42 ("What stays in the browser") | screenshots of /privacy not required; read in review | read |
| `scripts/gio-shots.ts` | friend flow clicks `Quests` then `Loop it` (about lines 165-170) | `npm run check:shots` | read |
| new `src/ui/path/*`, `src/logo/quest-bank.ts`, map components, `scripts/map-shots.ts` | created | `tests/path.test.ts`, `tests/quests.test.ts`, screenshots | n/a |

Build and test commands (from `package.json`, read): `npm run typecheck`, `npm run lint`, `npm test` (vitest, `tests/**/*.test.ts`, node environment), `npm run build`, `npm run check:python`. Baseline: 215 tests pass today. Interpreter facts read: comparisons `< > = <= >= <>`, `REPCOUNT`, `IFELSE`, `CIRCLE r` draws 5-degree segments around the turtle, no `MOD` or `AND`, game keys `UP DOWN LEFT RIGHT SPACE TICK`. The server reads Bedrock variables lazily (`src/ai/bedrock.ts`), so `PORT=3201 npm start` serves the UI without `.env`.
