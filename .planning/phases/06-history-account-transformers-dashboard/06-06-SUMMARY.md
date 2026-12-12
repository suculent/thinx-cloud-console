---
phase: 06-history-account-transformers-dashboard
plan: 06
subsystem: infra
tags: [codemirror6, pins, vite-dedupe, supply-chain, yarn-lock]

requires:
  - phase: 05-fleet-management-views
    provides: "05-03 dependency-plan pattern: exact pins, --ignore-scripts, pins.cjs block folded into PINNED"
provides:
  - "@codemirror/state 6.7.6, view 6.44.3, commands 6.11.2, language 6.13.1, lang-javascript 6.2.5 as exact runtime dependencies, installed with --ignore-scripts"
  - "vite.config.js resolve.dedupe ['@codemirror/state', '@codemirror/view']"
  - "pins.cjs P6 block folded into PINNED, plus a single-copy yarn.lock assertion for @codemirror/state and @codemirror/view"
affects: [06-07]

actuals:
  tokens: 3500
  tasks: 2
  commits: 1
plan_head_before: 64b49129dadbd7be71f2da81ae21a60d6046b307
plan_head_after: f0f291e769b66723582b619d8d89182244b07950

tech-stack:
  added: ["@codemirror/state@6.7.6", "@codemirror/view@6.44.3", "@codemirror/commands@6.11.2", "@codemirror/language@6.13.1", "@codemirror/lang-javascript@6.2.5"]
  patterns:
    - "Lockfile single-copy guard: count distinct versions across all yarn.lock blocks whose header names the package"

key-files:
  created: []
  modified:
    - vue/next/package.json
    - vue/next/yarn.lock
    - vue/next/vite.config.js
    - vue/next/tests/unit/pins.cjs

key-decisions:
  - "Task 1 (blocking-human legitimacy checkpoint, T-06-SC) was approved by the operator on 2026-12-12 before execution; it produced no commit. The plan's automated check was still re-run: all five pins resolve on the registry and none declares scripts.postinstall."
  - "No resolutions entry was needed: yarn resolved @codemirror/state and @codemirror/view to a single block each on the first install (caret ranges ^6.0.0/^6.7.0 and ^6.17.0..^6.42.0 all collapse onto the exact pins)."
  - "CM6 packages sit under dependencies (runtime editor), not devDependencies; the P6 check asserts this."

patterns-established:
  - "Dedupe is enforced twice: resolve.dedupe for the bundle and the pins.cjs lockfile check, because a split copy only fails at editor mount."

requirements-completed: []
status: complete
---

# Phase 6 Plan 06: CodeMirror 6 dependency checkpoint Summary

**Five CodeMirror 6 packages exact-pinned and installed with --ignore-scripts, `resolve.dedupe` added to vite.config.js, and a pins.cjs P6 block with a single-copy lockfile guard for @codemirror/state and @codemirror/view.**

## Performance

- Tasks: 2 (1 pre-approved checkpoint, 1 auto)
- Task commit: `f0f291e` (feat(06-06))
- Files modified: 4 (package.json, yarn.lock, vite.config.js, tests/unit/pins.cjs)

## Accomplishments

- Installed exactly `@codemirror/state@6.7.6`, `@codemirror/view@6.44.3`, `@codemirror/commands@6.11.2`, `@codemirror/language@6.13.1` and `@codemirror/lang-javascript@6.2.5` with `yarn add --exact --ignore-scripts --ignore-engines`. Each is one exact line under `dependencies`. vue/next's own manifest gained no prepare/postinstall script.
- Transitives added to yarn.lock by the same publishes: @codemirror/autocomplete 6.20.4, @codemirror/lint 6.9.8, @codemirror/streamparser 6.0.0, @lezer/common 1.5.7, @lezer/highlight 1.2.5, @lezer/javascript 1.5.8, @lezer/lr 1.4.13, @marijn/find-cluster-break 1.0.4, crelt 1.0.7, style-mod 4.1.5, w3c-keyname 2.2.8.
- vite.config.js: `resolve` now carries both the existing `@` alias and `dedupe: ['@codemirror/state', '@codemirror/view']`.
- pins.cjs: new `P6` group folded into `PINNED` (22 -> 27 pins; the "twenty-two" prose is now "twenty-seven"), a check that the five are declared exactly and sit under `dependencies`, and a single-copy check. No existing P1..P5, moment-absent, no-prepare/postinstall or other assertion was weakened.

## Verification (actual installed versions confirmed in yarn.lock)

- `yarn install --frozen-lockfile --ignore-scripts --ignore-engines`: clean, "Already up-to-date".
- `node tests/unit/pins.cjs`: `pins OK: 14 checks, 27 pinned`, including the P6 and single-copy checks.
- `node tests/unit/vite-config.mjs`: `vite-config OK` (the resolved config accepts the dedupe shape; the gate itself needed no change).
- `yarn build` (production Vite build): green, 9.55s.
- `vitest run`: 16 files, 242 tests passed.
- moment: absent from package.json and yarn.lock (pins.cjs check green, `grep -c` 0).
- Mutation sanity (run on a copy of pins.cjs, package.json and yarn.lock in the scratchpad; the repo lockfile was not touched): appending a second block `"@codemirror/state@^6.1.0"` at version `6.5.0` made the single-copy check fail with `@codemirror/state must resolve to the single version 6.7.6, found ["6.7.6","6.5.0"]` and exit 1. The unmutated lockfile passes.

## Task Commits

1. **Task 1: CM6 legitimacy checkpoint (T-06-SC)** - no commit (operator-approved gate; automated registry/postinstall check re-run and passed).
2. **Task 2: install five CM6 pins + resolve.dedupe + pins.cjs P6** - `f0f291e` (feat)

The SUMMARY commit follows and is not counted in `commits:` above (measured from the plan ledger at write time).

## Deviations from Plan

None - plan executed as written. The conditional `resolutions` fallback was not triggered because yarn already resolved state and view to one version each.

One process note: the first commit attempt was rejected by the commitlint hook (body line over 100 characters). The message was shortened and committed with hooks; `--no-verify` was not used.

## Known Stubs

None.

## Threat Flags

None - no new network, auth or file-access surface; only the registry-to-build boundary already covered by T-06-SC and the module-graph boundary covered by T-06-10.

## Next Phase Readiness

06-07 can import `@codemirror/state`, `view`, `commands`, `language` and `lang-javascript` knowing one physical copy of state and view is guaranteed in both the lockfile and the bundle. A split-copy regression would show at editor mount; the 06-07 editor spec is the runtime catch.

## Self-Check: PASSED

- vue/next/package.json, yarn.lock, vite.config.js, tests/unit/pins.cjs: FOUND (modified)
- Commit f0f291e: FOUND on HEAD
