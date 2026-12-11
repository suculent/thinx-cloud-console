---
phase: 04-pinia-stores-ported-logic-tests
slug: pinia-stores-ported-logic-tests
status: verified
threats_open: 0
asvs_level: 1 (default; not configured)
block_on: high (default; not configured)
audited: 2026-12-11
---

# Phase 04 Security Verification

**Verdict: SECURED.** 12/12 threats closed, 0 blocking, 1 non-blocking warning, 1 informational note.
Verified against the code at HEAD 895403f, not against plan or summary text. The auditor ran pins.cjs, stores-contract.mjs (self-test and real), boot-contract.mjs, check-vue2-constructs.cjs and `vitest run` (12 files, 173 tests passing), plus gitleaks over the phase commits (no leaks).

## Threat Verification

| Threat ID | Category | Severity | Disposition | Status | Evidence |
|-----------|----------|----------|-------------|--------|----------|
| T-04-SC | Tampering (supply chain) | high | mitigate | CLOSED | package.json:42 exact `"vitest": "5.1.2"`; no prepare/postinstall; pins.cjs:48-50,88-92 enforces and yarn.lock resolution is checked; yarn.lock:2452 vitest@5.1.2 from registry.yarnpkg.com with integrity; 17 added packages, none with install/postinstall; CI `--frozen-lockfile --ignore-scripts` at console .circleci/config.yml:145,216, parent .circleci/config.yml:317, vue/Dockerfile:88; checkpoint 04-01-PLAN.md:92, approval recorded in 04-01-SUMMARY.md:67,84. No other plan installed packages (phase diff touches package.json and yarn.lock only in 1a7801d). |
| T-04-01 | Information disclosure | low | mitigate | CLOSED | apikeys.spec.js synthetic fixtures; apikeys.js:68 posts only `{alias}`; no logging in any spec or helper; gitleaks clean. |
| T-04-02 | Tampering | medium | mitigate | CLOSED | channels.js:45, repositories.js:50, enviros.js:45 (networkError-only throw), enviros.js:56 (strict loader); V1/V2/V3 specs pass. |
| T-04-03 | Information disclosure | low | mitigate | CLOSED | enviros.spec.js uses SEED_VAR / SPEC_KEY / spec-value; no logging. |
| T-04-04 | Information disclosure | low | mitigate | CLOSED | rsakeys.spec.js synthetic names and filenames; rsakeys.js has no storage or console calls and does not keep write results in state. |
| T-04-05 | Tampering | medium | mitigate | CLOSED | devices.js:41-42 lenient and :52 strict loaders; :62 refresh only on success; V1/V2/V5 specs pass. |
| T-04-06 | Tampering | medium | mitigate | CLOSED | transformers.js:74,77 refuse before write; :80-81 re-read and not-found refusal; :58,:98 re-read after await; V8 specs pass. |
| T-04-07 | Information disclosure | low | mitigate | CLOSED | transformers.spec.js and admin.spec.js use synthetic code and owner ids; admin.js stores or logs no token. |
| T-04-08 | Elevation of privilege | low | accept | CLOSED (accepted) | See Accepted Risks Log. admin.js has no authorization decision; API requireAdmin enforces on all /api/v2/admin routes. |
| T-04-09 | Denial of service | medium | mitigate | CLOSED | stats.js:37 `Promise.allSettled`; auditlog.js never throws; V4/V10 specs pass including a rejecting /logs/audit. |
| T-04-10 | Elevation of privilege | high | mitigate | CLOSED (declared vector); see UNREG-01 | router.js:95 only strict `admin === true` passes; failed read leaves `{}` and redirects; auth.js:129 resets profile on logout; admin-guard.spec.js drives the real router and asserts /profile was requested. |
| T-04-11 | Tampering | low | mitigate | CLOSED | stores-contract.mjs green with seeded-red self-test; check-vue2-constructs vue-set-delete=0; boot-contract.mjs:74 (auth.js scope) plus grep shows no web-storage writes in src/. |

## Accepted Risks Log

| Threat ID | Risk | Rationale | Verified |
|-----------|------|-----------|----------|
| T-04-08 | The admin store makes no client-side authorization decision. | It is a UX pass-through. The API enforces admin on every admin route (lib/router.admin.js:86-89, lib/middleware/requireAdmin.js returns 403 unless profile.admin === true). The router guard is the client gate (T-04-10). | 2026-12-11 |

## Unregistered Flags

- **UNREG-01 (WARNING, non-blocking, severity low):** The admin router guard is bypassable with a mixed-case URL. router.js:100,105 use case-sensitive `startsWith('/app')` and `startsWith('/app/admin')`, while vue-router matches case-insensitively and no `sensitive: true` is set. Probe on vue-router 4.6.4: `/app/ADMIN/users` has `to.path.startsWith('/app/admin')` false, so the admin check is skipped; `/APP/...` also skips the auth check. Inherited from Phase 3 (9e3c9d3) and the live Vue 2 router (vue/src/Routes.js:179,184). Impact is UI only because the API enforces admin; admin/users is a PagePlaceholder in the Vue 3 tree. Follow-up: decide from `to.matched` or route meta, or set `sensitive: true`, and add a mixed-case spec.
- **INFO-01 (pre-existing, Phase 3, out of scope):** auth.js:157 console.warn logs the decode error object; a malformed token's JSON.parse error may echo a decoded fragment. Consider logging a fixed message only.

## Security Audit Trail

| Date | Auditor | Result |
|------|---------|--------|
| 2026-12-11 | gsd-security-auditor | 12/12 closed, threats_open 0, 1 warning, 1 info |
