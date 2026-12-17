---
phase: 05-fleet-management-views
plan: 04
subsystem: ui
tags: [vue3, options-api, pinia, bootstrap-vue-next, cypress, one-time-secret, csp]

requires:
  - phase: 05-fleet-management-views
    provides: "List component, AppAlert/AppModal wrappers, showModal/hideModal, global CSP gate, lazy /app/apikeys route and stub (05-01, 05-02)"
  - phase: 04-pinia-stores-ported-logic-tests
    provides: "useApikeysStore (fetchItems, createItem, deleteItems), unit-tested"
provides:
  - "API Keys page (MGMT-01) at Vue 2 parity: list, create, delete, one-time key dialog, copy"
  - "apikeys.spec.js: own 15-test Vue 3 oracle (API Keys had no frozen oracle, D-07)"
  - "the one-time-secret modal pattern that Deploy Keys (05-06) reuses"
affects: [05-06]

actuals:
  tokens: 5200
  tasks: 2
  commits: 2
plan_head_before: 89ff19f23c79833710449371b9bbdc500b13f6d9
plan_head_after: d6d3a3928c9466e6ae8b37fae987d4bf3ae4da73

tech-stack:
  added: []
  patterns:
    - "One-time secret: held in component data only, shown in a lazy + unmount-lazy AppModal, readonly b-form-input bound with :model-value, dropped on @dismissed"
    - "Spec helper pattern for repeated creates: one POST intercept handing out a different synthetic key per call, idCount() over document.querySelectorAll"

key-files:
  created:
    - vue/next/cypress/integration/apikeys.spec.js
  modified:
    - vue/next/src/pages/Apikeys/Apikeys.vue

key-decisions:
  - "createdKey is cleared on the result AppModal's @dismissed (fires after the hidden transition). Together with unmount-lazy this drops the key from state and DOM for both the Close button and the header X."
  - "On a successful create the page keeps the frozen behavior (reset alias, hide create dialog, reload; open the result dialog only when api_key is present). The plan prose could be read as skipping all of that without api_key; the frozen order is a superset and never strands the create dialog open after a stored create."
  - "Copy keeps the frozen navigator.clipboard.writeText with the textarea execCommand fallback, then calls copied() for the 2000 ms toast (the frozen page used $toasted)."

patterns-established:
  - "Own-spec one-time-secret cases: count of #id nodes after two creates, key absent from body HTML and web storage after close, toast text never contains the key."

requirements-completed: []
status: complete
duration: 30min
completed: 2026-12-12
---

# Phase 5 Plan 04: API Keys Summary

**API Keys (MGMT-01) ported at strict Vue 2 parity on the 05-01 List/AppModal/Pinia pattern, with an own 15-test Cypress spec proving the one-time key dialog shows the key once, never duplicates its id, and never outlives the dialog.**

## Performance

- **Tasks:** 2 of 2 (1 tracer, 1 tdd)
- **Commits:** 2 task commits
- **Files:** 1 modified, 1 created, all under `vue/next/**`

## Accomplishments

- `Apikeys.vue`: Options API; `mapState`/`mapActions` from `pinia` inside `methods:`; `List data-cy=apikeys-table`; `AppAlert` for `apikeys-error` (dismissible) and `apikeys-load-error`; `AppModal id="create-apikey-modal"` driven by `showModal`/`hideModal`. Create ignores a blank trimmed alias, else `createItem(alias.trim())`. Delete maps selected ids to items and sends each `item.hash`; the selection resets afterwards. A network load failure shows the load error and no table. Every id and `data-cy` copied verbatim; `.ml-2` became `.ms-2`. Store reads tolerate an undefined list (`|| []`, WR-02).
- One-time key dialog: `AppModal id="apikey-result-modal" ok-only ok-title="Close"` (lazy + unmount-lazy defaults) with a readonly `b-form-input` bound by `:model-value` (not `:value`) and a `Copy to clipboard` button calling `copied()`. `createdKey` lives in component data only (never Pinia, storage, a log or a toast) and is cleared on `@dismissed`.
- `apikeys.spec.js`, 15 tests: render and masked key column (hash never rendered), create with trimmed alias, blank alias no-op, delete one and delete all by hash, delete failure plus selection reset, hostile alias as inert text (T-05-07), key shown in readonly field, create twice leaves one `#apikey-result-modal` and one `apikey-created-value` and an empty alias input, copy with the 2 s toast, key absent from DOM and web storage after Close and after the header X (T-05-06), refused create keeps the dialog open with `Failed to create API key.`, network load error, and refused read gives an empty table.

## Task Commits

1. **Task 1 (tracer): page + list/create/delete/load-error spec** - `4730f22` (feat)
2. **Task 2: one-time key dialog cases** - `d6d3a39` (test)

The page file already contained the full one-time-key flow in the Task 1 commit (written in one pass); Task 2 added its proof.

## Verification

- `cd vue/next && bash scripts/run-oracle.sh --spec 'cypress/integration/apikeys.spec.js' --config video=false`: 15 passing, 0 failing, zero `[Vue warn]` (fail-on-warn hook active), zero CSP violations (global `afterEach` gate). Task 1's 9 tests were green on the first run.
- `cd vue/next && yarn test:unit` (no `--ignore-engines`): all stages pass, vitest 15 files / 219 tests.
- `cd vue/next && yarn build`: green. `cd vue && node scripts/check-vue2-constructs.cjs`: 0 Vue 2 constructs.
- **Mutation sanity (both reverted, page diff verified empty after each):**
  - A leftover `<span id="apikey-result-modal">` (duplicate id) turned 5 tests red, including `expected 2 to equal 1` in the create-twice test.
  - Removing `@dismissed="discardKey"` and setting `:unmount-lazy="false"` on the result dialog turned 3 tests red (`#apikey-result-modal` still in the DOM after close, create-twice, header X). The 12 other tests stayed green, so each assertion targets one invariant.
  - The three failure screenshots those runs wrote under `vue/next/cypress/screenshots/` were deleted.

## Deviations from Plan

None - plan executed as written. One reading of ambiguous plan prose is recorded under key-decisions (frozen success path kept as a superset).

## Issues Encountered

None. Local Cypress run still prints the Electron-deprecated warning only.

## Known Stubs

None.

## Threat Flags

None. T-05-06 (key disclosure) is mitigated and proven: component state only, cleared on dismiss, DOM removed by unmount-lazy, key checked absent from body HTML, `localStorage` and `sessionStorage`, and from the copy toast. T-05-07 (list rendering) is mitigated by text interpolation and proven by the hostile-alias test. No packages were installed (T-05-SC). All keys in the spec are synthetic fixtures.

## Self-Check: PASSED

- FOUND: vue/next/src/pages/Apikeys/Apikeys.vue, vue/next/cypress/integration/apikeys.spec.js
- FOUND commits: 4730f22, d6d3a39 (ancestors of HEAD; `git rev-list --count 89ff19f..HEAD` = 2 before this docs commit)
- `.planning/state.json` and `last_session.md` untouched; ROADMAP.md and REQUIREMENTS.md not modified; no frozen-tree, `.cjs`, `router.js`, `main.js`, `package.json` or `pins.cjs` edits; CI config untouched.
