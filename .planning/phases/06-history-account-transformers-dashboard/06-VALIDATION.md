---
phase: 06-history-account-transformers-dashboard
slug: history-account-transformers-dashboard
status: planned
created: 2026-12-12
source: 06-RESEARCH.md "Validation Architecture"
status_detail: VALIDATED 2026-12-12 — Nyquist audit confirmed every Phase-6 requirement behavior is sampled by a real passing test (no gaps filled, none remaining)
---

> Nyquist validation is enabled (`.planning/config.json` has no `workflow.nyquist_validation` key;
> absent = enabled). Strict-parity port: the shared Cypress specs ARE the oracle (D-01/D-08). This
> file maps every Phase-6 requirement to the plan and the spec that discriminates a regression,
> calls out the two dependency legitimacy checkpoints, lists the Wave-0 infra, and records the
> manual-only checks deferred to Phase 7.

# Phase 06 — Validation Architecture (History, Account, Transformers & Dashboard)

## Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 5.1.2 (node env, no jsdom) for logic; Cypress 16.3.0 for DOM/behaviour; node gate scripts (pins.cjs, csp.cjs, contract) |
| Config | `vue/next/vite.config.js` (`test.include: ['tests/logic/**/*.spec.js']`); `vue/next/cypress.config.js` |
| Quick run | `cd vue/next && npx vitest run` (or a single `tests/logic/<name>.spec.js`) |
| Full unit/contract | `cd vue/next && yarn test:unit` then `NODE_ENV=production yarn build && yarn test:contract`; `cd vue && node scripts/check-vue2-constructs.cjs` |
| Oracle | `cd vue/next && bash scripts/run-oracle.sh --spec '<pattern>' --config video=false` (local specs `cypress/integration/...`; shared specs `../cypress/integration/...`); scope a subset by title with `CYPRESS_grep='<title>'` (@cypress/grep 7.0.0, installed) |
| CSP | `cd vue/next && yarn test:csp` (no `'unsafe-eval'` in `script-src`) |
| CI gate | `oracle_vue_next` — extended in 06-01 with a Phase-6 shared-spec step (history/profile/admin/transformers/dashboard; build-log-search excluded). Intentionally red mid-phase, green when all four pages land (06-10) |

## Parity invariants -> oracle -> discriminator

| Page (Plan) | Invariant | Oracle (spec) | Discriminator (regression -> red) |
|-------------|-----------|---------------|-----------------------------------|
| History (06-01/02) | tabs bound by id (D-02): deep link lands on the right tab, click pushes the route name | shared `history.spec.js` (HIST-01/02) + NEW `history-local.spec.js` | index/plain-v-model binding -> first tab never activates or deep link hits the wrong tab |
| History (06-02) | from/to/flags hydrate from `$route.query`; inline build-log expand; per-table paging keeps rows on a failed page | shared `history.spec.js` (HIST-03/04/05, LOG-03/04 UI-SPEC 2-6) + NEW `tests/logic/history-filters.spec.js` | filter predicate drift; Load-more hidden by a filter; a failed page drops rows; snippet renders a literal 0 |
| Profile (06-03/04) | five tabs by id; save-profile; notifications-key-only save; inline b-form-file avatar; GitHub token one-time; Delete-Account teardown ordering | shared `profile.spec.js` (PROF-01/02/03/05/06) + NEW `profile-admin-local.spec.js` | avatar File never reaches the handler (silent b-form-file fail); delete redirect before logout; notifications send a full info snapshot; `require()` fallback |
| Admin (06-03/05) | users-table with `|| []` guard; pagination; session-revoke confirm; impersonate hidden on admin rows; non-admin route blocked | shared `admin.spec.js` (ADMIN-01/02/03) + NEW `profile-admin-local.spec.js` | empty-success crashes the page; impersonate visible on an admin row; non-admin reaches `/app/admin/users` |
| Impersonation (06-05) | D-04 enter->Exit leaves no token/profile/owner-id/route/timer residue | NEW `tests/logic/impersonation-residue.spec.js` (store round-trip) + NEW `admin-impersonation.spec.js` (page round-trip); banner-exit/leak-gate already in `impersonation.spec.js` | a token survives `clearSession`; profile non-empty at a boundary; token written to localStorage/sessionStorage |
| Transformers editor (06-07) | CM6 dirty only on a user transaction; base64 round-trip; confirm-on-leave "Keep editing" focused | NEW `tests/logic/transformers.spec.js` (isUserEvent predicate + base64) + NEW `transformer-editor.spec.js` (DOM) | `transformer-editor-unsaved` shown on load (programmatic dirty); base64 corruption; confirm not focused / second leave not refused |
| Transformers list (06-08) | typed-confirm bulk delete; create-modal validation; load-error branch | shared `transformers.spec.js` (TRANS-04) + NEW `transformers-list.spec.js` | Delete enabled before the typed word; dismiss sends a DELETE; create submits blank/duplicate |
| Dashboard (06-10) | chart.js 4 render with no CSP violation (SC4); 6 metric cards; DASH-04 build-download verbatim-but-inert (x3) | shared `dashboard.spec.js` (DASH-01..05) + NEW `dashboard-chart.spec.js` + `yarn test:csp` | missing `Chart.register`/`Filler`; `renderChart`/`reactiveProp`/`:chart-data` drift; a securitypolicyviolation; fewer than 3 build-download hooks |
| Deep-link / device-map (06-01..10) | Phase-5-deferred shared cases go GREEN as pages land (D-08) | shared `deep-link.spec.js` + `device-map.spec.js` (already gated by the Phase-5 step) | a Phase-6 page still on PagePlaceholder keeps its case red |
| Global (all) | no `[Vue warn]`; no CSP violation; contract/pins/vue2-constructs gates green | Cypress fail-on-warn hook + the 05-01 securitypolicyviolation listener + `csp.cjs` + contract/vue2-constructs gates | any gate regression |

## Phase requirements -> test map

| Req | Behaviour | Test | Command | Owner plan(s) |
|-----|-----------|------|---------|--------------|
| HIST-01 | tab-by-id + deep-link + filter hydrate + inline expand + paging | Cypress (shared + new) + Vitest filter predicates | `run-oracle.sh --spec '../cypress/integration/history.spec.js'`, `cypress/integration/history-local.spec.js`; `npx vitest run tests/logic/history-filters.spec.js` | 06-01, 06-02 |
| PROF-01 | profile/notifications/avatar/account + delete teardown | Cypress (shared + new) | `--spec '../cypress/integration/profile.spec.js'`, `cypress/integration/profile-admin-local.spec.js` | 06-03, 06-04 |
| PROF-02 | admin users table, pagination, revoke, impersonation + D-04 residue | Cypress (shared + new) + Vitest residue | `--spec '../cypress/integration/admin.spec.js'`, `cypress/integration/admin-impersonation.spec.js`; `npx vitest run tests/logic/impersonation-residue.spec.js` | 06-03, 06-05 |
| XFORM-01 | CM6 editor dirty-only-on-user-edit + confirm-on-leave + list typed-confirm | Cypress (new + shared) + Vitest dirty predicate | `cypress/integration/transformer-editor.spec.js`, `--spec '../cypress/integration/transformers.spec.js'`; `npx vitest run tests/logic/transformers.spec.js` | 06-07, 06-08 |
| XFORM-02 | body base64 round-trip on load/save | Vitest (transformers store) + Cypress | `npx vitest run tests/logic/transformers.spec.js`; `transformer-editor.spec.js` | 06-07 |
| DASH-01 | dashboard loads, real stats, chart renders | Cypress (shared + new) | `--spec '../cypress/integration/dashboard.spec.js'`, `cypress/integration/dashboard-chart.spec.js` | 06-10 |
| DASH-02 | 6 metric cards + today/week/month | Cypress (shared) | `--spec '../cypress/integration/dashboard.spec.js'` (DASH-02) | 06-10 |

## Dependency legitimacy checkpoints (D-07 — blocking-human, one-way)

| Plan | Checkpoint (threat) | Packages (EXACT, --ignore-scripts --ignore-engines) | Gate |
|------|---------------------|------------------------------------------------------|------|
| **06-06** (autonomous:false) | T-06-SC — CodeMirror 6 set | `@codemirror/state@6.7.6`, `@codemirror/view@6.44.3`, `@codemirror/commands@6.11.2`, `@codemirror/language@6.13.1`, `@codemirror/lang-javascript@6.2.5` | pins.cjs P6 block + `resolve.dedupe ['@codemirror/state','@codemirror/view']` + a single-copy yarn.lock assertion (the "multiple instances of @codemirror/state" trap) |
| **06-09** (autonomous:false) | T-06-SC — chart.js 4 + vue-chartjs 5 | `chart.js@4.6.3`, `vue-chartjs@5.3.7` | pins.cjs P6 block extended; explicit `Chart.register(...)` incl. `Filler` lands in 06-10 (no `chart.js/auto`) |

Both checkpoints are blocking-human, never auto-approved (`workflow.auto_advance` ignored), mirroring
the Phase-3/4/5 install ceremony (05-03). `moment` stays absent. Fallback on rejection is recorded in
each plan's checkpoint `what-built`.

## Wave 0 requirements (infra that must exist before the pages can be validated) — ALL PRESENT & GREEN

- [x] `vue/next/cypress/integration/history-local.spec.js` — tab-by-id + deep-link + hydration/expand/paging-retry (06-01/02). 13 it-blocks.
- [x] CI `oracle_vue_next` Phase-6 shared-spec step: `history,profile,admin,transformers,dashboard` — EXCLUDING `build-log-search.spec.js` (shared build-log dialog shipped in Phase 5; D-02). Green end-to-end per 06-10-SUMMARY (06-01).
- [x] `vue/next/tests/logic/history-filters.spec.js` — date-range+flag predicate + dash-safe logSnippet (06-02). Passing.
- [x] `vue/next/cypress/integration/profile-admin-local.spec.js` — five-tabs-by-id, admin v-if visibility, WR-02 empty-success, non-admin route block, avatar model-value path, delete teardown (06-03/04). 24 it-blocks.
- [x] `vue/next/tests/logic/impersonation-residue.spec.js` + `vue/next/cypress/integration/admin-impersonation.spec.js` — D-04 enter->Exit no-residue (06-05). Passing / 15 it-blocks.
- [x] `vue/next/src/components/CodeEditor/CodeEditor.vue` + `dirty.js` (the pure isUserEvent predicate) + `vue/next/cypress/integration/transformer-editor.spec.js` (06-07). 12 it-blocks.
- [x] `vue/next/tests/logic/transformers.spec.js` extended with the isUserEvent predicate + base64 round-trip (06-07). Passing.
- [x] `vue/next/cypress/integration/transformers-list.spec.js` — typed-confirm gate + create validation + load-error (06-08). 11 it-blocks.
- [x] `tests/unit/pins.cjs` P6 block (CM6 five + the single-copy `@codemirror/state`/`view` guard in 06-06; chart.js + vue-chartjs in 06-09) + `resolve.dedupe` in `vite.config.js` (06-06).
- [x] `vue/next/cypress/integration/dashboard-chart.spec.js` — chart.js-4 render + zero CSP violation (06-10). 7 it-blocks.

## Audit run (2026-12-12, Nyquist validation)

| Check | Command | Result |
|-------|---------|--------|
| vitest logic suite | `cd vue/next && npx vitest run` | 18 files / 289 tests PASS |
| oracle_vue_next CI gate (own + Phase-5 + Phase-6 shared) | CI (per 06-10-SUMMARY) | GREEN: own 23 files/323, Phase-5 46, Phase-6 32 + 4 self-skip (no live admin creds — env limitation, not a coverage gap; local `admin-impersonation.spec.js`/`profile-admin-local.spec.js` carry the proof) |
| Local Cypress specs present & behavioral | file inspection | 6 local specs, 82 it-blocks total, each `describe` tied to its requirement ID — no placeholders |

**Verdict: VALIDATED.** Every Phase-6 requirement (HIST-01, PROF-01/02, DASH-01/02; plan-level HIST/PROF/ADMIN/TRANS/XFORM/DASH) maps to at least one real passing assertion. No gaps found; no tests generated (duplicating covered behavior is forbidden). The documented parity carve-outs below (PROF-04 non-admin negative, DASH-04 zip download, screenshot diffs) are NOT coverage gaps — under the parity rule they mean "no worse than Vue 2" and are deferred to the Phase-7 manual walk.

## Sampling rate

- **Per task commit:** `cd vue/next && npx vitest run` (where logic changed) plus the relevant single spec through `run-oracle.sh` (title-scoped with `CYPRESS_grep` while the page is mid-build).
- **Per wave merge:** `cd vue/next && yarn test:unit && NODE_ENV=production yarn build && yarn test:contract && yarn test:csp`; `cd vue && node scripts/check-vue2-constructs.cjs`.
- **Phase gate:** the full Phase-6 local + shared spec set green in CI (`oracle_vue_next` Phase-6 step), full `test_vue_next` green, and the Phase-5-deferred deep-link/device-map cases green.

## Manual-only verifications (deferred to the Phase 7 parity walk)

- Screenshot diff of every ported route against Vue 2 with only the four permitted deltas (BS5 visuals, toast, **chart.js 4 rendering**, dayjs wording) — Phase 7 TEST-03 / CUT-01.
- The production-CSP `securitypolicyviolation` browser smoke across login/dashboard/devices/the transformer editor/a modal — Phase 7 SEC-01 (the 06-10 Cypress chart spec + `yarn test:csp` is the Phase-6 backstop).
- PROF-04 non-admin NEGATIVE verification stays UNVERIFIED at v1.999 (no non-admin account); 06-03 proves only the guard redirect, not the API 403. Parity = no worse than Vue 2.
- DASH-04 build-download: the button renders for the oracle (x3) but the builder is broken (`OPS-builder-broken`); the non-functional path is parity, not a gap.
- CM6 / chart.js pin **freshness** re-check at install time (06-RESEARCH "Valid until" 2027-01-11): confirm the pins are still the known-good versions before approving the 06-06 / 06-09 checkpoints.

## Notes / assumptions carried from research

- The vitest harness is DOM-less (no jsdom): CM6 `EditorView` and chart.js canvas cannot be constructed there — their DOM behaviour is proven in Cypress; only the pure `isUserEvent` predicate and base64 go in vitest (06-RESEARCH A-notes). Do NOT add jsdom/happy-dom.
- The dedupe trap (split `@codemirror/state`) throws only at runtime, invisible to unit tests — the `resolve.dedupe` entry + the pins.cjs single-copy assertion (06-06) + the 06-07 editor-mount spec are the guard.
- chart.js-4-has-no-eval is an inference (06-RESEARCH A1); the 06-10 Cypress render-under-CSP spec + `yarn test:csp` is the authoritative falsification gate — a violation means the pin is wrong.
- The already-ported `ImpersonationBanner` (exit/countdown/leak-gate) is REUSED and its own `impersonation.spec.js` stays the exit oracle; 06-05 owns only the ENTER flow and the enter->Exit residue round-trip (no duplication).
