---
phase: 05-fleet-management-views
plan: 10
subsystem: ui
tags: [vue3, options-api, pinia, bootstrap-vue-next, cypress, event-drift, device-detail, amcharts, confirm-on-leave]

requires:
  - phase: 05-fleet-management-views
    provides: "DeviceMap (05-08), openBuildLog opener and shared BuildLogDialog host (05-09), AppAlert/AppModal/AppCheckbox/AppCheckboxGroup, confirm()/confirmLeave(), showModal/hideModal, utils/time.js, utils/deviceSymbols.js, the lazy /app/device/:udid route and stub (05-01..05-03)"
  - phase: 04-pinia-stores-ported-logic-tests
    provides: "useDevicesStore, useBuildlogStore, useTransformersStore, useRepositoriesStore, useApikeysStore, useChannelsStore, unit-tested"
provides:
  - "Device Detail (DEV-02) at Vue 2 parity: overview, network + DeviceMap host, settings, linked repository, enviros editor, transformer assignment with confirm-on-leave, Build History (DEV-03) and the transfer / Create & Assign modals"
  - "device-detail-leave.spec.js: own 14-test Vue 3 spec for what the shared device-detail.spec.js does not pin"
affects: [phase-06-dashboard-history-admin]

actuals:
  tokens: 15900
  tasks: 3
  commits: 3
plan_head_before: 50b4df1ef61f7b7c3cece98c11f517093109c8dd
plan_head_after: 1157848b360c61f8bd3a9c51b8e7227c3cbc68b9

tech-stack:
  added: []
  patterns:
    - "Every bootstrap-vue-next select reads the VALUE from @update:model-value (null API key stays null); switch and checkbox groups go through AppCheckbox / AppCheckboxGroup, whose @change carries the value or array"
    - "beforeRouteLeave as an async guard returning the confirmLeave() boolean (vue-router 4), with a leavePrompting flag"
    - "Route-param watcher keyed on params.udid and gated on a truthy value, so leaving the page (params become empty) does not trigger a reload"
    - "Host-owned map hook: the page renders [data-cy=device-map] around <device-map :pins> only when devicePins() yields a pin"

key-files:
  created:
    - vue/next/cypress/integration/device-detail-leave.spec.js
  modified:
    - vue/next/src/pages/Devices/DeviceDetail.vue

key-decisions:
  - "Oracle: the frozen shared device-detail.spec.js (14 tests) and the Device Detail cases of device-map.spec.js run unmodified through run-oracle.sh; what they do not pin lives in the own device-detail-leave.spec.js (picked up by the existing cypress/integration/**/*.spec.js glob). No .cjs, CI or frozen-tree edit."
  - "Param watcher is on $route.params.udid and only reloads for a truthy udid. The Devices.vue pattern (watch the whole params object) would fire a load with udid undefined on every leave of this page, because the params become empty before the component unmounts."
  - "Build History calls openBuildLog(build) through a viewBuildLog method; no BuildLogDialog is mounted here (the frozen page-local dialog is replaced by the single shared one, as 05-09 did for the list)."
  - "Frozen b-alert sites became AppAlert with v-if (the card-local transformer alerts included); frozen text-monospace became font-monospace, mr-/ml-/sr-only became me-/ms-/visually-hidden (Phase 3 allowlist, values unchanged)."

patterns-established:
  - "Mutation sanity on null API key, confirm-on-leave, View opener and map host (see below)."

requirements-completed: []
status: complete
duration: 80min
completed: 2026-12-12
---

# Phase 5 Plan 10: Device Detail Summary

**Device Detail (DEV-02) at strict Vue 2 parity on the Vue 3 stack: every setting emits exactly one PUT through the handler's value argument, the transformer assignment guards route leaves with confirmLeave ("Keep editing" focused), Build History opens the one shared build-log dialog (DEV-03), and the amCharts DeviceMap is hosted only for a usable location.**

## Performance

- **Tasks:** 3 of 3 (1 tracer, 2 auto)
- **Commits:** 3 task commits (hooks ran on all; no `--no-verify`)
- **Files:** 1 created, 1 modified, both under `vue/next/**`

## Accomplishments

- **Frame and states.** Breadcrumb Devices -> alias, `Device - <alias>` title, `.device-detail-content` (1140px), dismissible danger/success alerts, three render states (page, `Loading device...` spinner, `Device not found.` with Back to Devices). Load is `Promise.allSettled` over devices, build log, transformers, repositories, API keys and channels; a partial failure sets `Some device details could not be loaded. Refresh to retry.` and keeps the on-screen device (WR-05). `loadDevice` never overwrites an unsaved alias, description, tags or transformer draft (CR-01).
- **Overview, network, map.** Device Info (Last seen through `fromNow`, never 0; MQTT channel with copy; transformer-error alert), Network (RSSI via `formatRssi`, SNR only when present). The page owns `[data-cy=device-map]` and renders `<device-map :pins="mapPins" :height="220">` only when `devicePins([device])` yields a pin; legacy 0/0 or junk shows no map block at all. No API key or tile origin was added (amCharts geodata is bundled).
- **Actions.** Build Firmware (one POST per click, spinner, status text, focus restored), confirmed Revoke (explicit OK only), Transfer modal (`transfer-modal`, `@ok` with `preventDefault`), Environment (opens and focuses the editor).
- **Settings, one PUT each.** API key / source / category / timezone selects use `@update:model-value` and read the value (`— No API key —` stays `null`); Auto Update is an `AppCheckbox` switch (boolean), mesh and transformer groups are `AppCheckboxGroup` (array); single-write guards (`settingsSaving`, `sourceSaving`, `meshSaving`, `autoUpdateSaving`) and a refused write restores the stored values. Icon picker (73 `role=option` tiles) saves on choose; tags (`b-form-tags`, `#device-tags`, separator `,`, remove-on-delete) save only from `tags-save`, enabled when the cleaned set differs. The five `b-input-group-append` sites became direct `b-input-group` children.
- **Linked repository, enviros editor.** http(s)-only href for the repository URL; the env editor loads stored values through POST /device, validates with `parseEnvironmentJSON`, needs a second click to clear everything, and a failed read shows `Could not load the stored environment.` without opening the editor.
- **Transformers and leave guard.** `transformersDirty` (order-insensitive), `Save Transformers` enabled only when dirty, card-local success/danger alerts, Create & Assign modal with the exact in-modal copy (blank name, duplicate name, assignment-failed) assigning from the STORED list so an unsaved draft is not written as a side effect. `beforeRouteLeave` returns `true` when clean, `false` while a prompt is open, else `await confirmLeave()` (title `Unsaved Changes`, OK `Leave without saving`, cancel `Keep editing` focused). The 60 s clock interval is cleared in `beforeUnmount`.
- **Build History (DEV-03).** `View` (`build-open-log`, `aria-label="View build log <id>"`) calls `openBuildLog(build)` from `@/ui/buildLogDialog.js` only when `hasBuildLog(build)`; otherwise `—` with `build-no-log`. No `card-device-logs`, no inline log text, no second dialog.

## Task Commits

1. **Task 1 (tracer): frame, metadata, network, host-owned DeviceMap, three states** - `6255d14` (feat)
2. **Task 2: settings, one PUT per value-argument choice** - `539adb1` (feat)
3. **Task 3: transformers, confirm-on-leave, Build History, env editor, own spec** - `1157848` (feat)

## Verification

All run from `vue/next` unless noted.

- Task 3 gate (`run-oracle.sh --spec 'cypress/integration/device-detail-leave.spec.js,../cypress/integration/device-detail.spec.js,../cypress/integration/device-map.spec.js,../cypress/integration/deep-link.spec.js'`): `device-detail-leave.spec.js` 13/13 (14/14 after the Create & Assign success case was added and re-run alone), shared `device-detail.spec.js` **14/14** (was 5 of 14 against the stub at Task 1), `device-map.spec.js` 2/4, `deep-link.spec.js` 3/8. The 7 failures are all Phase 6 pages (see "Full shared-spec gate" below).
- Both Device Detail cases of `device-map.spec.js` pass: `-67 dBm` plus a one-pin map for a usable location, and `—` plus no map for legacy 0/0.
- Zero `[Vue warn]` (the shared support hook fails a test on one) and zero `securitypolicyviolation` (recorded in the own spec on the detail page, build-log dialog and clean leave).
- `yarn test:unit`: 15 vitest files, 219 tests, plus all node gates green. `NODE_ENV=production yarn build`: green. `yarn test:contract`: green (0 source-contract violations, dist-contract OK, CSP enforced policy PASS).
- `node vue/scripts/check-vue2-constructs.cjs`: 0 constructs.
- `build-log-search` is not referenced by any file of this plan.

### Mutation sanity

Four mutations applied together, the own spec and `device-map.spec.js` run, then restored with `git checkout -- DeviceDetail.vue` (tree verified clean afterwards):

- Null API key sent as `''` (`value || ''`): 1 failing (the null PUT body). Caught.
- `beforeRouteLeave` always returns true: 3 failing (dirty leave asks first / Leave without saving / breadcrumb guard). Caught.
- `viewBuildLog` made a no-op: 1 failing (single shared dialog opens from View). Caught.
- `mapPins` always empty: 1 more failing (`Device Detail shows "<n> dBm" and a one-pin map`). Caught.
- NOT caught, by design: removing only the page's `leavePrompting` flag. `confirm()` already resolves a second call false at once while its dialog is open (05-03), so the flag is a second line of defence with the same observable outcome; the own spec still asserts one dialog for two same-tick leaves.

## Full shared-spec gate (for the phase)

The plan's success criterion says the 7-spec Phase-5 CI step "can now go green". It cannot yet, and the cause is outside Phase 5:

- Green on Vue 3 now: `repositories`, `rsakeys`, `enviros`, `devices` (earlier plans), and now `device-detail.spec.js` (14/14).
- Still red, all because the page under test is a Phase 6 `PagePlaceholder` in `vue/next/src/router.js` (`dashboard`, `history/*`, `admin/users`): `device-map.spec.js` 2 Dashboard cases (`[data-cy=dashboard-device-map]`, no `/device` request from the placeholder), and `deep-link.spec.js` 5 cases (History `audit-row`, dashboard redirect, admin users x3). The Device Detail deep-link case passes.
- So the `Run the shared Phase-5 oracle specs on Vue 3` step stays intentionally red until Phase 6 lands the Dashboard, History and Admin Users pages. Every Phase-5 surface in it is green; the orchestrator should either accept that, or (outside this plan) narrow the step's spec list or wait for Phase 6. Nothing here needed a CI edit, so none was made.

## Deviations from Plan

### Auto-fixed Issues

None needed beyond the plan; no Rule 1-3 fixes were required.

### Plan-shape notes (not rule deviations)

- `CYPRESS_grep='...'` in the plan's Task 1 and Task 2 `<verify>` commands does not narrow the run under Cypress 16 (same finding as 05-09); the whole shared spec ran. The grepped cases passed in those runs, so the intent was met. Task 1's full-spec run correctly showed the settings/transformer/build-history cases still red until Tasks 2-3.
- Per the plan's own note, Task 1 and Task 2 ran the shared specs as subsets; the full device-detail/device-map/deep-link run is the Task 3 gate above.
- Frozen `confirmDialog(this, ...)` became `confirm(...)`, `$bvModal.show/hide` became `showModal/hideModal`, `mapGetters` reads moved to `mapState` inside `methods:`, `beforeDestroy` became `beforeUnmount`, `Vue.set`-style writes are plain assignments (UI-SPEC "Calls and helpers").
- Pre-existing, out of scope (not fixed): on a cold Vite dependency cache the dev server optimizes `bootstrap-vue-next/components/BFormTags` the first time Device Detail loads and reloads the page ("optimized dependencies changed. reloading"). In the first oracle run this cost one retry-timeout of the very first shared test (hash did not move to `#/app/device/udid-z`); it passed on every later run with the cache warm. A cold CI run could hit the same flake once. The fix would be an `optimizeDeps.include` entry in `vue/next/vite.config.js`, which is outside this plan's file list and was left alone (logged here for the orchestrator).

## Issues Encountered

- Failure screenshots from the intentionally red runs were removed; `vue/next/cypress/screenshots/` is gitignored and now absent.
- A commit with a body line over 100 characters is rejected by commitlint; bodies were rewrapped. Hooks were never bypassed.

## Known Stubs

None. No hardcoded empty value flows to the UI without a data source; `buildHistory`, `mapPins`, the option lists and the env draft are all fed from the stores or the device.

## Threat Flags

None. No new endpoint, auth path or file access. T-05-15 (event-drift) is mitigated and covered by the null-API-key, auto-update, category/tags/timezone and refused-write specs; T-05-16 by text-only interpolation (no `v-html`), env values shown only in the editor the user opened, and confirm-on-leave.

## Self-Check: PASSED

- `vue/next/src/pages/Devices/DeviceDetail.vue`: FOUND
- `vue/next/cypress/integration/device-detail-leave.spec.js`: FOUND
- Commits `6255d14`, `539adb1`, `1157848`: FOUND in history (`git rev-list --count 50b4df1..HEAD` was 3 before this summary).
