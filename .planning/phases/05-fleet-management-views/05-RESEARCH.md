# Phase 5: Fleet Management Views - Research

**Researched:** 2026-12-11
**Domain:** Strict-parity Vue 2 (Bootstrap-Vue, Vuex) to Vue 3 (bootstrap-vue-next 1.2.4, Pinia) port of 8 fleet views, Options API
**Confidence:** MEDIUM-HIGH (frozen code and bvn 1.2.4 dist read directly; a few runtime behaviours listed as `[ASSUMED]` need a spike or a spec to confirm)

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

### D-01 — Strict parity only (operator decision 2026-12-11)
Reproduce Vue 2 behavior exactly. The ONLY permitted non-parity changes are those forced by the
stack swap: Bootstrap 5 visual deltas, toast look, Chart.js 4 rendering, and dayjs wording. No
opportunistic redesign, no new UX, no a11y/refactor side-quests. The Cypress specs are the oracle.

### D-02 — Options API, mechanical port
Every page stays on the **Options API** (no `<script setup>`/Composition rewrite). Use an
allowlist codemod plus hand review of events, `v-model` and slots. `mapGetters` stays inside
`methods:` (the v1.999 Phase 6 convention). Keep plain `<table>` elements — do NOT introduce
`BTable`.

### D-03 — Two sub-slices, in order
- **5a** — the five simple CRUD pages, plus the shared components `List`, `IconButton`
  (already ported in Phase 3) and `PlatformBullet`. These prove the modal + form patterns on
  low-stakes pages first.
- **5b** — Devices list, Device Detail, and `BuildLogDialog`. Higher risk: DeviceDetail is
  ~937 LOC with the densest `b-*` usage, `BFormTags`, modal-heavy flows and confirm-on-leave.

### D-04 — 5b technical specifics (from ROADMAP)
- `require.context` → `import.meta.glob`.
- `moment` → `dayjs` with the `relativeTime` plugin and the SAME buckets. Relative times
  ("Last seen") must show text, never a literal `0`.
- The one-time API-key and private-key modals appear exactly once per creation with no duplicate
  ids on re-open; repository auto-alias, duplicate detection and device count are preserved.
- Destructive bulk actions require an explicit confirm (Esc or backdrop cancels); the selection
  is pruned after a revoke. Device Detail confirm-on-leave prompts with "Keep editing" focused.

### D-05 — Devices list Actions labels (Vue 2 parity-fix 2026-12-10, MUST match)
Per-row / per-card actions are **Build**, **Log** (`fa fa-file-text-o`, opens the build log;
`data-cy` `row-log`/`card-log`), **View** (`fa fa-eye`, opens Device Detail; `data-cy`
`row-detail`/`card-detail`) and **Revoke**. NOT the former "View log" / "Edit (pencil)". The
oracle `device-list-parity.cjs` already asserts Log/View — the Vue 3 port must match it.

### Claude's Discretion

- File/component naming within `vue/next/src/pages`, internal helper decomposition, and the exact
  plan/wave breakdown across 5a/5b.
- Whether 5b warrants a dedicated research pass (ROADMAP flags `--research-phase` for it — the
  planner/orchestrator should run research before planning 5b given DeviceDetail's size).
- Test granularity for the ported Cypress specs, within the parity-oracle requirement.

### Deferred Ideas (OUT OF SCOPE)

None outstanding — the operator confirmed strict parity and unbroken 5→8 pacing on 2026-12-11.
Out of scope per the phase boundary: History/Account/Transformers/Dashboard views (Phase 6), parity sweep
and hardening (Phase 7), cutover (Phase 8). No admin pages (`admin/users` stays a `PagePlaceholder`).

### Carry-in concerns (CONTEXT.md, addressed in this phase)
- **UNREG-01 (04-SECURITY.md):** router guard uses case-sensitive `to.path.startsWith('/app')` /
  `startsWith('/app/admin')`; vue-router matches case-insensitively, so `/APP/...` skips the auth check and
  `/app/ADMIN/...` skips the admin check. Fix via `to.matched` / route meta or `sensitive: true`, plus a mixed-case spec.
- **WR-02 (04-REVIEW.md):** a page rendering a store list must tolerate an undefined/empty list exactly as the frozen page did.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| MGMT-01 | API Keys page (list, create, one-time key modal, delete) | Per-page map: Apikeys; AppModal/showModal/copied wrappers; no oracle spec exists (new spec needed) |
| MGMT-02 | Repositories page (list, create, auto-alias, duplicate detection, delete) | Per-page map: Repositories; `List` + `PlatformBullet`; `repositories.spec.js` shared oracle; "device count" does not exist in frozen code |
| MGMT-03 | RSA (Deploy) Keys page (list, create, one-time pubkey, rename, delete) | Per-page map: Rsakeys; `rsakeys.spec.js` oracle |
| MGMT-04 | Environment Globals page | Per-page map: Enviros (`loadItems`, not `fetchItems`); `enviros.spec.js` oracle |
| MGMT-05 | Mesh Channels page | Per-page map: Channels; no oracle spec (new spec needed) |
| DEV-01 | Devices list: filter, sort, search, grid/list toggle, per-row and bulk actions | Per-page map: Devices; `devices.spec.js` + `device-list-parity.cjs` as behavioural reference |
| DEV-02 | Device Detail with settings, transformers, enviros, build history, confirm-on-leave | Per-page map: DeviceDetail; BFormTags, event-drift table, DeviceMap hidden scope item |
| DEV-03 | Build-Log dialog reachable from Devices and Device Detail | `BuildLogDialog.vue` and `utils/buildLog.js` already ported in Phase 3 (03-09); DEV-03 is wiring plus a Vue 3 spec |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

There is no project-level `CLAUDE.md` in `services/console`. The directives come from `/Users/sychram/Repositories/thinx-api/thinx-device-api/AGENTS.md` (public repo) and the user's global `~/.claude/CLAUDE.md`. [VERIFIED: ls of repo root and parents this session, no CLAUDE.md found]

- Port target is `vue/next/**` only. Frozen `vue/src`, `vue/tests`, `vue/scripts` are read-only; any commit touching them needs a `Vue2-Freeze:` trailer (`vue/scripts/check-vue2-freeze.cjs`, trailer regexp `^Vue2-Freeze:[ \t]*(security|rollback|parity-fix)\b`).
- Push parent commits to `thinx-staging` only; never push to `main`; keep commit and push in separate calls; a `thinx-staging` push is the production deploy.
- Never print secrets or dump the environment. Keep plaintext device port 7442 and plain MQTT (irrelevant to this UI phase but a standing rule).
- Request-derived values in logs go through `lib/thinx/logsafe.js` (API side; no impact here). The console never logs tokens or key values; the one-time API/RSA key values must not be persisted or logged.
- No new top-level dependencies without the exact-pin plus legitimacy-checkpoint ceremony (`vue/next/tests/unit/pins.cjs`).
- Global: SSH aliases live in `~/.aliases` (not needed for this phase).

## Summary

Phase 5 ports eight views to `vue/next` at strict parity. The Phase 3 primitive layer (`AppModal`, `AppAlert`, `AppCheckbox(Group)`, `confirm()`/`confirmLeave()`, `notify()`/`copied()`, `showModal()/hideModal()`) and the 14 verified Pinia stores mean the page ports are mostly template-and-glue work. Two of the eight deliverables are already done: `BuildLogDialog.vue` and `utils/buildLog.js` were ported in 03-09 and are hosted by `Notifications.vue`; and the `/app/device/:udid` route already exists in `router.js` (as a `PagePlaceholder`). DEV-03 is therefore wiring and a Vue 3 spec, and "add the route" is "swap the component".

The risk is concentrated in 5b. DeviceDetail (957 LOC in the frozen tree) has the densest `b-*` usage and the highest number of bootstrap-vue-next event-drift traps (`@change` on `BFormSelect`/`BFormCheckbox` receives a DOM Event, not the value). It also contains a hidden dependency that neither the ROADMAP nor CONTEXT lists: a `DeviceMap` component that lazy-loads amCharts 4 (the operator adopted a Vue 3 device map in `.planning/STATE.md`/01-RESEARCH D12, but the dependencies, assets and `pins.cjs` entries are not yet in `vue/next`). Related missing pieces: `dayjs` is not a direct dependency, and `vue/next/src/assets/thinx/ioticons/` does not exist (the 73 `b_medium_NN.png` files must be copied byte-identical).

The oracle picture is the second risk. The shared frozen Cypress specs run unmodified against `vue/next` through `scripts/run-oracle.sh --spec '../cypress/integration/<name>.spec.js'`, so no porting is needed; but CI job `oracle_vue_next` only runs `vue/next/cypress/integration/*.spec.js` today, so the Phase 5 shared specs are not gated until a plan extends that command. `build-log-search.spec.js` depends on the Phase 6 History page and cannot pass in Phase 5. Apikeys and Channels have no Cypress oracle at all, and several D-04 invariants (one-time modals, selection-prune after revoke, confirm-on-leave, Esc/backdrop cancel, Last-seen-not-0, UNREG-01) have no oracle in either tree. New Vue 3 local specs are required.

**Primary recommendation:** Execute 5a first (new `List` and `PlatformBullet`, five CRUD pages, extend CI oracle command to the Phase 5 shared specs) and 5b second (assets and deps with a legitimacy checkpoint, `utils/time.js` and `utils/deviceSymbols.js`, `DeviceMap`, Devices, DeviceDetail, router and UNREG-01 fix). Port with the `Notifications.vue`/`BuildLogDialog.vue` conventions, take explicit value arguments via `@update:model-value`, and add Vue 3 local Cypress and Vitest specs for every invariant that has no existing oracle.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| List/CRUD of keys, repos, envs, channels | Browser (Vue pages) | API (`/apikey`, `/source`, `/rsakey`, `/env`, `/mesh`) | UI renders and mutates through Pinia stores that call the API; authorization is server-side |
| One-time key reveal (API key, deploy public key) | Browser (modal state only) | API (returns value once) | Value must live in component state only for the lifetime of the dialog; never persisted or logged |
| Device filtering, sorting, search, selection | Browser | — | Pure client-side over the loaded list (frozen behaviour) |
| Revoke / transfer / push-config / build | API | Browser (confirm + request) | UI confirms and posts; backend executes |
| Relative "Last seen" | Browser | — | `dayjs(...).fromNow()` on ISO strings from the API |
| Device symbol images | CDN / Static (Vite-emitted assets) | Browser | `import.meta.glob` returns hashed URLs; `assetsInlineLimit: 0` keeps them as files for CSP |
| Auth/admin route gating (UNREG-01) | Browser (router guard, UI-only) | API (enforces real authz) | UI guard is convenience; API is the real boundary, but the guard must not be bypassable by URL case |
| Device map | Browser (amCharts 4, lazy) | — | Client-side SVG rendering from device lat/lon |

## Standard Stack

### Core (already in `vue/next/package.json`, exact pins, enforced by `tests/unit/pins.cjs`)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| vue | 3.5.45 | runtime | Phase 1 decision |
| vue-router | 4.6.4 | routing, `beforeRouteLeave`, `sensitive` option | Phase 1 |
| pinia | 4.1.0 | stores (all 14 ported) | Phase 4 |
| bootstrap-vue-next | 1.2.4 | `b-*` components behind `src/ui/*` wrappers | Phase 1 SPIKE-01 |
| bootstrap | 5.3.8 | CSS | Phase 3 |
| unplugin-vue-components | 32.1.0 (+BootstrapVueNextResolver) | kebab `<b-*>` and `v-b-*` directive auto-resolve | SPIKE-01 |
| cypress / @cypress/grep | 16.3.0 / 7.0.0 | oracle | Phase 3 |
| vitest | 5.1.2 | node-env logic specs | Phase 4 |

[VERIFIED: `vue/next/package.json` and `tests/unit/pins.cjs` read this session]

### New in Phase 5 (NOT in `vue/next/package.json` today; require pins.cjs block + legitimacy checkpoint)
| Library | Version | Purpose | Why |
|---------|---------|---------|-----|
| dayjs | 1.11.23 | `fromNow()` replacement for moment (D-04) | Frozen `vue/yarn.lock` resolves 1.11.23; `relativeTime` plugin ships in the package. Present in `vue/next/node_modules` only transitively (cypress) |
| @amcharts/amcharts4 | 4.10.40 | DeviceMap in DeviceDetail | Frozen lock resolves 4.10.40; operator adopted amCharts 4 (STATE/01-RESEARCH D12) |
| @amcharts/amcharts4-geodata | 4.1.32 | `worldLow` geodata for DeviceMap | Frozen lock resolves 4.1.32; latest 4.1.33 (published 2026-12-07) is flagged SUS (too new). Pin 4.1.32 |
| d3-color | 3.1.0 | amCharts 4 needs it (frozen `package.json` pins it in dependencies and resolutions) | Mirror the frozen pin and add a `resolutions` entry if bvn or vite pulls another version [ASSUMED: resolutions block needed in vue/next] |

**Installation (inside `vue/next`, exact pins, after the human-verify checkpoint):**
```bash
yarn add --exact dayjs@1.11.23 @amcharts/amcharts4@4.10.40 @amcharts/amcharts4-geodata@4.1.32 d3-color@3.1.0
```
`vue/next/vite-plugins/ignore-amcharts-export-deps.js` already exists and `tests/unit/ignore-amcharts.cjs` covers it; it is inert until an amCharts dependency exists. [VERIFIED: file present this session; `ls vue/next/vite-plugins`]

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| dayjs relativeTime | hand-written bucketer | rejected: D-04 locks dayjs; hand-rolling reintroduces bucket drift |
| amCharts 4 DeviceMap | defer map | possible only with explicit operator re-scoping; `device-map.spec.js` (shared) would then fail on DeviceDetail cases. See Open Question 1 |

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| dayjs 1.11.23 | npm | many years (1.11.23 published 2026-08-17) | ~122M/wk | github.com/iamkun/dayjs | OK | Approved |
| @amcharts/amcharts4 4.10.40 | npm | many years | ~200k/wk | github.com/amcharts/amcharts4 | OK | Approved |
| @amcharts/amcharts4-geodata | npm | many years; **latest 4.1.33 published 2026-12-07 (too-new)** | n/a | github.com/amcharts/amcharts4-geodata | SUS (too-new) at latest | Flagged: pin 4.1.32 (published 2026-07-27, the version the frozen `vue/yarn.lock` already resolves); planner must add `checkpoint:human-verify` before install |
| d3-color 3.1.0 | npm | many years | very high | github.com/d3/d3-color | already pinned in frozen tree | Approved [ASSUMED: seam not re-run for d3-color] |

[VERIFIED: `gsd-tools query package-legitimacy check --ecosystem npm dayjs @amcharts/amcharts4 @amcharts/amcharts4-geodata` this session; dayjs and amcharts4 OK, geodata SUS too-new; `npm view` dates as above.] These names come from the frozen tree's own `package.json`/`yarn.lock`, which is an authoritative project source, not from web search.

**Packages removed due to SLOP:** none
**Packages flagged SUS:** `@amcharts/amcharts4-geodata` (latest only; pinned 4.1.32 is the frozen-tree version). Planner inserts a `checkpoint:human-verify` before the install task. `npm view <pkg> scripts.postinstall` was not run for these; [ASSUMED] no postinstall script (geodata and dayjs are data/pure-JS packages).

## Architecture Patterns

### System Architecture Diagram

```
Browser (hash router, /app/*)
  |
  v
router.beforeEach  --(UNREG-01: decide from to.matched / route meta, not to.path case)-->  /login | /app/dashboard | continue
  |
  v
Layout (Sidebar, Notifications -> hosts BuildLogDialog) -> <router-view>
  |
  +--> 5a pages (Apikeys / Repositories / Rsakeys / Enviros / Channels)
  |        |  mapActions(useXStore) in methods:   List.vue (table + selection) / plain <table> (Rsakeys, Enviros)
  |        |  AppModal + showModal/hideModal      PlatformBullet (Repositories)
  |        |  confirm()/copied()/notify()
  |        v
  |     Pinia stores (Phase 4) --> core/api.js ($get/$put/$post/$delete) --> THiNX API
  |
  +--> 5b Devices (list|grid, pills, sort, search, selection)
  |        |-- row/card actions: Build -> devices.buildFirmware ; Log -> BuildLogDialog.open({build_id}) ; View -> router push device/:udid ; Revoke -> confirm() -> devices.revokeDevices
  |        |-- bulk: Revoke (confirm), Transfer (AppModal), Push Config (AppModal)
  |        |-- utils/time.js (dayjs fromNow), utils/deviceSymbols.js (import.meta.glob URLs)
  |
  +--> 5b DeviceDetail  (Promise.allSettled load: devices, buildlog, transformers, repositories, apikeys, channels)
           |-- settings saves -> devices.updateDevice / attachSource / attachMesh ...
           |-- BFormTags, selects, switches (value-explicit handlers)
           |-- DeviceMap (amCharts 4 lazy imports; beforeUnmount -> chart.dispose())
           |-- beforeRouteLeave -> confirmLeave() ("Keep editing" focused)
           |-- openBuildLog(build) -> BuildLogDialog (global, in Notifications.vue)
```

### Recommended Project Structure (new files only)
```
vue/next/src/
├── components/
│   ├── List/List.vue                 # 5a shared (port of vue/src/components/List/List.vue)
│   ├── PlatformBullet/PlatformBullet.vue  # 5a shared
│   └── DeviceMap/DeviceMap.vue       # 5b (hidden scope item)
├── pages/
│   ├── Apikeys/Apikeys.vue  Repositories/Repositories.vue  Rsakeys/Rsakeys.vue
│   ├── Enviros/Enviros.vue  Channels/Channels.vue
│   └── Devices/Devices.vue  Devices/DeviceDetail.vue
├── utils/
│   ├── time.js            # dayjs + relativeTime, null guard (next-only, not drift-guarded)
│   └── deviceSymbols.js   # import.meta.glob shared by Devices and DeviceDetail
├── assets/thinx/ioticons/ # b_medium_01..73.png copied byte-identical
└── router.js              # swap PagePlaceholder for real pages; UNREG-01 guard fix
vue/next/cypress/integration/   # new Vue 3 local specs for the invariants without an oracle
vue/next/tests/logic/           # time.spec.js, device-symbols (optional), admin-guard.spec.js case
```

### Pattern 1: Options-API store usage (Phase 4 convention)
`...mapState(useXStore, {...})` and `...mapActions(useXStore, [...])` stay INSIDE `methods:` so `this.getItems()` still returns the value and function getters work as `this.getByUdid()(udid)`. Rename on collision with object maps (e.g. `fetchEnviros: 'fetchItems'`). Reference implementations: `vue/next/src/components/Notifications/Notifications.vue`, `components/Sidebar`, `components/BuildLogDialog/BuildLogDialog.vue`. [CITED: 04-RESEARCH/Phase 4 summaries; files read this session]

### Pattern 2: Declarative modal through the wrapper
```vue
<!-- Source: vue/next/src/ui/AppModal.vue contract (read this session) -->
<AppModal id="create-apikey-modal" title="Create API key" ok-title="Create" @ok="create">
  ...
  <template #footer="{ ok, cancel }"> ... </template>   <!-- not #modal-footer -->
</AppModal>
```
```js
import { showModal, hideModal } from '@/ui/modal.js';
// create(bvModalEvt) { bvModalEvt.preventDefault(); ... hideModal('create-apikey-modal'); showModal('apikey-result-modal'); }
```
`AppModal` is lazy and unmount-lazy by default (true), which is what guarantees the one-time result modal has no duplicate ids on re-open. `useModal().show(id)` is a silent no-op on declarative modals in 1.2.4; always use `showModal(id)`. [VERIFIED: `vue/next/src/ui/*` read this session; 03-UI-SPEC]

### Pattern 3: Value-explicit event handlers
`BFormSelect`, `BFormInput`, `BFormTextarea` emit only `update:modelValue`; `BFormCheckbox` emits only `update:modelValue`/`update:indeterminate`. A written `@change`/`@input` attaches to the inner native element and receives an Event. Use `@update:model-value="handler"` taking the value (note: `null` stays `null`), or the `AppCheckbox`/`AppCheckboxGroup` wrappers whose `@change` carries the value as in Vue 2. [VERIFIED: bvn 1.2.4 dist chunks BFormSelect, BFormCheckbox, BFormInput (`emits: ["update:modelValue"]`, line 82 of BFormInput chunk) read this session]

### Pattern 4: Controlled `pressed` toggles
`BButton :pressed` is a `useModel` prop; without an `onUpdate:pressed` listener the component updates its own local state and desyncs `aria-pressed` when clicking an already-active pill. Port: `<b-button :pressed="x" @update:pressed="() => {}" @click="...">`. The specs assert `aria-pressed` 'true'/'false'. [VERIFIED: `@vue/runtime-core` useModel source read this session]

### Anti-Patterns to Avoid
- **Raw `<b-modal>`/`<b-toast>`, `useModal`/`useToast`, `BModal`/`BToast` outside `src/ui/`**: banned by `tests/contract/check-source-contract.cjs`.
- **`<b-alert show>`**: `show` is not a bvn prop; it never renders. Use `AppAlert` or `:model-value="true"`.
- **Extensionless `.vue` imports** (`@/components/List/List`): gate failure; write `@/components/List/List.vue`.
- **`require(`, `require.context`, `process.env`, `import.meta.env` outside `env.js`, webpack globals**: contract gate.
- **`BTable`**: locked out by D-02; keep plain `<table>`.
- **`beforeDestroy`/`destroyed`, `filters:`, mustache pipe, `.sync`, `slot=`/`slot-scope`, `$listeners`, `.native`, `Vue.set`, `this.$on/$off`**: `scripts/check-vue2-constructs.cjs` fails the build.

## Per-Page Port Map (all 8 views)

Frozen LOC: Apikeys 150, Repositories 180, Rsakeys 367, Enviros 272, Channels 138, Devices 605, DeviceDetail 957, BuildLogDialog 144 (+ `utils/buildLog.js` 71). [VERIFIED: `wc -l` / reads this session]. Common to all: `$bvModal.show/hide` -> `showModal/hideModal`; `$toasted.show(...)` -> `notify()`/`copied()`; `confirmDialog(this, ...)` -> `await confirm(...)`; `<b-modal>` -> `<AppModal>`; `<b-alert>` -> `<AppAlert>`; `#modal-footer` -> `#footer`; `mr-/ml-` -> `me-/ms-`; `sr-only` -> `visually-hidden`; keep theme utilities (`mr-xs`, `.abc-checkbox`, `.page-title`, `.btn-xs`) untouched; add `text-monospace` -> `font-monospace` (not in the 03-UI-SPEC table; flagged). The pages that load by route params keep `created(){ this.$watch(() => this.$route.params, this.loadData, { immediate: true }) }` (works in vue-router 4 Options API).

### 5a

| Page | Frozen path | Store(s) | Components / modals | Parity-critical behaviours |
|------|-------------|----------|---------------------|----------------------------|
| **Apikeys** | `vue/src/pages/Apikeys/Apikeys.vue` | `useApikeysStore` (`fetchItems`, `createItem(alias)`, `deleteItems(hashes)`, getters `getItems`/`getHeaders`) | `List` (data-cy `apikeys-table`); modals `create-apikey-modal` (`@ok="create"` with `bvModalEvt.preventDefault()`), `apikey-result-modal` (data-cy `apikey-result-modal`); `b-form-input readonly` (use `:model-value="createdKey"`) | Key shown exactly once from `response.api_key` -> `createdKey`; alias cleared; no duplicate ids on re-open (AppModal lazy/unmount-lazy); copy via `copied()` (2000 ms); network failure -> `loadFailed`, no stale rows/selection; delete sends `item.hash`. data-cy: `apikey-add`, `apikey-delete`, `apikeys-error`, `apikeys-load-error`, `apikey-create-alias`, `apikey-copy`, `apikey-created-value`. **No Cypress oracle.** |
| **Repositories** | `vue/src/pages/Repositories/Repositories.vue` | `useRepositoriesStore` (`fetchItems`, create, delete by `source_ids`) | `List` (`repos-table`) with `#cell(platform)="{ value }"` -> `<PlatformBullet :platform="value" />`; modal `create-repo-modal` (size lg) | `autoAlias` regex `/\/([^/]+?)(\.git)?$/` on the URL input; duplicate alias error `'A repository with this alias already exists.'`; payload `{url, alias, branch (default 'origin/master'), is_private, circleToken?, secret?}`. **Port `@input="autoAlias"` to `@update:model-value="autoAlias"` and derive the alias from the argument, not `this.form.url`.** Oracle: `repositories.spec.js` (platform bullets per row, `.platform-bullet` classes `platform-arduino|platformio|mongoose|unknown`, text Arduino/Platform.io/MongooseOS/unknown, network-error load-error, `@unstubbed` count 0). **Device count does not exist in the frozen code**: `vue/src/store/repositories.js:29` comment "REPO-05: GET /source does not return a device count. Backend change required before this column can be added." (next store mirrors it). Parity means NO device-count column; the ROADMAP SC1 wording is inaccurate (flag to planner/operator). |
| **Rsakeys** ("Deploy Keys") | `vue/src/pages/Rsakeys/Rsakeys.vue` | `useRsakeysStore` (`fetchItems` strict-throws, `createItem(name)`, `renameItem({filename,name})`, `deleteItems(filenames)`; writes send exactly one request, page reloads itself) | plain `<table>` with one `tbody.key-group` per key; `IconButton`s (`key-show/key-copy/key-rename/key-delete`); modals `rsakey-result-modal` (one-time public key) and `rsakey-rename-modal` (`@shown`, `@hide` preventDefault while renaming, `@hidden` focus return, footer slot `#modal-footer` -> `#footer`); `b-form-checkbox v-model` array with `:value` (use `AppCheckbox` / `AppCheckboxGroup`); `<b-form inline class="key-create-form">` (drop `inline`; CSS already flex); `$refs['rename-'+id]` IconButton ref for focus return | `keyNames` validators (`utils/keyNames.js`, drift-guarded); confirm text e.g. `Delete the deploy key "Firmware repo key"?` with `autoFocusButton:'cancel'`, `cancelTitle:'Keep key'`; toast `'Deploy key renamed'`. data-cy: `deploy-key-row`, `deploy-key-group`, `key-name`, `key-fingerprint`, `key-bulk-delete`, `key-text`, `create-key-feedback`, `keys-load-error`, `rename-key-input`, `rename-key-save`, `rename-key-cancel`, `result-copy`. Oracle: `rsakeys.spec.js` (`#rsakey-rename-modal` visible then `not.exist`). |
| **Enviros** | `vue/src/pages/Enviros/Enviros.vue` | `useEnvirosStore` (**`loadItems`** for page load, NOT `fetchItems`; create/update/delete as frozen) | page-local plain table (no `List`); modals `enviro-edit-modal`, `create-enviro-modal` (`:ok-disabled`, `cancel-variant="default"`); `#modal-footer` -> `#footer`; checkbox selection via `AppCheckbox` | Values are never shown and the typed value never outlives the dialog; confirm `Delete the variable "ssid"?`; toast `'Value saved'`; data-cy `enviro-row/enviro-key/enviro-select/enviro-edit/enviro-add/enviro-bulk-delete/enviros-load-error/enviro-edit-key/enviro-edit-value/enviro-edit-save/enviro-edit-keep/enviro-edit-feedback/enviro-add-feedback`. Oracle: `enviros.spec.js` (PUT/DELETE body shapes, `#enviro-edit-modal` visible/not.exist). |
| **Channels** | `vue/src/pages/Channels/Channels.vue` | `useChannelsStore` (`fetchItems`, `createItem({mesh_id, alias})`, `deleteItems(mesh_ids)`) | `List` (`channels-table`), modal `create-channel-modal` | data-cy `channel-add/channel-delete/channels-error/channels-load-error/channel-create-mesh-id/channel-create-alias`. **No Cypress oracle.** |

### 5b

| Page | Frozen path | Store(s) | Components / modals | Parity-critical behaviours |
|------|-------------|----------|---------------------|----------------------------|
| **Devices** | `vue/src/pages/Devices/Devices.vue` | `useDevicesStore` (`fetchItems`, `loadDevices`, `revokeDevices`, `pushConfiguration`, `buildFirmware`, `transferDevices`; getter `getByUdid`), `useEnvirosStore.fetchItems` (renamed `fetchEnviros`), `useBuildlogStore.fetchBuildLog` | toolbar `view-list`/`view-grid` (`:pressed`), platform pills `platform-pill-<key>`, `device-sort` b-form-select (lastupdate/platform/alias), `device-search`, bulk `bulk-revoke`/`bulk-transfer`/`bulk-push`; `devices-table` (`device-row`) and grid (`device-card`); modals `transfer-modal` (input `#transfer-to`, footer `transfer-cancel`/`transfer-ok`), `push-config-modal` (`push-config-enviros`, `push-config-reset`, footer `push-config-cancel`/`push-config-ok`); `<BuildLogDialog ref="buildLogDialog"/>` replaced by calling the global dialog (see below); `v-b-tooltip.hover.focus` x3 (text from `title`) | D-05 labels Build/Log/View/Revoke; hooks `row-build/row-log/row-detail/row-revoke`, `card-build/card-log/card-detail`; bulk Revoke goes through `confirm()` titled `Confirm Revoke`, okVariant danger, okTitle `Revoke`; selection pruned by watchers (`platformFilter`, `filteredItems`, `activePlatform`) and after a revoke; messages `Devices revoked.`, `Device revoked.`, `Transfer request sent.`, `Configuration pushed.`, `Build triggered.`; load error `Could not load devices. Refresh to retry.`; `loadData` = `Promise.all` of `fetchItems`, `fetchEnviros`, `buildlog.fetchBuildLog` (build-list failure swallowed so devices still load); `fromNow()` via dayjs; `DEVICE_SYMBOLS` via `import.meta.glob`; `api-key-warning` marker; `buildDevice` guards double-clicks (`buildPending`, exactly one POST). |
| **DeviceDetail** | `vue/src/pages/Devices/DeviceDetail.vue` | `useDevicesStore` (`loadDevices`, `updateDevice`, `attachSource/detachSource`, `attachMesh/detachMesh`, `fetchDeviceDetail`), `useBuildlogStore`, `useTransformersStore`, `useRepositoriesStore`, `useApikeysStore`, `useChannelsStore` | cards `card-actions/card-device-info/card-device-settings/card-enviros/card-transformers/card-build-history`; modals `device-transformer-modal`, `transfer-modal`; `b-form-tags` (`input-id="device-tags"`); b-form-select x4 (category/timezone/source/apikey); `b-form-checkbox switch` (`auto-update-switch`); checkbox-groups (mesh, transformers); `b-alert :show` dismissible (transformer card); `b-button to=`, `b-breadcrumb-item to=`, `b-badge :variant`, `b-spinner`; 5 `b-input-group-append` sites (alias, description, API key, source, tags buttons) -> direct children of `b-input-group`; `<device-map>` | Loads with `Promise.allSettled([loadDevices, buildlog.fetchBuildLog, transformers.fetchItems, repositories.fetchItems, apikeys.fetchItems, channels.fetchItems])`; `beforeRouteLeave` with `transformersDirty` and `leavePrompting` -> `confirmLeave()` with "Keep editing" focused; `beforeDestroy` clock timer -> `beforeUnmount`; `updateDevice` bodies `{changes:{udid,...}}`, one PUT per user choice; `manage-transformers` has class `btn-warning` (bg `rgb(228, 148, 0)`) and an href containing `/app/transformers`; `.device-detail-content` max-width 1140px; `.page-title` contains the alias; no inline log card (`card-device-logs` must not exist); double-click Build sends one POST. data-cy hooks (extensive): `action-build/-spinner/-status`, `action-transfer`, `action-environment`, `mqtt-channel(-copy)`, `device-rssi`, `device-snr`, `device-map`, `auto-update-switch`, `apikey-select`, `apikey-missing`, `source-select`, `category-select`, `tags-input`, `tags-save`, `timezone-select`, `mesh-checkboxes`, `transformer-checkboxes`, `transformers-dirty/-save/-saved/-error`, `manage-transformers/-apikeys/-repositories/-channels`, `build-open-log`, `build-no-log`, `env-edit/-draft/-save/-cancel/-error/-confirm-clear`, `linked-repository-url`, `device-icon-*`, `device-detail-content`, `device-transformer-ok/-cancel`, `transfer-mig-*`, `device-transfer-ok/-cancel`. |
| **BuildLogDialog** | `vue/src/components/BuildLogDialog/BuildLogDialog.vue` (144), `vue/src/utils/buildLog.js` (71) | `useBuildlogStore` (`fetchBuildDetail`) via `mapActions` | **Already ported in Phase 3 (03-09):** `vue/next/src/components/BuildLogDialog/BuildLogDialog.vue` + drift-guarded `utils/buildLog.js` | Uses `AppModal`, `@dismissed`, `#footer`, `b-input-group-text`, `visually-hidden`, `:model-value="true"` alert, `beforeUnmount`. `Notifications.vue` already hosts the dialog. Remaining DEV-03 work: Devices `$refs.buildLogDialog.open({build_id})` and DeviceDetail `openBuildLog(build)` must reach the same instance (see Open Question 3) and a Vue 3 spec must prove it. |

## The Hard 5b Migrations

### `require.context` -> `import.meta.glob`
Frozen use: `Devices.vue` and `DeviceDetail.vue` each declare `DEVICE_SYMBOLS = require.context('@/assets/thinx/ioticons', false, /^\.\/b_medium_\d\d\.png$/)` (duplicated). [CITED: 03/05-UI-SPEC "Calls and helpers"; frozen files read this session]
Port: a single new `vue/next/src/utils/deviceSymbols.js` (next-only, allowed by drift-guard) using a **relative** pattern:
```js
// Source: https://vite.dev/guide/features#glob-import (patterns may be relative, absolute or alias; relative keys are returned as written)
const modules = import.meta.glob('../assets/thinx/ioticons/b_medium_[0-9][0-9].png', { eager: true, query: '?url', import: 'default' });
export const DEVICE_SYMBOLS = Object.fromEntries(
  Object.entries(modules).map(([path, url]) => [path.split('/').pop(), url])
);
```
- Do not use the frozen alias form; docs say alias paths are allowed but give no example. Relative is safe. [ASSUMED: alias form works]
- **The assets are missing in `vue/next`**: `vue/next/src/assets/thinx/ioticons/` does not exist (only `default_avatar_sm.png` is under `assets/thinx/`). Copy exactly the 73 `b_medium_01..73.png` files byte-identical from `vue/src/assets/thinx/ioticons/` (438 files total there; do not copy the rest). [VERIFIED: directory listings this session]
- `assetsInlineLimit: 0` in `vite.config.js` keeps images as files (required by CSP `img-src`); `tests/security/csp.cjs` gates it. Add the glob's expected count (73) to a Vitest or contract check so a missing asset fails loudly instead of rendering no icon.
- `check-source-contract.cjs` bans `require.context`; the glob is the only allowed form.

### `moment` -> `dayjs` relativeTime, same buckets
- New `vue/next/src/utils/time.js`:
```js
// Source: dayjs docs (plugin/relativeTime)
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime.js';
dayjs.extend(relativeTime);
export function fromNow(val) {
  if (!val) return '—';            // keep the frozen null/falsy guard; never feed dayjs(null)
  return dayjs(val).fromNow();
}
```
- `dayjs/plugin/relativeTime.js` resolves under Node ESM (probe passed: `a few seconds ago`); the extensionless specifier fails under bare Node ESM, so write the `.js` suffix (Vite resolves both). [VERIFIED: probe in `vue/next` this session]
- I compared moment 2.x `fromNow()` with dayjs 1.11.23 `fromNow()` for 661 ages (0..90 s, 1..130 min, 1..40 h, 1..400 d). They agree except at four exact boundary ages (days 46, 260, 288 and 319 in seconds: moment "a month ago" vs dayjs "2 months ago", "8 months ago" vs "9 months ago", "9 months ago" vs "10 months ago", "10 months ago" vs "a year ago"): month-rounding boundary differences, which fall under the permitted "dayjs wording" delta (D-01). [VERIFIED: script run this session, `scratchpad/dayjs-vs-moment/cmp.cjs`; ages compared 661, diffs 4]
- Fixture `lastupdate` values are ISO strings (2026-09-xx, so text like "3 months ago" at current dates). [CITED: `vue/cypress/fixtures/devices*.json`, read this session]
- **"Never a literal 0":** the origin of this requirement is not verified (likely falsy-0 rendering or a missing `.extend`). Probes: `dayjs(null).fromNow()` returns a month-ago string (it treats null as now-ish/invalid handling is surprising), `dayjs(0)` returns "57 years ago", and `dayjs('garbage')` returns a month-ago-like string rather than "Invalid date" (moment prints "Invalid date"). Therefore the guard `if (!val) return '—'` is mandatory and a numeric-0 `lastupdate` must be handled explicitly (decide: `—`, matching the frozen falsy guard). Add a Vitest logic spec on `fromNow` (ISO string, null, undefined, '', 0, garbage) and a Cypress assertion that every Last-seen cell matches `/ago|in |—/` and is not `0`. [VERIFIED for probe values: script this session]

### `BFormTags` in DeviceDetail
- `b-form-tags v-model="tags" separator="," remove-on-delete input-id="device-tags" placeholder=... :disabled data-cy="tags-input"` works in 1.2.4 (SPIKE-01 verified functional; props `input-id`, `separator`, `remove-on-delete`, `placeholder`, `disabled` exist). `data-cy` attr falls to the component root div, so the spec target is the root, while the typing target is `#device-tags`; the existing spec types `lab{enter}` into `#device-tags`. Enter adds a tag. An add button may render (Bootstrap 5/bvn visual delta, permitted). [VERIFIED: bvn dist BFormTags chunk read this session; CITED: 01-SPIKES.md]
- Keep the Save control (`tags-save`) and the "one PUT" behaviour; the frozen page saves on an explicit Save, not on each tag.

### Modal-heavy flows
- Devices `transfer-modal` and `push-config-modal` and DeviceDetail `device-transformer-modal`/`transfer-modal` all use `@ok` + footer slots with `{ ok, cancel }`. Keep `@ok` preventDefault where the frozen code did; request bodies are asserted by the shared specs: `transferDevices {udids, to, mig_sources:false, mig_apikeys:false}`, `pushConfiguration {udids, enviros:['ssid'], reset_devices:false}`, `buildFirmware {build:{udid, source_id, dryrun:false}}`, `revokeDevices {udids:[...]}`.
- Use `AppCheckbox`/`AppCheckboxGroup` inside modals; checkbox ids must stay `checkbox-<udid>` and `#push-config-modal input[type=checkbox]` must have length 3 in the fixture. `AppCheckbox` sets `unchecked-value` false (a plain bvn `BFormCheckbox` v-model unchecks to `undefined` and drops keys in JSON). [VERIFIED: BFormCheckbox dist chunk; `ui/AppCheckbox.vue` read this session]

## Routing and UNREG-01

### Current router (`vue/next/src/router.js`, read in full)
- Hash history. `/app` has `name: 'Layout'` (line 39) and children including `{ path: 'device/:udid', name: 'DeviceDetail', component: PagePlaceholder }` (line 44) and `{ path: 'admin/users', name: 'AdminUsers', component: PagePlaceholder }` (line 63). **The `/app/device/:udid` route already exists; Phase 5 swaps the component** (lazy `() => import('@/pages/Devices/DeviceDetail.vue')` consistent with sibling routes) rather than adding a route.
- `PUBLIC_PATHS` must stay exported verbatim: `export const PUBLIC_PATHS = ['/login', '/password-reset', '/error', '/oauth-return'];` (line 29). `boot-contract.mjs` asserts the exact four paths and single definition; `App.vue` imports it.
- Guard (lines 99-110), quoted verbatim: `if (PUBLIC_PATHS.includes(to.path)) return next();` / `if (!to.path.startsWith('/app')) return next();` / `if (ADMIN_PATHS.some(p => to.path.startsWith(p))) {` with `const ADMIN_PATHS = ['/app/admin'];` (line 30).
- UNREG-01 (04-SECURITY.md:41): vue-router's default non-`sensitive` matching resolves `/APP/devices` to the `/app` branch while `to.path` keeps the user's case, so both `startsWith` checks miss. [CITED: 04-SECURITY.md; mechanism reasoned from guard code]

### Recommended fix (meta / `to.matched`; preserves Vue 2 case-insensitive matching)
```js
// Source: vue-router 4 route meta (to.matched includes parent records)
// routes: { path: '/app', name: 'Layout', meta: { requiresAuth: true }, ... }
//         { path: 'admin/users', name: 'AdminUsers', meta: { admin: true }, ... }
router.beforeEach(async (to, from, next) => {
  if (PUBLIC_PATHS.includes(to.path)) return next();
  const requiresAuth = to.matched.some((r) => r.meta && r.meta.requiresAuth === true);
  if (!requiresAuth) return next();
  const auth = useAuthStore(pinia);
  const authed = !!auth.accessToken || !!(await auth.hydrateSession());
  if (!authed) return next('/login');
  if (to.matched.some((r) => r.meta && r.meta.admin === true)) {
    if (!(await isAdminSession())) return next('/app/dashboard');
  }
  next();
});
```
- Hang `meta.admin` on every admin route (today only `admin/users`; if more admin routes are added later the `ADMIN_PATHS` list must not be the single source). Keep an assertion that no route path starting with `admin` lacks `meta.admin`.
- `PUBLIC_PATHS.includes(to.path)` stays case-sensitive but is safe: an upper-case `/LOGIN` is not in the list and is not `requiresAuth`, so it falls through to `next()` and the (case-insensitive) match renders the login page; no auth bypass.
- Alternative `createRouter({ sensitive: true })` sends mixed-case paths to the 404 catch-all. That is a behaviour change from Vue 2 (strict parity says avoid) but is a one-line option. [VERIFIED: `sensitive` exists in vue-router RouterOptions types, this session]
- The catch-all route must not itself be treated as auth-required unless it is under `/app` (check the existing catch-all record).

### Mixed-case spec (extend `vue/next/tests/logic/admin-guard.spec.js`)
That spec uses `realRouter(api, profile)` with a `recordingApi`. Add:
```js
// no token, mixed-case app path must redirect to /login (not render the page)
await router.push('/APP/devices');                  // expect currentRoute.value.path === '/login'
// token + non-admin profile, mixed-case admin path must be denied
await router.push('/app/ADMIN/users');             // expect '/app/dashboard' and api.getCalls deep-equal ['/profile']
// token + admin profile, mixed-case admin path is allowed
await router.push('/App/Admin/Users');            // expect currentRoute path resolves and /profile consulted once
```
(The harness at `vue/next/tests/logic/admin-guard.spec.js` already exercises `/app/admin/users` this way; copy its setup.) [CITED: Phase 4 summary; spec file listing read this session]

### `beforeRouteLeave`
Options API keeps working in vue-router 4. Either keep `(to, from, next)` and call `next()` exactly once, or (preferred) return a boolean: `async beforeRouteLeave() { if (!this.transformersDirty) return true; if (this.leavePrompting) return false; this.leavePrompting = true; try { return await confirmLeave(); } finally { this.leavePrompting = false; } }`. `confirmLeave()` (from `@/ui/confirm.js`) resolves false on Esc/backdrop/X and focuses "Keep editing" (`autoFocusButton:'cancel'`). [VERIFIED: `ui/confirm.js` read this session]

## Cypress Oracles

| Fact | Detail | Source |
|------|--------|--------|
| Runner | `vue/next/cypress.config.js`: `specPattern: ['cypress/integration/**/*.spec.js', '../cypress/integration/**/*.spec.js']`, `fixturesFolder: '../cypress/fixtures'`, baseUrl `http://127.0.0.1:3000`; `supportFile cypress/support/e2e.js` imports the frozen `../../../cypress/support/e2e` | read this session |
| Shared frozen specs run unmodified against vue/next | `bash scripts/run-oracle.sh --spec '../cypress/integration/<name>.spec.js'` (run-oracle ignores a bare positional spec name; use `--spec`) | run-oracle.sh + Phase 3 notes |
| Support layer | `stubThinxApi` with an `@unstubbed` catch-all, `visitApp/visitAppRoute` with a forged session, `confirmOk/confirmCancel`, and a console hook (`vue-warn.js`) wrapping `console.error` AND `console.warn` that fails the test in `afterEach` on any `[Vue warn]` unless the expose `FAIL_ON_VUE_WARN` is false | `vue/cypress/support/*`, read this session |
| CI | `.circleci/config.yml` job `oracle_vue_next` runs ONLY `cypress/integration/*.spec.js` of `vue/next` (lines ~220-226: `bash scripts/run-oracle.sh --spec 'cypress/integration/**/*.spec.js' --config video=false`). **The shared specs are not in CI today** (Phase 7 TEST-03 closes that). `test_vue_next` runs `yarn test:unit`, `yarn test:contract` and `node scripts/check-vue2-constructs.cjs`. | config.yml, package.json read this session |
| Existing shared specs relevant here | `devices.spec.js` (183 lines), `device-detail.spec.js` (189), `repositories.spec.js` (56), `rsakeys.spec.js` (71), `enviros.spec.js` (97), `device-map.spec.js` (54), `deep-link.spec.js` (device detail deep link), `build-log-search.spec.js` (92) | `vue/cypress/integration/` |
| `build-log-search.spec.js` | Depends on `/app/history`, `[data-cy=build-row]`, `tab-build-log` (Phase 6 page) -> **cannot pass at Phase 5**; prove BuildLogDialog parity through a Vue 3 local spec that opens it from Devices `row-log` and DeviceDetail `build-open-log` | read this session |
| Frozen unit tests | `vue/tests/unit/*.cjs` (e.g. `device-list-parity.cjs`, 1669 lines, uses `vue-template-compiler`) are Vue-2-only and not portable; D-05 Log/View are asserted there against the frozen tree. The Vue 3 equivalent must be a Cypress or Vitest spec in `vue/next` | read this session |
| No oracle at all | Apikeys, Channels; Rsakeys one-time-modal-once; Devices Esc/backdrop cancel of bulk confirm and selection prune after revoke (shared spec only covers `confirmOk`); Transfer/Push cancel; DeviceDetail confirm-on-leave + "Keep editing" focused; Repositories auto-alias, duplicate detection and create flow; Last-seen-not-0; UNREG-01 | gap analysis this session |

Spec contract highlights the page must satisfy: Devices pills are 3 (All, mongoose, unknown) with `aria-pressed`; 4 rows; default sort lastupdate desc (zephyr-01 first); ids `checkbox-<udid>`; `.alert-success` messages as above; API-key marker tooltip on keyboard focus (`.tooltip-inner` visible on focus, gone on blur); `device-rssi` "-67 dBm"/"—"; `[data-cy=device-map] [role=img]` aria-label "Map with 1 device location" and an `svg`; `[data-cy=device-map]` absent for a 0/0 location (fixtures `devices-geo.json`/`devices-no-location.json`); `cy.get('@unstubbed.all').should('have.length', 0)` in repositories/rsakeys/enviros specs means the page must make exactly the stubbed requests (header reads profile once, build log twice per load). "Zero [Vue warn]" is asserted by the support hook above; "no CSP violations" is asserted by `tests/security/csp.cjs` (static policy checks, `style-src 'unsafe-inline'` kept, `script-src` forbids unsafe-inline/eval) and, for the production bundle, `tests/contract/dist-contract.cjs`; there is no Cypress-level CSP-violation listener in the shared support file [ASSUMED: no `securitypolicyviolation` listener exists in the vue/next specs; planner should add one to the Vue 3 local specs].

## Shared Components (5a)

| Component | Frozen analog | Must provide |
|-----------|---------------|--------------|
| `List` | `vue/src/components/List/List.vue` (+ empty `List.scss`) | A selectable plain `<table>`: props `items`, `headers`, optional `data-cy` passthrough; header checkbox select-all; per-row checkboxes; emits the selection (Vue 2 contract: read the file and keep `@change` semantics via `AppCheckbox`); scoped cell slots `#cell(<prop>)="{ value }"` -> Vue 3 `v-slot:[name]` with the same slot names (frozen unit tests assert: with no slot each raw cell value renders as text). Uses plain `<table>`, never `BTable` (D-02). `b-form-checkbox` in the frozen List must become `AppCheckbox`. |
| `PlatformBullet` | `vue/src/components/PlatformBullet/PlatformBullet.vue` | One `<span class="platform-bullet platform-<key>">` with the label text from `utils/platforms.js` (`platformInfo`, drift-guarded; unknown, empty, null and `{toString:1}` all map to `unknown`, never the raw input); no raw-HTML binding; no "Platform:" text. Styles live in `src/styles/_platforms.scss` (present). |
| `IconButton` | `vue/next/src/components/IconButton/IconButton.vue` (Phase 3) | Already exists: `inheritAttrs:false`, props `icon`, `label`, `variant` (default 'default'), `disabled`; `emits: ['click']`; the tooltip tip is on the wrapper span; `data-cy` lands on the inner button |

[VERIFIED: IconButton read this session; List/PlatformBullet frozen analog read in the earlier session. Whether `List` also emits `input`/`change` events and exactly how selection is returned to pages should be re-read from `vue/src/components/List/List.vue` when planning 5a-01 [ASSUMED: summary only].]

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Modals, confirms, toasts | direct `useModal`/`useToast`/`BModal`/`BToast`, DOM overlays | `AppModal`, `showModal/hideModal`, `confirm()`, `confirmLeave()`, `notify()`, `copied()` from `src/ui/*` | The source-contract gate forbids the raw ones; the wrappers carry the Vue 2 semantics (`@ok` preventDefault, `@hide` cancelable, focus, `dismissed`) |
| Checkbox/alert Vue 2 semantics | `BFormCheckbox` `@change`, `<b-alert show>` | `AppCheckbox`, `AppCheckboxGroup`, `AppAlert` | bvn `@change` is a DOM Event; `show` is not a prop |
| Relative time | custom bucket function | `dayjs` + `relativeTime` | D-04; same buckets (4 boundary diffs measured) |
| Asset enumeration | manual import list of 73 PNGs | `import.meta.glob` | D-04 |
| Case-insensitive route gating | extra `toLowerCase()` string checks | route `meta` + `to.matched` | immune to vue-router's case-insensitivity and to future route moves |
| Map rendering | bespoke SVG world map | amCharts 4 (lazy) as in the frozen tree | operator decision D12 |
| Sorting/filtering tables | `BTable` | the frozen plain `<table>` logic | D-02 |

## Common Pitfalls

### Pitfall 1: `@change`/`@input` on bvn form components receives an Event
**What goes wrong:** `saveSetting({keyhash: $event}, ...)` sends a DOM Event or `''` (the "No API key" `value: null` becomes `''`). Silent; the PUT body is wrong.
**How to avoid:** `@update:model-value="v => saveSetting({ keyhash: v }, ...)"`, one PUT per choice; `AppCheckbox(Group)` for checkboxes/switches. Assert the request body in Cypress.
**Warning signs:** `[Vue warn]`-free pages that send wrong bodies; the specs assert `{changes:{udid,...}}`.

### Pitfall 2: `:pressed` desync
`aria-pressed` flips locally on re-click of the active pill/toggle. Use `@update:pressed="() => {}"` plus `@click`.

### Pitfall 3: `<b-alert show>` renders nothing; `#modal-footer` slot ignored
Use `AppAlert` / `:model-value="true"`; use `#footer`. A missing footer drops the OK/Cancel buttons and the spec hooks.

### Pitfall 4: duplicate ids / modal re-open
Declarative modals must stay lazy + unmount-lazy so the one-time key modals are rebuilt (and the old DOM removed) on every open. Never set `lazy=false` or `static`. Test: create twice, assert exactly one `#apikey-result-modal` and one `[data-cy=apikey-created-value]`.

### Pitfall 5: Options-API `mapGetters` outside `methods:`
`mapState`/`mapActions` spreads belong in `methods:`; computed would lose function getters (`getByUdid()`). Collision: Devices needs both `devices.fetchItems` and `enviros.fetchItems` (object-map renames) and `useBuildlogStore.fetchBuildLog`.

### Pitfall 6: `v-b-tooltip` keyboard-focus behaviour
`resolveContent` moves `title` to `data-original-title` on mount (verified in `floatingUi` chunk). The Devices spec asserts the tooltip shows on keyboard focus and disappears on blur. SPIKE-01 verified hover/focus works; blur removal is unverified [ASSUMED]; run the shared `devices.spec.js` early in 5b.

### Pitfall 7: bvn input quirks
`b-form-input`/`b-form-textarea` `readonly` display uses `:model-value`, not `:value` (`value` would be an attribute fallthrough; the frozen `:value` form is the Vue 2 idiom). Ported pages: Apikeys `createdKey`, Rsakeys result textarea. [VERIFIED: BFormInput chunk renders `value: unref(computedValue)` from `modelValue`.]

### Pitfall 8: `b-input-group-append/prepend` and `b-form inline`
Removed in bvn; children go directly in `b-input-group`; `b-input-group-prepend is-text` -> `b-input-group-text`; drop `inline` (CSS already flex). Failure mode is a `[Vue warn] Failed to resolve component` which fails the spec hook.

### Pitfall 9: DeviceMap lifecycle
Frozen uses `beforeDestroy`; port to `beforeUnmount` with `chart.dispose()` and cancel any pending dynamic import resolution if unmounted early. The three dynamic imports (`@amcharts/amcharts4/core`, `/maps`, `@amcharts/amcharts4-geodata/worldLow`) are what keep it out of the main chunk. Run `tests/unit/ignore-amcharts.cjs` and `tests/contract/dist-contract.cjs` after adding the deps.

### Pitfall 10: pins and contract gates
Adding deps without a `pins.cjs` block fails `test:unit`. Extensionless `.vue` imports fail the contract gate. `check-vue2-constructs.cjs` bans `@dismissed` on raw `<b-alert>/<b-modal>`.

### Pitfall 11: ROADMAP wording vs frozen reality (parity follows the code)
"Device count" in Repositories does not exist; "filter by category" is actually platform pills; there is no bulk Build or per-row Transfer/Push; the RSA Keys page says "Deploy Keys". Plan to the code, flag the doc deltas to the operator.

## Code Examples

### Devices platform pill (controlled pressed)
```vue
<b-button
  v-for="p in platformPills" :key="p.key"
  :data-cy="'platform-pill-' + p.key"
  :pressed="activePlatform === p.key"
  :variant="activePlatform === p.key ? 'light' : 'outline-light'"
  @update:pressed="() => {}"
  @click="activePlatform = p.key"
>{{ p.label }}</b-button>
```

### Device-detail select (value-explicit)
```vue
<b-form-select
  data-cy="category-select" :model-value="device.category" :options="categoryOptions"
  @update:model-value="(v) => saveSetting({ category: v }, 'Category saved.')"
/>
```

### Revoke with explicit cancel handling and selection prune
```js
// Source pattern: ui/confirm.js (read this session); frozen Devices.vue confirmRevoke
async confirmRevoke() {
  const ok = await confirm(`Revoke ${this.selected.length} device(s)?`, {
    title: 'Confirm Revoke', okTitle: 'Revoke', okVariant: 'danger', autoFocusButton: 'cancel',
  });
  if (!ok) return;                  // Esc, backdrop and X all resolve false
  const result = await this.revokeDevices(this.selected);
  if (result && result.success) { this.selected = this.selected.filter((u) => !revoked.has(u)); /* then reload and prune */ }
}
```
(The exact copy of the confirm strings must be copied from the frozen `Devices.vue`; the above is shape only [ASSUMED].)

## State of the Art

| Old | Current | Impact |
|-----|---------|--------|
| `$bvModal.show/hide` | `showModal(id)/hideModal(id)` from `src/ui/modal.js` | `useModal().show` is a silent no-op on declarative modals |
| `$toasted.show` | `notify()/copied()` | toast look is a permitted delta |
| `moment().fromNow()` | `dayjs().fromNow()` | wording delta permitted (4 boundary cases measured) |
| `require.context` | `import.meta.glob` | needs assets copied into `vue/next` |
| `slot="x"`, `slot-scope`, `.sync`, `$listeners` | `v-slot`, `update:` events, `$attrs` | CI-grep banned |
| `beforeDestroy` | `beforeUnmount` | DeviceMap and the DeviceDetail clock |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `v-b-tooltip` removes its tooltip on keyboard blur in bvn 1.2.4 | Pitfall 6 | Devices spec fails on the marker focus case |
| A2 | `import.meta.glob` alias patterns would work; relative recommended anyway | `import.meta.glob` | none if relative used |
| A3 | `d3-color` needs a `resolutions` entry in `vue/next` | Standard Stack | amCharts renders wrong or build fails |
| A4 | geodata/dayjs have no `postinstall` script | Package Audit | supply-chain surface |
| A5 | No `securitypolicyviolation` listener exists in the shared Cypress support | Cypress Oracles | planner adds a listener when it already exists (harmless) |
| A6 | The exact confirm-dialog strings in the Devices example are shape only | Code Examples | executor must copy from the frozen file |
| A7 | `List` selection event contract is as summarised; re-read `List.vue` while planning | Shared Components | 5a pages break their selection wiring |
| A8 | Origin of the "Last seen literal 0" requirement is a falsy-0 or missing `.extend` | dayjs | covered by guard + spec anyway |
| A9 | `BFormTextarea`/`BFormInput` `readonly` + `:model-value` behave identically to the Vue 2 `:value` form | Pitfall 7 | key text not shown |
| A10 | bvn `b-card` `title`/`#header`, `b-form-group` `description`, `BFormCheckboxGroup` `stacked`/`options` behave as in Vue 2 | per-page maps | visual-only mismatches |
| A11 | amCharts 4 under Vite 8 with the existing plugin passes the production CSP (no `unsafe-eval`) | Pitfall 9 | map blocked in production; SPIKE-04 addendum says it works |

## Open Questions

1. **DeviceMap / amCharts scope (RESOLVE BEFORE PLANNING 5b).**
   - Known: frozen `DeviceDetail.vue` renders `<device-map :pins="mapPins" :height="220"/>` (150-line `DeviceMap.vue`, amCharts 4 lazy imports). `STATE.md`/01-RESEARCH D12 record the operator adopting a Vue 3 device map for Device Detail (Phase 5) and Dashboard (Phase 6). The shared `device-map.spec.js` DeviceDetail cases run under the oracle. ROADMAP Phase 5 and CONTEXT do not list it, and REQUIREMENTS still carries a stale DEFER-07/Out-of-Scope line.
   - Recommendation: treat DeviceMap as in scope (a dedicated plan: deps + pins + `DeviceMap.vue`), and have the operator confirm in the plan review; fall back would be rendering DeviceDetail without the map and excluding the `device-map` cases from the Phase 5 oracle run.
2. **Where does the Phase 5 shared-spec set run in CI?** Recommend extending `oracle_vue_next` with a second `run-oracle.sh --spec` over `../cypress/integration/{devices,device-detail,repositories,rsakeys,enviros,device-map,deep-link}.spec.js` (exclude `build-log-search.spec.js`). Whether that is allowed before Phase 7 TEST-03 is an operator/planner call.
3. **BuildLogDialog access from pages.** The Phase 3 instance lives in `Notifications.vue`. Devices/DeviceDetail need to open it. Check how `Notifications.vue` exposes `open({build_id})` (ref, event bus, or store flag) and reuse; do not add a second dialog (the frozen parity test asserts exactly one dialog per Devices page; decide whether that one-instance rule means page-local instance with `ref="buildLogDialog"` as in frozen, or the global one). [ASSUMED: needs a read of Notifications.vue and the frozen `device-list-parity.cjs` check at line 1372]
4. **ROADMAP SC1 "device count".** Does not exist in the frozen Repositories page; confirm with the operator that parity (no column) stands.
5. **`text-monospace` rename.** Not in the 03-UI-SPEC allowlist; confirm `font-monospace` and add to the codemod list.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | build/tests | yes | v25.1.0 | — |
| yarn / `vue/next/node_modules` | install, vitest, cypress | yes | node_modules present | — |
| Cypress binary + Vite dev server | oracle | not probed [ASSUMED: installed via `cypress install` in CI; local dev machine may need it] | — | run Vitest + build gates locally, Cypress in CI |
| npm registry access | new pins | yes (`npm view` worked) | — | — |
| dayjs relativeTime plugin | `time.js` | yes (probe ran) | 1.11.23 (transitive today) | — |
| amCharts packages | DeviceMap | **no** (not in `vue/next/package.json`) | — | Add with pins ceremony |
| ioticons assets in `vue/next` | Devices, DeviceDetail | **no** | — | Copy 73 files byte-identical |

**Missing dependencies with no fallback:** none blocking. **Missing with fallback:** all rows above marked "no" are solved by the planned install/copy tasks.

## Validation Architecture

> `.planning/config.json` contains no `workflow.nyquist_validation` key (absent = enabled). [VERIFIED: config.json read this session]

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 5.1.2 (node env, no jsdom, no @vue/test-utils) for logic; Cypress 16.3.0 for DOM/behaviour |
| Config | `vue/next/vite.config.js` (`test.include: ['tests/logic/**/*.spec.js']`); `vue/next/cypress.config.js` |
| Quick run | `cd vue/next && yarn vitest run` |
| Full suite | `cd vue/next && yarn test:unit` then `yarn test:contract` and `node scripts/check-vue2-constructs.cjs` (all in `test_vue_next`) |
| Oracle | `cd vue/next && bash scripts/run-oracle.sh --spec '<pattern>' --config video=false` |

### Parity invariants (what the specs must assert) and how each discriminates a regression

| Page | Invariant | Oracle | Discriminator (regression -> red) |
|------|-----------|--------|----------------------------------|
| Apikeys | key shown once; created value equals `response.api_key`; second create/open leaves exactly one `#apikey-result-modal`; alias input cleared; copy toast; delete sends `item.hash`; load failure shows `apikeys-load-error` with no rows | NEW Vue 3 spec `apikeys.spec.js` | Eager modal or `lazy=false` produces 2 elements; `:value` readonly bug shows empty value |
| Repositories | auto-alias from URL via argument (not stale form); duplicate alias error; create payload shape; platform bullets by platform; no device-count column; zero `@unstubbed` | shared `repositories.spec.js` + NEW create/alias/duplicate spec | `@input` stale-value port yields a wrong alias; missing `PlatformBullet` fails bullet assertions |
| Rsakeys | pubkey modal once; rename modal visible then `not.exist`; delete confirm text and "Keep key" cancel; one request per write | shared `rsakeys.spec.js` + NEW once/cancel spec | duplicate ids or leftover modal DOM |
| Enviros | values never shown; edit/delete bodies; confirm text; `loadItems` used (strict load error) | shared `enviros.spec.js` | `fetchItems` swap would swallow errors |
| Channels | create `{mesh_id, alias}`, delete by `mesh_ids`, load-error | NEW `channels.spec.js` | body-shape drift |
| Devices | pills/aria-pressed; 4 rows and default sort; search/sort/grid-list; per-row and bulk Revoke/Transfer/Push/Build bodies; Esc and backdrop on bulk Revoke send no request; selection pruned after revoke and by filter changes; D-05 labels and `data-cy`; Last-seen text matches `/ago|in |—/` and not `0`; tooltip on focus then gone on blur; single Build POST on double click | shared `devices.spec.js` + NEW cancel/prune/last-seen/D-05 spec | Event-vs-value drift fails body assertions; pressed desync flips `aria-pressed`; moment/dayjs 0 fails Last-seen regex |
| DeviceDetail | `.page-title` alias; each setting emits exactly one PUT with `{changes:{udid,...}}`; tags via `#device-tags` + Enter then Save; transformer dirty -> confirm-on-leave with "Keep editing" focused and Esc stays; transfer/transformer modals and bodies; Build History View opens log dialog; no `card-device-logs`; `manage-transformers` styling/href; map renders or is absent | shared `device-detail.spec.js`, `deep-link.spec.js`, `device-map.spec.js` + NEW confirm-on-leave/BuildLog spec | `$event` drift, `confirmLeave` not focused, DeviceMap not disposed |
| BuildLogDialog | opens from Devices `row-log`/`card-log` and DeviceDetail `build-open-log`; search, copy, close; one instance | NEW Vue 3 spec (shared `build-log-search.spec.js` needs Phase 6) | opened only from Notifications -> fails |
| Routing | `/APP/devices` unauth -> `/login`; `/app/ADMIN/users` non-admin -> `/app/dashboard` with only `/profile` consulted; `PUBLIC_PATHS` unchanged | Vitest `admin-guard.spec.js` mixed-case cases + `boot-contract.mjs` | case-sensitive `startsWith` regression |
| Global | no `[Vue warn]`; no CSP violation; no `@unstubbed` calls; contract gates green | Cypress hook + `csp.cjs` + contract/vue2-constructs gates | any gate regression |

### Phase Requirements -> Test Map

| Req ID | Behaviour | Test Type | Automated Command | File exists? |
|--------|-----------|-----------|-------------------|--------------|
| MGMT-01 | one-time API key modal, create/delete | Cypress | `bash scripts/run-oracle.sh --spec 'cypress/integration/apikeys.spec.js'` | no, Wave 0 |
| MGMT-02 | repos CRUD, auto-alias, duplicate, bullets | Cypress (shared + new) | `... --spec '../cypress/integration/repositories.spec.js'` | shared yes, new no |
| MGMT-03 | deploy keys | Cypress (shared + new) | `... --spec '../cypress/integration/rsakeys.spec.js'` | shared yes, new no |
| MGMT-04 | enviros | Cypress (shared) | `... --spec '../cypress/integration/enviros.spec.js'` | yes |
| MGMT-05 | channels | Cypress (new) | `... --spec 'cypress/integration/channels.spec.js'` | no, Wave 0 |
| DEV-01 | devices list + bulk | Cypress (shared + new) | `... --spec '../cypress/integration/devices.spec.js'` | shared yes, new no |
| DEV-02 | device detail | Cypress (shared + new) + Vitest (`time.spec.js`) | `... --spec '../cypress/integration/device-detail.spec.js'` | shared yes, new no |
| DEV-03 | build-log dialog from pages | Cypress (new) | `... --spec 'cypress/integration/build-log-dialog.spec.js'` | no, Wave 0 |
| UNREG-01 | mixed-case guard | Vitest | `cd vue/next && yarn vitest run tests/logic/admin-guard.spec.js` | spec exists, case missing |

### Sampling Rate
- **Per task commit:** `cd vue/next && yarn vitest run` plus the relevant single spec through `run-oracle.sh`
- **Per wave merge:** `yarn test:unit && yarn test:contract && node scripts/check-vue2-constructs.cjs`
- **Phase gate:** the Phase 5 shared and local specs green in CI (`oracle_vue_next` extended), full suite green

### Wave 0 Gaps
- [ ] `vue/next/cypress/integration/{apikeys,channels,build-log-dialog,...}.spec.js` for the oracle-less invariants
- [ ] `vue/next/tests/logic/time.spec.js` (fromNow cases: ISO, null, undefined, '', 0, garbage)
- [ ] UNREG-01 mixed-case cases in `admin-guard.spec.js`
- [ ] `tests/unit/pins.cjs` Phase-5 block for dayjs/amCharts/geodata/d3-color
- [ ] CI `oracle_vue_next` command extension for the shared Phase 5 specs
- [ ] a `securitypolicyviolation` listener in the new Vue 3 specs (A5)

## Security Domain

> `security_enforcement` is not set in `.planning/config.json` (absent = enabled). [VERIFIED: config read this session]

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes (UI gate only; API is the real boundary) | router `beforeEach` via route meta (UNREG-01 fix) |
| V3 Session Management | no change | existing auth store/cookies (drift-guarded) |
| V4 Access Control | yes | admin guard through `meta.admin`; the API enforces authz |
| V5 Input Validation | yes | bound inputs (no raw HTML binding; `v-html` is not used by these pages), `keyNames` validators for deploy-key names, `envJson` helpers |
| V6 Cryptography | no | none implemented in this phase |
| V7/V8 Data Protection | yes | one-time key values live only in component state; never logged, never stored in Pinia, never in `localStorage`; env values never displayed |
| V14 Config | yes | strict CSP (`script-src` no unsafe-inline/eval; `style-src 'unsafe-inline'` required), `assetsInlineLimit: 0` |

### Known Threat Patterns
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| URL-case bypass of the UI auth/admin gate (UNREG-01) | Elevation / Spoofing (UI-only) | `to.matched` meta based guard + mixed-case Vitest |
| One-time key left in the DOM after dialog close | Information disclosure | AppModal unmount-lazy; clear `createdKey` on hide; Cypress asserts DOM removal |
| Secret in toast/log | Information disclosure | no key text in `notify()` strings; Rollbar redaction already in place |
| XSS via device alias/firmware strings | Tampering | text interpolation only; `{toString:1}` hardening (frozen parity test); never `v-html` |
| CSP break from amCharts / images | Denial of service | lazy imports; plugin `ignore-amcharts-export-deps`; `csp.cjs` and `dist-contract.cjs` gates |
| Unvetted new package | Supply chain | exact pins, legitimacy checkpoint, geodata pinned to 4.1.32 |

## Sources

### Primary (HIGH confidence)
- Frozen sources read this session: `vue/src/pages/{Apikeys,Repositories,Rsakeys,Enviros,Channels}/*.vue`, `vue/src/pages/Devices/{Devices,DeviceDetail}.vue`, `vue/src/components/{BuildLogDialog,List,PlatformBullet,IconButton,DeviceMap}/*.vue`, `vue/src/utils/{buildLog,deviceSettings}.js`, `vue/src/store/repositories.js`
- `vue/next` sources: `src/router.js`, `src/main.js`, `src/ui/*`, `src/components/{IconButton,BuildLogDialog,Notifications}`, `src/stores/*`, `package.json`, `vite.config.js`, `cypress.config.js`, `scripts/run-oracle.sh`, `tests/{unit,contract,security,logic}`
- bootstrap-vue-next 1.2.4 `dist` chunks (BFormCheckbox, BFormSelect, BFormInput, BFormTextarea, BFormTags, BAlert, BButton, BModal, floatingUi/BTooltip) in `vue/next/node_modules`
- `@vue/runtime-core` `useModel`; `vue-router` types (`sensitive`)
- `.planning/phases/05-fleet-management-views/{05-CONTEXT,05-UI-SPEC}.md`, `.planning/phases/03-*/03-UI-SPEC.md`, `04-SECURITY.md`, `01-SPIKES.md`
- `.circleci/config.yml` (`oracle_vue_next`, `test_vue_next`)
- npm registry via `gsd-tools query package-legitimacy check` and `npm view`

### Secondary (MEDIUM confidence)
- Vite docs (glob import): https://vite.dev/guide/features#glob-import

### Tertiary (LOW confidence)
- Items listed in the Assumptions Log

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH for pinned existing stack; MEDIUM for the new deps (legitimacy check done, install ceremony pending)
- Architecture and per-page map: HIGH (read the frozen files); MEDIUM for `List` event contract (A7)
- Oracle/CI picture: HIGH (config and specs read)
- Pitfalls: HIGH for bvn event drift, pressed and alert (read from dist); MEDIUM for tooltip blur and amCharts CSP

**Research date:** 2026-12-11
**Valid until:** 2026-12-18 (fast-moving: Phase 5 executes against pinned versions; re-check geodata 4.1.33 status at install time)
