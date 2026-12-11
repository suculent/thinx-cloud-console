---
phase: 04-pinia-stores-ported-logic-tests
plan: 05
subsystem: testing
tags: [pinia, stores, state, auditlog, stats, cross-store, vitest]

requires:
  - phase: 04-pinia-stores-ported-logic-tests
    provides: "04-01 vitest harness, freshPinia and fake-fetch helpers; Phase 3 buildlog.js and logPaging.js"
provides:
  - "src/stores/auditlog.js useAuditlogStore (never-throw paged audit log)"
  - "src/stores/stats.js useStatsStore (never-throw metrics plus lazy allSettled fetchDashboard)"
  - "tests/logic/auditlog.spec.js (14 tests, V4) and tests/logic/stats.spec.js (12 tests, V3/V9/V10)"
affects: [04-06, 06-dashboard, 06-history]

actuals:
  tokens: 9000
  tasks: 2
  commits: 2
plan_head_before: 9e8e022
plan_head_after: e659527

key-files:
  created:
    - vue/next/src/stores/auditlog.js
    - vue/next/src/stores/stats.js
    - vue/next/tests/logic/auditlog.spec.js
    - vue/next/tests/logic/stats.spec.js
  modified: []

key-decisions:
  - "Neither store gets a networkError/throw branch: auditlog and stats are the never-throw loaders, so their contract intentionally differs from apikeys and the other throwing stores."
  - "stats.js imports auditlog.js and buildlog.js at the top but calls useAuditlogStore()/useBuildlogStore() only inside fetchDashboard (active pinia, no boot-order cycle)."
  - "The dead Vuex auditlog.saveItems mutation was dropped; saveAuditItems and savePaging are folded into fetchAuditlog with a single normPaging call."

patterns-established:
  - "Cross-store spec: a path-routed stub $api (prefix to async result) proves one rejecting endpoint cannot reject fetchDashboard, and pinia.state.value keys prove the cross-store stores are created lazily."

requirements-completed: []
status: complete
completed: 2026-12-11
---

# Phase 4 Plan 05: auditlog and stats Summary

**Never-throw Pinia ports of auditlog and stats, with `stats.fetchDashboard` resolving the auditlog and buildlog stores lazily inside a `Promise.allSettled`, proven by 26 logic tests.**

## Accomplishments

- `useAuditlogStore` (id `auditlog`): options store with a state factory and no `mutations` key. `fetchAuditlog` sets `items` verbatim and `paging` via one `normPaging` call on success and keeps both on any failure. `fetchAuditPage` returns `{ ok:false }` on a rejected fetch, a refused reply, `{ success:false }`, a thrown `$api` or an empty result, and never writes state. It imports `./logPaging.js` with the extension.
- `useStatsStore` (id `stats`): `fetchStats` and `fetchToday` update state only on success and return the current value; `getTimeline` returns `stats.timeline` or `null`. `fetchDashboard` is `await Promise.allSettled([...])` with no return value and the cross-store `use*Store()` calls inside the action.
- Specs run the real `core/api.js` over a stubbed `fetch` for the failure envelopes, and a path-routed stub `$api` for the fan-out cases.
- `cd vue/next && npx vitest run` passes with 10 files and 150 tests, none from cypress. Plain `yarn test:unit` is green too.

## Nyquist mutation-sanity check (V10)

In a throwaway run `Promise.allSettled` in `fetchDashboard` was changed to `Promise.all`. The stats spec went red, with 2 of 12 failing: "still resolves when /logs/audit REJECTS" and "still resolves when /stats and /logs/build reject too". The file was restored from a scratchpad backup, the spec returned to 12/12, and the fault was never staged or committed.

## Task Commits

1. Task 1 auditlog port and spec: `16b54c2`
2. Task 2 stats port and cross-store spec: `e659527`

## Deviations from Plan

None - plan executed exactly as written. Requirements STATE-01/STATE-02 were not marked complete and ROADMAP.md was not touched, per the orchestrator.

## Known Stubs

None.

## Threat Flags

None. No new network surface; T-04-09 is mitigated by the V4/V10 specs.

## Self-Check: PASSED

- FOUND: vue/next/src/stores/auditlog.js, vue/next/src/stores/stats.js, vue/next/tests/logic/auditlog.spec.js, vue/next/tests/logic/stats.spec.js
- FOUND commits: 16b54c2, e659527
