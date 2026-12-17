---
phase: 05-fleet-management-views
plan: 09
subsystem: ui
tags: [vue3, options-api, pinia, bootstrap-vue-next, cypress, event-drift, devices, build-log, d-05]

requires:
  - phase: 05-fleet-management-views
    provides: "AppAlert/AppModal/AppCheckbox wrappers, confirm(), showModal/hideModal, IconButton, PlatformBullet, utils/time.js, utils/deviceSymbols.js, global CSP gate, lazy /app/devices route and stub (05-01, 05-02, 05-03)"
  - phase: 04-pinia-stores-ported-logic-tests
    provides: "useDevicesStore (fetchItems, revokeDevices, transferDevices, pushConfiguration, buildFirmware), useEnvirosStore, useBuildlogStore, unit-tested"
  - phase: 03-shell-and-ui-primitives
    provides: "BuildLogDialog (with its search body) hosted once by Notifications.vue (03-09)"
provides:
  - "Devices list (DEV-01) at Vue 2 parity: platform pills, sort, search, list/grid toggle, D-05 row actions (Build, Log, View, Revoke), grid card with no Revoke, bulk Revoke/Transfer/Push Config with no bulk Build, confirm-guarded revoke with selection prune, dayjs Last Seen"
  - "ui/buildLogDialog.js: openBuildLog(build), the one way a page opens the single shared BuildLogDialog (DEV-03); reused by 05-10 for Build History"
  - "devices-parity.spec.js: own 36-test Vue 3 spec for what the shared devices.spec.js does not pin"
affects: [05-10-device-detail]

actuals:
  tokens: 15200
  tasks: 3
  commits: 3
plan_head_before: cc84c3f7b89800e9bbac489681b36db9daf98f8e
plan_head_after: 5c0a1ca714da1c208c370684fa33839f15bc3fb7

tech-stack:
  added: []
  patterns:
    - "Shared opener module: a reactive { seq, build } request in a plain module; the single hosted dialog watches seq. Pages never mount their own copy."
    - "bootstrap-vue-next tooltip directive registered locally with .lazy plus an unmountLazy option object, so a blurred tooltip leaves no .tooltip-inner in the DOM"
    - "Device-sent values pass through asText() before reaching a typed prop (PlatformBullet) so junk types cannot raise a [Vue warn]"

key-files:
  created:
    - vue/next/src/ui/buildLogDialog.js
    - vue/next/cypress/integration/devices-parity.spec.js
  modified:
    - vue/next/src/pages/Devices/Devices.vue
    - vue/next/src/components/Notifications/Notifications.vue

key-decisions:
  - "Oracle: the frozen shared vue/cypress/integration/devices.spec.js (12 tests, DEVI-01..09 and D-14) runs unmodified through run-oracle.sh and is already in the CI shared-spec list; everything it does not pin lives in the own devices-parity.spec.js, which the CI glob cypress/integration/**/*.spec.js already covers. No .cjs, CI or frozen-tree edit. build-log-search.spec.js is not referenced anywhere."
  - "Build-log opener: followed the plan (shared openBuildLog() + the dialog Notifications.vue already hosts) rather than the frozen page-local <BuildLogDialog ref>, because the frozen parity check asserts exactly one dialog per page and 05-10 depends on this module. Notifications.vue got a 10-line watcher; its dialog, store and search body are untouched."
  - "Selection checkboxes stay the raw .abc-checkbox inputs the UI-SPEC names for Devices (handlers take the udid, never an Event); the modal checkboxes use AppCheckbox."
  - "Tooltips use v-b-tooltip.hover.focus.lazy with an { unmountLazy: true } option object. Bare bootstrap-vue-next tooltips stay mounted (display:none) after hide, which fails the shared D-14 assertion that no .tooltip-inner exists after a blur."

patterns-established:
  - "Mutation sanity on the confirm result, double-click guard, card Revoke, newest-build rule, dialog host wiring, selection clear and prune watcher (see below)."

requirements-completed: []
status: complete
duration: 95min
completed: 2026-12-12
---

# Phase 5 Plan 09: Devices List Summary

**Devices list (DEV-01) ported at strict Vue 2 parity with the D-05 action contract (row Build, Log, View, Revoke in that order; no Revoke on the grid card; bulk Revoke, Transfer and Push Config with no bulk Build; platform pills, not a category dropdown; no device-count column), every destructive action behind an explicit `confirm()`, and the Log actions opening the one shared build-log dialog through a new reusable `openBuildLog()` opener.**

## Performance

- **Tasks:** 3 of 3 (1 tracer, 2 auto)
- **Commits:** 3 task commits
- **Files:** 2 created, 2 modified, all under `vue/next/**`

## Accomplishments

- `Devices.vue`: Options API; `mapState`/`mapActions` from `pinia` inside `methods:` (the enviros list `fetchItems` renamed `fetchEnviros`); plain `table.table.table-striped[data-cy=devices-table]`; pills (`:pressed` + a no-op `@update:pressed`, click sets the filter), the sort select reads the handler argument through `@update:model-value`, list/grid toggles carry `aria-label`, `title` and `aria-pressed`. Every `data-cy`, id, label, glyph and message copied from the frozen page.
- D-05: row actions `row-build`, `row-log`, `row-detail`, `row-revoke` (Log `fa-file-text-o`, View `fa-eye`, Revoke `fa-trash`/danger); card `card-build`, `card-log`, `card-detail` only. Build is disabled with a reason ("Building…", "Not supported", "No source"), Log with "No build yet". No "View log", no Edit pencil, no count column.
- Revoke (T-05-13): bulk and row go through `confirm()` titled "Confirm Revoke" (OK danger "Revoke"); Esc, the header X, the backdrop and Cancel resolve false and send nothing; a `revoking` flag plus the dialog's own re-entrancy guard keep it to one dialog and one request. Success clears (bulk) or trims (row) the selection and reloads; the `platformFilter`, `filteredItems` and `activePlatform` watchers prune it on every filter, search or reload. Failure copy: "Failed to revoke devices." / "Failed to revoke device.".
- Transfer and Push Config on `AppModal` (`#footer` slot with `ok`/`cancel`), `@ok` calling `preventDefault()` until the request settles; bodies are `{ udids, to, mig_sources, mig_apikeys }` and `{ udids, enviros, reset_devices }`; blank email is a no-op; in-flight flags stop a double submit.
- Build: one POST per device at a time (`buildingUdids`), refusal text or "Build failed.".
- Last Seen is `fromNow(device.lastupdate)` (dayjs, `—` for nothing usable, never 0); device symbols come from `DEVICE_SYMBOLS` (`import.meta.glob`), index clamped to 1..73; alias, firmware, mac and status go through `asText()`/`cleanStatus()`, text interpolation only.
- Load: `Promise.all(fetchItems, fetchEnviros, fetchBuildLog)` with the build-list failure swallowed; a network failure shows "Could not load devices. Refresh to retry." and the next good load clears it; an undefined store list is tolerated.
- Build-log opener (DEV-03): `ui/buildLogDialog.js` exports `openBuildLog({ build_id })`, which records `{ seq, build }` in a shared reactive object only when the shared `hasBuildLog` predicate accepts the build. `Notifications.vue` (which already hosts the one `BuildLogDialog`) watches `seq` and calls the dialog's existing `open()`. The Log action resolves the newest build for the udid from the build list (failed builds included) and falls back to `last_build_id`.

## Task Commits

1. **Task 1 (tracer): Devices list, D-05 row/card actions, shared opener** - `1fe4459` (feat)
2. **Task 2: row/bulk Revoke, Transfer, Push Config, devices-parity spec** - `88c8ab3` (feat)
3. **Task 3: build-log opener proof (row-log, card-log, one dialog)** - `5c0a1ca` (feat)

## Verification

- `bash scripts/run-oracle.sh --spec 'cypress/integration/devices-parity.spec.js,../cypress/integration/devices.spec.js' --config video=false` (plan's task-2 gate): 29 + 12 passing at the Task 2 commit; the final `devices-parity.spec.js` alone: 36 passing. Zero `[Vue warn]` (the shared support fails any), zero `securitypolicyviolation` (the 05-01 afterEach gate).
- `npx vitest run` in `vue/next`: 15 files, 219 tests green; `node scripts/check-vue2-constructs.cjs`: 0 constructs; `vite build`: exit 0.
- Regression of the Notifications edit: `header.spec.js` 8/8 and `shell.spec.js` 8/8 pass.

### Mutation sanity

Each mutation applied, the targeted spec test(s) run, then restored with `git checkout -- <file>` (tree verified clean of source changes after each):

- Confirm result ignored in bulk revoke (always send): 1 failing (cancel/Esc/X/backdrop sends nothing). Caught.
- Build guard removed (`buildingUdids.push` dropped): 1 failing (single POST on a double click). Caught.
- Revoke added to the grid card: 1 failing (card has no Revoke). Caught.
- Newest-build rule swapped to `last_build_id` first: 1 failing (newest listed build, failed included). Caught.
- Notifications watcher no longer opens the dialog: 1 failing (row Log opens the one dialog). Caught.
- Bulk revoke no longer clears the selection: 1 failing (selection cleared after a confirmed revoke). Caught.
- `filteredItems` prune watcher disabled: 1 failing (prune on pill, search, reload). Caught.
- Page-level `revoking` re-entrancy guard removed: 0 failing. NOT caught, by design: `confirm()` already resolves a second call false while one dialog is open, so the flag is a second line of defence the DOM cannot distinguish.

## Phase 5 / Phase 6 build-log boundary (for 05-10 and Phase 6)

- What 05-09 stopped at: the OPENER only. `openBuildLog()` opens the dialog hosted in `Notifications.vue`; the dialog, its store call (`fetchBuildDetail`) and its search body were ported in 03-09 and are untouched here. No search behaviour is implemented, tested or referenced by this plan: `build-log-search.spec.js` is not in any command, spec list or CI edit of this plan, and `devices-parity.spec.js` asserts only the title ("Build Log — <build_id>"), the log text, the single dialog and the dialog's own error line.
- 05-10: call `openBuildLog(build)` from `@/ui/buildLogDialog.js` (it ignores a build without a non-empty string `build_id`, so it is safe to call from Build History's `hasBuildLog` guard). Do not add a `<BuildLogDialog>` to the page. Phase 6: History's Build Log tab can use the same opener; the shared `build-log-search.spec.js` still needs the Phase 6 `/app/history` page.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Tooltips stayed in the DOM after a blur**
- **Found during:** Task 1 (shared D-14 case "API-key marker by keyboard")
- **Issue:** bootstrap-vue-next's `v-b-tooltip` renders every tooltip up front and keeps a hidden `.tooltip-inner` after hide; the shared oracle asserts none exists after a blur.
- **Fix:** `v-b-tooltip.hover.focus.lazy="tooltipOptions"` with a frozen `{ unmountLazy: true }`, directive registered locally (`directives: { BTooltip: vBTooltip }`). The tip text still comes from the `title` attribute.
- **Files modified:** `vue/next/src/pages/Devices/Devices.vue`
- **Commit:** `1fe4459`

**2. [Rule 1 - Bug] Junk device platform raised a [Vue warn]**
- **Found during:** Task 2 (hostile-string spec)
- **Issue:** `PlatformBullet`'s `platform` prop is a String; a device sending an object triggered an invalid-prop warning (the warning hook itself then threw on a hostile `toString`). The frozen Vue 2 page had the same latent warning.
- **Fix:** pass `asText(device.platform)`; `platformInfo` already maps '' to unknown, so rendering is identical for every valid value.
- **Files modified:** `vue/next/src/pages/Devices/Devices.vue`
- **Commit:** `88c8ab3`

### Plan-shape notes (not rule deviations)

- The plan's files list includes `Notifications.vue` and `ui/buildLogDialog.js`; the orchestrator's generic "no shared components" constraint was read as excluding wrappers and other pages, so the plan-listed 10-line watcher in `Notifications.vue` was made. Its dialog markup, store use and search body are unchanged.
- The opener module and the `Notifications.vue` watcher were committed with Task 1 (the tracer) rather than Task 3, so that the Task 1 commit builds (its Log action calls the opener). Task 3 then only adds the spec proof.
- The plan's `CYPRESS_grep=... run-oracle.sh` filter does not narrow the run under Cypress 16 (the whole shared spec ran, 5 destructive cases failing until Task 2 was in); the working filter is `--expose grep=<title>`, used for the mutation runs.
- The plan names `buildPending` for the Build guard; the frozen page's per-udid `buildingUdids` list was kept (strict parity) and gives the same one-POST guarantee.
- Pre-existing, out of scope: the shared `dashboard.spec.js` and `device-detail.spec.js` fail against the stub pages (Phase 6 and 05-10 respectively); they are not in this plan's gates.

## Issues Encountered

- Cypress `.type('{esc}')` on the confirm dialog's root first clicks it, which is a backdrop click and closes it; the Esc cases now type into the focused OK button (the real keyboard path), and the backdrop case is a separate explicit click.
- Failure screenshots from failing and mutation runs were removed; `vue/next/cypress/screenshots/` is gitignored and holds nothing from this plan.
- Commit hooks ran on all three commits (no `--no-verify`).

## Known Stubs

None.

## Threat Flags

None. T-05-13 mitigated and tested (explicit confirm only, selection pruned, one Build POST); T-05-14 mitigated and tested (hostile alias, firmware, status, icon, platform and build id render as inert text; symbol index clamped; the build id is URL-encoded by the store); T-05-SC: no package installs.

## Self-Check: PASSED

- FOUND: vue/next/src/pages/Devices/Devices.vue
- FOUND: vue/next/src/ui/buildLogDialog.js
- FOUND: vue/next/src/components/Notifications/Notifications.vue
- FOUND: vue/next/cypress/integration/devices-parity.spec.js
- FOUND commits: 1fe4459, 88c8ab3, 5c0a1ca
