---
phase: 08-cutover-and-retirement
plan: 02
subsystem: deploy
tags: [cutover, nginx, shared-mount, docker, reset-origin]
requires: ["08-01"]
provides:
  - "Shared-mount 404 blocker cleared: html-next -> html symlink in the classic console image"
  - "Reset-console-host question resolved: no owner.js change needed (public_url model is flip-safe)"
affects: [src/Dockerfile, lib/thinx/owner.js]
tech-stack:
  added: []
  patterns: []
key-files:
  created: []
  modified:
    - src/Dockerfile
key-decisions:
  - "Blocker fix = option A (symlink): classic image gets /usr/share/nginx/html-next -> /usr/share/nginx/html, so a flipped map default serving html-next still serves AngularJS on rtm. Inert until the flip."
  - "owner.js console_url / reset_host diff from the plan is SUPERSEDED, not applied. Deployed owner.js (AUTH-RESET-ORIGIN, lib/thinx/owner.js:541-548) already uses a single canonical host (app_config.public_url) for every console landing and differs only by path. public_url = https://rtm.thinx.cloud (verified live), which the flip leaves serving AngularJS, so error.html/auth.html/password.html all stay 200. No console_url key, no API redeploy."
requirements: [CUT-02]
status: complete
commits: 2
actuals:
  tokens: 0
  tasks: 2
  commits: 2
metrics:
  completed: 2026-12-17
---

# Phase 8 Plan 02: Pre-flip prerequisites Summary

Cleared the one hard blocker to the flip (the shared gluster `default.conf` is bind-mounted on both
the Vue service and the classic `thinx_console`, which has only `html`), and resolved the
reset-console-host question to a no-op.

## What was done

### Task 1 — shared-mount symlink (deployed)
- `services/console/src/Dockerfile`: added `RUN ln -s /usr/share/nginx/html /usr/share/nginx/html-next`
  in the nginx runtime stage, after the `COPY --from=0 … html .`. On the classic image `html-next`
  now resolves to the AngularJS root, so a flipped map default (`default → html-next`) still serves
  AngularJS on rtm.thinx.cloud. Inert until the flip.
- Committed `11f55b7` (console `thinx-staging`), parent submodule pointer bumped and pushed; CircleCI
  `console-classic-registry` rebuilt `thinx_console`; Swarmpit rolled it out.
- **Verified live:** rtm.thinx.cloud (no cookie and `next` cookie) → 200 AngularJS; the classic image
  resolves `/usr/share/nginx/html-next` → the AngularJS root.

### Task 2 — reset-console-host (resolved as no-op; plan item superseded)
- The plan carried a prepared `lib/thinx/owner.js` diff adding `app_config.console_url` and a
  `reset_host = (reset_console==="vue") ? console_url : public_url` branch, to be applied at the flip.
- Inspecting the deployed code showed it had already converged on a **simpler, flip-safe model**
  (`AUTH-RESET-ORIGIN`, owner.js:541-548): one canonical host `app_config.public_url` serves every
  console landing (`/error.html`, `/auth.html`, `/password.html`, `/#/password-reset`); only the
  *path* differs by origin (`reset_console === "vue"` → `/#/password-reset`, else `/password.html`).
- **`public_url = https://rtm.thinx.cloud`** (verified in the running `thinx_api` via its own
  Globals loader; config from `/mnt/data/conf/config.json`). rtm is untouched by the flip, so all
  `public_url`-derived static landings stay 200. The `console_url` key and the owner.js branch are
  therefore unnecessary — not applied, no API redeploy.

## Commits
- `11f55b7` (console): src/Dockerfile symlink
- parent submodule pointer bump (pushed to parent `thinx-staging`)

## Deviations from Plan
- Task 2's owner.js/`console_url` change was **not applied** — superseded by the already-deployed
  `public_url` same-host model (see key-decisions). This is a correction to the plan, not a skip:
  the goal (reset links land on a page that exists post-flip) is already met because reset/OAuth
  landings resolve against rtm, not console.thinx.cloud.
- Plan framed the console deploy as a console-repo `thinx-staging` push. In reality the console
  images publish via the **parent** repo's CircleCI `*-registry` jobs (`console-classic-registry`,
  `vue-console-registry`), triggered by a parent `thinx-staging` push; the console repo's own `vue`
  job is branch-filtered to `thinx-console` and does not run on `thinx-staging`.

## Known follow-up (not a blocker)
- A `vue`-origin reset link points at `rtm.thinx.cloud/#/password-reset` (public_url), i.e. the
  AngularJS host, not the Vue 3 console. This is pre-existing behaviour, unchanged by the flip. If
  Vue-origin reset links should eventually land on the Vue 3 console, that is a separate, deliberate
  change (introduce `console_url` then) — out of scope for the cutover.

## Self-Check: PASSED
