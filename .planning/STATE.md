---
gsd_state_version: "1.0"
milestone: v2.0
milestone_name: Vue 3.5 Migration
current_phase: 8
current_phase_name: Cutover & Retirement
status: flip-live-rollback-window-open
stopped_at: THE FLIP IS LIVE (2026-12-17). 08-01/02/03 done; Vue 3 is the default console at console.thinx.cloud (Vue 2 via thx_console=legacy). Only 08-04 (retirement) remains — window-gated, one release cycle away — so the milestone still cannot auto-complete.
last_updated: "2026-12-17T09:50:00.000Z"
last_activity: 2026-12-17
last_activity_desc: Dark-first cutover executed and verified live — dark delivery validated in a real browser (0 CSP violations), then the map default flipped to Vue 3; LIVE-HEADERS OK; rollback point saved on micro. owner.js console_url change found superseded (public_url=rtm model is flip-safe); no API redeploy.
state_head: 9ba3672
progress:
  total_phases: 8
  completed_phases: 7
  total_plans: 64
  completed_plans: 63
  percent: 88
---

# Project State

## Project Reference

See: `.planning/PROJECT.md` (updated 2026-12-03 after Phase 01)

**Core value:** Device owners can fully manage their IoT fleet through the Vue console without ever needing the legacy AngularJS UI.
**Current focus:** Phase 07 — Parity Sweep & Hardening

## Current Position

Phase: 8 — Cutover & Retirement
Plan: 08-04 (retirement — DEFERRED, window-gated; one release cycle away)
Status: THE FLIP IS LIVE (2026-12-17). 08-01 ✓, 08-02 ✓ (symlink deployed; owner.js console_url superseded), 08-03 ✓ (dark-first cutover → default flipped to Vue 3). Vue 3 is now the default console at console.thinx.cloud; Vue 2 reachable via `thx_console=legacy` for the rollback window. LIVE-HEADERS OK; rollback point `/root/console-default.conf.pre-flip-20261217T094512Z` on micro. The milestone is NOT complete: only retirement (08-04) remains and it is gated on the one-release-cycle window.
Last activity: 2026-12-17 — executed + verified the production cutover (dark delivery browser-validated, then flipped); see 08-02-SUMMARY / 08-03-SUMMARY

Rollback-window opened: 2026-12-17T09:45Z (flip reload). Instant revert = restore the pre-flip backup in place + `nginx -s reload` both services (see 08-03-SUMMARY § Rollback). 08-04 retirement must not run until this window is deemed closed.

Phase 8 plan set (operator runbook, nothing pushed):
- 08-01 ✓ ESM-only browser-target note (README + parent AGENTS.md); baseline Chrome/Edge 111, Firefox 114, Safari 16.4
- 08-02 ✓ DONE: (1) `html-next → html` symlink in the CLASSIC src/Dockerfile deployed (console `11f55b7`), clearing the shared-mount 404 blocker; (2) reset-console-host fix NOT needed — deployed owner.js already uses the single-host `public_url` model (public_url=rtm, flip-safe); the `console_url` plan item is superseded. See 08-02-SUMMARY.
- 08-03 ✓ DONE (2026-12-17): dark-first cutover. Dark delivery (map seam, default still Vue 2) activated + browser-validated live via the `next` cookie (0 CSP violations), then the map default flipped to Vue 3 with `"legacy"→html` added. Provenance in `thinx-swarm` (`181746f` dark, `aef9aa9` flip); live gluster file written in place (inode preserved) + `nginx -s reload` both services. LIVE-HEADERS OK. See 08-03-SUMMARY.
- 08-04 ⏳ OPERATOR retirement (DEFERRED, window-gated): after the one-release-cycle window elapses, remove the Vue 2 stage/dist + map, promote vue/next/→vue/, drop --openssl-legacy-provider, delete freeze machinery, update docs; CSP subtraction stays deferred (SEC-CSP-05/DEFER-05)

Delivered this phase (all locally green, nothing pushed):
- 07-01 both-apps parity: 18 shared specs green on Vue 2 AND Vue 3 (95 pass / 10 credential-gated pending / 0 fail each), construct gate clean, run-parity.sh + PARITY.md
- 07-02 Rollbar payload-shape: authorization fully masked (no Bearer, no length correlation), url keeps non-secret params; no real leak
- 07-03 pixelmatch@8.0.0 (ISC, ESM-only) + pngjs@7.0.0 (MIT) installed exact-pinned --ignore-scripts; pins.cjs P7 (31 pinned)
- 07-04 CSP smoke: 5 scenes under exact prod CSP, zero securitypolicyviolation, __vue_app__ probe, 3 positive controls fire; dist-contract entry-origin assertion
- 07-05 browser computed-style contrast spec + FIX: found + fixed a real BS4->BS5 WCAG AA regression on odd striped flagged History rows (table-danger 1.32->9.12, table-warning 1.18->7.71); KNOWN_DEFECTS emptied; badge delta accepted as parity-faithful
- 07-06 perf budget re-baselined to the real Vite layout (test:perf green; chart.js-in-entry lazy-load noted as a follow-up)
- 07-07 ESM screenshot-diff harness: 27 routes diffed both apps, 0 hard failures; report + diff PNGs (gitignored)

07-07 observations for the operator's visual review: transformer-editor 32.5% (Vue 2 shows a spurious "unsaved changes" banner on a freshly-loaded transformer that Vue 3 does not — a parity call; plus CodeMirror 6 styling); rsakeys 9.7%, modal-rsakey-rename 7.0%, dashboard 6.7%.

Progress: [█████████░] 88% (Phase 7 buildable done; phase completion gated on operator sign-off)

## Performance Metrics

**Velocity:**
- Total plans completed: 58
- Average duration: -
- Total execution time: 0.0 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01 | 13 | - | - |
| 3 | 9 | - | - |
| 04 | 6 | - | - |
| 05 | 10 | - | - |
| 06 | 11 | - | - |
| 07 | 9 | - | - |

*Updated after each plan completion*
**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 01 P01 | 12min | 2 tasks | 1 files |
| Phase 01 P02 | 10min | 1 tasks | 1 files |
| Phase 01 P02 | ~15 min | 2 tasks | 2 files |
| Phase 01 P03 | 20min | 3 tasks | 1 files |
| Phase 01 P05 | 25min | 2 tasks | 15 files |
| Phase 01 P06 | 20min | 2 tasks | 7 files |
| Phase 01 P04 | ~1h 20m | 4 tasks | 1 files |
| Phase 01 P07 | 35min | 3 tasks | 12 files |
| Phase 01 P08 | ~2h | 3 tasks | 26 files |
| Phase 01 P09 | 25min | 3 tasks | 8 files |
| Phase 01 P10 | 40min | 3 tasks | 14 files |
| Phase 01 P13 | 25min | 2 tasks | 10 files |
| Phase 04 P01 | 12min | 2 tasks | 8 files |

## Milestones

- ✅ **v1.999 Vue Console Feature-Parity GA** (shipped 2026-05-27): `.planning/MILESTONES.md`, `.planning/milestones/v1.999-ROADMAP.md`
- 🚧 **v2.0 Vue 3.5 Migration** (started 2026-11-23): `.planning/ROADMAP.md`, `.planning/REQUIREMENTS.md`, `.planning/research/SUMMARY.md`

## Accumulated Context

### Decisions

Full log in PROJECT.md Key Decisions. Recent decisions affecting v2.0:

- [v2.0]: Rewrite-at-parity on Vue 3.5 + Vite in `vue/next/` (Approach C strangler, no `@vue/compat`); Vue 2 frozen to security-only.
- [v2.0]: Whole-app cutover via cookie-gated nginx `map` over one dual-dist image (hash router rules out `location` strangling). Vue 3 ships dark from Phase 2.
- [v2.0]: Phases 1-8 renumbered fresh. Research "Phase 4" view groups split into Roadmap Phases 5 (fleet: CRUD, Devices, Detail) and 6 (History, Profile/Admin, Transformers, Dashboard) to isolate the two research-flagged pages and keep 2-5 criteria per phase.
- [v2.0]: TEST-03, SEC-01 and STATE-01 are owned by Phases 7, 7 and 4 respectively; their groundwork lands earlier (Phase 1 gates, Phase 2-3 build/CSP, Phase 3 shell stores).
- [Phase 01]: Phase 1 must be re-planned against production ff1c41c: keep @amcharts/amcharts4(+geodata) (live DeviceMap.vue on Dashboard+DeviceDetail); only pages/Visits/components/Map demo is dead; fix view->pages paths; post-deploy symbol-gone proof uses apexcharts/v-calendar/vc-container + confirm-ok, never amcharts; anchor baseline on ff1c41c. Plan 01-01 Task 2 (scripts/check-bundle-symbols.cjs, scripts/ci-image-run.sh) already committed & tree-independent.
- [Phase 01]: vue2-baseline annotated tag created locally on production ff1c41c (diff gate: only 3 tooling files differ); push gated on operator (01-01 Task 3).
- [Phase 01]: Plan 01-02: SPIKE-05 packet keeps amCharts4(+geodata), DeviceMap.vue and the d3-color pin; CLEAN-01 = 9 files + 4 deps. D13 is now 20 local commits (signed, fast-forward), not 12. Operator go/no-go pending.
- [Phase 01]: SPIKE-05 approve-core: CLEAN-01 deletes 9 files + 4 deps only; amCharts4, DeviceMap.vue, deviceGeo.js, d3-color pin kept; extra orphans deferred
- [Phase 01]: D12 adopted: new Vue 3 device-map requirement (Device Detail Phase 5, Dashboard Phase 6), amCharts 4 via lazy imports; CSP hosts unchanged in Phase 1
- [Phase 01]: SPIKE-04: ESM-only Vite build, plugin-legacy rejected (4 inline scripts vs prod CSP); NODE_ENV=production on the build command only; envPrefix stays VUE_APP_
- [Phase 01]: SPIKE-03: pinia@4.1.0 needs @vue/devtools-api@8.2.1 as explicit dependency; pinia@3.0.4 fallback not needed
- [Phase 01]: SPIKE-04 addendum: amCharts 4 via lazy imports works under Vite 8; exclude pdfmake/xlsx/canvg with an importer-scoped resolveId plugin (about 1.0 MB raw lazy device-map chunks)
- [Phase 01]: 01-05: CLEAN-01 deleted core 9 dead files + 4 deps; amCharts 4, DeviceMap, deviceGeo and d3-color pin kept and guarded by dead-code-guard.cjs; extra orphans stay deferred
- [Phase 01]: 01-06: template filters converted to same-body methods (not computed); guard detects filters via compiled _f() calls
- [Phase 01]: SPIKE-01 GO: bootstrap-vue-next 1.2.4 with createBootstrap() + BApp + app.runWithContext(useModal) works from a router guard; port hide as hide(undefined, id); declarative b-modal show/hide by id need get(id) or v-model
- [Phase 01]: SPIKE-02 GO: rollbar 4.2.0/4.2.1 redact identically to 2.26.5 under the verbatim main.js options, negative control leaks; adopt rollbar@4.2.1 exact for OBS-01 (STACK pinned 4.2.0)
- [Phase 01]: 01-07: Cypress 16.3.0 on Vue 2; TS Cypress files converted to JS (typescript stays ~4.5.5); skip gates via Cypress.expose booleans, secrets via cy.env
- [Phase 01]: 01-08: cy.confirmOk/confirmCancel wait for the enclosing button to be enabled (BV disables msgBox buttons while transitioning; a click on the data-cy span inside a disabled button is silently swallowed)
- [Phase 01]: 01-08: unit-test mocks normalise VNode confirm titles to text; never assert directly on a VNode (a failed equality prints its circular tree and OOMs)
- [Phase 01]: 01-09: History panes are data-cy wrapper divs inside each b-tab; tabs use title-link-attributes
- [Phase 01]: 01-10: warn gate ships enforcing (FAIL_ON_VUE_WARN unset enforces); suite total pinned at 104 tests / 0 failing / 10 skipped
- [Phase 01]: 01-10: construct gate default next/src enforces, explicit --root is report-only unless --enforce
- [Phase 01]: 01-13: Enviros delete confirm covered by one new test inside enviros.spec.js (suite now 105/95/10); Apikeys/Channels have no spec and Repositories has no delete confirm, none invented
- [Phase 04]: 04-01: vitest@5.1.2 approved and pinned; local installs need --ignore-engines (Node 25.1); apikeys row shaping stays inlined (no shared helper)

### Pending Todos

None yet.

### Blockers/Concerns

- [Phase 2]: Spike verdicts in (Phase 01): pin bootstrap-vue-next 1.2.4 (SPIKE-01) and pinia 4.1.0 + explicit @vue/devtools-api 8.2.1 (SPIKE-03); apply when Phase 2 sets toolchain deps.
- [Phase 7-8]: Rollback window length (suggested at least 7 days), gluster-file ownership and the browser target are undecided operator calls.
- [Docs — RESOLVED in Phase 4]: the 14-vs-17 Vuex-module question is settled — 14 modules are registered; "17" counted files in `store/`. Phase 4 ported all 10 remaining modules (4 shipped in Phase 3); the V11 structure gate asserts exactly the 14 `defineStore` ids (plus `build`). REQUIREMENTS.md's 39-vs-50 count wording is still loose but non-blocking.
- [Phase 5 — Security / UNREG-01]: the admin router guard is bypassable with a mixed-case URL (`/app/ADMIN/users`): `router.js:100,105` use case-sensitive `startsWith('/app'/'/app/admin')` while vue-router matches case-insensitively (no `sensitive: true`). Non-blocking for Phase 4 (UI-only; API enforces admin via `requireAdmin` 403; `admin/users` is a `PagePlaceholder`). INHERITED from Phase 3 (9e3c9d3) and present in the live Vue 2 router (`vue/src/Routes.js:179,184`). Fix WHEN Phase 5 ports the admin pages: decide from `to.matched`/route meta or set `sensitive: true`, and add a mixed-case spec. See 04-SECURITY.md UNREG-01.
- [Phase 5 — Security / UNREG-01 — RESOLVED]: fixed in 05-02 — the router guard now decides auth/admin from `to.matched` + route meta (`requiresAuth` on `/app`, `admin` on `admin/users`), not case-sensitive `to.path.startsWith`; `/APP/...` and `/app/ADMIN/...` can no longer skip a gate. `admin-guard.spec.js` adds the mixed-case cases (23/23). Security audit SECURED 17/17, threats_open 0 (05-SECURITY.md).
- [Phase 6 — Test coverage / WR-02 — RESOLVED]: Admin Users was ported in 06-03/06-05 with the `users() { return this.getUsers() || []; }` guard kept, and an empty-success spec case pins it (`{success:true}` → zero rows, "No users.", no `.alert-danger`). Verified by the security audit (T-06-09 CLOSED) and nyquist. See 06-SECURITY.md, 04-REVIEW.md WR-02.
- [Phase 5 — COMPLETE 2026-12-12]: all 10 plans shipped; 8 requirements (MGMT-01..05, DEV-01/02/03) Complete. Gates: nyquist VALIDATED (+device-geo.spec.js → 242 vitest/16 files), security SECURED 17/17, UI 24/24, code-review 0 blocker/0 high, verifier PASS 4/4 criteria. 4 new deps (dayjs 1.11.23, d3-color 3.1.0, @amcharts/amcharts4 4.10.40, @amcharts/amcharts4-geodata 4.1.32) installed exact-pinned behind the operator-approved blocking-human checkpoint; pins.cjs P5 enforces them.
- [Phase 5 → Phase 6 — CI gate — RESOLVED locally]: Phase 6 filled every Phase-6 page (History, Profile, AdminUsers, Transformers, Dashboard), so the 7 formerly-red shared cases are green locally (device-map Dashboard×2 4/4, deep-link 8/8). The full `oracle_vue_next` set runs green end-to-end locally: own 23 files/323, Phase-5 shared 46, Phase-6 shared 32 passing + 4 self-skipping admin cases (no live `CYPRESS_ADMIN_USER/PASS`). See the Phase 6→7 CI carry-in below for the remaining actual-CI-run item.
- [Phase 6 → Phase 7 — CI gate (carry-in)]: `thinx-staging` is ~125 commits ahead of origin, so `oracle_vue_next` has NOT actually run in CI on any of this work — all green is LOCAL. Phase 7 owns the both-apps CI confirmation: push (a staging push IS the prod deploy — operator-gated) and confirm the gate green in CircleCI before Phase 8 cutover. The 4 self-skipping admin.spec.js cases need live admin creds in CI (environment limitation; local admin-impersonation.spec.js + profile-admin-local.spec.js carry the proof).
- [Phase 5 → Phase 7 — carry-ins (non-blocking, parity-preserved)]: fold into the Phase 7 hardening/parity sweep, each as a `Vue2-Freeze: parity-fix` only if it diverges from frozen: (1) **M-01** List.vue keeps stale internal `selectedItems` after a delete (no datasource-prune watcher) → header "select all" can mis-render + a later tick inflates the Delete(N) count; this is FAITHFUL PARITY — frozen `vue/src/components/List/List.vue` is identical; page-level `selectedUdids` IS pruned. (2) **L-01** DeviceDetail→DeviceDetail (udid param change) reuses the component so the unsaved-transformers `beforeRouteLeave` is skipped; add a `beforeRouteUpdate` mirror (narrow exposure, no in-app direct link). (3) **L-02** Devices `buildDevice`/revoke set `message`/`error` without clearing the other (DeviceDetail clears both). (4) **N-01** dead `countOccurrences()` + stale TODO in List.vue. (5) **Cold-cache Vite flake**: first Device Detail load on a cold cache optimizes `bootstrap-vue-next/.../BFormTags` and reloads once (one Cypress retry; add `optimizeDeps.include` in vite.config.js). (6) **UI nits**: dead `ok-title`/`ok-variant` on the Devices transfer modal (Devices.vue:267); verify the Devices load-failure empty-state-with-error-alert against frozen Devices.vue; the Phase-7 screenshot-diff is the authoritative visual gate (icon-picker overflow, raw `.abc-checkbox` sites). See 05-REVIEW.md, 05-UI-REVIEW.md.
- [Phase 6 — COMPLETE 2026-12-12]: all 10 plans + 06-11 gap-closure shipped; 7 requirements (HIST-01, PROF-01, PROF-02, XFORM-01/02, DASH-01/02) Complete. Gates: code-review 0 blocker/0 high, security SECURED 16/16 (T-06-08 impersonation identity-reset invariant verified; WR-01 audit/build-store residue closed in 06-11/cc4e6bd), UI PASS 21/24, nyquist VALIDATED 0 gaps, regression clean (vitest 289/18 files + build green), verifier PASS 12/12 must-haves. 7 new deps installed exact-pinned behind two operator-approved blocking-human checkpoints: CM6 (@codemirror/{state 6.7.6, view 6.44.3, commands 6.11.2, language 6.13.1, lang-javascript 6.2.5}) + chart.js 4.6.3 + vue-chartjs 5.3.7; pins.cjs P6 enforces them (29 pins) + a CM6 single-copy check + vite resolve.dedupe.
- [Phase 6 → Phase 7 — carry-ins (non-blocking, parity-preserved)]: fold into the Phase 7 hardening/parity sweep: (1) **PROF-04** non-admin negative + **DASH-04** zip download (OPS-builder-broken) → the documented manual walks ("no worse than Vue 2"); (2) **UI consistency nit**: a hardcoded `#2477FF` focus ring at `History.vue:484` (appears net-new vs frozen) + inline `rgba(0,0,0,0.25)`/`#ddd` → theme tokens; the `#3598dc` chart colour is the allowed frozen dataset colour (UI-SPEC §6d). (3) **a11y parity debt** (D-01 forbids "improving" in-phase): `bg-warning`+white metric card WCAG contrast; `CheckinsTimeline` canvas has no text/`role=img` alt; CodeMirror `indentWithTab` tab-trap (Esc-then-Tab mitigates) + unlabeled `transformer-editor-body`. (4) **XFORM-01 wording**: the req text says "dedicated endpoints" but the store reads/writes `info.transformers` via `/profile` at parity with frozen — reword the requirement, not the code. (5) **Dead import**: `router.js` still imports `PagePlaceholder` (unused after 06-10) → the Phase-8 cutover cleanup removes it. (6) **Future hardening candidate**: an enter-time reset of ALL impersonation data stores (devices/apikeys/repositories/rsakeys/stats) beyond the token/profile/users/audit/build already reset — see 06-SECURITY.md INFO-01. See 06-REVIEW.md, 06-UI-REVIEW.md, 06-SECURITY.md.
- [Housekeeping]: `.planning/state.json` is stale (still lists the 11 v1.999 phases). It is per-session, gitignored and regenerated by gsd tooling. v1.999's `.planning/phase-N` directories are still at the planning root; the roadmap analyzer ignores them (no collision with v2.0 phase numbers).
- [Phase 01 — RESOLVED] The 2026-11-30 HALT (Phase 1 planned against stale b9b0b10; production ff1c41c ships a live amCharts device map) was resolved: re-anchored to ff1c41c, re-planned, executed, deployed (console e934084), and the served-bundle symbol proof confirms the device map is live and the dead libs gone.

### Quick Tasks Completed

| # | Description | Date | Commit | Directory |
|---|-------------|------|--------|-----------|
| 261209-wvz | support the esp-idf platform in the Vue console UI (issue #589) | 2026-12-09 | 990882a | [261209-wvz-support-esp-idf-platform-in-vue-console-](./quick/261209-wvz-support-esp-idf-platform-in-vue-console-/) |

## Deferred Items

Items acknowledged and deferred at milestone close, most recent first:

| Category | Item | Status | Deferred At | Milestone |
|----------|------|--------|-------------|-----------|
| carry-over | DASH-04 zip-download walk (blocked on `OPS-builder-broken`) | Deferred | 2026-05-27 | v1.999 |
| carry-over | PROF-04 non-admin negative case (needs a non-admin account) | Deferred | 2026-05-27 | v1.999 |

## Cross-Project Touchpoints

- **Parent monorepo** (`thinx-device-api`, two levels up from this submodule): Vue console is a submodule. Deploy unit is a submodule bump pushed to the parent's `thinx-staging` (a push is the production deploy). Parent `AGENTS.md` holds ssh, deploy-flow and nginx/CSP lockstep rules; read it before Phase 2 and Phase 8.
- **Gluster `default.conf`** is shared with legacy `thinx_console`; edit in 4-file lockstep (see ROADMAP hard constraints).
- **`.planning/v1.x-backlog.md`**: v1.x candidates, out of scope for v2.0.

## Session Continuity

Last session: 2026-12-17
Stopped at: THE FLIP IS LIVE — 08-01/02/03 done; only 08-04 (retirement) remains, window-gated
Resume file: None

**Next action (v2.0):** nothing to run now — the production cutover is complete and verified; the
rollback window (opened 2026-12-17T09:45Z) is observing. When the operator deems the window closed
(one release cycle, Vue 3 default stable, no need for the `legacy` escape hatch), execute **08-04 —
retirement** (DEFERRED): remove the Vue 2 stage/dist + the map seam, promote `vue/next/ → vue/`, drop
`--openssl-legacy-provider`, delete the freeze machinery, update docs; CSP subtraction stays deferred
(SEC-CSP-05/DEFER-05). Only after 08-04 does the milestone complete. Do NOT run 08-04 while the
rollback window is open.

(Historical Phase-01 resume detail retained below.)

Phase 01 state:
- All 13 plans complete. Production deploy live and proven (console e934084, image …5a8c3504; served-bundle symbol proof passed).
- gsd-verifier: human_needed, 9/9 must-haves verified (CLEAN-01/02/03, SPIKE-01..05, TEST-01). 01-VERIFICATION.md committed.
- Code review (advisory, freeze guard): 0 critical, 2 warning, 4 info — all open follow-ups in 01-REVIEW-DISPOSITION.md (WR-01 --full-history merge-prune; WR-02 strict pre-push blocks tag-less clones). Not applied (would churn the shipped vue2-frozen baseline).
- Sole open item: operator visual confirmation the amCharts device map renders on console.thinx.cloud Dashboard + Device Detail (01-UAT.md).

Next action: operator runs `/gsd-verify-work 01` to tick the one UAT item; verify-work then auto-marks Phase 01 complete and transitions to Phase 02. Do NOT run phase.complete manually from the human_needed branch. Advisory follow-ups available but not blocking: /gsd-secure-phase 01, /gsd-validate-phase 01, /gsd-ui-review 01, and the 2 freeze-guard warnings (fold into the next vue/ change as a Vue2-Freeze: parity-fix).
