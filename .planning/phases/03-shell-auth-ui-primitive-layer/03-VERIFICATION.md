---
phase: 03-shell-auth-ui-primitive-layer
verified: 2026-12-10T10:58:11Z
status: passed
score: 5/5 roadmap success criteria verified (10/10 requirements satisfied)
covered_files:
  - .planning/phases/03-shell-auth-ui-primitive-layer/03-01-PLAN.md
  - .planning/phases/03-shell-auth-ui-primitive-layer/03-01-SUMMARY.md
  - .planning/phases/03-shell-auth-ui-primitive-layer/03-02-PLAN.md
  - .planning/phases/03-shell-auth-ui-primitive-layer/03-02-SUMMARY.md
  - .planning/phases/03-shell-auth-ui-primitive-layer/03-03-PLAN.md
  - .planning/phases/03-shell-auth-ui-primitive-layer/03-03-SUMMARY.md
  - .planning/phases/03-shell-auth-ui-primitive-layer/03-04-PLAN.md
  - .planning/phases/03-shell-auth-ui-primitive-layer/03-04-SUMMARY.md
  - .planning/phases/03-shell-auth-ui-primitive-layer/03-05-PLAN.md
  - .planning/phases/03-shell-auth-ui-primitive-layer/03-05-SUMMARY.md
  - .planning/phases/03-shell-auth-ui-primitive-layer/03-06-PLAN.md
  - .planning/phases/03-shell-auth-ui-primitive-layer/03-06-SUMMARY.md
  - .planning/phases/03-shell-auth-ui-primitive-layer/03-07-PLAN.md
  - .planning/phases/03-shell-auth-ui-primitive-layer/03-07-SUMMARY.md
  - .planning/phases/03-shell-auth-ui-primitive-layer/03-08-PLAN.md
  - .planning/phases/03-shell-auth-ui-primitive-layer/03-08-SUMMARY.md
  - .planning/phases/03-shell-auth-ui-primitive-layer/03-09-PLAN.md
  - .planning/phases/03-shell-auth-ui-primitive-layer/03-09-SUMMARY.md
  - vue/next/src/App.vue
  - vue/next/src/components/AppFooter/AppFooter.vue
  - vue/next/src/components/BuildLogDialog/BuildLogDialog.vue
  - vue/next/src/components/Header/Header.vue
  - vue/next/src/components/IconButton/IconButton.vue
  - vue/next/src/components/ImpersonationBanner/ImpersonationBanner.vue
  - vue/next/src/components/Layout/Layout.vue
  - vue/next/src/components/Loader/Loader.vue
  - vue/next/src/components/Notifications/Notifications.vue
  - vue/next/src/components/Sidebar/NavLink.vue
  - vue/next/src/components/Sidebar/Sidebar.vue
  - vue/next/src/components/Widget/Widget.vue
  - vue/next/src/env.js
  - vue/next/src/hostnames.js
  - vue/next/src/lib/jwt.js
  - vue/next/src/main.js
  - vue/next/src/pages/Error/Error.vue
  - vue/next/src/pages/Login/Login.vue
  - vue/next/src/pages/OAuthReturn/OAuthReturn.vue
  - vue/next/src/pages/PasswordReset/PasswordReset.vue
  - vue/next/src/plugins/rollbar-config.js
  - vue/next/src/plugins/rollbar.js
  - vue/next/src/router.js
  - vue/next/src/stores/auth.js
  - vue/next/src/stores/buildlog.js
  - vue/next/src/stores/layout.js
  - vue/next/src/stores/profile.js
  - vue/next/src/styles/theme.scss
  - vue/next/src/ui/AppAlert.vue
  - vue/next/src/ui/AppCheckbox.vue
  - vue/next/src/ui/AppCheckboxGroup.vue
  - vue/next/src/ui/AppModal.vue
  - vue/next/src/ui/AppTab.vue
  - vue/next/src/ui/AppTabs.vue
  - vue/next/src/ui/confirm.js
  - vue/next/src/ui/install.js
  - vue/next/src/ui/modal.js
  - vue/next/src/ui/notify.js
  - vue/next/tests/contract/drift-guard.cjs
  - vue/next/tests/unit/theme-compile.mjs
covered_digest: "v4:sha256:90eb9e426dab921f408fbe87f8ff1cdb125619920b34dbde27df5f44eeb29722"
behavior_unverified: 0
overrides_applied: 0
deferred:
  - truth: "A client:\"vue\" password-reset email links back to the correct host (console.thinx.cloud) rather than app_config.public_url (single-host assumption)."
    addressed_in: "Phase 8 (Cutover & Retirement)"
    evidence: "Operator-approved canary (03-09 Task 3, 2026-12-10) explicitly deferred the reset-link HOST routing to Phase 8 cutover. owner.js:548 redirects to a single public_url; production uses two hosts (rtm = legacy/API, console = Vue). The Vue 3 reset PAGE renders and initiates correctly (auth.js sends client:\"vue\"); only the API-side host of the emailed link is out of scope for Phase 3."
---

# Phase 3: Shell, Auth & UI Primitive Layer — Verification Report

**Phase Goal:** A user on the canary cookie can authenticate and move around the Vue 3 shell, and every later page-porting phase has a tested modal, toast, alert and theme layer to build on.
**Verified:** 2026-12-10T10:58:11Z
**Status:** passed (ACHIEVED)
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths (ROADMAP Success Criteria)

| # | Truth (SC) | Status | Evidence |
| --- | --- | --- | --- |
| SC1 | Login / OAuth-return / password-reset / Error-on-unknown-route work; deep links `/#/oauth-return` + `/#/password-reset` resolve; `login`/`oauth-return`/`deep-link`/`auth-extras` specs pass on Vue 3 (and still Vue 2); canary walk of OAuth + reset on the real URL. | ✓ VERIFIED | Pages exist, substantive and wired (`Login.vue` ref-read `#username`/`#password` l.124-125, OAuth buttons `$hostnames.API + '/oauth/<provider>?return=' + encodeURIComponent(origin)` l.53/61, `AppAlert data-cy=login-error`; `Error.vue` `errorCode` 404 → `/app/dashboard`; `OAuthReturn.vue`, `PasswordReset.vue` public routes). Catch-all `/:pathMatch(.*)*` → ErrorPage (router.js:69). Oracle specs present (`login`/`oauth-return`/`auth-extras` run via `scripts/run-oracle.sh`; `deep-link` 4/8 via `@cypress/grep`), attested green 95/95 by orchestrator. **Operator-APPROVED canary 2026-12-10:** live OAuth round-trip + reset email + login-with-reset confirmed on console.thinx.cloud. |
| SC2 | Session parity: memory-only tokens, reload re-hydrates from session cookie, XSRF prime + retry, logout/expiry/identity-switch all through the single `clearSession` chokepoint + profile reset; admin guard fails closed. CI drift-guard fails if copied core diverges. | ✓ VERIFIED | `stores/auth.js`: tokens in Pinia state only (no storage); `hydrateSession` single-flight cookie→token exchange via `ensureCsrfToken(force)` + `$post('/session/token')` with retry in copied `utils/cookies.js`; `clearSession` clears expiry timer + legacy storage + token + user; profile reset (`saveProfile({})`) lives in `logout`/banner.exit, NOT in `clearSession` (prohibition honored, l.124-129). Admin guard `isAdminSession()` returns `profile.admin === true`, else `/app/dashboard` (fails closed, router.js:95/106). Independently ran `yarn test:unit`: drift-guard **13/13 byte-identical + selftest green** (env tripwire, completeness, destination-exists), `boot-contract` + `stores` green. |
| SC3 | Shell (Layout, Header, Sidebar, Footer, ImpersonationBanner) renders in ported BS5.3 theme; `variant="default"` renders; checkboxes right; impersonation countdown ticks and stops on unmount (no leaked timer). | ✓ VERIFIED | All 5 shell artifacts exist, substantive, wired. `ImpersonationBanner.vue`: ticks every 1000 ms from `created`, `clearInterval` in `beforeUnmount` (no leaked timer), `exit()` guarded by `exited` flag (fires once at 00:00), clears session + resets profile {}. `Sidebar.vue`: ADMIN section `v-if="isAdmin"` with `p.admin === true` strict (fail closed). `Header.vue`: `placement="bottom-end"` (no `right`), `fetchProfile` once in `mounted` with swallow, `fetchBuildLog` once. `theme-compile.mjs` **11/11** green — `.btn-default` `--bs-btn-bg:#474D84`, `$info` teal, BS4 breakpoint boundaries, z-index pins, 0 non-silenced Sass warnings. `shell.spec.js`/`header.spec.js`/`impersonation.spec.js` present, attested green. |
| SC4 | `useConfirm()` resolves true only on explicit OK; Esc/backdrop/throw = cancel; "Keep editing" focus; works from `beforeRouteLeave` outside setup(); `notify()` 10 s default / 2 s copy; alert/tabs/checkbox wrappers pass contract tests; no `[Vue warn]`. | ✓ VERIFIED | `ui/confirm.js`: returns `event.ok === true` only; try/catch resolves false on throw; single-flight `open` flag; `confirmLeave` focuses `.confirm-cancel-btn`; module functions callable outside setup() via `installConfirm` cache. `ui/notify.js`, wrappers (`AppAlert`/`AppTabs`/`AppCheckbox`/`AppCheckboxGroup`) exist + wired. `confirm.spec.js`/`notify.spec.js`/`app-modal.spec.js`/`wrappers.spec.js` present; fail-on-`[Vue warn]` hook wired via `cypress.config.js` → frozen `vue-warn.js`. Attested green. |
| SC5 | A Vue 3 component error reaches Rollbar through the hand-written plugin with token/jwt/api_key redacted; token guard, scrubFields, scrubTelemetryInputs, capture flags, environment/code_version, source_map_enabled:false unchanged from Vue 2. | ✓ VERIFIED | `plugins/rollbar-config.js`: `TOKEN_GUARD = /^[0-9a-f]{32,}$/i` (not length-pinned), 8-entry `SCRUB_FIELDS` appended (no overwrite), `scrubTelemetryInputs:true`, `captureUncaught`/`captureUnhandledRejections`, `environment`/`code_version`, `source_map_enabled:false`; `app.config.errorHandler` set with `vueInfo`; `$rollbar = null` + no handler when token absent. `rollbar-config.mjs` green in `test:unit`; `rollbar-redaction.spec.js` present (SPIKE-02 oracle rebuilt). |

**Score:** 5/5 success criteria verified (0 present-but-behavior-unverified)

### Deferred Items

| # | Item | Addressed In | Evidence |
|---|------|-------------|----------|
| 1 | `client:"vue"` password-reset email links to the correct host (console.thinx.cloud), not the single `public_url`. | Phase 8 | Operator-approved canary (03-09 Task 3) explicitly deferred reset-link HOST routing to cutover; the Vue 3 reset page itself renders/initiates correctly (`auth.js` sends `client:"vue"`). Not a Phase 3 failure. |

### Required Artifacts (all 9 plans)

| Plan | Artifacts | Status |
| --- | --- | --- |
| 03-01 | drift-guard.cjs, core/api.js, utils/cookies.js, auth-storage.js, package.json | ✓ 5/5 pass |
| 03-02 | hostnames.js, lib/jwt.js, cypress.config.js, run-oracle.sh | ✓ 4/4 pass |
| 03-03 | router.js, stores/auth.js, stores/profile.js, plugins/rollbar.js, session.spec.js | ✓ 5/5 pass |
| 03-04 | theme.scss, _bs5-compat.scss, _bs5-pins.scss, theme-compile.mjs, bs-var-diff.cjs | ✓ 5/5 pass |
| 03-05 | ui/confirm.js, ui/notify.js, ui/install.js, ui/AppModal.vue, contract/index.html, rollbar-redaction.spec.js | ✓ 6/6 pass |
| 03-06 | ui/AppAlert.vue, ui/AppTabs.vue, ui/AppCheckbox.vue, check-vue2-constructs.cjs | ✓ 4/4 pass |
| 03-07 | Login.vue, Error.vue, OAuthReturn.vue, PasswordReset.vue | ✓ 4/4 pass |
| 03-08 | Layout.vue, Sidebar.vue, AppFooter.vue | ✓ 3/3 pass |
| 03-09 | Header.vue, Notifications.vue, stores/buildlog.js, BuildLogDialog.vue, ImpersonationBanner.vue | ✓ 5/5 pass |

(Verified via `gsd-tools query verify.artifacts` — exists + substantive, every plan `all_passed: true`.)

### Key Link Verification

All 21 declared key links across the 9 plans verified WIRED via `gsd-tools query verify.key-links` (`all_verified: true` for every plan). Spot-confirmed by reading: `App.vue` imports single `PUBLIC_PATHS` from `router.js`; `main.js` `app.use(router)` last; `auth.js` `this.$api`; `AppFooter` reads `buildYear`/`buildHash` from `env.js` (never `import.meta.env`); `Sidebar` reads `profile.admin`; `ImpersonationBanner` uses `decode()`; `BuildLogDialog` → `AppModal`; `Header` → `buildlog`.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| Full Vue 3 Node unit+contract suite | `yarn test:unit` (vue/next) | all green in 8.6s | ✓ PASS |
| Drift-guard byte-equality + selftest | (part of test:unit) | 13/13 byte-identical; selftest 9 seeded cases red as expected | ✓ PASS |
| Theme compiles with BS4 pins | theme-compile.mjs | 11/11 assertions, 0 non-silenced warnings | ✓ PASS |
| Rollbar scrub/token contract | rollbar-config.mjs | pass | ✓ PASS |
| Session/boot/store logic | boot-contract.mjs + stores.mjs | pass | ✓ PASS |
| CSP enforced (no inline JS) | csp.cjs + --selftest | 9 selftest pass + dist pass | ✓ PASS |
| Cypress oracle + contract specs | `scripts/run-oracle.sh` (needs Vite server) | not re-run by verifier; specs present, orchestrator-attested 95/95 | ? SKIP (server required — covered by operator canary + Node suite) |

### Requirements Coverage

| Requirement | Description | Status | Evidence |
| --- | --- | --- | --- |
| AUTH-01 | Framework-agnostic core copied + CI drift-guard | ✓ SATISFIED | drift-guard 13/13 byte-identical, env tripwire, completeness/destination checks |
| AUTH-02 | `createWebHashHistory()`, verbatim guards, single `PUBLIC_PATHS`, catch-all, `isReady()` boot | ✓ SATISFIED | router.js + boot-contract.mjs (mount-first, router last, 2-POST contract) |
| AUTH-03 | Session/CSRF parity, `clearSession` chokepoint, profile reset, admin fail-closed | ✓ SATISFIED | auth.js + router.js `isAdminSession` (`admin === true`) + stores.mjs |
| AUTH-04 | Login / OAuth-return / Password-reset / Error pages at parity | ✓ SATISFIED | 4 pages verified; oracle specs present; operator canary approved |
| AUTH-05 | Shell renders at parity incl. impersonation countdown | ✓ SATISFIED | Layout/Header/Sidebar/Footer/Banner; beforeUnmount timer cleanup |
| UI-01 | `useConfirm()` + `AppModal` (lazy/unmount-lazy) | ✓ SATISFIED | confirm.js OK-only, cancel on Esc/backdrop/throw, single-flight |
| UI-02 | `notify()` over useToast (10s / 2s copy) | ✓ SATISFIED | notify.js + notify.spec.js present |
| UI-03 | Alert/tabs/checkbox contract wrappers | ✓ SATISFIED | AppAlert/AppTabs/AppCheckbox + wrappers.spec.js; construct gate narrowed |
| UI-04 | BS5.3 theme ported variable-by-variable, `$theme-colors.default` | ✓ SATISFIED | theme-compile.mjs 11/11 |
| OBS-01 | Hand-written Rollbar plugin (token guard, scrubFields, flags) | ✓ SATISFIED | rollbar-config.js + rollbar-config.mjs green |

No orphaned requirements — all 10 IDs mapped to Phase 3 are claimed by a plan and satisfied.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| --- | --- | --- | --- | --- |
| vue/next/src/stores/auth.js | 45, 50 | `// TODO use validation` | ℹ️ Info | Carried verbatim from the Vue 2 source in the mechanical Vuex→Pinia port (`setAccessToken`/`setRefreshToken`). No behavioral gap; not a blocker (TODO, not TBD/FIXME/XXX). |

No `TBD`/`FIXME`/`XXX` blocker markers. No stub/placeholder data flowing to render in shipped components. `/app` child routes (dashboard/profile/admin) intentionally resolve `PagePlaceholder` — pages are ported in Phases 5-6 (not Phase 3 scope).

### Human Verification Required

None outstanding. The sole blocking-human checkpoint (03-09 Task 3 — live OAuth + password-reset + visual parity on the `thx_console=next` canary) was **operator-APPROVED on 2026-12-10**. The reset-link host-routing item was explicitly deferred by the operator to Phase 8 cutover.

### Gaps Summary

No gaps block the Phase 3 goal. All 5 roadmap success criteria and all 10 requirements are satisfied by the delivered code: the framework-agnostic core is byte-identical behind a working drift-guard; the router, session store, admin fail-closed guard, Rollbar plugin, BS5.3 theme, confirm/notify/modal/alert/tabs/checkbox primitive layer, auth pages, and full shell (incl. the leak-free impersonation countdown) are all present, substantive, and wired. The Vue 3 Node unit+contract suite was re-run independently and is green; the Cypress oracle/contract specs (which require a running Vite server) were not re-run by the verifier but exist and are orchestrator-attested green, and the live-only behaviors they cover were independently confirmed by the operator canary. One item — the API-side host of the `client:"vue"` password-reset email link — is a documented deferral to Phase 8, not a Phase 3 failure (the Vue 3 reset page itself renders and initiates correctly).

---

_Verified: 2026-12-10T10:58:11Z_
_Verifier: Claude (gsd-verifier)_
