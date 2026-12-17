---
phase: 07-parity-sweep-and-hardening
plan: 02
subsystem: testing
tags: [rollbar, redaction, cypress, payload-shape, D-03a]
requires: []
provides:
  - live-client payload-SHAPE proof of the Rollbar scrub (authorization mask, url-param survival)
affects: []
tech-stack:
  added: []
  patterns: [shape assertion on parsed serialized body, negative-control non-vacuity via breachOf()]
key-files:
  created: []
  modified:
    - vue/next/cypress/integration/rollbar-redaction.spec.js
decisions:
  - "The placeholder is read from the scrubbed `token` field of the same body, not hardcoded; Rollbar mirrors custom data into body.message.extra and custom, so scrubbed fields appear twice and helpers require all copies to be identical."
  - "Non-vacuity of the shape assertions is proven in the negative-control block by catching the assertion message (breachOf) rather than chai .to.throw(regex), which did not match under Cypress."
status: complete
metrics:
  completed: 2026-12-13
actuals:
  tokens: 4000
  tasks: 1
  commits: 1
plan_head_before: 3dba4764041e016758bf82b471ce06c8c5750b96
plan_head_after: 2e9cba95d6c049421bce8fee4237ecf4cdf32600
---

# Phase 7 Plan 02: Rollbar payload-shape assertion Summary

The live Rollbar redaction spec now asserts the shape of the scrubbed request body, not just the absence of the 15 sentinels: `authorization` becomes the fixed placeholder with no scheme or length leak, and scrubbed URLs keep `page=2` and `keep=1` verbatim while masking only `token`.

## What was done

Task 1 (commit 2e9cba9) extended `vue/next/cypress/integration/rollbar-redaction.spec.js` (+161 lines, additions only). New helpers: `parseBody`, `valuesForKey`, `sameValue`, `placeholderOf`, `breachOf`, `assertAuthorizationMasked`, `assertUrlTokenMaskedOnly`. New describe block "the scrubbed payload SHAPE (D-03a)" with 3 cases, and 1 case in the negative control:

1. `authorization: 'Bearer <long secret>'` serializes to exactly the placeholder (the value Rollbar used for the scrubbed `token` field, `********`); the body contains no `Bearer`, no secret head or tail, and the mask length is neither the secret's nor the bare token's length.
2. A short and a long (several times longer) authorization secret produce byte-identical masked values.
3. Page URL (`request.url`) and the fetch URL (network telemetry) both carry `?token=<sentinel>&page=2&keep=1`; after scrub the token param equals the placeholder, `page` is `2`, `keep` is `1`, and the param key set is exactly `keep, page, token`.
4. Negative control (scrub switches off): both shape checks trip with the expected messages (`placeholder`, `token value survived`), so the new assertions are not vacuous.

The 15 sentinels, 3 near-misses, the original negative control and the component-error case are unchanged. The Node unit `tests/unit/rollbar-config.mjs` was not touched or duplicated; this is its live-client counterpart.

## Verification

`bash vue/next/scripts/run-oracle.sh --spec cypress/integration/rollbar-redaction.spec.js --config video=false`: 9 passing, 0 failing, 0 screenshots, no `[Vue warn]` and no CSP violation in the output. The real scrub config (`src/plugins/rollbar-config.js`) is unchanged (`git diff` clean).

Note: the very first run after the spec edit failed 4 of 9: the 3 new cases (my helper bug, see Deviations) plus the unchanged first sentinel test, which is the slow one on every cold Vite start (18-24 s) and passed on the immediate re-run and every run after.

## Mutation sanity

Both mutations were applied temporarily to `src/plugins/rollbar-config.js` and reverted with `git checkout` (verified clean):

- Removing `authorization` from `SCRUB_FIELDS`: the new auth shape cases (1, 2) went red, as did the original 15-sentinel case. (That run also exposed the `.to.throw(regex)` matcher problem in the control case, fixed afterwards; the mutation was not re-run for the control, which does not depend on `SCRUB_FIELDS`.)
- Removing `token` from `SCRUB_FIELDS`: the new URL case and both auth cases went red, plus the original url and component-error cases.

## Findings

No real leak found. The serialized payload is shaped as asserted: the mask is the constant `********`, independent of secret length, with no scheme prefix.

## Deviations from Plan

- **[Rule 1 - Bug, own code]** First helper assumed one `token` key per payload; Rollbar mirrors custom data into both `body.message.extra` and `custom`, so helper changed to `sameValue` (all copies identical). Same commit.
- **[Rule 1 - Bug, own code]** The negative-control check used chai `.to.throw(regex)`, which did not match under Cypress's assertion wrapper; replaced with a `breachOf()` message capture. Same commit.
- The `data.request.url` payload path is read directly in the URL case and the control (the other lookups are layout-agnostic); this is the one layout dependency on Rollbar's item format.

## Known Stubs

None.

## Threat Flags

None. Synthetic sentinels only; no real credential written or logged.

## Deferred

The real CI run is deferred to 07-08 (operator gate); nothing was pushed.

## Self-Check: PASSED

- vue/next/cypress/integration/rollbar-redaction.spec.js: FOUND
- commit 2e9cba9: FOUND
