# Phase 08 — Cutover & Retirement — Research

**Researched:** 2026-12-13
**Domain:** nginx dark-delivery map flip, Docker Swarm gluster bind-mount edit, CSP parity gate, API reset-link host
**Confidence:** HIGH on the flip mechanics and the 4-file diff; MEDIUM on the reset-host config plumbing; HIGH on the shared-mount safety risk (verified in repo)
**Mode:** READ-ONLY research. No production/ssh/docker action taken. No files edited or committed.

## User Constraints (from 08-CONTEXT.md)

### Locked Decisions
- **D-08-01 (approach):** Plan the FULL phase now (flip runbook + retirement checklist) and land only
  no-production prep; do NOT split retirement into a separate phase. The phase stays open across the
  calendar gap: plan 1 = flip (criteria 1-2), later plan(s) = retirement (criteria 3-4) gated on window end.
- **D-08-02 (rollback window):** one full release cycle — the escape hatch stays until the next release ships, then Vue 2 may be retired.
- **D-08-03 (gluster edit owner/window):** operator pre-stages the edit repo-first in `thinx-swarm`, then applies it at the flip via `docker service update` (never restart.sh / docker stack deploy).
- **D-08-04 (browser target):** ESM-only, with a documented minimum-browser note in README/AGENTS. This is the one standalone no-production prep item landed now.

### Scope fences (hard)
- No autonomous production action. Staging rehearsal, production flip, live verification are operator-performed. A `thinx-staging` push IS the production deploy. Plan/prep repo-first only; do not push, do not edit the live gluster file, do not `docker service update`.
- Retirement is gated on the window end — no retirement task runs now.
- Reset-console-host fix (parent `lib/thinx/owner.js:548`) is PREPPED as a task in the flip plan and applied by the operator as part of the flip release, NOT landed autonomously now.
- Keep plaintext device port 7442 and plain MQTT working (console nginx proxies `/<64hex>` → `api:7442`; the flip must not touch that location). Never push to `main`.
- CSP unchanged in the flip release; the 4-file lockstep is mandatory; `console-live-headers.sh` / `check-console-headers.js` are the verification oracle.

### Deferred (out of scope)
- SEC-CSP-05 (per-host stricter CSP / dropping `'unsafe-eval'`) stays deferred (DEFER-05). Any CSP subtraction happens only at retirement, same 4-file lockstep.

## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| SEC-02 | Security headers/CSP unchanged across the flip | §Q4 oracle, §Q5 diff proves map flip is invisible to the parity checker |
| CUT-02 | Production serves Vue 3 by default with rehearsed rollback | §Q1 edit procedure, §Q3 rollback, §Q5 exact edit |
| CUT-03 | Vue 2 retired + repo simplified after window | §Q6 retirement checklist |

---

## Summary

The flip is a **two-line change to an nginx `map` block** replicated across four files, applied to
the live gluster file with `docker service update --force` (no image rebuild). The map block sits
*above* the `server {}` block, so it is **completely invisible to `check-console-headers.js`** (the
parser discards everything before `server {`), which is exactly why CSP and all security headers stay
byte-identical and the parity gate stays green across the flip. Rollback is the inverse edit on the
same file, effective in seconds, operator-owned.

**There is one blocking safety finding the planner MUST resolve before the flip (see §Q2):** the
gluster `console/default.conf` is bind-mounted read-only onto **both** console services — `thinx_vue`
(console.thinx.cloud, the Vue dual-root image with `html`=Vue2 + `html-next`=Vue3) **and**
`thinx_console` (rtm.thinx.cloud, the classic AngularJS image that has **only** `/usr/share/nginx/html`,
no `html-next`). Flipping the shared map default to `html-next` would make rtm.thinx.cloud serve a
non-existent root → 404 on `/`. The intended flip only targets console.thinx.cloud; the shared mount
makes it hit rtm too.

**Primary recommendation:** Plan the flip as the map-default inversion in the 4-file lockstep, but gate
it behind a prep task that makes the classic image survive a `html-next` default (recommended: a
`html-next → html` symlink in `src/Dockerfile`, rebuilt and deployed to `thinx_console` before the
flip — zero production effect until the map flips), OR un-share the `thinx_vue` mount. This is
operator-verify and must be settled in discuss/plan.

---

## Q1 — D-15 gluster edit procedure (repo-first, `docker service update`)

**Confidence: HIGH** (procedure verified verbatim in `console-csp-source-of-truth.md` §"Phase 25 state"
and `thinx-swarm-deploy-checkout.md`).

**Live path of the console default.conf on the nodes** `[VERIFIED: docker-swarm.yml:449 and :505]`:
```
/mnt/gluster/deployment/swarm/console/default.conf  ->  /etc/nginx/conf.d/default.conf  (ro)
```
Mounted identically on `console` (classic) and `vue` services. It lives inside its own git checkout
on the swarm — `/mnt/gluster/deployment/swarm` is a checkout of the **private `thinx-swarm`** repo
(`console/default.conf` in that repo), separate from this repo
`[CITED: .planning/runbooks/console-csp-source-of-truth.md:11,27]`.

**Repo→micro fast-forward-only flow** `[CITED: ~/Repositories/thinx-swarm/docs/ops-notes/thinx-swarm-deploy-checkout.md]`:
micro **cannot** fetch from GitHub (ssh rights lapsed; last fetch 2022). The working mechanism is to
edit in the workstation `thinx-swarm` repo, commit, push to origin, then **push over ssh into micro's
checkout** and fast-forward there — never edit in place:
1. From the workstation: `GIT_SSH_COMMAND="ssh -i ~/.ssh/DOKey2 -p2020" git push ssh://root@188.166.23.244/mnt/gluster/deployment/swarm master:refs/heads/<tmp>`
2. On micro: stash any local mods, `git merge --ff-only <tmp>`, verify, drop the temp ref; also push `master:refs/remotes/origin/master` so status reads clean.
Editing deploy files in place on micro leaves uncommitted changes that block later fast-forwards and
hide the real deployed state (the documented reason this flow exists).

**Apply procedure (D-15), on `micro`, in `/mnt/gluster/deployment/swarm`** `[CITED: console-csp-source-of-truth.md:125-134]`:
1. Commit the live `console/default.conf` as the rollback point.
2. Build the new file elsewhere and validate it against the real image:
   `docker run --rm --entrypoint nginx -v <new>:/etc/nginx/conf.d/default.conf:ro <thinx_vue image> -t`
3. Write it **in place** with `cat new > console/default.conf`. The single-file bind mount pins the
   inode — **never `mv` or `cp` over it** (that breaks the mount until the service restarts).
4. `docker service update --force --no-resolve-image thinx_console`, then the same for `thinx_vue`.
   `--force` makes new tasks re-read the mounted file; `--no-resolve-image` avoids a digest change.
5. Run `bash scripts/console-live-headers.sh`, commit the file, then refresh
   `console-default.conf.prod` and `rtm.thinx.cloud-server.post.nginx` and mirror both image configs.

**How the bind-mount beats the image copy:** both images bake `default.conf` at
`/etc/nginx/conf.d/default.conf` (`vue/Dockerfile:111`, `src/Dockerfile:66`), but the read-only bind
mount shadows that path, so the *gluster* file is what nginx reads in production. Editing the repo
image configs alone changes nothing live (proven in `console-csp-source-of-truth.md:7-25,36-42`).

**GSD/auto-mode note (CLAUDE.md):** in auto mode the classifier blocks executor spawns for production
ssh writes and denies one Bash call that both commits and pushes. The operator must run the flip in
default mode, keeping commit and push in separate calls. Plan must not attempt any of step 1-5.

## Q2 — Shared-file safety for `thinx_console` (BLOCKING finding)

**Confidence: HIGH** (every fact below read directly from repo files this session).

**Two console services, two images, one shared config file:**

| Service | Image | Router Host | Roots in image | Mount |
|---------|-------|-------------|----------------|-------|
| `console` (classic AngularJS) | `thinx/console:swarm` `[VERIFIED: docker-swarm.yml:443]` | `${WEB_HOSTNAME}` = rtm.thinx.cloud `[VERIFIED: docker-swarm.yml:481]` | **only** `/usr/share/nginx/html` `[VERIFIED: src/Dockerfile:63-64]` | shared gluster `default.conf` `[VERIFIED: docker-swarm.yml:449]` |
| `vue` (Vue 2 + Vue 3 dual) | `thinx/console:vue` `[VERIFIED: docker-swarm.yml:498]` | `${VUE_HOSTNAME}` = console.thinx.cloud `[VERIFIED: docker-swarm.yml:531]` | `html` (Vue 2) **and** `html-next` (Vue 3) `[VERIFIED: vue/Dockerfile:108-109]` | shared gluster `default.conf` `[VERIFIED: docker-swarm.yml:505]` |

The Vue dual-stage build copies `build-vue2 .../dist` → `/usr/share/nginx/html` and
`build-vue3 .../next/dist` → `/usr/share/nginx/html-next` `[VERIFIED: vue/Dockerfile:108-109]`. The
classic `src/` build copies only `.../html` → `/usr/share/nginx/html` `[VERIFIED: src/Dockerfile:63-64]`
and never builds an `html-next`.

**Gluster is a single shared file across both nodes.** Two nodes (`micro` sole manager, `core` worker);
services float between them with no placement constraints
`[CITED: ~/Repositories/thinx-swarm/docs/ops-notes/swarm-node-topology.md:7-10,44-49]`. The gluster
replicated volume presents the same `/mnt/gluster/deployment/swarm/console/default.conf` on both nodes,
so a single edit + `docker service update --force` reaches whichever node each task lands on.

**What a map-default flip changes at runtime:** `location /` uses `root $console_root;`
`[VERIFIED: vue/default.conf:57-58, src/default.conf:56-58]`. With no `thx_console` cookie,
`$console_root` = the map `default`. No image rebuild is needed to swap it — nginx re-reads the mounted
file on `service update --force`.

**THE RISK (operator-verify, must resolve before flip):** flipping the shared map `default` to
`/usr/share/nginx/html-next` makes **rtm.thinx.cloud** (the classic image, no `html-next`) resolve `/`
to a non-existent root → 404/500 for every default (no-cookie) visitor of the legacy console. The
intended flip targets only console.thinx.cloud, but the shared mount applies it to rtm too. A single
shared map default cannot express per-host behaviour.

**Resolution options for the planner (recommend operator picks in discuss/plan):**
- **(A, recommended, least divergence):** add a `html-next → html` symlink (or a copy) in the classic
  `src/Dockerfile` so a flipped default still serves the AngularJS app on rtm. This is a no-production-
  effect prep (harmless until the map flips), keeps the single-source-of-truth CSP model and the 4-file
  lockstep intact, and requires a `thinx_console` image rebuild+deploy *before* the flip (thinx-staging
  push builds `console-classic-registry`). After the flip: rtm default→html-next(→html)=AngularJS
  unchanged; console default→html-next=Vue 3.
- **(B):** give `thinx_vue` its own gluster file (un-share the mount) and flip only that. Breaks the
  "one file serves both consoles / identical CSP" invariant and needs the parity checker's canonical
  rethought.
- **(C):** rely on an explicit cookie on rtm (pin `thx_console=legacy` for legacy users) — fragile, no
  default protection.

The staging rehearsal (criterion 1) must reproduce **both** services against a copy of the flipped file
to catch this, not just the Vue host.

## Q3 — Rollback ownership + mechanics

**Confidence: HIGH.**

- **Mechanism:** restore the previous `console/default.conf` in place (the pre-flip commit kept as the
  rollback point in step 1), then `docker service update --force --no-resolve-image thinx_console` and
  `thinx_vue` `[CITED: console-csp-source-of-truth.md:136-142]`. No image rebuild — the map default
  reverts to `/usr/share/nginx/html` (Vue 2 on the vue host, AngularJS on rtm).
- **Speed:** effective as soon as the forced service update rolls a new task that re-reads the file —
  seconds to low tens of seconds per service. Clients with `thx_console=legacy` (or the old `next`)
  cookies are unaffected either way because the map still routes those values.
- **Owner:** the operator (D-08-03). Rollback is `git checkout` of the file in
  `/mnt/glusterfs/deployment/swarm` + the two forced updates. No autonomous action.
- **Escape hatch lifetime:** the `legacy` cookie stays for one full release cycle (D-08-02); only after
  the next release ships may Vue 2 be retired.

**Staging rehearsal (criterion 1) should cover:**
1. Apply the flipped file to a staging copy of **both** console services and confirm: Vue host default
   now serves Vue 3 (`html-next`), rtm/classic host default still serves a real root (validates the §Q2
   fix), the `legacy` cookie serves Vue 2 on the Vue host.
2. `nginx -t` against the real `thinx_vue` image (step 2 of D-15) and against the classic image.
3. `node scripts/check-console-headers.js` stays `HEADER-PARITY OK` with the flipped files (proves CSP
   untouched).
4. `bash scripts/console-live-headers.sh` against staging hosts returns `LIVE-HEADERS OK`.
5. Rehearse the rollback edit + forced update and re-verify.

## Q4 — The verification oracle

**Confidence: HIGH** (both scripts read in full this session).

Both live in the **parent** repo under `scripts/` (not in `services/console`):
- `scripts/console-live-headers.sh` `[VERIFIED: parent repo scripts/console-live-headers.sh:1-52]`
- `scripts/check-console-headers.js` `[VERIFIED: parent repo scripts/check-console-headers.js:1-484]`

**`console-live-headers.sh`** — live edge probe (read-only, needs `curl`; runs from a host that can
reach the public hosts, e.g. the operator laptop):
- Hosts: `rtm.thinx.cloud console.thinx.cloud`; paths `/ /index.html /app/ /p25-header-404 /api/p25-header-probe` (:17-18).
- Asserts per response: exactly one `Content-Security-Policy` header (`csp=1`),
  `X-Permitted-Cross-Domain-Policies: none` (`xpcdp=none`), `Referrer-Policy: strict-origin-when-cross-origin`
  (`referrer=1`), `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()`
  (`permissions=1`, the exact D-14 value, :19), and HTTP 200 on `/` and `/index.html` (:39-41).
- Prints `LIVE-HEADERS OK` or `LIVE-HEADERS FAIL {n}` and exits 1 on any failure (:46-51). Only header
  names and fixed values are printed — no secrets.

**`check-console-headers.js`** — static parity gate (dependency-free, only `fs`/`path`; run in CI as the
`test` step "Console header parity (SEC-CSP-04)"):
- **Canonical input:** `.planning/runbooks/swarm-configs/console-default.conf.prod` (the gluster copy).
  **Compared:** `services/console/src/default.conf`, `services/console/vue/default.conf`,
  `.planning/runbooks/swarm-configs/rtm.thinx.cloud-server.post.nginx` `[VERIFIED: check-console-headers.js:56-61]`.
- Normalises server-level `add_header`s: names lower-cased, values collapsed; CSP split into directives
  (sources sorted, `__WEB_HOSTNAME__`/`__NGINX_HOST__` placeholders dropped) and compared set-wise;
  Permissions-Policy compared as a set `[VERIFIED: check-console-headers.js:258-298,262-272]`.
- **Fails** on: drift, `add_header` inside any `location`/nested block (LOCATION-ADD-HEADER — nginx then
  drops every inherited server header), a proxy block whose effective `proxy_hide_header` set lacks CSP
  (PROXY-CSP-NOT-HIDDEN, D-19), a CSP `add_header` without `always` (CSP-NOT-ALWAYS), duplicate CSP/header,
  empty value, no server-level header, missing/unparseable file `[VERIFIED: check-console-headers.js:43-46,196-253]`.
- **The one allowed difference:** `vue/default.conf` (EVAL_OPTIONAL, :64) may omit `'unsafe-eval'` from
  `script-src`; only that token, only script-src, only that file `[VERIFIED: check-console-headers.js:63-64,351-363]`.
- `--live PATH` adds a fresh copy of the live gluster file as a compared input; `--canonical PATH`
  swaps the canonical `[VERIFIED: check-console-headers.js:434-457]`. Exit 0 `HEADER-PARITY OK files=N`
  / exit 1 `HEADER-PARITY FAIL …`.

**Why criterion 2 ("CSP/headers unchanged, no per-location add_header") is met by a map-only flip:** the
parser skips everything before `server {` — `serverStart = source.search(/^[ \t]*server[ \t]*\{/m); body = source.slice(serverStart)`
`[VERIFIED: check-console-headers.js:143-149]`. The `map` block is above `server {`, so **the flip is
invisible to the parity checker**: headers and locations are untouched, parity stays `OK`, and live
headers are unchanged. The planner's verification task is simply: run `check-console-headers.js` (and
`--live` the staged file) and `console-live-headers.sh` before and after; both must stay green with no
diff in the header lines.

## Q5 — The 4-file lockstep diff (exact minimal edit)

**Confidence: HIGH** (all three repo copies read; live file inferred from `.prod` snapshot — operator
confirms the live file matches before editing).

**The four files** (D-08 / CONTEXT): (1) the **live gluster file**
`/mnt/gluster/deployment/swarm/console/default.conf` (in the `thinx-swarm` repo), (2)
`.planning/runbooks/swarm-configs/console-default.conf.prod` (parent repo snapshot), (3)
`services/console/vue/default.conf`, (4) `services/console/src/default.conf`.

**Current map block — byte-identical in all three repo copies**
`[VERIFIED: vue/default.conf:5-8, src/default.conf:5-8, console-default.conf.prod:6-9]`:
```nginx
map $cookie_thx_console $console_root {
    default  /usr/share/nginx/html;
    "next"   /usr/share/nginx/html-next;
}
```

**The exact flip edit (invert default to Vue 3, add a `legacy` escape hatch):**
```nginx
map $cookie_thx_console $console_root {
    default   /usr/share/nginx/html-next;
    "next"    /usr/share/nginx/html-next;
    "legacy"  /usr/share/nginx/html;
}
```
- `default` → `html-next` makes Vue 3 the default. `"legacy"` → `html` is the Vue-2 escape hatch
  (`thx_console=legacy`). The `"next"` line is now redundant (equals default) and MAY be dropped; keeping
  it is harmless and preserves any existing `thx_console=next` cookie holders on Vue 3. Recommend keeping
  it for one cycle, then dropping at retirement.
- **Nothing else changes.** Do not touch any `add_header`, any `location`, the CSP, or the proxy blocks.
  The map is the only edit, in all four files, same change.
- Because the map value is a fixed literal allow-list, the cookie value never reaches a filesystem path
  (CONTEXT/`vue/default.conf:1-4` comment) — no path-injection surface.

**Drift between the three repo copies today (cosmetic; preserve it, do not "fix" it during the flip):**
- `vue/default.conf`: CSP uses `__NGINX_HOST__` placeholder; **omits `'unsafe-eval'`** from `script-src`
  (the allowed EVAL_OPTIONAL difference); `#charset utf-8;` commented (:16); has `/status` and
  `/server_status` stub locations (:91-99); has **no** `/login` or `/logout` proxy locations.
- `src/default.conf`: CSP uses `__WEB_HOSTNAME__` placeholder; keeps `'unsafe-eval'`; has
  `/login` `/logout` `/api/` `/device/` proxy locations; `charset utf-8; source_charset utf-8;`.
- `console-default.conf.prod`: bare hostnames (no placeholder); keeps `'unsafe-eval'`; has
  `/login` `/logout` `/api/` `/device/`; only `/nginx_status`. First line marks it "NOT LIVE until
  Phase 8: snapshot of the dark-delivery edit" `[VERIFIED: console-default.conf.prod:1]` — i.e. the
  `.prod` snapshot already contains the map seam but the *live* file still has the pre-flip default (D-07).
- These differences are all **invisible to the parity checker** (placeholders dropped; EVAL_OPTIONAL
  carve-out; location-set differences only matter if they carry `add_header` or an unhidden proxy CSP,
  which they don't). All proxy locations already set `proxy_hide_header Content-Security-Policy`
  `[VERIFIED: vue/default.conf:47,67,79; src/default.conf:46,65,77,90,102]`.

**Operator-verify:** confirm the live gluster file's current map default is still `html`
(pre-flip) and that its non-map body matches `console-default.conf.prod` before applying, since the
live file is the source of truth and this research read the snapshot, not the live file.

## Q6 — Retirement mechanics (criteria 3-4, deferred plan)

**Confidence: HIGH on the code to remove; MEDIUM on CSP subtraction candidates (operator-verify).**

Gated on window end (one release cycle). Checklist for the later plan(s):

- **Dual-stage Dockerfile** `[VERIFIED: vue/Dockerfile:51-109]`: remove the `build-vue2` stage
  (:52-79), its `ENV NODE_OPTIONS=--openssl-legacy-provider` (:53), and the
  `COPY --from=build-vue2 /home/node/build/dist .` into `/usr/share/nginx/html` (:108). Promote the Vue 3
  dist into `/usr/share/nginx/html` (so the single served root exists in the image) and drop `html-next`.
- **`--openssl-legacy-provider`** is used **only** by the Vue 2 (webpack/@vue/cli-service 5) build
  `[VERIFIED: vue/Dockerfile:53; vue/package.json:7 "build": "vue-cli-service build"]` and the CI legacy
  job `[VERIFIED: .circleci/config.yml:100]`. Vue 3 builds with Vite and no legacy provider
  `[VERIFIED: vue/next/package.json:10 "build": "vite build"; engines node ">=22.13" :6-7]`. Retirement
  drops the flag entirely.
- **Promote `vue/next/` → `vue/`:** make the Vite/Vue 3 tree the primary. Collapse the `next/`
  sub-layout the Dockerfile expects (`COPY next/package.json next/yarn.lock`, `COPY next/ ./`,
  `test:contract` reads `../default.conf`) `[VERIFIED: vue/Dockerfile:86-94]`.
- **Remove the map seam** from all 4 files: `location /` points at a single fixed root
  (`/usr/share/nginx/html`) once Vue 3 lives there; delete the `map $cookie_thx_console` block and the
  `thx_console` cookie machinery. Same 4-file lockstep. After this, the shared-mount §Q2 risk disappears
  (both images serve their own `html`).
- **Vue 2 freeze machinery to delete** `[VERIFIED: vue/FREEZE.md; vue/scripts/check-vue2-freeze.cjs; vue/package.json:17]`:
  the `vue2-frozen` tag drift checks, `vue/scripts/check-vue2-freeze.cjs` (+ its `--selftest`), the
  `.husky/pre-push` `--strict` guard, `vue/FREEZE.md`, and the `check-vue2-freeze.cjs` /
  `check-vue2-constructs.cjs` entries in the `test:unit` chain.
- **Dual-tree test harness:** today `test:unit` runs the Vue 2 unit suite (`vue/package.json:17`) and the
  Vue 3 specs run in CI jobs `test_vue_next` / `oracle_vue_next` `[VERIFIED: .circleci/config.yml:130,201,215-226]`.
  After retirement collapse to the single (Vue 3) tree's suites.
- **CSP subtraction (Vue-2-only origins):** the strongest candidate is `'unsafe-eval'` in `script-src` —
  the canonical/classic CSP keeps it, and the Vue 3 build already asserts its absence
  (`vue/tests/security/csp.cjs`, run as `yarn test:csp:dist`) `[VERIFIED: vue/Dockerfile:79; check-console-headers.js:118-123]`.
  Dropping it is the **SEC-CSP-05** follow-up (DEFER-05). Other origins (`cdnjs.cloudflare.com`,
  `d37gvrvc0wt4s1.cloudfront.net`) are **not verified** as Vue-2-only — treat as `[ASSUMED]` and
  operator-verify against the Vue 3 bundle before subtracting. Classic console (rtm/`src/`) retirement is
  a **separate** effort governed by the `build_legacy_console` kill switch
  `[CITED: .planning/runbooks/legacy-console-build-gate.md §1]`, not part of the Vue-2 retirement.

## Q7 — The reset-console-host fix (parent `lib/thinx/owner.js`)

**Confidence: HIGH on the current behaviour; MEDIUM on the exact config plumbing (operator-verify).**

**Current code** `[VERIFIED: lib/thinx/owner.js:541-549]`:
```js
// AUTH-RESET-ORIGIN: same host (public_url) serves both consoles; only the
// path differs. ...
const reset_path = (user.reset_console === "vue") ? "/#/password-reset" : "/password.html";
const url = app_config.public_url + reset_path + "?reset_key=" + reset_key + "&owner=" + owner;
```
- `user.reset_console` is set at init time: `(client === "vue") ? "vue" : "legacy"`
  `[VERIFIED: lib/thinx/owner.js:201]`; `client` comes from the request body/query `client` marker
  `[VERIFIED: lib/router.user.js:52-53]` and the Vue console sends `"vue"`.
- `app_config.public_url` is the single configured console/API FQDN
  `[VERIFIED: conf/config-sample.json:5 "public_url"]`. In production it is the **legacy/API host
  rtm.thinx.cloud** (`${WEB_HOSTNAME}`; see CLAUDE.md CORS origins and `docker-swarm.yml:481`). There is
  **no console-host config key in the API** — a repo-wide grep found only `public_url` and `api_url`
  `[VERIFIED: grep lib/ conf/ — no CONSOLE_HOSTNAME/console_url in API code]`.

**The defect at the flip:** a `client:"vue"` reset builds
`https://rtm.thinx.cloud/#/password-reset?...`. But rtm.thinx.cloud serves the **classic AngularJS**
console (`thinx_console`), which has no `/#/password-reset` hash route — that route only exists on the
**Vue** host console.thinx.cloud (`thinx_vue`). So the Vue reset link lands on the wrong console. The
comment's premise ("same host serves both consoles") is already false and becomes materially broken when
Vue 3 is the default console users operate.

**Minimal correct change (prep as a task, operator applies in the flip release):**
```js
const reset_host = (user.reset_console === "vue")
    ? (app_config.console_url || app_config.public_url)   // Vue console FQDN, fallback preserves old behaviour
    : app_config.public_url;
const reset_path = (user.reset_console === "vue") ? "/#/password-reset" : "/password.html";
const url = reset_host + reset_path + "?reset_key=" + reset_key + "&owner=" + owner;
```
plus update the stale `:541-542` comment. Requires a new config value `console_url` =
`https://console.thinx.cloud` (operator adds it to production `conf/config.json` / the gluster
`thinx.yml` env; add to `conf/config-sample.json` and `config-localhost.json` too). The `|| public_url`
fallback keeps single-host and localhost installs working unchanged.

**Operator-verify:** (1) the exact config surface (a `config.json` key vs a `CONSOLE_HOSTNAME`/`VUE_HOSTNAME`
env read by the API service — note the API service env in `docker-swarm.yml` does **not** currently carry
`VUE_HOSTNAME`); (2) that `/#/password-reset` is the live Vue 3 route; (3) no test asserts the current
`public_url`-only URL (check `ZZ-AppSessionUserSpec.js` around the reset round-trip referenced at
`lib/router.user.js:46-47`). This is PARENT-repo API code — deploy is a `thinx-staging` push (production
deploy), applied by the operator as part of the flip release, not landed now.

---

## Operator rehearsal → flip → rollback sequence (for the plan, all operator-performed)

1. **Prep (repo-first, no production):** stage the map edit in all 4 files; land the §Q2 classic-image
   fix (option A symlink) on thinx-staging so `thinx_console` rebuilds with an `html-next` root; prep the
   §Q7 owner.js change + `console_url` config as tasks. Run `node scripts/check-console-headers.js` — must
   stay `HEADER-PARITY OK`.
2. **Staging rehearsal (criterion 1):** apply the flipped file to staging copies of **both** services;
   verify Vue host → Vue 3, rtm/classic host → real root (no 404), `legacy` cookie → Vue 2; run
   `check-console-headers.js --live <staged>` and `console-live-headers.sh`; rehearse rollback.
3. **Flip (criterion 2):** D-15 steps 1-5 on the live gluster file; apply the owner.js/config change via
   the flip thinx-staging push; verify `LIVE-HEADERS OK` and both hosts serve the intended app with CSP
   byte-identical.
4. **Rollback (if needed):** restore the pre-flip file in place + `docker service update --force` both
   services (seconds).
5. **Window:** keep the `legacy` escape hatch for one release cycle (D-08-02); retirement plan runs after.

## Assumptions Log

| # | Claim | Section | Risk if wrong |
|---|-------|---------|---------------|
| A1 | `${WEB_HOSTNAME}`=rtm.thinx.cloud, `${VUE_HOSTNAME}`=console.thinx.cloud (from CLAUDE.md/AGENTS, not a repo-committed `.env`) | Q2, Q7 | Host mapping wrong → §Q2/§Q7 analysis mis-aimed; operator confirms env |
| A2 | Production `app_config.public_url` = rtm.thinx.cloud | Q7 | If it is already console.thinx.cloud the fix is unnecessary; verify live config |
| A3 | The live gluster file's non-map body matches `console-default.conf.prod` and its current default is still `html` | Q1, Q5 | Editing a drifted live file could change headers; step 1 of D-15 (commit live as rollback) + diff catches it |
| A4 | `cdnjs.cloudflare.com` / cloudfront are not exclusively Vue-2 origins | Q6 | Premature CSP subtraction could break Vue 3; verify against bundle at retirement |
| A5 | No existing spec pins the `public_url`-only reset URL | Q7 | A green→red test at flip; grep ZZ specs during planning |

## Open Questions

1. **Does the operator intend rtm.thinx.cloud to change at all during the flip?** If rtm must keep
   serving classic AngularJS (expected), §Q2 option A (or B) is mandatory. If rtm is being retired in the
   same window, the plan changes. — Needs operator decision.
2. **Config surface for `console_url`** (§Q7) — `config.json` key vs env var read by the API service.
3. **Whether to drop the now-redundant `"next"` map line** at flip or keep it until retirement (§Q5).

## Sources

### Primary (HIGH confidence — read this session)
- `services/console/vue/default.conf`, `src/default.conf`, `vue/Dockerfile`, `src/Dockerfile`, `vue/package.json`, `vue/next/package.json`, `vue/FREEZE.md`
- parent `scripts/console-live-headers.sh`, `scripts/check-console-headers.js`
- parent `.planning/runbooks/swarm-configs/console-default.conf.prod`
- parent `.planning/runbooks/console-csp-source-of-truth.md`, `legacy-console-build-gate.md`
- parent `lib/thinx/owner.js`, `lib/router.user.js`, `conf/config-sample.json`
- parent `docker-swarm.yml` (console/vue service defs, mounts, router hosts)
- `~/Repositories/thinx-swarm/docs/ops-notes/thinx-swarm-deploy-checkout.md`, `swarm-node-topology.md`

### Secondary (MEDIUM — operator/session memory)
- `AGENTS.md` / `CLAUDE.md` for host names, deploy flow, auto-mode constraints

## Metadata
- **Confidence breakdown:** Flip mechanics & 4-file diff — HIGH (configs + parser read). Shared-mount
  risk — HIGH (service defs + Dockerfiles read). Edit/rollback procedure — HIGH (runbook verbatim).
  Reset-host fix — MEDIUM (behaviour HIGH; config plumbing needs operator-verify). CSP subtraction — MEDIUM.
- **Research date:** 2026-12-13. **Valid until:** ~30 days (configs stable; re-confirm the live gluster
  file state at flip time).
