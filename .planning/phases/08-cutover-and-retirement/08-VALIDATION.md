---
phase: 08-cutover-and-retirement
slug: cutover-and-retirement
status: planned
created: 2026-12-13
source: 08-RESEARCH.md (Q1-Q7) + 08-CONTEXT.md (D-08-01..04) + ROADMAP Phase 8 criteria 1-4
status_detail: PLANNED 2026-12-13 — per-requirement + per-criterion validation map for SEC-02 / CUT-02 / CUT-03. One autonomous no-production slice (08-01); the flip, pre-flip prereqs and retirement are operator-attested checkpoints (blocking-human). Window-gated retirement (08-04) must not run until the operator confirms the rollback window elapsed (D-08-02).
---

> Nyquist validation treated as enabled (config.json present; `security_enforcement` absent = enabled).
> Phase 8 is an operational cutover runbook, not buildable architecture: the parity oracle
> (`check-console-headers.js`) and the live edge probe (`console-live-headers.sh`) in the PARENT repo are
> the machine gates; the flip, rollback, window elapse and retirement are operator-attested. This file
> maps every Phase-8 requirement and ROADMAP criterion to the owning plan/task and marks each as
> machine-checked or operator-attested. Threat IDs are T-08-01..12 + the reserved T-08-SC.

# Phase 08 — Validation Architecture (Cutover & Retirement)

## Verification oracle (PARENT repo, read-only; the machine gates)

| Property | Value |
|----------|-------|
| Static CSP/header parity | `cd /Users/sychram/Repositories/thinx-api/thinx-device-api && node scripts/check-console-headers.js` -> `HEADER-PARITY OK files=4` (exit 0). Parses from `server {`, so the above-server `map` flip is invisible — this is why SEC-02 holds across the flip. `--live PATH` adds a fresh copy of the live gluster file; `--canonical PATH` swaps the canonical. |
| Live edge headers | `cd /Users/sychram/Repositories/thinx-api/thinx-device-api && bash scripts/console-live-headers.sh` -> `LIVE-HEADERS OK` (csp=1, xpcdp=none, referrer=strict-origin-when-cross-origin, permissions=exact D-14 value, 200 on / and /index.html for rtm.thinx.cloud + console.thinx.cloud). Operator runs it from a host that can reach the public URLs. |
| Image config validity | `docker run --rm --entrypoint nginx -v <new>:/etc/nginx/conf.d/default.conf:ro <thinx_vue image> -t` (D-15 step 2), against both the vue and classic images (operator, on micro). |
| Baseline at HEAD (2026-12-13) | `check-console-headers.js` = HEADER-PARITY OK files=4; all 3 in-repo lockstep copies still `default -> /usr/share/nginx/html`; `src/Dockerfile` html-next count = 0; `owner.js` reset URL = public_url-only, no console_url; `vue/Dockerfile` build-vue2 x2 + `--openssl-legacy-provider`; `vue/FREEZE.md` present. |

## Phase requirements -> plan/task map

| Req | Behaviour | Validated by | Machine / Operator | Owner plan(s).task |
|-----|-----------|--------------|--------------------|--------------------|
| SEC-02 | CSP + security headers byte-identical across the flip; no per-location add_header | `check-console-headers.js` stays HEADER-PARITY OK (map is above `server {`, invisible to the parser) + `console-live-headers.sh` LIVE-HEADERS OK before/after | Machine gate run by the operator (live probe needs the public URLs) | 08-03.1 (pre-flip baseline, machine), 08-03.2 (staging `--live`, operator-run machine), 08-03.3 (post-flip, operator-run machine) |
| SEC-02 | any CSP origin subtraction is a 4-file lockstep, parity stays green; 'unsafe-eval' stays deferred (DEFER-05) | `check-console-headers.js` green after any subtraction; decision recorded | Operator-attested decision + machine gate | 08-04.3 |
| CUT-02 | production serves Vue 3 by default with a rehearsed rollback; `legacy` cookie serves Vue 2 | staging flip+rollback rehearsal (both services) + live flip proof; map default -> html-next, `legacy` -> html | Operator-attested (live behaviour) + machine gate (parity/live headers) | 08-02.1-3 (prereqs), 08-03.2 (rehearsal), 08-03.3 (flip + rollback) |
| CUT-03 | Vue 2 retired + repo simplified after the window; ESM-only browser target documented | ESM note present (grep); retirement checklist applied; CI builds Vue 3 from the new layout | 08-01 machine-checked (grep); 08-04 operator-attested (window elapse + retirement + CI) | 08-01.1 (ESM note), 08-04.1 (window gate), 08-04.2 (retirement) |

## ROADMAP Phase 8 success criteria -> plan/task map

| # | Criterion | Validated by | Machine / Operator | Owner |
|---|-----------|--------------|--------------------|-------|
| 1 | A flip and rollback have been rehearsed on staging (swap map default and back, no rebuild) before the production flip | staging rehearsal of BOTH services + rollback, oracle green (`check-console-headers.js --live`, `console-live-headers.sh`) | Operator-attested (runs the staging rehearsal) + machine gate | 08-03.2 |
| 2 | Production serves Vue 3 by default, `legacy` serves Vue 2, live CSP/headers unchanged; 4-file lockstep; check-console-headers.js green; no per-location add_header | the exact 4-file map edit via `docker service update --force` (D-15) + `console-live-headers.sh` LIVE-HEADERS OK + `check-console-headers.js` HEADER-PARITY OK | Operator-attested (performs the live edit) + machine gate | 08-03.3 (gated by 08-02 prereqs) |
| 3 | Rollback window has recorded start+end dates and elapses with the `legacy` escape hatch intact and no unresolved parity regression | operator confirmation + ROADMAP Phase 8 notes record the dates | Operator-attested (calendar elapse cannot be machine-asserted) | 08-04.1 |
| 4 | After the window: Vue 2 stage/dist/map removed, next/ promoted into vue/, --openssl-legacy-provider dropped, README/AGENTS/runbooks updated; image builds in CI and production serves Vue 3 from the new layout | retirement checklist applied; post-deploy `check-console-headers.js` + `console-live-headers.sh` green; CI green on the new layout | Operator-attested (performs the simplification + deploy) + machine gate | 08-04.2 |

## Decision coverage (D-08-01..04)

| Decision | Where honored | Surface |
|----------|---------------|---------|
| D-08-01 (plan full phase now; land only no-production prep; retirement stays open across the gap) | 08-01 is the only autonomous slice; 08-02/03/04 are prepped runbooks applied by the operator | 08-02, 08-03, 08-04 objectives + must_haves |
| D-08-02 (rollback window = one full release cycle; escape hatch until the next release) | window gate + `legacy` hatch lifetime | 08-03.3 (hatch), 08-04.1 (window gate) must_haves |
| D-08-03 (operator pre-stages repo-first in thinx-swarm, applies via docker service update, never restart.sh / stack deploy) | the D-15 apply procedure | 08-03.3 instructions + must_haves |
| D-08-04 (ESM-only browser target, documented in README/AGENTS) | the ESM-only Supported Browsers note | 08-01 (objective, task, must_haves) |

## Operator-gated vs machine-checked summary

- **Machine-checked (autonomous, run now):** 08-01 ESM note grep; the read-only baseline gates 08-02.1 / 08-03.1 (parity + anchors); `check-console-headers.js` at HEAD.
- **Operator-attested (blocking-human, no autonomous production action):** 08-02.2 (classic-image symlink rebuild/deploy), 08-02.3 (owner.js + console_url at the flip release), 08-03.2 (staging rehearsal), 08-03.3 (live flip via docker service update), 08-04.1 (window elapse), 08-04.2 (retirement simplification), 08-04.3 (CSP subtraction decision). Each still carries a machine gate the operator runs (parity / live-headers / nginx -t).

## Package legitimacy

No new npm/pip/cargo package is installed by any Phase-8 autonomous task (08-01 is documentation; the
baseline gates are read-only). The retirement harness collapse (08-04.2) re-runs `yarn install` for the
single Vue 3 tree against its already-vetted, tracked `yarn.lock` and adds NO new package, so no new
legitimacy checkpoint is required. `T-08-SC` is retained in every plan's threat register (accept in
08-01/08-02/08-03; mitigate in 08-04 for the harness collapse).

## Scope fences carried from CONTEXT / RESEARCH

- No autonomous production action: no plan pushes, deploys, edits the live gluster file, or runs
  docker/ssh. The symlink, owner.js, lockstep map edit and retirement are operator-applied with exact
  diffs provided.
- Retirement (08-04) is window-gated (D-08-02) and must NOT run at flip time — the executor halts at the
  08-04.1 window gate until the operator confirms elapse.
- Keep plaintext device port 7442 and plain MQTT: the flip and retirement touch only the `map` /
  Vue-2 artifacts; the `/<64hex>` -> api:7442 location stays byte-identical (T-08-06, T-08-12).
- CSP unchanged in the flip release; any subtraction is retirement-only, same 4-file lockstep;
  SEC-CSP-05 stays deferred (DEFER-05). Never push to main.

## Notes / assumptions carried from research

- The flip is invisible to `check-console-headers.js` because the parser slices from `server {` and the
  `map` sits above it (RESEARCH Q4) — this is the mechanism that makes SEC-02 hold.
- The live gluster file is the source of truth; research read the `.prod` snapshot, so the operator
  confirms the live file's map default is still `html` and its non-map body matches the snapshot before
  editing (RESEARCH Q5 operator-verify; A3).
- Host mapping (`${WEB_HOSTNAME}`=rtm, `${VUE_HOSTNAME}`=console) and production `public_url`=rtm are
  from CLAUDE.md/AGENTS, not a committed `.env` — the operator confirms env at flip time (RESEARCH A1/A2).
- cdnjs/cloudfront are `[ASSUMED]` not Vue-2-only; verify against the Vue 3 bundle before any CSP
  subtraction (RESEARCH A4, 08-04.3).
