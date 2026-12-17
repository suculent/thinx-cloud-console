---
phase: 05-fleet-management-views
slug: fleet-management-views
status: verified
threats_open: 0
asvs_level: 1 (default; not configured)
block_on: high (default; not configured)
audited: 2026-12-12
---

# Phase 05 Security Verification

**Verdict: SECURED.** 17/17 threats closed, 0 blocking, 0 non-blocking open, 0 unregistered flags, 1 informational note. Verified against the implemented code under `vue/next/src` (git diff af8b266..HEAD), not against plan or summary text. The router guard, every one-time-secret modal, the hostile-string render paths, the CSP gate and the supply-chain pins were each traced to the exact file:line. Phase-4 carry-in UNREG-01 is resolved here.

## Threat Verification

| Threat ID | Category | Severity | Disposition | Status | Evidence |
|-----------|----------|----------|-------------|--------|----------|
| T-05-01 | Tampering (XSS) | medium | mitigate | CLOSED | List.vue:36 default cell slot is `{{ item[header.prop] }}` (text); Channels.vue renders mesh_id/alias through List; `grep -rn v-html src` finds only the List.vue:50 comment "there is no v-html" — zero v-html / innerHTML / document.write in src. |
| T-05-02 | Information disclosure | low | mitigate | CLOSED | Channels.vue error copy is fixed frozen text (`'Failed to create mesh channel.'` etc.); no `console.*` in Channels.vue; mesh_id/alias never logged. |
| T-05-03 | Elevation of privilege | high | mitigate | CLOSED | router.js:111 admin gate decided from `to.matched.some(r => r.meta.admin === true)`; `admin/users` carries `meta: { admin: true }` (router.js:69); fail-closed to `/app/dashboard` (:112). tests/logic/admin-guard.spec.js:159-194 drives `/app/ADMIN/users` and `/APP/ADMIN/USERS` to dashboard consulting only /profile, :214-224 asserts every admin route carries meta.admin. |
| T-05-04 | Spoofing | high | mitigate | CLOSED | router.js:106 auth gate from `to.matched.some(r => r.meta.requiresAuth === true)`; `/app` parent carries `meta: { requiresAuth: true }` (:46), so `/APP/devices` no longer skips auth; PUBLIC_PATHS verbatim (:29); fail-closed `next('/login')` (:110). admin-guard.spec.js:143-155 asserts `/APP/devices` unauth → /login. |
| T-05-05 | Information disclosure | low | mitigate | CLOSED | time.js:21-24 `fromNow`: `if (!val) return NO_TIME` (handles null/undefined/''/0), then `!when.isValid()` → `'—'`; never a literal 0 or "Invalid date". |
| T-05-06 | Information disclosure | high | mitigate | CLOSED | Apikeys.vue:75 `createdKey` in component data only, set from `result.response.api_key` (:93); bound `:model-value="createdKey"` readonly (:44); `discardKey()` nulls it on `@dismissed` (:103-105); AppModal defaults `lazy`+`unmount-lazy` true (AppModal.vue:31-32) remove the `#apikey-result-modal` subtree on close; toast is generic `copied()` (:162); never in Pinia/localStorage/console (grep clean, only the :60 comment). |
| T-05-07 | Tampering (XSS) | low | mitigate | CLOSED | Apikeys alias rendered through List text slot; no v-html. |
| T-05-08 | Tampering (XSS) | medium | mitigate | CLOSED | PlatformBullet.vue:2 class is `'platform-' + info.key`, label `{{ info.label }}`; platforms.js:37-39 `basePlatform` returns `'unknown'` for any non-allowlisted/empty/non-string value (never raw input). Repositories.vue:32 platform cell → PlatformBullet. DeviceDetail.vue:507-515 `linkedRepositoryHref` binds an href only when `protocol === 'http:'|'https:'`, else the URL renders as plain text (:186) — `javascript:`/`data:` remotes cannot become a live link. |
| T-05-09 | Information disclosure | medium | mitigate | CLOSED | Rsakeys.vue:133 `createdPubkey` in state, set in `showKey` (:226), bound `:model-value` (:70), dropped by `discardKey` on `@dismissed` (:229-232); AppModal unmount-lazy removes the result textarea DOM → single modal instance on re-open; copy uses generic `copied()` (:450); no console/logging of key. |
| T-05-10 | Elevation of privilege | medium | mitigate | CLOSED | Rsakeys `deleteRow` (:243) and `deleteSelected` (:273) call `confirm()` with `autoFocusButton:'cancel'`, `cancelTitle:'Keep key(s)'`; confirm.js:75 resolves true only for explicit OK (Cancel/Esc/backdrop/X → false, :74 event.ok); `confirming` + `deletingIds`/`bulkDeleting` single-shot guards; selection pruned to listed ids in loadData (:425-426). |
| T-05-11 | Information disclosure | high | mitigate | CLOSED | Enviros.vue:37 table lists only `item.label` (never value); `openEdit` opens the field empty (`editValue=''`, :218); `onEditHidden` clears it (:242); `saveEdit` failure text names the key only (:268), success toast is fixed `'Value saved'` (:262); no console/storage of value. |
| T-05-12 | Denial of service / CSP | medium | mitigate | CLOSED | DeviceMap.vue:47-51 amCharts core/maps/geodata loaded by dynamic `import()` (own chunks); `beforeUnmount` disposes the chart (:60-66); tooltips set as plain SVG text from the pre-escaped pin `tooltip` via adapter (:94-98), no `{placeholder}` eval; no external tile host or map API key (D-06). cypress/support/e2e.js:20-30 `securitypolicyviolation` listener fails any test on a violation; tests/security/csp.cjs:34-39 forbids `'unsafe-eval'`/`'unsafe-inline'`/data:/blob:/* in script-src and sets script-src-attr `'none'`; vite-plugins/ignore-amcharts-export-deps.js wired at vite.config.js:30. `grep eval|new Function` over src is empty. |
| T-05-13 | Elevation of privilege | high | mitigate | CLOSED | Devices.vue `confirmRevoke` (:553) and `revokeRow` (:575), plus DeviceDetail.vue `revokeDevice` (:790), all gate on `confirm()` and `if(!confirmed) return`; `revoking` in-flight guard; `buildingUdids` keeps one Build POST per device (:513); selection pruned on success and by the `filteredItems`/`platformFilter` watchers (:422-432). |
| T-05-14 | Tampering (XSS) | medium | mitigate | CLOSED | Devices.vue `asText` (:335) clamps alias/firmware/mac, `cleanStatus` (:466) strips control chars, `symbolSrc` (:458-461) clamps the icon index to 1..73 else '01' (DEVICE_SYMBOLS glob matches only `b_medium_[0-9][0-9].png`); all cells are text interpolation, id/title/src/class bindings are Vue-escaped; no v-html. |
| T-05-15 | Tampering (event-drift) | high | mitigate | CLOSED | DeviceDetail selects use `@update:model-value` and hand the VALUE to `saveApikey` (:665), `saveCategory` (:668), `saveTimezone` (:680), `changeSource` (:692); `changeMesh` (:717)/`saveAutoUpdate` (:611) take the array/boolean arg — never `$event`. One PUT `{changes:{...}}` per choice via `saveSetting` (:644) with `settingsSaving`/`sourceSaving`/`meshSaving`/`autoUpdateSaving` single-shot guards; refused write calls `syncSettings()` to restore the stored value (:660,685,711,627). Repositories.vue:112 `autoAlias` likewise derives from the handler argument, not `this.form.url`. |
| T-05-16 | Information disclosure | medium | mitigate | CLOSED | DeviceDetail renders alias/status/transformer_error as text interpolation (template :5,:8,:34-52), no v-html; the real stored env values are fetched only by the explicit Edit path (`editEnvironment`→`fetchDeviceDetail`, :816-851) into `envDraft`, cleared on cancel (:854) and save (:875); the card view shows the masked device.environment at parity (:201). confirm-on-leave: `beforeRouteLeave` (:529) calls `confirmLeave()` (confirm.js:92-100, `autoFocusButton:'cancel'`, "Keep editing") when `transformersDirty`, with a `leavePrompting` re-entry guard; `false` cancels the navigation. |
| T-05-SC | Tampering (supply chain) | high | mitigate | CLOSED | package.json:23-31 exact pins `@amcharts/amcharts4 4.10.40`, `@amcharts/amcharts4-geodata 4.1.32`, `d3-color 3.1.0`, `dayjs 1.11.23`; no preinstall/install/postinstall/prepare scripts in package.json. tests/unit/pins.cjs:58-61 enforces the four exact pins and :112-114 asserts moment absent from specs and yarn.lock. vue/next/yarn.lock resolves geodata to 4.1.32 (not the SUS 4.1.33). CI installs `--frozen-lockfile --ignore-scripts` (.circleci/config.yml:145,216). 05-03 blocking-human legitimacy checkpoint approved by the operator 2026-12-12; `npm view` confirmed no install-time scripts on any of the four (recorded 05-03-SUMMARY.md). No other Phase-5 plan installed packages. |

## Accepted Risks Log

None. (The API enforces real authz; the router guard and all UI controls are UX gates, consistent with the Phase-4 accepted-risk posture — no new client-side authorization decision was introduced.)

## Unregistered Flags

None. All ten plan SUMMARYs declare `## Threat Flags: None`, and the audit found no new endpoint, auth path, file access, `eval`/`new Function`, external origin, or storage write beyond the registered threats.

- **INFO-01 (informational, not a gap):** Repositories.vue:57-62 adds write-only `circleToken` / `secret` credential inputs in the create modal. These are a strict-parity port of the frozen Vue 2 form, sent only when non-empty (:131-132), reset via `blankForm()` on success (:135), never rendered back, listed as a column, logged or toasted, and removed from the DOM by AppModal unmount-lazy on close. No declared one-time-secret threat covers them and none is required; recorded for visibility only.

## Carry-in Resolution

- **UNREG-01 (Phase-4 WARNING) — RESOLVED.** The mixed-case router bypass is fixed: router.js:106/:111 decide auth and admin from `to.matched` + route meta (`requiresAuth` on `/app`, `admin` on `admin/users`) instead of case-sensitive `to.path.startsWith`, so `/APP/...` and `/app/ADMIN/...` can no longer skip a gate. tests/logic/admin-guard.spec.js adds the mixed-case cases and the "every admin route carries meta.admin / every /app route under requiresAuth" assertion.

## Security Audit Trail

| Date | Auditor | Result |
|------|---------|--------|
| 2026-12-12 | gsd-security-auditor | 17/17 closed, threats_open 0, 0 flags, 1 info note, UNREG-01 resolved |
