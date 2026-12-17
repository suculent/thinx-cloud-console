---
phase: 04-pinia-stores-ported-logic-tests
plan: 06
subsystem: testing
tags: [pinia, stores, state, structure-gate, admin-guard, dual-suite, vitest]

requires:
  - phase: 04-pinia-stores-ported-logic-tests
    provides: "04-01..04-05: all 14 required stores ported, vitest harness, freshPinia and fake-fetch helpers"
provides:
  - "tests/unit/stores-contract.mjs: V11 structure gate with a seeded-red --selftest, wired into test:unit"
  - "tests/logic/admin-guard.spec.js: V6 fail-closed proof through the real router.js (14 tests)"
  - "tests/logic/shell-stores.spec.js: profile and layout logic folded from stores.mjs into Vitest (9 tests)"
affects: [05-shell-pages, 06-dashboard, 06-history]

actuals:
  tokens: 5500
  tasks: 3
  commits: 3
plan_head_before: 6a23f6b
plan_head_after: 2b0e65b

key-files:
  created:
    - vue/next/tests/unit/stores-contract.mjs
    - vue/next/tests/logic/admin-guard.spec.js
    - vue/next/tests/logic/shell-stores.spec.js
  modified:
    - vue/next/package.json
    - vue/next/src/components/Notifications/Notifications.vue
  deleted:
    - vue/next/tests/unit/stores.mjs

key-decisions:
  - "The gate keys on defineStore( presence and does not special-case build.js: 15 ids exist, the 14 required are asserted, build (Phase 3) passes the factory rule on its own, and auth-storage.js / logPaging.js are excluded naturally."
  - "A profile of {} in the admin-guard spec is treated as the sentinel (it triggers the /profile fetch), not as a zero-fetch loaded non-admin. The plan's behavior block lists {} next to the loaded non-admin cases, but the guard's own contract (router.js isAdminSession) fetches whenever the profile is empty. The zero-fetch cases are false, 'true', 1, {} as the admin value, and a profile with no admin flag."

patterns-established:
  - "Real-router spec: vi.resetModules per scenario, stub location/history/window/document before the dynamic import of pinia.js and router.js, install the Api plugin and createApp({}).use(pinia), then assert both the outcome and the recorded $get calls."

requirements-completed: []
status: complete
completed: 2026-12-11
---

# Phase 4 Plan 06: Structure gate and admin-guard proof Summary

**A comment-stripped structure gate asserts the 14 Pinia store ids with factory state and no residual Vuex import, and a real-router spec proves the admin guard fails closed on the `{}` profile sentinel with the `/profile` fetch asserted.**

## Accomplishments

- `stores-contract.mjs` (plain Node, no app imports) asserts: all 14 required `defineStore` ids each defined by exactly one `src/stores/*.js`; no `vuex` import specifier anywhere in `src/**/*.{js,vue}` (specifiers only, so the byte-locked comment in `auth-storage.js` cannot trip it); a `state: () =>` factory in every `defineStore` module; no `mutations:` key; no module-top-level `use*Store(` call; `pinia.use(` before `app.use(pinia)` in `main.js`. Its `--selftest` builds six seeded-red fixtures (missing id, vuex import, object-literal state, mutations key, top-level store call, boot-order inversion), all caught, plus a clean fixture (with comments naming the old library) that passes. Wired into `test:unit` right after `boot-contract.mjs`; `vitest run` stays last.
- `admin-guard.spec.js` drives the real `router.js` (14 tests). Fail-closed paths: a network failure, a rejecting `$get`, a refused reply, and a loaded non-admin reply each redirect `/app/admin/users` to `/app/dashboard`, and each asserts `getCalls` equals `['/profile']`, so a swallowed TypeError cannot produce a false pass. A fetched admin passes. A loaded profile is decided with zero fetches: admin passes; `{admin:false}`, `{admin:'true'}`, `{admin:1}`, `{admin:{}}` and a profile with no flag all redirect. A non-admin route never consults the profile. `auth.logout()` resets the profile to `{}`; `clearSession()` alone leaves it unchanged.
- `shell-stores.spec.js` transcribes the profile (sentinel, `fetchProfile` success/empty/refused/networkError, `updateProfile` `refreshed:false`) and layout assertions from `stores.mjs` into Vitest. `tests/unit/stores.mjs` is deleted and its `test:unit` entry removed.
- `Notifications.vue` port comment reworded in Pinia terms; no case-insensitive `vuex` or `Vue.set` match remains in that file (comment-only change).

## Verification

- `cd vue/next && node tests/unit/stores-contract.mjs --selftest && node tests/unit/stores-contract.mjs`: exit 0 (14 ids).
- `cd vue/next && yarn test:unit` (plain, no `--ignore-engines`): exit 0, 12 Vitest files and 173 tests, none from cypress.
- `cd vue && LC_ALL=C yarn test:unit`: exit 0, no `not ok` lines.
- `cd vue && node scripts/check-vue2-constructs.cjs`: exit 0, 0 constructs, enforcing.
- `main.js` was not edited; `ROADMAP.md` and `REQUIREMENTS.md` were not touched.

## Nyquist mutation-sanity check (V6)

In a throwaway run the `createApp({}).use(pinia)` line was deleted from the spec's setup. Five of the 14 tests then failed: every fail-closed/sentinel case, with `expected [] to deeply equal [ '/profile' ]` (the Api plugin never ran, `$api` was undefined, and the guard's try/catch swallowed the TypeError), and the "lets the fetched admin through" case redirected instead. The redirect assertion alone still held for the fail-closed cases, which is the false pass the plan warns about; it is the `getCalls` assertion that turns red, so that assertion is load-bearing. The spec was restored from a scratchpad copy (verified, `createApp({}).use(pinia)` present) and the fault was never staged or committed.

## Task Commits

1. Task 1 structure gate with selftest: `de4fcd2`
2. Task 2 admin-guard proof and stores.mjs fold: `2a6710f`
3. Task 3 Notifications.vue comment reword: `2b0e65b`

## Deviations from Plan

### Auto-handled

**1. [Plan inconsistency] `{}` listed as a zero-fetch loaded non-admin.** The plan's behavior block says `{}` redirects "with ZERO `$get` calls", but the guard fetches whenever the profile is empty (that is the sentinel). The spec asserts the real contract: `{}` is the sentinel and fetches `/profile` (covered by the fail-closed cases); the zero-fetch non-admin matrix uses `false`, `'true'`, `1`, `{}` as the admin value, and a missing flag on a non-empty profile. No source change.

**2. [Plan acceptance check not literally satisfiable] frozen `.cjs` diff against `vue2-frozen`.** `git diff --name-only vue2-frozen..HEAD -- 'vue/tests/unit/*.cjs'` prints `close-out-v118.cjs` and `device-list-parity.cjs`. Both changed in commits `c9aacb6` (esp-idf platform tests, #589) and `7b2c2be` (Devices row action relabel), dated 2026-12-10, which predate every Phase 4 commit. No Phase 4 commit (138860b onward) touched `vue/src`, `vue/tests` or `vue/scripts`; no `.cjs` spec was edited by this plan. The frozen suite is green as it stands.

Otherwise the plan executed as written. The commit-msg hook (commitlint) rejected one over-long body line on the first Task 1 attempt; the message was shortened and re-committed with hooks, no `--no-verify`.

## Known Stubs

None.

## Threat Flags

None. T-04-10 (admin guard) is mitigated by `admin-guard.spec.js` with the `/profile` call asserted; T-04-11 by the structure gate.

## Self-Check: PASSED

- FOUND: vue/next/tests/unit/stores-contract.mjs, vue/next/tests/logic/admin-guard.spec.js, vue/next/tests/logic/shell-stores.spec.js
- MISSING AS INTENDED: vue/next/tests/unit/stores.mjs (deleted)
- FOUND commits: de4fcd2, 2a6710f, 2b0e65b
