---
phase: 06-history-account-transformers-dashboard
reviewed: 2026-12-12T00:00:00Z
depth: standard
files_reviewed: 11
files_reviewed_list:
  - vue/next/src/components/CodeEditor/CodeEditor.vue
  - vue/next/src/components/CodeEditor/dirty.js
  - vue/next/src/pages/AdminUsers/AdminUsers.vue
  - vue/next/src/pages/History/History.vue
  - vue/next/src/pages/History/historyFilters.js
  - vue/next/src/pages/Profile/Profile.vue
  - vue/next/src/pages/Transformers/TransformerEditor.vue
  - vue/next/src/pages/Transformers/Transformers.vue
  - vue/next/src/pages/Visits/components/CheckinsTimeline/CheckinsTimeline.vue
  - vue/next/src/pages/Visits/Visits.vue
  - vue/next/src/router.js
findings:
  critical: 0
  warning: 1
  info: 5
  total: 6
  necessity: 0
status: issues_found
---

# Phase 6: Code Review Report

**Reviewed:** 2026-12-12
**Depth:** standard
**Files Reviewed:** 11
**Status:** issues_found

## Summary

Phase 6 is a disciplined strict-parity Vue 2 → Vue 3.5 port of History, Profile/Admin,
Transformers (CodeMirror 6) and the Dashboard (chart.js 4). I traced every file in scope
against its frozen `vue/src/**` oracle. The event-drift traps this phase is most exposed to
are all handled correctly: `bootstrap-vue-next` checkbox/file handlers read the emitted value
(not `event.target`), the `@ok` BvTriggerableEvent `preventDefault()` contract is preserved
through `AppModal`, the Pinia getter-returns-function pitfall is mapped in `computed:` (the
06-07 `getByUtid` fix) while plain value getters stay in `methods:` and are called as
functions, CodeMirror's dirty gate fires only on user transactions, the base64 body
round-trips UTF-8 correctly (`btoa(unescape(encodeURIComponent(x)))` ↔
`decodeURIComponent(escape(atob(x)))`), chart.js registration is complete, and `|| []` guards
are present on every store read. No debug artifacts, `v-html`, `eval`, or `==` were found.

**No BLOCKER and no HIGH findings.** One WARNING (WR-01): the Phase-6 impersonation enter flow
deliberately resets the admin directory and profile stores for the D-04 no-residue invariant
but does not reset (or trigger a refetch of) the `auditlog`/`buildlog` stores that the very
next page — the Dashboard — reads, so the impersonated dashboard can briefly show the admin's
own recent builds/audit events. Low practical impact and partially shared with the (out-of-
scope) logout path, but it contradicts the D-04 "no store state bleeding across the boundary"
intent. The remaining five findings are INFO-level parity-faithful quirks, flagged for the
record only — each reproduces frozen Vue 2 behavior and is correct by design.

## Warnings

### WR-01: Impersonation enter resets profile/admin stores but not the audit/build stores the Dashboard reads

**File:** `vue/next/src/pages/AdminUsers/AdminUsers.vue:140-154` (with `vue/next/src/pages/Visits/Visits.vue:274-287`)
**Issue:** `confirmImpersonate` performs a careful selective reset for the D-04 residue
invariant — `persistSession({ accessToken, refreshToken: null })`, `saveProfile({})`,
`useAdminStore().$patch({ users: [] })`, then `fetchProfile()` — and finally
`this.$router.push('/app/dashboard')`. The Dashboard's `loadData()` refetches only
`fetchDashboard` / `fetchToday` / `fetchDevices` (Visits.vue:274-280) and then **reads**
`this.getAudit()` / `this.getBuildLog()` (Visits.vue:284-285) from the `auditlog` / `buildlog`
stores without refetching them. Those two stores are never reset on the impersonation boundary
(confirmed: no `$reset`/`$patch` on them in `confirmImpersonate`, and `auth.logout()` at
`stores/auth.js:113-130` likewise only resets the profile store). So if the admin visited
`/app/history` earlier in the same SPA session, the impersonated Dashboard's "Recent Audit
Events" and "Recent Builds" widgets render the **admin's** rows until something refetches them.
Practical severity is low — it is the admin's own data (not an arbitrary third user's), it is
transient, and it is conditional on a prior History visit — but it is store state bleeding
across the impersonation boundary that the D-04 invariant is meant to exclude, and it is in
Phase-6 code.
**Fix:** On impersonation enter, reset the `auditlog` and `buildlog` stores alongside the admin
and profile stores (e.g. `useAuditlogStore().$reset(); useBuildlogStore().$reset();`), or have
`Visits.loadData()` refetch them rather than read whatever the stores last held. Resetting at
the identity-switch chokepoint (same place as the admin/profile reset) is the more robust fix
and would also cover the logout→login path that shares this root cause.

## Info

### IN-01: Dashboard "Week" and "Month" metric columns render identical values (parity-faithful)

**File:** `vue/next/src/pages/Visits/Visits.vue:163-205`
**Issue:** Every metric card's `week` and `month` fields both read `extractMetric(s, …)` from the
same `getStats()` payload, so the two columns always show the same number while the UI implies
three distinct windows (Today / Week / Month). This is a faithful reproduction of the frozen
`vue/src/pages/Visits/Visits.vue:154-195` (same duplication), so it is correct by the strict-
parity contract (D-01/D-06) — recorded only so it is not mistaken for a port regression.
**Fix:** None for this phase (parity). If a real month window is ever wanted, that is a new
requirement, not a Phase-6 fix.

### IN-02: Dashboard `downloadArtifact` is fully wired and logs failures to `console.error` (parity-faithful)

**File:** `vue/next/src/pages/Visits/Visits.vue:293-337`
**Issue:** DASH-04 is documented as "blocked on OPS-builder-broken; do not implement," yet the
handler performs a real `fetch` → blob → anchor-click download and logs three failure paths
with `console.error` (lines 313, 317, 325). Both the working wiring and the `console.error`
calls are byte-for-byte parity with frozen `vue/src/pages/Visits/Visits.vue:270-313`; the path
is inert only because the backend builder produces no artifact. No token or owner id is logged
(owner travels in the request body only), so the project logsafe rule is not violated.
**Fix:** None (parity). If console noise is ever a concern, route through the app's logger — but
not as part of a strict-parity phase.

### IN-03: `copyToClipboard` always shows the "copied" toast even when the write fails

**File:** `vue/next/src/pages/Profile/Profile.vue:490-502`
**Issue:** `navigator.clipboard.writeText(value).catch(fallback)` is followed by an
unconditional `copied()` toast, so the confirmation shows even if both the async write and the
`execCommand` fallback fail. Additionally, in an insecure context `navigator.clipboard` is
`undefined` and `.writeText` would throw synchronously (before the `.catch`), skipping the
fallback entirely. In practice the consoles are HTTPS so `navigator.clipboard` exists, and this
mirrors the established `Apikeys.vue` copy pattern.
**Fix:** Gate the toast on the clipboard promise resolving (and guard `navigator.clipboard`
existence before calling it) if this pattern is ever hardened app-wide.

### IN-04: Avatar upload advertises "max 2 MB" with no client-side size/type enforcement (parity-faithful)

**File:** `vue/next/src/pages/Profile/Profile.vue:75-82,396-410`
**Issue:** The field label says "JPEG or PNG, max 2 MB" but only the `accept` attribute is set;
no size check runs before `uploadAvatar`. Oversized files rely entirely on backend rejection.
This matches the frozen page (`vue/src/pages/Profile/Profile.vue:65-68,359-369`), which also
has no client check, so it is correct by parity.
**Fix:** Add a `file.size` guard with an inline error if avatar validation is ever tightened
(new requirement, not a Phase-6 fix).

### IN-05: History build-log "Expand" button renders but no-ops for rows lacking both `build_id` and `id` (parity-faithful)

**File:** `vue/next/src/pages/History/History.vue:130-137,344-364,379-381`
**Issue:** `logIsTruncatable(item)` gates the Expand button purely on log length (>400 chars),
while `toggleExpand`/`isExpanded` key off `buildKey(item)` which returns `null` when a row has
neither `build_id` nor `id`. A keyless row with a long log therefore shows an Expand button that
does nothing. This is identical to the frozen page (`vue/src/pages/History/History.vue:340-384`,
same `buildKey`/`logIsTruncatable` split), so it is correct by parity; build-log rows normally
carry `build_id`, making the state practically unreachable.
**Fix:** None (parity). If desired, gate the button additionally on `buildKey(item) !== null`.

---

_Reviewed: 2026-12-12_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
