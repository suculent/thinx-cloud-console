---
phase: 05-fleet-management-views
plan: 08
subsystem: ui
tags: [vue3, options-api, amcharts4, vite, csp, vitest]

requires:
  - phase: 05-fleet-management-views
    provides: "05-03 amCharts 4 + geodata pinned (pins.cjs), utils/deviceGeo.js, ignore-amcharts-export-deps plugin"
provides:
  - "vue/next DeviceMap component, a drop-in for the frozen prop/mount contract (pins, height, clickable, maxZoomLevel, select event)"
  - "tests/logic/device-map.spec.js: 19-test render and lifecycle spec"
affects: [05-10]

actuals:
  tokens: 5400
  tasks: 2
  commits: 2
plan_head_before: 1118e0f9a9366bd3ee43645cc4a5efb1fe3d2e2b
plan_head_after: c746a327ebb3c255f84d16633e695fbea0bfdaad

tech-stack:
  added: []
  patterns:
    - "Vitest runs SFCs through the SSR transform: markup is asserted with renderToString of the real SFC, behavior by mounting the real SFC script (spread options, setup/ssrRender cleared, mirrored render function) through createRenderer over an in-memory node tree"
    - "vi.mock factories may only touch vi.hoisted state; a per-test import failure uses vi.doMock and the afterEach re-registers the recording fake"

key-files:
  created:
    - vue/next/src/components/DeviceMap/DeviceMap.vue
    - vue/next/tests/logic/device-map.spec.js
  modified: []

key-decisions:
  - "Strict parity port: only the permitted deltas (beforeDestroy -> beforeUnmount, webpack chunk-name comments dropped, emits: ['select'] declared for Vue 3, same dispose teardown). createChart, tooltip adapter, aria contract and error fallback are verbatim."
  - "A vitest spec was added although the plan said no Cypress spec: the dispatch asked for a render/behavior spec, and the shared Cypress device-map.spec.js still gates in 05-10. No Cypress spec was added."
  - "No jsdom in the toolchain (and no package changes allowed), so the spec uses Vue's custom renderer instead of a DOM."

patterns-established:
  - "Mounting an SFC in the node vitest environment without adding a DOM dependency (see tech-stack patterns)."

requirements-completed: []
status: complete
duration: 35min
completed: 2026-12-12
---

# Phase 5 Plan 08: DeviceMap Summary

**The amCharts 4 `DeviceMap` is ported to vue/next at strict parity: three lazy dynamic imports, `beforeUnmount` dispose, the frozen aria contract and error fallback, all proven by a 19-test spec and a production-bundle probe.**

## Accomplishments

- `DeviceMap.vue`: Options API, props `pins` (required Array), `height` (360), `clickable`, `maxZoomLevel` (64), `emits: ['select']`; computed `ariaLabel` ("Map with N device location(s)", singular for 1); `<div class="device-map" :style height><div ref="chart" role="img" :aria-label><div v-if="loadError" data-cy="device-map-error">`. `mounted` dynamically imports `@amcharts/amcharts4/core`, `@amcharts/amcharts4/maps`, `@amcharts/amcharts4-geodata/worldLow` and guards a late resolve with `this.destroyed`; `beforeUnmount` sets the flag, calls `chart.dispose()` and nulls the chart. `createChart` (Miller projection, land fill and stroke, `AQ` excluded, zoom control, MapImageSeries pins, tooltip adapter reading only the pin's pre-escaped `tooltip`, `hit` -> `select` when clickable) is verbatim. Failure sets `loadError` and warns with `err.message` only. No API key, tile host or new dependency.
- `device-map.spec.js` (19 tests, in the existing `vitest run` include): markup for 0/1/2 pins, height default and override, error fallback, no load during SSR; one chart per mount in the chart div with one plain-copy pin per usable location (devices with 0/0, blank or null coordinates give none, and no zoom for no pins); zoom rectangle and home point on ready; series data replaced when `pins` changes; tooltip adapter never evaluates `{udid}` or `[bold]`; not clickable by default; `select` emitted with the udid only for a pin that has one; dispose exactly once on unmount; early unmount creates no chart; create failure and import rejection both show the fallback with a message-only warn; a failure after unmount stays silent.
- Production bundle: with the component now reachable, amCharts splits into its own chunks and the entry chunk only holds `import()` calls.

## Task Commits

1. **Task 1 (tracer): DeviceMap.vue** - `3942f57` (feat)
2. **Task 2: chunking and CSP verification** - no file change; the render/behavior spec shipped as `c746a32` (test)

## Verification

- `cd vue/next && yarn test:unit` (no `--ignore-engines`): all node stages incl. `ignore-amcharts.cjs` pass; vitest 15 files / 219 tests green (19 new).
- `NODE_ENV=production yarn build` green; `yarn test:contract`: 0 source-contract violations (no `require`, `beforeDestroy`), `dist-contract OK`, csp `--dist` PASS.
- **Chunking probe (Task 2):** `DeviceMap` is not imported by any route yet (Device Detail is still a stub until 05-10), so the real `dist` tree-shakes it away and the contract gates alone prove nothing about amCharts. A throwaway Vite config in the scratchpad (project config plus an entry importing `DeviceMap.vue`, nothing committed) built it: entry chunk 10.6 kB containing only `import("./core-*.js")`, `import("./maps-*.js")`, `import("./worldLow-*.js")`; amCharts in separate chunks (core 49.8 kB, maps 227.6 kB, worldLow 245.5 kB, shared ColorSet 508 kB); the `_thx-empty-amcharts-export-dep` chunk shows the plugin dropped pdfmake/xlsx/canvg; zero `eval(`, `new Function(` or `unsafe-eval` in any chunk. Only `main`-bundle gates run against the real dist, which is the CSP-clean status quo.
- **Mutation sanity (spec, each reverted with `git checkout -- <file>`):**
  - remove `chart.dispose()` -> `disposes the chart exactly once on unmount` red (1 failed);
  - `beforeUnmount` -> `beforeDestroy` -> dispose test plus both unmount-race tests red (3 failed);
  - remove the `destroyed` guard -> `creates no chart when unmounted before the imports resolve` and `does not warn ... after unmount` red (2 failed);
  - drop the `!bounds` zoom guard -> `draws no marker for devices without a usable location` red (1 failed).
  Component restored, suite 19/19 green afterwards.

## Drop-in contract for 05-10

`import DeviceMap from '@/components/DeviceMap/DeviceMap.vue'`; mount as `<DeviceMap :pins="devicePins(devices)" :height="..." :clickable="..." @select="udid => ..." />`. The root is `.device-map`, the chart div carries `role=img` and the aria-label the shared `device-map.spec.js` asserts ("Map with 1 device location"). The `[data-cy=device-map]` hook and the "no map" branch for devices with no usable location (`v-if` on `hasLocation`) belong to the Device Detail host, as in the frozen tree. A prop change with a new `pins` array re-applies the data; mutating the array in place does not (the frozen Vue 2 watcher fired on in-place mutation; every frozen caller passes a computed array).

## Deviations from Plan

### Auto-fixed Issues

None for the component. Plan clarifications:

**1. [Scope] A vitest spec was added.** Plan task 2 says "do not add a Cypress spec"; none was. The dispatch required a render/behavior spec, so `tests/logic/device-map.spec.js` was added (vitest, already part of `yarn test:unit`).

**2. [Test-only] SSR transform and mocks.** Vitest compiles SFCs for SSR, so a client mount of the real SFC is impossible as-is; and `vi.doUnmock` on a `vi.mock`'d path removes the hoisted mock for later tests. Both are handled inside the spec (documented in its header and in the afterEach). No config, package or helper outside the spec file changed.

**Total deviations:** 0 behavior deviations, 2 spec-scope notes. **Impact:** none on the port.

## Issues Encountered

- A custom vitest environment (`viteEnvironment: 'client'`) was tried to get client-compiled SFCs and did not change the transform for non-jsdom environments; it was removed (not committed).

## Known Stubs

None. `DeviceMap` is not yet mounted by any page (Device Detail host is 05-10).

## Threat Flags

None. T-05-12 mitigations hold: lazy dynamic imports (proven in the probe), export-dep plugin active, no eval, chart disposed on `beforeUnmount` (mutation-checked). Tooltips remain plain text set from the pre-escaped pin `tooltip` (adapter test with `{udid}` and `[bold]`). No package installs.

## Self-Check: PASSED

- FOUND: vue/next/src/components/DeviceMap/DeviceMap.vue, vue/next/tests/logic/device-map.spec.js
- FOUND commits: 3942f57, c746a32 (ancestors of HEAD)
- `.planning/state.json` and `last_session.md` untouched; ROADMAP.md and REQUIREMENTS.md not modified; no frozen-tree or `.cjs` edits; `router.js`, `main.js`, `package.json`, `yarn.lock`, `pins.cjs` untouched.
