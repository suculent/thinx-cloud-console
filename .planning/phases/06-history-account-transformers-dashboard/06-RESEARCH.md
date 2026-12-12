# Phase 06: History, Account, Transformers & Dashboard — Research

**Researched:** 2026-12-12
**Domain:** Vue 3.5 strict-parity view migration + two isolated library rewrites (CodeMirror 5→6, chart.js 2→4 / vue-chartjs 3→5)
**Confidence:** HIGH (all source files read this session; all versions/licenses/scripts confirmed via `npm view` this session)

<user_constraints>
## User Constraints (from 06-CONTEXT.md)

### Locked Decisions (verbatim summary — full text in 06-CONTEXT.md)
- **D-01:** Strict parity continues from Phase 5. Only 4 permitted deltas (Bootstrap 5 visuals, toast look, chart.js 4 rendering replacing the old chart lib, dayjs wording). Options API; `mapState`/`mapActions` inside `methods:`; plain `<table>` (no `BTable`); reuse Phase-5 `vue/next/src/ui` wrappers, shared `List`, PlatformBullet, global CSP gate, UNREG-01 router guard.
- **D-02:** History (6a) tabs bound to URL **by ID, not index** — `/app/history/builds` and `/app/history/audit`; deep link lands on correct tab; date-range + flag filters hydrate from URL/query; logs expand inline. Build-log dialog + opener already shipped (Phase 5) — 6a only wires History's audit/build tabs around them.
- **D-03:** Profile/Admin (6b) ports Profile/Avatar/Notifications/Admin tabs, account-delete (+teardown), paginated Admin Users table, session revoke, impersonation (sticky banner, MM:SS countdown, Exit). Admin tab + nav hidden AND blocked for non-admins via meta/`to.matched` guard. Keep `admin.fetchUsers` `|| []` empty-success guard + pin it with an empty-success spec. PROF-04 non-admin negative case stays unverified (no non-admin account; v1.999 deferral).
- **D-04:** Impersonation must FULLY swap identity on enter and FULLY restore on Exit (or countdown expiry) with no stale admin/impersonated token, owner-id, store or route state bleeding across the boundary. Security-sensitive invariant → explicit threat in plan threat model + a residue round-trip spec.
- **D-05:** 6c adds a hand-rolled `CodeEditor.vue` (~40 lines around `EditorView`): `v-model` via update listener; dirty set ONLY on user transaction (`tr.isUserEvent`), never on programmatic load; `indentUnit` = 2 spaces + `indentWithTab`; small `EditorView.theme` (no material theme); explicit `@codemirror/state`+`@codemirror/view` pins + `resolve.dedupe`; note `EditorView.cspNonce` for a future SEC-CSP-05. `/app/transformer/:utid` edits JavaScript; save/load round-trip base64; leaving with unsaved changes prompts confirm-on-leave ("Keep editing" focused).
- **D-06:** 6d ports `vue/src/pages/Visits/Visits.vue` (routed as `Dashboard`; live code) with chart.js 4 + vue-chartjs 5: explicit component registration, option renames handled, no `eval`/CSP violation. 6 metric cards (today/week/month), Recent Builds + Recent Audit Events widgets, Checkins Timeline with 7/31/365-day selector. DASH-04 zip download stays blocked on `OPS-builder-broken` (do NOT implement).
- **D-07:** New runtime deps EXACT-pinned, `--ignore-scripts --ignore-engines`, each behind a blocking-human legitimacy checkpoint (one for CM6 in 6c, one for chart.js 4 + vue-chartjs 5 in 6d), enforced in `vue/next/tests/unit/pins.cjs` (a P6 block). dayjs already installed (Phase 5). No `moment`.
- **D-08:** Oracle/CI — extend `oracle_vue_next` so Phase-5 intentionally-RED shared specs go GREEN: device-map Dashboard cases, deep-link history `audit-row` / `/#/`→dashboard redirect / admin-users ×3. Use frozen Cypress oracles via `@cypress/grep` scoped by title; add own Vue 3 specs for oracle-less invariants (impersonation residue, CM6 dirty-tracking, chart render + CSP).

### Claude's Discretion
Sub-slice ordering + wave grouping (6a/6b first — no new deps; 6c/6d last — isolated library rewrites, no dependents; each library sub-slice carries its own blocking-human checkpoint). File/component naming within `vue/next/src/pages`, helper decomposition, plan/wave breakdown, test granularity within the parity-oracle requirement.

### Deferred / Out of scope (do NOT implement)
- DASH-04 build-artifact zip download (blocked on `OPS-builder-broken`; parity = no worse than Vue 2).
- PROF-04 non-admin negative verification (no non-admin test account; v1.999 deferral).
</user_constraints>

## Project Constraints (from AGENTS.md / CLAUDE.md + repo conventions)
- Installs (6c, 6d) happen in execution behind a **blocking-human legitimacy checkpoint**; EXACT-pinned, `yarn add --exact --ignore-scripts --ignore-engines` style. Do NOT install during planning; do NOT edit `package.json` / `pins.cjs` during research.
- `vue/next` is `"type": "module"`, `engines.node >=22.13`; `pins.cjs` forbids any non-`x.y.z` spec, forbids `prepare`/`postinstall` scripts in the manifest, and requires each pin to resolve exactly in `yarn.lock`.
- `vue-jwt-decode` and `glyphicons-halflings` are **banned** in `vue/next` (`pins.cjs`). JWT decode is `vue/next/src/lib/jwt.js` (`decode()`), already in use.
- CSP is enforced from `vue/default.conf` by `vue/next/tests/security/csp.cjs` (shared with the Vue 2 tree). `script-src` must NOT contain `'unsafe-eval'`/`'unsafe-inline'`; `style-src` keeps `'unsafe-inline'`.

## Summary

Phase 6 is the same strict-parity port as Phase 5 for four pages, plus two self-contained library swaps. Investigation shows the **supporting scaffolding is already further along than the ROADMAP implies**:

- The **vue-router 4 routes** for History (`HistoryAudit`/`HistoryBuilds` with a `'' → /app/history/audit` redirect), `Dashboard`, `Transformers`, `TransformerEditor` and `AdminUsers` (with `meta.admin`) all exist in `vue/next/src/router.js` (pointing at `PagePlaceholder`). [VERIFIED: vue/next/src/router.js:46-72]
- The **`ImpersonationBanner.vue` (exit + MM:SS countdown + auto-exit) is already fully ported** to Pinia in `vue/next`, as are the `auth` (persistSession/clearSession/scheduleExpiry), `admin` (impersonate/revokeSession/fetchUsers with the `|| []`→throw guard), and `profile` (saveProfile) stores. [VERIFIED: vue/next/src/components/ImpersonationBanner/ImpersonationBanner.vue:1-93; vue/next/src/stores/admin.js:1-28]
- The **`AppTabs` wrapper already exposes `v-model:id` (string, by-id) alongside `v-model:index`** — the exact mechanism D-02 needs; the Vue 2 numeric-index `activeTabIndex` computed is replaced by an id binding. [VERIFIED: vue/next/src/ui/AppTabs.vue:9-13, 40-48]

So 6a/6b are mostly page ports onto existing stores + guard + banner. The real new work is 6c (CodeMirror 6, ~40-line `CodeEditor.vue`) and 6d (chart.js 4 + vue-chartjs 5 in `CheckinsTimeline`), each gated by one legitimacy checkpoint.

**Primary recommendation:** Pin CM6 at `@codemirror/state@6.7.6`, `@codemirror/view@6.44.3`, `@codemirror/commands@6.11.2`, `@codemirror/language@6.13.1`, `@codemirror/lang-javascript@6.2.5`; chart.js at `4.6.3` + `vue-chartjs@5.3.7`. Add `resolve.dedupe: ['@codemirror/state','@codemirror/view']` to `vite.config.js`. Rewrite `CheckinsTimeline` to the declarative `<Line :data :options>` v5 API with explicit `Chart.register(...)`, moving `legend`→`plugins.legend` and `scales.yAxes[]`→`scales.y`.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| History tab↔URL binding | Browser/Client (vue-router 4 + AppTabs) | — | Deep-link state lives in the hash route + query; no server involvement |
| Audit/build filtering + inline expand | Browser/Client | API (paged fetch) | Filters run over already-loaded rows; paging requests go to the API via existing stores |
| Impersonation enter (token swap) | API (`/admin/impersonate` mints JWT) | Browser/Client (persistSession) | Server is the authority; client only persists the minted token in memory + resets profile |
| Impersonation exit / countdown | Browser/Client (banner + timer) | API (cookie re-hydrate on /login) | Client clears memory; admin identity restored server-side from httpOnly cookie |
| Code editing (Transformers) | Browser/Client (CodeMirror 6) | API (base64 body round-trip) | Pure client editor; store owns the base64 encode/decode + write |
| Dashboard charts/metrics | Browser/Client (chart.js canvas) | API (stats/today/timeline) | Canvas render is client-only; data shape owned by the `stats` store |

## Standard Stack

### Core (new in Phase 6)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@codemirror/state` | 6.7.6 | Editor state/transactions | CM6 core; the extension/transaction model `v-model` + dirty-tracking build on |
| `@codemirror/view` | 6.44.3 | `EditorView`, DOM, `updateListener`, `theme`, `cspNonce` | CM6 core; the component wraps `EditorView` |
| `@codemirror/commands` | 6.11.2 | `indentWithTab`, default keymap, history | Supplies the `indentWithTab` keybinding D-05 names |
| `@codemirror/language` | 6.13.1 | `indentUnit`, `syntaxHighlighting`, `defaultHighlightStyle` | Supplies `indentUnit` (2-space) D-05 names |
| `@codemirror/lang-javascript` | 6.2.5 | `javascript()` language | Transformers edit JavaScript |
| `chart.js` | 4.6.3 | Canvas chart engine | Replaces chart.js 2.9.4; canvas renderer, tree-shakeable registration |
| `vue-chartjs` | 5.3.7 | Vue 3 wrapper (`<Line>`, `<Bar>`, …) | Vue-3-native declarative chart components; replaces vue-chartjs 3 |

All seven are **MIT** and resolve to prebuilt `dist/` tarballs (no build step on install). [VERIFIED: npm view, 2026-12-12 — see Package Legitimacy Audit]

Transitive (auto-resolved, no separate pin needed): CM6 pulls `@codemirror/lint`, `@codemirror/autocomplete`, `@lezer/common`, `@lezer/javascript`, `@lezer/lr`, `@lezer/highlight`, `style-mod`. [VERIFIED: npm view @codemirror/lang-javascript/commands/language dependencies, 2026-12-12] chart.js pulls `@kurkle/color@^0.6.6` (MIT). [VERIFIED: npm view chart.js dependencies + @kurkle/color, 2026-12-12]

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Hand-rolled `CodeEditor.vue` | `vue-codemirror` (v6 wrapper) | D-05 locks the hand-rolled ~40-line approach; a wrapper adds a dependency + its own dedupe risk and hides the dirty-on-user-event invariant. Do NOT add a wrapper. |
| Explicit `Chart.register(...)` | `import 'chart.js/auto'` | `auto` registers everything (larger bundle). D-06 locks explicit registration. Do NOT use `chart.js/auto`. |

**Installation (execution only, behind the checkpoint — do NOT run during planning):**
```bash
# 6c checkpoint:
yarn add --exact --ignore-scripts --ignore-engines \
  @codemirror/state@6.7.6 @codemirror/view@6.44.3 @codemirror/commands@6.11.2 \
  @codemirror/language@6.13.1 @codemirror/lang-javascript@6.2.5
# 6d checkpoint:
yarn add --exact --ignore-scripts --ignore-engines chart.js@4.6.3 vue-chartjs@5.3.7
```

## Package Legitimacy Audit

> Evidence for the operator's blocking-human checkpoints (D-07). All facts from `npm view <pkg>` run 2026-12-12. **No package declares `preinstall`/`install`/`postinstall`.** The CM6 packages declare a `prepare` script (`cm-buildhelper …`) — this runs only when building from a **git/source** checkout, never on a registry-tarball install (npm/yarn do not run a dependency's `prepare` from the registry), and `--ignore-scripts` suppresses it regardless. chart.js's `scripts` block is all **dev-only** (rollup/vitest/eslint); none is an install lifecycle hook. vue-chartjs ships `scripts: {}`. `pins.cjs` already forbids a `prepare`/`postinstall` in the manifest itself, so none of these lands as a manifest script.

| Package | Registry | Version | License | Install-time scripts | Source / tarball | Verdict | Disposition |
|---------|----------|---------|---------|----------------------|------------------|---------|-------------|
| `@codemirror/state` | npm | 6.7.6 | MIT | none (`prepare` only; git-source only, ignored on registry install) | registry.npmjs.org/@codemirror/state/-/state-6.7.6.tgz | OK | Approve behind 6c checkpoint |
| `@codemirror/view` | npm | 6.44.3 | MIT | none (`prepare` only) | …/@codemirror/view/-/view-6.44.3.tgz | OK | Approve behind 6c checkpoint |
| `@codemirror/commands` | npm | 6.11.2 | MIT | none (`prepare` only) | …/@codemirror/commands/-/commands-6.11.2.tgz | OK | Approve behind 6c checkpoint |
| `@codemirror/language` | npm | 6.13.1 | MIT | none (`prepare` only) | …/@codemirror/language/-/language-6.13.1.tgz | OK | Approve behind 6c checkpoint |
| `@codemirror/lang-javascript` | npm | 6.2.5 | MIT | none (`prepare` only) | …/@codemirror/lang-javascript/-/lang-javascript-6.2.5.tgz | OK | Approve behind 6c checkpoint |
| `chart.js` | npm | 4.6.3 | MIT | none (all `scripts` dev-only) | registry.npmjs.org/chart.js/-/chart.js-4.6.3.tgz | OK | Approve behind 6d checkpoint |
| `vue-chartjs` | npm | 5.3.7 | MIT | none (`scripts: {}`) | registry.npmjs.org/vue-chartjs/-/vue-chartjs-5.3.7.tgz | OK | Approve behind 6d checkpoint |

- `vue-chartjs@5.3.7` peerDependencies: `vue: ^3.0.0-0 || ^2.7.0`, `chart.js: ^4.1.1` → satisfied by `vue@3.5.45` + `chart.js@4.6.3`. [VERIFIED: npm view vue-chartjs peerDependencies, 2026-12-12]
- **Packages removed due to SLOP:** none.
- **Packages flagged SUS:** none. All are the canonical, long-lived official CodeMirror / Chart.js org packages. *(The operator checkpoint remains the authority: the planner inserts one `checkpoint:human-verify` before the 6c install set and one before the 6d install set, per D-07.)*

> Note: pin **freshness** was confirmed this session, but these are "latest stable at 2026-12-12." If the operator prefers a slightly older known-good minor, the only hard floors are: `@codemirror/view ≥ 6.17` and `@codemirror/language ≥ 6.6` (required by `lang-javascript@6.2.5`), `@codemirror/state ≥ 6.7` and `@codemirror/view ≥ 6.27` (required by `commands@6.11.2`). [VERIFIED: npm view dependencies, 2026-12-12]

## Deliverable 1 — CodeMirror 6 (6c)

### Packages + why each is needed
- `@codemirror/state` + `@codemirror/view` — the two that **must be deduped** (see trap below). `EditorView`, `EditorState`, `Compartment`, `EditorView.updateListener`, `EditorView.theme`, `EditorView.cspNonce` all live here.
- `@codemirror/commands` — `indentWithTab` (D-05's Tab-indents behavior) + `defaultKeymap`/`history`.
- `@codemirror/language` — `indentUnit` (the 2-space setting) + `syntaxHighlighting(defaultHighlightStyle)` for readable JS.
- `@codemirror/lang-javascript` — `javascript()` extension.

### `CodeEditor.vue` pattern (the ~40-line component D-05 locks)
```javascript
// Source: CodeMirror 6 system guide (codemirror.net/docs/guide) + migration notes
// vue/next/src/components/CodeEditor/CodeEditor.vue — Options API, v-model, dirty-on-user-event.
import { EditorState } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { indentUnit, syntaxHighlighting, defaultHighlightStyle } from '@codemirror/language';
import { javascript } from '@codemirror/lang-javascript';

export default {
  name: 'CodeEditor',
  props: { modelValue: { type: String, default: '' } },
  emits: ['update:modelValue', 'user-change'],   // 'user-change' => the page sets hasChanges
  mounted() {
    const theme = EditorView.theme({
      '&': { height: '400px', border: '1px solid #ddd', fontSize: '13px' },
      '.cm-scroller': { overflow: 'auto' },
    });
    this.view = new EditorView({
      parent: this.$el,
      state: EditorState.create({
        doc: this.modelValue,
        extensions: [
          history(),
          keymap.of([indentWithTab, ...defaultKeymap, ...historyKeymap]),
          indentUnit.of('  '),               // 2 spaces (D-05)
          javascript(),
          syntaxHighlighting(defaultHighlightStyle),
          theme,
          EditorView.updateListener.of((v) => {
            if (!v.docChanged) return;
            const doc = v.state.doc.toString();
            this.$emit('update:modelValue', doc);
            // Dirty ONLY on a user transaction — never the programmatic initial load (D-05).
            if (v.transactions.some((tr) => tr.isUserEvent('input') || tr.isUserEvent('delete')
                || tr.isUserEvent('move') || tr.isUserEvent('undo') || tr.isUserEvent('redo'))) {
              this.$emit('user-change');
            }
          }),
          // EditorView.cspNonce: if SEC-CSP-05 later drops 'unsafe-inline' from style-src and
          // moves to a nonce, pass the per-request nonce here so CM's injected <style> is allowed.
          // Not needed today — style-src keeps 'unsafe-inline' (see CSP note below).
        ],
      }),
    });
  },
  watch: {
    // Programmatic load (loadTransformer) sets modelValue; push it into the doc WITHOUT marking
    // dirty. isUserEvent is false for a dispatch with no userEvent annotation, so the listener's
    // 'user-change' does not fire. Guard against the echo of our own update:modelValue.
    modelValue(next) {
      if (!this.view) return;
      const cur = this.view.state.doc.toString();
      if (next === cur) return;
      this.view.dispatch({ changes: { from: 0, to: cur.length, insert: next } });
    },
  },
  beforeUnmount() { if (this.view) this.view.destroy(); },
};
```
Key points for the planner:
- **Dirty is driven by `tr.isUserEvent(...)`**, not by `docChanged` alone — a programmatic `dispatch` with no `userEvent` annotation is not a user event, so the initial `loadTransformer` body does not set `hasChanges`. This is the exact Vue 2 invariant (`loaded` gate + `hasChanges=false` after load, TransformerEditor.vue:88-96) expressed the CM6 way. [VERIFIED: vue/src/pages/Transformers/TransformerEditor.vue:44-97]
- The frozen editor used CM5 `editorOptions { tabSize:2, mode:'text/javascript', theme:'material', lineNumbers:true, lineWrapping:false }` and `@input="hasChanges=true"`. [VERIFIED: vue/src/pages/Transformers/TransformerEditor.vue:54-60, 18-24] CM6 equivalents: `tabSize`→`indentUnit.of('  ')` + `EditorState.tabSize`; `mode`→`javascript()`; `theme:'material'`→**no first-party material theme** (D-05) — use the small `EditorView.theme` above; `lineNumbers`→add `lineNumbers()` from `@codemirror/view` if parity needs the gutter; `lineWrapping:false` is CM6 default (omit `EditorView.lineWrapping`).
- The page keeps its existing structure: `form.body` is `v-model`-bound to `<CodeEditor>`; `loadTransformer()` base64-decodes into `form.body` (`decodeURIComponent(escape(atob(...)))`), `save()` passes `form.body` to the store which base64-encodes (`btoa(unescape(encodeURIComponent(body)))`). The base64 round-trip lives in the **store** (`vue/next/src/stores/transformers.js` uses `btoa(unescape(encodeURIComponent(body)))` on create). [VERIFIED: vue/src/pages/Transformers/TransformerEditor.vue:88-114; vue/next/src/stores/transformers.js:59-66]
- **confirm-on-leave:** reuse `beforeRouteLeave` + the shared confirm from `vue/next/src/ui/confirm.js` ("Keep editing" focused), mirroring the frozen `confirmLeave` + `leavePrompting` single-dialog guard. [VERIFIED: vue/src/pages/Transformers/TransformerEditor.vue:66-74; vue/next/src/ui/confirm.js exists]

### The dedupe trap (D-05 `resolve.dedupe`)
Every `@codemirror/*` package depends on `@codemirror/state` and `@codemirror/view` by caret range. [VERIFIED: npm view @codemirror/lang-javascript/commands/language dependencies, 2026-12-12] If two physical copies of `@codemirror/state` load, CM throws at runtime:
> *"Unrecognized extension value in extension set … This sometimes happens because multiple instances of @codemirror/state are loaded."* [CITED: discuss.codemirror.net / CodeMirror migration FAQ]

Add to `vite.config.js` `resolve`:
```javascript
resolve: {
  alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  dedupe: ['@codemirror/state', '@codemirror/view'],   // D-05: one instance each
},
```
Current `vite.config.js` has `resolve.alias` but **no `dedupe`** — this must be added. [VERIFIED: vue/next/vite.config.js:30-32]

### CSP note
`vue/default.conf` `style-src` includes `'unsafe-inline'` (retained by the CSP gate). [VERIFIED: vue/default.conf:37; vue/next/tests/security/csp.cjs:40-41] CM6 injects its styles through a `<style>` element (StyleModule), which `'unsafe-inline'` permits — **no `EditorView.cspNonce` needed today**. Only if SEC-CSP-05 later removes `'unsafe-inline'` from `style-src` (nonce-based) must `EditorView.cspNonce` carry the per-request nonce. CM6 uses no `eval`/`new Function`, so it does not touch `script-src`. Leave a code comment at the `cspNonce` slot (shown above).

### Testing under the vitest jsdom-less harness
- `vue/next` vitest runs **node, no DOM** — `test.include: ['tests/logic/**/*.spec.js']`, no `environment: 'jsdom'` anywhere. [VERIFIED: vue/next/vite.config.js:48-50; grep for jsdom/happy-dom in tests/ returned nothing] `EditorView` needs a real DOM (measuring, `document`, `window`), so it **cannot** be constructed in a vitest logic spec.
- **Logic specs (vitest):** extract and test the pure pieces — the `isUserEvent` dirty predicate (as a standalone function fed a fake transaction stub) and the base64 round-trip (the store spec `tests/logic/transformers.spec.js` already exists — extend it). No `EditorView` construction.
- **DOM behavior (Cypress):** D-08 already lists a "CM6 dirty-tracking" own Vue 3 spec. Drive it in Cypress e2e/component against `/app/transformer/:utid`: type → `transformer-editor-unsaved` alert appears; programmatic load → alert absent; Save round-trips body. This matches how CM6 itself and this project (Cypress-as-oracle) test DOM. Do NOT add jsdom/happy-dom to vitest (out of scope; not the project's test shape).

**Biggest 6c risk:** the dedupe trap — a split `@codemirror/state` throws only at runtime, invisible to unit tests; the `resolve.dedupe` entry + a `yarn.lock` single-copy assertion in the P6 `pins.cjs` block are the guard.

## Deliverable 2 — chart.js 4 + vue-chartjs 5 (6d)

### Versions
`chart.js@4.6.3`, `vue-chartjs@5.3.7` (see audit). Replaces frozen `chart.js ^2.9.4` + `vue-chartjs ^3.5.1`. [VERIFIED: vue/package.json:dependencies]

### The frozen component (what must change)
`vue/src/pages/Visits/components/CheckinsTimeline/CheckinsTimeline.vue` uses the **vue-chartjs 3** patterns that are all removed in v5: `import { Line, mixins } from 'vue-chartjs'`, `extends: Line`, `mixins: [mixins.reactiveProp]`, `this.renderChart(this.chartData, this.options)`, and `:chart-data` prop. [VERIFIED: vue/src/pages/Visits/components/CheckinsTimeline/CheckinsTimeline.vue:12-29, 3]

### vue-chartjs 5 component API (the rewrite)
```javascript
// Source: vue-chartjs v5 docs (vue-chartjs.org) + chart.js 4 integration docs
import { Line } from 'vue-chartjs';
import {
  Chart as ChartJS,
  LineController, LineElement, PointElement,
  LinearScale, CategoryScale,
  Filler, Legend, Tooltip,
} from 'chart.js';

// Explicit registration (D-06) — register ONCE (module scope or main.js), not per-render.
ChartJS.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler, Legend, Tooltip);

export default {
  name: 'CheckinsTimeline',
  components: { Line },
  props: { /* range, checkins — unchanged */ },
  computed: { /* dailyCounts, dateAxis, chartData, chartOptions, hasData — logic unchanged */ },
};
```
```html
<!-- template: declarative, reactive by prop (no renderChart, no reactiveProp mixin) -->
<Line v-if="hasData" :data="chartData" :options="chartOptions" />
```
- **Register set for this chart:** `LineController`, `LineElement`, `PointElement`, `LinearScale`, `CategoryScale` are mandatory for a line/category timeline; `Filler` is required because the dataset uses `fill: true`; `Legend`+`Tooltip` are optional (legend is disabled via options, but register them if any widget shows a legend/tooltip). For the Recent-Builds-style bar case add `BarController`+`BarElement`. [CITED: chart.js 4 "integration / tree-shaking" docs — a missing controller throws `"line" is not a registered controller`]
- **Prop rename:** v3 `:chart-data` → **v5 `:data`**. [CITED: vue-chartjs v5 migration docs]

### chart.js v2/v3 → v4 option renames (vs the frozen `chartOptions`)
The frozen `chartOptions` is: `{ responsive, maintainAspectRatio, legend:{display:false}, scales:{ yAxes:[{ ticks:{ beginAtZero:true, precision:0 } }] } }`. [VERIFIED: vue/src/pages/Visits/components/CheckinsTimeline/CheckinsTimeline.vue:88-97]

| Frozen (chart.js 2) | chart.js 4 | Notes |
|---------------------|-----------|-------|
| `legend: { display: false }` (top-level) | `plugins: { legend: { display: false } }` | Legend became a plugin in v3+ |
| `scales: { yAxes: [ { … } ] }` (array) | `scales: { y: { … } }` (object by axis id) | Axes keyed by id, not `xAxes`/`yAxes` arrays |
| `scales.yAxes[0].ticks.beginAtZero` | `scales.y.beginAtZero` | `beginAtZero` moved from `ticks` to the scale |
| `scales.yAxes[0].ticks.precision` | `scales.y.ticks.precision` | stays under `ticks` |
| (implicit x) | `scales: { x: { … } }` | add if x-axis options are needed; category scale inferred from `labels` |

Rewritten:
```javascript
chartOptions() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
  };
}
```
Dataset keys (`borderColor`, `backgroundColor`, `fill`, `pointRadius`, `label`, `data`) are unchanged in v4. The `dailyCounts`/`dateAxis`/`chartData` computeds carry over verbatim. [VERIFIED: vue/src/pages/Visits/components/CheckinsTimeline/CheckinsTimeline.vue:49-86]

The parent `Visits.vue` (routed `Dashboard`) is otherwise a straight parity port: 6 metric cards via `metricCards` computed (today/week/month from `stats`/`today` stores), Recent Audit + Recent Builds tables, the 7/31/365 `chartRange` buttons (`data-cy="chart-range-7|31|365"`) feeding `<checkins-timeline :range="chartRange">`, and the existing `DeviceMap` + `BuildLogDialog`. DASH-04 `downloadArtifact` stays as-is (blocked feature; do not remove, do not "fix"). [VERIFIED: vue/src/pages/Visits/Visits.vue:7-54, 144-198, 256-269]

### CSP (confirm chart.js 4 passes the gate)
- The enforced policy's `script-src` has **no `'unsafe-eval'`** and the gate actively forbids it. [VERIFIED: vue/default.conf:37 (`script-src 'self' …` with no `unsafe-eval`); vue/next/tests/security/csp.cjs:34-37 asserts `script-src` rejects `'unsafe-eval'`]
- The **current Vue 2 production Dashboard renders chart.js 2 via vue-chartjs 3 under this exact policy** (same `vue/default.conf`, same no-`unsafe-eval` `script-src`). chart.js 4 is the same `<canvas>` renderer (no `eval`/`new Function`), so it passes the unchanged gate. [CITED: chart.js docs — "canvas rendering disallows CSS styling" (chartjs.org/docs/latest), i.e. chart.js injects no styles and draws to canvas] This is an inference from verified supporting evidence, not a source statement that v4 contains no `eval`; the falsification gate is the plan's own **Cypress render-under-CSP spec + `yarn test:csp`** (D-08 lists "chart render + CSP" as an own Vue 3 spec). If that spec ever reports a CSP violation, the pin is wrong — treat it as the authority over this inference.
- `style-src 'unsafe-inline'` is retained, but chart.js draws to canvas and injects no styles, so it does not depend on it. [VERIFIED: vue/default.conf:37; chartjs.org docs]

**Biggest 6d risk:** a missing `Chart.register(...)` entry throws only at render time (e.g. `"line" is not a registered controller` / a missing `Filler` silently drops the area fill). The explicit register list above + the Cypress chart-render spec are the guard.

## Deliverable 3 — History tab-by-id (6a)

### Frozen mechanism (what it does and why it's index-based)
The Vue 2 page binds `<b-tabs v-model="activeTabIndex">`; `activeTabIndex` is a computed with `get()` returning `this.$route.name === 'HistoryBuilds' ? 1 : 0` and `set(idx)` pushing `{ name: idx===1 ? 'HistoryBuilds' : 'HistoryAudit' }`. The reactivity chain is: `$route` changes → getter re-runs → `v-model` updates → `b-tabs` switches. [VERIFIED: vue/src/pages/History/History.vue:9, 223-235] It is index-based **only because Vue 2 `b-tabs` v-model is a numeric index** — not a design choice.

### Vue 3 approach (bind by id, D-02)
The vue-router 4 routes already exist: under `path: 'history'`, `{ path: '', redirect: '/app/history/audit' }`, `{ path: 'audit', name: 'HistoryAudit' }`, `{ path: 'builds', name: 'HistoryBuilds' }`. [VERIFIED: vue/next/src/router.js:54-61] The `AppTabs` wrapper exposes **`v-model:id` (string) alongside `v-model:index`** and warns if an `<AppTab>` lacks a stable explicit `id`. [VERIFIED: vue/next/src/ui/AppTabs.vue:9-13, 40-48, 31-33; AppTab.vue requires `id`]

So bind by id:
```html
<AppTabs v-model:id="activeTabId" content-class="mt-3">
  <AppTab id="audit"  title="Audit Log" :title-link-attributes="{ 'data-cy': 'tab-audit-log' }"> … </AppTab>
  <AppTab id="builds" title="Build Log" :title-link-attributes="{ 'data-cy': 'tab-build-log' }"> … </AppTab>
</AppTabs>
```
```javascript
computed: {
  activeTabId: {
    get() { return this.$route.name === 'HistoryBuilds' ? 'builds' : 'audit'; },
    set(id) {
      const name = id === 'builds' ? 'HistoryBuilds' : 'HistoryAudit';
      if (this.$route.name !== name) this.$router.push({ name });
    },
  },
},
```
- Tab ids (`'audit'`/`'builds'`) map to the route **path segments** `/app/history/audit|builds` — a deep link to either path renders the page (both child routes point at the same `History` component) and the getter selects the right tab from `$route.name`; no index math, so adding/reordering tabs can't shift the mapping (the exact reason D-02 says "by id, not index").
- **Query hydration** (date-range + flags) is already modeled in the frozen page and carries over verbatim: on `created()` read `this.$route.query.{from,to,flags}` into `dateFrom`/`dateTo`/`auditFlagFilter` (flags split on `,`), and watchers on those call `syncFiltersToQuery()` which does `$router.replace({ query })` (guarding the NavigationDuplicated no-op). [VERIFIED: vue/src/pages/History/History.vue:277-289, 453-466] In vue-router 4 the duplicate-navigation rejection is a resolved promise that `.catch()` still swallows cleanly — keep the `.catch(() => {})`.
- Everything else (filtered audit/build computeds, inline `toggleExpand`/`logFull`/`logStyle`, Load-more paging via the `auditlog`/`buildlog` stores + `normPaging`, the build-log dialog opener) is a straight parity port. [VERIFIED: vue/src/pages/History/History.vue:236-275, 340-452]

**Biggest 6a risk:** binding the AppTabs **plain `v-model`** (the wrapper deliberately does not expose it) or `v-model:index` instead of `v-model:id` — the wrapper's own doc comment warns a page binding plain v-model to a number "breaks silently." Bind `v-model:id`.

## Deliverable 4 — Impersonation identity-reset (6b)

### Frozen enter flow (AdminUsers.confirmImpersonate)
1. `confirmDialog(...)` → POST `/admin/impersonate {owner}` via `admin/impersonate`. [VERIFIED: vue/src/pages/AdminUsers/AdminUsers.vue:112-124; vue/src/store/admin.js:19-21]
2. Read `result.response.access_token`; if missing → error, abort (no identity change). [VERIFIED: AdminUsers.vue:125-129]
3. `persistSession({ accessToken: access_token, refreshToken: null })` — swaps the in-memory token to the impersonation JWT (carries `impersonator_owner`, `username`, 15-min `exp`). [VERIFIED: AdminUsers.vue:130]
4. **`this.$store.commit('profile/saveProfile', {})`** — reset the profile store to `{}` BEFORE reading the impersonated profile, so the admin guard/Sidebar can't decide from the admin's stale profile. [VERIFIED: AdminUsers.vue:131-137]
5. `fetchProfile()` with the new token (failure leaves `{}` → guard/Sidebar fail closed). [VERIFIED: AdminUsers.vue:138-141]
6. `$router.push('/app/dashboard')`. [VERIFIED: AdminUsers.vue:142]

### Frozen exit / countdown flow (ImpersonationBanner)
- The banner `decode()`s the access token (via `lib/jwt.js` `decode` in vue/next — `vue-jwt-decode` in frozen), shows the banner only when `decoded.impersonator_owner` is present, and runs a 1 s `setInterval` computing `exp - now` as `MM:SS`. [VERIFIED: vue/next/src/components/ImpersonationBanner/ImpersonationBanner.vue:46-74]
- At `00:00` (or the "Exit" click) `exit()` runs **once** (guarded by `this.exited`): `clearSession()` → `saveProfile({})` → `$router.push('/login')`. [VERIFIED: vue/next/.../ImpersonationBanner.vue:63-85]
- The admin's own identity is re-hydrated on `/login` from the httpOnly session cookie (`hydrateSession` exchanges the cookie for a fresh admin token); `clearSession()` wipes `accessToken`/`refreshToken`/`user` + the expiry timer, and `clearLegacyAuthStorage()` scrubs any storage. [VERIFIED: vue/src/store/auth.js:95-105, 57-70; vue/next already ports these to Pinia — stores/auth.js:102-104]

### What the Vue 3 port must guarantee (the D-04 invariant)
The **banner (exit) is already ported** in `vue/next` (Pinia, `beforeUnmount` timer cleanup, single-fire `exit()` guard, `saveProfile({})` before `/login`). [VERIFIED: vue/next/src/components/ImpersonationBanner/ImpersonationBanner.vue:1-93] The **stores are ported**: `admin` (impersonate/revokeSession/fetchUsers-throws), `auth` (persistSession/clearSession/scheduleExpiry), `profile` (saveProfile). [VERIFIED: vue/next/src/stores/admin.js:1-28; vue/next/src/stores/auth.js:1-104] So 6b's remaining work is **porting the `AdminUsers` page** (currently `PagePlaceholder` in the router — VERIFIED: vue/next/src/router.js:69) with the 6-step enter flow above onto those stores, plus the residue spec.

The invariant the residue spec must prove (enter→exit round-trip leaves no residue):
1. **No token bleed** — the impersonation JWT lives in memory only (never localStorage/sessionStorage; `clearLegacyAuthStorage` scrubs). After exit, `auth.accessToken`/`refreshToken`/`user` are null until the admin cookie re-hydrates. The impersonation token's 15-min `exp` must not outlive the session in any store.
2. **No profile bleed** — `profile` store is `{}` at both boundaries (reset on enter BEFORE the impersonated read, reset on exit BEFORE `/login`), so the admin guard (`isAdminSession`) and Sidebar re-fetch instead of deciding from a stale profile. The guard's shortcut ("decide without a request when the store is non-empty") depends on this reset. [VERIFIED: vue/next/src/router.js:83-101]
3. **No owner-id bleed** — the only owner identity is what the active token's claims + the freshly-fetched profile say; nothing caches the admin's `owner` across the boundary.
4. **No route/timer bleed** — the banner's 1 s interval is cleared on `beforeUnmount`; `scheduleExpiry`'s `setTimeout` is cleared by `clearSession`; the auto-exit fires exactly once.

### Security-relevant bits for the plan threat model
- **Spoofing/Elevation:** the impersonation token is minted and signed server-side; the console reads claims (`impersonator_owner`, `exp`) **for UX only** and never verifies the signature. The API enforces admin on every `/admin` route — the client guard is a UX gate. The threat is *client-side residue*, not client-side authz. [VERIFIED: vue/next/src/router.js:24-26; lib/jwt.js header comment "never verifies a signature"]
- **Information disclosure:** `lib/jwt.js` `decode()` never logs the token; keep it that way (AGENTS.md logging rule — never log tokens). [VERIFIED: vue/next/src/lib/jwt.js header]
- **Session fixation / lingering elevation:** if `saveProfile({})` is skipped on either boundary, the admin menu/guard can be decided from the wrong profile (the 48.1-REVIEW WR-01 bug). The residue spec must assert `profile === {}` at both the enter-reset and exit-reset points, and that no admin token survives `clearSession`.
- **Countdown accuracy:** the banner reflects the real remaining window from `exp` (server truth), not a client-started 15-min timer — a clock-skewed client sees the server's window. [VERIFIED: ImpersonationBanner.vue:63-73]

**Biggest 6b risk:** a stale `profile` store crossing the boundary (admin menu visible while impersonating, or impersonated profile deciding the admin guard after exit). The two `saveProfile({})` resets (enter + exit) plus the residue spec are the guard; both already have precedent code — port them exactly.

## Common Pitfalls

### Pitfall 1: Split `@codemirror/state`
**What goes wrong:** runtime throw "Unrecognized extension value in extension set … multiple instances of @codemirror/state". **Why:** two physical copies from caret ranges. **Avoid:** `resolve.dedupe: ['@codemirror/state','@codemirror/view']` + a single-copy `yarn.lock` check in the P6 `pins.cjs` block. **Warning sign:** editor renders blank or console error only in the built bundle.

### Pitfall 2: chart.js 4 missing controller/element registration
**What goes wrong:** `"line" is not a registered controller` at render, or `fill:true` silently shows no area. **Why:** v4 is tree-shaken; nothing is registered by default. **Avoid:** the explicit `Chart.register(...)` set incl. `Filler`. **Warning sign:** blank canvas, console error, or missing fill.

### Pitfall 3: vue-chartjs 5 API drift
**What goes wrong:** `mixins.reactiveProp`, `extends: Line`, `renderChart`, `:chart-data` are all gone in v5 → component won't mount. **Avoid:** declarative `<Line :data :options>`. **Warning sign:** `renderChart is not a function` / prop never updates.

### Pitfall 4: binding AppTabs by index (or plain v-model)
**What goes wrong:** tab ↔ route desyncs silently. **Avoid:** `v-model:id` with stable `<AppTab id>`. **Warning sign:** first tab never activates, or deep link lands on the wrong tab.

### Pitfall 5: marking the editor dirty on programmatic load
**What goes wrong:** "unsaved changes" alert + confirm-on-leave fire immediately after opening a transformer. **Why:** treating any `docChanged` as dirty. **Avoid:** gate on `tr.isUserEvent(...)`. **Warning sign:** `transformer-editor-unsaved` visible before any keystroke.

## Validation Architecture

> `workflow.nyquist_validation` not disabled → section included.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest 5.1.2 (logic, node/no-DOM), Cypress 16.3.0 (e2e oracle), node gate scripts (`pins.cjs`, `csp.cjs`, contract) |
| Config file | `vue/next/vite.config.js` (`test.include: ['tests/logic/**/*.spec.js']`), `vue/next/cypress.config.js` |
| Quick run | `cd vue/next && yarn test:logic` (vitest) |
| Full suite | `cd vue/next && yarn test:unit` (gates + vitest) + the `oracle_vue_next` Cypress gate (D-08) |

### Phase Requirements → Test Map
| Req | Behavior | Test type | Command | Exists? |
|-----|----------|-----------|---------|---------|
| HIST-01 | tab↔URL by id, deep-link, filter hydrate | e2e (frozen oracle via `@cypress/grep`) + logic for filter predicates | Cypress `history*` specs; `vitest run` | ⚠️ page is placeholder (Wave) |
| PROF-01/02 | profile/admin/impersonation | e2e (admin-users ×3 oracle) + logic (admin store) | Cypress + `tests/logic/admin.spec.js` | admin store ✅; page ❌ Wave |
| D-04 | impersonation residue round-trip | own Vue 3 spec (logic over stores) | `vitest run` new spec | ❌ Wave 0 |
| XFORM-01/02 | CM6 dirty-tracking + base64 | e2e (CM6 dirty) + logic (base64 in transformers store) | Cypress + `tests/logic/transformers.spec.js` | store spec ✅; CM6 spec ❌ Wave |
| DASH-01/02 | chart render + CSP + metric cards | e2e (device-map/dashboard oracle + chart render) + `csp.cjs` | Cypress + `yarn test:csp` | ❌ Wave |

### Sampling Rate
- Per task commit: `yarn test:logic`
- Per wave merge: `yarn test:unit` (incl. P6 `pins.cjs` block, `csp.cjs`)
- Phase gate: full suite + `oracle_vue_next` green before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] P6 block in `vue/next/tests/unit/pins.cjs` — the 7 new names + versions + single-copy `yarn.lock` check (do NOT edit during research).
- [ ] `tests/logic/<impersonation-residue>.spec.js` — enter→exit leaves `profile === {}`, no token.
- [ ] CM6 dirty-tracking Cypress spec; chart-render + CSP Cypress spec (D-08 own specs).

## Security Domain

> `security_enforcement` not `false` → included.

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V3 Session Management | yes | Impersonation token in memory only; `clearSession` + `clearLegacyAuthStorage` on exit; server-minted, server-expiring JWT |
| V4 Access Control | yes | Admin route via `meta.admin` + `to.matched` guard (UX gate); API is the authority |
| V5 Input Validation | yes | Transformer body is user JavaScript stored base64 — never `eval`'d client-side; CM6 only edits text |
| V6 Cryptography | no (client) | JWT signature verified server-side; console reads claims for UX only, never verifies |
| V7 Error/Logging | yes | `lib/jwt.js`/`logsafe` never log tokens (AGENTS.md) |
| V14 Config | yes | CSP gate: no `unsafe-eval` in `script-src`; new libs must not require it |

### Known Threat Patterns
| Pattern | STRIDE | Mitigation |
|---------|--------|------------|
| Impersonation residue (stale admin/impersonated profile or token after boundary) | Elevation / Spoofing | `saveProfile({})` on both enter+exit; `clearSession` wipes tokens+timer; residue spec (D-04) |
| chart.js/CM6 forcing a CSP relaxation | Tampering | Keep `script-src` with no `unsafe-eval`; chart.js canvas + CM6 need none; Cypress CSP spec |
| Logging the impersonation JWT | Information disclosure | `decode()` never logs; keep logsafe discipline |
| Supply-chain (new deps) | Tampering | `--ignore-scripts --ignore-engines`, EXACT pins, per-set blocking-human legitimacy checkpoint (D-07) |

## Environment Availability
| Dependency | Required By | Available | Version | Fallback |
|------------|-------------|-----------|---------|----------|
| node | vue/next build/test | ✓ (engines `>=22.13`) | repo-pinned | — |
| yarn | installs (behind checkpoint) | ✓ | — | — |
| CM6 / chart.js / vue-chartjs | 6c / 6d | ✗ (install in execution behind checkpoint) | pins above | none — installs are the gated step |
| Cypress 16.3.0 | oracle gate | ✓ (devDep pin) | 16.3.0 | — |

No missing dependency blocks planning — the installs are the deliberate per-sub-slice checkpoint, not a gap.

## Assumptions Log
| # | Claim | Section | Risk if wrong |
|---|-------|---------|---------------|
| A1 | chart.js 4.6.3 contains no `eval`/`new Function` at runtime (inferred from canvas architecture + prod runs under a no-`unsafe-eval` `script-src`; not confirmed by reading v4 source) | Deliverable 2 CSP | LOW — the plan's Cypress render-under-CSP spec + `yarn test:csp` is the falsification gate; a violation means re-evaluate the pin |
| A2 | Latest-stable pins (vs an older known-good minor) are acceptable to the operator | Standard Stack / Audit | LOW — hard floors documented; operator checkpoint can substitute a lower minor |
| A3 | `syntaxHighlighting(defaultHighlightStyle)` + the small `EditorView.theme` is adequate parity for the dropped CM5 `material` theme | Deliverable 1 | LOW — D-05 explicitly drops the material theme; visual-only |

## Sources
### Primary (HIGH — read this session)
- `vue/src/pages/{Transformers/TransformerEditor.vue, Transformers/Transformers.vue, Visits/Visits.vue, Visits/components/CheckinsTimeline/CheckinsTimeline.vue, History/History.vue, AdminUsers/AdminUsers.vue}` — frozen oracle behavior
- `vue/src/store/{auth.js, admin.js}`, `vue/src/Routes.js` — frozen auth/impersonation/guard
- `vue/next/src/{router.js, vite.config.js, components/ImpersonationBanner/ImpersonationBanner.vue, stores/admin.js, stores/auth.js, lib/jwt.js, ui/AppTabs.vue, ui/AppTab.vue, stores/transformers.js}` — Vue 3 scaffolding
- `vue/next/tests/unit/pins.cjs`, `vue/next/tests/security/csp.cjs`, `vue/default.conf` — pin + CSP gates
- `npm view` (2026-12-12) for all 7 packages: version, license, dist.tarball, scripts, dependencies, peerDependencies
### Secondary (MEDIUM — official docs, not re-verified against installed source this session)
- codemirror.net/docs/guide (EditorView/updateListener/indentUnit/cspNonce), discuss.codemirror.net (dedupe trap)
- chartjs.org/docs/latest (canvas rendering, tree-shaking registration), vue-chartjs v5 migration (`<Line :data>`, no reactiveProp)

## Metadata
**Confidence breakdown:**
- Standard stack / versions: HIGH — `npm view` this session; floors cross-checked against dependency ranges
- Scaffolding state (routes/banner/stores/AppTabs): HIGH — source read this session
- CSP (chart.js no-eval): MEDIUM — inference from verified prod policy + canvas architecture; Cypress CSP spec is the gate
- Patterns (CM6 component, vue-chartjs 5 API, option renames): MEDIUM — official-docs patterns, parity logic verified against frozen source

**Research date:** 2026-12-12
**Valid until:** 2027-01-11 (30 days; CM6/chart.js are stable lines — re-check pins if the operator defers past then)
