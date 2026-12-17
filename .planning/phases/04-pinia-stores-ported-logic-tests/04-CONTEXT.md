# Phase 4: Pinia Stores & Ported Logic Tests - Context

**Gathered:** 2026-12-11
**Status:** Ready for planning

<domain>
## Phase Boundary

Port the remaining Vuex modules on the frozen Vue 2 tree to Pinia options-style
stores under `vue/next/src/stores`, preserving action semantics, and port the
corresponding logic specs to Vitest — without editing the `.cjs` suite that
guards the frozen Vue 2 tree. This phase delivers state-layer parity only:
rendering parity is carried by Cypress in Phases 5-7, so no view/page work and no
rendering assertions belong here.

Infrastructure/technical phase — a mechanical migration with all-technical success
criteria and no user-facing behavior, so no product/UX grey areas were raised. The
approach is already fixed by the ROADMAP (mechanical Vuex→Pinia mapping, no store
rewrites, no adapter); research-phase is skipped per the ROADMAP note.

</domain>

<decisions>
## Implementation Decisions

### Store port approach (fixed by ROADMAP)
- Pinia **options-style** stores (`state`/`getters`/`actions`), one mechanical pass using a Vuex→Pinia mapping table — no store rewrites, no Vuex-to-Pinia adapter.
- `$api` injected through a **Pinia plugin** (not imported per-store).
- Cross-store calls made **lazily inside actions only** (never at module top level) to avoid store-init ordering cycles.
- End state: no `vuex` import and no `Vue.set` left anywhere in `vue/next/src` (includes cleaning the lingering reference in `components/Notifications/Notifications.vue`).
- Do **not** mix the UI-library swap and the store swap in one diff.

### Test approach (fixed by ROADMAP)
- Port logic specs to **Vitest** proving preserved semantics; keep rendering parity out of Vitest.
- The frozen Vue 2 `tests/unit/*.cjs` suite must stay green **without editing any `.cjs` spec** to make it pass. Both suites run side by side in CI.

### Claude's Discretion
- File/spec naming, internal helper shapes, and the order modules are ported are at Claude's discretion (reversible — local edits, no published contract).
- The exact Vitest file layout and per-store spec granularity are at Claude's discretion, provided the three required semantic proofs (network error throws; refused mutation keeps the existing list; `profile` is `{}` until fetched so the admin guard fails closed) are covered.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- Phase 3 already produced Pinia options-style stores to copy the pattern from: `vue/next/src/stores/{auth,buildlog,layout,profile}.js` plus the framework-agnostic helpers `auth-storage.js`, `logPaging.js` (copied as-is under the drift-guard) and an extra `build.js`.
- Codebase maps are available and should be read before planning: `.planning/codebase/{ARCHITECTURE,CONVENTIONS,STACK,STRUCTURE,TESTING}.md`.

### Established Patterns
- Source of truth = the 14 registered Vuex modules in `vue/src/store/index.js` (frozen Vue 2 tree): `layout, auth, repositories, apikeys, rsakeys, enviros, channels, profile, transformers, devices, buildlog, auditlog, stats, admin`.
- Already ported (Phase 3): `auth`, `buildlog`, `layout`, `profile`. **Remaining 10 to port:** `admin, apikeys, auditlog, channels, devices, enviros, repositories, rsakeys, stats, transformers`.
- Vitest runs through `vue/next/vite.config.js` (no separate vitest.config).

### Integration Points
- `$api` injection point is the Pinia plugin wired at app bootstrap in `vue/next/src` (follow the Phase 3 wiring).
- Lingering `vuex`/`Vue.set` usage to remove: `vue/next/src/components/Notifications/Notifications.vue`.

</code_context>

<specifics>
## Specific Ideas

- **Requirement-count clarification (resolves the STATE-01 wording blocker):** STATE-01 says "17 Vuex modules" but `vue/src/store/index.js` registers **14**. The 17 are the files in `vue/src/store/`: 14 modules, `index.js` (replaced by `createPinia()`), and two framework-agnostic helpers (`auth-storage.js`, `logPaging.js`) copied as-is under the drift-guard. **"All 14 modules converted" is the real acceptance bar.** Requirements covered: STATE-01, STATE-02, TEST-02.

</specifics>

<deferred>
## Deferred Ideas

- Schedule-pressure fallback (operator decision only, not default): ship the first cutover candidate on Vuex 4 and convert afterwards. Not to be taken without an explicit operator call.

</deferred>
