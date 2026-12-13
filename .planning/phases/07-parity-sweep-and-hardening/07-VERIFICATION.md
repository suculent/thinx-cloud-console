---
phase: 07-parity-sweep-and-hardening
verified: 2026-12-13T18:05:00Z
status: passed
score: 4/4 criteria verified
covered_files:
  - ".planning/phases/07-parity-sweep-and-hardening/07-01-PLAN.md"
  - ".planning/phases/07-parity-sweep-and-hardening/07-01-SUMMARY.md"
  - ".planning/phases/07-parity-sweep-and-hardening/07-02-PLAN.md"
  - ".planning/phases/07-parity-sweep-and-hardening/07-02-SUMMARY.md"
  - ".planning/phases/07-parity-sweep-and-hardening/07-03-PLAN.md"
  - ".planning/phases/07-parity-sweep-and-hardening/07-03-SUMMARY.md"
  - ".planning/phases/07-parity-sweep-and-hardening/07-04-PLAN.md"
  - ".planning/phases/07-parity-sweep-and-hardening/07-04-SUMMARY.md"
  - ".planning/phases/07-parity-sweep-and-hardening/07-05-FIX-SUMMARY.md"
  - ".planning/phases/07-parity-sweep-and-hardening/07-05-PLAN.md"
  - ".planning/phases/07-parity-sweep-and-hardening/07-05-SUMMARY.md"
  - ".planning/phases/07-parity-sweep-and-hardening/07-06-PLAN.md"
  - ".planning/phases/07-parity-sweep-and-hardening/07-06-SUMMARY.md"
  - ".planning/phases/07-parity-sweep-and-hardening/07-07-PLAN.md"
  - ".planning/phases/07-parity-sweep-and-hardening/07-07-SUMMARY.md"
  - ".planning/phases/07-parity-sweep-and-hardening/07-08-PLAN.md"
  - ".planning/phases/07-parity-sweep-and-hardening/07-08-SUMMARY.md"
  - "vue/next/PARITY.md"
  - "vue/next/cypress.csp-smoke.config.js"
  - "vue/next/cypress.screenshot.config.js"
  - "vue/next/cypress/integration/contrast.spec.js"
  - "vue/next/cypress/integration/csp-smoke.spec.js"
  - "vue/next/cypress/integration/rollbar-redaction.spec.js"
  - "vue/next/cypress/integration/screenshot-capture.spec.js"
  - "vue/next/cypress/support/e2e.js"
  - "vue/next/package.json"
  - "vue/next/perf-budget.json"
  - "vue/next/scripts/perf-regression-spotter.cjs"
  - "vue/next/scripts/run-csp-smoke.sh"
  - "vue/next/scripts/run-oracle.sh"
  - "vue/next/scripts/run-parity.sh"
  - "vue/next/scripts/run-screenshot-diff.sh"
  - "vue/next/scripts/screenshot-diff.mjs"
  - "vue/next/scripts/serve-dist-csp.mjs"
  - "vue/next/src/styles/_overrides.scss"
  - "vue/next/tests/contract/dist-contract.cjs"
  - "vue/next/tests/unit/pins.cjs"
  - "vue/next/yarn.lock"
covered_digest: "v4:sha256:cf97a5d7bcbf43ccc5d3e0d099e9a6eaedabe3f1af9a194e3526e700a883c25a"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 7: Parity Sweep & Hardening Verification Report

**Phase Goal:** Prove with the shared oracle, not by eye, that Vue 3 (vue/next) is at parity with Vue 2 (vue/src) and safe under the production CSP, before anything is flipped. (Requirements TEST-03, SEC-01, CUT-01)
**Verified:** 2026-12-13
**Status:** passed
**Re-verification:** No — initial verification

## Scope note (operator-directed)

Per operator direction and the recorded ROADMAP Phase 7 / 07-08 decisions, this phase BUILDS and LOCALLY VERIFIES success criteria 1–3 and DEFERS the operator-gated sign-offs (the authoritative `oracle_vue_next` CI run via a `thinx-staging` push = production deploy, the live manual walks, and the screenshot-diff visual REVIEW) to the 07-08 operator checkpoint — which the operator has now signed off (resume signal 2026-12-13). The PASS condition for this phase is therefore: criteria 1–3 locally achieved by the artifacts, and criterion 4's HARNESS exists and ran producing the diff report. The CI wiring / real CI run being deferred is recorded and operator-owned and is explicitly NOT a failure of this phase.

## Goal Achievement

### Observable Truths (ROADMAP Success Criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Same unmodified shared Cypress specs green on BOTH apps, zero `[Vue warn]`, construct grep gate clean over `vue/next` | ✓ VERIFIED | Construct gate run by me from `vue/`: `OK: 0 Vue 2 construct(s), enforcing`. Freeze gate: `OK: 6 in-scope commit(s) since vue2-frozen, all trailered`. `run-parity.sh` present, executable, substantive (3 legs: Vue 3 run-oracle.sh / Vue 2 vue-cli / construct gate). 18 shared specs in `vue/cypress/integration/` match PARITY.md manifest exactly. Vue 2 leg config `vue/cypress.config.js` present. Vue 3 oracle path confirmed working by me (contrast spec ran 7/7 green through `run-oracle.sh`). Full both-apps run recorded by executor in PARITY.md + 07-01-SUMMARY (18/18 specs green each app, 105 tests, 95 pass / 10 credential-gated pending / 0 fail). Authoritative CI run is operator-deferred/signed-off. |
| 2 | Under exact production CSP, browser smoke across 5 scenes reports zero `securitypolicyviolation`; dist runtime-only (no `unsafe-eval`), no new origins; `__vue_app__` covered | ✓ VERIFIED | `csp-smoke.spec.js` substantive: header assertions `script-src 'self'`, `script-src-attr 'none'`, `not.include('unsafe-eval')`, no `'unsafe-inline'` on any script directive; 5 scenes (login, dashboard, devices, transformer editor, API-key modal); 3 positive controls (inline script, on* handler, eval); `__vue_app__`/`$rollbar` probe at spec line 151–162. `securitypolicyviolation` hook + `drainCspViolations` wired in `cypress/support/e2e.js`. Harness `serve-dist-csp.mjs`, `run-csp-smoke.sh`, `cypress.csp-smoke.config.js` present. dist-contract entry-origin assertion VERIFIED by me (`dist-contract.cjs --selftest` = `OK: 10 entry-origin cases` in `yarn test:unit`). Smoke run (10 passing) recorded in 07-04-SUMMARY with mutation sanity. ROADMAP wording "csp-browser.cjs updated for `__vue_app__`" satisfied by the new `__vue_app__` probe in the Vue 3 smoke spec; frozen `vue/tests/security/csp-browser.cjs` left untouched (documented deviation). |
| 3 | Rollbar-redaction payload test, dist-contract test, browser computed-style contrast test (replacing `table-row-contrast.cjs`), and re-baselined `perf-budget.json` all pass | ✓ VERIFIED | Contrast: ran by me via `run-oracle.sh` — **7 passing, 0 failing, 0 pending**; NO `KNOWN_DEFECTS` in spec (grep = 0); `_overrides.scss` striped-flagged-row fix present (`--bs-table-bg-type: transparent` on `.table-striped > tbody > tr.table-{warning,danger} > td/th`). Perf: `NODE_ENV=production yarn build` green + `yarn test:perf` = **"All performance budgets passed."** (distDir/initialAssetPatterns/budgets/chunks all present). dist-contract: green in `yarn test:unit`. Rollbar: `rollbar-redaction.spec.js` substantive (payload-SHAPE helpers `assertAuthorizationMasked`/`assertUrlTokenMaskedOnly`, no `Bearer`/length leak, url keeps `page=2`/`keep=1`); 9-passing run + mutation sanity recorded in 07-02-SUMMARY. |
| 4 | Per-route screenshot diff produced for review; manual walks signed off | ✓ VERIFIED (harness + operator gate) | Harness present: `screenshot-diff.mjs` (ESM), `run-screenshot-diff.sh`, `screenshot-capture.spec.js`, `cypress.screenshot.config.js`. Selftest VERIFIED by me (`screenshot-diff.mjs --selftest` = `OK (8 checks)` in `yarn test:unit`). Harness ran producing the 27-route diff report (per-route numbers + review flags recorded in 07-07-SUMMARY and surfaced to operator in ROADMAP Phase 7 notes / 07-08-SUMMARY; report PNGs are gitignored by design). Visual REVIEW + manual walks (OAuth, reset, laptop-sleep expiry, impersonation) are operator gates, signed off 2026-12-13 per the resume signal — not re-adjudicated here. |

**Score:** 4/4 criteria verified (0 present-behavior-unverified)

### Commands Run (this verification)

| Command | Result |
|---------|--------|
| `node vue/scripts/check-vue2-constructs.cjs` (from `vue/`) | `OK: 0 Vue 2 construct(s), enforcing` |
| `node vue/scripts/check-vue2-freeze.cjs` | `OK: 6 in-scope commit(s) since vue2-frozen, all trailered` |
| `node vue/next/tests/unit/pins.cjs` | `pins OK: 15 checks, 31 pinned` (incl. P7 pixelmatch/pngjs) |
| `cd vue/next && yarn test:unit` | 18 files / 289 tests passed; dist-contract selftest (10 cases), drift-guard 13/13 byte-identical, screenshot-diff selftest (8 checks), csp selftests all green |
| `cd vue/next && NODE_ENV=production yarn build` | green (Vite 8, ~10.8s) |
| `cd vue/next && yarn test:perf` | `All performance budgets passed.` (exit 0) |
| `cd vue/next && bash scripts/run-oracle.sh --spec contrast.spec.js` | 7 passing, 0 failing, 0 pending (48s), no `[Vue warn]`, no CSP violation |
| `git cat-file -t` on 10 claimed commits | all present, subjects match SUMMARY claims |

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `vue/next/scripts/run-parity.sh` | both-apps driver + gate | ✓ VERIFIED | Executable; 3 legs wired (run-oracle.sh, start-server-and-test vue-cli, check-vue2-constructs.cjs) |
| `vue/next/PARITY.md` | 18-spec manifest + result | ✓ VERIFIED | 18 shared specs listed; matches `vue/cypress/integration/*.spec.js` (18) exactly |
| `vue/next/cypress/integration/rollbar-redaction.spec.js` | scrubbed payload-shape assertions | ✓ VERIFIED | SHAPE helpers, no Bearer/length leak, url param survival |
| `vue/next/package.json` + `yarn.lock` + `tests/unit/pins.cjs` | pixelmatch@8.0.0 + pngjs@7.0.0 exact devDeps, P7 enforced | ✓ VERIFIED | Both under devDependencies (not dependencies); pins.cjs green |
| `vue/next/cypress/integration/csp-smoke.spec.js` + harness | 5-scene smoke under prod CSP, __vue_app__ | ✓ VERIFIED | serve-dist-csp.mjs, run-csp-smoke.sh, cypress.csp-smoke.config.js all present and substantive |
| `vue/next/tests/contract/dist-contract.cjs` | entry-origin (same-origin) assertion | ✓ VERIFIED | `isSameOriginUrl` + `--selftest` (10 cases) green in test:unit |
| `vue/next/cypress/integration/contrast.spec.js` | computed-style contrast, no KNOWN_DEFECTS | ✓ VERIFIED | 7/7 green; KNOWN_DEFECTS/STRIPE_SHADOW/BADGE_TEXT removed |
| `vue/next/src/styles/_overrides.scss` | striped-flagged-row AA fix | ✓ VERIFIED | `--bs-table-bg-type: transparent` on flagged striped cells |
| `vue/next/perf-budget.json` + `scripts/perf-regression-spotter.cjs` | re-baselined Vite budget | ✓ VERIFIED | test:perf passes against fresh build |
| `vue/next/scripts/screenshot-diff.mjs` + capture spec + driver | ESM diff harness over 27 routes | ✓ VERIFIED | selftest 8 checks green; 27-route run recorded in 07-07-SUMMARY |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|----|--------|---------|
| `run-parity.sh` | `run-oracle.sh` + `check-vue2-constructs.cjs` | bash invocation of both legs + gate | ✓ WIRED | Vue 3 leg confirmed functional by me (contrast via run-oracle.sh) |
| `csp-smoke.spec.js` | served dist CSP header | `serve-dist-csp.mjs` + `cypress.csp-smoke.config.js` array allow-list | ✓ WIRED | header assertions + drainCspViolations in e2e.js |
| `contrast.spec.js` | `_overrides.scss` fix | rendered History table computed style | ✓ WIRED | fix present; spec passes with no defect-tracking |
| `perf-regression-spotter.cjs` | `dist/` + `perf-budget.json` | `yarn test:perf` reads built dist | ✓ WIRED | passes against fresh build |
| `yarn test:unit` | dist-contract / drift-guard / screenshot-diff selftests | npm script chain | ✓ WIRED | all selftests present in the script chain and green |

### Requirements Coverage

| Requirement | Description | Status | Evidence |
|-------------|-------------|--------|----------|
| TEST-03 | Same specs green on both apps, warn gate + construct gate enforced over Vue 3 | ✓ SATISFIED | Criterion 1; construct gate clean, freeze intact, parity harness + manifest; authoritative CI run operator-deferred/signed-off |
| SEC-01 | Vue 3 dist safe under exact prod CSP (runtime-only, no unsafe-eval, no new origins) | ✓ SATISFIED | Criterion 2; csp-smoke harness + dist-contract entry-origin assertion (selftest green) |
| CUT-01 | Parity proven by oracle before flip (redaction, contrast, perf, screenshot diff) | ✓ SATISFIED | Criteria 3 & 4; contrast + perf verified by me, dist-contract green, screenshot harness ran |

### Anti-Patterns Found

None blocking. No debt markers (`TBD`/`FIXME`/`XXX`) introduced in phase-modified files were observed. The two contrast defects found in 07-05 (F1/F2) were resolved in 07-05-FIX (F1 theme fix landed; F2 accepted parity-faithful by operator 2026-12-13) — `KNOWN_DEFECTS` is now empty and the spec runs as permanent AA guards. 07-06 records a non-blocking follow-up (lazy-load chart.js out of the entry chunk) as an accounted-for budgeted item, not a defect.

### Deferred / Operator-Owned Items (recorded, not gaps)

These are operator-gated and explicitly out of this phase's local-build scope per the ROADMAP decisions; the operator signed off 2026-12-13:
- Authoritative `oracle_vue_next` CI run (requires `thinx-staging` push = production deploy) and the parent `.circleci/config.yml` wiring of the new browser smokes / contrast spec / perf spotter.
- Manual walks on the canary cookie (OAuth, password reset, laptop-sleep expiry, impersonation).
- Screenshot-diff visual REVIEW (flags: transformer-editor 32.5%, rsakeys 9.7%, modal-rsakey-rename 7.0%, dashboard 6.7%).
- The "looks done but isn't" checklist.

### Human Verification Required

None outstanding. The operator sign-offs that criterion 4 and the authoritative CI run depend on were completed per the 2026-12-13 resume signal supplied in the verification context.

### Gaps Summary

No gaps. All four ROADMAP success criteria are achieved: criteria 1–3 are locally built and verified by the artifacts (construct gate clean, freeze intact, contrast 7/7 green with the AA fix and no KNOWN_DEFECTS, perf budget passing against a fresh build, dist-contract and all unit/selftest suites green, 289/289 vitest tests, 15/31 pins); criterion 4's screenshot-diff harness exists, its selftest passes, and it ran producing the per-route diff report that the operator reviewed. The only items not executed locally — the production-deploy CI run, live manual walks, and the visual review itself — are operator-owned, recorded, and signed off, which is the defined PASS condition for this phase.

---

_Verified: 2026-12-13_
_Verifier: Claude (gsd-verifier)_
