---
phase: 04-pinia-stores-ported-logic-tests
plan: 01
subsystem: testing
tags: [pinia, vitest, stores, state, tracer, apikeys]

requires:
  - phase: 03-shell-stores
    provides: "profile.js/buildlog.js Pinia template, the $api Pinia plugin in main.js, tests/unit/stores.mjs freshPinia, tests/unit/pins.cjs"
provides:
  - "vitest@5.1.2 exact devDependency, enforced by pins.cjs (P4), wired into test:unit and test:logic"
  - "vite.config.js test.include limited to tests/logic/**/*.spec.js (no cypress sweep)"
  - "tests/logic/helpers/pinia.js freshPinia(api) and tests/logic/helpers/fake-fetch.js reply/reject/replyTextThrows"
  - "src/stores/apikeys.js useApikeysStore (mechanical Vuex to Pinia port)"
  - "tests/logic/apikeys.spec.js proving V1/V3/V5/V9 over the real core/api.js"
affects: [04-02, 04-03, 04-04, 04-05, 04-06]

actuals:
  tokens: 7800
  tasks: 2
  commits: 1
plan_head_before: e732b784646e9f04202513c19b883ca0c84c84de
plan_head_after: 1a7801d

tech-stack:
  added: [vitest@5.1.2]
  patterns:
    - "Options-style Pinia store with a state factory, this.$api, and a per-file refreshAfter(store, result)"
    - "Logic spec = real core/api.js over vi.stubGlobal('fetch', ...) for the network envelope; stub $api via freshPinia for write-action contracts"

key-files:
  created:
    - vue/next/src/stores/apikeys.js
    - vue/next/tests/logic/apikeys.spec.js
    - vue/next/tests/logic/helpers/pinia.js
    - vue/next/tests/logic/helpers/fake-fetch.js
  modified:
    - vue/next/package.json
    - vue/next/yarn.lock
    - vue/next/vite.config.js
    - vue/next/tests/unit/pins.cjs

key-decisions:
  - "Installed vitest@5.1.2 (not the 5.1.1 fallback) after operator approval of the too-new SUS rationale (T-04-SC)."
  - "Local installs use --ignore-engines (Node 25.1 is outside vitest's engines range); CI's console-build-env image is unaffected."
  - "Row shaping inlined in fetchItems (no shared helper); the Vuex saveItems mutation is folded into the action with the same loop and key order."

patterns-established:
  - "Pattern 1: freshPinia(api) must call createApp({}).use(pinia), otherwise the $api plugin is only queued and store.$api is undefined."
  - "Pattern 2: V1-style network-error tests use the real Api so the networkError envelope comes from the code the browser runs."

requirements-completed: [STATE-01, STATE-02, TEST-02]

duration: 12min
completed: 2026-12-11
status: complete
---

# Phase 4 Plan 01: Vitest harness and apikeys tracer Summary

**Vitest 5.1.2 harness plus a faithful Pinia port of apikeys, proven by an 18-test logic spec that runs the real `core/api.js` over a stubbed `fetch`.**

## Performance

- **Duration:** about 12 min
- **Completed:** 2026-12-11
- **Tasks:** 2 (Task 1 was the operator-approved legitimacy checkpoint; Task 2 the tracer)
- **Files modified:** 8 (4 created, 4 modified)

## Accomplishments

- Vitest is installed with `--exact --ignore-scripts`, `scripts.postinstall` stays absent, and `tests/unit/pins.cjs` now pins vitest (18 pins, 10 checks, yarn.lock resolution included).
- `vite.config.js` gained `test.include: ['tests/logic/**/*.spec.js']`; `npx vitest run` collects exactly one file, zero cypress files.
- `useApikeysStore` is an options store (state factory, no `mutations`, no `vuex` import). `fetchItems` throws `Could not reach the server.` only on `result.networkError`, keeps the list on a refused reply, builds `{ id, display, ...item }` rows with the legacy last-10-chars mask, and writes use a per-file `refreshAfter`.
- `apikeys.spec.js` (18 tests) proves V1 (fetch reject and `text()` reject both throw, list untouched), V3 (502 with and without a success flag keeps the list; `{success:true}` empties it), V5 (follow-up read fails gives `{...result, refreshed:false}` after exactly one `$get`; failed write gives zero `$get`), V9 (mask, 10-char boundary, short name, missing name, backend id/display override, key order), plus headers and state-factory isolation.
- `yarn test:unit` (full Node chain plus `vitest run`) is green.

## Nyquist mutation-sanity check (V1)

In a throwaway run the `else if (result.networkError) { throw ... }` branch was deleted from `src/stores/apikeys.js`. `npx vitest run` went red: 4 of 18 failed (both V1 throw tests, plus the two V5 write tests that depend on the follow-up read throwing: `createItem ... refreshed: false` and `deleteItems ... refreshed: false`). The store was restored from a backup and the suite returned to 18/18 green. The fault was never staged or committed (`git status` showed only the intended files; the store file is byte-identical to the committed one).

## Task Commits

1. **Task 1: vitest package-legitimacy checkpoint** - no commit (operator approved `vitest@5.1.2`; `npm view` resolved it and `scripts.postinstall` was empty).
2. **Task 2: install, wire, port apikeys, spec** - `1a7801d` (feat)

**Plan metadata:** the SUMMARY commit follows this file.

## Files Created/Modified

- `vue/next/src/stores/apikeys.js` - `useApikeysStore` (id `apikeys`).
- `vue/next/tests/logic/apikeys.spec.js` - 18-test logic spec.
- `vue/next/tests/logic/helpers/pinia.js` - `freshPinia(api)`.
- `vue/next/tests/logic/helpers/fake-fetch.js` - `reply`, `reject`, `replyTextThrows`.
- `vue/next/package.json`, `vue/next/yarn.lock` - vitest devDependency, `test:unit` ends `&& vitest run`, new `test:logic`.
- `vue/next/vite.config.js` - `test.include`.
- `vue/next/tests/unit/pins.cjs` - `P4 = { vitest: '5.1.2' }` folded into `PINNED`, with its own declaration check.

## Decisions Made

See key-decisions. No architectural deviations.

## Deviations from Plan

None - plan executed exactly as written. Two notes that are not deviations: `yarn.lock` merged two existing `@jridgewell/*` block headers to add vitest-side ranges (versions unchanged, additive), and `yarn test:unit --ignore-engines` forwards the flag to vitest, so the full chain was run as plain `yarn test:unit` after the install.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. No new network endpoints, auth paths or trust-boundary schema changes. Spec fixtures are synthetic (T-04-01) and nothing logs request bodies; T-04-SC mitigations (checkpoint, `--ignore-scripts`, exact pin in pins.cjs) are in place.

## Next Phase Readiness

The harness, helpers and the pattern are proven; plans 04-02 to 04-06 can port the remaining stores against `freshPinia` and `fake-fetch` with no further infra work. Frozen Vue 2 tree, `.cjs` specs and the `pinia.use(...)` lines in `main.js` are untouched; ROADMAP.md was not modified.

## Self-Check: PASSED

- Files found: apikeys.js, apikeys.spec.js, pinia.js, fake-fetch.js, vite.config.js `test:` key, package.json vitest pin.
- Commit `1a7801d` is an ancestor of HEAD.
- `yarn install --frozen-lockfile --ignore-scripts --ignore-engines && node tests/unit/pins.cjs && npx vitest run` passes; `yarn test:unit` passes.
