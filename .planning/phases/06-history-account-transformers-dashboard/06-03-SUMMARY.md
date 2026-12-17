---
phase: 06-history-account-transformers-dashboard
plan: 03
subsystem: ui
tags: [vue3, pinia, bootstrap-vue-next, profile, admin, tabs, vue-router, cypress, tracer]

requires:
  - phase: 06-history-account-transformers-dashboard
    provides: "06-01 AppTabs v-model:id mechanism and the stable-object-prop rule"
  - phase: 04-store-migration
    provides: "useProfileStore, useAdminStore (fetchUsers raw result, networkError throw)"
  - phase: 05-page-ports
    provides: "AppAlert wrapper and the meta.admin + to.matched router guard (UNREG-01 fix)"
provides:
  - "vue/next Profile page: five tabs bound by id, working Profile-tab save, load-error state, Admin tab removed from the DOM for non-admins"
  - "vue/next AdminUsers page: users-table skeleton with the fetchUsers || [] empty-success guard"
  - "Profile and AdminUsers routes lazy-load the real pages (meta.admin untouched)"
  - "profile-admin-local.spec.js: 9 cases pinning the tab frame, empty-success guard and the non-admin block"
affects: [06-04, 06-05]

actuals:
  tokens: 4250
  tasks: 3
  commits: 2
plan_head_before: d797888ef08312460fecf19d01cc8b6859647386
plan_head_after: 30d5285a145bab57fa86a6a09696c1ab21e08851

tech-stack:
  added: []
  patterns:
    - "Profile tabs: <AppTabs v-model:id=activeTabId> with a plain data() string (no route binding), explicit AppTab ids, and every title-link-attributes object held in data()"
    - "Conditional tab: <AppTab v-if=... id=...> inside AppTabs; AppTabs flattens the falsy v-if comment away, so sibling ids never shift"
    - "Admin table: users() computed returns this.getUsers() || [] over a mapState getter mapped in methods:"

key-files:
  created:
    - vue/next/src/pages/Profile/Profile.vue
    - vue/next/src/pages/AdminUsers/AdminUsers.vue
    - vue/next/cypress/integration/profile-admin-local.spec.js
  modified:
    - vue/next/src/router.js

key-decisions:
  - "Profile tabs use a plain activeTabId in data() (no route), because the frozen Profile has one route and no per-tab URL; the 06-01 activeTabId get/set computed is only needed when tabs map to routes."
  - "Tab bodies for Notifications, Avatar and Account are empty shells carrying the frozen pane-* data-cy hooks; 06-04 fills them inside the same AppTab elements."
  - "Actions column in AdminUsers renders an empty cell; 06-05 adds Revoke / Impersonate and the Prev/Next pagination."

patterns-established:
  - "Template for 06-04: add bodies inside the existing AppTab ids; keep new object-valued props in data()."
  - "Template for 06-05: extend users() / the row cells; keep the || [] guard and the single admin store import."

requirements-completed: []
status: complete
---

# Phase 6 Plan 03: Profile tab frame and AdminUsers table (6b tracer) Summary

**Profile now renders five tabs bound by id with a working Profile-tab save and an Admin tab that is absent from the DOM for non-admins, and AdminUsers renders the users-table with the `|| []` empty-success guard behind the existing meta.admin route block.**

## Performance

- Tasks: 3 (1 tracer, 1 tdd, 1 auto); tasks 2 and 3 share one spec file and landed in one commit
- Commits: `77c73df` (feat: both pages and router), `30d5285` (test: local spec)
- Files: 3 created, 1 modified (all under `vue/next/`)

## Accomplishments

- `Profile.vue`: breadcrumb and `.page-title` "My Profile", dismissible danger/success `AppAlert`s, centered "Loading...", a non-dismissible `profile-load-error` that replaces the tabs when `fetchProfile` throws (no stale form). `AppTabs v-model:id="activeTabId"` holds five `AppTab`s with ids `profile`, `notifications`, `avatar`, `account`, `admin` and the frozen `tab-*` hooks (title-link objects in `data()`), `pane-*` hooks on an inner div (History pattern). The Profile tab is the full form (First/Last name, Mobile Phone `type=tel`, Timezone) and `saveProfile` sends only the form's keys, nulls the legacy `info.timezone`, reloads on `refreshed:false`, and reports "Profile updated." / "Failed to update profile.". The Admin tab is `v-if="profile && profile.admin === true"` and carries the "Open Admin Console" link.
- `AdminUsers.vue`: `page-top-line` heading `admin-users-title`, alerts, "Loading users…", plain `table.table-striped[data-cy=users-table]` with the six frozen columns and a `user-row` per user, "No users." empty row, "Failed to load users." on a thrown network error. `users()` returns `this.getUsers() || []` (WR-02).
- `router.js`: `Profile` and `AdminUsers` use `() => import(...)`; `meta: { admin: true }` and the guard are unchanged.
- `profile-admin-local.spec.js`: five tabs by data-cy for an admin; tab switch by id both ways; Admin tab and pane absent (not hidden) and exactly 4 `[role=tab]` for a non-admin; network failure replaces the tabs with the load error; three users render as rows; empty `{success:true}` renders zero rows, "No users." and no `.alert-danger`; network failure shows "Failed to load users."; non-admin direct visit redirects to `#/app/dashboard`; admin reaches the route.

## Verification

- `profile.spec.js` scoped `--expose grep='PROF-01; PROF-06'` -> 3 passing (load without JS errors, display + save, header link), 4 pending (the other cases are not selected).
- `profile-admin-local.spec.js` -> 9 passing, zero `[Vue warn]` (fail-on-warn hook), zero `securitypolicyviolation` (e2e.js listener).
- `admin.spec.js` scoped `--expose grep='ADMIN-01'` -> 4 pending: the shared suite skips itself without `CYPRESS_ADMIN_USER` / `CYPRESS_ADMIN_PASS` (`HAS_ADMIN_CREDS`), so it asserts nothing here. The users-table, row rendering and empty-success guard are proven by the local spec instead. With live admin credentials ADMIN-01 will fail until 06-05, because it also asserts "Page 1 /" and Prev/Next, which this plan deliberately does not render.
- `yarn test:unit` green (17 vitest files, 261 tests; source contract, stores contract, drift guard 13/13, CSP checks OK). `yarn build` green.

### Mutation sanity

| Mutation | Result |
| --- | --- |
| `users()` returns `this.getUsers()` (guard removed) | empty-success case fails |
| Admin `AppTab` loses its `v-if` | non-admin tab-absent case fails |
| (both applied together) | exactly those 2 of 9 cases fail, 7 pass |

Both mutations reverted from saved copies; the files are back to the committed content and all 9 cases were green before the mutation run.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocker] `CYPRESS_grep=` replaced by `--expose grep=`**
- **Issue:** the plan's `<verify>` uses `CYPRESS_grep='...'`, which does not narrow under Cypress 16 (known from 06-01/06-02, and given in the dispatch).
- **Fix:** ran `--expose grep='PROF-01; PROF-06'` and `--expose grep='ADMIN-01'`. No file changed.

**2. [Rule 1 - Bug] `saving` reset in a `finally` on save**
- **Issue:** the frozen `saveProfile` resets `saving` after the await with no `try`, so a rejected `updateProfile` would leave the button stuck on "Saving...".
- **Fix:** `try { ... } finally { this.saving = false; }`; behavior on success and refusal is identical. Commit `77c73df`.

**3. Notifications / Avatar / Account bodies not ported (plan scope)**
- The plan builds only the Profile tab for the tracer. Those three tabs render empty `pane-*` divs; account-delete, GitHub token, avatar and notifications are 06-04. The Admin tab holds only the "Open Admin Console" card (no Admin Status/Owner ID copy table); 06-04 completes it.

**4. Plan's Task 3 landed with Task 2**
- Both write one spec file; the route-block case was written alongside the others and committed once (`30d5285`).

### Scope notes

- `vue/src`, `vue/tests`, `vue/scripts`, any `.cjs` spec, `main.js`, `package.json`, `pins.cjs`, `vite.config.js`, ImpersonationBanner and the History files are untouched. `.planning/state.json` and `last_session.md` left alone; ROADMAP.md not modified; REQUIREMENTS.md left Pending (no `requirements.mark-complete`).
- No Cypress screenshot artifacts remain (`vue/next/cypress/screenshots/` is empty).

## Deferred Issues

- Shared `admin.spec.js` cannot run locally without live admin credentials; ADMIN-01's pagination assertions turn green when 06-05 adds client-side pagination.

## Known Stubs

- `vue/next/src/pages/Profile/Profile.vue`: the Notifications, Avatar and Account `pane-*` divs are empty and the Admin pane has only the console link. Intentional tracer scope, resolved by 06-04.
- `vue/next/src/pages/AdminUsers/AdminUsers.vue`: the Actions cell is empty and there are no pagination controls; resolved by 06-05.

## Threat Flags

None. T-06-04 mitigated: the Admin tab is DOM-removed for non-admins and `/app/admin/users` redirects a non-admin to the dashboard (both pinned by the local spec; the API stays the authority, and PROF-04's full non-admin negative against a live account is deferred at v1.999). T-06-09 mitigated: user fields render through text interpolation only (no `v-html`) and the `|| []` guard turns an empty-success envelope into zero rows. T-06-SC: no packages installed.

## Self-Check: PASSED

- FOUND: vue/next/src/pages/Profile/Profile.vue
- FOUND: vue/next/src/pages/AdminUsers/AdminUsers.vue
- FOUND: vue/next/cypress/integration/profile-admin-local.spec.js
- FOUND commits: 77c73df, 30d5285
