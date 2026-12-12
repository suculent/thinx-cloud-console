# Phase 06 — UI Review

**Audited:** 2026-12-12
**Baseline:** 06-UI-SPEC.md (strict-parity contract; the frozen Vue 2 pages ARE the design, 4 permitted deltas per D-01)
**Screenshots:** not captured (no dev server on :3000/:5173/:8080 — code-only audit)
**Interaction captures:** off (workflow.ui_interaction_capture is false)

---

## Verdict: **PASS** (with 4 WARNINGs, 0 BLOCKERs)

The six surfaces (History, Profile, AdminUsers, Transformers, TransformerEditor, Dashboard) plus the
`AppTabs`/`AppModal`/`AppCheckbox`/`CodeEditor`/`CheckinsTimeline` wrappers reproduce the frozen Vue 2
behaviour and copy at the level the parity contract demands. Every frozen selector, every empty/error
string in the Copywriting Contract, the destructive-confirm wording, the focus rules, the identity-swap
ordering (AdminUsers D-04) and the dirty-tracking gate (CodeEditor D-05) are present and correct. The
four permitted deltas (BS5 visuals, toast look, chart.js 4, dayjs wording) are applied within their
declared boundaries. Faithful parity was scored as PASS; findings below are genuine a11y/usability notes
or minor P1 (value-source) slips, none of which break a user task.

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Visual hierarchy | 4/4 | `page-title` frame, card/badge/variant hierarchy and metric-card layout all match the oracle. |
| 2. Consistency | 3/4 | Duplicate `data-cy="date-from"/"date-to"` rendered in both History panes; a few hardcoded hex/rgba in pages vs the P1 "never retype a value" rule. |
| 3. Accessibility | 3/4 | Parity-faithful (no regression vs Vue 2), but inherits a canvas chart with no text alternative, a `bg-warning`+white contrast fail, an unlabeled CodeMirror body, and `indentWithTab` Tab-trap. |
| 4. Responsiveness | 4/4 | `b-row`/`b-col (md=4 sm=6)` grid, `table-responsive` on Transformers, sensible `max-width` form caps. |
| 5. Feedback / affordance | 4/4 | Toasts, dismissible alerts, inline spinners, disabled/`aria-disabled` states, typed-confirm, `role=alert`/`aria-live` paging status, confirm dialogs — all present. |
| 6. Polish | 3/4 | Clean overall; minor inline-style/hardcoded-value residue (see WARNING 2). |

**Overall: 21/24 — PASS**

---

## Findings

### WARNING 1 (Accessibility / parity-inherited) — metric-card and chart have no non-visual equivalent
- `Visits.vue:94` + the 6 metric cards use `text-white bg-<variant>`. Under BS5 (delta #1 shade math),
  `bg-warning` (#ffc107) with white text (`Updates Deployed` card) is ~1.6:1 — a WCAG 1.4.3 fail.
- `CheckinsTimeline.vue` renders a `<canvas>` with no `role="img"`/`aria-label` and no table fallback;
  only the empty branch ("No check-in data for this range.") is text.
- **Classification:** WARNING, not BLOCKER. Both are strict parity with Vue 2 and D-01 forbids adding new
  a11y affordances. No regression. If ever addressed, fix the contrast in the theme partial (P1), not the page.

### WARNING 2 (Consistency / P1 value-source) — hardcoded colours typed into pages
- `History.vue:484` `outline: 2px solid #2477FF;` (paging-footer focus ring) — a hex not sourced from the
  theme; appears net-new, not a Vue 2 carry.
- `History.vue:375` `background:rgba(0,0,0,0.25)`, `CodeEditor.vue:27` `#ddd` border — inline values.
- `CheckinsTimeline.vue:91-92` `#3598dc` / `rgba(53,152,220,0.1)` are explicitly the frozen dataset
  colours per UI-SPEC §6d, so those are allowed.
- **Classification:** WARNING. Minor P1 drift; cosmetic only. Prefer a theme token / CSS var for the
  focus-ring colour so it tracks the rest of the console.

### WARNING 3 (Consistency / selector risk) — duplicate `data-cy` across History tab panes
- `History.vue` renders `date-from` and `date-to` inputs in **both** the audit pane (lines 19/21) and the
  build pane (lines 96/98). `AppTabs`/`BTabs` mount all panes (no `lazy`), so both pairs exist in the DOM
  simultaneously; a global `cy.get('[data-cy=date-from]')` would match two elements.
- The frozen `history.spec.js` must scope these within the active pane for the assertion to pass (it does
  on Vue 2, which also shares the range across tabs). `id` collisions are correctly avoided
  (`history-audit-from` vs `history-build-from`).
- **Classification:** WARNING. Verify the frozen spec scopes `date-from`/`date-to` within `pane-audit`/
  `pane-build`; if it selects globally the oracle will see 2 elements. No user-facing defect.

### WARNING 4 (Accessibility / parity-inherited) — CodeMirror editor keyboard & labelling
- `CodeEditor.vue` mounts CM6 with `indentWithTab` in the keymap: Tab inserts indent rather than moving
  focus (WCAG 2.1.2 keyboard-trap pattern; CM6's Escape-then-Tab release mitigates). The editor host
  (`transformer-editor-body`) carries no `aria-label`/associated `<label>`, so the code field is
  programmatically unlabeled while the Name field above it is labelled.
- **Classification:** WARNING. Parity with the Vue 2 `vue-codemirror` (CM5) editor; D-01 forbids adding
  new a11y. Recorded as a standing a11y debt for the editor template, not a Phase-6 regression.

---

## What was verified correct (not exhaustive)
- **Copy:** every empty/error/success string and all destructive-confirm wording matches the Copywriting
  Contract verbatim (incl. the GitHub per-code message map, Profile `Profile.vue:474-483`).
- **Tabs:** `AppTabs` bound by `v-model:id` (History + Profile), stable explicit tab ids, object-valued
  `title-link-attributes` hoisted to `data()` to avoid the BTabs recursion trap; all `tab-*`/`pane-*`
  hooks present.
- **Modals/focus:** typed-confirm delete focuses its input on `@shown` and guards `@hide` while deleting
  (`Transformers.vue:49,229`); `confirmLeave()` renders "Keep editing" focused (`confirm.js:92-100`);
  create modal `@ok` keeps `preventDefault()`.
- **Identity swap (D-04):** `AdminUsers.vue:140-154` performs persistSession → profile reset `{}` →
  admin users `[]` → fetchProfile → route, fail-closed on a failed read — ordering matches the invariant.
- **Dirty gate (D-05):** `CodeEditor.vue` emits `user-change` only on a user transaction; programmatic
  load dispatched with `Transaction.addToHistory.of(false)` and an equality guard — open does not dirty.
- **chart.js 4 (D-06):** explicit `ChartJS.register(...)` at module scope (not `/auto`), canvas render,
  no `eval`/`new Function` — CSP-safe; option renames applied.
- **DASH-04 download:** `build-download` markup + `downloadArtifact()` ported as-is for the oracle,
  Vuex-isms rewired to the Pinia auth store + `$hostnames`; no token logged.
- **Registry audit:** not applicable (Tool: none; `shadcn_initialized: false`; no third-party registries).

---

## Files Audited
- `vue/next/src/ui/AppTabs.vue`, `AppModal.vue`, `AppCheckbox.vue`, `confirm.js`
- `vue/next/src/pages/History/History.vue`
- `vue/next/src/pages/Profile/Profile.vue`
- `vue/next/src/pages/AdminUsers/AdminUsers.vue`
- `vue/next/src/pages/Transformers/Transformers.vue`, `TransformerEditor.vue`
- `vue/next/src/pages/Visits/Visits.vue`, `components/CheckinsTimeline/CheckinsTimeline.vue`
- `vue/next/src/components/CodeEditor/CodeEditor.vue`
- `.planning/phases/06-history-account-transformers-dashboard/06-UI-SPEC.md`, `06-CONTEXT.md`
