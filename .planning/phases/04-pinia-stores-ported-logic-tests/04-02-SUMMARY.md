---
phase: 04-pinia-stores-ported-logic-tests
plan: 02
subsystem: testing
tags: [pinia, vitest, stores, state, crud, channels, repositories, enviros]

requires:
  - phase: 04-pinia-stores-ported-logic-tests
    provides: "04-01 vitest harness, freshPinia and fake-fetch helpers, apikeys reference port"
provides:
  - "src/stores/channels.js useChannelsStore (id channels)"
  - "src/stores/repositories.js useRepositoriesStore (id repositories), follow-up read is fetchRepositories"
  - "src/stores/enviros.js useEnvirosStore (id enviros), fetchItems and loadItems kept distinct"
  - "tests/logic/{channels,repositories,enviros}.spec.js proving V1/V2/V3/V5/V9"
affects: [04-03, 04-04, 04-05, 04-06, phase-05-pages]

actuals:
  tokens: 9500
  tasks: 3
  commits: 3
plan_head_before: 87cf218
plan_head_after: 4ae7907

tech-stack:
  added: []
  patterns:
    - "Per-file refreshAfter(store, result) that calls the store's own follow-up read; no shared helper"
    - "Real core/api.js over stubbed fetch for networkError envelopes; stub $api via freshPinia for write contracts"

key-files:
  created:
    - vue/next/src/stores/channels.js
    - vue/next/src/stores/repositories.js
    - vue/next/src/stores/enviros.js
    - vue/next/tests/logic/channels.spec.js
    - vue/next/tests/logic/repositories.spec.js
    - vue/next/tests/logic/enviros.spec.js
  modified: []

key-decisions:
  - "enviros.saveItems was never committed in the Vuex module, so it is dropped (as buildlog.saveItems was); the saveSimpleArray mapping lives in a small module-private simpleRows helper shared only by fetchItems and loadItems."
  - "Each store keeps its own row key order and throw contract; nothing is normalized across stores."

patterns-established:
  - "A spy on the store (vi.spyOn(store, 'fetchRepositories')) observes the refreshAfter follow-up because refreshAfter calls through the store object."

requirements-completed: []

duration: 8min
completed: 2026-12-11
status: complete
---

# Phase 4 Plan 02: channels, repositories, enviros Summary

**Three CRUD list stores ported 1:1 from Vuex to Pinia, each with its own throw and row-shaping contract preserved and proven by a logic spec over the real `core/api.js`.**

## Accomplishments

- `useChannelsStore`: `fetchItems` throws `Could not reach the server.` only on `networkError`, keeps the list on a refused reply, builds `{id, ...item}` rows; `createItem({mesh_id, alias})` and `deleteItems(mesh_ids)` follow up with `fetchItems` via `refreshAfter`. 12 tests.
- `useRepositoriesStore`: `fetchRepositories` carries the logic, `fetchItems` is a one-line delegate (rejection propagates), `refreshAfter` calls `fetchRepositories` (a test asserts the follow-up hits `/source`, spies that `fetchRepositories` ran once and `fetchItems` did not). Five verbatim headers. 13 tests.
- `useEnvirosStore`: `fetchItems` (networkError-only throw, lenient) and `loadItems` (strict `Could not load environment variables.` on non-success or non-array) are two separate actions; rows are `{id: index, label}`; dead `saveItems` is gone. A test shows the write follow-up is lenient `fetchItems` (a refused 502 follow-up leaves `refreshed` unset, which `loadItems` would have turned into `refreshed: false`). 18 tests.
- Full suite: `npx vitest run` 4 files, 61 tests green; `yarn test:unit` (Node chain plus vitest) green; zero cypress files collected.

## Nyquist mutation-sanity check (V2)

In a throwaway run the strict guard in `enviros.loadItems` was replaced by `if (false)`. The enviros spec went red: 5 of 18 failed (all five `loadItems` throw tests: 502, `success:false`, non-array response, missing response, fetch reject). The store was restored from a backup copy outside the repo (suite back to 18/18) and the fault was never staged or committed.

## Task Commits

1. Task 1 channels: `4a7e02e`
2. Task 2 repositories: `b374665`
3. Task 3 enviros: `4ae7907`

## Deviations from Plan

None - plan executed exactly as written. (The tasks list the Vuex `saveSimpleArray` mapping as "inline or small helper"; a module-private helper was used.)

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. No new endpoints, auth paths or trust-boundary changes. Fixtures are synthetic (`SPEC_KEY`, `spec-value`, `example.invalid`); no spec logs a body (T-04-03). No packages were installed (T-04-SC). T-04-02 mitigated: refused replies keep the list, only `networkError` throws in the fetchers.

## Scope notes

Only the six files listed in the plan changed. `vue/src`, `vue/tests`, `vue/scripts`, `.cjs` specs, `main.js`, `package.json`, `vite.config.js`, ROADMAP.md and REQUIREMENTS.md are untouched; requirements were not marked complete (orchestrator owns that). Pre-existing `.planning/state.json` and `last_session.md` were left alone.

## Self-Check: PASSED

- Files found: all six listed files exist.
- Commits `4a7e02e`, `b374665`, `4ae7907` are ancestors of HEAD.
- No `mutations` key and no `vuex` import in the three stores.
