# Phase 08 — Cutover & Retirement — CONTEXT

**Goal:** Production serves Vue 3 by default with a rehearsed rollback, and after the operator-set
rollback window Vue 2 is retired and the repo is simplified.
**Requirements:** SEC-02, CUT-02, CUT-03.
**Depends on:** Phase 07 (complete & verified 2026-12-13).

## How the flip actually works (verified in the configs)

- The dark-delivery seam is an nginx `map $cookie_thx_console $console_root` (NOT a `legacy` cookie):
  today `default → /usr/share/nginx/html` (Vue 2) and `"next" → /usr/share/nginx/html-next` (Vue 3).
  The map output is a fixed two-literal allow-list; the cookie value never reaches a filesystem path.
- **The flip (criterion 2):** invert the default to the Vue 3 root and add a Vue-2 escape-hatch cookie
  value (the "legacy escape hatch"), e.g. `default → html-next`, `"legacy" → html`. CSP and all
  security headers stay byte-identical in the flip release.
- **4-file lockstep** (edit together, same change): the live gluster file (production bind-mounts it
  over the image copy), `.planning/runbooks/swarm-configs/console-default.conf.prod` (parent repo),
  `vue/default.conf` and `src/default.conf` (services/console). `check-console-headers.js` must stay
  green; no per-`location` `add_header` may exist (they wipe the server-level headers).
- **Retirement (criteria 3-4), gated on the window end:** remove the Vue 2 stage/dist and the map,
  promote `vue/next/` into `vue/`, drop `--openssl-legacy-provider`, update README/AGENTS/runbooks;
  the image builds in CI and production serves Vue 3 from the new layout. Any CSP subtraction (origins
  only Vue 2 needed) happens only here, same 4-file lockstep. Broader CSP tightening (SEC-CSP-05)
  stays deferred (DEFER-05).

## Decisions

- **D-08-01 (approach):** Plan the FULL phase now (flip runbook + retirement checklist) and land only
  no-production prep; do NOT split retirement into a separate phase. (Operator, 2026-12-13.) The
  phase stays open across the calendar gap: plan 1 = flip (criteria 1-2), later plan(s) = retirement
  (criteria 3-4) gated on the window end.
- **D-08-02 (rollback window):** one full release cycle — the escape hatch stays until the next
  release ships, then Vue 2 may be retired. (Operator, 2026-12-13; recorded in ROADMAP Phase 7 notes.)
- **D-08-03 (gluster edit owner/window):** the operator pre-stages the edit repo-first in
  `thinx-swarm`, then applies it at the flip via `docker service update` (never restart.sh /
  docker stack deploy). (Operator, 2026-12-13.)
- **D-08-04 (browser target):** ESM-only, with a documented minimum-browser note in README/AGENTS.
  (Operator, 2026-12-13.) — this is the one standalone, no-production prep item landed now.

## Scope fences (hard)

- **No autonomous production action.** The staging rehearsal, the production flip, and the live
  verification are operator-performed. A `thinx-staging` push IS the production deploy. I plan and
  prep repo-first; I do not push, do not edit the live gluster file, do not `docker service update`.
- **Retirement is gated on the window end** (one release cycle away) — no retirement task runs now.
- **Reset-console-host fix (parent `lib/thinx/owner.js:548`)** — when Vue 3 is default, a
  `client:"vue"` password-reset redirect (`reset_console="vue"` → `/#/password-reset`) must target the
  Vue console host (`console.thinx.cloud`), not the single `app_config.public_url` (which is the
  legacy/API host `rtm.thinx.cloud`). This is PARENT-repo API code whose deploy is a production push,
  and it only matters at the flip → it is PREPPED as a task in the flip plan and applied by the
  operator as part of the flip release, NOT landed autonomously now.
- Keep plaintext device port 7442 and plain MQTT working (the console nginx proxies `/<64hex>` →
  `api:7442`; the flip must not touch that location). Never push to `main`.
- CSP unchanged in the flip release; the 4-file lockstep is mandatory; `console-live-headers.sh` /
  `check-console-headers.js` are the verification oracle.

## Research flags (for the researcher)

1. The D-15 gluster edit procedure (how the operator pre-stages in `thinx-swarm` and applies via
   `docker service update`; the exact live path of the console default.conf; the repo→micro ff-only
   flow). Sources: parent `.planning/runbooks/swarm.md`, `console-csp-source-of-truth.md`,
   `~/Repositories/thinx-swarm/docs/ops-notes/` (README index), AGENTS.md.
2. Shared-file safety for `thinx_console` (how the single console service/task serves both apps; the
   `html` vs `html-next` roots in the image; whether the gluster mount is shared across nodes).
3. Rollback ownership + mechanics (swap the map default back, no image rebuild; who, how fast).
4. The exact location/flags of `console-live-headers.sh` and `check-console-headers.js`.
