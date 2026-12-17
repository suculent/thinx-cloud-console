---
phase: 08-cutover-and-retirement
plan: 01
subsystem: docs
tags: [documentation, browser-support, esm, csp]
requires: []
provides:
  - "ESM-only supported-browser target documented (D-08-04)"
affects: [README.md, ../../AGENTS.md]
tech-stack:
  added: []
  patterns: []
key-files:
  created: []
  modified:
    - README.md
    - ../../AGENTS.md
key-decisions:
  - "Minimum baseline = Vite 8 default build target baseline-widely-available (Chrome/Edge 111, Firefox 114, Safari/iOS 16.4); vite.config.js sets no build.target override"
requirements: [CUT-03]
status: complete
commits: 2
plan_head_before: cfc15035ac191a3b11137dda8192fa56ae0d5cd0
plan_head_after: 798e429
actuals:
  tokens: 900
  tasks: 1
  commits: 2
metrics:
  completed: 2026-12-13
---

# Phase 8 Plan 01: ESM-only supported-browser note Summary

Documented that the Vue 3 console is ESM-only (no `nomodule`/legacy bundle, no `@vitejs/plugin-legacy`) with a concrete browser floor of Chrome/Edge 111, Firefox 114, Safari/iOS 16.4.

## What was done

- `README.md` (services/console): new `## Supported browsers` section before "Documentation Drift Check". States ESM-only contract, the baseline (taken from Vite 8's default `baseline-widely-available` target, verified in `node_modules/vite`; `vite.config.js` has no override), and the why: legacy Vue 2 build / `--openssl-legacy-provider` retirement (CUT-03) and `csp.cjs` rejecting any `nomodule` script.
- `../../AGENTS.md` (parent repo) `### Consoles`: matching 3-line bullet citing D-08-04 and pointing at the README section.

## Commits

- `798e429` (services/console repo): README.md
- `e2eb84c5` (parent repo): AGENTS.md (the parent's `services/console` submodule pointer was not bumped; nothing pushed)

## Deviations from Plan

None - plan executed as written. The README section was anchored before "Documentation Drift Check" rather than before "Testing in Docker" (that heading contains a non-ASCII character that defeated an exact-match edit); placement is still among the Build/CI/Testing sections.

## Notes

- Verify command passed (grep for supported browsers / ESM-only / nomodule in README, ESM-only in AGENTS.md).
- `scripts/doc-drift.js` reports 6 pre-existing issues in unrelated docs; none reference the new text.
- Documentation only: no config, CSP, nginx, build, CI, source or test touched. Nothing pushed.

## Known Stubs

None.

## Self-Check: PASSED
