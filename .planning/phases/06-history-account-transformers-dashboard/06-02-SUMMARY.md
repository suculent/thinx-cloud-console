---
phase: 06-history-account-transformers-dashboard
plan: 02
subsystem: ui
tags: [vue3, pinia, bootstrap-vue-next, history, filters, paging, vue-router, cypress, vitest]

requires:
  - phase: 06-history-account-transformers-dashboard
    provides: "06-01 History tab shell (AppTabs v-model:id bound to the route), history-local.spec.js, oracle gate step"
  - phase: 04-store-migration
    provides: "useAuditlogStore / useBuildlogStore with fetchAuditPage / fetchBuildPage, normPaging"
provides:
  - "vue/next History page at strict parity: URL-hydrated date/search/flag filters, inline build-log expand, row View via the shared dialog, per-table Load more"
  - "historyFilters.js: pure date-range / flag / text predicates, 400-char log snippet, query hydrate and write-back mapping"
  - "history-local.spec.js: hydration, hostile-text, expand, View, build paging retry cases"
affects: [06-10]

actuals:
  tokens: 10300
  tasks: 3
  commits: 3
plan_head_before: e057385ff860cd7e0f2f505ffd5b89e74cd548e0
plan_head_after: 6a9392bcb10a18cf2a944244723621263fcbf00b

tech-stack:
  added: []
  patterns:
    - "Filter logic lives in a sibling pure module (historyFilters.js) and the SFC computeds call it over the component's own loaded rows, never over a store getter"
    - "Row action opens the one app-wide dialog with openBuildLog({ build_id }) from @/ui/buildLogDialog.js (imported under an alias so the page method keeps the frozen name space clear)"

key-files:
  created:
    - vue/next/src/pages/History/historyFilters.js
    - vue/next/tests/logic/history-filters.spec.js
  modified:
    - vue/next/src/pages/History/History.vue
    - vue/next/cypress/integration/history-local.spec.js

key-decisions:
  - "Filtered lists are computeds over the page's own copied rows (as Devices.vue does), not methods; they never read a store getter, which is what the plan's prohibition protects."
  - "Query hydration/write-back is a pure mapping (hydrateFilters / buildFiltersQuery) so it is unit-tested without mounting; the page keeps the frozen same-query skip and the swallowed duplicate-navigation rejection."
  - "The row View action calls openBuildLog() instead of the plan's $refs.buildLogDialog.open(): no second dialog is mounted (06-01 finding)."

patterns-established:
  - "Tab switching still pushes { name } without the query (frozen behaviour): filter state survives in the shared component instance, but the URL only carries filters after the next change."

requirements-completed: []
status: complete
---

# Phase 6 Plan 02: History filters, inline expand and Load more Summary

**History completed at strict parity: from/to/flags hydrate from `$route.query` and write back with `$router.replace`, build logs expand inline from a 400-char snippet, the row View action opens the single shared build-log dialog, and each table pages with its own cursor.**

## Performance

- Tasks: 3 (2 tdd, 1 auto)
- Commits: `510f60b` (test), `e75468f` (feat), `6a9392b` (test)
- Files: 2 created, 2 modified (all under `vue/next/`)

## Accomplishments

- `historyFilters.js` (pure): `inDateRange` (inclusive, `to` runs to end of day, missing bound open, unparsable date never excluded), `matchesFlags`, `filterAudit` / `filterBuilds`, `logFullText` / `logSnippet` (400 chars plus an ellipsis; absent, `0`, `false`, `{}`, `NaN` all yield `''`), `hydrateFilters` / `buildFiltersQuery`.
- `History.vue`: date range (shared by both tabs, `date-from` / `date-to`), per-tab search, audit-only `AppCheckboxGroup` flag filter (`flag-filter`, switches), audit flag badges, inline expand (`build-log-pre`, `build-expand`), `build-open-log` / `build-no-log`, row-click shortcut only on log-bearing rows, per-table footer outside the empty/table branches (`*-load-more`, `*-filter-hint`, `*-load-more-error`, `*-paging-status`), focus moved to the footer when the button disappears.
- `history-filters.spec.js`: 19 vitest cases for the predicates, snippet and query mapping.
- `history-local.spec.js`: 8 new cases (13 total): hydration and write-back, hostile query values inert, builds deep link with a date range, hostile build name/log rendered as text with expand/collapse, em dash on a log-less row, View opens exactly one dialog, build-table failed page retries the same cursor, Load more stays reachable while a build filter matches nothing.

## Verification

- `npx vitest run tests/logic/history-filters.spec.js` -> 19 passing; full `yarn test:unit` green (17 files, 261 tests; source contract, stores contract, drift guard 13/13, CSP checks OK).
- `history-local.spec.js` -> 13 passing, zero `[Vue warn]` (fail-on-warn hook), zero `securitypolicyviolation` (e2e.js listener).
- Full shared `history.spec.js` -> **14 passing, 1 failing**. The one failure is "Should keep the dashboard cards to the first page with no paging controls (UI-SPEC 7)": it visits `/#/app/dashboard` and needs `[data-cy=recent-audit]` / `recent-builds`, but the Dashboard route is still `PagePlaceholder` (the page is 06-10, wave 4). Every History case (HIST-01..05, UI-SPEC 1-6) is green. See Deferred Issues.
- `vite build` green (exit 0).

### Mutation sanity

| Mutation | Result |
| --- | --- |
| `hydrateFilters` call removed from `created()` and `viewBuildLog` made a no-op | hydration, builds-deep-link and View-opens-dialog cases fail (3 failing) |
| `logFull` always returns the snippet, and a failed page empties the rows | expand/collapse and failed-page-retry cases fail (2 failing) |
| (vitest, by construction) predicate / cap / hydration assertions | spec fails RED before `historyFilters.js` existed (import error), green after |

All mutations reverted; the file is back to the committed content (diff against the saved copy empty) and the cases pass again.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Row View wired through `openBuildLog()` instead of `$refs.buildLogDialog.open()`**
- **Found during:** Task 2 (and the 06-01 handoff)
- **Issue:** the plan's Task 2 text says `this.$refs.buildLogDialog.open(build)`, which needs a second BuildLogDialog mounted in the page. The app hosts exactly one (Notifications.vue) and the drift guard asserts a single dialog.
- **Fix:** `viewBuildLog(build)` calls `openBuildLog({ build_id })` from `@/ui/buildLogDialog.js` (imported as `requestBuildLog`). The local spec proves one dialog opens, on the right build.
- **Files modified:** `vue/next/src/pages/History/History.vue`
- **Commit:** `e75468f`

**2. [Rule 1 - Bug] `@click.stop` dropped from the Expand / View buttons**
- **Issue:** the frozen page used `.stop` on bootstrap-vue (Vue 2) buttons; nothing in this tree uses `.stop` on a `b-button`, and the row-click handler already ignores clicks inside any `button`/`a`/input.
- **Fix:** plain `@click`; the local spec asserts Expand does not open the dialog.
- **Commit:** `e75468f`

**3. [Rule 3 - Blocker] `<b-form inline>` and Bootstrap 4 utility classes**
- **Issue:** `BForm` has no `inline` prop in bootstrap-vue-next (UI-SPEC); `mr-*` and `sr-only` are Bootstrap 4.
- **Fix:** date row is a `d-flex align-items-center` div with `me-*`; the live regions and the no-log text use `visually-hidden`. Labels got `for` / the search inputs `aria-label` (small a11y addition). `data-cy` hooks unchanged.
- **Commit:** `e75468f`

**4. Filtered lists are computeds, not methods (plan wording)**
- The plan says "methods: that read the store rows ... NEVER a computed over a store getter". The lists are computeds over the page's own copied `auditlog` / `buildlog` arrays (the pattern Devices.vue uses), so no store getter is involved; stated here because it differs from the literal wording.

### Scope notes

- `router.js`, `main.js`, `package.json`, `pins.cjs`, `vite.config.js`, `vue/src`, `vue/tests`, `vue/scripts`, any `.cjs` spec and every other page are untouched. `.planning/state.json` and `last_session.md` left alone; ROADMAP.md not modified; REQUIREMENTS.md left Pending (no `requirements.mark-complete`).
- Tab clicks still push `{ name }` without the query (frozen parity), so filters survive in the shared component instance but drop out of the URL until the next filter change.
- `vue/next/cypress/screenshots/` holds one failure PNG from the Dashboard case; the directory is gitignored. The cleanup command was denied by the permission system, so it was not deleted.

## Deferred Issues

- Shared `history.spec.js` "dashboard cards to the first page (UI-SPEC 7)" stays red until the Dashboard page lands in 06-10 (wave 4). It is the only red case in the file and is the intentional mid-phase red the 06-01 CI gate step documents. Nothing in History can turn it green.

## Known Stubs

None.

## Threat Flags

None. T-06-03 mitigated: build log text, build names, audit messages and flag text render through text interpolation only (no `v-html`); the hostile-string cases assert an `<img onerror>` payload stays text and `window.__pwn` is never set. Query values `from` / `to` / `flags` are only compared and joined, never rendered as markup (hostile-query case). T-06-SC: no packages installed.

## Self-Check: PASSED

- FOUND: vue/next/src/pages/History/historyFilters.js
- FOUND: vue/next/tests/logic/history-filters.spec.js
- FOUND: vue/next/src/pages/History/History.vue
- FOUND: vue/next/cypress/integration/history-local.spec.js
- FOUND commits: 510f60b, e75468f, 6a9392b
