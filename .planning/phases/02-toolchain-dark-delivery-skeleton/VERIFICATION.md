---
phase: 02-toolchain-dark-delivery-skeleton
verified: 2026-12-11T00:00:00Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - .circleci/config.yml
  - .planning/phases/02-toolchain-dark-delivery-skeleton/02-01-PLAN.md
  - .planning/phases/02-toolchain-dark-delivery-skeleton/02-01-SUMMARY.md
  - .planning/phases/02-toolchain-dark-delivery-skeleton/02-02-PLAN.md
  - .planning/phases/02-toolchain-dark-delivery-skeleton/02-02-SUMMARY.md
  - .planning/phases/02-toolchain-dark-delivery-skeleton/02-03-PLAN.md
  - .planning/phases/02-toolchain-dark-delivery-skeleton/02-03-SUMMARY.md
  - .planning/phases/02-toolchain-dark-delivery-skeleton/02-04-PLAN.md
  - .planning/phases/02-toolchain-dark-delivery-skeleton/02-04-SUMMARY.md
  - src/default.conf
  - vue/.dockerignore
  - vue/Dockerfile
  - vue/default.conf
  - vue/next/build-env.cjs
  - vue/next/package.json
  - vue/next/scripts/verify-dark-delivery.sh
  - vue/next/src/env.js
  - vue/next/tests/contract/dist-contract.cjs
  - vue/next/vite.config.js
covered_digest: "v4:sha256:74078d2147f6ae36b71b2a053a7e70216e302157d5092063fb338743e05ee3cb"
behavior_unverified: 0
overrides_applied: 1
overrides:
  - must_have: "On the real URL, a request with no cookie still gets Vue 2 unchanged, and a request carrying the canary cookie gets the Vue 3 dist with the same build hash (ROADMAP criterion 5, literal wording)"
    reason: "Operator decision D-07/D-08 in 02-CONTEXT.md: the live gluster map write and the live-URL canary proof are deferred to Phase 8; criterion 5 is satisfied in Phase 2 on the built image / standalone. ROADMAP wording intentionally left unedited (operator/handler change)."
    accepted_by: "operator (02-CONTEXT D-07/D-08, 2026-12-08)"
    accepted_at: "2026-12-08T00:00:00Z"
re_verification:
  previous_status: passed
  previous_score: 5/5
  gaps_closed: []
  gaps_remaining: []
  regressions: []
---

# Phase 2: Toolchain & Dark Delivery Skeleton Verification Report

**Phase Goal:** A Vue 3 app builds in CI at pinned versions and ships inside the production image **dark** (reachable only via a canary cookie on the real URL), with the build/env contract preserved and production behavior unchanged.
**Verified:** 2026-12-11
**Status:** passed (one accepted override, see Deferred Items)
**Re-verification:** Yes. The prior report went stale because `.circleci/config.yml`, `vue/next/package.json`, `vue/next/src/env.js` and `vue/next/vite.config.js` changed after it (Phase 3 shell/auth layer and the #589 esp-idf quick task). This pass re-checked the Phase 2 contract against the current tree. No Phase 2 regression found.

## Re-verification scope

Phase 3 additions under `vue/next/` (router, stores, auth, theme, Cypress oracle, extra deps) are expected and were not scored as regressions. What was re-checked is the Phase 2 contract: pinned Vite build, dual-dist image, cookie gating, preserved build/env contract.

What changed and what did not (from `git log` on the covered files):

| File | Last touched | Phase 2 contract effect |
|------|--------------|--------------------------|
| `vue/Dockerfile` | `31dfb27` (02-03, 2026-12-09) | Unchanged since Phase 2. |
| `vue/default.conf`, `src/default.conf` | `31dfb27`, `14300f4` (02-03) | Unchanged since Phase 2. |
| `vue/.dockerignore` | `31dfb27` (02-03) | Unchanged. |
| `vue/next/build-env.cjs`, `tests/contract/dist-contract.cjs` | `51da236` (02-01) | Unchanged. |
| `vue/next/package.json` | Phase 3 (`236c3de`, `ab9e0ef`, ...) | Seven exact deps added; all pins still exact. |
| `vue/next/src/env.js` | Phase 3 (`d7b0d18`) | Four more named `VUE_APP_*` reads added; still the sole reader. |
| `vue/next/vite.config.js` | Phase 3 (`d03e7aa`, `f87d8a3`) | Adds `Components` plugin and a Sass silence list; Phase 2 knobs intact. |
| `.circleci/config.yml` | Phase 3 (`611faa7`) | Adds `oracle_vue_next`; `test_vue_next` untouched. |

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | `vue/next/` builds in CI from its own `package.json` and tracked `yarn.lock` at exact pins; `vite.config.js` has `envPrefix` incl. `VUE_APP_`, `assetsInlineLimit: 0`, `server.proxy`, no `plugin-legacy`; unit-tested `build-env.cjs` | VERIFIED | `git ls-files` shows `vue/next/package.json` and `yarn.lock` tracked. A node check over `dependencies` and `devDependencies` found no non-exact spec (all 16 start with a digit). `pins.cjs` reports `pins OK: 9 checks, 17 pinned` (now 17, up from 10 after Phase 3 added seven) and confirms `yarn.lock` resolves each to exactly its pin, `@vitejs/plugin-legacy` absent, `type: module`, `engines.node >=22.13`, no `prepare`/`postinstall`. `vite.config.js` read directly: `envPrefix: ['VUE_APP_']`, `base: '/'`, `build.assetsInlineLimit: 0`, `server.proxy` for `/api` and `/device`, plugins `vue()`, `Components(...)`, `ignoreAmchartsExportDeps` (no legacy). `vite-config.mjs` gate: `envPrefix=["VUE_APP_"] proxy=/api,/device`. I ran `node tests/unit/build-env.cjs`: 18/18, including parity against the real frozen `vue/vue.config.js`. CI: `test_vue_next` (console) and `test-vue-next` (parent, line 304) both run `yarn install --frozen-lockfile --ignore-scripts`, `yarn test:unit`, `NODE_ENV=production yarn build`, `yarn test:contract`, then `check-vue2-constructs.cjs`. |
| 2 | Vue 3 placeholder shows the same 7-hex build hash, environment label and build year as Vue 2 for the same commit (precedence `VUE_APP_BUILD_HASH`, `CIRCLE_SHA1`, git short, `dev`; only exact `production` maps to production) | VERIFIED | `build-env.cjs` unchanged since `51da236`. Parity oracle runs the real `vue.config.js` in 5 scenarios (env hash, `CIRCLE_SHA1` only, preset year/env, empty hash falls to `CIRCLE_SHA1` with `Production` not mapping, no git gives `dev`): all pass. `vite.config.js` still calls `Object.assign(process.env, deriveBuildEnv(process.env))` before Vite loads env. `verify-dark-delivery.sh`: hash `abcdef0` found in the Vue 2 `/js/chunk-vendors.js` and the Vue 3 `/assets/index-*.js`. |
| 3 | Dist contract: `import.meta.env.PROD` true despite `ENV NODE_ENV=development`; no `process.env` in dist; `src/env.js` sole `import.meta.env` reader; no webpack-isms in `vue/next/src` with a guard; adapted CSP check passes on both dists | VERIFIED | `src/env.js` read directly: still exports `MODE_MARKER = import.meta.env.PROD ? 'thx-mode:prod' : 'thx-mode:dev'` and reads each `VUE_APP_*` as a named property (never the bare object). Phase 3 added `apiHostname`, `consoleHostname`, `landingHostname`, `rollbarAccessToken` in the same named-property style. `check-source-contract.cjs` on `src`: `OK: 0 source-contract violations` (it now also checks `page-primitive-import`); its selftest passes 65/65 (was 50). Local `vue/next/dist` (built 2026-12-10 01:47, after the last `env.js` edit): one `thx-mode:prod`, zero `thx-mode:dev`, zero `process.env`, zero `import.meta.env`. `dist-contract.cjs` run with the build env (`VUE_APP_BUILD_HASH=abcdef0 ENVIRONMENT=production`): `dist-contract OK: 1 js files, hash=abcdef0 env=production year=2026`. `csp.cjs` (src) and `csp.cjs --dist`: PASS (no inline JS, enforced script policy). Run with a different hash (`dev`) it correctly reports the literal missing, so the gate does discriminate. The one `VUE_APP_ROLLBAR_ACCESS_TOKEN` string in the dist is a warning message in the rollbar plugin, not an env object access. |
| 4 | One image carries both dists from named stages (Vue 2 at `/usr/share/nginx/html`, Vue 3 at `html-next`); `NODE_ENV=production` only on the Vue 3 build command; `.dockerignore` uses `**/node_modules`; flipping needs no image rebuild | VERIFIED | `vue/Dockerfile` read directly: stages `env`, `build-vue2`, `build-vue3`, runtime. `COPY --from=build-vue2 /home/node/build/dist .` into `/usr/share/nginx/html`; `COPY --from=build-vue3 .../dist /usr/share/nginx/html-next`. `NODE_ENV=production` once (`RUN NODE_ENV=production yarn build && yarn test:contract`); `ENV NODE_ENV=development` once in `env`; `--openssl-legacy-provider` only in `build-vue2`. In-image `RUN nginx -t && test -f .../html/index.html && test -f .../html-next/index.html`. The shared ARG/ENV block (`COMPOSE_PROJECT_NAME`, `API_HOSTNAME`, `ROLLBAR_ACCESS_TOKEN`, `VUE_APP_*`, `VUE_APP_BUILD_HASH`, ...) is byte-for-byte the legacy contract. `vue/.dockerignore` = `.DS_Store`, `**/node_modules`, `**/dist`. `dockerfile.cjs` gate passes. Flip = edit the conf `map` default (conf, not image content). |
| 5 | Dark delivery: no cookie gets Vue 2; canary cookie gets Vue 3 with same hash; `nginx -t` passes on legacy image without `html-next`; `check-console-headers.js` green | VERIFIED (PASSED by override for the "real URL" wording) | Map present in `vue/default.conf`, `src/default.conf` and the parent snapshot `.planning/runbooks/swarm-configs/console-default.conf.prod`: `map $cookie_thx_console $console_root { default /usr/share/nginx/html; "next" /usr/share/nginx/html-next; }` above `server {`; `location /` uses `root $console_root`. `add_header` count is 12 in each in-repo conf (unchanged). I ran `SKIP_BUILD=1 bash vue/next/scripts/verify-dark-delivery.sh` against the local `thx-dual-test` image: no cookie gives the Vue 2 `js/` layout; `thx_console=next` gives the Vue 3 `assets/` layout; unknown cookie value falls back to Vue 2; CSP and HSTS present on both responses; `nginx -t` passes for both in-repo confs on a bare image with no `html-next`; legacy-shaped container serves 200 by default and the cookie path 404s harmlessly; `verify-dark-delivery OK`, exit 0. Parent `node scripts/check-console-headers.js`: `HEADER-PARITY OK files=4`. |

**Score:** 5/5 truths verified (1 via accepted override for the literal "real URL" wording). 0 behavior-unverified: the only behavior-dependent truth (cookie map routing) has a behavioral test I executed.

### Deferred Items

| # | Item | Addressed In | Evidence |
|---|------|--------------|----------|
| 1 | Live gluster `map` write and canary-cookie proof on `console.thinx.cloud`; default flip | Phase 8 | 02-CONTEXT D-07/D-08; the ROADMAP Phase 2 scope note moves the live write and live-URL proof to Phase 8. The parent snapshot is marked "NOT LIVE until Phase 8". |

### Requirements Coverage

| Requirement | Source Plan | Verdict | Evidence |
|-------------|-------------|---------|----------|
| TOOL-01 (scaffold, own `package.json`, tracked `yarn.lock`, exact pins) | 02-01, 02-04 | SATISFIED | Files tracked; every spec exact; `pins.cjs` proves `yarn.lock` resolves all 17 pins; no `plugin-legacy`; CI jobs in both repos. |
| TOOL-02 (`vite.config.js` knobs) | 02-01, 02-02 | SATISFIED | `envPrefix: ['VUE_APP_']` (never `''`), `base: '/'`, `server.proxy`, `assetsInlineLimit: 0`, no legacy plugin; `vite-config.mjs` asserts the resolved config. |
| TOOL-03 (`build-env.cjs` unit-tested, reproduces `vue.config.js`) | 02-01 | SATISFIED | 18/18 including the real frozen `vue.config.js` as oracle; I ran it. |
| TOOL-04 (`src/env.js` sole `import.meta.env` reader; no `process.env` in dist; PROD true) | 02-01, 02-02 | SATISFIED | Source gate 0 violations; dist contract OK; `thx-mode:prod` x1; `process.env` 0. |
| TOOL-05 (dual-dist multi-stage Dockerfile; `NODE_ENV=production` on build command only; named stages; `.dockerignore **/node_modules`) | 02-03, 02-04 | SATISFIED | Dockerfile read directly; `dockerfile.cjs` green; built image holds both `index.html` files (re-verified by script). |
| TOOL-06 (webpack-isms removed + guard; explicit `.vue` ext; root `index.html`; catch-all) | 02-01, 02-02 | SATISFIED | Source-contract gate (0 violations; seeded selftest 65/65) bans `require`, `require.context`, `process.env`, `module.exports`, webpack globals, sass tilde and extensionless `.vue` imports; root `index.html` present; `boot-contract.mjs` confirms the `/:pathMatch(.*)*` catch-all and hash history, so Phase 3 has since exercised it too. |
| TOOL-07 (dark behind nginx cookie `map`; both dists in image; no rebuild to flip) | 02-03, 02-04 | SATISFIED on the built image; live URL deferred by D-07/D-08 | Map in all 3 lockstep files; behavioral proof re-executed (truth 5). |

Orphaned requirements: none. REQUIREMENTS.md maps TOOL-01..07 to Phase 2, all marked Done, and all seven IDs appear in the four plans' frontmatter.

### Required Artifacts

| Artifact | Status | Details |
|----------|--------|---------|
| `vue/next/{package.json,yarn.lock,vite.config.js,build-env.cjs,index.html,src/*}` | VERIFIED | Tracked, substantive, wired (`vite.config.js` to `build-env.cjs`; app to `src/env.js`). |
| `vue/next/tests/**` (pins, vite-config, ignore-amcharts, dockerfile, build-env, source-contract, dist-contract, csp, plus Phase 3 gates) | VERIFIED | Chained into `test:unit` / `test:contract`; every step in the chain was run and exited 0 (also theme-compile 11/11, hostnames, platforms, jwt, boot-contract, stores, rollbar-config, drift-guard 13/13). |
| `vue/next/vite-plugins/ignore-amcharts-export-deps.js` | VERIFIED | Wired in `vite.config.js`; 12 checks pass. |
| `vue/Dockerfile`, `vue/.dockerignore` | VERIFIED | See truth 4. |
| `vue/default.conf`, `src/default.conf`, parent `console-default.conf.prod` | VERIFIED | Map in lockstep; parent parity gate green (4 files). |
| `vue/next/scripts/verify-dark-delivery.sh` | VERIFIED | Executed, exit 0. |
| `.circleci/config.yml` `test_vue_next` + workflow entry without branch filters | VERIFIED | Read directly. The Phase 3 `oracle_vue_next` job is additive and separate. |
| Parent `.circleci/config.yml` `test-vue-next` gating both `vue-console-*` publish jobs | VERIFIED | Job at line 304; present in `requires` of both publish jobs (lines 1035, 1051). |

### Key Link Verification

| From | To | Status | Details |
|------|----|--------|---------|
| `vite.config.js` | `build-env.cjs` | WIRED | `Object.assign(process.env, deriveBuildEnv(process.env))` before Vite loads env; `envPrefix: ['VUE_APP_']`. |
| App | `src/env.js` | WIRED | Sole reader; named-property reads. |
| `Dockerfile` build-vue3 | contract gates | WIRED | `NODE_ENV=production yarn build && yarn test:contract` in one RUN; `default.conf` copied to `/home/node/build-next/default.conf` for the CSP read. |
| nginx `map` | `location /` root | WIRED | `root $console_root;`; behavioral proof on the built image. |
| CI `test-vue-next` | image publish | WIRED | `requires` in both parent publish jobs. |

### Data-Flow Trace (Level 4)

| Artifact | Variable | Source | Real data | Status |
|----------|----------|--------|-----------|--------|
| Vue 3 app | `buildHash`, `buildYear`, `environment` | `import.meta.env.VUE_APP_*` injected from `deriveBuildEnv` | Literals present in the built dist (`abcdef0`, `2026`, `production`); the gate fails when the expected literal is absent | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Build-env derivation + parity with frozen `vue.config.js` | `node tests/unit/build-env.cjs` | 18/18 | PASS |
| Full `test:unit` chain (each step run via node) | see `package.json` `test:unit` | all exit 0 | PASS |
| Source contract on `src` | `node tests/contract/check-source-contract.cjs` | 0 violations | PASS |
| Dist contract on local dist, build env | `VUE_APP_BUILD_HASH=abcdef0 ENVIRONMENT=production node tests/contract/dist-contract.cjs` | OK, 1 js file | PASS |
| Dist CSP | `node tests/security/csp.cjs --dist` | PASS | PASS |
| Vue 2 construct guard (run in CI after tests) | `node vue/scripts/check-vue2-constructs.cjs` | 0 constructs | PASS |
| Cookie-gated root selection on built image | `SKIP_BUILD=1 bash vue/next/scripts/verify-dark-delivery.sh` | 12 ok lines, exit 0 | PASS |
| Parent header parity | `node scripts/check-console-headers.js` | `HEADER-PARITY OK files=4` | PASS |
| Vue 2 freeze guard | `node vue/scripts/check-vue2-freeze.cjs --strict` | `OK: 6 in-scope commit(s) since vue2-frozen, all trailered` | PASS |

Not independently done:
- A fresh `vite build` into a scratch directory was denied by the sandbox, so the dist checks ran on the existing local `vue/next/dist`. It was built after the last `src/env.js` edit and passes every gate.
- The `thx-dual-test` image was not rebuilt. It predates Phase 3 (its Vue 3 bundle name differs from the local dist), but `vue/Dockerfile` and both confs are unchanged since Phase 2, so the nginx routing it proves is the same artifact. A CI-built image and the live host were not re-checked (out of scope).

### Probe Execution

No `scripts/*/tests/probe-*.sh` probes are declared by the Phase 2 plans. `verify-dark-delivery.sh` is the declared standalone proof and was executed.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| (none) | | | | No `TBD`/`FIXME`/`XXX` in any covered Phase 2 file. The pre-existing `# TODO` at `.circleci/config.yml` (thinx-docker-repo/sonarcloud) is unrelated and carries no debt-marker weight. |

### Human Verification Required

None. The live-URL canary proof is a Phase 8 item by operator decision, not a Phase 2 human check.

### Gaps Summary

No gaps and no regressions. The later-phase edits to `package.json`, `env.js`, `vite.config.js` and `.circleci/config.yml` kept every Phase 2 invariant: exact pins resolved by the tracked lock (now 17), `envPrefix` restricted to `VUE_APP_`, `env.js` still the sole `import.meta.env` reader with named-property reads, the dist contract and CSP gates green, and `test_vue_next` / `test-vue-next` unchanged and still gating image publish. The Dockerfile, both nginx confs, `build-env.cjs` and the dist contract have not changed since Phase 2, and the cookie map routing still behaves as specified.

Warnings for the operator (not gaps):

1. **ROADMAP wording mismatch (known).** Criterion 5 ("on the real URL") still contradicts D-07/D-08. Accepted as an override; amending the ROADMAP would stop a later audit re-flagging it.
2. **"Dark" is trivially true until Phase 8.** The live map is not installed, so the Vue 3 dist cannot be reached on `console.thinx.cloud` at all. The live-URL half of the goal stays untested until Phase 8.

---

_Verified: 2026-12-11_
_Verifier: Claude (gsd-verifier)_
