---
phase: 07-parity-sweep-and-hardening
plan: 05-FIX
subsystem: accessibility-theme
tags: [contrast, wcag-aa, bootstrap-5.3, striped-table, history, gap-closure]
requires: [07-05]
provides:
  - theme fix for the two striped-row contrast failures found by 07-05 (F1)
  - contrast.spec.js with no KNOWN_DEFECTS; badge cases are permanent AA guards
affects: [07-08]
key-files:
  modified:
    - vue/next/src/styles/_overrides.scss
    - vue/next/cypress/integration/contrast.spec.js
decisions:
  - "F1 fixed in the Vue 3 theme (operator, 2026-12-13): neutralise Bootstrap 5.3's striped inset box-shadow on flagged cells via --bs-table-bg-type: transparent, so the rgba tint is what the text sits on for odd and even rows."
  - "F2 (BS5 .text-bg-* forcing white/black badge text instead of $header-color) ACCEPTED as parity-faithful (operator, 2026-12-13). Readability passes AA (white on $red 5.01:1, black on $orange 8.53:1). Tracked as a permanent passing guard, not a defect."
status: complete
actuals:
  tasks: 3
  commits: 2
plan_head_before: 6980573956b4378891a9fd67e497e8c2060f5fb5
---

# Phase 7 Plan 05 Fix: Striped flagged-row contrast Summary

Odd striped `tr.table-danger` / `tr.table-warning` History rows now clear WCAG AA because the theme resets Bootstrap 5.3's stripe layer on flagged cells, and `contrast.spec.js` no longer carries any expected failures.

## The change

File: `vue/next/src/styles/_overrides.scss` (Vue 3 tree only), added after the existing `tr.table-danger > td` tint rule:

```scss
.table-striped > tbody > tr.table-warning > td,
.table-striped > tbody > tr.table-warning > th,
.table-striped > tbody > tr.table-danger > td,
.table-striped > tbody > tr.table-danger > th {
  --bs-table-bg-type: transparent;
}
```

Why this selector and property: Bootstrap 5.3 paints every cell with
`box-shadow: inset 0 0 0 9999px var(--bs-table-bg-state, var(--bs-table-bg-type, var(--bs-table-accent-bg)))`
and sets `--bs-table-bg-type` to the pale variant stripe colour on
`.table-striped > tbody > tr:nth-of-type(odd) > *` (specificity 0,2,2). A plain `tr.table-danger > td` (0,1,2) would lose to that rule, so the new selector (0,2,3) outranks it without `!important`. Resetting the variable (rather than `box-shadow: none`) keeps the hover/active `--bs-table-bg-state` path intact. The theme's `rgba(danger|warning, .2)` cell tint and `$header-color` text are untouched (tint not weakened).

Scope: only `.table-striped` flagged `table-danger` / `table-warning` cells. Info, default and unflagged rows keep Bootstrap striping (guarded by the "tint stays narrow" test); striping is not disabled globally; the frozen `vue/` tree is untouched.

## Measured ratios (from the spec's own paint-stack model)

| Case | Before | After |
|------|--------|-------|
| table-danger odd | 1.32:1 (text `#f3f0f1` on `#e8cdcd`) | 9.12:1 (`#e3e0e4` on `#472e4b`) |
| table-danger even | 9.12:1 | 9.12:1 |
| table-warning odd | 1.18:1 (text `#f3f2f0` on `#eddec2`) | 7.71:1 (`#e3e2e3` on `#4d403f`) |
| table-warning even | 7.71:1 | 7.71:1 |
| badge text danger (white on `$red` `#c93c3c`) | 5.01:1 | 5.01:1 (unchanged) |
| badge text warning (black on `$orange`) | 8.53:1 | 8.53:1 (unchanged) |

Odd rows now composite to exactly the even-row colours, as intended. The "after" figures were read by temporarily raising `MIN_CONTRAST` to 99 so the assertion messages printed them; the spec was restored afterwards.

## Spec changes (`contrast.spec.js`)

- `KNOWN_DEFECTS`, `STRIPE_SHADOW` and `BADGE_TEXT` removed entirely; `assertAA` asserts `>= 4.5:1` for every case.
- `table-danger odd` and `table-warning odd` now assert normally and pass.
- The two badge cases became permanent guards: `assertBadgeText` reads the live computed badge text and background colours (no hardcoded hex, background must be opaque) and asserts `>= 4.5:1`. A code comment records that the colour value differs from `$header-color` by Bootstrap 5 design and is accepted as parity-faithful per the 2026-12-13 operator decision. The now-unneeded `.header-color` probe was dropped; the test still checks badge background equals the theme `$orange` / `$red`.
- Positive control, info/unflagged guard and even-row cases unchanged.

## Verification

- `bash vue/next/scripts/run-oracle.sh --spec cypress/integration/contrast.spec.js --expose grep='contrast'`: 7 passing, 0 failing, 0 screenshots (fail-on-`[Vue warn]` and CSP-violation hooks run after every test and stayed quiet).
- `yarn test:unit` (vue/next): green, 18 files / 289 vitest tests plus the node contract suites (drift-guard 13/13 byte-identical, theme-compile, csp).
- `NODE_ENV=production yarn build` (vue/next): green (only the pre-existing chunk-size notice).
- `git status`: only `vue/next/src/styles/_overrides.scss` and `vue/next/cypress/integration/contrast.spec.js` changed by this work (plus this summary). ROADMAP, REQUIREMENTS, main.js, the frozen `vue/` tree, `.planning/state.json` and `last_session.md` untouched. No dependency added, nothing pushed, parent `.circleci/config.yml` untouched.

## Mutation sanity

With the `_overrides.scss` fix temporarily reverted to `HEAD` (spec kept as fixed), the spec went RED on exactly the two row cases with the original numbers:

- `table-danger odd: text #f3f0f1 on #e8cdcd = 1.32:1 must be >= 4.5:1`
- `table-warning odd: text #f3f2f0 on #eddec2 = 1.18:1 must be >= 4.5:1`

(2 failing, 5 passing: even rows, info/unflagged guard, badge guard and positive control stayed green.) The fix was then restored and the spec re-run green.

## Deviations from Plan

None. The first commit attempt was rejected by the commitlint hook (message body formatting); it was re-run with a compliant message, hooks enabled, no `--no-verify`.

## Known Stubs

None.

## Commits

- `01f1121` fix(07-05): reset striped box-shadow on flagged History rows so theme tint shows (AA)
- this summary (docs commit)
