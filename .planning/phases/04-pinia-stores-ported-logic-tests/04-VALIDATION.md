---
phase: "04"
slug: "pinia-stores-ported-logic-tests"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-11"
---

# Phase 04 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.
> Seeded from 04-RESEARCH.md `## Validation Architecture` (invariants V1–V11). Per-task map and sign-off completed by `/gsd-validate-phase 04`.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 5.1.2 (exact-pinned, Wave 0 installs; node environment, no jsdom) |
| **Config file** | `vue/next/vite.config.js` (Vitest reads it; add `test.include: ['tests/logic/**/*.spec.js']` to avoid sweeping Cypress specs) |
| **Quick run command** | `cd vue/next && yarn vitest run` |
| **Full suite command** | `cd vue/next && yarn test:unit` (chained Node oracles + `vitest run`) |
| **Estimated runtime** | ~5–15 seconds (logic specs, node env) |

Dual-suite CI constraint: the frozen Vue 2 `vue/tests/unit/*.cjs` suite must stay green with **no `.cjs` spec edited**; `test_vue` and `test_vue_next` run side by side in `.circleci/config.yml` (no workflow edit needed).

---

## Sampling Rate

- **After every task commit:** Run `cd vue/next && yarn vitest run`
- **After every plan wave:** Run `cd vue/next && yarn test:unit`
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** ~15 seconds

---

## Per-Task Verification Map

*Completed by `/gsd-validate-phase 04` once plans exist. Invariants to map (from 04-RESEARCH.md):*

- **V1** — a network error throws `Could not reach the server.` and leaves state unchanged
- **V2** — strict loaders (`rsakeys.fetchItems`, `transformers.fetchItems`, `devices.loadDevices`, `enviros.loadItems`) throw their own messages on any failure
- **V3** — a refused reply keeps the list; an empty success envelope gives `[]` or `{}`
- **V4** — never-throw loaders (`auditlog`, `stats`) stay never-throw
- **V5** — write-succeeded-but-follow-up-read-fails returns `refreshed: false`; a failed write triggers no follow-up read
- **V6** — `profile` is `{}` until fetched; admin guard fails closed (assert `$get('/profile')` was actually called, not a TypeError)
- **V7** — `rsakeys` writes send exactly one request and no read
- **V8** — `transformers` write protocol (re-read `this.items` after await)
- **V9** — row shaping/sorting differences preserved (`{id,...item}` vs `{...item,id}`; per-store, no shared helper)
- **V10** — `stats.fetchDashboard` calls each endpoint once and resolves even if one call rejects (`Promise.allSettled`)
- **V11** — structure gate: all 14 store ids, no `vuex` import (comment-stripped), no `mutations:` key, factory state, no top-level cross-store calls

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 04-01..06 | 01-06 | 1-3 | STATE-01, STATE-02, TEST-02 | V1-V10 | network error throws, refused keeps list, fail-closed admin guard, write protocols | logic (vitest, real api.js over stubbed fetch) | `cd vue/next && npx vitest run` | yes (11 specs in tests/logic) | ✅ green (173 tests / 12 files) |
| 04-06 | 06 | 3 | STATE-01 | V11 | 14 store ids, no vuex import, no mutations key, factory state | structure gate (+ seeded-red selftest) | `cd vue/next && node tests/unit/stores-contract.mjs && node tests/unit/stores-contract.mjs --selftest` | yes | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `yarn add -D vitest@5.1.2 --exact --ignore-scripts` in `vue/next` (gated by `checkpoint:human-verify` per the Phase 3 package-verification pattern; add vitest to `pins.cjs` PINNED map; fallback 5.1.1)
- [x] `test.include: ['tests/logic/**/*.spec.js']` added to `vue/next/vite.config.js`
- [x] `vitest run` appended to the `test:unit` script
- [x] `vue/next/tests/unit/stores-contract.mjs` — the new `vuex`-import / structure gate (NOT in frozen `vue/scripts`)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| vitest package legitimacy before install | STATE-02 / TEST-02 | New external dependency — install is a one-way action requiring human verification | Review `package-legitimacy` SUS=too-new (5.1.2 published 2026-11-25, ~16 days; >14-day pin rule); confirm source (vitest-dev), no postinstall; approve the `checkpoint:human-verify` |

*All other phase behaviors have automated verification.*

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags (`vitest run`, never bare `vitest`)
- [x] Feedback latency < 15s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-11 (no gaps found; no tests added; mutation sanity per SUMMARYs for V1, V2, V6, V7, V8, V10)
