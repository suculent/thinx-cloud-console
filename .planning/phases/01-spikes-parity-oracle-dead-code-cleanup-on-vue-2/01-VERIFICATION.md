---
phase: 01-spikes-parity-oracle-dead-code-cleanup-on-vue-2
verified: 2026-12-11T00:00:00Z
status: passed
score: 9/9 must-haves verified
covered_files:
  - ".husky/pre-push"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-01-PLAN.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-01-SUMMARY.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-02-PLAN.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-02-SUMMARY.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-03-PLAN.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-03-SUMMARY.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-04-PLAN.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-04-SUMMARY.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-05-PLAN.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-05-SUMMARY.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-06-PLAN.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-06-SUMMARY.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-07-PLAN.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-07-SUMMARY.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-08-PLAN.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-08-SUMMARY.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-09-PLAN.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-09-SUMMARY.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-10-PLAN.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-10-SUMMARY.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-11-PLAN.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-11-SUMMARY.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-12-PLAN.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-12-SUMMARY.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-13-PLAN.md"
  - ".planning/phases/01-spikes-parity-oracle-dead-code-cleanup-on-vue-2/01-13-SUMMARY.md"
  - "README.md"
  - "dev/Dockerfile"
  - "docs/superpowers/specs/2026-11-20-vue3-migration-design.md"
  - "vue-dev/Dockerfile"
  - "vue/FREEZE.md"
  - "vue/cypress.config.js"
  - "vue/cypress/integration/_gate-selftest.spec.js"
  - "vue/cypress/integration/admin.spec.js"
  - "vue/cypress/integration/auth-extras.spec.js"
  - "vue/cypress/integration/build-log-search.spec.js"
  - "vue/cypress/integration/dashboard.spec.js"
  - "vue/cypress/integration/deep-link.spec.js"
  - "vue/cypress/integration/device-detail.spec.js"
  - "vue/cypress/integration/device-map.spec.js"
  - "vue/cypress/integration/devices.spec.js"
  - "vue/cypress/integration/enviros.spec.js"
  - "vue/cypress/integration/history.spec.js"
  - "vue/cypress/integration/login.spec.js"
  - "vue/cypress/integration/profile.spec.js"
  - "vue/cypress/integration/repositories.spec.js"
  - "vue/cypress/integration/rsakeys.spec.js"
  - "vue/cypress/integration/transformers.spec.js"
  - "vue/cypress/support/commands.js"
  - "vue/cypress/support/credentials.js"
  - "vue/cypress/support/e2e.js"
  - "vue/cypress/support/vue-warn-assert.js"
  - "vue/cypress/support/vue-warn.js"
  - "vue/package.json"
  - "vue/scripts/check-bundle-symbols.cjs"
  - "vue/scripts/check-vue2-constructs.cjs"
  - "vue/scripts/check-vue2-freeze.cjs"
  - "vue/scripts/ci-image-run.sh"
  - "vue/scripts/fixtures/vue2-constructs-seed.vue"
  - "vue/src/components/BuildLogDialog/BuildLogDialog.vue"
  - "vue/src/components/Header/Header.vue"
  - "vue/src/main.js"
  - "vue/src/pages/AdminUsers/AdminUsers.vue"
  - "vue/src/pages/Apikeys/Apikeys.vue"
  - "vue/src/pages/Channels/Channels.vue"
  - "vue/src/pages/Devices/DeviceDetail.vue"
  - "vue/src/pages/Devices/Devices.vue"
  - "vue/src/pages/Enviros/Enviros.vue"
  - "vue/src/pages/History/History.vue"
  - "vue/src/pages/Login/Login.vue"
  - "vue/src/pages/Profile/Profile.vue"
  - "vue/src/pages/Repositories/Repositories.vue"
  - "vue/src/pages/Rsakeys/Rsakeys.vue"
  - "vue/src/pages/Transformers/TransformerEditor.vue"
  - "vue/src/pages/Visits/Visits.vue"
  - "vue/src/utils/confirmDialog.js"
  - "vue/src/utils/confirmLeave.js"
  - "vue/tests/security/README.md"
  - "vue/tests/security/csp-browser.cjs"
  - "vue/tests/unit/audit-gaps-v118.cjs"
  - "vue/tests/unit/build-log-search.cjs"
  - "vue/tests/unit/close-out-v118.cjs"
  - "vue/tests/unit/confirm-dialog-dep.cjs"
  - "vue/tests/unit/dead-code-guard.cjs"
  - "vue/tests/unit/deploy-key-actions.cjs"
  - "vue/tests/unit/device-list-parity.cjs"
  - "vue/tests/unit/device-settings.cjs"
  - "vue/tests/unit/filter-removal.cjs"
  - "vue/tests/unit/milestone-v116.cjs"
  - "vue/tests/unit/transformers-enviros.cjs"
  - "vue/yarn.lock"
covered_digest: "v4:sha256:111af81fa78ad91a0dbedf54d12e59375a92b84e42d6b4962c3062ad404017ea"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: human_needed
  previous_score: 9/9
  gaps_closed:
    - "Device map renders on live Dashboard + Device Detail (human check): operator recorded PASS in 01-UAT.md (status complete, 1/1 passed, 2026-12-03)"
  gaps_remaining: []
  regressions: []
---

# Phase 1: Spikes, Parity Oracle & Dead-Code Cleanup (on Vue 2) Verification Report

**Phase Goal:** The riskiest unknowns are resolved with evidence, the Vue 2 app is a clean, tagged, security-only baseline, and the parity oracle (Cypress 16 on `data-cy` selectors) runs against Vue 2 before any Vue 3 code exists.
**Verified:** 2026-12-11
**Status:** passed
**Re-verification:** Yes — fingerprint refresh after post-phase edits to the frozen Vue 2 tree (#589 esp-idf platform quick task, Devices Log/View relabel, v1.18 close-out test updates). No Phase 1 regression found.

## Re-verification Summary

The prior report went stale because six covered files changed after it was written: `vue/scripts/check-vue2-constructs.cjs`, `vue/scripts/fixtures/vue2-constructs-seed.vue`, `vue/src/pages/Devices/Devices.vue`, `vue/tests/security/README.md`, `vue/tests/unit/close-out-v118.cjs`, `vue/tests/unit/device-list-parity.cjs`. Each was traced to a later commit, and each commit is trailered `Vue2-Freeze:` as the freeze policy requires:

| Commit | Change | Freeze trailer |
|--------|--------|----------------|
| `7b2c2be` | Devices row actions relabelled Log/View (data-cy hooks unchanged); `device-list-parity.cjs` updated | parity-fix |
| `c9aacb6` | Vue 2 unit tests updated for `esp-idf` platform (#589) | parity-fix |
| `990882a` | `esp-idf` platform added to `platforms.js` / `_platforms.scss` (#589) | parity-fix |
| `5cab2df` | Construct gate narrowed so `@dismissed` is flagged only on `b-alert`/`b-modal` tags (Phase 3 wrapper components may emit it); seed fixture + selftest extended | parity-fix |
| `31dfb27` | Dual-dist Dockerfile / cookie `map` in `default.conf` (Phase 2 delivery skeleton) | parity-fix |
| `3e14242` | nginx 1.31.9 to 1.31.10 CVE bump | security |

None of these touch the artifacts Phase 1 truths depend on in a way that weakens them. The one substantive change to a Phase 1 deliverable is the construct gate (`5cab2df`); its selftest grew from 20 to 26 checks and still fails on the seeded fixture (strict run on the fixture exits 2).

## Goal Achievement

The phase goal has three clauses; all three still hold in the current tree:

1. **Riskiest unknowns resolved with evidence** — `01-SPIKES.md` carries evidence-backed GO verdicts for SPIKE-01 to SPIKE-05 plus the amCharts-under-Vite addendum, each dated (sections present at lines 7, 181, 235, 272, 343, 429). No spike code lives in the repo.
2. **Clean, tagged, security-only Vue 2 baseline** — dead files and dependencies gone (re-run `dead-code-guard.cjs`: all ok), filters converted (re-run `filter-removal.cjs`: all ok), annotated `vue2-baseline` (ff1c41c) and `vue2-frozen` (e934084) tags both type `tag`, and the freeze guard passes strict and non-strict over the current drift.
3. **Parity oracle on Vue 2** — Cypress pinned at 16.3.0 (`vue/package.json:74`), `cypress.config.js` has `testIsolation: true`, specs select through `data-cy`, and the warn / construct gates are wired with selftests.

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | SPIKE-01..04 each have an evidence-backed go/no-go verdict; pins fed forward | ✓ VERIFIED | `01-SPIKES.md` verdict sections: SPIKE-01 GO (bootstrap-vue-next 1.2.4, 11/11 Cypress, 0 `[Vue warn]`), SPIKE-02 GO (rollbar 4.2.1, redaction + negative control), SPIKE-03 GO (pinia 4.1.0 + explicit devtools-api 8.2.1), SPIKE-04 GO (ESM-only, plugin-legacy rejected). Later phases (2, 3) built on these pins and consumed them without reopening. |
| 2 | Operator signed off on deletes; CSP hosts confirmed; dead code gone; Visits + CheckinsTimeline remain; app builds & tests pass | ✓ VERIFIED | SPIKE-05 "Operator decision" section present; `dead-code-guard.cjs` re-run green (9 files gone, 4 deps gone from package.json and yarn.lock, amCharts + d3-color pin kept, Visits/timeline/DeviceMap/deviceGeo live). |
| 3 | No `{{ x \| filter }}` in `vue/src`; baseline tag exists pre-migration; `vue/` review-gated security-only | ✓ VERIFIED | `filter-removal.cjs` green (compiled render has no `_f` call, no `filters:` option, method text-equivalence); `vue2-baseline` is an annotated tag on ff1c41c; `.husky/pre-push` + `FREEZE.md` + guard in place. |
| 4 | Cypress specs select via `data-cy` only; no framework-coupled selectors; identical specs can run on Vue 3 | ✓ VERIFIED | Cypress 16.3.0 pinned; `testIsolation: true` in `cypress.config.js`; grep for the plan-defined banned set (`.custom-control*`, `.nav-tabs/.nav-link/.tab-pane`, `.modal-footer/.modal-body`, `.btn-*`, `.dropdown-item`, `.b-*`, `__BV`) over `cypress/integration` and `cypress/support` returns only one code comment. Residual app-owned `#reset-email` / `.page-title` / `.widget-auth .title` in `auth-extras` / `support-smoke` are app-owned ids/classes, not framework-coupled, and outside the plan-defined banned set. |
| 5 | Fail-on-`[Vue warn]` hook + Vue-2-construct grep gate wired and demonstrably fail on seeded violations | ✓ VERIFIED | `check-vue2-constructs.cjs --selftest` 26/26; `vue-warn-assert.js --selftest` 4/4; seed fixture run exits 2; enforce mode over `next/src` reports 0 constructs; gate also invoked in `.circleci/config.yml` (lines 150 and 322). |
| 6 | CLEAN-01: 9 dead files + 4 deps removed, amCharts kept, guard chained | ✓ VERIFIED | Re-run of `dead-code-guard.cjs` (see truth 2); none of the SPIKE-05 delete-list paths exist on disk; `package.json` retains only `@amcharts/amcharts4` / `-geodata`, no apexcharts / v-calendar / animated-number; guard is chained in `test:unit`. |
| 7 | CLEAN-03: annotated `vue2-frozen` tag + strict pre-push hook + non-strict test:unit chain + FREEZE.md | ✓ VERIFIED | Both tags are type `tag`. `check-vue2-freeze.cjs --strict` exit 0: "6 in-scope commit(s) since vue2-frozen, all trailered"; `--selftest` 16/16; non-strict chained at the end of `test:unit`. Drift is no longer empty (6 trailered commits above), which is the designed behavior of the guard, not a violation. |
| 8 | CLEAN-01 production proof recorded (served-bundle symbols, not digest) | ✓ VERIFIED | `01-SPIKES.md` "CLEAN-01 production deploy proof (01-12)" retained from the prior verification (apexcharts/v-calendar absent, amcharts/worldLow/device-map present on console.thinx.cloud). Not re-fetched here; the post-phase `device-geo.cjs` guard (re-run green) independently shows DeviceMap uses bundled amCharts only. |
| 9 | Device map renders on live Dashboard + Device Detail after dead-code removal | ✓ VERIFIED | Operator human check recorded PASS in `01-UAT.md` (status complete, 1 of 1 passed, 0 issues, 2026-12-03). The previous report's only open item. |

**Score:** 9/9 truths verified (0 behavior-unverified).

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `vue/scripts/check-vue2-freeze.cjs` | Freeze guard w/ --strict + --selftest | ✓ VERIFIED | strict exit 0, selftest 16/16 |
| `vue/FREEZE.md` | Freeze policy + trailers | ✓ VERIFIED | present, listed in covered set |
| `.husky/pre-push` | Strict freeze hook at repo root | ✓ VERIFIED | present; guard `--strict` passes |
| `vue/tests/unit/dead-code-guard.cjs` | Dead-code regression guard | ✓ VERIFIED | green |
| `vue/tests/unit/filter-removal.cjs` | Filter-to-method equivalence guard | ✓ VERIFIED | green |
| `vue/src/utils/confirmDialog.js`, `confirmLeave.js` | Shared confirm helpers with data-cy hooks | ✓ VERIFIED | present, covered |
| `vue/cypress.config.js` | Cypress 16 config | ✓ VERIFIED | `testIsolation: true`, e2e block |
| `vue/scripts/check-vue2-constructs.cjs` | Construct gate + selftest | ✓ VERIFIED | selftest 26/26; fixture fails |
| `vue/cypress/support/vue-warn.js` + `vue-warn-assert.js` | fail-on-`[Vue warn]` hook + selftest | ✓ VERIFIED | selftest 4/4 |
| `01-SPIKES.md` | SPIKE-01..05 verdicts + CLEAN-01 prod proof | ✓ VERIFIED | all sections present |
| `01-BASELINE.md` | CI-image baseline + vue2-baseline target | ✓ VERIFIED | present; tag resolves to ff1c41c |

### Key Link Verification

| From | To | Via | Status |
|------|----|----|--------|
| `.husky/pre-push` | `check-vue2-freeze.cjs` | runs `--strict` | ✓ WIRED |
| `vue/package.json` test:unit | `check-vue2-freeze.cjs` (non-strict) | last step of chain | ✓ WIRED |
| `vue/package.json` test:unit | `dead-code-guard.cjs` / `filter-removal.cjs` / construct + warn selftests | chained | ✓ WIRED |
| `cypress/support/e2e.js` | `vue-warn.js` | import | ✓ WIRED (unchanged since prior verification) |
| `.circleci/config.yml` | `check-vue2-constructs.cjs` | invoked at lines 150, 322 | ✓ WIRED |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Full node-level unit suite | `yarn test:unit` (in `vue/`) | exit 0, "Done in 25.87s" | ✓ PASS |
| Freeze guard strict | `node scripts/check-vue2-freeze.cjs --strict` | exit 0, 6 commits all trailered | ✓ PASS |
| Freeze guard selftest | `--selftest` | 16 passed, 0 failed | ✓ PASS |
| Construct gate selftest | `node scripts/check-vue2-constructs.cjs --selftest` | 26 passed, 0 failed | ✓ PASS |
| Construct gate fails on seed fixture | run against `scripts/fixtures/vue2-constructs-seed.vue` | exit 2 | ✓ PASS |
| Warn-assert selftest | `node cypress/support/vue-warn-assert.js --selftest` | 4 passed, 0 failed | ✓ PASS |
| Dead-code guard / filter-removal | direct run | all ok | ✓ PASS |
| Full Cypress 16 suite on Vue 2 | CI image only (host Node is v25.1.0, CI image is Node 24) | not re-run here; last recorded 95 passing / 0 failing / 10 pending at the 01-12 deploy gate | ? SKIP (CI-only; see note) |

Note: the Cypress suite cannot be run on this host. The post-phase edits that touch Cypress-visible behavior (Devices Log/View relabel) deliberately leave the `row-log` / `row-detail` / `card-log` / `card-detail` data-cy hooks unchanged, and `device-list-parity.cjs` (run green in `test:unit`) covers the new labels. No post-phase change alters a selector the specs depend on, so no regression is expected; the suite runs in CI on every `thinx-staging` push.

### Requirements Coverage

| Requirement | Source Plan | Status | Evidence |
|-------------|-------------|--------|----------|
| CLEAN-01 | 01-05, 01-12 | ✓ SATISFIED | dead-code-guard green; amCharts kept; production symbol proof recorded; live render confirmed in 01-UAT.md |
| CLEAN-02 | 01-06 | ✓ SATISFIED | filter-removal green; no filter syntax or `filters:` blocks in `vue/src` |
| CLEAN-03 | 01-01, 01-11, 01-12 | ✓ SATISFIED | annotated `vue2-baseline` and `vue2-frozen` tags, freeze guard strict green, hook, FREEZE.md; all drift trailered |
| SPIKE-01 | 01-04 | ✓ SATISFIED | GO verdict, 11/11 Cypress |
| SPIKE-02 | 01-04 | ✓ SATISFIED | GO verdict; rollbar 4.2.1; negative control leaks |
| SPIKE-03 | 01-03 | ✓ SATISFIED | GO verdict; pinia 4.1.0 + devtools-api 8.2.1 |
| SPIKE-04 | 01-03 | ✓ SATISFIED | GO verdict; ESM-only |
| SPIKE-05 | 01-02 | ✓ SATISFIED | Operator decision recorded; keep-list names amCharts |
| TEST-01 | 01-07/08/09/10/13 | ✓ SATISFIED | Cypress 16.3.0, `testIsolation`, data-cy selectors, warn + construct gates |

All 9 declared phase requirement IDs are accounted for in REQUIREMENTS.md. Its traceability table lists all nine as Complete (CLEAN-03 now flipped, closing the earlier note). No requirement mapped to Phase 1 is orphaned.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| (none) | — | No TBD/FIXME/XXX debt markers found in the phase's guard/gate files by the earlier scan; the post-phase edits are small and carry no new markers in the reviewed diffs | ℹ️ Info | Completion is auditable |

### Info / Notable

- **`vue2-frozen` was force-moved once** to `e934084` during 01-12 (operator-authorized, before any later phase consumed it). Unchanged from the prior report; the tag is annotated and drift is measured against it.
- **Freeze drift is now non-empty** (6 in-scope commits). The prior report asserted empty drift at the time of the phase close. That was a point-in-time observation; the guard's contract is "all drift is trailered", and it passes strict.
- The previous report body said `human_needed` while its frontmatter said `passed`. That inconsistency is resolved: the one human item passed, so `passed` is now correct.

### Human Verification Required

None. The one outstanding item from the prior report (live amCharts device map render) is closed as PASS in `01-UAT.md`.

### Gaps Summary

No gaps. All 9 truths verified, all 9 requirement IDs satisfied, all node-level guards and selftests green on the current tree, and the covered-input fingerprint is regenerated from the CLI over the unchanged covered set.

---

_Verified: 2026-12-11_
_Verifier: Claude (gsd-verifier)_
