---
phase: 06-history-account-transformers-dashboard
plan: 08
subsystem: ui
tags: [vue3, pinia, bootstrap-vue-next, transformers, typed-confirm, cypress, vitest]

requires:
  - phase: 06-history-account-transformers-dashboard
    provides: "06-07 minimal Transformers.vue list, TransformerEditor and CodeEditor; routes already lazy-import the real pages"
  - phase: 04-store-migration
    provides: "useTransformersStore (fetchItems, createItem, deleteItems) and useDevicesStore.loadDevices"
  - phase: 03-ui-wrappers
    provides: "AppModal, AppCheckbox, AppAlert, showModal/hideModal"
provides:
  - "Transformers.vue at strict parity: AppCheckbox select column, enabled transformer-add with the create modal, role=toolbar bulk delete, row trash, and the typed-confirm delete modal with the device-usage sentence"
  - "transformers-list.spec.js: 11 own Cypress cases for what the shared transformers.spec.js does not pin"
affects: [06-10]

actuals:
  tokens: 9000
  tasks: 2
  commits: 2
plan_head_before: c574cdfffb795cafbb82679248b706b587406c07
plan_head_after: 26333e3a81ac44ba2b8a30c288cae0d5f29fbe52

tech-stack:
  added: []
  patterns:
    - "Typed-confirm destructive dialog on AppModal: submit button type=submit form=<id> in the #footer slot, disabled by a computed over the trimmed input, @hide prevented while the request runs, the typed word and error reset on every open."
    - "Cypress: wait for `#modal.show` (not just be.visible) before typing into a lazy AppModal, and wait for `not.exist` on a closing modal before opening the next; a show() during the hide transition is lost."

key-files:
  created:
    - vue/next/cypress/integration/transformers-list.spec.js
  modified:
    - vue/next/src/pages/Transformers/Transformers.vue

key-decisions:
  - "The page mirrors Enviros.vue's shape (Options API, mapState/mapActions under methods:, AppModal + #footer, showModal/hideModal) because that page is the ported list-with-bulk-select already proven in Phase 5."
  - "Both getters are mapped under methods: because both are state accessors (getItems returns the array), so this.getItems() is correct; only the function-returning getByUtid needs computed (06-07 lesson), and the list does not use it."
  - "The device list is loaded beside the transformers (Promise.allSettled) exactly as the frozen page does, so a failed device load only makes the usage sentence generic and never blocks the list."

patterns-established:
  - "A destructive dialog never auto-confirms: the typed word, not the click, is the gate, and Enter on a non-matching input is a no-op because the submit handler re-checks the computed."

requirements-completed: []
status: complete
---

# Phase 6 Plan 08: Transformers list parity (select, create, bulk toolbar, typed-confirm delete) Summary

**The Transformers list is complete at strict parity: a select column, an enabled create modal that refuses blank and duplicate names inline, a bulk toolbar, and a typed-confirm delete that stays disabled until the input trims to exactly "confirm" and then issues one write. The full shared transformers.spec.js is green.**

## Performance

- Tasks: 2 (auto, auto/tdd)
- Commits: `65ea5ac` (Transformers.vue), `26333e3` (transformers-list.spec.js)
- Files: 1 created, 1 modified, both under `vue/next/`

## Accomplishments

- **Select column and row actions:** `AppCheckbox` per row (`transformer-select`, data-cy lands on the input, as the oracle's `input[data-cy=transformer-select]` expects), the existing Edit plus a Delete `IconButton` (`fa-trash`, switches to a spinner and `Deleting…` while its row is being deleted, and the row's checkbox and Edit are disabled with it).
- **Bulk toolbar:** `role=toolbar` bar with `transformer-bulk-delete`, label `Delete selected (N)`, disabled with nothing selected or while a delete runs; only rendered once loaded with at least one row.
- **Typed-confirm delete (TRANS-04):** one modal for the row trash and the bulk trash. Question (singular or plural), the names list only for more than one target, the `usageSentence()` warning counted from the device list, and the `confirm` input (focused on `@shown`). The submit is `type=submit` in the `#footer` slot, disabled by `!confirmMatches || deleting`; `submitDelete` re-checks the gate, so Enter on a non-matching input is a no-op. `@hide` is prevented while deleting. One confirmation calls `deleteItems(utids)` once; on success the selection is pruned and the list re-applied (or reloaded when the store reports `refreshed: false`); on failure the dialog stays open with an inline error.
- **Create modal:** `transformer-add` enabled; `create-transformer-modal` with `transformer-create-input` and `transformer-create-feedback`; `@ok` calls `preventDefault()`; a blank name shows `Enter a transformer name.`, a duplicate (trimmed) shows `A transformer with this name already exists.`, both with no request; a valid name calls `createItem(name)` once and closes; a failed write keeps the typed name and shows `Could not create the transformer. Try again.`.
- **Alerts:** dismissible danger alert for action errors, non-dismissible `transformers-load-error` that also removes the table, toolbar and rows.
- No new styles were needed: `_settings-pages.scss` already carries `.bulk-toolbar`, `.dialog-*`, `.typed-confirm__*` and `.transformer-name`.

## Verification

- `bash scripts/run-oracle.sh --spec '../cypress/integration/transformers.spec.js'` (the full frozen shared spec): 2 passing (delete several after typing confirm, dismiss sends nothing), zero `[Vue warn]` (fail-on-warn hook), zero `securitypolicyviolation` (the e2e.js afterEach).
- `bash scripts/run-oracle.sh --spec 'cypress/integration/transformers-list.spec.js'`: 11 passing. Final combined run of both specs: 13 passing, 0 failing.
- `npx vitest run`: 286 passing across 18 files (unchanged from 06-07; no new failures).
- `NODE_ENV=production yarn build`: green.
- The first Cypress case takes ~35-45 s on a cold Vite (CM6 pre-bundle through the router); later cases run in 2-6 s.

### Cypress coverage (transformers-list.spec.js)

| Case | What it pins |
| --- | --- |
| gate | Delete disabled for `conf`, `confirmx`, `Confirm`, `CONFIRM`, `con firm`, `delete`; Enter on a non-matching input sends nothing; `  confirm  ` enables; exactly one POST holding only the kept transformer; selection pruned afterwards |
| dismiss | Esc, a backdrop click and Keep each send nothing; the typed word is gone and Delete disabled again on reopen; the selection survives a dismissed delete |
| single row | row trash shows the singular question, no names list, singular usage and button copy, writes `utid-2, utid-3` once |
| failed write | the dialog stays open with `Could not delete the transformer. Try again.`, one request, three rows remain |
| create blank / duplicate | inline feedback, dialog stays open, zero POSTs (blank, whitespace-only, and ` battery ` trimmed duplicate) |
| create valid | one POST: the three existing transformers byte-for-byte plus the new alias with a non-empty utid and body; dialog closes; four rows |
| create failed | inline error, the typed name is kept, three rows |
| load error | a 500 on GET /profile shows the non-dismissible alert (no close button), no table, no rows, no bulk toolbar, no POST |
| empty | a profile with no transformers shows the hint and no toolbar |
| hostile names | markup and a `</td><script>` name render as inert text in the row, the names list and the question; no `img`/`b`/`script` element appears; `window.__pwned` stays undefined |

### Mutation sanity

- Typed-confirm gate removed (`:disabled="!confirmMatches || deleting"` replaced by `:disabled="deleting"`, restored from a saved copy; `git diff` on the file empty afterwards): both shared TRANS-04 cases go RED (2 failing, "expected button to be disabled"). This is the T-06-13 invariant.
- Duplicate guard removed (`if (this.items.some(...))` replaced by `if (false)`, restored; diff empty): the local case `Should refuse a duplicate name (trimmed) inline and send no request` goes RED (1 failing).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Test races on the AppModal open and close transitions (spec only)**
- **Found during:** Task 2 (first runs of the new spec)
- **Issue:** typing into the create modal as soon as it was `be.visible` lost the text in one run (the input read empty, so the blank-name feedback showed), and in the hostile-names case a second row trash was clicked while the first delete modal was still hiding, so the new `show()` was lost.
- **Fix:** the create group now waits for `#create-transformer-modal.show` and a visible input before typing, and the hostile case waits for `#transformer-delete-modal` to be gone before the next open. Spec-only; the page is unchanged. After the fix the create group ran 4/4 in isolation and the whole spec ran clean in the final sequential runs. One run in an earlier 3-iteration loop failed once on the valid-create case while a second Cypress loop from my own earlier command was still running on the same machine; I attribute that to the overlap (CPU contention), not to the page, and it did not recur in the 4 isolated runs or the final two full runs.
- **Files modified:** vue/next/cypress/integration/transformers-list.spec.js
- **Commit:** 26333e3

### Plan notes

- The plan's `CYPRESS_grep=` scoping does not narrow under Cypress 16; the shared oracle was run whole (it is only 2 cases) and `--expose grep=` was used for the mutation run, as in 06-07.
- The plan's `<verify>` also lists `yarn test:unit`; the equivalent `npx vitest run` was run (286 passing) and `yarn build` for the production bundle.

## Known Stubs

None. The 06-07 stub (`transformer-add` disabled) is resolved: the button is enabled and opens the real create modal.

## Threat Flags

None. No new network surface or storage: the page only calls the existing store actions (`createItem`, `deleteItems`, `fetchItems`, `loadDevices`). T-06-13 is mitigated and proven by both the frozen TRANS-04 cases and the gate case in the local spec, with the mutation above showing the gate is what holds. Names are rendered with `{{ }}` only (no `v-html`), proven by the hostile-names case. T-06-SC: no packages installed.

## Self-Check: PASSED

- FOUND: vue/next/src/pages/Transformers/Transformers.vue, vue/next/cypress/integration/transformers-list.spec.js
- FOUND commits: 65ea5ac, 26333e3 (both ancestors of HEAD); `git rev-list --count` from the recorded base is 2
- ROADMAP.md, REQUIREMENTS.md (left Pending), router.js, TransformerEditor.vue, CodeEditor.vue, package.json, pins.cjs, vite.config.js, vue/src, .planning/state.json and last_session.md untouched by this plan.
