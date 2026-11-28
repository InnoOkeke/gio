# Installable offline GIO (hand-written service worker, AppStatus layer, unsaved-edit buffer)

Branch `pwa-offline` (5 commits, base `da5abfa`) makes GIO installable and openable with no connection. A hand-written service worker precaches 16 of GIO's own files (1.54 MB raw, 0.82 MB gzip) and serves the app shell cache-first. `/api/*` and `/py/*` are never touched. A new worker waits until the child taps "Update now". `api.ts` turns every unreachable-network case into one friendly `OfflineError`. Edits to a saved drawing now survive reloads in `gio.unsaved`. Python is deliberately not kept offline, and the copy, README and `/privacy` all say so.

Watch for: a saved drawing cannot be reopened offline even when the child's own unsaved edit sits on the phone (possible, non-blocking); the persistent offline pill sits over the bottom of the page (possible, non-blocking); the Python "browser does not keep it" claim was measured only in headless Edge (non-blocking, errs on the honest side).

**Verdict**: APPROVED

## High-level view

The service worker keeps only GIO's own files. Routing is a pure function (`cache-rules.ts`) that passes through every non-GET, cross-origin, `/api` and `/py` request, so no child code or AI answer can reach Cache Storage. The precache list is generated at build time from the Vite output and excludes `py/*` entirely. `check:offline` asserts that no Pyodide file is requested, listed or cached, and enforces a size budget.

Updates install in the background and wait. "Update now" posts `SKIP_WAITING` and only the asking tab reloads. Unchanged hashed files are copied from the old cache, so only changed files download. Code survives the reload through `gio.draft` for new drawings and the new `gio.unsaved` buffer for saved ones. `check:offline` proves the edited code returns after the update and that no `/assets` file was refetched.

Offline behaviour is concentrated in `api.ts` (typed `OfflineError`, 35 s abort, storage-full reporting) and one `AppStatus` component, so the Studio diff is three small hunks. The server now returns 404 instead of `index.html` for missing assets, `/py/*`, `/api/*` and any path with an extension, which prevents HTML being cached as JavaScript.

Python outcome C (the opaque-origin frame bypasses the service worker and the browser does not reuse the engine) is carried through consistently. The consent is now asked every session, and a returning child is told it will download again.

<details>
<summary>Issues (5)</summary>

1. **Saved drawing unreachable offline (possible)** — `Studio` fetches `getProject` first and shows "This drawing needs the internet" even when `gio.unsaved` holds that drawing's title and code. The code is safe but cannot be seen or run offline. Follow-up: fall back to the local edit when the fetch fails offline. The FEAT-002 findings list this as not done.
2. **Offline pill covers the page bottom (possible)** — the pill is fixed at the bottom, `pointer-events-auto`, and cannot be dismissed. On a short phone it can cover bottom content for the whole offline session. `check:offline` reported no overlap at its phone and tablet sizes. Follow-up: make it non-interactive (`pointer-events-none`) or dismissible.
3. **48px target not measured (confirmed, minor)** — `AppStatus` buttons use `min-h-12` (48px), and Tailwind utilities load after `.btn`, so they win. `check:offline` only enforces 44px, so a regression to 44 would pass. Follow-up: raise the check to 48 for AppStatus buttons.
4. **Python re-download claim measured in Edge only (possible)** — `/privacy` and the README state the browser does not keep the engine. This is the safe direction, since it tells families to expect a download. Follow-up: re-measure once on real Android Chrome and reword if the HTTP cache does keep it.
5. **Stale ROADMAP numbers (confirmed, trivial)** — `docs/ROADMAP.md` quotes 1,543,592 B raw and 816,168 B gzip, but the final commit measured 1,543,862 and 816,287. The two-tab lazy-chunk 404 after an update is documented in `deploy/README.md` and is not a code-loss path.

</details>

<details>
<summary>Details</summary>

### Cache scope and the "no child content" guarantee

`route()` returns `pass-through` for non-GET, cross-origin, `/api` and `/py` requests, so the worker never calls `respondWith` for them. The only runtime write is a non-precached `/assets/*.woff2`, and `isCacheableResponse` rejects non-OK, opaque and wrong-type (HTML for an asset) responses. The `README.md` and `/privacy` statement "no drawings, answers from the turtle helper or personal information are put in that cache" matches the code. `buildManifest` also skips `py/*` and `sw.js`, which departs from plan D3 (precache `py/runner.html`). That is correct under outcome C, because the frame is not controlled by the worker anyway.

### Update flow and code safety

```
new sw.js -> install (copy unchanged, fetch changed, write list last) -> waits
  banner "A new GIO is ready" -> Update now -> SKIP_WAITING -> activate (delete old cache, claim)
  controllerchange -> reload only if this tab asked
```

An install that fails deletes its half-built cache and leaves the old worker running. The `gio.draft` path (new drawings) and the new `gio.unsaved` path (saved drawings, 50 entries, never evicted, "phone full" card past the cap) cover the code. Other open tabs keep running the old build but lose old lazy chunks (Python editor, replay, GIF) after activation. This is documented, and their code is in localStorage.

The plan-D7 gap (saved-drawing edits lost on reload) is closed by the three Studio hunks. The load path puts `gio.unsaved` on top of the server copy and sets `savedSnapshot` to the server copy, so it still counts as unsaved.

### Offline errors

`request()` throws `OfflineError('offline')` before fetching when `navigator.onLine === false`. It throws the same error when `fetch` rejects (patchy data), and `OfflineError('slow')` after 35 s. Ask, Explain, "I'm stuck", Save and the shared-link load all display `err.message`, so the friendly copy appears without per-site edits. `check:offline` confirms the exact copy and that none of the four actions made an `/api` request. Voice and Python each have their own offline wording.

### Privacy page

The new "Offline and installing" section matches the code: `gio.pwa` holds visits, dismissal time and seenReady, `gio.unsaved` holds slug, title and code (cap 50, as stated), and installing sends nothing. The Python paragraph states the measured outcome and no longer promises that the engine stays on the device.

### UI quality bar

`AppStatus` uses `min-h-12` buttons, `text-ink-2` (#44554c) and white on `bg-ink`, a 3px focus outline, `role=status aria-live=polite`, a safe-area bottom inset and a top-centre layout under 480px height. It adds no animation, only `motion-safe:transition-opacity`, so reduced motion is honoured. Cards appear one at a time and never while a program runs. The layer is `z-40`, below the `z-50` dialogs and the export sheet.

### Tests and evidence

New unit tests cover cache rules, the offline state machine, static headers (real helmet, real express), the manifest, the precache builder and the offline API paths. The FEAT-003 evidence reports typecheck, lint, 1666 tests in 38 files, build, `check:python`, `check:creativity`, `check:shots` and `check:offline` all exit 0. Not covered: offline reopen of unsaved edits (issue 1) and real-device behaviour (issues 2 and 4).

</details>

<details>
<summary>File map</summary>

Full diff: `git -C  diff da5abfa...HEAD`

- `src/ui/offline/*` (sw, cache-rules, state, register, install, activity): worker, pure rules, update store and install logic
- `src/ui/components/AppStatus.tsx`, `App.tsx`: status layer mounted once
- `src/ui/api.ts`, `voice.ts`, `python/usePythonRun.ts`, `PythonPanel.tsx`: offline errors, storage-full, Python consent copy
- `src/ui/pages/Studio.tsx`, `Privacy.tsx`: unsaved buffer hunks, privacy section
- `src/api/app.ts`, `middleware/static.ts`: cache headers and 404 fallback
- `vite.config.ts`, `scripts/lib/sw-build.ts`, `tsconfig.sw.json`: worker build and precache list
- `public/manifest.webmanifest`, `public/icons/*`, `scripts/make-icons.ts`, `index.html`: manifest and icons
- `scripts/offline-check.ts`, `scripts/lib/browser.ts`, `tests/*`: end-to-end and unit checks
- `deploy/*`, `README.md`, `docs/ROADMAP.md`, `package.json`: nginx gzip, docs, exact `esbuild@0.21.5`

</details>
