---
phase: 05-fleet-management-views
plan: 06
subsystem: ui
tags: [vue3, options-api, pinia, bootstrap-vue-next, cypress, one-time-secret, event-drift, deploy-keys]

requires:
  - phase: 05-fleet-management-views
    provides: "AppAlert/AppModal/AppCheckbox wrappers, confirm(), showModal/hideModal, notify/copied, IconButton, global CSP gate, lazy /app/rsakeys route and stub (05-01, 05-02)"
  - phase: 04-pinia-stores-ported-logic-tests
    provides: "useRsakeysStore (fetchItems, createItem, renameItem, deleteItems), unit-tested"
provides:
  - "Deploy Keys page (MGMT-03) at Vue 2 parity: plain-table list, generate, one-time public-key dialog, rename dialog, row and bulk delete confirms"
  - "rsakeys-modals.spec.js: own 33-test Vue 3 spec for generate, the one-time dialog, rename and delete flows the shared oracle does not cover"
affects: []

actuals:
  tokens: 12800
  tasks: 3
  commits: 3
plan_head_before: 02ed154658fb43c8d6e017d9e668ece303f7d5a5
plan_head_after: 288a55092337e35bbdda2f8148793d3c6afda8ea

tech-stack:
  added: []
  patterns:
    - "One-time reveal: value held in component state only, shown in a lazy+unmount-lazy AppModal via :model-value, dropped on @dismissed"
    - "Rename input element resolved through a renameField() helper (BFormInput ref exposes .element, not select())"
    - "confirm() from @/ui/confirm.js wrapped in a confirming flag plus deletingIds so one click is one request"

key-files:
  created:
    - vue/next/cypress/integration/rsakeys-modals.spec.js
  modified:
    - vue/next/src/pages/Rsakeys/Rsakeys.vue

key-decisions:
  - "Oracle: the frozen shared vue/cypress/integration/rsakeys.spec.js (rename, delete, decline) runs unmodified through run-oracle.sh and is already in the CI shared-spec gate wired by 05-01; the generate, one-time dialog, rename contract and bulk paths it does not cover live in the own rsakeys-modals.spec.js (D-07)."
  - "Page title text kept exactly as the frozen page: 'Settings - Deploy Keys' (D-05); only the sr-only caption/header class became visually-hidden and the inline form class was dropped, both permitted Bootstrap 5 deltas."
  - "The generated public key is never written to Pinia, storage, a toast or a log; the copy toast says only 'Copied to clipboard'."

patterns-established:
  - "Mutation sanity on the one-time dialog and the delete confirm (see below)."

requirements-completed: []
status: complete
duration: 45min
completed: 2026-12-12
---

# Phase 5 Plan 06: Deploy Keys Summary

**Deploy Keys (MGMT-03) ported at strict Vue 2 parity: a plain `<table>` with one `tbody.key-group` per key, a one-time public-key dialog bound with `:model-value` and dropped on dismiss, a rename dialog with the full focus/cancel contract, and row plus bulk delete through `confirm()` with "Keep key(s)" focused, backed by an own 33-test Cypress spec next to the unmodified shared oracle.**

## Performance

- **Tasks:** 3 of 3 (1 tracer, 2 tdd)
- **Commits:** 3 task commits
- **Files:** 1 modified, 1 created, all under `vue/next/**`

## Accomplishments

- `Rsakeys.vue`: Options API; `mapState`/`mapActions` from `pinia` inside `methods:`; plain `table.deploy-keys-table` with `caption.visually-hidden`, one `tbody.key-group[data-cy=deploy-key-group]` per key, `IconButton` row actions (show, copy, rename, delete), inline key rows with `aria-expanded`/`aria-controls`; every id and `data-cy` copied verbatim. Store list reads tolerate an undefined list (`|| []`). Generate form validates through `utils/keyNames.js`; a failed load shows `keys-load-error` and hides table and toolbar.
- One-time dialog: `AppModal id="rsakey-result-modal"` opens only when the generate response carries a `pubkey`; readonly `#shown-deploy-key` textarea via `:model-value`; copy uses `copied()`; `@dismissed` clears the value. lazy + unmount-lazy leaves exactly one modal and one textarea across repeated generate/close cycles.
- Rename dialog (`rsakey-rename-modal`, footer through the AppModal `#footer` slot): `@shown` focuses and selects `#rename-key-name`; `@hide` calls `preventDefault` while the request runs (Esc and header close ignored); `@hidden` returns focus to the row Rename button; unchanged name closes with no request; server reasons `invalid_key_name` (stay open, refocus), `key_not_found` (close, reload, message), `rename_failed`, generic, all with the frozen copy; success toasts "Deploy key renamed" for 2 s.
- Delete: `AppCheckbox` per row (`aria-label "Select <name>"`, handler gets the value, not an Event); row and bulk delete via `confirm()` with title `Confirm Delete`, `okVariant danger`, cancel `Keep key`/`Keep keys` focused; Esc/backdrop/X/Cancel send nothing; `confirming` and `deletingIds` guards; selection and open keys pruned to listed ids after every load.
- `rsakeys-modals.spec.js` (33 tests): frame and plain-table list, inline show/hide, one generate request with trimmed name, refused-name feedback, `invalid_key_name` keeps the typed name, `key_service_unavailable` copy, hostile key name inert in the table and in the confirm body, empty and load-error states; pubkey shown once, no duplicate ids after generating twice, copy toast without key text, DOM and storage free of the key after close; rename focus/select/restore, unchanged no-request, refused/gone/failed copy, Esc and header close ignored in flight, "Keep current name"; row delete confirm contents and focus, cancel/Esc/X no request, double click one confirm one request, gone and refused deletes, bulk confirm (plural and singular), selection prune, bulk failure. Each flow asserts zero `@unstubbed`; the global CSP gate and `[Vue warn]` guard from 05-01 apply to every test.

## Task Commits

1. **Task 1 (tracer): list + generate + own spec slice** - `0afa69f` (feat)
2. **Task 2: one-time pubkey dialog + rename dialog** - `cc29461` (feat)
3. **Task 3: row + bulk delete confirm, selection prune** - `288a550` (feat)

## Verification

- `bash scripts/run-oracle.sh --spec 'cypress/integration/rsakeys-modals.spec.js,../cypress/integration/rsakeys.spec.js' --config video=false`: 33 + 3 passing (the plan's task-3 gate command).
- `npx vitest run` in `vue/next`: 15 files, 219 tests green; `node scripts/check-vue2-constructs.cjs`: 0 constructs; `vite build`: green.

### Mutation sanity

Each mutation applied to `Rsakeys.vue`, the own spec run, then restored with `git checkout -- <file>` (tree verified clean afterwards):

- Result textarea `:model-value` -> `:value` (Pitfall 7): 4 of 33 fail (the value-is-shown, twice-generate, copy and close tests, which all read `#shown-deploy-key`). Caught.
- Drop `autoFocusButton: 'cancel'` from the row delete confirm: 1 of 33 fails (the Keep key focus assertion). Caught.
- Ignore the confirm result in `deleteRow` (always delete): 1 of 33 fails (cancel/Esc/X sends nothing). Caught.

Not covered by any mutation run: the `@dismissed="discardKey"` handler. Because AppModal is lazy + unmount-lazy the textarea leaves the DOM on close regardless, so the DOM-level assertions cannot tell the handler from its absence; the handler is kept as the explicit D-04 discard of the plaintext state.

## Deviations from Plan

None - plan executed as written. Notes:

- The plan's task 1 "load failure hides the table/toolbar" is asserted for the table; the toolbar only exists once Task 3 adds it, and Task 3 re-asserts `key-bulk-delete` is absent on load failure and after the last row goes.
- The `#footer` slot on the rename `AppModal` replaces the Vue 2 `#modal-footer`; Cancel calls `hideModal()` instead of `$bvModal.hide`, a permitted wrapper delta.

## Issues Encountered

- The first run of the Task 2 spec failed four tests for a test-side reason: Cypress hands an intercept handler a parsed `req.body` object, so `JSON.parse(req.body)` threw. Fixed in the spec only.
- Failure screenshots from the failing runs (including the mutation runs) were removed again; `vue/next/cypress/screenshots/` is gitignored and holds nothing from this plan. The delete-confirm tests cover Cancel, Esc and the header X; the backdrop path is the same `confirm()` null result and has no separate test.

## Known Stubs

None.

## Threat Flags

None. T-05-09 mitigated and tested (public key shown once, removed from the DOM on close, absent from storage and toast text, single modal instance); T-05-10 mitigated and tested (explicit confirm only, cancel focused, Esc/backdrop/X send nothing, single-shot guards, selection pruned).

## Self-Check: PASSED

- FOUND: vue/next/src/pages/Rsakeys/Rsakeys.vue
- FOUND: vue/next/cypress/integration/rsakeys-modals.spec.js
- FOUND commits: 0afa69f, cc29461, 288a550
