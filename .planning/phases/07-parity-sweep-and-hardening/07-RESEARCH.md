# Phase 07: Parity Sweep & Hardening — Research

**Researched:** 2026-12-13
**Domain:** Test harness / CI tooling for a Vue 2 → Vue 3.5 (Vite) migration parity proof + CSP hardening
**Confidence:** HIGH (nearly every claim is grounded in files Read this session; the only MEDIUM items are the fresh-build chunk sizes, taken from the committed Phase-6 dist because a fresh `yarn build` is sandbox-denied here)

## Summary

Phase 7 is **test/harness/tooling work, not page porting**. Every page already exists on Vue 3 (`vue/next/`) through Phase 6. Phase 7 proves — with the shared Cypress oracle, the CSP browser smoke, and a small hardening suite — that Vue 3 matches Vue 2 and is safe under the production CSP, then defers the human sign-offs to one operator checkpoint.

The infrastructure is already mostly in place: `vue/next/scripts/run-oracle.sh` runs the **frozen shared specs** against a Vite dev server; the Vue-2-construct grep gate (`vue/scripts/check-vue2-constructs.cjs`) is **already enforced in CI** (`test-vue-next`); the fail-on-`[Vue warn]` and fail-on-`securitypolicyviolation` hooks are already in `vue/next/cypress/support/e2e.js`. What Phase 7 must still **build** is: (1) the symmetric Vue-2-side oracle run so the *same* specs run against *both* apps locally; (2) a Vue-3 CSP browser smoke adapted for `__vue_app__` (the Vue 2 one is playwright-based and lives in the frozen tree); (3) three hardening tests (Rollbar payload, a browser computed-style contrast test, a re-baselined perf budget for the Vite layout); (4) a pixelmatch+pngjs screenshot-diff harness behind an operator legitimacy checkpoint.

**Primary recommendation:** Add the new Vue-3 harnesses **under `vue/next/`** (not by editing the frozen `vue/` tree), wire them into the `test-vue-next` CI job and `vue/next/package.json`'s `test:unit`, and keep every human-judgement step (real CI oracle push, manual walks, screenshot-diff review, the three operator decisions) behind the single end-of-phase operator checkpoint per D-05.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Both-apps parity run (TEST-03) | Local dev harness (Node/Cypress) | CI (`test-vue-next`) | Runs the shared Cypress e2e specs against each app's dev server; the authoritative CI run needs a push (operator-gated). |
| Vue-2-construct grep gate (TEST-03) | CI static gate (Node) | — | Pure source scan over `vue/next/src`; no browser. Already enforced. |
| CSP browser smoke (SEC-01) | Browser (headless Chromium) | nginx conf (policy source) | Needs a real browser to fire `securitypolicyviolation`; policy string is read from an nginx conf file. |
| Rollbar redaction payload (D-03a) | Browser (Cypress) + Node unit | — | Node proves the scrub contract; Cypress proves the live serialized payload. |
| dist contract (D-03b) | CI static gate (Node) | — | Scans `vue/next/dist` after build. |
| Contrast (D-03c) | Browser (computed style) | — | Must read `getComputedStyle` of real rendered rows, not parse SCSS. |
| perf budget (D-03d) | CI static gate (Node) | — | Walks the Vite dist and sums gzip sizes. |
| Screenshot diff (D-04) | Local harness (Node + Cypress captures) | operator review | pixelmatch/pngjs diff of per-route PNGs from both apps; review is a human gate. |

## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** Both-apps parity run (TEST-03) proves parity by executing the **unmodified** shared Cypress specs against BOTH `vue/src` (Vue 2) and `vue/next` (Vue 3) **locally** — same spec files, no edits between runs — with zero `[Vue warn]`, and with the CI grep gate for Vue 2 constructs (filters, `beforeDestroy`, `$listeners`, `.sync`, `slot=`, `Vue.set`, `@dismissed`) clean over `vue/next/`. The real `oracle_vue_next` CI run (which needs a push, operator-gated) is deferred to the end-of-phase operator checkpoint.
- **D-02:** CSP smoke (SEC-01) runs a `securitypolicyviolation` browser smoke under the **exact production CSP** across login, dashboard, devices, the transformer editor and a modal, reporting zero violations; the shared `vue/tests/security/csp-browser.cjs` is updated for Vue 3's `__vue_app__` global (Vue 2 exposed a different root), and the Vue 3 dist is confirmed runtime-only (no `unsafe-eval`) needing no new origins.
- **D-03:** The hardening test suite is completed and green locally (and wired for CI): the Rollbar redaction payload test (extending the existing `rollbar-redaction.spec.js` / `rollbar-config.mjs`), the dist contract test (`dist-contract.cjs`), a NEW browser computed-style contrast test **replacing** `vue/tests/unit/table-row-contrast.cjs`, and a rewritten + re-baselined `perf-budget.json` matched to actual Vite output.
- **D-04:** The per-route screenshot diff (criterion 4) is built with **pixelmatch + pngjs** — local, MIT, no SaaS/account/network — capturing Cypress screenshots of every route on both apps and diffing them, flagging only the permitted Bootstrap 5 deltas. The two new devDependencies are installed **exact-pinned, `--ignore-scripts`, only after an operator-approved blocking-human legitimacy checkpoint**, and enforced in `pins.cjs` (P7 group). The *review* of the diff output is an operator gate.
- **D-05:** Operator-gated sign-offs are deferred to one consolidated end-of-phase checkpoint, NOT attempted autonomously: the real `oracle_vue_next` CI run (a `thinx-staging` push IS the production deploy; `thinx-staging` is ~125 commits ahead of origin), the manual walks (OAuth, password reset, laptop-sleep expiry, impersonation) signed off on the canary cookie against the real URL, the screenshot-diff visual review, and the "looks done but isn't" checklist. Each buildable plan must leave its operator step clearly marked so the checkpoint can enumerate them.

### Claude's Discretion
- The three **operator decisions** the roadmap wants recorded before Phase 8 — rollback-window length (suggested ≥7 days or one release), who edits the gluster `default.conf` and when, and the browser target now that `-legacy` bundles are gone (ESM-only recommended) — are surfaced at the Phase 7→8 boundary as part of the consolidated checkpoint; they do not block Phase 7's buildable work.
- Plan decomposition, wave grouping, and ordering of the TEST-03 / SEC-01 / hardening / screenshot-diff slices are left to the planner, tracer-first where a slice has a one-and-done proof.

### Deferred Ideas (OUT OF SCOPE)
- The real `oracle_vue_next` CI run and the live manual walks (deferred to the operator checkpoint, not the autonomous build).
- SEC-CSP-05 (serving the stricter no-`unsafe-eval` CSP on `console.thinx.cloud` itself) — deferred to Phase 8+/DEFER-05.
- Any CSP origin subtraction — only after the rollback window in Phase 8.

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| TEST-03 | Same specs green on both apps, zero `[Vue warn]`, construct gate clean over `vue/next/` | §1 (dual-run recipe), §2 (grep gate already wired; only the Vue-2-side oracle run is missing) |
| SEC-01 | Zero `securitypolicyviolation` under the exact production CSP; `csp-browser.cjs` updated for `__vue_app__`; dist runtime-only, no new origins | §3 (CSP file source, `__vue_app__` change, driver gap, runtime-only confirmation) |
| CUT-01 | Hardening suite + screenshot diff reviewed; manual walks signed off before any flip | §4 (hardening suite), §5 (screenshot diff), §6 (pitfalls), Planner Handoff (operator gate) |

---

## §1 — Both-apps parity run (D-01 / TEST-03)

### What already exists (Vue 3 side)

`vue/next/scripts/run-oracle.sh` starts Vite on `127.0.0.1:3000` with `VUE_APP_API_HOSTNAME=` empty and runs Cypress with an explicit `baseUrl`:
`[VERIFIED: vue/next/scripts/run-oracle.sh:22,49]`
```
VUE_APP_API_HOSTNAME= ./node_modules/.bin/vite --host 127.0.0.1 --port 3000 --strictPort >"${LOG}" 2>&1 &
...
./node_modules/.bin/cypress run --config "baseUrl=${BASE_URL}" "$@"
```
It uses `vue/next/cypress.config.js`, whose `specPattern` includes **both** `cypress/integration/**/*.spec.js` (Vue-3-only specs) **and** `../cypress/integration/**/*.spec.js` (the shared frozen specs), `fixturesFolder: '../cypress/fixtures'`, `baseUrl: 'http://127.0.0.1:3000'`, `testIsolation: true`. `[VERIFIED: vue/next/cypress.config.js:23,25-31]` The support file `vue/next/cypress/support/e2e.js` imports the frozen shared support (`cy.stubThinxApi`, `cy.confirmOk/Cancel`, the **fail-on-`[Vue warn]`** hook) AND registers `@cypress/grep` AND adds a **fail-on-`securitypolicyviolation`** `afterEach`. `[VERIFIED: vue/next/cypress/support/e2e.js:1-40]`

### The Vue 2 (`vue/src`) run path for the SAME shared specs

The frozen Vue 2 app is served by **vue-cli-service**, not Vite. From `vue/package.json`: `[VERIFIED: vue/package.json scripts]`
- `serve`: `vue-cli-service serve --port 3000`
- `test`: `VUE_APP_API_HOSTNAME= start-server-and-test serve http://127.0.0.1:3000/ cy:test`
- `cy:test`: `cypress run`
- `cy:test:ci` / `test:ci`: the JUnit-reporter CI variant.

Config: `vue/cypress.config.js` — `baseUrl: 'http://localhost:3000'`, `specPattern: 'cypress/integration/**/*.spec.js'`, `supportFile: 'cypress/support/e2e.js'`, `testIsolation: true`. `[VERIFIED: vue/cypress.config.js:19-24]`

**Crucial asymmetry the planner must handle:** the Vue 2 config's `specPattern` is `cypress/integration/**/*.spec.js` **relative to `vue/`** — the shared specs live in `vue/cypress/integration/` (that IS the shared location). The Vue 3 config reaches them via the `../cypress/integration/**` second pattern. So the shared spec **files are physically in the Vue 2 tree** (`vue/cypress/integration/*.spec.js`) and the Vue 3 wrapper borrows them. "Same spec files, no edits between runs" is therefore literally true — one set of files drives both. `[VERIFIED: vue/cypress.config.js:22 + vue/next/cypress.config.js:27-30]`

The shared spec set (18 files): `[VERIFIED: ls vue/cypress/integration/]`
`_gate-selftest, admin, auth-extras, build-log-search, dashboard, deep-link, device-detail, device-map, devices, enviros, history, login, oauth-return, profile, repositories, rsakeys, support-smoke, transformers`.

### EXACT dual-run recipe (local, zero `[Vue warn]`)

Run each app's dev server with the API host empty (specs stub via `cy.intercept`/`cy.stubThinxApi`), run the identical specs, and compare pass/fail:

```bash
# --- Vue 3 (vue/next) ---
cd services/console/vue/next
bash scripts/run-oracle.sh --reporter spec            # all shared + next specs
# single spec:
bash scripts/run-oracle.sh --spec ../cypress/integration/devices.spec.js

# --- Vue 2 (vue/src) ---  (vue-cli serve, not Vite)
cd services/console/vue
export NODE_OPTIONS=--openssl-legacy-provider          # Vue 2 webpack build needs it (CI does this)
VUE_APP_API_HOSTNAME= yarn test                        # start-server-and-test serve + cypress run
# single spec against the already-running serve:
VUE_APP_API_HOSTNAME= npx start-server-and-test serve http://127.0.0.1:3000/ \
  "cypress run --spec cypress/integration/devices.spec.js"
```

For the Vue 3 side, both the `[Vue warn]` hook and the CSP-violation hook are already active through the imported support file, so a warning or a dev-server CSP violation fails the run automatically. The Vue 2 side imports the same frozen `vue/cypress/support/e2e.js`, so the `[Vue warn]` hook is active there too.

**What Phase 7 must add for the "both apps" proof:** a thin driver/plan that (a) runs the shared set against Vue 3 via `run-oracle.sh`, (b) runs the identical set against Vue 2 via `yarn test`, (c) records both as green with zero `[Vue warn]`. There is **no `oracle_vue_next` CI job today** (see §2) — `run-oracle.sh` is never invoked by CircleCI. The real CI oracle run is the operator-gated deferred step (D-01/D-05).

### `@cypress/grep` mechanism under Cypress 16 — CORRECTION

`@cypress/grep@7.0.0` is installed `[VERIFIED: vue/next/package.json:49]`. Its README shows the invocation as **`--expose grep="..."`**, NOT `CYPRESS_grep`: `[VERIFIED: vue/next/node_modules/@cypress/grep/README.md:94-219]`
```
npx cypress run --expose grep="login"
npx cypress run --expose grepTags="@smoke"
```
Cypress 16 removed the synchronous `Cypress.env()`, which is exactly why both cypress configs publish public booleans to `config.expose` in `setupNodeEvents`. `[VERIFIED: vue/next/cypress.config.js:33-47 + vue/cypress.config.js:25-42]` The plugin is wired via `cypressGrepPlugin(config)` (plugin side) and `registerCypressGrep()` (support side). `[VERIFIED: vue/next/cypress.config.js:45 + vue/next/cypress/support/e2e.js:7-9]`

> **Stale comment to ignore:** `run-oracle.sh`'s header example shows `CYPRESS_grep='sign in' bash ...` `[VERIFIED: vue/next/scripts/run-oracle.sh:6]`. Under Cypress 16 + `@cypress/grep` 7 the working form is to pass `--expose grep="..."` **through** run-oracle.sh's `"$@"` to `cypress run`, e.g. `bash scripts/run-oracle.sh --expose grep="sign in"`. The planner should note this (and may fix the comment, which is in `vue/next` and not under the freeze).

### Specs that are Vue-3-only or Vue-2-only (scope out of the parity set)

- **Vue-3-only** (live under `vue/next/cypress/integration/`, NOT in the shared set): `apikeys, rsakeys-modals, transformers-list, enviros-edit, devices-parity, app-modal, wrappers, rollbar-redaction, impersonation, admin-impersonation, session, header`, plus the contract harness `contract/main.js`. `[VERIFIED: grep hits under vue/next/cypress/integration/]` These exercise Vue-3 wrapper internals / `__vue_app__` and must NOT be run against Vue 2.
- **device-map.spec.js** — the Vue 2 live amCharts device map. Confirm whether the Vue 3 port renders the map before counting it in the parity set; if the map is deferred, scope this spec out (it is in the shared folder but may be Vue-2-shaped). `[ASSUMED — verify against the current Vue 3 Devices page]`
- The parity set is the shared folder **minus** any spec whose feature is intentionally absent on Vue 3. The planner should enumerate the final parity set explicitly in the plan.

---

## §2 — Vue-2-construct grep gate (D-01 / TEST-03)

**Location:** `vue/scripts/check-vue2-constructs.cjs` `[VERIFIED: vue/scripts/check-vue2-constructs.cjs]`

**How it runs over `vue/next/`:** the DEFAULT root is `next/src` and the default run is **ENFORCED** (exit 1 on any hit): `[VERIFIED: vue/scripts/check-vue2-constructs.cjs:29,133-135]`
```
const DEFAULT_ROOT = 'next/src';
...
const enforce = explicit ? opts.enforce === true : true;
```
An explicit `--root` is report-only unless `--enforce` is added (so it never fails the frozen `vue/src` tree, which legitimately uses `beforeDestroy`). `[VERIFIED: :15-18,133-135]`

**Patterns enforced** (exactly the CONTEXT list plus three more): `filters:`, mustache-pipe, `beforeDestroy`/`destroyed(`, `$listeners`/`$scopedSlots`, `.sync=`, `slot=`/`slot-scope`, `Vue.set/delete`/`this.$set/$delete`, `@dismissed`/`v-on:dismissed` scoped to `<b-alert|b-modal|BAlert|BModal>` tags only, `this.$on/off/once`, `.native` modifier. `[VERIFIED: vue/scripts/check-vue2-constructs.cjs:34-49]`

**Already wired in CI** — the `test-vue-next` CircleCI job ends with: `[VERIFIED: thinx-device-api/.circleci/config.yml:304-323]`
```
cd services/console/vue/next
yarn install --frozen-lockfile --ignore-scripts
yarn test:unit
NODE_ENV=production yarn build
yarn test:contract
cd ..
node scripts/check-vue2-constructs.cjs      # enforced over next/src
```
The self-test (`--selftest`) is also run inside the Vue 2 `test:unit` chain. `[VERIFIED: vue/package.json test:unit]`

**What is left to wire for the final TEST-03 close:** *nothing on the grep gate itself* — it is enforced in CI today and has been since Phase 3. The remaining TEST-03 work is the **both-apps oracle RUN** (§1): `run-oracle.sh` is not invoked by any CI job, and there is no Vue-2-side oracle run alongside `test-vue-next`. The authoritative `oracle_vue_next` CI run is the operator-gated deferred step (needs a `thinx-staging` push, D-05).

---

## §3 — CSP browser smoke (D-02 / SEC-01)

### The existing Vue 2 harness and its driver

`vue/tests/security/csp-browser.cjs` uses **Playwright (`chromium`)**, headless, honoring `CHROME_PATH`: `[VERIFIED: vue/tests/security/csp-browser.cjs:11,47]`
```
const { chromium } = require('playwright');
...
browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, headless: true });
```
It listens for `securitypolicyviolation` via an init script and `exposeBinding('recordCspViolation', ...)`, routes all `/api/v2/*` and `api.rollbar.com` to local fixtures, and walks login → rejected-login → password reset → OAuth-return consent → password login → (optional Rollbar) → a toast probe, then asserts zero unexpected violations plus positive controls (injected inline script / event-handler must be blocked). `[VERIFIED: csp-browser.cjs:50-165]`

### Driver availability — a real gap for Vue 3

**Playwright is NOT installed anywhere** — not in `vue/`, `vue/next/`, or the repo root, and it is in **no** `package.json`. `[VERIFIED: grep "playwright" across package.json files returns nothing; node_modules probe found no playwright/puppeteer]` The only browser-automation package physically present is `chrome-remote-interface@0.33.3`, and it is a **transitive dependency of Cypress** (`vue/next/node_modules/cypress/package.json`), not a declared tool. `[VERIFIED: grep-chain over node_modules/*/package.json]`

Consequences:
- The Vue 2 `csp-browser.cjs` (and the five `src/test/csp/*browser.cjs` files) can only run where Playwright is supplied externally via `NODE_PATH` (the file's own header says "Requires Playwright (or NODE_PATH to an existing installation)"). `[VERIFIED: csp-browser.cjs:4]`
- These browser-CSP tests are **not in any CI chain**: CircleCI's console jobs run only the static `test:csp` / `test:contract`, never `test:csp:browser`. `[VERIFIED: .circleci/config.yml:280-323 — no csp-browser invocation]`

**Planner decision required (carries an operator legitimacy gate):** to deliver a green Vue 3 CSP browser smoke, add a pinned browser driver to `vue/next` devDependencies. Recommended: **`playwright`** (matches the established Vue 2 harness exactly, so the port is a near-copy), exact-pinned, installed `--ignore-scripts`, enforced in the new `pins.cjs` P7 group, behind the same operator blocking-human legitimacy checkpoint pattern used for every prior dependency add (D-04 for pixelmatch/pngjs, Phase 6 for CM6/chart.js). Note Playwright's own browser download is a post-install step; `--ignore-scripts` suppresses it, so the harness must rely on `CHROME_PATH`/a system Chromium (as the Vue 2 harness already does) or a separate `npx playwright install chromium` step the operator runs. The alternative (reuse Cypress's bundled Chromium via CDP / `chrome-remote-interface`) avoids a new dependency but is a from-scratch harness rather than a port. **Flag this as the SEC-01 driver decision in the operator checkpoint.**

### Which CSP file is the "exact production CSP"

The 4-file CSP lockstep (per `AGENTS.md` / ROADMAP hard constraints) is: the **gluster `default.conf`** (what production bind-mounts), its repo snapshot **`console-default.conf.prod`**, **`vue/default.conf`**, and **`src/default.conf`**. In this working tree:
- `services/console/vue/default.conf` `[VERIFIED: present]`
- `services/console/src/default.conf` `[VERIFIED: present]`
- `thinx-device-api/.planning/runbooks/swarm-configs/console-default.conf.prod` — the **production snapshot** `[VERIFIED: find result]`

The `csp-browser.cjs` reads **`vue/default.conf`** (`path.join(root, 'default.conf')`, root = `vue/`) and substitutes `__NGINX_HOST__` → `http://127.0.0.1`. `[VERIFIED: csp-browser.cjs:12-15]`

**Key CSP nuance (confirms "runtime-only, no `unsafe-eval`"):**
- `vue/default.conf` `script-src` **omits `'unsafe-eval'`**: `script-src 'self' https://app.thinx.cloud https://rtm.thinx.cloud https://console.thinx.cloud https://*.crisp.chat https://www.google-analytics.com https://api.rollbar.com https://cdn.rollbar.com https://d37gvrvc0wt4s1.cloudfront.net https://cdnjs.cloudflare.com` `[VERIFIED: vue/default.conf:37]`
- `src/default.conf` (legacy console) and the production snapshot `console-default.conf.prod` **both carry `'unsafe-eval'`** at the end of `script-src` (legacy Vue 2 webpack eval needs it). `[VERIFIED: src/default.conf CSP line + console-default.conf.prod script-src]`
- `vue/default.conf`'s own comment: *"Mirrors the canonical gluster file … except that script-src omits 'unsafe-eval': Vue templates are precompiled… Serving this stricter CSP on console.thinx.cloud itself is the SEC-CSP-05 follow-up."* `[VERIFIED: vue/default.conf:34-36]`

So testing the Vue 3 dist under **`vue/default.conf`** (no `unsafe-eval`) is the correct, *stricter-than-production* test, and passing it **is** the proof that the Vue 3 dist is runtime-only. Production still serves the `unsafe-eval` variant (for legacy Vue 2); Vue 3 needing no `unsafe-eval` is what unlocks SEC-CSP-05 later. The CSP lists **no new origins** beyond what Vue 2 already used; the Vue 3 dist introduces none (amCharts/CM6/chart.js all bundle locally). `[VERIFIED: vue/default.conf CSP is identical origin-set to src/default.conf minus unsafe-eval]`

### The EXACT change for Vue 3's `__vue_app__`

Vue 2 exposed the root instance per-element as `el.__vue__`; the harness scans every element for one carrying `$rollbar` / `$toasted`: `[VERIFIED: csp-browser.cjs:127,140]`
```
const component = Array.from(document.querySelectorAll('*')).map(el => el.__vue__).find(vm => vm && vm.$rollbar);
...
const vm = Array.from(document.querySelectorAll('*')).map(el => el.__vue__).find(vm => vm && vm.$toasted);
```
Vue 3 exposes the **app** (not per-element instances) on the mount container as `__vue_app__`, and globals live under `config.globalProperties`. The Vue-3 spec suite already uses exactly this accessor: `[VERIFIED: vue/next/cypress/integration/session.spec.js:21, impersonation.spec.js:62, header.spec.js:14]`
```
win.document.querySelector('#app').__vue_app__.config.globalProperties.$pinia...
```
The mount point is `<div id="app"></div>` and `main.js` sets `$rollbar` on `app.config.globalProperties`. `[VERIFIED: vue/next/index.html:13 + vue/next/src/main.js app.use(rollbarPlugin...) + rollbar-config.mjs sets globalProperties.$rollbar]`

Concrete edits for the Vue-3 CSP harness:
1. **Rollbar probe (lines 125-136):** replace the `el.__vue__` scan with
   `document.querySelector('#app').__vue_app__.config.globalProperties.$rollbar` and call `.info(...)`.
2. **Toast probe (lines 139-144):** **delete entirely.** `$toasted` / `vue-toasted` does not exist on Vue 3 — toasts now go through bootstrap-vue-next `useToast()` behind the `notify()` helper (ROADMAP hard constraint). There is no `$toasted` global.
3. **`isKnownGlobalProbe` allow-list (lines 30-38):** **delete.** It whitelists webpack `chunk-vendors(-legacy).<hex>.js` eval probes — an artifact of the Vue 2 webpack build. The Vite ESM dist has **zero** eval, so the smoke should assert **zero** `script-src 'eval'` violations outright (no allow-list). This is the positive confirmation of "runtime-only."
4. **Served root:** point the static server at `vue/next/dist` and read the policy from `vue/default.conf` (or `CSP_CONF`), mirroring the Vue-3 `csp.cjs` convention (`CSP_CONF`, default `../default.conf`). `[VERIFIED: vue/next/tests/security/csp.cjs:19-24]`
5. **Build env for the fixture:** build with `VUE_APP_API_HOSTNAME=https://rtm.thinx.cloud` and a dummy 32-hex `VUE_APP_ROLLBAR_ACCESS_TOKEN` (so Rollbar is configured), per the Vue 2 harness header. `[VERIFIED: csp-browser.cjs:4-5]`

**Freeze implication:** `csp-browser.cjs` is in `vue/tests/security/` — inside the frozen tree (the freeze covers all of `vue/` **except** `vue/next`, see Pitfall 1). Editing it in place trips `check-vue2-freeze.cjs` and needs a `Vue2-Freeze: parity-fix` trailer. **Recommended:** create the Vue-3 harness as a NEW file **under `vue/next/tests/security/csp-browser.cjs`** (no freeze, lives with the other Vue-3 gates), and leave the frozen one untouched. CONTEXT D-02 says "updated," but the freeze makes a new-file copy the cleaner realization; surface this as a plan note.

### Scenes to cover (CONTEXT D-02)

login, dashboard, devices, the transformer editor (`/#/app/transformer/:utid`, the CM6 editor), and a modal (e.g. a destructive-confirm or the API-key one-time dialog). Zero `securitypolicyviolation` across all five, plus the positive controls (inline script + event-handler attribute must be blocked). The dashboard and transformer editor are the highest-risk scenes: chart.js canvas and CodeMirror 6 are the classic `unsafe-eval`/`blob:` CSP offenders — confirm they render clean under the no-`unsafe-eval` policy.

---

## §4 — Hardening suite (D-03)

### 4a. Rollbar redaction payload test

Two existing layers already prove a great deal:
- **Node unit** `vue/next/tests/unit/rollbar-config.mjs` runs Rollbar's own `scrub()` over `browser/defaults.js` + the eight scrub fields against a payload with `jwt/api_key/apikey/owner_api_key/authorization/refresh_token/session_key/token`, nested tokens, `?token=` in `request.url` and `query_string`, asserts no secret survives, near-misses survive, and a negative control leaks. `[VERIFIED: vue/next/tests/unit/rollbar-config.mjs:112-148]` The eight fields: `['api_key','apikey','authorization','jwt','owner_api_key','refresh_token','session_key','token']`, `SCRUB_FIELDS.length === 8`, appended (never `overwriteScrubFields`). `[VERIFIED: rollbar-config.mjs:27-31,40]`
- **Cypress live** `vue/next/cypress/integration/rollbar-redaction.spec.js` drives the **real** Rollbar client + real Vue `errorHandler`, stubbing `api.rollbar.com/api/1/item/`, with **15 sentinels** (8 top-level, 3 nested, 1 mixed-case, 1 typed-input, page `?token=`, fetch `?token=`) + 3 near-misses + a negative control that must leak all 15, asserting on the **serialized request body**. `[VERIFIED: rollbar-redaction.spec.js:28-168]`

**The "payload test" gap that remains:** the current assertions check **absence** of each sentinel string and **presence** of a `********` placeholder, but they do not assert the *exact transformed shape* of the scrubbed payload — e.g. that `authorization: 'Bearer <secret>'` becomes a fully-masked value (not a partial `Bearer ****` that still reveals the scheme/length), that the mask length does not encode the secret length, and that the scrubbed `request.url` keeps the non-secret query params (`page=2`, `keep=1`) while masking only the token. The Node test already checks "other query params survive" (`page=2`, `keep=1`) `[VERIFIED: rollbar-config.mjs:144]`, but the **live Cypress** spec only checks `includes(value) === false` + a placeholder exists `[VERIFIED: rollbar-redaction.spec.js:101-110]`. Phase 7's payload test should assert the concrete post-scrub payload (snapshot the masked structure) at the **browser** level, closing the gap between "the string is gone" and "the payload is shaped as we expect." Extend `rollbar-redaction.spec.js` (Vue 3 tree, no freeze).

### 4b. dist contract test

`vue/next/tests/contract/dist-contract.cjs` already asserts: production marker `thx-mode:prod` present + `thx-mode:dev` absent; no `process.env`, no surviving `import.meta.env`; the three derived literals (`VUE_APP_BUILD_HASH/YEAR/ENVIRONMENT`) present; hash is 7-hex or `dev`; `index.html` has exactly one external `type="module"` script, empty body, no `nomodule`. `[VERIFIED: vue/next/tests/contract/dist-contract.cjs:68-102]` It is run via `yarn test:contract` in CI. `[VERIFIED: vue/next/package.json:18 + .circleci:321]`

**Any Phase-7 addition needed?** The existing contract is solid for TOOL-03/04. A reasonable SEC-01-adjacent addition: assert the dist contains **no `eval(`/`new Function(` /`unsafe-eval`-requiring constructs** (reinforcing "runtime-only" at the static layer, complementing the browser smoke in §3). This is optional hardening, not a gap — the browser smoke is the authoritative runtime-only proof. Keep it light; do not duplicate `csp.cjs --dist` (which already forbids `unsafe-eval` in the policy and inline scripts in HTML). `[VERIFIED: vue/next/tests/security/csp.cjs:34-39]`

### 4c. Contrast test — replace the SCSS-parse test with a browser computed-style test

`vue/tests/unit/table-row-contrast.cjs` compiles `src/styles/theme.scss` with `sass`, hand-parses the CSS cascade, and composites colours to check History's `table-warning`/`table-danger` rows reach WCAG AA (4.5:1) on the dark panel, plus guards (info/default rows keep Bootstrap rules; badges keep `$orange`/`$red`). `[VERIFIED: vue/tests/unit/table-row-contrast.cjs:1-16,343-390,MIN_CONTRAST=4.5]` It is a **static re-implementation of the browser cascade** — fragile, and it parses the frozen Vue-2 theme.

**Why it must become a browser test:** the hand-rolled cascade can diverge from a real browser's computed style (specificity edge-cases, Bootstrap 5.3 CSS variables, `color-mix`, cascade layers). Phase 7 replaces it with a **computed-style** test that reads the truth from a rendered page.

**Specified approach:**
- **Driver:** reuse the CSP-smoke browser driver decision (§3) — Playwright, OR run it as a **Cypress** spec in `vue/next` (Cypress is already present and drives Chrome; `getComputedStyle` via `cy.window()` / `.then($el => getComputedStyle($el[0]))`). Cypress is the lower-friction choice (no new dependency) and the History page already has a spec.
- **Elements:** render History's audit table with flagged rows, select a `tr.table-warning > td` and `tr.table-danger > td` on both even and odd (striped) rows, read the **computed** `color` and the effective **background-color** (walking up through the row/panel if the cell/row is transparent — `getComputedStyle` returns the declared value, so composite over ancestors as the current test does, or screenshot-sample the pixel).
- **Threshold:** WCAG AA body text **4.5:1** (keep `MIN_CONTRAST = 4.5`). `[VERIFIED: table-row-contrast.cjs:26]`
- **Guards to carry over:** info/default rows keep Bootstrap's rules; the Flags badges keep `$orange`/`$red` on `$header-color`. `[VERIFIED: table-row-contrast.cjs:392-424]`
- **Location:** NEW file under `vue/next/tests/` (or a `vue/next` Cypress spec). Do **not** edit the frozen `vue/tests/unit/table-row-contrast.cjs` (freeze).

### 4d. perf-budget — rewrite + re-baseline for the Vite layout

**Why the current patterns match nothing:** `vue/perf-budget.json` classifies "initial" assets with webpack-shaped regexes: `[VERIFIED: vue/perf-budget.json:3-6]`
```
"initialAssetPatterns": [
  "^js/(app|chunk-vendors)(-legacy)?\\.[a-f0-9]+\\.js$",
  "^css/(app|chunk-vendors)\\.[a-f0-9]+\\.css$"
]
```
The spotter (`vue/scripts/perf-regression-spotter.js`) walks `distDir`, and for each `.js`/`.css` file sets `initial = matchesAnyPattern(relativePath, initialAssetPatterns)`. `[VERIFIED: vue/scripts/perf-regression-spotter.js:95,115]` Vite emits **`assets/<name>-<hash>.js|css`**, never `js/app.<hash>.js` — so **every** file is classified `async`/route, and the `largestInitialJsChunk`/`largestInitialCssChunk` budgets never apply. Two more mismatches: (a) the Vite content hash charset is **base64url `[A-Za-z0-9_-]`**, not `[a-f0-9]`; (b) `distDir` is `dist` relative to `vue/` — for the Vue 3 build it must be `next/dist` (or the budget must live under `vue/next`).

**ACTUAL Vite dist output** (from the committed Phase-6 build at `vue/next/dist/assets/`; `[VERIFIED: ls + wc -c + gzip -c]` — a fresh `yarn build` is sandbox-denied here, so the planner should re-run the spotter to re-baseline, but the **layout and shape** below are authoritative):

- **Entry (initial), referenced in `dist/index.html`:** `[VERIFIED: grep dist/index.html]`
  - `assets/index-<hash>.js` — **504,406 raw / 161,691 gz**
  - `assets/index-<hash>.css` — **506,722 raw / 80,724 gz** (single big CSS: bootstrap + theme + font-awesome/line-awesome)
  - `assets/_plugin-vue_export-helper-<hash>.js` — 117,179 raw / 44,262 gz (static import of entry)
  - `assets/AppAlert-<hash>.js` — 16,851 / 5,553 gz; `assets/BFormInput-<hash>...js` — 4,596 / 2,011 gz (static imports)
- **Largest async/route chunks:**
  - `assets/ColorSet-<hash>.js` — 507,289 raw / 117,567 gz (amCharts)
  - `assets/TransformerEditor-<hash>.js` — 407,146 raw / 136,126 gz (CodeMirror 6 route)
  - `assets/worldLow-<hash>.js` — 245,510 / 92,923 gz (amCharts geodata)
  - `assets/maps-<hash>.js` — 227,676 / 54,888 gz (amCharts maps)
  - then `core`, `DeviceDetail`, `Profile`, `Devices`, `deviceSymbols`, `Rsakeys`, `History`, `AppTabs`, `Transformers`, `Enviros`, etc. (all < 50 KB raw)
- **Totals** (36 JS + 2 CSS files): JS ≈ **2,303,187 raw**; CSS ≈ **507,195 raw / ~80,858 gz**. (The spotter gzips each file **separately** at level 9 and sums, so the gzip total is the sum of the per-file figures above, slightly larger than a single concatenated-gzip figure — re-baseline off the spotter's own printed totals.) `[VERIFIED: per-file wc -c/gzip -c; totals are sums]`

**Rewrite guidance for the planner (not threshold tweaks):**
- `distDir`: `next/dist` (or move the budget file into `vue/next/`).
- `initialAssetPatterns`: match the Vite entry, e.g. `^assets/index-[A-Za-z0-9_-]+\\.js$` and `^assets/index-[A-Za-z0-9_-]+\\.css$`. Because the entry's **static imports** (`_plugin-vue_export-helper`, `AppAlert`, `BFormInput`) are also "initial" but have arbitrary names, the robust approach is to **parse `dist/index.html`** for the `<script>`/modulepreload/`<link rel=stylesheet>` set and treat those as initial, rather than name-matching. If staying pattern-based, at minimum match `index-*` for entry JS+CSS.
- Re-baseline every budget from a **fresh** `yarn build` + spotter run, with modest headroom (~15–20%) over the measured values. Entry CSS (~507 KB raw / ~81 KB gz) and entry JS (~504 KB raw / ~162 KB gz) set the initial-chunk budgets; the amCharts `ColorSet`/`worldLow`/`maps` and `TransformerEditor` set the route-chunk warning thresholds.
- **Location/freeze:** a Vite perf budget belongs under `vue/next/` wired into `vue/next`'s CI (there is no perf gate in `test-vue-next` today). Editing the frozen `vue/perf-budget.json` + `vue/scripts/perf-regression-spotter.js` (still used by Vue 2's `build:perf` in `test-vue-console`) would trip the freeze AND break the Vue 2 perf gate. **Recommended:** copy the spotter into `vue/next/scripts/` with a `vue/next/perf-budget.json`, and add a `perf` step to the `test-vue-next` job. Surface the "edit-in-place vs new-file" choice as a plan note (CONTEXT names `vue/perf-budget.json`, but the freeze + the live Vue-2 perf gate argue for a new Vue-3 file).

---

## §5 — Screenshot diff (D-04)

### Dependencies to pin (exact, `--ignore-scripts`, behind the operator legitimacy checkpoint)

| Package | Pin | Published | License | Module type | Install hooks | Weekly downloads | Repo |
|---------|-----|-----------|---------|-------------|---------------|------------------|------|
| `pixelmatch` | **8.0.0** | 2026-10-06 (>14 days) | **ISC** | **ESM-only** (`"type":"module"`) | none | 17.2M | github.com/mapbox/pixelmatch |
| `pngjs` | **7.0.0** | 2023-02-20 (>14 days) | **MIT** | CommonJS (`main ./lib/png.js`) | none for consumers (`prepublish` only runs on author publish) | 120M | github.com/pngjs/pngjs |

`[VERIFIED: npm registry — npm view + gsd-tools package-legitimacy check, both verdict OK]`

Two load-bearing facts:
- **`pixelmatch@8.0.0` is ESM-only** (`"type":"module"`, pixelmatch has been ESM-only since 6.0.0). `vue/next` is `"type":"module"`, so a `.js`/`.mjs` harness can `import pixelmatch from 'pixelmatch'`, but a **`.cjs` harness cannot `require()` it** — write the diff harness as ESM (`.mjs`, or `.js` under the module-type package) or use dynamic `import()`. `pngjs@7.0.0` is CommonJS and importable from either. `[VERIFIED: npm view type/main for both]`
- **License is ISC for pixelmatch, not MIT** (CONTEXT D-04 said "MIT"). ISC is a permissive, OSI-approved, no-copyleft licence functionally equivalent to MIT — acceptable under the same policy, but note the discrepancy in the operator checkpoint. `[VERIFIED: npm view license]`

Both must go into a NEW **`pins.cjs` P7 group** (following the P3/P4/P5/P6 pattern: exact pin asserted in `package.json` AND resolved in `yarn.lock`). `[VERIFIED: vue/next/tests/unit/pins.cjs:44-84,187-195]`

### Harness shape

- **Capture:** use Cypress `cy.screenshot()` per route against each app's dev server (Vue 3 via `run-oracle.sh`, Vue 2 via `yarn serve`). Capture at a **fixed viewport** — the Vue-3 specs use `cy.viewport(1536, 754)` `[VERIFIED: rollbar-redaction.spec.js:52]`; reuse it for determinism. Write to `vue/<app>/cypress/screenshots/` (gitignored, already copied back by `ci-image-run.sh`). `[VERIFIED: vue/scripts/ci-image-run.sh copies cypress/screenshots]`
- **Diff:** read each PNG pair with `pngjs` (`PNG.sync.read`), run `pixelmatch(img1.data, img2.data, diff.data, width, height, { threshold, includeAA: false })`, write the diff PNG and the changed-pixel count. `threshold` ~0.1 (0 = exact, 1 = ignore all) tolerates anti-aliasing; `includeAA:false` ignores anti-aliased pixels (BS4→BS5 font/border rendering).
- **Dimension guard:** pixelmatch throws if the two images differ in size — resize/crop to the min common box or fail loudly with a clear message (BS5 reflow can change page height).
- **Ignore regions:** for known-permitted BS5 visual deltas, blank out rectangles (fill both images' region with a constant) before diffing — e.g. the toast area, chart canvases, the impersonation countdown, relative-time cells (see Pitfall 4). Keep the ignore list small and documented; the permitted deltas are exactly the ones the ROADMAP allows (BS5 look, toast look, Chart.js 4 rendering, dayjs wording).
- **Output:** a per-route report (changed-pixel count + diff image path). The **review** of this output is an operator gate (D-04) — the harness reports, the operator judges.
- **Location:** `vue/next/` (e.g. `vue/next/scripts/screenshot-diff.mjs`), no freeze.

### Every route to capture (from `vue/next/src/router.js`)

`[VERIFIED: vue/next/src/router.js:33,41-80]`

Public (no auth): `/#/login`, `/#/password-reset`, `/#/error`, `/#/oauth-return`.
Authenticated `/#/app/*`: `dashboard`, `devices`, `device/:udid` (needs a fixture UDID), `apikeys`, `repositories`, `history` (→ redirects to `history/audit`), `history/audit`, `history/builds`, `rsakeys`, `transformers`, `transformer/:utid` (needs a fixture UTID — the CM6 editor), `enviros`, `channels`, `profile`, `admin/users` (needs an admin session).
Catch-all: any unknown path → `RootError` (the 404 Error page).

The five SEC-01 scenes (login, dashboard, devices, transformer editor, a modal) are a subset; the screenshot diff is the superset (every route). `:udid`/`:utid`/admin routes need the shared fixtures + a stubbed admin profile (the specs already do this via `cy.stubThinxApi`).

---

## §6 — Pitfalls / known traps

### Pitfall 1 — The Vue 2 freeze covers the whole `vue/` tree except `vue/next`
`vue/scripts/check-vue2-freeze.cjs` fails any commit touching `vue` **excluding `vue/next`** without a `Vue2-Freeze:` trailer, and runs non-strict in `test:unit` (CI) and `--strict` in `.husky/pre-push`. `[VERIFIED: vue/scripts/check-vue2-freeze.cjs:5-10,37 + vue/FREEZE.md]` This means `vue/tests/security/csp-browser.cjs`, `vue/tests/unit/table-row-contrast.cjs`, `vue/perf-budget.json`, and `vue/scripts/perf-regression-spotter.js` are **all frozen**. CONTEXT phrases D-02/D-03 as "update"/"replace"/"rewrite" these files, but editing them in place trips the freeze (and re-baselining `vue/perf-budget.json` would also break Vue 2's live `build:perf` gate in `test-vue-console`). **Neutralize:** build the Vue-3 equivalents as NEW files under `vue/next/`, leaving the frozen tree untouched. Flag the "edit-in-place vs new-file" interpretation to the operator; if edit-in-place is chosen, each such commit needs a `Vue2-Freeze: parity-fix <reason>` trailer.

### Pitfall 2 — No browser driver is installed for the CSP/contrast browser tests
Playwright is in no `package.json` and nowhere in `node_modules`; `chrome-remote-interface` is only a Cypress transitive. `[VERIFIED: §3]` A plan that assumes `require('playwright')` "just works" will fail at `node tests/security/csp-browser.cjs`. **Neutralize:** either add a pinned driver (Playwright, operator legitimacy gate + `--ignore-scripts` + `CHROME_PATH`/`npx playwright install chromium`), or implement the CSP/contrast browser checks as Cypress specs (Cypress Chromium is already present). Decide before planning the SEC-01/contrast slices.

### Pitfall 3 — Cold-Vite dependency-optimizer reload (known Phase 5/6 flake)
Vite's first dev-server request triggers esbuild dependency pre-bundling; a full-reload mid-navigation can make a lazy route chunk arrive late and vue-router restore the old URL. The router already works around the Dashboard case by importing it eagerly (`Dashboard` is a static import, not `() => import()`), with a comment citing 06-10. `[VERIFIED: vue/next/src/router.js:11-14]` **Neutralize for a stable oracle/screenshot run:** warm the dev server before the first spec/capture (one throwaway `cy.visit('/')` or a readiness probe), and/or let `run-oracle.sh`'s existing 60-retry port wait settle; do not start capturing on the very first cold navigation.

### Pitfall 4 — Screenshot nondeterminism
Sources of per-run pixel churn that are NOT real regressions: web-font swap (FOUT), CSS transitions/animations (`animate.css` is a dependency `[VERIFIED: vue/next/package.json:31]`), chart.js canvas + amCharts canvas (anti-aliased, non-deterministic sub-pixel), the **MM:SS impersonation countdown** (ticks every second), and **dayjs relative times** ("Last seen 3 minutes ago"). **Neutralize:** inject CSS to disable animations/transitions (`* { animation: none !important; transition: none !important; }`) before capture; stub `Date`/clock (`cy.clock`) so the countdown and dayjs output are fixed; blank chart/canvas regions and relative-time cells via pixelmatch ignore-regions; wait for fonts (`document.fonts.ready`) before `cy.screenshot()`; use the fixed `1536×754` viewport. These are the "permitted BS5 deltas" plus the dynamic content — ignore both deliberately, do not loosen the global threshold.

### Pitfall 5 — amCharts/CM6/chart.js lazy chunks vs perf patterns
The three biggest route chunks are amCharts (`ColorSet` 507 KB, `worldLow` 245 KB, `maps` 228 KB) and the CM6 `TransformerEditor` (407 KB). `[VERIFIED: §4d]` They are **async/lazy** (route-level), so they belong under the perf `warnings.routeJsChunk` threshold, not the initial-chunk budget. A naive `initialAssetPatterns` that accidentally matches them (e.g. matching all `assets/*.js`) would wrongly count them as initial and either fail the build or inflate the initial budget. Keep the initial set to the entry (`index-*`) + its index.html static imports only.

### Pitfall 6 — Ingress NAT hides client IPs (do not propose IP-based CSP/allowlist tuning)
Per `AGENTS.md`: swarm ingress NAT shows `10.0.0.2` for every client; Traefik/API see one IP. Do not add IP allowlists, rate limits, or trust-proxy tuning as "hardening" — out of scope and ineffective until publishing is host-mode/PROXY. The CSP smoke must not assert anything about client IPs.

### Pitfall 7 — `thinx-staging` push IS production; the real CI oracle run is operator-gated
A `thinx-staging` push deploys to production, and `thinx-staging` is ~125 commits ahead of origin (D-05). The autonomous run must NOT push to trigger the real `oracle_vue_next`/CI — that is the deferred operator step. Build and verify locally only.

---

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| `pixelmatch@8.0.0` | npm | 2026-10-06 (>14d) | 17.2M/wk | github.com/mapbox/pixelmatch | **OK** | Approved — exact-pin, `--ignore-scripts`, pins.cjs P7, operator legitimacy checkpoint (D-04). ESM-only; ISC (not MIT). |
| `pngjs@7.0.0` | npm | 2023-02-20 (>14d) | 120M/wk | github.com/pngjs/pngjs | **OK** | Approved — exact-pin, `--ignore-scripts`, pins.cjs P7, operator legitimacy checkpoint (D-04). CJS; MIT; `prepublish` only (no consumer install hook). |
| `playwright` (IF chosen for §3/§4c) | npm | — | — | github.com/microsoft/playwright | NOT YET CHECKED | Only if the browser-driver decision picks Playwright over a Cypress-based harness. Run the legitimacy gate + pin in P7 before adding. Note: its browser download is a post-install step suppressed by `--ignore-scripts` — needs `CHROME_PATH` or a separate `npx playwright install chromium`. |

**Packages removed due to [SLOP] verdict:** none.
**Packages flagged as suspicious [SUS]:** none. All verified OK via `gsd-tools query package-legitimacy check --ecosystem npm pixelmatch pngjs` (no postinstall, not deprecated, high downloads, real repos). Each still installs behind the D-04 operator blocking-human legitimacy checkpoint.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | all | ✓ | 25.1.0 (host); CI image `thinxcloud/console-build-env:vue` Node 24 | — |
| yarn (classic) | installs | ✓ (CI) | 1.x | — |
| Cypress | oracle + browser harnesses | ✓ | 16.3.0 (both trees) | — |
| Vite | Vue 3 dev/build | ✓ | 8.3.7 | — |
| vue-cli-service | Vue 2 serve/build | ✓ (`vue/` devDeps) | @vue/cli-service ^5 | needs `--openssl-legacy-provider` |
| Playwright | Vue 2 csp-browser.cjs (and a Vue 3 port, IF chosen) | ✗ | — | Cypress-based browser harness (Chromium already bundled); or `CHROME_PATH` + external playwright |
| pixelmatch / pngjs | screenshot diff | ✗ (not yet added) | — (target 8.0.0 / 7.0.0) | none — must be installed behind the D-04 checkpoint |
| Fresh `vite build` in this sandbox | perf re-baseline numbers | ✗ (sandbox-denied here) | — | Committed Phase-6 dist used for layout/sizes; planner re-runs spotter |

**Missing dependencies with no fallback (blocking a plan step):**
- `pixelmatch` + `pngjs` for the screenshot diff — installed behind the D-04 operator legitimacy checkpoint.

**Missing dependencies with fallback:**
- Playwright — the CSP/contrast browser checks can be Cypress specs instead (Chromium already present).

## Validation Architecture

> `.planning/config.json` not read in this session; treat nyquist_validation as enabled (default).

### Test Framework
| Property | Value |
|----------|-------|
| Oracle (both apps) | Cypress 16.3.0 (`vue/next/scripts/run-oracle.sh` for Vue 3; `yarn test` for Vue 2) |
| Vue 3 node suite | `yarn test:unit` (contract/unit/csp-static/drift/stores/rollbar + `vitest run`) `[VERIFIED: vue/next/package.json:13]` |
| Vue 3 contract | `yarn test:contract` (source + dist + `csp.cjs --dist`) `[VERIFIED: :18]` |
| Construct gate | `node vue/scripts/check-vue2-constructs.cjs` (enforced over `next/src`) |
| CI job | `test-vue-next` (CircleCI) `[VERIFIED: .circleci/config.yml:304-323]` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| TEST-03 | Same specs green on both apps, zero `[Vue warn]` | e2e | Vue3 `bash vue/next/scripts/run-oracle.sh`; Vue2 `yarn test` (in `vue/`) | ✅ harness exists; ❌ both-apps driver/plan |
| TEST-03 | No Vue 2 constructs in `vue/next/src` | static | `node vue/scripts/check-vue2-constructs.cjs` | ✅ wired in CI |
| SEC-01 | Zero `securitypolicyviolation` under prod CSP; `__vue_app__` | browser | `node vue/next/tests/security/csp-browser.cjs` (NEW) | ❌ Wave 0 (needs driver) |
| SEC-01 | Dist runtime-only, no `unsafe-eval` | static | `yarn test:csp:dist` (`csp.cjs --dist`) | ✅ exists |
| CUT-01/D-03a | Rollbar redaction payload | browser + unit | `yarn test:logic`/vitest + `rollbar-redaction.spec.js` (extend) | ✅ exists; ❌ payload-shape assertion |
| CUT-01/D-03b | dist contract | static | `node tests/contract/dist-contract.cjs` | ✅ exists |
| CUT-01/D-03c | Browser computed-style contrast | browser | NEW Vue-3 contrast test | ❌ Wave 0 |
| CUT-01/D-03d | Re-baselined perf budget | static | NEW `vue/next` perf spotter + budget | ❌ Wave 0 |
| CUT-01/D-04 | Per-route screenshot diff | harness | NEW `vue/next/scripts/screenshot-diff.mjs` | ❌ Wave 0 (+ dep checkpoint) |

### Sampling Rate
- **Per task commit:** the relevant `yarn test:unit` / single-spec oracle run.
- **Per wave merge:** full `vue/next` `yarn test:unit` + `yarn build` + `yarn test:contract` + construct gate (the `test-vue-next` sequence), locally.
- **Phase gate:** both-apps oracle green + CSP smoke green + hardening suite green, then the operator checkpoint for the deferred human sign-offs.

### Wave 0 Gaps
- [ ] `vue/next/tests/security/csp-browser.cjs` — Vue-3 CSP smoke (`__vue_app__`, no `$toasted`, no eval allow-list), covers SEC-01. Needs browser-driver decision.
- [ ] `vue/next/tests/*` contrast (browser computed-style) — covers D-03c, replaces role of frozen `table-row-contrast.cjs`.
- [ ] `vue/next/perf-budget.json` + `vue/next/scripts/perf-regression-spotter.js` (copy) — covers D-03d; wire a `perf` step into `test-vue-next`.
- [ ] `vue/next/scripts/screenshot-diff.mjs` + `pixelmatch@8.0.0`/`pngjs@7.0.0` install (D-04 operator checkpoint) + `pins.cjs` P7 group.
- [ ] Both-apps oracle driver/plan (run the shared set against Vue 2 and Vue 3, record green).
- [ ] Browser driver for the two browser harnesses (Playwright pin OR Cypress-based implementation).

## Security Domain

`security_enforcement` assumed enabled. This phase IS security hardening (SEC-01 CSP) + redaction (OBS-01 adjacent).

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V5 Input Validation / Output Encoding | yes | CSP `script-src` without `unsafe-inline`/`unsafe-eval`; the browser smoke is the runtime proof `[VERIFIED: vue/next/tests/security/csp.cjs:34-39]` |
| V7 Error handling / Logging | yes | Rollbar scrub of 8 secret fields + nested + query tokens `[VERIFIED: rollbar-config.mjs:27-31]` |
| V14 Config / HTTP security headers | yes | 4-file CSP lockstep; `script-src-attr 'none'`; HSTS/headers in `default.conf` `[VERIFIED: vue/default.conf:27-37]` |
| V6 Cryptography | no | n/a for this phase |

### Known Threat Patterns for this stack
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Inline script / `eval` injection | Tampering/Elevation | CSP `script-src 'self' …` (no `unsafe-inline`/`unsafe-eval`), positive controls in the smoke `[VERIFIED: csp-browser.cjs:151-164]` |
| HTML event-handler attribute | Tampering | `script-src-attr 'none'` asserted `[VERIFIED: csp.cjs:39]` |
| Secret leakage via telemetry | Info disclosure | Rollbar `scrubFields` (append, never overwrite), query-token scrub `[VERIFIED: rollbar-config.mjs:40,112-148]` |
| New CSP origin smuggled by a dependency | Tampering | Vue 3 dist bundles everything locally; smoke under the no-new-origin policy `[VERIFIED: vue/default.conf CSP origin-set]` |

## State of the Art

| Old (Vue 2) | Current (Vue 3) | Impact |
|-------------|-----------------|--------|
| `el.__vue__` per-element root instance | `el.__vue_app__` on the mount container; globals under `config.globalProperties` | csp-browser probe rewrite `[VERIFIED: session.spec.js:21]` |
| `$toasted` / vue-toasted | bootstrap-vue-next `useToast()` behind `notify()` | delete the `$toasted` probe |
| webpack `js/app.<hex>.js` + `chunk-vendors` | Vite `assets/<name>-<base64url>.js` + single `index-*.css` | perf budget pattern rewrite `[VERIFIED: perf-budget.json:3-6 vs dist/assets]` |
| `CYPRESS_grep=` env | `@cypress/grep` 7 `--expose grep="..."` | grep invocation change `[VERIFIED: @cypress/grep README:94]` |
| SCSS-parse contrast check | browser computed-style contrast | truer, less fragile |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `device-map.spec.js` may be Vue-2-only / the Vue 3 map may be deferred and should be scoped out of the parity set | §1 | A spec that legitimately can't pass on Vue 3 blocks the parity proof; planner must confirm against the current Vue 3 Devices page |
| A2 | Fresh-build chunk sizes equal the committed Phase-6 dist (a fresh `yarn build` was sandbox-denied here) | §4d | Budget re-baseline numbers slightly off; the **layout/pattern** finding is independent of this and is VERIFIED. Planner re-runs the spotter. |
| A3 | A Cypress-based CSP/contrast harness is viable without Playwright (Cypress Chromium can observe `securitypolicyviolation` + `getComputedStyle`) | §3/§4c | If not, Playwright must be pinned (extra operator legitimacy gate). The existing Vue-3 oracle already captures `securitypolicyviolation` in Cypress, which supports viability `[VERIFIED: vue/next/cypress/support/e2e.js:19-23]` |
| A4 | `.planning/config.json` has nyquist_validation enabled (file not read) | Validation | If disabled, the Validation Architecture section is advisory only |

## Open Questions

1. **Edit frozen `vue/` harnesses in place vs new files under `vue/next/`?** CONTEXT D-02/D-03 say "update/replace/rewrite" the frozen files; the freeze guard + the live Vue-2 perf gate argue for new Vue-3 files. *Recommendation:* new files under `vue/next/`; raise at the operator checkpoint.
2. **Browser driver for CSP + contrast:** Playwright (port the Vue 2 harness, new pinned dep) vs Cypress-based (no new dep). *Recommendation:* Cypress-based unless a Playwright-specific capability is needed; decide before planning SEC-01/D-03c.
3. **pixelmatch licence is ISC, not MIT** (CONTEXT D-04 said MIT). Permissive/equivalent, but note it in the operator legitimacy checkpoint.

## Planner Handoff — natural plan slices

Tracer-first where each slice has a one-and-done proof. Every slice builds and verifies **locally**; the human sign-offs are one consolidated operator checkpoint (D-05).

1. **TEST-03 both-apps oracle run** — driver/plan that runs the shared parity set against Vue 3 (`run-oracle.sh`) and Vue 2 (`yarn test`), zero `[Vue warn]`, construct gate clean (already CI-enforced). Enumerate the final parity set (exclude Vue-3-only specs; confirm device-map). *Depends on:* nothing (harness exists). *Operator gate:* the real `oracle_vue_next` CI run (needs a push) — deferred.
2. **SEC-01 CSP browser smoke** — new `vue/next/tests/security/csp-browser.cjs`: `__vue_app__` probe, drop `$toasted` + eval allow-list, serve `vue/next/dist` under `vue/default.conf` (no `unsafe-eval`), five scenes, positive controls. *Depends on:* browser-driver decision (Q2). *Operator gate:* the driver/legitimacy decision IF Playwright is pinned.
3. **Hardening — Rollbar payload (D-03a)** — extend `rollbar-redaction.spec.js` with a post-scrub payload-shape assertion. *Depends on:* nothing. *Operator gate:* none.
4. **Hardening — dist contract (D-03b)** — optional `eval`/`new Function` static assertion in `dist-contract.cjs`; low priority. *Depends on:* nothing. *Operator gate:* none.
5. **Hardening — browser contrast (D-03c)** — new Vue-3 computed-style contrast test; carry over WCAG 4.5:1 + guards. *Depends on:* browser-driver decision (shares Q2 with slice 2). *Operator gate:* none.
6. **Hardening — perf budget (D-03d)** — new `vue/next` spotter + `perf-budget.json` matched to the Vite layout (entry `index-*` initial; amCharts/CM6 route chunks), re-baselined from a fresh build; wire a `perf` step into `test-vue-next`. *Depends on:* a fresh `yarn build`. *Operator gate:* none.
7. **Screenshot diff + dependency checkpoint (D-04)** — pixelmatch@8.0.0 + pngjs@7.0.0 (operator blocking-human legitimacy checkpoint, `--ignore-scripts`, exact-pin, `pins.cjs` P7), then `screenshot-diff.mjs` capturing every route on both apps with animation/clock/font neutralization + ignore-regions. *Depends on:* the dependency checkpoint (which is itself the operator gate); ESM harness (pixelmatch is ESM-only). *Operator gate:* (a) the dependency legitimacy checkpoint, (b) the visual review of the diff output.
8. **Operator checkpoint (D-05, end of phase)** — enumerate every deferred step: real `oracle_vue_next` CI push, manual walks (OAuth, password reset, laptop-sleep expiry, impersonation on the canary cookie against the real URL), screenshot-diff review, the "looks done but isn't" checklist, and the three Phase-8 operator decisions (rollback-window length ≥7 days/one release; who edits the gluster `default.conf` and when; ESM-only browser target). *Depends on:* slices 1–7.

**Suggested waves:** W1 = slice 1 (oracle) + slice 3 (Rollbar payload) + the slice-7 dependency checkpoint (unblocks W2). W2 = slices 2, 5 (browser harnesses), 6 (perf), 7 (screenshot diff), 4 (dist contract add-on). W3 = slice 8 (operator checkpoint).

## Sources

### Primary (HIGH confidence — files Read this session)
- `vue/next/scripts/run-oracle.sh`, `vue/next/package.json`, `vue/next/src/router.js`, `vue/next/src/main.js`, `vue/next/index.html`, `vue/next/vite.config.js`
- `vue/next/cypress.config.js`, `vue/cypress.config.js`, `vue/next/cypress/support/e2e.js`
- `vue/scripts/check-vue2-constructs.cjs`, `vue/scripts/check-vue2-freeze.cjs`, `vue/FREEZE.md`, `vue/scripts/ci-image-run.sh`, `vue/scripts/perf-regression-spotter.js`
- `vue/next/tests/security/csp.cjs`, `vue/next/tests/contract/dist-contract.cjs`, `vue/next/tests/unit/rollbar-config.mjs`, `vue/next/tests/unit/pins.cjs`, `vue/next/cypress/integration/rollbar-redaction.spec.js`
- `vue/tests/security/csp-browser.cjs`, `vue/tests/unit/table-row-contrast.cjs`, `vue/perf-budget.json`
- `vue/default.conf`, `src/default.conf`, `.planning/runbooks/swarm-configs/console-default.conf.prod`
- `thinx-device-api/.circleci/config.yml` (jobs `test-vue-console`, `test-vue-next`), `.planning/phases/07-parity-sweep-and-hardening/07-CONTEXT.md`, `.planning/ROADMAP.md`
- `vue/next/node_modules/@cypress/grep/README.md`
- `vue/next/cypress/integration/{session,impersonation,admin-impersonation,header}.spec.js` (the `__vue_app__` accessor)

### Secondary (verified via tool)
- npm registry (`npm view`) + `gsd-tools query package-legitimacy check` for `pixelmatch@8.0.0`, `pngjs@7.0.0` (versions, publish dates, licences, module type, install hooks, verdict OK)
- Committed `vue/next/dist/assets/` enumerated with `wc -c` + `gzip -c` (chunk names + raw/gz sizes)

## Metadata

**Confidence breakdown:**
- Parity run / grep gate (§1, §2): HIGH — every path/command Read this session; CI wiring verified.
- CSP smoke (§3): HIGH — CSP files, `__vue_app__` accessor, driver absence, runtime-only all verified. The driver *choice* is an open decision (A3).
- Hardening (§4): HIGH for a/b/c mechanics; perf sizes MEDIUM (committed dist, not a fresh build — A2).
- Screenshot diff (§5): HIGH on versions/legitimacy/module-type; harness shape is prescriptive-standard.
- Pitfalls (§6): HIGH — freeze scope, driver gap, cold-Vite, nondeterminism all grounded.

**Research date:** 2026-12-13
**Valid until:** ~2027-01-13 (stable repo state; re-check pixelmatch/pngjs versions and re-run the build before re-baselining the perf budget).
