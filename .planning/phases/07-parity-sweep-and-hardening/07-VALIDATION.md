---
phase: 07-parity-sweep-and-hardening
slug: parity-sweep-and-hardening
status: planned
created: 2026-12-13
source: 07-RESEARCH.md "Validation Architecture" + 07-CONTEXT.md D-01..D-05
status_detail: PLANNED 2026-12-13 — per-requirement validation map for TEST-03 / SEC-01 / CUT-01; builds + locally verifies criteria 1-3, defers the operator-gated sign-offs to 07-08
---

> Nyquist validation is treated as enabled (`.planning/config.json` not read this session; absent =
> enabled — RESEARCH). Phase 7 is test/harness/tooling work: the shared Cypress oracle, the CSP browser
> smoke, the hardening suite and the screenshot diff ARE the gates. This file maps every Phase-7
> requirement to the owning plan and the discriminating test, records the one dependency legitimacy
> checkpoint (07-03), lists the Wave-0 harness artifacts, and enumerates the operator-gated sign-offs
> deferred to the 07-08 consolidated checkpoint (D-05).

# Phase 07 — Validation Architecture (Parity Sweep & Hardening)

## Test Framework

| Property | Value |
|----------|-------|
| Framework | Cypress 16.3.0 for browser/DOM (oracle, CSP smoke, contrast, screenshot capture); node gate scripts (pins.cjs, csp.cjs, dist-contract.cjs, perf-regression-spotter.cjs); pixelmatch@8.0.0 + pngjs@7.0.0 (ESM) for the diff |
| Vue 3 oracle | `cd vue/next && bash scripts/run-oracle.sh --spec '<pattern>' --config video=false` (shared specs `../cypress/integration/...`; local specs `cypress/integration/...`); scope by title with `--expose grep="<title>"` (@cypress/grep 7, Cypress 16 — NOT CYPRESS_grep) |
| Vue 2 oracle | `cd vue && NODE_OPTIONS=--openssl-legacy-provider VUE_APP_API_HOSTNAME= yarn test` (start-server-and-test serve + cypress run over the SAME shared specs); single spec via npx start-server-and-test |
| Both-apps driver | `cd vue/next && bash scripts/run-parity.sh` (Vue 3 leg + Vue 2 leg + construct gate) — 07-01 |
| CSP smoke | `cd vue/next && bash scripts/run-csp-smoke.sh --spec cypress/integration/csp-smoke.spec.js --config video=false` (built dist served under vue/default.conf) — 07-04 |
| Construct gate | `cd vue && node scripts/check-vue2-constructs.cjs` (enforced over next/src; already CI-wired since Phase 3) |
| Static gates | `cd vue/next && yarn test:unit` (incl. pins.cjs, csp.cjs) and `NODE_ENV=production yarn build && yarn test:contract` (incl. dist-contract.cjs + csp.cjs --dist) |
| Perf gate | `cd vue/next && NODE_ENV=production yarn build && node scripts/perf-regression-spotter.cjs` (against vue/next/perf-budget.json) — 07-06 |
| Screenshot diff | `cd vue/next && bash scripts/run-screenshot-diff.sh` (capture both apps + diff) — 07-07; REPORT-ONLY, operator review deferred |
| Freeze guard | all NEW Vue-3 harnesses live under vue/next/; the frozen vue/ copies (csp-browser.cjs, table-row-contrast.cjs, perf-budget.json, perf-regression-spotter.js) are NOT edited |

## Parity invariants -> oracle -> discriminator

| Area (Plan) | Invariant | Oracle (test) | Discriminator (regression -> red) |
|-------------|-----------|---------------|-----------------------------------|
| Both-apps parity (07-01) | D-01: the same unmodified shared specs green on Vue 2 AND Vue 3, zero [Vue warn] | run-parity.sh (run-oracle.sh + vue/ yarn test) over the 18 shared specs | a spec passes on one app and not the other; any [Vue warn]; a shared spec edited between legs |
| Construct gate (07-01) | D-01: no Vue 2 construct in next/src | `node vue/scripts/check-vue2-constructs.cjs` (enforced) | a banned construct lands in next/src -> exit 1 |
| CSP smoke (07-04) | D-02 / SEC-01: zero securitypolicyviolation under the exact prod CSP across 5 scenes; dist runtime-only, no new origins | csp-smoke.spec.js on the built dist served under vue/default.conf, + positive controls | an eval/inline/event-handler violation; the __vue_app__.$rollbar probe unreachable; a positive control that stops firing (policy not enforced) |
| dist contract (07-04) | D-03b: entry HTML references only same-origin scripts/styles | dist-contract.cjs entry-origin assertion (yarn test:contract) | a third-party absolute https:// script/style in dist/index.html |
| Rollbar payload (07-02) | D-03a: masked payload SHAPE (no scheme leak, no length correlation, non-secret url params kept) | rollbar-redaction.spec.js extended | a 'Bearer ' prefix/secret fragment survives; masked value varies with secret length; page/keep param dropped; negative control stops leaking |
| Contrast (07-05) | D-03c: flagged History rows clear WCAG AA 4.5:1 from the real cascade | contrast.spec.js (getComputedStyle, even+odd) | a table-warning/table-danger cell < 4.5:1; info/default or badge guard fails |
| Perf budget (07-06) | D-03d: budget matches the Vite layout; entry constrained, big route chunks are warnings | perf-regression-spotter.cjs vs vue/next/perf-budget.json | the index-* entry over budget; an amCharts/CM6 chunk misclassified initial; a dead (match-nothing) pattern |
| Screenshot diff (07-07) | D-04: per-route diff of both apps, nondeterminism neutralized, report-only | screenshot-diff.mjs + screenshot-capture.spec.js via run-screenshot-diff.sh | a PNG-pair dimension mismatch (loud FAIL); a non-permitted delta surfaced for operator review |
| Global (all) | no [Vue warn]; no CSP violation on dev-server specs; pins/construct/contract gates green | the fail-on-[Vue warn] + securitypolicyviolation hooks in vue/next/cypress/support/e2e.js + the node gates | any gate regression |

## Phase requirements -> test map

| Req | Behaviour | Test | Command | Owner plan(s) |
|-----|-----------|------|---------|--------------|
| TEST-03 | same specs green on both apps, zero [Vue warn]; construct gate clean over next/src | Cypress dual-run + static construct gate | `bash vue/next/scripts/run-parity.sh`; `node vue/scripts/check-vue2-constructs.cjs` | 07-01 |
| TEST-03 | table-row-contrast replaced by a browser computed-style contrast test | Cypress computed-style | `bash scripts/run-oracle.sh --spec 'cypress/integration/contrast.spec.js'` | 07-05 |
| TEST-03 | perf-budget patterns re-baselined against Vite output | node perf spotter | `NODE_ENV=production yarn build && node scripts/perf-regression-spotter.cjs` | 07-06 |
| SEC-01 | zero securitypolicyviolation under the exact prod CSP (5 scenes); csp-browser updated for __vue_app__; dist runtime-only, no new origins | Cypress CSP smoke on the built dist | `bash vue/next/scripts/run-csp-smoke.sh --spec cypress/integration/csp-smoke.spec.js` | 07-04 |
| SEC-01 | dist runtime-only (static backstop) | node static gate | `cd vue/next && yarn test:csp:dist` (csp.cjs --dist; already exists) | 07-04 (entry-origin add-on) |
| CUT-01 | Rollbar redaction payload-shape | Cypress live client | `bash scripts/run-oracle.sh --spec 'cypress/integration/rollbar-redaction.spec.js'` | 07-02 |
| CUT-01 | dist contract (entry-origin add-on) | node static gate | `cd vue/next && yarn test:contract` | 07-04 |
| CUT-01 | browser computed-style contrast | Cypress | `bash scripts/run-oracle.sh --spec 'cypress/integration/contrast.spec.js'` | 07-05 |
| CUT-01 | re-baselined perf budget | node perf spotter | `node scripts/perf-regression-spotter.cjs` | 07-06 |
| CUT-01 | per-route screenshot diff (report-only) | pixelmatch/pngjs harness | `bash vue/next/scripts/run-screenshot-diff.sh` | 07-07 |

## Dependency legitimacy checkpoint (D-04 — blocking-human, one-way)

| Plan | Checkpoint (threat) | Packages (EXACT, --ignore-scripts --ignore-engines) | Gate |
|------|---------------------|------------------------------------------------------|------|
| **07-03** (autonomous:false) | T-07-SC — screenshot-diff deps | `pixelmatch@8.0.0` (ISC, ESM-only), `pngjs@7.0.0` (MIT, CJS) | pins.cjs P7 group (exact pin in package.json devDependencies + resolved in yarn.lock); no install hook; moment stays absent |

Blocking-human, never auto-approved (`workflow.auto_advance` ignored), mirroring the Phase-3/4/5/6 install
ceremony. Note surfaced to the operator: pixelmatch is **ISC** (not MIT as CONTEXT D-04 said) and **ESM-only**,
so the 07-07 diff harness is ESM. No browser-driver dependency is added — the CSP smoke and contrast test are
Cypress specs (CONTEXT refinement: Cypress, NOT Playwright).

## Wave 0 requirements (harness artifacts that must exist before the requirements can be validated)

- [ ] `vue/next/scripts/run-parity.sh` — both-apps dual-run driver + construct gate (07-01).
- [ ] `vue/next/PARITY.md` — the enumerated 18-spec parity set, device-map inclusion (RESEARCH A1 resolved: Vue 3 renders the amCharts4 DeviceMap), Vue-3-only exclusions, and the deferred oracle_vue_next CI run (07-01).
- [ ] `vue/next/cypress/integration/rollbar-redaction.spec.js` — extended with payload-shape assertions (07-02).
- [ ] `vue/next/tests/unit/pins.cjs` P7 group — pixelmatch@8.0.0 + pngjs@7.0.0 (07-03).
- [ ] `vue/next/scripts/serve-dist-csp.mjs` + `vue/next/scripts/run-csp-smoke.sh` + `vue/next/cypress/integration/csp-smoke.spec.js` — the SEC-01 CSP browser smoke (07-04).
- [ ] `vue/next/tests/contract/dist-contract.cjs` — entry-origin assertion (07-04).
- [ ] `vue/next/cypress/integration/contrast.spec.js` — browser computed-style contrast (07-05).
- [ ] `vue/next/scripts/perf-regression-spotter.cjs` + `vue/next/perf-budget.json` — re-baselined Vite perf gate (07-06).
- [ ] `vue/next/scripts/screenshot-diff.mjs` + `vue/next/scripts/run-screenshot-diff.sh` + `vue/next/cypress/integration/screenshot-capture.spec.js` — per-route screenshot diff (07-07).

## Operator-gated sign-offs (DEFERRED to the 07-08 consolidated checkpoint — D-05)

These are NOT attempted autonomously; each buildable plan marks its deferred step and 07-08 enumerates them:

- The real **oracle_vue_next CI run** — needs a `thinx-staging` push, which IS a production deploy (`thinx-staging` ~125 commits ahead of origin). Includes wiring the new Cypress browser smoke + contrast spec into `oracle_vue_next` and the perf step into `test-vue-next` (PARENT repo `.circleci/config.yml`, coupled to the push/submodule-pointer flow).
- The **manual walks** on the canary cookie against the real URL: OAuth, password reset, laptop-sleep (token) expiry, impersonation.
- The **screenshot-diff visual review** — confirm only the permitted Bootstrap 5 deltas remain (BS5 look, toast look, Chart.js 4 rendering, dayjs wording).
- The **"looks done but isn't" checklist**.
- The three **Phase-8 operator decisions** recorded in the ROADMAP Phase 7 notes: rollback-window length (>=7 days / one release), who edits the gluster `default.conf` and when, and the browser target (ESM-only recommended).

## Sampling rate

- **Per task commit:** the relevant single spec through `run-oracle.sh` / `run-csp-smoke.sh`, or the single node gate (`pins.cjs`, `dist-contract.cjs`, `perf-regression-spotter.cjs`).
- **Per wave merge:** `cd vue/next && yarn test:unit && NODE_ENV=production yarn build && yarn test:contract`; `cd vue && node scripts/check-vue2-constructs.cjs`; plus the wave's new harness run.
- **Phase gate (local):** both-apps parity green + CSP smoke green (5 scenes) + Rollbar payload green + contrast green + perf budget green + screenshot-diff report produced — THEN the 07-08 operator checkpoint for the deferred human sign-offs. The authoritative CI run is operator-gated (D-05).

## Notes / assumptions carried from research

- Browser tests are **Cypress, not Playwright** (CONTEXT refinement): Playwright is in no package.json and nowhere in node_modules; Cypress Chromium already observes securitypolicyviolation and getComputedStyle. This removes RESEARCH §3's hypothetical Playwright legitimacy gate — the ONLY new deps are pixelmatch + pngjs.
- The CSP smoke runs the **built dist** under `vue/default.conf` (stricter than production: it omits `'unsafe-eval'`), not the Vite dev server (which uses dev-mode inline/eval that would false-positive). Passing is the runtime-only proof; production still serves the `unsafe-eval` variant for legacy Vue 2 (SEC-CSP-05 / DEFER-05 stays deferred).
- **device-map.spec.js stays in the parity set** — the Vue 3 app renders the amCharts4 DeviceMap (`vue/next/src/components/DeviceMap/DeviceMap.vue`), resolving RESEARCH A1. No shared spec is excluded from the both-apps run.
- The perf re-baseline needs a fresh `yarn build`; if a fresh build is unavailable, the committed dist is a fallback and must be noted — the layout/pattern finding (Vite `assets/index-*`, base64url hashes) is independent of the exact sizes (RESEARCH A2).
- No autonomous `.circleci/config.yml` edit in Phase 7: the browser smokes' CI home is `oracle_vue_next` (operator-gated run) and the perf step's home `test-vue-next` is in the parent repo — both ride the operator push, so CI wiring is enumerated in 07-08, faithful to the phase posture.
