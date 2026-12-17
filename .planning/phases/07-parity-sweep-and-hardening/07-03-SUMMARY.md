---
phase: 07-parity-sweep-and-hardening
plan: 03
subsystem: tooling
tags: [supply-chain, devDependencies, pixelmatch, pngjs, pins, screenshot-diff]
requires: []
provides:
  - pixelmatch@8.0.0 and pngjs@7.0.0 exact-pinned devDependencies in vue/next
  - pins.cjs P7 group enforcing both pins
affects: [07-07]
tech-stack:
  added: [pixelmatch@8.0.0, pngjs@7.0.0]
  patterns: [exact pins, --ignore-scripts install, blocking-human legitimacy gate]
key-files:
  created: []
  modified:
    - vue/next/package.json
    - vue/next/yarn.lock
    - vue/next/tests/unit/pins.cjs
decisions:
  - "pixelmatch is ISC (not MIT as CONTEXT D-04 stated) and ESM-only; the 07-07 diff harness must be ESM."
  - "Both packages live under devDependencies (build/test tooling); pins.cjs asserts they are NOT under dependencies."
status: complete
metrics:
  completed: 2026-12-13
actuals:
  tokens: 4000
  tasks: 2
  commits: 1
plan_head_before: 167f29a3e9149284efe4adfcf3977b0a46e34204
plan_head_after: fb8286c
---

# Phase 7 Plan 03: pixelmatch + pngjs dependency install Summary

Exact-pinned `pixelmatch@8.0.0` and `pngjs@7.0.0` as vue/next devDependencies (installed `--ignore-scripts`), enforced by a new `pins.cjs` P7 group; no diff code lands here (that is 07-07).

## Tasks

| Task | Name | Status | Commit |
|------|------|--------|--------|
| 1 | Legitimacy checkpoint (T-07-SC, blocking-human) | Approved by operator 2026-12-13: "Approve pixelmatch@8.0.0 (ISC) + pngjs@7.0.0 (MIT)" (approval recorded in the dispatch prompt; not re-asked) | n/a |
| 2 | Install the two pins + pins.cjs P7 group | Done | fb8286c |

Tasks 1 and 2 touch no common files; Task 1 produced no commit. Task 2's install and the pins.cjs edit are one atomic commit because the install would otherwise leave `pins.cjs` unaware of the new packages.

## Legitimacy verification (re-run at install time, `npm view`)

| Check | pixelmatch@8.0.0 | pngjs@7.0.0 |
|-------|------------------|-------------|
| License | ISC | MIT |
| Module type | `"type": "module"` (ESM-only) | CommonJS (`main ./lib/png.js`) |
| Repository | github.com/mapbox/pixelmatch | github.com/pngjs/pngjs |
| Published | 2026-10-06 (>14 days) | 2023-02-20 (>14 days) |
| preinstall / install / postinstall | none (empty) | none (empty) |
| Other scripts | `test`, `pretest` only | `prepublish` (author-side browserify), build/lint/test only |
| Deprecated | no | no |
| Integrity (registry) | `sha512-cIqOLfh5...tzu1g==` | `sha512-LKWqWJRh...TRyow==` |

- Both resolve exactly in `yarn.lock`: `pixelmatch@8.0.0` -> 8.0.0 (depends on `pngjs ^7.0.0`), and `pngjs@7.0.0, pngjs@^7.0.0` -> 7.0.0. The yarn.lock integrity hashes match the registry values above. The diff added exactly 2 blocks (12 lines); pixelmatch's only dependency is pngjs, so no other transitive packages entered.
- Install command: `yarn add --dev --exact --ignore-scripts --ignore-engines pixelmatch@8.0.0 pngjs@7.0.0` (`--ignore-engines` on the install step only, Node 25.1 is outside engines `>=22.13`, as in Phases 4-6). yarn reported "Ignored scripts due to flag" and "Saved 2 new dependencies".
- Consequence for 07-07: the diff harness must be ESM (a `.cjs` `require('pixelmatch')` fails); pngjs imports from either.

## Verification

- `node tests/unit/pins.cjs`: `pins OK: 15 checks, 31 pinned` (was 14 checks / 29 pinned); moment, glyphicons-halflings, vue-jwt-decode and plugin-legacy remain absent; type-module, engines and no-prepare/postinstall checks intact.
- `yarn install --frozen-lockfile --ignore-scripts --ignore-engines`: up to date, clean.
- `yarn test:unit` (no `--ignore-engines`): green, vitest 18 files / 289 tests passed, pins.cjs included.
- `yarn build`: green.
- Scope: only `vue/next/package.json`, `vue/next/yarn.lock`, `vue/next/tests/unit/pins.cjs` changed in the commit; frozen `vue/` Vue 2 tree, ROADMAP.md, REQUIREMENTS.md untouched; `.planning/state.json` and `last_session.md` left alone. No file deletions in the commit.

## Deviations from Plan

None - plan executed as written. The plan's Task 1 checkpoint was satisfied by the operator approval carried in the dispatch prompt. The plan's `fails_when` automated check for Task 1 (registry resolves + no postinstall) was re-run and passed.

## Known Stubs

None.

## Threat Flags

None. T-07-SC (supply-chain tampering) mitigated as planned: audit, blocking-human approval, `--ignore-scripts`, exact pins enforced in pins.cjs P7.

## Self-Check: PASSED

- vue/next/package.json, vue/next/yarn.lock, vue/next/tests/unit/pins.cjs: modified and committed.
- Commit fb8286c exists on the current branch.
