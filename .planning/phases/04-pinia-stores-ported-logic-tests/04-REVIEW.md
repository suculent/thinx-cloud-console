---
phase: 04-pinia-stores-ported-logic-tests
reviewed: 2026-12-11T17:40:00Z
depth: standard
files_reviewed: 28
files_reviewed_list:
  - vue/next/src/stores/admin.js
  - vue/next/src/stores/apikeys.js
  - vue/next/src/stores/auditlog.js
  - vue/next/src/stores/channels.js
  - vue/next/src/stores/devices.js
  - vue/next/src/stores/enviros.js
  - vue/next/src/stores/repositories.js
  - vue/next/src/stores/rsakeys.js
  - vue/next/src/stores/stats.js
  - vue/next/src/stores/transformers.js
  - vue/next/src/components/Notifications/Notifications.vue
  - vue/next/tests/logic/helpers/pinia.js
  - vue/next/tests/logic/helpers/fake-fetch.js
  - vue/next/tests/logic/admin.spec.js
  - vue/next/tests/logic/admin-guard.spec.js
  - vue/next/tests/logic/apikeys.spec.js
  - vue/next/tests/logic/auditlog.spec.js
  - vue/next/tests/logic/channels.spec.js
  - vue/next/tests/logic/devices.spec.js
  - vue/next/tests/logic/enviros.spec.js
  - vue/next/tests/logic/repositories.spec.js
  - vue/next/tests/logic/rsakeys.spec.js
  - vue/next/tests/logic/shell-stores.spec.js
  - vue/next/tests/logic/stats.spec.js
  - vue/next/tests/logic/transformers.spec.js
  - vue/next/tests/unit/stores-contract.mjs
  - vue/next/tests/unit/pins.cjs
  - vue/next/vite.config.js
  - vue/next/package.json
findings:
  critical: 0
  warning: 2
  info: 3
  total: 5
  necessity: 0
status: issues_found
---

# Phase 4: Code Review Report

**Reviewed:** 2026-12-11
**Depth:** standard
**Files Reviewed:** 28 (plus `yarn.lock`, read for the vitest pin only)
**Status:** issues_found (no blocker, no high; 2 low-severity warnings and 3 nits)

Severity mapping for the requested scale: blocker 0, high 0, medium 0, low 2 (WR-01, WR-02), nit 3 (IN-01..IN-03).

## Summary

The 10 ports are faithful to their frozen Vuex sources. I read each `vue/next/src/stores/<name>.js` against `vue/src/store/<name>.js` line by line and found no behavior change, no broken `this` binding, no cross-store call at module top level, and no reactivity problem. The test and gate code has two small weaknesses, none of which hides a wrong contract today.

Verification run on the working tree: `npx vitest run` gives 12 files and 173 tests, all green. `node tests/unit/stores-contract.mjs --selftest` catches all six seeded faults and passes the clean fixture. `yarn test:unit` is green end to end. `git diff --stat e732b78..HEAD` shows nothing changed under `vue/` outside `vue/next/` (the frozen Vue 2 tree is untouched) and no `vue/next/src` file other than the 10 stores and `Notifications.vue` (a comment-only edit).

### Fidelity evidence, per store (frozen -> port)

| Store | Checked | Result |
|---|---|---|
| apikeys | `{ id, display, ...item }` (backend wins); `display` = `'…' + last 10` only when `name.length > 10`; `result.response \|\| []`; throws only on `networkError`; `refreshAfter(this)` -> `fetchItems` | identical |
| channels | `{ id, ...item }`; `$put /mesh`; `$delete /mesh {mesh_ids}`; networkError-only throw; `refreshAfter` -> `fetchItems` | identical |
| repositories | `{ id, ...item }`; `refreshAfter` -> `fetchRepositories` (not `fetchItems`); `fetchItems` is `return this.fetchRepositories()` so rejection propagates; five headers incl. `pos: null` | identical |
| enviros | `{ id: index, label }`; lenient `fetchItems` (networkError-only) vs strict `loadItems` (`!result \|\| !success \|\| !Array.isArray`); `refreshAfter` -> `fetchItems`, not `loadItems`; dead `saveItems` dropped (it was never committed) | identical |
| devices | `{ ...item, id: item.udid }` (id wins); `fetchItems` networkError-only vs strict `loadDevices` (`Could not load devices.`); inline `revokeDevices` refresh only on `result.success`; every `(_, {…})` became `({…})`; `getByUdid` curried getter kept | identical |
| rsakeys | `{ ...items[id], id: filename \|\| id }` (id wins), sort `new Date(b.date) - new Date(a.date)`; `fetchItems` throws `Could not load deploy keys.` on `!result \|\| !success` (no networkError branch); `createItem`/`renameItem`/`deleteItems` are single requests with no follow-up read | identical |
| transformers | `saveItems` folded inline with the non-array -> `[]` branch and `{ id: utid \|\| String(index), ...t }`; every `state.items` read in `createItem`/`updateItem`/`deleteItems` sits after `await this.fetchItems()`; refusal returns precede any `$post`; `saveTransformers` gives `refreshed:false` on a failed re-read; `createItem` merges `utid` | identical |
| admin | `fetchUsers` returns the raw `result`; throws only on `networkError`; pass-throughs keep their paths and bodies | identical |
| auditlog | no `networkError` branch (never throws); `fetchAuditlog` assigns `items` verbatim and `paging = normPaging(...)`; `fetchAuditPage({ cursor } = {})` try/catch returns `{ ok:false }`. I confirmed `normPaging` is idempotent from `logPaging.js` (cursor, limit and `has_more` are all stable on a second pass), so dropping the Vuex double call is safe. | identical |
| stats | `fetchStats`/`fetchToday` update on success only and never throw; `fetchDashboard` is `Promise.allSettled` with the same three members and no return value; the sibling stores are resolved inside the action | identical |

Structure checks that held for all 10: `state: () =>` factory, no `mutations:` key, no `vuex` import, `this.$api` only (no per-store import), no module-level `use*Store()` call. `stats.js` imports `useAuditlogStore` and `useBuildlogStore` at the top but only calls them in `fetchDashboard`, and `buildlog.fetchBuildLog` exists. The deliberately non-unified error contracts and the two row-key orders match the frozen sources and were not normalized.

## Warnings

### WR-01: `top-level-store-call` gate is line-based, so it misses indented module-scope calls and false-positives on a col-0 helper

**File:** `vue/next/tests/unit/stores-contract.mjs:78-84`
**Issue:** Rule 5 flags a line only when it contains `use[A-Z]\w*Store(` and does not start with whitespace. A real module-scope call that happens to be indented passes silently, for example `if (cond) {\n  useAuthStore();\n}` or `const x = wrap(\n  useAuthStore(),\n);` at file scope. In the other direction, a legitimate non-indented `export function useFooStore() {` or `function useBar() { return useXStore(); }` helper at column 0 would be reported as a top-level call. The invariant it guards (V10, research Pitfall 6, a boot-order cycle) is the one the locked decision cares about, and `--selftest` seeds only the column-0 case, so the gap is not visible. No store trips this today.
**Fix:** Track brace depth over the comment-stripped text and flag a `use*Store(` call only at depth 0, and add a selftest fixture with an indented module-scope call:
```js
let depth = 0;
stripped.get(f).split('\n').forEach((line, i) => {
  if (depth === 0 && /\buse[A-Z]\w*Store\s*\(/.test(line) && !/\bfunction\b|=>/.test(line)) {
    fail('top-level-store-call', `${rel(f)}:${i + 1}`);
  }
  depth += (line.match(/[({[]/g) || []).length - (line.match(/[)}\]]/g) || []).length;
});
```
(Or, simpler and sturdier, import each store module in a Vitest spec with no active pinia and assert no throw, which exercises module scope for real.)

### WR-02: admin spec does not pin the empty-success contract that V3 lists for admin

**File:** `vue/next/tests/logic/admin.spec.js:23-62` (store: `vue/next/src/stores/admin.js:18`)
**Issue:** 04-RESEARCH V3 says an empty `{ success: true }` envelope "resolves and sets the empty value". Every other list store has that test. `admin.fetchUsers` does `this.users = result.response`, with no `|| []`, exactly as the frozen source does. A `{ success: true }` reply therefore sets `users` to `undefined` and `getUsers` returns `undefined`. The port is faithful (the frozen Vue 2 `AdminUsers.vue:68` masks it with `this.getUsers() || []`), but the spec is silent. The Phase 5 port of `AdminUsers.vue` could then drop the `|| []` guard and nothing would go red, and the page would throw on `.length`.
**Fix:** Add a case that states the real contract, so the page port has to keep the guard:
```js
it('sets users to undefined on { success: true } with no response (the page guards with || [])', async () => {
  vi.stubGlobal('fetch', reply(200, { success: true }));
  const store = storeOver(new Api(HOST));
  store.users = structuredClone(SEED);
  const out = await store.fetchUsers();
  expect(out.success).toBe(true);
  expect(store.users).toBeUndefined();
});
```
Note the guard requirement in the Phase 5 AdminUsers plan. Do not change the store: that would be a behavior change against the frozen source.

## Info

### IN-01: `stripComments` can blank real code and misses glued line comments

**File:** `vue/next/tests/unit/stores-contract.mjs:20-24`
**Issue:** Block comments are stripped before line comments, so a `//` comment whose text contains `/*` makes the regex swallow everything up to the next `*/`, possibly blanking real code and hiding a `vuex` import or a `mutations:` key. The line-comment rule also requires whitespace before `//`, so `x;//c` is left in. Neither pattern occurs in the tree now. The same helper shape is copied from `boot-contract.mjs`, so this is inherited.
**Fix:** Strip with a single alternation pass, for example `/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g`, optionally string-aware, so the earliest delimiter wins.

### IN-02: V1 "body stream fails" is sampled for only two of the seven stores that list it

**File:** `vue/next/tests/logic/apikeys.spec.js:33`, `vue/next/tests/logic/auditlog.spec.js:63` (absent from admin, channels, devices, enviros, repositories)
**Issue:** `replyTextThrows` (the mid-stream `networkError` path in `core/api.js`) is exercised only in the apikeys and auditlog specs. The other `networkError`-throwing stores share the same `Api` code path, so the risk is low, but V1 names admin, channels, devices, enviros and repositories for it.
**Fix:** Optional. Add one `replyTextThrows(200)` case to each of those specs, or a table-driven spec over the five stores as the research sketched.

### IN-03: `stats.fetchDashboard` resolves sibling stores eagerly inside the `allSettled` array literal

**File:** `vue/next/src/stores/stats.js:37-41`
**Issue:** `useAuditlogStore()` and `useBuildlogStore()` run synchronously while the array is built, so with no active pinia they would throw before `allSettled` and `fetchDashboard` would reject, which Vuex `dispatch` never did (research Pitfall 6). The runtime has an active pinia from `app.use(pinia)`, and the spec covers the lazy resolution, so this is not a defect. It matches the `auth.logout` precedent and the locked "no argument, active pinia" decision, so no change is needed. It is noted only because the rejection path depends on active-pinia state.
**Fix:** None required. If it is ever hardened, resolve the stores in a `try` before building the array, or pass `this._p`, but that departs from the locked decision.

---

_Reviewed: 2026-12-11T17:40:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
