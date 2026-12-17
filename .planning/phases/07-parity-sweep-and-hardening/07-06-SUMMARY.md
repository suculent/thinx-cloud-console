---
phase: 07-parity-sweep-and-hardening
plan: 06
subsystem: performance-budget
tags: [perf-budget, vite, gzip, bundle-size, test-03, cut-01]
requires: []
provides:
  - D-03(d) Vue 3 perf budget matched to the real Vite dist layout (vue/next/perf-budget.json), re-baselined from a fresh production build
  - Vite-aware perf spotter (vue/next/scripts/perf-regression-spotter.cjs) wired as `yarn test:perf`
affects: [07-08]
tech-stack:
  added: []
  patterns: [initial set derived from dist/index.html eager refs, named per-chunk ceilings with a match-nothing-fails guard, node zlib level-9 gzip sizing]
key-files:
  created:
    - vue/next/perf-budget.json
    - vue/next/scripts/perf-regression-spotter.cjs
  modified:
    - vue/next/package.json
decisions:
  - "Initial = initialAssetPatterns (Vite entry index-*) UNION the assets dist/index.html loads eagerly (script, modulepreload, stylesheet). Name patterns alone leave the entry's static imports (_plugin-vue_export-helper 114 KiB, AppAlert, BFormInput) classified async, so total initial transfer would be under-measured. The plan's copy-verbatim spotter was therefore extended, not copied verbatim."
  - "Named per-chunk ceilings (budgets in `chunks`) replace the generic route WARN for the known-heavy lazy chunks (amCharts, CodeMirror) so they gate for real without a permanent WARN line. A named chunk whose pattern matches nothing FAILS, and a run with no initial JS or CSS FAILS, so a layout change cannot silently kill the gate (T-07-01)."
  - "There is no separate vendor/framework chunk in this Vite 8 / rolldown build: Vue, vue-router, pinia, bootstrap-vue-next and the static Dashboard (chart.js) live in the entry index-*.js; the only shared chunk is _plugin-vue_export-helper-*.js. The budget describes what exists."
  - "Headroom: 15% on entry/initial/totals, 20% on third-party-dominated lazy chunks, 25% on small route chunks, rounded up to the next 1000 bytes. Reasons are in the table below and in the file's `_doc` key."
  - "Only vue/next/ changed. The frozen vue/perf-budget.json and vue/scripts/perf-regression-spotter.js are byte-untouched (Vue 2 build:perf gate intact). `test:perf` is NOT part of `test:unit`, because it needs a built dist; CI wiring rides 07-08."
status: complete
metrics:
  completed: 2026-12-13
actuals:
  tokens: 9000
  tasks: 2
  commits: 2
plan_head_before: ed8ca34ee815344cdf01167ae94f0d060fbba031
plan_head_after: 26fd3f3f4763b766e1718bf8ad29f28cf841fabc
---

# Phase 7 Plan 06: Vue 3 perf budget re-baseline Summary

`vue/next/perf-budget.json` plus a Vite-aware copy of the perf spotter now gate the real Vue 3 dist: the entry JS and CSS, the eagerly preloaded shared chunk, total initial transfer, and named ceilings for the amCharts, CodeMirror and heavier route chunks, all re-baselined from a fresh `NODE_ENV=production yarn build` and passing via `yarn test:perf`.

## What was built

- `vue/next/scripts/perf-regression-spotter.cjs`: derived from the frozen `vue/scripts/perf-regression-spotter.js` (`.cjs` because vue/next is `type: module`). Added: index.html-derived initial set, `budgets.totalInitial`, named `chunks` ceilings, dead-gate guards. Gzip is zlib level 9 per file, no dependency added.
- `vue/next/perf-budget.json`: `distDir: dist`, entry patterns `^assets/index-[A-Za-z0-9_-]+\.(js|css)$` (base64url charset, not the webpack `[a-f0-9]`), budgets with the measured baseline and headroom % recorded next to each number.
- `vue/next/package.json`: `"test:perf": "node scripts/perf-regression-spotter.cjs"`.

## Measured sizes and budgets

Measured from a fresh `NODE_ENV=production yarn build` (Vite 8.3.7, built in 7.4 s) on 2026-12-13, gzip = zlib level 9 per file (the spotter's own number; Vite's reporter prints level-6-ish figures a little higher, e.g. entry 163.42 kB).

| Asset | Class | Raw (B) | Gzip (B) | Budget raw | Budget gzip | Headroom |
|---|---|---|---|---|---|---|
| index-*.js (entry; includes static Dashboard + chart.js) | initial | 504,406 | 161,780 | 581,000 | 187,000 | 15% |
| index-*.css | initial | 506,722 | 80,142 | 583,000 | 93,000 | 15% |
| _plugin-vue_export-helper-*.js (shared, modulepreload) | initial | 117,179 | 44,221 | 141,000 | 54,000 | 20% |
| AppAlert + BFormInput (modulepreload) | initial | 21,447 | 7,505 | (inside total initial) | | |
| **Total initial (entry + eager imports + CSS)** | initial | 1,149,754 | 293,648 | 1,323,000 | 338,000 | 15% |
| ColorSet-*.js (amCharts core) | lazy | 507,289 | 117,350 | 609,000 | 141,000 | 20% |
| worldLow-*.js (amCharts geodata) | lazy | 245,510 | 91,974 | 295,000 | 111,000 | 20% |
| maps-*.js (amCharts maps) | lazy | 227,676 | 54,757 | 274,000 | 66,000 | 20% |
| core-*.js (amCharts wrapper) | lazy | 49,827 | 12,059 | 60,000 | 15,000 | 20% |
| TransformerEditor-*.js (CodeMirror 6) | lazy | 407,146 | 136,740 | 489,000 | 165,000 | 20% |
| DeviceDetail-*.js | lazy | 45,875 | 13,382 | 58,000 | 17,000 | 25% |
| History-*.js | lazy | 14,483 | 4,706 | 19,000 | 6,000 | 25% |
| Transformers-*.js (route, CodeMirror loaded separately) | lazy | 11,283 | 3,898 | 15,000 | 5,000 | 25% |
| All JS (36 files) | | 2,303,187 | 701,996 | 2,649,000 | 808,000 | 15% |
| All CSS (2 files) | | 507,195 | 80,399 | 584,000 | 93,000 | 15% |

Unnamed lazy chunks fall under a WARN-only ceiling (`routeJsChunk` 100,000 raw / 35,000 gzip, `routeCssChunk` 20,000 / 6,000). The largest unnamed lazy chunk today is Profile at 23 KiB raw, so the JS warning fires at roughly 4x; lazy CSS is 473 B (History).

Headroom rationale:
- 15% on the entry, initial total and totals: this is what every visitor downloads, and for a pinned lockfile the output is deterministic, so a 15% rise is about one mid-size library. Tight enough to catch that, loose enough to survive a patch-level dependency bump.
- 20% on amCharts / CodeMirror / the shared chunk: their size is dominated by third-party code that moves with dependency bumps.
- 25% on the small route chunks: absolute sizes are a few KB, so relative noise is larger; the budget is still only a few KB.
- Budgets round UP to the next 1000 bytes. No budget was inflated to hide the large chunks; each is its own number.

## Dashboard / large-chunk note (accounted for, not hidden)

The Vite ">500 kB" warning fires for two chunks: the entry `index-*.js` (504 KB raw) and the lazy amCharts `ColorSet-*.js` (507 KB raw). Both have their own ceiling (581 KB raw / 187 KB gzip and 609 KB raw / 141 KB gzip), so the gate accounts for them rather than failing on them.

The entry is large because the Dashboard (`pages/Visits/Visits.vue`) is imported statically in `src/router.js`, and with it chart.js. That static import is deliberate (the comment at router.js:11-13: the frozen oracle hash-changes away from Dashboard immediately, and a lazy chunk in flight made vue-router restore the old URL, 06-10). amCharts itself is already lazy (core / ColorSet / maps / worldLow). The Dashboard has no chunk of its own in this build, so there is no per-Dashboard ceiling; chart.js growth shows up in the entry budget.

Follow-up (not done here, no routing refactor in this plan): splitting chart.js out of the entry (lazy-load the chart components inside Visits.vue rather than the route) would shrink the initial transfer without touching the 06-10 navigation behaviour; then the entry budget should be re-baselined down in the same commit.

## Verification

- `NODE_ENV=production yarn build` green (fresh dist, not the committed one; dist is gitignored). The sandbox allowed the build.
- `yarn test:perf` prints "All performance budgets passed." (exit 0): 5 initial assets (index js/css, shared helper, AppAlert, BFormInput), 9 named chunks matched, no WARN lines.
- `yarn test:unit` green (289 vitest tests plus the node suites, drift-guard 13/13 byte-identical).
- `git status`: only vue/next/ changed; frozen vue/perf-budget.json and vue/scripts/perf-regression-spotter.js untouched; parent `.circleci/config.yml`, ROADMAP, REQUIREMENTS, main.js untouched; .planning/state.json and last_session.md left as they were. Pre-commit hooks ran on both commits (no --no-verify).

## Mutation sanity

Each mutation was applied to a copy of the budget or dist, run through `node scripts/perf-regression-spotter.cjs`, then restored (restored budget is byte-identical to the committed one, spotter passes again).

| Mutation | Result |
|---|---|
| entry JS gzip budget 187,000 -> 150,000 | FAIL `initial JS asset assets/index-DfDczhqF.js gzip size 157.99 KiB exceeds budget 146.48 KiB`, exit 1 |
| totalInitial gzip budget -> 250,000 | FAIL `total initial ... gzip size 286.77 KiB exceeds budget 244.14 KiB`, exit 1 |
| ColorSet gzip budget -> 100,000 | FAIL `chunk "amCharts core (ColorSet, lazy)" ... exceeds budget`, exit 1 |
| a named chunk pattern renamed to match nothing (worldHigh) | FAIL `pattern ... matched no asset (layout drift?)`, exit 1 |
| webpack-style initialAssetPatterns AND dist/index.html hidden | FAIL `no initial JS asset found` and `no initial CSS asset found`, exit 1 (the dead-gate state the plan's threat T-07-01 describes) |

## Deviations from Plan

**1. [Rule 2 - Missing critical functionality] Spotter extended instead of copied verbatim**
- **Found during:** Task 1/2
- **Issue:** The plan says copy the spotter verbatim and rely on `^assets/index-*` patterns. With patterns only, the entry's eagerly preloaded imports (the 114 KiB `_plugin-vue_export-helper`, AppAlert, BFormInput) are classified async, so the initial transfer is under-measured, and there is no way to express total-initial or named chunk ceilings. The task brief for this run also required entry / shared / per-route / total-initial budgets.
- **Fix:** added index.html-derived initial set, `totalInitial`, named `chunks` ceilings and dead-gate guards to the `.cjs` copy. The frozen original is unchanged.
- **Files modified:** vue/next/scripts/perf-regression-spotter.cjs
- **Commit:** ebf03ec

**2. [Plan wording vs build] No separate vendor chunk**
- The brief mentions "vendor/framework chunk(s)"; the Vite 8 build has none. Framework code is in the entry and the single shared `_plugin-vue_export-helper-*` chunk, which has its own named ceiling.

**3. [Plan wording vs build] "Dashboard w/ chart.js+amCharts" is not one chunk**
- chart.js is in the entry (static Dashboard import); amCharts is the lazy core/ColorSet/maps/worldLow family. Budgeted as they exist. See the Dashboard note.

Otherwise the plan executed as written.

## Known Stubs

None.

## Threat Flags

None. The plan installed nothing and added no dependency (T-07-SC); T-07-01 is mitigated by the entry/initial budgets that now actually apply plus the dead-gate guards.

## Deferred / operator step

Wiring `yarn test:perf` into the `test-vue-next` CI job lives in the parent `.circleci/config.yml` and rides the deferred `oracle_vue_next` push (07-08). Not pushed, not edited here. Because `test:perf` needs a built `dist/`, the CI step must run after the build step.

## Self-Check: PASSED

- vue/next/perf-budget.json: FOUND
- vue/next/scripts/perf-regression-spotter.cjs: FOUND
- ebf03ec: FOUND on HEAD
- 26fd3f3: FOUND on HEAD
