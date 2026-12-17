---
phase: 05-fleet-management-views
plan: 07
subsystem: ui
tags: [vue3, options-api, pinia, bootstrap-vue-next, cypress, write-only-secret, event-drift, environment-globals]

requires:
  - phase: 05-fleet-management-views
    provides: "AppAlert/AppModal/AppCheckbox wrappers, confirm(), showModal/hideModal, notify, IconButton, global CSP gate, lazy /app/enviros route and stub (05-01, 05-02)"
  - phase: 04-pinia-stores-ported-logic-tests
    provides: "useEnvirosStore (loadItems, fetchItems, createItem, deleteItems), unit-tested"
provides:
  - "Environment Globals page (MGMT-04) at Vue 2 parity: key-only plain-table list via the strict loadItems, add dialog with duplicate refusal, value-only edit dialog, bulk delete confirm with selection prune"
  - "enviros-edit.spec.js: own 26-test Vue 3 spec for the list, load failures, edit, add and bulk delete flows the shared oracle does not cover"
affects: []

actuals:
  tokens: 9800
  tasks: 2
  commits: 2
plan_head_before: c60fb021d69fd3c7afe04382172e82d46e3b4b0b
plan_head_after: 23b6cc6d2fdb4f3726aa16c12d658bd1e30dd133

tech-stack:
  added: []
  patterns:
    - "Write-only value: the edit input opens empty on every open, the typed value is held in component state only and cleared on @hidden, the toast is a fixed sentence"
    - "Strict page load through loadItems (throws on a refused answer), the store's fetchItems stays the post-write refresh only"
    - "Edit input element resolved through valueField() (BFormInput ref exposes .element) for the @shown focus"

key-files:
  created:
    - vue/next/cypress/integration/enviros-edit.spec.js
  modified:
    - vue/next/src/pages/Enviros/Enviros.vue

key-decisions:
  - "Oracle: the frozen shared vue/cypress/integration/enviros.spec.js (value-replace PUT, failed write, confirmed delete) runs unmodified through run-oracle.sh and is already in the CI shared-spec gate wired by 05-01; everything else lives in the own enviros-edit.spec.js (D-07). No .cjs or CI edit."
  - "Title text kept exactly as the frozen page: 'Settings - Environment Globals' (D-05). Only the sr-only caption/header class became visually-hidden (permitted Bootstrap 5 delta); the frozen modal footer slot #modal-footer became the AppModal #footer slot, and $bvModal/$toasted became showModal/hideModal/notify (wrapper deltas)."
  - "Values are write-only end to end: never listed, never read back, never in a toast, error line, storage or console call. The success toast is the fixed sentence 'Value saved'; the failure line names the key only."

patterns-established:
  - "Mutation sanity on duplicate refusal, typed-value clearing, the confirm result and its cancel focus (see below)."

requirements-completed: []
status: complete
duration: 40min
completed: 2026-12-12
---

# Phase 5 Plan 07: Environment Globals Summary

**Environment Globals (MGMT-04) ported at strict Vue 2 parity: a plain `<table>` that lists variable names only, loaded through the strict `loadItems` so a refused read shows `enviros-load-error` instead of an empty table; an add dialog that refuses a listed key without sending; a value-only edit dialog that always opens empty and clears the typed value when it closes; and a bulk delete through `confirm()` naming every selected variable, "Keep variable(s)" focused. Backed by an own 26-test Cypress spec next to the unmodified shared oracle.**

## Performance

- **Tasks:** 2 of 2 (1 tracer, 1 tdd)
- **Commits:** 2 task commits
- **Files:** 1 modified, 1 created, all under `vue/next/**`

## Accomplishments

- `Enviros.vue`: Options API; `mapState`/`mapActions` from `pinia` inside `methods:` (`loadEnviros: 'loadItems'`, `createItem`, `deleteItems`); plain `table.table.table-striped.enviros-table` with `caption.visually-hidden`, columns Select / Key / Actions, no value column; rows keyed by name; `AppCheckbox` selection (`aria-label "Select <name>"`); Edit `IconButton`; empty state; "Loading…" on first load only. Every id and `data-cy` copied verbatim. Store list reads tolerate an undefined list (`|| []`, WR-02).
- Load path: `loadItems` throws on a network failure, a refused (`success:false`) answer or a non-array answer; the page then shows `enviros-load-error`, no table and no toolbar. The spec distinguishes `loadItems` from `fetchItems` with a 200 `success:false` read.
- Edit dialog (`enviro-edit-modal`, footer through the `AppModal` `#footer` slot): title "Change value of <key>", read-only key, `#enviro-edit-value` opens empty and focused on every open, Save disabled when blank, Esc/backdrop/header close ignored while saving (field and Keep button disabled), one trimmed `PUT { key, value }`, success toast "Value saved" (2000 ms), failure keeps the dialog and the typed value with `Could not save the new value. <key> keeps its current value. Try again.` and reloads the list; the typed value is cleared on `@hidden`.
- Add dialog (`create-enviro-modal`): a listed key (trimmed) is refused with "A variable with this key already exists. Use Edit value to change it." and nothing is sent; empty key or value is a no-op; one click, one trimmed PUT; failure copy "Could not add the variable. Try again."; a stale error is cleared on reopen.
- Bulk delete: toolbar only with rows and no load error; `Delete selected (N)`; one `confirm()` naming every selected variable (singular/plural copy), title "Confirm Delete", OK danger, cancel "Keep variable(s)" focused; Cancel/Esc/X send nothing; a double click is one confirm and one `DELETE { names }`; refusal shows the failure copy and reloads; selection pruned to still-listed names after every refresh.
- `enviros-edit.spec.js` (26 tests): frame and plain table without a value column, hostile name inert in the table and in the confirm body, empty and three load-failure states, edit opens empty/focused, one trimmed PUT with value absent from DOM, toast, storage and console, reopen empty after close, failed write keeps value then clears on close, Esc/X ignored in flight, one request for a same-tick double submit, add copy/duplicate refusal/no-op/trimmed PUT/failure/reopen clean, bulk toolbar label, confirm contents and focus, cancel/Esc/X, double click, refused delete, selection prune. Each flow asserts zero `@unstubbed`; the global CSP gate and `[Vue warn]` guard from 05-01 apply to every test.

## Task Commits

1. **Task 1 (tracer): key-only list via loadItems + own spec slice** - `22dac11` (feat)
2. **Task 2: add dialog, value-only edit dialog, bulk delete, own spec** - `23b6cc6` (feat)

## Verification

- `bash scripts/run-oracle.sh --spec 'cypress/integration/enviros-edit.spec.js,../cypress/integration/enviros.spec.js' --config video=false` (the plan's task-2 gate): 26 + 3 passing.
- `npx vitest run` in `vue/next`: 15 files, 219 tests green; `node scripts/check-vue2-constructs.cjs`: 0 constructs; `vite build`: green.

### Mutation sanity

Each mutation applied to `Enviros.vue`, the own spec run, then restored with `git checkout -- <file>` (tree verified clean afterwards):

- `loadItems` -> `fetchItems` (tracer, Task 1): 1 failing (the refused-read load error). Caught.
- Duplicate-key refusal disabled (`items.some(...)` -> `false`): 1 of 26 fails (refuse a listed key and send nothing). Caught.
- Typed value never cleared (`openEdit` and `onEditHidden` both lose their clear): 2 of 26 fail (reopen empty after close; failed write then close). Caught.
- Confirm result ignored in `deleteSelected` (always delete): 1 of 26 fails (cancel/Esc/X sends nothing). Caught.
- `autoFocusButton: 'cancel'` dropped from the bulk confirm: 1 of 26 fails (Keep variables focused). Caught.
- Only `onEditHidden`'s clear removed: 0 fail. NOT caught, by design: `openEdit` also resets the value on every open and the dialog body is unmounted on close (lazy + unmount-lazy), so the `@hidden` clear is a second line of defence the DOM cannot distinguish. Kept as the explicit T-05-11 discard.

## Deviations from Plan

None - plan executed as written. Notes:

- The plan's task 1 spec slice lists the empty state and load failure; the "no bulk toolbar" assertions for those states were added in Task 2 when the toolbar was introduced.
- Parity observation, not changed: the add dialog's key and value fields live in component `form` state and, as in the frozen page, survive "Close without adding" until the next successful add (the body is unmounted but the data is kept). The add value is therefore retained in memory until a successful add or a reload, and reappears on reopen after a cancel. It is never rendered elsewhere, toasted, logged or stored. Strict parity (D-01) was kept; clearing it on close would be a behavior change for the operator to decide.

## Issues Encountered

- The first spec run failed one test for a test-side reason: the global header also renders a text input, so the "no input in the page" assertion was scoped to the table; and a double `{enter}` typed into the field the first submit had disabled, so the double-submit test now calls `requestSubmit()` twice in one tick.
- The first commit of Task 2 was rejected by the commitlint hook (body line over 100 characters); the message was shortened and committed with hooks on.
- Failure screenshots from failing and mutation runs were removed; `vue/next/cypress/screenshots/` is gitignored and holds nothing from this plan.

## Known Stubs

None.

## Threat Flags

None. T-05-11 mitigated and tested (edit input opens empty, typed value cleared on close, value absent from DOM, toast, error text, storage and console calls); T-05-SC: no package installs.

## Self-Check: PASSED

- FOUND: vue/next/src/pages/Enviros/Enviros.vue
- FOUND: vue/next/cypress/integration/enviros-edit.spec.js
- FOUND commits: 22dac11, 23b6cc6
