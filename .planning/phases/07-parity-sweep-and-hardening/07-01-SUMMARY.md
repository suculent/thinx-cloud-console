---
phase: 07-parity-sweep-and-hardening
plan: 01
subsystem: testing
tags: [cypress, parity, vue2-vs-vue3, oracle, construct-gate]
requires:
  - phase: 06
    provides: all pages ported to Vue 3 (vue/next); shared Cypress oracle + fail-on-[Vue warn] hook
provides:
  - vue/next/scripts/run-parity.sh - one driver running the unmodified shared specs on BOTH apps, then the construct gate
  - vue/next/PARITY.md - the 18-spec parity-set manifest, exclusions, and the recorded both-apps result
  - corrected Cypress 16 / @cypress/grep 7 grep comment in run-oracle.sh
affects: [07-08 operator checkpoint (real oracle_vue_next CI run)]
tech-stack:
  added: []
  patterns:
    - "Dual-run: Vue 3 leg = run-oracle.sh (Vite); Vue 2 leg = start-server-and-test + vue-cli with node_modules/.bin on PATH"
key-files:
  created:
    - vue/next/scripts/run-parity.sh
    - vue/next/PARITY.md
  modified:
    - vue/next/scripts/run-oracle.sh
key-decisions:
  - "Vue 2 leg invokes start-server-and-test directly (the expansion of `yarn test`) so --spec can narrow it; PATH gets vue/node_modules/.bin because the command runs under /bin/sh, not yarn"
  - "run-parity.sh runs every leg and summarises, instead of failing fast, so one run yields the full both-apps table"
  - "The log-level [Vue warn] check excludes _gate-selftest's passing-test titles (they name the hook on purpose); the frozen hook remains the real enforcement"
patterns-established:
  - "Single-spec discriminator: run-parity.sh --spec <shared-spec> exercises both legs + gate in about a minute"
requirements-completed: []
status: complete
commits: 2
plan_head_before: 0cfdd0b41978cbd404c384559d1bc70745fd15ae
plan_head_after: 6f92d6343e78f57ba2c1d6fb860af2218913b123
actuals:
  tokens: 9000
  tasks: 2
  commits: 2
completed: 2026-12-13
---

# Phase 7 Plan 01: Both-apps parity oracle (TEST-03) Summary

**One driver, `run-parity.sh`, runs the same unmodified 18 shared Cypress specs on Vue 3 (Vite) and the frozen Vue 2 app (vue-cli), then the construct gate. Locally all 18 specs are green on both apps (105 tests each, 95 passing, 10 environment-gated pending, 0 failing) with zero `[Vue warn]`.**

## Performance

- **Tasks:** 2/2 complete (tracer + auto)
- **Commits:** 3f87615 (task 1), 6f92d63 (task 2); SUMMARY commit follows
- **Full both-apps run:** Vue 3 leg 4m53s, Vue 2 leg 2m36s

## Accomplishments

- **Tracer (Task 1):** `devices.spec.js` green on BOTH apps from the identical file: Vue 3 12/12 via `run-oracle.sh`, Vue 2 12/12 via vue-cli + `cypress run`. Zero `[Vue warn]`.
- **Driver (Task 2):** `run-parity.sh` with `--spec` (one or more shared specs) and `--skip-gate`. It checks the port is free before each leg, writes per-leg logs under `${PARITY_LOG_DIR:-$TMPDIR/thinx-parity}`, echoes the per-spec result tables, and exits non-zero if any leg or the gate failed.
- **Manifest:** `vue/next/PARITY.md` lists the 18-spec set (device-map included because Vue 3 renders the amCharts4 `DeviceMap`), the Vue-3-only exclusions (23 specs under `vue/next/cypress/integration/` plus `contract/`), and the recorded result.
- **Comment fix:** `run-oracle.sh` header now shows `--expose grep='sign in'`. Verified working (`--expose grep='DEVI-07'` gave 1 passing, 11 pending). Only comment lines changed; the executable body is byte-identical.

## plan_checker_gate: machine-executed both-legs verify

The keystone proof was invoked, not existence-checked:

| Invocation | Vue 3 leg | Vue 2 leg | Gate | [Vue warn] |
|------------|-----------|-----------|------|------------|
| `run-parity.sh --spec login.spec.js` | PASS (2 pass, 6 pending) | PASS (2 pass, 6 pending) | PASS | 0 / 0 |
| `run-parity.sh --spec devices.spec.js` | PASS 12/12 | PASS 12/12 | PASS | 0 / 0 |
| `run-parity.sh --spec _gate-selftest.spec.js` (final script) | PASS 4/4 | PASS 4/4 | PASS | 0 / 0 |
| `run-parity.sh` (FULL set) | PASS 18/18 specs | PASS 18/18 specs | PASS | 0 / 0 (see deviation 2) |

## Full both-apps result (local verification of ROADMAP criterion 1)

Cypress 16.3.0, 2026-12-13. Nothing deferred: all 18 shared specs ran to completion on both legs.

| Spec | Tests | Pass | Pending | Vue 3 | Vue 2 |
|------|------:|-----:|--------:|:-----:|:-----:|
| _gate-selftest | 4 | 4 | 0 | green | green |
| admin | 4 | 0 | 4 | green | green |
| auth-extras | 4 | 4 | 0 | green | green |
| build-log-search | 3 | 3 | 0 | green | green |
| dashboard | 8 | 8 | 0 | green | green |
| deep-link | 8 | 8 | 0 | green | green |
| device-detail | 14 | 14 | 0 | green | green |
| device-map | 4 | 4 | 0 | green | green |
| devices | 12 | 12 | 0 | green | green |
| enviros | 3 | 3 | 0 | green | green |
| history | 15 | 15 | 0 | green | green |
| login | 8 | 2 | 6 | green | green |
| oauth-return | 1 | 1 | 0 | green | green |
| profile | 7 | 7 | 0 | green | green |
| repositories | 2 | 2 | 0 | green | green |
| rsakeys | 3 | 3 | 0 | green | green |
| support-smoke | 3 | 3 | 0 | green | green |
| transformers | 2 | 2 | 0 | green | green |
| **Total** | **105** | **95** | **10** | 18/18 | 18/18 |

Pending (10) = `admin` (4, needs `ADMIN_USER`/`ADMIN_PASS`) + `login` (6, live-login cases, need `LIVE_LOGIN` + creds). The counts are identical on both apps, so both legs ran the same assertions. These are skipped by the specs themselves, not by this plan; they only run against a real backend with credentials.

Construct gate: `OK: 0 Vue 2 construct(s), enforcing`. CSP violations: the Vue 3 support file's `securitypolicyviolation` hook is active on the Vue 3 leg and none fired (the full run is green).

## Deviations from Plan

**1. [Rule 3 - Blocking] Vue 2 leg could not find `cypress` outside yarn.**
- **Found during:** Task 1. The plan's literal command used `npx start-server-and-test ...`; run directly, `start-server-and-test` executes its command under `/bin/sh`, which lacks `vue/node_modules/.bin`, giving `cypress: command not found` (exit 127).
- **Fix:** put `vue/node_modules/.bin` on PATH for the leg (what `yarn test` does implicitly). Applied in `run-parity.sh`. No file under `vue/` was touched.

**2. [Rule 1 - Bug] False-positive in my own `[Vue warn]` log check.** The first full run ended `PARITY: FAIL` (vue3=4, vue2=4) although both legs and the gate passed. All 8 hits were `_gate-selftest.spec.js` passing-test titles, which name `[Vue warn]` on purpose. Fixed `count_warns` to exclude those title lines (`Gate self-test` / check-mark lines); re-verified: counts are 0 and 0, and `--spec _gate-selftest.spec.js` now ends `PARITY: PASS`. The full set was not re-run end to end after this log-check-only edit; the per-spec results above come from the full run, and the edited script was re-run on the selftest spec and on the grep logic over the full-run logs (0 and 0).

No other deviations. `vue/` outside `vue/next/` was not edited (`check-vue2-freeze.cjs` OK).

## Deferred Operator Step (for 07-08)

The authoritative `oracle_vue_next` CI run needs a `thinx-staging` push, which IS the production deploy (D-05). NOT done: nothing pushed, parent `.circleci/config.yml` not edited. 07-08 must enumerate it: add a both-apps step to the CI oracle job, then push at the end-of-phase operator checkpoint.

## Known Stubs

None.

## Threat Flags

None. The plan adds a local test driver only: no new network endpoints, auth paths or schema.

## Notes

- `cypress/screenshots` under `vue/` and `vue/next/` are empty (cleaned/gitignored). `.planning/state.json` and `last_session.md` were left untouched. ROADMAP.md and REQUIREMENTS.md were not touched, and `requirements.mark-complete` was not run; `requirements-completed` is empty by instruction.
- Cold-Vite optimizer reload (RESEARCH Pitfall 3) did not occur in any of the four runs.

## Self-Check: PASSED

- vue/next/scripts/run-parity.sh: FOUND (executable)
- vue/next/PARITY.md: FOUND
- 3f87615: FOUND; 6f92d63: FOUND
