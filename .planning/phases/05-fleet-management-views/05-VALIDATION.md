---
phase: 05-fleet-management-views
slug: fleet-management-views
status: validated
created: 2026-12-11
validated: 2026-12-12
validator: gsd-nyquist-auditor
source: 05-RESEARCH.md "Validation Architecture"
---

> **Nyquist verdict (2026-12-12): VALIDATED.** Every Phase-5 requirement maps to passing,
> discriminating coverage (Cypress oracle specs — own + shared — gated by `oracle_vue_next`, plus
> the vitest logic specs). One genuine in-scope gap was found and closed: the pure `deviceGeo.js`
> helpers (DEV-01 map pins, DEV-02 Network RSSI + map host) were exercised only indirectly as a pin
> feeder, so the legacy-0/0 and out-of-range rejection, the `formatRssi` fallback, the amCharts
> escaping and the `pinBounds` zoom box were never pinned directly. Added `tests/logic/device-geo.spec.js`
> (23 tests, green; mutation-sanity: dropping the 0/0 guard turns 3 red). Full vitest suite:
> **16 files / 242 tests green** (was 15 / 219). The known-accepted CI reds (7 shared cases targeting
> Phase-6 pages still on PagePlaceholder; `build-log-search.spec.js`; API Keys / Mesh Channels having
> no frozen oracle by design) are out of Phase-5 scope and are NOT gaps.

# Phase 05 — Validation Architecture (Fleet Management Views)

> Nyquist validation is enabled (`.planning/config.json` has no `workflow.nyquist_validation` key;
> absent = enabled). Strict-parity port: the shared Cypress specs ARE the oracle (D-01). This file
> maps every parity invariant to the spec that discriminates a regression, lists the Wave-0 infra,
> and records the manual-only checks deferred to Phase 7.

## Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 5.1.2 (node env, no jsdom) for logic; Cypress 16.3.0 for DOM/behaviour |
| Config | `vue/next/vite.config.js` (`test.include: ['tests/logic/**/*.spec.js']`); `vue/next/cypress.config.js` |
| Quick run | `cd vue/next && npx vitest run` (or a single `tests/logic/<name>.spec.js`) |
| Full unit/contract | `cd vue/next && yarn test:unit` then `NODE_ENV=production yarn build && yarn test:contract`; `cd vue && node scripts/check-vue2-constructs.cjs` |
| Oracle | `cd vue/next && bash scripts/run-oracle.sh --spec '<pattern>' --config video=false` (local specs `cypress/integration/...`; shared specs `../cypress/integration/...`) |
| CI gate | `oracle_vue_next` (extended in 05-01 to gate the Phase-5 local + shared specs, excluding `build-log-search.spec.js`) |

## Parity invariants -> oracle -> discriminator

| Page (Plan) | Invariant | Oracle (spec) | Discriminator (regression -> red) |
|-------------|-----------|---------------|-----------------------------------|
| Mesh Channels (05-01) | create `{mesh_id, alias}` (alias defaults to trimmed id); delete by mesh_id; load-error, no table | NEW `channels.spec.js` | body-shape drift; blank-id still sends |
| API Keys (05-04) | key shown once; created value == `response.api_key`; re-open leaves one `#apikey-result-modal`; alias cleared; copy toast; delete sends `item.hash`; load-error no rows | NEW `apikeys.spec.js` | eager/`lazy=false` yields 2 modals; `:value` readonly bug blanks the value |
| Repositories (05-05) | auto-alias from the @update:model-value argument; duplicate alias error; create payload shape; platform bullets; no device-count column; zero `@unstubbed` | shared `repositories.spec.js` + NEW `repositories-create.spec.js` | `@input` stale-value port -> wrong alias; missing PlatformBullet |
| Deploy Keys (05-06) | pubkey modal once; rename visible then `not.exist`; delete confirm "Keep key(s)" focused; one request per write; selection prune | shared `rsakeys.spec.js` + NEW `rsakeys-modals.spec.js` | duplicate ids; leftover modal DOM; cancel sends a request |
| Environment Globals (05-07) | values never shown; `loadItems` (strict); edit/delete bodies; duplicate-key add refusal; bulk confirm "Keep variable(s)" | shared `enviros.spec.js` + NEW `enviros-edit.spec.js` | `fetchItems` swap swallows errors; value leaks into DOM/toast |
| Devices (05-09) | pills/aria-pressed; 4 rows + default sort; search/sort/grid-list; D-05 labels+order; per-row/bulk bodies; Esc/backdrop on bulk Revoke send nothing; selection prune after revoke; Last-seen `/ago|in |—/` not 0; tooltip on focus; single Build POST | shared `devices.spec.js` + NEW `devices-parity.spec.js` | event-vs-value drift fails bodies; `:pressed` desync; moment/dayjs 0 fails Last-seen |
| Device Detail (05-10) | `.page-title` alias; each setting one PUT `{changes:{udid,...}}`; tags Enter+Save (one PUT); dirty -> confirm-on-leave "Keep editing" focused, Esc stays; transfer/transformer modals+bodies; Build History View opens the dialog; no `card-device-logs`; map renders/absent | shared `device-detail.spec.js`, `deep-link.spec.js`, `device-map.spec.js` + NEW `device-detail-leave.spec.js` | `$event` drift; `confirmLeave` not focused; map not disposed; inline log card |
| Build-Log dialog (05-09 + 05-10) | opens from Devices `row-log`/`card-log` and Device Detail `build-open-log`; one instance | NEW cases in `devices-parity.spec.js` + `device-detail-leave.spec.js` (shared `build-log-search.spec.js` needs Phase 6 — EXCLUDED) | opened only from Notifications; a second dialog instance |
| Routing (05-02) | `/APP/devices` unauth -> `/login`; `/app/ADMIN/users` non-admin -> `/app/dashboard` consulting only `/profile`; `PUBLIC_PATHS` unchanged | Vitest `admin-guard.spec.js` mixed-case cases + `boot-contract.mjs` | case-sensitive `startsWith` regression |
| Relative time (05-03) | `fromNow` null/''/0/garbage -> `—`; ISO -> bucketed text; never literal 0 | Vitest `tests/logic/time.spec.js` | a literal 0 / "Invalid date" rendered |
| Global (all) | no `[Vue warn]`; no CSP violation; no `@unstubbed`; contract gates green | Cypress fail-on-warn hook + the 05-01 securitypolicyviolation listener + `csp.cjs` + contract/vue2-constructs gates | any gate regression |

## Phase requirements -> test map

| Req | Behaviour | Test | Command | Owner plan |
|-----|-----------|------|---------|-----------|
| MGMT-01 | one-time API key modal, create/delete | Cypress (new) | `run-oracle.sh --spec 'cypress/integration/apikeys.spec.js'` | 05-04 |
| MGMT-02 | repos CRUD, auto-alias, duplicate, bullets | Cypress (shared+new) | `--spec 'cypress/integration/repositories-create.spec.js,../cypress/integration/repositories.spec.js'` | 05-05 |
| MGMT-03 | deploy keys, one-time pubkey, rename, delete | Cypress (shared+new) | `--spec 'cypress/integration/rsakeys-modals.spec.js,../cypress/integration/rsakeys.spec.js'` | 05-06 |
| MGMT-04 | enviros CRUD, value-never-shown | Cypress (shared+new) | `--spec 'cypress/integration/enviros-edit.spec.js,../cypress/integration/enviros.spec.js'` | 05-07 |
| MGMT-05 | channels CRUD | Cypress (new) | `--spec 'cypress/integration/channels.spec.js'` | 05-01 |
| DEV-01 | devices list + bulk | Cypress (shared+new) + Vitest `device-geo.spec.js` (map pins) | `--spec 'cypress/integration/devices-parity.spec.js,../cypress/integration/devices.spec.js'`; `npx vitest run tests/logic/device-geo.spec.js` | 05-09 |
| DEV-02 | device detail | Cypress (shared+new) + Vitest `time.spec.js`, `device-geo.spec.js` | `--spec '...device-detail.spec.js,...deep-link.spec.js,...device-map.spec.js,cypress/integration/device-detail-leave.spec.js'`; `npx vitest run tests/logic/device-geo.spec.js` | 05-10 |
| DEV-03 | build-log dialog from pages | Cypress (new) | cases in `devices-parity.spec.js` + `device-detail-leave.spec.js` | 05-09, 05-10 |
| UNREG-01 | mixed-case guard | Vitest | `npx vitest run tests/logic/admin-guard.spec.js` | 05-02 |

## Wave 0 requirements (infra that must exist before the pages can be validated)

- [ ] `vue/next/cypress/integration/channels.spec.js` + the securitypolicyviolation listener in `vue/next/cypress/support/e2e.js` (05-01).
- [ ] CI `oracle_vue_next` extended to gate the Phase-5 local specs AND the shared specs `repositories,rsakeys,enviros,devices,device-detail,device-map,deep-link` — EXCLUDING `build-log-search.spec.js` (needs the Phase 6 History page) (05-01). This gate is intentionally red on the feature branch until all pages land; it turns green at phase end (05-10).
- [ ] UNREG-01 mixed-case cases + the "admin route without meta.admin" assertion in `tests/logic/admin-guard.spec.js` (05-02).
- [ ] `tests/unit/pins.cjs` Phase-5 block for dayjs/amcharts4/amcharts4-geodata(4.1.32)/d3-color and a `moment`-absent check (05-03).
- [ ] `tests/logic/time.spec.js` (`fromNow` ISO/null/undefined/''/0/garbage) (05-03).
- [ ] 73 `b_medium_*.png` ioticons copied byte-identical + `utils/deviceSymbols.js` via `import.meta.glob` (05-03).
- [ ] The new per-page local specs: `apikeys`, `repositories-create`, `rsakeys-modals`, `enviros-edit`, `devices-parity`, `device-detail-leave` (05-04..05-10).
- [x] `tests/logic/device-geo.spec.js` — direct unit coverage of the pure `deviceGeo.js` helpers backing DEV-01/DEV-02 (added by Nyquist validation 2026-12-12; the device-map/device-detail oracles use them only as a pin feeder). 23 tests; mutation-sanity verified.

## Sampling rate

- **Per task commit:** `cd vue/next && npx vitest run` (where logic changed) plus the relevant single spec through `run-oracle.sh`.
- **Per wave merge:** `cd vue/next && yarn test:unit && NODE_ENV=production yarn build && yarn test:contract`; `cd vue && node scripts/check-vue2-constructs.cjs`.
- **Phase gate:** the full Phase-5 local + shared spec set green in CI (`oracle_vue_next` extended), full `test_vue_next` green.

## Manual-only verifications (deferred to the Phase 7 parity walk)

- Screenshot diff of every ported route against Vue 2 with only the four permitted deltas (BS5 visuals, toast, Chart.js 4 N/A here, dayjs wording) — Phase 7 TEST-03 / CUT-01.
- Icon-picker overflow (`max-height:240px; overflow-y:auto`) and device grid/table overflow — Phase 7 screenshot diff (UI-SPEC "overflow/many items" backstop).
- Focus return on deploy-key rename and the Build-button focus restore — verified in the Phase 7 manual walk (UI-SPEC "focus return" backstop).
- `@amcharts/amcharts4-geodata` 4.1.33 status re-check at install time (05-RESEARCH "Valid until"): confirm 4.1.32 is still the pinned, non-SUS version before approving the 05-03 checkpoint.

## Notes / assumptions carried from research

- `build-log-search.spec.js` depends on the Phase 6 History page and is OUT of scope for Phase 5; DEV-03 is proven instead by the new local build-log cases opening the dialog from Devices and Device Detail.
- The shared `device-map.spec.js` asserts the map on Device Detail, so it is gated in 05-10 (the host); 05-08 proves the DeviceMap component builds, code-splits amCharts and is CSP-clean in isolation.
- The securitypolicyviolation listener (05-01) backstops SEC-01 at the spec level before the Phase 7 browser CSP smoke owns it.
