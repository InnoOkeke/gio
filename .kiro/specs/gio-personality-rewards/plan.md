# Implementation Plan: Gio's personality (ROADMAP A) and gentle rewards (ROADMAP I)

Worktree: `.worktrees\gio-personality-rewards` (branch `gio-personality-rewards`, base master 0d34471). Use `git -C <worktree>` and absolute paths. Master will move (Phase 1 workflow); keep edits to `Studio.tsx` small and put new logic in new files so a later merge is easy.

Build and test commands (from `package.json`): `npm run typecheck`, `npm run lint`, `npm test` (vitest, `tests/**/*.test.ts`, node environment, no DOM), `npm run build`, `npm run check:python`.

## Decisions (with reasoning)

**1. Garden, not aquarium.** Gio's friends include a squirrel and an owl, which cannot live in water. A garden holds every friend; a pond in the garden holds the octopus and pufferfish. Growth is easy to see (flowers, trees), and it fits the app's green and yellow palette. The garden is derived from stored facts (completed quests, badges, friends), never stored itself, so it cannot drift from real progress.

**2. Learning signals (nothing is earned by tapping).**
- *Quest completed*: the existing `checkQuest` pass, recorded once by `progress.complete`.
- *First credited successful run that uses a concept*: a run that parses and finishes without error and whose program contains the feature, read with the existing `features()` from `src/logo/quests.ts`.
- *Credited* means the code is not one of: the latest AI answer unchanged, a quest's `starter` unchanged, or code opened from a shared link unchanged. A child who only presses Run on code someone or something else wrote learns nothing, so it earns nothing. Once they edit the code or build it themselves, it counts.
- *Bug fixed*: a credited successful run after a run that failed with an error (different code), or completing a `debugging` quest.
- *Colours*: a credited run that draws with at least 2 colours.
- Existing users with progress get a one-time **backfill** from `gio.progress`, so nobody loses what they earned before this release. This is real data, not demo data.

**3. Friends (9). One per big idea, only what the child can actually reach in their mode.**

| Friend | Idea | Unlock event | Modes |
|---|---|---|---|
| Olly the octopus | loops | credited run uses `REPEAT` | little, coder |
| Dot the ladybird | debugging | bug fixed | little, coder |
| Chip the chameleon | colours | credited run with 2+ colours | little, coder |
| Puff the pufferfish | circles | credited run uses `CIRCLE` | little, coder |
| Nutmeg the squirrel | variables (stores things) | `MAKE` | coder |
| Hoot the owl | decisions | `IF` / `IFELSE` | coder |
| Bree the beaver | functions (builds new commands) | `TO ... END` | coder |
| Spindle the spider | recursion (a web that spins into itself) | recursive procedure | coder |
| Hop the frog | events (jumps when a key is pressed) | `WHEN` | coder |

The three friends named in the roadmap (octopus, squirrel, owl) are kept. The extra six cover every remaining concept in `CONCEPTS`. Little Turtles only see the four friends their blocks can reach, so a 6-year-old is never shown locked things they cannot do. Friends already earned stay in the garden if the child changes mode.

**4. Stickers (11). Earned by learning, placed by choice.** One per concept badge (9, using the existing `CONCEPTS[...].badge` names) plus "First drawing" (first credited run that draws a line) and "Bug fixer" (first bug fixed). Gio's shell has 7 spots (centre hexagon + 6 segments, matching the existing sprite). A new sticker is placed automatically in the first free spot, so it appears on Gio the moment it is earned. The child can then swap which earned stickers they wear. With 11 stickers and 7 spots, decorating is a real choice. Each sticker has its own shape and glyph, never colour alone.

**5. Calm streak.** Store the local calendar dates (`YYYY-MM-DD`) on which a learning signal happened (max 400, oldest dropped). Show two numbers only: "days you learned this week" (a 7-dot strip for the last 7 calendar days, learned = filled, not learned = soft empty dot, no X, no red) and "days in total" (never decreases). Nothing resets to zero. No timers, no loss, no push. If the child has been away 3+ days, Gio's welcome line is "Welcome back! Your garden kept growing." The garden never wilts.

**6. Reactions vs read-aloud vs Phase 1's kid-safe redirect.**
- Moods: `idle`, `happy` (dance, closed smiling eyes), `curious` (head tilt, raised brow, used when code errors or a quest is not yet right), `thinking` (while AI works), `cheer` (badge, friend, sticker), `calm` (steady gentle nod).
- Mood is visual only. It never changes, delays or adds to the bubble text, so read-aloud (`useReadAloud`, which speaks `bubble.text` when it changes) is untouched.
- A friend's introduction is folded into the one bubble message, so one utterance is spoken and `speak()` (which cancels the previous speech) never cuts anything off. The friend dialog itself is silent.
- No emoji in any bubble text (speech would read them oddly).
- `BubbleMessage` gets an optional `mood`. Default mapping from `kind`: success to happy, problem to curious, info to idle. Phase 1's redirect message must set `mood: 'calm'`: no tilt (it would read as "you did something wrong"), no dance, no reward line appended, text and speech unchanged. If Phase 1 is not yet on this branch, add the optional field now. The fixer/merge step must grep master's redirect code after the merge and set `mood: 'calm'` there.
- The interpreter's error messages are left exactly as they are (they teach). Gio's personality lines only replace the generic success and greeting strings in `Studio.tsx`.

**7. Accessibility.**
- `prefers-reduced-motion`: the existing global rule collapses animations to 1 ms. Every new infinite animation ends on its rest pose, and mood faces (eyes, mouth, brow) still show, so the reaction is readable without motion. Tilt and dance are the only motion.
- Sprites and garden art are `aria-hidden` or `role="img"` with a full text label ("Your garden has 5 flowers, 2 trees and 3 friends: Olly, Dot, Chip"). Friends and stickers are real lists/buttons with names, `aria-pressed` for worn stickers, and 44 px minimum touch targets.
- The friend dialog uses `role="dialog"` with `aria-labelledby`, moves focus to its button, closes on Escape and returns focus to where it was.
- Contrast: text uses existing tokens (`ink`, `ink-2`, `green-deep`, ...); new text pairs must be at least 4.5:1. Empty streak dots are shape-distinct (outline) as well as lighter.
- No sound is added (no audio assets exist; synthesised beeps would be placeholder-like and annoying on a shared phone).

**8. Privacy.** One new key, `gio.rewards`, in localStorage, written the same way as `gio.progress` (try/catch, works for the visit if storage is blocked). Nothing is sent anywhere. No leaderboard. If Phase 1's privacy page lists stored keys, add `gio.rewards`.

**9. Decomposition.** Three sequential features in the one worktree: FEAT-001 pure rules and storage (testable in node), FEAT-002 Gio's face, reactions, friend art and Studio wiring, FEAT-003 the Garden sheet, streak, shell picker, docs and visual verification.

## Ordered items

- [ ] 1. **Pure rules** in `src/ui/gio/` (no React, no DOM, so vitest in node can import them): `catalog.ts` (FRIENDS, STICKERS, SHELL_SLOTS = 7), `rewards.ts` (`RewardsState`, `emptyRewards`, `parseRewards`, `applyEvent`, `placeSticker`, `backfillFromProgress`, `localDateKey`, `weekView`, `daysAway`), `mood.ts` (`GioMood`, `moodFor`), `lines.ts` (Gio's greeting/success/curious pools, `pickLine(pool, n)` deterministic by counter).
  Files: `src/ui/gio/catalog.ts`, `src/ui/gio/rewards.ts`, `src/ui/gio/mood.ts`, `src/ui/gio/lines.ts`, `tests/rewards.test.ts`
  Verify: `npm test` (new tests for every friend unlock, uncredited runs, idempotency, auto-placement, swap/clear, parse repair of corrupt storage, backfill, week view, DST-safe date maths, total never decreasing, mood mapping with explicit `calm`) plus `npm run typecheck` and `npm run lint`.

- [ ] 2. **Storage hook** `useRewards()` in `src/ui/rewards.ts`, modelled on `src/ui/progress.ts` (`gio.rewards` key, try/catch, state in React, backfill when the key is absent and `gio.progress` has quests). Exposes `{ state, record(event), wear(slot, stickerId|null) }` and returns the new friends/stickers from `record`.
  Files: `src/ui/rewards.ts`
  Verify: `npm run typecheck && npm run lint`.

- [ ] 3. **Gio's face and shell.** Extend `TurtleSprite` with `mood` and `stickers` props (default idle, no stickers, so `AskTurtle` and `ModePicker` keep working). Draw expression variants and 7 shell sticker slots as inline SVG; CSS for tilt, dance and sparkle in `styles.css` with reduced-motion rest poses. Add `src/ui/components/gio/StickerArt.tsx` (11 original stickers) and `FriendArt.tsx` (9 original friends, full-colour, idle animation).
  Files: `src/ui/components/TurtleSprite.tsx`, `src/ui/components/gio/StickerArt.tsx`, `src/ui/components/gio/FriendArt.tsx`, `src/ui/styles.css`
  Verify: `npm run typecheck && npm run lint && npm run build`. The art record types are `Record<FriendId, ...>`/`Record<StickerId, ...>`, so a missing piece fails typecheck.

- [ ] 4. **Wire reactions and earning into the studio.** Add optional `mood` to `BubbleMessage`; `TurtleBubble` and `Stage` pass mood and worn stickers to the sprite; mood decays to idle after 5 s. In `Studio.tsx`: derive mood with `moodFor`, set `thinking` while `asking`, track uncredited code (`lastAiCode`, quest `starter`, shared-link code) and the last failed run; call `record(...)` on credited successful runs, quest completion (with `newBadge`) and bug fixes; add Gio lines to generic strings; fold friend introductions into the single bubble text; add the friend dialog (`FriendDialog.tsx`) and a sticker toast.
  Files: `src/ui/components/TurtleBubble.tsx`, `src/ui/components/Stage.tsx`, `src/ui/components/FriendDialog.tsx`, `src/ui/pages/Studio.tsx`
  Verify: `npm run typecheck && npm run lint && npm test && npm run build`. Run `npm start` on port 3001 and check in Edge that a correct run makes Gio dance, a broken one tilts him, and `c-repeat` completion shows Olly.

- [ ] 5. **The Garden sheet.** New `GardenSheet.tsx` (same sheet pattern and focus handling as `QuestMap`): large Gio with tappable shell spots, sticker book (earned and outlined-locked with "learn this to earn it"), friends row for the current mode, the garden scene (`GardenScene.tsx`, SVG, derived from completed quests, badges and friends), and the calm week strip with totals. Header button next to Quests (icon only below `md`). Welcome-back line using `daysAway`.
  Files: `src/ui/components/GardenSheet.tsx`, `src/ui/components/GardenScene.tsx`, `src/ui/components/icons.tsx` (leaf icon), `src/ui/pages/Studio.tsx`
  Verify: `npm run typecheck && npm run lint && npm test && npm run build`.

- [ ] 6. **Docs and privacy.** In `docs/ROADMAP.md` move A and I to built; add `gio.rewards` to any privacy/local-storage list that exists on the branch (grep `gio.progress`); if the privacy page has not landed yet, record in FEAT findings so the merge step adds it.
  Files: `docs/ROADMAP.md`, privacy page if present
  Verify: `npm run build`.

- [ ] 7. **Full verification and visual review.** Run `npm run typecheck`, `npm run lint`, `npm test` (142+ plus the new tests), `npm run build`, `npm run check:python`. Add `scripts/gio-shots.ts` (same headless Edge + CDP pattern as `scripts/browser-check.ts`; seeds only `gio.mode` and `gio.progress` with real quest ids, like an existing user) and capture, against `npm run build && npm start` on port 3001, at 1440x1000 and 390x844: both modes with Gio happy and curious, a friend unlock (coder: complete `c-repeat` by typing in the editor), the shell with stickers, and the garden sheet. Read every screenshot, fix visual defects (clipping, overlap, low contrast, crowded header on 390 px) and re-shoot.
  Files: `scripts/gio-shots.ts`, `package.json` (script `check:shots`)
  Verify: all five commands exit 0; screenshots saved under `%TEMP%` reviewed and described in FEAT-003 findings.

## Digest

Read in the worktree (nothing was run by me; the 142+ passing tests is the stated baseline).

| File | Block to change | Covered by | Notes |
|---|---|---|---|
| `src/ui/components/TurtleSprite.tsx` | `export function TurtleSprite()` no props; head circle at (0,-44) r14, eyes at (-5.5,-47) and (5.5,-47) r3; shell ellipse rx34 ry40; centre hexagon `M 0 -15 L 13 -7.5 ...`; 6 spokes | build, screenshots | Used by `AskTurtle.tsx:5,52`, `ModePicker.tsx:4,70`, `Stage.tsx:4,211`, `TurtleBubble.tsx:1,16`; new props must be optional |
| `src/ui/components/TurtleBubble.tsx` | `BubbleMessage {kind, text, line?}`, avatar `<TurtleSprite />` in a `w-11 h-11` box | build | add `mood?: GioMood` |
| `src/ui/components/Stage.tsx` | `<div ref={turtleRef} className="turtle is-idle"><TurtleSprite /></div>`; `celebrate()` adds `is-happy` for 1.5 s; heading rotation is applied on the wrapper | screenshots | pass `mood` and `stickers` props; keep confetti |
| `src/ui/pages/Studio.tsx` | `StudioView`: `useProgress(mode)`, `useReadAloud(little)`, `run()` (`start(source)` result), `checkActiveQuest()` (calls `progress.complete`, gets `newBadge`), `onStatus`, `ask()`, `WELCOME`, header buttons, `<QuestMap .../>` | typecheck, screenshots | keep edits small; speech effect `useEffect(() => readAloud.speak(bubble.text), [bubble.text])` stays as is |
| `src/ui/progress.ts` | `useProgress(audience)` returns `{completed, complete, quests, badges}`; key `gio.progress` is a JSON array of quest ids | none | pattern for `src/ui/rewards.ts`; do not change |
| `src/logo/quests.ts` | `features(program): Set<Feature>` (REPEAT, MAKE, IF, CIRCLE, WHEN, TO, INPUT, RECURSION); `check(code)` from `src/logo/index.js` gives `program`; `QUESTS`, `CONCEPTS` (badge names and colours); concepts: moves, colours, loops, functions, variables, decisions, recursion, debugging, events | `tests/quests.test.ts` | import only |
| `src/ui/styles.css` | `.turtle`, `.turtle-body` (`turtle-bob`), `.turtle.is-happy .turtle-body` (`turtle-hop`), `.bubble*`, `.toast`, reduced-motion block at the end (collapses all animations to 1 ms) | build | tokens `--green`, `--sun`, `--ink`, `--spring`, `--shadow-*` |
| `src/ui/components/Quests.tsx` | `QuestMap` sheet (focus on close button, Escape closes, `sheet-in`) | none | copy pattern for `GardenSheet` |
| `scripts/browser-check.ts` | headless Edge via `--remote-debugging-port`, raw CDP over `WebSocket`, `Page.captureScreenshot` | none | pattern for `gio-shots.ts`; run against `http://localhost:3001` |
| `tests/*.test.ts` | vitest, `globals: true`, node env, imports like `../src/logo/quests.js` | `npm test` | new `tests/rewards.test.ts` imports `../src/ui/gio/rewards` (pure, no React) |

Not found: `AGENTS.md` does not exist in the worktree. `.kiro/steering/project-overview.md` is the convention source (strict TS, ESM, named exports, functional React, `{success,data,error}` for APIs, `.kiro/` never ignored).
