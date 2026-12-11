---
phase: 04-pinia-stores-ported-logic-tests
plan: 04
subsystem: testing
tags: [pinia, vitest, stores, state, transformers, admin]

requires:
  - phase: 04-pinia-stores-ported-logic-tests
    provides: "04-01 vitest harness, freshPinia and fake-fetch helpers, apikeys reference port"
provides:
  - "src/stores/transformers.js useTransformersStore (id transformers), refuse-before-write protocol, post-await re-read, base64 body round-trip"
  - "src/stores/admin.js useAdminStore (id admin), raw-result fetchUsers, revokeSession/impersonate pass-throughs"
  - "tests/logic/{transformers,admin}.spec.js proving V1/V2/V3/V5/V8/V9"
affects: [04-05, 04-06, phase-06-transformers-admin-pages]

actuals:
  tokens: 11000
  tasks: 2
  commits: 2
plan_head_before: 4cfd4971088df209d687e3fa509f4c2bb2ea4f6e
plan_head_after: c915631c61980e3d2060245e4e8c8b2548b41aee

tech-stack:
  added: []
  patterns:
    - "Stateful fake profile document ($get replies with it, $post replaces info.transformers) to assert the written payload and the post-await re-read"
    - "Module state read through this.items only after await this.fetchItems(), never a cached copy"

key-files:
  created:
    - vue/next/src/stores/transformers.js
    - vue/next/src/stores/admin.js
    - vue/next/tests/logic/transformers.spec.js
    - vue/next/tests/logic/admin.spec.js
  modified: []

key-decisions:
  - "transformers.fetchItems throws Could not load transformers. on every failure shape (reject, 502, success:false, missing response.info); it is not unified with the networkError-only list stores."
  - "transformers refusals (blank alias, non-string body, unknown utid) run before any $post; createItem/updateItem/deleteItems read this.items after the awaited re-read."
  - "admin.fetchUsers returns the raw result (not the list) and throws only on networkError; the store adds no client-side authorization, the API and router guard own the admin gate."

patterns-established:
  - "saveItems mutation folded inline into fetchItems; dispatch('x') becomes this.x()."

requirements-completed: []

duration: 6min
completed: 2026-12-11
status: complete
---

# Phase 4 Plan 04: transformers and admin Summary

**The profile-document transformer store (densest write protocol of the ten) and the small admin store are ported 1:1 from Vuex to Pinia, with refuse-before-write, post-await re-read, base64 round-trip and raw-result contracts proven by logic specs.**

## Accomplishments

- `useTransformersStore`: `fetchItems` reads `GET /profile` and throws `Could not load transformers.` on any failure; rows are `{id: utid || String(index), ...t}`, non-array gives `[]`. `updateItem` refuses blank/non-string alias, non-string body and unknown utid with the exact messages and no `$post`. `createItem`/`updateItem`/`deleteItems` compose their write from `this.items` read after the awaited re-read, so a transformer added elsewhere survives. Bodies are encoded `btoa(unescape(encodeURIComponent(body)))`; `createItem` returns `{...result, utid}`; `saveTransformers` returns `{...result, refreshed:false}` when only the follow-up read fails. 27 tests.
- `useAdminStore`: `fetchUsers` returns the raw result, sets `users` only on success and throws `Could not reach the server.` only on `networkError`; `revokeSession` and `impersonate` are single-request pass-throughs. 6 tests.
- Full suite: `cd vue/next && npx vitest run` 8 files, 124 tests green; no cypress files collected.

## Nyquist mutation-sanity check (V8)

In a throwaway run `createItem` was changed to capture `const staleItems = this.items` before `await this.fetchItems()` and compose the write from it. The transformers spec went red: 1 of 27 failed ("preserves a transformer added elsewhere between the store and the re-read"). The store was restored from a backup outside the repo (back to 27/27) and the fault was never staged or committed.

## Task Commits

1. Task 1 transformers: `57501cc`
2. Task 2 admin: `c915631`

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. No new endpoints, auth paths or trust-boundary changes. Fixtures are synthetic transformer code and owner ids; no spec logs a request body (T-04-07). The V8 specs prove a blank alias, missing body or stale list cannot blank or overwrite a transformer (T-04-06). The admin store carries no client-side authorization decision (T-04-08, accepted). No packages installed (T-04-SC).

## Scope notes

Only the four files listed in the plan changed. `vue/src`, `vue/tests`, `vue/scripts`, `.cjs` specs, `main.js`, helpers, `package.json`, `vite.config.js`, ROADMAP.md and REQUIREMENTS.md are untouched; requirements were not marked complete (orchestrator owns that). Pre-existing `.planning/state.json` and `last_session.md` were left alone.

## Self-Check: PASSED

- Files found: all four listed files exist.
- Commits `57501cc`, `c915631` are ancestors of HEAD.
- No `mutations` key and no `vuex` import in either store.
