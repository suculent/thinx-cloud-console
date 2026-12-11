# Phase 4: Pinia Stores & Ported Logic Tests - Research

**Researched:** 2026-12-11
**Domain:** Mechanical Vuex 3 -> Pinia 4 options-store port (10 modules) + Vitest 5 logic specs on a Vite 8 / Vue 3.5 tree
**Confidence:** HIGH (every store file and the Phase 3 reference stores read this session; the Vitest wiring, the real-`Api` spec path and the real-router guard spec were executed in a scratch copy of `vue/next`)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Pinia **options-style** stores (`state`/`getters`/`actions`), one mechanical pass using a Vuex->Pinia mapping table — no store rewrites, no Vuex-to-Pinia adapter.
- `$api` injected through a **Pinia plugin** (not imported per-store).
- Cross-store calls made **lazily inside actions only** (never at module top level) to avoid store-init ordering cycles.
- End state: no `vuex` import and no `Vue.set` left anywhere in `vue/next/src` (includes cleaning the lingering reference in `components/Notifications/Notifications.vue`).
- Do **not** mix the UI-library swap and the store swap in one diff.
- Port logic specs to **Vitest** proving preserved semantics; keep rendering parity out of Vitest.
- The frozen Vue 2 `tests/unit/*.cjs` suite must stay green **without editing any `.cjs` spec** to make it pass. Both suites run side by side in CI.

### Claude's Discretion
- File/spec naming, internal helper shapes, and the order modules are ported are at Claude's discretion (reversible — local edits, no published contract).
- The exact Vitest file layout and per-store spec granularity are at Claude's discretion, provided the three required semantic proofs (network error throws; refused mutation keeps the existing list; `profile` is `{}` until fetched so the admin guard fails closed) are covered.

### Deferred Ideas (OUT OF SCOPE)
- Schedule-pressure fallback (operator decision only, not default): ship the first cutover candidate on Vuex 4 and convert afterwards. Not to be taken without an explicit operator call.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| STATE-01 | All Vuex modules converted to Pinia options-style stores in one mechanical pass, `$api` via Pinia plugin, cross-store calls lazy inside actions. Acceptance bar = **all 14 registered modules** (the "17" counts files). | Mapping table, per-module table (10 remaining), source-scan gate design, cross-store sites (only `stats.fetchDashboard` and the already-ported `auth.logout`). |
| STATE-02 | Action semantics preserved and proven by logic specs (network error throws; refused mutation keeps list; `profile` `{}` sentinel). | Validation Architecture invariants V1-V10; the `.cjs` oracle checks (`audit-gaps-v118.cjs` S1-S3, G1-G9; `close-out-v118.cjs` I8) that the specs port. |
| TEST-02 | Logic specs ported from the Vue-2-bound `.cjs` harness to Vitest; `.cjs` suite stays green on the frozen tree. | Vitest wiring (verified), dual-suite CI constraint, `vue/` untouched rule. |
</phase_requirements>

## Summary

This is a straight transcription. The Phase 3 stores (`auth`, `profile`, `layout`, `buildlog`) already fix the pattern and every decision in the mapping table below; the 10 remaining modules (`admin, apikeys, auditlog, channels, devices, enviros, repositories, rsakeys, stats, transformers`, 870 lines of Vuex source across 10 files) contain only three real cross-cutting hazards: (a) a `refreshAfter(dispatch, result)` helper duplicated in 4 stores that must become `refreshAfter(store, result)` exactly as Phase 3's `profile.js` did; (b) one cross-store fan-out (`stats.fetchDashboard`) that must stay `Promise.allSettled`; (c) several deliberately *inconsistent* error contracts (some `fetch*` actions throw only on `networkError`, some throw on any failure, `auditlog`/`stats` never throw) that a "tidy-up" would silently break. Port them verbatim; do not unify them.

**The one real surprise is test infrastructure.** `vitest` is **not installed** in `vue/next` (`package.json` devDependencies are `@cypress/grep`, `@vitejs/plugin-vue`, `cypress`, `vite`), and every existing `vue/next/tests/unit/*` file is a plain-Node script chained with `&&` in `test:unit` — despite the Phase 3 VALIDATION doc naming "Vitest". Phase 4 must add `vitest@5.1.2` as an exact-pinned devDependency (pin gate `tests/unit/pins.cjs` rejects ranges), add a `test.include` key to `vite.config.js` (Vitest 5's default include/exclude **sweeps up `cypress/integration/*.spec.js` and fails 10 files** — executed), and append `vitest run` to `test:unit`. With that, Vitest reads `vite.config.js` unchanged, imports the real stores, the real `core/api.js` (extensionless `./../utils/cookies` import resolves — plain Node could not), and even the real `router.js` (with 4 stubbed globals), all in the default `node` environment (no jsdom / `@vue/test-utils` needed).

The frozen Vue 2 suite is protected structurally: Phase 4 touches only `vue/next/**` and `.planning/**`; `vue/tests/unit/*.cjs` read only `vue/src`, and the Vue 2 freeze guard scopes `vue ':!vue/next'`. No `.cjs` file may be edited, and nothing under `vue/src` or `vue/scripts` may change (the existing `check-vue2-constructs.cjs` already forbids `Vue.set` on `next/src` comment-stripped; add the missing `vuex`-import gate on the `next/` side, not in the frozen `vue/scripts`).

**Primary recommendation:** Port the 10 stores 1:1 per the mapping table (one commit per 2-3 stores), add `vitest@5.1.2` + `test.include` + `vitest run` in `test:unit`, write table-driven specs against the real `Api` over a stubbed `fetch` (semantic proofs) plus stub-`$api` specs (write/refresh/no-follow-up contracts), fold the plain-Node `tests/unit/stores.mjs` into the Vitest suite, and add one comment-stripped source-scan gate for "no vuex import / no top-level store call / factory state / no `mutations:`".

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Client state (lists, profile, paging) | Browser / Client (Pinia) | — | In-memory stores; tokens are memory-only by design (AUTH-03). |
| Server data fetch / mutate | API / Backend (`/api/v2/*`) | Browser (`core/api.js` via `this.$api`) | Stores only translate envelopes; the API enforces admin on every `/admin` route (router guard is UX only, `router.js:77-95`). |
| Admin gate decision | Browser (router `beforeEach`) | API (authoritative) | Guard depends on the `profile` `{}` sentinel living in the store. |
| Cross-store dashboard fan-out | Browser (`stats` store) | — | `fetchDashboard` composes `stats` + `auditlog` + `buildlog`. |
| Logic spec execution | Node (Vitest, `node` env) | — | No DOM needed; rendering parity stays in Cypress (Phases 5-7). |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| pinia | 4.1.0 (already installed, pinned) | Options-style stores | Locked by SPIKE-03; Phase 3 stores already use it. [VERIFIED: vue/next/package.json] |
| vue | 3.5.45 (installed) | `createApp({}).use(pinia)` in specs so plugins apply | already pinned [VERIFIED: vue/next/package.json] |
| vitest | **5.1.2** (NEW devDependency) | Logic specs through `vue/next/vite.config.js` | Latest stable (only `5.2.0-beta.*` is newer); peer `vite ^6.4.0 \|\| ^7.0.0 \|\| ^8.0.0` satisfied by `vite 8.3.7`; engines `^22.12.0 \|\| ^24.0.0 \|\| >=26.0.0`. 5.1.2 published 2026-11-25 = 16 days old, passes the project's >=14-day pin rule. [VERIFIED: npm registry — `npm view vitest time`, `peerDependencies`, `engines`] |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| (none) | — | `@vue/test-utils`, `jsdom`, `happy-dom` are NOT needed | Stores/`Api`/router run in the `node` environment with 4 stubbed globals (below). Rendering stays in Cypress. Do not add them. |

### Alternatives Considered
None — approach fixed by CONTEXT. (Fallback if the legitimacy checkpoint rejects 5.1.2: `vitest@5.1.1`, 2026-11-18, same peers.)

**Installation (executor; `--ignore-scripts` is mandatory, matches CI):**
```bash
cd vue/next && yarn add -D vitest@5.1.2 --exact --ignore-scripts
```
Adds exactly one devDependency line plus ~19 yarn.lock blocks (`vitest`, `@vitest/mocker`, `@vitest/spy`, `chai`, `@types/chai`, `@types/deep-eql`, `@types/estree`, `assertion-error`, `es-module-lexer`, `estree-walker`, `expect-type`, `magic-string`, `obug`, `std-env`, `tinybench`, `tinyexec`, `why-is-node-running`, plus bumped `@jridgewell/*` ranges) with no change to the existing resolutions [VERIFIED: executed in a scratch copy, lockfile header diff]. `tests/unit/pins.cjs` requires every spec to be exact `x.y.z` and enumerates a `PINNED` map — add `vitest: '5.1.2'` there (new `P4` group) so the lock resolution is asserted.

**Version verification:** `npm view vitest version` -> `5.1.2` (latest dist-tag), modified 2026-12-10 (a `5.2.0-beta.2`), 5.1.2 published `2026-11-25T11:52:10Z`. [VERIFIED: npm registry]

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| vitest | npm | package since 2021-12; 5.1.2 is 16 days old | ~206M/wk | github.com/vitest-dev/vitest | **SUS** (`too-new`, the seam keys on the latest-version publish date; no postinstall, not deprecated) | Flagged — planner must add a `checkpoint:human-verify` before the install (same handling as Phase 3's T-03-SC checkpoint) |

**Packages removed due to SLOP:** none.
**Packages flagged SUS:** `vitest` (reason `too-new` only; first-party vitest-dev repo, MIT, no install scripts — `npm view vitest@5.1.2 scripts.postinstall` empty). `[VERIFIED: gsd-tools query package-legitimacy check --ecosystem npm vitest]`. Transitive deps come from the same publish and are installed with `--ignore-scripts`.

## Architecture Patterns

### System Architecture Diagram

```
main.js boot (unchanged, Phase 3)
  api = new Api(apiHostname)
  pinia.use(({store}) => store.$api = markRaw(api))   <- the "$api Pinia plugin"
  app.use(pinia)  ...  app.use(router) LAST
                       |
 pages/guards  --->  useXStore()  (called only inside methods / guards / actions)
                       |
        +--------------+---------------------------+
        | options store (state factory, getters, actions)
        |   action: this.$api.$get/$post/$put/$patch/$delete
        |   envelope {success, response, paging?, networkError?}
        |      success      -> assign this.items = ...
        |      networkError -> throw Error('Could not reach the server.')   (per-store variant!)
        |      refused/empty-> keep list, resolve
        |   write: result = await $api.$X ; refreshAfter(this, result) -> refreshed:false on follow-up failure
        |   cross-store (stats.fetchDashboard only): useAuditlogStore()/useBuildlogStore() INSIDE the action
        +------------------------------------------------------------
Vitest spec path:  fresh pinia + createApp({}).use(pinia) + same 3-line $api plugin
                   -> store under test -> real Api over vi.stubGlobal('fetch')  (semantic proofs)
                                       -> or stub $api object (write/refresh/no-follow-up contracts)
```

### Recommended Project Structure
```
vue/next/
├── src/stores/            # + admin apikeys auditlog channels devices enviros repositories rsakeys stats transformers (.js)
├── tests/logic/           # NEW: *.spec.js only (Vitest include root)
│   ├── helpers/pinia.js   # freshPinia(api) — the same plugin main.js installs
│   └── *.spec.js
├── tests/unit/stores-contract.mjs   # NEW plain-Node source-scan gate (like boot-contract.mjs)
└── vite.config.js         # + test: { include: ['tests/logic/**/*.spec.js'] }
```

### Mapping table (Vuex 3 module -> Pinia options store) — grounded in the Phase 3 ports

| Vuex (frozen `vue/src/store/*.js`) | Pinia (`vue/next/src/stores/*.js`) | Phase 3 precedent |
|---|---|---|
| `export default { namespaced: true, ... }` | `export const useXStore = defineStore('x', {...})`; id = the Vuex module name; function name = `use` + id capitalised (`useRsakeysStore`, `useAuditlogStore`) | `useBuildlogStore`, `useProfileStore` |
| `state: { items: [], headers: [...] }` (object) | `state: () => ({ items: [], headers: [...] })` — **factory is mandatory** (a literal object is shared across `createPinia()` instances and leaks between specs) | `buildlog.js` |
| `getters: { getItems(state) { return state.items; } }` | `getters: { getItems: (state) => state.items }` (same names — pages keep `mapState(useX, { getItems: 'getItems' })` in `methods:`) | `buildlog.js` |
| function-returning getter `getByUdid: (state) => (udid) => ...` | identical (Pinia options getter may return a function; not cached) | — |
| `mutations: { saveItems(state, data) { state.items = ... } }` called only via `commit` inside the module | **inline assignment** `this.items = ...`; no `mutations:` key. A mutation never committed anywhere is dropped (as `buildlog.saveItems` was) | `buildlog.js` |
| mutation committed from outside (`commit('profile/saveProfile')`, `commit('auth/setUser')`) | kept as a plain action | `profile.saveProfile`, `auth.setUser` (done) |
| `actions: { async f({ state, commit, dispatch }, payload) {...} }` | `async f(payload) {...}` — the context arg disappears, **payload becomes the first argument** (`fetchDeviceDetail(_, { udid })` -> `fetchDeviceDetail({ udid })`) | `buildlog.fetchBuildDetail(buildId)` |
| `state.items` after a `commit` | `this.items` | — |
| `commit('saveItems', { items })` | `this.items = ...` (flatten code moved verbatim) | — |
| `dispatch('fetchItems')` (same module) | `this.fetchItems()` | `auth.js` |
| `async function refreshAfter(dispatch, result)` | `async function refreshAfter(store, result)` + `await store.fetchItems()` (call as `refreshAfter(this, result)`) — keep a per-file copy exactly like `profile.js`; do not hoist | `profile.js` |
| `dispatch('auditlog/fetchAuditlog', null, { root: true })` | `useAuditlogStore().fetchAuditlog()` **inside** the action body, no-arg (active pinia), import at top is fine, call is not | `auth.logout -> useProfileStore().saveProfile({})` |
| `this.$api` (Vuex `store.$api`) | `this.$api` (set by the plugin in `main.js`; `markRaw`) | all four |
| `Vue.set(obj, k, v)` | direct assignment | none needed in the 10 (verified: no `Vue.set` in `vue/src/store/*`); only a comment remains in `Notifications.vue:56-57` |
| `store/index.js` (`Vue.use(Vuex)`, `new Vuex.Store({modules})`) | `createPinia()` in `src/pinia.js` (exists) — no port | — |
| `auth-storage.js`, `logPaging.js` | already copied byte-identical (drift-guard manifest) | done |

`$api` plugin wiring already exists (`main.js:39-42`: `pinia.use(({ store }) => { store.$api = markRaw(api); })` before `app.use(pinia)`) and `boot-contract.mjs` asserts the text of `main.js` — **do not move or reword it**. Specs replicate the same 3 lines.

### Pattern 1: A list store (apikeys), the representative port
```js
// Source: vue/src/store/apikeys.js (frozen) ported using vue/next/src/stores/profile.js as the template
import { defineStore } from 'pinia';

async function refreshAfter(store, result) {          // was refreshAfter(dispatch, result)
  if (!result || !result.success) return result;
  try { await store.fetchItems(); }                   // was dispatch('fetchItems')
  catch (e) { return Object.assign({}, result, { refreshed: false }); }
  return result;
}

export const useApikeysStore = defineStore('apikeys', {
  state: () => ({
    items: [],
    headers: [ /* verbatim 4 header objects */ ],
  }),
  getters: { getItems: (state) => state.items, getHeaders: (state) => state.headers },
  actions: {
    async fetchItems() {
      const result = await this.$api.$get('/apikey');
      if (result.success) {
        const data = result.response || [];
        const flatItems = [];
        for (let id of Object.keys(data)) {           // verbatim loop from saveItems
          const item = data[id];
          const name = item.name || '';
          const display = name.length > 10 ? '…' + name.slice(-10) : name;
          flatItems.push({ id: id, display, ...item });   // KEEP this key order (item wins)
        }
        this.items = flatItems;
      } else if (result.networkError) {
        throw new Error('Could not reach the server.');
      }
      return this.items;
    },
    async createItem(alias) {
      const result = await this.$api.$post('/apikey', JSON.stringify({ alias }));
      return refreshAfter(this, result);
    },
    async deleteItems(fingerprints) {
      const result = await this.$api.$delete('/apikey', JSON.stringify({ fingerprints }));
      return refreshAfter(this, result);
    },
  },
});
```

### Pattern 2: the only cross-store call (stats)
```js
// Source: vue/src/store/stats.js fetchDashboard + vue/next/src/stores/auth.js logout()
import { useAuditlogStore } from './auditlog.js';
import { useBuildlogStore } from './buildlog.js';
// ...
async fetchDashboard() {
  await Promise.allSettled([
    this.fetchStats(),
    useAuditlogStore().fetchAuditlog(),   // stores resolved at call time, inside the action
    useBuildlogStore().fetchBuildLog(),
  ]);
},
```
Keep `Promise.allSettled` and the order. `fetchDashboard` must never reject and returns `undefined` (no `return`).

### Per-module port notes (the 10 remaining)

| Module (Vuex lines) | Public surface to keep | Gotchas found by reading the source |
|---|---|---|
| **admin** (26) | `users`; `getUsers`; `fetchUsers`, `revokeSession({owner})`, `impersonate({owner})` | `fetchUsers` returns the **raw `result`** (not the list); throws `Could not reach the server.` only on `networkError` (`admin.js:13`); `setUsers` is only used inside `fetchUsers` -> inline. `revokeSession`/`impersonate` are single-request pass-throughs (`$delete('/admin/session/' + owner)`, `$post('/admin/impersonate', JSON.stringify({ owner }))`). |
| **apikeys** (82) | `items`, `headers`; `getItems`, `getHeaders`; `fetchItems`, `createItem(alias)`, `deleteItems(fingerprints)` | `saveItems` computes `display` (`…` + last 10 chars when `name.length > 10`) with spread **after** `id, display` so backend fields win. Follow-up read via `refreshAfter`. Throw only on `networkError`. |
| **auditlog** (91) | `paging`, `items`, `headers`; `getPaging/getItems/getHeaders`; `fetchAuditlog`, `fetchAuditPage({cursor})` | **No `networkError` branch** — `fetchAuditlog` silently keeps state on any failure and never throws (do not add one; `stats.fetchDashboard` and History rely on it). `saveItems` mutation is **dead** (never committed) -> drop like `buildlog.saveItems`; keep `saveAuditItems` (`this.items = result.response`, **no normalisation**) and `savePaging` (`this.paging = normPaging(result.paging)`; the Vuex code applied `normPaging` twice — once at commit site, once in the mutation — assumed idempotent (see logPaging.js normPaging), so one call is enough — verify in the auditlog spec). `fetchAuditPage` never mutates state and never throws (returns `{ ok:false }`). Import path in Vuex is `'./logPaging'` -> `'./logPaging.js'` (Vite needs the extension in a JS tree). |
| **channels** (77) | like apikeys; `createItem({ mesh_id, alias })` -> `$put('/mesh', ...)`; `deleteItems(mesh_ids)` | `saveItems`: `{id: id, ...item}` (item wins). `refreshAfter` duplicate. |
| **devices** (127) | `items`, `headers`; `getItems`, `getHeaders`, `getByUdid(udid)`; `fetchItems`, `loadDevices`, `revokeDevices(udids)`, `pushConfiguration`, `buildFirmware`, `transferDevices`, `fetchDeviceDetail({udid})`, `updateDevice({udid, changes})`, `attachSource/detachSource/attachMesh/detachMesh` | Two **deliberately different** loaders: `fetchItems` throws only on `networkError`; `loadDevices` throws `Could not load devices.` on *any* non-success or non-array and writes only `response`. `saveDevices` uses `{ ...item, id: item.udid }` (**id forced after spread**). `revokeDevices` has an inline refresh (`dispatch('fetchItems')` -> `this.fetchItems()`), not `refreshAfter`; refresh only when `result.success`. Every non-list action returns the raw result unchanged. All `(_, {…})` signatures become `({…})`. Getter-returning-function: pages call `this.getByUdid()(udid)` through the methods-mapped getter — unchanged shape. |
| **enviros** (120) | `items`, `headers`; `getItems`, `getHeaders`; `fetchItems`, `loadItems`, `createItem({key,value})`, `deleteItems(names)` | `saveItems` mutation is **dead** (only `saveSimpleArray` is committed) -> drop. `saveSimpleArray` maps `{ id: index, label: item }` from a `string[]`. `fetchItems` (networkError-only) vs `loadItems` (any failure/non-array throws `Could not load environment variables.`) both kept. `refreshAfter` follows with `fetchItems` (not `loadItems`). |
| **repositories** (103) | `items`, `headers`; `getItems`, `getHeaders`; `fetchRepositories`, `fetchItems` (delegates), `createItem(payload)`, `deleteItems(source_ids)` | Follow-up read is `fetchRepositories` (not `fetchItems`) — `refreshAfter` must call `store.fetchRepositories()`. `fetchItems` is `return this.fetchRepositories()` (rejection propagates). Headers carry `pos: null` columns (id, url) — keep. |
| **rsakeys** (89) | `items`, `headers`; `getItems`, `getHeaders`; `fetchItems`, `createItem(name)`, `renameItem({filename, name})`, `deleteItems(filenames)` | The **odd one out**: `fetchItems` throws `Could not load deploy keys.` on any `!result \|\| !result.success` (`rsakeys.js:61`) — it has *no* `networkError` branch and *no* "Could not reach" message. Writes (`createItem`, `renameItem` via `$patch`, `deleteItems`) are **single requests with no follow-up read** (the page reloads; `deploy-key-actions.cjs` K3b asserts zero fetches). `saveItems` is `{ ...item, id: item.filename \|\| id }` (**id after spread**) then sorted `new Date(b.date) - new Date(a.date)` newest-first. |
| **stats** (50) | `stats`, `today`; `getStats`, `getToday`, `getTimeline`; `fetchStats`, `fetchToday`, `fetchDashboard` | State key `stats` inside store id `stats` is fine. Only success updates state; no throw path. `getTimeline` = `state.stats && state.stats.timeline ? state.stats.timeline : null`. `fetchDashboard` = the cross-store site above. |
| **transformers** (105) | `items`, `headers`; `getItems`, `getHeaders`, `getByUtid(utid)`; `fetchItems`, `saveTransformers(transformers)`, `createItem(payload)`, `updateItem({utid, alias, body})`, `deleteItems(utids)` | Reads/writes go through `GET/POST /profile` (`info.transformers`); `fetchItems` throws `Could not load transformers.` on any failure. `saveItems(state, transformers)` takes the **array directly** (not `{items}`): non-array -> `[]`, else `{ id: t.utid \|\| String(index), ...t }`. `createItem`/`updateItem`/`deleteItems` re-`fetchItems` first, then read `this.items` **after the await** (Pinia: re-read `this.items`, don't cache it before). `updateItem` refusal returns (`Transformer name is required.`, `Transformer body is missing.`, `Transformer not found.`) happen **before** any write; body is `btoa(unescape(encodeURIComponent(body)))`; `createItem` returns `Object.assign({}, result, { utid })`. `saveTransformers` -> `refreshed:false` on failed re-read. `crypto.randomUUID`/`btoa`/`unescape` exist in Node, so specs need no stubs. |

Already ported (Phase 3), do **not** touch: `auth`, `profile`, `layout`, `buildlog` (+ `build.js`, `auth-storage.js`, `logPaging.js`).

### Anti-Patterns to Avoid
- **Unifying error contracts.** `auditlog`/`stats` never throw; `rsakeys.fetchItems` and `transformers.fetchItems` throw on any failure; `devices.loadDevices`/`enviros.loadItems` are the strict variants. Port each as-is.
- **Normalising row key order.** `{id, ...item}` (item wins) in apikeys/channels/repositories/enviros-saveItems/transformers vs `{...item, id}` (id wins) in devices and rsakeys. A uniform helper changes behaviour when the backend sends its own `id`.
- **Module-top-level `useXStore()`** (boot-order cycle; also asserted by the new gate).
- **`state: {…}` object literal** (shared across pinia instances; the first spec that mutates it poisons the rest).
- **Hoisting `refreshAfter`** into a shared module or adding mutations "for devtools". No rewrites (CONTEXT).
- **Editing `stores/auth-storage.js` or `stores/logPaging.js`** (byte-locked by `tests/contract/drift-guard.cjs`; `auth-storage.js:1` contains the word "Vuex" in a comment and must keep it).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Test runner / mocking | a custom `check()` harness like the `.cjs` files (`new Function` + stripped imports) | `vitest` (`describe/it/vi.stubGlobal`) | The `.cjs` harness exists only because Vue 2 SFC/Vuex could not be imported in Node; Vite resolves everything here. |
| `fetch`/envelope shaping | a fake `$api` that re-implements `parseResult`/`networkError` | the real `core/api.js` over `vi.stubGlobal('fetch', ...)` | Proves `networkError` really originates from a rejected `fetch`/`text()` (`api.js` catch block) rather than from a hand-written stub. |
| Store DI in specs | importing `main.js` | `createPinia()` + the same `pinia.use(({store}) => store.$api = markRaw(api))` + `createApp({}).use(pinia)` | `main.js` mounts an app; plugins only apply once the pinia is installed in an app. |
| Row mapping helpers | a shared `flatten(items)` | the verbatim loops | Key-order semantics differ per store (see above). |

**Key insight:** the value of this phase is fidelity, not design. Every "improvement" is a semantic diff the specs (and Cypress in Phases 5-7) are not positioned to catch.

## Runtime State Inventory

Not a rename/migration phase (a state-library port inside an unreleased tree that ships dark behind the nginx cookie). Skipped by the research contract; recorded explicitly: stored data — none (no persisted store state; tokens memory-only); live service config — none; OS-registered state — none; secrets/env — none changed; build artifacts — `vue/next/node_modules` and `yarn.lock` change by one devDependency (`vitest`) only.

## Common Pitfalls

### Pitfall 1: Vitest sweeps the Cypress specs
**What goes wrong:** `yarn vitest run` with no `include` collects `cypress/integration/*.spec.js` and fails 10 files with `ReferenceError: describe is not defined` (Vitest 5's default exclude does not skip `cypress/`).
**How to avoid:** `test: { include: ['tests/logic/**/*.spec.js'] }` in `vue/next/vite.config.js` (verified: 2 files / 3 tests then run clean; `tests/unit/vite-config.mjs` and `vite build` still pass with the extra key). Keep plain-Node `tests/unit/*.mjs|cjs` out of the include (they are not `*.spec.js`).
**Warning signs:** failures naming `cypress/integration/...`.

### Pitfall 2: A missing `$api` plugin makes the admin-guard "fail closed" for the wrong reason
**What goes wrong:** `pinia.use(plugin)` called on a pinia that was never `app.use`d just queues the plugin; the store has no `$api`, `fetchProfile` throws `TypeError`, the guard catches it, the user lands on `/app/dashboard` and the spec **passes while proving nothing** (observed in the scratch run: `calls` was `[]`).
**How to avoid:** the helper must `createApp({}).use(pinia)` (as `tests/unit/stores.mjs` already does) and the guard spec must assert the stubbed `$get` was actually called with `'/profile'`.

### Pitfall 3: Frozen-tree contamination
**What goes wrong:** editing `vue/scripts/check-vue2-constructs.cjs` (to add a `vuex` pattern) or any `vue/src`/`vue/tests` file breaks the freeze rule (`Vue2-Freeze:` trailer required, `check-vue2-freeze.cjs` scopes `vue ':!vue/next'`).
**How to avoid:** every Phase 4 file lives under `vue/next/**` or `.planning/**`. New gates go in `vue/next/tests/**`.

### Pitfall 4: Comment-text greps for "vuex" / "Vue.set"
**What goes wrong:** `next/src` still contains the words in comments (`stores/auth.js:27`, `layout.js:3`, `profile.js:16`, `buildlog.js:4`, `Sidebar.vue:107`, `Login.vue:110`, `OAuthReturn.vue:76`, `ImpersonationBanner.vue:16`, `Notifications.vue:56-57`, and the byte-locked `stores/auth-storage.js:1`). A raw `grep -i vuex` gate can never go green.
**How to avoid:** gate on comment-stripped code and on import specifiers (`from 'vuex'`, `require('vuex')`, `import 'vuex'`), reusing the `stripComments` approach from `boot-contract.mjs`/`check-vue2-constructs.cjs` (which already enforces `Vue.set(`/`this.$set(` on `next/src`). Reword `Notifications.vue:56-57` (CONTEXT asks for it); leave `auth-storage.js` alone.

### Pitfall 5: Reading `this.items` before the await in transformers
**What goes wrong:** `createItem`/`updateItem`/`deleteItems` do `await this.fetchItems()` and then must use the **refreshed** `this.items`. Hoisting `const { items } = this` above the await is a stale-list bug.
**How to avoid:** read `this.items` after the await, exactly where Vuex read `state.items`.

### Pitfall 6: `Promise.allSettled([...])` with eager store resolution
**What goes wrong:** the array literal evaluates `useAuditlogStore()` synchronously; with no active pinia it throws *before* `allSettled`, so `fetchDashboard` rejects (Vuex `dispatch` never threw synchronously).
**How to avoid:** keep calls inside the action (active pinia is set by `app.use(pinia)`); the stats spec installs the pinia in an app and asserts `fetchDashboard` resolves when `fetchAuditlog` rejects.

### Pitfall 7: Local Node 25 vs engines
Node `v25.1.0` on this machine fails `yarn install` with `The engine "node" is incompatible ... Expected "^22.0.0 || ^24.0.0 || >=26.0.0"` already for `cypress@16.3.0` [VERIFIED: executed]. Vitest 5's range is the same family. Use `--ignore-engines` locally or Node 22/24; CI's `thinxcloud/console-build-env:vue` image already installs Cypress in `test_vue_next`, so it adds no new constraint. [ASSUMED: the image's Node is within range — it installs cypress today]

## Code Examples

### Spec helper (mirror of `main.js` wiring; same as `tests/unit/stores.mjs`)
```js
// vue/next/tests/logic/helpers/pinia.js
import { createPinia, setActivePinia } from 'pinia';
import { createApp, markRaw } from 'vue';
export function freshPinia(api = {}) {
  const pinia = createPinia();
  pinia.use(({ store }) => { store.$api = markRaw(api); });
  createApp({}).use(pinia);          // plugins are queued until installed in an app
  setActivePinia(pinia);
  return pinia;
}
```

### Table-driven semantic proof over the REAL `Api` (executed in scratch; passes)
```js
// vue/next/tests/logic/list-stores.spec.js  (shape; subjects = apikeys, channels, repositories, devices, enviros, admin)
import { describe, it, expect, vi, afterEach } from 'vitest';
import Api from '../../src/core/api.js';
import { freshPinia } from './helpers/pinia.js';

afterEach(() => vi.unstubAllGlobals());
const reply = (status, body) => vi.fn(async () => ({ ok: status < 400, status, text: async () => JSON.stringify(body) }));

describe.each(SUBJECTS)('$name', (s) => {
  it('a network failure throws and leaves the list untouched', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    freshPinia(new Api('https://api.test'));
    const store = s.use();
    store[s.key] = s.rows();
    await expect(store[s.fetch]()).rejects.toThrow('Could not reach the server.');
    expect(store[s.key]).toEqual(s.rows());
  });
  it('a refused reply resolves and keeps the list; an empty envelope empties it', async () => { /* 502 JSON -> kept; {success:true} -> s.empty */ });
});
```
`fetch` is read as a global inside `api.js` `request()`; GETs never go through `fetchWithCsrf`, so no cookie/`document` stub is needed for reads. Writes use a stub `$api` object (`{ $post: async () => ... }`) because non-GET calls run `fetchWithCsrf`/cookie priming.

### Admin guard through the REAL `router.js` (executed in scratch; passes)
Needs 4 stubbed globals before the dynamic import, because `createWebHashHistory()` runs at module load and vue-router calls `document.querySelector`:
```js
vi.stubGlobal('location', loc);   // { host, pathname, search, hash, href, origin }
vi.stubGlobal('history', hist);   // { state, pushState, replaceState, go, back, forward }
vi.stubGlobal('window', { location: loc, history: hist, addEventListener(){}, removeEventListener(){}, scrollX: 0, scrollY: 0 });
vi.stubGlobal('document', { querySelector() { return null; }, cookie: '', addEventListener(){}, removeEventListener(){} });
const { pinia } = await import('../../src/pinia.js');
pinia.use(({ store }) => { store.$api = markRaw(api); });
createApp({}).use(pinia);                     // REQUIRED (Pitfall 2)
useAuthStore(pinia).accessToken = 'tok';      // skip hydrate: authed
const { default: router } = await import('../../src/router.js');
await router.push('/app/admin/users');
expect(router.currentRoute.value.path).toBe('/app/dashboard');   // network failure -> fails closed
expect(api.getCalls).toEqual(['/profile']);                       // the sentinel DID trigger the fetch
```
Use a `vi.resetModules()`/one `describe` per scenario (the router and pinia are module singletons).

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Vue-2-bound `.cjs` harness (`vue-template-compiler`, stripped imports) | Vitest through the Vite config | This phase (TEST-02) | Specs import the real modules; no `new Function` loaders. |
| Plain-Node `.mjs` checks chained with `&&` (Phase 2/3 `vue/next/tests/unit`) | Keep for source-scan gates; logic specs move to Vitest | This phase | `tests/unit/stores.mjs` is folded into Vitest and its entry removed from `test:unit`. |

**Deprecated/outdated:** the Phase 3 VALIDATION doc's "Vitest" row was aspirational — Vitest is not installed today.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Dead mutations (`auditlog.saveItems`, `enviros.saveItems`) may be dropped (precedent: `buildlog.saveItems`). Verified no `commit(`/`mapMutations` outside the stores except `profile/saveProfile`, `auth/setUser` (grep), but a future Phase 5-6 page port could look for them. | Per-module notes | Low: re-adding is one inline function; pages in Phase 5-6 call actions only. |
| A2 | CI image `thinxcloud/console-build-env:vue` runs Node within `^22.12 \|\| ^24 \|\| >=26` (it installs `cypress@16.3.0` with the same family today). | Pitfall 7 | Medium: `yarn install` in `test_vue_next` would fail on the engine check; surfaces immediately on the first CI run. |
| A3 | Counting `$api` calls (not `vi.spyOn(store, 'action')`) is the robust way to assert "no follow-up read"; `spyOn` on Pinia actions was not exercised here. | Validation Architecture | Low. |
| A4 | The planner accepts a single `checkpoint:human-verify` for `vitest` (seam verdict SUS/`too-new`) as for Phase 3's packages. | Package audit | Low: fallback `vitest@5.1.1`. |
| A5 | Keeping one logic-spec file set under `vue/next/tests/logic/` (not `tests/unit/`) is acceptable; naming is Claude's discretion per CONTEXT. | Structure | None. |

## Open Questions

1. **Where should the plain-Node `stores.mjs` end up?**
   - Known: it covers profile/layout only and uses the same helper shape as the planned Vitest helper.
   - Recommendation: port its assertions into `tests/logic/` (profile, layout, plus auth where cheap) and delete the file and its `test:unit` entry in the same plan, so there is one place for store logic.
2. **Should `auth` get Vitest coverage of `hydrateSession`/`logout`?**
   - `audit-gaps-v118.cjs` G7 (`logout` resets profile to `{}`, `clearSession` alone keeps it) is part of the admin-guard invariant. Recommend covering G7's store half (`logout` -> `profile.profile` equals `{}`; `clearSession` leaves it) since `fetch('/logout')` can be stubbed.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | Vitest, yarn | yes (but out of engines range locally) | 25.1.0 | Node 22/24, or `yarn --ignore-engines` locally (CI image unaffected, see A2) |
| yarn classic | install | yes | 1.22.22 | — |
| vitest | specs | not installed | 5.1.2 on registry | install via the checkpointed `yarn add -D` |
| jsdom / happy-dom | not needed | — | — | node env + 4 stubbed globals for the router spec |

**Missing dependencies with no fallback:** none. **With fallback:** vitest (install).

## Validation Architecture

> `workflow.nyquist_validation` is absent in `.planning/config.json` -> enabled. This section seeds `04-VALIDATION.md`.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 5.1.2 (new) for store/router logic; plain-Node `.mjs` for source-scan gates (existing style); frozen `.cjs` suite (Vue 2 tree, untouched) |
| Config file | `vue/next/vite.config.js` (add `test: { include: ['tests/logic/**/*.spec.js'] }`; no separate vitest config) |
| Quick run command | `cd vue/next && npx vitest run tests/logic/<file>.spec.js` |
| Full suite command | `cd vue/next && yarn test:unit` (== existing chain `&& vitest run`) and `cd vue && LC_ALL=C yarn test:unit` for the frozen suite |
| Estimated runtime | Vitest logic suite < 10 s (scratch run: 2 files in 1.25 s) |

### Preserved-semantics invariants the spec set must sample (observable boundaries)

| ID | Invariant (boundary) | Store(s) | How to sample | Source oracle (`.cjs`) |
|----|---|---|---|---|
| V1 | **Network error throws** `Could not reach the server.` and leaves state byte-equal to the seed | admin(`fetchUsers`), apikeys, channels, devices(`fetchItems`), enviros(`fetchItems`), repositories(`fetchRepositories` **and** `fetchItems` delegate), profile | real `Api`, `fetch` rejects (`TypeError`); also a reply whose `text()` rejects (mid-stream failure, `api.js` guard) | `audit-gaps-v118` S1, S1b; `close-out-v118` W-offline |
| V2 | **Strict loaders throw on any failure**, with their own messages: `rsakeys.fetchItems` -> `Could not load deploy keys.`, `transformers.fetchItems` -> `Could not load transformers.` (also when `response.info` missing), `devices.loadDevices` -> `Could not load devices.`, `enviros.loadItems` -> `Could not load environment variables.` (non-array response included) | rsakeys, transformers, devices, enviros | 502 JSON, `{success:false}`, non-array response | `transformers-enviros` B7, E8; `deploy-key-actions` |
| V3 | **Refused reply keeps the list and resolves**; **empty success envelope** resolves and sets the empty value (`[]` / `{}`) and never throws | admin, apikeys, channels, devices, enviros, repositories, profile, stats, auditlog, buildlog | 502 JSON with a seeded list; `{success:true}` | `audit-gaps-v118` S2; `close-out-v118` I8 |
| V4 | **Never-throw loaders stay never-throw**: `auditlog.fetchAuditlog`, `stats.fetchStats/fetchToday` resolve and keep state on network failure and refusal; `fetchAuditPage` returns `{ ok:false }` and never mutates | auditlog, stats | `fetch` rejects / 502 | `log-paging-store`; `close-out-v118` |
| V5 | **Write succeeded + follow-up read fails => `{...result, refreshed:false}`**; working follow-up returns the result unchanged with exactly one follow-up (`fetchItems`, or `fetchRepositories` for repositories); a failed write returns its result unchanged with **no** follow-up | apikeys, channels, enviros, repositories, profile(done), devices.revokeDevices, transformers.saveTransformers | stub `$api` (`$post/$put/$delete`) + count `$get` calls | `audit-gaps-v118` S3; `transformers-enviros` S2, E10 |
| V6 | **`profile` is `{}` until fetched; admin guard fails closed**: initial `profile` deep-equals `{}`; success-without-response stores `{}`; refused/networkError leaves it `{}`/unchanged; only `admin === true` passes (`'true'`, `1`, `false`, missing all redirect); a loaded admin/non-admin is decided with **zero** fetches; `auth.logout` resets to `{}` while `clearSession` alone does not | profile, auth, router | store spec + real-router spec (4 stubbed globals; assert `$get` called with `'/profile'`) | `audit-gaps-v118` G1-G7; `tests/unit/stores.mjs` |
| V7 | **No-follow-up writes**: `rsakeys.createItem/renameItem/deleteItems` each send exactly one request (`PUT`/`PATCH`/`DELETE /rsakey`, JSON bodies `{"name":..}`, `{"filename":..,"name":..}`, `{"filenames":[..]}`) and never `$get` | rsakeys | stub `$api` whose other verbs throw | `deploy-key-actions` K3, K3b |
| V8 | **Transformers write protocol**: `updateItem` refuses without writing (`Transformer name is required.` / `Transformer body is missing.` / `Transformer not found.`); `deleteItems` re-reads, removes only the given utids in **one** write, and writes nothing when none exists (`{success:true}`); `createItem` returns `utid` merged and base64-encodes the body; `saveTransformers` -> `refreshed:false` on failed re-read | transformers | stub `$api` over a stateful fake profile document; assert the `POST /profile` payload | `transformers-enviros` S1, S2, K1 |
| V9 | **Row shaping & sorting**: apikeys `display` mask (`…`+last 10 when length > 10, else full name; item fields win); devices `id === udid`; rsakeys `id = filename \|\| key`, sorted newest first; enviros `{id:index,label}`; channels/repositories `{id:key,...item}`; transformers non-array -> `[]`, `id = utid \|\| String(index)`; getters `getByUdid`, `getByUtid`, `getTimeline` | apikeys, devices, rsakeys, enviros, channels, repositories, transformers, stats | pure data in, `store.items` out | `milestone-v116`, `device-list-parity` |
| V10 | **Cross-store, lazy**: `stats.fetchDashboard` calls `/stats`, `/logs/audit`, `/logs/build` once each and **resolves even when one rejects**; importing a store module performs no store call at module top level | stats, auditlog, buildlog | stub `$api` with a rejecting `$get` for one path; source-scan gate for top-level `use*Store(` | (new; Vuex `dispatch` semantics) |
| V11 | **Structure gate (source-scan, plain Node, comment-stripped)**: all 14 ids exist (`defineStore('layout'|'auth'|'repositories'|'apikeys'|'rsakeys'|'enviros'|'channels'|'profile'|'transformers'|'devices'|'buildlog'|'auditlog'|'stats'|'admin'`); no `from 'vuex'`/`require('vuex')`; no `Vue.set`; no `mutations:` key; every store uses `state: () =>`; no `use*Store(` call at column-0/module scope in `src/stores/*.js`; `main.js` still has `pinia.use(` before `app.use(pinia)` | all | `tests/unit/stores-contract.mjs` with `stripComments` | `boot-contract.mjs` style |

Mutation/sentinel sanity (Nyquist "would the spec fail if broken"): each of V1/V2/V5/V6 must be demonstrably red against a seeded fault (e.g. in a throwaway run, delete the `networkError` branch or the `refreshAfter` try/catch and confirm the spec fails) — record it in the plan SUMMARY, do not commit the fault.

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| STATE-01 | 14 Pinia stores, no vuex import / `Vue.set`, factory state, lazy cross-store | source-scan (node) + vitest import smoke | `cd vue/next && node tests/unit/stores-contract.mjs && node ../scripts/check-vue2-constructs.cjs` | Wave 0 (new) |
| STATE-02 | V1-V10 | unit (vitest) | `cd vue/next && npx vitest run` | Wave 0 (new) |
| TEST-02 | Vitest suite green in CI; `.cjs` suite green and unedited | CI | `cd vue/next && yarn test:unit` and `cd vue && LC_ALL=C yarn test:unit`; `git diff --stat vue2-frozen..HEAD -- vue ':!vue/next'` empty of `tests/unit/*.cjs` changes | Wave 0 |

### Sampling Rate
- **Per task commit:** `cd vue/next && npx vitest run tests/logic/<touched-store>.spec.js && node tests/unit/stores-contract.mjs`
- **Per wave merge:** `cd vue/next && yarn test:unit && yarn build && yarn test:contract`
- **Phase gate:** both full suites green (`vue/next` `yarn test:unit`, `vue` `yarn test:unit`) before `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] `vue/next/package.json` + `yarn.lock`: `vitest@5.1.2` (checkpoint:human-verify first); `tests/unit/pins.cjs`: add `vitest` to a `PINNED` group
- [ ] `vue/next/vite.config.js`: `test: { include: ['tests/logic/**/*.spec.js'] }`
- [ ] `vue/next/package.json`: `test:unit` ends with `&& vitest run` (also optional `test:logic: vitest run`)
- [ ] `vue/next/tests/logic/helpers/pinia.js` (shared `freshPinia`), `fake-fetch` helper (reply/reject)
- [ ] `vue/next/tests/unit/stores-contract.mjs` (V11) with a seeded-red selftest like the other gates
- [ ] Decide `tests/unit/stores.mjs`: fold into Vitest and delete (recommended)

### Dual-suite CI (confirmed)
`.circleci/config.yml` already runs both side by side in the single `main` workflow: job `test_vue` (`cd vue && LC_ALL=C yarn test:unit`, Vue 2, `--openssl-legacy-provider`) and job `test_vue_next` (`cd vue/next && yarn install --frozen-lockfile --ignore-scripts && yarn test:unit && NODE_ENV=production yarn build && yarn test:contract && node scripts/check-vue2-constructs.cjs`). Adding `vitest run` to `vue/next`'s `test:unit` is the only CI change needed; no workflow edit. The Dockerfile `build-vue3` stage runs `yarn build && yarn test:contract` only (vitest is installed there as a devDependency but never invoked). The frozen suite stays green because Phase 4 changes nothing under `vue/` except `vue/next/**`.

## Security Domain

`security_enforcement` is absent (enabled). This phase moves client state code; it adds no new endpoints, inputs or secrets.

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | indirect | Tokens stay memory-only in the already-ported `auth` store; do not add persistence to any new store (no `localStorage`/`sessionStorage`; `boot-contract.mjs` already scans `auth.js`) |
| V3 Session Management | indirect | `logout` resets `profile` to `{}` (identity switch); covered by V6 |
| V4 Access Control | yes (UX gate) | Admin guard fails closed on `{}`/refused/network failure; API remains authoritative (`router.js:77-95` comment) |
| V5 Input Validation | no new input | `transformers.updateItem` refuses empty alias/non-string body before any write (V8) |
| V6 Cryptography | no | none; `crypto.randomUUID` is only an id generator |
| V10 Supply chain | yes | exact pin + `pins.cjs` + `--ignore-scripts` + legitimacy checkpoint for `vitest` |

### Known Threat Patterns
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Stale admin profile after identity switch | Elevation of Privilege | `auth.logout` -> `useProfileStore().saveProfile({})` (done); spec V6 |
| Secret leakage in specs/logs | Information Disclosure | Fixtures use `example.invalid`/`api.test`; never real keys; do not log request bodies (`createItem`/`updateItem` carry key material/transformer code) |
| Malicious devDependency install script | Tampering | `yarn add -D vitest@5.1.2 --exact --ignore-scripts`; verify `scripts.postinstall` empty |

## Sources

### Primary (HIGH confidence)
- Read this session: `vue/src/store/{index,admin,apikeys,auditlog,channels,devices,enviros,repositories,rsakeys,stats,transformers}.js`, `vue/next/src/stores/{auth,profile,layout,buildlog,build}.js`, `vue/next/src/{main,router,pinia}.js`, `vue/next/vite.config.js`, `vue/next/package.json`, `vue/next/tests/unit/{stores,pins,vite-config,boot-contract}.mjs|cjs`, `vue/next/tests/contract/drift-guard.cjs`, `vue/scripts/check-vue2-constructs.cjs`, `.circleci/config.yml`, `vue/Dockerfile` (build-vue3), `vue/tests/unit/{audit-gaps-v118,close-out-v118,deploy-key-actions,transformers-enviros}.cjs` (relevant regions), `.planning/{REQUIREMENTS,STATE,ROADMAP}.md`, `04-CONTEXT.md`.
- Executed in a scratch copy of `vue/next`: `yarn add -D vitest@5.1.2`, `vitest run` (default include sweeps cypress specs and fails; `test.include` fixes), real-`Api` network-failure spec, real-`router.js` admin-guard spec (passes; false-positive without `createApp().use(pinia)`), `vite-config.mjs` and `vite build` with the `test` key.
- npm registry: `npm view vitest time|peerDependencies|engines|dependencies`; `gsd-tools query package-legitimacy check --ecosystem npm vitest` (SUS, `too-new`).

### Secondary (MEDIUM) / Tertiary (LOW)
- None. No web sources were needed; Pinia/Vitest behaviour was verified by execution.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — registry + execution; one SUS seam verdict is age-only.
- Architecture/mapping: HIGH — Phase 3 ports are the executed precedent; all 10 sources read in full.
- Pitfalls: HIGH — Pitfalls 1, 2, 7 observed by execution; 3-6 by reading.
- Validation set: HIGH for V1-V9 (traced to existing `.cjs` oracles); V10-V11 are new constructions.

**Research date:** 2026-12-11
**Valid until:** 2026-12-25 (vitest 5.2 beta in flight; re-check `npm view vitest dist-tags` before pinning if planning slips)
