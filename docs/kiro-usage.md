# How Kiro Was Used to Build GIO

> Part of the Kiroween 2026 submission. GIO was built by a team of two (Innocent Okeke and Tserundede Godswill) in the Kiro IDE from November 17, 2026: 110+ commits, and the test suite grew from under 150 tests to over 2,100 along the way.

---

## Kiro IDE

GIO was built entirely in the Kiro IDE. We used it in two ways:

- **Chat sessions** for conversation, decisions and small changes: the agent read the code, made the edit, ran the checks and reported back.
- **Workflows** for every big feature: a multi-step run of specialised agents that planned, built and reviewed the feature while the chat session stayed free for other work.

We did not use Kiro CLI, Web or Crew.

---

## Workflows: a crew of agents per feature

Every large feature (the kid-safe AI filter, Gio's personality and garden, the adventure map, Gio's Adventure, the offline app, three new languages) was a Kiro workflow. The chat session wrote a short brief: the goal, the files to start from, the decisions already made with us, and the checks that prove the work is done. The workflow then ran its own agents:

1. **A planner or designer** read the code and wrote the plan: requirements, the decisions with the options it rejected, and an ordered list of feature items, each with acceptance criteria and the commands that prove it.
2. **A coder** built one feature item at a time in its own git worktree on its own branch, so two workflows could run side by side without touching each other's files, and the main checkout stayed clean.
3. **Reviewer agents** checked each item against the plan and the project's rules, and either approved it or sent it back with findings. A rejected item went round the fix-and-review loop again.
4. The last step rebased the branch onto `master` and fast-forwarded it.

Every record those agents wrote is in [`.kiro/specs/`](../.kiro/specs/README.md): the plans, the feature items with their acceptance criteria and findings, and the review verdicts.

What made the biggest difference:

- **Checks as the definition of done.** Each brief named the exact gates (`typecheck`, `lint`, the unit tests, the build, and a real-browser check such as `check:devices`), and commit messages end with the gates that passed. A feature was never "done" because an agent said so.
- **Decisions stay with people.** When a run hit a real choice, it paused and asked. For the languages work we chose to stop after the screen text was translated and move AI and voice in other languages to the roadmap.
- **Measure before deciding.** Where a plan depended on something unknown, the workflow ran a spike first. The offline plan measured in headless Edge whether Python could run offline, and the answer (it cannot: its sandboxed frame is outside the service worker's reach) became a recorded decision rather than a guess.
- **Parallel work.** The offline app and Gio's Adventure ran as two workflows at the same time in separate worktrees.

---

## Specs

`.kiro/specs/` holds seven workflow records (see its [README](../.kiro/specs/README.md)). In Kiro's spec terms, each `plan.md` or `design.md` holds the requirements and the design, and the feature items (`features/FEAT-00n.json`) are the task list, each with acceptance criteria, a status and the coder's findings.

Planning first changed how features turned out. Gio's Adventure started as a read-only design investigation (`gio-adventure/design.md`, nothing in the repo changed) that worked out the level rules and data model before any code. The engine was then built in three reviewed steps (`gio-adventure-logic/`). Compared with asking for a feature in one go, the spec-first runs produced fewer surprises: each feature item was small enough to check, and the reviewer had a written plan to check it against.

---

## Steering

`.kiro/steering/project-overview.md` is always included. It is where the project's non-negotiable rules live, so every request to the agent starts from them:

- **Faithful to Logo**: the turtle, the classic commands and learning by debugging stay at the centre.
- **AI as a bridge, not a replacement**: plain English in, real Logo out, and the child always sees and can edit the code.
- **Safe by design**: AI output is Logo run by GIO's own interpreter and is never executed as JavaScript.
- **No secrets in the repo**: keys live only in the gitignored `.env`.
- Tech stack, the `{ success, data?, error? }` API envelope, file layout and port 3001.

The safety rule shaped the architecture directly: because AI output must be Logo, the interpreter in `src/logo/` is pure TypeScript with no browser APIs, so the server can parse and test-run every AI answer with the exact code the browser uses before sending it back.

---

## Agent Hooks

| Hook | Trigger | What it does |
|---|---|---|
| `test-on-save.json` | Saving a file in `src/logo`, `src/ai`, `src/api`, `src/db` or `tests` | Runs the Vitest suite |
| `lint-on-save.json` | Saving any `.ts` / `.tsx` file | Runs ESLint |
| `compliance-check.json` | Session start | Asks the agent to check hackathon rules: `.kiro/` tracked, MIT licence, README mentions Resurrection and Logo, `.env` ignored, port 3001, no secrets in tracked files |

---

## Property-based testing

`tests/logo.test.ts` uses fast-check alongside ordinary unit tests. The properties encode facts about turtle geometry and robustness that a handful of examples would miss:

- A regular polygon of any side count and size returns the turtle to where it started.
- `REPEAT n [FD d]` always travels exactly `n × d`.
- The heading always stays in `[0, 360)` after any sequence of turns.
- Random token soup never crashes the interpreter: it either runs or reports a kid-friendly problem with a line number.

A property also caught a real precision issue: after seven turns of 51.43°, the heading lands a hair above 0°, so the test now compares angles in both directions instead of expecting exactly 0 or 360.

---

More property tests guard the newer features:

- Every valid program translates to Python and JavaScript with every Logo line accounted for, Python indentation always correct, and JavaScript braces always balanced.
- Any block program survives the round trip blocks → Logo → blocks unchanged.
- A regular polygon drawn starting from any corner is recognised as the same drawing by the quest checker.

Every quest is tested with a kid-style solution that differs from the target, and every debugging quest is tested to fail with its buggy starter code.

## Checking against real Python

Unit tests can only check translated text. `scripts/check-python.ts` (`npm run check:python`) goes further: it runs twelve translated programs in real CPython turtle and compares the final position, heading, pen state and every arc end point with GIO's interpreter. All of them match, including the 25 arcs of the rainbow flower and two games where the script presses keys in both GIO and Python. That is the evidence behind the claim that GIO's Python draws the same picture.

`FILL` needed a decision, because Python's turtle has no flood fill (only `begin_fill`/`end_fill`, which fill the path the turtle walks, not the shape it is in). We chose to translate `FILL` into a `logo_fill()` helper that runs the same steps as GIO's own FILL (`src/logo/fill.ts`): paint the lines on a grid of at most 600 cells across, flood the grid from the turtle (or, when the turtle stands on a line, from a ring of points around it, taking the smallest closed area), and draw the flooded cells as rectangles under the lines. In real Python the helper reads the lines back from the turtle's Tk canvas and draws the rectangles there; in GIO's browser Python it asks GIO's turtle for its lines. The other options were rejected: `begin_fill`/`end_fill` would fill a different shape than Logo does, and Tk has no flood fill to call. `check:python` runs two FILL programs (a square and triangle, two circles) in real CPython and checks that every FILL covers the same area as in GIO, within 1 percent for straight lines and 5 percent for circles (Python draws a circle as an 18-sided polygon).

## A live test that changed the language

Asking the turtle helper for a game, the model named a procedure `TO DRAW-CIRCLE`. GIO reads `-` as minus, so it rejected the program twice, and its message ("I wasn't expecting - here") didn't explain why. That message would confuse a child just as much. The fix was in two places: the parser now says "Names can't have a dash (-) in them, because - means minus. Try DRAW_CIRCLE instead.", and the prompt states the naming rule. The next request produced a working game.

## What live AI testing taught us

Asking the turtle helper for real games exposed gaps a human tester might never hit, and each one became a language or message fix rather than a workaround:

- `IF :score >= 5` failed: GIO only had `<`, `>` and `=`. Kids write `>=` too, so `>=`, `<=` and `<>` were added (and translate to `>=`, `!=` / `!==`).
- `PRINT SENTENCE "Score: :score` failed twice: there was no `SENTENCE`, and a colon inside a quoted word broke the lexer. Both now work, and translate to an f-string in Python and a template string in JavaScript.
- `IF DISTANCE :x :y < 15` was read as `DISTANCE :x (:y < 15)`. Reporter inputs now stop before a comparison, which is what children (and the model) expect.
- `SHOW [You win!]` failed on the `!`. Words may now contain the punctuation kids use in messages.
- A maze border went off the canvas, and the retry didn't help, because the feedback only said "off the canvas". The feedback now names the line and the point, the prompt gives a safe border recipe, and the model gets up to two fixes.

## Playing games in a real browser

`scripts/browser-check.ts` (`npm run check:browser <slug>`) drives headless Edge or Chrome through the DevTools protocol: it opens a shared game, sends real arrow-key presses, and reads the canvas pixels and the scoreboard. It first looked like the game clock never drew, until it became clear the first ticks ran during page load. Steering the turtle onto the apple then proved the whole loop (keys, ticks, DISTANCE, SHOW) works end to end, and it caught a real bug: the "Game on!" message was being replaced by "Ta-da!" when the main program finished.

## Real-browser review

Each UI change was checked with headless Microsoft Edge screenshots at laptop and phone sizes. This caught issues that the type checker and tests could not:

- The Run button sat below the fold on a 1000px-tall laptop screen, so the stage is now sized to the viewport.
- Component CSS was loaded after Tailwind's utilities, so `hidden` didn't hide the "New" button on phones and squeezed out the drawing's title.
- Speed-control emoji rendered inconsistently on Windows and were replaced with drawn icons.

---

## AI integration

`src/ai/logo-assistant.ts` builds its prompt from the interpreter's own command table (`src/logo/primitives.ts`), so the model is only ever told about commands GIO actually supports. Each answer is parsed, run and bounds-checked; if it fails, the model gets one chance to fix it using GIO's exact error message and the offending line. If it still fails, the real problem is shown. GIO never substitutes a made-up program.

---

## Deploying to AWS from the IDE

GIO runs on AWS: API Gateway (HTTPS) in front of an EC2 instance running nginx and Node, with the Bedrock API key in Parameter Store as a SecureString. The Kiro agent set this up and deploys it from the IDE with the AWS CLI: it pushes to GitHub, sends `deploy/update.sh` to the instance through Systems Manager Run Command, waits for the result and the health check, and then runs the browser checks against the live site. The agent never reads or prints the key.

## MCP

The AWS MCP server is configured for our Kiro setup through the AWS Agent Toolkit, and its rules shaped how the agent worked with AWS (one Region, ask before anything that costs money). The AWS work itself was done with the AWS CLI. The app's own AI (Amazon Bedrock, Qwen3 Coder) is called from GIO's server code, not through MCP.
