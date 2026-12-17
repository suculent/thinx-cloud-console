# 07-08 — Consolidated operator checkpoint (D-05)

**Status:** PARTIAL — the three Phase-8 operator decisions are recorded; the four deferred
operator-gated sign-offs are enumerated and awaiting the operator. No push, no deploy, no
`requirements.mark-complete`. Phase 7 is **NOT complete** until the sign-offs below are run or
explicitly scheduled.

## Readiness check (automated, green)

All buildable Phase-7 artifacts present and `pins.cjs` green (15 checks, 31 pinned):
`vue/next/scripts/run-parity.sh`, `cypress/integration/csp-smoke.spec.js`,
`cypress/integration/contrast.spec.js`, `perf-budget.json`, `scripts/screenshot-diff.mjs`.

## Buildable work delivered (Waves 1-2, all locally green, nothing pushed)

| Plan | Result |
|------|--------|
| 07-01 | Both-apps parity: 18 shared specs green on Vue 2 AND Vue 3 (95 pass / 10 credential-gated pending / 0 fail each); construct gate clean; `run-parity.sh` + `PARITY.md` |
| 07-02 | Rollbar payload-shape: `authorization` fully masked (no `Bearer`, no length correlation), url keeps non-secret params; no real leak found |
| 07-03 | pixelmatch@8.0.0 (ISC, ESM-only) + pngjs@7.0.0 (MIT) installed exact-pinned `--ignore-scripts`; pins.cjs P7 (operator-approved 2026-12-13) |
| 07-04 | CSP smoke: 5 scenes under exact prod CSP, zero `securitypolicyviolation`, `__vue_app__` Rollbar probe, 3 positive controls fire; dist-contract entry-origin assertion |
| 07-05 | Browser computed-style contrast spec **+ FIX**: real BS4→BS5 striped-flagged-row AA regression fixed (table-danger 1.32→9.12, table-warning 1.18→7.71); `KNOWN_DEFECTS` emptied; badge color-value delta accepted as parity-faithful |
| 07-06 | Perf budget re-baselined to the real Vite layout; `test:perf` green; follow-up noted (lazy-load chart.js in `Visits.vue`) |
| 07-07 | ESM screenshot-diff harness: 27 routes diffed both apps, 0 hard failures; report + diff PNGs (gitignored) |

## (Task 1) Deferred operator-gated sign-offs — AWAITING OPERATOR

- **(a) Real `oracle_vue_next` CI run** — requires a `thinx-staging` push, which **is the production
  deploy** (`thinx-staging` is ~125 commits ahead of origin). Also wires the new Cypress browser
  smoke + contrast spec into `oracle_vue_next` and `node scripts/perf-regression-spotter.cjs` into
  `test-vue-next` in the PARENT repo `.circleci/config.yml` (rides the same push / submodule-pointer
  flow). Treat per AGENTS.md: default mode, commit and push as separate calls, operator initiates.
- **(b) Manual walks** on the canary cookie against the real URL: OAuth, password reset,
  laptop-sleep (token) expiry, impersonation.
- **(c) Screenshot-diff visual review** — `vue/next/scripts/run-screenshot-diff.sh`; confirm only the
  permitted Bootstrap 5 deltas remain (BS5 look, toast look, Chart.js 4 rendering, dayjs wording).
  Review flags from 07-07: `transformer-editor` 32.5% (Vue 2 shows a spurious "You have unsaved
  changes." banner on a freshly-loaded, unedited transformer that Vue 3 does not — decide: replicate
  the Vue 2 bug, or accept Vue 3's cleaner behavior; plus CodeMirror 6 gutter/syntax styling);
  `rsakeys` 9.7%, `modal-rsakey-rename` 7.0%, `dashboard` 6.7% (outside masks).
- **(d)** The "looks done but isn't" checklist.

Resume signal (per the plan): type **"signed off"** once (a)-(d) are run or scheduled, or name the
sign-off that is blocked and why.

## (Tasks 2-4) Phase-8 operator decisions — RECORDED 2026-12-13

1. **Rollback-window length:** one full release cycle — the legacy-cookie escape hatch stays open
   until the next release ships, then Vue 2 may be retired.
2. **Gluster `default.conf` edit owner + window:** operator pre-stages the edit repo-first in
   `thinx-swarm`, then applies it at the flip via `docker service update`.
3. **Browser target:** ESM-only, with a documented minimum-browser note in README/AGENTS.

All three are recorded in `.planning/ROADMAP.md` Phase 7 notes.

## Scope

No push, no deploy, no `requirements.mark-complete`. Only `.planning/` updated by this checkpoint
(ROADMAP decisions + this summary). The autonomous milestone run is paused here: both Phase 7
completion and Phase 8 gate on operator-performed production actions.
