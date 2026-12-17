# Phase 05 — UI Review (Fleet Management Views)

**Audited:** 2026-12-12
**Baseline:** 05-UI-SPEC.md (strict-parity contract) + 05-CONTEXT.md decisions D-01..D-07
**Framing:** Vue 2 → Vue 3 strict-parity port. Scored against parity + the UI-SPEC contract, NOT a greenfield redesign. Only the 4 permitted deltas are allowed (BS5 visuals, toast look, Chart.js 4, dayjs wording). This gate is advisory.
**Screenshots:** not captured (no dev server; code + spec + frozen-SFC audit)
**Interaction captures:** off (workflow.ui_interaction_capture is false)

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 4/4 | Every contract string matches verbatim; the one unverified helper line is confirmed present in the frozen Vue 2 SFC. |
| 2. Visuals | 4/4 | Structure, icon tiles, platform bullets, modal/card layout faithfully ported; no hand re-layout. |
| 3. Color | 4/4 | Semantic variants fixed per control exactly as contracted; zero hardcoded colors in templates. |
| 4. Typography | 4/4 | Inherited theme; `page-title`/`fw-semi-bold` used; no new size or weight introduced. |
| 5. Spacing | 4/4 | Class names correctly translated to BS5 (`me-`/`ms-`); only contract-mandated inline widths remain. |
| 6. Experience Design | 4/4 | Comprehensive state/interaction coverage; single-shot guards, selection pruning, confirm-on-leave, one-time modals, focus management, no-stuck-tooltip all present. |

**Overall: 24/24**

This is not score inflation: each pillar was probed adversarially (hardcoded-color sweep, untranslated-class sweep, inline-style sweep, frozen-SFC copy diff, parity-spec cross-check, dependency-pin check) and the implementation withstood each probe. The three residual items below are advisory nits with no user-facing impact; none justifies docking a pillar.

---

## Top 3 Priority Fixes (all advisory — no blockers)

1. **WARNING — Dead props on the Devices transfer modal.** `pages/Devices/Devices.vue:267` sets `ok-title="Transfer" ok-variant="warning"` on `<AppModal>` while also supplying a `#footer` slot (lines 274-277) that renders its own `transfer-ok` button. The footer slot wins, so the `ok-title`/`ok-variant` props are inert. Remove them for clarity. Zero visual/behavioral impact. (Push-config modal, lines 281/293-296, is the same pattern but is self-consistent.)
2. **WARNING (low confidence) — Devices load-failure shows an empty-state row under the error alert.** On a failed load, `items` stays `[]`, so the list renders "No devices registered yet." (`emptyMessage`) simultaneously with the dismissible `devices-error` alert — which can read as "zero devices" rather than "load failed". Unlike the CRUD-page contract ("no table on load error"), the Devices contract does not mandate hiding the table, so this is most likely Vue 2 parity; verify against the frozen Devices.vue before changing anything.
3. **INFO — No runtime screenshot/interaction evidence.** Visual pillars (2/3/4/5) were scored from source + theme-inheritance reasoning + the frozen SFC, not pixels. The Phase 7 screenshot-diff pass (already scoped in the contract's UI Considerations backstops: icon-picker overflow, `.abc-checkbox` raw sites) remains the authoritative visual gate. No action this phase.

---

## Detailed Findings

### Pillar 1: Copywriting (4/4)
- All five CRUD pages carry the exact titles, button labels, placeholders, empty-state and error strings from the per-page contract tables (`Apikeys.vue`, `Repositories.vue`, `Rsakeys.vue`, `Enviros.vue`, `Channels.vue`). Spot-verified: load errors ("Could not load … Refresh to retry."), action fallbacks ("Failed to …"), one-time-modal body copy, deploy-key/variable destructive-confirm bodies with singular/plural and "Keep key(s)"/"Keep variable(s)".
- Devices success strings ("Build triggered.", "Devices revoked.", "Device revoked.", "Transfer request sent.", "Configuration pushed.") and empty strings ("No devices registered yet." / "No devices match the current filter.") match (`Devices.vue:396-398, 523, 565, 588, 614, 637`).
- Device Detail copy matches the contract: MQTT copy "Copied to clipboard.", `action-build-status` "Requesting build…", env read-mode mask note, `env-confirm-clear` text, timezone "No timezone set.", transformer empty/saved/error text, Build History "No build history." / `build-no-log` visually-hidden "No build log".
- Confirm-on-leave copy exact (`ui/confirm.js:94-98`): title "Unsaved Changes", OK "Leave without saving", cancel "Keep editing" focused.
- **Resolved concern:** the env edit-mode helper `"A JSON object of scalar values, for example …"` (`DeviceDetail.vue:219`) is not in the UI-SPEC contract table, but it is present verbatim in the frozen `vue/src/pages/Devices/DeviceDetail.vue:221`. Faithful parity, not a P3 new-copy violation.

### Pillar 2: Visuals (4/4)
- Every page opens with the contracted breadcrumb + `<h1 class="page-title">Section - <span class="fw-semi-bold">Name</span></h1>`. Deploy Keys titled "Deploy Keys" (D-05), not "RSA Keys".
- Device list icon tiles (`.device-icon.device-icon--sm.platform-<key>` + `img.device-icon-symbol`, alt "<label> device icon"), `PlatformBullet`, firmware `fa-cogs`, heartbeat status with api-key/error/warning markers all present in both list and grid views (`Devices.vue:108-150, 186-231`).
- `PlatformBullet.vue` renders the resolved label via `platformInfo()`, never the raw platform string (verbatim port).
- DeviceMap ported with amCharts 4 via lazy dynamic import (`DeviceMap.vue:48-50`), rendered only when `mapPins.length` (legacy 0/0 → no map), behind `[data-cy=device-map]` (D-06). 73 `b_medium_*.png` ioticons copied (confirmed count = 73).
- No hand re-layout: hardcoded-color sweep found only HTML-entity glyphs (`&#9776;`/`&#9635;` view toggles), no hex/rgb.

### Pillar 3: Color (4/4)
- Semantic variants fixed per control exactly as contracted: `success` (Add/Create/Generate/Save value), `danger` (Delete/Revoke), `warning` (Transfer + all "Manage …" links + leave OK), `info` (Push Config), `default` (Cancel/Keep/Close), `secondary` (Cancel on Transfer/Push), `light`/`outline-light` (Devices view toggles + pills, driven by `:pressed`). Verified across all pages.
- Accent (`primary`) reserved for Device Detail "Build Firmware", the per-field "Save" buttons, and "Create & Assign" — matches the contract's accent reservation.
- Zero hardcoded colors in any page template; all color comes from the ported theme (P1).

### Pillar 4: Typography (4/4)
- No new font sizes or weights introduced; `page-title`, `fw-semi-bold`, `small`, `text-muted` reused from the Phase 3 theme. P1 waives the generic 3-4-size / 2-weight rule for this parity phase and the implementation respects the inheritance.

### Pillar 5: Spacing (4/4)
- Class-name translation to BS5 is complete: sweep for untranslated `mr-N`/`ml-N`/`pl-N`/`float-right`/`sr-only` returned nothing; pages use `me-2`/`ms-2`/`ms-auto`/`visually-hidden` as contracted.
- Inline `style="width:140px"` (sort), `width:200px` (search) and `width:140px`/`200px` (Device Info label columns) are exactly the dimensions the contract specifies (Devices toolbar + Device Detail tables), not ad-hoc re-spacing.

### Pillar 6: Experience Design (4/4)
- **State coverage:** loading ("Loading…"/"Loading..."/spinners, first-load-only on Rsakeys/Enviros), load-error (non-dismissible alert replacing the table on CRUD pages; dismissible on Devices per its distinct contract), action-error (dismissible, store message or fallback, modal stays open on failed create), empty states, partial/undefined store lists tolerated (`|| []`, WR-02 carry-in).
- **Destructive confirms:** explicit-OK only; `confirm()` resolves false on Esc/backdrop/X/Cancel and never rejects (`try/catch` around every await). Deploy-key, variable and leave dialogs pass `autoFocusButton: 'cancel'`; Revoke dialogs intentionally OK-focused per Planner Item 5 (parity decision, not a defect).
- **Single-shot / double-submit:** `revoking`/`transferring`/`pushing`/`buildingUdids`/`buildPending`/`settingsSaving`/`sourceSaving`/`meshSaving`/`transformersSaving`/`confirming`/`bulkDeleting`/`deletingIds` guards — one click, one request throughout.
- **One-time secrets:** API-key and deploy-key result modals open exactly once per creation (gated on `api_key`/`pubkey`), `lazy`+`unmount-lazy` removes duplicate ids, `@dismissed` drops the plaintext (`Apikeys.vue:103`, `Rsakeys.vue:229`).
- **Selection hygiene:** pruned after revoke/delete, filter change, search and reload (`Devices.vue filteredItems` watcher; `Rsakeys`/`Enviros loadData` prune).
- **Confirm-on-leave:** `beforeRouteLeave` returns `confirmLeave()`, `leavePrompting` refuses a second concurrent prompt, no page-unload prompt (D-12).
- **Focus management:** build-button focus restore (`DeviceDetail.vue:777`), rename input focus+select on shown and focus return to the row's Rename button on hidden (`Rsakeys.vue:339-360`), env-draft focus/scroll.
- **Event-drift traps handled:** every form select/checkbox uses `@update:model-value`/`@change` through the wrappers and reads the value argument, never `this.form.*` or a DOM Event (`Repositories autoAlias`, Device Detail `saveApikey`/`changeSource`/`saveAutoUpdate`/`changeMesh`). `fromNow` guards null/0/NaN → `—`, never a literal 0 (`utils/time.js`); dayjs thresholds left at moment defaults per D-04.
- **No-stuck-tooltip (D-14):** `v-b-tooltip.hover.focus.lazy` with `unmountLazy: true` so no `.tooltip-inner` survives blur (`Devices.vue:376`); the parity spec asserts the full row/card action order and icons (`devices-parity.spec.js:36-56`).

---

## Dependency / Asset Verification (D-06)
- `dayjs@1.11.23`, `@amcharts/amcharts4@4.10.40`, `@amcharts/amcharts4-geodata@4.1.32`, `d3-color@3.1.0` — all exact-pinned; `moment` absent. 73 ioticons present. Matches the contract pins exactly.

## Registry Safety
- Not applicable: Tool is "none" (Vue 3 + Bootstrap, not shadcn/React); no `components.json`, no third-party registries. Audit skipped per the contract's Registry Safety section.

---

## Files Audited
- `vue/next/src/pages/Apikeys/Apikeys.vue`
- `vue/next/src/pages/Repositories/Repositories.vue`
- `vue/next/src/pages/Rsakeys/Rsakeys.vue`
- `vue/next/src/pages/Enviros/Enviros.vue`
- `vue/next/src/pages/Channels/Channels.vue`
- `vue/next/src/pages/Devices/Devices.vue`
- `vue/next/src/pages/Devices/DeviceDetail.vue`
- `vue/next/src/components/List/List.vue`
- `vue/next/src/components/PlatformBullet/PlatformBullet.vue`
- `vue/next/src/components/DeviceMap/DeviceMap.vue`
- `vue/next/src/ui/confirm.js`, `vue/next/src/utils/time.js`, `vue/next/package.json`
- Cross-checked: `vue/next/cypress/integration/devices-parity.spec.js`, frozen `vue/src/pages/Devices/DeviceDetail.vue`
