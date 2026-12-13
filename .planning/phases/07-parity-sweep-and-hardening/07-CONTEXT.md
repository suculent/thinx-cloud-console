# Phase 07 — Parity Sweep & Hardening — CONTEXT

**Goal:** Prove with the shared oracle, not by eye, that Vue 3 is at parity with Vue 2 and safe under the production CSP, before anything is flipped.

**Requirements:** TEST-03, SEC-01, CUT-01

## Phase posture (how this phase is run)

Phase 7 deliverables split in two. This autonomous run **builds and locally verifies** the harness/test work (success criteria 1–3) and **defers the operator-gated sign-offs** (the real CI run, the live manual walks, the screenshot-diff review, and three operator decisions) to a single consolidated checkpoint at the end. This is per the operator's explicit direction on entering Phase 7 (2026-12-13).

Existing infra this phase extends (recon 2026-12-13):
- `vue/tests/security/csp-browser.cjs` — the **shared** browser CSP smoke (lives in the Vue 2 tree); needs the Vue 3 `__vue_app__` global.
- `vue/tests/unit/table-row-contrast.cjs` — Vue 2 contrast check; to be **replaced** by a browser computed-style contrast test.
- `vue/perf-budget.json` — patterns match nothing in Vite output; **rewrite + re-baseline**, do not tweak thresholds.
- Vue 3 already has: `vue/next/tests/security/csp.cjs` (+`--dist`), `tests/contract/dist-contract.cjs`, `tests/contract/drift-guard.cjs`, `tests/contract/check-source-contract.cjs`, `cypress/integration/rollbar-redaction.spec.js`, `tests/unit/rollbar-config.mjs`.
- `vue/next/scripts/run-oracle.sh` — runs the shared specs (`vue/cypress/integration/*.spec.js`) against a Vite dev server on 127.0.0.1:3000.
- A `[Vue warn]` fail-on hook and a CI grep gate for Vue 2 constructs were scaffolded in Phase 1 and enforce against `vue/next/` from Phase 3 on (TEST-03 groundwork).

<decisions>

## Implementation Decisions

- **D-01:** Both-apps parity run (TEST-03) proves parity by executing the **unmodified** shared Cypress specs against BOTH `vue/src` (Vue 2) and `vue/next` (Vue 3) **locally** — same spec files, no edits between runs — with zero `[Vue warn]`, and with the CI grep gate for Vue 2 constructs (filters, `beforeDestroy`, `$listeners`, `.sync`, `slot=`, `Vue.set`, `@dismissed`) clean over `vue/next/`. The real `oracle_vue_next` CI run (which needs a push, operator-gated) is deferred to the end-of-phase operator checkpoint.
- **D-02:** CSP smoke (SEC-01) runs a `securitypolicyviolation` browser smoke under the **exact production CSP** across login, dashboard, devices, the transformer editor and a modal, reporting zero violations; the shared `vue/tests/security/csp-browser.cjs` is updated for Vue 3's `__vue_app__` global (Vue 2 exposed a different root), and the Vue 3 dist is confirmed runtime-only (no `unsafe-eval`) needing no new origins.
- **D-03:** The hardening test suite is completed and green locally (and wired for CI): the Rollbar redaction payload test (extending the existing `rollbar-redaction.spec.js` / `rollbar-config.mjs`), the dist contract test (`dist-contract.cjs`), a NEW browser computed-style contrast test **replacing** `vue/tests/unit/table-row-contrast.cjs`, and a rewritten + re-baselined `perf-budget.json` matched to actual Vite output.
- **D-04:** The per-route screenshot diff (criterion 4) is built with **pixelmatch + pngjs** — local, MIT, no SaaS/account/network — capturing Cypress screenshots of every route on both apps and diffing them, flagging only the permitted Bootstrap 5 deltas. The two new devDependencies are installed **exact-pinned, `--ignore-scripts`, only after an operator-approved blocking-human legitimacy checkpoint**, and enforced in `pins.cjs` (P7 group). The *review* of the diff output is an operator gate.
- **D-05:** Operator-gated sign-offs are deferred to one consolidated end-of-phase checkpoint, NOT attempted autonomously: the real `oracle_vue_next` CI run (a `thinx-staging` push IS the production deploy; `thinx-staging` is ~125 commits ahead of origin), the manual walks (OAuth, password reset, laptop-sleep expiry, impersonation) signed off on the canary cookie against the real URL, the screenshot-diff visual review, and the "looks done but isn't" checklist. Each buildable plan must leave its operator step clearly marked so the checkpoint can enumerate them.

</decisions>

### Claude's Discretion

- The three **operator decisions** the roadmap wants recorded before Phase 8 — rollback-window length (suggested ≥7 days or one release), who edits the gluster `default.conf` and when, and the browser target now that `-legacy` bundles are gone (ESM-only recommended) — are surfaced at the Phase 7→8 boundary as part of the consolidated checkpoint; they do not block Phase 7's buildable work.
- Plan decomposition, wave grouping, and ordering of the TEST-03 / SEC-01 / hardening / screenshot-diff slices are left to the planner, tracer-first where a slice has a one-and-done proof.
