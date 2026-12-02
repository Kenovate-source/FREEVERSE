# Phase V2 report: Core pages (v0.16.0 work in progress)

## Completed
Nine purpose-built environments, each a different place with its own composition and motion (`src/environments/envs/core.ts`), registered in the visual registry and mapped to their routes. All are marked `designed` in `src/lib/env-meta.ts`, and a designed scene gets the clear "stage" band above the page content.

| Route | Scene | What it shows |
|---|---|---|
| Dashboard `/home` | Personal ecosystem | Universe districts on a lit table in three rings, a citizen at the core, pathways with signals travelling both ways, towers that breathe with activity, ripples leaving the core. The existing identity-ring visualisation stays in the page on top of it. |
| Feed `/feed` | Publishing | Posts, polls (bars fill), pictures and replies rising through lanes at different depths; reactions bloom above them. |
| Explore `/explore` | Discovery landscape | Receding ridges, a trail, a traveller walking it; beacons light as they pass and open branch paths to places that were not visible before; a sweeping lighthouse beam; a compass. |
| Learn `/learn`, `/learn/:slug` | Studying | A learner typing at a desk with a lamp, laptop and books; ideas fly from the books to a board that builds a bar chart, then a process, then a curve; progress steps along the top. |
| Opportunities `/opportunities`, `/opportunities/:id` | Progression | Three doors (discover, apply, outcome) along a road; opportunity cards fall into the first; a walker pauses at each as it opens onto light. |
| Mentors `/mentors` | Guidance | A mentor and a learner climb a hill, stop, and pass on a lantern; the steps ahead light up; a circle of people learns round a lamp behind them. |
| Events `/events` | A conference | Speaker on a lit stage, slides changing, audience with hands rising, bunting, people arriving, a countdown board and a session strip. (Not a cinema: that is for Entertainment.) |
| Identities `/identities` | Many selves | Archways of different shapes and colours joined by ribbons; one person walks beneath them and takes on each colour. |
| Profile `/me/profile` | A personal room | A plain silhouette (no face, no assumptions) with a turning ring of achievements, skill arcs, milestone stones and friends. Registered as `profile@v2`; the earlier scene is kept. |

## Not completed (by design, for later phases)
- Dynamic pages that need a record to open (a single post, event, learning item, community, member profile): they use their page's scene but are verified in the phase that redesigns them.
- Profile shows a generic room; it does not yet read the citizen's own achievements or skills (data-driven profile is a possible next step, not assumed).
- Dashboard: on a phone the identity ring covers most of the table, so the scene is mostly seen on desktop.

## Verification (visual verification matrix, `scripts/visual-matrix.mjs`, 9 routes x desktop and phone x Full, Less, Off, no-WebGL)
- Full / Less / no-WebGL: scene drawn on 9 of 9, moving on 9 of 9, headings visible, no sideways overflow, 0 console errors, on both sizes.
- Off: no scene mounted anywhere. Feed registers as "moving" only because a content notice ("Updated") disappears; checked: no canvas, no animations running.
- Screenshots: `screenshots/V2/comparison-desktop.png`, `screenshots/V2/comparison-phone.png` (all nine side by side), plus one per page and size under `screenshots/V2/matrix/` (working copy only).
- Defects found and fixed while checking: the Mentors hill drew a hard-edged block behind the cards; the Opportunities door and Events bunting sat on page controls and titles; Feed cards were too strong behind text; phone scenes sat under the page title (stage band made taller on phones); Dashboard table was too small behind the ring.

## Tests actually run
- `npm test`: **550/550** (3 new V2 tests: each core page has its own scene and no two share one; profile rollback; all core scenes designed).
- End-to-end: **258/258** on phone, tablet and desktop. The page-environment step now checks all nine core pages mount their own scene and that no scene leaks after leaving.
- Inventory regenerated: designed 12 (the nine plus three pages that inherit), none 27, inherited 80, generic 15, legacy 33.

## A repository defect found and fixed
`migrations/*/0014_founder_meetings_reports` (Founder meetings and reports tables) was **missing from the repository's main branch**, so Founder AI > Reports and Meetings failed with "no such table: founder_reports" on a fresh database. It is restored here from the Phase 2D delivery. **If your Supabase already has the 0014 migration applied, nothing to do; otherwise apply it** (0007 to 0019 in order).

## Known limitations
- Timings and visuals are from a local dev server in Chromium, not a deployed site or a real phone.
- Scenes use Canvas 2D with layered lighting and stylised people, not Three.js (decision in the V1 report).

## Files changed
`src/environments/envs/core.ts` (new), `src/environments/registry.ts`, `src/lib/env-map.ts`, `src/lib/env-meta.ts`, `src/styles.css` (phone stage band), `test/env-registry.test.ts`, `test/environments.test.ts`, `scripts/e2e.mjs`, `migrations/{src,sqlite,postgres}/0014_founder_meetings_reports.*` (restored), `docs/PHASEV2_REPORT.md`, `docs/VISUAL_INVENTORY.md`, `docs/visual-inventory.json`, `docs/VISUAL_MATRIX_V2.md`, `docs/visual-matrix-V2.json`, `screenshots/V2/comparison-*.png`.

## DB changes
None new (0014 restored).
