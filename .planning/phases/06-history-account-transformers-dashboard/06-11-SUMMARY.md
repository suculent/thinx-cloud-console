---
phase: 06-history-account-transformers-dashboard
plan: 11
type: gap_closure
closes: WR-01
status: complete
requirements: []
key-files:
  modified:
    - vue/next/src/pages/AdminUsers/AdminUsers.vue
    - vue/next/src/components/ImpersonationBanner/ImpersonationBanner.vue
    - vue/next/tests/logic/impersonation-residue.spec.js
    - vue/next/cypress/integration/admin-impersonation.spec.js
plan_head_before: ea1513423a823c636c59692937b4bd9469a5d312
---

# Phase 6 Plan 11: WR-01 impersonation audit/build residue Summary

Resets the `auditlog` and `buildlog` Pinia stores at both impersonation chokepoints (enter and
exit) so one identity's recent audit and build rows cannot be shown to the other.

## What changed

- `AdminUsers.vue` `confirmImpersonate`: after the existing `users` `$patch`, calls
  `useAuditlogStore().$reset()` and `useBuildlogStore().$reset()`. The D-04 order is intact
  (persistSession, saveProfile({}), users patch, audit/build reset, fetchProfile, dashboard). The
  resets sit after the fail-closed early returns, so a refused or token-less reply changes nothing.
- `ImpersonationBanner.vue` `exit()`: after `clearSession()` / `saveProfile({})`, resets the admin
  `users`, `auditlog` and `buildlog` stores (the users store was not reset on exit before). The
  single-fire `exited` guard is untouched; the 00:00 auto-exit goes through the same `exit()`.
- Both stores are Pinia options stores, so the built-in `$reset()` is used. No store was edited.

## Finding on the review premise

06-REVIEW said the Dashboard reads the cached stores without refetching them. That is only half
true: `Visits.vue` `loadData()` calls `fetchDashboard()`, and `stats.js` `fetchDashboard()` also runs
`fetchAuditlog()` and `fetchBuildLog()`. Those loaders keep the previous `items` when a fetch does
not succeed ("never throws, keeps state on a failure"). So the residue is real but conditional: the
admin's rows survive onto the impersonated dashboard whenever the impersonated refetch fails (or
before it lands). Resetting at the boundary closes that; `Visits.vue` is unchanged. The Cypress case
therefore makes the impersonated `/logs/audit` and `/logs/build` replies fail with 500, which is the
only situation where the enter reset is observable.

## Tests

- vitest `tests/logic/impersonation-residue.spec.js` (+3 cases, 13 total): enter empties both stores
  after seeding admin rows; enter leaves the admin rows alone when no identity swap happens (no
  token, refused, declined); exit empties audit, build and the directory on the single guarded exit.
- Cypress `admin-impersonation.spec.js` (+1 case, 15 total): the admin loads rows via /app/history,
  impersonates with failing log replies, and `[data-cy=recent-audit]` / `[data-cy=recent-builds]` show
  none of the admin rows. Zero `[Vue warn]` and zero CSP violations (support hooks); `impersonation.spec.js`
  (6 cases) still green.

## Mutation sanity

- Enter reset removed from `AdminUsers.vue`: vitest ENTER case RED (1 failed, 12 passed); Cypress
  WR-01 case RED (the admin audit row rendered on the impersonated dashboard). Restored, green.
- Exit reset removed from `ImpersonationBanner.vue`: vitest EXIT case RED. Restored, green.

## Verification

- `npx vitest run` in `vue/next`: 18 files, 289 tests green.
- `yarn build` in `vue/next`: green.
- Cypress run against the Vite dev server (started and stopped by this run); no screenshots left.

## Deviations from Plan

None to the fix. The Cypress test design differs from the plan's suggestion (priming via /app/history
plus failing refetch replies rather than only priming) because of the finding above.

## Known Stubs

None.

## Self-Check

Files and the four touched sources verified present; no other source files changed. ROADMAP.md,
REQUIREMENTS.md, Visits.vue, the frozen vue/src tree and the other pages are untouched.
