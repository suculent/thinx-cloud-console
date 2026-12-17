---
status: verified
phase: 07-parity-sweep-and-hardening
asvs_level: 2
block_on: high
threats_open: 0
threats_closed: 7
audited: 2026-12-13
---

# Phase 07 — Parity Sweep & Hardening — Security Verdict

**Status:** SECURED — every declared threat mitigation is present and verified in the
implemented code. No real exposed secret found; no security control weakened. `threats_open: 0`.

Implementation files were read-only during this audit; nothing was patched, nothing was committed,
nothing was pushed (HEAD is 154 commits ahead of `origin/thinx-staging`, all local).

## Threat verification

| Threat ID | Category | Severity | Disposition | Status | Evidence |
|-----------|----------|----------|-------------|--------|----------|
| T-07-SC | Tampering (supply chain) | high | mitigate | CLOSED | `vue/next/tests/unit/pins.cjs` P7 group (pixelmatch 8.0.0 + pngjs 7.0.0, exact, asserted under `devDependencies` and NOT `dependencies`); `node pins.cjs` green (15 checks / 31 pinned); `package.json:51-59`; `yarn.lock:2359-2363,2391-2394` integrity matches registry; phase diff adds only those 2 lock blocks (pixelmatch→pngjs ^7.0.0, no other transitive); no prepare/postinstall in manifest; neither package declares an install hook |
| T-07-02 | Information disclosure (Rollbar body) | high | mitigate | CLOSED | `cypress/integration/rollbar-redaction.spec.js:97-127` `assertAuthorizationMasked` (fixed non-word placeholder, no `Bearer`, no head/tail/whole secret, mask length decorrelated) + `assertUrlTokenMaskedOnly`; negative control `:292-307` trips both shape checks (non-vacuous); synthetic sentinels + runtime dummy token only; real scrub config `src/plugins/rollbar-config.js` unchanged |
| T-07-03 | Tampering/Elevation (inline/eval under prod CSP) | high | mitigate | CLOSED | `cypress/integration/csp-smoke.spec.js:70-86` asserts served header `script-src 'self'`, `script-src-attr 'none'`, no `unsafe-eval`, no `unsafe-inline` on any script directive, no `__NGINX_HOST__`; 5 scenes zero `securitypolicyviolation`; 3 positive controls fire `:174-216`; NO eval allow-list; `scripts/serve-dist-csp.mjs:36-45` reads the real `vue/default.conf` policy and fails closed on `unsafe-eval`/unsubstituted placeholders (cannot drift from nginx) |
| T-07-04 | Tampering (new CSP origin via dependency) | high | mitigate | CLOSED | `tests/contract/dist-contract.cjs:76-98` `entryOriginFailures` forbids any non-same-origin `<script src>`, `<link rel=modulepreload|stylesheet href>` and `<base href>` in `dist/index.html`; 10-case `--selftest` `:102-130` proves it bites (third-party/protocol-relative/newline-split-scheme/absolute-base); wired into `test:unit` |
| T-07-05 | Tampering (screenshot-diff evidence integrity) | medium | mitigate | CLOSED | `scripts/screenshot-diff.mjs` harness present + `--selftest` in `test:unit`; captured PNGs gitignored (local-only, no SaaS/account/network); no secret in harness; per-route visual review is the operator gate deferred to 07-08(c) |
| T-07-01 (parity evidence, 07-01) | Tampering (shared-spec parity) | high | mitigate | CLOSED | `run-parity.sh` + `PARITY.md` enumerate the shared set; both legs assert zero `[Vue warn]`; construct gate on `next/src` (per 07-01 summary; not re-run) |
| T-07-01 (contrast gate, 07-05) | Tampering (a11y contrast) | low | mitigate | CLOSED | `cypress/integration/contrast.spec.js` computed-style AA gate (`MIN_CONTRAST = 4.5`, `assertAA` on every striped danger/warning parity, positive control rejects a low-contrast cell); no `KNOWN_DEFECTS` remain; theme FIX `src/styles/_overrides.scss:186-202` sets `--bs-table-bg-type: transparent` on flagged striped cells only — a cosmetic CSS custom-property change that touches no security control |

## Invariant spot-checks (phase did not regress)

- **No secrets/tokens committed:** secret scan of all Phase-7-added spec/harness/config files is clean — only synthetic fixtures (sentinels `SENT_*_Q7`, runtime dummy token `'ab'.repeat(16)`, `fixture-api-key-not-real`). The one long-hex hit is a pre-existing RSA-fingerprint fixture in `rsakeys-modals.spec.js` (not in the Phase-7 change set), an obvious `0123…` placeholder. PASS.
- **No push performed:** `thinx-staging` HEAD is 154 commits ahead of `origin`, 0 behind — all Phase-7 work is local/unpushed; the `oracle_vue_next` production deploy is correctly deferred to the 07-08 operator checkpoint. PASS.
- **Vue 2 freeze intact:** the full phase diff (`fb8286c^..HEAD`) touches only `vue/next/*` and `.planning/*`; nothing under the frozen Vue 2 tree changed. PASS.
- **No CSP origin added / 4-file CSP lockstep untouched:** `vue/default.conf`, `vue/next/tests/security/csp.cjs`, `vue/next/index.html` and `vue/next/vite.config.js` are all unchanged across the phase. The dist is bundled same-origin (enforced by T-07-04). PASS.
- **Single source/theme change:** `_overrides.scss` is the only non-test source change (18 lines, the striped-cell contrast fix); everything else is test harnesses, specs, scripts, perf-budget, pins, and planning docs.

## Unregistered flags

None. Every Phase-7 SUMMARY `## Threat Flags` section reports "None"; no new network endpoint, auth path, schema or CSP origin appeared during implementation.

## Notes / honest limits (do not change the verdict)

- `--ignore-scripts` at install/CI is a process control that cannot be proven from the lockfile; the
  load-bearing security fact — neither pixelmatch nor pngjs declares a pre/post/install hook — is
  confirmed, which is what removes the install-time execution surface.
- CSP browser smoke enforces `default-src`/`script-src`/`script-src-elem` (plus untouched
  `script-src-attr`) under Cypress; `connect-src`/`style-src`/`form-action`/`frame-ancestors` are
  covered by the static `csp.cjs` gate and the 4-file lockstep, not by this smoke (documented in 07-04).
- The console-level `${PROJECT_ROOT}/CLAUDE.md` named in required-reading does not exist; the
  governing logsafe / secrets / CSP-lockstep rules were verified against the repo-root `AGENTS.md`.
- ASVS depth applied: L2–L3 (specs read, boundary placement confirmed, CSP policy source traced to
  the real nginx conf). `block_on: high` (default) — all threats CLOSED, so `threats_open = 0`.
