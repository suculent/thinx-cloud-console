---
phase: 05-fleet-management-views
reviewed: 2026-12-12
depth: deep
scope: "git diff af8b266..HEAD -- vue/next/src vue/next/cypress .circleci (73 binary ioticon .png additions excluded)"
files_reviewed: 20
files_reviewed_list:
  - vue/next/src/pages/Apikeys/Apikeys.vue
  - vue/next/src/pages/Channels/Channels.vue
  - vue/next/src/pages/Repositories/Repositories.vue
  - vue/next/src/pages/Rsakeys/Rsakeys.vue
  - vue/next/src/pages/Enviros/Enviros.vue
  - vue/next/src/pages/Devices/Devices.vue
  - vue/next/src/pages/Devices/DeviceDetail.vue
  - vue/next/src/components/DeviceMap/DeviceMap.vue
  - vue/next/src/components/List/List.vue
  - vue/next/src/components/Notifications/Notifications.vue
  - vue/next/src/components/PlatformBullet/PlatformBullet.vue
  - vue/next/src/router.js
  - vue/next/src/ui/buildLogDialog.js
  - vue/next/src/utils/time.js
  - vue/next/src/utils/deviceSymbols.js
  - .circleci/config.yml
  - vue/next/cypress/integration/*.spec.js (7 new specs)
findings:
  blocker: 0
  high: 0
  medium: 1
  low: 2
  nit: 1
  total: 4
status: issues_found
---

# Phase 05 — Fleet Management Views — Code Review

**Reviewed:** 2026-12-12
**Depth:** deep (cross-file: event contracts, store return shapes, router meta, CI gate)
**Files reviewed:** 20 source + 7 new Cypress specs
**Status:** issues_found (1 medium, 2 low, 1 nit — no blocking or high findings)

## Summary

This is a careful, faithful strict-parity port. The five highest-risk areas named in the brief
were each checked and found **correctly handled**:

- **Event drift (top risk).** Every model-updating path reads the handler argument, not stale
  `this.form.*`. The selects in `DeviceDetail.vue` use `@update:model-value` and read the VALUE
  (`saveApikey`, `saveCategory`, `saveTimezone`, `changeSource`, `setSort`). `Repositories.autoAlias`
  derives the alias from the `value` argument, not `this.form.url` (the exact drift the comment calls
  out). The `@change="saveAutoUpdate"` / `@change="changeMesh"` / `@change="onTransformersTicked"`
  handlers sit on the `AppCheckbox`/`AppCheckboxGroup` wrappers, which (verified in
  `src/ui/AppCheckbox.vue` and `AppCheckboxGroup.vue`) re-emit `change` with the VALUE/array — never a
  DOM `Event` — and only on user interaction (the `modelValue` watcher does not re-fire `change`), so
  `loadDevice()` re-assigning the model is not mistaken for a save. Readonly reveals bind
  `:model-value`. No `@change`/`@input` is relied on for a model update anywhere.
- **DeviceMap teardown.** `beforeUnmount` sets `destroyed = true` and calls `chart.dispose()`; the
  async `import().then()` and `.catch()` both bail on `destroyed`, so a late-resolving chunk cannot
  build a chart into a torn-down node. No leak.
- **One-time-secret flows.** `createdKey` (Apikeys) / `createdPubkey` (Rsakeys) live in component
  state only — never Pinia, storage, a log or a toast — are revealed via `:model-value`, and
  `AppModal` genuinely emits `dismissed` (verified `src/ui/AppModal.vue:34-37`) so `discardKey()`
  drops the value after the lazy/unmount-lazy body is removed from the DOM.
- **Router guard (UNREG-01).** The guard now decides auth/admin from `to.matched` + route `meta`
  instead of `to.path.startsWith`, so `/APP/devices` (matched case-insensitively) still carries
  `meta.requiresAuth` and is gated, and `/app/ADMIN/users` still carries `meta.admin`. The documented
  catch-all parity delta (unauth user on an unknown `/app/*` path lands on the 404 Error page, not
  `/login`) is listed as accepted in 05-02-SUMMARY and is not a bypass (no protected page is
  reachable).
- **Build-log opener boundary.** `ui/buildLogDialog.js` carries only `build_id`, gated by
  `hasBuildLog`; the single hosted dialog in `Notifications.vue` watches `openRequest.seq`. Neither
  `Devices.vue` nor `DeviceDetail.vue` imports/mounts a second `BuildLogDialog`. Correct.
- **Secret logging.** The only `console.*` in the diff is `DeviceMap.vue:57` logging an import
  failure's `err.message` — not request-derived, not a secret. No token/owner/value logging anywhere.

Two cross-file traps that look like bugs but are **correct** and worth recording so a later reviewer
does not "fix" them:
1. `this.getByUdid()(udid)` and every `this.getX()` double/call pattern is correct *because* the
   Pinia `mapState` getters are spread into `methods:` (D-02 "Pattern 2"): the method wrapper returns
   the getter value (an array for a plain getter, the `(udid) => …` function for the
   function-returning `getByUdid`), which is then called.
2. `DeviceDetail.editEnvironment` reads `detail.udid` / `detail.environment` directly off the
   `fetchDeviceDetail` return. This relies on `POST /device` (getDeviceDetail) returning the raw
   device document with **no** top-level `success` key, so `api.js parseResult` passes it through
   unwrapped (unlike `GET /device`, which is a `{success,response}` envelope). I could not confirm the
   backend shape from the front-end tree; the `!detail.udid` / `detail.success === false` guard fails
   *closed* (editor refuses to open) if that assumption is ever wrong, so there is no data-loss risk
   either way, and the dedicated `device-detail`/`enviros-edit` oracle specs cover the happy path.
   **Residual risk, not a finding** — flagged for awareness only.

## Medium

### M-01: `List` child keeps a stale internal selection after a delete, inflating the delete count and mis-rendering "select all"

**Files:** `vue/next/src/components/List/List.vue:64-101`; consumers
`vue/next/src/pages/Apikeys/Apikeys.vue:106-126`,
`vue/next/src/pages/Channels/Channels.vue:99-119`,
`vue/next/src/pages/Repositories/Repositories.vue:142-162`

**Issue:** `List` owns its selection in `data().selectedItems` and has **no watcher on `datasource`**
and no reset path. After a successful delete the parent pages re-assign `this.items = this.getItems()`
(the non-reload success branch) and reset only their OWN `selectedIds/isSelected/selectedCount` — they
never clear the child's `selectedItems` (confirmed: `<List>` is rendered with no `ref` and no `:key`,
so it is not remounted). The deleted ids therefore linger in `List.selectedItems`.

**Concrete failure scenario:** On API Keys with 6 keys, tick 3 and Delete. The 3 rows leave
`datasource`, but `List.selectedItems` still holds their 3 ids. `isAllSelected`
(`selectedItems.length === datasource.length`, line 75) is now `3 === 3` → the header "select all"
checkbox renders **checked** although none of the 3 remaining rows is selected. Then tick one more
row: `changeCheck` pushes onto the stale array and emits `count: 4`, `items: [3 deleted ids, 1 real]`.
The toolbar shows **"Delete (4)"** for a single real selection. (No wrong deletion results — the
parent's `deleteSelected` maps ids back through `items.find(...).filter(Boolean)`, dropping the
missing ids — so this is a UI-correctness/trust defect, not data loss.)

**Fix:** give the parent a way to reset the child after a mutating op — e.g. add a `ref="list"` and
call `this.$refs.list.selectedItems = []` (or expose a `clearSelection()` method) in each
`deleteSelected` success branch, or bump a `:key` on `<List>` to remount it. Cleanest and reusable:
add a `watch: { datasource() { this.selectedItems = this.selectedItems.filter(id => this.datasource.some(i => i.id === id)); /* then re-emit selection-update */ } }` to `List.vue` so its selection always
prunes to present rows.

**Parity note:** `List.vue` was ported "contract unchanged" (05-01-SUMMARY), so this likely mirrors a
latent defect in the frozen `vue/src/components/List/List.vue`. It is a real defect in the delivered
code regardless, and Apikeys/Channels have no frozen oracle to pin the behavior, so it is in scope to
fix here rather than inherit silently.

## Low

### L-01: Device Detail → Device Detail navigation (udid change) bypasses the unsaved-transformers confirm

**File:** `vue/next/src/pages/Devices/DeviceDetail.vue:518-538`

**Issue:** The unsaved-transformer guard is `beforeRouteLeave` only. Navigating from
`/app/device/A` to `/app/device/B` **reuses** the component (same route record), so `beforeRouteLeave`
does not fire; instead the `$watch(() => this.$route.params.udid, …)` runs `loadDevice()` and
`loadDevice` resets `editForm.transformers` from the new device — silently discarding unticked/ticked
changes for A without the "Keep editing" prompt the brief (D-04) requires.

**Concrete scenario:** tick a transformer on device A (don't save), then land on
`/app/device/B` via a deep link / history entry / programmatic push → the dirty ticks for A vanish with
no confirm.

**Mitigation already present:** there is no in-app control that links one Device Detail directly to
another (you return to the Devices list first, where `beforeRouteLeave` *does* fire), so the practical
exposure is narrow and plausibly matches the frozen page.

**Fix:** add a `beforeRouteUpdate` guard that runs the same `confirmLeave()` logic as
`beforeRouteLeave` when `transformersDirty`.

### L-02: `Devices.buildDevice` / row actions leave a stale alert of the opposite kind

**File:** `vue/next/src/pages/Devices/Devices.vue:511-525` (and `confirmRevoke`/`revokeRow`)

**Issue:** these handlers set `this.message` **or** `this.error` without clearing the other
(`DeviceDetail.buildDevice` clears both at line 764-765). After a failed build (error alert shown) a
later successful build sets `message` but leaves the old `error` banner up, so the page shows a success
and a failure banner at once until the user dismisses one.

**Fix:** clear both (`this.message = null; this.error = null;`) at the top of these handlers, matching
`DeviceDetail.buildDevice`. Low because both alerts are dismissible and the state is self-correcting.

## Nit

### N-01: Dead `countOccurrences` method and leftover "TODO" in `List.vue`

**File:** `vue/next/src/components/List/List.vue:105-108`

**Issue:** `countOccurrences(arr, val)` is never called anywhere in the tree, and carries a bare
`// TODO for count of selected`. Dead code inherited from the frozen component ("contract unchanged"
port). Harmless, but it is unreachable and the TODO is stale.

**Fix:** drop the method and the TODO comment (or, if kept for strict parity, leave as-is — it is
purely cosmetic).

---

_Reviewed: 2026-12-12_
_Reviewer: Claude (gsd-code-reviewer), adversarial deep pass_
_Scope: Phase-5 diff af8b266..HEAD; 73 binary ioticon additions excluded per brief_
