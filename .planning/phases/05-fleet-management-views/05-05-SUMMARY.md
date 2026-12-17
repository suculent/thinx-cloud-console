---
phase: 05-fleet-management-views
plan: 05
subsystem: ui
tags: [vue3, options-api, pinia, bootstrap-vue-next, cypress, event-drift, platform-bullet]

requires:
  - phase: 05-fleet-management-views
    provides: "List, PlatformBullet, AppAlert/AppModal/AppCheckbox wrappers, showModal/hideModal, global CSP gate, lazy /app/repositories route and stub (05-01, 05-02)"
  - phase: 04-pinia-stores-ported-logic-tests
    provides: "useRepositoriesStore (fetchItems, createItem, deleteItems), unit-tested"
provides:
  - "Repositories page (MGMT-02) at Vue 2 parity: list with PlatformBullet column, create with auto-alias and duplicate detection, delete"
  - "repositories-create.spec.js: own 11-test Vue 3 spec for the create/delete paths the shared oracle does not cover"
affects: []

actuals:
  tokens: 6500
  tasks: 2
  commits: 2
plan_head_before: b37fa3c1515ac179e11fa35dee49a3dd03b69d25
plan_head_after: b7c558a450d25b6807d2e3817a6a48e229e259b3

tech-stack:
  added: []
  patterns:
    - "Event-drift handler: @update:model-value=\"autoAlias\" reads the handler argument (String(value)), never this.form.url"
    - "blankForm() factory used for both data() and the post-create reset"

key-files:
  created:
    - vue/next/cypress/integration/repositories-create.spec.js
  modified:
    - vue/next/src/pages/Repositories/Repositories.vue

key-decisions:
  - "Oracle: the frozen shared vue/cypress/integration/repositories.spec.js (list, platform bullets, load error) is run unmodified via run-oracle.sh; it has no create path, so the create/alias/duplicate/delete cases live in an own spec."
  - "No device-count column: columns are exactly the store's getHeaders() (alias, branch, platform). The UI-SPEC row that says the count column must appear is contradicted by the frozen store (REPO-05 deferred) and by the plan; parity follows the code."
  - "Vue 2 parity quirk kept: the alias regex runs on the untrimmed URL, so a URL typed with trailing blanks yields an alias containing them (the payload then trims it). The create spec types only a leading blank for that reason."

patterns-established:
  - "Mutation sanity for event-drift: swapping @update:model-value back to the Vue 2 @input turns 5 of 11 tests red."

requirements-completed: []
status: complete
duration: 25min
completed: 2026-12-12
---

# Phase 5 Plan 05: Repositories Summary

**Repositories (MGMT-02) ported at strict Vue 2 parity: List with a PlatformBullet platform column, a create dialog whose auto-alias reads the `@update:model-value` argument, duplicate-alias refusal and the exact payload, backed by an own 11-test Cypress spec next to the unmodified shared oracle.**

## Performance

- **Tasks:** 2 of 2 (1 tracer, 1 tdd)
- **Commits:** 2 task commits
- **Files:** 1 modified, 1 created, all under `vue/next/**`

## Accomplishments

- `Repositories.vue`: Options API; `mapState`/`mapActions` from `pinia` in `methods:`; `List data-cy=repos-table` with `#cell(platform)` rendering `PlatformBullet`; `AppAlert` for `repositories-error` (dismissible) and `repositories-load-error`; `AppModal id="create-repo-modal" size="lg"` with an in-modal alert mirroring `error`, `AppCheckbox` for the private flag; delete maps selected ids to `source_ids`. Every id and `data-cy` copied verbatim; `.ml-2` became `.ms-2`. Store reads tolerate an undefined list (`|| []`).
- Create: blank trimmed url/alias is a no-op; a trimmed alias equal to an existing one sets `A repository with this alias already exists.` and sends nothing; payload is `{url, alias, branch (blank -> origin/master), is_private}` plus `circleToken`/`secret` only when non-blank after trim; success resets the form, hides the modal and reloads; failure shows `Failed to add repository.` and keeps the modal and values.
- `repositories-create.spec.js` (11 tests): frame and columns with no device column, alias derived on every URL change (including overwrite while the URL matches), full payload plus form reset, blank branch default and omitted blank tokens, duplicate alias no-send, blank url/alias no-send, refused create, delete by `source_ids` with list refresh, delete failure with selection reset, hostile alias/url/platform as inert text (T-05-08, platform maps to the fixed `unknown` bullet), network load error. Each asserts zero `@unstubbed`; the global CSP gate and `[Vue warn]` guard from 05-01 apply.

## Task Commits

1. **Task 1 (tracer): list + PlatformBullet column** - `74163db` (feat)
2. **Task 2: create flow, auto-alias, duplicate detection + own spec** - `b7c558a` (feat)

## Verification

- `bash scripts/run-oracle.sh --spec 'cypress/integration/repositories-create.spec.js,../cypress/integration/repositories.spec.js'`: 11 + 2 passing.
- `yarn test:unit` in `vue/next`: green (vitest 15 files, 219 tests); `node scripts/check-vue2-constructs.cjs`: 0 constructs; `yarn build` (vite): green.

### Mutation sanity (requested by the plan)

- `@update:model-value="autoAlias"` -> Vue 2 `@input="autoAlias"`: 5 of 11 tests fail (alias never derived; in bootstrap-vue-next 1.2.4 `@input` lands as a native DOM listener and receives an Event). Restored.
- `autoAlias` reading `this.form.url` instead of the argument: **all 11 still pass.** In this version the `v-model` write runs before the extra listener, so the form value is not stale here. The test therefore cannot distinguish the two, and the argument-reading code stays as the order-independent contract the plan and UI-SPEC specify. Recorded honestly: the drift that is observable and guarded is the `@input` one.

## Deviations from Plan

None - plan executed as written. Notes: the plan's `<fails_when>` clause "alias derived from stale form state" is not mechanically testable on bootstrap-vue-next 1.2.4 (see above). The UI-SPEC "Device count" row conflicts with the plan and store and was not followed (see key-decisions).

## Issues Encountered

- The first spec run failed twice for test-side reasons, fixed in the spec only: the table header text is lowercase in the DOM (`alias`, `branch`, `platform`), and the Vue 2 alias regex keeps trailing blanks of an untrimmed URL (kept for parity).
- A failed run left untracked failure screenshots in `vue/next/cypress/screenshots/`; the cleanup command was denied by the permission system, so the directory was left in place and not committed.

## Known Stubs

None.

## Threat Flags

None. T-05-08 mitigated and tested: PlatformBullet maps unknown/hostile platform to `unknown`, all cells are text interpolation, no `v-html`.

## Self-Check: PASSED

- FOUND: vue/next/src/pages/Repositories/Repositories.vue
- FOUND: vue/next/cypress/integration/repositories-create.spec.js
- FOUND commits: 74163db, b7c558a
