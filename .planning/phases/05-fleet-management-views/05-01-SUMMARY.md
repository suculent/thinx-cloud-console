---
phase: 05-fleet-management-views
plan: 01
subsystem: ui
tags: [vue3, options-api, pinia, bootstrap-vue-next, cypress, circleci, csp, tracer]

requires:
  - phase: 04-pinia-stores-ported-logic-tests
    provides: "useChannelsStore (verified), Pinia mapState/mapActions-in-methods convention"
  - phase: 03-shell-and-ui-primitives
    provides: "AppModal, AppAlert, showModal/hideModal, run-oracle.sh harness, frozen cypress support layer"
provides:
  - "vue/next shared List component with the selection-update { count, items } contract"
  - "Mesh Channels page (MGMT-05) at Vue 2 parity, lazy route /app/channels"
  - "channels.spec.js own Vue 3 oracle, 12 tests"
  - "global securitypolicyviolation afterEach gate for every spec run through vue/next support"
  - "oracle_vue_next second step gating the shared Phase-5 specs (build-log-search excluded)"
affects: [05-04, 05-05, 05-06, 05-07, 05-08, 05-09, 05-10]

actuals:
  tokens: 36000
  tasks: 3
  commits: 3
plan_head_before: 4ce9234a337faa1a3adf2d1f67243d013028109a
plan_head_after: b4148ed4dbe00bfab2631906f694cd0d68e04c71

tech-stack:
  added: []
  patterns:
    - "List page template: Options API, ...mapState(useXStore, {getItems,getHeaders}) and ...mapActions(useXStore, [...]) inside methods:, plain <table> via List, AppAlert + AppModal wrappers, load on $route.params immediate watcher"
    - "Own-spec template: cy.stubThinxApi() then bespoke GET/PUT/DELETE intercepts (registered after, so they outrank the catch-all), request.body deep.equal, @unstubbed.all length 0"
    - "Network failure stubs: { forceNetworkError: true } drives the store networkError path"

key-files:
  created:
    - vue/next/src/components/List/List.vue
    - vue/next/src/pages/Channels/Channels.vue
    - vue/next/cypress/integration/channels.spec.js
  modified:
    - vue/next/src/router.js
    - vue/next/cypress/support/e2e.js
    - .circleci/config.yml

key-decisions:
  - "No List.scss in the Vue 3 tree: the frozen List.scss is a single '// TODO' line, so the style import is dropped (parity, no visual effect)."
  - "Channels uses no notify(): the frozen page shows errors in its page alert only, and parity forbids adding a toast. The plan prose named notify() generically."
  - "CSP gate records only the directive and the blocked origin (query string stripped), never a full URL, since query strings carry tokens."
  - "Shared-spec CI step is a separate named run step after the local run: a red local run stops the job before the (intentionally red until 05-10) shared gate; both are visible in the job."

patterns-established:
  - "List is the shared table for Apikeys, Repositories and Channels; data-cy falls through to the rendered root (table or loading div), so no data-cy prop is declared."
  - "A page's header Add button opens its modal with showModal(id); create success closes with hideModal(id); @ok handler calls preventDefault() first."

requirements-completed: []
status: complete
duration: 40min
completed: 2026-12-12
---

# Phase 5 Plan 01: List + Mesh Channels tracer Summary

**The shared `List` table and the Mesh Channels page (MGMT-05) ported at strict Vue 2 parity, proven by a 12-test own Cypress spec, with a global CSP-violation gate and the Phase-5 shared-spec gate wired into `oracle_vue_next`.**

## Performance

- **Tasks:** 3 of 3 (1 tracer, 1 tdd, 1 config)
- **Commits:** 3 (see below)
- **Files:** 3 created, 3 modified, all under `vue/next/**` plus `.circleci/config.yml`

## Accomplishments

- `List.vue`: plain `<table class="table table-striped">`, select-all `#checkboxX`, per-row `#checkbox{index}`, columns from `dataheaders` where `pos !== null`, `cell(<prop>)` scoped slot `{ item, value }`, `Loading...` while `showLoading`. `Vue.set` became plain assignment, `emits: ['selection-update']` is declared, the payload stays `{ count, items }` (ids), array prop defaults are factories, rows are keyed by `item.id`.
- `Channels.vue`: Options API; `mapState`/`mapActions` from `pinia` inside `methods:`; `AppModal id="create-channel-modal"` driven by `showModal`/`hideModal`; `AppAlert` for `channels-error` (dismissible) and `channels-load-error`; all ids and data-cy copied verbatim. Alias defaults to the trimmed channel id; blank id is a no-op; delete sends each selected item's `mesh_id`; a network failure shows the load error and no table; a stored delete whose follow-up read fails reloads into the load error.
- `router.js`: `Mesh Channels` now lazy-loads the real page.
- `channels.spec.js`: 12 tests green (render, create with alias, alias default, delete one, delete two via select-all, blank/whitespace no-op, create failure alert + dismiss, delete failure + selection reset, refreshed:false reload into load error, hostile strings as inert text (T-05-01), network load error, refused read gives empty table). Each asserts `@unstubbed.all` length 0 where the page makes only stubbed requests; the load-error test also asserts the header read the profile once.
- `e2e.js` (next-only, below the frozen import): `securitypolicyviolation` listener plus global `afterEach` that fails any test that recorded a violation.
- `.circleci/config.yml`: new `Run the shared Phase-5 oracle specs on Vue 3` step over repositories, rsakeys, enviros, devices, device-detail, device-map, deep-link; `build-log-search.spec.js` is not in the gate; the existing local-spec step, the "no specs yet" guard and the install/`cypress install` steps are untouched.

## Task Commits

1. **Task 1 (tracer): List, Channels, route, happy-path spec** - `eba705b` (feat)
2. **Task 2: edge cases and CSP gate** - `6c97952` (test)
3. **Task 3: CI shared-spec gate** - `b4148ed` (ci)

## Verification

- `cd vue/next && bash scripts/run-oracle.sh --spec 'cypress/integration/channels.spec.js' --config video=false`: 12 passing, 0 failing, zero `[Vue warn]` (fail-on-warn hook active), zero CSP violations. Task 1's 4-test happy path was green on the first run before Task 2 extended the file.
- `cd vue/next && yarn test:unit` (Node 25.1, no `--ignore-engines`): all stages pass, vitest 13 files / 184 tests.
- `node tests/contract/check-source-contract.cjs`: 0 violations. `cd vue && node scripts/check-vue2-constructs.cjs`: 0 Vue 2 constructs.
- `.circleci/config.yml` parses (`yaml ok`); `grep -c "../cypress/integration/device-detail.spec.js"` = 1 (HEAD was 0); the only `build-log-search` mention is the explaining comment, not a `--spec` entry.
- **Mutation-sanity (CSP gate):** a throwaway spec dispatching a `SecurityPolicyViolationEvent` made the global `afterEach` fail with `[ 'script-src blocked https://evil.test/x' ]`, with the `?token=1` query stripped from the record. The throwaway spec and its failure screenshot were deleted. (The plan requested no other mutation check.)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Cypress 16.3.0 binary was not installed locally**
- **Found during:** Task 1 verify
- **Issue:** only Cypress 9.7.0 was cached; `run-oracle.sh` failed with "No version of Cypress is installed".
- **Fix:** ran the project's own pinned `./node_modules/.bin/cypress install` in `vue/next` (the same step CI runs). No package was added or changed; `package.json`/`yarn.lock` untouched.

**2. [Test-only] Dismissing `channels-error` behind an open modal needs `{ force: true }`**
- **Found during:** Task 2
- **Issue:** after a refused create the page alert sits behind the still-open modal's backdrop, so a normal click is blocked (same reason `app-modal.spec.js` uses a FORCE option).
- **Fix:** `click({ force: true })` on the alert's `.btn-close`, with a comment. Page behavior is unchanged.

**Plan-prose clarifications (not behavior deviations):** the plan names `notify()` and a `List.scss`; the frozen Channels page has no toast and the frozen `List.scss` is `// TODO`, so neither was ported (see key-decisions).

---

**Total deviations:** 1 auto-fixed blocker (tooling), 1 test-only adjustment. **Impact:** none on page behavior or scope.

## Issues Encountered

- A first commit attempt was rejected by commitlint (`body-max-line-length` 100); reworded and committed with hooks (no `--no-verify`).
- Local Cypress run reports Electron as deprecated (warning only).

## Expected-red gate

The new CI step over the shared Phase-5 specs is **expected to be red on this branch** until all Phase-5 pages land (05-10): those specs target pages (Devices, Device Detail, Repositories, Deploy Keys, Environment Globals) that are still `PagePlaceholder`. That is the documented phase gate; it was not run locally and nothing was done to make absent pages pass.

## Known Stubs

None. (The remaining `PagePlaceholder` routes belong to later plans.)

## Threat Flags

None. T-05-01 (cell rendering) is mitigated by text interpolation and proven by the hostile-strings test; T-05-02 error copy is the fixed frozen text; no packages were installed beyond the Cypress binary for the already-pinned devDependency.

## Template for the W3 pages

This plan is the pattern the later List pages copy: `List` + `AppAlert`/`AppModal` wrappers + Pinia `mapState`/`mapActions` in `methods:` + an own spec built on `cy.stubThinxApi()` plus bespoke intercepts and the global CSP gate. Apikeys and Repositories (and the 5b pages) reuse `List` unchanged.

## Self-Check: PASSED

- FOUND: vue/next/src/components/List/List.vue, vue/next/src/pages/Channels/Channels.vue, vue/next/cypress/integration/channels.spec.js
- FOUND commits: eba705b, 6c97952, b4148ed (all ancestors of HEAD)
- `.planning/state.json` and `last_session.md` untouched; ROADMAP.md and REQUIREMENTS.md not modified; no frozen-tree or `.cjs` spec edits; `main.js` untouched.
