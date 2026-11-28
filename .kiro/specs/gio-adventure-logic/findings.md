# Findings: gio-adventure-logic

## FEAT-1: engine, words and the Maze world data

Where the code differs from the design, and the smallest adjustment made.

1. **maze-03 par is 7, not 8.** The design's reference for Zig-zag (`FD 200 LT 90 FD 100 LT 90 FD 200 RT 90 FD 100`) is 7 commands, and section 5 says a test enforces `commands === par`. Par is 7.
2. **Allowed words gate special forms too.** The design says `allow` filters primitives. The Maze must not offer `REPEAT` (section 5.1), so `ParseOptions.allow` also gates `REPEAT IF IFELSE MAKE STOP WHEN TO`. A child's own procedure call is never gated.
3. **`ParseOptions` shape.** `parse(source, { words, allow })`. `words` is a `Map<string, PrimitiveSpec>` (`ADVENTURE_LOOKUP`), `allow` a `Set` of canonical names. `check()` in `logo/index.ts` is unchanged; the adventure uses `checkAdventure`. Adventure words follow the existing `LATE_WORDS` rule through `isLate()`, so a child's `TO JUMP`, `TO AHEAD` and so on win inside the adventure and keep working in Studio.
4. **Adventure entry point is `src/logo/adventure/index.ts`, not `logo/index.ts`.** `play.ts` needs `commandCount` from `quests.ts`, and `quests.ts` already imports `logo/index.ts`. Re-exporting the adventure from `logo/index.ts` would create an import cycle. `logo/index.ts` only exports the new types (`ParseOptions`, `WorldHost`, `WorldPose`).
5. **`WorldHost` gained `pose()`.** The interpreter needs the start pose so `XCOR`, `YCOR` and `HEADING` match the grid from line 1. The world's moves emit the usual `move` and `turn` events, so line highlighting still works.
6. **Little Turtles and the Maze boss.** Section 5.1 says Little gets levels 1 to 6 "with level 6 as a shortened boss (Little Hedge)", while the table lists level 6 as Rock garden for both modes. The count (6 Little levels) is kept by making `maze-06` Rock garden for both modes. Little has no separate boss in the data. Whoever builds unlocking (FEAT-2) should treat the last level a mode can play in a realm as that mode's gate to the next realm.
7. **Level 8 map.** The design gives no map for Hedge Maze. It is a 9x9 snake of four lanes with a gate before the flag and three gems, reference of 15 commands. The `D` gate cannot be tested for "closed" on this map, because the lanes force every gem. The closed-gate rule is covered by a lab level in `tests/adventure.test.ts`.
8. **Sensing typo check** runs after parsing (`checkAdventure`), so the message can offer `suggest()` over the word lists.
9. **Block round trip is limited to levels without `FREE`.** The Free block is FEAT-5 work. The test skips `maze-05` for that reason.
10. **`playLevel` aggregates variants.** Gems, gem totals and friends are summed across maps. Status, reason and message come from the first map that did not win (message prefixed "On another map: " when it is a variant). `trace` is the main map's, `variants` holds each extra map's own outcome.
11. **Hits and shields.** A hit is checked after every beat, including `REST` and `FREE`. Items on the arrival cell are picked up before the hit check, so a shield picked up on arrival protects that beat.

### Verification (commit on branch gio-adventure-logic)

`npm run typecheck`, `npm run lint` and `npm test` all pass: 39 files, 1704 tests (1666 old plus 38 new in `tests/adventure.test.ts`).

## FEAT-2: progress state, rewards and privacy

1. **Critters count once per level and mode.** The design says "critters freed, count only". A plain counter would grow on every replay, so `recordLevel` adds one only the first time a level with a `critter` friend is won in a mode.
2. **`bosses` holds gate levels.** Section 5 says Little has no boss in the data (finding 6 above), so `bosses` stores each mode's gate level (the boss, or the last level that mode plays in the realm). `realmOpen` also accepts a won gate level, so the list only protects against stored data being edited.
3. **Friends need the cage and the feature.** Section 7.1 says friends come from the features the winning plan used. `rewardFor` grants a caged friend only when the level has one, it was freed, and the plan used that level's feature, so a plain `REPEAT` on a Maze level earns nothing. Dot comes through `fixedBug`, true only on a `fix` level whose code differs from the starter (whitespace and case ignored).
4. **`best` is the fewest commands of any winning run.** `d` is the date of the first win or of the last star gain.
5. **`useAdventure` has no `reward` side effect.** `finish()` returns `reward` for the caller to pass to `useRewards().record`. This avoids a second copy of the rewards state inside the adventure hook.
6. **Plans over 4,000 characters are not saved** instead of being cut, because a cut plan would resume as broken code.
7. **Storage helpers take a `KeyStore`** (`readAdventure`, `writeAdventure`, `readPlans`, `writePlans`) so the byte-identity test runs in the node test environment without a browser.
8. **Sticker count is now 12.** `tests/rewards.test.ts` counts were updated from 11 to 12.
9. **Child's own `TO` names.** Covered by FEAT-1 tests (`tests/adventure.test.ts`): `TO JUMP`, `TO SWIM` and the other adventure words still run unchanged through plain `parse` in Studio, and win inside the adventure.

### FEAT-2 verification

`npm run lint`, `npm run typecheck` and `npm test` pass: 40 files, 1743 tests (1704 before, 39 new: 33 in `tests/adventure-state.test.ts`, 6 in `tests/rewards.test.ts`).
## FEAT-3: scene, player and sound
1. **The trace is grouped into actions before it is played.** The engine writes a step's gem, shield, beat and hit events before the step event itself, and they carry the new cell's pose. Playing event by event would move Gio before the step and sound a gem early. `actions.ts` gathers each run of events up to a step, swim, jump, turn, free, rest, win or lose into one action. The player's Step, Finish and seek work in actions, and the frame's `cursor` is the event count to give `sceneAt`.
2. **The player owns no timer.** `AdventurePlayer.advance(seconds)` is the whole clock, and `runOnFrames` feeds it from requestAnimationFrame with each gap capped at 0.25 s. This lets the timing tests run with no browser. The tests drive `runOnFrames` with a hand-ticked `FrameClock`.
3. **A "tired" loss has no reason in the trace.** The engine's `lose` event carries no reason when Gio runs out of beats, so `buildActions(level, trace, loseMessage)` takes `LevelOutcome.message` for that line. FEAT-4 must pass it (`loseMessage` option on the player).
4. **Gio's glide is not cut short at the end.** The closing frame after the last action repeats that action's `tween`, so the last step or bump still glides. Finish, seek and reset never glide.
5. **No CSS file yet.** Gio's and the Grumbles' movement use inline `transition`, so FEAT-3 touches no shared stylesheet. `adventure.css` stays in FEAT-4. Reduced motion is the `reducedMotion` player option and the scene's `tween` prop. FEAT-4 must set the option from `prefers-reduced-motion`.
6. **Sound goes through `runtime/sound.ts`.** `cues.ts` maps nine cues to notes (step tick, turn, swim, jump, free, gem chime, power-up, bump thud, win jingle) and `playCue` calls `sound.play`, so the sound toggle already silences them. `cueTones` is pure and tested. `playCue` itself needs real audio and is not tested.
7. **Described text for screen readers is ready, the UI is not.** `describeScene` (the `aria-label`), `describeRows` (table and read-aloud lines) and the live-region sentences (`Action.text`) are done and tested. The "Describe the map" button, the live region and `useReadAloud` wiring belong to FEAT-4.
8. **One boss picture family.** `BossArt` is a big Grumble whose face goes cross, sleepy, asleep at 0, half and all gems. The `art` id gives only the fallback name, so the later realms' bosses reuse it with their realm palette and their `boss.name`. The design describes bosses as one family, so no per-boss drawings were added.
9. **`vitest.config.ts` got `esbuild: { jsx: 'automatic' }`.** The app build uses the React plugin, but vitest had no JSX setting and `TurtleSprite.tsx` fails there with "React is not defined". This is the only config change. The 1743 earlier tests are unaffected.
10. **Build and chunk.** `npm run build` passes (main chunk 570 kB, budget 720 kB; precache 16 entries, 1546325 B raw, 816969 B gzip). Nothing imports the adventure yet, so the build has no adventure chunk. A standalone esbuild of the scene and player with the engine measured 118 kB raw and about 37 kB gzip, which matches the design's estimate. Check that `assets/adventure-[hash].js` exists when FEAT-4 adds the lazy routes. This also closes the FEAT-2 note that no build result was recorded.
11. **Child's own `TO` names.** FEAT-3 does not touch the parser. The FEAT-1 tests still cover `TO JUMP` and `TO SWIM` running unchanged outside the adventure.
12. **Not in this FEAT, by design:** haptics, lite mode, the goal chip, the gem counter and the result card (FEAT-4 and FEAT-6). The UI test "Little palette shows only allowed blocks" belongs with the blocks in FEAT-5.
### FEAT-3 verification
`npm run lint`, `npm run typecheck`, `npm test` and `npm run build` pass: 43 files, 1801 tests (1743 before, 58 new: 17 in `tests/adventure-describe.test.ts`, 30 in `tests/adventure-player.test.ts`, 11 in `tests/adventure-scene.test.ts`).