---
phase: 07-parity-sweep-and-hardening
plan: 05
subsystem: accessibility-testing
tags: [contrast, wcag-aa, cypress, getcomputedstyle, history, bootstrap-5.3, test-03, cut-01]
requires: []
provides:
  - D-03(c) browser computed-style contrast gate for History's flagged audit rows (replaces the ROLE of the frozen SCSS-parse table-row-contrast.cjs)
  - two real contrast findings the SCSS-parse test could not see (odd striped table-danger / table-warning rows)
affects: [07-08]
tech-stack:
  added: []
  patterns: [getComputedStyle paint-stack compositing incl. inset box-shadow, expiring KNOWN_DEFECTS expected-failure map, in-spec positive control, live probe rows to read Bootstrap's own variant variables]
key-files:
  created:
    - vue/next/cypress/integration/contrast.spec.js
  modified: []
decisions:
  - "Compose the effective background from live computed style in paint order: lightest stop of the body radial-gradient (worst case for light text, same idea as the frozen test's gradient-start backdrop), ancestors' background-color, the cell's background-color, then the cell's inset box-shadow layers, then blend the (alpha) text colour over that. The box-shadow layer is mandatory: Bootstrap 5.3 paints the odd stripe as `box-shadow: inset 0 0 0 9999px var(--bs-table-bg-type)` above the cell background."
  - "Two real defects are NOT themed away (hard constraint). They are tracked in an expiring KNOWN_DEFECTS map: while the defect exists the case asserts the ratio is still below 4.5:1; the moment the theme is fixed the case goes red and says to delete the entry. The gate stays green and honest, and the finding cannot be forgotten."
  - "Info/default-row guard is re-expressed for the browser: real info/unflagged rows must have an untinted cell, and live probe rows `tr.table-info` / `tr.table-default` must resolve cell background and text to Bootstrap's own `--bs-table-bg` / `--bs-table-color`, i.e. not governed by the theme's tr.table-warning/danger override."
  - "Badge tokens are read, not hardcoded: $orange/$red from --bs-orange/--bs-red (Bootstrap compiles them from the same Sass variables the theme overrides), $header-color from a `.header-color` probe element (the theme compiles that utility from $header-color)."
  - "WCAG luminance uses the 0.04045 linearisation threshold (WCAG 2.1 errata); the frozen test used 0.03928. The difference is below any ratio of interest here."
status: complete
metrics:
  completed: 2026-12-13
actuals:
  tokens: 4700
  tasks: 1
  commits: 1
plan_head_before: 699116a11346099b6dfa8c85c1e742e23cc13bdd
plan_head_after: 85cf2aae7ad8f5578c1567889d289648b1041b9c
---

# Phase 7 Plan 05: Browser computed-style contrast gate Summary

`vue/next/cypress/integration/contrast.spec.js` renders the real Vue 3 History audit table, reads `getComputedStyle` through the full paint stack (gradient backdrop, ancestors, cell background, Bootstrap's inset stripe shadow) and asserts WCAG AA 4.5:1 on striped odd and even `table-danger` / `table-warning` rows; in doing so it surfaced two real contrast defects that the frozen SCSS-parse test structurally cannot see.

## What was built

One new Cypress spec (7 tests, ~16 s, green via `run-oracle.sh`):

| Test | What it proves |
|------|----------------|
| `table-danger` odd / even >= 4.5:1 | computed text vs composited effective background |
| `table-warning` odd / even >= 4.5:1 | same, both stripe parities (fixture has danger and warning at DOM positions 1-4, so each variant appears on an odd and an even row; the test also asserts the row's actual DOM parity) |
| info + unflagged rows keep Bootstrap's rules | untinted cell on real rows; live `tr.table-info` / `tr.table-default` probe rows resolve to Bootstrap's `--bs-table-bg` / `--bs-table-color` |
| Flags badges keep theme tokens | badge background == `--bs-orange` / `--bs-red`; text == `.header-color` probe ($header-color) |
| positive control | injects a pale `#ffe08a` cell fill, asserts the measured ratio falls below 4.5 and that `assertAA` rejects it |

Driven with `cy.stubThinxApi()` + a later `cy.intercept` for `/api/v2/logs/audit` (6 deterministic rows: danger odd/even, warning odd/even, info, unflagged) and `cy.visitAppRoute('/app/history/audit', { session: true })`. Viewport 1536x754. No new dependency; Cypress only, no Playwright. The `[Vue warn]` and `securitypolicyviolation` hooks from `support/e2e.js` run after every test and were clean.

## Findings (the reason a browser test was worth building)

These are real and visible (confirmed on a Cypress screenshot: the odd danger row is a pale pink bar with near-invisible light text). They are recorded, not themed away.

**F1. Odd striped `table-danger` rows: 1.32:1 (text `#f3f0f1` on `#e8cdcd`). Odd striped `table-warning` rows: 1.18:1 (text `#f3f2f0` on `#eddec2`).** Even rows pass. Cause: Bootstrap 5.3 draws the stripe as an opaque pale inset `box-shadow` (`--bs-table-bg-type`, from the row variant's striped colour) above `background-color`. `_overrides.scss` tints the cell `rgba(warning|danger, .2)` and sets `$header-color` text, which is correct for even rows only; on odd rows the shadow covers the tint. The frozen `table-row-contrast.cjs` composites `background-color` only and never models box-shadow, so it passes. This is exactly T-07-01 materialising. Fix is a one-line theme change (neutralise the stripe on flagged rows, e.g. `tr.table-danger > td, tr.table-warning > td { box-shadow: none }` or reset `--bs-table-bg-type`), deliberately NOT applied here (hard constraint: surface, do not silently change the theme). Not in this plan's scope; an operator or follow-up plan decides.

**F2. Badge text guard did not hold as written.** The frozen guard read the compiled `.badge { color: $header-color }` rule. In the rendered Vue 3 page, Bootstrap's `.text-bg-danger` / `.text-bg-warning` set `color` with `!important` (white on danger, black on warning) and `_overrides.scss` only re-points `.text-bg-light` and `.text-bg-secondary`. So the badge text is not `$header-color`. Readability is fine: white on `$red` is 5.01:1, black on `$orange` is 8.53:1. Badge backgrounds do match `$red` / `$orange`. Tracked as expected-failure for the text-identity half only.

Both are encoded as `KNOWN_DEFECTS` entries in the spec (`table-danger odd`, `table-warning odd`, `badge text danger odd`, `badge text warning odd`). Each entry asserts the defect is still present and goes red with "delete it from KNOWN_DEFECTS" the moment the theme is fixed, so the fix commit must also drop the entries. Verified: with the entries removed the run reds with the exact messages above (1.32:1, 1.18:1, badge text rgb(255,255,255) not #f4f4f5).

## Mutation sanity

- Positive control (permanent test): forcing a low-contrast pale cell fill on `tr.table-warning > td` measures `#f5f2ea` on `#ffe08a` = 1.15:1, below 4.5, and the `assertAA` path rejects it with the "must be >= 4.5:1" message.
- Defect-visibility mutation (temporary, reverted): deleting the `KNOWN_DEFECTS` entries turns the gate red on the odd rows with the real ratios, proving the assertions bite against the real cascade, not just a synthetic cell.

## Deviations from Plan

**1. [Rule 1/finding - not auto-fixed] Real contrast defects found; gate made green via expiring expected-failures rather than a theme fix**
- **Found during:** Task 1 (first full run)
- **Issue:** F1 and F2 above. Plan's must-have "flagged rows clear 4.5:1 on even AND odd" is false for odd rows in the shipped theme.
- **Fix:** none to the theme (orchestrator hard constraint). Spec asserts the truth and tracks the known failures in `KNOWN_DEFECTS` so the gate is green yet cannot silently regress or silently stay broken after a fix.
- **Files modified:** `vue/next/cypress/integration/contrast.spec.js` only
- **Commit:** 85cf2aa

**2. [Rule 3 - adaptation] Info/default guard and badge-token source re-expressed for the browser**
- The frozen guard grepped compiled CSS for `tr.table-info|default` selectors; a browser has no selector list, so it is asserted behaviourally (probe rows resolve to Bootstrap's own variables). Badge tokens come from `--bs-orange`/`--bs-red` and a `.header-color` probe instead of the frozen test's sass `.contrast-probe`, since no sass compile exists in a Cypress run.

Otherwise the plan executed as written. Frozen `vue/tests/unit/table-row-contrast.cjs`, theme SCSS, ROADMAP, REQUIREMENTS, `main.js`, parent `.circleci/config.yml` untouched. `.planning/state.json` and `last_session.md` untouched.

## Deferred / operator items

- **CI wiring** rides the deferred `oracle_vue_next` push (07-08). Not pushed.
- **Theme fix for F1** (and the F2 decision: keep Bootstrap's white/black badge text, or re-point `.text-bg-danger` / `.text-bg-warning` to `$header-color`). Whoever lands it deletes the matching `KNOWN_DEFECTS` entries; the spec will tell them.
- The frozen Vue 2 `table-row-contrast.cjs` can only be retired when the freeze lifts (07-08 / cutover), not here.
- Broken-windows ledger (`.planning/WINDOWS.md`): F1 should be recorded as an `unmet-truth` entry; not appended from this run (no `windows` verb invoked).

## Known Stubs

None.

## Threat Flags

None. T-07-01 (mitigate) is exercised: the real cascade caught what the SCSS parse missed. T-07-SC: nothing installed.

## Verification

- `cd vue/next && bash scripts/run-oracle.sh --spec 'cypress/integration/contrast.spec.js' --config video=false` : 7 passing, 0 failing; also green scoped with `--expose grep='contrast'`.
- `node vue/scripts/check-vue2-constructs.cjs`: OK, 0 constructs. `node vue/scripts/check-vue2-freeze.cjs`: OK.
- `cypress/screenshots` and `cypress/videos` empty (gitignored, cleaned).

## Self-Check: PASSED

- FOUND: vue/next/cypress/integration/contrast.spec.js
- FOUND commit 85cf2aa (ancestor of HEAD)
