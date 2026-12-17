---
phase: 06-history-account-transformers-dashboard
plan: 07
subsystem: ui
tags: [vue3, pinia, codemirror6, transformers, cypress, vitest, base64]

requires:
  - phase: 06-history-account-transformers-dashboard
    provides: "06-06 CM6 packages exact-pinned (state 6.7.6, view 6.44.3, commands 6.11.2, language 6.13.1, lang-javascript 6.2.5) and resolve.dedupe for @codemirror/state and @codemirror/view in vite.config.js"
  - phase: 04-store-migration
    provides: "useTransformersStore (fetchItems, updateItem with the btoa encode, getByUtid)"
  - phase: 05-devices
    provides: "confirmLeave() in ui/confirm.js and the beforeRouteLeave + leavePrompting guard shape from DeviceDetail"
provides:
  - "CodeEditor.vue: a thin Options-API CodeMirror 6 host (v-model, user-change only on a user transaction, 2-space indentUnit, indentWithTab, JavaScript, small theme, cspNonce comment slot) plus the pure isUserEditTransaction / hasUserEdit predicate"
  - "TransformerEditor.vue (/app/transformer/:utid): base64 load and save, dirty on user edit only, save gated on loaded, confirm-on-leave with Keep editing focused and a refused second leave"
  - "A minimal Transformers.vue list (rows + Edit) so the editor is reachable; both routes swapped from PagePlaceholder to lazy imports"
  - "Own specs: vitest (real CM6 transactions for the predicate, base64 UTF-8 round-trip) and a 12-case Cypress spec for the EditorView invariants"
affects: [06-08, 06-10]

actuals:
  tokens: 6000
  tasks: 3
  commits: 4
plan_head_before: f6d05a3fc000ca4979fa3aaf2b22079a22a8af37
plan_head_after: 031a3aaf60b8d79b4c85224fc4ce8274daf3ca82

tech-stack:
  added: []
  patterns:
    - "CodeMirror host: EditorView built in mounted() and kept OUT of data() (this.view), v-model through EditorView.updateListener, programmatic pushes dispatched with no userEvent and Transaction.addToHistory.of(false), equality guard against the echo of our own update:modelValue. Template for any later editor."
    - "Dirty is decided by a pure predicate over transactions (tr.isUserEvent), testable in DOM-less vitest with real EditorState transactions; the EditorView itself is only asserted in Cypress."
    - "Pinia getter that returns a lookup function goes in computed (this.getByUtid(utid)), not in methods: via mapState (a methods: mapState hands back the function, not the record)."

key-files:
  created:
    - vue/next/src/components/CodeEditor/CodeEditor.vue
    - vue/next/src/components/CodeEditor/dirty.js
    - vue/next/src/pages/Transformers/TransformerEditor.vue
    - vue/next/src/pages/Transformers/Transformers.vue
    - vue/next/cypress/integration/transformer-editor.spec.js
  modified:
    - vue/next/src/router.js
    - vue/next/tests/logic/transformers.spec.js

key-decisions:
  - "isUserEditTransaction takes the five D-05 user events (input, delete, move, undo, redo) via tr.isUserEvent, which also matches the dotted forms (input.type, input.paste, delete.cut, move.drop). A select.* event is not an edit."
  - "The programmatic load is dispatched with Transaction.addToHistory.of(false) so Ctrl+Z cannot walk back to the empty pre-load document (and then fire an 'undo' user event on a blank record)."
  - "lineNumbers() is kept for parity with the frozen CM5 editor (lineNumbers: true); lineWrapping stays off (CM6 default)."
  - "The page keeps the frozen post-save behaviour: on success hasChanges is cleared FIRST, then it routes to /app/transformers, so the leave guard never asks about the changes it just saved."
  - "The tracer Transformers list keeps the Add Transformer button DISABLED (no create dialog yet) instead of a clickable no-op; 06-08 enables it."

patterns-established:
  - "An EditorView cannot be built in the DOM-less vitest harness; split the invariant into a pure predicate (vitest, real EditorState transactions) and the live behaviour (Cypress)."

requirements-completed: []
status: complete
---

# Phase 6 Plan 07: CodeMirror 6 CodeEditor and the Transformer editor page (6c tracer) Summary

**A hand-rolled CodeMirror 6 CodeEditor (v-model, dirty only on a user transaction, 2-space indent, indentWithTab) powers a strict-parity Transformer editor that round-trips base64 UTF-8 and confirms on leave with Keep editing focused; the whole 6c path is proven by a 12-case Cypress spec plus vitest.**

## Performance

- Tasks: 3 (tracer, auto, auto/tdd)
- Commits: `5d6081e` (CodeEditor + dirty predicate + its vitest cases), `383b665` (editor page, minimal list, routes, base64 vitest), `5b02d9f` (fix, see Deviations), `031a3aa` (Cypress spec)
- Files: 5 created, 2 modified, all under `vue/next/`

## Accomplishments

- **CodeEditor.vue (D-05):** `history()`, `lineNumbers()`, `keymap [indentWithTab, defaultKeymap, historyKeymap]`, `indentUnit.of('  ')`, `EditorState.tabSize.of(2)`, `javascript()`, `syntaxHighlighting(defaultHighlightStyle)`, a small `EditorView.theme` (400px, 1px #ddd border, 13px; no material theme). `update:modelValue` on every doc change, `user-change` only when `hasUserEdit(update.transactions)`. A `modelValue` watcher pushes a programmatic change with no userEvent. A comment at the extension list marks the `EditorView.cspNonce` slot (not needed while `style-src` keeps `'unsafe-inline'`; only a future SEC-CSP-05 nonce needs it). `beforeUnmount` destroys the view.
- **TransformerEditor.vue:** breadcrumb, `Transformer - <alias>` title, dismissible `transformer-editor-error`, non-dismissible `transformer-editor-unsaved`, `transformer-editor-alias` (edit dirties), `<CodeEditor v-model="form.body" @user-change>`, Save (disabled while saving, not loaded or blank alias; label `Saving…`), Back. `loadTransformer()` decodes with `decodeURIComponent(escape(atob()))` (undecodable body shown as stored), sets `hasChanges=false` then `loaded=true`. `save()` is refused until `loaded`, then `updateItem({utid, alias, body})` (the store btoa-encodes). `beforeRouteLeave` runs `confirmLeave()` when dirty and returns false for a second leave while prompting.
- **Minimal Transformers.vue:** breadcrumb, `Settings - Transformers`, a disabled `transformer-add`, a `table.transformers-table` of `transformer-row` (name from alias or utid) with an `IconButton` Edit (`transformer-edit`) to `/app/transformer/:utid`, load-failure alert. Typed-confirm delete, create dialog and bulk toolbar are left for 06-08.
- **Routes:** `Transformers` and `TransformerEditor` now lazy-import their pages. The 06-06 dedupe holds: the production build resolves CM6 (TransformerEditor chunk ~407 kB) and the editor mounted in Cypress with no "multiple instances of @codemirror/state" error.

## Verification

- `cd vue/next && npx vitest run tests/logic/transformers.spec.js`: 42 passing (the existing store cases plus 11 dirty-predicate cases built from real `EditorState.update({userEvent})` transactions and 4 base64 round-trip cases: empty, plain JS, Czech and CJK and emoji, CRLF/tab).
- `npx vitest run` and `yarn test:unit`: 286 passing across 18 files (source contract, stores contract, drift guard and CSP check included, no new failures).
- `NODE_ENV=production yarn build`: green.
- `bash scripts/run-oracle.sh --spec 'cypress/integration/transformer-editor.spec.js' --config video=false`: 12 passing, zero `[Vue warn]` (the fail-on-warn hook) and zero `securitypolicyviolation` (explicit listener + the e2e.js afterEach). The first case takes ~35 s on a cold Vite because the dependency optimizer pre-bundles CM6; later cases run in 2-5 s.
- The shared frozen `transformers.spec.js` was NOT run here (06-08 completes Transformers and runs it in full).

### Cypress coverage (transformer-editor.spec.js)

| Case | What it pins |
| --- | --- |
| load | the non-ASCII body is shown decoded, name and title filled, exactly one `.cm-editor`, `transformer-editor-unsaved` ABSENT |
| keystroke | a real typed character shows `You have unsaved changes.` |
| name edit | editing the alias input also dirties |
| Tab | Enter then Tab (cy.press) writes two spaces (indentWithTab + indentUnit 2), read back from the POST body |
| save | the POST body is plain base64, decodes to the edited text (non-ASCII intact, length +1), the second transformer is written back byte-for-byte, hash becomes `#/app/transformers`, no confirm dialog stands in the way, exactly one POST |
| failed load | a 500 on GET /profile shows `Could not load transformers.`, Save disabled, no POST |
| unknown utid | `Transformer not found.`, Save disabled, no POST |
| leave (dirty) | title `Unsaved Changes`, text, `Leave without saving` / `Keep editing`, Keep editing focused (`confirm-cancel-btn`), Esc and Cancel stay on the editor with the text kept |
| leave OK | `Leave without saving` leaves, no POST |
| second leave | two native breadcrumb clicks in one tick: one dialog, one `.modal.show`, Cancel stays |
| leave (clean) | no dialog |
| list to editor | the list Edit button reaches the editor, clean on arrival |

### Mutation sanity

- Dirty on the programmatic load (`if (hasUserEdit(...))` replaced by `if (true)` in CodeEditor.vue, restored from a saved copy; `git diff` on the file is empty afterwards): the Cypress case `Should load the decoded body and name WITHOUT marking the transformer dirty` goes RED (1 failing). This is the D-05 invariant.
- Predicate always true (`isUserEditTransaction` returns true): vitest 2 failing (programmatic dispatch is not a user edit; select.* and non-transactions are not edits). Restored; 38 passing at that point.
- The getter bug in Deviations was itself caught by the load case (an empty name and empty editor), not by inspection.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] mapState under `methods:` returned the lookup function, so the editor loaded an empty record**
- **Found during:** Task 3 (the first Cypress run; every case that needed the decoded body failed)
- **Issue:** I wrote `...mapState(useTransformersStore, { getByUtid: 'getByUtid' })` under `methods:` and called `this.getByUtid(utid)`. The `getByUtid` getter is itself a function, so that call returned the function (truthy), not the transformer. `alias` and `body` were undefined, the form loaded blank and `loaded` became true: no error alert, and Save would have been enabled over an empty body. (DeviceDetail calls the methods-mapped getter as `getX()(id)`.)
- **Fix:** the getter is mapped under `computed:` and called as `this.getByUtid(utid)`.
- **Files modified:** vue/next/src/pages/Transformers/TransformerEditor.vue
- **Commit:** 5b02d9f

**2. [Rule 3 - Blocking] Cypress hands over `request.body` already parsed**
- **Found during:** Task 3 (spec bug, `JSON.parse` of an object)
- **Fix:** the spec accepts either a string or an object (`parsed(body)`). Spec-only, folded into 031a3aa.

### Plan notes

- The `<verify>` for Task 1 runs `tests/logic/transformers.spec.js`, so the dirty-predicate cases landed in commit 1 (not Task 2); the base64 cases are in commit 2 as planned. The existing store spec already covered one non-ASCII update; the new block adds the empty, CJK, emoji and CRLF bodies and the plain-base64 shape.
- The plan's Cypress `grep` scoping idiom (`CYPRESS_grep`) does not narrow under Cypress 16; `--expose grep=` was used for the mutation run, the full own-spec file for the rest.

## Known Stubs

- `vue/next/src/pages/Transformers/Transformers.vue`: the `transformer-add` button is disabled with a comment. Reason: the create dialog, bulk toolbar and typed-confirm delete are 06-08's scope. It does not block this plan's goal (the editor is reachable and proven). 06-08 must enable it. (`.planning/WINDOWS.md` does not exist in this repo, so no ledger entry was appended.)

## Threat Flags

None. The editor only edits and base64-encodes text and never evaluates it (T-06-11); CodeMirror's injected `<style>` is permitted by the retained `'unsafe-inline'` and no eval or `new Function` is involved (T-06-12, CSP listener and check stay clean); the dedupe guard held at build and at mount (T-06-10); no packages were installed (T-06-SC). No request bodies, tokens or owner ids are logged.

## Notes for 06-08 and later editor use

- 06-08 owns `Transformers.vue` from here: extend the table with the select column, enable `transformer-add` (create modal), add the bulk toolbar and the typed-confirm delete, then run the shared `transformers.spec.js` in full. `router.js` already points at the real pages.
- CodeEditor is the template for any later editor: keep `view` off `data()`, push programmatic loads without a userEvent (and `addToHistory: false`), and drive dirty only from `hasUserEdit(update.transactions)`.

## Self-Check: PASSED

- FOUND: vue/next/src/components/CodeEditor/CodeEditor.vue, dirty.js; vue/next/src/pages/Transformers/TransformerEditor.vue, Transformers.vue; vue/next/cypress/integration/transformer-editor.spec.js
- FOUND commits: 5d6081e, 383b665, 5b02d9f, 031a3aa (all ancestors of HEAD)
- ROADMAP.md, REQUIREMENTS.md, package.json, pins.cjs, vite.config.js, vue/src, .planning/state.json and last_session.md untouched by this plan.
