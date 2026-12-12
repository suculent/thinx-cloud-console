---
phase: 06-history-account-transformers-dashboard
plan: 10
subsystem: ui
tags: [vue3, pinia, chart.js, vue-chartjs, csp, dashboard, cypress]

requires:
  - phase: 06-history-account-transformers-dashboard
    provides: "06-09 chart.js@4.6.3 + vue-chartjs@5.3.7 installed and pinned; 06-06 History; 06-01 shared build-log dialog request helper"
  - phase: 04-store-migration
    provides: "stats, auditlog, buildlog, devices, profile and auth Pinia stores"
  - phase: 05-fleet-pages
    provides: "DeviceMap (amCharts) and utils/deviceGeo.js"
provides:
  - "Dashboard (Visits.vue) at strict parity: six metric cards, Recent Audit Events, Recent Builds, device map, Checkins Timeline with the 7/31/365 selector"
  - "CheckinsTimeline on chart.js 4 + vue-chartjs 5 (declarative Line, explicit Chart.register incl. Filler)"
  - "dashboard-chart.spec.js: 7 own Cypress cases (paint, range re-render, empty, hostile text, inert download, CSP control)"
affects: [07-cutover]

actuals:
  tokens: 21000
  tasks: 3
  commits: 5
plan_head_before: 40ec345f0f9bcaaf9133ec9535fc6f02a6926a5d
plan_head_after: 290529084a4110b2f733e3795dced6f8d009409c

tech-stack:
  added: []
  patterns:
    - "CSP gate that bites: the Vite dev server sends no CSP, so a spec injects the production script-src (no unsafe-eval) as a <meta> by rewriting the document response, and a control case proves eval and new Function really throw under it."
    - "Pixel-level canvas assertions for chart.js: non-transparent pixel count for the render, and counting the faint fill colour (rgba(53,152,220,0.1)) to catch a missing Filler."

key-files:
  created:
    - vue/next/src/pages/Visits/Visits.vue
    - vue/next/src/pages/Visits/components/CheckinsTimeline/CheckinsTimeline.vue
    - vue/next/cypress/integration/dashboard-chart.spec.js
  modified:
    - vue/next/src/router.js
    - vue/next/cypress/integration/session.spec.js

key-decisions:
  - "The one shared BuildLogDialog (hosted by Notifications.vue) is used through openBuildLog() from @/ui/buildLogDialog.js; Visits.vue mounts no dialog of its own, exactly as History does. The plan text says 'mount via a ref' but a second dialog breaks the single-dialog parity check."
  - "The Dashboard route imports Visits.vue eagerly (as Vue 2 Routes.js did) instead of the plan's lazy import: a lazy chunk still in flight made the frozen PROF-06 case fail (see Deviations)."
  - "downloadArtifact is ported byte-faithful with only the Vuex-isms rewired (Pinia auth getter for the token, $hostnames.API); no new download capability, builder untouched."

patterns-established:
  - "A route that a frozen oracle hash-changes to and then clicks away from must not be a lazy chunk: vue-router restores the URL of a history-initiated navigation that a newer push cancels."

requirements-completed: []
status: complete
---

# Phase 6 Plan 10: Dashboard with chart.js 4 timeline Summary

**The Dashboard is the last Phase-6 page and is complete at strict parity: six metric cards, Recent Audit Events and Recent Builds (Download button ported as-is and inert), the device map, and a Check-ins timeline drawn by chart.js 4 through the declarative vue-chartjs 5 `<Line>` with zero CSP violations. The full oracle_vue_next gate (own specs, Phase-5 shared, Phase-6 shared) is green end to end.**

## Performance

- Tasks: 3 (tracer, auto, auto/tdd), plus one deviation fix
- Commits (5): `359d287` tracer, `95e9db5` page, `af6712e` chart spec, `f139a19` router fix, `2905290` spec additions + session.spec
- Files: 3 created, 2 modified, all under `vue/next/`

## Accomplishments

- **CheckinsTimeline (chart.js 4 / vue-chartjs 5):** `Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler, Legend, Tooltip)` once at module scope (no `chart.js/auto`); `<Line :data :options>` (`:chart-data` became `:data`; no `extends`, `reactiveProp` or `renderChart`). `dailyCounts` / `dateAxis` / `chartData` carried over verbatim (one dataset, `#3598dc`, filled). Options renamed: `legend` to `plugins.legend`, `scales.yAxes[]` to `scales.y` with `beginAtZero` on the scale and `ticks.precision` under ticks. The empty branch "No check-in data for this range." is kept.
- **Visits.vue:** Options API, store accessors mapped under `methods:`. Six metric cards in the frozen order with Today/Week/Month lines (`extractMetric` verbatim, both InfluxDB-v2 and owner_template shapes), the range buttons `chart-range-7/-31/-365`, `dashboard-device-map` / `device-map-empty` with the reused `DeviceMap`, Recent Audit Events and Recent Builds (10 rows, `build-open-log`, `build-download`, `build-no-log`). `timelineCheckins` null-guards `getTimeline()`.
- **DASH-04:** `build-download` and `downloadArtifact()` ported as-is; only `this.$store.$api.accessToken` became the Pinia auth store `getAccessToken` and the host is `this.$hostnames.API`. It stays non-functional (OPS-builder-broken), no worse than Vue 2. The token is never logged.
- **dashboard-chart.spec.js (7 cases):** canvas painted (pixel count) and area fill present; 7/31/365 re-render (bitmap differs per window, returns to the first 7-day paint); empty timeline copy; hostile timeline record inert; hostile audit message and build name render as text with `window.__pwned` undefined; Download POSTs `{owner, udid, build_id}`, logs the handler's own error and offers no file; and a CSP control.

## Verification

- `dashboard.spec.js` (full frozen shared spec): 8/8 green, zero `[Vue warn]`, zero `securitypolicyviolation`; `[data-cy=build-download]` x3 and six `metric-card`.
- `dashboard-chart.spec.js`: 7 passing.
- CSP: the Vite dev server sends no CSP, so the spec rewrites the document response to carry `<meta http-equiv="Content-Security-Policy" content="script-src 'self'">`. The control case shows `eval` and `new Function` throw and a `script-src` violation is recorded; the render cases then record zero violations. `yarn test:csp` and `yarn test:csp:dist` green (no `unsafe-eval` in script-src); `yarn test:contract` green.
- `yarn test:unit` (includes vitest, 286 passing in 18 files) green; `yarn build` green.
- Full gate, final run after the last code change: own specs `cypress/integration/**` 23 files, 323 passing; Phase-5 shared set 7 files, 46 passing; Phase-6 shared set 5 files, 32 passing, 4 pending (admin.spec.js cases skipped for lack of live admin credentials, as before). Zero failures.
- The Phase-5-deferred shared cases are now green: device-map.spec.js Dashboard cases (4/4 in the file) and deep-link.spec.js (8/8, dashboard and history `audit-row` cases).
- Cold Vite makes the first case of a fresh run slow (30-80 s); device-detail.spec.js DEVI-10 failed once in a cold full run and passed on every rerun and in the final gate, so it is a cold-start timing flake, not this plan.

### Mutation sanity

- `Filler` removed from the register list: the paint case goes RED on "area-fill pixels (Filler registered)" (the line still draws, the area drops). Restored from a saved copy; `git diff` empty.
- `LinearScale` removed: the render throws (unhandled rejection from chart.js) and the case goes RED. Restored.
- `LineController` removed: the case stays GREEN. This is expected and worth knowing: vue-chartjs 5's `Line` registers its own controller, so the explicit entry is belt and braces; elements, scales and Filler are what the page really depends on.
- Router restored to `PagePlaceholder` for one run: PROF-06 passed; with the lazy Visits chunk it failed. That isolated the race fixed below.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Lazy Dashboard route broke the frozen profile.spec PROF-06**
- **Found during:** final gate, Phase-6 shared set
- **Issue:** the plan swaps the route to `() => import('@/pages/Visits/Visits.vue')`. PROF-06 loads `/#/app/profile`, hash-changes to the dashboard and clicks My Profile at once. With the Dashboard chunk still loading, the profile push cancelled the history-initiated dashboard navigation and vue-router restored the dashboard URL, so `hash` never became `#/app/profile` (the screen showed My Profile, the hash said dashboard). Reproduced deterministically; passes with the placeholder.
- **Fix:** `router.js` imports `Visits.vue` statically, as Vue 2 `Routes.js` did (parity). Cost: chart.js and vue-chartjs move into the entry chunk; the Dashboard is the landing route, so most sessions load them anyway.
- **Files modified:** vue/next/src/router.js
- **Commit:** f139a19

**2. [Rule 3 - Blocking] session.spec.js asserted placeholder page titles**
- **Found during:** final gate, own specs (5 failures)
- **Issue:** the Phase-3 own spec expected `.page-title` to contain the route names `HistoryAudit` and `AdminUsers`, which only the placeholder printed. History (06-06) and AdminUsers (06-05) are real pages now, so these were already red before this plan and kept the "full gate" from going green. The Dashboard assertions in that file were unaffected.
- **Fix:** assert the real titles: `.page-title` contains `History`; `[data-cy=admin-users-title]` contains `Users`. Spec only.
- **Files modified:** vue/next/cypress/integration/session.spec.js
- **Commit:** 2905290

**3. [Plan note] No second BuildLogDialog**
- The plan says to mount the BuildLogDialog via a ref; the app hosts exactly one (Notifications.vue), so the page calls `openBuildLog()` from `@/ui/buildLogDialog.js` like History. `build-open-log` still opens the dialog.

### Plan notes

- `CYPRESS_grep=` does not narrow under Cypress 16 (as in 06-07/06-08): the Task 1 and Task 2 `<verify>` commands ran the whole shared dashboard.spec.js, and `--expose grep=` was used for subsets. At the Task 1 commit the tracer cases (DASH-01 no-JS-errors, DASH-03 render and range) were green and the metric-card cases were not yet built; they went green with Task 2.
- `PagePlaceholder` is still imported by `router.js` (it now backs no route). Left in place; removing the placeholder is a cleanup for the cutover phase.
- `Visits.scss` from the frozen tree is not carried over; the frozen page never imported it and the markup uses only existing utility classes (`mr-1` became `me-1`, `font-weight-bold` became `fw-bold`, `sr-only` became `visually-hidden` per the UI-SPEC translation).

## Known Stubs

None. The only intentionally inert path is DASH-04 Download (OPS-builder-broken, parity with Vue 2), documented in the code and covered by the inert-download case.

## Threat Flags

None. No new endpoints, storage or packages. T-06-14 (chart.js forcing a CSP relaxation): mitigated and proven by the injected-CSP spec with its control plus `yarn test:csp`. T-06-15 (downloadArtifact token): ported as-is, token read from the Pinia auth store and never logged. Server text (audit messages, build names, timeline dates) is rendered with `{{ }}` only, proven by the hostile cases. T-06-SC: no packages installed.

## Self-Check: PASSED

- FOUND: vue/next/src/pages/Visits/Visits.vue, vue/next/src/pages/Visits/components/CheckinsTimeline/CheckinsTimeline.vue, vue/next/cypress/integration/dashboard-chart.spec.js
- FOUND commits: 359d287, 95e9db5, af6712e, f139a19, 2905290 (all ancestors of HEAD); `git rev-list --count` from the recorded base is 5
- ROADMAP.md, REQUIREMENTS.md (left Pending), package.json, pins.cjs, vite.config.js, main.js, vue/src, .planning/state.json and last_session.md untouched by this plan.
