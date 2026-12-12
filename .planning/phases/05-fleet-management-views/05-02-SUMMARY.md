---
phase: 05-fleet-management-views
plan: 02
subsystem: ui
tags: [vue3, vue-router, router-guard, security, lazy-routes, stubs, platform-bullet]

requires:
  - phase: 05-fleet-management-views
    provides: "05-01 tracer (List, Channels, lazy route style), 05-03 deps"
  - phase: 04-pinia-stores-ported-logic-tests
    provides: "admin-guard.spec.js harness, {} sentinel fail-closed profile check (T-04-10)"
provides:
  - "UNREG-01 closed: router guard decides auth and admin from route meta via to.matched"
  - "mixed-case admin-guard specs plus a route-meta coverage assertion"
  - "lazy routes for apikeys, repositories, rsakeys, enviros, devices and device/:udid onto minimal valid page stubs"
  - "shared PlatformBullet component with a render spec (DEV-01/02)"
affects: [05-04, 05-05, 05-06, 05-07, 05-09, 05-10]

actuals:
  tokens: 18000
  tasks: 3
  commits: 3
plan_head_before: 2c8f92a22ac8f874b61690b95c99e3d2b174d8a3
plan_head_after: 65bc018490b95e8d684ed6b30792eb60e08b5495

tech-stack:
  added: []
  patterns:
    - "Route gating by meta: meta.requiresAuth on the /app parent, meta.admin on admin/users; guard reads to.matched.some(...)"
    - "Page stub: Options-API SFC with breadcrumb + page-title only; the page plan overwrites the file, router.js is never touched again"

key-files:
  created:
    - vue/next/src/components/PlatformBullet/PlatformBullet.vue
    - vue/next/tests/logic/platform-bullet.spec.js
    - vue/next/src/pages/Apikeys/Apikeys.vue
    - vue/next/src/pages/Repositories/Repositories.vue
    - vue/next/src/pages/Rsakeys/Rsakeys.vue
    - vue/next/src/pages/Enviros/Enviros.vue
    - vue/next/src/pages/Devices/Devices.vue
    - vue/next/src/pages/Devices/DeviceDetail.vue
  modified:
    - vue/next/src/router.js
    - vue/next/tests/logic/admin-guard.spec.js

key-decisions:
  - "No sensitive:true on the router: it would send mixed-case URLs to the 404 catch-all, a parity change (RESEARCH). Case-insensitive matching is kept and the gate follows the matched records instead."
  - "ADMIN_PATHS stays verbatim although the guard no longer reads it, because tests/unit/boot-contract.mjs asserts that exact line."
  - "Stubs carry the UI-SPEC breadcrumb and title frame only; DeviceDetail shows the udid route param (template-escaped) in breadcrumb and title."

patterns-established:
  - "Meta coverage assertion: every router record whose path is /app/admin* must carry meta.admin, so a future admin route cannot silently skip the gate."

requirements-completed: []
status: complete
duration: 25min
completed: 2026-12-12
---

# Phase 5 Plan 02: Routing slice, UNREG-01 and PlatformBullet Summary

**The router guard now decides auth and admin from `to.matched` route meta instead of case-sensitive `to.path.startsWith`, closing UNREG-01. Every Phase-5 route lazy-loads a minimal stub page, and the shared `PlatformBullet` is ported.**

## Accomplishments

- **UNREG-01 (T-05-03, T-05-04):** `meta: { requiresAuth: true }` on the `/app` parent and `meta: { admin: true }` on `admin/users`. The guard keeps `PUBLIC_PATHS.includes(to.path)` first, then `to.matched.some(r => r.meta.requiresAuth === true)`, the existing hydrate check, then `to.matched.some(r => r.meta.admin === true)` gating `isAdminSession()`. `PUBLIC_PATHS` is verbatim and the `{}`-sentinel fail-closed behavior is unchanged (the existing sentinel tests pass untouched).
- **Mixed-case specs (9 new cases in `admin-guard.spec.js`):** `/APP/devices` with no token goes to `/login`; `/app/ADMIN/users` and `/APP/ADMIN/USERS` as non-admin go to `/app/dashboard` with `getCalls` equal to `['/profile']`; `/App/Admin/Users` as admin is allowed with exactly one `/profile`; the sentinel stays fail-closed for a mixed-case admin path; `/APP/Devices` makes zero `/profile` calls; `/LOGIN` falls through and renders Login; `PUBLIC_PATHS` is exactly the four paths; every `/app/admin*` record has `meta.admin` and `Layout` carries `meta.requiresAuth`.
- **Mutation sanity (recorded as the plan requested):** reverting the two guard lines to `to.path.startsWith('/app')` and `to.path.startsWith('/app/admin')` turned 5 of the new cases red (`/APP/devices` no token, `/app/ADMIN/users`, `/APP/ADMIN/USERS`, `/App/Admin/Users`, the mixed-case sentinel case), 18 stayed green. Restoring the meta guard returned all 23 to green.
- **Lazy routes and stubs:** `Apikeys`, `Repositories`, `Rsakeys`, `Enviros`, `Devices`, `DeviceDetail` are `() => import('@/pages/<Dir>/<File>.vue')`. The six stubs are valid Options-API SFCs (breadcrumb plus `page-title` only, no behavior). Channels (05-01) was left alone. Each built as its own chunk of about 0.5 kB.
- **PlatformBullet:** ported verbatim from the frozen tree (one `span.platform-bullet.platform-<key>`, label from `platformInfo()`). A new `platform-bullet.spec.js` server-renders the real SFC: exact markup for `arduino:esp8266`, the `python` alias, and an empty, undefined, unknown and hostile string all render the lower-case `unknown` label, never the raw value, and no `Platform:` text.

## Verification

- `cd vue/next && npx vitest run tests/logic/admin-guard.spec.js`: 23/23.
- `cd vue/next && yarn test:unit` (build-env, source contract, pins, boot-contract, stores contract, CSP, drift guard, then vitest): green, 14 files, 200 tests.
- `NODE_ENV=production yarn build`: green; `yarn test:contract` (source 0 violations, dist-contract, CSP dist): green.
- `cd vue && node scripts/check-vue2-constructs.cjs`: 0 constructs.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Task 1 commit dropped the ADMIN_PATHS line that boot-contract.mjs asserts**
- **Found during:** Task 2 (first `yarn test:unit`)
- **Issue:** I removed the now-dead `ADMIN_PATHS` constant in the guard commit; `tests/unit/boot-contract.mjs` asserts the verbatim `ADMIN_PATHS = ['/app/admin']` line, and the plan said to leave it.
- **Fix:** restored the line with a comment explaining it is no longer read by the guard. Commit 7589f5d alone therefore fails `boot-contract.mjs`; the fix lands in 9fd831c. The admin-guard spec passes at both commits.
- **Files modified:** vue/next/src/router.js
- **Commit:** 9fd831c

**2. [Rule 2 - Missing verification] Added `platform-bullet.spec.js`**
- The plan only said "PlatformBullet renders". There is no component-mount infra, so a small SSR render spec through the real SFC gives the done criterion an executable check.
- **Commit:** 65bc018

**3. Commit grouping:** Tasks 2 and 3 share `router.js`, so the route swap and all six stubs are one commit (9fd831c, a build-green unit) and PlatformBullet is its own commit (65bc018). The first Task 1 commit attempt was rejected by commitlint (subject body line over the limit); the retry with shorter lines passed with hooks on, no `--no-verify`.

## Behavior note for reviewers

An unauthenticated user opening an unknown path under `/app` (for example `/app/nope`) now lands on the 404 Error page instead of `/login`, because the catch-all record carries no `requiresAuth` meta. No auth-protected page is reachable, so this is not a bypass, but it is a small parity delta from the old `startsWith('/app')` rule. Closing it would mean a dedicated `/app/:pathMatch(.*)*` route, a routing change left for a later decision. No spec in either tree asserts the old behavior.

## Known Stubs

All six are intentional and resolved by the named plans (no data wired, page-title frame only):

| File | Resolved by |
|------|-------------|
| vue/next/src/pages/Apikeys/Apikeys.vue | 05-04 |
| vue/next/src/pages/Repositories/Repositories.vue | 05-05 |
| vue/next/src/pages/Rsakeys/Rsakeys.vue | 05-06 |
| vue/next/src/pages/Enviros/Enviros.vue | 05-07 |
| vue/next/src/pages/Devices/Devices.vue | 05-09 |
| vue/next/src/pages/Devices/DeviceDetail.vue | 05-10 |

## Threat Flags

None. No new endpoints, auth paths or file access were added; the two gating threats (T-05-03, T-05-04) are mitigated and covered by the specs above.

## Self-Check: PASSED

- Created files exist: PlatformBullet.vue, platform-bullet.spec.js, the six page stubs.
- Commits 7589f5d, 9fd831c, 65bc018 are on `thinx-staging`.
- ROADMAP.md and REQUIREMENTS.md untouched; no frozen-tree (`vue/src`, `vue/tests`, `vue/scripts`) or `.cjs` edits; `main.js` untouched.
