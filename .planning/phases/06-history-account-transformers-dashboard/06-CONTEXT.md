# Phase 06 — History, Account, Transformers & Dashboard Views — CONTEXT

**Goal:** The remaining views reach parity (activity history, profile and admin tooling, transformer
editing and the dashboard), so all user-facing capability exists on Vue 3.

**Requirements:** HIST-01, PROF-01, PROF-02, XFORM-01, XFORM-02, DASH-01, DASH-02.

This phase closes the view-level migration. It is the same strict-parity port as Phase 5, plus two
isolated library rewrites (CodeMirror 6 for Transformers, chart.js 4 + vue-chartjs 5 for the
Dashboard). The ROADMAP Phase-6 Notes are prescriptive; the decisions below lock them.

## Locked decisions

These are fixed by the ROADMAP Phase-6 goal/criteria/Notes and the operator's standing migration
posture (strict parity, `run 5–8 unbroken`). The planner must honor them, not re-litigate them.

<decisions>
## Implementation Decisions

### Scope & approach
- **D-01:** Strict parity continues from Phase 5 — reproduce the frozen Vue 2 behavior of History, Profile/Admin, Transformers and the Dashboard; only the 4 permitted deltas (Bootstrap 5 visuals, toast look, chart.js 4 rendering replacing the old chart lib, dayjs wording). No opportunistic redesign. Options API; `mapState`/`mapActions` inside `methods:`; plain `<table>` (no `BTable`); reuse the Phase-5 `vue/next/src/ui` wrappers, shared `List`, PlatformBullet, the global CSP gate, and the UNREG-01-fixed router guard.
- **D-02:** History (6a) tabs are bound to the URL by ID, not index — `/app/history/builds` and `/app/history/audit`; a deep link lands on the correct tab; date-range and flag filters hydrate from the URL/query; logs expand inline. Excludes `build-log-search.spec.js` ownership questions — the shared build-log dialog + opener already shipped in Phase 5 (03-09 / 05-09); 6a wires the History page's audit/build tabs around them.
- **D-03:** Profile/Admin (6b) ports Profile, Avatar, Notifications and Admin tabs, the account-delete flow (with teardown), the paginated Admin Users table, session revoke, and impersonation with the sticky banner, MM:SS countdown and Exit. The Admin tab and nav stay hidden AND blocked for non-admins via the meta/`to.matched` guard (UNREG-01 fix). Keep the frozen `admin.fetchUsers` `|| []` empty-success guard (Phase-4 WR-02 carry-in) and pin it with an empty-success spec. PROF-04's non-admin negative case stays unverified (no non-admin account; v1.999 deferral) — parity means no worse than Vue 2.

### Impersonation identity invariant
- **D-04:** Impersonation must fully swap identity on enter and fully restore it on Exit (or countdown expiry) with no stale admin/impersonated token, owner-id, store or route state bleeding across the boundary. The sticky banner + MM:SS countdown reflect the real remaining window. This is a security-sensitive invariant — it gets an explicit threat in the plan threat model and a spec that proves the round-trip leaves no residue.

### Transformers / CodeMirror 6
- **D-05:** 6c adds a hand-rolled `CodeEditor.vue` (~40 lines around `EditorView`): `v-model` via an update listener; dirty is set ONLY on a user transaction (`tr.isUserEvent`), never on the programmatic initial load; `indentUnit` = 2 spaces with `indentWithTab`; a small `EditorView.theme` (no first-party material theme); explicit `@codemirror/state` + `@codemirror/view` pins plus `resolve.dedupe`; a note for `EditorView.cspNonce` if SEC-CSP-05 is ever done. `/app/transformer/:utid` edits JavaScript; save and load round-trip base64; leaving with unsaved changes prompts confirm-on-leave ("Keep editing" focused).

### Dashboard / chart.js 4
- **D-06:** 6d ports `vue/src/pages/Visits/Visits.vue` (routed as `Dashboard`; live code, NOT Phase-1 deletion) with chart.js 4 + vue-chartjs 5: explicit component registration, option renames handled, no `eval`/CSP violation. 6 metric cards with today/week/month breakdowns, Recent Builds and Recent Audit Events widgets, and the Checkins Timeline with a working 7/31/365-day selector. DASH-04 zip download stays blocked on `OPS-builder-broken` (parity = no worse than Vue 2; do not implement it).

### Dependencies & oracle
- **D-07:** New one-way runtime deps are installed EXACT-pinned, `--ignore-scripts --ignore-engines`, each behind a blocking-human legitimacy checkpoint (one for the CodeMirror 6 set in 6c, one for chart.js 4 + vue-chartjs 5 in 6d), enforced in `tests/unit/pins.cjs` (a P6 block). dayjs is already installed (Phase 5). No `moment`.
- **D-08:** Oracle & CI — extend the `oracle_vue_next` gate so the shared specs that were intentionally RED at Phase-5 exit go GREEN as these pages land: device-map Dashboard cases, deep-link history `audit-row` / `/#/`→dashboard redirect / admin-users ×3. Use frozen Cypress oracles via `@cypress/grep` scoped by title where they exist (no `.cjs` edits); add own Vue 3 specs for oracle-less invariants (impersonation residue, CM6 dirty-tracking, chart render + CSP).

### Claude's Discretion
Sub-slice ordering and wave grouping — 6a (History) and 6b (Profile/Admin) first (no new runtime deps), then 6c (CodeMirror 6) and 6d (Dashboard/chart.js 4) last because they are isolated library rewrites with no dependents; each library sub-slice carries its own blocking-human dependency checkpoint. File/component naming within `vue/next/src/pages`, helper decomposition, the plan/wave breakdown, and test granularity within the parity-oracle requirement are at Claude's discretion. This decomposition is realized by the wave dependency graph, not a per-plan requirement.

</decisions>

## Canonical References

Downstream agents MUST read these before planning or implementing.

### Frozen Vue 2 source (the parity oracle — reproduce behavior exactly; do NOT edit)
- `vue/src/pages/History/` — build/audit tabs, URL state, filters, inline expand (HIST-01)
- `vue/src/pages/Profile/` — Profile/Avatar/Notifications/Admin tabs, account-delete (PROF-01/02)
- `vue/src/pages/AdminUsers/` — paginated users, session revoke, impersonation (PROF-02); keep the `|| []` guard
- `vue/src/pages/Transformers/` — the transformer editor (XFORM-01/02)
- `vue/src/pages/Visits/Visits.vue` — the Dashboard (DASH-01/02); routed as `Dashboard` in `vue/src/Routes.js`

### Phase-5 patterns + carry-ins
- `.planning/phases/05-fleet-management-views/05-SUMMARY`s, 05-UI-SPEC.md, 05-CONTEXT.md — the tracer pattern, the ui-wrapper mapping, event-drift traps.
- `.planning/STATE.md` — Phase-5→6 CI-gate note (this phase greens it), WR-02 admin `|| []` guard, UNREG-01 resolution.

### Vue 3 target scaffolding (consume, do not rewrite)
- `vue/next/src/ui/` (AppModal, AppAlert, confirm/confirmLeave, notify), `vue/next/src/components/List`, `vue/next/src/router.js` (meta guard), `vue/next/tests/unit/pins.cjs`, `vue/next/cypress/support/e2e.js` (CSP gate).
- The Pinia stores for history/audit, profile/admin, transformers and dashboard were ported + unit-tested in Phase 4 — consume them.
