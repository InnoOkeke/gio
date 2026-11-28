# Phase 1 safety: kid-safe AI filter, privacy page, durable daily cap, DLM backups

Adds a two-stage filter (local blocklist, then a Qwen SAFE/UNSAFE check) in front of `/api/ai/logo` and `/api/ai/explain`. It also adds a `/privacy` page, moves the site-wide daily AI cap into SQLite, and documents the DLM snapshot backup in `deploy/README.md`. Moderation fails closed with a 503 "try again" message. The coders' recorded results are typecheck, lint and build passing, and `npm test` at 177/177. Live Bedrock checks are recorded for safe and unsafe prompts. The suites were not re-run here.

Watch for: the moderation call runs after the daily cap is counted, so Bedrock outages and unsafe prompts use up cap slots (confirmed, documented, low impact). The UNSAFE 422 path has no automated test (confirmed, deliberate under the no-mocks rule).

**Verdict**: APPROVED

## High-level view

Every AI request passes `validate`, then the blocklist (free, 422 redirect), then the daily cap, then the Qwen check, then generation. A blocklist hit costs nothing and does not use a cap slot. An UNSAFE verdict returns a 422 with `code: "redirect"`. The UI turns that into an info bubble plus a toast instead of a red error. When the check throws or gives an unparseable reply, the route returns 503 and generates nothing. This fail-closed choice is documented in `moderation.ts`, the README and the privacy page.

The daily cap is one SQL statement (`INSERT ... ON CONFLICT DO UPDATE ... WHERE count < ? RETURNING`), which makes check-and-increment atomic. The count lives in `ai_daily_usage`, with a 30-day prune. A test closes and reopens the DB and checks that the count persists.

The privacy page's claims match the code. The server stores only title and code. Progress, mode and draft stay in localStorage. The `Privacy.tsx` text matches the AI route (prompt and code go to Bedrock), the edit-key handling, the lack of cookies and analytics (no matches in `src`), and the speech wording. `deploy/README.md` covers the DLM policy (daily, retain 7, tag `project=gio`), restore steps and an explicit crash-consistency decision.

Repo hygiene is clean. `.kiro/` is not ignored. `.gitattributes` has `*.sh text eol=lf` and the deploy scripts are `i/lf w/lf`. The diff has no secrets, and `.env.example` has `AI_DAILY_LIMIT=2000`. Responses keep `{ success, data?, error? }`, with an extra optional `code` on redirects. AI output is still only Logo run by the interpreter.

<details>
<summary>Issues (3)</summary>

1. **Moderation failures use cap slots** (confirmed, non-blocking) — `siteCap` runs before `moderation`, so a Bedrock outage or a flood of unsafe prompts uses up the 2000/day budget. Documented. Optionally refund the slot on a 503 or put the cap after moderation.
2. **UNSAFE path untested** (confirmed, non-blocking) — Only `parseVerdict` and the live commit-message checks cover it. Fine under the no-mocks rule. The 503 test relies on Bedrock settings being absent in the test env.
3. **Blocklist also scans Logo code on /explain** (possible, non-blocking) — Words like `meth` or `ass` used as identifiers would be turned away. Rare, and it errs on the safe side.

</details>

<details>
<summary>Details</summary>

### Fail-closed moderation and ordering

`moderate()` sends the text inside `<child_text>` tags, strips any child-typed tags, uses `temperature 0` and `maxTokens 8`, and `parseVerdict` throws on anything but SAFE or UNSAFE. The route logs the error and returns 503. This is a deliberate, documented decision. The cost is that cap slots are used before the check (see Issues 1). The README states that blocklist hits are free and that moderation-unsafe and moderation-failed requests count.

### Privacy claims

Checked against the code: no cookies, `sessionStorage` or analytics in `src`. Speech recognition is browser-native (`voice.ts`). There is no gallery route. The edit key is sent only on save. The per-IP limiter is in memory, and the daily cap is in SQLite. The nginx log claim comes from the coder's check of `deploy/setup.sh`.

</details>

<details>
<summary>File map</summary>

- `src/ai/blocklist.ts`, `src/ai/moderation.ts`: new local filter and Qwen check
- `src/api/routes/ai.ts`: blocklist, cap and moderation middleware in the chain
- `src/api/middleware/rate-limit.ts`, `src/db/ai-usage.ts`, `src/db/schema.ts`: durable atomic cap
- `src/ui/pages/Privacy.tsx`, `App.tsx`, `ModePicker.tsx`, `Studio.tsx`, `api.ts`: privacy page, links, redirect UI
- `deploy/README.md`, `README.md`: DLM backup and SQLite decision, feature docs
- `tests/safety.test.ts`, `tests/api.test.ts`: blocklist, verdict and restart tests, route tests

</details>
