# Adventure map (ROADMAP item B): islands, stars, mastery and spaced review

The quest list becomes a winding map of islands, one per concept (3 in Little Turtles, 8 in Turtle Coders), each with 2 units of 3 quests. Quests grew from 20 to 66, all checked by the existing `checkQuest`. A unit is mastered with 2 different gold stars (no help), and an island is sailed when all its units are mastered. Sailed islands come back as optional 2-quest reviews at 2/7/21/60 days. `gio.progress` is unchanged and the new `gio.path` holds only the stars, sail dates and review schedule. Studio feeds a shared help tracker into the star decision.

Watch for: the 800 ms mastery-moment timer is not cancelled when a new quest starts (likely, minor); the "New badge" toast overlaps the Go bar or Run row on phones for a few seconds (known, cosmetic).

**Verdict**: APPROVED

## High-level view

Path rules are pure and separate from React (`src/ui/path/state.ts`). Mastery, unlocking, next stop, review scheduling and migration are unit-tested without a DOM. `useProgress` is a thin storage wrapper over them. The old `gio.progress` array stays the single source of "cleared", so rollbacks and Phase 2 keep working.

Migration is conservative. Every old cleared id becomes gold dated today, so nobody loses a quest. Old concept badges are frozen into `kept` using the 20 legacy ids, and any island that already has a cleared quest stays open. Islands that are already sailed at migration get a first review at today + 2, so there is no instant nagging. `gio.rewards` is not touched.

The help signal is a small tracker (`help.ts`) with `note('hint' | 'explain' | 'tutor')`, `used()` and `reset()`. Studio notes it at the Hint button, the spoken hint and Explain (only while the quest is unsolved), resets it in `startQuest`, and passes `help.used()` to `progress.complete`. The contract for Phase 2 (`note('tutor')` from each rung that tells more than the goal) is documented in the file.

The map, island sheet and mastery moment look finished. They reuse Gio, friend art, sticker art and the garden's `Flower` and `Tree`, with no duplicated reward state. The map needs no network call. Only the optional "Explain my code" uses AI, and it counts as help.

<details>
<summary>Issues (3)</summary>

1. **Mastery timer not cancelled (likely, minor)**: `startQuest` and `leaveQuest` call `setMasteryMoment(null)` but do not clear `momentTimer`. A child who presses Next within 800 ms of a solve gets the Unit mastered or Island sailed overlay on top of the next quest, and "Keep going" then jumps to the next stop. Fix: `window.clearTimeout(momentTimer.current ?? undefined)` in `startQuest` and `leaveQuest`.
2. **Toast overlaps the bottom controls on phones (confirmed in `little-phone-5-unit-mastered.png`)**: "Quest complete: ..." sits over the Run and Step row behind the overlay for about 5 s. Suppress the toast while a mastery moment is pending, or raise it above the bar.
3. **Count pill has an aria-label on a plain span (possible)**: the header "1/8 sailed" `aria-label` on a generic `<span>` is not reliably announced. Use `role="status"` or put the label in visually hidden text.

</details>

<details>
<summary>Details</summary>

### Requirement checks

**Progress carries over.** `migrate` keeps every id in `gio.progress` and records it as gold dated today. It computes `kept` once, on the first run, with the old all-legacy-quests rule per mode, and it applies the touched-stays-open rule to islands, units and quests. `parsePath` never throws and drops unknown ids and bad dates. `rewards.backfillFromProgress` now judges concept stickers by the 20 legacy ids only. FEAT-001 records 255 new tests covering this, and `tests/path.test.ts` lists migration, kept badges and `gio.progress` ids never removed. I did not re-run the suites. The recorded result is 470 passing (215 old and 255 new), plus typecheck, lint, build, check:python, `check:map-shots` (102 shots, fails on sideways overflow at 390 px) and `check:shots`, all exit 0.

**Privacy page.** `Privacy.tsx` now names gold and silver stars, sailed islands and the calendar dates used for reviews, all in the browser only. Server receives none of it.

**No AI dependency.** A grep of `src/ui/path`, `src/logo` and the map components finds no fetch, API or Bedrock use. Quests, mastery and review are fully local. AI appears only through the existing Explain command, which counts as help.

**No mocks or placeholders.** No TODO, FIXME, placeholder, mock or lorem text in the new modules. The quest bank holds real targets with reference solutions.

**Every quest is checkable.** A solution table covers all 66 ids. The tests check that each solution passes `checkQuest`, that empty code and every starter fail, that every target runs, and that Little targets and solutions convert to blocks on the stepper grid. This relies on the FEAT evidence only.

**Shared help signal for Phase 2.** `help.ts` exports `createHelpTracker` and `useQuestHelp` with the documented tutor contract. Studio holds one tracker. The signal is not noted after the quest is solved, and the faint goal, feedback, Step, read-aloud and starter code do not count.

**Accessibility.** `useDialog` gives focus-in, a Tab trap, Escape and focus return. Dialogs have `aria-labelledby`. Island cards carry state in their labels, including "locked, sail X first", "Gio is here" and "a review is waiting". The header button announces islands sailed and a waiting review. Locked islands open a sheet with a way forward, so there are no dead ends. Motion goes through CSS covered by the global reduced-motion rule. The dialog is full screen on phones and capped at 720 px on desktop.

### Visual review

I opened Little and Coder shots at phone (390) and desktop (1440). The map has a calm sky gradient, white island cards with a clear state pill (Sailed, You are here, Locked), a dotted green trail for sailed paths and a dashed trail for locked ones, and Gio standing on the current island. The Go bar at the bottom is one big green button with the next quest named. The island sheet shows units with star pips, a "Mastered" chip, and gold, silver ("Try for gold"), "Next", bonus and locked tiles. These read at a glance and the tap targets are large. The Unit mastered overlay is clear and kind: Gio, two big stars, "Keep going" and "See the map". Contrast and spacing are good, and I saw no clipping or overflow. On desktop the map is a narrow 720 px sheet over the Studio, which is tidy and keeps one column readable. Only two islands are visible at once there, so the world feels less wide than it could. That is a polish idea for later and does not block.

### Residual risks

The mastery timer race (issue 1) and the toast overlap (issue 2) are the only behavioural or visual defects found. Neither loses progress.

</details>

<details>
<summary>File map</summary>

Full diff: `git diff 651437ea651feafbb1e3bb720cc304b1537436a1...HEAD` in `.worktrees/adventure-map`.

- `src/logo/quest-bank.ts`, `quests.ts`: 46 new quests appended to `QUESTS`
- `src/ui/path/{state,islands,legacy,lines,help}.ts`: pure path rules, island layout, legacy ids, copy, help tracker
- `src/ui/progress.ts`: `useProgress` rebuilt on the path state, `complete(id, helped)`
- `src/ui/gio/{rewards,catalog}.ts`: exported date helpers, island-oriented sticker hints
- `src/ui/components/{AdventureMap,IslandSheet,IslandArt,MasteryMoment}.tsx`: new map UI
- `src/ui/components/{Quests,GardenScene,icons}.tsx`, `gio/{GardenArt,FriendArt}.tsx`: QuestCard context, shared garden art, 3-row flowers, friend SVG fix
- `src/ui/pages/{Studio,Privacy}.tsx`: wiring, reviews, privacy text
- `src/ui/useDialog.ts`, `styles.css`: dialog focus handling, map styles
- `scripts/{map-shots,gio-shots}.ts`, `package.json`: screenshot tooling
- `tests/{path,quests}.test.ts`: new and extended tests
- `README.md`, `docs/ROADMAP.md`: item B marked Built

</details>
