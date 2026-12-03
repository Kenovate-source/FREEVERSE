# Phase V1 report: Visual architecture (v0.16.0 work in progress)

## Starting point (what I found)
- The repository on `main` is current through Phase 2F. The visual engine is a central Canvas 2D engine (`src/environments/engine.ts`) with one scene per page, per Universe (15) and per identity (15), plus the Three.js scene used by the landing page and the Dashboard identity ring.
- **Two real defects were found while running the suite, both unrelated to visuals, both fixed:**
  1. **Restricted access was not enforced.** `server/authz/principal.ts` (the file the server actually uses) did not exclude restricted appointments, so a restricted director kept their access. The Phase 6b fix had landed in a duplicate, unused `server/auth/principal.ts`. Fixed in the live file; the two dead duplicates (`server/auth/principal.ts`, `server/auth/permissions.ts`) are removed (recoverable from git).
  2. **Community health windows used the real clock** instead of the app clock, so tests (and any clock-controlled run) drifted as real time passed. They now use the request clock.

## Implemented in V1
- **Inventory** (`scripts/env-inventory.ts` → `docs/VISUAL_INVENTORY.md`, `docs/visual-inventory.json`): every route, every Settings section, every Founder section, every Founder AI tab, every Universe and every identity-space view, resolved against the real registry and classified.
- **Registry with descriptions** (`src/lib/env-meta.ts`): every scene now declares its concept, motion language, palette and status (`designed` / `legacy` / `generic`). Statuses are honest: **no scene is "designed" yet.** The 15 Universe scenes are marked generic (they are the nodes/lines/bubbles the brief rejects); the page, identity and Founder AI scenes are legacy (concept kept, to be expanded).
- **Section-aware resolution** (`src/lib/env-map.ts`): a destination can now have its own scene per Settings section, Founder section, Founder AI tab or identity-space view. A section without its own scene is reported as *inherited*, never counted as done.
- **Pure registry** (`src/environments/registry.ts`) so the whole set of scenes can be tested without a browser.
- **Rollback by scene** (`ENV_ACTIVE` in `env-meta.ts`): a redesigned scene is registered as `<id>@v2` beside the old one and switched on with one line. Deleting that line reverts that page only. Adding `?envv=legacy` to any address shows the previous scene for comparison. All current scenes stay untouched in the registry.
- **Shared accessibility and performance contract**, already enforced by the engine and now tested for every scene: Less = calm (about a third speed, 70% density, 12 fps), Off = nothing mounts, OS reduce-motion never reaches Full, low quality = 45% density / 18 fps / pixel ratio 1, a focus zone (typing, a game) stills the scene, a hidden tab or off-screen scene stops drawing, WebGL absence never blocks content.
- **Visual verification matrix** (`scripts/visual-matrix.mjs`): opens every destination, in any set of motion conditions, on desktop and phone, and records scene present, moving, heading visible, overflow, console errors, plus a screenshot each. It is the tool every later phase will use.
- **Tests** (`test/env-registry.test.ts`): ids unique; every scene described; every scene created and drawn in all 3 modes × 3 qualities × desktop and phone sizes without throwing; every Universe and identity has a scene; inherited sections are reported as inherited; every shell route resolves; rollback works.

## Inventory result (before any redesign)
| Destination group | Count | none | inherited | generic | legacy | exempt | designed |
|---|---|---|---|---|---|---|---|
| route | 54 | 24 | 0 | 0 | 19 | 11 | 0 |
| settings section | 12 | 0 | 11 | 0 | 1 | 0 | 0 |
| founder section | 14 | 13 | 1 | 0 | 0 | 0 | 0 |
| founder AI tab | 10 | 0 | 10 | 0 | 0 | 0 | 0 |
| universe | 15 | 0 | 0 | 15 | 0 | 0 | 0 |
| identity space view | 73 | 0 | 58 | 0 | 15 | 0 | 0 |
| **All** | **178** | 37 | 80 | 15 | 35 | 11 | 0 |

**Reading the table:** of 167 destinations inside the app, **37 have no environment at all, 80 only borrow another page's, 15 (every Universe) carry a scene the brief calls generic, and 35 have a legacy scene that must be expanded. None meets the standard yet.** The full list is in `docs/VISUAL_INVENTORY.md`.

Notable gaps this confirms: Dashboard, Feed, Explore, Learn, Opportunities, Mentors, Events, Identities, Help and Safety, Suggestions, Polls, Governance, Moderation and 13 of 14 Founder sections have nothing behind them; every Settings section shares one scene; 58 of the 73 identity-space views (everything except each space's first section) borrow the space's scene; all ten Founder AI tabs share one scene.

## Visual verification (baseline, before any redesign)
`scripts/visual-matrix.mjs` opened **157 destinations** (the other 10 are pages that need an existing record to open: a post, a conversation, a learning item and so on; they are opened in the phases that redesign them) on desktop and phone in Full motion, as a signed-in founder:
- Scene drawn on 125 of 157; **32 have none** (the same pages the inventory lists, minus the Founder AI tabs, which sit on one route). All 125 with a scene were visibly moving.
- 41 distinct scenes in use across 125 pages (many pages share one).
- 0 console errors, 0 hidden headings, every page ready in under 3.5 seconds on this machine.
- **1 defect found and fixed:** the Founder command-bar button pushed the page 4 px sideways on a 390 px phone (visible on every Founder page). It now wraps under the title.
- Screenshots: `screenshots/V1/baseline-no-environment-desktop.png` (the 32 pages with nothing behind them), `screenshots/V1/baseline-universes-desktop.png`, and one desktop and one phone image per destination under `screenshots/V1/matrix/` (kept in the repository's working copy, not in the zip, because they total about 70 MB).
- Not yet run in this phase: Less, Off and no-WebGL for all 157 pages (the matrix supports them; they run at each phase's end, since nothing visual changed in V1). The Phase 2F QA already covered those conditions for 12 representative pages.

## Shared infrastructure added for the later phases
- `src/environments/depth.ts`: parallax layers (`layer`), solid drawing over the additive light (`solid`), ground planes, light cones, haze, vignette, and a **stylised people kit** (`figure`, `POSES`: stand, walk, sit, wave, reach for a handshake, type). People are deliberately abstract (no faces, skin tones or other assumptions) and are told apart by colour and by what they are doing. Returns hand and head positions so scenes can attach objects or have two people meet.
- Engine input: every scene receives eased pointer position and page-scroll progress (`c.input`) for parallax and scroll storytelling; both are zeroed in Still mode and nothing is drawn in Off.
- **Stage layout** (`.env-page[data-stage]` in `styles.css`, set in `App.tsx`): a page whose scene is marked `designed` gets a clear band above its content so the environment is actually seen instead of only sensed behind cards, with slightly more transparent cards. Nothing changes for other pages. This is how "the environment must occupy a meaningful part of the composition" is delivered.

## Technology decision (made, not asked)
The scenes stay on the existing Canvas 2D engine with layered, lit, parallax compositions and stylised figures. Three.js (already used on the landing page and Dashboard ring) is kept for scenes that genuinely need depth (Dashboard, Explore), loaded lazily. I am not putting a WebGL scene on every page: Canvas 2D runs on weak phones, has no fallback problem, and keeps 15 Universes plus 15 identity spaces plus ~100 sections within a performance budget. If you want true 3D for a specific page, say which.

## Tests actually run
- `npm test`: see the figure in the delivery message (545 before the V1 depth tests; the final count is reported there).
- `test/env-registry.test.ts` (9 tests): every scene drawn in 3 modes × 3 qualities × desktop and phone sizes; figure kit; inventory completeness; rollback.
- End-to-end (`scripts/e2e.mjs`): see the delivery message.

## Files changed
`src/environments/{engine,index,registry,types,depth}.ts`, `src/lib/{env-map,env-meta}.ts`, `src/app/App.tsx`, `src/styles.css`, `server/authz/principal.ts`, `server/modules/{communities,explore}.ts`, `server/auth/principal.ts` (deleted, dead duplicate), `server/auth/permissions.ts` (deleted, dead duplicate), `scripts/{env-inventory.ts,visual-matrix.mjs}`, `test/env-registry.test.ts`, `docs/{VISUAL_INVENTORY.md,visual-inventory.json,VISUAL_MATRIX_V1.md,visual-matrix-V1.json,PHASEV1_REPORT.md}`.

## DB changes
None.

## Known limitations
- V1 changes how scenes are described, resolved, tested and rolled back; it does not change how any page looks (apart from the phone overflow fix). The visual redesign starts in V2.
- Timings are from this development machine, not a deployed site or a real phone.

## Decisions for you
None needed to continue. One thing to action: the repository had two copies of the permission code, which is how the restricted-access fix went missing. I removed the dead copies; please check that your deployed build includes `server/authz/principal.ts` with the restriction rule (a restricted appointment must lose access at once), because until this delivery the live code did not.
