---
phase: 04-pinia-stores-ported-logic-tests
plan: 03
subsystem: testing
tags: [pinia, vitest, stores, state, devices, rsakeys]

requires:
  - phase: 04-pinia-stores-ported-logic-tests
    provides: "04-01 vitest harness, freshPinia and fake-fetch helpers, apikeys reference port"
provides:
  - "src/stores/devices.js useDevicesStore (id devices), two loaders, inline revoke refresh, getByUdid"
  - "src/stores/rsakeys.js useRsakeysStore (id rsakeys), throw-on-any-failure read, read-free writes"
  - "tests/logic/{devices,rsakeys}.spec.js proving V1/V2/V3/V5/V7/V9"
affects: [04-04, 04-05, 04-06, phase-05-pages]

actuals:
  tokens: 9000
  tasks: 2
  commits: 2
plan_head_before: 571eb1da519a9d4bd3ec096cb27e82ceda462093
plan_head_after: ae9f3bc04a61aa127e27b153709af2fb81498bf3

tech-stack:
  added: []
  patterns:
    - "Module-private row helper (deviceRows, keyRows) replaces the Vuex save mutation"
    - "Stub $api whose $get throws (or is a vi.fn asserted never called) proves a write never reads"

key-files:
  created:
    - vue/next/src/stores/devices.js
    - vue/next/src/stores/rsakeys.js
    - vue/next/tests/logic/devices.spec.js
    - vue/next/tests/logic/rsakeys.spec.js
  modified: []

key-decisions:
  - "devices keeps two loaders: fetchItems throws only on networkError, loadDevices throws Could not load devices. on any non-success or non-array reply."
  - "devices.revokeDevices refreshes inline via this.fetchItems() only when result.success; it is deliberately not the shared refreshAfter helper."
  - "rsakeys.fetchItems is the odd one out: one message (Could not load deploy keys.) for every failure, no networkError branch; its writes never read."
  - "Row key order is {...item, id} (id wins) for both stores, not normalized."

patterns-established:
  - "Pass-through actions take a single destructured object argument in place of the Vuex (_, {...}) signature."

requirements-completed: []

duration: 6min
completed: 2026-12-11
status: complete
---

# Phase 4 Plan 03: devices and rsakeys Summary

**The fleet store (devices) and the strict deploy-key store (rsakeys) are ported 1:1 from Vuex to Pinia, with their distinct loader, refresh and write contracts proven by logic specs over the real `core/api.js`.**

## Accomplishments

- `useDevicesStore`: `fetchItems` (networkError-only throw, keeps list on a refused reply) and `loadDevices` (strict) kept separate; `revokeDevices` refreshes inline only on success and returns `{...result, refreshed:false}` if that follow-up throws; `getByUdid` stays a function-returning getter; rows are `{...item, id: udid}` with the id forced after the spread; all other actions are raw pass-throughs. 18 tests.
- `useRsakeysStore`: `fetchItems` throws `Could not load deploy keys.` for a rejected fetch, a 502, and `{success:false}` (no `Could not reach the server.`); rows are `{...item, id: filename || key}` sorted newest-first; `createItem` / `renameItem` / `deleteItems` each send exactly one request and never read. 12 tests.
- Full suite: `npx vitest run` 6 files, 91 tests green; `yarn test:unit` green; zero cypress files collected.

## Nyquist mutation-sanity check (V7)

In a throwaway run `rsakeys.createItem` was changed to await the `$put` and then call `this.fetchItems()`. The rsakeys spec went red: 1 of 12 failed ("createItem sends exactly one $put and returns its result unchanged"). The store was restored from a backup outside the repo (back to 12/12) and the fault was never staged or committed.

## Task Commits

1. Task 1 devices: `138860b`
2. Task 2 rsakeys: `ae9f3bc`

## Deviations from Plan

None - plan executed exactly as written. (Row shaping lives in small module-private helpers, as the plan allowed "inline".)

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. No new endpoints, auth paths or trust-boundary changes. Fixtures are synthetic (fake udids, key names and filenames, `example.invalid`); no spec logs a body and no key material appears (T-04-04). Both devices loaders are verbatim and V1/V2 specs prove load failure stays distinct from an empty list (T-04-05). No packages installed (T-04-SC).

## Scope notes

Only the four files listed in the plan changed. `vue/src`, `vue/tests`, `vue/scripts`, `.cjs` specs, `main.js`, helpers, `package.json`, `vite.config.js`, ROADMAP.md and REQUIREMENTS.md are untouched; requirements were not marked complete (orchestrator owns that). Pre-existing `.planning/state.json` and `last_session.md` were left alone.

## Self-Check: PASSED

- Files found: all four listed files exist.
- Commits `138860b`, `ae9f3bc` are ancestors of HEAD.
- No `mutations` key and no `vuex` import in either store.
