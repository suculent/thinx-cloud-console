---
phase: 06-history-account-transformers-dashboard
plan: 05
subsystem: ui
tags: [vue3, pinia, impersonation, admin, pagination, security, cypress, vitest]

requires:
  - phase: 06-history-account-transformers-dashboard
    provides: "06-03 AdminUsers table skeleton (|| [] guard) and the Profile Admin tab frame; the already-ported ImpersonationBanner"
  - phase: 04-store-migration
    provides: "useAdminStore (impersonate, revokeSession, fetchUsers), useAuthStore (persistSession, clearSession), useProfileStore (saveProfile, fetchProfile)"
provides:
  - "AdminUsers complete: client-side pagination (20/page, Prev / Page X / Y / Next), per-row session revoke and impersonate behind the frozen confirms, Impersonate hidden on admin rows"
  - "Impersonation ENTER flow in the frozen order: impersonate, persistSession, saveProfile({}), fetchProfile, /app/dashboard; a missing token or refused reply changes no identity"
  - "D-04 no-residue proof at store level (vitest, real page and banner methods) and page level (Cypress enter, Exit, admin restore)"
  - "Profile Admin tab: the frozen Admin Status card (username, owner id with copy, Admin badge) above Open Admin Console"
affects: [06-06, 06-07, 06-08, 06-09, 06-10]

actuals:
  tokens: 10500
  tasks: 3
  commits: 4
plan_head_before: 4a2bcc8465429de35cd617347fc89abd77346f81
plan_head_after: d39e16c4c697ee42bc99aff11e902c34a2b61162

tech-stack:
  added: []
  patterns:
    - "Vitest drives real Options-API SFC methods without mounting: bind AdminUsers.methods / ImpersonationBanner.methods to a plain context, vi.mock the confirm module, run against freshPinia with a recording $api double. A mutation in the page reddens the store-level spec."
    - "Pre-read snapshot: the GET /profile stub records the Pinia profile state at request time (read from the AUT window inside the intercept handler), which proves the reset happened BEFORE the impersonated read, by which token asked."
    - "Reply by caller: one GET /profile stub answers the impersonation token with the victim and anything else with the admin."

key-files:
  created:
    - vue/next/cypress/integration/admin-impersonation.spec.js
    - vue/next/tests/logic/impersonation-residue.spec.js
  modified:
    - vue/next/src/pages/AdminUsers/AdminUsers.vue
    - vue/next/src/pages/Profile/Profile.vue
    - vue/next/cypress/integration/profile-admin-local.spec.js

key-decisions:
  - "The impersonate ok button keeps the frozen label 'Impersonate' (the plan text only named variant and warning copy)."
  - "The admin user directory (admin store users) is cleared on enter, inside AdminUsers.vue, so it cannot sit in memory through the impersonated session or past Exit (found by the residue spec, see Deviations)."
  - "The Admin Status card is ported with the frozen Username row as well as the Owner ID and Admin rows; no new data-cy hooks were invented (the specs select inside pane-admin)."

patterns-established:
  - "Residue specs flatten every store and web-storage value and assert the token and ids are absent, so a leak cannot hide in a field nobody named."

requirements-completed: []
status: complete
---

# Phase 6 Plan 05: AdminUsers pagination, revoke, impersonation and the Profile Admin Status card Summary

**AdminUsers is complete at strict parity: 20-per-page pagination, confirm-gated session revoke and impersonation, and an enter flow that fully swaps identity (profile reset to {} before the impersonated read), with the enter, Exit round-trip proven residue-free by a vitest store spec and a Cypress page spec.**

## Performance

- Duration: about 20 minutes
- Tasks: 3 (plus the orchestrator's Admin Status card)
- Commits: `1fa7f93` (pagination, revoke, impersonate confirm), `8a96d2b` (enter flow), `b209352` (residue specs and the admin directory reset), `d39e16c` (Admin Status card)
- Files: 2 created, 3 modified, all under `vue/next/`

## Accomplishments

- **Pagination:** `page` / `pageSize 20`, `totalPages = max(1, ceil(n / 20))`, `pagedUsers` slice over `users()` (which keeps the `getUsers() || []` WR-02 guard). Prev, `Page X / Y`, Next as in the frozen page; Prev is disabled on page 1 and Next on the last page.
- **Session revoke:** `confirm()` with title `Revoke Sessions`, `okVariant danger`, `okTitle Force logout`, size `sm`; then `revokeSession({ owner })`, success `Sessions revoked for <user>.`, refusal shows the server text or `Failed to revoke sessions.`. Cancel, Esc and the backdrop send nothing.
- **Impersonate:** `confirm()` with title `Impersonate User`, `okVariant warning`, the 15-minute and audit-log text; the button is `v-if="!user.admin"` (hidden on admin rows).
- **Enter flow (D-04):** `impersonate({ owner })`, abort with the error and NO identity change on a refusal or a missing `access_token`; then `persistSession({ accessToken, refreshToken: null })` (memory only, legacy storage scrubbed), `saveProfile({})` BEFORE `fetchProfile()` (a failed read leaves `{}` and fails closed), then `$router.push('/app/dashboard')`. The banner is consumed from Layout, not re-ported or re-mounted.
- **Admin Status card (orchestrator addition, closes the gap 06-04 surfaced):** in `pane-admin`, above the Open Admin Console card, the frozen b-card with Username, Owner ID in a `<code>` plus the copy button (reusing the Account tab's `copyToClipboard`, which toasts "Copied to clipboard"), and an Admin row with a success `Yes` badge. The Admin tab keeps `v-if profile.admin === true`; the Notifications, Avatar and Account bodies are untouched.

## Verification

- `npx vitest run tests/logic/impersonation-residue.spec.js`: 10 passing.
- `yarn test:unit`: green (18 vitest files, 271 tests; source contract, stores contract, drift guard 13/13, CSP check OK). `yarn build` green.
- `admin-impersonation.spec.js` (Cypress, via `run-oracle.sh`): 14 passing, zero `[Vue warn]` (fail-on-warn hook) and zero `securitypolicyviolation` (e2e.js afterEach).
- `profile-admin-local.spec.js`: 24 passing (21 before plus 3 new Admin Status cases). Frozen `profile.spec.js`: 7 passing (PROF-04 admin tab toggle included).
- Full shared `admin.spec.js` through `run-oracle.sh`: 4 pending, 0 failing. It SELF-SKIPS without `CYPRESS_ADMIN_USER` / `CYPRESS_ADMIN_PASS` (`HAS_ADMIN_CREDS` false), so it proves nothing here by itself. The real proof of ADMIN-01 (table, `Page 1 /`, Prev, Next), ADMIN-02 (confirm then revoke) and ADMIN-03 (hidden on admin rows, confirm then impersonate) is carried by the own specs above against stubbed envelopes; the shared spec still runs green wherever the admin credentials are set.
- `impersonation.spec.js` (banner, 06-04-era): 6 passing on rerun. One run showed "stay visible across /app navigation" failing and passed in isolation and on rerun; it fires only on the first cold compile of the lazy Devices chunk and does not touch AdminUsers or Profile (see Deferred Issues).
- The plan's `<verify>` lines use `CYPRESS_grep=` which does not narrow under Cypress 16; `--expose grep=` was used for the mutation run and the unscoped file runs for the rest.

### Own-spec coverage

| Group | What it pins |
| --- | --- |
| Pagination | 3 rows give `Page 1 / 1` with Prev and Next disabled; 45 users give 20, 20, 5 across `Page 1 / 3`, `2 / 3`, `3 / 3` with the first and last row names and Prev/Next enablement; exactly 20 users stay on one page; the WR-02 empty-success envelope renders zero rows, `No users.`, no danger alert; hostile username and email render as inert text (no `img`, `window.__pwned` undefined) |
| Revoke | Cancel sends no DELETE; OK sends one DELETE to `/admin/session/<chosen owner>` and shows `Sessions revoked for alpha-user.`; a 403 shows the server text and no success |
| Impersonate | Impersonate absent on the admin row and present on others; Cancel sends no POST and keeps the admin session; a reply with no `access_token` shows the error, keeps the admin token and profile, and shows no banner |
| Enter | the profile store is `{}` at the first read carrying the impersonation token; the token is in Pinia memory and in neither web storage under any key; the victim profile loads; the banner shows `Impersonating alpha-user`; the Admin nav item is gone for the non-admin |
| Exit, cookie gone | back on `#/login` with auth tokens and user `null`, profile `{}`, neither token nor victim owner/email anywhere in the stores or storages, no banner, and no request leaves with the impersonation token after the click |
| Exit, cookie valid | the admin is re-hydrated: a session token with no `impersonator_owner` claim, not the impersonation token, the admin profile (not the victim), no `alpha` anywhere in the profile slice |
| Vitest store round-trip | the real `confirmImpersonate` and the real banner `exit` against the real auth, profile and admin stores: order (mint then profile read), profile `{}` at the read, token in the store and the client, storage `setItem` never called, fails closed on a failed read, no identity change on a missing token or refusal or a declined confirm, Exit clears both tokens and the client token, the profile and the expiry timer (`getTimerCount() === 0`), single-fire exit, `persistSession` with no token clears the session |
| Admin Status | admin render with username, owner id, `Yes` badge, copy writes exactly the owner id and toasts; non-admin has neither the tab nor the card; a hostile owner id is literal text |

### Mutation sanity

Applied one at a time to a scratch edit and restored from a saved copy (`git diff` and a `MUT` grep confirm the committed file is clean):

- Skip `saveProfile({})` on enter (AdminUsers): vitest 3 failing (the order case, the fail-closed case, the post-failed-read Exit case); Cypress `swap the identity on enter` failing. This is the residue invariant; the specs go red.
- Skip `saveProfile({})` in the banner `exit`: vitest `Exit clears both tokens ... profile` failing (banner file restored with `git checkout`, `git status` clean).
- Skip the admin directory reset on enter: vitest 2 failing (enter and Exit cases), and the Cypress Exit case failed on it before the fix.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] The admin user directory survived enter and Exit**
- **Found during:** Task 3 (the Cypress Exit residue case)
- **Issue:** the admin store's `users` (every account's username, email, owner id and last login, loaded for the admin) stayed in Pinia through the impersonated session and after Exit to `/login`. The frozen Vuex page never cleared it, but D-04 says no admin Pinia store slice may bleed across the boundary, and the residue spec's flattened-state check caught it.
- **Fix:** `useAdminStore().$patch({ users: [] })` in `confirmImpersonate`, after `saveProfile({})` and before the impersonated read. Only AdminUsers.vue changed (the banner and stores are untouched); the empty list renders through the `|| []` guard.
- **Files modified:** `vue/next/src/pages/AdminUsers/AdminUsers.vue`, plus the vitest spec seeding and asserting it
- **Commit:** `b209352`

**2. [Rule 3 - Blocker] `CYPRESS_grep=` does not narrow under Cypress 16**
- Used `--expose grep=` for the mutation run; no file changed.

**3. [Scope] Commit messages wrapped for commitlint**
- The enter-flow commit was rejected twice by the `commit-msg` hook (subject then body-line length) and recommitted with hooks on, shorter. No `--no-verify`.

### Scope notes

- `vue/src`, `vue/tests`, `vue/scripts`, any `.cjs` spec, `router.js`, `main.js`, `package.json`, `pins.cjs`, `vite.config.js`, the ImpersonationBanner, the History files and 06-04's Notifications, Avatar and Account bodies are untouched. `.planning/state.json` and `last_session.md` left alone; ROADMAP.md not modified; REQUIREMENTS.md left Pending (no `requirements.mark-complete`; the frontmatter `requirements-completed` is empty on purpose).
- `vue/next/cypress/screenshots/` is empty (failure artifacts from the two red runs were deleted).

## Deferred Issues

- **Other page stores are not reset at the boundary.** Items the admin loaded earlier in the same tab (devices, apikeys, repositories, rsakeys, stats and similar) are not cleared on enter, as in the frozen Vuex code; each page refetches on mount. The residue specs cover the stores the invariant names (auth, profile) plus the admin directory. Resetting every slice would be a wider change than strict parity allows; flagging it for the verifier and for a later hardening decision (an enter-time reset of all data stores).
- `impersonation.spec.js` "stay visible across /app navigation" failed once on a cold first run and passed on reruns and in isolation (lazy Devices chunk compile on a fresh Vite server). Not caused by this plan; it is not in a file this plan touched.

## Known Stubs

None.

## Threat Flags

None new. T-06-08 (high) mitigated and proven: profile reset to `{}` before the impersonated read and before `/login`, token in memory only (never in either web storage), `clearSession` wipes tokens and the expiry timer, the banner exit fires once, and both residue specs go red when a reset is skipped. T-06-09 mitigated: text interpolation only, `|| []` renders zero rows on an empty-success envelope, hostile fields render inert. T-06-SC: no packages installed. The owner id is rendered at parity in the Admin Status card and never logged.

## Self-Check: PASSED

- Created files exist: `vue/next/cypress/integration/admin-impersonation.spec.js`, `vue/next/tests/logic/impersonation-residue.spec.js`.
- Commits reachable from HEAD: `1fa7f93`, `8a96d2b`, `b209352`, `d39e16c`.
