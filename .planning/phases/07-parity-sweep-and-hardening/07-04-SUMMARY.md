---
phase: 07-parity-sweep-and-hardening
plan: 04
subsystem: security-testing
tags: [csp, securitypolicyviolation, cypress, dist-contract, rollbar, sec-01]
requires: []
provides:
  - SEC-01 browser smoke - the built Vue 3 dist served under the exact vue/default.conf CSP, zero violations on five scenes
  - serve-dist-csp.mjs and run-csp-smoke.sh (dist-serving harness), cypress.csp-smoke.config.js
  - dist-contract.cjs entry-origin assertion (same-origin scripts, modulepreloads, stylesheets) with --selftest
affects: [07-08]
tech-stack:
  added: []
  patterns: [policy read from default.conf at run time, positive controls for non-vacuity, Cypress experimentalCspAllowList array, self-skipping spec behind --expose CSP_SMOKE=1]
key-files:
  created:
    - vue/next/scripts/serve-dist-csp.mjs
    - vue/next/scripts/run-csp-smoke.sh
    - vue/next/cypress.csp-smoke.config.js
    - vue/next/cypress/integration/csp-smoke.spec.js
  modified:
    - vue/next/cypress/support/e2e.js
    - vue/next/tests/contract/dist-contract.cjs
    - vue/next/package.json
decisions:
  - "Cypress strips every CSP response header by default, which would make the smoke vacuous. experimentalCspAllowList must be an ARRAY (default-src, script-src, script-src-elem): `true` strips script-src/script-src-elem, so an inline script ran. Cypress splits --config on commas, so the array lives in a dedicated cypress.csp-smoke.config.js, not a CLI flag."
  - "script-src-attr and the rest of the policy that Cypress does not list are left in the header; the on* handler control proves script-src-attr 'none' is enforced under the array config."
  - "With the allow-list Cypress adds a nonce to the scripts it injects, and a nonce makes the browser ignore 'unsafe-inline', so the inline-script control cannot notice a script-src 'unsafe-inline' regression. The harness test asserts no script-src* directive carries 'unsafe-inline' on the served header instead (mutation-proven)."
  - "The Vue 2 harness's $toasted probe and its eval allow-list are not ported; the dist has zero eval so any script-src eval violation fails the scene."
  - "The spec self-skips unless run-csp-smoke.sh passes --expose CSP_SMOKE=1, so a full-glob run-oracle.sh run (Vite dev server, no CSP header) shows 10 pending instead of failing the controls."
status: complete
metrics:
  completed: 2026-12-13
actuals:
  tokens: 9500
  tasks: 3
  commits: 3
plan_head_before: 3fad09a106977735b35e74f147be06f4c777942e
plan_head_after: 157ff02f6a77e4b25c70cf9bad7139fb81bb4707
---

# Phase 7 Plan 04: CSP browser smoke + dist-contract entry-origin Summary

The built Vue 3 dist, served under the exact production `script-src` from `vue/default.conf` (no `'unsafe-eval'`, `script-src-attr 'none'`) as a real response header, records zero `securitypolicyviolation` events on login, dashboard, devices, the transformer editor and an API-key modal, with inline-script, `on*`-handler and eval positive controls all firing; `dist-contract.cjs` now also forbids any third-party script, modulepreload or stylesheet in `dist/index.html`.

## Tasks

| Task | Name | Commit |
|------|------|--------|
| 1 (tracer) | Harness: serve-dist-csp.mjs, run-csp-smoke.sh, Cypress config, login scene + inline-script / on* controls | 1e4bc09 |
| 2 | Five scenes, `__vue_app__` Rollbar probe, eval control, unsafe-inline header assertion | 81da286 |
| 3 | dist-contract entry-origin assertion (D-03b) + `--selftest` wired into `test:unit` | 157ff02 |

The tracer proved the whole chain on one scene before expansion, as planned. Its first runs also exposed the Cypress CSP-stripping problem below, which would have made every later scene meaningless.

## What was verified

- `bash scripts/run-csp-smoke.sh --spec cypress/integration/csp-smoke.spec.js --config video=false` (fresh `NODE_ENV=production yarn build`, `VUE_APP_API_HOSTNAME=https://rtm.thinx.cloud`, dummy 32-hex Rollbar token): **10 passing, 0 pending**. Built dist, not the committed one (dist is gitignored; every run rebuilt it).
  - harness: the served header has `script-src 'self'`, `script-src-attr 'none'`, no `unsafe-eval`, no `unsafe-inline` on any script directive, no `__NGINX_HOST__`.
  - scenes (zero violations via the inherited afterEach, and zero unstubbed API calls): login; dashboard (chart.js canvas + amCharts map with 2 pins from `devices-geo.json`, no `device-map-error`); devices; transformer editor (CodeMirror 6 mounts, a keystroke marks it dirty); API-key create modal and the one-time result modal.
  - Rollbar probe: `#app.__vue_app__.config.globalProperties.$rollbar` is a configured object, `.info()` reaches the intercepted `api.rollbar.com`, no violation.
  - controls: injected inline `<script>` -> `script-src-elem blocked inline`; inline `onclick` -> `script-src-attr blocked inline`; `win.eval` -> `script-src blocked eval`; none of the injected code ran.
- `NODE_ENV=production yarn build && yarn test:contract`: green (source contract, dist-contract incl. the new assertion, `csp.cjs --dist`).
- `yarn test:unit`: green (vitest 18 files / 289 tests; includes `dist-contract.cjs --selftest` and the other selftests).
- Under `run-oracle.sh` (Vite, no CSP header) the new spec shows 10 pending, not failing.
- Frozen `vue/tests/security/csp-browser.cjs`, ROADMAP.md, REQUIREMENTS.md untouched; nothing under the Vue 2 tree changed; no dependency installed.

## Mutation sanity (verdict changes as expected)

| Mutation | Result |
|----------|--------|
| `script-src` gains `'unsafe-eval'` in a copy of default.conf (`CSP_CONF`) | serve-dist-csp.mjs refuses to start (guard), run exits 1 |
| `script-src` gains `'unsafe-inline'` (`CSP_CONF`) | first run: all 10 passed (the Cypress nonce masks it in the browser) -> led to the header assertion; after it, the harness test fails with the offending directive named, 9 other tests pass |
| a real `(0, eval)("0")` appended to `src/main.js`, rebuilt | the login scene fails: `expected [ 'script-src blocked eval' ] to deeply equal []`, remaining scenes skipped; reverted with `git checkout -- src/main.js`, dist rebuilt clean, 10 passing |
| `isSameOriginUrl` forced to `return true` (dist-contract) | `--selftest` fails 6 of 10 cases; reverted, 10/10 |
| experimentalCspAllowList = `true` (first tracer run) | the inline-script control did NOT fire - the policy was not enforced; this is why the array form is used |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Cypress strips CSP, needs an array allow-list in its own config file**
- **Found during:** Task 1
- **Issue:** with the default config, and with `experimentalCspAllowList: true`, `script-src`/`script-src-elem` were not enforced (inline script ran). A `--config` flag cannot carry an array (Cypress splits on commas).
- **Fix:** new `vue/next/cypress.csp-smoke.config.js` (spreads `cypress.config.js`, sets the array); `run-csp-smoke.sh` passes `--config-file` and merges any caller `--config` into one flag.
- **Files:** vue/next/cypress.csp-smoke.config.js, vue/next/scripts/run-csp-smoke.sh
- **Commit:** 1e4bc09

**2. [Rule 3 - Blocking] The shared afterEach would fail the positive controls**
- **Found during:** Task 1
- **Issue:** the controls provoke violations on purpose, and the afterEach in `cypress/support/e2e.js` fails any test that saw one; the array is module-private.
- **Fix:** `Cypress.drainCspViolations()` added to `cypress/support/e2e.js` (returns and clears the current test's violations). Only the controls call it. `e2e.js` is not in the plan's `files_modified`.
- **Commit:** 1e4bc09

**3. [Rule 2 - Missing critical] unsafe-inline assertion on the served header**
- **Found during:** Task 2 mutation sanity (see above) - the nonce Cypress adds hides `'unsafe-inline'` from the in-browser control.
- **Fix:** header test asserts no `script-src`, `script-src-elem` or `script-src-attr` directive contains `'unsafe-inline'`.
- **Commit:** 81da286

**4. [Rule 2 - scope-adjacent] dist-contract gets a `--selftest` and a `<base href>` check**
- The plan said to add a selftest only if the file already had one; it had none. Without one the assertion could only be shown to fail by feeding a mutated copy of dist, which the sandbox declined, so the check is a pure function proven by a committed `--selftest` (10 cases) and wired into `test:unit` in `package.json`. An absolute `<base href>` is also rejected since it would re-point every relative URL.
- **Commit:** 157ff02

**5. [Process] Commit atomicity slip, repaired.** The Task 2 commit first failed commitlint (body line length) after `git add`; the following Task 3 commit then swept the staged spec in. Fixed with `git reset --soft HEAD~1` of my own unpushed commit and a clean re-commit, so the three commits are atomic as listed above.

### Auth gates

GPG commit signing needed the key unlocked (`~/.gnupg/gpg.conf` forces loopback pinentry, which has no tty here). The documented `gpg --pinentry-mode ask` unlock failed on its first three attempts (no one answered the pinentry-mac dialog in time) and succeeded on the fourth, after which all commits were signed normally. Signing was never disabled.

## Operator-gated / deferred (for 07-08)

- Wiring `run-csp-smoke.sh` into CI (`oracle_vue_next` job in the parent `.circleci/config.yml`) rides the operator-gated thinx-staging push (production deploy) and was NOT done: no push, parent config untouched. The job needs the `--expose CSP_SMOKE=1` flag, which the script already passes, and a Chrome that Cypress can drive; the spec is safe in a full-glob oracle run because it self-skips.
- Honest limits to carry into the 07-08 enumeration: under Cypress only `default-src`, `script-src`, `script-src-elem` (plus the untouched `script-src-attr`) are enforced; `connect-src`, `style-src`, `form-action`, `frame-ancestors` are stripped or not applicable, so a new `connect-src` origin is covered by the static `csp.cjs` gate and the 4-file CSP lockstep, not by this smoke. `'unsafe-inline'` in `script-src` is checked on the header, not in the browser (nonce masking).

## Known Stubs

None. All fixture values are synthetic; the dummy Rollbar token is a fixed all-zero 32-hex string, never a real credential, and is not printed.

## Threat Flags

None. No new network endpoints, auth paths or schema; the harness binds 127.0.0.1 only, serves dist/ with a path-containment check and never prints the environment. T-07-03 and T-07-04 are mitigated as planned (enforced policy + controls; entry-origin assertion). T-07-SC: nothing installed.

## Self-Check: PASSED

- Files exist: serve-dist-csp.mjs, run-csp-smoke.sh, cypress.csp-smoke.config.js, csp-smoke.spec.js, dist-contract.cjs, e2e.js.
- Commits 1e4bc09, 81da286, 157ff02 are ancestors of HEAD (`git rev-list --count` from the ledger base = 3).
