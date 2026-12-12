---
phase: 06-history-account-transformers-dashboard
plan: 01
subsystem: ui
tags: [vue3, pinia, bootstrap-vue-next, tabs, vue-router, cypress, circleci, tracer]

requires:
  - phase: 04-store-migration
    provides: "useAuditlogStore / useBuildlogStore Pinia stores"
  - phase: 03-ui-wrappers
    provides: "AppTabs / AppTab wrappers with v-model:id"
provides:
  - "vue/next History page: Options API, tab shell bound to the route by id, first-page audit and build tables"
  - "HistoryAudit and HistoryBuilds routes lazy-load the real page (no more PagePlaceholder)"
  - "history-local.spec.js: tab-by-id and deep-link invariants (5 cases)"
  - "oracle_vue_next Phase-6 shared-spec gate step (D-08)"
affects: [06-02, 06-03, 06-04, 06-05, 06-07, 06-08, 06-09, 06-10]

actuals:
  tokens: 11000
  tasks: 3
  commits: 3
plan_head_before: 39aadb0a8bcde110488e27635649d9c346022414
plan_head_after: d21a841f0554fc61740984f0de8880bf807f67fb

tech-stack:
  added: []
  patterns:
    - "Tab-by-id: <AppTabs v-model:id=activeTabId> with an activeTabId computed get/set mapping $route.name <-> 'audit'|'builds'; setter pushes the route name only on change and swallows the duplicate-navigation rejection"
    - "Object-valued AppTab props (title-link-attributes) live in data(), never as inline template literals"

key-files:
  created:
    - vue/next/src/pages/History/History.vue
    - vue/next/cypress/integration/history-local.spec.js
  modified:
    - vue/next/src/router.js
    - .circleci/config.yml

key-decisions:
  - "Bind tabs by v-model:id (string) with the route as the single source of truth; no index binding, no watcher."
  - "Tab-link attribute objects are held in data() so their identity is stable; an inline literal makes BTabs recurse."
  - "Do not mount a second BuildLogDialog in History: the app hosts exactly one (Notifications.vue) and pages open it via openBuildLog() in @/ui/buildLogDialog.js."

patterns-established:
  - "Template for 06-02 (History filters/expand/paging) and the 6b Profile tabs: copy the activeTabId get/set and the stable-identity rule for AppTab object props."

requirements-completed: []
status: complete
---

# Phase 6 Plan 01: History tab-by-id tracer Summary

**History page ported as an Options-API tab shell bound to the route by id (AppTabs v-model:id), with first-page audit and build tables, plus the Phase-6 oracle gate step in oracle_vue_next.**

## Performance

- Tasks: 3 (1 tracer, 1 auto/tdd, 1 auto)
- Commits: `0bff0c5` (feat), `7af9465` (test), `d21a841` (chore)
- Files: 2 created, 2 modified

## Accomplishments

- `vue/next/src/pages/History/History.vue`: breadcrumb, `.page-title`, centered "Loading...", two `AppTab`s (`audit` / `builds`) with stable ids and the frozen `data-cy` hooks (`tab-audit-log`, `tab-build-log`, `pane-audit`, `pane-build`, `audit-row`, `build-row`). Pinia `mapState` / `mapActions` sit inside `methods:`; plain `<table>`; text interpolation only (T-06-01).
- `activeTabId` computed: getter returns `'builds'` for `HistoryBuilds` else `'audit'`; setter pushes the route name only when it differs and swallows the vue-router 4 duplicate-navigation rejection.
- `router.js`: `HistoryAudit` and `HistoryBuilds` now `() => import('@/pages/History/History.vue')`; the `'' -> /app/history/audit` redirect is untouched. Both routes reuse one component instance, so switching tabs does not refetch.
- `history-local.spec.js`: deep link to builds, deep link to audit, `/app/history` redirect, tab click pushes the route both ways, browser back follows the route.
- `.circleci/config.yml`: new "Run the shared Phase-6 oracle specs on Vue 3" step (history, profile, admin, transformers, dashboard), comment states it is intentionally red mid-phase and green at 06-10; `build-log-search.spec.js` is excluded.

## Verification

- Shared oracle, scoped: `run-oracle.sh --spec ../cypress/integration/history.spec.js --expose grep='HIST-01; HIST-02'` -> 2 passing, 13 pending (the other 13 are the 06-02 cases, correctly not run).
- `history-local.spec.js` -> 5 passing; zero `[Vue warn]` (fail-on-warn hook) and zero `securitypolicyviolation` (e2e.js listener).
- `npx vitest run` -> 16 files, 242 tests pass. Source contract (0 violations), stores contract, drift guard (13/13), CSP checks all OK.
- `vite build` green. `.circleci/config.yml` parses (`yaml ok`), `transformers.spec.js` count 1, `build-log-search` only appears in comments.

### Mutation sanity

| Mutation | Result |
| --- | --- |
| `activeTabId` getter hard-coded to `'audit'` | deep link to `/builds` and browser-back cases fail (2 failing) |
| setter never pushes the route (`if (false && ...)`) | tab-click and browser-back cases fail (2 failing) |

Both reverted; the file is back to the committed content and the 5 cases pass again.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Inline `title-link-attributes` object made BTabs recurse**
- **Found during:** Task 1 (first oracle run: "Maximum recursive updates exceeded in component <BTabs>")
- **Issue:** `:title-link-attributes="{ 'data-cy': ... }"` inside the AppTabs slot is a new object on every slot call. BTabs re-reads its slot in a watcher and from render, each read produces a new prop value, which invalidates the registered tab and re-renders BTabs, indefinitely. It reproduced with no model bound at all, so it is not a v-model:id problem; the wrappers contract harness never hit it because it passes a module-level constant.
- **Fix:** `auditTabLink` / `buildTabLink` objects held in `data()` (stable proxy identity) and passed by reference. Commented in the page.
- **Files modified:** `vue/next/src/pages/History/History.vue`
- **Commit:** `0bff0c5`
- **For later plans:** any object-valued AppTab prop (6b Profile tabs included) must be held in data/a constant, never an inline literal.

**2. [Rule 1 - Bug] Did not mount BuildLogDialog (plan Task 1 said to mount one via ref)**
- **Found during:** Task 1
- **Issue:** the app already hosts exactly one BuildLogDialog (Notifications.vue); `@/ui/buildLogDialog.js` documents that pages never mount a second copy and the frozen parity check asserts a single dialog per page.
- **Fix:** left it out of this slice; 06-02 should wire the row "View" action with `openBuildLog({ build_id })` from `@/ui/buildLogDialog.js`.
- **Files modified:** none (omission)

**3. [Rule 3 - Blocker] Plan's `CYPRESS_grep=` filter does not narrow the run**
- **Issue:** under Cypress 16 `CYPRESS_grep` runs the whole spec (same finding as 05-09/05-10); the unfiltered run showed HIST-01 and HIST-02 green and the 13 later cases red as expected for this slice.
- **Fix:** used `--expose grep='HIST-01; HIST-02'`, which does narrow. Use this form for later plans.

### Scope notes

- Filter hydration from the URL query (date range, flags) is not part of this slice: the plan's Task 1 leaves date/search/flag filters, inline expand and Load more to 06-02, and no filters exist yet to hydrate. 06-02 owns it (frozen `created()` reads `from` / `to` / `flags` from `$route.query`).
- `.planning/state.json` and `last_session.md` left untouched; ROADMAP.md not modified; REQUIREMENTS.md left Pending (no `requirements.mark-complete` run).
- `vue/next/cypress/screenshots/` still holds two failure PNGs from the mutation runs; the directory is gitignored. The cleanup command was denied by the permission system, so they were not deleted.

## Known Stubs

None. The Audit and Build tables are intentionally first-page-only (filters, expand, View, Load more are 06-02); this is a planned slice boundary, not a stub that blocks the plan goal.

## Threat Flags

None. No new network endpoints, auth paths or schema changes; rows render through text interpolation (T-06-01) and no inline script or style was added (T-06-02, covered by the e2e.js CSP listener). No packages installed (T-06-SC).

## Self-Check: PASSED

- FOUND: vue/next/src/pages/History/History.vue
- FOUND: vue/next/cypress/integration/history-local.spec.js
- FOUND commits: 0bff0c5, 7af9465, d21a841
