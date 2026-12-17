---
phase: 06-history-account-transformers-dashboard
plan: 04
subsystem: ui
tags: [vue3, pinia, bootstrap-vue-next, profile, avatar, notifications, github-token, delete-account, cypress]

requires:
  - phase: 06-history-account-transformers-dashboard
    provides: "06-03 Profile five-tab frame with notifications/avatar/account pane shells"
  - phase: 04-store-migration
    provides: "useProfileStore (updateProfile, uploadAvatar, deleteAccount, linkGitHubToken), useAuthStore.logout"
  - phase: 05-page-ports
    provides: "AppCheckbox, AppAlert, confirm(), copied() wrappers"
provides:
  - "Profile Notifications tab: three AppCheckbox toggles with the frozen mutual exclusion, saving only the notifications key"
  - "Profile Avatar tab: inline b-form-file reading the File from @update:model-value, base64 preview and upload, static-imported fallback image"
  - "Profile Account tab: owner-id copy toast, masked one-time GitHub token linking with the verbatim per-code message map, Delete Account confirm then delete then logout teardown then /login"
  - "21-case profile-admin-local.spec.js (12 new) and the full shared profile.spec.js green"
affects: [06-05]

actuals:
  tokens: 6500
  tasks: 3
  commits: 3
plan_head_before: 20b1edc56552a08794e7fdfb764d8e4ac2508d9a
plan_head_after: c8c809ce70d7c2991cf084b6e82ce94edeae2e13

tech-stack:
  added: []
  patterns:
    - "b-form-file inline: :model-value + @update:model-value, handler reads its argument (File | File[] | null), never event.target.files"
    - "Static asset: import defaultAvatar from '@/assets/thinx/default_avatar_sm.png' (Vite URL string), no require()"
    - "Delete teardown: await confirm() -> await deleteAccount() -> await authLogout() -> $router.push('/login'), the auth store logout being the same chokepoint as Header.vue"
    - "Order-proof Cypress pattern: a late-registered pass-through cy.intercept records every API call and flips a logged-out flag that makes POST /session/token answer 401, as the server would"

key-files:
  created:
    - vue/next/cypress/fixtures/api/avatar.png
  modified:
    - vue/next/src/pages/Profile/Profile.vue
    - vue/next/cypress/integration/profile-admin-local.spec.js

key-decisions:
  - "Avatar b-form-file stays inline (no AppFile wrapper), per the planner decision; it uses :model-value plus @update:model-value so the page never depends on a native change Event."
  - "The GitHub token is cleared in a finally block right after the request settles, so it is also gone when the request throws."
  - "The frozen Account tab and Admin Status table are ported as in the frozen page, except that the Admin tab keeps its 06-03 content (console link card); the Admin Status table with the owner-id copy is not part of this plan's scope (Notifications/Avatar/Account)."

patterns-established:
  - "Template for 06-05: none consumed; AdminUsers is untouched."

requirements-completed: []
status: complete
---

# Phase 6 Plan 04: Profile Notifications, Avatar and Account (6b) Summary

**Profile is now complete at strict parity: Notifications save only the notifications key, the Avatar tab reads its File from b-form-file's model value, and the Account tab links a one-time GitHub token and deletes the account through confirm, delete, logout teardown, then /login.**

## Performance

- Tasks: 3 (2 auto, 1 tdd)
- Commits: `cacd304` (feat: notifications and avatar), `0872d98` (feat: account tab and delete flow), `c8c809c` (test: local spec)
- Files: 1 created (fixture copy), 2 modified, all under `vue/next/`

## Accomplishments

- **Notifications:** `AppCheckbox` for `notif-all`, `notif-important`, `notif-info`. `@change` receives the new boolean (the wrapper's contract), so the frozen `notificationChanged(kind, selected)` runs unchanged: choosing "all" clears the other two, choosing either of them clears "all", and unchecking does nothing. `saveNotifications` sends `updateProfile({ notifications: { all, important, info } })` only (35 WR-04); form hydration and the load-failure reset include the three flags.
- **Avatar:** `<b-form-file :model-value="avatarFile" accept="image/jpeg,image/png" data-cy="avatar-file" :disabled="avatarUploading" @update:model-value="onAvatarFileChange">`. The handler takes the argument, accepts a File or File[] (first entry) or null, reads it with `FileReader.readAsDataURL`, and keeps the part after the comma as `avatarB64`. `Save Avatar` (`data-cy=save-avatar`, disabled until a file is chosen or while uploading, "Uploading..." label) posts it through `uploadAvatar`, reloads on `refreshed:false`, shows "Avatar updated." and clears both the File and the base64. `avatarSrc` is `avatarDataUri(profile.avatar) || defaultAvatar`, a static import.
- **Account:** Account Details card (username, email, owner id in `<code>`, copy link calling `copied()`), GitHub Access Token card (verbatim copy, scopes help text with `data-cy=github-token-scopes`, masked `type=password` input, "Validate & link"), Delete Account card (`border-variant` is the frozen danger card; the button keeps `data-cy=delete-account`). `linkGitHub` ports the success text builder and the per-code message map verbatim (including the em dash and the Phase 40 D-03 sentence). An unmapped code never reaches the UI.
- **Delete teardown:** `confirm(message, { title: 'Delete Account', okVariant: 'danger', okTitle: 'Yes, delete my account', size: 'sm' })`, then `deleteAccount()`, then `authLogout()` (the auth store `logout`: GET /logout, `clearSession`, profile store reset), then `$router.push('/login')`. A refused delete shows "Failed to delete account." (or the server message) and neither logs out nor navigates.

## Verification

- Full shared `profile.spec.js` (no grep): 7 passing, 0 failing, 0 pending (PROF-01, 02, 03, 04, 05, 06).
- `profile-admin-local.spec.js`: 21 passing (9 from 06-03, 12 new); zero `[Vue warn]` (fail-on-warn hook) and zero `securitypolicyviolation` (e2e.js afterEach) in every case.
- `yarn test:unit`: green (17 vitest files, 261 tests; source contract, stores contract, drift guard 13/13, CSP check OK). `yarn build` green.
- The plan's `<verify>` commands use `CYPRESS_grep=`, which does not narrow under Cypress 16; the equivalent `--expose grep='PROF-02; PROF-03'` and `--expose grep='PROF-05'` runs were used and passed, followed by the unscoped run.

### New local cases

| Group | What it pins |
| --- | --- |
| Avatar | Save disabled until a file is chosen and `accept` kept; the selected File reaches the handler and the POST body is exactly `{ avatar: <fixture base64> }`; the button disables again after saving; the default image URL is used when the profile has no avatar |
| Notifications | "all" versus the narrower choices are mutually exclusive both ways; the POST `info` has exactly one key, `notifications`, with the three booleans |
| GitHub token | token sent once, input is `type=password`, value is empty after submit and the token string is nowhere in `body` text; `github_token_missing_scope` shows the verbatim message in a danger alert and still clears the token; an unmapped code shows the generic sentence and not the code |
| Inert text | a profile whose username, owner and email are `<img src=x onerror=...>` renders as literal text, no `img` element appears in the pane, and `window.__pwned` stays undefined |
| Delete | Cancel: no DELETE, no logout, still on `#/app/profile`. OK: `DELETE /user`, then `GET /logout`, then `#/login`, with every call after the logout request unauthorized and no `/profile` read; the account pane is gone. Refused delete: error alert, stays on the page, no logout |

### Mutation sanity

Three mutations were applied together to a scratch edit of `Profile.vue` and the avatar, GitHub and delete groups were run (9 cases):

- `onAvatarFileChange` reads `event.target.files` instead of its argument
- `$router.push('/login')` moved before `authLogout()`
- `githubForm.token = ''` removed after submit

Result: 4 failing, 5 passing. The failures were the avatar base64 POST case, both GitHub token cases (clear-after-submit and failure code) and the ordered-delete case. The cancel, refused-delete, disabled-button and unmapped-code cases stayed green. The mutations were applied together, so each failing case is attributed to its mutation by what it asserts, not by a separate run.

Mutations were applied to a scratch edit of `Profile.vue`; the file was restored from a saved copy and `git diff` shows it identical to the committed version.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocker] `CYPRESS_grep=` replaced by `--expose grep=`**
- **Issue:** the plan's verify commands do not narrow under Cypress 16 (same as 06-01 to 06-03, and given in the dispatch).
- **Fix:** used `--expose grep='...'`; no file changed.

**2. [Rule 3 - Blocker] Shared avatar fixture was not reachable from the oracle's project root**
- **Issue:** the frozen `profile.spec.js` PROF-02 calls `selectFile('cypress/fixtures/api/avatar.png')`, a path relative to the Cypress project root. The frozen layout has that root at `vue/`; the Vue 3 oracle runs with root `vue/next`, so the file was not found (`fixturesFolder` points at `../cypress/fixtures`, which does not affect `selectFile` paths).
- **Fix:** added a byte-identical 68-byte copy at `vue/next/cypress/fixtures/api/avatar.png` (under `vue/next/**`, frozen tree untouched). `cy.fixture()` keeps reading from the shared folder, so there is no second source for fixture-API loads. Commit `cacd304`.

**3. [Rule 1 - Bug] Request-settle resets moved into `finally`**
- **Issue:** the frozen `saveNotifications`, `saveAvatar` and `linkGitHub` reset their busy flags (and the token) after the await with no `try`, so a rejected action would leave "Saving..." stuck and, worse, leave the one-time token in state.
- **Fix:** `try { ... } finally { ... }` in all three; success and refusal behaviour is identical. Commits `cacd304`, `0872d98`.

**4. [Scope] Commit message body wrapped for commitlint**
- The local spec commit was first rejected by the `commit-msg` hook (body line over 100 characters); the message was shortened and committed again with hooks on. No `--no-verify` anywhere.

### Scope notes

- `vue/src`, `vue/tests`, `vue/scripts`, any `.cjs` spec, `router.js`, `AdminUsers.vue`, the History files, `main.js`, `package.json`, `pins.cjs` and `vite.config.js` are untouched. `.planning/state.json` and `last_session.md` left alone; ROADMAP.md not modified; REQUIREMENTS.md left Pending (no `requirements.mark-complete`).
- The Admin tab still holds only the "Open Admin Console" card from 06-03; the frozen "Admin Status" table (username, owner-id copy, Admin badge) is outside this plan's Notifications/Avatar/Account scope and was not added.
- `vue/next/cypress/screenshots/` is empty (no failure artifacts remain).

## Deferred Issues

- The frozen Admin Status table on the Admin tab (see scope note) is not ported yet; it is not asserted by the shared `profile.spec.js` (PROF-04 only checks the tab link).

## Known Stubs

None in the files this plan changed. The Admin pane's reduced content is the item recorded under Deferred Issues.

## Threat Flags

None. T-06-05 mitigated: the avatar File is read from the model-value argument, `accept` is kept, and the local case proves the exact base64 is posted. T-06-06 mitigated: the token input is masked, cleared in `finally` right after submit, never rendered back or logged, and a local case asserts it is absent from the page text on success and on failure. T-06-07 mitigated: the confirm gate is preserved (cancel sends nothing), and the delete, logout, redirect order is pinned, with no authorized request after the logout call. T-06-SC: no packages installed.

## Self-Check: PASSED

- FOUND: vue/next/src/pages/Profile/Profile.vue
- FOUND: vue/next/cypress/integration/profile-admin-local.spec.js
- FOUND: vue/next/cypress/fixtures/api/avatar.png
- FOUND commits: cacd304, 0872d98, c8c809c
