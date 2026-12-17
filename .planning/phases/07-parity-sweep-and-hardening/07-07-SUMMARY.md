---
phase: 07-parity-sweep-and-hardening
plan: 07
subsystem: visual-parity-harness
tags: [screenshot-diff, pixelmatch, pngjs, cypress, d-04, cut-01]
requires: [07-03]
provides:
  - D-04 per-route screenshot-diff harness (ESM, pixelmatch 8 + pngjs 7, report-only) over BOTH apps
  - opt-in deterministic capture spec shared by both apps (27 routes/states)
  - run-screenshot-diff.sh driver and yarn scripts (screenshot:diff, test:screenshot-diff)
affects: [07-08]
tech-stack:
  added: []
  patterns: [one capture spec, two apps by baseUrl, mask rectangles recorded at capture time and unioned across legs, report-only diff]
key-files:
  created:
    - vue/next/scripts/screenshot-diff.mjs
    - vue/next/scripts/run-screenshot-diff.sh
    - vue/next/cypress/integration/screenshot-capture.spec.js
    - vue/next/cypress.screenshot.config.js
  modified:
    - vue/next/package.json
decisions:
  - "The capture spec is OPT-IN (skipped unless --expose SCREENSHOT_CAPTURE=1). CI's oracle job runs cypress/integration/**/*.spec.js, so an always-on 28-test capture would add minutes and leave PNGs on every run. run-screenshot-diff.sh passes the flag."
  - "Vue 2 is captured by the Vue-3-tree Cypress pointed at the frozen vue-cli server by baseUrl, with the same spec. The frozen vue/ tree is untouched."
  - "Mask rectangles are recorded by the capture spec (getBoundingClientRect, CSS px, plus viewport width) into <screenshotsFolder>/_regions/<route>.json, and screenshot-diff.mjs blanks the UNION of both legs' rectangles in both images, scaled by png.width / viewport width. A static per-route rectangle list would drift with BS5 reflow."
  - "cy.clock freezes Date only (['Date']). Freezing timers would stall transitions, toasts and the chart libraries. The forged JWT lifetime is derived from the frozen clock so the session is valid on the page's clock and the refresh timer cannot overflow setTimeout."
  - "A separate cypress.screenshot.config.js enlarges the Electron window to 1800x1200. With the default 1280x720 window, capture:'viewport' of a 1536x754 viewport returned a cropped 1280x720 frame with scrollbars."
  - "capture:'viewport' (not fullPage): both PNGs are exactly 1536x754 CSS px, so the dimension guard cannot trip on stitching differences. Content below the fold is NOT compared (listed under Limits)."
  - "The harness selftest (8 synthetic-PNG mutation checks) is wired into yarn test:unit."
status: complete
metrics:
  completed: 2026-12-13
actuals:
  tokens: 9600
  tasks: 3
  commits: 3
plan_head_before: c08ff769a401ea19b6fc5668e6945155b760205e
plan_head_after: 08965f737fb5a8f6ef32e5613252aeb552461b3d
---

# Phase 7 Plan 07: Screenshot-diff harness Summary

A local, report-only, per-route screenshot diff now exists: one Cypress capture spec runs against the Vue 3 app (Vite) and the frozen Vue 2 app (vue-cli) at a fixed 1536x754 viewport with the same stubbed API and fixtures, and `screenshot-diff.mjs` (ESM, pixelmatch 8 + pngjs 7) writes a diff PNG and a changed-pixel count per route. **This plan builds the harness and produces the artifacts. It does NOT declare visual parity: the sign-off (only the permitted Bootstrap 5 deltas remain) is the operator gate, deferred to 07-08.**

## How to run

```
cd vue/next
yarn screenshot:diff                              # capture both apps, then diff (~5 min, Vue 2 compile dominates)
bash scripts/run-screenshot-diff.sh --diff-only   # re-diff trees already on disk
bash scripts/run-screenshot-diff.sh --skip-v2     # re-capture Vue 3 only, reuse the Vue 2 tree
yarn test:screenshot-diff                         # harness selftest (also part of yarn test:unit)
```

Output (all gitignored under `vue/next/cypress/screenshots/`): `vue3/`, `vue2/` (PNGs and `_regions/*.json`), `diff/<route>.diff.png`, `diff/report.md`, `diff/report.json`. Logs: `${TMPDIR}/thinx-screenshot-diff/`.

## Per-route diff numbers (Vue 3 vs Vue 2, 2026-12-13, local run)

PNG size 3072x1508 for every route (1536x754 CSS px at device pixel ratio 2 on this Retina machine). pixelmatch threshold 0.1, includeAA false. "Changed px" is after blanking the masked pixels. The first and second Vue 3 captures produced identical numbers (the table is from the second run).

| route | changed px | ratio | masked px | masked kinds |
|-------|-----------:|------:|----------:|--------------|
| admin-users | 21968 | 0.47% | 0 | - |
| apikeys | 20032 | 0.43% | 0 | - |
| channels | 16831 | 0.36% | 0 | - |
| dashboard | 309442 | 6.68% | 1111088 | chartjs-canvas |
| device-detail | 101906 | 2.20% | 6080 | relative-time |
| devices | 60235 | 1.30% | 23552 | relative-time |
| enviros | 49301 | 1.06% | 0 | - |
| error | 1238 | 0.03% | 0 | - |
| history-audit | 66189 | 1.43% | 0 | - |
| history-builds | 25525 | 0.55% | 0 | - |
| login | 171952 | 3.71% | 0 | - |
| modal-apikey-create | 55570 | 1.20% | 0 | - |
| modal-device-revoke-confirm | 51457 | 1.11% | 23552 | relative-time |
| modal-rsakey-rename | 323252 | 6.98% | 0 | - |
| modal-transformer-delete | 55691 | 1.20% | 0 | - |
| not-found-404 | 171952 | 3.71% | 0 | - |
| oauth-return | 171952 | 3.71% | 0 | - |
| password-reset | 44995 | 0.97% | 0 | - |
| profile-tab-account | 212601 | 4.59% | 0 | - |
| profile-tab-admin | 110882 | 2.39% | 0 | - |
| profile-tab-avatar | 72955 | 1.57% | 0 | - |
| profile-tab-notifications | 36446 | 0.79% | 0 | - |
| profile-tab-profile | 117635 | 2.54% | 0 | - |
| repositories | 19436 | 0.42% | 0 | - |
| rsakeys | 450277 | 9.72% | 0 | - |
| transformer-editor | 1505454 | 32.50% | 0 | - |
| transformers | 75033 | 1.62% | 0 | - |

27 routes, 0 hard failures (no dimension mismatch, no missing route). These are measurements, not verdicts: every route differs by at least a little, which is expected from the BS4 to BS5 restyle.

### Things the operator should look at in 07-08 (observations, not judgements)

- **transformer-editor (32.50%, the largest).** Two visible differences in the pair of PNGs: the Vue 2 capture shows a "You have unsaved changes." warning banner above the Name field on a freshly loaded, unedited transformer, and the Vue 3 capture does not (this shifts the whole form down by about 90 CSS px, which is why almost the entire editor region differs). The two editors also look different (Vue 3's CodeMirror 6 has a light gutter and syntax colours that read as low contrast on a dark panel; Vue 2's is a dark panel with light text). Whether the banner is a Vue 2 quirk or a Vue 3 regression, and whether the editor look is an accepted delta, is for the operator.
- **login / not-found-404 / oauth-return (all 171952 px, identical).** On a logged-out visit all three routes show the same Login page on both apps (the catch-all and `/oauth-return` fall through to login), so these three PNG pairs are duplicates of the login pair, not separate evidence.
- **rsakeys (9.72%) and modal-rsakey-rename (6.98%), dashboard (6.68% outside the masks).** Larger than the other list pages; worth a look at the diff PNGs.

## Masked regions (what is NOT a parity claim)

Recorded per route at capture time, unioned across both legs, blanked in both images with one constant grey:

| kind | selector / rule | why |
|------|-----------------|-----|
| chartjs-canvas | every `canvas` | chart.js (Vue 3: chart.js 4; Vue 2: older) Checkins timeline renders differently across versions and engines |
| amcharts-device-map | `.device-map` | amCharts WebGL/canvas map renders differ run to run |
| toast-area | `.b-toaster, .toast-container, .toasted-container, .toast` | the two apps use different toast libraries; nothing triggered a toast in these captures, so it masked 0 px |
| relative-time | any text node that is exactly a relative phrase ("2 months ago", "a few seconds ago", "in 3 hours") | moment (Vue 2) vs dayjs (Vue 3) wording and rounding |

The MM:SS impersonation countdown is not captured at all (no capture enters an impersonation session), so it is not masked and not covered.

Only the **dashboard Checkins canvas** and the relative-time cells on **devices, device-detail and the device-revoke modal** produced masked pixels in this run. The dashboard DeviceMap sits below the fold (CSS y 872 to 1252 on a 754 px viewport), so it is outside the captured frame rather than masked.

## Determinism evidence

- **Vue 3 against itself:** the Vue 3 tree was captured twice in one session (full Cypress run each time) and diffed with the same harness and masks: **0 changed pixels on all 27 routes.** So everything outside the masks is stable run to run, and the table above is the real Vue 3 / Vue 2 difference, not capture noise. (A Vue 2 against Vue 2 repeat was not run.)
- The second Vue 3 capture, diffed against the Vue 2 tree, reproduced the first run's per-route numbers exactly.

## Mutation sanity

- **Synthetic (yarn test:unit runs it, `node scripts/screenshot-diff.mjs --selftest`, 8 checks, all pass):** identical inputs give 0 changed px; a deliberately altered copy (50x30 block) gives exactly 1500; a mask covering the alteration gives 0 changed and 4800 masked; a mask covering half of it gives 750 (and a rectangle from either leg applies to both images); rectangles scale by png width / viewport width (DPR 2) and still hide the alteration; a 200x100 vs 200x110 pair FAILS with a message naming both sizes; `--crop-to-min` compares the common box and records `cropped: true`; `run()` end to end yields same=0, changed=1500, sized=FAIL-dimensions, missing=FAIL-missing-vue2 and exits non-zero only for the two failures.
- **Real PNG:** `devices.png` diffed against itself with its sidecar masks gives 0 changed (22016 masked); against a copy with an 800x200 magenta block painted over it gives 150714 changed (the rest of the 160000 block overlaps masked relative-time cells or identical-coloured pixels).

## Limits (read before relying on the numbers)

- `capture: 'viewport'`: only the first 1536x754 CSS px of each page is compared. Content below the fold (for example the dashboard map and lower table rows) is not.
- Both captures were taken on one machine at device pixel ratio 2; the harness scales mask rectangles by `png.width / viewport[0]`, so it also works at ratio 1, but absolute pixel counts are not comparable across machines.
- The window-size setting only applies to Electron (and Chromium by `--window-size`); `--force-device-scale-factor=1` did not change the Electron ratio here.
- Masks hide real differences inside them. A route with a masked canvas says nothing about the canvas content.
- pixelmatch at threshold 0.1 with `includeAA: false` tolerates small colour and anti-aliasing drift; a subtle colour regression under that threshold will not show.

## Verification run

- `cd vue/next && node --check scripts/screenshot-diff.mjs` and dynamic `import()` succeed (valid ESM).
- Capture on Vue 3: `run-oracle.sh --config-file cypress.screenshot.config.js --spec cypress/integration/screenshot-capture.spec.js --expose SCREENSHOT_CAPTURE=1` is 28/28 passing (1 warm-up + 27 captures), no `[Vue warn]` (the frozen fail-on-warn hook is active) and no `securitypolicyviolation`.
- Capture on Vue 2: the same spec, 28/28 passing against `vue-cli-service serve` with `NODE_OPTIONS=--openssl-legacy-provider VUE_APP_API_HOSTNAME=`.
- `run-screenshot-diff.sh` exit 0, 27 routes, 0 hard failures. The script contains `screenshot-diff.mjs` (grep count 4) and is executable.
- `yarn test:unit` green (selftest included, vitest 18 files / 289 tests). `yarn build` exit 0.
- Only `vue/next/**` changed (`git diff --name-only` since plan start). No dependency added (`pixelmatch` and `pngjs` came from 07-03). Nothing pushed; `.circleci/config.yml` untouched.

## Deviations from Plan

### Auto-fixed / added

**1. [Rule 3 - Blocking] Added `vue/next/cypress.screenshot.config.js`**
- **Found during:** Task 2 (first capture)
- **Issue:** the default 1280x720 Electron window cropped the 1536x754 viewport capture (a 1280x720 frame with scrollbars; the right-hand dashboard cards cut off).
- **Fix:** a config that wraps `cypress.config.js` and enlarges the Electron window to 1800x1200 in `before:browser:launch`. Used only by the capture run.
- **Files:** `vue/next/cypress.screenshot.config.js` (not in the plan's `files_modified`)
- **Commit:** 1116f80

**2. [Rule 2 - Critical] Capture spec made opt-in**
- **Found during:** Task 2
- **Issue:** the plan's spec lives in `vue/next/cypress/integration/`, which CI's oracle job runs in full (`cypress/integration/**/*.spec.js`); an always-on capture would slow CI and leave PNGs.
- **Fix:** the suite skips (pending) unless `--expose SCREENSHOT_CAPTURE=1`. The plan's literal verify command (`run-oracle.sh --spec ... --config video=false`) therefore reports the suite as skipped; the verification above passes the flag.
- **Commit:** 1116f80

**3. [Plan refinement] Mask rectangles are recorded dynamically, not a static per-route list**
- The plan asked for a small documented rectangle list keyed by route. BS5 reflow moves the elements, so the capture spec records the rectangles from the live DOM (documented selector list above) and the harness unions both legs'. Same intent (small, documented, limited to the permitted deltas), more robust.

**4. [Plan refinement] `cy.clock` freezes `Date` only** (see decisions). The plan said "cy.clock"; a full timer freeze would stall the apps.

**5. Extras:** the selftest is wired into `test:unit` and two yarn scripts were added (`screenshot:diff`, `test:screenshot-diff`).

## Authentication gates

None.

## Known Stubs

None. (`.planning/WINDOWS.md` ledger: nothing appended.)

## Threat Flags

None. The harness reads and writes only the screenshot directories it is given, makes no network calls, never prints the environment, and uses only the fixtures and forged session of the shared support (no secrets).

## Deferred to 07-08 (operator gate)

**The visual review and parity sign-off.** Open `vue/next/cypress/screenshots/diff/report.md` and the per-route `*.diff.png` (and the raw PNGs in `vue3/` and `vue2/`) and judge that only the permitted Bootstrap 5 deltas (BS5 look, toast look, Chart.js 4 rendering, dayjs wording) remain. This plan makes no parity claim.

## Self-Check: PASSED

- Files present: `vue/next/scripts/screenshot-diff.mjs`, `vue/next/scripts/run-screenshot-diff.sh`, `vue/next/cypress/integration/screenshot-capture.spec.js`, `vue/next/cypress.screenshot.config.js`.
- Commits reachable from HEAD: eb2774a (harness), 1116f80 (capture spec and config), 08965f7 (driver and scripts).
