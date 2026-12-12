---
phase: 06-history-account-transformers-dashboard
plan: 09
subsystem: infra
tags: [chartjs, vue-chartjs, pins, supply-chain, yarn-lock]

requires:
  - phase: 06-history-account-transformers-dashboard
    provides: "06-06 pins.cjs P6 group (CodeMirror 6) that this plan extends"
provides:
  - "chart.js 4.6.3 and vue-chartjs 5.3.7 as exact runtime dependencies, installed with --ignore-scripts"
  - "pins.cjs P6 group extended to 7 names (29 pins total), chart pair enforced under dependencies"
affects: [06-10]

actuals:
  tokens: 2500
  tasks: 2
  commits: 1
plan_head_before: 54908a62284f86ebfe7ffe6e458d84e211637387
plan_head_after: a38d8fbcacc7e781d52affdb361e49188b7ce380

tech-stack:
  added: ["chart.js@4.6.3", "vue-chartjs@5.3.7", "@kurkle/color@0.6.6 (transitive)"]
  patterns:
    - "Dependency-plan pattern from 05-03 / 06-06: exact pin, --ignore-scripts, pins.cjs group folded into PINNED"

key-files:
  created: []
  modified:
    - vue/next/package.json
    - vue/next/yarn.lock
    - vue/next/tests/unit/pins.cjs

key-decisions:
  - "Task 1 (blocking-human legitimacy checkpoint, T-06-SC) was approved by the operator on 2026-12-12 before execution; it produced no commit. The plan's automated registry check was still re-run: both pins resolve and neither declares scripts.postinstall."
  - "chart.js and vue-chartjs sit under dependencies (runtime charts); the extended P6 check asserts this for all seven names."
  - "No Chart.register(...) set or vue-chartjs wiring here (D-06): that lands in the 06-10 Dashboard plan."

patterns-established:
  - "The P6 group is one gate for every Phase-6 runtime dependency; later dependency plans extend it rather than adding a new block."

requirements-completed: []
status: complete
---

# Phase 6 Plan 09: chart.js + vue-chartjs dependency checkpoint Summary

**chart.js 4.6.3 and vue-chartjs 5.3.7 exact-pinned under dependencies and installed with --ignore-scripts, with the pins.cjs P6 group extended to enforce them (29 pins).**

## Performance

- Tasks: 2 (1 pre-approved checkpoint, 1 auto)
- Task commit: `a38d8fb` (feat(06-09))
- Files modified: 3 (package.json, yarn.lock, tests/unit/pins.cjs)

## Accomplishments

- Installed exactly `chart.js@4.6.3` and `vue-chartjs@5.3.7` with `yarn add --exact --ignore-scripts --ignore-engines`. Each is one exact line under `dependencies`. vue/next's own manifest gained no prepare/postinstall script.
- yarn.lock gained three blocks: `chart.js@4.6.3`, `vue-chartjs@5.3.7` and the one transitive `@kurkle/color@0.6.6` (resolved from `^0.6.6`). The lockfile diff touches nothing else.
- pins.cjs: chart.js and vue-chartjs added to the existing `P6` group (27 -> 29 pins). The header comment, the P6 check label ("the seven Phase-6 names ...") and the lockfile-resolution label ("twenty-nine") were updated. The P6 check still asserts every name sits under `dependencies`. No P1..P5, CM6, single-copy, moment-absent or no-prepare/postinstall assertion was weakened.

## Verification (actual installed versions confirmed in yarn.lock)

- `npm view` for both pins: resolve, no `scripts.postinstall`.
- `yarn install --frozen-lockfile --ignore-scripts --ignore-engines`: clean, "Already up-to-date".
- `node tests/unit/pins.cjs`: `pins OK: 14 checks, 29 pinned`, including the extended P6 check and the CM6 single-copy check.
- `yarn build` (production Vite build): green, Done in 12.31s.
- `vitest run`: 16 files, 242 tests passed (unchanged from 06-06).
- moment: absent from package.json and yarn.lock (pins.cjs check green, `grep -c '^"\?moment@' yarn.lock` is 0).
- Mutation sanity (run on a scratchpad copy of pins.cjs, package.json and yarn.lock; the repo files were not touched). Each mutation exits 1 with the extended P6 check failing:
  - `"chart.js": "^4.6.3"`: fails the exact-spec check (non-exact spec).
  - `"vue-chartjs": "5.3.6"`: fails with `vue-chartjs: expected 5.3.7, found 5.3.6`.
  - chart.js moved to `devDependencies`: fails with `chart.js must be under dependencies, not devDependencies`.

## Task Commits

1. **Task 1: chart legitimacy checkpoint (T-06-SC)** - no commit (operator-approved gate; automated registry/postinstall check re-run and passed).
2. **Task 2: install two chart pins + extend pins.cjs P6** - `a38d8fb` (feat)

The SUMMARY commit follows and is not counted in `commits:` above (measured from the plan ledger at write time).

## Deviations from Plan

None - plan executed as written.

## Known Stubs

None.

## Threat Flags

None - only the registry-to-build boundary already covered by T-06-SC.

## Next Phase Readiness

06-10 can import `chart.js` and `vue-chartjs` and must register the explicit chart.js component set itself (D-06, no `chart.js/auto`). Note `@popperjs/core` and `@babel/core` peer warnings seen during install pre-exist and are unrelated to this plan.

## Self-Check: PASSED

- vue/next/package.json, yarn.lock, tests/unit/pins.cjs: FOUND (modified)
- Commit a38d8fb: FOUND on HEAD
