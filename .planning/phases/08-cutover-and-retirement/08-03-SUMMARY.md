---
phase: 08-cutover-and-retirement
plan: 03
subsystem: deploy
tags: [cutover, flip, nginx, map, dark-delivery, docker-service-update]
requires: ["08-02"]
provides:
  - "Vue 3 is the default console at console.thinx.cloud (production flip live)"
  - "Vue 2 escape hatch via thx_console=legacy cookie for the rollback window"
affects: [thinx-swarm/console/default.conf]
tech-stack:
  added: []
  patterns: []
key-files:
  created: []
  modified: []
key-decisions:
  - "Dark-first, then flip (operator choice). Step 1 activated the map seam with default still Vue 2 and validated Vue 3 live via the next cookie; step 2 inverted the default."
  - "Live edit mechanics: the gluster default.conf is bind-mounted by inode, so it is written in place with `cat >` (truncate+rewrite, inode preserved), never mv/cp. Applied zero-downtime with `nginx -s reload` after an in-container `nginx -t`, not `docker service update --force` (1-replica services would blip)."
  - "Map final state: default -> html-next (Vue 3); \"legacy\" -> html (Vue 2 escape hatch); \"next\" -> html-next (kept, == default; dropped at retirement)."
requirements: [CUT-01, SEC-02]
status: complete
commits: 2
actuals:
  tokens: 0
  tasks: 3
  commits: 2
metrics:
  completed: 2026-12-17
---

# Phase 8 Plan 03: The flip Summary

Made Vue 3 the default THiNX console at `console.thinx.cloud`, in two operator-gated steps, with the
map seam deferred from Phase 2 (D-07) activated live for the first time.

## What was done

### Pre-flight (all green)
- `oracle_vue_next` — the first real CI run — failed on `device-detail-leave.spec.js`; root-caused to a
  cold-cache Vite dep-reopt reload (unplugin auto-injected bootstrap-vue-next specifiers after esbuild's
  scan), fixed with `vite.config.js` `optimizeDeps.include` (24 bvn components + the BTooltip directive),
  re-verified cold (0 reloads, all specs pass). Console `9ba3672`; parent bump pushed; CI green.
- Dark/flip candidate configs both pass `check-console-headers.js --live` (HEADER-PARITY OK) and
  `nginx -t` against both the real Vue and classic images on core.

### Step 1 — dark delivery (default stays Vue 2)
- `thinx-swarm` `console/default.conf`: added the `map $cookie_thx_console $console_root` seam
  (`default → html`, `"next" → html-next`) + `location /` root → `$console_root`. Commit `181746f`,
  pushed to `thinx-swarm` origin (provenance).
- Live gluster file written in place on micro (inode preserved); `nginx -t` + `nginx -s reload` on
  both `thinx_vue` and `thinx_console` (node core), zero downtime.
- **Validated in a real browser** against live `console.thinx.cloud` + `thx_console=next`: ESM Vue 3
  build loads (`/assets/index-*.js`, no `/js/*`), `#app` mounts, login page renders, client-side
  routing works, **0 CSP violations, 0 JS errors** under the live prod CSP. Default (no cookie) still
  Vue 2; rtm unaffected; LIVE-HEADERS OK.

### Step 2 — the flip (default → Vue 3)
- `thinx-swarm` `console/default.conf`: inverted `default → html-next`, added `"legacy" → html`,
  kept `"next" → html-next`. Commit `aef9aa9`, pushed. Map-only diff; HEADER-PARITY OK; `nginx -t` OK
  on both images.
- Pre-flip backup saved on micro: `/root/console-default.conf.pre-flip-20261217T094512Z` (600 root).
- Flipped config written in place (inode preserved); `nginx -t` + `nginx -s reload` on both services.

## Verification (live, post-flip)
| URL | Cookie | Serves |
|-----|--------|--------|
| console.thinx.cloud | none | Vue 3 (`/assets/index-*.js`) |
| console.thinx.cloud | `legacy` | Vue 2 (`/js/*`) |
| console.thinx.cloud | `next` | Vue 3 |
| rtm.thinx.cloud | none / `legacy` | AngularJS |

- `console-live-headers.sh` → **LIVE-HEADERS OK** (CSP/referrer/permissions byte-identical across the
  seam; `:7442` device location untouched — 5 lines present in the live file).

## Rollback (instant, while the window is open)
Restore the pre-flip backup in place and reload:
`ssh micro → cat /root/console-default.conf.pre-flip-20261217T094512Z > /mnt/gluster/deployment/swarm/console/default.conf`,
then `nginx -s reload` on `thinx_vue` + `thinx_console`. (Or keep the flip and tell users the
`thx_console=legacy` cookie restores Vue 2 per-browser.)

## Deviations from Plan
- Used `nginx -s reload` (zero-downtime) instead of `docker service update --force` (the plan's verb);
  both re-read the same bind-mounted file, but `reload` avoids a 1-replica restart blip and the
  entrypoint re-run. `docker service update` remains the sanctioned verb for image/secret changes.
- Deploy provenance went through the **`thinx-swarm`** repo (where `console/default.conf` lives and is
  the gluster checkout's origin), not a console-repo push.

## Self-Check: PASSED
