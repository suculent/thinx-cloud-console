---
phase: 05-fleet-management-views
slug: fleet-management-views
status: ready
created: 2026-12-11
source: autonomous smart-discuss (ROADMAP Notes + operator scope decision 2026-12-11)
requirements: [MGMT-01, MGMT-02, MGMT-03, MGMT-04, MGMT-05, DEV-01, DEV-02, DEV-03]
---

# Phase 05 — Fleet Management Views — Context

## Phase boundary

Port the fleet-management UI from the frozen Vue 2 tree (`vue/src`) to Vue 3 (`vue/next`) at
**strict behavioral parity**. In scope: the five CRUD pages (API Keys, Repositories, RSA Keys,
Environment Globals, Mesh Channels), the Devices list with bulk actions, Device Detail
(`/app/device/:udid`), and the Build-Log dialog. The Pinia stores these pages consume were all
delivered and verified in Phase 4; this phase builds the views on top of them.

Out of scope: History/Account/Transformers/Dashboard views (Phase 6), parity sweep & hardening
(Phase 7), cutover (Phase 8). No admin pages here (they are a later phase; `admin/users` stays a
`PagePlaceholder`).

## Locked decisions

These are fixed by the ROADMAP Phase 5 Notes and the operator's 2026-12-11 scope decision.
They are not open questions — the planner must honor them, not re-litigate them.

<decisions>
## Implementation Decisions

### Scope & approach
- **D-01:** Strict parity only — only the 4 permitted deltas (Bootstrap 5 visuals, toast look, Chart.js 4 rendering, dayjs wording); no opportunistic redesign.
- **D-02:** Options API, mechanical port; `mapGetters`/`mapActions` inside `methods:`; keep plain `<table>` (no `BTable`).

### Behavior parity
- **D-04:** 5b specifics — `require.context`→`import.meta.glob`, `moment`→`dayjs` relativeTime (same buckets), one-time key modals appear exactly once with no duplicate ids, destructive-bulk confirm + selection prune, confirm-on-leave with "Keep editing" focused.
- **D-05:** Devices actions Build/Log/View/Revoke (order row-build/log/detail/revoke; no card Revoke), bulk Revoke/Transfer/Push-Config (no bulk Build), platform-pill filter (not category), no device-count column, "Deploy Keys" title.

### Dependencies & oracle
- **D-06:** DeviceMap ported now with amCharts 4 (dayjs@1.11.23, amcharts4@4.10.40, amcharts4-geodata@4.1.32, d3-color@3.1.0) behind a blocking-human legitimacy checkpoint; never remove amcharts; 73 ioticons copied byte-identical.
- **D-07:** Oracle & CI scope — add new Vue 3 Cypress specs for the oracle-less invariants (plus API Keys / Mesh Channels) and extend the `oracle_vue_next` CI command; exclude `build-log-search.spec.js` (Phase 6).

### Claude's Discretion
File/component naming within `vue/next/src/pages`, helper decomposition, the plan/wave breakdown, and test granularity within the parity-oracle requirement.

Sub-slice ordering (formerly D-03) — 5a (five CRUD pages + shared `List`/`IconButton`/`PlatformBullet`) precedes 5b (Devices, Device Detail, BuildLogDialog wiring, DeviceMap). This is a phase-decomposition note realized by the wave dependency graph (5a plans precede 5b via `depends_on`), not a per-plan implementation requirement — so it is organizational, at Claude's discretion, not a tracked decision.

</decisions>

## Decision detail (rationale)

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
Per-row order: `row-build, row-log, row-detail, row-revoke`; the grid card has NO Revoke. Bulk
actions are Revoke, Transfer, Push Config (NO bulk Build). The Devices list filters by **platform
pills**, not category. Repositories has **no device-count column** (REPO-05 is deferred in the
frozen store). The RSA Keys page is titled **"Deploy Keys"**. (These correct loose ROADMAP wording;
parity follows the frozen code.)

### D-06 — DeviceMap ported now with amCharts 4 (operator decision 2026-12-11)
The frozen `DeviceDetail.vue` renders an amCharts 4 `<device-map>` (live in prod `ff1c41c`;
asserted by the shared `device-map.spec.js`). It is ported in 5b under strict parity. This requires
NEW one-way dependencies in `vue/next`, each exact-pinned and gated by a **blocking-human
legitimacy checkpoint** (like Phase 4's vitest gate), installed `--ignore-scripts`, enforced in the
Phase-5 `pins.cjs` block:
- `dayjs@1.11.23` (needed regardless, for `relativeTime` "Last seen"; keep the `if (!val) return '—'`
  guard so null/0/garbage never renders a literal `0`; moment must NOT be installed)
- `amcharts4@4.10.40`
- `amcharts4-geodata@4.1.32` (NOT 4.1.33 — flagged SUS-too-new; 4.1.32 is what the frozen
  yarn.lock resolves)
- `d3-color@3.1.0`
Never `yarn remove` amcharts (operator standing rule). The 73 `b_medium_01..73.png` ioticon assets
must be copied byte-identical into `vue/next/src/assets/thinx/ioticons/` (`require.context` →
`import.meta.glob`).

### D-07 — Oracle & CI scope (planner must cover in Wave 0)
The shared frozen Cypress specs run unmodified against vue/next via `run-oracle.sh`, BUT the CI job
`oracle_vue_next` currently runs only vue/next-local specs — a plan must EXTEND that CI command to
gate the Phase 5 shared specs. Several D-04 invariants have NO oracle in either tree (one-time
modals appear exactly once, selection pruned after revoke, Esc/backdrop cancel, confirm-on-leave
with "Keep editing" focused, Last-seen never 0, UNREG-01 mixed-case guard) — Wave 0 adds new Vue 3
specs for these. API Keys and Mesh Channels have no oracle at all → new specs required.
`build-log-search.spec.js` needs the Phase 6 History page and is OUT of scope for Phase 5.

## Carry-in concerns from Phase 4 (address during this phase)

- **UNREG-01 (security, from 04-SECURITY.md):** the router guard uses case-sensitive
  `to.path.startsWith('/app')` / `startsWith('/app/admin')` while vue-router matches
  case-insensitively, so `/APP/...` skips the auth check (and `/app/ADMIN/...` the admin check).
  Phase 5 adds the `/app/device/:udid` route under `/app`, so the auth-check bypass is in scope.
  Fix as part of routing work: decide from `to.matched` / route meta or set `sensitive: true`,
  and add a mixed-case spec case. UI-only impact (the API enforces authz), but fix it here.
- **WR-02 (from 04-REVIEW.md):** `admin.fetchUsers` returns `undefined` on an empty-success
  envelope and relies on a `|| []` guard in the consuming page. Not a Phase 5 page (admin is
  later), but keep the pattern in mind: a page that renders a store list must tolerate an
  undefined/empty list exactly as the frozen page did.

## Code context (starting points; research will go deeper for 5b)

Frozen Vue 2 sources to port:
- `vue/src/pages/Apikeys/`, `vue/src/pages/Repositories/`, `vue/src/pages/Rsakeys/`,
  `vue/src/pages/Enviros/`, `vue/src/pages/Channels/` (the five CRUD pages)
- `vue/src/pages/Devices/Devices.vue` and `vue/src/pages/Devices/DeviceDetail.vue`
- `vue/src/components/BuildLogDialog/BuildLogDialog.vue`
- `vue/src/utils/buildLog.js`, `vue/src/styles/_device-detail.scss`

Vue 3 targets / existing scaffolding:
- `vue/next/src/pages/` (shell pages Login/Error/OAuthReturn/PasswordReset + `_placeholder` exist)
- `vue/next/src/components/IconButton/` (already ported in Phase 3 — reuse)
- `vue/next/src/stores/*.js` (all 14 Pinia stores, verified in Phase 4 — the pages consume these)
- `vue/next/src/router.js` (add the device-detail route; fix UNREG-01)
- parity oracles: `device-list-parity.cjs` and the Cypress integration specs (research to confirm
  which specs exist in `vue/next/cypress` vs. need porting from the frozen tree)

## Claude's discretion

- File/component naming within `vue/next/src/pages`, internal helper decomposition, and the exact
  plan/wave breakdown across 5a/5b.
- Whether 5b warrants a dedicated research pass (ROADMAP flags `--research-phase` for it — the
  planner/orchestrator should run research before planning 5b given DeviceDetail's size).
- Test granularity for the ported Cypress specs, within the parity-oracle requirement.

## Decisions NOT made here (defer)

None outstanding — the operator confirmed strict parity and unbroken 5→8 pacing on 2026-12-11.
